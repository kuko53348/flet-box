/**
 * @file errorJournal.js
 * @description Every failure the framework reports, kept in one list an app can
 * read, copy and send. The error boundary owns detection; this module owns
 * memory: it is the difference between an error that scrolls past the console
 * and one a reader can hand to a person (or to an AI) with its context.
 */

const MAX_ENTRIES = 50;
const MAX_BREADCRUMBS = 20;
const STORAGE_KEY = "fletbox-error-journal";
const listeners = new Set();
let lastFailure = null;

const readPersisted = () => {
  try {
    if (typeof sessionStorage === "undefined") return [];
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && typeof entry === "object" && typeof entry.message === "string")
      .slice(-MAX_ENTRIES);
  } catch {
    return [];
  }
};

const persist = () => {
  try {
    if (typeof sessionStorage === "undefined") return;
    if (!entries.length) sessionStorage.removeItem(STORAGE_KEY);
    else sessionStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Private mode or a full storage: the in-memory journal keeps working.
  }
};

const entries = readPersisted();
const breadcrumbs = [];

/**
 * Records a short interaction/event trail entry so a later global failure can
 * say what the person was doing. Only the last 20 are kept: a breadcrumb is
 * context, not a second log.
 *
 * @param {string} action - e.g. "event", "navigate".
 * @param {Object} [context={}] - widgetName, event, detail.
 * @returns {Object} The stored breadcrumb.
 */
export const recordBreadcrumb = (action, context = {}) => {
  const crumb = {
    at: new Date().toISOString(),
    action: String(action || context.action || "event"),
    widgetName: context.widgetName || null,
    event: context.event || null,
    detail: context.detail ? String(context.detail) : null,
  };
  breadcrumbs.push(crumb);
  if (breadcrumbs.length > MAX_BREADCRUMBS) {
    breadcrumbs.splice(0, breadcrumbs.length - MAX_BREADCRUMBS);
  }
  return crumb;
};

/** A copy of the breadcrumb trail, oldest first. */
export const getBreadcrumbs = () => breadcrumbs.map((crumb) => ({ ...crumb }));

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
    breadcrumbs: getBreadcrumbs(),
    url: typeof location !== "undefined" ? location.href : "",
    userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
  };
  entries.push(entry);
  if (entries.length > MAX_ENTRIES) entries.splice(0, entries.length - MAX_ENTRIES);
  persist();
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
 * Reports a failure with the context that makes it actionable.
 *
 * The console line names the widget, the phase and the message; the original
 * error is passed along so the stack stays clickable. The failure is also
 * remembered, because a screen that shows a placeholder must be able to say
 * *why* without the developer hunting through the console.
 *
 * @param {Error|unknown} error - What was thrown.
 * @param {Object} [context={}] - Where it happened.
 * @param {string} [context.widgetName] - The widget that owns the failure.
 * @param {string} [context.phase] - `render`, `update`, `handler`, `app`…
 * @param {string} [context.event] - The event name, when a handler threw.
 * @param {string} [context.source] - `file:line`, when the browser reported it.
 * @returns {Object} The recorded failure.
 */
export function reportFailure(error, context = {}) {
  const message =
    error && typeof error.message === "string" && error.message
      ? error.message
      : String(error);

  lastFailure = {
    error,
    message,
    widgetName: context.widgetName || null,
    phase: context.phase || "unknown",
    event: context.event || null,
    source: context.source || null,
    when: new Date().toISOString(),
  };

  // The journal is what a UI can read: the console message scrolls away, and
  // an error report needs the context this funnel already has.
  recordError(error, context);

  const whose = lastFailure.widgetName ? lastFailure.widgetName : "the app";
  const where = lastFailure.event
    ? `${whose} failed in its ${lastFailure.event} handler`
    : `${whose} failed during ${lastFailure.phase}`;

  console.error(`[FletBox] ${where}: ${message}`, error);
  return lastFailure;
}

/**
 * The last failure the boundary saw, or `null`.
 *
 * @returns {Object|null} The recorded failure.
 */
export function getLastFailure() {
  return lastFailure;
}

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
  persist();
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
    if (Array.isArray(entry.breadcrumbs) && entry.breadcrumbs.length) {
      lines.push("- Breadcrumbs:");
      entry.breadcrumbs.slice(-10).forEach((crumb) => {
        const who = crumb.widgetName ? ` · ${crumb.widgetName}` : "";
        const what = crumb.event ? ` · ${crumb.event}` : "";
        const detail = crumb.detail ? ` · ${crumb.detail}` : "";
        lines.push(`  - ${crumb.at || ""} · ${crumb.action || "event"}${who}${what}${detail}`);
      });
    }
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
  recordBreadcrumb,
  getBreadcrumbs,
};
