#!/usr/bin/env node
/**
 * @file check-transcode-contract.mjs
 * @description
 * Contract for origin adapters (Flet / Flutter / React / Kotlin / Swift)
 * feeding the FletBox declarative transpiler.
 *
 * Red first: the adapter module does not exist yet.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ORIGINS, toIr } from "../bin/utils/transcodeMap.mjs";
import { transpileUi } from "../bin/utils/transpileFletBox.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;
const check = (label, cond, detail = "") => {
  if (cond) console.log("✅ " + label);
  else {
    failures += 1;
    console.log("❌ " + label + (detail ? " — " + detail : ""));
  }
};

check("all five origins are declared", ["flet", "flutter", "react", "kotlin", "swift"].every((o) => ORIGINS.includes(o)), ORIGINS.join(", "));

const from = (origin, tree) => transpileUi(tree, { from: origin });

// Flet (Python): controls -> children, value -> text
const flet = { root: { type: "Column", props: { spacing: 8, controls: [{ type: "Text", props: { value: "Hola" } }] } } };
let fletOut = "";
try { fletOut = from("flet", flet); } catch (e) { fletOut = "THREW: " + e.message; }
check(
  "Flet maps Column/controls and Text/value",
  fletOut === 'import { Column, Text } from "flet-box";\nColumn({ gap: 8, children: [ Text({ text: "Hola" }) ] });',
  fletOut
);

// Flutter (Dart): data -> text
const flutter = { root: { type: "Column", props: { children: [{ type: "Text", props: { data: "Hola" } }] } } };
let flutterOut = "";
try { flutterOut = from("flutter", flutter); } catch (e) { flutterOut = "THREW: " + e.message; }
check(
  "Flutter maps Text/data",
  flutterOut === 'import { Column, Text } from "flet-box";\nColumn({ children: [ Text({ text: "Hola" }) ] });',
  flutterOut
);

// React / React Native: View/div -> Container, className -> class
const react = { root: { type: "div", props: { className: "card" }, children: [{ type: "Text", props: { children: "Hi" } }] } };
let reactOut = "";
try { reactOut = from("react", react); } catch (e) { reactOut = "THREW: " + e.message; }
check(
  "React maps div/className and Text/children",
  reactOut === 'import { Container, Text } from "flet-box";\nContainer({ class: "card", children: [ Text({ text: "Hi" }) ] });',
  reactOut
);

// Kotlin / Compose
const kotlin = { root: { type: "Column", props: {}, children: [{ type: "Text", props: { text: "Hola" } }] } };
let kotlinOut = "";
try { kotlinOut = from("kotlin", kotlin); } catch (e) { kotlinOut = "THREW: " + e.message; }
check(
  "Kotlin maps Column and Text",
  kotlinOut === 'import { Column, Text } from "flet-box";\nColumn({ children: [ Text({ text: "Hola" }) ] });',
  kotlinOut
);

// Swift / SwiftUI: VStack -> Column, Text(value) -> text
const swift = { root: { type: "VStack", props: { spacing: 8 }, children: [{ type: "Text", props: { value: "Hola" } }] } };
let swiftOut = "";
try { swiftOut = from("swift", swift); } catch (e) { swiftOut = "THREW: " + e.message; }
check(
  "Swift maps VStack/spacing and Text/value",
  swiftOut === 'import { Column, Text } from "flet-box";\nColumn({ gap: 8, children: [ Text({ text: "Hola" }) ] });',
  swiftOut
);

// Unknown source widget is reported, not guessed
try {
  toIr({ root: { type: "UnknownOriginWidget" } }, "flutter");
  check("an unmapped origin widget is rejected", false, "no throw");
} catch (e) {
  check("an unmapped origin widget is rejected", /unknown flutter widget/.test(e.message), e.message);
}

// Unmapped source prop is reported, not guessed
try {
  toIr({ root: { type: "Text", props: { flutterOnlyProp: 1 } } }, "flutter");
  check("an unmapped origin prop is rejected", false, "no throw");
} catch (e) {
  check("an unmapped origin prop is rejected", /unmapped flutter prop/.test(e.message), e.message);
}

// CLI with --from
const cliFixture = path.join(os.tmpdir(), "fletbox-transcode-flet.json");
fs.writeFileSync(cliFixture, JSON.stringify(flet));
let cliRun;
try {
  const stdout = execFileSync(process.execPath, [path.join(repoRoot, "bin", "cli.js"), "transpile", cliFixture, "--from", "flet"], { encoding: "utf8", cwd: repoRoot });
  cliRun = { code: 0, stdout };
} catch (e) {
  cliRun = { code: e.status, stdout: e.stdout || "", stderr: e.stderr || "" };
}
check(
  "CLI --from flet transpiles the fixture",
  cliRun.code === 0 && cliRun.stdout.includes('Column({ gap: 8, children: [ Text({ text: "Hola" }) ] });'),
  cliRun.stdout + cliRun.stderr
);

if (failures) {
  console.error("\n❌ " + failures + " transcode contract check(s) failed");
  process.exit(1);
}
console.log("\n✅ Origin-to-FletBox adapters hold");
