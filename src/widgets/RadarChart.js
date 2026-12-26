/**
 * @file RadarChart.js
 * @description A radar (spider) chart drawn as one SVG: concentric level
 * rings, one axis and label per item, and the value polygon on top. It is
 * the shape skills, health and plan scores take when every axis matters at
 * once and a row of bars would flatten them.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";

const SVG_NS = "http://www.w3.org/2000/svg";

// One offscreen context for label measuring instead of a new canvas per paint.
let measureContext = null;
const getMeasureContext = () => {
  if (measureContext) return measureContext;
  if (typeof document === "undefined") return null;
  measureContext = document.createElement("canvas").getContext("2d");
  return measureContext;
};

/**
 * A radar chart.
 *
 * @param {Object} [props]
 * @param {Array<{label:string,value:number,color?:import('../index.d.ts').Color}>} [props.data=[]] - One axis per entry.
 * @param {number} [props.max] - Scale ceiling; defaults to the series maximum.
 * @param {number} [props.size=220] - Diameter in framework units.
 * @param {number} [props.levels=4] - Concentric grid rings.
 * @param {import('../index.d.ts').Color} [props.color] - Polygon stroke.
 * @param {import('../index.d.ts').Color} [props.trackColor] - Grid and axis ink.
 * @param {import('../index.d.ts').Color|null} [props.fillColor=null] - Polygon fill; defaults to color.
 * @param {number} [props.fillOpacity=0.18] - Polygon fill alpha, 0..1.
 * @param {number} [props.strokeWidth=2] - Polygon stroke width in framework units.
 * @param {boolean} [props.showPoints=true] - Draw the vertex dots.
 * @param {boolean} [props.showLabels=true] - Axis labels around the chart.
 * @param {number} [props.labelSize=12] - Axis label size in framework units.
 * @param {string|null} [props.label=null] - Accessible name; without one the chart is decorative.
 * @returns {HTMLElement}
 */
