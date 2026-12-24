/**
 * @file Spinner.js
 * @description A compact indeterminate loading ring (the shadcn Spinner).
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { injectKeyframes } from "../utils/styleInjector.js";
import { markMotionLoop } from "../animations/motion.js";
import { composeUpdate } from "../utils/composeUpdate.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const VIEW = 24;
const RADIUS = 10;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * A small spinning ring.
 *
 * Built as inline SVG with one keyframe rule shared across every Spinner; the
 * loop carries the engine's reduced-motion hook, so a reader who asks for less
 * motion gets a still ring. With a `label` it is a `role="status"` live region;
 * without one it is decorative (`aria-hidden`).
 *
 * @param {Object} [props]
 * @param {number} [props.size=16] - Diameter in framework units.
 * @param {import('../index.d.ts').Color} [props.color] - Ring color.
 * @param {number} [props.thickness=2] - Stroke width in SVG units (0–10).
 * @param {number} [props.speed=800] - Milliseconds per full turn.
 * @param {string|null} [props.label=null] - Accessible name; without one the spinner is hidden from readers.
 * @returns {HTMLElement}
 */
export const Spinner = (props = {}) => {
  const {
    size = 16,
    color = colors.primary,
    thickness = 2,
    speed = 800,
    label = null,
    ...rest
  } = props;
  let currentSize = Number(size) > 0 ? Number(size) : 16;
  let currentColor = color;
  let currentThickness = Number(thickness) > 0 ? Math.min(10, Number(thickness)) : 2;
  let currentSpeed = Number(speed) > 0 ? Number(speed) : 800;
  let currentLabel = label;

  const root = WidgetFactory({
    tag: "span",
    widgetName: "Spinner",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: currentSize,
    height: currentSize,
    ...rest,
  });

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${VIEW} ${VIEW}`);
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", "100%");
  svg.style.display = "block";

  const track = document.createElementNS(SVG_NS, "circle");
  track.setAttribute("cx", String(VIEW / 2));
  track.setAttribute("cy", String(VIEW / 2));
  track.setAttribute("r", String(RADIUS));
  track.setAttribute("fill", "none");
  track.setAttribute("opacity", "0.2");

  const arc = document.createElementNS(SVG_NS, "circle");
  arc.setAttribute("cx", String(VIEW / 2));
  arc.setAttribute("cy", String(VIEW / 2));
  arc.setAttribute("r", String(RADIUS));
  arc.setAttribute("fill", "none");
  arc.setAttribute("stroke-linecap", "round");
  arc.setAttribute("stroke-dasharray", `${(CIRCUMFERENCE * 0.25).toFixed(2)} ${CIRCUMFERENCE.toFixed(2)}`);

  svg.append(track, arc);
  root.appendChild(svg);
  injectKeyframes(
    "fletbox-spinner",
    "0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); }",
  );
  markMotionLoop(svg);

  const paint = () => {
    root.style.width = toREM(currentSize);
    root.style.height = toREM(currentSize);
    arc.setAttribute("stroke", currentColor);
    track.setAttribute("stroke", currentColor);
    arc.setAttribute("stroke-width", String(currentThickness));
    track.setAttribute("stroke-width", String(currentThickness));
    svg.style.animation = `fletbox-spinner ${currentSpeed}ms linear infinite`;
    markMotionLoop(svg);
    if (currentLabel) {
      root.setAttribute("role", "status");
      root.setAttribute("aria-label", String(currentLabel));
      root.removeAttribute("aria-hidden");
    } else {
      root.removeAttribute("role");
      root.removeAttribute("aria-label");
      root.setAttribute("aria-hidden", "true");
    }
  };
  paint();

  composeUpdate(root, ["size", "color", "thickness", "speed", "label"], (next) => {
    if (next.size !== undefined) currentSize = Number(next.size) > 0 ? Number(next.size) : 16;
    if (next.color !== undefined) currentColor = next.color;
    if (next.thickness !== undefined) currentThickness = Number(next.thickness) > 0 ? Math.min(10, Number(next.thickness)) : 2;
    if (next.speed !== undefined) currentSpeed = Number(next.speed) > 0 ? Number(next.speed) : 800;
    if (next.label !== undefined) currentLabel = next.label;
    paint();
  });

  return root;
};

export default Spinner;
