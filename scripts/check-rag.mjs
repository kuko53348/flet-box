#!/usr/bin/env node
/**
 * @file scripts/check-rag.mjs
 * @description The retrieval index's own control: it must stay generic, fail
 * loudly, and never become a runtime dependency.
 *
 * Four properties are asserted, not promised:
 *
 *   • shape, not names — the extractor reads declarations and headings, so
 *     renaming every symbol in the fixture changes the output and never the
 *     code. That is what "any version" means here.
 *   • a loud failure — a `.ts` file with no declaration exits 1 instead of
 *     producing an empty corpus that looks like success.
 *   • a lock that bites — a changed source makes `verify` fail, and a rebuild
 *     makes it pass; the index may be absent (it is git-ignored) without
 *     turning a current lock into a false failure.
 *   • material, not a dependency — nothing under `src/` imports the RAG, and
 *     the repository ignores the generated tree.
 *
 * Run with:
 *
 *   node scripts/check-rag.mjs
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildIndex,
  buildIndexData,
  initRag,
  loadIndex,
  queryIndex,
  search,
  verifyIndex,
} from "../bin/utils/rag.js";

const framework = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "fletbox-rag-"));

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

const write = (root, rel, body) => {
  const target = path.join(root, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, body, "utf8");
  return target;
};

const walk = (root) => {
  const files = [];
  const visit = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (entry.isFile()) files.push(full);
    }
  };
  visit(root);
  return files;
};

/* --------------------------------------------------------------- the fixture */

const app = path.join(scratch, "app");
const dts = (first, second) => `declare module "probe" {
  export interface ${first} {
    label?: string;
    onPress?: () => void;
  }
  export function ${second}(value?: ${first}): ${first};
}
`;
const markdown = "# Probe guide\n\n## Press\n\nonPress fires from the body.\n\n## Layout\n\nA column stacks children.\n";

write(app, "src/index.d.ts", dts("Alpha", "gamma"));
write(app, "src/gamma.js", "/** Builds a gamma value. */\nexport const gamma = (props = {}) => ({ ...props });\n");
write(app, "docs/guide.md", markdown);

/* -------------------------------------------------------------------- checks */

check("extraction reads shapes, not framework names", () => {
  const { index } = buildIndexData(app);
  const symbols = index.docs.map((doc) => doc.symbol).filter(Boolean);
  assert(symbols.includes("Alpha"), `the interface was not extracted: ${symbols.join(", ")}`);
  assert(symbols.includes("gamma"), "the function was not extracted");
  assert(
    index.docs.some((doc) => doc.kind === "doc" && doc.heading === "Press"),
    "the Markdown heading was not a section",
  );
  assert(index.chunkCount >= 4, `too few chunks: ${index.chunkCount}`);
});

check("a renamed surface changes the output and not the extractor", () => {
  write(app, "src/index.d.ts", dts("Omega", "epsilon"));
  const { index } = buildIndexData(app);
  const symbols = index.docs.map((doc) => doc.symbol).filter(Boolean);
  assert(symbols.includes("Omega"), "the renamed interface is missing");
  assert(!symbols.includes("Alpha"), "the old interface survived the rename");
  assert(symbols.includes("epsilon"), "the renamed function is missing");
  write(app, "src/index.d.ts", dts("Alpha", "gamma")); // restore for later checks
});

check("a declaration file with no declaration fails loudly", () => {
  const broken = path.join(scratch, "broken");
  write(broken, "src/index.d.ts", "this is prose, not a declaration\n");
  let threw = false;
  try {
    buildIndexData(broken);
  } catch (error) {
    threw = /0 declarations/.test(error.message);
  }
  assert(threw, "an empty corpus was accepted as a successful build");
});

check("BM25 ranks the declaration above prose for its own symbol", () => {
  const { index } = buildIndexData(app);
  const hits = queryIndex(index, "Alpha onPress", { k: 5 });
  assert(hits.length, "the query returned nothing");
  assert(hits.some((hit) => hit.text.includes("onPress")), "no hit carried the term");
  assert(hits[0].symbol === "Alpha", `prose outranked the declaration: ${hits[0].path}`);
  assert(hits.some((hit) => hit.kind === "doc"), "the prose was dropped entirely");
});

check("the lock notices a changed source, and a rebuild clears it", () => {
  initRag(app);
  buildIndex(app);
  let result = verifyIndex(app);
  assert(result.ok, `a fresh build is already stale: ${result.reasons.join("; ")}`);

  write(app, "docs/guide.md", `${markdown}\nAn extra line.\n`);
  result = verifyIndex(app);
  assert(!result.ok, "a changed source did not fail verification");
  assert(result.changed.includes("docs/guide.md"), "the changed file was not named");

  buildIndex(app);
  assert(verifyIndex(app).ok, "the rebuild did not clear the lock");
});

check("a missing index does not turn (git-ignored) material into a failure", () => {
  fs.rmSync(path.join(app, ".fletbox/rag/index.json"));
  const result = verifyIndex(app);
  assert(result.ok, "the missing index made a current lock fail");
  assert(result.indexState === "missing", `unexpected index state: ${result.indexState}`);
  const hits = search(app, "onPress", { k: 3, appOnly: true });
  assert(hits.length, "the in-memory fallback returned nothing");
});

check("init is idempotent and ignores the generated index", () => {
  const other = path.join(scratch, "other");
  fs.mkdirSync(other, { recursive: true });
  const first = initRag(other);
  const second = initRag(other);
  assert(first.created === true && second.created === false, "init rewrote an existing config");
  assert(first.gitignore.includes(".fletbox/rag/"), "the generated index is not git-ignored");
});

check("the runtime never imports the index", () => {
  const offenders = walk(path.join(framework, "src"))
    .filter((file) => /\.(js|mjs)$/.test(file))
    .filter((file) => /(?:bin\/utils\/rag|bin\/commands\/rag|utils\/rag)/.test(fs.readFileSync(file, "utf8")));
  assert(!offenders.length, `src/ imports the RAG: ${offenders.join(", ")}`);
  const ignore = fs.readFileSync(path.join(framework, ".gitignore"), "utf8");
  assert(
    ignore.split(/\r?\n/).some((line) => line.trim() === ".fletbox/" || line.trim() === ".fletbox/rag/"),
    "the repository does not ignore .fletbox/",
  );
});

fs.rmSync(scratch, { recursive: true, force: true });

console.log(`\ncheck-rag: ${failures ? `${failures} failed` : "generic, loud, locked and out of the runtime"}`);
process.exitCode = failures ? 1 : 0;
