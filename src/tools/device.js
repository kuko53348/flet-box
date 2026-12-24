// tools/device.js

/** The Generic Sensor API constructors progressive browsers may expose. */
const GENERIC_SENSORS = [
  "Magnetometer",
  "Barometer",
  "AmbientLightSensor",
  "GravitySensor",
  "LinearAccelerationSensor",
  "AbsoluteOrientationSensor",
  "RelativeOrientationSensor",
];

const hasSensorConstructor = (name) =>
  typeof globalThis !== "undefined" && typeof globalThis[name] === "function";

/** The readable values of one Generic Sensor reading. */
const readGenericSensor = (sensor) => {
  const reading = {};
  if (sensor.x !== undefined) reading.x = sensor.x;
  if (sensor.y !== undefined) reading.y = sensor.y;
  if (sensor.z !== undefined) reading.z = sensor.z;
  if (sensor.pressure !== undefined) reading.pressure = sensor.pressure;
  if (sensor.illuminance !== undefined) reading.illuminance = sensor.illuminance;
  if (sensor.quaternion !== undefined) reading.quaternion = sensor.quaternion;
  return reading;
};

/**
 * Subscribes to a Generic Sensor constructor when the platform exposes it.
 * Returns an inert unsubscribe otherwise, and always cleans up the reading
 * listener and calls sensor.stop() on unsubscribe.
 */
const subscribeGenericSensor = (constructorName, callback) => {
  if (typeof callback !== "function" || !hasSensorConstructor(constructorName)) {
    return () => {};
  }
  const Sensor = globalThis[constructorName];
  let sensor;
  try {
    sensor = new Sensor({ frequency: 10 });
  } catch (error) {
    try {
      sensor = new Sensor();
    } catch (fallbackError) {
      return () => {};
    }
  }
  let stopped = false;
  const onReading = () => {
    if (!stopped) callback(readGenericSensor(sensor));
  };
  try {
    sensor.addEventListener("reading", onReading);
    sensor.start();
  } catch (error) {
    try {
      sensor.removeEventListener("reading", onReading);
    } catch (ignored) {}
    return () => {};
  }
  return () => {
    if (stopped) return;
    stopped = true;
    try {
      sensor.removeEventListener("reading", onReading);
      sensor.stop();
    } catch (error) {
      // A sensor that is already gone needs no stop.
    }
  };
};

/**
 * Device detection and responsive utilities.
 *
 * Uses `navigator.userAgent` and window geometry — not media queries — so results
 * are synchronous and available before the DOM is ready. All methods are pure reads
 * and never mutate global state; the listener helpers return cleanup functions so
 * callers can unsubscribe easily.
 *
 * @namespace device
 */
