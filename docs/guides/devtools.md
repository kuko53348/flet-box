# Devtools and diagnostics

FletBox ships two developer-facing tools: a **runtime inspector** for the mounted
widget tree (dev-only, opt-in) and a **diagnostics report** for production
support. They are deliberately separate: the inspector is a local debugging
surface, while the report is a safe snapshot that can be pasted into a ticket.

Both are inert until you ask for them. Nothing is auto-enabled, nothing is sent
anywhere, and nothing is written to storage.

## Runtime inspector

```js
import { createInspector } from "flet-box";

const inspector = createInspector({ enabled: true });
inspector.open();
```

`enabled: false` (the default) returns a disabled API: `snapshot()` is empty,
`open()` returns `{ ok: false, reason: "disabled" }`, and no DOM is touched. That
is the production default. To use the inspector, create it with `enabled: true`
and a root (defaults to `#root`):

```js
const inspector = createInspector({
  enabled: true,
  root: document.getElementById("root"),
});

const snapshot = inspector.snapshot();
console.log(snapshot.counts); // nodes, visible, byName
console.log(snapshot.tree); // the live tree, parents and children included

const node = inspector.snapshot().tree.find((item) => item.name === "Button");
inspector.inspect(node.id); // one node with its props
inspector.search("save"); // nodes whose name, text or props match
inspector.renders(); // full-render count and the last timestamps
inspector.errors(); // the error journal
inspector.copyJson(); // Promise<{ ok, method }>
inspector.exportJson(); // synchronous string
inspector.close(); // removes the panel
inspector.dispose(); // close and release the render subscription
```

The panel opens as a fixed, shadow-DOM panel on the right/bottom. It has a
search box, a tree, a details pane, Refresh, Copy JSON and Close. Escape closes
it; Tab is trapped inside while it is open. The panel only reads the app: it
does not re-render it, change props or keep a second tree in sync with a
second lifecycle. Full app renders update the counter; a manual Refresh (or the
automatic refresh after a full render) rebuilds the tree. Surgical updates are
visible on Refresh.

Each tree node carries:

- `id` — stable for the lifetime of the element, `w1`, `w2`, …
- `name` / `tag` — the framework widget name or the DOM tag
- `depth`, `parentId`, `path` — tree position
- `size`, `visible` — layout box and visibility
- `text` — collapsed text content (max 240 chars)
- `props` — the factory's current props, clipped (functions become
  `[function name]`, DOM nodes become `{node:div}`, long strings are cut at
  800 chars, nesting is capped, arrays/objects are capped)
- `children` — child nodes

The inspector is dev-only by convention and by default. Props can contain
application data (a token in a local dev build, a draft, a phone number), so do
not share a captured panel or its JSON from a machine that holds real user
data. The panel lives in a shadow root; the host is removed on close, and
`dispose()` releases the render subscription.

## Diagnostics

```js
import {
  getDiagnostics,
  diagnosticsJson,
  downloadDiagnostics,
  copyDiagnostics,
} from "flet-box";

const report = getDiagnostics();
console.log(report.health, report.errors.count, report.framework.version);

const json = diagnosticsJson();
await copyDiagnostics();
downloadDiagnostics();
```

`getDiagnostics()` returns a JSON-safe object with:

- `framework` — name and `FLETBOX_VERSION`
- `runtime` — platform (`web`/`capacitor` when detected), secure context,
  standalone, language, timezone, viewport/DPR
- `capabilities` — booleans for APIs the app may use (BarcodeDetector,
  DeviceMotion, notifications, service worker, Trusted Types, PerformanceObserver,
  clipboard, File System Access)
- `performance` — navigation timing, paint entries and long tasks (capped to the
  first 10), or `null` when disabled
- `errors` — count, first/last/recent summaries and `health`
- `health` — `"ok"`, `"errors"` or `"degraded"` (warnings without errors)
- `warnings` — optional sections that could not be read
- `generatedAt` and `schema`

It contains **no app state, no DOM references and no arbitrary globals**. Error
entries are reduced to id, time, name, message, phase, widget, event and source;
`stack`, `url`, `userAgent` and `breadcrumbs` are included only with
`includeContext: true`.

By default, messages are redacted for the shapes people paste:

- `Bearer <token>` → `Bearer [redacted]`
- `api_key`, `access_token`, `auth_token`, `password`, `secret`,
  `client_secret` followed by `:`/`=` and a value → `name=[redacted]`

Pass `redact: false` only when you own the report and need the raw text. Pass
`includeContext: true` when a developer needs the stack or breadcrumbs; still
review it before sharing.

```js
const support = getDiagnostics({ includeContext: true }); // stacks + breadcrumbs
const raw = getDiagnostics({ redact: false }); // explicit opt-out
const noPerf = getDiagnostics({ includePerformance: false });
```

In Node/SSR, `getDiagnostics()` returns `{ ok: false, reason: "not-in-browser" }`
instead of throwing; `diagnosticsJson()` stays valid JSON. `downloadDiagnostics()`
and `copyDiagnostics()` return a transport result (`ok`, `method`, `filename`,
`bytes`, or `error`) rather than throwing, so a blocked download or a missing
clipboard is a value the UI can show. `copyDiagnostics()` is async because the
Clipboard API is.

Both helpers are local: they do not upload, phone home or persist the report.
The app decides where it goes. If you attach it to a crash reporter, redact
first and get consent for context.

## Tests and gates

- `npm run test:browser regression` — the inspector panel, search, snapshot,
  redaction and download/copy guards.
- `node scripts/check-devtools-contract.mjs` — SSR behavior, export/schema
  agreement, declarations and docs, and the absence of module-scope DOM access.
- `npm test` — the full static gate, including the new contract check.

The inspector is a reading tool: keep it out of production bundles that ship to
users unless the app explicitly opts in, and keep the diagnostics report free
of context unless the support flow has earned it.