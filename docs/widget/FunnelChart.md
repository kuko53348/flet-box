# FunnelChart

A funnel chart: one bar per stage, sized by its share of the first stage, with the label, value and percentage read at a glance.

## When to use it

Use it for conversion steps — visits, signups, checkout — when the drop-off between stages is the story.

## Quick start

```javascript
import { FunnelChart } from "flet-box";

const funnel = FunnelChart({
  data: [
    { label: "Visitas", value: 24100 },
    { label: "Registro", value: 14900 },
    { label: "Carrito", value: 9200 },
    { label: "Pago", value: 5100 },
  ],
});
```

> The prop table is generated from `src/index.d.ts`; the examples use only documented props.

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `data` | `FunnelChartItem[]` | One stage per entry, widest first by convention. |
| `color` | `Color` | Bar color when an entry carries none. |
| `barHeight` | `number` | Bar height in framework units. |
| `showPercent` | `boolean` | Share of the first stage beside each value. |
| `showValue` | `boolean` | Raw value beside each label. |
| `label` | `string \| null` | Accessible name. Without one the chart is decorative. |

### Common props

Every widget also accepts these shared props — see [common props](COMMON_PROPS.md) for the full rules and aliases.

## Full example

```javascript
import { Column, Container, FunnelChart, Text } from "flet-box";

export default Container({
  padding: 16,
  child: Column({
    gap: 12,
    children: [
      Text({ text: "Embudo de compra", size: 16, weight: "700" }),
      FunnelChart({
        data: [
          { label: "Visitas", value: 24100 },
          { label: "Registro", value: 14900 },
          { label: "Carrito", value: 9200 },
          { label: "Pago", value: 5100 },
        ],
        barHeight: 28,
      }),
    ],
  }),
});
```
