"""One invented market on the real matching-engine package, run by desk-worker.js inside a Web Worker.

The log, the snapshots, the matching and the state hash are the package's own, unchanged. This file adds what a
desk needs around them: turning a visitor's words into commands, a few bots, and one JSON answer per group commit.
Order ids are the sequence numbers of their commands, so a list of ids can be checked against the log.
"""

import itertools
import json
import math
import random
import shutil
import time
from decimal import Decimal
from pathlib import Path

from matching_engine.domain import CancelOrder, NewOrder, OrderType, Side, TimeInForce
from matching_engine.events import OrderCancelled, OrderRejected, Trade
from matching_engine.journal import Journal, read_history, state_at
from matching_engine.market import MarketSpec
from matching_engine.sequencer import Sequencer
from matching_engine.snapshot import encode_snapshot
from matching_engine.workload import order_flow

ROOT = Path("/desk")
MARKET = MarketSpec.parse("RAIN-PLAY:0.01:1")  # invented; one lot is one whole unit, so cash is always whole cents
VISITOR, MAKER, TAKERS = 1, 2, (3, 4, 5)
HOME = 10_000  # ticks: the price the bots' idea of a fair price drifts back to
SPREAD, GRID, LEVELS = 4, 5, 9  # the market maker's ladder, in ticks
NS = 1_000_000_000


class Bots:
    """A market maker around a wandering price and three traders who take what they find. Simulated, and seeded."""

    def __init__(self, seed, price):
        self.rng = random.Random(seed)
        self.mid = float(price or HOME)

    def commands(self, book, next_id, now, seconds):
        """What the bots do next. ``next_id`` gives the id the next command will get."""
        rng = self.rng
        self.mid += rng.gauss(0, 6 * math.sqrt(seconds)) + (HOME - self.mid) * 0.002 * seconds
        low, high = math.floor((self.mid - SPREAD) / GRID), math.ceil((self.mid + SPREAD) / GRID)
        wanted = {(Side.BUY, (low - i) * GRID) for i in range(LEVELS)}
        wanted |= {(Side.SELL, (high + i) * GRID) for i in range(LEVELS)}
        for order in book.orders_of(MAKER):  # cancels first, so the ladder never meets itself
            if (order.side, order.price) in wanted:
                wanted.discard((order.side, order.price))
            else:
                yield CancelOrder(order.order_id, MAKER)
        for side, price in sorted(wanted):
            yield NewOrder(next_id(), MAKER, side, price, rng.randint(4, 40))
        side = rng.choice((Side.BUY, Side.SELL))
        roll = rng.random()
        if roll < 0.45:
            yield NewOrder(next_id(), rng.choice(TAKERS), side, 0, rng.randint(1, 14), OrderType.MARKET, TimeInForce.IOC)
        elif roll < 0.6:  # a small order inside the spread that gives up after a few seconds
            price = round(self.mid) + (-1 if side is Side.BUY else 1) * rng.randint(1, SPREAD - 1)
            until = now + rng.randint(3, 9) * NS
            yield NewOrder(next_id(), rng.choice(TAKERS), side, price, rng.randint(1, 9), expire_at=until)


