/**
 * @file Autocomplete.js
 * @description A text field that suggests matching options while you type.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { shortId } from "../tools/index.js";
import { Input } from "./Input.js";
import { Text } from "./Text.js";

/** One suggestion as `{ value, label }`: a bare string is both. */
const normalize = (item) => {
  if (item === null || item === undefined) return null;
  if (typeof item === "object") {
    const value = item.value ?? item.label;
    return { value: String(value), label: String(item.label ?? value) };
  }
  return { value: String(item), label: String(item) };
};

/**
 * An autocomplete field.
 *
 * It is an `Input` (reused, so it keeps every field feature) plus a listbox of
 * suggestions filtered as you type. Arrow keys move the active option, Enter
 * picks it, Escape closes the list. The field is a `combobox` for a screen
 * reader, with `aria-activedescendant` pointing at the active option.
 *
 * @param {Object} [props]
 * @param {string} [props.value=""] - Initial text.
 * @param {Array<string|{ value: any, label?: string }>} [props.suggestions=[]]
 * @param {(value: string) => void} [props.onInput] - Called with the raw text on every keystroke.
 * @param {(value: string, option: Object) => void} [props.onSelect] - Called when an option is picked.
 * @param {false|((option: Object, text: string) => boolean)} [props.filter] - Default: case-insensitive match on the label. `false` keeps `suggestions` as given.
 * @param {number} [props.minChars=1] - Characters needed before the list opens.
 * @param {number} [props.maxSuggestions=8] - Options shown at most.
 * @param {string} [props.placeholder]
 * @param {string} [props.label]
 * @param {string} [props.ariaLabel] - Accessible name of the field.
 * @param {boolean} [props.disabled=false]
 * @param {string} [props.iconLeft="search"]
 * @param {boolean} [props.clearable=true]
 * @param {number} [props.width] - Width of the field, in framework units.
 * @returns {HTMLElement} The root, with `getValue()`, `setValue()`, `open()`, `close()`.
 */
