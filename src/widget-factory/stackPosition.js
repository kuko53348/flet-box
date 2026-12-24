// core/stackPosition.js
import { toREM } from "./remTool.js";
import { resolveReactive } from "./reactiveValue.js";

/**
 * Applies positioning for Stack layout
 * @param {HTMLElement} widget - The widget to position
 * @param {Object} props - Widget props
 * @returns {HTMLElement} The widget with position applied
 *
 * @example
 * stackPosition(element, { position: 'stack', top: 10, left: 20 })
 * // → element.style.position = 'absolute'
 * // → element.style.top = '0.625rem'
 * // → element.style.left = '1.25rem'
 */
/** Strips the centering transform this pass added earlier. */
const clearStackTransform = (widget) => {
  const appliedTransform = widget._fbStackTransform || "";
  if (appliedTransform && widget.style.transform?.endsWith(appliedTransform)) {
    widget.style.transform = widget.style.transform.slice(0, -appliedTransform.length).trim();
  }
  widget._fbStackTransform = "";
};

export const stackPosition = (widget, props) => {
  // Only apply if position is 'stack'. A live reactive position resolves
  // here like everywhere else; leaving the stack mode strips the centering
  // transform this pass added earlier instead of leaving it behind. The
  // common case returns before allocating any helper or iterating props.
  if (resolveReactive(props.position) !== "stack") {
    if (widget._fbStackTransform) clearStackTransform(widget);
    return widget;
  }

  // Numeric offsets follow the framework-wide rule: numbers are pixels on a
  // 16px base, emitted as rem so they scale with the root font size.
  const offset = (value) => (typeof value === "number" ? toREM(value) : value);

  // Absolute positioning
  widget.style.position = "absolute";

  // `centerX` + `centerY` must compose: writing each transform as it is found
  // would let the second one erase the first.
  const transforms = [];

  // Process each position prop
  for (const key in props) {
    if (!Object.prototype.hasOwnProperty.call(props, key)) continue;
    if (key === "position") continue;
    const value = resolveReactive(props[key]);
    // The placement shorthands are booleans: a present `false` means "do not
    // apply", not "the key exists".
    if (value === false || value === undefined) continue;

    switch (key) {
      case "top":
        widget.style.top = offset(value);
        break;
      case "right":
        widget.style.right = offset(value);
        break;
      case "bottom":
        widget.style.bottom = offset(value);
        break;
      case "left":
        widget.style.left = offset(value);
        break;
      case "start":
        widget.style.left = offset(value);
        break;
      case "end":
        widget.style.right = offset(value);
        break;
      case "centerX":
        widget.style.left = "50%";
        transforms.push("translateX(-50%)");
        break;
      case "centerY":
        widget.style.top = "50%";
        transforms.push("translateY(-50%)");
        break;
      case "center":
        widget.style.top = "50%";
        widget.style.left = "50%";
        transforms.push("translate(-50%, -50%)");
        break;
      case "fullWidth":
        widget.style.width = "100%";
        widget.style.left = "0";
        widget.style.right = "0";
        break;
      case "fullHeight":
        widget.style.height = "100%";
        widget.style.top = "0";
        widget.style.bottom = "0";
        break;
      case "full":
        widget.style.width = "100%";
        widget.style.height = "100%";
        widget.style.top = "0";
        widget.style.left = "0";
        break;
    }
  }

  // Compose with any transform the caller set instead of overwriting it,
  // and strip the centering a previous pass added so it never stacks twice.
  clearStackTransform(widget);
  if (transforms.length) {
    // `center` already covers both axes; mixing it with a single-axis shorthand
    // must not shift the widget twice.
    const joined = transforms.includes("translate(-50%, -50%)")
      ? "translate(-50%, -50%)"
      : transforms.join(" ");
    widget.style.transform = [widget.style.transform, joined].filter(Boolean).join(" ");
    widget._fbStackTransform = joined;
  }

  return widget;
};

export default stackPosition;
