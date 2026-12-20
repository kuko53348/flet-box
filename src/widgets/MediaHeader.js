/**
 * @file MediaHeader.js
 * @description A hero: a photo, a scrim that fades it into the page, and the
 * copy that sits on it.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Image } from "./Image.js";
import { Text } from "./Text.js";
import { colors } from "../utils/themes.js";
import { gradient } from "../tools/index.js";

/**
 * A media header.
 *
 * The copy sits at the bottom over a scrim that fades the photo into the page
 * background, so the title keeps the theme's own ink instead of forcing white.
 * An `action` (a back button, a favourite) floats in the top corner.
 *
 * @param {Object} [props]
 * @param {string} [props.image] - Photo source.
 * @param {string} [props.title] - Headline over the photo.
 * @param {string} [props.subtitle] - Supporting line.
 * @param {number} [props.height=220] - Height in framework units.
 * @param {HTMLElement|null} [props.action=null] - Widget in the top-right corner.
 * @param {boolean} [props.scrim=true] - Draw the gradient under the copy.
 * @returns {HTMLElement} The root.
 */
export const MediaHeader = (props = {}) => {
  const {
    image,
    title,
    subtitle,
    height = 220,
    action = null,
    scrim = true,
    ...rest
  } = props;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "MediaHeader",
    position: "relative",
    width: "100%",
    height,
    overflow: "hidden",
    backgroundColor: colors.surface,
    ...rest,
  });

  if (image) {
    root.appendChild(
      Image({
        src: image,
        alt: "",
        fit: "cover",
        width: "100%",
        height: "100%",
        position: "absolute",
        inset: 0,
      }),
    );
  }

  if (scrim) {
    root.appendChild(
      WidgetFactory({
        tag: "div",
        position: "absolute",
        inset: 0,
        // From the photo to the page's own background: the copy below keeps
        // the theme ink instead of forcing white on a light app.
        backgroundImage: gradient("linear", ["transparent", colors.background], 180),
        pointerEvents: "none",
      }),
    );
  }

  if (title || subtitle) {
    root.appendChild(
      WidgetFactory({
        tag: "div",
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        padding: 16,
        display: "flex",
        flexDirection: "column",
        gap: 4,
        children: [
          title ? Text({ text: title, size: 24, weight: 700, color: colors.text }) : null,
          subtitle ? Text({ text: subtitle, size: 14, color: colors.textSecondary }) : null,
        ].filter(Boolean),
      }),
    );
  }

  if (action) {
    root.appendChild(
      WidgetFactory({
        tag: "div",
        position: "absolute",
        top: 12,
        right: 12,
        child: action,
      }),
    );
  }

  return root;
};

export default MediaHeader;
