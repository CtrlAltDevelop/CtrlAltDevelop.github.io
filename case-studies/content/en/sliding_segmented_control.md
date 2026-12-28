title: sliding_segmented_control
summary: A switch between a few options, which can be tapped, dragged or moved with the keyboard.
kind: dart

## Problem
Choosing between "Day", "Week" and "Month" looks trivial. Then labels have different lengths, the text is Persian, someone uses a keyboard, and the content below jumps when the choice changes.

## Approach
A pill marks the choice and slides to the next one. Segments can share the width, fit their text or scroll. A companion widget fades the content below in step with the pill.

![Equal segments](control.webp)
![Segments that fit their text or scroll](sizing.webp)
![Content that changes with the choice](body.webp)

## A decision worth explaining
Dragging starts only when the finger lands on the pill. A press anywhere else is an ordinary tap. That way a swipe across the control does not change the choice by accident.

## Result
It supports several selections, forms with validation, badges, disabled options and vertical layout. Arrow keys and screen readers work, and the direction follows the language. Helpers for testing are included. There are about 140 tests.

## Limits
It is for a handful of options; a long list belongs in a menu. The app must use the `material_ui` package.
