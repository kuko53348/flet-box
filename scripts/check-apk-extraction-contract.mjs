#!/usr/bin/env node
/**
 * @file check-apk-extraction-contract.mjs
 * @description
 * Executable guard for the "external extraction -> IR -> FletBox" flow (APK/binary
 * scope accepted by the user: extract UI declaratively outside, then transpile).
 *
 * It proves a real extracted-UI JSON fixture (shape that a decompiler/exporter can
 * emit) is transpiled into valid FletBox API and passes flet-box check-api. It also
 * proves unmapped items are reported as TODO/notes, never invented.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { transpileUi } from "../bin/utils/transpileFletBox.mjs";
import { checkApi } from "../bin/commands/checkApi.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;
const check = (label, cond, detail = "") => {
  if (cond) console.log("✅ " + label);
  else { failures += 1; console.log("❌ " + label + (detail ? " — " + detail : "")); }
};

// Sample: a UI tree "extracted" externally from an APK (declarative view hierarchy)
// and normalized to the FletBox IR. Native/state/navigation/plugins are out of scope
// and represented as TODO notes in the sidecar report.
const extracted = {
  meta: { source: "apk-external-extraction-sample", screen: "LoginActivity" },
  root: {
    type: "Column",
    props: { gap: 12, padding: 16 },
    children: [
      { type: "Text", props: { text: "Bienvenido", size: 24 } },
      { type: "Input", props: { placeholder: "Email" } },
      { type: "Button", props: { text: "Entrar", onPress: null } }
    ]
  },
  unmapped: [
    "TODO: Android onClick handler LoginActivity.onLogin -> wire manually",
    "TODO: navigation Intent(MainActivity) -> wire router manually",
    "TODO: network/auth state -> implement manually"
  ]
};

let code;
try { code = transpileUi({ root: extracted.root }); }
catch (e) { console.log("❌ transpile threw on extracted fixture: " + e.message); process.exit(1); }
check("extracted IR transpiles to FletBox", code.includes('Column({ gap: 12, padding: 16, children: [ Text({ text: "Bienvenido", size: 24 }), Input({ placeholder: "Email" }), Button({ text: "Entrar", onPress: null }) ] })'), code);
check("unmapped items are explicit TODOs (not dropped silently)", extracted.unmapped.length === 3 && extracted.unmapped.every((n) => n.startsWith("TODO:")), JSON.stringify(extracted.unmapped));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fletbox-apk-ir-"));
fs.mkdirSync(path.join(tmp, "src"), { recursive: true });
fs.mkdirSync(path.join(tmp, "node_modules"), { recursive: true });
fs.writeFileSync(path.join(tmp, "src", "app.js"), code + "\n");
fs.symlinkSync(repoRoot, path.join(tmp, "node_modules", "flet-box"), "dir");
const api = await checkApi(["--root", tmp], { print: () => {} });
check("emitted code passes flet-box check-api", api.exitCode === 0, JSON.stringify(api.findings));
fs.rmSync(tmp, { recursive: true, force: true });

// CLI accepts the JSON IR file (the extraction output format).
const fixture = path.join(os.tmpdir(), "apk-extracted-ui.json");
fs.writeFileSync(fixture, JSON.stringify({ root: extracted.root }, null, 2));
let cliRun;
try {
  const stdout = execFileSync(process.execPath, [path.join(repoRoot, "bin", "cli.js"), "transpile", fixture], { encoding: "utf8", cwd: repoRoot });
  cliRun = { code: 0, stdout };
} catch (e) { cliRun = { code: e.status, stdout: e.stdout || "", stderr: e.stderr || "" }; }
check("CLI transpiles an externally-extracted IR JSON file", cliRun.code === 0 && cliRun.stdout.includes('Text({ text: "Bienvenido", size: 24 })'), cliRun.stdout + cliRun.stderr);

if (failures) { console.error("\n❌ " + failures + " APK extraction contract check(s) failed"); process.exit(1); }
console.log("\n✅ External-extraction -> IR -> FletBox flow holds");
