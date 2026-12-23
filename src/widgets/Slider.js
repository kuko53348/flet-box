/**
 * @file Slider.js
 * @description Range slider with drag/track input, custom `update` compositor and
 * idempotent `onUnmount` cleanup.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { injectKeyframes } from "../utils/styleInjector.js";
import { markMotionLoop } from "../animations/motion.js";

/**
 * Props owned by the Slider's closure state. Routed to the widget's `update`
 * and never to the factory's (see `composeUpdate`).
 */
import { toREM } from "../utils/units.js";
import { watchResize } from "../utils/resizeWatcher.js";
import { TAP_MINIMUM } from "../tools/index.js";

const SLIDER_PROP_KEYS = [
  "value", "min", "max", "step", "disabled",
  "width", "height", "thumbSize",
  "color", "trackColor", "thumbColor", "orientation", "inverted",
  "showValue", "valueLabel", "valuePrefix", "valueSuffix", "showMarks", "marks",
  "divisions", "secondaryTrackValue", "secondaryTrackColor", "interaction", "round",
  "striped", "animatedStripes", "stripeColor", "glow", "label",
  "onChanged", "onPress", "onChangeEnd",
  // `update({ value, silent: true })` moves the thumb without pretending the
  // reader touched it (a player painting its clock must not re-seek).
  "silent",
];

// The fill eases for a value that changes *by itself* — a key press, `setValue`,
// an `update({ value })`. During a gesture it is switched off (see `onStart`):
// an ease that restarts on every pointer move never catches up, so the bar spends
// the whole drag chasing the thumb instead of moving with it.
const FILL_EASE = "width 0.1s ease, height 0.1s ease";

/**
 * Builds the browser's own <input type="range"> with live value/min/max/step/disabled
 * and the two native callbacks. Slider's native mode sits on top of this.
 */
const createNativeRange = (props = {}) => {
  let {
    value = 0,
    min = 0,
    max = 100,
    step = 1,
    disabled = false,
    ref,
    ...rest
  } = props;

  const input = WidgetFactory({
    tag: "input",
    widgetName: "Slider",
    type: "range",
    min: String(min),
    max: String(max),
    step: String(step),
    value: String(value),
    disabled: Boolean(disabled),
    ...rest,
  });

  composeUpdate(
    input,
    ["value", "min", "max", "step", "disabled"],
    (next) => {
      if (next.value !== undefined) input.value = String(next.value ?? "");
      if (next.min !== undefined) input.setAttribute("min", String(next.min));
      if (next.max !== undefined) input.setAttribute("max", String(next.max));
      if (next.step !== undefined) input.setAttribute("step", String(next.step));
      if (next.disabled !== undefined) input.disabled = Boolean(next.disabled);
    },
  );

  if (typeof ref === "function") ref(input);
  return input;
};

/**
 * Renders the browser's own <input type="range"> through Slider's contract:
 * `onPress(number)` while it moves, `onChangeEnd(number)` when it commits.
 */
const nativeSlider = (props = {}) => {
  let { native: _native, onPress, onChanged, onChangeEnd, silent: _silent, ...rangeProps } = props;
  const input = createNativeRange(rangeProps);
  const numberOf = (event) => {
    const raw = event && event.target ? event.target.value : input.value;
    const number = Number(raw);
    return Number.isFinite(number) ? number : 0;
  };
  let pressHandler = typeof onPress === "function" ? onPress : (typeof onChanged === "function" ? onChanged : null);
  let endHandler = typeof onChangeEnd === "function" ? onChangeEnd : null;
  input.addEventListener("input", (event) => {
    if (pressHandler) pressHandler(numberOf(event));
  });
  input.addEventListener("change", (event) => {
    if (endHandler) endHandler(numberOf(event));
  });
  composeUpdate(input, ["onPress", "onChanged", "onChangeEnd", "native", "silent"], (next) => {
    if ("onPress" in next) pressHandler = typeof next.onPress === "function" ? next.onPress : pressHandler;
    if ("onChanged" in next) pressHandler = typeof next.onChanged === "function" ? next.onChanged : pressHandler;
    if ("onChangeEnd" in next) endHandler = typeof next.onChangeEnd === "function" ? next.onChangeEnd : endHandler;
  });
  input.getValue = () => Number(input.value);
  input.setValue = (value) => {
    input.value = String(value);
  };
  return input;
};

