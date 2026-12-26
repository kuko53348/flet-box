/**
 * @file url.js
 * @description
 * One URL policy for every attribute the framework writes or keeps.
 *
 * The check neutralises executable schemes before a value can reach an href,
 * src or action attribute. It is deliberately a leaf module with no imports so
 * the sanitizer, the Markdown parser and any widget can share the one rule.
 *
 * @module helpers/url
 */

/**
 * True when a URL must never reach an attribute.
 *
 * Whitespace and control characters are stripped before the scheme is read,
 * because browsers ignore them inside a scheme (`java\tscript:` executes).
 * `data:image/` is allowed for inline images; any other `data:` URL is not.
 *
 * @param {*} value - Attribute value to check.
 * @returns {boolean} True for executable or non-image data URLs.
 */
export const isDangerousUrl = (value) => {
  const v = String(value ?? "")
    .replace(/[\u0000-\u0020\u007f]/g, "")
    .toLowerCase();
  if (v.startsWith("javascript:") || v.startsWith("vbscript:")) return true;
  return v.startsWith("data:") && !v.startsWith("data:image/");
};
