/**
 * @file actions.js
 * @description Runs a chain of UI actions against one shared variable store.
 * A button's `onPress` is rarely one thing: it asks an API, keeps the answer,
 * and moves to another screen. This module is the one implementation of that
 * chain, so the Studio's preview and the exported app cannot behave differently.
 */
import { getRam, saveRam, subscribeRam } from "../services/RamStore.js";
import { httpRequest } from "../services/http.js";

/** Where the app-wide variables live. */
const VARS_KEY = "fletbox.vars";

const splitPath = (path) => String(path || "").split(".").filter(Boolean);

/**
 * Every variable, as stored.
 * @returns {Record<string, any>}
 */
export const getVars = () => getRam(VARS_KEY) || {};

/**
 * Picks the entry of a language-tagged list (`{ language: { name: "es" } }`,
 * as PokeAPI returns for `flavor_text_entries` and `genera`) for `code`:
 * exact match first, then a regional variant (`es` ↔ `es-419`), then
 * English, then the first entry. This is the runtime half of a token such as
 * `{{vars.especie.flavor_text_entries.es.flavor_text}}`, which reads the
 * Spanish biography instead of forcing the user to count array indexes.
 *
 * @param {*} list
 * @param {string} code
 * @returns {*}
 */
export const langEntry = (list, code) => {
  if (!Array.isArray(list)) return list?.[code];
  if (!list.length) return undefined;
  const wanted = String(code || "").toLowerCase();
  const nameOf = (entry) => String(entry?.language?.name || "").toLowerCase();
  return (
    list.find((entry) => nameOf(entry) === wanted) ||
    list.find((entry) => nameOf(entry).startsWith(`${wanted}-`)) ||
    list.find((entry) => wanted.startsWith(`${nameOf(entry)}-`)) ||
    list.find((entry) => nameOf(entry) === "en") ||
    list.find((entry) => nameOf(entry).startsWith("en-")) ||
    list[0]
  );
};

/**
 * Walks a dotted path from `root`. A named segment asked of an ARRAY reads
 * the first entry instead (`vars.pokemon.results.name` is
 * `results[0].name`): API envelopes put the list one level down, and
 * forcing `.0.` into every token is exactly the friction that made users
 * type paths that resolved to nothing. Numeric segments and real array
 * properties (`length`) keep their native meaning, and the deref only
 * happens when the first entry actually has the segment. A language code
 * asked of a language-tagged array picks that entry instead
 * (`flavor_text_entries.es.flavor_text`, see `langEntry`).
 */
const resolveFrom = (root, parts, iteration = null) => {
  let node = root;
  for (const part of parts) {
    if (node === null || node === undefined) return undefined;
    // Dynamic index segment: inside an iteration, `index`/`number` asked
    // of an array picks that entry (`results.index.name` is the current
    // iteration's result). Only when the entries have no such field of
    // their own, so a literal `index` field keeps its meaning.
    if (
      Array.isArray(node) &&
      (part === "index" || part === "number" || part === "nestedIndex" || part === "nestedNumber" || part === "subnestedIndex" || part === "subnestedNumber") &&
      iteration &&
      typeof iteration[part] === "number" &&
      !(node[0] && typeof node[0] === "object" && part in node[0])
    ) {
      node = node[iteration[part]];
      continue;
    }
    // Language segment on a language-tagged array (`flavor_text_entries.es`):
    // pick the entry whose language matches (see `langEntry`). Only when no
    // entry owns the segment as a field of its own, so a literal field keeps
    // its meaning, and only for a language-shaped code.
    if (
      Array.isArray(node) &&
      node.length &&
      !/^\d+$/.test(part) &&
      /^[a-z]{2,3}(-[a-z0-9]+)?$/i.test(part) &&
      node.some((entry) => entry && typeof entry === "object" && entry.language && typeof entry.language.name === "string") &&
      !node.some((entry) => entry && typeof entry === "object" && part in entry)
    ) {
      node = langEntry(node, part);
      continue;
    }
    if (
      Array.isArray(node) &&
      !/^\d+$/.test(part) &&
      node[part] === undefined &&
      node.length &&
      node[0] &&
      typeof node[0] === "object" &&
      part in node[0]
    ) {
      node = node[0];
    }
    node = Array.isArray(node) && /^\d+$/.test(part) ? node[Number(part)] : node[part];
  }
  return node;
};

