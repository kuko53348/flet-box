/**
 * @file errorJournal.js
 * @description Every failure the framework reports, kept in one list an app can
 * read, copy and send. The error boundary owns detection; this module owns
 * memory: it is the difference between an error that scrolls past the console
 * and one a reader can hand to a person (or to an AI) with its context.
 */

const MAX_ENTRIES = 50;
const entries = [];
const listeners = new Set();

/**
 * Keeps one failure. Called by the error boundary, so every path that already
 * reports an error (factory, update, runApp, global, rejection) lands here too.
 *
 * @param {*} error - The thrown value or Error.
 * @param {object} [context] - Where it happened (phase, widgetName, event, source).
 * @returns {object} The stored entry.
 */
export const recordError = (error, context = {}) => {
  const message =
    error && typeof error.message === "string" && error.message
      ? error.message
      : String(error);
  const entry = {
    id: entries.length ? entries[entries.length - 1].id + 1 : 1,
    when: new Date().toISOString(),
    message,
    stack:
      error && error.stack
        ? String(error.stack).split("\n").slice(0, 10).join("\n")
        : "",
    phase: context.phase || "unknown",
    widgetName: context.widgetName || null,
    event: context.event || null,
    source: context.source || null,
    url: typeof location !== "undefined" ? location.href : "",
    userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
  };
  entries.push(entry);
  if (entries.length > MAX_ENTRIES) entries.splice(0, entries.length - MAX_ENTRIES);
  listeners.forEach((listener) => {
    try {
      listener(entry, getErrors());
    } catch (e) {
      // Un suscriptor roto no puede romper el muro que lo avisó.
    }
  });
  return entry;
};

/**
 * A copy of the journal, oldest first. Copying means a caller cannot mutate the
 * framework's memory by editing what it read.
 *
 * @returns {object[]}
 */
export const getErrors = () => entries.map((entry) => ({ ...entry }));

/** Empties the journal (after an app sent its report, for instance). */
export const clearErrors = () => {
  entries.length = 0;
};

/**
 * Subscribes to new failures.
 *
 * @param {function(object, object[]): void} listener - Receives the new entry and the journal.
 * @returns {() => void} Unsubscribe; call it from the widget's `onUnmount`.
 */
export const subscribeErrors = (listener) => {
  if (typeof listener !== "function") return () => {};
  listeners.add(listener);
  return () => listeners.delete (listener);
};

/**
 * The environment line a person reads: the engine and the device, from the
 * user agent. The raw agent is printed too, because a version this table does
 * not know must not become "unknown".
 *
 * @param {string} ua
 * @returns {string}
 */
const describeBrowser = (ua) => {
  if (!ua) return "n/a";
  const match = ua.match(/(Edg|OPR|Chrome|CriOS|Firefox|FxiOS|Version)\/([\d.]+)/);
  const names = {
    Edg: "Edge",
    OPR: "Opera",
    Chrome: "Chrome",
    CriOS: "Chrome iOS",
    Firefox: "Firefox",
    FxiOS: "Firefox iOS",
    Version: "Safari",
  };
  const browser = match ? `${names[match[1]] || match[1]} ${match[2].split(".")[0]}` : "unknown browser";
  const platform = /Android/.test(ua)
    ? "Android"
    : /iPhone|iPad|iPod/.test(ua)
      ? "iOS"
      : /Mac OS X/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /Linux/.test(ua)
            ? "Linux"
            : "unknown OS";
  return `${browser} on ${platform}`;
};

/**
 * The journal as a Markdown report: the shape a person reads and an AI can be
 * asked to diagnose. It carries the environment once and each error with its
 * phase and widget, so a pasted report is enough context on its own.
 *
 * @param {{ note?: string, app?: string, version?: string }} [extra] - A closing note, the app's name and version.
 * @returns {string}
 */
export const formatErrorReport = (extra = {}) => {
  const first = entries[0];
  const viewport =
    typeof window !== "undefined"
      ? `${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio || 1}x`
      : "n/a";
  const themeName = (() => {
    try {
      return (
        (typeof window !== "undefined" && window.localStorage.getItem("fletbox-theme")) ||
        (typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light")
      );
    } catch {
      return "n/a";
    }
  })();
  const contrastName = (() => {
    try {
      return (
        (typeof window !== "undefined" && window.localStorage.getItem("fletbox-contrast")) ||
        "standard"
      );
    } catch {
      return "n/a";
    }
  })();
  const lines = [
    "# FletBox error report",
    "",
    `App: ${extra.app || "FletBox app"}${extra.version ? ` ${extra.version}` : ""}`,
    `Generated: ${new Date().toISOString()}`,
    `Route: ${typeof location !== "undefined" ? `${location.pathname}${location.search}${location.hash}` : "n/a"}`,
    `URL: ${first?.url || (typeof location !== "undefined" ? location.href : "n/a")}`,
    `Browser: ${describeBrowser(first?.userAgent || (typeof navigator !== "undefined" ? navigator.userAgent : ""))}`,
    `User agent: ${first?.userAgent || (typeof navigator !== "undefined" ? navigator.userAgent : "n/a")}`,
    `Viewport: ${viewport}`,
    `Theme: ${themeName} (contrast: ${contrastName})`,
    `Language: ${typeof navigator !== "undefined" ? navigator.language : "n/a"}`,
    `Errors: ${entries.length}`,
    "",
  ];
  entries.forEach((entry, index) => {
    lines.push(`## ${index + 1}. ${entry.message}`);
    lines.push("");
    lines.push(`- When: ${entry.when}`);
    lines.push(`- Phase: ${entry.phase}${entry.widgetName ? ` · ${entry.widgetName}` : ""}${entry.event ? ` · ${entry.event}` : ""}`);
    if (entry.source) lines.push(`- Source: ${entry.source}`);
    if (entry.stack) {
      lines.push("");
      lines.push("```");
      lines.push(entry.stack);
      lines.push("```");
    }
    lines.push("");
  });
  lines.push("---");
  lines.push(
    extra.note ||
      "Please diagnose these FletBox errors: the cause, the file involved and a suggested fix.",
  );
  return lines.join("\n");
};

export default {
  recordError,
  getErrors,
  clearErrors,
  subscribeErrors,
  formatErrorReport,
};
