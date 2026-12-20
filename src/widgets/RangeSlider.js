/**
 * @file RangeSlider.js
 * @description A slider with two thumbs: one value range, dragged from either
 * end, never crossing.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";

/**
 * A range slider.
 *
 * The pair is the widget's own state: dragging a thumb (or pressing the track
 * near one), the arrow keys on a focused thumb, `update({ value })` and
 * `setValue()` all move it. The thumbs clamp against each other instead of
 * crossing, and the values snap to `step`.
 *
 * @param {Object} [props]
 * @param {number} [props.min=0] - Range start.
 * @param {number} [props.max=100] - Range end.
 * @param {[number, number]} [props.value=[min, max]] - The selected pair.
 * @param {number} [props.step=1] - Snap increment.
 * @param {(value: [number, number]) => void} [props.onChange] - Called while the pair moves.
 * @param {(value: [number, number]) => void} [props.onChangeEnd] - Called when a drag ends.
 * @param {boolean} [props.disabled=false]
 * @param {string} [props.activeColor] - The selected part of the track.
 * @param {string} [props.trackColor] - The rest of the track.
 * @param {string} [props.thumbColor]
 * @returns {HTMLElement} The root, with `getValue()` and `setValue()`.
 */
export const RangeSlider = (props = {}) => {
  const {
    min = 0,
    max = 100,
    value = [min, max],
    step = 1,
    onChange,
    onChangeEnd,
    disabled = false,
    activeColor = colors.primary,
    trackColor = colors.border,
    thumbColor = colors.primary,
    ...rest
  } = props;

  const rangeMin = Math.min(Number(min) || 0, Number(max) || 0);
  const rangeMax = Math.max(Number(min) || 0, Number(max) || 0);
  const increment = Math.abs(Number(step) || 1);
  const handlers = { onChange, onChangeEnd };
  let isDisabled = Boolean(disabled);

  const snap = (next) => {
    const n = Number(next);
    const bounded = Math.min(rangeMax, Math.max(rangeMin, Number.isFinite(n) ? n : rangeMin));
    const stepped = Math.round((bounded - rangeMin) / increment) * increment + rangeMin;
    // Six decimals kill the float drift a 0.1 step leaves behind.
    return Number(Math.min(rangeMax, Math.max(rangeMin, stepped)).toFixed(6));
  };

  const normalize = (pair) => {
    const list = Array.isArray(pair) ? pair : [pair, pair];
    const a = snap(list[0]);
    const b = snap(list[1]);
    return a <= b ? [a, b] : [b, a];
  };

  let values = normalize(value);

  const root = WidgetFactory({
    tag: "div",
    widgetName: "RangeSlider",
    position: "relative",
    height: 40,
    display: "flex",
    alignItems: "center",
    touchAction: "none",
    ...rest,
  });

  const track = WidgetFactory({
    tag: "div",
    position: "absolute",
    left: 0,
    right: 0,
    height: 4,
    borderRadius: 999,
    backgroundColor: trackColor,
  });

  const fill = WidgetFactory({
    tag: "div",
    position: "absolute",
    height: 4,
    borderRadius: 999,
    backgroundColor: activeColor,
    pointerEvents: "none",
  });

  const percent = (v) => (rangeMax > rangeMin ? ((v - rangeMin) / (rangeMax - rangeMin)) * 100 : 0);

  const thumbs = [0, 1].map((index) =>
    WidgetFactory({
      tag: "div",
      role: "slider",
      tabIndex: isDisabled ? -1 : 0,
      width: 20,
      height: 20,
      borderRadius: 999,
      backgroundColor: thumbColor,
      borderWidth: 2,
      borderStyle: "solid",
      borderColor: colors.background,
      position: "absolute",
      transform: "translateX(-50%)",
      cursor: isDisabled ? "not-allowed" : "pointer",
      "aria-label": index === 0 ? "Valor mínimo" : "Valor máximo",
      onKeyDown: (event) => {
        if (isDisabled) return;
        if (event.key === "Home") {
          event.preventDefault();
          move(index, index === 0 ? rangeMin : values[0]);
          return;
        }
        if (event.key === "End") {
          event.preventDefault();
          move(index, index === 0 ? values[1] : rangeMax);
          return;
        }
        const delta =
          event.key === "ArrowRight" || event.key === "ArrowUp"
            ? increment
            : event.key === "ArrowLeft" || event.key === "ArrowDown"
              ? -increment
              : 0;
        if (!delta) return;
        event.preventDefault();
        move(index, values[index] + delta);
      },
    }),
  );

  const paint = () => {
    const [low, high] = values;
    const lowPct = percent(low);
    const highPct = percent(high);
    fill.style.left = `${lowPct}%`;
    fill.style.width = `${Math.max(0, highPct - lowPct)}%`;
    thumbs[0].style.left = `${lowPct}%`;
    thumbs[1].style.left = `${highPct}%`;
    thumbs[0].setAttribute("aria-valuenow", String(low));
    thumbs[0].setAttribute("aria-valuemin", String(rangeMin));
    thumbs[0].setAttribute("aria-valuemax", String(high));
    thumbs[1].setAttribute("aria-valuenow", String(high));
    thumbs[1].setAttribute("aria-valuemin", String(low));
    thumbs[1].setAttribute("aria-valuemax", String(rangeMax));
  };

  const move = (index, next, notify = true) => {
    // The thumbs clamp against each other: a range has no inverted state.
    const snapped = snap(next);
    const pair =
      index === 0
        ? [Math.min(snapped, values[1]), values[1]]
        : [values[0], Math.max(snapped, values[0])];
    if (pair[0] === values[0] && pair[1] === values[1]) return;
    values = pair;
    paint();
    if (notify && typeof handlers.onChange === "function") handlers.onChange([...values]);
  };

  const valueAt = (clientX) => {
    const rect = track.getBoundingClientRect();
    const ratio = rect.width
      ? Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
      : 0;
    return snap(rangeMin + ratio * (rangeMax - rangeMin));
  };

  let active = null;

  const onPointerMove = (event) => {
    if (active === null) return;
    move(active, valueAt(event.clientX));
  };

  const onPointerUp = () => {
    if (active === null) return;
    active = null;
    root.removeEventListener("pointermove", onPointerMove);
    root.removeEventListener("pointerup", onPointerUp);
    if (typeof handlers.onChangeEnd === "function") handlers.onChangeEnd([...values]);
  };

  const onPointerDown = (event) => {
    if (isDisabled) return;
    const next = valueAt(event.clientX);
    // The nearest thumb follows the press, so a tap on the track works too.
    active =
      Math.abs(next - values[0]) <= Math.abs(next - values[1]) ? 0 : 1;
    move(active, next);
    try {
      root.setPointerCapture?.(event.pointerId);
    } catch {
      // A synthetic pointer cannot be captured; the listeners still work.
    }
    root.addEventListener("pointermove", onPointerMove);
    root.addEventListener("pointerup", onPointerUp);
  };
  root.addEventListener("pointerdown", onPointerDown);

  root.getValue = () => [...values];
  root.setValue = (next) => {
    values = normalize(next);
    paint();
  };

  composeUpdate(root, ["value", "disabled"], (next) => {
    if (next.value !== undefined) root.setValue(next.value);
    if (next.disabled !== undefined) {
      isDisabled = Boolean(next.disabled);
      thumbs.forEach((thumb) => {
        thumb.tabIndex = isDisabled ? -1 : 0;
        thumb.style.cursor = isDisabled ? "not-allowed" : "pointer";
      });
      root.style.opacity = isDisabled ? "0.5" : "1";
    }
  });

  root.appendChild(track);
  root.appendChild(fill);
  thumbs.forEach((thumb) => root.appendChild(thumb));
  paint();

  root.onUnmount(() => {
    root.removeEventListener("pointerdown", onPointerDown);
    root.removeEventListener("pointermove", onPointerMove);
    root.removeEventListener("pointerup", onPointerUp);
  });

  return root;
};

export default RangeSlider;
