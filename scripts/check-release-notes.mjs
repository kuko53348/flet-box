#!/usr/bin/env node
/**
 * Contract for the auto-generated OTA release notes
 * (`collectReleaseNotes` in `bin/utils/bundleConfig.js`): the update dialog
 * already renders `update.notes`; this proves the manifest fills it from git
 * history — meaningful commits since the previous `v*` tag, bookkeeping
 * filtered out — in both moments a real build happens: inside
 * `flet-box release` (version bumped, tag not yet created, range ends at
 * HEAD) and afterwards (range ends at the tag). A hand-written
 * `update.notes` always wins, and with no git history the notes stay empty
 * rather than inventing text.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { buildBundleConfig, collectReleaseNotes, humanizeCommitSubject, releaseNotesFromSubjects } =
  await import(path.join(repoRoot, "bin", "utils", "bundleConfig.js"));

const failures = [];
const fail = (message) => failures.push(message);

// Humanizing + filtering, both directions.
const humanCases = [
  ["feat(player): seek survives repaint", "Player — seek survives repaint"],
  ["fix: honor the download progress", "Honor the download progress"],
  ["Improve the local page grouping", "Improve the local page grouping"],
];
for (const [subject, want] of humanCases) {
  const got = humanizeCommitSubject(subject);
  if (got !== want) fail(`humanize("${subject}") = "${got}", want "${want}"`);
}
const filtered = releaseNotesFromSubjects([
  "chore(metrics): generation log for verify runs",
  "chore(release): v1.0.1",
  "Merge branch 'features'",
  "",
  "feat(local): group by folders",
]);
if (filtered !== "• Local — group by folders") {
  fail(`bookkeeping commits must be filtered out, got: ${JSON.stringify(filtered)}`);
}
const many = releaseNotesFromSubjects(
  Array.from({ length: 20 }, (_, i) => `feat: improvement ${i + 1}`),
);
const bulletCount = many.split("\n").length;
if (bulletCount !== 12) fail(`notes must cap at 12 bullets, got ${bulletCount}`);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fletbox-release-notes-"));
const git = (cwd, args) =>
  execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: "Test",
      GIT_AUTHOR_EMAIL: "test@example.invalid",
      GIT_COMMITTER_NAME: "Test",
      GIT_COMMITTER_EMAIL: "test@example.invalid",
    },
  });
const commit = (root, subject, file) => {
  fs.writeFileSync(path.join(root, file), `${subject}\n`);
  git(root, ["add", "."]);
  git(root, ["commit", "-qm", subject]);
};

try {
  const root = path.join(tmp, "app");
  fs.mkdirSync(path.join(root, "src"), { recursive: true });
  fs.writeFileSync(path.join(root, "src", "app.js"), "export {};\n");
  const writePkg = (version) =>
    fs.writeFileSync(
      path.join(root, "package.json"),
      JSON.stringify({ name: "notes-app", version, type: "module" }, null, 2),
    );
  const writeConfig = (notes) =>
    fs.writeFileSync(
      path.join(root, "fletbox.config.json"),
      JSON.stringify({ update: { url: "", notes } }, null, 2),
    );
  writePkg("1.0.0");
  writeConfig("");
  git(root, ["init", "-q"]);
  commit(root, "feat(seed): ancient shipped thing", "a.txt");
  git(root, ["tag", "v1.0.0"]);
  commit(root, "feat(player): seek survives repaint", "b.txt");
  commit(root, "chore(metrics): generation log", "c.txt");
  commit(root, "fix(downloads): honor the real progress", "d.txt");
  commit(root, "chore(release): v1.0.1", "e.txt");
  commit(root, "Improve the local page grouping", "f.txt");

  const expected = [
    "• Improve the local page grouping",
    "• Downloads — honor the real progress",
    "• Player — seek survives repaint",
  ].join("\n");

  // Inside `flet-box release`: version bumped, tag v1.0.1 not created yet.
  writePkg("1.0.1");
  const duringRelease = collectReleaseNotes(root);
  if (duringRelease !== expected) {
    fail(`pre-tag notes wrong:\n${duringRelease}\nwant:\n${expected}`);
  }

  // After tagging: the same range read backwards from the tag.
  git(root, ["tag", "v1.0.1"]);
  const afterTag = collectReleaseNotes(root);
  if (afterTag !== expected) {
    fail(`post-tag notes wrong:\n${afterTag}\nwant:\n${expected}`);
  }
  if (afterTag.includes("ancient shipped thing")) {
    fail("commits at or before the previous tag must not leak into the notes");
  }

  // The manifest: generated when empty, hand-written when present.
  const generated = buildBundleConfig({ projectRoot: root, bundleContent: "x" });
  if (generated.update.notes !== expected) {
    fail(`manifest should carry the generated notes, got: ${JSON.stringify(generated.update.notes)}`);
  }
  writeConfig("Hand-written release notes.");
  const manual = buildBundleConfig({ projectRoot: root, bundleContent: "x" });
  if (manual.update.notes !== "Hand-written release notes.") {
    fail("hand-written update.notes must win over generation");
  }

  // No git history at all: empty notes, never an invention.
  const bare = path.join(tmp, "bare");
  fs.mkdirSync(bare, { recursive: true });
  fs.writeFileSync(path.join(bare, "package.json"), JSON.stringify({ name: "bare", version: "1.0.0" }));
  if (collectReleaseNotes(bare) !== "") {
    fail("a directory that is not a git repo must yield empty notes");
  }

  // The dialog labels the block, and CI checks out the history the
  // generation reads (a depth-1 clone would silently produce no notes).
  const loader = fs.readFileSync(path.join(repoRoot, "bin", "ota", "loader.js"), "utf8");
  if (!loader.includes('"What\'s new"')) fail("the update dialog does not label the notes block");
  const templates = fs.readFileSync(path.join(repoRoot, "bin", "utils", "templates.js"), "utf8");
  if (!templates.includes("fetch-depth: 0")) {
    fail("the generated CI workflow does not check out full history for release notes");
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (failures.length) {
  console.error(`check-release-notes: ${failures.length} problem(s) with OTA release notes`);
  for (const failure of failures) console.error(`  · ${failure}`);
  process.exit(1);
}
console.log("check-release-notes: git commits since the previous tag become the update dialog's What's new");
