import 'package:flauncher/widgets/settings/launcher_sections_panel_page.dart';
import 'package:flauncher/widgets/settings/settings_panel.dart';
import 'package:flutter/material.dart';
import 'package:flauncher/l10n/app_localizations.dart';

import 'ensure_visible.dart';

Widget categoryContainerEmptyState(BuildContext context) {
  AppLocalizations localizations = AppLocalizations.of(context)!;

  return SizedBox(
    height: 110,
    child: EnsureVisible(
      // This specific alignment value is not only
      // to center the focused card in the row while
      // scrolling, but to prevent the topmost category
      // title to be hidden by the content above it when
      // scrolling from the app bar. How it relates to this,
      // I don't know
      alignment: 0.5,
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: 8),
        child: Align(
          alignment: Alignment.centerLeft,
          child: AspectRatio(
            aspectRatio: 16 / 9,
            child: _EmptyCategoryGlassCard(
              label: localizations.textEmptyCategory,
              onTap: () => SettingsPanel.show(
                context,
                initialRoute: LauncherSectionsPanelPage.routeName,
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

class _EmptyCategoryGlassCard extends StatefulWidget {
  final String label;
  final VoidCallback onTap;

  const _EmptyCategoryGlassCard({
    required this.label,
    required this.onTap,
  });

  @override
  State<_EmptyCategoryGlassCard> createState() => _EmptyCategoryGlassCardState();
}

class _EmptyCategoryGlassCardState extends State<_EmptyCategoryGlassCard> {
  bool _focused = false;

  @override
  Widget build(BuildContext context) {
    final borderRadius = BorderRadius.circular(16);

    return AnimatedScale(
      scale: _focused ? 1.08 : 1.0,
      duration: const Duration(milliseconds: 180),
      curve: Curves.easeOutCubic,
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: borderRadius,
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: _focused
                ? const [Color(0x82384050), Color(0x66202530)]
                : const [Color(0x6B282E3B), Color(0x52151922)],
          ),
          border: Border.all(
            color: _focused
                ? Colors.white.withOpacity(0.95)
                : Colors.white.withOpacity(0.16),
            width: _focused ? 1.5 : 1.0,
          ),
          boxShadow: _focused
              ? const [
                  BoxShadow(
                    color: Color(0x66000000),
                    blurRadius: 16,
                    offset: Offset(0, 6),
                  ),
                ]
              : null,
        ),
        child: Material(
          color: Colors.transparent,
          borderRadius: borderRadius,
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            focusColor: Colors.transparent,
            hoverColor: Colors.transparent,
            highlightColor: Colors.transparent,
            splashColor: Colors.transparent,
            onFocusChange: (hasFocus) => setState(() => _focused = hasFocus),
            onTap: widget.onTap,
            child: Padding(
              padding: const EdgeInsets.all(10),
              child: Center(
                child: Text(
                  widget.label,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 12,
                    color: Colors.white.withOpacity(_focused ? 0.92 : 0.72),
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
