import 'package:flauncher/flauncher_channel.dart';
import 'package:flauncher/widgets/settings/settings_panel.dart';
import 'package:flauncher/widgets/settings/inputs_panel.dart';
import 'package:flauncher/widgets/settings/notifications_panel.dart';
import 'package:flauncher/providers/tv_inputs_service.dart';
import 'package:flauncher/providers/notifications_service.dart';
import 'package:flauncher/providers/settings_service.dart';
import 'package:flauncher/providers/weather_service.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import 'daily_data_usage_widget.dart';
import 'date_time_widget.dart';
import 'network_widget.dart';
import 'weather_status_bar_widget.dart';

/// Status bar height: just the 36dp icon button / pill (default toolbar is 56dp).
const double _kStatusBarHeight = 36;

class FocusAwareAppBar extends StatefulWidget implements PreferredSizeWidget
{
  final bool showDateTimePill;

  const FocusAwareAppBar({
    Key? key,
    this.showDateTimePill = true,
  }) : super(key: key);

  @override
  State<StatefulWidget> createState() {
    return FocusAwareAppBarState();
  }

  @override
  Size get preferredSize => Size.fromHeight(_kStatusBarHeight);
}

class FocusAwareAppBarState extends State<FocusAwareAppBar>
{
  bool focused = false;
  late FocusNode _settingsFocusNode;
  late FocusNode _chessFocusNode;
  late FocusNode _inputsFocusNode;
  late FocusNode _notificationsFocusNode;
  late FocusNode _weatherFocusNode;
  FocusNode? _lastContentFocusNode;

  FocusNode get settingsFocusNode => _settingsFocusNode;
  FocusNode get chessFocusNode => _chessFocusNode;
  FocusNode get inputsFocusNode => _inputsFocusNode;
  FocusNode get notificationsFocusNode => _notificationsFocusNode;
  FocusNode get weatherFocusNode => _weatherFocusNode;

  @override
  void initState() {
    super.initState();
    _settingsFocusNode = FocusNode();
    _chessFocusNode = FocusNode();
    _inputsFocusNode = FocusNode();
    _notificationsFocusNode = FocusNode();
    _weatherFocusNode = FocusNode();
  }

  @override
  void dispose() {
    _settingsFocusNode.dispose();
    _chessFocusNode.dispose();
    _inputsFocusNode.dispose();
    _notificationsFocusNode.dispose();
    _weatherFocusNode.dispose();
    super.dispose();
  }

  void focusSettings() {
    final current = FocusManager.instance.primaryFocus;
    if (current != null &&
        current != _settingsFocusNode &&
        current != _chessFocusNode &&
        current != _inputsFocusNode &&
        current != _notificationsFocusNode &&
        current != _weatherFocusNode) {
      _lastContentFocusNode = current;
    }
    _settingsFocusNode.requestFocus();
  }

  KeyEventResult _handleKeyEvent(FocusNode node, KeyEvent event) {
    if (event is KeyDownEvent && event.logicalKey == LogicalKeyboardKey.arrowDown) {
      final target = _lastContentFocusNode;
      if (target != null && target.context != null && target.canRequestFocus) {
        target.requestFocus();
        return KeyEventResult.handled;
      }
    }
    return KeyEventResult.ignored;
  }

