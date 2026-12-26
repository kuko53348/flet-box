/**
 * @file notifications.js
 * @description Notifications with actions and payloads: Capacitor LocalNotifications
 *   when the app runs natively, the browser Notification when there is only a title
 *   and body, and an in-app banner with the action buttons when the page cannot show
 *   actions itself.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { border } from "./border.js";
import { callPlugin } from "./native.js";

/** App-wide subscribers to notification actions. */
const actionListeners = new Set();
/** One record per notification id: keeps payload and handlers for the event that comes later. */
const records = new Map();
const usedIds = new Set();
let autoId = 0;
/** The plugin instance the native listener was attached to. */
let nativeBridge = null;

const reportHandlerError = (label, error) => {
  console.error(`[flet-box] ${label} failed:`, error);
};

const normalizeActions = (actions) => {
  if (!Array.isArray(actions)) return [];
  return actions
    .map((action, index) => {
      if (action === null || action === undefined) return null;
      if (typeof action === "string") return { id: action, title: action };
      const id = action.id !== undefined && action.id !== null ? String(action.id) : String(index);
      const title = action.title !== undefined && action.title !== null ? String(action.title) : id;
      return action.destructive ? { id, title, destructive: true } : { id, title };
    })
    .filter(Boolean);
};

const hashString = (text) => {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash % 2147483647) || 1;
};

const resolveId = (id, tag) => {
  let resolved = null;
  if (typeof id === "number" && Number.isFinite(id)) resolved = Math.trunc(id);
  else if (typeof id === "string" && id.trim() !== "") {
    resolved = /^\d+$/.test(id.trim()) ? Number(id.trim()) : hashString(id.trim());
  }
  if (resolved === null && tag !== undefined && tag !== null && String(tag) !== "") {
    resolved = hashString(String(tag));
  }
  if (resolved === null) {
    do {
      autoId += 1;
    } while (usedIds.has(autoId));
    resolved = autoId;
  }
  usedIds.add(resolved);
  return resolved;
};

/**
 * Subscribes to every notification action or tap, from the native bridge or the
 * in-app fallback. Returns the unsubscribe function.
 *
 * @param {(event: {actionId: string, id: number, title: string|null, body: string|null, payload: any, source: "native"|"web"|"web-fallback", raw: any}) => void} callback
 * @returns {() => void}
 */
export const onNotificationAction = (callback) => {
  if (typeof callback !== "function") return () => {};
  actionListeners.add(callback);
  return () => actionListeners.delete(callback);
};

/** Delivers one normalized event to the notification's own handler and the global subscribers. */
const deliver = (event) => {
  const record = event.id !== null && event.id !== undefined ? records.get(event.id) : null;
  if (record && typeof record.onAction === "function") {
    try {
      record.onAction(event);
    } catch (error) {
      reportHandlerError("notification onAction", error);
    }
  }
  for (const listener of [...actionListeners]) {
    try {
      listener(event);
    } catch (error) {
      reportHandlerError("notification listener", error);
    }
  }
};

/** Attaches the single native action listener to the LocalNotifications plugin. */
const ensureNativeBridge = (plugin) => {
  if (nativeBridge === plugin) return;
  if (!plugin || typeof plugin.addListener !== "function") return;
  nativeBridge = plugin;
  try {
    const handle = plugin.addListener("localNotificationActionPerformed", (event) => {
      const notification = (event && event.notification) || {};
      const id = notification.id ?? (event && event.id) ?? null;
      const extra = notification.extra || (event && event.extra) || {};
      const record = id !== null && id !== undefined ? records.get(id) : null;
      const payload =
        extra.payload !== undefined ? extra.payload : record ? record.payload : null;
      deliver({
        actionId:
          event && event.actionId !== undefined && event.actionId !== null
            ? String(event.actionId)
            : "tap",
        id,
        title: notification.title ?? (record ? record.title : null),
        body: notification.body ?? (record ? record.body : null),
        payload,
        source: "native",
        raw: event,
      });
    });
    if (handle && typeof handle.catch === "function") handle.catch(() => {});
  } catch (error) {
    nativeBridge = null;
  }
};

