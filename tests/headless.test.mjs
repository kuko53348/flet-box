// tests/headless.test.mjs
import { installNodeDom } from "./node-dom.mjs";
installNodeDom();
const { Text } = await import("../src/widgets/Text.js");
const mounted = Text({ text: "hola", size: 18 });
if (!mounted || !mounted.textContent.includes("hola")) throw new Error("Text did not mount: " + (mounted && mounted.textContent));
if (String(mounted.style.fontSize) === "" && String(mounted.style.fontSize) === undefined) throw new Error("no style applied");
console.log("headless: ok", mounted.tagName, mounted.textContent);
