// widgets/SettingsScreen.js
/** @file SettingsScreen.js
 * The default Settings page of a new app: appearance (theme, icons,
 * background), language, and About with both repositories plus a button that
 * demonstrates the error report. Everything is a prop so an app can trim it.
 */
import { Column } from "./Column.js";
import { Row } from "./Row.js";
import { Text } from "./Text.js";
import { Icon } from "./Icon.js";
import { Button } from "./Button.js";
import { Container } from "./Container.js";
import { BottomSheet } from "./BottomSheet.js";
import { Modal } from "./Modal.js";
import { ThemeSystem } from "./ThemeSystem.js";
import { colors, setTheme, getTheme, applySystemTheme, isSystemTheme, useSystemTheme } from "../utils/themes.js";
import { getUiPref, setUiPref } from "../utils/uiPrefs.js";

const openLink = (url) => {
  if (url && typeof window !== "undefined") window.open(url, "_blank", "noopener");
};

// The battery guide's buttons land on system screens, which only the native
// MediaLibrary plugin can open (intents). Without the plugin (web build, or
// an APK that predates it) the whole section stays hidden instead of
// pointing at dead controls.
const mediaLibraryPlugin = () =>
  typeof globalThis !== "undefined" ? globalThis.Capacitor?.Plugins?.MediaLibrary ?? null : null;

const openNativeSetting = async(method) => {
  const plugin = mediaLibraryPlugin();
  if (!plugin?.[method]) return;
  try {
    await plugin[method]();
  } catch (_) {}
};

const section = (label) =>
  Text({
    text: String(label).toUpperCase(),
    size: 12,
    weight: "700",
    letterSpacing: 1.2,
    color: colors.textSecondary,
    paddingTop: 24,
    paddingBottom: 8,
    paddingLeft: 16,
    paddingRight: 16,
  });

const row = (icon, title, subtitle, trailing, onPress) =>
  Row({
    width: "100%",
    gap: 12,
    paddingTop: 12,
    paddingBottom: 12,
    paddingLeft: 16,
    paddingRight: 16,
    alignItems: "center",
    cursor: onPress ? "pointer" : "default",
    onPress,
    children: [
      Icon({ name: icon, size: 22, color: colors.text }),
      Column({
        flex: 1,
        gap: 4,
        children: [
          Text({ text: title, size: 16, weight: "500", color: colors.text }),
          subtitle ? Text({ text: subtitle, size: 12, color: colors.textSecondary, lineHeight: 1.4 }) : null,
        ].filter(Boolean),
      }),
      trailing || (onPress ? Icon({ name: "chevron_right", size: 20, color: colors.textSecondary }) : null),
    ].filter(Boolean),
  });

const choiceSheet = (title, options, value, onPick) => {
  const host = Column({ width: "100%", gap: 4 });
  const sheet = BottomSheet({ title, content: host });
  const paint = () => {
    host.update({
      children: options.map((option) =>
        Row({
          width: "100%",
          gap: 12,
          padding: 16,
          alignItems: "center",
          cursor: "pointer",
          onPress: () => {
            onPick(option.id);
            paint();
            sheet.close();
          },
          children: [
            Text({ text: option.label, size: 16, color: colors.text, flex: 1 }),
            option.id === value ? Icon({ name: "check", size: 20, color: colors.primary }) : null,
          ].filter(Boolean),
        }),
      ),
    });
  };
  paint();
  sheet.open();
  return sheet;
};

/**
 * @typedef {Object} SettingsScreenProps
 * @property {string} [appName] - Shown in About.
 * @property {string} [appVersion]
 * @property {string} [appRepo] - `"owner/repo"` of this app (its error reports).
 * @property {string} [frameworkRepo] - `"owner/repo"` of FletBox itself.
 * @property {Array<{id: string, label: string}>} [languages]
 * @property {string} [language]
 * @property {(id: string) => void} [onLanguage]
 * @property {Array<{id: string, label: string}>} [backgrounds]
 * @property {string} [background]
 * @property {(id: string) => void} [onBackground]
 * @property {Array<{id: string, label: string}>} [iconPacks]
 * @property {string} [iconPack]
 * @property {(id: string) => void} [onIconPack]
 * @property {boolean} [backgroundGuide=true] - Shows the "Background playback"
 *   section (battery/autostart shortcuts) when the native MediaLibrary plugin
 *   is present; pass false to hide it on a native build.
 */

