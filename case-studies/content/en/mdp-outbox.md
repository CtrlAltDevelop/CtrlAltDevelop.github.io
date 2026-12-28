title: mdp-outbox
summary: Turns a messy stream of trades into candles that come out the same every time.
kind: python

## Problem
Trades from an exchange arrive late, twice or out of order. A candle built from them can differ after each restart, and a chart that changes its own history is hard to trust.

## Approach
Candles follow the time of the trade, not the time it arrived. The service waits briefly for late trades. Trades, candles and progress are saved in one transaction, so after a crash it continues without losing or counting anything twice. Binance, Kraken and Coinbase are supported, as well as my own matching engine.

![How trades become candles, from the project page](flow.webp)

## A decision worth explaining
A trade that comes too late is set aside, not added quietly to a closed candle. History is corrected only by a deliberate step that uses the exchange's own records. Otherwise two people could see different charts for the same hour.

## Result
On a slow development machine, the full service handled about 6,300 trades per second, and half of all updates reached a client within about 22 ms of the trade. Compression made stored candles 4.2 times smaller. There are about 190 tests.

![Reading candles over REST and WebSocket, from the project page](api.webp)

## Limits
Each symbol belongs to one worker, with no automatic takeover. If the service is down longer than its buffer lasts, missing minutes must be filled again from the exchange.
