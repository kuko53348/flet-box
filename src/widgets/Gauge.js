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
import { clamp } from "../tools/index.js";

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
 * @param {boolean} [props.showMinMax=false] - Prints the scale ends at the open ends of the arc.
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
    showMinMax = false,
    suffix = "",
    label = null,
    ...rest
  } = props;

  // Owned keys are live state: update({min/max/color/trackColor/suffix})
  // repaints with the new values instead of being stripped and dropped.
  let currentMin = Number(min) || 0;
  let currentMax = Number(max) || 0;
  if (currentMax < currentMin) currentMax = currentMin;
  let currentColor = color;
  let currentTrackColor = trackColor;
  let currentSuffix = suffix;
  let currentThickness = Number(thickness) > 0 ? Number(thickness) : 10;
  let currentLabel = label;
  let showValueState = Boolean(showValue);
  let showMinMaxState = Boolean(showMinMax);
  const clampValue = (next) => clamp(Number(next) || 0, currentMin, currentMax);
  let currentValue = clampValue(value);

  const root = WidgetFactory({
    tag: "div",
    widgetName: "Gauge",
    position: "relative",
    width: toREM(size),
    height: "auto",
    aspectRatio: "1 / 1",
    maxWidth: "100%",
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

  // The scale ends, when asked for, are SVG text so they shrink with the arc.
  const edgeLabel = (anchor) => {
    const text = document.createElementNS(SVG_NS, "text");
    text.setAttribute("font-family", "sans-serif");
    text.setAttribute("text-anchor", anchor);
    text.setAttribute("dominant-baseline", "hanging");
    text.setAttribute("fill", colors.textSecondary);
    text.setAttribute("font-size", toREM(Math.max(9, Math.round(size * 0.08))));
    return text;
  };
  const minText = edgeLabel("end");
  const maxText = edgeLabel("start");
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
        tag: "span",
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
    // Thickness is live state: radius/circumference follow it on every paint.
    const liveRadius = Math.max(1, (size - Math.max(0, currentThickness)) / 2);
    const liveCircumference = 2 * Math.PI * liveRadius;
    for (const circle of [track, progress]) {
      circle.setAttribute("r", String(liveRadius));
      circle.style.strokeWidth = toREM(currentThickness);
    }
    track.setAttribute("stroke-dasharray", `${liveCircumference * ARC} ${liveCircumference}`);
    progress.setAttribute(
      "stroke-dasharray",
      `${liveCircumference * ARC * Math.min(Math.max(fraction, 0), 1)} ${liveCircumference}`,
    );
    progress.setAttribute("stroke", currentColor);
    track.setAttribute("stroke", currentTrackColor);
    if (showMinMaxState) {
      const edge = liveRadius * Math.SQRT1_2;
      minText.setAttribute("x", (center - edge - 2).toFixed(1));
      minText.setAttribute("y", (center + edge - 2).toFixed(1));
      minText.textContent = String(currentMin);
      maxText.setAttribute("x", (center + edge + 2).toFixed(1));
      maxText.setAttribute("y", (center + edge - 2).toFixed(1));
      maxText.textContent = String(currentMax);
      if (minText.parentNode !== svg) svg.appendChild(minText);
      if (maxText.parentNode !== svg) svg.appendChild(maxText);
    } else {
      minText.remove();
      maxText.remove();
    }
    readoutValue.textContent = `${Math.round(currentValue)}${currentSuffix}`;
    // showValue false hides the number even when a caption keeps the readout
    // visible (paint used to print it anyway, above the caption).
    readoutValue.style.display = showValueState ? "" : "none";
    if (labelSpan) {
      labelSpan.textContent = currentLabel == null ? "" : String(currentLabel);
      labelSpan.style.display = currentLabel ? "" : "none";
    }
    readout.style.display = showValueState || currentLabel ? "flex" : "none";
    // The arc alone says nothing to a reader: announce the same min/max/now
    // the dasharray is drawn from, kept true on every paint.
    root.setAttribute("role", "progressbar");
    root.setAttribute("aria-valuemin", String(currentMin));
    root.setAttribute("aria-valuemax", String(currentMax));
    root.setAttribute("aria-valuenow", String(currentValue));
    if (currentLabel) root.setAttribute("aria-label", String(currentLabel));
    else root.removeAttribute("aria-label");
  };
  paint();

  composeUpdate(root, ["value", "min", "max", "color", "trackColor", "suffix", "label", "showValue", "showMinMax", "thickness"], (next) => {
    if (next.min !== undefined) currentMin = Number(next.min) || 0;
    if (next.max !== undefined) currentMax = Number(next.max) || 0;
    if (currentMax < currentMin) currentMax = currentMin;
    if (next.color !== undefined) currentColor = next.color;
    if (next.trackColor !== undefined) currentTrackColor = next.trackColor;
    if (next.thickness !== undefined) currentThickness = Number(next.thickness) > 0 ? Number(next.thickness) : 10;
    if (next.suffix !== undefined) currentSuffix = next.suffix;
    if (next.showValue !== undefined) showValueState = Boolean(next.showValue);
    if (next.showMinMax !== undefined) showMinMaxState = Boolean(next.showMinMax);
    if (next.value !== undefined) currentValue = clampValue(next.value);
    else currentValue = clampValue(currentValue);
    if (next.label !== undefined) currentLabel = next.label;
    paint();
  });

  return root;
};

export default Gauge;
