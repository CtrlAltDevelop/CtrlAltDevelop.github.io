title: queued_toast
summary: Short messages that wait their turn instead of covering each other.
kind: dart

## Problem
Three things finish at once and three messages fight for the same place. Or a failing request repeats, and the same message appears ten times.

## Approach
Top, centre and bottom each have their own queue. Up to five messages show together and the rest wait. A repeated message is dropped, or counted as ×3 if the app prefers. Any part of the code can show one, without passing a screen context around.

![Each edge has its own queue](positions.webp)
![The five styles](styles.webp)
![Dark theme](dark.webp)

## A decision worth explaining
The timer pauses while a finger or mouse is on the message. A person who reaches for "Undo" should not see it disappear at that moment. For the same reason, a message with no action never blocks a tap meant for the screen below.

## Result
Five styles, light and dark, urgent messages that go first, and an undo helper. Messages are read aloud by screen readers, and animation is skipped for people who turn motion off. BTCB Exchange uses it.

## Limits
The test suite is small, 21 tests, compared with my other packages. The app must give the package its navigator key once at startup.
