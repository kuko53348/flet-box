/**
 * @file ProgressBar.js
 * @description Linear progress bar (determinate/indeterminate) using shared keyframes.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { injectKeyframes } from "../utils/styleInjector.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { markMotionLoop } from "../animations/motion.js";

import { toREM } from "../utils/units.js";

export const ProgressBar = (props = {}) => {
  let {
    value = 0,
    max = 100,
    height = 8,
    width = "100%",
    color = colors.primary,
    backgroundColor = colors.border,
    borderRadius,
    label,
    showValue = false,
    valuePosition = "right",
    indeterminate = false,
    striped = false,
    animatedStripes = false,
    ...rest
  } = props;

  // A negative max clamped the value below zero (aria-valuenow="-5").
  const safeMaxOf = (v) => (Number(v) > 0 ? Number(v) : 0);
  let progressValue = Math.min(Math.max(Number(value) || 0, 0), safeMaxOf(max));
  // Guard against max === 0 to avoid NaN% in the fill and the aria attribute.
  let percentage = safeMaxOf(max) > 0 ? (progressValue / safeMaxOf(max)) * 100 : 0;
  const finalBorderRadius =
    borderRadius !== undefined ? borderRadius : height / 2;
  const isColumn = valuePosition === "top" || valuePosition === "bottom";

  // Createste fill bar
  const fill = WidgetFactory({
    width: indeterminate ? "100%" : `${percentage}%`,
    height: "100%",
    backgroundColor: color,
    borderRadius:
      typeof finalBorderRadius === "number"
        ? toREM(finalBorderRadius)
        : finalBorderRadius,
    transition: indeterminate ? "none" : "width 0.3s ease",
    position: "relative",
    ...(striped || indeterminate
      ? {
        bgImage: `repeating-linear-gradient(45deg, rgba(255,255,255,0.15) 0px, rgba(255,255,255,0.15) 10px, transparent 10px, transparent 20px)`,
        bgSize: "28px 28px",
      }
      : {}),
  });

  // Animated stripes
  if (animatedStripes || indeterminate) {
    fill.style.animation = `progress-stripes ${indeterminate ? "1.5s" : "0.5s"} linear infinite`;
    markMotionLoop(fill);
    injectKeyframes(
      "progress-stripes",
      "0% { background-position: 0 0; } 100% { background-position: 28px 0; }",
    );
  }

  // Indeterminate animation
  if (indeterminate) {
    fill.style.width = "50%";
    fill.style.transform = "translateX(-100%)";
    fill.style.animation = "indeterminate-progress 1.5s ease-in-out infinite";
    markMotionLoop(fill);
    injectKeyframes(
      "indeterminate-progress",
      "0% { transform: translateX(-100%); } 50% { transform: translateX(0%); } 100% { transform: translateX(100%); }",
      "indeterminate-progress-style",
    );
  }

  // Track background. In column mode `flex: 1` grows along the cross
  // (vertical) axis and collapses the width to content; a column bar needs
  // an explicit full width instead.
  const track = WidgetFactory({
    ...(isColumn ? { flex: "none", width: "100%" } : { flex: 1 }),
    height: toREM(height),
    backgroundColor: backgroundColor,
    borderRadius:
      typeof finalBorderRadius === "number"
        ? toREM(finalBorderRadius)
        : finalBorderRadius,
    overflow: "hidden",
    position: "relative",
    child: fill,
  });

  // Build children array for main container
  const children = [];

  // The label span always exists in its slot (hidden without a label): a
  // span created only when a label was passed at construction could never
  // appear later, so update({label}) changed aria-label but showed nothing.
  let labelElRef = null;
  const makeLabelSpan = () => {
    labelElRef = WidgetFactory({
      tag: "span",
      textContent: label ?? "",
      fontSize: "12px",
      color: colors.textSecondary,
      whiteSpace: "nowrap",
      display: label ? undefined : "none",
    });
    return labelElRef;
  };

  // Label (left or top)
  if (valuePosition === "left" || valuePosition === "top") {
    children.push(makeLabelSpan());
  }

  children.push(track);

  // Label (right or bottom)
  if (valuePosition === "right" || valuePosition === "bottom") {
    children.push(makeLabelSpan());
  }

  // Value percentage.
  // FIX: guardo referencia directa al span del valor (`valueElRef`) en vez de
  // querySelector("span:last-child") - the old version could
  // write the percentage inside the label (if the label was at the
  // derecha, era el último span) y el check `valueEl !== label` nunca fallaba
  // porque `label` era un string.
  let valueElRef = null;
  if (showValue && !indeterminate) {
    valueElRef = WidgetFactory({
      tag: "span",
      textContent: `${Math.round(percentage)}%`,
      fontSize: "12px",
      color: colors.textSecondary,
      fontWeight: "500",
      whiteSpace: "nowrap",
      minWidth: "40px",
      textAlign: "right",
    });

    if (valuePosition === "left" || valuePosition === "top") {
      children.unshift(valueElRef);
    } else {
      children.push(valueElRef);
    }
  }

  // Main container
  const container = WidgetFactory({
    widgetName: "ProgressBar",
    // A bar is a picture of a number, and a picture says nothing. The role is what
    // lets a reader hear the number instead: `aria-valuenow` is the same value the
    // fill width is drawn from.
    role: "progressbar",
    "aria-valuemin": "0",
    "aria-valuemax": String(safeMaxOf(max)),
    // An indeterminate bar has no progress to report — giving it a number would be
    // a confident lie, so it is left to `aria-busy` and the label.
    ...(indeterminate
      ? { "aria-busy": "true" }
      : { "aria-valuenow": String(progressValue) }),
    ...(label ? { "aria-label": label } : null),
    display: "flex",
    flexDirection: isColumn ? "column" : "row",
    alignItems: "center",
    gap: "8px",
    width: toREM(width),
    children: children,
    ...rest,
  });

  // Public methods
  const updateProgress = (newValue) => {
    if (indeterminate) return;
    const safeMax = safeMaxOf(max);
    progressValue = Math.min(Math.max(Number(newValue) || 0, 0), safeMax);
    percentage = safeMax > 0 ? (progressValue / safeMax) * 100 : 0;
    fill.style.width = `${percentage}%`;
    // The announced number has to be the drawn number: a reader kept on the build
    // value would hear "0%" while the bar filled.
    container.setAttribute("aria-valuenow", String(progressValue));

    if (valueElRef) {
      valueElRef.textContent = `${Math.round(percentage)}%`;
    }
  };

  Object.defineProperty(container, "value", {
    get: () => progressValue,
    set: (newVal) => updateProgress(newVal),
    enumerable: true,
  });

  container.updateProgress = updateProgress;
  container.getValue = () => progressValue;
  container.setValue = updateProgress;

  // `value`/`max`/`label` through update() follow the same paths as the
  // imperative setters instead of landing as junk props on the container.
  composeUpdate(container, ["value", "max", "label", "color", "height", "width"], (next) => {
    if (next.max !== undefined) {
      max = next.max;
      container.setAttribute("aria-valuemax", String(safeMaxOf(max)));
    }
    if (next.value !== undefined) updateProgress(next.value);
    else if (next.max !== undefined) updateProgress(progressValue);
    if (next.color !== undefined) fill.style.backgroundColor = next.color;
    if (next.height !== undefined) track.style.height = toREM(next.height);
    if (next.width !== undefined) container.style.width = toREM(next.width);
    if (next.label !== undefined) {
      if (next.label) container.setAttribute("aria-label", String(next.label));
      else container.removeAttribute("aria-label");
      if (labelElRef) {
        labelElRef.textContent = next.label == null ? "" : String(next.label);
        labelElRef.style.display = next.label ? "" : "none";
      }
    }
  });

  return container;
};

export default ProgressBar;
