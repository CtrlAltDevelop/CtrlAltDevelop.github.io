title: capsule_nav_bar
summary: A floating bottom bar whose highlight slides to the tab you choose.
kind: dart

## Problem
A floating navigation bar looks light in a design file. In a real app, text scrolls behind it, long labels do not fit, and phones with a gesture area push it into the wrong place.

## Approach
The bar sits over the content and fades what passes beneath it. A pill slides between destinations while each icon changes from outline to filled. If labels are long, only the selected one can be shown, and its tab grows to make space.

![Content fades beneath the bar](bar.webp)
![Only the selected label is shown](one-label.webp)

## A decision worth explaining
The bar grows with the user's text size, up to a limit. Fixing the height would have kept the design exact and cut off the labels of the people who need larger text most.

## Result
Tabs are at least 48 points high, work with a keyboard and are announced with their state. The pill moves the correct way in right-to-left languages, and does not animate when motion is reduced. Colours come from the app's own theme if none are given. There are about 110 tests.

![The pill at three destinations](states.webp)

## Limits
The app must place it over the content itself, and must use the `material_ui` package. Beyond five or so destinations, any bottom bar becomes crowded.
