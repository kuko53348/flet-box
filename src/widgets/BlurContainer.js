/**
 * @file BlurContainer.js
 * @description One wrapper that sizes to its content and paints a single
 * blurred canvas behind it. The wrapper, the back layer and the front
 * content all share the same `borderRadius`, so the clipped edges match
 * exactly, while whatever sits in `child`/`children` stays sharp in front:
 * only the back layer takes the blur. The back layer is the widget's
 * "canvas": it takes an optional background image (or a translucent color
 * tint), the blur amount, and the wrapper takes the border radius, an
 * optional border and shadow. With no image the blur is a backdrop blur —
 * frosted glass over whatever sits behind the widget — so no image is
 * ever required.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Container } from "./Container.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { SHADOW_LEVELS } from "../tools/index.js";

const DEFAULT_BLUR = 6;
const DEFAULT_RADIUS = 16;

const amountOf = (value) => (value === true ? DEFAULT_BLUR : Number(value) || 0);
// Same depth scale as Card: a level number becomes a real shadow (a bare
// number in box-shadow is dropped by CSS), a string is used as-is.
const shadowFromElevation = (value) =>
  typeof value === "string" ? value : SHADOW_LEVELS[value] ?? SHADOW_LEVELS[2];
const asList = (value) => (value == null ? [] : Array.isArray(value) ? value : [value]);

/**
 * A content-sized wrapper with one blurred canvas behind its content.
 *
 * @param {Object} [props]
 * @param {Array|Object|string} [props.children] - Front content, kept sharp above the blurred canvas.
 * @param {Object|string} [props.child] - Single front child; `children` wins when both are set.
 * @param {number} [props.blur=6] - Blur amount (px) of the back canvas; 0 keeps it sharp. `bgBlur` and `backdropBlur` are aliases (precedence: blur, then bgBlur, then backdropBlur).
 * @param {number} [props.bgBlur] - Alias of `blur`.
 * @param {number} [props.backdropBlur] - Alias of `blur`, consumed here instead of reaching the wrapper: with no image it is the frosted-glass amount of the canvas.
 * @param {string} [props.bgImage] - Background image of the back canvas, blurred by `blur`.
 * @param {string} [props.bgSize] - Background size of the canvas image.
 * @param {string} [props.bgPosition] - Background position of the canvas image.
 * @param {string} [props.bgRepeat] - Background repeat of the canvas image.
 * @param {string} [props.backgroundColor] - Canvas tint under the image (or the frosted fill without one); `bgColor` is an alias.
 * @param {string} [props.bgColor] - Alias of `backgroundColor`.
 * @param {number|string} [props.borderRadius=16] - Corner radius applied to the wrapper, the canvas and the front content alike.
 * @param {string} [props.shadow] - Box shadow of the wrapper. `boxShadow` is an alias.
 * @param {string} [props.boxShadow] - Alias of `shadow`.
 * @param {string} [props.border] - Border drawn around the wrapper, clipped to the same radius.
 * @param {number} [props.opacity] - Opacity of the whole widget (the common prop). For the canvas only, use `bgOpacity`.
 * @param {number} [props.bgOpacity] - Opacity of the back canvas only; the content stays opaque.
 * @param {number|string} [props.elevation] - Shadow depth level (SHADOW_LEVELS, as in Card) or a shadow string; `shadow`/`boxShadow` win over it.
 * @returns {HTMLElement} The wrapper root, sized to its content by default.
 */
