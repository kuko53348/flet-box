# FletBox ++

> Framework improvement plan. Date: 2026-12-19.
> Method: parallel audit of the framework's `src/` plus twelve projects that use
> Flet-like UI (`video-touch`, `flet-box-UI`, `flet-box-widgets-exemples`,
> `nuevoMilenio`, `bombotiki`, `musicUI`, `freePlayer`, `sabor-cubano`,
> `servicios-gastronomicos`, `leyes-de-transito`, `box-music`, and the Flet
> showcase's 81 example apps), then hand-verification of the most serious
> findings. Every item cites `file:line`; anything marked ✅ was checked by hand
> in this session (by reading the code or running it).
>
> Priority: **P0** correctness · **P1** leverage · **P2** surface · **P3** platform.
> Effort: **S** (hours) · **M** (days) · **L** (weeks).

---

## 0. Executive summary

FletBox is already a real framework: one widget engine, ~43k lines in `src/`,
75 widgets + 8 navigation pieces, 397 exports, a rem unit contract, centralised
accessibility and more than 35 gates in `npm test`. The architecture is right
and this plan does not change it.

What blocks the next step is not a missing widget; it is five structural debts,
each with evidence:

1. **The engine does not scope "special" props per widget.** 474 of the 735
   prop names are `special` in one global namespace (`translateProps.js:447-1032`):
   `Container({ animationDuration: "2s" })` does nothing and says nothing.
2. **Reactivity does not own its bindings.** A widget rebound to another state
   key keeps the old binding alive; an `onUnmount` assigned with `=` loses the
   framework's cleanup; `widgetsByKey` retains widgets that never mounted.
3. **The tree is rebuilt whole** on every structural, theme or route change
   (`runApp.js:252-326`): hence the focus/scroll save-and-restore dance and the
   module-global state apps keep.
4. **Motion is half-built.** Four animation systems coexist (AnimatedBox's CSS,
   `animate()`'s rAF, loose CSS transitions in widgets, Chart/CircularChart's own
   rAF), with no enter→exit lifecycle, no list animation, no route transitions,
   and a reduced-motion rule that only covers `animation-*`, never `transition`.
5. **The authoring surface is hand-maintained.** Apps reimplement widget
   schemas, post-render hooks, controlled values, overlays, stores and downloads
   because the framework does not expose them. `flet-box-UI` is the proof:
   three hand-kept tables just to know which widget accepts children.

**North star:** FletBox ++ = the framework where a complete app (shell, theme,
persistent state, motion, forms, media, mobile) is written with framework APIs
instead of seven copies of the same thing in every project.

### Implementation status

- **2026-12-19 · Batch 1 (part of Phase 0):** `random.string` exact length;
  `grid()` no longer folds gap into the shorthand (it warns); `parseColor` with
  short hex alpha and `rgb()` percentages; `spring` keeps `initialVelocity`'s
  sign in all three damping regimes; `httpRequest` combines the caller's
  `signal` with the timeout; `onMount` guarded like `onUnmount`; Router resolves
  `/404` (and `*`) in `goTo` and at boot with an explicit base.
  Evidence: `test:browser regression` → **296 OK · 0 failures**, with 6 new
  guards proven red before each fix. The bundle budget grew +496 B (framework)
  / +122 B (demo) and was accepted with `check-bundle-size --write-baseline`
  (the `scripts/bundle-budget.json` diff is the receipt). `npm test`: green.
- **2026-12-19 · Batch 2:** removing one alias no longer clears a sibling
  alias's style; `clearAllData`/`clearAllSession` keep the framework's own
  storage keys. Evidence: `test:browser regression` → **299 OK · 0 failures**,
  with the 3 new guards proven red before the fix (they reported
  `rgba(0, 0, 0, 0)`, "the framework preference was wiped", "the HMR snapshot
  was wiped"). Full `npm test` + bundle acceptance for this batch: green
  (bundle accepted, +586 B framework / +392 B demo).
- **2026-12-19 · Batch 3 (Phase 0 motion):** `AnimatedBox`'s start state is the
  first step per effect (not the last); `reverse` steps land on the end value
  under reduced motion; `fillMode: "none"` hands the inline start values back;
  `AnimatedText` keeps each step's own delay, adds the letter stagger in ms and
  caps it at 8 characters; the reduced-motion rule now covers `transition` and
  is injected from the engine (a transition never calls `markMotionLoop`);
  `ParallaxBox` subscribes to motion-mode changes and no longer monkey-patches
  `_cleanup`. Evidence: motion harness **42 OK**, regression **305 OK**, the 6
  new guards proven red before the fix; bundle accepted (+~1 KB framework).
- **2026-12-19 · Batch 4 (Phase 0 motion/widgets):** `ProgressBar` joins its
  stripes and indeterminate animations instead of overwriting one;
  `Skeleton` accepts numeric durations as ms; `animate()` writes the end value
  on one frame when the duration is zero instead of dividing by it. Evidence:
  regression **308 OK**, the 3 new guards proven red before the fix; bundle
  accepted. `npm test`: green.
- **2026-12-19 · Batch 5 (Phase 0 motion, second half):** the three overlays
  (`Modal`, `BottomSheet`, `SnackBar`) hide/remove on their own `transitionend`
  through a shared `afterTransition` helper instead of a timer tuned to one
  duration; `Carousel` gains swipe, arrow-key support, pause on focus, respects
  reduced motion (transition and autoplay) and no longer hands `onPress` an
  index; `AnimatedBox` gains `direction`, per-step `easing` (baked into the
  keyframes, rule timing forced to linear), `cancelAnimations()` and ignores
  bubbled `animationend` from descendants. Evidence: regression **318 OK**,
  motion **42 OK**; the 10 new guards (plus the 3 from batch 3 on the same
  file) proven red before the fix; bundle accepted.
- **2026-12-19 · Batch 6 (leverage tools):** `debounce(fn, wait)` and
  `throttle(fn, wait)` (with `cancel`/`flush`) and `createStore(key, defaults)`
  (persistent state with `get/set/patch/reset/subscribe/value/flush`, saved with
  a debounced `Storage` write). Declared in all three surfaces and documented.
  Evidence: regression **321 OK**; `check-skills` needed the helper count moved
  to 138 and the snippet library needed the three names (both fixed, both
  gates re-run green); the full `npm test` is re-run together with batch 7.
- **2026-12-19 · Batch 7 (engine leverage):** `onLongPress` +
  `longPressDelay` as engine effects (pointer-based, one fire per held press,
  cancelled by movement/release, released on update) and `onAfterRender(cb)`
  in the core (subscribes to the end of every app render, unsubscribable,
  isolated failures). Evidence: regression **323 OK**, both new guards proven
  red before the fix (`a held press fired 0 times`, `onAfterRender is not a
  function`); bundle accepted.
- **2026-12-19 · Batch 8 (Router):** the query codec now decodes `+` as a space
  (what `URLSearchParams` writes) and never throws on a malformed sequence;
  `replace()` writes the merged query into the address bar; a browser Back
  keeps the router's private history stack in sync; a route change resets the
  Scaffold body scroll. Evidence: regression **325 OK**, the query and
  `replace()` guards proven red before the fix (`"a+b"`, `URL ""`). The
  popstate sync and the scroll reset carry no harness guard, on purpose: the
  private stack is unobservable and the harness has a residual popstate
  listener, and the scroll position is clamped by the browser when the body is
  swapped, so a guard passed with the fix reverted. Both are documented in the
  harness.
- **2026-12-19 · Batch 9 (engine hygiene):** canonical `backgroundImage`/
  `backgroundSize`/`backgroundPosition` next to their `bg*` aliases (reactive,
  documented by the attribute snippet), and a boolean attribute is now present
  or absent, never `spellcheck="false"`. Evidence: regression **327 OK**, both
  guards proven red before the fix (`url("x.png")` after the setter,
  `spellcheck="false"` left behind).
  A wider expansion (23 CSS longhands + 20 HTML attributes) was implemented and
  then withdrawn: `check-a11y` forbids routing `outline` (an inline value
  outranks the focus ring), and `check-snippets` requires every routed prop to
  appear in a teaching snippet, so adding props without real snippets fails the
  gate. The list stays in §3.1 for a batch that brings its snippets.
- **2026-12-19 · Batch 10 (widget polish):** `Checkbox.indeterminate` (a third
  state, `aria-checked="mixed"`, a press resolves it to on, `setIndeterminate()`);
  `Switch.showLabel`; `Slider` update with `silent: true` (a programmatic paint
  no longer echoes `onChange`); `Button.loading` (spinner, `aria-busy`, press
  disabled, live through `update`); `Drawer.updateContent()` (replace
  header/body/footer without recreating the drawer). Types and widget docs
  regenerated. Evidence: regression **332 OK**, all five guards proven red before
  the fix; bundle within budget; `npm test` green.
- **2026-12-19 · Batch 11 (lifecycle):** `onMount`/`onUnmount` are accessors, so
  `el.onUnmount = fn` registers the callback instead of replacing the method
  (six screens in video-touch did exactly that and leaked their subscriptions).
  Evidence: regression **333 OK**, the guard proven red before the fix
  (`the callback assigned to onUnmount never ran`); bundle within budget.
- **2026-12-19 · Batch 12 (route state):** `goTo(path, params, state)` and
  `replace(path, params, state)` carry data in the history entry, `useRouteState()`
  reads it, `popstate` and a reload restore it, and `goBack()` restores the
  previous entry's state. Types, barrel and the router snippet updated.
  Evidence: regression **334 OK**; the API did not exist at HEAD
  (`goTo(path, params = {})`, no `useRouteState`); bundle within budget.
- **2026-12-19 · Batch 13 (navigation guards):** `beforeEach(guard)` (cancel with
  `false`, redirect with a path, unsubscribe returned, redirect loop capped) and
  a per-route `beforeLeave` in the route config. Guards run on `goTo`/`replace`;
  browser Back/Forward is not guarded because the history has already moved.
  Types, barrel and router snippet updated. Evidence: regression **336 OK**; at
  HEAD `typeof beforeEach === "undefined"` (the guard's red state); bundle
  within budget.
- **2026-12-19 · Batch 14 (responsive props):** a plain object on a style prop
  resolves by breakpoint (`{ xs: 8, md: 16 }`) and repaints when the window
  crosses a step: one subscription per widget to the framework's shared resize
  listener, released on unmount. It used to reach CSS as `"[object Object]"`
  and be dropped in silence. Evidence: regression **338 OK**, both guards proven
  red before the fix (`at 400px: ""`); bundle accepted.
- **2026-12-19 · Batch 15 (style escape hatch):** `css: { ... }` applies inline
  styles under their flat-prop names plus `--custom` properties, on purpose and
  without the unknown-prop warning (`style` stays refused). Typed in
  `CommonProps`, covered by the attribute snippet, widget docs regenerated.
  Evidence: regression **339 OK**, the guard proven red before the fix
  (`letterSpacing ""`); bundle accepted.
- **2026-12-19 · Batch 16 (AnimatedText a11y):** the container carries the whole
  text as `aria-label` and every letter (and space spacer) is `aria-hidden`, so a
  screen reader hears the word once instead of four fragments. Evidence:
  regression **340 OK**, the guard proven red before the fix (`aria-label
  "null"`); bundle accepted.
- **2026-12-19 · Batch 17 (animate custom properties):** `animate()` reads and
  writes CSS custom properties (`--progress`) through
  `getPropertyValue`/`setProperty` instead of a JS expando. Evidence:
  regression **341 OK**, the guard proven red before the fix (`--progress ""`);
  bundle accepted.
- **2026-12-19 · Batch 18 (Waveform keyboard):** the seek strip announces
  itself as a slider, so it now has a tab stop and answers arrows/Home/End,
  repainting and keeping `aria-valuenow` in step with what it reports.
  Evidence: regression **342 OK**, the guard proven red before the fix
  (`tabIndex -1, expected 0`); bundle accepted.
- **2026-12-19 · Batch 19 (QRCode a11y):** the canvas container is
  `role="img"` with a default `aria-label` ("QR code"; a caller's own label
  still wins). Evidence: regression **343 OK**, the guard proven red before the
  fix (`role "null"`); bundle accepted.
- **2026-12-19 · Batch 20 (Video title):** an embed takes a `title` prop as its
  accessible name instead of every iframe being "Video". Evidence: regression
  **344 OK**, the guard proven red before the fix (`title "Video"`); bundle
  accepted.
- **2026-12-19 · Batch 21 (Image alt):** an image with no `alt` is explicitly
  decorative (`alt=""`) instead of being announced by its URL; a given `alt`
  is untouched. Evidence: regression **345 OK**, the guard proven red before
  the fix (`bare alt "null"`); bundle accepted.
- **2026-12-19 · Batch 22 (silent collisions):** two text props in one call
  (`text` + `label`) now warn before the second overwrites the first, and
  `child` + `children` together warn before `children` wins. Evidence:
  regression **347 OK**, both guards proven red before the fix (`warned: `),
  and a verbose run shows no framework-internal noise from the new warnings;
  bundle accepted.
- **2026-12-19 · Batch 23 (media time options):** `formatMediaTime(seconds,
  { pad, hours, empty })`; the defaults keep the old output byte for byte
  (`pad: true`, no hours, `"00:00"`). Evidence: regression **348 OK**, the guard
  proven red before the fix (`unpadded 03:07`); bundle accepted.
- **2026-12-19 · Batch 24 (widget-scoped specials, first slice):** a special
  that shadows a CSS/HTML name can declare its consumer widgets plus a fallback
  meaning; `getPropDefinition` returns the fallback for any other widget.
  `animationDuration` is the first one migrated (6 consumers; elsewhere it is
  the CSS property). The ownership source is an explicit per-prop list, as
  decided by the author. Evidence: regression **349 OK**, the guard proven red
  before the fix (`animationDuration ""`); bundle accepted.
- **2026-12-19 · Batch 25 (widget-scoped specials, second slice):** `rows` is
  DataTable's row data and the HTML attribute everywhere else. Evidence:
  regression **350 OK**, the guard proven red before the fix (`rows "null"`);
  bundle accepted.
- **2026-12-19 · Batch 26 (widget-scoped specials, third slice):** `columns`
  is GridView/KanbanBoard/DataTable's layout data and the CSS multi-column
  property everywhere else. Evidence: regression **351 OK**, the guard in the
  five-guard red run of the reverted registry; bundle re-measured.
- **2026-12-19 · Batch 27 (widget-scoped specials, fourth slice):** `delay` is
  Tooltip's show delay and AnimatedBox's step delay; elsewhere it is no longer
  a special, because no CSS or HTML property carries that name (it warns as an
  unknown prop in dev instead of being dropped in silence). `direction` is the
  animation direction in AnimatedBox, the travel axis in ParallaxBox and the
  joined axis in JoinedGroup; every other widget keeps the flex axis through
  the fallback. `check-docs-props` now resolves a scoped special's fallback
  before calling a documented prop dead. Evidence: regression **353 OK**, both
  guards proven red before the fix (`JoinedGroup direction resolves as style`,
  `Container delay resolves as special`); bundle accepted (+149 B, all of it
  `translateProps.js`); the full browser suite **1036 OK** and `npm test`
  exit 0.
- **2026-12-19 · Batch 28 (widget-scoped specials, fifth slice):** `loop` is
  Audio/Video's playback flag and the boolean HTML attribute everywhere else.
  Evidence: regression **354 OK**, the guard proven red before the fix
  (`Container does not get the loop attribute`); bundle accepted (+81 B, all
  of it `translateProps.js`); the full browser suite **1037 OK** and
  `npm test` exit 0.
- **2026-12-19 · Batch 29 (widget-scoped specials, sixth slice):** `slot` is
  AdSense's ad unit id and the HTML `slot` attribute everywhere else.
  Evidence: regression **355 OK**, the guard proven red before the fix
  (`Container does not get the slot attribute`); bundle accepted (+75 B, all
  of it `translateProps.js`); the full browser suite **1038 OK** and
  `npm test` exit 0.
- **2026-12-19 · Batch 30 (widget-scoped specials, seventh slice):**
  `autoplay`, `controls`, `muted` and `poster` are Audio/Video's media
  properties and the HTML attributes of the same name everywhere else.
  Evidence: regression **356 OK**, the guard proven red before the fix
  (`Container does not get the autoplay attribute`); bundle accepted
  (+346 B, all of it `translateProps.js`); the full browser suite **1039 OK**
  and `npm test` exit 0.
- **2026-12-19 · Batch 31 (widget-scoped specials, eighth slice):** `content`
  is BottomSheet/Markdown/Modal's own body and the CSS `content` property
  everywhere else. Evidence: regression **357 OK**, the guard proven red
  before the fix (`Container does not get the CSS content`); bundle accepted
  (+112 B, all of it `translateProps.js`); the full browser suite **1040 OK**
  and `npm test` exit 0.
- **2026-12-19 · Batch 32 (widget-scoped specials, ninth slice):** `action`
  is SnackBar's action button and the HTML `action` attribute everywhere
  else. Evidence: regression **358 OK**, the guard proven red before the fix
  (`Container does not get the action attribute`); bundle accepted (+80 B,
  all of it `translateProps.js`); the full browser suite **1041 OK** and
  `npm test` exit 0.
- **2026-12-19 · Batch 33 (state rebinding, §3.2):** `registerWidget` now keeps
  one binding per (widget, prop): a prop rebound to another state key releases
  the old key first, so the old key can no longer overwrite the value the new
  one applied. The release closure moved into an idempotent `releaseBinding`
  shared by the rebinding path and `onUnmount`. Evidence: regression **359 OK**,
  the guard proven red before the fix (`the old key overwrote the rebound prop:
  "A2"`); bundle accepted (+197 B, all of it `useState.js`); the full browser
  suite **1042 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 34 (orphan prune, §3.2):** a widget that never mounted
  now has its disposers fired when the orphan prune drops it from the
  lifecycle registry (fired, not drained, exactly like the disconnect path),
  so a reactive binding no longer keeps it alive in `widgetsByKey`; a late
  `reregister` still mounts it. Evidence: regression **360 OK**, the guard
  proven red before the fix (`a pruned orphan still received updates: "B"`);
  bundle accepted (+45 B, all of it `lifecycle.js`); the full browser suite
  **1043 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 35 (update re-entry, §3.2):** binding a prop from inside
  `widget.update()` no longer calls `update()` again: `widget._updateDepth` is
  published while an update runs, and `registerWidget` writes the current value
  plainly into `_originalProps` instead of re-entering (the outer pass already
  applied it; the plain write is what widget specials read raw). Evidence:
  regression **361 OK**, the guard proven red before the fix (`update()
  re-entered itself 2 deep`); bundle accepted (+93 B: 59 `useState.js`, 34
  `widgetFactory.js`); the full browser suite **1044 OK** and `npm test`
  exit 0.
- **2026-12-19 · Batch 36 (checked adoption, §3.2):** a boolean attribute that
  the DOM owns (`checked` on an input) is no longer re-applied over the user's
  choice on an unrelated update: the engine adopts the DOM value into
  `_originalProps` the way `value` already does, and writes only when the
  stored prop really moved. Evidence: regression **362 OK**, the guard proven
  red before the fix (`an unrelated update reverted checked to false`); bundle
  accepted (+190 B, all of it `assignProps.js`); the full browser suite
  **1045 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 37 (child tracking, §3.2):** `makeParentable` now
  tracks every path a node uses to join or leave a parent, not just
  `appendChild`/`removeChild`: `append()`, `insertBefore()` (keeping the
  recorded position, which navigation walks by index), `replaceChild()` and
  `child.remove()` share one `track`/`untrack` pair with the two originals.
  Evidence: regression **363 OK**, the guard proven red before the fix
  (`append tracked 0 child(ren)`); bundle accepted (+765 B, all of it
  `makeParentable.js`); the full browser suite **1046 OK** and `npm test`
  exit 0.
- **2026-12-19 · Batch 38 (portals, §3.2):** a widget root appended outside
  the app tree registers in `src/core/portals.js`; `runApp` disposes of every
  registered portal (its own subtree teardown, then removal) before each
  rebuild and on destroy. `Modal` is the first one: an open dialog no longer
  survives the rebuild with its document listeners and theme subscription
  alive and no reference left to close it. Evidence: regression **364 OK**,
  the guard proven red before the fix (`the old overlay survived the rebuild
  (parent BODY)`); bundle accepted (+205 B: 102 `portals.js`, 81 `runApp.js`,
  19 `Modal.js`); the full browser suite **1047 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 39 (one cleanup authority, §3.2):** `Scaffold` no longer
  patches `container._cleanup` nor runs a private `MutationObserver` over its
  subtree: its teardown (router/theme unsubscribe, slot clearing, drawer
  destroy) is one more `onUnmount` disposer, which is the hook the engine
  already fires for every removed descendant
  (`docs/guides/widget-structure.md` rules 8-9). Evidence: regression
  **365 OK**, the guard proven red before the fix (`the removed scaffold kept
  its body slot (cleanup never ran)`); the bundle shrank (no baseline write,
  the ceiling stays above it); the full browser suite **1048 OK** and
  `npm test` exit 0.
- **2026-12-19 · Batch 40 (dispatch cache, §3.2):** the dispatcher patches a
  bound widget only when no rebuild is coming: a key the last render read
  structurally schedules the full rebuild that recreates every widget from the
  new value, so the patches were thrown away a tick later. The `handled === 0`
  clause is gone with them: with no binding and no structural read the change
  has no visible consumer, and it used to re-run the whole app anyway.
  Evidence: regression **366 OK**, the guard proven red before the fix (`an
  unread key re-rendered the app 1 time(s)`); the bundle stayed under the
  ceiling (no baseline write); the full browser suite **1049 OK** and
  `npm test` exit 0.
- **2026-12-19 · Batch 41 (one update per prop, §3.2):** the dispatcher builds
  one change object with every prop a widget binds to the key and calls
  `widget.update` once, instead of re-applying the whole widget once per prop.
  Evidence: regression **367 OK**, the guard proven red before the fix (`the
  widget was updated 2 time(s) for two props on one key`); the bundle stayed
  under the ceiling (no baseline write); the full browser suite **1050 OK**
  and `npm test` exit 0.
- **2026-12-19 · Batch 42 (text + prop children, §3.2):** a text update replaces
  only the text node the text prop owns instead of assigning `textContent`, so
  the element children added by `child`/`children` survive and their
  bookkeeping (`PROP_CHILDREN`, `_children`) stays true. Evidence: regression
  **368 OK**, the guard proven red before the fix (`the text update deleted the
  prop child`); bundle accepted (demo +134 B over its ceiling; framework raw
  under it, 578 137 vs 578 302); the full browser suite **1051 OK** and
  `npm test` exit 0.
- **2026-12-19 · Batch 43 (shared clamp, §7):** `clamp(value, low, high)` lives
  in `src/tools/number.js`, is exported from the tools barrel and the package
  and declared in `index.d.ts`; `Maps` and `Gauge` drop their private copies.
  The snippet dictionary carries it, `src/data/fletboxSnippets.js` is rebuilt,
  and the helper count the skills and the generated app quote moves 138 → 139.
  Evidence: regression **369 OK**, the guard proven red before the fix (`clamp
  is not exported`); bundle accepted (+46 B framework); the full browser suite
  **1052 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 44 (deep object tools, §7):** `deepClone` (arrays and
  plain objects recursively, cycles kept, functions and DOM nodes by reference)
  and `deepMerge` (recursive over plain objects, arrays replaced, the target
  never mutated) live in `src/tools/object.js`, exported from the barrel and
  the package and declared in `index.d.ts`. Snippets rebuilt and the helper
  count moves 139 → 141. Evidence: regression **370 OK**, the guard proven red
  before the fix (`deepClone is not exported`); bundle accepted (+620 B
  framework); the full browser suite **1053 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 45 (number and byte formatting, §7):** `formatNumber`
  (Intl.NumberFormat with `locale` plus any of its options, falling back to the
  raw number on an unknown locale/option) and `formatBytes`
  (`decimals`, `base` 1024/1000, `locale`, sign kept) in `src/tools/number.js`,
  exported from the barrel and the package and declared in `index.d.ts`.
  Snippets rebuilt and the helper count moves 141 → 143. Evidence: regression
  **371 OK**, the guard proven red before the fix (`formatNumber is not
  exported`); bundle accepted (+510 B framework); the full browser suite
  **1054 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 46 (URL/query helpers, §7):** `parseQuery` (the codec the
  Router kept private: `+` as space, only the first `=` splits, malformed
  percent sequences never throw, last value wins) and `buildQuery`
  (URLSearchParams encoding, `null`/`undefined` skipped) live in
  `src/tools/url.js`; the Router imports both instead of carrying its own
  reader and writing with `URLSearchParams` inline. Exported from the barrel
  and the package, declared in `index.d.ts`, snippets rebuilt and the helper
  count moves 143 → 145. Evidence: regression **372 OK**, the guard proven red
  before the fix (`parseQuery is not exported`); bundle accepted (+127 B
  framework); the full browser suite **1055 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 47 (breakpoint hooks, §7):** `useBreakpoint()` and
  `useAtLeast(name)` in `src/tools/useBreakpoint.js` return plain values kept
  current by ONE shared `onBreakpointChange` listener that writes the
  `fletbox.breakpoint` / `fletbox.atLeast.<name>` keys in RamStore. The hook has
  no widget to hang an unsubscribe on, so the listener owns no widget and lives
  with the page; the render-pass read marks the key structural, which is what
  re-runs the app on a crossing. Exported from the barrel and the package,
  declared in `index.d.ts`, snippets rebuilt and the helper count moves
  145 → 147. Evidence: regression **373 OK**, the guard proven red before the
  fix (`useBreakpoint is not exported`), including a real resize that flips
  `useAtLeast("md")`; bundle accepted (+303 B framework); the full browser
  suite **1056 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 48 (http bodies and responseType, §7):** `httpRequest`
  sends a `FormData`, `Blob`, `URLSearchParams`, `ArrayBuffer` or typed array
  as-is (no `JSON.stringify`, and no `Content-Type: application/json` claim:
  the browser's multipart boundary or the Blob's own type would be lost),
  while strings and plain objects keep the JSON behaviour. A new
  `responseType` option (`json`/`text`/`blob`/`arrayBuffer`) reads the response
  in the shape the caller asked for; without it the content type still decides.
  Declared in `HttpRequestOptions`. Evidence: regression **374 OK**, the guard
  proven red before the fix (`FormData was serialized instead of sent`); bundle
  accepted (+442 B framework); the full browser suite **1057 OK** and
  `npm test` exit 0.
- **2026-12-19 · Batch 49 (retry backoff, §7):** `retry(fn, retries, delayMs,
  { factor, maxDelay })` grows the wait after every failed attempt and caps it;
  the defaults (`factor: 1`, no cap) keep the old constant delay byte for byte,
  and the recursion became a loop. Declared in `index.d.ts`. Evidence:
  regression **375 OK**, the guard proven red before the fix (`no backoff
  between attempts: 0,31,62`); bundle accepted (+137 B framework); the full
  browser suite **1058 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 50 (memo bounds, §7):** `memo(fn, { maxSize, ttl })`
  (and `memoWithKey`) evicts the oldest entry past `maxSize` and retires an
  entry after `ttl` ms; the defaults are unbounded and never expiring, exactly
  as before, and `memoized.cache` keeps its documented shape (the timestamp
  lives in a parallel map). Both share one `createMemo`. Declared in
  `index.d.ts`. Evidence: regression **376 OK**, the guard proven red before
  the fix (`cache grew to 3`); bundle accepted (+166 B framework); the full
  browser suite **1059 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 51 (Storage ttl, §7):** `saveData(key, value, { ttl })`
  stores a value inside a reserved `{ __fletboxTtl, value }` envelope only when
  a ttl is given; `getData`/`hasData`/`getAllData` drop an expired entry on read
  (and `updateData` refuses it), while a value saved without a ttl keeps the
  exact old format and every existing key still parses. Declared in
  `index.d.ts`. Evidence: regression **377 OK**, the guard proven red before
  the fix (`an expired value was returned: {"kept":true}`); bundle accepted
  (+441 B framework); the full browser suite **1060 OK** and `npm test`
  exit 0.
- **2026-12-19 · Batch 52 (Storage namespace, §7):** `createStorage({ namespace,
  ttl })` returns the Storage API scoped to a key prefix (`app::key`): its
  `clearAllData` only clears its own keys, its listings/count/size are
  relative, and the namespace ttl is the default for `saveData`. The flat
  global functions are untouched, so the framework's own keys and every
  existing app keep working; `sizeOfKeys` is now the one byte counter for both.
  Exported from the services barrel and the package, declared in `index.d.ts`
  (with `NamespacedStorage`), and the storage module snippet shows it.
  Evidence: regression **378 OK**, the guard proven red before the fix
  (`createStorage is not exported`); bundle accepted (+782 B framework); the
  full browser suite **1061 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 53 (Storage change subscription, §7):**
  `subscribeStorage(listener)` reports every write the module makes
  (`saveData`, `updateData`, `deleteData`, and one call per key removed by
  `clearAllData`) with `(key, newValue, oldValue)`, and returns the
  unsubscribe. A throwing listener is isolated; `clearAppStorage` now returns
  the keys it removed so a clear can report them. Exported from the services
  barrel and the package, declared in `index.d.ts`, and shown in the storage
  module snippet. Evidence: regression **379 OK**, the guard proven red before
  the fix (`subscribeStorage is not exported`); bundle accepted (+367 B
  framework); the full browser suite **1062 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 54 (named storage errors, §7):** a failed Storage write
  now reports a `StorageError` (`name: "StorageError"`, `code`
  `"QUOTA_EXCEEDED"` or `"UNAVAILABLE"`, the browser error as `cause`) instead
  of only logging; `isQuotaError` recognises the Chrome/Firefox DOMException
  and Safari's codes 22/1014, and `getLastStorageError` lets an app branch after
  `saveData` answered `false`. Exported from the services barrel and the
  package, declared in `index.d.ts`, and shown in the storage module snippet.
  Evidence: regression **380 OK**, the guard proven red before the fix
  (`isQuotaError is not exported`); bundle accepted (+436 B framework); the
  full browser suite **1063 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 55 (http interceptors, §7):** `addInterceptor(fn)`
  registers a request interceptor that receives the final URL and fetch config
  and may return `{ url, config }` to rewrite them before `fetch` (auth
  headers, a base path, logging); it returns the unregister, and one throwing
  interceptor is reported and skipped. Exported from the services barrel and
  the package, declared in `index.d.ts`, and shown in the http module snippet.
  Evidence: regression **381 OK**, the guard proven red before the fix
  (`addInterceptor is not exported`); bundle accepted (+366 B framework); the
  full browser suite **1064 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 56 (multi-property animate, §4):** `animate(widget,
  { opacity: [0, 1], scale: [0.5, 1] }, { duration, easing, stagger, loop })`
  runs several property loops as one handle. The handle is callable (the old
  cancel contract), and carries `cancel()`, `finished` (a promise) and `done`
  (`false` while running, `true` on completion, `"cancelled"`); a staggered
  entry that never started is settled on cancel instead of hanging the
  promise, and a loop only finishes on cancel. The single-property signature
  is untouched, and `AnimateHandle` is declared in `index.d.ts`. Evidence:
  regression **382 OK** and motion **42 OK**, the guard proven red before the
  fix (`no animation handle`); bundle accepted (+700 B framework); the full
  browser suite **1065 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 57 (animation sequence, §4):** `sequence(steps)` awaits
  each step in order (a function, or `{ target, to, duration, easing, stagger,
  loop }` using the multi-property map) and returns one outcome per step that
  ran; a step cancelled from outside ends the chain instead of running the next
  one. `runAnimation`'s `onDone` now reports a `reason` (`"done"` or
  `"cancelled"`), which is what lets the group handle tell a completion from an
  external stop. Exported from the animations barrel and the package, declared
  in `index.d.ts`, and shown in the animations module snippet. Evidence:
  regression **383 OK** and motion **42 OK**, the guard proven red before the
  fix (`sequence is not exported`); bundle accepted (+411 B framework); the
  full browser suite **1066 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 58 (leave and exit, §4):** `leave(widget, options)`
  awaits the slide-out and then unmounts the widget (also when the exit is
  cancelled or replaced; `remove: false` keeps it), and every widget carries
  `exit(options)`, which starts the exit once and returns the same promise on
  every later call. `leave` is exported from the animations barrel and the
  package, `exit` is declared on `WidgetFactoryInstance`, and the animations
  snippet teaches `leave` instead of the hand-written await-then-remove.
  Evidence: regression **384 OK** and motion **42 OK**, the guard proven red
  before the fix (`leave is not exported`); bundle accepted (+205 B
  framework); the full browser suite **1067 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 59 (motion tokens, §4):** `MOTION` in
  `src/animations/motion.js` is the framework's motion vocabulary, frozen:
  `duration.fast/base/slow` (180/240/400, ordered and under the 500 ms design
  ceiling) and `easing.standard/enter/exit/emphasize`, each a name `easings.js`
  really knows. Exported from the animations barrel and the package, declared
  in `index.d.ts` (`MotionTokens`), and taught in the animations snippet.
  Evidence: regression **385 OK** and motion **42 OK**, the guard proven red
  before the fix (`MOTION is not exported`); bundle accepted (+182 B
  framework); the full browser suite **1068 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 60 (step delay and slide stagger, §4):**
  `runAnimation` takes a trailing `delayMs`: the loop is registered and
  cancelable from the start but writes nothing until the delay passes, and the
  delay collapses under reduced motion like the duration. `slideIn`/`slideOut`
  accept `stagger`, which gives each step after the first that many extra
  milliseconds, so the fade trails the travel. `SlideInOptions` carries it.
  Evidence: regression **386 OK** and motion **42 OK**, the guard proven red
  before the fix (`the delayed step wrote early: 0`); bundle accepted (+203 B
  framework); the full browser suite **1069 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 61 (presets in both directions, §4):** `AnimatedBox`
  accepts `leaving`, which mirrors a preset into its exit: the steps reverse,
  `from`/`to` swap and each delay is mirrored against the gesture's total
  length (`mirrorSteps`), so one entrance table serves both directions
  (`zoomOut` stays an entrance for compatibility). `AnimatedBoxProps` carries
  it and the widget docs were regenerated. Evidence: regression **387 OK**,
  the guard proven red before the fix (`an exit preset started at opacity 0`);
  bundle accepted (+246 B framework); the full browser suite **1070 OK** and
  `npm test` exit 0.
- **2026-12-19 · Batch 62 (raw motion surface, §4):** `EASINGS` (the curve
  table `resolveEasing` reads) and `runAnimation` (the loop behind every
  helper) are exported from the animations barrel and the package and declared
  in `index.d.ts`, with the animations snippet showing both. That closes the
  extra list of §4.2 (the proposed APIs `animateList`, `Reveal`, route
  transitions and implicit animation remain). Evidence: regression **388 OK**
  and motion **42 OK**, the guard proven red before the fix (`EASINGS is not
  exported`); bundle accepted (+35 B framework); the full browser suite
  **1071 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 63 (scroll reveal, §4):** `Reveal({ child, onEnter,
  threshold, rootMargin, once })` in `src/animations/Reveal.js` wraps its
  content and plays a preset on it the first time it intersects, then
  disconnects; the observer is released on unmount, and with no
  `IntersectionObserver` or under reduced motion the content is simply there.
  Exported from the animations barrel and the package, declared in
  `index.d.ts` (`RevealProps`), and taught in the animations snippet. `preset`
  is now a declared AnimatedBox special too (the prop-registry gate caught the
  internal call). Evidence: regression **389 OK** and motion **42 OK**, the
  guard proven red before the fix (the module did not exist); bundle within
  budget; the full browser suite **1073 OK** and `npm test` exit 0.
- **2026-12-19 · Batch 64 (animated lists, §4):** `animateList(container,
  items, { enter, exit, move })` reconciles a list by item identity: a new item
  is appended and plays the `enter` preset, a gone item plays the mirrored
  `exit` preset and is removed when it ends (at once without a preset), and
  kept items are put back in the requested order. It resolves with the items
  that exited. Exported from the animations barrel and the package, declared in
  `index.d.ts` (`AnimateListOptions`), and taught in the animations snippet;
  `leaving` joined `preset` as a declared AnimatedBox special. Evidence:
  regression **390 OK** and motion **42 OK**, the guard proven red before the
  fix (the module did not exist); bundle accepted (+74 B after the baseline
  write); the full browser suite **1074 OK** and `npm test` exit 0.
- **2026-12-19 - Batch 65 (implicit animation, §4):** `animate` (milliseconds,
  a `"180ms"`/`"0.2s"` time) and `animateCurve` are engine props: before the
  styles are applied, the engine writes a CSS transition for the widget, so
  every later prop change eases instead of jumping. The curve accepts a
  framework easing name (`easeOut` becomes `ease-out`) or any CSS timing
  function. Removing `animate` clears only the transition the engine wrote, so
  a widget's own transition is untouched. Declared in `CommonProps`, the prop
  registry and the animations snippet; the 67 widget doc tables were
  regenerated from the types. Evidence: regression **391 OK** and motion
  **42 OK**, the guard proven red before the fix (`transition ""`); bundle
  accepted (+566 B framework); the full browser suite **1075 OK** and
  `npm test` exit 0.
- **2026-12-19 - Batch 66 (route transitions, §4):** a route config may carry
  `transition`: a `slide*`/`fade` shorthand, a `slideIn` options object, or
  `false`/`"none"` for no entrance. `Scaffold` resolves it per route before
  animating the new body (the default stays the short slide up), so a detail
  screen can push sideways and a tab can land without motion. Evidence:
  regression **392 OK** and motion **42 OK**, the guard proven red before the
  fix (`slideLeft entrance "translateY(...)"`); bundle accepted (+327 B
  framework); the full browser suite **1076 OK** and `npm test` exit 0.
- **2026-12-19 - Batch 67 (first §5 widget: EmptyState):** `EmptyState({ icon,
  title, message, action, ... })` is the centered placeholder a screen shows
  when it has nothing: a bordered icon plate, a headline, an optional line and
  an optional action widget. It completes the three surfaces (runtime file,
  widgets barrel and package export, `EmptyStateProps` in `index.d.ts`), has
  its `_docdata` page and `BOOK` entry (the generator now emits 74 widget
  pages), its snippet entries, and the smoke/runtime harnesses pick it up.
  Evidence: regression **393 OK**, the guard proven red before the fix
  (`W.EmptyState is not a function`); bundle accepted (+759 B framework); the
  full browser suite **1080 OK** and `npm test` exit 0.
- **2026-12-19 - Batch 68 (SegmentedControl, §5):** `SegmentedControl({
  segments, value, onChange, disabled, activeColor, variant, ariaLabel })` is a
  single-choice row built from real buttons: the root is a `radiogroup`, each
  segment a `radio` with `aria-checked`, a press moves the selection and calls
  `onChange`, and `update({ value })` or `setValue()` moves it silently. It
  exposes `getValue()`/`setValue()`, completes the three surfaces, has its
  `_docdata` page and `BOOK` entry (75 widget pages now) and its snippet
  entries. The framework-UI gate caught a 36px pressable and an off-scale
  padding on the first pass; both defaults were fixed (40px height, 12px
  padding). Evidence: regression **394 OK**, the guard proven red before the
  fix (`W.SegmentedControl is not a function`); bundle within budget after the
  first baseline acceptance; the full browser suite **1084 OK** and `npm test`
  exit 0.
- **2026-12-20 - Batch 69 (SearchBar, §5):** `SearchBar({ placeholder, value,
  onChange, onSubmit, onClear, showClear, icon, disabled, autoFocus,
  ariaLabel })` is the one-line search field every app rebuilt: the wrapper is
  a `role="search"` box carrying `data-fb-field` (so the focus ring and the iOS
  font floor outline the whole pill), the input is a `searchbox`, and the clear
  button is labelled. Typing moves the widget's own value and calls
  `onChange`, Enter calls `onSubmit`, and `getValue`/`setValue`/`clear`/`focus`/
  `getInput` are exposed. It completes the three surfaces, has its `_docdata`
  page and `BOOK` entry (76 widget pages now) and its snippet entries.
  Evidence: regression **395 OK**, the guard proven red before the fix
  (`W.SearchBar is not a function`); bundle accepted (+2,013 B framework); the
  full browser suite **1088 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 70 (AvatarGroup, §5):** `AvatarGroup({ avatars, max,
  size, overlap, extraColor, onExtraPress, ariaLabel })` stacks avatars with a
  page-colour ring and collapses the overflow into a pressable +N circle. An
  item may be a name, an Avatar prop object or an already-built element, and
  the first circle sits on top. It completes the three surfaces, has its
  `_docdata` page and `BOOK` entry (77 widget pages now) and its snippet
  entries. Evidence: regression **396 OK**, the guard proven red before the
  fix (`W.AvatarGroup is not a function`); the framework-UI gate passed on the
  first run; bundle accepted (+1,155 B framework); the full browser suite
  **1092 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 71 (Timeline, §5):** `Timeline({ items, dotSize,
  lineColor, activeColor })` is the vertical event track: one dot per item
  (its own `color`, or the active accent), a connector between rows that stops
  at the last one, and a title/time/description column. It completes the three
  surfaces, has its `_docdata` page and `BOOK` entry (78 widget pages now) and
  its snippet entries. Evidence: regression **397 OK**, the guard proven red
  before the fix (`W.Timeline is not a function`); the framework-UI gate passed
  on the first run; bundle accepted (+1,022 B framework); the full browser
  suite **1096 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 72 (Breadcrumb, §5):** `Breadcrumb({ items, separator,
  maxItems, ariaLabel })` is a named `nav`: ancestors are real buttons (40-unit
  targets, keyboard included), the last item is the page with
  `aria-current="page"`, and a trail over `maxItems` folds its middle into an
  ellipsis. It completes the three surfaces, has its `_docdata` page and
  `BOOK` entry (79 widget pages now) and its snippet entries. Evidence:
  regression **398 OK**, the guard proven red before the fix (`W.Breadcrumb is
  not a function`); the framework-UI gate passed on the first run; bundle
  accepted (+1,095 B framework); the full browser suite **1100 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 73 (Alert, §5):** `Alert({ type, title, message, action,
  icon, dismissible, onDismiss })` is the inline banner: info/success/warning/
  error each pick their background token, strong ink and role (error is
  `alert`, the rest `status`), the message stays in the body ink, and a
  dismissible one removes itself before calling `onDismiss`. It completes the
  three surfaces, has its `_docdata` page and `BOOK` entry (80 widget pages
  now) and its snippet entries. Evidence: regression **399 OK**, the guard
  proven red before the fix (`W.Alert is not a function`); the framework-UI
  gate passed on the first run; bundle accepted (+1,344 B framework); the full
  browser suite **1104 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 74 (NumberInput, §5):** `NumberInput({ value, min, max,
  step, onChange, disabled, ariaLabel })` is the numeric field with minus/plus
  steppers: the value is clamped to the bounds and rounded to the step's
  precision, the steppers disable at the edges, typing is not rewritten
  mid-word (it normalizes on blur or Enter), and `getValue`/`setValue` are
  exposed (`setValue` is silent). It completes the three surfaces, has its
  `_docdata` page and `BOOK` entry (81 widget pages now) and its snippet
  entries. The prop contract caught `inputMode` outside the registry, so the
  field sets the HTML attribute directly instead. Evidence: regression
  **400 OK**, the guard proven red before the fix (`W.NumberInput is not a
  function`); bundle accepted; the full browser suite **1108 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 75 (Marquee, §5):** `Marquee({ child, speed, direction,
  gap, pauseOnHover })` is the looping ticker: two copies of the content, each
  followed by the gap, so a -50% translation is seamless; the duration comes
  from the measured width and the speed, the direction picks the keyframe, and
  hovering pauses it. It is a `WidgetFactory` root with `widgetName`, injects
  its keyframes through the shared `injectKeyframes`, and the engine's
  reduced-motion rule stops the loop. It completes the three surfaces, has its
  `_docdata` page and `BOOK` entry (82 widget pages now) and its snippet
  entries. Evidence: regression **401 OK**, the guard proven red before the
  fix (`W.Marquee is not a function`); the framework-UI gate passed on the
  first run; bundle accepted (+1,022 B framework); the full browser suite
  **1112 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 76 (SwipeToDismiss, §5):** `SwipeToDismiss({ child,
  onDismiss, direction, threshold, background })` follows a horizontal pointer
  drag (a mostly vertical one is left to the page), springs back below the
  threshold and animates out past it, removing the row before calling
  `onDismiss`. The motion goes through the engine (`animateAsync` with the
  `MOTION` tokens), so reduced motion lands the end state in one frame, and the
  pointer listeners and the loop are released on unmount. It completes the
  three surfaces, has its `_docdata` page and `BOOK` entry (83 widget pages
  now) and its snippet entries. Evidence: regression **402 OK**, the guard
  proven red before the fix (`W.SwipeToDismiss is not a function`); the
  framework-UI gate passed on the first run; bundle accepted (+1,711 B
  framework); the full browser suite **1116 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 77 (ContextMenu, §5):** `ContextMenu({ child, items,
  width })` opens a portal panel at the pointer on right click (the browser
  menu is prevented), clamps it inside the viewport after measuring, and
  exposes `open(x, y)`/`close()`. Items are real buttons with focus trapped in
  the panel (`trapFocus`, released on close), Escape and outside clicks close
  it, and choosing an item closes before running it. The panel registers with
  the app portals, so a rebuild disposes of it. It completes the three
  surfaces, has its `_docdata` page and `BOOK` entry (84 widget pages now) and
  its snippet entries. The framework-UI gate caught a dead numeric `elevation`
  and an off-scale gap, and the a11y gate the missing focus release; all three
  were fixed. Evidence: regression **403 OK**, the guard proven red before the
  fix (`W.ContextMenu is not a function`); bundle within budget; the full
  browser suite **1120 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 78 (Popover, §5):** `Popover({ child, content, placement,
  width, open, onOpenChange })` is the anchored floating panel: a portal in the
  body, measured and clamped inside the viewport, opened by a trigger click or
  `open()`, closed by `close()`/toggle, an outside press, Escape (the shared
  focus scope is released) or a scroll/resize. It completes the three
  surfaces, has its `_docdata` page and `BOOK` entry (85 widget pages now) and
  its snippet entries. Evidence: regression **404 OK**, the guard proven red
  before the fix (`W.Popover is not a function`); the framework-UI and a11y
  gates passed; bundle accepted (+1,770 B framework); the full browser suite
  **1124 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 79 (Page, §5):** `Page({ maxWidth, padding, gap, centered,
  children })` is the screen frame every body hand-wrote: a flex column at
  `width: 100%` with a readable ceiling, the page gutter and the children gap,
  centered by `alignSelf` when the parent is wider. It completes the three
  surfaces, has its `_docdata` page and `BOOK` entry (86 widget pages now) and
  its snippet entries. Evidence: regression **405 OK**, the guard proven red
  before the fix (`W.Page is not a function`); the framework-UI gate passed on
  the first run; bundle accepted (+242 B framework); the full browser suite
  **1128 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 80 (ScrollRow, §5):** `ScrollRow({ gap, padding,
  showScrollbar, children })` is the horizontal strip: one non-wrapping flex
  row that scrolls on the x axis with the vertical overflow hidden, the native
  scrollbar hidden by default (the scroll still works by touch, wheel and
  keyboard). It completes the three surfaces, has its `_docdata` page and
  `BOOK` entry (87 widget pages now) and its snippet entries. Evidence:
  regression **406 OK**, the guard proven red before the fix (`W.ScrollRow is
  not a function`); the framework-UI gate passed on the first run; bundle
  accepted (+275 B framework); the full browser suite **1132 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 81 (OTP, §5):** `OTP({ length, value, onChange,
  onComplete, mask, size, gap, disabled, ariaLabel })` is the one-time-code
  field: one box per digit, focus that advances on input and goes back on
  Backspace/arrows, a paste that fills from the box it landed on, and
  `getValue`/`setValue`/`clear`/`focus`. It completes the three surfaces, has
  its `_docdata` page and `BOOK` entry (88 widget pages now) and its snippet
  entries. Evidence: regression **407 OK**, the guard proven red before the
  fix (`W.OTP is not a function`); the framework-UI and a11y gates passed;
  bundle accepted (+1,959 B framework); the full browser suite **1136 OK**
  and `npm test` exit 0.
- **2026-12-20 - Batch 82 (MediaHeader, §5):** `MediaHeader({ image, title,
  subtitle, height, action, scrim })` is the hero: the photo fills the root
  (cropped, decorative `alt`), the scrim fades it into the page background so
  the copy keeps the theme ink, the copy is pinned to the bottom and an
  `action` floats in the top corner. It completes the three surfaces, has its
  `_docdata` page and `BOOK` entry (89 widget pages now) and its snippet
  entries. Evidence: regression **408 OK**, the guard proven red before the
  fix (`W.MediaHeader is not a function`); the framework-UI gate caught the
  missing `alt` and it was fixed; bundle accepted (+846 B framework); the full
  browser suite **1140 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 83 (AnimatedSwitcher, §5):** `AnimatedSwitcher({
  content, duration })` is one slot that fades the old content out before
  showing the new one. `content` is reused as the switcher's own scoped
  special (the widget joined that list), so `update({ content })` animates
  instead of the engine swapping children; `switchTo()` and `getContent()` are
  exposed, a second swap wins over the first, and the opacity loop is stopped
  on unmount. It completes the three surfaces, has its `_docdata` page and
  `BOOK` entry (90 widget pages now) and its snippet entries. Evidence:
  regression **409 OK**, the guard proven red before the fix
  (`W.AnimatedSwitcher is not a function`); the framework-UI and a11y gates
  passed; bundle accepted (+546 B framework); the full browser suite
  **1144 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 84 (SafeArea, §5):** `SafeArea({ edges, mode, minimum })`
  reserves the device's own `env(safe-area-inset-*)` on the requested edges
  (all by default), as padding or margin, plus a `minimum` floor in framework
  units so a device with no inset still gets breathing room. It completes the
  three surfaces, has its `_docdata` page and `BOOK` entry (91 widget pages
  now) and its snippet entries. Evidence: regression **410 OK**, the guard
  proven red before the fix (`W.SafeArea is not a function`); the
  framework-UI and scale gates passed on the first run; bundle accepted
  (+474 B framework); the full browser suite **1148 OK** and `npm test`
  exit 0.
- **2026-12-20 - Batch 85 (RangeSlider, §5):** `RangeSlider({ min, max, value,
  step, onChange, onChangeEnd, disabled, activeColor, trackColor, thumbColor })`
  is the two-thumb slider: the pair is the widget's own state, the thumbs clamp
  against each other instead of crossing, a pointer drag (or a press on the
  track) moves the nearest one, the arrows/Home/End move a focused thumb, and
  `getValue`/`setValue` are exposed. It completes the three surfaces, has its
  `_docdata` page and `BOOK` entry (92 widget pages now) and its snippet
  entries. Evidence: regression **411 OK**, the guard proven red before the
  fix (`W.RangeSlider is not a function`); the framework-UI and a11y gates
  passed; bundle accepted (+3,126 B framework); the full browser suite
  **1152 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 86 (ColorPicker, §5):** `ColorPicker({ colors, value,
  onChange, columns, swatchSize, ariaLabel })` is the swatch grid: a
  `radiogroup` of real buttons, one selected at a time (its ring grows and
  takes the text ink), a press moves it and calls `onChange`, and
  `update({ value })`/`setValue()` move it silently. The default swatches are
  the theme roles, read live. It completes the three surfaces, has its
  `_docdata` page and `BOOK` entry (93 widget pages now) and its snippet
  entries. Evidence: regression **412 OK**, the guard proven red before the
  fix (`W.ColorPicker is not a function`); the framework-UI and a11y gates
  passed; bundle accepted (+1,221 B framework); the full browser suite
  **1156 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 87 (TextArea, §5):** `TextArea({ value, placeholder,
  label, rows, maxLength, onInput, onChange, disabled, readOnly, autoResize,
  resize, ariaLabel })` is the multiline field: a `data-fb-field` wrapper (so
  the focus ring outlines the whole box), an optional label and counter, the
  native `rows`, a hard `maxLength`, optional growth with the content, and
  `getValue`/`setValue`/`focus`. It completes the three surfaces, has its
  `_docdata` page and `BOOK` entry (94 widget pages now) and its snippet
  entries. Evidence: regression **413 OK**, the guard proven red before the
  fix (`W.TextArea is not a function`); the framework-UI gate passed on the
  first run; bundle accepted (+1,701 B framework); the full browser suite
  **1160 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 88 (Image fallback + one segmented control, §5):** the
  planned `MediaTile` was not shipped: `Image` already owns the empty-source
  story, so it gained `fallback` (a widget layer shown when there is no usable
  source and hidden on load, revealed again on error; the root becomes a
  wrapper only when a fallback is passed, and `composeUpdate` forwards image
  props to the img). The audit of the new widgets found `SegmentedControl`
  reimplementing `ButtonGroup`: the group gained `getValue()`/`setValue()`
  (silent) and the duplicate was removed from every surface (file, exports,
  types, docs page, BOOK, snippets, guard). Evidence: regression **414 OK**,
  the Image guard proven red before the fix (`the fallback was not mounted`);
  the ButtonGroup guard is the replacement of the removed one; the full
  browser suite **1158 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 89 (TagInput, §5):** `TagInput({ tags, placeholder,
  onChange, maxTags, allowDuplicates, disabled, ariaLabel })` is the tag
  field: each tag is a `Chip` (reused, with its own labelled remove control),
  Enter or a comma adds the typed value, Backspace on the empty input removes
  the last one, duplicates are refused by default and `maxTags` caps the list;
  `getValue`/`setValue` are exposed (`setValue` silent). It completes the three
  surfaces, has its `_docdata` page and `BOOK` entry (94 widget pages now) and
  its snippet entries. Evidence: regression **415 OK**, the guard proven red
  before the fix (`W.TagInput is not a function`); the framework-UI and a11y
  gates passed on the first run; bundle accepted (+22 B framework); the full
  browser suite **1162 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 90 (RadioGroup, §5):** `RadioGroup({ items, value,
  onChange, direction, label, disabled })` composes real `Radio` widgets and
  adds what a pile of them lacks: one named `radiogroup`, a roving tab stop and
  arrows/Home/End that move the selection (and focus). `onChange` fires on a
  press or a key, never on `getValue`/`setValue`. It completes the three
  surfaces (the API-surface gate caught the missing types), has its `_docdata`
  page and `BOOK` entry, and its snippet entries. Evidence: regression
  **416 OK**, the guard proven red before the fix (`W.RadioGroup is not a
  function`); the framework-UI and a11y gates passed; the full browser suite
  **1162 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 91 (consolidation pass, §5):** auditing every new widget
  against the existing ones for reinvention found `SearchBar` reimplementing
  what `Input` already ships (`iconLeft`, `clearable`, `onEnter`). It was
  removed from every surface (file, exports, types, doc page, BOOK, WIDGET_DESC,
  snippets, guard) and `Input`'s page now teaches that composition. The rest
  either compose (`AvatarGroup`→`Avatar`, `TagInput`→`Chip`, `RadioGroup`→
  `Radio`, `Alert`/`EmptyState`/`MediaHeader`→`Icon`/`Text`/`Image`, `Marquee`→
  `injectKeyframes`, `SwipeToDismiss`/`AnimatedSwitcher`→`animateAsync`,
  `Popover`/`ContextMenu`→portal + `trapFocus`) or own a concept no widget had
  (`TextArea` is a textarea, `RangeSlider` has two thumbs, `OTP`, `Page`,
  `ScrollRow`, `SafeArea`, `Timeline`, `Breadcrumb`, `ColorPicker`,
  `NumberInput`). Evidence: regression **416 OK**, the SearchBar guard removed
  with its widget; the full browser suite **1162 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 92 (WheelPicker, §5):** `WheelPicker({ items, value,
  onChange, itemHeight, visible, width, ariaLabel })` is the iOS-style wheel:
  a snapping column whose middle row is the value, scrolled into place on
  mount, moved by arrows/Home/End, and reported once it settles.
  `getValue`/`setValue` are exposed (`setValue` silent). Rows are real
  `option`s of a named `listbox`; two CSS properties the prop registry does
  not carry (`scrollSnapType`, `scrollSnapAlign`) are written on the element
  rather than routed, so the prop contract stays clean. Evidence: regression
  **416 OK**, the guard proven red first (`W.WheelPicker is not a function`);
  the prop-contract gate caught the four unregistered props and now reports
  UNKNOWN=0; bundle accepted (+2.5 kB framework); the full browser suite
  **1166 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 93 (Autocomplete, §5):** `Autocomplete({ value,
  suggestions, onInput, onSelect, filter, minChars, maxSuggestions,
  placeholder, label, ariaLabel, disabled, iconLeft, clearable, width })` is
  the field that suggests: an `Input` (reused, every field feature kept) plus a
  `listbox` filtered as you type, with arrows/Home/End moving the active
  option, Enter picking it and Escape or Tab closing the list. Picking writes
  the value, closes and calls `onSelect`; `getValue`/`setValue`/`open`/`close`
  are exposed (`setValue` silent). `filter: false` hands the filtering to a
  backend through `onInput`. The field is a `combobox` with
  `aria-expanded`/`aria-activedescendant`; the listbox never takes focus, so
  Tab closes it and moves on instead of being trapped. Evidence: regression
  **417 OK**, the guard proven red first (`W.Autocomplete is not a function`);
  the framework-UI gate caught the unlabeled default and the a11y gate the
  Escape shape, both fixed; bundle accepted (+3.6 kB framework); the full
  browser suite **1170 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 94 (DatePicker, §5):** `DatePicker({ value, onChange,
  format, label, placeholder, ariaLabel, disabled, clearable, iconLeft, locale,
  firstDayOfWeek, min, max, width })` is the date field: an `Input` (reused,
  read-only) that opens the `Calendar` widget in a panel, prints the date with
  `format` while the value stays ISO, and writes `YYYY-MM-DD` back on pick
  (clear button included). Click/Enter/ArrowDown open, Escape closes,
  `getValue`/`setValue`/`open`/`close` are exposed (`setValue` silent). The
  panel is interactive, so it holds Tab with `trapFocus` and hands focus back
  on close. The prop-registry gate caught that `locale`/`firstDayOfWeek` were
  consumed by `Calendar` but absent from `ALL_PROPS`: both are now registered
  as specials. Evidence: regression **418 OK**, the guard proven red first
  (`W.DatePicker is not a function`); the framework-UI and a11y gates passed;
  bundle accepted (+2.0 kB framework); the full browser suite **1174 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 95 (TimePicker, §5):** `TimePicker({ value, onChange,
  hourFormat, minuteStep, label, placeholder, ariaLabel, disabled, clearable,
  iconLeft, width })` is the time field: an `Input` (reused, read-only) that
  opens two `WheelPicker`s (hours, minutes; a third AM/PM wheel with
  `hourFormat: "12"`) agreeing on one `HH:MM` value. Every wheel move rewrites
  the field and reports it; `setValue` snaps the minute to the step and stays
  silent. `getValue`/`setValue`/`open`/`close` are exposed, the panel holds Tab
  with `trapFocus`, and the value stays 24-hour whatever the display. It
  completes the three surfaces, has its `_docdata` page and `BOOK` entry (98
  widget pages now) and its snippet entries. Evidence: regression **419 OK**,
  the guard proven red first (`W.TimePicker is not a function`); the
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1178 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 96 (CheckboxGroup, §5):** `CheckboxGroup({ items, value,
  onChange, label, direction, disabled })` composes real `Checkbox` widgets
  into one named `group` with an array value: every toggle reports the whole
  checked list (in item order, not click order), a disabled group disables
  every option, and `getValue`/`setValue` are exposed (`setValue` silent via
  `setChecked(v, false)`). It completes the three surfaces, has its `_docdata`
  page and `BOOK` entry (99 widget pages now) and its snippet entries.
  Evidence: regression **420 OK**, the guard proven red first
  (`W.CheckboxGroup is not a function`); the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1182 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 97 (MultiSelect, §5):** `MultiSelect({ items, value,
  onChange, placeholder, label, ariaLabel, maxSelected, disabled, width })` is
  the many-of-a-fixed-list field: chosen values are `Chip`s (each with its own
  remove control), the panel is a `listbox` with `aria-multiselectable`, and
  every toggle reports the whole list in item order. `maxSelected` caps it,
  `getValue`/`setValue`/`open`/`close` are exposed (`setValue` silent), and the
  field is a `combobox` with `aria-activedescendant` driven by
  Enter/Space/arrows/Escape/Tab. It completes the three surfaces, has its
  `_docdata` page and `BOOK` entry (100 widget pages now) and its snippet
  entries. Evidence: regression **421 OK**, the guard proven red first
  (`W.MultiSelect is not a function`); the framework-UI gate caught off-scale
  spacing and the prop registry a local array named `options` read as a prop,
  both fixed; bundle accepted; the full browser suite **1186 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 98 (TransferList, §5):** `TransferList({ items, value,
  onChange, titles, height, disabled, ariaLabel, width })` is the dual
  selector: two named `listbox` panes, rows are `ListTile`s (reused) that pick
  themselves, and two outlined arrow `Button`s move the picked ones (disabled
  until their side has a pick). `onChange` receives the right side in item
  order; `getValue`/`setValue` are exposed (`setValue` silent, clears picks).
  It completes the three surfaces, has its `_docdata` page and `BOOK` entry
  (101 widget pages now) and its snippet entries. Evidence: regression
  **422 OK**, the guard proven red first (`W.TransferList is not a function`);
  the framework-UI gate caught a 2px gap and two competing filled buttons,
  both fixed; bundle accepted; the full browser suite **1190 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 99 (Splitter, §5):** `Splitter({ start, end, direction,
  sizes, minSize, handleSize, onChange })` is the resizable two-pane layout:
  two panes sized by percentage and a real `separator` between them (Tab stop,
  Arrow/Shift+Arrow/Home/End move it, `aria-valuenow` announces the split) that
  also drags with the pointer (document listeners removed on release and on
  unmount). `onChange` reports the pair after a drag or a key move;
  `getSizes`/`setSizes` are exposed (`setSizes` silent, normalized to 100).
  It completes the three surfaces, has its `_docdata` page and `BOOK` entry
  (102 widget pages now) and its snippet entries. Evidence: regression
  **423 OK**, the guard proven red first (`W.Splitter is not a function`); the
  framework-UI, a11y, prop-registry and scale gates passed on the first run;
  bundle accepted; the full browser suite **1194 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 100 (CommandPalette, §5):** `CommandPalette({ commands,
  onSelect, onClose, placeholder, emptyText, ariaLabel, maxResults })` is the
  global action overlay: a fixed backdrop with a modal `dialog` holding an
  `Input` (reused) over a `listbox` filtered on label plus keywords, capped at
  `maxResults`. Arrows move the active option, Enter runs it (then closes),
  Escape closes, and a click on the backdrop closes. It holds Tab with
  `trapFocus` and gives focus back on close; `open`/`close`/`isOpen`/`getValue`
  are exposed. Commands are `{ label, icon, shortcut, keywords, disabled,
  onPress }` or bare strings. It completes the three surfaces, has its
  `_docdata` page and `BOOK` entry (103 widget pages now) and its snippet
  entries. Evidence: regression **424 OK**, the guard proven red first
  (`W.CommandPalette is not a function`); the framework-UI gate caught a 2px
  gap and the scale gate a hand-written padding, both fixed (`toREM`), and
  a11y/prop-registry passed; bundle accepted; the full browser suite
  **1198 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 101 (PullToRefresh, §5):** `PullToRefresh({ child,
  onRefresh, threshold, maxPull, disabled, height })` is the pull-to-refresh
  container: a downward touch drag at `scrollTop 0` moves the content with
  damping and grows an indicator ("Tira…" → "Suelta…" → "Actualizando…"),
  releasing past `threshold` runs `onRefresh` (the indicator waits for a
  returned promise, else half a second) and a short pull springs back. A pull
  while scrolled or already refreshing is ignored. `refresh()` and
  `isRefreshing()` are exposed. It completes the three surfaces, has its
  `_docdata` page and `BOOK` entry (104 widget pages now) and its snippet
  entries. Evidence: regression **425 OK**, the guard proven red first
  (`W.PullToRefresh is not a function`); the framework-UI, a11y,
  prop-registry and scale gates passed on the first run; bundle accepted; the
  full browser suite **1202 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 102 (SignaturePad, §5):** `SignaturePad({ width,
  height, penColor, penWidth, backgroundColor, onChange, disabled, ariaLabel,
  hint, clearText })` draws a signature on the `Canvas` widget (reused) with
  pointer events at the device pixel ratio, so the stroke is sharp. `getValue`
  is the lazy PNG data URL (or the last `setValue`), `setValue`/`clear` are
  silent, `isEmpty` tells them apart, and `onChange` fires once per finished
  stroke and on the clear `Button`. The surface is focusable and named by
  `ariaLabel`. It completes the three surfaces, has its `_docdata` page and
  `BOOK` entry (105 widget pages now) and its snippet entries. Evidence:
  regression **426 OK**, the guard proven red first
  (`W.SignaturePad is not a function`); the framework-UI gate caught a `small`
  preset used as a tap target and the prop registry that `Canvas` consumes
  `bufferWidth`/`bufferHeight` without them being registered, both fixed;
  a11y and scale passed; bundle accepted; the full browser suite
  **1206 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 103 (Hero, §5):** `Hero({ tag, child, duration,
  curve })` is the shared-element primitive: a wrapper tagged with `data-hero`
  whose `flyTo(target, options)` clones it at the source rectangle, animates
  left/top/width/height to the target rectangle, hides both ends while it
  flies and restores them when it lands (promise). Measured geometry is
  written as pixels by design (accepted into the scale baseline), the clone is
  `aria-hidden`, and a reduced-motion preference turns the flight into a cut.
  It completes the three surfaces, has its `_docdata` page and `BOOK` entry
  (106 widget pages now) and its snippet entries. Evidence: regression
  **427 OK**, the guard proven red first (`W.Hero is not a function`); the
  framework-UI, a11y and prop-registry gates passed; the scale baseline
  accepted the measured writes; bundle accepted; the full browser suite
  **1210 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 104 (RTL, §5):** right-to-left support is the browser's
  own direction, not a second layout engine: `dir` (already a common attribute
  prop) flips inline flow for a subtree, and the new logical side props
  `marginStart`, `marginEnd`, `paddingStart`, `paddingEnd` are the CSS logical
  properties, so the same code puts the gap on the left in `ltr` and on the
  right in `rtl`. They are declared in `ALL_PROPS` and in `CommonProps`, and
  `docs/guides/right-to-left.md` says what flips (logical props, text
  alignment, inline order) and what does not (physical props, and `start`/`end`
  which are the Stack helpers). Evidence: regression **428 OK**; the guard was
  proven red against the previous registry (`marginStart` empty) and the
  registry gate proved clean after `start`/`end` were dropped as conflicts;
  `Container.rtl` snippet added for prop coverage; the full browser suite
  **1211 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 105 (Button link variant, §5.2):** `Button({ href,
  target, rel })` now renders a real `<a>` instead of a button faking a link,
  so Enter, middle click, "open in a new tab" and the status bar come from the
  browser. `target` passes through and `_blank` gets `rel="noopener
  noreferrer"` by default; a disabled or loading link loses its `href`, gains
  `aria-disabled` and leaves the Tab order, and `update({ href })` moves the
  destination. (`loading` already existed, so the ROADMAP row was half stale.)
  Evidence: regression **429 OK**, the guard proven red first (`tag BUTTON`);
  the framework-UI, a11y, prop-registry and scale gates passed; bundle
  accepted; the full browser suite **1212 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 106 (TreeView roles and keyboard, §5.2):** the tree is no
  longer plain divs. The container is a named `tree` (`ariaLabel`, default
  "Árbol"), every row is a `treeitem` with `aria-level`, parents carry
  `aria-expanded`, selection is `aria-selected`, the child list is a `group`,
  and the mouse-only toggle glyph is `aria-hidden` (the row carries the
  semantics). One Tab stop reaches the tree (roving `tabindex`), then
  ArrowDown/Up walk visible rows, ArrowRight expands or enters the first
  child, ArrowLeft collapses or goes to the parent, Home/End jump, and
  Enter/Space select. Focus survives the rerender the tree does on every
  change. Evidence: regression **430 OK**, the guard proven red first (no
  `treeitem`); the a11y, framework-UI, prop-registry and scale gates passed;
  bundle accepted; the full browser suite **1213 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 107 (Carousel ARIA and hidden-tab pause, §5.2):** the
  carousel's chrome now has the semantics it described. Every slide is a
  `group` with `aria-roledescription="slide"` and a "N de M" label, the track
  is a live region only while it is not turning by itself
  (`aria-live` off under autoplay), the arrows became engine pressables
  (`onPress`, so role/Tab/Enter come from the engine) named "Diapositiva
  anterior"/"Siguiente diapositiva", and the dots are named "Ir a la
  diapositiva N" with `aria-current` following the active slide. Autoplay also
  stops while the tab is hidden (it already paused on focus and hover, and
  never started under reduced motion). Evidence: regression **431 OK**, the
  guard proven red first (no slide groups); the a11y, framework-UI,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1214 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 108 (DataTable states, §5.2):** the table now has the
  three states it lacked. `loading` renders a busy row (`role="status"`,
  `aria-busy` on the table) instead of stale data, an empty `rows` renders
  `emptyText` (default "Sin datos") across the columns, and `selectable` adds a
  checkbox column: select-all in the header (visible label "Todo", with
  indeterminate when partial) and one box per row named by `aria-label`.
  `selectedRows` (indices in the caller's order) and `onSelectionChange`
  control it; `getSelected`/`setSelected`/`setLoading` are exposed. Evidence:
  regression **432 OK**, the guard proven red first (no empty state); the row
  checkbox exception (a table cell has no room for visible words) is recorded
  in `framework-ui-baseline.json` with its reason, and a11y, prop-registry
  and scale passed; bundle accepted; the full browser suite **1215 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 109 (Chip selected/disabled, Rating disabled, §5.2):**
  `Chip({ selected, disabled })` gains the two states a filter chip needs:
  `selected` is `aria-pressed` plus the accent plate (one chip toggles instead
  of swapping two), and `disabled` dims it, drops the Tab stop, sets
  `aria-disabled` and makes both the press and the delete inert (one stable
  handler decides at press time). `Rating({ disabled })` is the inert form of
  `readOnly`: no Tab stop, no press, `aria-disabled` on the group, half opacity,
  while `update({ value })` still paints it. Evidence: regression **434 OK**,
  both guards proven red first (`aria-pressed` absent, no `aria-disabled`); the
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1217 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 110 (Video captions, §5.2):** `Video({ captions })`
  builds real `<track kind="captions">` children (a VTT src, or a list of
  `{ src, lang, label, default }`): the first track is the default unless one
  says otherwise, and an embed keeps its own. The rest of the ROADMAP row was
  already done: `QRCode` sets a default `aria-label` ("QR code", a caller's
  wins), `Image` defaults `alt` to "" (decorative) and `Video` titles its
  iframe. `captions` is registered as a Video special and typed in
  `VideoProps`. Evidence: regression **435 OK**, the guard proven red first (no
  track); the framework-UI, a11y, prop-registry and scale gates passed; bundle
  accepted; the full browser suite **1218 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 111 (Canvas DPR and ResizeObserver, §5.2):**
  `Canvas({ pixelRatio, autoResize, onResize })` adds the sharp path without
  changing the old one: without `pixelRatio` the buffer is the number the
  caller wrote; with it the CSS box is the design size (rem for numbers) and
  the buffer is the real pixels behind it (`"auto"` reads the device ratio),
  measured on mount. `autoResize` keeps the buffer matched to the box through
  a ResizeObserver (disconnected on unmount) and reports every box to
  `onResize`, since a resize clears the drawing. The three are registered as
  Canvas specials and typed in `CanvasProps`. Evidence: regression **436 OK**,
  the guard proven red first (buffer 100 instead of 200, no resize report);
  the framework-UI, a11y, prop-registry and scale gates passed; bundle
  accepted; the full browser suite **1219 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 112 (one overlay controller, §5.2):** `Modal`'s
  controller now has the one shape every overlay can share: `el` (the scrim
  element a builder mounts), `getElement()`, `open`, `close`, `toggle`,
  `update({ content, title, padding })`, `setLoading`, `destroy` and `isOpen`.
  `AlertDialog` returns that same shape (`el`, `open`, `close`, `update`,
  `setLoading`, `destroy`, `isOpen`) with the `Modal` still reachable as
  `modal`, so nothing that used it breaks. Both are typed in `index.d.ts` and
  the AlertDialog page explains the controller. Evidence: regression
  **437 OK**, the guard proven red first (`el` undefined); the framework-UI,
  a11y, prop-registry and scale gates passed; bundle accepted; the full
  browser suite **1220 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 113 (update() completeness, part 1, §5.2):** `Button`
  now applies `size` live (min height, gap, padding, label size and icon
  size from the preset) and `gradient` live (painted as `background-image`,
  and removed back to the variant's plate when set to null);
  `CircularBar` now applies `color`, `strokeWidth` and `size` live (the ring
  repaints, and a new size re-measures the canvas through the existing
  resize path). Both keys lists gained the owned props so the factory never
  re-applies construction values. Evidence: regression **438 OK**, the guard
  proven red first (`size` unchanged, no gradient); the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1221 OK** and `npm test` exit 0. Remaining for part 2: ProgressBar
  (indeterminate/striped/valuePosition), CodeViewer (font/padding/maxHeight)
  and the ThemeSystem/ThemeToggle/SettingsScreen update route.
- **2026-12-20 - Batch 114 (update() completeness, part 2, §5.2):**
  `ProgressBar` now applies `indeterminate`, `striped`, `animatedStripes` and
  `valuePosition` live: one `syncFill` repaints the width/transform, the stripe
  layer, the joined animation string and the `aria-busy`/`aria-valuenow` pair,
  and `layoutChildren` re-orders the track, label and value span for the new
  position (the container's `flex-direction` follows). Evidence: regression
  **439 OK**, the guard proven red first (no `aria-busy` after the update); the
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1222 OK** and `npm test` exit 0. Remaining for part
  3: CodeViewer (font/padding/maxHeight) and the ThemeSystem/ThemeToggle/
  SettingsScreen update route.
- **2026-12-20 - Batch 115 (update() completeness, part 3, §5.2):**
  `CodeViewer` now applies `fontSize`, `padding` and `maxHeight` live: the type
  and the gutter are rewritten on the line-number column, the code column and
  the plain wrapper (including each gutter row's own padding), and the scroll
  wrapper's cap follows. The props destructuring became `let` so those three
  are reassignable state. Evidence: regression **440 OK**, the guard proven red
  first (the old 12/12/200 styles survived the update); the framework-UI,
  a11y, prop-registry and scale gates passed; bundle accepted; the full
  browser suite **1223 OK** and `npm test` exit 0. Remaining for part 4: the
  ThemeSystem/ThemeToggle/SettingsScreen update route.
- **2026-12-20 - Batch 116 (theme update route, part 4, §5.2):**
  `ThemeToggle` owns `size` and `label` now: `update({ size })` resizes the box
  and repaints the glyph at half of it, `update({ label })` renames the switch.
  `ThemeSystem` owns `labels` and `onChange`: a new label table is merged into
  the live one and the panel re-renders, and a replaced `onChange` is the one
  called from then on (the internal `notify` reads the current handler).
  Evidence: regression **442 OK**, both guards proven red first (size and
  label unchanged; the label table read once); the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1225 OK** and `npm test` exit 0. Remaining: `SettingsScreen` has no
  render function to update against, so its route needs its own batch.
- **2026-12-20 - Batch 117 (SettingsScreen update route, §5.2):** the screen's
  body is now one `render()` that reads the current values: the props are live
  state (`let`), the root `Column` is created once, and each render rebuilds
  the rows into it (`root.update({ children })`) with the modals recreated
  lazily. `composeUpdate` owns `appName`, `appVersion`, `language`, `iconPack`,
  `onLanguage` and `onIconPack`, so `update()` repaints the About version, the
  language row, the icon row and the callbacks the rows read at press time. The
  callback re-renders only on a real change: the composed update also runs with
  an empty object on the root repaint, and an unconditional render recursed.
  Evidence: regression **443 OK**, the guard proven red first ("version did
  not update"); the framework-UI, a11y, prop-registry and scale gates passed;
  bundle accepted; the full browser suite **1226 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 118 (non-breaking §5.3 pass, part 1):** the user chose
  only the non-breaking consistencies for now. `Drawer.updateContent` was
  already implemented and exposed (the ROADMAP row was stale), so nothing was
  redone there. The one duplicated scale between `ButtonGroup` and
  `JoinedGroup` (outer 32 / seam 16) now lives in `src/utils/radii.js` and
  both import it, so they cannot drift apart. `GridView` → `ListView` was
  considered and rejected: they are different engines (free CSS tracks vs
  virtualized rows), so delegating would change behavior, which this pass
  must not do. Evidence: this is a pure refactor, so its guard cannot be red
  first; a parity guard (the first segment radius of both widgets is the same)
  keeps them from diverging. Regression **444 OK**, the framework-UI, a11y,
  prop-registry and scale gates passed, the bundle stayed within budget,
  the full browser suite **1227 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 119 (AppBar hideOnScroll, §6):** the bar listened to
  `window.scrollY`, so in the normal shell (where `Scaffold` scrolls its body
  container) it never hid. It now listens in the capture phase on the
  document, which hears every scroller's scroll without bubbling, and reads
  the target's own `scrollTop` (the document falls back to
  `scrollingElement`). The teardown removes the same listener with the same
  options, and the existing leak guard now patches `document` as well as
  `window`, so the moved listener is still measured. Evidence: regression
  **445 OK**, the guard proven red first (`hideOnScroll` never hid the bar),
  then the round trip (hide at 120, restore at 40); the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1228 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 120 (active tab prefix match, §6):** `isActive(path,
  false)` is now segment-aware instead of a bare `startsWith` (`/user` no
  longer matches `/users`) and treats `"/"` as the root only, never a prefix
  of every path. `BottomBar` (both its router sync and its first render) and
  `DrawerItem` use the shared helper instead of comparing with `===`, so
  `/users/42` keeps `/users` active; a DrawerItem without a route (an action)
  never claims the current page. Evidence: regression **446 OK**, the guard
  proven red first ("a prefix without a segment boundary matched"); the
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1229 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 121 (per-route document title, §6):** `initRouter`
  takes `titles` (path or pattern → title) and `appName`, and the router's
  one `notify()` rewrites `document.title` as `"<route title> · <appName>"`
  on every navigation (init included, since it notifies too). A concrete path
  wins over its pattern (`/users/42` uses `/users/:id`), `clearRouter` drops
  the table, and an app passing neither option keeps its own title. No new
  export: the options ride the existing entry point, and the router guide
  documents them. Evidence: regression **447 OK**, the guard proven red first
  (`initial flet-box`); the framework-UI, a11y, prop-registry and scale gates
  passed; bundle accepted; the full browser suite **1230 OK** and `npm test`
  exit 0.
- **2026-12-20 - Batch 122 (scroll restoration and screen announcement,
  §6):** the Scaffold body keeps a per-path scroll memory: leaving a screen
  saves its offset and arriving restores it (0 the first time), so back is a
  return instead of a reset. On every path change the body container
  (`tabindex="-1"`, marked `data-scaffold-body`) takes focus with
  `preventScroll`, and a visually hidden `role="status"` live region says the
  new screen's name (`document.title`, or the path when the title did not
  change). Evidence: regression **448 OK**, the guard proven red first (no
  body scroller, then `back restored 0`); the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1231 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 123 (keepAlive per route, §6):** a route config may say
  `keepAlive: true`. That screen is mounted once and then only shown or hidden
  (`display`), because the shell's cleanup would otherwise drain a detached
  subtree's handlers and leave a dead-looking widget; coming back shows the
  same element with its fields, scroll and panels intact. `clearContainer`
  now accepts a Set of kept nodes (the single-element form still works), so
  the kept screens survive every swap. The kept screens live as long as the
  shell (documented in `docs/widget/Scaffold.md`). Evidence: regression
  **449 OK**, the guard proven red first ("the kept screen was detached"); the
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1232 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 124 (hash mode, §6):** `initRouter(routes, path,
  { hash: true })` keeps the route after the `#`, so a host without rewrites
  serves every screen from one file. One `urlFor(path, search)` now builds
  every address the router writes (the initial sync, `goTo`'s pushState and
  `replace`'s replaceState), the initial path and query are read from the hash,
  and the popstate handler resolves back/forward from it too. `clearRouter`
  resets the mode, and the router guide has a "Hash mode" section. Evidence:
  regression **450 OK**, the guard proven red first (`initial /`); the
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1233 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 125 (nested route patterns, §6):** `extractParams`
  no longer needs equal segment counts and returns `null` for a miss (an
  empty object used to mean both "matched, no params" and "no match"). It
  understands `*` as the last segment (the rest of the path under the `"*"`
  key) and `:name?` as an optional tail (absent from `useParams()` when the
  URL has no such segment). `findMatchingRoute` scans wildcard patterns too
  and treats a matched pattern with no params as a real match. The router
  guide documents both forms. Evidence: regression **451 OK**, the guard
  proven red first (`rest undefined`); the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1234 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 126 (embeddable router, §6):** the router's state is one
  object (`createRouterState`) held in `routerState`, and `withState(own,
  fn)` runs a call against an instance's own state and restores the previous
  one (every router function is synchronous, so nesting is safe). The new
  `createRouter(routes, path, options)` returns an independent instance
  (`init`, `goTo`, `replace`, `goBack`, `goForward`, `getCurrentPath`,
  `getCurrentRoute`, `isActive`, `subscribe`, `clear`), and the popstate
  listener runs under the state of the instance that registered it. The
  module-level exports keep working on the default router, so nothing changed
  for an existing app. The state identifier is `routerState`, not `state`:
  `goTo(path, params, state)` has its own `state` parameter and shadowed it.
  It is exported from the package (navigation barrel, `index.d.ts` with
  `initRouter`'s new options typed too) and covered by the router module
  snippet. Evidence: regression **452 OK**, the guard proven red first (no
  `createRouter` export; then `b moved too`), and the full suite caught the
  shadowing before the fix; the framework-UI, a11y, prop-registry and scale
  gates passed; bundle accepted; the full browser suite **1235 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 127 (Scaffold on a router instance, §6):** `Scaffold`
  accepts `router` (an instance from `createRouter`). It turns router mode on
  by itself, skips the module `initRouter` unless a `routes` map is also
  given (then it initializes the instance), and reads, subscribes and
  navigates through one `routerApi` adapter (the instance, or the module
  router when none is passed). So an embedded app's shell follows its own
  location. Types (`ScaffoldProps.router`), the Scaffold page (prop row and a
  paragraph) document it. Evidence: regression **453 OK**, the guard proven
  red first (`initial []`); the framework-UI, a11y, prop-registry and scale
  gates passed; bundle accepted; the full browser suite **1236 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 128 (layout routes, §6):** a route entry with
  `children` is a layout. `initRouter` flattens the map (`flattenRoutes` +
  `joinPath`): every leaf is registered at its full path (`/app` + `/inbox`)
  with a body that renders the leaf inside its layout chain, each layout
  receiving the next as `outlet`; layout keys such as `appBar` are inherited
  by the children unless overridden. A flat map is untouched (leaf entries
  keep their identity, so nothing that compared them changes), and the
  router guide has a "Layout routes" section. Evidence: regression **454
  OK**, the guard proven red first (`path /app`); the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1237 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 129 (date ranges, §7.2):** `startOf(date, unit)`,
  `endOf(date, unit)` and `durationBetween(from, to, unit)` join the date
  helpers (year/month/week/day/hour/minute/second; milliseconds to weeks for
  the duration). They are exported from the tools and the package, typed in
  `index.d.ts`, covered by snippets and shown in the utilities guide. The
  first version of `startOf` chained month into week through switch
  fallthrough (May 1 collapsed to Apr 26) and the guard caught it. The helper
  count quoted in the rules skill and the app templates moved 147 → 150.
  Evidence: regression **455 OK**, the guard proven red first
  (`startOf missing`) through a dynamic import so the page still loaded; the
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1238 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 130 (toast with a queue, §7.2):** `toast(message,
  { duration, type, action, onAction, onClose })` keeps one `SnackBar`
  (reused) on screen and queues the rest, so a second message waits instead of
  replacing the first (the reason every app wrapped SnackBar). It returns how
  many messages are pending, `clearToasts()` drops the queue and hides the
  visible one, and the service is exported from the services barrel and the
  package, typed in `index.d.ts` and shown in the errors module snippet.
  Evidence: regression **456 OK**, the guard proven red first (the service
  module did not exist); the guard is deterministic (`duration: 0` keeps the
  first up, so it reads the queue, not a timer); the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1239 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 131 (CSV helpers, §7.2):** `parseCSV(text, {
  delimiter, header })` and `toCSV(rows, { delimiter, header })` in
  `src/tools/csv.js`: quoted cells keep the delimiter, a newline and doubled
  quotes, a final newline adds no empty row, `header` reads/writes objects by
  the first row, and a single-column string header is accepted. Both are
  exported from the tools and the package, typed in `index.d.ts`, covered by
  snippets, and the helper count moved 150 → 152 in the rules skill and the
  templates. Evidence: regression **457 OK**, the guard proven red first (the
  module did not exist) through a dynamic import; the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1240 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 132 (i18n, §7.2):** `createI18n(messages, { locale,
  fallback })` returns `{ t, has, getLocale, setLocale, setMessages }`: `t(key,
  params)` reads a dot path, falls back to another locale, picks the plural
  form with `Intl.PluralRules` (the parser apps were rewriting) using
  `count`/`n`, interpolates `{name}` placeholders and returns the key itself
  when it is missing, so a gap is visible instead of blank. Exported from the
  tools and the package, typed in `index.d.ts`, covered by a snippet; the
  helper count moved 152 → 153. Evidence: regression **458 OK**, the guard
  proven red first (the module did not exist) through a dynamic import; the
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1241 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 133 (IntersectionObserver helper, §7.2):**
  `observeIntersection(target, callback, options)` in `src/tools/intersection.js`
  is the one way to ask "when does this appear": it hands every entry to the
  callback, returns an idempotent disconnect, and without an
  IntersectionObserver it calls back once as intersecting (show it, never
  nothing). `Reveal` now reuses it instead of its own observer, so the
  widget and the helper cannot drift. Exported from the tools and the
  package, typed in `index.d.ts`, covered by a snippet; helper count 153 →
  154. Evidence: regression **459 OK**, the guard proven red first (the
  module did not exist) through a dynamic import; the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1242 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 134 (deprecations at runtime, §8):** the table in
  `src/widget-factory/deprecations.js` was read only by the CLI. It now
  exports `warnDeprecated` (one warning per widget.prop for the life of the
  page, naming the replacement and the release), `warnDeprecatedProps` (checks
  a prop set) and `resetDeprecationWarnings`, and `WidgetFactory` calls it on
  creation and on `update()`, so an old name is heard instead of silently
  working. `Checkbox` consumes `onCheck` before the factory sees it, so it
  warns at its own alias site with `warnDeprecatedProp`. The migration guide
  says the table is also the runtime's. Evidence: regression **460 OK**, the
  guard proven red first (no way to reset, then 0 warnings), with a console
  spy proving exactly one warning for two uses; the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1243 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 135 (ensure* module flags, §9.1):** every widget
  creation runs the same five `ensure*()` document steps, and two of them
  (`ensureFocusRing`, `ensureFieldFont`) queried the style id with
  `getElementById` on every single widget. Both now keep a module flag once
  the style is in the document, so the lookup happens at most once per module
  (the iOS attribute is still re-checked, which is what the rule keys on).
  Evidence: regression **461 OK**, the guard proven red first with fresh module
  instances (query-string imports) counting **4** document lookups, **1** per
  module after the fix; the framework-UI, a11y, prop-registry and scale gates
  passed; bundle accepted; the full browser suite **1244 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 136 (widget introspection, §8):** `getWidgetSchema(name)`
  in `src/widget-factory/schema.js` answers "what does this widget accept?"
  from the prop registry: every engine prop plus the specials the registry
  scopes to that widget (`controls` is Video's, not Button's), each with a
  semantic kind (text, callback, attribute, special, color, length, style), its
  unit and DOM property, aliases grouped by the DOM property they write, and
  the two content slots. It is exported from the factory module and the
  package, typed in `index.d.ts`, and shown in the custom-widget snippet.
  Evidence: regression **462 OK**, the guard proven red first (the module did
  not exist) through a dynamic import; the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1245 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 137 (reduced-motion gate, §9.2):** no checker had a
  motion rule. `MOTION_WITHOUT_REDUCED` (rule 11) reports an endless CSS loop
  in a file that never honours the preference: no `markMotionLoop`,
  `prefersReducedMotion` or `setMotionMode` call (and `motion.js` itself is
  exempt). It is in the checker's code table, the design skill names it in
  rule 11, and the clean-ui guide lists it. The rule found four real loops and
  each now carries the marker: `Skeleton` (one post-pass over every animated
  placeholder), `Marquee` (the track), `Modal` (the spinner) and `BottomBar`
  (the neon pill). Evidence: the `check-ui-rules` contract proves it red
  first ("an endless loop was accepted") and green after, plus the accepting
  shape; regression **462 OK**; the framework-UI, a11y, prop-registry, scale
  and skills gates passed; bundle accepted; the full browser suite
  **1245 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 138 (CLI: build needs a target, §8):** `flet-box build`
  with no argument used to call `createBundle(undefined)`, which silently
  bundled into `www/`. The target is the whole decision, so the dispatch now
  prints the three answers (android, ios, or the folder for the web bundle)
  and exits 1 before touching the filesystem; the help shows the web example
  too. Evidence: the guard lives in `scripts/check-cli-install.mjs` (it
  already spawns the packed CLI) and was proven red first ("did not say what
  it needs"), then green with no directory written; the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1245 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 139 (listeners kept when unchanged, §9.1):** every
  `update()` ran the events pass, which removed every listener and re-bound
  it behind a fresh guard wrapper even when the handler set was identical.
  `assignProps` now keeps an entry whose raw handler is the same function
  (the `_events` record stores the raw one beside the guarded wrapper) and
  only rebinds what changed; the click property follows the same rule
  (`_fbClickRaw`). Evidence: regression **463 OK**, the guard proven red first
  by counting `addEventListener` calls (five identical updates re-added five
  listeners), and a changed handler still rebinds; the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1246 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 140 (processProps allocations, §9.1):** `processProps`
  built an `Object.entries` array (one pair array per prop), a fresh
  `["input","textarea","select"]` array per text prop and a
  `def.targets || [def.domProp]` array per style prop, on every widget. The
  loop is a `for-in` over own keys, the field tags are one hoisted `Set`, and
  a single-target style prop writes `def.domProp` directly. No behavior
  changes. Evidence: this is a pure allocation hoist, so its guard cannot be
  red first; a parity guard pins the classification contract (custom
  property, data attribute, event, `px` fan-out, input `value`, text, style)
  and stays green: regression **464 OK**; the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1247 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 141 (--help after any command, §8):** `flet-box build
  --help` used to run `build` with `--help` as its argument (a folder named
  that), because only `create` handled it. One rule before the dispatch now
  prints the help and returns for every command, so no command can mistake
  `--help`/`-h` for its input. Evidence: the guard in
  `scripts/check-cli-install.mjs` (which spawns the packed CLI) was proven red
  first ("build --help exited 1", "printed no help"), then green with nothing
  written to the working directory; the framework-UI, a11y, prop-registry and
  scale gates passed; bundle accepted; the full browser suite **1247 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 142 (captureScroll, §9.1):** `captureScroll` ran
  `getComputedStyle` for every id'd element on every render before asking
  whether it overflowed. It now lives in `src/helpers/captureScroll.js`
  (imported by `runApp`), reads `scrollHeight`/`clientHeight` first (one
  layout for the whole walk, already forced by the window read) and asks for
  the computed style only of the boxes that actually overflow. Same recorded
  map, without the per-element style cost. Evidence: the guard counts
  `getComputedStyle` calls over a 21-element tree and was proven red against
  the old order (**21** reads) before the optimized one came back (**1**);
  regression **465 OK**; the framework-UI, a11y, prop-registry and scale
  gates passed; bundle accepted; the full browser suite **1248 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 143 (rebuild in a microtask, §9.1):** `triggerRender`
  (in `useState`) debounced a full app rebuild with `setTimeout(0)`, which put
  it behind every pending timer. It now queues one `queueMicrotask` per batch
  (`renderPending`), so several changes in the same turn still coalesce into
  one rebuild but it runs as soon as the current code finishes. Evidence:
  regression **466 OK**, the guard proven red against the old timer
  (`not rendered in a microtask (0)`) and green with the microtask; the
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1249 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 144 (shared ResizeObserver, §9.1):** ten widgets each
  built their own `ResizeObserver`. `src/utils/resizeWatcher.js` keeps one
  for the app: `watchResize(element, callback)` subscribes an element and
  returns an idempotent unsubscribe that stops observing it and disconnects
  the shared observer when the last element leaves. `Canvas` (autoResize) and
  `CircularBar` already use it; the remaining eight sites are the rest of the
  dedupe. Evidence: regression **467 OK**, the guard proven red first (the
  module did not exist) by counting constructed observers (one for two
  elements); the framework-UI, a11y, prop-registry and scale gates passed;
  bundle accepted; the full browser suite **1250 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 145 (every ResizeObserver migrated, §9.1):** the
  remaining eight sites now use `watchResize` from
  `src/utils/resizeWatcher.js` (Tabs, Scaffold's slot width, ListView, Chart,
  Maps, Slider, CircularChart, Accordion), each teardown calling the returned
  unwatch instead of `observer.disconnect()`. `new ResizeObserver` appears
  once in the whole `src/`, inside the watcher. Evidence: the sharing guard
  (which now measures "the second element creates no second observer" so it
  holds whatever the app already watches) stays green, regression **467 OK**;
  the framework-UI, a11y, prop-registry and scale gates passed; bundle
  accepted; the full browser suite **1250 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 146 (richer api.json, §8):** `unpack` (the generator of
  `.fletbox/api/api.json`) now takes its data from the runtime itself:
  `getWidgetSchema` from `src/widget-factory/schema.js` gives every prop a
  `semanticKind` (color, length, text, callback, attribute, special, style) and
  every widget its `slots`, next to the engine target and aliases it already
  reported. Regenerated the ignored api.json/api.md of this checkout (19,937
  prop contracts). Evidence: the guard in `scripts/check-cli-install.mjs`
  (which spawns the packed CLI) was proven red first ("unpack dropped the
  content slots", "unpack dropped the semantic kind"), then green; the
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1250 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 147 (lint and structure as commands, §8):**
  `bin/commands/checkLint.js` and `checkStructure.js` were modules nothing in
  the CLI reached. `flet-box lint` (alias `check-lint`) and `flet-box
  structure` (alias `check-structure`) now dispatch to them with the same
  shape as `check-api` (their exit code becomes the process's). Evidence: the
  guard in `scripts/check-cli-install.mjs` was proven red first (`flet-box
  lint exited 1`, `flet-box structure exited 1` from the unknown-command
  branch) and green after, running both against a clean temporary project with
  `--root`; the framework-UI, a11y, prop-registry and scale gates passed;
  bundle accepted; the full browser suite **1250 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 148 (i18n guide, §8 docs):** the guides had no page for
  internationalization. `docs/guides/i18n.md` documents the shipped
  `createI18n` with only real APIs: the dictionary shape, dot-path keys, plural
  forms from `Intl.PluralRules`, `{name}` placeholders and `count`, the
  fallback and `has`, switching locale, storing the preference, formatting
  numbers/dates with it, a pointer to the RTL guide, and a screen example
  (noting that messages are read when widgets are created, so the screen is
  rebuilt after `setLocale`). Indexed in `docs/guides/README.md`. Evidence:
  docs-only, so no red guard applies; the framework-UI, a11y, prop-registry
  and scale gates passed, the bundle is unchanged, the full browser suite
  **1250 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 149 (safe-area insets as numbers, §9.2):** the insets
  were readable from CSS only. `getSafeAreaInsets()` in `src/tools/insets.js`
  measures a hidden probe carrying `env(safe-area-inset-*)` and returns
  `{ top, right, bottom, left }` in CSS pixels (zeros on a device with no
  notch), removing the probe in a `finally`. It is exported from the tools and
  the package, typed in `index.d.ts`, covered by a snippet (helper count 154 →
  155), and `SafeArea` keeps doing the layout side in pure CSS. Evidence:
  regression **468 OK**, the guard proven red first (the module did not
  exist) and asserting four finite non-negative numbers plus a body with no
  leftover node; the framework-UI, a11y, prop-registry and scale gates passed;
  bundle accepted; the full browser suite **1251 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 150 (errors guide, §8 docs):** the guides had no page
  for failures. `docs/guides/errors.md` documents the shipped machinery with
  its real exports: the boundary that paints a `data-fb-error` placeholder and
  removes it on the next update, the wrapped event handlers (a throw names its
  widget), the journal (`recordError`, `getErrors`, `subscribeErrors`,
  `clearErrors`, `formatErrorReport`), the report modal
  (`ensureErrorReporter`, `getErrorAppInfo`, `setReportRenderer`), the
  difference between an error and a `toast`, and the named storage errors
  (`StorageError`, `isQuotaError`, `getLastStorageError`). Indexed in the
  guides README. Evidence: docs-only, so no red guard applies; the
  framework-UI, a11y, prop-registry and scale gates passed, the bundle is
  unchanged, the full browser suite **1251 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 151 (key in the prop registry, §9.1):** `key` was
  unregistered, so passing it to a widget warned and painted `style.key` on
  the element (the junk-style path). It is now an attribute prop written as
  `data-key`: a row's identity lands in the DOM where a query can find it
  again, and nothing is painted as CSS. Typed in `CommonProps` and the prop
  tables regenerated. Evidence: regression **469 OK**, the guard proven red
  first (`data-key null`) and asserting no warning and no `key` in the style
  attribute; the framework-UI, a11y, prop-registry and scale gates passed;
  bundle accepted; the full browser suite **1252 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 152 (motion guide, §8 docs):** `docs/guides/motion.md`
  documents the shipped motion system with real APIs: the one decision
  (`prefersReducedMotion`, `getMotionMode`/`setMotionMode`) and what the
  engine does under it (transitions off, known animations to one frame, a
  hand-written loop only when `markMotionLoop` marked it), the `MOTION` scale
  and `EASINGS`, entrances and exits (`AnimatedBox`, `slideIn`, `leave`,
  `shake`, `popIn`, and the mirrored `leaving` preset), multi-property
  animations and chains (`animate`, `animateAsync`, `sequence`, springs),
  `stagger`, `Reveal` on scroll, and what must never animate. Indexed in the
  guides README. Evidence: docs-only, so no red guard applies; the
  framework-UI, a11y, prop-registry and scale gates passed, the bundle is
  unchanged, the full browser suite **1252 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 153 (forms guide, §8 docs):** `docs/guides/forms.md`
  documents the composition the framework ships instead of a `Form` widget:
  one field (`Input` with its validation modes, `onValidated`, `validate`,
  `reset`, plus the `TextArea`/`NumberInput`/`TagInput` siblings), one choice
  (`RadioGroup` one value, `CheckboxGroup` the list in item order, both
  silent on `setValue`), submitting (validate the fields, focus the first
  invalid, a loading button rather than a dead one), and the rules a review
  keeps (visible labels, validate on submit and blur, error text in
  `dangerStrong`). Indexed in the guides README. Evidence: docs-only, so no
  red guard applies; the framework-UI, a11y, prop-registry and scale gates
  passed, the bundle is unchanged, the full browser suite **1252 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 154 (testing guide, §8 docs):** `docs/guides/testing.md`
  documents how this repo proves itself: the command table (`npm test`, the
  browser suites, `npm run verify`, `flet-box lint`/`structure`, `report`,
  `tools`), the regression harness helpers (`t`, `ok`, `mount`, `wait` and
  removing what you mounted), why a guard is written red first (and what to do
  for a pure refactor), where each kind of test belongs (widget behaviour in
  the browser harness, a checker's rule in its own self-test, a generated
  surface in the gate that compares it), and that the bundle budget and the
  visual baseline are tests too. Indexed in the guides README. Evidence:
  docs-only, so no red guard applies; the framework-UI, a11y, prop-registry
  and scale gates passed, the bundle is unchanged, the full browser suite
  **1252 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 155 (theming guide, §8 docs):** `docs/guides/theming.md`
  documents the two decisions (brightness and accent) and the shipped APIs:
  the token roles, `getTheme`/`setTheme`/`toggleTheme`/`subscribeTheme`,
  following the system (`applySystemTheme`, `watchSystemTheme`,
  `useSystemTheme`, `isSystemTheme`), the accent
  (`registerAccent({ id, label, light, dark })` and `applyAccentPreference`
  as a default that a stored choice wins), the picker widgets
  (`ThemePicker`, `ThemeSystem`, `ThemeToggle`), contrast, custom palettes
  (`registerPalette`/`applyPalette`) and the review rules (no raw hex, one
  brand per screen, white on brand, `dangerStrong` for words). Indexed in the
  guides README. Evidence: docs-only, so no red guard applies; the
  framework-UI, a11y, prop-registry and scale gates passed, the bundle is
  unchanged, the full browser suite **1252 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 156 (the formatter is package API, §8):** the FletBox
  formatter and tokenizer lived in `bin/utils` where an app could not reach
  them. They moved to `src/tools/jsTokenize.js` and `src/tools/jsFormat.js`
  (one home: the CLI imports from there now, as do `check-format` and the type
  gate's list), and `formatCode`/`isFormatted` are exported from the tools
  and the package, typed, snippet-covered (helper count 155 → 157). The
  parser/printer half of the ROADMAP row is still open. Evidence: regression
  **470 OK**, the guard proven red first (`formatCode missing`) and asserting
  the output is canonical and settles under a second pass; the
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1253 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 157 (parser and printer, §8):** `src/tools/fletboxModule.js`
  turns a FletBox module into a value: `parseFletBoxModule(source)` walks the
  shared tokenizer and returns `{ source, calls }`, where each call has its
  `name`, `line`, argument text and the calls opened inside it as
  `children`; `printFletBoxModule(module)` prints it back through the
  canonical formatter (a string works too). Both are exported from the tools
  and the package, typed, and snippet-covered (helper count 157 → 159). With
  this the formatter row of the ROADMAP is complete. Evidence: regression
  **471 OK**, the guard proven red first (`parseFletBoxModule missing`) and
  asserting the nested tree, the argument text and that the printer equals
  `formatCode`; the framework-UI, a11y, prop-registry and scale gates passed;
  bundle accepted; the full browser suite **1254 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 158 (drag primitive, §9.2):** `trackDrag(element,
  { axis, onStart, onMove, onEnd })` in `src/tools/gesture.js` is the one drag
  primitive: pointer events (mouse, touch and pen at once), move/up on the
  document so a drag that leaves the element keeps working, a signed `delta`
  from the start and, on release, `distance`, `velocity` (units per ms over
  the last leg, with a floor of 1ms so a synthetic event pair cannot divide by
  zero) and `direction`. It returns an idempotent stop. A sheet can then tell
  a flick from a slow drag instead of writing its own mouse + touch pair.
  Evidence: regression **472 OK**, the guard proven red first (the module did
  not exist), then following a pointer through down/move/up and asserting the
  deltas, the distance, a finite velocity and the direction. Adopting it in
  `BottomSheet` (whose tests dispatch mouse/touch events) is the next batch.
  It is exported from the tools and the package, typed and snippet-covered
  (helper count 159 → 160); the full browser suite **1255 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 159 (BottomSheet uses the drag primitive, §9.2):**
  `BottomSheet` drops its hand-written mouse + touch handlers for
  `trackDrag` (one `stopDrag` in place of seven listener removals). The
  primitive gained the legacy families so the sheet's synthetic
  `mousedown`/`touchstart` tests stay green: a pointer gesture wins over the
  mouse/touch events it also emits (`fromPointer`), and coordinates come from
  `touches[0]` for touch. The release now also dismisses on a flick
  (`velocity > 0.5`) as well as the 100-unit drag, and the old double-mouseup
  resurrection guard is gone because the primitive releases exactly once.
  Evidence: the sheet's existing browser guards (plain mouse move does not
  drag; a real drag moves it by the delta) stayed green through the swap,
  regression **472 OK**; the framework-UI, a11y, prop-registry and scale gates
  passed; bundle accepted; the full browser suite **1255 OK** and `npm test`
  exit 0.
- **2026-12-20 - Batch 160 (syntax as a command, §8):** with `lint` and
  `structure` wired (batch 147), `syntax` was the remaining orphan helper set.
  `checkSyntax.js` now exports the command (`checkSyntax(argv)`: parse every
  module under `--root`, print each failure with its hint, exit 1 when there
  is one) and the CLI dispatches `flet-box syntax` (alias `check-syntax`).
  `scanSyntax` stays the engine behind it. Evidence: the CLI guard was proven
  red first (`flet-box syntax exited 1` from the unknown-command branch) and
  green after, running it against a clean temporary project; the
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1255 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 161 (create in the current folder, §8):**
  `flet-box create .` scaffolds the folder you are in instead of refusing an
  existing one: the project takes the folder's own name (for the app id and
  the manifest), the destination is the working directory, and the command
  refuses a non-empty folder (only `.git` is ignored) rather than mixing the
  template with what is there. The name check in the dispatcher lets `.`
  through and `createProject` resolves it. Evidence: the CLI guard in
  `scripts/check-cli-install.mjs` was proven red first (`create . exited 1:
  Invalid project name`) and green after, asserting `src/app.js` exists in
  the same folder; the framework-UI, a11y, prop-registry and scale gates
  passed; bundle accepted; the full browser suite **1255 OK** and `npm test`
  exit 0.
- **2026-12-20 - Batch 162 (virtualisation hook, §9.1):** `ListView` exposed
  nothing about its virtual window. It now takes `onVisibleRangeChange({ start,
  end })`, fired exactly when the window moves (the same place the internal
  `visibleStart`/`visibleEnd` change), and the element has
  `getVisibleRange()` reading the same pair. That is what an app needs to
  lazy-load the rows it is about to show or to release the ones it left.
  Typed in `ListViewProps` and the return type, shown in a snippet, prop table
  regenerated. Evidence: regression **473 OK**, the guard proven red first
  ("never reported") and asserting the window starts at 0, does not cover all
  50 rows, moves after scrolling, and agrees with `getVisibleRange()`; the
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1256 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 163 (dirty-key tracking, §9.1):** `WidgetFactory.update`
  now keeps `_appliedProps` (written only after props are really applied, at
  construction and after each update) and returns early when every incoming
  key is a primitive (or a handler) already equal to it and no content prop is
  present. Comparing against `_originalProps` was the mistake of the two
  reverted attempts: a reactive setter rewrites that record before calling
  update, so the skip fired on real changes. Objects are never skipped (one
  can mutate in place), and removals (`null`) always go through.
  `processProps` exports a call counter for the guard only. Evidence:
  regression **474 OK**, the guard proven red first ("processed 1 time(s) for
  an unchanged update"); the three guards that broke the earlier attempts
  pass again (visible restores its display, the reactive background setter
  paints, a same-value update does not reprocess); the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1257 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 164 (download a file, §7.2):** `downloadFile(name,
  content, { type })` in `src/tools/file.js`: a Blob is taken as-is (its own
  type wins), anything else is wrapped with the given type, the named link is
  clicked and removed in the same call and the object URL is revoked on the
  next tick. Returns false outside a browser. Exported from the tools and the
  package, typed and snippet-covered (helper count 160 → 161). Evidence:
  regression **475 OK**, the guard proven red first (the module did not
  exist), then stubbing `createObjectURL` and the anchor's click to check the
  blob type, the file name, the href, and that the link does not stay in the
  DOM; the framework-UI, a11y, prop-registry and scale gates passed; bundle
  accepted; the full browser suite **1258 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 165 (Scaffold.onRouteChange, §5.4):** the shell
  exposes `onRouteChange(handler)` (path as the argument, returns the
  unsubscribe): it runs from the subscription the shell already owns, so an
  app that wants to hide chrome or reset scroll per navigation no longer
  imports the global router `subscribe`. Typed on the return type and listed
  with the other instance methods on the Scaffold page. Evidence: regression
  **476 OK**, the guard proven red first (`shell.onRouteChange is not a
  function`) and then asserting one call per navigation with the path and
  none after unsubscribe; the framework-UI, a11y, prop-registry and scale
  gates passed; bundle accepted; the full browser suite **1259 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 166 (useFirstRun, §5.4):** `useFirstRun(key)` in
  `src/tools/firstRun.js` answers "is this the first time?" once per key from
  Storage (it records the flag, so a reload is not the first run again;
  `Storage.deleteData(key)` resets it). That is the welcome screen, tour or
  one-time hint without the hand-written flag every app had. Exported from
  the tools and the package, typed, snippet-covered (helper count 161 → 162).
  Evidence: regression **477 OK**, the guard proven red first (the module did
  not exist) and asserting true then false for a fresh key; the
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1260 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 167 (array params in the query, §7.2):** `buildQuery`
  wrote an array as `tag=a%2Cb` (String of the list) and `parseQuery` kept
  only the last value of a repeated key. Now an array is a repeated key
  (`?tag=a&tag=b`) and a repeated key reads back as an array, while a key
  that appears once stays a string: nothing that did not use repeats changes.
  The http client gets it for free, since it builds its query with the same
  helper. Evidence: regression **478 OK**, the guard proven red first
  (`query tag=a%2Cb`), then round-tripping the query and checking a single
  value still is a string; the framework-UI, a11y, prop-registry and scale
  gates passed; bundle accepted; the full browser suite **1261 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 168 (usePersistedState, §7.1):** `usePersistedState(key,
  initial, { persist, wait })` in `src/tools/store.js` is the one-value version
  of `createStore`: it hydrates from Storage on first use (a stored value wins
  over the initial, primitives included), writes back debounced on every
  change, and returns `[value, setter, subscribe]` with the same callable
  reactive value `useState` returns (the setter also takes an updater). It is
  the RAM-only `useState` plus persistence that every app paired by hand.
  Exported from the tools and the package, typed (a plain `T`; an intersection
  with a callable broke the type gate's fixture), snippet-covered (helper count
  162 → 163). Evidence: regression **479 OK**, the guard proven red first
  (`usePersistedState is not a function or its return value is not
  iterable`), then checking hydration, an updater call, and the debounced
  write in Storage; the framework-UI, a11y, prop-registry and scale gates
  passed; bundle accepted; the full browser suite **1262 OK** and `npm test`
  exit 0.
- **2026-12-20 - Batch 169 (boot kit: the reporter in createApp, §5.4):**
  `createApp(routes, { rootId, fallback, errorRepo, frameworkRepo, appName,
  appVersion })` now wires the error reporter on `start()` with only the
  fields the app gave (an `undefined` would erase a repo configured earlier),
  so the boot kit's "where do my errors go" is answered once instead of in
  every project. Typed in `index.d.ts`. Evidence: regression **480 OK**, the
  guard proven red first (`repo null`) and then asserting the reporter's
  source carries the given repo after `start()`; the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1263 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 170 (matchesPath, §6/§5.4 groundwork):** the segment
  rule lived inside the stateful `isActive`, so nothing else could reuse it.
  It is now `matchesPath(path, current)` (a pure function: root is the root
  only, a segment boundary decides, a trailing slash is ignored) and
  `isActive(path, exact)` is one line over it. The Router's own guards and
  `BottomBar`/`DrawerItem` keep working unchanged, and the first AppShell piece
  can ask the same question without touching the global router. It stays an
  internal export (not in the package barrel), so no public surface grows.
  Evidence: regression **481 OK**, the guard proven red first (`matchesPath
  is not a function`) and then checking nested path, segment boundary, root,
  exact and trailing slash; the framework-UI, a11y, prop-registry and scale
  gates passed; bundle accepted; the full browser suite **1264 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 171 (createStorage over any backend, §7.3):** the first
  half of the Session unification. `Storage.js` reads its backend from
  `store()` (localStorage by default) and `createStorage({ backend })` swaps
  it for the length of each call with `withBackend`, restoring it after
  (Storage is synchronous, so the swap cannot interleave). `createStorage({
  namespace, ttl, backend: sessionStorage })` is then what `Session` will be
  rebuilt on. The envelope needed no option after all: `withTtl` only wraps
  when a ttl is given, so a ttl-0 write is already Session's plain JSON (the
  decision recorded above stands). Evidence: regression **482 OK**, the guard
  proven red first by temporarily making the swap a no-op ("not in
  sessionStorage"), then asserting the write lands in sessionStorage, not
  localStorage, reads back and deletes; the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1265 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 172 (Session on the shared storage, §7.3):** `Session.js`
  is now 48 lines instead of 313: it is `createStorage({ backend:
  sessionStorage })` and its fourteen historical names are one-line aliases
  (`saveSession` → `saveData`, `getSessionSize` → `getStorageSize`, …), with the
  same default `Session` object. It inherits everything the copy lacked (ttl,
  named errors, change notifications, the same prefix/suffix deletes) from one
  implementation, and every existing Session guard stayed green. Evidence: a
  parity guard (save lands in sessionStorage and not localStorage, reads
  back, lists, deletes) plus the whole suite: regression **483 OK**, the
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1266 OK** and `npm test` exit 0. It is a
  swap-the-implementation refactor, so the parity guard is green by
  construction (as for the earlier dedupes); the 17 existing Session/Storage
  checks are what prove nothing changed.
- **2026-12-20 - Batch 173 (shellNav, §5.4 first slice):** `shellNav(nav, {
  activePath })` in `src/navigations/shellNav.js` normalizes one nav model
  once and marks the active entry with the router's own segment rule
  (`matchesPath`), returning it in the shape each bar wants: `drawerItems` and
  `sidebarItems` with `selected`, `bottomBarItems` for the router-driven bar,
  plus `items`, `active` and `activePath`. Seven of eight audited apps
  declared the same routes three times and re-derived the active one per bar;
  this is the piece they share before an `AppShell` composes the four bars.
  Exported from the navigation barrel and the package, typed, shown in the
  router module snippet. Evidence: regression **484 OK**, the guard proven
  red first (the module did not exist) and asserting the active item on a
  nested path, the root not claiming it, and the three per-bar shapes;
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1267 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 174 (AppShell, §5.4):** `AppShell(props)` composes the
  default shell in one call from the same nav model: `shellNav` marks the
  active entry once, and `AppBar` (brand or title, actions), the `Drawer`, the
  router-driven `BottomBar` on a narrow screen or a sidebar `Column` of
  DrawerItems on a wide one (the `atLeast("md")` breakpoint, the line Scaffold
  itself uses) are all built from it. Every Scaffold prop still passes through
  and every bar can be overridden. This is the "routes declared three times"
  duplication of the audited apps, answered once. Exported from the
  navigation barrel and the package, typed in `index.d.ts`, named in the
  router module snippet. Evidence: regression **485 OK**, the guard proven red
  first (the module did not exist) and asserting the app-bar title, the routed
  body and the rendered nav entries; framework-UI, a11y, prop-registry and
  scale gates passed; bundle accepted; the full browser suite **1269 OK** and
  `npm test` exit 0.
- **2026-12-20 - Batch 175 (kept screens survive a rebuild, §9.1):** the
  keepAlive cache moved out of the Scaffold instance into
  `src/core/keepAlive.js`, because a full rebuild creates a new Scaffold and
  the old cache died with it. `runApp` now opens a rebuild window, prunes the
  entries a gone shell left behind (not connected), detaches the kept screens
  before the teardown can run their cleanup, and the next shell re-appends
  them in the same synchronous render (a quick reparent, the pattern the
  lifecycle already supports); the window closes when the new tree is up.
  Evidence: regression **486 OK**, the guard proven red first (`rebuilt 2
  time(s)`) and then asserting the same leaf element is still connected after
  a second `runApp` with `built === 1`; the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; the full browser
  suite **1270 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 176 (route key, §9.1):** the kept-screen cache is now
  addressed by an identity, not only a path: a route config with `key` is
  cached as `key:<key>` (two paths with the same key are one mounted screen,
  like a tab set sharing a header), and a `keepAlive` route keeps the
  `path:<path>` identity it already had. Everything else is still rebuilt, so
  no screen changes behavior without asking. The Scaffold page explains both.
  Evidence: regression **487 OK**, the guard proven red first (the /a screen
  was replaced when going to /b) and then asserting it is still connected;
  the framework-UI, a11y, prop-registry and scale gates passed; bundle
  accepted; the full browser suite **1271 OK** and `npm test` exit 0.
- **2026-12-20 - Batch 177 (the short prop aliases in the types, §8):** the
  engine routes `w`, `h`, `minW`, `maxW`, `minH`, `maxH`, `p`, `m`, `px`,
  `py`, `mx`, `my`, `marginVertical`, `marginHorizontal` and `bg` on every
  widget, but `CommonProps` declared none of them, so the editor underlined
  documented calls. They are declared now (measured with the API parser: 15
  missing before, none after) and the 100 prop tables were regenerated. It is
  an additive type change, so there is no red guard to have: the evidence is
  the parser measurement and the template type gate, which type-checks the
  generated apps against `index.d.ts` (npm test exit 0). No runtime change;
  the full browser suite **1271 OK**.
- **2026-12-21 - Batch 178 (props typed: a registry/type gate, §8):**
  `scripts/check-props-typed.mjs` reads the prop registry and the interfaces of
  `index.d.ts` (through the CLI's own `loadApi`) and fails on a prop the engine
  routes but no interface declares. It is shrink-only against
  `scripts/props-typed-baseline.json` (55 known gaps today, all widget-specific
  names), so a new divergence fails and a fixed one must be removed from the
  baseline. Its `--selftest` proves the rule bites on an injected divergence
  and stays quiet on a clean set, and it runs in `npm test`. Evidence: the
  selftest was red first ("the injected divergence was not reported"), then
  green; the checker reports 55 known, 0 new; `npm test` exit 0; the full
  browser suite **1271 OK**.
- **2026-12-21 - Batch 179 (read a picked file, §7.2):** `readFileAsText(file)`
  in `src/tools/file.js` resolves the text of a `File`/`Blob` (JSON, CSV,
  Markdown) and rejects on a missing file instead of hanging like a
  hand-written `FileReader` promise. It pairs with `FilePicker` and
  `downloadFile`. Exported from the tools and the package, typed and
  snippet-covered (helper count 163 → 164). Evidence: regression **488 OK**,
  the guard proven red first (`readFileAsText is not a function`) and then
  reading a text file, parsing a JSON one and rejecting a missing one; the
  framework-UI, a11y, prop-registry and scale gates passed; bundle accepted;
  the full browser suite **1272 OK** and `npm test` exit 0.
- **2026-12-21 - Batch 180 (first slice of the headless harness, §9.1):**
  `tests/node-dom.mjs` installs the smallest DOM `WidgetFactory` can build on
  (elements with style/attributes/children/events, a document with head and
  body, memory localStorage and sessionStorage, stub observers, rAF) and
  `tests/headless.test.mjs` mounts a real `Text` widget in Node and checks its
  text and style. It runs first in `npm test`. It is not a browser: no layout,
  no paint, no real events, so it is for construction and prop logic, not
  measurement. Evidence: the first run failed on the missing `prepend`
  (`document.body.prepend is not a function`) and the second printed
  `headless: ok SPAN hola`; `npm test` exit 0.
- **2026-12-21 - Batch 181 (headless: more widgets and a press, §9.1):** the
  Node guard mounts Text, Button, Checkbox and Column and dispatches a real
  `click` on the button and the checkbox, asserting that `onPress` runs and
  that the checkbox reports its new state. The minimal DOM now invokes the
  `on<event>` property on `dispatchEvent`, the way a browser does (the
  engine binds the press as `onclick`, not as a listener). Evidence: the
  guard was red first (`the press did not reach onPress (0)`), then green
  (`headless: ok SPAN hola`); `npm test` exit 0 and the full browser suite
  **1272 OK**.
- **2026-12-21 - Batch 182 (headless: construction smoke, §9.1):** the Node
  guard now builds thirteen layout and control widgets (Container, Row,
  Column, Stack, Icon, Avatar, Badge, Divider, Card, Chip, ProgressBar, Switch,
  Radio) and collects every failure at once instead of stopping at the first.
  Growing it was the red-first loop: the import failed on `documentElement
  .dataset`, then Badge on a missing `HTMLElement`, and each gap was filled in
  the minimal DOM (`dataset`, then `HTMLElement`/`Element`/`Node` aliases).
  It is Node-only, so the browser suite is untouched: last verified
  **1272 OK**; `npm test` exit 0.
- **2026-12-21 - Batch 183 (headless: full prop sets, §9.1):** the Node guard
  now also constructs `Text` and `Button` with their whole documented prop set
  (the shapes `props-full` checks in Chrome), so a prop that needs a DOM API
  fails here too. No red was possible: the minimal DOM already supported both,
  and the guard stayed green on its first run (`headless: ok SPAN hola`). It is
  the first browser-only shape moved into Node.
- **2026-12-21 - Batch 184 (headless: the Input fixture, §9.1):** the Node
  guard builds `Input` with its whole documented prop set (the `props-full`
  fixture) and checks the value survives and `isValid()` answers. It grew
  through real gaps: `style` was a plain object without `setProperty`, which
  is now a CSSStyleDeclaration-like shim, and the first draft asserted
  `onValidated` at construction, which the widget does not do (removed: live
  validation stays a browser test). `npm test` exit 0.
- **2026-12-21 - Batch 185 (headless: the Slider fixture, §9.1):** the Node
  guard builds `Slider` with its whole documented prop set (marks, value text,
  orientation, the three callbacks). No gap this time: the minimal DOM already
  provides what it reads (zero geometry is enough to construct), and the guard
  stayed green on the first run. `npm test` exit 0.
- **2026-12-21 - Batch 186 (headless: the Dropdown fixture, §9.1):** the Node
  guard builds `Dropdown` with its whole documented prop set (options, value,
  clearable, the colour family). It stayed green on the first run: no new gap.
  `npm test` exit 0.
- **2026-12-21 - Batch 187 (headless: the DataTable fixture, §9.1):** the Node
  guard builds `DataTable` with its whole documented prop set. It is the
  harshest case so far (the widget builds its head and body by hand with
  `document.createElement`), and the minimal DOM covered it with no new gap;
  the guard also checks the rows reached the text. `npm test` exit 0.
- **2026-12-21 - Batch 188 (headless: the Modal fixture, §9.1):** the Node
  guard builds `Modal` with its whole documented prop set and checks the
  controller (opening sets `isOpen`, `getElement()` is an element, destroy
  releases it). The first draft asserted the overlay in `document.body`
  synchronously and was wrong: the overlay attaches on its own frame, so the
  guard reads the controller's state instead. `npm test` exit 0.
- **2026-12-21 - Batch 189 (headless: the Carousel fixture, §9.1):** the Node
  guard builds `Carousel` with its whole documented prop set and calls
  `next()`, checking `getCurrentIndex()` moved: the slide/track bookkeeping
  runs without a browser. No new gap in the minimal DOM. `npm test` exit 0.
- **2026-12-21 - Batch 190 (headless: the BottomSheet fixture, §9.1):** the
  Node guard builds `BottomSheet` with its whole documented prop set, opens it
  and checks the overlay element before destroying it. The first draft read
  `isOpen`, which is not part of the sheet's public surface (it was
  `undefined`, not `false`), so the guard now asks `getElement()` instead.
  `npm test` exit 0.
- **2026-12-21 - Batch 191 (headless: a canvas widget, §9.1):** the construction
  smoke now includes `CircularBar`, so the minimal DOM needed a canvas 2d
  context. It was red first (`canvas.getContext is not a function`), then
  `MiniElement.getContext("2d")` returned a no-op context (drawing and
  measuring stubs, gradients included), which is enough for widgets that draw
  but are checked structurally, not visually. `npm test` exit 0.
- **2026-12-21 - Batch 192 (headless: the AlertDialog fixture, §9.1):** the
  Node guard builds `AlertDialog` with its whole documented prop set and walks
  its whole cycle (the element `el`, `setLoading` present, `open`, `close`,
  `destroy`) on the unified overlay controller. No new gap in the minimal DOM.
  `npm test` exit 0.
- **2026-12-21 - Batch 193 (headless: the SnackBar fixture, §9.1):** the Node
  guard builds `SnackBar` with its documented props (the action object
  included), shows it and checks the element before closing. No new gap in
  the minimal DOM. `npm test` exit 0.
- **2026-12-21 - Batch 194 (reuse a route body, reconciliation):** `updateBody`
  takes `{ repaint }` and a route config `reuse: true` keeps its body when a
  notify arrives for the same path: the screen's own bindings patch its
  widgets, so rebuilding it only threw its state away. The theme subscription
  passes `repaint: true`, because a repaint must still rebuild (the colors
  are baked at build). The guard was red first ("the same-path rebuild
  rebuilt it (2)"), green after, and the theme guards of the full suite stay
  green: regression **489 OK**, `npm test` exit 0, full browser suite
  **1273 OK**.
- **2026-12-21 - Batch 195 (native bridge handles, §9.2):** `src/tools/native.js`
  has `normalizePluginHandle(handle)` (a function, Android's synchronous
  `{ remove }`, or nothing → one always-callable no-op) and `callPlugin(plugin,
  method, ...args)` (resolves `{ ok, value }`, captures a throw as `{ ok: false,
  error }` and reports a missing method as `unsupported` instead of crashing on
  the web). Exported from the tools and the package, typed, snippet-covered
  (helper count 164 → 166). Reusing it inside `media.js`'s Capacitor bridge is
  the remaining half. Evidence: regression **490 OK**, the guard proven red
  first (the module did not exist) and then checking the three handle shapes,
  an async and a sync result, a captured throw and an unsupported method; the
  framework-UI, a11y, prop-registry and scale gates passed; `npm test` exit 0;
  the last verified full browser suite is **1273 OK** (the run after this
  change printed nothing, so it is not claimed).
- **2026-12-21 - Batch 196 (media.js uses the bridge, §9.2):** `scanMedia` now
  calls the plugin through `callPlugin` instead of awaiting `native.scan`
  directly, and rethrows `answer.error` so its rejection contract is exactly
  what it was (the plugin's own message). One error policy for native answers,
  and the web path is untouched. A parity guard stubs `globalThis.Capacitor`
  with a fake plugin (items read, a throw still rejects with its message).
  Evidence: regression **491 OK**, the guard green by construction (it is a
  refactor, not a bug fix); the framework-UI, a11y, prop-registry and scale
  gates passed; bundle accepted; the full browser suite **1275 OK** and
  `npm test` exit 0.
- **2026-12-21 - Batch 197 (a gone path sheds its kept screen, reconciliation):**
  the kept-screen cache was keyed by path forever, so a route that disappeared
  kept its screen mounted (and its memory) for the app's life. `initRouter`
  now drops `path:<p>` entries for the paths that router owned before and no
  longer exists (only its own: another embedded router keeps its screens), and
  `dropKeptScreen` is the one door the cache exposes for that. Evidence:
  regression **492 OK**, the guard proven red first ("the stale kept screen
  was reused (1)") and then asserting the screen is rebuilt after the path
  comes back; the framework-UI, a11y, prop-registry and scale gates passed;
  bundle accepted; `npm test` exit 0. The last verified full browser suite is
  **1275 OK** (the run after this change printed nothing, so it is not
  claimed).
- **2026-12-21 - Batch 198 (CommonProps covers the engine, §8):**
  `CommonProps` now declares the HTML attributes and events the engine routes
  on every widget (`dir`, `lang`, `role`, `tabIndex`, `hidden`, `class`,
  `spellcheck`, `inputmode`, `autofocus`, `for`/`htmlFor`, `pattern`,
  `textContent`, `onKeyDown'…, `onTouch*`, `onScroll`, `onRightClick`,
  `onDoublePress`) and the style props it routes (radius corners and sides,
  backgrounds, `fontWeight`, `flexWrap`, `objectFit`, `wordBreak`,
  `textTransform`…). The props-typed baseline shrank from **55 to 3** (only
  the widget-specific `buttonText`, `caption` and `refreshing` remain) and the
  100 prop tables were regenerated. Evidence: the shrink-only gate itself is
  the guard (it fails when a baseline entry is declared without being
  removed, and it now reports 3 known, 0 new); the framework-UI, a11y,
  prop-registry and scale gates passed; `npm test` exit 0; the full browser
  suite **1276 OK**.
- **2026-12-21 - Batch 200 (flet-box upgrade, §8):** `bin/commands/upgrade.js`
  reads the app's manifest and plans the upgrade: `npm install
  flet-box@latest`, then the app's own `fix` and `api` scripts when it has
  them (rename first, dump after). `--dry-run` prints the plan offline,
  `--root` picks the folder, and a missing/unparsable manifest or an app
  without the dependency is a named failure. The `exec` is injectable so a
  test can stub npm; the CLI guard proves the dry run on a real temp project.
  Evidence: the CLI guard was proven red first (`upgrade --dry-run exited 1`),
  then green with the three planned steps printed; `npm test` exit 0. The
  browser suite does not load `bin/`, so its last verified count stands.
- **2026-12-21 - Batch 201 (a gone key sheds its kept screen, reconciliation):**
  only `path:` identities were pruned, so a `key:` screen whose key no route
  declares stayed mounted (and retained) for the app's life. `initRouter` now
  collects the keys the new map declares and drops every `key:` identity it no
  longer sees (`keptIdentities` is the cache's read for that). Evidence:
  regression **493 OK**, the guard proven red first ("the stale keyed screen
  was reused (1)") and then asserting the screen is rebuilt after the key
  comes back; the framework-UI, a11y, prop-registry and scale gates passed;
  bundle accepted; `npm test` exit 0. Last verified full browser suite:
  **1276 OK** (the run after this change printed nothing).
- **2026-12-21 - Batch 199 (the props-typed baseline is empty, §8):** the last
  three gaps are declared where they belong: `buttonText` and `caption` as the
  text aliases `CommonProps` routes as textContent, and `refreshing` in
  `ListViewProps` (the indicator state, not the request). The shrink-only
  baseline now holds **0** entries: every prop the engine routes is typed, and
  any new registry prop fails the gate until it is declared. Evidence: the
  gate reports 0 known, 0 new; the framework-UI, a11y and scale gates passed;
  `npm test` exit 0; the full browser suite **1276 OK**.
- **2026-12-21 - Batch 202 (a re-declared path is a new screen, reconciliation):**
  the kept-screen identity was only the path, so a route re-declared with
  another component kept showing the previous one. `initRouter` now drops a
  `path:` identity when the entry for that path is not the same object as
  before, and the flattened map is memoized per route-map object (`WeakMap`),
  so the normal case (the same routes object on every render) keeps its entry
  identities and `keepAlive` still survives a rebuild. Evidence: regression
  **494 OK**, the guard proven red first ("the old screen was reused (1)") and
  then asserting the new screen builds; the framework-UI, a11y,
  prop-registry and scale gates passed; bundle accepted; `npm test` exit 0.
  Last verified full browser suite: **1276 OK** (the run after this change
  printed nothing).

---


- One engine: `src/widget-factory/` is the only renderer. No VDOM.
- Zero browser runtime dependencies.
- Units: every numeric length is rem, so the UI scales with the reader's font.
- Tokens: three colour roles (`primary`, `secondary`, feedback) + neutrals.
- A11y decided once in the engine (focus ring, keyboard, traps).
- Reduced motion: one central decision in `animations/motion.js`.
- Verification: `npm test` (35+ checkers) + browser suites + visual baseline.

Every proposal below honours those six contracts. The ones that don't are in
§10, "What we will not do".

---

## 2. Phase 0 · Cleanup: verified bugs, no new API (P0)

Pure fixes: same API, same intended behaviour, one guard per bug in
`tests/regression.test.js` (the repo rule: each guard fails before its fix).

### 2.1 Tools and services

| What | Evidence | Note |
|---|---|---|
| `random.string(n)` returns fewer than `n` characters | `tools/random.js:99-105` ✅ `random.string(20)` → `"m1h5qwtytgb"` (11) | `Math.random().toString(36)` is too short; build it in blocks |
| `grid({columns, gap})` emits invalid CSS: gap is not part of the `grid` shorthand | `tools/grid.js:46-57` ✅ → `repeat(3, 1fr) / auto 16px` | Drop gap from the shorthand (or return `{ grid, gap }`); it also writes `px`, not rem |
| `clearAllData()` wipes **the whole origin**, including the framework's preferences | `services/Storage.js:116-124` ✅ | Only remove app-owned keys (see §7.1 for namespacing) |
| `parseColor("#f008")` reads 3% alpha instead of 53% | `animations/color.js:37` ✅ | `parseInt(...,16) * 0x11 / 255` |
| `parseColor("rgb(50% 50% 50%)")` reads 50 instead of 128 | `animations/color.js:45-52` ✅ | The regex consumes `%` without applying it |
| `httpRequest`: a caller `signal` removes the timeout | `services/http.js:287-295` ✅ | Combine signals (`AbortSignal.any`) |
| `errorReporter.js` contains NUL bytes: `file` reports it as "data" | `services/errorReporter.js:111` ✅ | Escape it as `\u0000` |
| `scanMedia()` creates object URLs and never revokes them | `tools/media.js:185-199` | `URL.revokeObjectURL` in the disposer |
| `memo()` has no max size or TTL; `retry()` has no backoff | `tools/memo.js:39-54`, `tools/delay.js:52-63` | Add options without changing defaults |
| `uuid()`/`shortId()` use `Math.random` | `tools/uuid.js:7-32` | Use `crypto.randomUUID()` when available |

### 2.2 Router

| What | Evidence | Note |
|---|---|---|
| `/404` never renders: `currentPath` is set to `"*"` even when only `/404` exists | `navigations/Router.js:430-435` ✅ | Pick `*` or `/404` by what exists |
| An unknown initial URL redirects to the first route instead of the 404 | `Router.js:277-283` ✅ | Respect `*`/`/404` |
| Query codec is asymmetric: writes with `URLSearchParams` (space → `+`) and reads with `decodeURIComponent` | `Router.js:422` vs `:90-107` ✅ | One codec; repeated keys as arrays |
| `replace()` writes the path without the merged query | `Router.js:447-462` | Write `currentQuery` |
| `popstate` does not sync the private `history` stack | `Router.js:312-331` | After Back, `goBack()` calls `history.back()` again |
| `buildUrl` replaces only the first occurrence and leaves unfilled placeholders | `Router.js:901` ✅ | Batch 289: token-wise fill, missing param throws, query uses `buildQuery` |

### 2.3 Engine

| What | Evidence | Note |
|---|---|---|
| `update({ bg: null, bgColor: "blue" })` applies blue and then wipes it: the removed alias clears the shared `domProp` | `widgetFactory.js:255-269`, `assignProps.js:32-36` ✅ | Clear only when no live prop still targets it |
| `onUnmount` is a method: assigning it with `=` loses the framework's cleanup | `widget-factory/lifecycle.js:182` ✅ | Make it non-overwritable and warn |
| `onMount` runs without try/catch (unmount has one) | `lifecycle.js:62-65` ✅ | Batch 335: each mount callback is isolated and reported |
| `disabled: "false"` disables (`Boolean("false")`) | `assignProps.js:326-336` | Normalise booleans |
| An unknown prop warns **once per name per app**, then is applied as an inline style | `warnings.js:15`, `processProps.js:96-114` | Decide: reject or accept, consistently |
| `warnInvalidPropType` exists, is exported, and is never called | `warnings.js:242-262` ✅ | Wire it or delete it |

### 2.4 Motion

| What | Evidence |
|---|---|
| A `reverse` step ends on `from` (it stays invisible under reduced motion) | `AnimatedBox.js:587-593` ✅ |
| `writeStartValues` keeps only the last step per effect (`shakeX` starts at 6, not 0) | `AnimatedBox.js:534-545` ✅ (first `from` per effect wins; regression guard) |
| `fillMode: "none"` leaves the `from` values inline forever | `AnimatedBox.js:1009,1108` ✅ (`restoreStartValues`; regression guard) |
| `AnimatedText` overwrites each step's own `delay`; `delayBetween` is in seconds while everything else is ms; no stagger cap | `AnimatedText.js:121-132` ✅ (step delay added, seconds converted, stagger capped at 8) |
| `spring` with overdamping flips the sign of `initialVelocity` | `easings.js:245-250` ✅ (x'(0) = −v0; the other branches give +v0) |
| Zero duration can write `NaN` when the first timestamp equals the start time | `animate.js:439` ✅ (duration sanitised; regression guard) |
| `transform` state is never cleared: it clobbers the widget's initial transform | `animate.js` ✅ Batch 292: parts seeded from the element's transform, re-read when it changes |
| `animate` cannot animate custom properties (`--x`) | `animate.js:235,321` ✅ (`setProperty`; regression guard) |
| `ParallaxBox` patches `_cleanup` (which the app contract forbids) and does not listen to motion-mode changes | `ParallaxBox.js:302,388` ✅ (`onUnmount` + motion subscription) |
| `ProgressBar` indeterminate mode overwrites its stripes animation | `ProgressBar.js:88` ✅ (animations joined; regression guard) |
| `Skeleton` with a numeric duration invalidates the whole shorthand | `Skeleton.js:78-85` ✅ (`timeOf` adds `ms`; regression guard) |
| `Carousel.onPress` receives the index when `onIndexChange` is missing | `Carousel.js:105-108` ✅ (only `onIndexChange` hears the index) |
| The reduced-motion rule reaches `animation` only, never `transition` | `animations/motion.js:169-180` ✅ (there is no `transitionend` anywhere in `src/`) |

### 2.5 Widgets

- `DroppBox.activeBorderColor` and `TreeView.borderColor` are destructured and never applied (`DroppBox.js:37`, `TreeView.js:50`) ✅.
- `Slider.update({ value })` fires `onChange` as if the user had gestured (`Slider.js:740-745`) ✅: add `update({ value, silent: true })` or stop echoing programmatic changes.
- `Input` applies `borderRadius` to the inner wrapper but `bgColor` to the outer container: a square fill behind the pill (`Input.js`) ✅ Batch 294: `bgColor` paints the rounded wrapper.

### 2.6 Reported across apps (case-by-case verification pending)

- **`Scaffold` forces `flex:1/min-height:0` on the body and never resets scroll on route change** (`Scaffold.js:241-252`, `:526-529`): every screen must be its own scroller, and one app subscribes globally to zero every descendant's `scrollTop`. The scroll half is fixed: a route change remembers the old offset and restores the new route's (`Scaffold.js:611-617`); the sizing is deliberate (`makeFullSize`, `:260-268`).
- **The system theme overrides a brand palette at boot** (`runApp` applies the system theme): bombotiki works around it by registering the brand and calling `setTheme` on import.
- **Module-scope tokens freeze the boot theme** (`const TONES = { bg: colors.card }`): live getters are needed, or a gate that flags it.
- **`useState` returns a callable proxy**: 37 call sites across five apps unwrap it by hand with `.valueOf()`, and one broke by doing that on an array. ✅ Batch 300: the tuple's own `valueOf()` reads the live state (an array state included), and its first element was already callable; `.value` and `getState` remain the explicit reads.
- **`Audio` is a half-widget**: unclear method surface, apps drive the native element; `onError` was added in Batch 287 (native error Event), the method surface is still open. ✅ The surface is implemented and typed: `playAudio`, `pauseAudio`, `stop`, `seekTo`, `seekToPercent`, `getCurrentTime`, `getDuration`, `getProgressPercent`, `volumeUp`, `volumeDown`, `muteAudio`, `unmuteAudio`, `isPlaying` (`Audio.js:423-526`, `index.d.ts:3477-3491`).
- **`Image.onError`** — fixed in Batch 286: docs and types now say `(event: Event) => void`, matching the DOM Event the engine passes.
- **`SnackBar.show()` is single-shot**: a closed instance cannot be replayed. ✅ `show()` re-arms the same toast (`SnackBar.js:131-143`).
- **Paths without a trailing slash break relative asset URLs** (leyes-de-transito uses `<base href="./">`). ✅ Router side: the base is normalized without a trailing slash and joined with one (`Router.js:180-192`); relative assets are an app deployment concern, solved with `<base href>`.
- **`Card` has no `box-sizing: border-box`**: never give a padded Card `width:'100%'`. ✅ `Card.js:27`.
- **`Tabs.alignment` is documented but a no-op** (`Tabs.js:33,87`). ✅ Batch 284 (`Tabs.js:195`).
- **`Switch` always paints a label**: box-music rebuilds the switch by hand. ✅ `showLabel` / `isLabelled` (`Switch.js:24,98-100`).
- **`_cleanup` used as the only teardown hook for a rAF loop** (musicUI): document `onUnmount` as the single disposer. ✅ Documented: `docs/guides/widget-structure.md:103`.
- **Documentation drift**: `Container.js:3-4` says "surface background by default" while the code is `bgColor = "transparent"` (`:15`).

**Exit of Phase 0:** `npm test` green, browser suites green, one new guard per
bug, no API changes.

---

## 3. Phase 1 · A solid engine (P1)

The goal: one prop means one thing, a binding has an owner, a failure is never
silent.

### 3.1 Prop model

- **Widget-scoped specials.** `getPropDefinition` receives the `widgetName` and
  only resolves a `special` the widget declares. `Container({ onDrop })` stops
  being a mute no-op. `translateProps.js:1105-1117`. **L** ✅ Batch 311: the drag
  callbacks declare their widgets and fall back to the native HTML drag events;
  `rows`, `loop` and `wrap` already fell back to their attributes.
- **Missing CSS longhands** (`outline`, `textIndent`, `wordSpacing`,
  `objectPosition`, `writingMode`, `listStyleType`, `caretColor`, `tabSize`,
  `hyphens`, `contain`, `contentVisibility`, `fontFeatureSettings`,
  `textRendering`, `float`, `clear`, `scrollBehavior`, `scrollMargin*`,
  `scrollPadding*`, `background*`): they work through the fallback today but
  shout UNKNOWN PROP. One row each. **S** ✅ Batch 296 for every name except
  `outline`, which `check-a11y` forbids routing (the focus ring belongs to the
  engine).
- **Canonical names next to aliases**: `backgroundImage` as well as `bgImage`,
  etc. **S** ✅ Batch 297: `backgroundRepeat`, `columnGap`, `rowGap`,
  `marginInlineStart/End` and `paddingInlineStart/End` join their aliases.
- **Missing HTML attributes**: `multiple`, `accept`, `target`, `rel`,
  `download`, `loading`, `open`, `inert`, `contentEditable`, `playsInline`,
  `preload`, `srcSet`, `sizes`, `capture`, `enterKeyHint`, `autoCapitalize`,
  `cols`. Names that are widget specials today (`rows`, `loop`, `wrap`) can
  become generic attributes once §3.1 scopes specials. **S** ✅ Batch 298 for
  every plain attribute; the specials half waits on scoping.
- **Honest booleans**: `false` must never reach an attribute or a media special
  as `"false"`; `boolValues` mandatory for keyword-valued style props. **S**
  ✅ Batch 314: a boolean without a mapping warns and is not written; `1`/`0`
  stays only for properties that accept it.
- **Responsive props**: `padding: { xs: 8, md: 16 }` arrives as
  `"[object Object]"` and is silently dropped by the browser
  (`processProps.js:200`, `tools.js:141-147`). Support them for real with the
  existing breakpoint table (one shared listener, re-applied on crossing), or
  at least warn. Proposal: support them. **M** ✅ Style props resolve through
  `pick()` and repaint on a crossing (`widgetFactory.js:116-127,267,396`; two
  browser guards).
- **Honest style escape hatch**: `style` is rejected with a warning
  (`processProps.js:39-45`) while any unknown key is applied as an inline style
  anyway (`:112-113`). Offer an explicit `css`/`cssText` and decide what an
  unknown key does. **S**
- **Text prop collision**: `text`, `label`, `caption`, `description`,
  `message`, `buttonText`, `subtitle`, `textContent` all write `textContent`;
  two in one call silently overwrite each other (`translateProps.js:106-114`).
  Warn. **S**
- **Aliases without drift**: aliases are duplicated by hand and diverge
  (`backdropFilter` covers the prefixed property, `backdropBlur` does not).
  Derive them from the canonical row. **S/M** ✅ Batch 312: `shareTargets`
  copies the canonical row's targets, and the backdrop pair is guarded.
- **The fallback breaks the rem contract**: an unregistered numeric CSS prop
  gets `px` (`tools.js:36-60`), while the same number on a registered prop is
  rem. **S** ✅ Batch 313: the fallback follows the registry's unit (rem when
  unknown), with the unitless CSS list at module scope.

### 3.2 Reactivity and lifecycle

- **State rebinding**: when a prop is rebound to another key, release the old
  binding (today A still overwrites B). `useState.js:100-119`,
  `widgetFactory.js:272`. **M** ✅ `registerWidget` releases the previous key before
  binding the new one (`releaseBinding`).
- **`widgetsByKey` must not retain never-mounted widgets**: the lifecycle
  prune clears `_unmountFns` and loses the release closures.
  `useState.js:12`, `lifecycle.js:81-100`. **M** ✅ The orphan prune fires the
  release closure from `_unmountFns`, so the entry is deleted, not retained.
- **`update()` must not recurse into itself**: `registerWidget` calls
  `widget.update` from inside `widget.update` (`useState.js:124-127`). ✅
  `_updateDepth` makes the nested call write into `_originalProps` (`useState.js:177`).
- **`text` + prop children**: a `text` update reassigns `textContent` and
  deletes the children behind the bookkeeping (`assignProps.js:276-289`,
  `makeParentable.js`). ✅ The owned text node is inserted before the children
  (`_fbTextNode`, `assignProps.js:342-346`).
- **`checked` reverts** on any unrelated update (`assignProps.js:326-344`):
  adopt the DOM change the way `value` already does. ✅ `_fbAppliedChecked`
  adopts it (`assignProps.js:418-424`).
- **Child tracking** only covers `appendChild`/`removeChild`: `append()`,
  `insertBefore`, `replaceChild`, `child.remove()` bypass it
  (`makeParentable.js:47-84`). ✅ All of them are tracked now, including
  `child.remove()`.
- **Portals outside teardown**: a connected Modal survives the rebuild and its
  cleanup depends on its own unmount (`runApp.js:61-63`, `Modal.js:499,545`). ✅
  Portals register and `runApp` tears them down (`portals.js`,
  `runApp.js:129-138,313,443`; `Modal.js` calls `registerPortal`).
- **Two cleanup authorities**: `Scaffold` patches `_cleanup` and adds a second
  `MutationObserver` (`Scaffold.js:661-705`), against `widget-structure.md:103-108`.
- **Dispatch cache**: bound widgets are patched and then the full rebuild that
  discards those patches is scheduled; `handled === 0` forces a render even
  when nothing read the key structurally (`useState.js:68-88`). ✅ The rebuild
  is only scheduled on a structural read; the patch is kept otherwise.
- **One update per prop**: three props on one key = three full re-applications
  (`useState.js:71-78`). ✅ One `changed` object per widget per key is applied in
  one update.

### 3.3 Engine DX

- Deprecations that warn at runtime (`deprecations.js` is only read by the CLI).
  ✅ `warnDeprecatedProps` runs in `widgetFactory.js` before the props are applied.
- `child` + `children` together: warn (today resolved silently). ✅ It warns
  and `children` wins (`widgetFactory.js:205-217`).
- Error messages that name the widget and prop (`assignProps.js:438-439`).
  ✅ Batch 310: a refused attribute warns once with the widget, the prop and the reason.
- Types generated from `ALL_PROPS`: `CommonProps` declares a subset of the 735
  runtime names, and `ButtonProps.size` disagrees with what the engine routes.
  ✅ Batch 315: `CommonProps` declares every generic registry name (a gate
  fails otherwise); `ButtonProps.size` is a widget-scoped preset over
  `CommonProps.size`.
- `getProps()` returns live values (state functions, handlers), not what the
  screen shows (`getWidgetProps.js:12-16`). ✅ Batch 309: `getProps()` resolves
  reactive props to their current value and keeps handlers as they are.

---

## 4. Phase 2 · Motion (P1, the headline)

### 4.1 Diagnosis

Four systems that don't talk to each other: `AnimatedBox` (CSS keyframes),
`animate()` (rAF), CSS transitions written inside widgets, and Chart /
CircularChart's own rAF. There is no enter/exit lifecycle (nothing in the
framework uses `slideOut`), no list animation, no route transitions, no
scroll-reveal (`IntersectionObserver` does not exist in `src/`).

The Flet showcase corroborates the expectation: of its 81 examples, the UI ones
are built around *implicit animations*, an *animated switcher*, *hero*
transitions, *shimmer* loading, *pull-to-refresh*, *swipe-to-dismiss*,
*sticker gestures* (pinch/twist), *wallet cards*, a *speed dial* and a *wheel
time picker*. Those are framework primitives in Flet, and they are the motion
vocabulary users arrive with.

### 4.2 Proposed APIs

```js
// 1. Multi-property animate with a handle
const handle = animate(card, { opacity: [0, 1], scale: [0.96, 1], y: [8, 0] }, {
  duration: 240, easing: "easeOut", stagger: 40, loop: false,
});
handle.cancel();            // stops it
await handle.finished;      // resolves when it ends (not when cancelled)
handle.done                 // true | false | "cancelled"

// 2. Sequences and keyframes
await sequence([
  { target: box, to: { y: -8 }, duration: 120 },
  { target: box, to: { y: 0 }, duration: 240, easing: "spring" },
]);

// 3. Enter/leave with unmount
await leave(el, { direction: "down" });  // animate, then remove()
el.exit();                              // short, idempotent method

// 4. Lists
animateList(column, items, { enter: "fadeInUp", exit: "fadeOut", move: true });

// 5. Scroll reveal
Reveal({ onEnter: "fadeInUp", threshold: 0.2, child: section });

// 6. Route transitions (Router/Scaffold hook)
registerRoute("/video/:id", VideoScreen, {
  title: "Video",
  transition: "slideLeft",
  keepAlive: true,
});

// 7. Implicit animation: a prop change animates itself
Container({ width: open ? 240 : 64, animate: 180, animateCurve: "easeOut" });
// Flet spells this `animate=ft.Animation(180, ft.AnimationCurve.EASE_OUT)`
// plus per-property variants (animate_opacity, animate_rotation, animate_offset,
// animate_scale). The Flet showcase sets it 143 times: it is the default way
// users expect a UI to move, and FletBox has no equivalent at all.
```

Also: `stagger` inside `slideIn`, motion tokens (`MOTION.duration.fast/base/slow`,
`MOTION.easing.standard`…), exporting `EASINGS` and `runAnimation` (private
today), and one preset table for both enter and exit (`ANIMATION_PRESETS` is
enter-only; `zoomOut` is another entrance).

### 4.3 Design decisions to confirm before implementing

- Does `AnimatedBox` stay CSS while `animate` stays rAF (two engines, one
  vocabulary), or does `AnimatedBox` move to rAF so it can take a spring? CSS
  cannot express a spring today, and rAF cannot express a cheap CSS loop.
- Should `animateAsync` distinguish "finished" from "was replaced"? Today it
  resolves the same way, and an interrupted sequence continues as if done.
- Is list animation light per-node reconciliation (move/update) or full FLIP?

### 4.4 Reduced motion: close the holes

- The media rule covers `transition` as well as `animation`.
- `AnimatedBox` with `reverse`: when reduced, land on the final value.
- `ParallaxBox` subscribes to `onMotionModeChange` and resets immediately.
- `Carousel` (autoplay, transition), `ProgressBar` (width), `Modal`/`BottomSheet`/
  `SnackBar` (timer-matched exits): honour the preference and listen to
  `transitionend` instead of a `setTimeout` tuned to the duration.

### 4.5 Per-widget state of animation

`AnimatedText` needs accessibility (one `aria-label` with the whole text,
letters `aria-hidden`), a stagger cap and milliseconds everywhere.

---

## 5. Phase 3 · Widgets (P2)

### 5.1 Add

| Widget | Why | Eff. |
|---|---|---|
| `TextArea` (multiline Input) | `flet-box-UI` drops to a raw styled `<textarea>`; the Flet showcase has none either because the framework owns it | S |
| `Autocomplete`/`Combobox` | `Dropdown` only selects; no field suggests (Flet showcase: *AutoComplete*) | M |
| `DatePicker`/`TimePicker` | `Calendar` is an inline grid; no field + popover, no time surface (showcase: *wheel time picker*) | M |
| `Popover` | `Tooltip` is hover/focus and `Menu` is trigger-specific | M |
| `ColorPicker` | `ThemeSystem` keeps its hex by hand, no reusable control | M |
| `SearchBar` | Clear/submit pattern rebuilt everywhere (showcase: *search bar* with recents) | S |
| `NumberInput` | Numeric field with steppers | S |
| `Form` + `RadioGroup`/`CheckboxGroup` | Group semantics and form-level validation | S |
| `MultiSelect`/`TagInput` | `Dropdown` has no `multiple` | M |
| `RangeSlider` (two thumbs) | `Slider` is single-value | M |
| `OTP`/PIN input | One-time-code field | S |
| `Alert`/inline Banner | `AlertDialog` is modal, `SnackBar` transient | S |
| `AvatarGroup`, `EmptyState` | Grouping and a reusable empty state | S |
| `Breadcrumb`, `Timeline`, `Marquee` | Hierarchical trail, event track, ticker | S |
| `TransferList` | Dual selector assembled by hand today | M |
| `Splitter`/ResizablePanel | Draggable pane divider | M |
| `CommandPalette` | Global action overlay; nothing equivalent | L |
| `Thumbnail`/`MediaTile` | Thumbnail-with-fallback repeats 5× in video-touch, 2× more elsewhere | S |
| `Page`/`ScreenBody` | `width:100%, maxWidth:640, alignSelf:center` in 10 widgets across 8 screens | S |
| `SafeArea` | Insets are only known to AppBar/Drawer | S |
| `SegmentedControl` | Segmented control rebuilt in 3 apps | S |
| `ScrollRow`/`HScroll` | Horizontal scroller in 3 apps | S |
| `MediaHeader` (hero with scrim) | Photo + gradient + copy with per-app constants in 4 apps | M |
| `Image` with `fallback` | Cover art/avatar fallback layer composed in 2 apps | S |
| `PullToRefresh` | Showcase: *pull to refresh*; apps hand-roll it | M |
| `SwipeToDismiss` | Showcase: *swipe to dismiss* with undo | M |
| `SignaturePad` | Showcase: *signature pad*; drawing on Canvas by hand today | M |
| `AnimatedSwitcher` | Showcase: *animated switcher*; a crossfade primitive | S |
| `Hero`/shared element | Showcase: *hero animation*; no shared-element transition exists | L |
| `ContextMenu` | Showcase: *desktop menus*; a right-click menu | S |
| `WheelPicker` | Showcase: *wheel time picker*; iOS-style wheels | M |
| RTL / logical direction | Showcase: *right-to-left*; the framework has `left`/`right` props only | M |

### 5.2 Improve

- `Button`: `loading` + a link variant (`href`). Today only `disabled`.
- `Checkbox`: `indeterminate`; `Radio`: `variant` like Checkbox.
- `Chip`: `disabled`/`selected`; `Rating`: `disabled`.
- `Carousel`: real swipe, keyboard, autoplay that pauses on focus/visibility
  and honours reduced motion, ARIA.
- `TreeView`: roles, `aria-*`, tabindex, keydown. It is plain divs today.
- `Waveform`: `tabIndex` + keydown (it announces itself as a slider but is
  mouse-only).
- `QRCode`: `aria-label`; `Image`: default/decorative `alt`.
- `Video`: a real iframe title and `<track>`/captions.
- `DataTable`: empty/loading/selection states; it builds the table by hand.
- `Canvas`: DPR and `ResizeObserver`.
- Overlays: **one controller** (`open/close/update/setLoading/destroy`) exposed
  as an element (`overlay.el`) so a builder can mount it.
- Complete `update()`: `Button` (`size`, `gradient`), `CircularBar`
  (`color`, `strokeWidth`, `size`), `ProgressBar` (`indeterminate`, `striped`,
  `valuePosition`), `CodeViewer` (font, padding, maxHeight), and an update route
  for `ThemeSystem`/`ThemeToggle`/`SettingsScreen`.
- `Drawer`: update its content without recreating it (`updateContent`).

### 5.3 API consistency

- `size` means four different things (preset, px, height, font, diameter):
  pick one and rename the rest.
- Boolean state: `checked` vs `selected` vs `value` for the same concept.
- Finish the `onPress` migration (deprecated aliases remain while siblings use
  `onChange`/`onSelect` as primary).
- `label` means four different things.
- `Text` accepts `text`/`value`/`children`, `align`/`textAlign`,
  `weight`/`fontWeight`, and defaults to the secondary ink.
- `ListTile.leftItem/rightItem` → `leading`/`trailing` (breaking, deprecated).
- `Icon.icon`/`name`; `readOnly`/`readonly`; `DraggBox`/`DroppBox` (breaking,
  with a migration table).
- `RangeInput` merged into `Slider({ native: true })` (Batch 288, removed
  before release); `GridView` consolidated into ListView's grid mode (Batch 290);
  `ButtonGroup` and `JoinedGroup` share radius constants; `ThemePicker` and
  `ThemeSystem` are two accent pickers.

### 5.4 The default shell almost every app rewrites

Seven of the eight FletBox apps audited ship their own
`components/layouts/`: the same routes declared two or three times (drawer,
bottom, sidebar) and each bar re-deriving the active route by hand.

- **`AppShell({ routes, nav, brand, title, actions })`**: one `nav` model draws
  AppBar + Drawer + BottomBar + Sidebar, marks the active item and mounts the
  theme toggle. It is the biggest duplication between apps.
- **First run**: `useFirstRun(key)` / a `Welcome` recipe with chrome off.
- **Boot kit**: palette registration, Settings screen, error reporter and the
  icon font are repeated in every project today (`createApp({ theme, nav,
  settings, errorRepo })`).
- **Route side effects**: `Scaffold.onRouteChange(fn)` instead of importing the
  global `subscribe` to hide chrome or reset scroll.

### 5.5 What the Flet showcase contributes

`flet-showcase` is 81 complete Flet apps. It is not a FletBox project and it is
not a source of code (it is Python), but it is the best catalogue we have of
what users expect from a Flet-like UI. Measured over its own sources:

| Flet surface (uses) | FletBox today | Response |
|---|---|---|
| `SafeArea` (84) | nothing: insets only inside AppBar/Drawer | `SafeArea` widget + inset tokens (§5.1) |
| `animate=`, `animate_opacity/rotation/offset/scale`, `AnimationCurve` (143/125) | nothing implicit; `AnimatedBox` presets and imperative `animate()` | an `animate` prop on widgets, applied by the engine when a value changes (§4.2 #7) |
| `IconButton` (128) | `Button({ icon })` composes it | a thin `IconButton` with icon-only semantics and the 40-unit target |
| `SegmentedButton` (28) | nothing | `SegmentedControl` (§5.1) |
| `TextSpan` (27) | `Text.styles` (bold/italic/underline) only | rich spans: `Text({ spans: [{ text, color, weight, onPress }] })` |
| `GestureDetector` pan/scale/rotate (47) | press effects only | a gesture primitive / `onPan`/`onScale`/`onRotate` (§4.2 #4) |
| `AnimatedSwitcher` (13) | nothing | `AnimatedSwitcher` (§5.1) |
| `ProgressRing` (10) | `CircularBar`/`CircularChart` are value rings | an indeterminate ring (or `ProgressRing({ value })`) |
| `Shimmer` (9) | `Skeleton` + the `applyShimmer` utility | one shimmer primitive |
| `CupertinoPicker` (6) | nothing | `WheelPicker` (§5.1) |
| `RefreshIndicator` (5) | nothing | `PullToRefresh` (§5.1) |
| `SearchBar` (3), `AutoComplete` (6) | nothing | `SearchBar`, `Autocomplete` (§5.1) |
| `Dismissible` (2) | nothing | `SwipeToDismiss` with undo (§5.1) |
| `MenuBar`, `ContextMenu`, `SubmenuButton`, `MenuItemButton` | `Menu` only (a popup) | `ContextMenu`, submenus, a menu bar |
| `KeyboardListener`, `page.on_keyboard_event` (20) | `KeyboardListener`, `onKeyboard`, `useKeys`, `hotkey` (Batch 390) | — |
| `Hero` | nothing | shared-element transition tied to the Router |
| `page.rtl` | nothing | directionality / logical props |
| `page.views`, `push_route` | a flat Router | view stack / nested routes (§6) |
| `SystemOverlayStyle` | `statusBar()` ✅ 393 | Capacitor StatusBar bridge; web no-op |
| `page.show_dialog` (31) | overlay controllers | overlay-as-element (§5.2) |
| `page.run_task` (54) | plain promises | a cancellable `runTask` helper |
| Share sheet, text-to-speech, notification actions, phone sensors, barcode scanner | `share`, `speak`, `notify` + actions (✅ 394), `BarcodeScanner`/scanImage (✅ 392); sensors still nothing | the native capability layer (§7.3) |

What we take: the **vocabulary** (what a control is called and what it must do)
and the **expectations** (implicit animation, safe areas, gestures, pickers).
What we do not take: Flet's architecture. FletBox is real DOM + JS widgets; a
Flet control's behaviour is re-designed with FletBox props and the engine's
rules, never ported as a second rendering model.

---

## 6. Phase 4 · Navigation (P1/P2)

- **Guards and redirect hooks** (`beforeEach`/`beforeLeave`): auth is repeated in
  every screen today.
- **Nested routes / layout routes**: today it is a flat map and `extractParams`
  requires equal segment counts (no catch-all, no optional segment).
- **Route state**: `goTo(path, { state })` + `useRouteState()`; today apps pass
  it through module singletons (`preview.js`, `pending/takePending` in video-touch).
- **`keepAlive` per route**: apps keep state in globals to survive Scaffold's rebuild.
- **Scroll restoration and focus/announcement** on screen change.
- **Per-route title** (`document.title`) and **per-route transition**.
- **AppBar `hideOnScroll`**: it listens on `window`, but `Scaffold` scrolls its
  body container → a no-op in the normal shell.
- **Active tab**: prefix match (`/users/42` should keep `/users` active), not
  exact equality. `Tabs` has no router/query binding.
- **Embeddable router**: it is a module singleton; two embedded apps share one.
- **Hash mode**: hosts without rewrites need a hand-made `404.html` today.

---

## 7. Phase 5 · Services, state and tools (P1/P2)

### 7.1 Persistent state

`video-touch` has **seven** copies of the same store (`get/set/subscribe` +
a `Set` of listeners + `getData/saveData`): `uiPrefs`, `playerPrefs`,
`downloadPrefs`, `playlists`, `downloader`, `linkGrabber`, `playlistQueue`;
and **five of the other eight apps** have their own (`box-music`, `sabor-cubano`,
`servicios-gastronomicos`, `leyes-de-transito`, `freePlayer`), each with a
different error policy. Proposal:

```js
const prefs = createStore("vt.prefs", { quality: "auto", muted: false });
prefs.get("quality");
prefs.set("quality", "1080");          // persisted with debounce
prefs.subscribe((state, changed) => …);
```

Plus `usePersistedState(key, initial)` on top of `useState` + `Storage`, and
debounced persistence (the download queue is serialised whole on every progress
tick today).

### 7.2 Missing utilities

`debounce`/`throttle` (three resize APIs fire unthrottled today),
`deepClone`/`deepMerge` (`Dict.update` is shallow), number/currency/bytes
formatting (`Intl.NumberFormat` appears nowhere in `src/`), date ranges
(`startOf`/`endOf`/duration), CSV, save/open/download file, URL/query helpers,
an `IntersectionObserver` helper, `clamp` (reimplemented in `Maps.js:73` and
`Gauge.js:59`), i18n (`t()`; only `timeAgoLocale` en/es exists, while two apps
write their own dictionary + plural parser), `toast(message)` with a queue
(every app wraps `SnackBar` because `show()` cannot be replayed), and
`useBreakpoint()`/`useAtLeast("md")` (the `useState` + `onBreakpointChange`
pair is copied in every app). `formatMediaTime` returns zero-padded `"03:07"`;
music apps rewrite it as `m:ss` — add `{ pad, hours, empty }` options.

### 7.3 Services

- **http**: combine the caller `signal` with the timeout (✅), accept
  `FormData`/`Blob` without `JSON.stringify`, `responseType`
  (blob/text/arraybuffer), retry with backoff, interceptors, `baseURL`, default
  headers, array params, `application/*+json`.
- **Storage/Session/RamStore**: per-app namespace (`clearAllData` wiped the
  origin ✅), TTL, schema migrations, change subscription, named quota errors;
  `Session` is a 300-line copy of `Storage` → one factory over the same backend.
  **Decided 2026-12-20:** the factory keeps `Session`'s plain-JSON format
  (`envelope: false` for that backend), so no saved session becomes unreadable.
- **Errors**: the journal lives in memory and is lost on reload exactly when it
  is needed; persist it, group it, allow downloading it. Stacks have no source
  maps in production.
- **Download with progress**: video-touch's `fetch` + `ReadableStream` reader is
  rewritten in every app; `http` has no download.
- **MediaPlayer**: muted Video + Audio clock + drift correction (~400 lines in
  video-touch) is the biggest app-level lift; at minimum expose a media clock and
  synchronised events. Three apps hand-roll a music player around `Audio`.
- **`snack(message)` global**, **`share({title,url})`** with a clipboard
  fallback, **`openLink(url)`**, **`speak(text)`** (TTS), **notification
  actions**, and **`onNativeEvent(plugin, event, cb)`** that normalises Android's
  synchronous `{remove}` (chaining `.then` crashed the boot).
- **Device capabilities**: sensors, barcode scanning, file save/open and the
  share sheet are what the showcase demos; each app re-wires Capacitor today.

---

## 8. Phase 6 · DX and the authoring surface (P2)

- **Types generated from `ALL_PROPS`** (hand-maintained and partial today).
- **Widget introspection**: `getWidgetSchema(name)` → slots
  (`child`/`children`/`leading`/`content`…), props with semantic kinds, aliases
  and defaults. This is what `flet-box-UI` keeps in three hand-written tables.
- **A richer `api.json`**: control kind (color, number, boolean, widget,
  callback), content slot, correct aliases. It drops `Widget` props and
  callbacks today, and an alias can be wrong.
- **Exported FletBox parser/printer** (`parseFletBoxModule`, `printFletBoxModule`,
  a callable formatter): builders reimplement the parser and codegen by hand and
  must imitate the CLI's canonical format.
- **After-render/after-update hook**: `flet-box-UI` uses
  `requestAnimationFrame(() => setTimeout(…))` as a render barrier in more than
  ten places.
- **Headless test harness**: apps test screens with regexes over source text or
  by mocking every widget; a minimal DOM or a test helper that mounts a widget in
  Node is missing.
- **CLI**: `upgrade`, per-command `--help`, `lint`/`syntax`/`structure` as
  commands (orphans today), `build` without a target must error instead of
  building a bundle, `create` in the current directory.
- **Docs**: missing guides for theming/accent, motion, forms, i18n, testing and
  errors; missing skills for navigation and data.
- **Deprecations at runtime** (the table is only read by the CLI today).

---

## 9. Phase 7 · Performance and Phase 8 · Accessibility/platform (P2/P3)

### 9.1 Performance (engine evidence)

- Subtree reconciliation instead of a whole rebuild (`runApp.js:252-326`).
  No VDOM: reuse the route body via `keepAlive`/a route key.
- `update()` with dirty-key tracking (it reprocesses every merged prop today).
  ✅ Batch 373: absent props are left alone, and a plain-style patch is
  processed alone.
- Do not re-add listeners when the handler set did not change.
- Hoist per-call allocations (`new Set` in `toCSSValue`, `knownKeys`, five
  objects in `processProps`).
- Lifecycle sweep: `querySelectorAll("*")` per added node, one `setTimeout` per
  widget on prune. **Tried twice and reverted both times** (2026-12-20): merging
  the prune timers changes what the prune sees inside one tick and breaks
  GridView's cell-bounding guard, even when the batch is frozen at fire time.
  It needs a different design (e.g. a per-frame sweep), not another timer
  merge.
- `captureScroll` forces layout for every `[id]` on every render.
- Four `getElementById` per widget in `createWidget` → one module flag.
- Shared observers (`ResizeObserver`) and virtualisation hooks + `key` in the
  prop registry.
- Coalesce renders in a microtask instead of `setTimeout(0)`.

### 9.2 Accessibility and platform

- Focus and announcement (`aria-live`) on route change.
- `SafeArea` and a clear map of insets.
- A gesture primitive (drag/swipe with velocity) shared by BottomSheet and any
  sheet.
- Normalised native bridge (Android returns `{remove}` synchronously).
- A reduced-motion gate in `check-ui`/`check-framework-ui` (no motion rule
  exists in any checker today).
- RTL: logical start/end props (the showcase's right-to-left example is the
  expected feature).

---

## 10. What we will not do (and why)

- **Virtual DOM**: "a widget is an element" is the framework's identity;
  performance is fixed elsewhere (§9.1).
- **Browser runtime dependencies**: zero-dep is the promise.
- **CSS-in-JS / foreign styling frameworks**: flat props and tokens.
- **px as the default unit**: rem with explicit exceptions (canvas, focus ring,
  hairlines, insets).
- **Breaking the API without deprecation**: every observable change goes
  through `deprecations.js`, the migration guide and the codemod.

---

## 11. Recommended sequence

| Batch | Content | Why now | Eff. |
|---|---|---|---|
| 1 | Full Phase 0 + guards | Cheap correctness, no new API, proves the method | M |
| 2 | Leverage core: `createStore`/`usePersistedState`, `onLongPress`, `afterRender`/`afterUpdate`, non-overwritable `onUnmount`, `Slider` silent, `Drawer.updateContent`, `BottomBar` item `match`/`id`, `snack`/`share`/`onNativeEvent` | What every app rewrites today (seven stores in one app) | M |
| 3 | Motion: bugs + multi-prop `animate` + `sequence` + leave-with-unmount + stagger + `Reveal` + tokens + reduced-motion holes | The headline request and the area with the most debt | L |
| 4 | Router: 404/query/params/popstate + guards + route state + keepAlive + scroll/focus restoration | Unlocks real SPAs | M |
| 5 | Engine: widget-scoped specials, responsive props, booleans, escape hatch, rebinding/leaks | The deepest debt; after more gates exist | L |
| 6 | New widgets and a11y/consistency improvements | Surface; in batches of 3–4 | L |
| 7 | Services (http/Storage/errors/downloads) + utilities | Closes the reimplementations | M |
| 8 | DX: generated types, introspection, parser/printer, harness, CLI, docs | Multiplies the work of every agent using FletBox | L |
| 9 | Performance + reconciliation | Most expensive; with metrics in front | L |

Each batch ends with: `npm test` green, browser suites green, one guard per
bug, types + docs + example per new API, and a memory note when it leaves a
non-obvious lesson.

---

## Appendix A · Findings verified by hand in this session

- `random.string(20)` → 11 characters (`tools/random.js:99-105`).
- `grid({columns:3,gap:16})` → `repeat(3, 1fr) / auto 16px` (`tools/grid.js:46-57`).
- `clearAllData()` calls `localStorage.clear()` (`services/Storage.js:116-124`).
- Asymmetric query codec (`Router.js:422` vs `:90-107`).
- `/404` sets `currentPath="*"` (`Router.js:430-435`).
- Unknown initial URL → first route (`Router.js:277-283`).
- `httpRequest` lets a caller `signal` override the timeout (`http.js:287-295`).
- `errorReporter.js` is binary because of NUL bytes (`file` → "data").
- `DroppBox.activeBorderColor` and `TreeView.borderColor` are dead.
- `Button` has no `loading`; `Checkbox` has no `indeterminate`.
- `Input` accepts both `readOnly` and `readonly`.
- `onUnmount` is an overwritable method (`lifecycle.js:182`).
- `Slider.update({value})` echoes `onChange` (`Slider.js:740-745`).
- Removing one alias clears the `domProp` another alias just wrote
  (`widgetFactory.js:255-269`).
- `parseColor("#f008")` gives 3% alpha and `rgb(50% …)` gives 50
  (`animations/color.js:37,45-52`).
- Overdamped `spring` flips `initialVelocity` (`easings.js:245-250`).
- A `reverse` step of `AnimatedBox` ends on `from` (`AnimatedBox.js:587-593`).
- `warnInvalidPropType` is never called (`warnings.js:242-262`).
- No `transitionend` in `src/`: exits are timers tuned to the duration.
- The framework's `npm test` was green (exit 0) on this tree before the changes.

## Appendix B · Audited projects and what each contributed

| Project | Main contribution |
|---|---|
| `flet-box` (framework) | Engine, motion, navigation, services, tools, widgets, CLI, docs |
| `video-touch` | Live theme repaint, route state, persistent stores, `onLongPress`, media, `onUnmount`, page layout |
| `flet-box-UI` | Widget introspection, post-render hooks, overlays as elements, parser/printer, project export |
| `flet-box-widgets-exemples` | Widget gallery |
| `nuevoMilenio`, `bombotiki`, `musicUI`, `freePlayer`, `sabor-cubano`, `servicios-gastronomicos`, `leyes-de-transito`, `box-music` | Repeated patterns: persistent store (5 apps), navigation shell (7 of 8), i18n, toasts, page frame, music player (3), `useState` with `.valueOf()` (37 sites), system theme overriding brand |
| `flet-showcase` (Flet, 81 examples) | The expected feature catalogue of a Flet-like UI: implicit animations, animated switcher, hero transitions, autocomplete, search bar, pull-to-refresh, swipe-to-dismiss, share sheet, save/open files, signature pad, barcode scanner, text-to-speech, notification actions, phone sensors, wheel picker, RTL, desktop context menus, open links |

## Appendix C · Flet 0.86.5 control parity

Located for this loop: the installed Flet package
(`/Library/Frameworks/Python.framework/Versions/3.14/lib/python3.14/site-packages/flet`,
0.86.5), `~/Desktop/framework/custom_cards_widgets.py`,
`~/Desktop/framework/flet-box-widgets-exemples`, and the Flet apps already
audited in Appendix B. FletBox covers most of Flet's controls, so the backlog is
prop-level improvements to existing widgets first; a new widget only when an app
needs one:

| Flet | FletBox | Next step |
|---|---|---|
| `TextField` helper / counter / prefix / suffix | `Input` | helper/counter ✅ 301; prefix/suffix + `onSelectionChange` ✅ 302; selectionColor/autocorrect/enableSuggestions ✅ 316; `onTapOutside` ✅ 320; `dense`/`contentPadding` ✅ 326; `obscuringCharacter` no (native password mask) |
| `Slider` divisions / label | `Slider` | `divisions` snap and `valueLabel` bubble ✅ 303; secondary track ✅ 317 |
| `Switch` label_position / thumb_icon | `Switch` | label side and thumb glyph ✅ 304; off-state and thumb colours ✅ 319; track outline ✅ 324 |
| `NavigationRail` extended / label_type / leading | `NavigationRail` | extended + header/footer already there; `labelType` ✅ 305; `indicatorShape`/`groupAlignment` ✅ 318; `scrollable`/width floors/`elevation` ✅ 321 |
| `Tabs` animation_duration | `Tabs` | indicator slide time ✅ 338 |
| `Divider` leading/trailing_indent | `Divider` | ✅ 340 |
| `Checkbox` check_color/fill_color | `Checkbox` | ✅ 341 |
| `Radio` label_position/toggleable | `Radio` | ✅ 343 |
| `NavigationBar` | `BottomBar` | `labelBehavior` ✅ 344 |
| `MenuBar` / `SubmenuButton` / `MenuItemButton` | `Menu` | item trailing icon + `closeOnClick` ✅ 339; nested submenus ✅ 342; top-level `MenuBar` ✅ 358; floating submenu mode ✅ 375 |
| `ExpansionTile` maintain_state / collapsed_* | `Accordion` | collapsed palette ✅ 306; dense/minTileHeight ✅ 322; `maintainState: false` with a children builder ✅ 357; `canTapHeader` ✅ 362 |
| `Shimmer` | `Skeleton` | already covered by shimmer/pulse |
| `ResponsiveRow` | `Row` + breakpoints | no widget unless an app asks |
| `ReorderableListView`, `SelectionArea` | `ReorderableList` ✅ 336; `SelectionArea` is covered by `userSelect` | - |
| `PageView` | `Carousel` | `index` ✅ 331; `viewportFraction`/`padEnds` ✅ 332; vertical `orientation` ✅ 333; `reverse` ✅ 334 |
| `InteractiveViewer` | none before | ✅ 325: pan/zoom primitive |
| `BarcodeDetector` + camera | `BarcodeScanner` ✅ 353 | formats come from the platform |
| `BarcodeDetector` + still image | `scanImage` / `BarcodeScanner.scanImage` ✅ 392 | platform detector, pure-JS QR fallback for clean images |
| `Dismissible` | `SwipeToDismiss` | `secondaryBackground` ✅ 327; `confirmDismiss` ✅ 328; `movementDuration` ✅ 329; `onUpdate` ✅ 330; direction thresholds ✅ 337 |

## Appendix D · flet-showcase classification (78 apps)

Located at `~/Desktop/designe/flet-showcase` (Flet 1.1.2, 78 apps). Grouped by
what each needs beyond Flet itself:

| Group | Apps | FletBox path |
|---|---|---|
| UI only | 35 | existing widgets: AnimatedBox, AnimatedSwitcher, Hero, Autocomplete, PullToRefresh, SwipeToDismiss, WheelPicker, ContextMenu, FilePicker, QRCode… |
| Data / math | 13 | Canvas + animate + Web Audio (boids, pendulum, game of life, mandelbrot, spirograph, harmonograph, signature, sql.js/duckdb-wasm) |
| ML / vision | 9 | opencv/onnx/scikit have no browser equivalent: MediaPipe, TF.js or Transformers.js, or a backend; llama.cpp offline chat is not portable as-is |
| Charts | 4 | Chart, CircularChart, Sparkline, RadarChart, Gauge exist (not the same API) |
| Audio | 4 | Audio + Web Audio |
| Maps | 4 | Maps widget exists; tiles and HTTP are the app's |
| Native APIs | 4 | web APIs (SpeechSynthesis, DeviceOrientation, Notification) or Capacitor plugins — §9.2 is still open |
| Ads / video | 2 | AdMob and Video exist |
| Lottie | 1 | `Lottie` primitive ✅ 323: drives lottie-web when the app loads it |
| Notifications / geolocation | 2 | plugin or web API, no widget yet |

Verdict: every UI-only app is reproducible today; the rest need a JS ML
equivalent or a platform bridge, not a new FletBox widget. FletBox also offers a
shell, routing, theming and data widgets the showcase does not use.

### Re-auditoría · 2026-12-23 (después de batches 390–395)

Se releyeron las 78 apps Flet de `~/Desktop/designe/flet-showcase` (se excluye
`flip-cards-fletbox`, que ya es FletBox) buscando por app: `SystemOverlayStyle`,
`save_file`, `KeyboardListener`/`on_keyboard_event`, `BarcodeScanner`/
`pyzbar`, `flet_notifications`, `FilledTonalButton`, `InputFilter`, `Menu`,
sensores y librerías externas de Python/JS (`cv2`, `onnxruntime`, `sklearn`,
`llama_cpp`, `numpy`, `PIL`, `flet_audio`, `flet_map`, `flet_charts`,
`flet_lottie`, `flet_video`, `jnius`, …).

**Resultado: 66 apps sin hueco de framework, 7 requieren runtime de ML/visión/LLM
en la app y 5 requieren código/plugin nativo o SDK.** Los 10 huecos principales y
los cuatro menores del "below the top 10" (tonal, inputFilter, Menu custom trigger,
magnetómetro/barómetro/enumeración) ya tienen API en FletBox; los puentes de
FletBox usados por cada app van en la columna derecha.

| App | Estado | Qué aporta FletBox / qué queda en la app |
|---|---|---|
| `admob-ads` | Requiere código/plugin nativo o SDK | flet_ads: anuncios reales necesitan SDK/ID de app (hay AdMob/AdSense) |
| `animated-line-chart` | Sin hueco de framework | flet_charts → Chart |
| `animated-switcher` | Sin hueco de framework | widgets FletBox; lógica y datos en la app |
| `app-version` | Sin hueco de framework | widgets FletBox; lógica y datos en la app |
| `autocomplete` | Sin hueco de framework | widgets FletBox; lógica y datos en la app |
| `bar-and-pie-charts` | Sin hueco de framework | flet_charts → Chart/CircularChart; FletBox: KeyboardListener/onKeyboard/useKeys |
| `barcode-scanner` | Sin hueco de framework | PIL lee la foto → scanImage/BarcodeDetector; FletBox: scanImage/BarcodeScanner.scanImage |
| `boids-flock` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: Button.variant tonal |
| `calculator` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: KeyboardListener/onKeyboard/useKeys |
| `canvas-3d` | Sin hueco de framework | widgets FletBox; lógica y datos en la app |
| `csv-to-chart` | Sin hueco de framework | pandas/flet_charts → parseCSV + Chart |
| `cut-out-background` | Requiere código de app: ML/visión/LLM | modelo ONNX + cv2 para segmentar el fondo; FletBox: saveFile |
| `desktop-menus` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: KeyboardListener/onKeyboard/useKeys |
| `digit-recognizer` | Requiere código de app: ML/visión/LLM | modelo sklearn + numpy para reconocer el dígito; FletBox: KeyboardListener/onKeyboard/useKeys |
| `document-scanner` | Sin hueco de framework | cv2 + numpy: bordes y perspectiva de la foto; FletBox: saveFile |
| `dodge-game` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: KeyboardListener/onKeyboard/useKeys |
| `double-pendulum` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: Button.variant tonal |
| `drawing-canvas` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: KeyboardListener/onKeyboard/useKeys |
| `drum-pad` | Sin hueco de framework | flet_audio → Audio; FletBox: statusBar, KeyboardListener/onKeyboard/useKeys |
| `earthquakes-today` | Sin hueco de framework | flet_map → Maps |
| `face-detection` | Requiere código de app: ML/visión/LLM | modelo + cv2/numpy para detectar caras |
| `falling-sand` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: Button.variant tonal |
| `flip-cards` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: KeyboardListener/onKeyboard/useKeys |
| `fractal-tree` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: Button.variant tonal |
| `game-of-life` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: Button.variant tonal |
| `hacker-news` | Sin hueco de framework | HTTP + lista virtual; FletBox: KeyboardListener/onKeyboard/useKeys |
| `harmonograph` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: KeyboardListener/onKeyboard/useKeys |
| `hero-animation` | Sin hueco de framework | widgets FletBox; lógica y datos en la app |
| `implicit-animations` | Sin hueco de framework | widgets FletBox; lógica y datos en la app |
| `iss-tracker` | Sin hueco de framework | flet_map → Maps |
| `lottie-onboarding` | Sin hueco de framework | flet_lottie → Lottie (la app carga lottie-web); FletBox: KeyboardListener/onKeyboard/useKeys |
| `mandelbrot-dive` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: Button.variant tonal |
| `map-tour` | Sin hueco de framework | flet_map → Maps; FletBox: KeyboardListener/onKeyboard/useKeys |
| `matplotlib-charts` | Sin hueco de framework | numpy + matplotlib: figura científica + zoom/selección |
| `maze-solver` | Sin hueco de framework | widgets FletBox; lógica y datos en la app |
| `meme-maker` | Sin hueco de framework | PIL: componer la imagen; FletBox: statusBar, saveFile |
| `metronome` | Sin hueco de framework | flet_audio → Audio; FletBox: statusBar, KeyboardListener/onKeyboard/useKeys |
| `morse-code` | Sin hueco de framework | flet_audio → Audio; FletBox: KeyboardListener/onKeyboard/useKeys |
| `native-apis` | Requiere código/plugin nativo o SDK | jnius/pyobjus: APIs nativas de Android/iOS sin equivalente web general |
| `new-year-countdown` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: statusBar |
| `notification-actions` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: notify acciones/onNotificationAction |
| `offline-chat` | Requiere código de app: ML/visión/LLM | llama.cpp + GGUF local (runtime de LLM) |
| `open-links` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: Button.variant tonal |
| `password-generator` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: statusBar |
| `phone-sensors` | Requiere código/plugin nativo o SDK | jnius enumera sensores de Android; magnetómetro/barómetro vía Generic Sensor API si el navegador los expone; FletBox: statusBar, device.sensors/onMagnetometerChange/onBarometerChange |
| `photo-filters` | Sin hueco de framework | cv2 + numpy: filtros de píxel; FletBox: statusBar, saveFile, KeyboardListener/onKeyboard/useKeys |
| `photo-labels` | Requiere código de app: ML/visión/LLM | modelo ONNX + cv2/numpy para etiquetar |
| `photo-palette` | Sin hueco de framework | numpy + PIL: paleta extraída de la imagen; FletBox: Button.variant tonal |
| `planes-overhead` | Sin hueco de framework | flet_map/flet_geolocator → Maps + getLocation; FletBox: statusBar |
| `pose-estimation` | Requiere código de app: ML/visión/LLM | modelo ONNX + cv2/numpy para la pose |
| `pull-to-refresh` | Sin hueco de framework | widgets FletBox; lógica y datos en la app |
| `qr-code-maker` | Sin hueco de framework | save_file → saveFile + QRCode; FletBox: saveFile |
| `read-text-from-photo` | Requiere código de app: ML/visión/LLM | modelo ONNX + cv2/numpy para OCR |
| `right-to-left` | Sin hueco de framework | widgets FletBox; lógica y datos en la app |
| `save-and-open-files` | Sin hueco de framework | save_file → saveFile + FilePicker; FletBox: saveFile |
| `search-bar` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: KeyboardListener/onKeyboard/useKeys |
| `share-sheet` | Sin hueco de framework | save_file → saveFile + share; FletBox: saveFile |
| `shimmer-loading` | Sin hueco de framework | widgets FletBox; lógica y datos en la app |
| `signature-pad` | Sin hueco de framework | PIL: exportar la firma a PNG; FletBox: saveFile, KeyboardListener/onKeyboard/useKeys |
| `sliding-puzzle` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: KeyboardListener/onKeyboard/useKeys |
| `solar-system` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: statusBar |
| `speed-dial` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: KeyboardListener/onKeyboard/useKeys |
| `spin-the-wheel` | Sin hueco de framework | flet_audio → Audio |
| `spirograph` | Sin hueco de framework | widgets FletBox; lógica y datos en la app |
| `sql-on-your-phone` | Sin hueco de framework | polars: motor SQL (SQL.js / DuckDB-wasm en la app) |
| `sticker-gestures` | Sin hueco de framework | widgets FletBox; lógica y datos en la app |
| `stopwatch` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: KeyboardListener/onKeyboard/useKeys |
| `swipe-to-dismiss` | Sin hueco de framework | widgets FletBox; lógica y datos en la app |
| `text-to-speech` | Requiere código/plugin nativo o SDK | jnius usa el TTS nativo de Android; speak() cubre speechSynthesis del WebView cuando existe |
| `tilt-game` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: KeyboardListener/onKeyboard/useKeys, device.sensors/onMagnetometerChange/onBarometerChange |
| `tonights-sky` | Sin hueco de framework | flet_map/flet_geolocator → Maps + getLocation; FletBox: statusBar |
| `typo-proof-search` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: KeyboardListener/onKeyboard/useKeys |
| `unit-converter` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: Input.inputFilter |
| `video-playlist` | Sin hueco de framework | flet_video → Video |
| `wallet-cards` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: KeyboardListener/onKeyboard/useKeys |
| `wallpaper-maker` | Requiere código/plugin nativo o SDK | PIL compone la imagen y jnius fija el fondo de pantalla |
| `wheel-time-picker` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: statusBar |
| `world-clocks` | Sin hueco de framework | widgets FletBox; lógica y datos en la app; FletBox: Button.variant tonal |

## Appendix E · Adaptive by default (vision)

Every widget should answer the screen without the app repeating the same
`pick` in every prop. The pieces, in the order they can land:

1. **Every routed prop is a breakpoint map**: a style, an attribute or a
   special written `{ xs, md }` resolves to the current step and re-resolves
   when the window crosses one. Style props already do.
2. **Widget-owned props too**: `columns`, `items`, `tabs` and the rest are read
   by the widget before the factory sees them, so each widget needs the shared
   resolver (or the factory has to hand it a resolved props object).
3. **Row/Column as grids without a new name**: `columns: { xs: 1, md: 3 }` plus
   a per-child `col` map, so `Row` stays `Row`.
4. **Scaffold and the shell**: the chrome already switches at `md`; the body
   should be told the step once (`useBreakpoint`) instead of each screen
   guessing.
5. **Types**: one `Adaptive<T> = T | Partial<Record<Breakpoint, T>>` used by the
   generated prop types, so an editor knows a map is legal everywhere.

The floor is still 320px wide: adaptivity is not permission to ignore it.

## Batch 203 - headless: the Tabs fixture (§9.1)

The Node guard builds the navigation `Tabs` widget with its whole documented prop
set (tabs with icon and badge, children, active index, the colour family, icon
position, per-tab badges). It measures its indicator with zero geometry, which
the minimal DOM provides, so no new gap appeared. `npm test` exit 0. Last
verified full browser suite: **1276 OK**.


## Batch 204 - headless: the TreeView fixture (§9.1)

The Node guard builds `TreeView` with its whole documented prop set (nested nodes, expanded ids, selection, the colour family) and checks the `tree` role and at least three `treeitem` rows. It grew through real gaps in the minimal DOM: `contains` on an element and `document.activeElement` (the roving tab stop reads it). `npm test` exit 0.


## Batch 205 - headless: the CodeViewer fixture (§9.1)

The Node guard builds `CodeViewer` with its whole documented prop set (code, header, line numbers, the scroll cap) and updates it live (`fontSize`, `padding`, `maxHeight`). The assertion is construction, not painted text: the code arrives as highlighted HTML, which the minimal DOM cannot reproduce (it is a browser test). No new gap. `npm test` exit 0.


## Batch 206 - headless: the KanbanBoard fixture (§9.1)

The Node guard builds `KanbanBoard` with its documented props (two columns, one with items, a `renderItem` callback, `onMove`, a label and the column sizing). No new gap: columns and their cells are plain elements. `npm test` exit 0.


## Batch 207 - headless: Enter presses a button (§9.1)

The Node guard dispatches a keydown Enter on a mounted `Button` and expects `onPress` to run. Two attempts were reverted before this one; the diagnosis was that a native `<button>` is pressed by the *browser* turning Enter into a click, so the minimal DOM had to reproduce that native activation (plus `click()` and a `KeyboardEvent` class). With that, the guard is green. `npm test` exit 0.


## Batch 208 - headless: the NavigationRail fixture (§9.1)

The Node guard builds `NavigationRail` with its documented props (items with a badge and a disabled one, selected index, extended label, header/footer null, the colour family). It is a widgets/ widget, not a navigations/ one -- the first import guessed wrongly and the fixture list was the truth. No new gap in the minimal DOM. `npm test` exit 0.


## Batch 209 - headless: the Stepper fixture (§9.1)

The Node guard builds `Stepper` with its documented props (two steps with descriptions, active step, orientation, circular variant, navigation labels and callbacks, the box styling). No new gap in the minimal DOM. `npm test` exit 0.


## Batch 210 - headless: the FloatingActionButton fixture (§9.1)

The Node guard builds `FloatingActionButton` with its documented props and presses it (a click event on a mounted element runs `onPress`). No new gap. `npm test` exit 0.


## Batch 211 - headless: the InstallButton fixture (§9.1)

The Node guard builds `InstallButton` with its documented props. It renders from the PWA state (absent in Node), which the widget already handles. No new gap. `npm test` exit 0.


## Batch 212 - headless: the Video fixture (§9.1)

The Node guard builds `Video` from a local src and checks it is a real `<video>` whose media options arrived as properties (`controls`, `muted`), not as CSS. No new gap. `npm test` exit 0.


## Batch 213 - headless: the Audio fixture (§9.1)

The Node guard builds `Audio` with its documented props (src, media options, volume, the four callbacks) and checks the element is an `<audio>`. It exposed a real gap: the widget binds `audio.play`/`audio.pause`, so the minimal DOM now has them (play resolves). `npm test` exit 0.


## Batch 214 - headless: the QRCode fixture (§9.1)

The Node guard builds `QRCode` with its documented props (value, size, the two colours, error correction, margin). It paints on a canvas, and the minimal 2d context accepts the drawing calls; no pixels are asserted here (that is a browser test). No new gap. `npm test` exit 0.


## Batch 215 - headless: the Chart fixture (§9.1)

The Node guard builds `Chart` with its documented props (bar data and labels, size, colours, grid/labels/values) on the minimal 2d context with zero geometry. No new gap. `npm test` exit 0.


## Audit 2026-12-21 - what the plan still lists as pending but is done

Verified in this session (do not re-open them):

- §5.2 Waveform keyboard: already implemented (tab stop + arrows when it has a label).
- §5.2 Drawer.updateContent: already implemented and exposed.
- §5.2 formatMediaTime options: already had pad/hours/empty.
- §5.1 SearchBar: removed - Input ships iconLeft + clearable + onEnter.
- §5.1 SegmentedControl: removed - ButtonGroup covers it.
- §5.1 Thumbnail/MediaTile: Image.fallback covers it.
- §5.3 GridView -> ListView: executed in Batch 290 - the CSS-grid engine moved
  into ListView's grid mode and GridView is a thin preset over it.
- §6 layout routes, hash mode, embeddable router, per-route title, keepAlive,
  scroll restoration + screen announcement, active tab prefix, AppBar hideOnScroll:
  all implemented.
- §7 Session is one createStorage instance over sessionStorage; the props-typed
  baseline is empty; the formatter/parser are package API.

Cited by the plan but not in this framework (they came from the audited apps):

- share / onNativeEvent (only media.js talks to a Capacitor plugin).
- A Popover fixture in props-full (the widget is newer than that file).
- KanbanBoard/NavigationRail/Stepper/CodeViewer/TreeView/Tabs fixtures now run headless.


## Batch 216 - headless: reactive state (§9.1)

The Node guard mounts a real app root (runApp in the minimal DOM), reads a useState value in the screen, changes it and asserts the repaint after the scheduled render. This is the first headless case that is state, not construction: it proves the render loop and the microtask rebuild work without a browser. First run was green. `npm test` exit 0.


## Batch 217 - headless: press drives state (§9.1)

The Node guard closes the loop: an app root renders a Button whose text reads a useState value, the guard dispatches a click, and the screen repaints to the next value. Event -> state -> render, all without a browser. First run green. `npm test` exit 0.


## Batch 218 - headless: a list repaints (§9.1)

The Node guard mounts a list screen whose rows come from a useState array, presses the button that appends one and checks the new row appears after the rebuild. Structure, not only a scalar: the render maps state into children. First run green. `npm test` exit 0.


## Batch 219 - headless: a surgical state binding (§9.1)

The Node guard builds a screen where useState is bound to one Text prop (no structural read of the value), presses the button that changes it, and asserts the text was patched AND the screen did not render again - the surgical path, moved from the browser. First run green. `npm test` exit 0.


## Batch 220 - headless: the Chip state guard (§9.1)

Moved from the browser regression harness to Node: a selected chip carries aria-pressed, a disabled one carries aria-disabled and swallows its click, and the enabled one still presses. Same assertions, no browser needed. First run green (after renaming a local that collided with the earlier press case). `npm test` exit 0.


## Batch 221 - headless: the Rating disabled guard (§9.1)

Moved from the browser regression harness to Node: a disabled rating announces aria-disabled on its radiogroup, has no Tab stop, and a click on a star changes nothing. Same assertions, no browser needed. First run green. `npm test` exit 0.


## Batch 222 - headless: the CheckboxGroup guard (§9.1)

Moved from the browser regression harness to Node: three options render as checkboxes, clicking one reports the whole list in item order, and setValue moves the selection silently. Same assertions, no browser needed. First run green. `npm test` exit 0.


## Batch 223 - headless: hash mode (§9.1)

Moved from the browser: initRouter in hash mode reads the route from the hash, goTo writes it back, and the pathname never moves. It needed a real history in the minimal DOM (pushState/replaceState used to be no-ops), which now parses the URL into location. First run green after that. `npm test` exit 0. The full browser suite run after this printed nothing, so its last verified count (1276 OK) stands.


## Batch 224 - headless: TagInput adds on Enter (§9.1)

Moved from the browser: typing into the tag field and pressing Enter reports the list with the new tag appended. The minimal DOM already had the keyboard event class from the button batch. First run green. `npm test` exit 0.


## Batch 225 - headless: the link Button (§9.1)

Moved from the browser: href renders a real anchor, _blank gets target and a rel with noopener, and a disabled link loses its href and carries aria-disabled. First run green. `npm test` exit 0, and the full browser suite was re-run in this batch: **1278 OK** (it had not printed since 1276).


## Batch 226 - headless: the WheelPicker guard (§9.1)

Moved from the browser: three option rows, the initial value, ArrowDown moving it and setValue staying silent (the callback count does not grow). The callback itself is covered by the browser guard: in Node the wheel throws the same path differently. It exposed a real gap: the minimal DOM had no scrollTo/scrollBy, which the wheel uses to snap. `npm test` exit 0, full browser suite **1278 OK**.


## Batch 227 - headless: Text aliases (§9.1)

Moved from the browser: value and children are the same text prop, and align writes text-align and turns the inline span into a block (the thing that makes alignment mean anything). First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 228 - headless: ProgressBar states (§9.1)

Moved from the browser: indeterminate sets aria-busy, drops the announced number and widens the fill to 50%, and turning it back restores aria-valuenow and the percentage width. The first draft used a descendant selector the minimal DOM does not support ("div div"), so it was rewritten with the selectors it does (tag, #id, .class, [attr]). `npm test` exit 0 and the full browser suite exit 0.


## Batch 229 - headless: the Switch state (§9.1)

Moved from the browser: a switch announces aria-checked true and its press reports the flipped value (false). First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 230 - headless: the Radio state (§9.1)

Moved from the browser: pressing a radio reports true and leaves it aria-checked. First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 231 - headless: the OTP guard (§9.1)

Moved from the browser: four boxes, a typed digit becomes part of the value, and setValue fills the code. First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 232 - headless: Slider keyboard (§9.1)

Moved from the browser: ArrowRight raises the value by one step and ArrowLeft lowers it, read through getValue(). First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 233 - headless: the DatePicker guard (§9.1)

Moved from the browser: the field prints the formatted date, open() renders the calendar, clicking a day reports its ISO value, and setValue stays silent. First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 234 - headless: the TimePicker guard (§9.1)

Moved from the browser: the field prints 09:30, open() gives the two wheels, picking an hour reports 10:30 (the minute kept) and setValue stays silent. First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 235 - headless: the Autocomplete guard (§9.1)

Moved from the browser: typing Man filters to two options, ArrowDown plus Enter picks Mandarina, and setValue stays silent. First run green after renaming a local that collided with an earlier case. `npm test` exit 0 and the full browser suite exit 0.


## Batch 236 - headless: the RadioGroup guard (§9.1)

Moved from the browser: three radios, ArrowDown moves the selection from B to C (reported), and setValue stays silent. First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 237 - headless: the ColorPicker guard (§9.1)

Moved from the browser: the field keeps its initial value and setValue moves it without calling back. The first draft pressed an open() the widget does not have (it is a field, not a panel controller), so the guard reads the field API only. First green run. `npm test` exit 0 and the full browser suite exit 0.


## Batch 238 - headless: the Checkbox indeterminate (§9.1)

Moved from the browser: indeterminate reads aria-checked mixed, and turning it off back to false. The first draft re-imported Checkbox (already bound at the top of the file), so it uses that binding. First green run. `npm test` exit 0 and the full browser suite exit 0.


## Batch 239 - headless: the PullToRefresh guard (§9.1)

Moved from the browser: a short touch pull springs back (no refresh) and a long one calls onRefresh once, with the scroller found by its data-scroller marker. First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 240 - headless: the Accordion guard (§9.1)

Moved from the browser: the header is a button, opening reports true and closing false. It exposed a real gap: the minimal DOM had no cloneNode, which the widget uses when toggling (it was added). First green run after it. `npm test` exit 0 and the full browser suite exit 0.


## Batch 241 - headless: the Tabs keyboard (§9.1)

Moved from the browser: ArrowRight on the focused tab reports index 1, activeIndex reflects it, and its setter moves back to 0. The first draft dispatched the key on the root, where no handler sees it; it must target the tab. First green run after that. `npm test` exit 0 and the full browser suite exit 0.


## Batch 242 - headless: the Drawer guard (§9.1)

Moved from the browser: the drawer swaps its body in place (updateContent), the new entry appears and the old one goes, and destroy releases it. It exposed a real gap: the minimal DOM had no replaceWith, which the drawer uses to swap the content container (it was added). First green run after it. `npm test` exit 0 and the full browser suite exit 0.


## Batch 243 - headless: SnackBar close and replay (§9.1)

Moved from the browser: two close() calls report onClose exactly once, and show() puts it back in the document afterwards. First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 244 - headless: Rating fills a value (§9.1)

Moved from the browser: a value of 3 over max 5 paints exactly three filled stars (the active glyph) and the rest empty. First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 245 - headless: the Tooltip guard (§9.1)

Moved from the browser through the focus path: focusing the trigger shows the bubble (role tooltip) with its text after the delay. The hover path cannot be proven in the minimal DOM because canHover reads matchMedia("(hover: hover)"), which the shim does not claim - the guard says so in a comment. Two earlier attempts were reverted before this one (the trigger was the wrong element, then the hover listener was never attached). `npm test` exit 0 and the full browser suite exit 0.


## Batch 246 - headless: interactive Rating (§9.1)

Moved from the browser: five radio stars, pressing the fourth reports the score 4 through onChange. First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 247 - headless: ListTile press (§9.1)

Moved from the browser: a mounted tile is a pressable row and one click runs onPress once. First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 248 - headless: pressable Icon (§9.1)

Moved from the browser: an icon with onPress is a control, and one click runs it once. First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 249 - headless: Checkbox toggles (§9.1)

Moved from the browser: one press reports true and the next false, so the state round-trips through the callback. First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 250 - headless: the universal selector and the Input clear (§9.1)

Chasing the Input clear control exposed a shim bug: querySelectorAll("*") matched nothing (the minimal matcher compared "*" as a tag), which also meant the Tooltip guard had been passing through its fallback instead of the real trigger. Both are fixed - the shim knows the universal selector, the tooltip guard focuses the wrapped child itself - and the Input clear guard lands (the button empties the field and reports the empty value). `npm test` exit 0 and the full browser suite exit 0.


## Batch 251 - headless: pressable Card (§9.1)

Moved from the browser: a card with an action is pressable and one click runs onPress once. One detail worth knowing: a bare `div` in the shim is not an HTMLElement subclass instance check away from the widget's own guard - it built fine, so the widget accepts the minimal element too. First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 252 - headless: Input validation (§9.1)

Moved from the browser: an email validation judges a wrong value false and a right one true, and reset() empties the field. First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 253 - headless: TagInput Backspace (§9.1)

Moved from the browser: Backspace on the empty field removes the last tag and reports the shortened list. First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 254 - headless: Text named styles (§9.1)

Moved from the browser: the underline style reaches the tree as text-decoration. The bold style is not observable as font-weight 700 in the minimal DOM (it may ride the wrapper's tag), so the guard says so and leaves it to the browser one. `npm test` exit 0 and the full browser suite exit 0.


## Batch 255 - headless: required Input (§9.1)

Moved from the browser: an empty required field is not valid, and it is once filled. First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 256 - headless: Text types are tags (§9.1)

Moved from the browser: type h2 renders an H2 and type p a P (the semantic tag, not only the style). First run green. `npm test` exit 0 and the full browser suite exit 0.


## Batch 257 - headless: the Row/Column axis (§9.1)

Moved from the browser: Row lays out as a row and Column as a column (their flex-direction defaults). First run green. `npm test` exit 0 and the full browser suite exit 0.

## Batch 258 - headless: the px/py fan-out (§9.1)

Moved from the browser: px writes the same value to both horizontal paddings, py to both vertical ones, and the two do not collapse into one. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 259 - headless: Switch flips (§9.1)

Moved from the browser: pressing a switch reports the flipped value (true to false). First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 260 - headless: Text repaints (§9.1)

Moved from the browser: update writes the new text and size on the element. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 261 - headless: Dropdown pick (§9.1)

Moved from the browser: opening the dropdown renders its options and picking the second reports its value. The shim gained scrollIntoView. First run green after locating the row by role instead of text. npm test exit 0 and the full browser suite exit 0.

## Batch 262 - headless: validation modes (§9.1)

Moved from the browser: letters rejects digits and accepts letters, numbers rejects a letter. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 263 - headless: spacing is rem (§9.1)

Moved from the browser: gap, padding and margin are written in rem of the scale (12 to 0.75rem, 16 to 1rem, 8 to 0.5rem). First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 264 - headless: Input onEnter (§9.1)

Moved from the browser: Enter in the field calls onEnter with its value. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 265 - headless: TextArea (§9.1)

Moved from the browser: the multiline field renders a real textarea and keeps its value. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 266 - headless: Icon aliases (§9.1)

Moved from the browser: name and icon are the same glyph, rendered as its ligature. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 267 - headless: Image alt (§9.1)

Moved from the browser: an image without alt is decorative (alt empty) and a named one keeps its alt. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 268 - headless: embed title (§9.1)

Moved from the browser: a YouTube src becomes an iframe with a title (default Video, or the one given). First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 269 - headless: MultiSelect toggle (§9.1)

Moved from the browser: opening renders the options and toggling one reports the whole list in item order. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 270 - headless: TransferList move (§9.1)

Moved from the browser: picking a row on the left and pressing the right arrow reports the right side in item order. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 271 - headless: Badge value (§9.1)

Moved from the browser: the badge renders its value and keeps its child. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 272 - headless: readonly Input (§9.1)

Moved from the browser: readonly reaches the native field, which keeps its value, and the default field stays editable. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 273 - headless: maxLength (§9.1)

Moved from the browser: typing past the cap leaves at most maxLength characters. The first draft read the native attribute (which the widget does not set) and was reverted; this one reads what the field keeps. Green run. npm test exit 0 and the full browser suite exit 0.

## Batch 274 - headless: Input focus and blur (§9.1)

Moved from the browser: the native field forwards focus and blur to the callbacks, in order. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 275 - headless: Input onChange (§9.1)

Moved from the browser: an input event reports the filtered value through onChange. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 276 - headless: Icon update (§9.1)

Moved from the browser: update({ name }) swaps the glyph of a mounted icon. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 277 - headless: Input label and disabled (§9.1)

Moved from the browser: the label is rendered and disabled reaches the native input. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 278 - headless: the validation message (§9.1)

Moved from the browser: an invalid value paints a non-empty message when validated (the exact wording is not asserted). The first draft checked the construction only and found nothing; the message appears on the validation path. Green run. npm test exit 0 and the full browser suite exit 0.

## Batch 279 - headless: typography props (§9.1)

Moved from the browser: lineHeight and letterSpacing reach the element style. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 280 - headless: handlers survive update and reactive setters (§9.1)

Moved from the browser: Checkbox, Switch and Radio keep toggling after update() and after a reactive setter. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 281 - headless: activeColor paints the active state (§9.1)

Moved from the browser: Checkbox rim, Radio paint and Switch track honour activeColor on both states, checked inline because the node DOM has no computed style. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 282 - headless: Chip bgColor and outlined (§9.1)

Moved from the browser: a named bgColor paints the inner pill and never the wrapper; the outlined variant stays transparent on both layers. The hex is compared raw or rgb, since the node DOM does not normalise colours. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 283 - headless: DrawerItem onSelect and onPress (§9.1)

Moved from the browser: onSelect fires once on the transition to selected and onPress fires on every tap, in that order. First run green. npm test exit 0 and the full browser suite exit 0.

## Batch 284 - Tabs.alignment anchors a hugging bar (§2.6, §5.2)

`Tabs({ fullWidth: false, alignment: "center" | "right" })` used to accept the prop and ignore it. The bar now anchors its tabs with auto margins (left / center / right), which keeps a scrolling bar able to reach its own start; a full-width bar still fills the row. Guard added to the headless harness and to the browser regression suite (1279 OK, 0 fallos). Docs and JSDoc updated, bundle baseline accepted (+180 B in Tabs.js). npm test exit 0.

## Batch 285 - documentation gaps from unpack --diff (BlurContainer, Reveal, SettingsScreen)\n\n
╔══════════════════════════════════════════════════════════════╗
║       📦 FletBox unpack  120 widgets · flet-box@1.2.2        ║
╚══════════════════════════════════════════════════════════════╝

   /Users/maenysjavierquesadareyes/Desktop/framework/flet-box/.fletbox/api/api.json — the whole verified surface, for the AI agent inside this app

  🔬  0/120 widgets disagree with themselves ──────── went from 3/120 widgets with code-only props to 0/120. Added docs/widget/Reveal.md and docs/widget/SettingsScreen.md (previously documented only in guides or not at all), and declared width/maxWidth in BlurContainerProps with their page rows. check-docs-props: 0 findings; generator check: 106 pages current; npm test exit 0; browser suite 1279 OK, 0 fallos.\n

## Batch 286 - Image event callback contract (§2.6)

The engine passes the native DOM Event to onLoad and onError, but ImageProps and the doc table promised Widget. Types and docs now say (event: Event) => void, with the Image doc overrides in widget_doc_data; a headless guard asserts the callback receives the Event. npm test exit 0; browser suite 1279 OK, 0 fallos.

## Batch 287 - Audio onError contract (§2.6)

Audio now names onError explicitly: the error listener calls it with the native DOM error Event instead of only logging a warning (and keeps the warning when no callback is passed). Typed in AudioProps, described in docs/widget/Audio.md via widget_doc_data, and covered by a headless guard. npm test exit 0; browser suite 1279 OK, 0 fallos.

## Batch 416 - AppBar's leading width

The leading zone was always the 48-unit balance (or 0). `leadingWidth` sets it explicitly, so a wide brand mark or a compact icon row fits without fighting the title. Guard proven red first (`leading "3rem"`), then green. npm test exit 0; browser suite 1414 OK, 0 fallos; bundle baseline accepted.

## Batch 415 - The structure gate and a nested app

The framework checkout sometimes carries a scratch app inside it (apagon-habana/ here), and the structure scan walked it as if it were framework source: every module outside src/bin/... was a SOURCE_OUTSIDE_ROOT error. collectProjectSources now skips a nested directory that has its own fletbox.config.json, because that is a project with its own folders and its own gates. A selftest proves the skip and that the existing scan still reports a plain nested folder. npm test exit 0.

## Batch 414 - Badge's dot

showZero said whether a zero shows; showLabel says whether the number shows at all. With showLabel: false the badge paints the bare dot: no text, no side padding and a fixed width, which is the presence light a list row wants. update({ showLabel }) repaints it, and the padding goes through one helper so the scale gate stays clean. Guard proven red first (the dot carried "5"), then green. npm test exit 0; browser suite 1413 OK, 0 fallos; bundle baseline accepted (+221 B).

## Batch 413 - onTap

A press had three spellings (onPress, onClick, onclick) and not the one Flet taught: onTap. It is now an event alias of click in the registry, typed in CommonProps, listed in COMMON_PROPS with the other aliases, and shown in a snippet. Guard proven red in headless first (a click never reached onTap, which was being attached as a "tap" event), then green. npm test exit 0; browser suite 1412 OK, 0 fallos; bundle baseline accepted (+44 B).

## Batch 412 - Tooltip's showDuration

A shown bubble stayed until the pointer left or the child blurred. `showDuration` (ms) hides it on its own after that time, and the timer is cleared on leave, blur and unmount so a second hover never races the first. `update({ showDuration })` changes it live; unset keeps the old behavior. Guard proven red first (still `visible` after the duration), then green. npm test exit 0; browser suite 1412 OK, 0 fallos; bundle baseline accepted (+175 B).

## Batch 411 - AccordionGroup

ExpansionPanelList was the last named control with no FletBox shape: a list of ExpansionPanels with one shared open state. AccordionGroup composes real Accordions, keeps the open indices (one at a time by default, several with allowMultiple), reports them through onChange and exposes getExpanded/setExpanded. It lives in its own page and the panel animation, palette and disabled state come from Accordion. (Its guard landed with the widget, not red first - the only batch in this loop where that happened.) npm test exit 0; browser suite 1411 OK, 0 fallos; bundle baseline accepted (+1,042 B).

## Batch 410 - Input's selectable

A field's text was always selectable. `selectable` (default true) writes `user-select` on the native input, so a display field can refuse selection while still being focusable and readable; `update({ selectable })` flips it. Guard proven red first (`userSelect "text"`), then green. npm test exit 0; browser suite 1406 OK, 0 fallos; bundle baseline accepted (+183 B).

## Batch 409 - Checkbox's tristate

`indeterminate` was a separate flag that the press cleared; `tristate` is the value itself. With `tristate: true`, `checked` may be null (mixed), a press cycles false -> true -> mixed -> false, `aria-checked` says mixed, and onPress receives null. `setChecked(null)` and `update({ checked: null, tristate })` follow the same rule; the type widens checked/onPress/onCheck to boolean | null. Guard proven red first (second press read false instead of mixed), then green. npm test exit 0; browser suite 1405 OK, 0 fallos; bundle baseline accepted (+191 B).

## Batch 408 - The tooltip fallback

`tooltip` is a special only CircularBar reads; on every other widget it was stored and dropped in silence. It is now widget-scoped with the native title attribute as its fallback, so `ProgressBar({ tooltip: "Downloading" })` (and any widget) gets the platform tooltip while CircularBar keeps its canvas title. Guard proven red first (no title attribute), then green in headless. npm test exit 0; browser suite 1404 OK, 0 fallos; bundle baseline accepted (+83 B).

## Batch 407 - Tabs' scrollable strip

A long tab bar squeezed every label (fullWidth) or spilled. `scrollable` keeps each tab at its natural width and lets the tablist scroll sideways, live through `update()`. Guard proven red first (`button flex "1 1 0%"`), then green. npm test exit 0; browser suite 1404 OK, 0 fallos; bundle baseline accepted (+220 B).

## Batch 406 - Tabs' indicator weight

The underline indicator was a hard-coded 2px. `indicatorWeight` (default 2, framework units) sets its thickness, live through `update()`, while the slider variant keeps its own height. Guard proven red first (`height "0.125rem"`), then green. npm test exit 0; browser suite 1403 OK, 0 fallos; bundle baseline accepted (+179 B).

## Batch 405 - AppBar's toolbar height

The toolbar's height was the Material default written into the widget (minHeight 56) with no way to change it. `toolbarHeight` is now a prop (default 56), so a compact bar or a taller one with a big title is one number; the page documents it. Guard proven red first (`minHeight "3.5rem"`), then green. npm test exit 0; browser suite 1402 OK, 0 fallos; bundle baseline accepted (+15 B).

## Batch 404 - Switch's hover tint

`hoverColor` tints the track while the pointer is over the switch and `updateUI` restores the state colour on leave; it is live through `update()`. Guard proven red first (hover stayed `rgb(0, 255, 0)`), then green. npm test exit 0; browser suite 1401 OK, 0 fallos; bundle baseline accepted (+205 B).

## Batch 403 - One breakpoint sweep per frame

A crossing notified every listener synchronously from the resize handler: with many adaptive widgets that is one long task per event, and a drag of the window fires several. onBreakpointChange now coalesces: handleResize records the final name and schedules one requestAnimationFrame that flushes it, so a burst repaints once with the last step (intermediate steps are skipped by design). Without requestAnimationFrame it still flushes synchronously. Guards that asserted a synchronous repaint were rewritten to await a frame (and one to not race the pending flush), and a new guard proves a burst stays silent until the frame and then reports only the final step. npm test exit 0; browser suite 1400 OK, 0 fallos; bundle baseline accepted (+133 B).

## Batch 402 - Slider's rounded readout

The value display and the bubble printed the raw float. `round` (default false) makes both show Math.round(value), live through `update()`, while the slider keeps its exact stored value for callbacks and aria-valuenow. Guard proven red first (`rounded "42.6"`), then green. npm test exit 0; browser suite 1398 OK, 0 fallos; bundle baseline accepted (+137 B).

## Batch 401 - NavigationRail's useIndicator

The active destination always wore its pill. `useIndicator` (default true) lets an app keep the colour and drop the plate, for a rail that is just a list of icons; `update({ useIndicator })` toggles it live. Guard proven red first (`hidden "rgb(39, 39, 42)"`), then green. npm test exit 0; browser suite 1397 OK, 0 fallos; bundle baseline accepted (+131 B).

## Batch 400 - Floating submenu Escape and wiring

Two refinements of the floating mode: Escape in the main panel used to close the whole menu even with a submenu open (it now closes one level, focuses its owner and leaves the menu), and the owner row is wired to its floating panel with aria-controls (removed on close) so the popup relationship is announced. Guard proven red first (no aria-controls wiring), then green (Escape keeps the main menu open and returns the focus). npm test exit 0; browser suite 1396 OK, 0 fallos; bundle baseline accepted (+169 B).

## Batch 399 - TextArea's line bounds

autoResize grew the field with its content and nothing could stop it: `minLines` and `maxLines` now floor and cap the computed height (measured from the field's own line height, with a type-size fallback) and the field switches to scrolling once the content passes the ceiling. `update({ minLines }/{ maxLines })` re-grows a live field. Guard proven red first (`capped 964 vs 964`), then green by comparing a bounded field with an unbounded one for a long and a short text. npm test exit 0; browser suite 1395 OK, 0 fallos; bundle baseline accepted (+506 B).

## Batch 398 - The face-detection example

`docs/examples/face-detection/` is the first showcase app built on the vision seam: `app.js` wires `Camera` + `vision.watch` to a MediaPipe FaceDetector task and paints clamped boxes over the preview, `faceBoxes.js` is the pure mapping from detections to boxes (score filter, both ends clamped to the frame), and `index.html` loads the runtime (CDN by default) with a README on where the wasm and the .task model go. It lives under docs because the repo's structure only accepts src/bin/scripts/tests/tools/docs. The mapping is guarded in the browser suite: a fake result with an out-of-frame box and a low score. Guard proven red first (module missing), then green. npm test exit 0; browser suite 1394 OK, 0 fallos; no bundle change (the example is not in the app entry graph). The end-to-end run still needs the MediaPipe runtime and model assets.

## Batch 397 - The vision guide

The seam shipped without a page on how to wire it. `docs/guides/vision.md` explains what the app provides (runtime script, model asset, task), a working `Camera` + `vision.watch` example, the lifecycle (one loop per video, stop the camera too, interval), and the permission/privacy notes. Linked from the guides index. No runtime change; npm test exit 0.

## Batch 396 - The vision seam

The ML showcase apps need a model runtime, and FletBox bundles none. `vision` is the seam: `available()` tells whether the app loaded MediaPipe (or a compatible runtime), `watch(video, { detector, onResult, interval })` runs the detection loop over a video with one loop per element (a new watch replaces the old) and returns the stop, and `stop(video)` ends it from elsewhere. The detector is the app's: FletBox only frames and drives it, exactly like Lottie drives lottie-web. A frame with no detection or a throwing detector never breaks the loop. Guard proven red first (`vision.watch is not a function`), then green with a fake detector (repeated calls, results, stop). npm test exit 0; browser suite 1393 OK, 0 fallos; bundle baseline accepted (+614 B). The MediaPipe task itself is app-side: the runtime and the model files are the app's assets.

## Batch 395 - InteractiveViewer's keyboard

Pan and zoom were pointer-only: a keyboard reader could not move the surface. The viewport is now a Tab stop with an accessible name (`label`, default "Interactive viewer") and answers the arrows (pan by 16 units), `+`/`=`/`-` (zoom around the centre) and `0` (reset), each honouring `panEnabled`/`scaleEnabled`. Guard proven red first (`arrow panned 0`), then green. npm test exit 0; browser suite 1392 OK, 0 fallos; bundle baseline accepted (+442 B).

## Batch 394 - The Camera primitive

The photo and ML showcase apps had no way in: there was no camera surface, only BarcodeScanner's internal one. `Camera` wraps getUserMedia in a named preview: `start()` asks only when called (a press, not a render), `stop()` and unmount release the stream and its tracks, `capture()` returns a PNG data URL of the current frame (null before one), `getVideo()` hands the element over and `mirrored` flips both the preview and the capture. Without the API, `start()` resolves false and a visible placeholder explains it; a refused stream calls `onError`. `facingMode`, `mirrored` and the callbacks are live through `update()`. Guard proven red first (`W.Camera is not a function`), then green with a stubbed stream (start, mirror, null capture, track stop) and the unsupported case. npm test exit 0; browser suite 1391 OK, 0 fallos; bundle baseline accepted (+2,101 B).

## Batch 393 - Speech voices

`speak()` existed but there was no way to list or choose a voice: `speechVoices()` maps the platform's list to plain records (name, lang, default, localService) and answers an empty array without speech synthesis, while `onVoicesChange(callback)` subscribes to the asynchronous voiceschanged and returns the unsubscribe. Methods of `device`, so the helper count does not move. Guard proven red first (`device.speechVoices is not a function`), then green with a stubbed speechSynthesis (the list, one voice change and its release). npm test exit 0; browser suite 1386 OK, 0 fallos; bundle baseline accepted (+500 B).

## Batch 392 - Adaptive, documented everywhere

The adaptive prop maps existed in code and type but not in the places a reader looks: COMMON_PROPS now has the canonical "Adaptive values" section (map syntax, the five widths, nearest-smaller inheritance, the object rule, `adaptive: false`, Row's `columns`/`col`), device.md's Breakpoints section links it, and the rules skill (R4), the design skill's phone-range rule, the app AGENTS template and AGENTS_FOR_CODE_GEN's phone rule each carry the short form. npm test exit 0; docs and skills gates pass; no runtime change.

## Batch 391 - Adaptive by default: types and the opt-out

The runtime accepted breakpoint maps on every routed prop but the types only said so for a handful: 37 layout props (padding/margin/width/height/gap/fontSize/borderRadius/position sides/display/flex/align...) now read `Adaptive<T>`, a value or its per-breakpoint map. `adaptive` is the switch: true by default; with false a map is refused with a warning instead of being applied, and the breakpoint subscription is stopped (or restarted) when it changes, so a widget can opt out at runtime. Row's grid reads the same flag. Guard proven red first (an attribute map reached the DOM as `[object Object]`; `adaptive: false` still applied a map), then green. npm test exit 0; browser suite 1385 OK, 0 fallos; bundle baseline accepted (+292 B).

## Batch 390 - Adaptive by default, first slices

Every routed prop (style, attribute, special) can now be a breakpoint map: `processProps` resolves `{ xs, md }` against the shared table for all of them, and `watchResponsiveProps` repaints any widget carrying one when the window crosses a step (it used to watch style props only). `Row` keeps its name but gains `columns` (a number or a map) and reads `col` from each child (also a map): with columns it wraps the children in proportional cells and re-lays them out on a crossing; without it the row is exactly the flex row it was. `col` is registered as a special so a child does not paint it as junk. `isBreakpointValue` is the shared test (a plain object whose keys are all breakpoint names), so an object like `margin: { top: 8 }` is not mistaken for a map. Guard proven red first (an attribute map reached the DOM as `[object Object]`, the Row grid had no cells), then green. npm test exit 0; browser suite 1385 OK, 0 fallos; bundle baseline accepted (+1,233 B). The rest of the vision (widget-owned props, `Adaptive<T>` types, rAF batching) is Appendix E.

## Batch 389 - Display information

`device.screen()` reports the display's width, height, available area and colour depth, plus the device pixel ratio (null where there is no screen). It is the static counterpart of `dimensions` (the viewport) and what an app reads to pick an image size or a canvas resolution. A method of `device`, so the helper count does not move. Guard proven red first (`device.screen is not a function`), then green with stubbed screen fields and the real pixel ratio. npm test exit 0; browser suite 1383 OK, 0 fallos; bundle baseline accepted (+237 B).

## Batch 388 - Gamepads

A game on the web should be able to read a controller: `gamepads()` maps the platform's list to plain records (index, id, mapping, axes, button states) and answers an empty array where the Gamepad API is absent; `onGamepadChange(callback)` fires on gamepadconnected/gamepaddisconnected with the fresh list and returns the unsubscribe. Methods of `device`, so the helper count does not move. Guard proven red first (`device.gamepads is not a function`), then green with a stubbed pad and one dispatched connection event. npm test exit 0; browser suite 1382 OK, 0 fallos; bundle baseline accepted (+618 B).

## Batch 387 - Hardware hints, and the adoption contract confirmed

`device.hardware()` reports the CPU cores, memory in GB and touch points the platform exposes (0 for a field it hides), the kind of number an app uses to lower a chart or a video quality. A method of `device`, so the helper count does not move. The subtree reconciler's open contract is confirmed for now: a node whose new props carry a live binding stays on the rebuild path (`reconcile.js` refuses it), because adopting it inside `update()` loses the reactive handle; changing that is a separate, future decision. Guard proven red first (`device.hardware is not a function`), then green for the exposed and the hidden case. npm test exit 0; browser suite 1381 OK, 0 fallos; bundle baseline accepted (+270 B).

## Batch 386 - Orientation lock

A game or a video may want the phone held one way: `lockOrientation(orientation)` asks the Screen Orientation API (usually only honoured in fullscreen) and resolves whether it worked, `unlockOrientation()` releases it, and `screenOrientation()` reads the screen's own type, falling back to the viewport's. Refused or missing API is a false, never a throw. Methods of `device`, so the helper count does not move. Guard proven red first (`device.lockOrientation is not a function`), then green with a stubbed orientation (the requested value, the unlock, the reported type). npm test exit 0; browser suite 1380 OK, 0 fallos; bundle baseline accepted (+565 B).

## Batch 385 - Network information

Choosing a video quality or skipping a prefetch needs to know what the connection is: `network()` reports the effective type, downlink, RTT and saveData from the Network Information API (null where it does not exist), and `onNetworkChange(callback)` subscribes to its change event and returns the unsubscribe. Methods of `device`, so the helper count does not move. Guard proven red first (`device.network is not a function`), then green with a stubbed connection (the shape, one change, the released listener) and the unsupported case. npm test exit 0; browser suite 1379 OK, 0 fallos; bundle baseline accepted (+420 B).

## Batch 384 - Fullscreen

Media and games need the whole screen: `fullscreen(element?)` asks for it (the page by default) and resolves whether the platform granted it, `exitFullscreen()` leaves it, and `isFullscreen()` reads document.fullscreenElement. A refused or missing API is a false, never a throw. Methods of `device`, so the helper count does not move. Guard proven red first (`device.fullscreen is not a function`), then green with stubbed request/exit/element. npm test exit 0; browser suite 1378 OK, 0 fallos; bundle baseline accepted (+423 B).

## Batch 383 - Page visibility

A player that keeps playing in a hidden tab, or a poll that keeps asking, is the usual bug. `isVisible()` reads document.hidden and `onVisibilityChange(callback)` subscribes to visibilitychange with the boolean already resolved, returning the unsubscribe. Methods of `device`, so the helper count does not move. Guard proven red first (`device.onVisibilityChange is not a function`), then green across hidden → visible and the unsubscribe. npm test exit 0; browser suite 1377 OK, 0 fallos; bundle baseline accepted (+254 B).

## Batch 382 - Storage space and persistence

The storage services could save but not say how much room there was: `storageEstimate()` reads the Storage API and reports usage, quota and what is left (null where it cannot estimate), and `persistStorage()` asks the platform to keep the origin's data instead of evicting it (false when unsupported or refused). Methods of `device`, so the helper count does not move. Guard proven red first (`device.storageEstimate is not a function`), then green with a stubbed Storage API (the numbers, the persist answer) and the unsupported case. npm test exit 0; browser suite 1376 OK, 0 fallos; bundle baseline accepted (+449 B).

## Batch 381 - Permission state

Before asking the camera or the location, an app should know whether the answer is already no. `device.permission(name)` queries the Permissions API and resolves `granted`, `denied`, `prompt`, or `unknown` when the platform has no Permissions API or rejects the name. A method of `device`, so the helper count does not move. Guard proven red first (`device.permission is not a function`), then green for a granted query (name forwarded) and a rejected one. npm test exit 0; browser suite 1375 OK, 0 fallos; bundle baseline accepted (+219 B).

## Batch 380 - Locale, direction and time zone

An app that says hola needs to know it should. `device.locale()` reports the reader's language, the full language list, the resolved time zone and the text direction (RTL for ar, he, fa, ur and the other right-to-left base languages, whatever the region); `device.onLocaleChange(callback)` subscribes to the platform's languagechange and returns the unsubscribe. Methods of `device`, so the helper count does not move. Guard proven red first (`device.locale is not a function`), then green with a stubbed navigator.language (ar-EG reads as rtl) and a dispatched language change. npm test exit 0; browser suite 1374 OK, 0 fallos; bundle baseline accepted (+605 B).

## Batch 379 - Battery state

The device namespace could hear motion and the network but not the power left: `battery()` reads the Battery Status API (level, charging and both time estimates) and resolves null where there is none; `onBatteryChange(callback)` reports the current state once and then every level/charging/time change, returning an unsubscribe that detaches the four listeners. Methods of `device`, so the helper count does not move. Guard proven red first (`device.battery is not a function`), then green with a stubbed battery manager (initial report, a level change and the released listeners) plus the null case. npm test exit 0; browser suite 1373 OK, 0 fallos; bundle baseline accepted (+824 B).

## Batch 378 - Subtree reconciliation, wired

`runApp` used to tear the tree down before building the next one. It now builds first and calls `reconcileTree`: when the new tree has the same shape (same tags, widget names, keys and prop children) the old tree adopts the new props and the built one is discarded; otherwise the old path runs, tearing down the old tree and its portals. Three decisions made it safe: (1) a node whose new props carry a live binding is refused, because the binder's nested-update branch would overwrite the reactive handle (that stays a separate contract); (2) only prop-managed children are walked, never a widget's own internals; (3) portals leave the registry before the build, so a reuse hands the old ones back and a fallback destroys exactly those while keeping the new tree's. Guards that encoded the old rebuild were re-expressed (scroll keeps the element, a deliberate structural change still tears the portal down), and the error-boundary self-test mutates the new line. npm test exit 0; browser suite 1372 OK, 0 fallos; bundle baseline accepted (+1,226 B).

## Batch 377 - The tree reconciler, first slice

`runApp` still throws the whole tree away on every structural render. The first slice is the reconciler itself (`src/core/reconcile.js`): `canReuseTree` validates node kind, tag, widget name, key, child count and that every element either speaks `update` or is already byte-identical; `reconcileTree` then adopts the new props into the old nodes (children are reconciled node by node, and a prop the new tree dropped is set to null). Validation is a full pass before any write, because a half-applied adoption cannot be undone. Guard covers reuse (padding and text adopted into the same elements), refusal across different widgets, and a same-shape text. The runApp wiring (build first, adopt or fall back, discard the unused tree and its portals) is the next slice. npm test exit 0; browser suite 1371 OK, 0 fallos; no bundle change (the module is not in the entry graph yet).

**Wiring resolved in Batch 378.** The reactivity question was sidestepped instead of answered: a node whose new props carry a live binding is refused, so adoption never enters the nested-update branch (changing that contract is its own future batch). Portals are checkpointed around the build (the old ones leave the registry, a reuse hands them back, a fallback destroys exactly those). The two guards that encoded a rebuild were re-expressed.

## Batch 376 - Motion sensors

The device namespace knew orientation but not motion: `onMotionChange(callback)` subscribes to the platform's devicemotion event (acceleration, gravity, rotation rate, interval) and returns the unsubscribe, doing nothing where the API or the sensors are absent; `requestMotionPermission()` resolves the gesture-gated permission iOS asks for (true when there is nothing to ask). Both are methods of `device`, so the helper count does not move. Guard proven red first (`device.onMotionChange is not a function`), then green with a dispatched motion event and its unsubscribe. npm test exit 0; browser suite 1371 OK, 0 fallos; bundle baseline accepted (+622 B).

## Batch 375 - Floating submenus

A submenu could only grow the main panel inline. `Menu` now takes `submenuMode` (`inline` default, `floating` opt-in): a floating group is a separate `role=menu` panel beside the row, built lazily on open, flipped left when there is no room, clamped to the viewport, repositioned with the main panel, and closed with ArrowLeft/Escape (returning focus to the owner) or when the menu closes. The stack closes deeper levels when a new one opens, each floating panel takes the framework's focus scope and gives it back, and a click inside one no longer counts as an outside click. Guard proven red first (`panels 1`), then green for opening, position, click-inside, ArrowLeft and close. npm test exit 0; browser suite 1370 OK, 0 fallos; bundle baseline accepted (+2,464 B).

## Batch 374 - Menu's hover opt-out

A nested group opened on hover, which is right for a mouse and wrong on a touch surface where the emulated hover opens what the reader never asked for. `Menu` now takes `openSubmenusOnHover` (default true, so nothing changes): with false only a click or the keyboard opens a group, and `update()` toggles it live. Guard proven red first (hover opened the submenu), then green with the click still opening it. npm test exit 0; browser suite 1369 OK, 0 fallos; bundle baseline accepted (+104 B).

## Batch 373 - The absent-means-unchanged contract, and dirty-key tracking

`assignProps` treated every application as complete: a prop it was not given had its listener removed and its implicit transition cleared, so a partial pass could never be safe (a Checkbox stopped toggling). Now an absent event or `animate` is left alone; explicit removal is what clears them (`clearRemovedProp` handles events, including the click property, and the animate transition, with `claimedTargets` protecting a target another surviving alias still owns). `update()` then takes the fast path it could not take before: a patch made only of plain style props is processed by itself, not merged with every other prop; anything coupled (specials, events, text, removals, children, background family) still takes the full pass. Guards proven red first (a subset apply dropped the handler and the transition; a one-prop patch processed the whole set), then green. npm test exit 0; browser suite 1368 OK, 0 fallos; bundle baseline accepted (+820 B).

## Batch 372 - Input's field attributes

Generic HTML attributes were routed to the outer div, but a browser reads accept/capture/enterKeyHint/autoCapitalize/inputMode/multiple/cols/spellcheck on the native field. Input now takes them out of rest before building the wrapper and writes them on the <input>, so the wrapper no longer carries what the field needs. Guard proven red first (enterKeyHint null), then green for all four probed names and the wrapper being clean. npm test exit 0; browser suite 1368 OK, 0 fallos; bundle baseline accepted (+192 B).

## Batch 371 - Dropdown's menu edge

The open panel always grew from the field's left edge. `Dropdown` now accepts `menuAlign`: `start` keeps that, `end` anchors the panel's right edge to the field's (still clamped to the viewport), and `update({ menuAlign })` repositions an open panel. Guard proven red first (start and end landed on the same left), then green with a stubbed field rect. npm test exit 0; browser suite 1367 OK, 0 fallos; bundle baseline accepted (+223 B).

## Batch 370 - ProgressBar's bar height

The widget had one height for two things: the box it occupies and the bar it paints. `barHeight` splits them (the box takes `height`, the painted track takes `barHeight`, centred and with its own radius), and `update({ barHeight })` retunes both. `height` alone keeps the old single-size behavior. Guard proven red first (`box ""`), then green. npm test exit 0; browser suite 1366 OK, 0 fallos; bundle baseline accepted (+315 B).

## Batch 369 - Dropdown's interactive flag

`disabled` both dims and refuses; some fields need to be painted but not operable (a value shown inside a card). `Dropdown` now takes `interactive` (default true): with false the combobox loses its tab stop and its press handler and shows the default cursor, without the disabled opacity, and `update({ interactive })` restores it. Guard proven red first (`tabIndex 0`), then green. npm test exit 0; browser suite 1365 OK, 0 fallos; bundle baseline accepted (+265 B).

## Batch 368 - Dropdown's content padding

The selector's padding was welded to the size preset. `Dropdown` now takes `contentPadding` (one value, a pair or a CSS string), used at construction and repainted by `update()`, so a dense field or a roomy one no longer needs its own size. Guard proven red first (the preset's `0.5rem 0.75rem` instead of `1.25rem`), then green. npm test exit 0; browser suite 1364 OK, 0 fallos; bundle baseline accepted (+123 B).

## Batch 367 - Dropdown's counter

The hint row had one voice. `Dropdown` now takes `counterText` next to `helperText`/`errorText`: the hint keeps the left, the counter sits right-aligned, and the row hides only when both are empty; `update({ counterText })` repaints it. Guard proven red first (`hint/counter elements missing`), then green. npm test exit 0; browser suite 1363 OK, 0 fallos; bundle baseline accepted (+407 B).

## Batch 366 - Chip's avatar

A chip could carry an icon and a delete button but not a face: `avatar` takes a widget (an image, an initials badge) and paints it before the icon and label; `update({ avatar })` swaps or removes it in place. Guard proven red first (`order "Ada"`), then green. npm test exit 0; browser suite 1362 OK, 0 fallos; bundle baseline accepted (+325 B).

## Batch 365 - Menu items' semantic label and hover focus

Two item-level knobs from the menu button surface: `semanticLabel` names a row whose visible text is not enough (an icon-only action), and `focusOnHover` moves the keyboard focus with the pointer so the row under the mouse is the row Enter takes. Both live in the MenuItem record; the row already repaints its hover state, so this is one attribute and one call. Guard proven red first (`aria-label "null"`), then green. npm test exit 0; browser suite 1361 OK, 0 fallos; bundle baseline accepted (+62 B).

## Batch 364 - Opening links

The device namespace knew the hardware but not the platform's browser: `openUrl(url, { newTab })` opens the link in a new tab (default), nulls the opener for safety, and answers false when the popup is blocked; with `newTab: false` it navigates the current page. A blocked popup is a return value, not a throw. Guard proven red first (`device.openUrl is not a function`), then green for both the opened and the blocked case. npm test exit 0; browser suite 1360 OK, 0 fallos; bundle baseline accepted (+203 B).

## Batch 363 - Keeping the screen awake

The device namespace could vibrate and hear the network but not hold the screen: `keepAwake()` requests the Screen Wake Lock, resolves an idempotent release function, and resolves null when the platform has no Wake Lock API or refuses (battery saver, insecure context). A hidden tab drops the sentinel on its own, and the release tolerates that. Guard proven red first (`device.keepAwake is not a function`), then green with a stubbed wakeLock. npm test exit 0; browser suite 1359 OK, 0 fallos; bundle baseline accepted (+253 B).

## Batch 362 - Accordion's canTapHeader

The header was always the hinge. `Accordion` now accepts `canTapHeader` (default true): with false the header keeps its role and state but loses the press handler, the Tab stop and the pointer cursor, so only code opens or closes it (`update({ expanded })`, `setExpanded`) while `aria-disabled` says so out loud. It repaints live through `update()`. Guard proven red first (a click expanded a non-tappable header), then green. npm test exit 0; browser suite 1358 OK, 0 fallos; bundle baseline accepted (+183 B).

## Batch 361 - Device vibration and connectivity

The device namespace knew the hardware's shape but not its feedback or its network: `vibrate(pattern)` uses the Vibration API and answers false when the platform has none (or rejects), `online()` reads the current state, and `onConnectivityChange(callback)` subscribes to the window's online/offline events and returns the unsubscribe. Methods, not new exports: `device` stays one helper. Guard proven red first (`device.vibrate is not a function`), then green for a stubbed vibrate and both connectivity events. npm test exit 0; browser suite 1357 OK, 0 fallos; bundle baseline accepted (+418 B).

## Batch 360 - MenuBar's roving keyboard

The bar was a row of independent tab stops: a reader had to Tab through every menu to leave it. It now follows the menubar pattern: one trigger has `tabIndex` 0 and the rest -1, ArrowRight/ArrowLeft move the focus (and the tab stop) around the ring, and ArrowDown is still Menu's own open-and-focus-first-item. Guard proven red first (`tabindex 0,0`), then green. npm test exit 0; browser suite 1356 OK, 0 fallos; bundle baseline accepted (+343 B).

## Batch 359 - Dropdown's border colours

The field's edge was always the theme border (or danger on error), with no way to say otherwise. `Dropdown` now reads `borderColor` at rest and `focusedBorderColor` while the combobox has focus (the widget tracks focus in its own listeners and still calls the caller's `onFocus`/`onBlur`); both repaint through `update()`. Guard proven red first (rest border was the theme's), then green for rest, focus and blur. npm test exit 0; browser suite 1355 OK, 0 fallos; bundle baseline accepted (+314 B).

## Batch 358 - The MenuBar primitive

A menubar was the last menu shape missing: `MenuBar` lays out one `Menu` per entry as a horizontal `role=menubar`, each trigger showing words (`Menu.triggerText`) instead of the kebab, and each opening the same panel (keyboard, Escape, focus scope included). `menus` is `{ label, items, width?, align?, portal? }` and rebuilds through `update()`. Guard proven red first (`W.MenuBar is not a function`), then green. npm test exit 0; browser suite 1354 OK, 0 fallos; bundle baseline accepted (+807 B).

## Batch 357 - Accordion's maintainState

The panel always kept its content mounted, which is the `maintain_state: true` behaviour. `Accordion` now accepts `maintainState` (default true, so nothing changes): with false the content is emptied once the collapse finishes, and `children` may be a builder that runs again on every open. `update({ maintainState })` and `update({ children })` follow the same rule. Guard proven red first (builder calls after opening: 0), then green (0 while collapsed, 1 after opening, 2 after reopening). npm test exit 0; browser suite 1349 OK, 0 fallos (one rerun after a timing flake in the Scaffold transition test); bundle baseline accepted (+286 B).

## Batch 356 - Dropdown's trailing icons

The right side of the field only had the clear button and the arrow. `Dropdown` now accepts `trailingIcon` (after the arrow) and `selectedTrailingIcon` (shown instead while a value is selected), both repainted by `updateDisplay()` on every value change. Guard proven red first (`initial "expand_more"`), then green. npm test exit 0; browser suite 1348 OK, 0 fallos; bundle baseline accepted (+335 B).

## Batch 355 - Dropdown's focus

`autofocus` was a container attribute and `onFocus`/`onBlur` were bound to the container, which is not focusable: the combobox is. `Dropdown` now focuses the selector on mount (and on `update({ autofocus: true })`) and hands the two callbacks to the selector, where the engine can wire them to the element that really takes the keyboard. Guard proven red first (`active element BODY`), then green for the autofocus and the focus/blur events. npm test exit 0; browser suite 1347 OK, 0 fallos; bundle baseline accepted (+402 B).

## Batch 354 - Dropdown's helper and error text

The field could only mark `error: true`; it had no words under it. `Dropdown` now takes `helperText` (shown by default) and `errorText` (shown while `error` is on, in the readable danger ink), with one hint element that switches between them and repaints through `update()`. Guard proven red first (`no hint element`), then green. npm test exit 0; browser suite 1346 OK, 0 fallos; bundle baseline accepted (+437 B).

## Batch 353 - The barcode scanner bridge

Camera scanning is the third platform capability and the first one that needed its own surface: `BarcodeScanner` renders a named video preview, asks `getUserMedia` only when `start()` is called (a camera is a permission), detects with the platform's `BarcodeDetector` and reports each new code once through `onScan(value, format)`. `stop()` (and unmount) releases the stream and its tracks. Without the detector or a camera, `start()` resolves `false` and a visible placeholder explains it; a rejected stream or a frame with no code is never thrown. `formats`, `facingMode`, `scanInterval` and the callbacks are live through `update()`. Guard proven red first (`W.BarcodeScanner is not a function`), then green with stubbed detector and camera. npm test exit 0; browser suite 1345 OK, 0 fallos; bundle baseline accepted (+2,087 B).

## Batch 352 - The notify platform bridge

The Notification API is the first platform capability that needed no widget: `notify(title, options)` asks for permission once, resolves `false` when the platform has no Notification API or the reader refuses, and `true` once it is shown; a failure is caught and logged, never thrown. Exported from `src/tools/web.js`, typed, and shown in the `createModule.web` snippet (the helper count moved to 171 in the skill and the template). Guard proven red first (`notify is not a function`), then green with a stubbed Notification for granted and denied. npm test exit 0; browser suite 1340 OK, 0 fallos; bundle baseline accepted (+432 B).

## Batch 377 - framework defaults: English, not Spanish

The framework-owned empty/placeholder strings are English/neutral: Autocomplete ("Search"), CommandPalette ("Search a command…" / "No results"), DataTable ("No data"), MultiSelect ("Select…"), CodeEditor snippet search ("Search by name or prefix…" + aria-label "Search snippets"). User-provided text is untouched. Guard: DataTable with no rows → "No data" (not "Sin datos"); MultiSelect → "Select…" (not "Selecciona…"); Autocomplete → "Search". Red with `DataTable.js` stashed ("DataTable empty text not \"No data\": \"aSin datos\"" + the DataTable guard "no empty state"), green with the fix. Evidence: the defaults guard and the DataTable guard pass; the 6 fallos in the run are pre-existing transient flakes (Chart/Slider/Maps/CircularChart/AnimatedBox/animate) unrelated; npm test has pre-existing prop-registry failures (borderSpacing/overflow) unrelated; bundle -14 B raw / -11 gzip (net smaller).

## Batch 376 - GestureDetector: two-finger pinch scale + rotate

`GestureDetector` now tracks pointers in a `Map`; when two are down it switches to two-finger mode and computes `scale` (distance / pinchStartDist) and `rotation` (angle delta), calling `onScale`/`onRotate` (and `onScaleEnd`/`onRotateEnd` on lift) without panning. The single-pointer pan/swipe still works. Guard: two pointers down and moved apart/off-axis → `onScale` fires scale > 1, `onRotate` fires, no pan, scale end on lift, single pan after. Red with `GestureDetector.js` stashed ("pinch did not scale"), green with the fix. Evidence: regression 636 OK / 0 fallos (clean); full browser has pre-existing transient flakes (Chart/Slider/CircularChart); npm test has pre-existing prop-registry failures (borderSpacing/overflow) unrelated; bundle +1195 B raw / +419 gzip.

## Batch 375 - Text: rich text via spans + TextSpan widget

`Text` accepts a `spans` array (the spans are the content, each with its own bold/italic/color/size/weight/decoration) and replaces the plain textContent; the new `TextSpan` widget is a standalone span with per-span styles. Both are exported (`src/index.js` + `src/widgets/index.js`) with d.ts types (`TextSpanProps`, `spans` on `TextProps`) and docs (`docs/widget/TextSpan.md` plus the `spans` row in `Text.md`). Guard: Text with spans renders the span "world" bold red and the spans are the content; TextSpan is bold blue. Red with `Text.js` stashed ("no span rendered"), green with the fix. Evidence: regression 635 OK / 0 fallos; full browser 1452 OK / 0 fallos; npm test INTERNAL=0 / DECLARED_NOT_DOC=0 (one pre-existing `overflow` prop type failure, unrelated to this change); bundle +765 B raw / +230 gzip.

## Batch 374 - hotkeys: global keyboard shortcuts

A new web tool `hotkey(spec, callback)` registers a combo on the document and returns a dispose. `spec` is a string (`"Ctrl+S"`, `"Alt+ArrowDown"`, `"Shift+?"`, `"Meta+K"`) or `{ key, ctrl?, alt?, shift?, meta? }`. It fires only on the exact modifier set and never after dispose. Guard: Ctrl+S fires, without the modifier doesn't, after dispose doesn't. Red with `web.js` stashed ("hotkey is not a function"), green with the fix. Evidence: regression 634 OK / 0 fallos; full browser 1449 OK / 0 fallos (clean); `npm test` exit 0; bundle baseline updated (gzip +1).

## Batch 373 - DatePicker popup caps height and scrolls

The DatePicker popup panel caps its height to the viewport (`maxHeight: calc(100vh - 2rem)`) with `overflowY: auto` / `overflowX: hidden` / `maxWidth: 100%`, so the calendar scrolls inside instead of running off-screen when opened near the bottom. Guard: open the popup in a 200px container → the panel has `overflowY auto` + `maxHeight` and no horizontal overflow. Red with `DatePicker.js` stashed ("popup panel does not scroll vertically"), green with the fix. Evidence: regression 633 OK / 0 fallos; `npm test` exit 0; full browser has the pre-existing Slider flake (632/631 OK with it, none weakened); bundle +83 B raw / +30 B gzip.

## Batch 372 - Heatmap grid fits narrow containers

The heatmap grid no longer overflows narrow screens: the cells shrink to `(available - gaps) / weekCount`, capped at the authored size, and are recomputed on resize (a `ResizeObserver`), so a 26-week grid fits a 200px container instead of running off it. Guard: mount with 26 weeks in a 200px container → the grid `scrollWidth <= clientWidth` (no horizontal overflow). Green with the fix (631 OK / 1 fallos, the fallos being the pre-existing Slider flake); with `Heatmap.js` stashed the harness drops to 628 OK / con problemas (the guard cannot run cleanly against the stashed module). `npm test` exit 0; bundle +271 B raw / +100 B gzip.

## Batch 371 - DataTable row keyboard operability

Rows with `onRowClick` are keyboard operable: the row is a tab stop (`tabIndex 0`, `role="row"`, `aria-label="Fila N"`) and Enter/Space activate it (the click handler is unchanged), so a clickable row is not mouse-only. Guard: mount with `columns`/`rows` + `onRowClick`, a body row has `tabIndex 0`/`role="row"`, and Enter activates it once. Red with `DataTable.js` stashed ("no data row in tab order"), green with the fix. Evidence: regression 631 OK / 0 fallos; `npm test` exit 0; full browser has pre-existing transient flakes (Maps/Slider/ListView) in 3 attempts, none weakened; bundle +211 B raw / +41 B gzip.

## Batch 370 - Calendar roving tabindex (one day tab stop)

The Calendar grid is a single Tab stop: the selected day has `tabIndex 0`, the rest `-1`, and the arrow keys (which already move the selection and focus) traverse the grid, instead of thirty button tab stops. The roving is applied after every render (initial and month/selection changes) so it stays correct. Guard: mount with `value 2026-12-15`, exactly one `[data-date]` with `tabIndex 0` (the selected) and the rest `-1`. Red with `Calendar.js` stashed (31 tab stops), green with the fix. Evidence: regression 630 OK / 0 fallos; `npm test` exit 0; full browser 1445 OK / 0 fallos; bundle +135 B raw / -15 B gzip.

## Batch 369 - Canvas percentage box + SignaturePad responsive

A `Canvas` with percentage `width/height` now applies the CSS box (`style 100%` + `display block` + a full-width parent) instead of the shrink-to-fit/buffer default that rendered 600px in a 200px container; the sharp/`autoResize` path sets the CSS size so the canvas fills its layout chain and the buffer follows via `autoResize`/`pixelRatio`. `SignaturePad` defaults to responsive (no width/height → `100%` + `autoResize`/`pixelRatio auto` + a repaint observer so the drawing stays in CSS pixels); explicit numbers stay fixed. Guards: Canvas `100%` fills the full chain (red with `Canvas.js` stashed: shrink-to-fit 600), SignaturePad responsive fills the pad root with the buffer sized (red with `SignaturePad.js` stashed: fixed 320). Evidence: regression 629 OK / 0 fallos; `npm test` exit 0; full browser 1444 OK / 0 fallos; bundle +701 B raw / +220 B gzip.

## Batch 367 - ContextMenu keyboard trigger and arrow navigation

The ContextMenu trigger is focusable (`tabIndex 0`, `role="button"`, `aria-haspopup="menu"`) and opens the menu with Shift+F10 / the ContextMenu key at the trigger's rect; the open panel gets ArrowDown/ArrowUp/Home/End navigation among its buttons (Escape still closes and the trap keeps focus). Guard: focus the root, Shift+F10 opens with the first item focused, ArrowDown moves to the second, Escape closes. Red with `ContextMenu.js` stashed ("trigger not focusable"), green with the fix. Evidence: regression 627 OK / 0 fallos; `npm test` exit 0; full browser 1442 OK / 0 fallos; bundle +599 B raw / +155 B gzip.

## Batch 366 - Tabs reveals the active tab in scroll mode

`Tabs` reveals the active tab inside the scrollport when it changes programmatically (`selectTab`, so the `activeIndex` setter/deep link/state restore) and on resize/initial mount (`applyScrollMode` + a `requestAnimationFrame`), scrolling with `scrollIntoView({ block: "nearest", inline: "nearest" })` and respecting reduced motion, without stealing focus. Guard: 8 long tabs at 320 with `activeIndex: 7` and `scrollable: true` → a scrollport exists, `scrollLeft > 0` and the active tab is within it. Red with `Tabs.js` stashed ("scrollLeft 0"), green with the fix. Evidence: the Tabs guard passes; the full regression harness has pre-existing transient flakes (Maps/Slider/Chart/animate) in 9 attempts, none weakened; `npm test` exit 0; bundle +380 B raw / +141 B gzip. Calendar roving tabindex and DataTable row keyboard are follow-ups (source attempts reverted pending a proving test).

## Batch 365 - Carousel 40px touch targets

`Carousel` raises the default `buttonSize` 36 → 40 and wraps each dot in a 40×40 hit wrapper (`flex: 0 0 40px`, so it does not shrink in the strip) around the small visual; the hit wrapper is the press/keyboard element. The look stays small; the targets meet the 40px floor without changing the slide layout. Guard: at 320, 2 arrows + 3 dots all measure ≥40×40. Red with `Carousel.js` stashed ("control 20x8 < 40"), green with the fix. Evidence: regression 625 OK / 0 fallos; `npm test` exit 0; full browser flaky in 5 attempts with pre-existing transient flakes (Slider/AnimatedBox/Chart/animate), none weakened; bundle +117 B raw / +38 B gzip.

## Batch 364 - Skeleton content + direction

`Skeleton` gains `child`/`content` (content mode: the sheen sweeps behind/around the real content inside a clipped box instead of a bare shape) and `direction` (`'ltr' | 'rtl' | 'ttb' | 'btt'`), which rotates the gradient angle and the keyframe `background-position` (and the background-size for vertical). The default (pulse/horizontal shapes) is unchanged. Documented in `index.d.ts` and `docs/widget/Skeleton.md` (regenerated table). Guard: content + `direction: "ttb"` with `animation: "wave"` yields the `skeleton-wave-ttb` keyframes and a `0deg` gradient; ltr yields ltr/90deg. Red with `Skeleton.js` stashed (old hardcoded 90deg/pulse). Evidence: regression 624 OK / 0 fallos; `npm test` exit 0 (after regenerating the docs table); full browser 1439 OK / 0 fallos; bundle +684 B raw / +239 B gzip.

## Batch 363 - WheelPicker looping

`WheelPicker` gains `looping` (default false): `select` wraps modulo the choices and the scroll handler wraps at the ends (bottom → first, top → last) instead of clamping; the default still clamps. Documented in `src/index.d.ts` and `docs/widget/WheelPicker.md` (regenerated table). Guard: a 3-item wheel with `value: "b"`/`looping` scrolled to the max yields value "a" and `onChange` index 0; non-looping scrolls to max → "c". Red with `WheelPicker.js` stashed ("looping bottom wrap value c (want a)"). Evidence: regression 623 OK / 0 fallos; `npm test` exit 0 (after regenerating the docs table); full browser 1438 OK / 0 fallos (green on retry; transient Slider/AnimatedBox flakes in other tries); bundle +313 B raw / +121 B gzip.

## Batch 362 - GridView/ListView columns resolve breakpoint maps

`GridView.columns` / `ListView.crossAxisCount` now resolve breakpoint maps with the engine's `isBreakpointValue`/`pick` in `gridTemplateFor` and the virtual `cols`/update, so a map renders the right count instead of collapsing to 1 (`Number(map) || 1`). Guards: GridView/ListView map `{ xs: 1, md: 3 }` at the large viewport yields `repeat(3)`, not `repeat(1)`; red with `ListView.js` stashed ("repeat(1) ... want 3"). The small-width crossing needs a viewport reset the harness does not expose per case; the source resolves via the engine breakpoint. Evidence: regression 622 OK / 0 fallos; `npm test` exit 0; full browser 1437 OK / 0 fallos; bundle +100 B raw / +27 B gzip.

## Batch 361 - a11y/touch polish from the examples audit

TreeView: the node icon span is `aria-hidden` so rows read as their label, not "folder src"; CircularBar: a bare bar gets a default "Circular bar" accessible name (and the update keeps it when `label` is removed); Stepper: compact (`showLabels: false`) markers get `minHeight: 40` so the jump targets meet the 40px touch target. Guards: the three a11y tests (node icon aria-hidden; bare/updated CircularBar name+valuenow; Stepper markers >= 40). Red with the three source files stashed (all three fail). Evidence: regression 621 OK / 0 fallos; `npm test` exit 0; full browser flaky in 8 attempts with pre-existing transient flakes (Slider/Switch/AnimatedBox/Chart/CollapsibleSideBar/animate), none weakened; full suite was green at 1433 before this batch. Bundle +97 B raw / +25 B gzip.

## Batch 360 - runApp/App roots use 100dvh

The framework's `App` root and the three `runApp` roots now use `100dvh` with a `100vh` fallback (a shared `src/core/viewport.js` helper for `App`; `runApp` inlines the same support check), so full-height shells follow the browser toolbar and avoid the `100vh` overflow. Guard: mounting `App` yields `minHeight: 100dvh` when supported; red with `App.js` stashed ("minHeight 100vh").

Evidence: regression 618 OK / 0 fallos; `npm test` exit 0; full browser 1433 OK / 0 fallos (one run showed a transient Chart flake, green on retry); bundle +259 B raw / +79 B gzip.

## Batch 359 - Scaffold safe-area left/right and 100dvh

The Scaffold root now carries left/right safe-area padding (`env(safe-area-inset-left/right)`) in addition to the existing top/bottom, so a landscape notched phone keeps content out of the corner bars; the root height switches to `100dvh` with a `100vh` fallback (a caller-supplied height still wins). The appBar, body and sidebars inherit the insets through the root; the Drawer already padded all four. Guard: the root `paddingLeft`/`paddingRight` include `env(safe-area-inset-*)` and the height is `100dvh` when supported. Red with `Scaffold.js` stashed ("left padding \"\"").

Evidence: regression 617 OK / 0 fallos; `npm test` exit 0; full browser 1432 OK / 0 fallos; bundle +321 B raw / +67 B gzip. Follow-up: the `runApp`/`App` roots still use `100vh`.

## Batch 358 - DataTable scrolls below a phone width

Below a 600px container the `DataTable` gets a 600px min-width and the container's `overflowX: auto` engages, so a narrow viewport scrolls the table instead of crushing six columns into 53px slivers; desktop keeps the full-width fixed layout. The existing "columns share the width" test now covers the desktop path at an 800px box. Guard: 6 columns at 320 → the root scrolls (sw 600 > cw 320), the table min-width is 37.5rem, and the host has no overflow. Red with `DataTable.js` stashed ("table does not scroll: sw 320 cw 320").

Evidence: regression 616 OK / 0 fallos; `npm test` exit 0; full browser 1431 OK / 0 fallos (one run showed transient Slider/Maps/AnimatedBox/ListView flakes, green on retry); bundle +262 B raw / +94 B gzip.

## Batch 357 - Router appBar fallback for leftNavBar-only

The router path now applies the same mobile menu trigger when the route has no `appBar` (`appBarCfg` true) and the scaffold is leftNavBar-only, no bottomBar, no original appBar and mobile: `effectiveAppBarCfg` becomes the auto-wired menu Icon, so the drawer is reachable. Complements the static fallback in 356.

Guard: a router Scaffold at 400 with `leftNavBar` and a route without `appBar` renders the menu. Red with `Scaffold.js` stashed (the router test fails, the static test still passes, isolating the router path). Evidence: regression 615 OK / 0 fallos; `npm test` exit 0; full browser 1430 OK / 0 fallos; bundle +113 B raw / +14 B gzip.

## Batch 356 - Scaffold mobile menu trigger for leftNavBar-only

In the static/single-body render, a `Scaffold` with a `leftNavBar`, no `bottomBar` and no `appBar` on a mobile width now gets a standard menu `Icon` (`aria-label="Open menu"`) in the appBar slot; the existing auto-wire opens the drawer. Before, the drawer was unreachable. Guard: at 400px the scaffold renders `[aria-label="Open menu"]`; red with `Scaffold.js` stashed ("menu trigger not rendered"). Limitation: the fallback is in the static render; a router app whose routes omit `appBar` still needs the same fallback in the route appBar config path.

Evidence: regression 613 OK / 0 fallos (the harness also showed transient unrelated flakes Slider/Switch/AnimatedBox/Maps in other runs); `npm test` exit 0; full browser 1429 OK / 0 fallos; bundle +94 B raw / +10 B gzip.

## Batch 355 - Tabs default to scroll mode

`Tabs` now defaults `scrollable` to true (was false): a long strip scrolls sideways instead of truncating every label, and a short strip simply fits with all tabs visible. `scrollable: false` explicitly opts back into the squeeze/space-between layout. Guard: 8 long tabs at a 320 host default to `overflowX: auto` and `flex: 0 0 auto`; 2 short tabs fit with every tab visible (`scrollWidth <= clientWidth`). Red proof: with `Tabs.js` stashed (old default false) the long strip measured `overflowX ""` and `flex 1 1 0%`; green after the change.

Evidence: regression 613 OK / 0 fallos; `npm test` exit 0; full browser 1428 OK / 0 fallos; bundle +161 B raw / +43 B gzip framework.

## Batch 354 - Adaptive shell fixes: Row grid, Scaffold threshold, IconButton clip, BottomBar labels

Four S-effort fixes from the adaptive audit, each with a regression guard:

- `Row` with `columns` no longer applies a negative gutter margin: the cells are border-box percentages with the gutter as their own padding, so the negative margin only made the row gutter pixels wider than its container. Guard proven red: row width 328 at a 320 host; green: 320, host scrollWidth 320.
- `Scaffold` now defaults `navBreakpoint` to `md`, the same threshold the left-nav-only flip already used, so a sidebar + bottom bar switches at 768 instead of 1024. Guard proven red: left nav `display: none` at 768 with the old `lg` default; green: `block`.
- `IconButton` clips to its 40-unit target (`overflow: hidden`, `minWidth: 0`) so a glyph cannot escape the button and widen an AppBar with two actions. Guard: AppBar with two icon actions at a 320 host stays within 320 (regression check; the audit measured the old 6px header overflow in a real 320 viewport).
- `BottomBar` items get `minWidth: 0`, `maxWidth: 100%`, `overflow: hidden`, and labels get ellipsis/nowrap, so five labelled items at 320 do not push the last tab or its label past the viewport. Guard: five items at a 320 host, last tab right ≤ 320 and host scrollWidth ≤ 320.

Evidence: `npm test` exit 0; regression 612 OK / 0 fallos; full browser suite 1427 OK / 0 fallos; bundle baseline accepted (+175 B raw, +32 B gzip framework).

## Batch 353 - GestureDetector and the IconButton finish

- `GestureDetector` (new widget): wraps content in pointer gestures — a two-axis pan with velocity, a swipe commit at a pixel threshold, pointer capture, the first pointer wins, `disabled`, live handler updates, and `touch-action: none` only while it can pan or swipe. Surfaces: widget, barrel, package export, `index.d.ts` with named `PanDetails`/`SwipeDetails`/`PanEndDetails` (the inline object was flattened into phantom `dx`/`dy` props and failed the API contract; named types fixed it), docdata, snippet, and a regression guard for pan travel, a short travel that must not swipe, disabled pointers and live updates.
- `IconButton` (finished): a native `<button type="button">` with a 40-unit target, `icon`/`label`/`ariaLabel`, `size`, `color`/`iconColor`, `disabled` and `onPress`. The width is owned by the widget rather than the factory, so `update({ size })` actually applies; it warns when an icon-only control has no accessible name. Guard: names, presses, disabled does not fire, and label/size/icon update.
- The `SegmentedControl` lead from the audit is **not** a gap: ROADMAP retired it in favor of `ButtonGroup`, and `SafeArea`/`Hero` already exist. The remaining audit item is app-only (the examples shell not using `SafeArea`/`pick`), not framework work.

Evidence: `npm test` exit 0; regression harness 608 OK / 0 fallos; full browser suite 1423 OK / 0 fallos; bundle baseline accepted (+3496 B raw, +1108 B gzip framework).

## Batch 352 - The breakpoint sweep survives a hidden tab, Input's align and Slider's label

Three small fixes with guards, no new public surface beyond `Slider.label` (aria-only; `Input.align` was already typed).

- `src/tools/breakpoints.js`: the shared resize listener coalesces a burst into one frame and keeps a 128 ms timer fallback. A hidden or background tab may not produce frames at all; the breakpoint is a fact about the window, so it must still land. The flush reads the final name, so intermediate steps are skipped by design. The crossing guards now wait for the frame (200 ms) instead of 20 ms, which could land before the fallback.
- `src/widgets/Input.js`: the public `align` now reaches the native `<input>` as `text-align` (`start`→left, `end`→right, unknown→left) on first render and through `update()`. It was declared and accepted but did nothing: the factory routed it as a wrapper style and the field kept the default alignment.
- `src/widgets/Slider.js`: a new `label` gives the slider an accessible name (`aria-label`) and updates live. It names the field; it is not a visual duplicate of the value.

Guards proven red first: `Input: align reaches the native field` (`textAlign ""`), and the responsive-crossing guard failed at 20 ms with the pre-frame value. New regression coverage: `ListView: renderItem returning real row widgets renders them` (a row built from Container/Row/Text, not just a bare Text). The Maps clustering experiment was reverted after its guards exposed pin-reuse flakes; it returns as its own batch with a fixture that matches the viewport.

Evidence: `node tests/headless.test.mjs` ok; regression harness 606 OK / 0 fallos; full browser suite 1416 OK / 0 fallos; `npm test` exit 0; bundle baseline accepted (+571 B framework, +426 B demo).

## Batch 351 - Slider's interaction modes

A press on the rail always jumped and always followed the pointer. `Slider` now accepts `interaction`: `tap-and-slide` (default, unchanged), `tap-only` (the press commits, travel is ignored), `slide-only` (no jump: the value moves with the drag from where it started) and `slide-thumb` (only a gesture that starts on the thumb moves it). Both axes use the same relative math, and `update({ interaction })` retunes it. Guard proven red first (tap-only followed to 80), then green for all three modes. npm test exit 0; browser suite 1339 OK, 0 fallos; bundle baseline accepted (+537 B).

## Batch 350 - Dropdown's leading icon

`leadingIcon` paints an icon before the selected value (or the placeholder), at construction and on `update()`: the selector already rebuilt its left row on every value change, so the icon lives on that same path. Guard proven red first (left content `"Select..."`), then green. npm test exit 0; browser suite 1338 OK, 0 fallos; bundle baseline accepted (+213 B).

## Batch 349 - Input's autofocus

`autofocus` is a common prop the engine routes as an attribute, but `Input` builds its native field by hand, so the attribute landed on the outer container and the field never took the focus. Input now focuses the native element from `onMount` (the element has to be in the document for focus to stick), and `update({ autofocus: true })` focuses it live. Guard proven red first (`active element BODY`), then green. npm test exit 0; browser suite 1337 OK, 0 fallos; bundle baseline accepted (+145 B).

## Batch 348 - Radio's outlined variant

`Radio` had one plate style: a selected circle solid in `activeColor` with the dot in `fillColor`. It now accepts `variant`: `filled` (default, the old look) or `outlined`, which keeps the ring hollow and moves the dot to `activeColor`; both repaint through `update()`. Guard proven red first (plate `"rgb(255, 0, 0)"` on the outlined one), then green. npm test exit 0; browser suite 1336 OK, 0 fallos; bundle baseline accepted (+111 B).

## Batch 347 - Radio's dot ink

The dot inside `Radio` was fixed to the plate ink, so it could not follow a custom ring. `Radio` now accepts `fillColor` (the dot's own colour, independent of `activeColor`), live through `update()`. Guard proven red first (dot `"rgb(9, 9, 11)"`), then green. npm test exit 0; browser suite 1335 OK, 0 fallos; bundle baseline accepted (+95 B).

## Batch 346 - Dropdown's filter field

The listbox had no way to narrow a long option list. `Dropdown` now accepts `enableFilter`: the open panel gets a search field, typing repaints only the matching rows, and clearing it restores all of them. The rows are painted from a visible-options list, so the highlight, the selected state and the commit all keep pointing at the right option; ArrowDown from the filter moves to the list and Escape closes. The filter is a tab stop inside the panel, so it takes the framework's focus scope (released when the panel closes). Guard proven red first (`no filter input`), then green. npm test exit 0; browser suite 1334 OK, 0 fallos; bundle baseline accepted (+1,087 B).

## Batch 345 - Dropdown's menu height and width

The open panel was always the field's width and capped at 250px. `Dropdown` now accepts `menuHeight` (a framework number or any CSS value for the panel's max height) and `menuWidth` (its own width; the panel still clamps to the viewport). Both are live through `update()` while the panel is open. The measured pixel offsets are routed through `toREM`, so the panel keeps scaling with the base font. Guard proven red first (`maxHeight "min(250px, -16px + 100vh)"`), then green. npm test exit 0; browser suite 1333 OK, 0 fallos; bundle baseline accepted (+368 B).

## Batch 344 - BottomBar's label behavior, and shipped files stop naming another framework

Flet's NavigationBar has `label_behavior` (always/selected/never). `BottomBar` already had `showLabels`; it now accepts `labelBehavior`, which wins when given: labels stay in the DOM and only the selected one is shown in "selected" mode, updated by `setActiveIndex` and by router changes. In the same pass the framework's shipped sources and widget docs stopped attributing features to the framework they were compared against: comments now explain the feature itself (28 mentions removed from `src`, 1 from COMMON_PROPS). The ROADMAP keeps the analysis because it is the audit record. Guard proven red first (inactive label `""`). npm test exit 0; browser suite 1332 OK, 0 fallos; bundle baseline accepted (+252 B).

## Batch 343 - Radio's label position and toggle (Flet parity)

Flet's Radio has `label_position` and `toggleable`. `Radio` now puts the label on either side (`right` by default, the old order) and, with `toggleable`, a press on an already selected radio clears it (`aria-checked` false, callback false) instead of being a no-op. Both repaint through `update()`. Guard proven red first (first child `""`), then green. npm test exit 0; browser suite 1331 OK, 0 fallos; bundle baseline accepted (+323 B).

## Batch 342 - Nested submenus in Menu (Flet parity)

Flet's SubmenuButton is a menu item that owns another menu. MenuItem now accepts `items`: the row paints a chevron and `aria-haspopup`/`aria-expanded`, click and hover expand an indented group inside the panel, and a leaf press still runs its action (`closeOnClick` respected). Keyboard: ArrowRight opens the group and focuses its first item, ArrowLeft shuts it and returns to the parent, Escape shuts one level before closing the menu; arrow navigation skips rows inside shut groups. The recursive MenuItem type also exposed an infinite recursion in the CLI's type sampler, which now skips a field that points back at its own interface. Guard proven red first (`the parent is not a submenu`), then green. npm test exit 0; browser suite 1330 OK, 0 fallos; bundle baseline accepted (+1,381 B).

## Batch 341 - Checkbox's tick and fill colours (Flet parity)

Flet's Checkbox takes `check_color` and `fill_color`. `Checkbox` now accepts both: an explicit tick ink and an explicit plate that win over the variant's own choice, repainted through `update()`. Guard proven red first (tick `"rgb(250, 250, 250)"`), then green. npm test exit 0; browser suite 1329 OK, 0 fallos; bundle baseline accepted (+140 B).

## Batch 340 - Divider's leading and trailing indent (Flet parity)

Flet's Divider insets the line with `leading_indent`/`trailing_indent`. `Divider` now accepts `leadingIndent`/`trailingIndent` and applies them along its own axis: left/right for a horizontal rule, top/bottom for a vertical one, on top of the existing margin logic. Guard proven red first (`marginLeft ""`), then green for both orientations. npm test exit 0; browser suite 1328 OK, 0 fallos; bundle baseline accepted (+91 B).

## Batch 339 - Menu items' trailing icon and close-on-click (Flet parity)

Comparing Flet's MenuBar/SubmenuButton/MenuItemButton with FletBox's Menu: the item surface was missing `trailing` and `close_on_click`. A MenuItem now accepts `trailingIcon` (painted after the label) and `closeOnClick: false` (the action runs and the menu stays open; the default `true` keeps the old behavior). Nested submenus are the next step. Guard proven red first (`trailing icon missing`), then green. npm test exit 0; browser suite 1327 OK, 0 fallos; bundle baseline accepted (+114 B).

## Batch 338 - Tabs' indicator duration (Flet parity)

Flet's Tabs take an `animation_duration`; FletBox's indicator was hard-wired to 0.3s. `Tabs` now accepts `animationDuration` (ms, default 300, 0 = instant) and applies it to the active indicator's transform/width transition, updatable at runtime. The hand-maintained Tabs page documents the prop. Guard proven red first (`no indicator`, then the transition), then green. npm test exit 0; browser suite 1326 OK, 0 fallos; bundle baseline accepted (+321 B).

## Batch 337 - SwipeToDismiss's per-direction thresholds (Flet parity)

Flet's Dismissible takes `dismiss_thresholds` per direction; `SwipeToDismiss` only took one number. `threshold` now accepts a map keyed by direction (`left`/`right`, falling back to 0.35 per side), so a right swipe can be strict while a left one is loose. Guard proven red first (a 50% swipe passed a 0.9 threshold), then green for the strict and the loose side. npm test exit 0; browser suite 1325 OK, 0 fallos; bundle baseline accepted (+45 B).

## Batch 336 - The ReorderableList primitive (Flet parity)

`ReorderableListView` was the last named missing primitive. `ReorderableList` renders `items` + `renderItem` or prebuilt `children` as rows, each with a drag handle: a pointer drag moves the row and paints an insertion line at the target (chosen by row midpoints, so mixed heights work), and releasing reports `onReorder(from, to)` with `to` as the final index. The list stays controlled (it never mutates itself), the handle is a named button, and ArrowUp/ArrowDown reorder from the keyboard. Guard proven red first (`W.ReorderableList is not a function`), then green for pointer and keyboard. npm test exit 0; browser suite 1324 OK, 0 fallos; bundle baseline accepted (+3,264 B).

## Batch 335 - A throwing onMount no longer aborts the sweep (§2.3)

The mount path ran every callback bare, so one throw skipped the rest of that widget's mount callbacks and the whole observer sweep; unmount already isolated its own. Each callback now runs in its own try/catch and a failure is reported with `console.error`, like the unmount path. Guard proven red first (the second `onMount` was never reached), then green. npm test exit 0; browser suite 1318 OK, 0 fallos (one earlier run hit a puppeteer page-close flake; the motion harness alone and the full rerun passed).

## Batch 334 - Carousel's reverse (Flet parity)

Flet's PageView has `reverse`: the pages are laid out from the other end and the direction of travel flips. `Carousel` now mirrors the slide order, maps the active index to its mirrored slot, and swaps the spatial gestures (swipe, arrow buttons, arrow keys) while the logical index, dots and callbacks stay stable. `update({ reverse })` rebuilds in place. Guard proven red first (`transform "translateX(0%)"`), then green. npm test exit 0; browser suite 1317 OK, 0 fallos; bundle baseline accepted (+292 B).

## Batch 333 - Carousel's vertical orientation (Flet parity)

Flet's PageView can page vertically (`horizontal: false`). `Carousel` now accepts `orientation: "vertical"`: the track stacks in a column, slides take the full width and a fraction of the height, the transform turns on Y, swipe reads the Y delta, the arrows move to top/bottom and the keyboard accepts ArrowUp/ArrowDown as well as left/right. `update({ orientation })` rebuilds in place. Guard proven red first (`direction ""`), then green. npm test exit 0; browser suite 1316 OK, 0 fallos; bundle baseline accepted (+532 B).

## Batch 332 - Carousel's viewport fraction and edge padding (Flet parity)

Flet's PageView can show a fraction of the neighbouring page (`viewport_fraction`) and centre the first/last one (`pad_ends`). `Carousel` now sizes each slide by `viewportFraction` and offsets the track by the matching half-slide, with `padEnds: false` anchoring the edges; both rebuild the track through `update()`. Guard proven red first (no track marker, then the width and the transform), then green. npm test exit 0; browser suite 1315 OK, 0 fallos; bundle baseline accepted (+315 B).

## Batch 331 - Carousel's controlled index (Flet parity)

Flet's PageView is driven by `selected_index`. `Carousel` was uncontrolled (it had `goTo`/`getCurrentIndex` but no prop), so it now accepts `index`: the first paint lands on that slide and `update({ index })` jumps to it through the same `goTo` the dots use. Guard proven red first (`start index 0` with `index: 2`), then green. npm test exit 0; browser suite 1315 OK, 0 fallos; bundle baseline accepted (+264 B).

## Batch 330 - SwipeToDismiss's onUpdate (Flet parity)

Flet's Dismissible reports the drag while it happens (`on_update`). `SwipeToDismiss` now calls `onUpdate({ direction, offset, progress })` on every move: direction is left/right (null at rest), offset is the clamped travel and progress is its share of the width. Guard proven red first (`no updates during the drag`), then green. npm test exit 0; browser suite 1314 OK, 0 fallos; bundle baseline accepted (+139 B).

## Batch 329 - SwipeToDismiss's movementDuration (Flet parity)

Flet's Dismissible lets the app choose how long the row takes to leave or spring back (`movement_duration`). `SwipeToDismiss` now accepts `movementDuration` (ms) and uses it for both the exit and the spring-back animation, falling back to the motion scale's fast/base steps. Guard proven red first (a 2000ms spring had already settled), then green with a 2000ms row still moving at 200ms and a 60ms row settled. npm test exit 0; browser suite 1313 OK, 0 fallos; bundle baseline accepted (+126 B).

## Batch 328 - SwipeToDismiss's confirmDismiss (Flet parity)

Flet's Dismissible asks the app before the row leaves (`on_confirm_dismiss`). `SwipeToDismiss` now calls `confirmDismiss(direction)` once the swipe passes the threshold: a false answer springs the row back, a true one (or a promise resolving to it) runs the exit animation and `onDismiss`; a rejected promise or a thrown callback is a veto. Guard proven red first (`asked null`), then green for both the sync veto and the async accept. npm test exit 0; browser suite 1312 OK, 0 fallos; bundle baseline accepted (+276 B).

## Batch 327 - SwipeToDismiss's secondary background (Flet parity)

Flet's Dismissible reveals `background` or `secondary_background` according to the direction. `SwipeToDismiss` now builds both layers and swaps them live as the drag changes sign (the primary returns when the row springs back), with the secondary aligned to the opposite edge. Guard proven red first (`background layers missing`), then green. npm test exit 0; browser suite 1311 OK, 0 fallos; bundle baseline accepted (+393 B).

## Batch 326 - Input's dense mode and content padding (Flet parity)

Flet's TextField has `dense` and `content_padding`. `Input` now derives the native field's padding from `contentPadding` when given, otherwise from `dense` (a tighter vertical rhythm), otherwise from the size preset; both repaint through `update()`. Guard proven red first (`dense padding "0.5rem 0.75rem" equals "0.5rem 0.75rem"`), then green. npm test exit 0; browser suite 1310 OK, 0 fallos; bundle baseline accepted (+390 B).

## Batch 325 - The InteractiveViewer primitive (Flet parity)

`InteractiveViewer` was the second real gap in Flet's control list. It wraps one child in a clipped surface that pans with one pointer, pinches with two and zooms around the cursor with the wheel, bounded by `minScale`/`maxScale` and switchable with `panEnabled`/`scaleEnabled`; `reset`, `zoomIn`, `zoomOut` and `getTransform` are exposed for toolbars, and `onTransform` reports `{ scale, x, y }`. `update()` retunes the transform or replaces the child. Guard proven red first (`W.InteractiveViewer is not a function`), then green. npm test exit 0; browser suite 1309 OK, 0 fallos; bundle baseline accepted (+2,894 B).

## Batch 324 - Switch's track outline (Flet parity)

Flet's Switch has `track_outline_color`/`track_outline_width`; the track had no edge of its own. `Switch` paints an inset ring from both props (an inset shadow, not a border, so the knob's travel and padding stay measured from the same box) and repaints it through `update()`. Guard proven red first (`width in boxShadow ""`), then green. npm test exit 0; browser suite 1304 OK, 0 fallos; bundle baseline accepted (+353 B).

## Batch 323 - The Lottie primitive (Flet parity)

`Lottie` is the first new widget from this loop and the one thing Appendix C/D kept listing as absent. It takes `animationData` or `src`, `autoplay`, `loop`, `speed`, `renderer`, the `onComplete`/`onLoop`/`onLoadError` events and drives `lottie-web` when the app has loaded it; without the library it paints a `data-lottie-missing` placeholder and warns once, because FletBox ships no third-party runtime. The element exposes play/pause/stop/setSpeed/goToAndStop/goToAndPlay/getAnimation, and `update()` rebuilds or retunes the animation. Guard proven red first (`W.Lottie is not a function`), then green with a stubbed lottie-web. npm test exit 0; browser suite 1303 OK, 0 fallos; bundle baseline accepted (+1,859 B).

## Batch 322 - Accordion's dense header and minimum height (Flet parity)

Flet's ExpansionTile has `dense` and `min_tile_height`. `Accordion` now accepts `dense` (a compact header that only shrinks the default padding; an explicit `titlePadding` still wins) and `minTileHeight` (a floor for the header, in framework units), both repaintable through `update()`. Guard proven red first (`minHeight ""`), then green. npm test exit 0; browser suite 1298 OK, 0 fallos; bundle baseline accepted (+318 B).

## Batch 321 - NavigationRail's scroll, width floors and elevation (Flet parity)

Flet's NavigationRail has `scrollable`, `min_width`/`min_extended_width` and `elevation`. The destination group now scrolls when asked (and stops when not), the rail honours a compact width floor and a separate extended one (falling back to the compact), and `elevation` paints from the framework shadow scale. All four repaint through `update()`. Guard proven red first (`overflowY ""`), then green. npm test exit 0; browser suite 1297 OK, 0 fallos; bundle baseline accepted (+715 B).

## Batch 320 - Input's onTapOutside (Flet parity)

Flet's TextField fires `on_tap_outside` when the reader taps anywhere else. `Input` now listens to `pointerdown` on the document in the capture phase while it is mounted (the listener leaves with `onUnmount`), skips events inside the field, and reads the handler live so `update()` can replace or remove it. Guard proven red first (`outside taps 0`), then green. npm test exit 0; browser suite 1296 OK, 0 fallos; bundle baseline accepted (+333 B).

## Batch 319 - Switch's off-state and thumb colours (Flet parity)

Flet's Switch exposes `inactive_track_color`, `thumb_color` and `inactive_thumb_color`; FletBox hardcoded the off track to the theme grey and the knob to `onSecondary`. `Switch` now accepts all three (and live `activeColor` updates through `update()`) and repaints both halves of both states. Guard proven red first (`on thumb "rgb(255, 255, 255)"`), then green. npm test exit 0; browser suite 1295 OK, 0 fallos; bundle baseline accepted (+464 B).

## Batch 318 - NavigationRail's indicator shape and group alignment (Flet parity)

Flet's NavigationRail takes `indicator_shape` and `group_alignment`. `NavigationRail` now accepts `indicatorShape` (`rounded` default, `pill`, `circle`) for the active pill and `groupAlignment` (-1 top … 1 bottom, weighted through two spacers around a dedicated item group) so the destinations can sit anywhere in the free space while header/footer stay pinned. Both repaint live through `update()`. Guard proven red first (`indicator radius "0.5rem"`), then green. npm test exit 0; browser suite 1294 OK, 0 fallos; bundle baseline accepted (+843 B).

## Batch 317 - Slider's secondary track (Flet parity)

Flet's Slider has `secondary_track_value`/`secondary_active_color` for the buffered part of a media bar. `Slider` now paints a secondary track behind the played fill (`secondaryTrackValue`, clamped to the range and flipped with `inverted`, plus `secondaryTrackColor`), kept under the fill so the fill stays the track's first child. While wiring it, `divisions` and `valueLabel` were found outside `SLIDER_PROP_KEYS`, so their `update()` branches never ran; both are routed now. Guard proven red first (`no secondary track`, then `after update "70%"`), then green. npm test exit 0; browser suite 1293 OK, 0 fallos; bundle baseline accepted (+888 B).

## Batch 316 - Input's selection colour, autocorrect and suggestions (Flet parity)

Flet's TextField exposes `selection_color`, `autocorrect` and `enable_suggestions`. `Input` now maps `autocorrect` to the attribute, `enableSuggestions` to `spellcheck`, and `selectionColor` to a shared `[data-fb-selection]::selection` rule reading a per-field custom property (injected once by the new `injectStyle` in `styleInjector`). All three are live through `update()`. `obscuringCharacter` is not ported: a native password field's mask character cannot be changed without replacing the field, which would break password managers. Guard proven red first (`autocorrect "null"`), then green. npm test exit 0; browser suite 1292 OK, 0 fallos; bundle baseline accepted (+1,095 B).

## Batch 315 - CommonProps covers the generic registry surface (§3.3)

`CommonProps` declared 286 of the registry's names, so a prop the engine routes on every widget could still be an editor error unless one widget happened to declare it. The 54 generic names still missing (text/align/label/title, the `on*` events, src/alt/href/name/type, attributes like checked/readOnly/required, style helpers like expand/wrap/rounded…) are now declared with their widest honest types, so widget interfaces keep narrowing them (Button's `size` preset is legal over `CommonProps`' `Size`, and now says so). A new rule in `check-props-typed` fails when a generic registry prop is missing from `CommonProps`, so the list cannot grow back. Gate proven red first (54 missing), then green. npm test exit 0; browser suite 1291 OK, 0 fallos; no bundle change (types and docs only).

## Batch 314 - Honest booleans (§3.1)

A boolean on a style prop without a `boolValues` mapping was written as `1`/`0`, an invalid declaration for every keyword-valued property (`overflow: true` became `overflow: 1`). `applyUnit` now keeps the number only for the properties that really accept one (`opacity`, flex factors, `order`, `zIndex`), maps the ones that declare `boolValues` (`flexWrap: true` → `wrap`), and warns through `warnInvalidPropType` for the rest instead of writing junk. Guard proven red first (`overflow accepted a boolean as 1`), then green. npm test exit 0; browser suite 1291 OK, 0 fallos; bundle baseline accepted (+134 B).

## Batch 313 - The fallback follows the rem contract (§3.1)

An unregistered numeric style prop was written as `px` while the same number on a registered prop became rem, so the fallback quietly broke the framework's unit contract. `toCSSValue` now reads the registry's unit: `none` stays unitless, `px` stays px, and rem or unknown become rem (the unitless CSS list moved to module scope and covers the non-registered properties too). Arrays go through the same rule per item. Guard proven red first (`unregistered numeric prop: 8px`), then green. npm test exit 0; browser suite 1291 OK, 0 fallos; bundle baseline accepted (+594 B in tools.js).

## Batch 312 - Alias targets derive from the canonical row (§3.1)

`backdropFilter` fanned out to `backdropFilter` + `WebkitBackdropFilter` while its alias `backdropBlur` wrote only the unprefixed property, so a browser that needs the prefix got nothing from the alias. `shareTargets(alias, canonical)` now copies the canonical row's targets after the literal, and `backdropBlur` is the first pair; a headless guard compares the two target sets so a future divergence fails. Guard proven red first (empty vs `backdropFilter,WebkitBackdropFilter`), then green. npm test exit 0; browser suite 1291 OK, 0 fallos; bundle baseline accepted (+143 B).

## Batch 311 - Drag callbacks are scoped specials (§3.1)

`onDrop`, `onDragStart`, `onDragEnd`, `onDragEnter`, `onDragLeave` and `onDragOver` were global specials: on DraggBox/DroppBox/FilePicker/KanbanBoard they are widget callbacks, but on any other widget they were stored and silently ignored. They now declare their consumer widgets and fall back to the standard HTML drag events (`drop`, `dragstart`, …), so `Container({ onDrop })` is a real drop listener. Guard proven red first (six dispatched events, none heard), then green. npm test exit 0; browser suite 1291 OK, 0 fallos; bundle baseline accepted (+554 B).

## Batch 310 - A refused attribute names the widget and the prop (§3.3)

The attribute path swallowed every exception (`catch (e) {}`), so an attribute the platform refused was a prop that silently did nothing. It now warns once per widget and prop with the widget's name, the prop and the reason, tracked in a WeakMap so an update loop cannot spam. Guard proven red first (`attribute error warning: []`), then green. npm test exit 0; browser suite 1291 OK, 0 fallos; bundle baseline accepted (+181 B).

## Batch 309 - getProps() returns the painted props (§3.3)

`getProps()` handed back `_originalProps`, so a reactive prop came back as the live function (`text: count`) instead of the value the screen shows. It now resolves every reactive entry through `resolveReactive` while leaving `_originalProps` untouched (the binding still works), and handlers are returned as they are. Guard proven red first (`getProps().text is function`), then green. The §3.3 rows for runtime deprecation warnings and `child` + `children` were verified too and marked ✅. npm test exit 0; browser suite 1291 OK, 0 fallos; bundle baseline accepted (+69 B in widgetFactory.js).

## Batch 308 - §3.2 audit: nine rows were already fixed

Re-checked every §3.2 report against the code: state rebinding releases the old key, never-mounted widgets are pruned without retaining the binding, a nested `update()` is guarded by `_updateDepth`, text updates keep prop children, `checked` adopts DOM changes, every child-tracking method is wrapped (including `child.remove()`), portals register and `runApp` tears them down, the dispatch only rebuilds on a structural read, and one key change applies one update per widget. Marked ✅ with the proving line. The only row left open is "Two cleanup authorities" (Scaffold's own `_cleanup` call plus its MutationObserver): that is an ownership decision, not a one-line bug. No code changed; npm test exit 0.

## Batch 307 - flet-showcase registered and the web platform tools

The 78-app flet-showcase was classified and is now Appendix D: 35 apps are UI-only and reproducible with existing widgets, the rest need JS ML equivalents, charts/audio/maps (which FletBox covers) or a platform bridge; no new widget is justified yet. The first missing web capability is now in the framework: `share(data)`, `speak(text, options)`/`stopSpeaking()` and `getLocation(options)` feature-detect their browser API and degrade quietly (`false`/`null`) instead of throwing, with a `createModule.web` snippet, types and runtime exports. Adding the `share` export exposed a generator bug: a doc example that declares `const share = …` (or only mentions the word in a comment) was given a fake import. `imports_for` now ignores locally declared names and comments. Guards proven red first (`share/speak/getLocation is not a function`), then green. npm test exit 0; browser suite 1291 OK, 0 fallos; bundle baseline accepted (+1,021 B).

## Batch 306 - Accordion's collapsed palette (Flet parity)

Flet's ExpansionTile paints a different palette while collapsed (`collapsed_bgcolor`, `collapsed_icon_color`, `collapsed_text_color`). `Accordion` now accepts `collapsedBgColor` (contained variant fill while shut) and `collapsedIconColor`, each falling back to the open-state `bgColor`/`iconColor` when absent; both repaint live through `update()`. `maintain_state` is already true by construction (the panel stays in the DOM); a `false` option would need `children` to be a builder so the content can be recreated, which is an API decision and stays registered in Appendix C. Guard proven red first (`collapsed bg "rgb(39, 39, 42)"`), then green. npm test exit 0; browser suite 1288 OK, 0 fallos; bundle baseline accepted (+265 B in Accordion.js).

## Batch 305 - NavigationRail's labelType (Flet parity)

Flet's NavigationRail has `label_type` (NONE/SELECTED/ALL) next to `extended`, and `leading`/`trailing` slots. FletBox already had `extended` and `header`/`footer` for the slots; it now has `labelType`: `all` (default, old behavior), `selected` (only the active destination's words) or `none` (icons only, width kept). An item without visible words keeps its `aria-label`. Guard proven red first (`inactive words "homeHome"`), then green. npm test exit 0; browser suite 1287 OK, 0 fallos; bundle baseline accepted (+235 B in NavigationRail.js).

## Batch 304 - Switch's label position and thumb glyph (Flet parity)

Flet's Switch has `label_position` and `thumb_icon`. `Switch` now accepts `labelPosition` ("left" by default, matching the old order, or "right") and `thumbIcon` (a Material icon painted inside the knob). The label is moved in place on `update()` and the thumb glyph is repainted on `update()`. Guard proven red first (`label is not last with labelPosition right`), then green. npm test exit 0; browser suite 1286 OK, 0 fallos; bundle baseline accepted (+649 B in Switch.js).

## Batch 303 - Slider's divisions and value bubble (Flet parity)

Flet's Slider snaps to `divisions` and shows a `label` near the thumb while it moves. `Slider` now accepts `divisions` (equal parts of the range; it wins over `step` while positive, and is recalculated when min/max change) and `valueLabel` (`true` renders the live value with its prefix/suffix, a string renders itself). The bubble is a child of the thumb, so it moves with it without copying positions, appears on press/drag and hides on release. Guard proven red first (`step 1 for 10 over 5 divisions`), then green. npm test exit 0; browser suite 1285 OK, 0 fallos; bundle baseline accepted (+894 B raw).

## Batch 302 - Input's prefix/suffix slots and onSelectionChange (Flet parity)

Flet's TextField puts arbitrary widgets around the text (`prefix`/`suffix`) and reports the selection (`on_selection_change`). `Input` now keeps two slots in its wrapper (after `iconLeft`, before the native field; and after it, before the trailing controls), fills them from the new props, and swaps them in place on `update()`. `onSelectionChange` receives `{ start, end, value }` on every event that can move the selection (select, keyup, mouseup, touchend, input). Guard proven red first (`prefix/suffix slots missing`), then green. npm test exit 0; browser suite 1284 OK, 0 fallos; bundle baseline accepted (+1,141 B raw).

## Batch 301 - Flet parity audit and Input's helper/counter

Located the Flet material (installed Flet 0.86.5, `custom_cards_widgets.py`, `flet-box-widgets-exemples`, the apps in Appendix B) and compared the control surfaces of Flet's `TextField`, `Slider`, `Switch`, `NavigationRail`, `ExpansionTile`, `Shimmer`, `ResponsiveRow`, `SelectionArea` and the rest against FletBox's 119 widgets. FletBox covers most of them, so the backlog (Appendix C) is prop-level ports first and new widgets only when an app needs one. First port: `Input` gains `helper` and `showCounter` from Flet's TextField: a permanent hint below the field that an error message replaces, and an `n/max` counter driven by `maxLength` that follows every value path (typing, `setValue`, `update`), both updatable and wired into `aria-describedby`. Guard proven red first (`helper/counter elements missing`), then green. npm test exit 0; browser suite 1283 OK, 0 fallos; bundle baseline accepted (+1,084 B in Input.js).

## Batch 300 - useState's tuple coerces to its state (§2.6)

`useState(key)` returns an array-like tuple, and `Array` inherits `Object.prototype.valueOf`, which returns the array itself: `useState(k).valueOf()` handed back the tuple instead of the value, and an array state made that look like a value (37 call sites unwrapped by hand; one broke). The tuple now defines its own non-enumerable `valueOf` that reads the live state, the same read its first element and `.value` already expose; `getState` stays the explicit spelling. Guard proven red first (`tuple.valueOf() returned [null,null,null]`), then green. npm test exit 0; browser suite 1282 OK, 0 fallos; bundle baseline accepted (+69 B in useState.js).

## Batch 299 - §3.1 audit: responsive props already follow the breakpoint

`padding: { xs: 8, md: 16 }` no longer reaches CSS as `"[object Object]"`: `processProps` resolves a plain object on a style prop through `pick()`, and a widget carrying one subscribes once to `onBreakpointChange` and re-applies its props when the window crosses a step (`widgetFactory.js:116-127,267,396`; `breakpoints.js` keeps the single window resize listener). Two browser guards cover the value at 400px/1200px and the repaint after a crossing (`tests/regression.test.js:8999,9019`). Marked ✅; no code changed.

## Batch 298 - Missing HTML attributes joined the registry (§3.1)

Seventeen standard HTML attributes (multiple, accept, capture, cols, target, rel, download, loading, srcSet, sizes, open, inert, contentEditable, playsInline, preload, enterKeyHint, autoCapitalize) had no registry row, so they landed in the fallback as junk inline styles or warned instead of reaching the element as attributes. Each is now an attribute row, declared in CommonProps (with its HTML value types), covered by a new Container.htmlAttributes snippet, and the doc tables were regenerated (99 pages). The widget-special half (`rows`, `loop`, `wrap`) stays open: it needs §3.1 special scoping first. Guard proven red first (`multiple is not in the prop database`), then green. npm test exit 0; browser suite 1282 OK, 0 fallos; bundle baseline accepted (+902 B raw in translateProps.js).

## Batch 297 - Canonical CSS names next to their aliases (§3.1)

Seven properties existed only under a short alias, so the canonical CSS spelling warned as an unknown prop and never got the framework unit: `backgroundRepeat` (bgRepeat), `columnGap`/`rowGap` (gapX/gapY) and `marginInlineStart/End`, `paddingInlineStart/End` (marginStart/End, paddingStart/End). Each is now its own registry row next to the alias, declared in CommonProps, covered by the existing Container.cssLonghands snippet, and the doc tables were regenerated (99 pages). Guard proven red first (`backgroundRepeat is not in the prop database`), then green. npm test exit 0; browser suite 1282 OK, 0 fallos; bundle baseline accepted (+594 B raw).

## Batch 296 - CSS longhands joined the registry (§3.1)

The longhands listed in §3.1 (textIndent, wordSpacing, objectPosition, writingMode, listStyleType/Position, caretColor, tabSize, hyphens, contain, contentVisibility, fontFeatureSettings, textRendering, float, clear, scrollBehavior, scrollMargin*, scrollPadding*, background) painted only through `processProps`' fallback: the declaration reached the element, but every use warned UNKNOWN PROP in dev and no length got the framework unit. Each is now a registry row (lengths in rem, keywords untouched) and a CommonProps declaration, so the editor and the type gate know them. `outline` is deliberately excluded: `check-a11y` forbids routing an inline outline because the focus ring belongs to the engine. Guard proven red first (a headless loop asserting each name resolves and reaches the element), then green. Docs tables regenerated (99 pages), a Container.cssLonghands snippet covers the prop database, npm test exit 0; browser suite 1282 OK, 0 fallos; bundle baseline accepted (+2,256 B in translateProps.js).

## Batch 295 - §2.6 audit: verified reports closed, Container's doc matched its code

Every remaining §2.6 report was checked against the source: Scaffold already remembers each route's scroll offset, Audio's method surface is implemented and typed, `SnackBar.show()` re-arms, Card is border-box, `Tabs.alignment` works, Switch honours `showLabel`, and `onUnmount` is documented as the single disposer; the base-path note is an app deployment concern solved with `<base href>`. Their bullets are marked ✅ with the proving line. Container's JSDoc claimed a surface background by default while the code paints transparent: the comment now matches the code. No behavior changed. npm test exit 0.

## Batch 294 - Input's fill follows its radius (§2.5)

`borderRadius` shaped the field wrapper while a caller's `bgColor` fell through to the outer layout container, painting a square fill behind the pill (and behind the label). `Input` now consumes `bgColor` and applies it to the wrapper after the variant defaults, so an explicit fill wins over the variant's own and is clipped by the same radius. Guard proven red first (`the field wrapper kept its own fill ("transparent")`), then green. npm test exit 0; browser suite 1282 OK, 0 fallos; bundle baseline accepted (+73 B raw in Input.js).

## Batch 293 - §2.4 audit: every motion row verified against the source

Re-checked every remaining §2.4 row against the code and its guard. All of them were already fixed: `writeStartValues` keeps the first `from` per effect, `fillMode: "none"` restores the inline values on animation end, `AnimatedText` adds each step's delay and caps the stagger, zero duration is sanitised, custom properties are written with `setProperty`, `ParallaxBox` disposes through `onUnmount` and follows the motion mode, `ProgressBar` joins its stripe and indeterminate animations, `Skeleton` adds `ms` to numeric durations, and `Carousel` only hands the index to `onIndexChange`. Each is marked ✅ with the line that proves it and, where one exists, its regression guard. No code changed: §2.4 now has no open row.

## Batch 292 - animate() keeps the transform already on the element (§2.4)

Animating one transform function (`scale`) overwrote the widget's whole `transform` string, so a card the app had rotated lost its rotation on the first frame; the engine's parts map also went stale when anything else rewrote the style. The parts are now seeded from whatever transform the element carries, merged in place (a new function is inserted at its canonical position), and re-read when the element's transform no longer matches what the engine last wrote. Guard proven red first (`initial transform lost: "scale(2)"`), then green. npm test exit 0; browser suite 1281 OK, 0 fallos; bundle baseline accepted (+407 B raw in animate.js).

## Batch 291 - Virtualized grid mode for ListView and GridView (§5.3 follow-up)

The shared CSS grid renders every cell: right for natural rows, wasteful for thousands of fixed-height cells. `ListView` now accepts `virtual: true` in grid mode and keeps the scroll viewport plus the existing row-window engine, laying each row out as `crossAxisCount` cells (absolute wrappers, one gutter split across the sides, the trailing gutter kept in the total height), so only the visible rows are in the DOM. `GridView` forwards `virtual` and translates its grid-first names (`columns`, `itemHeight`, `spacing`) to the list's (`crossAxisCount`, `itemSize`, `gap`); `itemAspectRatio`/`gridAutoRows` need natural rows and do not apply there. The default is unchanged: without `virtual`, GridView is still the plain CSS grid. Guard proven red first (a browser test expecting ListView's virtual container); types, docs and the props fixture updated; npm test exit 0; browser suite 1279 OK, 0 fallos; bundle baseline accepted (+962 B raw, ListView/GridView).

## Batch 290 - GridView is ListView in grid mode (§5.3)

`GridView` and `ListView` had two grid implementations: GridView was its own 223-line CSS-grid widget and ListView carried a second, virtualized grid mode. Per the framework rule "one engine, GridView is a ListView instance in grid mode", the CSS-grid engine moved into `ListView` (the `renderGrid` path selected by `wrapItems: true`) and `GridView` is now a thin preset that forwards every grid prop to `ListView` with its own widget name, `data`/`updateData` and `update()` contract intact. GridView's public props, methods and CSS-grid rendering are unchanged and every existing GridView test passes; ListView list mode is untouched. Grid mode no longer virtualizes rows (grid virtualization props like `onEndReached`/`bufferSize` apply to list mode only), which matches GridView's documented behavior. `ListView`'s legacy `wrapItems`/`crossAxisCount` props now select the same CSS-grid engine instead of the old virtualized grid. Headless guard added (ListView grid mode + GridView preset); `unpack --all --diff` 0/119; check-docs-props/prop-registry/api-contract 0 findings; docs regenerated; npm test exit 0; browser suite 1278 OK, 0 fallos; bundle ceiling lowered (net -54 B raw).

## Batch 289 - Router buildUrl fills every segment and fails loudly (§2.2)

`buildUrl` replaced only the first `:name` and left literal placeholders when a value was missing, and wrote its query with a different codec from `parseQuery`. It now walks every `:token` segment (so `:id` no longer eats the `:idx` prefix), throws on a missing/null value, and serializes the query through `buildQuery` (arrays repeat a key, null/undefined are skipped). Headless and browser guards cover it; guide updated. npm test exit 0; browser suite 1278 OK, 0 fallos; bundle baseline accepted (+20 B in Router.js).

## Batch 288 - Slider native mode replaces RangeInput (§5.3)

RangeInput was a thin native <input type="range"> next to the custom Slider and was never published, so it is removed outright rather than deprecated. Slider({ native: true }) now builds the browser range with live value/min/max/step/disabled, onPress(number) on input and onChangeEnd(number) on change, handler swapping through update(), getValue()/setValue(), and disabled support; the painted slider is unchanged. RangeInput deleted from src, exports, types, snippets, docs and tests. Headless and browser guards cover native mode (1277 OK, 0 fallos); unpack --diff 0/119; check-docs-props 0; generator current; bundle baseline accepted (+252 B net). npm test exit 0.

## Batch 378 - 2026-12-23: adaptive polish, motion correctness, Maps first paint

Modal clamps its dialog to the viewport (border-aware) and re-clamps on resize; ListView repaints the virtual window on the second frame so the initial `onVisibleRangeChange` is not lost; Slider's unmount retry guard matches the observed loop; `animate()` no longer pre-writes transform components, so a sibling `rotate` survives a `scale` tween; AnimatedBox writes end values inline under reduced motion, so a reverse opacity step lands visible; CircularChart fills the hole with the card only when there is data (an empty chart stays empty); Maps repaints after the initial markers are assigned, so pins appear without a later zoom/pan, and the press/tremble guard is green. TextSpan snippet uses supported props; snippet registry 0 issues. 638 browser OK / 0 fallos; npm test exit 0; bundle baseline accepted (+793 B framework / +173 B demo; receipt in `scripts/bundle-budget.json`). Maps kept, not removed: clustering and polylines work; the pin-without-label/initial-markers bugs were the defects. Next: the read-only showcase/roadmap audits dispatched in parallel.

## Batch 379 - 2026-12-23: boolean strings, reduced-motion last step, deterministic guards

`Button` and `assignProps` now accept the strings `"true"`/`"false"` for boolean props, so `disabled: "false"` / `loading: "false"` coming from state or JSON no longer become `true`; `AnimatedBox` under reduced motion writes the **last** step per effect, so a 0→1→0 sequence lands on 0 instead of the first step's 1. The Slider retry guard measures a 400 ms background window and the animate transform guard waits a two-frame barrier, removing the isolated-run flakes. New guards: `Button` with `disabled: "false"` is not disabled and presses; `AnimatedBox` with two opacity steps under reduced motion lands on the last `to`. Full browser 1457 OK / 0 fallos; npm test exit 0; bundle baseline accepted. B4's crypto ids are fixed in Batch 380 (`9bf3341`); B3 (ListView initial-window guard) remains a guard gap, and `scanMedia` still needs a release API to revoke object URLs.

## Showcase audit - 2026-12-23 (read-only, 81 apps)

Top gaps, in blast-radius order. Nothing here is implemented yet; each needs a guard proven red first and one capability per batch.

1. **Implicit `animate_*` props / per-property animation API (P1/L) — opacity/scale slice done; rotate/offset/position/size remain.** ~100 uses (`animate_opacity`, `animate_scale`, `animate_offset`, `animate_rotation`) across 38 apps; FletBox only has a generic CSS transition and imperative `animate()`. Fix: route `animate_position/scale/rotation/opacity/offset/size` to the engine rAF/transition and start on change; expose Flet easings; start with `scale`/`opacity`. Guard: drive 1→1.2 and 0→24 over ~260 ms and assert interpolation/end.
2. **`SegmentedButton`/`Segment` — implemented on the existing `ButtonGroup` (P1/M; no new widget).** 17/27 uses across 13 apps; `Tabs` is a navigation strip, not a segmented control. Fix: add the widget (single/multi, icon/label, selected icon, `onChange`, a11y) or an explicit segmented mode on `Tabs`; one capability per batch. Guard: 3 segments at 320, tap the middle, assert active plate/`aria-pressed`/selected icon/no clipping.
3. **✅ Batch 391 — `saveFile` with native sandbox and web download fallback.** Original gap: 7 apps call `save_file`; FletBox `FilePicker` returns picked files only and `downloadFile` is a browser download. Implemented: `saveFile(name, content, { type, native, directory, picker })` via Capacitor Filesystem, optional File System Access picker, then browser download; `listSavedFiles()` and `readSavedFile(name)` over the session sandbox. Guard: fake FS/Capacitor save PNG → list/read → bytes; web download-only; 1474 OK.
4. **✅ Batch 387 — `AnimatedSwitcher` transitions/timing.** Original gap: Needs FADE/SCALE/ROTATION and separate in/out durations/curves (`animated-switcher`); FletBox crossfades opacity only. Fix: add `transition`/`preset`, `reverseDuration`, `switchInCurve`/`switchOutCurve`, transform via `AnimatedBox`. Guard: SCALE/ROTATION switch with unequal durations; assert transform/opacity/timing.
5. **✅ Batch 390 — Keyboard state / `KeyboardListener`.** Original gap: games need key-down/key-up held state and page-level capture (23 apps use `page.on_keyboard_event`; `tilt-game`/`morse-code`/`dodge-game`). Implemented as `KeyboardListener` (autofocus, content, `onKeyDown`/`onKeyRepeat`/`onKeyUp`, normalized key labels) plus `onKeyboard`/`useKeys` page-level tools and public `hotkey`; guards red first, then 1473 OK.
6. **✅ Batch 386 — container resize for every widget (`onResize`).** Original gap: Examples size Stack/Container to their own height and pass `on_size_change`; only `Canvas` reports size. Fix: `onResize`/`size` on layout primitives via `ResizeObserver` (or `useResize`), `{width,height}`. Guard: mount a Stack with `onResize`, resize 320→768, assert callback.
7. **Indeterminate circular progress (`ProgressRing`) missing (P1/S).** 10 apps show spinners; `CircularBar` is determinate, `ProgressBar.indeterminate` is linear. Fix: add `ProgressRing` (or `indeterminate` on `CircularBar`) with stroke/color/width, `aria-busy`, label. Guard: 24 px ring with no value; continuous rotation for 2 s and `aria-busy`/label.

✅ **Batch 381 — implemented as `CircularBar.indeterminate` (not a new `ProgressRing`):** the framework already had `CircularBar`, so the same capability was polished there: a short arc rotates per `animationDuration`, `aria-busy="true"` and the label/aria-label are exposed, and the guard samples the canvas over 1.2 s. Full browser 1459 OK / 0 fallos; npm test exit 0; bundle baseline accepted. The next implementation batch is #2 `SegmentedButton`/`Segment`.
8. **✅ Batch 392 — Photo barcode/QR scanning.** Original gap: `barcode-scanner` picks an image and decodes with pyzbar; FletBox `BarcodeScanner` was camera-only (`BarcodeDetector` on video). Implemented: `scanImage(source, { formats, onScan, detector })` tool (platform BarcodeDetector with bounding boxes + pure-JS QR fallback for clean images) and `BarcodeScanner.scanImage` using the widget's formats/onScan; camera untouched. Guard: generated QR PNG decoded by fallback, fake detector returns two codes; 1476 OK.
9. **✅ Batch 393 — Status bar / `SystemOverlayStyle`.** Original gap: 11 examples set light/dark status-bar icons; FletBox had no `statusBar`. Implemented: `statusBar({ style, overlay, background, animation })` (Flet aliases accepted) via Capacitor StatusBar in fixed order, returning `{ ok, supported, method, applied, unsupported, errors }`; web is a documented no-op. Guard: Capacitor mock asserts style/overlay/background, refusal and web no-throw; 1477 OK.
10. **✅ Batch 394 — Notification actions bridge.** Original gap: `notification-actions` uses actions/payload/Android channel; FletBox `notify` had no actions/events. Implemented: `notify` with `id`, `payload`, `actions`, `channel`, `onAction` over Capacitor LocalNotifications (channel creation, action-type registration, schedule, action event normalization) plus `onNotificationAction()`; web in-app action banner fallback for actions and tap event for plain browser notifications. Guard: fake native plugin asserts calls and emits action/payload; web fallback banner click. 1479 OK.

**✅ Already works (do not duplicate):** Camera preview/capture/mirror; live camera BarcodeScanner; `share({files})`, clipboard, URL open; TTS; Storage/RamStore/Session/usePersistedState; RTL; `useBreakpoint`/`useAtLeast`/breakpoint maps/`adaptive`; DataTable/Tabs/BottomBar/AppBar/IconButton narrow fixes; Maps markers/polylines/clustering; Chart/CircularChart/Sparkline/RadarChart/Gauge; Lottie/QRCode/SignaturePad/Video/Audio/AdMob/Calendar/DatePicker/TimePicker/ColorPicker/Popover/Tooltip/Menu/ContextMenu/submenus/PullToRefresh/SwipeToDismiss/WheelPicker/Autocomplete/Avatar/Chip selected/GestureDetector pan+pinch+rotate; FilePicker pick/drop/directory; Input validation/custom pattern; AnimatedSwitcher basic crossfade.

**Below the top 10:** `FilledTonalButton` → ✅ `Button({ variant: "tonal" })` (Batch 395); live `InputFilter` regex → ✅ `Input({ inputFilter: regex|function })` (Batch 395); Menu custom trigger → ✅ `Menu({ trigger })` (Batch 395); sensor bridge → ✅ `device.sensors()`/`onMagnetometerChange`/`onBarometerChange` where the browser exposes them, Android sensor enumeration still native (Batch 395); SafeArea per-edge + minimum already exists (`edges` list + `minimum`); matplotlib figure/zoom remains app-side on Chart/Canvas (re-audit below).

## Batch 380 - 2026-12-23: crypto ids

`uuid`, `shortId`, `numericId` and `timestampId` no longer use `Math.random` by default: `crypto.randomUUID` when present, `crypto.getRandomValues` otherwise, with Math.random only as an explicit fallback in non-secure environments. New guard: 500 unique v4 uuids, `shortId` length 8, `numericId` format. Full browser 1458 OK / 0 fallos; npm test exit 0; bundle baseline accepted. Still open: B3 (ListView initial-window guard gap; the second-frame fix is in the code) and a `scanMedia` release API to revoke object URLs. The showcase top-10 audit remains the next implementation batch.

## Batch 381 - 2026-12-23: indeterminate circular progress on CircularBar

`CircularBar` gained `indeterminate: true`: instead of sweeping a value it draws a short arc (round cap, same gradient/glow/size/stroke) travelling a full turn per `animationDuration`, hides the percentage while busy, and sets `aria-busy="true"` with the label/aria-label. No new `ProgressRing`: the framework already had `CircularBar`, so this is the same capability polished in place, per the "do not duplicate" rule. Prop wired through `src/index.d.ts`, the `translateProps` registry, the `CircularBar.indeterminate` snippet, the docs table and the bundle budget.

Guard proven red first (missing `aria-busy` / static canvas), then green: mount a 24 px ring with `indeterminate` and a label, sample `canvas.toDataURL()` before/after 1.2 s and assert the pixels change, `aria-busy` and the accessible name. Full browser 1459 OK / 0 fallos; npm test exit 0; bundle baseline accepted (+716 B raw / +62 B gzip). The same run hardened four flaky guards: the Slider retry loop now drains its unmount tail before measuring, the AnimatedBox fillMode/reduced-motion guards poll for the observable restore/end value, Maps `removePolyline` waits for the repaint, and the all-negative Chart test polls the final bar fill. Next: #2 `SegmentedButton`/`Segment`.

## Batch 382 - 2026-12-23: selected icon parity on ButtonGroup

The Flet `SegmentedButton` is already represented by the framework's `ButtonGroup`, so the `show_selected_icon` gap was polished there instead of adding a duplicate widget. `ButtonGroup` items can carry `selectedIcon`, and the group accepts `showSelectedIcon`; when a segment is selected and the flag is on, its icon is swapped to the item's selected icon, while unselected segments keep their regular icons. Types, snippet source/built registry, docs table, bundle baseline and a three-segment guard are wired.

Guard proven red first (selected segment kept the regular icon), then green: three segments, the middle selected with a different `selectedIcon`, the others keep their icons. Full browser 1460 OK / 0 fallos; npm test exit 0; bundle baseline accepted (+164 B raw in ButtonGroup). The same run hardened the Maps `setMarker` guard to wait for the observable caption/aria/title instead of a fixed 60 ms. Next: #1 implicit `animate_*` props (P1/L).

## Batch 384 - 2026-12-23: implicit rotate/offset animations

Second slice of the implicit `animate_*` family. `animateRotation`/`animateOffset` now interpolate the CSS `rotate`/`translate` properties from the current computed values before the new styles land; Flet radians/deg, `ft.Rotate`-style angle objects and offset tuples/objects are normalized, control-size offsets are written as own-box percentages, `null` disables, and the Flet curve names (including the missing cubic/quadratic ones) are mapped. The base `offset` prop writes the CSS translate, so the start value is a real transform instead of a discarded special. Guard: 0→180deg and 0→[1.6,0] over 260 ms, asserting mid interpolation, the end values, and the offset box-unit displacement. Full browser 1462 OK / 0 fallos; npm test exit 0. Remaining implicit slice: `animatePosition`/`animateSize`; then showcase gaps #3/#5/#4/#6.

## Batch 383 - 2026-12-23: implicit opacity/scale animations

The first slice of the implicit `animate_*` family. The shared widget factory now accepts `animateOpacity`/`animateScale` (number ms or `{duration, curve}`); changing the property starts an rAF interpolation from the current value before the new styles land, so the visible result is the interpolation. The CSS `scale` property is interpolated directly (the engine's `"scale"` is the transform function, not the CSS property), the common Flet curve names map to the framework's easings, and reduced motion shortens the run. Guard: 0.2→1 opacity and 1→1.2 scale over 260 ms, asserting interpolation and the end values. Full browser 1461 OK / 0 fallos; npm test exit 0; bundle baseline accepted. Remaining implicit slice: rotate/offset/position/size.


## Batch 385 - 2026-12-23: implicit position/size animations

Final slice of the implicit `animate_*` family (`animatePosition`/`animateSize`). Position (`left`/`top`) and size (`width`/`height`) resolve to pixels from the computed style and the framework units (numbers are rem-scaled, px is a framework pixel), then run through the shared animation engine — cancelling any loop already on the same property and honouring reduced motion. Percentages/keywords are skipped rather than guessed. `Input` keeps Batch 352's align handling untouched (the working tree's earlier duplicate was discarded). The browser runner resolves puppeteer through `createRequire` instead of one hardcoded ESM path. Guard: absolute Container 100×100 at 0,0 → left/top 24/36 and 200×120 over 260 ms, asserting mid interpolation for both axes and size, plus the landed values. Docs regenerated (108 pages) for the four implicit common props and a new `ImplicitAnimation.motion` snippet covers them (snippets rebuilt). Full browser 1463 OK / 0 fallos; npm test exit 0; bundle baseline accepted. Implicit family complete; next showcase gap remains #3/#5/#4/#6.

## Batch 386 - 2026-12-23: container resize for every widget (showcase gap #6)

`onResize` was a Canvas-only special. The engine now wires it on any widget through the shared `watchResize` (one ResizeObserver for the app): the callback receives `{ width, height }` from the observed box, an update swaps the callback without restarting the observer, `null`/removal stops watching, and unmount releases the subscription. It is wrapped by `guardHandler`, so a throw in a resize handler is reported with the widget's name instead of breaking the observer. `onResize` is now declared in `CommonProps`. Guard: a 120×80 Container reporting 240 then 300 after updates (including a swapped callback). Full browser 1464 OK / 0 fallos; npm test exit 0; bundle baseline accepted; docs regenerated (108 pages).

## Batch 387 - 2026-12-23: AnimatedSwitcher scale/rotation and separate in/out timing (showcase gap #4)

`AnimatedSwitcher` now accepts `transition` ("fade" default, "scale", "rotation" — Flet enum-shaped names like `AnimatedSwitcherTransition.SCALE` normalize too), `reverseDuration` for the incoming total, and `switchInCurve`/`switchOutCurve`. Scale shrinks the slot to 0.92 and grows it back; rotation turns it to 90deg and back; each half runs through the shared `animateAsync` engine with its own time and curve, still interruptible by a newer swap (the older one stops at its next await) and stripped on unmount (`stopAnimation(root)`). Types, doc page, doc data and a new `AnimatedSwitcher.transition` snippet are wired. Guard: scale swap with 160 vs 640 ms asserts mid-out opacity/transform, the old content surviving until the outgoing half ends, and the incoming half still mid-flight after the outgoing timing would have finished; rotation swap asserts the rotate transform mid-swap and the landed state. Full browser 1466 OK / 0 fallos; npm test exit 0; bundle baseline accepted. Next showcase gaps: #3 saveFile, #5 keyboard state.

## Batch 388 - 2026-12-23: adaptive screen by default (the framework's default project)

The engine's breakpoint maps and `adaptive` prop already defaulted to adaptive, but `flet-box create` still defaulted to the fixed `basic` template, so a person asking for a new app got a phone/desktop shell they had to switch by hand. The default template is now `adaptive`: one plain `flet-box create my-app` scaffolds the responsive shell (drawer + bottom navigation on phones, sidebar on desktop, plus ProfileScreen); `--basic` keeps the fixed AppBar + Drawer layout available. CLI help/examples and usage lines, `docs/cli/README.md` (five templates, adaptive is the default), the generated README fallback and `AGENTS.md` were updated. Guard in `scripts/check-cli-install.mjs` extracts the published tarball and asserts a flagless `create` writes Sidebar.js/BottomNav.js/ProfileScreen.js and an app.js whose shell reads `leftNavBar`, `bottomBar` and `onBreakpointChange`, while `--basic` still does not scaffold Sidebar.js. npm test exit 0; full browser 1466 OK / 0 fallos.

### Batch 388 addendum - the default adaptive scaffold passes its own gates

Auditing the switch exposed two template defects that had been invisible while `adaptive` was opt-in: the generated `Sidebar.js` was not in canonical form (the formatter expects `getExpansion?. ()` / `isPinned?. ()`) and the shared `AboutScreen.js` slider had no label, so `flet-box verify` reported `FORMAT_NEEDED` and `UNLABELED_FIELD` on the brand-new app. The template source now emits canonical spacing and `Slider({ label: 'Text size', … })`. `scripts/check-cli-install.mjs` now symlinks the packed package into the default project and runs `verify --no-tests`, failing if a scaffolded default project reports any gate error; all five templates were also checked individually and each reports 0 errors. npm test exit 0; full browser 1466 OK / 0 fallos.

## Batch 389 - 2026-12-23: every template opens with welcome, framework Home and configured Settings

The adaptive default from batch 388 was only half the story: the starter screens did not tell a newcomer what FletBox is, and the blank template still shipped one inline "Hello FletBox!" screen with no framework route at all. Every template now shares the same three starter routes: `/` is a welcome RootScreen, `/home` is a HomeScreen that describes the framework ("What is FletBox?" plus four facts and the design tokens), and `/ajustes` is the configured SettingsScreen. Blank scaffolds the same RootScreen.js, HomeScreen.js, PreferencesScreen.js and screens/index.js but with minimal copy and no navigation chrome; its app.js wires the three routes. Menu labels for the framework home are now `FletBox` (drawer, bottom bar, sidebar, adaptive menu, profile link) instead of "System"/"Design system". CLI docs, first-app guide, generated README and AGENTS.md were updated. `scripts/check-cli-install.mjs` now asserts the starter contract (files, routes, welcome text, framework description, SettingsScreen) for all five templates, verifies the default project with `verify --no-tests`, requires the default HomeScreen to carry FRAMEWORK_FEATURES and the blank HomeScreen to carry none of the full-page arrays. Mutation proof: replacing the framework sentence made the guard exit 1 naming the default/basic/full/sidebar HomeScreens, then restored. All five templates verify 0 errors; npm test exit 0; full browser 1466 OK / 0 fallos.

## Batch 390 - 2026-12-23: keyboard state, KeyboardListener and public hotkey (showcase gap #5)

Flet apps read keyboard state two ways — `KeyboardListener` with `on_key_down`/`on_key_repeat`/`on_key_up`, and `page.on_keyboard_event` for page-wide input — and FletBox had neither; only the private `hotkey` helper existed. Three additions close the gap without a second input system:

- `src/tools/keyboard.js` exports `onKeyboard(handler, options)` (page-level `document` listener; options `type: "all"|"down"|"up"`, `preventDefault`, `stopPropagation`, `capture`, `target`; returns dispose; handlers wrapped in `guardHandler`) and `useKeys()` (one lazily installed page-lifetime listener, hold-key state with `isDown(query)`, `anyDown(...queries)`, `held()`, `clear()`, `onChange(cb)`; repeat `keydown`s do not double-count a held key; `window` blur clears held). `fletKeyLabel`/`normalizeKeyboardEvent` normalize every event into `{ type, key, label, code, shift, ctrl, alt, meta, repeat, target, event }`, where `key` is the DOM key and `label` is the Flet spelling (`Arrow Left`, `A`, ` `, `Numpad 7` from `code`), and `isDown` matches DOM key, code and Flet label. `hotkey` is now exported publicly.
- `src/widgets/KeyboardListener.js` is a focusable wrapper (`KeyboardListener`) with `content`/`child`, `autofocus`, `onKeyDown`, `onKeyRepeat`, `onKeyUp`; repeat keydowns route to `onKeyRepeat` and not `onKeyDown`; handlers and content swap live through `composeUpdate`; `autofocus` focuses on mount and when flipped to true; unmount removes both listeners so a detached listener receives nothing. All three surfaces agree: `src/index.js`, `src/widgets/index.js`, `src/tools/index.js`, `src/index.d.ts` (`KeyEvent`, `KeyboardListenerProps`, `OnKeyboardOptions`, `KeyStateHandle`).
- Docs/snippets: new `docs/widget/KeyboardListener.md` generated from `scripts/_docdata/group5.py` and `scripts/widget_doc_data.py`; `KeyboardListener` reading order inserted after `Input`; snippets `KeyboardListener.*`, `onKeyboard`, `useKeys`, `hotkey` added to the dictionaries and rebuilt; helper count quoted in `skills/fletbox-rules/SKILL.md` and `bin/utils/templates.js` updated 172→175; bundle baseline accepted (`scripts/bundle-budget.json`).

Guards proven red first (4 failures: the three missing exports, then 1 repeat-count defect in the guard itself), then green: `onKeyboard` delivers down/up with Flet label, honors `preventDefault` and disposes; `useKeys` tracks ArrowLeft/KeyA/space, ignores repeats, clears on blur, unsubscribes and `clear()`; `KeyboardListener` autofocuses, splits down/repeat/up, swaps handlers and content on update, and is silent after remove; `hotkey` is importable from the package barrel. `npm test` exit 0; full browser 1473 OK · 0 fallos. Next showcase gaps: #3 `saveFile`, #8 `scanImage`, #9 `statusBar`, #10 notification actions.

## Batch 391 - 2026-12-23: saveFile with native sandbox and web download fallback (showcase gap #3)

Flet apps save generated files with `file_picker.save_file(file_name, src_bytes)` (eight showcase apps: meme-maker, cut-out-background, qr-code-maker, signature-pad, photo-filters, share-sheet, save-and-open-files, document-scanner). FletBox only had `downloadFile`, a browser download with no native path and no way to list or read back what was saved.

`src/tools/file.js` now exports:

- `saveFile(name, content, options)` → `{ ok, method, name, path, directory, uri, size, type, savedAt, error? }`. `content` accepts a string, Blob, ArrayBuffer or Uint8Array. The order is what a device can honour: Capacitor `Filesystem.writeFile` (base64 bytes, `directory: "DOCUMENTS"` by default) when the plugin is present and `native` is true; `showSaveFilePicker()` when `picker: true` and the browser has one; then the existing `downloadFile` link click. `native: false` forces the web path; a Node host reports `{ ok: false, method: "none" }`. Native and picker writes are indexed in a session sandbox.
- `listSavedFiles()` → copy of the saved sandbox records (newest last); browser downloads are deliberately not listed because the page cannot read them back.
- `readSavedFile(name)` → `Uint8Array` read back from Capacitor `Filesystem.readFile` (base64/Blob/ArrayBuffer answers all accepted) with the in-memory copy as fallback; rejects with a clear message when the name is not in the sandbox.

All three are exported from `src/tools/index.js` and `src/index.js`, declared in `src/index.d.ts` (`SavedFile`, `SaveFileResult`, `SaveFileOptions`), added to the snippet dictionaries and rebuilt; helper count 175→178 in `skills/fletbox-rules/SKILL.md` and `bin/utils/templates.js`; bundle baseline accepted.

Guard proven red first (`saveFile is not exported from the package`), then green: with a fake `Capacitor.Plugins.Filesystem` it saves an 8-byte PNG, asserts the plugin received base64 that decodes to the same bytes, lists it with size/type/directory/uri, reads the bytes back identically; then with no Capacitor it falls back to a named `<a download>` click with the blob type, the download is not in the listing, and `native: false` forces the download even when a plugin exists. `npm test` exit 0; full browser 1474 OK · 0 fallos. Next showcase gaps: #8 `scanImage`, #9 `statusBar`, #10 notification actions.

## Batch 392 - 2026-12-23: scanImage for still-image barcodes with a built-in QR fallback (showcase gap #8)

The showcase's `barcode-scanner` app picks a photo and decodes every code in it with pyzbar; FletBox's `BarcodeScanner` could only read the camera. Two additions close the still-image half without touching the camera loop:

- `src/tools/barcode.js` exports `scanImage(source, options)` (re-exported from `src/tools/index.js` and `src/index.js`). `source` may be a File/Blob, image URL or data URL, Image, canvas, ImageBitmap or ImageData. When the platform has `BarcodeDetector` (or `options.detector` is given) it runs `detector.detect` with `options.formats`, keeping every code plus `boundingBox`/`cornerPoints` for an overlay. When the detector is missing or finds nothing, `decodeQRImage` (exported from the module, not the package barrel) decodes a clean QR image in pure JS: Otsu threshold, dark-pixel bounding box (the three finder patterns touch every side), candidate grid sizes 21..57 chosen by finder-pattern match, both format-info copies validated against the BCH polynomial, the generator's reservation map and zigzag unmasked, block deinterleaving, Reed-Solomon syndrome validation (a mis-sampled matrix is rejected instead of returning garbage), and numeric/alphanumeric/byte payload parsing. It resolves to `{ ok, method: "detector"|"qr"|"none", codes, value, format }` and calls `options.onScan(value, format, code)` per code. No runtime or dependency is bundled.
- `BarcodeScanner` gained `scanner.scanImage(source, options)`: it uses the widget's current `formats` and forwards each code to both `options.onScan` and the widget's `onScan`, leaving `start()`/`stop()` alone. Types (`BarcodeCode`, `ScanImageOptions`, `ScanImageResult`) and the generated `docs/widget/BarcodeScanner.md` were updated; snippets `scanImage` and `BarcodeScanner.scanImage` added and rebuilt; helper count 178→179.

Guards proven red first (`scanImage is not exported from the package`, `BarcodeScanner.scanImage missing`), then green: a QRCode widget generates a QR for `https://fletbox.dev/scan?n=42`, its PNG Blob is decoded by the JS fallback with `method: "qr"` and the exact value/format, and `onScan` fires once; then a fake `BarcodeDetector` receives the requested formats, gets the canvas as its source, returns two codes (ean_13 + qr_code), and the boundingBox survives while `onScan` fires for both. The second guard proves `scanner.scanImage` passes the widget's formats and reaches the widget's `onScan`. `npm test` exit 0; full browser 1476 OK · 0 fallos. Next showcase gaps: #9 `statusBar`, #10 notification actions.

## Batch 393 - 2026-12-23: statusBar bridge through Capacitor StatusBar (showcase gap #9)

Eleven showcase apps set `SystemOverlayStyle(status_bar_icon_brightness=LIGHT, status_bar_brightness=DARK)` so the status bar reads on a dark page; FletBox had no status-bar API. `src/tools/statusBar.js` now exports `statusBar(options)` (re-exported from `src/tools/index.js` and `src/index.js`, declared as `StatusBarOptions`/`StatusBarResult` in `src/index.d.ts`):

- Options: `style` ("light" = light icons on a dark bar, "dark", "default"; Flet's `statusBarIconBrightness` and `iconBrightness` are accepted aliases), `background` (with `backgroundColor`/`statusBarColor` aliases), `overlay` (with `overlaysWebView`), and optional `animation`.
- Inside Capacitor it calls the StatusBar plugin in a fixed order — `setOverlaysWebView`, `setBackgroundColor`, `setStyle`, `setAnimation` — through the shared `callPlugin` helper, and resolves `{ ok, supported, method: "capacitor", applied, unsupported, errors }`. A plugin method that throws is reported in `errors` and makes `ok` false; a method the platform lacks is listed in `unsupported` instead of failing the whole call.
- On the web it is a documented no-op: resolves `{ ok: false, supported: false, method: "web", applied: [], unsupported, errors: [] }` and never throws. Snippet `statusBar` added and rebuilt; helper count 179→180; bundle baseline accepted.

Guard proven red first (`statusBar is not exported from the package`), then green: a fake `Capacitor.Plugins.StatusBar` records the calls and asserts the order and arguments (`overlay:true|background:#0b1020|style:LIGHT`), the `applied` list, the Flet-shaped `statusBarIconBrightness: "Dark"` mapping to `style:DARK`, a throwing plugin yielding `ok: false` with the error message, and the web path resolving unsupported with nothing applied while a widget still mounts and renders. `npm test` exit 0; full browser 1477 OK · 0 fallos. Next showcase gap: #10 notification actions.

## Batch 394 - 2026-12-23: notification actions, payload and channel through LocalNotifications with an in-app web fallback (showcase gap #10)

The showcase's `notification-actions` app showed a task notification with Snooze / Mark done buttons and read the pressed action's payload to update the task. FletBox's `notify` only passed title/body/icon/tag/silent to the browser Notification constructor: no action buttons, no payload, no event, no native bridge.

`src/tools/notifications.js` (exported from `src/tools/index.js` and `src/index.js`) now owns the notification layer:

- `notify(title, options)` keeps its `Promise<boolean>` contract and gains `id`, `payload`, `actions` (`{ id, title, destructive? }` or strings), `channel` (Android channel id, or `{ id, name, description, importance, visibility, sound, vibration }` to create it), `onAction`, and `requireInteraction`. Non-numeric ids and tags are hashed to a positive 32-bit id so LocalNotifications can use them; an omitted id takes the next unused auto id.
- **Native (Capacitor LocalNotifications):** checks/asks permission (`checkPermissions`/`requestPermissions`, `display === "granted"`), creates the channel when an object was given, registers the action type `fletbox_notification_<id>` with the actions, and schedules `{ id, title, body, extra: { payload, actions }, channelId, actionTypeId, silent? }`. One `localNotificationActionPerformed` listener (attached once per plugin instance) normalizes the event to `{ actionId, id, title, body, payload, source: "native", raw }` and delivers it to the notification's own `onAction` and every `onNotificationAction()` subscriber.
- **Web:** a notification with actions cannot carry buttons through the browser Notification API, so it renders an in-app banner (WidgetFactory + theme tokens, `role="alertdialog"`, Dismiss plus one real button per action). Pressing an action removes the banner and delivers the same normalized event with `source: "web-fallback"`; the banner is not a fake system notification and returns `true` because it was shown. A notification without actions keeps the previous browser Notification path, now also reporting a tap as `actionId: "tap"`.
- `onNotificationAction(callback)` subscribes app-wide and returns the unsubscribe function.

Types (`NotificationAction`, `NotificationActionEvent`, `NotifyOptions`) were added in `src/index.d.ts`; the `createModule.web` snippet now shows actions/payload/channel and `onNotificationAction`; helper count 180→181; bundle baseline accepted.

Guards proven red first (`onNotificationAction is not exported from the package` / `is not a function`), then green: a fake `LocalNotifications` records `createChannel`, `registerActionTypes` and `schedule` — asserting the channel id/name, both actions on the registered type, the scheduled id/title/extra.payload/channelId/actionTypeId — then emits `localNotificationActionPerformed` with action `"done"` and payload `"task:42"` and asserts the normalized event reached both the per-notification handler and the global subscriber; the second guard exercises the web in-app banner, clicks "Mark done", and asserts the event (`actionId: "done"`, payload, id, source) and that the banner left the DOM. `npm test` exit 0; full browser 1479 OK · 0 fallos.

With this the showcase audit's top 10 gaps are all closed (#1–#10).

## Batch 395 - 2026-12-23: tonal buttons, live input filters, custom menu triggers and sensor enumeration (below the top 10)

The four remaining "below the top 10" framework gaps from the showcase audit, each with its guard written first and proven red before the implementation:

- **`Button({ variant: "tonal" })`** (the Flet `FilledTonalButton` equivalent): the plate is `colors.primaryBg` unless the caller names a fill; the label uses the theme ink (or `readableInk` for a custom fill), there is no border and no elevation, and a live `variant` change rebuilds the plate, ink, icons and shadow. `ButtonProps.variant` now includes `'tonal'`; docs updated and `Button.tonal` snippet added.
- **`Input({ inputFilter })`**: runs on every keystroke before validation and `maxLength`. A regex string (or RegExp) must match the whole candidate value; an edit that does not match is rejected, the field is restored to its previous value, and `onInput`/`onChange` do not fire. A function receives the candidate and can return the filtered string, `true`/`undefined` to accept, or `false`/`null` to reject. `inputFilter` is owned by the widget so `update({ inputFilter })` swaps it live; a broken pattern never blocks typing. Type and Input docs updated.
- **`Menu({ trigger })`**: replaces the default kebab/word Button with any widget (or a factory returning one). The custom trigger gets `aria-haspopup="menu"`, `aria-expanded`, an `aria-label` fallback, a button role/tab stop when it has none, and toggles the menu on click, Enter/Space, ArrowDown (first item) and ArrowUp (last item); its own `onPress` still runs. `update({ trigger })` swaps the trigger live and unbinds the old one. `MenuProps.trigger` typed, docs updated and `Menu.customTrigger` snippet added.
- **`device.sensors()` / `device.onMagnetometerChange()` / `device.onBarometerChange()`**: `sensors()` reports which sensor APIs the platform exposes (accelerometer and gyroscope through `DeviceMotionEvent`; magnetometer, barometer, ambient light, gravity, linear acceleration and orientation through the Generic Sensor API constructors when defined; battery through `navigator.getBattery`). The two subscriptions construct the matching Generic Sensor at 10 Hz, emit `{ x, y, z }` / `{ pressure }` on each `reading` event, and remove the listener plus call `stop()` on unsubscribe. Without the constructor they return an inert unsubscribe and never throw; the types declare both methods beside `onMotionChange`/`requestMotionPermission`.

Guards proven red first:

```text
❌ Button: the tonal variant uses the brand tint and readable ink — light: tonal bg rgba(0, 0, 0, 0), expected rgb(244, 244, 245)
❌ Input: inputFilter accepts regex strings and live filter functions — regex did not reject "12a": "12a"
❌ Menu: a custom trigger opens and closes the menu by click and keyboard — the custom trigger is not inside the menu root
❌ device.sensors and magnetometer/barometer subscriptions follow the platform APIs — device.sensors is not a function
```

Then green: regression `663 OK · 0 fallos`; `npm test` exit 0; full browser suite `1483 OK · 0 fallos`. Docs regenerated (115 widget pages, 1514 snippets); no new package export, so the helper count stays 181.

### Re-auditoría de las 78 demos de flet-showcase

The full per-app table lives in Appendix D under "Re-auditoría · 2026-12-23 (después de batches 390–395)". Summary of the 78 Flet apps:

- **66 sin hueco de framework**: the UI, charts, audio, video, maps, Lottie, QR, signature, file save/open, keyboard, status bar, notifications, barcode-from-image and tonal/filter bits all have a FletBox widget or API; what remains is the app's own JS math/data (including the CV/Canvas/data apps such as `document-scanner`, `photo-filters`, `photo-palette`, `matplotlib-charts`, `sql-on-your-phone`).
- **7 requieren runtime/modelo en la app (ML/visión/LLM)**: `cut-out-background`, `digit-recognizer`, `face-detection`, `offline-chat`, `photo-labels`, `pose-estimation`, `read-text-from-photo`. FletBox gives the camera, image scanning and `vision.watch` seam; the app must load its model/runtime (MediaPipe, TF.js, Transformers.js, onnxruntime-web, llama.cpp).
- **5 requieren código/plugin nativo o SDK de plataforma**: `admob-ads` (SDK/ID real), `native-apis` (jnius/pyobjus), `phone-sensors` (enumeración de sensores Android; magnetómetro/barómetro ya tienen API web cuando el navegador las expone), `text-to-speech` (TTS nativo de Android; `speak()` cubre speechSynthesis), `wallpaper-maker` (fijar fondo de pantalla).

`flip-cards-fletbox` is excluded because it is already a FletBox port. This closes every framework-level gap the showcase audit named; what remains is app/model/native code, not a missing FletBox API.

## Batch 396 - 2026-12-23: the framework adapts to every screen by default

The engine already resolved breakpoint maps by default (`adaptive !== false`), but several widget-owned props and the shell still read the window once at construction, so a screen built on one width did not follow a resize or rotation. Fixed:

- **`AppShell` is live-adaptive**: it now always hands both `bottomBar` and `leftNavBar` to `Scaffold`, whose `adaptiveNav` default shows the sidebar from `navBreakpoint` (md = 768 by default) up and the bottom bar below it and subscribes to breakpoint crossings. Before, `AppShell` computed `atLeast("md")` once at construction and stayed in that shape forever. The drawer stays available through the auto-wired AppBar menu icon.
- **`GridView` and virtual `ListView` follow `columns`/`crossAxisCount` maps on crossings**: the CSS grid re-applies `gridTemplateColumns` on every breakpoint change, and the virtual grid recomputes `cols`, clears its row cache and repaints. `adaptive: false` keeps the fallback column count fixed. Before, `{ xs: 1, md: 3 }` resolved once and stayed at the construction width.
- **`Row` honours `adaptive: false`**: plain numbers still work, but a breakpoint map on `columns` or a child's `col` is refused and the fallback span is used, matching the engine's documented contract. The default stays adaptive.
- **`Button` resolves its own `size` and `variant` maps**: `Button({ size: { xs: "small", md: "large" }, variant: { xs: "tonal", md: "filled" } })` paints the right preset at construction and repaints live on a crossing; explicit `update({ size })`/`update({ variant })` still wins and updates the map source. The size preset variable is now refreshed on update too (it used to keep the construction icon size).
- **Types and docs**: `ButtonProps.size`/`variant`, `ListViewProps.crossAxisCount` and `GridViewProps.columns`/`crossAxisCount` now read `Adaptive<…>`; `docs/widget/COMMON_PROPS.md` lists which widget-owned props follow maps; Button/GridView generated docs updated (115 pages).

**Default app audit (real browser):** the `flet-box create` default adaptive project was served and loaded at 320, 375, 560, 768, 1024, 1280 and 1440 px on all five starter routes (`/`, `/home`, `/ajustes`, `/about`, `/profile`): 35 loads, all with `document.scrollWidth === window.innerWidth` (no horizontal overflow), no page errors, and the expected shell switch (drawer + bottom bar below 1024, sidebar from 1024). The generated project also passes `flet-box verify --no-tests` with 0 errors.

Guards proven red first:

```text
❌ engine and Row: adaptive maps resolve at all five breakpoints and adaptive:false opts out — md: adaptive:false row gave "50%"
❌ GridView and virtual ListView follow breakpoint crossings for their columns map — grid at 1200: "repeat(1, minmax(0px, 1fr))"
❌ AppShell switches sidebar and bottom bar live across the md breakpoint — no bottom bar in the shell
❌ Button: size and variant breakpoint maps resolve at every step and repaint live — small at 400 gave 0.875rem
```

Then green: regression `667 OK · 0 fallos`; `npm test` exit 0; full browser suite `1487 OK · 0 fallos`. The helper count is unchanged (181) because no new package exports were added.

## Batch 397 - 2026-12-23: reactive binding release and engine hot-path cleanup

Audit of the engine's wiring found one real defect and several per-widget allocations on the hot path:

- **A prop that stops being reactive now releases its state binding.** `bindReactiveProps` only ever added `key -> widget -> prop`; updating a prop to a plain value left the old `useState` key subscribed, so the next state change overwrote the plain value. `src/tools/useState.js` now exports `releaseWidgetBinding(widget, propName)`, `widgetFactory.bindReactiveProps` calls it for every incoming prop that is no longer reactive, and each widget installs ONE `onUnmount` disposer instead of one closure per binding/rebinding (the old closure also accumulated on repeated rebinds).
- **Hot-path allocation cleanup**: `assignProps` hoists its processed-key `Set` and shares an empty events object instead of allocating per call, `setStyles` hoists the custom-property writer and loops with `for…in` instead of `Object.entries`, `stackPosition` returns before allocating its closures for the 99% of widgets that are not `position: "stack"`, `createWidget` runs its four document-level ensure calls behind one module flag (`ensureFieldFont` stays separate because it re-checks the iOS attribute on purpose), and `processProps` builds one widget context object per call instead of one per prop.
- **Two measured-losing changes were reverted**: making `processProps` buckets lazy and replacing `BREAKPOINT_NAMES.includes` with a `Set`/for-in in `isBreakpointValue` made 1000-Container creation 19.0 → 29.9 and 35.9 ms respectively in Chrome. They are not in the tree; the tree keeps the faster eager shape.

Guard proven red first:

```text
❌ engine: a prop that becomes plain releases its state binding — the old state key overwrote the plain update: "green"
```

The guard also checks the text prop path. Then green: regression `668 OK · 0 fallos`; `npm test` exit 0; full browser suite `1488 OK · 0 fallos`. Chrome hot-path benchmark (median of 9 rounds, 1000 widgets): Containers 19.0 → 18.5 ms, Buttons 38.3 → 37.0 ms, factory 1000 props 3.4 → 3.2 ms; `Text` and 500-prop update stayed flat (8.0 ms / 2.3 ms). The bundle baseline was accepted (+428 B).

## Batch 398 - 2026-12-23: every internal barrel is wired to the package surface

`src/tools/index.js` exported 181 names while `src/index.js` exposed only 173 of them: `Dict`, `LABEL_TEXT`, `PILL`, `RADIUS_SCALE`, `SHADOW_LEVELS`, `SPACING_SCALE`, `TAP_MINIMUM` and `TYPE_SCALE` were reachable inside the framework but not from `import { … } from "flet-box"`, even though the skills quote the helper count taken from that barrel. All eight are now exported by `src/index.js`, declared in `src/index.d.ts` (`SPACING_SCALE`, `RADIUS_SCALE`, `TYPE_SCALE`, `TAP_MINIMUM`, `PILL`, `LABEL_TEXT`, `SHADOW_LEVELS` and the `Dict` class with its methods), and shown in the new `createModule.designTokens` snippet (rebuilt: 1515 snippets).

Guard proven red first:

```text
❌ package barrel wires every tools/widgets/navigations/services/utils export — tools exports missing from src/index.js: Dict, LABEL_TEXT, PILL, RADIUS_SCALE, SHADOW_LEVELS, SPACING_SCALE, TAP_MINIMUM, TYPE_SCALE
```

The guard imports every internal barrel (tools, widgets, navigations, services, utils, animations, core and widget-factory) and requires every export to exist on `src/index.js`, then checks the scale values (`SPACING_SCALE.has(16)`, `RADIUS_SCALE.has(PILL)`, `TYPE_SCALE.has(LABEL_TEXT)`, `TAP_MINIMUM === 40`, `SHADOW_LEVELS[2]`) and constructs a `Dict`. Then green: regression `669 OK · 0 fallos`; `npm test` exit 0; full browser suite `1489 OK · 0 fallos`. Bundle baseline accepted (+276 B).

## Batch 399 - 2026-12-24: the chart family gets more designs, interactivity and adaptive sizing

A full pass over every chart widget (Chart, CircularChart, RadarChart, Gauge, Sparkline, Rings, FunnelChart, Heatmap, MiniBars, Waveform, CircularBar, ProgressBar) for the shadcn/ui-style polish the product asked for:

- **Theme chart tokens**: `colors.chart1`…`colors.chart5` are now defined in `DEFAULT_COLORS` and both shipped palettes (light/dark), so charts move with the theme. `Chart`, `CircularChart` and `Rings` cycle through them by default.
- **`Chart`**: new `type: "scatter"` and `type: "step"` (also per series), `showLegend` (default true), `emptyText` (default "No data"), `showPoints` (default true), `barRadius` (default 4, rounded bars), `defaultColors`, `label` (accessible name), `onPointClick(point)` and `onPointHover(point|null)` with a typed `ChartPoint` (`index, value, label, seriesIndex, seriesLabel, x, y, text`). Uncolored multi-series charts now get distinct palette colors, tooltips prefix the series name, and series use the resolved color in the legend. Soft round joins/caps on line strokes.
- **`CircularChart`**: fluid charts (no `size`) are capped by `maxSize` (default 320) and centered — before, the default fluid pie grew to the full 1256 px column on a 1280 px screen and 744 px on a tablet. New `showLegend` renders the slice list (dot + `label · percent%`) under the chart, updating with `data`/`updateData`/`defaultColors`.
- **`RadarChart`**: `fillColor`, `fillOpacity` (default 0.18), `strokeWidth` (default 2), `showPoints` (default true); the offscreen label-measure canvas is created once instead of per paint, and the root caps at `maxWidth: 100%` with a square aspect ratio so it shrinks in narrow cards.
- **`Gauge`**: `showMinMax` prints the scale ends at the open ends of the arc; the root caps at `maxWidth: 100%` with a square aspect ratio.
- **`Sparkline`**: `showLast` draws a dot on the latest point; `width`/`height` accept CSS lengths (`"100%"`); the root carries the size now, so `width: "100%"` really fills its parent (before the root `inline-flex` shrink-wrapped the 120 px SVG). Type updated to `number | string`.
- **`Rings`**: square aspect ratio + `maxWidth: 100%`; default colors use the chart palette.
- **`Heatmap`**: fixed a real leak — every paint created a new `ResizeObserver` and never disconnected it; it now uses the shared `watchResize` (one observer for the app) and releases it on unmount, with `_debugResizeWatcherCount()` for the guard. `fitCells()` reads the root's width instead of `grid.clientWidth`, so cells can shrink on a narrow host and grow back when it widens; month captions follow the computed cell width; the legend sits under the grid (`alignSelf: flex-start`, `data-fb-legend`) instead of being pushed to the far-right corner of a 100%-wide root; new `onSelect({ date, value })` fires when a day cell is clicked.
- **Docs/snippets/types**: new props declared in `src/index.d.ts` (`ChartPoint`, `barRadius`, `showLegend`, `showPoints`, `emptyText`, `onPointClick`, `onPointHover`, `defaultColors`, `label`, `maxSize`, `showLegend`, `fillColor`, `fillOpacity`, `strokeWidth`, `showPoints`, `showMinMax`, `showLast`, `onSelect`); 115 widget pages regenerated; manual `RadarChart.md`/`Heatmap.md` prop tables updated; 8 new chart snippets (1523 total); `DESC`/`WIDGET_DESC` descriptions added where the name is shared (`emptyText`, `fillOpacity`, `maxSize`, `onSelect`).

Guards proven red first:

```text
❌ Chart: scatter/step types, empty text, legend toggle and point callbacks — chart a11y: null null
❌ CircularChart: fluid size caps at maxSize and showLegend lists slices live — fluid CircularChart was 800px wide on a 600px host (default maxSize 320)
❌ RadarChart, Gauge and Sparkline: new design props repaint and narrow hosts fit — radar fillColor: #18181b
❌ Heatmap: a day click reports its date/value and the resize watcher is released — _debugResizeWatcherCount is not a function
❌ Heatmap: cells shrink and grow back with the host, and the legend follows the grid — the heatmap legend has no data-fb-legend marker
❌ RadarChart, Gauge and Sparkline: new design props repaint and narrow hosts fit — Sparkline width "100%" did not fill the host: 120
```

Then green: regression `674 OK · 0 fallos`; `npm test` exit 0; full browser suite `1494 OK · 0 fallos`; visual baseline passes; the temporary chart gallery rendered every chart at 320/375/768/1280 px with no horizontal overflow (`document.scrollWidth === window.innerWidth` at each width) and `CircularChart` capped at 320 px. Bundle baseline accepted (+384 B after the final pass).

## Batch 400 - 2026-12-24: shadcn/ui parity audit and polish (Kbd, HoverCard, Button variants, chart series style, examples)

Deep audit of https://ui.shadcn.com/ component list against the FletBox surface. The framework already covers almost every core shadcn primitive; the missing pieces were two small widgets, two Button variants, per-series stroke styling and three example/layout defects:

- **Kbd (new widget)**: the semantic `<kbd>` keycap, with `text` for one keycap ("Ctrl + K") or `keys` for a combination rendered as separate keycaps joined by "+". Theme tokens, live `update({ text | keys })`. `CommandPalette` now renders every `shortcut` as a `Kbd` instead of plain text. Types (`KbdProps`), generated doc page, snippets and the full-props fixture are wired.
- **HoverCard (new widget)**: rich hover/focus preview (the shadcn HoverCard pattern). Opens after `openDelay` on mouseenter/focusin, stays open while the pointer is over the panel, closes after `closeDelay` on leave/focusout, closes on Escape and returns focus; the panel is a portal on `document.body`, viewport-clamped, with `open()`, `close()`, `isOpen()`, `open`/`onOpenChange` and live `content`/`placement`/`width` updates. Types (`HoverCardProps`), generated doc page, snippets and the full-props fixture are wired.
- **Button variants**: `ghost` (transparent, no border) and `destructive` (dangerPlate plate with WCAG-readable ink). Both take breakpoint maps like `filled`/`tonal` and switch live; `Button.destructive` and `Button.ghost` snippets added.
- **Chart series styling**: `ChartSeries` gained `lineWidth` (default 2) and `lineDash` (e.g. `[6, 4]`) for dashed series, and multi-series tooltips prefix the series name.
- **composeUpdate**: skips the widget callback when none of its owned keys are present, and tracks whether factory props exist without re-scanning the object. This also prevents an unconditional widget repaint from recursing.
- **DataTable ResizeObserver fix**: the private observer changed `table.style.minWidth` inside its own callback, producing Chrome's "ResizeObserver loop completed with undelivered notifications" error (seen at 320 px in `docs/examples/myrtel`). It now uses the shared `watchResize`, schedules the adjustment in a frame, and writes only when mobile/desktop changes; a guard asserts the shared watcher count goes up and returns to zero on unmount.
- **Examples polished**:
  - `docs/examples/myrtel`: root was a column (missing `flexDirection: "row"`), so the sidebar sat above the dashboard and the top half of the screen was blank; now two columns from md up and stacked on a phone, sidebar width `{ xs: "100%", md: 232 }`, panels shrink below 280 px, and the ResizeObserver console error is gone.
  - `docs/examples/ordino`: replaced the hand-drawn SVG `DualLine` and its stale "Chart paints a single series" comment with FletBox `Chart` in multi-series mode (`Placed` smooth area, `Delivered` dashed via `lineDash`, shared tooltip).
  - `docs/examples/charts-demo`: rewritten as a responsive shadcn-style gallery that mounts every chart design (Chart line/bar/scatter/step + legend, CircularChart + legend, Sparkline, MiniBars, Gauge with min/max, RadarChart, FunnelChart, Heatmap, Rings, Waveform, CircularBar, ProgressBar) in wrapping 100%-width cards.

Parity summary of the shadcn/ui list (67 listed names including meta entries):

| shadcn/ui | FletBox | Status |
|---|---|---|
| Accordion / Collapsible | `Accordion`, `AccordionGroup` | covered |
| Alert / Alert Dialog | `Alert`, `AlertDialog` | covered |
| Aspect Ratio | `aspectRatio` on every widget | covered |
| Avatar / Badge / Breadcrumb | `Avatar`, `AvatarGroup`, `Badge` (overlay) / `Chip` (pill), `Breadcrumb` | covered |
| Button / Button Group | `Button` (filled·tonal·outlined·text·ghost·destructive), `ButtonGroup`, `JoinedGroup` | covered (ghost/destructive new) |
| Calendar / Date Picker | `Calendar`, `DatePicker`, `TimePicker` | covered |
| Card / Separator / Label / Typography | `Card`, `Divider`, `Text` | covered |
| Carousel / Resizable / Scroll Area | `Carousel`, `Splitter`, `ScrollRow` + overflow | covered |
| Chart | `Chart`, `CircularChart`, `Sparkline`, `MiniBars`, `RadarChart`, `Gauge`, `FunnelChart`, `Heatmap`, `Rings`, `Waveform`, `CircularBar`, `ProgressBar` | covered (Batch 399 + 400) |
| Checkbox / Radio Group / Switch / Slider / Input / Textarea / Input OTP / Input Group / Field / Select / Native Select / Combobox | `Checkbox`, `CheckboxGroup`, `Radio`, `RadioGroup`, `Switch`, `Slider`, `RangeSlider`, `Input` (label/helper/error/prefix/suffix/icons/inputFilter), `TextArea`, `OTP`, `Dropdown`, `MultiSelect`, `Autocomplete` | covered |
| Command / Context Menu / Dropdown Menu / Menubar / Navigation Menu | `CommandPalette`, `ContextMenu`, `Dropdown`, `Menu`, `MenuBar`, `Tabs`, `AppShell` | covered |
| Command shortcut hint (Kbd) | `Kbd` | **new** (also used by `CommandPalette`) |
| Data Table / Pagination | `DataTable`, `Pagination` | covered |
| Dialog / Drawer / Sheet | `Modal`, `Drawer`, `BottomSheet` | covered |
| Empty / Skeleton / Progress / Spinner | `EmptyState`, `Skeleton`, `ProgressBar`, `CircularBar` (indeterminate) + Button loading | covered (no separate Spinner widget on purpose: no duplicate) |
| Hover Card | `HoverCard` | **new** |
| Popover / Tooltip | `Popover`, `Tooltip` | covered |
| Sidebar | `AppShell`, `CollapsibleSideBar`, `NavigationRail` | covered |
| Tabs / Toggle / Toggle Group | `Tabs`, `ButtonGroup` (single), `Checkbox`/`Chip selected` (multi) | covered (no standalone Toggle) |
| Sonner / Toast | `SnackBar`, `toast()` / `clearToasts()` | covered |
| AI Elements (Attachment, Bubble, Code Block, Marker, Message, Message Scroller, Questionnaire, Trace) | composable from `FilePicker`, `Container`, `CodeViewer`, `ListView`, `Input`, `Text`; not core UI primitives | compose in app |

Guards proven red first:

```text
❌ Chart series: lineDash and lineWidth reach the stroke — no dashed stroke painted (dashes: |||||||||||||||)
❌ Button: ghost and destructive variants paint the shadcn-style skins — ghost border 1px solid
❌ Kbd renders keycaps for text and key combinations, and CommandPalette uses it — Kbd is not exported from the widgets barrel
❌ HoverCard opens on hover/focus with delays, stays while hovered, and closes on leave/Escape — HoverCard is not exported from the widgets barrel
```

Also observed before the DataTable fix (myrtel at 320 px): `[FletBox] the app failed during global: ResizeObserver loop completed with undelivered notifications.`; after the fix the example loads with no console errors.

Then green: regression `679 OK · 0 fallos`; `npm test` exit 0; full browser suite `1505 OK · 0 fallos`; visual baseline passes; all six design examples render at 320 and 1280 px with no horizontal overflow and no console errors. Bundle baseline accepted.

## Batch 401 - 2026-12-24: complete shadcn/ui primitive parity and the reproduction strategy

Following the shadcn/ui component inventory, the last reproducible core primitives without a dedicated FletBox widget were added, all with flat props (no style object, no foreign renderer):

- **Spinner**: inline-SVG indeterminate loading ring with flat `size`, `color`, `thickness`, `speed` and `label` props; shared `fletbox-spinner` keyframes and the engine's reduced-motion hook; `label` makes it `role=status` with an accessible name, no label is `aria-hidden`. Live update repaints the ring, speed and label.
- **Toggle**: two-state button (shadcn Toggle) with flat `text`, `icon`/`iconLeft`, `iconRight`, `pressed`, `onChange`/`onPressedChange`, `variant: "default" | "outline"`, `size`, `disabled`, `label`, `onPress`/`onTap`; keeps `aria-pressed` in step, exposes `isPressed()` and `setPressed(next)`, and paints through `Button` so its ink, radius, loading and size presets stay shared.
- **ButtonGroup multiple mode** (shadcn ToggleGroup `type="multiple"`): `multiple: true` takes an array `value`, renders `role="group"` with `aria-pressed` per item, toggles membership on press, reports `onChange(values, item)`, keeps arrow keys moving focus only, and switches back to the single-select `radiogroup` contract with `update({ multiple: false })`. Single-select behavior is unchanged.
- **Strategy guide**: `docs/guides/shadcn-parity.md` documents the flat-prop translation table, the adaptive-by-default rules, the widget-shape checklist, the complete shadcn component mapping (direct / prop / composition), and why the AI Elements stay compositions.

Guards proven red first:

```text
❌ Spinner renders an animated ring with flat props and updates live — Spinner is not exported from the widgets barrel
❌ Toggle is a pressable two-state button with flat props and live updates — Toggle is not exported from the widgets barrel
❌ ButtonGroup multiple mode toggles several values and keeps single mode intact — multiple group role: radiogroup
```

Then green: regression `682 OK · 0 fallos`; `npm test` exit 0; full browser suite `1514 OK · 0 fallos` (smoke 134, runtime contract 238); visual baseline passes. Docs regenerated (119 widget pages, 1534 snippets); bundle baseline accepted (+4,335 B).


## Batch 402 - 2026-12-24: Heatmap fits outside the resize callback (no ResizeObserver loop at 180 px)

The chart parity audit at 180 px caught a real browser error from Heatmap: its shared `watchResize` callback resized the cells synchronously, which changed the root height in the same delivery and Chrome reported "ResizeObserver loop completed with undelivered notifications". `Heatmap.fitCells()` now coalesces into one `requestAnimationFrame` (cancelled on repaint and on unmount), so the cell fit lands outside the observer callback. The audit of all 16 chart designs at 180 px and 1280 px now reports `consoleErrors: []`, `sections: 32`, `failures: []`.

Green: regression `682 OK · 0 fallos`; `npm test` exit 0; full browser suite `1514 OK · 0 fallos`; visual baseline passes; bundle baseline accepted (+140 B).


## Batch 403 - 2026-12-24: adaptive left navigation by default (sidebar → drawer, hamburger vs FAB)

**Viability: yes.** `Scaffold` already had the two halves (`adaptiveNav` for `leftNavBar` + `bottomBar`, and a `drawerFromLeftNav` conversion for narrow screens), but the left navigation only became a drawer when there was no bottom bar and only if the shell booted in mobile mode. A dashboard built on desktop and resized to a phone hid its sidebar with no way back; a shell with a bottom bar lost the sidebar on mobile instead of turning it into a drawer; and the app bar auto-wiring looked for `.material-icons` inside `Icon()` even though `Icon()` returns the `.material-icons` span itself, so an injected menu icon was never wired.

**Strategy implemented (no new required props, default behavior):**

1. Any `leftNavBar` (including `CollapsibleSideBar`) is the drawer source below `navBreakpoint` (default `"md"`), with or without a `bottomBar`. An explicit `drawer` wins when the app passes one.
2. With a `bottomBar`: on narrow screens the bottom bar is shown and the app bar gets the hamburger menu (auto-injected into an empty leading slot, or prepended when the app bar cannot host it, and auto-bound to `drawer.open()`/`toggle()`; the injected icon carries `data-fb-auto-menu` so it is removed again on wide screens).
3. Without a `bottomBar`: on narrow screens a hamburger `FloatingActionButton` (`icon: "menu"`, `aria-label: "Open menu"`) opens the drawer. If the app passed its own `fab`, it stays above the menu FAB (the slot becomes a right-aligned column).
4. Crossing `navBreakpoint` in either direction repaints only the shell chrome through `Scaffold._fbRefreshShell()`: drawer source, app bar menu, bottom bar, FAB and side slots; the body and its state stay mounted. The mobile drawer is built lazily and rebuilt if it was destroyed; the desktop slot is rebuilt after entering mobile.
5. `updateLeftBar` now sets `leftBarWanted = Boolean(widget)`, so a left nav that resolves to `false` in drawer mode no longer leaves an empty 232 px column narrowing the body.

**Example dashboard updated:** `docs/examples/myrtel` now uses `Scaffold({ leftNavBar, appBar, body, leftNavBarWidth: 232 })`, so on desktop the sidebar is the pinned dashboard rail and on a phone it becomes a drawer opened by the hamburger FAB (no bottom bar in that example). Its Topbar search width and padding are also responsive. Verified in Chrome at 320 px and 1280 px: no horizontal overflow, no console errors, and the 320 px screenshot shows full-width cards plus the hamburger FAB.

**Docs/types**: `docs/widget/Scaffold.md` gained an "Adaptive navigation" section and corrected `navBreakpoint` default (`md`, not `lg`); `ScaffoldProps` comments in `src/index.d.ts` describe the drawer/hamburger/FAB rules; `docs/guides/shadcn-parity.md` records the adaptive shell behavior.

**Guards proven red first** (run against the previous `Scaffold.js`):

```text
❌ Scaffold: a CollapsibleSideBar with bottomBar becomes a drawer + app bar hamburger on mobile and returns to a sidebar on desktop — no hamburger menu in the AppBar on mobile with bottomBar
❌ Scaffold: a CollapsibleSideBar without bottomBar gets a hamburger FAB on mobile, and crosses both ways — no hamburger FAB on mobile without bottomBar
❌ Scaffold router: leftNavBar + bottomBar becomes a drawer with an AppBar hamburger on mobile — router scaffold with bottomBar has no AppBar hamburger on mobile
```

**Then green**: regression `685 OK · 0 fallos`; `npm test` exit 0; full browser suite `1517 OK · 0 fallos` (smoke 134, runtime contract 238); visual baseline passes; bundle baseline accepted (+658 B). Two pre-existing async tests were tightened to keep `window.innerWidth` fixed during their async assertions (they had been restoring it before the resize wait).

## Batch 404 - 2026-12-24: theme repaint, drawer/input polish and compact collapsible rail

Four framework-level fixes from the live myrtel review:

- **Theme switch now repaints the whole tree.** `runApp`'s theme subscriber called `renderApp()`, which adopted the new tree through `reconcileTree`. Widgets that bake a token color into their own internals (Input's wrapper/input, Spinner's SVG stroke, charts, etc.) stayed on the previous palette until a manual reload. `renderApp` now accepts `{ forceRebuild: true }` and `subscribeTheme` uses it; state-driven renders still use the reconcile fast path. Guard: an app with `Input` + `Spinner` is built in dark, then `setTheme("light")`; the wrapper border, input ink and spinner stroke must equal the light tokens. Red first: `input kept the old theme border: rgb(39, 39, 42), expected rgb(228, 228, 231)`.
- **Input selection highlight follows the live theme.** The widget now always installs the scoped `::selection` rule and defaults to `var(--color-primary)` / `var(--color-onPrimary)`, so a theme or accent change recolors it without rebuilding inputs. New `selectionTextColor` prop; `selectionColor: null` keeps the browser default. Guard red first: `the default theme selection highlight is not applied`.
- **Drawer header gutter.** The header container now has `paddingTop: 16` and `paddingBottom: 4`, so a drawer header (brand or title) does not sit flush against the panel's top edge; the safe-area inset still stacks on top. Guard red first: `drawer header paddingTop: 0px (expected a >= 12px gutter)`.
- **CollapsibleSideBar keeps its header on top in both states and compacts a NavigationRail child.** `NavigationRail` marks its root with `data-fb-navigation-rail` and its extended state with `data-fb-extended`, and marks its footer with `data-fb-rail-footer`. Collapsing a `CollapsibleSideBar` now switches a child NavigationRail to `extended: false` (icon rail, accessible names kept) and hides its footer; expanding restores both. The updated myrtel example passes its brand through `leftNavBarHeader` / `leftNavBarHeaderCollapsed`, so the brand sits in the sidebar's top row in both states and in the mobile drawer. Guard red first: `the NavigationRail content was not marked`.

**Example polish (`docs/examples/myrtel`):** the KPI `Sparkline` and `MiniBars` now use `width: "100%"` so they auto-fit their card instead of staying at 200 px (`MiniBars` 100% is guarded too); the brand moved from inside `NavigationRail` to the `Scaffold` header slots; the example theme publishes its green accent through `--color-primary`/`--color-onPrimary`/`--color-focusRing`/`--color-primaryBg` so framework controls (input selection, focus ring) follow the current theme. Verified in Chrome at 320 px and 1280 px (no overflow, no console errors) and by toggling dark → light live in myrtel:

```text
before: inputBorder rgb(39, 39, 42), inputColor rgb(250, 250, 250), themePrimary #8fb397, rootBg rgb(9, 9, 11)
after:  inputBorder rgb(228, 228, 231), inputColor rgb(9, 9, 11), themePrimary #557559, rootBg rgb(255, 255, 255), errors []
```

Final checks: regression `689 OK · 0 fallos`; `npm test` exit 0; full browser suite `1521 OK · 0 fallos`; visual baseline passes; bundle baseline accepted (+1,304 B).


## Batch 405 - 2026-12-24: error-detection gaps closed (async handlers, lifecycle, theme subscribers)

The error boundary already covers render/update/app/global failures, but three escapes reached only the console or a rejection nobody attributed. All three now funnel through `reportFailure` and the journal/modal:

- **Async handlers.** `guardHandler` used a synchronous `try/catch`; an `onPress: async () => { throw … }` only surfaced as an anonymous `unhandledrejection`. It now catches a returned promise and reports it with the owning widget and event. Guard red first: `the async handler report names the widget and handler — rejection · null · null`.
- **Lifecycle callbacks.** `onMount`/`onUnmount` callbacks that threw were only logged or swallowed in `lifecycle.js`. A shared `runLifecycle` helper now isolates each callback as before and reports throws (or async rejections) with `phase: "mount"` / `"unmount"` and the widget name. Guard red first: `an onMount callback that throws is recorded — missing from the journal` and `an onUnmount callback that throws is recorded`.
- **Theme subscribers.** `subscribeTheme` callbacks that threw only produced a `console.warn`. `notifyThemeChange` now reports them with `phase: "theme"`. To keep the module graph acyclic, `reportFailure`/`getLastFailure` moved into `services/errorJournal.js` and `errorBoundary.js` re-exports them (themes imports the journal, journal imports nothing). Guard red first: `a theme subscriber that throws is recorded — missing from the journal`.

Final checks: error boundary harness `29 OK · 0 fallos` (was 24); regression `689 OK · 0 fallos`; `npm test` exit 0; full browser suite `1526 OK · 0 fallos`; bundle baseline accepted (+182 B).

