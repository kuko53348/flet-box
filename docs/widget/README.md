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
10. [TextArea](TextArea.md) — A multiline text field: the Input that wraps, with a label and an optional counter.
11. [TagInput](TagInput.md) — A field of removable tags with room to type the next one.
12. [OTP](OTP.md) — A one-time-code field: one box per digit, with focus that advances itself and a paste that fills the rest.
13. [FilePicker](FilePicker.md) — A drop zone that opens the native file dialog on press and also accepts dragged files, reporting the chosen File objects.
14. [Checkbox](Checkbox.md) — A square checkbox with a check mark that represents an independent true/false choice.
15. [Radio](Radio.md) — A single-selection control that renders a circular radio button
16. [RadioGroup](RadioGroup.md) — One choice out of a list, with the group semantics and the roving focus the radio pattern asks for.
17. [CheckboxGroup](CheckboxGroup.md) — A named set of checkboxes that reports its values as one list.
18. [Switch](Switch.md) — An iOS-style toggle switch with a sliding knob that represents an on/off state.
19. [Slider](Slider.md) — A draggable range input that selects a numeric value along a track between min and max.
20. [RangeSlider](RangeSlider.md) — A slider with two thumbs: one value range, dragged from either end, never crossing.
21. [Dropdown](Dropdown.md) — A select control that shows the current choice and opens a menu of options when clicked.
22. [MultiSelect](MultiSelect.md) — A field that shows the chosen values as chips and toggles them in a list.
23. [TransferList](TransferList.md) — Two panes of a fixed list: move items from one side to the other.
24. [Splitter](Splitter.md) — Two panes with a divider the reader can drag or move by keyboard.
25. [CommandPalette](CommandPalette.md) — A global action overlay: type to filter, arrows to move, Enter to run.
26. [PullToRefresh](PullToRefresh.md) — A scroll area that refreshes when the reader pulls it down from the top.
27. [SignaturePad](SignaturePad.md) — A drawing surface for a signature, with a value and a clear action.
28. [Hero](Hero.md) — A shared-element transition: a box that can fly to another one.
29. [Autocomplete](Autocomplete.md) — A text field that suggests matching options while you type.
30. [DatePicker](DatePicker.md) — A date field: a read-only input that opens a month calendar.
31. [TimePicker](TimePicker.md) — A time field: a read-only input that opens hour and minute wheels.
32. [WheelPicker](WheelPicker.md) — An iOS-style wheel: a snapping column where the row in the middle is the value.
33. [Rating](Rating.md) — A row of star icons that captures or displays a score up to max
34. [ThemePicker](ThemePicker.md) — A row of two-tone squares, one per accent family, that picks the color the screen paints its buttons, icons and plates with.
35. [ThemeToggle](ThemeToggle.md) — A round switch that flips the app between light and dark: the sun and the moon trade places with a short rotate-and-fade.
36. [ThemeSystem](ThemeSystem.md) — The whole theme system as one panel: brightness, following the operating system, contrast, the accent families as palette rows, a custom color, and dynamic color with the palettes as fallback.
37. [ColorPicker](ColorPicker.md) — A grid of colour swatches with exactly one selected.
38. [ButtonGroup](ButtonGroup.md) — A row of toggle buttons that act as one control: with `joined` on, the outer ends are round (32), the seams between neighbours stay tight (16) and neighbours sit flush with no gap, so the group reads as one container.
39. [JoinedGroup](JoinedGroup.md) — A container that joins any children into one surface: outer corners round (32), seams tight (16), whenever `joined` is on.
40. [NumberInput](NumberInput.md) — A numeric field with minus/plus steppers, clamped to a range and rounded to the step.
41. [ThemeProvider](ThemeProvider.md) — A one-line theme setter: when `theme` is given it applies that palette app-wide and returns `children` unchanged

### Chapter 3 · Layout, cards and lists

_cards, lists, grids and content rows_

