/**
 * @file CheckboxGroup.js
 * @description A named set of checkboxes that reports its values as one list.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { shortId } from "../tools/index.js";
import { Checkbox } from "./Checkbox.js";
import { Text } from "./Text.js";

/** One option as `{ value, label, disabled }`: a bare string is value and label. */
const normalize = (item) => {
  if (item === null || item === undefined) return null;
  if (typeof item === "object") {
    const value = item.value ?? item.label;
    return {
      value: String(value),
      label: String(item.label ?? value),
      disabled: Boolean(item.disabled),
    };
  }
  return { value: String(item), label: String(item), disabled: false };
};

/**
 * A checkbox group.
 *
 * It composes real `Checkbox` widgets and adds what a pile of them lacks: one
 * named `group`, an array value, and one `onChange` with the whole list after
 * every toggle. `setValue()` moves the boxes without calling back.
 *
 * @param {Object} [props]
 * @param {Array<string|{ value: any, label?: string, disabled?: boolean }>} [props.items=[]]
 * @param {string[]} [props.value=[]] - Checked values.
 * @param {(values: string[]) => void} [props.onChange] - Called with the whole list after a toggle.
 * @param {string} [props.label] - Visible name of the group (also its accessible name).
 * @param {"row"|"column"} [props.direction="column"]
 * @param {boolean} [props.disabled=false] - Disables every option.
 * @returns {HTMLElement} The root, with `getValue()` and `setValue()`.
 */
export const CheckboxGroup = (props = {}) => {
  const {
    items = [],
    value = [],
    onChange,
    label,
    direction = "column",
    disabled = false,
    ...rest
  } = props;

  const options = (Array.isArray(items) ? items : [items]).map(normalize).filter(Boolean);
  let current = new Set(
    (Array.isArray(value) ? value : [value]).filter((v) => v !== null && v !== undefined).map(String),
  );
  let changeHandler = onChange;
  const labelId = label ? `checkbox-group-${shortId()}` : null;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "CheckboxGroup",
    role: "group",
    display: "flex",
    flexDirection: "column",
    gap: 8,
    ...(labelId ? { "aria-labelledby": labelId } : null),
    ...rest,
  });

  if (label) {
    root.appendChild(
      Text({ id: labelId, text: label, size: 14, weight: 500, color: colors.text }),
    );
  }

  const list = WidgetFactory({
    tag: "div",
    display: "flex",
    flexDirection: direction === "row" ? "row" : "column",
    flexWrap: "wrap",
    gap: 8,
  });
  root.appendChild(list);

  const boxes = options.map((option) => {
    const box = Checkbox({
      label: option.label,
      checked: current.has(option.value),
      disabled: disabled || option.disabled,
      onPress: (checked) => {
        if (checked) current.add(option.value);
        else current.delete(option.value);
        notify();
      },
    });
    list.appendChild(box);
    return { option, box };
  });

  const ordered = () =>
    options.filter((option) => current.has(option.value)).map((option) => option.value);

  const notify = () => {
    if (typeof changeHandler === "function") changeHandler(ordered());
  };

  root.getValue = () => ordered();
  root.setValue = (next) => {
    current = new Set(
      (Array.isArray(next) ? next : [next]).filter((v) => v !== null && v !== undefined).map(String),
    );
    boxes.forEach(({ option, box }) => box.setChecked(current.has(option.value), false));
  };

  composeUpdate(root, ["value", "onChange"], (next) => {
    if (next.onChange !== undefined) changeHandler = next.onChange;
    if (next.value !== undefined) root.setValue(next.value);
  });

  return root;
};

export default CheckboxGroup;
