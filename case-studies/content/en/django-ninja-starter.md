title: django-ninja-starter
summary: Starts a Django API project with the slow, risky parts already done, and only the ones you ask for.
kind: python

## Problem
The first weeks of a backend are always the same: settings, sign-in, second factor, tests, admin. They are dull enough to rush, and mistakes in sign-in are expensive.

## Approach
One command creates a project. Sign-in methods, second factors, social providers, content pages, notifications, shop, wallet and support are separate apps. An app that is not named in the settings adds no tables, no routes and no admin screens.

![Optional apps, from the project page](apps.webp)

## A decision worth explaining
Sign-in never reveals whether an account exists. An unknown address gets the same reply as a real one, and a password check does the same amount of work either way, so even the response time gives nothing away. It makes some error messages less helpful, and that is the right trade.

## Result
Several of my own projects started from it, among them TaskForge and the AI platform. A complete shop, storefront-demo, switches everything on to test the published package. The repository has more than 5,500 tests.

![From install to a running API, from the project page](start.webp)

## Limits
A generated project is yours: later versions do not update it automatically. Social sign-in and payments need accounts with each provider. For a tiny service, it is more structure than necessary.
