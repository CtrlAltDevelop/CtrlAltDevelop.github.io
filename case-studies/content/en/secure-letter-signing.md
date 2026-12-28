title: Secure Letter Signing
summary: Confidential letters that a manager can approve, and that show it if a word is changed later.
kind: product

## Problem
A scanned signature proves very little. It can be cut from one letter and pasted into another, and nobody can tell which version of the text the manager really approved.

## Approach
An employee writes the letter and sends it to the manager, who approves it, rejects it or asks for a revision. The decision and the exact text are signed together. Changing one character afterwards makes the check fail.

![The employee's page, with a preview of the letter](employee-desktop.webp)

## A decision worth explaining
There are two versions, because the people who need this do not all trust the same things. The offline version is three HTML files that never touch the network: letters are encrypted for the manager, whose key stays in one password-protected file. The company version runs on a server, where approval takes a PIN or a fingerprint. It is easier to use every day, but the running server can read the letters, and the documentation says so plainly.

![The manager's page](manager-desktop.webp)

## Revisions stay connected
A corrected letter keeps its number and points to the reply that asked for the change. The versions form a chain, so an older one cannot quietly take the place of a newer one.

## Result
The recipient can check a signed reply without calling anyone. In the server version signatures cannot be edited, and every action joins a linked log in which a missing or altered entry shows. Tasks, meetings, chat and other office tools sit around the letters, in Persian.

## Limits
Anyone who has both the manager's key file and its password can sign. In the server version, the server cannot prove that a fingerprint check really took place; it trusts a session that was set up with the PIN. If a company loses the key that protects its stored letters, nobody can read them again, so the key needs its own backup.
