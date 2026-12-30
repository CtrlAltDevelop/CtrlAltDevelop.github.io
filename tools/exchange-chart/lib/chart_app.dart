import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/gestures.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:ohlcv_chart/ohlcv_chart.dart';

import 'chip_button.dart';
import 'protocol.dart';
import 'words.dart';

/// Until the page sends its colours: nothing behind, and an ink that can be read on dark and on light.
const _unset = ThemeMessage(
  dark: true,
  up: Color(0xFF3FC79A),
  down: Color(0xFFFF6E7F),
  bg: Color(0x00000000),
  ink: Color(0xFF8A86B0),
  line: Color(0xFF8A86B0),
);

/// Older candles than this many are dropped, so a page left open does not grow.
const _keepCandles = 1000;

/// Height of the row with the buttons and the readout.
const _headerHeight = 26.0;

/// The volume pane needs this much height to leave the candles enough.
const _volumeFrom = 300.0;

/// Draws whatever [messages] say and nothing else: it holds no market of its own.
class ChartApp extends StatefulWidget {
  const ChartApp({required this.messages, required this.onReady, super.key});

  final Stream<HostMessage> messages;

  /// Called once the first frame is up and messages are being heard.
  final VoidCallback onReady;

  @override
  State<ChartApp> createState() => _ChartAppState();
}

class _ChartAppState extends State<ChartApp> {
  final _chart = KChartController();
  final _scope = FocusScopeNode(
    traversalEdgeBehavior: TraversalEdgeBehavior.leaveFlutterView,
  );
  late final StreamSubscription<HostMessage> _messages;

  List<KLineEntity> _candles = const [];
  int _seconds = 60;
  ThemeMessage _theme = _unset;
  Words _words = Words.of('en');
  List<ChartOrder> _orders = const [];
  bool _average = true, _bands = false, _focused = false, _touch = false;
  int? _under;
  ChartVisibleRange? _inView;

  @override
  void initState() {
    super.initState();
    _messages = widget.messages.listen(_apply);
    WidgetsBinding.instance.addPostFrameCallback((_) => widget.onReady());
  }

  @override
  void dispose() {
    _messages.cancel();
    _chart.dispose();
    _scope.dispose();
    super.dispose();
  }

  void _apply(HostMessage message) => setState(() {
    switch (message) {
      case CandlesMessage():
        _applyCandles(message);
      case ThemeMessage():
        _theme = message;
      case LangMessage(:final code):
        _words = Words.of(code);
      case OrdersMessage(:final list):
        _orders = list;
    }
  });

  void _applyCandles(CandlesMessage message) {
    final fresh = message.reset || message.seconds != _seconds;
    final all = _merge(fresh ? const [] : _candles, message.list);
    final extra = all.length - _keepCandles;
    _candles = extra > 0 ? all.sublist(extra) : all;
    _seconds = message.seconds;
    if (fresh) {
      _under = null;
      _chart.scrollToNow(animated: false);
    }
  }

  /// One candle for each time, oldest first; where both lists have one, [updates] wins.
  static List<KLineEntity> _merge(
    List<KLineEntity> candles,
    List<KLineEntity> updates,
  ) {
    final byTime = {
      for (final candle in [...candles, ...updates]) candle.dateTime!: candle,
    };
    return [for (final time in byTime.keys.toList()..sort()) byTime[time]!];
  }

