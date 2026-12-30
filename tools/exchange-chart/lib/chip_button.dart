import 'package:flutter/widgets.dart';

import 'protocol.dart';

/// A small switch for one indicator. It looks small and is 44 pixels to press.
class ChipButton extends StatefulWidget {
  const ChipButton({
    required this.label,
    required this.on,
    required this.theme,
    required this.onTap,
    super.key,
  });

  static const size = 44.0;

  final String label;
  final bool on;
  final ThemeMessage theme;
  final VoidCallback onTap;

  @override
  State<ChipButton> createState() => _ChipButtonState();
}

class _ChipButtonState extends State<ChipButton> {
  bool _focused = false;

  @override
  Widget build(BuildContext context) {
    final ThemeMessage(:ink, :bg, :line) = widget.theme;
    return MergeSemantics(
      child: Semantics(
        toggled: widget.on,
        child: FocusableActionDetector(
          mouseCursor: SystemMouseCursors.click,
          onShowFocusHighlight: (focused) => setState(() => _focused = focused),
          actions: {
            ActivateIntent: CallbackAction<ActivateIntent>(
              onInvoke: (_) => widget.onTap(),
            ),
          },
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: widget.onTap,
            child: SizedBox.square(
              dimension: ChipButton.size,
              child: Align(
                alignment: Alignment.topCenter,
                child: Container(
                  width: ChipButton.size - 4,
                  height: 22,
                  margin: const EdgeInsets.only(top: 2),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: widget.on ? ink : bg,
                    borderRadius: BorderRadius.circular(6),
                    border: Border.all(
                      width: _focused ? 2 : 1,
                      color: _focused ? widget.theme.down : line,
                    ),
                  ),
                  child: Text(
                    widget.label,
                    style: TextStyle(color: widget.on ? bg : ink),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
