// core/inspector.js
// @file inspector.js
// @description
// Dev-only runtime inspector for the mounted widget tree.
//
// Opt in explicitly (`createInspector({ enabled: true })`) so a production
// build never mounts a panel or collects a tree. The inspector walks the real
// DOM, reads the props the factory stored on each node, and exposes a search,
// a details pane, a render counter and the error journal. It is a panel, not a
// second renderer: the app keeps its own lifecycle and the panel only reads.
//
// @module core/inspector

import { getErrors, clearErrors } from "../services/errorJournal.js";
import { onAfterRender } from "./runApp.js";
import { trapFocus } from "../utils/focusScope.js";

/** Schema of the inspector snapshot; bump only on incompatible changes. */
export const INSPECTOR_SCHEMA = "fletbox.inspector/1";

const isBrowser = () =>
  typeof window !== "undefined" && typeof document !== "undefined";

const MAX_STRING = 800;
const MAX_DEPTH = 4;
const MAX_ARRAY = 50;
const MAX_KEYS = 80;
const MAX_TREE = 2000;

const isElement = (value) =>
  typeof Element !== "undefined" && value instanceof Element;

/**
 * Clips a value for an inspector panel: no functions, no DOM nodes, no circular
 * structures, no 800-character strings. The panel is a debugging view, so it
 * shows the shape and the readable part of a value rather than a crash.
 *
 * @param {*} value
 * @param {number} [depth=0]
 * @returns {*}
 */
const clip = (value, depth = 0) => {
  if (value === null) return null;
  const type = typeof value;
  if (type === "string") {
    return value.length > MAX_STRING
      ? `${value.slice(0, MAX_STRING)}…`
      : value;
  }
  if (type === "number" || type === "boolean") return value;
  if (type === "undefined") return undefined;
  if (type === "function") return `[function ${value.name || "anonymous"}]`;
  if (type === "symbol") return String(value);
  if (Array.isArray(value)) {
    return value.slice(0, MAX_ARRAY).map((item) => clip(item, depth + 1));
  }
  if (isElement(value) || (typeof Node !== "undefined" && value instanceof Node)) {
    return `{node:${value.nodeName?.toLowerCase() || "node"}}`;
  }
  if (type === "object") {
    if (depth >= MAX_DEPTH) return "[…]";
    const entries = Object.entries(value);
    if (entries.length === 0) return {};
    const known = entries.slice(0, MAX_KEYS).map(([key, item]) => [
      key,
      clip(item, depth + 1),
    ]);
    const extra = entries.length - MAX_KEYS;
    return extra > 0
      ? { ...Object.fromEntries(known), "+more": extra }
      : Object.fromEntries(known);
  }
  return String(value);
};

const textOf = (element) => {
  const text = (element.textContent || "").replace(/\s+/g, " ").trim();
  return text.length > 240 ? `${text.slice(0, 240)}…` : text;
};

const sizeOf = (element) => {
  const rect = element.getBoundingClientRect();
  return { width: Math.round(rect.width), height: Math.round(rect.height) };
};

const visibleOf = (element) => {
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  if (element.getClientRects().length === 0) return false;
  const style = window.getComputedStyle(element);
  return style.display !== "none" && style.visibility !== "hidden";
};

const emptySnapshot = (enabled) => ({
  schema: INSPECTOR_SCHEMA,
  enabled,
  generatedAt: new Date().toISOString(),
  root: null,
  counts: { nodes: 0, visible: 0, byName: {} },
  tree: [],
  truncated: false,
});

/**
 * Creates a dev-only inspector. With `enabled: false` (the default) every
 * mutator returns a disabled result and the snapshot is empty; no DOM is
 * touched. With `enabled: true` and a root, `open()` mounts a shadow-DOM panel
 * that can be searched, inspected and closed.
 *
 * @param {{ root?: HTMLElement, enabled?: boolean }} [options]
 * @returns {object} The inspector API.
 */
