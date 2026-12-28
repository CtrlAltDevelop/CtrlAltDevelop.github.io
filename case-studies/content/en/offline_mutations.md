title: offline_mutations
summary: Keeps edits made without a connection and sends them later, in the right order.
kind: dart

## Problem
Someone creates a note on a train and renames it. If the rename reaches the server first, it fails. If everything waits in a single line, one bad request blocks the rest.

## Approach
Each change belongs to an entity. Changes to one entity go strictly in order, and different entities go in parallel. The queue is stored on disk and survives a restart. Failed changes wait longer each time, and those that can never succeed are set aside with the reason.

![Two changes made offline, in the demo](waiting.webp)
![The queue keeps them in order](queue.webp)

## A decision worth explaining
The queue does not check whether the device is online. A phone can be on Wi-Fi and still not reach the server, so the "online" signal is misleading. The app decides when to try, and the result of a real request is the only evidence used.

## Result
Every change has an id to send as an idempotency key, so a retry after a lost answer does not create a duplicate. A damaged queue file raises an error instead of being silently emptied. There are about 90 tests, no dependencies, and a demo where you can switch the server off.

![Back online, both are sent](log.webp)

## Limits
The whole queue is rewritten at each save. That suits hundreds of changes, not millions. On the web, the app must supply its own storage.
