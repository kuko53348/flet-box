"""Curated data for the FletBox widget documentation generator.

`WIDGET_DOCS`     per-widget prose + examples (authored in `_docdata/group*.py`)
`BOOK`            the ordered reading path (chapters + widget order)
`DESC`            real property descriptions used by the prop tables
`ALIASES`         the canonical prop aliases resolved by the widget factory
"""

from _docdata.group1 import WIDGET_DOCS as _g1
from _docdata.group2 import WIDGET_DOCS as _g2
from _docdata.group3 import WIDGET_DOCS as _g3
from _docdata.group4 import WIDGET_DOCS as _g4
from _docdata.group5 import WIDGET_DOCS as _g5

WIDGET_DOCS = {**_g1, **_g2, **_g3, **_g4, **_g5}

# The widget pages that are part of the generated book. Chapter 8 pages
# (Scaffold, AppBar, Drawer, ...) are hand-written and live alongside these.
BOOK = [
    (
        "Chapter 1 · First steps: the core mental model",
        ["Text", "Container", "Row", "Column", "Stack", "Icon", "Image"],
    ),
    (
        "Chapter 2 · Interaction basics",
        ["Button", "Input", "FilePicker", "Checkbox", "Radio", "Switch", "Slider", "RangeInput", "Dropdown", "Rating", "ThemePicker", "ThemeToggle", "ThemeSystem", "ButtonGroup", "JoinedGroup", "ThemeProvider"],
    ),
    (
        "Chapter 3 · Layout, cards and lists",
        ["Card", "Divider", "ListTile", "ListView", "GridView", "Avatar", "Badge", "Chip"],
    ),
    (
        "Chapter 4 · Feedback and overlays",
        [
            "AlertDialog", "Modal", "BottomSheet", "SnackBar", "Tooltip", "Menu",
            "ProgressBar", "CircularBar", "Skeleton", "FloatingActionButton", "Pagination",
        ],
    ),
    (
        "Chapter 5 · Navigation and flows",
        ["Stepper", "NavigationRail", "KanbanBoard", "Accordion", "TreeView", "Carousel", "InstallButton"],
    ),
    (
        "Chapter 6 · Data, rich content & effects",
        [
            "DataTable", "Chart", "CircularChart", "Rings", "Sparkline", "MiniBars", "Waveform", "Gauge", "Markdown", "CodeViewer", "CodeEditor", "QRCode",
            "Inspector", "Canvas", "AdSense", "AdMob",
            "AnimatedBox", "AnimatedText", "ParallaxBox",
        ],
    ),
    (
        "Chapter 7 · Media and drag & drop",
        ["Audio", "Video", "Maps", "DraggBox", "DroppBox"],
    ),
]

# Chapter 8 is hand-written. Its opener follows the last Chapter 7 page.
NEXT_AFTER_BOOK = "Scaffold"

ALIASES = {
    "backgroundColor": "bgColor",
    "onClick": "onPress",
    "child": "children",
}

