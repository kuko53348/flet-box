// tests/headless.test.mjs
// Mounts real widgets in Node on the minimal DOM (tests/node-dom.mjs) and
// proves the parts that need no layout: construction, props and a press.
import { installNodeDom } from "./node-dom.mjs";
installNodeDom();
const { Text } = await import("../src/widgets/Text.js");
const { Button } = await import("../src/widgets/Button.js");
const { Checkbox } = await import("../src/widgets/Checkbox.js");
const { Column } = await import("../src/widgets/Column.js");

const check = (condition, message) => {
  if (!condition) throw new Error(message);
};

// Construction and props.
const mounted = Text({ text: "hola", size: 18 });
check(mounted && mounted.textContent.includes("hola"), "Text did not mount");
const column = Column({ children: [mounted] });
check(column.children.length === 1, "Column kept no child");

// A press: the engine binds `onclick`, so the event must reach it.
let pressed = 0;
const button = Button({ text: "Go", onPress: () => { pressed += 1; } });
button.dispatchEvent(new Event("click"));
check(pressed === 1, `the press did not reach onPress (${pressed})`);

// A controlled control: the same press path, with its own state.
let toggled = null;
const box = Checkbox({ label: "Acepto", onPress: (value) => { toggled = value; } });
box.dispatchEvent(new Event("click"));
check(toggled === true, `the checkbox did not report its state (${toggled})`);

// Construction smoke: the widgets that need no layout must build here too.
const W = await import("../src/widgets/index.js");
const cases = {
  Container: () => W.Container({ child: W.Text({ text: "c" }) }),
  Row: () => W.Row({ children: [W.Text({ text: "a" })] }),
  Column: () => W.Column({ children: [W.Text({ text: "b" })] }),
  Stack: () => W.Stack({ children: [W.Text({ text: "s" })] }),
  Icon: () => W.Icon({ name: "home" }),
  Avatar: () => W.Avatar({ name: "Ada" }),
  Badge: () => W.Badge({ value: 1, child: W.Text({ text: "x" }) }),
  Divider: () => W.Divider({}),
  Card: () => W.Card({ child: W.Text({ text: "card" }) }),
  Chip: () => W.Chip({ label: "chip" }),
  ProgressBar: () => W.ProgressBar({ value: 40 }),
  Switch: () => W.Switch({ value: true }),
  Radio: () => W.Radio({}),
  CircularBar: () => W.CircularBar({ value: 40 }),
};
const problems = [];
for (const [name, make] of Object.entries(cases)) {
  try {
    const built = make();
    if (!built || built.nodeType !== 1) problems.push(`${name}: no element`);
  } catch (error) {
    problems.push(`${name}: ${error.message}`);
  }
}
check(problems.length === 0, "did not build in Node:\n  " + problems.join("\n  "));

// Moved from the browser (props-full): the whole documented prop set of one
// widget must construct here too, not only in Chrome.
const fullText = Text({
  text: "text",
  size: 14,
  color: "#222",
  weight: "600",
  align: "left",
  italic: true,
  decoration: "underline",
  lineHeight: 1.4,
  letterSpacing: 0.4,
  textStroke: "2px #fff",
  paintOrder: "stroke fill",
});
check(fullText && fullText.textContent.includes("text"), "the full Text prop set did not build");
const fullButton = Button({
  text: "btn",
  onPress: () => {},
  variant: "filled",
  bgColor: "#3366ff",
  color: "#fff",
  size: "medium",
  fullWidth: false,
  borderRadius: 10,
  elevation: 2,
  icon: "home",
  iconPosition: "left",
  padding: 8,
});
check(fullButton && fullButton.textContent.includes("btn"), "the full Button prop set did not build");

// The field is the next browser-only shape: it touches fonts, validation and
// the native input, all of which the minimal DOM has to provide.
const { Input } = await import("../src/widgets/Input.js");
let validated = null;
const field = Input({
  value: "abc",
  placeholder: "type",
  type: "text",
  label: "label",
  error: false,
  disabled: false,
  readonly: false,
  required: true,
  size: "medium",
  variant: "outlined",
  fullWidth: true,
  borderRadius: 8,
  validation: "letters",
  maxLength: 20,
  iconLeft: "search",
  iconColor: "#888",
  iconSize: 18,
  onIconPress: () => {},
  clearable: true,
  showValidationMessage: true,
  showValidationIcon: true,
  onValidated: (valid) => { validated = valid; },
  onChange: () => {},
  onInput: () => {},
  onFocus: () => {},
  onBlur: () => {},
});
check(field && typeof field.getValue === "function", "Input did not build");
check(field.getValue() === "abc", `Input lost its value (${field.getValue()})`);
check(field.isValid() === true, "a letters-only value was not valid");

// Next browser-only shape: a slider reads its track geometry and binds keys.
const { Slider } = await import("../src/widgets/Slider.js");
const slider = Slider({
  value: 3,
  min: 0,
  max: 10,
  step: 1,
  disabled: false,
  width: 200,
  thumbSize: 16,
  color: "#3366ff",
  trackColor: "#e0e0e0",
  orientation: "horizontal",
  inverted: false,
  showValue: true,
  valuePrefix: "",
  valueSuffix: "",
  showMarks: true,
  marks: [0, 5, 10],
  striped: false,
  onPress: () => {},
  onChanged: () => {},
  onChangeEnd: () => {},
});
check(slider && slider.nodeType === 1, "Slider did not build");

// A dropdown owns a menu panel that opens on press.
const { Dropdown } = await import("../src/widgets/Dropdown.js");
const picker = Dropdown({
  options: [
    { label: "one", value: "1" },
    { label: "two", value: "2" },
  ],
  value: "1",
  placeholder: "pick",
  disabled: false,
  label: "l",
  error: false,
  variant: "outlined",
  size: "medium",
  borderRadius: 8,
  color: "#222",
  bgColor: "#fff",
  textColor: "#222",
  optionHoverColor: "#f0f0f0",
  clearable: true,
  width: 180,
  onChange: () => {},
});
check(picker && picker.nodeType === 1, "Dropdown did not build");

// A table builds its head and body by hand, which is the harshest DOM test.
const { DataTable } = await import("../src/widgets/DataTable.js");
const table = DataTable({
  columns: ["a", "b"],
  rows: [
    ["1", "2"],
    ["3", "4"],
  ],
  striped: true,
  hoverable: true,
  bordered: true,
  onRowClick: () => {},
  headerBgColor: "#f2f2f2",
  headerTextColor: "#222",
  headerFontWeight: "700",
  headerFontSize: 13,
  rowBgColor: "#fff",
  rowTextColor: "#444",
  rowFontSize: 13,
  stripedRowBgColor: "#fafafa",
  hoverRowBgColor: "#f0f6ff",
  borderColor: "#e0e0e0",
  borderWidth: 1,
  cellPadding: 8,
  headerCellPadding: 10,
});
check(table && table.nodeType === 1, "DataTable did not build");
check(table.textContent.includes("3"), `the rows are missing (${table.textContent})`);

// An overlay is a controller, and it mounts outside its caller's tree.
const { Modal } = await import("../src/widgets/Modal.js");
const modal = Modal({
  title: "modal",
  content: Text({ text: "body" }),
  actions: [Button({ text: "ok" })],
  closeOnOverlayClick: true,
  closeOnEsc: true,
  width: 320,
  borderRadius: 12,
  showCloseButton: true,
  onOpen: () => {},
  onClose: () => {},
});
check(modal && typeof modal.open === "function", "Modal did not build");
modal.open();
check(modal.isOpen === true, "the modal did not open");
check(modal.getElement() && modal.getElement().nodeType === 1, "no overlay element");
modal.destroy();

// A carousel slides its own track and owns a timer when it autoplays.
const { Carousel } = await import("../src/widgets/Carousel.js");
const carousel = Carousel({
  items: [Text({ text: "s1" }), Text({ text: "s2" })],
  autoPlay: false,
  interval: 3000,
  showArrows: true,
  showDots: true,
  infinite: true,
  height: 120,
  width: 300,
  borderRadius: 12,
  dotColor: "#ccc",
  dotActiveColor: "#3366ff",
  dotSize: 6,
  dotActiveSize: 10,
  buttonBgColor: "#fff",
  buttonIconColor: "#333",
  buttonSize: 32,
  buttonIconSize: 18,
  buttonTop: 50,
  onIndexChange: () => {},
});
check(carousel && carousel.nodeType === 1, "Carousel did not build");
carousel.next();
check(carousel.getCurrentIndex() === 1, `next() did not move (${carousel.getCurrentIndex()})`);

// A sheet is a controller too, with a drag handle and its own overlay.
const { BottomSheet } = await import("../src/widgets/BottomSheet.js");
const sheet = BottomSheet({
  title: "sheet",
  content: Text({ text: "body" }),
  actions: [Button({ text: "ok" })],
  height: 200,
  showDragHandle: true,
  closeOnOverlayClick: true,
  showCloseButton: true,
  onOpen: () => {},
  onClose: () => {},
});
check(sheet && typeof sheet.open === "function", "BottomSheet did not build");
sheet.open();
check(typeof sheet.getElement === "function" && sheet.getElement(), "no overlay element");
sheet.destroy();

