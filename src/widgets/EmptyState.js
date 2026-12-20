/**
 * @file EmptyState.js
 * @description What a screen shows when it has nothing to show: an icon, a
 * headline, an optional explanation and an optional action.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Icon } from "./Icon.js";
import { Text } from "./Text.js";
import { colors } from "../utils/themes.js";

/**
 * A centered placeholder for an empty list, a failed search or an error page.
 *
 * @param {Object} [props]
 * @param {string} [props.icon="inbox"] - Material icon name.
 * @param {string} [props.title="Nothing here"] - Headline.
 * @param {string|null} [props.message=null] - Supporting line under the headline.
 * @param {HTMLElement|null} [props.action=null] - Usually a Button, under the copy.
 * @param {number} [props.iconSize=28] - Icon size in framework units.
 * @param {number} [props.plateSize=56] - Diameter of the circle behind the icon.
 * @param {string} [props.iconColor] - Icon ink (defaults to the secondary text token).
 * @param {string} [props.titleColor] - Headline ink (defaults to the text token).
 * @param {string} [props.messageColor] - Supporting ink (defaults to the secondary text token).
 * @returns {HTMLElement} The root, a centered column.
 */
export const EmptyState = (props = {}) => {
  const {
    icon = "inbox",
    title = "Nothing here",
    message = null,
    action = null,
    iconSize = 28,
    plateSize = 56,
    iconColor = colors.textSecondary,
    titleColor = colors.text,
    messageColor = colors.textSecondary,
    ...rest
  } = props;

  // A soft plate behind the icon: the glyph alone reads as a broken widget.
  const plate = WidgetFactory({
    tag: "div",
    width: plateSize,
    height: plateSize,
    borderRadius: 999,
    backgroundColor: colors.surface,
    border: `1px solid ${colors.border}`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    child: Icon({ name: icon, size: iconSize, color: iconColor }),
  });

  const children = [
    plate,
    Text({
      text: title,
      size: 16,
      weight: 600,
      color: titleColor,
      textAlign: "center",
    }),
  ];
  if (message) {
    children.push(
      Text({
        text: message,
        size: 14,
        color: messageColor,
        textAlign: "center",
        lineHeight: 1.5,
      }),
    );
  }
  if (action) children.push(action);

  return WidgetFactory({
    tag: "div",
    widgetName: "EmptyState",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 24,
    width: "100%",
    ...rest,
    children,
  });
};

export default EmptyState;
