/**
 * @file Rating.js
 * @description Star rating supporting mouse, touch and swipe interactions.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Row } from "./Row.js";
import { Text } from "./Text.js";
import { Icon } from "./Icon.js";
import { colors, subscribeTheme } from "../utils/themes.js";
import { TAP_MINIMUM } from "../tools/index.js";
import { toREM } from "../utils/units.js";
import { composeUpdate } from "../utils/composeUpdate.js";

export const Rating = (props = {}) => {
  let {
    value = 0,
    max = 5,
    onChange,
    onPress,
    readOnly = false,
    disabled = false,
    size = 20,
    activeColor: propActiveColor,
    inactiveColor: propInactiveColor,
    iconActive = "star",
    iconInactive = "star_border",
    iconHalf = "star_half",
    gap = 4,
    allowHalf = false,
    showValue = false,
    valueColor = colors.textSecondary,
    valueSize,
    ...rest
  } = props;

  let changeHandler = onChange;
  let pressHandler = onPress;
  let isDisabled = Boolean(disabled);
  /** readOnly shows a score; disabled is a control that refuses. Neither reacts. */
  const inert = () => readOnly || isDisabled;

  // Colors from theme
  //
  // Both inks are the readable end of their own hue, for the same reason Radio's
  // off-ring is: `colors.border` measured 1.27:1 on a white card and 1.19:1 on a
  // dark one, so the empty stars were not a dim state but an absent one, and
  // `colors.warning` (#F59E0B) measured 2.15:1 on white, which made a 4-out-of-5
  // score harder to see than the label next to it. `gray500` is the neutral
  // control outline (4.83:1 light, 3.67:1 dark) and `warningStrong` is the amber
  // the palette already declares for words (5.02:1 light, 12.29:1 dark).
  let activeColor =
    propActiveColor !== undefined ? propActiveColor : colors.warningStrong;
  let inactiveColor =
    propInactiveColor !== undefined ? propInactiveColor : colors.gray500;
  let currentValue = Math.min(Math.max(value, 0), max);

  let starIcons = []; // stores the SPAN elements of each star
  let starWrappers = []; // stores the wrappers (for events)
  let valueTextRef = null;
  let unsubscribeTheme = null;
  let touchActive = false; // to avoid conflicts with mouse

  /** The score as one sentence, which is what the group is named by. */
  const groupLabel = () => `${currentValue} out of ${max}`;

  // Update all stars according to currentValue
  const updateStars = () => {
    for (let i = 0; i < max; i++) {
      const starNumber = i + 1;
      const span = starIcons[i];
      if (!span) continue;

      let iconName = iconInactive;
      let color = inactiveColor;

      // A score like 4.4 must still show a half star. Matching `starNumber - 0.5
      // === currentValue` only covered exact halves, so every fractional score
      // fell through and the last star stayed empty.
      const whole = Math.floor(currentValue);
      const fraction = currentValue - whole;
      if (starNumber <= whole) {
        iconName = iconActive;
        color = activeColor;
      } else if (allowHalf && starNumber === whole + 1) {
        if (fraction >= 0.75) {
          iconName = iconActive;
          color = activeColor;
        } else if (fraction >= 0.25) {
          iconName = iconHalf;
          color = activeColor;
        }
      }

      span.textContent = iconName;
      span.style.color = color;
    }
    if (valueTextRef && showValue) {
      valueTextRef.update({ text: currentValue.toFixed(1) });
    }

    // The announced state and the roving stop follow the drawn stars, so a score
    // set from the keyboard, from a pointer or by `rating.value = 3` is heard the
    // same way.
    if (!inert()) {
      const selected = Math.round(currentValue);
      for (let i = 0; i < max; i++) {
        const wrapper = starWrappers[i];
        if (!wrapper) continue;
        wrapper.setAttribute("aria-checked", String(selected === i + 1));
        wrapper.tabIndex = tabIndexFor(i);
      }
    } else {
      for (const wrapper of starWrappers) wrapper.tabIndex = -1;
    }
    if (starsContainer) starsContainer.setAttribute("aria-label", groupLabel());
  };

  // Change the actual value (persistent). A programmatic set (update({value})
  // or the value setter) repaints even on a read-only rating — that is how a
  // display rating gets its score changed — but never fires the callback.
  const setValue = (newValue, opts = {}) => {
    if (readOnly && !opts.force) return;
    let clamped = Math.min(Math.max(newValue, 0), max);
    if (clamped === currentValue) return;
    currentValue = clamped;
    updateStars();
    if (readOnly) return;
    const cb = changeHandler || pressHandler;
    if (cb) cb(currentValue);
  };

  // Temporary preview (hover or touchmove). Paints with the same fraction
  // rules as updateStars, so hovering the left half of a star previews a
  // half instead of rounding up to the whole star.
  let lastPreviewValue = null;
  const previewValue = (starIndex, fraction = 1) => {
    const preview = starIndex + fraction;
    lastPreviewValue = preview;
    const whole = Math.floor(preview);
    const frac = preview - whole;
    for (let i = 0; i < max; i++) {
      const span = starIcons[i];
      if (!span) continue;
      const starNumber = i + 1;
      let iconName = iconInactive;
      let color = inactiveColor;
      if (starNumber <= whole) {
        iconName = iconActive;
        color = activeColor;
      } else if (allowHalf && starNumber === whole + 1) {
        if (frac >= 0.75) {
          iconName = iconActive;
          color = activeColor;
        } else if (frac >= 0.25) {
          iconName = iconHalf;
          color = activeColor;
        }
      }
      span.textContent = iconName;
      span.style.color = color;
    }
  };

  const previewFractionFor = (wrapper, clientX) => {
    if (!allowHalf || clientX === undefined) return 1;
    const rect = wrapper.getBoundingClientRect();
    return rect.width > 0 && clientX - rect.left < rect.width / 2 ? 0.5 : 1;
  };

  // Restore the display according to the actual value
  const restoreFromPreview = () => {
    lastPreviewValue = null;
    updateStars();
  };

  // ========== STAR CREATION ==========
  /**
   * The star a keyboard stop sits on: the one carrying the score, or the first
   * when nothing is chosen yet. A group where every star is a stop makes Tab
   * walk five times through one control.
   */
  const tabIndexFor = (i) =>
    inert()
      ? -1
      : i === (currentValue > 0 ? Math.min(Math.round(currentValue), max) - 1 : 0)
        ? 0
        : -1;

  /**
   * Pick star `i + 1`. With `allowHalf`, pressing the star that is already the
   * whole score turns it into the half between it and the last one.
   */
  const pickStar = (i) => {
    if (inert()) return;
    let newValue = i + 1;
    if (allowHalf && currentValue === newValue) newValue -= 0.5;
    setValue(newValue);
  };

  /** Move the keyboard and the score to star `index`. */
  const focusStar = (index) => {
    if (inert()) return;
    const clamped = Math.min(Math.max(index, 0), max - 1);
    starWrappers[clamped]?.focus();
    setValue(clamped + 1);
  };

  const buildStars = () => {
    starIcons = [];
    starWrappers = [];
    for (let i = 0; i < max; i++) {
      const icon = Icon({
        name: iconInactive,
        size: size,
        color: inactiveColor,
      });
      const wrapper = WidgetFactory({
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: inert() ? "default" : "pointer",
        transition: "transform 0.1s ease",
        child: icon,
        // A star is picked with a thumb, so the cell — not the glyph — is the
        // target: 20 units of star inside a 40-unit box. A read-only rating shows a
        // score instead of a control, so it keeps its compact 4-unit gutter.
        ...(inert()
          ? { padding: 4 }
          : { minWidth: TAP_MINIMUM, minHeight: TAP_MINIMUM }),
        // A score shown as filled stars is the only place that state lives: the
        // glyph is decorative and the number is not rendered when `showValue` is
        // off. Each star is one choice of a group, which is what `radio` means.
        ...(readOnly
          ? {}
          : {
              role: "radio",
              "aria-label": `Star ${i + 1} of ${max}`,
              "aria-checked": "false",
              tabIndex: tabIndexFor(i),
              // The press is a prop, so the engine turns Enter and Space into this
              // click instead of leaving a star only a finger can light up. The
              // gesture stays the widget's own `scale(1.15)` above: the engine's
              // press scale would overwrite it on the same frame.
              disableTransform: true,
              onclick: () => pickStar(i),
              onKeyDown: (e) => {
                switch (e.key) {
                  case "ArrowRight":
                  case "ArrowDown":
                    e.preventDefault();
                    focusStar(i + 1);
                    break;
                  case "ArrowLeft":
                  case "ArrowUp":
                    e.preventDefault();
                    focusStar(i - 1);
                    break;
                  case "Home":
                    e.preventDefault();
                    focusStar(0);
                    break;
                  case "End":
                    e.preventDefault();
                    focusStar(max - 1);
                    break;
                }
              },
            }),
      });

      starIcons.push(icon);
      starWrappers.push(wrapper);

      if (!inert()) {
        // ----- MOUSE EVENTS -----
        wrapper.addEventListener("mouseenter", (e) => {
          if (touchActive) return; // avoid conflict with touch
          wrapper.style.transform = "scale(1.15)";
          previewValue(i, previewFractionFor(wrapper, e.clientX));
        });
        wrapper.addEventListener("mouseleave", () => {
          if (touchActive) return;
          wrapper.style.transform = "scale(1)";
          restoreFromPreview();
        });
        // The click itself is the `onclick` prop above — that is what lets the
        // engine reach this star without a pointer, and a listener here would run
        // the same pick twice.
        // ----- TOUCH EVENTS -----
        wrapper.addEventListener("touchstart", (e) => {
          e.preventDefault();
          touchActive = true;
          wrapper.style.transform = "scale(1.15)";
          previewValue(i, previewFractionFor(wrapper, e.touches?.[0]?.clientX));
        });
        wrapper.addEventListener("touchmove", (e) => {
          e.preventDefault();
          const touch = e.touches[0];
          const elemUnderTouch = document.elementFromPoint(
            touch.clientX,
            touch.clientY,
          );
          let targetIndex = -1;
          for (let idx = 0; idx < starWrappers.length; idx++) {
            if (starWrappers[idx].contains(elemUnderTouch)) {
              targetIndex = idx;
              break;
            }
          }
          if (targetIndex !== -1) {
            previewValue(targetIndex, previewFractionFor(starWrappers[targetIndex], touch.clientX));
          } else if (targetIndex === -1) {
            restoreFromPreview();
          }
        });
        wrapper.addEventListener("touchend", (e) => {
          e.preventDefault();
          wrapper.style.transform = "scale(1)";
          // Commit exactly what the preview showed (half star included)
          // instead of re-deriving a whole star from the painted glyphs.
          if (lastPreviewValue !== null) {
            const committed = lastPreviewValue;
            lastPreviewValue = null;
            setValue(committed);
          } else {
            restoreFromPreview();
          }
          touchActive = false;
        });
        wrapper.addEventListener("touchcancel", () => {
          wrapper.style.transform = "scale(1)";
          restoreFromPreview();
          touchActive = false;
        });
      }
    }
  };
  buildStars();


  // Stars container
  const starsContainer = Row({
    alignItems: "center",
    gap: gap,
    flexWrap: "wrap",
    children: starWrappers,
    // One control, not five stops: the group is what a reader lands on and the
    // score is what they hear there. A read-only rating has no choice to make,
    // so it is a picture of a number rather than a group of radios.
    role: readOnly ? "img" : "radiogroup",
    "aria-label": groupLabel(),
    "aria-disabled": isDisabled ? "true" : undefined,
    opacity: isDisabled ? 0.5 : 1,
  });

  // Ensure initial state
  updateStars();

  // Final construction
  const children = [starsContainer];
  if (showValue) {
    const valueText = Text({
      text: currentValue.toFixed(1),
      size: valueSize || size * 0.7,
      color: valueColor,
      weight: "bold",
      minWidth: "40px",
      textAlign: "center",
    });
    valueTextRef = valueText;
    children.push(valueText);
  }

  const ratingContainer = WidgetFactory({
    widgetName: "Rating",
    display: "inline-flex",
    alignItems: "center",
    gap: gap * 2,
    children: children,
    ...rest,
  });

  // Dynamic theme
  if (propActiveColor === undefined || propInactiveColor === undefined) {
    unsubscribeTheme = subscribeTheme(() => {
      if (propActiveColor === undefined) activeColor = colors.warningStrong;
      if (propInactiveColor === undefined) inactiveColor = colors.gray500;
      updateStars();
    });
  }

  ratingContainer.onUnmount(() => {
    if (unsubscribeTheme) unsubscribeTheme();
  });

  ratingContainer.setValue = setValue;
  ratingContainer.getValue = () => currentValue;
  ratingContainer.updateStars = updateStars;

  // FIX [RATING-1]: expose `update({value})` via composeUpdate so the checker's
  // no-update-overwrite rule is satisfied and `rating.update({value: 3})` works.
  // The rest of the widget's own state (max, readOnly, callbacks, glyphs) is
  // owned here too: update({max}) used to set a junk attribute and keep the
  // old five stars, and a replaced onChange never fired.
  const RATING_PROP_KEYS = [
    "value", "max", "readOnly", "disabled", "size", "activeColor", "inactiveColor",
    "iconActive", "iconInactive", "iconHalf", "allowHalf", "showValue",
    "valueColor", "valueSize", "onChange", "onPress",
  ];
  const ratingUpdate = (next) => {
    if (next.onChange !== undefined) changeHandler = next.onChange;
    if (next.onPress !== undefined) pressHandler = next.onPress;
    let restar = false;
    if (next.max !== undefined) {
      max = Math.max(1, Math.floor(Number(next.max)) || 1);
      currentValue = Math.min(currentValue, max);
      restar = true;
    }
    if (next.readOnly !== undefined) {
      readOnly = Boolean(next.readOnly);
      restar = true;
    }
    if (next.disabled !== undefined) {
      isDisabled = Boolean(next.disabled);
      starsContainer.setAttribute("aria-disabled", String(isDisabled));
      starsContainer.style.opacity = isDisabled ? "0.5" : "1";
      restar = true;
    }
    if (next.size !== undefined) size = next.size;
    if (next.activeColor !== undefined) activeColor = next.activeColor;
    if (next.inactiveColor !== undefined) inactiveColor = next.inactiveColor;
    if (next.iconActive !== undefined) iconActive = next.iconActive;
    if (next.iconInactive !== undefined) iconInactive = next.iconInactive;
    if (next.iconHalf !== undefined) iconHalf = next.iconHalf;
    if (next.allowHalf !== undefined) allowHalf = Boolean(next.allowHalf);
    if (next.valueColor !== undefined) valueColor = next.valueColor;
    if (next.valueSize !== undefined) valueSize = next.valueSize;
    if (restar) {
      buildStars();
      starsContainer.replaceChildren(...starWrappers);
      starsContainer.setAttribute("role", readOnly ? "img" : "radiogroup");
    }
    if (next.showValue !== undefined) {
      showValue = Boolean(next.showValue);
      if (showValue && !valueTextRef) {
        valueTextRef = Text({
          text: currentValue.toFixed(1),
          size: valueSize || size * 0.7,
          color: valueColor,
          weight: "bold",
          minWidth: "40px",
          textAlign: "center",
        });
        ratingContainer.appendChild(valueTextRef);
      } else if (!showValue && valueTextRef) {
        valueTextRef.remove();
        valueTextRef = null;
      }
    }
    if (valueTextRef) {
      valueTextRef.update({ color: valueColor, size: valueSize || size * 0.7 });
    }
    if (next.size !== undefined) {
      for (const span of starIcons) span.style.fontSize = toREM(size);
    }
    updateStars();
    if (next.value !== undefined) setValue(next.value, { force: true });
  };
  composeUpdate(ratingContainer, RATING_PROP_KEYS, ratingUpdate);

  Object.defineProperty(ratingContainer, "value", {
    get: () => currentValue,
    set: (newValue) => setValue(newValue, { force: true }),
    enumerable: true,
  });

  return ratingContainer;
};

export default Rating;
