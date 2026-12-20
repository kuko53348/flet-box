// core/effects.js

/**
 * The tags HTML already makes reachable: they are on the Tab path, they answer to
 * Enter or Space, and a screen reader already knows what they are. Nothing here
 * has to be done for them, and nothing here may be done *to* them — a native
 * `<button>` given `role="button"` and a second key handler fires its action
 * twice.
 *
 * @type {Set<string>}
 */
const NATIVELY_REACHABLE = new Set([
  "A",
  "BUTTON",
  "INPUT",
  "SELECT",
  "TEXTAREA",
]);

/**
 * Makes an element that only answers to a mouse answer to a keyboard too.
 *
 * `onPress` is routed to `click`, and a `click` on a `div` is not something a
 * keyboard can produce: the widget was invisible to Tab, had no name for an
 * assistive technology, and did nothing on Enter. This is the whole of the
 * contract the framework owes — the same three things HTML would have given the
 * widget for free had it been built from a `button`.
 *
 * Everything is conditional on the app not having said so already: an explicit
 * `role` or `tabIndex` is a decision, and `-1` ("keep this off the Tab path") is
 * a decision the engine must not overwrite.
 *
 * @param {HTMLElement} widget - The pressable element.
 * @param {Array<{event: string, handler: Function}>} listeners - The effect
 *   listener list, so the key handler is released by the next update like every
 *   other effect here.
 * @returns {void}
 */
const makeKeyboardPressable = (widget, listeners) => {
  if (NATIVELY_REACHABLE.has(widget.tagName)) return;
  if (widget.disabled === true || widget.getAttribute("aria-disabled") === "true") {
    return;
  }

  if (!widget.hasAttribute("role")) {
    widget.setAttribute("role", "button");
    widget._fbEffectRole = true;
  }
  if (!widget.hasAttribute("tabindex")) {
    widget.tabIndex = 0;
    widget._fbEffectTabIndex = true;
  }

  /**
   * Enter and Space are what a press is for someone with no pointer.
   */
  const onKeyDown = (event) => {
    // A nested control owns its own keys: pressing Enter on a Button inside a
    // clickable Card must open the card as well as fire the button.
    if (event.target !== widget) return;
    if (event.key !== "Enter" && event.key !== " " && event.key !== "Spacebar") {
      return;
    }
    // Held down, Space is one press, not sixty.
    if (event.repeat) return;
    // Space would otherwise scroll the page instead of pressing the control.
    event.preventDefault();
    if (typeof widget.onclick === "function") widget.onclick(event);
  };

  widget.addEventListener("keydown", onKeyDown);
  listeners.push({ event: "keydown", handler: onKeyDown });
};

/**
 * Answers a held press with `onLongPress`, once.
 *
 * A long press is not a DOM event: it is a press that stayed down. The
 * listeners are pointer-based so one implementation covers mouse and touch,
 * a movement past a few units cancels it (a scroll or a drag is not a press
 * held still), and the timer is cleared on release and on the next update.
 *
 * @param {HTMLElement} widget - The pressable element.
 * @param {Array<{event: string, handler: Function}>} listeners - Effect
 *   listeners, released by the next update.
 * @returns {void}
 */
const makeLongPressable = (widget, listeners) => {
  const props = widget._originalProps || {};
  const handler = props.onLongPress;
  if (typeof handler !== "function") return;
  const delay = Math.max(0, Number(props.longPressDelay) || 500);

  let timer = null;
  let origin = null;

  const clear = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    origin = null;
  };

  const onDown = (event) => {
    // Secondary buttons are a context menu, not a long press.
    if (typeof event.button === "number" && event.button !== 0) return;
    clear();
    origin = { x: Number(event.clientX) || 0, y: Number(event.clientY) || 0 };
    timer = setTimeout(() => {
      timer = null;
      handler(event);
    }, delay);
  };

  const onMove = (event) => {
    if (!origin) return;
    const dx = (Number(event.clientX) || 0) - origin.x;
    const dy = (Number(event.clientY) || 0) - origin.y;
    if (Math.hypot(dx, dy) > 10) clear();
  };

  const onUp = () => clear();

  [
    ["pointerdown", onDown],
    ["pointermove", onMove],
    ["pointerup", onUp],
    ["pointercancel", onUp],
    ["pointerleave", onUp],
  ].forEach(([event, fn]) => {
    widget.addEventListener(event, fn);
    listeners.push({ event, handler: fn });
  });
};

