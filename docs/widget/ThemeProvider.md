# ThemeProvider

A one-line theme setter: when `theme` is given it applies that palette app-wide and returns `children` unchanged. It does not scope the theme to its subtree — the whole page repaints.

## When to use it

Use it at the top of an app that decides the theme from its own state, or in a preview that is allowed to repaint the screen. Omit `theme` and it is a no-op.

## Quick start

```javascript
import { Text, ThemeProvider } from "flet-box";

const themed = ThemeProvider({ theme: "dark", children: Text({ text: "Dark page" }) });
```

> The prop table is generated from `src/index.d.ts`; the examples use only documented props.

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `children` | `Widget` | An array of child widgets. Alias: `child` for a single child. |
| `theme` | `'light' \| 'dark' \| string \| ThemeProviderTheme` | Palette name, accent id, `{ light, dark }` palettes, flat tokens, accent preset, or `{ accent, surfaces }` — see below. |

## Examples

### Everyday

```javascript
import { Container, Text, ThemeProvider } from "flet-box";

const fromState = ThemeProvider({
  theme: isDark ? "dark" : "light",
  children: Container({ padding: 16, child: Text({ text: "Decided by the app" }) }),
});
```

### Full

```javascript
import { Column, Switch, Text, ThemeProvider } from "flet-box";

const page = ThemeProvider({
  theme: readerPrefersDark ? "dark" : "light",
  children: Column({
    gap: 12,
    children: [
      Text({ text: "Settings", size: 20, fontWeight: 600 }),
      Switch({ label: "Dark mode", value: readerPrefersDark, onPress: toggle }),
    ],
  }),
});
```

## Tips

- `theme: "light"` or `"dark"` calls `setTheme`, which stores the choice; omit the prop to leave the reader's theme alone.
- An object `theme` never stores a preference: `{ light, dark }` token objects merge via `registerPalette`, a flat token object merges into the active palette, an accent preset (`{ id, light, dark }`) or `{ accent, surfaces }` registers/applies that accent, and an unknown shape is ignored.
- It is not a scoped provider: if you need one subtree in another palette, a `Container` with explicit colors is the honest tool.

## Accessibility

- Both shipped palettes are measured for contrast; a custom color inside the subtree must be checked against the palette you force.

## Behavior

- Returns `children` as-is, so it adds no DOM node of its own.
- The theme change is global and immediate; widgets already on screen repaint through the normal theme subscription.

## Related widgets

- [ThemePicker](ThemePicker.md)
- [Container](Container.md)
- [Text](Text.md)

---

## Continue reading

- **Previous:** [JoinedGroup](JoinedGroup.md)
- **Next:** [Card](Card.md)
- **Index:** [Widget index](README.md) · [Start here](START_HERE.md)

You are reading **Chapter 2 · Interaction basics** (14 of 14).
