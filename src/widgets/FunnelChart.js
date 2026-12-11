/**
 * @file FunnelChart.js
 * @description A funnel chart: one bar per stage, sized by its share of the
 * first stage, with the label, value and percentage read at a glance. It is
 * the shape conversion steps take when the drop-off is the story.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Column } from "./Column.js";
import { Row } from "./Row.js";
import { Text } from "./Text.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { composeUpdate } from "../utils/composeUpdate.js";

const SEQUENCE = [
  () => colors.info,
  () => colors.successStrong,
  () => colors.warningStrong,
  () => colors.dangerStrong,
  () => colors.secondary,
];

/**
 * A funnel chart.
 *
 * @param {Object} [props]
 * @param {Array<{label:string,value:number,color?:import('../index.d.ts').Color}>} [props.data=[]] - One stage per entry, widest first by convention.
 * @param {import('../index.d.ts').Color} [props.color] - Bar color when an entry carries none.
 * @param {number} [props.barHeight=24] - Bar height in framework units.
 * @param {boolean} [props.showPercent=true] - Share of the first stage beside each value.
 * @param {boolean} [props.showValue=true] - Raw value beside each label.
 * @param {string|null} [props.label=null] - Accessible name; without one the chart is decorative.
 * @returns {HTMLElement}
 */
export const FunnelChart = (props = {}) => {
  const {
    data = [],
    color,
    barHeight = 24,
    showPercent = true,
    showValue = true,
    label: labelProp = null,
    ...rest
  } = props;
  let label = labelProp;

  let current = {
    data: Array.isArray(data) ? data.filter((d) => d && typeof d === "object" && Number.isFinite(Number(d.value))) : [],
    color,
    showPercent: Boolean(showPercent),
    showValue: Boolean(showValue),
    barHeight,
  };

  const root = Column({
    widgetName: "FunnelChart",
    gap: 8,
    width: "100%",
    ...rest,
  });

  const paint = () => {
    const items = current.data;
    // Largest clamped stage is the 100% base (the first stage by the funnel
    // convention). Clamping before the max keeps a negative or zero first
    // stage from dragging the base to <= 0 and dividing by it.
    const top = Math.max(1, ...items.map((d) => Math.max(0, Number(d.value) || 0)));
    const barH = Number(current.barHeight) > 0 ? Number(current.barHeight) : 24;
    const nodes = items.map((entry, i) => {
      const value = Math.max(0, Number(entry.value) || 0);
      const pct = Math.round((value / top) * 100);
      const fill = entry.color || current.color || SEQUENCE[i % SEQUENCE.length]();
      const bar = WidgetFactory({
        tag: "div",
        height: toREM(barH),
        borderRadius: toREM(8),
        backgroundColor: colors.primaryBg,
        overflow: "hidden",
        width: "100%",
        child: WidgetFactory({
          tag: "div",
          height: "100%",
          width: `${Math.max(0, Math.min(100, (value / top) * 100))}%`,
          backgroundColor: fill,
          borderRadius: toREM(8),
          transition: "width 300ms ease",
        }),
      });
      const right = [];
      // The clamped value, so a negative stage cannot sit beside "0 %" as if
      // the two agreed.
      if (current.showValue) right.push(Text({ text: String(value), size: 14, weight: "700", color: colors.text }));
      if (current.showPercent) right.push(Text({ text: `${pct} %`, size: 12, weight: "600", color: colors.textSecondary }));
      return Column({
        gap: 4,
        children: [
          Row({
            alignItems: "center",
            gap: 8,
            children: [
              Text({ text: String(entry.label ?? ""), size: 14, weight: "600", color: colors.text, flexGrow: 1 }),
              ...right,
            ],
          }),
          bar,
        ],
      });
    });
    root.replaceChildren(...nodes);
    if (label) {
      root.setAttribute("role", "img");
      root.setAttribute("aria-label", String(label));
      root.removeAttribute("aria-hidden");
    } else {
      root.setAttribute("aria-hidden", "true");
      root.removeAttribute("aria-label");
    }
  };
  paint();

  composeUpdate(root, ["data", "color", "showPercent", "showValue", "label", "barHeight"], (next) => {
    if (next.data !== undefined) current.data = Array.isArray(next.data) ? next.data.filter((d) => d && typeof d === "object" && Number.isFinite(Number(d.value))) : [];
    if (next.color !== undefined) current.color = next.color;
    if (next.barHeight !== undefined) current.barHeight = next.barHeight;
    if (next.showPercent !== undefined) current.showPercent = Boolean(next.showPercent);
    if (next.showValue !== undefined) current.showValue = Boolean(next.showValue);
    if (next.label !== undefined) label = next.label;
    paint();
  });

  return root;
};

export default FunnelChart;
