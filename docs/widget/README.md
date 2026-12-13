# Widgets: the FletBox book

This directory is a book. Read it in order to go from your first widget to complete, data-rich compositions. Every page links to the previous and next page, so you can follow it like a tutorial — or jump straight to a widget from the alphabetical index below.

If you have never used FletBox, begin with [Start here](START_HERE.md), then follow the reading path.

## How to read this book

- Chapters go from **basic to advanced**. Read them top to bottom the first time.
- Every widget page ends with a **Continue reading** block: previous page, next page, and a link back here.
- Every widget also accepts the [common props](COMMON_PROPS.md) — layout, spacing, color, typography, borders, events and aliases.
- Related widgets at the bottom of each page are clickable, so you can branch off whenever you are curious.

Related guides: [Build your first FletBox app](../guides/app-templates.md) · [Routing with FletBox](../guides/router.md) · [FletBox CLI](../cli/README.md).

Every page here has a live twin: **[the widget gallery](https://kuko53348.github.io/flet-box-widgets-exemples/)** renders each example in the browser and prints the call that made it under the result, so you can read a property table and see the same prop move something.

## The reading path

### Chapter 1 · First steps: the core mental model

_layout and the core mental model_

1. [Text](Text.md) — Renders a string as inline text or as a heading, with control over size, weight, color, alignment, and inline styles.
2. [Container](Container.md) — General-purpose surface box
3. [Row](Row.md) — Horizontal flex layout that places its children side by side
4. [Column](Column.md) — Vertical flex layout that stacks its children one below another
5. [Stack](Stack.md) — Overlay container: every child after the first paints in the same box, anchored by a nine-point `alignment` or by its own edges.
6. [Icon](Icon.md) — Material icon glyph rendered as a span
7. [Image](Image.md) — Renders an image element from a URL or path

### Chapter 2 · Interaction basics

_the widgets users click and type into_

8. [Button](Button.md) — Interactive button with filled, outlined, and text variants, size presets, optional icons, and press feedback.
9. [Input](Input.md) — A text field that handles labels, placeholder text, input types, icons, validation, and change events in one widget.
10. [FilePicker](FilePicker.md) — A drop zone that opens the native file dialog on press and also accepts dragged files, reporting the chosen File objects.
11. [Checkbox](Checkbox.md) — A square checkbox with a check mark that represents an independent true/false choice.
12. [Radio](Radio.md) — A single-selection control that renders a circular radio button
13. [Switch](Switch.md) — An iOS-style toggle switch with a sliding knob that represents an on/off state.
14. [Slider](Slider.md) — A draggable range input that selects a numeric value along a track between min and max.
15. [RangeInput](RangeInput.md) — A native `<input type="range">` for the cases where the custom Slider's styling does not fit, such as a heavily CSS-styled native range.
16. [Dropdown](Dropdown.md) — A select control that shows the current choice and opens a menu of options when clicked.
17. [Rating](Rating.md) — A row of star icons that captures or displays a score up to max
18. [ThemePicker](ThemePicker.md) — A row of two-tone squares, one per accent family, that picks the color the screen paints its buttons, icons and plates with.
19. [ThemeToggle](ThemeToggle.md) — A round switch that flips the app between light and dark: the sun and the moon trade places with a short rotate-and-fade.
20. [ThemeSystem](ThemeSystem.md) — The whole theme system as one panel: brightness, following the operating system, contrast, the accent families as palette rows, a custom color, and dynamic color with the palettes as fallback.
21. [ButtonGroup](ButtonGroup.md) — A row of toggle buttons that act as one control: with `joined` on, the outer ends are round (32), the seams between neighbours stay tight (16) and neighbours sit flush with no gap, so the group reads as one container.
22. [JoinedGroup](JoinedGroup.md) — A container that joins any children into one surface: outer corners round (32), seams tight (16), whenever `joined` is on.
23. [ThemeProvider](ThemeProvider.md) — A one-line theme setter: when `theme` is given it applies that palette app-wide and returns `children` unchanged

### Chapter 3 · Layout, cards and lists

_cards, lists, grids and content rows_

24. [Card](Card.md) — A rounded, optionally elevated surface that groups related content into a single tappable unit.
25. [Divider](Divider.md) — A thin horizontal or vertical line that separates sections of content
26. [ListTile](ListTile.md) — A single row with leading, title, subtitle, and trailing slots
27. [ListView](ListView.md) — Virtualized scrollable list that keeps only the visible rows plus a buffer in the DOM, so large datasets stay responsive.
28. [GridView](GridView.md) — A real CSS grid (`display: grid`): every cell is in the DOM, laid out in a fixed number of columns
29. [Avatar](Avatar.md) — A compact identity chip that shows a profile image, the person's initials, or a fallback icon
30. [Badge](Badge.md) — Wraps a child widget and overlays a small count or status marker at one of its corners
31. [Chip](Chip.md) — A compact, pill-shaped label for tags, filters, and selections

### Chapter 4 · Feedback and overlays

_dialogs, sheets, notifications and progress_

32. [AlertDialog](AlertDialog.md) — A pre-styled confirmation dialog built on Modal, with a variant icon, message and confirm/cancel buttons.
33. [Modal](Modal.md) — A centered dialog over a dimmed overlay that holds a title, content and a row of actions.
34. [BottomSheet](BottomSheet.md) — A panel that slides up from the bottom of the screen over a dimmed overlay.
35. [SnackBar](SnackBar.md) — A transient toast that appears at the edge of the screen, reports a short message, and dismisses itself.
36. [Tooltip](Tooltip.md) — Wraps a child widget and shows a labeled overlay bubble on hover or focus
37. [Menu](Menu.md) — A trigger button that opens an anchored menu of actions
38. [ProgressBar](ProgressBar.md) — A horizontal bar that visualizes completion from zero to max
39. [CircularBar](CircularBar.md) — A circular or radial progress indicator drawn on canvas
40. [Skeleton](Skeleton.md) — Renders animated placeholder blocks that stand in for content while it loads
41. [FloatingActionButton](FloatingActionButton.md) — A circular, elevated button that floats over content and can expand into a labeled pill or circular action menu.
42. [Pagination](Pagination.md) — Renders page controls derived from totalItems and pageSize, with optional first/last and prev/next buttons

### Chapter 5 · Navigation and flows

_multi-step flows, trees and rotating content_

43. [Stepper](Stepper.md) — A multi-step progress indicator that shows each step as a circle, number or icon and reveals the active step's content.
44. [NavigationRail](NavigationRail.md) — A vertical navigation bar: one destination per item, an active pill, optional badges, and a compact mode that keeps only the icons.
45. [KanbanBoard](KanbanBoard.md) — A board of columns where a card moves from one column to another by dragging it: the connected board an order pipeline, a CRM or a production plan is drawn as.
46. [Accordion](Accordion.md) — A collapsible panel that hides a title bar with expandable content beneath it
47. [TreeView](TreeView.md) — Renders a collapsible hierarchy from nodes, each with an id, label, optional icon, badge and children
48. [Carousel](Carousel.md) — Cycles through items one at a time with optional arrows, dots and autoplay
49. [InstallButton](InstallButton.md) — A floating button that appears only when the browser is ready to install the app as a PWA

### Chapter 6 · Data, rich content & effects

_tables, charts, rich text, ads and motion_

50. [DataTable](DataTable.md) — Renders tabular rows using a columns definition, with optional striping, hover and borders
51. [Chart](Chart.md) — Draws bar, line, area or candlestick data onto a canvas, with optional labels, grid and value annotations
52. [CircularChart](CircularChart.md) — A pie or donut chart drawn on canvas with per-slice value, label, and color
53. [Rings](Rings.md) — Concentric progress rings, the activity-rings pattern: one arc per value, each on its own radius, sharing one maximum.
54. [Sparkline](Sparkline.md) — A tiny inline trend line drawn as SVG: data in, one path out
55. [MiniBars](MiniBars.md) — A compact strip of proportional bars for a KPI card or a table cell
56. [Waveform](Waveform.md) — The peaks of an audio file as a bar strip, with the played part tinted: a seek bar that shows the shape of the sound.
57. [Gauge](Gauge.md) — A 270° progress gauge drawn as one SVG arc, with its value in the middle
58. [Markdown](Markdown.md) — Renders markdown source as styled HTML with scoped CSS, syntax-highlighted code blocks, copy buttons, tables, and blockquotes inside a scrollable surface.
59. [CodeViewer](CodeViewer.md) — Shows a read-only code block with an optional header, line numbers and scrolling for long files
60. [CodeEditor](CodeEditor.md) — An editable source surface with syntax colors, a synchronized line-number gutter and native keyboard editing.
61. [QRCode](QRCode.md) — Renders a scannable QR image for a string value
62. [Inspector](Inspector.md) — Renders a read-only tree that drills into a widget's props, children and element structure
63. [Canvas](Canvas.md) — A native `<canvas>` element with its two sizes kept apart: the drawing buffer and the box it is displayed in.
64. [AdSense](AdSense.md) — Google AdSense display unit for the web
65. [AdMob](AdMob.md) — Google AdMob banner and full-screen ads for native Capacitor builds
66. [AnimatedBox](AnimatedBox.md) — Wraps a single child and plays a sequence of CSS animations described by effect/from/to steps
67. [AnimatedText](AnimatedText.md) — Splits a Text widget into individual characters and animates each one, optionally staggering the start of every letter for a cascade effect.
68. [ParallaxBox](ParallaxBox.md) — A container that shifts its child in response to scroll, mouse position, or hover entry

### Chapter 7 · Media and drag & drop

_audio, video and drag-and-drop_

69. [Audio](Audio.md) — A thin wrapper around the native <audio> element with reliable duration detection, progress callbacks, and an imperative playback API
70. [Video](Video.md) — Renders a native <video> element with proper media attributes and a convenient playback API
71. [Maps](Maps.md) — An interactive map — pan, zoom, markers and polylines — with no map library behind it
72. [DraggBox](DraggBox.md) — Wraps a child so it can be dragged with the native drag-and-drop API
73. [DroppBox](DroppBox.md) — A drop target for DraggBox items

### Chapter 8 · App navigation

_Build the shell of a real application and wire it to the router._

74. [Scaffold](Scaffold.md) — the app shell: app bar, body, drawer, side bars
75. [AppBar](AppBar.md) — a top bar for titles, actions, and back navigation
76. [Drawer](Drawer.md) — a panel that slides in from the side
77. [DrawerItem](DrawerItem.md) — a router-aware row for a drawer or side bar
78. [BottomNavigation](BottomNavigation.md) — a bottom tab bar synced with the router
79. [Tabs](Tabs.md) — switch panes inside a screen
80. [CollapsibleSideBar](CollapsibleSideBar.md) — a side panel that collapses to icons

Then continue with [State, Router & Services](../guides/state.md) — Chapter 9.

## Alphabetical index

- [Accordion](Accordion.md)
- [AdMob](AdMob.md)
- [AdSense](AdSense.md)
- [AlertDialog](AlertDialog.md)
- [AnimatedBox](AnimatedBox.md)
- [AnimatedText](AnimatedText.md)
- [AppBar](AppBar.md)
- [Audio](Audio.md)
- [Avatar](Avatar.md)
- [Badge](Badge.md)
- [BottomNavigation](BottomNavigation.md)
- [BottomSheet](BottomSheet.md)
- [Button](Button.md)
- [ButtonGroup](ButtonGroup.md)
- [Canvas](Canvas.md)
- [Card](Card.md)
- [Carousel](Carousel.md)
- [Chart](Chart.md)
- [Checkbox](Checkbox.md)
- [Chip](Chip.md)
- [CircularBar](CircularBar.md)
- [CircularChart](CircularChart.md)
- [CodeEditor](CodeEditor.md)
- [CodeViewer](CodeViewer.md)
- [CollapsibleSideBar](CollapsibleSideBar.md)
- [Column](Column.md)
- [Container](Container.md)
- [DataTable](DataTable.md)
- [Divider](Divider.md)
- [DraggBox](DraggBox.md)
- [Drawer](Drawer.md)
- [DrawerItem](DrawerItem.md)
- [Dropdown](Dropdown.md)
- [DroppBox](DroppBox.md)
- [FilePicker](FilePicker.md)
- [FloatingActionButton](FloatingActionButton.md)
- [Gauge](Gauge.md)
- [GridView](GridView.md)
- [Icon](Icon.md)
- [Image](Image.md)
- [Input](Input.md)
- [Inspector](Inspector.md)
- [InstallButton](InstallButton.md)
- [JoinedGroup](JoinedGroup.md)
- [KanbanBoard](KanbanBoard.md)
- [ListTile](ListTile.md)
- [ListView](ListView.md)
- [Maps](Maps.md)
- [Markdown](Markdown.md)
- [Menu](Menu.md)
- [MiniBars](MiniBars.md)
- [Modal](Modal.md)
- [NavigationRail](NavigationRail.md)
- [Pagination](Pagination.md)
- [ParallaxBox](ParallaxBox.md)
- [ProgressBar](ProgressBar.md)
- [QRCode](QRCode.md)
- [Radio](Radio.md)
- [RangeInput](RangeInput.md)
- [Rating](Rating.md)
- [Rings](Rings.md)
- [Row](Row.md)
- [Scaffold](Scaffold.md)
- [Skeleton](Skeleton.md)
- [Slider](Slider.md)
- [SnackBar](SnackBar.md)
- [Sparkline](Sparkline.md)
- [Stack](Stack.md)
- [Stepper](Stepper.md)
- [Switch](Switch.md)
- [Tabs](Tabs.md)
- [Text](Text.md)
- [ThemePicker](ThemePicker.md)
- [ThemeProvider](ThemeProvider.md)
- [ThemeSystem](ThemeSystem.md)
- [ThemeToggle](ThemeToggle.md)
- [Tooltip](Tooltip.md)
- [TreeView](TreeView.md)
- [Video](Video.md)
- [Waveform](Waveform.md)

