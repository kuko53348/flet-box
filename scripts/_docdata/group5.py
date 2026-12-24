WIDGET_DOCS = {
    "Tooltip": {
        "summary": "Wraps a child widget and shows a labeled overlay bubble on hover or focus. "
                   "The bubble is rendered as a portal on document.body so it is never clipped.",
        "when": "Use it to explain icons, buttons, or dense fields that cannot fit a visible label.",
        "related": ["Button", "Icon", "Text"],
        "tips": [
            "Attach it to any widget via child; the tooltip is a separate portal, so overflow hidden ancestors do not cut it off.",
            "delay controls how long the pointer must rest before the tooltip appears; lower it for dense toolbars, raise it for error-prone hints.",
            "The bubble keeps to the device's safe area, so a placement is a request: an edge with no room for it gets the opposite edge instead.",
        ],
        "accessibility": [
            "The wrapped child keeps its focus handlers, so keyboard users tabbing onto it get the same tooltip as mouse hover.",
            "On a device that cannot hover the bubble stays hidden. iOS answers the first tap with a synthetic mouseenter and never sends the matching mouseleave, so a tap-shown tooltip is a bubble nothing can dismiss. Anything a tooltip explains has to be explained by the control's own label too.",
        ],
        "behavior": [
            "The tooltip hides itself on window scroll or resize and removes its body portal plus listeners on unmount.",
            "The wrapped child gains showTooltip, hideTooltip, updateContent, and updatePosition helpers for imperative control.",
            "A pointer that leaves before the wait is over never shows the bubble: leaving clears the timer.",
            "tooltipDelay is the old name of delay and is deprecated: write delay. When both are given, delay wins.",
            "The requested position is a preference, not a promise: when the bubble would not fit between the trigger and the safe-area edge it is placed on the opposite side, and the arrow follows it.",
        ],
        "basic": '''const tip = Tooltip({
  text: "Copy to clipboard",
  child: Button({ text: "Copy" }),
});''',
        "normal": '''const tip = Tooltip({
  text: "Adds the item to your cart",
  position: "bottom",
  delay: 150,
  child: Icon({ name: "shopping_cart" }),
});''',
        "full": '''const tip = Tooltip({
  text: "Only visible to workspace admins",
  child: Button({ text: "Share", variant: "outlined" }),
  position: "right",
  delay: 300,
  offset: 12,
  maxWidth: 240,
  bgColor: "#111827",
  textColor: "#f9fafb",
  showArrow: true,
  textAlign: "left",
  borderRadius: 8,
  shadow: "0 4px 12px rgba(0,0,0,0.25)",
  animationDuration: 180,
});''',
    },
    "ContextMenu": {
        "summary": "The menu a right click opens: a floating panel of actions anchored at the pointer.",
        "when": "Use it on a desktop-like surface (a table row, a card, a canvas) where an action belongs to the thing under the pointer rather than to the screen.",
        "related": ["Menu", "Dropdown", "SnackBar"],
        "tips": [
            "Keep the list short and verb-first; the panel is a shortcut, not the only way to do it.",
            "Use danger for the destructive item: it paints in the readable danger ink.",
        ],
        "accessibility": [
            "Items are real buttons and the first one takes focus: Escape closes and Tab walks the rest. Pair the right click with a visible action for touch readers.",
        ],
        "behavior": [
            "The panel is a portal in document.body, clamped inside the viewport after being measured, and registered so a rebuild disposes of it.",
            "A click outside, Escape or choosing an item closes it; choosing runs the item after closing.",
        ],
        "basic": '''const row = ContextMenu({
  child: Text({ text: "Click derecho aquí" }),
  items: [{ label: "Copiar" }, { label: "Pegar" }],
});''',
        "normal": '''const card = ContextMenu({
  child: Card({ padding: 16, child: Text({ text: "Pedido #42" }) }),
  items: [
    { label: "Abrir", icon: "open_in_new", onPress: () => console.log("open") },
    { label: "Archivar", icon: "archive", onPress: () => console.log("archive") },
  ],
});''',
        "full": '''const row = ContextMenu({
  child: ListTile({ title: "Informe.pdf", subtitle: "2.4 MB" }),
  width: 240,
  items: [
    { label: "Descargar", icon: "download", onPress: () => console.log("download") },
    { label: "Renombrar", icon: "edit", onPress: () => console.log("rename") },
    { label: "Eliminar", icon: "delete", danger: true, onPress: () => console.log("delete") },
  ],
});
row.open(120, 80);''',
    },
    "Popover": {
        "summary": "An anchored floating panel: the trigger stays in the page, the content opens beside it in a portal.",
        "when": "Use it for a small piece of contextual UI with its own content (a filter form, a mini profile, a date grid) when a modal is too much and a tooltip is not interactive.",
        "related": ["Tooltip", "Menu", "ContextMenu", "Modal"],
        "tips": [
            "Make the child a Button: it is the trigger, and a focusable trigger is what makes the popover reachable by keyboard.",
            "Set width when the content is a form; a wide panel on a phone is clamped by maxWidth anyway.",
        ],
        "accessibility": [
            "The panel is a non-modal dialog that takes the keyboard while open: Escape closes it and focus goes back to the trigger.",
        ],
        "behavior": [
            "Clicking the trigger toggles; an outside press, a scroll or a resize closes it.",
            "onOpenChange reports every open and close, programmatic ones included, and the trigger keeps aria-expanded in step.",
            "The panel is registered with the app portals, so a rebuild disposes of it.",
        ],
        "basic": '''const pop = Popover({
  child: Button({ text: "Filtros" }),
  content: Text({ text: "Nada que filtrar todavía." }),
});''',
        "normal": '''const pop = Popover({
  child: Button({ text: "Perfil" }),
  placement: "bottom",
  content: Column({ gap: 8, children: [Text({ text: "Ana Torres" }), Button({ text: "Salir" })] }),
});''',
        "full": '''const pop = Popover({
  child: Icon({ name: "tune", size: 24, onPress: () => pop.toggle() }),
  placement: "right",
  width: 260,
  onOpenChange: (open) => console.log("open", open),
  content: Column({
    gap: 12,
    children: [
      Text({ text: "Filtros", weight: 600 }),
      Checkbox({ label: "Solo activos" }),
      Button({ text: "Aplicar", onPress: () => pop.close() }),
    ],
  }),
});''',
    },
    "HoverCard": {
        "summary": "A rich preview that opens while the pointer or focus rests on its trigger and closes when both leave.",
        "when": "Use it for user cards, term glossaries, link previews or any extra detail that should not cost a click; for click-opened UI use Popover and for plain text use Tooltip.",
        "related": ["Popover", "Tooltip", "Avatar", "Text"],
        "tips": [
            "Give the trigger something focusable (a Button or a link): focusin/focusout open and close the card for keyboard readers too.",
            "openDelay and closeDelay let the pointer travel from the trigger to the panel without the card flickering.",
            "The panel is a portal on document.body and clamps itself inside the viewport; Escape closes it and returns focus to the trigger.",
        ],
        "accessibility": [
            "The trigger carries aria-haspopup and aria-expanded, and the panel is a role=tooltip that stays open while the pointer is over it.",
            "Do not put the only copy of essential information in a hover card; keep it available without hovering too.",
        ],
        "behavior": [
            "update({ content }) repaints an open card in place; update({ placement, width, openDelay, closeDelay, onOpenChange }) retunes the live card.",
            "open(), close() and isOpen() are attached to the root for programmatic control, and the panel is registered with the app portals.",
        ],
        "basic": '''const card = HoverCard({
  child: Button({ text: "Details" }),
  content: Text({ text: "Rich preview" }),
});''',
        "normal": '''const profileCard = HoverCard({
  child: Avatar({ name: "Ana Torres" }),
  placement: "right",
  content: Column({
    gap: 4,
    children: [
      Text({ text: "Ana Torres", weight: 700 }),
      Text({ text: "Tenant since 2024", size: 12, color: colors.textSecondary }),
    ],
  }),
});''',
        "full": '''const help = HoverCard({
  child: Icon({ name: "info", size: 18 }),
  width: 260,
  openDelay: 250,
  closeDelay: 150,
  onOpenChange: (open) => console.log("hover card", open),
  content: Column({
    gap: 8,
    children: [
      Text({ text: "What is this?", weight: 700 }),
      Text({ text: "A hover card stays open while you read it.", size: 13, color: colors.textSecondary }),
      Button({ text: "Got it", onPress: () => help.close() }),
    ],
  }),
});''',
    },
    "MenuBar": {
        "summary": "A horizontal bar of menus: one text trigger per menu, each opening its own panel.",
        "when": "Use it for a desktop-style top bar (File, Edit, View) or any row of menu buttons that need words instead of a kebab.",
        "related": ["Menu", "AppBar", "BottomBar"],
        "tips": [
            "menus is one entry per menu: { label, items, width?, align?, portal? }.",
            "Each trigger opens the same panel Menu does: the arrow keys, Escape and the focus scope come with it.",
            "On a phone a bar of menus competes with the bottom bar: keep it to a few words.",
        ],
        "accessibility": [
            "The bar is role=menubar and every trigger role=menuitem with aria-haspopup; the panel is role=menu.",
        ],
        "behavior": [
            "Opening one menu and pressing another trigger closes the first (the click is outside its panel).",
            "update({ menus }) rebuilds the bar.",
        ],
        "basic": '''const bar = MenuBar({
  menus: [
    { label: "File", items: [{ text: "Open" }, { text: "Close" }] },
    { label: "Edit", items: [{ text: "Copy" }] },
  ],
});''',
        "normal": '''const bar = MenuBar({
  menus: [
    { label: "File", items: fileActions, align: "start" },
    { label: "View", items: viewActions, align: "end" },
  ],
  gap: 8,
});''',
        "full": '''const bar = MenuBar({
  menus: [
    { label: "File", items: [{ text: "New", icon: "add" }, { text: "Open", icon: "folder_open" }] },
    { label: "Edit", items: [{ text: "Copy", icon: "content_copy" }, { text: "Delete", danger: true }] },
  ],
  width: "100%",
});''',
    },
    "Menu": {
        "summary": "A trigger button that opens an anchored menu of actions. The panel is a "
                   "portal on document.body, so a row's overflow cannot clip it, and it speaks "
                   "the menu keyboard pattern instead of being a second list of links.",
        "when": "Use it for the secondary actions of a row — rename, duplicate, delete — when "
                "two permanent buttons would take the space the row's own label needs.",
        "related": ["Button", "Dropdown", "ListTile"],
        "tips": [
            "Keep the items to the actions of the row it belongs to. A menu that copies the whole app navigation is a drawer with extra steps.",
            "Mark a destructive item with danger: true; the ink becomes colors.dangerStrong, the token that is readable as words.",
            "The trigger is an icon-only control, so label is not optional in practice: it is the name a screen reader reads before opening the menu.",
            "Pass trigger to replace the kebab button with your own widget (a FilledTonal Button, an icon, a chip): it gets aria-haspopup/aria-expanded, the ArrowDown/ArrowUp handling and the click/keyboard toggle.",
        ],
        "accessibility": [
            "The trigger keeps the Tab stop and reports aria-haspopup and aria-expanded; ArrowDown and ArrowUp open the panel on the first and last action.",
            "Inside the panel the arrow keys move focus between role=menuitem rows, Enter or Space runs the action, Escape closes and returns focus to the trigger, and Tab closes and moves on.",
            "The panel holds Tab while it is open through the same focus scope as the overlays, and gives focus back when it closes or unmounts.",
        ],
        "behavior": [
            "The panel is measured against the viewport: it aligns to the trigger's start or end edge and flips above the trigger when it does not fit below.",
            "Escape or a click outside the trigger and the panel closes it; scrolling or resizing while it is open repositions the panel next to its trigger; every listener is released on unmount.",
            "Changing items through update() rebuilds the open panel; setting disabled closes it and disables the trigger.",
        ],
        "basic": '''const actions = Menu({
  label: "Conversation actions",
  items: [
    { text: "Rename", icon: "edit", onPress: rename },
    { text: "Delete", icon: "delete", danger: true, onPress: remove },
  ],
});''',
        "normal": '''const rowMenu = Menu({
  label: "Project actions",
  items: [
    { text: "Rename project", icon: "edit", onPress: renameProject },
    { text: "Delete project", icon: "delete", danger: true, onPress: deleteProject },
  ],
  align: "end",
  width: 220,
});''',
        "full": '''const menu = Menu({
  label: "Message actions",
  icon: "more_vert",
  items: [
    { text: "Copy", icon: "content_copy", onPress: copy },
    { text: "Edit", icon: "edit", onPress: edit },
    { text: "Archive", icon: "archive", onPress: archive, disabled: true },
    { text: "Delete", icon: "delete", danger: true, onPress: remove },
  ],
  size: 40,
  width: 220,
  align: "start",
  portal: true,
  bgColor: "#ffffff",
  borderRadius: 8,
  disabled: false,
});''',
    },
    "InstallButton": {
        "summary": "A floating button that appears only when the browser is ready to install "
                   "the app as a PWA. It wraps a standard Button and stays hidden otherwise.",
        "when": "Use it on a landing page when you want to offer an install prompt without the "
                "browser's default install UI.",
        "related": ["Button", "SnackBar", "Modal"],
        "tips": [
            "The button listens for the browser's beforeinstallprompt event and stays hidden until an install is actually offered.",
            "It takes the same text, variant, and size vocabulary as Button, since it renders one internally.",
            "Raise bottom to float the fixed button above a bottom navigation or dock.",
        ],
        "accessibility": [
            "Give it descriptive text like \"Install app\" rather than relying on an icon-only label, since the widget is a small floating control.",
        ],
        "behavior": [
            "It hides itself permanently when the app is installed and removes its window listeners plus the underlying button on unmount.",
            "onInstalled fires when the user accepts the browser prompt; onClick fires for every click regardless of install availability.",
        ],
        "basic": '''const install = InstallButton({
  text: "Install app",
});''',
        "normal": '''const install = InstallButton({
  text: "Install app",
  variant: "filled",
  bottom: 24,
  onInstalled: () => console.log("installed"),
});''',
        "full": '''const install = InstallButton({
  text: "Add to home screen",
  variant: "filled",
  size: "large",
  bottom: 32,
  borderRadius: 32,
  padding: "14px 28px",
  bgColor: "#2563eb",
  color: "#ffffff",
  onInstalled: () => console.log("installed"),
  onClick: () => console.log("clicked"),
});''',
    },
    "Video": {
        "summary": "Renders a native <video> element with proper media attributes and a "
                   "convenient playback API. Helpers for play, pause, stop, restart, and volume. "
                   "A YouTube src (watch, short, embed, live or shorts URL) renders as a "
                   "privacy-enhanced iframe embed instead.",
        "when": "Use it to embed a clip, trailer, ambient background video, a lecture recording, "
                "or a YouTube video by pasting any youtube.com or youtu.be link as src.",
        "related": ["Audio", "Image", "Card"],
        "tips": [
            "controls, loop, muted, and autoplay are set as element properties, not CSS, so they work even though they look like styling props.",
            "Browsers block autoplay with sound; pair autoplay: true with muted: true for a reliable ambient loop.",
            "The ref callback receives the element extended with playVideo, pauseVideo, stop, restart, volumeUp, and muteVideo helpers.",
            "A YouTube link as src (youtube.com/watch, youtu.be, embed, live or shorts) becomes a youtube-nocookie iframe embed with a 16:9 box; poster is ignored in that mode, and changing src between a file and YouTube swaps the element kind in place.",
            "captions takes a VTT src or a list of { src, lang, label, default }: the first track is the default unless one says otherwise. An embed keeps its own captions.",
        ],
        "accessibility": [
            "Keep controls: true so keyboard and screen-reader users can operate playback.",
            "Give a YouTube embed a real title: it is the iframe's accessible name, and three embeds called \"Video\" are three identical frames.",
            "Caption a clip with captions: a deaf reader gets nothing from the audio track otherwise, and a track is also what makes the transcript searchable.",
        ],
        "behavior": [
            "playVideo swallows the browser's autoplay rejection instead of throwing, so it is safe to call from a click handler.",
            "On a YouTube embed the playback helpers are no-ops (there is no native media surface to drive); update({src}) with a file URL swaps the iframe back to a <video> element.",
        ],
        "basic": '''const clip = Video({
  src: "/media/intro.mp4",
});

// YouTube links work as src too:
const trailer = Video({
  src: "https://youtu.be/NWoesrlpb34",
});''',
        "normal": '''const clip = Video({
  src: "/media/intro.mp4",
  controls: true,
  width: "100%",
  height: 360,
  poster: "/media/intro-poster.jpg",
});''',
        "full": '''const clip = Video({
  src: "/media/demo.mp4",
  width: "100%",
  height: 480,
  controls: true,
  autoplay: false,
  loop: true,
  muted: true,
  poster: "/media/demo-poster.jpg",
  ref: (video) => video.playVideo(),
});''',
    },
    "IconButton": {
        "summary": "A square icon-only button with a 40-unit hit target and an accessible name.",
        "when": "Use it for toolbar actions, row actions and compact controls where the icon is the whole content and the surrounding text or the button's label gives the action its meaning.",
        "related": ["Button", "Icon", "FloatingActionButton"],
        "tips": [
            "Pass `label` (or `ariaLabel`) always: an icon-only control with no name is invisible to a screen reader.",
            "The default size is 40, the framework tap minimum; pass a larger size for a prominent action and the icon scales with it.",
            "It is a native `<button type=\"button\">`, so it submits nothing inside a form and is keyboard operable with Enter/Space.",
        ],
        "accessibility": [
            "`label` or `ariaLabel` is the accessible name; without one the widget warns and falls back to a generic name, so a build warning is a cue to fix it.",
            "Disabled controls are not focusable and announce as disabled; keep the action discoverable elsewhere if it is essential.",
        ],
        "behavior": [
            "`onPress` updates live; changing `icon`, `size`, `color` or `disabled` repaints the control without recreating it.",
            "The icon is 55% of the target size, so a 40 button carries a 22-unit glyph and keeps the tap area intact.",
        ],
        "basic": '''const save = IconButton({
  icon: "save",
  label: "Save",
  onPress: () => console.log("saved"),
});''',
        "normal": '''const toolbar = Row({
  gap: 8,
  children: [
    IconButton({ icon: "edit", label: "Edit", onPress: () => edit() }),
    IconButton({ icon: "delete", label: "Delete", disabled: !canDelete, onPress: () => remove() }),
  ],
});''',
        "full": '''const actions = Column({
  gap: 4,
  children: [
    IconButton({ icon: "share", label: "Share", color: colors.primary, size: 48, onPress: () => share() }),
    IconButton({ icon: "favorite", label: "Favorite", iconColor: colors.amber, onPress: () => toggleFavorite() }),
    IconButton({ icon: "close", label: "Close", disabled: true, onPress: () => close() }),
  ],
});''',
    },
    "KeyboardListener": {
        "summary": "A focusable wrapper that reports key down, repeat and key up events as normalized keyboard events.",
        "when": "Use it for games, remote controls, keyboard shortcuts scoped to a pane, or any screen that needs held-key state without a text field.",
        "related": ["Input", "GestureDetector", "Button"],
        "tips": [
            "With autofocus: true it takes focus when it mounts; otherwise focus it or one of its children first.",
            "Each event carries key (DOM), label (Flet spelling such as Arrow Left, A or Numpad 7), code, shift, ctrl, alt, meta and repeat.",
            "Repeats arrive through onKeyRepeat, not onKeyDown, so a held key does not fire the press handler again.",
            "For page-wide input regardless of focus use onKeyboard(); useKeys() shares one held-key state across the page.",
        ],
        "accessibility": [
            "The root is on the Tab path (tabIndex 0 by default); its content keeps its own semantics, so do not hide it with aria-hidden.",
            "A keyboard-only game still needs visible controls or announced instructions so a reader knows which keys act.",
        ],
        "behavior": [
            "keydown fires onKeyDown once per press; a held key fires onKeyRepeat for each repeat and onKeyUp once on release.",
            "Updating onKeyDown, onKeyRepeat or onKeyUp swaps the handlers without re-attaching listeners; updating content replaces the child.",
            "Unmounting removes both listeners; autofocus takes effect when the widget mounts.",
        ],
        "basic": '''const listener = KeyboardListener({
  autofocus: true,
  onKeyDown: (e) => console.log(e.label),
  content: Text({ text: "Press an arrow key" }),
});''',
        "normal": '''const held = new Set();
const playfield = KeyboardListener({
  autofocus: true,
  onKeyDown: (e) => held.add(e.label),
  onKeyUp: (e) => held.delete(e.label),
  onKeyRepeat: (e) => console.log("held", e.label),
  content: Stack({ children: [Text({ text: "Use the arrows to move" })] }),
});''',
        "full": '''const nudge = (dx, dy) => console.log("move", dx, dy);
const shoot = () => console.log("fire");
const remote = KeyboardListener({
  autofocus: true,
  onKeyDown: (e) => {
    if (e.label === "Arrow Left") nudge(-1, 0);
    if (e.label === "Arrow Right") nudge(1, 0);
    if (e.label === " ") shoot();
  },
  onKeyUp: (e) => console.log("released", e.code),
  onKeyRepeat: (e) => {
    if (e.label === "Arrow Up") nudge(0, -1);
  },
  content: Column({
    gap: 8,
    children: [Text({ text: "Click the board, then use the arrows and Space" })],
  }),
});''',
    },
    "GestureDetector": {
        "summary": "Wraps content in pointer gestures: a two-axis pan with velocity and a swipe when the travel passes a threshold.",
        "when": "Use it for drag-to-reveal, swipe-to-dismiss actions, carousel sliders and any custom gesture that needs the travel and velocity instead of a plain press.",
        "related": ["SwipeToDismiss", "Slider", "Draggable"],
        "tips": [
            "One pointer owns the gesture at a time; a second pointer is ignored rather than mixed into the deltas.",
            "The wrapper sets `touch-action: none` only while it can pan or swipe, so ordinary scrolling outside a gesture still works.",
            "Use `onPan` for live feedback and `onSwipe`/`onPanEnd` for the commit; `swipeThreshold` is in pixels, not framework units.",
        ],
        "accessibility": [
            "A gesture is not a keyboard operation: keep the action reachable by a button or a key handler for keyboard and screen-reader users.",
            "The wrapper exposes no role of its own; it is a container, so do not announce it as a control.",
        ],
        "behavior": [
            "`onPan` fires on every move; `onSwipe` fires once on release when the travel passes the threshold, choosing the axis with the larger travel.",
            "Pointer cancellation reports `cancelled: true` through `onPanEnd` and does not fire `onSwipe`.",
            "Handlers update live without recreating the wrapper; changing `disabled` stops new gestures immediately.",
        ],
        "basic": '''const card = GestureDetector({
  child: Text({ text: "Drag me" }),
  onPan: (d) => console.log("drag", d.dx, d.dy),
  onSwipe: (d) => console.log("swiped", d.direction),
});''',
        "normal": '''const swipeRow = GestureDetector({
  child: Text({ text: "Swipe to reveal" }),
  onSwipe: ({ direction }) => {
    if (direction === "left") archive();
  },
  swipeThreshold: 40,
});''',
        "full": '''const pannable = GestureDetector({
  child: Card({ child: Text({ text: "Drag and release" }) }),
  onPan: ({ dx, dy, velocity }) => setOffset(dx, dy),
  onSwipe: ({ direction, velocity }) => {
    if (velocity > 0.5) commit(direction);
  },
  onPanEnd: ({ cancelled, distance }) => {
    if (cancelled || distance < 24) reset();
  },
  disabled: isBusy,
});''',
    },
    "Lottie": {
        "summary": "Plays a Lottie animation through lottie-web, with a placeholder when the library is not loaded.",
        "when": "Use it for lightweight vector illustrations, loading states and onboarding art exported from After Effects or Figma as Lottie JSON.",
        "related": ["AnimatedBox", "Skeleton", "Image"],
        "tips": [
            "lottie-web is not bundled: load it in the app (a script tag or an import that assigns window.lottie) and the widget drives it.",
            "Pass animationData (the JSON object) or src (the URL of the JSON file); animationData wins when both are given.",
            "The returned element exposes play, pause, stop, setSpeed, goToAndStop, goToAndPlay and getAnimation.",
            "Without the library the widget renders an empty placeholder marked data-lottie-missing and warns once, so a missing script is visible instead of silent.",
        ],
        "accessibility": [
            "A Lottie is decoration or motion: give the surrounding text the meaning, and respect prefers-reduced-motion for anything that loops.",
        ],
        "behavior": [
            "The animation is destroyed and rebuilt when animationData, src or renderer changes, and destroyed on unmount.",
            "onComplete, onLoop and onLoadError are attached to lottie-web's own events.",
        ],
        "basic": '''const art = Lottie({
  src: "/animations/hello.json",
  width: 200,
  height: 200,
});''',
        "normal": '''const loader = Lottie({
  animationData: loaderJson,
  loop: true,
  autoplay: true,
  speed: 1.5,
  width: 120,
  height: 120,
});''',
        "full": '''const player = Lottie({
  animationData: heroJson,
  renderer: "svg",
  loop: false,
  autoplay: false,
  speed: 1,
  onComplete: () => console.log("done"),
  onLoadError: (event) => console.warn("lottie failed", event),
  width: "100%",
  height: 320,
});

player.play();
player.goToAndPlay(12);
player.setSpeed(0.8);''',
    },
    "ReorderableList": {
        "summary": "A vertical list whose rows can be dragged into a new order; the handle also moves a row with the arrow keys.",
        "when": "Use it for a playlist queue, a task order, dashboard cards, or any list where the order is the data.",
        "related": ["ListView", "DraggBox", "DroppBox"],
        "tips": [
            "The list is controlled: onReorder(from, to) tells the app, and the app re-renders with the new order. to is the final index after the move, like Array.splice.",
            "Pass items + renderItem for values, or children for widgets already built.",
            "The drag is vertical and the target is chosen by the row midpoints, so rows of different heights work.",
            "A handle focused with Tab answers ArrowUp/ArrowDown: reordering is not pointer-only.",
        ],
        "accessibility": [
            "Every handle is a button named Reordenar; give the row content its own label so the order is understandable.",
        ],
        "behavior": [
            "While dragging, the row follows the pointer and an insertion line shows where it will land.",
            "On pointer release the list does not mutate itself: it reports the indices and waits for the app.",
        ],
        "basic": '''const queue = ReorderableList({
  items: ["Intro", "Chorus", "Bridge"],
  renderItem: (item) => Text({ text: item }),
  onReorder: (from, to) => move(from, to),
});''',
        "normal": '''const tasks = ReorderableList({
  items: tasks,
  gap: 12,
  onReorder: (from, to) => {
    const next = [...tasks];
    next.splice(to, 0, ...next.splice(from, 1));
    setTasks(next);
  },
});''',
        "full": '''const rows = ReorderableList({
  items: cards,
  renderItem: (card, index) => Card({ child: Text({ text: card.title }) }),
  gap: 8,
  handleColor: colors.primary,
  onReorder: (from, to) => console.log("moved", index, from, "->", to),
  width: "100%",
});''',
    },
    "Camera": {
        "summary": "A live camera preview with capture, or a named placeholder when the platform has no camera or the reader refuses it.",
        "when": "Use it for a photo before uploading, an avatar shot, or the frame an ML model reads (with BarcodeScanner when the code is a barcode).",
        "related": ["BarcodeScanner", "Image", "Video"],
        "tips": [
            "Call start() from a press: the camera asks permission, so it should not open on render.",
            "capture() returns a PNG data URL of the current frame, or null before the first frame.",
            "mirrored flips both the preview and the capture, which is what a selfie expects.",
        ],
        "accessibility": [
            "The preview is named; a captured frame is an image, so give it an alt when you show it.",
        ],
        "behavior": [
            "stop() (and unmount) releases the stream and stops its tracks.",
            "Without getUserMedia, start() resolves false and the placeholder explains why; a refused stream calls onError.",
        ],
        "basic": '''const camera = Camera({ height: 320 });
camera.start();''',
        "normal": '''const camera = Camera({
  facingMode: "user",
  mirrored: true,
  onReady: () => console.log("live"),
});''',
        "full": '''const camera = Camera({
  width: "100%",
  height: 480,
  active: false,
  mirrored: false,
  placeholder: "Open the camera to take the photo",
  onError: (error) => console.warn(error),
});

const photo = camera.capture();''',
    },
    "BarcodeScanner": {
        "summary": "Camera and still-image barcode scanning through the platform's BarcodeDetector, with a built-in QR fallback and a placeholder when the platform cannot scan.",
        "when": "Use it for QR codes on tickets, product barcodes, or any code the camera can read, or call scanner.scanImage(source) for a photo the reader picked.",
        "related": ["Video", "Image", "SignaturePad"],
        "tips": [
            "Call start() from a press: opening the camera asks for permission, so it should not happen on render.",
            "stop() releases the camera and stops its tracks; onUnmount does it too.",
            "formats are the platform's own names (qr_code, ean_13, code_128...); omit them for the platform default.",
            "scanner.scanImage(source) reads a File/Blob, image URL, Image, canvas or ImageData with the same formats and reports through onScan too; the scanImage() helper returns { ok, method, codes, value, format } and calls its own onScan(value, format).",
        ],
        "accessibility": [
            "The camera preview is named, and the placeholder is words: a screen with no camera still explains itself.",
            "The scanned value is the result: announce it or show it as text after onScan.",
        ],
        "behavior": [
            "Without BarcodeDetector or getUserMedia, start() resolves false and the placeholder explains why.",
            "A code is reported once until it changes; a frame with no code is not an error.",
            "scanImage() uses BarcodeDetector when the platform has one (multiple codes plus boundingBox/cornerPoints) and falls back to a built-in QR decoder for clean images; it never touches the camera stream.",
        ],
        "basic": '''const scanner = BarcodeScanner({
  onScan: (value, format) => console.log(value, format),
  height: 240,
});
scanner.start();''',
        "normal": '''const scanner = BarcodeScanner({
  formats: ["qr_code"],
  facingMode: "environment",
  scanInterval: 250,
  onScan: (value) => setTicket(value),
});''',
        "full": '''const scanner = BarcodeScanner({
  width: "100%",
  height: 320,
  active: false,
  placeholder: "Open the camera to scan the ticket",
  onScan: (value, format) => {
    console.log(format, value);
    scanner.stop();
  },
});

scanner.start();

// A still image the reader picked:
const result = await scanner.scanImage(file);
if (result.ok) console.log(result.value, result.format);''',
    },
    "InteractiveViewer": {
        "summary": "A clipped pan/zoom surface: drag to move the content, wheel or pinch to scale it, with the transform readable from code.",
        "when": "Use it for a photo or map-like canvas the reader explores, a zoomable diagram, or any content that does not fit its box.",
        "related": ["Image", "Canvas", "Maps"],
        "tips": [
            "scale is the starting zoom; minScale and maxScale bound the gesture and the programmatic zoom.",
            "panEnabled and scaleEnabled turn each half off independently (a zoom-only chart, a pan-only strip).",
            "onTransform receives { scale, x, y } after every change, so an app can show the zoom level or persist it.",
            "The element exposes reset, zoomIn, zoomOut and getTransform for toolbar buttons.",
            "It is a Tab stop: the arrow keys pan, + and - zoom and 0 resets.",
        ],
        "accessibility": [
            "The content is still the content: keep its own labels and alt text, and do not hide text behind the zoom.",
        ],
        "behavior": [
            "One pointer pans, two pointers pinch, and the wheel zooms around the cursor, not the centre.",
            "The child is replaced by update({ child }); the transform survives it.",
        ],
        "basic": '''const viewer = InteractiveViewer({
  child: Image({ src: "/photos/plan.jpg" }),
  height: 360,
});''',
        "normal": '''const viewer = InteractiveViewer({
  child: Canvas({ width: 800, height: 800, paint: draw }),
  minScale: 0.5,
  maxScale: 6,
  onTransform: ({ scale }) => console.log("zoom", scale),
});''',
        "full": '''const viewer = InteractiveViewer({
  child: Image({ src: "/photos/map.jpg", fit: "contain" }),
  width: "100%",
  height: 480,
  scale: 1.5,
  minScale: 0.8,
  maxScale: 8,
  panEnabled: true,
  scaleEnabled: true,
  onTransform: ({ scale, x, y }) => console.log(scale, x, y),
});

viewer.zoomIn();
viewer.zoomOut();
viewer.reset();''',
    },
    "Audio": {
        "summary": "A thin wrapper around the native <audio> element with reliable duration "
                   "detection, progress callbacks, and an imperative playback API. It can play "
                   "without visible controls.",
        "when": "Use it for background music, podcasts, or any audio player where you build your "
                "own transport controls.",
        "related": ["Video", "Slider", "Icon"],
        "tips": [
            "controls defaults to false, so set controls: true for the native player or build a custom one from the element's playback methods.",
            "onTimeUpdate receives (current, duration, percent) while onProgress receives only the percent, so pick the callback with the shape you need.",
            "Duration detection polls the element and can fall back to decoding the file with AudioContext when the browser reports an unknown duration.",
        ],
        "accessibility": [
            "When controls: false there is no visual affordance, so pair it with visible play/pause buttons for assistive technology users.",
        ],
        "behavior": [
            "onLoad fires exactly once, when the duration is first resolved, which can arrive after loadedmetadata for some formats.",
            "The duration polling interval is cleared on unmount, and the fetch-based duration fallback runs only if the duration is still unknown after two seconds.",
        ],
        "basic": '''const track = Audio({
  src: "/media/song.mp3",
});''',
        "normal": '''const track = Audio({
  src: "/media/song.mp3",
  controls: true,
  volume: 0.8,
  onEnd: () => console.log("finished"),
});''',
        "full": '''const track = Audio({
  src: "/media/podcast.mp3",
  autoplay: false,
  controls: false,
  loop: false,
  muted: false,
  volume: 0.7,
  onPlay: () => console.log("playing"),
  onPause: () => console.log("paused"),
  onTimeUpdate: (current, duration, percent) => console.log(percent),
  onLoad: (duration) => console.log(duration),
  ref: (audio) => audio.playAudio(),
});''',
    },
    "CircularBar": {
        "summary": "A circular or radial progress indicator drawn on canvas. It can show a "
                   "percentage or raw value, an optional label, gradients, glow, and markers.",
        "when": "Use it for scan-style progress, scores, budgets, or any gauge that benefits "
                "from a ring layout instead of a horizontal bar.",
        "related": ["CircularChart", "ProgressBar", "Rating"],
        "tips": [
            "Leave size unset to fill the parent width, or set size for a fixed square canvas.",
            "valueFormat accepts \"percent\", \"value\", or \"custom\"; customValueFormatter overrides how the number is rendered entirely.",
            "When valueFormat is \"value\", use valuePrefix and valueSuffix to render units like \"$\" or \"%\".",
        ],
        "accessibility": [
            "Canvas contents are invisible to assistive technology, so add a label or subtitle next to the bar to give the number context.",
        ],
        "behavior": [
            "With animate: true the sweep animates from zero and onComplete fires once it reaches the target value.",
            "Clicking the bar passes { value, max, percent } to onClick; hovering toggles the onHover boolean.",
            "When size is unset the canvas re-measures its container via ResizeObserver and releases the observer on unmount.",
            "color, strokeWidth and size apply live: the ring repaints itself instead of keeping the construction values.",
        ],
        "basic": '''const progress = CircularBar({
  value: 72,
});''',
        "normal": '''const progress = CircularBar({
  value: 72,
  max: 100,
  size: 160,
  color: "#2563eb",
  backgroundColor: "#e5e7eb",
  showValue: true,
});''',
        "full": '''const progress = CircularBar({
  value: 820,
  max: 1000,
  size: 200,
  strokeWidth: 16,
  color: "#10b981",
  backgroundColor: "#e5e7eb",
  valueFormat: "value",
  valuePrefix: "$",
  valueDecimals: 0,
  label: "Revenue",
  subtitle: "this month",
  lineCap: "round",
  animate: true,
  animationDuration: 900,
  gradient: ["#34d399", "#059669"],
  onComplete: () => console.log("done"),
  onClick: (data) => console.log(data.percent),
});''',
    },
    "CircularChart": {
        "summary": "A pie or donut chart drawn on canvas with per-slice value, label, and color. "
                   "It supports rounded slices, semi-circles, center content, and entry animation.",
        "when": "Use it to show part-to-whole breakdowns such as traffic sources, spending, or "
                "task status distribution.",
        "related": ["CircularBar", "Chart", "Card"],
        "tips": [
            "Each slice is { value, label, color }; omit color to take colors from defaultColors in order.",
            "Set innerRadius for a donut, or widen strokeWidth relative to size to make a ring.",
            "semiCircle: \"top\" renders a half gauge and adjusts the canvas aspect to match.",
            "Fluid charts (no size) fill their column up to maxSize (320 by default) and stay centered, so the same chart fits a 320px phone and a desktop card.",
            "showLegend: true renders the slice list (dot + label · share) under the chart and updates with data.",
        ],
        "accessibility": [
            "Canvas slices are not read by screen readers; mirror the same data in text or a table legend beside the chart.",
        ],
        "behavior": [
            "centerContent accepts a string or a widget rendered in the donut hole.",
            "The hole is the page showing through, not a filled disc, so a donut reads as a ring on any surface.",
            "onHover receives (slice | null, index) as the pointer moves between slices, and onComplete fires when the entry sweep finishes.",
        ],
        "basic": '''const chart = CircularChart({
  data: [
    { value: 60, label: "Direct", color: "#2563eb" },
    { value: 40, label: "Referral", color: "#10b981" },
  ],
});''',
        "normal": '''const chart = CircularChart({
  data: [
    { value: 60, label: "Direct", color: "#2563eb" },
    { value: 25, label: "Search", color: "#f59e0b" },
    { value: 15, label: "Social", color: "#ef4444" },
  ],
  size: 200,
  strokeWidth: 24,
  showLabels: true,
});''',
        "full": '''const chart = CircularChart({
  data: [
    { value: 42, label: "Desktop", color: "#2563eb" },
    { value: 33, label: "Mobile", color: "#10b981" },
    { value: 25, label: "Tablet", color: "#f59e0b" },
  ],
  size: 240,
  strokeWidth: 28,
  innerRadius: 70,
  cornerRadius: 6,
  startAngle: -Math.PI / 2,
  animate: true,
  animationDuration: 800,
  showLabels: true,
  labelSize: 13,
  centerContent: "Traffic",
  sliceBorderWidth: 2,
  sliceBorderColor: "#ffffff",
  onHover: (slice, index) => console.log(slice?.label, index),
  onClick: (slice, index) => console.log(slice.label, index),
  onComplete: () => console.log("drawn"),
});''',
    },
    "Sparkline": {
        "summary": "A tiny inline trend line drawn as SVG: data in, one path out. No axes, no "
                   "legend, no tooltip — just the shape of a series in the space of a word.",
        "when": "Use it inside a table cell, a KPI card or a metric row where the trend matters "
                "and a full Chart would be noise.",
        "related": ["Chart", "MiniBars", "Gauge"],
        "tips": [
            "Pin min and max when several sparklines sit side by side: an auto scale makes each one look equally dramatic.",
            "fillColor turns the line into an area chart; it takes any theme color.",
            "smooth joins the points with a curve that never overshoots the data.",
            "showLast draws a dot on the latest point; width and height accept CSS lengths such as \"100%\" as well as framework numbers.",
        ],
        "accessibility": [
            "The chart is decorative by default (aria-hidden). Pass label to give it an accessible name, and put the numbers in text beside it.",
        ],
        "behavior": [
            "Non-finite values are dropped, so a gap in the data does not break the path.",
            "update({ data, color, smooth, ... }) redraws in place through composeUpdate.",
            "A single value draws a dot-sized path instead of nothing.",
        ],
        "basic": '''const trend = Sparkline({ data: [4, 7, 5, 9, 6, 11, 8] });''',
        "normal": '''const revenue = Sparkline({
  data: [12, 18, 15, 22, 19, 27, 24, 31],
  width: 160,
  height: 40,
  color: colors.primary,
  fillColor: colors.primaryBg,
  smooth: true,
});''',
        "full": '''const visits = Sparkline({
  data: [120, 132, 128, 150, 143, 171, 165, 180, 172, 190],
  width: 200,
  height: 48,
  color: colors.primary,
  fillColor: colors.primaryBg,
  lineWidth: 3,
  smooth: true,
  min: 100,
  max: 200,
  label: "Visits per day",
});''',
    },
    "MiniBars": {
        "summary": "A compact strip of proportional bars for a KPI card or a table cell. The "
                   "tallest value can carry its own color, which is the whole annotation a "
                   "sparkline-sized chart needs.",
        "when": "Use it for a short series where the comparison between bars is the message: "
                "sales per week, requests per hour, spend per category.",
        "related": ["Sparkline", "Chart", "ProgressBar"],
        "tips": [
            "highlightColor marks the peak bar; leave it null for one flat color.",
            "Pin max when several strips share a scale, or the tallest bar always fills the height.",
            "radius rounds each bar; 0 gives the crisp column look.",
        ],
        "accessibility": [
            "The strip is decorative by default (aria-hidden). Pass label to name it, and read the values in text beside it.",
        ],
        "behavior": [
            "Non-finite values are dropped and the bars are rebuilt on every update.",
            "A zero value paints a zero-height bar, so a gap in the series stays visible.",
        ],
        "basic": '''const week = MiniBars({ data: [4, 8, 3, 9, 6] });''',
        "normal": '''const sales = MiniBars({
  data: [12, 18, 9, 24, 15, 21],
  width: 140,
  height: 36,
  gap: 4,
  radius: 3,
  highlightColor: colors.secondary,
});''',
        "full": '''const load = MiniBars({
  data: [3, 5, 8, 6, 11, 9, 14, 12],
  width: 180,
  height: 44,
  gap: 3,
  color: colors.primary,
  highlightColor: colors.secondary,
  radius: 2,
  max: 16,
  label: "Requests per hour",
});''',
    },
    "Waveform": {
        "summary": "The peaks of an audio file as a bar strip, with the played part tinted: "
                   "a seek bar that shows the shape of the sound.",
        "when": "Use it in a player when you already have the audio's peaks: the reader sees "
                "where the quiet and loud parts are and can jump exactly there.",
        "related": ["Audio", "MiniBars", "Sparkline", "ProgressBar"],
        "tips": [
            "Decode once and cache the peaks: decoding a file is the expensive half, drawing is not.",
            "progress is a share (0..1), not seconds: divide by the duration yourself.",
            "Pass the same number of peaks on every update, or the strip is rebuilt.",
        ],
        "accessibility": [
            "Without label the strip is decorative (aria-hidden). With onSeek it becomes role=slider with aria-valuenow, so give it a label.",
            "Pair it with the screen's own slider when keyboard seeking matters: the strip only reads clicks.",
        ],
        "behavior": [
            "peaks are clamped to 0..1 and non-finite entries are dropped.",
            "onSeek receives the clicked fraction of the width (0..1); multiply by the duration to seek.",
            "A progress change repaints only the bars that changed color.",
        ],
        "basic": '''const wave = Waveform({ peaks: [0.2, 0.6, 0.9, 0.4, 0.7], progress: 0.4 });''',
        "normal": '''const wave = Waveform({
  peaks,
  progress: player.time / player.duration,
  onSeek: (fraction) => player.seek(fraction * player.duration),
  label: "Song position",
});''',
        "full": '''const wave = Waveform({
  peaks,                // 0..1, one per bar
  progress: 0.35,       // played share
  height: 56,
  gap: 3,
  radius: 3,
  color: colors.textDisabled,
  playedColor: colors.primary,
  onSeek: (fraction) => player.seek(fraction * duration),
  label: "Song position",
});''',
    },
    "Gauge": {
        "summary": "A 270° progress gauge drawn as one SVG arc, with its value in the middle. "
                   "It is the dial a dashboard puts beside a number.",
        "when": "Use it for a single bounded metric: disk usage, a score, completion of a goal. "
                "For several values at once use CircularChart.",
        "related": ["CircularBar", "CircularChart", "ProgressBar"],
        "tips": [
            "value is clamped to min..max, so an out-of-range number never draws past the arc.",
            "suffix appends to the printed value: use \"%\" for a percentage and \"\" for a raw count.",
            "showMinMax prints the scale ends at the open ends of the arc, useful when min/max are not 0..100.",
            "The arc animates through a CSS transition, so update({ value }) moves it smoothly.",
        ],
        "accessibility": [
            "The SVG is aria-hidden; the value is real text in the middle, so a reader hears it. Pass label to caption what it measures.",
        ],
        "behavior": [
            "The track and the arc are the same circle geometry: changing thickness keeps both aligned.",
            "showValue: false hides the readout and leaves only the arc; a label with no value still shows the caption.",
        ],
        "basic": '''const usage = Gauge({ value: 62 });''',
        "normal": '''const score = Gauge({
  value: 78,
  size: 140,
  thickness: 12,
  color: colors.primary,
  suffix: "%",
  label: "Health",
});''',
        "full": '''const storage = Gauge({
  value: 46,
  min: 0,
  max: 200,
  size: 160,
  thickness: 14,
  color: colors.secondary,
  trackColor: colors.gray200,
  showValue: true,
  suffix: " GB",
  label: "Storage used",
});''',
    },
    "Spinner": {
        "summary": "A compact indeterminate loading ring (the shadcn Spinner) built as inline SVG.",
        "when": "Use it for a loading row, button or section that is still fetching data or running a task. For a determinate value use ProgressBar or CircularBar.",
        "related": ["ProgressBar", "CircularBar", "Skeleton"],
        "tips": [
            "size is in framework units (16 by default); thickness is the SVG stroke width (0-10) and speed is milliseconds per turn (800 by default).",
            "Give it a label to announce it as role=status; without a label it is decorative (aria-hidden).",
        ],
        "accessibility": [
            "With label, the root is a role=status live region with that accessible name; without one it is hidden from assistive technology, so do not rely on it as the only loading signal.",
        ],
        "behavior": [
            "The spin uses the shared fletbox-spinner keyframes and the engine's reduced-motion hook, so a reader asking for less motion sees a still ring.",
            "update({ size, color, thickness, speed, label }) repaints live; the SVG stays square.",
        ],
        "basic": '''const loading = Spinner({ label: "Loading" });''',
        "normal": '''const saving = Spinner({ size: 20, color: colors.primary, thickness: 2.5, speed: 700, label: "Saving" });''',
        "full": '''const inline = Row({
  gap: 8,
  alignItems: "center",
  children: [
    Spinner({ size: 16, label: "Loading results" }),
    Text({ text: "Loading results…", size: 14, color: colors.textSecondary }),
  ],
});''',
    },
    "Rings": {
        "summary": "Concentric progress rings, the activity-rings pattern: one arc per "
                   "value, each on its own radius, sharing one maximum.",
        "when": "Use it when several related percentages read better together than apart: "
                "a health score, a budget split, a server's load and memory at once.",
        "related": ["CircularBar", "CircularChart", "Gauge"],
        "tips": [
            "The outermost ring is the first entry; give each ring a label and the accessible summary writes itself.",
            "max is shared: with max: 10 a value of 5 fills half of its ring.",
            "gap and thickness are what keep the rings from touching; the default pair reads as one set.",
        ],
        "accessibility": [
            "The SVG is a named image: by default its label is a summary of every ring (\"North America 55 of 100\"), and passing label replaces it.",
        ],
        "behavior": [
            "Each ring is drawn with pathLength 100, so its dash is the percentage itself and every ring uses the same units.",
            "A value of 0 draws only the track; a value above max is clamped to a full ring.",
            "update({ data, max, thickness, rounded, ... }) repaints in place.",
        ],
        "basic": '''const share = Rings({
  data: [{ value: 55 }, { value: 34 }, { value: 8 }],
});''',
        "normal": '''const audience = Rings({
  data: [
    { value: 55, label: "North America", color: "#2f7d78" },
    { value: 34, label: "Europe", color: "#e8a33d" },
    { value: 8, label: "Oceania", color: "#7c5cbf" },
    { value: 3, label: "Elsewhere", color: "#c95b5b" },
  ],
  size: 200,
  thickness: 12,
  gap: 6,
  centerContent: Text({ text: "45.7K", weight: 700 }),
});''',
        "full": '''const rings = Rings({
  data: [
    { value: 82, label: "Health", color: colors.primary },
    { value: 64, label: "Budget", color: colors.secondary },
    { value: 41, label: "Load", color: colors.warning },
    { value: 96, label: "Coverage", color: colors.success },
  ],
  max: 100,
  size: 220,
  thickness: 14,
  gap: 8,
  rounded: true,
  trackColor: colors.gray100,
  startAngle: -90,
  centerContent: Column({
    alignItems: "center",
    children: [Text({ text: "82", size: 28, weight: 700 }), Text({ text: "score", size: 11 })],
  }),
  label: "Quarterly health rings",
});''',
    },
    "Markdown": {
        "summary": "Renders markdown source as styled HTML with scoped CSS, syntax-highlighted "
                   "code blocks, copy buttons, tables, and blockquotes inside a scrollable surface.",
        "when": "Use it for documentation, changelogs, readmes, or any user-facing text authored "
                "in Markdown.",
        "related": ["Text", "CodeViewer", "Card"],
        "tips": [
            "text, source, and content are interchangeable aliases for the markdown source.",
            "Tune the palette with the per-instance props (codeBgColor, preBgColor, linkColor), and set maxHeight with overflow to keep long pages scrollable.",
            "Code blocks are syntax-highlighted and get a one-click copy action out of the box.",
        ],
        "accessibility": [
            "Keep link text descriptive; rendered links stay real anchors that the keyboard can tab to.",
            "Heading levels map to real h1-h6 elements, so keep the document hierarchy sensible.",
        ],
        "behavior": [
            "Generated styles are scoped to each instance, so several Markdown blocks never leak CSS into each other.",
            "Rendered HTML is sanitized before insert; allowDangerousHtml stays false by default for untrusted input.",
            "Inline code writes the palette's readable red, so 12px words clear 4.5:1 on the code plate in both themes.",
            "A link takes the palette's readable blue, because in light `primary` is the page's own ink and the link would vanish into the sentence.",
        ],
        "basic": '''const notes = Markdown({
  content: `# Hello

**FletBox** renders markdown.`,
});''',
        "normal": '''const readme = Markdown({
  content: `# Getting started

Edit the **props** and render.`,
  fontSize: 15,
  lineHeight: 1.7,
  linkColor: "#2563eb",
});''',
        "full": '''const guide = Markdown({
  content: `# Guide

- Install FletBox
- Write declarative UI`,
  fontSize: 16,
  lineHeight: 1.8,
  color: "#1f2937",
  linkColor: "#2563eb",
  codeBgColor: "#f3f4f6",
  preBgColor: "#111827",
  preBorderRadius: 8,
  blockquoteBorderColor: "#e5e7eb",
  tableHeaderBgColor: "#f9fafb",
  headingColor: "#111827",
  padding: 16,
  borderRadius: 12,
  backgroundColor: "#ffffff",
  maxHeight: 480,
  overflow: "auto",
});''',
    },
    "Marquee": {
        "summary": "A looping ticker that scrolls its content sideways forever.",
        "when": "Use it for a long label in a narrow bar (a now-playing title, a stock ticker); a paragraph belongs in a wrapping Text.",
        "related": ["Text", "AnimatedBox", "Carousel"],
        "tips": [
            "Keep the child presentational and single-line: it is duplicated to close the loop.",
            "speed is pixels per second, so the loop stays smooth whatever the content width.",
        ],
        "accessibility": [
            "The duplicate is a visual copy; the engine's reduced-motion rule stops the loop for a reader who asked for no motion.",
        ],
        "behavior": [
            "The track holds two copies, each followed by gap, so translating by half of it lands exactly on the second copy.",
            "pauseOnHover stops the animation while the pointer is over the ticker.",
        ],
        "basic": '''const ticker = Marquee({
  child: Text({ text: "Envío gratis a partir de 30 €" }),
});''',
        "normal": '''const nowPlaying = Marquee({
  child: Text({ text: "Song name — Artist" }),
  speed: 40,
});''',
        "full": '''const ticker = Marquee({
  child: Row({ gap: 8, children: [Icon({ name: "bolt", size: 16 }), Text({ text: "Oferta del día" })] }),
  speed: 80,
  direction: "right",
  gap: 32,
  pauseOnHover: true,
});''',
    },
    "AnimatedSwitcher": {
        "summary": "One slot that crossfades to new content instead of replacing it in place.",
        "when": "Use it when the same area shows different things (a result count, a selected tab's panel, a status) and the jump would read as a glitch.",
        "related": ["AnimatedBox", "AnimatedText", "Tabs"],
        "tips": [
            "Keep both contents the same size or give the switcher a height: a crossfade does not reserve space.",
            "Call switchTo() or update({ content }) with a built widget; the old one is removed after it faded.",
            "`transition` picks the swap style: `fade` (default), `scale` or `rotation`; `duration` and `reverseDuration` time the outgoing and incoming halves separately, with `switchOutCurve`/`switchInCurve` easing each.",
        ],
        "accessibility": [
            "A fade is polite motion: the content is there at the end of it, and reduced motion lands it in one frame.",
        ],
        "behavior": [
            "content is the switcher's own slot, so update({ content }) animates instead of the engine swapping children.",
            "A second swap during the first wins: the older one stops at its next await.",
            "scale shrinks the slot to 0.92 on the way out and grows it back on the way in; rotation turns it to 90deg and back; duration is the outgoing total (half sweep) and reverseDuration the incoming total, both defaulting to the same time.",
        ],
        "basic": '''const switcher = AnimatedSwitcher({
  content: Text({ text: "3 resultados" }),
});''',
        "normal": '''const switcher = AnimatedSwitcher({
  duration: 260,
  reverseDuration: 320,
  transition: "scale",
  switchOutCurve: "easeIn",
  switchInCurve: "easeOut",
  content: Text({ text: "Cargando…" }),
});
switcher.switchTo(Text({ text: "Listo" }));''',
        "full": '''const panel = AnimatedSwitcher({
  content: Card({ padding: 16, child: Text({ text: "Día" }) }),
});
const pick = (name) => panel.switchTo(
  Card({ padding: 16, child: Text({ text: name }) })
);''',
    },
    "AnimatedBox": {
"summary": "Wraps a single child and plays a sequence of CSS animations described by "
           "effect/from/to steps. It handles keyframes, timing, and fill mode for you.",
        "when": "Use it to animate a widget's position, transform, color, or size without "
                "hand-writing CSS keyframes.",
        "related": ["AnimatedText", "Text", "Container"],
        "tips": [
            "A step is `{ effect, from, to }`, where the effect is one of `scale`, `scaleX`, `scaleY`, `rotate`, `rotateX`, `rotateY`, `rotateZ`, `skewX`, `skewY`, `translateX`, `translateY`, `translateZ`, `opacity`, `color`, `backgroundColor`, `borderColor`, `borderWidth`, `borderRadius`, `width`, `height`, `boxShadow`, `background`, `textGradient`, `clipPath`, `filter` or `textShadow` (the margin and padding steps work as well). A name outside that list does nothing, silently. The `preset` prop names a ready-made entrance ('fadeInUp', 'zoomIn', 'bounceIn', 'pulse', 'shakeX', 'swingIn', 'flipInX'...), `autoPlay: false` starts paused (the element gains `playAnimations()` / `pauseAnimations()` / `restartAnimations()`), and `onComplete` fires once when the one-shot steps end.",
            "Each step's `duration`, `delay` and `loop` are read off **that step**: a 600 ms `scale` and a 400 ms `opacity` in one entrance run together for 600 ms, with the fade holding from 400 ms on. Times are milliseconds as a number (`duration: 400`) or a CSS time as a string (`delay: \"0.4s\"`); a bare number as a `delay` used to make the whole `animation` shorthand invalid, which read as the widget not animating at all.",
            "`reverse: true` makes a step swing back to `from` instead of holding `to`; with `loop: true` it breathes.",
            "A looping step and a one-shot step cannot share one `@keyframes` rule — repeating the rule repeats the entrance — so they are generated as two rules. Two rules cannot compose one `transform`, so keep every transform step in one group: mixing a looping `rotate` with a one-shot `translateY` moves only one of them, and the widget warns about it.",
            "A length is a framework unit, not a pixel: `translateY: 20` is `20 / base-font-size` rem, so the movement grows with the reader's font like the rest of the UI.",
            "`top`, `right`, `bottom` and `left` are forwarded to the child's dataset as positioning hints for layout systems.",
        ],
        "accessibility": [
            "Nothing to do here: the engine reads `prefers-reduced-motion` and the [motion mode](../tools/animation.md#reduced-motion), and a looping or entering step collapses to one frame that lands on its `to` values, so content is never held invisible behind an animation the reader refused.",
        ],
        "behavior": [
            "Every step's `from` is written on the element before its rule starts, including the ones that begin later — so there is no flash of the final state before the keyframes run, and no flash of the *first* step's end while a delayed step waits.",
            "Generated `@keyframes` are named by their content and injected once, so a sequence repeated — or one word staggered across `AnimatedText` letters — reuses one rule instead of adding a `<style>` per call.",
        ],
        "basic": '''const badge = AnimatedBox({
  child: Text({ text: "Hello" }),
  animations: [{ effect: "scale", from: 1, to: 1.2 }],
});''',
        "normal": '''const hero = AnimatedBox({
  child: Card({ child: Text({ text: "FletBox" }) }),
  animations: [
    { effect: "opacity", from: 0, to: 1 },
    { effect: "translateY", from: 20, to: 0 },
  ],
  timing: "ease-out",
});''',
        "full": '''const toast = AnimatedBox({
  child: Text({ text: "Saved" }),
  // Each step keeps its own clock: the fade is over while the lift is still moving.
  animations: [
    { effect: "opacity", from: 0, to: 1, duration: 200 },
    { effect: "translateY", from: 16, to: 0, duration: 400, delay: 120 },
    { effect: "backgroundColor", from: "#fef3c7", to: "#ffffff", duration: 600 },
  ],
  timing: "ease-out",
  delay: 200,
  fillMode: "forwards",
  top: 16,
  right: 16,
});''',
    },
    "AnimatedText": {
        "summary": "Splits a Text widget into individual characters and animates each one, "
                   "optionally staggering the start of every letter for a cascade effect.",
        "when": "Use it for headline entrances, logo reveals, or any place letter-by-letter motion "
                "adds polish.",
        "related": ["AnimatedBox", "Text", "Container"],
        "tips": [
            "`child` must be a Text widget, because its text is split into single-character widgets that inherit the original props.",
            "Set `sameTime: false` and control `delayBetween` to create a wave; use `sameTime: true` for a synchronized pop. `delayBetween` is in **seconds** — `0.05` staggers the letters 50 ms apart, while `5` is a five-second wait per character.",
            "The letters share one generated `@keyframes` rule and each carries its own delay, so a staggered headline costs one rule, not one per character.",
            "`orientation: \"column\"` stacks the letters vertically for vertical-word effects.",
            "Each step is [AnimatedBox's](AnimatedBox.md) step, so a per-letter `duration` belongs to the step, not to the widget.",
        ],
        "accessibility": [
            "The animated letters remain ordinary text, so screen readers still read the full word; avoid animating for longer than a moment.",
        ],
        "behavior": [
            "Spaces are rendered as fixed-width spacers rather than animated characters, keeping word breaks intact.",
            "If animations is empty the original child is returned unchanged, so you can branch cheaply.",
        ],
        "basic": '''const title = AnimatedText({
  child: Text({ text: "FletBox" }),
  animations: [{ effect: "translateY", from: 16, to: 0 }],
});''',
        "normal": '''const title = AnimatedText({
  child: Text({ text: "Hello world" }),
  animations: [{ effect: "opacity", from: 0, to: 1 }],
  sameTime: false,
  delayBetween: 0.08,
});''',
        "full": '''const title = AnimatedText({
  child: Text({ text: "Welcome" }),
  animations: [
    { effect: "scale", from: 0.5, to: 1 },
    { effect: "rotate", from: -8, to: 0 },
  ],
  sameTime: true,
  orientation: "column",
});''',
    },
    "ParallaxBox": {
        "summary": "A container that shifts its child in response to scroll, mouse position, or "
                   "hover entry. It clamps movement to a max offset and eases with a transition.",
        "when": "Use it to give hero sections or layered illustrations depth as the user scrolls "
                "or moves the pointer.",
        "related": ["AnimatedBox", "Image", "Container"],
        "tips": [
            "type: \"scroll\" follows the window scroll; \"mouse\" tracks the pointer relative to the widget center; \"hover\" snaps on entry and resets on leave.",
            "Raise speed for a more pronounced shift, and keep maxOffset small so content never strays far from its layout box.",
            "Use reverse: true to invert the direction when the natural movement feels wrong.",
        ],
        "accessibility": [
            "Parallax is decorative motion; make sure content stays readable without it and keep movement gentle.",
        ],
        "behavior": [
            "The exposed element provides updateSpeed, updateDirection, setPosition, and reset for runtime control.",
            "Transforms are clamped to maxOffset and cleaned up via _cleanup(), which removes all event listeners on destroy.",
        ],
        "basic": '''const scene = ParallaxBox({
  child: Text({ text: "Scroll me" }),
});''',
        "normal": '''const scene = ParallaxBox({
  child: Image({ src: "/artwork.jpg", alt: "Layer 1" }),
  type: "scroll",
  speed: 0.6,
});''',
        "full": '''const scene = ParallaxBox({
  child: Image({ src: "/team/hero.png", alt: "Hero layer" }),
  type: "mouse",
  speed: 0.4,
  direction: "both",
  maxOffset: 40,
  reverse: true,
  duration: 250,
  easing: "ease-out",
  onParallaxMove: (offset) => console.log(offset.x, offset.y),
});''',
    },
    "Maps": {
        "summary": "An interactive map — pan, zoom, markers and polylines — with no map library "
                   "behind it. The Web Mercator projection and the XYZ tile grid are implemented "
                   "inside the widget, so any provider that answers `{z}/{x}/{y}` works and nothing "
                   "needs an API key, a CDN or a build step.",
        "when": "Use it to show a venue, plot delivery stops, draw a route, or let a picker return a coordinate.",
        "related": ["Card", "Button", "ListView", "Image"],
        "tips": [
            "The default tile server is OpenStreetMap and its credit line renders by default; when "
            "you change tileUrl, change attribution in the same breath.",
            "Match maxZoom to the provider. Asking level 20 from a server that stops at 18 shows the "
            "offline notice instead of a map.",
            "`locate()` takes `{ timeout, maximumAge, highAccuracy, setCenter, zoom }`. Desktop "
            "laptops can need more than the 10 s default for a first fix, and a slow fix (code 3) "
            "is not the same failure as a denied permission (code 1) — branch on "
            "`error.code` in the rejected handler instead of reporting one generic error.",
            "Give markers an id: the pin node is then reused across updates instead of rebuilt, which "
            "matters for a list that moves often.",
            "`setMarker({id, ...})` replaces the pin with that id instead of stacking another under it "
            "— that is the call to make on every GPS fix, and `addMarker()` is the one that grows the "
            "list forever. The reused node restates what it shows, so a new `label`, `color` or "
            "`rotation` reaches the screen, the tooltip and the accessibility name.",
            "`rotation` is degrees clockwise from north, the compass convention `onUserUpdate` reports "
            "as `fix.heading`. The pin turns around its own tip, so the point it marks never moves, and "
            "its caption stays upright to read.",
            "`clickable: false` makes a pin transparent to the pointer: the tap reaches `onMapClick` "
            "with the coordinate under it. A vehicle drawn at the centre of the view would otherwise "
            "cover that whole spot, and every attempt to pick a pick-up point would answer with the car.",
            "A polyline needs two usable points; `addPolyline()` returns null for one-point input "
            "rather than drawing a speck that looks like a broken route. Lines are stroked on a canvas "
            "above the tiles and below the pins, so a long route costs no DOM nodes — but it also means "
            "a line is not clickable; put an invisible marker on each stop you want tappable.",
            "`fitBounds(pointList)` frames a route in one call: pass the coordinates and it picks the "
            "zoom and centre. Feed it the geometry an OSRM or GraphHopper reply returns, and keep the "
            "distance and duration from that same reply for the readout.",
            "A track grows by re-passing `polylines` with the fixes collected so far, or by keeping one "
            "line with an id and calling `update()`. `onUserUpdate` is the source of those fixes: it "
            "fires for every watched position, following or not.",
            "`followUser` is a different promise from `showUserLocation`: it recentres the view on every "
            "fix and asks the browser for fresh high-accuracy ones, so it is the option that costs "
            "battery. Turn it off when the user pans away to look at something else.",
            "The widget defaults to 400 tall and full width. Any size you give it is fine — a "
            "ResizeObserver repaints the tiles when the box changes.",
            "Wheel zoom is one level per gesture and follows the cursor, so a long trackpad flick "
            "does not throw the view across the world.",
        ],
        "accessibility": [
            "The map is focusable and keyboard-driven: arrows pan, + and - zoom, and the ± buttons "
            "carry aria-labels.",
            "Each marker is a real button, so it is reachable with Tab and announced with its label.",
            "A map cannot be read by a screen reader, so keep the same places in a list next to it.",
        ],
        "behavior": [
            "Tiles are pooled per zoom level and the previous level is kept until the new one is on "
            "screen, so a zoom step never flashes an empty grid.",
            "onMoveEnd is debounced — it fires once the view settles, not on every pan frame.",
            "Lines are redrawn from their geographic points on every frame, so a polyline follows the "
            "pan and the zoom instead of being pinned to the screen. A line whose bounding box misses "
            "the viewport is skipped before any coordinate is projected.",
            "Whether a press was a drag is judged by how far the pointer ended up from the point it went down on, not by the length of the path it walked: a trembling finger keeps its click and never nudges the view.",
            "A press on a pin answers onMarkerClick only; the map never reports the same press twice.",
            "A press on the widget's own chrome — the ± buttons or the credit link — is not a click on "
            "the map underneath, so onMapClick reports only the bare map surface.",
            "Props bound with useState patch this widget alone — the map subscribes to the key and "
            "redraws without re-rendering the app.",
            "Nothing is fetched until the widget enters the DOM; unmount cancels the frame, the "
            "observer and the geolocation watch.",
            "When every visible tile fails, a notice appears over the map instead of a blank panel.",
        ],
        "basic": '''const place = Maps({
  center: [40.4168, -3.7038],
  zoom: 12,
});''',
        "normal": '''const stops = Maps({
  center: [40.4168, -3.7038],
  zoom: 13,
  height: 420,
  markerColor: colors.primary,
  polylineColor: colors.primary,
  markers: [
    { position: [40.4168, -3.7038], label: "Sol" },
    { position: [40.4308, -3.693], label: "Chueca", color: "#0ea5e9" },
  ],
  polylines: [
    [[40.4168, -3.7038], [40.424, -3.698], [40.4308, -3.693]],
  ],
  onMarkerClick: (marker) => pick(marker),
});''',
        "full": '''const picker = Maps({
  center: [40.4168, -3.7038],
  zoom: 14,
  minZoom: 5,
  maxZoom: 18,
  height: 480,
  borderRadius: 12,
  tileUrl: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution: "© OpenStreetMap contributors",
  showAttribution: true,
  showZoomControl: true,
  interactive: true,
  scrollZoom: true,
  doubleClickZoom: true,
  showUserLocation: true,
  followUser: false,
  markers: stops.map((stop) => ({ id: stop.id, position: stop.at, label: stop.name })),
  polylines: [
    { id: "route", points: route.geometry, color: colors.primary, width: 5 },
    { id: "track", points: breadcrumbs, dashed: true, opacity: 0.7 },
  ],
  onMapClick: (point) => setPicked(point),
  onMarkerClick: (marker) => setPicked(marker.position),
  onMoveEnd: (view) => saveView(view),
  onUserUpdate: (fix) => breadcrumbs.push([fix.lat, fix.lng]),
});

picker.fitBounds(route.geometry);
picker.addMarker({ position: [40.42, -3.7], label: "Dropped" });
picker.setMarker({ id: "taxi", position: [40.42, -3.7], rotation: 128, clickable: false });
picker.addPolyline({ id: "leg", points: [picked, stop.at] });
picker.locate();
picker.setFollowUser(true);''',
    },
}
