# Right-to-left support

FletBox lays out with the browser's own writing direction instead of a second
layout engine. Two pieces are enough for a right-to-left screen:

1. **`dir`** is a common attribute prop: `Container({ dir: "rtl", children })`
   flips inline flow for the whole subtree (text alignment, `flex-direction:
   row` order, list markers, scroll origin).
2. **Logical side props** resolve against that direction: `marginStart`,
   `marginEnd`, `paddingStart` and `paddingEnd` are the CSS logical properties
   (`margin-inline-start`, …), so the same code puts the gap on the left in
   `ltr` and on the right in `rtl`.

```js
Container({
  dir: "rtl",
  paddingStart: 16,   // right side under rtl
  paddingEnd: 8,      // left side under rtl
  child: Row({ children: [Avatar({}), Text({ text: "مرحبا" })] }),
});
```

## What flips and what does not

- Flips with `dir`: `start`/`end` text alignment, inline order, the logical
  margin and padding props, and anything the browser resolves per direction.
- Does **not** flip: the physical props (`marginLeft`, `paddingRight`, `left`,
  `right` and the `mt/mr/mb/ml` aliases). They name an exact side on purpose,
  which is what you want for a scrollbar or an icon that must stay put.
- `start` and `end` as **inset** props are not logical here: they are the
  `Stack` positioning helpers (`stackPosition`). Use `dir` plus physical
  `left`/`right`, or the logical margin/padding props, for the inline axis.

## Mixing numbers and text

`Text` follows the element direction, so a mixed run (Arabic with a number, a
Latin name inside Arabic copy) is handled by the browser's bidi algorithm. Wrap
an embedded Latin run in `dir: "ltr"` only when the browser guesses wrong.

## Theme and icons

Colors and sizes are direction-free. Icons that carry meaning (an arrow that
says "next") should be mirrored by the app under `rtl`; decorative glyphs do
not need it.