export const Autocomplete = (props = {}) => {
  const {
    value = "",
    suggestions = [],
    onInput,
    onSelect,
    filter,
    minChars = 1,
    maxSuggestions = 8,
    placeholder,
    label,
    ariaLabel = "Search",
    disabled = false,
    iconLeft = "search",
    clearable = true,
    width,
    ...rest
  } = props;

  const all = (Array.isArray(suggestions) ? suggestions : [suggestions])
    .map(normalize)
    .filter(Boolean);
  const listId = `autocomplete-${shortId()}`;
  let matches = [];
  let active = -1;
  let isOpen = false;
  let selectHandler = onSelect;
  let inputHandler = onInput;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "Autocomplete",
    position: "relative",
    width,
    display: "flex",
    flexDirection: "column",
    gap: 4,
    ...rest,
  });

  const field = Input({
    value,
    placeholder: placeholder ?? "Search",
    label,
    disabled,
    iconLeft,
    clearable,
    fullWidth: true,
    onInput: (text) => {
      refresh(text, true);
      if (typeof inputHandler === "function") inputHandler(text);
    },
    onEnter: (text) => {
      if (isOpen && active >= 0) pick(active);
      else if (isOpen && matches.length === 1) pick(0);
      else if (typeof inputHandler === "function") inputHandler(text);
    },
  });
  root.appendChild(field);

  const list = WidgetFactory({
    tag: "div",
    id: listId,
    role: "listbox",
    "aria-label": ariaLabel,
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
    maxHeight: 280,
    overflowY: "auto",
  });
  root.appendChild(list);

  const nativeInput = field._input;
  if (nativeInput) {
    nativeInput.setAttribute("role", "combobox");
    nativeInput.setAttribute("aria-autocomplete", "list");
    nativeInput.setAttribute("aria-controls", listId);
    nativeInput.setAttribute("aria-expanded", "false");
    if (ariaLabel) nativeInput.setAttribute("aria-label", ariaLabel);
  }

  const paint = () => {
    Array.from(list.children).forEach((row, rowIndex) => {
      const selected = rowIndex === active;
      row.setAttribute("aria-selected", String(selected));
      row.style.backgroundColor = selected ? colors.primary : "transparent";
      const text = row.querySelector("*");
      if (text) text.style.color = selected ? "#fff" : colors.text;
    });
    if (nativeInput) {
      nativeInput.setAttribute(
        "aria-activedescendant",
        active >= 0 ? `${listId}-${active}` : "",
      );
    }
  };

  const render = () => {
    list.replaceChildren();
    matches.forEach((option, index) => {
      const row = WidgetFactory({
        tag: "div",
        id: `${listId}-${index}`,
        role: "option",
        "aria-selected": String(index === active),
        paddingTop: 8,
        paddingBottom: 8,
        paddingLeft: 12,
        paddingRight: 12,
        borderRadius: 8,
        cursor: "pointer",
        child: Text({ text: option.label, size: 16, color: colors.text }),
      });
      // Keep the field focused: a blur would close the list before the click.
      row.addEventListener("mousedown", (event) => event.preventDefault());
      row.addEventListener("click", () => pick(index));
      list.appendChild(row);
    });
    const visible = isOpen && matches.length > 0;
    list.style.display = visible ? "flex" : "none";
    if (nativeInput) {
      nativeInput.setAttribute("aria-expanded", String(visible));
    }
    paint();
  };

  const refresh = (text, open) => {
    const query = String(text ?? "").trim();
    if (query.length < minChars) {
      matches = [];
      active = -1;
      isOpen = false;
      render();
      return;
    }
    const test =
      filter === false
        ? () => true
        : typeof filter === "function"
          ? (option) => filter(option, query)
          : (option) => option.label.toLowerCase().includes(query.toLowerCase());
    matches = all.filter(test).slice(0, Math.max(1, maxSuggestions));
    // startsWith matches first, then the rest, so "Man" puts Manzana above Mandarina? both start; stable sort keeps order
    matches.sort((a, b) => {
      const aStarts = a.label.toLowerCase().startsWith(query.toLowerCase()) ? 0 : 1;
      const bStarts = b.label.toLowerCase().startsWith(query.toLowerCase()) ? 0 : 1;
      return aStarts - bStarts;
    });
    active = matches.length ? 0 : -1;
    isOpen = open !== false && matches.length > 0;
    render();
  };

  const pick = (index) => {
    const option = matches[index];
    if (!option) return;
    field.setValue(option.value);
    isOpen = false;
    matches = [];
    active = -1;
    render();
    if (typeof selectHandler === "function") selectHandler(option.value, option);
  };

  // The listbox never takes focus: it is operated from the field through
  // `aria-activedescendant`, the way the ARIA combobox pattern asks. There is
  // no Tab scope to hold while it is open, so Tab closes it and moves on.
  const onKeyDown = (event) => {
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        if (!isOpen && matches.length === 0) refresh(field.getValue(), true);
        if (!isOpen) return;
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        active = (active + step + matches.length) % matches.length;
        paint();
        return;
      }
      case "Enter":
        if (isOpen && active >= 0) {
          event.preventDefault();
          pick(active);
        }
        return;
      case "Escape":
        if (isOpen) {
          event.preventDefault();
          isOpen = false;
          render();
        }
        return;
      case "Tab":
        if (isOpen) {
          isOpen = false;
          render();
        }
        return;
      case "Home":
        if (isOpen) {
          active = 0;
          paint();
        }
        return;
      case "End":
        if (isOpen) {
          active = matches.length - 1;
          paint();
        }
        return;
      default:
        return;
    }
  };
  root.addEventListener("keydown", onKeyDown);

  const onBlur = () => {
    // The list closes a moment later so a press on an option still lands.
    setTimeout(() => {
      if (!root.contains(document.activeElement)) {
        isOpen = false;
        render();
      }
    }, 120);
  };
  if (nativeInput) nativeInput.addEventListener("blur", onBlur);

  root.getValue = () => field.getValue();
  root.setValue = (next) => {
    field.setValue(String(next ?? ""));
    isOpen = false;
    matches = [];
    active = -1;
    render();
  };
  root.open = () => {
    refresh(field.getValue(), true);
  };
  root.close = () => {
    isOpen = false;
    render();
  };

  composeUpdate(root, ["value", "suggestions", "onSelect", "onInput"], (next) => {
    if (next.onSelect !== undefined) selectHandler = next.onSelect;
    if (next.onInput !== undefined) inputHandler = next.onInput;
    if (next.value !== undefined) root.setValue(next.value);
  });

  render();
  root.onUnmount(() => {
    root.removeEventListener("keydown", onKeyDown);
    if (nativeInput) nativeInput.removeEventListener("blur", onBlur);
  });

  return root;
};

export default Autocomplete;
