/**
 * @file CircularBar.js
 * @description Circular/radial progress bar drawn on canvas.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { toREM } from "../utils/units.js";
import { watchResize } from "../utils/resizeWatcher.js";

export const CircularBar = (props = {}) => {
  let {
    // === Core (existing) ===
    value = 0,
    max = 100,
    size = null,
    strokeWidth = 12,
    color = colors.primary,
    backgroundColor = colors.gray200,
    showValue = true,
    valueColor = colors.text,
    valueSize = 24,
    label,
    labelColor = colors.textSecondary,
    labelSize = 12,
    lineCap = "round",
    animate = true,
    animationDuration = 1000,
    // A ring with no meaningful value (a sync/scan spinner) keeps the same
    // canvas and ARIA contract but rotates an arc instead of sweeping a value.
    indeterminate = false,
    onComplete,
    ref,
    ...rest
  } = props;

  // === NEW PROPS (optional, non-breaking) ===
  const {
    // Value format
    valueFormat = "percent", // 'percent', 'value', 'custom'
    valueSuffix = "",
    valuePrefix = "",
    valueDecimals = 0,
    customValueFormatter = null, // (currentValue, max) => string

    // Gradient
    gradient = null, // array of colores ['red', 'yellow', 'green'] or string with gradiente CSS
    gradientAngle = 135,

    // Shadow
    shadowBlur = 0,
    shadowColor = "rgba(0,0,0,0.3)",

    // Additional visual effects
    glow = false,
    glowColor = null, // if not specified, uses the stroke color

    // Markers (points on the perimeter)
    markers = [], // [{ value, color, size, label }]

    // Extra inner ring (for a two-layer donut)
    innerStrokeWidth = 0,
    innerColor = null,

    // Events
    onClick = null,
    onHover = null,

    // Additional text
    subtitle = null,
    subtitleColor = colors.textSecondary,
    subtitleSize = 10,

    // Tooltip on mouse hover
    tooltip = null,
  } = props;

  // Internal variables (no changes to the core logic)
  let canvas = null;
  let ctx = null;
  let animationId = null;
  let currentValue = 0;
  let startTime = null;
  let indeterminateMode = Boolean(indeterminate);
  let indeterminateStart = null;
  // Unwatch of the shared ResizeObserver, when this ring watches its box.
  let stopWatchingResize = null;
  let container = null;
  let currentWidth = 0;

  const isFixedSize = size !== null && size !== undefined;
  const fixedSize = isFixedSize ? size : 200;

  const updateCanvasSize = () => {
    if (!canvas) return;
    // The box is routed through rem, so a fixed `size: 120` paints 180px wide
    // when the reader's base font is 24. The drawing buffer has to follow that
    // rendered box, not the number the developer wrote, or the ring grows and
    // turns soft. The number is only the fallback for a node with no layout yet.
    const measured = container.getBoundingClientRect().width;
    const width =
      measured > 0 ? measured : isFixedSize ? fixedSize : 200;
    canvas.width = width;
    canvas.height = width;
    currentWidth = width;
  };

  const getCenter = () => currentWidth / 2;
  // ctx.arc throws on a negative radius (stroke wider than a tiny box).
  const getRadius = () => Math.max(0, (currentWidth - strokeWidth) / 2);

  const getGradient = () => {
    if (!gradient) return color;
    if (typeof gradient === "string") return gradient;
    if (Array.isArray(gradient)) {
      if (!gradient.length) return color;
      if (gradient.length === 1) return gradient[0];
      // CSS angle convention: 0deg points up and angles grow clockwise, so the
      // default 135deg keeps the historical top-left to bottom-right sweep.
      const rad = (gradientAngle * Math.PI) / 180;
      const centre = currentWidth / 2;
      const dx = Math.sin(rad) * centre;
      const dy = - Math.cos(rad) * centre;
      const grad = ctx.createLinearGradient(
        centre - dx,
        centre - dy,
        centre + dx,
        centre + dy,
      );
      gradient.forEach((c, i) => {
        grad.addColorStop(i / (gradient.length - 1), c);
      });
      return grad;
    }
    return color;
  };

  const getFormattedValue = () => {
    if (customValueFormatter) return customValueFormatter(currentValue, max);
    // Guard: max === 0 would produce Infinity or NaN in every branch.
    const safeMax = max > 0 ? max : 1;
    if (valueFormat === "percent") {
      const percent =
        Math.round((currentValue / safeMax) * 100 * Math.pow(10, valueDecimals)) /
        Math.pow(10, valueDecimals);
      return `${valuePrefix}${percent}${valueSuffix}`;
    }
    if (valueFormat === "value") {
      const val =
        Math.round(currentValue * Math.pow(10, valueDecimals)) /
        Math.pow(10, valueDecimals);
      return `${valuePrefix}${val}${valueSuffix}`;
    }
    return `${currentValue}/${max}`;
  };

  const drawBackground = () => {
    ctx.beginPath();
    ctx.arc(getCenter(), getCenter(), getRadius(), 0, Math.PI * 2);
    ctx.strokeStyle = backgroundColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = lineCap;
    ctx.stroke();

    // Inner ring (optional)
    const innerR = getRadius() - innerStrokeWidth / 2;
    if (innerStrokeWidth > 0 && innerColor && innerR > 0) {
      ctx.beginPath();
      ctx.arc(
        getCenter(),
        getCenter(),
        innerR,
        0,
        Math.PI * 2,
      );
      ctx.strokeStyle = innerColor;
      ctx.lineWidth = innerStrokeWidth;
      ctx.stroke();
    }
  };

  const drawProgress = (angleRad) => {
    ctx.beginPath();
    ctx.arc(
      getCenter(),
      getCenter(),
      getRadius(),
      - Math.PI / 2,
      - Math.PI / 2 + angleRad,
    );
    ctx.strokeStyle = getGradient();
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = lineCap;
    if (glow) {
      ctx.shadowBlur = 12;
      ctx.shadowColor = glowColor || color;
    } else {
      ctx.shadowBlur = shadowBlur;
      ctx.shadowColor = shadowColor;
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
  };

  const drawMarkers = () => {
    if (!markers.length) return;
    // Inner circle radius (where the stroke goes)
    const r = getRadius();
    const center = getCenter();
    const safeMax = max > 0 ? max : 1;
    markers.forEach((m) => {
      const angle = (Math.min(Math.max(Number(m.value) || 0, 0), safeMax) / safeMax) * Math.PI * 2 - Math.PI / 2;
      const x = center + r * Math.cos(angle);
      const y = center + r * Math.sin(angle);
      ctx.beginPath();
      ctx.arc(x, y, m.size || 4, 0, Math.PI * 2);
      ctx.fillStyle = m.color || colors.textSecondary;
      ctx.fill();
      if (m.label) {
        ctx.font = `10px system-ui`;
        ctx.fillStyle = colors.textSecondary;
        ctx.fillText(m.label, x + 6, y - 4);
      }
    });
  };

  const drawText = () => {
    if (showValue && !indeterminateMode) {
      ctx.font = `${valueSize}px system-ui, sans-serif`;
      ctx.fillStyle = valueColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        getFormattedValue(),
        getCenter(),
        getCenter() - (subtitle ? 8 : 0),
      );
    }
    if (label) {
      ctx.font = `${labelSize}px system-ui, sans-serif`;
      ctx.fillStyle = labelColor;
      ctx.fillText(
        label,
        getCenter(),
        getCenter() + valueSize / 1.5 + (subtitle ? 4 : 0),
      );
    }
    if (subtitle) {
      ctx.font = `${subtitleSize}px system-ui, sans-serif`;
      ctx.fillStyle = subtitleColor;
      ctx.fillText(
        subtitle,
        getCenter(),
        getCenter() + valueSize / 1.5 + (label ? 14 : 4),
      );
    }
  };

  const drawStatic = () => {
    if (!ctx || !canvas) return;
    // Guard: max === 0 would produce Infinity radians → canvas draws nothing.
    // A negative value used to arc almost a full circle (end < start wraps).
    const safeMax = max > 0 ? max : 1;
    currentValue = Math.min(Math.max(Number(value) || 0, 0), safeMax);
    const angle = (currentValue / safeMax) * Math.PI * 2;
    ctx.clearRect(0, 0, currentWidth, currentWidth);
    drawBackground();
    drawProgress(angle);
    drawMarkers();
    drawText();
  };

  const drawFrame = (timestamp) => {
    if (!ctx || !canvas) return;
    if (!startTime) {
      startTime = timestamp;
      requestAnimationFrame(drawFrame);
      return;
    }
    const elapsed = timestamp - startTime;
    // A non-positive duration divided into a negative progress that never
    // reached 1: the loop ran forever drawing backwards. Treat it as instant.
    const duration = Number(animationDuration) > 0 ? Number(animationDuration) : 0;
    const progress = duration > 0 ? Math.min(1, elapsed / duration) : 1;
    // Guard: max === 0 → Infinity radians.
    const safeMax = max > 0 ? max : 1;
    const target = Math.min(Math.max(Number(value) || 0, 0), safeMax);
    currentValue = progress * target;
    const angle = (currentValue / safeMax) * Math.PI * 2;
    ctx.clearRect(0, 0, currentWidth, currentWidth);
    drawBackground();
    drawProgress(angle);
    drawMarkers();
    drawText();
    if (progress < 1 && animate) {
      animationId = requestAnimationFrame(drawFrame);
    } else {
      currentValue = target;
      if (onComplete) onComplete();
      animationId = null;
    }
  };

  const drawIndeterminateFrame = (timestamp) => {
    if (!ctx || !canvas) return;
    if (indeterminateStart === null) indeterminateStart = timestamp;
    const elapsed = timestamp - indeterminateStart;
    const duration = Number(animationDuration) > 0 ? Number(animationDuration) : 1000;
    const rotation = (elapsed / duration) * Math.PI * 2;
    ctx.clearRect(0, 0, currentWidth, currentWidth);
    drawBackground();
    // A short arc with a round cap; the gap is what reads as a spinner. The
    // arc travels a full turn per animationDuration, so the motion is driven
    // by the same clock/style the determinate ring uses.
    const segment = 1.15;
    ctx.beginPath();
    ctx.arc(
      getCenter(),
      getCenter(),
      getRadius(),
      -Math.PI / 2 + rotation,
      -Math.PI / 2 + rotation + segment,
    );
    ctx.strokeStyle = getGradient();
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = lineCap;
    if (glow) {
      ctx.shadowBlur = 12;
      ctx.shadowColor = glowColor || color;
    } else {
      ctx.shadowBlur = shadowBlur;
      ctx.shadowColor = shadowColor;
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    drawText();
    if (animate) animationId = requestAnimationFrame(drawIndeterminateFrame);
    else animationId = null;
  };

  const startAnimation = () => {
    if (animationId) cancelAnimationFrame(animationId);
    if (!ctx || !canvas) return;
    if (indeterminateMode) {
      indeterminateStart = null;
      if (animate) animationId = requestAnimationFrame(drawIndeterminateFrame);
      else drawIndeterminateFrame(performance.now());
      return;
    }
    if (animate) {
      startTime = null;
      currentValue = 0;
      animationId = requestAnimationFrame(drawFrame);
    } else drawStatic();
  };

  const resizeCanvas = () => {
    if (!canvas) return;
    updateCanvasSize();
    if (animationId) cancelAnimationFrame(animationId);
    startAnimation();
  };

  const setupEvents = () => {
    if (!canvas) return;
    if (onClick)
      canvas.addEventListener("click", () =>
        onClick({
          value: currentValue,
          max,
          percent: (currentValue / (max > 0 ? max : 1)) * 100,
        }),
      );
    if (onHover) {
      canvas.addEventListener("mouseenter", () => {
        onHover(true, { value: currentValue, max });
      });
      canvas.addEventListener("mouseleave", () => {
        onHover(false);
      });
    }
    if (tooltip) canvas.title = tooltip;
  };

  const initWidget = () => {
    const ariaMax = Number(max) > 0 ? Number(max) : 0;
    const ariaNow = Math.min(Math.max(Number(value) || 0, 0), ariaMax);
    container = WidgetFactory({
      tag: "div",
      widgetName: "CircularBar",
      // The arc is painted into a canvas, which is one anonymous rectangle to a
      // reader. The role and the three numbers are the whole of what the ring
      // means, and they are cheap to keep true.
      role: "progressbar",
      "aria-valuemin": "0",
      "aria-valuemax": String(ariaMax),
      "aria-valuenow": String(ariaNow),
      ...(indeterminateMode ? { "aria-busy": "true" } : {}),
      ...(label ? { "aria-label": label } : { "aria-label": "Circular bar" }),
      display: isFixedSize ? "inline-block" : "block",
      // Through toREM like every other box: a bare px size ignored the
      // reader's base font while the ring text around it scaled.
      width: isFixedSize ? toREM(fixedSize) : "100%",
      height: isFixedSize ? toREM(fixedSize) : "auto",
      ...rest,
    });
    canvas = document.createElement("canvas");
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "auto";
    canvas.style.aspectRatio = "1 / 1";
    container.appendChild(canvas);
    ctx = canvas.getContext("2d");
    updateCanvasSize();
    if (!isFixedSize && typeof ResizeObserver !== "undefined") {
      stopWatchingResize = watchResize(container, () => resizeCanvas());
    } else if (!isFixedSize) window.addEventListener("resize", resizeCanvas);
    startAnimation();
    setupEvents();
    if (ref && typeof ref === "function") ref(canvas);
  };

  initWidget();

  container.onUnmount(() => {
    if (animationId) cancelAnimationFrame(animationId);
    if (stopWatchingResize) stopWatchingResize();
    else window.removeEventListener("resize", resizeCanvas);
  });

  container.updateValue = (newValue, newMax = null) => {
    if (newMax !== null) {
      max = newMax;
      container.setAttribute("aria-valuemax", String(Number(max) > 0 ? Number(max) : 0));
    }
    const safeMax = Number(max) > 0 ? Number(max) : 0;
    value = Math.min(Math.max(Number(newValue) || 0, 0), safeMax);
    // The announced value is the target of the animation, not the frame it is
    // drawing: a reader who hears the sweep would hear a different number every
    // time they asked.
    container.setAttribute("aria-valuenow", String(value));
    startAnimation();
  };

  // `value`/`max` are this widget's own state: letting them reach the factory
  // root set junk attributes while the ring kept drawing the old numbers.
  composeUpdate(
    container,
    ["value", "max", "label", "color", "strokeWidth", "size", "indeterminate"],
    (next) => {
    if (next.indeterminate !== undefined) {
      indeterminateMode = Boolean(next.indeterminate);
      container.setAttribute("aria-busy", indeterminateMode ? "true" : "false");
      startAnimation();
    }
    if (next.color !== undefined) {
      color = next.color;
      drawStatic();
    }
    if (next.strokeWidth !== undefined) {
      strokeWidth = Math.max(0, Number(next.strokeWidth) || 0);
      drawStatic();
    }
    if (next.size !== undefined) {
      size = next.size;
      container.update({ width: toREM(size), height: toREM(size), display: "inline-block" });
      resizeCanvas();
    }
    if (next.label !== undefined) {
      if (next.label) container.setAttribute("aria-label", String(next.label));
      else container.setAttribute("aria-label", "Circular bar");
    }
    if (next.value !== undefined || next.max !== undefined) {
      container.updateValue(
        next.value !== undefined ? next.value : value,
        next.max !== undefined ? next.max : null,
      );
    }
  });

  return container;
};

export default CircularBar;
