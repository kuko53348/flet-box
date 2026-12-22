// scripts/check-props-typed.mjs
// The prop registry and index.d.ts must not drift apart: a prop the engine
// routes but no interface declares is an editor error on a documented call.
//
//   node scripts/check-props-typed.mjs              # fail on NEW divergences
//   node scripts/check-props-typed.mjs --selftest   # prove the rule bites
//   node scripts/check-props-typed.mjs --write-baseline
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ALL_PROPS } from "../src/widget-factory/translateProps.js";
import { loadApi } from "../bin/commands/checkApi.js";
import { resolveInterfaceProps } from "../bin/utils/dtsProps.js";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const baselinePath = path.join(scriptDir, "props-typed-baseline.json");

/** Registry names absent from every declared interface, sorted. */
const compare = (registryNames, declared) =>
  [...new Set(registryNames)].filter((name) => !declared.has(name)).sort();

const selftest = () => {
  const injected = compare(["width", "invented"], new Set(["width"]));
  if (!injected.includes("invented")) {
    throw new Error("the injected divergence was not reported");
  }
  const clean = compare(["width"], new Set(["width"]));
  if (clean.length) throw new Error("a declared prop was reported");
  const injectedCommon = compare(["width", "invented"], new Set(["width"]));
  if (!injectedCommon.includes("invented")) {
    throw new Error("the injected CommonProps divergence was not reported");
  }
  console.log("check-props-typed selftest: ok");
};

const main = async () => {
  const api = await loadApi(path.join(scriptDir, ".."));
  const declared = new Set();
  for (const iface of api.interfaces.values()) {
    for (const key of iface.props.keys()) declared.add(key);
  }
  const missing = compare(ALL_PROPS.map((entry) => entry.prop), declared);

  // The engine routes every generic prop (style/attribute/event/text) on every
  // widget, so CommonProps must describe them: a generic prop declared only on
  // one widget's interface is an editor error everywhere else. A widget-specific
  // `special` is the opposite case and belongs to its own *Props.
  const commonDeclared = resolveInterfaceProps(api.interfaces, "CommonProps");
  const genericNames = ALL_PROPS
    .filter((entry) => ["style", "attribute", "event", "text"].includes(entry.type))
    .map((entry) => entry.prop);
  const missingCommon = compare(genericNames, commonDeclared);
  if (process.argv.includes("--write-baseline")) {
    fs.writeFileSync(baselinePath, JSON.stringify(missing, null, 2) + "\n");
    console.log(`props-typed-baseline.json: ${missing.length} known gap(s)`);
    return 0;
  }
  const baseline = fs.existsSync(baselinePath)
    ? new Set(JSON.parse(fs.readFileSync(baselinePath, "utf8")))
    : new Set();
  const fresh = missing.filter((name) => !baseline.has(name));
  const stale = [...baseline].filter((name) => !missing.includes(name));
  if (fresh.length) {
    console.error("❌ prop(s) routed by the engine and declared nowhere:");
    for (const name of fresh) console.error(`   ${name}`);
    console.error("   Declare them in index.d.ts (or in the widget's own *Props).");
  }
  if (stale.length) {
    console.error("❌ the baseline lists props that are declared now:");
    for (const name of stale) console.error(`   ${name}`);
    console.error("   Shrink-only: run --write-baseline.");
  }
  if (missingCommon.length) {
    console.error("❌ generic prop(s) routed on every widget but missing from CommonProps:");
    for (const name of missingCommon) console.error(`   ${name}`);
    console.error("   Declare them in CommonProps (index.d.ts).");
  }
  console.log(
    `props typed: ${missing.length} known gap(s), ${fresh.length} new, ${missingCommon.length} missing from CommonProps`,
  );
  return fresh.length || stale.length || missingCommon.length ? 1 : 0;
};

if (process.argv.includes("--selftest")) {
  selftest();
} else {
  process.exit(await main());
}
