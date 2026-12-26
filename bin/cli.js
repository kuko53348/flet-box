#!/usr/bin/env node

/**
 * @file bin/cli.js
 * @description FletBox CLI entry point with hot reload support.
 *
 * Parses process.argv, sets up the global Ctrl+C handler, and dispatches
 * to the appropriate command handler.  All commands are lazy-imported so
 * startup stays fast even on slow disks.
 */

import { createRequire } from "module";
import fs from "fs";
import path from "path";
import { createProject } from "./commands/create.js";
import { checkApi } from "./commands/checkApi.js";
import { checkLint } from "./commands/checkLint.js";
import { checkStructure } from "./commands/checkStructure.js";
import { checkSyntax } from "./commands/checkSyntax.js";
import { upgrade } from "./commands/upgrade.js";
import { checkUi } from "./commands/checkUi.js";
import { verify, watchVerify, formatReport } from "./commands/verify.js";
import { formatFiles } from "./commands/format.js";
import { metrics } from "./commands/metrics.js";
import { report } from "./commands/report.js";
import { tools } from "./commands/tools.js";
import { rag } from "./commands/rag.js";
import { auditFix } from "./commands/auditFix.js";
import { toPng } from "./commands/toPng.js";
import { images } from "./commands/images.js";
import { pruneAssets } from "./commands/pruneAssets.js";
import { transpile } from "./commands/transpile.js";
import { native } from "./commands/native.js";
import { unpack } from "./commands/unpack.js";
import { packageManager } from "./commands/package.js";
import { createBundle } from "./commands/createBundle.js";
import { buildAndroid } from "./commands/buildAndroid.js";
import { fixOta } from "./commands/fixOta.js";
import { buildIOS } from "./commands/buildIOS.js";
import { runNative } from "./commands/runNative.js";
import { createScreen } from "./commands/createScreen.js";
import { createComponent } from "./commands/createComponent.js";
import { killServer } from "./commands/killServer.js";
import { release } from "./commands/release.js";
import { c, gradient, section, banner, divider, width, setupCtrlC } from "./utils/colors.js";

const require = createRequire(import.meta.url);
const { version } = require("../package.json");

// Register the global Ctrl+C handler early so every command benefits from it.
setupCtrlC();

const args = process.argv.slice(2);
const command = args[0];
const projectName = args[1];

// Clear the terminal only when attached to an interactive session to avoid
// polluting piped output (e.g. CI logs).
if (process.stdout.isTTY) {
  console.clear();
}

/**
 * Prints the full help message, including all available commands and options.
 * Rendered with gradient colors when the terminal supports truecolor.
 *
 * @returns {void}
 */
