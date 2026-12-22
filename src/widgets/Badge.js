/**
 * @file Badge.js
 * @description An overlay badge that renders a small indicator on top of a
 * child element. Commonly used for notification counts, status dots, or
 * "new item" markers on icons and avatars.
 *
 * Returns the child element directly when the badge should not be displayed
 * (value is zero and `showZero` is false, or value is absent). Otherwise
 * wraps the child in a Stack container with the badge positioned absolutely.
 * A later `update({ value })` that makes the badge appear wraps the mounted
 * child in place, so a hidden badge is not stuck hidden forever.
 */

import { WidgetFactory } from "../widget-factory/index.js";
import { Stack } from "./Stack.js";
import { Text } from "./Text.js";
import { colors, subscribeTheme } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { composeUpdate } from "../utils/composeUpdate.js";

/**
 * Creates a Badge widget that overlays a small count or status indicator on
 * top of any child element.
 *
 * When `value` is falsy (and `showZero` is false), the child is returned
 * unwrapped — no DOM overhead is added for hidden badges.
 *
 * @param {Object} props - Configuration for the badge.
 * @param {number|string} props.value - The value to display. Numbers are formatted; strings are shown verbatim.
 * @param {HTMLElement} props.child - The element the badge is anchored to.
 * @param {string} [props.bgColor=colors.secondary] - Badge background color.
 * @param {string} [props.color=colors.text] - Badge text/icon color.
 * @param {number} [props.size=20] - Badge diameter in pixels; also controls font size proportionally.
 * @param {'top-right'|'top-left'|'bottom-right'|'bottom-left'} [props.position='top-right'] - Where to anchor the badge relative to the child.
 * @param {number} [props.borderWidth=2] - Width of the contrasting border around the badge in pixels.
 * @param {string} [props.borderColor=colors.surface] - Color of the border around the badge (typically matches the parent background).
 * @param {boolean} [props.showZero=false] - When true, the badge is visible even when `value` is 0.
 * @param {number} [props.max=99] - When `value` exceeds this, the badge shows `"{max}+"` instead of the raw number.
 * @param {number} [props.offset=0] - Additional pixel offset applied to the badge position for fine-tuning.
 * @returns {HTMLElement} The wrapped Stack element, or the child element directly if the badge is hidden.
 */
