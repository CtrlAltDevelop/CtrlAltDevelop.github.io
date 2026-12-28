title: ledger-service
summary: Moves money between accounts once, even when the request arrives twice.
kind: service

## Problem
A payment request times out. Did the money move? If the client tries again it may pay twice, and if it does not, it may not pay at all. A balance kept as a single number makes it worse, because nobody can say how it got there.

## Approach
Every movement is written as two or more entries that add up to zero. Entries are never changed or deleted, and a mistake is corrected with a new, opposite transaction. No balance is stored as the truth; it is worked out from the entries, with snapshots to keep reading fast.

![The guarantees, from the project page](guarantees.webp)

## A decision worth explaining
The rules are also enforced by the database, not only by the application. PostgreSQL itself refuses to commit a transaction that does not add up to zero, and refuses to edit an old entry. A bug in the code, or a person with a database console, meets the same wall.

![The life of a transfer, from the project page](life-of-a-transfer.webp)

## Safe to repeat
Every write carries a key chosen by the client. The same key returns the first answer again, including a refusal, and the same key with different content is rejected. The key and the money are saved in one database transaction, so there is no moment when only one of them exists.

![The API, from the project page](api.webp)

## Result
In one test a hundred withdrawals race for a balance that covers ten, and exactly ten succeed. There are 179 tests, and a separate job checks the books against the raw tables and reports any difference.

## Limits
The real bank or chain behind a deposit is outside its scope. Events are delivered at least once, so whoever receives them must ignore repeats. Transfers that touch the same account wait for each other, which is the price of never overdrawing it.
