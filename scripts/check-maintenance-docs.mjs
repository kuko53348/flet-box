// scripts/check-maintenance-docs.mjs
// Contract for the root maintenance docs: AGENTS.md and CONTRIBUTING.md must
// name what the code actually does.
//
// The bug this guards: the gates grew and the contract did not. AGENTS.md said
// "No lint/formatter/typecheck config exists" while `verify` ran a `types` gate
// over a root jsconfig.json, and five checkers in the `npm test` chain plus a
// whole diagnosis toolkit (`report`, `tools`, `mcp`) were named nowhere. That
// file is the entry point for an agent that has never seen this repository: a
// gate it does not know exists is a gate it will not run, and a sentence that
// denies a tool exists is worse than silence.
//
// So the inventory is read from the code, never copied into this file: the
// gates come from `GATE_ORDER`, the checkers from the `npm test` chain itself,
// the tools from the catalogue, the commands from the CLI's own dispatch. A new
// gate, checker or tool that the docs do not mention fails `npm test`.
//
// What is deliberately NOT checked: whether a path named in backticks exists.
// Measured against the real docs, that rule produced three false positives and
// zero defects — `scripts/sync-android-icons.mjs` is a file `flet-box create`
// writes in the *app*, and `bin/package.json` is a file the contract says must
// *not* exist. A rule whose findings are all noise is a rule an agent learns to
// skip, which is the silence this repository keeps finding in its own gates.
//
// Every rule is proven twice, in this file: the real docs must produce nothing,
// and a mutated copy of them must produce exactly that rule's code.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GATE_ORDER } from "../bin/commands/verify.js";
import { TOOLS } from "../bin/utils/toolkit.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), "utf8");

let failures = 0;
const check = (label, fn) => {
  try {
    fn();
    console.log(`✅ ${label}`);
  } catch (error) {
    failures += 1;
    console.log(`❌ ${label}\n     ${error.message}`);
  }
};
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

/* ------------------------------------------------- the inventory, from code */

const pkg = JSON.parse(read("package.json"));
const cli = read("bin/cli.js");

/** Every command the CLI really dispatches, aliases included. */
const DISPATCHED = new Set([...cli.matchAll(/case "([a-z0-9-]+)":/g)].map((m) => m[1]));

/** Every `node scripts/*.mjs` step of the test chain, in order. */
const CHECKERS = pkg.scripts.test
  .split("&&")
  .map((step) => step.trim())
  .map((step) => /^node (scripts\/[a-z0-9-]+\.mjs)$/.exec(step))
  .filter(Boolean)
  .map((m) => m[1]);

/** The base command of each catalogue entry: `flet-box check-api --props Text`
 *  is a claim about `flet-box check-api`, not about its arguments. */
const TOOL_COMMANDS = TOOLS.map((t) => t.cli.split(" ").slice(0, 2).join(" "));

/* ------------------------------------------------------------- the rules */

/**
 * @param {string} agents The text of AGENTS.md.
 * @param {string} contrib The text of CONTRIBUTING.md.
 * @returns {{code: string, message: string}[]}
 */
