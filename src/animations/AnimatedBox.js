/**
 * ANIMATED BOX - Widget with CSS animations
 * @module animations/AnimatedBox
 *
 * COMPLETE LIST OF ANIMATABLE PROPERTIES:
 * - backgroundColor, color, borderRadius, opacity
 * - transform: scale, rotate, rotateX, rotateY, translateX, translateY
 * - width, height
 * - marginTop/Right/Bottom/Left
 * - paddingTop/Right/Bottom/Left
 * - borderWidth, borderColor
 * - boxShadow (offsetX, offsetY, blur, spread, color; lists and inset included)
 * - background (gradients: linear, radial, conic)
 * - filter (blur, brightness, saturate, contrast, grayscale, sepia, hue-rotate, invert, opacity)
 * - textShadow (same shadow syntax as boxShadow)
 * - clipPath (circle reveals: from `circle(0px at Xpx Ypx)` to a covering radius)
 *
 * Each entry is `{ effect, from, to }` plus the optional `duration`, `delay`,
 * `loop` and `reverse`, and each one is honoured: a step's own duration is how
 * long *that* step takes, not the duration of whichever step came first.
 *
 * ⭐ Numbers in length properties (width, height, translate, etc.)
 *   are automatically converted to rem (consistent with widget-factory behavior)
 */

import { toREM } from "../utils/units.js";
import { injectKeyframes, animationName } from "../utils/styleInjector.js";
import { mixColor, parseColor } from "./color.js";
import { prefersReducedMotion, markMotionLoop } from "./motion.js";
import { EASINGS, cubicBezier } from "./easings.js";

/**
 * The CSS timing keywords as curves, so a per-step easing and the widget's own
 * `timing` share one vocabulary when a step asks for its own curve.
 * @type {Object<string, (t: number) => number>}
 */
const CSS_EASING_CURVES = {
  linear: (t) => t,
  ease: cubicBezier(0.25, 0.1, 0.25, 1),
  "ease-in": cubicBezier(0.42, 0, 1, 1),
  "ease-out": cubicBezier(0, 0, 0.58, 1),
  "ease-in-out": cubicBezier(0.42, 0, 0.58, 1),
};

/**
 * Resolves a timing name into a curve: CSS keywords, `cubic-bezier()`, or the
 * framework's own easing names. Anything else (a `steps()` timing) has no
 * per-frame equivalent and runs linear.
 *
 * @param {string|((t: number) => number)} value
 * @returns {(t: number) => number}
 */
const resolveTiming = (value) => {
  if (typeof value === "function") return value;
  const text = String(value ?? "linear").trim();
  if (CSS_EASING_CURVES[text]) return CSS_EASING_CURVES[text];
  const bezier = text.match(
    /^cubic-bezier\(\s*([\d.-]+)\s*,\s*([\d.-]+)\s*,\s*([\d.-]+)\s*,\s*([\d.-]+)\s*\)$/,
  );
  if (bezier) return cubicBezier(...bezier.slice(1).map(Number));
  return EASINGS[text] || ((t) => t);
};

/**
 * Effect names whose values represent CSS lengths and must be expressed in rem.
 * @type {Set<string>}
 */
const lengthEffects = new Set([
  "width",
  "height",
  "translateX",
  "translateY",
  "translateZ",
  "marginTop",
  "marginRight",
  "marginBottom",
  "marginLeft",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "borderWidth",
  "borderRadius",
]);

/**
 * Effect names that are dimensionless scalars (no CSS unit appended).
 * @type {Set<string>}
 */
const noUnitEffects = new Set([
  "scale",
  "scaleX",
  "scaleY",
  "rotate",
  "rotateX",
  "rotateY",
  "rotateZ",
  "skewX",
  "skewY",
  "opacity",
]);

/**
 * The effects that land inside the single `transform` declaration.
 *
 * Two CSS animations that both write `transform` do not compose: the one listed
 * last wins and the other's movement disappears. So these are always generated
 * into one rule, and the rule is the reason a group exists at all.
 * @type {Set<string>}
 */
const transformEffects = new Set([
  "scale",
  "scaleX",
  "scaleY",
  "rotate",
  "rotateX",
  "rotateY",
  "rotateZ",
  "skewX",
  "skewY",
  "translateX",
  "translateY",
  "translateZ",
]);

/**
 * Maps shorthand effect keys (used in the animations API) to their canonical
 * CSS property names used during keyframe generation. The right-hand names are
 * what the property is written as; the left-hand ones are the spellings the
 * examples and the snippet library use.
 * @type {Object.<string, string>}
 */
const effectMap = {
  // Color / visual
  bgColor: "backgroundColor",
  textColor: "color",
  rounded: "borderRadius",
  // Transform
  scale: "scale",
  scaleX: "scaleX",
  scaleY: "scaleY",
  rotate: "rotate",
  rotateY: "rotateY",
  rotateX: "rotateX",
  rotateZ: "rotateZ",
  skewX: "skewX",
  skewY: "skewY",
  translateX: "translateX",
  translateY: "translateY",
  translateZ: "translateZ",
  opacity: "opacity",
  // Dimensions and spacing
  width: "width",
  height: "height",
  marginTop: "marginTop",
  marginRight: "marginRight",
  marginBottom: "marginBottom",
  marginLeft: "marginLeft",
  paddingTop: "paddingTop",
  paddingRight: "paddingRight",
  paddingBottom: "paddingBottom",
  paddingLeft: "paddingLeft",
  borderWidth: "borderWidth",
  borderColor: "borderColor",
  // Shadow
  boxShadow: "boxShadow",
  elevation: "boxShadow",
  // Clip reveal (circular page transitions)
  clipPath: "clipPath",
  filter: "filter",
  textShadow: "textShadow",
  // Gradient
  gradient: "background",
  textGradient: "background",
  backgroundGradient: "background",
};