const showHelp = () => {
  const cmd = (name, desc, alias = "") =>
    `  ${c("bold", gradient(name, "#22d3ee", "#6366f1"))}${" ".repeat(Math.max(1, 22 - width(name)))}${c("gray", desc)}${alias ? c("dim", "  (" + alias + ")") : ""}`;

  const opt = (name, desc) =>
    `  ${c("brightCyan", name)}${" ".repeat(Math.max(1, 24 - name.length))}${c("gray", desc)}`;

  console.log(`
${banner("🚀 FletBox CLI", `v${version}`)}

${section("🧭", "COMMANDS")}
${cmd("create <name>", "Create a new adaptive project (mobile + desktop)")}
${cmd("create --adaptive", "same: responsive shell (the default)")}
${cmd("create --basic", "AppBar+Drawer only")}
${cmd("create --blank", "empty project")}
${cmd("create --full", "AppBar+Drawer+BottomNav")}
${cmd("create --sidebar", "desktop (Sidebar+AppBar)")}
${cmd("create --template <name>", "same five by name: adaptive|basic|blank|full|sidebar")}
${cmd("create --repo <user/repo>", "set GitHub repo for OTA updates")}
${cmd("screen <name|num>", "Create screen(s) (1-10)")}
${cmd("component <name|num>", "Create component(s) (1-10)")}
${cmd("createBundle [dir]", "Unified production bundle")}
${cmd("   └─ [dir]", "target folder (default www)")}
${cmd("release [--patch]", "Bump version, rebuild, tag (OTA release)")}
${cmd("   └─ --minor|--major", "bump that position instead of patch")}
${cmd("   └─ --push", "push the commit + tag to origin")}
${cmd("check-api", "Validate the app against the installed flet-box API")}
${cmd("   └─ --props <Widget>", "print one widget's real props")}
${cmd("   └─ --list", "list every widget")}
${cmd("   └─ --emit-api", "write .fletbox/api/cheatsheet.md")}
${cmd("   └─ alias", "check | checkApi | doctor")}
${cmd("unpack <Widget>", "Everything one widget really accepts, and what works")}
${cmd("   └─ --example", "paste-ready call using only verified props")}
${cmd("   └─ --diff", "what the docs or types claim that the code ignores")}
${cmd("   └─ unpack --all", "every widget; --json / --md write .fletbox/api/")}
${cmd("check-ui", "Clean-UI gate: tokens, 8-based scale, tap targets, WCAG contrast")}
${cmd("   └─ --tokens", "print the measured contrast of every color token")}
${cmd("   └─ --strict", "fail on contrast warnings too")}
${cmd("   └─ alias", "ui | checkUi")}
${cmd("format", "List files the formatter would change (exit 1 if any)")}
${cmd("   └─ --write", "rewrite those files in canonical form")}
${cmd("verify", "Every gate at once: one report, one exit code")}
${cmd("   └─ --only <gate>", "syntax | lint | format | api | types | ui | structure | surface | tests")}
${cmd("   └─ --no-tests", "the static gates only; the project's suites run alone")}
${cmd("   └─ --fix", "the mechanical repair first, then the gates")}
${cmd("   └─ --json", "the report as data")}
${cmd("   └─ alias", "check-all")}
${cmd("report", "Read-only diagnosis: a verdict per file and what to do next")}
${cmd("   └─ --json | --md", "the same facts as data or Markdown")}
${cmd("   └─ --html [--out <file>]", "one self-contained page (.fletbox/reports/report.html)")}
${cmd("   └─ --tests", "also run the project's own suites")}
${cmd("tools [--emit]", "The read-only toolkit: one question, one command")}
${cmd("mcp", "Serve that toolkit over MCP stdio (read-only)")}
${cmd("rag <action>", "Local RAG for AI: init|sync|build|verify|query|status")}
${cmd("   └─ sync", "clone/pull FletBox from GitHub into .fletbox/rag/flet-box")}
${cmd("metrics", "The north metric: code that passed with no correction")}
${cmd("   └─ --log <file>", "read another project's log")}
${cmd("fix ota", "Patch OTA URL from the git repo, rebuild bundle (+ Android sync)")}
${cmd("audit-fix", "Rewrite broken imports, missing imports and misspelled props")}
${cmd("   └─ --only imports|props|migrations", "run one repair instead of the others")}
${cmd("   └─ alias", "fix-imports | fix-path-imports | auditFix")}
${cmd("to-png [dir]", "Convert JPEG/BMP/GIF images to PNG, no dependencies")}
${cmd("   └─ --replace", "remove each source after its PNG was written and read back")}
${cmd("   └─ --out <dir> | --force | --flat | --dry-run", "where to write, and what to touch")}
${cmd("   └─ alias", "topng | convert-images")}
${cmd("images [dir]", "Shrink JPG/PNG photos to a byte budget with the platform WebP encoder")}
${cmd("   └─ --budget <KB> | --width <px>", "what 'small enough' means (default 40KB)")}
${cmd("   └─ --install", "install the encoder this machine is missing")}
${cmd("   └─ alias", "optimize-images | imgs")}
${cmd("prune-assets [dir]", "Delete images the app never references (dry run unless --apply)")}
${cmd("   └─ alias", "prune")}
${cmd("transpile <file.json | file.py>", "Transpile a declarative JSON UI or Flet/Python source into FletBox API calls")}
${cmd("   └─ --out <file.js>", "write the transpiled code to a file instead of stdout")}
${cmd("   └─ --from <origin>", "flet | flet-py (.py) | react-jsx (.jsx/.tsx) | flutter-dart (.dart) | kotlin-compose (.kt) | swiftui (.swift) | flutter | react | kotlin | swift")}
${cmd("   └─ --map <file.json>", "extra widget mapping entries for that origin")}
${cmd("build android", "Build Android debug APK")}
${cmd("build android --release", "Build unsigned release APK/AAB to sign yourself")}
${cmd("build android --release --sign", "Build release APK, sign it from env credentials → apk_signed/")}
${cmd("build ios", "Build iOS Simulator app (macOS + Xcode)")}
${cmd("build ios --archive", "Build unsigned device archive (.xcarchive)")}
${cmd("native media-library", "Write the MediaLibrary plugin source (android/ios/all) for scanMedia()")}
${cmd("run-native <android|ios>", "Compile & launch on emulator/device")}
${cmd("   └─ --device", "use a physical device instead (alias: rn)")}
${cmd("   └─ --livereload", "hot reload on the device")}
${cmd("run", "Static file server")}
${cmd("run --hot", "Dev server with hot reload")}
${cmd("run-spa", "SPA + hot reload")}
${cmd("cloudflare [dir]", "Build the bundle, then tunnel it: public HTTPS demo link")}
${cmd("   └─ alias", "cf | demo | tunnel")}
${cmd("run-bundle [dir]", "Build & serve the bundle (single app.js)")}
${cmd("pkg", "Open the package manager")}
${cmd("kill-server [port]", "Kill servers on a port")}
${cmd("--version | --help", "Version and this help")}

${section("⚙️", "OPTIONS")}
${opt("--port <n>, -p <n>", "Port (default 8000) — asked if not provided")}
${opt("--hot", "Hot reload with run")}
${opt("--verify", "Run the gates on every edit while the server runs")}
${opt("--quiet", "No request logging")}
${opt("--dry-run | --list", "kill-server: just list, do not kill")}
${opt("FLETBOX_KEY_ALIAS", "Signing key alias (username) for --sign; permanent in ~/.zshrc is fine")}
${opt("FLETBOX_STORE_PASSWORD", "Keystore password for --sign (required; this terminal only, never commit it)")}
${opt("FLETBOX_KEY_PASSWORD", "Key password when it differs from the store password (this terminal only)")}
${opt("FLETBOX_KEYSTORE", "Path to the .keystore/.jks when discovery is ambiguous; permanent in ~/.zshrc is fine")}
${opt("FLETBOX_CERT_SHA256", "Expected signer fingerprint; --sign fails if the key differs")}
${opt("fix ota --force", "Overwrite even a custom update.url (a custom URL is kept by default)")}
${opt("fix ota --dry-run", "Report the OTA patch without writing or rebuilding")}

${section("✨", "EXAMPLES")}
  ${c("gray", "flet-box create my-app              # adaptive: bottom bar on phone, sidebar on desktop")}
  ${c("gray", "flet-box build android        # create a debug APK")}
  ${c("gray", "flet-box build android --release --aab  # unsigned .aab for Play")}
  ${c("yellow", "──────────────────────────────────────")}
  ${c("brightYellow", "# permanent: run once — appends to ~/.zshrc, applies to every new terminal")}
  ${c("green", "echo")} '${c("brightCyan", "export FLETBOX_KEY_ALIAS")}=myalias' ${c("brightYellow", ">> ~/.zshrc")}  ${c("gray", "# your key alias (username), not secret")}
  ${c("green", "echo")} '${c("brightCyan", "export FLETBOX_KEYSTORE")}=/path/to/your.keystore' ${c("brightYellow", ">> ~/.zshrc")}  ${c("gray", "# optional, only if the key is not in the project")}
  ${c("brightYellow", "# this session only: set it right before signing; gone when the terminal closes or the Mac restarts")}
  ${c("green", "export")} ${c("brightCyan", "FLETBOX_STORE_PASSWORD")}=${c("brightYellow", "'your-password'")}  ${c("brightYellow", "# never commit it, never add it to ~/.zshrc")}
  ${c("bold", gradient("flet-box build android --release --sign", "#22d3ee", "#6366f1"))}  ${c("gray", "# from your app folder → apk_signed/app-release-signed.apk")}
  ${c("yellow", "──────────────────────────────────────")}
  ${c("gray", "flet-box build ios            # create an iOS Simulator app")}
  ${c("gray", "flet-box build ios --archive  # create an .xcarchive to sign in Xcode")}
  ${c("gray", "flet-box build www            # web bundle into ./www")}
  ${c("gray", "flet-box run-native android    # build & launch on an emulator")}
  ${c("gray", "flet-box run-native ios --device --livereload  # hot reload on iPhone")}
  ${c("gray", "cd my-app && flet-box run-spa")}
  ${c("gray", "flet-box run-bundle            # build & preview production")}
  ${c("gray", "flet-box cloudflare            # public HTTPS demo link in console")}
  ${c("gray", "flet-box unpack Text --example # what Text really accepts, as code")}
  ${c("gray", "flet-box unpack --all --json   # dump the verified API for your AI agent")}
  ${c("gray", "flet-box kill-server 8000      # kill the parasite server")}

${divider("", "#3730a3")}
${c("dim", "  FletBox — ultra-light vanilla-JS UI framework")}
`);
};

