/**
 * implicit.js - Implicit property animations.
 *
 * Flet-style `animate_opacity` / `animate_scale` (and the next properties in
 * this family) are not imperative calls: the widget already carries the
 * animation, and changing the property should interpolate from what is on
 * screen to the new value. The engine already has the rAF/transform machinery;
 * this module wires the declarative props to it on update.
 *
 * The helper runs from the widget factory **before** the new styles are
 * assigned. It starts the animation from the current computed/transform value,
 * then the normal apply writes the target; the next animation frame takes over
 * and interpolates, so the visible result is the interpolation, not a jump.
 *
 * @module animations/implicit
 */

import { animate } from "./animate.js";
import { motionDuration } from "./motion.js";
import { resolveEasing } from "./easings.js";

// Flet's `ft.AnimationCurve` names are a superset of the framework's vocabulary;
// map the common ones so the showcase's `ft.Animation(700, curve)` specs can be
// expressed with the framework's curve names.
const FLET_CURVES = {
  EASE_IN_OUT_CUBIC: "easeInOutCubic",
  EASE_IN_OUT: "easeInOut",
  ELASTIC_OUT: "easeOutElastic",
  BOUNCE_OUT: "easeOutBounce",
  EASE_OUT_BACK: "easeOutBack",
  EASE_OUT: "easeOut",
  EASE_IN: "easeIn",
  LINEAR: "linear",
};

/**
 * Normalizes an `animate*` spec: a number is milliseconds, an object carries
 * `duration`/`curve`, and `null`/undefined means "no animation".
 * @param {number|object|null|undefined} spec
 * @returns {{duration:number, curve:string}|null}
 */
const parseAnimation = (spec) => {
  if (spec == null) return null;
  if (typeof spec === "number") return { duration: spec, curve: "easeOut" };
  if (typeof spec === "object") {
    return {
      duration: Number(spec.duration ?? 300),
      curve: spec.curve ? (FLET_CURVES[spec.curve] ?? spec.curve) : "easeOut",
    };
  }
  return null;
};

const animateCssScale = (widget, from, to, duration, curve) => {
  const start = performance.now();
  const ease = resolveEasing(curve);
  const step = (now) => {
    const t = Math.min(1, (now - start) / Math.max(1, duration));
    const eased = ease(t);
    widget.style.scale = String(from + (to - from) * eased);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

const changed = (from, to) => {
  if (typeof from === "number" && typeof to === "number") {
    return Math.abs(from - to) > 1e-6;
  }
  return String(from) !== String(to);
};

/**
 * Starts the animations named by `animateOpacity`/`animateScale` when the
 * corresponding property actually changed. Call it before the widget applies
 * the new styles, so the animation reads the old value and the apply lands the
 * target; the next rAF takes over.
 *
 * @param {HTMLElement} widget
 * @param {Object} previous - The last applied props (the old values).
 * @param {Object} next - The merged props for this update.
 * @returns {void}
 */
export const applyImplicitAnimations = (widget, previous, next) => {
  if (!widget) return;
  const opacityAnimation = parseAnimation(next.animateOpacity ?? previous.animateOpacity);
  const scaleAnimation = parseAnimation(next.animateScale ?? previous.animateScale);
  if (!opacityAnimation && !scaleAnimation) return;

  const previousOpacity = previous.opacity === undefined ? 1 : Number(previous.opacity);
  const nextOpacity = next.opacity === undefined ? previousOpacity : Number(next.opacity);
  if (opacityAnimation && changed(previousOpacity, nextOpacity)) {
    animate(
      widget,
      "opacity",
      undefined,
      nextOpacity,
      motionDuration(opacityAnimation.duration),
      opacityAnimation.curve,
    );
  }

  const previousScale = previous.scale === undefined ? 1 : Number(previous.scale);
  const nextScale = next.scale === undefined ? previousScale : Number(next.scale);
  if (scaleAnimation && changed(previousScale, nextScale)) {
    // The framework's `scale` is the CSS `scale` property, not the transform
    // function, so it is interpolated directly; the engine's "scale" would
    // animate a transform string and leave the CSS property untouched.
    animateCssScale(widget, previousScale, nextScale, motionDuration(scaleAnimation.duration), scaleAnimation.curve);
  }
};
