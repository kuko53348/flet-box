#!/usr/bin/env node
/**
 * @file check-transpile-contract.mjs
 * @description
 * Contract for the JSON-to-FletBox transpiler (bin/utils/transpileFletBox.mjs).
 *
 * Red first: the module does not exist yet, so the import fails.
 *
 * Running: node scripts/check-transpile-contract.mjs
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transpileUi } from "../bin/utils/transpileFletBox.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const failures = 0;
const check = (label, cond, detail = "") => {
  if (cond) console.log("✅ " + label);
  else {
    failures += 1;
    console.log("❌ " + label + (detail ? " — " + detail : ""));
  }
};

const valid = {
  root: {
    type: "Column",
    props: { gap: 8 },
    children: [
      { type: "Text", props: { text: "Hello" } },
      { type: "Button", props: { text: "Click" } },
    ],
  },
};

const expected = 'import { Column, Text, Button } from "flet-box";\nColumn({ gap: 8, children: [ Text({ text: "Hello" }), Button({ text: "Click" }) ] });';

let output;
try {
  output = transpileUi(valid);
} catch (error) {
  output = "";
  console.log("❌ transpileUi threw on the valid fixture: " + error.message);
  process.exit(1);
}
check("the transpiler emits the expected FletBox calls", output === expected, output);

const badWidget = { root: { type: "NotAWidget" } };
try {
  transpileUi(badWidget);
  check("an unknown widget is rejected", false, "no throw");
} catch {
  check("an unknown widget is rejected", true);
}

const badProp = { root: { type: "Text", props: { unknown: 1 } } };
try {
  transpileUi(badProp);
  check("an unknown prop is rejected", false, "no throw");
} catch {
  check("an unknown prop is rejected", true);
}

const runCli = (args) => {
  try {
    const stdout = execFileSync(process.execPath, [path.join(repoRoot, "bin", "cli.js"), ...args], { encoding: "utf8", cwd: repoRoot });
    return { code: 0, stdout };
  } catch (error) {
    return { code: error.status, stdout: error.stdout || "", stderr: error.stderr || "" };
  }
};

const cliFixture = path.join(os.tmpdir(), "fletbox-transpile-cli.json");
fs.writeFileSync(cliFixture, JSON.stringify(valid));
const cliRun = runCli(["transpile", cliFixture]);
check(
  "the CLI transpiles the fixture",
  cliRun.code === 0 && cliRun.stdout.includes('import { Column, Text, Button } from "flet-box";') && cliRun.stdout.includes("Column({ gap: 8, children: [ Text({ text: \"Hello\" }), Button({ text: \"Click\" }) ] });"),
  cliRun.stdout + cliRun.stderr
);
const badCliFixture = path.join(os.tmpdir(), "fletbox-transpile-cli-bad.json");
fs.writeFileSync(badCliFixture, JSON.stringify(badWidget));
const badCliRun = runCli(["transpile", badCliFixture]);
check("the CLI rejects an unknown widget", badCliRun.code === 1 && /unknown widget/.test(badCliRun.stderr + badCliRun.stdout), badCliRun.stderr + badCliRun.stdout);

if (failures) {
  console.error("\n❌ " + failures + " transpile contract check(s) failed");
  process.exit(1);
}
console.log("\n✅ The JSON-to-FletBox transpiler holds");
