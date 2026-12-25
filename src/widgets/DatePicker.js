/**
 * @file DatePicker.js
 * @description A date field: a read-only input that opens a month calendar.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { formatDate } from "../tools/time.js";
import { Input } from "./Input.js";
import { Calendar } from "./Calendar.js";
import { trapFocus } from "../utils/focusScope.js";

/** Parse `YYYY-MM-DD` as a local date (never UTC, which shifts the day). */
const toLocalDate = (iso) => {
  const [year, month, day] = String(iso ?? "").split("-").map(Number);
  return year && month && day ? new Date(year, month - 1, day) : null;
};

/**
 * A date picker.
 *
 * The field is an `Input` (reused, read-only) and the panel is the `Calendar`
 * widget: picking a day writes `YYYY-MM-DD` back into the field, closes the
 * panel and calls `onChange`. Clicking the field or pressing Enter/ArrowDown
 * opens it; Escape closes it. `setValue()` is silent.
 *
 * @param {Object} [props]
 * @param {string} [props.value=""] - Initial date, `YYYY-MM-DD`.
 * @param {(iso: string) => void} [props.onChange] - Called with `YYYY-MM-DD` when a day is picked or the field is cleared.
 * @param {string} [props.format="DD/MM/YYYY"] - How the field prints the date (the value stays ISO).
 * @param {string} [props.label]
 * @param {string} [props.placeholder="dd/mm/aaaa"]
 * @param {string} [props.ariaLabel] - Accessible name when there is no label.
 * @param {boolean} [props.disabled=false]
 * @param {boolean} [props.clearable=true]
 * @param {string} [props.iconLeft="calendar_month"]
 * @param {string} [props.locale="es-ES"] - Month and weekday names in the calendar.
 * @param {number} [props.firstDayOfWeek=1]
 * @param {string} [props.min] - Earliest selectable day, `YYYY-MM-DD`.
 * @param {string} [props.max] - Latest selectable day, `YYYY-MM-DD`.
 * @param {number} [props.width] - Width of the field, in framework units.
 * @returns {HTMLElement} The root, with `getValue()`, `setValue()`, `open()`, `close()`.
 */
export const DatePicker = (props = {}) => {
  const {
    value = "",
    onChange,
    format = "DD/MM/YYYY",
    label,
    placeholder,
    ariaLabel,
    disabled = false,
    clearable = true,
    iconLeft = "calendar_month",
    locale = "es-ES",
    firstDayOfWeek = 1,
    min,
    max,
    width,
    ...rest
  } = props;

  let current = value ? String(value) : "";
  let changeHandler = onChange;
  let calendar = null;
  let isOpen = false;
  let releasePanelFocus = null;

  const display = (iso) => {
    if (!iso) return "";
    const local = toLocalDate(iso);
    return local ? formatDate(local, format) : String(iso);
  };

  const root = WidgetFactory({
    tag: "div",
    widgetName: "DatePicker",
    position: "relative",
    width,
    display: "flex",
    flexDirection: "column",
    gap: 4,
    ...rest,
  });

  const field = Input({
    value: display(current),
    placeholder: placeholder ?? "dd/mm/aaaa",
    label,
    disabled,
    iconLeft,
    clearable,
    readOnly: true,
    fullWidth: true,
    // The only input the field accepts is the clear button (it is read-only).
    onChange: (text) => {
      if (text) return;
      current = "";
      close();
      notify();
    },
  });
  root.appendChild(field);

  const panel = WidgetFactory({
    tag: "div",
    position: "absolute",
    left: 0,
    right: 0,
    top: "100%",
    marginTop: 4,
    zIndex: 20,
    display: "none",
    padding: 8,
    maxWidth: "100%",
    // The calendar is tall; cap it to the viewport and scroll inside instead
    // of running off the screen when opened near the bottom.
    maxHeight: "calc(100vh - 2rem)",
    overflowY: "auto",
    overflowX: "hidden",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.border,
    borderRadius: 12,
    boxShadow: "0 8px 24px rgba(0,0,0,.12)",
  });
  root.appendChild(panel);

  const nativeInput = field._input;
  if (nativeInput) {
    nativeInput.setAttribute("aria-haspopup", "dialog");
    nativeInput.setAttribute("aria-expanded", "false");
    if (ariaLabel && !label) nativeInput.setAttribute("aria-label", ariaLabel);
  }

  const notify = () => {
    if (typeof changeHandler === "function") changeHandler(current);
  };

  const open = () => {
    if (disabled || isOpen) return;
    isOpen = true;
    panel.replaceChildren();
    calendar = Calendar({
      value: current || null,
      locale,
      firstDayOfWeek,
      min,
      max,
      onSelect: (iso) => {
        current = String(iso);
        field.setValue(display(current));
        close();
        notify();
      },
    });
    panel.appendChild(calendar);
    panel.style.display = "block";
    if (nativeInput) nativeInput.setAttribute("aria-expanded", "true");
    // The panel is interactive (days are buttons): while it is open Tab stays
    // inside it, and closing hands focus back to the field.
    releasePanelFocus = trapFocus(panel);
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    panel.replaceChildren();
    calendar = null;
    panel.style.display = "none";
    if (nativeInput) nativeInput.setAttribute("aria-expanded", "false");
    if (releasePanelFocus) {
      releasePanelFocus();
      releasePanelFocus = null;
    }
  };

  const toggle = () => (isOpen ? close() : open());

  if (nativeInput) {
    nativeInput.addEventListener("click", toggle);
    nativeInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === "ArrowDown") {
        event.preventDefault();
        open();
      } else if (event.key === "Escape") {
        close();
      }
    });
  }

  root.getValue = () => current;
  root.setValue = (next) => {
    current = next ? String(next) : "";
    field.setValue(display(current));
    close();
  };
  root.open = open;
  root.close = close;

  composeUpdate(root, ["value", "onChange"], (next) => {
    if (next.onChange !== undefined) changeHandler = next.onChange;
    if (next.value !== undefined) root.setValue(next.value);
  });

  root.onUnmount(() => close());

  return root;
};

export default DatePicker;
