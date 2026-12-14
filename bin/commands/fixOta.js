/**
 * @file bin/commands/fixOta.js
 * @description `flet-box fix ota` — force the project's OTA source to match
 *              its git repository.
 *
 * The case this exists for: the app was created before the repo existed
 * (`flet-box create` without `--repo`), so `fletbox.config.json` still holds
 * the scaffold placeholder (`TU-USUARIO/TU-REPO`). Bundling already derives
 * the real Pages URL from the git remote in that state, but the config file
 * itself is never corrected — it stays half-filled forever, and a bundle
 * built before the repo existed carries a loader that polls a host that
 * does not exist. This command closes that loop in one run:
 *
 *   1. Recognise the repo: the `origin` remote first (the repository the
 *      code actually lives in), then the `repository` field of package.json.
 *   2. Patch `fletbox.config.json`'s `update.url` when it is missing, still
 *      the placeholder, or a github.io address for a *different* repo. A
 *      custom (non-GitHub-Pages) URL is kept unless `--force` is given.
 *   3. Rebuild the bundle — regenerating `www/config.json` and the OTA
 *      loader with the recognised URL — and, when an `android/` project
 *      exists, sync it (`npm run android:sync`) so the next APK ships the
 *      fixed loader in its assets.
 *
 * It deliberately does NOT bump a version, commit, tag or push: publishing
 * is `flet-box release`'s job, and this command's job is to make the project
 * point at its own repo again. `--dry-run` reports the plan and writes
 * nothing. One honest limit, printed by the command itself: an APK already
 * installed with a loader pointing elsewhere cannot be healed over OTA
 * (the loader is native-shell code, not bundle code) — it needs one fresh
 * APK install; the web bundle and every future build are fixed by this run.
 */

import fs from "node:fs";
import path from "node:path";
import { c, banner, section } from "../utils/colors.js";
import {
  declaredUpdateUrl,
  getGitRemoteUrl,
  isPlaceholderUpdateUrl,
  parseGithubRepo,
} from "../utils/bundleConfig.js";
import { fletboxConfig } from "../utils/templates.js";
import { run } from "../utils/capacitor.js";
import { createBundle } from "./createBundle.js";

/** Normalizes an update URL for comparison: trimmed, one trailing slash. */
const withSlash = (url) => {
  if (typeof url !== "string" || !url.trim()) return null;
  const trimmed = url.trim();
  return trimmed.endsWith("/") ? trimmed : `${trimmed}/`;
};

/**
 * Whether a URL points at GitHub Pages (`<user>.github.io/...`). A stale one
 * of these names a different repo than the remote does, so fixing the remote
 * mismatch is a repair, not an override of a custom domain.
 *
 * @param {string | null} url
 * @returns {boolean}
 */
export const isGithubPagesUrl = (url) => {
  try {
    return new URL(url).hostname.endsWith(".github.io");
  } catch {
    return false;
  }
};

/**
 * Decides what `fix ota` does about the declared `update.url`, given the URL
 * derived from the repo. Pure, so every branch is unit-testable:
 *
 *   missing / placeholder / stale github.io  → patch (unless already equal)
 *   custom non-GitHub-Pages URL              → keep, unless `--force`
 *   already the derived URL                  → none
 *
 * @param {{declaredUrl: string | null, derivedUrl: string, force?: boolean}} input
 * @returns {{action: "patch" | "keep" | "none", reason: string}}
 */
export const planOtaFix = ({ declaredUrl, derivedUrl, force = false }) => {
  const declared = withSlash(declaredUrl);
  const derived = withSlash(derivedUrl);
  if (!declared) {
    return { action: "patch", reason: "fletbox.config.json declares no update.url" };
  }
  if (declared === derived) {
    return { action: "none", reason: "update.url already points at this repo" };
  }
  if (isPlaceholderUpdateUrl(declared)) {
    return { action: "patch", reason: "update.url is still the scaffold placeholder" };
  }
  if (force) {
    return { action: "patch", reason: "--force: overwriting the declared update.url" };
  }
  if (isGithubPagesUrl(declared)) {
    return { action: "patch", reason: "update.url points at a different repo's Pages site" };
  }
  return {
    action: "keep",
    reason: "update.url is a custom address — kept (pass --force to overwrite it)",
  };
};

/**
 * The OTA URL this repo implies, and where it was recognised from: the
 * `origin` remote first (the repo the code actually lives in now), then the
 * `repository` field of package.json. Returns null when neither names a
 * GitHub repository — there is nothing honest to patch from.
 *
 * @param {string} projectRoot
 * @returns {{url: string, source: string} | null}
 */
export const resolveOtaFixTarget = (projectRoot) => {
  const remote = parseGithubRepo(getGitRemoteUrl(projectRoot));
  if (remote) {
    return {
      url: `https://${remote.user}.github.io/${remote.repo}/`,
      source: "git remote origin",
    };
  }
  let repository = null;
  try {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(projectRoot, "package.json"), "utf8"),
    );
    repository = typeof pkg.repository === "string"
      ? pkg.repository
      : pkg.repository?.url || null;
  } catch {
    repository = null;
  }
  const fromPackage = parseGithubRepo(repository);
  if (fromPackage) {
    return {
      url: `https://${fromPackage.user}.github.io/${fromPackage.repo}/`,
      source: "package.json repository",
    };
  }
  return null;
};

