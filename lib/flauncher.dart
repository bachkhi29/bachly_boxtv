/*
 * FLauncher
 * Copyright (C) 2021  Étienne Fesser
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */


import 'package:flauncher/actions.dart';
import 'package:flauncher/custom_traversal_policy.dart';
import 'package:flauncher/providers/apps_service.dart';
import 'package:flauncher/providers/launcher_state.dart';
import 'package:flauncher/providers/wallpaper_service.dart';
import 'package:flauncher/widgets/apps_grid.dart';
import 'package:flauncher/widgets/category_row.dart';
import 'package:flauncher/widgets/launcher_alternative_view.dart';
import 'package:flauncher/widgets/focus_aware_app_bar.dart';
import 'package:flauncher/widgets/minimal_clock_header.dart';
import 'package:flauncher/widgets/thoi_binh_weather_card.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:flauncher/widgets/continue_watching_row.dart';
import 'package:flauncher/providers/watch_next_service.dart';
import 'package:flauncher/providers/settings_service.dart';
import 'package:flauncher/l10n/app_localizations.dart';

import 'models/category.dart';

class FLauncher extends StatefulWidget {
  const FLauncher({super.key});

  @override
  State<FLauncher> createState() => _FLauncherState();
}

class _FLauncherState extends State<FLauncher> {
  final GlobalKey<FocusAwareAppBarState> _appBarKey = GlobalKey();

  @override
  Widget build(BuildContext context) => Actions(
    actions: <Type, Action<Intent>>{
      MoveFocusToSettingsIntent: CallbackAction<MoveFocusToSettingsIntent>(
        onInvoke: (_) => _appBarKey.currentState?.focusSettings(),
      ),
    },
    child: FocusTraversalGroup(
      policy: RowByRowTraversalPolicy(),
      child: Stack(
        children: [
          RepaintBoundary(
            // Flutter won't raster-cache a plain gradient on its own; this hint keeps the background between frames.
            child: CustomPaint(
              isComplex: true,
              painter: const _NoPainter(),
              child: Consumer<WallpaperService>(
                builder: (_, wallpaperService, __) => _wallpaper(context, wallpaperService)
              ),
            ),
          ),
          Consumer<LauncherState>(
            builder: (_, state, child) => Visibility(
              child: child!,
              replacement: const Center(
                child: AlternativeLauncherView()
              ),
              visible: state.launcherVisible
            ),
            child: Scaffold(
              extendBodyBehindAppBar: true,
              backgroundColor: Colors.transparent,
              appBar: FocusAwareAppBar(
                key: _appBarKey,
                showDateTimePill: false,
              ),
              body: LayoutBuilder(
                builder: (context, constraints) {
                  final bottomZoneHeight =
                      (constraints.maxHeight * 0.48).clamp(210.0, 560.0);

                  return Stack(
                    fit: StackFit.expand,
                    children: [
                      const Align(
                        alignment: Alignment.topLeft,
                        child: Padding(
                          padding: EdgeInsets.only(left: 32, top: 24),
                          child: MinimalClockHeader(),
                        ),
                      ),
                      const Align(
                        alignment: Alignment.topRight,
                        child: Padding(
                          padding: EdgeInsets.only(right: 32, top: 46),
                          child: ThoiBinhWeatherCard(),
                        ),
                      ),
                      Align(
                        alignment: Alignment.bottomCenter,
                        child: Consumer<AppsService>(
                          builder: (context, appsService, _) {
                            if (!appsService.initialized) {
                              return SizedBox(
                                height: bottomZoneHeight,
                                child: _emptyState(context),
                              );
                            }

                            return Selector<WatchNextService, bool>(
                              selector: (_, watchNext) => watchNext.programs.isNotEmpty,
                              builder: (context, hasContinuingPrograms, _) =>
                                  Selector<SettingsService, ({bool show, int order})>(
                                    selector: (_, settings) => (
                                      show: settings.showContinueWatching,
                                      order: settings.continueWatchingOrder,
                                    ),
                                    builder: (context, cwSettings, _) {
                                      final continueWatchingActive =
                                          cwSettings.show && hasContinuingPrograms;
                                      final launcherSections = appsService.launcherSections;
                                      final isSingleRowDock = !continueWatchingActive &&
                                          launcherSections.length == 1 &&
                                          launcherSections.first is Category &&
                                          (launcherSections.first as Category).type ==
                                              CategoryType.row;

                                      // Lazy: only sections near the viewport are built.
                                      // If the user keeps a single row (Favorites Dock), shrinkWrap
                                      // anchors it right along the bottom edge.
                                      final listView = ListView(
                                        shrinkWrap: isSingleRowDock,
                                        physics: const ClampingScrollPhysics(),
                                        // Inset inside the list, not around it: the list clips at its
                                        // edge and would cut the focused tile's 1.08x scale & shadow.
                                        padding: const EdgeInsets.fromLTRB(16, 14, 16, 18),
                                        cacheExtent: 400,
                                        children: _sections(
                                          launcherSections,
                                          continueWatchingActive: continueWatchingActive,
                                          continueWatchingOrder: cwSettings.order,
                                        ),
                                      );

                                      if (isSingleRowDock) {
                                        return ConstrainedBox(
                                          constraints: BoxConstraints(maxHeight: bottomZoneHeight),
                                          child: listView,
                                        );
                                      }

                                      return SizedBox(
                                        height: bottomZoneHeight,
                                        child: listView,
                                      );
                                    },
                                  ),
                            );
                          },
                        ),
                      ),
                    ],
                  );
                },
              ),
            )
          )
        ]
      )
    ),
  );

