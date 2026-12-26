// scripts/check-package-exports.mjs
// Contract for the package's explicit entry points and side-effect metadata.
//
// Every subpath a consumer may import must be declared in package.json, point
// at a real module and carry the package types. And the package must say which
// modules have import-time effects instead of leaving bundlers to guess: an
// explicit list keeps tree-shaking honest without dropping the theme bootstrap
// or the PWA listener.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const failures = [];
const fail = (message) => failures.push(message);
const exists = (rel) => fs.existsSync(path.join(root, rel));

const SUBPATHS = [
  "./widgets",
  "./tools",
  "./navigations",
  "./widget-factory",
  "./utils",
  "./animations",
  "./services",
  "./core",
];

if (!pkg.exports || typeof pkg.exports !== "object") {
  fail("package.json has no exports map");
} else {
  for (const subpath of SUBPATHS) {
    const entry = pkg.exports[subpath];
    if (!entry || typeof entry !== "object") {
      fail(`missing exports entry for ${subpath}`);
      continue;
    }
    if (!entry.types || !exists(entry.types)) {
      fail(`${subpath}: types target is missing`);
    }
    const target = entry.default || entry.import;
    if (!target || !exists(target)) {
      fail(`${subpath}: default target is missing`);
      continue;
    }
    const name = `flet-box/${subpath.slice(2)}`;
    try {
      const mod = await import(name);
      const names = Object.keys(mod);
      if (!names.length) fail(`${name}: imported but exported no names`);
    } catch (error) {
      fail(`${name}: ${error.message}`);
    }
  }
}

if (!Array.isArray(pkg.sideEffects) || !pkg.sideEffects.length) {
  fail("package.json must declare an explicit sideEffects list");
} else {
  for (const effect of pkg.sideEffects) {
    if (typeof effect !== "string" || !exists(effect)) {
      fail(`sideEffects names a missing module: ${effect}`);
    }
  }
  for (const required of [
    "./src/index.js",
    "./src/utils/themes.js",
    "./src/utils/uiPrefs.js",
    "./src/core/pwa.js",
    "./src/tools/dimensions.js",
    "./src/navigations/DrawerItem.js",
    "./src/widget-factory/translateProps.js",
  ]) {
    if (!pkg.sideEffects.includes(required)) {
      fail(`sideEffects omits the import-time effect in ${required}`);
    }
  }
}

if (failures.length) {
  console.error("❌ package exports/sideEffects contract failed:");
  for (const failure of failures) console.error(`  · ${failure}`);
  process.exit(1);
}
console.log(`✅ package exports/sideEffects: ${SUBPATHS.length} subpaths, ${pkg.sideEffects.length} effect modules`);
