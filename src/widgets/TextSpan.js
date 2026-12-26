/**
 * @file TextSpan.js
 * @description Inline span with its own styles, for rich text inside Text.
 * A span can be bold/italic/colored/sized/underlined on its own, so a Text
 * can mix styles without nesting separate widgets.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { toREM } from "../utils/units.js";

export const TextSpan = (props = {}) => {
  const {
    text = "",
    bold = false,
    italic = false,
    color,
    size,
    weight,
    underline = false,
    strikethrough = false,
    ...rest
  } = props;

  const cssStyles = {};
  if (bold) cssStyles.fontWeight = "700";
  else if (weight !== undefined) cssStyles.fontWeight = String(weight);
  if (italic) cssStyles.fontStyle = "italic";
  if (color !== undefined) cssStyles.color = color;
  if (size !== undefined) cssStyles.fontSize = toREM(size);

  const deco = [];
  if (underline) deco.push("underline");
  if (strikethrough) deco.push("line-through");
  if (deco.length) cssStyles.textDecoration = deco.join(" ");

  return WidgetFactory({ tag: "span", text, widgetName: "TextSpan", ...cssStyles, ...rest });
};

export default TextSpan;