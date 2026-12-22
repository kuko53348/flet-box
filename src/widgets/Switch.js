/**
 * @file Switch.js
 * @description iOS-style toggle switch with controlled/uncontrolled state.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Text } from "./Text.js";
import { Icon } from "./Icon.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { PILL, TAP_MINIMUM, LABEL_TEXT } from "../tools/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";

export const Switch = (props = {}) => {
  let {
    value = false,
    /** @deprecated Use `onPress` instead — it receives the same boolean. */
    onToggle,
    onPress: onPressProp,
    disabled = false,
    size = "medium",
    activeColor = colors.success,
    // Both halves of both states: the off track and the knob used to be
    // hardcoded, so an app could not paint them.
    inactiveTrackColor = colors.gray300,
    thumbColor = colors.onSecondary,
    inactiveThumbColor = thumbColor,
    trackOutlineColor = "transparent",
    trackOutlineWidth = 0,
    // Tint of the track while the pointer is over it.
    hoverColor,
    label = null,
    // A switch with no words beside it is a real control (a settings row's
    // trailing toggle); the label is optional, not welded to the track.
    showLabel = true,
    // Where the words sit relative to the track, and the glyph inside the knob.
    labelPosition = "left",
    thumbIcon = null,
    ...rest
  } = props;

  let pressHandler = onPressProp || onToggle;
  let isDisabled = Boolean(disabled);

  // Sizes. Track height is knob + 2 x pad, so the knob can never be asked to sit
  // outside the pill it lives in.
  const sizes = {
    small: { width: 40, height: 24, knob: 16 },
    medium: { width: 48, height: 32, knob: 24 },
    large: { width: 64, height: 40, knob: 32 },
  };
  const sz = sizes[size] || sizes.medium;
  const PAD = 4;
  /** The knob's travel, in framework units. It has to be rem, like the track: a
   *  `px` offset here slides the knob short of the edge the moment the reader
   *  raises their font and the (rem) track grows around it. */
  const travel = () => toREM(sz.width - sz.knob - PAD * 2);

  let internalValue = value;
  let switchRef = null;
  let knobRef = null;
  let currentLabelPosition = labelPosition === "right" ? "right" : "left";
  let currentThumbIcon = thumbIcon;

  /** Repaints the knob's glyph. */
  const paintThumbIcon = () => {
    if (!knobRef) return;
    const previous = knobRef.querySelector("[data-fb-thumb-icon]");
    if (previous) previous.remove();
    if (!currentThumbIcon) return;
    const glyph = Icon({
      name: currentThumbIcon,
      size: Math.max(10, sz.knob - 10),
      color: colors.textSecondary,
    });
    glyph.setAttribute("data-fb-thumb-icon", "");
    knobRef.appendChild(glyph);
  };

  const updateUI = (newValue) => {
    if (switchContainer) switchContainer.setAttribute("aria-checked", String(Boolean(newValue)));
    if (switchRef) {
      switchRef.style.backgroundColor = newValue ? activeColor : inactiveTrackColor;
    }
    if (knobRef) {
      knobRef.style.backgroundColor = newValue ? thumbColor : inactiveThumbColor;
      knobRef.style.transform = newValue ? `translateX(${travel()})` : "translateX(0)";
    }
  };

  // Createste knob
  // The knob is a white plate in every theme: it sits on a track whose colour
  // the caller picks (`activeColor`), so it cannot borrow `onPrimary` — in dark
  // that token is page ink and the knob would vanish into the grey track.
  // `onSecondary` is the palette's own answer for a white surface.
  const knob = WidgetFactory({
    width: sz.knob,
    height: sz.knob,
    backgroundColor: thumbColor,
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transform: internalValue ? `translateX(${travel()})` : "translateX(0)",
    transition: "transform 0.2s ease",
    boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
  });
  knobRef = knob;
  knob.setAttribute("data-fb-switch-thumb", "");
  paintThumbIcon();

  // The visible pill. Everything the reader sees is painted here.
  const track = WidgetFactory({
    width: sz.width,
    height: sz.height,
    backgroundColor: internalValue ? activeColor : inactiveTrackColor,
    borderRadius: PILL,
    display: "flex",
    alignItems: "center",
    padding: PAD,
    transition: "all 0.2s ease",
    boxSizing: "border-box",
    flexShrink: 0,
    child: knob,
  });
  track.setAttribute("data-fb-switch-track", "");
  switchRef = track;
  let currentHoverColor = hoverColor;
  track.addEventListener("mouseenter", () => {
    if (currentHoverColor) track.style.backgroundColor = currentHoverColor;
  });
  track.addEventListener("mouseleave", () => updateUI(internalValue));

  // The outline is an inset shadow, not a border: the knob's travel and the
  // track's padding are measured from the box, and a border would shrink it.
  const paintTrackOutline = () => {
    if (!switchRef) return;
    switchRef.style.boxShadow =
      Number(trackOutlineWidth) > 0
        ? `inset 0 0 0 ${toREM(trackOutlineWidth)} ${trackOutlineColor}`
        : "";
  };
  paintTrackOutline();

  // The pressable box is the track's parent, not the track: a 32-unit pill is not
  // a Fitts target, and stretching the pill to 40 would make it look like a
  // button. The hit area grows, the switch does not.
  //
  // With a `label` the box grows further into the whole row, because a reader
  // aiming at the words must still land on the toggle: the label is part of the
  // control, not a caption beside it.
  const isLabelled =
    showLabel && label !== null && label !== undefined && label !== "";
  let labelEl = isLabelled
    ? Text({
        text: label,
        size: LABEL_TEXT,
        fontWeight: 500,
        minWidth: 0,
        color: isDisabled ? colors.textDisabled : colors.text,
      })
    : null;

  const switchContainer = WidgetFactory({
    widgetName: "Switch",
    // A track and a knob say "toggle" to an eye and nothing at all to a screen
    // reader; the role names the control and `aria-checked` is its state.
    role: "switch",
    "aria-checked": String(Boolean(internalValue)),
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: isLabelled ? "space-between" : "center",
    gap: 12,
    width: isLabelled ? "100%" : undefined,
    minHeight: TAP_MINIMUM,
    cursor: isDisabled ? "not-allowed" : "pointer",
    opacity: isDisabled ? 0.5 : 1,
    // The root carries the click, so the default press effect scaled whatever
    // the root happens to be — with a label that is the whole row, and the words
    // shrank with the switch. The knob's slide is this control's feedback; the
    // row must not behave like a button.
    disableTransform: true,
    child: isLabelled
      ? currentLabelPosition === "right"
        ? [track, labelEl]
        : [labelEl, track]
      : track,
    ...rest,
  });

  // Announced state must match the painted one, at build and on update:
  // without it a disabled switch is tabbable and read as operable.
  if (isDisabled) switchContainer.setAttribute("aria-disabled", "true");

  /** Puts an existing label on the side labelPosition names. */
  const placeLabel = () => {
    if (!labelEl) return;
    if (currentLabelPosition === "right") switchContainer.appendChild(labelEl);
    else switchContainer.insertBefore(labelEl, track);
  };

  // Handle click — always attached, guarded at press time so `disabled` can
  // change live. Routed through the factory props: `assignProps` clears
  // `onclick` on every update and only re-applies handlers present in the
  // merged props, so a direct assignment died on the first `update()` or
  // reactive setter.
  const handleClick = (e) => {
    if (isDisabled) return;
    e.stopPropagation();
    const newValue = !internalValue;
    internalValue = newValue;
    updateUI(newValue);
    if (pressHandler) pressHandler(newValue);
  };
  switchContainer.update({ onPress: handleClick });

  let currentLabel = label;
  const syncLabel = (nextLabel) => {
    currentLabel = nextLabel;
    const hasLabel =
      showLabel && nextLabel !== null && nextLabel !== undefined && nextLabel !== "";
    if (hasLabel && !labelEl) {
      labelEl = Text({
        text: String(nextLabel),
        size: LABEL_TEXT,
        fontWeight: 500,
        minWidth: 0,
        color: isDisabled ? colors.textDisabled : colors.text,
      });
      placeLabel();
      switchContainer.style.justifyContent = "space-between";
      switchContainer.style.width = "100%";
    } else if (hasLabel && labelEl) {
      labelEl.update({ text: String(nextLabel) });
    } else if (!hasLabel && labelEl) {
      labelEl.remove();
      labelEl = null;
      switchContainer.style.justifyContent = "center";
      switchContainer.style.width = "";
    }
  };

  composeUpdate(switchContainer, ["value", "disabled", "onPress", "onToggle", "label", "showLabel", "labelPosition", "thumbIcon", "activeColor", "inactiveTrackColor", "thumbColor", "inactiveThumbColor", "trackOutlineColor", "trackOutlineWidth", "hoverColor"], (next) => {
    if (next.hoverColor !== undefined) currentHoverColor = next.hoverColor;
    if (next.value !== undefined) {
      internalValue = Boolean(next.value);
      updateUI(internalValue);
    }
    if (next.disabled !== undefined) {
      isDisabled = Boolean(next.disabled);
      switchContainer.style.cursor = isDisabled ? "not-allowed" : "pointer";
      switchContainer.style.opacity = isDisabled ? "0.5" : "1";
      if (isDisabled) switchContainer.setAttribute("aria-disabled", "true");
      else switchContainer.removeAttribute("aria-disabled");
      if (labelEl) labelEl.style.color = isDisabled ? colors.textDisabled : colors.text;
    }
    if (next.onToggle !== undefined) pressHandler = next.onToggle;
    if (next.onPress !== undefined) pressHandler = next.onPress;
    if (next.label !== undefined) syncLabel(next.label);
    if (next.showLabel !== undefined) {
      showLabel = next.showLabel !== false;
      syncLabel(currentLabel);
    }
    if (next.labelPosition !== undefined) {
      currentLabelPosition = next.labelPosition === "right" ? "right" : "left";
      placeLabel();
    }
    if (next.thumbIcon !== undefined) {
      currentThumbIcon = next.thumbIcon;
      paintThumbIcon();
    }
    if (
      next.activeColor !== undefined ||
      next.inactiveTrackColor !== undefined ||
      next.thumbColor !== undefined ||
      next.inactiveThumbColor !== undefined
    ) {
      if (next.activeColor !== undefined) activeColor = next.activeColor;
      if (next.inactiveTrackColor !== undefined) inactiveTrackColor = next.inactiveTrackColor;
      if (next.thumbColor !== undefined) thumbColor = next.thumbColor;
      if (next.inactiveThumbColor !== undefined) inactiveThumbColor = next.inactiveThumbColor;
      updateUI(internalValue);
    }
    if (next.trackOutlineColor !== undefined || next.trackOutlineWidth !== undefined) {
      if (next.trackOutlineColor !== undefined) trackOutlineColor = next.trackOutlineColor;
      if (next.trackOutlineWidth !== undefined) trackOutlineWidth = next.trackOutlineWidth;
      paintTrackOutline();
    }
    if (switchContainer._originalProps) switchContainer._originalProps.onPress = handleClick;
  });

  // Public methods
  switchContainer.updateValue = (newValue) => {
    internalValue = newValue;
    updateUI(newValue);
  };

  switchContainer.getValue = () => internalValue;

  return switchContainer;
};

export default Switch;
