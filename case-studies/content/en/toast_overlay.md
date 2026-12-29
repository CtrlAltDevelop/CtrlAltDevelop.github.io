title: toast_overlay
summary: An error message with a reference number the user can copy for support.
kind: dart

## Problem
"Something went wrong" helps nobody. The user has nothing to quote, and support has nothing to search for. In Flutter, the standard message can also end up hidden behind a dialog.

## Approach
The message appears above everything, including dialogs, and survives a change of screen. It can show a reference id with a copy button, and a ring that counts down to dismissal.

![A reference id that can be copied](reference.webp)
![Several messages, stacked](stacked.webp)

## A decision worth explaining
The package does not depend on the app's texts, theme or images; they are handed to it. A message shown at the worst moment should not fail because a translation or asset is missing.

## Result
A running task can be followed in one message: working, then done or failed. Repeats are grouped with a counter. Errors are announced to screen readers at once and other messages politely. There are about 130 tests.

![The four kinds of message](kinds.webp)

## How it differs from queued_toast
`queued_toast` is for many short messages. This one is for the few that matter, where the person may need to act or report something.

## Limits
A new message replaces the current one unless stacking is switched on. The app must already use the `material_ui` package.
