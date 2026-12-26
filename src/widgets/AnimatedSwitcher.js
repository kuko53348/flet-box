/**
 * @file AnimatedSwitcher.js
 * @description One slot that crossfades to new content instead of replacing it
 * in place.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { animateAsync, stopAnimation } from "../animations/animate.js";

/**
 * A single-content container that fades the old content out before showing the
 * new one.
 *
 * `content` is the switcher's own slot (it is one of the widgets that own that
 * name), so `update({ content })` routes here instead of through the engine's
 * child handling and can animate. `switchTo()` is the same path as a method.
 * A second swap during the first wins: the older one stops at its next await.
 *
 * @param {Object} [props]
 * @param {HTMLElement} [props.content] - What is shown.
 * @param {number} [props.duration=200] - Total fade time in milliseconds (half out, half in).
 * @returns {HTMLElement} The root, with `switchTo(next)`.
 */
const TRANSITIONS = new Set(["fade", "scale", "rotation"]);

// Flet names the transition as an enum (`AnimatedSwitcherTransition.SCALE`),
// so accept the bare word, the enum-shaped string and the snake case alike.
const transitionMode = (value) => {
  const last = String(value ?? "fade").trim().toLowerCase().split(/[.\s_-]+/).pop();
  return TRANSITIONS.has(last) ? last : "fade";
};

const halfMs = (value) => Math.max(0, Number(value) / 2) || 0;

export const AnimatedSwitcher = (props = {}) => {
  const {
    content,
    duration = 200,
    reverseDuration,
    transition,
    switchInCurve = "easeOut",
    switchOutCurve = "easeIn",
    ...rest
  } = props;

  let current = content || null;
  let generation = 0;
  let mode = transitionMode(transition);
  let outMs = halfMs(duration);
  let inMs = halfMs(reverseDuration ?? duration);
  let outCurve = switchOutCurve;
  let inCurve = switchInCurve;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "AnimatedSwitcher",
    ...rest,
  });
  if (current) root.appendChild(current);

  const outSteps = () => {
    const steps = [animateAsync(root, "opacity", undefined, 0, outMs, outCurve)];
    if (mode === "scale") steps.push(animateAsync(root, "scale", undefined, 0.92, outMs, outCurve));
    if (mode === "rotation") steps.push(animateAsync(root, "rotate", undefined, 90, outMs, outCurve));
    return steps;
  };

  const inSteps = () => {
    const steps = [animateAsync(root, "opacity", undefined, 1, inMs, inCurve)];
    if (mode === "scale") steps.push(animateAsync(root, "scale", undefined, 1, inMs, inCurve));
    if (mode === "rotation") steps.push(animateAsync(root, "rotate", undefined, 0, inMs, inCurve));
    return steps;
  };

  const switchTo = async (next) => {
    if (!next || next === current) return;
    const token = ++generation;
    const previous = current;
    // `from` is read from the widget: a swap that interrupts another one
    // continues from where the opacity/transform actually is, instead of
    // jumping to the start value.
    await Promise.all(outSteps());
    if (token !== generation) return;
    if (previous && previous.parentNode === root) root.removeChild(previous);
    current = next;
    root.appendChild(next);
    await Promise.all(inSteps());
  };

  root.switchTo = switchTo;
  root.getContent = () => current;

  composeUpdate(
    root,
    ["content", "transition", "duration", "reverseDuration", "switchInCurve", "switchOutCurve"],
    (next) => {
      if (next.transition !== undefined) mode = transitionMode(next.transition);
      if (next.duration !== undefined) {
        outMs = halfMs(next.duration);
        if (next.reverseDuration === undefined) inMs = halfMs(next.duration);
      }
      if (next.reverseDuration !== undefined) inMs = halfMs(next.reverseDuration);
      if (next.switchOutCurve !== undefined) outCurve = next.switchOutCurve;
      if (next.switchInCurve !== undefined) inCurve = next.switchInCurve;
      if (next.content !== undefined) switchTo(next.content);
    },
  );

  root.onUnmount(() => stopAnimation(root));

  return root;
};

export default AnimatedSwitcher;
