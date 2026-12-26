#!/usr/bin/env node
/**
 * @file check-react-source-contract.mjs
 * @description
 * Contract for the React/JSX source adapter (bin/utils/parseReactSource.mjs):
 * parses a static JSX subset into the FletBox declarative IR, then the
 * transpiler validates and emits real FletBox calls.
 *
 * Red first: the adapter module does not exist yet.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseReactSource } from "../bin/utils/parseReactSource.mjs";
import { transpileUi } from "../bin/utils/transpileFletBox.mjs";
import { checkApi } from "../bin/commands/checkApi.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;
const check = (label, cond, detail = "") => {
  if (cond) console.log("✅ " + label);
  else {
    failures += 1;
    console.log("❌ " + label + (detail ? " — " + detail : ""));
  }
};

const sample = `
export default function App() {
  return (
    <View className="screen">
      <Text>Hola</Text>
      <Button title="Guardar" onPress={save} />
      <TextInput placeholder="Nombre" />
    </View>
  );
}
`;

let ir, notes, code;
try {
  const parsed = parseReactSource(sample);
  ir = parsed.ir;
  notes = parsed.notes || [];
  code = transpileUi(ir);
} catch (error) {
  console.log("❌ parse/transpile threw on the React fixture: " + error.message);
  process.exit(1);
}
const expected = 'import { Container, Text, Button, Input } from "flet-box";\nContainer({ class: "screen", children: [ Text({ text: "Hola" }), Button({ text: "Guardar", onPress: null }), Input({ placeholder: "Nombre" }) ] });';
check("React JSX maps to FletBox calls", code === expected, code);
check("JS handlers are reported, not invented", notes.some((n) => n.includes("save")), JSON.stringify(notes));

// Emitted code must pass the anti-hallucination gate on a real project.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fletbox-react-source-"));
fs.mkdirSync(path.join(tmp, "src"), { recursive: true });
fs.mkdirSync(path.join(tmp, "node_modules"), { recursive: true });
fs.writeFileSync(path.join(tmp, "src", "app.js"), code + "\n");
fs.symlinkSync(repoRoot, path.join(tmp, "node_modules", "flet-box"), "dir");
const api = await checkApi(["--root", tmp], { print: () => {} });
check("emitted code passes flet-box check-api", api.exitCode === 0, JSON.stringify(api.findings));
fs.rmSync(tmp, { recursive: true, force: true });

// Fragment with multiple roots becomes a Column.
const frag = `export default () => (<><Text>A</Text><Text>B</Text></>);`;
let fragCode = "";
try { fragCode = transpileUi(parseReactSource(frag).ir); } catch (e) { fragCode = "THREW: " + e.message; }
check(
  "fragment becomes a Column",
  fragCode === 'import { Column, Text } from "flet-box";\nColumn({ children: [ Text({ text: "A" }), Text({ text: "B" }) ] });',
  fragCode
);

// Unknown JSX tag is rejected, not guessed.
try {
  parseReactSource("<NotARealWidget />");
  check("an unknown React tag is rejected", false, "no throw");
} catch (e) {
  check("an unknown React tag is rejected", /unknown react widget/.test(e.message), e.message);
}

// CLI parses a .jsx file.
const cliFixture = path.join(os.tmpdir(), "fletbox-react-source.jsx");
fs.writeFileSync(cliFixture, sample);
let cliRun;
try {
  const stdout = execFileSync(process.execPath, [path.join(repoRoot, "bin", "cli.js"), "transpile", cliFixture, "--from", "react-jsx"], { encoding: "utf8", cwd: repoRoot });
  cliRun = { code: 0, stdout };
} catch (e) {
  cliRun = { code: e.status, stdout: e.stdout || "", stderr: e.stderr || "" };
}
check(
  "CLI --from react-jsx transpiles a .jsx file",
  cliRun.code === 0 && cliRun.stdout.includes('Container({ class: "screen", children: [ Text({ text: "Hola" }), Button({ text: "Guardar", onPress: null }), Input({ placeholder: "Nombre" }) ] });'),
  cliRun.stdout + cliRun.stderr
);

if (failures) {
  console.error("\n❌ " + failures + " React source contract check(s) failed");
  process.exit(1);
}
console.log("\n✅ React/JSX source adapter holds");
