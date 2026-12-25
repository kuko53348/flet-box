/**
 * @file trustedTypes.js
 * @description
 * The framework's single HTML sink, safe under a Trusted Types CSP.
 *
 * Every widget that writes a generated HTML string goes through `setHtml`
 * instead of assigning `innerHTML` directly. When the page enforces
 * `require-trusted-types-for 'script'`, the assignment is wrapped in the
 * `fletbox` Trusted Types policy; without the API it is a plain string.
 * Clearing a container uses `replaceChildren()`, which is not a sink.
 *
 * The policy passes through the string because widgets only hand it HTML they
 * built with the framework's escapers; untrusted HTML must go through
 * `sanitizeHtml` / `setSafeHtml` first.
 *
 * @module utils/trustedTypes
 */

/** The Trusted Types policy name a CSP should allow: `trusted-types fletbox`. */
export const TRUSTED_TYPES_POLICY = "fletbox";

let policy = null;
let policyResolved = false;

/** True when the browser exposes the Trusted Types API. */
export const hasTrustedTypes = () =>
  typeof window !== "undefined" &&
  Boolean(window.trustedTypes) &&
  typeof window.trustedTypes.createPolicy === "function";

const getPolicy = () => {
  if (policyResolved) return policy;
  policyResolved = true;
  if (!hasTrustedTypes()) return null;
  try {
    policy = window.trustedTypes.createPolicy(TRUSTED_TYPES_POLICY, {
      createHTML: (value) => String(value),
    });
  } catch {
    // A policy with this name already exists (HMR or a second copy loaded).
    try {
      policy =
        typeof window.trustedTypes.getPolicy === "function"
          ? window.trustedTypes.getPolicy(TRUSTED_TYPES_POLICY)
          : null;
    } catch {
      policy = null;
    }
  }
  return policy;
};

/**
 * Wraps an HTML string in the framework's TrustedHTML policy when available.
 *
 * @param {*} html - HTML string built by framework escapers.
 * @returns {string|TrustedHTML} The value safe to assign to `innerHTML`.
 */
export const toTrustedHtml = (html) => {
  const value = String(html ?? "");
  const active = getPolicy();
  return active ? active.createHTML(value) : value;
};

/**
 * The one HTML sink: writes generated markup into an element.
 *
 * @param {Element} element - Target element.
 * @param {*} html - HTML string built by framework escapers or sanitized first.
 */
export const setHtml = (element, html) => {
  if (!element) return;
  element.innerHTML = toTrustedHtml(html);
};

/**
 * Empties an element without touching the `innerHTML` sink.
 *
 * @param {Element} element - Element to empty.
 */
export const clearElement = (element) => {
  if (!element) return;
  if (typeof element.replaceChildren === "function") element.replaceChildren();
  else element.textContent = "";
};
