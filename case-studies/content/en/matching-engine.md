title: matching-engine
summary: The core of an exchange, which rebuilds exactly the same order book after a crash.
kind: python

## Problem
An exchange must match buyers and sellers in strict order and never lose an order it has confirmed. Speed is the part people talk about. Being able to prove what happened is the harder one.

## Approach
Each market has one thread, so there are no races to reason about. An order is written to a log and flushed to disk before it is matched. The engine uses no clock and no randomness, so replaying the log gives the same book, down to each place in the queue. A fingerprint of the state confirms it.

![The path of an order, from the project page](architecture.webp)

## A decision worth explaining
Prices are whole numbers of the smallest step, never decimals with rounding. Text decimals exist only at the edge, where clients send and read them.

## Result
On a laptop, the engine processed about 200,000 commands per second, and a million records were recovered from a snapshot in about 4 seconds. Over HTTP it accepted about 900 orders per second. The web layer is the limit, not the matching, and the README shows both figures. Tests kill a real process under load. There are more than 450.

![Benchmarks, from the project page](benchmarks.webp)

## Limits
There are no accounts, balances or risk checks. All markets share one Python process. It shows how an engine works and is not a ready exchange.