  @override
  Widget build(BuildContext context) {
    return Selector<SettingsService, bool>(
      selector: (_, settings) => settings.autoHideAppBarEnabled,
      builder: (context, autoHide, appBarChild) {
        if (autoHide) {
          return Focus(
            canRequestFocus: false,
            onKeyEvent: _handleKeyEvent,
            child: AnimatedContainer(
              curve: Curves.decelerate,
              duration: const Duration(milliseconds: 150),
              height: focused ? _kStatusBarHeight : 0,
              child: appBarChild!
            ),
            onFocusChange: (hasFocus) {
              this.setState(() {
                focused = hasFocus;
              });
            }
          );
        }

        return Focus(
          canRequestFocus: false,
          onKeyEvent: _handleKeyEvent,
          child: appBarChild!,
        );
      },
      child: RepaintBoundary(
        child: AppBar(
          automaticallyImplyLeading: false,
          titleSpacing: 24,
          toolbarHeight: _kStatusBarHeight,
          elevation: 0,
          scrolledUnderElevation: 0,
          backgroundColor: Colors.transparent,
          // Keep top-left unobstructed so the hero clock & greeting stand cleanly on the wallpaper;
          // place compact status controls on the top-right.
          actions: [
            Padding(
              padding: const EdgeInsets.only(left: 16, right: 32),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Consumer<WeatherService>(
                    builder: (context, weatherService, _) {
                      return Selector<SettingsService, bool>(
                        selector: (_, settings) => settings.showWeatherInStatusBar,
                        builder: (context, showWeather, _) {
                          if (showWeather && weatherService.hasWeather) {
                            return Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                WeatherStatusBarWidget(focusNode: _weatherFocusNode),
                                const SizedBox(width: 12),
                              ],
                            );
                          }
                          return const SizedBox.shrink();
                        },
                      );
                    },
                  ),
                  Selector<SettingsService, bool>(
                    selector: (_, settings) => settings.showDataWidgetInStatusBar,
                    builder: (context, showData, _) => showData
                      ? Padding(
                          padding: const EdgeInsets.only(right: 12),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                            decoration: BoxDecoration(
                              color: Colors.white.withOpacity(0.10),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: Colors.white.withOpacity(0.16),
                                width: 1,
                              ),
                            ),
                            child: const DailyDataUsageWidget(),
                          ),
                        )
                      : const SizedBox.shrink(),
                  ),
                  Selector<SettingsService, bool>(
                    selector: (_, settings) => settings.showNetworkIndicatorInStatusBar,
                    builder: (context, showNetwork, _) => showNetwork
                      ? const Padding(
                          padding: EdgeInsets.only(right: 12),
                          child: NetworkWidget(),
                        )
                      : const SizedBox.shrink(),
                  ),
                  Selector<SettingsService, (bool, bool)>(
                    selector: (_, settings) => (
                      settings.showNotificationsWidgetInStatusBar,
                      settings.autoHideNotificationsWidget
                    ),
                    builder: (context, settingsState, _) {
                      final (showNotifications, autoHide) = settingsState;
                      return showNotifications
                        ? Consumer<NotificationsService>(
                            builder: (context, notificationsService, _) {
                              if (notificationsService.hasPermission) {
                                final count = notificationsService.notifications.length;
                                if (autoHide && count == 0) {
                                  return const SizedBox.shrink();
                                }
                                return Padding(
                                  padding: const EdgeInsets.only(right: 12),
                                  child: _FocusableIconButton(
                                    icon: count > 0 ? Icons.notifications_active_outlined : Icons.notifications_outlined,
                                    focusNode: _notificationsFocusNode,
                                    badgeCount: count,
                                    onPressed: () => showDialog(
                                      context: context,
                                      builder: (_) => const NotificationsPanel(),
                                    ),
                                  ),
                                );
                              }
                              return const SizedBox.shrink();
                            },
                          )
                        : const SizedBox.shrink();
                    },
                  ),
                  Selector<SettingsService, bool>(
                    selector: (_, settings) => settings.showInputsWidgetInStatusBar,
                    builder: (context, showInputs, _) => showInputs
                      ? Consumer<TvInputsService>(
                          builder: (context, tvInputsService, _) {
                            if (tvInputsService.hasInputs) {
                              return Padding(
                                padding: const EdgeInsets.only(right: 12),
                                child: _FocusableIconButton(
                                  icon: Icons.tv_outlined,
                                  focusNode: _inputsFocusNode,
                                  onPressed: () => showDialog(
                                    context: context,
                                    builder: (_) => const InputsPanel(),
                                  ),
                                ),
                              );
                            }
                            return const SizedBox.shrink();
                          },
                        )
                      : const SizedBox.shrink(),
                  ),
                  Padding(
                    padding: const EdgeInsets.only(right: 12),
                    child: _FocusableIconButton(
                      icon: Icons.sports_esports_rounded,
                      focusNode: _chessFocusNode,
                      onPressed: () => FLauncherChannel().launchKpopChess(),
                    ),
                  ),
                  _FocusableIconButton(
                    icon: Icons.settings_outlined,
                    focusNode: _settingsFocusNode,
                    onPressed: () => SettingsPanel.show(context),
                  ),
                  if (widget.showDateTimePill)
                    Selector<SettingsService,
                        ({
                          bool showDateInStatusBar,
                          bool showTimeInStatusBar,
                          String dateFormat,
                          String timeFormat })>(
                      selector: (context, service) => (
                      showDateInStatusBar: service.showDateInStatusBar,
                      showTimeInStatusBar: service.showTimeInStatusBar,
                      dateFormat: service.dateFormat,
                      timeFormat: service.timeFormat),
                      builder: (context, dateTimeSettings, _) {
                        const textStyle = TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w400,
                          color: Colors.white,
                          shadows: [
                            Shadow(color: Colors.black54, offset: Offset(0, 2), blurRadius: 4)
                          ],
                        );

                        if (!dateTimeSettings.showDateInStatusBar && !dateTimeSettings.showTimeInStatusBar) {
                          return const SizedBox.shrink();
                        }

                        return Padding(
                          padding: const EdgeInsets.only(left: 12),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
                            decoration: BoxDecoration(
                              color: Colors.white.withOpacity(0.10),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: Colors.white.withOpacity(0.16),
                                width: 1,
                              ),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                if (dateTimeSettings.showDateInStatusBar)
                                  DateTimeWidget(
                                    dateTimeSettings.dateFormat,
                                    key: const Key("statusbar_date"),
                                    textStyle: textStyle,
                                  ),
                                if (dateTimeSettings.showDateInStatusBar && dateTimeSettings.showTimeInStatusBar)
                                  const SizedBox(width: 12),
                                if (dateTimeSettings.showTimeInStatusBar)
                                  DateTimeWidget(
                                    dateTimeSettings.timeFormat,
                                    key: const Key("statusbar_clock"),
                                    textStyle: textStyle.copyWith(fontWeight: FontWeight.bold),
                                  ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Reusable focusable icon button with translucent glass pill and thin white focus ring
class _FocusableIconButton extends StatefulWidget {
  final IconData icon;
  final VoidCallback onPressed;
  final FocusNode? focusNode;
  final int badgeCount;

  const _FocusableIconButton({required this.icon, required this.onPressed, this.focusNode, this.badgeCount = 0});

  @override
  State<_FocusableIconButton> createState() => _FocusableIconButtonState();
}

class _FocusableIconButtonState extends State<_FocusableIconButton> {
  bool _focused = false;

  @override
  Widget build(BuildContext context) {
    final iconColor = _focused ? Colors.white : Colors.white.withOpacity(0.94);

    return Actions(
      actions: <Type, Action<Intent>>{
        ActivateIntent: CallbackAction<ActivateIntent>(onInvoke: (_) => widget.onPressed()),
        ButtonActivateIntent: CallbackAction<ButtonActivateIntent>(onInvoke: (_) => widget.onPressed()),
      },
      child: Focus(
        focusNode: widget.focusNode,
        onFocusChange: (hasFocus) => setState(() => _focused = hasFocus),
        child: InkWell(
          onTap: widget.onPressed,
          canRequestFocus: false,
          focusColor: Colors.transparent,
          hoverColor: Colors.transparent,
          highlightColor: Colors.transparent,
          borderRadius: BorderRadius.circular(12),
          child: AnimatedScale(
            scale: _focused ? 1.10 : 1.0,
            duration: const Duration(milliseconds: 160),
            curve: Curves.easeOutBack,
            child: Container(
              padding: const EdgeInsets.all(4.5),
              decoration: BoxDecoration(
                color: _focused
                    ? Colors.white.withOpacity(0.28)
                    : Colors.white.withOpacity(0.14),
                borderRadius: BorderRadius.circular(12),
                // Always reserve border width to avoid shifting siblings horizontally on focus.
                border: Border.all(
                  color: _focused ? Colors.white : Colors.white.withOpacity(0.24),
                  width: 1.5,
                ),
                boxShadow: _focused
                  ? const [BoxShadow(color: Colors.black45, blurRadius: 8, offset: Offset(0, 2))]
                  : null,
              ),
              child: widget.badgeCount > 0
                ? Badge(
                    label: Text(widget.badgeCount.toString(), style: const TextStyle(color: Colors.white)),
                    backgroundColor: Colors.red,
                    child: Icon(
                      widget.icon,
                      size: 20,
                      color: iconColor,
                      shadows: const [
                        Shadow(color: Colors.black54, blurRadius: 8, offset: Offset(0, 2))
                      ],
                    ),
                  )
                : Icon(
                    widget.icon,
                    size: 20,
                    color: iconColor,
                    shadows: const [
                      Shadow(color: Colors.black54, blurRadius: 8, offset: Offset(0, 2))
                    ],
                  ),
            ),
          ),
        ),
      ),
    );
  }
}