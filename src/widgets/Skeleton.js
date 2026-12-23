/**
 * @file Skeleton.js
 * @description Loading placeholder (pulse/wave) using globally injected keyframes.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { markMotionLoop } from "../animations/motion.js";
import { colors } from "../utils/themes.js";
import { injectKeyframes } from "../utils/styleInjector.js";
import { composeUpdate } from "../utils/composeUpdate.js";

import { toREM } from "../utils/units.js";

export const Skeleton = (props = {}) => {
  let {
    variant = "text", // 'text', 'circular', 'avatar', 'image', 'card', 'listTile', 'button'
    width,
    height,
    borderRadius,
    animation = "pulse", // 'pulse', 'wave', 'none'
    count = 1,
    gap = 8,

    // Color props for consistency
    bgColor = colors.gray200,
    highlightColor = colors.gray100,
    shimmerColor,
    child,
    content,
    direction = "ltr",

    // Animation timing
    pulseDuration = "1.5s",
    waveDuration = "1.5s",

    // Everything the widget does not own goes to the engine, like every
    // widget that extends CommonProps.
    ...rest
  } = props;

  // Default dimensions based on variant
  const getDefaultDimensions = () => {
    switch (variant) {
      case "text":
        return { width: "100%", height: 16, borderRadius: 4 };
      case "circular":
        return { width: 48, height: 48, borderRadius: "50%" };
      case "avatar":
        return { width: 40, height: 40, borderRadius: "50%" };
      case "image":
        return { width: "100%", height: 150, borderRadius: 8 };
      case "card":
        return { width: "100%", height: 120, borderRadius: 12 };
      case "listTile":
        return { width: "100%", height: 56, borderRadius: 8 };
      // The shape a button actually has: 40 units tall (the Fitts floor the Button
      // preset uses) with the Button's own 16-unit corner, not an invented 36x24
      // pill — a skeleton that does not match the control it replaces reads as a
      // layout shift when the real one loads.
      case "button":
        return { width: 120, height: 40, borderRadius: 16 };
      default:
        return { width: "100%", height: 20, borderRadius: 4 };
    }
  };

  let finalWidth;
  let finalHeight;
  let finalBorderRadius;
  const syncDimensions = () => {
    const defaults = getDefaultDimensions();
    finalWidth = width !== undefined ? width : defaults.width;
    finalHeight = height !== undefined ? height : defaults.height;
    finalBorderRadius =
      borderRadius !== undefined ? borderRadius : defaults.borderRadius;
  };
  syncDimensions();

  // A duration inside the `animation` shorthand needs its unit: a bare
  // `1500` invalidates the whole declaration and the placeholder stops
  // animating (while still being marked as a motion loop).
  const timeOf = (value, fallback) => {
    if (typeof value === "number") {
      return Number.isFinite(value) && value >= 0 ? `${value}ms` : fallback;
    }
    return typeof value === "string" && value.trim() ? value : fallback;
  };

  // Animation styles
  const directionConfig = {
    ltr: { angle: "90deg", from: "200% 0", to: "-200% 0", size: "200% 100%" },
    rtl: { angle: "270deg", from: "-200% 0", to: "200% 0", size: "200% 100%" },
    ttb: { angle: "0deg", from: "0 200%", to: "0 -200%", size: "100% 200%" },
    btt: { angle: "180deg", from: "0 -200%", to: "0 200%", size: "100% 200%" },
  };
  const waveName = (dir) => `skeleton-wave-${dir}`;

  const getAnimationStyle = () => {
    if (animation === "pulse") {
      return {
        animation: `skeleton-pulse ${timeOf(pulseDuration, "1.5s")} ease-in-out infinite`,
      };
    }
    if (animation === "wave") {
      // `shimmerColor` names the band the wave carries; `highlightColor` is the
      // token it falls back to, so either prop alone paints the shimmer.
      const band = shimmerColor ?? highlightColor;
      const dir = directionConfig[direction] ?? directionConfig.ltr;
      const name = waveName(direction);
      injectKeyframes(
        name,
        `0% { background-position: ${dir.from}; } 100% { background-position: ${dir.to}; }`,
      );
      return {
        // `gradient` and `bgSize` are the registered names for `background` and
        // `background-size`. The angle/position follow `direction` so the same
        // skeleton can sweep horizontally or vertically.
        gradient: `linear-gradient(${dir.angle}, ${bgColor} 25%, ${band} 50%, ${bgColor} 75%)`,
        bgSize: dir.size,
        animation: `${name} ${timeOf(waveDuration, "1.5s")} ease-in-out infinite`,
      };
    }
    return {};
  };

  // Build specific variant structure using WidgetFactory
  const buildVariant = () => {
    // Button variant
    if (variant === "button") {
      return WidgetFactory({
        tag: "div",
        width: toREM(finalWidth),
        height:
          toREM(finalHeight),
        backgroundColor: bgColor,
        borderRadius: toREM(finalBorderRadius),
        ...getAnimationStyle(),
      });
    }

    // ListTile variant
    if (variant === "listTile") {
      const container = WidgetFactory({
        tag: "div",
        display: "flex",
        alignItems: "center",
        gap: 12,
        width: "100%",
      });

      const avatar = WidgetFactory({
        tag: "div",
        width: 40,
        height: 40,
        backgroundColor: bgColor,
        borderRadius: "50%",
        flexShrink: 0,
        ...getAnimationStyle(),
      });
      container.appendChild(avatar);

      const textContainer = WidgetFactory({
        tag: "div",
        flex: 1,
        display: "flex",
        flexDirection: "column",
        gap: 8,
      });

      const line1 = WidgetFactory({
        tag: "div",
        width: "80%",
        height: 14,
        backgroundColor: bgColor,
        borderRadius: 4,
        ...getAnimationStyle(),
      });

      const line2 = WidgetFactory({
        tag: "div",
        width: "60%",
        height: 12,
        backgroundColor: bgColor,
        borderRadius: 4,
        ...getAnimationStyle(),
      });

      textContainer.appendChild(line1);
      textContainer.appendChild(line2);
      container.appendChild(textContainer);

      return container;
    }

    // Card variant
    if (variant === "card") {
      const container = WidgetFactory({
        tag: "div",
        display: "flex",
        flexDirection: "column",
        gap: 12,
        width: "100%",
      });

      const imageArea = WidgetFactory({
        tag: "div",
        width: "100%",
        height: 120,
        backgroundColor: bgColor,
        borderRadius: 8,
        ...getAnimationStyle(),
      });
      container.appendChild(imageArea);

      const textLines = WidgetFactory({
        tag: "div",
        display: "flex",
        flexDirection: "column",
        gap: 8,
        paddingHorizontal: 8,
      });

      const line1 = WidgetFactory({
        tag: "div",
        width: "90%",
        height: 16,
        backgroundColor: bgColor,
        borderRadius: 4,
        ...getAnimationStyle(),
      });

      const line2 = WidgetFactory({
        tag: "div",
        width: "70%",
        height: 12,
        backgroundColor: bgColor,
        borderRadius: 4,
        ...getAnimationStyle(),
      });

      textLines.appendChild(line1);
      textLines.appendChild(line2);
      container.appendChild(textLines);

      return container;
    }

    // Simple variants (text, circular, avatar, image)
    return WidgetFactory({
      tag: "div",
      width: toREM(finalWidth),
      height:
        toREM(finalHeight),
      backgroundColor: bgColor,
      borderRadius: toREM(finalBorderRadius),
      ...getAnimationStyle(),
    });
  };

  // Createste multiple items container using WidgetFactory
  const container = WidgetFactory({
    tag: "div",
    widgetName: "Skeleton",
    display: "flex",
    flexDirection: "column",
    gap: toREM(gap),
    width: "100%",
    ...rest,
  });

  const rebuild = () => {
    syncDimensions();
    container.replaceChildren();
    const childNode = child ?? content;
    for (let i = 0; i < count; i++) {
      let placeholder;
      if (childNode != null) {
        // Content mode: the sheen sweeps behind/around the real content inside
        // a clipped box instead of a bare shape.
        placeholder = WidgetFactory({
          tag: "div",
          overflow: "hidden",
          borderRadius: toREM(finalBorderRadius),
          width: toREM(finalWidth),
          height: toREM(finalHeight),
          ...getAnimationStyle(),
        });
        if (childNode.nodeType === 1) placeholder.appendChild(childNode);
        else placeholder.appendChild(WidgetFactory({ tag: "span", textContent: String(childNode) }));
      } else {
        placeholder = buildVariant();
      }
      // The shimmer is an endless loop: the marker is what lets the
      // reduced-motion rule switch it off.
      if (placeholder.style && placeholder.style.animation) markMotionLoop(placeholder);
      placeholder.querySelectorAll("[style*='animation']").forEach(markMotionLoop);
      container.appendChild(placeholder);
    }
  };
  rebuild();

  // Variant/dims/colors/count/gap through update() rebuild the placeholders
  // instead of landing as junk styles on the container (docs promise
  // variant switching via the reactive setter path).
  composeUpdate(
    container,
    [
      "variant", "width", "height", "borderRadius", "animation", "count",
      "gap", "bgColor", "highlightColor", "shimmerColor", "pulseDuration",
      "waveDuration", "direction",
    ],
    (next) => {
      let changed = false;
      const assign = (key, apply) => {
        if (next[key] !== undefined) {
          apply(next[key]);
          changed = true;
        }
      };
      assign("variant", (v) => { variant = v; });
      assign("width", (v) => { width = v; });
      assign("height", (v) => { height = v; });
      assign("borderRadius", (v) => { borderRadius = v; });
      assign("animation", (v) => { animation = v; });
      assign("count", (v) => { count = v; });
      assign("gap", (v) => { gap = v; container.style.gap = toREM(gap); });
      assign("bgColor", (v) => { bgColor = v; });
      assign("highlightColor", (v) => { highlightColor = v; });
      assign("shimmerColor", (v) => { shimmerColor = v; });
      assign("pulseDuration", (v) => { pulseDuration = v; });
      assign("waveDuration", (v) => { waveDuration = v; });
      assign("direction", (v) => { direction = v; });
      if (changed) rebuild();
    },
  );

  injectKeyframes(
    "skeleton-pulse",
    "0% { opacity: 1; } 50% { opacity: 0.5; } 100% { opacity: 1; }",
    "skeleton-styles",
  );
  injectKeyframes(
    "skeleton-wave",
    "0% { background-position: 200% 0; } 100% { background-position: -200% 0; }",
  );

  return container;
};

export default Skeleton;
