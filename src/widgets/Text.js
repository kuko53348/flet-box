/**
 * @file Text.js
 * @description Text rendering with heading types and inline styles
 * (bold/italic/underline/strikethrough/code), built on a single factory root.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";

const styleMap = {
  bold: "strong",
  italic: "em",
  underline: "u",
  strikethrough: "del",
  mark: "mark",
  small: "small",
  code: "code",
};

// `verticalAlign` (top/middle/bottom, flex values pass through) aligns the
// text inside its own box. That needs a flex root: a plain inline span has
// no cross axis to distribute, which is why justifyContent alone on Text
// used to do nothing. The flex root only engages when vertical alignment
// is asked for (verticalAlign or an explicit justifyContent); without a
// `height` taller than the content there is nothing to distribute.
const VERTICAL_ALIGN_MAP = {
  top: "flex-start",
  middle: "center",
  bottom: "flex-end",
};

export const Text = (props = {}) => {
  let {
    text,
    value,
    children,
    size = 16, // ✅ default value
    color = colors.textSecondary,
    backgroundColor = "transparent",
    weight = "normal",
    align,
    verticalAlign,
    type,
    italic = false,
    styles: textStyles = [],
    ...rest
  } = props;

  const textContent = text || value || children || "";

  let baseTag = "span";
  const headingTags = {
    h1: "h1",
    h2: "h2",
    h3: "h3",
    h4: "h4",
    h5: "h5",
    h6: "h6",
    p: "p",
  };
  if (type && headingTags[type]) baseTag = headingTags[type];

  // FIX [TEXT-1]: guard against `styles: null` — Array.isArray(null) is false
  // but `[...null]` throws; an explicit null means "no styles", same as [].
  const safeStyles = Array.isArray(textStyles) ? textStyles : [];

  const cssStyles = {
    fontSize: size,
    fontWeight: weight,
    color: color,
    backgroundColor: backgroundColor,
    textAlign: align,
    margin: 0,
    padding: 0,
  };

  if (type === "h1" || type === "h2") cssStyles.marginBottom = "0.5em";
  if (type === "p") cssStyles.marginBottom = "1em";

  if (
    safeStyles.includes("underline") &&
    safeStyles.includes("strikethrough")
  ) {
    cssStyles.textDecoration = "underline line-through";
  } else if (safeStyles.includes("underline")) {
    cssStyles.textDecoration = "underline";
  } else if (safeStyles.includes("strikethrough")) {
    cssStyles.textDecoration = "line-through";
  }

  // `italic` is a documented prop, not only a `styles` entry: render it as the
  // semantic wrapper every other text style already uses (`<em>`), so it goes
  // through the engine instead of leaking an unregistered CSS prop into it.
  const italicOn = italic === true || safeStyles.includes("italic");

  // `align` sets text-align, which only has an effect on a block-level box.
  // Text renders a `<span>` (inline) by default, so make it a block when
  // aligned; `<p>`/`<h1>`… are already block-level. An explicit width or
  // height is equally meaningless on an inline box (the engine paints them
  // but inline layout ignores both), so those also make it a block —
  // otherwise resizing a Text by its props appears to do nothing.
  if (align || rest.width !== undefined || rest.height !== undefined) cssStyles.display = "block";

  const mappedVertical = verticalAlign === undefined
    ? undefined
    : (VERTICAL_ALIGN_MAP[verticalAlign] ?? verticalAlign);
  const flexVertical = verticalAlign !== undefined || rest.justifyContent !== undefined;

  // ✅ Instead of 'textContent', use 'text' (which is in translateProps)
  let element = WidgetFactory({
    tag: baseTag,
    widgetName: "Text",
    text: textContent, // ✅ CHANGED: text instead of textContent
    ...cssStyles,
    ...(flexVertical
      ? {
          display : "flex",
          flexDirection: "column",
          ...(mappedVertical !== undefined ? { justifyContent : mappedVertical } : null),
        }
      : null),
    ...rest,
  });

  const orderedStyles = [...safeStyles].reverse();
  if (italicOn && !safeStyles.includes("italic")) orderedStyles.unshift("italic");
  for (const style of orderedStyles) {
    const tag = styleMap[style];
    if (tag && style !== "underline" && style !== "strikethrough") {
      const wrapper = WidgetFactory({
        tag: tag,
        margin: 0,
        padding: 0,
        child: element,
      });
      element = wrapper;
    }
  }

  return element;
};

export default Text;
