/**
 * @file bin/commands/buildAndroid.js
 * @description Synchronizes a FletBox project with Capacitor and builds a debug
 *              APK, an unsigned release APK, or an unsigned release AAB.
 *              `--sign` (release APK only) additionally signs the artifact with
 *              the developer's own keystore — credentials read from the
 *              environment only, never from a file in the project — verifies
 *              the signature, and writes the result to `apk_signed/`.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { c, banner } from "../utils/colors.js";
import {
  assertCapacitorProject,
  commandExists,
  ensureNpmDependencies,
  run,
} from "../utils/capacitor.js";

const requiredPackages = [
  "@capacitor/android",
  "@capacitor/cli",
  "@capacitor/core",
  "flet-box",
  "sharp",
];

const requiredScripts = ["android:init", "android:sync"];

/**
 * Environment variables that carry the signing identity for `--sign`. The
 * alias ("usuario") and the store password are required; the key password
 * falls back to the store password (the common one-password keystore), and
 * the expected certificate fingerprint is optional — when set, a mismatch
 * fails the build instead of signing with the wrong key. Values are never
 * printed and never placed on the `apksigner` command line: passwords reach
 * the tool as `env:<VAR>` references.
 */
export const SIGNING_ENV = {
  keystore: "FLETBOX_KEYSTORE",
  alias: "FLETBOX_KEY_ALIAS",
  storePassword: "FLETBOX_STORE_PASSWORD",
  keyPassword: "FLETBOX_KEY_PASSWORD",
  certSha256: "FLETBOX_CERT_SHA256",
};

/** Strips separators and case from a certificate SHA-256 fingerprint. */
export const normalizeCertSha256 = (value = "") =>
  String(value).replace(/[^0-9a-f]/gi, "").toLowerCase();

/**
 * Reads the Signer #1 certificate SHA-256 digest out of
 * `apksigner verify --print-certs` output (colons removed), or null.
 *
 * @param {string} output - Combined stdout/stderr of the verify run.
 * @returns {string | null} Normalized fingerprint, or null when absent.
 */
export const parseCertSha256 = (output = "") => {
  const match = String(output).match(
    /Signer #1 certificate SHA-256 digest:\s*([0-9a-f:]+)/i,
  );
  return match ? normalizeCertSha256(match[1]) : null;
};

/**
 * Finds every keystore file (`.keystore`/`.jks`) sitting directly in the
 * project root, `android/` or `android/app/` — the places a developer keeps
 * the one key that signs every app. Non-recursive on purpose: a keystore
 * buried in a build folder must never be picked by accident.
 *
 * @param {string} projectRoot - Absolute project directory.
 * @returns {string[]} Absolute keystore paths, sorted.
 */
export const findKeystoresInProject = (projectRoot) => {
  const found = [];
  for (const dir of [
    projectRoot,
    path.join(projectRoot, "android"),
    path.join(projectRoot, "android", "app"),
  ]) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isFile() && /\.(keystore|jks)$/i.test(entry.name)) {
        found.push(path.join(dir, entry.name));
      }
    }
  }
  return found.sort();
};

/**
 * Resolves the signing identity for `--sign` purely from the environment,
 * plus the keystore location (env path wins over the single keystore found
 * in the project). Fails fast — before any Gradle work — and its errors name
 * the missing variables without ever echoing a value.
 *
 * @param {object} env - Environment map (usually `process.env`).
 * @param {string} projectRoot - Absolute project directory.
 * @returns {{keystorePath: string, alias: string, storePasswordEnv: string,
 *            keyPasswordEnv: string, expectedCertSha256: string | null}}
 */
