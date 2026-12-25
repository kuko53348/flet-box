/**
 * @file sanitize.js
 * @description
 * The one HTML sanitizer for raw HTML entering a widget (Markdown's optional
 * raw HTML, or an app calling `setSafeHtml`). It walks the real DOM through
 * DOMParser so a `>` inside a quoted attribute cannot smuggle an event
 * handler, strips active elements, removes `on*` / `srcdoc` and neutralises
 * executable URL attributes to `#`.
 *
 * The browser path uses the HTML parser; the regex fallback covers non-DOM
 * hosts (Node, workers) with the same first-order shapes.
 *
 * @module utils/sanitize
 */
import { isDangerousUrl } from "../helpers/url.js";
import { setHtml } from "./trustedTypes.js";

/** Attributes whose value is fetched or navigated to. */
const URL_ATTRS = new Set([
  "href",
  "src",
  "xlink:href",
  "action",
  "formaction",
  "poster",
  "background",
  "cite",
  "data",
]);

/** Elements that execute, style, load or navigate on their own. */
const ACTIVE_ELEMENTS = [
  "script",
  "style",
  "iframe",
  "frame",
  "frameset",
  "object",
  "embed",
  "link",
  "meta",
  "base",
  "applet",
];

/**
 * Sanitizes an HTML string: removes active elements, event handlers, `srcdoc`
 * and executable URLs. Benign markup and safe image data URLs are kept.
 *
 * @param {*} html - Raw HTML (null/undefined become "").
 * @returns {string} Sanitized HTML safe for `setHtml`.
 */
export const sanitizeHtml = (html) => {
  const source = html === null || html === undefined ? "" : String(html);
  if (!source) return "";

  if (typeof DOMParser === "function") {
    try {
      const doc = new DOMParser().parseFromString(source, "text/html");
      doc.querySelectorAll(ACTIVE_ELEMENTS.join(",")).forEach((node) => node.remove());
      doc.querySelectorAll("*").forEach((node) => {
        for (const attr of [...node.attributes]) {
          const name = attr.name.toLowerCase();
          if (name.startsWith("on") || name === "srcdoc") {
            node.removeAttribute(attr.name);
            continue;
          }
          if (name === "srcset") {
            const unsafe = String(attr.value)
              .split(",")
              .some((candidate) => isDangerousUrl(candidate.trim().split(/\s+/)[0]));
            if (unsafe) node.setAttribute(attr.name, "#");
            continue;
          }
          if (URL_ATTRS.has(name) && isDangerousUrl(attr.value)) {
            // Neutralise rather than delete: links stay focusable and styled.
            node.setAttribute(attr.name, "#");
          }
        }
      });
      return doc.body.innerHTML;
    } catch {
      // Fall through to the regex path on hosts that reject parsing.
    }
  }

  // Quoted attribute values may contain ">" — the reason the DOM path exists.
  // The scanner below reads a tag up to the ">" that is outside quotes, then
  // applies the same removals per tag, so the fallback does not fall for it.
  const tagPattern = /<(?:[^>"']|"[^"]*"|'[^']*')*>/g;
  const attributeValue = "(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))";
  let clean = source;
  for (const name of ACTIVE_ELEMENTS) {
    clean = clean.replace(
      new RegExp(`<${name}\\b(?:[^>"']|"[^"]*"|'[^']*')*>[\\s\\S]*?<\\/${name}\\s*>`, "gi"),
      "",
    );
    clean = clean.replace(
      new RegExp(`<\\/?(?:${name})\\b(?:[^>"']|"[^"]*"|'[^']*')*>`, "gi"),
      "",
    );
  }
  clean = clean.replace(tagPattern, (tag) =>
    tag
      .replace(/\s(?:on[a-z]+|srcdoc)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(
        new RegExp(`\\s(href|src|xlink:href|action|formaction|poster|background|cite|data)\\s*=\\s*${attributeValue}`, "gi"),
        (match, name, dq, sq, bare) =>
          isDangerousUrl(dq ?? sq ?? bare ?? "") ? ` ${name}="#"` : match,
      )
      .replace(
        new RegExp(`\\ssrcset\\s*=\\s*${attributeValue}`, "gi"),
        (match, dq, sq, bare) => {
          const value = dq ?? sq ?? bare ?? "";
          const unsafe = value
            .split(",")
            .some((candidate) => isDangerousUrl(candidate.trim().split(/\s+/)[0]));
          return unsafe ? ' srcset="#"' : match;
        },
      ),
  );
  return clean;
};

/**
 * Sanitizes untrusted HTML and writes it through the Trusted Types sink.
 *
 * @param {Element} element - Target element.
 * @param {*} html - Untrusted HTML string.
 * @returns {string} The sanitized HTML that was written.
 */
export const setSafeHtml = (element, html) => {
  const clean = sanitizeHtml(html);
  setHtml(element, clean);
  return clean;
};
