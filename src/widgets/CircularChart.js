/**
 * @file CircularChart.js
 * @description Pie/donut chart drawn on canvas with legend support.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { readableInk } from "../utils/readableInk.js";

import { toREM } from "../utils/units.js";
import { watchResize } from "../utils/resizeWatcher.js";
import { composeUpdate } from "../utils/composeUpdate.js";

export const CircularChart = (props = {}) => {
  let {
    data = [],
    size = null,
    // Fluid charts (no fixed size) fill their column up to this cap and stay
    // centred: a pie chart is not a 1256px square on a desktop.
    maxSize = 320,
    showLegend = false,
    strokeWidth = 20,
    innerRadius = null,
    rounded = false,
    cornerRadius = 0,
    startAngle = - Math.PI / 2,
    endAngle = null,
    animate = true,
    animationDuration = 1000,
    onComplete,
    centerContent = null,
    showLabels = false,
    labelSize = 12,
    // Unset by default: every slice has its own fill, and the theme's ink is
    // the same colour as the primary slice in both palettes, so the label has
    // to be chosen against the slice it sits on (see `labelInk`).
    labelColor = null,
    onClick = null,
    onHover = null,
    defaultColors = [
      colors.chart1,
      colors.chart2,
      colors.chart3,
      colors.chart4,
      colors.chart5,
    ],
    ref,
    shadowBlur = 0,
    shadowColor = "rgba(0,0,0,0.2)",
    glow = false,
    glowColor = null,
    semiCircle = null,
    borderRadius = 0,
    borderColor = null,
    borderWidth = 0,
    sliceBorderWidth = 0,
    sliceBorderColor = colors.card,
    ...rest
  } = props;

  if (!Array.isArray(data)) data = [];

  // Derived geometry, recomputed by syncDerived() at construction and on
  // every live update of the props it derives from.
  let finalStartAngle = startAngle;
  let finalEndAngle = endAngle;
  let finalInnerRadius = innerRadius;
  let isSemi = semiCircle !== null;
  let canvasWidth;
  let canvasHeight;
  // Live, not a construction-time const: update({size}) can move a fluid
  // chart to fixed (or back), and updateCanvasSize branches on this.
  let isFixedSize = false;
  const syncDerived = () => {
    let start = startAngle;
    let end = endAngle;
    if (semiCircle) {
      switch (semiCircle) {
        case "top": start = - Math.PI; end = 0; break;
        case "bottom": start = 0; end = Math.PI; break;
        case "left": start = - Math.PI / 2; end = Math.PI / 2; break;
        case "right": start = Math.PI / 2; end = (3 * Math.PI) / 2; break;
      }
    }
    finalStartAngle = start;
    finalEndAngle = end !== null && end !== undefined ? end : start + Math.PI * 2;
    finalInnerRadius = innerRadius;
    // Sin radio interno explícito queda null: cada dibujo lo deriva del radio
    // REAL del canvas (que puede estirar más allá del size nominal).
    isSemi = semiCircle !== null;
    isFixedSize = size !== null && size !== undefined;
    const diameter = size || 200;
    const radius = diameter / 2;
    canvasWidth = diameter;
    canvasHeight = diameter;
    if (isSemi) {
      if (semiCircle === "top" || semiCircle === "bottom") canvasHeight = radius;
      if (semiCircle === "left" || semiCircle === "right") canvasWidth = radius;
    }
  };
  syncDerived();

  let canvas = null;
  let ctx = null;
  let container = null;
  let animationId = null;
  let currentData = [];
  let startTime = null;
  // Unwatch of the shared ResizeObserver.
  let stopWatchingResize = null;
  let currentWidth = canvasWidth;
  let currentHeight = canvasHeight;
  let hoveredIndex = -1;
  let activeAnimate = animate;

  const updateCanvasSize = () => {
    if (!canvas) return;
    if (isFixedSize) {
      // The box is routed through rem, so `size: 160` is 240px wide for a reader
      // on a 24px base font. The buffer has to follow the rendered box or the
      // chart grows and turns soft; the numbers are the fallback for a node
      // that has no layout yet.
      const { width, height } = container.getBoundingClientRect();
      canvas.width = width > 0 ? width : canvasWidth;
      canvas.height = height > 0 ? height : canvasHeight;
      currentWidth = canvas.width;
      currentHeight = canvas.height;
    } else {
      const rect = container.getBoundingClientRect();
      let w = rect.width;
      if (w <= 0) w = 200;
      if (isSemi) {
        if (semiCircle === "top" || semiCircle === "bottom") {
          canvas.width = w;
          canvas.height = w / 2;
        } else {
          canvas.width = w / 2;
          canvas.height = w;
        }
      } else {
        canvas.width = w;
        canvas.height = w;
      }
      currentWidth = canvas.width;
      currentHeight = canvas.height;
    }
  };

  const getCenterX = () => {
    if (!isSemi) return currentWidth / 2;
    switch (semiCircle) {
      case "left":
        return currentWidth;
      case "right":
        return 0;
      default:
        return currentWidth / 2;
    }
  };
  const getCenterY = () => {
    if (!isSemi) return currentHeight / 2;
    switch (semiCircle) {
      case "top":
        return currentHeight;
      case "bottom":
        return 0;
      default:
        return currentHeight / 2;
    }
  };
  // A semicircle's canvas is halved on one axis: its radius spans the FULL
  // other axis (min() drew the arc at half size, floating in the middle).
  const getRadiusVal = () => (isSemi ? Math.max(currentWidth, currentHeight) : Math.min(currentWidth, currentHeight));

  const computeAngles = (values) => {
    if (!values || values.length === 0) return [];
    // Negative slices clamped to 0 before totalling: raw, a negative share
    // produced a backwards angle that canvas arc() swept around almost the
    // whole circle, plus a total smaller than its own parts.
    const clamped = values.map((v) => Math.max(0, Number(v) || 0));
    const total = clamped.reduce((sum, v) => sum + v, 0);
    if (total === 0) return [];
    let start = finalStartAngle;
    const slices = [];
    for (let i = 0; i < clamped.length; i++) {
      const angle = (clamped[i] / total) * (finalEndAngle - finalStartAngle);
      slices.push({
        start,
        end: start + angle,
        value: clamped[i],
        original: data[i] || { value: clamped[i] },
      });
      start += angle;
    }
    return slices;
  };

  let currentSlices = [];

  const getColor = (index, originalColor) => {
    if (originalColor) return originalColor;
    return defaultColors[index % defaultColors.length];
  };

  const labelInk = (fill) => {
    if (labelColor) return labelColor;
    if (fill === colors.primary) return colors.onPrimary;
    if (fill === colors.secondary) return colors.onSecondary;
    return readableInk(fill, colors.text);
  };

  // Draw each segment with rounded ends (each one with its own color)
  const drawRoundedSegment = (slice, index) => {
    const r = getRadiusVal() / 2;
    const innerR = finalInnerRadius !== null ? finalInnerRadius : Math.max(0, r - strokeWidth);
    const cx = getCenterX();
    const cy = getCenterY();
    const start = slice.start;
    const end = slice.end;
    const color = getColor(index, slice.original?.color);

    // For donut with cornerRadius > 0: draw as a rounded stroke on both ends
    if (cornerRadius > 0 && innerR > 0) {
      const thickness = r - innerR;
      const midRadius = (r + innerR) / 2;
      ctx.save();
      ctx.shadowBlur = glow ? 12 : shadowBlur;
      ctx.shadowColor = glow ? glowColor || color : shadowColor;
      ctx.beginPath();
      ctx.arc(cx, cy, midRadius, start, end);
      ctx.lineWidth = thickness;
      ctx.strokeStyle = color;
      ctx.lineCap = "round"; // Rounds both ends of the segment
      ctx.stroke();
      ctx.restore();
    } else {
      // Normal mode (fill)
      ctx.save();
      ctx.shadowBlur = glow ? 12 : shadowBlur;
      ctx.shadowColor = glow ? glowColor || color : shadowColor;
      ctx.beginPath();
      if (innerR > 0) {
        ctx.arc(cx, cy, r, start, end);
        ctx.arc(cx, cy, innerR, end, start, true);
        ctx.closePath();
      } else {
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, start, end);
        ctx.closePath();
      }
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    }

    // Border between segments (optional)
    if (sliceBorderWidth > 0 && sliceBorderColor) {
      ctx.save();
      ctx.strokeStyle = sliceBorderColor;
      ctx.lineWidth = sliceBorderWidth;
      ctx.beginPath();
      if (innerR > 0) {
        ctx.arc(cx, cy, r, start, end);
        ctx.arc(cx, cy, innerR, end, start, true);
        ctx.closePath();
      } else {
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, start, end);
        ctx.closePath();
      }
      ctx.stroke();
      ctx.restore();
    }

    // Rounded for pie chart (rounded ends)
    if (rounded && !innerR) {
      const midAngle = (start + end) / 2;
      const x = cx + r * Math.cos(midAngle);
      const y = cy + r * Math.sin(midAngle);
      ctx.beginPath();
      ctx.arc(x, y, r * 0.05, 0, Math.PI * 2);
      ctx.shadowBlur = glow ? 12 : shadowBlur;
      ctx.shadowColor = glow ? glowColor || color : shadowColor;
      ctx.fillStyle = color;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Labels
    if (showLabels && slice.value > 0) {
      const midAngle = (start + end) / 2;
      const labelRadius = innerR > 0 ? (innerR + r) / 2 : r * 0.7;
      const x = cx + labelRadius * Math.cos(midAngle);
      const y = cy + labelRadius * Math.sin(midAngle);
      ctx.font = `${labelSize}px system-ui`;
      ctx.fillStyle = labelInk(color);
      ctx.shadowBlur = 0;
      // FIX [CC-2]: percent was computed as value / (end-start) * 100, which
      // divides by the slice's radian angle (~0.002 for small slices) and gives
      // nonsense like 4775%. Divide by the total instead.
      const total = data.reduce((s, d) => s + Math.max(0, Number(d?.value) || 0), 0);
      const percent = total > 0 ? Math.round((slice.value / total) * 100) : 0;
      if (percent < 4) return;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(slice.original?.label || `${percent}%`, x, y);
    }
  };

  const drawBackground = () => {
    const innerR = finalInnerRadius !== null ? finalInnerRadius : Math.max(0, getRadiusVal() / 2 - strokeWidth);
    if (innerR > 0 && data?.some((d) => (d?.value || 0) > 0)) {
      const r = getRadiusVal() / 2;
      const cx = getCenterX();
      const cy = getCenterY();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      // The disc behind a donut is the hole's filler, not a shape of its own:
      // `gray200` painted a pale plate inside the ring, so the widget read as a
      // pie with a grey centre instead of a ring with nothing in it. The slices'
      // separators already use `colors.card` for the same reason. An empty
      // chart must stay empty: filling the hole would paint a solid disc over
      // the very hole it is supposed to leave blank.
      ctx.fillStyle = colors.card;
      ctx.fillRect(0, 0, currentWidth, currentHeight);
      ctx.fill();
    }
  };

  const drawCenterContent = () => {
    if (!centerContent) return;
    let cx = getCenterX();
    let cy = getCenterY();
    if (isSemi) {
      const r = getRadiusVal() / 2;
      switch (semiCircle) {
        case "top":
          cy = cy - r * 0.3;
          break;
        case "bottom":
          cy = cy + r * 0.3;
          break;
        case "left":
          cx = cx - r * 0.3;
          break;
        case "right":
          cx = cx + r * 0.3;
          break;
      }
    }
    if (typeof centerContent === "string") {
      ctx.font = `${Math.min(currentWidth * 0.1, 24)}px system-ui`;
      ctx.fillStyle = colors.text;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(centerContent, cx, cy);
    }
  };

  const draw = () => {
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, currentWidth, currentHeight);
    drawBackground();
    if (currentSlices && currentSlices.length > 0) {
      currentSlices.forEach((slice, idx) => drawRoundedSegment(slice, idx));
    }
    ctx.shadowBlur = 0;
    drawCenterContent();
  };

  const updateAnimation = (timestamp) => {
    if (!ctx || !canvas) return;
    if (!startTime) {
      startTime = timestamp;
      // Keep the id. The previous frame's id is already spent, so cleanup would
      // cancel nothing and the pending frame kept re-arming forever on a detached
      // canvas — and a re-`startAnimation()` could run two loops at once.
      animationId = requestAnimationFrame(updateAnimation);
      return;
    }
    const elapsed = timestamp - startTime;
    // duration <= 0 made progress negative forever (a backwards loop that
    // never completes); treat it as instant.
    const duration = Number(animationDuration) > 0 ? Number(animationDuration) : 0;
    const progress = duration > 0 ? Math.min(1, elapsed / duration) : 1;

    if (data && data.length > 0) {
      for (let i = 0; i < data.length; i++) {
        const targetValue = Math.max(0, Number(data[i]?.value) || 0);
        currentData[i] = targetValue * progress;
      }
    }
    currentSlices = computeAngles(currentData);
    draw();

    if (progress < 1 && activeAnimate) {
      animationId = requestAnimationFrame(updateAnimation);
    } else {
      if (data && data.length > 0) {
        for (let i = 0; i < data.length; i++) {
          currentData[i] = Math.max(0, Number(data[i]?.value) || 0);
        }
      }
      currentSlices = computeAngles(currentData);
      draw();
      if (onComplete) onComplete();
      animationId = null;
    }
  };

  // `forceAnimate` is per-run, never written back to the `animate` prop:
  // updateData(data, false) used to flip the prop off for every later redraw.
  const startAnimation = (forceAnimate) => {
    if (animationId) cancelAnimationFrame(animationId);
    if (!ctx || !canvas) return;
    const useAnimate = forceAnimate !== undefined ? Boolean(forceAnimate) : animate;
    activeAnimate = useAnimate;
    if (data && data.length > 0) {
      currentData = data.map(() => 0);
    } else {
      currentData = [];
    }
    currentSlices = computeAngles(currentData);

    if (useAnimate && data && data.length > 0) {
      startTime = null;
      animationId = requestAnimationFrame(updateAnimation);
    } else {
      if (data && data.length > 0) {
        for (let i = 0; i < data.length; i++) {
          currentData[i] = Math.max(0, Number(data[i]?.value) || 0);
        }
      }
      currentSlices = computeAngles(currentData);
      draw();
    }
  };

  const resizeCanvas = () => {
    if (!canvas) return;
    updateCanvasSize();
    startAnimation();
  };

  const getSliceIndex = (x, y) => {
    if (!currentSlices || currentSlices.length === 0) return -1;
    const cx = getCenterX();
    const cy = getCenterY();
    const dx = x - cx;
    const dy = y - cy;
    const distance = Math.hypot(dx, dy);
    const r = getRadiusVal() / 2;
    if (distance > r) return -1;
    const innerR = finalInnerRadius !== null ? finalInnerRadius : Math.max(0, r - strokeWidth);
    if (innerR > 0 && distance < innerR) return -1;
    const TWO_PI = Math.PI * 2;
    const norm = (a) => ((a % TWO_PI) + TWO_PI) % TWO_PI;
    // Offsets from finalStartAngle, wrapped into [0, 2π). The old code only
    // unwrapped negatives, so pointers past the start+2π seam (the whole
    // top-right quadrant of a default chart, and most semicircles) computed
    // an offset beyond every slice and hit nothing. Slice offsets themselves
    // are monotonic from finalStartAngle, so they need no wrap at all.
    let adjusted = norm(Math.atan2(dy, dx) - finalStartAngle);
    const span = finalEndAngle - finalStartAngle;
    if (span < TWO_PI - 1e-6 && adjusted > span + 0.01) return -1;
    for (let i = 0; i < currentSlices.length; i++) {
      const slice = currentSlices[i];
      const start = slice.start - finalStartAngle;
      const end = slice.end - finalStartAngle;
      if (adjusted >= start - 0.01 && adjusted <= end + 0.01) return i;
    }
    return -1;
  };

  const handleCanvasClick = (e) => {
    if (!onClick || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mouseX = (e.clientX - rect.left) * scaleX;
    const mouseY = (e.clientY - rect.top) * scaleY;
    const idx = getSliceIndex(mouseX, mouseY);
    if (idx !== -1 && currentSlices[idx]) {
      onClick(currentSlices[idx].original, idx);
    }
  };

  const handleCanvasMouseleave = () => {
    if (hoveredIndex !== -1) {
      hoveredIndex = -1;
      if (onHover) onHover(null, -1);
      draw();
    }
  };

  const handleCanvasMousemove = (e) => {
    if (!onHover && !glow) return;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mouseX = (e.clientX - rect.left) * scaleX;
    const mouseY = (e.clientY - rect.top) * scaleY;
    const idx = getSliceIndex(mouseX, mouseY);
    if (hoveredIndex !== idx) {
      hoveredIndex = idx;
      if (onHover)
        onHover(idx !== -1 ? currentSlices[idx]?.original : null, idx);
      draw();
    }
  };

  /**
   * The slices as a sentence. To a reader a canvas is one empty rectangle, so
   * the numbers painted inside it have to be said beside it.
   */
  const chartSummary = () =>
    data.length === 0
      ? "Chart with no data"
      : `Chart: ${data
          .map(
            (slice, i) =>
              `${slice?.label || `Slice ${i + 1}`} ${slice?.value ?? 0}`,
          )
          .join(", ")}`;

  /** Renders the slice list (dot + label · share) under the chart when showLegend is true. */
  const renderLegend = () => {
    if (!container) return;
    const previous = container.querySelector("[data-fb-legend]");
    if (previous) previous.remove();
    if (!showLegend) return;
    const entries = Array.isArray(data) ? data : [];
    if (!entries.length) return;
    const total = entries.reduce((sum, slice) => sum + Math.max(0, Number(slice?.value) || 0), 0);
    const legend = WidgetFactory({
      tag: "div",
      display: "flex",
      flexWrap: "wrap",
      gap: toREM(12),
      justifyContent: "center",
      padding: `${toREM(4)} ${toREM(4)} ${toREM(8)}`,
    });
    legend.setAttribute("data-fb-legend", "");
    entries.forEach((slice, index) => {
      const value = Math.max(0, Number(slice?.value) || 0);
      const percent = total > 0 ? Math.round((value / total) * 100) : 0;
      const name =
        slice?.label !== undefined && slice?.label !== null && String(slice.label) !== ""
          ? String(slice.label)
          : `Slice ${index + 1}`;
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
            backgroundColor: getColor(index, slice?.color),
          }),
          WidgetFactory({
            tag: "span",
            text: `${name} · ${percent}%`,
            fontSize: toREM(12),
            color: colors.textSecondary,
          }),
        ],
      });
      item.setAttribute("data-fb-legend-item", "");
      legend.appendChild(item);
    });
    container.appendChild(legend);
  };

  const initWidget = () => {
    container = WidgetFactory({
      tag: "div",
      widgetName: "CircularChart",
      display: isFixedSize ? "inline-block" : "block",
      width: isFixedSize ? toREM(canvasWidth) : "100%",
      ...(isFixedSize
        ? {}
        : {
            maxWidth: toREM(Math.max(1, Number(maxSize) || 320)),
            marginLeft: "auto",
            marginRight: "auto",
          }),
      height: isFixedSize ? toREM(canvasHeight) : "auto",
      position: "relative",
      overflow: "hidden",
      borderRadius:
        toREM(borderRadius),
      border:
        borderWidth > 0 && borderColor
          ? `${borderWidth}px solid ${borderColor}`
          : "none",
      ...rest,
    });

    // Remove old canvas if it exists
    const oldCanvas = container.querySelector("canvas");
    if (oldCanvas) oldCanvas.remove();

    canvas = document.createElement("canvas");
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", chartSummary());
    canvas.addEventListener("click", handleCanvasClick);
    canvas.addEventListener("mousemove", handleCanvasMousemove);
    canvas.addEventListener("mouseleave", handleCanvasMouseleave);

    container.appendChild(canvas);
    // A widget centre is DOM, not a canvas drawing: it sits in the hole over
    // the canvas, which keeps it selectable and lets it use real Text styling.
    // initWidget can run again, so the previous overlay goes first.
    const oldCenter = container.querySelector("[data-fb-center]");
    if (oldCenter) oldCenter.remove();
    if (centerContent && centerContent.nodeType === 1) {
      container.appendChild(
        WidgetFactory({
          tag: "div",
          "data-fb-center": "",
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
          child: centerContent,
        }),
      );
    }
    ctx = canvas.getContext("2d");
    renderLegend();
    updateCanvasSize();

    if (!isFixedSize && typeof ResizeObserver !== "undefined") {
      stopWatchingResize = watchResize(container, () => resizeCanvas());
    } else if (!isFixedSize) {
      window.addEventListener("resize", resizeCanvas);
    }

    startAnimation();
    if (ref && typeof ref === "function") ref(canvas);
  };

  initWidget();

  const updateData = (newData, animateUpdate) => {
    if (!Array.isArray(newData)) return;
    data = newData;
    // New numbers on the drawing, and new numbers in the sentence that says them.
    if (canvas) canvas.setAttribute("aria-label", chartSummary());
    renderLegend();
    // Per-run flag only: omitted means "use the animate prop", and the prop
    // itself is never rewritten by an imperative update.
    startAnimation(animateUpdate);
  };

  const redraw = () => {
    updateCanvasSize();
    startAnimation();
  };

  const setCornerRadius = (newRadius) => {
    cornerRadius = newRadius;
    if (currentSlices && currentSlices.length > 0) {
      draw();
    } else if (data && data.length > 0) {
      startAnimation();
    } else {
      draw();
    }
  };

  container.updateData = updateData;
  container.redraw = redraw;
  container.setCornerRadius = setCornerRadius;

  // Every visual prop is closure state the draw reads; without this path
  // update({data}) kept the construction drawing (only the imperative
  // updateData worked) and every other prop landed as a junk attribute.
  const CIRCULAR_CHART_KEYS = [
    "data", "size", "maxSize", "showLegend", "strokeWidth", "innerRadius", "rounded", "cornerRadius",
    "startAngle", "endAngle", "semiCircle", "animate", "animationDuration",
    "onComplete", "centerContent", "showLabels", "labelSize", "labelColor",
    "onClick", "onHover", "defaultColors", "shadowBlur", "shadowColor",
    "glow", "glowColor", "borderRadius", "borderColor", "borderWidth",
    "sliceBorderWidth", "sliceBorderColor",
  ];
  composeUpdate(container, CIRCULAR_CHART_KEYS, (next) => {
    if (next.strokeWidth !== undefined) strokeWidth = next.strokeWidth;
    if (next.innerRadius !== undefined) innerRadius = next.innerRadius;
    if (next.rounded !== undefined) rounded = next.rounded;
    if (next.cornerRadius !== undefined) cornerRadius = next.cornerRadius;
    if (next.startAngle !== undefined) startAngle = next.startAngle;
    if (next.endAngle !== undefined) endAngle = next.endAngle;
    if (next.semiCircle !== undefined) semiCircle = next.semiCircle;
    if (next.animate !== undefined) animate = next.animate;
    if (next.animationDuration !== undefined) animationDuration = next.animationDuration;
    if (next.onComplete !== undefined) onComplete = next.onComplete;
    if (next.showLabels !== undefined) showLabels = next.showLabels;
    if (next.showLegend !== undefined) {
      showLegend = next.showLegend;
      renderLegend();
    }
    if (next.maxSize !== undefined) {
      maxSize = next.maxSize;
      if (!isFixedSize) container.style.maxWidth = toREM(Math.max(1, Number(maxSize) || 320));
    }
    if (next.labelSize !== undefined) labelSize = next.labelSize;
    if (next.labelColor !== undefined) labelColor = next.labelColor;
    if (next.onClick !== undefined) onClick = next.onClick;
    if (next.onHover !== undefined) onHover = next.onHover;
    if (next.defaultColors !== undefined) {
      defaultColors = next.defaultColors;
      renderLegend();
    }
    if (next.shadowBlur !== undefined) shadowBlur = next.shadowBlur;
    if (next.shadowColor !== undefined) shadowColor = next.shadowColor;
    if (next.glow !== undefined) glow = next.glow;
    if (next.glowColor !== undefined) glowColor = next.glowColor;
    if (next.sliceBorderWidth !== undefined) sliceBorderWidth = next.sliceBorderWidth;
    if (next.sliceBorderColor !== undefined) sliceBorderColor = next.sliceBorderColor;
    if (next.borderRadius !== undefined) {
      borderRadius = next.borderRadius;
      container.style.borderRadius = toREM(borderRadius);
    }
    if (next.borderWidth !== undefined) borderWidth = next.borderWidth;
    if (next.borderColor !== undefined) borderColor = next.borderColor;
    if (next.borderWidth !== undefined || next.borderColor !== undefined) {
      container.style.border =
        borderWidth > 0 && borderColor ? `${borderWidth}px solid ${borderColor}` : "none";
    }
    if (next.centerContent !== undefined) {
      centerContent = next.centerContent;
      const oldCenterNow = container.querySelector("[data-fb-center]");
      if (oldCenterNow) oldCenterNow.remove();
      if (centerContent && centerContent.nodeType === 1) {
        container.appendChild(
          WidgetFactory({
            tag: "div",
            "data-fb-center": "",
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
            child: centerContent,
          }),
        );
      }
    }
    if (next.size !== undefined) {
      size = next.size;
      syncDerived();
      container.style.display = isFixedSize ? "inline-block" : "block";
      if (isFixedSize) {
        container.style.width = toREM(canvasWidth);
        container.style.height = toREM(canvasHeight);
        container.style.maxWidth = "";
        container.style.marginLeft = "";
        container.style.marginRight = "";
      } else {
        container.style.width = "100%";
        container.style.height = "auto";
        container.style.maxWidth = toREM(Math.max(1, Number(maxSize) || 320));
        container.style.marginLeft = "auto";
        container.style.marginRight = "auto";
      }
      updateCanvasSize();
    } else {
      syncDerived();
    }
    if (next.data !== undefined) {
      updateData(next.data, animate);
    } else {
      redraw();
    }
  });

  container.onUnmount(() => {
    if (animationId) cancelAnimationFrame(animationId);
    if (stopWatchingResize) stopWatchingResize();
    else window.removeEventListener("resize", resizeCanvas);
    if (canvas) {
      canvas.removeEventListener("click", handleCanvasClick);
      canvas.removeEventListener("mousemove", handleCanvasMousemove);
      canvas.removeEventListener("mouseleave", handleCanvasMouseleave);
      canvas.remove();
    }
    if (container && container.parentNode)
      container.parentNode.removeChild(container);
  });

  return container;
};

export default CircularChart;