/**
 * Applies interactive visual effects to a widget that has a click handler.
 *
 * On every call, previously registered effect listeners are removed before new
 * ones are attached, so calling `applyEffects` again after an `update` is safe
 * and idempotent.
 *
 * **Base effects (always applied):**
 * - `-webkit-tap-highlight-color` set to `transparent` to suppress the default
 *   mobile tap flash.
 *
 * The focus ring is **not** touched here. It used to be: this function wrote
 * `outline: none` onto every widget, which read as a cleaner screenshot and cost
 * every keyboard user the answer to "where am I". The ring is the document's
 * own rule (`src/utils/focusRing.js`) and an inline `outline` would outrank it.
 *
 * **Press feedback (only when a click handler is present and
 * `disableTransform !== true`):**
 * - Press feedback is opt-in with `pressEffect: true`; by default, pressing
 *   never shrinks or sinks a widget.
 * - On press start (`mousedown` / `touchstart`): scales the widget to `0.98`
 *   when `pressEffect` is enabled.
 * - On press end (`mouseup` / `touchend` / `mouseleave` / `touchcancel`):
 *   restores the original scale.
 * - Hover never lifts a widget: no translate, no shadow step. The hover
 *   elevation was removed — by default every widget stays exactly where it
 *   was laid out, pressed or hovered.
 * - Sets `cursor: pointer`.
 *
 * The `scale` and `translate` CSS properties are modified independently to
 * avoid overwriting any `transform` set by `stackPosition` or other consumers.
 *
 * @param {HTMLElement} widget - The widget to apply effects to. Must have
 *   `_originalProps` and `_effectListeners` properties (set up by
 *   `WidgetFactory`).
 * @returns {HTMLElement} The same widget (for chaining).
 */
export const applyEffects = (widget) => {
  // Remove previously registered effect listeners before re-attaching.
  if (widget._effectListeners) {
    widget._effectListeners.forEach(({ event, handler }) => {
      widget.removeEventListener(event, handler);
    });
    widget._effectListeners = [];
  }

  // If props update while the pointer is down, release the temporary scale
  // before the old listeners disappear so the widget cannot remain shrunken.
  if (widget._pressEffectActive) {
    widget.style.scale = widget._pressOriginalScale || "";
    widget._pressOriginalScale = "";
    widget._pressEffectActive = false;
  }

  widget.style.webkitTapHighlightColor = "transparent";

  // Everything a previous pass marked pressable is unmarked first: losing
  // the click handler (or becoming disabled) must not leave a Tab stop with
  // a button role and a pointer cursor on an inert element.
  if (widget._fbEffectRole && widget.getAttribute("role") === "button") widget.removeAttribute("role");
  if (widget._fbEffectTabIndex && widget.tabIndex === 0) widget.removeAttribute("tabindex");
  if (widget._fbEffectCursor && widget.style.cursor === "pointer") widget.style.cursor = "";
  widget._fbEffectRole = false;
  widget._fbEffectTabIndex = false;
  widget._fbEffectCursor = false;

  const hasClick = widget.onclick && typeof widget.onclick === "function";
  const hasLongPress = typeof widget._originalProps?.onLongPress === "function";
  if (!hasClick && !hasLongPress) return widget;

  // Declared here because reachability is not a transform: a widget with
  // `disableTransform` still has to be operable without a mouse.
  const listeners = [];
  makeLongPressable(widget, listeners);
  if (hasClick) makeKeyboardPressable(widget, listeners);

  const disableTransform = widget._originalProps?.disableTransform === true;
  const pressEffect = widget._originalProps?.pressEffect === true;

  if (!disableTransform) {
    let isPressed = false;

    /**
     * Handles press-start events (mousedown / touchstart).
     * Scales the widget down when press feedback is enabled.
     */
    const onStart = () => {
      if (!pressEffect) return;
      if (isPressed) return;
      isPressed = true;
      widget._pressEffectActive = true;
      widget._pressOriginalScale = widget.style.scale || "";
      // Use the independent `scale` property to avoid conflicting with stackPosition.
      widget.style.scale = "0.98";
    };

    /**
     * Handles press-end events (mouseup / touchend / mouseleave / touchcancel).
     * Restores scale and shadow without touching `transform`.
     */
    const onEnd = () => {
      if (!isPressed) return;
      isPressed = false;
      // Restore scale without touching transform.
      widget.style.scale = widget._pressOriginalScale || "";
      widget._pressOriginalScale = "";
      widget._pressEffectActive = false;
    };

    const pressStart = ["mousedown", "touchstart"];
    const pressEnd = ["mouseup", "touchend", "mouseleave", "touchcancel"];

    if (pressEffect) {
      pressStart.forEach((ev) => {
        widget.addEventListener(ev, onStart, { passive: true });
        listeners.push({ event: ev, handler: onStart });
      });
      pressEnd.forEach((ev) => {
        widget.addEventListener(ev, onEnd, { passive: true });
        listeners.push({ event: ev, handler: onEnd });
      });
    }

    widget.style.cursor = "pointer";
    widget._fbEffectCursor = true;
  }

  widget._effectListeners = listeners;
  return widget;
};

export default applyEffects;
