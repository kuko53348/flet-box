# State, memo & refs

## Overview
Three power-ups for state and performance: `useState`/`useWatchState` for reactive values, `memo`/`memoWithKey`/`clearMemo` for caching expensive results, and `ref` for keeping a live handle to a widget.

## When to use
- Share values between widgets and re-render on change (`useState`).
- Cache an expensive computation (parsing, formatting, mapping) with `memo`.
- Grab a widget instance to update it later (`ref`).

## Import

```javascript
import { useState, useWatchState, memo, ref } from "flet-box";
```

## Functions

| Function | Signature | Returns | Description |
| --- | --- | --- | --- |
| `useState` | `useState(key, initialState, widget?, propName?)` | `[value, setValue, subscribe]` | Reactive state stored under `key`. `value` is live: pass it straight into a prop and the factory binds that widget to the key, so `setValue` patches only it. Optional `widget` + `propName` binds an existing widget explicitly. |
| `useWatchState` | `useWatchState(key, callback)` | `() => void` | Watch a state key; returns an unsubscribe function. |
| `memo` | `memo(fn)` | `T & { cache? }` | Cache a function by its arguments. |
| `memoWithKey` | `memoWithKey(fn, keyFn)` | `T` | Cache using a custom result key. |
| `clearMemo` | `clearMemo(memoizedFn)` | `void` | Drop a memoized function's cache. |
| `ref` | `ref()` | `(widget) => widget & { update }` | Assign to a widget's `ref` prop to get a live handle. |

## Examples

### Everyday example

```javascript
import { useState, Button, Text, Column } from "flet-box";

const [count, setCount] = useState("counter", 0);

Column({
  children: [
    Text({ text: `Count: ${count}` }),   // derived here → app render
    Text({ text: count }),               // passed as a prop → surgical
    Button({
      text: "Add one",
      onPress: () => setCount((previous) => previous + 1),
    }),
  ],
});
```

### Full example — live widget updates via `ref`

```javascript
import { Text, Button, ref } from "flet-box";

const label = ref();

Button({
  text: "Rename",
  onPress: () => label.update({ text: "Saved!" }),
  ref: label,
});
```

### Caching with `memo`

```javascript
import { memo } from "flet-box";

const parseData = (raw) => JSON.parse(raw);
const parseMemo = memo(parseData);

const first = parseMemo(jsonText); // runs
const second = parseMemo(jsonText); // cached, fast
```

## Actions and variables

An `onPress` is rarely one thing: ask an API, keep the answer, move to another
screen. `runActions` runs that chain over one shared variable store, so the
Studio's preview and an exported app behave the same.

```javascript
import { runActions, setVar, getVar, deleteVar, goTo } from "flet-box";

setVar("user.name", "Ana");
console.log(getVar("user.name"), getVar("user"));   // "Ana", { name: "Ana" }
deleteVar("user.name");                              // the key, not the whole tree

await runActions(
  [
    { type: "request", config: { url: "https://api.example.com/sales", saveAs: "sales" } },
    { type: "setVar", config: { key: "total", value: "{{vars.sales.length}}" } },
    { type: "navigate", config: { screenId: "/summary" } },
  ],
  { onNavigate: (path) => goTo(path) },
);
```

Every action is `{ type, config }`: `setVar` (interpolated, JSON-parsed by
default), `deleteVar`, `request` (the response becomes `saveAs` and `last`),
`navigate`, `snackbar` and `custom`. `{{path}}` resolves against `vars`, the
last result and the run context; a whole-string placeholder keeps the raw value
(a number stays a number). A failing action stops the chain unless its config
sets `stopOnError: false`. The store is reactive: `subscribeVars` hears every
change, and `clearVars` empties it.

## createStore: persistent state with subscribers

`createStore(key, defaults, options)` is the module every app writes by hand:
hydrate from `Storage`, merge defaults, set/patch, save, notify. It is built on
`useState`, so it shares the same state key and a widget can bind to it.

```javascript
import { createStore } from "flet-box";

const prefs = createStore("app.prefs", { quality: "auto", muted: false });

prefs.get("quality");          // "auto"
prefs.set("quality", "1080");   // notify + debounced save
prefs.patch({ muted: true });
prefs.subscribe((next, prev) => paint(next)); // returns an unsubscribe

// A live value for a prop: the engine binds the widget to the store's key.
Switch({ checked: prefs.value("muted") });
```

`options.persist` (default `true`) turns the `Storage` write off;
`options.wait` (default `120` ms) is the debounce. Call `prefs.flush()` on
teardown so a pending write is not lost. Two `createStore` calls with the same
key share one store.

## Notes

- Read the full [State guide](../guides/state.md) for the complete `useState` rules: stable keys, updater functions, immutability, and widget binding.
- `useState` returns `[value, setValue, subscribe]` — `subscribe(cb)` returns an unsubscribe function.
- The returned value is **live**: passing it as a prop (`Text({ text: count })`) binds that
  widget to the key and `setValue` patches it alone, with no app render. Computing with it
  inside a component (`` `Count: ${count}` ``, a ternary, a `.map()`) is a structural read,
  and that does re-render the app — see
  [Reactivity in FletBox](reactivity.md).
- Reads inside an event handler or a `subscribe` callback are never structural, so they
  never cost an app render.
- `memo` caches by serialized arguments; use `memoWithKey` when you want to control the cache key yourself, and `clearMemo` to free memory when the cache grows too large.
- `ref()` returns a function for a widget's `ref` prop; the handle gives you `update(props)` to push new props into the widget.

## Related pages
- [Reactivity in FletBox](reactivity.md) — the full catalogue of every update mechanism.
- [State guide](../guides/state.md) — full `useState` semantics.
- [Text & time](text-and-time.md) — previous chapter.
- [Async, ids & logging](async-ids-log.md) — next chapter.

---

## Continue reading

- **Previous:** [Text & time](text-and-time.md)
- **Next:** [Reactivity in FletBox](reactivity.md)
- **Index:** [Tools index](README.md) · [The FletBox Book](../README.md)

You are reading **Chapter 10 · Tools & Utilities** (4 of 12).