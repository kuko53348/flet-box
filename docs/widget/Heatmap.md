# Heatmap

A calendar heatmap: one cell per day in week columns, shaded by intensity. The pattern over months is the story, not any single day.

## When to use it

Use it for habits, activity and contributions — the GitHub-style grid people already know how to read.

## Quick start

```javascript
import { Heatmap } from "flet-box";

const activity = Heatmap({
  data: { "2026-06-15": 4, "2026-06-16": 1, "2026-06-17": 7 },
  weeks: 12,
});
```

> The prop table is generated from `src/index.d.ts`; the examples use only documented props.

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `data` | `Record<string, number> \| Array<{ date, value }>` | Value per ISO day, as a map or a list of `{date, value}`. |
| `color` | `Color` | Base hue; intensity is its opacity. |
| `cellSize` | `number` | Cell size in framework units. |
| `weeks` | `number` | Week columns ending at endDate. |
| `endDate` | `Date \| string` | Last day shown; defaults to today. |
| `firstDayOfWeek` | `number` | Weekday the rows start on (0 = Sunday). |
| `locale` | `string` | Locale for month names. |
| `showMonthLabels` | `boolean` | Month captions above their first week. |
| `showLegend` | `boolean` | "Menos … Más" scale under the grid. |
| `onSelect` | `({ date, value }) => void` | Called when a day cell is clicked. |
| `label` | `string \| null` | Accessible name. Without one the chart is decorative. |

### Common props

Every widget also accepts these shared props — see [common props](COMMON_PROPS.md) for the full rules and aliases.

## Full example

```javascript
import { Column, Container, Heatmap, Text } from "flet-box";

export default Container({
  padding: 16,
  child: Column({
    gap: 12,
    children: [
      Text({ text: "Tu actividad", size: 16, weight: "700" }),
      Heatmap({
        data: { "2026-06-15": 4, "2026-06-16": 1, "2026-06-17": 7, "2026-06-20": 2 },
        weeks: 20,
        endDate: "2026-06-21",
      }),
    ],
  }),
});
```