/**
 * Interpolates between two numeric values that may carry CSS unit suffixes.
 * A length that needs rem is converted by its own branch in
 * {@link generateRule}, through the framework's shared `toREM`.
 *
 * @param {number|string} from - Starting value (number or string with optional unit).
 * @param {number|string} to   - Ending value (number or string with optional unit).
 * @param {number}        t    - Interpolation factor in [0, 1].
 * @returns {string} Interpolated value with the starting value's unit re-attached.
 */
const interpolateNumber = (from, to, t) => {
  const fromNum = parseFloat(from);
  const toNum = parseFloat(to);
  const fromUnit = from.toString().replace(fromNum.toString(), "");
  const toUnit = to.toString().replace(toNum.toString(), "");
  const value = fromNum + (toNum - fromNum) * t;
  const unit = fromUnit || toUnit || "px";
  return `${value}${unit}`;
};

/**
 * Interpolates between two `circle()` clip-paths (circular reveals): the
 * radius blends numerically and the center is taken from `from`, which
 * both ends share in a reveal. A percentage radius keeps its `%` unit.
 *
 * @param {string} from - Starting clip-path, e.g. `circle(0px at 120px 80px)`.
 * @param {string} to - Ending clip-path with the same center.
 * @param {number} t - Interpolation factor in [0, 1].
 * @returns {string} Interpolated clip-path.
 */
const interpolateClipPath = (from, to, t) => {
  const radiusOf = (v) => {
    const m = String(v).match(/circle\(\s*([\d.]+)(px|%|rem|em)?/);
    return m ? { value: parseFloat(m[1]), unit: m[2] || "px" } : { value: 0, unit: "px" };
  };
  const centerOf = (v) => String(v).match(/at\s+(.+)\)\s*$/s)?.[1]?.trim() || "50% 50%";
  const a = radiusOf(from);
  const b = radiusOf(to);
  const radius = a.value + (b.value - a.value) * t;
  return `circle(${radius}${b.unit} at ${centerOf(from)})`;
};

/**
 * Splits on commas that sit outside any parentheses, so functional values
 * like `rgba(0, 0, 0, 0.12)` stay in one piece — a plain split would shred
 * them into bogus gradient stops and shadow offsets.
 *
 * @param {string} value
 * @returns {string[]}
 */
const splitTopLevelCommas = (value) => {
  const parts = [];
  let depth = 0;
  let current = "";
  for (const ch of String(value)) {
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
};

/**
 * Interpolates a length effect. Bare numbers and px are framework units and
 * land in rem (as before); an explicit `%`, `rem` or `em` keeps its unit
 * instead of being silently converted — `50%` becoming `3.125rem` was a
 * width animation quietly animating to the wrong place.
 *
 * @param {number|string} from
 * @param {number|string} to
 * @param {number} t - Interpolation factor in [0, 1].
 * @returns {string}
 */
const interpolateLength = (from, to, t) => {
  const unitOf = (v) => String(v).match(/[-+]?[\d.]+([a-z%]*)$/i)?.[1] || "";
  const fromUnit = unitOf(from);
  const toUnit = unitOf(to);
  const explicit = ["%", "rem", "em"].includes(fromUnit) || ["%", "rem", "em"].includes(toUnit);
  if (explicit) return interpolateNumber(from, to, t);
  const fromNum = parseFloat(from);
  const toNum = parseFloat(to);
  return toREM(fromNum + (toNum - fromNum) * t);
};

/**
 * Interpolates a CSS `filter` list function by function (`blur(8px)`,
 * `brightness(1.2)`, `hue-rotate(90deg)`...). Each function blends its own
 * numeric argument when both ends name the same function in the same order;
 * a shape mismatch holds the starting filter rather than guessing.
 *
 * @param {string} from
 * @param {string} to
 * @param {number} t - Interpolation factor in [0, 1].
 * @returns {string}
 */
const interpolateFilter = (from, to, t) => {
  const parse = (v) =>
    [...String(v).matchAll(/([a-z-]+)\(([^)]*)\)/gi)].map((m) => ({
      fn: m[1].toLowerCase(),
      value: m[2].trim(),
    }));
  const a = parse(from);
  const b = parse(to);
  if (!a.length || a.length !== b.length) return from;
  return a
    .map((part, i) =>
      part.fn === b[i].fn
        ? `${part.fn}(${interpolateNumber(part.value, b[i].value, t)})`
        : `${part.fn}(${part.value})`,
    )
    .join(" ");
};

/**
 * Interpolates between two CSS box-shadow values, blending lengths and color.
 *
 * @param {string|null} shadow1 - Starting box-shadow string.
 * @param {string|null} shadow2 - Ending box-shadow string.
 * @param {number}      t       - Interpolation factor in [0, 1].
 * @returns {string|null} Interpolated box-shadow string, or the non-null input if one is missing.
 */
