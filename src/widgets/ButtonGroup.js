/**
 * @file ButtonGroup.js
 * @description A row of buttons that act as one control: the M3E segmented
 * shape where the two outer ends are generously round (32) and the seams
 * between neighbours stay tight (16), because joined buttons sit flush.
 *
 * With `joined: true` (the default) the radii are computed from each
 * button's position — first `32px 16px 16px 32px`, middles `16px`, last
 * `16px 32px 32px 16px` — flush with no gap and their own borders, so the seam
 * reads as a single hairline. With `joined: false` every button is a
 * standalone pill of radius 32 with a gap between them. The group stretches
 * to its parent's width and shares it equally, so wrap it in a sized
 * container when it should hug its content (the projects header trio).
 *
 * Selection is controlled: pass `value`, hear about changes in `onChange`,
 * and the group repaints itself on every theme change because its buttons
 * are rebuilt from the live `colors` whenever `update()` is called.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Button } from "./Button.js";
import { Container } from "./Container.js";
import { colors } from "../utils/themes.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { toREM } from "../utils/units.js";
import { TAP_MINIMUM } from "../tools/scale.js";

const OUTER_RADIUS = 32;
const SEAM_RADIUS = 16;

/**
 * A joined row of toggle buttons with automatic corner radii.
 *
 * @param {Object} [props]
 * @param {Array<{value: string, label?: string, icon?: string, ariaLabel?: string, disabled?: boolean}>} [props.items=[]] - The buttons, in order.
 * @param {string} [props.value] - Currently selected item value. Defaults to the first item.
 * @param {Function} [props.onChange] - Called with `(value, item)` after the selection changes.
 * @param {boolean} [props.joined=true] - Flush neighbours with position-based radii; false renders standalone pills with a gap.
 * @param {number} [props.size=40] - Button height in framework units.
 * @param {number} [props.textSize] - Font size (framework units) of the segment labels. When set, segment padding tightens to 4 so long labels fit narrow groups instead of truncating to an ellipsis. Defaults to the Button preset size.
 * @param {string} [props.label="Button group"] - Accessible name of the group.
 * @param {boolean} [props.disabled=false] - Disables every item.
 * @returns {HTMLElement} The group root.
 */
export const ButtonGroup = (props = {}) => {
  const {
    items = [],
    value,
    onChange,
    joined = true,
    size = TAP_MINIMUM,
    textSize,
    label = "Button group",
    disabled = false,
    ...rest
  } = props;

  let choices = items;
  let changeHandler = onChange;
  let current = value ?? items[0]?.value ?? null;
  let isJoined = joined;
  let btnSize = size;
  let labelSize = textSize;
  let off = disabled;

  const radiusFor = (index) => {
    if (!isJoined || choices.length === 1) return OUTER_RADIUS;
    if (index === 0) return `${OUTER_RADIUS}px ${SEAM_RADIUS}px ${SEAM_RADIUS}px ${OUTER_RADIUS}px`;
    if (index === choices.length - 1) {
      return `${SEAM_RADIUS}px ${OUTER_RADIUS}px ${OUTER_RADIUS}px ${SEAM_RADIUS}px`;
    }
    return SEAM_RADIUS;
  };

  const rebuild = () => {
    group.replaceChildren();
    group.style.gap = toREM(isJoined ? 0 : 8);
    choices.forEach((item, index) => {
      const selected = item.value === current;
      const button = Button({
        text: item.label || "",
        icon: item.icon,
        variant: selected ? "filled" : "outlined",
        width: "100%",
        height: btnSize,
        ...(item.label ? {} : { padding: 0 }),
        ...(labelSize !== undefined && item.label ? { fontSize: labelSize, padding: [4, 4] } : {}),
        borderRadius: radiusFor(index),
        ...(selected ? { bgColor: colors.primary, color: colors.onPrimary } : { color: colors.textSecondary }),
        role: "radio",
        "aria-checked": String(selected),
        "aria-label": item.ariaLabel || item.label || item.value,
        disabled: off || item.disabled === true,
        onPress: () => {
          if (off || item.disabled === true) return;
          const changed = current !== item.value;
          current = item.value;
          rebuild();
          if (changed && typeof changeHandler === "function") changeHandler(item.value, item);
        },
      });
      group.appendChild(
        Container({
          flex: 1,
          child: button,
        }),
      );
    });
  };

  const group = WidgetFactory({
    widgetName: "ButtonGroup",
    role: "radiogroup",
    "aria-label": label,
    display: "flex",
    flexDirection: "row",
    width: "100%",
    ...rest,
  });

  rebuild();

  composeUpdate(group, ["items", "value", "joined", "size", "textSize", "disabled", "label", "onChange"], (next) => {
    if (next.onChange !== undefined) changeHandler = next.onChange;
    if (next.label !== undefined) group.setAttribute("aria-label", next.label);
    if (next.value !== undefined) current = next.value;
    if (next.items !== undefined) choices = next.items;
    if (next.joined !== undefined) isJoined = next.joined;
    if (next.size !== undefined) btnSize = next.size;
    if (next.textSize !== undefined) labelSize = next.textSize;
    if (next.disabled !== undefined) off = next.disabled;
    if (
      next.items !== undefined ||
      next.value !== undefined ||
      next.joined !== undefined ||
      next.size !== undefined ||
      next.textSize !== undefined ||
      next.disabled !== undefined
    ) {
      rebuild();
    }
  });

  return group;
};

export default ButtonGroup;
