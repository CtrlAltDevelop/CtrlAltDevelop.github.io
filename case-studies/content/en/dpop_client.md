title: dpop_client
summary: Makes a stolen access token useless, by signing every request with a key that never leaves the device.
kind: dart

## Problem
A normal access token works for whoever holds it. The DPoP standard (RFC 9449) fixes this with a small signature on each request, but the rules are strict and servers rarely say which one was broken.

## Approach
The package creates and stores the key, builds the proof, handles nonces from the server and rotates keys. It includes a validator for tests. It never sends anything itself, so it fits any HTTP client.

![A proof built in the browser, from the live page](proof.webp)

## A decision worth explaining
Signing was too slow, so I replaced the slow part: one multiplication on the elliptic curve. A table prepared in advance turns hundreds of steps into 64. A proof went from about 2.8 ms to 0.23 ms. Changing cryptographic code calls for proof, so the tests compare the result with the original library for 250 random values and every single-bit value.

## Result
The same package signs requests in Flutter apps, servers and command-line tools. It is tested in CI against my own OAuth server, and has about 250 tests.

## Limits
Arithmetic in Dart is not constant-time. Where an attacker may be on the device itself, the key belongs in the platform's secure storage, and the package accepts such an external signer. The speed-up covers the common curve only.