  /// Left and right move through time, up and down zoom, Home and End go to the two ends.
  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    final view = _inView;
    if (event is KeyUpEvent || view == null) return KeyEventResult.ignored;
    final step = (view.lastIndex - view.firstIndex) ~/ 4 + 1;
    final middle = (view.firstIndex + view.lastIndex) ~/ 2;
    switch (event.logicalKey) {
      case LogicalKeyboardKey.arrowLeft:
        _chart.goToIndex(math.max(0, middle - step), animated: false);
      case LogicalKeyboardKey.arrowRight
          when view.lastIndex + step < _candles.length:
        _chart.goToIndex(middle + step, animated: false);
      case LogicalKeyboardKey.arrowRight || LogicalKeyboardKey.end:
        _chart.scrollToNow(animated: false);
      case LogicalKeyboardKey.home:
        _chart.goToIndex(0, animated: false);
      case LogicalKeyboardKey.arrowUp:
        _chart.zoomIn();
      case LogicalKeyboardKey.arrowDown:
        _chart.zoomOut();
      default:
        return KeyEventResult.ignored;
    }
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) => WidgetsApp(
    color: _theme.bg,
    debugShowCheckedModeBanner: false,
    // No Navigator (it would write to the browser history), so the overlay for the tooltip and the way out of the frame
    // with Tab are set up here.
    builder: (context, _) => FocusScope(
      node: _scope,
      child: Overlay.wrap(
        child: ColoredBox(
          color: _theme.bg,
          child: DefaultTextStyle(
            style: TextStyle(color: _theme.ink, fontSize: 11),
            child: _candles.isEmpty
                ? Center(
                    child: Text(_words.waiting, textAlign: TextAlign.center),
                  )
                : _body(context),
          ),
        ),
      ),
    ),
  );

  /// Buttons first, then the chart, for Flutter and (sortKey) for the browser: if the two differ, Tab never leaves the frame.
  Widget _body(BuildContext context) => FocusTraversalGroup(
    policy: OrderedTraversalPolicy(),
    child: Stack(
      children: [
        Positioned.fill(
          top: _headerHeight,
          child: Semantics(
            container: true,
            image: true,
            sortKey: const OrdinalSortKey(1),
            label: _summary(),
            child: FocusTraversalOrder(
              order: const NumericFocusOrder(1),
              child: Focus(
                onKeyEvent: _onKey,
                onFocusChange: (focused) => setState(() => _focused = focused),
                child: ExcludeSemantics(
                  child: Listener(
                    onPointerDown: _onPointer,
                    onPointerHover: _onPointer,
                    child: DecoratedBox(
                      position: DecorationPosition.foreground,
                      decoration: BoxDecoration(
                        border: Border.all(
                          width: 2,
                          color: _focused && _byKeyboard
                              ? _theme.ink
                              : const Color(0x00000000),
                        ),
                      ),
                      child: LayoutBuilder(
                        builder: (context, box) =>
                            _candleChart(volume: box.maxHeight >= _volumeFrom),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
        Positioned(
          left: 2 * ChipButton.size + 6,
          right: 8,
          top: 0,
          height: _headerHeight,
          child: ExcludeSemantics(child: _readout()),
        ),
        Positioned(
          left: 2,
          top: 0,
          child: Semantics(
            container: true,
            explicitChildNodes: true,
            sortKey: const OrdinalSortKey(0),
            child: FocusTraversalOrder(
              order: const NumericFocusOrder(0),
              child: FocusTraversalGroup(
                child: Row(
                  children: [
                    ChipButton(
                      label: 'MA',
                      on: _average,
                      theme: _theme,
                      onTap: () => setState(() => _average = !_average),
                    ),
                    ChipButton(
                      label: 'BOLL',
                      on: _bands,
                      theme: _theme,
                      onTap: () => setState(() => _bands = !_bands),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ],
    ),
  );

  /// Flutter reports a finger as hovering just before it lands, and the crosshair that starts then would never leave. With a
  /// finger it is there while it is held down.
  void _onPointer(PointerEvent event) {
    final touch = event.kind == PointerDeviceKind.touch;
    if (touch && event is PointerDownEvent) _chart.hideCrosshair();
    if (touch != _touch) setState(() => _touch = touch);
  }

  bool get _byKeyboard =>
      FocusManager.instance.highlightMode == FocusHighlightMode.traditional;

  /// Open, high, low and close of the candle under the crosshair, or of the newest one.
  Widget _readout() {
    final index = _under;
    final candle = index != null && index < _candles.length
        ? _candles[index]
        : _candles.last;
    final values = [candle.open, candle.high, candle.low, candle.close];
    return FittedBox(
      fit: BoxFit.scaleDown,
      alignment: Alignment.centerRight,
      child: Row(
        textDirection: TextDirection.ltr,
        spacing: 8,
        children: [
          for (final (i, value) in values.indexed)
            Text('${_words.ohlc[i]} ${_words.price(value)}'),
        ],
      ),
    );
  }

  Widget _candleChart({required bool volume}) => KChartWidget(
    _candles,
    _colors(),
    controller: _chart,
    indicators: [
      if (_average) MaIndicator(period: 20, color: _averageColor),
      if (_bands) BollIndicator(),
    ],
    orders: [
      for (final order in _orders)
        ChartOrder(
          id: order.id,
          price: order.price,
          side: order.side,
          label: order.side == TradeSide.buy ? _words.buy : _words.sell,
          draggable: false,
        ),
    ],
    volHidden: !volume,
    volumeHeight: 48,
    xFrontPadding: 64,
    chartStyle: const ChartStyle(gridRows: 4, gridColumns: 3),
    chartTranslations: ChartTranslations(jumpToNow: _words.latest),
    priceFormatter: _words.price,
    dateFormatter: _time,
    onCrosshairChanged: (index) => setState(() => _under = index),
    onVisibleRangeChanged: (range) => setState(() => _inView = range),
    crosshairOnHover: !_touch,
    showInfoDialog: false,
    showContextMenu: false,
  );

  Color get _averageColor =>
      _theme.dark ? const Color(0xFFF2C879) : const Color(0xFF8A5A00);

  ChartColors _colors() {
    final soft = _theme.ink.withValues(alpha: .75);
    final onUp = _theme.up.computeLuminance() > .3
        ? const Color(0xFF14122A)
        : const Color(0xFFFFFFFF);
    return ChartColors(
        bgColor: _theme.bg,
        gridColor: _theme.line,
        upColor: _theme.up,
        dnColor: _theme.down,
        nowPriceUpColor: _theme.up,
        nowPriceDnColor: _theme.down,
        nowPriceTextColor: onUp,
        volColor: soft,
        defaultTextColor: soft,
        maxColor: soft,
        minColor: soft,
        crossTextColor: _theme.ink,
        hCrossColor: soft,
        vCrossColor: _theme.ink.withValues(alpha: .25),
        selectFillColor: _theme.bg,
        selectBorderColor: _theme.line,
      )
      ..buyColor = _theme.up
      ..sellColor = _theme.down;
  }

  /// The visitor's own clock: with seconds for short candles, the date for long ones.
  String _time(KLineEntity candle, bool underCrosshair) {
    final time = candle.dateTime;
    if (time == null) return '';
    String two(int n) => '$n'.padLeft(2, '0');
    final date = '${time.year}-${two(time.month)}-${two(time.day)}';
    if (_seconds >= Duration.secondsPerDay) return _words.number(date);
    final clock = '${two(time.hour)}:${two(time.minute)}';
    return _words.number(
      _seconds % 60 == 0 ? clock : '$clock:${two(time.second)}',
    );
  }

  /// What a screen reader hears for the candles in view.
  String _summary() {
    final view = _inView;
    if (view == null || view.lastIndex >= _candles.length) return '';
    final seen = _candles.sublist(view.firstIndex, view.lastIndex + 1);
    return _words.summary
        .replaceFirst('{n}', _words.number('${seen.length}'))
        .replaceFirst(
          '{high}',
          _words.price(seen.map((c) => c.high).reduce(math.max)),
        )
        .replaceFirst(
          '{low}',
          _words.price(seen.map((c) => c.low).reduce(math.min)),
        )
        .replaceFirst('{last}', _words.price(_candles.last.close));
  }
}
