WIDGET_DOCS = {
    "Hero": {
        "summary": "A shared-element transition: a box that can fly to another one.",
        "when": "Use it when a detail screen should feel like the card opened (an image that grows into the header) instead of a cut; for a plain entrance AnimatedBox is enough.",
        "related": ["AnimatedBox", "AnimatedSwitcher", "Page"],
        "tips": [
            "Both ends need the same tag, and both must be laid out before flyTo: the flight is between measured rectangles.",
            "flyTo returns a promise: navigate after it resolves (or don't await it to navigate at once).",
        ],
        "accessibility": [
            "The flying clone is aria-hidden and never focusable, and both ends are hidden only while it flies; with reduced motion the flight is a cut, honoring the system preference.",
        ],
        "behavior": [
            "The clone starts at the source box and animates to the target box, then it is removed and both ends are visible again.",
            "duration 0 (or a reduced-motion preference) skips the animation and resolves immediately.",
        ],
        "basic": '''const cover = Hero({\n  tag: "cover",\n  child: Image({ src: poster, width: 80 }),\n});''',
        "normal": '''const card = Hero({ tag: `post-${post.id}`, child: Image({ src: post.cover }) });\n// on the detail screen, same tag:\nconst header = Hero({ tag: `post-${post.id}`, child: Image({ src: post.cover, width: 320 }) });\nawait card.flyTo(header);''',
        "full": '''const thumb = Hero({\n  tag: `photo-${photo.id}`,\n  duration: 260,\n  curve: "cubic-bezier(.2,0,0,1)",\n  child: Image({ src: photo.small, borderRadius: 12 }),\n});\nconst goDetail = async () => {\n  const big = await mountDetail(photo);\n  await thumb.flyTo(big, { duration: 320 });\n};''',
    },
    "SignaturePad": {
        "summary": "A drawing surface for a signature, with a value and a clear action.",
        "when": "Use it to capture a handwritten mark (a delivery, a consent) when an image upload is too heavy; for typed data a form field is the better input.",
        "related": ["Canvas", "Input", "FilePicker"],
        "tips": [
            "The background is part of the exported PNG: keep it opaque if the signature is shown over another colour.",
            "getValue() is lazily encoded: it only builds the data URL after a stroke, so an untouched pad is cheap.",
        ],
        "accessibility": [
            "The surface is focusable and named by ariaLabel, and the clear action is a real Button; drawing is a pointer gesture, so anything the signature unlocks should offer an alternative.",
        ],
        "behavior": [
            "Pointer strokes are drawn at the device pixel ratio and onChange fires once per finished stroke with the PNG data URL.",
            "The clear button empties the pad and reports \"\"; clear() and setValue() are silent.",
        ],
        "basic": '''const signature = SignaturePad({\n  onChange: (value) => console.log(value.length),\n});''',
        "normal": '''const sign = SignaturePad({\n  width: 360,\n  height: 180,\n  penWidth: 3,\n  onChange: (value) => form.signature = value,\n});''',
        "full": '''const consent = SignaturePad({\n  ariaLabel: "Firma de consentimiento",\n  hint: "Firma dentro del recuadro",\n  clearText: "Borrar",\n  backgroundColor: colors.card,\n  onChange: (value) => save(value),\n});\nconsent.setValue(savedSignature);''',
    },
    "PullToRefresh": {
        "summary": "A scroll area that refreshes when the reader pulls it down from the top.",
        "when": "Use it on a feed or a list that reloads as a whole, where the reader is already at the top; a Button is for a refresh that is not a gesture.",
        "related": ["ScrollRow", "ListView", "Container"],
        "tips": [
            "Return a promise from onRefresh: the indicator stays until it settles, so the spinner never lies.",
            "A pull is only taken at scrollTop 0 and when nothing is refreshing, so it never fights a scroll.",
        ],
        "accessibility": [
            "The gesture is touch-only, so the indicator is a polite live region that says what is happening; a keyboard or desktop reader needs a visible refresh control that calls refresh().",
        ],
        "behavior": [
            "Dragging down at the top moves the content with damping and grows the indicator; releasing past threshold refreshes, short of it springs back.",
            "refresh() runs the same cycle without a gesture; isRefreshing() says whether one is in flight.",
        ],
        "basic": '''const feed = PullToRefresh({\n  onRefresh: () => loadPosts(),\n  child: ListView({ children: posts }),\n});''',
        "normal": '''const inbox = PullToRefresh({\n  threshold: 64,\n  onRefresh: async () => {\n    const fresh = await fetchInbox();\n    list.update({ children: fresh.map(row) });\n  },\n  child: list,\n});''',
        "full": '''const chat = PullToRefresh({\n  height: 480,\n  maxPull: 120,\n  onRefresh: () => loadOlder(),\n  child: ListView({ children: messages.map((m) => MessageBubble(m)) }),\n});''',
    },
    "CommandPalette": {
        "summary": "A global action overlay: type to filter, arrows to move, Enter to run.",
        "when": "Use it for the actions of the whole app (jump to a screen, create something) when the chrome cannot hold them all; a Menu is for the actions of one control.",
        "related": ["Menu", "Autocomplete", "AlertDialog"],
        "tips": [
            "keywords lets a command answer to words its label does not carry (\"borrar\" for \"Eliminar\").",
            "shortcut is display only: it shows the key that already works elsewhere, it does not bind it.",
        ],
        "accessibility": [
            "The panel is a modal dialog holding Tab, the field is a combobox with aria-activedescendant, and the list is a listbox of options: arrows move, Enter runs, Escape closes and focus goes back where it came from.",
        ],
        "behavior": [
            "Opening clears the query and lists every command; typing filters on label plus keywords, capped at maxResults.",
            "Running a command closes the palette, then calls the command's onPress and onSelect; a disabled command does nothing.",
        ],
        "basic": '''const palette = CommandPalette({\n  commands: ["Nuevo archivo", "Abrir carpeta", "Guardar"],\n});\npalette.open();''',
        "normal": '''const palette = CommandPalette({\n  commands: [\n    { label: "Ir a inicio", icon: "home", shortcut: "G H", onPress: () => go("/") },\n    { label: "Nuevo proyecto", icon: "add", onPress: () => create() },\n  ],\n  onSelect: (command) => console.log(command.label),\n});''',
        "full": '''const palette = CommandPalette({\n  ariaLabel: "Acciones",\n  placeholder: "Buscar una acción…",\n  maxResults: 8,\n  commands: actions.map((a) => ({\n    label: a.title,\n    icon: a.icon,\n    keywords: a.aliases.join(" "),\n    shortcut: a.keys,\n    disabled: !a.allowed,\n    onPress: a.run,\n  })),\n  onClose: () => console.log("cerrada"),\n});''',
    },
    "Splitter": {
        "summary": "Two panes with a divider the reader can drag or move by keyboard.",
        "when": "Use it when both sides matter at once and their share is a preference (an editor and its preview, a list and its detail); Tabs is for when only one side shows.",
        "related": ["Container", "ScrollRow", "Page"],
        "tips": [
            "sizes are percentages and are normalized: [70, 30] and [7, 3] are the same split.",
            "minSize keeps a pane usable: the drag stops there instead of collapsing it to nothing.",
        ],
        "accessibility": [
            "The divider is a real separator: Tab reaches it, arrows move it (Shift for a bigger step), Home and End go to the limits, and aria-valuenow announces the split.",
        ],
        "behavior": [
            "Dragging the divider with the pointer updates the panes live and reports the pair on release.",
            "A key move reports immediately; setSizes() moves it without calling onChange.",
        ],
        "basic": '''const split = Splitter({\n  start: Text({ text: "Editor" }),\n  end: Text({ text: "Vista previa" }),\n});''',
        "normal": '''const panes = Splitter({\n  sizes: [70, 30],\n  minSize: 120,\n  start: CodeViewer({ code }),\n  end: Text({ text: "Resultado" }),\n  onChange: (sizes) => console.log(sizes),\n});''',
        "full": '''const layout = Splitter({\n  direction: "vertical",\n  sizes: [60, 40],\n  minSize: 96,\n  handleSize: 12,\n  start: MediaHeader({ image, title: "Vídeo" }),\n  end: ScrollRow({ children: comments }),\n  onChange: ([top, bottom]) => saveSplit(top, bottom),\n});''',
    },
    "TransferList": {
        "summary": "Two panes of a fixed list: move items from one side to the other.",
        "when": "Use it to choose many from many with the whole picture visible (permissions, columns, skills); MultiSelect hides the options behind a field.",
        "related": ["MultiSelect", "CheckboxGroup", "ListTile"],
        "tips": [
            "titles names both panes: a transfer list without them reads as two random lists.",
            "Give it a height that shows several rows: the panes scroll on their own.",
        ],
        "accessibility": [
            "The control is a named group with two listboxes, one per side, each named by its title; rows are ListTiles (pressable, Tab stops) and the arrows are Buttons named by aria-label.",
        ],
        "behavior": [
            "Pressing a row picks it (several at a time); the arrow buttons are disabled until something on their side is picked.",
            "Moving calls onChange with the right side in item order; setValue() moves the items silently and clears the picks.",
        ],
        "basic": '''const columns = TransferList({\n  items: ["Nombre", "Email", "Teléfono"],\n});''',
        "normal": '''const visible = TransferList({\n  items: ["Nombre", "Email", "Teléfono", "Ciudad"],\n  value: ["Email"],\n  onChange: (values) => console.log(values),\n});''',
        "full": '''const permissions = TransferList({\n  titles: ["Permisos", "Asignados"],\n  ariaLabel: "Permisos del usuario",\n  items: [\n    { value: "read", label: "Leer" },\n    { value: "write", label: "Escribir" },\n    { value: "admin", label: "Administrar" },\n  ],\n  value: ["read"],\n  height: 200,\n  onChange: (values) => save(values),\n});''',
    },
    "MultiSelect": {
        "summary": "A field that shows the chosen values as chips and toggles them in a list.",
        "when": "Use it when several options of a fixed list may be chosen at once; TagInput is for values the reader invents, Dropdown for exactly one.",
        "related": ["Dropdown", "TagInput", "CheckboxGroup"],
        "tips": [
            "Each chip carries its own remove control, so the field is a summary you can edit without reopening the list.",
            "maxSelected caps the list: the extra options simply stop toggling instead of failing later.",
        ],
        "accessibility": [
            "The field is a combobox with aria-expanded and aria-activedescendant, the panel is a listbox with aria-multiselectable, and every option is an option with aria-selected and aria-disabled.",
        ],
        "behavior": [
            "Pressing an option (or Space/Enter on the active one) toggles it and calls onChange with the whole list in item order.",
            "Enter, Space or ArrowDown on the field opens the list; Escape or Tab closes it; setValue() is silent.",
        ],
        "basic": '''const fruits = MultiSelect({\n  items: ["Manzana", "Pera", "Uva"],\n});''',
        "normal": '''const labels = MultiSelect({\n  label: "Etiquetas",\n  items: ["Urgente", "Factura", "Cliente"],\n  value: ["Factura"],\n  onChange: (values) => console.log(values),\n});''',
        "full": '''const roles = MultiSelect({\n  label: "Roles",\n  ariaLabel: "Roles del usuario",\n  items: [\n    { value: "read", label: "Leer" },\n    { value: "write", label: "Escribir" },\n    { value: "admin", label: "Administrar", disabled: true },\n  ],\n  value: ["read"],\n  maxSelected: 2,\n  onChange: (values) => save(values),\n});''',
    },
    "CheckboxGroup": {
        "summary": "A named set of checkboxes that reports its values as one list.",
        "when": "Use it when several answers to one question may be true at once: you get one array and one callback instead of a flag per box.",
        "related": ["Checkbox", "RadioGroup", "Switch"],
        "tips": [
            "The order of the reported list follows the items, not the clicks: two runs of the same form give the same array.",
            "setValue() moves the boxes without calling onChange: use it to load a saved form, not to react to the user.",
        ],
        "accessibility": [
            "It is a named group whose visible label is also its accessible name, and every option is a real Checkbox with its own aria-checked.",
        ],
        "behavior": [
            "Toggling any box calls onChange with the whole checked list; a disabled group disables every option.",
            "getValue() returns the checked values in item order.",
        ],
        "basic": '''const extras = CheckboxGroup({\n  items: ["Pan", "Queso", "Tomate"],\n});''',
        "normal": '''const toppings = CheckboxGroup({\n  label: "Extras",\n  items: ["Pan", "Queso", "Tomate"],\n  value: ["Queso"],\n  onChange: (values) => console.log(values),\n});''',
        "full": '''const permissions = CheckboxGroup({\n  label: "Permisos",\n  direction: "row",\n  items: [\n    { value: "read", label: "Leer" },\n    { value: "write", label: "Escribir" },\n    { value: "admin", label: "Administrar", disabled: true },\n  ],\n  value: ["read"],\n  onChange: (values) => save(values),\n});''',
    },
    "RadioGroup": {
        "summary": "One choice out of a list, with the group semantics and the roving focus the radio pattern asks for.",
        "when": "Use it when the options belong together and should be one Tab stop; a single Radio is for a choice you compose yourself.",
        "related": ["Radio", "Checkbox", "Dropdown"],
        "tips": [
            "Pass value when the screen owns the choice; setValue() moves it without calling onChange.",
            "Keep the labels short: the group lays them in one column (or one row with direction).",
        ],
        "accessibility": [
            "It is a named radiogroup: one Tab stop, arrows and Home/End move the selection, and each option is a real Radio with aria-checked.",
        ],
        "behavior": [
            "onChange fires on a press or a key, with the value and the item; setValue() is silent.",
            "A disabled group disables every option and keeps the keyboard out.",
        ],
        "basic": '''const choice = RadioGroup({
  items: ["Sí", "No"],
  value: "Sí",
});''',
        "normal": '''const plan = RadioGroup({
  items: [
    { value: "free", label: "Gratis" },
    { value: "pro", label: "Pro" },
  ],
  value: "free",
  onChange: (value) => console.log(value),
});''',
        "full": '''const shipping = RadioGroup({
  items: [
    { value: "std", label: "Estándar" },
    { value: "exp", label: "Express" },
    { value: "off", label: "No disponible", disabled: true },
  ],
  value: "std",
  direction: "row",
  label: "Envío",
  onChange: (value, item) => console.log(value, item),
});''',
    },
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
            "Pass `multiple: true` for a shadcn ToggleGroup type=\"multiple\": `value` is an array, each press toggles membership and `onChange(values, item)` receives the new array.",
        ],
        "accessibility": [
            "In single mode the group is a `radiogroup` named by `label`; every item is a native button with "
            "`role=radio`, its own name and `aria-checked`, so the selected state is announced, "
            "never carried by color alone. In multiple mode it is a `group` and each button carries `aria-pressed`.",
        ],
        "behavior": [
            "`onChange(value, item)` fires after the selection changes; re-tapping the current "
            "item fires nothing in single mode.",
            "`update({ items, value, multiple, joined, size, disabled, label })` rebuilds the row.",
            "In multiple mode the arrow keys move focus between items without changing the selection; Enter/Space toggles the focused item.",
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
    "ColorPicker": {
        "summary": "A grid of colour swatches with exactly one selected.",
        "when": "Use it to pick one colour out of a short known list (an accent, a tag colour, a category); a free colour needs an input.",
        "related": ["ThemePicker", "ThemeSystem"],
        "tips": [
            "Pass your own swatches to keep the choice inside the app's palette.",
            "columns is a layout hint: the swatch size already decides how many fit on a phone.",
        ],
        "accessibility": [
            "It is a radiogroup named by ariaLabel and every swatch is a radio labelled with its colour value, so the choice is announced and arrow-free but complete with Tab and Enter.",
        ],
        "behavior": [
            "One swatch is selected at a time; a press moves it and calls onChange, while update({ value }) and setValue() move it silently.",
            "The selected swatch grows its ring and takes the text ink as its border.",
        ],
        "basic": '''const accent = ColorPicker({
  colors: ["#6366f1", "#10b981", "#f59e0b", "#ef4444"],
});''',
        "normal": '''const tag = ColorPicker({
  colors: ["#6366f1", "#10b981", "#f59e0b"],
  value: "#10b981",
  onChange: (color) => console.log(color),
});''',
        "full": '''const accent = ColorPicker({
  columns: 4,
  swatchSize: 44,
  ariaLabel: "Color de acento",
  onChange: (color) => console.log("accent", color),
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
            "labels and onChange apply live through update(): the panel re-renders with the new words instead of keeping the first table.",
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
            "size and label apply live through update(): the box and the glyph resize, and the accessible name changes.",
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
    "Autocomplete": {
        "summary": "A text field that suggests matching options while you type.",
        "when": "Use it when the reader knows what they want but not its exact spelling, or when the list is too long to scan: a few suggestions beat a wall of options.",
        "related": ["Input", "Dropdown", "TagInput"],
        "tips": [
            "Keep suggestions short and ordered: the first one starts selected, so Enter picks it.",
            "filter: false lets your backend filter, and onInput is where you ask it.",
        ],
        "accessibility": [
            "The field is a combobox with aria-expanded and aria-activedescendant, the list is a listbox named by ariaLabel, and each option is an option: the arrows move the active one, Enter picks it and Escape closes.",
        ],
        "behavior": [
            "Typing filters the suggestions (case-insensitive on the label by default), capped at maxSuggestions and only after minChars.",
            "Picking an option writes its value into the field, closes the list and calls onSelect; setValue() is silent.",
        ],
        "basic": '''const fruit = Autocomplete({\n  suggestions: ["Manzana", "Mandarina", "Pera"],\n});''',
        "normal": '''const city = Autocomplete({\n  placeholder: "Ciudad",\n  suggestions: ["Madrid", "Málaga", "Sevilla", "Valencia"],\n  onSelect: (value) => console.log("elegida", value),\n});''',
        "full": '''const search = Autocomplete({\n  label: "Buscar artículo",\n  ariaLabel: "Artículo",\n  suggestions: articles.map((a) => ({ value: a.id, label: a.title })),\n  maxSuggestions: 5,\n  onInput: (text) => loadMatches(text),\n  onSelect: (id, option) => openArticle(id),\n});''',
    },
    "TimePicker": {
        "summary": "A time field: a read-only input that opens hour and minute wheels.",
        "when": "Use it for a time the reader sets by eye (an appointment, a reminder) where typing hh:mm by hand is error-prone.",
        "related": ["WheelPicker", "DatePicker", "Input"],
        "tips": [
            "The value is always 24-hour HH:MM, whatever the display: hourFormat 12 is only how it reads.",
            "minuteStep 5 or 15 turns the minute wheel into a short list of real slots.",
        ],
        "accessibility": [
            "The field is a dialog trigger with aria-expanded and carries the label (or ariaLabel); each wheel is a listbox with its own name, and the panel holds Tab while open, returning focus on close.",
        ],
        "behavior": [
            "Every wheel move rewrites the field and calls onChange; picking an hour keeps the minute, and AM/PM keeps the 12-hour face.",
            "Clicking the field or pressing Enter/ArrowDown opens it; Escape closes it; the clear button empties it and reports it; setValue() is silent and snaps the minute to the step.",
        ],
        "basic": '''const at = TimePicker({
  onChange: (value) => console.log(value),
});''',
        "normal": '''const reminder = TimePicker({
  label: "Recordatorio",
  value: "09:30",
  minuteStep: 15,
  onChange: (value) => form.at = value,
});''',
        "full": '''const opening = TimePicker({
  value: "18:00",
  label: "Apertura",
  ariaLabel: "Hora de apertura",
  hourFormat: "12",
  minuteStep: 5,
  clearable: false,
  onChange: (value) => console.log("abre", value),
});''',
    },
    "DatePicker": {
        "summary": "A date field: a read-only input that opens a month calendar.",
        "when": "Use it when a date is one value of a form; Calendar alone is for a date that is the screen (a booking grid).",
        "related": ["Calendar", "Input", "TimePicker"],
        "tips": [
            "The value is ISO (YYYY-MM-DD) and only the display is formatted: store what onChange gives you.",
            "min and max grey out the days outside the window, so the calendar answers before the submit does.",
        ],
        "accessibility": [
            "The field announces itself as a dialog trigger with aria-expanded, carries the label (or ariaLabel), and is read-only: the calendar inside is the Calendar widget with its own grid semantics.",
        ],
        "behavior": [
            "Clicking the field or pressing Enter/ArrowDown opens the calendar on the value's month; Escape closes it.",
            "Picking a day writes it, closes the panel and calls onChange; the clear button empties the field and reports it; setValue() is silent.",
        ],
        "basic": '''const day = DatePicker({\n  onChange: (iso) => console.log(iso),\n});''',
        "normal": '''const birth = DatePicker({\n  label: "Fecha de nacimiento",\n  max: today(),\n  onChange: (iso) => form.birth = iso,\n});''',
        "full": '''const booking = DatePicker({\n  value: "2026-12-20",\n  label: "Reserva",\n  ariaLabel: "Día de la reserva",\n  format: "DD/MM/YYYY",\n  locale: "es-ES",\n  min: today(),\n  max: addDays(today(), 90),\n  clearable: false,\n  onChange: (iso) => console.log("reserva", iso),\n});''',
    },
    "WheelPicker": {
        "summary": "An iOS-style wheel: a snapping column where the row in the middle is the value.",
        "when": "Use it for a short date, time or size choice where a native select feels heavy; a long list is Dropdown.",
        "related": ["Dropdown", "SegmentedControl", "Slider"],
        "tips": [
            "visible should be odd: the middle row is the value, so an even count has no centre.",
            "setValue() moves the wheel silently; use it to sync with a form, not to react to the user.",
        ],
        "accessibility": [
            "It is a listbox named by ariaLabel with one option per row and aria-selected on the value; the arrows, Home and End move a focused wheel.",
        ],
        "behavior": [
            "Scrolling snaps to a row and reports it once it settles; a press on a row selects it too.",
            "The wheel centres itself on mount, after it has a real height.",
        ],
        "basic": '''const month = WheelPicker({
  items: ["Ene", "Feb", "Mar"],
});''',
        "normal": '''const size = WheelPicker({
  items: ["S", "M", "L", "XL"],
  value: "M",
  onChange: (value) => console.log(value),
});''',
        "full": '''const hour = WheelPicker({
  items: Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0")),
  value: "09",
  visible: 5,
  itemHeight: 44,
  width: 120,
  ariaLabel: "Hora",
  onChange: (value, index) => console.log(value, index),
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
    "RangeSlider": {
        "summary": "A slider with two thumbs: one value range, dragged from either end, never crossing.",
        "when": "Use it for a minimum and a maximum at once (price from/to, age range, date span); a single value is Slider.",
        "related": ["Slider", "NumberInput"],
        "tips": [
            "Read onChangeEnd for the query and onChange for the label: dragging fires a lot.",
            "A step that divides the range keeps the thumbs on round numbers.",
        ],
        "accessibility": [
            "Each thumb is a slider with its own aria-valuenow/min/max, labelled minimum and maximum; the arrows, Home and End move a focused thumb.",
        ],
        "behavior": [
            "The pair is the widget's own state and the thumbs clamp against each other: there is no inverted range.",
            "Pressing the track moves the nearest thumb, so a tap works without hitting a 20-unit circle.",
            "update({ value }) and setValue() move the pair without calling onChange.",
        ],
        "basic": '''const price = RangeSlider({
  min: 0,
  max: 100,
  value: [20, 80],
});''',
        "normal": '''const price = RangeSlider({
  min: 0,
  max: 500,
  step: 10,
  value: [100, 300],
  onChange: ([low, high]) => console.log(low, high),
});''',
        "full": '''const range = RangeSlider({
  min: 0,
  max: 1000,
  step: 50,
  value: [200, 800],
  activeColor: colors.primary,
  trackColor: colors.border,
  onChange: ([low, high]) => console.log("live", low, high),
  onChangeEnd: ([low, high]) => console.log("query", low, high),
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
            "Pass native: true to render the browser's own <input type='range'> when you need native theming or form semantics.",
        ],
        "accessibility": [
            "A slider needs a visible label or value text; showValue displays the current value so it is not conveyed by thumb position alone.",
        ],
        "behavior": [
            "Dragging the track or thumb updates the value and fires onPress; releasing fires onChangeEnd once.",
            "The returned element exposes value, min, max, step, setValue() and getValue(), and disconnects its ResizeObserver on unmount.",
            "During a drag the fill follows the pointer with no easing; the 0.1s ease belongs to a value that changes by itself, from a key press or setValue().",
            "With native: true the element is an <input type='range'> and onPress/onChangeEnd receive numbers, not events.",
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
    "EmptyState": {
        "summary": "A centered placeholder for a screen with nothing to show: an icon, a headline, "
                   "an optional explanation and an optional action.",
        "when": "Use it for an empty list, a search with no matches, an error page, or a first run "
                "that has no content yet.",
        "related": ["Text", "Button", "Skeleton"],
        "tips": [
            "Say what is empty and what to do next: an empty state without a next step is a dead end.",
            "Pass the next step as action, usually one Button, instead of only describing it in prose.",
        ],
        "accessibility": [
            "The title and message are plain text, so make the title a complete sentence rather than an icon-only cue.",
        ],
        "behavior": [
            "The root is a centered column that fills the width it is given; put it inside the card or list area it explains.",
            "message and action are optional: without them it is the icon and the headline alone.",
        ],
        "basic": '''const empty = EmptyState({
  title: "No hay resultados",
});''',
        "normal": '''const empty = EmptyState({
  icon: "search_off",
  title: "No hay resultados",
  message: "Prueba con otra búsqueda.",
});''',
        "full": '''const empty = EmptyState({
  icon: "inbox",
  title: "Nada por aquí",
  message: "Cuando llegue un pedido aparecerá en esta lista.",
  action: Button({ text: "Recargar", onPress: () => console.log("reload") }),
});''',
    },
    "Alert": {
        "summary": "An inline banner for the message that belongs in the page: info, success, warning "
                   "or error, with an optional title, action and close button.",
        "when": "Use it for a validation summary, a degraded mode, a saved draft: feedback tied to the screen. Use AlertDialog for a decision and SnackBar for a transient toast.",
        "related": ["AlertDialog", "SnackBar", "EmptyState"],
        "tips": [
            "Keep the message a sentence with a next step; a warning with no action is noise.",
            "Put a Button in action when the reader can fix it from here.",
        ],
        "accessibility": [
            "The role follows the type: error is announced assertively as alert, the rest politely as status.",
        ],
        "behavior": [
            "The plate is the type background token, the icon and title its strong ink, and the message the body ink.",
            "dismissible draws a close button that removes the banner and then calls onDismiss.",
        ],
        "basic": '''const notice = Alert({
  message: "Guardado como borrador.",
});''',
        "normal": '''const notice = Alert({
  type: "warning",
  title: "Cuidado",
  message: "Quedan 2 GB de espacio.",
});''',
        "full": '''const notice = Alert({
  type: "error",
  title: "No se pudo enviar",
  message: "Revisa tu conexión e inténtalo de nuevo.",
  action: Button({ text: "Reintentar", onPress: () => console.log("retry") }),
  dismissible: true,
  onDismiss: () => console.log("dismissed"),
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
            "AlertDialog is a preset Modal: it returns the overlay controller (el, open, close, update, setLoading, destroy), with the Modal itself under modal, and must be shown by calling open().",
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
    "Breadcrumb": {
        "summary": "The path back up a hierarchy: pressable ancestors, a separator, and the current page.",
        "when": "Use it on a deep screen (a detail inside a section inside an area) so the reader knows where they are and can go back up.",
        "related": ["AppBar", "Drawer", "Timeline"],
        "tips": [
            "Keep the labels short and human; the trail is a map, not a URL.",
            "Set maxItems on a phone: a five-level trail wraps or pushes the current page off the row.",
        ],
        "accessibility": [
            "It is a nav named by ariaLabel and the last item carries aria-current=page; ancestors are real buttons, so the keyboard already works.",
        ],
        "behavior": [
            "Only the last item is the current page; an onPress on it is ignored.",
            "With maxItems (3 or more) the middle folds into an ellipsis: the first items and the last ones stay.",
        ],
        "basic": '''const trail = Breadcrumb({
  items: [{ label: "Inicio" }, { label: "Productos" }],
});''',
        "normal": '''const trail = Breadcrumb({
  items: [
    { label: "Inicio", onPress: () => goTo("/") },
    { label: "Usuarios", onPress: () => goTo("/users") },
    { label: "Ana" },
  ],
});''',
        "full": '''const trail = Breadcrumb({
  items: [
    { label: "Inicio", onPress: () => goTo("/") },
    { label: "Usuarios", onPress: () => goTo("/users") },
    { label: "Listas", onPress: () => goTo("/users/lists") },
    { label: "Ana", onPress: () => goTo("/users/ana") },
    { label: "Perfil" },
  ],
  maxItems: 4,
  separator: "chevron_right",
  ariaLabel: "Estás en",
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
                "and the content needs the rest of the width. For a phone's bottom bar use BottomBar.",
        "related": ["BottomBar", "Drawer", "Tabs"],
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
