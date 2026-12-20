/**
 * @file Splitter.js
 * @description Two panes with a divider the reader can drag or move by keyboard.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";

/** Two positive shares that add up to 100. */
const normalizeSizes = (sizes) => {
  const list = (Array.isArray(sizes) ? sizes : [sizes]).map(Number).filter((n) => Number.isFinite(n) && n >= 0);
  const [a = 50, b = 50] = list;
  const sum = a + b;
  if (sum <= 0) return [50, 50];
  return [(a / sum) * 100, (b / sum) * 100];
};

/**
 * A resizable two-pane layout.
 *
 * The divider is a real `separator` (Tab stop, arrows/Home/End move it,
 * `aria-valuenow` says where it is) and can be dragged with the pointer.
 * `sizes` are percentages of the container; `onChange` reports the pair when
 * the reader moves it, and `setSizes()` moves it without calling back.
 *
 * @param {Object} [props]
 * @param {HTMLElement} [props.start] - First pane (left or top).
 * @param {HTMLElement} [props.end] - Second pane (right or bottom).
 * @param {"horizontal"|"vertical"} [props.direction="horizontal"] - Horizontal puts the panes side by side.
 * @param {[number, number]} [props.sizes=[50, 50]] - Percentages, normalized to 100.
 * @param {number} [props.minSize=80] - Smallest pane, in framework units.
 * @param {number} [props.handleSize=8] - Thickness of the divider, in framework units.
 * @param {([number, number]) => void} [props.onChange] - Called after a drag or a key move.
 * @returns {HTMLElement} The root, with `getSizes()` and `setSizes()`.
 */
export const Splitter = (props = {}) => {
  const {
    start,
    end,
    direction = "horizontal",
    sizes = [50, 50],
    minSize = 80,
    handleSize = 8,
    onChange,
    ...rest
  } = props;

  const isRow = direction !== "vertical";
  let current = normalizeSizes(sizes);
  let changeHandler = onChange;
  let dragging = false;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "Splitter",
    display: "flex",
    flexDirection: isRow ? "row" : "column",
    width: "100%",
    ...(isRow ? null : { height: 320 }),
    ...rest,
  });

  const pane = (child, index) =>
    WidgetFactory({
      tag: "div",
      flexBasis: `${current[index]}%`,
      flexGrow: 0,
      flexShrink: 0,
      minWidth: isRow ? minSize : 0,
      minHeight: isRow ? 0 : minSize,
      overflow: "auto",
      ...(child ? { child } : null),
    });

  const first = pane(start, 0);
  const handle = WidgetFactory({
    tag: "div",
    role: "separator",
    "aria-orientation": isRow ? "vertical" : "horizontal",
    "aria-valuemin": 0,
    "aria-valuemax": 100,
    "aria-valuenow": Math.round(current[0]),
    tabIndex: 0,
    width: isRow ? handleSize : "100%",
    height: isRow ? "100%" : handleSize,
    minHeight: isRow ? 40 : undefined,
    flexShrink: 0,
    cursor: isRow ? "col-resize" : "row-resize",
    backgroundColor: colors.divider,
    borderRadius: 999,
    touchAction: "none",
  });
  const second = pane(end, 1);

  root.appendChild(first);
  root.appendChild(handle);
  root.appendChild(second);

  const rounded = () => {
    const a = Math.round(current[0]);
    return [a, 100 - a];
  };

  const paint = () => {
    first.style.flexBasis = `${current[0]}%`;
    second.style.flexBasis = `${current[1]}%`;
    handle.setAttribute("aria-valuenow", String(rounded()[0]));
  };

  const notify = () => {
    if (typeof changeHandler === "function") changeHandler(rounded());
  };

  /** Limits in percent, from the minimum pane size in px. */
  const limits = () => {
    const rect = root.getBoundingClientRect();
    const total = (isRow ? rect.width : rect.height) || 1;
    const minPct = Math.min(45, (minSize / total) * 100);
    return [minPct, 100 - minPct];
  };

  const put = (percent) => {
    const [low, high] = limits();
    const a = Math.max(low, Math.min(high, percent));
    current = [a, 100 - a];
    paint();
  };

  const onPointerMove = (event) => {
    const rect = root.getBoundingClientRect();
    const total = (isRow ? rect.width : rect.height) || 1;
    const position = isRow ? event.clientX - rect.left : event.clientY - rect.top;
    put((position / total) * 100);
  };

  const onPointerUp = () => {
    if (!dragging) return;
    dragging = false;
    document.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerup", onPointerUp);
    notify();
  };

  handle.addEventListener("pointerdown", (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    dragging = true;
    event.preventDefault();
    document.addEventListener("pointermove", onPointerMove);
    document.addEventListener("pointerup", onPointerUp);
  });

  handle.addEventListener("keydown", (event) => {
    const step = event.shiftKey ? 10 : 2;
    const grow = isRow ? "ArrowRight" : "ArrowDown";
    const shrink = isRow ? "ArrowLeft" : "ArrowUp";
    if (event.key === grow) put(current[0] + step);
    else if (event.key === shrink) put(current[0] - step);
    else if (event.key === "Home") put(limits()[0]);
    else if (event.key === "End") put(limits()[1]);
    else return;
    event.preventDefault();
    notify();
  });

  root.getSizes = () => rounded();
  root.setSizes = (next) => {
    current = normalizeSizes(next);
    paint();
  };

  composeUpdate(root, ["sizes", "onChange"], (next) => {
    if (next.onChange !== undefined) changeHandler = next.onChange;
    if (next.sizes !== undefined) root.setSizes(next.sizes);
  });

  root.onUnmount(() => {
    document.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerup", onPointerUp);
  });

  paint();

  return root;
};

export default Splitter;