const findings = (agents, contrib) => {
  const out = [];
  const add = (code, message) => out.push({ code, message });

  for (const gate of GATE_ORDER) {
    if (!agents.includes(`\`${gate}\``))
      add("GATE_UNNAMED", `AGENTS.md never names the \`${gate}\` gate (GATE_ORDER in bin/commands/verify.js)`);
    if (!contrib.includes(`\`${gate}\``))
      add("GATE_UNNAMED", `CONTRIBUTING.md never names the \`${gate}\` gate`);
  }

  for (const checker of CHECKERS) {
    if (!agents.includes(checker))
      add("CHECKER_UNNAMED", `AGENTS.md never names ${checker}, which the \`npm test\` chain runs`);
  }

  for (const command of TOOL_COMMANDS) {
    if (!agents.includes(command))
      add("TOOL_UNNAMED", `AGENTS.md never names \`${command}\`, which bin/utils/toolkit.js catalogues`);
  }

  // Only the gate table: a script named in prose is a sentence, a row in the
  // table is an instruction to run it.
  const table = contrib.split("## Prove it twice")[0];
  for (const m of table.matchAll(/\| `npm run ([a-z][a-z0-9:]*)`/g)) {
    if (!pkg.scripts[m[1]])
      add("SCRIPT_MISSING", `CONTRIBUTING.md tells the reader to \`npm run ${m[1]}\`, which package.json does not declare`);
  }

  // A command is a claim when it is written as code. "the existing flet-box
  // import" is prose about an import statement, not a command — scoping to
  // code spans is what keeps that sentence from being reported.
  for (const [name, text] of [["AGENTS.md", agents], ["CONTRIBUTING.md", contrib]]) {
    for (const m of text.matchAll(/`flet-box ([a-z][a-z0-9-]*)[^`]*`/g)) {
      if (!DISPATCHED.has(m[1]))
        add("COMMAND_UNDISPATCHED", `${name} names \`flet-box ${m[1]}\`, which bin/cli.js does not dispatch`);
    }
  }

  return out;
};

/* ------------------------------------------- the real docs must be clean */

const agents = read("AGENTS.md");
const contrib = read("CONTRIBUTING.md");

check("the maintenance docs name every gate, checker, tool and command", () => {
  const found = findings(agents, contrib);
  assert(found.length === 0, found.map((f) => `${f.code}: ${f.message}`).join("\n     "));
});

check("the inventory is read from the code, not copied", () => {
  assert(GATE_ORDER.length >= 8, `GATE_ORDER: ${JSON.stringify(GATE_ORDER)}`);
  assert(CHECKERS.length >= 20, `only ${CHECKERS.length} checkers read from the test chain`);
  assert(TOOL_COMMANDS.length === TOOLS.length, "a catalogue entry has no command");
  assert(DISPATCHED.size > 0, "no dispatch cases read from bin/cli.js");
});

/* --------------------------------------- and every rule bites on a mutation */

const drop = (text, needle) => text.split(needle).join("");

const MUTATIONS = [
  ["GATE_UNNAMED", () => findings(drop(agents, "`format`"), contrib), "AGENTS.md"],
  ["GATE_UNNAMED", () => findings(agents, drop(contrib, "`surface`")), "CONTRIBUTING.md"],
  ["CHECKER_UNNAMED", () => findings(drop(agents, "scripts/check-format.mjs"), contrib), "AGENTS.md"],
  ["TOOL_UNNAMED", () => findings(drop(agents, "flet-box report"), contrib), "AGENTS.md"],
  ["SCRIPT_MISSING", () => findings(agents, contrib.replace("| `npm run metrics` |", "| `npm run nonexistent` |")), "CONTRIBUTING.md"],
  ["COMMAND_UNDISPATCHED", () => findings(agents + "\n- `flet-box invented` does nothing.\n", contrib), "AGENTS.md"],
];

for (const [code, run, where] of MUTATIONS) {
  check(`${code} bites when ${where} stops naming it`, () => {
    const found = run();
    assert(found.some((f) => f.code === code), `expected ${code}, got ${JSON.stringify(found.map((f) => f.code))}`);
  });
}

// The two false positives the path rule produced are recorded here as prose
// the guard must NOT report: a generated app's file and a forbidden one.
check("a generated path and a forbidden path are not findings", () => {
  const text = agents + "\n- `flet-box create` writes `scripts/sync-android-icons.mjs`; a stray `bin/package.json` would shadow resolution.\n";
  const found = findings(text, contrib);
  assert(found.length === 0, JSON.stringify(found));
});

if (failures) {
  console.log(`\ncheck-maintenance-docs: ${failures} failed`);
  process.exit(1);
}
console.log(`\ncheck-maintenance-docs: ${GATE_ORDER.length} gates, ${CHECKERS.length} checkers and ${TOOLS.length} tools are all named, and every rule bites`);
