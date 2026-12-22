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
    // The painted bar's thickness, when the box and the bar differ.
    barHeight,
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
  const trackThickness = barHeight ?? height;
  const finalBorderRadius =
    borderRadius !== undefined ? borderRadius : trackThickness / 2;
  let isColumn = valuePosition === "top" || valuePosition === "bottom";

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

  // The stripes (background-position) and the indeterminate sweep (transform)
  // can run at once. Writing `animation` twice kept only the last one, so an
  // indeterminate striped bar lost its stripes; they are joined instead.
  const fillAnimations = [];

  // Animated stripes
  if (animatedStripes || indeterminate) {
    injectKeyframes(
      "progress-stripes",
      "0% { background-position: 0 0; } 100% { background-position: 28px 0; }",
    );
    fillAnimations.push(
      `progress-stripes ${indeterminate ? "1.5s" : "0.5s"} linear infinite`,
    );
  }

  // Indeterminate animation
  if (indeterminate) {
    fill.style.width = "50%";
    fill.style.transform = "translateX(-100%)";
    injectKeyframes(
      "indeterminate-progress",
      "0% { transform: translateX(-100%); } 50% { transform: translateX(0%); } 100% { transform: translateX(100%); }",
      "indeterminate-progress-style",
    );
    fillAnimations.push("indeterminate-progress 1.5s ease-in-out infinite");
  }

  if (fillAnimations.length) {
    fill.style.animation = fillAnimations.join(", ");
    markMotionLoop(fill);
  }

  // Track background. In column mode `flex: 1` grows along the cross
  // (vertical) axis and collapses the width to content; a column bar needs
  // an explicit full width instead.
  const track = WidgetFactory({
    ...(isColumn ? { flex: "none", width: "100%" } : { flex: 1 }),
    height: toREM(trackThickness),
    backgroundColor: backgroundColor,
    borderRadius:
      typeof finalBorderRadius === "number"
        ? toREM(finalBorderRadius)
        : finalBorderRadius,
    overflow: "hidden",
    position: "relative",
    child: fill,
  });
  track.setAttribute("data-fb-progress-track", "");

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
  const makeValueSpan = () =>
    WidgetFactory({
      tag: "span",
      textContent: `${Math.round(percentage)}%`,
      fontSize: "12px",
      color: colors.textSecondary,
      fontWeight: "500",
      whiteSpace: "nowrap",
      minWidth: "40px",
      textAlign: "right",
    });
  if (showValue && !indeterminate) {
    valueElRef = makeValueSpan();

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
    // The box is only announced when the caller asked for a bar thinner than it.
    ...(barHeight !== undefined ? { height: toREM(height) } : {}),
    children: children,
    ...rest,
  });

  // The live picture: every state prop (indeterminate, striped, animated
  // stripes) repaints through here instead of staying at its construction look.
  const STRIPES =
    "repeating-linear-gradient(45deg, rgba(255,255,255,0.15) 0px, rgba(255,255,255,0.15) 10px, transparent 10px, transparent 20px)";
  const layoutChildren = () => {
    const list = [];
    const leading = valuePosition === "left" || valuePosition === "top";
    if (leading && valueElRef && !indeterminate) list.push(valueElRef);
    if (leading && labelElRef) list.push(labelElRef);
    list.push(track);
    if (!leading && labelElRef) list.push(labelElRef);
    if (!leading && valueElRef && !indeterminate) list.push(valueElRef);
    container.replaceChildren(...list);
  };
  const syncFill = () => {
    if (indeterminate) {
      fill.style.width = "50%";
      fill.style.transform = "translateX(-100%)";
      fill.style.transition = "none";
    } else {
      fill.style.width = `${percentage}%`;
      fill.style.transform = "";
      fill.style.transition = "width 0.3s ease";
    }
    if (striped || indeterminate) {
      fill.style.backgroundImage = STRIPES;
      fill.style.backgroundSize = "28px 28px";
    } else {
      fill.style.backgroundImage = "";
      fill.style.backgroundSize = "";
    }
    const animations = [];
    if (animatedStripes || indeterminate) {
      injectKeyframes(
        "progress-stripes",
        "0% { background-position: 0 0; } 100% { background-position: 28px 0; }",
      );
      animations.push(`progress-stripes ${indeterminate ? "1.5s" : "0.5s"} linear infinite`);
    }
    if (indeterminate) {
      injectKeyframes(
        "indeterminate-progress",
        "0% { transform: translateX(-100%); } 50% { transform: translateX(0%); } 100% { transform: translateX(100%); }",
        "indeterminate-progress-style",
      );
      animations.push("indeterminate-progress 1.5s ease-in-out infinite");
    }
    fill.style.animation = animations.join(", ");
    if (animations.length) markMotionLoop(fill);
    if (indeterminate) {
      container.setAttribute("aria-busy", "true");
      container.removeAttribute("aria-valuenow");
      if (valueElRef) {
        valueElRef.remove();
        valueElRef = null;
      }
    } else {
      container.removeAttribute("aria-busy");
      container.setAttribute("aria-valuenow", String(progressValue));
      if (showValue && !valueElRef) valueElRef = makeValueSpan();
      else if (valueElRef) valueElRef.textContent = `${Math.round(percentage)}%`;
    }
  };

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
  composeUpdate(container, ["value", "max", "label", "color", "height", "barHeight", "width", "indeterminate", "striped", "animatedStripes", "valuePosition"], (next) => {
    if (next.barHeight !== undefined) {
      barHeight = next.barHeight;
      const thickness = barHeight ?? height;
      track.style.height = toREM(thickness);
      container.style.height = barHeight === null ? "" : toREM(height);
      const radius = borderRadius !== undefined ? borderRadius : thickness / 2;
      const cssRadius = typeof radius === "number" ? toREM(radius) : radius;
      track.style.borderRadius = toREM(cssRadius);
      fill.style.borderRadius = toREM(cssRadius);
    }
    if (next.indeterminate !== undefined) {
      indeterminate = Boolean(next.indeterminate);
      syncFill();
      layoutChildren();
    }
    if (next.striped !== undefined) {
      striped = Boolean(next.striped);
      syncFill();
    }
    if (next.animatedStripes !== undefined) {
      animatedStripes = Boolean(next.animatedStripes);
      syncFill();
    }
    if (next.valuePosition !== undefined) {
      valuePosition = next.valuePosition;
      isColumn = valuePosition === "top" || valuePosition === "bottom";
      container.style.flexDirection = isColumn ? "column" : "row";
      layoutChildren();
    }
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
