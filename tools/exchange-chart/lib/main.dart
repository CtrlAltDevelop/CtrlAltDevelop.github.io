import 'dart:ui_web' as ui_web;

import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import 'bridge.dart';
import 'chart_app.dart';

void main() {
  // A framed chart must not add entries to the history of the page around it.
  ui_web.urlStrategy = null;
  WidgetsFlutterBinding.ensureInitialized();
  // Otherwise a screen reader first has to find a hidden "Enable accessibility" button.
  SemanticsBinding.instance.ensureSemantics();
  runApp(ChartApp(messages: hostMessages(), onReady: sendReady));
}
