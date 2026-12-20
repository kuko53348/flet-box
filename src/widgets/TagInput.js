/**
 * @file TagInput.js
 * @description A field of removable tags with room to type the next one.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { Chip } from "./Chip.js";
import { colors } from "../utils/themes.js";

/**
 * A tag field.
 *
 * Each tag is a `Chip` with its own remove control (the chip already owns that
 * pill), and the input beside them adds one on Enter or comma and removes the
 * last on Backspace when empty. `onChange` receives the whole list after every
 * move; `setValue()` moves it without calling back.
 *
 * @param {Object} [props]
 * @param {string[]} [props.tags=[]] - Initial tags.
 * @param {string} [props.placeholder="Añadir…"] - Hint of the empty input.
 * @param {(tags: string[]) => void} [props.onChange] - Called after every add or remove.
 * @param {number} [props.maxTags] - Ceiling for the list.
 * @param {boolean} [props.allowDuplicates=false] - Keep a repeated tag.
 * @param {boolean} [props.disabled=false]
 * @param {string} [props.ariaLabel="Etiquetas"] - Accessible name of the input.
 * @returns {HTMLElement} The root, with `getValue()` and `setValue()`.
 */
export const TagInput = (props = {}) => {
  const {
    tags = [],
    placeholder = "Añadir…",
    onChange,
    maxTags,
    allowDuplicates = false,
    disabled = false,
    ariaLabel = "Etiquetas",
    ...rest
  } = props;

  let values = (Array.isArray(tags) ? tags : [tags])
    .filter((tag) => tag !== null && tag !== undefined)
    .map(String);
  const handlers = { onChange };
  const limit = maxTags === undefined ? Infinity : Math.max(0, Math.floor(Number(maxTags) || 0));
  let isDisabled = Boolean(disabled);

  const root = WidgetFactory({
    tag: "div",
    widgetName: "TagInput",
    "data-fb-field": "",
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    minHeight: 40,
    padding: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...rest,
  });

  const input = WidgetFactory({
    tag: "input",
    type: "text",
    "aria-label": ariaLabel,
    placeholder,
    flex: 1,
    minWidth: 80,
    height: 32,
    border: "none",
    backgroundColor: "transparent",
    color: colors.text,
    fontSize: 16,
    fontFamily: "inherit",
    onKeyDown: (event) => {
      if (isDisabled) return;
      if (event.key === "Enter" || event.key === ",") {
        event.preventDefault();
        add(event.target.value);
      } else if (event.key === "Backspace" && !event.target.value && values.length) {
        remove(values[values.length - 1]);
      }
    },
  });
  root.appendChild(input);

  let chipEls = [];

  const rebuild = () => {
    chipEls.forEach((chip) => chip.remove());
    chipEls = values.map((tag) => {
      const chip = Chip({
        label: tag,
        onDelete: isDisabled ? undefined : () => remove(tag),
      });
      root.insertBefore(chip, input);
      return chip;
    });
    input.disabled = isDisabled;
    root.style.opacity = isDisabled ? "0.5" : "1";
  };

  const notify = () => {
    if (typeof handlers.onChange === "function") handlers.onChange([...values]);
  };

  const add = (raw) => {
    const text = String(raw ?? "").trim();
    if (!text || values.length >= limit) return;
    if (!allowDuplicates && values.includes(text)) {
      input.value = "";
      return;
    }
    values = [...values, text];
    input.value = "";
    rebuild();
    notify();
  };

  const remove = (tag) => {
    const index = values.indexOf(tag);
    if (index === -1) return;
    values = values.filter((_, i) => i !== index);
    rebuild();
    notify();
  };

  root.getValue = () => [...values];
  root.setValue = (next) => {
    values = (Array.isArray(next) ? next : [next])
      .filter((tag) => tag !== null && tag !== undefined)
      .map(String)
      .slice(0, limit);
    rebuild();
  };

  composeUpdate(root, ["tags", "disabled", "onChange"], (next) => {
    if (next.tags !== undefined) root.setValue(next.tags);
    if (next.disabled !== undefined) {
      isDisabled = Boolean(next.disabled);
      rebuild();
    }
    if (next.onChange !== undefined) handlers.onChange = next.onChange;
  });

  rebuild();
  return root;
};

export default TagInput;