export const Badge = (props = {}) => {
  // Track whether the caller explicitly passed these color props, BEFORE
  // defaults are applied — the theme subscription should only fire when the
  // caller left the colors to the theme.
  const callerPassedBgColor = props.bgColor !== undefined;
  const callerPassedColor = props.color !== undefined;

  let {
    value,
    child,
    bgColor = colors.secondary,
    color = colors.onSecondary,
    size = 20,
    position = "top-right",
    borderWidth = 2,
    borderColor = colors.surface,
    showZero = false,
    max = 99,
    offset = 0,
    // false paints the bare dot (a presence light) instead of a number.
    showLabel = true,
    ...rest
  } = props;

  let currentValue = value;
  let currentBg = bgColor;
  let currentColor = color;
  let currentSize = size;
  let currentPosition = position;
  let currentBorderWidth = borderWidth;
  let currentBorderColor = borderColor;
  let currentShowZero = Boolean(showZero);
  let currentMax = max;
  let currentOffset = offset;
  let currentShowLabel = showLabel !== false;

  let unsubscribeTheme = null;
  let badgeElement = null;
  let badgeTextEl = null;
  let badgeStack = null;

  const hasValue = (v) => v !== undefined && v !== null && v !== "";
  const shouldShow = (v) =>
    hasValue(v) && (currentShowZero || (typeof v === "number" ? v > 0 : v !== ""));
  const displayFor = (v) =>
    typeof v === "number" && currentMax && v > currentMax ? `${currentMax}+` : v;

  const positions = {
    "top-right": (o) => ({ top: - o, right: - o, transform: "translate(50%, -50%)" }),
    "top-left": (o) => ({ top: - o, left: - o, transform: "translate(-50%, -50%)" }),
    "bottom-right": (o) => ({ bottom: - o, right: - o, transform: "translate(50%, 50%)" }),
    "bottom-left": (o) => ({ bottom: - o, left: - o, transform: "translate(-50%, 50%)" }),
  };

  const applyPosition = () => {
    if (!badgeElement) return;
    const pos = (positions[currentPosition] || positions["top-right"])(currentOffset);
    badgeElement.style.top = pos.top !== undefined ? toREM(pos.top) : "";
    badgeElement.style.right = pos.right !== undefined ? toREM(pos.right) : "";
    badgeElement.style.bottom = pos.bottom !== undefined ? toREM(pos.bottom) : "";
    badgeElement.style.left = pos.left !== undefined ? toREM(pos.left) : "";
    badgeElement.style.transform = pos.transform;
  };

  /** Side padding of the pill (none for the bare dot). */
  const pillPadding = () =>
    currentShowLabel ? "0 " + toREM(Math.max(currentSize / 3, 4)) : "0";

  const buildPill = () => {
    const finalBgColor = currentBg || currentColor || colors.danger;
    badgeTextEl = Text({
      text: currentShowLabel ? String(displayFor(currentValue) ?? "") : "",
      size: currentSize * 0.55,
      color: currentColor,
      weight: "bold",
      align: "center",
      lineHeight: 1,
    });
    badgeElement = WidgetFactory({
      widgetName: "Badge",
      position: "absolute",
      backgroundColor: finalBgColor,
      borderRadius: currentSize,
      minWidth: currentSize,
      height: currentSize,
      width: currentShowLabel ? undefined : currentSize,
      // Extra horizontal padding for two-digit numbers so they don't clip.
      // At the default size (20) the "99+" pill used to touch its border:
      // three glyphs at 0.55 size need the room too, not just larger badges.
      padding: toREM(pillPadding()),
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: currentBorderWidth,
      borderColor: currentBorderColor,
      zIndex: 1,
      boxSizing: "border-box",
      boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
      child: badgeTextEl,
    });
    applyPosition();

    // Subscribe to theme changes to keep the badge color in sync when no
    // explicit bgColor/color was provided by the caller. (Repaint with the
    // badge's own default plate, not the danger signal.)
    if (!callerPassedBgColor && !callerPassedColor && !unsubscribeTheme) {
      unsubscribeTheme = subscribeTheme(() => {
        if (!badgeElement) return;
        badgeElement.style.backgroundColor = colors.secondary;
        if (badgeTextEl) badgeTextEl.style.color = colors.onSecondary;
      });
    }
  };

  const validChild = child instanceof HTMLElement ? child : null;

  const buildStack = () => {
    buildPill();
    badgeStack = Stack({
      position: "relative",
      display: "inline-block",
      alignSelf: "flex-start",
      children: [validChild, badgeElement],
      ...rest,
    });
    badgeStack.onUnmount(() => {
      if (unsubscribeTheme) unsubscribeTheme();
    });
    return badgeStack;
  };

  // Paint the current value: text, visibility, and (when first shown while
  // mounted) the wrapper itself.
  const syncBadge = () => {
    if (validChild && shouldShow(currentValue)) {
      if (!badgeStack) buildStack();
      if (
        badgeStack &&
        !badgeStack.isConnected &&
        validChild.parentNode &&
        validChild.parentNode !== badgeStack
      ) {
        validChild.parentNode.replaceChild(badgeStack, validChild);
      }
      if (badgeTextEl) badgeTextEl.update({ text: String(displayFor(currentValue) ?? "") });
      if (badgeElement) badgeElement.style.display = "flex";
      return;
    }
    if (badgeElement) {
      if (badgeTextEl) badgeTextEl.update({ text: String(displayFor(currentValue) ?? "") });
      badgeElement.style.display = "none";
    }
  };

  const applyBadgeProps = (next) => {
    if (next.value !== undefined) currentValue = next.value;
    if (next.bgColor !== undefined) {
      currentBg = next.bgColor;
      if (badgeElement) badgeElement.style.backgroundColor = currentBg || currentColor || colors.danger;
    }
    if (next.color !== undefined) {
      currentColor = next.color;
      if (badgeTextEl) badgeTextEl.style.color = currentColor;
    }
    if (next.showLabel !== undefined) {
      currentShowLabel = next.showLabel !== false;
      if (badgeTextEl) {
        badgeTextEl.update({
          text: currentShowLabel ? String(displayFor(currentValue) ?? "") : "",
        });
      }
      if (badgeElement) {
        badgeElement.style.width = currentShowLabel ? "" : toREM(currentSize);
        badgeElement.style.padding = toREM(pillPadding());
      }
    }
    if (next.size !== undefined) {
      currentSize = next.size;
      if (badgeElement) {
        badgeElement.style.minWidth = toREM(currentSize);
        badgeElement.style.height = toREM(currentSize);
        badgeElement.style.borderRadius = toREM(currentSize);
        // The pill's side padding is part of its size: leaving the
        // construction padding behind clipped a grown "99+" at its border.
        badgeElement.style.padding = toREM(pillPadding());
        badgeElement.style.width = currentShowLabel ? "" : toREM(currentSize);
      }
      if (badgeTextEl) badgeTextEl.update({ size: currentSize * 0.55 });
    }
    if (next.position !== undefined || next.offset !== undefined) {
      if (next.position !== undefined) currentPosition = next.position;
      if (next.offset !== undefined) currentOffset = next.offset;
      applyPosition();
    }
    if (next.borderWidth !== undefined) {
      currentBorderWidth = next.borderWidth;
      if (badgeElement) badgeElement.style.borderWidth = toREM(currentBorderWidth);
    }
    if (next.borderColor !== undefined) {
      currentBorderColor = next.borderColor;
      if (badgeElement) badgeElement.style.borderColor = currentBorderColor;
    }
    if (next.max !== undefined) currentMax = next.max;
    if (next.showZero !== undefined) currentShowZero = Boolean(next.showZero);
    syncBadge();
  };
  const BADGE_PROP_KEYS = [
    "value", "bgColor", "color", "position", "size", "max", "offset",
    "showZero", "borderWidth", "borderColor", "showLabel",
  ];

  if (!validChild) {
    console.warn("Badge: child must be an HTMLElement");
    buildPill();
    // The stacked path releases the theme subscription on unmount; the
    // bare-pill path leaked it for the page's lifetime.
    badgeElement.onUnmount(() => {
      if (unsubscribeTheme) unsubscribeTheme();
    });
    composeUpdate(badgeElement, BADGE_PROP_KEYS, applyBadgeProps);
    badgeElement.updateValue = (newValue) => applyBadgeProps({ value: newValue });
    return badgeElement;
  }

  if (!shouldShow(currentValue)) {
    // Hidden at construction: return the child unwrapped (no DOM overhead),
    // but keep an owned update path so the badge can appear later instead of
    // being stuck hidden behind a junk attribute.
    composeUpdate(validChild, BADGE_PROP_KEYS, applyBadgeProps);
    validChild.updateValue = (newValue) => applyBadgeProps({ value: newValue });
    return validChild;
  }

  // Wrap the child and the badge in a Stack so the badge is positioned
  // relative to the child. The wrapper has to BE the child's box:
  // `display: inline-block` only shrinks to fit inside a block parent, and
  // the common parent here is a flex Column, whose default `align-items:
  // stretch` pulled the anchor to the full row width — so a badge on a 28px
  // icon landed 250px away from it, on the far edge of the card. `alignSelf`
  // is what resists that stretch.
  const stack = buildStack();
  composeUpdate(stack, BADGE_PROP_KEYS, applyBadgeProps);
  composeUpdate(validChild, BADGE_PROP_KEYS, applyBadgeProps);

  /**
   * Updates the displayed badge value without re-rendering the component.
   * Hides the badge automatically when the new value is zero (unless `showZero` is true).
   *
   * @param {number|string} newValue - The new badge value.
   */
  stack.updateValue = (newValue) => applyBadgeProps({ value: newValue });
  validChild.updateValue = (newValue) => applyBadgeProps({ value: newValue });

  return stack;
};

export default Badge;
