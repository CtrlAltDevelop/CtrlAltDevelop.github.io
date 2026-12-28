title: ruler_scrubber
summary: Choose an exact number from a huge range with one thumb.
kind: dart

## Problem
A slider squeezes its whole range into the width of a phone. From 0 to 100 in steps of 0.01, a single pixel covers many values, and the exact one is reached by luck.

## Approach
The ruler moves and the needle stays still. Each tick is always the same distance, however wide the range is. A flick keeps rolling, so a distant value takes one gesture.

![Three rulers, light theme](light.webp)
![Dark theme](dark.webp)

## A decision worth explaining
The ticks are drawn from the scroll position and are not real elements. A ruler with thousands of ticks costs the same per frame as one with twelve, because only the visible few are drawn, and nothing around the ruler is rebuilt while it moves.

## Result
It can snap to values, mark zones, limit the range and vibrate lightly at each tick. To a screen reader it is a slider, and the keyboard can only land on values a finger could reach. There are about 135 tests, and the pictures in the README are rendered by code.

## Limits
For a small range with few steps, an ordinary slider is quicker to understand. The app must use the `material_ui` package.
