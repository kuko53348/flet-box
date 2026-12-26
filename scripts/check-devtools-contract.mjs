#!/usr/bin/env node
/**
 * @file check-devtools-contract.mjs
 * @description
 * Contract for the dev-only inspector and the production diagnostics report.
 *
 * The inspector must stay inert unless explicitly enabled, and the diagnostics
 * report must be safe in Node (SSR) and in the browser. This gate runs in Node
 * for the SSR/default behavior, then reads the source, types and docs for the
 * parts that need a browser or a declaration.
 *
 * Running: node scripts/check-devtools-contract.mjs
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import * as api from "../src/index.js";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const root = join(scriptDir, "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");

let failures = 0;
const check = (label, cond, detail = "") => {
  if (cond) console.log(`✅ ${label}`);
  else {
    failures += 1;
    console.log(`❌ ${label}${detail ? `\n     ${detail}` : ""}`);
  }
};

// --- SSR / default behavior -------------------------------------------------
const inspector = api.createInspector();
check(
  "inspector defaults to disabled",
  inspector.isEnabled() === false,
  "a fresh inspector must not be active",
);
check(
  "disabled inspector has an empty tree",
  inspector.snapshot().tree.length === 0,
  "disabled inspector returned a tree",
);
check(
  "disabled inspector refuses to open",
  inspector.open().ok === false && inspector.open().reason === "disabled",
  "disabled inspector opened a panel",
);
check(
  "Node diagnostics is a clear not-in-browser result",
  api.getDiagnostics().ok === false && api.getDiagnostics().reason === "not-in-browser",
  "getDiagnostics threw or claimed browser data in Node",
);
check(
  "Node diagnostics JSON is still valid JSON",
  JSON.parse(api.diagnosticsJson()).reason === "not-in-browser",
  "diagnosticsJson did not fall back to a valid report",
);
check(
  "schemas are exported",
  api.INSPECTOR_SCHEMA === "fletbox.inspector/1" &&
    api.DIAGNOSTICS_SCHEMA === "fletbox.diagnostics/1",
  "schema constants changed without updating the contract",
);
check(
  "inspector module has no module-scope DOM access",
  !/^window\.|^document\./m.test(read("src/core/inspector.js")),
  "a module-level window/document access would break SSR",
);
check(
  "diagnostics module has no module-scope DOM access",
  !/^window\.|^document\./m.test(read("src/core/diagnostics.js")),
  "a module-level window/document access would break SSR",
);

// --- declarations and docs ------------------------------------------------
const dts = read("src/index.d.ts");
for (const name of [
  "InspectorNode",
  "InspectorSnapshot",
  "InspectorOptions",
  "InspectorApi",
  "DiagnosticsReport",
  "DiagnosticsOptions",
  "createInspector",
  "getDiagnostics",
  "diagnosticsJson",
  "downloadDiagnostics",
  "copyDiagnostics",
]) {
  check(
    `types declare ${name}`,
    new RegExp(`export (interface|function|const) ${name}\\b`).test(dts),
    `src/index.d.ts is missing ${name}`,
  );
}

const docs = read("docs/guides/devtools.md");
check(
  "docs mark the inspector dev-only and opt-in",
  /dev-only/i.test(docs) && /opt-in/i.test(docs),
  "docs/guides/devtools.md must explain the dev-only opt-in",
);
check(
  "docs document redaction and context opt-in",
  /redact/i.test(docs) && /includeContext/i.test(docs),
  "docs/guides/devtools.md must document redaction and includeContext",
);
check(
  "docs document the panel and its controls",
  /shadow-DOM panel/i.test(docs) && /Copy JSON/i.test(docs),
  "docs/guides/devtools.md must describe the panel",
);

if (failures) {
  console.log(`\ncheck-devtools-contract: ${failures} failed`);
  process.exit(1);
}
console.log("\ncheck-devtools-contract: the inspector stays off until asked, and the report is safe in Node.");