export const resolveSigningConfig = (env = {}, projectRoot) => {
  const missing = [];
  if (!env[SIGNING_ENV.alias]) missing.push(SIGNING_ENV.alias);
  if (!env[SIGNING_ENV.storePassword]) missing.push(SIGNING_ENV.storePassword);
  if (missing.length) {
    throw new Error(
      `Signing needs these environment variables: ${missing.join(", ")}.\n` +
        `   Example: export ${SIGNING_ENV.alias}=<your-key-alias> ${SIGNING_ENV.storePassword}=<keystore-password>\n` +
        `   Then rerun: flet-box build android --release --sign`,
    );
  }

  let keystorePath = env[SIGNING_ENV.keystore]
    ? path.resolve(projectRoot, env[SIGNING_ENV.keystore])
    : null;
  if (!keystorePath) {
    const candidates = findKeystoresInProject(projectRoot);
    if (candidates.length === 0) {
      throw new Error(
        `No keystore found in the project (root, android/, android/app/).\n` +
          `   Place your .keystore/.jks in one of those folders, or point the way:\n` +
          `   export ${SIGNING_ENV.keystore}=/path/to/your.keystore`,
      );
    }
    if (candidates.length > 1) {
      throw new Error(
        `Several keystores found, refusing to guess which one signs:\n` +
          candidates.map((candidate) => `   · ${path.relative(projectRoot, candidate)}`).join("\n") +
          `\n   export ${SIGNING_ENV.keystore}=<the-one-that-signs-this-app>`,
      );
    }
    keystorePath = candidates[0];
  }
  if (!fs.existsSync(keystorePath)) {
    throw new Error(
      `Keystore not found at ${keystorePath} (from ${SIGNING_ENV.keystore}).`,
    );
  }

  return {
    keystorePath,
    alias: env[SIGNING_ENV.alias],
    storePasswordEnv: SIGNING_ENV.storePassword,
    keyPasswordEnv: env[SIGNING_ENV.keyPassword]
      ? SIGNING_ENV.keyPassword
      : SIGNING_ENV.storePassword,
    expectedCertSha256: env[SIGNING_ENV.certSha256]
      ? normalizeCertSha256(env[SIGNING_ENV.certSha256])
      : null,
  };
};

/**
 * Locates `apksigner` inside an SDK's `build-tools/`, newest version first,
 * instead of pinning one build-tools release in the code.
 *
 * @param {string} sdkPath - Android SDK root (from `prepareAndroidEnvironment`).
 * @returns {string} Absolute path to the `apksigner` executable.
 */
export const findApksigner = (sdkPath) => {
  const buildToolsDir = path.join(sdkPath, "build-tools");
  const executable = process.platform === "win32" ? "apksigner.bat" : "apksigner";
  const versions = fs.existsSync(buildToolsDir)
    ? fs
        .readdirSync(buildToolsDir, { withFileTypes: true })
        .filter(
          (entry) =>
            entry.isDirectory() &&
            fs.existsSync(path.join(buildToolsDir, entry.name, executable)),
        )
        .map((entry) => entry.name)
    : [];
  if (versions.length === 0) {
    throw new Error(
      `apksigner not found under ${buildToolsDir}. Install the Android SDK build-tools, then rerun --sign.`,
    );
  }
  const versionParts = (name) => name.split(".").map((part) => parseInt(part, 10) || 0);
  versions.sort((a, b) => {
    const pa = versionParts(a);
    const pb = versionParts(b);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const diff = (pb[i] || 0) - (pa[i] || 0);
      if (diff) return diff;
    }
    return 0;
  });
  return path.join(buildToolsDir, versions[0], executable);
};

/**
 * The signed APK's home inside the current project: `apk_signed/` with the
 * artifact renamed `app-release-unsigned.apk` → `app-release-signed.apk`.
 *
 * @param {string} projectRoot - Absolute project directory.
 * @param {string} artifactPath - The unsigned APK Gradle produced.
 * @returns {string} Absolute path of the signed APK.
 */
export const signedOutputPath = (projectRoot, artifactPath) => {
  const base = path.basename(artifactPath);
  const signedBase = base.includes("-unsigned")
    ? base.replace("-unsigned", "-signed")
    : base.replace(/\.apk$/i, "-signed.apk");
  return path.join(projectRoot, "apk_signed", signedBase);
};

/**
 * Reads the app's `applicationId` — from `android/app/build.gradle` first,
 * then `capacitor.config.json` — so the post-signing install hint can name
 * the exact package. Returns null when neither declares one.
 *
 * @param {string} projectRoot - Absolute project directory.
 * @returns {string | null}
 */
