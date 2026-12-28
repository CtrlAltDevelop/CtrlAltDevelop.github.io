title: figma_tokens_gen
summary: Turns the colours in a Figma export into Dart code that the compiler can check.
kind: dart

## Problem
A designer changes a colour in Figma. A developer copies the code by hand, misses one of nine places, and nobody notices until a screenshot looks wrong.

## Approach
One command reads the exported file and writes a Dart file with a named constant for each colour. It can also write a theme that changes between light and dark, along with spacing, type, shadows and gradients. The result is stored with the code, so a change of design appears in review like any other change.

![Colours read from an export, in the playground](colours.webp)
![The Dart file it writes](dart.webp)

## A decision worth explaining
A colour that points to a missing colour, or to itself in a circle, is reported and not guessed. A silent fallback would have produced a file that compiles and a screen that is wrong. A report lists every problem, and can stop the build.

## Result
A misspelled colour is now a compile error. The tool can compare two exports and check text contrast. It accepts the formats of several Figma plugins, and a browser playground runs it without installation. There are about 175 tests.

## Limits
It reads exports and does not connect to Figma. Dark and light themes can change a gradient's colours, not its shape.
