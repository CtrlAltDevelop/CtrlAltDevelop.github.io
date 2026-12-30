import 'dart:ui' show Color;

import 'package:ohlcv_chart/ohlcv_chart.dart';

/// What the page may tell the chart. README.md describes the messages.
sealed class HostMessage {
  const HostMessage();
}

class CandlesMessage extends HostMessage {
  const CandlesMessage(this.seconds, this.list, {required this.reset});

  /// How long one candle lasts.
  final int seconds;
  final List<KLineEntity> list;

  /// Whether [list] replaces what is drawn instead of updating it.
  final bool reset;
}

class ThemeMessage extends HostMessage {
  const ThemeMessage({
    required this.dark,
    required this.up,
    required this.down,
    required this.bg,
    required this.ink,
    required this.line,
  });

  final bool dark;
  final Color up, down, bg, ink, line;
}

class LangMessage extends HostMessage {
  const LangMessage(this.code);

  final String code;
}

class OrdersMessage extends HostMessage {
  const OrdersMessage(this.list);

  final List<ChartOrder> list;
}

const _maxCandles = 5000, _maxOrders = 100, _maxSeconds = 7 * 24 * 3600;

/// Times below this are seconds, above it milliseconds (it is the year 5138 in one and 1973 in the other).
const _secondsLimit = 100000000000;

/// The largest time a JavaScript date can hold.
const _maxMillis = 8640000000000000;

/// Reads one message. Null for something that is not meant for the chart, a [FormatException] for one that is and is wrong.
HostMessage? parseMessage(Object? data) {
  if (data is! Map) return null;
  return switch (data['type']) {
    'candles' => CandlesMessage(
      _seconds(data['seconds']),
      _candles(data['list']),
      reset: _bool(data['reset'] ?? false, 'reset'),
    ),
    'theme' => ThemeMessage(
      dark: _bool(data['dark'], 'dark'),
      up: _color(data['up'], 'up'),
      down: _color(data['down'], 'down'),
      bg: _color(data['bg'], 'bg'),
      ink: _color(data['ink'], 'ink'),
      line: _color(data['line'], 'line'),
    ),
    'lang' => LangMessage(_lang(data['code'])),
    'orders' => OrdersMessage(_orders(data['list'])),
    _ => null,
  };
}

int _seconds(Object? value) {
  final seconds = _number(value, 'seconds');
  if (seconds < 1 || seconds > _maxSeconds || seconds != seconds.truncate()) {
    throw FormatException('seconds is out of range: $value');
  }
  return seconds.toInt();
}

List<KLineEntity> _candles(Object? value) {
  final list = _list(value, _maxCandles);
  return [for (final item in list) _candle(item)];
}

KLineEntity _candle(Object? value) {
  if (value is! Map) throw FormatException('not a candle: $value');
  final o = _number(value['o'], 'o'), h = _number(value['h'], 'h');
  final l = _number(value['l'], 'l'), c = _number(value['c'], 'c');
  final v = _number(value['v'], 'v');
  if (l <= 0 || v < 0 || l > o || l > c || h < o || h < c) {
    throw FormatException('not a possible candle: $value');
  }
  return KLineEntity.fromCustom(
    open: o,
    high: h,
    low: l,
    close: c,
    vol: v,
    dateTime: _time(value['t']),
  );
}

DateTime _time(Object? value) {
  final time = _number(value, 't');
  final millis = time < _secondsLimit ? time * 1000 : time;
  if (millis < 0 || millis > _maxMillis) {
    throw FormatException('t is out of range: $value');
  }
  return DateTime.fromMillisecondsSinceEpoch(millis.round());
}

List<ChartOrder> _orders(Object? value) {
  final list = _list(value, _maxOrders);
  return [for (final (index, item) in list.indexed) _order(index, item)];
}

ChartOrder _order(int index, Object? value) {
  if (value is! Map) throw FormatException('not an order: $value');
  final price = _number(value['price'], 'price');
  if (price <= 0) throw FormatException('price is out of range: $price');
  return ChartOrder(
    id: '$index',
    price: price,
    side: switch (value['side']) {
      'buy' => TradeSide.buy,
      'sell' => TradeSide.sell,
      final other => throw FormatException('side is not buy or sell: $other'),
    },
    draggable: false,
  );
}

List<Object?> _list(Object? value, int max) {
  if (value is! List) throw const FormatException('list is not a list');
  if (value.length > max) throw FormatException('list is longer than $max');
  return value;
}

/// The desk writes prices as decimal strings, so both those and numbers are read.
double _number(Object? value, String name) {
  final number = switch (value) {
    num() => value.toDouble(),
    String() => double.tryParse(value),
    _ => null,
  };
  if (number == null || !number.isFinite) {
    throw FormatException('$name is not a number: $value');
  }
  return number;
}

bool _bool(Object? value, String name) =>
    value is bool ? value : throw FormatException('$name is not true or false');

String _lang(Object? value) => value is String && value.length <= 20
    ? value
    : throw FormatException('code is not a language: $value');

final _hex = RegExp(r'^#[0-9a-fA-F]{6}$');

Color _color(Object? value, String name) =>
    value is String && _hex.hasMatch(value)
    ? Color(0xFF000000 | int.parse(value.substring(1), radix: 16))
    : throw FormatException('$name is not #RRGGBB: $value');