const interpolateBoxShadow = (shadow1, shadow2, t) => {
  if (!shadow1 || !shadow2) return shadow1 || shadow2;

  // Tokenize respecting parentheses: `rgba(0, 0, 0, 0.12)` arrives with
  // spaces and commas inside it, and a naive whitespace split shreds it.
  const parseShadow = (shadow) => {
    const tokens =
      String(shadow).trim().match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}\b|\S+/gi) || [];
    const lengths = [];
    let color = null;
    let inset = false;
    for (const token of tokens) {
      if (token === "inset") inset = true;
      else if (parseColor(token)) color = token;
      else if (/^-?[\d.]+(?:px|%|em|rem)?$/.test(token)) lengths.push(token);
      else if (!color) color = token;
    }
    return {
      inset,
      offsetX: lengths[0] || "0px",
      offsetY: lengths[1] || "0px",
      blur: lengths[2] || "0px",
      spread: lengths[3] || "0px",
      color: color || "rgba(0, 0, 0, 0)",
    };
  };

  // Shadow lists blend element by element; a missing side repeats its last.
  const parseList = (value) => {
    const parts = splitTopLevelCommas(value).map(parseShadow);
    return parts.length ? parts : [parseShadow(value)];
  };
  const list1 = parseList(shadow1);
  const list2 = parseList(shadow2);
  const count = Math.max(list1.length, list2.length);
  const out = [];
  for (let i = 0; i < count; i++) {
    const s1 = list1[i] || list1[list1.length - 1];
    const s2 = list2[i] || list2[list2.length - 1];
    out.push(
      `${s1.inset ? "inset " : ""}${interpolateNumber(s1.offsetX, s2.offsetX, t)} ${interpolateNumber(s1.offsetY, s2.offsetY, t)} ${interpolateNumber(s1.blur, s2.blur, t)} ${interpolateNumber(s1.spread, s2.spread, t)} ${mixColor(s1.color, s2.color, t)}`,
    );
  }
  return out.join(", ");
};

/**
 * Interpolates between two CSS gradient values (linear, radial, or conic).
 * Blends stop colors and, for linear gradients, the angle.
 *
 * @param {string|null} gradient1 - Starting gradient CSS string.
 * @param {string|null} gradient2 - Ending gradient CSS string.
 * @param {number}      t         - Interpolation factor in [0, 1].
 * @returns {string|null} Interpolated gradient string, or the non-null input if one is missing.
 */
const interpolateGradient = (gradient1, gradient2, t) => {
  if (!gradient1 || !gradient2) return gradient1 || gradient2;

  const linearMatch = (grad) => grad.match(/linear-gradient\((.*)\)\s*$/i);
  const radialMatch = (grad) => grad.match(/radial-gradient\((.*)\)\s*$/i);
  const conicMatch = (grad) => grad.match(/conic-gradient\((.*)\)\s*$/i);

  let type = "linear";
  let params1 = "",
    params2 = "";

  if (linearMatch(gradient1)) {
    type = "linear";
    params1 = linearMatch(gradient1)[1];
    params2 = linearMatch(gradient2)[1];
  } else if (radialMatch(gradient1)) {
    type = "radial";
    params1 = radialMatch(gradient1)[1];
    params2 = radialMatch(gradient2)[1];
  } else if (conicMatch(gradient1)) {
    type = "conic";
    params1 = conicMatch(gradient1)[1];
    params2 = conicMatch(gradient2)[1];
  } else {
    return gradient1;
  }

  const parseStops = (paramStr) => {
    let angleOrPosition = "";
    let stopsPart = paramStr;

    const headMatch =
      paramStr.match(/^(-?[\d.]+deg)\s*,/) ||
      paramStr.match(/^(to\s+(left|right|top|bottom)(?:\s+(left|right|top|bottom))?)\s*,/) ||
      paramStr.match(/^((?:circle|ellipse)(?:\s+[^,]*)?)\s*,/) ||
      paramStr.match(/^(at\s+[^,]+)\s*,/i) ||
      paramStr.match(/^(from\s+[-\d.]+deg)\s*,/i);
    if (headMatch) {
      angleOrPosition = headMatch[1];
      stopsPart = paramStr.substring(headMatch[0].length);
    }

    // Stops split only on top-level commas: an `rgba(0, 0, 0, 0.12)` stop
    // carries commas of its own and must stay one token.
    const stops = splitTopLevelCommas(stopsPart).map((token) => {
      const m = token.match(/^(.*\S)\s+([\d.]+(?:%|px))$/);
      return m ? { color: m[1].trim(), position: m[2] } : { color: token.trim(), position: null };
    });
    return { angleOrPosition, stops };
  };

  const p1 = parseStops(params1);
  const p2 = parseStops(params2);

  let newAngleOrPosition = p1.angleOrPosition;
  if (p1.angleOrPosition && p2.angleOrPosition) {
    if (p1.angleOrPosition.includes("deg")) {
      const deg1 = parseFloat(p1.angleOrPosition);
      const deg2 = parseFloat(p2.angleOrPosition);
      const newDeg = deg1 + (deg2 - deg1) * t;
      newAngleOrPosition = `${newDeg}deg`;
    } else {
      newAngleOrPosition = p1.angleOrPosition;
    }
  }

  const maxStops = Math.max(p1.stops.length, p2.stops.length);
  const stops = [];
  for (let i = 0; i < maxStops; i++) {
    const stop1 = p1.stops[i] || p1.stops[p1.stops.length - 1];
    const stop2 = p2.stops[i] || p2.stops[p2.stops.length - 1];
    const color = mixColor(stop1.color, stop2.color, t);
    let position = "";
    if (stop1.position && stop2.position) {
      const unit = stop1.position.includes("%") ? "%" : stop1.position.includes("px") ? "px" : "";
      const pos1 = parseFloat(stop1.position);
      const pos2 = parseFloat(stop2.position);
      const newPos = pos1 + (pos2 - pos1) * t;
      position = ` ${newPos}${unit}`;
    } else if (stop1.position) {
      position = ` ${stop1.position}`;
    } else if (stop2.position) {
      position = ` ${stop2.position}`;
    }
    stops.push(`${color}${position}`);
  }

  const stopsString = stops.join(", ");
  if (type === "linear") {
    return `linear-gradient(${newAngleOrPosition ? newAngleOrPosition + ", " : ""}${stopsString})`;
  } else if (type === "radial") {
    return `radial-gradient(${newAngleOrPosition ? newAngleOrPosition + ", " : ""}${stopsString})`;
  } else if (type === "conic") {
    return `conic-gradient(${newAngleOrPosition ? newAngleOrPosition + ", " : ""}${stopsString})`;
  }
  return gradient1;
};

