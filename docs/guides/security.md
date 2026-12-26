# Security and escaping

> **Level: Advanced.** This page is for shipping — skip it on a first read. It follows [SEO and prerendered public routes](seo.md) in the book's reading path.

FletBox builds real DOM nodes from flat props. Text is escaped when it is written as text, and only a few places write an HTML string. Those places are the entire escaping surface, and the helpers on this page are the one way to cross it.

## The escaping surface

| Surface | What it does | Where |
| --- | --- | --- |
| Text and props | A string prop becomes `textContent` / an attribute value, never markup. | `WidgetFactory` |
| `escapeHtml(text)` | Escapes `&`, `<`, `>`, `"` and `'` for a string that must be embedded in HTML. | `src/helpers/html.js` |
| `isDangerousUrl(value)` | Rejects `javascript:`, `vbscript:` and every `data:` URL except `data:image/`, after stripping whitespace and control characters. | `src/helpers/url.js` |
| `sanitizeHtml(html)` | Parses the markup and strips active content, event handlers, `srcdoc` and executable URLs (neutralised to `#`). | `src/utils/sanitize.js` |
| `setHtml(element, html)` / `setSafeHtml(element, html)` | The only HTML sink. `setSafeHtml` sanitizes first. | `src/utils/trustedTypes.js`, `src/utils/sanitize.js` |
| `clearElement(element)` | Empties an element with `replaceChildren()`, which is not an HTML sink. | `src/utils/trustedTypes.js` |

`setHtml` wraps its string in the framework's Trusted Types policy when the browser enforces Trusted Types, so a strict page does not need a second sink. Widgets clear and write through these helpers (Markdown, CodeViewer, CodeEditor, the roots), and no other module in `src/` assigns `innerHTML`.

## The sanitizer contract

`sanitizeHtml(html)` walks the parsed document with `DOMParser` in the browser:

- removes active elements: `script`, `style`, `iframe`, `frame`, `frameset`, `object`, `embed`, `link`, `meta`, `base`, `applet`;
- removes every `on*` attribute and `srcdoc`;
- neutralises `href`, `src`, `xlink:href`, `action`, `formaction`, `poster`, `background`, `cite` and `data` when `isDangerousUrl` says the value executes;
- neutralises any unsafe candidate in `srcset`;
- keeps benign markup and `data:image/` URLs (inline images are legitimate).

On hosts without `DOMParser` (Node, workers, tests) the same rules run on a quote-aware tag scanner: a `>` inside a quoted attribute cannot smuggle a handler past it.

`sanitizeHtml` is deliberately a small, fixed policy — it is **not** a full HTML sanitizer for arbitrary untrusted rich text. If an app renders untrusted HTML with tables, forms, SVG or MathML, sanitize it on the server or with a dedicated allow-list sanitizer, then pass the result through `setSafeHtml`.

### Markdown

`Markdown({ source })` calls `sanitizeHtml` on both the initial render and `updateContent`. `allowDangerousHtml: true` skips the sanitizer for content the app already trusts; never set it for user input.

### Writing an HTML string

```javascript
import { setHtml, setSafeHtml } from "flet-box";

// Framework-built HTML (already escaped with escapeHtml):
setHtml(container, "<strong>Ready</strong>");

// Untrusted HTML: sanitize in the same call:
setSafeHtml(container, "<img src=x onerror=alert(1)><b>Kept</b>");
```

If a widget only needs text, use `Text({ text })` or `element.textContent` — it never enters the HTML parser.

## Trusted Types

When a page enforces `require-trusted-types-for 'script'`, every `innerHTML` write must carry a TrustedHTML value. FletBox creates one policy named `fletbox` on demand:

```javascript
import { setHtml, toTrustedHtml, TRUSTED_TYPES_POLICY } from "flet-box";

// TRUSTED_TYPES_POLICY === "fletbox"
setHtml(container, "<span>Trusted</span>");
const trusted = toTrustedHtml("<span>Trusted</span>");
```

The policy passes the string through because widgets only hand `setHtml` markup they built with `escapeHtml`/`sanitizeHtml`. To enforce it, a CSP must allow the policy name: `trusted-types fletbox`.

## Content Security Policy

The policy is the value of the `Content-Security-Policy` HTTP header (or the equivalent meta tag). The helper builds a policy map, serializes it and renders a meta tag:

```javascript
import { recommendedCsp, serializeCsp, cspMetaTag } from "flet-box";

const policy = recommendedCsp({
  trustedTypes: true,
  extra: { "connect-src": ["https://api.example.com"] },
});

// HTTP header value:
const header = serializeCsp(policy);
// default-src 'self'; script-src 'self'; ...; require-trusted-types-for 'script'; trusted-types fletbox

// Static hosts that cannot set headers:
const meta = cspMetaTag(policy);
```

`recommendedCsp` starts from `DEFAULT_CSP`: scripts and assets from `'self'`, inline styles allowed (widgets write style attributes), images include `data:` and `blob:`, `object-src 'none'`, `frame-ancestors 'none'`. It never emits `'unsafe-eval'`. Options:

- `directives` — replace a directive (`{ "script-src": ["'self'"] }`);
- `extra` — append sources to a directive without duplicates;
- `nonce` — adds `'nonce-…'` to `script-src` and `style-src`;
- `trustedTypes` — adds `require-trusted-types-for 'script'` and `trusted-types fletbox`;
- `reportUri` — adds `report-uri`.

The generated `index.html` registers the service worker with a small inline script. `script-src 'self'` blocks inline scripts, so when you enforce a CSP either give that script a hash/nonce or move it to an external file — or keep `'self'` and check the console for a blocked registration before shipping. Inline event handlers are never needed: FletBox attaches handlers through the DOM.

## Checklist

- User text goes into `Text`/`textContent`, not into an HTML string.
- Any HTML string crosses `sanitizeHtml` or is built with `escapeHtml` from a trusted constant.
- URLs that came from input pass `isDangerousUrl` before reaching `href`/`src`.
- No widget code assigns `innerHTML` directly; use `setHtml` / `setSafeHtml`.
- A CSP ships with the bundle, with `trustedTypes: true` when the app is ready for the policy.
- `npm test` runs the escaping-surface guard (`scripts/check-security-contract.mjs`) and the browser guards in `tests/regression.test.js`.

---

## Continue reading

- **Previous:** [SEO and prerendered public routes](seo.md)
- **Next:** [Minify and protect a FletBox build](minification-and-protection.md)
- **Index:** [Guides index](README.md) · [The FletBox Book](../README.md)
