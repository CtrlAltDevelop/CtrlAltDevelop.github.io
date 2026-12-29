title: anchored_popover
summary: A small card that opens next to the thing you pressed, and stays with it.
kind: dart

## Problem
Long-press a row in a list and a menu should open beside that row. Then the list scrolls, the keyboard opens, or the row is at the edge of the screen, and the menu is suddenly pointing at nothing.

## Approach
The card is placed relative to its anchor, not the screen. If there is no space above, it moves below, and it is then kept inside the safe area. While open, it follows the anchor through scrolling, resizing and the keyboard.

![Opened beside a row, light theme](light.webp)
![The same menu, dark theme](dark.webp)

## A decision worth explaining
It changes sides only if the other side really has space. A simple rule, "flip when it does not fit", can move the card from a bad place to a worse one. Following an anchor on every frame is possible but off by default, because very few anchors move without scrolling.

## Result
The common case takes a few lines. Focus, keyboard, the back button and screen readers are covered. There are about 185 tests, and BTCB Exchange uses it in its market lists.

## Limits
The card has no arrow when it opens beside the anchor instead of above or below. It is meant for small content, not for whole forms.
