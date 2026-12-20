/**
 * @file ThemeSystem.js
 * @description The whole theme system as one panel: brightness, following the
 * operating system, contrast, the accent families as palettes with their
 * ramps, a custom color, and dynamic color (unavailable on the web, where the
 * palettes above are the fallback).
 *
 * This is the M3E theme-editor shape — a column of 48px rows — built only on
 * the framework's own theme APIs: `setTheme` for brightness, `useSystemTheme`
 * for "Both", `setContrast` for the high-contrast derivation, and
 * `listAccentRamps` + `setAccent` for the palettes. Every choice repaints the
 * screen immediately through `applyPalette`, and the panel subscribes to the
 * theme so a change made elsewhere (a toggle, Settings) moves its own
 * selection without being asked.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { Container } from "./Container.js";
import { Row } from "./Row.js";
import { Column } from "./Column.js";
import { Button } from "./Button.js";
import { Icon } from "./Icon.js";
import { Text } from "./Text.js";
import { Switch } from "./Switch.js";
import { Input } from "./Input.js";
import { Chip } from "./Chip.js";
import { Tabs } from "../navigations/Tabs.js";
import {
  colors,
  getAccent,
  getAccentSurfaces,
  getContrast,
  getTheme,
  isSystemTheme,
  listAccentRamps,
  registerAccent,
  setAccent,
  setContrast,
  setTheme,
  subscribeTheme,
  useSystemTheme,
  watchSystemTheme,
} from "../utils/themes.js";
import { color } from "../tools/color.js";
import { ButtonGroup } from "./ButtonGroup.js";

/**
 * The M3E-style theme panel.
 *
 * @param {Object} [props]
 * @param {Function} [props.onChange] - Called after any choice in the panel has
 *   already been applied to the screen.
 * @param {Object} [props.labels] - Visible strings keyed by slot
 *   (`brightness`, `both`, `contrast`, `standard`, `high`, `light`, `dark`,
 *   `palettes`, `custom`, `primaryColor`, `applyColor`, `customHint`,
 *   `customName`, `dynamic`, `dynamicHint`); missing keys keep the defaults.
 * @returns {HTMLElement} The panel root.
 */
