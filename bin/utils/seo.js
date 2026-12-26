/**
 * @file bin/utils/seo.js
 * @description
 * Build-time SEO/prerender boundary: writes static metadata into the public
 * shell and per-route HTML pages for public routes, plus a sitemap when the
 * bundle knows its site URL.
 *
 * A FletBox app renders on the client, so a crawler or a scraper that does not
 * run the bundle only sees the HTML the build wrote. Prerendered route pages
 * fill that gap without claiming to render widgets on a server: they carry
 * the route's title/description/locale/canonical/og tags and a plain-text
 * fallback inside `#root`, which the app replaces when it boots. A `<base>`
 * at the route depth keeps relative asset URLs resolving after a deep link.
 */

import fs from "node:fs";
import path from "node:path";
import { absoluteShareTags } from "./bundleConfig.js";

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const escapeXml = (value) => escapeHtml(value);

const escapeRegExp = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeLocale = (value) => {
  const parts = String(value || "")
    .trim()
    .split(/[-_]/)
    .filter(Boolean);
  if (!parts.length) return "";
  return [
    parts[0].toLowerCase(),
    ...parts.slice(1).map((part) => part.toUpperCase()),
  ].join("_");
};

const normalizeSiteUrl = (siteUrl) => {
  if (typeof siteUrl !== "string" || !siteUrl.trim()) return null;
  const trimmed = siteUrl.trim();
  return trimmed.endsWith("/") ? trimmed : `${trimmed}/`;
};

const siteUrlFor = (siteUrl, routePath) => {
  const base = normalizeSiteUrl(siteUrl);
  if (!base) return null;
  return routePath === "/" ? base : `${base}${routePath.replace(/^\/+/, "")}`;
};

const insertBeforeHeadEnd = (html, snippet) => {
  if (!/<\/head>/i.test(html)) {
    throw new TypeError("SEO shell is missing </head>");
  }
  return html.replace(/<\/head>/i, () => `    ${snippet}\n</head>`);
};