DESC = {
    # CommonProps
    "width": "Width of the widget. A number is pixels; a string uses any CSS unit.",
    "height": "Height of the widget. A number is pixels; a string uses any CSS unit.",
    "size": "Overall size preset or pixel value, depending on the widget.",
    "padding": "Space inside the widget, between its content and its border.",
    "margin": "Space outside the widget, between it and its neighbors.",
    "bgColor": "Background color. Alias: `backgroundColor`.",
    "color": "Foreground color, usually the text or icon color.",
    "borderRadius": "Rounds the corners of the widget.",
    "elevation": "Shadow depth level where the widget supports one (0–5 scale); otherwise a raw `box-shadow` value — pass `shadow` for a string.",
    "shadow": "Raw CSS `box-shadow` value, for a custom shadow.",
    "filter": "Raw CSS `filter` value applied to the widget itself, e.g. `blur(4px)`.",
    "backdropFilter": "Raw CSS `backdrop-filter` value: what sits behind the widget is blurred through it, which is what makes a translucent card frosted glass.",
    "maskImage": "Raw CSS `mask-image` value, used to fade a widget out at its edges instead of cutting it.",
    "opacity": "Opacity from 0 (invisible) to 1 (fully opaque).",
    "visible": "Whether the widget is rendered and visible.",
    "disabled": "Disables interaction and shows the non-interactive state.",
    "onPress": "Callback fired when the widget is pressed. Alias: `onClick`.",
    "onClick": "Callback fired when the widget is clicked. Alias: `onPress`.",
    "id": "DOM `id` for the rendered element.",
    "className": "CSS class names applied to the rendered element.",
    "ref": "Callback that receives the underlying DOM node.",
    "disableTransform": "Disables hover and transform feedback on an interactive widget.",
    "pressEffect": "Enables the press shrink feedback. Off by default; set true to scale the widget while it is pressed.",
    "child": "A single child widget. Alias: `children` for a list.",
    "children": "An array of child widgets. Alias: `child` for a single child.",
    # Layout
    "direction": "Main-axis direction for layout widgets (`row` or `column`).",
    "gap": "Space between children along the layout axis.",
    "justifyContent": "Aligns children along the main axis (CSS `justify-content`).",
    "alignItems": "Aligns children across the cross axis (CSS `align-items`).",
    "alignSelf": "Overrides the parent's `alignItems` for this child alone (CSS `align-self`). Alias: `selfAlign`.",
    "selfAlign": "Alias of `alignSelf`.",
    "wrap": "Lets children wrap onto multiple lines.",
    "expand": "Lets a flex child grow to fill available space.",
    "flex": "Flex grow/shrink/basis shorthand for a flex child.",
    "overflow": "How overflowing content is handled (`hidden`, `auto`, `scroll`).",
    "minWidth": "Minimum width the widget may shrink to.",
    "maxWidth": "Maximum width the widget may grow to.",
    "minHeight": "Minimum height the widget may shrink to.",
    "maxHeight": "Maximum height the widget may grow to.",
    "position": "CSS `position` value, or `stack` for centered stacking.",
    "pos": "Alias of `position`.",
    "top": "Offset from the top edge. A number is pixels; a string uses any CSS unit.",
    "right": "Offset from the right edge. A number is pixels; a string uses any CSS unit.",
    "bottom": "Offset from the bottom edge. A number is pixels; a string uses any CSS unit.",
    "left": "Offset from the left edge. A number is pixels; a string uses any CSS unit.",
    "inset": "Shorthand for the four edge offsets (`top`/`right`/`bottom`/`left`).",
    "start": "Logical alias of `left`, used by the stack placement shorthands.",
    "end": "Logical alias of `right`, used by the stack placement shorthands.",
    "z": "Alias of `zIndex`.",
    "zIndex": "Stacking order: a widget with a higher value paints above lower ones.",
    "centerX": "Centres the widget horizontally in stack mode.",
    "centerY": "Centres the widget vertically in stack mode.",
    "center": "Centres the widget on both axes in stack mode.",
    "fullHeight": "Stretches the widget to the full height of its parent in stack mode.",
    "full": "Stretches the widget to fill its parent on both axes in stack mode.",
    "alignment": "How children are aligned inside the stack.",
    "display": "CSS `display` value for the container.",
    "spacing": "Space between grid items.",
    "columns": "Number of grid columns.",
    "itemHeight": "Height of each grid cell.",
    # The box model and the background, routed on every widget
    "boxSizing": "Which box `width` and `height` measure: `border-box` keeps the size you asked for and pushes padding inward.",
    "border": "CSS `border` shorthand for all four edges: width, style and color in one string.",
    "borderTop": "The top edge of the border alone, for a widget whose rim differs per side.",
    "borderBottom": "The bottom edge of the border alone, for a widget whose rim differs per side.",
    "borderLeft": "The left edge of the border alone, for a widget whose rim differs per side.",
    "borderRight": "The right edge of the border alone, for a widget whose rim differs per side.",
    "cursor": "CSS `cursor` value: what the pointer becomes over the widget (`pointer`, `grab`, `not-allowed`).",
    "flexDirection": "Main axis of a flex container: `row` places children side by side, `column` stacks them.",
    "flexGrow": "Share of the leftover space this child takes, relative to its siblings.",
    "flexShrink": "How readily the child gives space back when the row overflows; `0` keeps its size.",
    "paddingTop": "Space inside the widget, on the top edge only.",
    "paddingRight": "Space inside the widget, on the right edge only.",
    "paddingBottom": "Space inside the widget, on the bottom edge only.",
    "paddingLeft": "Space inside the widget, on the left edge only.",
    "pt": "Alias of `paddingTop`.",
    "pr": "Alias of `paddingRight`.",
    "pb": "Alias of `paddingBottom`.",
    "pl": "Alias of `paddingLeft`.",
    "marginTop": "Space outside the widget, on the top edge only.",
    "marginRight": "Space outside the widget, on the right edge only.",
    "marginBottom": "Space outside the widget, on the bottom edge only.",
    "marginLeft": "Space outside the widget, on the left edge only.",
    "mt": "Alias of `marginTop`.",
    "mr": "Alias of `marginRight`.",
    "mb": "Alias of `marginBottom`.",
    "ml": "Alias of `marginLeft`.",
    "bgImage": "Image painted behind the widget's content (CSS `background-image`), placed with `bgSize` and `bgPosition`.",
    "bgSize": "How the background image fills its box (`cover`, `contain`, or a length).",
    "bgPosition": "Where the background image is anchored (`center`, `top`, `50% 20%`).",
    "bgRepeat": "Whether the background image tiles; `no-repeat` for a single cover.",
    "onclick": "Lowercase alias of `onClick`, kept because the shipped templates and the HTML habit write it.",
    # ListView / GridView
    "data": "Array of items rendered by the list.",
    "renderItem": "Builds one child from an item: `(item, index) => Widget`.",
    "itemSize": "Height of each list item.",
    "wrapItems": "Enables grid wrapping of list items.",
    "crossAxisCount": "Number of items per row when wrapping.",
    "onEndReached": "Fired when the list scrolls near its end, for infinite loading.",
    "onEndReachedThreshold": "How close to the end (in items or px) triggers `onEndReached`.",
    "onRefresh": "Pull-to-refresh handler; call the provided `done()` when finished.",
    "ListHeaderComponent": "Widget or builder rendered above the list content.",
    "ListFooterComponent": "Widget or builder rendered below the list content.",
    "ListEmptyComponent": "Widget or builder shown when there is no data.",
    "showsScrollIndicator": "Shows the native scrollbar.",
    "bufferSize": "How many extra items to render beyond the viewport.",
    # Text
    "text": "Visible text content.",
    "value": "Current value controlled by the widget.",
    "weight": "Font weight, such as `normal`, `bold`, or a number.",
    "align": "Horizontal text alignment.",
    "italic": "Renders the text in italics.",
    "decoration": "Text decoration such as `underline` or `line-through`.",
    "lineHeight": "Line height as a number multiplier or CSS value.",
    "letterSpacing": "Extra space between letters.",
    "type": "Semantic type or heading level, such as `h1` or `body`.",
    "styles": "Extra inline styles applied to the text.",
    # Button / actions
    "variant": "Visual variation or style preset.",
    "gradient": "CSS gradient used as the fill.",
    "textColor": "Color of the button label.",
    "fullWidth": "Stretches the widget to the full width of its parent.",
    "icon": "Name of the icon to render.",
    "iconLeft": "Icon shown to the left of the label.",
    "iconRight": "Icon shown to the right of the label.",
    "iconTop": "Icon shown above the label.",
    "iconBottom": "Icon shown below the label.",
    "iconPosition": "Where the icon sits relative to the label.",
    "label": "Label or caption shown near the control.",
    "extended": "Extends the FAB to show a label next to the icon.",
    "mini": "Renders the small variant of the floating action button.",
    "backgroundColor": "Background color. Alias of `bgColor`.",
    "foregroundColor": "Color of the icon and label.",
    # Media
    "src": "Resource URL for the image, audio, or video.",
    "alt": "Alternative text for an image, for accessibility.",
    "fit": "How the image fits its box (CSS `object-fit`).",
    "circular": "Clips the image into a circle.",
    "downloadable": "Makes a click on the image save it.",
    "downloadFileName": "File name suggested when saving; defaults to the name in the URL.",
    "onLoad": "Fired when the media finishes loading.",
    "onError": "Fired when the media fails to load.",
    "controls": "Shows the native media playback controls.",
    "autoplay": "Starts playback automatically.",
    "loop": "Restarts playback when it reaches the end.",
    "muted": "Starts playback with the audio muted.",
    "poster": "Image shown before a video starts playing.",
    "volume": "Initial volume from 0 to 1.",
    "onPlay": "Fired when playback starts.",
    "onPause": "Fired when playback is paused.",
    "onEnd": "Fired when playback reaches the end.",
    "onTimeUpdate": "Fired repeatedly as the playback position changes.",
    "onProgress": "Fired as the media buffers.",
    # Avatar
    "online": "Shows a presence dot in the corner of the avatar.",
    "badgeColor": "Color of the presence dot.",
    # Forms / inputs
    "placeholder": "Hint text shown when the field is empty.",
    "error": "Error flag or message shown under the field.",
    "readonly": "Makes the field read-only while keeping it focusable.",
    "readOnly": "Makes the control read-only.",
    "required": "Marks the field as required and validates it.",
    "validation": "Built-in validation rule, such as `email` or `numbers`.",
    "maxLength": "Maximum number of characters accepted.",
    "iconColor": "Color of the field icons.",
    "iconSize": "Size of the field icons.",
    "onIconPress": "Fired when a field icon is pressed.",
    "clearable": "Shows a button that clears the field.",
    "passwordToggle": "Shows a button that reveals or hides a password.",
    "showValidationMessage": "Shows the validation message under the field.",
    "showValidationIcon": "Shows a valid/invalid icon inside the field.",
    "customPattern": "Regular expression used by `validation: \"custom\"`.",
    "onValidated": "Fired with `(isValid, message)` after validation.",
    "onChange": "Fired when the value changes.",
    "onInput": "Fired on every keystroke while typing.",
    "onFocus": "Fired when the control gains focus.",
    "onBlur": "Fired when the control loses focus.",
    "onEnter": "Fired when Enter is pressed in the field.",
    "checked": "Current checked state.",
    "onCheck": "Fired with the new checked state.",
    "selected": "Current selected state.",
    "onSelect": "Fired when the widget or an option is selected.",
    "onToggle": "Fired with the new toggled state.",
    "activeColor": "Color used in the active state.",
    "inactiveColor": "Color used in the inactive state.",
    "trackColor": "Color of the slider track.",
    "thumbSize": "Size of the slider thumb.",
    "step": "Increment between allowed slider values.",
    "min": "Minimum allowed value.",
    "max": "Maximum allowed value.",
    "orientation": "Orientation of the widget or control.",
    "inverted": "Reverses the direction of the control.",
    "options": "Available options for a selection widget.",
    "optionHoverColor": "Background color of an option while hovered.",
    "portal": "Renders the dropdown menu in a portal above the page.",
    "allowHalf": "Allows half-star ratings.",
    "allowDangerousHtml": "Allows raw HTML inside markdown output.",
    # Feedback / overlays
    "open": "Controls whether the overlay is visible.",
    "title": "Title text shown in the header.",
    "message": "Body text or notification content.",
    "content": "Main content of the overlay.",
    "actions": "Widgets rendered in the overlay footer.",
    "closeOnOverlayClick": "Closes the overlay when the backdrop is clicked.",
    "closeOnEsc": "Closes the overlay when Escape is pressed.",
    "closeOnDragDown": "Closes the sheet when dragged down.",
    "showCloseButton": "Shows a close button in the header.",
    "showDragHandle": "Shows the drag handle above the sheet.",
    "overlayColor": "Color of the dimmed backdrop behind the overlay.",
    "onOpen": "Fired when the overlay opens.",
    "onClose": "Fired when the overlay closes.",
    "onConfirm": "Fired when the confirm action is pressed.",
    "onCancel": "Fired when the cancel action is pressed.",
    "confirmText": "Label of the confirm button.",
    "cancelText": "Label of the cancel button.",
    "showCancel": "Shows the cancel button.",
    "duration": "How long the transient element stays visible, in milliseconds.",
    "indeterminate": "Shows an unknown-progress animation.",
    "striped": "Draws diagonal stripes across the bar.",
    "animatedStripes": "Animates the stripes on the bar.",
    "showValue": "Shows the numeric value next to the indicator.",
    "valuePosition": "Where the value label is placed.",
    # Data / rich content
    "rows": "Data rows rendered by the table.",
    "hoverable": "Highlights rows on hover.",
    "bordered": "Draws borders around cells.",
    "onRowClick": "Fired with the clicked row.",
    "stripedRowBgColor": "Background color for alternating rows.",
    "headerBgColor": "Background color of the header row.",
    "headerTextColor": "Text color of the header row.",
    "cellPadding": "Padding inside each cell.",
    "labels": "Axis or slice labels for the chart.",
    "candleWidth": "Width of each candlestick.",
    "showGrid": "Shows the chart grid lines.",
    "showLabels": "Shows chart labels.",
    "smooth": "Draws a smoothed line instead of straight segments.",
    "areaGradient": "Fills the area under the line with a gradient.",
    "code": "Source code to display.",
    "language": "Language used to highlight the code.",
    "showLineNumbers": "Shows line numbers in the gutter.",
    "showHeader": "Shows the code viewer header.",
    "widget": "The DOM node or widget to inspect.",
    "indent": "Indentation depth used when printing nested structures.",
    # Charts (circular)
    "data": "Array of values or `{ label, value }` slices.",
    "strokeWidth": "Thickness of the circular stroke.",
    "innerRadius": "Radius of the empty center of a donut.",
    "startAngle": "Starting angle of the arc, in degrees.",
    "endAngle": "Ending angle of the arc, in degrees.",
    "centerContent": "Widget rendered in the center of the circle.",
    "dot": "Shows a small dot instead of a count.",
    "max": "Maximum value used to compute the ratio.",
    # Navigation / flows
    "steps": "Step definitions rendered by the stepper.",
    "activeStep": "Index of the currently active step.",
    "onStepChange": "Fired with the new active step index.",
    "nodes": "Tree nodes, each with `id`, `label`, and optional `children`.",
    "expandedNodes": "Ids of nodes that start expanded.",
    "defaultExpanded": "Expands top-level nodes by default.",
    "selectable": "Lets the user select a tree node.",
    "selectedNodeId": "Id of the currently selected node.",
    "items": "Array of items rendered in a rotating or grouped widget.",
    "autoPlay": "Advances automatically.",
    "interval": "Delay between automatic advances, in milliseconds.",
    "showArrows": "Shows previous/next arrows.",
    "showDots": "Shows the dot indicators.",
    "infinite": "Loops from the last item back to the first.",
    "onIndexChange": "Fired with the new active index.",
    "totalItems": "Total number of items to paginate.",
    "pageSize": "Number of items per page.",
    "currentPage": "Currently active page.",
    "onPageChange": "Fired with the new page number.",
    "showFirstLast": "Shows first and last page buttons.",
    "showPrevNext": "Shows previous and next page buttons.",
    "maxButtons": "Maximum number of page buttons before truncation.",
    "onInstalled": "Fired when the PWA finishes installing.",
    # Drag and drop
    "group": "Drag group name; only matching targets accept the item.",
    "onDragStart": "Fired when dragging starts.",
    "onDragEnd": "Fired when dragging ends.",
    "onDrop": "Fired when an item is dropped on the target.",
    "onDragEnter": "Fired when a dragged item enters the target.",
    "onDragLeave": "Fired when a dragged item leaves the target.",
    "onDragOver": "Fired continuously while an item is dragged over the target.",
    "acceptGroups": "Drag groups this target accepts.",
    "cloneOnDrag": "Keeps the original element while dragging a clone.",
    "dragImage": "Custom image shown while dragging.",
    "showFeedback": "Shows valid/invalid feedback during a drag.",
    # Animation
    "animations": "The steps to play, each `{ effect, from, to }` plus its own `duration`, `delay`, `loop` and `reverse`.",
    "timing": "Timing function for the animation, passed straight to CSS.",
    "delay": "Default delay for the steps that do not name one: milliseconds as a number, or a CSS time as a string (`\"0.2s\"`).",
    "fillMode": "How styles persist before and after the animation (CSS `fill-mode`).",
    "sameTime": "Runs child animations at the same time.",
    "delayBetween": "Stagger between each child animation, in seconds (`0.05` is 50 ms).",
    "chars": "Characters used by the matrix rain.",
    "speed": "Animation speed.",
    "fadeAmount": "How quickly trails fade each frame.",
    "resetProbability": "Chance a column resets to the top each frame.",
    "useDynamicColor": "Cycles colors instead of using a fixed color.",
    "type": "Kind or mode of the widget.",
    "maxOffset": "Maximum parallax offset in pixels.",
    "reverse": "Reverses the parallax direction.",
    "easing": "Easing curve for the parallax motion.",
    "onParallaxMove": "Fired as the parallax offset changes.",
    # Progress / circular bar
    "valueFormat": "Formats the displayed value.",
    "valueSuffix": "Text appended after the displayed value.",
    "valuePrefix": "Text prepended before the displayed value.",
    "valueDecimals": "Number of decimals in the displayed value.",
    "customValueFormatter": "Function that returns the formatted value string.",
    "glow": "Adds a glow around the widget.",
    "glowColor": "Color of the glow.",
    "markers": "Marker ticks drawn along the progress arc.",
    "lineCap": "Shape of the ends of the progress stroke.",
    # Markdown
    "source": "Markdown source string to render.",
    "linkColor": "Color of links in rendered markdown.",
    "codeBgColor": "Background color of inline code.",
    "preBgColor": "Background color of code blocks.",
    "headingColor": "Color of markdown headings.",
    # Ads
    "client": "AdSense publisher id, such as `ca-pub-...`.",
    "slot": "AdSense ad unit slot id.",
    "format": "Ad format requested from the ad network.",
    "responsive": "Lets the ad resize to fit its container.",
    "placeholder": "Fallback text shown while the ad is unavailable.",
    "adId": "AdMob ad unit id.",
    "isTesting": "Requests test ads instead of live ones.",
    "interstitialId": "AdMob interstitial ad unit id.",
    "rewardedId": "AdMob rewarded ad unit id.",
    "autoShow": "Shows the banner automatically on mount. false silences only the mount; show() still asks for the ad.",
    "onLoaded": "Fired when the ad loads.",
    "onFailed": "Fired when the ad fails to load.",
    "onDismissed": "Fired when the ad is dismissed.",
    # Maps
    "zoom": "Integer zoom level: `0` shows the whole world, each step doubles the scale.",
    "minZoom": "Lowest zoom level the user can reach.",
    "maxZoom": "Highest zoom level the user can reach, usually the provider's last tile level.",
    "markerColor": "Colour of the pins that do not set a `color` of their own.",
    "polylines": "Stroked paths: bare position lists or `{points, color, width, opacity, dashed, id}` records.",
    "polylineColor": "Stroke of the lines that do not set a `color` of their own.",
    "tileUrl": "`{z}/{x}/{y}` tile template of the provider.",
    "attribution": "Credit line shown in the corner; most tile providers require one.",
    "showAttribution": "Shows the credit line.",
    "showZoomControl": "Shows the ± zoom buttons in the top-right corner.",
    "interactive": "Lets the user pan and zoom. When false, only the imperative API moves the view.",
    "scrollZoom": "Zooms with the mouse wheel, centred on the cursor.",
    "doubleClickZoom": "Zooms on double-click; `Shift` + double-click zooms out.",
    "showUserLocation": "Draws the browser's position; asks for permission on the first paint.",
    "followUser": "Keeps the view centred on the browser's position, asking for fresh high-accuracy fixes.",
    "onMapClick": "Fired with `{ lat, lng, zoom }` when the map is clicked without panning.",
    "onMarkerClick": "Fired with the clicked marker.",
    "onMoveEnd": "Fired with `{ center, zoom, bounds }` once the view stops changing.",
    "onUserUpdate": "Fired with `{ lat, lng, accuracy }` on each position the watcher reports.",
    # Theme accents (ThemePicker). `accents` names nothing else in the library,
    # so it belongs in DESC; the picker's `label`, `showLabels` and `onChange`
    # are shared names and live in WIDGET_DESC.
    "accents": "The families on offer, as `listAccents()` returns them: `{ id, label, light, dark }`. Defaults to every registered family — an app that ships one brand color filters the list rather than registering fewer.",
}

