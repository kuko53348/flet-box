/**
 * @file Radio.js
 * @description Radio input with controlled/uncontrolled selection state.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Text } from "./Text.js";
import { colors } from "../utils/themes.js";
import { TAP_MINIMUM, LABEL_TEXT } from "../tools/index.js";
import { toREM } from "../utils/units.js";
import { composeUpdate } from "../utils/composeUpdate.js";

export const Radio = (props = {}) => {
  let {
    selected = false,
    /** @deprecated Use `onPress` instead — it receives the same boolean. */
    onSelect,
    onPress: onPressProp,
    disabled = false,
    size = 20,
    name,
    activeColor = colors.primary,
    // The dot's ink, independent of the ring's activeColor.
    fillColor = colors.onPrimary,
    // filled (default) is the solid plate; outlined keeps the ring hollow.
    variant = "filled",
    label = null,
    // The words on either side, and whether pressing a chosen radio clears it.
    labelPosition = "right",
    toggleable = false,
    ...rest
  } = props;

  let pressHandler = onPressProp || onSelect;
  let isDisabled = Boolean(disabled);

  let internalSelected = selected;
  let radioRef = null;
  let dotRef = null;

  // The ring's "off" rim is a control outline, not a hairline: `colors.border`
  // measured 1.2:1 on the dark card and 1.3:1 on white, so an unselected radio
  // was invisible in both themes. `gray500` is the same #71717A in both
  // palettes and clears the 3:1 non-text minimum on each surface.
  let offColor = isDisabled ? colors.border : colors.gray500;

  /** Whether the selected radio paints a solid plate or only its ring. */
  const paintsPlate = () => variant !== "outlined";

  const updateUI = (newSelected) => {
    if (radio) radio.setAttribute("aria-checked", String(Boolean(newSelected)));
    if (radioRef) {
      radioRef.style.backgroundColor =
        newSelected && paintsPlate() ? activeColor : "transparent";
      radioRef.style.border = `2px solid ${newSelected ? activeColor : offColor}`;
    }
    if (dotRef) {
      dotRef.style.display = newSelected ? "block" : "none";
      dotRef.style.backgroundColor = paintsPlate() ? fillColor : activeColor;
    }
  };

  // Createste dot
  const dot = WidgetFactory({
    width: Math.max(8, Math.round(size * 0.4)),
    height: Math.max(8, Math.round(size * 0.4)),
    backgroundColor: paintsPlate() ? fillColor : activeColor,
    borderRadius: "50%",
    display: internalSelected ? "block" : "none",
  });
  dotRef = dot;

  // The visual circle: a 2-unit ring and the fill, nothing else.
  const circle = WidgetFactory({
    width: size,
    height: size,
    border: `2px solid ${isDisabled ? colors.border : internalSelected ? activeColor : offColor}`,
    borderRadius: "50%",
    backgroundColor: internalSelected && paintsPlate() ? activeColor : "transparent",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "all 0.2s ease",
    boxSizing: "border-box",
    flexShrink: 0,
    child: dot,
  });
  radioRef = circle;

  // Createste main radio container — the finger's box, larger than the ring it
  // centres, because radios are chosen with a thumb and a 20-unit circle is not
  // something a thumb hits reliably.
  //
  // The overhang is given back with a negative margin. A 40-unit box in the
  // layout next to a label stretched the row to 40 and left the text at the top
  // of it, so the ring sat ~10 units below the words and the requested `gap` was
  // silently doubled. The press still lands on the full 40-unit box, which now
  // overflows its layout footprint instead of pushing the row around it.
  const overhang = Math.max(0, (TAP_MINIMUM - size) / 2);

  // A `label` is part of the control, not a caption beside it: the whole row is
  // pressable. It also cannot reach the factory as a flat prop, which would set
  // the root's `textContent` and render the words *before* the ring it describes,
  // outside the hit box, while leaving the requested `gap` unused.
  const isLabelled = label !== null && label !== undefined && label !== "";
  let labelEl = isLabelled
    ? Text({
        text: label,
        size: LABEL_TEXT,
        fontWeight: 500,
        minWidth: 0,
        color: isDisabled ? colors.textDisabled : colors.text,
      })
    : null;

  const rootProps = {
    widgetName: "Radio",
    // A ring and a dot are drawing instructions, not a control. The role names it
    // and `aria-checked` is the state; both are set before the factory runs so the
    // engine does not settle for `button`.
    role: "radio",
    "aria-checked": String(Boolean(internalSelected)),
    display: "inline-flex",
    alignItems: "center",
    justifyContent: isLabelled ? "flex-start" : "center",
    gap: isLabelled ? 12 : undefined,
    minWidth: isLabelled ? undefined : TAP_MINIMUM,
    minHeight: TAP_MINIMUM,
    margin: isLabelled ? 0 : - overhang,
    flexShrink: 0,
    cursor: isDisabled ? "not-allowed" : "pointer",
    opacity: isDisabled ? 0.5 : 1,
    child: isLabelled
      ? labelPosition === "left"
        ? [labelEl, circle]
        : [circle, labelEl]
      : circle,
  };

  // Pressing the words must not scale the words. The ring on its own keeps the
  // default press feedback, because there the root *is* the control.
  if (isLabelled) rootProps.disableTransform = true;

  const radio = WidgetFactory({ ...rootProps, ...rest });

  // Inline usage (a radio dropped mid-paragraph) would otherwise baseline-align
  // the box's bottom edge and lift the ring above the text.
  radio.style.verticalAlign = "middle";
  if (isDisabled) radio.setAttribute("aria-disabled", "true");

  // One group, one selected: every path that selects this radio (click or
  // the public select()) clears the siblings first-class, so the group
  // invariant the docs promise holds however selection happens.
  const clearSiblings = () => {
    if (!name) return;
    const selectorName = window.CSS?.escape ? CSS.escape(name) : name;
    document
      .querySelectorAll(`[data-radio-group="${selectorName}"]`)
      .forEach((otherRadio) => {
        if (otherRadio !== radio && otherRadio.unselect) {
          otherRadio.unselect(true);
        }
      });
  };

  // Handle click — always attached, guarded at press time so `disabled` can
  // change live. Routed through the factory props: `assignProps` clears
  // `onclick` on every update and only re-applies handlers present in the
  // merged props, so a direct assignment died on the first `update()` or
  // reactive setter.
  const handleClick = (e) => {
    if (isDisabled) return;
    e.stopPropagation();
    if (internalSelected) {
      // A chosen radio can be cleared by pressing it again.
      if (!toggleable) return;
      internalSelected = false;
      updateUI(false);
      if (pressHandler) pressHandler(false);
      return;
    }

    const newSelected = true;
    internalSelected = newSelected;
    updateUI(newSelected);

    clearSiblings();

    if (pressHandler) pressHandler(true);
  };
  radio.update({ onPress: handleClick });

  // Hover effect — on the drawn ring, not the hit box around it.
  radio.addEventListener("mouseenter", () => {
    if (!isDisabled && !internalSelected) {
      circle.style.backgroundColor = `color-mix(in srgb, ${activeColor} 12%, transparent)`;
    }
  });

  radio.addEventListener("mouseleave", () => {
    if (!isDisabled && !internalSelected) {
      circle.style.backgroundColor = "transparent";
    }
  });

  const syncLabel = (nextLabel) => {
    const hasLabel = nextLabel !== null && nextLabel !== undefined && nextLabel !== "";
    if (hasLabel && !labelEl) {
      labelEl = Text({
        text: String(nextLabel),
        size: LABEL_TEXT,
        fontWeight: 500,
        minWidth: 0,
        color: isDisabled ? colors.textDisabled : colors.text,
      });
      if (labelPosition === "left") radio.insertBefore(labelEl, circle);
      else radio.appendChild(labelEl);
      radio.style.justifyContent = "flex-start";
      radio.style.gap = toREM(12);
      radio.style.margin = toREM(0);
      radio.style.minWidth = "";
    } else if (hasLabel && labelEl) {
      labelEl.update({ text: String(nextLabel) });
    } else if (!hasLabel && labelEl) {
      labelEl.remove();
      labelEl = null;
      radio.style.justifyContent = "center";
      radio.style.gap = "";
      radio.style.margin = toREM(- overhang);
      radio.style.minWidth = toREM(TAP_MINIMUM);
    }
  };

  composeUpdate(radio, ["selected", "disabled", "onPress", "onSelect", "label", "labelPosition", "toggleable", "fillColor", "variant"], (next) => {
    if (next.selected !== undefined) {
      internalSelected = Boolean(next.selected);
      updateUI(internalSelected);
      if (internalSelected) clearSiblings();
    }
    if (next.disabled !== undefined) {
      isDisabled = Boolean(next.disabled);
      offColor = isDisabled ? colors.border : colors.gray500;
      radio.style.cursor = isDisabled ? "not-allowed" : "pointer";
      radio.style.opacity = isDisabled ? "0.5" : "1";
      if (isDisabled) radio.setAttribute("aria-disabled", "true");
      else radio.removeAttribute("aria-disabled");
      if (labelEl) labelEl.style.color = isDisabled ? colors.textDisabled : colors.text;
      updateUI(internalSelected);
    }
    if (next.onSelect !== undefined) pressHandler = next.onSelect;
    if (next.onPress !== undefined) pressHandler = next.onPress;
    if (next.label !== undefined) syncLabel(next.label);
    if (next.labelPosition !== undefined) {
      labelPosition = next.labelPosition === "left" ? "left" : "right";
      if (labelEl) {
        if (labelPosition === "left") radio.insertBefore(labelEl, circle);
        else radio.appendChild(labelEl);
      }
    }
    if (next.toggleable !== undefined) toggleable = Boolean(next.toggleable);
    if (next.fillColor !== undefined) {
      fillColor = next.fillColor;
      updateUI(internalSelected);
    }
    if (next.variant !== undefined) {
      variant = next.variant;
      updateUI(internalSelected);
    }
    if (radio._originalProps) radio._originalProps.onPress = handleClick;
  });

  // Public methods
  radio.select = () => {
    if (!isDisabled && !internalSelected) {
      internalSelected = true;
      updateUI(true);
      clearSiblings();
      if (pressHandler) pressHandler(true);
    }
  };

  // `force` is the group path: clearing siblings must succeed even on a
  // disabled-but-selected radio, or the group ends up with two selections.
  radio.unselect = (force = false) => {
    if ((!isDisabled || force) && internalSelected) {
      internalSelected = false;
      updateUI(false);
      if (pressHandler) pressHandler(false);
    }
  };

  radio.isSelected = () => internalSelected;

  if (name) {
    radio.setAttribute("data-radio-group", name);
  }

  return radio;
};

export default Radio;
