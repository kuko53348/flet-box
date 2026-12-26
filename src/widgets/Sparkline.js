/**
 * @file Sparkline.js
 * @description A tiny inline trend line drawn as SVG: data in, one path out.
 * It is the chart a table cell or a KPI card needs — no axes, no legend, no
 * tooltip, just the shape of the series in the space of a word.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * The values a series can be drawn from: finite numbers only, in order.
 * @param {number[]} data
 * @returns {number[]}
 */
const cleanSeries = (data) =>
  (Array.isArray(data) ? data : []).map(Number).filter(Number.isFinite);

/**
 * The `d` of a polyline through `points`, optionally smoothed with quadratic
 * midpoints (each pair is joined at the midpoint of the segment, so the curve
 * never overshoots the data).
 *
 * @param {{x: number, y: number}[]} points
 * @param {boolean} smooth
 * @returns {string}
 */
const linePath = (points, smooth) => {
  if (!points.length) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (!smooth) {
    return points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  }
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const previous = points[i - 1];
    const point = points[i];
    const midX = (previous.x + point.x) / 2;
    const midY = (previous.y + point.y) / 2;
    d += ` Q ${previous.x} ${previous.y} ${midX} ${midY}`;
    if (i === points.length - 1) d += ` L ${point.x} ${point.y}`;
  }
  return d;
};

/**
 * An inline sparkline.
 *
 * @param {Object} [props]
 * @param {number[]} [props.data] - The series, oldest first.
 * @param {number|string} [props.width=120] - Drawing width (framework units or CSS length such as "100%").
 * @param {number|string} [props.height=32] - Drawing height (framework units or CSS length).
 * @param {import('../index.d.ts').Color} [props.color] - Line color.
 * @param {import('../index.d.ts').Color|null} [props.fillColor=null] - Paints the area under the line.
 * @param {number} [props.lineWidth=2] - Stroke width.
 * @param {boolean} [props.smooth=false] - Join the points with a curve.
 * @param {number} [props.min] - Scale floor; defaults to the series minimum.
 * @param {number} [props.max] - Scale ceiling; defaults to the series maximum.
 * @param {boolean} [props.showLast=false] - Draws a dot on the latest point.
 * @param {string|null} [props.label=null] - Accessible name; without one the chart is decorative.
 * @returns {HTMLElement}
 */