# Pattern fallbacks were removed; use DESC and the automatic humanizer instead.
# (kept as an empty list to avoid import errors in other files)
DESCRIPTION_FALLBACKS = []

# Same prop name, different widget meaning. `DESC` is keyed by prop alone, so a
# shared name needs the page that disagrees to say so here — otherwise writing
# one widget's row silently rewrites every other page that uses the name.
WIDGET_DESC = {
    "CodeEditor": {
        "value": "Editable source text. Prefer value for controlled updates; code is an alias.",
        "code": "Alias for value, provided for code-viewer migration.",
        "onChange": "Called with the source after each edit.",
        "onSave": "Called with the source when the user presses Ctrl+S or Command+S.",
        "onRestore": "Called when the user chooses the editor's Restore action.",
        "showSnippets": "Shows the built-in FletBox snippet picker. Defaults to true.",
        "autoCompletePairs": "Enables automatic matching delimiters and quotes. Defaults to false and can also be changed with the editor toggle.",
        "syntaxHighlight": "Shows syntax coloring. Defaults to true; set false for a plain-text editing surface.",
        "indentSize": "Number of spaces used by Enter, Tab and the Format action. Defaults to 2.",
        "formatOnSave": "Normalizes indentation before calling onSave. Defaults to true.",
    },
    "FilePicker": {
        "hint": "Secondary line that explains what to drop or choose.",
        "accept": "Native input accept value: MIME types or extensions, e.g. `\"audio/*\"` or `\".mp3,.m4a\"`.",
        "multiple": "Allows selecting more than one file at a time. Defaults to false.",
        "maxSize": "Largest file accepted, in bytes; bigger ones are skipped and reported in `meta.rejected`.",
        "onFiles": "Called with the accepted `File[]` and `{ rejected }` after a selection or drop.",
    },
    "FloatingActionButton": {
        "actions": "Secondary actions shown around the FAB or in its labeled popup menu; selecting one runs onPress and closes the menu.",
        "actionRadius": "Minimum distance from the main FAB's center to each action button, in pixels; it grows as needed to keep buttons from overlapping.",
        "actionLayout": "Choose radial icon buttons or a labeled popup menu for secondary actions. Defaults to radial.",
    },
    "Modal": {
        "ariaLabel": "Accessible name announced by screen readers. Takes precedence over title and does not render visible text.",
    },
    "CodeViewer": {
        "showCopyButton": "Shows the built-in Copy button. Defaults to true.",
    },
    # The controls that report a value answer with `onPress` — the framework-wide
    # name — and keep their old spelling as a deprecated alias. `DESC`'s `onPress`
    # promises the widget itself, which is what every other widget receives, so
    # these six pages have to say what their callback actually carries.
    "Radio": {
        "onPress": "Called with the new selected state (`true` or `false`).",
        "onSelect": "Deprecated alias of `onPress`.",
        # `name` means three different things on three pages: a glyph on `Icon`,
        # a person on `Avatar`, the submitted value on `Radio`.
        "name": "Value this option submits when it is the selected one.",
    },
    "Icon": {
        "name": "Name of the Material icon to draw. Alias: `icon`.",
    },
    "Avatar": {
        "name": "Name of the person, used for the initials when there is no `src`.",
    },
    "Checkbox": {
        "onPress": "Called with the new checked state (`true` or `false`).",
        "onCheck": "Deprecated alias of `onPress`.",
        # DESC's `variant` is the generic "style preset" blurb. On a checkbox it
        # decides how the *checked* state is painted, and the plate color is not
        # a new knob — it is the `activeColor` the control already carries.
        "variant": "How the checked state reads: `outlined` keeps the box hollow with the tick in `activeColor`, `filled` turns the box into an `activeColor` plate and takes the tick to whichever ink reads on it.",
    },
    "Switch": {
        "onPress": "Called with the new toggled state (`true` or `false`).",
        "onToggle": "Deprecated alias of `onPress`.",
    },
    "Accordion": {
        "onPress": "Called with the new expanded state (`true` or `false`).",
        "onToggle": "Deprecated alias of `onPress`.",
    },
    "Dropdown": {
        "onPress": "Called with the chosen value.",
        "onChange": "Deprecated alias of `onPress`.",
    },
    "Slider": {
        "onPress": "Called with the new value while the thumb moves.",
        "onChanged": "Deprecated alias of `onPress`.",
    },
    # `Scaffold` is not here: its page is hand-written (chapter 8), so the
    # generator never reads a blurb for it.
    "Maps": {
        "center": "View centre as `[lat, lng]`, `{lat, lng}` or `{latitude, longitude}`.",
        "markers": "Pins to draw: bare positions or `{position, label, color, id, rotation, clickable, data}` records.",
    },
    # `delay` in DESC is written for animations; on a tooltip it is the wait
    # before the bubble appears, and `tooltipDelay` is its old name.
    "Tooltip": {
        "position": "Side of the child the bubble appears on.",
        "delay": "Milliseconds the pointer has to stay on the widget before the tooltip appears.",
        "tooltipDelay": "Deprecated alias of `delay`.",
    },
    "Menu": {
        "items": "The actions, as `{ text, icon?, onPress?, disabled?, danger? }` records. `danger: true` writes the row in `colors.dangerStrong`.",
        "label": "Accessible name of the trigger and of the open menu. An icon-only trigger has no visible text, so this is the name a screen reader reads.",
        "icon": "Glyph drawn in the trigger. Defaults to `more_vert`, the vertical ellipsis a row menu is recognised by.",
        "align": "Which edge of the trigger the panel lines up with. `end` keeps a menu at the right edge of a row from hanging off the sidebar.",
        "width": "Width of the open panel, in framework units. The trigger itself is a square `size` wide.",
        "size": "Side of the square trigger, in framework units. Defaults to 40 — the tap minimum — and the glyph scales with it.",
        "portal": "Mount the panel on `document.body` so no ancestor's overflow can clip it. On by default; turn it off only when the trigger already lives in an unclipped stacking context.",
    },
    "AdMob": {
        "position": "Pins the banner to the top or bottom of the viewport.",
    },
    # DESC's `indent` is written for TreeView, where it is a pixel gap. On
    # Inspector it is a depth count, so the generic blurb would be wrong here.
    "Inspector": {
        "indent": "Starting indentation depth of the printout; each level is two spaces.",
    },
    "Badge": {
        "position": "Corner of the child the badge sits on.",
    },
    # DESC's `children` promises a `child` alias; the grid has none, because a
    # single cell is an array of one. What it does promise is the other half of
    # the ListView contract, so the row has to say which one it is.
    "GridView": {
        "children": "The cells themselves, laid out `columns` per row. The same contract as `data` + `renderItem` read the other way round: pass built widgets here, or the items plus a builder. `data` wins when both are given.",
    },
    # DESC's `label` is a caption painted near a control and `showLabels` is a
    # chart switch. On the picker nothing is painted by `label` — it names the
    # radiogroup for a screen reader — and `showLabels` prints the family names
    # under the swatches, so both generic blurbs would describe a different widget.
    "ThemeSystem": {
        "onChange": "Called after any choice in the panel has already been applied to the screen, so the app only has to remember that the theme moved.",
        "labels": "Visible strings keyed by slot (`brightness`, `both`, `contrast`, `palettes`, ...). Missing keys keep the English defaults, so an app can localize the panel without forking it.",
    },
    "ThemePicker": {
        "label": "Accessible name of the color group. Nothing is painted from it; a screen reader announces the row as one question with this wording.",
        "showLabels": "Print each family's name under its swatch. Off by default, because the two-tone square is the answer and twelve captions is a color survey.",
        "onChange": "Called with the chosen family id after the accent has already been applied to the screen, so the app only has to remember the choice.",
        "size": "Edge of one swatch, in framework units. Defaults to 40 — the tap minimum — and the tick badge scales with it.",
        # `surfaces` is not a paint switch on the picker: it changes what the tap
        # calls, so the row has to say which tokens move with it.
        "surfaces": "Offer each family as a theme rather than only as a brand: the tap also paints the page, the panels, the cards and the hairlines from that family's own ramp. Off by default, because a tinted page is a bigger promise than a button color.",
    },
}
