import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flauncher/flauncher_channel.dart';
import 'package:flauncher/widgets/settings/focusable_settings_tile.dart';
import 'package:flutter/material.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:path_provider/path_provider.dart';

class AppUpdatePage extends StatefulWidget {
  static const String routeName = 'app_update_panel';

  const AppUpdatePage({super.key});

  @override
  State<AppUpdatePage> createState() => _AppUpdatePageState();
}

class _AppUpdatePageState extends State<AppUpdatePage> {
  static const String _repoSlug = 'bachkhi29/bachly_boxtv';
  final FLauncherChannel _channel = FLauncherChannel();

  String _currentVersion = '';
  bool _checking = true;
  bool _downloading = false;
  double _progress = 0.0;
  String _downloadedText = '';
  String? _errorMessage;
  String? _statusNote;

  String? _latestTag;
  String? _releaseTitle;
  String? _downloadUrl;
  String? _assetName;
  int _assetSizeBytes = 0;
  String? _cachedApkPath;

  @override
  void initState() {
    super.initState();
    _checkLatestRelease();
  }

  Future<void> _checkLatestRelease() async {
    setState(() {
      _checking = true;
      _errorMessage = null;
      _statusNote = null;
    });

    try {
      final pkg = await PackageInfo.fromPlatform();
      _currentVersion = '${pkg.version} (+${pkg.buildNumber})';
    } catch (_) {
      _currentVersion = 'LTvLauncher Bách Lý';
    }

    final abis = await _channel.getSupportedAbis();
    final client = HttpClient()..connectionTimeout = const Duration(seconds: 10);

    try {
      final uri = Uri.parse('https://api.github.com/repos/$_repoSlug/releases/latest');
      final req = await client.getUrl(uri);
      req.headers.set('Accept', 'application/vnd.github+json');
      req.headers.set('User-Agent', 'LTvLauncher-BachLy-Updater');

      final res = await req.close().timeout(const Duration(seconds: 12));
      if (res.statusCode != 200) {
        if (mounted) {
          setState(() {
            _checking = false;
            _errorMessage = 'Không thể kiểm tra GitHub (Mã ${res.statusCode}).';
          });
        }
        return;
      }

      final raw = await res.transform(utf8.decoder).join();
      final data = jsonDecode(raw) as Map<String, dynamic>;
      final tag = data['tag_name']?.toString() ?? '';
      final name = data['name']?.toString() ?? tag;
      final assets = (data['assets'] as List<dynamic>? ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();

      Map<String, dynamic>? chosen;
      String preferredKeyword = 'universal';
      if (abis.contains('arm64-v8a')) {
        preferredKeyword = 'arm64-v8a';
      } else if (abis.contains('armeabi-v7a')) {
        preferredKeyword = 'armeabi-v7a';
      }

      for (final asset in assets) {
        final fileName = (asset['name']?.toString() ?? '').toLowerCase();
        if (fileName.endsWith('.apk') && fileName.contains(preferredKeyword)) {
          chosen = asset;
          break;
        }
      }
      chosen ??= assets.cast<Map<String, dynamic>?>().firstWhere(
            (a) => (a?['name']?.toString().toLowerCase().endsWith('.apk') ?? false),
            orElse: () => null,
          );

      if (!mounted) return;
      if (chosen == null) {
        setState(() {
          _latestTag = tag;
          _releaseTitle = name;
          _checking = false;
          _errorMessage = 'Bản $tag đang được GitHub đóng gói, vui lòng thử lại sau ít phút.';
        });
        return;
      }

      setState(() {
        _latestTag = tag;
        _releaseTitle = name;
        _assetName = chosen!['name']?.toString();
        _downloadUrl = chosen['browser_download_url']?.toString();
        _assetSizeBytes = (chosen['size'] as num?)?.toInt() ?? 0;
        _checking = false;
      });
    } catch (e) {
      if (mounted) {
        setState(() {
          _checking = false;
          _errorMessage = 'Lỗi kết nối mạng khi kiểm tra bản cập nhật.';
        });
      }
    } finally {
      client.close(force: true);
    }
  }

  Future<void> _downloadAndInstall() async {
    final url = _downloadUrl;
    if (url == null || _downloading) return;

    // Pre-check Android 8+ unknown sources permission before downloading so flow is smooth
    final canInstall = await _channel.canInstallPackages();
    if (!canInstall) {
      await _channel.openInstallUnknownAppsSettings();
      if (mounted) {
        setState(() {
          _statusNote =
              'Hãy gạt BẬT "Cho phép từ nguồn này" cho LTvLauncher rồi bấm nút Tải & Cài đặt một lần nữa.';
        });
      }
      return;
    }

    setState(() {
      _downloading = true;
      _progress = 0.0;
      _downloadedText = 'Đang kết nối máy chủ GitHub...';
      _errorMessage = null;
      _statusNote = null;
    });

    final client = HttpClient()..connectionTimeout = const Duration(seconds: 15);
    IOSink? sink;
    try {
      final tempDir = await getTemporaryDirectory();
      final updatesDir = Directory('${tempDir.path}/updates');
      if (!await updatesDir.exists()) {
        await updatesDir.create(recursive: true);
      }
      final targetFile = File('${updatesDir.path}/LTvLauncher-update.apk');
      if (await targetFile.exists()) {
        await targetFile.delete();
      }

      final req = await client.getUrl(Uri.parse(url));
      req.headers.set('User-Agent', 'LTvLauncher-BachLy-Updater');
      final res = await req.close();

      if (res.statusCode != 200) {
        throw HttpException('HTTP ${res.statusCode}');
      }

      final total = res.contentLength > 0 ? res.contentLength : _assetSizeBytes;
      int received = 0;
      sink = targetFile.openWrite();

      await for (final chunk in res) {
        sink.add(chunk);
        received += chunk.length;
        if (mounted) {
          final mbDone = (received / (1024 * 1024)).toStringAsFixed(1);
          if (total > 0) {
            final mbTotal = (total / (1024 * 1024)).toStringAsFixed(1);
            setState(() {
              _progress = (received / total).clamp(0.0, 1.0);
              _downloadedText = '$mbDone / $mbTotal MB (${(_progress * 100).round()}%)';
            });
          } else {
            setState(() {
              _downloadedText = 'Đã tải $mbDone MB...';
            });
          }
        }
      }

      await sink.flush();
      await sink.close();
      sink = null;

      _cachedApkPath = targetFile.path;
      if (!mounted) return;
      setState(() {
        _downloading = false;
        _progress = 1.0;
        _statusNote = 'Tải hoàn tất! Đang mở trình cài đặt Android...';
      });

      await _triggerInstall(targetFile.path);
    } catch (e) {
      await sink?.close();
      if (mounted) {
        setState(() {
          _downloading = false;
          _errorMessage = 'Tải bản cập nhật thất bại. Vui lòng kiểm tra Wi-Fi và thử lại.';
        });
      }
    } finally {
      client.close(force: true);
    }
  }

  Future<void> _triggerInstall(String path) async {
    final result = await _channel.installApk(path);
    if (!mounted) return;
    if (result == 'NEED_PERMISSION') {
      setState(() {
        _statusNote =
            'Hãy bật quyền cài đặt ứng dụng vừa hiện ra, sau đó bấm "Cài đặt gói đã tải".';
      });
    } else if (result != 'OK') {
      setState(() {
        _errorMessage = 'Không thể mở trình cài đặt ($result).';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final sizeMb = _assetSizeBytes > 0
        ? '${(_assetSizeBytes / (1024 * 1024)).toStringAsFixed(1)} MB'
        : '';

    return Column(
      children: [
        Text(
          'Cập nhật ứng dụng',
          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                fontWeight: FontWeight.w600,
                color: Colors.white,
              ),
        ),
        const Divider(),
        Expanded(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.08),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: Colors.white.withOpacity(0.16)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Đang chạy: $_currentVersion',
                        style: const TextStyle(fontSize: 13, color: Colors.white70),
                      ),
                      const SizedBox(height: 6),
                      if (_checking)
                        const Row(
                          children: [
                            SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            ),
                            SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                'Đang kiểm tra bản mới trên GitHub...',
                                style: TextStyle(fontSize: 13.5, color: Colors.white),
                              ),
                            ),
                          ],
                        )
                      else if (_latestTag != null) ...[
                        Text(
                          'Bản mới nhất: ${_releaseTitle ?? _latestTag}',
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w600,
                            color: Color(0xFF5AC8FA),
                          ),
                        ),
                        if (_assetName != null) ...[
                          const SizedBox(height: 4),
                          Text(
                            'Gói tối ưu: $_assetName${sizeMb.isNotEmpty ? ' ($sizeMb)' : ''}',
                            style: const TextStyle(fontSize: 12, color: Colors.white70),
                          ),
                        ],
                      ],
                      if (_downloading) ...[
                        const SizedBox(height: 12),
                        ClipRRect(
                          borderRadius: BorderRadius.circular(6),
                          child: LinearProgressIndicator(
                            value: _progress > 0 ? _progress : null,
                            minHeight: 6,
                            backgroundColor: Colors.white24,
                            valueColor: const AlwaysStoppedAnimation<Color>(Color(0xFF34C759)),
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          _downloadedText,
                          style: const TextStyle(fontSize: 12, color: Colors.white),
                        ),
                      ],
                      if (_statusNote != null) ...[
                        const SizedBox(height: 10),
                        Text(
                          _statusNote!,
                          style: const TextStyle(fontSize: 12.5, color: Color(0xFFFFD60A)),
                        ),
                      ],
                      if (_errorMessage != null) ...[
                        const SizedBox(height: 10),
                        Text(
                          _errorMessage!,
                          style: const TextStyle(fontSize: 12.5, color: Colors.redAccent),
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                if (!_checking && _downloadUrl != null && !_downloading)
                  FocusableSettingsTile(
                    autofocus: true,
                    leading: const Icon(Icons.system_update_alt_rounded, color: Color(0xFF34C759)),
                    title: Text(
                      'Tải & Cài đặt bản ${_latestTag ?? "mới nhất"}',
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: Colors.white,
                      ),
                    ),
                    onPressed: _downloadAndInstall,
                  ),
                if (!_downloading && _cachedApkPath != null)
                  FocusableSettingsTile(
                    leading: const Icon(Icons.install_mobile_rounded, color: Color(0xFF5AC8FA)),
                    title: const Text(
                      'Cài đặt gói đã tải sẵn',
                      style: TextStyle(fontSize: 13.5, color: Colors.white),
                    ),
                    onPressed: () => _triggerInstall(_cachedApkPath!),
                  ),
                if (!_downloading)
                  FocusableSettingsTile(
                    autofocus: _downloadUrl == null,
                    leading: const Icon(Icons.refresh_rounded, color: Colors.white70),
                    title: const Text(
                      'Kiểm tra lại bản cập nhật',
                      style: TextStyle(fontSize: 13.5, color: Colors.white),
                    ),
                    onPressed: _checkLatestRelease,
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