const upsertMeta = (html, attr, key, value) => {
  if (value === undefined || value === null) return html;
  const escaped = escapeHtml(value);
  const tagRe = new RegExp(
    `<meta\\b[^>]*\\b${attr}=["']${escapeRegExp(key)}["'][^>]*>`,
    "i",
  );
  const found = html.match(tagRe);
  if (found) {
    const original = found[0];
    const updated = /\bcontent=(["'])[\s\S]*?\1/i.test(original)
      ? original.replace(
          /\bcontent=(["'])[\s\S]*?\1/i,
          () => `content="${escaped}"`,
        )
      : original.replace(/\s*\/?>$/, (end) =>
          end.includes("/")
            ? ` content="${escaped}" />`
            : ` content="${escaped}">`,
        );
    return html.replace(original, () => updated);
  }
  return insertBeforeHeadEnd(
    html,
    `<meta ${attr}="${escapeHtml(key)}" content="${escaped}">`,
  );
};

const upsertTitle = (html, title) => {
  if (title === undefined || title === null) return html;
  const escaped = escapeHtml(title);
  if (/<title\b[^>]*>[\s\S]*?<\/title>/i.test(html)) {
    return html.replace(
      /<title\b[^>]*>[\s\S]*?<\/title>/i,
      () => `<title>${escaped}</title>`,
    );
  }
  return insertBeforeHeadEnd(html, `<title>${escaped}</title>`);
};

const upsertLang = (html, lang) => {
  if (lang === undefined || lang === null) return html;
  const escaped = escapeHtml(lang);
  if (/<html\b[^>]*>/i.test(html)) {
    return html.replace(/<html\b[^>]*>/i, (tag) =>
      /\blang\s*=\s*["'][^"']*["']/i.test(tag)
        ? tag.replace(/\blang\s*=\s*["'][^"']*["']/i, () => `lang="${escaped}"`)
        : tag.replace(/>$/, () => ` lang="${escaped}">`),
    );
  }
  return html;
};

const upsertCanonical = (html, href) => {
  if (href === undefined || href === null) return html;
  const escaped = escapeHtml(href);
  const linkRe = /<link\b[^>]*\brel=["']canonical["'][^>]*>/i;
  if (linkRe.test(html)) {
    return html.replace(linkRe, (tag) =>
      /\bhref\s*=\s*(["'])[\s\S]*?\1/i.test(tag)
        ? tag.replace(
            /\bhref\s*=\s*(["'])[\s\S]*?\1/i,
            () => `href="${escaped}"`,
          )
        : tag.replace(/\s*\/?>$/, () => ` href="${escaped}">`),
    );
  }
  return insertBeforeHeadEnd(
    html,
    `<link rel="canonical" href="${escaped}">`,
  );
};

const upsertBase = (html, href) => {
  const escaped = escapeHtml(href);
  const baseRe = /<base\b[^>]*>/i;
  if (baseRe.test(html)) {
    return html.replace(baseRe, (tag) =>
      /\bhref\s*=\s*(["'])[\s\S]*?\1/i.test(tag)
        ? tag.replace(
            /\bhref\s*=\s*(["'])[\s\S]*?\1/i,
            () => `href="${escaped}"`,
          )
        : tag.replace(/\s*\/?>$/, () => ` href="${escaped}">`),
    );
  }
  if (!/<head\b[^>]*>/i.test(html)) {
    throw new TypeError("SEO shell is missing <head>");
  }
  return html.replace(
    /<head\b[^>]*>/i,
    (tag) => `${tag}\n    <base href="${escaped}">`,
  );
};

const replaceRootBody = (html, body) => {
  if (body === undefined || body === null) return html;
  const escaped = escapeHtml(body);
  const rootRe = /<div\b([^>]*\bid\s*=\s*["']root["'][^>]*)>[\s\S]*?<\/div>/i;
  if (!rootRe.test(html)) {
    throw new TypeError('SEO shell has no <div id="root"> to prerender into');
  }
  return html.replace(rootRe, (_match, attrs) => `<div${attrs}>${escaped}</div>`);
};

/**
 * Normalizes a public route path, rejecting anything that could escape the
 * bundle directory or that is not a route (query, hash, backslash, `..`).
 *
 * @param {*} value
 * @returns {string|null} Canonical path ("/" or "/a/b") or null when unsafe.
 */
export const normalizeRoutePath = (value) => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  if (/[?#\\]/.test(trimmed)) return null;
  const noTrailing = trimmed.length > 1 ? trimmed.replace(/\/+$/, "") : "/";
  if (noTrailing === "/") return "/";
  const segments = noTrailing.slice(1).split("/");
  if (
    segments.some(
      (segment) =>
        !segment ||
        segment === "." ||
        segment === ".." ||
        !/^[A-Za-z0-9._~-]+$/.test(segment),
    )
  ) {
    return null;
  }
  return `/${segments.join("/")}`;
};

/**
 * Renders one static HTML page from the built shell and a route's metadata.
 *
 * @param {string} shellHtml - Built shell HTML to derive the page from.
 * @param {Object} route - `{ path, title?, description?, lang?, locale?, robots?,
 *   canonical?, image?, imageAlt?, body? }`.
 * @param {Object} [options={}] - `{ siteUrl?, lang?, locale? }` defaults.
 * @returns {string} The route's HTML page.
 */
export const renderSeoShell = (shellHtml, route, options = {}) => {
  if (typeof shellHtml !== "string") {
    throw new TypeError("renderSeoShell: shellHtml must be a string");
  }
  const config = route && typeof route === "object" ? route : {};
  const normalizedPath = normalizeRoutePath(config.path);
  if (!normalizedPath) {
    throw new TypeError(
      `renderSeoShell: unsafe route path ${JSON.stringify(config.path)}`,
    );
  }
  const siteUrl = normalizeSiteUrl(options.siteUrl);
  let html = shellHtml;

  const lang = config.lang ?? options.lang;
  if (lang !== undefined && lang !== null) html = upsertLang(html, lang);
  const locale = config.locale ?? options.locale;
  if (locale !== undefined && locale !== null && String(locale).trim()) {
    html = upsertMeta(html, "property", "og:locale", normalizeLocale(locale));
  }

  if (config.title !== undefined && config.title !== null) {
    html = upsertTitle(html, config.title);
    html = upsertMeta(html, "property", "og:title", config.title);
    html = upsertMeta(html, "name", "twitter:title", config.title);
    if (config.imageAlt === undefined && config.image !== undefined) {
      html = upsertMeta(html, "property", "og:image:alt", config.title);
      html = upsertMeta(html, "name", "twitter:image:alt", config.title);
    }
  }
  if (config.description !== undefined && config.description !== null) {
    html = upsertMeta(html, "name", "description", config.description);
    html = upsertMeta(html, "property", "og:description", config.description);
    html = upsertMeta(html, "name", "twitter:description", config.description);
  }
  if (config.robots !== undefined && config.robots !== null) {
    html = upsertMeta(html, "name", "robots", config.robots);
  }
  if (config.image !== undefined && config.image !== null) {
    html = upsertMeta(html, "property", "og:image", config.image);
    html = upsertMeta(html, "name", "twitter:image", config.image);
  }
  if (config.imageAlt !== undefined && config.imageAlt !== null) {
    html = upsertMeta(html, "property", "og:image:alt", config.imageAlt);
    html = upsertMeta(html, "name", "twitter:image:alt", config.imageAlt);
  }

  let canonical = config.canonical ?? null;
  if (
    canonical !== null &&
    siteUrl &&
    typeof canonical === "string" &&
    canonical.startsWith("/") &&
    !canonical.startsWith("//")
  ) {
    canonical = `${siteUrl}${canonical.replace(/^\/+/, "")}`;
  }
  if (canonical === null && siteUrl) {
    canonical = siteUrlFor(siteUrl, normalizedPath);
  }
  if (canonical !== null && canonical !== undefined) {
    html = upsertCanonical(html, canonical);
    html = upsertMeta(html, "property", "og:url", canonical);
    html = upsertMeta(html, "name", "twitter:url", canonical);
  }

  const depth =
    normalizedPath === "/"
      ? 0
      : normalizedPath.split("/").filter(Boolean).length;
  if (depth > 0) html = upsertBase(html, "../".repeat(depth));

  if (config.body !== undefined) html = replaceRootBody(html, config.body);
  if (siteUrl) html = absoluteShareTags(html, siteUrl);
  return html;
};

/**
 * Reads the project's `seo` block from `fletbox.config.json`.
 *
 * @param {string} projectRoot - Absolute path to the project root.
 * @returns {{lang?: string, locale?: string, routes: Array<Object>}}
 */
export const readSeoConfig = (projectRoot) => {
  let config = {};
  try {
    config = JSON.parse(
      fs.readFileSync(path.join(projectRoot, "fletbox.config.json"), "utf8"),
    );
  } catch {
    config = {};
  }
  const seo = config && typeof config.seo === "object" && config.seo ? config.seo : {};
  return {
    lang: typeof seo.lang === "string" ? seo.lang : undefined,
    locale: typeof seo.locale === "string" ? seo.locale : undefined,
    routes: Array.isArray(seo.prerender) ? seo.prerender : [],
  };
};

/**
 * Writes the configured public route pages, applies shell language/locale
 * defaults and, when a site URL is known, writes `sitemap.xml`.
 *
 * @param {string} targetDir - Absolute path to the built bundle directory.
 * @param {Object} [options={}] - `{ routes?, siteUrl?, lang?, locale? }`.
 * @returns {{pages: string[], skipped: Array<{path:*, reason: string}>, sitemap: boolean}}
 */
export const writePrerenderedRoutes = (targetDir, options = {}) => {
  const rootDir = path.resolve(targetDir);
  const indexPath = path.join(rootDir, "index.html");
  const result = { pages: [], skipped: [], sitemap: false };
  if (!fs.existsSync(indexPath)) return result;

  const routes = Array.isArray(options.routes) ? options.routes : [];
  const siteUrl = normalizeSiteUrl(options.siteUrl);
  const originalShell = fs.readFileSync(indexPath, "utf8");
  let shell = originalShell;

  if (options.lang !== undefined && options.lang !== null) {
    shell = upsertLang(shell, options.lang);
  }
  if (
    options.locale !== undefined &&
    options.locale !== null &&
    String(options.locale).trim()
  ) {
    shell = upsertMeta(
      shell,
      "property",
      "og:locale",
      normalizeLocale(options.locale),
    );
  }

  const validRoutes = [];
  const seen = new Set();
  for (const route of routes) {
    if (!route || typeof route !== "object" || Array.isArray(route)) {
      result.skipped.push({ path: route, reason: "route must be an object" });
      continue;
    }
    const normalized = normalizeRoutePath(route.path);
    if (!normalized) {
      result.skipped.push({ path: route.path, reason: "unsafe or invalid path" });
      continue;
    }
    if (seen.has(normalized)) {
      result.skipped.push({ path: route.path, reason: "duplicate path" });
      continue;
    }
    seen.add(normalized);
    validRoutes.push({ ...route, path: normalized });
  }

  const rootRoute = validRoutes.find((route) => route.path === "/");
  if (rootRoute) {
    shell = renderSeoShell(shell, rootRoute, { ...options, siteUrl });
  }
  if (shell !== originalShell) fs.writeFileSync(indexPath, shell);

  for (const route of validRoutes) {
    if (route.path === "/") {
      result.pages.push("/");
      continue;
    }
    const segments = route.path.split("/").filter(Boolean);
    const outDir = path.resolve(rootDir, ...segments);
    const outFile = path.join(outDir, "index.html");
    if (!outFile.startsWith(rootDir + path.sep)) {
      result.skipped.push({ path: route.path, reason: "path escapes target" });
      continue;
    }
    const page = renderSeoShell(shell, route, { ...options, siteUrl });
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(outFile, page);
    result.pages.push(route.path);
  }

  if (siteUrl && validRoutes.length) {
    const paths = ["/"];
    for (const route of validRoutes) {
      if (!paths.includes(route.path)) paths.push(route.path);
    }
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...paths.map(
        (routePath) =>
          `  <url><loc>${escapeXml(siteUrlFor(siteUrl, routePath))}</loc></url>`,
      ),
      "</urlset>",
      "",
    ].join("\n");
    fs.writeFileSync(path.join(rootDir, "sitemap.xml"), xml);
    result.sitemap = true;
  }

  return result;
};
