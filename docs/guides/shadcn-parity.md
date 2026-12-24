# Reproducing shadcn/ui in FletBox

shadcn/ui (https://ui.shadcn.com/) is a catalogue of composable, accessible
React components. FletBox is not a React port: it is a vanilla-JS framework
where every UI piece is a function call that returns a real element, and every
configuration value is a **flat prop**. This guide is the strategy for
reproducing the shadcn catalogue here, the rule for translating each API, and
the current mapping.

## The strategy

1. **Inventory the source name.** Read the shadcn entry (component, prop and
   state) and decide what it actually is:
   - a flat prop the engine already routes (aspect ratio, direction, sizes);
   - a composition of existing widgets (Sheet, ToggleGroup, AI elements);
   - a missing primitive that is worth its own widget (Kbd, HoverCard, Spinner,
     Toggle).
2. **Build the smallest missing primitive with the canonical widget shape**
   (see [widget-structure.md](widget-structure.md)): one `WidgetFactory` root,
   `widgetName`, `composeUpdate` for owned props, idempotent `onUnmount`
   disposers, no hand-written DOM styles, no style object, no second renderer.
3. **Translate the API to flat props.** Tailwind classes are not part of the
   API: `className` becomes the flat prop that means the same
   (`padding`, `gap`, `bgColor`, `borderRadius`, `color`, `fontSize`,
   `fontWeight`, `boxShadow`, `width`, `maxWidth`, `flex`, `align`, `justify`).
   The `style` object is deliberately rejected by the engine; `css` exists only
   as the escape hatch for a custom property or a CSS feature with no flat prop.
4. **Resolve variants and sizes as words, not CSS.** `variant` names a design
   (`filled`, `tonal`, `outlined`, `text`, `ghost`, `destructive` on Button;
   `contained`, `outlined`, `ghost` on Accordion; `underline`, `filled`,
   `slider`, `pills` on Tabs), and `size` is the preset word or the framework
   number. A variant with no state is not a new widget.
5. **Make it adaptive by default.** Every routed prop accepts a breakpoint map
   `{ xs, sm, md, lg, xl }` (nearest smaller step inherits; 0/560/768/1024/1280).
   Widget-owned props resolve the same maps: `Row` `columns`/`col`,
   `GridView`/`ListView` `columns`/`crossAxisCount` (live on crossings, including
   the virtual grid), `Button` `size`/`variant`, and `ButtonGroup` `multiple`.
   `adaptive: false` opts a widget out. The default app template is adaptive.
   `Scaffold` turns a `leftNavBar` (including a `CollapsibleSideBar`) into the drawer
   below `navBreakpoint` (default `"md"`): with a `bottomBar` the app bar gets the
   hamburger menu, and without one a hamburger FAB opens the drawer. Crossing the
   breakpoint in either direction repaints only the shell chrome.
6. **Keep the visual system.** Colors come from `colors.*` tokens in both
   palettes (no hex literals in app code), spacing/radius/type from
   `SPACING_SCALE` / `RADIUS_SCALE` / `TYPE_SCALE`, and lengths from framework
   units (numbers become rem; pixels stay only for canvas, measured geometry,
   hairline borders, insets and shadows). Charts use `chart1`…`chart5`.
7. **Prove it before shipping.** Write the guard red first in
   `tests/regression.test.js` (or a dedicated harness), then implement and get
   it green. Also keep `tests/widget-smoke.test.js` (every widget constructs),
   `tests/props-full.test.js` (every prop reaches the DOM), the prop registry,
   `index.d.ts`, generated widget docs, snippets and the browser suite green.
   Check the result at 320/375/768/1280 px.

## Flat-prop translation table

| shadcn / Tailwind habit | FletBox flat prop |
| --- | --- |
| `className="p-4 rounded-lg border bg-card text-card-foreground"` | `padding: 16, borderRadius: 12, border: "1px solid", bgColor: colors.card, color: colors.text` |
| `flex items-center gap-2` | `display: "flex", alignItems: "center", gap: 8` |
| `grid grid-cols-3 gap-4` | `display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 16` |
| `hidden md:flex` | `display: { xs: "none", md: "flex" }` |
| `w-full max-w-md` | `width: "100%", maxWidth: 448` |
| `text-sm font-semibold text-muted-foreground` | `fontSize: 14, fontWeight: 600, color: colors.textSecondary` |
| `disabled` | `disabled: true` (the widget also drops the handler) |
| `aria-label="Search"` | `"aria-label": "Search"` (any `aria-*`/`data-*` passes through) |
| `onClick` | `onPress` (engine alias: `onClick`, `onTap` on widgets that support them) |
| `value / defaultValue / onChange` | `value` + `onChange(next, event)` as documented per widget |
| `style={{ color: "red" }}` | `color: "red"`, or `css: { ... }` only for a custom property |
| `variant="outline"` | `variant: "outlined"` / `"outline"` depending on the widget; see its doc page |
| `size="sm"` | `size: "small"` (or a number in framework units on charts) |

## Complete mapping (shadcn/ui list, December 2026)

| shadcn/ui | FletBox | Status |
| --- | --- | --- |
| Accordion | `Accordion`, `AccordionGroup` | direct |
| Alert | `Alert` | direct |
| Alert Dialog | `AlertDialog` | direct |
| Aspect Ratio | `aspectRatio` prop on every widget | prop |
| Attachment | `FilePicker` + `Container` + `Text` | composition (AI element) |
| Avatar | `Avatar`, `AvatarGroup` | direct |
| Badge | `Chip` (pill), `Badge` (overlay counter) | direct |
| Breadcrumb | `Breadcrumb` | direct |
| Bubble | `Container` + `Text` | composition (AI element) |
| Button | `Button`: `filled`, `tonal`, `outlined`, `text`, `ghost`, `destructive`; `small/medium/large` | direct |
| Button Group | `ButtonGroup` (single or `multiple: true`), `JoinedGroup` | direct / multiple mode |
| Calendar | `Calendar` | direct |
| Card | `Card` | direct |
| Carousel | `Carousel` | direct |
| Chart | `Chart`, `CircularChart`, `Sparkline`, `MiniBars`, `RadarChart`, `Gauge`, `FunnelChart`, `Heatmap`, `Rings`, `Waveform`, `CircularBar`, `ProgressBar` | direct (12 designs) |
| Checkbox | `Checkbox`, `CheckboxGroup` | direct |
| Code Block | `CodeViewer`, `CodeEditor` | direct |
| Collapsible | `Accordion` | direct |
| Combobox | `Autocomplete`, `Dropdown` (`enableFilter`) | direct |
| Command | `CommandPalette` | direct |
| Context Menu | `ContextMenu` | direct |
| Data Table | `DataTable` | direct |
| Date Picker | `DatePicker`, `Calendar` | direct |
| Dialog | `Modal` | direct |
| Direction | `dir` prop + logical `marginStart`/`paddingEnd` props | prop |
| Drawer | `Drawer`, `BottomSheet` | direct |
| Dropdown Menu | `Dropdown`, `Menu` | direct |
| Empty | `EmptyState` | direct |
| Field | `Input` (`label`, `helper`, `error`, `required`, `prefix`, `suffix`) | direct |
| Hover Card | `HoverCard` | direct (new) |
| Input | `Input` | direct |
| Input Group | `Input` `prefix`/`suffix`/`iconLeft`/`iconRight` | composition |
| Input OTP | `OTP` | direct |
| Item | `ListTile` | direct |
| Kbd | `Kbd` (`text` or `keys`) | direct (new) |
| Label | `Text` (`label` prop on fields) | direct |
| Marker | `Text` + `Container` | composition (AI element) |
| Menubar | `MenuBar` | direct |
| Message / Message Scroller | `Column` + `ListView` | composition (AI element) |
| Native Select | `Dropdown` | composition |
| Navigation Menu | `Tabs`, `MenuBar`, `AppShell` | composition |
| Pagination | `Pagination` | direct |
| Popover | `Popover` | direct |
| Progress | `ProgressBar`, `CircularBar` | direct |
| Questionnaire | `Column` + `RadioGroup`/`CheckboxGroup` | composition (AI element) |
| Radio Group | `Radio`, `RadioGroup` | direct |
| Resizable | `Splitter` | direct |
| Scroll Area | `overflow: "auto"`, `ScrollRow` | prop / composition |
| Select | `Dropdown`, `MultiSelect` | direct |
| Separator | `Divider` | direct |
| Sheet | `BottomSheet`, `Drawer`, `Modal` | direct |
| Sidebar | `AppShell`, `CollapsibleSideBar`, `NavigationRail` | direct / composition |
| Skeleton | `Skeleton` | direct |
| Slider | `Slider`, `RangeSlider` | direct |
| Spinner | `Spinner` | direct (new) |
| Switch | `Switch` | direct |
| Table | `DataTable` | direct |
| Tabs | `Tabs` (`underline`, `filled`, `slider`, `pills`) | direct |
| Textarea | `TextArea` | direct |
| Toast / Sonner | `SnackBar`, `toast()`, `clearToasts()` | direct |
| Toggle | `Toggle` | direct (new) |
| Toggle Group | `ButtonGroup` (`multiple: true` for multi-select) | direct |
| Tooltip | `Tooltip` | direct |
| Trace | `Column` + `Text` | composition (AI element) |
| Typography | `Text` (`type`, `size`, `weight`, `styles`) | direct |

Meta entries in the shadcn site (`aria`, `base`, `radix`) are not components and
have no FletBox counterpart to reproduce.

## Why the AI Elements are compositions

Attachment, Bubble, Code Block, Marker, Message, Message Scroller, Questionnaire
and Trace have no fixed visual primitive: each is a layout recipe over existing
widgets. Building them as separate widgets would duplicate `Container`,
`ListView`, `FilePicker`, `Text` and `Input`. Apps compose them, and the flat
props keep the composition readable.

## Checklist for the next shadcn entry

- [ ] It is reproducible with flat props (no `style` object, no foreign framework).
- [ ] It maps to a direct widget, a prop, or an explicit composition.
- [ ] The widget has a canonical `WidgetFactory` root, `widgetName`, `composeUpdate` and idempotent `onUnmount`.
- [ ] Props are in the registry where routed, and declared in `src/index.d.ts`.
- [ ] It is adaptive by default (breakpoint maps on the props it owns).
- [ ] It uses theme tokens, the design scales and framework units.
- [ ] A red-first guard in `tests/regression.test.js` proves it; smoke, props-full, docs, snippets and browser suites stay green.
