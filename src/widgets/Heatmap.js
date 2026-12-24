/**
 * @file Heatmap.js
 * @description A calendar heatmap: one cell per day in week columns, shaded
 * by intensity. It is the shape habits, activity and contributions take when
 * the pattern over months is the story, not any single day.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Column } from "./Column.js";
import { Row } from "./Row.js";
import { Text } from "./Text.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { watchResize } from "../utils/resizeWatcher.js";

const pad2 = (n) => String(n).padStart(2, "0");
const isoOf = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
// Calendar arithmetic, never epoch milliseconds: +86400000ms across a
// spring-forward skips a whole day (Mar 7 23:00 + 24h lands on Mar 9).
const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);

const parseISODate = (v) => {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : new Date(v.getFullYear(), v.getMonth(), v.getDate());
  if (typeof v === "string") {
    const m = v.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]) - 1;
    const dnum = Number(m[3]);
    const d = new Date(y, mo, dnum);
    // Feb 30 / month 13 roll over into another month instead of failing;
    // the value would silently land on the wrong day. A leap Feb 29
    // (2024) still parses, a non-leap one (2026) does not.
    return d.getFullYear() === y && d.getMonth() === mo && d.getDate() === dnum ? d : null;
  }
  return null;
};

/** Normalises `{iso: value}` maps and `[{date, value}]` lists into a Map. */
const normalizeData = (input) => {
  const map = new Map();
  const put = (dateValue, value) => {
    const d = parseISODate(dateValue);
    const n = Number(value);
    if (d && Number.isFinite(n)) map.set(isoOf(d), n);
  };
  if (Array.isArray(input)) {
    input.forEach((entry) => {
      if (entry && typeof entry === "object") put(entry.date ?? entry.day ?? entry.x, entry.value ?? entry.y);
    });
  } else if (input && typeof input === "object") {
    Object.entries(input).forEach(([k, v]) => put(k, v));
  }
  return map;
};

/**
 * A calendar heatmap.
 *
 * @param {Object} [props]
 * @param {Object|Array<{date:string,value:number}>} [props.data={}] - Value per ISO day.
 * @param {import('../index.d.ts').Color} [props.color] - Base hue; intensity is its opacity.
 * @param {number} [props.cellSize=13] - Cell size in framework units.
 * @param {number} [props.weeks=26] - Week columns ending at `endDate`.
 * @param {Date|string} [props.endDate] - Last day shown; defaults to today.
 * @param {number} [props.firstDayOfWeek=1] - Weekday the rows start on (0 = Sunday).
 * @param {string} [props.locale="es-ES"] - Locale for month names.
 * @param {boolean} [props.showMonthLabels=true] - Month captions above their first week.
 * @param {boolean} [props.showLegend=true] - "Menos … Más" scale under the grid.
 * @param {(day: {date: string, value: number}) => void} [props.onSelect] - Called when a day cell is clicked.
 * @param {string|null} [props.label=null] - Accessible name; without one the chart is decorative.
 * @returns {HTMLElement}
 */
