/**
 * @file src/utils/documentMeta.js
 * @description
 * Document metadata for public pages. The build writes the same tags statically
 * into a prerendered shell; this is the runtime half, so an SPA route switch
 * keeps the title, language and social/canonical tags in step.
 *
 * Every field a call omits returns to the value the document had when this
 * module first ran: a route that declares no title must not inherit the title
 * of the screen the reader just left.
 */

const META_FIELDS = {
  description: { attr: "name", key: "description" },
  ogTitle: { attr: "property", key: "og:title" },
  twitterTitle: { attr: "name", key: "twitter:title" },
  ogDescription: { attr: "property", key: "og:description" },
  twitterDescription: { attr: "name", key: "twitter:description" },
  ogLocale: { attr: "property", key: "og:locale" },
  ogUrl: { attr: "property", key: "og:url" },
  twitterUrl: { attr: "name", key: "twitter:url" },
  ogImage: { attr: "property", key: "og:image" },
  twitterImage: { attr: "name", key: "twitter:image" },
};

let baseline = null;

const readMeta = (attr, key) => {
  if (typeof document === "undefined") return null;
  const tag = document.querySelector(`meta[${attr}="${key}"]`);
  return tag ? tag.getAttribute("content") ?? "" : null;
};

/** Captures the boot document once, before the first route overwrites it. */
const snapshot = () => {
  if (baseline) return baseline;
  if (typeof document === "undefined") return null;
  const values = {};
  for (const [field, { attr, key }] of Object.entries(META_FIELDS)) {
    values[field] = readMeta(attr, key);
  }
  baseline = {
    title: document.title,
    lang: document.documentElement
      ? document.documentElement.getAttribute("lang")
      : null,
    canonical:
      document.querySelector('link[rel="canonical"]')?.getAttribute("href") ??
      null,
    values,
  };
  return baseline;
};

/** Open Graph spells locales with an underscore and an upper-case region. */
const normalizeLocale = (value) => {
  const parts = String(value || "").trim().split(/[-_]/).filter(Boolean);
  if (!parts.length) return null;
  return [
    parts[0].toLowerCase(),
    ...parts.slice(1).map((part) => part.toUpperCase()),
  ].join("_");
};

const writeMeta = (field, value) => {
  if (typeof document === "undefined" || !document.head) return;
  const { attr, key } = META_FIELDS[field];
  let tag = document.querySelector(`meta[${attr}="${key}"]`);
  if (value === null || value === undefined) {
    if (!tag) return;
    if (tag.dataset.fbMeta === "1") tag.remove();
    else tag.setAttribute("content", "");
    return;
  }
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    tag.dataset.fbMeta = "1";
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", String(value));
};

const writeCanonical = (href) => {
  if (typeof document === "undefined" || !document.head) return;
  let link = document.querySelector('link[rel="canonical"]');
  if (href === null || href === undefined) {
    if (link && link.dataset.fbMeta === "1") link.remove();
    else if (link) link.setAttribute("href", "");
    return;
  }
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    link.dataset.fbMeta = "1";
    document.head.appendChild(link);
  }
  link.setAttribute("href", String(href));
};

/**
 * Applies document metadata for the current screen.
 *
 * @param {Object} [meta={}] - Fields to set; anything omitted returns to the
 *   baseline captured on first use.
 * @param {string} [meta.title] - Document title (also og:title/twitter:title).
 * @param {string} [meta.description] - Meta description and social descriptions.
 * @param {string} [meta.lang] - `<html lang>` value.
 * @param {string} [meta.locale] - Open Graph locale (`es_CL`, `en_US`).
 * @param {string} [meta.canonical] - Canonical URL (also og:url/twitter:url).
 * @param {string} [meta.image] - Social image URL (og:image/twitter:image).
 * @returns {Object} The effective values written (empty in non-DOM runtimes).
 */
export const setDocumentMeta = (meta = {}) => {
  if (typeof document === "undefined") return {};
  const base = snapshot();
  const input = meta && typeof meta === "object" ? meta : {};
  const title = input.title !== undefined ? String(input.title) : base.title;
  const description =
    input.description !== undefined
      ? String(input.description)
      : base.values.description;
  const lang = input.lang !== undefined ? String(input.lang) : base.lang;
  const locale =
    input.locale !== undefined
      ? normalizeLocale(input.locale)
      : base.values.ogLocale;
  const canonical =
    input.canonical !== undefined ? String(input.canonical) : base.canonical;

  document.title = title ?? "";
  if (document.documentElement) {
    if (lang === null || lang === undefined) {
      document.documentElement.removeAttribute("lang");
    } else {
      document.documentElement.setAttribute("lang", lang);
    }
  }
  writeMeta("description", description);
  writeMeta("ogDescription", description);
  writeMeta("twitterDescription", description);
  writeMeta("ogTitle", input.title !== undefined ? title : base.values.ogTitle);
  writeMeta(
    "twitterTitle",
    input.title !== undefined ? title : base.values.twitterTitle,
  );
  writeMeta("ogLocale", locale);
  writeMeta("ogUrl", canonical);
  writeMeta("twitterUrl", canonical);
  writeMeta("ogImage", input.image !== undefined ? input.image : base.values.ogImage);
  writeMeta(
    "twitterImage",
    input.image !== undefined ? input.image : base.values.twitterImage,
  );
  writeCanonical(canonical);

  return {
    title: title ?? "",
    description: description ?? null,
    lang: lang ?? null,
    locale: locale ?? null,
    canonical: canonical ?? null,
    image: input.image !== undefined ? input.image : base.values.ogImage,
  };
};
