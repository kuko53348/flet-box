# Inspector

Inspector renders a read-only tree that drills into a widget's props, children and element structure. It is a debugging aid for understanding how a composition is built.

## When to use it

Use it during development to inspect the live structure and props of a widget tree.

## Quick start

```javascript
import { Button, Inspector } from "flet-box";

const debug = Inspector({
  widget: Button({ text: "Save" }),
});
```

> The prop table is generated from `src/index.d.ts`; the examples use only documented props.

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `widget` | `Widget` | The DOM node or widget to inspect. |
| `indent` | `number` | Starting indentation depth of the printout; each level is two spaces. |

## Examples

### Everyday

```javascript
import { Card, Inspector, Text } from "flet-box";

const debug = Inspector({
  widget: Card({
    padding: 16,
    child: Text({ text: "Profile" }),
  }),
  indent: 1,
});
```

### Full

```javascript
import { Button, Container, Inspector, Text } from "flet-box";

const debug = Inspector({
  widget: Container({
    padding: 16,
    direction: "column",
    gap: 8,
    children: [
      Text({ text: "Header" }),
      Button({ text: "Save" }),
    ],
  }),
  indent: 2,
});
```

## Tips

- Pass the widget instance you want to examine to widget; the tree follows its current children.
- Any plain props object — even `Inspector({ indent })` without `widget` — paints the view (with the nothing-to-inspect message), while a DOM node keeps the string-builder form used by `printWidgetCode`.
- Increase indent shifts the whole printout right; it is a depth count, not a pixel gap.
- Remove Inspector from production screens since it is a diagnostic tool.

## Accessibility

- The tree is text-based and readable; keep surrounding labels so users know what is being inspected.

## Behavior

- Inspector walks the widget's props and children at render time and does not modify the inspected widget.
- Re-rendering the parent refreshes the inspected values.

## Related widgets

- [CodeViewer](CodeViewer.md)
- [TreeView](TreeView.md)
- [Text](Text.md)

---

## Continue reading

- **Previous:** [QRCode](QRCode.md)
- **Next:** [AdSense](AdSense.md)
- **Index:** [Widget index](README.md) · [Start here](START_HERE.md)

You are reading **Chapter 6 · Data, rich content & effects** (12 of 17).
