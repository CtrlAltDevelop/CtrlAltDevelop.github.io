title: power_cut
summary: Warns a few minutes before a scheduled power cut, so the work is saved in time.
kind: tool

## Problem
When power cuts follow a timetable, everybody knows the time and still forgets it. The computer goes off in the middle of a sentence. A calendar reminder is easy to miss, and it does not help to shut down.

## Approach
A pop-up appears a few minutes before each cut and stays until it is answered. It can be snoozed for a minute, and it can shut the computer down. It is built only on what macOS and Windows already have, so there is no program to install and nothing runs in the background.

![A preview shows what would change; a wrong time is refused](dry-run.webp)

## A decision worth explaining
A late warning is not shown. If the computer was off at the time of the cut and is switched on an hour later, the system would normally deliver the missed reminder. A warning about something that has already happened teaches people to ignore the next one, so it is dropped.

## For people who do not use a terminal
A menu opens with a double-click and can set up, test, pause and remove the reminders. The user enters the real time of the cut, and the script works out when to warn. The guide is in English and Persian.

## Result
It is set up once and survives restarts and power cuts. It can run on chosen days only, or skip just today. Removing it leaves nothing behind.

## Limits
It follows the times it is given and does not read the electricity company's timetable. The computer has to be awake for the warning to appear.
