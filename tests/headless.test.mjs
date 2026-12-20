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

console.log("headless: ok", mounted.tagName, mounted.textContent);
