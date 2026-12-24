/**
 * @file Toggle.js
 * @description A two-state button (the shadcn Toggle): pressed/unpressed with
 * flat props and a pressable surface.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Button } from "./Button.js";
import { composeUpdate } from "../utils/composeUpdate.js";

/**
 * A toggle button.
 *
 * Props are flat like every FletBox widget: `text`, `icon`/`iconLeft`, `iconRight`,
 * `pressed`, `onChange`, `variant` ("default" | "outline"), `size` and `disabled`.
 * The button keeps `aria-pressed` in step, and a press flips the state and
 * calls `onChange(next)`; `update({ pressed })` changes it without pretending a
 * press happened.
 *
 * @param {Object} [props]
 * @param {string} [props.text=""] - Visible label.
 * @param {string} [props.icon] - Material icon name (alias of iconLeft).
 * @param {string} [props.iconLeft] - Icon before the label.
 * @param {string} [props.iconRight] - Icon after the label.
 * @param {boolean} [props.pressed=false] - Current pressed state.
 * @param {(pressed: boolean) => void} [props.onChange] - Called after a press flips the state.
 * @param {(pressed: boolean) => void} [props.onPressedChange] - Alias of onChange (shadcn name).
 * @param {"default"|"outline"} [props.variant="default"] - Unpressed look: quiet text or outlined.
 * @param {"small"|"medium"|"large"} [props.size="medium"] - Button preset.
 * @param {boolean} [props.disabled=false] - Blocks the press and dims the control.
 * @param {string} [props.label] - Accessible name when there is no visible text.
 * @param {() => void} [props.onPress] - Extra callback for every successful press.
 * @returns {HTMLElement}
 */
export const Toggle = (props = {}) => {
  const {
    text = "",
    icon,
    iconLeft,
    iconRight,
    pressed: pressedProp = false,
    onChange,
    onPressedChange,
    variant = "default",
    size = "medium",
    disabled = false,
    label,
    onPress,
    onTap,
    ...rest
  } = props;

  let pressed = Boolean(pressedProp);
  let currentText = text;
  let currentIcon = icon;
  let currentIconLeft = iconLeft;
  let currentIconRight = iconRight;
  let currentVariant = variant === "outline" ? "outline" : "default";
  let currentSize = size;
  let currentDisabled = Boolean(disabled);
  let currentLabel = label;
  let changeHandler = onChange ?? onPressedChange;
  let pressHandler = onPress ?? onTap;

  const root = WidgetFactory({
    tag: "span",
    widgetName: "Toggle",
    display: "inline-flex",
    alignItems: "center",
    ...rest,
  });

  const button = Button({
    text: currentText,
    iconLeft: currentIconLeft ?? currentIcon,
    iconRight: currentIconRight,
    variant: pressed ? "tonal" : currentVariant === "outline" ? "outlined" : "text",
    size: currentSize,
    disabled: currentDisabled,
    onPress: (event) => {
      if (currentDisabled) return;
      pressed = !pressed;
      paint();
      if (typeof changeHandler === "function") changeHandler(pressed);
      if (typeof pressHandler === "function") pressHandler(event);
    },
  });
  root.appendChild(button);

  const paint = () => {
    button.setAttribute("aria-pressed", String(pressed));
    if (currentLabel !== undefined && currentLabel !== null && String(currentLabel) !== "") {
      button.setAttribute("aria-label", String(currentLabel));
    } else {
      button.removeAttribute("aria-label");
    }
    button.update({
      text: currentText,
      iconLeft: currentIconLeft ?? currentIcon,
      iconRight: currentIconRight,
      variant: pressed ? "tonal" : currentVariant === "outline" ? "outlined" : "text",
      size: currentSize,
      disabled: currentDisabled,
    });
  };
  paint();

  root.isPressed = () => pressed;
  root.setPressed = (next) => {
    const value = Boolean(next);
    if (value === pressed) return;
    pressed = value;
    paint();
    if (typeof changeHandler === "function") changeHandler(pressed);
  };

  composeUpdate(
    root,
    ["text", "icon", "iconLeft", "iconRight", "pressed", "onChange", "onPressedChange", "variant", "size", "disabled", "label", "onPress", "onTap"],
    (next) => {
      let repaint = false;
      if (next.text !== undefined) { currentText = next.text; repaint = true; }
      if (next.icon !== undefined) { currentIcon = next.icon; repaint = true; }
      if (next.iconLeft !== undefined) { currentIconLeft = next.iconLeft; repaint = true; }
      if (next.iconRight !== undefined) { currentIconRight = next.iconRight; repaint = true; }
      if (next.pressed !== undefined) { pressed = Boolean(next.pressed); repaint = true; }
      if (next.variant !== undefined) { currentVariant = next.variant === "outline" ? "outline" : "default"; repaint = true; }
      if (next.size !== undefined) { currentSize = next.size; repaint = true; }
      if (next.disabled !== undefined) { currentDisabled = Boolean(next.disabled); repaint = true; }
      if (next.label !== undefined) { currentLabel = next.label; repaint = true; }
      if (next.onChange !== undefined) changeHandler = next.onChange;
      if (next.onPressedChange !== undefined) changeHandler = next.onPressedChange;
      if (next.onPress !== undefined) pressHandler = next.onPress;
      if (next.onTap !== undefined) pressHandler = next.onTap;
      if (repaint) paint();
    },
  );

  return root;
};

export default Toggle;
