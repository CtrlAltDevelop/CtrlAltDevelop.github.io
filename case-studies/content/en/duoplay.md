title: DuoPlay
summary: Twenty-seven small games for two people, with voice chat and no server to run.
kind: product

## Problem
Two friends want to play something for ten minutes. The usual price is an account, an install and adverts. For the person who builds it, the price is a server that has to be paid for every month.

## Approach
The site is only static files. One player creates a room and sends a link or a six-character code, and the two browsers then connect directly over WebRTC, for both the moves and the voice. A public service introduces them to each other and then steps out of the way.

![The menu](menu.webp)

## A decision worth explaining
The player who creates the room holds the rules. Their browser checks every message from the guest and sends back only what the guest may see, so a hidden ship or an unrevealed choice never reaches the other side. The robot opponent plays through the same messages, so it cannot see more than a friend would.

![Chess against the robot](chess.webp)
![Battleship](battleship.webp)
![Four in a row](four-in-a-row.webp)

## Two languages at once
Messages between the players carry the name of a text, not the text itself. One person can play in Persian while the other plays in English.

![The Persian menu on a phone](menu-fa-phone.webp)

## Result
There are twenty-seven games, from tic-tac-toe to chess, billiards and disc football. Against the robot they also work without internet after the first visit. The rules of each game are kept apart from the drawing and have their own tests.

## Limits
Closing the host's page ends the game, and a host who knows browser tools could cheat. Some mobile networks and VPNs block direct connections, and there is no relay server to fall back on.