// A preset dialog: the unified overlay controller from batch 112.
const { AlertDialog } = await import("../src/widgets/AlertDialog.js");
const dialog = AlertDialog({
  title: "dialog",
  message: "are you sure?",
  confirmText: "yes",
  cancelText: "no",
  onConfirm: () => {},
  onCancel: () => {},
  onClose: () => {},
  variant: "danger",
  showCancel: true,
  width: 300,
  borderRadius: 12,
});
check(dialog && dialog.el && dialog.el.nodeType === 1, "AlertDialog exposes no element");
check(typeof dialog.setLoading === "function", "AlertDialog lost the controller methods");
dialog.open();
dialog.close();
dialog.destroy();

// A snack is a controller with an element and a replayable show().
const { SnackBar } = await import("../src/widgets/SnackBar.js");
const snack = SnackBar({
  message: "saved",
  duration: 0,
  bgColor: "#333",
  color: "#fff",
  action: { label: "undo", onPress: () => {} },
  onClose: () => {},
});
check(snack && typeof snack.show === "function", "SnackBar did not build");
snack.show();
check(snack.getElement() && snack.getElement().nodeType === 1, "no snack element");
snack.close();

// Tabs is a navigation widget: it measures its indicator, so it is the next
// shape after the plain widgets.
const { Tabs } = await import("../src/navigations/Tabs.js");
const tabs = Tabs({
  tabs: [
    { label: "one", icon: "home", badge: 3 },
    { label: "two" },
  ],
  children: [Text({ text: "p1" }), Text({ text: "p2" })],
  activeIndex: 0,
  onChange: () => {},
  variant: "underline",
  size: "medium",
  color: "#3366ff",
  textColor: "#444",
  activeTextColor: "#fff",
  bgColor: "#f2f2f2",
  buttonColor: "#3366ff",
  fullWidth: true,
  showDivider: true,
  dividerColor: "#e0e0e0",
  showIcon: true,
  iconPosition: "left",
  iconSize: 18,
  badges: [1, null],
  alignment: "left",
});
check(tabs && tabs.nodeType === 1, "Tabs did not build");

// A tree builds its rows recursively and keeps a roving Tab stop.
const { TreeView } = await import("../src/widgets/TreeView.js");
const tree = TreeView({
  nodes: [
    {
      id: "root",
      label: "root",
      icon: "folder",
      iconColor: "#f5a623",
      badge: 2,
      children: [
        { id: "leaf", label: "leaf", icon: "description" },
        { id: "leaf2", label: "leaf 2" },
      ],
    },
    { id: "solo", label: "solo" },
  ],
  onSelect: () => {},
  onToggle: () => {},
  expandedNodes: ["root"],
  indent: 16,
  showIcons: true,
  folderIcon: "folder",
  folderOpenIcon: "folder_open",
  fileIcon: "description",
  expandIcon: "chevron_right",
  collapseIcon: "expand_more",
  defaultExpanded: true,
  selectable: true,
  selectedNodeId: "leaf",
  bgColor: "#fff",
  hoverBgColor: "#f5f5f5",
  selectedBgColor: "#e8f0fe",
  textColor: "#333",
  selectedTextColor: "#1a73e8",
  iconColor: "#777",
  folderIconColor: "#f5a623",
  borderColor: "#eee",
  nodePadding: 6,
  nodeGap: 6,
  childrenGap: 2,
  borderRadius: 6,
  fontSize: 14,
  iconSize: 18,
  transitionDuration: "0s",
});
check(tree && tree.getAttribute("role") === "tree", "TreeView did not build as a tree");
check(tree.querySelectorAll("[role='treeitem']").length >= 3, "TreeView rendered no items");

// A code viewer tokenizes its text and builds a header plus a scroll wrapper.
const { CodeViewer } = await import("../src/widgets/CodeViewer.js");
const viewer = CodeViewer({
  code: "let a = 1;",
  title: "code",
  maxHeight: 160,
  fontSize: 13,
  backgroundColor: "#111",
  padding: 10,
  borderRadius: 8,
  showHeader: true,
  showLineNumbers: true,
  startingLineNumber: 1,
  lineNumberWidth: 32,
  lineNumberColor: "#777",
});
check(viewer && viewer.nodeType === 1, "CodeViewer did not build");
viewer.update({ fontSize: 15, padding: 12, maxHeight: 120 });

// A kanban board builds columns and renders their items through a callback.
const { KanbanBoard } = await import("../src/widgets/KanbanBoard.js");
const board = KanbanBoard({
  columns: [
    { id: "a", title: "A", items: [{ title: "x" }] },
    { id: "b", title: "B", items: [] },
  ],
  renderItem: (item) => Text({ text: String(item.title) }),
  onMove: () => {},
  label: "Board",
  columnWidth: 220,
  gap: 10,
});
check(board && board.nodeType === 1, "KanbanBoard did not build");

// The keyboard is a press too: Enter on a native button clicks it.
let keyed = 0;
const keyButton = Button({ text: "Key", onPress: () => { keyed += 1; } });
document.body.appendChild(keyButton);
keyButton.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
check(keyed === 1, `Enter did not press (${keyed})`);

// A rail is the vertical sibling of the bottom bar.
const { NavigationRail } = await import("../src/widgets/NavigationRail.js");
const rail = NavigationRail({
  items: [
    { icon: "home", label: "Home", badge: 2 },
    { icon: "settings", label: "Settings", disabled: true },
  ],
  selectedIndex: 1,
  onSelect: () => {},
  extended: true,
  label: "Main sections",
  width: 240,
  header: null,
  footer: null,
  color: "#555",
  activeColor: "#3366ff",
  activeBgColor: "#e0e7ff",
});
check(rail && rail.nodeType === 1, "NavigationRail did not build");

// A stepper moves between steps and can finish.
const { Stepper } = await import("../src/widgets/Stepper.js");
const stepper = Stepper({
  steps: [
    { label: "one", description: "d1" },
    { label: "two", description: "d2" },
  ],
  activeStep: 0,
  onStepChange: () => {},
  orientation: "horizontal",
  variant: "circular",
  showLabels: true,
  showNavigation: true,
  nextLabel: "next",
  backLabel: "back",
  finishLabel: "done",
  onFinish: () => {},
  bgColor: "#fff",
  borderRadius: 10,
  border: false,
  borderColor: "#eee",
  borderWidth: 1,
  shadow: false,
  padding: 10,
  margin: 0,
  width: 320,
});
check(stepper && stepper.nodeType === 1, "Stepper did not build");

// The floating action is a pressable like any other.
const { FloatingActionButton } = await import("../src/widgets/FloatingActionButton.js");
let fabPressed = 0;
const fab = FloatingActionButton({
  icon: "add",
  label: "create",
  onPress: () => { fabPressed += 1; },
  backgroundColor: "#3366ff",
  foregroundColor: "#fff",
  elevation: 6,
  borderRadius: 48,
  padding: 12,
  mini: false,
  extended: false,
  disabled: false,
  margin: 16,
});
check(fab && fab.nodeType === 1, "FloatingActionButton did not build");
document.body.appendChild(fab);
fab.dispatchEvent(new Event("click"));
check(fabPressed === 1, `the FAB press did not run (${fabPressed})`);

// The install button renders from the PWA state, which is absent in Node.
const { InstallButton } = await import("../src/widgets/InstallButton.js");
const install = InstallButton({
  text: "install",
  variant: "filled",
  size: "medium",
  borderRadius: 8,
  padding: 8,
  bottom: 16,
  onInstalled: () => {},
});
check(install && install.nodeType === 1, "InstallButton did not build");

// Media elements take their options as properties, not CSS.
const { Video } = await import("../src/widgets/Video.js");
const player = Video({ src: "clip.mp4", width: 240, height: 140, autoplay: false, controls: true, loop: false, muted: true, poster: "" });
check(player && player.tagName === "VIDEO", "Video did not build a video element");
check(player.controls === true && player.muted === true, "Video lost its media properties");

// The same for audio, with its callbacks and volume.
const { Audio } = await import("../src/widgets/Audio.js");
const sound = Audio({
  src: "song.mp3",
  autoplay: false,
  controls: true,
  loop: false,
  muted: true,
  volume: 0.5,
  onPlay: () => {},
  onPause: () => {},
  onEnd: () => {},
  onLoad: () => {},
});
check(sound && sound.tagName === "AUDIO", "Audio did not build an audio element");

// A QR code paints on a canvas: no pixels are checked here, only that it builds.
const { QRCode } = await import("../src/widgets/QRCode.js");
const qr = QRCode({ value: "https://flet-box.dev", size: 120, bgColor: "#fff", fgColor: "#000", errorCorrection: "M", margin: 4 });
check(qr && qr.nodeType === 1, "QRCode did not build");

// A chart draws on its canvas and reads its box; zero geometry is fine.
const { Chart } = await import("../src/widgets/Chart.js");
const chart = Chart({
  type: "bar",
  data: [1, 2, 3],
  labels: ["a", "b", "c"],
  width: 280,
  height: 140,
  bgColor: "#fff",
  padding: 8,
  barColor: "#3366ff",
  lineColor: "#3366ff",
  areaColor: "#cfe0ff",
  smooth: true,
  axisColor: "#ccc",
  textColor: "#333",
  showGrid: true,
  showLabels: true,
  showValues: true,
  borderRadius: 4,
});
check(chart && chart.nodeType === 1, "Chart did not build");