export const readApplicationId = (projectRoot) => {
  try {
    const gradle = fs.readFileSync(
      path.join(projectRoot, "android", "app", "build.gradle"),
      "utf8",
    );
    const fromGradle = gradle.match(/applicationId\s+["']([^"']+)["']/);
    if (fromGradle) return fromGradle[1];
  } catch {
    // No Gradle project yet: fall through to the Capacitor config.
  }
  for (const candidate of [
    path.join(projectRoot, "capacitor.config.json"),
    path.join(projectRoot, "android", "app", "src", "main", "assets", "capacitor.config.json"),
  ]) {
    try {
      const appId = JSON.parse(fs.readFileSync(candidate, "utf8"))?.appId;
      if (typeof appId === "string" && appId.trim()) return appId;
    } catch {
      // Try the next candidate.
    }
  }
  return null;
};

/** Runs apksigner capturing output; a failure throws with that output attached. */
const spawnApksigner = (apksignerPath, args, env, label) => {
  const result = spawnSync(apksignerPath, args, { encoding: "utf8", env });
  const output = `${result.stdout || ""}${result.stderr || ""}`.trim();
  if (result.error) {
    throw new Error(`${label} could not start: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`${label} failed with exit code ${result.status ?? "unknown"}:\n${output}`);
  }
  return output;
};

/**
 * Verifies a signed APK and reads back who signed it. The certificate
 * fingerprint is the identity (a DN string alone proves nothing — anyone can
 * mint one), so when an expected fingerprint is configured a mismatch is a
 * hard failure, and the build is never reported as signed on a bad verify.
 *
 * @param {string} apksignerPath - Resolved `apksigner` executable.
 * @param {string} apkPath - The signed APK to verify.
 * @param {string | null} expectedCertSha256 - Normalized fingerprint, or null.
 * @param {object} env - Environment for the child process.
 * @returns {{dn: string, certSha256: string}} Signer DN and fingerprint.
 */
export const verifySignedApk = (apksignerPath, apkPath, expectedCertSha256, env = process.env) => {
  const output = spawnApksigner(
    apksignerPath,
    ["verify", "--verbose", "--print-certs", apkPath],
    env,
    "APK signature verification",
  );
  const certSha256 = parseCertSha256(output);
  if (!certSha256) {
    throw new Error(
      `Could not read the signer certificate from apksigner verify output:\n${output}`,
    );
  }
  if (expectedCertSha256 && certSha256 !== expectedCertSha256) {
    throw new Error(
      `Signed with the wrong key: certificate SHA-256 ${certSha256} does not match the expected ${expectedCertSha256} (${SIGNING_ENV.certSha256}). Refusing to hand over this APK.`,
    );
  }
  const dn = output.match(/Signer #1 certificate DN:\s*(.+)/)?.[1]?.trim() || "(unknown signer)";
  return { dn, certSha256 };
};

/**
 * Signs the unsigned release APK into `apk_signed/` and verifies the result.
 * Passwords travel as `env:<VAR>` references, so no secret ever appears in a
 * process argument list.
 *
 * @param {object} signing - `{ apksignerPath, config, artifactPath, projectRoot, env }`.
 * @returns {{signedPath: string, dn: string, certSha256: string}}
 */
export const signReleaseApk = ({ apksignerPath, config, artifactPath, projectRoot, env }) => {
  const signedPath = signedOutputPath(projectRoot, artifactPath);
  fs.mkdirSync(path.dirname(signedPath), { recursive: true });
  spawnApksigner(
    apksignerPath,
    [
      "sign",
      "--ks", config.keystorePath,
      "--ks-key-alias", config.alias,
      "--ks-pass", `env:${config.storePasswordEnv}`,
      "--key-pass", `env:${config.keyPasswordEnv}`,
      "--v1-signing-enabled", "true",
      "--v2-signing-enabled", "true",
      "--v3-signing-enabled", "true",
      "--out", signedPath,
      artifactPath,
    ],
    env,
    "APK signing",
  );
  const { dn, certSha256 } = verifySignedApk(
    apksignerPath,
    signedPath,
    config.expectedCertSha256,
    env,
  );
  return { signedPath, dn, certSha256 };
};

/** Well-known Android SDK locations per platform, most specific first. */
const androidSdkCandidates = () => {
  const candidates = [
    process.env.ANDROID_SDK_ROOT,
    process.env.ANDROID_HOME,
  ].filter(Boolean);

  if (process.platform === "darwin") {
    candidates.push(path.join(os.homedir(), "Library", "Android", "sdk"));
  } else if (process.platform === "win32") {
    candidates.push(
      path.join(process.env.LOCALAPPDATA || "", "Android", "Sdk"),
    );
  } else {
    candidates.push(path.join(os.homedir(), "Android", "Sdk"));
  }

  return candidates;
};

export const prepareAndroidEnvironment = () => {
  const sdkPath = androidSdkCandidates().find(
    (candidate) => candidate && fs.existsSync(candidate),
  );
  if (!sdkPath) {
    throw new Error(
      "Android SDK was not found. Install Android Studio and its Android SDK, or set ANDROID_HOME/ANDROID_SDK_ROOT.",
    );
  }

  if (!commandExists("java", ["-version"])) {
    throw new Error(
      "Java was not found. Install a JDK supported by your Android Gradle project and ensure `java` is on PATH.",
    );
  }

  return {
    ...process.env,
    ANDROID_HOME: sdkPath,
    ANDROID_SDK_ROOT: sdkPath,
  };
};

/**
 * Entry point for `flet-box build android`.
 *
 * @param {string[]} [rawArgs=[]] - Raw CLI flags: `--debug` (default),
 *   `--release` (unsigned release APK/AAB), `--aab` (release bundle), and
 *   `--sign` (sign the release APK into `apk_signed/`; credentials come from
 *   the environment — see `SIGNING_ENV` and `flet-box --help`).
 * @returns {void}
 */
export const buildAndroid = (rawArgs = []) => {
  const supportedFlags = ["--debug", "--release", "--aab", "--sign"];
  const unknownFlags = rawArgs.filter((arg) => !supportedFlags.includes(arg));
  if (unknownFlags.length > 0) {
    throw new Error(
      `Unknown option for \`build android\`: ${unknownFlags.join(", ")}. Supported options: ${supportedFlags.join(", ")}.`,
    );
  }

  const release = rawArgs.includes("--release");
  const aab = rawArgs.includes("--aab");
  const sign = rawArgs.includes("--sign");
  if (aab && !release) {
    throw new Error("`--aab` requires `--release`. Example: `flet-box build android --release --aab`.");
  }
  if (sign && !release) {
    throw new Error("`--sign` requires `--release`. Example: `flet-box build android --release --sign`.");
  }
  if (sign && aab) {
    throw new Error(
      "`--sign` signs an APK; an AAB is signed for Play with jarsigner / Play App Signing. Example: `flet-box build android --release --sign`.",
    );
  }
  if (sign && rawArgs.includes("--debug")) {
    throw new Error("`--sign` signs a release APK; drop `--debug`.");
  }

  const mode = sign
    ? "signed release APK"
    : aab
      ? "release AAB"
      : release
        ? "unsigned release APK"
        : "debug APK";
  const gradleTask = aab ? "bundleRelease" : release ? "assembleRelease" : "assembleDebug";

  const { projectRoot } = assertCapacitorProject(requiredScripts);

  // Fail fast on missing signing credentials: resolve (and, when the
  // keystore must be discovered, look) BEFORE syncing or compiling, so a
  // forgotten `export` costs seconds, not a full Gradle build.
  const signing = sign ? resolveSigningConfig(process.env, projectRoot) : null;

  console.log(banner("🤖 Flet-Box Android", mode));
  ensureNpmDependencies(projectRoot, requiredPackages);
  const androidEnv = prepareAndroidEnvironment();

  const androidDir = path.join(projectRoot, "android");
  if (!fs.existsSync(androidDir)) {
    console.log(c("blue", "\n📱 Initializing the Android platform..."));
    run(
      "npm",
      ["run", "android:init"],
      projectRoot,
      "Android initialization",
      androidEnv,
    );
  }

  console.log(c("blue", "\n🔄 Building and synchronizing the app..."));
  run(
    "npm",
    ["run", "android:sync"],
    projectRoot,
    "Android synchronization",
    androidEnv,
  );

  const gradleWrapper =
    process.platform === "win32" ? "gradlew.bat" : "gradlew";
  const gradlePath = path.join(androidDir, gradleWrapper);
  if (!fs.existsSync(gradlePath)) {
    throw new Error(
      `Gradle wrapper not found at ${gradlePath}. Check that Capacitor Android initialization completed.`,
    );
  }

  console.log(c("blue", `\n🏗️ Compiling the ${mode}...`));
  run(
    process.platform === "win32" ? gradleWrapper : `./${gradleWrapper}`,
    [gradleTask],
    androidDir,
    "Gradle Android build",
    androidEnv,
  );

  const outputsDir = path.join(androidDir, "app", "build", "outputs");
  const artifact = findArtifact(outputsDir, aab, release);
  if (!artifact) {
    throw new Error(
      `Gradle completed, but the ${mode} was not found under ${outputsDir}.`,
    );
  }

  if (!release) {
    console.log(
      c(
        "green",
        `\n✅ Android APK created successfully.\n📍 APK path: adb install "${path.resolve(artifact)}"`,
      ),
    );
    return;
  }

  if (sign) {
    const apksignerPath = findApksigner(
      androidEnv.ANDROID_SDK_ROOT || androidEnv.ANDROID_HOME,
    );
    const { signedPath, dn, certSha256 } = signReleaseApk({
      apksignerPath,
      config: signing,
      artifactPath: artifact,
      projectRoot,
      env: androidEnv,
    });
    console.log(
      c(
        "green",
        `\n✅ Android APK signed and verified.\n📍 Signed APK: ${signedPath}\n🔏 Signer: ${dn}\n   SHA-256 fingerprint: ${certSha256}\nℹ️ Install or upgrade in place with: adb install -r "${signedPath}"`,
      ),
    );
    const appId = readApplicationId(projectRoot);
    console.log(
      c(
        "yellow",
        `\n⚠️ If that install fails with INSTALL_FAILED_UPDATE_INCOMPATIBLE, the app already on the device is signed with a different key (usually an Android Debug test build).\n   Uninstall it once${appId ? ` (adb uninstall ${appId})` : ""} — its app data resets — then install again. From then on, updates signed with this key install in place.`,
      ),
    );
    return;
  }

  const signHint = aab
    ? `Sign it for Play with your upload key: jarsigner -keystore <tu.keystore> <alias> "${path.resolve(artifact)}"\n   Then upload it to the Play Console (Play App Signing applies the final key).`
    : `Sign it yourself (already aligned by Gradle, skip zipalign):\n   apksigner sign --ks <tu.keystore> --ks-key-alias <alias> --out app-firmado.apk "${path.resolve(artifact)}"\n   Then verify: apksigner verify --verbose --print-certs app-firmado.apk\n   Or let the framework do it: export FLETBOX_KEY_ALIAS=<alias> FLETBOX_STORE_PASSWORD=<password> and rerun with --sign (writes apk_signed/; see flet-box --help).`;

  console.log(
    c(
      "green",
      `\n✅ Android ${mode} created successfully (unsigned by design).\n📍 Path: ${path.resolve(artifact)}\nℹ️ ${signHint}`,
    ),
  );
};

