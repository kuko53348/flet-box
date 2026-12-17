/**
 * @file bin/commands/native.js
 * @description `flet-box native media-library` — writes the native half of
 * `scanMedia()` into an app's `native/` folder: a Capacitor plugin over
 * MediaStore on Android and over Music/Photos on iOS, behind the one
 * `scan({ type })` the JS side calls on every platform.
 *
 * FletBox is a web framework that runs inside each platform's shell
 * (Capacitor); the bridge exists only where the web cannot go — reading the
 * operating system's media library. In a browser with no shell there is no
 * plugin to write and `scanMedia()` reads the files the user picks instead.
 *
 * The plugin sources used to be dropped into every app `flet-box create`
 * scaffolds, which left a Java file — and a README telling you to copy it —
 * in projects that never scan the device. On demand is the whole point: an
 * app that wants `scanMedia()` asks for the platforms it ships, and the
 * folder stays empty for everyone else.
 *
 * Writes are conservative, because the files land in a project the reader
 * owns and edits: an identical file is reported as up to date, and a
 * different one is refused unless `--force` is given. Nothing is overwritten
 * silently, and when one file conflicts none is written.
 */

import fs from "node:fs";
import path from "node:path";
import { c, section } from "../utils/colors.js";
import {
  mediaLibraryPluginJava,
  mediaLibraryNativeReadme,
  mediaLibraryPluginSwift,
  mediaLibraryNativeReadmeIos,
  newPipePluginJava,
  downloadServiceJava,
  browserActivityJava,
  newPipeNativeReadme,
  mediaSessionPluginJava,
  mediaSessionNativeReadme,
  mediaSessionPluginSwift,
} from "../utils/templates.js";

const USAGE = `Usage: flet-box native <plugin> [options]

Plugins:
  media-library       The device media scan behind scanMedia():
                        native/android/MediaLibraryPlugin.java
                        native/ios/MediaLibraryPlugin.swift
                      (plus the README that explains how to apply each one)
  newpipe             YouTube search/stream/download extraction (Android):
                        native/android/NewPipePlugin.java
                        native/android/DownloadService.java
                        native/android/README-newpipe.md
                      (search, trending, info formats, download/cancel/publish,
                       HD mux and shared-text intent behind the JS data layer)
  media-session       Lock-screen playback widget where the WebView has no
                      JS MediaSession API (Android + iOS):
                        native/android/MediaSessionPlugin.java
                        native/ios/MediaSessionPlugin.swift
                      (plus the README with the manifest lines it needs)

Options:
  --platform <name>   android, ios or all (default: all)
  --root <dir>        Project to write into (default: .)
  --app-id <id>       Java package id, Android only (default: appId from capacitor.config.json)
  --force             Overwrite files that exist with different content
  --quiet             Only the summary line
  --help              This page`;

const JAVA_PACKAGE = /^[a-zA-Z_][a-zA-Z0-9_]*(\.[a-zA-Z_][a-zA-Z0-9_]*)+$/;

/** The appId a generated project declares, or null when there is none to read. */
const appIdFromConfig = (root) => {
  try {
    const config = JSON.parse(fs.readFileSync(path.join(root, "capacitor.config.json"), "utf8"));
    return typeof config.appId === "string" && config.appId ? config.appId : null;
  } catch {
    return null;
  }
};

/**
 * The files one platform of the plugin ships, as source for its native
 * project to compile in.
 *
 * @param {string} platform
 * @param {string} appId
 * @returns {Array<{platform: string, name: string, content: string}>}
 */
const pluginFiles = (platform, appId, plugin = "media-library") => {
  const files = [];
  if (plugin === "newpipe") {
    if (platform === "android" || platform === "all") {
      files.push(
        { platform: "android", name: "NewPipePlugin.java", content: newPipePluginJava(appId) },
        { platform: "android", name: "DownloadService.java", content: downloadServiceJava(appId) },
        { platform: "android", name: "BrowserActivity.java", content: browserActivityJava(appId) },
        { platform: "android", name: "README-newpipe.md", content: newPipeNativeReadme(appId) },
      );
    }
    return files;
  }
  if (plugin === "media-session") {
    if (platform === "android" || platform === "all") {
      files.push(
        { platform: "android", name: "MediaSessionPlugin.java", content: mediaSessionPluginJava(appId) },
        { platform: "android", name: "README-media-session.md", content: mediaSessionNativeReadme() },
      );
    }
    if (platform === "ios" || platform === "all") {
      files.push(
        { platform: "ios", name: "MediaSessionPlugin.swift", content: mediaSessionPluginSwift() },
        { platform: "ios", name: "README-media-session.md", content: mediaSessionNativeReadme() },
      );
    }
    return files;
  }
  if (platform === "android" || platform === "all") {
    files.push(
      { platform: "android", name: "MediaLibraryPlugin.java", content: mediaLibraryPluginJava(appId) },
      { platform: "android", name: "README.md", content: mediaLibraryNativeReadme(appId) },
    );
  }
  if (platform === "ios" || platform === "all") {
    files.push(
      { platform: "ios", name: "MediaLibraryPlugin.swift", content: mediaLibraryPluginSwift() },
      { platform: "ios", name: "README.md", content: mediaLibraryNativeReadmeIos() },
    );
  }
  return files;
};

