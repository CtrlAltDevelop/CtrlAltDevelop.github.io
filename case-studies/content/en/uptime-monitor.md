title: Uptime Monitor
summary: Checks services in detail for the operators, and shows everyone else only what they need.
kind: service

## Problem
The people who run services need the exact error. The people walking past the office screen need to know whether things are up. One page for both either says too little or shows internal addresses to anyone who looks.

## Approach
There are three separate parts. Operators describe services in the admin, a worker runs the checks, and a public page reads the results. There are eleven kinds of check, from a ping or a web page to certificate expiry, mail servers and databases.

![The public status page, with demo services](public-dashboard.webp)

## A decision worth explaining
The public side never returns an address, a port or an error message. It is left out of the answer itself, not hidden on the page. A status page is often open to the internet, and a helpful error message is also helpful to an attacker.

![The admin dashboard](admin-dashboard.webp)
![The list of services](admin-services.webp)
![Adding a service](admin-service-form.webp)

## Made for a wall
The public page fits its tiles to the screen, so a television shows every service without scrolling. Problems move to the front, and each tile carries a bar with thirty days of history.

## Result
Outages are recorded and announced by webhook or email, and planned maintenance keeps them quiet. If the worker itself stops, the page says so, because old green tiles are worse than no page. The live demo is a snapshot of this page.

## Limits
Checks run from one place, so a network problem near the monitor can look like an outage. It needs its worker running as well as the website. It is meant for a small team, not for thousands of services.
