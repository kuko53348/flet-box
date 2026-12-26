# RadarChart

A radar (spider) chart drawn as SVG: concentric level rings, one axis and label per item, and the value polygon on top.

## When to use it

Use it for skills, health and plan scores — anywhere every axis matters at once and a row of bars would flatten them.

## Quick start

```javascript
import { RadarChart } from "flet-box";

const skills = RadarChart({
  data: [
    { label: "Diseño", value: 82 },
    { label: "Código", value: 64 },
    { label: "Datos", value: 71 },
    { label: "Texto", value: 90 },
    { label: "Audio", value: 45 },
  ],
});
```

> The prop table is generated from `src/index.d.ts`; the examples use only documented props.

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `data` | `RadarChartItem[]` | One axis per entry. |
| `max` | `number` | Scale ceiling; defaults to the series maximum. |
| `size` | `number` | Diameter in framework units. |
| `levels` | `number` | Concentric grid rings. |
| `color` | `Color` | Polygon stroke. |
| `trackColor` | `Color` | Grid and axis ink. |
| `fillColor` | `Color \| null` | Polygon fill; defaults to `color`. |
| `fillOpacity` | `number` | Polygon fill alpha, 0..1. Defaults to 0.18. |
| `strokeWidth` | `number` | Polygon stroke width in framework units. Defaults to 2. |
| `showPoints` | `boolean` | Draw the vertex dots. Defaults to true. |
| `showLabels` | `boolean` | Axis labels around the chart. |
| `labelSize` | `number` | Axis label size in framework units. |
| `label` | `string \| null` | Accessible name. Without one the chart is decorative. |

### Common props

Every widget also accepts these shared props — see [common props](COMMON_PROPS.md) for the full rules and aliases.

## Full example

```javascript
import { Column, Container, RadarChart, Text } from "flet-box";

export default Container({
  padding: 16,
  child: Column({
    gap: 12,
    alignItems: "center",
    children: [
      Text({ text: "Perfil del equipo", size: 16, weight: "700" }),
      RadarChart({
        data: [
          { label: "Diseño", value: 82 },
          { label: "Código", value: 64 },
          { label: "Datos", value: 71 },
          { label: "Texto", value: 90 },
          { label: "Audio", value: 45 },
        ],
        max: 100,
        size: 240,
      }),
    ],
  }),
});
```
