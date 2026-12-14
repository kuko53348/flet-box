#!/usr/bin/env node
/**
 * Contract for `flet-box fix ota` (`bin/commands/fixOta.js`): a project
 * created before its repo existed keeps the scaffold placeholder in
 * `fletbox.config.json` forever; bundling derives around it but never
 * corrects the file. This command recognises the repo from git and patches
 * the declared URL — placeholder, missing, or another repo's Pages site —
 * while respecting a custom domain unless `--force` says otherwise.
 *
 * Every branch is proven twice (patch when it must, keep/none when it must
 * not), including the refusals: no repository recognised, and a config file
 * that is not valid JSON, both leave every byte untouched.
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { fixOta, isGithubPagesUrl, planOtaFix, resolveOtaFixTarget } = await import(
  path.join(repoRoot, "bin", "commands", "fixOta.js")
);
const { OTA_PLACEHOLDER_URL, fletboxConfig } = await import(
  path.join(repoRoot, "bin", "utils", "templates.js")
);

const failures = [];
const fail = (message) => failures.push(message);
const TARGET = "https://kuko53348.github.io/box-music/";

const planCases = [
  [{ declaredUrl: null, derivedUrl: TARGET }, "patch", "no update.url"],
  [{ declaredUrl: OTA_PLACEHOLDER_URL, derivedUrl: TARGET }, "patch", "placeholder"],
  [{ declaredUrl: TARGET, derivedUrl: TARGET }, "none", "already"],
  [{ declaredUrl: TARGET.replace(/\/$/, ""), derivedUrl: TARGET }, "none", "already"],
  [{ declaredUrl: "https://otra.github.io/otra-app/", derivedUrl: TARGET }, "patch", "different repo"],
  [{ declaredUrl: "https://updates.example.com/app/", derivedUrl: TARGET }, "keep", "custom"],
  [{ declaredUrl: "https://updates.example.com/app/", derivedUrl: TARGET, force: true }, "patch", "--force"],
];
for (const [input, action, needle] of planCases) {
  const plan = planOtaFix(input);
  if (plan.action !== action || !plan.reason.includes(needle)) {
    fail(`plan ${JSON.stringify(input)} → ${plan.action} (${plan.reason}), expected ${action} containing "${needle}"`);
  }
}
if (!isGithubPagesUrl("https://user.github.io/repo/")) fail("a github.io URL should be recognised as Pages");
if (isGithubPagesUrl("https://updates.example.com/app/")) fail("a custom domain must not read as Pages");
if (isGithubPagesUrl("not a url")) fail("garbage must not read as Pages");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fletbox-ota-fix-"));
const git = (cwd, args) => execFileSync("git", args, { cwd, stdio: "ignore" });
const makeProject = (name, { declaredUrl, remote = null, repository = null, rawConfig = null }) => {
  const root = path.join(tmp, name);
  fs.mkdirSync(path.join(root, "src"), { recursive: true });
  fs.writeFileSync(path.join(root, "src", "app.js"), "export {};\n");
  const pkg = { name, version: "1.0.0" };
  if (repository) pkg.repository = repository;
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify(pkg, null, 2));
  if (rawConfig !== null) fs.writeFileSync(path.join(root, "fletbox.config.json"), rawConfig);
  else if (declaredUrl !== undefined) fs.writeFileSync(path.join(root, "fletbox.config.json"), fletboxConfig(declaredUrl));
  git(root, ["init", "-q"]);
  if (remote) git(root, ["remote", "add", "origin", remote]);
  return root;
};
const readConfig = (root) => JSON.parse(fs.readFileSync(path.join(root, "fletbox.config.json"), "utf8"));
const runFix = async(root, extra = []) => {
  const lines = [];
  const result = await fixOta([...extra, "--root", root], { print: (line) => lines.push(line) }, { rebuild: false });
  return { ...result, lines };
};

try {
  // Recognition: remote wins and keeps the owner's spelling; the package
  // repository field is the fallback; neither means null, never a guess.
  const sshProject = makeProject("ssh", {
    declaredUrl: OTA_PLACEHOLDER_URL,
    remote: "git@github.com:User/My-App.git",
  });
  const fromRemote = resolveOtaFixTarget(sshProject);
  if (fromRemote?.url !== "https://User.github.io/My-App/" || fromRemote.source !== "git remote origin") {
    fail(`ssh remote should derive its Pages URL, got ${JSON.stringify(fromRemote)}`);
  }
  const pkgProject = makeProject("pkg", {
    declaredUrl: OTA_PLACEHOLDER_URL,
    repository: "https://github.com/pkguser/pkgrepo.git",
  });
  if (resolveOtaFixTarget(pkgProject)?.source !== "package.json repository") {
    fail("package.json repository should be the fallback source");
  }
  const bareProject = makeProject("bare", { declaredUrl: OTA_PLACEHOLDER_URL });
  if (resolveOtaFixTarget(bareProject) !== null) fail("no remote and no repository must resolve to null");

  // The headline case: placeholder + real remote -> patched, other fields kept.
  const fixable = makeProject("fixable", {
    declaredUrl: OTA_PLACEHOLDER_URL,
    remote: "https://github.com/kuko53348/box-music.git",
  });
  const patched = await runFix(fixable);
  const patchedConfig = readConfig(fixable);
  if (patched.exitCode !== 0 || patched.action !== "patch") fail(`placeholder should patch, got ${JSON.stringify(patched)}`);
  if (patchedConfig.update?.url !== TARGET) fail(`patched url should be ${TARGET}, got ${patchedConfig.update?.url}`);
  if (patchedConfig.update?.mode !== "prompt") fail("patching must preserve the rest of fletbox.config.json");
  if (!patched.lines.join("\n").includes("patched")) fail("the patch should be reported, not silent");

  // A custom domain is a decision: kept byte-for-byte unless --force.
  const custom = makeProject("custom", {
    declaredUrl: "https://updates.example.com/app/",
    remote: "https://github.com/kuko53348/box-music.git",
  });
  const before = fs.readFileSync(path.join(custom, "fletbox.config.json"), "utf8");
  const kept = await runFix(custom);
  if (kept.action !== "keep") fail(`custom domain should be kept, got ${kept.action}`);
  if (fs.readFileSync(path.join(custom, "fletbox.config.json"), "utf8") !== before) {
    fail("keeping a custom domain must not rewrite the file at all");
  }
  const forced = await runFix(custom, ["--force"]);
  if (forced.action !== "patch" || readConfig(custom).update.url !== TARGET) {
    fail("--force should overwrite the custom domain with the repo URL");
  }

  // Dry run reports and writes nothing; no repo and broken JSON refuse and
  // leave the file exactly as it was.
  const dry = makeProject("dry", {
    declaredUrl: OTA_PLACEHOLDER_URL,
    remote: "https://github.com/kuko53348/box-music.git",
  });
  const dryBefore = fs.readFileSync(path.join(dry, "fletbox.config.json"), "utf8");
  const dryResult = await runFix(dry, ["--dry-run"]);
  if (dryResult.action !== "patch") fail("dry run should still compute the patch plan");
  if (fs.readFileSync(path.join(dry, "fletbox.config.json"), "utf8") !== dryBefore) {
    fail("dry run must not write");
  }
  const refused = await runFix(bareProject);
  if (refused.exitCode !== 1) fail("a project with no recognised repo must refuse (exit 1)");
  if (readConfig(bareProject).update.url !== OTA_PLACEHOLDER_URL) {
    fail("refusing must leave the placeholder untouched, not invent an address");
  }
  const broken = makeProject("broken", {
    rawConfig: "{ not json",
    remote: "https://github.com/kuko53348/box-music.git",
  });
  const brokenResult = await runFix(broken);
  if (brokenResult.exitCode !== 1) fail("invalid JSON config must refuse (exit 1)");
  if (fs.readFileSync(path.join(broken, "fletbox.config.json"), "utf8") !== "{ not json") {
    fail("invalid JSON config must not be overwritten");
  }

  // Missing config file: created from the recognised URL with template defaults.
  const missing = makeProject("missing", {
    declaredUrl: undefined,
    remote: "https://github.com/kuko53348/box-music.git",
  });
  const created = await runFix(missing);
  const createdConfig = readConfig(missing);
  if (created.action !== "patch" || createdConfig.update?.url !== TARGET || createdConfig.update?.mode !== "prompt") {
    fail(`missing config should be created patched with defaults, got ${JSON.stringify(createdConfig)}`);
  }

  // Through the real CLI: `fix ota` dispatches, `--help` teaches it, an
  // unknown subcommand refuses.
  const cli = path.join(repoRoot, "bin", "cli.js");
  const dryCli = spawnSync(process.execPath, [cli, "fix", "ota", "--dry-run"], {
    cwd: dry,
    encoding: "utf8",
    timeout: 60000,
  });
  if (dryCli.status !== 0 || !dryCli.stdout.includes("dry run") || !dryCli.stdout.includes(TARGET)) {
    fail(`CLI fix ota --dry-run should succeed and name the target, got status ${dryCli.status}`);
  }
  if (fs.readFileSync(path.join(dry, "fletbox.config.json"), "utf8") !== dryBefore) {
    fail("CLI dry run must not write");
  }
  const bogus = spawnSync(process.execPath, [cli, "fix", "bogus"], {
    cwd: dry,
    encoding: "utf8",
    timeout: 60000,
  });
  if (bogus.status !== 1) fail(`fix bogus should refuse with exit 1, got ${bogus.status}`);
  const help = spawnSync(process.execPath, [cli, "--help"], {
    cwd: repoRoot,
    encoding: "utf8",
    timeout: 60000,
  });
  for (const needle of ["fix ota", "fix ota --force", "fix ota --dry-run"]) {
    if (!String(help.stdout).includes(needle)) fail(`--help does not mention ${needle}`);
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (failures.length) {
  console.error(`check-ota-fix: ${failures.length} problem(s) with fix ota`);
  for (const failure of failures) console.error(`  · ${failure}`);
  process.exit(1);
}
console.log("check-ota-fix: repo recognised from git, placeholder patched, custom domains kept unless --force");
