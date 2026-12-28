title: app_bugsink
summary: Runs an error tracker on your own server, with updates and backups that are hard to get wrong.
kind: tool

## Problem
An app fails on somebody's phone and nobody hears about it. Error tracking services solve this, but they receive details about users and code. Running one yourself keeps the data at home, and brings a new worry: the day an update or a backup goes wrong.

## Approach
Bugsink is an open-source error tracker that understands the Sentry format, so existing apps only need a new address. This project does not change it. It packages it with PostgreSQL in Docker, and adds the scripts for setting up, updating, backing up and restoring.

![Errors grouped into issues, with invented data](issues.webp)
![One error, with the values at that moment](issue.webp)

## A decision worth explaining
A restore never overwrites the running database. The backup is first loaded into a new database, and only if that succeeds do the two change names. The old one is kept. A test mode does the first half alone, so a backup can be proven good on an ordinary day and not during an emergency.

## Updates that stop in time
Before an update, the script makes a backup. It refuses to continue if the database password has changed, or if the new PostgreSQL version cannot read the old data. It then waits until both services report that they are healthy.

## Result
Setting up takes one command to create the secrets and one to start. Each backup is checked right after it is written, and older ones are removed only after a good one exists.

## Limits
It is one server without a standby, which suits a small team. The tracker itself is the work of the Bugsink project; mine is the packaging around it.