/**
 * Parses the CLI flags from `process.argv`.
 *
 * Recognised flags:
 * - `--port <n>` / `-p <n>` — override the default port (8000).
 * - `--quiet`               — suppress per-request HTTP logging.
 * - `--hot` / `--hot-reload`— enable hot-module-replacement.
 * - `--dry-run` / `--list` / `--check` — list-only mode for `kill-server`.
 *
 * Invalid port values produce a warning and fall back to the default.
 *
 * @returns {{ port: number, portExplicit: boolean, logRequests: boolean, hot: boolean, dryRun: boolean }}
 */
const parseFlags = () => {
  const flags = {
    port: 8000,
    portExplicit: false,
    logRequests: true,
    hot: false,
    dryRun: false,
    verify: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if ((arg === "--port" || arg === "-p") && args[i + 1]) {
      const p = Number(args[i + 1]);
      if (Number.isInteger(p) && p > 0 && p < 65536) {
        flags.port = p;
        flags.portExplicit = true;
      } else {
        console.warn(
          c("yellow", `⚠️ Invalid port "${args[i + 1]}", using ${flags.port}`),
        );
      }
      i++;
    } else if (arg === "--quiet") {
      flags.logRequests = false;
    } else if (arg === "--hot" || arg === "--hot-reload") {
      flags.hot = true;
    } else if (arg === "--verify") {
      flags.verify = true;
    } else if (arg === "--dry-run" || arg === "--list" || arg === "--check") {
      flags.dryRun = true;
    }
  }

  return flags;
};

