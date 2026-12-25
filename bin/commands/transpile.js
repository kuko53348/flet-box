/**
 * @file bin/commands/transpile.js
 * @description flet-box transpile <file.json> — transpiles a declarative
 * JSON UI definition into FletBox API calls.
 *
 * The transpiler itself lives in bin/utils/transpileFletBox.mjs; this
 * command only reads a JSON file and prints (or writes) the FletBox code.
 * Unknown widgets and props are errors, not guesses.
 */

import fs from "node:fs";
import { transpileUi } from "../utils/transpileFletBox.mjs";
import { c } from "../utils/colors.js";

const USAGE = [
  "Usage: flet-box transpile <file.json>",
  "",
  "Options:",
  "  --out <file.js>   Write the transpiled code to a file instead of stdout",
  "  --help            This page",
].join("\n");

export const transpile = async (args = []) => {
  if (args.includes("--help") || args.includes("-h")) {
    console.log(USAGE);
    return { exitCode: 0 };
  }
  const outIndex = args.indexOf("--out");
  const out = outIndex >= 0 ? args[outIndex + 1] : null;
  const input = args.find((a) => a && !a.startsWith("--") && a !== out);
  if (!input) {
    console.error(c("red", "ERROR: Transpile file required"));
    console.log(c("gray", USAGE));
    return { exitCode: 1 };
  }
  let definition;
  try {
    definition = JSON.parse(fs.readFileSync(input, "utf8"));
  } catch (error) {
    console.error(c("red", "ERROR: Cannot read " + input + ": " + error.message));
    return { exitCode: 1 };
  }
  let code;
  try {
    code = transpileUi(definition);
  } catch (error) {
    console.error(c("red", "ERROR: " + error.message));
    return { exitCode: 1 };
  }
  if (out) {
    fs.writeFileSync(out, code + "\n");
    console.log(c("green", "Wrote " + out));
  } else {
    console.log(code);
  }
  return { exitCode: 0 };
};

export default transpile;
