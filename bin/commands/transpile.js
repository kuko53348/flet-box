/**
 * @file bin/commands/transpile.js
 * @description flet-box transpile <file.json | file.py> — transpiles a
 * declarative JSON UI definition or a Flet/Python source file into FletBox
 * API calls.
 *
 * The transpiler lives in bin/utils/transpileFletBox.mjs; the Python source
 * adapter lives in bin/utils/parseFletSource.mjs. Unknown widgets and props
 * are errors, not guesses.
 */

import fs from "node:fs";
import { transpileUi } from "../utils/transpileFletBox.mjs";
import { parseFletSource } from "../utils/parseFletSource.mjs";
import { parseReactSource } from "../utils/parseReactSource.mjs";
import { parseFlutterSource } from "../utils/parseFlutterSource.mjs";
import { parseKotlinSource } from "../utils/parseKotlinSource.mjs";
import { parseSwiftSource } from "../utils/parseSwiftSource.mjs";
import { c } from "../utils/colors.js";

const USAGE = [
  "Usage: flet-box transpile <file.json | file.py | file.jsx | file.dart | file.kt | file.swift>",
  "",
  "Options:",
  "  --out <file.js>   Write the transpiled code to a file instead of stdout",
  "  --from <origin>   Source origin: flet | flet-py | react-jsx | flutter-dart | kotlin-compose | swiftui | flutter | react | kotlin | swift",
  "  --map <file.json> Extra widget mapping entries for that origin",
  "  --help            This page",
].join("\n");

export const transpile = async (args = []) => {
  if (args.includes("--help") || args.includes("-h")) {
    console.log(USAGE);
    return { exitCode: 0 };
  }
  const flagValue = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : null;
  };
  const out = flagValue("--out");
  const from = flagValue("--from");
  const mapFile = flagValue("--map");
  const values = [out, from, mapFile].filter(Boolean);
  const input = args.find((a) => a && !a.startsWith("--") && !values.includes(a));
  if (!input) {
    console.error(c("red", "ERROR: Transpile file required"));
    console.log(c("gray", USAGE));
    return { exitCode: 1 };
  }
  const pythonSource = from === "flet-py" || (input.endsWith(".py") && (!from || from === "flet"));
  const reactSource = from === "react-jsx" || /\.(jsx|tsx)$/.test(input);
  const flutterSource = from === "flutter-dart" || input.endsWith(".dart");
  const kotlinSource = from === "kotlin-compose" || input.endsWith(".kt") || input.endsWith(".kts");
  const swiftSource = from === "swiftui" || input.endsWith(".swift");
  let definition;
  if (pythonSource || reactSource || flutterSource || kotlinSource || swiftSource) {
    try {
      definition = fs.readFileSync(input, "utf8");
    } catch (error) {
      console.error(c("red", "ERROR: Cannot read " + input + ": " + error.message));
      return { exitCode: 1 };
    }
  } else {
    try {
      definition = JSON.parse(fs.readFileSync(input, "utf8"));
    } catch (error) {
      console.error(c("red", "ERROR: Cannot read " + input + ": " + error.message));
      return { exitCode: 1 };
    }
  }
  let extraMap = undefined;
  if (mapFile) {
    try {
      extraMap = JSON.parse(fs.readFileSync(mapFile, "utf8"));
    } catch (error) {
      console.error(c("red", "ERROR: Cannot read mapping " + mapFile + ": " + error.message));
      return { exitCode: 1 };
    }
  }
  let code;
  try {
    if (pythonSource) {
      const parsed = parseFletSource(definition);
      code = transpileUi(parsed.ir, { map: extraMap });
      for (const note of parsed.notes) console.error(c("yellow", "NOTE: " + note));
    } else if (reactSource) {
      const parsed = parseReactSource(definition);
      code = transpileUi(parsed.ir, { map: extraMap });
      for (const note of parsed.notes) console.error(c("yellow", "NOTE: " + note));
    } else if (flutterSource) {
      const parsed = parseFlutterSource(definition);
      code = transpileUi(parsed.ir, { map: extraMap });
      for (const note of parsed.notes) console.error(c("yellow", "NOTE: " + note));
    } else if (kotlinSource) {
      const parsed = parseKotlinSource(definition);
      code = transpileUi(parsed.ir, { map: extraMap });
      for (const note of parsed.notes) console.error(c("yellow", "NOTE: " + note));
    } else if (swiftSource) {
      const parsed = parseSwiftSource(definition);
      code = transpileUi(parsed.ir, { map: extraMap });
      for (const note of parsed.notes) console.error(c("yellow", "NOTE: " + note));
    } else {
      code = transpileUi(definition, { from, map: extraMap });
    }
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
