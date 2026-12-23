/**
 * @file IconButton.js
 * @description A square icon-only button with a 40-unit hit target and an
 *   accessible name. The icon is the only visual content, so `label` (or
 *   `ariaLabel`) is what a screen reader announces; without one the control
 *   still renders but warns, because an unlabelled icon button is a dead
 *   control to a reader. `onPress` is the Button-style event; the engine maps
 *   it to click and makes the native button a keyboard target (Enter/Space).
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { applyEffects } from "../widget-factory/effects.js";
import { colors } from "../utils/themes.js";
import { TAP_MINIMUM } from "../tools/index.js";
import { toREM } from "../utils/units.js";
import { Icon } from "./Icon.js";

const ICON_BUTTON_KEYS = [
  "icon",
  "label",
  "ariaLabel",
  "size",
  "color",
  "iconColor",
  "disabled",
  "onPress",
];

/**
 * An icon-only button.
 *
 * @param {Object} [props]
 * @param {string} [props.icon] - Icon name (material icon or the app's icon set).
 * @param {string} [props.label] - Accessible name; preferred when present.
 * @param {string} [props.ariaLabel] - Accessible name, overrides `label`.
 * @param {number|string} [props.size=40] - Square target in framework units
 *   (converted to rem); the icon is 55% of it.
 * @param {string} [props.color] - Icon and foreground color; defaults to the
 *   theme text color.
 * @param {string} [props.iconColor] - Icon color, overriding `color`.
 * @param {boolean} [props.disabled=false] - Disables the control and drops it
 *   from the tab order.
 * @param {Function} [props.onPress] - Called on click/Enter/Space.
 * @returns {HTMLElement} The button, with the icon as its only child.
 */
export const IconButton = (props = {}) => {
  const {
    icon,
    label,
    ariaLabel,
    size = TAP_MINIMUM,
    color = colors.text,
    iconColor,
    disabled = false,
    onPress,
    ...rest
  } = props;

  let currentIcon = icon;
  let currentLabel = label;
  let currentAria = ariaLabel;
  let currentSize = size;
  let currentColor = color;
  let currentIconColor = iconColor;
  let currentDisabled = Boolean(disabled);
  let currentPress = onPress;

  const name = () => currentAria || currentLabel || "";

  const iconElement = () =>
    Icon({
      name: currentIcon,
      size: Math.round(currentSize * 0.55),
      color: currentIconColor || (currentDisabled ? colors.textDisabled : currentColor),
    });

  const container = WidgetFactory({
    tag: "button",
    widgetName: "IconButton",
    padding: 0,
    border: "none",
    overflow: "hidden",
    minWidth: 0,
    background: "transparent",
    borderRadius: 999,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    color: currentDisabled ? colors.textDisabled : currentColor,
    cursor: currentDisabled ? "default" : "pointer",
    opacity: currentDisabled ? "0.5" : "1",
    onPress: currentDisabled ? undefined : currentPress,
    children: [iconElement()],
    ...rest,
  });

  // A native button inside a form must not submit it; the engine does not
  // assume the surrounding context.
  container.setAttribute("type", "button");
  container.setAttribute("aria-label", name() || "Icon button");
  container.setAttribute("aria-disabled", String(currentDisabled));
  container.tabIndex = currentDisabled ? -1 : 0;

  if (!name() && !currentDisabled) {
    console.warn(
      "⚠️ [IconButton] an icon-only control needs a label or ariaLabel; it is rendered without an accessible name.",
    );
  }

  applyEffects(container);

  const paint = () => {
    container.replaceChildren(iconElement());
    container.setAttribute("aria-label", name() || "Icon button");
    container.setAttribute("aria-disabled", String(currentDisabled));
    container.tabIndex = currentDisabled ? -1 : 0;
    container.style.width = container.style.height = toREM(currentSize);
    container.style.minWidth = container.style.minHeight = toREM(currentSize);
    container.style.color = currentDisabled ? colors.textDisabled : currentColor;
    container.style.cursor = currentDisabled ? "default" : "pointer";
    container.style.opacity = currentDisabled ? "0.5" : "1";
    container.onclick = currentDisabled ? null : currentPress || null;
    applyEffects(container);
    delete container._originalProps.onPress;
  };

  composeUpdate(container, ICON_BUTTON_KEYS, (next) => {
    if (next.icon !== undefined) currentIcon = next.icon;
    if (next.label !== undefined) currentLabel = next.label;
    if (next.ariaLabel !== undefined) currentAria = next.ariaLabel;
    if (next.size !== undefined) currentSize = next.size;
    if (next.color !== undefined) currentColor = next.color;
    if (next.iconColor !== undefined) currentIconColor = next.iconColor;
    if (next.disabled !== undefined) currentDisabled = Boolean(next.disabled);
    if (next.onPress !== undefined) currentPress = next.onPress;
    paint();
  });

  paint();

  return container;
};

export default IconButton;