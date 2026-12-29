title: safe_json_cast
summary: Reads JSON strictly and says exactly which field was wrong.
kind: dart

## Problem
A server sends a price as text instead of a number. Dart either throws an error that names neither the field nor the value, or a cautious fallback turns it into zero. The zero is worse: it reaches the screen and looks like a drawing bug.

## Approach
Each value is read by name and type. Differences that carry no doubt are accepted, such as `"64,120.55"` for a number. Everything else stops with a message such as `Field "levels[1].price"="oops" cannot be parsed as double`.

![Each bad field is named, on the live page](errors.webp)

## A decision worth explaining
There is no code generation. Generated parsers are convenient, but they add a build step, and their errors point into generated files. These are ordinary function calls that work in any Dart project.

## Result
The message usually shows which side broke the contract. All bad fields can be collected in one pass instead of one at a time. There are about 235 tests and no dependencies.

## Limits
Two choices are guesses, and the documentation says so: whether a timestamp is in seconds or milliseconds, and turning a number into text where text was expected. Both have a strict alternative.