export const getVar = (path, fallback = undefined) => {
  const node = resolveFrom(getVars(), splitPath(path));
  return node === undefined ? fallback : node;
};

/** Writes `value` at `parts`, copying every level so subscribers see a change. */
const writePath = (root, parts, value) => {
  const [head, ...rest] = parts;
  if (!rest.length) {
    if (value === undefined) delete root[head];
    else root[head] = value;
    return root;
  }
  const child = root[head] && typeof root[head] === "object" ? { ...root[head] } : {};
  root[head] = writePath(child, rest, value);
  return root;
};

/**
 * Sets one variable. A `undefined` value deletes the key, so `setVar` and
 * `deleteVar` are the same path walk.
 *
 * @param {string} path - Dotted path.
 * @param {*} value
 * @returns {Record<string, any>} The new variable map.
 */
export const setVar = (path, value) => {
  const parts = splitPath(path);
  if (!parts.length) return getVars();
  const next = writePath({ ...getVars() }, parts, value);
  saveRam(VARS_KEY, next);
  return next;
};

/**
 * Removes one variable (a whole subtree when the path points at an object).
 * @param {string} path
 * @returns {Record<string, any>}
 */
export const deleteVar = (path) => setVar(path, undefined);

/** Empties the variable store. */
export const clearVars = () => saveRam(VARS_KEY, {});

/**
 * Subscribes to variable changes.
 * @param {function(Record<string, any>): void} callback
 * @returns {() => void} Unsubscribe.
 */
export const subscribeVars = (callback) => {
  if (typeof callback !== "function") return () => {};
  return subscribeRam((key, value) => {
    if (key === VARS_KEY) callback(value || {});
  });
};

/**
 * Resolves `{{path}}` against the run context (`vars`, `last`, plus whatever the
 * caller passes). A whole-string placeholder returns the raw value (a number
 * stays a number); an embedded one is stringified. A named segment on an
 * array reads its first entry (see `resolveFrom`), so
 * `{{vars.pokemon.results.name}}` is the first result's name. Inside an
 * iteration (context carrying `index`/`number`), the segments `index` and
 * `number` pick that entry instead, and a nested `{{index}}` inside a path
 * (`results.{{index}}.name`) resolves before the outer path.
 *
 * @param {*} value
 * @param {object} [context]
 * @returns {*}
 */
export const interpolate = (value, context = {}) => {
  if (typeof value !== "string") return value;
  const scope = { vars: getVars(), last: context.last ?? null, ...context };
  const resolve = (path) => resolveFrom(scope, splitPath(path), scope);

  // Nested placeholders inside a path segment (`results.{{index}}.name`):
  // the inner token resolves first (the iteration index), then the outer
  // path exists. Depth-capped so brace-heavy data cannot loop this.
  let text = value;
  for (let depth = 0; depth < 3; depth++) {
    const nested = /\{\{([^{}]*\{\{[^{}]*\}\}[^{}]*)\}\}/.exec(text);
    if (!nested) break;
    const inner = nested[1].replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (_, path) => {
      const found = resolve(path.trim());
      return found === undefined || found === null ? "" : typeof found === "object" ? JSON.stringify(found) : String(found);
    });
    text = `${text.slice(0, nested.index)}{{${inner}}}${text.slice(nested.index + nested[0].length)}`;
  }

  const whole = /^\{\{\s*([^}]+?)\s*\}\}$/.exec(text);
  if (whole) {
    const found = resolve(whole[1]);
    return found === undefined ? "" : found;
  }
  return text.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, path) => {
    const found = resolve(path);
    if (found === undefined || found === null) return "";
    return typeof found === "object" ? JSON.stringify(found) : String(found);
  });
};

