/**
 * @file Chart.js
 * @description A canvas-based chart widget supporting bar, line, area, and
 * candlestick chart types. Features smooth Bézier curves, gradient fills,
 * configurable grid/axis rendering, and automatic resizing via ResizeObserver.
 * Candlestick charts support horizontal scrolling when the data set is wider
 * than the container.
 */

import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { composeUpdate } from "../utils/composeUpdate.js";

/**
 * The step a Y axis labels in: a round number whose mantissa is 1, 2 or 5.
 *
 * Reading the axis off the padded range divided into five — what this did before —
 * puts the labels wherever the data happens to end: a `[6, 21]` series wrote
 * `0, 4, 8, 13, 17, 21`, whose steps are 4, 4, 5, 4, 4. Equal gridline spacing with
 * unequal labelled steps reads as a rounding bug even when nothing is rounding, and
 * it makes the top label disagree with the line it sits on.
 *
 * @param {number} rough - The step the desired number of lines implies.
 * @returns {number} The nearest round step at or above it.
 */
/** Tooltip text for a point: series (when named), category and value. */
const pointText = (seriesLabel, label, value) => {
  const parts = [];
  if (seriesLabel) parts.push(String(seriesLabel));
  if (label) parts.push(String(label));
  parts.push(String(value));
  return parts.join(" · ");
};

const niceStep = (rough) => {
  if (!(rough > 0)) return 1;
  const exponent = Math.pow(10, Math.floor(Math.log10(rough)));
  const mantissa = rough / exponent;
  const nice = mantissa <= 1 ? 1 : mantissa <= 2 ? 2 : mantissa <= 5 ? 5 : 10;
  return nice * exponent;
};

/**
 * How many decimals a step needs to be written honestly: a 0.5 step labelled as
 * `0` and `1` describes neither of its lines.
 *
 * @param {number} step
 * @returns {number}
 */
const stepDecimals = (step) =>
  Math.max(0, Math.min(6, - Math.floor(Math.log10(step))));

/**
 * Creates a Chart widget rendered on an HTML5 `<canvas>` element.
 *
 * @param {Object} props - Configuration for the chart.
 * @param {'candle'|'bar'|'line'|'area'|'scatter'|'step'} [props.type] - Chart type to render (inferred from the data shape when omitted).
 * @param {Array} [props.data=[]] - Dataset.
 *   - For 'bar', 'line', 'area', 'scatter', 'step': an array of numbers.
 *   - For 'candle': an array of `{open, high, low, close}` objects, or 4-element arrays `[open, high, low, close]`.
 * @param {Array<{data: number[], color?: string, type?: 'bar'|'line'|'area'|'scatter'|'step', label?: string, smooth?: boolean}>} [props.series=[]]
 *   Several series drawn on one shared scale; each one has its own color,
 *   type and legend label. When set, it takes over from `data`/`type`.
 * @param {string[]} [props.labels=[]] - X-axis labels, one per data point.
 * @param {number|string} [props.width='100%'] - Container width (CSS value or pixel number).
 * @param {number} [props.height=400] - Container height in pixels.
 * @param {string} [props.bgColor=colors.surface] - Background color of the chart container.
 * @param {Object} [props.padding={top:20,right:50,bottom:50,left:50}] - Canvas padding in pixels. Can also be a single number.
 * @param {number} [props.candleWidth=8] - Width of each candlestick body in pixels.
 * @param {number} [props.candleSpacing=2] - Gap between consecutive candlesticks in pixels.
 * @param {string} [props.barColor=colors.primary] - Fill color for bar chart bars.
 * @param {number} [props.barRadius=4] - Top corner radius of each bar (0 for square bars).
 * @param {string} [props.lineColor=colors.primary] - Stroke color for line/area charts.
 * @param {string} [props.areaColor] - Fill color for the area under line charts (default: primary at 25% opacity).
 * @param {boolean} [props.smooth=false] - When true, line/area charts use quadratic Bézier curves instead of straight segments.
 * @param {boolean} [props.areaGradient=false] - When true, the area fill uses a vertical gradient instead of a flat color.
 * @param {string[]|null} [props.areaGradientColors=null] - Two-element color array `[bottomColor, topColor]` for the gradient. Defaults to `[lineColor, transparent]`.
 * @param {string} [props.candleUpColor=colors.success] - Candlestick body color for bullish (close ≥ open) candles.
 * @param {string} [props.candleDownColor=colors.danger] - Candlestick body color for bearish (close < open) candles.
 * @param {string} [props.axisColor=colors.border] - Color of the axis lines and grid lines.
 * @param {string} [props.textColor=colors.textSecondary] - Color of axis labels.
 * @param {string} [props.yAxisColor=colors.primary] - Color of the Y-axis value labels.
 * @param {boolean} [props.showGrid=true] - Whether to render horizontal grid lines.
 * @param {boolean} [props.showLabels=true] - Whether to render X-axis labels below each data point.
 * @param {boolean} [props.showValues=false] - Whether to render the raw value above each data point.
 * @param {number} [props.borderRadius=8] - Corner radius of the chart container in pixels.
 * @param {boolean} [props.showLegend=true] - Draw the legend of named series.
 * @param {string|null} [props.emptyText="No data"] - Message painted when there is no data; null paints nothing.
 * @param {boolean} [props.showPoints=true] - Draw the dots on line/area/step series (scatter always draws them).
 * @param {string|null} [props.label=null] - Accessible name; without one the chart is decorative.
 * @param {(point: {index: number, value: number, label: string|null, seriesIndex: number, seriesLabel: string|null, x: number, y: number, text: string}) => void} [props.onPointClick] - Called when a point/bar is clicked.
 * @param {(point: Object|null) => void} [props.onPointHover] - Called when the hovered point changes (null when the pointer leaves).
 * @param {string[]} [props.defaultColors] - Palette for unnamed/uncolored series (shadcn-style chart-1..n).
 * @returns {HTMLElement} The chart container element, augmented with `updateData` and `redraw` methods.
 */
import { toREM } from "../utils/units.js";
import { watchResize } from "../utils/resizeWatcher.js";

