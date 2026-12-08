// tools/filter.js

import { resolveReactive } from "../widget-factory/reactiveValue.js";

/**
 * Generate CSS filter string
 * @param {Object} options - Filter options
 * @returns {string} CSS filter value
 *
 * @example
 * filter({ blur: 5, brightness: 0.8, contrast: 1.2 })
 * // "blur(5px) brightness(0.8) contrast(1.2)"
 *
 * @example
 * filter({ grayscale: 1, sepia: 0.5, hueRotate: 90 })
 * // "grayscale(1) sepia(0.5) hue-rotate(90deg)"
 */
export const filter = (input = {}) => {
  const raw = resolveReactive(input) || {};
  const options = {};
  for (const key of Object.keys(raw)) {
    const value = resolveReactive(raw[key]);
    if (value !== null && value !== undefined) options[key] = value;
  }
  const parts = [];

  // Zero is a value (blur(0), opacity(0), brightness(0)…): test presence,
  // never truthiness.
  if (options.blur !== undefined)
    parts.push(
      `blur(${typeof options.blur === "number" ? options.blur + "px" : options.blur})`,
    );
  if (options.brightness !== undefined) parts.push(`brightness(${options.brightness})`);
  if (options.contrast !== undefined) parts.push(`contrast(${options.contrast})`);
  if (Array.isArray(options.dropShadow)) {
    const [x, y, blur, color] = options.dropShadow.map((v) => resolveReactive(v));
    const px = (v) => (typeof v === "number" && Number.isFinite(v) ? `${v}px` : String(v ?? 0));
    parts.push(`drop-shadow(${px(x)} ${px(y)} ${px(blur)} ${color ?? ""})`);
  }
  if (options.grayscale !== undefined) parts.push(`grayscale(${options.grayscale})`);
  if (options.hueRotate !== undefined) {
    const hue = options.hueRotate;
    const hueText =
      typeof hue === "number"
        ? `${hue}deg`
        : /^-?[\d.]+$/.test(String(hue).trim())
          ? `${hue}deg`
          : String(hue);
    parts.push(`hue-rotate(${hueText})`);
  }
  if (options.invert !== undefined) parts.push(`invert(${options.invert})`);
  if (options.opacity !== undefined) parts.push(`opacity(${options.opacity})`);
  if (options.saturate !== undefined) parts.push(`saturate(${options.saturate})`);
  if (options.sepia !== undefined) parts.push(`sepia(${options.sepia})`);
  if (options.backdrop) {
    const inner = filter(options.backdrop);
    if (inner) parts.push(`backdrop-filter(${inner})`);
  }

  return parts.join(" ");
};

export default filter;
