title: sse_connect
summary: Server-sent events as a plain Dart stream, which comes back for what it missed.
kind: dart

## Problem
A server can push prices, progress or a language model's reply over one open HTTP response. The connection drops often, on phones above all. The app then has to notice, wait, connect again and ask for the part it missed. In a browser, the built-in client cannot send headers or a POST.

## Approach
There is one function, and it returns a stream. Listening connects and cancelling disconnects. Each call is its own connection, so any number can be open at once. After a drop the client tells the server the last event it saw, and a server that keeps a history sends the rest.

![After a drop, the server replays the two missed prices](resume.webp)

## A decision worth explaining
A dropped GET reconnects by itself, but a dropped POST does not. A POST may have started something, such as a paid reply from a language model, and repeating it could pay twice. The app can turn reconnecting on when repeating is safe.

![With the server down, each wait is longer than the last](down.webp)

## Result
A screen sees a gap after a drop, not an error. Only a problem that waiting cannot solve ends the stream, with a typed error that says what failed. The waits vary a little, so clients dropped together do not return together. The same code runs on phones, desktop, web and servers, and its only dependency is Dart's `http` package.

## Limits
Missed events come back only if the server numbers them and keeps a history. In a browser, a server on another address has to allow the request headers. It is a first version.
