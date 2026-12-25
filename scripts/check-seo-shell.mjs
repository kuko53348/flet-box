#!/usr/bin/env node
/**
 * @file check-seo-shell.mjs
 * @description
 * Contract for the static public shell, route metadata and prerendered pages.
 *
 * Search engines and social scrapers read the HTML before any script runs, so
 * the shell itself has to carry the metadata and a per-route page has to carry
 * the route's own title, locale and fallback content. Two silent failures are
 * what this guard exists for: a shell that promises tags it never writes, and
 * a prerendered page that either breaks relative asset URLs on a deep link or
 * lets a route's text escape into markup.
 *
 * Running: node scripts/check-seo-shell.mjs
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fletboxConfig, indexHtml } from "../bin/utils/templates.js";
import { writeSpaFallback } from "../bin/utils/pwaShell.js";
import { renderSeoShell, writePrerenderedRoutes } from "../bin/utils/seo.js";
import { setDocumentMeta } from "../src/utils/documentMeta.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;
const check = (label, cond, detail = "") => {
  if (cond) console.log(`✅ ${label}`);
  else {
    failures += 1;
    console.log(`❌ ${label}${detail ? `\n     ${detail}` : ""}`);
  }
};
const metaContent = (html, attr, key) => {
  const tag = html
    .match(/<meta\b[^>]*>/gi)
    ?.find((candidate) => new RegExp(`\\b${attr}\\s*=\\s*["']${key}["']`, "i").test(candidate));
  return tag?.match(/\bcontent\s*=\s*(["'])([\s\S]*?)\1/i)?.[2] ?? null;
};
const canonicalHref = (html) => {
  const link = html.match(/<link\b[^>]*\brel\s*=\s*["']canonical["'][^>]*>/i)?.[0] ?? "";
  return link.match(/\bhref\s*=\s*(["'])([\s\S]*?)\1/i)?.[2] ?? null;
};
const baseHref = (html) =>
  html.match(/<base\b[^>]*>/i)?.[0]?.match(/\bhref\s*=\s*(["'])([\s\S]*?)\1/i)?.[2] ?? null;
const rootInner = (html) =>
  html.match(/<div\b[^>]*\bid\s*=\s*["']root["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? null;

// ---- Shell template carries every static SEO surface ----------------------
const shell = indexHtml('Demo "App" <x>', {
  lang: "es-CL",
  locale: "es_CL",
  description: "Plans & prices",
});
check("the shell declares the page language", /<html\b[^>]*\blang\s*=\s*["']es-CL["']/i.test(shell), shell.slice(0, 120));
check("the title escapes the app name", shell.includes('<title>Demo &quot;App&quot; &lt;x&gt;</title>'), shell.match(/<title>[\s\S]*?<\/title>/)?.[0]);
check("raw markup from the app name never reaches the head", !shell.includes("<x>"), "an unescaped app name made it into the document");
check(
  "the description meta escapes its content",
  metaContent(shell, "name", "description") === "Plans &amp; prices",
  String(metaContent(shell, "name", "description")),
);
check("the shell declares index,follow", metaContent(shell, "name", "robots") === "index,follow", String(metaContent(shell, "name", "robots")));
check("the shell declares an Open Graph locale", metaContent(shell, "property", "og:locale") === "es_CL", String(metaContent(shell, "property", "og:locale")));
check("the shell keeps required mobile viewport", /name=["']viewport["'][^>]*viewport-fit=cover/i.test(shell), "viewport meta missing");
check("the shell keeps charset, manifest, icon and apple-touch-icon", /<meta charset=["']UTF-8["']>/i.test(shell) && /rel=["']manifest["']/i.test(shell) && /rel=["']apple-touch-icon["']/i.test(shell) && /rel=["']icon["']/i.test(shell), "a required shell link is missing");
check("the shell keeps its theme color", metaContent(shell, "name", "theme-color") !== null, "theme-color meta missing");
for (const key of ["og:title", "og:description", "og:url", "og:image"]) {
  check(`the shell carries ${key}`, metaContent(shell, "property", key) !== null, "missing");
}
for (const key of ["twitter:card", "twitter:title", "twitter:description", "twitter:url", "twitter:image"]) {
  check(`the shell carries ${key}`, metaContent(shell, "name", key) !== null, "missing");
}
check(
  "the shell's default share image is the relative icon the app ships",
  metaContent(shell, "property", "og:image") === "./src/assets/icon-512.png",
  String(metaContent(shell, "property", "og:image")),
);

// ---- Project config exposes the SEO boundary ------------------------------
const config = JSON.parse(fletboxConfig());
check("fletbox.config.json carries a seo block", config.seo && typeof config.seo === "object", JSON.stringify(config));
check("the generated seo block names lang and locale defaults", config.seo?.lang === "en" && config.seo?.locale === "en_US", JSON.stringify(config.seo));
check("the generated seo block declares an empty prerender list", Array.isArray(config.seo?.prerender) && config.seo.prerender.length === 0, JSON.stringify(config.seo));
check("the generated config still carries update settings", Boolean(config.update?.url), JSON.stringify(config.update));

// ---- The runtime half stays safe where there is no DOM --------------------
check(
  "setDocumentMeta is a no-op outside the DOM (SSR/Node boundary)",
  typeof setDocumentMeta === "function" &&
    Object.keys(setDocumentMeta({ title: "No DOM here", lang: "es" })).length === 0,
  "setDocumentMeta touched document state without a document",
);

// ---- Prerendered pages, sitemap and deep-link fallback --------------------
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), "fletbox-seo-"));
try {
  fs.writeFileSync(path.join(fixture, "index.html"), indexHtml("Demo"));
  const result = writePrerenderedRoutes(fixture, {
    lang: "es-CL",
    locale: "es_CL",
    siteUrl: "https://example.com/app/",
    routes: [
      {
        path: "/pricing",
        title: 'Pricing & "Plans"',
        description: "Plans <b>",
        lang: "es-CL",
        locale: "es-CL",
        body: "Plans from <script>alert(1)</script>",
      },
      { path: "/docs/guide", title: "Guide", body: "Guide body" },
      { path: "/../escape" },
      { path: "/a?b=1" },
      { path: "//evil.com" },
      "not-an-object",
    ],
  });

  check(
    "only safe non-root routes are prerendered",
    JSON.stringify(result.pages) === JSON.stringify(["/pricing", "/docs/guide"]),
    JSON.stringify(result.pages),
  );
  check("unsafe and malformed routes are skipped, not written", result.skipped.length === 4, JSON.stringify(result.skipped));

  const pricingFile = path.join(fixture, "pricing", "index.html");
  const guideFile = path.join(fixture, "docs", "guide", "index.html");
  check("a prerendered route gets its own directory and index.html", fs.existsSync(pricingFile) && fs.existsSync(guideFile), "missing route page");
  const pricing = fs.existsSync(pricingFile) ? fs.readFileSync(pricingFile, "utf8") : "";
  const guide = fs.existsSync(guideFile) ? fs.readFileSync(guideFile, "utf8") : "";
  check("the route page carries the route language", /<html\b[^>]*\blang\s*=\s*["']es-CL["']/i.test(pricing), pricing.slice(0, 120));
  check("the route title is escaped", pricing.includes('<title>Pricing &amp; &quot;Plans&quot;</title>'), pricing.match(/<title>[\s\S]*?<\/title>/)?.[0]);
  check("the route description is escaped", metaContent(pricing, "name", "description") === "Plans &lt;b&gt;", String(metaContent(pricing, "name", "description")));
  check("the route social title follows the title", metaContent(pricing, "property", "og:title") === "Pricing &amp; &quot;Plans&quot;", String(metaContent(pricing, "property", "og:title")));
  check("the route locale uses the Open Graph form", metaContent(pricing, "property", "og:locale") === "es_CL", String(metaContent(pricing, "property", "og:locale")));
  check("the canonical link is absolute at the route", canonicalHref(pricing) === "https://example.com/app/pricing", String(canonicalHref(pricing)));
  check("og:url points at the canonical route", metaContent(pricing, "property", "og:url") === "https://example.com/app/pricing", String(metaContent(pricing, "property", "og:url")));
  check("the share image is absolute on the built page", metaContent(pricing, "property", "og:image") === "https://example.com/app/src/assets/icon-512.png", String(metaContent(pricing, "property", "og:image")));
  check("a depth-1 page rewrites relative assets with base ../", baseHref(pricing) === "../", String(baseHref(pricing)));
  check("a depth-2 page rewrites relative assets with base ../../", baseHref(guide) === "../../", String(baseHref(guide)));
  check("the fallback body is escaped, not injected as markup", (rootInner(pricing) ?? "").includes("Plans from &lt;script&gt;alert(1)&lt;/script&gt;") && !(rootInner(pricing) ?? "").includes("<script>alert(1)</script>"), String(rootInner(pricing)));
  check("the app script still boots over the fallback body", /src=["'][^"']*app\.js["']/i.test(pricing), "module entry missing");
  check("the route page carries its fallback body", (rootInner(guide) ?? "").trim() === "Guide body", String(rootInner(guide)));

  const sitemapFile = path.join(fixture, "sitemap.xml");
  const sitemap = fs.existsSync(sitemapFile) ? fs.readFileSync(sitemapFile, "utf8") : "";
  check("a sitemap is written when a site URL is known", sitemap.startsWith("<?xml") && sitemap.includes("<urlset"), "missing sitemap");
  for (const loc of ["https://example.com/app/", "https://example.com/app/pricing", "https://example.com/app/docs/guide"]) {
    check(`sitemap lists ${loc}`, sitemap.includes(`<loc>${loc}</loc>`), sitemap.slice(0, 300));
  }
  check(
    "the root shell picks up the configured language and locale",
    fs.readFileSync(path.join(fixture, "index.html"), "utf8").includes('lang="es-CL"') &&
      metaContent(fs.readFileSync(path.join(fixture, "index.html"), "utf8"), "property", "og:locale") === "es_CL",
    "root shell not updated",
  );
  check(
    "a path traversal route writes nothing outside the bundle",
    !fs.existsSync(path.join(fixture, "..", "escape")) && !fs.existsSync(path.join(fixture, "escape")),
    "a route escaped the output folder",
  );

  check("the deep-link fallback is a byte-identical copy of the finished shell", writeSpaFallback(fixture) && fs.readFileSync(path.join(fixture, "404.html"), "utf8") === fs.readFileSync(path.join(fixture, "index.html"), "utf8"), "404.html does not match index.html");

  let threw = false;
  try {
    renderSeoShell(indexHtml("Demo"), { path: "/../escape" });
  } catch {
    threw = true;
  }
  check("renderSeoShell refuses an unsafe route path", threw, "it returned a page for /../escape");
} finally {
  fs.rmSync(fixture, { recursive: true, force: true });
}

const localFixture = fs.mkdtempSync(path.join(os.tmpdir(), "fletbox-seo-local-"));
try {
  fs.writeFileSync(path.join(localFixture, "index.html"), indexHtml("Demo"));
  const result = writePrerenderedRoutes(localFixture, {
    routes: [{ path: "/about", title: "About", canonical: "https://explicit.example/about" }],
  });
  const aboutFile = path.join(localFixture, "about", "index.html");
  const about = fs.existsSync(aboutFile) ? fs.readFileSync(aboutFile, "utf8") : "";
  check("without a site URL the page keeps its explicit canonical", canonicalHref(about) === "https://explicit.example/about", String(canonicalHref(about)));
  check("without a site URL no sitemap is invented", !fs.existsSync(path.join(localFixture, "sitemap.xml")) && result.sitemap === false, "sitemap written without a site URL");
  const empty = writePrerenderedRoutes(localFixture, {});
  check("missing prerender routes are a no-op", empty.pages.length === 0 && empty.skipped.length === 0 && empty.sitemap === false, JSON.stringify(empty));
} finally {
  fs.rmSync(localFixture, { recursive: true, force: true });
}

const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
check("npm test runs this guard", String(pkg.scripts?.test || "").includes("check-seo-shell.mjs"), "check-seo-shell.mjs is not wired into npm test");

if (failures) {
  console.error(`\n❌ ${failures} SEO shell check(s) failed`);
  process.exit(1);
}
console.log("\n✅ SEO shell, prerender metadata and deep-link fallback hold");
