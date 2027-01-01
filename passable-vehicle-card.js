/**
 * Passable Vehicle Card
 * Version: 2.10.0
 * GitHub: https://github.com/GBear09/passable-vehicle-card
 *
 * Compact summary dashboard card with a 4-tab Command Center popup (Overview, Climate,
 * Charge/Fuel, Health & Doors) and dedicated Vehicle Stats popup (Driving, Charging & Cost,
 * Efficiency & Battery) aligned with Passable HVAC and Smart Lighting cards.
 * Supports Hero & Dual-Ring summary layouts, multi-vehicle configurations, optional
 * 24h battery sparkline, calendar-period recorder analytics, direct climate/EVSE controls,
 * interactive Home/Away map, and drag-and-drop image upload.
 */

const CARD_VERSION = "2.10.0";

const DEFAULT_CLIMATE_PROFILES = [
  {
    id: "driver_1",
    name: "Driver 1",
    icon: "mdi:account",
    temp: 72,
    duration: 15,
    defrost: false,
    heating: 0,
    steering_wheel: 0,
    seats: { fl: 0, fr: 0, rl: 0, rr: 0 },
  },
  {
    id: "driver_2",
    name: "Driver 2",
    icon: "mdi:account",
    temp: 70,
    duration: 15,
    defrost: false,
    heating: 0,
    steering_wheel: 0,
    seats: { fl: 0, fr: 0, rl: 0, rr: 0 },
  },
];

const VEHICLE_TABS_EV = [
  { id: "overview", label: "Overview", icon: "mdi:car-info" },
  { id: "controls", label: "Climate", icon: "mdi:fan" },
  { id: "charging", label: "Charge", icon: "mdi:lightning-bolt" },
  { id: "health", label: "Health", icon: "mdi:shield-car" },
];

const VEHICLE_TABS_ICE = [
  { id: "overview", label: "Overview", icon: "mdi:car-info" },
  { id: "controls", label: "Climate", icon: "mdi:fan" },
  { id: "charging", label: "Fuel", icon: "mdi:gas-station" },
  { id: "health", label: "Health", icon: "mdi:shield-car" },
];

const VEHICLE_STATS_TABS = [
  { id: "driving", label: "Driving", icon: "mdi:road-variant" },
  { id: "charging", label: "Charge & Cost", icon: "mdi:lightning-bolt" },
  { id: "efficiency", label: "Efficiency", icon: "mdi:battery-heart-variant" },
];

const PER_VEHICLE_ENTITY_KEYS = [
  "entity",
  "battery_entity",
  "range_entity",
  "charging_entity",
  "plug_entity",
  "lock_entity",
  "odometer_entity",
  "last_updated_entity",
  "charging_power_entity",
  "evse_power_entity",
  "evse_energy_entity",
  "energy_rate_entity",
  "export_rate_entity",
  "solar_energy_entity",
  "home_energy_entity",
  "gas_price_entity",
  "tire_pressure_entity",
  "hood_entity",
  "trunk_entity",
  "door_fl_entity",
  "door_fr_entity",
  "door_rl_entity",
  "door_rr_entity",
  "sunroof_entity",
  "engine_entity",
  "hvac_status_entity",
  "hvac_active_entity",
  "climate_temp_entity",
  "defrost_status_entity",
  "wheel_heater_status_entity",
  "rear_heater_status_entity",
  "ac_limit_entity",
  "dc_limit_entity",
  "ac_current_entity",
  "evse_current_entity",
  "evse_charge_current_entity",
  "charge_time_entity",
  "charging_switch_entity",
  "location_entity",
  "aux_battery_entity",
  "next_service_entity",
  "dtc_count_entity",
  "washer_fluid_entity",
  "key_battery_entity",
  "force_refresh_entity",
  "calibration_last_entity",
  "calibration_active_entity",
  "calibration_snooze_entity",
  "calibration_automation_entity",
  "calibration_limit_script",
  "device_id",
  "start_climate_service",
  "start_climate_script",
  "stop_climate_service",
  "stop_climate_script",
  "start_charge_service",
  "stop_charge_service",
  "force_update_service",
];

const LitElement = Object.getPrototypeOf(
  customElements.get("ha-panel-lovelace") ||
    customElements.get("hui-entities-card") ||
    customElements.get("hui-masonry-view") ||
    customElements.get("hc-main")
);
const html = LitElement.prototype.html;
const css = LitElement.prototype.css;
const svg =
  LitElement.prototype.svg ||
  ((strings, ...values) => {
    const result = html(strings, ...values);
    if (result && typeof result === "object") {
      return Object.assign({}, result, { _$litType$: 2, type: "svg" });
    }
    return result;
  });

console.info(
  `%c PASSABLE-VEHICLE-CARD %c v${CARD_VERSION} IS LOADED `,
  "color: white; background: #0284c7; font-weight: bold; padding: 2px 6px; border-radius: 4px 0 0 4px;",
  "color: #0284c7; background: #e0f2fe; font-weight: bold; padding: 2px 6px; border-radius: 0 4px 4px 0;"
);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "passable-vehicle-card",
  name: "Passable Vehicle Card",
  description:
    "Passable design-system vehicle summary card with a 4-tab Command Center popup, climate staging, EVSE current control, and entity auto-discovery.",
  preview: true,
  documentationURL: "https://github.com/GBear09/passable-vehicle-card",
});

class PassableVehicleCard extends LitElement {
  static get properties() {
    return {
      hass: {},
      config: {},
      _modalOpen: { state: true },
      _activeVehicleIndex: { state: true },
      _currentView: { state: true },
      _animDirection: { state: true },
      _toastMsg: { state: true },
      _toastTone: { state: true },
      _pendingCommands: { state: true },
      _climateConfirming: { state: true },
      _expandedTelemetryKeys: { state: true },
      _historyCache: { state: true },
      _stagingRevision: { state: true },
      _stagedEvseCurrent: { state: true },
      _stagedLimits: { state: true },
      _mapExpandedOverrides: { state: true },
      _mapTrailHours: { state: true },
      _statsModalOpen: { state: true },
      _statsTab: { state: true },
      _statsPeriod: { state: true },
      _statsVehicleScope: { state: true },
      _statsLoading: { state: true },
      _statsError: { state: true },
      _statsCache: { state: true },
      _statsSelectedBar: { state: true },
    };
  }

  constructor() {
    super();
    this._modalOpen = false;
    this._activeVehicleIndex = 0;
    this._currentView = "overview";
    this._animDirection = "none";
    this._toastMsg = null;
    this._toastTone = "success";
    this._pendingCommands = {};
    this._climateConfirming = {};
    this._expandedTelemetryKeys = {};
    this._historyCache = {};
    this._historyInFlight = new Set();
    this._statsModalOpen = false;
    this._statsTab = "driving";
    this._statsPeriod = "month";
    this._statsVehicleScope = "all";
    this._statsLoading = false;
    this._statsError = null;
    this._statsCache = {};
    this._statsInFlight = new Set();
    this._statsSelectedBar = {};
    this._lastControlsTab = null;
    this._closeStatsTimer = null;
    this._stagingByVehicle = {};
    this._stagingRevision = 0;
    this._stagedEvseCurrent = null;
    this._stagedLimits = {};
    this._mapExpandedOverrides = {};
    this._mapTrailHours = 0;
    this._pendingScrollToMap = false;
    this._mapCardEl = null;
    this._mapCardConfigKey = "";
    this._mapHassCache = null;
    this._mapStatesSubscribers = new Map();
    this._squaredMarkerImages = new Map();
    this._squaredMarkerPending = new Set();
    this._mapCardHelpersPromise = null;
    this._mapResizeTimer = null;
    this._mapScrollTimer = null;
    this._countdownTimers = {};
    this._toastTimer = null;
    this._closeModalTimer = null;
    this._swipeResetTimer = null;
    this._touchStartX = null;
    this._touchStartY = null;
    this._popupTouchStartY = undefined;
    this._popupTouchStartX = undefined;
    this._popupTouchCurrentY = undefined;
    this._popupTouchTarget = null;
    this._popupTouchInScroll = false;
    this._popupTouchDragging = false;
    this._popupTouchLockedHorizontal = false;
    this._scrollLockedElements = null;
    this._scrollGuardOverlay = null;
    this._guardTouchY = 0;
    this._guardTouchX = 0;
    this._onMapContextRequest = this._onMapContextRequest.bind(this);
    this._onOverlayWheel = this._onOverlayWheel.bind(this);
    this._onOverlayTouchStart = this._onOverlayTouchStart.bind(this);
    this._onOverlayTouchMove = this._onOverlayTouchMove.bind(this);
    this._onKeyDown = (ev) => {
      if (ev.key === "Escape") {
        if (this._statsModalOpen) {
          this._closeStatsModal();
        } else if (this._modalOpen) {
          this._closeModal();
        }
      }
    };
  }

  static getConfigElement() {
    return document.createElement("passable-vehicle-card-editor");
  }

  static getStubConfig() {
    return {
      title: "My Vehicle",
      display_mode: "summary",
      detail_mode: "expand",
      alert_layout: "auto",
      layout: "hero",
      show_header: false,
      show_summary_strip: true,
      show_footer_strip: true,
      show_sparkline: false,
      entity: "sensor.vehicle_battery_level",
    };
  }

  setConfig(config) {
    if (!config) {
      throw new Error("Invalid configuration");
    }
    const displayMode = config.display_mode === "full" ? "full" : "summary";
    const detailMode = String(config.detail_mode || "expand").toLowerCase() === "popup" ? "popup" : "expand";
    const rawAlertLayout = String(config.alert_layout || "auto").toLowerCase();
    const alertLayout = ["auto", "strip", "compact", "badge"].includes(rawAlertLayout) ? rawAlertLayout : "auto";
    const defaultShowHeader = displayMode === "full";
    const prevConfig = this.config;
    this.config = {
      title:
        config.title !== undefined
          ? config.title
          : config.name !== undefined
          ? config.name
          : "My Vehicle",
      subtitle: config.subtitle !== undefined ? config.subtitle : "",
      fuel_type: config.fuel_type || "ev",
      icon:
        config.icon ||
        (config.fuel_type === "ice" ? "mdi:car" : "mdi:car-electric"),
      image: config.image || "",
      summary_image: config.summary_image || "",
      device_id: config.device_id || "",
      prefix: config.prefix || "",
      display_mode: displayMode,
      layout: config.layout === "rings" ? "rings" : "hero",
      show_header:
        config.show_header !== undefined
          ? config.show_header !== false
          : defaultShowHeader,
      show_summary_strip: config.show_summary_strip !== false,
      show_footer_strip: config.show_footer_strip !== false,
      show_stats_button: config.show_stats_button !== false,
      show_gas_savings: config.show_gas_savings !== false,
      enable_solar_offset: config.enable_solar_offset !== false,
      show_sparkline: config.show_sparkline === true,
      sparkline_hours: Number(config.sparkline_hours) || 24,
      auto_expand_map_away: config.auto_expand_map_away !== false,
      ...config,
      detail_mode: detailMode,
      alert_layout: alertLayout,
    };
    if (detailMode === "popup") {
      this._expandedTelemetryKeys = {};
    }

    try {
      const savedView = sessionStorage.getItem(this._getStorageKey("pvc_view"));
      if (savedView) {
        const mapped = savedView === "home" ? "overview" : savedView;
        if (["overview", "controls", "charging", "health"].includes(mapped)) {
          this._currentView = mapped;
        }
      }
    } catch (e) {}

    if (
      prevConfig &&
      (JSON.stringify(prevConfig.climate_profiles) !==
        JSON.stringify(this.config.climate_profiles) ||
        JSON.stringify(prevConfig.vehicles) !==
          JSON.stringify(this.config.vehicles))
    ) {
      this._stagingByVehicle = {};
    }

    const vehicles = this._getVehicles();
    if (this._activeVehicleIndex >= vehicles.length) {
      this._activeVehicleIndex = 0;
    }
    vehicles.forEach((veh) => this._ensureVehicleStaging(veh));
  }

  getCardSize() {
    const c = this.config || {};
    if (c.display_mode === "full") return 8;
    const count = this._getVehicles().length;
    return Math.max(3, count * 2 + 1);
  }

  getGridOptions() {
    return {
      columns: 12,
      min_columns: 6,
      rows: "auto",
      min_rows: 2,
    };
  }

  connectedCallback() {
    super.connectedCallback();
    window.addEventListener("keydown", this._onKeyDown);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener("keydown", this._onKeyDown);
    this._detachOverlayScrollGuard();
    this._unlockBackgroundScroll();
    Object.values(this._countdownTimers || {}).forEach((t) => clearInterval(t));
    this._countdownTimers = {};
    clearTimeout(this._toastTimer);
    clearTimeout(this._closeModalTimer);
    clearTimeout(this._closeStatsTimer);
    clearTimeout(this._swipeResetTimer);
    clearTimeout(this._mapResizeTimer);
    clearTimeout(this._mapScrollTimer);
    this._mapResizeTimer = null;
    this._mapScrollTimer = null;
    this._mapCardEl = null;
    this._mapCardConfigKey = "";
    this._mapHassCache = null;
    if (this._mapStatesSubscribers) this._mapStatesSubscribers.clear();
  }

  firstUpdated(changedProps) {
    super.firstUpdated && super.firstUpdated(changedProps);
    try {
      const pendingToast = sessionStorage.getItem(this._getStorageKey("pvc_toast"));
      if (pendingToast) {
        sessionStorage.removeItem(this._getStorageKey("pvc_toast"));
        this._showToast(pendingToast);
      }
    } catch (e) {}
    this._maybeFetchAllSparklines();
  }

  updated(changedProps) {
    super.updated && super.updated(changedProps);
    if ((this._modalOpen && this.config?.display_mode !== "full") || this._statsModalOpen) {
      this._attachOverlayScrollGuard();
    } else {
      this._detachOverlayScrollGuard();
    }
    if (changedProps.has("hass") || changedProps.has("config")) {
      this._maybeFetchAllSparklines();
    }
    this._syncEmbeddedMapCard();
    if (this._pendingScrollToMap) {
      const locCard = this.shadowRoot?.querySelector(".location-section-card");
      if (locCard) {
        this._pendingScrollToMap = false;
        clearTimeout(this._mapScrollTimer);
        this._mapScrollTimer = setTimeout(() => {
          locCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }, 90);
      }
    }
  }

  shouldUpdate(changedProps) {
    if (!changedProps.has("hass")) return true;
    for (const key of changedProps.keys()) {
      if (key !== "hass") return true;
    }
    const oldHass = changedProps.get("hass");
    const newHass = this.hass;
    if (!oldHass || !newHass || !oldHass.states || !newHass.states || !this.config) {
      return true;
    }
    if (this._mapCardEl && oldHass.themes?.darkMode !== newHass.themes?.darkMode) {
      return true;
    }

    const watched = new Set();
    watched.add(this.config?.grid_status_entity || "binary_sensor.power_grid_status");
    const vehicles = this._getVehicles();
    for (const veh of vehicles) {
      const discovered = this._discoverEntities(veh);
      Object.values(discovered).forEach((id) => id && watched.add(id));
    }

    for (const id of watched) {
      if (oldHass.states[id] !== newHass.states[id]) {
        return true;
      }
    }
    return false;
  }

  _isGridOutageActive() {
    const gridId = this.config?.grid_status_entity || "binary_sensor.power_grid_status";
    const st = this.hass?.states?.[gridId]?.state;
    if (!st) return false;
    return [
      "off",
      "off_grid",
      "off_grid_unintentional",
      "off_grid_intentional",
      "islanded",
      "dsm_off_grid",
      "panel_backup",
      "backup",
    ].includes(String(st).toLowerCase());
  }

  // =========================================================================
  // VEHICLES & STAGING HELPERS
  // =========================================================================

  _getStorageKey(prefix, vehKey = null) {
    const base =
      vehKey ||
      (this.config &&
        (this.config.entity || this.config.battery_entity || this.config.title)) ||
      "vehicle";
    return `${prefix}_${base}`;
  }

  _getVehicles() {
    const c = this.config || {};
    if (Array.isArray(c.vehicles) && c.vehicles.length > 0) {
      return c.vehicles.map((v, idx) => {
        const item = v || {};
        const globalDefaults = {
          fuel_type: c.fuel_type || "ev",
          evse_voltage: c.evse_voltage,
          show_ac_current: c.show_ac_current,
          show_evse_current: c.show_evse_current,
          range_max: c.range_max,
          sparkline_hours: c.sparkline_hours,
          energy_rate_entity: c.energy_rate_entity,
          energy_rate: c.energy_rate,
          export_rate_entity: c.export_rate_entity,
          export_rate: c.export_rate,
          solar_energy_entity: c.solar_energy_entity,
          home_energy_entity: c.home_energy_entity,
          enable_solar_offset: c.enable_solar_offset,
          gas_price_entity: c.gas_price_entity,
          gas_price: c.gas_price,
          comparison_mpg: c.comparison_mpg,
          show_gas_savings: c.show_gas_savings,
          calibration_early_days: c.calibration_early_days,
          calibration_due_days: c.calibration_due_days,
          calibration_daily_limit: c.calibration_daily_limit,
        };
        const merged = { ...globalDefaults, ...item };
        return {
          ...merged,
          key: item.id || item.key || `vehicle_${idx}`,
          title: item.title || item.name || `Vehicle ${idx + 1}`,
          subtitle: item.subtitle !== undefined ? item.subtitle : "",
          fuel_type: merged.fuel_type || "ev",
          icon:
            item.icon ||
            (merged.fuel_type === "ice" ? "mdi:car" : "mdi:car-electric"),
          image: item.image || "",
          summary_image: item.summary_image || "",
          prefix: item.prefix || "",
          _index: idx,
          _isMultiItem: true,
        };
      });
    }

    return [
      {
        ...c,
        key: c.id || "vehicle_0",
        title:
          c.title !== undefined
            ? c.title
            : c.name !== undefined
            ? c.name
            : "My Vehicle",
        subtitle: c.subtitle !== undefined ? c.subtitle : "",
        fuel_type: c.fuel_type || "ev",
        icon: c.icon || (c.fuel_type === "ice" ? "mdi:car" : "mdi:car-electric"),
        image: c.image || "",
        summary_image: c.summary_image || "",
        prefix: c.prefix || "",
        _index: 0,
        _isMultiItem: false,
      },
    ];
  }

  _getProfilesForVehicle(vehCfg) {
    if (Array.isArray(vehCfg?.climate_profiles) && vehCfg.climate_profiles.length > 0) {
      return JSON.parse(JSON.stringify(vehCfg.climate_profiles));
    }
    if (
      !vehCfg?._isMultiItem &&
      Array.isArray(this.config?.climate_profiles) &&
      this.config.climate_profiles.length > 0
    ) {
      return JSON.parse(JSON.stringify(this.config.climate_profiles));
    }
    try {
      const storageId = vehCfg?.entity || vehCfg?.key || "vehicle";
      const stored = localStorage.getItem(`pvc_profiles_${storageId}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULT_CLIMATE_PROFILES));
  }

  _ensureVehicleStaging(vehCfg) {
    const key = vehCfg.key || "vehicle_0";
    const profiles = this._getProfilesForVehicle(vehCfg);
    const existing = this._stagingByVehicle[key];
    if (existing) {
      existing.profiles = profiles;
      return existing;
    }

    let savedProfileId = null;
    try {
      savedProfileId = sessionStorage.getItem(
        this._getStorageKey("pvc_profile", key)
      );
    } catch (e) {}

    const target =
      profiles.find((p) => p.id === savedProfileId) || profiles[0];
    const entry = {
      profiles,
      selectedProfileId: target.id,
      temp: target.temp !== undefined ? target.temp : 72,
      duration: target.duration !== undefined ? target.duration : 15,
      defrost: !!target.defrost,
      heating: target.heating !== undefined ? target.heating : 0,
      wheel: target.steering_wheel !== undefined ? target.steering_wheel : 0,
      seats: target.seats
        ? { ...target.seats }
        : { fl: 0, fr: 0, rl: 0, rr: 0 },
    };
    this._stagingByVehicle[key] = entry;
    return entry;
  }

  _selectProfile(vehCfg, profileId) {
    const st = this._ensureVehicleStaging(vehCfg);
    const profiles = st.profiles || DEFAULT_CLIMATE_PROFILES;
    const p = profiles.find((pr) => pr.id === profileId) || profiles[0];
    if (!p) return;
    st.selectedProfileId = p.id;
    st.temp = p.temp !== undefined ? p.temp : 72;
    st.duration = p.duration !== undefined ? p.duration : 15;
    st.defrost = !!p.defrost;
    st.heating = p.heating !== undefined ? p.heating : 0;
    st.wheel = p.steering_wheel !== undefined ? p.steering_wheel : 0;
    st.seats = p.seats ? { ...p.seats } : { fl: 0, fr: 0, rl: 0, rr: 0 };
    try {
      sessionStorage.setItem(
        this._getStorageKey("pvc_profile", vehCfg.key),
        p.id
      );
    } catch (e) {}
    this._stagingRevision += 1;
  }

  // =========================================================================
  // ENTITY AUTO-DISCOVERY
  // =========================================================================

  _discoverEntities(vehCfg = null) {
    if (!this.hass || !this.hass.states) return {};

    const cfg = vehCfg || this.config || {};
    const allStates = Object.keys(this.hass.states);
    const isMulti = this._getVehicles().length > 1;

    const prefixes = new Set();
    if (cfg.prefix) {
      const p = String(cfg.prefix).toLowerCase();
      prefixes.add(p);
      prefixes.add(`kia_${p}`);
      prefixes.add(`${p}_ev`);
    }

    const primaryEntity =
      cfg.entity || cfg.battery_entity || cfg.range_entity || cfg.lock_entity;
    if (primaryEntity) {
      const objectId = primaryEntity.split(".")[1] || "";
      const parts = objectId.split("_");
      if (parts.length > 0 && parts[0]) {
        prefixes.add(parts[0]);
        prefixes.add(`kia_${parts[0]}`);
        if (parts.length > 1) {
          prefixes.add(`${parts[0]}_${parts[1]}`);
        }
      }
    }

    const entityPatterns = {
      battery: {
        domains: ["sensor"],
        patterns: [
          "ev_battery_level",
          "battery_level",
          "battery",
          "soc",
          "fuel_level",
          "fuel_percent",
        ],
      },
      range: {
        domains: ["sensor"],
        patterns: [
          "ev_range",
          "range",
          "battery_range",
          "fuel_range",
          "remaining_range",
          "total_driving_range",
        ],
      },
      charging: {
        domains: ["binary_sensor", "sensor"],
        patterns: [
          "ev_battery_charge",
          "charging_status",
          "is_charging",
          "battery_charging",
          "charging",
        ],
      },
      plug: {
        domains: ["binary_sensor", "sensor"],
        patterns: [
          "ev_battery_plug",
          "plugged_in",
          "charge_port",
          "plug_status",
          "plug",
        ],
      },
      lock: {
        domains: ["lock"],
        patterns: ["door_lock", "lock", "vehicle_lock"],
      },
      odometer: {
        domains: ["sensor"],
        patterns: ["odometer", "total_distance", "mileage"],
      },
      last_updated: {
        domains: ["sensor"],
        patterns: [
          "last_updated_at",
          "last_updated",
          "last_seen",
          "status_updated",
        ],
      },
      charging_power: {
        domains: ["sensor"],
        patterns: ["ev_charging_power", "charging_power", "charger_power"],
      },
      evse_power: {
        domains: ["sensor"],
        shared: true,
        patterns: [
          "evse_power",
          "car_charger_power",
          "wall_charger_power",
          "power",
        ],
      },
      evse_energy: {
        domains: ["sensor"],
        shared: true,
        patterns: [
          "consumed_energy",
          "net_energy",
          "evse_energy",
          "car_charger_energy",
          "wall_charger_energy",
          "charger_energy",
          "charging_energy",
          "energy_added",
        ],
      },
      energy_rate: {
        domains: ["sensor", "input_number", "number"],
        shared: true,
        patterns: [
          "electric_import_rate",
          "electricity_import_rate",
          "energy_import_rate",
          "grid_import_rate",
          "electricity_rate",
          "electricity_price",
          "electric_rate",
          "kwh_rate",
          "utility_rate",
        ],
      },
      export_rate: {
        domains: ["sensor", "input_number", "number"],
        shared: true,
        patterns: [
          "electric_export_rate",
          "electricity_export_rate",
          "energy_export_rate",
          "grid_export_rate",
          "solar_export_rate",
          "feed_in_tariff",
          "export_rate",
        ],
      },
      solar_energy: {
        domains: ["sensor"],
        shared: true,
        patterns: [
          "solar_panels_kwh",
          "solar_energy",
          "solar_production",
          "solar_generation",
          "pv_energy",
          "pv_generation",
        ],
      },
      home_energy: {
        domains: ["sensor"],
        shared: true,
        patterns: [
          "total_home_energy",
          "home_energy_consumption",
          "home_consumption",
          "house_energy",
          "total_house_energy",
          "home_energy",
        ],
      },
      gas_price: {
        domains: ["sensor", "input_number", "number"],
        shared: true,
        patterns: [
          "gasoline_price",
          "regular_gas_price",
          "unleaded_price",
          "gas_price",
          "fuel_price",
        ],
      },
      tire_pressure: {
        domains: ["binary_sensor", "sensor"],
        patterns: [
          "tire_pressure_all",
          "tire_pressure",
          "tpms",
          "tire_pressure_warning",
        ],
      },
      hood: {
        domains: ["binary_sensor"],
        patterns: ["hood", "hood_status", "engine_hood", "frunk"],
      },
      trunk: {
        domains: ["binary_sensor"],
        patterns: ["trunk", "trunk_status", "tailgate", "boot", "hatch"],
      },
      door_fl: {
        domains: ["binary_sensor"],
        patterns: [
          "front_left_door",
          "door_front_left",
          "door_fl",
          "driver_door",
        ],
      },
      door_fr: {
        domains: ["binary_sensor"],
        patterns: [
          "front_right_door",
          "door_front_right",
          "door_fr",
          "passenger_door",
        ],
      },
      door_rl: {
        domains: ["binary_sensor"],
        patterns: [
          "back_left_door",
          "rear_left_door",
          "door_back_left",
          "door_rear_left",
          "door_rl",
        ],
      },
      door_rr: {
        domains: ["binary_sensor"],
        patterns: [
          "back_right_door",
          "rear_right_door",
          "door_back_right",
          "door_rear_right",
          "door_rr",
        ],
      },
      sunroof: {
        domains: ["binary_sensor"],
        patterns: ["sunroof", "moonroof", "panoramic_roof"],
      },
      engine: {
        domains: ["binary_sensor"],
        patterns: ["engine", "ignition", "driving", "is_driving", "ready_state"],
      },
      hvac_active: {
        domains: ["binary_sensor", "climate", "switch", "sensor"],
        patterns: [
          "air_conditioner",
          "hvac",
          "climate_control",
          "climate",
          "climate_status",
          "air_conditioning",
        ],
      },
      climate_temp: {
        domains: ["sensor"],
        patterns: [
          "set_temperature",
          "target_temperature",
          "climate_temperature",
        ],
      },
      defrost_status: {
        domains: ["binary_sensor"],
        patterns: ["defrost", "front_defrost"],
      },
      wheel_heater_status: {
        domains: ["binary_sensor"],
        patterns: ["steering_wheel_heater", "heated_steering_wheel"],
      },
      rear_heater_status: {
        domains: ["binary_sensor"],
        patterns: ["back_window_heater", "rear_window_heater", "rear_defrost"],
      },
      ac_limit: {
        domains: ["number"],
        patterns: ["ac_charging_limit", "ac_limit", "charge_limit_ac"],
      },
      dc_limit: {
        domains: ["number"],
        patterns: ["dc_charging_limit", "dc_limit", "charge_limit_dc"],
      },
      ac_current: {
        domains: ["input_select", "select"],
        patterns: ["ac_charging_current", "ac_current"],
      },
      evse_current: {
        domains: ["number", "input_number", "select", "input_select"],
        shared: true,
        patterns: [
          "evse_charge_current_limit",
          "evse_current_limit",
          "evse_charging_current",
          "evse_current",
          "charger_current_limit",
          "charge_current_limit",
          "charging_current_limit",
          "charger_current",
        ],
      },
      charge_time: {
        domains: ["sensor"],
        patterns: [
          "estimated_charge_duration",
          "charge_time_remaining",
          "time_to_full",
        ],
      },
      charging_switch: {
        domains: ["switch"],
        patterns: ["ev_charging", "charging"],
      },
      location: {
        domains: ["device_tracker"],
        patterns: ["location", "position", "tracker", "gps"],
      },
      aux_battery: {
        domains: ["sensor"],
        patterns: [
          "car_battery_level",
          "12v_battery",
          "aux_battery",
          "starter_battery",
        ],
      },
      next_service: {
        domains: ["sensor"],
        patterns: ["next_service", "service_due", "service_distance"],
      },
      dtc_count: {
        domains: ["sensor"],
        patterns: ["dtc_count", "diagnostic_trouble_codes", "fault_count"],
      },
      washer_fluid: {
        domains: ["binary_sensor"],
        patterns: ["washer_fluid_warning", "washer_fluid"],
      },
      key_battery: {
        domains: ["binary_sensor"],
        patterns: ["smart_key_battery_warning", "key_battery_warning"],
      },
      force_refresh: {
        domains: ["button"],
        patterns: ["force_refresh", "force_update", "refresh"],
      },
      calibration_last: {
        domains: ["input_datetime", "sensor"],
        patterns: [
          "last_100_charge",
          "last_100_percent_charge",
          "last_full_charge",
          "last_calibration_charge",
          "battery_calibration_last",
        ],
      },
      calibration_active: {
        domains: ["input_boolean", "binary_sensor"],
        patterns: [
          "calibration_charge_active",
          "calibration_active",
          "battery_calibration_active",
        ],
      },
      calibration_snooze: {
        domains: ["input_boolean"],
        patterns: [
          "calibration_snoozed_tonight",
          "calibration_snoozed",
          "calibration_skip_tonight",
        ],
      },
      calibration_automation: {
        domains: ["automation"],
        patterns: [
          "monthly_100_battery_calibration",
          "battery_calibration",
          "calibration_charge",
          "monthly_calibration",
        ],
      },
      calibration_limit_script: {
        domains: ["script"],
        patterns: ["set_ac_charge_limit"],
      },
    };

    const discovered = {};

    for (const [key, def] of Object.entries(entityPatterns)) {
      const configKey = key === "battery" ? "entity" : `${key}_entity`;

      if (key.startsWith("calibration_") && cfg.fuel_type === "ice") {
        discovered[key] = null;
        continue;
      }

      if (key === "calibration_limit_script") {
        if (
          cfg.calibration_limit_script === "none" ||
          cfg.calibration_limit_script === "disabled"
        ) {
          discovered[key] = null;
          continue;
        }
        if (cfg.calibration_limit_script) {
          discovered[key] = cfg.calibration_limit_script;
          continue;
        }
      }

      if (key === "ac_current") {
        if (
          cfg.show_ac_current === false ||
          cfg.ac_current_entity === "none" ||
          cfg.ac_current_entity === "disabled"
        ) {
          discovered[key] = null;
          continue;
        }
      }

      if (key === "evse_current") {
        if (
          cfg.show_evse_current === false ||
          cfg.evse_current_entity === "none" ||
          cfg.evse_current_entity === "disabled"
        ) {
          discovered[key] = null;
          continue;
        }
        if (
          cfg.evse_current_entity ||
          cfg.evse_charge_current_entity ||
          cfg.evse_current
        ) {
          discovered[key] =
            cfg.evse_current_entity ||
            cfg.evse_charge_current_entity ||
            cfg.evse_current;
          continue;
        }
      }

      if (cfg[configKey] === "none" || cfg[configKey] === "disabled") {
        discovered[key] = null;
        continue;
      }
      if (cfg[configKey]) {
        discovered[key] = cfg[configKey];
        continue;
      }
      if (key === "battery" && cfg.battery_entity) {
        discovered[key] = cfg.battery_entity;
        continue;
      }
      if (
        key === "hvac_active" &&
        (cfg.hvac_status_entity || cfg.hvac_active_entity)
      ) {
        discovered[key] = cfg.hvac_status_entity || cfg.hvac_active_entity;
        continue;
      }

      const { domains, patterns, shared } = def;
      let found = null;

      for (const pattern of patterns) {
        for (const prefix of prefixes) {
          found = allStates.find((id) => {
            const [domain, objId] = id.split(".");
            if (domains && !domains.includes(domain)) return false;
            return (
              objId === `${prefix}_${pattern}` ||
              objId === `${prefix}_${prefix}_${pattern}` ||
              objId === `${prefix}_ev_${pattern}` ||
              objId === `${prefix}_kia_${pattern}` ||
              objId === `kia_${prefix}_${pattern}` ||
              objId.includes(`${prefix}_${pattern}`) ||
              (objId.includes(pattern) &&
                (objId.includes(prefix) || prefixes.size === 0))
            );
          });
          if (found) break;
        }
        if (found) break;

        if ((!isMulti && (key !== "evse_power" || prefixes.size === 0)) || shared) {
          found = allStates.find((id) => {
            const [domain, objId] = id.split(".");
            if (domains && !domains.includes(domain)) return false;
            if (key === "evse_power" && pattern === "power") {
              return (
                objId.includes("charger") &&
                (objId.endsWith("_power") || objId.includes("evse"))
              );
            }
            if (key === "evse_energy") {
              const isChargerLike =
                objId.includes("charger") ||
                objId.includes("evse") ||
                objId.includes("charging");
              if (!isChargerLike) return false;
            }
            if (key === "energy_rate" || key === "export_rate" || key === "gas_price") {
              const u = String(
                this.hass.states[id]?.attributes?.unit_of_measurement || ""
              ).toLowerCase();
              if (u.includes("therm") || u.includes("m³") || u.includes("ft³") || u.includes("ccf")) {
                return false;
              }
              if (key === "gas_price" && (objId.includes("natural_gas") || objId.includes("gas_rate"))) {
                return false;
              }
            }
            if (key === "solar_energy" || key === "home_energy") {
              if (
                objId.includes("forecast") ||
                objId.includes("remaining") ||
                objId.includes("daily") ||
                objId.includes("weekly") ||
                objId.includes("monthly") ||
                objId.includes("today") ||
                objId.includes("power")
              ) {
                return false;
              }
              const attrs = this.hass.states[id]?.attributes || {};
              const u = String(attrs.unit_of_measurement || "").toLowerCase();
              const sc = String(attrs.state_class || "").toLowerCase();
              const isEnergy =
                attrs.device_class === "energy" ||
                u === "wh" ||
                u === "kwh" ||
                u === "mwh";
              if (!isEnergy) return false;
              if (sc && sc !== "total" && sc !== "total_increasing") return false;
            }
            return objId === pattern || objId.endsWith(`_${pattern}`);
          });
          if (found) break;
        }
      }

      if (found) {
        discovered[key] = found;
      }
    }

    // If evse_energy wasn't explicitly set/found, derive sibling energy sensor from evse_power
    // (e.g., sensor.span_panel_kia_ev9_power -> sensor.span_panel_kia_ev9_net_energy / _consumed_energy)
    if (
      !discovered.evse_energy &&
      cfg.evse_energy_entity !== "none" &&
      cfg.evse_energy_entity !== "disabled" &&
      discovered.evse_power
    ) {
      const pwrId = discovered.evse_power;
      if (pwrId.startsWith("sensor.") && pwrId.endsWith("_power")) {
        const base = pwrId.slice(0, -6);
        const candidates = [
          `${base}_consumed_energy`,
          `${base}_net_energy`,
          `${base}_energy`,
          `${base}_total_energy`,
        ];
        const match = candidates.find((cid) => Boolean(this.hass.states[cid]));
        if (match) {
          discovered.evse_energy = match;
        }
      }
    }

    // Derive sibling SPAN EVSE breaker switch for outage load-shed awareness
    if (cfg.fuel_type !== "ice" && !discovered.evse_breaker) {
      if (cfg.evse_breaker_entity && this.hass.states[cfg.evse_breaker_entity]) {
        discovered.evse_breaker = cfg.evse_breaker_entity;
      } else if (discovered.evse_power && discovered.evse_power.startsWith("sensor.")) {
        const base = discovered.evse_power.slice(7).replace(/_(power|current)$/, "");
        const candidate = `switch.${base}_breaker`;
        if (this.hass.states[candidate]) {
          discovered.evse_breaker = candidate;
        }
      } else {
        const fallback = "switch.span_panel_kia_ev9_breaker";
        const vehHint = `${cfg.key || ""} ${cfg.title || ""}`.toLowerCase();
        if (this.hass.states[fallback] && vehHint.includes("ev9")) {
          discovered.evse_breaker = fallback;
        }
      }
    }

    return discovered;
  }

  // =========================================================================
  // TELEMETRY SNAPSHOT & FORMATTING
  // =========================================================================

  _getDeviceId(vehCfg = null) {
    const cfg = vehCfg || this.config || {};
    if (cfg.device_id) return cfg.device_id;
    const primary = cfg.entity || cfg.battery_entity;
    if (primary && this.hass?.entities?.[primary]?.device_id) {
      return this.hass.entities[primary].device_id;
    }
    return "";
  }

  _computeRelativeTime(timestamp) {
    if (!timestamp || timestamp === "unavailable" || timestamp === "unknown") {
      return "Never";
    }
    const now = new Date();
    const then = new Date(timestamp);
    if (isNaN(then.getTime())) return String(timestamp);
    const diffSec = Math.max(0, Math.floor((now - then) / 1000));
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return `${Math.floor(diffHr / 24)}d ago`;
  }

  _formatDurationMins(rawVal, unit = "") {
    const num = parseFloat(rawVal);
    if (isNaN(num) || num <= 0) return "--";
    const unitLow = String(unit || "").toLowerCase();
    const mins = unitLow.startsWith("h")
      ? Math.round(num * 60)
      : unitLow.startsWith("s")
      ? Math.round(num / 60)
      : Math.round(num);
    if (mins <= 0) return "--";
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }

  _readPowerKw(entityId) {
    const st = entityId ? this.hass?.states?.[entityId] : null;
    if (!st) return 0;
    const num = parseFloat(st.state);
    if (isNaN(num)) return 0;
    const unit = String(st.attributes?.unit_of_measurement || "").toLowerCase();
    if (unit === "w") return Math.max(0, num / 1000);
    return Math.max(0, num);
  }

  _getVehicleSnapshot(vehCfg, idx = 0) {
    const entities = this._discoverEntities(vehCfg);
    const states = this.hass?.states || {};
    const getSt = (id) => (id ? states[id] : null);
    const numVal = (id, fallback = null) => {
      const raw = getSt(id)?.state;
      const parsed = raw !== undefined ? parseFloat(raw) : NaN;
      return !isNaN(parsed) ? parsed : fallback;
    };

    const batteryRaw = numVal(entities.battery, 0);
    const batteryLevel = Math.max(0, Math.min(100, Math.round(batteryRaw)));
    const rangeObj = getSt(entities.range);
    const rangeParsed = rangeObj ? parseFloat(rangeObj.state) : NaN;
    const rangeVal = !isNaN(rangeParsed) ? Math.round(rangeParsed) : "--";
    const rangeUnit = rangeObj?.attributes?.unit_of_measurement || "mi";
    const defaultRangeMax = vehCfg.fuel_type === "ice" ? 400 : 325;
    const rangeMax = Number(vehCfg.range_max) || defaultRangeMax;

    const isCharging = entities.charging
      ? ["on", "charging", "true"].includes(
          String(getSt(entities.charging)?.state || "").toLowerCase()
        )
      : false;
    const isPlugged = entities.plug
      ? ["on", "plugged", "connected", "true"].includes(
          String(getSt(entities.plug)?.state || "").toLowerCase()
        )
      : false;
    const isLocked = entities.lock
      ? getSt(entities.lock)?.state === "locked"
      : true;
    const hasLock = Boolean(entities.lock && getSt(entities.lock));
    const isEngineOn = entities.engine
      ? ["on", "true", "running"].includes(
          String(getSt(entities.engine)?.state || "").toLowerCase()
        )
      : false;

    const hvacObj = getSt(entities.hvac_active);
    const isClimateOn = hvacObj
      ? !["off", "unavailable", "unknown", "false", "0"].includes(
          String(hvacObj.state || "").toLowerCase()
        )
      : false;

    const setTempFromSensor = numVal(entities.climate_temp, null);
    const setTempFromAttr =
      hvacObj?.attributes?.temperature !== undefined
        ? parseFloat(hvacObj.attributes.temperature)
        : NaN;
    const staging = this._ensureVehicleStaging(vehCfg);
    const climateTemp =
      setTempFromSensor !== null
        ? Math.round(setTempFromSensor)
        : !isNaN(setTempFromAttr)
        ? Math.round(setTempFromAttr)
        : Math.round(staging.temp || 72);

    const vehPowerKw = this._readPowerKw(entities.charging_power);
    const evsePowerKw = this._readPowerKw(entities.evse_power);
    const chargePowerKw = vehPowerKw > 0.05 ? vehPowerKw : evsePowerKw;

    const acLimit = numVal(entities.ac_limit, null);
    const dcLimit = numVal(entities.dc_limit, null);
    const auxBattery = numVal(entities.aux_battery, null);
    const odoVal = numVal(entities.odometer, null);
    const odoUnit = getSt(entities.odometer)?.attributes?.unit_of_measurement || "mi";
    const nextServiceVal = numVal(entities.next_service, null);
    const dtcCount = numVal(entities.dtc_count, null);
    const evseAmps = numVal(entities.evse_current, null);

    const tpmsWarn = entities.tire_pressure
      ? ["on", "warning", "problem", "true"].includes(
          String(getSt(entities.tire_pressure)?.state || "").toLowerCase()
        )
      : false;
    const washerWarn = entities.washer_fluid
      ? getSt(entities.washer_fluid)?.state === "on"
      : false;
    const keyBatWarn = entities.key_battery
      ? getSt(entities.key_battery)?.state === "on"
      : false;

    const lastUpdatedRaw = entities.last_updated
      ? getSt(entities.last_updated)?.state
      : getSt(entities.battery)?.last_updated;
    const relativeTime = this._computeRelativeTime(lastUpdatedRaw);

    const chargeTimeObj = getSt(entities.charge_time);
    const chargeEta = this._formatDurationMins(
      chargeTimeObj?.state,
      chargeTimeObj?.attributes?.unit_of_measurement
    );

    const locationObj = getSt(entities.location);
    let locationLabel = "";
    const rawLocationState =
      locationObj &&
      locationObj.state &&
      !["unavailable", "unknown"].includes(locationObj.state)
        ? String(locationObj.state).toLowerCase()
        : "";
    if (rawLocationState) {
      const rawLoc = String(locationObj.state);
      locationLabel =
        rawLocationState === "home"
          ? "Home"
          : rawLocationState === "not_home"
          ? "Away"
          : rawLoc.replace(/_/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
    }
    const latNum =
      locationObj?.attributes?.latitude !== undefined &&
      locationObj?.attributes?.latitude !== null
        ? Number(locationObj.attributes.latitude)
        : NaN;
    const lngNum =
      locationObj?.attributes?.longitude !== undefined &&
      locationObj?.attributes?.longitude !== null
        ? Number(locationObj.attributes.longitude)
        : NaN;
    const locationLat = Number.isFinite(latNum) ? latNum : null;
    const locationLng = Number.isFinite(lngNum) ? lngNum : null;
    const hasLocationCoords = locationLat !== null && locationLng !== null;
    const isAway = Boolean(rawLocationState && rawLocationState !== "home");
    const locationIcon =
      rawLocationState === "home"
        ? "mdi:home-map-marker"
        : isAway
        ? "mdi:map-marker-radius"
        : "mdi:map-marker-outline";
    const locationUpdatedRel = locationObj
      ? this._computeRelativeTime(locationObj.last_updated || locationObj.last_changed)
      : "";

    const closures = [
      { id: entities.door_fl, name: "Driver Door", short: "Driver", icon: "mdi:car-door" },
      { id: entities.door_fr, name: "Pass. Door", short: "Pass.", icon: "mdi:car-door" },
      { id: entities.door_rl, name: "Rear L Door", short: "Rear L", icon: "mdi:car-door" },
      { id: entities.door_rr, name: "Rear R Door", short: "Rear R", icon: "mdi:car-door" },
      { id: entities.hood, name: "Hood", short: "Hood", icon: "mdi:car-convertible" },
      { id: entities.trunk, name: "Trunk", short: "Trunk", icon: "mdi:car-back" },
      { id: entities.sunroof, name: "Sunroof", short: "Sunroof", icon: "mdi:car-convertible" },
    ]
      .filter((d) => d.id && getSt(d.id))
      .map((d) => ({
        ...d,
        isOpen: ["on", "open", "true"].includes(
          String(getSt(d.id)?.state || "").toLowerCase()
        ),
      }));

    const openClosures = closures.filter((c) => c.isOpen);
    const hasLowBattery = batteryLevel < 20;
    const hasDtcAlert = dtcCount !== null && dtcCount > 0;
    const hasAlert =
      (hasLock && !isLocked) ||
      openClosures.length > 0 ||
      tpmsWarn ||
      washerWarn ||
      keyBatWarn ||
      hasDtcAlert ||
      hasLowBattery;

    let stateTone = "idle";
    let statusLabel = isPlugged ? "Plugged In" : "Ready";
    if (isCharging) {
      stateTone = "charging";
      statusLabel =
        chargePowerKw > 0.05
          ? `Charging · ${chargePowerKw.toFixed(1)} kW`
          : "Charging";
    } else if (isEngineOn) {
      stateTone = "driving";
      statusLabel = "Engine On";
    } else if (isClimateOn) {
      stateTone = "climate";
      statusLabel = `Climate ${climateTemp}°F`;
    } else if (openClosures.length > 0) {
      stateTone = "alert";
      statusLabel =
        openClosures.length === 1
          ? `${openClosures[0].name} Open`
          : `${openClosures.length} Open`;
    } else if (hasLock && !isLocked) {
      stateTone = "alert";
      statusLabel = "Unlocked";
    } else if (tpmsWarn || hasDtcAlert || hasLowBattery) {
      stateTone = "alert";
      statusLabel = tpmsWarn
        ? "Tire Pressure Alert"
        : hasDtcAlert
        ? `${dtcCount} Fault Code${dtcCount === 1 ? "" : "s"}`
        : "Low Battery";
    }

    let calibration = null;
    if (vehCfg.fuel_type !== "ice") {
      const lastObj = getSt(entities.calibration_last);
      const activeObj = getSt(entities.calibration_active);
      const snoozeObj = getSt(entities.calibration_snooze);
      const autoObj = getSt(entities.calibration_automation);
      if (lastObj || activeObj || snoozeObj || autoObj) {
        let lastMs = null;
        if (lastObj) {
          const tsAttr = Number(lastObj.attributes?.timestamp);
          if (Number.isFinite(tsAttr) && tsAttr > 0) {
            lastMs = tsAttr * 1000;
          } else if (
            lastObj.state &&
            !["unavailable", "unknown", "none"].includes(
              String(lastObj.state).toLowerCase()
            )
          ) {
            const parsed = Date.parse(lastObj.state);
            if (!Number.isNaN(parsed)) lastMs = parsed;
          }
        }
        const daysSince =
          lastMs !== null
            ? Math.max(0, Math.floor((Date.now() - lastMs) / 86400000))
            : null;
        const daysAgoLabel =
          daysSince === null
            ? "Never"
            : daysSince === 0
            ? "Today"
            : daysSince === 1
            ? "Yesterday"
            : `${daysSince}d ago`;
        const lastDateLabel =
          lastMs !== null
            ? new Date(lastMs).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })
            : "";

        const isActive = Boolean(activeObj && activeObj.state === "on");
        const isSnoozed = Boolean(snoozeObj && snoozeObj.state === "on");
        const automationEnabled = autoObj ? autoObj.state === "on" : null;
        const earlyDays = Number(vehCfg.calibration_early_days) || 21;
        const dueDays = Number(vehCfg.calibration_due_days) || 30;
        const dailyLimit = Number(vehCfg.calibration_daily_limit) || 80;

        let calState = "ok";
        let pillLabel = "ON TRACK";
        let tone = "success";
        let summary =
          daysSince !== null
            ? `Last 100% ${daysAgoLabel}${lastDateLabel ? ` (${lastDateLabel})` : ""} · Next window in ${Math.max(1, earlyDays - daysSince)}d`
            : "Waiting for first 100% charge";

        if (isActive) {
          calState = "active";
          pillLabel = "CALIBRATING 100%";
          tone = "info";
          summary = `Charging & balancing to 100% · reverts to ${dailyLimit}% when done`;
        } else if (automationEnabled === false) {
          calState = "paused";
          pillLabel = "PAUSED";
          tone = "neutral";
          summary =
            daysSince !== null
              ? `Auto-calibration paused · Last 100% ${daysAgoLabel}${lastDateLabel ? ` (${lastDateLabel})` : ""}`
              : "Auto-calibration paused";
        } else if (isSnoozed) {
          calState = "snoozed";
          pillLabel = "SNOOZED TONIGHT";
          tone = "warning";
          summary =
            daysSince !== null
              ? `Skipped for tonight · Last 100% ${daysAgoLabel}${lastDateLabel ? ` (${lastDateLabel})` : ""}`
              : "Skipped for tonight";
        } else if (daysSince === null || daysSince >= dueDays) {
          calState = "due";
          pillLabel = "DUE NEXT PLUG-IN";
          tone = "warning";
          summary =
            daysSince !== null
              ? `Last 100% ${daysAgoLabel}${lastDateLabel ? ` (${lastDateLabel})` : ""} · Runs on next home plug-in`
              : "Due on next home plug-in";
        } else if (daysSince >= earlyDays) {
          calState = "ready";
          pillLabel = "READY IF ≤20%";
          tone = "info";
          summary = `Last 100% ${daysAgoLabel}${lastDateLabel ? ` (${lastDateLabel})` : ""} · Guaranteed in ${dueDays - daysSince}d`;
        }

        calibration = {
          state: calState,
          pillLabel,
          tone,
          summary,
          isActive,
          isSnoozed,
          automationEnabled,
          daysSince,
          daysAgoLabel,
          lastDateLabel,
          earlyDays,
          dueDays,
          dailyLimit,
        };
      }
    }

    return {
      idx,
      vehCfg,
      entities,
      batteryLevel,
      rangeVal,
      rangeUnit,
      rangeMax,
      isCharging,
      isPlugged,
      isLocked,
      hasLock,
      isEngineOn,
      isClimateOn,
      climateTemp,
      chargePowerKw,
      acLimit,
      dcLimit,
      auxBattery,
      odoVal,
      odoUnit,
      nextServiceVal,
      dtcCount,
      evseAmps,
      tpmsWarn,
      washerWarn,
      keyBatWarn,
      relativeTime,
      chargeEta,
      locationLabel,
      rawLocationState,
      locationLat,
      locationLng,
      hasLocationCoords,
      isAway,
      locationIcon,
      locationUpdatedRel,
      closures,
      openClosures,
      hasLowBattery,
      hasDtcAlert,
      hasAlert,
      stateTone,
      statusLabel,
      calibration,
    };
  }

  _getBatteryColor(pct) {
    if (pct < 20) return "var(--m3-danger)";
    if (pct < 40) return "var(--m3-warn)";
    return "var(--m3-good)";
  }

  _getThemeTextColor() {
    const defaultColor = [255, 255, 255];
    try {
      const style = getComputedStyle(this);
      const color = style.getPropertyValue("--primary-text-color").trim();
      if (!color) return defaultColor;
      if (color.startsWith("#")) {
        let hex = color.slice(1);
        if (hex.length === 3) {
          hex = hex
            .split("")
            .map((c) => c + c)
            .join("");
        }
        return [
          parseInt(hex.substring(0, 2), 16),
          parseInt(hex.substring(2, 4), 16),
          parseInt(hex.substring(4, 6), 16),
        ];
      }
      if (color.startsWith("rgb")) {
        const parts = color.match(/\d+/g);
        if (parts && parts.length >= 3) {
          return [parseInt(parts[0]), parseInt(parts[1]), parseInt(parts[2])];
        }
      }
    } catch (e) {}
    return defaultColor;
  }

  _getTempColor(temp) {
    const t = Math.max(62, Math.min(82, temp));
    const mid = 72;
    const interp = (c1, c2, ratio) => {
      const r = Math.round(c1[0] + (c2[0] - c1[0]) * ratio);
      const g = Math.round(c1[1] + (c2[1] - c1[1]) * ratio);
      const b = Math.round(c1[2] + (c2[2] - c1[2]) * ratio);
      return `rgb(${r}, ${g}, ${b})`;
    };
    const colBlue = [49, 130, 206];
    const colNeutral = this._getThemeTextColor();
    const colOrange = [249, 115, 22];
    if (t <= mid) {
      return interp(colBlue, colNeutral, (t - 62) / (mid - 62));
    }
    return interp(colNeutral, colOrange, (t - mid) / (82 - mid));
  }

  // =========================================================================
  // 24H BATTERY SPARKLINE HISTORY
  // =========================================================================

  _maybeFetchAllSparklines() {
    if (!this.hass || !this.config || this.config.show_sparkline !== true) return;
    const vehicles = this._getVehicles();
    for (const veh of vehicles) {
      const entities = this._discoverEntities(veh);
      if (entities.battery) {
        this._fetchSparklineHistory(veh.key, entities.battery);
      }
    }
  }

  async _fetchSparklineHistory(vehKey, entityId) {
    if (!this.hass || !entityId) return;
    const cached = this._historyCache?.[vehKey];
    if (cached && cached.entityId === entityId && Date.now() - cached.fetchedAt < 300000) {
      return;
    }
    if (this._historyInFlight.has(vehKey)) return;
    this._historyInFlight.add(vehKey);

    try {
      const hours = Math.max(1, Math.min(72, Number(this.config?.sparkline_hours) || 24));
      const now = new Date();
      const startIso = new Date(now.getTime() - hours * 3600 * 1000).toISOString();
      const endIso = now.toISOString();
      let rawStates = [];

      if (typeof this.hass.callWS === "function") {
        try {
          const wsRes = await this.hass.callWS({
            type: "history/history_during_period",
            start_time: startIso,
            end_time: endIso,
            entity_ids: [entityId],
            minimal_response: true,
            no_attributes: true,
          });
          if (wsRes && Array.isArray(wsRes[entityId])) {
            rawStates = wsRes[entityId];
          }
        } catch (e) {}
      }

      if (rawStates.length === 0 && typeof this.hass.callApi === "function") {
        const apiRes = await this.hass.callApi(
          "GET",
          `history/period/${startIso}?filter_entity_id=${entityId}&end_time=${endIso}&minimal_response`
        );
        if (Array.isArray(apiRes) && Array.isArray(apiRes[0])) {
          rawStates = apiRes[0];
        }
      }

      const points = rawStates
        .map((s) => parseFloat(s.s !== undefined ? s.s : s.state))
        .filter((n) => !isNaN(n));

      if (points.length === 1) {
        points.push(points[0]);
      }

      const sampled = [];
      if (points.length > 24) {
        const step = (points.length - 1) / 23;
        for (let i = 0; i < 24; i++) {
          sampled.push(points[Math.round(i * step)]);
        }
      } else {
        sampled.push(...points);
      }

      if (this.isConnected) {
        this._historyCache = {
          ...(this._historyCache || {}),
          [vehKey]: { entityId, points: sampled, fetchedAt: Date.now() },
        };
      }
    } catch (e) {
      // Ignore sparkline history errors gracefully
    } finally {
      this._historyInFlight.delete(vehKey);
    }
  }

  _renderSparklineSvg(vehKey, strokeColor) {
    if (this.config?.show_sparkline !== true) return "";
    const points = this._historyCache?.[vehKey]?.points;
    if (!Array.isArray(points) || points.length < 2) return "";

    const w = 320;
    const h = 64;
    const min = Math.max(0, Math.min(...points) - 5);
    const max = Math.min(100, Math.max(...points) + 5);
    const span = Math.max(8, max - min);
    const coords = points.map((val, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - ((val - min) / span) * (h - 14) - 6;
      return [x.toFixed(1), y.toFixed(1)];
    });
    const linePts = coords.map(([x, y]) => `${x},${y}`).join(" ");
    const areaPath =
      `M 0 ${h} ` +
      coords.map(([x, y]) => `L ${x} ${y}`).join(" ") +
      ` L ${w} ${h} Z`;
    const gradId = `pvcSpark_${String(vehKey).replace(/[^a-zA-Z0-9_-]/g, "_")}`;

    return html`
      <div class="summary-sparkline-layer">
        ${svg`
          <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="summary-sparkline-svg">
            <defs>
              <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.45"></stop>
                <stop offset="100%" stop-color="${strokeColor}" stop-opacity="0"></stop>
              </linearGradient>
            </defs>
            <path d="${areaPath}" fill="url(#${gradId})"></path>
            <polyline points="${linePts}" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></polyline>
          </svg>
        `}
      </div>
    `;
  }

  // =========================================================================
  // VEHICLE LONG-TERM STATISTICS ENGINE (CALENDAR PERIODS)
  // =========================================================================

  _getCurrencySymbol() {
    const cur = String(this.hass?.config?.currency || "USD").toUpperCase();
    const map = { USD: "$", CAD: "$", AUD: "$", NZD: "$", EUR: "€", GBP: "£", JPY: "¥", CHF: "CHF " };
    return map[cur] || `${cur} `;
  }

  _formatCurrency(amount, decimals = 2) {
    if (amount === null || amount === undefined || isNaN(amount)) return "--";
    const sym = this._getCurrencySymbol();
    const absVal = Math.abs(amount);
    const formatted = absVal.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return amount < 0 ? `-${sym}${formatted}` : `${sym}${formatted}`;
  }

  _formatEnergyAmount(kwh) {
    if (kwh === null || kwh === undefined || isNaN(kwh)) return { text: "--", value: "--", unit: "kWh" };
    if (Math.abs(kwh) >= 1000) {
      const mwh = kwh / 1000;
      const val = mwh.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      return { text: `${val} MWh`, value: val, unit: "MWh" };
    }
    const decimals = Math.abs(kwh) >= 100 ? 0 : 1;
    const val = kwh.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    return { text: `${val} kWh`, value: val, unit: "kWh" };
  }

  _getEnergyScaleToKwh(entityId) {
    const rawUnit = String(this.hass?.states?.[entityId]?.attributes?.unit_of_measurement || "kWh")
      .trim()
      .toLowerCase();
    if (rawUnit === "wh") return 0.001;
    if (rawUnit === "mwh") return 1000;
    if (rawUnit === "gwh") return 1000000;
    return 1;
  }

  _resolveEnergyRate(vehCfg, entities) {
    const rateId = entities?.energy_rate;
    if (rateId && this.hass?.states?.[rateId]) {
      const val = parseFloat(this.hass.states[rateId].state);
      if (!isNaN(val) && val > 0) {
        return {
          rate: val,
          source: "entity",
          entityId: rateId,
          label: this.hass.states[rateId].attributes?.friendly_name || rateId,
        };
      }
    }
    const cfgRate = parseFloat(vehCfg?.energy_rate ?? this.config?.energy_rate);
    if (!isNaN(cfgRate) && cfgRate > 0) {
      return { rate: cfgRate, source: "config", entityId: null, label: "Configured rate" };
    }
    return { rate: null, source: null, entityId: null, label: null };
  }

  _resolveExportRate(vehCfg, entities, importRate = null) {
    const expId = entities?.export_rate;
    if (expId && this.hass?.states?.[expId]) {
      const val = parseFloat(this.hass.states[expId].state);
      if (!isNaN(val) && val >= 0) {
        return {
          rate: val,
          source: "entity",
          entityId: expId,
          label: this.hass.states[expId].attributes?.friendly_name || expId,
        };
      }
    }
    const rawCfg = vehCfg?.export_rate ?? this.config?.export_rate;
    if (rawCfg !== undefined && rawCfg !== "" && rawCfg !== null) {
      const cfgVal = parseFloat(rawCfg);
      if (!isNaN(cfgVal) && cfgVal >= 0) {
        return { rate: cfgVal, source: "config", entityId: null, label: "Configured export rate" };
      }
    }
    if (importRate !== null && !isNaN(importRate) && importRate > 0) {
      return { rate: importRate, source: "import_fallback", entityId: null, label: "Import rate (1:1)" };
    }
    return { rate: null, source: null, entityId: null, label: null };
  }

  _resolveGasComparison(vehCfg, entities) {
    const showGas = (vehCfg?.show_gas_savings ?? this.config?.show_gas_savings) !== false;
    const rawMpg = vehCfg?.comparison_mpg ?? this.config?.comparison_mpg;
    const mpgVal = parseFloat(rawMpg);
    const comparisonMpg = !isNaN(mpgVal) && mpgVal > 0 ? mpgVal : 25;

    if (!showGas) {
      return { enabled: false, price: null, source: null, entityId: null, comparisonMpg };
    }

    const gasId = entities?.gas_price;
    if (gasId && this.hass?.states?.[gasId]) {
      const val = parseFloat(this.hass.states[gasId].state);
      if (!isNaN(val) && val > 0) {
        return {
          enabled: true,
          price: val,
          source: "entity",
          entityId: gasId,
          label: this.hass.states[gasId].attributes?.friendly_name || gasId,
          comparisonMpg,
        };
      }
    }

    const rawCfgPrice = vehCfg?.gas_price ?? this.config?.gas_price;
    if (rawCfgPrice !== undefined && rawCfgPrice !== "" && rawCfgPrice !== null) {
      const cfgPrice = parseFloat(rawCfgPrice);
      if (!isNaN(cfgPrice) && cfgPrice <= 0) {
        return { enabled: false, price: null, source: null, entityId: null, comparisonMpg };
      }
      if (!isNaN(cfgPrice) && cfgPrice > 0) {
        return {
          enabled: true,
          price: cfgPrice,
          source: "config",
          entityId: null,
          label: "Manual price",
          comparisonMpg,
        };
      }
    }

    return {
      enabled: true,
      price: 3.5,
      source: "default",
      entityId: null,
      label: "Default est.",
      comparisonMpg,
    };
  }

  _dateBucketKey(dateObj, granularity) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    if (granularity === "month") return `${y}-${m}`;
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  _getCalendarPeriodBounds(period = "month") {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const shortMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const fullMonths = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December",
    ];
    const shortDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    if (period === "week") {
      const dow = todayStart.getDay(); // Sunday = 0
      const currentStart = new Date(todayStart);
      currentStart.setDate(todayStart.getDate() - dow);
      const currentEnd = new Date(currentStart);
      currentEnd.setDate(currentStart.getDate() + 7);
      const prevStart = new Date(currentStart);
      prevStart.setDate(currentStart.getDate() - 7);
      const fetchStart = new Date(prevStart);
      fetchStart.setDate(prevStart.getDate() - 2);

      const buckets = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(currentStart);
        d.setDate(currentStart.getDate() + i);
        buckets.push({
          key: this._dateBucketKey(d, "day"),
          shortLabel: shortDays[i],
          label: `${shortDays[i]}, ${shortMonths[d.getMonth()]} ${d.getDate()}`,
          isCurrent: d.getTime() === todayStart.getTime(),
          isFuture: d.getTime() > todayStart.getTime(),
        });
      }
      const lastDay = new Date(currentStart);
      lastDay.setDate(currentStart.getDate() + 6);
      const rangeLabel = `${shortMonths[currentStart.getMonth()]} ${currentStart.getDate()} – ${shortMonths[lastDay.getMonth()]} ${lastDay.getDate()}`;
      return {
        period: "week",
        granularity: "day",
        periodLabel: "This Week",
        prevLabel: "Last Week",
        dateRangeLabel: rangeLabel,
        currentStart,
        currentEnd,
        prevStart,
        prevEnd: currentStart,
        fetchStart,
        now,
        elapsedDays: dow + 1,
        totalDaysInPeriod: 7,
        buckets,
      };
    }

    if (period === "year") {
      const yr = now.getFullYear();
      const currentStart = new Date(yr, 0, 1, 0, 0, 0, 0);
      const currentEnd = new Date(yr + 1, 0, 1, 0, 0, 0, 0);
      const prevStart = new Date(yr - 1, 0, 1, 0, 0, 0, 0);
      const fetchStart = new Date(yr - 2, 11, 1, 0, 0, 0, 0);
      const currentMonthIdx = now.getMonth();

      const buckets = [];
      for (let m = 0; m < 12; m++) {
        const d = new Date(yr, m, 1, 0, 0, 0, 0);
        buckets.push({
          key: this._dateBucketKey(d, "month"),
          shortLabel: shortMonths[m],
          label: `${fullMonths[m]} ${yr}`,
          isCurrent: m === currentMonthIdx,
          isFuture: m > currentMonthIdx,
        });
      }
      const isLeap = (yr % 4 === 0 && yr % 100 !== 0) || yr % 400 === 0;
      const elapsedDays = Math.max(1, Math.floor((todayStart - currentStart) / 86400000) + 1);
      return {
        period: "year",
        granularity: "month",
        periodLabel: "This Year",
        prevLabel: String(yr - 1),
        dateRangeLabel: `${yr} YTD`,
        currentStart,
        currentEnd,
        prevStart,
        prevEnd: currentStart,
        fetchStart,
        now,
        elapsedDays,
        totalDaysInPeriod: isLeap ? 366 : 365,
        buckets,
      };
    }

    // Default: "month" (This Month)
    const yr = now.getFullYear();
    const mo = now.getMonth();
    const currentStart = new Date(yr, mo, 1, 0, 0, 0, 0);
    const currentEnd = new Date(yr, mo + 1, 1, 0, 0, 0, 0);
    const prevStart = new Date(yr, mo - 1, 1, 0, 0, 0, 0);
    const fetchStart = new Date(prevStart);
    fetchStart.setDate(prevStart.getDate() - 2);
    const daysInMonth = new Date(yr, mo + 1, 0).getDate();

    const buckets = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(yr, mo, day, 0, 0, 0, 0);
      buckets.push({
        key: this._dateBucketKey(d, "day"),
        shortLabel: String(day),
        label: `${shortMonths[mo]} ${day}`,
        isCurrent: d.getTime() === todayStart.getTime(),
        isFuture: d.getTime() > todayStart.getTime(),
      });
    }
    return {
      period: "month",
      granularity: "day",
      periodLabel: "This Month",
      prevLabel: shortMonths[(mo + 11) % 12],
      dateRangeLabel: `${fullMonths[mo]} ${yr}`,
      currentStart,
      currentEnd,
      prevStart,
      prevEnd: currentStart,
      fetchStart,
      now,
      elapsedDays: Math.max(1, now.getDate()),
      totalDaysInPeriod: daysInMonth,
      buckets,
    };
  }

  _computePeriodDeltas(rows, bounds, opts = {}) {
    const {
      mode = "odometer",
      scale = 1,
      liveState = null,
      maxPlausibleBucket = 1500,
    } = opts;
    const sorted = Array.isArray(rows)
      ? [...rows]
          .filter((r) => r && r.start !== undefined && r.start !== null)
          .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
      : [];

    const byKey = new Map();
    let prevState = null;
    let lastRecordedState = null;
    let prevTotal = 0;
    let prevCount = 0;

    for (const row of sorted) {
      const startDate = new Date(row.start);
      if (isNaN(startDate.getTime())) continue;
      const key = this._dateBucketKey(startDate, bounds.granularity);
      const rawState = typeof row.state === "number" && !isNaN(row.state) ? row.state * scale : null;
      const rawChange = typeof row.change === "number" && !isNaN(row.change) ? row.change * scale : null;

      let delta = 0;
      if (mode === "odometer") {
        if (rawState !== null && rawState > 0) {
          if (prevState !== null && rawState >= prevState) {
            const diff = rawState - prevState;
            delta = diff <= maxPlausibleBucket ? diff : 0;
          } else if (prevState === null && rawChange !== null && rawChange > 0 && rawChange <= maxPlausibleBucket) {
            delta = rawChange;
          }
          if (prevState === null || rawState >= prevState) {
            prevState = rawState;
            lastRecordedState = rawState;
          }
        } else if (rawChange !== null && rawChange > 0 && rawChange <= maxPlausibleBucket) {
          delta = rawChange;
        }
      } else {
        // Energy counter: protect against both true meter resets and total_increasing false spikes
        if (rawState !== null && rawState >= 0) {
          if (prevState !== null && rawState >= prevState) {
            const stateDelta = rawState - prevState;
            const looksLikeMidMonthReset =
              bounds.granularity === "month" &&
              stateDelta < 60 &&
              rawChange !== null &&
              rawChange > 120 &&
              rawChange <= 1500 &&
              Math.abs(rawChange - stateDelta - prevState) > prevState * 0.25;
            if (looksLikeMidMonthReset) {
              delta = rawChange;
            } else if (stateDelta <= maxPlausibleBucket) {
              delta = stateDelta;
            } else if (rawChange !== null && rawChange >= 0 && rawChange <= maxPlausibleBucket) {
              delta = rawChange;
            }
          } else if (prevState !== null && rawState < prevState) {
            // Meter reset: use rawChange if plausible, else fall back to rawState
            if (rawChange !== null && rawChange >= 0 && rawChange <= maxPlausibleBucket) {
              delta = rawChange;
            } else if (rawState <= maxPlausibleBucket) {
              delta = rawState;
            }
          } else if (prevState === null) {
            if (rawChange !== null && rawChange >= 0 && rawChange <= maxPlausibleBucket) {
              delta = rawChange;
            }
          }
          if (rawState > 0) {
            prevState = rawState;
            lastRecordedState = rawState;
          }
        } else if (rawChange !== null && rawChange >= 0 && rawChange <= maxPlausibleBucket) {
          delta = rawChange;
        }
      }

      const t = startDate.getTime();
      if (t >= bounds.currentStart.getTime() && t < bounds.currentEnd.getTime()) {
        byKey.set(key, (byKey.get(key) || 0) + delta);
      } else if (t >= bounds.prevStart.getTime() && t < bounds.prevEnd.getTime()) {
        prevTotal += delta;
        prevCount += 1;
      }
    }

    // Top up current bucket with any live progress since the last closed recorder bucket
    if (liveState !== null && !isNaN(liveState) && lastRecordedState !== null) {
      const scaledLive = liveState * scale;
      if (scaledLive > lastRecordedState) {
        const liveDiff = scaledLive - lastRecordedState;
        const maxLiveTopUp = mode === "odometer" ? 500 : 150;
        if (liveDiff > 0 && liveDiff <= maxLiveTopUp) {
          const curBucket = bounds.buckets.find((b) => b.isCurrent);
          if (curBucket) {
            byKey.set(curBucket.key, (byKey.get(curBucket.key) || 0) + liveDiff);
          }
        }
      }
    }

    let currentTotal = 0;
    const bucketValues = bounds.buckets.map((b) => {
      const v = b.isFuture ? 0 : Math.max(0, byKey.get(b.key) || 0);
      currentTotal += v;
      return { ...b, value: v };
    });

    return {
      total: currentTotal,
      prevTotal: prevCount > 0 ? prevTotal : null,
      buckets: bucketValues,
      hasData: sorted.length > 0,
    };
  }

  async _fetchVehicleStats(vehCfg, entities, period = "month", opts = {}) {
    if (!this.hass || typeof this.hass.callWS !== "function" || !vehCfg) return null;
    const cacheKey = `${vehCfg.key}::${period}`;
    const cached = this._statsCache?.[cacheKey];
    const maxAge = opts.silent ? 600000 : 180000;
    if (!opts.force && cached && Date.now() - cached.fetchedAt < maxAge) {
      return cached;
    }
    if (this._statsInFlight.has(cacheKey)) return cached || null;
    this._statsInFlight.add(cacheKey);

    try {
      const bounds = this._getCalendarPeriodBounds(period);
      const solarEnabled =
        (vehCfg?.enable_solar_offset ?? this.config?.enable_solar_offset) !== false;
      const canQuerySolar = Boolean(
        !opts.silent &&
          solarEnabled &&
          entities.evse_energy &&
          entities.solar_energy &&
          entities.home_energy
      );
      const statIds = [
        entities.odometer,
        entities.evse_energy,
        entities.battery,
        entities.range,
        entities.aux_battery,
        ...(canQuerySolar ? [entities.solar_energy, entities.home_energy] : []),
      ].filter(Boolean);

      let statsRes = {};
      if (statIds.length > 0) {
        statsRes = await this.hass.callWS({
          type: "recorder/statistics_during_period",
          start_time: bounds.fetchStart.toISOString(),
          end_time: bounds.now.toISOString(),
          statistic_ids: statIds,
          period: bounds.granularity,
          types: ["state", "change", "mean", "min", "max"],
        });
      }

      const odoUnit = this.hass.states?.[entities.odometer]?.attributes?.unit_of_measurement ||
        this.hass.states?.[entities.range]?.attributes?.unit_of_measurement ||
        "mi";
      const isKm = String(odoUnit).toLowerCase() === "km";
      const liveOdo = entities.odometer ? parseFloat(this.hass.states?.[entities.odometer]?.state) : NaN;
      const liveEnergy = entities.evse_energy ? parseFloat(this.hass.states?.[entities.evse_energy]?.state) : NaN;
      const energyScale = entities.evse_energy ? this._getEnergyScaleToKwh(entities.evse_energy) : 1;

      // Distance stats
      const odoRows = entities.odometer ? statsRes?.[entities.odometer] || [] : [];
      const distCalc = this._computePeriodDeltas(odoRows, bounds, {
        mode: "odometer",
        scale: 1,
        liveState: !isNaN(liveOdo) ? liveOdo : null,
        maxPlausibleBucket: bounds.granularity === "month" ? 20000 : 1500,
      });

      const distTotal = distCalc.total;
      const distPrev = distCalc.prevTotal;
      const dailyAvg = bounds.elapsedDays > 0 ? distTotal / bounds.elapsedDays : 0;
      const projectedAnnual = dailyAvg * 365;
      const distPctChange =
        distPrev !== null && distPrev > 1
          ? Math.round(((distTotal - distPrev) / distPrev) * 100)
          : null;
      const distPeak = distCalc.buckets.reduce(
        (best, b) => (!b.isFuture && b.value > (best?.value || 0) ? b : best),
        null
      );

      // Energy stats (converted to kWh)
      const energyRows = entities.evse_energy ? statsRes?.[entities.evse_energy] || [] : [];
      const energyCalc = this._computePeriodDeltas(energyRows, bounds, {
        mode: "energy",
        scale: energyScale,
        liveState: !isNaN(liveEnergy) ? liveEnergy : null,
        maxPlausibleBucket: bounds.granularity === "month" ? 3000 : 280,
      });

      const rateInfo = this._resolveEnergyRate(vehCfg, entities);
      const exportInfo = this._resolveExportRate(vehCfg, entities, rateInfo.rate);
      const gasInfo = this._resolveGasComparison(vehCfg, entities);
      const totalKwh = energyCalc.total;
      const prevTotalKwh = energyCalc.prevTotal;
      const energyPctChange =
        prevTotalKwh !== null && prevTotalKwh > 1
          ? Math.round(((totalKwh - prevTotalKwh) / prevTotalKwh) * 100)
          : null;
      const chargeBuckets = energyCalc.buckets.filter((b) => !b.isFuture && b.value >= 1);
      const chargeDays = bounds.granularity === "day" ? chargeBuckets.length : null;
      const avgPerChargeDay = chargeDays && chargeDays > 0 ? totalKwh / chargeDays : null;
      const elapsedMonths = bounds.granularity === "month" ? bounds.now.getMonth() + 1 : null;
      const avgMonthlyKwh = elapsedMonths && elapsedMonths > 0 ? totalKwh / elapsedMonths : null;
      const energyPeak = energyCalc.buckets.reduce(
        (best, b) => (!b.isFuture && b.value > (best?.value || 0) ? b : best),
        null
      );

      // Period-actual excess solar export credit calculation (over selected calendar window)
      let solarStats = {
        enabled: solarEnabled,
        active: false,
        solarKwh: null,
        homeKwh: null,
        nonEvHomeKwh: null,
        excessSolarKwh: 0,
        offsetKwh: 0,
        solarCredit: 0,
        exportRate: exportInfo.rate,
        exportSource: exportInfo.source,
        exportLabel: exportInfo.label,
        spreadPerKwh:
          rateInfo.rate !== null && exportInfo.rate !== null
            ? Math.max(0, rateInfo.rate - exportInfo.rate)
            : null,
        solarEntityId: entities.solar_energy || null,
        homeEntityId: entities.home_energy || null,
      };
      let solarCalc = null;
      let homeCalc = null;
      if (canQuerySolar) {
        const solarRows = statsRes?.[entities.solar_energy] || [];
        const homeRows = statsRes?.[entities.home_energy] || [];
        const liveSolar = parseFloat(this.hass.states?.[entities.solar_energy]?.state);
        const liveHome = parseFloat(this.hass.states?.[entities.home_energy]?.state);
        solarCalc = this._computePeriodDeltas(solarRows, bounds, {
          mode: "energy",
          scale: this._getEnergyScaleToKwh(entities.solar_energy),
          liveState: !isNaN(liveSolar) ? liveSolar : null,
          maxPlausibleBucket: bounds.granularity === "month" ? 8000 : 400,
        });
        homeCalc = this._computePeriodDeltas(homeRows, bounds, {
          mode: "energy",
          scale: this._getEnergyScaleToKwh(entities.home_energy),
          liveState: !isNaN(liveHome) ? liveHome : null,
          maxPlausibleBucket: bounds.granularity === "month" ? 12000 : 600,
        });
        if (solarCalc.hasData && homeCalc.hasData) {
          const solarKwh = solarCalc.total;
          const homeKwh = homeCalc.total;
          const nonEvHomeKwh = Math.max(0, homeKwh - totalKwh);
          const excessSolarKwh = Math.max(0, solarKwh - nonEvHomeKwh);
          const offsetKwh = Math.min(totalKwh, excessSolarKwh);
          const solarCredit =
            exportInfo.rate !== null && offsetKwh > 0 ? offsetKwh * exportInfo.rate : 0;
          solarStats = {
            ...solarStats,
            active: true,
            solarKwh,
            homeKwh,
            nonEvHomeKwh,
            excessSolarKwh,
            offsetKwh,
            solarCredit,
          };
        }
      }

      const energyBucketsWithCost = energyCalc.buckets.map((b, i) => {
        const gross = rateInfo.rate !== null ? b.value * rateInfo.rate : null;
        let bucketCredit = 0;
        let bucketOffsetKwh = 0;
        if (solarStats.active && solarCalc && homeCalc && !b.isFuture) {
          const bSolar = solarCalc.buckets[i]?.value || 0;
          const bHome = homeCalc.buckets[i]?.value || 0;
          const bNonEv = Math.max(0, bHome - b.value);
          const bExcess = Math.max(0, bSolar - bNonEv);
          bucketOffsetKwh = Math.min(b.value, bExcess);
          bucketCredit = exportInfo.rate !== null ? bucketOffsetKwh * exportInfo.rate : 0;
        }
        const net = gross !== null ? Math.max(0, gross - bucketCredit) : null;
        return {
          ...b,
          kwh: b.value,
          grossCost: gross,
          solarCredit: bucketCredit,
          solarOffsetKwh: bucketOffsetKwh,
          cost: net,
        };
      });

      // Cost & Equivalent Gas Savings (net of period-actual excess solar export credits)
      const grossCost = rateInfo.rate !== null ? totalKwh * rateInfo.rate : null;
      const totalCost =
        grossCost !== null ? Math.max(0, grossCost - (solarStats.active ? solarStats.solarCredit : 0)) : null;
      const effectiveRate =
        totalCost !== null && totalKwh > 0.5 ? totalCost / totalKwh : rateInfo.rate;
      const prevTotalCost =
        rateInfo.rate !== null && prevTotalKwh !== null ? prevTotalKwh * rateInfo.rate : null;
      const distMiles = isKm ? distTotal * 0.621371 : distTotal;
      const gallonsEquiv =
        gasInfo.enabled && gasInfo.comparisonMpg > 0 && distMiles > 0
          ? distMiles / gasInfo.comparisonMpg
          : null;
      const gasCost =
        gallonsEquiv !== null && gasInfo.price !== null ? gallonsEquiv * gasInfo.price : null;
      const gasSavings =
        gasCost !== null && totalCost !== null ? gasCost - totalCost : null;
      const costPerDist =
        totalCost !== null && distTotal > 5 ? totalCost / distTotal : null;
      const grossCostPerDist =
        grossCost !== null && distTotal > 5 ? grossCost / distTotal : null;
      const gasCostPerDist =
        gasCost !== null && distTotal > 5 ? gasCost / distTotal : null;

      // Efficiency
      const distPerKwh = distTotal > 5 && totalKwh > 1 ? distTotal / totalKwh : null;
      const whPerDist = distPerKwh !== null ? 1000 / distPerKwh : null;
      const prevDistPerKwh =
        distPrev !== null && distPrev > 5 && prevTotalKwh !== null && prevTotalKwh > 1
          ? distPrev / prevTotalKwh
          : null;

      // Battery SoC, 12V Aux & Effective Full-Charge Range Trend
      const filterCurrent = (rows) =>
        (Array.isArray(rows) ? rows : []).filter((r) => {
          const t = new Date(r.start).getTime();
          return !isNaN(t) && t >= bounds.currentStart.getTime() && t < bounds.currentEnd.getTime();
        });

      const batRows = filterCurrent(entities.battery ? statsRes?.[entities.battery] : []);
      const rangeRows = filterCurrent(entities.range ? statsRes?.[entities.range] : []);
      const auxRows = filterCurrent(entities.aux_battery ? statsRes?.[entities.aux_battery] : []);

      const calcMeanMinMax = (rows, minFloor = -Infinity) => {
        const means = [];
        let minV = Infinity;
        let maxV = -Infinity;
        for (const r of rows) {
          if (typeof r.mean === "number" && !isNaN(r.mean) && r.mean > minFloor) means.push(r.mean);
          if (typeof r.min === "number" && !isNaN(r.min) && r.min > minFloor) minV = Math.min(minV, r.min);
          if (typeof r.max === "number" && !isNaN(r.max) && r.max > minFloor) maxV = Math.max(maxV, r.max);
        }
        return {
          mean: means.length > 0 ? means.reduce((s, x) => s + x, 0) / means.length : null,
          min: minV !== Infinity ? minV : null,
          max: maxV !== -Infinity ? maxV : null,
        };
      };

      const socStats = calcMeanMinMax(batRows, 0);
      const auxStats = calcMeanMinMax(auxRows, 0);

      const batByKey = new Map();
      for (const r of batRows) {
        batByKey.set(this._dateBucketKey(new Date(r.start), bounds.granularity), r);
      }
      const rangeByKey = new Map();
      for (const r of rangeRows) {
        rangeByKey.set(this._dateBucketKey(new Date(r.start), bounds.granularity), r);
      }

      const rangeTrend = [];
      let estMin = Infinity;
      let estMax = -Infinity;
      let estSum = 0;
      let estCount = 0;
      for (const b of bounds.buckets) {
        if (b.isFuture) continue;
        const br = batByKey.get(b.key);
        const rr = rangeByKey.get(b.key);
        const avgSoc = typeof br?.mean === "number" ? br.mean : null;
        const avgRange = typeof rr?.mean === "number" ? rr.mean : null;
        let estFullRange = null;
        if (avgSoc !== null && avgSoc >= 15 && avgRange !== null && avgRange > 10) {
          estFullRange = avgRange / (avgSoc / 100);
          if (estFullRange > 60 && estFullRange < 900) {
            estMin = Math.min(estMin, estFullRange);
            estMax = Math.max(estMax, estFullRange);
            estSum += estFullRange;
            estCount += 1;
          } else {
            estFullRange = null;
          }
        }
        rangeTrend.push({
          ...b,
          avgSoc,
          avgRange,
          estFullRange,
        });
      }

      // Live current est 100% range
      const liveBat = entities.battery ? parseFloat(this.hass.states?.[entities.battery]?.state) : NaN;
      const liveRange = entities.range ? parseFloat(this.hass.states?.[entities.range]?.state) : NaN;
      const liveEstFullRange =
        !isNaN(liveBat) && liveBat >= 15 && !isNaN(liveRange) && liveRange > 10
          ? liveRange / (liveBat / 100)
          : null;

      // Next Service ETA (using current pace, or prior period pace if early in current period)
      let serviceEta = null;
      const nextServiceRaw = entities.next_service
        ? parseFloat(this.hass.states?.[entities.next_service]?.state)
        : NaN;
      if (!isNaN(nextServiceRaw) && nextServiceRaw > 0) {
        const remainingDist =
          !isNaN(liveOdo) && nextServiceRaw > liveOdo ? nextServiceRaw - liveOdo : nextServiceRaw;
        let pace = dailyAvg;
        if ((bounds.elapsedDays < 4 || pace < 3) && distPrev !== null && distPrev > 10) {
          const prevDays = bounds.period === "week" ? 7 : bounds.period === "year" ? 365 : 30;
          pace = distPrev / prevDays;
        }
        if (pace >= 1 && remainingDist > 0) {
          const etaDays = Math.round(remainingDist / pace);
          const etaDate = new Date(Date.now() + etaDays * 86400000);
          const shortMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
          const etaDateLabel =
            etaDays > 300
              ? `${shortMonths[etaDate.getMonth()]} ${etaDate.getFullYear()}`
              : `${shortMonths[etaDate.getMonth()]} ${etaDate.getDate()}, ${etaDate.getFullYear()}`;
          const etaSpanLabel =
            etaDays >= 60 ? `~${Math.round(etaDays / 30)} mo` : `~${etaDays}d`;
          serviceEta = { remainingDist, etaDays, etaDateLabel, etaSpanLabel };
        }
      }

      const result = {
        vehKey: vehCfg.key,
        vehTitle: vehCfg.title,
        period: bounds.period,
        granularity: bounds.granularity,
        periodLabel: bounds.periodLabel,
        prevLabel: bounds.prevLabel,
        dateRangeLabel: bounds.dateRangeLabel,
        elapsedDays: bounds.elapsedDays,
        totalDaysInPeriod: bounds.totalDaysInPeriod,
        distUnit: odoUnit,
        isKm,
        fetchedAt: Date.now(),
        distance: {
          hasSensor: Boolean(entities.odometer),
          hasData: distCalc.hasData,
          total: distTotal,
          prevTotal: distPrev,
          pctChange: distPctChange,
          dailyAvg,
          projectedAnnual,
          peakBucket: distPeak,
          buckets: distCalc.buckets,
          lifetimeOdo: !isNaN(liveOdo) ? liveOdo : null,
        },
        energy: {
          hasSensor: Boolean(entities.evse_energy),
          hasData: energyCalc.hasData,
          entityId: entities.evse_energy || null,
          totalKwh,
          prevTotalKwh,
          pctChange: energyPctChange,
          chargeDays,
          avgPerChargeDay,
          avgMonthlyKwh,
          peakBucket: energyPeak,
          buckets: energyBucketsWithCost,
        },
        cost: {
          grossCost,
          totalCost,
          effectiveRate,
          prevTotalCost,
          rate: rateInfo.rate,
          rateSource: rateInfo.source,
          rateLabel: rateInfo.label,
          solar: solarStats,
          gasEnabled: gasInfo.enabled,
          gasCost,
          gasSavings,
          gallonsEquiv,
          gasPrice: gasInfo.price,
          gasSource: gasInfo.source,
          gasLabel: gasInfo.label,
          comparisonMpg: gasInfo.comparisonMpg,
          costPerDist,
          grossCostPerDist,
          gasCostPerDist,
        },
        efficiency: {
          distPerKwh,
          whPerDist,
          prevDistPerKwh,
          hasBoth: Boolean(entities.odometer && entities.evse_energy),
        },
        battery: {
          avgSoc: socStats.mean,
          minSoc: socStats.min,
          maxSoc: socStats.max,
          avgAux12v: auxStats.mean,
          minAux12v: auxStats.min,
          estFullRangeCurrent: liveEstFullRange,
          estFullRangeAvg: estCount > 0 ? estSum / estCount : null,
          estFullRangeMin: estMin !== Infinity ? estMin : null,
          estFullRangeMax: estMax !== -Infinity ? estMax : null,
          rangeTrend,
        },
        service: serviceEta,
      };

      if (this.isConnected) {
        this._statsCache = {
          ...(this._statsCache || {}),
          [cacheKey]: result,
        };
      }
      return result;
    } catch (err) {
      if (!opts.silent) {
        console.warn("Passable Vehicle Card stats fetch error:", err);
        this._statsError = err?.message || "Failed to load recorder statistics.";
      }
      return null;
    } finally {
      this._statsInFlight.delete(cacheKey);
    }
  }

  _aggregateFleetStats(items) {
    const valid = items.filter(Boolean);
    if (valid.length === 0) return null;
    if (valid.length === 1) return valid[0];

    const first = valid[0];
    const sumOpt = (arr) => {
      const nums = arr.filter((x) => typeof x === "number" && !isNaN(x));
      return nums.length > 0 ? nums.reduce((s, x) => s + x, 0) : null;
    };

    const totalDist = valid.reduce((s, x) => s + (x.distance.total || 0), 0);
    const prevDist = sumOpt(valid.map((x) => x.distance.prevTotal));
    const dailyAvg = first.elapsedDays > 0 ? totalDist / first.elapsedDays : 0;
    const distBuckets = first.distance.buckets.map((b, i) => ({
      ...b,
      value: valid.reduce((s, x) => s + (x.distance.buckets[i]?.value || 0), 0),
    }));
    const distPeak = distBuckets.reduce(
      (best, b) => (!b.isFuture && b.value > (best?.value || 0) ? b : best),
      null
    );

    const totalKwh = valid.reduce((s, x) => s + (x.energy.totalKwh || 0), 0);
    const prevTotalKwh = sumOpt(valid.map((x) => x.energy.prevTotalKwh));
    const energyBuckets = first.energy.buckets.map((b, i) => ({
      ...b,
      value: valid.reduce((s, x) => s + (x.energy.buckets[i]?.kwh || 0), 0),
      kwh: valid.reduce((s, x) => s + (x.energy.buckets[i]?.kwh || 0), 0),
      cost: sumOpt(valid.map((x) => x.energy.buckets[i]?.cost)),
    }));
    const energyPeak = energyBuckets.reduce(
      (best, b) => (!b.isFuture && b.kwh > (best?.kwh || 0) ? b : best),
      null
    );
    const chargeDays =
      first.granularity === "day"
        ? energyBuckets.filter((b) => !b.isFuture && b.kwh >= 1).length
        : null;
    const elapsedMonths =
      first.granularity === "month" ? new Date().getMonth() + 1 : null;

    const grossCost = sumOpt(valid.map((x) => x.cost.grossCost ?? x.cost.totalCost));
    const prevTotalCost = sumOpt(valid.map((x) => x.cost.prevTotalCost));
    // Shared whole-home solar/home sensors must not be double-counted across vehicles
    const solarBase = valid.find((x) => x.cost?.solar?.active)?.cost?.solar || first.cost?.solar;
    let fleetSolar = solarBase ? { ...solarBase } : null;
    if (fleetSolar?.active && fleetSolar.solarKwh !== null && fleetSolar.homeKwh !== null) {
      const nonEvHomeKwh = Math.max(0, fleetSolar.homeKwh - totalKwh);
      const excessSolarKwh = Math.max(0, fleetSolar.solarKwh - nonEvHomeKwh);
      const offsetKwh = Math.min(totalKwh, excessSolarKwh);
      const solarCredit =
        fleetSolar.exportRate !== null && offsetKwh > 0 ? offsetKwh * fleetSolar.exportRate : 0;
      fleetSolar = {
        ...fleetSolar,
        nonEvHomeKwh,
        excessSolarKwh,
        offsetKwh,
        solarCredit,
      };
    }
    const totalCost =
      grossCost !== null
        ? Math.max(0, grossCost - (fleetSolar?.active ? fleetSolar.solarCredit || 0 : 0))
        : null;
    const effectiveRate =
      totalCost !== null && totalKwh > 0.5 ? totalCost / totalKwh : first.cost.rate;
    const gasCost = sumOpt(valid.map((x) => x.cost.gasCost));
    const gallonsEquiv = sumOpt(valid.map((x) => x.cost.gallonsEquiv));
    const gasSavings = gasCost !== null && totalCost !== null ? gasCost - totalCost : null;
    const distPerKwh = totalDist > 5 && totalKwh > 1 ? totalDist / totalKwh : null;
    const prevDistPerKwh =
      prevDist !== null && prevDist > 5 && prevTotalKwh !== null && prevTotalKwh > 1
        ? prevDist / prevTotalKwh
        : null;

    return {
      ...first,
      vehKey: "all",
      vehTitle: `All Vehicles (${valid.length})`,
      isFleet: true,
      distance: {
        hasSensor: valid.some((x) => x.distance.hasSensor),
        hasData: valid.some((x) => x.distance.hasData),
        total: totalDist,
        prevTotal: prevDist,
        pctChange:
          prevDist !== null && prevDist > 1
            ? Math.round(((totalDist - prevDist) / prevDist) * 100)
            : null,
        dailyAvg,
        projectedAnnual: dailyAvg * 365,
        peakBucket: distPeak,
        buckets: distBuckets,
        lifetimeOdo: sumOpt(valid.map((x) => x.distance.lifetimeOdo)),
      },
      energy: {
        hasSensor: valid.some((x) => x.energy.hasSensor),
        hasData: valid.some((x) => x.energy.hasData),
        totalKwh,
        prevTotalKwh,
        pctChange:
          prevTotalKwh !== null && prevTotalKwh > 1
            ? Math.round(((totalKwh - prevTotalKwh) / prevTotalKwh) * 100)
            : null,
        chargeDays,
        avgPerChargeDay: chargeDays && chargeDays > 0 ? totalKwh / chargeDays : null,
        avgMonthlyKwh: elapsedMonths && elapsedMonths > 0 ? totalKwh / elapsedMonths : null,
        peakBucket: energyPeak,
        buckets: energyBuckets,
      },
      cost: {
        ...first.cost,
        grossCost,
        totalCost,
        effectiveRate,
        prevTotalCost,
        solar: fleetSolar,
        gasCost,
        gasSavings,
        gallonsEquiv,
        costPerDist: totalCost !== null && totalDist > 5 ? totalCost / totalDist : null,
        grossCostPerDist: grossCost !== null && totalDist > 5 ? grossCost / totalDist : null,
        gasCostPerDist: gasCost !== null && totalDist > 5 ? gasCost / totalDist : null,
      },
      efficiency: {
        distPerKwh,
        whPerDist: distPerKwh !== null ? 1000 / distPerKwh : null,
        prevDistPerKwh,
        hasBoth: valid.some((x) => x.efficiency.hasBoth),
      },
      service: null,
    };
  }

  async _ensureStatsLoaded(period = this._statsPeriod, scope = this._statsVehicleScope, force = false) {
    const vehicles = this._getVehicles();
    const targets =
      scope === "all" && vehicles.length > 1
        ? vehicles
        : [vehicles.find((v) => v.key === scope) || vehicles[0]].filter(Boolean);
    if (targets.length === 0) return;

    const needsFetch = targets.some((v) => {
      const c = this._statsCache?.[`${v.key}::${period}`];
      return force || !c || Date.now() - c.fetchedAt >= 180000;
    });
    if (!needsFetch) return;

    this._statsLoading = true;
    this._statsError = null;
    try {
      await Promise.all(
        targets.map((v) =>
          this._fetchVehicleStats(v, this._discoverEntities(v), period, { force, silent: false })
        )
      );
    } finally {
      this._statsLoading = false;
    }
  }

  _executeActionConfig(actionConfig) {
    if (!actionConfig || !actionConfig.action || actionConfig.action === "none") return;
    if (actionConfig.action === "navigate" && actionConfig.navigation_path) {
      window.history.pushState(null, "", actionConfig.navigation_path);
      window.dispatchEvent(new Event("location-changed", { composed: true }));
    } else if (actionConfig.action === "url" && actionConfig.url_path) {
      window.open(actionConfig.url_path, "_blank", "noopener,noreferrer");
    } else if (actionConfig.action === "more-info" && actionConfig.entity) {
      this._moreInfo(actionConfig.entity);
    } else if (actionConfig.action === "call-service" && actionConfig.service) {
      const [domain, service] = String(actionConfig.service).split(".");
      if (domain && service && this.hass) {
        this.hass.callService(domain, service, actionConfig.service_data || actionConfig.data || {});
      }
    }
  }

  _handleStatsButtonClick(vehIdx = 0, initialTab = "driving", ev = null) {
    if (ev) {
      ev.stopPropagation();
      ev.preventDefault();
    }
    this._fireHaptic("light");
    if (this.config?.stats_tap_action?.action) {
      this._executeActionConfig(this.config.stats_tap_action);
      return;
    }
    clearTimeout(this._closeModalTimer);
    clearTimeout(this._closeStatsTimer);
    clearTimeout(this._swipeResetTimer);
    if (this._modalOpen) {
      this._lastControlsTab = this._currentView || "overview";
      this._modalOpen = false;
      this._resetMapState();
    } else {
      this._lastControlsTab = null;
    }
    const vehicles = this._getVehicles();
    const targetVeh = vehicles[vehIdx] || vehicles[0];
    this._statsVehicleScope =
      vehicles.length > 1 && vehIdx === "all"
        ? "all"
        : targetVeh?.key || "all";
    this._statsTab = initialTab || "driving";
    this._statsSelectedBar = {};
    this._statsError = null;
    this._statsModalOpen = true;
    this._lockBackgroundScroll();
    this._ensureStatsLoaded(this._statsPeriod, this._statsVehicleScope, false);
  }

  _switchToControlsFromStats(ev = null) {
    if (ev) {
      ev.stopPropagation();
      ev.preventDefault();
    }
    const vehicles = this._getVehicles();
    let targetIdx = this._activeVehicleIndex || 0;
    if (this._statsVehicleScope && this._statsVehicleScope !== "all") {
      const matched = vehicles.findIndex((v) => v.key === this._statsVehicleScope);
      if (matched >= 0) targetIdx = matched;
    }
    const targetTab = this._lastControlsTab || this._currentView || "overview";
    this._openModal(targetIdx, targetTab);
  }

  _closeStatsModal() {
    this._fireHaptic("light");
    clearTimeout(this._swipeResetTimer);
    const overlay = this.shadowRoot?.querySelector(".popup-overlay.stats-overlay");
    const content = overlay?.querySelector(".popup-content");
    if (overlay) overlay.classList.add("closing");
    if (content) content.classList.add("closing");

    clearTimeout(this._closeStatsTimer);
    this._closeStatsTimer = setTimeout(() => {
      this._statsModalOpen = false;
      this._lastControlsTab = null;
      this._statsSelectedBar = {};
      if (!this._modalOpen || this.config?.display_mode === "full") {
        this._detachOverlayScrollGuard();
        this._unlockBackgroundScroll();
      } else {
        this._attachOverlayScrollGuard();
      }
      this.requestUpdate();
    }, 180);
  }

  _setStatsPeriod(period) {
    if (!["week", "month", "year"].includes(period) || this._statsPeriod === period) return;
    this._fireHaptic("light");
    this._statsPeriod = period;
    this._statsSelectedBar = {};
    this._ensureStatsLoaded(period, this._statsVehicleScope, false);
  }

  _setStatsTab(tabId) {
    if (this._statsTab === tabId) return;
    this._fireHaptic("light");
    this._statsTab = tabId;
    this._statsSelectedBar = {};
  }

  _setStatsVehicleScope(scope) {
    if (this._statsVehicleScope === scope) return;
    this._fireHaptic("light");
    this._statsVehicleScope = scope;
    this._statsSelectedBar = {};
    this._ensureStatsLoaded(this._statsPeriod, scope, false);
  }

  // =========================================================================
  // MODAL, 3-LAYER SCROLL LOCK & TOUCH GESTURES
  // =========================================================================

  _fireHaptic(type = "light") {
    const ev = new Event("haptic", { bubbles: true, composed: true });
    ev.detail = type;
    this.dispatchEvent(ev);
  }

  _showToast(msg, tone = "success", duration = 2800) {
    this._toastMsg = msg;
    this._toastTone = tone;
    clearTimeout(this._toastTimer);
    if (duration > 0) {
      this._toastTimer = setTimeout(() => {
        this._toastMsg = null;
      }, duration);
    }
  }

  _setPendingCommand(key, value) {
    const next = { ...(this._pendingCommands || {}) };
    if (value) {
      next[key] = value;
    } else {
      delete next[key];
    }
    this._pendingCommands = next;
  }

  _isCommandPending(key) {
    return Boolean(this._pendingCommands?.[key]);
  }

  _clearClimateConfirming(vehKey) {
    if (this._countdownTimers?.[vehKey]) {
      clearInterval(this._countdownTimers[vehKey]);
      delete this._countdownTimers[vehKey];
    }
    if (this._climateConfirming?.[vehKey]) {
      const next = { ...this._climateConfirming };
      delete next[vehKey];
      this._climateConfirming = next;
    }
  }

  _resetMapState() {
    clearTimeout(this._mapResizeTimer);
    clearTimeout(this._mapScrollTimer);
    this._mapResizeTimer = null;
    this._mapScrollTimer = null;
    this._mapExpandedOverrides = {};
    this._pendingScrollToMap = false;
    this._mapCardEl = null;
    this._mapCardConfigKey = "";
    this._mapHassCache = null;
    if (this._mapStatesSubscribers) this._mapStatesSubscribers.clear();
  }

  _getIsMapExpanded(snap) {
    const key = snap?.vehCfg?.key || "vehicle_0";
    if (
      this._mapExpandedOverrides &&
      Object.prototype.hasOwnProperty.call(this._mapExpandedOverrides, key)
    ) {
      return Boolean(this._mapExpandedOverrides[key]);
    }
    return Boolean(
      this.config?.auto_expand_map_away !== false &&
        snap?.isAway &&
        (snap?.hasLocationCoords || snap?.entities?.location)
    );
  }

  _toggleLocationMap(vehKey, currentExpanded, ev = null) {
    if (ev) ev.stopPropagation();
    this._fireHaptic("light");
    this._mapExpandedOverrides = {
      ...(this._mapExpandedOverrides || {}),
      [vehKey]: !currentExpanded,
    };
  }

  _setMapTrailHours(hours, ev = null) {
    if (ev) ev.stopPropagation();
    this._fireHaptic("light");
    this._mapTrailHours = Number(hours) || 0;
  }

  _openLocationModal(vehIdx = 0, ev = null) {
    if (ev) ev.stopPropagation();
    const vehicles = this._getVehicles();
    const veh = vehicles[vehIdx] || vehicles[0];
    const vehKey = veh?.key || `vehicle_${vehIdx}`;
    this._mapExpandedOverrides = {
      ...(this._mapExpandedOverrides || {}),
      [vehKey]: true,
    };
    this._pendingScrollToMap = true;
    this._openModal(vehIdx, "overview", ev);
  }

  _getExternalMapsUrl(lat, lng, label = "Vehicle") {
    const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
    const isApple = /iPad|iPhone|iPod|Macintosh/i.test(ua) && !/Android/i.test(ua);
    if (isApple) {
      return `https://maps.apple.com/?ll=${lat},${lng}&q=${encodeURIComponent(
        label || "Vehicle"
      )}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  }

  _buildMapHass(entityId, markerImage, markerIcon, markerName) {
    const baseHass = this.hass;
    if (
      !baseHass ||
      !baseHass.states ||
      !entityId ||
      !baseHass.states[entityId]
    ) {
      return baseHass;
    }
    const orig = baseHass.states[entityId];
    const cache = this._mapHassCache;
    if (
      cache &&
      cache.baseHass === baseHass &&
      cache.entityId === entityId &&
      cache.origState === orig &&
      cache.markerImage === markerImage &&
      cache.markerIcon === markerIcon &&
      cache.markerName === markerName
    ) {
      return cache.mapHass;
    }

    let patchedState;
    let patchedStates;
    if (
      cache &&
      cache.entityId === entityId &&
      cache.origState === orig &&
      cache.markerImage === markerImage &&
      cache.markerIcon === markerIcon &&
      cache.markerName === markerName
    ) {
      patchedState = cache.patchedState;
      patchedStates = cache.patchedStates;
    } else {
      const origAttrs = orig.attributes || {};
      const nextAttrs = {
        ...origAttrs,
        ...(markerName ? { friendly_name: markerName } : {}),
      };
      if (markerImage) {
        nextAttrs.entity_picture = markerImage;
      } else if (!origAttrs.entity_picture && markerIcon) {
        nextAttrs.icon = markerIcon;
      }
      patchedState = { ...orig, attributes: nextAttrs };
      patchedStates = { ...baseHass.states, [entityId]: patchedState };
    }

    const mapHass = new Proxy(baseHass, {
      get(target, prop) {
        if (prop === "states") return patchedStates;
        const val = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });

    this._mapHassCache = {
      baseHass,
      entityId,
      origState: orig,
      markerImage,
      markerIcon,
      markerName,
      patchedState,
      patchedStates,
      mapHass,
    };
    return mapHass;
  }

  _onMapContextRequest(ev) {
    if (!ev || ev.context !== "states" || typeof ev.callback !== "function") {
      return;
    }
    const host =
      ev.currentTarget || this.shadowRoot?.querySelector(".vehicle-map-host");
    const entityId = host?.dataset?.entityId || "";
    const markerImage = host?.dataset?.markerImage || "";
    const markerIcon = host?.dataset?.markerIcon || "";
    const markerName = host?.dataset?.markerName || "";
    const effectiveMarkerImage = this._resolveEffectiveMarkerImage(markerImage);
    const mapHass = this._buildMapHass(
      entityId,
      effectiveMarkerImage,
      markerIcon,
      markerName
    );
    const patchedStates = mapHass?.states || this.hass?.states;
    if (!patchedStates) return;

    ev.stopPropagation();
    const cb = ev.callback;
    if (ev.subscribe) {
      let entry = this._mapStatesSubscribers.get(cb);
      if (!entry) {
        entry = {
          unsub: () => {
            this._mapStatesSubscribers.delete(cb);
          },
          lastStates: null,
        };
        this._mapStatesSubscribers.set(cb, entry);
      }
      entry.lastStates = patchedStates;
      cb(patchedStates, entry.unsub);
    } else {
      cb(patchedStates);
    }
  }

  _notifyMapStatesSubscribers(patchedStates) {
    if (!patchedStates) return;
    for (const [cb, entry] of Array.from(this._mapStatesSubscribers.entries())) {
      if (entry.lastStates === patchedStates) continue;
      entry.lastStates = patchedStates;
      try {
        cb(patchedStates, entry.unsub);
      } catch (e) {}
    }
  }

  _resolveEffectiveMarkerImage(srcUrl) {
    if (!srcUrl) return "";
    if (this._squaredMarkerImages && this._squaredMarkerImages.has(srcUrl)) {
      return this._squaredMarkerImages.get(srcUrl);
    }
    this._ensureSquaredMarkerImage(srcUrl);
    return srcUrl;
  }

  _ensureSquaredMarkerImage(srcUrl) {
    if (
      !srcUrl ||
      srcUrl.startsWith("data:") ||
      !this._squaredMarkerImages ||
      this._squaredMarkerImages.has(srcUrl) ||
      !this._squaredMarkerPending ||
      this._squaredMarkerPending.has(srcUrl) ||
      typeof Image === "undefined" ||
      typeof document === "undefined"
    ) {
      return;
    }
    this._squaredMarkerPending.add(srcUrl);
    const img = new Image();
    if (
      /^https?:\/\//i.test(srcUrl) &&
      typeof window !== "undefined" &&
      window.location &&
      !srcUrl.startsWith(window.location.origin)
    ) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => {
      this._squaredMarkerPending.delete(srcUrl);
      const nw = img.naturalWidth;
      const nh = img.naturalHeight;
      if (!nw || !nh) {
        this._squaredMarkerImages.set(srcUrl, srcUrl);
        return;
      }
      try {
        let sx = 0;
        let sy = 0;
        let sw = nw;
        let sh = nh;

        try {
          const scanMax = 256;
          const scanScale = Math.min(1, scanMax / Math.max(nw, nh));
          const aw = Math.max(1, Math.round(nw * scanScale));
          const ah = Math.max(1, Math.round(nh * scanScale));
          const scanCanvas = document.createElement("canvas");
          scanCanvas.width = aw;
          scanCanvas.height = ah;
          const scanCtx = scanCanvas.getContext("2d");
          if (scanCtx) {
            scanCtx.drawImage(img, 0, 0, aw, ah);
            const data = scanCtx.getImageData(0, 0, aw, ah).data;
            let minX = aw;
            let minY = ah;
            let maxX = -1;
            let maxY = -1;
            for (let y = 0; y < ah; y++) {
              const rowOffset = y * aw * 4;
              for (let x = 0; x < aw; x++) {
                if (data[rowOffset + x * 4 + 3] > 16) {
                  if (x < minX) minX = x;
                  if (x > maxX) maxX = x;
                  if (y < minY) minY = y;
                  if (y > maxY) maxY = y;
                }
              }
            }
            if (maxX >= minX && maxY >= minY) {
              const invX = nw / aw;
              const invY = nh / ah;
              sx = Math.max(0, Math.floor(minX * invX));
              sy = Math.max(0, Math.floor(minY * invY));
              const ex = Math.min(nw, Math.ceil((maxX + 1) * invX));
              const ey = Math.min(nh, Math.ceil((maxY + 1) * invY));
              sw = Math.max(1, ex - sx);
              sh = Math.max(1, ey - sy);
            }
          }
        } catch (trimErr) {}

        const size = 128;
        const pad = 8;
        const maxDim = size - pad * 2;
        const outCanvas = document.createElement("canvas");
        outCanvas.width = size;
        outCanvas.height = size;
        const outCtx = outCanvas.getContext("2d");
        if (!outCtx) {
          this._squaredMarkerImages.set(srcUrl, srcUrl);
          return;
        }
        outCtx.imageSmoothingEnabled = true;
        outCtx.imageSmoothingQuality = "high";
        const scale = Math.min(maxDim / sw, maxDim / sh);
        const dw = sw * scale;
        const dh = sh * scale;
        const dx = (size - dw) / 2;
        const dy = (size - dh) / 2;
        outCtx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
        const dataUrl = outCanvas.toDataURL("image/png");
        this._squaredMarkerImages.set(srcUrl, dataUrl || srcUrl);
        this._syncEmbeddedMapCard();
      } catch (e) {
        this._squaredMarkerImages.set(srcUrl, srcUrl);
      }
    };
    img.onerror = () => {
      this._squaredMarkerPending.delete(srcUrl);
      this._squaredMarkerImages.set(srcUrl, srcUrl);
    };
    img.src = srcUrl;
  }

  _syncEmbeddedMapCard() {
    const host = this.shadowRoot?.querySelector(".vehicle-map-host");
    if (!host) {
      this._mapCardEl = null;
      this._mapCardConfigKey = "";
      this._mapHassCache = null;
      if (this._mapStatesSubscribers) this._mapStatesSubscribers.clear();
      return;
    }
    const entityId = host.dataset.entityId || "";
    const hours = Number(host.dataset.hours) || 0;
    const markerImage = host.dataset.markerImage || "";
    const markerIcon = host.dataset.markerIcon || "";
    const markerName = host.dataset.markerName || "";
    const darkKey = this.hass?.themes?.darkMode ? "dark" : "light";
    if (!entityId) return;

    const effectiveMarkerImage = this._resolveEffectiveMarkerImage(markerImage);
    const hasPhoto = Boolean(
      markerImage || this.hass?.states?.[entityId]?.attributes?.entity_picture
    );
    const configKey = `${entityId}|${hours}|${darkKey}|${
      hasPhoto ? "img" : "ico"
    }|${markerImage}|${markerIcon}|${markerName}`;
    const mapHass = this._buildMapHass(
      entityId,
      effectiveMarkerImage,
      markerIcon,
      markerName
    );
    if (this._mapCardEl && this._mapCardConfigKey === configKey) {
      if (this._mapCardEl.parentNode !== host) {
        host.replaceChildren(this._mapCardEl);
      }
      this._mapCardEl.hass = mapHass;
      this._notifyMapStatesSubscribers(mapHass?.states);
      return;
    }

    this._mapCardConfigKey = configKey;
    if (typeof window.loadCardHelpers !== "function") {
      const msg = document.createElement("div");
      msg.className = "vehicle-map-empty";
      msg.textContent = "Map preview requires Home Assistant Lovelace";
      host.replaceChildren(msg);
      return;
    }

    this._mapCardHelpersPromise =
      this._mapCardHelpersPromise || window.loadCardHelpers();
    this._mapCardHelpersPromise
      .then((helpers) => {
        const currentHost = this.shadowRoot?.querySelector(".vehicle-map-host");
        if (!currentHost || this._mapCardConfigKey !== configKey) return;
        const entityEntry = { entity: entityId, focus: true };
        if (markerName) entityEntry.name = markerName;
        if (!hasPhoto) entityEntry.label_mode = "icon";
        const el = helpers.createCardElement({
          type: "map",
          entities: [entityEntry],
          default_zoom: 15,
          aspect_ratio: "16:10",
          auto_fit: true,
          fit_zones: false,
          hours_to_show: hours,
          theme_mode: "auto",
        });
        const freshMarkerImage = this._resolveEffectiveMarkerImage(markerImage);
        const freshHass = this._buildMapHass(
          entityId,
          freshMarkerImage,
          markerIcon,
          markerName
        );
        el.hass = freshHass;
        this._mapCardEl = el;
        currentHost.replaceChildren(el);
        this._notifyMapStatesSubscribers(freshHass?.states);
        clearTimeout(this._mapResizeTimer);
        this._mapResizeTimer = setTimeout(() => {
          window.dispatchEvent(new Event("resize"));
        }, 320);
      })
      .catch((err) => {
        const currentHost = this.shadowRoot?.querySelector(".vehicle-map-host");
        if (!currentHost || this._mapCardConfigKey !== configKey) return;
        const msg = document.createElement("div");
        msg.className = "vehicle-map-empty";
        msg.textContent = `Unable to load map card (${err?.message || "unknown error"})`;
        currentHost.replaceChildren(msg);
      });
  }

  _openModal(vehIdx = 0, tab = "overview", ev = null) {
    if (ev) ev.stopPropagation();
    this._fireHaptic("light");
    clearTimeout(this._closeModalTimer);
    clearTimeout(this._closeStatsTimer);
    clearTimeout(this._swipeResetTimer);
    const wasStatsOpen = this._statsModalOpen;
    if (this._statsModalOpen) {
      this._statsModalOpen = false;
      this._statsSelectedBar = {};
    }
    this._activeVehicleIndex = vehIdx;
    this._currentView = tab || this._lastControlsTab || "overview";
    this._lastControlsTab = null;
    this._animDirection = "none";
    const veh = this._getVehicles()[vehIdx];
    const rawImg = veh?.summary_image || veh?.image || "";
    if (rawImg) this._ensureSquaredMarkerImage(rawImg);
    if (this.config?.display_mode === "full") {
      if (wasStatsOpen) {
        this._detachOverlayScrollGuard();
        this._unlockBackgroundScroll();
      }
      this.requestUpdate();
      return;
    }
    this._modalOpen = true;
    this._lockBackgroundScroll();
  }

  _closeModal() {
    this._fireHaptic("light");
    clearTimeout(this._swipeResetTimer);
    const overlay = this.shadowRoot?.querySelector(".popup-overlay");
    const content = this.shadowRoot?.querySelector(".popup-content");
    if (overlay) overlay.classList.add("closing");
    if (content) content.classList.add("closing");

    clearTimeout(this._closeModalTimer);
    this._closeModalTimer = setTimeout(() => {
      this._modalOpen = false;
      this._lastControlsTab = null;
      this._detachOverlayScrollGuard();
      this._unlockBackgroundScroll();
      this._resetMapState();
      this.requestUpdate();
    }, 180);
  }

  _navigate(direction) {
    const views = ["overview", "controls", "charging", "health"];
    const currentIdx = views.indexOf(this._currentView);
    let nextIdx = currentIdx;
    if (direction === "next" && currentIdx < views.length - 1) nextIdx++;
    else if (direction === "prev" && currentIdx > 0) nextIdx--;
    else if (typeof direction === "string" && views.includes(direction)) {
      nextIdx = views.indexOf(direction);
    }

    if (nextIdx !== currentIdx && nextIdx >= 0) {
      this._fireHaptic("light");
      this._animDirection = nextIdx > currentIdx ? "slide-left" : "slide-right";
      this._currentView = views[nextIdx];
      try {
        sessionStorage.setItem(
          this._getStorageKey("pvc_view"),
          this._currentView
        );
      } catch (e) {}
    }
  }

  _lockBackgroundScroll() {
    if (this._scrollLockedElements) return;
    const lockMap = (window.__passableScrollLocks =
      window.__passableScrollLocks || new Map());
    const targets = new Set();
    if (document.documentElement) targets.add(document.documentElement);
    if (document.body) targets.add(document.body);
    if (document.scrollingElement) targets.add(document.scrollingElement);

    let node = this.parentNode;
    while (node) {
      if (node.nodeType === 1) {
        const oy = window.getComputedStyle(node).overflowY;
        if (
          oy === "auto" ||
          oy === "scroll" ||
          oy === "overlay" ||
          node.id === "view"
        ) {
          targets.add(node);
        }
      }
      node = node.parentNode || node.host || null;
    }

    const locked = [];
    targets.forEach((el) => {
      let entry = lockMap.get(el);
      if (!entry) {
        entry = {
          count: 0,
          overflow: el.style.overflow,
          overflowY: el.style.overflowY,
          overscrollBehavior: el.style.overscrollBehavior,
        };
        lockMap.set(el, entry);
      }
      if (entry.count === 0) {
        el.style.overflowY = "hidden";
        el.style.overscrollBehavior = "none";
      }
      entry.count += 1;
      locked.push(el);
    });
    this._scrollLockedElements = locked;
  }

  _unlockBackgroundScroll() {
    if (!this._scrollLockedElements) return;
    const lockMap = window.__passableScrollLocks;
    this._scrollLockedElements.forEach((el) => {
      const entry = lockMap && lockMap.get(el);
      if (!entry) return;
      entry.count -= 1;
      if (entry.count <= 0) {
        el.style.overflow = entry.overflow;
        el.style.overflowY = entry.overflowY;
        el.style.overscrollBehavior = entry.overscrollBehavior;
        lockMap.delete(el);
      }
    });
    this._scrollLockedElements = null;
  }

  _attachOverlayScrollGuard() {
    const overlay =
      (this._statsModalOpen
        ? this.shadowRoot?.querySelector(".popup-overlay.stats-overlay")
        : null) || this.shadowRoot?.querySelector(".popup-overlay");
    if (overlay === this._scrollGuardOverlay) return;
    this._detachOverlayScrollGuard();
    if (!overlay) return;
    overlay.addEventListener("wheel", this._onOverlayWheel, { passive: false });
    overlay.addEventListener("touchstart", this._onOverlayTouchStart, {
      passive: true,
    });
    overlay.addEventListener("touchmove", this._onOverlayTouchMove, {
      passive: false,
    });
    this._scrollGuardOverlay = overlay;
  }

  _detachOverlayScrollGuard() {
    if (!this._scrollGuardOverlay) return;
    this._scrollGuardOverlay.removeEventListener("wheel", this._onOverlayWheel);
    this._scrollGuardOverlay.removeEventListener(
      "touchstart",
      this._onOverlayTouchStart
    );
    this._scrollGuardOverlay.removeEventListener(
      "touchmove",
      this._onOverlayTouchMove
    );
    this._scrollGuardOverlay = null;
  }

  _findModalScrollContainer(ev, overlay) {
    const path = typeof ev.composedPath === "function" ? ev.composedPath() : [];
    const contentEl = overlay ? overlay.querySelector(".popup-content") : null;
    if (!contentEl || !path.includes(contentEl)) return null;
    for (const el of path) {
      if (el === overlay) break;
      if (!el || el.nodeType !== 1 || !contentEl.contains(el)) continue;
      const oy = window.getComputedStyle(el).overflowY;
      if (
        (oy === "auto" || oy === "scroll" || oy === "overlay") &&
        el.scrollHeight > el.clientHeight + 1
      ) {
        return el;
      }
    }
    return null;
  }

  _isInteractiveDragTarget(ev) {
    const path = typeof ev.composedPath === "function" ? ev.composedPath() : [];
    return path.some((el) => {
      if (!el || el.nodeType !== 1) return false;
      if (
        el.tagName === "HA-SLIDER" ||
        el.tagName === "SELECT" ||
        el.tagName === "HA-MAP" ||
        el.tagName === "HUI-MAP-CARD"
      ) {
        return true;
      }
      if (el.tagName === "INPUT" && el.type === "range") return true;
      if (el.dataset && el.dataset.mapHost === "true") return true;
      if (el.classList && el.classList.contains("leaflet-container")) return true;
      return false;
    });
  }

  _onOverlayWheel(ev) {
    const overlay = this._scrollGuardOverlay;
    const scroller = this._findModalScrollContainer(ev, overlay);
    if (!scroller) {
      if (ev.cancelable) ev.preventDefault();
      return;
    }
    if (
      Math.abs(ev.deltaX) > Math.abs(ev.deltaY) &&
      scroller.scrollWidth > scroller.clientWidth + 1
    ) {
      return;
    }
    const atTop = scroller.scrollTop <= 0;
    const atBottom =
      scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
    if ((ev.deltaY < 0 && atTop) || (ev.deltaY > 0 && atBottom)) {
      if (ev.cancelable) ev.preventDefault();
    }
  }

  _onOverlayTouchStart(ev) {
    if (ev.touches && ev.touches.length === 1) {
      this._guardTouchY = ev.touches[0].clientY;
      this._guardTouchX = ev.touches[0].clientX;
    }
  }

  _onOverlayTouchMove(ev) {
    if (
      !ev.touches ||
      ev.touches.length !== 1 ||
      this._isInteractiveDragTarget(ev)
    ) {
      return;
    }
    const curY = ev.touches[0].clientY;
    const curX = ev.touches[0].clientX;
    const dy = curY - this._guardTouchY;
    const dx = curX - this._guardTouchX;
    this._guardTouchY = curY;
    this._guardTouchX = curX;

    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 4) return;

    const overlay = this._scrollGuardOverlay;
    const scroller = this._findModalScrollContainer(ev, overlay);
    if (!scroller) {
      if (ev.cancelable) ev.preventDefault();
      return;
    }
    const atTop = scroller.scrollTop <= 0;
    const atBottom =
      scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
    if ((dy > 0 && atTop) || (dy < 0 && atBottom)) {
      if (ev.cancelable) ev.preventDefault();
    }
  }

  _handlePopupTouchStart(e) {
    if (!e.touches || e.touches.length !== 1) return;
    if (this._isInteractiveDragTarget(e)) return;
    const popupContent = e.currentTarget;
    const scrollArea = popupContent.querySelector(".modal-scroll-area");
    const inScroll = Boolean(
      scrollArea && e.target && scrollArea.contains(e.target)
    );
    if (inScroll && scrollArea.scrollTop > 0) return;

    clearTimeout(this._swipeResetTimer);
    this._popupTouchStartY = e.touches[0].clientY;
    this._popupTouchStartX = e.touches[0].clientX;
    this._popupTouchCurrentY = this._popupTouchStartY;
    this._popupTouchTarget = popupContent;
    this._popupTouchInScroll = inScroll;
    this._popupTouchDragging = false;
    this._popupTouchLockedHorizontal = false;
  }

  _handlePopupTouchMove(e) {
    if (
      this._popupTouchStartY === undefined ||
      !this._popupTouchTarget ||
      this._popupTouchLockedHorizontal
    ) {
      return;
    }
    if (!e.touches || e.touches.length !== 1) return;
    const popupContent = this._popupTouchTarget;
    const currentY = e.touches[0].clientY;
    const currentX = e.touches[0].clientX;
    const deltaY = currentY - this._popupTouchStartY;
    const deltaX = currentX - (this._popupTouchStartX ?? currentX);

    if (!this._popupTouchDragging) {
      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 8) {
        this._popupTouchLockedHorizontal = true;
        return;
      }
      if (this._popupTouchInScroll) {
        const scrollArea = popupContent.querySelector(".modal-scroll-area");
        if (scrollArea && scrollArea.scrollTop > 0) {
          this._popupTouchStartY = undefined;
          this._popupTouchTarget = null;
          return;
        }
      }
      if (deltaY > 6) {
        this._popupTouchDragging = true;
        clearTimeout(this._swipeResetTimer);
        popupContent.style.animation = "none";
        popupContent.style.transition = "none";
      } else {
        return;
      }
    }

    if (deltaY > 0) {
      if (e.cancelable) e.preventDefault();
      this._popupTouchCurrentY = currentY;
      popupContent.style.transform = `translateY(${deltaY}px)`;
      const overlay =
        popupContent.closest?.(".popup-overlay") ||
        this.shadowRoot?.querySelector(".popup-overlay");
      if (overlay) {
        overlay.style.animation = "none";
        overlay.style.opacity = String(Math.max(0.2, 1 - deltaY / 360));
      }
    } else {
      this._popupTouchCurrentY = this._popupTouchStartY;
      popupContent.style.transform = "translateY(0px)";
    }
  }

  _handlePopupTouchEnd() {
    if (this._popupTouchStartY === undefined || !this._popupTouchTarget) return;
    const popupContent = this._popupTouchTarget;
    const isStatsModal = popupContent.classList?.contains("stats-modal");
    const overlay =
      popupContent.closest?.(".popup-overlay") ||
      this.shadowRoot?.querySelector(".popup-overlay");
    const wasDragging = this._popupTouchDragging;
    const deltaY =
      wasDragging && this._popupTouchCurrentY !== undefined
        ? this._popupTouchCurrentY - this._popupTouchStartY
        : 0;

    this._popupTouchStartY = undefined;
    this._popupTouchStartX = undefined;
    this._popupTouchCurrentY = undefined;
    this._popupTouchTarget = null;
    this._popupTouchInScroll = false;
    this._popupTouchDragging = false;
    this._popupTouchLockedHorizontal = false;

    if (deltaY > 80) {
      this._fireHaptic("light");
      popupContent.style.transition =
        "transform 180ms ease-in, opacity 180ms ease-in";
      popupContent.style.transform = "translateY(100%)";
      popupContent.style.opacity = "0";
      if (overlay) {
        overlay.style.transition = "opacity 180ms ease-in";
        overlay.style.opacity = "0";
      }
      if (isStatsModal) {
        clearTimeout(this._closeStatsTimer);
        this._closeStatsTimer = setTimeout(() => {
          this._statsModalOpen = false;
          this._statsSelectedBar = {};
          if (!this._modalOpen || this.config?.display_mode === "full") {
            this._detachOverlayScrollGuard();
            this._unlockBackgroundScroll();
          } else {
            this._attachOverlayScrollGuard();
          }
          this.requestUpdate();
        }, 180);
      } else {
        clearTimeout(this._closeModalTimer);
        this._closeModalTimer = setTimeout(() => {
          this._modalOpen = false;
          if (!this._statsModalOpen) {
            this._detachOverlayScrollGuard();
            this._unlockBackgroundScroll();
          }
          this._resetMapState();
          this.requestUpdate();
        }, 180);
      }
    } else if (wasDragging) {
      popupContent.style.transition =
        "transform 250ms cubic-bezier(0.2, 0, 0, 1)";
      popupContent.style.transform = "translateY(0px)";
      if (overlay) {
        overlay.style.transition = "opacity 250ms cubic-bezier(0.2, 0, 0, 1)";
        overlay.style.opacity = "1";
      }
      clearTimeout(this._swipeResetTimer);
      this._swipeResetTimer = setTimeout(() => {
        popupContent.style.transition = "";
        popupContent.style.transform = "";
        popupContent.style.animation = "";
        if (overlay) {
          overlay.style.transition = "";
          overlay.style.opacity = "";
          overlay.style.animation = "";
        }
      }, 250);
    }
  }

  _handlePopupTouchCancel() {
    this._handlePopupTouchEnd();
  }

  _handleFullViewTouchStart(e) {
    if (this._isInteractiveDragTarget(e)) {
      this._touchStartX = null;
      return;
    }
    this._touchStartX = e.touches[0].clientX;
    this._touchStartY = e.touches[0].clientY;
  }

  _handleFullViewTouchEnd(e) {
    if (this._touchStartX === null) return;
    const diffX = this._touchStartX - e.changedTouches[0].clientX;
    const diffY = this._touchStartY - e.changedTouches[0].clientY;
    if (Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(diffY)) {
      this._navigate(diffX > 0 ? "next" : "prev");
    }
    this._touchStartX = null;
    this._touchStartY = null;
  }

  _toggleTelemetryTray(vehKey, ev = null) {
    if (this.config?.detail_mode === "popup" && this.config?.display_mode !== "full") {
      if (ev) {
        ev.stopPropagation();
        ev.preventDefault();
      }
      const vehicles = this._getVehicles();
      const idx = vehicles.findIndex((v) => v.key === vehKey);
      const vehIdx = idx >= 0 ? idx : 0;
      this._openModal(vehIdx, "overview", ev);
      return;
    }
    if (ev) {
      ev.stopPropagation();
      ev.preventDefault();
    }
    this._fireHaptic("light");
    const nextExpanded = !this._expandedTelemetryKeys?.[vehKey];
    this._expandedTelemetryKeys = {
      ...(this._expandedTelemetryKeys || {}),
      [vehKey]: nextExpanded,
    };
    if (nextExpanded) {
      const veh = this._getVehicles().find((v) => v.key === vehKey);
      if (veh) {
        const entities = this._discoverEntities(veh);
        if (entities.odometer && entities.evse_energy) {
          this._fetchVehicleStats(veh, entities, "month", { silent: true });
        }
      }
    }
  }

  // =========================================================================
  // HOME ASSISTANT SERVICE ACTIONS & CLIMATE STAGING
  // =========================================================================

  _moreInfo(entityId, ev = null) {
    if (ev) ev.stopPropagation();
    if (!entityId) return;
    this._fireHaptic("light");
    this.dispatchEvent(
      new CustomEvent("hass-more-info", {
        detail: { entityId },
        bubbles: true,
        composed: true,
      })
    );
  }

  async _toggleLock(entityId, ev = null) {
    if (ev) ev.stopPropagation();
    if (!entityId || !this.hass?.states?.[entityId]) return;
    const key = `lock:${entityId}`;
    if (this._isCommandPending(key)) return;
    this._fireHaptic("medium");
    const isLocked = this.hass.states[entityId].state === "locked";
    const service = isLocked ? "unlock" : "lock";
    this._setPendingCommand(key, service);
    this._showToast(
      service === "lock" ? "Sending Lock command..." : "Sending Unlock command...",
      "info",
      30000
    );
    try {
      await this.hass.callService("lock", service, { entity_id: entityId });
      this._showToast(
        service === "lock" ? "Lock command sent" : "Unlock command sent",
        "success"
      );
    } catch (err) {
      this._showToast(
        `Error sending ${service} command: ${err?.message || err}`,
        "error",
        4500
      );
    } finally {
      this._setPendingCommand(key, false);
    }
  }

  async _setInputSelect(entityId, option) {
    if (!entityId) return;
    const key = `select:${entityId}`;
    if (this._isCommandPending(key)) return;
    this._fireHaptic("light");
    const domain = entityId.split(".")[0];
    this._setPendingCommand(key, option);
    this._showToast(`Setting current to ${option}...`, "info", 15000);
    try {
      await this.hass.callService(domain, "select_option", {
        entity_id: entityId,
        option,
      });
      this._showToast(`Current set to ${option}`, "success");
    } catch (err) {
      this._showToast(`Error setting current: ${err?.message || err}`, "error", 4500);
    } finally {
      this._setPendingCommand(key, false);
    }
  }

  async _setLimitValue(entityId, value, unit = null, onSettled = null) {
    if (!entityId) return;
    const key = `limit:${entityId}`;
    this._fireHaptic("light");
    const domain = entityId.startsWith("number.") ? "number" : "input_number";
    const numVal = parseFloat(value);
    const stateObj = this.hass.states[entityId];
    const unitStr =
      unit !== null
        ? unit
        : stateObj?.attributes?.unit_of_measurement || "%";
    this._setPendingCommand(key, true);
    this._showToast(`Setting limit to ${numVal}${unitStr}...`, "info", 15000);
    try {
      await this.hass.callService(domain, "set_value", {
        entity_id: entityId,
        value: numVal,
      });
      this._showToast(`Limit set to ${numVal}${unitStr}`, "success");
    } catch (err) {
      this._showToast(`Error setting limit: ${err?.message || err}`, "error", 4500);
    } finally {
      this._setPendingCommand(key, false);
      if (typeof onSettled === "function") onSettled();
    }
  }

  _cycleWheel(vehCfg) {
    this._fireHaptic("light");
    const st = this._ensureVehicleStaging(vehCfg);
    st.wheel = st.wheel === 0 ? 1 : st.wheel === 1 ? 2 : 0;
    this._stagingRevision += 1;
  }

  _toggleDefrost(vehCfg) {
    this._fireHaptic("light");
    const st = this._ensureVehicleStaging(vehCfg);
    st.defrost = !st.defrost;
    this._stagingRevision += 1;
  }

  _toggleRearHeating(vehCfg) {
    this._fireHaptic("light");
    const st = this._ensureVehicleStaging(vehCfg);
    st.heating = st.heating > 0 ? 0 : 4;
    this._stagingRevision += 1;
  }

  _cycleSeat(vehCfg, seatKey) {
    this._fireHaptic("light");
    const st = this._ensureVehicleStaging(vehCfg);
    const levels = [0, 6, 7, 8, 3, 4, 5];
    const current = st.seats?.[seatKey] || 0;
    const idx = levels.indexOf(current);
    const next = levels[(idx + 1) % levels.length];
    st.seats = { ...(st.seats || {}), [seatKey]: next };
    this._stagingRevision += 1;
  }

  _stepStagedTemp(vehCfg, delta, min = 60, max = 85) {
    this._fireHaptic("light");
    const st = this._ensureVehicleStaging(vehCfg);
    st.temp = Math.max(min, Math.min(max, (st.temp || 72) + delta));
    this._stagingRevision += 1;
  }

  _stepStagedDuration(vehCfg, delta, min = 5, max = 30) {
    this._fireHaptic("light");
    const st = this._ensureVehicleStaging(vehCfg);
    st.duration = Math.max(min, Math.min(max, (st.duration || 15) + delta));
    this._stagingRevision += 1;
  }

  async _handleClimateStart(vehCfg, entities) {
    const startKey = `${vehCfg.key}:climate_start`;
    const stopKey = `${vehCfg.key}:climate_stop`;
    if (this._isCommandPending(startKey) || this._isCommandPending(stopKey)) return;

    this._fireHaptic("medium");
    const st = this._ensureVehicleStaging(vehCfg);
    const deviceId = this._getDeviceId(vehCfg);

    const customTarget = vehCfg.start_climate_service || vehCfg.start_climate_script;
    const hasKiaUvo = Boolean(this.hass.services?.kia_uvo?.start_climate);
    const hasClimateEntity = Boolean(
      entities.hvac_active && entities.hvac_active.startsWith("climate.")
    );

    if (!customTarget && !hasKiaUvo && !hasClimateEntity) {
      this._showToast("No climate service configured", "error");
      return;
    }

    this._clearClimateConfirming(vehCfg.key);
    this._setPendingCommand(startKey, true);
    this._showToast("Sending Start Climate command...", "info", 30000);

    try {
      if (customTarget) {
        const [domain, service] = customTarget.split(".");
        await this.hass.callService(domain, service, {
          device_id: deviceId || undefined,
          temperature: st.temp,
          duration: st.duration,
          climate: true,
          defrost: st.defrost,
          heating: st.heating,
          steering_wheel: st.wheel,
          flseat: st.seats.fl,
          frseat: st.seats.fr,
          rlseat: st.seats.rl,
          rrseat: st.seats.rr,
        });
        this._showToast("Climate start sent · Confirming in 20s...", "success", 4000);
        this._startPostClimateCountdown(vehCfg, "start");
        return;
      }

      if (hasKiaUvo) {
        await this.hass.callService("kia_uvo", "start_climate", {
          device_id: deviceId || undefined,
          temperature: st.temp,
          duration: st.duration,
          climate: true,
          defrost: st.defrost,
          heating: st.heating,
          steering_wheel: st.wheel,
          flseat: st.seats.fl,
          frseat: st.seats.fr,
          rlseat: st.seats.rl,
          rrseat: st.seats.rr,
        });
        this._showToast("Climate start sent · Confirming in 20s...", "success", 4000);
        this._startPostClimateCountdown(vehCfg, "start");
        return;
      }

      await this.hass.callService("climate", "set_temperature", {
        entity_id: entities.hvac_active,
        temperature: st.temp,
      });
      await this.hass.callService("climate", "set_hvac_mode", {
        entity_id: entities.hvac_active,
        hvac_mode: "heat_cool",
      });
      this._showToast("Climate Started", "success");
    } catch (err) {
      this._showToast("Error starting climate: " + (err?.message || err), "error", 4500);
    } finally {
      this._setPendingCommand(startKey, false);
    }
  }

  async _handleClimateStop(vehCfg, entities) {
    const startKey = `${vehCfg.key}:climate_start`;
    const stopKey = `${vehCfg.key}:climate_stop`;
    if (this._isCommandPending(startKey) || this._isCommandPending(stopKey)) return;

    this._fireHaptic("medium");
    const deviceId = this._getDeviceId(vehCfg);
    const customTarget = vehCfg.stop_climate_service || vehCfg.stop_climate_script;
    const hasKiaUvo = Boolean(this.hass.services?.kia_uvo?.stop_climate);
    const hasClimateEntity = Boolean(
      entities.hvac_active && entities.hvac_active.startsWith("climate.")
    );

    if (!customTarget && !hasKiaUvo && !hasClimateEntity) {
      this._showToast("No climate stop service configured", "error");
      return;
    }

    this._clearClimateConfirming(vehCfg.key);
    this._setPendingCommand(stopKey, true);
    this._showToast("Sending Stop Climate command...", "info", 30000);

    try {
      if (customTarget) {
        const [domain, service] = customTarget.split(".");
        await this.hass.callService(
          domain,
          service,
          deviceId ? { device_id: deviceId } : {}
        );
        this._showToast("Climate stop sent · Confirming in 20s...", "success", 4000);
        this._startPostClimateCountdown(vehCfg, "stop");
        return;
      }

      if (hasKiaUvo) {
        await this.hass.callService(
          "kia_uvo",
          "stop_climate",
          deviceId ? { device_id: deviceId } : {}
        );
        this._showToast("Climate stop sent · Confirming in 20s...", "success", 4000);
        this._startPostClimateCountdown(vehCfg, "stop");
        return;
      }

      await this.hass.callService("climate", "set_hvac_mode", {
        entity_id: entities.hvac_active,
        hvac_mode: "off",
      });
      this._showToast("Climate Stopped", "success");
    } catch (err) {
      this._showToast("Error stopping climate: " + (err?.message || err), "error", 4500);
    } finally {
      this._setPendingCommand(stopKey, false);
    }
  }

  async _saveCurrentToProfile(vehCfg) {
    const saveKey = `${vehCfg.key}:climate_save`;
    if (this._isCommandPending(saveKey)) return;
    this._fireHaptic("medium");
    const st = this._ensureVehicleStaging(vehCfg);
    const profiles = st.profiles || [];
    const profile = profiles.find((p) => p.id === st.selectedProfileId);
    if (!profile) return;

    this._setPendingCommand(saveKey, true);
    this._showToast(`Saving "${profile.name}"...`, "info", 15000);

    try {
      profile.temp = st.temp;
      profile.duration = st.duration;
      profile.defrost = st.defrost;
      profile.heating = st.heating;
      profile.steering_wheel = st.wheel;
      profile.seats = { ...(st.seats || { fl: 0, fr: 0, rl: 0, rr: 0 }) };

      const updatedProfiles = JSON.parse(JSON.stringify(profiles));
      if (vehCfg._isMultiItem && Array.isArray(this.config?.vehicles)) {
        const nextVehicles = this.config.vehicles.map((v, i) =>
          i === vehCfg._index ? { ...v, climate_profiles: updatedProfiles } : v
        );
        this.config = { ...this.config, vehicles: nextVehicles };
      } else {
        this.config = { ...this.config, climate_profiles: updatedProfiles };
      }

      try {
        const storageId = vehCfg.entity || vehCfg.key || "vehicle";
        localStorage.setItem(
          `pvc_profiles_${storageId}`,
          JSON.stringify(updatedProfiles)
        );
      } catch (e) {}

      const successMsg = `Saved settings to "${profile.name}"`;
      try {
        sessionStorage.setItem(this._getStorageKey("pvc_view"), this._currentView);
        sessionStorage.setItem(
          this._getStorageKey("pvc_profile", vehCfg.key),
          st.selectedProfileId
        );
        sessionStorage.setItem(this._getStorageKey("pvc_toast"), successMsg);
      } catch (e) {}

      let saved = false;
      try {
        saved = await this._saveConfigToLovelace(vehCfg, updatedProfiles);
      } catch (e) {
        console.warn("Could not save to Lovelace dashboard config:", e);
      }

      if (saved) {
        this._showToast(successMsg, "success");
      } else {
        try {
          sessionStorage.removeItem(this._getStorageKey("pvc_toast"));
        } catch (e) {}
        this._showToast(`Saved "${profile.name}" (local)`, "success");
      }
    } finally {
      this._setPendingCommand(saveKey, false);
    }
  }

  async _saveConfigToLovelace(vehCfg, updatedProfiles) {
    if (!this.hass || !this.hass.callWS) return false;
    const pathParts = window.location.pathname.split("/").filter(Boolean);
    let urlPath = null;
    if (
      pathParts.length > 0 &&
      pathParts[0] !== "lovelace" &&
      pathParts[0] !== "config"
    ) {
      urlPath = pathParts[0];
    }

    let dashboardConfig = null;
    try {
      dashboardConfig = await this.hass.callWS({
        type: "lovelace/config",
        url_path: urlPath,
      });
    } catch (e) {
      if (urlPath !== null) {
        try {
          dashboardConfig = await this.hass.callWS({
            type: "lovelace/config",
            url_path: null,
          });
          urlPath = null;
        } catch (e2) {}
      }
    }
    if (!dashboardConfig || !dashboardConfig.views) return false;

    let cardFound = false;
    const updateCard = (card) => {
      if (!card || cardFound) return card;
      const cardType = card.type || "";
      const isVehicleCard =
        cardType === "custom:passable-vehicle-card" ||
        cardType === "passable-vehicle-card";
      if (isVehicleCard) {
        if (vehCfg._isMultiItem && Array.isArray(card.vehicles)) {
          const targetVeh = card.vehicles[vehCfg._index];
          if (targetVeh) {
            cardFound = true;
            return {
              ...card,
              vehicles: card.vehicles.map((v, i) =>
                i === vehCfg._index
                  ? { ...v, climate_profiles: updatedProfiles }
                  : v
              ),
            };
          }
        } else {
          const isMatch =
            card.entity === this.config.entity ||
            card.battery_entity === this.config.battery_entity ||
            card.title === this.config.title ||
            (!card.entity && !this.config.entity);
          if (isMatch) {
            cardFound = true;
            return { ...card, climate_profiles: updatedProfiles };
          }
        }
      }
      if (Array.isArray(card.cards)) {
        return { ...card, cards: card.cards.map(updateCard) };
      }
      if (card.card && typeof card.card === "object") {
        return { ...card, card: updateCard(card.card) };
      }
      return card;
    };

    const newViews = dashboardConfig.views.map((view) => {
      const updatedView = { ...view };
      if (Array.isArray(updatedView.cards)) {
        updatedView.cards = updatedView.cards.map(updateCard);
      }
      if (Array.isArray(updatedView.sections)) {
        updatedView.sections = updatedView.sections.map((section) => {
          if (!Array.isArray(section.cards)) return section;
          return { ...section, cards: section.cards.map(updateCard) };
        });
      }
      return updatedView;
    });

    if (!cardFound) return false;

    await this.hass.callWS({
      type: "lovelace/config/save",
      url_path: urlPath,
      config: { ...dashboardConfig, views: newViews },
    });
    return true;
  }

  _startPostClimateCountdown(vehCfg, action = "start") {
    this._clearClimateConfirming(vehCfg.key);
    let seconds = 20;
    this._climateConfirming = {
      ...(this._climateConfirming || {}),
      [vehCfg.key]: { action, secondsLeft: seconds },
    };
    this._countdownTimers[vehCfg.key] = setInterval(() => {
      seconds -= 1;
      if (seconds <= 0) {
        this._clearClimateConfirming(vehCfg.key);
        this._forceUpdate(vehCfg, this._discoverEntities(vehCfg));
      } else {
        this._climateConfirming = {
          ...(this._climateConfirming || {}),
          [vehCfg.key]: { action, secondsLeft: seconds },
        };
      }
    }, 1000);
  }

  async _forceUpdate(vehCfg, entities, ev = null) {
    if (ev) ev.stopPropagation();
    const key = `${vehCfg.key}:refresh`;
    if (this._isCommandPending(key)) return;

    this._fireHaptic("light");
    const deviceId = this._getDeviceId(vehCfg);
    const hasCustom = Boolean(vehCfg.force_update_service);
    const hasKiaUvo = Boolean(this.hass.services?.kia_uvo?.force_update);
    const hasButton = Boolean(entities?.force_refresh);

    if (!hasCustom && !hasKiaUvo && !hasButton) {
      this._showToast("No refresh service configured", "error");
      return;
    }

    this._setPendingCommand(key, true);
    this._showToast("Refreshing vehicle status...", "info", 30000);

    try {
      if (hasCustom) {
        const [domain, service] = vehCfg.force_update_service.split(".");
        await this.hass.callService(domain, service, deviceId ? { device_id: deviceId } : {});
        this._showToast("Force Update Sent", "success");
      } else if (hasKiaUvo) {
        await this.hass.callService(
          "kia_uvo",
          "force_update",
          deviceId ? { device_id: deviceId } : {}
        );
        this._showToast("Vehicle refresh sent", "success");
      } else {
        await this.hass.callService("button", "press", {
          entity_id: entities.force_refresh,
        });
        this._showToast("Vehicle Refresh Pressed", "success");
      }
    } catch (err) {
      this._showToast("Error refreshing vehicle: " + (err?.message || err), "error", 4500);
    } finally {
      this._setPendingCommand(key, false);
    }
  }

  async _handleCalibrationSkip(vehCfg, entities, dailyLimit = 80) {
    const key = `${vehCfg.key}:cal_skip`;
    if (this._isCommandPending(key)) return;
    this._fireHaptic("medium");
    this._setPendingCommand(key, true);
    this._showToast(`Skipping calibration & reverting to ${dailyLimit}%...`, "info", 30000);
    try {
      if (entities.calibration_snooze) {
        await this.hass.callService("input_boolean", "turn_on", {
          entity_id: entities.calibration_snooze,
        });
      }
      if (entities.calibration_active) {
        await this.hass.callService("input_boolean", "turn_off", {
          entity_id: entities.calibration_active,
        });
      }
      if (entities.calibration_limit_script) {
        const [, scriptName] = entities.calibration_limit_script.split(".");
        await this.hass.callService("script", scriptName, {
          ac_limit: dailyLimit,
        });
      } else if (this.hass.services?.kia_uvo?.set_charge_limits) {
        const deviceId = this._getDeviceId(vehCfg);
        const dcLimit =
          parseInt(this.hass.states[entities.dc_limit]?.state, 10) || dailyLimit;
        await this.hass.callService("kia_uvo", "set_charge_limits", {
          ...(deviceId ? { device_id: deviceId } : {}),
          ac_limit: dailyLimit,
          dc_limit: dcLimit,
        });
      } else if (entities.ac_limit) {
        const domain = entities.ac_limit.startsWith("number.")
          ? "number"
          : "input_number";
        await this.hass.callService(domain, "set_value", {
          entity_id: entities.ac_limit,
          value: dailyLimit,
        });
      }
      if (this.hass.services?.script?.intelligent_notification) {
        try {
          await this.hass.callService("script", "intelligent_notification", {
            clear_notification: true,
            tag: "ev9_calibration_charge",
          });
        } catch (_) {}
      }
      this._showToast(`Calibration skipped · AC limit set to ${dailyLimit}%`, "success");
    } catch (err) {
      this._showToast(`Error skipping calibration: ${err?.message || err}`, "error", 4500);
    } finally {
      this._setPendingCommand(key, false);
    }
  }

  async _handleCalibrationUnsnooze(vehCfg, entities) {
    if (!entities.calibration_snooze) return;
    const key = `${vehCfg.key}:cal_unsnooze`;
    if (this._isCommandPending(key)) return;
    this._fireHaptic("light");
    this._setPendingCommand(key, true);
    this._showToast("Resuming calibration for tonight...", "info", 15000);
    try {
      await this.hass.callService("input_boolean", "turn_off", {
        entity_id: entities.calibration_snooze,
      });
      this._showToast("Calibration resumed for tonight", "success");
    } catch (err) {
      this._showToast(`Error resuming calibration: ${err?.message || err}`, "error", 4500);
    } finally {
      this._setPendingCommand(key, false);
    }
  }

  async _handleToggleCalibrationAutomation(vehCfg, entities, ev) {
    if (!entities.calibration_automation) return;
    const key = `${vehCfg.key}:cal_auto`;
    if (this._isCommandPending(key)) return;
    this._fireHaptic("light");
    const targetOn =
      typeof ev?.target?.checked === "boolean"
        ? ev.target.checked
        : this.hass.states[entities.calibration_automation]?.state !== "on";
    this._setPendingCommand(key, true);
    this._showToast(
      targetOn ? "Enabling monthly calibration..." : "Pausing monthly calibration...",
      "info",
      15000
    );
    try {
      await this.hass.callService(
        "automation",
        targetOn ? "turn_on" : "turn_off",
        { entity_id: entities.calibration_automation }
      );
      this._showToast(
        targetOn ? "Monthly calibration enabled" : "Monthly calibration paused",
        "success"
      );
    } catch (err) {
      this._showToast(`Error updating calibration: ${err?.message || err}`, "error", 4500);
    } finally {
      this._setPendingCommand(key, false);
    }
  }

  async _handleChargeAction(vehCfg, entities, action) {
    const startKey = `${vehCfg.key}:charge_start`;
    const stopKey = `${vehCfg.key}:charge_stop`;
    if (this._isCommandPending(startKey) || this._isCommandPending(stopKey)) return;

    this._fireHaptic("medium");
    const serviceKey =
      action === "start" ? "start_charge_service" : "stop_charge_service";
    const deviceId = this._getDeviceId(vehCfg);
    const hasCustom = Boolean(vehCfg[serviceKey]);
    const hasKiaUvo = Boolean(this.hass.services?.kia_uvo?.[`${action}_charge`]);
    const hasSwitch = Boolean(entities?.charging_switch);

    if (!hasCustom && !hasKiaUvo && !hasSwitch) {
      this._showToast(`No charge ${action} service configured`, "error");
      return;
    }

    const activeKey = action === "start" ? startKey : stopKey;
    this._setPendingCommand(activeKey, true);
    this._showToast(
      action === "start"
        ? "Sending Start Charging command..."
        : "Sending Stop Charging command...",
      "info",
      30000
    );

    try {
      if (hasCustom) {
        const [domain, service] = vehCfg[serviceKey].split(".");
        await this.hass.callService(domain, service, deviceId ? { device_id: deviceId } : {});
      } else if (hasKiaUvo) {
        await this.hass.callService(
          "kia_uvo",
          `${action}_charge`,
          deviceId ? { device_id: deviceId } : {}
        );
      } else {
        await this.hass.callService(
          "switch",
          action === "start" ? "turn_on" : "turn_off",
          { entity_id: entities.charging_switch }
        );
      }
      this._showToast(
        action === "start" ? "Charge start command sent" : "Charge stop command sent",
        "success"
      );
    } catch (err) {
      this._showToast(
        `Error ${action === "start" ? "starting" : "stopping"} charge: ${err?.message || err}`,
        "error",
        4500
      );
    } finally {
      this._setPendingCommand(activeKey, false);
    }
  }

  // =========================================================================
  // RENDERING: SUMMARY CARD & TILE
  // =========================================================================

  _renderSummaryStrip(snapshots) {
    if (this.config?.show_summary_strip === false || snapshots.length === 0) {
      return "";
    }
    const primary = snapshots[0];
    const anyCharging = snapshots.some((s) => s.isCharging);
    const anyDriving = snapshots.some((s) => s.isEngineOn);
    const anyClimate = snapshots.some((s) => s.isClimateOn);
    const anyAlert = snapshots.some((s) => s.hasAlert);

    const toneClass = anyCharging
      ? "charging"
      : anyDriving
      ? "driving"
      : anyClimate
      ? "climate"
      : anyAlert
      ? "alert"
      : primary.isPlugged
      ? "plugged"
      : "idle";

    let leftLabel = primary.statusLabel;
    if (snapshots.length > 1) {
      const chargingCount = snapshots.filter((s) => s.isCharging).length;
      const alertCount = snapshots.filter((s) => s.hasAlert).length;
      leftLabel =
        chargingCount > 0
          ? `${chargingCount} Charging`
          : anyDriving
          ? "Vehicle Active"
          : alertCount > 0
          ? `${alertCount} Attention`
          : `${snapshots.length} Vehicles Ready`;
    }

    const showQuickLock = snapshots.length === 1 && primary.hasLock;

    return html`
      <div
        class="vehicle-summary-strip ${toneClass}"
        @click=${() => this._openModal(0, "overview")}
        title="Tap to open Vehicle Command Center"
      >
        <ha-ripple></ha-ripple>
        <div class="summary-strip-left">
          <span class="summary-status-dot ${toneClass}"></span>
          <span class="summary-status-label">${leftLabel}</span>
          ${primary.locationLabel
            ? html`
                <span class="summary-sep">•</span>
                <button
                  type="button"
                  class="summary-meta-pill clickable ${primary.isAway ? "away" : "home"}"
                  @click=${(e) => this._openLocationModal(primary.idx, e)}
                  title="View ${primary.vehCfg.title} location on map"
                >
                  <ha-ripple></ha-ripple>
                  <ha-icon icon="${primary.locationIcon}"></ha-icon>
                  <span>${primary.locationLabel}</span>
                </button>
              `
            : ""}
        </div>

        <div class="summary-strip-right">
          ${primary.relativeTime && primary.relativeTime !== "Never"
            ? html`<span class="summary-updated-text">${primary.relativeTime}</span>`
            : ""}
          ${showQuickLock
            ? (() => {
                const lockPending = this._pendingCommands?.[`lock:${primary.entities.lock}`];
                return html`
                  <button
                    type="button"
                    class="strip-circle-btn ${primary.isLocked ? "locked" : "unlocked"} ${lockPending ? "is-pending" : ""}"
                    ?disabled=${Boolean(lockPending)}
                    @click=${(e) => this._toggleLock(primary.entities.lock, e)}
                    title="${lockPending ? (lockPending === "lock" ? "Sending lock command..." : "Sending unlock command...") : (primary.isLocked ? "Locked — tap to unlock" : "Unlocked — tap to lock")}"
                  >
                    <ha-icon
                      icon="${lockPending ? "mdi:loading" : (primary.isLocked ? "mdi:lock" : "mdi:lock-open-variant")}"
                      class="${lockPending ? "spin-fast" : ""}"
                      style="--mdc-icon-size:15px;"
                    ></ha-icon>
                  </button>
                `;
              })()
            : ""}
          ${this.config?.show_stats_button !== false
            ? html`
                <button
                  type="button"
                  class="strip-circle-btn"
                  @click=${(e) =>
                    this._handleStatsButtonClick(
                      snapshots.length > 1 ? "all" : 0,
                      "driving",
                      e
                    )}
                  title="Open Vehicle Stats"
                  aria-label="Open Vehicle Stats"
                >
                  <ha-icon icon="mdi:chart-line" style="--mdc-icon-size:15px;"></ha-icon>
                </button>
              `
            : ""}
          <button
            type="button"
            class="strip-circle-btn"
            @click=${(e) => this._openModal(0, "overview", e)}
            title="Open Vehicle Command Center"
          >
            <ha-icon icon="mdi:tune-variant" style="--mdc-icon-size:15px;"></ha-icon>
          </button>
        </div>
      </div>
    `;
  }

  _renderRingMiniGauge(pct, valueText, subText, color) {
    const r = 17;
    const c = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(100, pct));
    const dash = (clamped / 100) * c;
    return html`
      <div class="summary-ring-item">
        <div class="summary-ring-wrap">
          ${svg`
            <svg class="summary-ring-svg" viewBox="0 0 42 42">
              <circle
                cx="21"
                cy="21"
                r="${r}"
                fill="none"
                stroke="var(--m3-surface-highest)"
                stroke-width="3.4"
              ></circle>
              <circle
                cx="21"
                cy="21"
                r="${r}"
                fill="none"
                stroke="${color}"
                stroke-width="3.4"
                stroke-linecap="round"
                stroke-opacity="${clamped > 0 ? 1 : 0}"
                stroke-dasharray="${dash.toFixed(1)} ${c.toFixed(1)}"
              ></circle>
            </svg>
          `}
          <span class="summary-ring-val">${valueText}</span>
        </div>
        <span class="summary-ring-label">${subText}</span>
      </div>
    `;
  }

  _renderVehicleTile(snap) {
    const { vehCfg, entities } = snap;
    const layout = this.config?.layout === "rings" ? "rings" : "hero";
    const thumbUrl = vehCfg.summary_image || vehCfg.image || "";
    const batColor = this._getBatteryColor(snap.batteryLevel);
    const isPopupDetail = this.config?.detail_mode === "popup";
    const isTrayExpanded = !isPopupDetail && Boolean(this._expandedTelemetryKeys?.[vehCfg.key]);

    const chips = [];
    if (snap.isEngineOn) {
      chips.push({ severity: 1, cls: "driving", icon: "mdi:engine", label: "On", shortLabel: "On" });
    }
    if (snap.hasLock && !snap.isLocked) {
      chips.push({ severity: 2, cls: "warning", icon: "mdi:lock-open-variant-outline", label: "Unlocked", shortLabel: "Unlk" });
    }
    if (snap.openClosures.length > 0) {
      const label =
        snap.openClosures.length === 1
          ? `${snap.openClosures[0].short} Open`
          : `${snap.openClosures.length} Open`;
      chips.push({ severity: 3, cls: "danger", icon: "mdi:car-door", label, shortLabel: label });
    }
    if (snap.tpmsWarn) {
      chips.push({ severity: 3, cls: "danger", icon: "mdi:car-tire-alert", label: "TPMS", shortLabel: "TPMS" });
    }
    if (snap.hasDtcAlert) {
      chips.push({ severity: 3, cls: "danger", icon: "mdi:alert-circle-outline", label: `DTC ${snap.dtcCount}`, shortLabel: `DTC ${snap.dtcCount}` });
    }
    if (snap.isCharging && snap.chargePowerKw > 0.05) {
      const kwLabel = `${snap.chargePowerKw.toFixed(1)} kW`;
      chips.push({ severity: 1, cls: "success", icon: "mdi:lightning-bolt", label: kwLabel, shortLabel: kwLabel });
    }
    if (vehCfg.fuel_type !== "ice" && this._isGridOutageActive()) {
      const breakerState = entities.evse_breaker ? this.hass?.states?.[entities.evse_breaker]?.state : null;
      if (breakerState === "off") {
        chips.push({
          severity: 3,
          cls: "warning",
          icon: "mdi:transmission-tower-off",
          label: "Outage · Charger Shed",
          shortLabel: "EVSE Shed",
          title: "Grid outage active — EV charger circuit shed by SPAN",
        });
      } else if (snap.isPlugged && !snap.isCharging) {
        chips.push({
          severity: 2,
          cls: "warning",
          icon: "mdi:transmission-tower-off",
          label: "Outage · Charging Paused",
          shortLabel: "Outage",
          title: "Grid outage active — EV charging paused to preserve home battery",
        });
      }
    }
    if (snap.calibration?.isActive) {
      chips.push({
        severity: 2,
        cls: "info clickable",
        icon: "mdi:battery-sync",
        label: "Calibrating 100%",
        shortLabel: "Cal 100%",
        title: "Monthly 100% battery calibration active — tap to view Charge tab",
        onClick: (e) => {
          if (e) e.stopPropagation();
          this._openModal(snap.idx, "charging", e);
        },
      });
    }
    if (snap.isClimateOn) {
      const climLabel = `${snap.climateTemp}°F`;
      chips.push({ severity: 1, cls: "info", icon: "mdi:fan", label: climLabel, shortLabel: climLabel });
    }
    if (this._getVehicles().length > 1 && snap.locationLabel) {
      chips.push({
        severity: 0,
        cls: `location clickable ${snap.isAway ? "away" : ""}`,
        icon: snap.locationIcon,
        label: snap.locationLabel,
        shortLabel: snap.locationLabel,
        title: `View ${vehCfg.title} on map`,
        onClick: (e) => this._openLocationModal(snap.idx, e),
      });
    }
    chips.sort((a, b) => b.severity - a.severity);

    const alertMode = String(this.config?.alert_layout || "auto").toLowerCase();
    const alertLayout = ["strip", "compact", "badge"].includes(alertMode)
      ? alertMode
      : (this.config?.detail_mode === "popup" ? "compact" : "strip");

    const renderChip = (ch, extraCls = "", useShort = false) => ch.onClick
      ? html`<button
          type="button"
          class="zone-inline-chip ${ch.cls} ${extraCls}"
          @click=${ch.onClick}
          title="${ch.title || ch.label}"
        >
          ${ch.icon ? html`<ha-icon icon="${ch.icon}" style="--mdc-icon-size:11px;"></ha-icon>` : ""}
          <span>${useShort ? (ch.shortLabel || ch.label) : ch.label}</span>
        </button>`
      : html`<span class="zone-inline-chip ${ch.cls} ${extraCls}" title="${ch.title || ch.label}">
          ${ch.icon ? html`<ha-icon icon="${ch.icon}" style="--mdc-icon-size:11px;"></ha-icon>` : ""}
          <span>${useShort ? (ch.shortLabel || ch.label) : ch.label}</span>
        </span>`;

    const topChip = chips[0] || null;
    const alertOnlyChips = chips.filter((ch) => ch.severity >= 2);
    const badgeTarget = alertOnlyChips.length > 0 ? alertOnlyChips : (chips.length > 0 && alertLayout === "badge" ? chips : []);
    const badgeTop = badgeTarget[0] || null;
    const badgeCls = badgeTop
      ? (badgeTop.cls.includes("danger") ? "danger" : (badgeTop.cls.includes("warning") ? "warning" : (badgeTop.cls.includes("info") ? "info" : "neutral")))
      : "neutral";
    const badgeTitle = chips.map((ch) => ch.label).join(" • ");
    const badgeText = badgeTarget.length > 1 ? String(badgeTarget.length) : "!";

    let subText = snap.closures.length > 0 ? "All Closed" : "Standby";
    if (snap.isCharging) {
      subText =
        snap.chargeEta !== "--"
          ? `${snap.chargeEta} left${snap.acLimit ? ` to ${Math.round(snap.acLimit)}%` : ""}`
          : "Charging active";
    } else if (snap.isEngineOn) {
      subText = snap.locationLabel ? `Active · ${snap.locationLabel}` : "Vehicle active";
    } else if (snap.isClimateOn) {
      subText = `Cabin preconditioning${snap.locationLabel ? ` · ${snap.locationLabel}` : ""}`;
    } else if (snap.isPlugged) {
      subText = `Plugged${snap.acLimit ? ` · Limit ${Math.round(snap.acLimit)}%` : ""}`;
    } else if (snap.locationLabel) {
      subText = `${subText} · ${snap.locationLabel}`;
    }

    const hasQuickTrayData =
      snap.auxBattery !== null ||
      snap.odoVal !== null ||
      entities.tire_pressure ||
      snap.evseAmps !== null;

    const trayPillLabel =
      snap.auxBattery !== null ? `12V ${Math.round(snap.auxBattery)}%` : "Info";

    const stateClass =
      snap.stateTone === "charging"
        ? "active-charging"
        : snap.stateTone === "driving"
        ? "active-driving"
        : snap.stateTone === "climate"
        ? "active-climate"
        : snap.stateTone === "alert"
        ? "state-alert"
        : "";

    const rangePct =
      typeof snap.rangeVal === "number" && snap.rangeMax > 0
        ? (snap.rangeVal / snap.rangeMax) * 100
        : 0;

    return html`
      <div
        class="vehicle-zone-card ${stateClass}"
        @click=${() => this._openModal(snap.idx, "overview")}
        title="Tap to open ${vehCfg.title} Command Center"
      >
        <ha-ripple></ha-ripple>
        ${this._renderSparklineSvg(vehCfg.key, batColor)}

        <div class="vehicle-zone-header">
          <div class="vehicle-zone-identity">
            ${thumbUrl
              ? html`
                  <div class="vehicle-thumb-wrap ${stateClass}">
                    <img
                      src="${thumbUrl}"
                      alt="${vehCfg.title}"
                      class="vehicle-thumb-img"
                    />
                    ${badgeTop && alertLayout === "badge"
                      ? html`<span class="icon-corner-badge ${badgeCls}" title="${badgeTitle}">${badgeText}</span>`
                      : badgeTop && alertLayout === "compact"
                      ? html`<span class="icon-corner-badge narrow-fallback ${badgeCls}" title="${badgeTitle}">${badgeText}</span>`
                      : ""}
                  </div>
                `
              : html`
                  <div class="vehicle-icon-wrap ${stateClass}">
                    <ha-icon
                      icon="${vehCfg.icon || "mdi:car-electric"}"
                      class="${snap.isCharging || snap.isEngineOn ? "pulse-icon" : ""}"
                    ></ha-icon>
                    ${badgeTop && alertLayout === "badge"
                      ? html`<span class="icon-corner-badge ${badgeCls}" title="${badgeTitle}">${badgeText}</span>`
                      : badgeTop && alertLayout === "compact"
                      ? html`<span class="icon-corner-badge narrow-fallback ${badgeCls}" title="${badgeTitle}">${badgeText}</span>`
                      : ""}
                  </div>
                `}

            <div class="vehicle-zone-title-wrap">
              <div class="vehicle-zone-title-row">
                <h3 class="vehicle-zone-title">${vehCfg.title}</h3>
                ${alertLayout === "compact" && topChip
                  ? html`
                      ${renderChip(topChip, "compact-inline", true)}
                      ${chips.length > 1
                        ? html`<span class="zone-inline-chip neutral compact-inline" title="${badgeTitle}">+${chips.length - 1}</span>`
                        : ""}
                    `
                  : ""}
              </div>

              <div class="vehicle-zone-subtitle">
                <span class="vehicle-sub-inline ${stateClass}">
                  ${snap.isClimateOn
                    ? html`<ha-icon icon="mdi:fan" class="spin-icon"></ha-icon>`
                    : snap.isCharging
                    ? html`<ha-icon icon="mdi:lightning-bolt" class="pulse-icon"></ha-icon>`
                    : snap.isEngineOn
                    ? html`<ha-icon icon="mdi:engine" class="pulse-icon"></ha-icon>`
                    : ""}
                  <span class="sub-truncate">${subText}</span>
                </span>

                ${layout === "hero" && hasQuickTrayData
                  ? html`
                      <span class="summary-sep">•</span>
                      <button
                        type="button"
                        class="vehicle-inline-tray-btn ${isTrayExpanded ? "open" : ""}"
                        @click=${(e) => this._toggleTelemetryTray(vehCfg.key, e)}
                        title="Tap to ${isPopupDetail ? "open popup for" : (isTrayExpanded ? "hide" : "show")} vehicle telemetry"
                      >
                        <span>${trayPillLabel}</span>
                        <ha-icon
                          icon="${isPopupDetail ? "mdi:chevron-right" : (isTrayExpanded ? "mdi:chevron-up" : "mdi:chevron-down")}"
                        ></ha-icon>
                      </button>
                    `
                  : ""}
              </div>
            </div>
          </div>

          ${layout === "rings"
            ? html`
                <div class="summary-rings-pair">
                  ${this._renderRingMiniGauge(
                    snap.batteryLevel,
                    `${snap.batteryLevel}%`,
                    vehCfg.fuel_type === "ice" ? "Fuel" : "Battery",
                    batColor
                  )}
                  ${this._renderRingMiniGauge(
                    rangePct,
                    `${snap.rangeVal}`,
                    snap.rangeUnit,
                    "var(--m3-info)"
                  )}
                </div>
              `
            : html`
                <div class="vehicle-zone-primary">
                  <div
                    class="vehicle-primary-val"
                    style="${snap.hasLowBattery ? "color: var(--m3-danger);" : ""}"
                  >
                    ${snap.batteryLevel}%
                  </div>
                  <div class="vehicle-primary-sub">
                    <span class="vehicle-range-val">${snap.rangeVal} ${snap.rangeUnit}</span>
                    ${snap.isPlugged
                      ? html`
                          <span class="summary-sep">•</span>
                          <span
                            class="vehicle-plug-inline ${snap.isCharging ? "charging" : "plugged"}"
                          >
                            ${snap.isCharging ? "⚡" : "Plug"}
                          </span>
                        `
                      : ""}
                  </div>
                </div>
              `}
        </div>

        ${alertLayout === "strip" && chips.length > 0
          ? html`
              <div class="unit-alert-strip" @click=${(e) => e.stopPropagation()}>
                ${chips.map((ch) => renderChip(ch))}
              </div>
            `
          : ""}

        ${layout === "hero" && isTrayExpanded
          ? html`
              <div class="vehicle-telemetry-tray" @click=${(e) => e.stopPropagation()}>
                ${snap.odoVal !== null
                  ? html`
                      <div
                        class="telemetry-mini-card"
                        @click=${(e) => this._moreInfo(entities.odometer, e)}
                      >
                        <ha-ripple></ha-ripple>
                        <span class="t-mini-label">Odo</span>
                        <span class="t-mini-val">
                          ${snap.odoVal >= 1000
                            ? `${(snap.odoVal / 1000).toFixed(1)}k`
                            : Math.round(snap.odoVal)}
                        </span>
                      </div>
                    `
                  : ""}
                ${entities.tire_pressure
                  ? html`
                      <div
                        class="telemetry-mini-card"
                        @click=${(e) => this._moreInfo(entities.tire_pressure, e)}
                      >
                        <ha-ripple></ha-ripple>
                        <span class="t-mini-label">TPMS</span>
                        <span
                          class="t-mini-val ${snap.tpmsWarn ? "tone-danger" : "tone-good"}"
                        >
                          ${snap.tpmsWarn ? "Warn" : "OK"}
                        </span>
                      </div>
                    `
                  : ""}
                ${snap.evseAmps !== null
                  ? html`
                      <div
                        class="telemetry-mini-card"
                        @click=${(e) => this._moreInfo(entities.evse_current, e)}
                      >
                        <ha-ripple></ha-ripple>
                        <span class="t-mini-label">EVSE</span>
                        <span class="t-mini-val">${Math.round(snap.evseAmps)}A</span>
                      </div>
                    `
                  : snap.nextServiceVal !== null
                  ? html`
                      <div
                        class="telemetry-mini-card"
                        @click=${(e) => this._moreInfo(entities.next_service, e)}
                      >
                        <ha-ripple></ha-ripple>
                        <span class="t-mini-label">Service</span>
                        <span class="t-mini-val">
                          ${snap.odoVal !== null && snap.nextServiceVal > snap.odoVal
                            ? `${Math.round(snap.nextServiceVal - snap.odoVal).toLocaleString()} ${snap.odoUnit}`
                            : `${Math.round(snap.nextServiceVal).toLocaleString()} ${snap.odoUnit}`}
                        </span>
                      </div>
                    `
                  : ""}
                ${entities.odometer && entities.evse_energy && vehCfg.fuel_type !== "ice"
                  ? (() => {
                      const cacheKey = `${vehCfg.key}::month`;
                      const mStats = this._statsCache?.[cacheKey];
                      const inFlight = this._statsInFlight?.has(cacheKey);
                      const effPrimary = mStats?.efficiency?.distPerKwh;
                      const effFallback = mStats?.efficiency?.prevDistPerKwh;
                      const effShown = effPrimary != null ? effPrimary : effFallback;
                      const isPrev = effPrimary == null && effFallback != null;
                      const effUnit = snap.odoUnit === "km" ? "km/kWh" : "mi/kWh";
                      const tooltip = mStats
                        ? `${isPrev ? `${mStats.prevLabel}` : "This Month"}: ${
                            effShown != null ? `${effShown.toFixed(2)} ${effUnit}` : "Collecting data"
                          } — tap for Vehicle Stats`
                        : "Monthly wall-to-wheel efficiency — tap for Vehicle Stats";
                      return html`
                        <div
                          class="telemetry-mini-card"
                          @click=${(e) => this._handleStatsButtonClick(snap.idx, "efficiency", e)}
                          title="${tooltip}"
                        >
                          <ha-ripple></ha-ripple>
                          <span class="t-mini-label">${effUnit}</span>
                          <span class="t-mini-val ${effShown != null ? "tone-accent" : ""}">
                            ${effShown != null
                              ? effShown.toFixed(1)
                              : inFlight
                              ? "…"
                              : "--"}
                          </span>
                        </div>
                      `;
                    })()
                  : ""}
              </div>
            `
          : ""}

        <div class="tile-hairline">
          <div
            class="tile-hairline-fill ${snap.isCharging ? "charging-shimmer" : ""}"
            style="width:${snap.batteryLevel}%; background:${batColor};"
          ></div>
          <div class="tile-hairline-rest"></div>
          ${snap.acLimit !== null
            ? html`<div
                class="tile-hairline-limit"
                style="left:${Math.max(0, Math.min(100, snap.acLimit))}%;"
                title="AC Charge Limit: ${Math.round(snap.acLimit)}%"
              ></div>`
            : ""}
        </div>
      </div>
    `;
  }

  _renderFooterStrip(snapshots) {
    if (this.config?.show_footer_strip === false || snapshots.length === 0) {
      return "";
    }
    const primary = snapshots[0];
    const chargeTabLabel =
      primary.vehCfg.fuel_type === "ice" ? "Fuel" : "Charge";

    return html`
      <div class="vehicle-footer-strip">
        <div class="footer-chips">
          ${primary.hasLock
            ? (() => {
                const lockPending = this._pendingCommands?.[`lock:${primary.entities.lock}`];
                return html`
                  <button
                    type="button"
                    class="footer-chip ${primary.isLocked ? "" : "warning"} ${lockPending ? "is-pending" : ""}"
                    ?disabled=${Boolean(lockPending)}
                    @click=${(e) => this._toggleLock(primary.entities.lock, e)}
                  >
                    <ha-icon
                      icon="${lockPending ? "mdi:loading" : (primary.isLocked ? "mdi:lock" : "mdi:lock-open-variant")}"
                      class="${lockPending ? "spin-fast" : ""}"
                      style="--mdc-icon-size:13px;"
                    ></ha-icon>
                    <span>
                      ${lockPending === "lock"
                        ? "Locking..."
                        : lockPending === "unlock"
                        ? "Unlocking..."
                        : primary.isLocked
                        ? "Locked"
                        : "Unlocked"}
                    </span>
                  </button>
                `;
              })()
            : ""}
          <button
            type="button"
            class="footer-chip ${primary.isClimateOn ? "info" : ""}"
            @click=${(e) => this._openModal(0, "controls", e)}
          >
            <ha-icon
              icon="mdi:fan"
              class="${primary.isClimateOn ? "spin-icon" : ""}"
              style="--mdc-icon-size:13px;"
            ></ha-icon>
            <span>
              ${primary.isClimateOn ? `Climate ${primary.climateTemp}°` : "Climate"}
            </span>
          </button>
          <button
            type="button"
            class="footer-chip ${primary.isCharging ? "success" : ""}"
            @click=${(e) => this._openModal(0, "charging", e)}
          >
            <ha-icon
              icon="${primary.vehCfg.fuel_type === "ice" ? "mdi:gas-station" : "mdi:lightning-bolt"}"
              style="--mdc-icon-size:13px;"
            ></ha-icon>
            <span>
              ${primary.isCharging && primary.chargePowerKw > 0.05
                ? `${primary.chargePowerKw.toFixed(1)} kW`
                : primary.acLimit !== null
                ? `Limit ${Math.round(primary.acLimit)}%`
                : chargeTabLabel}
            </span>
          </button>
        </div>

        <button
          type="button"
          class="footer-command-link"
          @click=${(e) => this._openModal(0, "overview", e)}
          title="Open Vehicle Command Center"
          aria-label="Open Vehicle Command Center"
        >
          Controls ›
        </button>
      </div>
    `;
  }

  // =========================================================================
  // RENDERING: 4-TAB COMMAND CENTER VIEWS
  // =========================================================================

  _renderOverviewTab(snap) {
    const { vehCfg, entities } = snap;
    const batColor = this._getBatteryColor(snap.batteryLevel);
    const radius = 36;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (snap.batteryLevel / 100) * circumference;

    let animDuration = 2.0;
    if (snap.chargePowerKw > 0) {
      if (snap.chargePowerKw < 10) animDuration = 3.0;
      else if (snap.chargePowerKw < 50) animDuration = 1.5;
      else if (snap.chargePowerKw < 100) animDuration = 0.8;
      else animDuration = 0.5;
    }
    const animStyle = `animation-duration: ${animDuration}s`;
    const tempColor = this._getTempColor(snap.climateTemp);
    const imageUrl = vehCfg.image || "";

    let doorSummary = "Closed";
    let doorIcon = "mdi:shield-check";
    let doorColorClass = "closed";
    if (snap.closures.length > 0 && snap.openClosures.length === 0) {
      doorSummary = "All Closed";
      doorIcon = "mdi:check-circle-outline";
      doorColorClass = "closed";
    } else if (snap.openClosures.length === 1) {
      doorSummary = `${snap.openClosures[0].name} Open`;
      doorIcon = snap.openClosures[0].icon;
      doorColorClass = "open";
    } else if (snap.openClosures.length > 1) {
      doorSummary = `${snap.openClosures.length} Doors Open`;
      doorIcon = "mdi:car-door-lock-open";
      doorColorClass = "open";
    }

    const nextServiceDisplay = (() => {
      if (snap.nextServiceVal === null) return { val: "--", sub: "No sensor" };
      if (snap.odoVal !== null && snap.nextServiceVal > snap.odoVal) {
        return {
          val: Math.round(snap.nextServiceVal - snap.odoVal).toLocaleString(),
          sub: `${snap.odoUnit} remaining`,
        };
      }
      return {
        val: Math.round(snap.nextServiceVal).toLocaleString(),
        sub: `${snap.odoUnit} remaining`,
      };
    })();

    return html`
      <div class="view-container overview ${this._animDirection}">
        <div class="viz-container ${snap.isEngineOn ? "engine-active" : ""}">
          ${snap.isCharging
            ? html`
                <div class="charging-effect">
                  <div class="charge-beam b1" style="${animStyle}"></div>
                  <div
                    class="charge-beam b2"
                    style="${animStyle}; animation-delay: 0.2s"
                  ></div>
                  <div
                    class="charge-beam b3"
                    style="${animStyle}; animation-delay: 0.5s"
                  ></div>
                </div>
              `
            : ""}
          ${snap.isClimateOn
            ? html`
                <div class="climate-flow-container">
                  <div class="flow-stream s1"></div>
                  <div class="flow-stream s2"></div>
                  <div class="flow-stream s3"></div>
                </div>
              `
            : ""}
          ${snap.isEngineOn
            ? html`
                <div class="engine-motion-container">
                  <div class="motion-streak m1"></div>
                  <div class="motion-streak m2"></div>
                </div>
              `
            : ""}

          <div class="car-image-wrapper">
            ${imageUrl
              ? html`<img
                  src="${imageUrl}"
                  alt="${vehCfg.title}"
                  class="car-img"
                  @error=${(e) => (e.target.style.display = "none")}
                />`
              : html`<ha-icon
                  icon="${vehCfg.fuel_type === "ice" ? "mdi:car-side" : "mdi:car-electric"}"
                  class="fallback-icon"
                ></ha-icon>`}
          </div>

          ${snap.closures.length > 0
            ? html`
                <div
                  class="door-overlay top-left ${doorColorClass}"
                  @click=${() => this._navigate("health")}
                >
                  <ha-ripple></ha-ripple>
                  <ha-icon icon="${doorIcon}"></ha-icon>
                  <span>${doorSummary}</span>
                </div>
              `
            : ""}

          ${snap.hasLock
            ? (() => {
                const lockPending = this._pendingCommands?.[`lock:${entities.lock}`];
                return html`
                  <button
                    type="button"
                    class="overlay-icon top-right ${lockPending ? "is-pending" : ""}"
                    ?disabled=${Boolean(lockPending)}
                    @click=${(e) => this._toggleLock(entities.lock, e)}
                    title="${lockPending ? (lockPending === "lock" ? "Sending lock command..." : "Sending unlock command...") : (snap.isLocked ? "Unlock Vehicle" : "Lock Vehicle")}"
                  >
                    <ha-ripple></ha-ripple>
                    <ha-icon
                      icon="${lockPending ? "mdi:loading" : (snap.isLocked ? "mdi:lock" : "mdi:lock-open-variant")}"
                      class="${lockPending ? "spin-fast" : ""}"
                      style="color: ${lockPending ? "var(--m3-info)" : (snap.isLocked ? "var(--m3-good)" : "var(--m3-danger)")};"
                    ></ha-icon>
                  </button>
                `;
              })()
            : ""}

          ${(() => {
            const isRefreshing = this._isCommandPending(`${vehCfg.key}:refresh`);
            return html`
              <button
                type="button"
                class="overlay-icon bottom-right ${isRefreshing ? "is-pending" : ""}"
                ?disabled=${isRefreshing}
                @click=${(e) => this._forceUpdate(vehCfg, entities, e)}
                title="${isRefreshing ? "Refreshing Vehicle Status..." : "Refresh Vehicle Status"}"
              >
                <ha-ripple></ha-ripple>
                <ha-icon
                  icon="mdi:refresh"
                  class="${isRefreshing ? "spin-fast" : ""}"
                ></ha-icon>
              </button>
            `;
          })()}

          ${snap.isPlugged
            ? html`
                <div
                  class="overlay-icon bottom-left ${snap.isCharging ? "pulse-charge" : ""}"
                  title="${snap.isCharging ? "Actively Charging" : "Plugged In"}"
                >
                  <ha-icon
                    icon="mdi:power-plug"
                    style="color: ${snap.isCharging ? "var(--m3-good)" : "var(--m3-on-surface)"};"
                  ></ha-icon>
                </div>
              `
            : ""}

          ${snap.isClimateOn
            ? html`
                <div
                  class="climate-bubble"
                  style="color: ${tempColor}; border-color: ${tempColor};"
                >
                  <ha-icon icon="mdi:thermometer"></ha-icon>
                  <span>${snap.climateTemp}°F</span>
                </div>
              `
            : ""}

          ${entities.battery
            ? html`
                <div
                  class="battery-ring-container"
                  @click=${(e) => this._moreInfo(entities.battery, e)}
                  title="Tap for battery history"
                >
                  <ha-ripple></ha-ripple>
                  ${svg`
                    <svg class="battery-ring" viewBox="0 0 100 100">
                      <circle class="ring-bg" cx="50" cy="50" r="${radius}"></circle>
                      <circle
                        class="ring-progress"
                        cx="50"
                        cy="50"
                        r="${radius}"
                        stroke="${batColor}"
                        stroke-dasharray="${circumference}"
                        stroke-dashoffset="${offset}"
                      ></circle>
                    </svg>
                  `}
                  <div class="battery-ring-content">
                    ${snap.isCharging
                      ? html`<ha-icon
                          icon="mdi:lightning-bolt"
                          class="ring-charge-icon"
                        ></ha-icon>`
                      : ""}
                    <span class="ring-val">${snap.batteryLevel}%</span>
                    <span class="ring-range">${snap.rangeVal} ${snap.rangeUnit}</span>
                  </div>
                </div>
              `
            : ""}
        </div>

        <div class="vehicle-kpi-grid">
          <div
            class="vehicle-kpi-card clickable"
            @click=${(e) => this._moreInfo(entities.aux_battery || entities.battery, e)}
          >
            <ha-ripple></ha-ripple>
            <span class="kpi-label">12V AUX</span>
            <span
              class="kpi-val ${snap.auxBattery !== null && snap.auxBattery < 60 ? "warn" : "good"}"
            >
              ${snap.auxBattery !== null ? `${Math.round(snap.auxBattery)}%` : "--"}
            </span>
            <span class="kpi-sub">
              ${snap.auxBattery === null
                ? "No sensor"
                : snap.auxBattery < 60
                ? "Low"
                : "Healthy"}
            </span>
          </div>

          <div
            class="vehicle-kpi-card clickable"
            @click=${(e) => this._moreInfo(entities.odometer, e)}
          >
            <ha-ripple></ha-ripple>
            <span class="kpi-label">ODOMETER</span>
            <span class="kpi-val">
              ${snap.odoVal !== null ? Math.floor(snap.odoVal).toLocaleString() : "--"}
            </span>
            <span class="kpi-sub">${snap.odoUnit}</span>
          </div>

          <div
            class="vehicle-kpi-card clickable"
            @click=${(e) => this._moreInfo(entities.tire_pressure, e)}
          >
            <ha-ripple></ha-ripple>
            <span class="kpi-label">TIRE PRESSURE</span>
            <span class="kpi-val ${snap.tpmsWarn ? "danger" : "good"}">
              ${entities.tire_pressure ? (snap.tpmsWarn ? "Warning" : "OK") : "--"}
            </span>
            <span class="kpi-sub">
              ${entities.tire_pressure ? "TPMS Monitor" : "No sensor"}
            </span>
          </div>

          <div
            class="vehicle-kpi-card clickable"
            @click=${(e) => this._moreInfo(entities.next_service, e)}
          >
            <ha-ripple></ha-ripple>
            <span class="kpi-label">NEXT SERVICE</span>
            <span class="kpi-val">${nextServiceDisplay.val}</span>
            <span class="kpi-sub">${nextServiceDisplay.sub}</span>
          </div>
        </div>

        ${this._renderLocationSection(snap)}

        <div class="passable-section-card quick-actions-banner">
          <div>
            <div class="passable-section-title">Quick Actions</div>
            <div class="quick-actions-sub">
              Updated ${snap.relativeTime}
              ${snap.locationLabel ? ` • ${snap.locationLabel}` : ""}
            </div>
          </div>
          <div class="quick-actions-btns">
            <button
              type="button"
              class="pill-nav-btn"
              @click=${() => this._navigate("controls")}
            >
              Precondition
            </button>
            <button
              type="button"
              class="pill-nav-btn primary"
              @click=${() => this._navigate("charging")}
            >
              ${vehCfg.fuel_type === "ice" ? "Fuel Info" : "Manage Charge"}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  _renderLocationSection(snap) {
    const { vehCfg, entities } = snap;
    if (!entities.location && !snap.locationLabel && !snap.hasLocationCoords) {
      return html``;
    }
    const isExpanded = this._getIsMapExpanded(snap);
    const mapsUrl = snap.hasLocationCoords
      ? this._getExternalMapsUrl(
          snap.locationLat,
          snap.locationLng,
          vehCfg.title
        )
      : "";
    const badgeTone = snap.isAway
      ? "away"
      : snap.rawLocationState === "home"
      ? "home"
      : "neutral";
    const coordsText =
      snap.hasLocationCoords && (snap.isAway || isExpanded)
        ? `${snap.locationLat.toFixed(4)}, ${snap.locationLng.toFixed(4)}`
        : "";
    const updatedText =
      snap.locationUpdatedRel && snap.locationUpdatedRel !== "Never"
        ? `Updated ${snap.locationUpdatedRel}`
        : `Updated ${snap.relativeTime}`;
    const subText = coordsText ? `${updatedText} · ${coordsText}` : updatedText;

    return html`
      <div
        class="passable-section-card location-section-card ${isExpanded ? "expanded" : ""}"
      >
        <div
          class="location-card-header"
          @click=${() => this._toggleLocationMap(vehCfg.key, isExpanded)}
          title="${isExpanded ? "Collapse vehicle map" : "Expand vehicle map"}"
        >
          <div class="location-identity">
            <div class="location-badge-icon ${badgeTone}">
              <ha-icon icon="${snap.locationIcon}"></ha-icon>
            </div>
            <div class="location-title-group">
              <div class="location-title-row">
                <span class="passable-section-title">Location</span>
                <span class="location-status-chip ${badgeTone}">
                  ${snap.locationLabel || "Tracked"}
                </span>
              </div>
              <div class="location-sub-text">${subText}</div>
            </div>
          </div>

          <div class="location-header-actions">
            ${snap.hasLocationCoords
              ? html`
                  <a
                    class="location-directions-btn"
                    href="${mapsUrl}"
                    target="_blank"
                    rel="noopener noreferrer"
                    @click=${(e) => e.stopPropagation()}
                    title="Open directions in Maps"
                  >
                    <ha-icon icon="mdi:directions"></ha-icon>
                    <span>Directions</span>
                  </a>
                `
              : ""}
            <button
              type="button"
              class="location-toggle-btn ${isExpanded ? "active" : ""}"
              aria-expanded="${isExpanded ? "true" : "false"}"
              @click=${(e) => this._toggleLocationMap(vehCfg.key, isExpanded, e)}
              title="${isExpanded ? "Hide map" : "Show map"}"
            >
              <span>${isExpanded ? "Hide" : "Map"}</span>
              <ha-icon
                icon="${isExpanded ? "mdi:chevron-up" : "mdi:chevron-down"}"
              ></ha-icon>
            </button>
          </div>
        </div>

        ${isExpanded
          ? html`
              <div class="location-map-body">
                <div class="location-map-toolbar">
                  <div class="location-trail-meta">
                    <span class="location-trail-label">Route trail</span>
                    <div
                      class="map-trail-group"
                      role="group"
                      aria-label="Route history range"
                    >
                      ${[
                        { hours: 0, label: "Pin" },
                        { hours: 2, label: "2h" },
                        { hours: 24, label: "24h" },
                      ].map(
                        (opt) => html`
                          <button
                            type="button"
                            class="map-trail-btn ${this._mapTrailHours === opt.hours ? "active" : ""}"
                            aria-pressed="${this._mapTrailHours === opt.hours ? "true" : "false"}"
                            @click=${(e) => this._setMapTrailHours(opt.hours, e)}
                          >
                            <ha-ripple></ha-ripple>
                            ${opt.label}
                          </button>
                        `
                      )}
                    </div>
                  </div>
                  ${entities.location
                    ? html`
                        <button
                          type="button"
                          class="location-info-btn"
                          @click=${(e) => this._moreInfo(entities.location, e)}
                          title="Location entity history"
                        >
                          <ha-ripple></ha-ripple>
                          <ha-icon icon="mdi:information-outline"></ha-icon>
                        </button>
                      `
                    : ""}
                </div>

                <div class="vehicle-map-wrap">
                  ${snap.hasLocationCoords && entities.location
                    ? html`
                        <div
                          class="vehicle-map-host"
                          data-map-host="true"
                          data-entity-id="${entities.location}"
                          data-hours="${this._mapTrailHours}"
                          data-marker-image="${vehCfg.summary_image || vehCfg.image || ""}"
                          data-marker-icon="${vehCfg.icon || (vehCfg.fuel_type === "ice" ? "mdi:car" : "mdi:car-electric")}"
                          data-marker-name="${vehCfg.title || ""}"
                          data-has-photo="${vehCfg.summary_image || vehCfg.image ? "true" : "false"}"
                          @context-request=${this._onMapContextRequest}
                        ></div>
                      `
                    : html`
                        <div class="vehicle-map-empty">
                          <ha-icon icon="mdi:map-marker-off-outline"></ha-icon>
                          <span>
                            No GPS coordinates currently reported by
                            ${entities.location || "location tracker"}.
                          </span>
                        </div>
                      `}
                </div>
              </div>
            `
          : ""}
      </div>
    `;
  }

  _renderClimateTab(snap) {
    const { vehCfg, entities } = snap;
    const st = this._ensureVehicleStaging(vehCfg);
    const profiles = st.profiles || DEFAULT_CLIMATE_PROFILES;
    const tColor = this._getTempColor(st.temp);
    const isStarting = this._isCommandPending(`${vehCfg.key}:climate_start`);
    const isStopping = this._isCommandPending(`${vehCfg.key}:climate_stop`);
    const isSaving = this._isCommandPending(`${vehCfg.key}:climate_save`);
    const climateBusy = isStarting || isStopping;
    const confirmState = this._climateConfirming?.[vehCfg.key];
    const showConfirming =
      Boolean(confirmState) &&
      !(confirmState.action === "start" && snap.isClimateOn) &&
      !(confirmState.action === "stop" && !snap.isClimateOn);

    return html`
      <div class="view-container controls ${this._animDirection}">
        <div class="passable-section-card">
          <div class="passable-section-header">
            <span class="passable-section-title">Driver Presets</span>
            ${isStarting
              ? html`<span class="zone-inline-chip info">
                  <ha-icon icon="mdi:loading" class="spin-fast" style="--mdc-icon-size:12px;"></ha-icon>
                  <span>Sending Start...</span>
                </span>`
              : isStopping
              ? html`<span class="zone-inline-chip warning">
                  <ha-icon icon="mdi:loading" class="spin-fast" style="--mdc-icon-size:12px;"></ha-icon>
                  <span>Sending Stop...</span>
                </span>`
              : showConfirming
              ? html`<span class="zone-inline-chip info">
                  <ha-icon icon="mdi:fan" class="spin-icon" style="--mdc-icon-size:12px;"></ha-icon>
                  <span>Confirming (${confirmState.secondsLeft}s)...</span>
                </span>`
              : html`<span class="zone-inline-chip ${snap.isClimateOn ? "info" : "neutral"}">
                  ${snap.isClimateOn ? `Active · ${snap.climateTemp}°F` : "Climate Off"}
                </span>`}
          </div>
          <div class="profile-selector">
            ${profiles.map(
              (p) => html`
                <button
                  type="button"
                  class="profile-chip ${p.id === st.selectedProfileId ? "active" : ""}"
                  @click=${() => this._selectProfile(vehCfg, p.id)}
                >
                  <ha-ripple></ha-ripple>
                  <ha-icon icon="${p.icon || "mdi:account"}"></ha-icon>
                  <span>${p.name} (${p.temp ?? 72}°)</span>
                </button>
              `
            )}
          </div>
        </div>

        <div class="climate-steppers-grid">
          <div class="passable-section-card stepper-card">
            <span class="stepper-card-label">TARGET TEMP</span>
            <div class="hero-stepper-pill">
              <button
                type="button"
                class="hero-step-btn"
                @click=${() => this._stepStagedTemp(vehCfg, -1)}
              >
                <ha-ripple></ha-ripple>
                −
              </button>
              <span class="hero-step-val" style="color:${tColor};">
                ${Math.round(st.temp)}°
              </span>
              <button
                type="button"
                class="hero-step-btn"
                @click=${() => this._stepStagedTemp(vehCfg, 1)}
              >
                <ha-ripple></ha-ripple>
                +
              </button>
            </div>
          </div>

          <div class="passable-section-card stepper-card">
            <span class="stepper-card-label">DURATION</span>
            <div class="hero-stepper-pill">
              <button
                type="button"
                class="hero-step-btn"
                @click=${() => this._stepStagedDuration(vehCfg, -5)}
              >
                <ha-ripple></ha-ripple>
                −
              </button>
              <span class="hero-step-val" style="color:var(--primary-color);">
                ${Math.round(st.duration)}<span class="stepper-unit">m</span>
              </span>
              <button
                type="button"
                class="hero-step-btn"
                @click=${() => this._stepStagedDuration(vehCfg, 5)}
              >
                <ha-ripple></ha-ripple>
                +
              </button>
            </div>
          </div>
        </div>

        <div class="passable-section-card">
          <div class="passable-section-header">
            <span class="passable-section-title">Cabin & Seat Comfort</span>
          </div>
          <div class="comfort-grid-3">
            ${this._renderStagedWheel(vehCfg, st)}
            ${this._renderStagedDefrost(vehCfg, st)}
            ${this._renderStagedHeating(vehCfg, st)}
          </div>
          <div class="comfort-grid-2">
            ${this._renderStagedSeat(vehCfg, st, "fl", "Driver (FL)")}
            ${this._renderStagedSeat(vehCfg, st, "fr", "Passenger (FR)")}
            ${this._renderStagedSeat(vehCfg, st, "rl", "Rear Left (RL)")}
            ${this._renderStagedSeat(vehCfg, st, "rr", "Rear Right (RR)")}
          </div>
        </div>

        <div class="action-buttons">
          <button
            type="button"
            class="action-btn start ${isStarting ? "is-pending" : ""}"
            ?disabled=${climateBusy}
            @click=${() => this._handleClimateStart(vehCfg, entities)}
          >
            <ha-ripple></ha-ripple>
            ${isStarting
              ? html`<ha-icon icon="mdi:loading" class="spin-fast"></ha-icon> Sending...`
              : html`<ha-icon icon="mdi:fan"></ha-icon> Start Climate`}
          </button>
          <button
            type="button"
            class="action-btn stop ${isStopping ? "is-pending" : ""}"
            ?disabled=${climateBusy}
            @click=${() => this._handleClimateStop(vehCfg, entities)}
          >
            <ha-ripple></ha-ripple>
            ${isStopping
              ? html`<ha-icon icon="mdi:loading" class="spin-fast"></ha-icon> Stopping...`
              : html`<ha-icon icon="mdi:stop"></ha-icon> Stop`}
          </button>
          <button
            type="button"
            class="action-btn save ${isSaving ? "is-pending" : ""}"
            ?disabled=${isSaving}
            title="Save current settings to active profile"
            @click=${() => this._saveCurrentToProfile(vehCfg)}
          >
            <ha-ripple></ha-ripple>
            <ha-icon
              icon="${isSaving ? "mdi:loading" : "mdi:content-save"}"
              class="${isSaving ? "spin-fast" : ""}"
            ></ha-icon>
          </button>
        </div>
      </div>
    `;
  }

  _renderStagedWheel(vehCfg, st) {
    const level = st.wheel || 0;
    const isActive = level > 0;
    const filledDots = level === 2 ? 3 : level;
    const stateText = level === 2 ? "HIGH" : level === 1 ? "LOW" : "OFF";
    return html`
      <button
        type="button"
        class="seat-widget small-widget ${isActive ? "heat" : "off"}"
        @click=${() => this._cycleWheel(vehCfg)}
      >
        <ha-ripple></ha-ripple>
        <ha-icon icon="mdi:steering"></ha-icon>
        <span class="seat-label">Wheel</span>
        <div class="dots-container">
          ${[0, 1, 2].map(
            (i) =>
              html`<div class="dot ${i < filledDots ? "dot-active-heat" : ""}"></div>`
          )}
        </div>
        <span class="seat-state">${stateText}</span>
      </button>
    `;
  }

  _renderStagedDefrost(vehCfg, st) {
    const isActive = !!st.defrost;
    return html`
      <button
        type="button"
        class="seat-widget small-widget ${isActive ? "heat" : "off"}"
        @click=${() => this._toggleDefrost(vehCfg)}
      >
        <ha-ripple></ha-ripple>
        <ha-icon icon="mdi:car-defrost-front"></ha-icon>
        <span class="seat-label">Front Defrost</span>
        <div class="dots-container"><div class="dot-spacer"></div></div>
        <span class="seat-state">${isActive ? "ON" : "OFF"}</span>
      </button>
    `;
  }

  _renderStagedHeating(vehCfg, st) {
    const isActive = (st.heating || 0) > 0;
    return html`
      <button
        type="button"
        class="seat-widget small-widget ${isActive ? "heat" : "off"}"
        @click=${() => this._toggleRearHeating(vehCfg)}
      >
        <ha-ripple></ha-ripple>
        <ha-icon icon="mdi:car-defrost-rear"></ha-icon>
        <span class="seat-label">Rear / Mirrors</span>
        <div class="dots-container"><div class="dot-spacer"></div></div>
        <span class="seat-state">${isActive ? "ON" : "OFF"}</span>
      </button>
    `;
  }

  _renderStagedSeat(vehCfg, st, seatKey, label) {
    const level = st.seats?.[seatKey] || 0;
    let mode = "off";
    let dotCount = 0;
    let stateText = "OFF";
    if (level >= 3 && level <= 5) {
      mode = "cool";
      dotCount = level - 2;
      stateText =
        dotCount === 3 ? "COOL HIGH" : dotCount === 2 ? "COOL MID" : "COOL LOW";
    } else if (level >= 6 && level <= 8) {
      mode = "heat";
      dotCount = level - 5;
      stateText =
        dotCount === 3 ? "HEAT HIGH" : dotCount === 2 ? "HEAT MID" : "HEAT LOW";
    }
    const seatIcon =
      mode === "heat"
        ? "mdi:car-seat-heater"
        : mode === "cool"
        ? "mdi:car-seat-cooler"
        : "mdi:car-seat";

    return html`
      <button
        type="button"
        class="seat-widget ${mode}"
        @click=${() => this._cycleSeat(vehCfg, seatKey)}
      >
        <ha-ripple></ha-ripple>
        <ha-icon icon="${seatIcon}"></ha-icon>
        <span class="seat-label">${label}</span>
        <div class="dots-container">
          ${[0, 1, 2].map(
            (i) =>
              html`<div
                class="dot ${i < dotCount ? (mode === "heat" ? "dot-active-heat" : "dot-active-cool") : ""}"
              ></div>`
          )}
        </div>
        <span class="seat-state">${stateText}</span>
      </button>
    `;
  }

  _renderChargeTab(snap) {
    const { vehCfg, entities } = snap;
    const isIce = vehCfg.fuel_type === "ice";

    return html`
      <div class="view-container charging ${this._animDirection}">
        <div
          class="passable-section-card charge-hero-card ${snap.isCharging ? "active-charging" : ""}"
        >
          <div class="charge-hero-left">
            <div
              class="vehicle-icon-wrap ${snap.isCharging ? "active-charging" : snap.isPlugged ? "active-climate" : ""}"
            >
              <ha-icon
                icon="${isIce ? "mdi:gas-station" : snap.isCharging ? "mdi:lightning-bolt" : "mdi:power-plug"}"
              ></ha-icon>
            </div>
            <div>
              <div class="charge-hero-title">
                ${isIce
                  ? `Fuel Level: ${snap.batteryLevel}%`
                  : snap.isCharging
                  ? `Charging${snap.chargePowerKw > 0.05 ? ` at ${snap.chargePowerKw.toFixed(1)} kW` : ""}`
                  : snap.isPlugged
                  ? "Plugged In · Standby"
                  : "Unplugged"}
              </div>
              <div class="charge-hero-sub">
                ${snap.isCharging && snap.chargeEta !== "--"
                  ? `${snap.chargeEta} remaining${snap.acLimit ? ` to ${Math.round(snap.acLimit)}%` : ""}`
                  : `${isIce ? "Fuel" : "Battery"} ${snap.batteryLevel}% (${snap.rangeVal} ${snap.rangeUnit})${snap.acLimit !== null ? ` • AC Limit ${Math.round(snap.acLimit)}%` : ""}`}
              </div>
            </div>
          </div>
          <span
            class="zone-inline-chip ${snap.isCharging ? "success" : snap.isPlugged ? "info" : "neutral"}"
          >
            ${snap.isCharging ? "ACTIVE" : snap.isPlugged ? "PLUGGED" : "IDLE"}
          </span>
        </div>

        ${entities.ac_limit || entities.dc_limit
          ? html`
              <div class="passable-section-card">
                <div class="passable-section-header">
                  <span class="passable-section-title">Vehicle Charge Limits</span>
                </div>
                <div class="slider-group">
                  ${entities.ac_limit
                    ? this._renderSliderControl(
                        entities.ac_limit,
                        "AC Charging Limit",
                        "%",
                        50,
                        100,
                        10
                      )
                    : ""}
                  ${entities.dc_limit
                    ? this._renderSliderControl(
                        entities.dc_limit,
                        "DC Fast Charge Limit",
                        "%",
                        50,
                        100,
                        10
                      )
                    : ""}
                </div>
              </div>
            `
          : ""}

        ${snap.calibration && !isIce
          ? (() => {
              const cal = snap.calibration;
              const isSkipping = this._isCommandPending(`${vehCfg.key}:cal_skip`);
              const isUnsnoozing = this._isCommandPending(`${vehCfg.key}:cal_unsnooze`);
              const isAutoBusy = this._isCommandPending(`${vehCfg.key}:cal_auto`);
              return html`
                <div class="passable-section-card calibration-card">
                  <div class="passable-section-header">
                    <span class="passable-section-title">Battery Calibration</span>
                    <span class="zone-inline-chip ${cal.tone}">${cal.pillLabel}</span>
                  </div>
                  <div
                    class="calibration-summary-row ${entities.calibration_last ? "clickable" : ""}"
                    @click=${entities.calibration_last ? (e) => this._moreInfo(entities.calibration_last, e) : null}
                  >
                    <ha-icon icon="mdi:battery-sync" style="--mdc-icon-size:17px; color:var(--m3-primary); flex-shrink:0;"></ha-icon>
                    <span class="calibration-summary-text">${cal.summary}</span>
                  </div>
                  ${entities.calibration_automation
                    ? html`
                        <div class="calibration-toggle-row">
                          <div class="calibration-toggle-text">
                            <span class="calibration-toggle-label">Auto-Calibrate Monthly</span>
                            <span class="calibration-toggle-sub">2-tier: 21d if ≤20% · 30d guaranteed</span>
                          </div>
                          <ha-switch
                            .checked=${cal.automationEnabled === true}
                            ?disabled=${isAutoBusy}
                            @change=${(e) => this._handleToggleCalibrationAutomation(vehCfg, entities, e)}
                          ></ha-switch>
                        </div>
                      `
                    : ""}
                  ${cal.isActive
                    ? html`
                        <button
                          type="button"
                          class="action-btn stop calibration-pill-btn ${isSkipping ? "is-pending" : ""}"
                          ?disabled=${isSkipping}
                          @click=${() => this._handleCalibrationSkip(vehCfg, entities, cal.dailyLimit)}
                        >
                          <ha-ripple></ha-ripple>
                          ${isSkipping
                            ? html`<ha-icon icon="mdi:loading" class="spin-fast"></ha-icon> Reverting to ${cal.dailyLimit}%...`
                            : html`<ha-icon icon="mdi:battery-80"></ha-icon> Skip & Revert to ${cal.dailyLimit}%`}
                        </button>
                      `
                    : cal.isSnoozed && entities.calibration_snooze
                    ? html`
                        <button
                          type="button"
                          class="refresh-full-btn calibration-resume-btn ${isUnsnoozing ? "is-pending" : ""}"
                          ?disabled=${isUnsnoozing}
                          @click=${() => this._handleCalibrationUnsnooze(vehCfg, entities)}
                        >
                          <ha-ripple></ha-ripple>
                          ${isUnsnoozing
                            ? html`<ha-icon icon="mdi:loading" class="spin-fast"></ha-icon> Resuming...`
                            : html`<ha-icon icon="mdi:restore"></ha-icon> Resume Tonight (Un-snooze)`}
                        </button>
                      `
                    : ""}
                </div>
              `;
            })()
          : ""}

        ${entities.evse_current
          ? html`
              <div class="passable-section-card">
                <div class="passable-section-header">
                  <span class="passable-section-title">EVSE / Wall Charger Current</span>
                </div>
                ${this._renderEvseCurrentControl(vehCfg, entities.evse_current)}
              </div>
            `
          : ""}

        ${entities.ac_current
          ? html`
              <div class="passable-section-card">
                <div class="passable-section-header">
                  <span class="passable-section-title">Vehicle AC Charging Current</span>
                </div>
                <div class="current-selector">
                  ${this._renderCurrentChips(entities.ac_current)}
                </div>
              </div>
            `
          : ""}

        ${!isIce
          ? (() => {
              const isChargeStarting = this._isCommandPending(`${vehCfg.key}:charge_start`);
              const isChargeStopping = this._isCommandPending(`${vehCfg.key}:charge_stop`);
              const chargeBusy = isChargeStarting || isChargeStopping;
              return html`
                <div class="action-buttons">
                  <button
                    type="button"
                    class="action-btn start ${isChargeStarting ? "is-pending" : ""}"
                    ?disabled=${chargeBusy}
                    @click=${() => this._handleChargeAction(vehCfg, entities, "start")}
                  >
                    <ha-ripple></ha-ripple>
                    ${isChargeStarting
                      ? html`<ha-icon icon="mdi:loading" class="spin-fast"></ha-icon> Starting...`
                      : html`<ha-icon icon="mdi:lightning-bolt"></ha-icon> Start Charging`}
                  </button>
                  <button
                    type="button"
                    class="action-btn stop ${isChargeStopping ? "is-pending" : ""}"
                    ?disabled=${chargeBusy}
                    @click=${() => this._handleChargeAction(vehCfg, entities, "stop")}
                  >
                    <ha-ripple></ha-ripple>
                    ${isChargeStopping
                      ? html`<ha-icon icon="mdi:loading" class="spin-fast"></ha-icon> Stopping...`
                      : html`<ha-icon icon="mdi:stop"></ha-icon> Stop Charging`}
                  </button>
                </div>
              `;
            })()
          : ""}
      </div>
    `;
  }

  _renderSliderControl(entityId, label, unit, min, max, step) {
    const stateObj = this.hass?.states?.[entityId];
    if (!stateObj) return html``;

    const entityMin =
      stateObj.attributes?.min !== undefined ? Number(stateObj.attributes.min) : min;
    const entityMax =
      stateObj.attributes?.max !== undefined ? Number(stateObj.attributes.max) : max;
    const entityStep =
      stateObj.attributes?.step !== undefined
        ? Number(stateObj.attributes.step)
        : step;

    const staged = this._stagedLimits?.[entityId];
    const val = staged !== undefined ? staged : parseFloat(stateObj.state) || entityMin;
    const pct =
      entityMax > entityMin
        ? Math.max(0, Math.min(100, ((val - entityMin) / (entityMax - entityMin)) * 100))
        : 0;

    const isLimitPending = this._isCommandPending(`limit:${entityId}`);

    return html`
      <div class="slider-control">
        <div class="slider-header">
          <span class="slider-label">${label}</span>
          <span class="slider-value-wrap">
            ${isLimitPending
              ? html`<ha-icon icon="mdi:loading" class="spin-fast" style="--mdc-icon-size:13px; color:var(--m3-primary);"></ha-icon>`
              : ""}
            <span class="slider-value">${val}${unit}</span>
          </span>
        </div>
        <div class="p-slider-wrap">
          <div class="p-slider-track">
            <div class="p-slider-fill" style="width:clamp(0px, calc(${pct}% - 8px), calc(100% - 16px));"></div>
            <div class="p-slider-handle"></div>
            <div class="p-slider-rest"></div>
          </div>
          <input
            type="range"
            class="p-range-input"
            .min=${String(entityMin)}
            .max=${String(entityMax)}
            .step=${String(entityStep)}
            .value=${String(val)}
            @input=${(e) => {
              this._stagedLimits = {
                ...(this._stagedLimits || {}),
                [entityId]: parseFloat(e.target.value),
              };
            }}
            @change=${(e) => {
              const next = parseFloat(e.target.value);
              this._setLimitValue(entityId, next, unit, () => {
                const nextMap = { ...(this._stagedLimits || {}) };
                delete nextMap[entityId];
                this._stagedLimits = nextMap;
              });
            }}
          />
        </div>
        <div class="slider-ticks">
          <span>${entityMin}${unit}</span>
          <span>${entityMax}${unit}</span>
        </div>
      </div>
    `;
  }

  _renderEvseCurrentControl(vehCfg, entityId) {
    const stateObj = this.hass?.states?.[entityId];
    if (!stateObj) return html``;

    const isSelect =
      entityId.startsWith("select.") || entityId.startsWith("input_select.");
    const voltage = parseFloat(vehCfg?.evse_voltage) || 240;

    if (isSelect) {
      const options =
        stateObj.attributes?.options?.length > 0
          ? stateObj.attributes.options
          : ["6A", "16A", "24A", "32A", "40A", "48A"];
      const pendingOpt = this._pendingCommands?.[`select:${entityId}`];
      return html`
        <div class="current-selector">
          ${options.map((opt) => {
            const num = parseFloat(opt) || 0;
            const kw = num > 0 ? ((num * voltage) / 1000).toFixed(1) : null;
            const isActive = stateObj.state === opt;
            const isOptPending = pendingOpt === opt;
            return html`
              <button
                type="button"
                class="profile-chip ${isActive ? "active" : ""} ${isOptPending ? "is-pending" : ""}"
                ?disabled=${Boolean(pendingOpt)}
                title=${kw ? `~${kw} kW` : ""}
                @click=${() => this._setInputSelect(entityId, opt)}
              >
                <ha-ripple></ha-ripple>
                ${isOptPending
                  ? html`<ha-icon icon="mdi:loading" class="spin-fast" style="--mdc-icon-size:13px;"></ha-icon>`
                  : ""}
                ${opt}${kw ? html`<span class="chip-kw"> (~${kw} kW)</span>` : ""}
              </button>
            `;
          })}
        </div>
      `;
    }

    const min =
      stateObj.attributes?.min !== undefined ? Number(stateObj.attributes.min) : 0;
    const max =
      stateObj.attributes?.max !== undefined ? Number(stateObj.attributes.max) : 48;
    const step =
      stateObj.attributes?.step !== undefined ? Number(stateObj.attributes.step) : 1;
    const unit = stateObj.attributes?.unit_of_measurement || "A";
    const currentVal =
      this._stagedEvseCurrent !== null && this._stagedEvseCurrent !== undefined
        ? this._stagedEvseCurrent
        : parseFloat(stateObj.state) || min;
    const kw = ((currentVal * voltage) / 1000).toFixed(1);
    const pct =
      max > min ? Math.max(0, Math.min(100, ((currentVal - min) / (max - min)) * 100)) : 0;

    const isLimitPending = this._isCommandPending(`limit:${entityId}`);

    return html`
      <div class="slider-control">
        <div class="slider-header">
          <span class="slider-label">Current Limit</span>
          <span class="slider-value-wrap">
            ${isLimitPending
              ? html`<ha-icon icon="mdi:loading" class="spin-fast" style="--mdc-icon-size:13px; color:var(--m3-primary);"></ha-icon>`
              : ""}
            <span class="zone-inline-chip info">${currentVal}${unit} · ~${kw} kW</span>
          </span>
        </div>
        <div class="p-slider-wrap">
          <div class="p-slider-track">
            <div class="p-slider-fill" style="width:clamp(0px, calc(${pct}% - 8px), calc(100% - 16px));"></div>
            <div class="p-slider-handle"></div>
            <div class="p-slider-rest"></div>
          </div>
          <input
            type="range"
            class="p-range-input"
            .min=${String(min)}
            .max=${String(max)}
            .step=${String(step)}
            .value=${String(currentVal)}
            @input=${(e) => {
              this._stagedEvseCurrent = parseFloat(e.target.value);
            }}
            @change=${(e) => {
              const val = parseFloat(e.target.value);
              this._setLimitValue(entityId, val, unit, () => {
                this._stagedEvseCurrent = null;
              });
            }}
          />
        </div>
        <div class="slider-ticks">
          <span>${min}${unit} (~${((min * voltage) / 1000).toFixed(1)} kW)</span>
          <span>${max}${unit} (~${((max * voltage) / 1000).toFixed(1)} kW)</span>
        </div>
      </div>
    `;
  }

  _renderCurrentChips(entityId) {
    const stateObj = this.hass?.states?.[entityId];
    const options =
      stateObj?.attributes?.options?.length > 0
        ? stateObj.attributes.options
        : ["60%", "90%", "100%"];
    const current = stateObj?.state;
    const pendingOpt = this._pendingCommands?.[`select:${entityId}`];
    return options.map((opt) => {
      const isOptPending = pendingOpt === opt;
      return html`
        <button
          type="button"
          class="profile-chip ${current === opt ? "active" : ""} ${isOptPending ? "is-pending" : ""}"
          ?disabled=${Boolean(pendingOpt)}
          @click=${() => this._setInputSelect(entityId, opt)}
        >
          <ha-ripple></ha-ripple>
          ${isOptPending
            ? html`<ha-icon icon="mdi:loading" class="spin-fast" style="--mdc-icon-size:13px;"></ha-icon>`
            : ""}
          ${opt}
        </button>
      `;
    });
  }

  _renderHealthTab(snap) {
    const { vehCfg, entities } = snap;
    const diagRows = [];

    if (entities.aux_battery && snap.auxBattery !== null) {
      diagRows.push({
        label: "12V Aux Battery",
        value: `${Math.round(snap.auxBattery)}%`,
        tone: snap.auxBattery < 60 ? "warn" : "good",
        entity: entities.aux_battery,
      });
    }
    if (entities.tire_pressure) {
      diagRows.push({
        label: "Tire Pressure (TPMS)",
        value: snap.tpmsWarn ? "Low Pressure" : "All OK",
        tone: snap.tpmsWarn ? "danger" : "good",
        entity: entities.tire_pressure,
      });
    }
    if (entities.dtc_count && snap.dtcCount !== null) {
      diagRows.push({
        label: "Diagnostic Codes (DTC)",
        value: `${snap.dtcCount} Active`,
        tone: snap.dtcCount > 0 ? "danger" : "good",
        entity: entities.dtc_count,
      });
    }
    if (entities.washer_fluid) {
      diagRows.push({
        label: "Washer Fluid",
        value: snap.washerWarn ? "Low" : "OK",
        tone: snap.washerWarn ? "warn" : "good",
        entity: entities.washer_fluid,
      });
    }
    if (entities.key_battery) {
      diagRows.push({
        label: "Smart Key Battery",
        value: snap.keyBatWarn ? "Low" : "OK",
        tone: snap.keyBatWarn ? "warn" : "good",
        entity: entities.key_battery,
      });
    }
    if (entities.engine) {
      diagRows.push({
        label: "Engine / Ignition",
        value: snap.isEngineOn ? "On" : "Off",
        tone: snap.isEngineOn ? "info" : "neutral",
        entity: entities.engine,
      });
    }
    if (entities.odometer && snap.odoVal !== null) {
      diagRows.push({
        label: "Odometer",
        value: `${Math.floor(snap.odoVal).toLocaleString()} ${snap.odoUnit}`,
        tone: "neutral",
        entity: entities.odometer,
      });
    }
    if (entities.next_service && snap.nextServiceVal !== null) {
      diagRows.push({
        label: "Next Service",
        value: `${Math.round(snap.nextServiceVal).toLocaleString()} ${snap.odoUnit}`,
        tone: "neutral",
        entity: entities.next_service,
      });
    }
    if (entities.calibration_last && snap.calibration) {
      const cal = snap.calibration;
      diagRows.push({
        label: "Last 100% Calibration",
        value: cal.isActive
          ? "Calibrating (100%)"
          : cal.daysSince !== null
          ? `${cal.daysAgoLabel}${cal.lastDateLabel ? ` (${cal.lastDateLabel})` : ""}`
          : "Not recorded",
        tone: cal.isActive
          ? "info"
          : cal.daysSince === null || cal.daysSince >= cal.dueDays
          ? "warn"
          : "good",
        entity: entities.calibration_last,
      });
    }
    if (entities.location && snap.locationLabel) {
      diagRows.push({
        label: "Location",
        value: snap.locationLabel,
        tone: "neutral",
        entity: entities.location,
      });
    }

    return html`
      <div class="view-container health ${this._animDirection}">
        <div class="passable-section-card">
          <div class="passable-section-header">
            <span class="passable-section-title">Doors & Closures</span>
            <span
              class="zone-inline-chip ${snap.openClosures.length === 0 ? "success" : "danger"}"
            >
              ${snap.closures.length === 0
                ? "No Sensors"
                : snap.openClosures.length === 0
                ? "All Closed"
                : `${snap.openClosures.length} Open`}
            </span>
          </div>
          ${snap.closures.length > 0
            ? html`
                <div class="closures-grid">
                  ${snap.closures.map(
                    (c) => html`
                      <div
                        class="closure-item ${c.isOpen ? "open" : ""}"
                        @click=${(e) => this._moreInfo(c.id, e)}
                      >
                        <ha-ripple></ha-ripple>
                        <span class="closure-name">${c.name}</span>
                        <span class="closure-state ${c.isOpen ? "open" : "closed"}">
                          ${c.isOpen ? "Open" : "Closed"}
                        </span>
                      </div>
                    `
                  )}
                </div>
              `
            : html`<div class="empty-hint">No door or hatch sensors discovered.</div>`}
        </div>

        <div class="passable-section-card">
          <div class="passable-section-header">
            <span class="passable-section-title">Diagnostics & Maintenance</span>
            <span class="zone-inline-chip neutral">Synced ${snap.relativeTime}</span>
          </div>
          ${diagRows.length > 0
            ? html`
                <div class="diag-list">
                  ${diagRows.map(
                    (r) => html`
                      <div
                        class="diag-row"
                        @click=${(e) => this._moreInfo(r.entity, e)}
                      >
                        <ha-ripple></ha-ripple>
                        <span class="diag-label">${r.label}</span>
                        <span class="diag-val tone-${r.tone}">${r.value}</span>
                      </div>
                    `
                  )}
                </div>
              `
            : html`<div class="empty-hint">No diagnostic sensors discovered.</div>`}
        </div>

        ${(() => {
          const isRefreshing = this._isCommandPending(`${vehCfg.key}:refresh`);
          return html`
            <button
              type="button"
              class="refresh-full-btn ${isRefreshing ? "is-pending" : ""}"
              ?disabled=${isRefreshing}
              @click=${(e) => this._forceUpdate(vehCfg, entities, e)}
            >
              <ha-icon
                icon="mdi:refresh"
                class="${isRefreshing ? "spin-fast" : ""}"
                style="--mdc-icon-size:16px;"
              ></ha-icon>
              <span>${isRefreshing ? "Refreshing Vehicle Status..." : "Force Vehicle Cloud Refresh"}</span>
            </button>
          `;
        })()}
      </div>
    `;
  }

  _renderTabContent(snap) {
    switch (this._currentView) {
      case "controls":
        return this._renderClimateTab(snap);
      case "charging":
        return this._renderChargeTab(snap);
      case "health":
        return this._renderHealthTab(snap);
      case "overview":
      default:
        return this._renderOverviewTab(snap);
    }
  }

  _renderModal(snapshots) {
    if (!this._modalOpen || this.config?.display_mode === "full") return "";
    const snap = snapshots[this._activeVehicleIndex] || snapshots[0];
    if (!snap) return "";

    const { vehCfg, entities } = snap;
    const tabs =
      vehCfg.fuel_type === "ice" ? VEHICLE_TABS_ICE : VEHICLE_TABS_EV;
    const iconTone =
      snap.stateTone === "charging"
        ? "active-charging"
        : snap.stateTone === "driving"
        ? "active-driving"
        : snap.stateTone === "climate"
        ? "active-climate"
        : "";

    return html`
      <div
        class="popup-overlay"
        @click=${(ev) => {
          if (ev.target === ev.currentTarget) this._closeModal();
        }}
      >
        <div
          class="popup-content"
          @click=${(ev) => ev.stopPropagation()}
          @touchstart=${this._handlePopupTouchStart}
          @touchmove=${this._handlePopupTouchMove}
          @touchend=${this._handlePopupTouchEnd}
          @touchcancel=${this._handlePopupTouchCancel}
        >
          <div class="drag-handle"></div>

          <div class="popup-header">
            <button
              type="button"
              class="close-button"
              @click=${() => this._closeModal()}
              aria-label="Close"
              title="Close"
            >
              <ha-ripple></ha-ripple>
              <ha-icon icon="mdi:close"></ha-icon>
            </button>

            <div class="popup-header-left">
              <div class="vehicle-icon-wrap compact ${iconTone}">
                <ha-icon
                  icon="${vehCfg.icon || "mdi:car-electric"}"
                  style="--mdc-icon-size:19px;"
                ></ha-icon>
              </div>
              <div class="popup-title-stack">
                <h3>${vehCfg.title} Command Center</h3>
                <div class="popup-header-sub">
                  ${snap.batteryLevel}% • ${snap.rangeVal} ${snap.rangeUnit}
                  ${snap.locationLabel ? ` • ${snap.locationLabel}` : ""}
                  ${snap.relativeTime && snap.relativeTime !== "Never"
                    ? ` • ${snap.relativeTime}`
                    : ""}
                </div>
              </div>
            </div>

            ${snap.hasLock || this.config?.show_stats_button !== false
              ? (() => {
                  const lockPending = snap.hasLock
                    ? this._pendingCommands?.[`lock:${entities.lock}`]
                    : null;
                  return html`
                    <div class="popup-header-actions">
                      ${this.config?.show_stats_button !== false
                        ? html`
                            <button
                              type="button"
                              class="icon-circle-btn"
                              @click=${(e) =>
                                this._handleStatsButtonClick(snap.idx, "driving", e)}
                              title="Switch to ${vehCfg.title} Stats"
                              aria-label="Switch to ${vehCfg.title} Stats"
                            >
                              <ha-ripple></ha-ripple>
                              <ha-icon
                                icon="mdi:chart-line"
                                style="--mdc-icon-size:16px;"
                              ></ha-icon>
                            </button>
                          `
                        : ""}
                      ${snap.hasLock
                        ? html`
                            <button
                              type="button"
                              class="zone-inline-chip clickable ${snap.isLocked ? "neutral" : "warning"} ${lockPending ? "is-pending" : ""}"
                              ?disabled=${Boolean(lockPending)}
                              @click=${(e) => this._toggleLock(entities.lock, e)}
                            >
                              <ha-ripple></ha-ripple>
                              <ha-icon
                                icon="${lockPending ? "mdi:loading" : (snap.isLocked ? "mdi:lock" : "mdi:lock-open-variant")}"
                                class="${lockPending ? "spin-fast" : ""}"
                                style="--mdc-icon-size:13px;"
                              ></ha-icon>
                              <span>
                                ${lockPending === "lock"
                                  ? "Locking..."
                                  : lockPending === "unlock"
                                  ? "Unlocking..."
                                  : snap.isLocked
                                  ? "Locked"
                                  : "Unlock"}
                              </span>
                            </button>
                          `
                        : ""}
                    </div>
                  `;
                })()
              : ""}
          </div>

          ${snapshots.length > 1
            ? html`
                <div class="vehicle-switcher-row">
                  ${snapshots.map(
                    (s) => html`
                      <button
                        type="button"
                        class="vehicle-switch-pill ${s.idx === snap.idx ? "active" : ""}"
                        @click=${() => {
                          this._fireHaptic("light");
                          this._activeVehicleIndex = s.idx;
                        }}
                      >
                        <ha-ripple></ha-ripple>
                        <ha-icon
                          icon="${s.vehCfg.icon || "mdi:car-electric"}"
                          style="--mdc-icon-size:14px;"
                        ></ha-icon>
                        <span>${s.vehCfg.title} (${s.batteryLevel}%)</span>
                      </button>
                    `
                  )}
                </div>
              `
            : ""}

          <div class="popup-tabs">
            ${tabs.map(
              (t) => html`
                <button
                  type="button"
                  class="popup-tab ${this._currentView === t.id ? "active-tab" : ""}"
                  @click=${() => this._navigate(t.id)}
                >
                  <ha-ripple></ha-ripple>
                  <ha-icon icon="${t.icon}"></ha-icon>
                  <span>${t.label}</span>
                </button>
              `
            )}
          </div>

          <div class="modal-scroll-area thin-scroll">
            ${this._renderTabContent(snap)}
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // DEDICATED VEHICLE STATS POPUP (CALENDAR PERIODS)
  // =========================================================================

  _renderStatsDeltaBadge(pctChange, prevLabel, prevFormatted, invertTone = false) {
    if (prevFormatted === null || prevFormatted === undefined) return "";
    if (pctChange === null || pctChange === undefined || isNaN(pctChange)) {
      return html`<span class="stats-kpi-sub">${prevLabel}: ${prevFormatted}</span>`;
    }
    const sign = pctChange > 0 ? "+" : "";
    const toneClass =
      pctChange === 0
        ? "neutral"
        : invertTone
        ? pctChange < 0
          ? "good"
          : "warn"
        : pctChange > 0
        ? "accent"
        : "neutral";
    return html`
      <span class="stats-kpi-sub">
        <span class="stats-delta-pill ${toneClass}">${sign}${pctChange}%</span>
        <span>vs ${prevLabel} (${prevFormatted})</span>
      </span>
    `;
  }

  _renderStatsBarChart(opts) {
    const {
      chartKey,
      title,
      buckets = [],
      valueAccessor = (b) => b.value || 0,
      unit = "",
      barColor = "var(--m3-primary)",
      formatDetail = (b, v) => `${v.toFixed(1)} ${unit}`,
      avgValue = null,
      emptyText = "No recorder data recorded for this period yet.",
    } = opts;

    const vals = buckets.map((b) => (b.isFuture ? 0 : Math.max(0, Number(valueAccessor(b)) || 0)));
    const maxVal = Math.max(...vals, 0);
    const hasNonZero = maxVal > 0;

    let selectedIdx = this._statsSelectedBar?.[chartKey];
    if (selectedIdx === undefined || selectedIdx === null || !buckets[selectedIdx]) {
      // Default to current bucket if it has data, else highest non-future bucket
      const curIdx = buckets.findIndex((b) => b.isCurrent);
      if (curIdx >= 0 && vals[curIdx] > 0) {
        selectedIdx = curIdx;
      } else if (hasNonZero) {
        selectedIdx = vals.indexOf(maxVal);
      } else {
        selectedIdx = curIdx >= 0 ? curIdx : 0;
      }
    }
    const selBucket = buckets[selectedIdx];
    const selVal = selBucket ? vals[selectedIdx] : 0;

    const w = 440;
    const h = 148;
    const padTop = 14;
    const padBottom = 24;
    const padX = 8;
    const plotH = h - padTop - padBottom;
    const plotW = w - padX * 2;
    const n = Math.max(1, buckets.length);
    const slotW = plotW / n;
    const barW = Math.max(4, Math.min(26, slotW * (n > 20 ? 0.68 : 0.56)));
    const scaleMax = hasNonZero ? maxVal * 1.12 : 1;
    const avgY =
      hasNonZero && avgValue !== null && avgValue > 0 && avgValue <= scaleMax
        ? padTop + plotH - (avgValue / scaleMax) * plotH
        : null;

    const shouldShowLabel = (idx) => {
      if (n <= 12) return true;
      return idx === 0 || idx === n - 1 || (idx + 1) % 5 === 0 || buckets[idx]?.isCurrent;
    };

    return html`
      <div class="stats-chart-card">
        <div class="stats-chart-header">
          <span class="stats-chart-title">${title}</span>
          ${selBucket && hasNonZero
            ? html`
                <span class="stats-inspector-pill">
                  <strong>${selBucket.label}:</strong> ${formatDetail(selBucket, selVal)}
                </span>
              `
            : ""}
        </div>

        ${!hasNonZero
          ? html`<div class="stats-chart-empty">${emptyText}</div>`
          : html`
              <div class="stats-svg-wrap">
                ${svg`
                  <svg viewBox="0 0 ${w} ${h}" class="stats-bar-svg" role="img" aria-label="${title}">
                    <line
                      x1="${padX}"
                      y1="${padTop + plotH}"
                      x2="${w - padX}"
                      y2="${padTop + plotH}"
                      stroke="var(--m3-outline-variant)"
                      stroke-width="1"
                      opacity="0.7"
                    ></line>
                    ${avgY !== null
                      ? svg`
                          <line
                            x1="${padX}"
                            y1="${avgY.toFixed(1)}"
                            x2="${w - padX}"
                            y2="${avgY.toFixed(1)}"
                            stroke="var(--m3-on-surface-variant)"
                            stroke-width="1"
                            stroke-dasharray="4 4"
                            opacity="0.5"
                          ></line>
                        `
                      : ""}
                    ${buckets.map((b, i) => {
                      const v = vals[i];
                      const barH = b.isFuture ? 0 : Math.max(v > 0 ? 3 : 0, (v / scaleMax) * plotH);
                      const cx = padX + i * slotW + slotW / 2;
                      const x = cx - barW / 2;
                      const y = padTop + plotH - barH;
                      const isSel = i === selectedIdx;
                      const opacity = b.isFuture ? 0.16 : isSel ? 1 : b.isCurrent ? 0.88 : 0.62;
                      return svg`
                        <g
                          class="stats-bar-group"
                          style="cursor:${b.isFuture ? "default" : "pointer"};"
                          @click=${() => {
                            if (b.isFuture) return;
                            this._fireHaptic("selection");
                            this._statsSelectedBar = {
                              ...(this._statsSelectedBar || {}),
                              [chartKey]: i,
                            };
                          }}
                        >
                          <rect
                            x="${(padX + i * slotW).toFixed(1)}"
                            y="${padTop}"
                            width="${slotW.toFixed(1)}"
                            height="${plotH + padBottom}"
                            fill="transparent"
                          ></rect>
                          ${b.isFuture
                            ? svg`
                                <rect
                                  x="${x.toFixed(1)}"
                                  y="${(padTop + plotH - 3).toFixed(1)}"
                                  width="${barW.toFixed(1)}"
                                  height="3"
                                  rx="1.5"
                                  fill="var(--m3-outline-variant)"
                                  opacity="0.35"
                                ></rect>
                              `
                            : svg`
                                <rect
                                  x="${x.toFixed(1)}"
                                  y="${y.toFixed(1)}"
                                  width="${barW.toFixed(1)}"
                                  height="${barH.toFixed(1)}"
                                  rx="${Math.min(5, barW / 2).toFixed(1)}"
                                  fill="${barColor}"
                                  opacity="${opacity}"
                                ></rect>
                              `}
                          ${shouldShowLabel(i)
                            ? svg`
                                <text
                                  x="${cx.toFixed(1)}"
                                  y="${h - 6}"
                                  text-anchor="middle"
                                  class="stats-axis-text ${isSel || b.isCurrent ? "active" : ""}"
                                >${b.shortLabel}</text>
                              `
                            : ""}
                        </g>
                      `;
                    })}
                  </svg>
                `}
              </div>
              <div class="stats-chart-foot">
                <span>Tap any bar to inspect</span>
                ${avgValue !== null && avgValue > 0
                  ? html`<span>Dashed line: avg ${avgValue.toFixed(1)} ${unit}</span>`
                  : ""}
              </div>
            `}
      </div>
    `;
  }

  _renderRangeTrendChart(stats) {
    const points = (stats.battery?.rangeTrend || []).filter((p) => p.estFullRange !== null);
    const distUnit = stats.distUnit || "mi";
    const chartKey = `range_${stats.vehKey}_${stats.period}`;

    if (points.length < 2) {
      return html`
        <div class="stats-chart-card">
          <div class="stats-chart-header">
            <span class="stats-chart-title">Est. 100% Full-Charge Range Trend</span>
          </div>
          <div class="stats-chart-empty">
            Need at least 2 recorded periods with battery % and range data to plot the full-charge range curve.
          </div>
        </div>
      `;
    }

    let selIdx = this._statsSelectedBar?.[chartKey];
    if (selIdx === undefined || selIdx === null || !points[selIdx]) {
      selIdx = points.length - 1;
    }
    const selPt = points[selIdx];

    const w = 440;
    const h = 148;
    const padTop = 16;
    const padBottom = 24;
    const padX = 16;
    const plotH = h - padTop - padBottom;
    const plotW = w - padX * 2;
    const vals = points.map((p) => p.estFullRange);
    const minV = Math.max(0, Math.min(...vals) - 18);
    const maxV = Math.max(...vals) + 18;
    const span = Math.max(30, maxV - minV);

    const coords = points.map((p, i) => {
      const x = padX + (i / (points.length - 1)) * plotW;
      const y = padTop + plotH - ((p.estFullRange - minV) / span) * plotH;
      return { x, y, pt: p, idx: i };
    });

    const linePts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    const areaPath =
      `M ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} ` +
      coords.map((c) => `L ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(" ") +
      ` L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;
    const gradId = `pvcRangeGrad_${String(stats.vehKey).replace(/[^a-zA-Z0-9_-]/g, "_")}_${stats.period}`;

    const shouldShowLabel = (i) => {
      if (points.length <= 12) return true;
      return i === 0 || i === points.length - 1 || i % 5 === 0 || i === selIdx;
    };

    return html`
      <div class="stats-chart-card">
        <div class="stats-chart-header">
          <span class="stats-chart-title">Est. 100% Range Trend</span>
          ${selPt
            ? html`
                <span class="stats-inspector-pill">
                  <strong>${selPt.label}:</strong> ~${Math.round(selPt.estFullRange)} ${distUnit}
                  (${Math.round(selPt.avgSoc)}% avg)
                </span>
              `
            : ""}
        </div>

        <div class="stats-svg-wrap">
          ${svg`
            <svg viewBox="0 0 ${w} ${h}" class="stats-bar-svg" role="img" aria-label="Estimated 100% range trend">
              <defs>
                <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="var(--m3-good)" stop-opacity="0.34"></stop>
                  <stop offset="100%" stop-color="var(--m3-good)" stop-opacity="0.02"></stop>
                </linearGradient>
              </defs>
              <line
                x1="${padX}"
                y1="${padTop + plotH}"
                x2="${w - padX}"
                y2="${padTop + plotH}"
                stroke="var(--m3-outline-variant)"
                stroke-width="1"
                opacity="0.7"
              ></line>
              <path d="${areaPath}" fill="url(#${gradId})"></path>
              <polyline
                points="${linePts}"
                fill="none"
                stroke="var(--m3-good)"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              ></polyline>
              ${coords.map((c) => {
                const isSel = c.idx === selIdx;
                return svg`
                  <g
                    style="cursor:pointer;"
                    @click=${() => {
                      this._fireHaptic("selection");
                      this._statsSelectedBar = {
                        ...(this._statsSelectedBar || {}),
                        [chartKey]: c.idx,
                      };
                    }}
                  >
                    <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="12" fill="transparent"></circle>
                    <circle
                      cx="${c.x.toFixed(1)}"
                      cy="${c.y.toFixed(1)}"
                      r="${isSel ? 5 : 3}"
                      fill="${isSel ? "var(--m3-good)" : "var(--m3-surface-high)"}"
                      stroke="var(--m3-good)"
                      stroke-width="2"
                    ></circle>
                    ${shouldShowLabel(c.idx)
                      ? svg`
                          <text
                            x="${c.x.toFixed(1)}"
                            y="${h - 6}"
                            text-anchor="middle"
                            class="stats-axis-text ${isSel ? "active" : ""}"
                          >${c.pt.shortLabel}</text>
                        `
                      : ""}
                  </g>
                `;
              })}
            </svg>
          `}
        </div>
        <div class="stats-chart-foot">
          <span>Derived from mean range ÷ mean SoC</span>
          ${stats.battery.estFullRangeMin !== null && stats.battery.estFullRangeMax !== null
            ? html`
                <span>
                  Low ${Math.round(stats.battery.estFullRangeMin)} • High ${Math.round(stats.battery.estFullRangeMax)} ${distUnit}
                </span>
              `
            : ""}
        </div>
      </div>
    `;
  }

  _renderStatsDrivingTab(stats) {
    const d = stats.distance;
    const distUnit = stats.distUnit || "mi";

    if (!d.hasSensor) {
      return html`
        <div class="stats-empty-card">
          <ha-icon icon="mdi:speedometer" style="--mdc-icon-size:28px; color:var(--m3-on-surface-variant);"></ha-icon>
          <div class="stats-empty-title">No Odometer Sensor Found</div>
          <div class="stats-empty-sub">
            Assign an <code>odometer_entity</code> in card settings to track weekly, monthly, and yearly mileage.
          </div>
        </div>
      `;
    }

    const totalFmt = Math.round(d.total).toLocaleString();
    const prevFmt = d.prevTotal !== null ? `${Math.round(d.prevTotal).toLocaleString()} ${distUnit}` : null;
    const avgLabel =
      stats.granularity === "month"
        ? d.total / Math.max(1, new Date().getMonth() + 1)
        : d.dailyAvg;
    const barUnit = distUnit;

    const compMax = Math.max(d.total || 0, d.prevTotal || 0, 1);
    const curPct = Math.min(100, ((d.total || 0) / compMax) * 100);
    const prevPct = d.prevTotal !== null ? Math.min(100, (d.prevTotal / compMax) * 100) : 0;

    return html`
      <div class="stats-tab-body">
        <div class="stats-kpi-grid">
          <div class="stats-kpi-card">
            <span class="stats-kpi-label">${stats.periodLabel} Distance</span>
            <span class="stats-kpi-val">${totalFmt} <small>${distUnit}</small></span>
            ${this._renderStatsDeltaBadge(d.pctChange, stats.prevLabel, prevFmt)}
          </div>

          <div class="stats-kpi-card">
            <span class="stats-kpi-label">Daily Average</span>
            <span class="stats-kpi-val">${d.dailyAvg.toFixed(1)} <small>${distUnit}/day</small></span>
            <span class="stats-kpi-sub">${stats.elapsedDays} of ${stats.totalDaysInPeriod} days elapsed</span>
          </div>

          <div class="stats-kpi-card">
            <span class="stats-kpi-label">Projected Annual</span>
            <span class="stats-kpi-val">${Math.round(d.projectedAnnual).toLocaleString()} <small>${distUnit}/yr</small></span>
            <span class="stats-kpi-sub">At ${stats.periodLabel.toLowerCase()} pace</span>
          </div>

          ${stats.service
            ? html`
                <div class="stats-kpi-card">
                  <span class="stats-kpi-label">Next Service ETA</span>
                  <span class="stats-kpi-val">${stats.service.etaDateLabel}</span>
                  <span class="stats-kpi-sub">
                    ${Math.round(stats.service.remainingDist).toLocaleString()} ${distUnit} left (${stats.service.etaSpanLabel})
                  </span>
                </div>
              `
            : html`
                <div class="stats-kpi-card">
                  <span class="stats-kpi-label">Peak ${stats.granularity === "month" ? "Month" : "Day"}</span>
                  <span class="stats-kpi-val">
                    ${d.peakBucket && d.peakBucket.value > 0
                      ? html`${Math.round(d.peakBucket.value).toLocaleString()} <small>${distUnit}</small>`
                      : "--"}
                  </span>
                  <span class="stats-kpi-sub">${d.peakBucket?.label || "No driving recorded"}</span>
                </div>
              `}
        </div>

        ${this._renderStatsBarChart({
          chartKey: `dist_${stats.vehKey}_${stats.period}`,
          title: `${stats.granularity === "month" ? "Monthly" : "Daily"} Distance (${distUnit})`,
          buckets: d.buckets,
          valueAccessor: (b) => b.value,
          unit: barUnit,
          barColor: "var(--m3-primary)",
          avgValue: avgLabel > 0 ? avgLabel : null,
          formatDetail: (_b, v) => `${v >= 100 ? Math.round(v).toLocaleString() : v.toFixed(1)} ${distUnit}`,
        })}

        <div class="stats-comparison-card">
          <div class="stats-comp-header">
            <span class="stats-chart-title">Period Comparison</span>
            ${d.lifetimeOdo !== null
              ? html`<span class="stats-pill-muted">Odometer: ${Math.round(d.lifetimeOdo).toLocaleString()} ${distUnit}</span>`
              : ""}
          </div>
          <div class="stats-comp-row">
            <span class="stats-comp-label">${stats.periodLabel}</span>
            <div class="stats-comp-track">
              <div class="stats-comp-fill primary" style="width:${curPct.toFixed(1)}%;"></div>
            </div>
            <span class="stats-comp-val">${totalFmt} ${distUnit}</span>
          </div>
          ${d.prevTotal !== null
            ? html`
                <div class="stats-comp-row">
                  <span class="stats-comp-label">${stats.prevLabel}</span>
                  <div class="stats-comp-track">
                    <div class="stats-comp-fill muted" style="width:${prevPct.toFixed(1)}%;"></div>
                  </div>
                  <span class="stats-comp-val">${Math.round(d.prevTotal).toLocaleString()} ${distUnit}</span>
                </div>
              `
            : ""}
        </div>
      </div>
    `;
  }

  _renderStatsChargingTab(stats) {
    const e = stats.energy;
    const c = stats.cost;

    if (!e.hasSensor) {
      return html`
        <div class="stats-empty-card">
          <ha-icon icon="mdi:ev-station" style="--mdc-icon-size:28px; color:var(--m3-on-surface-variant);"></ha-icon>
          <div class="stats-empty-title">No Charger Energy Sensor Configured</div>
          <div class="stats-empty-sub">
            Add your wall charger cumulative energy sensor (<code>evse_energy_entity</code>) under <strong>Stats, Energy &amp; Cost Configuration</strong> in the card editor.
          </div>
        </div>
      `;
    }

    const energyFmt = this._formatEnergyAmount(e.totalKwh);
    const prevEnergyFmt = e.prevTotalKwh !== null ? this._formatEnergyAmount(e.prevTotalKwh).text : null;
    const avgBarKwh =
      stats.granularity === "month"
        ? e.avgMonthlyKwh
        : stats.elapsedDays > 0
        ? e.totalKwh / stats.elapsedDays
        : null;

    const sym = this._getCurrencySymbol();
    const solar = c.solar || {};
    const hasSolarCredit = Boolean(solar.active && solar.offsetKwh >= 0.5 && solar.solarCredit > 0.005);
    const rateNote =
      c.rate !== null
        ? hasSolarCredit
          ? `Eff. ${sym}${(c.effectiveRate ?? c.rate).toFixed(3)}/kWh • −${this._formatCurrency(solar.solarCredit)} solar`
          : solar.active
          ? `@ ${sym}${c.rate.toFixed(3)}/kWh • 0 kWh excess solar`
          : `@ ${sym}${c.rate.toFixed(3)}/kWh${c.rateSource === "entity" ? " • Live" : " • Static"}`
        : "Set rate or entity in editor";

    const gasSourceNote =
      c.gasSource === "entity"
        ? `Live (${c.gasLabel})`
        : c.gasSource === "config"
        ? `Configured @ ${sym}${c.gasPrice?.toFixed(2)}/gal`
        : `Est. @ ${sym}${c.gasPrice?.toFixed(2)}/gal (editable in settings)`;

    const costCompMax = Math.max(c.totalCost || 0, c.gasCost || 0, 1);
    const evCostPct = c.totalCost !== null ? Math.min(100, (c.totalCost / costCompMax) * 100) : 0;
    const gasCostPct = c.gasCost !== null ? Math.min(100, (c.gasCost / costCompMax) * 100) : 0;

    return html`
      <div class="stats-tab-body">
        <div class="stats-kpi-grid">
          <div class="stats-kpi-card">
            <span class="stats-kpi-label">${stats.periodLabel} Energy</span>
            <span class="stats-kpi-val">${energyFmt.value} <small>${energyFmt.unit}</small></span>
            ${this._renderStatsDeltaBadge(e.pctChange, stats.prevLabel, prevEnergyFmt, true)}
          </div>

          <div class="stats-kpi-card">
            <span class="stats-kpi-label">${solar.active ? "Net Charging Cost" : "Est. Charging Cost"}</span>
            <span class="stats-kpi-val">${c.totalCost !== null ? this._formatCurrency(c.totalCost) : "--"}</span>
            <span class="stats-kpi-sub">${rateNote}</span>
          </div>

          ${c.gasEnabled && c.gasSavings !== null
            ? html`
                <div class="stats-kpi-card">
                  <span class="stats-kpi-label">vs. Equivalent Gas</span>
                  <span class="stats-kpi-val ${c.gasSavings >= 0 ? "tone-good" : "tone-warn"}">
                    ${c.gasSavings >= 0
                      ? `Saved ${this._formatCurrency(c.gasSavings)}`
                      : `+${this._formatCurrency(Math.abs(c.gasSavings))}`}
                  </span>
                  <span class="stats-kpi-sub">
                    Gas ${this._formatCurrency(c.gasCost)} (${c.comparisonMpg} MPG)
                  </span>
                </div>
              `
            : html`
                <div class="stats-kpi-card">
                  <span class="stats-kpi-label">Peak ${stats.granularity === "month" ? "Month" : "Day"}</span>
                  <span class="stats-kpi-val">
                    ${e.peakBucket && e.peakBucket.kwh > 0
                      ? this._formatEnergyAmount(e.peakBucket.kwh).text
                      : "--"}
                  </span>
                  <span class="stats-kpi-sub">${e.peakBucket?.label || "No charging recorded"}</span>
                </div>
              `}

          <div class="stats-kpi-card">
            <span class="stats-kpi-label">
              ${stats.granularity === "month" ? "Monthly Average" : "Charge Activity"}
            </span>
            <span class="stats-kpi-val">
              ${stats.granularity === "month"
                ? e.avgMonthlyKwh !== null
                  ? this._formatEnergyAmount(e.avgMonthlyKwh).text
                  : "--"
                : `${e.chargeDays || 0} ${e.chargeDays === 1 ? "day" : "days"}`}
            </span>
            <span class="stats-kpi-sub">
              ${stats.granularity === "month"
                ? `Peak: ${e.peakBucket?.label || "--"}`
                : e.avgPerChargeDay !== null
                ? `Avg ${e.avgPerChargeDay.toFixed(1)} kWh / charge day`
                : "Days with ≥ 1 kWh"}
            </span>
          </div>
        </div>

        ${this._renderStatsBarChart({
          chartKey: `energy_${stats.vehKey}_${stats.period}`,
          title: `${stats.granularity === "month" ? "Monthly" : "Daily"} Home Charging (kWh)`,
          buckets: e.buckets,
          valueAccessor: (b) => b.kwh,
          unit: "kWh",
          barColor: "var(--m3-good)",
          avgValue: avgBarKwh && avgBarKwh > 0 ? avgBarKwh : null,
          formatDetail: (b, v) =>
            `${this._formatEnergyAmount(v).text}${
              b.cost !== null
                ? b.solarCredit > 0.01
                  ? ` (${this._formatCurrency(b.cost)} net • −${this._formatCurrency(b.solarCredit)} solar)`
                  : ` (${this._formatCurrency(b.cost)})`
                : ""
            }`,
        })}

        ${solar.active && c.grossCost !== null
          ? html`
              <div class="stats-comparison-card">
                <div class="stats-comp-header">
                  <span class="stats-chart-title">Solar Export Credit Offset</span>
                  <span class="stats-pill-muted">
                    ${solar.offsetKwh >= 0.5
                      ? `${this._formatEnergyAmount(solar.offsetKwh).text} offset`
                      : "0 kWh excess"}
                  </span>
                </div>
                <div class="solar-breakdown-list">
                  <div class="solar-breakdown-row">
                    <span>Solar vs. Non-EV Home</span>
                    <span class="solar-breakdown-val">
                      ${this._formatEnergyAmount(solar.solarKwh).text} − ${this._formatEnergyAmount(solar.nonEvHomeKwh).text}
                      = ${this._formatEnergyAmount(solar.excessSolarKwh).text} excess
                    </span>
                  </div>
                  <div class="solar-breakdown-row">
                    <span>Gross EV Import (${sym}${c.rate?.toFixed(3)}/kWh)</span>
                    <span class="solar-breakdown-val">${this._formatCurrency(c.grossCost)}</span>
                  </div>
                  ${hasSolarCredit
                    ? html`
                        <div class="solar-breakdown-row">
                          <span>Export Credit (${this._formatEnergyAmount(solar.offsetKwh).text} @ ${sym}${solar.exportRate?.toFixed(3)}/kWh)</span>
                          <span class="solar-breakdown-val tone-good">−${this._formatCurrency(solar.solarCredit)}</span>
                        </div>
                        <div class="solar-breakdown-row total">
                          <span>Net EV Cost (${sym}${(c.effectiveRate ?? c.rate)?.toFixed(3)}/kWh eff.)</span>
                          <span class="solar-breakdown-val">${this._formatCurrency(c.totalCost)}</span>
                        </div>
                      `
                    : ""}
                </div>
                ${solar.spreadPerKwh !== null && solar.spreadPerKwh > 0.0005
                  ? html`
                      <div class="stats-footnote">
                        Exported solar credits at ${sym}${solar.exportRate?.toFixed(3)}/kWh vs ${sym}${c.rate?.toFixed(3)}/kWh import (${(solar.spreadPerKwh * 100).toFixed(1)}¢/kWh net-metering spread).
                      </div>
                    `
                  : ""}
              </div>
            `
          : ""}

        ${c.gasEnabled && c.gasCost !== null && c.totalCost !== null
          ? html`
              <div class="stats-comparison-card">
                <div class="stats-comp-header">
                  <span class="stats-chart-title">EV Charging vs. Gas Cost</span>
                  ${c.gallonsEquiv !== null
                    ? html`<span class="stats-pill-muted">${c.gallonsEquiv.toFixed(1)} gal avoided</span>`
                    : ""}
                </div>
                <div class="stats-comp-row">
                  <span class="stats-comp-label">${hasSolarCredit ? "EV Net" : "EV Home"}</span>
                  <div class="stats-comp-track">
                    <div class="stats-comp-fill good" style="width:${evCostPct.toFixed(1)}%;"></div>
                  </div>
                  <span class="stats-comp-val">${this._formatCurrency(c.totalCost)}</span>
                </div>
                <div class="stats-comp-row">
                  <span class="stats-comp-label">${c.comparisonMpg} MPG Gas</span>
                  <div class="stats-comp-track">
                    <div class="stats-comp-fill warn" style="width:${gasCostPct.toFixed(1)}%;"></div>
                  </div>
                  <span class="stats-comp-val">${this._formatCurrency(c.gasCost)}</span>
                </div>
                <div class="stats-footnote">
                  Based on ${Math.round(stats.distance.total).toLocaleString()} ${stats.distUnit} driven • Gas price: ${gasSourceNote}
                </div>
              </div>
            `
          : ""}
      </div>
    `;
  }

  _renderStatsEfficiencyTab(stats) {
    const eff = stats.efficiency;
    const bat = stats.battery;
    const c = stats.cost;
    const distUnit = stats.distUnit || "mi";
    const effUnit = stats.isKm ? "km/kWh" : "mi/kWh";
    const whUnit = stats.isKm ? "Wh/km" : "Wh/mi";
    const sym = this._getCurrencySymbol();

    const formatCostPerDist = (val) => {
      if (val === null || val === undefined || isNaN(val)) return "--";
      if (sym === "$" && val < 1) {
        return `${(val * 100).toFixed(1)}¢/${distUnit}`;
      }
      return `${sym}${val.toFixed(2)}/${distUnit}`;
    };

    const socMin = bat.minSoc !== null ? Math.max(0, Math.min(100, bat.minSoc)) : null;
    const socAvg = bat.avgSoc !== null ? Math.max(0, Math.min(100, bat.avgSoc)) : null;
    const socMax = bat.maxSoc !== null ? Math.max(0, Math.min(100, bat.maxSoc)) : null;

    return html`
      <div class="stats-tab-body">
        <div class="stats-kpi-grid">
          <div class="stats-kpi-card">
            <span class="stats-kpi-label">Wall-to-Wheel Eff.</span>
            <span class="stats-kpi-val">
              ${eff.distPerKwh !== null
                ? html`${eff.distPerKwh.toFixed(2)} <small>${effUnit}</small>`
                : "--"}
            </span>
            <span class="stats-kpi-sub">
              ${eff.whPerDist !== null
                ? `${Math.round(eff.whPerDist)} ${whUnit}${
                    eff.prevDistPerKwh !== null
                      ? ` • ${stats.prevLabel}: ${eff.prevDistPerKwh.toFixed(2)}`
                      : ""
                  }`
                : "Needs distance + energy data"}
            </span>
          </div>

          <div class="stats-kpi-card">
            <span class="stats-kpi-label">Cost per ${stats.isKm ? "km" : "Mile"}</span>
            <span class="stats-kpi-val">${formatCostPerDist(c.costPerDist)}</span>
            <span class="stats-kpi-sub">
              ${c.solar?.active && c.solar.solarCredit > 0.5 && c.grossCostPerDist !== null
                ? `Gross ${formatCostPerDist(c.grossCostPerDist)}${
                    c.gasCostPerDist !== null ? ` • Gas ${formatCostPerDist(c.gasCostPerDist)}` : ""
                  }`
                : c.gasCostPerDist !== null
                ? `vs ${formatCostPerDist(c.gasCostPerDist)} gas`
                : "Home charging energy cost"}
            </span>
          </div>

          <div class="stats-kpi-card">
            <span class="stats-kpi-label">Battery SoC Avg</span>
            <span class="stats-kpi-val">
              ${socAvg !== null ? html`${Math.round(socAvg)}<small>%</small>` : "--"}
            </span>
            <span class="stats-kpi-sub">
              ${socMin !== null && socMax !== null
                ? `Min ${Math.round(socMin)}% • Max ${Math.round(socMax)}%`
                : "No SoC stats recorded"}
            </span>
          </div>

          ${bat.avgAux12v !== null
            ? html`
                <div class="stats-kpi-card">
                  <span class="stats-kpi-label">12V Aux Battery</span>
                  <span class="stats-kpi-val">${Math.round(bat.avgAux12v)}<small>%</small></span>
                  <span class="stats-kpi-sub">
                    ${bat.minAux12v !== null ? `Period low: ${Math.round(bat.minAux12v)}%` : "Period mean"}
                  </span>
                </div>
              `
            : html`
                <div class="stats-kpi-card">
                  <span class="stats-kpi-label">Est. 100% Range</span>
                  <span class="stats-kpi-val">
                    ${bat.estFullRangeAvg !== null
                      ? html`${Math.round(bat.estFullRangeAvg)} <small>${distUnit}</small>`
                      : bat.estFullRangeCurrent !== null
                      ? html`${Math.round(bat.estFullRangeCurrent)} <small>${distUnit}</small>`
                      : "--"}
                  </span>
                  <span class="stats-kpi-sub">Period average at 100% SoC</span>
                </div>
              `}
        </div>

        ${this._renderRangeTrendChart(stats)}

        ${socAvg !== null && socMin !== null && socMax !== null
          ? html`
              <div class="stats-comparison-card">
                <div class="stats-comp-header">
                  <span class="stats-chart-title">Battery SoC Comfort Band</span>
                  <span class="stats-pill-muted">Ideal: 20% – 80%</span>
                </div>
                <div class="soc-band-track">
                  <div class="soc-healthy-zone" style="left:20%; width:60%;"></div>
                  <div
                    class="soc-observed-span"
                    style="left:${socMin.toFixed(1)}%; width:${Math.max(2, socMax - socMin).toFixed(1)}%;"
                  ></div>
                  <div
                    class="soc-avg-marker"
                    style="left:${socAvg.toFixed(1)}%;"
                    title="Average SoC: ${Math.round(socAvg)}%"
                  ></div>
                </div>
                <div class="soc-band-labels">
                  <span>0%</span>
                  <span>Min ${Math.round(socMin)}%</span>
                  <span><strong>Avg ${Math.round(socAvg)}%</strong></span>
                  <span>Max ${Math.round(socMax)}%</span>
                  <span>100%</span>
                </div>
              </div>
            `
          : ""}

        <div class="stats-footnote">
          Wall-to-wheel efficiency includes ~10% AC charger losses and reflects home EVSE energy only (away DC fast charging is not included).
        </div>
      </div>
    `;
  }

  _renderStatsModal(snapshots) {
    if (!this._statsModalOpen) return "";
    const vehicles = this._getVehicles();
    const isMulti = vehicles.length > 1;
    const scope = isMulti ? this._statsVehicleScope : vehicles[0]?.key || "all";

    let activeStats = null;
    if (scope === "all" && isMulti) {
      const list = vehicles.map((v) => this._statsCache?.[`${v.key}::${this._statsPeriod}`]);
      activeStats = this._aggregateFleetStats(list);
    } else {
      const targetVeh = vehicles.find((v) => v.key === scope) || vehicles[0];
      activeStats = targetVeh
        ? this._statsCache?.[`${targetVeh.key}::${this._statsPeriod}`] || null
        : null;
    }

    const boundsFallback = this._getCalendarPeriodBounds(this._statsPeriod);
    const titlePrefix =
      scope === "all" && isMulti
        ? "Fleet"
        : (vehicles.find((v) => v.key === scope) || vehicles[0])?.title || "Vehicle";
    const subLabel = `${activeStats?.periodLabel || boundsFallback.periodLabel} • ${
      activeStats?.dateRangeLabel || boundsFallback.dateRangeLabel
    }`;

    return html`
      <div
        class="popup-overlay stats-overlay"
        @click=${(ev) => {
          if (ev.target === ev.currentTarget) this._closeStatsModal();
        }}
      >
        <div
          class="popup-content stats-modal"
          @click=${(ev) => ev.stopPropagation()}
          @touchstart=${this._handlePopupTouchStart}
          @touchmove=${this._handlePopupTouchMove}
          @touchend=${this._handlePopupTouchEnd}
          @touchcancel=${this._handlePopupTouchCancel}
        >
          <div class="drag-handle"></div>

          <div class="popup-header stats-popup-header">
            <button
              type="button"
              class="close-button"
              @click=${() => this._closeStatsModal()}
              aria-label="Close"
              title="Close"
            >
              <ha-ripple></ha-ripple>
              <ha-icon icon="mdi:close"></ha-icon>
            </button>

            <div class="popup-header-left">
              <div class="stats-header-icon">
                <ha-icon icon="mdi:chart-line" style="--mdc-icon-size:20px;"></ha-icon>
              </div>
              <div class="popup-title-stack">
                <h3>${titlePrefix} Stats</h3>
                <div class="popup-header-sub">${subLabel}</div>
              </div>
            </div>

            <div class="popup-header-actions">
              <div class="stats-segmented" role="tablist" aria-label="Timeframe">
                ${[
                  { id: "week", label: "Week" },
                  { id: "month", label: "Month" },
                  { id: "year", label: "Year" },
                ].map(
                  (opt) => html`
                    <button
                      type="button"
                      class="stats-seg-btn ${this._statsPeriod === opt.id ? "active" : ""}"
                      @click=${() => this._setStatsPeriod(opt.id)}
                    >
                      <ha-ripple></ha-ripple>
                      ${opt.label}
                    </button>
                  `
                )}
              </div>
              <button
                type="button"
                class="icon-circle-btn"
                ?disabled=${this._statsLoading}
                @click=${() => this._ensureStatsLoaded(this._statsPeriod, scope, true)}
                title="Refresh stats"
                aria-label="Refresh stats"
              >
                <ha-ripple></ha-ripple>
                <ha-icon
                  icon="${this._statsLoading ? "mdi:loading" : "mdi:refresh"}"
                  class="${this._statsLoading ? "spin-fast" : ""}"
                  style="--mdc-icon-size:16px;"
                ></ha-icon>
              </button>
              <button
                type="button"
                class="icon-circle-btn"
                @click=${(e) => this._switchToControlsFromStats(e)}
                title="Switch to Vehicle Command Center"
                aria-label="Switch to Vehicle Command Center"
              >
                <ha-ripple></ha-ripple>
                <ha-icon icon="mdi:tune-variant" style="--mdc-icon-size:16px;"></ha-icon>
              </button>
            </div>
          </div>

          ${isMulti
            ? html`
                <div class="vehicle-switcher-row">
                  <button
                    type="button"
                    class="vehicle-switch-pill ${scope === "all" ? "active" : ""}"
                    @click=${() => this._setStatsVehicleScope("all")}
                  >
                    <ha-ripple></ha-ripple>
                    <ha-icon icon="mdi:car-multiple" style="--mdc-icon-size:14px;"></ha-icon>
                    <span>All Vehicles</span>
                  </button>
                  ${snapshots.map(
                    (s) => html`
                      <button
                        type="button"
                        class="vehicle-switch-pill ${scope === s.vehCfg.key ? "active" : ""}"
                        @click=${() => this._setStatsVehicleScope(s.vehCfg.key)}
                      >
                        <ha-ripple></ha-ripple>
                        <ha-icon
                          icon="${s.vehCfg.icon || "mdi:car-electric"}"
                          style="--mdc-icon-size:14px;"
                        ></ha-icon>
                        <span>${s.vehCfg.title}</span>
                      </button>
                    `
                  )}
                </div>
              `
            : ""}

          <div class="popup-tabs three-col stats-tabs">
            ${VEHICLE_STATS_TABS.map(
              (t) => html`
                <button
                  type="button"
                  class="popup-tab ${this._statsTab === t.id ? "active-tab" : ""}"
                  @click=${() => this._setStatsTab(t.id)}
                >
                  <ha-ripple></ha-ripple>
                  <ha-icon icon="${t.icon}"></ha-icon>
                  <span>${t.label}</span>
                </button>
              `
            )}
          </div>

          <div class="modal-scroll-area thin-scroll">
            ${this._statsError && !activeStats
              ? html`
                  <div class="stats-empty-card">
                    <ha-icon icon="mdi:alert-circle-outline" style="--mdc-icon-size:28px; color:var(--m3-danger);"></ha-icon>
                    <div class="stats-empty-title">Couldn't Load Statistics</div>
                    <div class="stats-empty-sub">${this._statsError}</div>
                    <button
                      type="button"
                      class="stats-retry-btn"
                      @click=${() => this._ensureStatsLoaded(this._statsPeriod, scope, true)}
                    >
                      Retry
                    </button>
                  </div>
                `
              : this._statsLoading && !activeStats
              ? html`
                  <div class="stats-loading-box">
                    <ha-icon icon="mdi:loading" class="spin-fast" style="--mdc-icon-size:26px; color:var(--m3-primary);"></ha-icon>
                    <span>Loading ${boundsFallback.periodLabel.toLowerCase()} statistics...</span>
                  </div>
                `
              : activeStats
              ? this._statsTab === "charging"
                ? this._renderStatsChargingTab(activeStats)
                : this._statsTab === "efficiency"
                ? this._renderStatsEfficiencyTab(activeStats)
                : this._renderStatsDrivingTab(activeStats)
              : html`
                  <div class="stats-empty-card">
                    <ha-icon icon="mdi:chart-line" style="--mdc-icon-size:28px; color:var(--m3-on-surface-variant);"></ha-icon>
                    <div class="stats-empty-title">No Statistics Available</div>
                    <div class="stats-empty-sub">
                      Ensure your odometer or charger energy sensors are recording long-term statistics in Home Assistant.
                    </div>
                  </div>
                `}
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // MAIN RENDER
  // =========================================================================

  render() {
    if (!this.hass || !this.config) return html``;

    const c = this.config;
    const vehicles = this._getVehicles();
    const snapshots = vehicles.map((v, idx) => this._getVehicleSnapshot(v, idx));
    const activeSnap = snapshots[this._activeVehicleIndex] || snapshots[0];
    const isFullMode = c.display_mode === "full";
    const titleIcon =
      c.icon || (c.fuel_type === "ice" ? "mdi:car" : "mdi:car-electric");

    const headerSubtext =
      c.subtitle ||
      (snapshots.length > 1
        ? `${snapshots.length} Vehicles • ${activeSnap.statusLabel}`
        : `${activeSnap.batteryLevel}% • ${activeSnap.rangeVal} ${activeSnap.rangeUnit} • ${activeSnap.statusLabel}`);

    const toastTone = this._toastTone || "success";
    const toastIcon =
      toastTone === "info"
        ? "mdi:loading"
        : toastTone === "error"
        ? "mdi:alert-circle"
        : "mdi:check-circle";

    return html`
      <ha-card>
        ${c.show_header !== false
          ? html`
              <div class="header">
                <div class="header-top-row">
                  <h1 class="title">
                    <ha-icon
                      icon="${titleIcon}"
                      style="margin-right:8px; color: var(--primary-color);"
                    ></ha-icon>
                    ${c.title || "Vehicle"}
                  </h1>
                  <div class="header-right-actions">
                    ${c.show_stats_button !== false && (c.show_summary_strip === false || isFullMode)
                      ? html`
                          <button
                            type="button"
                            class="strip-circle-btn"
                            @click=${(e) =>
                              this._handleStatsButtonClick(
                                snapshots.length > 1 ? "all" : activeSnap.idx,
                                "driving",
                                e
                              )}
                            title="Open Vehicle Stats"
                            aria-label="Open Vehicle Stats"
                          >
                            <ha-ripple></ha-ripple>
                            <ha-icon icon="mdi:chart-line" style="--mdc-icon-size:16px;"></ha-icon>
                          </button>
                        `
                      : ""}
                    <span class="header-state-chip ${activeSnap.stateTone}">
                      ${activeSnap.isCharging
                        ? "CHARGING"
                        : activeSnap.isEngineOn
                        ? "DRIVING"
                        : activeSnap.isClimateOn
                        ? "CLIMATE ON"
                        : activeSnap.isPlugged
                        ? "PLUGGED"
                        : "IDLE"}
                    </span>
                  </div>
                </div>
                <div class="header-subtitle-row">
                  <p class="subtitle">${headerSubtext}</p>
                </div>
              </div>
            `
          : ""}

        ${isFullMode
          ? html`
              <div
                class="card-content ${c.show_header === false ? "no-header" : ""}"
                @touchstart=${this._handleFullViewTouchStart}
                @touchend=${this._handleFullViewTouchEnd}
              >
                ${snapshots.length > 1
                  ? html`
                      <div class="vehicle-switcher-row">
                        ${snapshots.map(
                          (s) => html`
                            <button
                              type="button"
                              class="vehicle-switch-pill ${s.idx === activeSnap.idx ? "active" : ""}"
                              @click=${() => {
                                this._fireHaptic("light");
                                this._activeVehicleIndex = s.idx;
                              }}
                            >
                              <ha-ripple></ha-ripple>
                              <ha-icon
                                icon="${s.vehCfg.icon || "mdi:car-electric"}"
                                style="--mdc-icon-size:14px;"
                              ></ha-icon>
                              <span>${s.vehCfg.title} (${s.batteryLevel}%)</span>
                            </button>
                          `
                        )}
                      </div>
                    `
                  : ""}

                <div class="popup-tabs inline-tabs">
                  ${(activeSnap.vehCfg.fuel_type === "ice"
                    ? VEHICLE_TABS_ICE
                    : VEHICLE_TABS_EV
                  ).map(
                    (t) => html`
                      <button
                        type="button"
                        class="popup-tab ${this._currentView === t.id ? "active-tab" : ""}"
                        @click=${() => this._navigate(t.id)}
                      >
                        <ha-ripple></ha-ripple>
                        <ha-icon icon="${t.icon}"></ha-icon>
                        <span>${t.label}</span>
                      </button>
                    `
                  )}
                </div>

                ${this._renderTabContent(activeSnap)}
              </div>
            `
          : html`
              <div
                class="card-content ${c.show_header === false ? "no-header" : ""}"
              >
                ${this._renderSummaryStrip(snapshots)}
                <div class="vehicles-stack">
                  ${snapshots.map((snap) => this._renderVehicleTile(snap))}
                </div>
                ${this._renderFooterStrip(snapshots)}
              </div>
            `}

        ${this._renderModal(snapshots)}
        ${this._renderStatsModal(snapshots)}

        <div
          class="toast tone-${toastTone} ${this._toastMsg ? "show" : ""}"
          role="status"
          aria-live="polite"
        >
          <ha-icon
            icon="${toastIcon}"
            class="${toastTone === "info" ? "spin-fast" : ""}"
            style="--mdc-icon-size:16px;"
          ></ha-icon>
          <span>${this._toastMsg}</span>
        </div>
      </ha-card>
    `;
  }

  static get styles() {
    return css`
      :host {
        display: block;
        width: 100%;
        box-sizing: border-box;
        font-family: var(--ha-font-family-body, var(--font-family, inherit));

        /* Material 3 Expressive Surface Hierarchy (Nerwyn Material You v5 + HA fallbacks) */
        --m3-surface-low: var(--md-sys-color-surface-container-low, var(--card-background-color, #fff));
        --m3-surface: var(--md-sys-color-surface-container, rgba(128, 128, 128, 0.08));
        --m3-surface-high: var(--md-sys-color-surface-container-high, rgba(128, 128, 128, 0.12));
        --m3-surface-highest: var(--md-sys-color-surface-container-highest, rgba(128, 128, 128, 0.16));
        --m3-on-surface: var(--md-sys-color-on-surface, var(--primary-text-color));
        --m3-on-surface-variant: var(--md-sys-color-on-surface-variant, var(--secondary-text-color));
        --m3-outline-variant: var(--md-sys-color-outline-variant, var(--divider-color, rgba(128, 128, 128, 0.22)));

        /* Material 3 Accent Roles */
        --m3-primary: var(--md-sys-color-primary, var(--primary-color, #03a9f4));
        --m3-on-primary: var(--md-sys-color-on-primary, var(--text-primary-color, #fff));
        --m3-primary-container: var(--md-sys-color-primary-container, color-mix(in srgb, var(--m3-primary) 18%, transparent));
        --m3-on-primary-container: var(--md-sys-color-on-primary-container, var(--m3-primary));
        --m3-secondary-container: var(--md-sys-color-secondary-container, color-mix(in srgb, var(--m3-primary) 14%, var(--m3-surface-high)));
        --m3-on-secondary-container: var(--md-sys-color-on-secondary-container, var(--m3-on-surface));
        --m3-tertiary: var(--md-sys-color-tertiary, #9333ea);
        --m3-tertiary-container: var(--md-sys-color-tertiary-container, color-mix(in srgb, var(--m3-tertiary) 18%, transparent));
        --m3-on-tertiary-container: var(--md-sys-color-on-tertiary-container, var(--m3-tertiary));
        --m3-error: var(--md-sys-color-error, var(--error-color, #dc2626));
        --m3-error-container: var(--md-sys-color-error-container, color-mix(in srgb, var(--m3-error) 18%, transparent));
        --m3-on-error-container: var(--md-sys-color-on-error-container, var(--m3-error));

        /* Harmonized Semantic Vehicle Colors */
        --m3-good: var(--success-color, #16a34a);
        --m3-warn: var(--warning-color, #d97706);
        --m3-danger: var(--error-color, #dc2626);
        --m3-info: var(--info-color, #0284c7);
        --m3-drive: var(--md-sys-color-tertiary, #6366f1);
        --m3-climate: var(--state-climate-cool-color, var(--m3-info));
        --seat-heat-color: var(--state-climate-heat-color, var(--deep-orange-color, #ea580c));
        --seat-cool-color: var(--m3-info);
        --seat-off-color: var(--m3-on-surface-variant);

        /* Material 3 Expressive Shape Scale */
        --m3-radius-card: var(--ha-card-border-radius, var(--md-sys-shape-corner-extra-large, 28px));
        --m3-radius-inner: clamp(16px, calc(var(--ha-card-border-radius, 28px) - 8px), 20px);
        --m3-radius-lg: var(--md-sys-shape-corner-large, 16px);
        --m3-radius-md: var(--md-sys-shape-corner-medium, 12px);
        --m3-radius-sm: var(--md-sys-shape-corner-small, 8px);
        --m3-radius-full: var(--md-sys-shape-corner-full, 9999px);

        /* Material 3 Expressive Spring Motion */
        --m3-spatial-fast: var(--md-sys-motion-expressive-spatial-fast, 350ms cubic-bezier(0.42, 1.67, 0.21, 0.90));
        --m3-spatial-default: var(--md-sys-motion-expressive-spatial-default, 500ms cubic-bezier(0.38, 1.21, 0.22, 1.00));
        --m3-effects-fast: var(--md-sys-motion-expressive-effects-fast, 150ms cubic-bezier(0.31, 0.94, 0.34, 1.00));
        --m3-effects-default: var(--md-sys-motion-expressive-effects-default, 200ms cubic-bezier(0.34, 0.80, 0.34, 1.00));

        /* State Layers & Focus */
        --m3-state-hover: color-mix(in srgb, var(--m3-on-surface) 8%, transparent);
        --m3-state-press: color-mix(in srgb, var(--m3-on-surface) 12%, transparent);
        --m3-focus-ring: var(--wa-focus-ring, 3px solid var(--md-sys-color-secondary, var(--m3-primary)));
      }

      button:focus-visible,
      a:focus-visible,
      input:focus-visible,
      .vehicle-summary-strip:focus-visible,
      .vehicle-zone-card:focus-visible,
      .telemetry-mini-card:focus-visible,
      .vehicle-kpi-card.clickable:focus-visible,
      .location-card-header:focus-visible,
      .door-overlay:focus-visible,
      .battery-ring-container:focus-visible,
      .closure-item:focus-visible,
      .diag-row:focus-visible {
        outline: var(--m3-focus-ring);
        outline-offset: 2px;
      }

      ha-card {
        border-radius: var(--m3-radius-card);
        background: var(--ha-card-background, var(--m3-surface-low));
        box-shadow: var(--ha-card-box-shadow, var(--md-sys-elevation-level1, 0 2px 4px rgba(0, 0, 0, 0.1)));
        overflow: hidden;
        color: var(--m3-on-surface);
        position: relative;
        width: 100%;
        max-width: 100%;
        box-sizing: border-box;
      }

      .toast {
        position: fixed;
        bottom: max(18px, env(safe-area-inset-bottom, 18px));
        left: 50%;
        transform: translateX(-50%) translateY(14px);
        background: var(--md-sys-color-inverse-surface, #313033);
        color: var(--md-sys-color-inverse-on-surface, #f4eff4);
        padding: 10px 16px;
        border-radius: var(--md-sys-shape-corner-extra-small, 4px);
        font-size: 13px;
        font-weight: 600;
        pointer-events: none;
        opacity: 0;
        transition: opacity var(--m3-effects-default), transform var(--m3-spatial-fast);
        z-index: 10005;
        display: flex;
        align-items: center;
        gap: 8px;
        max-width: calc(100vw - 32px);
        box-shadow: var(--md-sys-elevation-level3, 0 8px 24px rgba(0, 0, 0, 0.3));
      }
      .toast.show {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
      .toast.tone-info ha-icon {
        color: var(--m3-info);
      }
      .toast.tone-success ha-icon {
        color: var(--m3-good);
      }
      .toast.tone-error {
        background: var(--m3-error);
        color: var(--m3-on-primary);
      }
      .toast.tone-error ha-icon {
        color: var(--m3-on-primary);
      }

      /* HEADER */
      .header {
        padding: 16px 16px 14px;
        display: flex;
        flex-direction: column;
        border-bottom: 1px solid var(--m3-outline-variant);
        margin-bottom: 12px;
        gap: 4px;
      }
      .header-top-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        width: 100%;
      }
      .title {
        font-family: var(--ha-font-family-heading, var(--font-family, inherit));
        font-size: var(--md-sys-typescale-emphasized-headline-small-size, 22px);
        font-weight: var(--md-sys-typescale-emphasized-headline-small-weight, 600);
        line-height: var(--md-sys-typescale-headline-small-line-height, 28px);
        letter-spacing: var(--md-sys-typescale-headline-small-tracking, -0.01em);
        margin: 0;
        display: flex;
        align-items: center;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        min-width: 0;
        color: var(--m3-on-surface);
      }
      .header-subtitle-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        width: 100%;
        margin-top: 2px;
      }
      .subtitle {
        color: var(--m3-on-surface-variant);
        font-size: var(--md-sys-typescale-body-medium-size, 14px);
        line-height: var(--md-sys-typescale-body-medium-line-height, 20px);
        font-weight: var(--md-sys-typescale-body-medium-weight, 400);
        margin: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .header-state-chip {
        font-size: 11px;
        font-weight: 700;
        padding: 3px 10px;
        border-radius: var(--m3-radius-full);
        text-transform: uppercase;
        letter-spacing: 0.03em;
        background: var(--m3-surface-high);
        color: var(--m3-on-surface-variant);
        flex-shrink: 0;
      }
      .header-state-chip.charging {
        background: color-mix(in srgb, var(--m3-good) 16%, transparent);
        color: var(--m3-good);
      }
      .header-state-chip.driving {
        background: color-mix(in srgb, var(--m3-drive) 18%, transparent);
        color: var(--m3-drive);
      }
      .header-state-chip.climate {
        background: color-mix(in srgb, var(--m3-climate) 16%, transparent);
        color: var(--m3-climate);
      }
      .header-state-chip.alert {
        background: color-mix(in srgb, var(--m3-warn) 18%, transparent);
        color: var(--m3-warn);
      }

      .card-content {
        padding: 10px 12px 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        container-type: inline-size;
      }
      .card-content.no-header {
        padding: 10px;
      }
      .header + .card-content {
        padding-top: 0;
      }

      /* SUMMARY STRIP */
      .vehicle-summary-strip {
        position: relative;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 12px;
        border-radius: var(--m3-radius-inner);
        min-height: 40px;
        background: var(--m3-surface);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        cursor: pointer;
        transition: background var(--m3-effects-default), border-color var(--m3-effects-fast), transform var(--m3-spatial-fast);
        box-sizing: border-box;
      }
      .vehicle-summary-strip:hover {
        background: color-mix(in srgb, var(--m3-surface) 92%, var(--m3-on-surface));
        border-color: color-mix(in srgb, var(--m3-primary) 42%, transparent);
      }
      .vehicle-summary-strip:active {
        transform: scale(0.99);
      }
      .vehicle-summary-strip.charging {
        background: color-mix(in srgb, var(--m3-good) 12%, var(--m3-surface));
        border-color: color-mix(in srgb, var(--m3-good) 34%, transparent);
      }
      .vehicle-summary-strip.driving {
        background: color-mix(in srgb, var(--m3-drive) 12%, var(--m3-surface));
        border-color: color-mix(in srgb, var(--m3-drive) 34%, transparent);
      }
      .vehicle-summary-strip.climate {
        background: color-mix(in srgb, var(--m3-climate) 12%, var(--m3-surface));
        border-color: color-mix(in srgb, var(--m3-climate) 34%, transparent);
      }
      .vehicle-summary-strip.alert {
        background: color-mix(in srgb, var(--m3-warn) 14%, var(--m3-surface));
        border-color: color-mix(in srgb, var(--m3-warn) 38%, transparent);
      }
      .summary-strip-left {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        overflow: hidden;
        white-space: nowrap;
      }
      .summary-strip-right {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
        white-space: nowrap;
      }
      .summary-status-dot {
        width: 8px;
        height: 8px;
        border-radius: var(--m3-radius-full);
        flex-shrink: 0;
        background: var(--m3-on-surface-variant);
        opacity: 0.65;
      }
      .summary-status-dot.plugged {
        opacity: 1;
        background: var(--m3-info);
        box-shadow: 0 0 6px color-mix(in srgb, var(--m3-info) 55%, transparent);
      }
      .summary-status-dot.charging {
        opacity: 1;
        background: var(--m3-good);
        box-shadow: 0 0 7px color-mix(in srgb, var(--m3-good) 65%, transparent);
        animation: gentle-pulse 1.8s ease-in-out infinite;
      }
      .summary-status-dot.driving {
        opacity: 1;
        background: var(--m3-drive);
        box-shadow: 0 0 7px color-mix(in srgb, var(--m3-drive) 65%, transparent);
        animation: gentle-pulse 1.6s ease-in-out infinite;
      }
      .summary-status-dot.climate {
        opacity: 1;
        background: var(--m3-climate);
        box-shadow: 0 0 7px color-mix(in srgb, var(--m3-climate) 65%, transparent);
        animation: gentle-pulse 1.8s ease-in-out infinite;
      }
      .summary-status-dot.alert {
        opacity: 1;
        background: var(--m3-warn);
        box-shadow: 0 0 7px color-mix(in srgb, var(--m3-warn) 65%, transparent);
        animation: gentle-pulse 1.5s ease-in-out infinite;
      }
      .summary-status-label {
        font-size: 13.5px;
        font-weight: 700;
        color: var(--m3-on-surface);
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .summary-sep {
        opacity: 0.4;
        font-size: 12px;
      }
      .summary-meta-pill {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        color: var(--m3-on-surface-variant);
        font-size: 12.5px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .summary-meta-pill ha-icon {
        --mdc-icon-size: 14px;
      }
      .summary-meta-pill.clickable {
        position: relative;
        overflow: hidden;
        appearance: none;
        font-family: inherit;
        background: var(--m3-surface-highest);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        border-radius: var(--m3-radius-full);
        padding: 4px 10px;
        min-height: 32px;
        line-height: 1.25;
        cursor: pointer;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), border-color var(--m3-effects-fast), background-color var(--m3-effects-fast), color var(--m3-effects-fast);
      }
      .summary-meta-pill.clickable:hover {
        border-color: var(--m3-primary);
        color: var(--m3-on-surface);
        background: color-mix(in srgb, var(--m3-surface-highest) 90%, var(--m3-on-surface));
      }
      .summary-meta-pill.clickable:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.95);
      }
      .summary-meta-pill.clickable.home ha-icon {
        color: var(--m3-good);
      }
      .summary-meta-pill.clickable.away {
        background: color-mix(in srgb, var(--m3-info) 14%, transparent);
        border-color: color-mix(in srgb, var(--m3-info) 36%, transparent);
        color: var(--m3-info);
      }
      .summary-meta-pill.clickable.away:hover {
        background: color-mix(in srgb, var(--m3-info) 22%, transparent);
      }
      .summary-updated-text {
        font-size: 12px;
        font-weight: 600;
        color: var(--m3-on-surface-variant);
        font-variant-numeric: tabular-nums;
      }
      @media (max-width: 380px) {
        .summary-updated-text {
          display: none;
        }
      }
      .strip-circle-btn {
        position: relative;
        overflow: hidden;
        width: 34px;
        height: 34px;
        border-radius: var(--m3-radius-full);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: var(--m3-surface-highest);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        color: var(--m3-on-surface);
        cursor: pointer;
        padding: 0;
        flex-shrink: 0;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast), border-color var(--m3-effects-fast);
      }
      .strip-circle-btn:hover {
        border-color: var(--m3-primary);
        background: color-mix(in srgb, var(--m3-surface-highest) 88%, var(--m3-on-surface));
      }
      .strip-circle-btn:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.92);
      }
      .strip-circle-btn.locked {
        color: var(--m3-good);
        border-color: color-mix(in srgb, var(--m3-good) 36%, transparent);
        background: color-mix(in srgb, var(--m3-good) 14%, transparent);
      }
      .strip-circle-btn.unlocked {
        color: var(--m3-warn);
        border-color: color-mix(in srgb, var(--m3-warn) 44%, transparent);
        background: color-mix(in srgb, var(--m3-warn) 16%, transparent);
      }

      /* VEHICLE ZONE SUMMARY TILE */
      .vehicles-stack {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .vehicle-zone-card {
        position: relative;
        overflow: hidden;
        background: var(--m3-surface);
        border-radius: var(--m3-radius-inner);
        padding: 12px 13px 13px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 50%, transparent);
        transition: background var(--m3-effects-default), border-color var(--m3-effects-fast), box-shadow var(--m3-effects-default), transform var(--m3-spatial-fast);
        cursor: pointer;
      }
      .vehicle-zone-card:hover {
        border-color: color-mix(in srgb, var(--m3-primary) 42%, transparent);
        box-shadow: var(--md-sys-elevation-level2, 0 3px 10px rgba(0, 0, 0, 0.1));
      }
      .vehicle-zone-card:active {
        transform: scale(0.992);
      }
      .vehicle-zone-card.active-charging {
        background: color-mix(in srgb, var(--m3-good) 10%, var(--m3-surface));
        border-color: color-mix(in srgb, var(--m3-good) 42%, transparent);
        box-shadow: 0 3px 12px color-mix(in srgb, var(--m3-good) 14%, transparent);
      }
      .vehicle-zone-card.active-driving {
        background: color-mix(in srgb, var(--m3-drive) 10%, var(--m3-surface));
        border-color: color-mix(in srgb, var(--m3-drive) 42%, transparent);
        box-shadow: 0 3px 12px color-mix(in srgb, var(--m3-drive) 14%, transparent);
      }
      .vehicle-zone-card.active-climate {
        background: color-mix(in srgb, var(--m3-climate) 10%, var(--m3-surface));
        border-color: color-mix(in srgb, var(--m3-climate) 42%, transparent);
        box-shadow: 0 3px 12px color-mix(in srgb, var(--m3-climate) 14%, transparent);
      }
      .vehicle-zone-card.state-alert {
        background: color-mix(in srgb, var(--m3-warn) 10%, var(--m3-surface));
        border-color: color-mix(in srgb, var(--m3-warn) 46%, transparent);
        box-shadow: 0 3px 12px color-mix(in srgb, var(--m3-warn) 14%, transparent);
      }

      .summary-sparkline-layer {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 54px;
        pointer-events: none;
        opacity: 0.22;
        z-index: 0;
      }
      .summary-sparkline-svg {
        width: 100%;
        height: 100%;
        display: block;
      }

      .vehicle-zone-header {
        position: relative;
        z-index: 1;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        width: 100%;
        min-width: 0;
      }
      .vehicle-zone-identity {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
        flex: 1;
        overflow: visible;
      }
      .vehicle-thumb-wrap {
        width: 72px;
        height: 44px;
        border-radius: var(--m3-radius-md);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        padding: 3px 5px;
        box-sizing: border-box;
        background: var(--m3-surface-high);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        position: relative;
        overflow: visible;
      }
      .vehicle-thumb-wrap.active-charging {
        border-color: color-mix(in srgb, var(--m3-good) 45%, transparent);
        box-shadow: 0 0 10px color-mix(in srgb, var(--m3-good) 22%, transparent);
      }
      .vehicle-thumb-wrap.active-driving {
        border-color: color-mix(in srgb, var(--m3-drive) 45%, transparent);
        box-shadow: 0 0 10px color-mix(in srgb, var(--m3-drive) 24%, transparent);
      }
      .vehicle-thumb-wrap.active-climate {
        border-color: color-mix(in srgb, var(--m3-climate) 45%, transparent);
        box-shadow: 0 0 10px color-mix(in srgb, var(--m3-climate) 22%, transparent);
      }
      .vehicle-thumb-img {
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
        border-radius: inherit;
        overflow: hidden;
      }

      .vehicle-icon-wrap {
        width: 40px;
        height: 40px;
        border-radius: var(--m3-radius-md);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        position: relative;
        overflow: visible;
        background: var(--m3-surface-highest);
        color: var(--m3-on-surface-variant);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 50%, transparent);
      }
      .vehicle-icon-wrap.compact {
        width: 36px;
        height: 36px;
        border-radius: var(--m3-radius-md);
      }
      .vehicle-icon-wrap.active-charging {
        background: color-mix(in srgb, var(--m3-good) 20%, transparent);
        color: var(--m3-good);
        border-color: color-mix(in srgb, var(--m3-good) 45%, transparent);
        box-shadow: 0 0 8px color-mix(in srgb, var(--m3-good) 22%, transparent);
      }
      .vehicle-icon-wrap.active-driving {
        background: color-mix(in srgb, var(--m3-drive) 20%, transparent);
        color: var(--m3-drive);
        border-color: color-mix(in srgb, var(--m3-drive) 45%, transparent);
        box-shadow: 0 0 8px color-mix(in srgb, var(--m3-drive) 22%, transparent);
      }
      .vehicle-icon-wrap.active-climate {
        background: color-mix(in srgb, var(--m3-climate) 20%, transparent);
        color: var(--m3-climate);
        border-color: color-mix(in srgb, var(--m3-climate) 45%, transparent);
        box-shadow: 0 0 8px color-mix(in srgb, var(--m3-climate) 22%, transparent);
      }

      .vehicle-zone-title-wrap {
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
        flex: 1;
        overflow: hidden;
      }
      .vehicle-zone-title-row {
        display: flex;
        align-items: center;
        flex-wrap: nowrap;
        gap: 5px;
        min-width: 0;
        overflow: hidden;
      }
      .unit-alert-strip {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 5px;
        padding-top: 6px;
        margin-top: 1px;
        border-top: 1px solid color-mix(in srgb, var(--m3-outline-variant) 42%, transparent);
      }
      .icon-corner-badge {
        position: absolute;
        top: -4px;
        right: -4px;
        min-width: 17px;
        height: 17px;
        padding: 0 4px;
        border-radius: var(--m3-radius-full);
        font-size: 10.5px;
        font-weight: 800;
        line-height: 17px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 0 0 2px var(--m3-surface);
        pointer-events: none;
        z-index: 2;
      }
      .icon-corner-badge.danger { background: var(--m3-danger); color: var(--m3-on-error, #fff); }
      .icon-corner-badge.warning { background: var(--m3-warn); color: var(--m3-on-surface, #111); }
      .icon-corner-badge.info { background: var(--m3-info, var(--m3-primary)); color: var(--m3-on-primary, #fff); }
      .icon-corner-badge.neutral { background: var(--m3-surface-highest); color: var(--m3-on-surface); }
      .icon-corner-badge.narrow-fallback { display: none; }
      @container (max-width: 340px) {
        .zone-inline-chip.compact-inline { display: none; }
        .icon-corner-badge.narrow-fallback { display: inline-flex; }
      }
      .vehicle-zone-title {
        font-family: var(--ha-font-family-heading, var(--font-family, inherit));
        font-size: var(--md-sys-typescale-title-medium-size, 16px);
        font-weight: 700;
        color: var(--m3-on-surface);
        margin: 0;
        line-height: 1.2;
        letter-spacing: -0.01em;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .vehicle-zone-subtitle {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 13px;
        font-weight: 600;
        color: var(--m3-on-surface-variant);
        min-width: 0;
        line-height: 1.25;
      }
      .vehicle-sub-inline {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        min-width: 0;
        overflow: hidden;
      }
      .vehicle-sub-inline ha-icon {
        --mdc-icon-size: 14px;
        flex-shrink: 0;
      }
      .vehicle-sub-inline.active-charging {
        color: var(--m3-good);
      }
      .vehicle-sub-inline.active-climate {
        color: var(--m3-climate);
      }
      .vehicle-sub-inline.active-driving {
        color: var(--m3-drive);
      }
      .sub-truncate {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .vehicle-inline-tray-btn {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 3px 9px;
        min-height: 26px;
        border-radius: var(--m3-radius-full);
        background: var(--m3-surface-high);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        color: var(--m3-on-surface);
        font-family: inherit;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast), border-color var(--m3-effects-fast);
      }
      .vehicle-inline-tray-btn ha-icon {
        --mdc-icon-size: 14px;
        color: var(--m3-on-surface-variant);
      }
      .vehicle-inline-tray-btn.open,
      .vehicle-inline-tray-btn:hover {
        border-color: color-mix(in srgb, var(--m3-primary) 45%, transparent);
        background: var(--m3-primary-container);
        color: var(--m3-on-primary-container);
      }
      .vehicle-inline-tray-btn:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.95);
      }

      /* RIGHT READOUT: HERO VS DUAL RINGS */
      .vehicle-zone-primary {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        justify-content: center;
        flex-shrink: 0;
        font-variant-numeric: tabular-nums;
      }
      .vehicle-primary-val {
        font-family: var(--ha-font-family-heading, var(--font-family, inherit));
        font-size: 26px;
        font-weight: 800;
        line-height: 1;
        color: var(--m3-on-surface);
        letter-spacing: -0.03em;
      }
      .vehicle-primary-sub {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 13px;
        font-weight: 700;
        color: var(--m3-on-surface-variant);
        margin-top: 3px;
        white-space: nowrap;
      }
      .vehicle-plug-inline.charging {
        color: var(--m3-good);
      }
      .vehicle-plug-inline.plugged {
        color: var(--m3-info);
      }

      .summary-rings-pair {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }
      .summary-ring-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
      }
      .summary-ring-wrap {
        position: relative;
        width: 44px;
        height: 44px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .summary-ring-svg {
        width: 100%;
        height: 100%;
        transform: rotate(-90deg);
      }
      .summary-ring-val {
        position: absolute;
        font-size: 11.5px;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
        color: var(--m3-on-surface);
      }
      .summary-ring-label {
        font-size: 11px;
        font-weight: 600;
        color: var(--m3-on-surface-variant);
        line-height: 1;
      }

      /* EXPANDABLE TELEMETRY TRAY */
      .vehicle-telemetry-tray {
        position: relative;
        z-index: 1;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(84px, 1fr));
        gap: 6px;
        margin-top: 4px;
        padding-top: 7px;
        border-top: 1px dashed var(--m3-outline-variant);
      }
      .telemetry-mini-card {
        position: relative;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 7px 10px;
        border-radius: var(--m3-radius-md);
        background: var(--m3-surface-high);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 50%, transparent);
        cursor: pointer;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), border-color var(--m3-effects-fast), background var(--m3-effects-fast);
      }
      .telemetry-mini-card:hover {
        border-color: var(--m3-primary);
        background: var(--m3-surface-highest);
      }
      .telemetry-mini-card:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.97);
      }
      .t-mini-label {
        font-size: 11.5px;
        font-weight: 600;
        color: var(--m3-on-surface-variant);
        white-space: nowrap;
      }
      .t-mini-val {
        font-size: 12.5px;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
        color: var(--m3-on-surface);
        white-space: nowrap;
      }
      .t-mini-val.tone-good {
        color: var(--m3-good);
      }
      .t-mini-val.tone-accent {
        color: var(--m3-primary);
      }
      .t-mini-val.tone-danger {
        color: var(--m3-danger);
      }

      /* HAIRLINE BATTERY PROGRESS BAR (M3E) */
      .tile-hairline {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 4px;
        display: flex;
        align-items: center;
        gap: 4px;
        background: transparent;
        z-index: 2;
      }
      .tile-hairline-fill {
        height: 100%;
        position: relative;
        overflow: hidden;
        flex-shrink: 0;
        border-radius: var(--m3-radius-full);
        transition: width 0.3s ease;
      }
      .tile-hairline-rest {
        flex: 1;
        min-width: 4px;
        height: 100%;
        border-radius: var(--m3-radius-full);
        background: var(--md-sys-color-secondary-container, var(--m3-surface-highest));
        position: relative;
      }
      .tile-hairline-rest::after {
        content: "";
        position: absolute;
        right: 0;
        top: 50%;
        transform: translateY(-50%);
        width: 4px;
        height: 4px;
        border-radius: var(--m3-radius-full);
        background: var(--m3-primary);
      }
      .tile-hairline-fill.charging-shimmer::after {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(
          90deg,
          transparent 0%,
          rgba(255, 255, 255, 0.65) 50%,
          transparent 100%
        );
        animation: battery-shimmer 1.8s infinite linear;
      }
      @keyframes battery-shimmer {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(200%); }
      }
      .tile-hairline-limit {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 2px;
        background: var(--m3-on-surface);
        opacity: 0.6;
      }

      /* INLINE CHIPS & FOOTER STRIP */
      .zone-inline-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 9px;
        border-radius: var(--m3-radius-full);
        font-size: 12px;
        font-weight: 700;
        line-height: 1.25;
        white-space: nowrap;
        flex-shrink: 0;
        border: 1px solid transparent;
        font-family: inherit;
        font-variant-numeric: tabular-nums;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast), border-color var(--m3-effects-fast);
      }
      .zone-inline-chip.clickable {
        position: relative;
        overflow: hidden;
        cursor: pointer;
        min-height: 32px;
      }
      .zone-inline-chip.clickable:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.95);
      }
      .zone-inline-chip.neutral {
        background: var(--m3-surface-highest);
        color: var(--m3-on-surface-variant);
        border-color: color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
      }
      .zone-inline-chip.info {
        background: color-mix(in srgb, var(--m3-info) 16%, transparent);
        color: var(--m3-info);
        border-color: color-mix(in srgb, var(--m3-info) 32%, transparent);
      }
      .zone-inline-chip.success {
        background: color-mix(in srgb, var(--m3-good) 16%, transparent);
        color: var(--m3-good);
        border-color: color-mix(in srgb, var(--m3-good) 32%, transparent);
      }
      .zone-inline-chip.warning {
        background: color-mix(in srgb, var(--m3-warn) 16%, transparent);
        color: var(--m3-warn);
        border-color: color-mix(in srgb, var(--m3-warn) 36%, transparent);
      }
      .zone-inline-chip.danger {
        background: color-mix(in srgb, var(--m3-danger) 16%, transparent);
        color: var(--m3-danger);
        border-color: color-mix(in srgb, var(--m3-danger) 36%, transparent);
      }
      .zone-inline-chip.driving {
        background: color-mix(in srgb, var(--m3-drive) 16%, transparent);
        color: var(--m3-drive);
        border-color: color-mix(in srgb, var(--m3-drive) 36%, transparent);
      }
      .zone-inline-chip.location {
        background: color-mix(in srgb, var(--m3-good) 14%, transparent);
        color: var(--m3-good);
        border-color: color-mix(in srgb, var(--m3-good) 32%, transparent);
      }
      .zone-inline-chip.location.away {
        background: color-mix(in srgb, var(--m3-info) 16%, transparent);
        color: var(--m3-info);
        border-color: color-mix(in srgb, var(--m3-info) 34%, transparent);
      }

      .vehicle-footer-strip {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: nowrap;
        min-width: 0;
        gap: 6px;
        padding: 2px 2px 0;
      }
      .footer-chips {
        display: flex;
        align-items: center;
        flex-wrap: nowrap;
        gap: 5px;
        min-width: 0;
        flex: 1;
        overflow-x: auto;
        scrollbar-width: none;
        -ms-overflow-style: none;
      }
      .footer-chips::-webkit-scrollbar {
        display: none;
      }
      .footer-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 5px 11px;
        min-height: 32px;
        border-radius: var(--m3-radius-full);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        background: var(--m3-surface);
        color: var(--m3-on-surface-variant);
        font-family: inherit;
        font-size: 12px;
        font-weight: 700;
        white-space: nowrap;
        flex-shrink: 0;
        cursor: pointer;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast), border-color var(--m3-effects-fast), color var(--m3-effects-fast);
      }
      .footer-chip:hover {
        border-color: var(--m3-primary);
        color: var(--m3-on-surface);
        background: var(--m3-surface-high);
      }
      .footer-chip:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.95);
      }
      .footer-chip.info {
        background: color-mix(in srgb, var(--m3-info) 14%, transparent);
        border-color: color-mix(in srgb, var(--m3-info) 38%, transparent);
        color: var(--m3-info);
      }
      .footer-chip.success {
        background: color-mix(in srgb, var(--m3-good) 14%, transparent);
        border-color: color-mix(in srgb, var(--m3-good) 38%, transparent);
        color: var(--m3-good);
      }
      .footer-chip.warning {
        background: color-mix(in srgb, var(--m3-warn) 16%, transparent);
        border-color: color-mix(in srgb, var(--m3-warn) 42%, transparent);
        color: var(--m3-warn);
      }
      .footer-command-link {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        flex-shrink: 0;
        white-space: nowrap;
        background: none;
        border: none;
        padding: 6px 8px;
        border-radius: var(--m3-radius-full);
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 700;
        color: var(--m3-primary);
        cursor: pointer;
        transition: background var(--m3-effects-fast), transform var(--m3-spatial-fast);
      }
      .footer-command-link:hover {
        background: var(--m3-state-hover);
      }
      .footer-command-link:active {
        transform: scale(0.96);
      }

      /* ANIMATIONS */
      @keyframes spin-slow {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
      .spin-icon {
        animation: spin-slow 2.5s linear infinite;
        display: inline-flex;
      }
      .spin-fast {
        animation: spin-slow 0.85s linear infinite;
        display: inline-flex;
      }
      @keyframes gentle-pulse {
        0%, 100% { opacity: 0.78; transform: scale(0.95); }
        50% { opacity: 1; transform: scale(1.08); }
      }
      .pulse-icon {
        animation: gentle-pulse 1.8s ease-in-out infinite;
        display: inline-flex;
      }

      /* POPUP MODAL COMMAND CENTER & BOTTOM SHEET */
      @keyframes ha-popup-backdrop-fade-in { from { opacity: 0; } to { opacity: 1; } }
      @keyframes ha-popup-backdrop-fade-out { from { opacity: 1; } to { opacity: 0; } }
      @keyframes ha-popup-dialog-in {
        from { opacity: 0; transform: translateY(20px) scale(0.96); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes ha-popup-dialog-out {
        from { opacity: 1; transform: translateY(0) scale(1); }
        to { opacity: 0; transform: translateY(12px) scale(0.97); }
      }
      @keyframes ha-popup-sheet-in {
        from { transform: translateY(100%); opacity: 0.5; }
        to { transform: translateY(0); opacity: 1; }
      }
      @keyframes ha-popup-sheet-out {
        from { transform: translateY(0); opacity: 1; }
        to { transform: translateY(100%); opacity: 0; }
      }

      .popup-overlay {
        position: fixed;
        inset: 0;
        background-color: var(--mdc-dialog-scrim-color, var(--dialog-backdrop-background, rgba(0, 0, 0, 0.32)));
        backdrop-filter: var(--ha-dialog-scrim-backdrop-filter, var(--dialog-backdrop-filter, none));
        -webkit-backdrop-filter: var(--ha-dialog-scrim-backdrop-filter, var(--dialog-backdrop-filter, none));
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 16px;
        box-sizing: border-box;
        overscroll-behavior: contain;
        z-index: 9999;
        animation: ha-popup-backdrop-fade-in var(--m3-effects-default) forwards;
        will-change: opacity;
      }
      .popup-overlay.closing {
        animation: ha-popup-backdrop-fade-out var(--m3-effects-fast) forwards;
      }
      .popup-content {
        background-color: var(--ha-dialog-surface-background, var(--m3-surface-high));
        padding: 16px 18px 20px;
        border-radius: var(--ha-dialog-border-radius, var(--m3-radius-card));
        width: 100%;
        max-width: 520px;
        max-height: 90vh;
        overflow: hidden;
        overscroll-behavior: contain;
        touch-action: pan-y;
        color: var(--m3-on-surface);
        display: flex;
        flex-direction: column;
        gap: 10px;
        box-shadow: var(--md-sys-elevation-level3, 0 16px 40px rgba(0, 0, 0, 0.35));
        border: none;
        box-sizing: border-box;
        animation: ha-popup-dialog-in var(--m3-spatial-default) forwards;
        will-change: transform, opacity;
      }
      .popup-content.closing {
        animation: ha-popup-dialog-out var(--m3-effects-fast) forwards;
      }
      .drag-handle {
        display: none;
      }
      .popup-header {
        display: flex;
        align-items: center;
        justify-content: flex-start;
        gap: 10px;
        padding-bottom: 10px;
        border-bottom: 1px solid var(--m3-outline-variant);
        flex-shrink: 0;
      }
      .popup-header-left {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
        flex: 1;
      }
      .popup-title-stack {
        min-width: 0;
      }
      .popup-header h3 {
        margin: 0;
        font-family: var(--ha-font-family-heading, var(--font-family, inherit));
        font-size: var(--md-sys-typescale-title-large-size, 1.15rem);
        font-weight: var(--md-sys-typescale-emphasized-title-large-weight, 600);
        line-height: var(--md-sys-typescale-title-large-line-height, 1.3);
        color: var(--ha-dialog-header-title-color, var(--m3-on-surface));
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .popup-header-sub {
        font-size: 12px;
        color: var(--m3-on-surface-variant);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .popup-header-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-left: auto;
        flex-shrink: 0;
      }
      .close-button {
        position: relative;
        overflow: hidden;
        background: transparent;
        border: none;
        width: 40px;
        height: 40px;
        padding: 0;
        cursor: pointer;
        color: var(--m3-on-surface-variant);
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: var(--m3-radius-full);
        flex-shrink: 0;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast), color var(--m3-effects-fast);
      }
      .close-button:hover {
        background-color: var(--m3-state-hover);
        color: var(--m3-on-surface);
      }
      .close-button:active {
        background-color: var(--m3-state-press);
        border-radius: var(--m3-radius-md);
        transform: scale(0.92);
      }
      .close-button ha-icon { --mdc-icon-size: 20px; }

      .vehicle-switcher-row {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .vehicle-switch-pill {
        position: relative;
        overflow: hidden;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 6px 12px;
        min-height: 36px;
        border-radius: 10px;
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        background: var(--m3-surface-high);
        color: var(--m3-on-surface-variant);
        font-family: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast), color var(--m3-effects-fast), border-color var(--m3-effects-fast);
      }
      .vehicle-switch-pill:hover {
        color: var(--m3-on-surface);
        background: var(--m3-surface-highest);
      }
      .vehicle-switch-pill:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.95);
      }
      .vehicle-switch-pill.active {
        border-radius: var(--m3-radius-full);
        background: var(--m3-primary-container);
        border-color: color-mix(in srgb, var(--m3-primary) 45%, transparent);
        color: var(--m3-on-primary-container);
        font-weight: 700;
      }

      .popup-tabs {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        background: transparent;
        padding: 0;
        gap: 2px;
        width: 100%;
        flex-shrink: 0;
        box-sizing: border-box;
      }
      .popup-tabs.three-col,
      .popup-tabs.stats-tabs {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
      .popup-tabs.inline-tabs {
        margin-bottom: 2px;
      }
      .popup-tab {
        position: relative;
        overflow: hidden;
        min-width: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 3px;
        padding: 8px 6px;
        min-height: 40px;
        border-radius: 8px;
        background: var(--m3-surface-highest);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 45%, transparent);
        color: var(--m3-on-surface-variant);
        font-family: inherit;
        font-size: 0.72rem;
        line-height: 1.15;
        font-weight: 600;
        text-align: center;
        white-space: normal;
        cursor: pointer;
        user-select: none;
        box-sizing: border-box;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast), color var(--m3-effects-fast), border-color var(--m3-effects-fast);
      }
      .popup-tab:first-child {
        border-start-start-radius: var(--m3-radius-full);
        border-end-start-radius: var(--m3-radius-full);
      }
      .popup-tab:last-child {
        border-start-end-radius: var(--m3-radius-full);
        border-end-end-radius: var(--m3-radius-full);
      }
      .popup-tab ha-icon {
        --mdc-icon-size: 16px;
        flex-shrink: 0;
      }
      .popup-tab:hover {
        color: var(--m3-on-surface);
        background: var(--m3-state-hover);
      }
      .popup-tab:active {
        border-radius: 10px;
        transform: scale(0.96);
      }
      .popup-tab.active-tab {
        border-radius: var(--m3-radius-full);
        background: var(--m3-secondary-container);
        color: var(--m3-on-secondary-container);
        border-color: color-mix(in srgb, var(--m3-primary) 40%, transparent);
        font-weight: 700;
        box-shadow: var(--md-sys-elevation-level1, 0 2px 6px rgba(0, 0, 0, 0.14));
      }
      .popup-tab.active-tab ha-icon {
        color: var(--m3-on-secondary-container);
      }
      @media (max-width: 460px) {
        .popup-tabs {
          grid-template-columns: repeat(4, minmax(0, 1fr));
        }
        .popup-tabs.three-col,
        .popup-tabs.stats-tabs {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
        .popup-tab {
          padding: 7px 3px;
          font-size: 0.68rem;
        }
        .popup-tab ha-icon {
          --mdc-icon-size: 15px;
        }
      }

      .modal-scroll-area {
        overflow-y: auto;
        overscroll-behavior: contain;
        -webkit-overflow-scrolling: touch;
        touch-action: pan-y;
        max-height: 60vh;
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding-right: 3px;
      }
      .thin-scroll::-webkit-scrollbar {
        width: 5px;
      }
      .thin-scroll::-webkit-scrollbar-thumb {
        background: color-mix(in srgb, var(--m3-on-surface-variant) 35%, transparent);
        border-radius: var(--m3-radius-full);
      }

      .view-container {
        display: flex;
        flex-direction: column;
        gap: 10px;
        animation-duration: 0.22s;
        animation-fill-mode: both;
      }
      .slide-left { animation-name: slideLeft; }
      .slide-right { animation-name: slideRight; }
      @keyframes slideLeft {
        from { opacity: 0; transform: translateX(14px); }
        to { opacity: 1; transform: translateX(0); }
      }
      @keyframes slideRight {
        from { opacity: 0; transform: translateX(-14px); }
        to { opacity: 1; transform: translateX(0); }
      }

      .passable-section-card {
        background: var(--m3-surface);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 50%, transparent);
        border-radius: var(--m3-radius-lg);
        padding: 12px 13px;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .passable-section-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
      }
      .passable-section-title {
        font-size: 11.5px;
        font-weight: 800;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--m3-on-surface-variant);
      }

      /* OVERVIEW HERO VISUAL */
      .viz-container {
        position: relative;
        min-height: 205px;
        background: var(--m3-surface);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 50%, transparent);
        border-radius: var(--m3-radius-lg);
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      .viz-container.engine-active {
        border-color: color-mix(in srgb, var(--m3-drive) 42%, transparent);
      }
      .charging-effect,
      .climate-flow-container,
      .engine-motion-container {
        position: absolute;
        inset: 0;
        pointer-events: none;
        overflow: hidden;
      }
      .charge-beam {
        position: absolute;
        bottom: 0;
        width: 40px;
        background: linear-gradient(to top, color-mix(in srgb, var(--m3-good) 45%, transparent), transparent);
        filter: blur(8px);
        opacity: 0;
        transform-origin: bottom;
      }
      .b1 { left: 20%; height: 60%; animation: chargeRise infinite ease-in; }
      .b2 { left: 50%; height: 80%; transform: translateX(-50%); animation: chargeRise infinite ease-in; }
      .b3 { right: 20%; height: 50%; animation: chargeRise infinite ease-in; }
      @keyframes chargeRise {
        0% { transform: scaleY(0); opacity: 0; }
        20% { opacity: 0.65; }
        100% { transform: scaleY(1.2); opacity: 0; }
      }
      .flow-stream {
        position: absolute;
        background: linear-gradient(
          90deg,
          transparent 0%,
          color-mix(in srgb, var(--m3-climate) 45%, transparent) 50%,
          transparent 100%
        );
        border-radius: 10px;
        filter: blur(5px);
        opacity: 0;
      }
      .s1 { top: 32%; left: 10%; width: 40%; height: 14px; animation: windFlow 3s infinite linear; }
      .s2 { top: 48%; left: 5%; width: 60%; height: 22px; animation: windFlow 4s infinite linear 1.2s; }
      .s3 { top: 62%; left: 15%; width: 50%; height: 12px; animation: windFlow 3.5s infinite linear 0.5s; }
      @keyframes windFlow {
        0% { transform: translateX(-90px) scaleX(0.5); opacity: 0; }
        25%, 75% { opacity: 0.6; }
        100% { transform: translateX(100px) scaleX(1.2); opacity: 0; }
      }
      .motion-streak {
        position: absolute;
        bottom: 18px;
        height: 4px;
        border-radius: var(--m3-radius-full);
        background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--m3-drive) 60%, transparent), transparent);
        animation: windFlow 1.8s infinite linear;
      }
      .m1 { left: 12%; width: 35%; }
      .m2 { left: 45%; width: 40%; animation-delay: 0.8s; }

      .car-image-wrapper {
        position: relative;
        width: 100%;
        height: 195px;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1;
        pointer-events: none;
      }
      .car-img {
        max-width: 80%;
        max-height: 82%;
        object-fit: contain;
        filter: drop-shadow(0px 4px 8px rgba(0, 0, 0, 0.22));
      }
      .fallback-icon {
        --mdc-icon-size: 120px;
        color: var(--m3-on-surface-variant);
        opacity: 0.4;
      }
      .door-overlay {
        position: absolute;
        overflow: hidden;
        top: 10px;
        left: 10px;
        background: var(--m3-surface-high);
        padding: 6px 12px;
        min-height: 32px;
        box-sizing: border-box;
        border-radius: var(--m3-radius-full);
        display: flex;
        align-items: center;
        gap: 5px;
        font-size: 12px;
        font-weight: 700;
        z-index: 2;
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        cursor: pointer;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast);
      }
      .door-overlay:hover {
        background: var(--m3-surface-highest);
      }
      .door-overlay:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.95);
      }
      .door-overlay.closed { color: var(--m3-good); }
      .door-overlay.open { color: var(--m3-danger); }
      .door-overlay ha-icon { --mdc-icon-size: 16px; }

      .overlay-icon {
        position: absolute;
        overflow: hidden;
        background: var(--m3-surface-high);
        border-radius: var(--m3-radius-full);
        width: 38px;
        height: 38px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: var(--md-sys-elevation-level1, 0 2px 6px rgba(0, 0, 0, 0.18));
        cursor: pointer;
        z-index: 2;
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        color: var(--m3-on-surface);
        padding: 0;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast);
      }
      .overlay-icon:hover {
        background: var(--m3-surface-highest);
      }
      .overlay-icon:active {
        border-radius: var(--m3-radius-md);
        transform: scale(0.92);
      }
      .top-right { top: 10px; right: 10px; }
      .bottom-left { bottom: 10px; left: 10px; }
      .bottom-right { bottom: 10px; right: 10px; }

      .climate-bubble {
        position: absolute;
        top: 46%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: var(--m3-surface-high);
        width: 74px;
        height: 74px;
        border-radius: var(--m3-radius-full);
        border: 2px solid;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        z-index: 4;
        font-variant-numeric: tabular-nums;
      }
      .climate-bubble ha-icon { --mdc-icon-size: 24px; }
      .climate-bubble span { font-size: 15px; font-weight: 800; }

      .battery-ring-container {
        position: absolute;
        overflow: hidden;
        border-radius: var(--m3-radius-full);
        bottom: 6px;
        left: 50%;
        transform: translateX(-50%);
        width: 86px;
        height: 86px;
        z-index: 3;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }
      .battery-ring {
        width: 100%;
        height: 100%;
        transform: rotate(90deg);
      }
      .ring-bg {
        fill: var(--m3-surface-high);
        stroke: var(--m3-outline-variant);
        stroke-width: 8;
      }
      .ring-progress {
        fill: none;
        stroke-width: 8;
        stroke-linecap: round;
        transition: stroke-dashoffset 0.5s ease;
      }
      .battery-ring-content {
        position: absolute;
        display: flex;
        flex-direction: column;
        align-items: center;
        line-height: 1.05;
        font-variant-numeric: tabular-nums;
      }
      .ring-val {
        font-size: 16px;
        font-weight: 800;
        color: var(--m3-on-surface);
      }
      .ring-range {
        font-size: 11px;
        font-weight: 600;
        color: var(--m3-on-surface-variant);
      }
      .ring-charge-icon {
        --mdc-icon-size: 15px;
        color: var(--m3-good);
      }

      /* 4-KPI GRID */
      .vehicle-kpi-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 7px;
      }
      @media (max-width: 480px) {
        .vehicle-kpi-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .vehicle-kpi-card {
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding: 9px 11px;
        border-radius: var(--m3-radius-md);
        background: var(--m3-surface);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 50%, transparent);
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), border-color var(--m3-effects-fast), background var(--m3-effects-fast);
      }
      .vehicle-kpi-card.clickable {
        position: relative;
        overflow: hidden;
        cursor: pointer;
      }
      .vehicle-kpi-card.clickable:hover {
        border-color: var(--m3-primary);
        background: var(--m3-surface-high);
      }
      .vehicle-kpi-card.clickable:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.97);
      }
      .kpi-label {
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.04em;
        color: var(--m3-on-surface-variant);
      }
      .kpi-val {
        font-size: 16px;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
        color: var(--m3-on-surface);
      }
      .kpi-val.good { color: var(--m3-good); }
      .kpi-val.warn { color: var(--m3-warn); }
      .kpi-val.danger { color: var(--m3-danger); }
      .kpi-sub {
        font-size: 12px;
        color: var(--m3-on-surface-variant);
      }

      .quick-actions-banner {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
      }
      .quick-actions-sub {
        font-size: 12px;
        color: var(--m3-on-surface-variant);
        margin-top: 2px;
      }
      .quick-actions-btns {
        display: flex;
        gap: 6px;
      }
      .pill-nav-btn {
        padding: 8px 14px;
        min-height: 36px;
        border-radius: var(--m3-radius-full);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        background: var(--m3-surface-highest);
        color: var(--m3-on-surface);
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast);
      }
      .pill-nav-btn:hover {
        background: color-mix(in srgb, var(--m3-surface-highest) 88%, var(--m3-on-surface));
      }
      .pill-nav-btn:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.95);
      }
      .pill-nav-btn.primary {
        background: var(--m3-primary);
        border-color: transparent;
        color: var(--m3-on-primary);
      }
      .pill-nav-btn.primary:hover {
        filter: brightness(1.06);
      }

      /* LOCATION & EMBEDDED MAP SECTION */
      .location-section-card {
        gap: 10px;
      }
      .location-card-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        cursor: pointer;
        user-select: none;
      }
      .location-identity {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
        flex: 1 1 180px;
      }
      .location-badge-icon {
        width: 36px;
        height: 36px;
        border-radius: var(--m3-radius-md);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        background: var(--m3-surface-highest);
        color: var(--m3-on-surface-variant);
      }
      .location-badge-icon ha-icon {
        --mdc-icon-size: 18px;
      }
      .location-badge-icon.home {
        background: color-mix(in srgb, var(--m3-good) 16%, transparent);
        color: var(--m3-good);
      }
      .location-badge-icon.away {
        background: color-mix(in srgb, var(--m3-info) 16%, transparent);
        color: var(--m3-info);
      }
      .location-title-group {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .location-title-row {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .location-status-chip {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: var(--m3-radius-full);
        font-size: 11px;
        font-weight: 700;
        line-height: 1.3;
        background: var(--m3-surface-highest);
        color: var(--m3-on-surface-variant);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
      }
      .location-status-chip.home {
        background: color-mix(in srgb, var(--m3-good) 14%, transparent);
        color: var(--m3-good);
        border-color: color-mix(in srgb, var(--m3-good) 32%, transparent);
      }
      .location-status-chip.away {
        background: color-mix(in srgb, var(--m3-info) 15%, transparent);
        color: var(--m3-info);
        border-color: color-mix(in srgb, var(--m3-info) 34%, transparent);
      }
      .location-sub-text {
        font-size: 12px;
        color: var(--m3-on-surface-variant);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .location-header-actions {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
      }
      .location-directions-btn,
      .location-toggle-btn {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 6px 12px;
        min-height: 34px;
        border-radius: var(--m3-radius-full);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        background: var(--m3-surface-highest);
        color: var(--m3-on-surface);
        font-family: inherit;
        font-size: 12px;
        font-weight: 700;
        line-height: 1.25;
        text-decoration: none;
        cursor: pointer;
        box-sizing: border-box;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), border-color var(--m3-effects-fast), background-color var(--m3-effects-fast);
      }
      .location-directions-btn ha-icon,
      .location-toggle-btn ha-icon {
        --mdc-icon-size: 15px;
      }
      .location-directions-btn:hover,
      .location-toggle-btn:hover {
        border-color: var(--m3-primary);
      }
      .location-directions-btn:active,
      .location-toggle-btn:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.95);
      }
      .location-toggle-btn.active {
        background: var(--m3-primary);
        border-color: transparent;
        color: var(--m3-on-primary);
      }
      .location-map-body {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding-top: 8px;
        border-top: 1px solid var(--m3-outline-variant);
      }
      .location-map-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .location-trail-meta {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .location-trail-label {
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--m3-on-surface-variant);
      }
      .map-trail-group {
        display: inline-flex;
        align-items: center;
        background: transparent;
        border: none;
        padding: 0;
        gap: 2px;
      }
      .map-trail-btn {
        position: relative;
        overflow: hidden;
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 45%, transparent);
        background: var(--m3-surface-high);
        color: var(--m3-on-surface-variant);
        font-family: inherit;
        font-size: 11.5px;
        font-weight: 700;
        min-height: 32px;
        padding: 4px 11px;
        border-radius: 6px;
        cursor: pointer;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast), color var(--m3-effects-fast), border-color var(--m3-effects-fast);
      }
      .map-trail-btn:first-child {
        border-start-start-radius: var(--m3-radius-full);
        border-end-start-radius: var(--m3-radius-full);
      }
      .map-trail-btn:last-child {
        border-start-end-radius: var(--m3-radius-full);
        border-end-end-radius: var(--m3-radius-full);
      }
      .map-trail-btn:hover {
        color: var(--m3-on-surface);
        background: var(--m3-state-hover);
      }
      .map-trail-btn:active {
        transform: scale(0.94);
      }
      .map-trail-btn.active {
        border-radius: var(--m3-radius-full);
        background: var(--m3-primary);
        border-color: var(--m3-primary);
        color: var(--m3-on-primary);
      }
      .location-info-btn {
        position: relative;
        overflow: hidden;
        width: 36px;
        height: 36px;
        border-radius: var(--m3-radius-full);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        background: var(--m3-surface-highest);
        color: var(--m3-on-surface-variant);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 0;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), color var(--m3-effects-fast), border-color var(--m3-effects-fast);
      }
      .location-info-btn:hover {
        color: var(--m3-on-surface);
        border-color: var(--m3-primary);
      }
      .location-info-btn:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.92);
      }
      .location-info-btn ha-icon {
        --mdc-icon-size: 16px;
      }
      .vehicle-map-wrap {
        width: 100%;
        border-radius: var(--m3-radius-md);
        overflow: hidden;
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        background: var(--m3-surface-high);
      }
      .vehicle-map-host {
        display: block;
        width: 100%;
        min-height: 210px;
        touch-action: pan-x pan-y pinch-zoom;
      }
      .vehicle-map-host hui-map-card {
        display: block;
        width: 100%;
        --ha-card-border-width: 0;
        --ha-card-box-shadow: none;
        --ha-card-border-radius: var(--m3-radius-md);
      }
      .vehicle-map-host[data-has-photo="true"] hui-map-card {
        --ha-marker-size: 52px;
        --ha-marker-background: var(--ha-dialog-surface-background, var(--m3-surface-high));
      }
      .vehicle-map-empty {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 20px 14px;
        font-size: 12.5px;
        color: var(--m3-on-surface-variant);
        text-align: center;
      }
      .vehicle-map-empty ha-icon {
        --mdc-icon-size: 18px;
        flex-shrink: 0;
      }

      /* CLIMATE TAB */
      .profile-selector {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .profile-chip {
        position: relative;
        overflow: hidden;
        flex: 1;
        min-width: 100px;
        min-height: 38px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 8px 12px;
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        border-radius: 10px;
        background: var(--m3-surface-high);
        color: var(--m3-on-surface);
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast), color var(--m3-effects-fast), border-color var(--m3-effects-fast);
      }
      .profile-chip:hover:not(.active) {
        background: var(--m3-surface-highest);
        border-color: var(--m3-primary);
      }
      .profile-chip:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.96);
      }
      .profile-chip.active {
        border-radius: var(--m3-radius-full);
        background: var(--m3-primary);
        color: var(--m3-on-primary);
        border-color: transparent;
        font-weight: 700;
      }
      .climate-steppers-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .stepper-card {
        align-items: center;
        gap: 6px;
      }
      .stepper-card-label {
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.04em;
        color: var(--m3-on-surface-variant);
      }
      .hero-stepper-pill {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
      }
      .hero-step-btn {
        position: relative;
        overflow: hidden;
        width: 40px;
        height: 40px;
        border-radius: var(--m3-radius-full);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        background: var(--m3-surface-highest);
        color: var(--m3-on-surface);
        font-size: 18px;
        font-weight: 700;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast), border-color var(--m3-effects-fast);
      }
      .hero-step-btn:hover {
        border-color: var(--m3-primary);
        background: var(--m3-primary-container);
        color: var(--m3-on-primary-container);
      }
      .hero-step-btn:active {
        border-radius: var(--m3-radius-md);
        transform: scale(0.92);
      }
      .hero-step-val {
        font-family: var(--ha-font-family-heading, var(--font-family, inherit));
        font-size: 24px;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
        min-width: 48px;
        text-align: center;
        color: var(--m3-on-surface);
      }
      .stepper-unit {
        font-size: 12px;
        font-weight: 600;
        color: var(--m3-on-surface-variant);
      }

      .comfort-grid-3 {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 7px;
      }
      .comfort-grid-2 {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 7px;
      }
      .seat-widget {
        position: relative;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 3px;
        padding: 9px 6px;
        border-radius: var(--m3-radius-md);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        background: var(--m3-surface-high);
        cursor: pointer;
        font-family: inherit;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast), border-color var(--m3-effects-fast);
      }
      .seat-widget:hover {
        background: var(--m3-surface-highest);
      }
      .seat-widget:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.96);
      }
      .seat-widget ha-icon {
        --mdc-icon-size: 26px;
      }
      .seat-widget.heat {
        border-color: color-mix(in srgb, var(--seat-heat-color) 45%, transparent);
        background: color-mix(in srgb, var(--seat-heat-color) 14%, transparent);
      }
      .seat-widget.cool {
        border-color: color-mix(in srgb, var(--seat-cool-color) 45%, transparent);
        background: color-mix(in srgb, var(--seat-cool-color) 14%, transparent);
      }
      .seat-widget.heat ha-icon,
      .seat-widget.heat .seat-state {
        color: var(--seat-heat-color);
      }
      .seat-widget.cool ha-icon,
      .seat-widget.cool .seat-state {
        color: var(--seat-cool-color);
      }
      .seat-widget.off ha-icon {
        color: var(--seat-off-color);
      }
      .seat-label {
        font-size: 12px;
        font-weight: 600;
        color: var(--m3-on-surface-variant);
      }
      .seat-state {
        font-size: 11px;
        font-weight: 800;
        color: var(--m3-on-surface-variant);
      }
      .dots-container {
        display: flex;
        gap: 3px;
        height: 6px;
      }
      .dot {
        width: 6px;
        height: 6px;
        border-radius: var(--m3-radius-full);
        background-color: var(--m3-on-surface-variant);
        opacity: 0.3;
      }
      .dot-spacer {
        height: 6px;
        width: 1px;
      }
      .dot-active-heat {
        background-color: var(--seat-heat-color);
        opacity: 1;
      }
      .dot-active-cool {
        background-color: var(--seat-cool-color);
        opacity: 1;
      }

      /* CHARGE TAB & M3E SLIDERS */
      .charge-hero-card {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }
      .charge-hero-card.active-charging {
        background: color-mix(in srgb, var(--m3-good) 12%, var(--m3-surface));
        border-color: color-mix(in srgb, var(--m3-good) 42%, transparent);
      }
      .charge-hero-left {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      .charge-hero-title {
        font-size: 14px;
        font-weight: 700;
        color: var(--m3-on-surface);
      }
      .charge-hero-sub {
        font-size: 12px;
        color: var(--m3-on-surface-variant);
        font-variant-numeric: tabular-nums;
      }
      .slider-group {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .slider-control {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .slider-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 12.5px;
        font-weight: 700;
        color: var(--m3-on-surface);
      }
      .slider-value-wrap {
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      .slider-value {
        color: var(--m3-primary);
        font-variant-numeric: tabular-nums;
      }
      .p-slider-wrap {
        position: relative;
        height: 36px;
        display: flex;
        align-items: center;
      }
      .p-slider-wrap:has(.p-range-input:focus-visible) {
        outline: var(--m3-focus-ring);
        outline-offset: 2px;
        border-radius: var(--m3-radius-sm);
      }
      .p-slider-track {
        display: flex;
        align-items: center;
        gap: 6px;
        width: 100%;
        height: 16px;
        background: transparent;
      }
      .p-slider-fill {
        height: 16px;
        background: var(--m3-primary);
        border-radius: 8px 2px 2px 8px;
        flex-shrink: 0;
        transition: width 0.06s linear;
      }
      .p-slider-handle {
        width: 4px;
        height: 28px;
        border-radius: var(--m3-radius-full);
        background: var(--m3-primary);
        flex-shrink: 0;
        transition: width var(--m3-spatial-fast), height var(--m3-spatial-fast);
      }
      .p-slider-wrap:has(.p-range-input:active) .p-slider-handle,
      .p-slider-wrap:active .p-slider-handle {
        width: 2px;
        height: 32px;
      }
      .p-slider-rest {
        flex: 1;
        min-width: 0;
        height: 16px;
        border-radius: 2px 8px 8px 2px;
        background: var(--md-sys-color-secondary-container, var(--m3-secondary-container));
        position: relative;
      }
      .p-slider-rest::after {
        content: "";
        position: absolute;
        right: 6px;
        top: 50%;
        transform: translateY(-50%);
        width: 4px;
        height: 4px;
        border-radius: var(--m3-radius-full);
        background: var(--m3-primary);
      }
      .p-range-input {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        margin: 0;
        opacity: 0;
        cursor: pointer;
        z-index: 2;
      }
      .slider-ticks {
        display: flex;
        justify-content: space-between;
        font-size: 11px;
        color: var(--m3-on-surface-variant);
        font-variant-numeric: tabular-nums;
      }
      .current-selector {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .chip-kw {
        font-size: 11px;
        opacity: 0.85;
      }

      /* HEALTH TAB */
      .closures-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 6px;
      }
      .closure-item {
        position: relative;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 11px;
        border-radius: var(--m3-radius-md);
        background: var(--m3-surface-high);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 50%, transparent);
        font-size: 12.5px;
        cursor: pointer;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), border-color var(--m3-effects-fast);
      }
      .closure-item:hover {
        border-color: var(--m3-primary);
      }
      .closure-item:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.97);
      }
      .closure-item.open {
        border-color: color-mix(in srgb, var(--m3-danger) 45%, transparent);
        background: color-mix(in srgb, var(--m3-danger) 14%, transparent);
      }
      .closure-name {
        font-weight: 600;
        color: var(--m3-on-surface);
      }
      .closure-state.closed {
        font-weight: 700;
        color: var(--m3-good);
      }
      .closure-state.open {
        font-weight: 700;
        color: var(--m3-danger);
      }
      .diag-list {
        display: flex;
        flex-direction: column;
      }
      .diag-row {
        position: relative;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-height: 36px;
        padding: 8px 6px;
        border-bottom: 1px solid var(--m3-outline-variant);
        font-size: 12.5px;
        cursor: pointer;
        border-radius: var(--m3-radius-sm);
        transition: background var(--m3-effects-fast);
      }
      .diag-row:hover {
        background: var(--m3-state-hover);
      }
      .diag-row:last-child {
        border-bottom: none;
      }
      .diag-label {
        color: var(--m3-on-surface-variant);
        font-weight: 500;
      }
      .diag-val {
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        color: var(--m3-on-surface);
      }
      .diag-val.tone-good { color: var(--m3-good); }
      .diag-val.tone-warn { color: var(--m3-warn); }
      .diag-val.tone-danger { color: var(--m3-danger); }
      .diag-val.tone-info { color: var(--m3-info); }
      .empty-hint {
        font-size: 12.5px;
        color: var(--m3-on-surface-variant);
      }
      .refresh-full-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-height: 40px;
        padding: 10px 16px;
        border-radius: var(--m3-radius-full);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        background: var(--m3-surface-highest);
        color: var(--m3-on-surface);
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), border-color var(--m3-effects-fast), background var(--m3-effects-fast);
      }
      .refresh-full-btn:hover {
        border-color: var(--m3-primary);
        background: var(--m3-primary-container);
        color: var(--m3-on-primary-container);
      }
      .refresh-full-btn:active {
        border-radius: var(--m3-radius-md);
        transform: scale(0.97);
      }

      /* ACTION BUTTONS */
      .action-buttons {
        display: flex;
        gap: 2px;
      }
      .action-btn {
        position: relative;
        overflow: hidden;
        border: none;
        min-height: 42px;
        padding: 10px 14px;
        border-radius: 8px;
        font-family: inherit;
        font-weight: 700;
        font-size: 13px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        flex: 1;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast), filter var(--m3-effects-fast);
      }
      .action-btn:first-child {
        border-start-start-radius: var(--m3-radius-full);
        border-end-start-radius: var(--m3-radius-full);
      }
      .action-btn:last-child {
        border-start-end-radius: var(--m3-radius-full);
        border-end-end-radius: var(--m3-radius-full);
      }
      .action-btn ha-icon {
        --mdc-icon-size: 16px;
      }
      .action-btn:active:not(:disabled) {
        border-radius: var(--m3-radius-md);
        transform: scale(0.97);
      }
      .action-btn:disabled,
      .refresh-full-btn:disabled,
      .overlay-icon:disabled,
      .strip-circle-btn:disabled,
      .footer-chip:disabled,
      .profile-chip:disabled,
      .zone-inline-chip:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .action-btn.is-pending,
      .refresh-full-btn.is-pending,
      .overlay-icon.is-pending,
      .strip-circle-btn.is-pending,
      .footer-chip.is-pending,
      .profile-chip.is-pending,
      .zone-inline-chip.is-pending {
        opacity: 0.9;
        cursor: wait;
      }
      .action-btn.start {
        background: var(--m3-primary);
        color: var(--m3-on-primary);
      }
      .action-btn.start:hover {
        filter: brightness(1.06);
      }
      .action-btn.stop {
        background: var(--m3-error-container);
        color: var(--m3-on-error-container);
        border: 1px solid color-mix(in srgb, var(--m3-danger) 35%, transparent);
      }
      .action-btn.stop:hover {
        background: color-mix(in srgb, var(--m3-danger) 24%, transparent);
      }
      .action-btn.save {
        flex: 0 0 46px;
        background: var(--m3-surface-highest);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 55%, transparent);
        color: var(--m3-on-surface);
      }
      .action-btn.save:hover {
        border-color: var(--m3-primary);
      }
      .calibration-card {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .calibration-summary-row {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12.5px;
        color: var(--m3-on-surface-variant);
        line-height: 1.35;
      }
      .calibration-summary-row.clickable {
        cursor: pointer;
        border-radius: var(--m3-radius-sm);
        padding: 4px 6px;
        margin: -4px -6px;
        transition: background var(--m3-effects-fast);
      }
      .calibration-summary-row.clickable:hover {
        background: var(--m3-state-hover);
      }
      .calibration-toggle-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding-top: 8px;
        border-top: 1px solid var(--m3-outline-variant);
      }
      .calibration-toggle-text {
        display: flex;
        flex-direction: column;
        gap: 1px;
        min-width: 0;
      }
      .calibration-toggle-label {
        font-size: 13px;
        font-weight: 600;
        color: var(--m3-on-surface);
      }
      .calibration-toggle-sub {
        font-size: 11.5px;
        color: var(--m3-on-surface-variant);
      }
      .calibration-pill-btn {
        border-radius: var(--m3-radius-full) !important;
        width: 100%;
      }
      .calibration-resume-btn {
        width: 100%;
      }

      /* ===================================================================== */
      /* HEADER ACTIONS & DEDICATED VEHICLE STATS MODAL (M3E)                  */
      /* ===================================================================== */
      .header-right-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }
      .popup-overlay.stats-overlay {
        z-index: 10002;
      }
      .popup-content.stats-modal {
        max-width: 640px;
      }
      .icon-circle-btn {
        position: relative;
        overflow: hidden;
        width: 36px;
        height: 36px;
        padding: 0;
        border-radius: var(--m3-radius-full);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: var(--m3-surface-high);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 60%, transparent);
        color: var(--m3-on-surface);
        cursor: pointer;
        flex-shrink: 0;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast), border-color var(--m3-effects-fast);
      }
      .icon-circle-btn:hover {
        background: var(--m3-state-hover);
        border-color: var(--m3-primary);
      }
      .icon-circle-btn:active {
        background: var(--m3-state-press);
        border-radius: var(--m3-radius-md);
        transform: scale(0.92);
      }
      .icon-circle-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .stats-popup-header {
        flex-wrap: wrap;
        row-gap: 8px;
      }
      .stats-header-icon {
        width: 36px;
        height: 36px;
        border-radius: var(--m3-radius-md);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        background: var(--m3-primary-container);
        color: var(--m3-on-primary-container);
        border: 1px solid color-mix(in srgb, var(--m3-primary) 28%, transparent);
      }
      .stats-segmented {
        display: inline-flex;
        align-items: center;
        padding: 0;
        background: transparent;
        border: none;
        gap: 2px;
        flex-shrink: 0;
      }
      .stats-seg-btn {
        position: relative;
        overflow: hidden;
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 45%, transparent);
        background: var(--m3-surface-highest);
        color: var(--m3-on-surface-variant);
        font-family: inherit;
        font-size: 11.5px;
        font-weight: 700;
        padding: 4px 10px;
        min-height: 32px;
        border-radius: 6px;
        cursor: pointer;
        white-space: nowrap;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast), color var(--m3-effects-fast), border-color var(--m3-effects-fast);
      }
      .stats-seg-btn:first-child {
        border-start-start-radius: var(--m3-radius-full);
        border-end-start-radius: var(--m3-radius-full);
      }
      .stats-seg-btn:last-child {
        border-start-end-radius: var(--m3-radius-full);
        border-end-end-radius: var(--m3-radius-full);
      }
      .stats-seg-btn:hover {
        color: var(--m3-on-surface);
        background: var(--m3-state-hover);
      }
      .stats-seg-btn:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.94);
      }
      .stats-seg-btn.active {
        border-radius: var(--m3-radius-full);
        background: var(--m3-primary);
        border-color: var(--m3-primary);
        color: var(--m3-on-primary);
        box-shadow: var(--md-sys-elevation-level1, 0 1px 4px rgba(0, 0, 0, 0.2));
      }
      .stats-tab-body {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .stats-kpi-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .stats-kpi-card {
        display: flex;
        flex-direction: column;
        gap: 3px;
        padding: 11px 13px;
        border-radius: var(--m3-radius-lg);
        background: var(--m3-surface);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 50%, transparent);
        min-width: 0;
      }
      .stats-kpi-label {
        font-size: 11px;
        font-weight: 600;
        color: var(--m3-on-surface-variant);
        letter-spacing: 0.01em;
      }
      .stats-kpi-val {
        font-size: 19px;
        font-weight: 800;
        line-height: 1.2;
        font-variant-numeric: tabular-nums;
        color: var(--m3-on-surface);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .stats-kpi-val small {
        font-size: 12px;
        font-weight: 700;
        color: var(--m3-on-surface-variant);
      }
      .stats-kpi-val.tone-good {
        color: var(--m3-good);
      }
      .stats-kpi-val.tone-warn {
        color: var(--m3-warn);
      }
      .stats-kpi-sub {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px;
        font-size: 11px;
        color: var(--m3-on-surface-variant);
        font-variant-numeric: tabular-nums;
        line-height: 1.3;
      }
      .stats-delta-pill {
        display: inline-flex;
        align-items: center;
        padding: 1px 6px;
        border-radius: var(--m3-radius-full);
        font-size: 10.5px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
      .stats-delta-pill.accent {
        background: color-mix(in srgb, var(--m3-primary) 16%, transparent);
        color: var(--m3-primary);
      }
      .stats-delta-pill.good {
        background: color-mix(in srgb, var(--m3-good) 16%, transparent);
        color: var(--m3-good);
      }
      .stats-delta-pill.warn {
        background: color-mix(in srgb, var(--m3-warn) 18%, transparent);
        color: var(--m3-warn);
      }
      .stats-delta-pill.neutral {
        background: var(--m3-surface-highest);
        color: var(--m3-on-surface-variant);
      }
      .stats-chart-card,
      .stats-comparison-card {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px 14px;
        border-radius: var(--m3-radius-lg);
        background: var(--m3-surface);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 50%, transparent);
      }
      .stats-chart-header,
      .stats-comp-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 6px;
      }
      .stats-chart-title {
        font-size: 12.5px;
        font-weight: 700;
        color: var(--m3-on-surface);
      }
      .stats-inspector-pill,
      .stats-pill-muted {
        font-size: 11px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        padding: 3px 8px;
        border-radius: var(--m3-radius-full);
        background: var(--m3-surface-high);
        color: var(--m3-on-surface-variant);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 45%, transparent);
      }
      .stats-inspector-pill strong {
        color: var(--m3-on-surface);
      }
      .stats-svg-wrap {
        width: 100%;
        overflow: hidden;
      }
      .stats-bar-svg {
        width: 100%;
        height: auto;
        display: block;
      }
      .stats-axis-text {
        font-size: 10px;
        font-weight: 600;
        fill: var(--m3-on-surface-variant);
        font-variant-numeric: tabular-nums;
      }
      .stats-axis-text.active {
        fill: var(--m3-on-surface);
        font-weight: 800;
      }
      .stats-chart-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 10.5px;
        color: var(--m3-on-surface-variant);
      }
      .stats-chart-empty {
        padding: 20px 10px;
        text-align: center;
        font-size: 12px;
        color: var(--m3-on-surface-variant);
      }
      .stats-comp-row {
        display: grid;
        grid-template-columns: 82px 1fr auto;
        align-items: center;
        gap: 10px;
      }
      .stats-comp-label {
        font-size: 11.5px;
        font-weight: 600;
        color: var(--m3-on-surface-variant);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .stats-comp-track {
        height: 10px;
        border-radius: var(--m3-radius-full);
        background: var(--m3-surface-highest);
        overflow: hidden;
      }
      .stats-comp-fill {
        height: 100%;
        border-radius: var(--m3-radius-full);
        transition: width var(--m3-spatial-default);
      }
      .stats-comp-fill.primary {
        background: var(--m3-primary);
      }
      .stats-comp-fill.good {
        background: var(--m3-good);
      }
      .stats-comp-fill.warn {
        background: var(--m3-warn);
      }
      .stats-comp-fill.muted {
        background: color-mix(in srgb, var(--m3-on-surface-variant) 48%, transparent);
      }
      .stats-comp-val {
        font-size: 12px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        color: var(--m3-on-surface);
        white-space: nowrap;
      }
      .solar-breakdown-list {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .solar-breakdown-row {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 10px;
        font-size: 11.5px;
        color: var(--m3-on-surface-variant);
      }
      .solar-breakdown-row.total {
        padding-top: 5px;
        border-top: 1px dashed color-mix(in srgb, var(--m3-outline-variant) 65%, transparent);
        color: var(--m3-on-surface);
        font-weight: 700;
      }
      .solar-breakdown-val {
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        color: var(--m3-on-surface);
        text-align: right;
        white-space: nowrap;
      }
      .solar-breakdown-val.tone-good {
        color: var(--m3-good);
      }
      .soc-band-track {
        position: relative;
        height: 14px;
        border-radius: var(--m3-radius-full);
        background: var(--m3-surface-highest);
        overflow: visible;
        margin: 6px 0 4px;
      }
      .soc-healthy-zone {
        position: absolute;
        top: 0;
        bottom: 0;
        background: color-mix(in srgb, var(--m3-good) 20%, transparent);
        border-left: 1px dashed color-mix(in srgb, var(--m3-good) 55%, transparent);
        border-right: 1px dashed color-mix(in srgb, var(--m3-good) 55%, transparent);
      }
      .soc-observed-span {
        position: absolute;
        top: 3px;
        bottom: 3px;
        border-radius: var(--m3-radius-full);
        background: color-mix(in srgb, var(--m3-primary) 55%, transparent);
      }
      .soc-avg-marker {
        position: absolute;
        top: -2px;
        width: 6px;
        height: 18px;
        margin-left: -3px;
        border-radius: 3px;
        background: var(--m3-primary);
        border: 1.5px solid var(--m3-surface-high);
      }
      .soc-band-labels {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 10.5px;
        color: var(--m3-on-surface-variant);
        font-variant-numeric: tabular-nums;
      }
      .soc-band-labels strong {
        color: var(--m3-on-surface);
      }
      .stats-footnote {
        font-size: 11px;
        line-height: 1.4;
        color: var(--m3-on-surface-variant);
        opacity: 0.88;
      }
      .stats-loading-box,
      .stats-empty-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 32px 18px;
        text-align: center;
        border-radius: var(--m3-radius-lg);
        background: var(--m3-surface);
        border: 1px solid color-mix(in srgb, var(--m3-outline-variant) 50%, transparent);
        color: var(--m3-on-surface-variant);
        font-size: 12.5px;
      }
      .stats-empty-title {
        font-size: 14px;
        font-weight: 700;
        color: var(--m3-on-surface);
      }
      .stats-empty-sub {
        font-size: 12px;
        max-width: 340px;
        line-height: 1.45;
      }
      .stats-empty-sub code {
        font-size: 11px;
        padding: 1px 5px;
        border-radius: 4px;
        background: var(--m3-surface-highest);
        color: var(--m3-on-surface);
      }
      .stats-retry-btn {
        margin-top: 4px;
        border: none;
        border-radius: var(--m3-radius-full);
        padding: 7px 18px;
        background: var(--m3-primary-container);
        color: var(--m3-on-primary-container);
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
      }

      @media (max-width: 768px) {
        .stats-kpi-val {
          font-size: 17px;
        }
        .stats-popup-header .popup-header-actions {
          width: 100%;
          justify-content: space-between;
          margin-left: 0;
        }
        .stats-segmented {
          flex: 1;
          justify-content: space-between;
        }
        .stats-seg-btn {
          flex: 1;
          text-align: center;
        }
        .popup-overlay {
          align-items: flex-end;
          padding: 0;
          overscroll-behavior: contain;
        }
        .popup-content {
          width: 100%;
          max-width: 100%;
          border-radius: var(--ha-dialog-border-radius, 28px) var(--ha-dialog-border-radius, 28px) 0 0;
          border-bottom: none;
          border-left: none;
          border-right: none;
          padding-bottom: max(24px, env(safe-area-inset-bottom, 24px));
          animation: ha-popup-sheet-in var(--m3-spatial-default) forwards;
        }
        .popup-content.closing {
          animation: ha-popup-sheet-out var(--m3-effects-fast) forwards;
        }
        .drag-handle {
          display: block;
          width: 32px;
          height: 4px;
          background-color: var(--ha-bottom-sheet-handle-color, var(--m3-on-surface-variant));
          opacity: 0.4;
          border-radius: var(--m3-radius-full);
          margin: -4px auto 12px auto;
          flex-shrink: 0;
          touch-action: none;
          cursor: grab;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        *,
        *::before,
        *::after {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
        }
      }
    `;
  }
}

// ===========================================================================
// VISUAL CARD EDITOR (With Drag-and-Drop Image Upload + Packaging Options)
// ===========================================================================
class PassableVehicleCardEditor extends LitElement {
  static get properties() {
    return {
      hass: {},
      _config: {},
      _uploading: { type: Boolean },
      _uploadError: { type: String },
      _isDragging: { type: Boolean },
    };
  }

  constructor() {
    super();
    this._uploading = false;
    this._uploadError = "";
    this._isDragging = false;
  }

  setConfig(config) {
    this._config = config || {};
  }

  _emitConfig(newConfig) {
    this._config = newConfig;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: this._config },
        bubbles: true,
        composed: true,
      })
    );
    this.requestUpdate();
  }

  _valueChanged(ev) {
    if (!this._config || !this.hass) return;
    const target = ev.target;
    const configValue = target.configValue || target.getAttribute("configValue");
    if (!configValue) return;

    let value;
    if (target.tagName === "HA-SWITCH" || target.type === "checkbox") {
      value = target.checked;
    } else if (ev.detail && ev.detail.value !== undefined) {
      value = ev.detail.value;
    } else if (target.type === "number") {
      value = target.value === "" ? "" : Number(target.value);
    } else {
      value = target.value;
    }

    if (this._config[configValue] === value) return;

    const newConfig = { ...this._config };
    if (configValue === "subtitle" || configValue === "title") {
      newConfig[configValue] = value || "";
    } else if (typeof value === "boolean") {
      newConfig[configValue] = value;
    } else if (value === "" || value === undefined || value === null) {
      delete newConfig[configValue];
    } else {
      newConfig[configValue] = value;
    }

    if (configValue === "image") {
      this._uploadError = "";
    }
    this._emitConfig(newConfig);
  }

  _setImage(url) {
    if (!this._config) return;
    const newConfig = { ...this._config };
    if (!url) {
      delete newConfig.image;
    } else {
      newConfig.image = url;
    }
    this._uploadError = "";
    this._emitConfig(newConfig);
  }

  _removeImage(ev) {
    if (ev) {
      ev.preventDefault();
      ev.stopPropagation();
    }
    this._setImage("");
  }

  _handleDragOver(ev) {
    ev.preventDefault();
    ev.stopPropagation();
    if (ev.dataTransfer) ev.dataTransfer.dropEffect = "copy";
    if (!this._isDragging) {
      this._isDragging = true;
      this.requestUpdate();
    }
  }

  _handleDragLeave(ev) {
    ev.preventDefault();
    ev.stopPropagation();
    if (ev.currentTarget && ev.currentTarget.contains(ev.relatedTarget)) return;
    this._isDragging = false;
    this.requestUpdate();
  }

  async _handleDrop(ev) {
    ev.preventDefault();
    ev.stopPropagation();
    this._isDragging = false;
    this.requestUpdate();
    const dt = ev.dataTransfer;
    if (dt && dt.files && dt.files.length > 0) {
      await this._uploadFile(dt.files[0]);
    }
  }

  _openFilePicker(ev) {
    if (ev) {
      ev.preventDefault();
      ev.stopPropagation();
    }
    const fileInput = this.shadowRoot?.getElementById("car-image-file-input");
    if (fileInput) fileInput.click();
  }

  async _handleFileInputChange(ev) {
    const files = ev.target?.files;
    if (files && files.length > 0) {
      await this._uploadFile(files[0]);
    }
    if (ev.target) ev.target.value = "";
  }

  async _uploadFile(file) {
    if (!file) return;
    if (!file.type || !file.type.startsWith("image/")) {
      this._uploadError =
        "Please select a valid image file (PNG, JPG, SVG, WebP).";
      this.requestUpdate();
      return;
    }
    if (!this.hass) {
      this._uploadError = "Home Assistant connection unavailable.";
      this.requestUpdate();
      return;
    }

    this._uploading = true;
    this._uploadError = "";
    this.requestUpdate();

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await this.hass.fetchWithAuth("/api/image/upload", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const errorText = await res.text().catch(() => "");
        throw new Error(
          `Upload failed (${res.status} ${res.statusText}): ${errorText || "Server error"}`
        );
      }
      const data = await res.json();
      if (data && data.id) {
        this._setImage(`/api/image/serve/${data.id}/original`);
      } else {
        throw new Error("Invalid response received from Home Assistant image service.");
      }
    } catch (err) {
      console.error("Passable Vehicle Card image upload failed:", err);
      this._uploadError =
        err.message || "Failed to upload image. Please try again.";
    } finally {
      this._uploading = false;
      this.requestUpdate();
    }
  }

  _renderImageUploader() {
    const hasImage = Boolean(this._config && this._config.image);
    return html`
      <div class="option-row">
        <label class="label">Vehicle Image (Drag & Drop or Browse)</label>
        <input
          type="file"
          id="car-image-file-input"
          accept="image/*"
          style="display: none;"
          @change=${this._handleFileInputChange}
        />
        <div
          class="image-dropzone ${this._isDragging ? "dragging" : ""} ${hasImage ? "has-image" : ""}"
          @dragover=${this._handleDragOver}
          @dragleave=${this._handleDragLeave}
          @drop=${this._handleDrop}
          @click=${!hasImage && !this._uploading ? this._openFilePicker : null}
        >
          ${this._uploading
            ? html`
                <div class="dropzone-status">
                  <div class="spinner"></div>
                  <div class="dropzone-text">Uploading image to Home Assistant...</div>
                </div>
              `
            : hasImage
            ? html`
                <div class="dropzone-preview-content">
                  <div class="preview-img-container">
                    <img
                      src="${this._config.image}"
                      alt="Vehicle preview"
                      class="preview-img"
                    />
                  </div>
                  <div class="preview-actions">
                    <button
                      type="button"
                      class="btn-preview-action"
                      @click=${this._openFilePicker}
                    >
                      <ha-icon icon="mdi:camera-retake"></ha-icon>
                      <span>Change Image</span>
                    </button>
                    <button
                      type="button"
                      class="btn-preview-action delete"
                      @click=${this._removeImage}
                    >
                      <ha-icon icon="mdi:delete-outline"></ha-icon>
                      <span>Remove</span>
                    </button>
                  </div>
                  <div class="dropzone-subhint">
                    Drag & drop a new file here to replace, or click Change Image
                  </div>
                </div>
              `
            : html`
                <div class="dropzone-empty-content">
                  <ha-icon icon="mdi:cloud-upload" class="upload-icon"></ha-icon>
                  <div class="dropzone-title">Drag & drop your vehicle image here</div>
                  <div class="dropzone-hint">
                    or <span class="browse-link">click to browse</span> from your device
                  </div>
                  <div class="dropzone-formats">Supports PNG, JPG, WebP, SVG</div>
                </div>
              `}
        </div>

        ${this._uploadError
          ? html`
              <div class="upload-error-msg">
                <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
                <span>${this._uploadError}</span>
              </div>
            `
          : ""}

        <details class="manual-url-accordion">
          <summary>Or enter direct path / web URL</summary>
          <div class="manual-url-input-container">
            <input
              class="input-text"
              .value=${(this._config && this._config.image) || ""}
              .configValue=${"image"}
              @input=${this._valueChanged}
              placeholder="/local/images/ev9.png or https://..."
            />
          </div>
        </details>
      </div>
    `;
  }

  _renderEntityPicker(configValue, label, domainFilter = null, helpText = "") {
    const currentValue = this._config[configValue] || "";
    return html`
      <div class="option-row">
        <ha-entity-picker
          .hass=${this.hass}
          .value=${currentValue}
          .configValue=${configValue}
          .label=${label}
          .includeDomains=${domainFilter}
          @value-changed=${this._valueChanged}
          allow-custom-entity
        ></ha-entity-picker>
        ${helpText ? html`<span class="help-text">${helpText}</span>` : ""}
      </div>
    `;
  }

  _addProfile() {
    const profiles = [
      ...(Array.isArray(this._config.climate_profiles)
        ? this._config.climate_profiles
        : DEFAULT_CLIMATE_PROFILES),
    ];
    const num = profiles.length + 1;
    profiles.push({
      id: `profile_${Date.now()}`,
      name: `Driver ${num}`,
      icon: "mdi:account",
      temp: 72,
      duration: 15,
      defrost: false,
      heating: 0,
      steering_wheel: 0,
      seats: { fl: 0, fr: 0, rl: 0, rr: 0 },
    });
    this._emitConfig({ ...this._config, climate_profiles: profiles });
  }

  _deleteProfile(index) {
    const profiles = [
      ...(Array.isArray(this._config.climate_profiles)
        ? this._config.climate_profiles
        : DEFAULT_CLIMATE_PROFILES),
    ];
    if (profiles.length <= 1) return;
    profiles.splice(index, 1);
    this._emitConfig({ ...this._config, climate_profiles: profiles });
  }

  _updateProfileField(index, field, value) {
    const profiles = [
      ...(Array.isArray(this._config.climate_profiles)
        ? this._config.climate_profiles
        : DEFAULT_CLIMATE_PROFILES),
    ];
    if (!profiles[index]) return;
    if (field.startsWith("seats.")) {
      const seatKey = field.split(".")[1];
      profiles[index] = {
        ...profiles[index],
        seats: {
          ...(profiles[index].seats || { fl: 0, fr: 0, rl: 0, rr: 0 }),
          [seatKey]: parseInt(value, 10) || 0,
        },
      };
    } else if (
      field === "temp" ||
      field === "duration" ||
      field === "steering_wheel" ||
      field === "heating"
    ) {
      profiles[index] = { ...profiles[index], [field]: Number(value) };
    } else if (field === "defrost") {
      profiles[index] = { ...profiles[index], [field]: Boolean(value) };
    } else {
      profiles[index] = { ...profiles[index], [field]: value };
    }
    this._emitConfig({ ...this._config, climate_profiles: profiles });
  }

  _addVehicle() {
    const existing = Array.isArray(this._config.vehicles)
      ? [...this._config.vehicles]
      : [
          {
            id: "vehicle_1",
            title: this._config.title || "Primary Vehicle",
            entity: this._config.entity || "",
            prefix: this._config.prefix || "",
            fuel_type: this._config.fuel_type || "ev",
            image: this._config.image || "",
          },
        ];
    existing.push({
      id: `vehicle_${existing.length + 1}`,
      title: `Vehicle ${existing.length + 1}`,
      entity: "",
      prefix: "",
      fuel_type: "ev",
      image: "",
    });
    this._emitConfig({ ...this._config, vehicles: existing });
  }

  _removeVehicle(index) {
    const list = [...(this._config.vehicles || [])];
    list.splice(index, 1);
    const nextConfig = { ...this._config };
    if (list.length === 0) {
      delete nextConfig.vehicles;
    } else {
      nextConfig.vehicles = list;
    }
    this._emitConfig(nextConfig);
  }

  _updateVehicleField(index, field, value) {
    const list = [...(this._config.vehicles || [])];
    if (!list[index]) return;
    const updated = { ...list[index] };
    if (value === "" || value === undefined || value === null) {
      delete updated[field];
    } else {
      updated[field] = value;
    }
    list[index] = updated;
    this._emitConfig({ ...this._config, vehicles: list });
  }

  render() {
    if (!this.hass || !this._config) return html``;
    const c = this._config;
    const profiles = Array.isArray(c.climate_profiles) && c.climate_profiles.length > 0
      ? c.climate_profiles
      : DEFAULT_CLIMATE_PROFILES;
    const vehicles = Array.isArray(c.vehicles) ? c.vehicles : [];
    const displayMode = c.display_mode === "full" ? "full" : "summary";
    const showHeaderChecked =
      c.show_header !== undefined ? c.show_header !== false : displayMode === "full";

    return html`
      <div class="card-config">
        <div class="option-row">
          <label class="label">Vehicle Title</label>
          <input
            class="input-text"
            .value=${c.title !== undefined ? c.title : ""}
            .configValue=${"title"}
            @input=${this._valueChanged}
            placeholder="Kia EV9"
          />
        </div>

        <div class="option-row">
          <label class="label">Subtitle</label>
          <input
            class="input-text"
            .value=${c.subtitle !== undefined ? c.subtitle : ""}
            .configValue=${"subtitle"}
            @input=${this._valueChanged}
            placeholder="Optional subtitle (leave blank for auto summary)"
          />
        </div>

        <div class="profile-settings-grid">
          <div class="sub-col">
            <label class="label">Fuel Type</label>
            <select
              class="input-select"
              .value=${c.fuel_type || "ev"}
              .configValue=${"fuel_type"}
              @change=${this._valueChanged}
            >
              <option value="ev">Electric Vehicle (EV)</option>
              <option value="ice">Gasoline / ICE</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
          <div class="sub-col">
            <label class="label">Display Mode</label>
            <select
              class="input-select"
              .value=${displayMode}
              .configValue=${"display_mode"}
              @change=${this._valueChanged}
            >
              <option value="summary">Summary + Popup (Default)</option>
              <option value="full">Full Inline 4-Tab View</option>
            </select>
          </div>
          <div class="sub-col">
            <label class="label">Summary Layout</label>
            <select
              class="input-select"
              .value=${c.layout === "rings" ? "rings" : "hero"}
              .configValue=${"layout"}
              @change=${this._valueChanged}
            >
              <option value="hero">Hero + Hairline Bar</option>
              <option value="rings">Dual Rings (Battery + Range)</option>
            </select>
          </div>
          <div class="sub-col">
            <label class="label">Item Click Behavior</label>
            <select
              class="input-select"
              .value=${c.detail_mode === "popup" ? "popup" : "expand"}
              .configValue=${"detail_mode"}
              @change=${this._valueChanged}
            >
              <option value="expand">Expand Inline (Best for Phones)</option>
              <option value="popup">Open Popup (Best for Wall Dashboards)</option>
            </select>
          </div>
          <div class="sub-col">
            <label class="label">Alert Chips Layout</label>
            <select
              class="input-select"
              .value=${["auto", "strip", "compact", "badge"].includes(String(c.alert_layout || "auto").toLowerCase()) ? String(c.alert_layout || "auto").toLowerCase() : "auto"}
              .configValue=${"alert_layout"}
              @change=${this._valueChanged}
            >
              <option value="auto">Auto (Follows Detail Mode)</option>
              <option value="strip">Full-Width Alert Strip</option>
              <option value="compact">Compact Priority Chip (+N)</option>
              <option value="badge">Icon Corner Badge</option>
            </select>
          </div>
        </div>

        <div class="profiles-section">
          <div class="toggle-row">
            <div class="label-group">
              <span class="label">Show Card Header</span>
              <span class="help-text">Defaults off in Summary mode (matching HVAC & Lighting)</span>
            </div>
            <ha-switch
              .checked=${showHeaderChecked}
              .configValue=${"show_header"}
              @change=${this._valueChanged}
            ></ha-switch>
          </div>

          <div class="toggle-row">
            <div class="label-group">
              <span class="label">Show Top Status Strip</span>
              <span class="help-text">Compact status, location, lock & settings strip</span>
            </div>
            <ha-switch
              .checked=${c.show_summary_strip !== false}
              .configValue=${"show_summary_strip"}
              @change=${this._valueChanged}
            ></ha-switch>
          </div>

          <div class="toggle-row">
            <div class="label-group">
              <span class="label">Show Quick-Action Footer</span>
              <span class="help-text">Lock, Climate, Charge chips & Command Center link</span>
            </div>
            <ha-switch
              .checked=${c.show_footer_strip !== false}
              .configValue=${"show_footer_strip"}
              @change=${this._valueChanged}
            ></ha-switch>
          </div>

          <div class="toggle-row">
            <div class="label-group">
              <span class="label">Show Vehicle Stats Button</span>
              <span class="help-text">Dedicated chart icon in top strip & Command Center header (matches HVAC)</span>
            </div>
            <ha-switch
              .checked=${c.show_stats_button !== false}
              .configValue=${"show_stats_button"}
              @change=${this._valueChanged}
            ></ha-switch>
          </div>

          <div class="toggle-row">
            <div class="label-group">
              <span class="label">Show 24h Battery Sparkline</span>
              <span class="help-text">Subtle historical battery/fuel curve behind summary tile</span>
            </div>
            <ha-switch
              .checked=${c.show_sparkline === true}
              .configValue=${"show_sparkline"}
              @change=${this._valueChanged}
            ></ha-switch>
          </div>

          <div class="toggle-row">
            <div class="label-group">
              <span class="label">Auto-Expand Map When Away</span>
              <span class="help-text">Automatically expand the Overview location map when the vehicle is away from Home</span>
            </div>
            <ha-switch
              .checked=${c.auto_expand_map_away !== false}
              .configValue=${"auto_expand_map_away"}
              @change=${this._valueChanged}
            ></ha-switch>
          </div>

          <div class="profile-settings-grid">
            ${c.show_sparkline === true
              ? html`
                  <div class="sub-col">
                    <label class="sub-label">Sparkline Hours</label>
                    <input
                      type="number"
                      class="input-text"
                      min="1"
                      max="72"
                      .value=${c.sparkline_hours ?? 24}
                      .configValue=${"sparkline_hours"}
                      @input=${this._valueChanged}
                    />
                  </div>
                `
              : ""}
            <div class="sub-col">
              <label class="sub-label">Max Range (for Rings gauge)</label>
              <input
                type="number"
                class="input-text"
                min="50"
                max="1000"
                .value=${c.range_max ?? ""}
                .configValue=${"range_max"}
                @input=${this._valueChanged}
                placeholder="325"
              />
            </div>
          </div>
        </div>

        ${this._renderEntityPicker(
          "entity",
          "Primary Vehicle Entity (Battery / Fuel Level)",
          ["sensor", "binary_sensor"],
          "Select primary sensor to auto-discover all related vehicle entities!"
        )}

        <div class="option-row">
          <label class="label">Entity Prefix (Optional)</label>
          <input
            class="input-text"
            .value=${c.prefix || ""}
            .configValue=${"prefix"}
            @input=${this._valueChanged}
            placeholder="ev9"
          />
        </div>

        ${this._renderImageUploader()}

        <!-- MULTI-VEHICLE SECTION -->
        <details class="advanced-section">
          <summary>Multi-Vehicle Configuration (${vehicles.length || "Single Vehicle"})</summary>
          <div class="details-content">
            <div class="section-header-row">
              <span class="help-text">Add multiple vehicles to stack summary tiles in one card and switch between them in the popup.</span>
              <button type="button" class="btn-add" @click=${this._addVehicle}>+ Add Vehicle</button>
            </div>
            ${vehicles.map(
              (v, idx) => html`
                <div class="profile-card">
                  <div class="profile-card-top">
                    <div class="profile-name-group">
                      <label class="sub-label">Vehicle Title</label>
                      <input
                        class="input-text"
                        .value=${v.title || v.name || ""}
                        @input=${(e) => this._updateVehicleField(idx, "title", e.target.value)}
                        placeholder="Kia EV9"
                      />
                    </div>
                    <div class="profile-icon-group">
                      <label class="sub-label">Prefix</label>
                      <input
                        class="input-text"
                        .value=${v.prefix || ""}
                        @input=${(e) => this._updateVehicleField(idx, "prefix", e.target.value)}
                        placeholder="ev9"
                      />
                    </div>
                    <button
                      type="button"
                      class="btn-delete"
                      title="Remove Vehicle"
                      @click=${() => this._removeVehicle(idx)}
                    >
                      <ha-icon icon="mdi:delete-outline"></ha-icon>
                    </button>
                  </div>
                  <div class="option-row" style="margin-top:8px;">
                    <ha-entity-picker
                      .hass=${this.hass}
                      .value=${v.entity || ""}
                      .label=${"Primary Battery / Fuel Entity"}
                      .includeDomains=${["sensor", "binary_sensor"]}
                      @value-changed=${(e) => this._updateVehicleField(idx, "entity", e.detail?.value)}
                      allow-custom-entity
                    ></ha-entity-picker>
                  </div>
                  <div class="profile-settings-grid">
                    <div class="sub-col">
                      <label class="sub-label">Fuel Type</label>
                      <select
                        class="input-select"
                        .value=${v.fuel_type || "ev"}
                        @change=${(e) => this._updateVehicleField(idx, "fuel_type", e.target.value)}
                      >
                        <option value="ev">EV</option>
                        <option value="ice">ICE</option>
                        <option value="hybrid">Hybrid</option>
                      </select>
                    </div>
                    <div class="sub-col">
                      <label class="sub-label">Image URL</label>
                      <input
                        class="input-text"
                        .value=${v.image || ""}
                        @input=${(e) => this._updateVehicleField(idx, "image", e.target.value)}
                        placeholder="/api/image/serve/..."
                      />
                    </div>
                  </div>
                </div>
              `
            )}
          </div>
        </details>

        <!-- CLIMATE PROFILES SECTION -->
        <div class="profiles-section">
          <div class="section-header-row">
            <h4 class="section-header" style="margin: 0; border: none;">
              Climate Presets & Profiles
            </h4>
            <button type="button" class="btn-add" @click=${this._addProfile}>
              + Add Profile
            </button>
          </div>
          <span class="help-text">
            Configure driver presets (e.g. Megan, Myles) and default temp, seats, wheel, and defrost settings.
          </span>

          <div class="profiles-list">
            ${profiles.map(
              (p, idx) => html`
                <div class="profile-card">
                  <div class="profile-card-top">
                    <div class="profile-name-group">
                      <label class="sub-label">Profile Name</label>
                      <input
                        class="input-text"
                        .value=${p.name || ""}
                        @input=${(e) => this._updateProfileField(idx, "name", e.target.value)}
                        placeholder="Driver Name"
                      />
                    </div>
                    <div class="profile-icon-group">
                      <label class="sub-label">Icon</label>
                      <input
                        class="input-text"
                        .value=${p.icon || "mdi:account"}
                        @input=${(e) => this._updateProfileField(idx, "icon", e.target.value)}
                        placeholder="mdi:account"
                      />
                    </div>
                    ${profiles.length > 1
                      ? html`
                          <button
                            type="button"
                            class="btn-delete"
                            title="Delete Profile"
                            @click=${() => this._deleteProfile(idx)}
                          >
                            <ha-icon icon="mdi:delete-outline"></ha-icon>
                          </button>
                        `
                      : ""}
                  </div>

                  <div class="profile-settings-grid">
                    <div class="sub-col">
                      <label class="sub-label">Default Temp (°F)</label>
                      <input
                        type="number"
                        class="input-text"
                        min="60"
                        max="85"
                        .value=${p.temp || 72}
                        @change=${(e) => this._updateProfileField(idx, "temp", e.target.value)}
                      />
                    </div>
                    <div class="sub-col">
                      <label class="sub-label">Duration (min)</label>
                      <input
                        type="number"
                        class="input-text"
                        min="5"
                        max="30"
                        step="5"
                        .value=${p.duration || 15}
                        @change=${(e) => this._updateProfileField(idx, "duration", e.target.value)}
                      />
                    </div>
                    <div class="sub-col">
                      <label class="sub-label">Steering Wheel</label>
                      <select
                        class="input-select"
                        .value=${String(p.steering_wheel || 0)}
                        @change=${(e) =>
                          this._updateProfileField(idx, "steering_wheel", e.target.value)}
                      >
                        <option value="0">Off</option>
                        <option value="1">Low</option>
                        <option value="2">High</option>
                      </select>
                    </div>
                    <div class="sub-col">
                      <label class="sub-label">Front Defrost</label>
                      <select
                        class="input-select"
                        .value=${p.defrost ? "true" : "false"}
                        @change=${(e) =>
                          this._updateProfileField(idx, "defrost", e.target.value === "true")}
                      >
                        <option value="false">Off</option>
                        <option value="true">On</option>
                      </select>
                    </div>
                  </div>

                  <div class="profile-seats-grid">
                    ${[
                      ["fl", "Driver Seat (FL)"],
                      ["fr", "Pass. Seat (FR)"],
                      ["rl", "Rear L Seat"],
                      ["rr", "Rear R Seat"],
                    ].map(
                      ([key, label]) => html`
                        <div class="sub-col">
                          <label class="sub-label">${label}</label>
                          <select
                            class="input-select"
                            .value=${String(p.seats?.[key] || 0)}
                            @change=${(e) =>
                              this._updateProfileField(idx, `seats.${key}`, e.target.value)}
                          >
                            <option value="0">Off</option>
                            <option value="3">Cool Low</option>
                            <option value="4">Cool Mid</option>
                            <option value="5">Cool High</option>
                            <option value="6">Heat Low</option>
                            <option value="7">Heat Mid</option>
                            <option value="8">Heat High</option>
                          </select>
                        </div>
                      `
                    )}
                  </div>
                </div>
              `
            )}
          </div>
        </div>

        <details class="advanced-section">
          <summary>Stats, Energy &amp; Cost Configuration</summary>
          <div class="details-content">
            ${this._renderEntityPicker(
              "evse_energy_entity",
              "EVSE / Wall Charger Energy Sensor (Wh / kWh)",
              ["sensor"],
              "Cumulative charger energy sensor (e.g. SPAN Net/Consumed Energy). Auto-discovered from EVSE power if left blank."
            )}
            ${this._renderEntityPicker(
              "energy_rate_entity",
              "Electricity Rate Sensor ($/kWh)",
              ["sensor", "input_number", "number"],
              "Live utility import rate sensor (e.g. National Grid Electric Import Rate). Auto-discovered if left blank."
            )}
            <div class="option-row">
              <label class="label">Static Electricity Rate Fallback ($/kWh)</label>
              <input
                type="number"
                step="0.001"
                min="0"
                class="input-text"
                .value=${c.energy_rate !== undefined ? c.energy_rate : ""}
                .configValue=${"energy_rate"}
                @input=${this._valueChanged}
                placeholder="0.37"
              />
              <span class="help-text">Used only when no live Electricity Rate Sensor is available.</span>
            </div>

            <h4 class="section-header">Solar Export Credit Offset</h4>
            <div class="toggle-row">
              <div class="label-group">
                <span class="label">Apply Excess Solar Export Credit</span>
                <span class="help-text">Credits excess solar above non-EV home load over the selected period at your export rate</span>
              </div>
              <ha-switch
                .checked=${c.enable_solar_offset !== false}
                .configValue=${"enable_solar_offset"}
                @change=${this._valueChanged}
              ></ha-switch>
            </div>
            ${c.enable_solar_offset !== false
              ? html`
                  ${this._renderEntityPicker(
                    "solar_energy_entity",
                    "Total Solar Energy Sensor (kWh)",
                    ["sensor"],
                    "Cumulative solar production sensor (e.g. sensor.solar_panels_kwh). Auto-discovered if left blank."
                  )}
                  ${this._renderEntityPicker(
                    "home_energy_entity",
                    "Total Home Energy Sensor (kWh)",
                    ["sensor"],
                    "Cumulative whole-home consumption sensor including EV (e.g. sensor.total_home_energy). Auto-discovered if left blank."
                  )}
                  ${this._renderEntityPicker(
                    "export_rate_entity",
                    "Electricity Export Credit Rate Sensor ($/kWh)",
                    ["sensor", "input_number", "number"],
                    "Live net-metering export credit rate (e.g. National Grid Electric Export Rate). Auto-discovered if left blank."
                  )}
                  <div class="option-row">
                    <label class="label">Static Export Rate Fallback ($/kWh)</label>
                    <input
                      type="number"
                      step="0.001"
                      min="0"
                      class="input-text"
                      .value=${c.export_rate !== undefined ? c.export_rate : ""}
                      .configValue=${"export_rate"}
                      @input=${this._valueChanged}
                      placeholder="0.34"
                    />
                    <span class="help-text">Used only when no Export Rate Sensor is available (defaults to import rate if blank).</span>
                  </div>
                `
              : ""}

            <h4 class="section-header">Equivalent Gas Comparison</h4>
            <div class="toggle-row">
              <div class="label-group">
                <span class="label">Show Equivalent Gas Savings</span>
                <span class="help-text">Compare home EV charging cost against equivalent gas cost for miles driven</span>
              </div>
              <ha-switch
                .checked=${c.show_gas_savings !== false}
                .configValue=${"show_gas_savings"}
                @change=${this._valueChanged}
              ></ha-switch>
            </div>
            ${c.show_gas_savings !== false
              ? html`
                  ${this._renderEntityPicker(
                    "gas_price_entity",
                    "Optional Live Gas Price Sensor ($/gal)",
                    ["sensor", "input_number", "number"],
                    "Optional HA sensor (e.g. GasBuddy / AAA integration or input_number helper). Overrides static price below."
                  )}
                  <div class="profile-settings-grid">
                    <div class="sub-col">
                      <label class="sub-label">Static Gas Price ($/gal)</label>
                      <input
                        type="number"
                        step="0.05"
                        min="0"
                        class="input-text"
                        .value=${c.gas_price !== undefined ? c.gas_price : ""}
                        .configValue=${"gas_price"}
                        @input=${this._valueChanged}
                        placeholder="3.50"
                      />
                    </div>
                    <div class="sub-col">
                      <label class="sub-label">Comparison Vehicle MPG</label>
                      <input
                        type="number"
                        step="1"
                        min="5"
                        max="100"
                        class="input-text"
                        .value=${c.comparison_mpg !== undefined ? c.comparison_mpg : ""}
                        .configValue=${"comparison_mpg"}
                        @input=${this._valueChanged}
                        placeholder="25"
                      />
                    </div>
                  </div>
                `
              : ""}
          </div>
        </details>

        <details class="advanced-section">
          <summary>Advanced Entity & Image Overrides</summary>
          <div class="details-content">
            <div class="option-row">
              <label class="label">Optional Summary Thumbnail Image (Overrides main image on tile)</label>
              <input
                class="input-text"
                .value=${c.summary_image || ""}
                .configValue=${"summary_image"}
                @input=${this._valueChanged}
                placeholder="Leave blank to reuse Vehicle Image"
              />
            </div>

            <h4 class="section-header">Status & Sensor Overrides</h4>
            ${this._renderEntityPicker("range_entity", "Remaining Range", ["sensor"])}
            ${this._renderEntityPicker("lock_entity", "Vehicle Lock", ["lock"])}
            ${this._renderEntityPicker("engine_entity", "Engine / Driving Status", ["binary_sensor"])}
            ${this._renderEntityPicker("location_entity", "Vehicle Location", ["device_tracker"])}
            ${this._renderEntityPicker("charging_entity", "Charging Status", ["binary_sensor", "sensor"])}
            ${this._renderEntityPicker("plug_entity", "Plug Status", ["binary_sensor", "sensor"])}
            ${this._renderEntityPicker("odometer_entity", "Odometer", ["sensor"])}
            ${this._renderEntityPicker("last_updated_entity", "Last Update Timestamp", ["sensor"])}
            ${this._renderEntityPicker("charging_power_entity", "Vehicle Charging Power (kW)", ["sensor"])}
            ${this._renderEntityPicker("evse_power_entity", "EVSE / Wall Charger Power", ["sensor"])}

            <h4 class="section-header">Health & Diagnostics Overrides</h4>
            ${this._renderEntityPicker("aux_battery_entity", "12V Aux Battery", ["sensor"])}
            ${this._renderEntityPicker("tire_pressure_entity", "Tire Pressure Warning", ["binary_sensor", "sensor"])}
            ${this._renderEntityPicker("next_service_entity", "Next Service Distance", ["sensor"])}
            ${this._renderEntityPicker("dtc_count_entity", "Diagnostic Trouble Code Count", ["sensor"])}
            ${this._renderEntityPicker("washer_fluid_entity", "Washer Fluid Warning", ["binary_sensor"])}
            ${this._renderEntityPicker("key_battery_entity", "Smart Key Battery Warning", ["binary_sensor"])}

            <h4 class="section-header">Doors & Closures Overrides</h4>
            ${this._renderEntityPicker("hood_entity", "Hood Status", ["binary_sensor"])}
            ${this._renderEntityPicker("trunk_entity", "Trunk / Tailgate Status", ["binary_sensor"])}
            ${this._renderEntityPicker("door_fl_entity", "Front Left Door", ["binary_sensor"])}
            ${this._renderEntityPicker("door_fr_entity", "Front Right Door", ["binary_sensor"])}
            ${this._renderEntityPicker("door_rl_entity", "Rear Left Door", ["binary_sensor"])}
            ${this._renderEntityPicker("door_rr_entity", "Rear Right Door", ["binary_sensor"])}
            ${this._renderEntityPicker("sunroof_entity", "Sunroof Status", ["binary_sensor"])}

            <h4 class="section-header">Climate & Comfort Overrides</h4>
            ${this._renderEntityPicker("hvac_status_entity", "HVAC / Air Conditioner Active Status", ["binary_sensor", "climate", "switch", "sensor"])}
            ${this._renderEntityPicker("climate_temp_entity", "Set Cabin Temperature Sensor", ["sensor"])}

            <h4 class="section-header">Charging & Limits Overrides</h4>
            ${this._renderEntityPicker("ac_limit_entity", "AC Charge Limit", ["number"])}
            ${this._renderEntityPicker("dc_limit_entity", "DC Charge Limit", ["number"])}
            ${this._renderEntityPicker("charging_switch_entity", "Charging Start/Stop Switch", ["switch"])}

            <div class="toggle-row">
              <div class="label-group">
                <span class="label">Show Vehicle AC Current</span>
                <span class="help-text">Display vehicle charging current buttons (60%, 90%, 100%)</span>
              </div>
              <ha-switch
                .checked=${c.show_ac_current !== false && c.ac_current_entity !== "none"}
                .configValue=${"show_ac_current"}
                @change=${this._valueChanged}
              ></ha-switch>
            </div>

            ${c.show_ac_current !== false && c.ac_current_entity !== "none"
              ? this._renderEntityPicker(
                  "ac_current_entity",
                  "Vehicle AC Charging Current",
                  ["input_select", "select"]
                )
              : ""}

            ${this._renderEntityPicker(
              "evse_current_entity",
              "EVSE / Charger Current Limit",
              ["number", "input_number", "select", "input_select"],
              "Entity controlling wall charger / EVSE current limit (e.g. SPAN Drive, Wallbox)"
            )}

            <div class="option-row">
              <label class="label">EVSE Supply Voltage (V)</label>
              <input
                class="input-text"
                type="number"
                .value=${c.evse_voltage !== undefined ? c.evse_voltage : ""}
                .configValue=${"evse_voltage"}
                @input=${this._valueChanged}
                placeholder="240"
              />
              <span class="help-text">Voltage used to estimate kW charging power (defaults to 240V for Level 2).</span>
            </div>

            ${this._renderEntityPicker("charge_time_entity", "Charge Time Remaining", ["sensor"])}

            <h4 class="section-header">Battery Calibration Overrides (Optional)</h4>
            ${this._renderEntityPicker("calibration_last_entity", "Last 100% Charge Timestamp", ["input_datetime", "sensor"])}
            ${this._renderEntityPicker("calibration_active_entity", "Calibration Active Flag", ["input_boolean", "binary_sensor"])}
            ${this._renderEntityPicker("calibration_snooze_entity", "Calibration Snoozed Tonight", ["input_boolean"])}
            ${this._renderEntityPicker("calibration_automation_entity", "Calibration Automation", ["automation"])}
            ${this._renderEntityPicker("calibration_limit_script", "Verified AC Limit Script", ["script"])}

            <h4 class="section-header">Integration & Service Overrides</h4>
            <div class="option-row">
              <label class="label">Device ID (For Kia UVO / Force Update)</label>
              <input
                class="input-text"
                .value=${c.device_id || ""}
                .configValue=${"device_id"}
                @input=${this._valueChanged}
                placeholder="Auto-detected if left blank"
              />
            </div>
            ${this._renderEntityPicker("force_refresh_entity", "Force Refresh Button Entity", ["button"])}
            ${this._renderEntityPicker("start_climate_service", "Custom Start Climate Service / Script", ["script"])}
            ${this._renderEntityPicker("stop_climate_service", "Custom Stop Climate Service / Script", ["script"])}
          </div>
        </details>
      </div>
    `;
  }

  static get styles() {
    return css`
      :host {
        font-family: var(--ha-font-family-body, var(--font-family, inherit));
        --m3-surface-low: var(--md-sys-color-surface-container-low, var(--card-background-color, #fff));
        --m3-surface: var(--md-sys-color-surface-container, rgba(128, 128, 128, 0.08));
        --m3-surface-high: var(--md-sys-color-surface-container-high, rgba(128, 128, 128, 0.12));
        --m3-surface-highest: var(--md-sys-color-surface-container-highest, rgba(128, 128, 128, 0.16));
        --m3-on-surface: var(--md-sys-color-on-surface, var(--primary-text-color));
        --m3-on-surface-variant: var(--md-sys-color-on-surface-variant, var(--secondary-text-color));
        --m3-outline-variant: var(--md-sys-color-outline-variant, var(--divider-color, rgba(128, 128, 128, 0.22)));
        --m3-primary: var(--md-sys-color-primary, var(--primary-color, #03a9f4));
        --m3-on-primary: var(--md-sys-color-on-primary, var(--text-primary-color, #fff));
        --m3-primary-container: var(--md-sys-color-primary-container, color-mix(in srgb, var(--m3-primary) 18%, transparent));
        --m3-on-primary-container: var(--md-sys-color-on-primary-container, var(--m3-primary));
        --m3-error: var(--md-sys-color-error, var(--error-color, #dc2626));
        --m3-error-container: var(--md-sys-color-error-container, color-mix(in srgb, var(--m3-error) 18%, transparent));
        --m3-on-error-container: var(--md-sys-color-on-error-container, var(--m3-error));
        --m3-radius-lg: var(--md-sys-shape-corner-large, 16px);
        --m3-radius-md: var(--md-sys-shape-corner-medium, 12px);
        --m3-radius-sm: var(--md-sys-shape-corner-small, 8px);
        --m3-radius-full: var(--md-sys-shape-corner-full, 9999px);
        --m3-spatial-fast: var(--md-sys-motion-expressive-spatial-fast, 350ms cubic-bezier(0.42, 1.67, 0.21, 0.90));
        --m3-effects-fast: var(--md-sys-motion-expressive-effects-fast, 150ms cubic-bezier(0.31, 0.94, 0.34, 1.00));
        --m3-focus-ring: var(--wa-focus-ring, 3px solid var(--md-sys-color-secondary, var(--m3-primary)));
      }
      button:focus-visible,
      input:focus-visible,
      select:focus-visible,
      summary:focus-visible,
      .image-dropzone:focus-visible {
        outline: var(--m3-focus-ring);
        outline-offset: 2px;
      }
      .card-config {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 12px;
        color: var(--m3-on-surface);
      }
      .option-row {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .toggle-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 5px 0;
      }
      .toggle-row .label-group {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .label {
        font-weight: 600;
        font-size: 0.9em;
        color: var(--m3-on-surface);
      }
      .help-text {
        font-size: 0.75em;
        color: var(--m3-on-surface-variant);
      }
      .input-text,
      .input-select {
        min-height: 44px;
        padding: 8px 12px;
        border: 1px solid var(--md-sys-color-outline, var(--m3-outline-variant));
        border-radius: var(--md-sys-shape-corner-extra-small, 4px);
        background: transparent;
        color: var(--m3-on-surface);
        font-family: inherit;
        font-size: 0.9em;
        width: 100%;
        box-sizing: border-box;
        transition: border-color var(--m3-effects-fast), outline-color var(--m3-effects-fast);
      }
      .input-text:focus,
      .input-select:focus {
        border-color: var(--m3-primary);
        outline: 1px solid var(--m3-primary);
      }
      ha-entity-picker {
        width: 100%;
        display: block;
      }
      .image-dropzone {
        border: 2px dashed var(--m3-outline-variant);
        border-radius: var(--m3-radius-lg);
        padding: 16px;
        text-align: center;
        background: var(--m3-surface);
        cursor: pointer;
        transition: border-color var(--m3-effects-fast), background var(--m3-effects-fast), box-shadow var(--m3-effects-fast);
        position: relative;
        min-height: 110px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
      }
      .image-dropzone:hover {
        border-color: var(--m3-primary);
        background: var(--m3-primary-container);
      }
      .image-dropzone.dragging {
        border-color: var(--m3-primary);
        border-style: solid;
        background: var(--m3-primary-container);
        box-shadow: 0 0 12px color-mix(in srgb, var(--m3-primary) 22%, transparent);
      }
      .image-dropzone.has-image {
        cursor: default;
        padding: 12px;
      }
      .dropzone-empty-content {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
      }
      .dropzone-empty-content * {
        pointer-events: none;
      }
      .upload-icon {
        --mdc-icon-size: 36px;
        color: var(--m3-primary);
      }
      .dropzone-title {
        font-weight: 600;
        font-size: 0.9em;
        color: var(--m3-on-surface);
      }
      .dropzone-hint {
        font-size: 0.78em;
        color: var(--m3-on-surface-variant);
      }
      .browse-link {
        color: var(--m3-primary);
        text-decoration: underline;
        font-weight: 600;
      }
      .dropzone-formats {
        font-size: 0.7em;
        color: var(--m3-on-surface-variant);
      }
      .dropzone-preview-content {
        display: flex;
        flex-direction: column;
        align-items: center;
        width: 100%;
        gap: 10px;
      }
      .preview-img-container {
        max-width: 100%;
        height: 120px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--m3-surface-high);
        border-radius: var(--m3-radius-md);
        padding: 8px;
        box-sizing: border-box;
      }
      .preview-img {
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
      }
      .preview-actions {
        display: flex;
        gap: 8px;
        justify-content: center;
      }
      .btn-preview-action {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: var(--m3-surface-highest);
        color: var(--m3-on-surface);
        border: 1px solid var(--m3-outline-variant);
        border-radius: var(--m3-radius-full);
        padding: 7px 14px;
        font-family: inherit;
        font-size: 0.8em;
        font-weight: 600;
        cursor: pointer;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast), color var(--m3-effects-fast), border-color var(--m3-effects-fast);
      }
      .btn-preview-action:hover {
        background: var(--m3-primary);
        color: var(--m3-on-primary);
        border-color: transparent;
      }
      .btn-preview-action:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.95);
      }
      .btn-preview-action.delete:hover {
        background: var(--m3-error);
        color: var(--m3-on-primary);
        border-color: transparent;
      }
      .btn-preview-action ha-icon {
        --mdc-icon-size: 16px;
      }
      .dropzone-subhint {
        font-size: 0.72em;
        color: var(--m3-on-surface-variant);
      }
      .dropzone-status {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        padding: 12px;
      }
      .spinner {
        width: 28px;
        height: 28px;
        border: 3px solid color-mix(in srgb, var(--m3-primary) 22%, transparent);
        border-top-color: var(--m3-primary);
        border-radius: var(--m3-radius-full);
        animation: dropzone-spin 0.8s linear infinite;
      }
      @keyframes dropzone-spin {
        to { transform: rotate(360deg); }
      }
      .upload-error-msg {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-top: 6px;
        color: var(--m3-error);
        font-size: 0.8em;
        font-weight: 500;
      }
      .upload-error-msg ha-icon {
        --mdc-icon-size: 16px;
      }
      .manual-url-accordion {
        margin-top: 6px;
      }
      .manual-url-accordion summary {
        font-size: 0.75em;
        color: var(--m3-on-surface-variant);
        cursor: pointer;
        outline: none;
      }
      .manual-url-input-container {
        margin-top: 6px;
      }
      .profiles-section {
        margin-top: 4px;
        border: 1px solid var(--m3-outline-variant);
        border-radius: var(--m3-radius-lg);
        padding: 14px;
        background: var(--m3-surface);
        color: var(--m3-on-surface);
      }
      .section-header-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-bottom: 6px;
      }
      .btn-add {
        background: var(--m3-primary);
        color: var(--m3-on-primary);
        border: none;
        border-radius: var(--m3-radius-full);
        padding: 7px 14px;
        font-family: inherit;
        font-size: 0.8em;
        font-weight: 600;
        cursor: pointer;
        flex-shrink: 0;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), filter var(--m3-effects-fast);
      }
      .btn-add:hover {
        filter: brightness(1.06);
      }
      .btn-add:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.95);
      }
      .profile-card {
        border: 1px solid var(--m3-outline-variant);
        border-radius: var(--m3-radius-md);
        padding: 12px;
        margin-top: 10px;
        background: var(--m3-surface-high);
      }
      .profile-card-top {
        display: flex;
        gap: 10px;
        align-items: flex-end;
      }
      .profile-name-group {
        flex: 2;
      }
      .profile-icon-group {
        flex: 1;
      }
      .btn-delete {
        background: var(--m3-error-container);
        color: var(--m3-on-error-container);
        border: 1px solid color-mix(in srgb, var(--m3-error) 35%, transparent);
        border-radius: var(--m3-radius-full);
        padding: 6px 10px;
        cursor: pointer;
        height: 38px;
        min-width: 38px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: border-radius var(--m3-spatial-fast), transform var(--m3-spatial-fast), background var(--m3-effects-fast);
      }
      .btn-delete:active {
        border-radius: var(--m3-radius-sm);
        transform: scale(0.93);
      }
      .profile-settings-grid,
      .profile-seats-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
        gap: 8px;
        margin-top: 8px;
      }
      .sub-col {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .sub-label {
        font-size: 0.75em;
        font-weight: 500;
        color: var(--m3-on-surface-variant);
      }
      .advanced-section {
        margin-top: 4px;
        border: 1px solid var(--m3-outline-variant);
        border-radius: var(--m3-radius-md);
        padding: 10px 14px;
        background: var(--m3-surface);
      }
      .advanced-section summary {
        font-weight: 600;
        cursor: pointer;
        color: var(--m3-primary);
      }
      .details-content {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 10px;
      }
      .section-header {
        margin: 12px 0 4px 0;
        font-size: 0.85em;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: var(--m3-on-surface-variant);
        border-bottom: 1px solid var(--m3-outline-variant);
        padding-bottom: 4px;
      }
      @media (prefers-reduced-motion: reduce) {
        *,
        *::before,
        *::after {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
        }
      }
    `;
  }
}

if (!customElements.get("passable-vehicle-card")) {
  customElements.define("passable-vehicle-card", PassableVehicleCard);
}
if (!customElements.get("passable-vehicle-card-editor")) {
  customElements.define(
    "passable-vehicle-card-editor",
    PassableVehicleCardEditor
  );
}
