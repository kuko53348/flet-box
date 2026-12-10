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
      colors.primary,
      colors.secondary,
      colors.success,
      colors.warning,
      colors.danger,
      colors.info,
    ],
    centerContent = null,
    label = null,
    ...rest
  } = props;

  let current = {
    data: Array.isArray(data) ? data : [],
    max: Number(max) || 100,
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
    height: toREM(size),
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
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", label ? String(label) : summary());
  };

  const paint = () => {
    svg.replaceChildren();
    const center = size / 2;
    const outer = Math.max(1, center - current.thickness / 2 - 1);
    const ringCount = current.data.length;
    const fitStep = ringCount > 1 ? (outer - Math.max(1, current.thickness)) / (ringCount - 1) : 0;
    const step = Math.max(1, Math.min(Number(current.thickness) + Number(current.gap), fitStep > 0 ? fitStep : Number(current.thickness) + Number(current.gap)));
    const ceiling = Math.max(1, Number(current.max) || 100);

    current.data.forEach((ring, index) => {
      const radius = Math.max(1, outer - index * step);
      const shared = {
        cx: String(center),
        cy: String(center),
        r: String(radius),
        fill: "none",
        "stroke-width": String(current.thickness),
        transform: `rotate(${current.startAngle} ${center} ${center})`,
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
      arc.setAttribute("stroke", ring.color || current.defaultColors[index % current.defaultColors.length]);
      // Two decimals keep a 55 from printing as 55.00000000000001.
      arc.setAttribute("stroke-dasharray", `${Number((share * 100).toFixed(2))} 100`);
      if (current.rounded) arc.setAttribute("stroke-linecap", "round");
      svg.appendChild(arc);
    });
    applyName();
  };
  paint();

  if (centerContent) {
    root.appendChild(
      WidgetFactory({
        tag: "div",
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
        child: typeof centerContent === "string" ? Text({ text: centerContent }) : centerContent,
      }),
    );
  }

  composeUpdate(root, RING_KEYS, (next) => {
    if (next.data !== undefined) current.data = Array.isArray(next.data) ? next.data : [];
    for (const key of RING_KEYS.slice(1)) {
      if (next[key] !== undefined) current[key] = next[key];
    }
    paint();
  });

  return root;
};

export default Rings;