/** The duration a step that does not name one gets. */
const DEFAULT_DURATION = 500;

/**
 * Reads a step's time as milliseconds.
 *
 * A bare number is milliseconds and a unit string is parsed, because that is what
 * the docs promise (`delay` is "in milliseconds") and what `AnimatedText` writes
 * (`"0.1s"`). Handing the `animation` shorthand an unqualified number — `delay:
 * 200` — makes the whole declaration invalid, and the element does not animate at
 * all, which reads as the widget being broken rather than as a missing unit.
 *
 * @param {number|string|undefined|null} value
 * @param {number} fallback - Milliseconds to use when the value is absent or nonsense.
 * @returns {number} A finite, non-negative number of milliseconds.
 */
const cssMs = (value, fallback) => {
  const num = (text) => {
    const parsed = parseFloat(text);
    if (!Number.isFinite(parsed) || parsed < 0) return null;
    // "0.5s" is seconds, "500ms" and a bare "500" are milliseconds. The unit is
    // read from the END of the string: a `\bs\b` test never matches "0.1s", because
    // the digit and the `s` are both word characters, and the delay would be
    // one thousandth of what the caller wrote.
    if (/(?:^|[^a-z])ms\s*$/i.test(text)) return parsed;
    if (/(?:^|[^a-z])s\s*$/i.test(text)) return parsed * 1000;
    return parsed;
  };
  if (typeof value === "number")
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  if (typeof value !== "string" || value.trim() === "") return fallback;
  return num(value.trim()) ?? fallback;
};

/**
 * Formats one transform function's value the way the keyframes do.
 *
 * @param {string} effect - A canonical transform name.
 * @param {number|string} value - A bare number is a framework unit, not a pixel.
 * @returns {string} The value with the unit that function needs.
 */
const transformValue = (effect, value) => {
  if (typeof value === "string") return value;
  if (effect.startsWith("rotate") || effect.startsWith("skew")) return `${value}deg`;
  if (effect.startsWith("translate")) return toREM(value);
  return String(value);
};

/**
 * The order the parts are written in, so the start state and the keyframes agree
 * with each other and with `animate()` — CSS applies transforms left to right, and
 * translating first is what keeps a rotation about the element's own centre.
 * @type {string[]}
 */
const TRANSFORM_ORDER = [
  "translateX",
  "translateY",
  "translateZ",
  "rotate",
  "rotateX",
  "rotateY",
  "rotateZ",
  "skewX",
  "skewY",
  "scale",
  "scaleX",
  "scaleY",
];

/**
 * Writes each step's `from` on the element before its rule starts playing.
 *
 * @param {HTMLElement} child - The element about to be animated.
 * @param {Array<object>} steps - The resolved descriptors.
 * @returns {void}
 */
const writeStartValues = (child, steps) => {
  const transforms = new Map();
  // The element's state before the first step of each effect is what the
  // animation starts from. Later steps begin where an earlier one ended, which
  // the keyframes already express; letting them overwrite this map made
  // `shakeX` start at its last offset instead of at zero.
  const seen = new Set();
  // What each touched property had before, so a `fillMode: "none"` animation
  // can hand the element back exactly as it found it (the inline `from` values
  // would otherwise resurface once the animation stops filling).
  const previous = new Map();
  const remember = (prop) => {
    if (!previous.has(prop)) previous.set(prop, child.style.getPropertyValue(prop));
  };

  steps.forEach((anim) => {
    const effect = effectMap[anim.effect] || anim.effect;
    if (seen.has(effect)) return;
    seen.add(effect);
    const { from } = anim;
    if (transformEffects.has(effect)) {
      transforms.set(effect, from);
      return;
    }
    remember(effect);
    if (effect === "backgroundColor") {
      child.style.backgroundColor = from;
    } else if (effect === "color") {
      child.style.color = from;
    } else if (effect === "borderColor") {
      child.style.borderColor = from;
    } else if (effect === "boxShadow") {
      child.style.boxShadow = from;
    } else if (effect === "background") {
      child.style.background = from;
    } else if (effect === "opacity") {
      child.style.opacity = from;
    } else if (typeof from === "number" && lengthEffects.has(effect)) {
      // A length written as a plain number is a framework unit
      child.style[effect] = toREM(from);
    } else {
      child.style[effect] = from;
    }
  });
  if (transforms.size) {
    remember("transform");
    child.style.transform = TRANSFORM_ORDER.filter((name) => transforms.has(name))
      .map((name) => `${name}(${transformValue(name, transforms.get(name))})`)
      .join(" ");
  }

  return () => {
    for (const [prop, value] of previous) {
      if (value) child.style.setProperty(prop, value);
      else child.style.removeProperty(prop);
    }
  };
};

/**
 * True when a timing group writes the `transform` declaration.
 *
 * @param {{members: Array<object>}} group
 * @returns {boolean}
 */
const groupHasTransform = (group) =>
  group.members.some((anim) =>
    transformEffects.has(effectMap[anim.effect] || anim.effect),
  );

/**
 * Generates a CSS `@keyframes` body for one timing group.
 *
 * Every step of a group is written into the same rule — that is what lets a
 * `translateY` and a `scale` share one `transform` declaration instead of
 * overwriting each other — but each step runs on its own clock: it waits its
 * `offset`, takes its own `duration`, and holds `to` for the rest of the rule.
 * A group spans the longest of its steps, so a 400 ms fade inside a 600 ms
 * entrance is finished and holding when the last frame is written.
 *
 * @param {Array<{effect: string, from: *, to: *, reverse?: boolean, offset?: number, duration?: number}>} entries
 *   The steps of the group, already resolved to millisecond `offset`/`duration`.
 * @param {number} span - The group's total length in ms; the rule's duration.
 * @returns {string} CSS keyframe body string (100 steps, 0%–100%).
 */