export const BlurContainer = (props = {}) => {
  const {
    children,
    child,
    blur,
    bgBlur,
    backdropBlur,
    bgImage,
    bgSize,
    bgPosition,
    bgRepeat,
    backgroundColor,
    bgColor,
    borderRadius,
    shadow,
    boxShadow,
    elevation,
    border,
    bgOpacity,
    width,
    maxWidth,
    ...rest
  } = props;

  let items = children ?? child ?? [];
  let blurAmount = amountOf(blur ?? bgBlur ?? backdropBlur ?? DEFAULT_BLUR);
  let image = bgImage;
  let size = bgSize;
  let position = bgPosition;
  let repeat = bgRepeat;
  let tint = backgroundColor ?? bgColor;
  let radius = borderRadius ?? DEFAULT_RADIUS;
  let shadowValue = shadow ?? boxShadow ?? (elevation !== undefined ? shadowFromElevation(elevation) : undefined);
  let borderValue = border;
  let layerOpacity = bgOpacity;

  const rebuild = () => {
    widget.replaceChildren();
    widget.style.borderRadius = typeof radius === "number" ? `${radius}px` : radius ?? "";
    widget.style.boxShadow = shadowValue ?? "";
    widget.style.border = borderValue ?? "";

    // The back canvas: exactly the wrapper's box (inset 0 of a wrapper that
    // hugs its content), with the same radius, clipped by its own overflow.
    const back = Container({
      pos: "absolute",
      inset: 0,
      overflow: "hidden",
      borderRadius: radius,
      // With an image the canvas layer blur applies; without one the blur
      // is a backdrop blur (frosted glass) — either way only the canvas
      // blurs, never the front content.
      ...(image
        ? {
            bgBlur : blurAmount,
            bgImage: image,
            ...(size ? { bgSize : size } : {}),
            ...(position ? { bgPosition : position } : {}),
            ...(repeat ? { bgRepeat : repeat } : {}),
          }
        : blurAmount
          ? { backdropBlur : blurAmount }
          : {}),
      ...(tint ? { backgroundColor : tint } : {}),
      ...(layerOpacity !== undefined ? { opacity : layerOpacity } : {}),
    });

    // The front content: positioned above the canvas so the blur never
    // reaches it, whatever the content is.
    const front = Container({
      pos: "relative",
      zIndex: 1,
      overflow: "visible",
      borderRadius: radius,
      children: asList(items),
    });

    widget.append(back, front);
  };

  const widget = WidgetFactory({
    widgetName: "BlurContainer",
    display: "flex",
    flexDirection: "column",
    pos: "relative",
    overflow: "hidden",
    width: width ?? "fit-content",
    maxWidth: maxWidth ?? "100%",
    borderRadius: radius,
    ...(shadowValue ? { boxShadow : shadowValue } : {}),
    ...(borderValue ? { border : borderValue } : {}),
    ...rest,
  });

  rebuild();

  composeUpdate(
    widget,
    [
      "children", "child", "blur", "bgBlur", "backdropBlur", "bgImage", "bgSize",
      "bgPosition", "bgRepeat", "backgroundColor", "bgColor", "borderRadius",
      "shadow", "boxShadow", "elevation", "border", "bgOpacity",
    ],
    (next) => {
      if (next.children !== undefined || next.child !== undefined) items = next.children ?? next.child;
      if (next.blur !== undefined || next.bgBlur !== undefined || next.backdropBlur !== undefined) blurAmount = amountOf(next.blur ?? next.bgBlur ?? next.backdropBlur);
      if (next.bgImage !== undefined) image = next.bgImage;
      if (next.bgSize !== undefined) size = next.bgSize;
      if (next.bgPosition !== undefined) position = next.bgPosition;
      if (next.bgRepeat !== undefined) repeat = next.bgRepeat;
      if (next.backgroundColor !== undefined || next.bgColor !== undefined) tint = next.backgroundColor ?? next.bgColor;
      if (next.borderRadius !== undefined) radius = next.borderRadius;
      if (next.shadow !== undefined || next.boxShadow !== undefined || next.elevation !== undefined) {
        shadowValue = next.shadow ?? next.boxShadow ?? (next.elevation !== undefined ? shadowFromElevation(next.elevation) : shadowValue);
      }
      if (next.border !== undefined) borderValue = next.border;
      if (next.bgOpacity !== undefined) layerOpacity = next.bgOpacity;
      rebuild();
    },
  );

  return widget;
};

export default BlurContainer;
