/**
 * @file Icon.js
 * @description Material icon glyph rendered as a `<span class="material-icons">`.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";

import { toREM } from "../utils/units.js";

export const Icon = (props = {}) => {
  const {
    icon,
    name,
    size = 24,
    color = colors.textSecondary,
    // FIX [ICON-1]: extract className from rest so it can be merged with
    // `material-icons` instead of replacing it. An app that passes className
    // to add a custom style would otherwise break the ligature entirely.
    className: extraClassName,
    // Filled is the default; `fill: false` asks for the outline cut.
    fill,
    ...rest
  } = props;
  // Names the Material Symbols set no longer has, spelled as its own.
  // Names from other sets, spelled as the Material Symbols glyph closest to
  // what they draw: Lucide's `library` is the books one, `online` a broadcast.
  const ALIASES = { tags: "sell", library: "local_library", online: "podcasts" };
  const resolveName = (value) => ALIASES[value] || value;
  const iconName = resolveName(icon || name || "");
  // Filled is the default look; an outline is asked for with fill: false, and
  // the *_border glyphs are outlines by name.
  const outlined = fill === false || fill === 'false' || fill === 0 || /_border$/.test(iconName);

  // The glyph is TEXT — a ligature the font draws — so a reader says the
  // characters it finds: an accordion header reads "Payments expand_more" and a
  // close control reads "close". An icon is therefore decoration unless the app
  // names it with `aria-label`, and a generic `<span>` only carries a name when it
  // has a role to put it on, which is why a named one becomes an image.
  //
  // A pressable icon is the exception: the engine gives it `role="button"`, and
  // that is a better role than "image" for something you activate.
  const label = rest["aria-label"];
  const isNamed = typeof label === "string" && label.trim() !== "";
  const isPressable =
    typeof rest.onclick === "function" ||
    typeof rest.onClick === "function" ||
    typeof rest.onPress === "function";

  const iconEl = WidgetFactory({
    tag: "span",
    widgetName: "Icon",
    className: ["material-icons", outlined ? "outlined" : "filled", extraClassName].filter(Boolean).join(" "),
    text: iconName, // ✅ CHANGED: text instead of textContent
    fontSize: toREM(size),
    color: color,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    userSelect: "none",
    ...(isNamed
      ? isPressable
        ? null
        : { role: "img" }
      : // An app that hid it deliberately keeps its own answer.
        rest["aria-hidden"] === undefined ? { "aria-hidden": "true" } : null),
    ...rest,
  });

  // The glyph is its text: a name change rewrites the ligature (and the
  // stored text, so a later factory update cannot resurrect the old name).
  composeUpdate(iconEl, ["icon", "name", "size", "color"], (next) => {
    const nextName = next.icon ?? next.name;
    if (nextName !== undefined) {
      const glyph = String(resolveName(nextName) ?? "");
      iconEl.textContent = glyph;
      iconEl._fbAppliedText = glyph;
      if (iconEl._originalProps) iconEl._originalProps.text = glyph;
      delete iconEl._originalProps.icon;
      delete iconEl._originalProps.name;
    }
    if (next.size !== undefined) iconEl.style.fontSize = toREM(next.size);
    if (next.color !== undefined) iconEl.style.color = next.color;
  });

  return iconEl;
};

export default Icon;