// Reactive state: the app root paints, a state change repaints it.
const { runApp } = await import("../src/core/runApp.js");
const { useState } = await import("../src/tools/useState.js");
const appRoot = document.createElement("div");
appRoot.id = "headless-root";
document.body.appendChild(appRoot);
let setLabel = null;
const App = () => {
  const [label, set] = useState("headless-state", "before");
  setLabel = set;
  return Text({ text: String(label) });
};
const app = runApp(App, "headless-root");
await new Promise((resolve) => setTimeout(resolve, 30));
check(appRoot.textContent.includes("before"), `first paint: ${appRoot.textContent}`);
setLabel("after");
await new Promise((resolve) => setTimeout(resolve, 30));
check(appRoot.textContent.includes("after"), `no repaint: ${appRoot.textContent}`);
if (app && typeof app.destroy === "function") app.destroy();

// The whole loop: a press changes state and the screen repaints.
const pressRoot = document.createElement("div");
pressRoot.id = "headless-press";
document.body.appendChild(pressRoot);
const PressApp = () => {
  const [count, setCount] = useState("headless-press", 0);
  return Button({
    text: `count ${String(count)}`,
    onPress: () => setCount((previous) => Number(previous) + 1),
  });
};
const pressApp = runApp(PressApp, "headless-press");
await new Promise((resolve) => setTimeout(resolve, 30));
const pressButton = pressRoot.querySelector("button");
check(pressButton && pressButton.textContent.includes("count 0"), `initial: ${pressRoot.textContent}`);
pressButton.dispatchEvent(new Event("click"));
await new Promise((resolve) => setTimeout(resolve, 30));
check(pressRoot.textContent.includes("count 1"), `no repaint after press: ${pressRoot.textContent}`);
if (pressApp && typeof pressApp.destroy === "function") pressApp.destroy();

// A list repaints when its state changes.
const listRoot = document.createElement("div");
listRoot.id = "headless-list";
document.body.appendChild(listRoot);
const ListApp = () => {
  const [items, setItems] = useState("headless-list", ["a"]);
  const add = Button({
    text: "add",
    onPress: () => setItems((previous) => [...previous, "b"]),
  });
  const rows = items().map((item) => Text({ text: String(item) }));
  return Column({ children: [add, ...rows] });
};
const listApp = runApp(ListApp, "headless-list");
await new Promise((resolve) => setTimeout(resolve, 30));
check(listRoot.textContent.includes("a"), `initial list: ${listRoot.textContent}`);
listRoot.querySelector("button").dispatchEvent(new Event("click"));
await new Promise((resolve) => setTimeout(resolve, 30));
check(listRoot.textContent.includes("b"), `list did not repaint: ${listRoot.textContent}`);
if (listApp && typeof listApp.destroy === "function") listApp.destroy();

// A state bound to one widget prop patches that widget, without a rebuild.
const bindRoot = document.createElement("div");
bindRoot.id = "headless-bind";
document.body.appendChild(bindRoot);
let renders = 0;
const BindApp = () => {
  renders += 1;
  const bound = Text({ text: "start" });
  const [, setLabel] = useState("headless-bind", "one", bound, "text");
  return Column({ children: [bound, Button({ text: "next", onPress: () => setLabel("two") })] });
};
const bindApp = runApp(BindApp, "headless-bind");
await new Promise((resolve) => setTimeout(resolve, 30));
check(bindRoot.textContent.includes("one"), `initial: ${bindRoot.textContent}`);
const rendersBefore = renders;
bindRoot.querySelector("button").dispatchEvent(new Event("click"));
await new Promise((resolve) => setTimeout(resolve, 30));
check(bindRoot.textContent.includes("two"), `not patched: ${bindRoot.textContent}`);
check(renders === rendersBefore, `a full rebuild happened (${renders - rendersBefore})`);
if (bindApp && typeof bindApp.destroy === "function") bindApp.destroy();

// Moved from the browser: a selected chip says so, a disabled one is inert.
const { Chip } = await import("../src/widgets/Chip.js");
const chipPresses = [];
const chosen = Chip({ label: "Filtro", onPress: () => chipPresses.push(1), selected: true });
check(chosen.getAttribute("aria-pressed") === "true", `pressed ${chosen.getAttribute("aria-pressed")}`);
const off = Chip({ label: "No", onPress: () => chipPresses.push(2), disabled: true });
check(off.getAttribute("aria-disabled") === "true", "no aria-disabled");
off.dispatchEvent(new Event("click"));
check(chipPresses.length === 0, "a disabled chip still pressed");
chosen.dispatchEvent(new Event("click"));
check(chipPresses[0] === 1, "the enabled chip did not press");

// Moved from the browser: a disabled rating is announced and inert.
const { Rating } = await import("../src/widgets/Rating.js");
const ratingSeen = [];
const rating = Rating({ value: 2, disabled: true, onChange: (value) => ratingSeen.push(value) });
const ratingGroup = rating.querySelector("[role='radiogroup']");
check(ratingGroup && ratingGroup.getAttribute("aria-disabled") === "true", "no aria-disabled");
check(rating.querySelectorAll("[tabindex='0']").length === 0, "still a Tab stop");
rating.querySelectorAll("[role='radio']")[3].dispatchEvent(new Event("click"));
check(ratingSeen.length === 0, "a disabled star still changed the score");

// Moved from the browser: the checkbox group reports the whole list.
const { CheckboxGroup } = await import("../src/widgets/CheckboxGroup.js");
const groupSeen = [];
const group = CheckboxGroup({
  items: ["A", "B", "C"],
  value: ["B"],
  onChange: (values) => groupSeen.push(values),
});
const boxes = group.querySelectorAll("[role='checkbox']");
check(boxes.length === 3, `boxes ${boxes.length}`);
boxes[0].dispatchEvent(new Event("click"));
check(groupSeen[0] && groupSeen[0].join() === "A,B", `first ${groupSeen[0]}`);
group.setValue(["C"]);
check(group.getValue().join() === "C" && groupSeen.length === 1, "setValue is not silent");

// Moved from the browser: hash mode reads and writes the hash, not the path.
const { initRouter, goTo, getCurrentPath, clearRouter } = await import("../src/navigations/Router.js");
const pathBefore = window.location.pathname;
window.history.replaceState(null, "", "#/users");
initRouter(
  { "/": () => Text({ text: "h" }), "/users": () => Text({ text: "u" }), "/about": () => Text({ text: "a" }) },
  null,
  { hash: true },
);
check(getCurrentPath() === "/users", `initial ${getCurrentPath()}`);
goTo("/about");
check(window.location.hash === "#/about", `hash ${window.location.hash}`);
check(window.location.pathname === pathBefore, `the path moved to ${window.location.pathname}`);
clearRouter();
window.history.replaceState(null, "", pathBefore);

// Moved from the browser: Enter adds the typed tag.
const { TagInput } = await import("../src/widgets/TagInput.js");
const tagsSeen = [];
const tagField = TagInput({ tags: ["uno"], onChange: (tags) => tagsSeen.push(tags) });
const tagInput = tagField.querySelector("input");
check(tagInput, "no input in the tag field");
tagInput.value = "dos";
tagInput.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
check(tagsSeen[0] && tagsSeen[0].join() === "uno,dos", `tags ${tagsSeen[0]}`);

// Moved from the browser: href makes a real link.
const linkButton = Button({ text: "Docs", href: "https://example.com" });
check(linkButton.tagName === "A", `tag ${linkButton.tagName}`);
check(linkButton.getAttribute("href") === "https://example.com", "no href");
const blankButton = Button({ text: "Fuera", href: "https://example.com", target: "_blank" });
check(blankButton.getAttribute("target") === "_blank", "no target");
check(/noopener/.test(blankButton.getAttribute("rel") || ""), "no rel");
const offLink = Button({ text: "No", href: "/x", disabled: true });
check(!offLink.hasAttribute("href") && offLink.getAttribute("aria-disabled") === "true", "a disabled link still navigates");

// Moved from the browser: the wheel snaps and its arrows move it.
const { WheelPicker } = await import("../src/widgets/WheelPicker.js");
const wheelSeen = [];
const wheel = WheelPicker({
  items: ["Uno", "Dos", "Tres"],
  value: "Dos",
  onChange: (value) => wheelSeen.push(value),
});
const wheelRows = wheel.querySelectorAll("[role='option']");
check(wheelRows.length === 3, `rows ${wheelRows.length}`);
check(wheel.getValue() === "Dos", `initial ${wheel.getValue()}`);
wheel.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
check(wheel.getValue() === "Tres", `after arrow ${wheel.getValue()}`);
const seenAfterArrow = wheelSeen.length;
wheel.setValue("Uno");
check(wheel.getValue() === "Uno" && wheelSeen.length === seenAfterArrow, "setValue is not silent");

