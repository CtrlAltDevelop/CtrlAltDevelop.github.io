title: indicator_tab_bar
summary: A short, fixed line under a tab, and a way to fade content that Flutter's own switcher cannot.
kind: dart

## Problem
Many designs have a small bar of the same width under every tab. Flutter offers only the width of the tab or the width of its label, so the line keeps changing size. The second problem is below: content inside a scrolling page cannot use Flutter's normal fade between two views.

## Approach
The package draws the line itself at a chosen width, with gradients, shadows or a stretch while moving. For the content, it provides a switcher made for scrolling pages.

![One line width under every tab, in several styles](indicator.webp)
![Tab content inside a scrolling page](switcher.webp)

## A decision worth explaining
Only the new content fades in; the old content leaves at once. Scrolling sections cannot be stacked on top of each other, so a true cross-fade would need a trick that breaks scrolling. I kept the honest version and left out the settings that would have had no effect.

## Result
It works with Flutter's own tab bar and does not depend on Material, so it fits either version of that library. Badges, centring the active tab and swiping between tabs are included. There are about 100 tests.

## Limits
It adds to a tab bar and does not replace it.
