# Changelog

All notable changes to **Passable Vehicle Card** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.10.0] - 2026-12-31

### Added
- **Grid Outage & EVSE Breaker Shed Alert Chips**: Automatically watches `binary_sensor.power_grid_status` (configurable via `grid_status_entity`) and derives sibling SPAN EVSE breaker switches (`evse_breaker_entity` or derived from `evse_power`), showing `Outage · Charger Shed` (`EVSE Shed`) or `Outage · Charging Paused` (`Outage`) for non-ICE vehicles during power grid outages.

## [2.9.1] - 2026-12-21

### Changed
- **Single-Line Footer Strip**: Updated `.vehicle-footer-strip` to stay on a single horizontal row with horizontally scrollable chips and a compact `Controls ›` link so the Command Center link no longer wraps onto a second line.

## [2.9.0] - 2026-12-17

### Added
- **Monthly Battery Calibration Status & Controls**: Optional EV battery calibration integration with automatic entity discovery (`calibration_last_entity`, `calibration_active_entity`, `calibration_snooze_entity`, `calibration_automation_entity`, `calibration_limit_script`) and Visual UI Editor overrides under **Charging & Limits Overrides**:
  - **Summary Card Chip**: Displays a clickable `Calibrating 100%` chip only while a calibration charge is actively running (zero clutter the rest of the month).
  - **Charge Tab Section**: Adds a **Battery Calibration** card showing status (`Calibrating 100%`, `Due Next Plug-In`, `Ready if ≤20%`, `Snoozed Tonight`, `Paused`, or `On Track`), days since last 100% charge, an **Auto-Calibrate Monthly** automation toggle, and a one-tap **Skip & Revert to 80%** (or **Resume Tonight**) pill button.
  - **Health Tab Row**: Adds a **Last 100% Calibration** row under **Diagnostics & Maintenance** with tap-to-inspect/adjust `more-info`.

## [2.8.0] - 2026-12-15

### Added
- **Period-Actual Solar Export Credit Offset**: Automatically accounts for excess solar energy generated above non-EV home consumption over the selected calendar window (`This Week`, `This Month`, or `This Year`), crediting exported excess kWh at your utility's actual export rate (`export_rate_entity` / `export_rate`) rather than assuming a 1:1 offset with retail import rates:
  - Formula: `non_ev_home = max(0, total_home - ev_kwh)`, `excess_solar = max(0, solar - non_ev_home)`, `offset_kwh = min(ev_kwh, excess_solar)`, `net_cost = (ev_kwh × import_rate) - (offset_kwh × export_rate)`.
  - Auto-discovers `solar_energy_entity`, `home_energy_entity`, and `export_rate_entity` (all configurable or toggleable off via `enable_solar_offset` under **Stats, Energy & Cost Configuration** in the Visual Editor).
  - Adds a **Solar Export Credit Offset** breakdown card inside **Charge & Cost** showing solar vs. non-EV home load, gross EV import cost, export credit applied, net out-of-pocket cost, effective `$/kWh`, and the import/export spread — and applies net cost automatically to per-bar inspectors, **EV vs. Equivalent Gas Savings**, **Cost per Mile**, and multi-vehicle **Fleet** totals (without double-counting shared whole-home solar/home sensors).

## [2.7.2] - 2026-12-14

### Changed
- **Bidirectional Stats ↔ Command Center Popup Switching (Matching HVAC & Lighting)**: Added a `mdi:tune-variant` switcher button to the **Vehicle Stats** header and updated both popups to swap cleanly (mutually exclusive, restoring your last active Command Center tab and vehicle selection when switching back, instead of stacking modals).
- **Tab Button & Segmented Control Parity Across Passable Suite**:
  - Updated the `Week | Month | Year` timeframe control (`.stats-segmented` / `.stats-seg-btn`) to match `passable-hvac-card`'s exact M3E connected button group (`32px` height, `6px` inner corners / full-pill outer & active corners, `--m3-surface-highest` inactive, `--m3-primary` / `--m3-on-primary` active fill, and `<ha-ripple>`).
  - Fixed mobile `≤ 460px` 3-column grid layout for `.popup-tabs.three-col` / `.popup-tabs.stats-tabs`, added `flex-shrink: 0` to `.popup-tabs`, matched `.popup-tab` padding (`8px 6px`), and tightened Stats tab labels (`Driving`, `Charge & Cost`, `Efficiency`) so all tabs stay single-line and uniform height.
  - Upgraded popup header action buttons (`mdi:chart-line`, `mdi:refresh`, `mdi:tune-variant`) to `36×36px` `.icon-circle-btn` with `<ha-ripple>` and widened `.popup-content.stats-modal` to `640px` to match HVAC and Smart Lighting.