const nativePermission = async (plugin) => {
  const hasPermissionApi =
    typeof plugin.checkPermissions === "function" ||
    typeof plugin.requestPermissions === "function";
  if (!hasPermissionApi) return true;
  let display = null;
  if (typeof plugin.checkPermissions === "function") {
    const checked = await callPlugin(plugin, "checkPermissions");
    if (checked.ok && checked.value && checked.value.display) display = checked.value.display;
  }
  if (display !== "granted" && typeof plugin.requestPermissions === "function") {
    const asked = await callPlugin(plugin, "requestPermissions");
    if (asked.ok && asked.value && asked.value.display) display = asked.value.display;
  }
  return display === "granted";
};

const showNative = async (plugin, record, options) => {
  ensureNativeBridge(plugin);
  if (!(await nativePermission(plugin))) return false;

  let channelId;
  const channel = options.channel;
  if (typeof channel === "string" && channel) {
    channelId = channel;
  } else if (channel && typeof channel === "object" && channel.id) {
    channelId = String(channel.id);
    if (typeof plugin.createChannel === "function") {
      await callPlugin(plugin, "createChannel", {
        id: channelId,
        name: channel.name ? String(channel.name) : channelId,
        description: channel.description !== undefined ? String(channel.description) : "",
        importance: channel.importance !== undefined ? Number(channel.importance) : 4,
        visibility: channel.visibility !== undefined ? Number(channel.visibility) : 1,
        sound: channel.sound,
        vibration: channel.vibration,
      });
    }
  }

  let actionTypeId;
  if (record.actions.length) {
    actionTypeId = `fletbox_notification_${record.id}`;
    if (typeof plugin.registerActionTypes === "function") {
      await callPlugin(plugin, "registerActionTypes", {
        types: [
          {
            id: actionTypeId,
            actions: record.actions.map((action) => ({
              id: action.id,
              title: action.title,
              ...(action.destructive ? { destructive: true } : null),
            })),
          },
        ],
      });
    }
  }

  const notification = {
    id: record.id,
    title: record.title,
    body: record.body,
    extra: { payload: record.payload, actions: record.actions },
  };
  if (channelId) notification.channelId = channelId;
  if (actionTypeId) notification.actionTypeId = actionTypeId;
  if (options.silent === true) notification.silent = true;

  const answer = await callPlugin(plugin, "schedule", { notifications: [notification] });
  return answer.ok;
};

// ---------------------------------------------------------------------------
// Browser Notification (title + body, optional actions through the in-app fallback)
// ---------------------------------------------------------------------------

const BROWSER_OPTION_KEYS = [
  "body", "icon", "badge", "tag", "silent", "requireInteraction",
  "data", "dir", "lang", "renotify", "vibrate", "timestamp",
];

const showBrowser = async (title, options, record) => {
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
    const nativeOptions = {};
    for (const key of BROWSER_OPTION_KEYS) {
      if (options[key] !== undefined) nativeOptions[key] = options[key];
    }
    if (nativeOptions.data === undefined && record.payload !== null) {
      nativeOptions.data = { id: record.id, payload: record.payload };
    }
    const shown = new window.Notification(String(title), nativeOptions);
    if (shown && typeof shown.addEventListener === "function") {
      shown.addEventListener("click", () => {
        deliver({
          actionId: "tap",
          id: record.id,
          title: record.title,
          body: record.body,
          payload: record.payload,
          source: "web",
          raw: shown,
        });
      });
    }
    return true;
  } catch (error) {
    console.warn("[flet-box] notification failed:", error);
    return false;
  }
};

// ---------------------------------------------------------------------------
// In-app fallback: a stack of banners with the real action buttons
// ---------------------------------------------------------------------------

let fallbackHost = null;

const ensureFallbackHost = () => {
  if (typeof document === "undefined") return null;
  if (fallbackHost && fallbackHost.isConnected) return fallbackHost;
  fallbackHost = WidgetFactory({
    tag: "div",
    position: "fixed",
    right: toREM(16),
    bottom: toREM(16),
    zIndex: 10000,
    display: "flex",
    flexDirection: "column",
    gap: 8,
    maxWidth: "min(420px, calc(100vw - 32px))",
    pointerEvents: "none",
  });
  fallbackHost.setAttribute("data-fb-notification-host", "");
  document.body.appendChild(fallbackHost);
  return fallbackHost;
};

