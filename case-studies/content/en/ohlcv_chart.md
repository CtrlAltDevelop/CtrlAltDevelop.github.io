title: ohlcv_chart
summary: A full trading chart drawn by Flutter itself, with no web page hidden inside the app.
kind: dart

## Problem
Most mobile trading apps show their chart inside an embedded browser. It loads separately, ignores the app's theme and gestures, and every tap has to cross between two worlds. Simple Flutter chart libraries avoid that, but stop long before what a trader expects.

## Approach
The chart is drawn on Flutter's canvas. Price, indicators, drawings and crosshair share one coordinate system, so they stay aligned while the user zooms and pans. Indicators and drawings are plain data: they can be saved as JSON, undone and restored.

![Candles with indicators, volume and crosshair](candles.webp)
![Drawings on the chart](drawing.webp)

## A decision worth explaining
Values from a higher timeframe never change after the fact. Many charts quietly redraw an hourly signal on a five-minute chart once the hour ends, which makes a strategy look better in hindsight than it was. Here a value appears only when it was really known.

![A higher timeframe drawn on a lower one](higher-timeframe.webp)

## Result
Version 3.5 has 46 indicators, 29 drawing tools and 55 other chart widgets. Only visible candles are drawn, so 50,000 candles of history cost no more per frame than a short one; that case became 13.5 times faster in version 2.3.1. It has about 1,750 tests and draws the charts in BTCB Exchange.

![Order flow by price](footprint.webp)
![Market depth](depth.webp)
![Equity and drawdown](equity.webp)

## Limits
It needs Flutter 3.44 or newer, because it is built on the separate `material_ui` package. It is a large library; for one small line chart a lighter package is enough.
