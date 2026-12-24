/**
 * @file Button.js
 * @description Button with size presets, variants, icons and gradient support.
 */
import { WidgetFactory } from "../widget-factory/index.js"; import { colors } from "../utils/themes.js";
import { SHADOW_LEVELS, TAP_MINIMUM } from "../tools/index.js";
import { toREM } from "../utils/units.js";
import { readableInk } from "../utils/readableInk.js";
import { Text } from "./Text.js";
import { Icon } from "./Icon.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { isBreakpointValue, pick, onBreakpointChange } from "../tools/breakpoints.js";
import { applyEffects } from "../widget-factory/effects.js";
import { injectKeyframes } from "../utils/styleInjector.js";
import { markMotionLoop } from "../animations/motion.js";

// ============================================================
// CONFIGURATION
// ============================================================

/**
 * Every number here is a framework unit — the factory converts lengths to `rem`,
 * so the whole preset grows with the reader's font size instead of freezing at
 * the pixel it was written in.
 *
 * `minHeight` is the Fitts floor: a pressable box the finger can hit, set on the
 * box rather than reached through padding, so `small` stays a small *looking*
 * control that is still a real target. `medium` and `large` land on 40 and 48;
 * `small` is 32 and is a desktop-density escape hatch, not a touch target.
 */
// Boolean props accept a boolean or the strings "true"/"false" (state/JSON
// values often do). `Boolean("false")` is true, which disabled every button
// whose state came back from storage as a string.
const asBoolean = (value) => {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }
  return Boolean(value);
};

const SIZE_PRESETS = {
  small: { padding: [4, 12], fontSize: 12, gap: 4, iconSize: 16, minHeight: 32 },
  medium: { padding: [8, 16], fontSize: 14, gap: 8, iconSize: 20, minHeight: TAP_MINIMUM },
  large: { padding: [12, 24], fontSize: 16, gap: 12, iconSize: 24, minHeight: 48 },
};

// ============================================================
// HELPERS
// ============================================================

function normalizeSpacing(value, defaultPair) {
  if (value === undefined) return defaultPair;
  if (typeof value === "number") return [value, value * 2];
  if (Array.isArray(value) && value.length === 2) return value;
  return value;
}

function computeBackground(variant, disabled, bgColor, gradient, namesItsOwnFill) {
  if (disabled) return colors.gray100;
  if (variant === "filled") return gradient || bgColor || colors.primary;
  // Tonal is the brand wash: primaryBg unless the caller named a fill.
  if (variant === "tonal") return gradient || (namesItsOwnFill ? bgColor : colors.primaryBg);
  // Destructive is the danger plate; its ink is chosen against it below.
  if (variant === "destructive") {
    return gradient || (namesItsOwnFill ? bgColor : colors.dangerPlate);
  }
  return "transparent";
}

function computeTextColor(variant, disabled, color, background, inkFromFill, explicitColor = false) {
  if (disabled) return colors.textDisabled;
  if (variant === "destructive") {
    if (explicitColor) return color;
    return readableInk(background, "#ffffff");
  }
  if (variant === "filled" || variant === "tonal") {
    // The default `color` is the theme's ink, which is the right answer for a
    // filled button sitting on the default surface. Once the caller names the
    // fill, that ink can be the fill itself (dark on the light theme's primary,
    // near-white on the dark theme's), so the label has to follow the plate.
    if (!inkFromFill) return color;
    if (variant === "filled") {
      if (background === colors.primary) return colors.onPrimary;
      if (background === colors.secondary) return colors.onSecondary;
    }
    return readableInk(background, colors.text);
  }
  return color || background || colors.primary;
}

function computeBorder(variant, disabled, color, bgColor, borderColor, namesItsOwnFill) {
  if (disabled) return `1px solid ${colors.gray300}`;
  if (variant === "outlined") {
    const tint = color || bgColor || colors.primary;
    return `2px solid ${tint}`;
  }
  if (variant === "text" || variant === "tonal" || variant === "ghost" || variant === "destructive") {
    return "none";
  }
  // A filled button whose caller named the fill is a colour decision; a neutral
  // grey ring around it is an edge that belongs to no token and reads as a
  // rendering bug on the deep variants. A button that names no fill lands on
  // `colors.surface`, and there the hairline is what keeps the control findable
  // on a card of the same colour. An explicit `borderColor` always wins.
  if (borderColor) return `1px solid ${borderColor}`;
  return namesItsOwnFill ? "none" : `1px solid ${colors.border}`;
}

