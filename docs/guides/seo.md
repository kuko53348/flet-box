# SEO and prerendered public routes

FletBox renders on the client: the app boots from `src/app.js` and replaces
what is inside `#root`. Search engines and social scrapers that do not run the
bundle only read the HTML that the build wrote, so the framework draws one
clear boundary and enforces it with a gate:

- **The static shell** (`index.html`, copied to `404.html`) always carries the
  app's metadata — title, description, keywords, author, `robots`,
  `<html lang>`, `og:locale`, Open Graph and Twitter card tags, theme color
  and the PWA links. The app name is HTML-escaped, so a quote or a `<` in the
  name cannot break the head.
- **Per-route static pages** are opt-in, declared in `fletbox.config.json` under
  `seo.prerender`. Each gets its own `<route>/index.html` with its own title,
  description, locale, canonical URL and a plain-text fallback inside `#root`.
  The app still boots over it, so this is metadata and fallback content — not
  server-side widget rendering.
- **A sitemap** (`sitemap.xml`) is written when the bundle knows its site URL
  (`update.url` in `fletbox.config.json`, or the GitHub Pages URL derived from
  the project repository / git remote).

## Declaring public routes

```json
{
  "seo": {
    "lang": "es-CL",
    "locale": "es_CL",
    "prerender": [
      {
        "path": "/pricing",
        "title": "Planes y precios",
        "description": "Compara los planes mensuales y anuales.",
        "body": "Planes mensuales y anuales con facturacion en tu moneda."
      },
      {
        "path": "/blog/como-empezar",
        "title": "Como empezar",
        "description": "Guia paso a paso.",
        "image": "./assets/portada.jpg",
        "robots": "index,follow"
      }
    ]
  }
}
```

Each route accepts:

| Field | What it writes |
| --- | --- |
| `path` | Route path (`/pricing`, `/blog/como-empezar`). Unsafe paths (`..`, query, hash, `//`, backslash, encoded dots) are skipped. |
| `title` | `<title>`, `og:title`, `twitter:title`. |
| `description` | Meta description, `og:description`, `twitter:description`. |
| `lang` | `<html lang>` for the page (defaults to `seo.lang`). |
| `locale` | `og:locale`, written as `es_CL` (accepts `es-CL`). |
| `canonical` | Canonical URL; also `og:url` and `twitter:url`. Defaults to site origin + path when a site URL is known. |
| `image` | Social image; written to `og:image` and `twitter:image` and made absolute at the site origin. |
| `imageAlt` | Social image alt text; defaults to the route title when an image is set. |
| `robots` | Meta robots, e.g. `noindex,nofollow` for private screens. |
| `body` | Plain-text fallback placed inside `#root` (HTML-escaped, never injected as markup). |

The builder resolves every route from the finished, stamped shell, writes
`<route>/index.html`, adds a depth-relative `<base href="../">` (two parents at
depth 2) so `./src/app.js` and icons still resolve on a deep URL, and skips
duplicates and malformed entries instead of writing them. Paths are also
checked against the output directory so a route can never escape the bundle.
`flet-box build` prints the number of pages written and any skipped route.

## Runtime route metadata

A route can declare `meta` in its config (including `lazyRoute(loader, options)`):

```javascript
import { lazyRoute } from "flet-box";

const routes = {
  "/": HomeScreen,
  "/pricing": {
    body: PricingScreen,
    meta: {
      title: "Pricing",
      description: "Plans and pricing",
      lang: "es-CL",
      locale: "es_CL",
      canonical: "https://example.com/app/pricing",
    },
  },
  "/reports": lazyRoute(() => import("./screens/Reports.js"), {
    meta: { title: "Reports" },
  }),
};
```

When the route becomes current, the shell applies `meta` with
`setDocumentMeta()`: it updates `document.title`, `<html lang>`, the meta
description, `og:/`twitter:` titles, descriptions, locale and URLs, and
`<link rel="canonical">`, creating any missing tags. Fields a route omits
return to the boot baseline, so navigating from a titled route to a plain one
does not leave the old title in the tab or the share tags.

You can call `setDocumentMeta({ title, description, lang, locale, canonical, image })`
directly outside the router, for example when a screen's data arrives later.
All values are written through DOM attributes (no HTML parsing), so user data
stays text. In Node/SSR/test environments without `document` it is a no-op.

## Deep links and the fallback

- A static host answers an unknown deep link with `404.html`, which is a
  byte-identical copy of the finished shell, so the router sees the real path
  and renders the route.
- A prerendered route page is a real file at its path, so the host serves it
  directly even when it does not know about SPAs.
- A prerendered page's `<base href="../">` is what keeps relative asset
  references working at `/repo/pricing/`; without it the browser would look
  for `/repo/pricing/src/app.js`. The root shell stays host-agnostic.
- Share tags on prerendered pages are made absolute at the site origin; the
  source `index.html` in the project keeps relative paths so the same folder
  still runs on `:8000` and through a tunnel.

## What is checked

`node scripts/check-seo-shell.mjs` (part of `npm test`) proves the template
carries every required tag, escaping, prerender pages, base rewriting, sitemap,
deep-link fallback and path-traversal rejection. `tests/regression.test.js`
proves `setDocumentMeta()` and route `meta` in the browser against the real
scaffold.

## Common mistakes

- Expecting server-rendered widgets: prerender writes metadata and a text
  fallback, not an interactive DOM tree.
- Putting HTML in `body`: it is escaped on purpose. The app boots over `#root`.
- No `update.url`, repository or GitHub remote: the build cannot know the site
  origin, so no sitemap is written and canonicals stay absent unless a route
  declares one.
- Indexing private screens: declare `robots: "noindex,nofollow"` or keep them
  out of `seo.prerender`.

---

## Continue reading

- **Previous:** [Routing with FletBox](router.md)
- **Next:** [Minify and protect a FletBox build](minification-and-protection.md)
- **Index:** [Guides index](README.md) · [The FletBox Book](../README.md)
