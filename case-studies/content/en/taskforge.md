title: TaskForge
summary: Sprints, tasks and documents in a workspace the team hosts itself.
kind: product

## Problem
Teams that outgrow a simple task list usually rent a large one. Basic features sit behind higher plans, pages load slowly, and the project's history lives on somebody else's server.

## Approach
One Flutter client covers the web, phones, tablets and desktop. The Django backend speaks three ways, each with one job: REST for sign-in, files and outside tools, gRPC for the app's own data, and WebSocket to tell clients that something changed.

![The board on macOS](macos-board.webp)
![The list on macOS](macos-list.webp)

## A decision worth explaining
Every row that can be edited has a version number, and an edit says which version it started from. If somebody else saved first, the server refuses and returns the current row, so the app can merge the two. Without this, the last person to press save silently erases the other's work.

## One set of rules
Permissions and business rules live in one layer, and the three ways in are thin covers over it. A person who may not see a project cannot reach it by a different door.

![The timeline on an iPad](ipad-timeline.webp)
![The board in Persian, right to left](board-fa-rtl.webp)

## On a phone
The same projects open on iOS, with the layout rearranged for one hand.

![Home](ios-home.webp)
![List](ios-project.webp)
![Board](ios-board.webp)

## Result
Tasks with subtasks and dependencies can be seen as a list, board, calendar or timeline. Sprints, documents, chat, time tracking, automations and dashboards share the same workspace, and projects can be imported from Jira, ClickUp or CSV.

## Limits
It does not match everything Jira and ClickUp offer, and some features still need further checking. A team that hosts it is responsible for its own updates and backups. The pictures show a demo workspace.
