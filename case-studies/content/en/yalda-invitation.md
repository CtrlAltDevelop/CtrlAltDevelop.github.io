title: Yalda invitation
summary: A Persian invitation that opens like a sealed envelope, and looks the same on every phone.
kind: product

## Problem
An invitation is designed in exact colours, but it is opened on whatever phone the guest has. Some phone browsers recolour every page when their dark mode is on, and the page has no way to refuse. Cream paper turns grey, and dark red ink becomes pink.

## Approach
The guest sees an envelope with a gold wax seal. A touch lifts the seal, the flaps turn open in real perspective, and the card is inside. The poem is written line by line in time with the music, and buttons lead to the venue in two map apps.

![The sealed envelope](sealed.webp)
![The card as it opens](card.webp)

## A decision worth explaining
Those browsers recolour text, boxes and pictures, but never a canvas. So on those phones the ordinary page still does the layout, links and swiping, but is made invisible, and the same card is painted on a canvas above it. If anything in that painting fails, it switches itself off and the normal page returns.

## Small things that decide whether it works
A phone's own font-size setting is measured and cancelled, so the design does not break for people who use large text. They can pinch to enlarge the whole card instead. Phones without 3D get a flat envelope. The song loads only after the envelope is ready, so it never delays the first view.

## Result
Guests open one link and see the same card, with music and directions. Everything it needs, including fonts and pictures, comes from the same address.

## Limits
It was made for one evening and one design, and is not a general invitation builder. It is meant for a phone held upright; larger screens show the same tall card in the middle.
