# Roadmap — Production-scale hardening

> Historical batch log (1–405) is archived at [docs/history/ROADMAP-batches-1-405.md](docs/history/ROADMAP-batches-1-405.md).
> It is closed: every objective in it is implemented and covered by gates.

**Branch:** `features` · **Base:** `23d289e` · **Constraint:** local only, no push.
**Baseline:** 123 widgets, 59 tools, 11 browser harnesses, `1548 OK · 0 fallos`, `npm test` exit 0.

## Production-scale plan

Each batch follows the same loop: guard red first → implement → run the gates → fix any red → record evidence → local commit. An item is checked only when its guard is green and full `npm test` passes.

### Batch 406 — Error observability for production
- [x] Breadcrumbs of the last interactions/events attached to every journal entry and Markdown report.
- [x] Session persistence of the error journal (survives reload; private-mode safe).
- [x] Guard: global error after a click carries the click breadcrumb; reloaded module instance restores the journal.
  - Evidence: red first `29 OK · 3 FALLOS` → green `32 OK`; full browser `1529 OK · 0 fallos`; `npm test` exit 0; bundle baseline accepted (+1,106 B).

### Batch 407 — Reactive i18n
- [x] `createI18n` exposes reactive locale subscription and widgets/props can bind translations live:
  `subscribe(listener)`, `live(key, params)`, repeat-`setLocale` no-op, `setMessages` notifies,
  and the widget factory binds any reactive carrying `_subscribe` surgically (with the same
  structural-refresh path when a live value is coerced inside a component render).
- [x] Fixed the binding loss found while testing: a state-bound prop only received its first
  surgical update because the dispatcher's resolved value looked like a plain prop to
  `bindReactiveProps`; state patches now preserve the binding (`keepBindings`).
- [x] Guard: switching locale updates a mounted text without rebuilding the app manually;
  repeated state updates keep landing surgically.
  - Evidence: red first `689 OK · 4 FALLOS` → regression `693 OK`; full browser `1533 OK · 0 fallos`;
  `npm test` exit 0; bundle baseline accepted (+1,325 B).

### Batch 408 — Derived state and surgical rendering
- [x] Computed state bindings with automatic dependency tracking and memoization:
  `computed(key, compute)` collects state keys and nested live values read inside
  `compute`, re-subscribes when a branch changes, recomputes once per dependency
  change and only notifies on an `Object.is` change; `clearComputed(key)` disposes.
  Reuses the live-value binding and structural-refresh protocol from batch 407.
- [x] Guard: derived value updates only dependent widgets and does not re-render the app
  when bound directly; equal results notify nobody; chained derived values follow their
  dependencies; structural reads re-render once.
  - Evidence: red first `693 OK · 4 FALLOS` → regression `697 OK`; full browser `1537 OK · 0 fallos`;
  `npm test` exit 0 (helper/skill count updated to 183); bundle baseline accepted (+1,736 B framework).

### Batch 409 — Bundle scale and lazy routes
- [x] Subpath exports / explicit side-effect metadata: `flet-box/widgets`, `/tools`,
  `/navigations`, `/widget-factory`, `/utils`, `/animations`, `/services`, `/core`
  export real module barrels with types, and `package.json` lists the seven
  modules with import-time effects in `sideEffects`; guarded by
  `scripts/check-package-exports.mjs` (red first: 8 missing exports, no sideEffects).
- [x] Route-level lazy loading: `lazyRoute(loader, options?)` loads on first visit,
  caches the resolved default export, paints an accessible loading status, records
  loader failures in the error journal and discards stale results after navigation;
  nested layouts wrap lazy leaves. Inline dynamic imports stay in the single OTA
  bundle (esbuild without splitting).
- [x] Guard: a lazy route loads on demand, mounts on resolve and caches; a stale load
  cannot overwrite a later route.
  - Evidence: red first `697 OK · 2 FALLOS` → regression `699 OK`; full browser
  `1539 OK · 0 fallos`; `npm test` exit 0; bundle baseline accepted (framework
  +1,977 B, demo −6,927 B after sideEffects tree-shaking).

### Batch 410 — SSR/prerender and SEO strategy
- [x] Documented and enforced boundary: static prerender/shell metadata for public pages, with a clear guard/fallback for deep links and locale/meta.
  - Shell template escapes app name/metadata (`escapeHtmlAttr`), carries robots, og:locale and `lang`/`locale` options; `fletbox.config.json` gains a `seo` block (`lang`, `locale`, `prerender`).
  - `bin/utils/seo.js` (`renderSeoShell`, `writePrerenderedRoutes`, `readSeoConfig`, `normalizeRoutePath`) writes per-route `<route>/index.html` with escaped title/description/fallback body, depth-relative `<base>`, canonical/og/twitter URLs, and `sitemap.xml` when the site URL is known; unsafe paths are skipped.
  - `src/utils/documentMeta.js` (`setDocumentMeta`) is the runtime half: route `meta` applied by `Scaffold.updateBody`, omitted fields restore the boot baseline, SSR/Node no-op. Exported in `src/index.js`/`src/index.d.ts`/`src/utils/index.js`.
  - Docs: `docs/guides/seo.md` + router guide section; snippet coverage updated + regenerated.