export const ThemeSystem = (props = {}) => {
  let { onChange, labels = {}, ...rest } = props;
  let changeHandler = onChange;
  const L = {
    brightness: "Brightness",
    both: "Both",
    contrast: "Contrast",
    standard: "Standard",
    high: "High",
    light: "Light",
    dark: "Dark",
    palettes: "Palettes",
    custom: "Custom",
    primaryColor: "Primary color",
    applyColor: "Apply color",
    customHint: "Registered as a custom accent and applied immediately.",
    customName: "Custom",
    dynamic: "Dynamic color",
    dynamicHint:
      "On the web there is no wallpaper to take colors from: the palettes above are the fallback.",
    ...labels,
  };

  let tab = "palettes";
  let customHex = "#6750a4";
  let customInput = null;

  const root = WidgetFactory({ tag: "div", widgetName: "ThemeSystem", width: "100%", ...rest });

  const notify = () => {
    render();
    if (typeof changeHandler === "function") changeHandler();
  };

  const row = ({ icon, label, value = "", valueIcon = "", onPress = null, children = [] }) =>
    Container({
      width: "100%",
      height: 48,
      padding: "0 12px 0 8px",
      boxSizing: "border-box",
      bgColor: colors.card,
      borderRadius: 16,
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      ...(onPress ? { cursor: "pointer", onClick: onPress } : {}),
      children: [
        Icon({ name: icon, size: 20, color: colors.primary }),
        ...(label ? [Text({ text: label, size: 14, weight: 600, color: colors.text, flex: 1 })] : []),
        ...(value
          ? [Text({ text: value, size: 14, weight: 600, color: colors.primary })]
          : []),
        ...(valueIcon
          ? [Icon({ name: valueIcon, size: 18, color: colors.primary })]
          : []),
        ...children,
      ],
    });

  const applyCustom = () => {
    const raw = String(customInput?.getValue?. () || customHex || "").trim();
    const hex = raw.startsWith("#") ? raw : `#${raw}`;
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
    customHex = hex;
    registerAccent({
      id: "custom",
      label: L.customName,
      light: hex,
      dark: color(hex).lighten(25).hex(),
    });
    setAccent("custom", { surfaces: true });
    notify();
  };

  const build = () => {
    const dark = getTheme() === "dark";
    const highContrast = getContrast() === "high";
    const ramps = listAccentRamps();

    const paletteRow = (accent) => {
      const stops = (dark ? accent.dark : accent.light) || [];
      const selected = getAccent() === accent.id && getAccentSurfaces();
      return Container({
        width: "100%",
        height: 48,
        padding: "0 12px 0 8px",
        boxSizing: "border-box",
        bgColor: selected ? colors.primaryBg : colors.card,
        borderRadius: 16,
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        cursor: "pointer",
        onClick: () => {
          setAccent(accent.id, { surfaces: true });
          notify();
        },
        children: [
          Container({
            width: 24,
            height: 24,
            borderRadius: 999,
            gradient: `linear-gradient(90deg, ${stops[0] || colors.primary} 50%, ${stops[stops.length - 1] || colors.secondary} 50%)`,
          }),
          Text({ text: accent.label, size: 14, weight: 600, color: colors.text, flex: 1 }),
          Container({
            display: "flex",
            flexDirection: "row",
            gap: 4,
            children: stops.slice(0, 4).map((stop) =>
              Container({ width: 12, height: 12, borderRadius: 999, bgColor: stop }),
            ),
          }),
        ],
      });
    };

    const customSection = Column({
      gap: 8,
      alignItems: "stretch",
      children: [
        Text({ text: L.primaryColor, size: 14, weight: 600, color: colors.text }),
        // The framework's own tab control (pills) instead of a segmented
        // button group: it is the same choice, in the app's language.
        Tabs({
          tabs: [
            { label: L.palettes, icon: "palette" },
            { label: L.custom, icon: "colorize" },
          ],
          activeIndex: tab === "palettes" ? 0 : 1,
          onChange: (index) => {
            tab = index === 0 ? "palettes" : "custom";
            notify();
          },
          variant: "pills",
          fullWidth: true,
          children: [Container({}), Container({})],
        }),
        ...(tab === "custom"
          ? [
              Input({
                value: customHex,
                placeholder: "#6750a4",
                iconLeft: "colorize",
                fullWidth: true,
                ref: (instance) => {
                  customInput = instance;
                },
              }),
              Button({ text: L.applyColor, iconLeft: "check", onPress: applyCustom }),
              Text({ text: L.customHint, size: 12, color: colors.textSecondary }),
            ]
          : ramps.map(paletteRow)),
        row({
          icon: "wallpaper",
          label: "",
          children: [
            Container({
              flex: 1,
              child: Switch({ label: L.dynamic, width: "100%", value: false, disabled: true }),
            }),
          ],
        }),
        Text({
          text: L.dynamicHint,
          size: 12,
          color: colors.textSecondary,
        }),
      ],
    });

    return Column({
      gap: 8,
      alignItems: "stretch",
      children: [
        row({
          icon: "brightness_6",
          label: L.brightness,
          children: [
            Row({
              flex: 1,
              gap: 8,
              justifyContent: "flex-end",
              // Two circles, not a segmented pill: the chosen one is filled.
              children: [
                Container({
                  width: 40,
                  height: 40,
                  borderRadius: 999,
                  alignItems: "center",
                  justifyContent: "center",
                  bgColor: dark ? "transparent" : colors.primary,
                  borderWidth: dark ? 1 : 0,
                  borderColor: colors.border,
                  cursor: "pointer",
                  "aria-label": L.light,
                  "aria-pressed": dark ? "false" : "true",
                  onPress: () => {
                    setTheme("light");
                    notify();
                  },
                  children: [Icon({ name: "wb_sunny", size: 20, color: dark ? colors.textSecondary : colors.onPrimary })],
                }),
                Container({
                  width: 40,
                  height: 40,
                  borderRadius: 999,
                  alignItems: "center",
                  justifyContent: "center",
                  bgColor: dark ? colors.primary : "transparent",
                  borderWidth: dark ? 0 : 1,
                  borderColor: colors.border,
                  cursor: "pointer",
                  "aria-label": L.dark,
                  "aria-pressed": dark ? "true" : "false",
                  onPress: () => {
                    setTheme("dark");
                    notify();
                  },
                  children: [Icon({ name: "dark_mode", size: 20, color: dark ? colors.onPrimary : colors.textSecondary })],
                }),
              ],
            }),
          ],
        }),
        row({
          icon: "brightness_auto",
          label: "",
          children: [
            Container({
              flex: 1,
              child: Switch({
                label: L.both,
                width: "100%",
                value: isSystemTheme(),
                onPress: (next) => {
                  useSystemTheme(next);
                  notify();
                },
              }),
            }),
          ],
        }),
        row({
          icon: "contrast",
          label: L.contrast,
          children: [
            Row({
              flex: 1,
              gap: 8,
              justifyContent: "flex-end",
              children: [
                Chip({
                  label: L.standard,
                  variant: highContrast ? "outlined" : "filled",
                  onPress: () => {
                    setContrast(false);
                    notify();
                  },
                }),
                Chip({
                  label: L.high,
                  variant: highContrast ? "filled" : "outlined",
                  onPress: () => {
                    setContrast(true);
                    notify();
                  },
                }),
              ],
            }),
          ],
        }),
        customSection,
      ],
    });
  };

  const render = () => {
    root.replaceChildren(build());
  };

  const unsubscribe = subscribeTheme(() => render());
  const stopWatching = watchSystemTheme();

  // Register (never overwrite): the factory's registrar pushes onto its own
  // list, so widgets that registered mount cleanup keep theirs too.
  if (typeof root.onUnmount === "function") {
    root.onUnmount(() => {
      if (typeof unsubscribe === "function") unsubscribe();
      if (typeof stopWatching === "function") stopWatching();
    });
  }

  render();
  composeUpdate(root, ["labels", "onChange"], (next) => {
    if (next.labels !== undefined) {
      Object.assign(L, next.labels);
      render();
    }
    if (next.onChange !== undefined) changeHandler = next.onChange;
  });

  return root;
};

export default ThemeSystem;
