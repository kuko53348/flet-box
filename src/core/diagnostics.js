// core/diagnostics.js
// @file diagnostics.js
// @description
// Production diagnostics: a safe, shareable snapshot of the framework, the
// runtime, the capabilities, the performance entries and the error journal.
//
// The report is designed to be pasted to a bug tracker or sent to support:
// it contains no app state, no DOM references and no arbitrary globals. Error
// messages and context are redacted by default (bearer tokens, API keys,
// passwords, secrets); `redact: false` and `includeContext: true` are explicit
// opt-ins for a developer who owns the report. In Node/SSR it returns a clear
// not-in-browser result instead of throwing.
//
// @module core/diagnostics

import { FLETBOX_VERSION } from "../version.js";
import { getErrors } from "../services/errorJournal.js";

/** Schema of the report; bump only on incompatible changes. */
export const DIAGNOSTICS_SCHEMA = "fletbox.diagnostics/1";

const isBrowser = () =>
  typeof window !== "undefined" && typeof document !== "undefined";

const now = () => new Date().toISOString();

/**
 * Replaces the tokens a pasted report must not carry. Deliberately narrow:
 * it targets the shapes people actually paste, not every possible secret.
 *
 * @param {string} value
 * @returns {string}
 */
const redactText = (value) => {
  if (typeof value !== "string") return value;
  return value
    .replace(/\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/g, "Bearer [redacted]")
    .replace(
      /\b(?:api[_-]?key|access[_-]?token|auth[_-]?token|password|secret|client[_-]?secret)\b\s*[=:]\s*[^\s,;&"]+/gi,
      "$1=[redacted]",
    );
};

const safeText = (value) =>
  typeof value === "string" ? redactText(value) : value;

/**
 * One error entry without the raw stack by default. With includeContext the
 * stack/url/user agent/breadcrumbs are added, still redacted when asked.
 *
 * @param {object} entry - An entry from getErrors().
 * @param {{ includeContext?: boolean, redact?: boolean }} [options]
 * @returns {object}
 */
const errorSummary = (entry, options = {}) => {
  const { includeContext = false, redact = true } = options;
  const clean = redact ? safeText : (value) => value;
  const summary = {
    id: entry.id,
    when: entry.when,
    name: entry.name || "Error",
    message: clean(entry.message),
    phase: entry.phase || null,
    widgetName: entry.widgetName || null,
    event: entry.event || null,
    source: entry.source || null,
  };
  if (includeContext) {
    if (entry.stack) summary.stack = clean(entry.stack);
    if (entry.url) summary.url = clean(entry.url);
    if (entry.userAgent) summary.userAgent = clean(entry.userAgent);
    if (Array.isArray(entry.breadcrumbs)) {
      summary.breadcrumbs = entry.breadcrumbs.map((crumb) => ({
        ...crumb,
        detail: crumb.detail ? clean(crumb.detail) : crumb.detail,
      }));
    }
  }
  return summary;
};

const capabilities = () => ({
  barcodeDetector: typeof window.BarcodeDetector !== "undefined",
  deviceMotion: typeof window.DeviceMotionEvent !== "undefined",
  notifications: "Notification" in window,
  serviceWorker: "serviceWorker" in navigator,
  trustedTypes:
    typeof window.trustedTypes?.createPolicy === "function",
  performanceObserver: typeof window.PerformanceObserver === "function",
  clipboard: Boolean(navigator.clipboard?.writeText),
  fileSystemPicker: typeof window.showSaveFilePicker === "function",
});

const runtime = () => {
  let platform = "web";
  try {
    if (window.Capacitor?.isNativePlatform?.() === true) platform = "capacitor";
  } catch {
    // A broken native bridge must not hide the rest of the report.
  }
  let standalone = false;
  try {
    standalone =
      window.matchMedia?.("(display-mode: standalone)").matches === true ||
      navigator.standalone === true;
  } catch {
    // ignore
  }
  let timezone = "";
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    // ignore
  }
  return {
    platform,
    secureContext: window.isSecureContext === true,
    standalone,
    language: navigator.language || "",
    timezone,
    viewport: {
      width: window.innerWidth,
      height: window.innerHeight,
      dpr: window.devicePixelRatio || 1,
    },
  };
};

