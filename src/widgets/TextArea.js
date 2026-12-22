/**
 * @file TextArea.js
 * @description A multiline text field: the Input that wraps, with a label and
 * an optional counter.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { Text } from "./Text.js";
import { colors } from "../utils/themes.js";

/**
 * A multiline text field.
 *
 * The wrapper carries `data-fb-field`, so the engine's focus ring outlines the
 * whole box. `value` is the widget's own state: typing moves it and calls
 * `onInput`/`onChange`, while `update({ value })` or `setValue()` move it
 * silently. With `maxLength` a counter shows the used share, and `autoResize`
 * grows the field with its content.
 *
 * @param {Object} [props]
 * @param {string} [props.value=""] - Initial text.
 * @param {string} [props.placeholder=""] - Field hint.
 * @param {string|null} [props.label=null] - Visible label above the box.
 * @param {number} [props.rows=4] - Visible lines when empty.
 * @param {number} [props.maxLength] - Character limit (a counter appears).
 * @param {(value: string) => void} [props.onInput] - Called on every keystroke.
 * @param {(value: string) => void} [props.onChange] - Same value, the classic name.
 * @param {boolean} [props.disabled=false]
 * @param {boolean} [props.readOnly=false]
 * @param {boolean} [props.autoResize=false] - Grow with the content.
 * @param {"none"|"both"|"horizontal"|"vertical"} [props.resize="vertical"] - Native resize handle.
 * @param {string} [props.ariaLabel] - Accessible name when there is no label.
 * @returns {HTMLElement} The root, with `getValue()`, `setValue()` and `focus()`.
 */
export const TextArea = (props = {}) => {
  let {
    value = "",
    placeholder = "",
    label = null,
    rows = 4,
    maxLength,
    onInput,
    onChange,
    disabled = false,
    readOnly = false,
    autoResize = false,
    // Bounds for the grown field, in lines.
    minLines,
    maxLines,
    resize = "vertical",
    ariaLabel,
    ...rest
  } = props;

  let current = String(value ?? "");
  const handlers = { onInput, onChange };
  const limit = maxLength === undefined ? null : Math.max(0, Math.floor(Number(maxLength) || 0));

  const root = WidgetFactory({
    tag: "div",
    widgetName: "TextArea",
    display: "flex",
    flexDirection: "column",
    gap: 8,
    ...rest,
  });

  if (label) {
    root.appendChild(Text({ text: label, size: 14, weight: 500, color: colors.text }));
  }

  const box = WidgetFactory({
    tag: "div",
    "data-fb-field": "",
    display: "flex",
    flexDirection: "column",
    gap: 4,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.border,
    backgroundColor: colors.surface,
  });

  /** One rendered line, read from the field and falling back to its type. */
  const lineHeightOf = () => {
    const style = typeof getComputedStyle === "function" ? getComputedStyle(field) : null;
    const parsed = parseFloat(style?.lineHeight);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
    const fontSize = parseFloat(style?.fontSize) || 16;
    return fontSize * 1.4;
  };

  const grow = () => {
    field.style.height = "auto";
    const line = lineHeightOf();
    const floor = minLines === undefined ? 0 : Math.max(0, Number(minLines) || 0) * line;
    const ceiling = maxLines === undefined ? Infinity : Math.max(0, Number(maxLines) || 0) * line;
    field.style.height = Math.min(Math.max(field.scrollHeight, floor), ceiling) + "px";
    // Past the ceiling the field scrolls instead of growing.
    field.style.overflowY = field.scrollHeight > ceiling ? "auto" : "hidden";
  };

  const counter = limit !== null ? Text({ text: "", size: 12, color: colors.textSecondary, alignSelf: "flex-end" }) : null;

  const paintCounter = () => {
    if (counter) counter.update({ text: `${current.length}/${limit}` });
  };

  const field = WidgetFactory({
    tag: "textarea",
    "aria-label": ariaLabel || label || placeholder || "Text area",
    placeholder,
    value: current,
    width: "100%",
    minHeight: 0,
    border: "none",
    backgroundColor: "transparent",
    color: colors.text,
    fontSize: 16,
    fontFamily: "inherit",
    lineHeight: 1.5,
    resize,
    onInput: (event) => {
      current = event.target.value;
      if (limit !== null && current.length > limit) {
        current = current.slice(0, limit);
        event.target.value = current;
      }
      paintCounter();
      if (autoResize) grow();
      if (typeof handlers.onInput === "function") handlers.onInput(current);
      if (typeof handlers.onChange === "function") handlers.onChange(current);
    },
  });
  field.rows = Math.max(1, Math.floor(Number(rows) || 4));
  if (limit !== null) field.maxLength = limit;

  box.appendChild(field);
  if (counter) box.appendChild(counter);
  root.appendChild(box);
  paintCounter();

  root.getValue = () => current;
  root.setValue = (next) => {
    current = String(next ?? "").slice(0, limit ?? undefined);
    field.value = current;
    paintCounter();
    if (autoResize) grow();
  };
  root.focus = () => field.focus();

  composeUpdate(root, ["value", "disabled", "readOnly", "minLines", "maxLines"], (next) => {
    if (next.minLines !== undefined) minLines = next.minLines;
    if (next.maxLines !== undefined) maxLines = next.maxLines;
    if (next.minLines !== undefined || next.maxLines !== undefined) {
      if (autoResize) grow();
    }
    if (next.value !== undefined) root.setValue(next.value);
    if (next.disabled !== undefined) field.disabled = Boolean(next.disabled);
    if (next.readOnly !== undefined) field.readOnly = Boolean(next.readOnly);
  });

  if (disabled) field.disabled = true;
  if (readOnly) field.readOnly = true;

  return root;
};

export default TextArea;