42. [Card](Card.md) — A rounded, optionally elevated surface that groups related content into a single tappable unit.
43. [Page](Page.md) — The frame of a screen body: a centered column with a readable maximum width and the page gutter.
44. [MediaHeader](MediaHeader.md) — A hero: a photo, a scrim that fades it into the page, and the copy that sits on it.
45. [Divider](Divider.md) — A thin horizontal or vertical line that separates sections of content
46. [ListTile](ListTile.md) — A single row with leading, title, subtitle, and trailing slots
47. [ListView](ListView.md) — Virtualized scrollable list that keeps only the visible rows plus a buffer in the DOM, so large datasets stay responsive.
48. [GridView](GridView.md) — A real CSS grid (`display: grid`): every cell is in the DOM, laid out in a fixed number of columns
49. [ScrollRow](ScrollRow.md) — A horizontal strip: one row that scrolls sideways instead of wrapping or squeezing its children.
50. [Avatar](Avatar.md) — A compact identity chip that shows a profile image, the person's initials, or a fallback icon
51. [AvatarGroup](AvatarGroup.md) — A stacked row of avatars that collapses the overflow into a +N tail.
52. [Badge](Badge.md) — Wraps a child widget and overlays a small count or status marker at one of its corners
53. [Chip](Chip.md) — A compact, pill-shaped label for tags, filters, and selections
54. [Timeline](Timeline.md) — A vertical event track: one dot per event, connected between rows, with a title, a time and a description.
55. [SwipeToDismiss](SwipeToDismiss.md) — A row that leaves when swiped far enough and springs back when it is not.

### Chapter 4 · Feedback and overlays

_dialogs, sheets, notifications and progress_

56. [AlertDialog](AlertDialog.md) — A pre-styled confirmation dialog built on Modal, with a variant icon, message and confirm/cancel buttons.
57. [Alert](Alert.md) — An inline banner for the message that belongs in the page: info, success, warning or error, with an optional title, action and close button.
58. [Modal](Modal.md) — A centered dialog over a dimmed overlay that holds a title, content and a row of actions.
59. [BottomSheet](BottomSheet.md) — A panel that slides up from the bottom of the screen over a dimmed overlay.
60. [SnackBar](SnackBar.md) — A transient toast that appears at the edge of the screen, reports a short message, and dismisses itself.
61. [Tooltip](Tooltip.md) — Wraps a child widget and shows a labeled overlay bubble on hover or focus
62. [Menu](Menu.md) — A trigger button that opens an anchored menu of actions
63. [ContextMenu](ContextMenu.md) — The menu a right click opens: a floating panel of actions anchored at the pointer.
64. [Popover](Popover.md) — An anchored floating panel: the trigger stays in the page, the content opens beside it in a portal.
65. [ProgressBar](ProgressBar.md) — A horizontal bar that visualizes completion from zero to max
66. [CircularBar](CircularBar.md) — A circular or radial progress indicator drawn on canvas
67. [Skeleton](Skeleton.md) — Renders animated placeholder blocks that stand in for content while it loads
68. [FloatingActionButton](FloatingActionButton.md) — A circular, elevated button that floats over content and can expand into a labeled pill or circular action menu.
69. [Pagination](Pagination.md) — Renders page controls derived from totalItems and pageSize, with optional first/last and prev/next buttons
70. [EmptyState](EmptyState.md) — A centered placeholder for a screen with nothing to show: an icon, a headline, an optional explanation and an optional action.

### Chapter 5 · Navigation and flows

_multi-step flows, trees and rotating content_

71. [Stepper](Stepper.md) — A multi-step progress indicator that shows each step as a circle, number or icon and reveals the active step's content.
72. [Breadcrumb](Breadcrumb.md) — The path back up a hierarchy: pressable ancestors, a separator, and the current page.
73. [NavigationRail](NavigationRail.md) — A vertical navigation bar: one destination per item, an active pill, optional badges, and a compact mode that keeps only the icons.
74. [KanbanBoard](KanbanBoard.md) — A board of columns where a card moves from one column to another by dragging it: the connected board an order pipeline, a CRM or a production plan is drawn as.
75. [Accordion](Accordion.md) — A collapsible panel that hides a title bar with expandable content beneath it
76. [TreeView](TreeView.md) — Renders a collapsible hierarchy from nodes, each with an id, label, optional icon, badge and children
77. [Carousel](Carousel.md) — Cycles through items one at a time with optional arrows, dots and autoplay
78. [InstallButton](InstallButton.md) — A floating button that appears only when the browser is ready to install the app as a PWA

### Chapter 6 · Data, rich content & effects

_tables, charts, rich text, ads and motion_

