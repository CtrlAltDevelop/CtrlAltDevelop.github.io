title: PhoneDock
summary: Gives an old phone or tablet a second job, as a panel on the desk.
kind: product

## Problem
An old phone still has a good touch screen, a battery and Wi-Fi. Using it beside a computer is harder than it should be, because every model has a different size and shape, and a layout made for one looks wrong on the next.

## Approach
A small program on the computer serves the panel, and a Flutter app on the phone finds it and shows it full screen. The phone reports its real screen size, so the layout is edited on the computer at the right shape, with a live preview beside it.

![The panel on a phone](panel-landscape.webp)

![The layout editor](layout-editor.webp)
![Paired devices](devices.webp)

## A decision worth explaining
A touch can only start something that is already in that device's saved layout. The phone never sends a command, only a request to press a button that the computer knows. A new phone also gets nothing until it is approved on the computer, so being on the same Wi-Fi is not enough.

## Any screen will do
A phone that cannot run the app can open the panel in its browser. Each device keeps its own pages, and a change in the editor appears on the phone as soon as it is saved.

![The panel held upright](panel-portrait.webp)

## Result
Widgets cover system load, weather, timers, checklists, media control and shortcuts to apps and addresses. The computer side runs on macOS, Windows and Linux, and the phone app on Android 7 and iOS 15 or newer.

## Limits
Traffic on the local network is not encrypted yet, so it belongs on a trusted Wi-Fi only. The iOS app has to be signed by the person who installs it. "Now playing" does not show the track name yet.
