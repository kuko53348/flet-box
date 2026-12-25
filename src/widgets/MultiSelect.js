/**
 * @file MultiSelect.js
 * @description A field that shows chosen values as chips and toggles them in a list.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { shortId } from "../tools/index.js";
import { Chip } from "./Chip.js";
import { Icon } from "./Icon.js";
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
 * A multiple-selection field.
 *
 * The chosen values are `Chip`s (each with its own remove control) and the
 * panel is a `listbox` with `aria-multiselectable`: pressing an option toggles
 * it and `onChange` receives the whole list in item order. `setValue()` moves
 * the selection without calling back.
 *
 * @param {Object} [props]
 * @param {Array<string|{ value: any, label?: string, disabled?: boolean }>} [props.items=[]]
 * @param {string[]} [props.value=[]] - Chosen values.
 * @param {(values: string[]) => void} [props.onChange] - Called with the whole list after a toggle.
 * @param {string} [props.placeholder="Select…"]
 * @param {string} [props.label]
 * @param {string} [props.ariaLabel] - Accessible name when there is no label.
 * @param {number} [props.maxSelected] - Ceiling: further options are ignored.
 * @param {boolean} [props.disabled=false]
 * @param {number} [props.width] - Width of the field, in framework units.
 * @returns {HTMLElement} The root, with `getValue()`, `setValue()`, `open()`, `close()`.
 */
