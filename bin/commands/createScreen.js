/**
 * @file bin/commands/createScreen.js
 * @description Generates one or more FletBox screen files inside `src/screens/`.
 *
 * Accepts either a screen name (e.g. `Settings`) or an integer (1–10) to
 * generate a numbered batch (`Screen1`, `Screen2`, …).  After creation the
 * command prints the import snippets and route entries needed to wire the new
 * screens into `src/app.js`.
 */

import fs from "fs";
import path from "path";
import { c, gradient, rainbow, section } from "../utils/colors.js";
import { assertCliName, parseBatchCount } from "../utils/cliNames.js";

/**
 * Returns the source code for a new FletBox screen module.
 *
 * The generated screen shows a centred gradient icon, a heading, a subtitle,
 * and a pair of Back / Next action buttons — enough structure to be useful
 * immediately without being opinionated about business logic.
 *
 * @param {string} name - PascalCase screen name used for the export identifier.
 *   The file will be named `${name}Screen.js` and the export `${name}Screen`.
 * @returns {string} JavaScript source code for the screen file.
 */
const screenTemplate = (name) => `// screens/${name}Screen.js
import {
    Container, Column, Row, Text, Icon, Button, gradient, colors,
} from 'flet-box';

export const ${name}Screen = () => {
    return Container({
        flex: 1,
        padding: 16,
        child: Column({
            justifyContent: 'center',
            alignItems: 'center',
            gap: 18,
            children: [
                Container({
                    width: 96,
                    height: 96,
                    borderRadius: 999,
                    gradient: gradient('linear', ['#6366f1', '#a855f7'], 135),
                    boxShadow: '0 12px 32px rgba(99, 102, 241, 0.45)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    child: Icon({ name: 'rocket_launch', size: 44, color: colors.onPrimary }),
                }),
                Text({ text: '${name}', size: 24, weight: 'bold', color: colors.primary }),
                Text({
                    text: 'Touch the world with FletBox ✨',
                    size: 14,
                    color: colors.textSecondary,
                    align: 'center',
                }),
                Row({
                    gap: 12,
                    alignItems: 'center',
                    children: [
                        Button({
                            text: 'Back',
                            variant: 'outlined',
                            iconLeft: 'arrow_back',
                            onPress: () => history.back(),
                        }),
                        Button({
                            text: 'Next',
                            iconRight: 'arrow_forward',
                            gradient: gradient('linear', ['#6366f1', '#8b5cf6'], 135),
                            onPress: () => console.log('Next'),
                        }),
                    ],
                }),
            ],
        }),
    });
};

export default ${name}Screen;
`;

/**
 * Scaffolds one or more screen files in the current project's `src/screens/` directory.
 *
 * When `input` is a numeric string the function generates that many screens
 * (capped at 10) named `Screen1Screen.js` … `Screen<n>Screen.js`.  When it
 * is a plain name it generates a single file named `<input>Screen.js`.
 *
 * After writing the files the command prints ready-to-paste import statements
 * and route object entries so developers can wire them up in `src/app.js`
 * without searching for the correct syntax.
 *
 * Existing files are skipped with a warning — the command never overwrites work.
 *
 * @async
 * @param {string} input - Either a screen name (e.g. `"Settings"`) or a
 *   numeric string (e.g. `"3"`) to batch-create numbered screens.
 * @returns {Promise<void>}
 */
export const createScreen = async(input) => {
  const projectRoot = process.cwd();
  const screensDir = path.join(projectRoot, "src", "screens");

  // A project is recognised by its app entry, not by this one folder: a
  // blank scaffold has no src/screens yet, and refusing there only sent the
  // user to create the project they were already standing in.
  if (!fs.existsSync(path.join(projectRoot, "src", "app.js"))) {
    console.error(
      c("red", '❌ Not a FletBox project. Run "flet-box create my-app" first.'),
    );
    process.exit(1);
  }

  const screenNames = [];

  // Numeric input: create a batch of sequentially numbered screens (max 10).
  // Names are validated before any write, so a path-like input cannot escape
  // `src/screens/` and a count of 0 cannot silently create nothing.
  const count = parseBatchCount(input, "screen");
  if (count === null) {
    assertCliName(input, "screen");
    screenNames.push(input);
  } else {
    for (let i = 1; i <= count; i++) {
      screenNames.push(`Screen${i}`);
    }
  }

  // Created only after the names are known good: a rejected name must not
  // leave an empty folder behind in a project that never had one.
  fs.mkdirSync(screensDir, { recursive: true });

  let created = 0;
  const createdFiles = [];
  for (const name of screenNames) {
    const fileName = `${name}Screen.js`;
    const filePath = path.join(screensDir, fileName);

    // Case-insensitive too: on a case-sensitive filesystem `settings` and
    // `Settings` are different files sharing one lowercase route.
    const alreadyThere =
      fs.existsSync(filePath) ||
      fs.readdirSync(screensDir).some((f) => f.toLowerCase() === fileName.toLowerCase());
    if (alreadyThere) {
      // Skip with a warning — never overwrite existing screens.
      console.log(c("yellow", `  ⚠️ ${gradient(fileName, "#fbbf24", "#fb923c")} already exists, skipping ...`));
    } else {
      fs.writeFileSync(filePath, screenTemplate(name));
      createdFiles.push(fileName);
      created++;
    }
  }

  console.log(`\n${section("🎨", "SCREENS GENERATED")}`);
  createdFiles.forEach((f) =>
    console.log(`  ${c("brightGreen", "✔")} ${rainbow(f)}`),
  );

  // Print wiring instructions for the files actually created — re-printing a
  // skipped name would duplicate an import the user already pasted.
  if (created > 0) {
    const createdNames = createdFiles.map((f) => f.replace(/Screen\.js$/, ""));
    const appPath = path.join(projectRoot, "src", "app.js");
    const appText = fs.existsSync(appPath) ? fs.readFileSync(appPath, "utf8") : "";
    const hasRoutes = /\broutes\b/.test(appText);
    console.log(`\n${section("🔌", "WIRE THEM UP in src/app.js")}`);
    if (!hasRoutes) {
      console.log(
        c("gray", "  (src/app.js has no routes object yet — give Scaffold a routes map like the one below.)"),
      );
    }
    createdNames.forEach((name) => {
      console.log(`  ${c("brightCyan", "import")} { ${rainbow(`${name}Screen`)} } ${c("brightCyan", "from")} '${c("gray", `./screens/${name}Screen.js`)}';`);
    });
    console.log("");
    createdNames.forEach((name) => {
      console.log(
        `  ${c("brightMagenta", "·")} '/${c("brightMagenta", name.toLowerCase())}': { body: ${rainbow(`${name}Screen`)} },`,
      );
    });
  }

  console.log(
    `\n${gradient(" ✅ " + created + " screen(s) created! ", "#34d399", "#22d3ee")}\n`,
  );
};
