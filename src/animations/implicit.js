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
  EASE_OUT_CUBIC: "easeOutCubic",
  EASE_IN_CUBIC: "easeInCubic",
  EASE_IN_QUAD: "easeInQuad",
  DECELERATE: "cubicBezier(0, 0, 0.2, 1)",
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

const animateCssRotate = (widget, fromRad, toRad, duration, curve) => {
  const start = performance.now();
  const ease = resolveEasing(curve);
  const step = (now) => {
    const t = Math.min(1, (now - start) / Math.max(1, duration));
    const eased = ease(t);
    widget.style.rotate = `${fromRad + (toRad - fromRad) * eased}rad`;
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

// Length resolution for position/size targets. A computed style is always px;
// a prop is in framework units (numbers become rem, px is a framework pixel),
// so both sides meet in px before the shared animation engine interpolates.
const rootPx = () => {
  if (typeof document === "undefined" || !document.documentElement) return 16;
  const size = parseFloat(getComputedStyle(document.documentElement).fontSize);
  return Number.isFinite(size) && size > 0 ? size : 16;
};

const lengthToPx = (value, root) => {
  if (value == null) return null;
  if (typeof value === "number") return (value / 16) * root;
  const text = String(value).trim();
  const num = parseFloat(text);
  if (!Number.isFinite(num)) return null;
  if (text.endsWith("rem")) return num * root;
  if (text.endsWith("px")) return num;
  if (text.endsWith("%")) return null;
  if (/^-?\d+(?:\.\d+)?$/.test(text)) return (num / 16) * root;
  return null;
};

const computedPx = (widget, property) => {
  const value = parseFloat(getComputedStyle(widget)[property]);
  return Number.isFinite(value) ? value : null;
};

// One property through the shared animation engine: it cancels a loop already
// driving that property, honours reduced motion and eases with the framework's
// curves. Returns true when the animation started.
const animateLength = (widget, property, previousValue, nextValue, duration, curve) => {
  const root = rootPx();
  const from = computedPx(widget, property) ?? lengthToPx(previousValue, root);
  const to = lengthToPx(nextValue, root);
  if (from == null || to == null || !changed(from, to)) return false;
  animate(widget, property, `${from}px`, `${to}px`, duration, curve);
  return true;
};

const animateCssOffset = (widget, from, to, duration, curve) => {
  const start = performance.now();
  const ease = resolveEasing(curve);
  const step = (now) => {
    const t = Math.min(1, (now - start) / Math.max(1, duration));
    const eased = ease(t);
    const x = from[0] + (to[0] - from[0]) * eased;
    const y = from[1] + (to[1] - from[1]) * eased;
    // Flet offsets are in control-size units; CSS translate percentages are
    // the same fraction of the element's own box.
    widget.style.translate = `${x * 100}% ${y * 100}%`;
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

// A null on the update disables the animation (Flet sets animateX = None);
// a missing key keeps the previous spec.
const specFor = (next, previous, key) => {
  if (key in next) return parseAnimation(next[key]);
  if (key in previous) return parseAnimation(previous[key]);
  return null;
};

const parseAngle = (value) => {
  if (value == null) return 0;
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const text = value.trim();
    if (text.endsWith("deg")) return (parseFloat(text) * Math.PI) / 180;
    if (text.endsWith("rad")) return parseFloat(text);
    if (text.endsWith("turn")) return parseFloat(text) * Math.PI * 2;
    return parseFloat(text) || 0;
  }
  if (typeof value === "object") return parseAngle(value.angle ?? value.degree ?? 0);
  return 0;
};

const parseOffset = (value) => {
  if (value == null) return [0, 0];
  if (typeof value === "number") return [value, 0];
  if (Array.isArray(value)) return [Number(value[0] ?? 0), Number(value[1] ?? 0)];
  if (typeof value === "object") return [Number(value.x ?? 0), Number(value.y ?? 0)];
  return [0, 0];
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
  const opacityAnimation = specFor(next, previous, "animateOpacity");
  const scaleAnimation = specFor(next, previous, "animateScale");
  const rotateAnimation = specFor(next, previous, "animateRotation");
  const offsetAnimation = specFor(next, previous, "animateOffset");
  const positionAnimation = specFor(next, previous, "animatePosition");
  const sizeAnimation = specFor(next, previous, "animateSize");
  if (!opacityAnimation && !scaleAnimation && !rotateAnimation && !offsetAnimation && !positionAnimation && !sizeAnimation) return;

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

  const previousRotate = parseAngle(previous.rotate);
  const nextRotate = parseAngle(next.rotate);
  if (rotateAnimation && changed(previousRotate, nextRotate)) {
    animateCssRotate(
      widget,
      previousRotate,
      nextRotate,
      motionDuration(rotateAnimation.duration),
      rotateAnimation.curve,
    );
  }

  const previousOffset = parseOffset(previous.offset);
  const nextOffset = parseOffset(next.offset);
  if (offsetAnimation && changed(previousOffset.join("|"), nextOffset.join("|"))) {
    animateCssOffset(
      widget,
      previousOffset,
      nextOffset,
      motionDuration(offsetAnimation.duration),
      offsetAnimation.curve,
    );
  }

  if (positionAnimation) {
    animateLength(widget, "left", previous.left, next.left ?? previous.left, positionAnimation.duration, positionAnimation.curve);
    animateLength(widget, "top", previous.top, next.top ?? previous.top, positionAnimation.duration, positionAnimation.curve);
  }

  if (sizeAnimation) {
    animateLength(widget, "width", previous.width, next.width ?? previous.width, sizeAnimation.duration, sizeAnimation.curve);
    animateLength(widget, "height", previous.height, next.height ?? previous.height, sizeAnimation.duration, sizeAnimation.curve);
  }
};