const generateRule = (entries, span, timing = "ease") => {
  const steps = 100;
  let frames = [];

  // A step may carry its own curve. When one does, the whole rule is baked
  // frame by frame (and the CSS timing becomes linear) so two curves cannot
  // apply twice; steps without one take the widget's timing.
  const bakeEasing = entries.some((anim) => anim.easing !== undefined);

  for (let i = 0; i <= steps; i++) {
    // Where the group's clock is, in ms, at this frame.
    const clock = (i / steps) * span;
    let transformParts = [];
    let styleParts = [];

    entries.forEach((anim) => {
      const effect = effectMap[anim.effect] || anim.effect;
      // Straight `from → to` is the default: a one-shot entry animation must hold
      // `to`. Cycling back is opt-in, or every documented `opacity 0 → 1` faded
      // to invisible again at 100%.
      const { from, to, reverse = false, offset = 0, duration = span } = anim;

      // The step's own progress through its own duration.
      const rawT =
        duration <= 0
          ? 1
          : Math.min(1, Math.max(0, (clock - offset) / duration));
      const curve = bakeEasing ? resolveTiming(anim.easing ?? timing) : null;
      const t = curve ? curve(rawT) : rawT;

      let value;
      let color;

      if (reverse) {
        // Sine-wave cycling: value oscillates between `from` and `to`
        const angle = t * Math.PI * 2;
        const mid = (from + to) / 2;
        const amp = (to - from) / 2;
        value = mid + amp * Math.sin(angle - Math.PI / 2);
        const cycleColor = (Math.sin(angle - Math.PI / 2) + 1) / 2;

        if (
          effect === "backgroundColor" ||
          effect === "color" ||
          effect === "borderColor"
        ) {
          color = mixColor(from, to, cycleColor);
        } else if (effect === "boxShadow") {
          value = interpolateBoxShadow(from, to, cycleColor);
        } else if (effect === "background") {
          value = interpolateGradient(from, to, cycleColor);
        } else if (effect === "clipPath") {
          value = interpolateClipPath(from, to, cycleColor);
        } else {
          const fromNum = parseFloat(from);
          const toNum = parseFloat(to);
          let cycledNum = fromNum + (toNum - fromNum) * cycleColor;

          if (noUnitEffects.has(effect)) {
            value = cycledNum;
          } else if (effect === "filter") {
            value = interpolateFilter(from, to, cycleColor);
          } else if (effect === "textShadow") {
            value = interpolateBoxShadow(from, to, cycleColor);
          } else if (lengthEffects.has(effect)) {
            value = interpolateLength(from, to, cycleColor);
          } else {
            const fromUnit = from.toString().replace(fromNum.toString(), "");
            const toUnit = to.toString().replace(toNum.toString(), "");
            const unit = fromUnit || toUnit || "px";
            value = `${cycledNum}${unit}`;
          }
        }
      } else {
        // Linear forward pass: value progresses straight from `from` to `to`
        if (
          effect === "backgroundColor" ||
          effect === "color" ||
          effect === "borderColor"
        ) {
          color = mixColor(from, to, t);
        } else if (effect === "boxShadow") {
          value = interpolateBoxShadow(from, to, t);
        } else if (effect === "background") {
          value = interpolateGradient(from, to, t);
        } else if (effect === "clipPath") {
          value = interpolateClipPath(from, to, t);
        } else {
          if (noUnitEffects.has(effect)) {
            const fromNum = parseFloat(from);
            const toNum = parseFloat(to);
            value = fromNum + (toNum - fromNum) * t;
          } else if (effect === "filter") {
            value = interpolateFilter(from, to, t);
          } else if (effect === "textShadow") {
            value = interpolateBoxShadow(from, to, t);
          } else if (lengthEffects.has(effect)) {
            value = interpolateLength(from, to, t);
          } else {
            value = interpolateNumber(from, to, t);
          }
        }
      }

      // Build transform() calls. They all land in one `transform` declaration, in
      // the CSS order — travel, then turn, then size — so a rotation spins about
      // the element's own centre instead of the page's.
      if (effect === "scale" || effect === "scaleX" || effect === "scaleY") {
        transformParts.push(`${effect}(${value})`);
      } else if (
        effect === "rotate" ||
        effect === "rotateX" ||
        effect === "rotateY" ||
        effect === "rotateZ" ||
        effect === "skewX" ||
        effect === "skewY"
      ) {
        transformParts.push(`${effect}(${value}deg)`);
      } else if (
        effect === "translateX" ||
        effect === "translateY" ||
        effect === "translateZ"
      ) {
        // Value is already in rem when it originated from a plain number
        transformParts.push(`${effect}(${value})`);
      }
      // Build CSS property declarations
      else if (effect === "opacity") {
        styleParts.push(`opacity: ${value};`);
      } else if (effect === "backgroundColor") {
        styleParts.push(`background-color: ${color || value};`);
      } else if (effect === "color") {
        styleParts.push(`color: ${color || value};`);
      } else if (effect === "borderRadius") {
        styleParts.push(`border-radius: ${value};`);
      } else if (effect === "width") {
        styleParts.push(`width: ${value};`);
      } else if (effect === "height") {
        styleParts.push(`height: ${value};`);
      } else if (effect === "borderWidth") {
        styleParts.push(`border-width: ${value};`);
      } else if (effect === "borderColor") {
        styleParts.push(`border-color: ${color || value};`);
      } else if (effect.startsWith("margin")) {
        const cssProp = effect.replace(/([A-Z])/g, "-$1").toLowerCase();
        styleParts.push(`${cssProp}: ${value};`);
      } else if (effect.startsWith("padding")) {
        const cssProp = effect.replace(/([A-Z])/g, "-$1").toLowerCase();
        styleParts.push(`${cssProp}: ${value};`);
      } else if (effect === "boxShadow") {
        styleParts.push(`box-shadow: ${value};`);
      } else if (effect === "background") {
        styleParts.push(`background: ${value};`);
      } else if (effect === "clipPath") {
        styleParts.push(`clip-path: ${value};`);
      } else if (effect === "filter") {
        styleParts.push(`filter: ${value};`);
      } else if (effect === "textShadow") {
        styleParts.push(`text-shadow: ${value};`);
      }
    });

    const transformStyle = transformParts.length
      ? `transform: ${transformParts.join(" ")};`
      : "";
    frames[i] = `${i}% { ${transformStyle} ${styleParts.join(" ")} }`;
  }

  return frames.join("\n");
};