/**
 * A complete, neutral Settings screen a new app can mount at `/ajustes`:
 * appearance (theme, icon pack, background), language and About with the
 * framework and app repositories, plus a working error-report example.
 *
 * @param {SettingsScreenProps} [props]
 * @returns {HTMLElement}
 */
export const SettingsScreen = (props = {}) => {
  const {
    appName = "FletBox App",
    appVersion = "1.0.0",
    appRepo = null,
    frameworkRepo = "kuko53348/flet-box",
    languages = [],
    language,
    onLanguage,
    backgrounds = [],
    background,
    onBackground,
    iconPacks = [
      { id: "filled", label: "Filled" },
      { id: "rounded", label: "Rounded" },
      { id: "rounded-medium", label: "Rounded Medium" },
      { id: "outlined", label: "Outlined" },
      { id: "sharp", label: "Sharp" },
    ],
    iconPack = getUiPref("icons"),
    onIconPack,
    navStyles = [
      { id: "solid", label: "Solid" },
      { id: "glass", label: "Glass (blur)" },
      { id: "rounded", label: "Rounded" },
    ],
    navStyle = getUiPref("nav"),
    onNavStyle,
    barThemes = [
      { id: "solid", label: "Solid" },
      { id: "glass", label: "Liquid glass" },
      { id: "neon", label: "Neon" },
      { id: "floating", label: "Floating pill" },
      { id: "bounce", label: "Bounce" },
      { id: "spotlight", label: "Spotlight" },
      { id: "neon-wave", label: "Neon wave" },
    ],
    barTheme = getUiPref("bartheme"),
    onBarTheme,
    appBarTheme = getUiPref("appbar"),
    onAppBarTheme,
    // The sidebar's pin and rail anchor: the app owns the value (a pref) and
    // applies it to its CollapsibleSideBar.
    sidebarPinned = true,
    onSidebarPinned,
    railPosition = "center",
    onRailPosition,
    railPositions = [
      { id: "top", label: "Top" },
      { id: "center", label: "Center" },
      { id: "bottom", label: "Bottom" },
    ],
    backgroundGuide = true,
    // The community group (one row above Appearance) and the project's
    // license (in About). Both come from the app: the framework has no group.
    communityUrl = null,
    license = "",
  } = props;

  const themeLabel = () => (isSystemTheme() ? "System" : getTheme() === "dark" ? "Dark" : "Light");
  // The row opens the framework's whole theme panel (brightness, both, contrast,
  // the accent families and a custom color) instead of a three-item sheet.
  let themeModal = null;
  const refreshThemeLabel = () =>
    themeRow.update({ children: [...[...themeRow.children].slice(0, 2), Text({ text: themeLabel(), size: 14, color: colors.textSecondary })] });
  const themeRow = row("contrast", "Theme", themeLabel(), null, () => {
    if (!themeModal) {
      themeModal = Modal({
        title: "Theme",
        "aria-label": "Theme",
        content: Column({
          width: "100%",
          gap: 12,
          children: [ThemeSystem({ onChange: refreshThemeLabel })],
        }),
        actions: [Button({ text: "Done", onPress: () => themeModal?.close() })],
        width: "92vw",
        maxWidth: 520,
        maxHeight: "80vh",
        padding: 16,
        borderRadius: 16,
        closeOnOverlayClick: true,
        closeOnEsc: true,
        showCloseButton: true,
      });
    }
    themeModal.open();
  });

  // Language: one row with the current value, the list in a modal (same
  // shape as the theme panel).
  let languageModal = null;
  const languageRow = row(
    "translate",
    "Language",
    languages.find((item) => item.id === language)?.label || language || "",
    null,
    () => {
      if (!languageModal) {
        languageModal = Modal({
          title: "Language",
          "aria-label": "Language",
          content: Column({
            width: "100%",
            gap: 4,
            children: languages.map((item) =>
              row("translate", item.label, null, item.id === language ? Icon({ name: "check", size: 20, color: colors.primary }) : null, () => {
                onLanguage?. (item.id);
                languageModal?.close();
              }),
            ),
          }),
          actions: [Button({ text: "Done", onPress: () => languageModal?.close() })],
          width: "92vw",
          maxWidth: 520,
          padding: 16,
          borderRadius: 16,
          closeOnOverlayClick: true,
          closeOnEsc: true,
          showCloseButton: true,
        });
      }
      languageModal.open();
    },
  );

  const iconRow = row("interests", "Icons", iconPacks.find((pack) => pack.id === iconPack)?.label || iconPack, null, () => {
    choiceSheet("Icons", iconPacks, getUiPref("icons"), (id) => {
      setUiPref("icons", id);
      onIconPack?. (id);
      iconRow.update({ children: [...[...iconRow.children].slice(0, 2), Text({ text: iconPacks.find((pack) => pack.id === id)?.label || id, size: 14, color: colors.textSecondary })] });
    });
  });

  // The web navbar / drawer theme: one attribute read by the sidebar shell.
  const navRow = row("dock_to_right", "Collapsible bar", navStyles.find((item) => item.id === navStyle)?.label || navStyle, null, () => {
    choiceSheet("Collapsible bar", navStyles, getUiPref("nav"), (id) => {
      setUiPref("nav", id);
      onNavStyle?. (id);
      navRow.update({ children: [...[...navRow.children].slice(0, 2), Text({ text: navStyles.find((item) => item.id === id)?.label || id, size: 14, color: colors.textSecondary })] });
    });
  });

  // Pin: expanded (the full panel) or the icon rail. The value lives in the
  // app, which passes it to CollapsibleSideBar; a local shadow keeps the sheet's
  // check mark honest until the app re-renders the screen.
  let pinnedValue = sidebarPinned;
  const pinRow = row("push_pin", "Pin sidebar", pinnedValue ? "Pinned" : "Icon rail", null, () => {
    choiceSheet(
      "Pin sidebar",
      [
        { id: "pinned", label: "Pinned (expanded)" },
        { id: "rail", label: "Icon rail" },
      ],
      pinnedValue ? "pinned" : "rail",
      (id) => {
        pinnedValue = id === "pinned";
        onSidebarPinned?. (pinnedValue);
        pinRow.update({ children: [...[...pinRow.children].slice(0, 2), Text({ text: pinnedValue ? "Pinned" : "Icon rail", size: 14, color: colors.textSecondary })] });
      },
    );
  });

  // Where the rail sits vertically (and where the expanded panel anchors).
  let railValue = railPosition;
  const railRow = row("align_vertical_center", "Rail position", railPositions.find((item) => item.id === railValue)?.label || railValue, null, () => {
    choiceSheet("Rail position", railPositions, railValue, (id) => {
      railValue = id;
      onRailPosition?. (id);
      railRow.update({ children: [...[...railRow.children].slice(0, 2), Text({ text: railPositions.find((item) => item.id === id)?.label || id, size: 14, color: colors.textSecondary })] });
    });
  });

  const barRow = row("tune", "Bottom navigation", barThemes.find((item) => item.id === barTheme)?.label || barTheme, null, () => {
    choiceSheet("Bottom navigation", barThemes, getUiPref("bartheme"), (id) => {
      setUiPref("bartheme", id);
      onBarTheme?. (id);
      barRow.update({ children: [...[...barRow.children].slice(0, 2), Text({ text: barThemes.find((item) => item.id === id)?.label || id, size: 14, color: colors.textSecondary })] });
    });
  });

  const appBarRow = row("web_asset", "App bar", ["solid", "glass", "neon", "floating"].includes(appBarTheme) ? appBarTheme : "solid", null, () => {
    const options = [
      { id: "solid", label: "solid" },
      { id: "glass", label: "glass" },
      { id: "neon", label: "neon" },
      { id: "floating", label: "floating" },
    ];
    choiceSheet("App bar", options, getUiPref("appbar"), (id) => {
      setUiPref("appbar", id);
      onAppBarTheme?. (id);
      appBarRow.update({ children: [...[...appBarRow.children].slice(0, 2), Text({ text: id, size: 14, color: colors.textSecondary })] });
    });
  });

  let backgroundValue = background;
  const backgroundRow = backgrounds.length
    ? row("wallpaper", "Background", backgrounds.find((item) => item.id === backgroundValue)?.label || "", null, () => {
        choiceSheet("Background", backgrounds, backgroundValue, (id) => {
          backgroundValue = id;
          onBackground?. (id);
          backgroundRow.update({ children: [...[...backgroundRow.children].slice(0, 2), Text({ text: backgrounds.find((item) => item.id === id)?.label || id, size: 14, color: colors.textSecondary })] });
        });
      })
    : null;

  const linkRow = (icon, title, repo) =>
    repo ? row(icon, title, repo, Icon({ name: "open_in_new", size: 18, color: colors.textSecondary }), () => openLink(`https://github.com/${repo}`)) : null;

  // About lives in a modal now, opened from the row under Community group:
  // the page keeps only what the reader acts on, the credits and the sample
  // error report sit one tap away.
  let aboutModal = null;
  const aboutRow = row("info", "About", appVersion || "", null, () => {
    if (!aboutModal) {
      aboutModal = Modal({
        title: "About",
        "aria-label": "About",
        content: Column({
          width: "100%",
          gap: 8,
          children: [
            Container({
              width: "100%",
              padding: 8,
              gap: 4,
              alignItems: "center",
              children: [
                Text({ text: appName, size: 18, weight: "700", color: colors.text }),
                Text({ text: `Version ${appVersion}`, size: 12, color: colors.textSecondary }),
                license ? Text({ text: `License ${license}`, size: 12, color: colors.textSecondary }) : null,
              ],
            }),
            linkRow("code", "This app", appRepo),
            linkRow("widgets", "FletBox framework", frameworkRepo),
            Button({
              text: "Try the error report",
              icon: "bug_report",
              variant: "outlined",
              fullWidth: true,
              // Throws on purpose: the boundary catches it and opens the same
              // report a real failure does, with both issue destinations.
              onPress: () => {
                throw new Error("FletBox sample error: this is how a report looks");
              },
            }),
            Text({
              text: "The report offers the app's tracker and FletBox's own: a bug in the app goes to the app, one in the framework goes to the framework.",
              size: 12,
              color: colors.textSecondary,
              align: "left",
              lineHeight: 1.4,
            }),
          ].filter(Boolean),
        }),
        actions: [Button({ text: "Done", onPress: () => aboutModal?.close() })],
        width: "92vw",
        maxWidth: 520,
        maxHeight: "80vh",
        padding: 16,
        borderRadius: 16,
        closeOnOverlayClick: true,
        closeOnEsc: true,
        showCloseButton: true,
      });
    }
    aboutModal.open();
  });

  const batterySection =
    backgroundGuide && mediaLibraryPlugin()?.openBatterySettings
      ? [
          section("Background playback"),
          row("battery_charging_full", "Battery: no restrictions", "Keep audio playing with the screen off", null, () => openNativeSetting("openBatterySettings")),
          row("restart_alt", "Autostart", "On Xiaomi/MIUI, allow automatic start", null, () => openNativeSetting("openAutostartSettings")),
          row("notifications", "Notifications", "Media controls on the lock screen", null, () => openNativeSetting("openAppSettings")),
          Text({
            text: "Tip: in Recents, long-press this app's card and tap the padlock so the system does not close it when clearing memory.",
            size: 12,
            color: colors.textSecondary,
            paddingLeft: 16,
            paddingRight: 16,
            paddingTop: 8,
            lineHeight: 1.4,
          }),
        ]
      : [];

  return Column({
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    paddingBottom: 32,
    widgetName: "SettingsScreen",
    children: [
      Row({
        width: "100%",
        paddingTop: 16,
        paddingBottom: 8,
        paddingLeft: 16,
        paddingRight: 16,
        children: [Text({ text: "Settings", size: 24, weight: "700", color: colors.text })],
      }),
      communityUrl
        ? row("groups", "Community group", null, Icon({ name: "open_in_new", size: 18, color: colors.textSecondary }), () => openLink(communityUrl))
        : null,
      aboutRow,
      section("Appearance"),
      themeRow,
      iconRow,
      appBarRow,
      navRow,
      pinRow,
      railRow,
      barRow,
      backgroundRow,
      languages.length ? languageRow : null,
      ...batterySection,
    ].filter(Boolean),
  });
};

export default SettingsScreen;
