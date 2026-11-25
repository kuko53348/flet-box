/**
 * @file bin/commands/rag.js
 * @description `flet-box rag` — build, inspect and verify the local retrieval
 * index an assistant reads.
 *
 * The command is deliberately separate from `flet-box mcp`: this is the human
 * mouth (`build`, `query`, `verify`), the protocol server is the machine one.
 * Both call the same functions in `bin/utils/rag.js`, so what `query` prints is
 * exactly what the assistant receives.
 *
 * Nothing here is part of an app's runtime. `build` writes under `.fletbox/`,
 * which every generated project ignores; `query` reads and never writes.
 *
 * Node core only: this file ships inside every app `flet-box create` builds.
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { c, banner, section } from "../utils/colors.js";
import {
  CONFIG_PATH,
  INDEX_DIR,
  LOCK_PATH,
  buildIndex,
  frameworkFingerprint,
  initRag,
  loadConfig,
  ragStatus,
  search,
  snippetFor,
  verifyIndex,
} from "../utils/rag.js";

const APP_INCLUDE = ["src", "skills", "AGENTS.md", "README.md"];

/**
 * The project folder a command works on.
 *
 * @param {string[]} argv
 * @param {object} io
 * @returns {string}
 */
const resolveRoot = (argv, io) => {
  const index = argv.indexOf("--root");
  return path.resolve(index >= 0 && argv[index + 1] ? argv[index + 1] : io.root || process.cwd());
};

/**
 * Drop the flags (and the values they consume) from the positional words.
 *
 * @param {string[]} argv
 * @param {string[]} valueFlags
 * @returns {string[]}
 */
const positionals = (argv, valueFlags = ["--root", "--k", "--top"]) => {
  const out = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (valueFlags.includes(arg)) {
      i++;
      continue;
    }
    if (arg.startsWith("-")) continue;
    out.push(arg);
  }
  return out;
};

/**
 * @param {string[]} argv
 * @param {string} name
 * @returns {string|null}
 */
const flagValue = (argv, name) => {
  const index = argv.indexOf(name);
  return index >= 0 && argv[index + 1] ? argv[index + 1] : null;
};

/**
 * @param {number} bytes
 * @returns {string}
 */
const humanBytes = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/**
 * @param {number} value
 * @returns {string}
 */
const humanNumber = (value) => Number(value || 0).toLocaleString("en-US");

/**
 * `flet-box rag init` — add the configuration to an existing project.
 *
 * @param {string} root
 * @param {string[]} argv
 * @param {(line: string) => void} print
 * @returns {{exitCode: number}}
 */
const init = (root, argv, print) => {
  const app = argv.includes("--app");
  const result = initRag(root, {
    include: app ? APP_INCLUDE : undefined,
    framework: frameworkFingerprint(),
  });
  const relative = path.relative(root, result.configPath) || CONFIG_PATH;
  if (result.created) {
    print(`${c("green", "✅")} RAG configuration written: ${relative}`);
    print(`   ${c("gray", `include: ${result.config.include.join(", ")}`)}`);
  } else {
    print(`${c("green", "✅")} RAG configuration already exists: ${relative} ${c("gray", "(left untouched)")}`);
  }
  if (result.config.framework) {
    print(
      `   ${c("gray", `framework: ${result.config.framework.version}${result.config.framework.apiHash ? ` · ${result.config.framework.apiHash.slice(0, 19)}…` : ""}`)}`,
    );
  }
  if (result.gitignore.length) print(`   ${c("gray", `git-ignored: ${result.gitignore.join(", ")}`)}`);
  print(`   ${c("gray", "next:")} ${c("brightCyan", "flet-box rag build")}`);
  return { exitCode: 0 };
};

/**
 * `flet-box rag build` — extract, rank and write the index.
 *
 * @param {string} root
 * @param {string[]} argv
 * @param {(line: string) => void} print
 * @returns {{exitCode: number}}
 */