/**
 * Named presets: ready-made step lists for the gestures a product repeats.
 * Each expands to ordinary steps, so presets compose with explicit
 * `animations` (preset steps first, then the caller's own) and inherit the
 * reduced-motion recipe. Lookup ignores `-`/`_` and case (`fade-in-up`
 * finds `fadeInUp`).
 *
 * @type {Object.<string, Array<object>>}
 */
const ANIMATION_PRESETS = {
  fadeIn: [{ effect: "opacity", from: 0, to: 1, duration: 500 }],
  fadeInUp: [
    { effect: "opacity", from: 0, to: 1, duration: 500 },
    { effect: "translateY", from: 24, to: 0, duration: 500 },
  ],
  fadeInDown: [
    { effect: "opacity", from: 0, to: 1, duration: 500 },
    { effect: "translateY", from: -24, to: 0, duration: 500 },
  ],
  fadeInLeft: [
    { effect: "opacity", from: 0, to: 1, duration: 500 },
    { effect: "translateX", from: -24, to: 0, duration: 500 },
  ],
  fadeInRight: [
    { effect: "opacity", from: 0, to: 1, duration: 500 },
    { effect: "translateX", from: 24, to: 0, duration: 500 },
  ],
  slideInUp: [
    { effect: "opacity", from: 0, to: 1, duration: 400 },
    { effect: "translateY", from: 48, to: 0, duration: 550 },
  ],
  zoomIn: [
    { effect: "opacity", from: 0, to: 1, duration: 400 },
    { effect: "scale", from: 0.7, to: 1, duration: 500 },
  ],
  zoomOut: [
    { effect: "opacity", from: 0, to: 1, duration: 500 },
    { effect: "scale", from: 1.15, to: 1, duration: 500 },
  ],
  bounceIn: [
    { effect: "scale", from: 0.3, to: 1.12, duration: 220 },
    { effect: "scale", from: 1.12, to: 0.96, duration: 180, delay: 220 },
    { effect: "scale", from: 0.96, to: 1, duration: 180, delay: 400 },
    { effect: "opacity", from: 0, to: 1, duration: 220 },
  ],
  pulse: [
    { effect: "scale", from: 1, to: 1.06, duration: 900, loop: true, reverse: true },
  ],
  shakeX: [
    { effect: "translateX", from: 0, to: -8, duration: 60 },
    { effect: "translateX", from: -8, to: 8, duration: 120, delay: 60 },
    { effect: "translateX", from: 8, to: -6, duration: 120, delay: 180 },
    { effect: "translateX", from: -6, to: 6, duration: 120, delay: 300 },
    { effect: "translateX", from: 6, to: 0, duration: 80, delay: 420 },
  ],
  swingIn: [
    { effect: "opacity", from: 0, to: 1, duration: 400 },
    { effect: "rotate", from: -10, to: 4, duration: 300 },
    { effect: "rotate", from: 4, to: -2, duration: 200, delay: 300 },
    { effect: "rotate", from: -2, to: 0, duration: 200, delay: 500 },
  ],
  flipInX: [
    { effect: "opacity", from: 0, to: 1, duration: 400 },
    { effect: "rotateX", from: 90, to: 0, duration: 600 },
  ],
  flipInY: [
    { effect: "opacity", from: 0, to: 1, duration: 400 },
    { effect: "rotateY", from: 90, to: 0, duration: 600 },
  ],
};

/**
 * The same gesture played backwards: the steps reverse, `from` and `to` swap,
 * and each delay is mirrored against the gesture's total length. One table
 * then serves the entrance and the exit.
 *
 * @param {Array<object>} steps - Steps of an entrance preset.
 * @returns {Array<object>} Steps of its exit.
 */
const mirrorSteps = (steps) => {
  const total = Math.max(
    ...steps.map((step) => (Number(step.delay) || 0) + (Number(step.duration) || 0)),
  );
  return steps
    .slice()
    .reverse()
    .map((step) => ({
      ...step,
      from: step.to,
      to: step.from,
      delay: total - (Number(step.delay) || 0) - (Number(step.duration) || 0),
    }));
};

const expandPreset = (name, leaving = false) => {
  if (!name) return [];
  const wanted = String(name).replace(/[-_]/g, "").toLowerCase();
  const key = Object.keys(ANIMATION_PRESETS).find(
    (candidate) => candidate.toLowerCase() === wanted,
  );
  if (!key) {
    console.warn(
      `⚠️ [AnimatedBox] Unknown preset "${name}". Known presets: ${Object.keys(ANIMATION_PRESETS).join(", ")}.`,
    );
    return [];
  }
  const steps = ANIMATION_PRESETS[key].map((step) => ({ ...step }));
  return leaving ? mirrorSteps(steps) : steps;
};

