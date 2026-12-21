# Reveal

Wraps content and plays an entrance when it scrolls into view. One
`IntersectionObserver` watches the wrapper, runs the preset on the child on
the first intersection and disconnects; the observer is released on unmount.
With no observer available, or when the reader asked for reduced motion, the
content is simply there.

## When to use it

Use it for sections below the fold, cards or lists that should animate in as
the reader reaches them. Do not wrap chrome that is already visible at load:
an entrance on the first screen is noise, not feedback.

## Quick start

```javascript
import { Reveal, Card, Text } from "flet-box";

const section = Reveal({
  child: Card({ child: Text({ text: "Aparece al hacer scroll" }) }),
});
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `child` | `Widget` | The content to reveal when it scrolls into view. |
| `onEnter` | `string` | Preset played on the child when it becomes visible (see AnimatedBox); defaults to `fadeInUp`. |
| `threshold` | `number` | Share of the wrapper that must be visible before the entrance runs (0.2 by default). |
| `rootMargin` | `string` | Observer margin around the viewport (0px by default). |
| `once` | `boolean` | Reveal only the first time it becomes visible (true by default); set false to replay on every entry. |

### Common props

Every widget also accepts the shared props — see [common props](COMMON_PROPS.md).

## Behavior

- The observer uses `threshold` and `rootMargin` straight from the props.
- With `once: true` (default) the observer disconnects after the first reveal;
  with `once: false` it replays each time the wrapper re-enters the viewport.
- `prefersReducedMotion()` skips the animation and renders the child as-is.

## Related widgets

- [AnimatedBox](AnimatedBox.md)
- [ParallaxBox](ParallaxBox.md)
