/**
 * @file csp.js
 * @description
 * Content Security Policy helper for FletBox apps: the default policy, the
 * options a deployment needs (extra sources, nonce, report-uri) and the
 * Trusted Types wiring for the framework's HTML sink.
 *
 * Use it at build time to render a `<meta http-equiv="Content-Security-Policy">`
 * tag, or in a server/edge function to set the response header. The helper
 * never emits `'unsafe-eval'`; add sources only where the deployment needs them.
 *
 * @module utils/csp
 */
import { TRUSTED_TYPES_POLICY } from "./trustedTypes.js";
import { escapeHtml } from "../helpers/html.js";

/** The baseline policy a client-rendered FletBox bundle can run under. */
export const DEFAULT_CSP = Object.freeze({
  "default-src": ["'self'"],
  "script-src": ["'self'"],
  "style-src": ["'self'", "'unsafe-inline'"],
  "img-src": ["'self'", "data:", "blob:", "https:"],
  "font-src": ["'self'", "data:"],
  "connect-src": ["'self'", "https:"],
  "media-src": ["'self'", "blob:", "https:"],
  "worker-src": ["'self'", "blob:"],
  "manifest-src": ["'self'"],
  "object-src": ["'none'"],
  "base-uri": ["'self'"],
  "form-action": ["'self'"],
  "frame-ancestors": ["'none'"],
});

const toValues = (value) => {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  if (value === null || value === undefined) return [];
  return String(value).split(/\s+/).filter(Boolean);
};

const unique = (values) => [...new Set(values)];

const addValue = (directives, name, value) => {
  directives[name] = unique([...(directives[name] || []), value]);
};

/**
 * Builds a CSP directive map from the defaults plus caller changes.
 *
 * @param {Object} [options={}]
 * @param {Object} [options.directives] - Directives that replace the default.
 * @param {Object} [options.extra] - Extra sources appended per directive.
 * @param {string} [options.nonce] - Adds `'nonce-…'` to script-src/style-src.
 * @param {boolean} [options.trustedTypes] - Enforce Trusted Types for the
 *   framework policy (`require-trusted-types-for 'script'` and
 *   `trusted-types fletbox`).
 * @param {string|string[]} [options.reportUri] - Optional `report-uri`.
 * @returns {Record<string, string[]>}
 */
export const recommendedCsp = (options = {}) => {
  const out = {};
  for (const [name, values] of Object.entries(DEFAULT_CSP)) out[name] = [...values];
  for (const [name, value] of Object.entries(options.directives || {})) {
    out[name] = toValues(value);
  }
  for (const [name, value] of Object.entries(options.extra || {})) {
    out[name] = unique([...(out[name] || []), ...toValues(value)]);
  }
  if (options.nonce) {
    const nonce = String(options.nonce);
    addValue(out, "script-src", `'nonce-${nonce}'`);
    addValue(out, "style-src", `'nonce-${nonce}'`);
  }
  if (options.trustedTypes) {
    out["require-trusted-types-for"] = ["'script'"];
    out["trusted-types"] = unique([
      ...(out["trusted-types"] || []),
      TRUSTED_TYPES_POLICY,
    ]);
  }
  if (options.reportUri) out["report-uri"] = toValues(options.reportUri);
  return out;
};

/**
 * Serializes a directive map (or passes through a policy string).
 *
 * @param {Record<string, string[]|string>|string} policy
 * @returns {string} `default-src 'self'; script-src 'self'; …`
 */
export const serializeCsp = (policy) => {
  if (typeof policy === "string") return policy.trim();
  return Object.entries(policy || {})
    .map(([name, values]) => {
      const list = toValues(values);
      return list.length ? `${name} ${list.join(" ")}` : name;
    })
    .join("; ");
};

const escapeAttr = (value) => escapeHtml(String(value));

/**
 * Renders the policy as a `<meta http-equiv="Content-Security-Policy">` tag
 * for static hosts that cannot set response headers.
 *
 * @param {Record<string, string[]|string>|string} policy
 * @returns {string} The escaped meta tag.
 */
export const cspMetaTag = (policy) =>
  `<meta http-equiv="Content-Security-Policy" content="${escapeAttr(serializeCsp(policy))}">`;
