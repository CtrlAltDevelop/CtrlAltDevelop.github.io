import 'dart:js_interop';

import 'package:web/web.dart' as web;

import 'protocol.dart';

/// The messages of the page this chart is framed in. Anything from another window or origin is ignored; a message that
/// is ours and wrong is dropped with a warning in the console.
Stream<HostMessage> hostMessages() async* {
  await for (final event in web.window.onMessage) {
    if (event.origin != web.window.location.origin) continue;
    if (event.source != web.window.parent) continue;
    try {
      final message = parseMessage(event.data.dartify());
      if (message == null) continue;
      if (message is ThemeMessage) _paintPage(message.dark);
      yield message;
    } on FormatException catch (error) {
      web.console.warn('exchange-chart: ${error.message}'.toJS);
    }
  }
}

/// Tells the page the chart is listening.
void sendReady() => web.window.parent?.postMessage(
  {'type': 'ready'}.jsify(),
  web.window.location.origin.toJS,
);

/// A frame whose colour scheme is not the page's gets an opaque white or black background from the browser.
void _paintPage(bool dark) =>
    (web.document.documentElement as web.HTMLElement?)?.style.colorScheme = dark
    ? 'dark'
    : 'light';