79. [DataTable](DataTable.md) — Renders tabular rows using a columns definition, with optional striping, hover and borders
80. [Chart](Chart.md) — Draws bar, line, area or candlestick data onto a canvas, with optional labels, grid and value annotations
81. [CircularChart](CircularChart.md) — A pie or donut chart drawn on canvas with per-slice value, label, and color
82. [Rings](Rings.md) — Concentric progress rings, the activity-rings pattern: one arc per value, each on its own radius, sharing one maximum.
83. [Sparkline](Sparkline.md) — A tiny inline trend line drawn as SVG: data in, one path out
84. [MiniBars](MiniBars.md) — A compact strip of proportional bars for a KPI card or a table cell
85. [Waveform](Waveform.md) — The peaks of an audio file as a bar strip, with the played part tinted: a seek bar that shows the shape of the sound.
86. [Gauge](Gauge.md) — A 270° progress gauge drawn as one SVG arc, with its value in the middle
87. [Markdown](Markdown.md) — Renders markdown source as styled HTML with scoped CSS, syntax-highlighted code blocks, copy buttons, tables, and blockquotes inside a scrollable surface.
88. [CodeViewer](CodeViewer.md) — Shows a read-only code block with an optional header, line numbers and scrolling for long files
89. [CodeEditor](CodeEditor.md) — An editable source surface with syntax colors, a synchronized line-number gutter and native keyboard editing.
90. [QRCode](QRCode.md) — Renders a scannable QR image for a string value
91. [Inspector](Inspector.md) — Renders a read-only tree that drills into a widget's props, children and element structure
92. [Canvas](Canvas.md) — A native `<canvas>` element with its two sizes kept apart: the drawing buffer and the box it is displayed in.
93. [AdSense](AdSense.md) — Google AdSense display unit for the web
94. [AdMob](AdMob.md) — Google AdMob banner and full-screen ads for native Capacitor builds
95. [AnimatedBox](AnimatedBox.md) — Wraps a single child and plays a sequence of CSS animations described by effect/from/to steps
96. [AnimatedText](AnimatedText.md) — Splits a Text widget into individual characters and animates each one, optionally staggering the start of every letter for a cascade effect.
97. [ParallaxBox](ParallaxBox.md) — A container that shifts its child in response to scroll, mouse position, or hover entry
98. [Marquee](Marquee.md) — A looping ticker that scrolls its content sideways forever.
99. [AnimatedSwitcher](AnimatedSwitcher.md) — One slot that crossfades to new content instead of replacing it in place.

### Chapter 7 · Media and drag & drop

_audio, video and drag-and-drop_

100. [Audio](Audio.md) — A thin wrapper around the native <audio> element with reliable duration detection, progress callbacks, and an imperative playback API
101. [Video](Video.md) — Renders a native <video> element with proper media attributes and a convenient playback API
102. [Maps](Maps.md) — An interactive map — pan, zoom, markers and polylines — with no map library behind it
103. [DraggBox](DraggBox.md) — Wraps a child so it can be dragged with the native drag-and-drop API
104. [DroppBox](DroppBox.md) — A drop target for DraggBox items
105. [SafeArea](SafeArea.md) — A box that reserves the device's safe area (notch, status bar, home indicator) on the edges you name.

### Chapter 8 · App navigation

_Build the shell of a real application and wire it to the router._

106. [Scaffold](Scaffold.md) — the app shell: app bar, body, drawer, side bars
107. [AppBar](AppBar.md) — a top bar for titles, actions, and back navigation
108. [Drawer](Drawer.md) — a panel that slides in from the side
109. [DrawerItem](DrawerItem.md) — a router-aware row for a drawer or side bar
110. [BottomBar](BottomBar.md) — a bottom tab bar synced with the router
111. [Tabs](Tabs.md) — switch panes inside a screen
112. [CollapsibleSideBar](CollapsibleSideBar.md) — a side panel that collapses to icons

Then continue with [State, Router & Services](../guides/state.md) — Chapter 9.

## Alphabetical index

