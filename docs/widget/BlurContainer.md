# BlurContainer

A wrapper that sizes to its content and paints one blurred canvas behind
it. The wrapper, the back layer and the front content all share the same
`borderRadius`, so the clipped edges match exactly, while whatever sits in
`child`/`children` stays sharp in front — only the back layer takes the
blur.

## When to use it

Use it for frosted panels, blurred hero backgrounds and glass cards: the
back canvas takes the image (or a translucent tint), the blur amount and
the opacity; the wrapper takes the radius, border and shadow. With no
image the blur is a backdrop blur (frosted glass over whatever sits behind
the widget), so no image is ever required.

## Quick start

```javascript
import { BlurContainer, Column, Text, Button } from "flet-box";

const panel = BlurContainer({
  blur: 6,
  bgImage: "assets/city.jpg",
  bgSize: "cover",
  borderRadius: 16,
  shadow: "0 12px 32px rgba(0, 0, 0, 0.28)",
  children: [
    Column({
      padding: 20,
      gap: 8,
      children: [
        Text({ text: "Panel con fondo difuminado", size: 20, weight: "700" }),
        Button({ text: "Descubrir", iconLeft: "explore" }),
      ],
    }),
  ],
});

// Sin imagen: el blur actúa sobre lo que hay detrás (frosted glass).
const glass = BlurContainer({
  blur: 8,
  backgroundColor: "rgba(255, 255, 255, 0.12)",
  borderRadius: 16,
  child: Text({ text: "Contenido nítido delante" }),
});
```

> The prop table is generated from `src/index.d.ts`; the examples use only documented props.

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `children` | `Widget[] \| Widget \| string` | Front content, kept sharp above the blurred canvas. |
| `child` | `Widget \| string` | Single front child; `children` wins when both are set. |
| `width` | `number \| string` | Width of the wrapper; defaults to `"fit-content"` so it hugs its content. |
| `maxWidth` | `number \| string` | Maximum width of the wrapper; defaults to `"100%"`. |
| `blur` | `number` | Blur amount (px, default 6) of the back canvas; 0 keeps it sharp. Aliases: `bgBlur`, `backdropBlur` (precedence in that order). |
| `bgBlur` | `number` | Alias of `blur`. |
| `backdropBlur` | `number` | Alias of `blur`, consumed by the canvas instead of reaching the wrapper; with no image it is the frosted-glass amount. |
| `bgImage` | `string` | Background image of the back canvas, blurred by `blur`. |
| `bgSize` | `string` | Background size of the canvas image. |
| `bgPosition` | `string` | Background position of the canvas image. |
| `bgRepeat` | `string` | Background repeat of the canvas image. |
| `backgroundColor` | `Color` | Canvas tint under the image — or the frosted fill without one. Alias: `bgColor`. |
| `bgColor` | `Color` | Alias of `backgroundColor`. |
| `borderRadius` | `number \| string` | Corner radius (default 16) applied to the wrapper, the canvas and the front content alike. |
| `shadow` | `string` | Box shadow of the wrapper. Alias: `boxShadow`. |
| `boxShadow` | `string` | Alias of `shadow`. |
| `border` | `string` | Border drawn around the wrapper, clipped to the same radius. |
| `elevation` | `number \| string` | Shadow depth level (`SHADOW_LEVELS`, as in `Card`) or a shadow string; `shadow`/`boxShadow` win over it. |
| `opacity` | `number` | Opacity of the whole widget (the common prop). |
| `bgOpacity` | `number` | Opacity of the back canvas only; the content stays opaque. |

### Common props

Every widget also accepts the shared props — see [common props](COMMON_PROPS.md) for the full rules and aliases. `BlurContainer` defaults its width to `fit-content` (the wrapper hugs its content) with `maxWidth: "100%"`; set `width`/`height` when it should take a fixed size instead.
