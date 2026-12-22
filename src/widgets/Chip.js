/**
 * @file Chip.js
 * @description A compact label/tag widget, optionally adorned with a leading
 * icon and a delete button. Supports "filled" and "outlined" variants with
 * configurable colors, sizing, and elevation.
 */

import { WidgetFactory } from "../widget-factory/index.js";
import { Row } from "./Row.js";
import { Text } from "./Text.js";
import { Icon } from "./Icon.js";
import { colors } from "../utils/themes.js";
import { readableInk } from "../utils/readableInk.js";
import { PILL, TAP_MINIMUM } from "../tools/index.js";
import { toREM } from "../utils/units.js";
import { applyEffects } from "../widget-factory/effects.js";
import { composeUpdate } from "../utils/composeUpdate.js";

/**
 * Creates a Chip widget — a small interactive label commonly used for tags,
 * filters, or multi-select values.
 *
 * @param {Object} props - Configuration for the chip.
 * @param {string} props.label - The text displayed inside the chip.
 * @param {string} [props.icon] - Optional Material icon name rendered before the label.
 * @param {Function} [props.onPress] - Called when the chip is clicked. When provided, the cursor becomes a pointer and a hover opacity effect is added.
 * @param {Function} [props.onDelete] - When provided, renders a close ("×") icon on the right side of the chip. Called when that icon is clicked.
 * @param {'filled'|'outlined'} [props.variant='filled'] - Visual style. 'filled' uses a solid background; 'outlined' uses a transparent background with a border.
 * @param {string} [props.color=colors.primary] - Chip accent color: used as the background (filled) or border/text (outlined).
 * @param {string} [props.textColor] - Explicit text color override. Defaults to `colors.onPrimary` (filled) or `color` (outlined).
 * @param {string} [props.borderColor] - Explicit border color override (outlined variant only). Defaults to `color`.
 * @param {number} [props.borderRadius=999] - Corner radius in framework units (converted to `rem`). The default clamps to a pill.
 * @param {number|string} [props.padding] - Internal padding. A number is a uniform gutter (doubled horizontally); omitted it is 4 vertical x 12 horizontal, in framework units.
 * @param {number} [props.gap=4] - Gap in pixels between icon, label, and delete icon.
 * @param {number} [props.size=12] - Font size in pixels. Also scales the icons proportionally.
 * @param {number} [props.elevation=0] - Box-shadow depth. 0 means no shadow.
 * @returns {HTMLElement} The chip container element.
 */