function createIcon(name, size, color) {
  if (!name) return null;
  return Icon({ name, size, color, display: "inline-flex" });
}

function resolveIconNames(props) {
  const { icon, iconPosition, iconTop, iconLeft, iconRight, iconBottom } =
    props;
  return {
    top: iconTop || (icon && iconPosition === "top" ? icon : null),
    left: iconLeft || (icon && iconPosition === "left" ? icon : null),
    right: iconRight || (icon && iconPosition === "right" ? icon : null),
    bottom: iconBottom || (icon && iconPosition === "bottom" ? icon : null),
  };
}

function buildIconElements(iconNames, size, color) {
  return {
    top: createIcon(iconNames.top, size, color),
    left: createIcon(iconNames.left, size, color),
    right: createIcon(iconNames.right, size, color),
    bottom: createIcon(iconNames.bottom, size, color),
  };
}

/**
 * The busy indicator: a ring that turns while the press is in flight.
 *
 * A `div`, not a `span`: the label is found as `span:not(.material-icons)`, and
 * a span here would be mistaken for it.
 */
function createSpinner(color, size) {
  injectKeyframes(
    "button-spin",
    "0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); }",
  );
  const spinner = WidgetFactory({
    tag: "div",
    width: size,
    height: size,
    border: `2px solid ${color}`,
    // `borderTop` is the registered longhand (there is no borderTopColor row),
    // and it comes after `border` so it wins the top edge.
    borderTop: "2px solid transparent",
    borderRadius: "50%",
    display: "inline-block",
    flexShrink: 0,
    animation: "button-spin 0.8s linear infinite",
  });
  // A loop written straight to `style.animation` has to hook itself into the
  // reduced-motion rule.
  markMotionLoop(spinner);
  return spinner;
}

function buildButtonChildren(text, textColor, fontSize, gap, iconElements) {
  const children = [];

  if (iconElements.top) children.push(iconElements.top);

  const middleRow = [];
  if (iconElements.left) middleRow.push(iconElements.left);
  if (text) {
    const label = Text({ text, color: textColor, size: fontSize, weight: "bold" });
    // A button label is a label, not a paragraph. Left loose, a long one wraps
    // to three lines inside a fixed-height pill: the text outgrows the padding
    // box and the capsule's rounded ends cut into the words. One line with an
    // ellipsis keeps the shape; the full string stays the accessible name. A
    // block of copy that needs to wrap is a card or a list tile, not a button.
    label.style.whiteSpace = "nowrap";
    label.style.overflow = "hidden";
    label.style.textOverflow = "ellipsis";
    label.style.minWidth = "0";
    middleRow.push(label);
  }
  if (iconElements.right) middleRow.push(iconElements.right);

  if (middleRow.length > 0) {
    children.push(
      WidgetFactory({
        tag: "div",
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap,
        // Without this the row refuses to shrink below the label's intrinsic
        // width and the ellipsis never engages inside a constrained button.
        minWidth: 0,
        maxWidth: "100%",
        child: middleRow,
      }),
    );
  }

  if (iconElements.bottom) children.push(iconElements.bottom);

  if (children.length === 0 && iconElements.left) {
    children.push(iconElements.left);
  }

  return children;
}

function applySpacingToProps(buttonProps, padding, margin, fallbackPadding) {
  const normalizedPadding = normalizeSpacing(padding, fallbackPadding);
  const normalizedMargin = normalizeSpacing(margin, undefined);

  if (Array.isArray(normalizedPadding)) {
    buttonProps.paddingTop = normalizedPadding[0];
    buttonProps.paddingBottom = normalizedPadding[0];
    buttonProps.paddingLeft = normalizedPadding[1];
    buttonProps.paddingRight = normalizedPadding[1];
  } else if (normalizedPadding !== undefined) {
    buttonProps.padding = normalizedPadding;
  }

  if (Array.isArray(normalizedMargin)) {
    buttonProps.marginTop = normalizedMargin[0];
    buttonProps.marginBottom = normalizedMargin[0];
    buttonProps.marginLeft = normalizedMargin[1];
    buttonProps.marginRight = normalizedMargin[1];
  } else if (normalizedMargin !== undefined) {
    buttonProps.margin = normalizedMargin;
  }
}

// ============================================================
// MAIN COMPONENT
// ============================================================

