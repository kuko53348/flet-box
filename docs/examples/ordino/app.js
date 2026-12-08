/**
 * Ordino-style "Orders per day" card, rebuilt with FletBox.
 *
 * The shell (card, header, summary, range switch, legend) is FletBox widgets.
 * The two overlaid series are drawn as SVG inside one Container, because the
 * Chart widget paints a single series: this is the honest shape of that limit,
 * and the SVG props FletBox routes (stroke, fill, strokeDasharray…) are what
 * make the hand-drawn chart possible without leaving the framework.
 *
 *   npm run dev
 *   open http://localhost:8000/docs/examples/ordino/index.html
 */
import {
  runApp,
  Container,
  Row,
  Column,
  Text,
  Card,
  WidgetFactory,
  useState,
} from "../../../src/index.js";
import { toREM } from "../../../src/utils/units.js";

// Ordino's look: teal, cream and navy.
const TEAL = "#2f7d78";
const NAVY = "#1d2b3a";
const MUTED = "#6b7580";
const CREAM = "#f3efe6";
const LINE = "#1d2b3a1a";

const PLACED = [12, 18, 15, 22, 19, 26, 24, 30, 27, 33, 29, 36, 31, 38, 34, 41, 37, 44, 39, 47, 42, 45, 48, 43, 50, 46, 52, 49, 54, 51];
const DELIVERED = [10, 15, 13, 19, 17, 22, 21, 26, 24, 29, 26, 31, 28, 33, 30, 36, 33, 39, 35, 41, 38, 40, 43, 39, 45, 41, 47, 44, 48, 46];

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * A smooth path through the points (Catmull-Rom, written as cubic Béziers).
 * That is why the lines read as waves instead of a zigzag: each segment
 * leaves and arrives with the slope of its neighbours.
 *
 * @param {{x: number, y: number}[]} points
 * @returns {string}
 */
const smoothPath = (points) => {
  if (points.length < 2) return "";
  const parts = [`M ${points[0].x} ${points[0].y}`];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    parts.push(`C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`);
  }
  return parts.join(" ");
};

/**
 * Two series on one shared scale. It is the chart Chart cannot draw yet, so it
 * is written here as an example: SVG nodes inside one factory root.
 */
const DualLine = ({ placed, delivered, height = 170 }) => {
  const width = 640;
  const pad = { top: 12, right: 10, bottom: 20, left: 10 };
  const max = Math.max(1, ...placed, ...delivered);
  const x = (index, length) =>
    pad.left + (length <= 1 ? 0 : (index / (length - 1)) * (width - pad.left - pad.right));
  const y = (value) => pad.top + (1 - value / max) * (height - pad.top - pad.bottom);
  const points = (series) => series.map((value, index) => ({ x: x(index, series.length), y: y(value) }));
  const line = (series) => smoothPath(points(series));
  const area = (series) => {
    const pts = points(series);
    return `${smoothPath(pts)} L ${pts[pts.length - 1].x} ${height - pad.bottom} L ${pts[0].x} ${height - pad.bottom} Z`;
  };

  const root = WidgetFactory({ tag: "div", width: "100%", lineHeight: 0 });
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.style.width = "100%";
  svg.style.height = toREM(height);

  const node = (tag, attributes) => {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
    return el;
  };

  // The area is a gradient, not a flat wash: it fades to nothing at the axis,
  // which is what makes the curve read as a surface instead of a filled shape.
  const defs = node("defs", {});
  const gradient = node("linearGradient", {
    id: "ordino-wave",
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "1",
  });
  gradient.appendChild(node("stop", { offset: "0%", "stop-color": TEAL, "stop-opacity": "0.34" }));
  gradient.appendChild(node("stop", { offset: "100%", "stop-color": TEAL, "stop-opacity": "0.02" }));
  defs.appendChild(gradient);
  svg.appendChild(defs);

  // Three quiet grid lines.
  for (let i = 1; i <= 3; i++) {
    const gy = pad.top + ((height - pad.top - pad.bottom) * i) / 4;
    svg.appendChild(node("line", { x1: pad.left, x2: width - pad.right, y1: gy, y2: gy, stroke: LINE, "stroke-width": 1 }));
  }
  svg.appendChild(node("path", { d: area(placed), fill: "url(#ordino-wave)" }));
  svg.appendChild(node("path", { d: line(placed), fill: "none", stroke: TEAL, "stroke-width": 2.5, "stroke-linecap": "round", "stroke-linejoin": "round" }));
  svg.appendChild(node("path", { d: line(delivered), fill: "none", stroke: NAVY, "stroke-width": 2, "stroke-dasharray": "5 4", "stroke-linecap": "round" }));
  // The last value of each series is where the eye goes first.
  svg.appendChild(node("circle", { cx: x(placed.length - 1, placed.length), cy: y(placed[placed.length - 1]), r: 3.5, fill: TEAL }));
  svg.appendChild(node("circle", { cx: x(delivered.length - 1, delivered.length), cy: y(delivered[delivered.length - 1]), r: 3, fill: NAVY }));

  root.appendChild(svg);
  return root;
};

const Legend = (label, color) =>
  Row({
    gap: 6,
    alignItems: "center",
    children: [
      Container({ width: 8, height: 8, borderRadius: 4, backgroundColor: color }),
      Text({ text: label, size: 11.5, color: MUTED }),
    ],
  });

const OrdersPerDay = () => {
  const [rangeState, setRange] = useState("ordino-range", 14);
  const range = rangeState();
  const placed = PLACED.slice(- range);
  const delivered = DELIVERED.slice(- range);
  const sum = (series) => series.reduce((total, value) => total + value, 0);

  const rangeButton = (days) =>
    Container({
      padding: "4px 10px",
      borderRadius: 8,
      cursor: "pointer",
      onPress: () => setRange(days),
      backgroundColor: range === days ? NAVY : "transparent",
      child: Text({
        text: `${days} d`,
        size: 11,
        weight: 600,
        color: range === days ? "#ffffff" : MUTED,
      }),
    });

  return Card({
    width: "min(640px, 100%)",
    padding: 20,
    borderRadius: 18,
    bgColor: "#ffffff",
    border: `1px solid ${LINE}`,
    shadow: "0 18px 40px -26px #1d2b3a40",
    child: Column({
      gap: 12,
      children: [
        Row({
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
          children: [
            Column({
              gap: 1,
              children: [
                Text({ text: "Order flow", size: 17, weight: 700, color: NAVY }),
                Text({
                  text: `${sum(placed)} placed · ${sum(delivered)} delivered`,
                  size: 11.5,
                  color: MUTED,
                }),
              ],
            }),
            Row({
              gap: 2,
              padding: 2,
              borderRadius: 10,
              backgroundColor: CREAM,
              children: [rangeButton(7), rangeButton(14), rangeButton(30)],
            }),
          ],
        }),
        Row({
          gap: 16,
          children: [Legend("Placed", TEAL), Legend("Delivered", NAVY)],
        }),
        DualLine({ placed, delivered }),
      ],
    }),
  });
};

const App = () =>
  Container({
    width: "100%",
    minHeight: "100vh",
    padding: 32,
    bgColor: CREAM,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    child: OrdersPerDay(),
  });

runApp(App);