export const Chart = (props = {}) => {
  let {
    type,
    data = [],
    series = [],
    labels = [],
    width = "100%",
    height = 400,
    bgColor = colors.surface,
    padding = { top: 20, right: 50, bottom: 50, left: 50 },
    candleWidth = 8,
    candleSpacing = 2,
    barColor = colors.primary,
    barRadius = 4,
    lineColor = colors.primary,
    areaColor = `${colors.primary}40`,
    // Smooth curves and gradient fill options
    smooth = false,
    areaGradient = false,
    areaGradientColors = null,
    candleUpColor = colors.success,
    candleDownColor = colors.danger,
    axisColor = colors.border,
    textColor = colors.textSecondary,
    yAxisColor = colors.primary,
    showGrid = true,
    showLabels = true,
    showValues = false,
    showTooltip = true,
    animated = true,
    borderRadius = 8,
    showLegend = true,
    emptyText = "No data",
    showPoints = true,
    label = null,
    onPointClick = null,
    onPointHover = null,
    defaultColors,
    ...rest
  } = props;

  // Own copies: updateData replaces these bindings, never the caller's arrays.
  data = [...data];
  labels = [...labels];

  // FIX [CHART-2]: returning null for empty data prevents updateData() from
  // ever working — the container doesn't exist. Render an empty canvas instead.
  // if (!data.length) return null;

  // A multi-series chart is the same drawing engine repeated on one scale: the
  // `series` prop is the list, and `data` stays the single-series shorthand.
  let currentSeries = (Array.isArray(series) ? series : []).filter(Boolean);
  // No explicit type: infer from the data shape. Plain numbers used to fall
  // into "candle" (the old default) and render as NaN coordinates — blank.
  if (type === undefined) {
    const sample = (Array.isArray(data) && data.length ? data[0] : null)
      ?? (Array.isArray(series) && series[0]?.data?.[0]) ?? null;
    type = sample && typeof sample === "object" && "open" in sample ? "candle" : sample != null && typeof sample === "object" ? "line" : "bar";
  }
  let canvasRef = null;
  let context = null;
  let scrollContainerRef = null;
  // Hover targets from the last paint ({x, y, halfBand, text}) and the
  // draw-in animation scale (1 = settled).
  let hoverPoints = [];
  let animScale = 1;
  let animRaf = 0;
  let tooltipEl = null;
  let isCandle = type === "candle";
  let dynamicCandleWidth = candleWidth;
  let dynamicCandleSpacing = candleSpacing;
  let useFixedWidth = true;
  let currentShowLegend = Boolean(showLegend);
  let currentEmptyText = emptyText;
  let currentShowPoints = Boolean(showPoints);
  let currentLabel = label;
  let currentOnPointClick = onPointClick;
  let currentOnPointHover = onPointHover;
  let lastHoverPoint = null;
  // shadcn-style chart-1..n palette: multi-series charts stay distinguishable
  // when the caller did not name a color for each one.
  const fallbackPalette = () => [
    colors.chart1, colors.chart2, colors.chart3, colors.chart4, colors.chart5,
  ];
  let defaultPalette =
    Array.isArray(defaultColors) && defaultColors.length ? [...defaultColors] : fallbackPalette();

  /**
   * Normalises the `padding` prop into a consistent `{top, right, bottom, left}` object.
   * Accepts either a single number (applied to all sides) or a partial object.
   *
   * @returns {{top: number, right: number, bottom: number, left: number}}
   */
  const normalizePadding = () => {
    if (typeof padding === "number") {
      return { top: padding, right: padding, bottom: padding, left: padding };
    }
    return { top: 20, right: 50, bottom: 50, left: 50, ...padding };
  };

  let pad = normalizePadding();

  /**
   * Normalises the candle data so that every entry is a `{open, high, low, close}` object,
   * regardless of whether the caller passed 4-element arrays or plain objects.
   *
   * @returns {{open: number, high: number, low: number, close: number}[]}
   */
  const normalizeCandleData = () => {
    return data.map((item) => {
      if (Array.isArray(item)) {
        return { open: item[0], high: item[1], low: item[2], close: item[3] };
      }
      // A null/garbage entry used to crash drawCandle on item.close; it now
      // draws as a flat candle at zero instead of taking the chart down.
      return item && typeof item === "object"
        ? item
        : { open: 0, high: 0, low: 0, close: 0 };
    });
  };

  /**
   * Computes the minimum and maximum values across the dataset, adding 10%
   * padding on each side so data points are never flush against the edges.
   *
   * @returns {{maxValue: number, minValue: number}}
   */
  const getMinMaxValues = () => {
    let minVal, maxVal;
    // One pass, finite values only: Math.max(...[]) on empty data gave
    // -Infinity/Infinity (NaN grid labels), one NaN poisoned the whole scale,
    // and spreading a long series blew the argument limit.
    const scan = (vals) => {
      let lo = Infinity;
      let hi = - Infinity;
      for (const v of vals) {
        if (Number.isFinite(v)) {
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
      }
      return Number.isFinite(lo) ? { lo, hi } : null;
    };
    if (type === "candle" && !currentSeries.length) {
      const candleData = normalizeCandleData();
      const found = scan(candleData.flatMap((d) => [Number(d.high), Number(d.low)]));
      if (!found) return { maxValue: 1, minValue: 0 };
      maxVal = found.hi;
      minVal = found.lo;
    } else {
      // One scale for every series: two lines drawn on their own scales cross
      // where the data does not.
      const values = currentSeries.length
        ? currentSeries.flatMap((entry) => (Array.isArray(entry.data) ? entry.data : [])).map(Number)
        : data.map(Number);
      const found = scan(values);
      if (!found) return { maxValue: 1, minValue: 0 };
      maxVal = found.hi;
      minVal = found.lo;
    }
    // Bars are measured from zero: if the scale started at the smallest
    // value instead, `getYPosition(0)` fell below the axis and every bar
    // ran past the baseline to the canvas edge, so the bottom label (6)
    // did not describe where the bars started.
    if (type === "bar" || currentSeries.some((entry) => (entry.type || type) === "bar")) {
      maxVal = Math.max(0, maxVal);
      minVal = Math.min(0, minVal);
      const barRange = maxVal - minVal || 1;
      return {
        maxValue: maxVal + (maxVal > 0 ? barRange * 0.1 : 0),
        minValue: minVal - (minVal < 0 ? barRange * 0.1 : 0),
      };
    }
    const range = maxVal - minVal;
    // A flat series has range 0: padding by 10% of nothing left max === min,
    // so getYPosition pinned every point to the bottom axis.
    const paddingRange = range > 0 ? range * 0.1 : Math.abs(maxVal) * 0.1 || 1;
    return {
      maxValue: maxVal + paddingRange,
      // Do NOT clamp to 0. With all-negative data that inverts the range
      // (min > max) and every point is drawn far outside the canvas, so the
      // chart looks empty and the axis labels run from 0 to a negative max.
      minValue: minVal - paddingRange,
    };
  };

  /**
   * Converts a data value to a Y pixel coordinate on the canvas.
   *
   * @param {number} value - The data value to convert.
   * @param {number} minValue - Minimum value in the visible range.
   * @param {number} maxValue - Maximum value in the visible range.
   * @param {number} chartHeight - Total canvas height in pixels.
   * @returns {number} The Y coordinate in canvas space.
   */
  const getYPosition = (value, minValue, maxValue, chartHeight) => {
    const range = maxValue - minValue;
    if (range === 0) return chartHeight - pad.bottom;
    const ratio = (value - minValue) / range;
    return (
      chartHeight - pad.bottom - ratio * (chartHeight - pad.top - pad.bottom)
    );
  };

  /**
   * Draws a bar chart onto the canvas context.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} canvasWidth
   * @param {number} chartHeight
   * @param {number} maxValue
   * @param {number} minValue
   */
  // X-axis labels sit level (never rotated): the old -0.3rad tilt read as a
  // printing error under every chart. The stride thinning above already
  // budgets ~56 units per label, so horizontal text fits; the centre is
  // clamped into the canvas so the first/last label never spills off-edge.
  const drawXLabel = (ctx, text, cx, canvasWidth, chartHeight) => {
    ctx.fillStyle = textColor;
    ctx.font = "11px sans-serif";
    ctx.textAlign = "center";
    const w = ctx.measureText(String(text)).width;
    const lx = canvasWidth > w ? Math.max(w / 2, Math.min(cx, canvasWidth - w / 2)) : canvasWidth / 2;
    ctx.fillText(String(text), lx, chartHeight - pad.bottom + 18);
  };

  const drawBar = (ctx, canvasWidth, chartHeight, maxValue, minValue, values = data, color = barColor, drawSpec = {}) => {
    const availableWidth = canvasWidth - pad.left - pad.right;
    const labelStride = Math.max(1, Math.ceil(values.length / Math.max(2, Math.floor(availableWidth / 56))));
    const bandWidth = availableWidth / values.length;
    // 70/30 left a gap 43% as wide as the bar; on a wide chart the columns
    // read as unrelated blocks instead of one series.
    const barWidth = bandWidth * 0.8;
    const barSpacing = bandWidth - barWidth;

    values.forEach((value, index) => {
      const x = pad.left + index * (barWidth + barSpacing) + barSpacing / 2;
      const y = getYPosition(value * animScale, minValue, maxValue, chartHeight);
      const baselineY = getYPosition(0, minValue, maxValue, chartHeight);
      const barHeight = Math.abs(y - baselineY);
      hoverPoints.push({
        x: x + barWidth / 2,
        y: getYPosition(value, minValue, maxValue, chartHeight),
        halfBand: bandWidth / 2,
        text: pointText(drawSpec.seriesLabel, labels[index], value),
        index,
        value,
        label: labels[index] ?? null,
        seriesIndex: drawSpec.seriesIndex ?? -1,
        seriesLabel: drawSpec.seriesLabel ?? null,
      });

      ctx.fillStyle = color;
      {
        const radius = Math.min(Math.max(0, Number(barRadius) || 0), barWidth / 2, barHeight / 2);
        if (radius > 0 && typeof ctx.roundRect === "function") {
          ctx.beginPath();
          ctx.roundRect(
            x,
            Math.min(y, baselineY),
            barWidth,
            barHeight,
            value >= 0 ? [radius, radius, 0, 0] : [0, 0, radius, radius],
          );
          ctx.fill();
        } else {
          ctx.fillRect(x, Math.min(y, baselineY), barWidth, barHeight);
        }
      }

      // FIX [CHART-2]: `showValues` was gated on `labels[index]` — so values
      // were never drawn when no labels array was provided. Show values
      // independently of labels.
      if (showValues) {
        ctx.fillStyle = textColor;
        ctx.font = "11px sans-serif";
        // A negative bar hangs below the baseline, so its value belongs under
        // the tip, not above it (inside the bar).
        ctx.fillText(value, x + barWidth / 2 - 5, value >= 0 ? y - 2 : y + 14);
      }
      // Bars are data points too: `showLabels` used to be ignored here
      // unless `showValues` was on, so the documented default drew no
      // x-axis labels at all.
      if (showLabels && labels[index] && index % labelStride === 0) {
        drawXLabel(ctx, labels[index], x + barWidth / 2, canvasWidth, chartHeight);
      }
    });
  };

  /**
   * Draws a line or area chart onto the canvas context.
   * Uses quadratic Bézier midpoints to produce smooth curves when `smooth` is true.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} canvasWidth
   * @param {number} chartHeight
   * @param {number} maxValue
   * @param {number} minValue
   * @param {boolean} [isArea=false] - When true, fills the area below the line.
   */
  const drawLine = (
    ctx,
    canvasWidth,
    chartHeight,
    maxValue,
    minValue,
    isArea = false,
    values = data,
    drawSpec = {},
  ) => {
    // Read as properties, not destructured: these are drawing options, not
    // props, and a destructuring pattern reads as a widget prop to the audit.
    const color = drawSpec.color ?? lineColor;
    const curve = drawSpec.smooth ?? smooth;
    const isStep = Boolean(drawSpec.step);
    const lineWidth =
      Number.isFinite(Number(drawSpec.lineWidth)) && Number(drawSpec.lineWidth) > 0
        ? Number(drawSpec.lineWidth)
        : 2;
    const lineDash = Array.isArray(drawSpec.lineDash) ? drawSpec.lineDash : null;
    const areaFill = drawSpec.areaColor ?? areaColor;
    const gradient = drawSpec.gradient ?? areaGradient;
    const gradientColors = drawSpec.areaGradientColors ?? areaGradientColors;
    const availableWidth = canvasWidth - pad.left - pad.right;
    // One point divides by (length - 1) = 0, putting x at NaN and losing the
    // point entirely; a lone point sits at the left edge instead.
    const step = values.length > 1 ? availableWidth / (values.length - 1) : 0;
    const points = [];
    // The draw-in grows the line from the bottom axis. Scaling the raw value
    // toward 0 instead started an all-negative series above the canvas (0 is
    // past its maximum) and a positive one from far below its own range.
    const baselineY = chartHeight - pad.bottom;

    values.forEach((value, index) => {
      const x = pad.left + index * step;
      const settledY = getYPosition(value, minValue, maxValue, chartHeight);
      const y = baselineY + (settledY - baselineY) * animScale;
      points.push({ x, y, value, label: labels[index] });
      hoverPoints.push({
        x,
        y: getYPosition(value, minValue, maxValue, chartHeight),
        halfBand: Math.max(8, step / 2),
        text: pointText(drawSpec.seriesLabel, labels[index], value),
        index,
        value,
        label: labels[index] ?? null,
        seriesIndex: drawSpec.seriesIndex ?? -1,
        seriesLabel: drawSpec.seriesLabel ?? null,
      });
    });

    if (points.length === 1) {
      // A single point is still a reading: draw its dot, value and label
      // instead of returning before any of them is painted.
      const point = points[0];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 2, 0, 2 * Math.PI);
      ctx.fill();
      if (showValues) {
        ctx.fillStyle = textColor;
        ctx.font = "11px sans-serif";
        ctx.fillText(point.value, point.x - 5, point.y - 4);
      }
      if (showLabels && point.label) {
        drawXLabel(ctx, point.label, point.x, canvasWidth, chartHeight);
      }
      return;
    }
    if (points.length < 2) return;

    // Fill the area under the line when rendering an area chart
    if (isArea) {
      // Build a gradient or flat fill depending on configuration
      let fillStyle = areaFill;
      if (gradient) {
        let grad;
        if (gradientColors && gradientColors.length >= 2) {
          // Caller-supplied two-color gradient (bottom → top)
          grad = ctx.createLinearGradient(
            0,
            chartHeight - pad.bottom,
            0,
            pad.top,
          );
          grad.addColorStop(0, gradientColors[0]);
          grad.addColorStop(1, gradientColors[1]);
        } else {
          // Default gradient: solid lineColor at bottom, transparent at top
          grad = ctx.createLinearGradient(
            0,
            chartHeight - pad.bottom,
            0,
            pad.top,
          );
          grad.addColorStop(0, color);
          grad.addColorStop(1, "transparent");
        }
        fillStyle = grad;
      }
      ctx.beginPath();
      if (curve && !isStep) {
        // Smooth area: trace through midpoints, then close back to the baseline
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 0; i < points.length - 1; i++) {
          const xc = (points[i].x + points[i + 1].x) / 2;
          const yc = (points[i].y + points[i + 1].y) / 2;
          ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
        }
        ctx.quadraticCurveTo(
          points[points.length - 2].x,
          points[points.length - 2].y,
          points[points.length - 1].x,
          points[points.length - 1].y,
        );
        ctx.lineTo(points[points.length - 1].x, chartHeight - pad.bottom);
        ctx.lineTo(points[0].x, chartHeight - pad.bottom);
        ctx.fillStyle = fillStyle;
        ctx.fill();
      } else {
        // Straight or step area
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
          if (isStep) ctx.lineTo(points[i].x, points[i - 1].y);
          ctx.lineTo(points[i].x, points[i].y);
        }
        ctx.lineTo(points[points.length - 1].x, chartHeight - pad.bottom);
        ctx.lineTo(points[0].x, chartHeight - pad.bottom);
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
    }

    // Draw the line stroke on top of (or without) the fill
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    if (curve && !isStep) {
      for (let i = 0; i < points.length - 1; i++) {
        const xc = (points[i].x + points[i + 1].x) / 2;
        const yc = (points[i].y + points[i + 1].y) / 2;
        ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
      }
      ctx.quadraticCurveTo(
        points[points.length - 2].x,
        points[points.length - 2].y,
        points[points.length - 1].x,
        points[points.length - 1].y,
      );
    } else {
      for (let i = 1; i < points.length; i++) {
        if (isStep) ctx.lineTo(points[i].x, points[i - 1].y);
        ctx.lineTo(points[i].x, points[i].y);
      }
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    if (lineDash && lineDash.length) ctx.setLineDash(lineDash);
    ctx.stroke();
    if (lineDash && lineDash.length) ctx.setLineDash([]);

    // Draw small circles at each data point and optional labels
    const labelStride = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor((canvasWidth - pad.left - pad.right) / 56))));
    points.forEach((point, index) => {
      if (currentShowPoints) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(point.x, point.y, 2, 0, 2 * Math.PI);
        ctx.fill();
      }

      if (showValues) {
        ctx.fillStyle = textColor;
        ctx.font = "11px sans-serif";
        ctx.fillText(point.value, point.x - 5, point.y - 4);
      }
      if (showLabels && point.label && index % labelStride === 0) {
        drawXLabel(ctx, point.label, point.x, canvasWidth, chartHeight);
      }
    });
  };

  /**
   * Draws a scatter chart: one dot per finite value on the same axes as the
   * line chart, with the same hover targets.
   */
  const drawScatter = (ctx, canvasWidth, chartHeight, maxValue, minValue, values = data, drawSpec = {}) => {
    const ink = drawSpec.color ?? lineColor;
    const availableWidth = canvasWidth - pad.left - pad.right;
    const step = values.length > 1 ? availableWidth / (values.length - 1) : 0;
    const labelStride = Math.max(1, Math.ceil(values.length / Math.max(2, Math.floor(availableWidth / 56))));
    const baselineY = chartHeight - pad.bottom;
    values.forEach((value, index) => {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) return;
      const x = pad.left + index * step;
      const settledY = getYPosition(numeric, minValue, maxValue, chartHeight);
      const y = baselineY + (settledY - baselineY) * animScale;
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, 2 * Math.PI);
      ctx.fillStyle = ink;
      ctx.fill();
      ctx.strokeStyle = bgColor;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      hoverPoints.push({
        x,
        y: settledY,
        halfBand: Math.max(8, step / 2),
        text: pointText(drawSpec.seriesLabel, labels[index], numeric),
        index,
        value: numeric,
        label: labels[index] ?? null,
        seriesIndex: drawSpec.seriesIndex ?? -1,
        seriesLabel: drawSpec.seriesLabel ?? null,
      });
      if (showValues) {
        ctx.fillStyle = textColor;
        ctx.font = "11px sans-serif";
        ctx.fillText(numeric, x - 5, y - 8);
      }
      if (showLabels && labels[index] && index % labelStride === 0) {
        drawXLabel(ctx, labels[index], x, canvasWidth, chartHeight);
      }
    });
  };

  /**
   * Draws a candlestick chart onto the canvas context.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} chartHeight
   * @param {number} maxValue
   * @param {number} minValue
   * @param {number} candleW - Width of each candle body in pixels.
   * @param {number} candleSp - Spacing between candles in pixels.
   */
  const drawCandle = (
    ctx,
    chartHeight,
    maxValue,
    minValue,
    candleW,
    candleSp,
  ) => {
    const candleData = normalizeCandleData();
    const labelStride = Math.max(1, Math.ceil(candleData.length / Math.max(2, Math.floor(((canvasRef?.width || 360) - pad.left - pad.right) / 56))));
    const step = candleW + candleSp;
    const startX = pad.left;

    candleData.forEach((item, index) => {
      const isUp = item.close >= item.open;
      const color = isUp ? candleUpColor : candleDownColor;
      const x = startX + index * step;
      const highY = getYPosition(item.high, minValue, maxValue, chartHeight);
      const lowY = getYPosition(item.low, minValue, maxValue, chartHeight);
      const openY = getYPosition(item.open, minValue, maxValue, chartHeight);
      const closeY = getYPosition(item.close, minValue, maxValue, chartHeight);

      // Wick (high–low line through the center of the candle)
      ctx.beginPath();
      ctx.moveTo(x + candleW / 2, highY);
      ctx.lineTo(x + candleW / 2, lowY);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Candle body (open–close rectangle); minimum 1 px tall for doji candles
      const bodyTop = Math.min(openY, closeY);
      const bodyHeight = Math.max(1, Math.abs(closeY - openY));
      ctx.fillStyle = color;
      ctx.fillRect(x, bodyTop, candleW, bodyHeight);
      hoverPoints.push({
        x: x + candleW / 2,
        y: bodyTop,
        halfBand: Math.max(8, step / 2),
        text: `${labels[index] ? `${labels[index]} · ` : ""}O ${item.open} · H ${item.high} · L ${item.low} · C ${item.close}`,
        index,
        value: item.close,
        label: labels[index] ?? null,
        seriesIndex: -1,
        seriesLabel: null,
      });

      if (showLabels && labels[index] && index % labelStride === 0) {
        drawXLabel(ctx, labels[index], x + candleW / 2, canvasRef?.width || 360, chartHeight);
      }
    });
  };

  /**
   * Draws horizontal grid lines and Y-axis value labels.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} canvasWidth
   * @param {number} chartHeight
   * @param {number} maxValue
   * @param {number} minValue
   */
  const drawGrid = (ctx, canvasWidth, chartHeight, maxValue, minValue) => {
    if (!showGrid) return;

    ctx.strokeStyle = axisColor;
    ctx.lineWidth = 0.5;

    // Lines sit on round values inside the plotted range, not on fifths of it.
    const range = maxValue - minValue;
    const step = niceStep(range / 5);
    const decimals = stepDecimals(step);
    const first = Math.ceil(minValue / step) * step;
    const lines = range > 0 ? Math.floor((maxValue - first) / step) : 0;

    for (let i = 0; i <= lines; i++) {
      const value = first + i * step;
      const y = getYPosition(value, minValue, maxValue, chartHeight);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(canvasWidth - pad.right, y);
      ctx.stroke();

      // A step of 0.5 needs one decimal; a step of 5 needs none. Writing `-0` for
      // a value that is zero by rounding reads as a negative axis.
      const label = Math.abs(value) < step / 100 ? 0 : value.toFixed(decimals);
      ctx.fillStyle = yAxisColor;
      ctx.font = "11px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(label, pad.left - 5, y + 3);
    }
  };

  /**
   * Draws the X and Y axis lines.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} canvasWidth
   * @param {number} chartHeight
   */
  const drawAxis = (ctx, canvasWidth, chartHeight) => {
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, chartHeight - pad.bottom);
    ctx.lineTo(canvasWidth - pad.right, chartHeight - pad.bottom);
    ctx.strokeStyle = axisColor;
    ctx.lineWidth = 1;
    ctx.stroke();
  };

  /**
   * Full redraw cycle: clears the canvas, recomputes sizes, and paints all layers.
   * Triggered by ResizeObserver, window resize, and data updates.
   */
  const draw = () => {
    if (!canvasRef || !context || !scrollContainerRef) return;
    // Hover targets are rebuilt by this paint; a tooltip aimed at the old
    // geometry would point at empty space after a resize or data change.
    hoverPoints = [];
    if (tooltipEl) tooltipEl.style.display = "none";

    const containerRect =
      scrollContainerRef.parentElement.getBoundingClientRect();
    const chartHeight = scrollContainerRef.clientHeight || containerRect.height;
    const containerWidth = containerRect.width;

    if (isCandle) {
      // For candlestick charts: if the data fits inside the container, distribute
      // candles evenly; otherwise use fixed sizes and enable horizontal scrolling
      const fixedTotalWidth =
        pad.left + data.length * (candleWidth + candleSpacing) + pad.right;

      if (fixedTotalWidth <= containerWidth) {
        useFixedWidth = false;
        const availableWidth = containerWidth - pad.left - pad.right;
        const totalSpacing = (data.length - 1) * candleSpacing;
        let newCandleWidth = (availableWidth - totalSpacing) / Math.max(1, data.length);
        newCandleWidth = Math.max(2, newCandleWidth);
        dynamicCandleWidth = newCandleWidth;
        dynamicCandleSpacing = candleSpacing;

        canvasRef.width = containerWidth;
        canvasRef.style.width = "100%";
      } else {
        useFixedWidth = true;
        dynamicCandleWidth = candleWidth;
        dynamicCandleSpacing = candleSpacing;
        const totalFixed =
          pad.left + data.length * (candleWidth + candleSpacing) + pad.right;
        canvasRef.width = totalFixed;
        canvasRef.style.width = `${totalFixed}px`;
      }
    } else {
      canvasRef.width = containerWidth;
      canvasRef.style.width = "100%";
    }

    canvasRef.height = chartHeight;
    canvasRef.style.height = `${chartHeight}px`;

    context.clearRect(0, 0, canvasRef.width, chartHeight);

    const canvasWidth = canvasRef.width;
    const hasSeriesData = currentSeries.some(
      (entry) => Array.isArray(entry.data) && entry.data.length > 0,
    );
    const hasFlatData = isCandle ? normalizeCandleData().length > 0 : data.length > 0;
    if (!hasSeriesData && !hasFlatData && currentEmptyText) {
      context.fillStyle = textColor;
      context.font = "13px sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(String(currentEmptyText), canvasWidth / 2, chartHeight / 2);
      if (tooltipEl) tooltipEl.style.display = "none";
      return;
    }

    const { maxValue, minValue } = getMinMaxValues();

    drawGrid(context, canvasWidth, chartHeight, maxValue, minValue);
    drawAxis(context, canvasWidth, chartHeight);

    const kindOf = (entry) => entry.type || (type === "candle" ? "line" : type);
    const inkOf = (entry, kind, index) =>
      entry.color ||
      (currentSeries.length > 1
        ? defaultPalette[index % defaultPalette.length]
        : kind === "bar"
          ? barColor
          : lineColor);

    if (currentSeries.length) {
      // Areas first, then bars, then lines/dots: the thin strokes stay on top.
      const rank = (kind) => (kind === "area" ? 0 : kind === "bar" ? 1 : 2);
      currentSeries
        .map((entry, index) => {
          const kind = kindOf(entry);
          return { entry, index, kind, ink: inkOf(entry, kind, index), rank: rank(kind) };
        })
        .sort((a, b) => a.rank - b.rank)
        .forEach(({ entry, index, kind, ink }) => {
          const seriesLabel = entry.label ?? null;
          if (kind === "bar") {
            drawBar(context, canvasWidth, chartHeight, maxValue, minValue, entry.data, ink, {
              seriesIndex: index,
              seriesLabel,
            });
          } else if (kind === "scatter") {
            drawScatter(context, canvasWidth, chartHeight, maxValue, minValue, entry.data, {
              color: ink,
              seriesIndex: index,
              seriesLabel,
            });
          } else {
            drawLine(context, canvasWidth, chartHeight, maxValue, minValue, kind === "area", entry.data, {
              color: ink,
              smooth: entry.smooth ?? smooth,
              areaColor: entry.areaColor || `${ink}40`,
              gradient: entry.areaGradient ?? areaGradient,
              areaGradientColors: entry.areaGradientColors ?? areaGradientColors,
              step: kind === "step",
              lineWidth: entry.lineWidth,
              lineDash: entry.lineDash,
              seriesIndex: index,
              seriesLabel,
            });
          }
        });
    } else if (type === "bar") {
      drawBar(context, canvasWidth, chartHeight, maxValue, minValue);
    } else if (type === "line") {
      drawLine(context, canvasWidth, chartHeight, maxValue, minValue, false);
    } else if (type === "area") {
      drawLine(context, canvasWidth, chartHeight, maxValue, minValue, true);
    } else if (type === "step") {
      drawLine(context, canvasWidth, chartHeight, maxValue, minValue, false, data, { step: true });
    } else if (type === "scatter") {
      drawScatter(context, canvasWidth, chartHeight, maxValue, minValue);
    } else if (type === "candle") {
      drawCandle(
        context,
        chartHeight,
        maxValue,
        minValue,
        dynamicCandleWidth,
        dynamicCandleSpacing,
      );
    }
  };

  // ========== DOM CONSTRUCTION ==========

  const container = WidgetFactory({
    widgetName: "Chart",
    width: toREM(width),
    height: toREM(height),
    backgroundColor: bgColor,
    borderRadius:
      toREM(borderRadius),
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    ...rest,
  });

  // Inner scrollable layer — only relevant for candlestick overflow
  const scrollContainer = WidgetFactory({
    tag: "div",
    flex: 1,
    overflow: isCandle && useFixedWidth ? "auto" : "hidden",
    position: "relative",
  });
  scrollContainerRef = scrollContainer;

  const canvas = document.createElement("canvas");
  canvas.style.display = "block";

  canvasRef = canvas;
  context = canvas.getContext("2d");

  scrollContainer.appendChild(canvas);
  container.appendChild(scrollContainer);

  // Hover tooltip: the nearest painted point names itself under the cursor
  // instead of leaving the reader to guess values off the axis. It lives in
  // the scroll content so it travels with a wide candle chart.
  tooltipEl = WidgetFactory({
    tag: "div",
    position: "absolute",
    display: "none",
    pointerEvents: "none",
    zIndex: 5,
    backgroundColor: colors.surface,
    color: colors.text,
    border: `1px solid ${colors.border}`,
    borderRadius: toREM(8),
    padding: `${toREM(6)} ${toREM(10)}`,
    fontSize: toREM(12),
    fontWeight: "600",
    boxShadow: "0 6px 18px rgba(0,0,0,0.25)",
    whiteSpace: "nowrap",
  });
  scrollContainer.appendChild(tooltipEl);
  const hideTooltip = () => {
    if (tooltipEl) tooltipEl.style.display = "none";
  };
  const nearestHoverPoint = (mx) => {
    let hit = null;
    for (const p of hoverPoints) {
      if (Math.abs(p.x - mx) <= p.halfBand && (!hit || Math.abs(p.x - mx) < Math.abs(hit.x - mx))) hit = p;
    }
    return hit;
  };
  const setHoverPoint = (hit) => {
    if (hit === lastHoverPoint) return;
    lastHoverPoint = hit;
    if (typeof currentOnPointHover === "function") currentOnPointHover(hit);
  };
  canvas.addEventListener("mousemove", (e) => {
    if (animScale < 1) { setHoverPoint(null); hideTooltip(); return; }
    const rect = canvas.getBoundingClientRect();
    const hit = nearestHoverPoint(e.clientX - rect.left);
    setHoverPoint(hit);
    if (!showTooltip || !hit) { hideTooltip(); return; }
    tooltipEl.textContent = hit.text;
    tooltipEl.style.display = "block";
    const tw = tooltipEl.offsetWidth;
    const th = tooltipEl.offsetHeight;
    const cw = canvasRef?.width || rect.width;
    tooltipEl.style.left = `${Math.max(4, Math.min(hit.x - tw / 2, cw - tw - 4))}px`;
    // Clamp both edges: a point near the top clamped down to 4 could still run
    // past the bottom on a short canvas.
    const ch = canvasRef?.height || rect.height;
    tooltipEl.style.top = `${Math.min(Math.max(4, hit.y - th - 10), Math.max(4, ch - th - 4))}px`;
  });
  canvas.addEventListener("mouseleave", () => {
    setHoverPoint(null);
    hideTooltip();
  });
  canvas.addEventListener("click", (e) => {
    if (typeof currentOnPointClick !== "function") return;
    const rect = canvas.getBoundingClientRect();
    const hit = nearestHoverPoint(e.clientX - rect.left);
    if (hit) currentOnPointClick(hit);
  });

  const applyChartLabel = () => {
    if (currentLabel) {
      container.setAttribute("role", "img");
      container.setAttribute("aria-label", String(currentLabel));
      container.removeAttribute("aria-hidden");
    } else {
      container.removeAttribute("role");
      container.removeAttribute("aria-label");
      container.setAttribute("aria-hidden", "true");
    }
  };
  applyChartLabel();

  // A named series without a legend is a color the reader has to guess.
  // Rebuilt on series/type/color changes: a stale construction legend used
  // to survive a series replacement.
  let legendEl = null;
  const buildLegend = () => {
    if (legendEl) {
      legendEl.remove();
      legendEl = null;
    }
    if (!currentShowLegend) return;
    const named = currentSeries.filter((entry) => entry && entry.label);
    if (!named.length) return;
    const legend = WidgetFactory({
      tag: "div",
      display: "flex",
      gap: toREM(12),
      flexWrap: "wrap",
      padding: `${toREM(8)} ${toREM(8)} 0`,
    });
    legend.setAttribute("data-fb-legend", "");
    named.forEach((entry) => {
      const index = currentSeries.indexOf(entry);
      const kind = entry.type || (type === "candle" ? "line" : type);
      const ink =
        entry.color ||
        (currentSeries.length > 1
          ? defaultPalette[index % defaultPalette.length]
          : kind === "bar"
            ? barColor
            : lineColor);
      const item = WidgetFactory({
        tag: "div",
        display: "flex",
        alignItems: "center",
        gap: toREM(6),
        children: [
          WidgetFactory({
            tag: "span",
            width: toREM(8),
            height: toREM(8),
            borderRadius: toREM(4),
            backgroundColor: ink,
          }),
          WidgetFactory({
            tag: "span",
            text: String(entry.label),
            fontSize: toREM(11),
            color: textColor,
          }),
        ],
      });
      item.setAttribute("data-fb-legend-item", "");
      legend.appendChild(item);
    });
    legendEl = legend;
    container.insertBefore(legend, scrollContainer);
  };
  buildLegend();

  // Throttle scroll redraws to ~60 fps
  let drawTimeout;
  const handleScroll = () => {
    if (drawTimeout) clearTimeout(drawTimeout);
    drawTimeout = setTimeout(() => drawWithOverflow(), 16);
  };

  // Always listen: update({type:"candle"}) switches a bar chart to candles at
  // runtime, and a listener added only for a construction-time candle chart
  // would never arrive — the wide canvas then never redraws on scroll.
  scrollContainer.addEventListener("scroll", handleScroll);

  // Automatically redraw when the container is resized (wired to
  // drawWithOverflow below, once it exists).

  /**
   * Updates the scroll container's overflow mode after a draw, since
   * `useFixedWidth` may have changed during the draw call.
   */
  const updateOverflow = () => {
    if (scrollContainerRef && isCandle) {
      const shouldScroll = useFixedWidth;
      scrollContainerRef.style.overflow = shouldScroll ? "auto" : "hidden";
    } else if (scrollContainerRef) {
      // Switching away from candle must not leave the scrollable overflow.
      scrollContainerRef.style.overflow = "hidden";
    }
  };

  const drawWithOverflow = () => {
    draw();
    updateOverflow();
  };

  // A resize may flip a candle chart between fixed-width scrolling and
  // fitting, so it must go through drawWithOverflow, not bare draw().
  const stopWatchingResize = watchResize(scrollContainer, () => drawWithOverflow());

  // Draw-in animation: values grow from the baseline over ~450ms (ease-out)
  // the first time the chart paints and whenever its data is replaced.
  // Readers who asked their OS for reduced motion get the settled chart.
  const reducedMotion = () =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;
  const animateIn = () => {
    if (!animated || reducedMotion()) {
      animScale = 1;
      drawWithOverflow();
      return;
    }
    if (animRaf) cancelAnimationFrame(animRaf);
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / 450);
      animScale = 1 - Math.pow(1 - t, 3);
      drawWithOverflow();
      if (t < 1) {
        animRaf = requestAnimationFrame(step);
      } else {
        animScale = 1;
        animRaf = 0;
        drawWithOverflow();
      }
    };
    animRaf = requestAnimationFrame(step);
  };

  // Throttle window resize redraws to avoid excessive repaints
  let windowResizeTimeout;
  const handleWindowResize = () => {
    if (windowResizeTimeout) clearTimeout(windowResizeTimeout);
    windowResizeTimeout = setTimeout(drawWithOverflow, 50);
  };
  window.addEventListener("resize", handleWindowResize);

  // Defer the initial draw so the container has been laid out by the browser
  const initialDrawTimeout = setTimeout(animateIn, 100);

  // ========== PUBLIC API ==========

  /**
   * Replaces the chart's dataset and redraws.
   *
   * @param {Array} newData - New data array (same format as the original `data` prop).
   * @param {string[]} [newLabels] - New labels array. When provided, replaces the existing labels.
   */
  container.updateData = (newData, newLabels) => {
    // Reassign our own copies: writing into the caller's arrays threw on
    // frozen arrays and silently emptied arrays shared with other holders.
    // Nullish data clears the chart instead of throwing out of update().
    data = [...(newData ?? [])];
    if (currentSeries.length === 1) {
      currentSeries = [{ ...currentSeries[0], data: [...(newData ?? [])] }];
    }
    if (newLabels) {
      labels = [...newLabels];
    }
    animateIn();
  };

  /** Triggers a full redraw without changing the data. */
  container.redraw = drawWithOverflow;

  // The dataset keys are this widget's own state: update({series}) used to
  // land as a junk attribute while the canvas kept the construction data.
  // Routing them here makes update() and updateData() the same operation.
  const CHART_VISUAL_KEYS = [
    "barColor", "barRadius", "lineColor", "areaColor", "candleWidth", "candleSpacing",
    "candleUpColor", "candleDownColor", "axisColor", "textColor", "yAxisColor",
    "showGrid", "showLabels", "showValues", "smooth", "areaGradient",
    "areaGradientColors", "padding", "showTooltip", "animated",
    "showLegend", "emptyText", "showPoints", "label", "onPointClick",
    "onPointHover", "defaultColors",
  ];
  composeUpdate(container, ["data", "labels", "series", "type", ...CHART_VISUAL_KEYS], (next) => {
    let changed = false;
    let legendDirty = false;
    const visualSetters = {
      barColor: (v) => { barColor = v; },
      barRadius: (v) => { barRadius = v; },
      lineColor: (v) => { lineColor = v; },
      areaColor: (v) => { areaColor = v; },
      candleWidth: (v) => { candleWidth = v; },
      candleSpacing: (v) => { candleSpacing = v; },
      candleUpColor: (v) => { candleUpColor = v; },
      candleDownColor: (v) => { candleDownColor = v; },
      axisColor: (v) => { axisColor = v; },
      textColor: (v) => { textColor = v; },
      yAxisColor: (v) => { yAxisColor = v; },
      showGrid: (v) => { showGrid = v; },
      showLabels: (v) => { showLabels = v; },
      showValues: (v) => { showValues = v; },
      showTooltip: (v) => { showTooltip = Boolean(v); if (!showTooltip) hideTooltip(); },
      // Turning animation off mid-flight must also cancel the pending frame:
      // the step loop recomputes animScale every frame and would undo the 1.
      animated: (v) => {
        animated = Boolean(v);
        if (!animated) {
          animScale = 1;
          if (animRaf) cancelAnimationFrame(animRaf);
          animRaf = 0;
        }
      },
      smooth: (v) => { smooth = v; },
      areaGradient: (v) => { areaGradient = v; },
      areaGradientColors: (v) => { areaGradientColors = v; },
      showLegend: (v) => { currentShowLegend = Boolean(v); legendDirty = true; },
      emptyText: (v) => { currentEmptyText = v; },
      showPoints: (v) => { currentShowPoints = Boolean(v); },
      label: (v) => { currentLabel = v; applyChartLabel(); },
      onPointClick: (v) => { currentOnPointClick = v; },
      onPointHover: (v) => { currentOnPointHover = v; },
      defaultColors: (v) => {
        defaultPalette = Array.isArray(v) && v.length ? [...v] : fallbackPalette();
        legendDirty = true;
      },
    };
    for (const key of CHART_VISUAL_KEYS) {
      if (next[key] === undefined) continue;
      changed = true;
      if (key === "padding") {
        padding = next.padding;
        pad = normalizePadding();
      } else {
        if (key === "barColor" || key === "lineColor" || key === "textColor") legendDirty = true;
        if (key === "showLegend" || key === "defaultColors") legendDirty = true;
        visualSetters[key](next[key]);
      }
    }
    if (next.series !== undefined) {
      currentSeries = (Array.isArray(next.series) ? next.series : []).filter(Boolean);
      changed = true;
      legendDirty = true;
    }
    if (next.type !== undefined && next.type !== type) {
      type = next.type;
      isCandle = type === "candle";
      changed = true;
      legendDirty = true;
    }
    if (legendDirty) buildLegend();
    if (next.data !== undefined || next.labels !== undefined) {
      container.updateData(
        next.data !== undefined ? next.data : data,
        next.labels,
      );
      changed = true;
    }
    if (changed && next.data === undefined && next.labels === undefined) {
      drawWithOverflow();
    }
  });

  // Cleanup: remove all listeners, observers, and timers
  container.onUnmount(() => {
    if (animRaf) cancelAnimationFrame(animRaf);
    if (drawTimeout) clearTimeout(drawTimeout);
    if (windowResizeTimeout) clearTimeout(windowResizeTimeout);
    if (initialDrawTimeout) clearTimeout(initialDrawTimeout);
    stopWatchingResize();
    window.removeEventListener("resize", handleWindowResize);
    scrollContainer.removeEventListener("scroll", handleScroll);
  });

  return container;
};

export default Chart;