const build = (root, argv, print) => {
  try {
    const summary = buildIndex(root, { config: loadConfig(root) });
    if (argv.includes("--json")) {
      print(JSON.stringify(summary, null, 2));
      return { exitCode: 0 };
    }
    const kinds = Object.entries(summary.byKind)
      .sort((a, b) => b[1] - a[1])
      .map(([kind, count]) => `${humanNumber(count)} ${kind}`)
      .join(" · ");
    print(banner("🧠 RAG index", "local material · never in git, never in the bundle"));
    print(`  ${c("green", "✅")} Indexed ${humanNumber(summary.files)} file(s), ${humanBytes(summary.bytes)}`);
    print(`  ${c("gray", `   ${humanNumber(summary.chunkCount)} chunks${kinds ? ` — ${kinds}` : ""}`)}`);
    print(`  ${c("gray", `   ${INDEX_DIR}/index.json (${humanBytes(summary.bytesWritten)})`)}`);
    print(`  ${c("gray", `   ${LOCK_PATH} — the small file a project commits for \`rag verify\``)}`);
    print(`  ${c("gray", `   ${summary.durationMs} ms`)}`);
    return { exitCode: 0 };
  } catch (error) {
    print(`${c("red", "❌ RAG build failed:")} ${error.message}`);
    print(
      c(
        "gray",
        "   A partial or empty index is never written. Fix the sources, or point `include` at the folders that exist.",
      ),
    );
    return { exitCode: 1 };
  }
};

/**
 * `flet-box rag verify` — exit 1 when the lock is older than the sources.
 *
 * @param {string} root
 * @param {string[]} argv
 * @param {(line: string) => void} print
 * @returns {{exitCode: number}}
 */
const verify = (root, argv, print) => {
  const result = verifyIndex(root);
  if (argv.includes("--json")) {
    print(JSON.stringify(result, null, 2));
    return { exitCode: result.ok ? 0 : 1 };
  }
  if (result.ok) {
    const chunks = result.lock?.chunkCount ? `${humanNumber(result.lock.chunkCount)} chunk(s)` : "configured";
    print(`${c("green", "✅")} RAG is current — ${chunks}`);
    if (result.indexState === "missing") {
      print(
        c(
          "gray",
          `   The index is not built (it is git-ignored). Sources match the lock; run \`flet-box rag build\` to query.`,
        ),
      );
    }
    return { exitCode: 0 };
  }

  print(`${c("red", "❌ RAG is stale")}`);
  for (const reason of result.reasons) print(`  ${c("red", "·")} ${reason}`);
  for (const [label, list] of [
    ["added", result.added],
    ["changed", result.changed],
    ["removed", result.removed],
  ]) {
    if (!list.length) continue;
    const shown = list.slice(0, 8).join(", ");
    const more = list.length > 8 ? ` … +${list.length - 8}` : "";
    print(`  ${c("gray", `${label}: ${shown}${more}`)}`);
  }
  print(`  ${c("gray", "rebuild:")} ${c("brightCyan", "flet-box rag build")}`);
  return { exitCode: 1 };
};

/**
 * `flet-box rag query` — show exactly what an assistant would retrieve.
 *
 * @param {string} root
 * @param {string[]} argv
 * @param {(line: string) => void} print
 * @returns {{exitCode: number}}
 */
const query = (root, argv, print) => {
  const words = positionals(argv);
  const text = words.join(" ").trim();
  if (!text) {
    print(c("red", "❌ A query is required"));
    print(c("gray", '   Usage: flet-box rag query "Chip onPress" [--k 8] [--app-only]'));
    return { exitCode: 1 };
  }
  const k = Number(flagValue(argv, "--k") || flagValue(argv, "--top") || 8);
  const appOnly = argv.includes("--app-only");
  const hits = search(root, text, { k, appOnly });

  if (argv.includes("--json")) {
    print(JSON.stringify({ query: text, appOnly, results: hits }, null, 2));
    return { exitCode: 0 };
  }

  print(banner("🔎 RAG query", `${text} · ${hits.length} match(es)`));
  if (!hits.length) {
    print(c("gray", "  Nothing matched. Try fewer words, or build the index first: flet-box rag build"));
    return { exitCode: 0 };
  }
  hits.forEach((hit, index) => {
    const where = `${hit.path}:${hit.startLine || 0}${hit.endLine && hit.endLine !== hit.startLine ? `-${hit.endLine}` : ""}`;
    const label = hit.symbol || hit.heading || hit.kind;
    const scope = hit.scope === "framework" ? c("gray", " · framework") : "";
    print("");
    print(
      `  ${c("brightCyan", String(index + 1).padStart(2, " "))}. ${c("bold", label)} ${c("gray", where)}${scope} ${c("dim", `· ${hit.score.toFixed(2)}`)}`,
    );
    print(`      ${c("gray", snippetFor(hit, text, 280))}`);
  });
  return { exitCode: 0 };
};

