/**
 * @file web.js
 * @description The browser capabilities an app has without a native bridge:
 * sharing, speech and geolocation. Every function feature-detects first, so a
 * desktop browser without a share sheet gets a quiet `false` instead of a
 * thrown exception.
 */

/**
 * Shares a payload through the platform's share sheet.
 *
 * @param {{title?: string, text?: string, url?: string, files?: File[]}} [data={}]
 * @returns {Promise<boolean>} `true` when it was shared, `false` when the API
 *   is missing, the reader cancelled, or the platform refused it.
 */
export const share = async (data = {}) => {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") return false;
  try {
    await navigator.share(data);
    return true;
  } catch (error) {
    // A cancelled sheet is a choice, not a failure.
    if (error && error.name === "AbortError") return false;
    console.warn("[flet-box] share failed:", error);
    return false;
  }
};

/**
 * Speaks `text` with the platform's speech synthesis.
 *
 * @param {string} text
 * @param {{rate?: number, pitch?: number, volume?: number, lang?: string, voice?: SpeechSynthesisVoice}} [options={}]
 * @returns {SpeechSynthesisUtterance|null} The utterance, or `null` when the
 *   platform has no speech synthesis.
 */
export const speak = (text, options = {}) => {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const Utterance = window.SpeechSynthesisUtterance;
  if (typeof Utterance !== "function") return null;
  const { rate = 1, pitch = 1, volume = 1, lang, voice } = options;
  const utterance = new Utterance(String(text));
  utterance.rate = rate;
  utterance.pitch = pitch;
  utterance.volume = volume;
  if (lang) utterance.lang = lang;
  if (voice) utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
  return utterance;
};

/** Cancels anything currently being spoken. */
export const stopSpeaking = () => {
  if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
};

/**
 * Reads the device position.
 *
 * @param {{enableHighAccuracy?: boolean, timeout?: number, maximumAge?: number}} [options={}]
 * @returns {Promise<{latitude: number, longitude: number, accuracy: number, altitude: number|null, heading: number|null, speed: number|null, timestamp: number}|null>}
 *   `null` when geolocation is unsupported or the reader refuses it.
 */
/**
 * Shows a platform notification.
 *
 * Asks for permission the first time, and answers `false` instead of
 * throwing when the platform has no Notification API or the reader refuses.
 *
 * @param {string} title
 * @param {{body?: string, icon?: string, tag?: string, silent?: boolean}} [options={}]
 * @returns {Promise<boolean>} `true` when it was shown.
 */
export const notify = async (title, options = {}) => {
  if (typeof window === "undefined" || typeof window.Notification !== "function") return false;
  let permission = window.Notification.permission;
  if (permission === "default" && typeof window.Notification.requestPermission === "function") {
    try {
      permission = await window.Notification.requestPermission();
    } catch (error) {
      permission = "denied";
    }
  }
  if (permission !== "granted") return false;
  try {
    new window.Notification(String(title), options);
    return true;
  } catch (error) {
    console.warn("[flet-box] notification failed:", error);
    return false;
  }
};

export const getLocation = (options = {}) =>
  new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          altitude: position.coords.altitude,
          heading: position.coords.heading,
          speed: position.coords.speed,
          timestamp: position.timestamp,
        }),
      () => resolve(null),
      options,
    );
  });

/**
 * Register a global keyboard shortcut and return a function that removes it.
 *
 * @param {string|Object} spec - "Ctrl+S", "Alt+ArrowDown", "Shift+?", "Meta+K",
 *   or `{ key, ctrl?, alt?, shift?, meta? }`.
 * @param {(event: KeyboardEvent) => void} callback - Runs on the exact combo.
 * @returns {() => void} Dispose the shortcut.
 */
export const hotkey = (spec, callback) => {
  let wanted;
  if (typeof spec === "string") {
    const parts = spec.split("+").map((p) => p.trim());
    const key = parts.pop();
    const has = (name) => parts.some((p) => p.toLowerCase() === name);
    wanted = {
      key: key.toLowerCase(),
      ctrl: has("ctrl") || has("control"),
      alt: has("alt"),
      shift: has("shift"),
      meta: has("meta"),
    };
  } else {
    wanted = {
      key: String(spec.key || "").toLowerCase(),
      ctrl: Boolean(spec.ctrl),
      alt: Boolean(spec.alt),
      shift: Boolean(spec.shift),
      meta: Boolean(spec.meta),
    };
  }
  const onKeyDown = (event) => {
    if (event.key.toLowerCase() !== wanted.key) return;
    if (Boolean(event.ctrlKey) !== wanted.ctrl) return;
    if (Boolean(event.altKey) !== wanted.alt) return;
    if (Boolean(event.shiftKey) !== wanted.shift) return;
    if (Boolean(event.metaKey) !== wanted.meta) return;
    event.preventDefault();
    if (typeof callback === "function") callback(event);
  };
  document.addEventListener("keydown", onKeyDown, true);
  return () => document.removeEventListener("keydown", onKeyDown, true);
};
