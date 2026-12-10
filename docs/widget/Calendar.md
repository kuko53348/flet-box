# Calendar

A month calendar with navigation arrows, a selected day, a today marker and optional dots on marked days. It fills its parent's width and renders in the reader's theme.

## When to use it

Use it for booking flows, planners and any form that needs a date: the day cells are real buttons, the selected day is announced to assistive tech, and `onSelect` hands you the ISO day.

## Quick start

```javascript
import { Calendar } from "flet-box";

const calendar = Calendar({
  value: "2026-06-15",
  markedDays: ["2026-06-20", "2026-06-27"],
  onSelect: (iso) => console.log("Día elegido:", iso),
});
```

> The prop table is generated from `src/index.d.ts`; the examples use only documented props.

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `value` | `Date \| string \| { year, month, day } \| null` | Selected day (month is 0-based in objects). |
| `month` | `string \| { year, month }` | Visible month (`"2026-06"`); defaults to the selected month or today. |
| `markedDays` | `string[]` | ISO days that carry a dot under the number. |
| `min` | `Date \| string` | Earliest selectable day. |
| `max` | `Date \| string` | Latest selectable day. |
| `firstDayOfWeek` | `number` | Weekday the columns start on (0 = Sunday). Defaults to Monday. |
| `locale` | `string` | Locale for month and weekday names. |
| `showHeader` | `boolean` | Month title with previous/next arrows. |
| `disabled` | `boolean` | Blocks every day. |
| `onSelect` | `(iso: string) => void` | Fired with the ISO day when a day is tapped. |
| `onPress` | `(iso: string) => void` | Alias of `onSelect`. |
| `onMonthChange` | `(month: { year, month }) => void` | Fired with `{year, month}` (month 1-based) on navigation. |
| `selectedColor` | `Color` | Selected day plate. |
| `selectedTextColor` | `Color` | Ink of the selected day. |
| `todayColor` | `Color` | Ink of today when it is not selected. |
| `markedColor` | `Color` | Dot under marked days. |
| `label` | `string` | Accessible name; defaults to the visible month. |

### Common props

Every widget also accepts these shared props — see [common props](COMMON_PROPS.md) for the full rules and aliases.

## Methods

- `getValue()` — the selected day as `"YYYY-MM-DD"`, or `null`.
- `setValue(value)` — selects a day (same shapes as the `value` prop) and shows its month.
- `getMonth()` — the visible month as `{ year, month }` with month 1-based.

`update({ value, month, markedDays, min, max, ... })` repaints with the new values; navigating with the arrows fires `onMonthChange` but never `onSelect`.

## Full example

```javascript
import { Calendar, Column, Container, Text } from "flet-box";

const picked = Text({ text: "Sin fecha elegida" });

const calendar = Calendar({
  value: "2026-06-15",
  markedDays: ["2026-06-20"],
  min: "2026-06-01",
  onSelect: (iso) => picked.update({ text: `Elegido: ${iso}` }),
});

export default Container({
  padding: 16,
  child: Column({
    gap: 12,
    children: [calendar, picked],
  }),
});
```
