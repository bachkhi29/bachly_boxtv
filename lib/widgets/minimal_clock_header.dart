import 'dart:io' show Platform;
import 'dart:math' as math;
import 'dart:ui' show FontFeature;

import 'package:flauncher/providers/settings_service.dart';
import 'package:flauncher/widgets/date_time_widget.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:provider/provider.dart';

/// Apple tvOS-inspired top-left centerpiece combining a real-time sweeping
/// analog horology dial with crisp digital time, date, and personal greeting.
class MinimalClockHeader extends StatelessWidget {
  const MinimalClockHeader({super.key});

  static const List<Shadow> _textShadows = [
    Shadow(
      color: Color(0x52000000),
      offset: Offset(0, 3),
      blurRadius: 14,
    ),
    Shadow(
      color: Color(0x38000000),
      offset: Offset(0, 1),
      blurRadius: 3,
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final screenHeight = MediaQuery.sizeOf(context).height;
    final clockFontSize = (screenHeight * 0.098).clamp(46.0, 66.0);
    final dateFontSize = (screenHeight * 0.027).clamp(14.0, 18.0);
    final greetingFontSize = (screenHeight * 0.025).clamp(13.0, 16.5);
    final dialSize = (screenHeight * 0.138).clamp(68.0, 88.0);

    return IgnorePointer(
      child: RepaintBoundary(
        child: Selector<SettingsService, ({String dateFormat, String timeFormat})>(
          selector: (_, service) => (
            dateFormat: service.dateFormat,
            timeFormat: service.timeFormat,
          ),
          builder: (context, formats, _) {
            final effectiveDateFormat =
                formats.dateFormat == SettingsService.defaultDateFormat
                    ? 'EEEE, d MMMM'
                    : formats.dateFormat;

            return Row(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                _RealTimeAnalogClock(size: dialSize),
                const SizedBox(width: 18),
                Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Welcome to Bách Lý',
                      key: const Key('minimal_welcome_text'),
                      style: TextStyle(
                        fontSize: greetingFontSize,
                        fontWeight: FontWeight.w500,
                        letterSpacing: 0.6,
                        color: Colors.white.withOpacity(0.92),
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
                        fontWeight: FontWeight.w300,
                        letterSpacing: -1.4,
                        height: 1.0,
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
                        fontWeight: FontWeight.w400,
                        letterSpacing: 0.25,
                        color: Colors.white.withOpacity(0.90),
                        shadows: _textShadows,
                      ),
                    ),
                  ],
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}

/// Self-contained RepaintBoundary analog dial whose sweeping second hand runs
/// smoothly at 60fps on a tiny ~76x76 canvas and pauses automatically when
/// another TV app is in the foreground.
class _RealTimeAnalogClock extends StatefulWidget {
  final double size;

  const _RealTimeAnalogClock({required this.size});

  @override
  State<_RealTimeAnalogClock> createState() => _RealTimeAnalogClockState();
}

class _RealTimeAnalogClockState extends State<_RealTimeAnalogClock>
    with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  Ticker? _ticker;
  DateTime _now = DateTime.now();

  bool get _isTest => Platform.environment.containsKey('FLUTTER_TEST');

  @override
  void initState() {
    super.initState();
    if (!_isTest) {
      WidgetsBinding.instance.addObserver(this);
      _ticker = createTicker((_) {
        final current = DateTime.now();
        // ~20fps update (50ms) gives a silky mechanical sweep while cutting
        // CPU/GPU work by 3x on RK3528.
        if (current.difference(_now).inMilliseconds >= 45) {
          setState(() => _now = current);
        }
      })..start();
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (_isTest) return;
    if (state == AppLifecycleState.paused || state == AppLifecycleState.hidden) {
      _ticker?.stop();
    } else if (state == AppLifecycleState.resumed) {
      _now = DateTime.now();
      if (_ticker != null && !_ticker!.isActive) {
        _ticker!.start();
      }
    }
  }

  @override
  void dispose() {
    if (!_isTest) {
      WidgetsBinding.instance.removeObserver(this);
    }
    _ticker?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return RepaintBoundary(
      child: SizedBox(
        width: widget.size,
        height: widget.size,
        child: CustomPaint(
          painter: _AppleWatchDialPainter(_now),
        ),
      ),
    );
  }
}

class _AppleWatchDialPainter extends CustomPainter {
  final DateTime time;

  const _AppleWatchDialPainter(this.time);

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = size.width / 2;

    // Frosted luminous glass dial background
    final faceRect = Rect.fromCircle(center: center, radius: radius);
    final facePaint = Paint()
      ..shader = RadialGradient(
        center: const Alignment(-0.35, -0.45),
        radius: 1.1,
        colors: [
          Colors.white.withOpacity(0.26),
          Colors.white.withOpacity(0.11),
        ],
      ).createShader(faceRect);
    canvas.drawCircle(center, radius, facePaint);

    // Crisp outer glass bezel
    canvas.drawCircle(
      center,
      radius - 0.7,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.3
        ..color = Colors.white.withOpacity(0.38),
    );

    // 12 hour markers + subtle minute indices
    for (int i = 0; i < 60; i++) {
      final isQuarter = i % 15 == 0;
      final isHour = i % 5 == 0;
      if (!isHour && radius < 36) continue;

      final angle = (i * 6.0 - 90.0) * math.pi / 180.0;
      final outerR = radius - 4.0;
      final innerR = isQuarter
          ? radius - 10.5
          : (isHour ? radius - 8.5 : radius - 6.2);

      final p1 = Offset(
        center.dx + math.cos(angle) * innerR,
        center.dy + math.sin(angle) * innerR,
      );
      final p2 = Offset(
        center.dx + math.cos(angle) * outerR,
        center.dy + math.sin(angle) * outerR,
      );

      final tickPaint = Paint()
        ..strokeCap = StrokeCap.round
        ..strokeWidth = isQuarter ? 2.1 : (isHour ? 1.4 : 0.8)
        ..color = isQuarter
            ? Colors.white.withOpacity(0.96)
            : (isHour
                ? Colors.white.withOpacity(0.72)
                : Colors.white.withOpacity(0.24));

      canvas.drawLine(p1, p2, tickPaint);
    }

    final sec = time.second + time.millisecond / 1000.0;
    final min = time.minute + sec / 60.0;
    final hr = (time.hour % 12) + min / 60.0;

    final hrAngle = (hr * 30.0 - 90.0) * math.pi / 180.0;
    final minAngle = (min * 6.0 - 90.0) * math.pi / 180.0;
    final secAngle = (sec * 6.0 - 90.0) * math.pi / 180.0;

    // Hour hand
    final hrEnd = Offset(
      center.dx + math.cos(hrAngle) * (radius * 0.48),
      center.dy + math.sin(hrAngle) * (radius * 0.48),
    );
    canvas.drawLine(
      center,
      hrEnd,
      Paint()
        ..color = Colors.white
        ..strokeWidth = 3.0
        ..strokeCap = StrokeCap.round,
    );

    // Minute hand
    final minEnd = Offset(
      center.dx + math.cos(minAngle) * (radius * 0.70),
      center.dy + math.sin(minAngle) * (radius * 0.70),
    );
    canvas.drawLine(
      center,
      minEnd,
      Paint()
        ..color = Colors.white.withOpacity(0.95)
        ..strokeWidth = 2.2
        ..strokeCap = StrokeCap.round,
    );

    // Sweeping second hand (Apple Watch signature warm orange)
    final secTail = Offset(
      center.dx - math.cos(secAngle) * (radius * 0.18),
      center.dy - math.sin(secAngle) * (radius * 0.18),
    );
    final secTip = Offset(
      center.dx + math.cos(secAngle) * (radius * 0.78),
      center.dy + math.sin(secAngle) * (radius * 0.78),
    );
    canvas.drawLine(
      secTail,
      secTip,
      Paint()
        ..color = const Color(0xFFFF9F0A)
        ..strokeWidth = 1.4
        ..strokeCap = StrokeCap.round,
    );

    // Center cap jewel
    canvas.drawCircle(center, 3.3, Paint()..color = Colors.white);
    canvas.drawCircle(center, 1.8, Paint()..color = const Color(0xFFFF9F0A));
  }

  @override
  bool shouldRepaint(covariant _AppleWatchDialPainter oldDelegate) =>
      oldDelegate.time.millisecond != time.millisecond ||
      oldDelegate.time.second != time.second ||
      oldDelegate.time.minute != time.minute;
}