// Text reads its aliases as one prop (moved from the browser).
check(Text({ value: "aliased" }).textContent.includes("aliased"), "the value alias");
check(Text({ children: "child-text" }).textContent.includes("child-text"), "the children alias");
const aligned = Text({ text: "x", align: "center" });
check(aligned.style.textAlign === "center", `text-align ${aligned.style.textAlign}`);
check(aligned.style.display === "block", `display ${aligned.style.display}`);

// Moved from the browser: the bar's states apply live.
const { ProgressBar } = await import("../src/widgets/ProgressBar.js");
const bar = ProgressBar({ value: 40, max: 100 });
const barTrack = bar.querySelector("div");
const barFill = barTrack.firstElementChild;
bar.update({ indeterminate: true });
check(bar.getAttribute("aria-busy") === "true", "no aria-busy");
check(!bar.hasAttribute("aria-valuenow"), "indeterminate still announces a number");
check(barFill.style.width === "50%", `width ${barFill.style.width}`);
bar.update({ indeterminate: false });
check(bar.getAttribute("aria-valuenow") === "40", `back ${bar.getAttribute("aria-valuenow")}`);
check(barFill.style.width === "40%", `width back ${barFill.style.width}`);

// Moved from the browser: a switch announces and flips its state.
const { Switch } = await import("../src/widgets/Switch.js");
const flips = [];
const toggle = Switch({ value: true, label: "Email", onPress: (value) => flips.push(value) });
check(toggle.getAttribute("aria-checked") === "true", `checked ${toggle.getAttribute("aria-checked")}`);
toggle.dispatchEvent(new Event("click"));
check(flips[0] === false, `flip ${flips[0]}`);

// Moved from the browser: a radio is one choice of its group.
const { Radio } = await import("../src/widgets/Radio.js");
const picks = [];
const radioA = Radio({ label: "A", name: "guard-group", onPress: (selected) => picks.push(selected) });
document.body.appendChild(radioA);
radioA.dispatchEvent(new Event("click"));
check(picks[0] === true, `pick ${picks[0]}`);
check(radioA.getAttribute("aria-checked") === "true", "the pressed radio is not checked");

// Moved from the browser: a typed digit is part of the code.
const { OTP } = await import("../src/widgets/OTP.js");
const otp = OTP({ length: 4 });
const otpBoxes = otp.querySelectorAll("input");
check(otpBoxes.length === 4, `boxes ${otpBoxes.length}`);
otpBoxes[0].value = "1";
otpBoxes[0].dispatchEvent(new Event("input", { bubbles: true }));
check(otp.getValue().startsWith("1"), `value ${otp.getValue()}`);
otp.setValue("1234");
check(otp.getValue() === "1234", `setValue ${otp.getValue()}`);

// Moved from the browser: the slider answers its arrow keys.
const keyboardSlider = Slider({ value: 3, min: 0, max: 10, step: 1 });
keyboardSlider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
check(keyboardSlider.getValue() === 4, `ArrowRight gave ${keyboardSlider.getValue()}`);
keyboardSlider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
check(keyboardSlider.getValue() === 3, `ArrowLeft gave ${keyboardSlider.getValue()}`);

// Moved from the browser: the date field opens its calendar and picks a day.
const { DatePicker } = await import("../src/widgets/DatePicker.js");
const dateSeen = [];
const datePicker = DatePicker({ value: "2026-12-20", onChange: (iso) => dateSeen.push(iso) });
const dateInput = datePicker.querySelector("input");
check(dateInput && dateInput.value === "20/12/2026", `field ${dateInput && dateInput.value}`);
datePicker.open();
const day = datePicker.querySelector("[data-date='2026-12-15']");
check(day, "no day cell");
day.dispatchEvent(new Event("click"));
check(dateSeen[0] === "2026-12-15", `picked ${dateSeen[0]}`);
datePicker.setValue("2027-01-01");
check(datePicker.getValue() === "2027-01-01" && dateSeen.length === 1, "setValue is not silent");

// Moved from the browser: the time field and its wheels agree.
const { TimePicker } = await import("../src/widgets/TimePicker.js");
const timeSeen = [];
const timePicker = TimePicker({ value: "09:30", minuteStep: 15, onChange: (value) => timeSeen.push(value) });
const timeInput = timePicker.querySelector("input");
check(timeInput && timeInput.value === "09:30", `field ${timeInput && timeInput.value}`);
timePicker.open();
const timeWheels = timePicker.querySelectorAll("[role='listbox']");
check(timeWheels.length === 2, `wheels ${timeWheels.length}`);
timeWheels[0].querySelectorAll("[role='option']")[10].dispatchEvent(new Event("click"));
check(timeSeen[0] === "10:30", `after hour ${timeSeen[0]}`);
timePicker.setValue("07:15");
check(timePicker.getValue() === "07:15" && timeSeen.length === 1, "setValue is not silent");

// Moved from the browser: filtering, arrows and Enter.
const { Autocomplete } = await import("../src/widgets/Autocomplete.js");
const picked = [];
const auto = Autocomplete({
  suggestions: ["Manzana", "Mandarina", "Melón", "Pera"],
  onSelect: (value) => picked.push(value),
});
const autoField = auto.querySelector("input");
autoField.value = "Man";
autoField.dispatchEvent(new Event("input", { bubbles: true }));
const autoOptions = auto.querySelectorAll("[role='option']");
check(autoOptions.length === 2, `filtered ${autoOptions.length}`);
auto.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
auto.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
check(picked[0] === "Mandarina", `picked ${picked[0]}`);
auto.setValue("Pera");
check(auto.getValue() === "Pera" && picked.length === 1, "setValue is not silent");

// Moved from the browser: the group reports one value and moves with arrows.
const { RadioGroup } = await import("../src/widgets/RadioGroup.js");
const rgSeen = [];
const rg = RadioGroup({ items: ["A", "B", "C"], value: "B", onChange: (value) => rgSeen.push(value) });
const rgBoxes = rg.querySelectorAll("[role='radio']");
check(rgBoxes.length === 3, `boxes ${rgBoxes.length}`);
rg.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
check(rgSeen[0] === "C", `after arrow ${rgSeen[0]}`);
rg.setValue("A");
check(rg.getValue() === "A" && rgSeen.length === 1, "setValue is not silent");

// Moved from the browser: the colour field keeps and reports its value.
const { ColorPicker } = await import("../src/widgets/ColorPicker.js");
const colorSeen = [];
const colorField = ColorPicker({ value: "#3366ff", onChange: (value) => colorSeen.push(value) });
check(colorField.getValue() === "#3366ff", `value ${colorField.getValue()}`);
colorField.setValue("#ff0000");
check(colorField.getValue() === "#ff0000" && colorSeen.length === 0, "setValue is not silent");

// Moved from the browser: indeterminate reads as mixed.
const mixed = Checkbox({ label: "Parcial", indeterminate: true });
check(mixed.getAttribute("aria-checked") === "mixed", `checked ${mixed.getAttribute("aria-checked")}`);
mixed.setIndeterminate(false);
check(mixed.getAttribute("aria-checked") === "false", `after ${mixed.getAttribute("aria-checked")}`);

// Moved from the browser: a long pull refreshes, a short one springs back.
const { PullToRefresh } = await import("../src/widgets/PullToRefresh.js");
let loads = 0;
const pull = PullToRefresh({ onRefresh: () => { loads += 1; }, child: Text({ text: "lista" }) });
const pullScroller = pull.querySelector("[data-scroller]");
check(pullScroller, "no scroller");
const firePull = (type, y) => {
  const event = new Event(type, { bubbles: true });
  Object.defineProperty(event, "touches", { value: type === "touchend" ? [] : [{ clientX: 0, clientY: y }] });
  pullScroller.dispatchEvent(event);
};
firePull("touchstart", 0);
firePull("touchmove", 40);
firePull("touchend", 40);
check(loads === 0, `a short pull refreshed (${loads})`);
firePull("touchstart", 0);
firePull("touchmove", 120);
firePull("touchend", 120);
check(loads === 1, `a long pull did not refresh (${loads})`);

// Moved from the browser: the header toggles and reports it.
const { Accordion } = await import("../src/widgets/Accordion.js");
const toggles = [];
const accordion = Accordion({
  title: "Uno",
  children: [Text({ text: "contenido" })],
  onPress: (expanded) => toggles.push(expanded),
});
const accordionHeader = accordion.querySelector("[role='button']");
check(accordionHeader, "no header");
accordionHeader.dispatchEvent(new Event("click"));
check(toggles[0] === true, `toggle ${toggles[0]}`);
accordionHeader.dispatchEvent(new Event("click"));
check(toggles[1] === false, `second toggle ${toggles[1]}`);

// Moved from the browser: arrows move the active tab.
const tabSeen = [];
const tabBar = Tabs({
  tabs: ["a", "b"],
  children: [Text({ text: "A" }), Text({ text: "B" })],
  onChange: (index) => tabSeen.push(index),
});
const firstTab = tabBar.querySelector("[role='tab']") || tabBar.firstElementChild;
firstTab.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
check(tabSeen[0] === 1, `after arrow ${tabSeen[0]}`);
check(tabBar.activeIndex === 1, `activeIndex ${tabBar.activeIndex}`);
tabBar.activeIndex = 0;
check(tabBar.activeIndex === 0, "the setter did not move back");

