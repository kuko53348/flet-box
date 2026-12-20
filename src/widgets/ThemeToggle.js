/**
 * @file ThemeToggle.js
 * @description A round switch that flips the app between light and dark: the
 * sun and the moon trade places with a short rotate-and-fade, and the theme
 * change is the framework's own `setTheme`.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Icon } from "./Icon.js";
import { colors, getTheme, setTheme } from "../utils/themes.js";
import { injectKeyframes } from "../utils/styleInjector.js";
import { toREM } from "../utils/units.js";
import { composeUpdate } from "../utils/composeUpdate.js";

const ANIMATION = "fb-theme-toggle";

/**
 * The day/night switch.
 *
 * @param {Object} [props]
 * @param {number} [props.size=40] - Button edge in framework units.
 * @param {string} [props.label="Dark mode"] - Accessible name; the state is
 *   carried by `aria-checked`, not by the name.
 * @returns {HTMLElement}
 */
export const ThemeToggle = (props = {}) => {
  let { size = 40, label = "Dark mode", ...rest } = props;

  // One keyframe set for every toggle on the screen.
  injectKeyframes(
    ANIMATION,
    "0% { transform: rotate(-90deg) scale(0.4); opacity: 0 } " +
      "100% { transform: rotate(0) scale(1); opacity: 1 }",
  );

  const isDark = () => getTheme() === "dark";

  // The two glyphs live in the same cell; the active one animates in and the
  // other one is hidden. Rebuilding it on a theme change restarts the entry
  // animation, which is what makes the switch feel alive.
  const glyph = (name, active) =>
    WidgetFactory({
      tag: "span",
      display: active ? "inline-flex" : "none",
      animation: active ? `${ANIMATION} 260ms cubic-bezier(.22, 1, .36, 1)` : "none",
      child: Icon({
        name,
        size: Math.round(size * 0.5),
        color: isDark() ? colors.primary : colors.text,
      }),
    });

  let root;
  const onPress = () => {
    const next = isDark() ? "light" : "dark";
    root.setAttribute("aria-checked", String(next === "dark"));
    root.replaceChildren(glyph(next === "dark" ? "dark_mode" : "light_mode", true));
    setTheme(next);
  };

  root = WidgetFactory({
    tag: "button",
    widgetName: "ThemeToggle",
    type: "button",
    role: "switch",
    "aria-label": String(label),
    "aria-checked": String(isDark()),
    width: toREM(size),
    height: toREM(size),
    borderRadius: 999,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    padding: 0,
    transition: "background-color 200ms ease, color 200ms ease, border-color 200ms ease",
    onPress,
    ...rest,
  });

  root.append(glyph(isDark() ? "dark_mode" : "light_mode", true));

  composeUpdate(root, ["size", "label"], (next) => {
    if (next.size !== undefined) {
      size = next.size;
      root.style.width = toREM(size);
      root.style.height = toREM(size);
      // The glyphs are sized from `size`: repaint the active one.
      root.replaceChildren(glyph(isDark() ? "dark_mode" : "light_mode", true));
    }
    if (next.label !== undefined) {
      label = next.label;
      root.setAttribute("aria-label", String(label));
    }
  });

  return root;
};

export default ThemeToggle;