export const Slider = (props = {}) => {
  if (props.native) return nativeSlider(props);
  let {
    // Basic values
    value = 0,
    min = 0,
    max = 100,
    step = 1,
    divisions = 0,
    disabled = false,
    native: _native,
    // Appearance
    width = "100%",
    height = 4,
    thumbSize = 24,
    color = colors.primary,
    trackColor = colors.border,
    thumbColor = "#fff",
    orientation = "horizontal",
    inverted = false,
    // Gesture modes: what a press and a move on the rail are allowed to do.
    interaction = "tap-and-slide",
    // The buffered part of a media bar.
    secondaryTrackValue,
    secondaryTrackColor = colors.primaryBg,
    // Text and marks
    showValue = false,
    // An accessible name; a visual label is the field's own text, not a second
    // copy of the value.
    label,
    // The bubble and the readout show a whole number.
    round = false,
    valueLabel,
    valuePrefix = "",
    valueSuffix = "",
    showMarks = false,
    marks = [], // ← implemented
    // Visual effects
    // Off by default: diagonal stripes turn a value control into a progress bar
    // that is saying something, and a text-size slider is not saying anything.
    striped = false,
    animatedStripes = false,
    stripeColor = "rgba(255,255,255,0.25)",
    glow = false,
    // Events
    /** @deprecated Alias of `onPress`. */
    onChanged,
    onPress: onPressProp,
    onChangeEnd,
    // Rest
    ...rest
  } = props;

  // onPress is the canonical callback name; onChanged is kept as a deprecated alias
  let effectiveOnChange = onPressProp || onChanged;
  let changeEndHandler = onChangeEnd;

  // Internal state
  let currentValue = Math.min(Math.max(value, min), max);
  let currentMin = min;
  let currentMax = max;
  let currentStep = step;
  // Snap to that many equal parts, which is a step of (max - min) /
  // divisions. It wins over `step` while it is positive.
  let currentDivisions = Number(divisions) || 0;
  const applyDivisions = () => {
    if (currentDivisions > 0 && currentMax > currentMin) {
      currentStep = (currentMax - currentMin) / currentDivisions;
    }
  };
  applyDivisions();
  const INTERACTIONS = ["tap-and-slide", "tap-only", "slide-only", "slide-thumb"];
  let currentInteraction = INTERACTIONS.includes(interaction) ? interaction : "tap-and-slide";

  // Percentage (0..1) always in positive direction (not inverted)
  let rawPercent = (currentValue - currentMin) / (currentMax - currentMin);
  let displayPercent = inverted ? 1 - rawPercent : rawPercent;

  let isHorizontal = orientation === "horizontal";
  // `height` is the rail's thickness and `width` its length in both orientations:
  // a vertical slider is the same box turned 90°, so its vertical extent comes from
  // `width` (the root below) while the rail stays `height` thin. Reading the
  // thickness from `width` here painted a 160-unit rail 160 units *wide*.
  let trackLength = toREM(height);
  let thumbSizeNum = typeof thumbSize === "number" ? thumbSize : 24;

  // Positioning retries while the track still measures 0 (hidden parent, not laid
  // out yet). Both handles are tracked so unmounting can stop them: an untracked
  // recursive rAF outlived the widget and re-armed itself every frame, forever.
  let thumbRaf = 0;
  let initTimer = 0;
  let disposed = false;

  injectKeyframes(
    "slider-stripes",
    "0% { background-position: 0 0; } 100% { background-position: 20px 0; }",
  );
  injectKeyframes(
    "slider-glow",
    "0% { filter: brightness(1); } 50% { filter: brightness(1.2); box-shadow: 0 0 8px currentColor; } 100% { filter: brightness(1); }",
  );

  // Main container
  const container = WidgetFactory({
    tag: "div",
    widgetName: "Slider",
    // The root is the control: what a reader meets, what Tab stops on and what
    // answers the arrow keys. The thumb is the picture of the value, not a second
    // stop — and one element is where `updateUI` can keep `aria-valuenow` honest.
    role: "slider",
    tabIndex: disabled ? -1 : 0,
    "aria-valuemin": String(currentMin),
    "aria-valuemax": String(currentMax),
    "aria-valuenow": String(currentValue),
    "aria-orientation": isHorizontal ? "horizontal" : "vertical",
    "aria-disabled": String(Boolean(disabled)),
    ...(label ? { "aria-label": label } : {}),
    width: isHorizontal ? width : "auto",
    height: !isHorizontal ? width : "auto",
    opacity: disabled ? 0.5 : 1,
    ...rest,
  });

  /** The value as the readout shows it. */
  const shownValue = () => (round ? Math.round(currentValue) : currentValue);

  // ---------- Value display ----------
  let valueDisplay = null;
  if (showValue) {
    valueDisplay = WidgetFactory({
      tag: "div",
      textContent: `${valuePrefix}${shownValue()}${valueSuffix}`,
      fontSize: 14,
      color: colors.textSecondary,
      textAlign: "center",
      marginBottom: isHorizontal ? 4 : 0,
      marginRight: !isHorizontal ? 4 : 0,
    });
    container.appendChild(valueDisplay);
  }

  // ---------- Wrapper (ensures fixed height/width) ----------
  const wrapper = WidgetFactory({
    tag: "div",
    position: "relative",
    // From creation, not from onStart: the browser decides scroll-takeover
    // from the hit element's touch-action when the gesture begins, so the
    // drag-time assignment in onStart arrived too late — the first move
    // scrolled the page, the pointer was cancelled, and every later move
    // (and onChangeEnd) never fired. A seek bar owns its gestures.
    touchAction: "none",
    // Mark labels hang below the rail; reserve a line for them so they do
    // not paint over whatever follows the slider.
    marginBottom: isHorizontal && showMarks ? 18 : 0,
    ...(isHorizontal
      ? {
          width: "100%",
          height: trackLength,
          // The rail is 4 units of paint; the surface a thumb can grab is 40.
          minHeight: TAP_MINIMUM,
          display: "flex",
          alignItems: "center",
        }
      : {
          height: "100%", // for vertical, the wrapper takes the full height
          minWidth: TAP_MINIMUM,
          display: "flex",
          justifyContent: "center",
        }),
  });
  container.appendChild(wrapper);

  // ---------- Track (background) ----------
  const track = WidgetFactory({
    tag: "div",
    position: "relative",
    touchAction: "none",
    ...(isHorizontal
      ? {
          width: "100%",
          height: trackLength,
        }
      : {
          width: trackLength,
          height: "100%",
        }),
    backgroundColor: trackColor,
    borderRadius: trackLength,
    cursor: disabled ? "not-allowed" : "pointer",
  });
  track.setAttribute("data-fb-slider-track", "");
  wrapper.appendChild(track);

  // ---------- Fill (progress) ----------
  const fill = WidgetFactory({
    tag: "div",
    position: "absolute",
    // The fill is what a finger usually lands on; it needs the same
    // touch-action contract as track/thumb or the scroll takeover starts
    // from the hit element despite its none ancestors.
    touchAction: "none",
    backgroundColor: color,
    borderRadius: trackLength,
    transition: disabled ? "none" : FILL_EASE,
    ...(isHorizontal
      ? {
          width: `${displayPercent * 100}%`,
          height: "100%",
          left: 0,
          top: 0,
        }
      : {
          height: `${displayPercent * 100}%`,
          width: "100%",
          bottom: 0,
          left: 0,
        }),
  });

  if (striped) {
    fill.style.backgroundImage = `repeating-linear-gradient(45deg, ${stripeColor} 0px, ${stripeColor} 8px, transparent 8px, transparent 16px)`;
    fill.style.backgroundSize = "16px 16px";
    if (animatedStripes) {
      fill.style.animation = "slider-stripes 0.5s linear infinite";
      markMotionLoop(fill);
    }
  }
  if (glow) {
    fill.style.animation = "slider-glow 1.5s ease-in-out infinite";
    markMotionLoop(fill);
  }
  track.appendChild(fill);

  // The buffered part of a media bar. It is
  // after the fill in the DOM but under it, so existing code that reads the
  // fill as the track's first child keeps working.
  const secondaryFill = WidgetFactory({
    tag: "div",
    position: "absolute",
    backgroundColor: secondaryTrackColor,
    borderRadius: trackLength,
    pointerEvents: "none",
    zIndex: 0,
    transition: disabled ? "none" : FILL_EASE,
    ...(isHorizontal
      ? { height: "100%", left: 0, top: 0 }
      : { width: "100%", bottom: 0, left: 0 }),
  });
  secondaryFill.setAttribute("data-fb-slider-secondary", "");
  track.appendChild(secondaryFill);
  fill.style.zIndex = "1";

  /** Paints the buffered track at its share of the range (and hides it when unset). */
  const paintSecondaryTrack = () => {
    if (!secondaryFill) return;
    const hasSecondary = secondaryTrackValue !== undefined && secondaryTrackValue !== null;
    secondaryFill.style.display = hasSecondary ? "block" : "none";
    if (!hasSecondary) return;
    const span = currentMax - currentMin;
    const ratio = span ? (Number(secondaryTrackValue) - currentMin) / span : 0;
    const clamped = Math.min(Math.max(Number.isFinite(ratio) ? ratio : 0, 0), 1);
    const shown = inverted ? 1 - clamped : clamped;
    if (isHorizontal) secondaryFill.style.width = `${shown * 100}%`;
    else secondaryFill.style.height = `${shown * 100}%`;
  };
  paintSecondaryTrack();

  // ---------- Thumb (knob) ----------
  const thumb = WidgetFactory({
    tag: "div",
    position: "absolute",
    touchAction: "none",
    width: toREM(thumbSizeNum),
    height: toREM(thumbSizeNum),
    backgroundColor: thumbColor,
    borderRadius: "50%",
    boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
    cursor: disabled ? "not-allowed" : "grab",
    zIndex: 2,
    boxSizing: "border-box",
    pointerEvents: "auto",
    ...(isHorizontal
      ? {
          top: "50%",
          transform: "translateY(-50%)",
        }
      : {
          left: "50%",
          transform: "translateX(-50%)",
        }),
  });
  wrapper.appendChild(thumb);

  // ---------- Value bubble ----------
  // A pill over the thumb while the gesture lasts: `true` shows the live value,
  // a string shows itself. It is decoration for the eye; the slider's
  // aria-valuenow is the number a reader hears.
  let valueBubble = null;
  if (valueLabel !== undefined && valueLabel !== false && valueLabel !== null) {
    valueBubble = WidgetFactory({
      tag: "div",
      position: "absolute",
      display: "none",
      padding: "4px 8px",
      borderRadius: 8,
      backgroundColor: color,
      // The words on the brand fill follow the palette like every other label.
      color: colors.onPrimary,
      fontSize: 12,
      fontWeight: 600,
      whiteSpace: "nowrap",
      pointerEvents: "none",
      // A child of the thumb: it moves with it, so no position is copied
      // from one element to another on every frame.
      ...(isHorizontal
        ? { left: "50%", bottom: "100%", marginBottom: 4, transform: "translateX(-50%)" }
        : { top: "50%", right: "100%", marginRight: 4, transform: "translateY(-50%)" }),
    });
    valueBubble.setAttribute("data-fb-slider-bubble", "");
    thumb.appendChild(valueBubble);
  }

  // ---------- Marks ----------
  let marksContainer = null;
  if (showMarks) {
    marksContainer = WidgetFactory({
      tag: "div",
      position: "absolute",
      ...(isHorizontal
        ? {
            left: 0,
            right: 0,
            top: "50%",
            transform: "translateY(-50%)",
            height: "100%",
            pointerEvents: "none",
          }
        : {
            top: 0,
            bottom: 0,
            left: "50%",
            transform: "translateX(-50%)",
            width: "100%",
            pointerEvents: "none",
          }),
    });
    wrapper.appendChild(marksContainer);
    renderMarks();
  }

  // ---------- Helper functions ----------
  function renderMarks() {
    if (!marksContainer) return;
    // Clear previous marks
    while (marksContainer.firstChild)
      marksContainer.removeChild(marksContainer.firstChild);

    const markValues = marks.length ? marks : generateDefaultMarks();
    for (const mark of markValues) {
      const markValue = typeof mark === "number" ? mark : mark.value;
      if (markValue < currentMin || markValue > currentMax) continue;

      const percent = (markValue - currentMin) / (currentMax - currentMin);
      const posPercent = inverted ? 1 - percent : percent;

      let markElement = WidgetFactory({
        tag: "div",
        position: "absolute",
        ...(isHorizontal
          ? {
              left: `${posPercent * 100}%`,
              // transform: 'translateX(-50%)',
              top: "50%",
              transform: "translate(-50%, -50%)",
            }
          : {
              bottom: `${posPercent * 100}%`,
              transform: "translate(-50%, 50%)",
              left: "50%",
            }),
        width: mark.size || 4,
        height: mark.size || 4,
        backgroundColor: mark.color || colors.textSecondary,
        borderRadius: "50%",
        cursor: "pointer",
      });
      if (mark.label) {
        const label = WidgetFactory({
          tag: "span",
          textContent: mark.label,
          fontSize: "12px",
          color: colors.textSecondary,
          position: "absolute",
          ...(isHorizontal
            ? {
                top: "100%",
                left: "50%",
                transform: posPercent <= 0 ? "translateX(0)" : posPercent >= 1 ? "translateX(-100%)" : "translateX(-50%)",
                marginTop: "4px",
              }
            : {
                left: "100%",
                top: "50%",
                transform: posPercent <= 0 ? "translateY(-100%)" : posPercent >= 1 ? "translateY(0)" : "translateY(-50%)",
                marginLeft: "4px",
              }),
          whiteSpace: "nowrap",
        });
        markElement.appendChild(label);
      }
      marksContainer.appendChild(markElement);
    }
  }

  function generateDefaultMarks() {
    const stepMark = (currentMax - currentMin) / 4;
    // With `min === max` (or non-numeric bounds) stepMark is 0/NaN, so
    // `i += stepMark` never advances and the loop hangs the tab forever.
    if (!(stepMark > 0)) return [currentMin];
    const marksList = [];
    for (let i = currentMin; i <= currentMax + 0.1; i += stepMark) {
      marksList.push(Math.round(i));
    }
    return marksList;
  }

  // Update the position of the fill and thumb
  function updateUI() {
    rawPercent = (currentValue - currentMin) / (currentMax - currentMin);
    displayPercent = inverted ? 1 - rawPercent : rawPercent;

    // The number a reader hears is the one the thumb is drawn at, so both are
    // written from the same function: a state that only the drag path updates is a
    // state that goes stale the first time `setValue` or `update({ min })` runs.
    container.setAttribute("aria-valuenow", String(currentValue));
    container.setAttribute("aria-valuemin", String(currentMin));
    container.setAttribute("aria-valuemax", String(currentMax));

    if (isHorizontal) {
      fill.style.width = `${displayPercent * 100}%`;
    } else {
      fill.style.height = `${displayPercent * 100}%`;
    }
    paintSecondaryTrack();
    updateThumbPosition();
    if (valueDisplay) {
      valueDisplay.textContent = `${valuePrefix}${shownValue()}${valueSuffix}`;
    }
    if (valueBubble) {
      valueBubble.textContent =
        valueLabel === true ? `${valuePrefix}${shownValue()}${valueSuffix}` : String(valueLabel);
    }
    if (showMarks && marksContainer) {
      renderMarks();
    }
  }

  function updateThumbPosition() {
    if (disposed || !track || !thumb) return;
    const trackRect = track.getBoundingClientRect();
    if (trackRect.width === 0 && trackRect.height === 0) {
      // Not measurable yet: wait one frame for layout, keeping a single pending
      // frame instead of stacking one retry per caller.
      if (thumbRaf) cancelAnimationFrame(thumbRaf);
      thumbRaf = requestAnimationFrame(() => {
        thumbRaf = 0;
        updateThumbPosition();
      });
      return;
    }
    if (isHorizontal) {
      const left = displayPercent * trackRect.width;
      // The half-thumb comes from the rendered box, not from `thumbSize`: that
      // number is a framework unit and the handle is `rem`, so at a raised font
      // size the handle is wider than the arithmetic says and sits off-centre.
      thumb.style.left = `${Math.max(0, Math.min(left - thumb.offsetWidth / 2, Math.max(0, (wrapper.clientWidth || trackRect.width) - thumb.offsetWidth)))}px`;
      thumb.style.top = "50%";
      thumb.style.transform = "translateY(-50%)";
    } else {
      const bottom = displayPercent * trackRect.height;
      thumb.style.bottom = `${Math.max(0, Math.min(bottom - thumb.offsetHeight / 2, Math.max(0, (wrapper.clientHeight || trackRect.height) - thumb.offsetHeight)))}px`;
      thumb.style.left = "50%";
      thumb.style.transform = "translateX(-50%)";
    }
  }

  function calcValueFromEvent(clientX, clientY) {
    // During a drag the rect captured at gesture start wins: an app that
    // repaints (timeupdate emits, state writes) may replace this element
    // mid-drag, and a detached node's rect collapses to zeros mid-gesture.
    const rect = dragRect || track.getBoundingClientRect();
    // A zero rect (not laid out yet, or just detached) would divide by zero
    // and poison the value with NaN — the thumb then freezes and callers
    // paint "--:--" forever. Keep the current value instead.
    if (!rect.width || !rect.height) return currentValue;
    let percent;
    if (isHorizontal) {
      let x = clientX - rect.left;
      percent = Math.min(Math.max(x / rect.width, 0), 1);
    } else {
      let y = rect.bottom - clientY;
      percent = Math.min(Math.max(y / rect.height, 0), 1);
    }
    if (inverted) percent = 1 - percent;
    let raw = currentMin + percent * (currentMax - currentMin);
    // FIX [SLIDER-3]: snap relative to `min`, not to zero.
    // `Math.round(raw / step) * step` snapped to 0, step, 2*step, …
    // For min=1, step=2 that gave 2, 4, 6 instead of 1, 3, 5.
    let stepped = Math.round((raw - currentMin) / currentStep) * currentStep + currentMin;
    return Math.min(Math.max(stepped, currentMin), currentMax);
  }

  function setValue(newVal, triggerChange = true, triggerEnd = false) {
    // No disabled guard here: the gesture paths (drag, keys) check it
    // themselves, and a programmatic set on a disabled slider must still
    // land — `update({value})` already did, so the setter and the update
    // disagreed about the same write.
    let clamped = Math.min(Math.max(newVal, currentMin), currentMax);
    if (clamped === currentValue) return;
    currentValue = clamped;
    updateUI();
    if (triggerChange && effectiveOnChange) effectiveOnChange(currentValue);
    if (triggerEnd && onChangeEnd) changeEndHandler?. (currentValue);
  }

  // ---------- Drag events ----------
  let dragging = false;
  let currentPointerId = null;
  let hasMoved = false;
  let startValue = null;
  // Slide modes move from where the gesture started instead of jumping.
  let slideStart = null;
  // Track rect captured at dragstart (see calcValueFromEvent), and an
  // unmount cleanup deferred until the gesture ends: a repaint that
  // replaces this slider mid-drag must not kill the drag before
  // onChangeEnd fires, or the seek the user just made is silently lost.
  let dragRect = null;
  let pendingCleanup = false;

  const onMove = (e) => {
    if (!dragging) return;
    if (valueBubble) valueBubble.style.display = "block";
    e.preventDefault();
    let clientX, clientY;
    if (e.clientX !== undefined) {
      clientX = e.clientX;
      clientY = e.clientY;
    } else if (e.touches && e.touches[0]) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else return;
    // tap-only commits the press and ignores the travel.
    if (currentInteraction === "tap-only") return;
    if (slideStart) {
      const span = currentMax - currentMin;
      const delta = slideStart.size
        ? ((isHorizontal ? clientX : clientY) - slideStart.coord) / slideStart.size
        : 0;
      setValue(
        Math.min(Math.max(slideStart.value + delta * span, currentMin), currentMax),
        true,
        false,
      );
      hasMoved = true;
      return;
    }
    const newValue = calcValueFromEvent(clientX, clientY);
    setValue(newValue, true, false);
    hasMoved = true;
  };

  const onEnd = () => {
    if (!dragging) return;
    dragging = false;
    if (valueBubble) valueBubble.style.display = "none";
    if (currentPointerId !== null) {
      // Best-effort: releasing a capture that was never taken (synthetic
      // pointer, or the browser already dropped it) throws NotFoundError
      // and must not break the end of the drag.
      try { thumb.releasePointerCapture(currentPointerId); } catch (e) {}
      currentPointerId = null;
    }
    // A plain tap on the rail changes the value without moving: that press
    // is a seek too, so the end-of-gesture commit fires for it as well.
    // (Gating only on hasMoved left tap-seeks uncommitted and callers that
    // track a drag position in onChanged stuck on the tap point forever,
    // with their time label frozen while the audio played on.)
    if ((hasMoved || currentValue !== startValue) && onChangeEnd) changeEndHandler?. (currentValue);
    hasMoved = false;
    startValue = null;
    slideStart = null;
    document.removeEventListener("mousemove", onMove);
    document.removeEventListener("mouseup", onEnd);
    document.removeEventListener("touchmove", onMove);
    document.removeEventListener("touchend", onEnd);
    document.removeEventListener("touchcancel", onEnd);
    document.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerup", onEnd);
    document.removeEventListener("pointercancel", onPointerCancel);
    thumb.style.cursor = "grab";
    fill.style.transition = disabled ? "none" : FILL_EASE;
    if (wrapper.style) wrapper.style.touchAction = "";
    dragRect = null;
    if (pendingCleanup) {
      pendingCleanup = false;
      destroySlider();
    }
  };

  // A cancelled touch pointer (scroll takeover mid-gesture) must not kill
  // the drag: touchmove keeps flowing after pointercancel, and the matching
  // touchend still ends the gesture through onEnd. Mouse/pen cancels have
  // no second stream, so they end the drag as before.
  const onPointerCancel = (e) => {
    if (e.pointerType === "touch") return;
    onEnd();
  };

  const onStart = (e) => {
    if (disabled || dragging) return;
    // Only the thumb may start a slide-thumb gesture.
    if (currentInteraction === "slide-thumb" && e.currentTarget !== thumb) return;
    e.preventDefault();
    dragging = true;
    hasMoved = false;
    dragRect = track.getBoundingClientRect();
    if (valueBubble) valueBubble.style.display = "block";
    // Before the first value write: with the ease still on, the jump to the press
    // point animates and every later move restarts that animation.
    fill.style.transition = "none";
    thumb.style.cursor = "grabbing";
    if (e.pointerId !== undefined) {
      currentPointerId = e.pointerId;
      // Best-effort for the same reason as the release above: no active
      // pointer (synthetic dispatch) must not abort the drag start.
      try { thumb.setPointerCapture(currentPointerId); } catch (e) {}
    }
    if (wrapper.style) wrapper.style.touchAction = "none";

    let clientX, clientY;
    if (e.clientX !== undefined) {
      clientX = e.clientX;
      clientY = e.clientY;
    } else if (e.touches && e.touches[0]) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else return;

    startValue = currentValue;
    if (currentInteraction === "slide-only" || currentInteraction === "slide-thumb") {
      slideStart = {
        value: currentValue,
        coord: isHorizontal ? clientX : clientY,
        size: isHorizontal ? dragRect.width : dragRect.height,
      };
    } else {
      const newValue = calcValueFromEvent(clientX, clientY);
      setValue(newValue, true, false);
    }

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onEnd);
    document.addEventListener("touchmove", onMove);
    document.addEventListener("touchend", onEnd);
    document.addEventListener("touchcancel", onEnd);
    // Pointer events are the reliable family during a touch drag: modern
    // WebViews deliver pointermove while suppressing the compatibility
    // touch/mouse streams entirely, so a drag that only listened to those
    // froze after the starting tap (measured: 8 moves seen as pointermove,
    // zero as touchmove). Both families stay wired; setValue's equality
    // guard makes a duplicate delivery a no-op.
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onEnd);
    document.addEventListener("pointercancel", onPointerCancel);
  };

  track.addEventListener("mousedown", onStart);
  track.addEventListener("touchstart", onStart);
  track.addEventListener("pointerdown", onStart);
  thumb.addEventListener("mousedown", onStart);
  thumb.addEventListener("touchstart", onStart);
  thumb.addEventListener("pointerdown", onStart);

  // ---------- Keyboard ----------
  // `role="slider"` is a promise of arrow keys: a handle you can drag but not nudge
  // is announced to a keyboard user as something they cannot move. One step for an
  // arrow, a coarse one for Page keys, the ends for Home and End — the same set a
  // native range input answers.
  // Snapped to the step grid: a raw tenth (10 on a step-3 slider) landed
  // the value off-grid, and every arrow key after it stayed off-grid too.
  const bigStep = () => {
    const tenth = (currentMax - currentMin) / 10;
    if (!(currentStep > 0)) return Math.max(0, tenth);
    return Math.max(currentStep, Math.round(tenth / currentStep) * currentStep);
  };

  const onKeyDown = (e) => {
    if (disabled) return;
    let next = null;
    switch (e.key) {
      case "ArrowRight":
      case "ArrowUp":
        next = currentValue + currentStep;
        break;
      case "ArrowLeft":
      case "ArrowDown":
        next = currentValue - currentStep;
        break;
      case "PageUp":
        next = currentValue + bigStep();
        break;
      case "PageDown":
        next = currentValue - bigStep();
        break;
      case "Home":
        next = currentMin;
        break;
      case "End":
        next = currentMax;
        break;
      default:
        return;
    }
    // Without this, the arrows on a vertical slider scroll the page instead of
    // moving the value.
    e.preventDefault();
    // `triggerEnd` — the same sentence a released drag says, so an app that
    // commits on `onChangeEnd` commits on a key too.
    setValue(next, true, true);
  };
  container.addEventListener("keydown", onKeyDown);

  // ---------- ResizeObserver to reposition thumb ----------
  // Unwatch of the shared ResizeObserver.
  let stopWatchingResize = null;
  if (typeof ResizeObserver !== "undefined") {
    stopWatchingResize = watchResize(track, () => {
      updateThumbPosition();
    });
  } else {
    window.addEventListener("resize", updateThumbPosition);
  }

  // ---------- Public API and reactivity ----------
  const update = (newProps) => {
    let needsUpdate = false;
    const previousValue = currentValue;
    if (newProps.min !== undefined && newProps.min !== currentMin) {
      currentMin = newProps.min;
      needsUpdate = true;
    }
    if (newProps.max !== undefined && newProps.max !== currentMax) {
      currentMax = newProps.max;
      needsUpdate = true;
    }
    if (newProps.step !== undefined && newProps.step !== currentStep) {
      currentStep = newProps.step;
      needsUpdate = true;
    }
    if (newProps.divisions !== undefined) {
      currentDivisions = Number(newProps.divisions) || 0;
      needsUpdate = true;
    }
    if (newProps.min !== undefined || newProps.max !== undefined || newProps.divisions !== undefined) {
      applyDivisions();
    }
    // Every other owned key repaints too: they were stripped by composeUpdate
    // and then ignored, so update({disabled:true}) left the slider draggable.
    const assign = (key, apply) => {
      if (newProps[key] !== undefined) {
        apply(newProps[key]);
        needsUpdate = true;
      }
    };
    assign("disabled", (v) => {
      disabled = Boolean(v);
      container.tabIndex = disabled ? -1 : 0;
      container.setAttribute("aria-disabled", String(disabled));
      container.style.opacity = disabled ? "0.5" : "1";
      track.style.cursor = disabled ? "not-allowed" : "pointer";
      thumb.style.cursor = disabled ? "not-allowed" : "grab";
      if (disabled && dragging) onEnd();
    });
    assign("width", (v) => { width = v; container.style.width = typeof v === "number" ? toREM(v) : v; });
    assign("height", (v) => { height = v; });
    assign("thumbSize", (v) => {
      thumbSize = v;
      thumbSizeNum = typeof v === "number" ? v : 24;
      thumb.style.width = toREM(thumbSizeNum);
      thumb.style.height = toREM(thumbSizeNum);
    });
    assign("color", (v) => { color = v; fill.style.backgroundColor = v; });
    assign("trackColor", (v) => { trackColor = v; track.style.backgroundColor = v; });
    assign("thumbColor", (v) => { thumbColor = v; thumb.style.backgroundColor = v; });
    assign("orientation", (v) => { orientation = v; });
    assign("inverted", (v) => { inverted = v; });
    assign("round", (v) => { round = v; });
    assign("interaction", (v) => {
      currentInteraction = INTERACTIONS.includes(v) ? v : "tap-and-slide";
    });
    assign("secondaryTrackValue", (v) => { secondaryTrackValue = v; });
    assign("secondaryTrackColor", (v) => {
      secondaryTrackColor = v;
      if (secondaryFill) secondaryFill.style.backgroundColor = v;
    });
    assign("showValue", (v) => { showValue = v; });
    assign("valueLabel", (v) => {
      valueLabel = v;
      if (valueBubble) {
        valueBubble.textContent =
          valueLabel === true ? String(valuePrefix) + currentValue + valueSuffix : String(valueLabel);
      }
    });
    assign("valuePrefix", (v) => { valuePrefix = v; });
    assign("valueSuffix", (v) => { valueSuffix = v; });
    assign("showMarks", (v) => { showMarks = v; });
    assign("marks", (v) => { marks = v; });
    assign("striped", (v) => {
      striped = v;
      if (striped) {
        fill.style.backgroundImage = `repeating-linear-gradient(45deg, ${stripeColor} 0px, ${stripeColor} 8px, transparent 8px, transparent 16px)`;
        fill.style.backgroundSize = "16px 16px";
        if (animatedStripes) { fill.style.animation = "slider-stripes 0.5s linear infinite"; markMotionLoop(fill); }
      } else {
        fill.style.backgroundImage = "";
        fill.style.backgroundSize = "";
        if (!glow) fill.style.animation = "";
      }
    });
    assign("animatedStripes", (v) => {
      animatedStripes = v;
      if (striped && animatedStripes) { fill.style.animation = "slider-stripes 0.5s linear infinite"; markMotionLoop(fill); }
      else if (!glow) fill.style.animation = "";
    });
    assign("stripeColor", (v) => {
      stripeColor = v;
      if (striped) fill.style.backgroundImage = `repeating-linear-gradient(45deg, ${stripeColor} 0px, ${stripeColor} 8px, transparent 8px, transparent 16px)`;
    });
    assign("glow", (v) => {
      glow = v;
      if (glow) { fill.style.animation = "slider-glow 1.5s ease-in-out infinite"; markMotionLoop(fill); }
      else if (!(striped && animatedStripes)) fill.style.animation = "";
    });
    assign("label", (v) => {
      label = v;
      if (v) container.setAttribute("aria-label", v);
      else container.removeAttribute("aria-label");
    });
    if (newProps.onPress !== undefined || newProps.onChanged !== undefined) {
      effectiveOnChange = newProps.onPress ?? newProps.onChanged;
    }
    if (newProps.onChangeEnd !== undefined) changeEndHandler = newProps.onChangeEnd;

    if (newProps.value !== undefined) {
      const clamped = Math.min(Math.max(newProps.value, currentMin), currentMax);
      if (clamped !== currentValue) {
        currentValue = clamped;
        needsUpdate = true;
      }
    } else {
      // A range change can strand the value outside it: re-clamp silently.
      currentValue = Math.min(Math.max(currentValue, currentMin), currentMax);
    }
    if (needsUpdate) updateUI();
    // Only a value the caller actually set echoes back — a min/max/step patch
    // repaints at the same value and must not fire onChange with it. `silent`
    // is the same distinction for a programmatic paint: the value moved, the
    // reader did not.
    if (
      newProps.value !== undefined &&
      newProps.silent !== true &&
      currentValue !== previousValue &&
      effectiveOnChange
    ) {
      effectiveOnChange(currentValue);
    }
  };

  Object.defineProperty(container, "value", {
    get: () => currentValue,
    set: (v) => setValue(v, true, false),
  });
  Object.defineProperty(container, "min", {
    get: () => currentMin,
    set: (v) => update({ min: v }),
  });
  Object.defineProperty(container, "max", {
    get: () => currentMax,
    set: (v) => update({ max: v }),
  });
  Object.defineProperty(container, "step", {
    get: () => currentStep,
    set: (v) => update({ step: v }),
  });

  container.setValue = (v) => setValue(v, true, false);
  container.getValue = () => currentValue;
  composeUpdate(container, SLIDER_PROP_KEYS, update);

  // ---------- Cleanup ----------
  const destroySlider = () => {
    disposed = true;
    if (thumbRaf) cancelAnimationFrame(thumbRaf);
    if (initTimer) clearTimeout(initTimer);
    if (resizeObserver) {
      stopWatchingResize();
    } else {
      window.removeEventListener("resize", updateThumbPosition);
    }
    track.removeEventListener("mousedown", onStart);
    track.removeEventListener("touchstart", onStart);
    track.removeEventListener("pointerdown", onStart);
    thumb.removeEventListener("mousedown", onStart);
    thumb.removeEventListener("touchstart", onStart);
    thumb.removeEventListener("pointerdown", onStart);
    container.removeEventListener("keydown", onKeyDown);
    document.removeEventListener("mousemove", onMove);
    document.removeEventListener("mouseup", onEnd);
    document.removeEventListener("touchmove", onMove);
    document.removeEventListener("touchend", onEnd);
    document.removeEventListener("touchcancel", onEnd);
    document.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerup", onEnd);
    document.removeEventListener("pointercancel", onPointerCancel);
  };
  // Unmounting mid-drag (the app repainted this slider out of the tree)
  // must not cancel the gesture: defer the teardown until onEnd has
  // delivered onChangeEnd, then destroy.
  const cleanup = () => {
    if (dragging) {
      pendingCleanup = true;
      return;
    }
    destroySlider();
  };
  container.onUnmount(cleanup);

  // Initialize position
  initTimer = setTimeout(() => {
    initTimer = 0;
    updateThumbPosition();
  }, 0);
  return container;
};

export default Slider;