// Moved from the browser: the drawer swaps its content in place.
const { Drawer } = await import("../src/navigations/Drawer.js");
const drawer = Drawer({
  header: Text({ text: "menu" }),
  body: [Text({ text: "uno" })],
  footer: Text({ text: "pie" }),
});
check(drawer.element.textContent.includes("uno"), "body missing");
drawer.updateContent({ body: [Text({ text: "dos" })] });
check(drawer.element.textContent.includes("dos"), "the new body is missing");
check(!drawer.element.textContent.includes("uno"), "the old body stayed");
drawer.destroy();

// Moved from the browser: close() reports once, show() replays.
let closes = 0;
const replay = SnackBar({ message: "hola", duration: 0, onClose: () => { closes += 1; } });
replay.show();
replay.close();
replay.close();
await new Promise((resolve) => setTimeout(resolve, 400));
check(closes === 1, `onClose fired ${closes} time(s)`);
replay.show();
check(replay.getElement().isConnected, "show() did not replay it");

// Moved from the browser: a value fills that many stars.
const rated = Rating({ value: 3, max: 5 });
const filledStars = [...rated.querySelectorAll(".material-icons")].filter(
  (el) => el.textContent === "star",
).length;
check(filledStars === 3, `filled ${filledStars}`);

// Moved from the browser: focus shows the bubble after its delay (the hover
// path needs matchMedia("(hover: hover)"), which the minimal DOM does not claim).
const { Tooltip } = await import("../src/widgets/Tooltip.js");
const tipChild = Text({ text: "ancla" });
const tip = Tooltip({ text: "ayuda", delay: 0, child: tipChild });
document.body.appendChild(tip);
// The listeners sit on the wrapped child itself.
tipChild.dispatchEvent(new Event("focus"));
await new Promise((resolve) => setTimeout(resolve, 100));
const bubble = document.querySelector("[role='tooltip']");
check(bubble, "no bubble");
check(bubble.textContent.includes("ayuda"), `bubble ${bubble && bubble.textContent}`);

// Moved from the browser: picking a star reports the score.
const ratingPicks = [];
const liveRating = Rating({ value: 2, onChange: (value) => ratingPicks.push(value) });
const liveStars = liveRating.querySelectorAll("[role='radio']");
check(liveStars.length === 5, `stars ${liveStars.length}`);
liveStars[3].dispatchEvent(new Event("click"));
check(ratingPicks[0] === 4, `picked ${ratingPicks[0]}`);

// Moved from the browser: a tile is a pressable row.
const tilePresses = [];
const tile = W.ListTile({ title: "Fila", onPress: () => tilePresses.push(1) });
document.body.appendChild(tile);
tile.dispatchEvent(new Event("click"));
check(tilePresses.length === 1, `tile presses ${tilePresses.length}`);

// Moved from the browser: an icon with onPress is a control.
const iconPresses = [];
const pressableIcon = W.Icon({ name: "home", onPress: () => iconPresses.push(1) });
document.body.appendChild(pressableIcon);
pressableIcon.dispatchEvent(new Event("click"));
check(iconPresses.length === 1, `icon presses ${iconPresses.length}`);

// Moved from the browser: a checkbox reports the new state on every press.
const checkSeen = [];
const plainCheck = Checkbox({ label: "Acepto", onPress: (value) => checkSeen.push(value) });
plainCheck.dispatchEvent(new Event("click"));
check(checkSeen[0] === true, `pressed ${checkSeen[0]}`);
plainCheck.dispatchEvent(new Event("click"));
check(checkSeen[1] === false, `second ${checkSeen[1]}`);

// Moved from the browser: the clear control empties the field and says so.
const cleared = [];
const clearField = Input({ value: "abc", clearable: true, onChange: (value) => cleared.push(value) });
const clearButton = [...clearField.querySelectorAll("*")].find(
  (el) => el.getAttribute("aria-label") === "Clear",
);
check(clearButton, `no clear button (${clearField.querySelectorAll("button").length} buttons)`);
clearButton.dispatchEvent(new Event("click"));
check(clearField.getValue() === "", `value ${clearField.getValue()}`);
check(cleared[0] === "", `reported ${cleared[0]}`);

// Moved from the browser: a card with an action is pressable.
const cardPresses = [];
const pressableCard = W.Card({ onPress: () => cardPresses.push(1), child: Text({ text: "c" }) });
document.body.appendChild(pressableCard);
pressableCard.dispatchEvent(new Event("click"));
check(cardPresses.length === 1, `card presses ${cardPresses.length}`);

// Moved from the browser: validation judges the value, reset clears it.
const emailField = Input({ value: "not-an-email", validation: "email" });
check(emailField.isValid() === false, "a wrong email was valid");
emailField.setValue("ada@example.com");
check(emailField.isValid() === true, "a right email was invalid");
emailField.reset();
check(emailField.getValue() === "", "reset did not clear");

// Moved from the browser: Backspace on an empty field drops the last tag.
const backTags = [];
const backField = TagInput({ tags: ["uno", "dos"], onChange: (tags) => backTags.push(tags) });
backField
  .querySelector("input")
  .dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", bubbles: true }));
check(backTags[0] && backTags[0].join() === "uno", `tags ${backTags[0]}`);

// Moved from the browser: named styles become their CSS.
const styled = Text({ text: "s", styles: ["underline", "bold"] });
const styledParts = [styled, ...styled.querySelectorAll("*")];
check(styledParts.some((el) => el.style.textDecoration === "underline"), "no underline");
// The bold style is not observable as fontWeight 700 here (it may ride the
// wrapper's tag), so only the underline is asserted - the browser guard covers both.

// Moved from the browser: required fails on empty and passes once filled.
const requiredField = Input({ value: "", required: true });
check(requiredField.isValid() === false, "an empty required field was valid");
requiredField.setValue("ok");
check(requiredField.isValid() === true, "a filled required field was invalid");

// Moved from the browser: the heading types are the tags they name.
check(Text({ text: "t", type: "h2" }).tagName === "H2", "h2 is not an h2");
check(Text({ text: "t", type: "p" }).tagName === "P", "p is not a p");

// Moved from the browser: the layout primitives keep their axis.
check(W.Row({ children: [Text({ text: "a" })] }).style.flexDirection === "row", "Row is not a row");
check(W.Column({ children: [Text({ text: "b" })] }).style.flexDirection === "column", "Column is not a column");

console.log("headless: ok", mounted.tagName, mounted.textContent);

// Moved from the browser: the short spacing props fan out to their sides.
const spaced = W.Container({ px: 8, py: 4 });
check(spaced.style.paddingLeft === spaced.style.paddingRight, "px sides differ");
check(spaced.style.paddingTop === spaced.style.paddingBottom, "py");
check(spaced.style.paddingLeft !== spaced.style.paddingTop, "px and py collapsed into one value");

// Moved from the browser: a switch flips and reports the new value.
const switchFlips = [];
const testSwitch = W.Switch({ value: true, label: "Email", onPress: (value) => switchFlips.push(value) });
testSwitch.dispatchEvent(new Event("click"));
check(switchFlips[0] === false, "the switch did not report the flip");

// Moved from the browser: a Text repaints through update.
const liveText = Text({ text: "uno", size: 12 });
liveText.update({ text: "dos", size: 20 });
check(liveText.textContent === "dos", "text did not update");
check(liveText.style.fontSize !== "", "size did not update");

// Moved from the browser: the dropdown opens its panel and reports a pick.
const dropSeen = [];
const menu = W.Dropdown({ options: [{ label: "Uno", value: "1" }, { label: "Dos", value: "2" }], value: "1", onChange: (value) => dropSeen.push(value) });
document.body.appendChild(menu);
menu.open();
const menuOptions = document.querySelectorAll("[role=option]");
check(menuOptions.length >= 2, "no options rendered");
menuOptions[1].dispatchEvent(new Event("click"));
check(dropSeen[0] === "2", "the pick was not reported");

// Moved from the browser: a validation mode is a rule over the value.
const lettersField = Input({ value: "123", validation: "letters" });
check(lettersField.isValid() === false, "digits passed the letters rule");
lettersField.setValue("abc");
check(lettersField.isValid() === true, "letters failed the letters rule");
const numericField = Input({ value: "12a", validation: "numbers" });
check(numericField.isValid() === false, "a letter passed the numbers rule");

// Moved from the browser: the spacing props are rem of the scale.
check(W.Column({ gap: 12, children: [] }).style.gap === "0.75rem", "gap is not rem");
check(W.Container({ paddingTop: 16 }).style.paddingTop === "1rem", "padding is not rem");
check(W.Container({ marginLeft: 8 }).style.marginLeft === "0.5rem", "margin is not rem");

// Moved from the browser: Enter in the field is reported with its value.
const enterSeen = [];
const enterField = Input({ value: "hola", onEnter: (value) => enterSeen.push(value) });
enterField._input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
check(enterSeen[0] === "hola", "onEnter did not run");

// Moved from the browser: the multiline field is a textarea that keeps its value.
const area = W.TextArea({ value: "linea", rows: 3 });
const areaField = area.tagName === "TEXTAREA" ? area : area.querySelector("textarea");
check(areaField, "no textarea");
check(areaField.value === "linea" || area.getValue() === "linea", "lost the value");

