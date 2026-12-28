title: storefront-demo
summary: A full shop, built to find out whether a project generator keeps its promises.
kind: product

## Problem
`django-ninja-starter` promises a working backend with sign-in, a shop, a wallet, support and more. A list of features proves nothing. The way to know is to install it like a stranger and build something real on it.

## Approach
The published package was installed from PyPI with every feature switched on, and a Flutter Web shop was built on the result. The shop uses the package's real API for its catalogue, bag, checkout, wallet and account.

![The shop](shop.webp)

![A product](product.webp)
![The bag](bag.webp)

## A decision worth explaining
The shop is checked against a running server, not only with isolated tests. Scripts create throwaway customers and demo money, then go through whole journeys: deposit, checkout, shipping, refund, password recovery and a lost second factor. The request limits stay switched on while they run. This work exposed two form defects, such as a cleared field that was never sent, and both now have a test.

## Beyond the catalogue
Customers can join a club, earn points for purchases and reviews, pay from a wallet and talk to support. A separate console lets an operator handle orders, products and approvals.

![The customer club](club.webp)

## Result
Backend tests, checks against a running server and complete customer journeys all passed. Along the way the shop gained the details that real ones need: a retry when the connection drops, sold-out items that cannot be added, and names that a screen reader can say.

## Limits
The online demo has no backend, so it opens in a clearly marked preview with a sample catalogue. Real payment and social sign-in need accounts with those providers. It is a demonstration and does not sell anything.
