/**
 * @file TransferList.js
 * @description Two panes of a fixed list: move items from one side to the other.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { ListTile } from "./ListTile.js";
import { Button } from "./Button.js";
import { Text } from "./Text.js";

/** One option as `{ value, label }`: a bare string is both. */
const normalize = (item) => {
  if (item === null || item === undefined) return null;
  if (typeof item === "object") {
    const value = item.value ?? item.label;
    return { value: String(value), label: String(item.label ?? value) };
  }
  return { value: String(item), label: String(item) };
};

/**
 * A transfer list.
 *
 * Two panes: everything not in `value` on the left, everything in it on the
 * right. Rows are `ListTile`s (reused) that pick themselves; the arrows
 * (`Button`) move the picked ones and `onChange` receives the right side in
 * item order. `setValue()` moves the items without calling back.
 *
 * @param {Object} [props]
 * @param {Array<string|{ value: any, label?: string }>} [props.items=[]]
 * @param {string[]} [props.value=[]] - Values on the right side.
 * @param {(values: string[]) => void} [props.onChange] - Called with the right side after a move.
 * @param {[string, string]} [props.titles=["Disponibles", "Seleccionados"]] - Names of the two panes.
 * @param {number} [props.height=240] - Height of each pane, in framework units.
 * @param {boolean} [props.disabled=false]
 * @param {string} [props.ariaLabel="Transferencia"] - Accessible name of the group.
 * @param {number} [props.width] - Width of the whole control, in framework units.
 * @returns {HTMLElement} The root, with `getValue()` and `setValue()`.
 */
export const TransferList = (props = {}) => {
  const {
    items = [],
    value = [],
    onChange,
    titles = ["Disponibles", "Seleccionados"],
    height = 240,
    disabled = false,
    ariaLabel = "Transferencia",
    width,
    ...rest
  } = props;

  const choices = (Array.isArray(items) ? items : [items]).map(normalize).filter(Boolean);
  let current = new Set(
    (Array.isArray(value) ? value : [value]).filter((v) => v !== null && v !== undefined).map(String),
  );
  let changeHandler = onChange;
  const leftPicked = new Set();
  const rightPicked = new Set();

  const root = WidgetFactory({
    tag: "div",
    widgetName: "TransferList",
    role: "group",
    "aria-label": ariaLabel,
    display: "flex",
    flexDirection: "row",
    alignItems: "stretch",
    gap: 8,
    width,
    ...rest,
  });

  const pane = (title) => {
    const wrap = WidgetFactory({
      tag: "div",
      display: "flex",
      flexDirection: "column",
      gap: 4,
      flex: 1,
      minWidth: 0,
    });
    wrap.appendChild(Text({ text: title, size: 14, weight: 500, color: colors.textSecondary }));
    const box = WidgetFactory({
      tag: "div",
      role: "listbox",
      "aria-label": title,
      display: "flex",
      flexDirection: "column",
      gap: 4,
      padding: 4,
      height,
      overflowY: "auto",
      borderWidth: 1,
      borderStyle: "solid",
      borderColor: colors.border,
      borderRadius: 12,
      backgroundColor: colors.surface,
    });
    wrap.appendChild(box);
    root.appendChild(wrap);
    return box;
  };

  const leftBox = pane(titles[0] ?? "Disponibles");

  const middle = WidgetFactory({
    tag: "div",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    gap: 8,
  });
  root.appendChild(middle);

  const rightBox = pane(titles[1] ?? "Seleccionados");

  const ordered = () =>
    choices.filter((option) => current.has(option.value)).map((option) => option.value);

  const notify = () => {
    if (typeof changeHandler === "function") changeHandler(ordered());
  };

  const move = (toRight) => {
    const picked = toRight ? leftPicked : rightPicked;
    if (!picked.size) return;
    for (const v of picked) {
      if (toRight) current.add(v);
      else current.delete(v);
    }
    picked.clear();
    paint();
    notify();
  };

  const row = (option, picked) => {
    const tile = ListTile({
      title: option.label,
      selected: picked.has(option.value),
      disabled,
      onPress: () => {
        if (picked.has(option.value)) picked.delete(option.value);
        else picked.add(option.value);
        paint();
      },
    });
    tile.setAttribute("data-value", option.value);
    tile.setAttribute("aria-selected", String(picked.has(option.value)));
    return tile;
  };

  const paint = () => {
    leftBox.replaceChildren();
    rightBox.replaceChildren();
    for (const option of choices) {
      if (!current.has(option.value)) leftBox.appendChild(row(option, leftPicked));
    }
    for (const option of choices) {
      if (current.has(option.value)) rightBox.appendChild(row(option, rightPicked));
    }

    middle.replaceChildren();
    const toRight = Button({
      iconLeft: "chevron_right",
      variant: "outlined",
      "aria-label": "Pasar a seleccionados",
      disabled: disabled || leftPicked.size === 0,
      onPress: () => move(true),
    });
    toRight.setAttribute("data-move", "right");
    middle.appendChild(toRight);
    const toLeft = Button({
      iconLeft: "chevron_left",
      variant: "outlined",
      "aria-label": "Quitar de seleccionados",
      disabled: disabled || rightPicked.size === 0,
      onPress: () => move(false),
    });
    toLeft.setAttribute("data-move", "left");
    middle.appendChild(toLeft);
  };

  root.getValue = () => ordered();
  root.setValue = (next) => {
    current = new Set(
      (Array.isArray(next) ? next : [next]).filter((v) => v !== null && v !== undefined).map(String),
    );
    leftPicked.clear();
    rightPicked.clear();
    paint();
  };

  composeUpdate(root, ["value", "onChange"], (next) => {
    if (next.onChange !== undefined) changeHandler = next.onChange;
    if (next.value !== undefined) root.setValue(next.value);
  });

  paint();

  return root;
};

export default TransferList;