- [x] Guard: generated public shell contains SEO/meta and deep-link fallback.
  - `scripts/check-seo-shell.mjs` wired into `npm test`: shell tags/escaping, config seo block, prerendered pages, base rewriting, sitemap, path-traversal rejection, byte-identical 404 fallback, Node no-op for `setDocumentMeta`.
  - Range guards in `tests/regression.test.js`: red first `699 OK · 2 FALLOS` → `701 OK`; full browser suite `1541 OK · 0 fallos`; `npm test` exit 0; bundle baseline accepted (framework +2,918 B, new `documentMeta.js`).

### Batch 411 — Security and platform quality
- [x] Security guide + CSP/Trusted Types-safe helpers and sanitizer contract; automated guard for escaping surfaces.
  - One URL policy (`isDangerousUrl`) in `src/helpers/url.js`; one HTML sanitizer (`sanitizeHtml`, quote-aware DOM walk plus a quote-aware regex fallback) in `src/utils/sanitize.js`; one HTML sink with Trusted Types (`setHtml`, `setSafeHtml`, `toTrustedHtml`, `clearElement`, policy name `fletbox`) in `src/utils/trustedTypes.js`; CSP helper (`DEFAULT_CSP`, `recommendedCsp`, `serializeCsp`, `cspMetaTag`) in `src/utils/csp.js` (re-exported by `bin/utils/csp.js`).
  - Widgets and roots no longer assign `innerHTML`: clears go through `replaceChildren()`, generated HTML writes go through `setHtml`, Markdown uses the shared sanitizer (local copies removed). All new names are exported in `src/index.js`/`src/utils/index.js`/`src/index.d.ts`, documented in `docs/guides/security.md` and covered by a snippet + regeneration.
  - Guard: `scripts/check-security-contract.mjs` (URL policy, sanitizer strip/neutralise, Trusted Types sink, CSP options/serialization/meta escaping, one HTML sink in `src/`, no eval/`new Function`/`document.write`/`insertAdjacentHTML`) wired into `npm test`; range guards in `tests/regression.test.js`.
- [x] Platform quality evidence: browser matrix notes (Chrome/Firefox/WebKit), optional WebKit runner, and visual coverage beyond the gallery.
  - `scripts/run-browser-tests.mjs` accepts `--webkit`: Playwright WebKit when the package is installed, else Safari's `safaridriver`; missing drivers print SKIPPED with the enabling command and exit 0.
  - `docs/guides/compatibility.md` and `docs/guides/testing.md` document the Chrome/Firefox/WebKit matrix and the flags; `docs/guides/security.md` documents the CSP helper, Trusted Types policy and escaping surface.
  - Visual coverage beyond the gallery: `tests/visual-surfaces.html` (Alert info/error, Markdown, DataTable, NumberInput, EmptyState, IconButton, Spinner, Toggle) with the shared measurement module `tests/visualMeasure.js`; `scripts/check-visual.mjs` measures the gallery and the surfaces in both themes; baseline `scripts/visual-baseline.json` regenerated (34 widgets per theme: 25 gallery + 9 surfaces).

### Batch 412 — Devtools and DX for large teams
- [x] Runtime state/render inspector helpers (dev-only) and a production diagnostics report.
  - `src/core/inspector.js`: explicit opt-in (`createInspector({ enabled: true })`; the default is inert and touches no DOM), a live tree from the mounted DOM with clipped props, stable ids, search/inspect/renders/errors, Copy JSON/export, close/dispose, and a shadow-DOM panel built from DOM nodes (no second `innerHTML`) using the shared `trapFocus`. SSR-safe, no module-scope DOM access.
  - `src/core/diagnostics.js`: a safe production report (framework/runtime/capabilities/performance/errors) with no app state, DOM references or arbitrary globals; default redaction of bearer tokens and key/secret values, with explicit `includeContext` / `redact: false` opt-ins; download/copy transports that return a result instead of throwing; Node returns `not-in-browser` instead of throwing.
  - Exports in `src/index.js`/`src/core/index.js`, `Inspector*`/`Diagnostics*` types, `docs/guides/devtools.md` + index entry, a `createModule.devtools` snippet (1536 total), and `scripts/check-devtools-contract.mjs` wired into `npm test`; the panel uses DOM nodes and the shared focus scope so the security/a11y gates hold.
  - Evidence: red first `704 OK · 4 FALLOS` (missing exports + clipboard stub) → green `708 OK`; `npm test` exit 0 / 0 ❌ with the bundle baseline updated (framework 833,184 B raw / 262,280 gzip / 216,240 brotli; inspector +10,788, diagnostics +4,803; demo 182,429 / 51,634 / 44,539); full browser `1548 OK · 0 fallos`; check-devtools-contract green; snippets 1536 / 0 findings; visual 34 widgets per theme OK. The Slider unmount guard was hardened to compare a fresh post-unmount rAF baseline (it still fails when a loop doubles the rate). Follow-up: the AnimatedSwitcher scale-transition guard now samples real mid-out/mid-in frames (duration 400 / reverseDuration 800) instead of fixed delays.
