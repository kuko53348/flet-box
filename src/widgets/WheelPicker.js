/**
 * @file WheelPicker.js
 * @description An iOS-style wheel: a snapping column where the row in the
 * middle is the value.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { Text } from "./Text.js";
import { colors } from "../utils/themes.js";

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
 * A wheel picker.
 *
 * The selected value is the row under the centre band. Scrolling snaps to a
 * row and reports it, the arrows/Home/End move a focused wheel, and
 * `setValue()` moves it without calling `onChange`. It is a `listbox` for a
 * screen reader, with one `option` per row.
 *
 * @param {Object} [props]
 * @param {Array<string|{ value: any, label?: string }>} [props.items=[]]
 * @param {string} [props.value] - Selected value (the first item by default).
 * @param {(value: string, index: number, item: Object) => void} [props.onChange]
 * @param {number} [props.itemHeight=40] - Height of one row, in framework units.
 * @param {number} [props.visible=5] - Rows shown; the middle one is the value.
 * @param {number} [props.width] - Width of the wheel, in framework units.
 * @param {string} [props.ariaLabel="Selector"] - Accessible name of the listbox.
 * @returns {HTMLElement} The root, with `getValue()` and `setValue()`.
 */
export const WheelPicker = (props = {}) => {
  const {
    items = [],
    value,
    onChange,
    itemHeight = 40,
    visible = 5,
    looping = false,
    width,
    ariaLabel = "Selector",
    ...rest
  } = props;

  const choices = (Array.isArray(items) ? items : [items]).map(normalize).filter(Boolean);
  const rowHeight = Math.max(1, Number(itemHeight) || 40);
  const shown = Math.max(1, Math.floor(Number(visible) || 5));
  const pad = Math.floor((shown - 1) / 2) * rowHeight;
  let current = value !== undefined ? String(value) : choices[0]?.value ?? null;
  let index = Math.max(0, choices.findIndex((item) => item.value === current));
  current = choices[index]?.value ?? null;
  let pressHandler = onChange;
  let frame = 0;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "WheelPicker",
    role: "listbox",
    "aria-label": ariaLabel,
    tabIndex: 0,
    position: "relative",
    height: rowHeight * shown,
    width,
    overflow: "hidden",
    borderRadius: 12,
    backgroundColor: colors.surface,
    ...rest,
  });

  const scroller = WidgetFactory({
    tag: "div",
    position: "absolute",
    inset: 0,
    overflowY: "auto",
    overflowX: "hidden",
    scrollbarWidth: "none",
    paddingTop: pad,
    paddingBottom: pad,
    display: "flex",
    flexDirection: "column",
  });
  // Real CSS properties the prop registry does not carry yet: written on the
  // element instead of routed (neither is a length, so no scale question).
  scroller.style.scrollSnapType = "y mandatory";
  root.appendChild(scroller);

  const rows = choices.map((item, rowIndex) => {
    const row = WidgetFactory({
      tag: "div",
      role: "option",
      "aria-selected": String(rowIndex === index),
      height: rowHeight,
      flexShrink: 0,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      cursor: "pointer",
      onPress: () => select(rowIndex, true),
      child: Text({ text: item.label, size: 16, color: colors.textSecondary }),
    });
    row.style.scrollSnapAlign = "center";
    return row;
  });
  rows.forEach((row) => scroller.appendChild(row));

  // The band that marks which row is the value.
  root.appendChild(
    WidgetFactory({
      tag: "div",
      position: "absolute",
      left: 0,
      right: 0,
      top: pad,
      height: rowHeight,
      borderWidth: 1,
      borderStyle: "solid",
      borderColor: colors.border,
      borderRadius: 8,
      pointerEvents: "none",
    }),
  );

  const paint = () => {
    rows.forEach((row, rowIndex) => {
      const selected = rowIndex === index;
      row.setAttribute("aria-selected", String(selected));
      const text = row.querySelector("*");
      if (text) {
        text.style.color = selected ? colors.primary : colors.textSecondary;
        text.style.fontWeight = selected ? "600" : "400";
      }
    });
  };

  const notify = () => {
    if (typeof pressHandler === "function") pressHandler(current, index, choices[index]);
  };

  const scrollToIndex = (next, smooth = false) => {
    scroller.scrollTo({ top: next * rowHeight, behavior: smooth ? "smooth" : "auto" });
  };

  const select = (next, fromUser = true, smooth = true) => {
    const n = choices.length;
    const bounded = looping
      ? (n ? ((next % n) + n) % n : 0)
      : Math.max(0, Math.min(n - 1, next));
    if (bounded === index) {
      paint();
      return;
    }
    index = bounded;
    current = choices[index]?.value ?? null;
    paint();
    scrollToIndex(index, smooth);
    if (fromUser) notify();
  };

  const onScroll = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const next = Math.round(scroller.scrollTop / rowHeight);
      if (looping) {
        const max = Math.max(0, choices.length - 1);
        const atBottom = scroller.scrollTop >= maxScroll() - 1;
        const atTop = scroller.scrollTop <= 1;
        if (atBottom && lastTop < scroller.scrollTop && next >= max) {
          scroller.scrollTop = 0;
          select(0, true, false);
          lastTop = 0;
          return;
        }
        if (atTop && lastTop > scroller.scrollTop && next <= 0) {
          scroller.scrollTop = maxScroll();
          select(max, true, false);
          lastTop = maxScroll();
          return;
        }
      }
      lastTop = scroller.scrollTop;
      if (next !== index) select(next, true, false);
    });
  };
  const maxScroll = () => Math.max(0, scroller.scrollHeight - scroller.clientHeight);
  let lastTop = scroller.scrollTop;
  scroller.addEventListener("scroll", onScroll, { passive: true });

  const onKeyDown = (event) => {
    const step =
      event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (event.key === "Home") {
      event.preventDefault();
      select(0);
    } else if (event.key === "End") {
      event.preventDefault();
      select(choices.length - 1);
    } else if (step) {
      event.preventDefault();
      select(index + step);
    }
  };
  root.addEventListener("keydown", onKeyDown);

  // The wheel is centred once it has a real height (before mounting it is 0).
  root.onMount(() => scrollToIndex(index, false));

  root.getValue = () => current;
  root.setValue = (next, options = {}) => {
    const at = choices.findIndex((item) => item.value === String(next));
    if (at === -1) return;
    select(at, false, options.animate !== false);
  };

  composeUpdate(root, ["items", "value", "onChange"], (next) => {
    if (next.onChange !== undefined) pressHandler = next.onChange;
    if (next.value !== undefined) root.setValue(next.value, { animate: false });
  });

  paint();
  root.onUnmount(() => {
    if (frame) cancelAnimationFrame(frame);
    scroller.removeEventListener("scroll", onScroll);
    root.removeEventListener("keydown", onKeyDown);
  });

  return root;
};

export default WheelPicker;
