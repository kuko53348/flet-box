/**
 * @file Checkbox.js
 * @description Checkbox input with controlled/uncontrolled state.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Text } from "./Text.js";
import { colors } from "../utils/themes.js";
import { readableInk } from "../utils/readableInk.js";
import { TAP_MINIMUM, LABEL_TEXT } from "../tools/index.js";
import { toREM } from "../utils/units.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { warnDeprecatedProp } from "../widget-factory/deprecations.js";

export const Checkbox = (props = {}) => {
  // The alias is consumed here, so the factory never sees it: the warning
  // has to be said at the point that honours it.
  warnDeprecatedProp("Checkbox", props, "onCheck");
  let {
    checked = false,
    /** @deprecated Use `onPress` instead — it receives the same boolean. */
    onCheck,
    onPress: onPressProp,
    disabled = false,
    size = 20,
    activeColor = colors.primary,
    // An explicit ink for the tick and an explicit plate, each winning over
    // the variant's own choice.
    checkColor,
    fillColor,
    indeterminate = false,
    // Allow the third state: checked may be null (mixed) and the press cycles
    // false -> true -> null.
    tristate = false,
    label = null,
    borderRadius = null,
    variant = "outlined",
    ...rest
  } = props;

  let pressHandler = onPressProp || onCheck;
  let isDisabled = Boolean(disabled);

  let internalChecked = checked;
  // "Some of the children are selected": a third state the boolean cannot say.
  // A mixed box is neither on nor off, so a press resolves it to on.
  let isIndeterminate = Boolean(indeterminate);
  let checkboxRef = null;
  let checkMarkRef = null;

  // The box's "off" rim is a control outline, not a hairline: `colors.border`
  // measured 1.2:1 on the dark card and 1.3:1 on white, so an unchecked box was
  // invisible in both themes. `gray500` is the same #71717A in both palettes and
  // clears the 3:1 non-text minimum on each surface.
  let offColor = isDisabled ? colors.border : colors.gray500;

  // `variant: "filled"` is the same word the rest of the API already uses for a solid
  // plate (`Button`, `Chip`, `Input`, `Dropdown`), and it changes the *checked* state
  // only: a filled box that means "off" is a button, not a checkbox. The plate is the
  // accent the control already carries, so one brand color per screen still holds, and
  // the tick takes whichever of black or white reads on it — the same decision `Button`
  // makes, and it falls back to the theme's own on-plate ink for a fill this code
  // cannot measure (a gradient, a CSS variable).
  const isFilled = variant === "filled";
  const plateInk = readableInk(activeColor, colors.onPrimary);

  // The corner is a decision, and this control shipped none: `borderRadius: 0` put a
  // raw square plate inside the rounded cards, fields and buttons of the same screen,
  // which is rule 02's "two products on one page". It is snapped to two steps of the
  // radius scale rather than scaled continuously — a radius between the steps is the
  // drift rule 03 calls `OFF_SCALE_RADIUS`, and two checkboxes on one form that differ
  // by 1px of corner read as a mistake nobody can name. `4` on the default 20-unit box,
  // `8` once the box is big enough to carry it.
  const boxRadius = borderRadius ?? (size >= 28 ? 8 : 4);

  // The three things a state decides, in one place, so the box built below and every
  // repaint on press cannot disagree. A checked box always wears the accent: the rim
  // used to fall to `colors.border` while disabled, which measured 1.2:1 on the dark
  // card — a locked-on checkbox that looked unchecked.
  const rimFor = (on) => (on ? activeColor : offColor);
  const fillFor = (on) => fillColor ?? (on && isFilled ? activeColor : "transparent");
  const tickFor = (on) =>
    checkColor ??
    (on && isFilled ? plateInk : isDisabled ? colors.textDisabled : activeColor);

  const updateUI = (newChecked) => {
    // The state an assistive technology reads is this attribute, not the tick it
    // cannot see. `updateUI` is the one place the visual state is painted, so the
    // attribute and the box cannot disagree. `mixed` is the third value the
    // checkbox role defines, and it is what "indeterminate" means out loud.
    const mixed = newChecked === null || (isIndeterminate && !newChecked);
    if (checkbox) checkbox.setAttribute("aria-checked", mixed ? "mixed" : String(Boolean(newChecked)));
    if (checkboxRef) {
      checkboxRef.style.border = `2px solid ${rimFor(newChecked || mixed)}`;
      checkboxRef.style.backgroundColor = fillFor(newChecked);
    }
    if (checkMarkRef) {
      checkMarkRef.textContent = mixed ? "–" : "✓";
      checkMarkRef.style.display = newChecked || mixed ? "inline-block" : "none";
      checkMarkRef.style.color = mixed ? rimFor(false) : tickFor(newChecked);
    }
  };

  // The tick lives inside the frame, in the accent — or in the plate's readable ink
  // once `variant: "filled"` turns the box into a solid plate.
  const checkMark = WidgetFactory({
    tag: "span",
    textContent: isIndeterminate && !internalChecked ? "–" : "✓",
    color: isIndeterminate && !internalChecked ? rimFor(false) : tickFor(internalChecked),
    fontSize: Math.max(12, Math.round(size * 0.65)),
    fontWeight: "bold",
    lineHeight: 1,
    display: internalChecked || isIndeterminate ? "inline-block" : "none",
  });
  checkMarkRef = checkMark;

  // The visual box. Everything drawn lives here, so the root below can be the
  // finger's target without becoming a 40-unit checkbox.
  const box = WidgetFactory({
    width: size,
    height: size,
    border: `2px solid ${rimFor(internalChecked)}`,
    borderRadius: boxRadius,
    backgroundColor: fillFor(internalChecked),
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "all 0.2s ease",
    boxSizing: "border-box",
    flexShrink: 0,
    child: checkMark,
  });
  checkboxRef = box;

  // Createste main checkbox container
  //
  // The overhang is given back with a negative margin. A 40-unit box in the
  // layout next to a label stretched the row to 40 and left the text at the top
  // of it, so the box sat ~10 units below the words and the requested `gap` was
  // silently doubled. The press still lands on the full 40-unit box, which now
  // overflows its layout footprint instead of pushing the row around it.
  const overhang = Math.max(0, (TAP_MINIMUM - size) / 2);

  // A `label` is part of the control, not a caption beside it: the whole row is
  // pressable. It also cannot reach the factory as a flat prop, which would set
  // the root's `textContent` and wipe the box it is supposed to describe.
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
    widgetName: "Checkbox",
    // The drawn box is a `span` and the root is a row, so nothing here is a
    // checkbox to an assistive technology unless the widget says so. `role`
    // reaches the factory before `applyEffects`, which is what keeps the engine
    // from labelling the control `button`.
    role: "checkbox",
    "aria-checked":
      isIndeterminate && !internalChecked ? "mixed" : String(Boolean(internalChecked)),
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
    child: isLabelled ? [box, labelEl] : box,
  };

  // Pressing the words must not scale the words. The box on its own keeps the
  // default press feedback, because there the root *is* the control.
  if (isLabelled) rootProps.disableTransform = true;

  // A caller's radius is the control's, so it rounds the drawn box above. It is
  // re-applied to the root only when it was actually given: that row is where a
  // `bgColor` lands on a labelled checkbox, and it must keep the corner such an app
  // already saw. Left alone otherwise, because the root is invisible and its own
  // corner is nobody's business.
  if (borderRadius !== null) rootProps.borderRadius = borderRadius;

  const checkbox = WidgetFactory({ ...rootProps, ...rest });

  // Inline usage (a checkbox dropped mid-paragraph) would otherwise
  // baseline-align the box's bottom edge and lift the square above the text.
  checkbox.style.verticalAlign = "middle";
  if (isDisabled) checkbox.setAttribute("aria-disabled", "true");

  // Handle click — always attached and guarded at press time, so `disabled`
  // can change live. Routed through the factory's props instead of assigning
  // `onclick` directly: `assignProps` clears `onclick` on every update and
  // only re-applies handlers it can see in the merged props, so a direct
  // assignment died on the first `update()` — and every reactive setter
  // (opacity, bgColor, padding…) calls update — leaving the control unable
  // to toggle ever again.
  const handleClick = (e) => {
    if (isDisabled) return;
    e.stopPropagation();
    if (tristate) {
      const next = internalChecked === false ? true : internalChecked === true ? null : false;
      internalChecked = next;
      updateUI(next);
      if (pressHandler) pressHandler(next);
      return;
    }
    // A mixed box says "some are on": the first press means "all of them".
    const wasIndeterminate = isIndeterminate;
    isIndeterminate = false;
    const newChecked = wasIndeterminate ? true : !internalChecked;
    internalChecked = newChecked;
    updateUI(newChecked);
    if (pressHandler) pressHandler(newChecked);
  };
  checkbox.update({ onPress: handleClick });

  // Hover effect — on the drawn square, not the whole labelled row.
  checkbox.addEventListener("mouseenter", () => {
    if (!isDisabled && !internalChecked) {
      // `color-mix` rather than `activeColor + "20"`: that string concat only
      // produced a valid color for `#rrggbb` hexes and silently broke on
      // `rgba()`, named colors and 3-digit hex `activeColor` values.
      box.style.backgroundColor = `color-mix(in srgb, ${activeColor} 12%, transparent)`;
    }
  });

  checkbox.addEventListener("mouseleave", () => {
    if (!isDisabled && !internalChecked) {
      box.style.backgroundColor = fillFor(false);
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
      checkbox.appendChild(labelEl);
      checkbox.style.justifyContent = "flex-start";
      checkbox.style.gap = toREM(12);
      checkbox.style.margin = toREM(0);
      checkbox.style.minWidth = "";
    } else if (hasLabel && labelEl) {
      labelEl.update({ text: String(nextLabel) });
    } else if (!hasLabel && labelEl) {
      labelEl.remove();
      labelEl = null;
      checkbox.style.justifyContent = "center";
      checkbox.style.gap = "";
      checkbox.style.margin = toREM(- overhang);
      checkbox.style.minWidth = toREM(TAP_MINIMUM);
    }
  };

  // State props are this widget's own: letting `checked`/`disabled`/`label`
  // reach the factory root set junk attributes (label wiped the row to bare
  // text) while the box kept its construction state.
  composeUpdate(checkbox, ["checked", "disabled", "indeterminate", "onPress", "onCheck", "label", "checkColor", "fillColor", "tristate"], (next) => {
    if (next.checked !== undefined) {
      internalChecked = tristate && next.checked === null ? null : Boolean(next.checked);
      updateUI(internalChecked);
    }
    if (next.tristate !== undefined) {
      tristate = Boolean(next.tristate);
      updateUI(internalChecked);
    }
    if (next.indeterminate !== undefined) {
      isIndeterminate = Boolean(next.indeterminate);
      updateUI(internalChecked);
    }
    if (next.disabled !== undefined) {
      isDisabled = Boolean(next.disabled);
      offColor = isDisabled ? colors.border : colors.gray500;
      checkbox.style.cursor = isDisabled ? "not-allowed" : "pointer";
      checkbox.style.opacity = isDisabled ? "0.5" : "1";
      if (isDisabled) checkbox.setAttribute("aria-disabled", "true");
      else checkbox.removeAttribute("aria-disabled");
      if (labelEl) labelEl.style.color = isDisabled ? colors.textDisabled : colors.text;
      updateUI(internalChecked);
    }
    if (next.checkColor !== undefined) {
      checkColor = next.checkColor;
      updateUI(internalChecked);
    }
    if (next.fillColor !== undefined) {
      fillColor = next.fillColor;
      updateUI(internalChecked);
    }
    if (next.onCheck !== undefined) pressHandler = next.onCheck;
    if (next.onPress !== undefined) pressHandler = next.onPress;
    if (next.label !== undefined) syncLabel(next.label);
    // composeUpdate strips owned keys from _originalProps; keep the internal
    // toggle handler there so factory updates keep re-applying it.
    if (checkbox._originalProps) checkbox._originalProps.onPress = handleClick;
  });

  // Public methods
  checkbox.setChecked = (newChecked, triggerCallback = true) => {
    const normalized = tristate && newChecked === null ? null : Boolean(newChecked);
    if (internalChecked !== normalized) {
      internalChecked = normalized;
      updateUI(normalized);
      if (triggerCallback && pressHandler) pressHandler(normalized);
    }
  };

  checkbox.getChecked = () => internalChecked;

  checkbox.setIndeterminate = (next, triggerCallback = false) => {
    isIndeterminate = Boolean(next);
    updateUI(internalChecked);
    if (triggerCallback && pressHandler) pressHandler(internalChecked);
  };

  return checkbox;
};

export default Checkbox;
