title: socket_hub
summary: One WebSocket shared by a whole app, where listening is subscribing.
kind: dart

## Problem
Ten widgets want live prices, three of them for the same symbol. Someone has to count who is still looking, send subscribe and unsubscribe messages, and rebuild everything after the connection drops. A forgotten unsubscribe keeps data flowing that nobody reads.

## Approach
The hub gives out a stream for each subscription. The first listener subscribes, the last one to leave unsubscribes, and there is no separate call to forget. Requests made in the same moment leave as one message.

![Three live subscriptions over one connection](live.webp)

## A decision worth explaining
The hub does not keep a list of changes to send. It compares what is wanted with what the server has been told, and sends the difference. After a reconnection the server has been told nothing, so everything still wanted is sent again. Reconnecting needs no code of its own, which is where such libraries usually break.

![The connection is dropped; the values stay and it reconnects](reconnecting.webp)

## Result
A screen sees a pause in events after a drop, not an ended stream. Retry times are randomised so that many clients do not return at the same second. A fake transport lets an app run and be tested with no network. There are about 120 tests.

## Limits
Compressed messages work on mobile and desktop, not in browsers. Messages missed while disconnected are gone unless the server can send a new snapshot.