const performanceSection = () => {
  const navigation = performance.getEntriesByType?.("navigation")?.[0] || null;
  const paint = performance.getEntriesByType?.("paint") || [];
  const longTasks = { count: 0, totalDuration: 0, entries: [] };
  try {
    if (typeof PerformanceObserver === "function") {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.duration <= 50) continue;
          longTasks.count += 1;
          longTasks.totalDuration += entry.duration;
          if (longTasks.entries.length < 10) {
            longTasks.entries.push({
              startTime: Math.round(entry.startTime),
              duration: Math.round(entry.duration),
            });
          }
        }
      });
      observer.observe({ type: "longtask", buffered: true });
      for (const entry of observer.takeRecords()) {
        if (entry.duration <= 50) continue;
        longTasks.count += 1;
        longTasks.totalDuration += entry.duration;
        if (longTasks.entries.length < 10) {
          longTasks.entries.push({
            startTime: Math.round(entry.startTime),
            duration: Math.round(entry.duration),
          });
        }
      }
      observer.disconnect();
    }
  } catch {
    // Long tasks are optional; the rest of the report still stands.
  }
  return {
    navigation: navigation
      ? {
          startTime: Math.round(navigation.startTime),
          duration: Math.round(navigation.duration),
          type: navigation.type || null,
          redirectCount: navigation.redirectCount || 0,
          domContentLoaded: Math.round(navigation.domContentLoadedEventEnd),
          load: Math.round(navigation.loadEventEnd),
        }
      : null,
    paint: paint.map((entry) => ({
      name: entry.name,
      startTime: Math.round(entry.startTime),
    })),
    longTasks,
  };
};

/**
 * Builds the report. Never throws: a failing optional section becomes a
 * warning, and the rest of the report is still returned.
 *
 * @param {{ includeContext?: boolean, redact?: boolean, includePerformance?: boolean }} [options]
 * @returns {object}
 */
export const getDiagnostics = (options = {}) => {
  const { includeContext = false, redact = true, includePerformance = true } =
    options || {};
  const generatedAt = now();
  if (!isBrowser()) {
    return {
      schema: DIAGNOSTICS_SCHEMA,
      ok: false,
      generatedAt,
      reason: "not-in-browser",
    };
  }

  const warnings = [];
  const section = (name, build) => {
    try {
      return build();
    } catch (error) {
      warnings.push(`${name}: ${error && error.message ? error.message : String(error)}`);
      return null;
    }
  };

  const errors = section("errors", () => getErrors()) || [];
  const recent = errors
    .slice(-5)
    .reverse()
    .map((entry) => errorSummary(entry, { includeContext, redact }));
  const first = errors[0] ? errorSummary(errors[0], { includeContext, redact }) : null;
  const last = errors[errors.length - 1]
    ? errorSummary(errors[errors.length - 1], { includeContext, redact })
    : null;

  const report = {
    schema: DIAGNOSTICS_SCHEMA,
    ok: true,
    generatedAt,
    framework: { name: "flet-box", version: FLETBOX_VERSION },
    runtime: section("runtime", runtime) || { platform: "unknown" },
    capabilities: section("capabilities", capabilities) || {},
    performance: includePerformance
      ? section("performance", performanceSection)
      : null,
    errors: {
      count: errors.length,
      first,
      last,
      recent,
      health: errors.length ? "errors" : "ok",
    },
    health: errors.length ? "errors" : warnings.length ? "degraded" : "ok",
    warnings,
  };
  return report;
};

/**
 * Pretty-printed JSON for a report. Never throws: an unserializable value
 * becomes a clear report object.
 *
 * @param {object} [options]
 * @param {number} [space=2]
 * @returns {string}
 */
export const diagnosticsJson = (options = {}, space = 2) => {
  try {
    return JSON.stringify(getDiagnostics(options), null, space);
  } catch (error) {
    return JSON.stringify(
      {
        schema: DIAGNOSTICS_SCHEMA,
        ok: false,
        reason: "unserializable",
        error: error && error.message ? error.message : String(error),
      },
      null,
      space,
    );
  }
};

/**
 * Downloads the report as a JSON file. Returns the transport result instead
 * of throwing, so a blocked download is a value the caller can show.
 *
 * @param {object} [options]
 * @param {string} [filename]
 * @returns {{ok: boolean, method?: string, filename?: string, bytes?: number, error?: string}}
 */
export const downloadDiagnostics = (options = {}, filename) => {
  if (!isBrowser()) return { ok: false, reason: "not-in-browser" };
  try {
    const json = diagnosticsJson(options);
    const name =
      filename ||
      `fletbox-diagnostics-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.rel = "noopener";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    return { ok: true, method: "download", filename: name, bytes: json.length };
  } catch (error) {
    return { ok: false, error: error && error.message ? error.message : String(error) };
  }
};

/**
 * Copies the report to the clipboard. The clipboard API is asynchronous, so
 * this is async and resolves with a transport result. Falls back to the
 * deprecated execCommand copy when the async API is unavailable.
 *
 * @param {object} [options]
 * @returns {Promise<{ok: boolean, method?: string, bytes?: number, error?: string}>}
 */
export const copyDiagnostics = async (options = {}) => {
  if (!isBrowser()) return { ok: false, reason: "not-in-browser" };
  try {
    const json = diagnosticsJson(options);
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(json);
      return { ok: true, method: "clipboard", bytes: json.length };
    }
    const area = document.createElement("textarea");
    area.value = json;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand?.("copy") === true;
    area.remove();
    return copied
      ? { ok: true, method: "execCommand", bytes: json.length }
      : { ok: false, error: "copy unavailable" };
  } catch (error) {
    return { ok: false, error: error && error.message ? error.message : String(error) };
  }
};