export const Button = (props = {}) => {
  let {
    text,
    iconLeft,
    iconRight,
    iconTop,
    iconBottom,
    icon,
    gradient,
    padding,
    margin,
    onPress,
    iconPosition = "left",
    variant = "filled",
    size = "medium",
    fontSize,
    borderRadius = 16,
    elevation = null,
    disabled: disabledProp = false,
    // A press that is in flight: the label stays (it is the accessible name),
    // a ring turns, and the button cannot be pressed again.
    loading: loadingProp = false,
    href,
    target,
    rel,
    fullWidth = false,
    bgColor = colors.surface,
    color = colors.text,
    ...rest
  } = props;

  let disabled = asBoolean(disabledProp);
  let loading = asBoolean(loadingProp);

  // size and variant are widget-owned props, so a breakpoint map has to be
  // resolved here (the factory never sees them). adaptive defaults to true;
  // with adaptive: false a map is refused and the fallback is used.
  const adaptiveOn = props.adaptive !== false;
  const resolveOwned = (raw, fallback) =>
    isBreakpointValue(raw) ? (adaptiveOn ? pick(raw, fallback) : fallback) : raw;
  let rawSize = size;
  let rawVariant = variant;
  size = resolveOwned(rawSize, "medium");
  variant = resolveOwned(rawVariant, "filled");
  let sizePreset = SIZE_PRESETS[size] || SIZE_PRESETS.medium;
  const isLink = Boolean(href);
  // Depth follows the variant: a text or outlined button is not a surface lifted
  // off the page, and a shadow drawn around a transparent box paints a grey blob
  // where the label should sit alone. An explicit `elevation` still wins.
  const lifted =
    elevation === null ? (variant === "filled" || variant === "destructive" ? 2 : 0) : elevation;
  const shadow = SHADOW_LEVELS[lifted] || SHADOW_LEVELS[0];

  // `bgColor` always has a value (the default is the surface), so whether the
  // caller chose the fill has to be read off the props, not the local.
  const namesItsOwnFill =
    props.bgColor !== undefined ||
    props.backgroundColor !== undefined ||
    !!gradient;
  const background = computeBackground(variant, disabled, bgColor, gradient, namesItsOwnFill);
  const textColor = computeTextColor(
    variant,
    disabled,
    color,
    background,
    props.color === undefined && namesItsOwnFill,
    props.color !== undefined,
  );
  const border = computeBorder(
    variant,
    disabled,
    color,
    bgColor,
    rest.borderColor,
    namesItsOwnFill,
  );

  const iconNames = resolveIconNames({
    icon,
    iconPosition,
    iconTop,
    iconLeft,
    iconRight,
    iconBottom,
  });

  const iconElements = buildIconElements(
    iconNames,
    sizePreset.iconSize,
    textColor,
  );

  const children = buildButtonChildren(
    text,
    textColor,
    // An explicit fontSize sizes the label itself; before this it only set
    // CSS on the <button>, where the labelled child Text ignored it.
    fontSize ?? sizePreset.fontSize,
    sizePreset.gap,
    iconElements,
  );
  if (loading) children.unshift(createSpinner(textColor, sizePreset.iconSize));

  const hasTopOrBottomIcon = !!(iconElements.top || iconElements.bottom);
  const flexDirection = hasTopOrBottomIcon ? "column" : "row";

  const buttonProps = {
    // A link variant is the browser's own element, not a button wearing its
    // look: Enter, middle click, "open in a new tab" and the status bar all
    // come free with an anchor.
    tag: isLink ? "a" : "button",
    widgetName: "Button",
    ...(isLink && !disabled && !loading ? { href } : null),
    display: "inline-flex",
    flexDirection,
    alignItems: "center",
    justifyContent: "center",
    gap: sizePreset.gap,
    borderRadius,
    minHeight: sizePreset.minHeight,
    width: fullWidth ? "100%" : "auto",
    backgroundColor: background,
    border,
    color: textColor,
    boxShadow: shadow,
    cursor: disabled ? "not-allowed" : loading ? "progress" : "pointer",
    opacity: disabled ? 0.6 : 1,
    transition: "all 0.2s ease",
    boxSizing: fullWidth ? "border-box" : undefined,
    flexShrink: fullWidth ? undefined : 0,
    onclick: disabled || loading ? null : onPress,
    child: children.length === 1 ? children[0] : children,
    ...rest,
  };

  applySpacingToProps(buttonProps, padding, margin, sizePreset.padding);

  if (gradient) {
    buttonProps.background = gradient;
    delete buttonProps.backgroundColor;
  }

  const button = WidgetFactory(buttonProps);
  const syncLinkState = () => {
    if (!isLink) return;
    if (href && !disabled && !loading) button.setAttribute("href", href);
    else button.removeAttribute("href");
    if (disabled || loading) {
      button.setAttribute("aria-disabled", "true");
      button.setAttribute("tabindex", "-1");
    } else {
      button.removeAttribute("aria-disabled");
      button.removeAttribute("tabindex");
    }
  };
  if (isLink) {
    if (target) button.setAttribute("target", target);
    if (rel || target === "_blank") button.setAttribute("rel", rel || "noopener noreferrer");
    syncLinkState();
  } else {
    button.setAttribute("type", "button");
    // The native property, not just `onclick: null`: without it a disabled
    // button stayed a Tab stop that announced itself as operable.
    button.disabled = Boolean(disabled || loading);
  }
  if (loading) button.setAttribute("aria-busy", "true");

  // A breakpoint map on size or variant repaints the live button when the
  // window crosses a step. Only widgets that asked for a map subscribe.
  if (adaptiveOn && (isBreakpointValue(rawSize) || isBreakpointValue(rawVariant))) {
    const stopOwnedBreakpoints = onBreakpointChange(() => {
      const nextSize = resolveOwned(rawSize, "medium");
      const nextVariant = resolveOwned(rawVariant, "filled");
      let repaint = false;
      if (nextSize !== size) {
        applySizePreset(nextSize);
        repaint = true;
      }
      if (nextVariant !== variant) {
        variant = nextVariant;
        repaint = true;
      }
      if (repaint) rebuildButtonContent();
    });
    button.onUnmount(stopOwnedBreakpoints);
  }

  // `text`/`disabled`/`onPress` are owned here: letting them reach the factory
  // root turned update({text}) into a textContent wipe of the whole pill.
  let labelEl = button.querySelector("span:not(.material-icons)");
  const ensureLabel = () => {
    if (labelEl) return labelEl;
    const span = Text({
      text: "",
      color: textColor,
      size: fontSize ?? sizePreset.fontSize,
      weight: "bold",
    });
    span.style.whiteSpace = "nowrap";
    span.style.overflow = "hidden";
    span.style.textOverflow = "ellipsis";
    span.style.minWidth = "0";
    (button.querySelector("div") || button).appendChild(span);
    labelEl = span;
    return span;
  };
  /** Applies a resolved size preset to the live button (construction + update + breakpoint). */
  const applySizePreset = (nextSize) => {
    size = nextSize;
    sizePreset = SIZE_PRESETS[size] || SIZE_PRESETS.medium;
    button.style.minHeight = toREM(sizePreset.minHeight);
    button.style.gap = toREM(sizePreset.gap);
    button.style.paddingTop = toREM(sizePreset.padding[0]);
    button.style.paddingBottom = toREM(sizePreset.padding[0]);
    button.style.paddingLeft = toREM(sizePreset.padding[1]);
    button.style.paddingRight = toREM(sizePreset.padding[1]);
    if (labelEl) labelEl.update({ size: fontSize ?? sizePreset.fontSize });
    button.querySelectorAll(".material-icons").forEach((glyph) => {
      glyph.style.fontSize = toREM(sizePreset.iconSize);
    });
  };
  // variant/icon* are owned too: they used to land as junk attributes while
  // the pill kept its construction plate and glyphs. Rebuilding reuses the
  // same derivation the construction path used, so a live switch paints
  // exactly what building with the new props would have painted.
  const rebuildButtonContent = () => {
    const background = computeBackground(variant, disabled, bgColor, gradient, namesItsOwnFill);
    const nextTextColor = computeTextColor(
      variant,
      disabled,
      color,
      background,
      props.color === undefined && namesItsOwnFill,
      props.color !== undefined,
    );
    const iconElements = buildIconElements(
      resolveIconNames({ icon, iconPosition, iconTop, iconLeft, iconRight, iconBottom }),
      sizePreset.iconSize,
      nextTextColor,
    );
    const newChildren = buildButtonChildren(
      text,
      nextTextColor,
      fontSize ?? sizePreset.fontSize,
      sizePreset.gap,
      iconElements,
    );
    if (loading) newChildren.unshift(createSpinner(nextTextColor, sizePreset.iconSize));
    button.replaceChildren(...newChildren);
    labelEl = button.querySelector("span:not(.material-icons)");
    button.style.flexDirection = iconElements.top || iconElements.bottom ? "column" : "row";
    if (gradient) {
      button.style.background = gradient;
      button.style.backgroundColor = "";
    } else {
      button.style.background = "";
      button.style.backgroundColor = background;
    }
    button.style.color = nextTextColor;
    button.style.border = computeBorder(variant, disabled, color, bgColor, rest.borderColor, namesItsOwnFill);
    const liftedNow =
      elevation === null ? (variant === "filled" || variant === "destructive" ? 2 : 0) : elevation;
    button.style.boxShadow = SHADOW_LEVELS[liftedNow] || SHADOW_LEVELS[0];
  };
  const BUTTON_OWNED_KEYS = [
    "text", "disabled", "loading", "onPress", "variant", "icon", "iconLeft", "iconRight", "href", "size", "gradient",
    "iconTop", "iconBottom", "iconPosition",
  ];
  composeUpdate(button, BUTTON_OWNED_KEYS, (next) => {
    if (next.text !== undefined) {
      text = next.text;
      ensureLabel().textContent = next.text == null ? "" : String(next.text);
      delete button._originalProps.text;
    }
    if (
      next.variant !== undefined ||
      next.icon !== undefined ||
      next.iconLeft !== undefined ||
      next.iconRight !== undefined ||
      next.iconTop !== undefined ||
      next.iconBottom !== undefined ||
      next.iconPosition !== undefined
    ) {
      if (next.variant !== undefined) {
        rawVariant = next.variant;
        variant = resolveOwned(rawVariant, "filled");
      }
      if (next.icon !== undefined) icon = next.icon;
      if (next.iconLeft !== undefined) iconLeft = next.iconLeft;
      if (next.iconRight !== undefined) iconRight = next.iconRight;
      if (next.iconTop !== undefined) iconTop = next.iconTop;
      if (next.iconBottom !== undefined) iconBottom = next.iconBottom;
      if (next.iconPosition !== undefined) iconPosition = next.iconPosition;
      rebuildButtonContent();
    }
    if (next.loading !== undefined) {
      loading = asBoolean(next.loading);
      if (isLink) syncLinkState();
      else button.disabled = Boolean(disabled || loading);
      if (loading) button.setAttribute("aria-busy", "true");
      else button.removeAttribute("aria-busy");
      button.style.cursor = disabled ? "not-allowed" : loading ? "progress" : "pointer";
      button.onclick = disabled || loading ? null : onPress || null;
      rebuildButtonContent();
      applyEffects(button);
      delete button._originalProps.loading;
    }
    if (next.disabled !== undefined) {
      disabled = asBoolean(next.disabled);
      if (isLink) syncLinkState();
      else button.disabled = Boolean(disabled || loading);
      button.style.opacity = disabled ? "0.6" : "1";
      button.style.cursor = disabled ? "not-allowed" : loading ? "progress" : "pointer";
      button.onclick = disabled || loading ? null : onPress || null;
      // A live handler change goes through the engine's own pass, so the
      // pressable state (cursor, effect listeners) stays in sync instead of
      // being a mouse-only assignment the factory never sees.
      applyEffects(button);
      delete button._originalProps.disabled;
    }
    if (next.size !== undefined) {
      rawSize = next.size;
      applySizePreset(resolveOwned(rawSize, "medium"));
      delete button._originalProps.size;
    }
    if (next.gradient !== undefined) {
      gradient = next.gradient;
      if (gradient) {
        button.style.background = gradient;
        button.style.backgroundColor = "";
      } else {
        // Back to the plate the variant computes, not a stale gradient.
        button.style.background = "";
        button.style.backgroundColor = background;
      }
      delete button._originalProps.gradient;
    }
    if (next.href !== undefined) {
      href = next.href;
      // The tag is chosen at creation: this updates the destination of a link.
      if (isLink) syncLinkState();
      delete button._originalProps.href;
    }
    if (next.onPress !== undefined) {
      onPress = next.onPress;
      if (!disabled && !loading) button.onclick = onPress || null;
      applyEffects(button);
      delete button._originalProps.onPress;
    }
  });

  return button;
};

export default Button;