- [Accordion](Accordion.md)
- [AccordionGroup](AccordionGroup.md)
- [AdMob](AdMob.md)
- [AdSense](AdSense.md)
- [Alert](Alert.md)
- [AlertDialog](AlertDialog.md)
- [AnimatedBox](AnimatedBox.md)
- [AnimatedSwitcher](AnimatedSwitcher.md)
- [AnimatedText](AnimatedText.md)
- [AppBar](AppBar.md)
- [Audio](Audio.md)
- [Autocomplete](Autocomplete.md)
- [Avatar](Avatar.md)
- [AvatarGroup](AvatarGroup.md)
- [Badge](Badge.md)
- [BarcodeScanner](BarcodeScanner.md)
- [BottomBar](BottomBar.md)
- [BottomSheet](BottomSheet.md)
- [Breadcrumb](Breadcrumb.md)
- [Button](Button.md)
- [ButtonGroup](ButtonGroup.md)
- [Camera](Camera.md)
- [Canvas](Canvas.md)
- [Card](Card.md)
- [Carousel](Carousel.md)
- [Chart](Chart.md)
- [Checkbox](Checkbox.md)
- [CheckboxGroup](CheckboxGroup.md)
- [Chip](Chip.md)
- [CircularBar](CircularBar.md)
- [CircularChart](CircularChart.md)
- [CodeEditor](CodeEditor.md)
- [CodeViewer](CodeViewer.md)
- [CollapsibleSideBar](CollapsibleSideBar.md)
- [ColorPicker](ColorPicker.md)
- [Column](Column.md)
- [CommandPalette](CommandPalette.md)
- [Container](Container.md)
- [ContextMenu](ContextMenu.md)
- [DataTable](DataTable.md)
- [DatePicker](DatePicker.md)
- [Divider](Divider.md)
- [DraggBox](DraggBox.md)
- [Drawer](Drawer.md)
- [DrawerItem](DrawerItem.md)
- [Dropdown](Dropdown.md)
- [DroppBox](DroppBox.md)
- [EmptyState](EmptyState.md)
- [FilePicker](FilePicker.md)
- [FloatingActionButton](FloatingActionButton.md)
- [Gauge](Gauge.md)
- [GestureDetector](GestureDetector.md)
- [GridView](GridView.md)
- [Hero](Hero.md)
- [Icon](Icon.md)
- [IconButton](IconButton.md)
- [Image](Image.md)
- [Input](Input.md)
- [Inspector](Inspector.md)
- [InstallButton](InstallButton.md)
- [InteractiveViewer](InteractiveViewer.md)
- [JoinedGroup](JoinedGroup.md)
- [KanbanBoard](KanbanBoard.md)
- [ListTile](ListTile.md)
- [ListView](ListView.md)
- [Lottie](Lottie.md)
- [Maps](Maps.md)
- [Markdown](Markdown.md)
- [Marquee](Marquee.md)
- [MediaHeader](MediaHeader.md)
- [Menu](Menu.md)
- [MenuBar](MenuBar.md)
- [MiniBars](MiniBars.md)
- [Modal](Modal.md)
- [MultiSelect](MultiSelect.md)
- [NavigationRail](NavigationRail.md)
- [NumberInput](NumberInput.md)
- [OTP](OTP.md)
- [Page](Page.md)
- [Pagination](Pagination.md)
- [ParallaxBox](ParallaxBox.md)
- [Popover](Popover.md)
- [ProgressBar](ProgressBar.md)
- [PullToRefresh](PullToRefresh.md)
- [QRCode](QRCode.md)
- [Radio](Radio.md)
- [RadioGroup](RadioGroup.md)
- [RangeSlider](RangeSlider.md)
- [Rating](Rating.md)
- [ReorderableList](ReorderableList.md)
- [Rings](Rings.md)
- [Row](Row.md)
- [SafeArea](SafeArea.md)
- [Scaffold](Scaffold.md)
- [ScrollRow](ScrollRow.md)
- [SignaturePad](SignaturePad.md)
- [Skeleton](Skeleton.md)
- [Slider](Slider.md)
- [SnackBar](SnackBar.md)
- [Sparkline](Sparkline.md)
- [Splitter](Splitter.md)
- [Stack](Stack.md)
- [Stepper](Stepper.md)
- [SwipeToDismiss](SwipeToDismiss.md)
- [Switch](Switch.md)
- [Tabs](Tabs.md)
- [TagInput](TagInput.md)
- [Text](Text.md)
- [TextArea](TextArea.md)
- [ThemePicker](ThemePicker.md)
- [ThemeProvider](ThemeProvider.md)
- [ThemeSystem](ThemeSystem.md)
- [ThemeToggle](ThemeToggle.md)
- [TimePicker](TimePicker.md)
- [Timeline](Timeline.md)
- [Tooltip](Tooltip.md)
- [TransferList](TransferList.md)
- [TreeView](TreeView.md)
- [Video](Video.md)
- [Waveform](Waveform.md)
- [WheelPicker](WheelPicker.md)