export const createInspector = (options = {}) => {
  const enabled = options?.enabled === true;
  const root =
    options?.root || (isBrowser() ? document.getElementById("root") : null);
  const ids = new WeakMap();
  let counter = 1;
  let host = null;
  let shadow = null;
  let treeEl = null;
  let detailsEl = null;
  let searchEl = null;
  let countEl = null;
  let isOpen = false;
  let selectedId = null;
  let lastQuery = "";
  let lastSnapshot = emptySnapshot(true);
  let history = [];
  let lastRenderAt = null;
  let offRender = null;
  let releaseFocus = () => {};

  const idOf = (element) => {
    let id = ids.get(element);
    if (!id) {
      id = `w${counter++}`;
      ids.set(element, id);
    }
    return id;
  };

  const buildNode = (element, depth, parentId, path) => {
    const id = idOf(element);
    const name = element._widgetName || element.tagName.toLowerCase();
    const node = {
      id,
      name,
      tag: element.tagName.toLowerCase(),
      depth,
      parentId,
      path: [...path, name],
      size: sizeOf(element),
      visible: visibleOf(element),
      text: textOf(element),
      props: clip(element._originalProps || {}),
    };
    node.children = Array.from(element.children || [])
      .filter((child) => child.nodeType === 1)
      .map((child) => buildNode(child, depth + 1, id, [...path, name]));
    return node;
  };

  const buildTree = () => {
    if (!isBrowser() || !root || !root.isConnected) return emptySnapshot(true);
    const rootNode = buildNode(root, 0, null, []);
    const tree = [rootNode];
    const stack = [rootNode];
    let truncated = false;
    while (stack.length && tree.length < MAX_TREE) {
      const node = stack.pop();
      for (const child of node.children || []) {
        if (tree.length >= MAX_TREE) {
          truncated = true;
          break;
        }
        tree.push(child);
        stack.push(child);
      }
      if (truncated) break;
    }
    if (truncated) for (const node of tree) node.children = [];
    const byName = {};
    let visible = 0;
    for (const node of tree) {
      byName[node.name] = (byName[node.name] || 0) + 1;
      if (node.visible) visible += 1;
    }
    return {
      schema: INSPECTOR_SCHEMA,
      enabled: true,
      generatedAt: new Date().toISOString(),
      root: {
        id: rootNode.id,
        name: rootNode.name,
        tag: rootNode.tag,
        size: rootNode.size,
      },
      counts: { nodes: tree.length, visible, byName },
      tree,
      truncated,
    };
  };

  const findNode = (target) => {
    if (!isBrowser() || !root || !root.isConnected) return null;
    let element = null;
    if (target instanceof Element) element = target;
    else if (typeof target === "string") {
      if (target.startsWith("#")) {
        try {
          element = document.querySelector(target);
        } catch {
          element = null;
        }
      }
    }
    if (!element) {
      // Internal ids are w1, w2, …; resolve them from the current tree.
      const snapshot = buildTree();
      const node = snapshot.tree.find((item) => item.id === target);
      return node || null;
    }
    const snapshot = buildTree();
    return (
      snapshot.tree.find((item) => ids.get(element) === item.id) || null
    );
  };

  const snapshot = (snapOptions = {}) => {
    if (!enabled) return emptySnapshot(false);
    const { includeProps = true, includeText = true, maxNodes = MAX_TREE } =
      snapOptions || {};
    if (!root || !root.isConnected) return emptySnapshot(true);
    const snapshotTree = buildTree();
    if (!includeProps) for (const node of snapshotTree.tree) node.props = {};
    if (!includeText) for (const node of snapshotTree.tree) node.text = "";
    if (maxNodes && snapshotTree.tree.length > maxNodes) {
      snapshotTree.tree.length = maxNodes;
      snapshotTree.truncated = true;
    }
    lastSnapshot = snapshotTree;
    return snapshotTree;
  };

  const inspect = (target) => {
    if (!enabled) return { ok: false, reason: "disabled" };
    const node = findNode(target);
    return node ? { ok: true, ...node } : { ok: false, error: "not-found", target: String(target) };
  };

  const search = (query) => {
    if (!enabled) return [];
    const needle = String(query || "").trim().toLowerCase();
    const tree = snapshot().tree;
    if (!needle) return tree;
    return tree.filter((node) => {
      if (node.name.toLowerCase().includes(needle)) return true;
      if (node.text.toLowerCase().includes(needle)) return true;
      return JSON.stringify(node.props).toLowerCase().includes(needle);
    });
  };

  const styles = `
    :host { all: initial; }
    .fb-panel {
      font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      color: #e2e8f0; background: #0f172a; border: 1px solid #334155;
      border-radius: 10px; box-shadow: 0 12px 40px rgba(2, 6, 23, .5);
      width: min(420px, calc(100vw - 32px)); height: min(640px, calc(100vh - 32px));
      display: flex; flex-direction: column; overflow: hidden;
    }
    header { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-bottom: 1px solid #1e293b; }
    header strong { flex: 0 0 auto; }
    .fb-status { font-size: 10px; text-transform: uppercase; letter-spacing: .08em; color: #7dd3fc; background: #0b2a3a; padding: 2px 6px; border-radius: 999px; }
    button { font: inherit; color: inherit; background: #1e293b; border: 1px solid #334155; border-radius: 6px; padding: 4px 8px; cursor: pointer; }
    button:hover { background: #273449; }
    input { width: 100%; box-sizing: border-box; padding: 8px 10px; border: 0; border-bottom: 1px solid #1e293b; background: #0b1220; color: inherit; font: inherit; }
    .fb-body { flex: 1; display: flex; min-height: 0; }
    .fb-tree { flex: 0 0 55%; overflow: auto; padding: 6px; border-right: 1px solid #1e293b; }
    .fb-node { display: block; width: 100%; text-align: left; border: 0; background: transparent; color: inherit; padding: 3px 6px; border-radius: 4px; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .fb-node[aria-selected="true"] { background: #1d4ed8; }
    .fb-node[hidden] { display: none; }
    .fb-details { flex: 1; margin: 0; padding: 10px; overflow: auto; font-size: 11px; color: #cbd5e1; white-space: pre-wrap; word-break: break-word; }
    footer { display: flex; gap: 6px; padding: 8px 10px; border-top: 1px solid #1e293b; }
    .fb-count { margin-left: auto; color: #94a3b8; font-size: 11px; align-self: center; }
  `;

  const refresh = () => {
    if (!shadow || !treeEl || !detailsEl || !countEl || !isOpen) return;
    const snapshotTree = snapshot();
    lastSnapshot = snapshotTree;
    countEl.textContent = `${snapshotTree.counts.nodes} widgets · ${snapshotTree.counts.visible} visible`;
    const scroll = treeEl.scrollTop;
    treeEl.replaceChildren();
    for (const node of snapshotTree.tree) {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "fb-node";
      row.setAttribute("data-fb-node", "");
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", String(node.id === selectedId));
      row.dataset.fbId = node.id;
      row.textContent = `${"  ".repeat(Math.min(node.depth, 12))}${node.name}${
        node.text ? ` — ${node.text.slice(0, 48)}` : ""
      }`;
      row.style.paddingLeft = `${6 + Math.min(node.depth, 12) * 10}px`;
      row.addEventListener("click", () => {
        selectedId = node.id;
        for (const item of treeEl.querySelectorAll("[data-fb-node]")) {
          item.setAttribute("aria-selected", String(item.dataset.fbId === node.id));
        }
        detailsEl.textContent = JSON.stringify(node, null, 2).slice(0, 12000);
      });
      treeEl.appendChild(row);
    }
    applyFilter(lastQuery);
    treeEl.scrollTop = scroll;
    const selected = snapshotTree.tree.find((node) => node.id === selectedId);
    if (selected) detailsEl.textContent = JSON.stringify(selected, null, 2).slice(0, 12000);
  };

  const applyFilter = (query) => {
    if (!shadow || !treeEl) return;
    const needle = String(query || "").trim().toLowerCase();
    for (const row of treeEl.querySelectorAll("[data-fb-node]")) {
      const node = lastSnapshot.tree.find((item) => item.id === row.dataset.fbId);
      if (!node) {
        row.hidden = true;
        continue;
      }
      const match =
        !needle ||
        node.name.toLowerCase().includes(needle) ||
        node.text.toLowerCase().includes(needle) ||
        JSON.stringify(node.props).toLowerCase().includes(needle);
      row.hidden = !match;
    }
  };

  const startTracking = () => {
    if (offRender) return;
    offRender = onAfterRender(() => {
      lastRenderAt = Date.now();
      history.push(lastRenderAt);
      if (history.length > 50) history.shift();
      if (isOpen) refresh();
    });
  };

  const stopTracking = () => {
    if (offRender) {
      offRender();
      offRender = null;
    }
  };

  const mount = () => {
    if (!enabled) return { ok: false, reason: "disabled" };
    if (!isBrowser() || !root || !root.isConnected) return { ok: false, reason: "no-root" };
    if (host) return { ok: true, panel: host };
    host = document.createElement("div");
    host.setAttribute("data-fb-inspector", "");
    host.style.cssText =
      "all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483647;";
    shadow = host.attachShadow({ mode: "open" });
    // Built with DOM nodes, not innerHTML: the security contract allows exactly
    // one HTML sink in src/ (the Trusted Types helper), and a static panel
    // template must not become a second one.
    const styleEl = document.createElement("style");
    styleEl.textContent = styles;
    shadow.appendChild(styleEl);

    const panelEl = document.createElement("div");
    panelEl.className = "fb-panel";
    panelEl.setAttribute("role", "dialog");
    panelEl.setAttribute("aria-modal", "true");
    panelEl.setAttribute("aria-label", "FletBox inspector");
    panelEl.setAttribute("data-fb-inspector-panel", "");

    const header = document.createElement("header");
    const title = document.createElement("strong");
    title.textContent = "FletBox Inspector";
    const statusEl = document.createElement("span");
    statusEl.className = "fb-status";
    statusEl.setAttribute("data-fb-status", "dev");
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.setAttribute("data-fb-close", "");
    closeBtn.setAttribute("aria-label", "Close inspector");
    closeBtn.textContent = "×";
    header.append(title, statusEl, closeBtn);

    const searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.setAttribute("data-fb-search", "");
    searchInput.placeholder = "Search widgets…";
    searchInput.setAttribute("aria-label", "Search widgets");

    const body = document.createElement("div");
    body.className = "fb-body";
    const treeEl2 = document.createElement("div");
    treeEl2.className = "fb-tree";
    treeEl2.setAttribute("data-fb-tree", "");
    treeEl2.setAttribute("role", "listbox");
    treeEl2.setAttribute("aria-label", "Widgets");
    const detailsEl2 = document.createElement("pre");
    detailsEl2.className = "fb-details";
    detailsEl2.setAttribute("data-fb-details", "");
    detailsEl2.textContent = "Select a widget";
    body.append(treeEl2, detailsEl2);

    const footer = document.createElement("footer");
    const refreshBtn = document.createElement("button");
    refreshBtn.type = "button";
    refreshBtn.setAttribute("data-fb-refresh", "");
    refreshBtn.textContent = "Refresh";
    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.setAttribute("data-fb-copy", "");
    copyBtn.textContent = "Copy JSON";
    const countEl2 = document.createElement("span");
    countEl2.className = "fb-count";
    countEl2.setAttribute("data-fb-count", "");
    footer.append(refreshBtn, copyBtn, countEl2);

    panelEl.append(header, searchInput, body, footer);
    shadow.appendChild(panelEl);
    document.body.appendChild(host);
    treeEl = treeEl2;
    detailsEl = detailsEl2;
    searchEl = searchInput;
    countEl = countEl2;
    // One focus scope, shared with Modal/Drawer/CommandPalette: Tab is trapped
    // and focus returns to the opener on close. The panel is an element (not
    // the shadow root) because trapFocus focuses and reads tabIndex.
    releaseFocus = trapFocus(panelEl);
    searchEl.addEventListener("input", () => {
      lastQuery = searchEl.value;
      applyFilter(lastQuery);
    });
    closeBtn.addEventListener("click", () => close());
    refreshBtn.addEventListener("click", () => refresh());
    copyBtn.addEventListener("click", async () => {
      const result = await copyJson();
      statusEl.textContent = result.ok ? "copied" : "copy failed";
      if (!result.ok) console.error("[fletbox inspector] copy failed", result.error);
    });
    shadow.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    });
    isOpen = true;
    startTracking();
    refresh();
    return { ok: true, panel: host };
  };

  const open = () => {
    if (!enabled) return { ok: false, reason: "disabled" };
    if (!isBrowser() || !root || !root.isConnected) return { ok: false, reason: "no-root" };
    const mounted = mount();
    if (!mounted.ok) return mounted;
    isOpen = true;
    searchEl?.focus();
    return { ok: true, open: true, panel: host };
  };

  const close = () => {
    if (!enabled) return { ok: false, reason: "disabled" };
    isOpen = false;
    stopTracking();
    releaseFocus();
    releaseFocus = () => {};
    selectedId = null;
    lastQuery = "";
    if (host) {
      host.remove();
      host = null;
      shadow = null;
      treeEl = null;
      detailsEl = null;
      searchEl = null;
      countEl = null;
    }
    return { ok: true, open: false };
  };

  const toggle = () => (isOpen ? close() : open());

  const copyJson = async () => {
    if (!enabled) return { ok: false, reason: "disabled" };
    const json = JSON.stringify(snapshot(), null, 2);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(json);
        return { ok: true, method: "clipboard" };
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
        ? { ok: true, method: "execCommand" }
        : { ok: false, error: "copy unavailable" };
    } catch (error) {
      return { ok: false, error: error && error.message ? error.message : String(error) };
    }
  };

  const api = {
    schema: INSPECTOR_SCHEMA,
    get open() {
      return isOpen;
    },
    isEnabled: () => enabled,
    snapshot,
    inspect,
    search,
    errors: () => (enabled ? getErrors() : []),
    clearErrors: () => {
      if (!enabled) return { ok: false, reason: "disabled" };
      clearErrors();
      return { ok: true };
    },
    renderCount: () => history.length,
    renders: () => ({ count: history.length, lastAt: lastRenderAt, history: history.slice() }),
    open,
    close,
    toggle,
    mount,
    unmount: close,
    dispose: () => {
      close();
      selectedId = null;
    },
    copyJson,
    exportJson: () => JSON.stringify(snapshot(), null, 2),
    get panel() {
      return host;
    },
    get root() {
      return root;
    },
  };

  if (!enabled) {
    api.open = () => ({ ok: false, reason: "disabled" });
    api.close = () => ({ ok: false, reason: "disabled" });
    api.toggle = () => ({ ok: false, reason: "disabled" });
    api.mount = () => ({ ok: false, reason: "disabled" });
    api.unmount = () => ({ ok: false, reason: "disabled" });
    api.snapshot = () => emptySnapshot(false);
    api.inspect = () => ({ ok: false, reason: "disabled" });
    api.search = () => [];
    api.errors = () => [];
    api.clearErrors = () => ({ ok: false, reason: "disabled" });
    api.renderCount = () => 0;
    api.renders = () => ({ count: 0, lastAt: null, history: [] });
    api.copyJson = async () => ({ ok: false, reason: "disabled" });
    api.exportJson = () => JSON.stringify(emptySnapshot(false));
    api.dispose = () => {};
  }
  return api;
};