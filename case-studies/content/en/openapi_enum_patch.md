title: openapi_enum_patch
summary: Replaces value2 with disabled in generated API code, and keeps it that way.
kind: dart

## Problem
An API description often lists a status as the numbers 1, 2 and 3 with no names. The generated Dart code then reads `status == value2`. Names added by hand vanish the next time the code is generated.

## Approach
Names are written once in a small file and applied after each generation. If the API description already hides the names in one of the common extensions, they are read from there and nothing has to be written.

## A decision worth explaining
The tool also lists what has no name yet, and can fail the build. Naming the current values is easy. The real problem is the value a backend team adds three months later, which nobody would notice.

![The audit names what is missing, in the browser](audit.webp)

## Result
It also creates files that the generator forgets, for values used only in a query. The audit runs in the browser, with nothing uploaded. There are 200 tests.

## Limits
It is made for one generator, `swagger_parser`. Values written directly inside a field, without a name in the schema, are not covered. Fixes for bugs in particular versions of other tools are left out on purpose, since they would harm projects that do not have the bug.
