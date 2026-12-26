# FletBox guides

This directory is the **conceptual index** of FletBox: how to build apps, set up workflows, and ship results. The guide pages sit inside the book's reading path (see [The FletBox Book](../README.md)); every guide links to its **Previous** and **Next**.

## The reading path

- **[Your first FletBox app, step by step](first-app.md)** — Chapter 0 · build a working todo app in 20 minutes (Beginner).
- **[State with `useState`](state.md)** — Chapter 9 · key-based RAM state plus subscribers.
- **[Routing with FletBox](router.md)** — Chapter 9 · fixed paths, dynamic parameters, queries, history, and route subscriptions.
- **[Frontend services](frontend-services.md)** — Chapter 9 · the practical walkthrough of the three storage layers (`RamStore`, `Session`, `Storage`) and the HTTP client.
- **[FletBox utilities](utilities.md)** — Chapter 10 · layout/theme/format helpers and validator tools.
- **[The CLI](../cli/README.md)** — Chapter 11 · create, run, and build projects with `flet-box`.
- **[Clean UI](clean-ui.md)** — Chapter 12 · the four skills `flet-box create`
  installs, the token scale, the numbered rules (00–24 enforced, 25–37 the
  visual atlas), and the `flet-box check-ui` gate that enforces them.
- **[Accessibility](accessibility.md)** — Chapter 13 · the focus ring, the
  keyboard pass over every press, the roles and states the widgets declare, and
  the overlays that hold the keyboard.
- **[Right-to-left](right-to-left.md)** — the `dir` attribute, the logical
  margin and padding props, and what flips (and what does not) under `rtl`.
- **[Theming and accent](theming.md)** — tokens and roles, light/dark, following the system, registering an accent, contrast and your own palette.
- **[Testing](testing.md)** — the commands, the regression harness helpers, why a guard is written red first, and where each kind of test belongs.
- **[Forms](forms.md)** — fields with their own validation, one-choice groups, submitting with a loading button, and the rules a form review keeps.
- **[Motion](motion.md)** — the one decision to move or not, the motion scale, entrances and exits, chains and springs, and what must never animate.
- **[Errors](errors.md)** — the boundary, the journal, the report modal, and the difference between an error and a toast.
- **[Internationalization](i18n.md)** — `createI18n`: a dictionary per locale,
  plural forms from `Intl.PluralRules`, `{name}` placeholders, switching
  language and formatting numbers and dates with it.
- **[Migrate an app to a newer FletBox](migration.md)** — Chapter 14 · what
  changed between releases, the "de X a Y" table, and the codemod that writes
  the new names for you.
- **[The AI toolkit](ai-toolkit.md)** — Chapter 15 · the map from a question to
  the command (`flet-box tools`), the per-file diagnosis (`flet-box report`), and
  the same tools over MCP stdio (`flet-box mcp`).
- **[On-device vision](vision.md)** — the `vision` seam: the app brings MediaPipe (or any `detectForVideo` runtime), FletBox runs the loop over a `Camera`.
- **[Reproducing shadcn/ui in FletBox](shadcn-parity.md)** — the flat-prop strategy, the complete shadcn component mapping and what is a direct widget, a prop or a composition.
- **[Widget structure](widget-structure.md)** — the canonical, modular shape every widget follows (and how new ones are added).

## Appendices (Advanced — for shipping)

- **[SEO and prerendered public routes](seo.md)** — static shell metadata, per-route prerender, sitemap, locale and deep-link fallback.
- **[Security and escaping](security.md)** — the escaping surfaces, sanitizer contract, Trusted Types sink and CSP helper.
- **[Devtools and diagnostics](devtools.md)** — the opt-in runtime inspector, the safe production report, redaction, and the gates that keep it honest.
- **[Transcode UIs to FletBox](transcode-to-fletbox.md)** — declarative JSON adapters for Flet, Flutter, React, Kotlin and Swift, the IR, CLI usage and honest limits.
- **[Minify and protect a FletBox build](minification-and-protection.md)** — smaller production bundles and code protection.
- **[Build FletBox for mobile and other platforms](mobile-and-platforms.md)** — package the same frontend for web, PWA, Android (Capacitor), and iOS.
- **[Compatibility and support](compatibility.md)** — what FletBox ships in, and the platform matrix.
- **[Add FletBox to an existing page](embedding.md)** — drop one widget into an existing HTML page without rewriting it.
- **[Ship updates without the store (OTA / online updates)](online-updates.md)** — publish once, then self-update the web bundle from GitHub on every release.

## Also worth reading

- [FletBox syntax philosophy](syntax-philosophy.md) — the ideas behind the syntax: build UIs with plain functions, friendly to Flet, React, and vanilla-JS habits.
- [Build your first FletBox app](app-templates.md) — complete app examples you can copy, run, and reshape.

## Where to go next

- [The FletBox Book](../README.md) — the front cover and full reading path.
- [Widget book](../widget/README.md) — every widget with props, methods, and examples.
- [Services index](../services/README.md) — the complete list of storage and HTTP helpers.
- [Tools index](../tools/README.md) — the pure helper functions.
- [CLI reference](../cli/README.md) — `create`, `dev`, `build`, and the rest of the command line.