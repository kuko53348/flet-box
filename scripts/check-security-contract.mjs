#!/usr/bin/env node
/**
 * @file check-security-contract.mjs
 * @description
 * Contract for FletBox's escaping surfaces, sanitizer, Trusted Types sink and
 * CSP helper.
 *
 * The framework writes HTML strings in a few places (MARKDOWN, code viewers,
 * the error placeholder). Each one is a boundary: this gate stops a new raw
 * `innerHTML` write from appearing, proves the URL policy and sanitizer strip
 * the dangerous shapes, and proves the CSP helper can produce a safe policy.
 *
 * Running: node scripts/check-security-contract.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDangerousUrl } from "../src/helpers/url.js";
import { sanitizeHtml, setSafeHtml } from "../src/utils/sanitize.js";
import { setHtml, toTrustedHtml, TRUSTED_TYPES_POLICY } from "../src/utils/trustedTypes.js";
import { DEFAULT_CSP, recommendedCsp, serializeCsp, cspMetaTag } from "../bin/utils/csp.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;
const check = (label, cond, detail = "") => {
  if (cond) console.log(`✅ ${label}`);
  else {
    failures += 1;
    console.log(`❌ ${label}${detail ? `\n     ${detail}` : ""}`);
  }
};

// ---- URL policy ----------------------------------------------------------
const dangerous = [
  "javascript:alert(1)",
  " JaVaScRiPt:alert(1)",
  "java\tscript:alert(1)",
  "vbscript:msgbox(1)",
  "data:text/html,<script>alert(1)</script>",
  "DATA:TEXT/HTML,<b>x</b>",
];
const safe = [
  "https://example.com/a?b=1#c",
  "http://example.com",
  "mailto:dev@example.com",
  "tel:+15551234",
  "/docs/start",
  "./img/logo.png",
  "../index.html",
  "#section",
  "data:image/png;base64,AAAA",
];
check(
  "isDangerousUrl rejects the executable URL shapes",
  dangerous.every((value) => isDangerousUrl(value) === true),
  dangerous.filter((value) => !isDangerousUrl(value)).join(", "),
);
check(
  "isDangerousUrl keeps relative, http(s), mail and image data URLs",
  safe.every((value) => isDangerousUrl(value) === false),
  safe.filter((value) => isDangerousUrl(value)).join(", "),
);

// ---- Sanitizer (regex fallback works without a DOM) ----------------------
const dirty = [
  '<script>window.x = 1</script>',
  '<style>body{display:none}</style>',
  '<iframe src="https://evil.test"></iframe>',
  '<img src="x>y" onerror="window.x=1">',
  '<a href="javascript:alert(1)">x</a>',
  '<a href="data:text/html,<script>1</script>">bad</a>',
  '<form action="javascript:alert(1)"><button>x</button></form>',
  '<div srcdoc="<script>x</script>">d</div>',
  '<p>keep <b>me</b></p>',
].join("");
const clean = sanitizeHtml(dirty);
check("sanitizeHtml strips script tags", !/<script/i.test(clean), clean);
check("sanitizeHtml strips style and iframe elements", !/<style/i.test(clean) && !/<iframe/i.test(clean), clean);
check("sanitizeHtml strips inline event handlers", !/\son[a-z]+\s*=/i.test(clean), clean);
check("sanitizeHtml neutralises javascript: and data:text/html URLs", !/javascript:/i.test(clean) && !/data:text\/html/i.test(clean), clean);
check("sanitizeHtml strips srcdoc", !/srcdoc/i.test(clean), clean);
check("sanitizeHtml keeps benign markup", /<b>me<\/b>/.test(clean), clean);
check("sanitizeHtml accepts null and undefined as empty", sanitizeHtml(null) === "" && sanitizeHtml(undefined) === "", "null/undefined not empty");
check("sanitizeHtml leaves safe image data URLs alone", sanitizeHtml('<img src="data:image/png;base64,AAAA" alt="ok">').includes("data:image/png"), "safe image stripped");

// ---- Trusted Types sink ---------------------------------------------------
const fake = { innerHTML: "" };
setHtml(fake, "<b>trusted</b>");
check("setHtml writes through the single HTML sink", fake.innerHTML === "<b>trusted</b>", fake.innerHTML);
setSafeHtml(fake, '<img src="x" onerror="x()"><i>safe</i>');
check("setSafeHtml sanitizes before writing", !/onerror/i.test(fake.innerHTML) && /<i>safe<\/i>/.test(fake.innerHTML), fake.innerHTML);
check("toTrustedHtml falls back to the string without trustedTypes", toTrustedHtml("<em>x</em>") === "<em>x</em>", String(toTrustedHtml("<em>x</em>")));
check("the trusted types policy has one framework name", TRUSTED_TYPES_POLICY === "fletbox", TRUSTED_TYPES_POLICY);

// ---- CSP helper -----------------------------------------------------------
check(
  "default CSP locks objects and scripts and never allows unsafe-eval",
  DEFAULT_CSP["object-src"]?.includes("'none'") &&
    DEFAULT_CSP["script-src"]?.includes("'self'") &&
    !serializeCsp(DEFAULT_CSP).includes("unsafe-eval"),
  serializeCsp(DEFAULT_CSP),
);
const baseCsp = recommendedCsp();
check(
  "recommendedCsp enables self scripts and inline styles for framework inline styles",
  serializeCsp(baseCsp).includes("script-src 'self'") &&
    serializeCsp(baseCsp).includes("style-src 'self' 'unsafe-inline'") &&
    !serializeCsp(baseCsp).includes("unsafe-eval"),
  serializeCsp(baseCsp),
);
const ttCsp = recommendedCsp({ trustedTypes: true });
check(
  "recommendedCsp can enforce Trusted Types for the fletbox policy",
  ttCsp["require-trusted-types-for"]?.includes("'script'") &&
    ttCsp["trusted-types"]?.includes(TRUSTED_TYPES_POLICY),
  serializeCsp(ttCsp),
);
const nonceCsp = recommendedCsp({ nonce: "abc123" });
check(
  "recommendedCsp adds a nonce to scripts and styles",
  nonceCsp["script-src"].includes("'nonce-abc123'") &&
    nonceCsp["style-src"].includes("'nonce-abc123'"),
  serializeCsp(nonceCsp),
);
const merged = recommendedCsp({ extra: { "connect-src": ["https://api.example.com"], "img-src": ["'self'"] } });
const connectValues = merged["connect-src"];
check(
  "recommendedCsp appends extra directives without duplicates",
  connectValues.includes("https://api.example.com") &&
    connectValues.filter((v) => v === "'self'").length === 1 &&
    merged["img-src"].filter((v) => v === "'self'").length === 1,
  connectValues.join(" "),
);
const overridden = recommendedCsp({ directives: { "default-src": ["'none'"] } });
check("recommendedCsp directives override a default", overridden["default-src"].join(" ") === "'none'", serializeCsp(overridden));
const escapedTag = cspMetaTag({ "default-src": ["'self'", 'https://cdn.test/?a=1&b="x"'] });
check(
  "cspMetaTag escapes attribute values",
  escapedTag.startsWith('<meta http-equiv="Content-Security-Policy" content="') &&
    escapedTag.endsWith('">') &&
    escapedTag.includes("&amp;") &&
    escapedTag.includes("&quot;") &&
    !/"x"/.test(escapedTag.slice(0, -1)),
  escapedTag,
);
check("serializeCsp accepts an already serialized string", serializeCsp("default-src 'self'") === "default-src 'self'", serializeCsp("default-src 'self'"));

// ---- Source scan: one HTML sink, no raw execution sinks -------------------
const walk = (dir) => {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "data") continue;
      out.push(...walk(full));
    } else if (entry.name.endsWith(".js")) out.push(full);
  }
  return out;
};
const srcFiles = walk(path.join(repoRoot, "src")).filter((f) => !f.includes(`${path.sep}data${path.sep}`));
const rel = (file) => path.relative(repoRoot, file).split(path.sep).join("/");
const innerHtmlWrites = [];
const risky = [];
// Comments name the shapes they forbid (TextInputValidator documents that it
// strips `eval()`), so scan code without them; a real call still matches.
const stripComments = (text) =>
  text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");
for (const file of srcFiles) {
  const text = stripComments(fs.readFileSync(file, "utf8"));
  const name = rel(file);
  for (const m of text.matchAll(/\.(innerHTML|outerHTML)\s*=(?!=)/g)) {
    if (name !== "src/utils/trustedTypes.js") innerHtmlWrites.push(`${name}: ${m[0]}`);
  }
  for (const pattern of [
    [/insertAdjacentHTML\s*\(/, "insertAdjacentHTML"],
    [/document\s*\.\s*write\s*\(/, "document.write"],
    [/\beval\s*\(/, "eval"],
    [/new\s+Function\s*\(/, "new Function"],
  ]) {
    if (pattern[0].test(text)) risky.push(`${name}: ${pattern[1]}`);
  }
}
check(
  "only the Trusted Types helper writes innerHTML",
  innerHtmlWrites.length === 0,
  innerHtmlWrites.join("\n     "),
);
check(
  "src/ has no eval, new Function, document.write or insertAdjacentHTML",
  risky.length === 0,
  risky.join("\n     "),
);
const ttSource = fs.readFileSync(path.join(repoRoot, "src/utils/trustedTypes.js"), "utf8");
check(
  "the Trusted Types helper creates a policy and has exactly one innerHTML write",
  ttSource.includes("createPolicy") && (ttSource.match(/\.innerHTML\s*=(?!=)/g) || []).length === 1,
  "policy or sink missing",
);
const urlHelper = fs.readFileSync(path.join(repoRoot, "src/helpers/url.js"), "utf8");
check("the URL policy helper is a leaf module with no imports", !/^\s*import\s/m.test(urlHelper) && urlHelper.includes("export const isDangerousUrl"), "url helper has imports or no export");
const markdownSource = fs.readFileSync(path.join(repoRoot, "src/widgets/Markdown.js"), "utf8");
check(
  "Markdown uses the shared sanitizer and HTML sink instead of local copies",
  markdownSource.includes('from "../utils/sanitize.js"') &&
    markdownSource.includes('from "../utils/trustedTypes.js"') &&
    !/const\s+sanitizeMarkdown\s*=/.test(markdownSource) &&
    !/const\s+isDangerousUrl\s*=/.test(markdownSource),
  "Markdown still carries a local sanitizer or URL check",
);
for (const widget of ["src/widgets/CodeViewer.js", "src/widgets/CodeEditor.js"]) {
  const text = fs.readFileSync(path.join(repoRoot, widget), "utf8");
  check(`${widget} writes highlighted HTML through setHtml`, text.includes('from "../utils/trustedTypes.js"') && text.includes("setHtml("), "no setHtml import/use");
}

// ---- Security guide ---------------------------------------------------------
const guide = path.join(repoRoot, "docs/guides/security.md");
const guideText = fs.existsSync(guide) ? fs.readFileSync(guide, "utf8") : "";
for (const phrase of ["Content-Security-Policy", "require-trusted-types-for", "sanitizeHtml", "setSafeHtml", "allowDangerousHtml", "isDangerousUrl"]) {
  check(`docs/guides/security.md documents ${phrase}`, guideText.includes(phrase), "missing phrase");
}

const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
check("npm test runs this guard", String(pkg.scripts?.test || "").includes("check-security-contract.mjs"), "check-security-contract.mjs is not wired into npm test");

if (failures) {
  console.error(`\n❌ ${failures} security contract check(s) failed`);
  process.exit(1);
}
console.log("\n✅ Escaping surfaces, sanitizer, Trusted Types sink and CSP helper hold");