export const Sparkline = (props = {}) => {
  const {
    data = [],
    width: widthProp = 120,
    height: heightProp = 32,
    color = colors.primary,
    fillColor = null,
    lineWidth = 2,
    smooth = false,
    min,
    max,
    showLast = false,
    label: labelProp = null,
    ...rest
  } = props;
  let width = widthProp;
  let height = heightProp;
  let label = labelProp;

  let current = { data: cleanSeries(data), color, fillColor, lineWidth, smooth, min, max, showLast: Boolean(showLast) };

  // A fluid width belongs to the root, not only to the <svg>: an inline-flex
  // box with no width of its own shrink-wraps its child, so a child's
  // width: 100% resolved against the intrinsic 120px instead of the parent.
  const isFluidWidth = (value) =>
    typeof value === "string" && /%|vw|calc|fit-content/.test(value);
  const sizeValue = (value, fallback) =>
    typeof value === "number" && value > 0
      ? value
      : typeof value === "string" && value.trim()
        ? value.trim()
        : fallback;
  const root = WidgetFactory({
    tag: "div",
    widgetName: "Sparkline",
    display: isFluidWidth(width) ? "flex" : "inline-flex",
    alignItems: "center",
    lineHeight: 0,
    width: sizeValue(width, 120),
    height: sizeValue(height, 32),
    ...rest,
  });

  const applyLabel = () => {
    if (label) {
      root.setAttribute("role", "img");
      root.setAttribute("aria-label", String(label));
      root.removeAttribute("aria-hidden");
    } else {
      root.setAttribute("aria-hidden", "true");
      root.removeAttribute("aria-label");
      root.removeAttribute("role");
    }
  };
  applyLabel();

  // The factory builds HTML elements; SVG needs its own namespace, which is the
  // documented exception for what the engine cannot express.
  const svg = document.createElementNS(SVG_NS, "svg");
  let iw = typeof width === "number" && width > 0 ? width : 120;
  let ih = typeof height === "number" && height > 0 ? height : 32;
  svg.setAttribute("preserveAspectRatio", "none");
  svg.style.overflow = "visible";
  const applySvgSize = () => {
    iw = typeof width === "number" && width > 0 ? width : iw;
    ih = typeof height === "number" && height > 0 ? height : ih;
    svg.setAttribute("viewBox", `0 0 ${iw} ${ih}`);
    svg.style.width =
      typeof width === "number" ? toREM(width) : typeof width === "string" ? width : toREM(iw);
    svg.style.height =
      typeof height === "number" ? toREM(height) : typeof height === "string" ? height : toREM(ih);
    // Through update(), so the engine keeps the rem/unit contract and the
    // root width is the factory's, not a hand-written pixel.
    root.update({
      width: sizeValue(width, 120),
      height: sizeValue(height, 32),
      display: isFluidWidth(width) ? "flex" : "inline-flex",
    });
  };
  applySvgSize();
  const area = document.createElementNS(SVG_NS, "path");
  const line = document.createElementNS(SVG_NS, "path");
  line.setAttribute("fill", "none");
  line.style.strokeWidth = toREM(current.lineWidth);
  line.setAttribute("stroke-linecap", "round");
  line.setAttribute("stroke-linejoin", "round");
  const lastDot = document.createElementNS(SVG_NS, "circle");
  lastDot.setAttribute("r", "2.5");
  lastDot.setAttribute("stroke", colors.surface);
  lastDot.setAttribute("stroke-width", "1");
  svg.append(area, line);
  root.appendChild(svg);

  const render = () => {
    const values = current.data;
    if (!values.length) {
      area.setAttribute("d", "");
      line.setAttribute("d", "");
      lastDot.remove();
      return;
    }
    let lo = Number.isFinite(Number(current.min)) ? Number(current.min) : Math.min(...values);
    let hi = Number.isFinite(Number(current.max)) ? Number(current.max) : Math.max(...values);
    if (hi < lo)[lo, hi] = [hi, lo];
    // A flat series has no span: widening by ±1 puts it mid-height instead
    // of pinned to the bottom edge by the old `|| 1` fallback.
    if (hi === lo) { lo -= 1; hi += 1; }
    const span = hi - lo;
    const inset = Math.max(1, current.lineWidth / 2);
    const usableW = Math.max(1, iw - inset * 2);
    const usableH = Math.max(1, ih - inset * 2);
    const step = values.length > 1 ? usableW / (values.length - 1) : 0;
    const points = values.map((value, index) => {
      // Values beyond a caller-supplied min/max clamp to the edge instead of
      // extrapolating the path outside the viewBox.
      const frac = Math.min(1, Math.max(0, (value - lo) / span));
      return {
        x: inset + index * step,
        y: inset + (1 - frac) * usableH,
      };
    });
    const d = linePath(points, current.smooth);
    line.setAttribute("d", d);
    line.setAttribute("stroke", current.color);
    if (current.fillColor) {
      area.setAttribute("d", `${d} L ${points[points.length - 1].x} ${ih} L ${points[0].x} ${ih} Z`);
      area.setAttribute("fill", current.fillColor);
    } else {
      area.setAttribute("d", "");
    }
    if (current.showLast) {
      const last = points[points.length - 1];
      lastDot.setAttribute("cx", last.x);
      lastDot.setAttribute("cy", last.y);
      lastDot.setAttribute("fill", current.color);
      if (lastDot.parentNode !== svg) svg.appendChild(lastDot);
    } else {
      lastDot.remove();
    }
  };
  render();

  composeUpdate(root, ["data", "color", "fillColor", "lineWidth", "smooth", "min", "max", "showLast", "width", "height", "label"], (next) => {
    if (next.data !== undefined) current.data = cleanSeries(next.data);
    for (const key of ["color", "fillColor", "lineWidth", "smooth", "min", "max", "showLast"]) {
      if (next[key] !== undefined) current[key] = next[key];
    }
    if (next.width !== undefined) width = next.width;
    if (next.height !== undefined) height = next.height;
    if (next.width !== undefined || next.height !== undefined) applySvgSize();
    if (next.label !== undefined) { label = next.label; applyLabel(); }
    if (next.lineWidth !== undefined) line.style.strokeWidth = toREM(current.lineWidth);
    render();
  });

  return root;
};

export default Sparkline;