## [2.7.1] - 2026-12-14

### Fixed
- **Summary Tile Layout Cleanup**: Removed stray duplicate efficiency mini-cards accidentally rendered inside `.vehicle-zone-title-row` and `.vehicle-zone-subtitle`, ensuring the `mi/kWh` tile appears solely inside the expandable `.vehicle-telemetry-tray`.

## [2.7.0] - 2026-12-14

### Added
- **Dedicated Vehicle Stats Popup (Matching HVAC & Lighting)**: Added a `mdi:chart-line` stats button in the top summary strip, card header (when summary strip is hidden or in full mode), and Command Center popup header that opens a dedicated Material 3 Expressive **Vehicle Stats** modal (`show_stats_button: true`, with optional `stats_tap_action` override).
- **Calendar-Period Long-Term Statistics Engine**: Queries Home Assistant's `recorder/statistics_during_period` WebSocket API on demand across **This Week**, **This Month**, and **This Year** (with prior-period comparison and live current-state top-up), with built-in guards against odometer `sum` adjustments and EVSE `total_increasing` meter reset/spike glitches.
- **3 Analytics Tabs Inside Vehicle Stats**:
  - **Driving**: Calendar distance driven, daily average, projected annual mileage, Next Service ETA date (combining `next_service_entity` with driving pace), interactive daily/monthly SVG bar chart, and period comparison bar.
  - **Charging & Cost**: Home charging energy (auto-scaling `kWh` → `MWh`), estimated charging cost (auto-discovering utility import rate sensors or static `energy_rate`), equivalent gas cost & savings comparison (based on miles driven ÷ `comparison_mpg` × `gas_price_entity` or static `gas_price`), charge days / averages, and interactive energy bar chart.
  - **Efficiency & Battery**: Wall-to-wheel `mi/kWh` (`km/kWh`) & `Wh/mi` (`Wh/km`), cost per mile vs. gas, interactive estimated 100% full-charge range trend curve, Battery SoC 20–80% comfort band visualization, and 12V aux battery period stats.
  - **Multi-Vehicle Fleet Aggregation**: Automatically adds an **All Vehicles** switcher pill to sum distance, charging energy, cost, and gas savings across all configured vehicles.
- **Telemetry Tray Efficiency Tile**: Added a monthly `mi/kWh` (`km/kWh`) mini-card inside the expandable quick-telemetry tray that lazily fetches this month's efficiency on expand and jumps directly to **Vehicle Stats → Efficiency & Battery** on tap.
- **Smart Auto-Discovery & Visual Editor Controls**: Auto-discovers `evse_energy_entity` (including sibling `*_net_energy` / `*_consumed_energy` derivation from `evse_power_entity`), `energy_rate_entity`, and `gas_price_entity`, with a new **Stats, Energy & Cost Configuration** section in the Visual UI Editor.

## [2.6.0] - 2026-12-13

### Added
- **Immediate Command-Sending Feedback**: Added instant in-button loading spinners, disabled double-tap guards, and live toast status/error feedback across all Home Assistant command controls:
  - **Start / Stop Climate**: Shows `"Sending..."` / `"Stopping..."` with a spinning loader and `"Sending Start Climate command..."` / `"Sending Stop Climate command..."` toast immediately on tap, followed by a live `"Confirming (20s)..."` countdown chip on the Climate tab until the 20s confirmation refresh completes or the vehicle reports the new state.
  - **Save Climate Profile**: Shows a loading spinner on the Save button and `"Saving..."` toast while persisting to the dashboard config.
  - **Start / Stop Charging**: Awaits the service call with `"Starting..."` / `"Stopping..."` button states and accurate post-call toast/error reporting.
  - **Lock / Unlock**: Shows spinning loader states (`"Locking..."` / `"Unlocking..."`) across the summary strip, footer strip, overview hero overlay, and popup header chip.
  - **Force Vehicle Cloud Refresh**: Spins the refresh icon and updates the Health tab button to `"Refreshing Vehicle Status..."` until the refresh service resolves.
  - **EVSE & AC Current Select Chips**: Added missing feedback—tapped chip now shows a spinner and toast while `select_option` is in flight.
  - **AC / DC Charge Limit & EVSE Current Sliders**: Shows a spinner next to the value label and holds the staged slider position until `set_value` settles.
