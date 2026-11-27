import 'dart:ui' show FontFeature;

import 'package:flauncher/providers/settings_service.dart';
import 'package:flauncher/widgets/date_time_widget.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

/// Minimalist top-left header displaying the personal greeting, a large thin
/// digital clock, and the current date without intercepting D-Pad focus.
class MinimalClockHeader extends StatelessWidget {
  const MinimalClockHeader({super.key});

  static const List<Shadow> _textShadows = [
    Shadow(
      color: Color(0x66000000),
      offset: Offset(0, 3),
      blurRadius: 14,
    ),
    Shadow(
      color: Color(0x47000000),
      offset: Offset(0, 1),
      blurRadius: 3,
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final screenHeight = MediaQuery.sizeOf(context).height;
    final clockFontSize = (screenHeight * 0.105).clamp(48.0, 70.0);
    final dateFontSize = (screenHeight * 0.028).clamp(14.0, 19.0);
    final greetingFontSize = (screenHeight * 0.025).clamp(13.0, 17.0);

    return IgnorePointer(
      child: RepaintBoundary(
        child: Selector<SettingsService, ({String dateFormat, String timeFormat})>(
          selector: (_, service) => (
            dateFormat: service.dateFormat,
            timeFormat: service.timeFormat,
          ),
          builder: (context, formats, _) {
            // Upgrade the terse default "EEEE d" into a fuller minimalist date
            // while respecting any custom format chosen in Settings.
            final effectiveDateFormat =
                formats.dateFormat == SettingsService.defaultDateFormat
                    ? 'EEEE, d MMMM'
                    : formats.dateFormat;

            return Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Welcome to Bách Lý',
                  key: const Key('minimal_welcome_text'),
                  style: TextStyle(
                    fontSize: greetingFontSize,
                    fontWeight: FontWeight.w400,
                    letterSpacing: 0.8,
                    color: Colors.white.withOpacity(0.78),
                    shadows: _textShadows,
                  ),
                ),
                const SizedBox(height: 2),
                DateTimeWidget(
                  formats.timeFormat,
                  key: const Key('minimal_hero_clock'),
                  animate: false,
                  textStyle: TextStyle(
                    fontSize: clockFontSize,
                    fontWeight: FontWeight.w200,
                    letterSpacing: -1.5,
                    height: 1.02,
                    color: Colors.white,
                    fontFeatures: const [FontFeature.tabularFigures()],
                    shadows: _textShadows,
                  ),
                ),
                const SizedBox(height: 4),
                DateTimeWidget(
                  effectiveDateFormat,
                  key: const Key('minimal_hero_date'),
                  animate: false,
                  textStyle: TextStyle(
                    fontSize: dateFontSize,
                    fontWeight: FontWeight.w300,
                    letterSpacing: 0.3,
                    color: Colors.white.withOpacity(0.84),
                    shadows: _textShadows,
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}
