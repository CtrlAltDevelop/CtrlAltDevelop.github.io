title: oauth-dpop-server
summary: Issues access tokens that are useless to anyone who copies them.
kind: service

## Problem
An ordinary access token works for whoever holds it. If one is copied from a log, a proxy or a browser extension, the server cannot tell the thief from the owner until the token expires.

## Approach
Every token is tied to a key that stays on the user's device, using the DPoP standard. Each request carries a small signed proof made for that one address and that moment. A copied token arrives without a valid proof and is refused.

![A bearer token compared with a bound one, from the project page](why.webp)

## A decision worth explaining
DPoP is not a setting here. Every token is bound, for every client, and there is no weaker mode to fall into. The same strictness goes for the older parts of the flow: PKCE is required, and redirect addresses must match exactly.

![What happens in one request, from the project page](flow.webp)

## Following the standard to the letter
Each check the DPoP standard requires has its own test, named after the step. The Dart package `dpop_client` is the other half of the conversation, and it is run against this server on every push, so the two cannot drift apart.

## Result
Refresh tokens change on every use, and reusing an old one ends the whole grant. Signing keys can be replaced without signing anyone out. A small library, `ninja_dpop`, lets another Django Ninja API accept these tokens with the same checks.

## Limits
A stolen private key is still a stolen key. An API that checks tokens by itself accepts a revoked one until it expires, at most five minutes later. Without Redis the protection against repeated proofs is lost, and there is deliberately no fallback.