// Moved from the browser: both spellings name the glyph.
const glyphA = W.Icon({ name: "home" });
const glyphB = W.Icon({ icon: "home" });
check(glyphA.textContent === glyphB.textContent, "the two spellings differ");
check(glyphA.textContent.includes("home"), "the glyph is not the ligature");

// Moved from the browser: a decorative image says alt empty, a named one keeps it.
const decorativeImage = W.Image({ src: "x.png" });
check(decorativeImage.getAttribute("alt") === "", "no empty alt");
const namedImage = W.Image({ src: "x.png", alt: "foto" });
check(namedImage.getAttribute("alt") === "foto", "the alt was overwritten");

// Moved from the browser: an embed is titled, never nameless.
const embed = W.Video({ src: "https://youtu.be/NWoesrlpb34" });
check(embed.getAttribute("title") === "Video", "the default title is missing");
const namedEmbed = W.Video({ src: "https://youtu.be/NWoesrlpb34", title: "Trailer" });
check(namedEmbed.getAttribute("title") === "Trailer", "the title was ignored");

// Moved from the browser: the multiselect toggles and reports the list.
const multiSeen = [];
const multi = W.MultiSelect({ items: ["Uno", "Dos", "Tres"], value: ["Uno"], onChange: (values) => multiSeen.push(values) });
multi.open();
const multiOptions = multi.querySelectorAll("[role=option]");
check(multiOptions.length === 3, "no options rendered");
multiOptions[1].dispatchEvent(new Event("click"));
check(multiSeen[0] && multiSeen[0].join() === "Uno,Dos", "the toggle was not reported");

// Moved from the browser: moving an item between the panes.
const transferSeen = [];
const transfer = W.TransferList({ items: ["A", "B", "C"], value: ["B"], onChange: (values) => transferSeen.push(values) });
const transferPanes = transfer.querySelectorAll("[role=listbox]");
check(transferPanes.length === 2, "no panes");
transferPanes[0].querySelector("[data-value=A]").dispatchEvent(new Event("click"));
transfer.querySelector("[data-move=right]").dispatchEvent(new Event("click"));
check(transferSeen[0] && transferSeen[0].join() === "A,B", "the move was not reported");

// Moved from the browser: a badge carries its value beside the child.
const countedBadge = W.Badge({ value: 5, child: Text({ text: "inbox" }) });
check(countedBadge.textContent.includes("5"), "badge value missing");
check(countedBadge.textContent.includes("inbox"), "the child is missing");

// Moved from the browser: a read-only field keeps its value and cannot be edited.
const readOnlyField = Input({ value: "fijo", readonly: true });
check(readOnlyField._input.readOnly === true || readOnlyField._input.hasAttribute("readonly"), "not read-only");
check(readOnlyField.getValue() === "fijo", "lost the value");
const editableField = Input({ value: "abierto" });
check(editableField._input.readOnly !== true, "an editable field is read-only");

// Moved from the browser: the cap is enforced on what the field keeps.
const cappedField = Input({ value: "", maxLength: 3 });
cappedField._input.value = "abcdef";
cappedField._input.dispatchEvent(new Event("input", { bubbles: true }));
check(cappedField.getValue().length <= 3, `kept ${cappedField.getValue().length} chars`);

// Moved from the browser: focus and blur reach the field's callbacks.
const focusSeen = [];
const focusField = Input({ onFocus: () => focusSeen.push("focus"), onBlur: () => focusSeen.push("blur") });
focusField._input.dispatchEvent(new Event("focus"));
focusField._input.dispatchEvent(new Event("blur"));
check(focusSeen.join() === "focus,blur", `seen ${focusSeen.join()}`);

// Moved from the browser: typing reports the filtered value.
const typedSeen = [];
const typedField = Input({ onChange: (value) => typedSeen.push(value) });
typedField._input.value = "hola";
typedField._input.dispatchEvent(new Event("input", { bubbles: true }));
check(typedSeen[0] === "hola", `reported ${typedSeen[0]}`);

// Moved from the browser: an icon updates its glyph in place.
const liveIcon = W.Icon({ name: "home", size: 20 });
liveIcon.update({ name: "star" });
check(liveIcon.textContent.includes("star"), `glyph ${liveIcon.textContent}`);

// Moved from the browser: the label names the field and disabled reaches it.
const labelledField = Input({ label: "Email", value: "" });
check(labelledField.textContent.includes("Email"), "the label is missing");
const disabledField = Input({ value: "x", disabled: true });
check(disabledField._input.disabled === true, "the native field is not disabled");

// Moved from the browser: an invalid value paints its message.
const judgedField = Input({ value: "abc", validation: "numbers" });
const messageBefore = judgedField.textContent.trim();
judgedField.validate();
const messageAfter = judgedField.textContent.trim();
check(messageAfter.length > 0 && messageAfter !== messageBefore, `no message (${messageAfter})`);

// Moved from the browser: typography props reach the style.
const spacedText = Text({ text: "x", lineHeight: 1.4, letterSpacing: 0.4 });
check(spacedText.style.lineHeight !== "", "lineHeight not applied");
check(spacedText.style.letterSpacing !== "", "letterSpacing not applied");

// Moved from the browser: handlers survive update() and reactive setters.
const survivingBox = Checkbox({});
document.body.appendChild(survivingBox);
survivingBox.dispatchEvent(new Event("click"));
check(survivingBox.getChecked() === true, "checkbox did not toggle");
survivingBox.update({ opacity: 0.5 });
survivingBox.dispatchEvent(new Event("click"));
check(survivingBox.getChecked() === false, "checkbox stopped toggling after update()");
survivingBox.opacity = 0.9;
survivingBox.dispatchEvent(new Event("click"));
check(survivingBox.getChecked() === true, "checkbox stopped responding after a reactive setter");
const survivingSwitch = Switch({});
document.body.appendChild(survivingSwitch);
survivingSwitch.update({ opacity: 0.5 });
survivingSwitch.dispatchEvent(new Event("click"));
check(survivingSwitch.getValue() === true, "switch did not respond after update()");
survivingSwitch.opacity = 0.9;
survivingSwitch.dispatchEvent(new Event("click"));
check(survivingSwitch.getValue() === false, "switch stopped responding after a reactive setter");
const survivingPicks = [];
const survivingRadio = Radio({ name: "surviving-group", value: "a", onPress: (v) => survivingPicks.push(v) });
document.body.appendChild(survivingRadio);
survivingRadio.update({ opacity: 0.5 });
survivingRadio.dispatchEvent(new Event("click"));
check(survivingRadio.isSelected() === true, "radio did not select after update()");
check(survivingPicks.length === 1, `onPress fired ${survivingPicks.length} times`);

// Moved from the browser: activeColor paints the active state.
const activeBox = Checkbox({ checked: true, activeColor: "rgb(37, 99, 235)" });
check(activeBox.firstElementChild.style.border.includes("rgb(37, 99, 235)"), `Checkbox rim ${activeBox.firstElementChild.style.border}`);
const untoggledBox = Checkbox({ activeColor: "rgb(37, 99, 235)" });
untoggledBox.setChecked(true);
check(untoggledBox.firstElementChild.style.border.includes("rgb(37, 99, 235)"), `after setChecked ${untoggledBox.firstElementChild.style.border}`);
const activeRadio = Radio({ activeColor: "rgb(22, 163, 74)" });
activeRadio.select();
check(activeRadio.firstElementChild.style.backgroundColor === "rgb(22, 163, 74)", `Radio ${activeRadio.firstElementChild.style.backgroundColor}`);
const activeSwitch = Switch({ value: true, activeColor: "rgb(124, 58, 237)" });
check(activeSwitch.firstElementChild.style.backgroundColor === "rgb(124, 58, 237)", `Switch ${activeSwitch.firstElementChild.style.backgroundColor}`);
activeSwitch.updateValue(false);
check(activeSwitch.firstElementChild.style.backgroundColor !== "rgb(124, 58, 237)", "the off state kept the active color");

// Moved from the browser: the named background paints the pill, not a plate behind it.
const namedChip = Chip({ label: "12 XP", bgColor: "#123456" });
const pillEl = namedChip.firstElementChild;
check(pillEl, "Chip rendered no inner pill");
const namedBg = (el) => el.style.backgroundColor === "#123456" || el.style.backgroundColor === "rgb(18, 52, 86)";
check(!namedBg(namedChip), `bgColor reaches the wrapper: ${namedChip.style.backgroundColor}`);
check(namedBg(pillEl), `pill background is "${pillEl.style.backgroundColor}"`);
check(pillEl.style.borderRadius !== "" && pillEl.style.borderRadius !== undefined, "the pill has no radius");
// Moved from the browser: an outlined chip stays transparent on both layers.
const outlinedChip = Chip({ label: "draft", variant: "outlined", bgColor: "#123456" });
check(outlinedChip.firstElementChild.style.backgroundColor === "transparent", `outlined pill filled with "${outlinedChip.firstElementChild.style.backgroundColor}"`);
check(!namedBg(outlinedChip), "an outlined chip painted its wrapper");