/**
 * Locates the Gradle output artifact for the selected build mode.
 *
 * Debug APKs land in `apk/debug/app-debug.apk`. Unsigned release APKs land in
 * `apk/release/` and may be named `app-release.apk` or `app-release-unsigned.apk`
 * depending on the Android Gradle Plugin version. AABs land in
 * `bundle/release/app-release.aab`.
 *
 * @param {string} outputsDir - The Gradle `app/build/outputs` directory.
 * @param {boolean} aab - Whether the target is a bundle instead of an APK.
 * @param {boolean} release - Whether the build is a release build.
 * @returns {string | null} Absolute path to the artifact, or null.
 */
const findArtifact = (outputsDir, aab, release) => {
  const candidates = [];
  if (aab) {
    candidates.push(path.join(outputsDir, "bundle", "release", "app-release.aab"));
  } else if (release) {
    const releaseDir = path.join(outputsDir, "apk", "release");
    if (fs.existsSync(releaseDir)) {
      const apks = fs.readdirSync(releaseDir).filter((file) => file.endsWith(".apk"));
      candidates.push(path.join(releaseDir, "app-release.apk"));
      candidates.push(path.join(releaseDir, "app-release-unsigned.apk"));
      for (const apk of apks) candidates.push(path.join(releaseDir, apk));
    }
  } else {
    candidates.push(path.join(outputsDir, "apk", "debug", "app-debug.apk"));
  }
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
};