/**
 * `flet-box rag status` — what exists, without building anything.
 *
 * @param {string} root
 * @param {string[]} argv
 * @param {(line: string) => void} print
 * @returns {{exitCode: number}}
 */
const status = (root, argv, print) => {
  const state = ragStatus(root);
  if (argv.includes("--json")) {
    print(JSON.stringify(state, null, 2));
    return { exitCode: 0 };
  }
  print(banner("🧠 RAG status", path.basename(root)));
  print(
    `  ${c("gray", "config:")} ${state.configured ? c("green", CONFIG_PATH) : c("yellow", `${CONFIG_PATH} (missing — run flet-box rag init)`)}`,
  );
  print(`  ${c("gray", "include:")} ${state.config.include.join(", ")}`);
  if (state.config.framework) {
    print(
      `  ${c("gray", "framework:")} ${state.config.framework.version}${state.config.framework.apiHash ? c("gray", ` · ${state.config.framework.apiHash.slice(0, 19)}…`) : ""}`,
    );
  }
  if (state.lock) {
    print(
      `  ${c("gray", "lock:")} ${humanNumber(state.lock.chunkCount)} chunk(s) · ${humanNumber(state.lock.files)} file(s) · built ${state.lock.builtAt}`,
    );
  } else {
    print(`  ${c("gray", "lock:")} ${c("yellow", `${LOCK_PATH} (missing — run flet-box rag build)`)}`);
  }
  print(
    `  ${c("gray", "index:")} ${
      state.index.exists
        ? `${c("green", `${INDEX_DIR}/index.json`)} · ${humanBytes(state.index.bytes)}`
        : c("gray", "not built (git-ignored; `rag query` falls back to an in-memory scan)")
    }`,
  );
  return { exitCode: 0 };
};

/**
 * `flet-box rag sync` — clone/pull FletBox framework from GitHub into the
 * project's git-ignored RAG area so AI agents can read real docs/source.
 *
 * @param {string} root
 * @param {string[]} argv
 * @param {(line: string) => void} print
 * @returns {{exitCode: number}}
 */
