title: ci-workflows
summary: Keeps the checks for all my repositories in one place, so a fix is made once.
kind: tool
source: public

## Problem
Every repository needs the same checks: format, analysis, tests, known vulnerabilities, leaked secrets. Copied into each one, they drift apart. A fix reaches three projects and is forgotten in ten.

## Approach
The checks live in one public repository as reusable GitHub Actions workflows. A project keeps a short file that says which ones it wants and with which versions. There are workflows for Python services, Flutter apps and Dart packages, and for publishing to PyPI, pub.dev and GitHub Pages.

![Recent runs of the repository's own checks](runs.webp)

## A decision worth explaining
There was once a workflow that deployed to a server, and I removed it. It needed a runner inside the private network, which is a permanent open door for a small gain when one person deploys. The README keeps the reasons and says when the decision should be looked at again.

## Publishing without stored passwords
Releases to PyPI and pub.dev use a short-lived identity that GitHub gives to that single run. There is no long-lived token to leak or to renew. Only the Android workflow can read a signing key, and only when a signed build is asked for.

## Result
My packages and most of my apps are checked by the same rules. Each project pins an exact version, so a change here never surprises it, and Dependabot proposes the update.

## Limits
It covers the tools I use, not every language. It checks and publishes, and leaves putting a service on a server to the project itself.