- [x] Cleanup of archived roadmap references and final full-suite evidence.
  - The open plan now closes 412 with the guide index entry, the contract gate and the suite evidence; the historical archive remains intact and no stale open item is left for this batch.

### Batch 413 — JSON transpiler
- [x] Declarative JSON UI transpiler (`bin/utils/transpileFletBox.mjs`, CLI `flet-box transpile <file.json>` via `bin/commands/transpile.js`): validates widget types/props against the FletBox registry and emits `Widget({ ... })` calls.
  - Evidence: red first (missing module) → `node scripts/check-transpile-contract.mjs` green; valid fixture emits the expected import + calls; unknown widget/prop rejected; the contract also exercises the CLI.
  - Scope: only the declarative JSON subset (`{ root: { type, props, children } }`). Arbitrary source languages are out of scope (see `docs/plans/transpile-to-fletbox.md`).

### Batch 414 — Team plan + origin adapters
- [x] Team playbook (RAG + skills + work items + gates) and staged transcode plan (`docs/plans/team-transcode-to-fletbox.md`), guide `docs/guides/transcode-to-fletbox.md`.
  - [x] Origin adapters (`bin/utils/transcodeMap.mjs`) for Flet / Flutter / React / Kotlin / Swift → FletBox IR; `transpileUi(definition, { from, map })` and CLI `--from` / `--map`.
  - Evidence: red first (`ERR_MODULE_NOT_FOUND` in `scripts/check-transcode-contract.mjs`) → green (5 origins, mapped props, unmapped widget/prop rejection, CLI `--from flet`); contract wired into `npm test`.
  - Scope: declarative JSON UI trees only. APK bytecode / arbitrary source language automatic transcoding remains out of scope by design (documented in the plan and guide).

### Batch 415 — Flet/Python source adapter
- [x] Real source-text adapter: `bin/utils/parseFletSource.mjs` parses `ft.<Widget>(...)` and `page.add(...)` from `.py` files into the FletBox IR, reusing `toIr(..., "flet")` for registry validation; `on_*` handlers and opaque Python expressions become named `NOTE: TODO:` findings, never invented JS.
  - CLI: `flet-box transpile main.py --from flet-py` (auto-detected for `.py`).
  - Evidence: red first (`ERR_MODULE_NOT_FOUND` in `scripts/check-flet-source-contract.mjs`) → green; emitted code passes `flet-box check-api`; guard wired into `npm test`.

### Batch 418 — Kotlin/SwiftUI source adapters + APK extraction flow
- [x] Static Kotlin/Compose adapter: `bin/utils/parseKotlinSource.mjs` (`--from kotlin-compose`, `.kt/.kts`) → IR FletBox vía `toIr(..., "kotlin")`; handlers/lambdas/bindings como `NOTE: TODO`. Guard `scripts/check-kotlin-source-contract.mjs` (rojo primero) verde; salida pasa `check-api`.
- [x] Static SwiftUI adapter: `bin/utils/parseSwiftSource.mjs` (`--from swiftui`, `.swift`) → IR FletBox vía `toIr(..., "swift")`; handlers/bindings `$x` como `NOTE: TODO`. Guard `scripts/check-swift-source-contract.mjs` (rojo primero) verde; salida pasa `check-api`.
- [x] APK/binario (alcance aceptado: extracción externa + UI declarativa): guard ejecutable `scripts/check-apk-extraction-contract.mjs` con fixture IR extraída + CLI transpile + `check-api`; lo no mapeado queda como TODO explícito.
  - Evidence: guards rojo primero (ERR_MODULE_NOT_FOUND) → verdes; `npm test` EXIT 0 (stash limpio); browser `1549 OK · 0 fallos`.

### Batch 417 — Flutter/Dart source adapter
- [x] Static Flutter/Dart source adapter: `bin/utils/parseFlutterSource.mjs` parses `Widget(...)` constructors (child/children, literals, Text, InputDecoration hint, named handlers) into the FletBox IR via `toIr(..., "flutter")`; Dart handlers/unsupported expressions become `NOTE: TODO`.
  - CLI: `flet-box transpile screen.dart --from flutter-dart` (auto-detected for `.dart`).
  - Evidence: red first (`ERR_MODULE_NOT_FOUND`) → green; emitted code passes `flet-box check-api`; guard wired into `npm test`.

### Batch 416 — React/JSX source adapter
- [x] Static React/JSX source adapter: `bin/utils/parseReactSource.mjs` parses a JSX subset (tags, string/literal props, text children, fragments, named handlers) into the FletBox IR via `toIr(..., "react")`; JS handlers/unsupported expressions become `NOTE: TODO`, never invented JS.
  - CLI: `flet-box transpile App.jsx --from react-jsx` (auto-detected for `.jsx/.tsx`).
  - Evidence: red first (`ERR_MODULE_NOT_FOUND` in `scripts/check-react-source-contract.mjs`) → green; emitted code passes `flet-box check-api`; guard wired into `npm test`.

Status legend: [ ] pending · [~] in progress · [x] done (guard + suite evidence in commit).
