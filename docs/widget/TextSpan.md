# TextSpan

An inline span with its own styles, for rich text inside `Text`. Unlike `Text`, a `TextSpan` renders a single `<span>` and never owns layout.

## When to use it

Use `TextSpan` inside a `Text`'s `spans` array so a run of text can carry its own size, weight, color, or decoration without splitting it into separate widgets.

## Quick start

```javascript
import { Text, TextSpan } from "flet-box";

const rich = Text({
  text: "Hello ",
  spans: [{ text: "world", bold: true, color: "red" }],
});
```

> The prop table is generated from `src/index.d.ts`; the examples use only documented props.

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `text` | `string` | The span's text content. |
| `bold` | `boolean` | Bold weight (`700`). |
| `italic` | `boolean` | Italic style. |
| `color` | `Color` | Foreground color. |
| `size` | `number` | Font size (rem). |
| `weight` | `number \| string` | CSS `font-weight` when `bold` is not used. |
| `underline` | `boolean` | Underline decoration. |
| `strikethrough` | `boolean` | Line-through decoration. |

## Rich text in Text

`Text` accepts a `spans` array; the spans replace the plain content and each keeps its own styles. The base `Text` props (size, color, align, ...) still apply to the container.

```javascript
Text({
  text: "Save ",
  spans: [
    { text: "this", bold: true },
    { text: " as draft", italic: true, color: "gray" },
  ],
});
```