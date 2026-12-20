/**
 * @file NumberInput.js
 * @description A number field with minus/plus steppers, clamped to a range.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { Icon } from "./Icon.js";
import { colors } from "../utils/themes.js";

/**
 * A numeric field with two steppers.
 *
 * The number is the widget's own state: a step, a typed value or
 * `update({ value })` moves it, it is clamped to `min`/`max` and rounded to the
 * precision of `step`, and `onChange` is called with the number when it moves.
 * The steppers disable themselves at the bounds.
 *
 * @param {Object} [props]
 * @param {number} [props.value=0] - Initial number.
 * @param {number} [props.min] - Lower bound (unbounded when omitted).
 * @param {number} [props.max] - Upper bound (unbounded when omitted).
 * @param {number} [props.step=1] - Increment of a stepper press.
 * @param {(value: number) => void} [props.onChange] - Called with the number when it moves.
 * @param {boolean} [props.disabled=false]
 * @param {string} [props.ariaLabel="Cantidad"] - Accessible name of the field.
 * @returns {HTMLElement} The root, with `getValue()` and `setValue()`.
 */
export const NumberInput = (props = {}) => {
  const {
    value = 0,
    min,
    max,
    step = 1,
    onChange,
    disabled = false,
    ariaLabel = "Cantidad",
    ...rest
  } = props;

  const increment = Math.abs(Number(step) || 1);
  // The precision of the step is the precision of the value: 0.5 keeps one
  // decimal, so a repeated step cannot drift into 0.30000000000000004.
  const precision = (String(increment).split(".")[1] || "").length;
  const low = min === undefined ? -Infinity : Number(min);
  const high = max === undefined ? Infinity : Number(max);

  let current = Number(value) || 0;
  const handlers = { onChange };

  const root = WidgetFactory({
    tag: "div",
    widgetName: "NumberInput",
    role: "group",
    "aria-label": ariaLabel,
    display: "inline-flex",
    alignItems: "center",
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: "hidden",
    ...rest,
  });

  const normalize = (next) => {
    const n = Number(next);
    if (!Number.isFinite(n)) return current;
    const bounded = Math.min(high, Math.max(low, n));
    return Number(bounded.toFixed(precision));
  };

  const stepper = (icon, label, delta) =>
    WidgetFactory({
      tag: "button",
      type: "button",
      "aria-label": label,
      width: 40,
      height: 40,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      border: "none",
      backgroundColor: "transparent",
      cursor: "pointer",
      flexShrink: 0,
      child: Icon({ name: icon, size: 18, color: colors.textSecondary }),
      onPress: () => {
        if (root._disabled) return;
        commit(current + delta);
      },
    });

  const field = WidgetFactory({
    tag: "input",
    type: "text",
    "aria-label": ariaLabel,
    value: String(current),
    width: 56,
    height: "100%",
    border: "none",
    backgroundColor: "transparent",
    color: colors.text,
    fontSize: 16,
    fontFamily: "inherit",
    textAlign: "center",
    onInput: (event) => {
      const parsed = Number(event.target.value);
      // Do not rewrite the field while typing: a clamp mid-word moves the caret.
      if (event.target.value !== "" && Number.isFinite(parsed)) {
        current = normalize(parsed);
        if (typeof handlers.onChange === "function") handlers.onChange(current);
        paint();
      }
    },
    onBlur: () => {
      field.value = String(current);
    },
    onKeyDown: (event) => {
      if (event.key === "Enter") field.blur();
    },
  });

  const minus = stepper("remove", "Menos", -increment);
  const plus = stepper("add", "Más", increment);
  // Not a FletBox prop: the HTML attribute is the whole story.
  field.setAttribute("inputmode", "decimal");

  const paint = () => {
    field.value = String(current);
    minus.disabled = Boolean(root._disabled) || current <= low;
    plus.disabled = Boolean(root._disabled) || current >= high;
  };

  const commit = (next, notify = true) => {
    const normalized = normalize(next);
    if (normalized === current) {
      paint();
      return;
    }
    current = normalized;
    if (notify && typeof handlers.onChange === "function") handlers.onChange(current);
    paint();
  };

  root._disabled = Boolean(disabled);
  root.getValue = () => current;
  root.setValue = (next) => commit(next, false);

  composeUpdate(root, ["value", "disabled", "onChange", "min", "max", "step"], (next) => {
    if (next.value !== undefined) commit(next.value, false);
    if (next.disabled !== undefined) {
      root._disabled = Boolean(next.disabled);
      field.disabled = root._disabled;
      root.style.opacity = root._disabled ? "0.5" : "1";
      paint();
    }
    if (next.onChange !== undefined) handlers.onChange = next.onChange;
  });

  root.appendChild(minus);
  root.appendChild(field);
  root.appendChild(plus);
  paint();

  return root;
};

export default NumberInput;
