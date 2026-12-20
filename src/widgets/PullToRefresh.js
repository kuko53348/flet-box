/**
 * @file PullToRefresh.js
 * @description A scroll area that refreshes when the reader pulls it down from the top.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { Icon } from "./Icon.js";
import { Text } from "./Text.js";

/** Damping: the content follows half of the finger, like a rubber band. */
const DAMPING = 0.5;

/**
 * A pull-to-refresh container.
 *
 * Wrapping any scrollable content, it watches a downward touch drag while the
 * scroller is at the top: the content follows with damping, an indicator grows
 * with the pull, and letting go past `threshold` calls `onRefresh` (the
 * indicator stays until a returned promise settles, or half a second). A pull
 * anywhere else, or while already refreshing, is ignored.
 *
 * @param {Object} [props]
 * @param {HTMLElement} [props.child] - The scrollable content.
 * @param {() => (void|Promise<any>)} [props.onRefresh] - Called when the pull passes the threshold.
 * @param {number} [props.threshold=56] - Pull distance (after damping) that triggers it.
 * @param {number} [props.maxPull=96] - Furthest the content follows.
 * @param {boolean} [props.disabled=false]
 * @param {string} [props.height] - Height of the scroll area; content height by default.
 * @returns {HTMLElement} The root, with `refresh()` and `isRefreshing()`.
 */
export const PullToRefresh = (props = {}) => {
  const {
    child,
    onRefresh,
    threshold = 56,
    maxPull = 96,
    disabled = false,
    height,
    ...rest
  } = props;

  let refreshHandler = onRefresh;
  let pulling = false;
  let startY = 0;
  let distance = 0;
  let refreshing = false;
  let timer = 0;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "PullToRefresh",
    position: "relative",
    display: "flex",
    flexDirection: "column",
    width: "100%",
    overflow: "hidden",
    ...rest,
  });

  const indicator = WidgetFactory({
    tag: "div",
    "aria-live": "polite",
    height: 0,
    overflow: "hidden",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    color: colors.textSecondary,
  });
  root.appendChild(indicator);

  const icon = Icon({ icon: "refresh", size: 18, color: colors.textSecondary });
  const status = Text({ text: "Tira para actualizar", size: 12, color: colors.textSecondary });
  indicator.appendChild(icon);
  indicator.appendChild(status);

  const scroller = WidgetFactory({
    tag: "div",
    flex: 1,
    minHeight: 0,
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    height,
  });
  scroller.setAttribute("data-scroller", "1");
  // The browser's own overscroll would fight the pull: keep it inside.
  scroller.style.overscrollBehavior = "contain";
  if (child) scroller.appendChild(child);
  root.appendChild(scroller);

  const paint = () => {
    scroller.style.transform = distance ? `translateY(${toREM(distance)})` : "";
    indicator.style.height = distance ? toREM(distance) : "0";
    icon.style.transform = `rotate(${(distance / threshold) * 180}deg)`;
    status.textContent = refreshing
      ? "Actualizando…"
      : distance >= threshold
        ? "Suelta para actualizar"
        : "Tira para actualizar";
  };

  const reset = () => {
    distance = 0;
    pulling = false;
    scroller.style.transition = "transform .2s ease";
    indicator.style.transition = "height .2s ease";
    paint();
    // The transition is for this release only: the next drag must follow the finger.
    setTimeout(() => {
      scroller.style.transition = "";
      indicator.style.transition = "";
    }, 220);
  };

  const run = () => {
    if (refreshing || disabled) return;
    refreshing = true;
    distance = threshold;
    pulling = false;
    scroller.style.transition = "transform .2s ease";
    indicator.style.transition = "height .2s ease";
    paint();
    let result;
    if (typeof refreshHandler === "function") result = refreshHandler();
    const done = () => {
      refreshing = false;
      reset();
    };
    if (result && typeof result.then === "function") result.then(done, done);
    else timer = setTimeout(done, 500);
  };

  const onStart = (event) => {
    if (disabled || refreshing) return;
    if (scroller.scrollTop > 0) return;
    const touch = event.touches && event.touches[0];
    if (!touch) return;
    pulling = true;
    startY = touch.clientY;
  };

  const onMove = (event) => {
    if (!pulling) return;
    const touch = event.touches && event.touches[0];
    if (!touch) return;
    const delta = touch.clientY - startY;
    if (delta <= 0 || scroller.scrollTop > 0) {
      distance = 0;
      paint();
      return;
    }
    if (event.cancelable) event.preventDefault();
    distance = Math.min(maxPull, delta * DAMPING);
    scroller.style.transition = "none";
    indicator.style.transition = "none";
    paint();
  };

  const onEnd = () => {
    if (!pulling) return;
    pulling = false;
    if (distance >= threshold) run();
    else reset();
  };

  scroller.addEventListener("touchstart", onStart, { passive: true });
  scroller.addEventListener("touchmove", onMove, { passive: false });
  scroller.addEventListener("touchend", onEnd);
  scroller.addEventListener("touchcancel", onEnd);

  root.refresh = run;
  root.isRefreshing = () => refreshing;

  composeUpdate(root, ["onRefresh"], (next) => {
    if (next.onRefresh !== undefined) refreshHandler = next.onRefresh;
  });

  root.onUnmount(() => {
    if (timer) clearTimeout(timer);
    scroller.removeEventListener("touchstart", onStart);
    scroller.removeEventListener("touchmove", onMove);
    scroller.removeEventListener("touchend", onEnd);
    scroller.removeEventListener("touchcancel", onEnd);
  });

  return root;
};

export default PullToRefresh;
