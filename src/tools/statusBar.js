/**
 * @file statusBar.js
 * @description The mobile status bar and system overlay style, applied through
 *   the Capacitor StatusBar plugin; a documented no-op on the web.
 */
import { callPlugin } from "./native.js";

/** Accepted spellings of the status bar content brightness. */
const STYLE_VALUES = {
  light: "LIGHT",
  light_content: "LIGHT",
  lightcontent: "LIGHT",
  dark: "DARK",
  dark_content: "DARK",
  darkcontent: "DARK",
  default: "DEFAULT",
  auto: "DEFAULT",
};

const rawStyleOf = (options) =>
  options.style ??
  options.statusBarIconBrightness ??
  options.iconBrightness ??
  options.statusBarStyle ??
  null;

const readStyle = (options) => {
  const raw = rawStyleOf(options);
  if (raw === undefined || raw === null || raw === "") return null;
  const key = String(raw)
    .toLowerCase()
    .replace(/^brightness\./, "")
    .replace(/[\s_-]/g, "_");
  return STYLE_VALUES[key] || null;
};

/**
 * Applies the mobile status bar appearance.
 *
 * On a Capacitor shell it calls the StatusBar plugin (setOverlaysWebView,
 * setBackgroundColor, setStyle and optionally setAnimation) in that order; on the
 * web there is no status bar to theme, so it reports unsupported and does nothing.
 * The Flet SystemOverlayStyle names (statusBarIconBrightness, statusBarColor) are
 * accepted as aliases so an app ported from Flet keeps its call shape.
 *
 * @param {Object} [options]
 * @param {"light"|"dark"|"default"|string} [options.style] - Status bar icon/content brightness: "light" for light icons on a dark bar.
 * @param {string} [options.statusBarIconBrightness] - Flet-shaped alias for style.
 * @param {string} [options.iconBrightness] - Alias for style.
 * @param {string} [options.background] - Status bar background color (Android).
 * @param {string} [options.backgroundColor] - Alias for background.
 * @param {string} [options.statusBarColor] - Flet-shaped alias for background.
 * @param {boolean} [options.overlay] - Let the webview draw behind the status bar.
 * @param {boolean} [options.overlaysWebView] - Alias for overlay.
 * @param {string} [options.animation] - StatusBar animation, forwarded to setAnimation when available.
 * @returns {Promise<{ok: boolean, supported: boolean, method: "capacitor"|"web", applied: string[], unsupported: string[], errors: string[]}>}
 */
export const statusBar = async (options = {}) => {
  const plugin =
    typeof globalThis !== "undefined" ? globalThis.Capacitor?.Plugins?.StatusBar ?? null : null;

  const requested = [];
  const overlay = options.overlay ?? options.overlaysWebView;
  if (overlay !== undefined && overlay !== null) {
    requested.push(["overlay", "setOverlaysWebView", { overlay: Boolean(overlay) }]);
  }
  const background = options.background ?? options.backgroundColor ?? options.statusBarColor;
  if (background !== undefined && background !== null && background !== "") {
    requested.push(["background", "setBackgroundColor", { color: String(background) }]);
  }
  const style = readStyle(options);
  if (style) requested.push(["style", "setStyle", { style }]);
  if (options.animation) {
    requested.push(["animation", "setAnimation", { animation: String(options.animation) }]);
  }

  if (!plugin) {
    return {
      ok: false,
      supported: false,
      method: "web",
      applied: [],
      unsupported: requested.map(([name]) => name),
      errors: [],
    };
  }

  const applied = [];
  const unsupported = [];
  const errors = [];
  for (const [name, method, args] of requested) {
    const answer = await callPlugin(plugin, method, args);
    if (answer.ok) applied.push(name);
    else if (answer.unsupported) unsupported.push(name);
    else errors.push(`${name}: ${answer.error ? answer.error.message : "failed"}`);
  }
  return {
    ok: errors.length === 0,
    supported: true,
    method: "capacitor",
    applied,
    unsupported,
    errors,
  };
};

export default statusBar;
