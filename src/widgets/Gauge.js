/**
 * @file Gauge.js
 * @description A 270° progress gauge drawn as one SVG arc, with its value in
 * the middle. It is the dial a dashboard puts beside a number, and it reads the
 * same in both themes because every color is a prop with a theme default.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";

const SVG_NS = "http://www.w3.org/2000/svg";

/** Share of the circle the gauge uses: 270°, open at the bottom. */
const ARC = 0.75;

/**
 * A circular gauge.
 *
 * @param {Object} [props]
 * @param {number} [props.value=0] - The value to show, clamped to `min..max`.
 * @param {number} [props.min=0] - Scale floor.
 * @param {number} [props.max=100] - Scale ceiling.
 * @param {number} [props.size=120] - Diameter in framework units.
 * @param {number} [props.thickness=10] - Width of the arc.
 * @param {import('../index.d.ts').Color} [props.color] - Arc color.
 * @param {import('../index.d.ts').Color} [props.trackColor] - The unfilled arc.
 * @param {boolean} [props.showValue=true] - Prints the value in the middle.
 * @param {string} [props.suffix=""] - Appended to the printed value (`"%"`).
 * @param {string|null} [props.label=null] - Small caption under the value.
 * @returns {HTMLElement}
 */
export const Gauge = (props = {}) => {
  const {
    value = 0,
    min = 0,
    max = 100,
    size = 120,
    thickness = 10,
    color = colors.primary,
    trackColor = colors.border,
    showValue = true,
    suffix = "",
    label = null,
    ...rest
  } = props;

  // Owned keys are live state: update({min/max/color/trackColor/suffix})
  // repaints with the new values instead of being stripped and dropped.
  let currentMin = min;
  let currentMax = max;
  let currentColor = color;
  let currentTrackColor = trackColor;
  let currentSuffix = suffix;
  const clamp = (next) => Math.min(Math.max(Number(next) || 0, currentMin), currentMax);
  let currentValue = clamp(value);

  const root = WidgetFactory({
    tag: "div",
    widgetName: "Gauge",
    position: "relative",
    width: toREM(size),
    height: toREM(size),
    flexShrink: 0,
    ...rest,
  });

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
  svg.setAttribute("aria-hidden", "true");
  svg.style.width = "100%";
  svg.style.height = "100%";

  const center = size / 2;
  const radius = Math.max(1, (size - thickness) / 2);
  const circumference = 2 * Math.PI * radius;

  const arc = (stroke) => {
    const circle = document.createElementNS(SVG_NS, "circle");
    circle.setAttribute("cx", String(center));
    circle.setAttribute("cy", String(center));
    circle.setAttribute("r", String(radius));
    circle.setAttribute("fill", "none");
    circle.setAttribute("stroke", stroke);
    circle.style.strokeWidth = toREM(thickness);
    circle.setAttribute("stroke-linecap", "round");
    circle.setAttribute("transform", `rotate(135 ${center} ${center})`);
    return circle;
  };

  const track = arc(currentTrackColor);
  track.setAttribute("stroke-dasharray", `${circumference * ARC} ${circumference}`);
  const progress = arc(currentColor);
  progress.style.transition = "stroke-dasharray 400ms ease, stroke 200ms ease";
  svg.append(track, progress);
  root.appendChild(svg);

  const readout = WidgetFactory({
    tag: "div",
    position: "absolute",
    inset: 0,
    display: showValue || label ? "flex" : "none",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    pointerEvents: "none",
    child: [
      WidgetFactory({
        tag: "span",
        text: "",
        fontSize: toREM(Math.max(12, Math.round(size * 0.18))),
        fontWeight: "700",
        color: colors.text,
        lineHeight: 1,
      }),
      WidgetFactory({
        tag : "span",
        text: label == null ? "" : String(label),
        fontSize: toREM(Math.max(9, Math.round(size * 0.08))),
        color: colors.textSecondary,
        marginTop: toREM(4),
        display: label ? undefined : "none",
      }),
    ].filter(Boolean),
  });
  const readoutValue = readout.firstElementChild;
  const labelSpan = readout.children[1] || null;
  root.appendChild(readout);

  const paint = () => {
    const fraction = (currentValue - currentMin) / (currentMax - currentMin || 1);
    progress.setAttribute(
      "stroke-dasharray",
      `${circumference * ARC * Math.min(Math.max(fraction, 0), 1)} ${circumference}`,
    );
    progress.setAttribute("stroke", currentColor);
    track.setAttribute("stroke", currentTrackColor);
    readoutValue.textContent = `${Math.round(currentValue)}${currentSuffix}`;
  };
  paint();

  composeUpdate(root, ["value", "min", "max", "color", "trackColor", "suffix", "label"], (next) => {
    if (next.min !== undefined) currentMin = Number(next.min) || 0;
    if (next.max !== undefined) currentMax = Number(next.max) || 0;
    if (next.color !== undefined) currentColor = next.color;
    if (next.trackColor !== undefined) currentTrackColor = next.trackColor;
    if (next.suffix !== undefined) currentSuffix = next.suffix;
    if (next.value !== undefined) currentValue = clamp(next.value);
    else currentValue = clamp(currentValue);
    if (next.label !== undefined && labelSpan) {
      labelSpan.textContent = next.label == null ? "" : String(next.label);
      labelSpan.style.display = next.label ? "" : "none";
      readout.style.display = showValue || next.label ? "flex" : "none";
    }
    paint();
  });

  return root;
};

export default Gauge;
