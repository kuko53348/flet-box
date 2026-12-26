/**
 * @file TimePicker.js
 * @description A time field: a read-only input that opens hour and minute wheels.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { Input } from "./Input.js";
import { WheelPicker } from "./WheelPicker.js";
import { trapFocus } from "../utils/focusScope.js";

const pad = (n) => String(n).padStart(2, "0");

/** `"HH:MM"` -> `{ h, m }`, clamped and tolerant of a missing part. */
const parseTime = (value) => {
  const [rawHour, rawMinute] = String(value ?? "").split(":");
  const h = Math.min(23, Math.max(0, Number.parseInt(rawHour, 10) || 0));
  const m = Math.min(59, Math.max(0, Number.parseInt(rawMinute, 10) || 0));
  return { h, m };
};

/**
 * A time picker.
 *
 * The field is an `Input` (reused, read-only) and the panel is two
 * `WheelPicker`s that agree on one `HH:MM` value: hours and minutes (and AM/PM
 * with `hourFormat: "12"`). Every wheel move rewrites the field and calls
 * `onChange`; `setValue()` is silent. Clicking the field or pressing
 * Enter/ArrowDown opens it, Escape closes it.
 *
 * @param {Object} [props]
 * @param {string} [props.value=""] - Initial time, `HH:MM` (24-hour).
 * @param {(value: string) => void} [props.onChange] - Called with `HH:MM` after every wheel move or clear.
 * @param {"24"|"12"} [props.hourFormat="24"] - 12 adds an AM/PM wheel.
 * @param {number} [props.minuteStep=1] - Minutes between rows (5, 15...).
 * @param {string} [props.label]
 * @param {string} [props.placeholder="hh:mm"]
 * @param {string} [props.ariaLabel] - Accessible name when there is no label.
 * @param {boolean} [props.disabled=false]
 * @param {boolean} [props.clearable=true]
 * @param {string} [props.iconLeft="schedule"]
 * @param {number} [props.width] - Width of the field, in framework units.
 * @returns {HTMLElement} The root, with `getValue()`, `setValue()`, `open()`, `close()`.
 */
export const TimePicker = (props = {}) => {
  const {
    value = "",
    onChange,
    hourFormat = "24",
    minuteStep = 1,
    label,
    placeholder,
    ariaLabel,
    disabled = false,
    clearable = true,
    iconLeft = "schedule",
    width,
    ...rest
  } = props;

  const is12 = String(hourFormat) === "12";
  const step = Math.min(59, Math.max(1, Math.floor(Number(minuteStep) || 1)));
  let current = value ? String(value) : "";
  let changeHandler = onChange;
  let isOpen = false;
  let releasePanelFocus = null;

  const display = (hhmm) => {
    if (!hhmm) return "";
    const { h, m } = parseTime(hhmm);
    if (!is12) return `${pad(h)}:${pad(m)}`;
    const suffix = h >= 12 ? "PM" : "AM";
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return `${pad(hour12)}:${pad(m)} ${suffix}`;
  };

  const root = WidgetFactory({
    tag: "div",
    widgetName: "TimePicker",
    position: "relative",
    width,
    display: "flex",
    flexDirection: "column",
    gap: 4,
    ...rest,
  });

  const field = Input({
    value: display(current),
    placeholder: placeholder ?? "hh:mm",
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
    top: "100%",
    marginTop: 4,
    zIndex: 20,
    display: "none",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    padding: 8,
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

  const write = (h, m) => {
    current = `${pad(h)}:${pad(m)}`;
    field.setValue(display(current));
  };

  const open = () => {
    if (disabled || isOpen) return;
    isOpen = true;
    panel.replaceChildren();
    const { h, m } = parseTime(current || "00:00");

    const hourItems = is12
      ? Array.from({ length: 12 }, (_, i) => pad(i + 1))
      : Array.from({ length: 24 }, (_, i) => pad(i));
    const hourValue = is12 ? pad((h % 12) + 1) : pad(h);
    panel.appendChild(
      WheelPicker({
        items: hourItems,
        value: hourValue,
        itemHeight: 40,
        visible: 5,
        width: 72,
        ariaLabel: "Hora",
        onChange: (text) => {
          const { h: hour, m: minute } = parseTime(current || "00:00");
          if (!is12) {
            write(Number(text), minute);
            notify();
            return;
          }
          const hour12 = Number(text) % 12;
          const pm = hour >= 12;
          write(pm ? hour12 + 12 : hour12, minute);
          notify();
        },
      }),
    );

    const minuteItems = [];
    for (let minute = 0; minute < 60; minute += step) minuteItems.push(pad(minute));
    const snapped = minuteItems.includes(pad(m)) ? pad(m) : minuteItems[0];
    panel.appendChild(
      WheelPicker({
        items: minuteItems,
        value: snapped,
        itemHeight: 40,
        visible: 5,
        width: 72,
        ariaLabel: "Minutos",
        onChange: (text) => {
          const { h: hour } = parseTime(current || "00:00");
          write(hour, Number(text));
          notify();
        },
      }),
    );

    if (is12) {
      panel.appendChild(
        WheelPicker({
          items: ["AM", "PM"],
          value: h >= 12 ? "PM" : "AM",
          itemHeight: 40,
          visible: 5,
          width: 64,
          ariaLabel: "AM o PM",
          onChange: (text) => {
            const { h: hour, m: minute } = parseTime(current || "00:00");
            const hour12 = hour % 12;
            write(text === "PM" ? hour12 + 12 : hour12, minute);
            notify();
          },
        }),
      );
    }

    panel.style.display = "flex";
    if (nativeInput) nativeInput.setAttribute("aria-expanded", "true");
    // The wheels are interactive: Tab stays inside the panel while it is open.
    releasePanelFocus = trapFocus(panel);
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    panel.replaceChildren();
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
    if (!next) {
      current = "";
    } else {
      const { h, m } = parseTime(next);
      const snapped = Math.min(Math.floor(59 / step) * step, Math.round(m / step) * step);
      current = `${pad(h)}:${pad(snapped)}`;
    }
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

export default TimePicker;
