#!/usr/bin/env node
/**
 * Contract for `flet-box build android --release --sign`
 * (`bin/commands/buildAndroid.js`): the signed APK lands in the project's
 * `apk_signed/`, credentials come from the environment only (alias +
 * passwords as `FLETBOX_*` variables, never on the apksigner command line,
 * never echoed in an error), and the signature is verified against the
 * certificate fingerprint — the DN alone proves nothing.
 *
 * Every rule is proven twice: a good env/keystore resolves, and each bad
 * shape (missing alias, missing password, no keystore, several keystores,
 * a keystore buried in a build folder, a wrong fingerprint) is refused.
 * A fake `apksigner` script exercises verify/mismatch without an SDK.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const {
  SIGNING_ENV,
  findApksigner,
  findKeystoresInProject,
  normalizeCertSha256,
  parseCertSha256,
  readApplicationId,
  resolveSigningConfig,
  signedOutputPath,
  verifySignedApk,
} = await import(path.join(repoRoot, "bin", "commands", "buildAndroid.js"));

const failures = [];
const fail = (message) => failures.push(message);
const SECRET = "s3cr3t-do-not-print";
const throwsWith = (label, fn, ...needles) => {
  try {
    fn();
    fail(`${label}: expected a throw, got none`);
  } catch (error) {
    for (const needle of needles) {
      if (!String(error.message).includes(needle)) {
        fail(`${label}: error does not mention ${needle} — got: ${error.message.split("\n")[0]}`);
      }
    }
    if (String(error.message).includes(SECRET)) {
      fail(`${label}: error leaked the password value`);
    }
  }
};

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fletbox-signing-"));
try {
  const project = path.join(tmp, "app");
  fs.mkdirSync(path.join(project, "android", "app", "build"), { recursive: true });
  fs.writeFileSync(path.join(project, "android", "release.keystore"), "fake-key");
  // A keystore inside the build output must never be discovered.
  fs.writeFileSync(path.join(project, "android", "app", "build", "buried.keystore"), "fake-key");

  const envOk = {
    [SIGNING_ENV.alias]: "myalias",
    [SIGNING_ENV.storePassword]: SECRET,
  };

  // Discovery: the android/ keystore is found, the buried one ignored.
  const found = findKeystoresInProject(project);
  if (found.length !== 1 || !found[0].endsWith(path.join("android", "release.keystore"))) {
    fail(`discovery should find only android/release.keystore, got: ${found.join(", ")}`);
  }

  // Happy path: env credentials + discovered keystore, key password falls
  // back to the store password variable.
  const config = resolveSigningConfig(envOk, project);
  if (config.alias !== "myalias") fail("alias was not read from the environment");
  if (config.keyPasswordEnv !== SIGNING_ENV.storePassword) {
    fail(`key password should fall back to ${SIGNING_ENV.storePassword}, got ${config.keyPasswordEnv}`);
  }
  if (config.expectedCertSha256 !== null) fail("no fingerprint should be expected when none is configured");

  // A distinct key password is honored by name (still never by value).
  const config2 = resolveSigningConfig(
    { ...envOk, [SIGNING_ENV.keyPassword]: "other-secret" },
    project,
  );
  if (config2.keyPasswordEnv !== SIGNING_ENV.keyPassword) {
    fail("a configured key password variable should be used by name");
  }

  // The env keystore path wins over discovery, resolved against the project.
  fs.writeFileSync(path.join(project, "chosen.jks"), "fake-key");
  const config3 = resolveSigningConfig(
    { ...envOk, [SIGNING_ENV.keystore]: "chosen.jks", [SIGNING_ENV.certSha256]: "AA:BB" },
    project,
  );
  if (!config3.keystorePath.endsWith("chosen.jks")) {
    fail(`FLETBOX_KEYSTORE should win over discovery, got ${config3.keystorePath}`);
  }
  if (config3.expectedCertSha256 !== "aabb") {
    fail(`fingerprint should be normalized, got ${config3.expectedCertSha256}`);
  }
  if (JSON.stringify(config3).includes(SECRET)) fail("resolved config carries a password value");

  // Refusals — each names the variable to fix, none prints a value.
  throwsWith("missing alias", () =>
    resolveSigningConfig({ [SIGNING_ENV.storePassword]: SECRET }, project), SIGNING_ENV.alias);
  throwsWith("missing store password", () =>
    resolveSigningConfig({ [SIGNING_ENV.alias]: "myalias" }, project), SIGNING_ENV.storePassword);
  throwsWith("env keystore that does not exist", () =>
    resolveSigningConfig({ ...envOk, [SIGNING_ENV.keystore]: "nope.jks" }, project), "not found");

  const emptyProject = path.join(tmp, "empty");
  fs.mkdirSync(emptyProject, { recursive: true });
  throwsWith("no keystore anywhere", () =>
    resolveSigningConfig(envOk, emptyProject), SIGNING_ENV.keystore);

  const multiProject = path.join(tmp, "multi");
  fs.mkdirSync(path.join(multiProject, "android"), { recursive: true });
  fs.writeFileSync(path.join(multiProject, "a.keystore"), "x");
  fs.writeFileSync(path.join(multiProject, "android", "b.jks"), "x");
  throwsWith("several keystores", () =>
    resolveSigningConfig(envOk, multiProject), SIGNING_ENV.keystore, "a.keystore", "b.jks");

  // apksigner resolution: newest build-tools that actually ships the binary.
  const sdk = path.join(tmp, "sdk");
  const exeName = process.platform === "win32" ? "apksigner.bat" : "apksigner";
  for (const version of ["34.0.0", "36.0.0"]) {
    fs.mkdirSync(path.join(sdk, "build-tools", version), { recursive: true });
    fs.writeFileSync(path.join(sdk, "build-tools", version, exeName), "bin");
  }
  fs.mkdirSync(path.join(sdk, "build-tools", "37.0.0"), { recursive: true });
  const picked = findApksigner(sdk);
  if (!picked.includes(`36.0.0${path.sep}${exeName}`)) {
    fail(`newest build-tools WITH apksigner should win (37.0.0 has none), got ${picked}`);
  }
  throwsWith("sdk without build-tools", () => findApksigner(path.join(tmp, "no-sdk")), "apksigner not found");

  // Output naming inside the current project.
  if (signedOutputPath(project, "/x/app-release-unsigned.apk") !== path.join(project, "apk_signed", "app-release-signed.apk")) {
    fail("unsigned artifact should land as apk_signed/app-release-signed.apk");
  }
  if (!signedOutputPath(project, "/x/app-release.apk").endsWith("app-release-signed.apk")) {
    fail("plain release artifact should gain the -signed suffix");
  }

  // Fingerprint parsing/normalization.
  const sample = "Signer #1 certificate DN: CN=Test\nSigner #1 certificate SHA-256 digest: AA:BB:cc:DD\n";
  if (parseCertSha256(sample) !== "aabbccdd") fail("fingerprint should be parsed and normalized");
  if (parseCertSha256("no digest here") !== null) fail("missing digest should parse as null");
  if (normalizeCertSha256("AA-BB cc") !== "aabbcc") fail("normalization should strip separators and case");

  // Verify against a fake apksigner: match passes, mismatch and tool
  // failure refuse. Skipped on Windows, where a shell script is not an exe.
  if (process.platform !== "win32") {
    const fake = path.join(tmp, "fake-apksigner");
    fs.writeFileSync(
      fake,
      `#!/bin/sh\nprintf '%s\\n' "Verified using v2 scheme (APK Signature Scheme v2): true" "Signer #1 certificate DN: CN=Test Signer" "Signer #1 certificate SHA-256 digest: AA:BB:CC:DD"\n`,
    );
    fs.chmodSync(fake, 0o755);
    const verified = verifySignedApk(fake, path.join(tmp, "app.apk"), "aabbccdd", process.env);
    if (verified.dn !== "CN=Test Signer" || verified.certSha256 !== "aabbccdd") {
      fail(`verify should return DN + fingerprint, got ${JSON.stringify(verified)}`);
    }
    throwsWith("wrong fingerprint", () =>
      verifySignedApk(fake, path.join(tmp, "app.apk"), "00112233", process.env), "wrong key");
    const failing = path.join(tmp, "failing-apksigner");
    fs.writeFileSync(failing, "#!/bin/sh\necho broken >&2\nexit 3\n");
    fs.chmodSync(failing, 0o755);
    throwsWith("apksigner failure", () =>
      verifySignedApk(failing, path.join(tmp, "app.apk"), null, process.env), "verification failed");
  }

  // Source contract: passwords reach apksigner as env: references — a
  // literal `pass:` on the command line would expose them in process lists.
  const source = fs.readFileSync(path.join(repoRoot, "bin", "commands", "buildAndroid.js"), "utf8");
  if (!source.includes("env:${config.storePasswordEnv}")) {
    fail("signing should pass the store password as env:<VAR>, not by value");
  }
  if (/--ks-pass",\s*"pass:|--key-pass",\s*"pass:/.test(source)) {
    fail("a password literal must never reach the apksigner command line");
  }
  if (!source.includes("apk_signed")) fail("the signed output folder apk_signed/ is missing from buildAndroid");

  // The terminal itself must explain the classic first-install failure: an
  // existing debug-signed (or otherwise differently signed) install refuses
  // a same-key-signed update with INSTALL_FAILED_UPDATE_INCOMPATIBLE, and
  // the fix is one uninstall — named with the project's own applicationId.
  if (!source.includes("INSTALL_FAILED_UPDATE_INCOMPATIBLE")) {
    fail("the post-signing output does not explain INSTALL_FAILED_UPDATE_INCOMPATIBLE");
  }
  const gradleProject = path.join(tmp, "gradle-app");
  fs.mkdirSync(path.join(gradleProject, "android", "app"), { recursive: true });
  fs.writeFileSync(
    path.join(gradleProject, "android", "app", "build.gradle"),
    'android { defaultConfig { applicationId "com.example.signedapp" } }\n',
  );
  if (readApplicationId(gradleProject) !== "com.example.signedapp") {
    fail("applicationId should be read from android/app/build.gradle");
  }
  if (readApplicationId(path.join(tmp, "no-such-project")) !== null) {
    fail("a project without gradle or capacitor config should yield no applicationId");
  }

  // The password warning is the one line a reader must not skim past, so the
  // help paints it bright yellow (the variable names in bright cyan, like
  // every other option name). Piped output carries no ANSI, so this is a
  // source contract.
  const cliSource = fs.readFileSync(path.join(repoRoot, "bin", "cli.js"), "utf8");
  if (!/c\("brightYellow",\s*"# never commit it, never add it to ~\/\.zshrc"\)/.test(cliSource)) {
    fail("the --help password warning lost its bright-yellow highlighting");
  }
  if (!/c\("brightCyan",\s*"FLETBOX_STORE_PASSWORD"\)/.test(cliSource)) {
    fail("the --help signing variables lost their bright-cyan highlighting");
  }

  // The help is where the developer learns the variables: it must name the
  // command, both required variables and the output folder.
  const help = spawnSync(process.execPath, [path.join(repoRoot, "bin", "cli.js"), "--help"], {
    cwd: repoRoot,
    encoding: "utf8",
    timeout: 60000,
  });
  for (const needle of ["--release --sign", SIGNING_ENV.alias, SIGNING_ENV.storePassword, SIGNING_ENV.keystore, "apk_signed/", "~/.zshrc", "permanent", "this session only"]) {
    if (!String(help.stdout).includes(needle)) fail(`--help does not mention ${needle}`);
  }

  // Generated projects must not commit keys or signed outputs by accident,
  // and every app `create` scaffolds carries the signing command, its npm
  // script and the env-var instructions in its README — signing is template
  // level, not a per-machine ritual.
  const { gitignore, packageJson, readme } = await import(
    path.join(repoRoot, "bin", "utils", "templates.js")
  );
  const ignores = gitignore();
  for (const needle of ["apk_signed/", "*.keystore", "*.jks"]) {
    if (!ignores.includes(needle)) fail(`generated .gitignore is missing ${needle}`);
  }
  const generated = JSON.parse(packageJson("sign-check"));
  if (generated.scripts?.["android:sign"] !== "flet-box build android --release --sign") {
    fail("generated package.json is missing the android:sign script");
  }
  const generatedReadme = readme("sign-check", "basic", "com.example.signcheck");
  for (const needle of ["android:sign", SIGNING_ENV.alias, SIGNING_ENV.storePassword, "apk_signed/"]) {
    if (!generatedReadme.includes(needle)) fail(`generated README does not mention ${needle}`);
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (failures.length) {
  console.error(`check-android-signing: ${failures.length} problem(s) with --sign`);
  for (const failure of failures) console.error(`  · ${failure}`);
  process.exit(1);
}
console.log("check-android-signing: env-only credentials, apk_signed/ output, fingerprint-verified signing");
