#!/usr/bin/env node
/**
 * @file check-platform-quality.mjs
 * @description
 * Contract for the platform evidence: the browser matrix (Chrome, Firefox,
 * WebKit), the optional WebKit runner path and visual coverage beyond the
 * gallery.
 *
 * Running: node scripts/check-platform-quality.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;
const check = (label, cond, detail = "") => {
  if (cond) console.log(`✅ ${label}`);
  else {
    failures += 1;
    console.log(`❌ ${label}${detail ? `\n     ${detail}` : ""}`);
  }
};
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), "utf8");

// ---- Browser matrix runner --------------------------------------------------
const runner = read("scripts/run-browser-tests.mjs");
check("the browser runner accepts --firefox", runner.includes('args.includes("--firefox")'), "flag missing");
check("the browser runner accepts --webkit", runner.includes('args.includes("--webkit")'), "flag missing");
check(
  "the WebKit path can drive Playwright WebKit or Safari's safaridriver",
  runner.includes("playwright") && runner.includes("safaridriver"),
  "no WebKit driver path found",
);
check(
  "a missing WebKit driver skips with a reason instead of failing",
  /webkit/i.test(runner) && /SKIPPED/.test(runner),
  "no WebKit skip path",
);

// ---- Documented matrix ------------------------------------------------------
const compatibility = read("docs/guides/compatibility.md");
for (const browser of ["Chrome", "Firefox", "WebKit"]) {
  check(`compatibility.md documents ${browser}`, compatibility.includes(browser), "missing browser row");
}
for (const flag of ["--firefox", "--webkit"]) {
  check(`compatibility.md shows ${flag}`, compatibility.includes(flag), "flag missing from docs");
}
const testing = read("docs/guides/testing.md");
check(
  "testing.md documents the browser matrix and the visual surfaces",
  testing.includes("visual-surfaces.html") && testing.includes("--webkit") && testing.includes("--firefox"),
  "testing guide is stale",
);

// ---- Visual coverage beyond the gallery ------------------------------------
const surfacesPage = path.join(repoRoot, "tests/visual-surfaces.html");
check("tests/visual-surfaces.html exists", fs.existsSync(surfacesPage), "missing page");
if (fs.existsSync(surfacesPage)) {
  const html = fs.readFileSync(surfacesPage, "utf8");
  check(
    "the surfaces page pins root font-size and family like the gallery",
    html.includes("font-size: 16px") && html.includes("Liberation Sans") && html.includes('line-height: 1.15'),
    "measurement pins missing",
  );
  const measureShared = fs.existsSync(path.join(repoRoot, "tests", "visualMeasure.js"))
    ? fs.readFileSync(path.join(repoRoot, "tests", "visualMeasure.js"), "utf8")
    : "";
  check(
    "the surfaces page publishes a visual fingerprint",
    html.includes("publishVisual") && measureShared.includes("window.__VISUAL"),
    "no window.__VISUAL",
  );
  for (const widget of ["Alert", "Markdown", "DataTable", "NumberInput", "EmptyState", "IconButton", "Spinner", "Toggle"]) {
    check(`the surfaces page covers ${widget}`, html.includes(widget), "widget missing");
  }
}
const visualScript = read("scripts/check-visual.mjs");
check(
  "check-visual measures both pages",
  visualScript.includes("visual-surfaces.html") && visualScript.includes("visual.html"),
  "only the gallery is measured",
);
const baselinePath = path.join(repoRoot, "scripts/visual-baseline.json");
const baseline = fs.existsSync(baselinePath) ? JSON.parse(fs.readFileSync(baselinePath, "utf8")) : {};
check(
  "the visual baseline carries the gallery and the surfaces in both themes",
  baseline.light && baseline.dark && baseline.surfaces && baseline.surfaces.light && baseline.surfaces.dark,
  "baseline shape missing surfaces",
);
const surfaceNames = Object.keys(baseline.surfaces?.light || {});
for (const name of ["Alert.info", "Alert.error", "Markdown", "DataTable", "EmptyState"]) {
  check(`the visual surfaces baseline includes ${name}`, surfaceNames.includes(name), surfaceNames.join(", "));
}
check(
  "the surfaces baseline has the same entries in both themes",
  JSON.stringify(Object.keys(baseline.surfaces?.light || {}).sort()) ===
    JSON.stringify(Object.keys(baseline.surfaces?.dark || {}).sort()),
  "light/dark surface entries differ",
);

const pkg = JSON.parse(read("package.json"));
check("npm test runs this guard", String(pkg.scripts?.test || "").includes("check-platform-quality.mjs"), "check-platform-quality.mjs is not wired into npm test");

if (failures) {
  console.error(`\n❌ ${failures} platform quality check(s) failed`);
  process.exit(1);
}
console.log("\n✅ Browser matrix, WebKit runner path and visual surfaces hold");
