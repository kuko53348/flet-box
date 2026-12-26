/**
 * @file Text.js
 * @description Text rendering with heading types and inline styles
 * (bold/italic/underline/strikethrough/code), built on a single factory root.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { TextSpan } from "./TextSpan.js";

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
    // A long unbroken token (email, URL, tracking id) wraps instead of
    // bleeding past the right edge of its box.
    overflowWrap: "break-word",
    // Labels are UI, not copy: a press-and-hold must not start a text
    // selection (or the platform callout menu) over them — long-press
    // belongs to the row's own gestures. An explicit `userSelect` prop
    // still wins via ...rest below for text meant to be copied.
    userSelect: "none",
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
          display: "flex",
          flexDirection: "column",
          ...(mappedVertical !== undefined ? { justifyContent: mappedVertical } : null),
        }
      : null),
    ...rest,
  });

  const baseElement = element;
  const hasSpans = Array.isArray(props.spans) && props.spans.length > 0;
  if (hasSpans) {
    baseElement.textContent = "";
    for (const span of props.spans) baseElement.appendChild(TextSpan(span));
  }
  // The iOS/Android long-press callout ("Copy / Share / Search") follows the
  // same press as userSelect:none above; suppress it on the text itself.
  // Applied directly as well as via cssStyles: the prop pipeline drops the
  // `userSelect` key on its way through (computed stayed `auto` in the
  // emulator), and a label must not start a selection anyway. An explicit
  // `userSelect` prop still wins.
  baseElement.style.webkitTouchCallout = "none";
  baseElement.style.userSelect = props.userSelect ?? "none";
  const orderedStyles = [...safeStyles].reverse();
  if (italicOn && !safeStyles.includes("italic")) orderedStyles.unshift("italic");
  if (!hasSpans) for (const style of orderedStyles) {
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

  // Live updates land on the BASE element: letting `text` reach the factory
  // root turned it into a textContent wipe of the outermost style wrapper
  // (the <strong>/<em> around the span), which destroyed the span that
  // carries size/color. `type` cannot retag an existing element, so it is
  // owned here and only its margin rhythm follows; `styles`/`italic` map to
  // their visual equivalents on the base (weight/style/decoration), since
  // the wrapper chain itself is a construction-time structure.
  let currentWeight = weight;
  let currentStyles = [...safeStyles];
  let currentItalic = italic === true;
  const applyDecoration = () => {
    const deco = [];
    if (currentStyles.includes("underline")) deco.push("underline");
    if (currentStyles.includes("strikethrough")) deco.push("line-through");
    baseElement.style.textDecoration = deco.join(" ");
    baseElement.style.fontStyle = currentItalic || currentStyles.includes("italic") ? "italic" : "";
    if (currentStyles.includes("bold")) baseElement.style.fontWeight = "700";
    else if (currentWeight !== undefined) baseElement.style.fontWeight = String(currentWeight);
  };
  // `_originalProps` is also the record Inspector and AnimatedText read the
  // widget's declared props from, so when the returned root IS the base
  // element the owned keys composeUpdate strips are restored here and kept
  // in sync by the handler (the factory re-applies them on update, which is
  // harmless once they hold the current values). For a wrapped Text the
  // record lives on the base element, untouched by the wiring.
  const propsSnapshot =
    element === baseElement && element._originalProps ? { ...element._originalProps } : null;
  const syncOriginal = (key, value) => {
    if (element === baseElement && element._originalProps) element._originalProps[key] = value;
  };
  composeUpdate(
    element,
    [
      "text", "value", "children", "size", "fontSize", "color", "weight", "backgroundColor",
      "align", "verticalAlign", "styles", "italic", "type", "spans",
    ],
    (next) => {
      // Rich text: replace the plain text with the span list when it changes.
      if ("spans" in next) {
        baseElement.textContent = "";
        if (Array.isArray(next.spans)) {
          for (const span of next.spans) baseElement.appendChild(TextSpan(span));
        } else if (next.spans != null) {
          baseElement.textContent = String(next.spans);
        }
        if (baseElement._originalProps) baseElement._originalProps.spans = next.spans;
      }
      // Presence, not ?? chaining: update({text: null}) clears the text
      // instead of falling through to the construction value.
      if ("text" in next || "value" in next || "children" in next) {
        const nextText = next.text ?? next.value ?? next.children;
        const glyph = nextText == null ? "" : String(nextText);
        baseElement.textContent = glyph;
        baseElement._fbAppliedText = glyph;
        if (baseElement._originalProps) baseElement._originalProps.text = glyph;
      }
      if (next.size !== undefined || next.fontSize !== undefined) {
        const nextSize = next.size ?? next.fontSize;
        baseElement.style.fontSize = nextSize == null ? "" : toREM(nextSize);
        syncOriginal("fontSize", nextSize);
      }
      if (next.color !== undefined) {
        baseElement.style.color = next.color ?? "";
        syncOriginal("color", next.color);
      }
      if (next.weight !== undefined) {
        currentWeight = next.weight;
        baseElement.style.fontWeight = next.weight == null ? "" : String(next.weight);
        syncOriginal("fontWeight", next.weight);
      }
      if (next.backgroundColor !== undefined) {
        baseElement.style.backgroundColor = next.backgroundColor ?? "";
        syncOriginal("backgroundColor", next.backgroundColor);
      }
      if (next.align !== undefined || next.verticalAlign !== undefined) {
        if (next.align !== undefined) {
          baseElement.style.textAlign = next.align ?? "";
          syncOriginal("textAlign", next.align);
          if (next.align && !flexVertical) baseElement.style.display = "block";
        }
        if (next.verticalAlign !== undefined) {
          if (next.verticalAlign == null) {
            baseElement.style.justifyContent = "";
          } else {
            baseElement.style.display = "flex";
            baseElement.style.flexDirection = "column";
            baseElement.style.justifyContent = VERTICAL_ALIGN_MAP[next.verticalAlign] ?? next.verticalAlign;
          }
        }
      }
      if (next.styles !== undefined) {
        currentStyles = Array.isArray(next.styles) ? [...next.styles] : [];
        applyDecoration();
      }
      if (next.italic !== undefined) {
        currentItalic = next.italic === true;
        applyDecoration();
      }
      if (next.type !== undefined) {
        baseElement.style.marginBottom = next.type === "h1" || next.type === "h2" ? "0.5em" : next.type === "p" ? "1em" : "";
      }
    },
  );
  if (propsSnapshot) {
    for (const key of Object.keys(propsSnapshot)) {
      if (!(key in element._originalProps)) element._originalProps[key] = propsSnapshot[key];
    }
  }

  return element;
};

export default Text;
