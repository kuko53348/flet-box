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
  for (const key of Object.keys(raw)) options[key] = resolveReactive(raw[key]);
  const parts = [];

  // Zero is a value (blur(0), opacity(0), brightness(0)…): test presence,
  // never truthiness.
  if (options.blur !== undefined)
    parts.push(
      `blur(${typeof options.blur === "number" ? options.blur + "px" : options.blur})`,
    );
  if (options.brightness !== undefined) parts.push(`brightness(${options.brightness})`);
  if (options.contrast !== undefined) parts.push(`contrast(${options.contrast})`);
  if (options.dropShadow) {
    const [x, y, blur, color] = options.dropShadow;
    parts.push(`drop-shadow(${x}px ${y}px ${blur}px ${color})`);
  }
  if (options.grayscale !== undefined) parts.push(`grayscale(${options.grayscale})`);
  if (options.hueRotate !== undefined) parts.push(`hue-rotate(${options.hueRotate}deg)`);
  if (options.invert !== undefined) parts.push(`invert(${options.invert})`);
  if (options.opacity !== undefined) parts.push(`opacity(${options.opacity})`);
  if (options.saturate !== undefined) parts.push(`saturate(${options.saturate})`);
  if (options.sepia !== undefined) parts.push(`sepia(${options.sepia})`);
  if (options.backdrop)
    parts.push(`backdrop-filter(${filter(options.backdrop)})`);

  return parts.join(" ");
};

export default filter;
