#!/usr/bin/env node
/**
 * Guard the shape of the PUBLISHED package, not the checkout.
 *
 * The server commands need `ws` and `chokidar`, so the published package must
 * declare them as production dependencies. Other CLI commands should still run
 * without loading the server. Extract the real tarball and exercise those
 * commands with no node_modules in scope, then verify the server dependencies
 * are declared for normal npm installs.
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fletbox-install-"));

const failures = [];
const fail = (message) => failures.push(message);

try {
  const packed = execFileSync("npm", ["pack", "--pack-destination", tmp], {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  })
    .trim()
    .split("\n")
    .pop();
  const tarball = path.join(tmp, packed);
  if (!fs.existsSync(tarball)) fail(`npm pack did not produce ${packed}`);

  execFileSync("tar", ["-xzf", tarball, "-C", tmp]);
  const pkg = path.join(tmp, "package");
  const cli = path.join(pkg, "bin", "cli.js");
  if (!fs.existsSync(cli)) fail("the tarball has no bin/cli.js");
  const manifest = JSON.parse(fs.readFileSync(path.join(pkg, "package.json"), "utf8"));
  for (const dependency of ["ws", "chokidar"]) {
    if (!manifest.dependencies?.[dependency]) {
      fail(`the installed CLI's server dependency ${dependency} is not a production dependency`);
    }
  }

  // Nothing is installed next to the extracted package: this is a consumer tree.
  const commands = [
    ["--version", "prints the version"],
    ["check-api", "--list", "reads the API surface"],
    ["--help", "shows the command list"],
  ];
  for (const argv of commands) {
    const r = spawnSync(process.execPath, [cli, ...argv], {
      cwd: pkg,
      encoding: "utf8",
      timeout: 60000,
    });
    const label = `flet-box ${argv[0]}`;
    if (r.status !== 0) {
      fail(`${label} exited ${r.status}: ${(r.stderr || "").split("\n")[0]}`);
    } else if (/ERR_MODULE_NOT_FOUND|Cannot find package/.test(r.stderr)) {
      fail(`${label} resolved a devDependency: ${r.stderr.split("\n")[1]}`);
    }
  }

  // A bare `build` used to bundle silently: the target is the whole decision
  // (android, ios, or the folder the web bundle goes into).
  const bareCwd = path.join(tmp, "build-cwd");
  fs.mkdirSync(bareCwd, { recursive: true });
  const bare = spawnSync(process.execPath, [cli, "build"], {
    cwd: bareCwd,
    encoding: "utf8",
    timeout: 60000,
  });
  if (bare.status === 0) fail("flet-box build without a target succeeded");
  if (!/needs a target/.test((bare.stderr || "") + (bare.stdout || ""))) {
    fail("flet-box build without a target did not say what it needs");
  }
  const wroteBuild = fs.readdirSync(bareCwd);
  if (wroteBuild.length) fail(`flet-box build without a target wrote: ${wroteBuild.join(", ")}`);

  // `--help` after a command explains it; it used to be just an argument (a
  // folder named `--help` for build).
  const helpBuild = spawnSync(process.execPath, [cli, "build", "--help"], {
    cwd: bareCwd,
    encoding: "utf8",
    timeout: 60000,
  });
  if (helpBuild.status !== 0) fail(`flet-box build --help exited ${helpBuild.status}`);
  if (!/flet-box/.test(helpBuild.stdout || "")) fail("flet-box build --help printed no help");
  const wroteHelp = fs.readdirSync(bareCwd);
  if (wroteHelp.length) fail(`flet-box build --help wrote: ${wroteHelp.join(", ")}`);

  // Every template opens on the same three starter routes: `/` is a welcome,
  // `/home` describes the framework, and `/ajustes` is the configured Settings
  // screen. Blank keeps the routes with minimal copy and no navigation chrome.
  const starterProblems = (root, label) => {
    const problems = [];
    for (const rel of [
      "src/screens/RootScreen.js",
      "src/screens/HomeScreen.js",
      "src/screens/PreferencesScreen.js",
    ]) {
      if (!fs.existsSync(path.join(root, rel))) problems.push(`${label} has no ${rel}`);
    }
    const read = (rel) => {
      const file = path.join(root, rel);
      return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
    };
    const app = read("src/app.js");
    for (const [route, screen] of [
      ["/", "RootScreen"],
      ["/home", "HomeScreen"],
      ["/ajustes", "PreferencesScreen"],
    ]) {
      if (!app.includes(`'${route}': ${screen}`)) {
        problems.push(`${label} does not route '${route}' to ${screen}`);
      }
    }
    if (!/text: 'Welcome/.test(read("src/screens/RootScreen.js"))) {
      problems.push(`${label} RootScreen is not a welcome screen`);
    }
    const home = read("src/screens/HomeScreen.js");
    if (!home.includes("FletBox") || !/UI framework/.test(home)) {
      problems.push(`${label} HomeScreen does not describe the framework`);
    }
    if (!read("src/screens/PreferencesScreen.js").includes("SettingsScreen")) {
      problems.push(`${label} Settings screen is not configured with SettingsScreen`);
    }
    return problems;
  };

  // `create .` scaffolds the current folder instead of refusing an existing one.
  const hereCwd = path.join(tmp, "create-here");
  fs.mkdirSync(hereCwd, { recursive: true });
  const here = spawnSync(process.execPath, [cli, "create", ".", "--blank"], {
    cwd: hereCwd,
    encoding: "utf8",
    timeout: 120000,
  });
  if (here.status !== 0) {
    fail(`flet-box create . exited ${here.status}: ${((here.stdout || "") + (here.stderr || "")).split("\n").find((l) => l.trim()) || ""}`);
  } else if (!fs.existsSync(path.join(hereCwd, "src", "app.js"))) {
    fail("flet-box create . did not scaffold the current folder");
  } else {
    for (const problem of starterProblems(hereCwd, "the --blank project")) fail(problem);
    const blankHome = fs.readFileSync(path.join(hereCwd, "src", "screens", "HomeScreen.js"), "utf8");
    if (/FRAMEWORK_FEATURES|SPACING_STEPS|COLOR_ROLES/.test(blankHome)) {
      fail("the --blank project carries the full framework page instead of minimal copy");
    }
  }

  // The default project is the adaptive shell: one plain create gives a
  // drawer + bottom bar on a phone and a sidebar on a desktop, not an opt-in.
  const adaptiveCwd = path.join(tmp, "create-default");
  fs.mkdirSync(adaptiveCwd, { recursive: true });
  const adaptive = spawnSync(process.execPath, [cli, "create", "adaptive-default", "--quiet"], {
    cwd: adaptiveCwd,
    encoding: "utf8",
    timeout: 120000,
  });
  if (adaptive.status !== 0) {
    fail(
      `flet-box create (default) exited ${adaptive.status}: ${((adaptive.stdout || "") + (adaptive.stderr || "")).split("\n").find((l) => l.trim()) || ""}`,
    );
  } else {
    const adaptiveRoot = path.join(adaptiveCwd, "adaptive-default");
    for (const rel of [
      "src/components/layouts/Sidebar.js",
      "src/components/layouts/BottomNav.js",
      "src/screens/ProfileScreen.js",
    ]) {
      if (!fs.existsSync(path.join(adaptiveRoot, rel))) {
        fail(`the default project is not the adaptive template: missing ${rel}`);
      }
    }
    for (const problem of starterProblems(adaptiveRoot, "the default project")) fail(problem);
    const defaultHome = fs.readFileSync(path.join(adaptiveRoot, "src", "screens", "HomeScreen.js"), "utf8");
    if (!defaultHome.includes("FRAMEWORK_FEATURES")) {
      fail("the default HomeScreen does not carry the framework description");
    }
    const adaptiveApp = fs.readFileSync(path.join(adaptiveRoot, "src", "app.js"), "utf8");
    for (const needle of ["leftNavBar", "bottomBar", "onBreakpointChange"]) {
      if (!adaptiveApp.includes(needle)) {
        fail(`the default app.js does not build the adaptive shell (no ${needle})`);
      }
    }
    // The default template must pass the gates a consumer runs on it: a
    // scaffold that ships a non-canonical file or an unlabeled field makes the
    // first `flet-box verify` a correction instead of a clean start.
    const modules = path.join(adaptiveRoot, "node_modules");
    fs.mkdirSync(modules, { recursive: true });
    fs.symlinkSync(pkg, path.join(modules, "flet-box"), "dir");
    const verified = spawnSync(process.execPath, [cli, "verify", "--no-tests", "--root", adaptiveRoot], {
      cwd: adaptiveRoot,
      encoding: "utf8",
      timeout: 120000,
    });
    if (verified.status !== 0) {
      const findings = ((verified.stdout || "") + (verified.stderr || ""))
        .split("\n")
        .filter((line) => /✗|error\(s\)|not in canonical|UNLABELED/.test(line))
        .slice(0, 4)
        .join(" | ");
      fail(`the default project fails its own verify: ${findings || "exit " + verified.status}`);
    }
  }

  // `--basic` still hands back the fixed AppBar + Drawer layout.
  const basicCwd = path.join(tmp, "create-basic");
  fs.mkdirSync(basicCwd, { recursive: true });
  const basic = spawnSync(process.execPath, [cli, "create", "basic-no-flag", "--basic", "--quiet"], {
    cwd: basicCwd,
    encoding: "utf8",
    timeout: 120000,
  });
  if (basic.status !== 0) {
    fail(
      `flet-box create --basic exited ${basic.status}: ${((basic.stdout || "") + (basic.stderr || "")).split("\n").find((l) => l.trim()) || ""}`,
    );
  } else if (fs.existsSync(path.join(basicCwd, "basic-no-flag", "src/components/layouts/Sidebar.js"))) {
    fail("flet-box create --basic scaffolded the adaptive template instead of the basic one");
  } else {
    for (const problem of starterProblems(path.join(basicCwd, "basic-no-flag"), "the --basic project")) fail(problem);
  }

  // The remaining templates share the same starter routes too.
  for (const [name, flag] of [["full", "--full"], ["sidebar", "--sidebar"]]) {
    const cwd = path.join(tmp, `create-${name}`);
    fs.mkdirSync(cwd, { recursive: true });
    const scaffold = spawnSync(process.execPath, [cli, "create", `${name}-app`, flag, "--quiet"], {
      cwd,
      encoding: "utf8",
      timeout: 120000,
    });
    if (scaffold.status !== 0) {
      fail(`flet-box create ${flag} exited ${scaffold.status}: ${((scaffold.stdout || "") + (scaffold.stderr || "")).split("\n").find((l) => l.trim()) || ""}`);
    } else {
      for (const problem of starterProblems(path.join(cwd, `${name}-app`), `the ${name} project`)) fail(problem);
    }
  }

  // `lint` and `structure` existed as command modules but not in the dispatch.
  const lintCwd = path.join(tmp, "lint-cwd");
  fs.mkdirSync(path.join(lintCwd, "src"), { recursive: true });
  fs.writeFileSync(
    path.join(lintCwd, "src", "app.js"),
    'import { Text } from "flet-box";\nexport const App = () => Text({ text: "hi" });\n',
  );
  for (const name of ["lint", "structure", "syntax"]) {
    const r = spawnSync(process.execPath, [cli, name, "--root", lintCwd], {
      cwd: lintCwd,
      encoding: "utf8",
      timeout: 60000,
    });
    if (r.status !== 0) {
      fail(`flet-box ${name} exited ${r.status}: ${((r.stdout || "") + (r.stderr || "")).split("\n")[0]}`);
    }
  }

  // `upgrade` plans the install (and the follow-up scripts) without touching
  // the network: the dry run is the part that can be proven offline.
  const upgradeCwd = path.join(tmp, "upgrade-cwd");
  fs.mkdirSync(upgradeCwd, { recursive: true });
  fs.writeFileSync(
    path.join(upgradeCwd, "package.json"),
    JSON.stringify({ name: "app", dependencies: { "flet-box": "^1.2.0" }, scripts: { fix: "node x", api: "node y" } }),
  );
  const upgradeRun = spawnSync(process.execPath, [cli, "upgrade", "--dry-run"], {
    cwd: upgradeCwd,
    encoding: "utf8",
    timeout: 60000,
  });
  if (upgradeRun.status !== 0) fail(`flet-box upgrade --dry-run exited ${upgradeRun.status}`);
  for (const needle of ["npm install flet-box@latest", "npm run fix", "npm run api"]) {
    if (!String(upgradeRun.stdout || "").includes(needle)) fail(`upgrade plan dropped: ${needle}`);
  }

  // api.json is what an agent builds calls from: every prop needs its semantic
  // kind (colour, length, callback…) and every widget its content slots.
  const unpacked = spawnSync(process.execPath, [cli, "unpack", "Button", "--json"], {
    cwd: pkg,
    encoding: "utf8",
    timeout: 60000,
  });
  if (unpacked.status !== 0) fail(`flet-box unpack Button --json exited ${unpacked.status}`);
  let buttonData = null;
  try {
    buttonData = JSON.parse(unpacked.stdout);
  } catch {
    fail("flet-box unpack Button --json did not print JSON");
  }
  if (buttonData) {
    if (!Array.isArray(buttonData.slots) || !buttonData.slots.includes("child")) {
      fail("unpack dropped the content slots");
    }
    const widthProp = (buttonData.props || []).find((entry) => entry.prop === "width");
    if (!widthProp || !widthProp.semanticKind) fail("unpack dropped the semantic kind");
  }

  // `create --help` must print the help, not scaffold a folder named `--help`:
  // that clone lands inside the project and the structure gate then reports
  // SOURCE_OUTSIDE_ROOT for every module in it — twice in the app that hit it.
  const helpCwd = path.join(tmp, "help-cwd");
  fs.mkdirSync(helpCwd, { recursive: true });
  const help = spawnSync(process.execPath, [cli, "create", "--help"], {
    cwd: helpCwd,
    encoding: "utf8",
    timeout: 60000,
  });
  if (help.status !== 0) fail(`flet-box create --help exited ${help.status}`);
  const wrote = fs.readdirSync(helpCwd);
  if (wrote.length) fail(`flet-box create --help wrote: ${wrote.join(", ")}`);
  if (!/create <name>/.test(help.stdout)) fail("flet-box create --help did not print the help");

  const scaffoldCwd = path.join(tmp, "scaffold-cwd");
  const project = path.join(scaffoldCwd, "app");
  fs.mkdirSync(path.join(project, "src", "screens"), { recursive: true });
  fs.mkdirSync(path.join(project, "src", "components"), { recursive: true });
  fs.writeFileSync(path.join(project, "src", "app.js"), "export {};\n");
  const generated = spawnSync(process.execPath, [cli, "screen", "Home"], {
    cwd: project,
    encoding: "utf8",
    timeout: 60000,
  });
  if (generated.status !== 0 || !fs.existsSync(path.join(project, "src", "screens", "HomeScreen.js"))) {
    fail("flet-box screen Home did not create its file");
  }
  const component = spawnSync(process.execPath, [cli, "component", "Card"], {
    cwd: project,
    encoding: "utf8",
    timeout: 60000,
  });
  if (component.status !== 0 || !fs.existsSync(path.join(project, "src", "components", "Card.js"))) {
    fail("flet-box component Card did not create its file");
  }

  for (const [command, name, escapedFile] of [
    ["screen", "../../../escapedScreen", path.join(scaffoldCwd, "escapedScreenScreen.js")],
    ["component", "../../../escapedComponent", path.join(scaffoldCwd, "escapedComponent.js")],
  ]) {
    const result = spawnSync(process.execPath, [cli, command, name], {
      cwd: project,
      encoding: "utf8",
      timeout: 60000,
    });
    if (result.status !== 1) fail(`flet-box ${command} did not reject a path-like generated name (status ${result.status})`);
    if (fs.existsSync(escapedFile)) fail(`flet-box ${command} wrote outside the project`);
  }
  const emptyBatch = spawnSync(process.execPath, [cli, "screen", "0"], {
    cwd: project,
    encoding: "utf8",
    timeout: 60000,
  });
  if (emptyBatch.status !== 1) fail(`flet-box screen 0 did not reject an empty batch (status ${emptyBatch.status})`);

  // The docs ship for the offline agent, so a release that drops them is a
  // release where `npm run check` stops being able to explain itself.
  const docs = path.join(pkg, "docs", "widget");
  if (!fs.existsSync(docs)) fail("the tarball has no docs/widget/");
  else if (fs.readdirSync(docs).length < 40) fail(`docs/widget has only ${fs.readdirSync(docs).length} pages`);

  // The CI files a consumer gets are built here, not in the repo — this repo's
  // own `.github/` is a different thing. Read the templates out of the tarball
  // (importing them also proves they need nothing but Node) and hold the
  // contract that `flet-box create` promises: the site publishes on a push,
  // the OTA manifest publishes only on a tag, and the address is in the log.
  const templates = await import(
    path.join(pkg, "bin", "utils", "templates.js")
  );
  const web = templates.githubWorkflow("Check App", "https://octocat.check-app/");
  const native = templates.nativeWorkflow("Check App");
  if (typeof web !== "string" || typeof native !== "string") {
    fail("create has no workflow templates to write");
  } else {
    const deployLines = web
      .split("\n")
      .filter((l) => /Upload Pages artifact|Deploy to GitHub Pages/.test(l))
      .length;
    if (deployLines !== 2) fail(`the web workflow lost a Pages step (${deployLines}/2)`);
    // Neither Pages step may be gated on a tag again: that is the bug the user
    // reports as "the Actions ran green and no website was created".
    if (/if: startsWith\(github.ref, 'refs\/tags\/v'\)/.test(web)) {
      fail("the web workflow gates Pages on a release tag, so a push publishes nothing");
    }
    // Two jobs, like the docs site: only the deploy job can reach Pages, so a
    // bundle that fails to build cannot replace the live site.
    const deployJob = web.split("\n  deploy:")[1];
    if (!deployJob || !/needs: build/.test(deployJob)) {
      fail("the web workflow has no deploy job that waits for the build");
    } else {
      if (!/actions\/deploy-pages@v5/.test(deployJob)) {
        fail("the web workflow's deploy job does not deploy");
      }
      if (/actions\/deploy-pages@v5/.test(web.split("\n  deploy:")[0])) {
        fail("the web workflow deploys from the build job, so a failed build can still replace the site");
      }
      if (!/name: github-pages/.test(deployJob)) {
        fail("the web workflow lost the github-pages environment on the deploy job");
      }
    }
    // The release gate has to survive as a *decision*, not as a ref test: a run
    // that starts from a tag cannot deploy at all (the github-pages environment
    // only accepts the default branch), so the workflow reads the tags pointing
    // at the commit it built instead of github.ref.
    if (!/git tag --points-at HEAD/.test(web) || !/rm -f www\/config\.json/.test(web)) {
      fail("the web workflow no longer strips www/config.json from a non-release build");
    }
    if (/startsWith\(github\.ref, 'refs\/tags\/v'\)/.test(web)) {
      fail("the web workflow gates the OTA feed on github.ref again — a tag run cannot deploy, so that branch is dead code");
    }
    if (!/pages: write/.test(web) || !/id-token: write/.test(web)) {
      fail("the web workflow lost the Pages permissions the deploy step needs");
    }
    // `environment.url` also mentions page_url, so match the log lines: the
    // user asked to be able to read the address from the run output. Two
    // different moments matter — the address before the deploy runs (so a green
    // run with no site is explainable) and the annotation after it.
    if (!/site: [^\n]*github\.io/.test(web)) {
      fail("the web workflow never prints the site address before deploying");
    }
    if (!/::notice [^\n]*steps\.deployment\.outputs\.page_url/.test(web)) {
      fail("the web workflow publishes no run annotation with the address");
    }
    if (!/Settings -> Pages/.test(web)) {
      fail("the web workflow no longer says which setting makes the deploy land");
    }
    // The address is in the file text, not only in the log: `create --repo`
    // writes the Pages URL the repo implies into the header, so build.yml
    // explains itself to anyone who opens it on GitHub before reading a step.
    if (!/^# This app goes live at:\n#   https:\/\/octocat\.check-app\/$/m.test(web)) {
      fail("the web workflow does not name the Pages address its repo implies");
    }
    // The split the user asked for: web on every push, natives only by hand.
    if (!/Web: AUTOMATIC/.test(web) || !/build-native\.yml/.test(web)) {
      fail("the web workflow no longer says the web is automatic and Android/iOS are manual");
    }
    if (!/^on:\s*\n\s*workflow_dispatch:/m.test(native) || /on:\s*\n\s*push:/m.test(native)) {
      fail("the native workflow runs on a push again (a macOS runner is not free)");
    }
    if (/deploy-pages|upload-pages-artifact/.test(native)) {
      fail("the native workflow publishes the site, which build.yml already does");
    }
    if (!/inputs\.platform == 'android'/.test(native) || !/inputs\.platform == 'ios'/.test(native)) {
      fail("the native workflow lost the platform choice");
    }
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (failures.length) {
  console.error(`check-cli-install: ${failures.length} problem(s) with the published package`);
  for (const f of failures) console.error(`  · ${f}`);
  process.exit(1);
}
console.log("check-cli-install: the packed CLI runs with no node_modules in scope");
