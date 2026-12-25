# Testing

FletBox is checked by the tooling it ships. The rule behind every command
below: a check exists so a person does not have to remember the rule.

## The commands

| Command | What it proves |
| --- | --- |
| `npm test` | Every checker in one run: syntax, prop registry, docs, a11y, skills, bundle budget, snippets… One summary, one exit code. |
| `npm run test:browser` | The browser suites (the regression harness and the widget behaviour tests) in a real Chrome. |
| `node scripts/run-browser-tests.mjs --firefox` | The same harnesses in Firefox over WebDriver BiDi (skipped when Firefox is not installed). |
| `node scripts/run-browser-tests.mjs --webkit` | The same harnesses in WebKit through Playwright or Safari's `safaridriver` (skipped with the reason when neither is available). |
| `npm run test:visual` | The visual baseline: the gallery and the extra surfaces in both themes, compared with `scripts/visual-baseline.json`. |
| `npm run verify` | An app's version of the same loop: parse, gates, its own test scripts. |
| `flet-box lint` / `flet-box structure` | The style gate and the structural gate on their own. |
| `flet-box report` | Every file of the project with its verdict and the next step (read-only). |
| `flet-box tools` | The map from a question to the command that answers it. |

Run `npm test` before you believe a change is done, and the browser suite when
you touched anything that renders.

## The regression harness

`tests/regression.test.js` is one page of guards, each one a bug that was
fixed once. Its helpers are the shape to copy:

```javascript
await t("Widget: what it must do now", async () => {
  // The comment says which bug this guard remembers.
  const widget = mount(W.SomeWidget({ value: 1 }));
  ok(widget.getAttribute("role") === "slider", `role ${widget.getAttribute("role")}`);
  await wait(20);
  widget.remove();
});
```

- `t(name, fn)` runs one guard (it may be async) and records pass or fail.
- `ok(condition, message)` throws with the message: the message is what a
  failure prints, so it carries the measured value.
- `mount(widget)` puts it in the document (layout exists), `wait(ms)` waits a
  timer, and both are needed for anything measured.
- Remove what you mounted.

## Red first

A guard is written *before* the fix and watched fail for the right reason:
red with the bug, green with the fix. A guard that never failed proves nothing
about the bug, only that the code runs. When the change is a pure refactor (a
constant moved, an allocation hoisted) there is no red to have: say so in the
ROADMAP entry and keep a parity guard instead.

## Where a test goes

- A widget's behaviour or a layout measurement → the browser harness.
- A checker's rule → the checker's own self-test script (each rule is proven
  by breaking it and by obeying it).
- A generated surface (docs, snippets, api.json) → the gate that compares it
  with its source, plus regenerating the source of truth.

The bundle budget and the visual baseline are tests too: a change that grows
the bundle prints the number that grew, and `--write-baseline` is the receipt.

## Browser matrix and visual surfaces

Chrome is the default browser; `--firefox` and `--webkit` run the same
harnesses in the other engines and print a skip when their driver is not
installed (see [compatibility](compatibility.md)).

The visual baseline measures two pages in both themes: `tests/visual.html`
(the widget gallery) and `tests/visual-surfaces.html` (Alert info/error,
Markdown, DataTable, NumberInput, EmptyState, IconButton, Spinner, Toggle).
Both import the same measurement module (`tests/visualMeasure.js`) and pin the
root font-size, font family and line-height so two machines report the same
numbers. When an intended visual change lands, regenerate the baseline with
`node scripts/check-visual.mjs --write-baseline` and commit the receipt.
