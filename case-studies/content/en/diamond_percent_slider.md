title: diamond_percent_slider
summary: The percentage slider from trading apps, built to be used by everyone.
kind: dart

## Problem
Trading apps let people pick 25, 50 or 100 percent of a balance on a slider with diamond marks. Flutter's slider can be coloured, but not given this shape and behaviour. Hand-made versions usually lose keyboard and screen reader support.

## Approach
The package builds on Flutter's own slider and replaces its shapes. The thumb leans slightly in the direction it moves. The marks and the step size are independent: marks at each quarter, values at every percent.

![Sliders with diamond marks](slider.webp)
![Different colours and a disabled one](variants.webp)

## A decision worth explaining
Drawing a new control from nothing would have given more freedom. Working inside the standard slider's drawing rules keeps the behaviour people already know, and its shapes can also be used with a plain slider.

## Result
There is a two-thumb version, a vertical one, marks at uneven values, a soft limit below the maximum, and form support. The scale mirrors in right-to-left languages. There are about 130 tests, and BTCB Exchange uses it for order size.

## Limits
Values are whole numbers. Number formatting is not chosen automatically for each language; the app passes its own format, because a wrong guess about digits would be worse.
