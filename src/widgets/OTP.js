/**
 * @file OTP.js
 * @description A one-time-code field: one box per digit, focus that advances
 * itself, and a paste that fills the rest.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";

/**
 * A one-time-code input.
 *
 * Each box holds one digit; typing advances the focus, Backspace on an empty
 * box goes back, and pasting a code fills from the box the paste landed on.
 * `onChange` fires with the code so far, `onComplete` when every box is full.
 *
 * @param {Object} [props]
 * @param {number} [props.length=6] - How many digits.
 * @param {string} [props.value=""] - Initial code.
 * @param {(code: string) => void} [props.onChange] - Called after every edit.
 * @param {(code: string) => void} [props.onComplete] - Called when the code is full.
 * @param {boolean} [props.mask=false] - Draw dots instead of digits.
 * @param {number} [props.size=44] - Edge of one box, in framework units.
 * @param {number} [props.gap=8] - Space between boxes.
 * @param {boolean} [props.disabled=false]
 * @param {string} [props.ariaLabel="Código de verificación"] - Accessible name of the group.
 * @returns {HTMLElement} The root, with `getValue()`, `setValue()`, `clear()` and `focus()`.
 */
export const OTP = (props = {}) => {
  const {
    length = 6,
    value = "",
    onChange,
    onComplete,
    mask = false,
    size = 44,
    gap = 8,
    disabled = false,
    ariaLabel = "Código de verificación",
    ...rest
  } = props;

  const count = Math.max(1, Math.floor(Number(length) || 6));
  const handlers = { onChange, onComplete };
  const cells = [];

  const root = WidgetFactory({
    tag: "div",
    widgetName: "OTP",
    role: "group",
    "aria-label": ariaLabel,
    display: "flex",
    gap,
    ...rest,
  });

  const read = () => cells.map((cell) => cell.value).join("");

  const emit = () => {
    const code = read();
    if (typeof handlers.onChange === "function") handlers.onChange(code);
    if (code.length === count && typeof handlers.onComplete === "function") {
      handlers.onComplete(code);
    }
  };

  const focusAt = (index) => {
    const cell = cells[Math.max(0, Math.min(count - 1, index))];
    cell?.focus();
  };

  for (let index = 0; index < count; index++) {
    const cell = WidgetFactory({
      tag: "input",
      type: mask ? "password" : "text",
      "aria-label": `Dígito ${index + 1} de ${count}`,
      width: size,
      height: size,
      textAlign: "center",
      fontSize: 18,
      fontWeight: 600,
      color: colors.text,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderStyle: "solid",
      borderColor: colors.border,
      borderRadius: 8,
      onInput: (event) => {
        // One digit per box, whatever the keyboard or an autofill sends.
        const digits = String(event.target.value).replace(/\D/g, "");
        event.target.value = digits.slice(-1);
        if (event.target.value) focusAt(index + 1);
        emit();
      },
      onKeyDown: (event) => {
        if (event.key === "Backspace" && !event.target.value) {
          event.preventDefault();
          const previous = cells[index - 1];
          if (previous) previous.value = "";
          focusAt(index - 1);
          emit();
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          focusAt(index - 1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          focusAt(index + 1);
        }
      },
      // A focused box selects its digit, so typing replaces it.
      onFocus: (event) => event.target.select?.(),
    });
    cell.maxLength = 1;
    cell.setAttribute("inputmode", "numeric");
    cell.setAttribute("autocomplete", index === 0 ? "one-time-code" : "off");
    cells.push(cell);
    root.appendChild(cell);
  }

  const onPaste = (event) => {
    const text = String(event.clipboardData?.getData("text") || "").replace(/\D/g, "");
    if (!text) return;
    event.preventDefault();
    // Fill from the box the paste landed on, not always from the first one.
    const start = Math.max(0, cells.indexOf(event.target));
    let cursor = start;
    for (const digit of text) {
      if (cursor >= count) break;
      cells[cursor].value = digit;
      cursor++;
    }
    focusAt(cursor);
    emit();
  };
  root.addEventListener("paste", onPaste);

  const setValue = (next) => {
    const digits = String(next ?? "").replace(/\D/g, "").slice(0, count);
    cells.forEach((cell, index) => {
      cell.value = digits[index] || "";
    });
  };

  root.getValue = read;
  root.setValue = setValue;
  root.clear = () => {
    setValue("");
    focusAt(0);
  };
  root.focus = () => focusAt(0);

  const paintDisabled = (off) => {
    cells.forEach((cell) => {
      cell.disabled = off;
    });
    root.style.opacity = off ? "0.5" : "1";
  };

  composeUpdate(root, ["value", "disabled"], (next) => {
    if (next.value !== undefined) setValue(next.value);
    if (next.disabled !== undefined) paintDisabled(Boolean(next.disabled));
  });

  setValue(value);
  if (disabled) paintDisabled(true);

  root.onUnmount(() => root.removeEventListener("paste", onPaste));

  return root;
};

export default OTP;