/**
 * Writes the planned files into `<root>/native/<platform>/`, refusing the
 * whole batch when one of them exists with different content.
 *
 * @param {{root: string, force: boolean, quiet: boolean, print: (line: string) => void}} options
 * @param {Array<{platform: string, name: string, content: string}>} files
 * @returns {{exitCode: number}}
 */
const writePlugin = ({ root, force, quiet, print }, files) => {
  const planned = files.map((file) => {
    const target = path.join(root, "native", file.platform, file.name);
    return {
      ...file,
      target,
      current: fs.existsSync(target) ? fs.readFileSync(target, "utf8") : null,
    };
  });

  const conflicts = planned.filter((file) => file.current !== null && file.current !== file.content);
  if (conflicts.length && !force) {
    for (const file of conflicts) {
      print(c("red", `  ${path.relative(root, file.target)} exists with different content — left untouched.`));
    }
    print(c("yellow", "  Re-run with --force to overwrite them with the framework's version.\n"));
    return { exitCode: 1 };
  }

  const done = new Map();
  for (const file of planned) {
    const state = done.get(file.platform) || { written: 0, upToDate: 0 };
    if (file.current === file.content) {
      state.upToDate += 1;
    } else {
      fs.mkdirSync(path.dirname(file.target), { recursive: true });
      fs.writeFileSync(file.target, file.content, "utf8");
      state.written += 1;
      if (!quiet) print(`  ${c("green", "✅")} Created: ${path.relative(root, file.target)}`);
    }
    done.set(file.platform, state);
  }

  const parts = [...done.entries()].map(([platform, state]) => {
    const bits = [];
    if (state.written) bits.push(`${state.written} written`);
    if (state.upToDate) bits.push(`${state.upToDate} already up to date`);
    return `native/${platform} — ${bits.join(" · ") || "nothing to do"}`;
  });
  print(`\n  ${parts.join(" · ")}\n`);
  return { exitCode: 0 };
};

/**
 * The `native` command: `flet-box native media-library` writes the
 * MediaLibrary plugin source for the chosen platforms into the project.
 *
 * @param {string[]} args - CLI arguments after the command name.
 * @returns {Promise<{exitCode: number}>}
 */
export const native = async(args = []) => {
  const has = (flag) => args.includes(flag);
  const valueOf = (flag) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const print = (line) => console.log(line);

  if (has("--help") || has("-h")) {
    print(USAGE);
    return { exitCode: 0 };
  }

  const consumed = new Set([valueOf("--root"), valueOf("--app-id"), valueOf("--platform")].filter(Boolean));
  const plugin = args.find((arg) => !arg.startsWith("--") && !consumed.has(arg));
  if (plugin !== "media-library" && plugin !== "newpipe" && plugin !== "media-session") {
    if (plugin) print(c("red", `Unknown native plugin: ${plugin}`));
    print(USAGE);
    return { exitCode: 1 };
  }
  if (plugin === "newpipe" && valueOf("--platform") === "ios") {
    print(c("red", "The newpipe plugin is Android only."));
    return { exitCode: 1 };
  }

  const platform = valueOf("--platform") || "all";
  if (!["android", "ios", "all"].includes(platform)) {
    print(c("red", `Unknown platform: ${platform} (android, ios or all)`));
    return { exitCode: 1 };
  }

  const root = path.resolve(valueOf("--root") || ".");
  // Only Android compiles into a Java package, so only it needs the id; an
  // iOS-only write works in a project whose config is not readable yet.
  let appId = null;
  if (platform !== "ios") {
    appId = valueOf("--app-id") || appIdFromConfig(root);
    if (!appId || !JAVA_PACKAGE.test(appId)) {
      print(
        c(
          "red",
          `No Java package id for ${root} — pass --app-id <id>, or run this inside an app created with flet-box create (its capacitor.config.json carries one).`,
        ),
      );
      return { exitCode: 1 };
    }
  }

  const shown = path.relative(process.cwd(), root);
  const where = !shown || shown === "." ? "." : shown.startsWith("..") ? root : shown;
  if (!has("--quiet")) print(section("📱", `native ${plugin} (${platform}) — ${where}`));
  return writePlugin({ root, force: has("--force"), quiet: has("--quiet"), print }, pluginFiles(platform, appId, plugin));
};

export default native;