/**
 * The bundle directory a command works on: the second argument when it is a
 * plain name, `www` otherwise. Flags never reach here, so `flet-box cloudflare
 * --port 9000` cannot mistake `--port` for a target.
 *
 * @returns {string}
 */
const bundleTarget = () =>
  args[1] && /^[a-zA-Z0-9_][a-zA-Z0-9_-]*$/.test(args[1]) ? args[1] : "www";

/**
 * Guards commands that must run inside a FletBox project directory.
 * Exits with a descriptive error when `src/app.js` is not found in the
 * current working directory — this prevents confusing failures later.
 *
 * @returns {void}
 */
const ensureProject = () => {
  const inProject = fs.existsSync(path.join(process.cwd(), "src", "app.js"));
  if (!inProject) {
    console.error(c("red", "❌ Not inside a FletBox project"));
    console.log(
      c(
        "gray",
        "Run this inside a project folder with src/app.js (create one with: flet-box create <name>)",
      ),
    );
    process.exit(1);
  }
};

/**
 * Main async entry point.  Parses flags, then delegates to the matching
 * command handler via a `switch` on the first positional argument.
 *
 * Unrecognised commands print the help message and exit with code 1.
 *
 * @async
 * @returns {Promise<void>}
 */
async function main() {
  try {
    const flags = parseFlags();

    // `--help` after a command explains it instead of being an argument (a
    // folder named `--help`, a flag named that). `create` already did this
    // for itself; one rule covers every command.
    if ((args[1] === "--help" || args[1] === "-h") && command !== "help") {
      showHelp();
      return;
    }

    switch (command) {
      case "create":
      case "new": {
        // `flet-box create --help` must print the help, not scaffold a folder
        // named `--help`: that stray clone lands inside the project and the
        // structure gate starts reporting SOURCE_OUTSIDE_ROOT for every module
        // in it.
        const rest = args.slice(1);
        if (rest[0] === "--help" || rest[0] === "-h") {
          showHelp();
          break;
        }
        // The name is the first positional wherever it appears: flags may
        // come first (`create --blank myapp`), and --template/--repo consume
        // the token after them, which is never the name.
        let createName = null;
        let createNameAt = -1;
        for (let i = 0; i < rest.length; i++) {
          const arg = rest[i];
          if (arg === "--template" || arg === "--repo") {
            i++;
            continue;
          }
          if (arg.startsWith("-")) continue;
          if (createName === null) {
            createName = arg;
            createNameAt = i;
          }
        }
        if (!createName) {
          console.error(c("red", "❌ Error: Project name required"));
          console.log(
            c(
              "gray",
              "Usage: flet-box create <project-name> [--adaptive|--basic|--blank|--full|--sidebar|--template <name>|--repo user/repo]",
            ),
          );
          process.exit(1);
        }
        // "." means "scaffold here": createProject takes the folder's name.
        if (createName !== "." && !/^[a-z0-9-]+$/i.test(createName)) {
          console.error(
            c(
              "red",
              "❌ Error: Invalid project name. Use only letters, numbers, and hyphens.",
            ),
          );
          process.exit(1);
        }
        // Forward the flags to createProject without the name itself (it is
        // passed separately; forwarding it again reads as a second positional).
        await createProject(createName, rest.filter((_, i) => i !== createNameAt));
        break;
      }

      case "screen":
      case "screens": {
        ensureProject();
        const screenInput = args[1];
        if (!screenInput) {
          console.error(c("red", "❌ Error: Screen name or number required"));
          console.log(c("gray", "Usage: flet-box screen <name>"));
          console.log(c("gray", "       flet-box screen <number> (1-10)"));
          process.exit(1);
        }
        if (args.length > 2) {
          console.warn(c("yellow", `⚠️ Unknown arguments ignored: ${args.slice(2).join(" ")}`));
        }
        await createScreen(screenInput);
        break;
      }

      case "component":
      case "comp": {
        ensureProject();
        const componentInput = args[1];
        if (!componentInput) {
          console.error(
            c("red", "❌ Error: Component name or number required"),
          );
          console.log(c("gray", "Usage: flet-box component <name>"));
          console.log(c("gray", "       flet-box component <number> (1-10)"));
          process.exit(1);
        }
        if (args.length > 2) {
          console.warn(c("yellow", `⚠️ Unknown arguments ignored: ${args.slice(2).join(" ")}`));
        }
        await createComponent(componentInput);
        break;
      }

      case "createBundle":
      case "bundle":
        await createBundle(args[1]);
        break;

      case "release":
        ensureProject();
        await release(args.slice(1));
        break;

      case "check-api":
      case "checkApi":
      case "check":
      case "doctor": {
        const { exitCode } = await checkApi(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      // The two gates that were modules only: nothing in the CLI reached them.
      case "check-lint":
      case "lint": {
        const { exitCode } = await checkLint(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "check-structure":
      case "structure": {
        const { exitCode } = await checkStructure(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "upgrade": {
        const { exitCode } = await upgrade(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "check-syntax":
      case "syntax": {
        const { exitCode } = await checkSyntax(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "unpack": {
        const { exitCode } = await unpack(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "check-ui":
      case "checkUi":
      case "ui": {
        const { exitCode } = await checkUi(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "format": {
        const { exitCode } = await formatFiles(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "verify":
      case "check-all": {
        const { exitCode } = await verify(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "metrics": {
        const { exitCode } = await metrics(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "report": {
        const { exitCode } = await report(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "tools":
      case "toolkit": {
        const { exitCode } = await tools(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "mcp": {
        // Lazy: the stdio server takes over the process, and nothing else in
        // the CLI should pay for loading it.
        const { serveStdio } = await import("./mcp.js");
        serveStdio();
        break;
      }

      case "rag": {
        const { exitCode } = await rag(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "fix": {
        if (args[1] === "ota") {
          const { exitCode } = await fixOta(args.slice(2));
          if (exitCode) process.exit(exitCode);
        } else {
          console.error(c("red", `Unknown fix subcommand: ${args[1] || ""}`.trim()));
          console.log(c("gray", "Use `flet-box fix ota` for the OTA patch, or `flet-box audit-fix` for code repairs."));
          process.exit(1);
        }
        break;
      }

      case "audit-fix":
      case "auditFix":
      case "fix-imports":
      case "fix-path-imports": {
        const { exitCode } = await auditFix(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "to-png":
      case "topng":
      case "convert-images": {
        const { exitCode } = await toPng(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "images":
      case "optimize-images":
      case "imgs": {
        const { exitCode } = await images(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "prune-assets":
      case "prune": {
        const { exitCode } = await pruneAssets(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "transpile":
      case "transpile-ui": {
        const { exitCode } = await transpile(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "native": {
        const { exitCode } = await native(args.slice(1));
        if (exitCode) process.exit(exitCode);
        break;
      }

      case "build":
        // The target is the whole decision (a native build, or the folder the
        // web bundle goes into): defaulting to www/ bundled silently.
        if (!args[1]) {
          console.error(
            c(
              "red",
              "❌ `flet-box build` needs a target: android, ios, or the folder for the web bundle (e.g. `flet-box build www`).",
            ),
          );
          process.exit(1);
        }
        if (args[1] === "android") {
          buildAndroid(args.slice(2));
        } else if (args[1] === "ios") {
          buildIOS(args.slice(2));
        } else {
          await createBundle(args[1]);
        }
        break;

      case "run-native":
      case "runNative":
      case "rn":
        runNative(args.slice(1));
        break;

      case "pkg":
      case "package":
      case "manager":
        await packageManager();
        break;

      case "kill-server":
      case "kill":
      case "killServer":
      case "killsrv":
        await killServer(
          args[1] && /^\d+$/.test(args[1]) ? args[1] : flags.port,
          { dryRun: flags.dryRun },
        );
        break;

      case "run":
      case "dev":
      case "serve":
        ensureProject();
        if (args[1] === "android" || args[1] === "ios") {
          console.log(
            c(
              "dim",
              `ℹ️ \`flet-box run ${args[1]}\` launches the native app — see \`flet-box run-native ${args[1]}\`.`,
            ),
          );
          runNative(args.slice(1));
          break;
        }
        // The server commands are the only ones that pull in `ws`/`chokidar`,
        // which are devDependencies: a consumer installing `flet-box` from npm
        // has neither, so loading them at module scope would break every CLI
        // command for them. Import them when a server is actually started.
        if (flags.verify) {
          console.log(
            c("dim", "🔎 verify is watching src/ — every edit is checked against the gates"),
          );
          watchVerify({
            root: process.cwd(),
            onReport: (report) => {
              console.log("");
              for (const line of formatReport(report)) console.log(line);
              console.log("");
            },
          });
        }
        await (await import("./commands/runServer.js")).runDevServer({
          spaMode: false,
          hotReload: flags.hot,
          port: flags.port,
          askPort: !flags.portExplicit,
          logRequests: flags.logRequests,
        });
        break;

      case "run-bundle":
      case "runBundle":
      case "preview": {
        ensureProject();
        await (await import("./commands/runBundle.js")).runBundle({
          target: bundleTarget(),
          port: flags.port,
          askPort: !flags.portExplicit,
          logRequests: flags.logRequests,
        });
        break;
      }

      case "run-spa":
      case "runSpa":
      case "spa":
        ensureProject();
        await (await import("./commands/runServer.js")).runDevServer({
          spaMode: true,
          hotReload: true,
          port: flags.port,
          askPort: !flags.portExplicit,
          logRequests: flags.logRequests,
        });
        break;

      case "cloudflare":
      case "cf":
      case "demo":
      case "tunnel":
        ensureProject();
        await (await import("./commands/runCloudflare.js")).runCloudflareDemo({
          target: bundleTarget(),
          port: flags.port,
          logRequests: flags.logRequests,
        });
        break;

      case "--version":
      case "-v":
        console.log(`flet-box v${version}`);
        break;

      case "--help":
      case "-h":
      case "help":
        showHelp();
        break;

      default:
        if (command) {
          console.error(c("red", `❌ Unknown command: ${command}`));
          console.log("");
          showHelp();
        } else {
          showHelp();
        }
        process.exit(1);
    }
  } catch (error) {
    console.error(c("red", "❌ CLI Error:"), error.message);
    // Show the full stack trace only when DEBUG is set, to keep normal output clean.
    if (process.env.DEBUG) console.error(error);
    process.exit(1);
  }
}

main();
