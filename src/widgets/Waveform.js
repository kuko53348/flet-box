/**
 * @file Waveform.js
 * @description The peaks of an audio file as a bar strip, with the played part
 * tinted: a seek bar that shows the shape of the sound. The peaks are the
 * caller's (decoded from the file); the widget only draws them and maps a
 * click to a fraction.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";

/** Finite, clamped to 0..1: a peak outside the range would draw outside the box. */
const cleanPeaks = (peaks) =>
  (Array.isArray(peaks) ? peaks : [])
    .map(Number)
    .filter(Number.isFinite)
    .map((peak) => Math.max(0, Math.min(1, peak)));

/**
 * A waveform strip.
 *
 * @param {Object} [props]
 * @param {number[]} [props.peaks] - Peak values in 0..1, oldest first.
 * @param {number} [props.progress=0] - Share already played, 0..1.
 * @param {number} [props.height=48] - Strip height in framework units.
 * @param {number} [props.gap=2] - Space between bars.
 * @param {number} [props.radius=2] - Corner radius of one bar.
 * @param {import('../index.d.ts').Color} [props.color] - Unplayed bar color.
 * @param {import('../index.d.ts').Color} [props.playedColor] - Played bar color.
 * @param {(fraction: number) => void} [props.onSeek] - Called with the clicked fraction (0..1).
 * @param {string|null} [props.label=null] - Accessible name.
 * @returns {HTMLElement}
 */
export const Waveform = (props = {}) => {
  const {
    peaks = [],
    progress = 0,
    height = 48,
    gap = 2,
    radius = 2,
    color: colorProp = colors.textDisabled,
    playedColor: playedColorProp = colors.primary,
    onSeek,
    label = null,
    ...rest
  } = props;
  let color = colorProp;
  let playedColor = playedColorProp;

  let current = {
    peaks: cleanPeaks(peaks),
    progress: Math.max(0, Math.min(1, Number(progress) || 0)),
  };
  let bars = [];
  let painted = -1;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "Waveform",
    display: "flex",
    alignItems: "center",
    gap: toREM(gap),
    width: "100%",
    height: toREM(height),
    cursor: onSeek ? "pointer" : "default",
    // A seek strip must own its drags: without this the page scrolls away
    // under the finger and the browser cancels the press, so dragging the
    // waveform never sought anywhere.
    touchAction: onSeek ? "none" : undefined,
    ...rest,
  });
  root.setAttribute("aria-hidden", "true");

  // Rebuilding is only for a new series; progress repaints just the bars that
  // changed color, so a frequent caller does not touch every node each time.
  const build = () => {
    bars = current.peaks.map((peak) => {
      const bar = WidgetFactory({
        tag: "div",
        widgetName: "WaveformBar",
        flex: 1,
        minWidth: 0,
        height: `${Math.max(2, Math.round(peak * 100))}%`,
        borderRadius: toREM(radius),
        backgroundColor: color,
        touchAction: "none",
      });
      root.appendChild(bar);
      return bar;
    });
    painted = -1;
    paintProgress();
  };

  const paintProgress = () => {
    const played = Math.floor(current.progress * bars.length);
    if (played === painted) return;
    const from = Math.max(0, Math.min(painted, played));
    const to = Math.min(bars.length, Math.max(painted, played));
    for (let index = from; index < to; index += 1) {
      bars[index].update({ backgroundColor: index < played ? playedColor : color });
    }
    painted = played;
  };

  if (label) {
    root.setAttribute("role", onSeek ? "slider" : "img");
    root.setAttribute("aria-label", String(label));
    root.removeAttribute("aria-hidden");
    if (onSeek) {
      root.setAttribute("aria-valuemin", "0");
      root.setAttribute("aria-valuemax", "100");
      root.setAttribute("aria-valuenow", String(Math.round(current.progress * 100)));
      // A slider is a keyboard control. The role and the aria values alone
      // describe a widget nobody can operate without a mouse: no tab stop, no
      // keys.
      const step = 0.05;
      root.tabIndex = 0;
      root.addEventListener("keydown", (event) => {
        const next =
          event.key === "ArrowLeft" || event.key === "ArrowDown"
            ? Math.max(0, current.progress - step)
            : event.key === "ArrowRight" || event.key === "ArrowUp"
              ? Math.min(1, current.progress + step)
              : event.key === "Home"
                ? 0
                : event.key === "End"
                  ? 1
                  : null;
        if (next === null) return;
        event.preventDefault();
        current.progress = next;
        paintProgress();
        // The announced number must be the one being painted.
        root.setAttribute("aria-valuenow", String(Math.round(next * 100)));
        onSeek(next);
      });
    }
  }

  build();

  const fractionAt = (clientX) => {
    const rect = root.getBoundingClientRect();
    if (!rect.width) return null;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };
  // Tap seeks on press; dragging keeps seeking under the finger (pointer
  // capture keeps the stream even if a repaint rebuilds the bars around
  // it). `touchAction: "none"` above is what lets the move events arrive
  // instead of turning into a page scroll.
  let seeking = false;
  const onPointerDown = (event) => {
    if (!onSeek) return;
    const fraction = fractionAt(event.clientX);
    if (fraction === null) return;
    seeking = true;
    try { root.setPointerCapture?. (event.pointerId); } catch (_) {}
    onSeek(fraction);
  };
  const onPointerMove = (event) => {
    if (!seeking || !onSeek) return;
    const fraction = fractionAt(event.clientX);
    if (fraction !== null) onSeek(fraction);
  };
  const onPointerUp = () => {
    seeking = false;
  };
  // A cancelled touch pointer (scroll takeover mid-gesture) must not kill
  // the seek: touchmove keeps flowing after pointercancel and drives the
  // same fraction updates until touchend. Mouse/pen cancels end as before.
  const onPointerCancel = (event) => {
    if (event.pointerType === "touch") return;
    onPointerUp();
  };
  const onTouchMove = (event) => {
    if (!seeking || !onSeek) return;
    const touch = event.touches?.[0];
    if (!touch) return;
    const fraction = fractionAt(touch.clientX);
    if (fraction !== null) onSeek(fraction);
  };
  root.addEventListener("pointerdown", onPointerDown);
  root.addEventListener("pointermove", onPointerMove);
  root.addEventListener("pointerup", onPointerUp);
  root.addEventListener("pointercancel", onPointerCancel);
  root.addEventListener("touchmove", onTouchMove);
  root.addEventListener("touchend", onPointerUp);
  root.addEventListener("touchcancel", onPointerUp);
  root.onUnmount(() => {
    seeking = false;
    root.removeEventListener("pointerdown", onPointerDown);
    root.removeEventListener("pointermove", onPointerMove);
    root.removeEventListener("pointerup", onPointerUp);
    root.removeEventListener("pointercancel", onPointerCancel);
    root.removeEventListener("touchmove", onTouchMove);
    root.removeEventListener("touchend", onPointerUp);
    root.removeEventListener("touchcancel", onPointerUp);
  });

  composeUpdate(root, ["peaks", "progress", "color", "playedColor"], (next) => {
    if (next.color !== undefined) color = next.color;
    if (next.playedColor !== undefined) playedColor = next.playedColor;
    if (next.peaks !== undefined) {
      current.peaks = cleanPeaks(next.peaks);
      while (root.firstChild) root.firstChild.remove();
      build();
    }
    if (next.progress !== undefined) {
      current.progress = Math.max(0, Math.min(1, Number(next.progress) || 0));
      paintProgress();
      if (onSeek) root.setAttribute("aria-valuenow", String(Math.round(current.progress * 100)));
    }
  });

  return root;
};

export default Waveform;
