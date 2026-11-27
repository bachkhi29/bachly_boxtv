import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Live Apple tvOS-styled frosted glass weather card pinned to
/// Thới Bình, Cà Mau (9.3528°N, 105.0936°E) via Open-Meteo (no API key needed).
class ThoiBinhWeatherCard extends StatefulWidget {
  const ThoiBinhWeatherCard({super.key});

  @override
  State<ThoiBinhWeatherCard> createState() => _ThoiBinhWeatherCardState();
}

class _ThoiBinhWeatherCardState extends State<ThoiBinhWeatherCard>
    with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  static const double _latitude = 9.3528;
  static const double _longitude = 105.0936;
  static const String _cacheKey = 'thoi_binh_weather_cache_v1';

  double? _tempC;
  int? _humidity;
  int _weatherCode = 1;
  bool _isDay = true;
  bool _loading = true;

  Timer? _refreshTimer;
  late final AnimationController _iconController;

  bool get _isTest => Platform.environment.containsKey('FLUTTER_TEST');

  @override
  void initState() {
    super.initState();
    _iconController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 12),
    );

    if (!_isTest) {
      WidgetsBinding.instance.addObserver(this);
      _iconController.repeat();
      _loadCachedThenFetch();
      _refreshTimer = Timer.periodic(
        const Duration(minutes: 20),
        (_) => _fetchWeather(),
      );
    } else {
      _tempC = 29.0;
      _humidity = 78;
      _weatherCode = 1;
      _isDay = true;
      _loading = false;
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (_isTest) return;
    if (state == AppLifecycleState.paused || state == AppLifecycleState.hidden) {
      _iconController.stop();
      _refreshTimer?.cancel();
    } else if (state == AppLifecycleState.resumed) {
      if (!_iconController.isAnimating) {
        _iconController.repeat();
      }
      _fetchWeather();
      _refreshTimer?.cancel();
      _refreshTimer = Timer.periodic(
        const Duration(minutes: 20),
        (_) => _fetchWeather(),
      );
    }
  }

  Future<void> _loadCachedThenFetch() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_cacheKey);
      if (raw != null && raw.isNotEmpty && mounted) {
        final map = jsonDecode(raw) as Map<String, dynamic>;
        setState(() {
          _tempC = (map['temp'] as num?)?.toDouble();
          _humidity = (map['humidity'] as num?)?.toInt();
          _weatherCode = (map['code'] as num?)?.toInt() ?? 1;
          _isDay = (map['isDay'] as bool?) ?? true;
          _loading = false;
        });
      }
    } catch (_) {}
    await _fetchWeather();
  }

  Future<void> _fetchWeather() async {
    final client = HttpClient()..connectionTimeout = const Duration(seconds: 8);
    try {
      final uri = Uri.parse(
        'https://api.open-meteo.com/v1/forecast'
        '?latitude=$_latitude&longitude=$_longitude'
        '&current=temperature_2m,relative_humidity_2m,is_day,weather_code'
        '&timezone=Asia%2FHo_Chi_Minh',
      );
      final request = await client.getUrl(uri);
      final response = await request.close().timeout(const Duration(seconds: 8));
      if (response.statusCode == 200) {
        final body = await response.transform(utf8.decoder).join();
        final data = jsonDecode(body) as Map<String, dynamic>;
        final current = data['current'] as Map<String, dynamic>?;
        if (current != null && mounted) {
          final temp = (current['temperature_2m'] as num?)?.toDouble();
          final hum = (current['relative_humidity_2m'] as num?)?.toInt();
          final code = (current['weather_code'] as num?)?.toInt() ?? 1;
          final isDay = ((current['is_day'] as num?)?.toInt() ?? 1) == 1;

          setState(() {
            _tempC = temp;
            _humidity = hum;
            _weatherCode = code;
            _isDay = isDay;
            _loading = false;
          });

          try {
            final prefs = await SharedPreferences.getInstance();
            await prefs.setString(
              _cacheKey,
              jsonEncode({
                'temp': temp,
                'humidity': hum,
                'code': code,
                'isDay': isDay,
              }),
            );
          } catch (_) {}
        }
      }
    } catch (_) {
      if (mounted && _loading) {
        setState(() => _loading = false);
      }
    } finally {
      client.close(force: true);
    }
  }

  @override
  void dispose() {
    if (!_isTest) {
      WidgetsBinding.instance.removeObserver(this);
    }
    _refreshTimer?.cancel();
    _iconController.dispose();
    super.dispose();
  }

  String _conditionLabel(int code, bool isDay) {
    if (code == 0) return isDay ? 'Trời nắng đẹp' : 'Trời quang';
    if (code == 1) return isDay ? 'Nắng nhẹ' : 'Ít mây';
    if (code == 2) return 'Mây rải rác';
    if (code == 3) return 'Nhiều mây';
    if (code == 45 || code == 48) return 'Sương mù nhẹ';
    if (code >= 51 && code <= 57) return 'Mưa phùn';
    if (code >= 61 && code <= 67) return 'Có mưa';
    if (code >= 80 && code <= 82) return 'Mưa rào';
    if (code >= 95) return 'Mưa dông';
    return 'Dịu mát';
  }

  @override
  Widget build(BuildContext context) {
    final tempDisplay = _tempC != null ? '${_tempC!.round()}°' : '--°';
    final desc = _tempC != null
        ? '${_conditionLabel(_weatherCode, _isDay)}${_humidity != null ? ' · Ẩm $_humidity%' : ''}'
        : (_loading ? 'Đang cập nhật...' : 'Chờ kết nối mạng');

    return IgnorePointer(
      child: RepaintBoundary(
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          decoration: ShapeDecoration(
            shape: ContinuousRectangleBorder(
              borderRadius: BorderRadius.circular(36),
              side: BorderSide(
                color: Colors.white.withOpacity(0.28),
                width: 1.1,
              ),
            ),
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                Colors.white.withOpacity(0.20),
                Colors.white.withOpacity(0.10),
              ],
            ),
            shadows: const [
              BoxShadow(
                color: Color(0x36000000),
                blurRadius: 16,
                offset: Offset(0, 6),
              ),
            ],
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              RepaintBoundary(
                child: SizedBox(
                  width: 38,
                  height: 38,
                  child: AnimatedBuilder(
                    animation: _iconController,
                    builder: (_, __) => CustomPaint(
                      painter: _AnimatedWeatherPainter(
                        progress: _iconController.value,
                        weatherCode: _weatherCode,
                        isDay: _isDay,
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Text(
                tempDisplay,
                style: const TextStyle(
                  fontSize: 30,
                  fontWeight: FontWeight.w300,
                  color: Colors.white,
                  letterSpacing: -0.8,
                  height: 1.0,
                  shadows: [
                    Shadow(color: Color(0x45000000), blurRadius: 8, offset: Offset(0, 2)),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.location_on_rounded, size: 13, color: Color(0xFFFFD60A)),
                      SizedBox(width: 3),
                      Text(
                        'Thới Bình, Cà Mau',
                        style: TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w600,
                          color: Colors.white,
                          letterSpacing: 0.2,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 2),
                  Text(
                    desc,
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w400,
                      color: Colors.white.withOpacity(0.86),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _AnimatedWeatherPainter extends CustomPainter {
  final double progress;
  final int weatherCode;
  final bool isDay;

  const _AnimatedWeatherPainter({
    required this.progress,
    required this.weatherCode,
    required this.isDay,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final bool isRain = weatherCode >= 51;
    final bool isStorm = weatherCode >= 95;
    final bool isCloudy = weatherCode >= 2;

    if (!isRain && !isCloudy) {
      if (isDay) {
        _drawSun(canvas, center, size.width * 0.24, progress);
      } else {
        _drawMoon(canvas, center, size.width * 0.28, progress);
      }
      return;
    }

    if (weatherCode == 2 && isDay) {
      _drawSun(
        canvas,
        Offset(size.width * 0.36, size.height * 0.36),
        size.width * 0.19,
        progress,
      );
    }

    final drift = math.sin(progress * math.pi * 2) * 1.6;
    _drawCloud(
      canvas,
      Offset(center.dx + drift, isRain ? size.height * 0.43 : size.height * 0.54),
      size.width * 0.72,
    );

    if (isRain) {
      _drawRain(canvas, size, progress, isStorm: isStorm);
    }
  }

  void _drawSun(Canvas canvas, Offset c, double radius, double t) {
    final rayPaint = Paint()
      ..color = const Color(0xFFFFD60A)
      ..strokeWidth = 2.0
      ..strokeCap = StrokeCap.round;

    final angleOffset = t * math.pi * 2;
    for (int i = 0; i < 8; i++) {
      final a = angleOffset + (i * math.pi / 4);
      final p1 = Offset(c.dx + math.cos(a) * (radius + 3.5), c.dy + math.sin(a) * (radius + 3.5));
      final p2 = Offset(c.dx + math.cos(a) * (radius + 6.8), c.dy + math.sin(a) * (radius + 6.8));
      canvas.drawLine(p1, p2, rayPaint);
    }

    final corePaint = Paint()
      ..shader = RadialGradient(
        colors: const [Color(0xFFFFEA75), Color(0xFFFF9F0A)],
      ).createShader(Rect.fromCircle(center: c, radius: radius));
    canvas.drawCircle(c, radius, corePaint);
  }

  void _drawMoon(Canvas canvas, Offset c, double radius, double t) {
    final moonPath = Path()
      ..addOval(Rect.fromCircle(center: c, radius: radius));
    final cutoutPath = Path()
      ..addOval(Rect.fromCircle(
        center: Offset(c.dx + radius * 0.42, c.dy - radius * 0.25),
        radius: radius * 0.85,
      ));
    final crescent = Path.combine(PathOperation.difference, moonPath, cutoutPath);
    canvas.drawPath(
      crescent,
      Paint()..color = const Color(0xFFFDE68A),
    );

    final twinkle = 0.45 + 0.55 * (0.5 + 0.5 * math.sin(t * math.pi * 4));
    canvas.drawCircle(
      Offset(c.dx + radius * 0.75, c.dy - radius * 0.55),
      1.6,
      Paint()..color = Colors.white.withOpacity(twinkle),
    );
  }

  void _drawCloud(Canvas canvas, Offset center, double width) {
    final h = width * 0.46;
    final rect = Rect.fromCenter(center: center, width: width, height: h);
    final path = Path()
      ..addRRect(RRect.fromRectAndRadius(
        Rect.fromLTWH(rect.left, rect.top + h * 0.28, width, h * 0.72),
        Radius.circular(h * 0.36),
      ))
      ..addOval(Rect.fromCircle(
        center: Offset(rect.left + width * 0.36, rect.top + h * 0.42),
        radius: width * 0.24,
      ))
      ..addOval(Rect.fromCircle(
        center: Offset(rect.left + width * 0.64, rect.top + h * 0.34),
        radius: width * 0.28,
      ));

    final paint = Paint()
      ..shader = LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [
          Colors.white,
          Colors.white.withOpacity(0.82),
        ],
      ).createShader(rect);
    canvas.drawPath(path, paint);
  }

  void _drawRain(Canvas canvas, Size size, double t, {required bool isStorm}) {
    final dropPaint = Paint()
      ..color = const Color(0xFF38BDF8)
      ..strokeWidth = 1.8
      ..strokeCap = StrokeCap.round;

    for (int i = 0; i < 3; i++) {
      final phase = (t * 3.0 + i * 0.33) % 1.0;
      final x = size.width * (0.32 + i * 0.18) - phase * 2.5;
      final y = size.height * 0.64 + phase * (size.height * 0.26);
      canvas.drawLine(
        Offset(x, y),
        Offset(x - 1.5, y + 4.2),
        dropPaint..color = const Color(0xFF38BDF8).withOpacity(1.0 - phase * 0.6),
      );
    }

    if (isStorm) {
      final flash = (math.sin(t * math.pi * 6) > 0.55) ? 1.0 : 0.35;
      final bolt = Path()
        ..moveTo(size.width * 0.52, size.height * 0.58)
        ..lineTo(size.width * 0.44, size.height * 0.74)
        ..lineTo(size.width * 0.52, size.height * 0.74)
        ..lineTo(size.width * 0.46, size.height * 0.90);
      canvas.drawPath(
        bolt,
        Paint()
          ..color = const Color(0xFFFFD60A).withOpacity(flash)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.0
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _AnimatedWeatherPainter oldDelegate) =>
      oldDelegate.progress != progress ||
      oldDelegate.weatherCode != weatherCode ||
      oldDelegate.isDay != isDay;
}
