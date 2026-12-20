/**
 * @file ColorPicker.js
 * @description A grid of colour swatches with exactly one selected.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";

/** The palette a picker shows when the caller names none: the theme's roles. */
const defaultSwatches = () => [
  colors.primary,
  colors.secondary,
  colors.success,
  colors.warning,
  colors.danger,
  colors.info,
  colors.text,
  colors.textSecondary,
  colors.gray500,
  colors.border,
  colors.surface,
  colors.background,
];

/**
 * A colour picker.
 *
 * One swatch is selected at a time; a press moves it and calls `onChange`, and
 * `update({ value })` or `setValue()` move it silently. It is a `radiogroup`
 * for a screen reader, built from real buttons.
 *
 * @param {Object} [props]
 * @param {string[]} [props.colors] - Swatches to show (the theme roles by default).
 * @param {string} [props.value] - Initially selected colour.
 * @param {(color: string) => void} [props.onChange] - Called after a press moves the selection.
 * @param {number} [props.columns=6] - Swatches per row.
 * @param {number} [props.swatchSize=40] - Edge of one swatch, in framework units.
 * @param {string} [props.ariaLabel="Color"] - Accessible name of the group.
 * @returns {HTMLElement} The root, with `getValue()` and `setValue()`.
 */
export const ColorPicker = (props = {}) => {
  const {
    colors: swatchesProp,
    value,
    onChange,
    columns = 6,
    swatchSize = 40,
    ariaLabel = "Color",
    ...rest
  } = props;

  const swatches = (Array.isArray(swatchesProp) && swatchesProp.length
    ? swatchesProp
    : defaultSwatches()
  ).filter(Boolean);
  let current = value !== undefined ? String(value) : swatches[0] || null;
  let pressHandler = onChange;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "ColorPicker",
    role: "radiogroup",
    "aria-label": ariaLabel,
    display: "grid",
    gridTemplateColumns: `repeat(${Math.max(1, Math.floor(Number(columns) || 6))}, ${"max-content"})`,
    gap: 8,
    width: "fit-content",
    ...rest,
  });

  const buttons = new Map();

  const paint = () => {
    swatches.forEach((color) => {
      const button = buttons.get(color);
      if (!button) return;
      const selected = color === current;
      button.setAttribute("aria-checked", String(selected));
      button.style.borderColor = selected ? colors.text : colors.border;
      button.style.borderWidth = selected ? 3 : 1;
    });
  };

  const select = (next, notify = true) => {
    if (next === current) return;
    current = next;
    paint();
    if (notify && typeof pressHandler === "function") pressHandler(next);
  };

  swatches.forEach((color) => {
    const button = WidgetFactory({
      tag: "button",
      type: "button",
      role: "radio",
      "aria-label": color,
      width: swatchSize,
      height: swatchSize,
      borderRadius: 999,
      backgroundColor: color,
      borderWidth: 1,
      borderStyle: "solid",
      borderColor: colors.border,
      padding: 0,
      cursor: "pointer",
      onPress: () => select(color),
    });
    buttons.set(color, button);
    root.appendChild(button);
  });
  paint();

  root.getValue = () => current;
  root.setValue = (next) => select(String(next), false);

  composeUpdate(root, ["value", "onChange"], (next) => {
    if (next.value !== undefined) select(String(next.value), false);
    if (next.onChange !== undefined) pressHandler = next.onChange;
  });

  return root;
};

export default ColorPicker;
