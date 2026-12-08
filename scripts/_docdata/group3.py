WIDGET_DOCS = {
    "Radio": {
        "summary": "A single-selection control that renders a circular radio button. Radios sharing the same name form a group where only one can stay selected.",
        "when": "Use Radio when the user must pick exactly one option from a short, always-visible list.",
        "related": ["Switch", "Checkbox", "Dropdown"],
        "tips": [
            "Give Radios that answer the same question the same name; selecting one clears the others in that group.",
            "Set selected for the initial choice and let onPress write the change back into your own state.",
        ],
        "accessibility": [
            "The `label` prop renders the words beside the ring inside the same pressable row; never rely on color alone to convey the selection.",
        ],
        "behavior": [
            "Clicking an already-selected Radio is a no-op, so onPress only fires when the selection actually changes.",
            "The returned element exposes select(), unselect() and isSelected() for programmatic control.",
        ],
        "basic": '''const plan = Radio({
  label: "Monthly",
  name: "billing",
  onPress: (value) => console.log(value),
});''',
        "normal": '''const monthly = Radio({
  label: "Monthly plan",
  name: "billing",
  selected: true,
  activeColor: "#2563eb",
  onPress: (value) => console.log("billing:", value),
});''',
        "full": '''const option = Radio({
  label: "Express shipping",
  name: "shipping",
  selected: false,
  disabled: false,
  activeColor: "#16a34a",
  size: 24,
  onPress: (value) => {
    console.log("shipping changed:", value);
  },
});''',
    },
    "Switch": {
        "summary": "An iOS-style toggle switch with a sliding knob that represents an on/off state.",
        "when": "Use Switch for settings that take effect immediately, such as dark mode or notifications.",
        "related": ["Checkbox", "Radio", "ListTile"],
        "tips": [
            "Reserve Switch for immediate settings and use Checkbox when the choice is part of a form you submit.",
            "onPress receives the new boolean, so you can store it directly in your state.",
        ],
        "accessibility": [
            "Pair the switch with a nearby text label and expose the boolean state; do not encode on/off with color only.",
        ],
        "behavior": [
            "Switch works uncontrolled when value is omitted: clicking toggles the internal state and fires onPress.",
            "The returned element exposes getValue() and updateValue(v) to read or set the state without a click.",
        ],
        "basic": '''const darkMode = Switch({
  label: "Dark mode",
});''',
        "normal": '''const notifications = Switch({
  value: true,
  label: "Notifications",
  activeColor: "#16a34a",
  onPress: (value) => console.log("notifications:", value),
});''',
        "full": '''const wifi = Switch({
  value: false,
  label: "Wi-Fi",
  size: "large",
  activeColor: "#2563eb",
  disabled: false,
  onPress: (value) => {
    console.log("wifi toggled:", value);
  },
});''',
    },
    "Checkbox": {
        "summary": "A square checkbox with a check mark that represents an independent true/false choice.",
        "when": "Use Checkbox when several options can be selected at once, or when confirming a single item in a form.",
        "related": ["Switch", "Radio", "ListTile"],
        "tips": [
            "Use Checkbox inside forms where several options may be true together; use Switch for one immediate on/off setting.",
            "onPress fires with the new boolean, so write it straight into your state.",
            "A filled checkbox needs no second color: `activeColor` is the plate and the tick reads itself on it.",
        ],
        "accessibility": [
            "The check box needs an adjacent visible label; assistive tech cannot infer meaning from the tick glyph alone.",
        ],
        "behavior": [
            "Uncontrolled when checked is omitted; the widget tracks its own state and reports changes through onPress.",
            "The returned element exposes setChecked(value) and getChecked() for programmatic control.",
            "`size` is the edge of the drawn box; the press target around it stays 40 units and does not shrink with it.",
            "The box carries a step of the radius scale (4 by default, 8 from `size: 28`), and a `borderRadius` rounds the box rather than the invisible target around it.",
            "`variant: 'filled'` changes the checked state only: the box becomes an `activeColor` plate and the tick takes whichever ink reads on it. An unchecked box keeps its rim, because a filled box that means off is a button.",
        ],
        "basic": '''const terms = Checkbox({
  label: "Accept terms",
});''',
        "normal": '''const remember = Checkbox({
  checked: true,
  label: "Remember me",
  activeColor: "#2563eb",
  onPress: (checked) => console.log("remember:", checked),
});''',
        "full": '''const updates = Checkbox({
  checked: true,
  label: "Email me product updates",
  size: 24,
  activeColor: "#7c3aed",
  variant: "filled",
  disabled: false,
  onPress: (checked) => {
    console.log("updates:", checked);
  },
});''',
    },
    "ButtonGroup": {
        "summary": "A row of toggle buttons that act as one control: with `joined` on, the "
                   "outer ends are round (32), the seams between neighbours stay tight (16) and neighbours sit flush with no gap, so the group reads as one container.",
        "when": "Use it for a small either/or choice — a tool switch, a view mode, a "
                "Palettes/Custom segment. The group stretches to its parent width and shares "
                "it equally; wrap it in a sized container for an inline group.",
        "related": ["JoinedGroup", "ThemeSystem", "Button"],
        "tips": [
            "`joined: true` computes every radius from position — first `32px 16px 16px 32px`, "
            "middles `16px`, last mirrored — and neighbours sit flush with no gap, so the shared "
            "border reads as a single hairline.",
            "`joined: false` renders standalone pills of radius 32 with a gap, for groups that "
            "should not touch.",
            "Selection is controlled: pass `value`, hear the change in `onChange`, and the "
            "group repaints itself when `update({ value })` lands.",
        ],
        "accessibility": [
            "The group is a `radiogroup` named by `label`; every item is a native button with "
            "`role=radio`, its own name and `aria-checked`, so the selected state is announced, "
            "never carried by color alone.",
        ],
        "behavior": [
            "`onChange(value, item)` fires after the selection changes; re-tapping the current "
            "item fires nothing.",
            "`update({ items, value, joined, size, disabled, label })` rebuilds the row.",
        ],
        "basic": '''const tools = ButtonGroup({
  items: [
    { value: "select", icon: "arrow_selector_tool", label: "Select" },
    { value: "pan", icon: "pan_tool", label: "Pan" },
  ],
});''',
        "normal": '''let tool = "select";
const tools = ButtonGroup({
  value: tool,
  items: [
    { value: "select", icon: "arrow_selector_tool", label: "Select" },
    { value: "pan", icon: "pan_tool", label: "Pan" },
  ],
  onChange: (value) => { tool = value; },
});''',
        "full": '''const preferences = BottomSheet({
  content: Column({
    gap: 16,
    children: [
      Text({ text: "Tool", size: 18, fontWeight: 600 }),
      ButtonGroup({
        items: [
          { value: "select", icon: "arrow_selector_tool", label: "Select" },
          { value: "pan", icon: "pan_tool", label: "Pan" },
        ],
      }),
    ],
  }),
});''',
    },
    "JoinedGroup": {
        "summary": "A container that joins any children into one surface: outer corners round "
                   "(32), seams tight (16), whenever `joined` is on.",
        "when": "Use it wherever siblings sit flush — action rows, card stacks, list rows — "
                "and let the position decide each corner instead of hand-tuning four radii.",
        "related": ["ButtonGroup", "Row", "Column"],
        "tips": [
            "Each child is clipped by a shell carrying its position radius, so the child keeps "
            "its own styles and the group only rounds the outside.",
            "`direction: \"column\"` flips the axis for lists: top corners round on the first "
            "child, bottom corners on the last.",
            "`joined: false` hands the gap back and leaves every child untouched.",
        ],
        "accessibility": [
            "The group adds no semantics of its own: children keep their roles, names and "
            "keyboard order exactly as built.",
        ],
        "behavior": [
            "`update({ children, joined, direction, outerRadius, seamRadius, gap, grow })` rebuilds "
            "the shells around the new children.",
            "`grow: false` hugs the content instead of sharing the group width equally between "
            "row children — the toolbar shape.",
        ],
        "basic": '''const actions = JoinedGroup({
  children: [
    Button({ icon: "undo", "aria-label": "Undo" }),
    Button({ icon: "redo", "aria-label": "Redo" }),
  ],
});''',
        "normal": '''const actions = JoinedGroup({
  joined: true,
  children: [
    Button({ icon: "delete_sweep", "aria-label": "Clear" }),
    Button({ icon: "undo", "aria-label": "Undo" }),
    Button({ icon: "redo", "aria-label": "Redo" }),
    Button({ icon: "content_copy", "aria-label": "Duplicate" }),
    Button({ icon: "delete", "aria-label": "Delete" }),
  ],
});''',
        "full": '''const stack = JoinedGroup({
  direction: "column",
  children: [
    Card({ child: Text({ text: "First" }) }),
    Card({ child: Text({ text: "Second" }) }),
    Card({ child: Text({ text: "Third" }) }),
  ],
});''',
    },
    "ThemePicker": {
        "summary": "A row of two-tone squares, one per accent family, that picks the color "
                   "the screen paints its buttons, icons and plates with.",
        "when": "Use it wherever the reader is allowed to choose the app's color — a settings "
                "screen or a preferences sheet. It picks the accent, not the theme: light and "
                "dark stay the reader's own decision.",
        "related": ["Radio", "Switch", "BottomSheet"],
        "tips": [
            "The tap is not decoration: it calls `setAccent(id)`, which repaints every widget "
            "already on screen and stores the choice, so the next visit opens the same color.",
            "An app sets its own brand at boot with `applyAccentPreference(id)`, never with "
            "`setAccent`: the first leaves the picker blank on a reader's first visit, the "
            "second answers for them before they have chosen.",
            "Twelve squares is a color survey; four is a decision. Cut the list to what the "
            "brand allows with `accents: listAccents().filter((a) => [...].includes(a.id))`.",
            "Each half of a square is the same hue in one theme: the upper-left is what it "
            "wears on a light page, the lower-right what it wears on a dark one. Only one of "
            "the two is on screen at a time, and showing both is what makes the choice safe.",
            "`surfaces: true` makes the same tap a theme instead of a brand color: the page, "
            "the panels, the cards and the hairlines are read off the family's ramp, from its "
            "palest stop down. The words never change color with it — the ink scale is the "
            "palette's own — so a tinted theme cannot make itself unreadable.",
        ],
        "accessibility": [
            "The row is a `radiogroup` named by `label` and every square is a `radio` that "
            "carries its family's name and `aria-checked`, so the answer is read and not only "
            "seen. Tab reaches the squares and Enter or Space picks one.",
            "The selected state is the page's own ink plus a tick badge, never color alone; an "
            "empty square rims in the same 3:1 gray a `Checkbox` uses for an unchecked box.",
        ],
        "behavior": [
            "`onChange(id)` fires after the screen is repainted, and re-tapping the square "
            "already chosen fires nothing.",
            "The picker subscribes to the theme, so a toggle anywhere else on the screen moves "
            "the tick here without a prop change; the subscription is released on unmount.",
            "`update({ accents, showLabels, surfaces, label, disabled })` rebuilds the grid. "
            "Any other key goes to the factory and styles the row itself.",
            "`size` is the edge of the square and defaults to the 40-unit tap minimum; the tick "
            "and its badge scale with it.",
            "Every shipped family is measured, not eyeballed: the accent carries white or dark "
            "words at 4.5:1, reads as text on the page and as a glyph on a card, and its wash "
            "sits just off the background. `tests/regression.test.js` re-measures all of it in "
            "both themes.",
        ],
        "basic": '''const accents = ThemePicker({});''',
        "normal": '''const accentRow = ThemePicker({
  size: 48,
  showLabels: true,
  onChange: (id) => console.log("accent:", id),
});''',
        "full": '''const preferences = BottomSheet({
  content: Column({
    gap: 16,
    children: [
      Text({ text: "Accent color", size: 18, fontWeight: 600 }),
      ThemePicker({
        accents: listAccents().filter((a) => ["teal", "blue", "rose", "orange"].includes(a.id)),
        size: 44,
        showLabels: true,
        label: "Choose the color of the app",
        onChange: (id) => console.log("picked:", id),
      }),
    ],
  }),
});''',
    },
    "ThemeSystem": {
        "summary": "The whole theme system as one panel: brightness, following the operating "
                   "system, contrast, the accent families as palette rows, a custom color, and "
                   "dynamic color with the palettes as fallback.",
        "when": "Use it wherever the reader may restyle the app — a settings screen or a "
                "preferences sheet. It owns light/dark, the system follow, contrast and the "
                "accent, so the app never wires those switches by hand.",
        "related": ["ThemePicker", "ThemeToggle", "Switch"],
        "tips": [
            "Every choice applies immediately through the theme APIs and persists like a "
            "`setTheme` call, so the next visit opens in the same theme.",
            "`Both` on means no theme is pinned: the app follows the OS color scheme and "
            "keeps following it when the OS flips.",
            "High contrast derives stronger ink and hairlines from each base palette; the "
            "shipped palettes stay untouched underneath.",
        ],
        "accessibility": [
            "Every row is built from native controls (segmented buttons, switches, a text "
            "input) with visible labels, so the whole panel is keyboard-operable.",
        ],
        "behavior": [
            "Brightness, Both (follow the OS), contrast and the accent palettes apply at once "
            "through the theme APIs; the panel re-renders when the theme changes anywhere else.",
            "The Custom tab registers the typed hex as its own accent (labelled by `customName`) "
            "and applies it immediately; an invalid hex does nothing.",
            "Dynamic color is shown disabled with its hint: on the web there is no wallpaper "
            "source, so the palettes above are the fallback.",
        ],
        "basic": '''const theme = ThemeSystem({});''',
        "normal": '''const preferences = ThemeSystem({
  onChange: () => console.log("theme updated"),
});''',
        "full": '''const preferences = BottomSheet({
  content: Column({
    gap: 16,
    children: [
      Text({ text: "Theme", size: 18, fontWeight: 600 }),
      ThemeSystem({}),
    ],
  }),
});''',
    },
    "ThemeToggle": {
        "summary": "A round switch that flips the app between light and dark: the sun and the "
                   "moon trade places with a short rotate-and-fade.",
        "when": "Use it in a header or a settings row when the reader is allowed to pick the "
                "theme. For picking an accent color use ThemePicker.",
        "related": ["ThemePicker", "ThemeProvider", "Icon"],
        "tips": [
            "It is a switch, not a button: the accessible name says what it controls (\"Dark mode\") and aria-checked says the state.",
            "The icon swap is a keyframe animation, so the framework's reduced-motion rule turns it off for a reader who asks.",
            "size is the button edge; the glyph is half of it.",
        ],
        "accessibility": [
            "role=\"switch\" with aria-checked, reachable and operable with Enter and Space like any other button.",
        ],
        "behavior": [
            "Pressing it calls setTheme with the opposite theme, which repaints every widget that reads the palette.",
            "In a bare mount (no runApp) the button updates its own aria-checked and glyph; the app repaint is the theme subscription's job.",
        ],
        "basic": '''const toggle = ThemeToggle();''',
        "normal": '''const toggle = ThemeToggle({ size: 44 });''',
        "full": '''Row({
  alignItems: "center",
  gap: 12,
  children: [
    Text({ text: "Dark mode", weight: 600 }),
    ThemeToggle({ size: 40, label: "Dark mode" }),
  ],
});''',
    },
    "ThemeProvider": {
        "summary": "A one-line theme setter: when `theme` is given it applies that palette "
                   "app-wide and returns `children` unchanged. It does not scope the theme to "
                   "its subtree — the whole page repaints.",
        "when": "Use it at the top of an app that decides the theme from its own state, or in a "
                "preview that is allowed to repaint the screen. Omit `theme` and it is a no-op.",
        "related": ["ThemePicker", "Container", "Text"],
        "tips": [
            "`theme: \"light\"` or `\"dark\"` calls `setTheme`, which stores the choice; omit the "
            "prop to leave the reader's theme alone.",
            "It is not a scoped provider: if you need one subtree in another palette, a "
            "`Container` with explicit colors is the honest tool.",
        ],
        "accessibility": [
            "Both shipped palettes are measured for contrast; a custom color inside the subtree "
            "must be checked against the palette you force.",
        ],
        "behavior": [
            "Returns `children` as-is, so it adds no DOM node of its own.",
            "An object `theme` never stores a preference: `{ light, dark }` token objects merge via "
            "`registerPalette`, a flat token object merges into the active palette, an accent preset "
            "(`{ id, light, dark }`) or `{ accent, surfaces }` registers/applies that accent, and an "
            "unknown shape is ignored.",
            "The theme change is global and immediate; widgets already on screen repaint through "
            "the normal theme subscription.",
        ],
        "basic": '''const themed = ThemeProvider({ theme: "dark", children: Text({ text: "Dark page" }) });''',
        "normal": '''const fromState = ThemeProvider({
  theme: isDark ? "dark" : "light",
  children: Container({ padding: 16, child: Text({ text: "Decided by the app" }) }),
});''',
        "full": '''const page = ThemeProvider({
  theme: readerPrefersDark ? "dark" : "light",
  children: Column({
    gap: 12,
    children: [
      Text({ text: "Settings", size: 20, fontWeight: 600 }),
      Switch({ label: "Dark mode", value: readerPrefersDark, onPress: toggle }),
    ],
  }),
});''',
    },
    "Dropdown": {
        "summary": "A select control that shows the current choice and opens a menu of options when clicked.",
        "when": "Use Dropdown when the option list is long enough that radios would crowd the page.",
        "related": ["Radio", "Checkbox", "Input"],
        "tips": [
            "Pass objects with value/label when the value sent to onPress must differ from the text shown, such as an id versus a name.",
            "Set clearable: true to give users an explicit way back to no selection.",
            "Bind a useState value to `value` to move the selection from code, such as auto-picking a default after a lookup; pass `''` to clear it back to the placeholder.",
        ],
        "accessibility": [
            "Supply the label prop so the trigger has a visible field name, and ensure the menu can be opened without a mouse.",
        ],
        "behavior": [
            "The option menu is portaled to document.body by default and repositions on scroll/resize; set portal: false to keep it inline.",
            "The returned element exposes value, open(), close() and update(), and removes its listeners on unmount.",
            "A value applied from outside — a bound state change or `dropdown.value = x` — re-fires onPress when it differs from the current selection, and is ignored when it is the same, so a state → value → onPress → state loop settles after one pass.",
        ],
        "basic": '''const city = Dropdown({
  options: ["Berlin", "Paris", "Tokyo"],
  placeholder: "Choose a city",
});''',
        "normal": '''const role = Dropdown({
  label: "Role",
  options: ["Admin", "Editor", "Viewer"],
  value: "Editor",
  onPress: (value) => console.log("role:", value),
});''',
        "full": '''const country = Dropdown({
  label: "Country",
  variant: "outlined",
  size: "medium",
  options: [
    { value: "us", label: "United States" },
    { value: "de", label: "Germany" },
    { value: "jp", label: "Japan" },
  ],
  value: "de",
  clearable: true,
  portal: true,
  borderRadius: 10,
  bgColor: "#ffffff",
  textColor: "#0f172a",
  onPress: (value) => {
    console.log("selected:", value);
  },
});''',
    },
    "Slider": {
        "summary": "A draggable range input that selects a numeric value along a track between min and max.",
        "when": "Use Slider when a value benefits from direct manipulation, such as volume, price or opacity.",
        "related": ["Rating", "ProgressBar", "Input"],
        "tips": [
            "onPress fires continuously while dragging; use onChangeEnd for the value to commit, such as a filter request.",
            "Set step to snap to meaningful increments instead of every integer.",
            "On a vertical slider, width is the rail's length and height its thickness.",
        ],
        "accessibility": [
            "A slider needs a visible label or value text; showValue displays the current value so it is not conveyed by thumb position alone.",
        ],
        "behavior": [
            "Dragging the track or thumb updates the value and fires onPress; releasing fires onChangeEnd once.",
            "The returned element exposes value, min, max, step, setValue() and getValue(), and disconnects its ResizeObserver on unmount.",
            "During a drag the fill follows the pointer with no easing; the 0.1s ease belongs to a value that changes by itself, from a key press or setValue().",
        ],
        "basic": '''const volume = Slider({
  value: 40,
});''',
        "normal": '''const volume = Slider({
  value: 60,
  min: 0,
  max: 100,
  step: 5,
  onPress: (value) => console.log("volume:", value),
});''',
        "full": '''const price = Slider({
  value: 250,
  min: 0,
  max: 1000,
  step: 50,
  color: "#2563eb",
  trackColor: "#e2e8f0",
  thumbSize: 24,
  showValue: true,
  valuePrefix: "$",
  showMarks: true,
  marks: [
    { value: 0, label: "$0" },
    { value: 500, label: "$500" },
    { value: 1000, label: "$1000" },
  ],
  onPress: (value) => console.log("price:", value),
  onChangeEnd: (value) => console.log("final:", value),
});''',
    },
    "SnackBar": {
        "summary": "A transient toast that appears at the edge of the screen, reports a short message, and dismisses itself.",
        "when": "Use SnackBar to confirm a completed action or surface a brief, non-blocking notice.",
        "related": ["AlertDialog", "Modal", "Button"],
        "tips": [
            "Keep message short and use SnackBar for confirmations, not for information the user must act on.",
            "A duration of 0 keeps the toast open until you call close(); otherwise it auto-dismisses.",
        ],
        "accessibility": [
            "A SnackBar disappears on its own, so make sure the same information is available elsewhere and never required reading.",
        ],
        "behavior": [
            "The element is appended to document.body and auto-removed after duration; the returned controller has show(), close() and getElement().",
            "Calling close() early cancels the pending dismissal timer and slides the toast out.",
        ],
        "basic": '''const toast = SnackBar({
  message: "Saved",
});''',
        "normal": '''const toast = SnackBar({
  message: "Changes saved",
  type: "success",
  duration: 3000,
});''',
        "full": '''const toast = SnackBar({
  message: "Could not reach the server",
  type: "error",
  duration: 5000,
  bgColor: "#1e293b",
  color: "#ffffff",
  borderRadius: 12,
  elevation: 3,
});''',
    },
    "Modal": {
        "summary": "A centered dialog over a dimmed overlay that holds a title, content and a row of actions.",
        "when": "Use Modal when the user must focus on a task or read something without leaving the page.",
        "related": ["BottomSheet", "AlertDialog", "Card"],
        "tips": [
            "Modal manages its own overlay and appends it to document.body; call the returned open() and close() to control visibility.",
            "Use closeOnOverlayClick: false for destructive or data-entry dialogs that should not be dismissed by a stray click.",
        ],
        "accessibility": [
            "Modal traps focus while open and returns it to the opener when it closes.",
            "Use title or ariaLabel to give the dialog an accessible name; ariaLabel does not render visible text.",
        ],
        "behavior": [
            "Returns a controller with open, close, toggle, destroy and an isOpen getter, plus updateContent, updateTitle and setLoading helpers.",
            "onOpen and onClose fire on state changes, and closeOnEsc installs an Escape listener that destroy() removes.",
        ],
        "basic": '''const dialog = Modal({
  title: "Welcome",
  content: "Thanks for signing up.",
});''',
        "normal": '''const profile = Modal({
  title: "Profile",
  content: "Update your account details.",
  closeOnOverlayClick: true,
  onClose: () => console.log("closed"),
});''',
        "full": '''const settings = Modal({
  title: "Settings",
  content: Column({
    gap: 12,
    children: [Switch({ label: "Dark mode" }), Switch({ label: "Compact" })],
  }),
  actions: [
    Button({ text: "Cancel", variant: "text" }),
    Button({ text: "Save", onPress: () => settings.close() }),
  ],
  closeOnOverlayClick: false,
  closeOnEsc: true,
  width: 480,
  borderRadius: 16,
  elevation: 8,
  overlayColor: "rgba(15, 23, 42, 0.5)",
  onOpen: () => console.log("opened"),
  onClose: () => console.log("closed"),
});''',
    },
    "BottomSheet": {
        "summary": "A panel that slides up from the bottom of the screen over a dimmed overlay.",
        "when": "Use BottomSheet for short, task-focused panels such as filters, share sheets or quick forms.",
        "related": ["Modal", "AlertDialog", "Card"],
        "tips": [
            "Reach for BottomSheet for lightweight panels and Modal when the content needs the user's full attention.",
            "closeOnDragDown only works together with a drag handle, so keep showDragHandle: true when enabling it.",
        ],
        "accessibility": [
            "Give the sheet a title so the panel has an accessible name, and keep the close action reachable by keyboard.",
        ],
        "behavior": [
            "Returns a controller with open, close, toggle and destroy; the overlay stays hidden until open() is called.",
            "Overlay clicks and Escape close the sheet, onOpen/onClose fire as it animates, and destroy() releases the listeners.",
        ],
        "basic": '''const sheet = BottomSheet({
  content: Text({ text: "Choose an action" }),
});''',
        "normal": '''const sheet = BottomSheet({
  title: "Share",
  content: Text({ text: "Share this document with your team." }),
  closeOnOverlayClick: true,
  onClose: () => console.log("closed"),
});''',
        "full": '''const filters = BottomSheet({
  title: "Filters",
  height: "60%",
  showDragHandle: true,
  closeOnDragDown: true,
  closeOnOverlayClick: true,
  showCloseButton: true,
  backgroundColor: "#ffffff",
  overlayColor: "rgba(15, 23, 42, 0.4)",
  borderRadius: 20,
  content: Column({
    gap: 12,
    children: [Switch({ label: "In stock" }), Checkbox({ label: "On sale" })],
  }),
  actions: [
    Button({ text: "Reset", variant: "text" }),
    Button({ text: "Apply", onPress: () => filters.close() }),
  ],
  onOpen: () => console.log("opened"),
  onClose: () => console.log("closed"),
});''',
    },
    "AlertDialog": {
        "summary": "A pre-styled confirmation dialog built on Modal, with a variant icon, message and confirm/cancel buttons.",
        "when": "Use AlertDialog when you need an explicit confirm or cancel decision from the user.",
        "related": ["Modal", "SnackBar", "Button"],
        "tips": [
            "Pick the variant that matches intent: danger for destructive actions, success for confirmations, warning when the user should pause.",
            "Set showCancel: false only for acknowledgements; most confirmations should let the user back out.",
        ],
        "accessibility": [
            "State the consequence in message and name the buttons by action such as Delete and Cancel instead of a generic OK.",
        ],
        "behavior": [
            "AlertDialog is a preset Modal: it returns { open, close, modal } and must be shown by calling open().",
            "onConfirm and onCancel run before the dialog closes; onClose fires for every dismissal, including Escape or overlay click.",
        ],
        "basic": '''const alert = AlertDialog({
  title: "Delete file?",
  message: "This action cannot be undone.",
});''',
        "normal": '''const alert = AlertDialog({
  title: "Remove item",
  message: "The item will be moved to trash.",
  confirmText: "Remove",
  cancelText: "Keep",
  onConfirm: () => console.log("removed"),
  onCancel: () => console.log("kept"),
});''',
        "full": '''const alert = AlertDialog({
  title: "Delete account",
  message: "All data will be permanently erased.",
  variant: "danger",
  confirmText: "Delete",
  cancelText: "Cancel",
  showCancel: true,
  width: 360,
  borderRadius: 20,
  onConfirm: () => console.log("confirmed"),
  onCancel: () => console.log("cancelled"),
  onClose: () => console.log("closed"),
});''',
    },
    "FloatingActionButton": {
        "summary": "A circular, elevated button that floats over content and can expand into a labeled pill or circular action menu.",
        "when": "Use FloatingActionButton for a primary screen action, or provide actions to expose related actions in a circular speed dial.",
        "related": ["Button", "Icon", "Card"],
        "tips": [
            "Keep one FloatingActionButton per screen; extended: true with a label makes the action explicit.",
            "mini: true shrinks the button for secondary floating actions.",
            "Pass actions to arrange secondary buttons around the main FAB; actionRadius controls the circle size and expands automatically when needed to avoid overlap.",
            "Set actionLayout: 'menu' when actions need visible labels in a compact popup list.",
        ],
        "accessibility": [
            "A bare icon button needs a label; prefer extended: true with a visible label, or wrap it in a Tooltip so the action is discoverable.",
        ],
        "behavior": [
            "When onPress is set the button gains a click listener and a hover scale; both the scale and pointer style are disabled when disabled is true.",
            "The icon prop accepts either an icon name or an already-built Icon widget.",
            "When actions is non-empty, pressing the main button opens or closes the action menu; selecting an action or pressing outside closes it.",
        ],
        "basic": '''const add = FloatingActionButton({
  icon: "add",
});''',
        "normal": '''const actions = FloatingActionButton({
  icon: "grid_view",
  actionLayout: "menu",
  actions: [
    { icon: "edit", label: "Edit", onPress: () => console.log("edit") },
    { icon: "visibility", label: "Preview", onPress: () => console.log("preview") },
    { icon: "settings", label: "Settings", onPress: () => console.log("settings") },
  ],
});''',
        "full": '''const create = FloatingActionButton({
  icon: "add",
  label: "New project",
  extended: true,
  backgroundColor: "#2563eb",
  foregroundColor: "#ffffff",
  elevation: 8,
  margin: 24,
  onPress: () => console.log("create"),
});''',
    },
    "Stepper": {
        "summary": "A multi-step progress indicator that shows each step as a circle, number or icon and reveals the active step's content.",
        "when": "Use Stepper for guided flows such as checkout or onboarding where the user advances through ordered steps.",
        "related": ["ProgressBar", "Button", "Container"],
        "tips": [
            "Steps are clickable, so users can jump around; use onStepChange to validate a step before allowing the move.",
            "variant: icons pulls each step's icon; circles and numbers ignore it.",
            "A step's content is a live widget and a DOM node has one parent, so build the steps array where the Stepper is built: sharing one array between two steppers empties the first slot, and the widget warns when it happens.",
            "orientation: vertical puts each label beside its marker; horizontal puts it underneath. showLabels: false hides it in both.",
        ],
        "accessibility": [
            "Expose the current position beyond the highlight color; showLabels: true gives every step visible text.",
        ],
        "behavior": [
            "Clicking a step or the Next/Back buttons calls onStepChange; the final step swaps Next for Finish, which fires onFinish.",
            "The returned element exposes goTo(index), next(), back() and getActiveStep() for imperative navigation.",
        ],
        "basic": '''const stepper = Stepper({
  steps: [
    { label: "Account", content: Text({ text: "Account details" }) },
    { label: "Done", content: Text({ text: "All set" }) },
  ],
});''',
        "normal": '''const stepper = Stepper({
  activeStep: 0,
  steps: [
    { label: "Cart", content: Text({ text: "Review your cart" }) },
    { label: "Address", content: Text({ text: "Shipping address" }) },
    { label: "Payment", content: Text({ text: "Payment method" }) },
  ],
  onStepChange: (index) => console.log("step:", index),
});''',
        "full": '''const checkout = Stepper({
  orientation: "vertical",
  variant: "icons",
  activeStep: 1,
  showLabels: true,
  showNavigation: true,
  nextLabel: "Continue",
  backLabel: "Previous",
  finishLabel: "Place order",
  steps: [
    { label: "Cart", icon: "shopping_cart", description: "3 items · $84", content: Text({ text: "Your cart" }) },
    { label: "Shipping", icon: "local_shipping", description: "12 Oak Ave", content: Text({ text: "Address" }) },
    { label: "Payment", icon: "credit_card", description: "Visa ·· 4242", content: Text({ text: "Payment" }) },
  ],
  onStepChange: (index) => console.log("step:", index),
  onFinish: () => console.log("finished"),
});''',
    },

    "NavigationRail": {
        "summary": "A vertical navigation bar: one destination per item, an active pill, "
                   "optional badges, and a compact mode that keeps only the icons.",
        "when": "Use it as the side rail of a dashboard or admin app, where the sections are many "
                "and the content needs the rest of the width. For a phone's bottom bar use BottomNavigation.",
        "related": ["BottomNavigation", "Drawer", "Tabs"],
        "tips": [
            "The rail is controlled: selectedIndex is what it paints, and onSelect is how you change it (usually a useState).",
            "extended: false collapses it to an icon rail; each item keeps its label as its accessible name.",
            "header and footer are slots: the brand goes on top, the account card on the bottom.",
            "A badge is a count or a short string; it paints with the active colors when its item is active.",
        ],
        "accessibility": [
            "The root is a nav landmark named by label (\"Pages\" by default), and the active item carries aria-current=\"page\".",
            "Items are real buttons, so Enter and Space work without a keyboard shim; a disabled item is a disabled button.",
        ],
        "behavior": [
            "update({ items, selectedIndex, extended }) rebuilds the rail; other keys go to the factory and style it.",
            "In compact mode the labels are hidden visually but kept as aria-label.",
        ],
        "basic": '''const rail = NavigationRail({
  items: [
    { icon: "home", label: "Home" },
    { icon: "payments", label: "Money" },
    { icon: "settings", label: "Settings" },
  ],
});''',
        "normal": '''const [section, setSection] = useState("rail-section", 0);
const rail = NavigationRail({
  items: [
    { icon: "space_dashboard", label: "Overview" },
    { icon: "home_work", label: "Homes", badge: 4 },
    { icon: "payments", label: "Money" },
    { icon: "settings", label: "Settings" },
  ],
  selectedIndex: section(),
  onSelect: (index) => setSection(index),
});''',
        "full": '''const [section, setSection] = useState("rail-section-full", 1);
const rail = NavigationRail({
  items: [
    { icon: "space_dashboard", label: "Overview" },
    { icon: "home_work", label: "Homes", badge: 4 },
    { icon: "groups", label: "Tenants" },
    { icon: "payments", label: "Money", badge: "2k" },
    { icon: "build", label: "Maintenance", disabled: true },
    { icon: "settings", label: "Settings" },
  ],
  selectedIndex: section(),
  onSelect: (index) => setSection(index),
  extended: true,
  label: "Main sections",
  width: 240,
  header: Text({ text: "Myrtel", weight: 700 }),
  footer: Text({ text: "v1.0", size: 11 }),
  activeColor: colors.primary,
  activeBgColor: colors.primaryBg,
});''',
    },

    "KanbanBoard": {
        "summary": "A board of columns where a card moves from one column to another by "
                   "dragging it: the connected board an order pipeline, a CRM or a production "
                   "plan is drawn as.",
        "when": "Use it for anything that is a pipeline with stages: orders moving through "
                "fulfilment, tickets, hiring, a content plan.",
        "related": ["DraggBox", "DroppBox", "ListView"],
        "tips": [
            "The board is controlled: onMove reports the move and you repaint it by passing new columns (usually a useState).",
            "renderItem is the card: return any widget and the board gives it the card shell and the drag behavior.",
            "columnWidth and gap are framework units, so the whole board scales with the reader's font size.",
            "Each board owns its drag group, so two boards on one screen never swap cards.",
        ],
        "accessibility": [
            "The board is a named region (label) and the drop zones are real targets; cards ride DraggBox, so a card can be picked up with Space, moved with the arrow keys and dropped with Enter (Escape cancels) — dragging is not mouse-only.",
        ],
        "behavior": [
            "A drop inside the same column is ignored; onMove only fires for a real column change.",
            "An empty column shows a drop placeholder and is still a target.",
            "update({ columns, renderItem }) repaints the board.",
        ],
        "basic": '''const board = KanbanBoard({
  columns: [
    { id: "todo", title: "To do", items: [{ title: "Fix the tap" }] },
    { id: "doing", title: "Doing", items: [] },
    { id: "done", title: "Done", items: [{ title: "Paint the hall" }] },
  ],
});''',
        "normal": '''const [columns, setColumns] = useState("board", [
  { id: "in", title: "Order in", items: [{ title: "#1042 · Casa Aurora" }] },
  { id: "pack", title: "Packing", items: [] },
  { id: "out", title: "Delivered", items: [] },
]);
const board = KanbanBoard({
  columns: columns(),
  renderItem: (item) => Text({ text: item.title, size: 12.5 }),
  onMove: (item, from, to) => {
    const next = columns().map((column) => ({
      ...column,
      items: column.id === from
        ? column.items.filter((entry) => entry !== item)
        : column.id === to
          ? [...column.items, item]
          : column.items,
    }));
    setColumns(next);
  },
});''',
        "full": '''const [columns, setColumns] = useState("orders", [
  { id: "in", title: "Order in", items: [{ id: 1, title: "#1042", home: "Casa Aurora", tone: "Paid" }] },
  { id: "pack", title: "Packing", items: [{ id: 2, title: "#1043", home: "Villa Verde", tone: "Pending" }] },
  { id: "hub", title: "Warehouse", items: [] },
  { id: "courier", title: "Courier", items: [] },
  { id: "done", title: "Delivered", items: [{ id: 3, title: "#1040", home: "Loft Sol", tone: "Late" }] },
]);
const board = KanbanBoard({
  columns: columns(),
  label: "Order management",
  columnWidth: 240,
  gap: 10,
  renderItem: (item) => Column({
    gap: 2,
    children: [
      Text({ text: item.title, size: 13, weight: 700 }),
      Text({ text: item.home, size: 11, color: colors.textSecondary }),
      Chip({ label: item.tone, size: 10 }),
    ],
  }),
  onMove: (item, from, to) => {
    const next = columns().map((column) => ({
      ...column,
      items: column.id === from
        ? column.items.filter((entry) => entry !== item)
        : column.id === to
          ? [...column.items, item]
          : column.items,
    }));
    setColumns(next);
  },
});''',
    },
}