/**
 * Wraps an existing DOM element with a generated CSS keyframe animation.
 *
 * Accepts an array of animation descriptors, generates one `@keyframes` rule per
 * timing group, injects it into the document, then applies the rules to the child
 * element through `element.style.animation`. Positional overrides (`top`, `right`,
 * `bottom`, `left`) are forwarded to the child's `dataset` for layout use.
 *
 * @param {object}             props
 * @param {Array<object>}      [props.animations]  - Array of animation descriptors. Each entry
 *   has at minimum `{ effect, from, to }` and may carry its own `duration` (ms), `delay`
 *   (ms or a CSS time), `loop` and `reverse` — all four are read off that entry.
 * @param {string}             [props.timing="ease"]      - CSS `animation-timing-function`.
 * @param {number|string}      [props.delay="0s"]         - Default delay for the steps that
 *   do not name one: a number is milliseconds, a string is handed to CSS.
 * @param {string}             [props.fillMode="forwards"] - CSS `animation-fill-mode`.
 * @param {string}             [props.direction="normal"] - CSS `animation-direction`
 *   (`normal`, `reverse`, `alternate`, `alternate-reverse`); forced to `normal`
 *   under reduced motion, which runs a single frame.
 * @param {string}             [props.preset]        - Named preset ('fadeInUp', 'bounceIn', 'pulse'...),
 *   expanded to steps before the caller's own `animations`.
 * @param {boolean}            [props.autoPlay=true] - Start paused when false; the element gains
 *   `playAnimations()` / `pauseAnimations()` / `restartAnimations()` either way.
 * @param {Function}           [props.onComplete]    - Fired once when the last one-shot step ends
 *   (looping steps never complete).
 * @param {HTMLElement|null}   [props.child]              - The DOM element to animate.
 * @param {number|string}      [props.top]                - CSS top offset forwarded to child dataset.
 * @param {number|string}      [props.right]              - CSS right offset forwarded to child dataset.
 * @param {number|string}      [props.bottom]             - CSS bottom offset forwarded to child dataset.
 * @param {number|string}      [props.left]               - CSS left offset forwarded to child dataset.
 * @returns {HTMLElement|null} The mutated `child` element (with animation applied), or `null`
 *   if no `child` was provided.
 */
