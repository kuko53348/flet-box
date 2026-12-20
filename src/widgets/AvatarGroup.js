/**
 * @file AvatarGroup.js
 * @description A stacked row of avatars with a "+N" tail.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Avatar } from "./Avatar.js";
import { Text } from "./Text.js";
import { colors } from "../utils/themes.js";

/**
 * Renders a list of avatars overlapping each other, collapsing the overflow
 * into one more circle.
 *
 * An item may be a name string, an object of {@link Avatar} props, or an
 * already-built element (kept as it is). The first circle sits on top.
 *
 * @param {Object} [props]
 * @param {Array<string|Object|HTMLElement>} [props.avatars=[]] - Who to show, in order.
 * @param {number} [props.max=4] - How many are drawn before the "+N" tail.
 * @param {number} [props.size=40] - Diameter of every circle, in framework units.
 * @param {number} [props.overlap=8] - How much each circle covers the previous one.
 * @param {string} [props.extraColor] - Plate of the "+N" circle.
 * @param {Function} [props.onExtraPress] - Makes the "+N" circle pressable.
 * @param {string} [props.ariaLabel="Avatares"] - Accessible name of the group.
 * @returns {HTMLElement} The root row.
 */
export const AvatarGroup = (props = {}) => {
  const {
    avatars = [],
    max = 4,
    size = 40,
    overlap = 8,
    extraColor = colors.surface,
    onExtraPress,
    ariaLabel = "Avatares",
    ...rest
  } = props;

  const items = (Array.isArray(avatars) ? avatars : [avatars]).filter(Boolean);
  const visible = items.slice(0, Math.max(0, max));
  const extra = items.length - visible.length;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "AvatarGroup",
    role: "group",
    "aria-label": ariaLabel,
    display: "inline-flex",
    alignItems: "center",
    ...rest,
  });

  // A ring in the page colour is what makes the overlap read as a stack
  // instead of two faces fighting for the same pixels.
  const stack = (child, index) =>
    WidgetFactory({
      tag: "div",
      width: size,
      height: size,
      borderRadius: 999,
      borderWidth: 2,
      borderStyle: "solid",
      borderColor: colors.background,
      marginLeft: index === 0 ? 0 : -overlap,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
      overflow: "hidden",
      zIndex: visible.length - index,
      child,
    });

  visible.forEach((item, index) => {
    const avatar =
      item instanceof HTMLElement
        ? item
        : Avatar({
            size,
            ...(typeof item === "string" ? { name: item } : item),
          });
    root.appendChild(stack(avatar, index));
  });

  if (extra > 0) {
    root.appendChild(
      WidgetFactory({
        tag: "div",
        width: size,
        height: size,
        borderRadius: 999,
        backgroundColor: extraColor,
        borderWidth: 2,
        borderStyle: "solid",
        borderColor: colors.background,
        marginLeft: -overlap,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        cursor: typeof onExtraPress === "function" ? "pointer" : "default",
        "aria-label": `${extra} más`,
        onPress: typeof onExtraPress === "function" ? onExtraPress : undefined,
        child: Text({
          text: `+${extra}`,
          size: 12,
          weight: 600,
          color: colors.textSecondary,
        }),
      }),
    );
  }

  return root;
};

export default AvatarGroup;