- **Toast Stacking & Tone Styling**: Moved `.toast` after the modal overlay (`z-index: 10005`) so it always renders above the Command Center popup, with distinct `info` (spinner), `success`, and `error` styles.

## [2.5.1] - 2026-12-07

### Fixed
- **UTF-8 Character Encoding**: Restored clean UTF-8 symbols (degree signs, bullets, dashes, arrows, and icons) after a double-encoding regression in the previous release.

## [2.5.0] - 2026-12-07

### Changed
- **detail_mode-Aware Alert Chips (`alert_layout`)**: Added `alert_layout` (`auto` | `strip` | `compact` | `badge`) with severity-ranked vehicle status chips, non-wrapping `.vehicle-zone-title-row` protection, full-width `.unit-alert-strip` in `expand` mode, and fixed-height priority chip + `+N` (with narrow `.icon-corner-badge` fallback) in `popup` mode.

## [2.2.0] - 2026-12-01

### Changed
- **Material 3 Expressive (M3E) Design Overhaul**:
  - Added full `--m3-*` Material 3 Expressive surface, accent, shape, spring motion, state-layer, and focus-ring token system in `:host` with Home Assistant theme fallbacks.
  - Upgraded `ha-card`, summary strip, vehicle zone cards, KPI cards, and section cards to M3 surface container hierarchy (`--m3-surface-low` / `--m3-surface` / `--m3-surface-high` / `--m3-surface-highest`) and harmonized semantic vehicle/charge/climate/driving colors via `color-mix()`.
  - Moved the modal `.close-button` (`40×40px` circle) to the leading left side of `.popup-header`, unified the dialog/sheet surface (`--m3-surface-high`, `28px` radius, `--md-sys-elevation-level3`, no border), scrim tokens, and `32×4px` mobile drag handle.
  - Added expressive `:active` corner-radius morphing (`9999px` → `8px`/`12px`) with spring physics across buttons, pills, chips, tabs, steppers, and seat controls, upgraded `28px` circle buttons to `34px`, and thickened charge limit sliders (`12px` track, `22px` expressive thumb).
  - Added `getGridOptions()` for Home Assistant Sections dashboard layout support, `:focus-visible` focus rings, `@media (prefers-reduced-motion: reduce)` across all animations/transitions, and M3 token styling in the Visual Editor.

## [2.1.4] - 2026-11-22

### Fixed
- **1:1 Square Auto-Fitted Map Pin Image**: Added client-side transparent bounding-box trimming and centered `128×128` square canvas pre-fitting (`_ensureSquaredMarkerImage`) before passing the vehicle photo as `entity_picture`, ensuring Home Assistant's square `background-size: cover` marker pin displays the entire vehicle uncropped across all HA versions and map engines without Shadow DOM CSS part fragility.

## [2.1.3] - 2026-11-22

### Fixed
- **Uncropped Centered Photo Pin & Themed Marker Background**: Injected `ha-map::part(picture)` (`background-size: contain; background-position: center`) and `ha-map::part(marker)` styling inside the embedded `hui-map-card` shadow root so landscape vehicle cutouts fit completely without horizontal cropping, and replaced the bright `#cbd5e1` backing with the card's dark theme surface and subtle radial highlight.

## [2.1.2] - 2026-11-22

