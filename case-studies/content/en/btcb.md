title: BTCB Exchange
summary: Spot, futures and OTC trading in one Flutter app, with charts drawn by the app itself.
kind: product

## Problem
Spot, futures and instant conversion are three different ways to trade, with different orders and different risks. A trader still expects one account, one wallet view and prices that move at the same moment everywhere.

## Approach
One Flutter codebase serves Android, iOS, the web and Windows. The three markets share sign-in, charts and live data, and each has its own order flow. Prices, the order book and recent trades arrive over WebSocket.

![Home](home.webp)
![Spot trading](spot.webp)
![Futures trading](futures.webp)

## A decision worth explaining
The app has a demo exchange inside it. In demo mode only the data sources are swapped, so the screens and the trading rules run exactly as they do with a real server. The whole app opens without a key or a backend, and every picture on this page was taken that way.

## Charts and wallet
The chart is drawn by Flutter, not by a web page inside the app, so open positions and orders appear as lines on it. Funding, spot and futures balances are kept apart, with transfers between them.

![Chart with order book](chart.webp)
![Wallet](wallet.webp)

## Security
Requests are signed with DPoP, so a copied token is not enough to use an account. Two-factor sign-in, a pattern or biometric lock and the device's secure storage protect the rest.

## Result
All three markets work from one account, in nine interface languages. Parts that were useful elsewhere became open-source packages, among them `ohlcv_chart`, `socket_hub` and `diamond_percent_slider`.

## Limits
The project is in beta. The figures in the pictures are demo data, and nothing here is financial advice.
