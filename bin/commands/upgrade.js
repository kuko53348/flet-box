// bin/commands/upgrade.js
// Upgrades flet-box inside an app: install the latest, then run the app's own
// follow-ups (the codemod that renames props and the API dump the agent reads).
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { c } from "../utils/colors.js";

/**
 * What an upgrade of this app would do, read from its manifest.
 *
 * @param {string} [root]
 * @returns {{ declared: string|null, steps: Array<{ command: string, args: string[], label: string }>, reason: string|null }}
 */
export const planUpgrade = (root = process.cwd()) => {
  const manifestPath = path.join(root, "package.json");
  if (!fs.existsSync(manifestPath)) return { declared: null, steps: [], reason: "no package.json here" };
  let manifest = {};
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch (error) {
    return { declared: null, steps: [], reason: "package.json does not parse: " + error.message };
  }
  const declared =
    manifest.dependencies?.["flet-box"] ?? manifest.devDependencies?.["flet-box"] ?? null;
  const scripts = manifest.scripts || {};
  const steps = [
    { command: "npm", args: ["install", "flet-box@latest"], label: "npm install flet-box@latest" },
  ];
  // The app's own scripts, in the order that matters: rename first, dump after.
  if (scripts.fix) steps.push({ command: "npm", args: ["run", "fix"], label: "npm run fix" });
  if (scripts.api) steps.push({ command: "npm", args: ["run", "api"], label: "npm run api" });
  return { declared, steps, reason: null };
};

/**
 * `flet-box upgrade [--dry-run] [--root <dir>]`
 *
 * @param {string[]} [argv]
 * @param {{ print?: Function, exec?: Function }} [io] - `exec` is stubbed by tests.
 * @returns {Promise<{ exitCode: number }>}
 */
export const upgrade = async (argv = [], io = {}) => {
  const print = io.print ?? ((line) => console.log(line));
  const exec =
    io.exec ??
    ((command, args) => spawnSync(command, args, { stdio: "inherit" }));
  const rootIndex = argv.indexOf("--root");
  const root = path.resolve(
    rootIndex >= 0 && argv[rootIndex + 1] ? argv[rootIndex + 1] : process.cwd(),
  );
  const plan = planUpgrade(root);
  if (plan.reason) {
    print(c("red", `❌ ${plan.reason}`));
    return { exitCode: 1 };
  }
  if (!plan.declared) {
    print(c("red", "❌ flet-box is not a dependency of this app"));
    return { exitCode: 1 };
  }
  print(c("gray", `flet-box ${plan.declared} → latest`));
  for (const step of plan.steps) print(c("gray", `  ${step.label}`));
  if (argv.includes("--dry-run")) return { exitCode: 0 };
  for (const step of plan.steps) {
    const result = exec(step.command, step.args);
    if (result && typeof result.status === "number" && result.status !== 0) {
      return { exitCode: result.status };
    }
  }
  return { exitCode: 0 };
};
