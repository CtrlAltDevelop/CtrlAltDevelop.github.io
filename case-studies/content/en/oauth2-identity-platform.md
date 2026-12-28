title: oauth2-identity-platform
summary: A complete sign-in server, built to show how the parts of modern token security fit together.
kind: service

## Problem
Sign-in, token renewal, consent and logout are usually explained one at a time. The difficult questions are between them: what should happen to every other session when one refresh token is used twice?

## Approach
The project implements OAuth 2.0 and OpenID Connect as one working system. It comes with two sample APIs, demo apps and a shared library that checks tokens, so a whole session can be followed from the first screen to the last logout.

![Sign in, with a password or a passkey](login-password-dark.webp)
![Consent for another company's app](consent-dark.webp)
![Create an account](register-dark.webp)

## A decision worth explaining
Refresh tokens work once. Each use replaces the token, and an old one that appears again is treated as stolen, so the tokens that came from it stop working too. This may sign out an honest user now and then. The alternative is a thief who stays signed in quietly.

## Attacks included
The defences come with the attacks they are meant to stop. A demo steals a token and uses it with and without DPoP, so the difference can be seen and not only read about. Each scenario has a test.

## Result
It covers PKCE, DPoP, passkeys, two-step verification, device sign-in, token exchange and single logout, with an admin area where sensitive changes need two people. There are about 300 tests in the default suite, and browser tests run in real Chrome and WebKit.

## Limits
This is an educational project. It has not been audited or certified, and the official OpenID conformance tests have not been run. For production, use a maintained identity provider.
