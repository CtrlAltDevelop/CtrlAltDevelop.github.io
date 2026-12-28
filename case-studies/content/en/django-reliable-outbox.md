title: django-reliable-outbox
summary: If the order is saved, the message about it will be sent, even if the server dies in between.
kind: python

## Problem
Saving an order and telling another system are two separate writes. If the process stops between them, the order exists and nobody hears about it. In the opposite order, a message can announce an order that was never saved.

## Approach
The message is stored in the same database transaction as the order: both exist or neither does. A separate worker delivers it and retries until it succeeds. For simple cases, no message broker is needed.

![An event and a job in one transaction, from the project page](code.webp)

## A decision worth explaining
The package promises "at least once", and says plainly that it is not "exactly once". If a worker dies just after an email is sent, the email is sent again. No library can remove that gap for an outside system, so it provides ids and an inbox to recognise repeats.

![What is promised and what is not, from the project page](guarantees.webp)

## Result
On a 2017 laptop, one worker handled about 100 messages per second and sixteen about 840. A message usually started within 19 ms of being saved. Results vary widely between runs, and the README says so. Tests use real PostgreSQL and include a worker killed in the middle of its job. There are about 235.

## Limits
It needs PostgreSQL. A dedicated broker is much faster; this is for teams that value certainty and fewer moving parts.