/**
 * Entry point for `flet-box fix ota [--force] [--dry-run] [dir]`.
 *
 * @param {string[]} [argv=[]] - Flags plus an optional project directory
 *   (or `--root <dir>`, like `audit-fix`).
 * @param {{print?: (line: string) => void}} [io={}] - Output sink (tests).
 * @param {{rebuild?: boolean}} [options={}] - `rebuild: false` skips the
 *   bundle/Android rebuild (the checker exercises the config patch alone;
 *   the CLI always rebuilds).
 * @returns {Promise<{exitCode: number, changed: string[], url: string | null, action: string | null}>}
 */
export const fixOta = async(argv = [], io = {}, options = {}) => {
  const print = io.print || ((line) => console.log(line));
  const dryRun = argv.includes("--dry-run");
  const force = argv.includes("--force");
  const knownFlags = ["--dry-run", "--force", "--root", "--help"];
  const unknown = argv.filter(
    (arg) => arg.startsWith("-") && !knownFlags.includes(arg),
  );
  if (unknown.length) {
    print(c("red", `Unknown option for \`fix ota\`: ${unknown.join(", ")}. Supported: --force, --dry-run.`));
    return { exitCode: 1, changed: [], url: null, action: null };
  }
  const rootFlag = argv.indexOf("--root");
  const positional = argv.find(
    (arg, index) =>
      !arg.startsWith("-") && (rootFlag < 0 || index !== rootFlag + 1),
  );
  const root = path.resolve(
    rootFlag >= 0 && argv[rootFlag + 1]
      ? argv[rootFlag + 1]
      : positional || process.cwd(),
  );

  if (!fs.existsSync(path.join(root, "src", "app.js"))) {
    print(c("red", `✗ Not a FletBox project: no src/app.js under ${root}`));
    return { exitCode: 1, changed: [], url: null, action: null };
  }

  const target = resolveOtaFixTarget(root);
  if (!target) {
    print(c("red", "✗ No GitHub repository recognised for this project: no usable `origin` remote and no `repository` in package.json."));
    print(c("gray", "   Add one and rerun: git remote add origin https://github.com/<user>/<repo>.git"));
    return { exitCode: 1, changed: [], url: null, action: null };
  }

  const configPath = path.join(root, "fletbox.config.json");
  const declared = declaredUpdateUrl(root);
  const plan = planOtaFix({ declaredUrl: declared, derivedUrl: target.url, force });

  print(banner("🔧 FletBox fix ota", dryRun ? "dry run" : target.url));
  print(section("🌐", "OTA source", "#22d3ee"));
  print(`   recognised from ${c("cyan", target.source)}: ${c("brightCyan", target.url)}`);
  print(`   declared in fletbox.config.json: ${declared ? c("brightCyan", declared) : c("yellow", "(none)")}`);
  print(`   plan: ${c("brightGreen", plan.action)} — ${plan.reason}`);

  if (dryRun) {
    print(c("gray", "\nDry run: nothing written, nothing rebuilt."));
    return { exitCode: 0, changed: [], url: target.url, action: plan.action };
  }

  const changed = [];
  if (plan.action === "patch") {
    let config;
    if (fs.existsSync(configPath)) {
      try {
        config = JSON.parse(fs.readFileSync(configPath, "utf8"));
      } catch {
        print(c("red", `✗ ${configPath} is not valid JSON — fix it by hand; fix ota will not overwrite a file it cannot read.`));
        return { exitCode: 1, changed: [], url: target.url, action: plan.action };
      }
    } else {
      config = JSON.parse(fletboxConfig(target.url));
    }
    config.update = { ...(config.update || {}), url: target.url };
    fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, "utf8");
    changed.push("fletbox.config.json");
    print(`   ${c("brightGreen", "patched")} fletbox.config.json → ${c("brightCyan", target.url)}`);
  }

  if (options.rebuild === false) {
    return { exitCode: 0, changed, url: target.url, action: plan.action };
  }

  // Rebuild so www/config.json and the OTA loader carry the recognised URL
  // even when the config was already right (a stale bundle is the other
  // half of the bug). createBundle reads the project from the cwd.
  const previousCwd = process.cwd();
  try {
    process.chdir(root);
    await createBundle("www");
  } finally {
    process.chdir(previousCwd);
  }
  changed.push("www/");

  if (fs.existsSync(path.join(root, "android"))) {
    let pkg = {};
    try {
      pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
    } catch {
      pkg = {};
    }
    if (pkg.scripts?.["android:sync"]) {
      run("npm", ["run", "android:sync"], root, "Android synchronization");
      changed.push("android/ (assets synced)");
    } else {
      print(c("yellow", "   android/ exists but package.json has no android:sync script — run `npx cap sync android` yourself to refresh its assets."));
    }
  }

  print(section("ℹ️", "Next steps", "#f59e0b"));
  print("   · Publish this OTA: flet-box release --patch --push (the tag ships www/config.json).");
  print("   · An already-installed APK whose loader points elsewhere needs ONE fresh install —");
  print("     OTA cannot rewrite the loader inside an installed shell. New builds are fixed.");
  print(
    changed.length
      ? `\n${c("brightGreen", `${changed.length} step(s) applied`)} ${c("gray", "— review with git diff.")}`
      : c("gray", "\nNothing to patch — the OTA already points at this repo."),
  );
  return { exitCode: 0, changed, url: target.url, action: plan.action };
};

export default fixOta;
