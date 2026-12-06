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
import { Container } from "./Container.js";
import { Row } from "./Row.js";
import { Column } from "./Column.js";
import { Button } from "./Button.js";
import { Icon } from "./Icon.js";
import { Text } from "./Text.js";
import { Switch } from "./Switch.js";
import { Input } from "./Input.js";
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

/**
 * The M3E-style theme panel.
 *
 * @param {Object} [props]
 * @param {Function} [props.onChange] - Called after any choice in the panel has
 *   already been applied to the screen.
 * @returns {HTMLElement} The panel root.
 */
export const ThemeSystem = (props = {}) => {
  const { onChange, ...rest } = props;

  let tab = "palettes";
  let customHex = "#6750a4";
  let customInput = null;

  const root = WidgetFactory({ tag: "div", widgetName: "ThemeSystem", width: "100%", ...rest });

  const notify = () => {
    render();
    if (typeof onChange === "function") onChange();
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
    const raw = String(customInput?.getValue?.() || customHex || "").trim();
    const hex = raw.startsWith("#") ? raw : `#${raw}`;
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
    customHex = hex;
    registerAccent({
      id: "custom",
      label: "Custom",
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
        Text({ text: "Primary color", size: 14, weight: 600, color: colors.text }),
        Row({
          gap: 8,
          alignItems: "center",
          children: [
            Container({
              width: 40,
              height: 40,
              borderRadius: 999,
              border: `1px solid ${colors.border}`,
              bgColor: /^#[0-9a-fA-F]{6}$/.test(customHex) ? customHex : colors.surface,
            }),
            Container({
              flex: 1,
              minWidth: 0,
              child: Input({
                value: customHex,
                placeholder: "#6750a4",
                iconLeft: "palette",
                fullWidth: true,
                borderRadius: 999,
                ref: (instance) => {
                  customInput = instance;
                },
                onEnter: applyCustom,
              }),
            }),
            Button({
              icon: "check",
              variant: "filled",
              width: 40,
              height: 40,
              padding: 0,
              borderRadius: 999,
              "aria-label": "Apply color",
              onPress: applyCustom,
            }),
          ],
        }),
        Text({
          text: "Registered as a custom accent and applied immediately.",
          size: 12,
          color: colors.textSecondary,
        }),
      ],
    });

    return Column({
      gap: 12,
      alignItems: "stretch",
      children: [
        row({
          icon: dark ? "dark_mode" : "light_mode",
          label: "Brightness",
          value: dark ? "Dark" : "Light",
          valueIcon: "swap_horiz",
          onPress: () => {
            setTheme(dark ? "light" : "dark");
            notify();
          },
        }),
        row({
          icon: "schedule",
          label: "",
          children: [
            Container({
              flex: 1,
              child: Switch({
                label: "Both",
                width: "100%",
                value: isSystemTheme(),
                activeColor: colors.primary,
                onPress: (enabled) => {
                  useSystemTheme(Boolean(enabled));
                  notify();
                },
              }),
            }),
          ],
        }),
        row({
          icon: "contrast",
          label: "Contrast",
          value: highContrast ? "High" : "Standard",
          valueIcon: "chevron_right",
          onPress: () => {
            setContrast(!highContrast);
            notify();
          },
        }),
        Row({
          gap: 8,
          width: "100%",
          children: [
            Container({
              flex: 1,
              child: Button({
                text: "Palettes",
                icon: "palette",
                variant: tab === "palettes" ? "filled" : "outlined",
                width: "100%",
                height: 40,
                borderRadius: 999,
                onPress: () => {
                  tab = "palettes";
                  notify();
                },
              }),
            }),
            Container({
              flex: 1,
              child: Button({
                text: "Custom",
                icon: "colorize",
                variant: tab === "custom" ? "filled" : "outlined",
                width: "100%",
                height: 40,
                borderRadius: 999,
                onPress: () => {
                  tab = "custom";
                  notify();
                },
              }),
            }),
          ],
        }),
        ...(tab === "custom" ? [customSection] : ramps.map(paletteRow)),
        row({
          icon: "wallpaper",
          label: "",
          children: [
            Container({
              flex: 1,
              child: Switch({ label: "Dynamic color", width: "100%", value: false, disabled: true }),
            }),
          ],
        }),
        Text({
          text: "On the web there is no wallpaper to take colors from: the palettes above are the fallback.",
          size: 12,
          color: colors.textSecondary,
        }),
      ],
    });
  };

  const render = () => {
    root.replaceChildren(build());
  };

  const unsubscribe = subscribeTheme(() => render());
  const stopWatching = watchSystemTheme();

  root.onUnmount = () => {
    if (typeof unsubscribe === "function") unsubscribe();
    if (typeof stopWatching === "function") stopWatching();
  };

  render();
  return root;
};

export default ThemeSystem;
