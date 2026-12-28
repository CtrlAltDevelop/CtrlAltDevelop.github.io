title: verdict
summary: Puts failure into a function's type, so the compiler reminds you to handle it.
kind: dart

## Problem
A Dart function that can fail looks exactly like one that cannot. The person calling it learns about the exception in production.

## Approach
A call returns either `Ok` with a value or `Err` with a structured failure. Both types are sealed, so a `switch` must cover each case. When a new kind of failure is added, the analyzer marks every place that has to deal with it.

![The example, run in the browser](example.webp)

## A decision worth explaining
The package contains no translations for particular HTTP or database libraries. It provides the place to plug them in. Each mapper handles the errors it knows and passes on the rest. Including them would have tied every user to the versions I happen to use.

## Result
Results can be chained, combined, retried with growing delays and limited in time, without nested `try` blocks. Failures that cannot succeed are not retried. The package is pure Dart with one small dependency and about 180 tests.

## Limits
It is a habit as much as a library: a function that still throws inside a chain needs a guard around it. For a very small app, exceptions may be simpler.
