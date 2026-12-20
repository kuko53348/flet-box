/**
 * @file Marquee.js
 * @description A looping ticker: the content scrolled sideways, forever, with
 * a duplicated track so the loop has no seam.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { injectKeyframes } from "../utils/styleInjector.js";
import { markMotionLoop } from "../animations/motion.js";

/** One keyframe per direction, injected once and shared by every instance. */
const KEYFRAMES = {
  left: {
    name: "fletbox-marquee-left",
    rule: "from { transform: translateX(0); } to { transform: translateX(-50%); }",
  },
  right: {
    name: "fletbox-marquee-right",
    rule: "from { transform: translateX(-50%); } to { transform: translateX(0); }",
  },
};

/**
 * A horizontal ticker.
 *
 * The track holds two copies of the content, each followed by the gap, so a
 * translation of half the track lands exactly on the second copy and the loop
 * has no seam. The duration comes from the measured width and `speed`; the
 * engine's reduced-motion rule is what stops it for a reader who asked.
 *
 * @param {Object} [props]
 * @param {HTMLElement} [props.child] - What scrolls. It is duplicated, so keep it presentational.
 * @param {number} [props.speed=60] - Pixels per second.
 * @param {"left"|"right"} [props.direction="left"] - Travel of the content.
 * @param {number} [props.gap=24] - Space between the two copies, in framework units.
 * @param {boolean} [props.pauseOnHover=true] - Hovering the ticker stops it.
 * @returns {HTMLElement} The root (a clipped row).
 */
export const Marquee = (props = {}) => {
  const {
    child,
    speed = 60,
    direction = "left",
    gap = 24,
    pauseOnHover = true,
    ...rest
  } = props;

  const key = direction === "right" ? "right" : "left";
  injectKeyframes(KEYFRAMES[key].name, KEYFRAMES[key].rule);

  let track = null;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "Marquee",
    overflow: "hidden",
    width: "100%",
    display: "flex",
    onHover: () => {
      if (pauseOnHover && track) track.style.animationPlayState = "paused";
    },
    onHoverEnd: () => {
      if (pauseOnHover && track) track.style.animationPlayState = "running";
    },
    ...rest,
  });

  if (!child) return root;

  // Each copy carries the gap after it: two copies are then exactly twice
  // (content + gap), which is what makes the -50% keyframe seamless.
  const copy = (content) =>
    WidgetFactory({
      tag: "div",
      display: "flex",
      flexShrink: 0,
      paddingRight: gap,
      child: content,
    });

  const first = copy(child);
  const second = copy(child.cloneNode(true));
  track = WidgetFactory({
    tag: "div",
    display: "flex",
    width: "max-content",
    willChange: "transform",
    children: [first, second],
  });
  root.appendChild(track);

  const start = () => {
    const distance = first.offsetWidth;
    if (!distance) return; // hidden: nothing to measure, nothing to scroll
    const seconds = distance / Math.max(1, Number(speed) || 60);
    track.update({ animation: `${KEYFRAMES[key].name} ${seconds}s linear infinite` });
    markMotionLoop(track);
  };
  root.onMount(start);
  if (root.isConnected) start();

  return root;
};

export default Marquee;