  List<Widget> _sections(
    List<LauncherSection> sections, {
    bool continueWatchingActive = false,
    int continueWatchingOrder = 0,
  }) {
    List<Widget> children = [];
    bool firstCategoryFound = false;
    bool cwInserted = false;

    int sectionIdx = 0;
    for (var section in sections) {
      if (continueWatchingActive && !cwInserted && sectionIdx == continueWatchingOrder) {
        final bool isFirstSection = !firstCategoryFound;
        children.add(ContinueWatchingRow(isFirstSection: isFirstSection));
        cwInserted = true;
        firstCategoryFound = true;
      }

      final Key sectionKey = Key(section.id.toString());

      if (section is LauncherSpacer) {
        children.add(SizedBox(key: sectionKey, height: section.height.toDouble()));
        sectionIdx++;
        continue;
      }

      Category category = section as Category;
      Widget categoryWidget;

      // Pass isFirstSection only to the first category found
      bool isFirstSection = !firstCategoryFound;
      if (isFirstSection) firstCategoryFound = true;

      switch (category.type) {
        case CategoryType.row:
          categoryWidget = CategoryRow(
              key: sectionKey,
              category: category,
              applications: category.applications,
              isFirstSection: isFirstSection
          );
          break;
        case CategoryType.grid:
          categoryWidget = AppsGrid(
              key: sectionKey,
              category: category,
              applications: category.applications,
              isFirstSection: isFirstSection
          );
          break;
      }

      children.add(Padding(
          padding: const EdgeInsets.symmetric(vertical: 8),
          child: categoryWidget
      ));
      sectionIdx++;
    }

    if (continueWatchingActive && !cwInserted) {
      final bool isFirstSection = !firstCategoryFound;
      children.add(ContinueWatchingRow(isFirstSection: isFirstSection));
      cwInserted = true;
      firstCategoryFound = true;
    }

    return children;
  }

  Widget _wallpaper(BuildContext context, WallpaperService wallpaperService) {
    Widget background;
    if (wallpaperService.wallpaper != null) {
      final physicalSize = MediaQuery.sizeOf(context);
      background = Image(
        image: wallpaperService.wallpaper!,
        key: Key("background_${wallpaperService.version}"),
        fit: BoxFit.cover,
        height: physicalSize.height,
        width: physicalSize.width
      );
    }
    else {
      background = Container(key: const Key("background"), decoration: BoxDecoration(gradient: wallpaperService.gradient.gradient));
    }

    final bool isUsingGradient = wallpaperService.wallpaper == null;

    return Stack(
      fit: StackFit.expand,
      children: [
        background,
        if (isUsingGradient)
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: RadialGradient(
                center: Alignment(-0.45, -0.55),
                radius: 1.25,
                colors: [
                  Color(0x405AC8FA),
                  Color(0x1E6366F1),
                  Colors.transparent,
                ],
                stops: [0.0, 0.48, 1.0],
              ),
            ),
          ),
        DecoratedBox(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              stops: const [0.0, 0.30, 0.55, 1.0],
              colors: [
                Colors.black.withOpacity(0.08),
                Colors.transparent,
                Colors.black.withOpacity(0.04),
                Colors.black.withOpacity(0.28),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _emptyState(BuildContext context) {
    AppLocalizations localizations = AppLocalizations.of(context)!;

    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const CircularProgressIndicator(),
          const SizedBox(height: 16),
          Text(localizations.loading, style: Theme.of(context).textTheme.titleLarge),
        ],
      ),
    );
  }
}

class _NoPainter extends CustomPainter {
  const _NoPainter();

  @override
  void paint(Canvas canvas, Size size) {}

  @override
  bool shouldRepaint(_NoPainter oldDelegate) => false;
}