const parseMaybeJson = (value) => {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

/**
 * Runs a chain of actions in order. Each action is `{ type, config }`:
 *
 * - `setVar`    `{ key, value, parse? }` writes a variable; `value` is
 *   interpolated and, by default, JSON-parsed when it looks like JSON.
 * - `deleteVar` `{ key }` removes a variable (or a nested key).
 * - `request`   `{ method, url, headers?, body?, saveAs?, timeout?, unwrapList? }` calls the
 *   API and keeps the answer in `saveAs` (and in `last`). With `unwrapList`,
 *   an envelope holding exactly one array (`{ results: [...] }`) saves only
 *   that array, which is what a repeat wants to loop over.
 * - `navigate`  `{ screenId }` hands the path to `onNavigate`.
 * - `snackbar`  `{ message, type }` hands the text to `onSnack`.
 * - `openOverlay` / `closeOverlay` `{ target }` hand the overlay id to
 *   `onOpenOverlay` / `onCloseOverlay`: overlays stay hidden until an
 *   action like this one shows them, never by default.
 * - `custom`    `{ code }` hands the code to `onCustom`.
 *
 * A failing action stops the chain unless its `config.stopOnError` is `false`,
 * and every step reports its outcome.
 *
 * @param {Array<{type: string, config?: object}>|{type: string, config?: object}} actions
 * @param {{
 *   onNavigate?: function(string): void,
 *   onSnack?: function(string, string): void,
 *   onOpenOverlay?: function(string): void,
 *   onCloseOverlay?: function(string): void,
 *   onCustom?: function(string, object): void,
 *   context?: object
 * }} [options]
 * @returns {Promise<{last: *, results: Array<{type: string, ok: boolean, error?: Error}>}>}
 */
export const runActions = async(actions, options = {}) => {
  const list = Array.isArray(actions) ? actions : actions ? [actions] : [];
  const results = [];
  let last = null;

  for (const action of list) {
    const type = action?.type;
    const config = action?.config || {};
    if (!type || type === "none") continue;
    const scope = { last, ...(options.context || {}) };
    try {
      if (type === "setVar") {
        const raw = interpolate(config.value, scope);
        setVar(config.key, config.parse === false ? raw : parseMaybeJson(raw));
      } else if (type === "deleteVar") {
        deleteVar(config.key);
      } else if (type === "request") {
        const url = String(interpolate(config.url, scope) || "");
        if (!url) throw new Error("request needs a url");
        const headers = config.headers
          ? parseMaybeJson(interpolate(config.headers, scope))
          : {};
        const body = config.body !== undefined ? interpolate(config.body, scope) : undefined;
        let data = await httpRequest(config.method || "GET", url, {
          headers: headers && typeof headers === "object" ? headers : {},
          body,
          timeout: Number(config.timeout) || 30000,
        });
        if (config.unwrapList && data && !Array.isArray(data) && typeof data === "object") {
          const arrays = Object.values(data).filter(Array.isArray);
          if (arrays.length === 1) data = arrays[0];
        }
        last = data;
        if (config.saveAs) setVar(config.saveAs, data);
      } else if (type === "navigate") {
        const target = interpolate(config.screenId, scope);
        if (target) options.onNavigate?. (String(target));
      } else if (type === "snackbar") {
        options.onSnack?. (String(interpolate(config.message, scope) ?? ""), config.type || "info");
      } else if (type === "openOverlay") {
        options.onOpenOverlay?. (String(interpolate(config.target, scope) || ""));
      } else if (type === "closeOverlay") {
        options.onCloseOverlay?. (String(interpolate(config.target, scope) || ""));
      } else if (type === "custom") {
        await options.onCustom?. (String(config.code || ""), scope);
      }
      results.push({ type, ok: true });
    } catch (error) {
      results.push({ type, ok: false, error });
      if (config.stopOnError !== false) break;
    }
  }

  return { last, results };
};

export default {
  getVars,
  getVar,
  setVar,
  deleteVar,
  clearVars,
  subscribeVars,
  interpolate,
  runActions,
};