export const MultiSelect = (props = {}) => {
  const {
    items = [],
    value = [],
    onChange,
    placeholder = "Select…",
    label,
    ariaLabel,
    maxSelected,
    disabled = false,
    width,
    ...rest
  } = props;

  const choices = (Array.isArray(items) ? items : [items]).map(normalize).filter(Boolean);
  let current = new Set(
    (Array.isArray(value) ? value : [value]).filter((v) => v !== null && v !== undefined).map(String),
  );
  let changeHandler = onChange;
  let isOpen = false;
  let active = -1;
  let optionEls = [];
  const listId = `multiselect-${shortId()}`;
  const cap = Number(maxSelected) > 0 ? Number(maxSelected) : Infinity;
  const labelId = label ? `${listId}-label` : null;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "MultiSelect",
    position: "relative",
    width,
    display: "flex",
    flexDirection: "column",
    gap: 4,
    ...rest,
  });

  if (label) {
    root.appendChild(
      Text({ id: labelId, text: label, size: 14, weight: 500, color: colors.text }),
    );
  }

  const field = WidgetFactory({
    tag: "div",
    role: "combobox",
    tabIndex: disabled ? -1 : 0,
    "aria-haspopup": "listbox",
    "aria-expanded": "false",
    "aria-controls": listId,
    ...(labelId ? { "aria-labelledby": labelId } : ariaLabel ? { "aria-label": ariaLabel } : null),
    ...(disabled ? { "aria-disabled": "true" } : null),
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    minHeight: 40,
    paddingTop: 8,
    paddingBottom: 8,
    paddingLeft: 12,
    paddingRight: 12,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: disabled ? colors.surface : colors.background,
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.6 : 1,
  });
  field.addEventListener("click", () => {
    if (!disabled) toggle();
  });
  root.appendChild(field);

  const chipsRow = WidgetFactory({
    tag: "div",
    display: "flex",
    flexWrap: "wrap",
    gap: 4,
    alignItems: "center",
  });
  field.appendChild(chipsRow);
  const hint = Text({ text: placeholder, size: 14, color: colors.textSecondary });
  field.appendChild(hint);
  const caret = Icon({ icon: "expand_more", size: 20, color: colors.textSecondary });
  field.appendChild(caret);

  const panel = WidgetFactory({
    tag: "div",
    id: listId,
    role: "listbox",
    "aria-multiselectable": "true",
    ...(labelId ? { "aria-labelledby": labelId } : ariaLabel ? { "aria-label": ariaLabel } : null),
    position: "absolute",
    left: 0,
    right: 0,
    top: "100%",
    marginTop: 4,
    zIndex: 20,
    display: "none",
    flexDirection: "column",
    padding: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.border,
    borderRadius: 12,
    boxShadow: "0 8px 24px rgba(0,0,0,.12)",
    maxHeight: 260,
    overflowY: "auto",
  });
  root.appendChild(panel);

  const ordered = () =>
    choices.filter((option) => current.has(option.value)).map((option) => option.value);

  const notify = () => {
    if (typeof changeHandler === "function") changeHandler(ordered());
  };

  const paintChips = () => {
    chipsRow.replaceChildren();
    for (const option of choices) {
      if (!current.has(option.value)) continue;
      chipsRow.appendChild(
        Chip({
          label: option.label,
          size: "small",
          onDelete: disabled
            ? undefined
            : () => {
                current.delete(option.value);
                paint();
                notify();
              },
        }),
      );
    }
    hint.style.display = current.size ? "none" : "block";
  };

  const paintOptions = () => {
    optionEls.forEach((row, index) => {
      const option = choices[index];
      const selected = current.has(option.value);
      row.setAttribute("aria-selected", String(selected));
      row.style.backgroundColor = index === active ? colors.primary : "transparent";
      const text = row.querySelector("[data-label]");
      if (text) text.style.color = index === active ? "#fff" : colors.text;
      const check = row.querySelector("[data-check]");
      if (check) check.style.display = selected ? "flex" : "none";
    });
    field.setAttribute("aria-activedescendant", active >= 0 ? `${listId}-${active}` : "");
  };

  const paint = () => {
    paintChips();
    paintOptions();
  };

  const renderOptions = () => {
    panel.replaceChildren();
    optionEls = choices.map((option, index) => {
      const labelText = Text({ text: option.label, size: 16, color: colors.text });
      labelText.setAttribute("data-label", "1");
      const row = WidgetFactory({
        tag: "div",
        id: `${listId}-${index}`,
        role: "option",
        "aria-selected": String(current.has(option.value)),
        "aria-disabled": option.disabled ? "true" : "false",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        paddingTop: 8,
        paddingBottom: 8,
        paddingLeft: 12,
        paddingRight: 12,
        borderRadius: 8,
        cursor: option.disabled ? "not-allowed" : "pointer",
        opacity: option.disabled ? 0.5 : 1,
        child: labelText,
      });
      const check = Icon({ icon: "check", size: 18, color: colors.primary });
      check.style.display = current.has(option.value) ? "flex" : "none";
      check.setAttribute("data-check", "1");
      row.appendChild(check);
      row.addEventListener("click", () => toggleOption(index));
      panel.appendChild(row);
      return row;
    });
  };

  const toggleOption = (index) => {
    const option = choices[index];
    if (!option || option.disabled || disabled) return;
    if (current.has(option.value)) {
      current.delete(option.value);
    } else {
      if (current.size >= cap) return;
      current.add(option.value);
    }
    paint();
    notify();
  };

  const open = () => {
    if (disabled || isOpen) return;
    isOpen = true;
    active = Math.max(0, choices.findIndex((option) => current.has(option.value)));
    renderOptions();
    panel.style.display = "flex";
    field.setAttribute("aria-expanded", "true");
    caret.update?.({ icon: "expand_less" });
    paintOptions();
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    active = -1;
    panel.replaceChildren();
    optionEls = [];
    panel.style.display = "none";
    field.setAttribute("aria-expanded", "false");
    caret.update?.({ icon: "expand_more" });
    field.setAttribute("aria-activedescendant", "");
  };

  const toggle = () => (isOpen ? close() : open());

  field.addEventListener("keydown", (event) => {
    switch (event.key) {
      case "Enter":
      case " ":
        event.preventDefault();
        if (isOpen && active >= 0) toggleOption(active);
        else toggle();
        return;
      case "ArrowDown":
      case "ArrowUp": {
        event.preventDefault();
        if (!isOpen) {
          open();
          return;
        }
        const step = event.key === "ArrowDown" ? 1 : -1;
        active = (active + step + choices.length) % choices.length;
        paintOptions();
        return;
      }
      case "Escape":
        if (isOpen) {
          event.preventDefault();
          close();
        }
        return;
      case "Tab":
        close();
        return;
      default:
        return;
    }
  });

  root.getValue = () => ordered();
  root.setValue = (next) => {
    current = new Set(
      (Array.isArray(next) ? next : [next]).filter((v) => v !== null && v !== undefined).map(String),
    );
    paint();
  };
  root.open = open;
  root.close = close;

  composeUpdate(root, ["value", "onChange"], (next) => {
    if (next.onChange !== undefined) changeHandler = next.onChange;
    if (next.value !== undefined) root.setValue(next.value);
  });

  root.onUnmount(() => close());
  paint();

  return root;
};

export default MultiSelect;