### Fixed
- **Home Assistant 2026 `statesContext` Map Pin Interception**: Intercepted bubbling Lit Context `"context-request"` (`"states"`) events on `.vehicle-map-host` with a stable-unsubscribe subscription cache (`_onMapContextRequest` / `_notifyMapStatesSubscribers`) so `hui-map-card`, `ha-map`, and `ha-entity-marker` receive the vehicle's `entity_picture` and friendly title instead of reading unpatched root state, plus neutral marker backing for transparent-background vehicle PNGs.

## [2.1.1] - 2026-11-22

### Changed
- **Vehicle Photo Map Marker Pin**: Configured the embedded Home Assistant Overview map card to display the vehicle's uploaded photo (`summary_image` / `image`) as its circular marker avatar (falling back to the vehicle icon such as `mdi:car-electric` / `mdi:car` with `label_mode: "icon"` when no photo is configured) and friendly vehicle title instead of entity initials (e.g., `"EL"`).

## [2.1.0] - 2026-11-22

### Added
- **Clickable Home / Away Pill & Expandable Overview Map**: Clicking the **Home / Away** location pill in the summary strip (or location chip on multi-vehicle cards) opens the Command Center directly to **Overview** with an embedded native Home Assistant `map` card expanded and scrolled smoothly into view.
- **Route History Trail Selector**: Added a segmented `Pin` / `2h` / `24h` trail switcher inside the expanded location card to view recent GPS movement right inside the popup.
- **Cross-Platform Directions Link**: Added a one-tap **Directions** button on the Location section header opening Apple Maps (Apple devices) or Google Maps (Android/Desktop) at the vehicle's live coordinates.
- **Auto-Expand When Away (`auto_expand_map_away`)**: Enabled by default (`true`, toggleable in the visual editor) so the Overview map stays compact at Home and automatically expands whenever the vehicle is Away.
- **Map Gesture Isolation**: Excluded embedded `ha-map` / `hui-map-card` / `.leaflet-container` surfaces from swipe-to-dismiss and horizontal tab swipe handlers so mobile panning and zooming never accidentally close or swipe the modal.

## [2.0.0] - 2026-11-21

### Added
- **Passable Summary + Command Center Packaging**: Aligned dashboard card layout and styling with `passable-hvac-card` and `passable-lighting-card` — featuring a compact top status strip (`.vehicle-summary-strip`), state-tinted vehicle summary tile (`.vehicle-zone-card`) with hairline battery bar + AC limit marker, expandable quick-telemetry mini-card tray (`12V`, `Odo`, `TPMS`, `EVSE`), and quick-action footer strip.
- **Dual Summary Layouts (`layout: hero | rings`)**: Added selectable **Hero + Hairline Bar** (default) and **Dual Rings** (Battery % + Range) layouts in the visual editor.
- **4-Tab Command Center Modal / Bottom Sheet**: Clicking the card opens a responsive centered dialog (desktop) / swipe-down bottom sheet (mobile) with 4 tabs: **Overview**, **Climate**, **Charge / Fuel**, and **Health** (Doors & Closures + Diagnostics & Maintenance). Also supports `display_mode: full` for inline 4-tab embedding.
- **3-Layer Background Scroll Lock**: Prevents background dashboard scrolling when the popup is open via `overscroll-behavior: contain` across all viewports, Shadow-DOM-aware ref-counted background scroll lock, and non-passive `wheel`/`touchmove` boundary guards, plus `Escape` key dismissal.
- **Expanded Auto-Discovery & Animations**: Auto-discovers `engine` (On/Driving), `sunroof`, `location`, `aux_battery` (12V), `next_service`, `dtc_count`, `washer_fluid`, `key_battery`, `climate_temp`, `evse_power`, `force_refresh`, and `charging_switch`, with live animations for Charging, Climate On, and Engine On.
- **Optional 24h Battery Sparkline & Multi-Vehicle Support**: Added `show_sparkline` background history curve toggle and `vehicles[]` multi-vehicle array configuration.

## [1.5.7] - 2026-10-02

### Changed
- **Registry Metadata**: Standardized `window.customCards` configuration with `documentationURL`.
- **Design System Alignment**: Normalized startup console banner.

## [1.5.6] - 2026-09-25

### Fixed
- Climate profile scheduling and charging slider stepping.

## [1.5.0] - 2026-09-15

### Added
- Multi-vehicle support and drag-and-drop custom vehicle imagery.