const showInApp = (record) => {
  const host = ensureFallbackHost();
  if (!host) return false;

  const banner = WidgetFactory({
    tag: "div",
    role: "alertdialog",
    "aria-label": record.title || "Notification",
    backgroundColor: colors.surface,
    color: colors.text,
    border: border(1, "solid", colors.gray100),
    borderRadius: 16,
    padding: 16,
    display: "flex",
    flexDirection: "column",
    gap: 8,
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.18)",
    pointerEvents: "auto",
    maxWidth: "100%",
  });
  banner.setAttribute("data-fb-notification-id", String(record.id));

  banner.appendChild(
    WidgetFactory({
      tag: "div",
      fontSize: 14,
      fontWeight: 700,
      color: colors.text,
      textContent: record.title,
    }),
  );
  if (record.body) {
    banner.appendChild(
      WidgetFactory({
        tag: "div",
        fontSize: 14,
        color: colors.textSecondary,
        textContent: record.body,
      }),
    );
  }

  const row = WidgetFactory({
    tag: "div",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: 8,
  });
  row.appendChild(
    WidgetFactory({
      tag: "button",
      backgroundColor: "transparent",
      border: "none",
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: 500,
      cursor: "pointer",
      padding: "4px 8px",
      borderRadius: 8,
      textContent: "Dismiss",
      "aria-label": "Dismiss notification",
      onclick: () => banner.remove(),
    }),
  );
  for (const action of record.actions) {
    row.appendChild(
      WidgetFactory({
        tag: "button",
        backgroundColor: colors.primary,
        color: colors.onPrimary,
        border: "none",
        fontSize: 14,
        fontWeight: 600,
        cursor: "pointer",
        padding: "8px 12px",
        borderRadius: 8,
        textContent: action.title,
        onclick: () => {
          banner.remove();
          deliver({
            actionId: action.id,
            id: record.id,
            title: record.title,
            body: record.body,
            payload: record.payload,
            source: "web-fallback",
            raw: null,
          });
        },
      }),
    );
  }
  banner.appendChild(row);
  host.appendChild(banner);
  return true;
};

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Shows a notification, with actions and a payload when the platform can carry
 * them.
 *
 * Inside Capacitor the LocalNotifications plugin schedules the notification
 * (creating the Android channel and registering the action type when asked).
 * On a plain page, a notification with actions is shown as an in-app banner
 * with the real buttons, because the browser Notification API cannot attach
 * them; a notification without actions still uses the browser Notification as
 * before. Every action or tap is delivered to options.onAction and to
 * onNotificationAction() subscribers as
 * { actionId, id, title, body, payload, source, raw }.
 *
 * @param {string} title
 * @param {Object} [options]
 * @param {number|string} [options.id] - Notification id (numeric; a non-numeric string or tag is hashed). Defaults to the next auto id.
 * @param {string} [options.body]
 * @param {string} [options.icon]
 * @param {string} [options.tag]
 * @param {boolean} [options.silent]
 * @param {any} [options.payload] - Echoed back in the action event (Flet's payload).
 * @param {Array<{id: string|number, title: string, destructive?: boolean}|string>} [options.actions] - Buttons shown on the notification.
 * @param {string|{id: string, name?: string, description?: string, importance?: number, visibility?: number, sound?: string, vibration?: boolean}} [options.channel] - Android channel id, or its full description to create it.
 * @param {(event: Object) => void} [options.onAction] - Called for this notification's actions and taps.
 * @returns {Promise<boolean>} true when the notification was scheduled/shown.
 */
export const notify = async (title, options = {}) => {
  const record = {
    id: resolveId(options.id, options.tag),
    title: String(title ?? ""),
    body: options.body !== undefined && options.body !== null ? String(options.body) : "",
    payload:
      options.payload !== undefined ? options.payload : options.data !== undefined ? options.data : null,
    actions: normalizeActions(options.actions),
    onAction: options.onAction,
  };
  records.set(record.id, record);

  const plugin =
    typeof globalThis !== "undefined"
      ? globalThis.Capacitor?.Plugins?.LocalNotifications ?? null
      : null;
  if (plugin && typeof plugin.schedule === "function") {
    return showNative(plugin, record, options);
  }
  if (record.actions.length > 0) {
    return showInApp(record);
  }
  return showBrowser(title, options, record);
};

export default notify;
