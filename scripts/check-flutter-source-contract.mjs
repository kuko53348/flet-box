#!/usr/bin/env node
/**
 * @file check-flutter-source-contract.mjs
 * @description
 * Contract for the Flutter/Dart source adapter (bin/utils/parseFlutterSource.mjs):
 * parses a static Flutter widget tree into the FletBox declarative IR, then the
 * transpiler validates and emits real FletBox calls.
 *
 * Red first: the adapter module does not exist yet.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseFlutterSource } from "../bin/utils/parseFlutterSource.mjs";
import { transpileUi } from "../bin/utils/transpileFletBox.mjs";
import { checkApi } from "../bin/commands/checkApi.js";
import { execFileSync } from "node:child_process";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;
const check = (label, cond, detail = "") => {
  if (cond) console.log("✅ " + label);
  else { failures += 1; console.log("❌ " + label + (detail ? " — " + detail : "")); }
};

const sample = `
class MyApp extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text('Hola'),
        ElevatedButton(onPressed: save, child: Text('Guardar')),
        TextField(decoration: InputDecoration(hintText: 'Nombre')),
      ],
    );
  }
}
`;

let ir, notes, code;
try {
  const parsed = parseFlutterSource(sample);
  ir = parsed.ir; notes = parsed.notes || [];
  code = transpileUi(ir);
} catch (error) {
  console.log("❌ parse/transpile threw on the Flutter fixture: " + error.message);
  process.exit(1);
}
const expected = 'import { Column, Text, Button, Input } from "flet-box";\nColumn({ children: [ Text({ text: "Hola" }), Button({ onPress: null, children: [ Text({ text: "Guardar" }) ] }), Input({ placeholder: "Nombre" }) ] });';
check("Flutter Dart source maps to FletBox calls", code === expected, code);
check("Dart handlers are reported, not invented", notes.some((n) => n.includes("save")), JSON.stringify(notes));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fletbox-flutter-source-"));
fs.mkdirSync(path.join(tmp, "src"), { recursive: true });
fs.mkdirSync(path.join(tmp, "node_modules"), { recursive: true });
fs.writeFileSync(path.join(tmp, "src", "app.js"), code + "\n");
fs.symlinkSync(repoRoot, path.join(tmp, "node_modules", "flet-box"), "dir");
const api = await checkApi(["--root", tmp], { print: () => {} });
check("emitted code passes flet-box check-api", api.exitCode === 0, JSON.stringify(api.findings));
fs.rmSync(tmp, { recursive: true, force: true });

try {
  parseFlutterSource("NotAWidget('x')");
  check("an unknown Flutter widget is rejected", false, "no throw");
} catch (e) {
  check("an unknown Flutter widget is rejected", /unknown flutter widget|no Flutter widget/i.test(e.message), e.message);
}

const cliFixture = path.join(os.tmpdir(), "fletbox-flutter-source.dart");
fs.writeFileSync(cliFixture, sample);
let cliRun;
try {
  const stdout = execFileSync(process.execPath, [path.join(repoRoot, "bin", "cli.js"), "transpile", cliFixture, "--from", "flutter-dart"], { encoding: "utf8", cwd: repoRoot });
  cliRun = { code: 0, stdout };
} catch (e) {
  cliRun = { code: e.status, stdout: e.stdout || "", stderr: e.stderr || "" };
}
check("CLI --from flutter-dart transpiles a .dart file",
  cliRun.code === 0 && cliRun.stdout.includes('Column({ children: [ Text({ text: "Hola" }),'),
  cliRun.stdout + cliRun.stderr);

if (failures) { console.error("\n❌ " + failures + " Flutter source contract check(s) failed"); process.exit(1); }
console.log("\n✅ Flutter/Dart source adapter holds");
