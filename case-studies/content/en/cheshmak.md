title: Cheshmak
summary: A Persian app for emptying your head first, and choosing one thing to focus on later.
kind: product

## Problem
A thought arrives at a bad moment. Most task apps ask for a list, a date and a priority before they will save it, and by then the thought, or the will to write it down, is gone.

## Approach
Writing and organising are separate steps. The new task sheet needs one line; a note, a day and a "matters to me" mark are optional. Later, the user sorts what they collected and picks a single item as the current focus.

![Welcome: empty your mind](onboarding.webp)
![Home, with today's focus](home.webp)
![A new task needs one line](new-task.webp)

## A decision worth explaining
A failed request never empties the screen. Each screen keeps the last good data it had, and an error appears as a short message above it. For an app whose promise is "your thoughts are safe here", a blank page would be the worst possible answer.

## Persian first
Persian is the language the app ships in, so direction, digits and dates follow it instead of being mirrored afterwards. No text is written directly in the code, which keeps other languages possible.

![Tasks for today and for any time](tasks.webp)
![Achievements](achievements.webp)

## Result
A user can record several ideas in one sitting, then choose one to work on. The Flutter app runs on Android and iOS with a Django API behind it, and the app's API client is generated from the server's own schema.

## Limits
Persian is the only language the app ships with today. The pictures come from a local run with sample data.