class Desk:
    def __init__(self):
        self.journal = Journal(ROOT, keep_snapshots=2)
        self.journal.lock()
        started = time.perf_counter()
        self.engine, self.report = self.journal.recover()
        self.replay_ms = (time.perf_counter() - started) * 1000
        for name in self.report.rejected_snapshots:  # it does not verify: an older one and the log took its place
            (ROOT / "snapshots" / name).unlink()
        self.sequencer = Sequencer(self.engine.last_seq + 1, self.report.last_ts, self._clock)
        self.past = 0  # while the opening history is made: the time it pretends to be
        self.bots = Bots(self.engine.last_seq + 1, self.engine.last_trade_price)
        self.orders = []  # ids accepted since the last commit

    def _clock(self):
        return self.past or time.time_ns()

    def _send(self, command):
        """Log a command, apply it, and return its events. Nothing is durable before commit()."""
        stamped = self.sequencer.stamp(command)
        self.journal.append(stamped)
        events = self.engine.process(stamped)
        if type(command) is NewOrder and not _refused(events):
            self.orders.append(command.order_id)
        return events

    # -- after a start ------------------------------------------------------

    def recovered(self, confirmed_seq):
        """What the log holds, for rebuilding the account and for the comparison with what had been confirmed."""
        first, trades, later, orders, late = self.first(), [], [], [], []
        if any((ROOT / "wal").glob("*.wal")):
            for stamped, events in read_history(ROOT, events=True):
                (trades if stamped.seq <= confirmed_seq else later).extend(_trades(events))
                command = stamped.command
                if type(command) is NewOrder and not _refused(events):
                    orders.append(command.order_id)
                    if command.account == VISITOR and stamped.seq > confirmed_seq:
                        late.append([command.side, command.order_type, MARKET.price(command.price), MARKET.qty(command.qty)])
        report = self.report
        return json.dumps({
            "seq": self.engine.last_seq, "first": first, "snapshotSeq": report.snapshot_seq, "replayed": report.replayed,
            "tornBytes": report.torn.discarded if report.torn else 0, "replayMs": self.replay_ms,
            "hash": self._hash_at(confirmed_seq, first), "trades": trades, "later": later, "orders": orders, "late": late,
        })  # fmt: skip

    def _hash_at(self, seq, first):
        """The state hash as it was right after ``seq``: None if the log has moved past it, "" if it ends before it."""
        if seq < first - 1:
            return None
        return state_at(ROOT, seq).state_hash() if seq <= self.engine.last_seq else ""

    def first(self):
        """The oldest sequence number still in the log."""
        return min((int(p.stem) for p in (ROOT / "wal").glob("*.wal")), default=self.engine.last_seq + 1)

    def start(self, seconds):
        """Open the log for writing. A new market first lets the bots trade ``seconds`` of made-up history."""
        new = self.engine.last_seq == 0
        self.journal.open(self.engine.last_seq + 1)
        trades = []
        if new:
            began = time.time_ns() - seconds * NS
            for second in range(seconds):
                self.past = began + second * NS
                trades += self._bots(1)
            self.past = 0
            self.journal.sync()
            self.orders = []  # nobody was told about these
        return json.dumps({"new": new, "trades": trades})

    # -- trading ------------------------------------------------------------

    def tick(self, seconds):
        return json.dumps(self._bots(seconds))

    def _bots(self, seconds):
        trades = []
        moves = self.bots.commands(self.engine.book, lambda: self.sequencer.next_seq, self._clock(), seconds)
        for command in moves:
            trades += _trades(self._send(command))
        return trades

    def quote(self, side, kind, price, qty):
        """The order in ticks and lots, the most it can cost, and what the visitor's open orders already hold."""
        try:
            lots = MARKET.to_lots(Decimal(qty))
        except ValueError:
            return json.dumps({"error": "bad_quantity"})
        try:
            ticks = MARKET.to_ticks(Decimal(price)) if kind == "limit" else 0
        except ValueError:
            return json.dumps({"error": "bad_price"})
        resting = self.engine.book.orders_of(VISITOR)
        return json.dumps({
            "price": ticks, "qty": lots, "cost": ticks * lots if kind == "limit" else self._cost(lots),
            "heldCash": sum(o.price * o.remaining for o in resting if o.side is Side.BUY),
            "heldUnits": sum(o.remaining for o in resting if o.side is Side.SELL), "open": len(resting),
        })  # fmt: skip

    def _cost(self, lots):
        """What a market buy pays: the sellers in front, up to the visitor's own order, where the engine stops it."""
        cost = 0
        for order in itertools.chain.from_iterable(self.engine.book.asks):
            if not lots or order.account == VISITOR:
                break
            taken = min(lots, order.remaining)
            cost, lots = cost + taken * order.price, lots - taken
        return cost

    def place(self, side, kind, price, qty):
        order_id = self.sequencer.next_seq
        tif = TimeInForce.GTC if kind == "limit" else TimeInForce.IOC
        events = self._send(NewOrder(order_id, VISITOR, Side(side), price, qty, OrderType(kind), tif))
        return self._answer(events, order_id)

    def cancel(self, order_id):
        return self._answer(self._send(CancelOrder(order_id, VISITOR)), order_id)

    def _answer(self, events, order_id):
        trades, reason = _trades(events), _refused(events)
        stopped = next((e.reason for e in events if type(e) is OrderCancelled and e.order_id == order_id), None)
        filled = sum(e.qty for e in events if type(e) is Trade and e.taker_order_id == order_id)
        return json.dumps({
            "ok": reason is None, "orderId": order_id, "reason": reason, "filled": MARKET.qty(filled),
            "resting": order_id in self.engine.book.orders, "stopped": stopped, "trades": trades,
        })  # fmt: skip

    # -- group commit -------------------------------------------------------

    def commit(self):
        """Journal.sync(), then the market as it now stands. desk-worker.js copies the new bytes to the real disk."""
        self.journal.sync()
        orders, self.orders = self.orders, []
        depth = self.engine.book.depth(12)
        mine = [[o.order_id, o.side, MARKET.price(o.price), MARKET.qty(o.remaining), o.price * o.remaining if o.side is Side.BUY else 0]
                for o in self.engine.book.orders_of(VISITOR)]  # fmt: skip
        return json.dumps({
            "seq": self.engine.last_seq, "hash": self.engine.state_hash(), "orders": orders, "last": self.engine.last_trade_price,
            "bids": _levels(depth.bids), "asks": _levels(depth.asks), "mine": mine,
        })  # fmt: skip

    def checkpoint(self):
        """A snapshot and a new log segment; the package drops what the last two snapshots no longer need."""
        self.journal.checkpoint(encode_snapshot(self.engine, self.sequencer.last_ts), self.engine.last_seq)
        return self.first()


def _refused(events):
    return next((str(e.reason) for e in events if type(e) is OrderRejected), None)


def _levels(levels):
    return [[MARKET.price(level.price), MARKET.qty(level.qty)] for level in levels]


def _trades(events):
    """[id, milliseconds, ticks, lots, taker's side, the visitor's side or None]"""
    rows = []
    for e in events:
        if type(e) is Trade:
            maker_side = Side.SELL if e.taker_side is Side.BUY else Side.BUY
            mine = e.taker_side if e.taker_account == VISITOR else maker_side if e.maker_account == VISITOR else None
            rows.append([e.trade_id, e.ts // 1_000_000, e.price, e.qty, e.taker_side, mine])
    return rows


def measure(count):
    """Commands per second through a separate log and engine: the package's own workload, a sync every 100 commands."""
    root = Path("/measure")
    shutil.rmtree(root, ignore_errors=True)
    journal = Journal(root)
    engine, _ = journal.recover()
    journal.open(1)
    sequencer = Sequencer()
    started = time.perf_counter()
    for i, command in enumerate(order_flow(7, count), 1):
        stamped = sequencer.stamp(command)
        journal.append(stamped)
        engine.process(stamped)
        if i % 100 == 0:
            journal.sync()
    journal.sync()
    seconds = time.perf_counter() - started
    journal.close()
    shutil.rmtree(root)
    return json.dumps({"commands": count, "ms": seconds * 1000, "perSecond": round(count / seconds)})