export const Heatmap = (props = {}) => {
  const {
    data = {},
    color = colors.successStrong,
    cellSize = 13,
    weeks = 26,
    endDate,
    firstDayOfWeek = 1,
    locale = "es-ES",
    showMonthLabels = true,
    showLegend = true,
    onSelect = null,
    label: labelProp = null,
    ...rest
  } = props;
  let label = labelProp;
  let selectHandler = onSelect;
  let fitCells = null;
  let fitRaf = 0;

  let current = {
    values: normalizeData(data),
    color,
    showMonthLabels: Boolean(showMonthLabels),
    showLegend: Boolean(showLegend),
  };
  let cell = Math.max(4, Number(cellSize) || 13);
  let weekCount = Math.max(1, Math.floor(Number(weeks)) || 26);
  let end = parseISODate(endDate) || (() => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); })();
  let firstDow = ((Number(firstDayOfWeek) || 0) + 7) % 7;
  let loc = locale || "es-ES";

  const root = Column({
    widgetName: "Heatmap",
    gap: 8,
    alignItems: "flex-start",
    width: "100%",
    ...rest,
  });

  const alphaFor = (value, max) => {
    if (!(value > 0)) return null;
    const level = Math.min(1, value / (max || 1));
    const step = level <= 0.25 ? 0.3 : level <= 0.5 ? 0.5 : level <= 0.75 ? 0.75 : 1;
    return step;
  };
  const fillFor = (value, max) => {
    if (!(value > 0)) return colors.primaryBg;
    const c = current.color;
    if (typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c)) {
      const alpha = Math.round(alphaFor(value, max) * 255).toString(16).padStart(2, "0");
      return `${c}${alpha}`;
    }
    return c;
  };

  const paint = () => {
    if (fitRaf) {
      cancelAnimationFrame(fitRaf);
      fitRaf = 0;
    }
    const values = current.values;
    const max = Math.max(0, ...values.values());
    // Grid ends at `end`, starts on the first weekday `weeks` columns back.
    const startOffset = (end.getDay() - firstDow + 7) % 7;
    const lastColStart = addDays(end, - startOffset);
    const firstColStart = addDays(lastColStart, - (weekCount - 1) * 7);
    const gap = 3;

    const nodes = [];
    const monthLabels = [];
    if (current.showMonthLabels) {
      const head = WidgetFactory({ tag: "div", position: "relative", height: toREM(16), width: "100%" });
      // Absolute month key (year matters across >12 month ranges), and a
      // month is labelled at the column that contains its first in-range
      // day — including a 1st that falls mid-column and in the last,
      // partly-future column. Future placeholder days never open a label.
      let lastMonthKey = -1;
      for (let w = 0; w < weekCount; w++) {
        const weekDate = addDays(firstColStart, w * 7);
        let probe = null;
        for (let k = 0; k < 7; k++) {
          const cand = addDays(weekDate, k);
          if (cand > end) break;
          const key = cand.getFullYear() * 12 + cand.getMonth();
          if (key !== lastMonthKey) {
            lastMonthKey = key;
            probe = cand;
            break;
          }
        }
        if (probe) {
          let name = `${probe.getFullYear()}`;
          try {
            name = new Intl.DateTimeFormat(loc, { month: "short" }).format(probe).replace(/\./g, "");
          } catch (e) { /* keep the year */ }
          const labelEl = WidgetFactory({
            tag: "span",
            text: name,
            position: "absolute",
            left: toREM(w * (cell + gap)),
            fontSize: toREM(11),
            color: colors.textSecondary,
            lineHeight: 1,
          });
          monthLabels.push({ el: labelEl, week: w });
          head.appendChild(labelEl);
        }
      }
      nodes.push(head);
    }

    const grid = WidgetFactory({
      tag: "div",
      display: "grid",
      gridTemplateRows: `repeat(7, ${toREM(cell)})`,
      gridAutoFlow: "column",
      gap: toREM(gap),
    });
    for (let i = 0; i < weekCount * 7; i++) {
      const day = addDays(firstColStart, i);
      const iso = isoOf(day);
      const value = values.get(iso) || 0;
      const future = day > end;
      const selectable = !future && typeof selectHandler === "function";
      grid.appendChild(WidgetFactory({
        tag: "div",
        width: toREM(cell),
        height: toREM(cell),
        borderRadius: toREM(3),
        backgroundColor: future ? "transparent" : fillFor(value, max),
        title: future ? "" : `${iso} · ${value}`,
        cursor: selectable ? "pointer" : "default",
        onclick: selectable ? () => selectHandler({ date: iso, value }) : undefined,
        "data-date": iso,
      }));
    }
    // Fit the cells to the container so the grid does not overflow narrow
    // screens: the cell shrinks to (available - gaps) / weekCount, capped at
    // the authored size. Recomputed on resize.
    fitCells = () => {
      if (fitRaf) cancelAnimationFrame(fitRaf);
      // Apply outside the ResizeObserver callback (next frame): changing the
      // cells inside the callback made the root's height move in the same
      // delivery and Chrome reported a ResizeObserver loop error at narrow widths.
      fitRaf = requestAnimationFrame(() => {
        fitRaf = 0;
        // Read the container, never the grid: after shrinking, the grid's own
        // width is the shrunk size and the grid could never grow back.
        const avail = root.clientWidth || grid.clientWidth || 0;
        if (!avail) return;
        const computed = Math.max(6, Math.min(cell, Math.floor((avail - (weekCount - 1) * gap) / weekCount)));
        grid.style.gridTemplateRows = `repeat(7, ${toREM(computed)})`;
        [...grid.children].forEach((c) => {
          c.style.width = toREM(computed);
          c.style.height = toREM(computed);
        });
        monthLabels.forEach(({ el, week }) => {
          el.style.left = toREM(week * (computed + gap));
        });
      });
    };
    fitCells();

    nodes.push(grid);

    if (current.showLegend) {
      const steps = [0, 0.3, 0.5, 0.75, 1].map((s) =>
        WidgetFactory({
          tag: "div",
          width: toREM(cell),
          height: toREM(cell),
          borderRadius: toREM(3),
          backgroundColor: s === 0 ? colors.primaryBg : /^#[0-9a-f]{6}$/i.test(current.color) ? `${current.color}${Math.round(s * 255).toString(16).padStart(2, "0")}` : current.color,
        }));
      const legend = Row({
        alignItems: "center",
        gap: 4,
        // Under the grid, not pinned to the far right of the page: the root
        // is 100% wide while the grid is as wide as its cells.
        alignSelf: "flex-start",
        children: [
          Text({ text: "Menos", size: 12, color: colors.textSecondary }),
          ...steps,
          Text({ text: "Más", size: 12, color: colors.textSecondary }),
        ],
      });
      legend.setAttribute("data-fb-legend", "");
      nodes.push(legend);
    }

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
  // One shared ResizeObserver for the widget's whole life, released on unmount:
  // the old per-paint `new ResizeObserver().observe(root)` leaked one observer
  // for every repaint and was never disconnected.
  const stopWatchingResize = watchResize(root, () => {
    if (fitCells) fitCells();
  });
  root.onUnmount(() => {
    stopWatchingResize();
    if (fitRaf) {
      cancelAnimationFrame(fitRaf);
      fitRaf = 0;
    }
  });
  paint();

  composeUpdate(root, ["data", "color", "cellSize", "weeks", "endDate", "firstDayOfWeek", "locale", "showMonthLabels", "showLegend", "onSelect", "label"], (next) => {
    if (next.data !== undefined) current.values = normalizeData(next.data);
    if (next.color !== undefined) current.color = next.color;
    if (next.cellSize !== undefined) cell = Math.max(4, Number(next.cellSize) || 13);
    if (next.weeks !== undefined) weekCount = Math.max(1, Math.floor(Number(next.weeks)) || 26);
    if (next.endDate !== undefined) { const p = parseISODate(next.endDate); if (p) end = p; }
    if (next.firstDayOfWeek !== undefined) firstDow = ((Number(next.firstDayOfWeek) || 0) + 7) % 7;
    if (next.locale !== undefined && next.locale) loc = next.locale;
    if (next.showMonthLabels !== undefined) current.showMonthLabels = Boolean(next.showMonthLabels);
    if (next.showLegend !== undefined) current.showLegend = Boolean(next.showLegend);
    if (next.onSelect !== undefined) selectHandler = next.onSelect;
    if (next.label !== undefined) label = next.label;
    paint();
  });

  return root;
};

export default Heatmap;
