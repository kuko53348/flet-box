#!/usr/bin/env node
/**
 * @file check-flet-source-contract.mjs
 * @description
 * Contract for the Flet/Python source adapter (bin/utils/parseFletSource.mjs):
 * it parses real .py files containing ft.<Widget>(...) calls into the FletBox
 * declarative IR, which the transpiler validates and emits as FletBox code.
 *
 * Red first: the adapter module does not exist yet.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseFletSource } from "../bin/utils/parseFletSource.mjs";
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

const sample = `import flet as ft

def on_click(e):
    print(e)

def main(page: ft.Page):
    page.add(
        ft.Column(
            [
                ft.Text("Hola", size=20),
                ft.ElevatedButton("Click", on_click=on_click),
            ],
            spacing=8,
        )
    )
`;

let ir, notes, code;
try {
  const parsed = parseFletSource(sample);
  ir = parsed.ir;
  notes = parsed.notes || [];
  code = transpileUi(ir);
} catch (error) {
  console.log("❌ parse/transpile threw on the Flet fixture: " + error.message);
  process.exit(1);
}
const expected = 'import { Column, Text, Button } from "flet-box";\nColumn({ gap: 8, children: [ Text({ text: "Hola", size: 20 }), Button({ text: "Click", onPress: null }) ] });';
check("Flet Python source maps to FletBox calls", code === expected, code);
check("Python event handlers are reported, not invented", notes.some((n) => n.includes("on_click")), JSON.stringify(notes));

// Emitted code must pass the anti-hallucination gate on a real project.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fletbox-flet-source-"));
fs.mkdirSync(path.join(tmp, "src"), { recursive: true });
fs.mkdirSync(path.join(tmp, "node_modules"), { recursive: true });
fs.writeFileSync(path.join(tmp, "src", "app.js"), code + "\n");
fs.symlinkSync(repoRoot, path.join(tmp, "node_modules", "flet-box"), "dir");
const api = await checkApi(["--root", tmp], { print: () => {} });
check("emitted code passes flet-box check-api", api.exitCode === 0, JSON.stringify(api.findings));
fs.rmSync(tmp, { recursive: true, force: true });

// page.add() with several roots wraps them in a Column.
const multi = 'import flet as ft\ndef main(page):\n    page.add(ft.Text("A"), ft.Text("B"))\n';
let multiCode = "";
try { multiCode = transpileUi(parseFletSource(multi).ir); } catch (e) { multiCode = "THREW: " + e.message; }
check(
  "page.add with multiple roots becomes a Column",
  multiCode === 'import { Column, Text } from "flet-box";\nColumn({ children: [ Text({ text: "A" }), Text({ text: "B" }) ] });',
  multiCode
);

// Unknown widget is rejected, not guessed.
try {
  parseFletSource('import flet as ft\nft.NotARealWidget("x")\n');
  check("an unknown Flet widget is rejected", false, "no throw");
} catch (e) {
  check("an unknown Flet widget is rejected", /unknown flet widget/.test(e.message), e.message);
}

// CLI parses a .py file with --from flet (auto-detected by extension).
const cliFixture = path.join(os.tmpdir(), "fletbox-flet-source.py");
fs.writeFileSync(cliFixture, sample);
let cliRun;
try {
  const stdout = execFileSync(process.execPath, [path.join(repoRoot, "bin", "cli.js"), "transpile", cliFixture, "--from", "flet-py"], { encoding: "utf8", cwd: repoRoot });
  cliRun = { code: 0, stdout };
} catch (e) {
  cliRun = { code: e.status, stdout: e.stdout || "", stderr: e.stderr || "" };
}
check(
  "CLI --from flet-py transpiles a .py file",
  cliRun.code === 0 && cliRun.stdout.includes('Column({ gap: 8, children: [ Text({ text: "Hola", size: 20 }), Button({ text: "Click", onPress: null }) ] });'),
  cliRun.stdout + cliRun.stderr
);

if (failures) {
  console.error("\n❌ " + failures + " Flet source contract check(s) failed");
  process.exit(1);
}
console.log("\n✅ Flet/Python source adapter holds");
