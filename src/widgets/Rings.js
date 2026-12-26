/**
 * @file Rings.js
 * @description Concentric progress rings (the "activity rings" pattern): one
 * arc per value, each on its own radius, with a shared maximum. It is the
 * multi-ring sibling of CircularBar, drawn as SVG so every arc is a real
 * stroke that can be rounded, themed and updated.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { Text } from "./Text.js";

const SVG_NS = "http://www.w3.org/2000/svg";

const RING_KEYS = [
  "data",
  "max",
  "thickness",
  "gap",
  "rounded",
  "trackColor",
  "startAngle",
  "defaultColors",
  "label",
  "centerContent",
];

/**
 * Concentric progress rings.
 *
 * @param {Object} [props]
 * @param {Array<{value: number, color?: import('../index.d.ts').Color, label?: string}>} [props.data=[]]
 *   One ring per entry, outermost first.
 * @param {number} [props.max=100] - The value a full ring means.
 * @param {number} [props.size=160] - Diameter in framework units.
 * @param {number} [props.thickness=10] - Width of one ring.
 * @param {number} [props.gap=6] - Space between rings.
 * @param {boolean} [props.rounded=true] - Rounds the ends of each arc.
 * @param {import('../index.d.ts').Color} [props.trackColor] - The unfilled ring.
 * @param {number} [props.startAngle=-90] - Degrees; -90 starts at the top.
 * @param {import('../index.d.ts').Color[]} [props.defaultColors] - Colors used when a ring has none.
 * @param {string|HTMLElement|null} [props.centerContent=null] - Text or widget in the middle.
 * @param {string|null} [props.label=null] - Accessible name; defaults to a summary of the rings.
 * @returns {HTMLElement}
 */
export const Rings = (props = {}) => {
  const {
    data = [],
    max = 100,
    size = 160,
    thickness = 10,
    gap = 6,
    rounded = true,
    trackColor = colors.gray200,
    startAngle = -90,
    defaultColors = [
      colors.chart1,
      colors.chart2,
      colors.chart3,
      colors.chart4,
      colors.chart5,
    ],
    centerContent = null,
    label: labelProp = null,
    ...rest
  } = props;
  let label = labelProp;
  const saneMax = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : 100;
  };
  const saneData = (list) =>
    (Array.isArray(list) ? list : []).filter((d) => d && typeof d === "object");

  let current = {
    data: saneData(data),
    max: saneMax(max),
    thickness,
    gap,
    rounded,
    trackColor,
    startAngle,
    defaultColors,
  };

  const root = WidgetFactory({
    tag: "div",
    widgetName: "Rings",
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
  svg.style.width = "100%";
  svg.style.height = "100%";
  root.appendChild(svg);

  const summary = () =>
    current.data
      .map((ring, index) => {
        const name = ring.label || `Ring ${index + 1}`;
        return `${name} ${ring.value ?? 0} of ${current.max}`;
      })
      .join(", ");

  const applyName = () => {
    const name = label ? String(label) : summary();
    if (name) {
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", name);
      svg.removeAttribute("aria-hidden");
    } else {
      // An empty img role announces nothing; no rings and no label is decor.
      svg.setAttribute("aria-hidden", "true");
      svg.removeAttribute("aria-label");
      svg.removeAttribute("role");
    }
  };

  const paint = () => {
    svg.replaceChildren();
    const center = size / 2;
    const thick = Number.isFinite(Number(current.thickness)) && Number(current.thickness) > 0 ? Number(current.thickness) : 10;
    const gapNow = Number.isFinite(Number(current.gap)) && Number(current.gap) >= 0 ? Number(current.gap) : 6;
    const startNow = Number.isFinite(Number(current.startAngle)) ? Number(current.startAngle) : -90;
    const palette = Array.isArray(current.defaultColors) && current.defaultColors.length
      ? current.defaultColors
      : [colors.primary];
    const outer = Math.max(1, center - thick / 2 - 1);
    const ringCount = current.data.length;
    const fitStep = ringCount > 1 ? (outer - Math.max(1, thick)) / (ringCount - 1) : 0;
    const step = Math.max(1, Math.min(thick + gapNow, fitStep > 0 ? fitStep : thick + gapNow));
    const ceiling = saneMax(current.max);

    current.data.forEach((ring, index) => {
      const radius = Math.max(1, outer - index * step);
      const shared = {
        cx: String(center),
        cy: String(center),
        r: String(radius),
        fill: "none",
        "stroke-width": String(thick),
        transform: `rotate(${startNow} ${center} ${center})`,
      };

      const track = document.createElementNS(SVG_NS, "circle");
      for (const [key, value] of Object.entries(shared)) track.setAttribute(key, value);
      track.setAttribute("stroke", current.trackColor);
      svg.appendChild(track);

      const share = Math.min(Math.max(Number(ring.value) || 0, 0), ceiling) / ceiling;
      if (share <= 0) return;
      const arc = document.createElementNS(SVG_NS, "circle");
      for (const [key, value] of Object.entries(shared)) arc.setAttribute(key, value);
      // pathLength normalises the circumference to 100, so the dash is the
      // percentage itself and every ring is drawn in the same units.
      arc.setAttribute("pathLength", "100");
      arc.setAttribute("stroke", ring.color || palette[index % palette.length]);
      // Two decimals keep a 55 from printing as 55.00000000000001.
      arc.setAttribute("stroke-dasharray", `${Number((share * 100).toFixed(2))} 100`);
      if (current.rounded) arc.setAttribute("stroke-linecap", "round");
      svg.appendChild(arc);
    });
    applyName();
  };
  paint();

  let centerEl = null;
  const buildCenter = (content) => {
    if (centerEl) {
      centerEl.remove();
      centerEl = null;
    }
    if (!content) return;
    centerEl = WidgetFactory({
      tag: "div",
      position: "absolute",
      inset: 0,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      pointerEvents: "none",
      child: typeof content === "string" ? Text({ text: content }) : content,
    });
    root.appendChild(centerEl);
  };
  buildCenter(centerContent);

  composeUpdate(root, RING_KEYS, (next) => {
    if (next.data !== undefined) current.data = saneData(next.data);
    if (next.max !== undefined) current.max = saneMax(next.max);
    for (const key of RING_KEYS.slice(1)) {
      if (key === "max" || key === "label" || key === "centerContent") continue;
      if (next[key] !== undefined) current[key] = next[key];
    }
    if (next.label !== undefined) label = next.label;
    if (next.centerContent !== undefined) buildCenter(next.centerContent);
    paint();
  });

  return root;
};

export default Rings;