export const device = {
  /**
   * Detect whether the current device is a mobile phone.
   *
   * Matches common mobile UA strings including Android phones, iOS devices,
   * BlackBerry, Windows Phone (IEMobile), and Opera Mini.
   *
   * @returns {boolean} `true` if the UA string looks like a mobile phone
   */
  isMobile: () => {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent,
    );
  },

  /**
   * Detect whether the current device is a tablet.
   *
   * Identifies iPads and Android tablets (Android UA without "Mobile" in the string).
   *
   * @returns {boolean} `true` if the UA string looks like a tablet
   */
  isTablet: () => {
    return /iPad|Android(?!.*Mobile)/i.test(navigator.userAgent);
  },

  /**
   * Detect whether the current device is a desktop/laptop.
   *
   * Returns `true` when neither `isMobile()` nor `isTablet()` match —
   * i.e. the catch-all for any device that is not a phone or tablet.
   *
   * @returns {boolean} `true` if the device is not mobile and not a tablet
   */
  isDesktop: () => {
    return!device.isMobile() && !device.isTablet();
  },

  /**
   * Get the current screen orientation.
   *
   * Compares `window.innerHeight` vs `window.innerWidth` rather than relying on
   * `screen.orientation`, which is less widely supported and may be locked by the OS.
   *
   * @returns {"portrait"|"landscape"} Current orientation string
   */
  orientation: () => {
    return window.innerHeight > window.innerWidth ? "portrait" : "landscape";
  },

  /**
   * Detect whether the device supports touch input.
   *
   * Checks both the `ontouchstart` event property and the `maxTouchPoints` API,
   * so it works across older and newer browsers consistently.
   *
   * @returns {boolean} `true` if the device supports touch events
   */
  isTouch: () => {
    return "ontouchstart" in window || navigator.maxTouchPoints > 0;
  },

  /**
   * Detect whether the device supports multi-touch gestures (e.g. pinch-to-zoom).
   *
   * The `gesturestart` event is a non-standard WebKit extension primarily present
   * on iOS Safari. Use this to conditionally enable gesture-based interactions.
   *
   * @returns {boolean} `true` if gesture events are supported
   */
  hasGesture: () => {
    return "ongesturestart" in window;
  },

  /**
   * Subscribe to device orientation changes.
   *
   * Fires `callback` with the new orientation string (`"portrait"` or `"landscape"`)
   * whenever the device is rotated. Returns a cleanup function — call it to remove
   * the listener and avoid memory leaks.
   *
   * @param {function(orientation: "portrait"|"landscape"): void} callback - Called on each orientation change
   * @returns {function(): void} Cleanup function that removes the event listener
   *
   * @example
   * const unsub = device.onOrientationChange((o) => console.log('Now:', o));
   * // Later, when the component unmounts:
   * unsub();
   */
  onOrientationChange: (callback) => {
    const handler = () => callback(device.orientation());
    window.addEventListener("orientationchange", handler);
    return () => window.removeEventListener("orientationchange", handler);
  },

  /**
   * Subscribe to window resize events.
   *
   * Fires `callback` with the updated viewport dimensions and orientation on every
   * resize. Returns a cleanup function to unsubscribe. Prefer this over reading
   * `window.innerWidth` inline to avoid layout thrashing in tight loops.
   *
   * @param {function({ width: number, height: number, orientation: "portrait"|"landscape" }): void} callback
   *   Called with the new dimensions and orientation on each resize event
   * @returns {function(): void} Cleanup function that removes the event listener
   *
   * @example
   * const unsub = device.onResize(({ width, height, orientation }) => {
   *   console.log(`Viewport: ${width}×${height} (${orientation})`);
   * });
   * // Later:
   * unsub();
   */
  /**
   * Buzzes the device when the platform can. A pattern is the usual
   * millisecond list, e.g. [10, 50, 10].
   *
   * @param {number|number[]} [pattern=10]
   * @returns {boolean} true when the platform accepted it.
   */
  vibrate: (pattern = 10) => {
    if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return false;
    try {
      return navigator.vibrate(pattern) !== false;
    } catch (error) {
      return false;
    }
  },

  /** @returns {boolean} Whether the browser thinks it is online. */
  online: () => (typeof navigator === "undefined" ? true : navigator.onLine !== false),

  /**
   * Subscribes to online/offline changes.
   *
   * @param {(online: boolean) => void} callback
   * @returns {() => void} The unsubscribe.
   */
  onConnectivityChange: (callback) => {
    const up = () => callback(true);
    const down = () => callback(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  },

  /**
   * Asks the platform to keep the screen awake (a video, a recipe, a timer).
   * The returned function releases the lock and is idempotent.
   *
   * @returns {Promise<(() => void)|null>} The release, or null when the platform
   *   has no Wake Lock API or refuses it.
   */
  keepAwake: async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.wakeLock ||
      typeof navigator.wakeLock.request !== "function"
    ) {
      return null;
    }
    try {
      const sentinel = await navigator.wakeLock.request("screen");
      let released = false;
      return () => {
        if (released) return;
        released = true;
        try {
          sentinel.release?.();
        } catch (error) {
          // The platform already dropped it (tab hidden, battery saver).
        }
      };
    } catch (error) {
      return null;
    }
  },

  /**
   * Opens a URL in the platform's browser. A blocked popup is reported, not
   * thrown.
   *
   * @param {string} url
   * @param {{newTab?: boolean}} [options]
   * @returns {boolean} true when the platform took it.
   */
  openUrl: (url, { newTab = true } = {}) => {
    if (typeof window === "undefined" || !url) return false;
    const href = String(url);
    if (!newTab) {
      window.location.assign(href);
      return true;
    }
    const opened = window.open(href, "_blank");
    if (!opened) return false;
    try {
      opened.opener = null;
    } catch (error) {
      // A browser that refuses the assignment already opened it safely.
    }
    return true;
  },

  /**
   * Subscribes to device motion (accelerometer and gyroscope) when the
   * platform provides it. Nothing is emitted on a desktop without sensors.
   *
   * @param {(motion: { acceleration: Object|null, accelerationIncludingGravity: Object|null, rotationRate: Object|null, interval: number }) => void} callback
   * @returns {() => void} The unsubscribe.
   */
  onMotionChange: (callback) => {
    if (typeof window === "undefined" || typeof window.DeviceMotionEvent === "undefined") {
      return () => {};
    }
    const handler = (event) =>
      callback({
        acceleration: event.acceleration ?? null,
        accelerationIncludingGravity: event.accelerationIncludingGravity ?? null,
        rotationRate: event.rotationRate ?? null,
        interval: event.interval ?? 0,
      });
    window.addEventListener("devicemotion", handler);
    return () => window.removeEventListener("devicemotion", handler);
  },

  /**
   * Asks for motion permission where the platform requires a gesture (iOS).
   * Resolves true when there is nothing to ask or the reader grants it.
   *
   * @returns {Promise<boolean>}
   */
  requestMotionPermission: async () => {
    if (typeof window === "undefined" || typeof window.DeviceMotionEvent === "undefined") {
      return false;
    }
    const ask = window.DeviceMotionEvent.requestPermission;
    if (typeof ask !== "function") return true;
    try {
      return (await ask.call(window.DeviceMotionEvent)) === "granted";
    } catch (error) {
      return false;
    }
  },

  /**
   * Which sensor APIs this platform exposes (availability of the API, not
   * whether the device has the hardware).
   *
   * @returns {{accelerometer: boolean, gyroscope: boolean, magnetometer: boolean, barometer: boolean, ambientLight: boolean, gravity: boolean, linearAcceleration: boolean, absoluteOrientation: boolean, relativeOrientation: boolean, battery: boolean}}
   */
  sensors: () => {
    const motion =
      typeof window !== "undefined" && typeof window.DeviceMotionEvent !== "undefined";
    const out = { accelerometer: motion, gyroscope: motion };
    for (const name of GENERIC_SENSORS) {
      const key = name.charAt(0).toLowerCase() + name.slice(1).replace(/Sensor$/, "");
      out[key] = hasSensorConstructor(name);
    }
    out.battery =
      typeof navigator !== "undefined" && typeof navigator.getBattery === "function";
    return out;
  },

  /**
   * Subscribes to the platform magnetometer through the Generic Sensor API
   * when the browser exposes it. Nothing is emitted and the unsubscribe is
   * inert on a platform without `Magnetometer`.
   *
   * @param {(reading: {x: number, y: number, z: number}) => void} callback
   * @returns {() => void} The unsubscribe.
   */
  onMagnetometerChange: (callback) => subscribeGenericSensor("Magnetometer", callback),

  /**
   * Subscribes to the platform barometer through the Generic Sensor API when
   * the browser exposes it. Nothing is emitted and the unsubscribe is inert
   * on a platform without `Barometer`.
   *
   * @param {(reading: {pressure: number}) => void} callback
   * @returns {() => void} The unsubscribe.
   */
  onBarometerChange: (callback) => subscribeGenericSensor("Barometer", callback),

  /**
   * Reads the battery state where the platform exposes it.
   *
   * @returns {Promise<{level: number, charging: boolean, chargingTime: number, dischargingTime: number}|null>}
   *   null when the platform has no Battery Status API.
   */
  battery: async () => {
    if (typeof navigator === "undefined" || typeof navigator.getBattery !== "function") {
      return null;
    }
    try {
      const manager = await navigator.getBattery();
      return {
        level: manager.level,
        charging: manager.charging,
        chargingTime: manager.chargingTime,
        dischargingTime: manager.dischargingTime,
      };
    } catch (error) {
      return null;
    }
  },

  /**
   * Subscribes to battery changes (level, charging, times).
   *
   * @param {(battery: {level: number, charging: boolean, chargingTime: number, dischargingTime: number}) => void} callback
   * @returns {() => void} The unsubscribe.
   */
  onBatteryChange: (callback) => {
    if (typeof navigator === "undefined" || typeof navigator.getBattery !== "function") {
      return () => {};
    }
    let manager = null;
    let report = null;
    let stopped = false;
    navigator
      .getBattery()
      .then((batteryManager) => {
        if (stopped) return;
        manager = batteryManager;
        report = () =>
          callback({
            level: manager.level,
            charging: manager.charging,
            chargingTime: manager.chargingTime,
            dischargingTime: manager.dischargingTime,
          });
        ["levelchange", "chargingchange", "chargingtimechange", "dischargingtimechange"].forEach(
          (name) => manager.addEventListener(name, report),
        );
        report();
      })
      .catch(() => {});
    return () => {
      stopped = true;
      if (!manager || !report) return;
      ["levelchange", "chargingchange", "chargingtimechange", "dischargingtimechange"].forEach(
        (name) => manager.removeEventListener(name, report),
      );
      manager = null;
      report = null;
    };
  },

  /**
   * The reader's language, text direction and time zone.
   *
   * @returns {{language: string, languages: string[], timeZone: string, direction: "ltr"|"rtl"}}
   */
  locale: () => {
    const language =
      typeof navigator !== "undefined" && navigator.language ? navigator.language : "en";
    const languages =
      typeof navigator !== "undefined" &&
      Array.isArray(navigator.languages) &&
      navigator.languages.length
        ? [...navigator.languages]
        : [language];
    let timeZone = "UTC";
    try {
      timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    } catch (error) {
      // A platform without Intl keeps the UTC default.
    }
    // The base language decides the direction: ar-EG is RTL like ar.
    const rtl = new Set([
      "ar", "arc", "dv", "fa", "he", "khw", "ks", "ku", "ps", "sd", "ur", "yi",
    ]);
    const direction = rtl.has(String(language).split("-")[0].toLowerCase()) ? "rtl" : "ltr";
    return { language, languages, timeZone, direction };
  },

  /**
   * Subscribes to the platform's language change.
   *
   * @param {() => void} callback
   * @returns {() => void} The unsubscribe.
   */
  onLocaleChange: (callback) => {
    if (typeof window === "undefined") return () => {};
    window.addEventListener("languagechange", callback);
    return () => window.removeEventListener("languagechange", callback);
  },

  /**
   * The state of one platform permission ("geolocation", "notifications",
   * "camera", "microphone", "clipboard-read"...).
   *
   * @param {string} name
   * @returns {Promise<"granted"|"denied"|"prompt"|"unknown">}
   */
  permission: async (name) => {
    if (
      typeof navigator === "undefined" ||
      !navigator.permissions ||
      typeof navigator.permissions.query !== "function"
    ) {
      return "unknown";
    }
    try {
      const status = await navigator.permissions.query({ name });
      return status.state;
    } catch (error) {
      // An unknown permission name rejects; that is not something to throw at
      // the app.
      return "unknown";
    }
  },

  /**
   * How much space the origin may use, from the Storage API.
   *
   * @returns {Promise<{usage: number, quota: number, available: number}|null>}
   *   null when the platform cannot estimate it.
   */
  storageEstimate: async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.storage ||
      typeof navigator.storage.estimate !== "function"
    ) {
      return null;
    }
    try {
      const { usage = 0, quota = 0 } = await navigator.storage.estimate();
      return { usage, quota, available: Math.max(0, quota - usage) };
    } catch (error) {
      return null;
    }
  },

  /**
   * Asks the platform to keep this origin's storage instead of letting it be
   * evicted.
   *
   * @returns {Promise<boolean>} false when unsupported or refused.
   */
  persistStorage: async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.storage ||
      typeof navigator.storage.persist !== "function"
    ) {
      return false;
    }
    try {
      return await navigator.storage.persist();
    } catch (error) {
      return false;
    }
  },

  /**
   * Whether the page is visible (not in a hidden tab or minimized window).
   *
   * @returns {boolean}
   */
  isVisible: () => (typeof document === "undefined" ? true : !document.hidden),

  /**
   * Subscribes to the page becoming visible or hidden: the moment a player
   * should pause, a poll should stop, or a refresh should run.
   *
   * @param {(visible: boolean) => void} callback
   * @returns {() => void} The unsubscribe.
   */
  onVisibilityChange: (callback) => {
    if (typeof document === "undefined") return () => {};
    const handler = () => callback(!document.hidden);
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  },

  /**
   * Asks for fullscreen on an element (the page by default).
   *
   * @param {HTMLElement} [element]
   * @returns {Promise<boolean>} true when the platform granted it.
   */
  fullscreen: async (element) => {
    if (typeof document === "undefined") return false;
    const target = element || document.documentElement;
    const request = target?.requestFullscreen;
    if (typeof request !== "function") return false;
    try {
      await request.call(target);
      return true;
    } catch (error) {
      return false;
    }
  },

  /**
   * Leaves fullscreen.
   *
   * @returns {Promise<boolean>}
   */
  exitFullscreen: async () => {
    if (typeof document === "undefined" || typeof document.exitFullscreen !== "function") {
      return false;
    }
    try {
      await document.exitFullscreen();
      return true;
    } catch (error) {
      return false;
    }
  },

  /** @returns {boolean} Whether the document is in fullscreen right now. */
  isFullscreen: () => (typeof document === "undefined" ? false : Boolean(document.fullscreenElement)),

  /**
   * The connection's shape, where the Network Information API exists: useful
   * to pick a video quality or skip a prefetch.
   *
   * @returns {{effectiveType: string, downlink: number, rtt: number, saveData: boolean}|null}
   *   null when the platform reports nothing.
   */
  network: () => {
    const connection = typeof navigator !== "undefined" ? navigator.connection : undefined;
    if (!connection) return null;
    return {
      effectiveType: connection.effectiveType || "unknown",
      downlink: connection.downlink ?? 0,
      rtt: connection.rtt ?? 0,
      saveData: Boolean(connection.saveData),
    };
  },

  /**
   * Subscribes to connection changes.
   *
   * @param {(network: {effectiveType: string, downlink: number, rtt: number, saveData: boolean}) => void} callback
   * @returns {() => void} The unsubscribe.
   */
  onNetworkChange: (callback) => {
    const connection = typeof navigator !== "undefined" ? navigator.connection : undefined;
    if (!connection || typeof connection.addEventListener !== "function") return () => {};
    const handler = () => callback(device.network());
    connection.addEventListener("change", handler);
    return () => connection.removeEventListener("change", handler);
  },

  /**
   * Locks the screen orientation where the platform allows it (usually only in
   * fullscreen on mobile).
   *
   * @param {string} [orientation="portrait"]
   * @returns {Promise<boolean>}
   */
  lockOrientation: async (orientation = "portrait") => {
    if (
      typeof screen === "undefined" ||
      !screen.orientation ||
      typeof screen.orientation.lock !== "function"
    ) {
      return false;
    }
    try {
      await screen.orientation.lock(orientation);
      return true;
    } catch (error) {
      return false;
    }
  },

  /**
   * Releases an orientation lock.
   *
   * @returns {boolean}
   */
  unlockOrientation: () => {
    if (
      typeof screen === "undefined" ||
      !screen.orientation ||
      typeof screen.orientation.unlock !== "function"
    ) {
      return false;
    }
    try {
      screen.orientation.unlock();
      return true;
    } catch (error) {
      return false;
    }
  },

  /**
   * The screen's own orientation, falling back to the viewport's.
   *
   * @returns {"portrait"|"landscape"}
   */
  screenOrientation: () => {
    if (
      typeof screen !== "undefined" &&
      screen.orientation &&
      typeof screen.orientation.type === "string"
    ) {
      return screen.orientation.type.startsWith("portrait") ? "portrait" : "landscape";
    }
    return device.orientation();
  },

  /**
   * What the platform says about the machine, for sizing work to it:
   * CPU cores, memory in GB and touch points. A field the platform hides is 0.
   *
   * @returns {{cores: number, memory: number, touchPoints: number}}
   */
  hardware: () => ({
    cores:
      typeof navigator !== "undefined" && navigator.hardwareConcurrency
        ? navigator.hardwareConcurrency
        : 0,
    memory:
      typeof navigator !== "undefined" && navigator.deviceMemory ? navigator.deviceMemory : 0,
    touchPoints:
      typeof navigator !== "undefined" && navigator.maxTouchPoints ? navigator.maxTouchPoints : 0,
  }),

  /**
   * The connected gamepads, as the platform reports them (axes and button
   * states included). An empty array where there is no Gamepad API.
   *
   * @returns {Array<{index: number, id: string, connected: boolean, mapping: string, axes: number[], buttons: Array<{pressed: boolean, value: number}>}>}
   */
  gamepads: () => {
    if (typeof navigator === "undefined" || typeof navigator.getGamepads !== "function") {
      return [];
    }
    try {
      return Array.from(navigator.getGamepads())
        .filter(Boolean)
        .map((pad) => ({
          index: pad.index,
          id: pad.id,
          connected: pad.connected,
          mapping: pad.mapping,
          axes: [...pad.axes],
          buttons: [...pad.buttons].map((button) => ({
            pressed: button.pressed,
            value: button.value,
          })),
        }));
    } catch (error) {
      return [];
    }
  },

  /**
   * Subscribes to gamepad connection changes.
   *
   * @param {(pads: Array) => void} callback - Receives the fresh {@link device.gamepads} list.
   * @returns {() => void} The unsubscribe.
   */
  onGamepadChange: (callback) => {
    if (typeof window === "undefined") return () => {};
    const handler = () => callback(device.gamepads());
    window.addEventListener("gamepadconnected", handler);
    window.addEventListener("gamepaddisconnected", handler);
    return () => {
      window.removeEventListener("gamepadconnected", handler);
      window.removeEventListener("gamepaddisconnected", handler);
    };
  },

  /**
   * The display's size and depth, plus the device pixel ratio.
   *
   * @returns {{width: number, height: number, availWidth: number, availHeight: number, colorDepth: number, pixelRatio: number}|null}
   *   null where there is no screen.
   */
  screen: () => {
    if (typeof screen === "undefined") return null;
    return {
      width: screen.width || 0,
      height: screen.height || 0,
      availWidth: screen.availWidth || 0,
      availHeight: screen.availHeight || 0,
      colorDepth: screen.colorDepth || 0,
      pixelRatio: typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1,
    };
  },

  /**
   * The speech voices the platform offers (empty where it has no speech
   * synthesis). `speak(text, { voice })` takes one of these.
   *
   * @returns {Array<{name: string, lang: string, default: boolean, localService: boolean}>}
   */
  speechVoices: () => {
    if (
      typeof window === "undefined" ||
      !window.speechSynthesis ||
      typeof window.speechSynthesis.getVoices !== "function"
    ) {
      return [];
    }
    try {
      return window.speechSynthesis.getVoices().map((voice) => ({
        name: voice.name,
        lang: voice.lang,
        default: Boolean(voice.default),
        localService: Boolean(voice.localService),
      }));
    } catch (error) {
      return [];
    }
  },

  /**
   * Subscribes to the voice list changing (it often arrives asynchronously).
   *
   * @param {() => void} callback
   * @returns {() => void} The unsubscribe.
   */
  onVoicesChange: (callback) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return () => {};
    const handler = () => callback();
    window.speechSynthesis.addEventListener("voiceschanged", handler);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", handler);
  },

  onResize: (callback) => {
    const handler = () =>
      callback({
        width: window.innerWidth,
        height: window.innerHeight,
        orientation: device.orientation(),
      });
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  },
};

export default device;