const sync = (root, argv, print) => {
  const gitUrl = flagValue(argv, "--git") || "https://github.com/kuko53348/flet-box.git";
  const localSrc = flagValue(argv, "--local");
  const ragDir = path.join(root, INDEX_DIR);
  const repoDir = path.join(ragDir, "flet-box");
  fs.mkdirSync(ragDir, { recursive: true });

  let source = repoDir;
  let commit = "";
  try {
    if (localSrc) {
      source = path.resolve(localSrc);
      if (!fs.existsSync(source)) {
        print(`${c("red", "❌ Local source not found:")} ${source}`);
        return { exitCode: 1 };
      }
    } else if (fs.existsSync(path.join(repoDir, ".git"))) {
      print(c("gray", "📥 Updating FletBox RAG source from GitHub..."));
      execFileSync("git", ["-C", repoDir, "remote", "set-url", "origin", gitUrl], { stdio: "ignore" });
      execFileSync("git", ["-C", repoDir, "fetch", "--depth", "1", "origin"], { stdio: "inherit" });
      execFileSync("git", ["-C", repoDir, "reset", "--hard", "FETCH_HEAD"], { stdio: "inherit" });
    } else {
      print(c("gray", "📥 Cloning FletBox RAG source from GitHub..."));
      fs.rmSync(repoDir, { recursive: true, force: true });
      execFileSync("git", ["clone", "--depth", "1", gitUrl, repoDir], { stdio: "inherit" });
    }
    if (fs.existsSync(path.join(source, ".git"))) {
      commit = execFileSync("git", ["-C", source, "rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
    }
  } catch (error) {
    print(`${c("red", "❌ RAG sync failed:")} ${error.message}`);
    return { exitCode: 1 };
  }

  // Ensure project has rag config and gitignore.
  const initResult = initRag(root, {});
  const gitignoreFile = path.join(root, ".gitignore");
  let gitignoreText = "";
  try { gitignoreText = fs.readFileSync(gitignoreFile, "utf8"); } catch {}
  const giLines = gitignoreText.split(/\r?\n/).map((l) => l.trim());
  if (!giLines.includes(".fletbox/rag/") && !giLines.includes(".fletbox/") && !giLines.includes(".fletbox/**")) {
    const next = gitignoreText && !gitignoreText.endsWith("\n") ? `${gitignoreText}\n` : gitignoreText;
    fs.writeFileSync(gitignoreFile, `${next}.fletbox/rag/\n`, "utf8");
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    source: localSrc ? "local" : "github",
    gitUrl,
    commit,
    path: path.relative(root, source),
  };
  fs.mkdirSync(ragDir, { recursive: true });
  fs.writeFileSync(path.join(ragDir, "sync-manifest.json"), JSON.stringify(manifest, null, 2));

  if (argv.includes("--json")) {
    print(JSON.stringify(manifest, null, 2));
    return { exitCode: 0 };
  }

  print(banner("🧠 RAG sync", "framework source ready for AI agents"));
  print(`  ${c("green", "✅")} Source: ${c("gray", path.relative(root, source) || source)}`);
  if (commit) print(`  ${c("gray", "   commit:")} ${commit}`);
  print(`  ${c("gray", "   gitignore:")} .fletbox/rag/`);
  if (initResult.created) print(`  ${c("gray", "   config:")} ${CONFIG_PATH} created`);
  print(`  ${c("gray", "   next:")} ${c("brightCyan", "flet-box rag build")} ${c("gray", "(optional, for indexed queries)")}`);
  return { exitCode: 0 };
};

/**
 * The `flet-box rag` command.
 *
 * @param {string[]} argv Flags after the command name.
 * @param {{print?: (line: string) => void, root?: string}} [io]
 * @returns {Promise<{exitCode: number}>}
 */
export const rag = async(argv = [], io = {}) => {
  const print = io.print ?? ((line) => console.log(line));
  const action = argv[0] || "";
  const rest = argv.slice(1);
  const root = resolveRoot(argv, io);

  switch (action) {
    case "init":
      return init(root, rest, print);
    case "sync":
    case "update":
      return sync(root, rest, print);
    case "build":
    case "rebuild":
      return build(root, rest, print);
    case "verify":
      return verify(root, rest, print);
    case "query":
    case "search":
      return query(root, rest, print);
    case "status":
    case "info":
      return status(root, rest, print);
    default:
      print(banner("🧠 FletBox RAG", "local retrieval material for an assistant"));
      print(`  ${c("brightCyan", "init")}    ${c("gray", "add .fletbox/rag.json to a project (idempotent)")}`);
      print(`  ${c("brightCyan", "sync")}    ${c("gray", "clone/pull FletBox from GitHub into .fletbox/rag/flet-box")}`);
      print(`  ${c("brightCyan", "build")}   ${c("gray", "extract, rank and write .fletbox/rag/ (git-ignored)")}`);
      print(`  ${c("brightCyan", "verify")}  ${c("gray", "exit 1 when the lock is older than the sources")}`);
      print(`  ${c("brightCyan", "query")}   ${c("gray", 'what the assistant would retrieve: rag query "…"')}`);
      print(`  ${c("brightCyan", "status")}  ${c("gray", "what exists, without building")}`);
      print("");
      print(section("•", "served to an assistant", "#67e8f9"));
      print(`  ${c("gray", "flet-box mcp")} ${c("gray", "→ the same index as a read-only tool over stdio")}`);
      return { exitCode: 0 };
  }
};

export default rag;