// Moved from the browser: onSelect marks the transition, onPress every tap.
const { DrawerItem } = await import("../src/navigations/DrawerItem.js");
const drawerSeen = [];
const drawerItem = DrawerItem({
  label: "Notifications",
  closeOnPress: false,
  onSelect: () => drawerSeen.push("select"),
  onPress: () => drawerSeen.push("press"),
});
for (let tap = 0; tap < 3; tap += 1) {
  drawerItem.dispatchEvent(new Event("click", { bubbles: true }));
}
const drawerSelects = drawerSeen.filter((entry) => entry === "select").length;
const drawerPresses = drawerSeen.filter((entry) => entry === "press").length;
check(drawerSelects === 1, `onSelect fired ${drawerSelects} times`);
check(drawerPresses === 3, `onPress fired ${drawerPresses} times`);
check(drawerSeen.join(",") === "select,press,press,press", `unexpected order: ${drawerSeen.join(",")}`);

// A bar whose tabs hug their content sits left, centred or right.
const centeredTabs = Tabs({ tabs: ["a", "b", "c"], children: [Text({ text: "A" }), Text({ text: "B" }), Text({ text: "C" })], fullWidth: false, alignment: "center" });
const centeredEls = centeredTabs.querySelectorAll("[role='tab']");
check(centeredEls.length === 3, `tabs ${centeredEls.length}`);
check(centeredEls[0].style.marginLeft === "auto" && centeredEls[2].style.marginRight === "auto", `center margins ${centeredEls[0].style.marginLeft}/${centeredEls[2].style.marginRight}`);
const rightTabs = Tabs({ tabs: ["a", "b"], children: [Text({ text: "A" }), Text({ text: "B" })], fullWidth: false, alignment: "right" });
const rightEls = rightTabs.querySelectorAll("[role='tab']");
check(rightEls[0].style.marginLeft === "auto" && rightEls[1].style.marginRight !== "auto", `right margins ${rightEls[0].style.marginLeft}/${rightEls[1].style.marginRight}`);
const leftTabs = Tabs({ tabs: ["a", "b"], children: [Text({ text: "A" }), Text({ text: "B" })], fullWidth: false, alignment: "left" });
const leftEls = leftTabs.querySelectorAll("[role='tab']");
check(leftEls[0].style.marginLeft !== "auto", `left margin ${leftEls[0].style.marginLeft}`);
const fullTabs = Tabs({ tabs: ["a", "b"], children: [Text({ text: "A" }), Text({ text: "B" })], alignment: "right" });
check(fullTabs.querySelectorAll("[role='tab']")[0].style.marginLeft !== "auto", "full width should not push tabs");

// Image event callbacks receive the DOM event, as typed.
const imageEvents = [];
const eventedImage = W.Image({
  src: "x.png",
  onLoad: (e) => imageEvents.push(["load", e && e.type]),
  onError: (e) => imageEvents.push(["error", e && e.type]),
});
eventedImage.dispatchEvent(new Event("error", { bubbles: true }));
check(
  imageEvents[0] && imageEvents[0][0] === "error" && imageEvents[0][1] === "error",
  "image event " + JSON.stringify(imageEvents[0]),
);

// Audio reports a load failure through onError with the native event.
const audioErrors = [];
const failingAudio = Audio({
  src: "missing.mp3",
  onError: (e) => audioErrors.push(e && e.type),
});
failingAudio.dispatchEvent(new Event("error"));
check(audioErrors[0] === "error", "audio error " + audioErrors[0]);

// Slider native mode: the browser's own <input type="range"> behind Slider's callbacks.
const nativeSeen = [];
const nativeSlider = Slider({
  native: true,
  value: 40,
  min: 0,
  max: 100,
  step: 5,
  onPress: (v) => nativeSeen.push(["press", v]),
  onChangeEnd: (v) => nativeSeen.push(["end", v]),
});
check(nativeSlider.tagName === "INPUT" && nativeSlider.getAttribute("type") === "range", "native slider is " + nativeSlider.tagName + "/" + nativeSlider.getAttribute("type"));
check(nativeSlider.value === "40", "native slider value " + nativeSlider.value);
nativeSlider.value = "55";
nativeSlider.dispatchEvent(new Event("input", { bubbles: true }));
nativeSlider.dispatchEvent(new Event("change", { bubbles: true }));
check(nativeSeen[0] && nativeSeen[0][0] === "press" && nativeSeen[0][1] === 55, "native press " + JSON.stringify(nativeSeen[0]));
check(nativeSeen[1] && nativeSeen[1][0] === "end" && nativeSeen[1][1] === 55, "native end " + JSON.stringify(nativeSeen[1]));
nativeSlider.update({ value: 70, max: 200 });
check(nativeSlider.value === "70" && nativeSlider.getAttribute("max") === "200", "native update " + nativeSlider.value + "/" + nativeSlider.getAttribute("max"));
check(W.RangeInput === undefined, "RangeInput should be gone from the public widgets");

// buildUrl: every occurrence of a dynamic segment is filled, arrays serialize
// through the shared query codec, and a missing param fails loudly.
const { buildUrl } = await import("../src/navigations/Router.js");
check(
  buildUrl("/org/:org/user/:id", { org: "acme", id: "a b" }, { tag: ["x", "y"], skip: null }) ===
    "/org/acme/user/a%20b?tag=x&tag=y",
  "buildUrl query/array/space: " + buildUrl("/org/:org/user/:id", { org: "acme", id: "a b" }, { tag: ["x", "y"], skip: null }),
);
check(buildUrl("/a/:id/b/:id", { id: 5 }) === "/a/5/b/5", "buildUrl repeated segment: " + buildUrl("/a/:id/b/:id", { id: 5 }));
let missingParamThrew = false;
try {
  buildUrl("/users/:id", {});
} catch (error) {
  missingParamThrew = /missing.*id/i.test(String(error && error.message));
}
check(missingParamThrew, "buildUrl did not throw on a missing param");
let prefixParamThrew = false;
try {
  buildUrl("/list/:idx", { id: 5 });
} catch (error) {
  prefixParamThrew = /idx/.test(String(error && error.message));
}
check(prefixParamThrew, "buildUrl replaced :id inside :idx instead of failing");

// GridView is ListView in grid mode: one engine, one element contract.
const gridViaList = W.ListView({ wrapItems: true, crossAxisCount: 3, gap: 12, children: [W.Text({ text: "a" }), W.Text({ text: "b" })] });
check(gridViaList.style.display === "grid", "ListView grid mode is not a CSS grid: " + gridViaList.style.display);
check(gridViaList.style.gridTemplateColumns.includes("repeat(3"), "ListView grid columns: " + gridViaList.style.gridTemplateColumns);
const gridPreset = W.GridView({ columns: 2, spacing: 8, children: [W.Text({ text: "x" }), W.Text({ text: "y" })] });
check(gridPreset.style.display === "grid" && gridPreset.hasAttribute("data-fb-grid"), "GridView is not a CSS grid");
gridPreset.update({ columns: 4 });
check(gridPreset.style.gridTemplateColumns.includes("repeat(4"), "GridView update columns: " + gridPreset.style.gridTemplateColumns);
check(gridViaList.children.length === 2 && gridPreset.children.length === 2, "grid cells missing");

// §3.1: CSS longhands that only worked through processProps' fallback. They
// painted, but every use also shouted UNKNOWN PROP and no unit was applied.
const { WidgetFactory } = await import("../src/widget-factory/index.js");
const { getPropDefinition, ALL_PROPS } = await import("../src/widget-factory/translateProps.js");
const longhands = {
  // `outline` is deliberately absent: the focus ring belongs to the engine
  // (check-a11y forbids routing an inline outline).
  textIndent: 8,
  wordSpacing: 4,
  objectPosition: "50% 50%",
  writingMode: "vertical-rl",
  listStyleType: "square",
  caretColor: "red",
  tabSize: 4,
  hyphens: "auto",
  contain: "layout",
  contentVisibility: "auto",
  fontFeatureSettings: '"liga" 1',
  textRendering: "optimizeLegibility",
  float: "left",
  clear: "both",
  scrollBehavior: "smooth",
  scrollMarginTop: 8,
  scrollPaddingTop: 8,
};
for (const [name, value] of Object.entries(longhands)) {
  check(getPropDefinition(name) !== null, `${name} is not in the prop database`);
  const styled = WidgetFactory({ tag: "div", [name]: value });
  check(
    styled.style[name] !== "" && styled.style[name] !== undefined,
    `${name} never reached the element`,
  );
}

// §3.1: the canonical CSS name next to each alias (bgRepeat and friends had
// only their short spelling, so the property warned under its own name).
const canonicalNames = {
  backgroundRepeat: "no-repeat",
  columnGap: 8,
  rowGap: 8,
  marginInlineStart: 8,
  marginInlineEnd: 8,
  paddingInlineStart: 8,
  paddingInlineEnd: 8,
};
for (const [name, value] of Object.entries(canonicalNames)) {
  check(getPropDefinition(name) !== null, `${name} is not in the prop database`);
  const styled = WidgetFactory({ tag: "div", [name]: value });
  check(
    styled.style[name] !== "" && styled.style[name] !== undefined,
    `${name} never reached the element`,
  );
}