export const RadarChart = (props = {}) => {
  const {
    data = [],
    max,
    size: sizeProp = 220,
    levels,
    color = colors.primary,
    trackColor = colors.border,
    fillColor = null,
    fillOpacity = 0.18,
    strokeWidth = 2,
    showPoints = true,
    showLabels = true,
    labelSize,
    label: labelProp = null,
    ...rest
  } = props;
  let label = labelProp;
  const saneSize = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 220);
  let size = saneSize(sizeProp);

  let current = {
    data: Array.isArray(data) ? data.filter((d) => d && typeof d === "object" && Number.isFinite(Number(d.value))) : [],
    max,
    color,
    trackColor,
    fillColor,
    fillOpacity: Number.isFinite(Number(fillOpacity))
      ? Math.max(0, Math.min(1, Number(fillOpacity)))
      : 0.18,
    strokeWidth: Number.isFinite(Number(strokeWidth)) && Number(strokeWidth) > 0
      ? Number(strokeWidth)
      : 2,
    showPoints: Boolean(showPoints),
    showLabels: Boolean(showLabels),
    levels: levels ?? 4,
    labelSize: labelSize ?? 12,
  };

  const root = WidgetFactory({
    tag: "div",
    widgetName: "RadarChart",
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
  svg.style.display = "block";
  root.appendChild(svg);

  const paint = () => {
    const items = current.data;
    const ceiling = Number.isFinite(Number(current.max)) && Number(current.max) > 0
      ? Number(current.max)
      : Math.max(1, ...items.map((d) => Number(d.value) || 0));
    const labelPx = Number.isFinite(Number(current.labelSize)) && Number(current.labelSize) > 0 ? Number(current.labelSize) : 12;
    const hasLabels = current.showLabels && items.length > 0;
    const pad = hasLabels ? Math.max(28, labelPx * 2.4) : 12;
    const cx = size / 2;
    const cy = size / 2;
    const radius = Math.max(1, size / 2 - pad);
    const ringCount = Math.max(1, Math.floor(Number(current.levels)) || 1);

    const point = (index, fraction) => {
      const angle = - Math.PI / 2 + (index * 2 * Math.PI) / Math.max(1, items.length);
      return {
        x: cx + Math.cos(angle) * radius * fraction,
        y: cy + Math.sin(angle) * radius * fraction,
        angle,
      };
    };
    const pointsAttr = (fractionFor) =>
      items.map((d, i) => {
        const p = point(i, fractionFor(d, i));
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      }).join(" ");

    const nodes = [];
    const mk = (tag, attrs = {}) => {
      const el = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
      return el;
    };

    // Level rings.
    for (let level = 1; level <= ringCount; level++) {
      nodes.push(mk("polygon", {
        points: pointsAttr(() => level / ringCount),
        fill: "none",
        stroke: current.trackColor,
        "stroke-width": 1,
      }));
    }
    // Axes.
    items.forEach((d, i) => {
      const p = point(i, 1);
      nodes.push(mk("line", {
        x1: cx, y1: cy, x2: p.x.toFixed(1), y2: p.y.toFixed(1),
        stroke: current.trackColor, "stroke-width": 1,
      }));
    });
    // Value polygon + vertices.
    if (items.length) {
      nodes.push(mk("polygon", {
        points: pointsAttr((d) => Math.min(1, Math.max(0, Number(d.value) / ceiling))),
        fill: current.fillColor || current.color,
        "fill-opacity": current.fillOpacity,
        stroke: current.color,
        "stroke-width": current.strokeWidth,
        "stroke-linejoin": "round",
      }));
      if (current.showPoints) {
        items.forEach((d, i) => {
          const p = point(i, Math.min(1, Math.max(0, Number(d.value) / ceiling)));
          nodes.push(mk("circle", {
            cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: 3,
            fill: d.color || current.color,
            stroke: colors.surface, "stroke-width": 1.5,
          }));
        });
      }
    }
    // Axis labels.
    const labelEls = [];
    if (hasLabels) {
      items.forEach((d, i) => {
        const p = point(i, 1.22);
        const anchor = Math.cos(p.angle) > 0.35 ? "start" : Math.cos(p.angle) < -0.35 ? "end" : "middle";
        const t = mk("text", {
          x: p.x.toFixed(1), y: (p.y + labelPx * 0.36).toFixed(1),
          "text-anchor": anchor,
          "font-family": "sans-serif",
          "font-size": labelPx,
          fill: colors.textSecondary,
        });
        t.textContent = String(d.label ?? "");
        labelEls.push(t);
        nodes.push(t);
      });
    }
    svg.replaceChildren(...nodes);
    // Side labels used to spill past the viewBox and clip mid-word
    // ("Código" → "Có"): pull each label back inside by its measured width.
    // Measured on an offscreen canvas, not the SVG itself: at construction
    // the svg may not be in the document yet and reports zero widths.
    if (labelEls.length) {
      const mctx = getMeasureContext();
      if (mctx) {
        mctx.font = `${labelPx}px sans-serif`;
        for (const t of labelEls) {
          const w = mctx.measureText(t.textContent).width + 4;
          const anchor = t.getAttribute("text-anchor");
          let x = parseFloat(t.getAttribute("x"));
          if (anchor === "start" && x + w > size - 2) x = size - 2 - w;
          else if (anchor === "end" && x - w < 2) x = 2 + w;
          else if (anchor === "middle") x = Math.max(w / 2 + 2, Math.min(x, size - w / 2 - 2));
          t.setAttribute("x", x.toFixed(1));
        }
      }
    }

    if (label) {
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", String(label));
      svg.removeAttribute("aria-hidden");
    } else {
      svg.setAttribute("aria-hidden", "true");
      svg.removeAttribute("aria-label");
      svg.removeAttribute("role");
    }
  };
  paint();

  composeUpdate(root, ["data", "max", "color", "trackColor", "fillColor", "fillOpacity", "strokeWidth", "showPoints", "showLabels", "label", "levels", "labelSize", "size"], (next) => {
    if (next.data !== undefined) current.data = Array.isArray(next.data) ? next.data.filter((d) => d && typeof d === "object" && Number.isFinite(Number(d.value))) : [];
    if (next.max !== undefined) current.max = next.max;
    if (next.color !== undefined) current.color = next.color;
    if (next.trackColor !== undefined) current.trackColor = next.trackColor;
    if (next.fillColor !== undefined) current.fillColor = next.fillColor;
    if (next.fillOpacity !== undefined) current.fillOpacity = Math.max(0, Math.min(1, Number(next.fillOpacity) || 0));
    if (next.strokeWidth !== undefined) current.strokeWidth = Number(next.strokeWidth) > 0 ? Number(next.strokeWidth) : 2;
    if (next.showPoints !== undefined) current.showPoints = Boolean(next.showPoints);
    if (next.showLabels !== undefined) current.showLabels = Boolean(next.showLabels);
    if (next.levels !== undefined) current.levels = next.levels;
    if (next.labelSize !== undefined) current.labelSize = next.labelSize;
    if (next.size !== undefined) {
      size = saneSize(next.size);
      root.style.width = toREM(size);
      svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    }
    if (next.label !== undefined) label = next.label;
    paint();
  });

  return root;
};

export default RadarChart;