export const Chip = (props = {}) => {
  let {
    label,
    avatar,
    icon,
    onPress,
    onDelete,
    variant = "filled",
    color = colors.primary,
    // The chip's own plate. It has to be taken out of `props` here: left in, it
    // travels through `...rest` onto the outer wrapper — and the wrapper is the
    // 40-unit tap target with no radius, so a chip that named its background
    // painted a rectangle of it behind the pill.
    bgColor,
    backgroundColor,
    textColor,
    borderColor,
    borderRadius = PILL,
    padding,
    gap = 4,
    size = 12,
    elevation = 0,
    disabled = false,
    selected = false,
    ...rest
  } = props;

  let pressHandler = onPress;
  let deleteHandler = onDelete;
  let isDisabled = Boolean(disabled);
  let isSelected = Boolean(selected);
  let chipBg = bgColor;
  let chipBgAlt = backgroundColor;
  let currentTextColor = textColor;
  let currentBorderColor = borderColor;

  /**
   * `4px 12px` as a literal string reaches the factory as raw CSS and freezes
   * there: the chip's type grew with the reader's font and its gutters did not.
   * Numbers go through `toREM` instead, and the pair is on the spacing scale.
   */
  const chipPadding =
    padding === undefined
      ? {
          // The delete glyph carries the 40-unit target itself, so the row does
          // not need a second gutter above and below it.
          paddingVertical: onDelete ? 0 : 4,
          paddingHorizontal: 12,
        }
      : typeof padding === "number"
        ? { paddingVertical: padding, paddingHorizontal: padding * 2 }
        : { padding };

  // Derive background, text, and border colors from the variant. A filled chip
  // takes the plate its caller named; an outlined one keeps the variant's
  // contract and stays transparent, the same answer `Button` gives when a
  // `bgColor` is handed to `variant: "outlined"`. Either way the name is consumed
  // here, so it never reaches the wrapper and paints a square plate.
  let pillColor, txtColor, brdColor;
  const deriveColors = () => {
    const plate = chipBg || chipBgAlt;
    // A chosen filter chip reads as pressed: the accent becomes its plate,
    // whatever variant it started as.
    if (isSelected && !isDisabled) {
      pillColor = plate || color;
      txtColor = currentTextColor || (plate ? readableInk(plate, colors.text) : colors.onPrimary);
      brdColor = "transparent";
      return;
    }
    if (variant === "outlined") {
      pillColor = "transparent";
      txtColor = currentTextColor || color;
      brdColor = currentBorderColor || color;
    } else {
      pillColor = plate || color;
      // The label sits on the plate, so its ink follows the plate. On the default
      // primary that is the theme's ink — in dark mode a primary chip is near-white
      // and white words would vanish — and once the caller names a pale plate,
      // picking the readable ink is what stops the label disappearing again.
      txtColor = currentTextColor || (plate ? readableInk(plate, colors.text) : colors.onPrimary);
      brdColor = "transparent";
    }
  };
  deriveColors();

  const children = [];

  // Optional avatar (an image, an initials badge…) before everything else.
  let avatarEl = null;
  if (avatar) {
    avatarEl = WidgetFactory({
      tag: "div",
      display: "flex",
      alignItems: "center",
      flexShrink: 0,
      child: avatar,
    });
    children.push(avatarEl);
  }

  // Optional leading icon — inherits the chip's text color for visual consistency
  let iconEl = null;
  if (icon) {
    iconEl = Icon({
      name: icon,
      size: size,
      color: txtColor,
    });
    children.push(iconEl);
  }

  const labelText = Text({
    text: label,
    size: size,
    color: txtColor,
    weight: "500",
  });
  children.push(labelText);

  // Optional trailing delete button — stopPropagation prevents triggering onPress
  let closeIconEl = null;
  const makeCloseIcon = () =>
    Icon({
      name: "close",
      // The glyph is decoration and the ligature is not a name: "close" is what a
      // reader would say, on a control whose whole job is to take this label away.
      "aria-label": label ? `Remove ${label}` : "Remove",
      size: Math.max(12, size - 2),
      // The glyph stays small; the box is the 40-unit target, in framework
      // units so it grows with the reader's font like every other length.
      // The box keeps its literal 40 of height (the tap contract measures
      // that), and the negative vertical margin pays 16 back so the pill
      // keeps the height of a normal chip instead of towering over it.
      width: TAP_MINIMUM,
      height: TAP_MINIMUM,
      marginVertical: -8,
      color: txtColor,
      cursor: "pointer",
      onclick: (e) => {
        e.stopPropagation();
        if (isDisabled) return;
        deleteHandler?. ();
      },
    });
  if (deleteHandler) {
    closeIconEl = makeCloseIcon();
    children.push(closeIconEl);
  }

  // Inner Row lays out icon + label + delete icon horizontally
  const chipContent = Row({
    alignItems: "center",
    gap: gap,
    backgroundColor: pillColor,
    border: variant === "outlined" ? `1px solid ${brdColor}` : "none",
    borderRadius: borderRadius,
    ...chipPadding,
    width: "fit-content",
    minWidth: "auto",
    boxShadow:
      elevation > 0
        ? `0 ${elevation}px ${elevation * 2}px rgba(0,0,0,0.1)`
        : "none",
    children: children,
  });

  // Outer wrapper element enables the onclick without styling conflicts.
  // A chip you can press or dismiss is a target, so the wrapper carries the
  // Fitts floor while the pill inside keeps its compact 23-unit height.
  const chip = WidgetFactory({
    widgetName: "Chip",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    ...(onPress || onDelete ? { minHeight: TAP_MINIMUM } : {}),
    cursor: isDisabled ? "not-allowed" : onPress ? "pointer" : "default",
    opacity: isDisabled ? 0.5 : 1,
    transition: "all 0.2s ease",
    child: chipContent,
    // One stable handler that decides at press time: a chip disabled later is
    // inert without rewriting onclick behind the engine's back.
    onclick: onPress
      ? (event) => {
          if (isDisabled) return;
          if (typeof pressHandler === "function") pressHandler(event);
        }
      : null,
    ...rest,
  });

  /** The chosen/disabled state on the root: ARIA, Tab stop and cursor. */
  const syncState = () => {
    chip.style.cursor = isDisabled ? "not-allowed" : pressHandler ? "pointer" : "default";
    chip.style.opacity = isDisabled ? "0.5" : "1";
    if (isDisabled) {
      chip.setAttribute("aria-disabled", "true");
      chip.setAttribute("tabindex", "-1");
      chip.removeAttribute("aria-pressed");
    } else {
      chip.removeAttribute("aria-disabled");
      if (pressHandler) {
        chip.setAttribute("aria-pressed", isSelected ? "true" : "false");
        chip.setAttribute("tabindex", "0");
      } else {
        chip.removeAttribute("aria-pressed");
        chip.removeAttribute("tabindex");
      }
    }
    if (closeIconEl) closeIconEl.style.cursor = isDisabled ? "not-allowed" : "pointer";
  };
  syncState();

  // Hover effects that respect the chip's visual variant
  if (onPress) {
    chip.addEventListener("mouseenter", () => {
      if (isDisabled) return;
      if (variant === "filled") {
        // Slightly dim the chip to signal interactivity
        chip.style.opacity = "0.85";
      } else if (chipContent) {
        // Tint the outlined chip background subtly on hover
        chipContent.style.backgroundColor = `${color}10`;
      }
    });
    chip.addEventListener("mouseleave", () => {
      if (isDisabled) return;
      if (variant === "filled") {
        chip.style.opacity = "1";
      } else if (chipContent) {
        // Leaving restores the chip's own plate, which is not always transparent.
        chipContent.style.backgroundColor = pillColor;
      }
    });
  }

  // `label` is owned here: routed to the factory it would become a
  // textContent assignment that wipes the pill's icon and delete button.
  // The visual props are owned too: variant/color/icon/onDelete used to be
  // construction-only, with replacements landing as junk attributes.
  const applyChipColors = () => {
    deriveColors();
    chipContent.style.backgroundColor = pillColor;
    chipContent.style.border = variant === "outlined" ? `1px solid ${brdColor}` : "none";
    labelText.style.color = txtColor;
    iconEl?.style && (iconEl.style.color = txtColor);
    if (closeIconEl) closeIconEl.style.color = txtColor;
  };
  composeUpdate(
    chip,
    ["label", "icon", "onPress", "onDelete", "variant", "color", "bgColor", "backgroundColor", "textColor", "borderColor", "size", "disabled", "selected", "avatar"],
    (next) => {
      if (next.label !== undefined) {
        labelText.textContent = next.label == null ? "" : String(next.label);
        label = next.label;
        if (closeIconEl) {
          closeIconEl.setAttribute(
            "aria-label",
            next.label ? `Remove ${next.label}` : "Remove",
          );
        }
      }
      if (next.avatar !== undefined) {
        avatar = next.avatar;
        if (avatarEl) {
          avatarEl.remove();
          avatarEl = null;
        }
        if (avatar) {
          avatarEl = WidgetFactory({
            tag: "div",
            display: "flex",
            alignItems: "center",
            flexShrink: 0,
            child: avatar,
          });
          chipContent.insertBefore(avatarEl, chipContent.firstChild);
        }
      }
      if (next.icon !== undefined) {
        icon = next.icon;
        if (icon && iconEl) {
          iconEl.update({ name: String(icon) });
        } else if (icon && !iconEl) {
          iconEl = Icon({ name: String(icon), size: size, color: txtColor });
          chipContent.insertBefore(iconEl, labelText);
        } else if (!icon && iconEl) {
          iconEl.remove();
          iconEl = null;
        }
      }
      if (next.onPress !== undefined) {
        pressHandler = next.onPress;
        chip.onclick = pressHandler
          ? (event) => {
              if (isDisabled) return;
              pressHandler(event);
            }
          : null;
        if (chip._originalProps) chip._originalProps.onclick = chip.onclick;
        chip.style.cursor = pressHandler ? "pointer" : "default";
        // Same pass Button runs: a live handler swap goes through the
        // engine so pressable state (role/tabIndex/keyboard) stays in sync.
        applyEffects(chip);
      }
      if (next.onDelete !== undefined) {
        deleteHandler = next.onDelete;
        if (deleteHandler && !closeIconEl) {
          closeIconEl = makeCloseIcon();
          chipContent.appendChild(closeIconEl);
        } else if (!deleteHandler && closeIconEl) {
          closeIconEl.remove();
          closeIconEl = null;
        }
        if (padding === undefined) {
          chipContent.style.paddingTop = deleteHandler ? toREM(0) : toREM(4);
          chipContent.style.paddingBottom = deleteHandler ? toREM(0) : toREM(4);
        }
      }
      let recolor = false;
      if (next.variant !== undefined) { variant = next.variant; recolor = true; }
      if (next.color !== undefined) { color = next.color; recolor = true; }
      if (next.bgColor !== undefined) { chipBg = next.bgColor; recolor = true; }
      if (next.backgroundColor !== undefined) { chipBgAlt = next.backgroundColor; recolor = true; }
      if (next.textColor !== undefined) { currentTextColor = next.textColor; recolor = true; }
      if (next.borderColor !== undefined) { currentBorderColor = next.borderColor; recolor = true; }
      if (recolor) applyChipColors();
      if (next.disabled !== undefined) { isDisabled = Boolean(next.disabled); recolor = true; }
      if (next.selected !== undefined) { isSelected = Boolean(next.selected); recolor = true; }
      if (recolor) applyChipColors();
      syncState();
      if (next.size !== undefined) {
        size = next.size;
        labelText.update({ size: size });
        iconEl?.update({ size: size });
        closeIconEl?.update({ size: Math.max(12, size - 2) });
      }
    },
  );

  return chip;
};

export default Chip;
