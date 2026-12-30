/// The few words the chart paints, and how a language writes numbers. The page sends the language, English is the default.
class Words {
  const Words({
    required this.ohlc,
    required this.buy,
    required this.sell,
    required this.latest,
    required this.waiting,
    required this.summary,
    this.point = '.',
    this.digits = '0123456789',
  });

  /// Short names of open, high, low and close.
  final List<String> ohlc;
  final String buy, sell;

  /// Tooltip of the button that goes back to the newest candle.
  final String latest;

  /// Shown before the first candle.
  final String waiting;

  /// What a screen reader hears, with {n}, {high}, {low} and {last}.
  final String summary;
  final String point, digits;

  static Words of(String code) => switch (code.split('-').first) {
    'fa' => _fa,
    'de' => _de,
    _ => _en,
  };

  String price(double value) => number(value.toStringAsFixed(2));

  /// [plain] with the decimal point and the digits of this language.
  String number(String plain) => plain.replaceAllMapped(
    RegExp('[0-9.]'),
    (m) => m[0] == '.' ? point : digits[int.parse(m[0]!)],
  );
}

const _en = Words(
  ohlc: ['O', 'H', 'L', 'C'],
  buy: 'Buy',
  sell: 'Sell',
  latest: 'Jump to the latest candle',
  waiting: 'Waiting for the first trade',
  summary:
      'Candle chart, {n} candles in view. High {high}, low {low}, last price {last}.',
);

const _de = Words(
  ohlc: ['E', 'H', 'T', 'S'],
  buy: 'Kauf',
  sell: 'Verkauf',
  latest: 'Zur neuesten Kerze',
  waiting: 'Warten auf den ersten Handel',
  summary:
      'Kerzenchart, {n} Kerzen sichtbar. Hoch {high}, Tief {low}, letzter Preis {last}.',
  point: ',',
);

const _fa = Words(
  ohlc: ['باز', 'بالا', 'پایین', 'بسته'],
  buy: 'خرید',
  sell: 'فروش',
  latest: 'رفتن به آخرین کندل',
  waiting: 'در انتظار اولین معامله',
  summary:
      'نمودار کندل، {n} کندل در دید. بیشترین {high}، کمترین {low}، آخرین قیمت {last}.',
  point: '٫',
  digits: '۰۱۲۳۴۵۶۷۸۹',
);
