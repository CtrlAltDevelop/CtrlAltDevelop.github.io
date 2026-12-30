import 'dart:async';

import 'package:exchange_chart/chart_app.dart';
import 'package:exchange_chart/chip_button.dart';
import 'package:exchange_chart/protocol.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ohlcv_chart/ohlcv_chart.dart';

Map<String, Object?> candle(num t, {Object? o = 100, Object? h = 102}) => {
  't': t,
  'o': o,
  'h': h,
  'l': 99,
  'c': 101,
  'v': 5,
};

Map<String, Object?> candles(List<Object?> list, {Object? seconds = 5}) => {
  'type': 'candles',
  'seconds': seconds,
  'list': list,
  'reset': true,
};

const theme = {
  'type': 'theme',
  'dark': false,
  'up': '#0A7F5A',
  'down': '#c0304a',
  'bg': '#F3F1FA',
  'ink': '#1C1A34',
  'line': '#CFCAE6',
};

void main() {
  test('reads candles with numbers or decimal strings, seconds or millis', () {
    final message =
        parseMessage(
              candles([candle(1700000000, o: '100.25'), candle(1700000005000)]),
            )!
            as CandlesMessage;

    expect(message.seconds, 5);
    expect(message.reset, isTrue);
    expect(message.list.first.open, 100.25);
    expect(
      message.list.last.dateTime!.difference(message.list.first.dateTime!),
      const Duration(seconds: 5),
    );
  });

  test('reads the theme, the language and the orders', () {
    final colours = parseMessage(theme)! as ThemeMessage;
    final orders =
        parseMessage({
              'type': 'orders',
              'list': [
                {'price': '99.5', 'side': 'sell'},
              ],
            })!
            as OrdersMessage;

    expect(colours.up, const Color(0xFF0A7F5A));
    expect(colours.dark, isFalse);
    expect(
      (parseMessage({'type': 'lang', 'code': 'fa'})! as LangMessage).code,
      'fa',
    );
    expect(orders.list.single.price, 99.5);
    expect(orders.list.single.side, TradeSide.sell);
  });

  test('ignores messages that are not for the chart', () {
    for (final other in [
      null,
      'hi',
      3,
      <Object?>[],
      {},
      {'type': 'other'},
    ]) {
      expect(parseMessage(other), isNull);
    }
  });

  test('refuses messages with a wrong shape', () {
    for (final wrong in [
      candles([], seconds: 0),
      candles([], seconds: 1.5),
      candles([null]),
      candles([candle(-1)]),
      candles([candle(1, o: 'NaN')]),
      candles([candle(1, h: 100.5)]), // the high is under the close
      candles(List.filled(5001, candle(1))),
      {'type': 'candles', 'seconds': 5, 'list': 'x'},
      {...theme, 'bg': 'red'},
      {...theme, 'dark': 1},
      {'type': 'lang', 'code': 4},
      {
        'type': 'orders',
        'list': [
          {'price': 1, 'side': 'hold'},
        ],
      },
    ]) {
      expect(
        () => parseMessage(wrong),
        throwsFormatException,
        reason: '$wrong',
      );
    }
  });

  testWidgets('fits in 320x220 in every language and follows updates', (
    tester,
  ) async {
    tester.view
      ..physicalSize = const Size(320, 220)
      ..devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final messages = StreamController<HostMessage>();
    var ready = false;
    Future<void> send(Map<String, Object?> data) async {
      messages.add(parseMessage(data)!);
      await tester.pump();
      await tester.pump();
    }

    await tester.pumpWidget(
      ChartApp(messages: messages.stream, onReady: () => ready = true),
    );
    expect(ready, isTrue);
    expect(find.byType(KChartWidget), findsNothing);

    await send(
      candles([for (var i = 0; i < 90; i++) candle(1700000000 + i * 5)]),
    );
    await send(theme);
    for (final code in ['en', 'de', 'fa-IR']) {
      await send({'type': 'lang', 'code': code});
    }
    expect(find.text('باز ۱۰۰٫۰۰'), findsOneWidget);

    await send({
      ...candles([candle(1700000000 + 89 * 5, o: 100.5), candle(1700000450)]),
      'reset': false,
    });
    final chart = tester.widget<KChartWidget>(find.byType(KChartWidget));
    expect(chart.candles, hasLength(91));
    expect(chart.candles![89].open, 100.5);

    expect(find.bySemanticsLabel(RegExp('^نمودار کندل')), findsOneWidget);

    expect(chart.indicators, hasLength(1));
    await tester.tap(find.byType(ChipButton).last);
    await tester.pump();
    expect(
      tester.widget<KChartWidget>(find.byType(KChartWidget)).indicators,
      hasLength(2),
    );
    await messages.close();
    await tester.pumpWidget(const SizedBox());
  });
}