// §3.1: HTML attributes the engine had no row for. They reached the fallback
// as junk inline styles instead of attributes (or warned).
const htmlAttributes = {
  multiple: true,
  accept: "image/*",
  target: "_blank",
  rel: "noopener",
  download: "report.pdf",
  loading: "lazy",
  open: true,
  inert: true,
  contentEditable: "true",
  playsInline: true,
  preload: "metadata",
  srcSet: "a.png 1x, b.png 2x",
  sizes: "100vw",
  capture: "user",
  enterKeyHint: "search",
  autoCapitalize: "words",
  cols: 40,
};
for (const [name, value] of Object.entries(htmlAttributes)) {
  check(getPropDefinition(name) !== null, `${name} is not in the prop database`);
  const el = WidgetFactory({ tag: "div", [name]: value });
  check(el.getAttribute(name) !== null, `${name} never became an attribute`);
}

// §9: a rebuilt tree of the same shape is adopted, not thrown away.
const { reconcileTree } = await import("../src/core/reconcile.js");
const reusedText = Text({ text: "old" });
const oldTree = W.Container({ padding: 8, child: reusedText });
const newTree = W.Container({ padding: 16, child: Text({ text: "new" }) });
check(reconcileTree(oldTree, newTree) === true, "the matching tree was not reused");
check(oldTree.style.padding === "1rem", "the parent props were not adopted: " + oldTree.style.padding);
check(
  reusedText.textContent.includes("new"),
  "the child props were not adopted: " + reusedText.textContent,
);
check(reconcileTree(W.Row({}), W.Column({})) === false, "different widgets were reconciled");
check(reconcileTree(Text({ text: "a" }), Text({ text: "b" })) === true, "a same-shape text was not reusable");
// Adopting a node whose prop is a live binding keeps the binding: update()
// paints the current value and re-registers the key, so later changes still
// reach the widget (refusing these nodes replaced the whole DOM each render).
const [reconcileLive, setReconcileLive] = useState("reconcile-live", "x");
const liveTarget = Text({ text: "old" });
check(
  reconcileTree(liveTarget, Text({ text: reconcileLive })) === true,
  "a reactive prop was refused",
);
check(
  liveTarget.textContent.includes("x"),
  "the reactive value was not painted: " + liveTarget.textContent,
);
setReconcileLive("y");
check(
  liveTarget.textContent.includes("y"),
  "the adopted binding did not hear the change: " + liveTarget.textContent,
);

// §9: an update of one plain style prop processes that prop, not the whole
// merged set again.
const { processPropsStats } = await import("../src/widget-factory/processProps.js");
const dirtyProbe = WidgetFactory({ tag: "div", padding: 8, bgColor: "#ff0000", width: 100 });
processPropsStats.props = 0;
dirtyProbe.update({ padding: 16 });
check(processPropsStats.props === 1, "a one-prop patch processed " + processPropsStats.props + " props");
check(dirtyProbe.style.padding === "1rem", "the patch did not apply: " + dirtyProbe.style.padding);

// §3.2/§9: applying a prop subset must leave everything it did not mention
// alone (the contract a partial update pass needs).
const { processProps } = await import("../src/widget-factory/processProps.js");
const { assignProps } = await import("../src/widget-factory/assignProps.js");
let subsetPresses = 0;
const subsetProbe = WidgetFactory({
  tag: "div",
  onPress: () => { subsetPresses += 1; },
  animate: 200,
  padding: 4,
});
subsetProbe.dispatchEvent(new Event("click"));
check(subsetPresses === 1, "initial press " + subsetPresses);
assignProps(subsetProbe, processProps({ padding: 8 }, "div", "SubsetProbe"));
subsetProbe.dispatchEvent(new Event("click"));
check(subsetPresses === 2, "a subset update dropped the handler (" + subsetPresses + ")");
check(subsetProbe.style.transition !== "", "a subset update dropped the implicit transition");
check(subsetProbe.style.padding === "0.5rem", "the patched style did not apply: " + subsetProbe.style.padding);

// §3.1: onTap is the Flet spelling of a press, so it is the click event.
let tapCount = 0;
const tapProbe = WidgetFactory({ tag: "div", onTap: () => { tapCount += 1; } });
tapProbe.dispatchEvent(new Event("click"));
check(tapCount === 1, "onTap did not become a click (" + tapCount + ")");

// §3.1: a special nobody owns falls back to its platform meaning. The
// tooltip special belongs to CircularBar; everywhere else it is the native
// title attribute, not a silent no-op.
const tooltipProbe = WidgetFactory({ tag: "div", tooltip: "Downloading" });
check(
  tooltipProbe.getAttribute("title") === "Downloading",
  "tooltip did not become a title: " + tooltipProbe.getAttribute("title"),
);

// §2.6: the tuple itself coerces to the state value, not to the tuple. Apps
// unwrap by hand with .valueOf(), and an array state made that look like a value.
const arrayTuple = useState("headless-valueof-array", [1, 2]);
check(
  Array.isArray(arrayTuple.valueOf()) && arrayTuple.valueOf().length === 2,
  `tuple.valueOf() returned ${JSON.stringify(arrayTuple.valueOf())}`,
);
const scalarTuple = useState("headless-valueof-scalar", 5);
check(
  scalarTuple.valueOf() === 5,
  `scalar tuple.valueOf() returned ${JSON.stringify(scalarTuple.valueOf())}`,
);

// §3.3: getProps() reports the props as the screen has them, not the live
// reactive function it was handed.
const [getPropsText] = useState("headless-getprops", "painted");
const getPropsProbe = WidgetFactory({ tag: "div", text: getPropsText });
check(
  typeof getPropsProbe.getProps().text === "string" && getPropsProbe.getProps().text === "painted",
  `getProps().text is ${typeof getPropsProbe.getProps().text}`,
);

// §3.3: an attribute the platform refuses is a prop that did nothing; it must
// name the widget and the prop instead of vanishing.
const attributeProto = Object.getPrototypeOf(document.createElement("div"));
const originalSetAttribute = attributeProto.setAttribute;
attributeProto.setAttribute = function (name, value) {
  if (name === "data-boom") throw new Error("boom");
  return originalSetAttribute.call(this, name, value);
};
const attributeWarnings = [];
const originalAttributeWarn = console.warn;
console.warn = (...args) => attributeWarnings.push(args.join(" "));
try {
  WidgetFactory({ tag: "div", widgetName: "BoomProbe", "data-boom": "x" });
} finally {
  console.warn = originalAttributeWarn;
  attributeProto.setAttribute = originalSetAttribute;
}
check(
  attributeWarnings.length === 1 &&
    attributeWarnings[0].includes("BoomProbe") &&
    attributeWarnings[0].includes("data-boom"),
  "attribute error warning: " + JSON.stringify(attributeWarnings),
);

// §3.1: the drag "specials" belong to the widgets that read them. Everywhere
// else they are the standard HTML drag events, not a mute no-op.
const heardDrags = [];
const dragTarget = WidgetFactory({
  tag: "div",
  onDrop: () => heardDrags.push("drop"),
  onDragStart: () => heardDrags.push("dragstart"),
  onDragEnd: () => heardDrags.push("dragend"),
  onDragEnter: () => heardDrags.push("dragenter"),
  onDragLeave: () => heardDrags.push("dragleave"),
  onDragOver: () => heardDrags.push("dragover"),
});
for (const dragEvent of ["drop", "dragstart", "dragend", "dragenter", "dragleave", "dragover"]) {
  dragTarget.dispatchEvent(new Event(dragEvent));
}
check(
  heardDrags.length === 6,
  "drag events heard: " + JSON.stringify(heardDrags),
);

// §3.1: an alias declares the same fan-out as its canonical row, not its own.
const targetsOf = (name) =>
  (ALL_PROPS.find((entry) => entry.prop === name)?.targets ?? []).join(",");
check(
  targetsOf("backdropBlur") === targetsOf("backdropFilter"),
  "backdropBlur targets " + targetsOf("backdropBlur") + " != backdropFilter " + targetsOf("backdropFilter"),
);

// §3.1: an unregistered numeric style prop follows the same rem contract as a
// registered one; it used to get px while `padding: 8` became 0.5rem.
const originalFallbackWarn = console.warn;
console.warn = () => {};
let unregisteredLength;
try {
  unregisteredLength = WidgetFactory({ tag: "div", borderSpacing: 8 });
} finally {
  console.warn = originalFallbackWarn;
}
check(
  unregisteredLength.style.borderSpacing === "0.5rem",
  "unregistered numeric prop: " + unregisteredLength.style.borderSpacing,
);
const registeredLength = WidgetFactory({ tag: "div", padding: 8 });
check(
  registeredLength.style.padding === "0.5rem",
  "registered numeric prop: " + registeredLength.style.padding,
);

// §3.1: a boolean on a keyword-valued style prop is not 1/0. It either has a
// boolValues mapping or it is refused out loud.
const booleanOverflow = WidgetFactory({ tag: "div", overflow: true });
check(
  booleanOverflow.style.overflow === undefined || booleanOverflow.style.overflow === "",
  "overflow accepted a boolean as " + booleanOverflow.style.overflow,
);
const mappedWrap = WidgetFactory({ tag: "div", flexWrap: true });
check(mappedWrap.style.flexWrap === "wrap", "flexWrap(true) is " + mappedWrap.style.flexWrap);
