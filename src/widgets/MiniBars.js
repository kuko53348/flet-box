/**
 * @file MiniBars.js
 * @description A compact bar strip for a KPI card or a table cell: the series
 * as proportional bars, no axes and no labels. The tallest value can carry its
 * own color, which is the whole annotation a sparkline-sized chart needs.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";

/**
 * The values a series can be drawn from: finite numbers only, in order.
 * @param {number[]} data
 * @returns {number[]}
 */
const cleanSeries = (data) =>
  (Array.isArray(data) ? data : []).map(Number).filter(Number.isFinite);

/**
 * A strip of vertical bars.
 *
 * @param {Object} [props]
 * @param {number[]} [props.data] - The series, oldest first.
 * @param {number} [props.width=120] - Strip width in framework units.
 * @param {number} [props.height=32] - Strip height in framework units.
 * @param {number} [props.gap=2] - Space between bars.
 * @param {import('../index.d.ts').Color} [props.color] - Bar color.
 * @param {import('../index.d.ts').Color|null} [props.highlightColor=null] - Color of the tallest bar.
 * @param {number} [props.radius=2] - Corner radius of one bar.
 * @param {number} [props.max] - Scale ceiling; defaults to the series maximum.
 * @param {string|null} [props.label=null] - Accessible name; without one the strip is decorative.
 * @returns {HTMLElement}
 */
export const MiniBars = (props = {}) => {
  const {
    data = [],
    width = 120,
    height = 32,
    gap = 2,
    color = colors.primary,
    highlightColor = null,
    radius = 2,
    max,
    label: labelProp = null,
    ...rest
  } = props;
  let label = labelProp;

  let current = {
    data: cleanSeries(data),
    color,
    highlightColor,
    radius,
    max,
    width,
    height,
    gap,
  };

  const root = WidgetFactory({
    tag: "div",
    widgetName: "MiniBars",
    display: "flex",
    alignItems: "flex-end",
    gap: toREM(gap),
    width: toREM(width),
    height: toREM(height),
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

  const render = () => {
    const values = current.data;
    // A ceiling of 0/negative made every share <= 0 (all bars invisible);
    // only a positive caller ceiling overrides the series maximum.
    const ceiling = Number.isFinite(Number(current.max)) && Number(current.max) > 0
      ? Number(current.max)
      : Math.max(1, ...values);
    const peak = values.length ? Math.max(...values) : 0;
    const unitH = Number(current.height) > 0 ? Number(current.height) : 32;
    const rad = Math.max(0, Number(current.radius) || 0);
    const bars = values.map((value) => {
      const share = Math.min(Math.max(value / ceiling, 0), 1);
      return WidgetFactory({
        tag: "div",
        flex: 1,
        minWidth: 0,
        height: toREM(Math.max(0, share) * unitH),
        backgroundColor:
          current.highlightColor && value === peak ? current.highlightColor : current.color,
        borderRadius: toREM(rad),
        transition: "height 200ms ease, background-color 200ms ease",
      });
    });
    root.replaceChildren(...bars);
  };
  render();

  composeUpdate(root, ["data", "color", "highlightColor", "radius", "max", "width", "height", "gap", "label"], (next) => {
    if (next.data !== undefined) current.data = cleanSeries(next.data);
    for (const key of ["color", "highlightColor", "radius", "max", "width", "height", "gap"]) {
      if (next[key] !== undefined) current[key] = next[key];
    }
    if (next.width !== undefined) root.style.width = toREM(current.width);
    if (next.height !== undefined) root.style.height = toREM(current.height);
    if (next.gap !== undefined) root.style.gap = toREM(current.gap);
    if (next.label !== undefined) { label = next.label; applyLabel(); }
    render();
  });

  return root;
};

export default MiniBars;