export const AnimatedBox = ({
  animations,
  preset,
  leaving = false,
  autoPlay = true,
  onComplete,
  timing = "ease",
  delay = "0s",
  fillMode = "forwards",
  direction = "normal",
  child,
  top,
  right,
  bottom,
  left,
}) => {
  if (!child) return null;

  // Forward position values to child dataset for use by layout systems. A bare
  // number is a framework unit, so it is written the way every other length in
  // the framework is written: as rem.
  const offset = (value) => (typeof value === "number" ? toREM(value) : value);
  if (top) child.dataset.top = offset(top);
  if (right) child.dataset.right = offset(right);
  if (bottom) child.dataset.bottom = offset(bottom);
  if (left) child.dataset.left = offset(left);

  const allSteps = [...expandPreset(preset, leaving), ...(animations || [])];
  if (allSteps.length === 0) return child;

  // Each step's own `duration` and `delay`, read off that step. Taking whichever
  // descriptor came first is what made the documented
  // `{ scale, duration: 600 } + { opacity, duration: 400 }` entrance run both
  // steps for 600 ms, and what made `AnimatedText`'s per-letter delay the only
  // delay anyone could set.
  const defaultDelay = cssMs(delay, 0);
  const steps = [];
  for (const anim of allSteps) {
    if (!anim || anim.from === undefined || anim.to === undefined) {
      // Malformed descriptor: skip it with a warning — one, not one per keyframe
      // step — rather than throwing a TypeError out of the caller's whole render.
      console.warn(
        `⚠️ [AnimatedBox] Skipping animation "${anim?.effect}": "from" and "to" are required.`,
      );
      continue;
    }
    steps.push({
      ...anim,
      duration: cssMs(anim.duration, DEFAULT_DURATION),
      delayMs: cssMs(anim.delay, defaultDelay),
      loop: Boolean(anim.loop),
    });
  }
  if (steps.length === 0) return child;

  const gradient = steps.find((anim) => anim.effect === "textGradient");
  if (gradient) {
    // Apply gradient-clip styles to the child (typically a Text widget). The
    // starting gradient arrives below, with every other step's `from`.
    child.style.color = "transparent";
    child.style.backgroundClip = "text";
    child.style.webkitBackgroundClip = "text";
    child.style.backgroundColor = "transparent";
  }

  // Reduced motion is the accessibility recipe, not a switch-off: a near-zero
  // duration lands the element on its `to` values through `fillMode: forwards`.
  // A `reverse` step cycles back to `from` by design, which under reduced
  // motion would leave the content at its starting state (an opacity 0→1
  // reveal holding at 0). One frame means no cycle: the end value wins.
  const reduced = prefersReducedMotion();

  // Every step starts where it is going to leave from, written inline, so the
  // frame before the animation begins is the frame it begins with. Doing this
  // only for the first step left a delayed or shorter step showing its ending
  // state — a fade that flashed visible before it faded in.
  const restoreStartValues = writeStartValues(child, steps);

  // Reduced motion is the accessibility recipe, not a switch-off: a near-zero
  // duration lands the element on its `to` values through `fillMode: forwards`.
  // A `reverse` step cycles back to `from` by design, which under reduced
  // motion would leave the content at its starting state (an opacity 0→1
  // reveal holding at 0). One frame means no cycle: the end value wins.
  //
  // Write the end values inline when the reduced-motion path is active. The
  // one-frame CSS animation below is a belt for browsers/compositor quirks,
  // but inline end values are the guarantee the contract asks for: a reverse
  // step must not leave the content at `from` (opacity 0) when the user asked
  // for reduced motion.
  const writeEndValues = (node, stepsToWrite) => {
    const transforms = new Map();
    // Last step per effect wins: the reduced-motion path must land on the
    // state the non-reduced route ends at, and a second opacity 1→0 step must
    // not leave the content at the first step's `to` (opacity 1).
    stepsToWrite.forEach((anim) => {
      const effect = effectMap[anim.effect] || anim.effect;
      if (transformEffects.has(effect)) {
        transforms.set(effect, anim.to);
        return;
      }
      if (effect === "backgroundColor") node.style.backgroundColor = anim.to;
      else if (effect === "color") node.style.color = anim.to;
      else if (effect === "borderColor") node.style.borderColor = anim.to;
      else if (effect === "boxShadow") node.style.boxShadow = anim.to;
      else if (effect === "background") node.style.background = anim.to;
      else if (effect === "opacity") node.style.opacity = anim.to;
      else if (typeof anim.to === "number" && lengthEffects.has(effect)) node.style[effect] = toREM(anim.to);
      else node.style[effect] = anim.to;
    });
    if (transforms.size) {
      node.style.transform = TRANSFORM_ORDER.filter((name) => transforms.has(name))
        .map((name) => `${name}(${transformValue(name, transforms.get(name))})`)
        .join(" ");
    }
  };
  if (reduced) writeEndValues(child, steps);

  // A looping step and a one-shot step cannot live in the same rule: repeating
  // the rule would repeat the one-shot too, so an entrance meant to play once
  // would flicker forever. Each timing group generates its own `@keyframes`.
  const groups = [];
  for (const loop of [false, true]) {
    const members = steps.filter((anim) => anim.loop === loop);
    if (members.length) groups.push({ loop, members });
  }
  if (groups.length > 1 && groups.every(groupHasTransform)) {
    console.warn(
      '⚠️ [AnimatedBox] transform steps split between a loop and a one-shot: two rules cannot write one `transform`, so only the last rule\'s transform is applied. Keep the transform steps in one group.',
    );
  }

  const rules = groups.map(({ loop, members }) => {
    // The group starts when its earliest step does; a later step waits inside
    // the rule instead of buying a second `animation-delay`.
    const startsAt = Math.min(...members.map((anim) => anim.delayMs));
    const entries = members.map((anim) => ({
      ...anim,
      reverse: reduced ? false : anim.reverse,
      offset: anim.delayMs - startsAt,
    }));
    const span = entries.reduce(
      (longest, anim) => Math.max(longest, anim.offset + anim.duration),
      0,
    );
    const keyframes = generateRule(entries, span, timing);
    // The name is derived from the keyframe body so identical animations reuse a
    // single <style>. A per-call unique name (`Date.now()`) made the dedupe check
    // in `injectKeyframes` dead code: every call appended a permanent <style> to
    // document.head, and AnimatedText calls this once per letter.
    const name = animationName("anim", keyframes);
    injectKeyframes(name, keyframes);
    return {
      name,
      span,
      startsAt,
      loop,
      // Baked curves need the CSS timing to stay out of the way.
      timing: entries.some((anim) => anim.easing !== undefined) ? "linear" : timing,
    };
  });
  // The hook the OS preference rule matches. The JS values below cover the app's
  // own mode; this is what stops a loop already running when the system setting
  // flips, with nothing to rebuild and no listener to leak.
  markMotionLoop(child);

  // Reduced motion (resolved above, before the keyframes) collapses a run to
  // one frame: a loop becomes a single frame and the delay goes with it,
  // because content held invisible for two seconds is worse than content that
  // moved.
  const appliedAnimation = rules
    .map((rule) =>
      reduced
        ? `${rule.name} 0.01ms ${rule.timing} 0s 1 normal ${fillMode}`
        : `${rule.name} ${rule.span}ms ${rule.timing} ${rule.startsAt}ms ${
            rule.loop ? "infinite" : "1"
          } ${direction} ${fillMode}`,
    )
    .join(", ");
  child.style.animation = appliedAnimation;

  child.playAnimations = () => {
    child.style.animationPlayState = "running";
  };
  child.pauseAnimations = () => {
    child.style.animationPlayState = "paused";
  };
  child.restartAnimations = () => {
    child.style.animation = "none";
    void child.offsetWidth;
    child.style.animation = appliedAnimation;
    child.style.animationPlayState = autoPlay === false ? "paused" : "running";
  };
  // Cancel means undo: the start values written inline go back to what the
  // element had before, and nothing keeps filling over the base style.
  child.cancelAnimations = () => {
    restoreStartValues();
    child.style.animation = "none";
    child.style.animationPlayState = "";
  };
  if (autoPlay === false) child.style.animationPlayState = "paused";

  const oneShotNames = rules.filter((rule) => !rule.loop).map((rule) => rule.name);
  // Two reasons to wait for the end: the caller wants `onComplete`, or there is
  // no fill mode and the inline start values must be handed back.
  if ((typeof onComplete === "function" || fillMode === "none") && oneShotNames.length) {
    const remaining = new Set(oneShotNames);
    const handler = (event) => {
      // animationend bubbles, and a descendant can share the deduped name.
      if (event.target !== child) return;
      if (!remaining.delete(event.animationName)) return;
      if (remaining.size) return;
      child.removeEventListener("animationend", handler);
      // Without a fill, the `from` values written above would otherwise surface
      // as the element's permanent style once the animation stops.
      if (fillMode === "none") restoreStartValues();
      if (typeof onComplete === "function") onComplete();
    };
    child.addEventListener("animationend", handler);
  }

  return child;
};

export default AnimatedBox;
