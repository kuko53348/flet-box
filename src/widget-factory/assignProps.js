// core/assignProps.js
import { setStyles } from "./tools.js";
import { resolveReactive } from "./reactiveValue.js";
import { guardHandler } from "../utils/errorBoundary.js";
import { SHADOW_LEVELS } from "../tools/shadow.js";

/**
 * Extracts the real value from a prop that may be a reactive accessor or a
 * plain reactive object.
 *
 * - If the value is a function flagged with `_isReactive`, calls it to get the
 *   current value.
 * - If the value is a reactive object (has `_isReactive === true`), returns
 *   `_value` when available, otherwise falls back to `valueOf()`.
 * - Otherwise returns the value unchanged.
 *
 * @param {*} val - The raw prop value (may be reactive or plain).
 * @returns {*} The resolved runtime value.
 */
const getValue = resolveReactive;

/**
 * Attribute failures already reported per widget, so a prop that can never be
 * applied warns once instead of on every update.
 * @type {WeakMap<object, Set<string>>}
 */
const warnedAttributes = new WeakMap();

/**
 * A time written as a number of milliseconds, `"180ms"` or `"0.2s"`.
 *
 * @param {*} value
 * @returns {number} Milliseconds, or 0 when it is not a time.
 */
const timeMs = (value) => {
  if (typeof value === "number") return value;
  const text = String(value ?? "").trim();
  const amount = parseFloat(text);
  if (!Number.isFinite(amount)) return 0;
  return /s$/.test(text) && !/ms$/.test(text) ? amount * 1000 : amount;
};

/**
 * The CSS spelling of a curve the framework names in JS (`easeOut`), or the
 * CSS the caller wrote (`cubic-bezier(...)`, `linear`).
 *
 * @param {string} [name]
 * @returns {string}
 */
const cssTiming = (name) => {
  const named = {
    linear: "linear",
    easeIn: "ease-in",
    easeOut: "ease-out",
    easeInOut: "ease-in-out",
  };
  return named[name] || String(name || "ease");
};

/**
 * HTML attributes whose mere presence means "true". Writing them through
 * `setAttribute` with a falsy value is wrong — `setAttribute("readonly", false)`
 * leaves the attribute present (`readonly="false"`) and the field stays
 * read-only. These are written as DOM properties instead, so passing `false`
 * removes the attribute.
 *
 * @type {Set<string>}
 */
const BOOLEAN_ATTRIBUTES = new Set([
  "disabled",
  "checked",
  "selected",
  "readOnly",
  "required",
  "autofocus",
  "hidden",
  "draggable",
]);

// The keys processProps already classified; the flat-prop fallback skips them.
const KNOWN_PROCESSED_KEYS = new Set([
  "style",
  "events",
  "attributes",
  "textContent",
  "special",
  "child",
  "children",
  "ref",
]);

const EMPTY_EVENTS = Object.freeze({});

/**
 * Boolean attributes accept a boolean or the strings "true"/"false" (state
 * values, JSON and <input disabled>-style data all produce strings). The old
 * `Boolean("false")` turned the string into `true`, so `Button({ disabled:
 * "false" })` was disabled for the whole life of the widget. Presence/omission
 * for the other values is unchanged.
 *
 * @param {*} value
 * @returns {boolean}
 */
const toBooleanAttribute = (value) => {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }
  return Boolean(value);
};

/**
 * Applies a single "special" prop directly to the widget. Handles cases that
 * are not pure CSS assignments, such as `value` for form elements and `variant`
 * as a dataset attribute.
 *
 * @param {HTMLElement} widget - The target DOM element.
 * @param {string} key - The special prop name (e.g. `'variant'`).
 * @param {*} value - The raw value (resolved via `getValue` internally).
 * @returns {void}
 */
/**
 * Moves the widget's background image onto a blurred layer behind its
 * children (`bgBlur`). The layer inherits the widget's border radius and
 * the widget is isolated so the layer (z-index -1) stays above the widget's
 * own background color but below every child. Removing the blur restores
 * the moved background styles onto the element itself.
 *
 * @param {HTMLElement} widget
 * @param {*} blur blur amount in px (0/empty removes the layer)
 */
export const applyBgBlur = (widget, blur) => {
  const amount = Number(blur) || 0;
  let layer = widget.querySelector(":scope > [data-fb-bg-layer]");
  if (amount <= 0) {
    if (layer) {
      // Restore each moved style only when nothing newer replaced it: an
      // update that changes bgImage in the same breath as removing the blur
      // must keep the new image, not resurrect the stored old one.
      const stored = layer._fbBg || {};
      const restore = (styleProp, storedValue) => {
        if (!storedValue) return;
        const current = widget.style.getPropertyValue(styleProp);
        if (!current || current === storedValue) widget.style.setProperty(styleProp, storedValue);
      };
      restore("background-image", stored.image);
      restore("background-size", stored.size);
      restore("background-position", stored.position);
      restore("background-repeat", stored.repeat);
      layer.remove();
    }
    if (widget._fbBgPrevPosition !== undefined) {
      if (widget.style.position === "relative") widget.style.position = widget._fbBgPrevPosition;
      delete widget._fbBgPrevPosition;
    }
    if (widget._fbBgIsolated && widget.style.isolation === "isolate") {
      widget.style.isolation = "";
      delete widget._fbBgIsolated;
    }
    if (widget._fbBgOverflowHidden && widget.style.overflow === "hidden") {
      widget.style.overflow = "";
      delete widget._fbBgOverflowHidden;
    }
    if (widget._fbBgBackdrop && widget.style.backdropFilter?.startsWith("blur(")) {
      widget.style.backdropFilter = "";
      delete widget._fbBgBackdrop;
    }
    return;
  }
  // No background image anywhere: blur what is behind the widget instead
  // (frosted glass over a translucent fill), which needs no layer at all.
  const hasImage = widget.style.getPropertyValue("background-image") || layer?._fbBg?.image;
  if (!hasImage) {
    if (layer) layer.remove();
    widget.style.backdropFilter = `blur(${amount}px)`;
    widget._fbBgBackdrop = true;
    return;
  }
  if (widget._fbBgBackdrop) {
    if (widget.style.backdropFilter?.startsWith("blur(")) widget.style.backdropFilter = "";
    delete widget._fbBgBackdrop;
  }
  if (!layer) {
    layer = document.createElement("div");
    layer.setAttribute("data-fb-bg-layer", "");
    layer._fbBg = {};
    layer.style.position = "absolute";
    layer.style.inset = "0";
    layer.style.zIndex = "-1";
    layer.style.pointerEvents = "none";
    layer.style.borderRadius = "inherit";
    if (getComputedStyle(widget).position === "static") {
      widget._fbBgPrevPosition = widget.style.position || "";
      widget.style.position = "relative";
    }
    widget.style.isolation = "isolate";
    widget._fbBgIsolated = true;
    widget.style.overflow = "hidden";
    widget._fbBgOverflowHidden = true;
    widget.insertBefore(layer, widget.firstChild);
  }
  const move = (styleProp, storedKey) => {
    const current = widget.style.getPropertyValue(styleProp);
    if (current) {
      layer.style.setProperty(styleProp, current);
      widget.style.removeProperty(styleProp);
      layer._fbBg[storedKey] = current;
    }
  };
  move("background-image", "image");
  move("background-size", "size");
  move("background-position", "position");
  move("background-repeat", "repeat");
  layer.style.filter = `blur(${amount}px)`;
  layer.style.transform = "scale(1.08)";
};

const applySpecial = (widget, key, value) => {
  const val = getValue(value);

  switch (key) {
    case "value": {
      const tag = widget.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "OPTION") {
        const next = val == null ? "" : String(val);
        const applied = widget._fbAppliedValue;
        const domValue = widget.value == null ? "" : String(widget.value);
        // The DOM value moved without the prop moving (programmatic write or
        // typing into a controlled field): adopt it instead of clobbering it
        // with the stale stored value on this unrelated update.
        if (applied !== undefined && next === applied && domValue !== applied) {
          if (widget._originalProps) widget._originalProps.value = domValue;
          break;
        }
        if (domValue !== next) widget.value = next;
        widget._fbAppliedValue = next;
      }
      break;
    }
    case "elevation": {
      // A bare number is a depth level, never a box-shadow: the registry used
      // to route it raw and the browser dropped the invalid declaration.
      widget.style.boxShadow =
        typeof val === "string" && !Number.isFinite(Number(val))
          ? val
          : (SHADOW_LEVELS[Number(val)] ?? SHADOW_LEVELS[2]);
      break;
    }
    case "controls":
    case "autoplay":
    case "muted":
    case "poster":
    case "volume":
      try {
        widget[key] =
          key === "volume" ? Math.min(1, Math.max(0, Number(val) || 0)) : val;
      } catch {
        // Not a media element (or an out-of-range volume): the property
        // assignment is refused by the element, and that is fine.
      }
      break;
    case "variant":
      widget.dataset.variant = val;
      break;
    case "bgBlur":
      applyBgBlur(widget, val);
      break;
    case "css": {
      // The honest escape hatch: the engine refuses a `style` object and then
      // applies unknown keys as inline styles anyway. This is the same door,
      // opened on purpose and without the warning.
      if (!val || typeof val !== "object") break;
      for (const [prop, raw] of Object.entries(val)) {
        if (raw === undefined || raw === null) continue;
        // A custom property is not a CSSStyleDeclaration member: only
        // setProperty can write it.
        if (prop.startsWith("--")) widget.style.setProperty(prop, String(raw));
        else widget.style[prop] = raw;
      }
      break;
    }
    case "offset": {
      // Flet offsets are in control-size units; the CSS translate percentage
      // is the same fraction of the element's own box, so a 1.6 offset is 160%.
      const offset = val == null ? [0, 0] : Array.isArray(val) ? val : typeof val === "number" ? [val, 0] : val;
      const x = Number(offset?.x ?? offset?.[0] ?? 0) || 0;
      const y = Number(offset?.y ?? offset?.[1] ?? 0) || 0;
      widget.style.translate = `${x * 100}% ${y * 100}%`;
      break;
    }
    case "visible": {
      // Hiding must not destroy the `display` the widget's own styles chose
      // (`flex` for a Row, `inline-flex` for an Input…), so the previous inline
      // value is stashed and handed back on show. The stash is only reused while
      // we are still the reason the element is hidden: if an update set a new
      // `display` in the meantime, that value is the truth and is left alone.
      if (val) {
        if (
          widget._hiddenByVisibleProp !== undefined &&
          widget.style.display === "none"
        ) {
          widget.style.display = widget._hiddenByVisibleProp;
        }
        delete widget._hiddenByVisibleProp;
      } else if (widget.style.display !== "none") {
        if (widget._hiddenByVisibleProp === undefined) {
          widget._hiddenByVisibleProp = widget.style.display;
        }
        widget.style.display = "none";
      }
      break;
    }
  }
};

/**
 * Applies a processed props object to a widget element.
 *
 * Handles five prop categories in order:
 * 1. **style** – merged into the element's inline style via `setStyles`.
 * 2. **textContent** – set as `value` on form elements, `textContent` elsewhere.
 * 3. **events** – previous listeners are removed and the new set is attached.
 *    `click` is assigned via `onclick` for reliable override behaviour.
 * 4. **attributes** – applied with `setAttribute`, with special handling for
 *    `className` and boolean attributes (`disabled`, `readOnly`, `hidden`, …).
 * 5. **special** – delegated to `applySpecial` (`value`, `variant`, `visible`).
 *
 * Any keys not in the known set are handled as a flat-prop fallback: `on*`
 * functions become event listeners, common HTML attributes are set directly, and
 * everything else is tried as an inline style.
 *
 * The `_updating` guard prevents re-entrant calls from triggering reactive
 * side-effects during the assignment.
 *
 * @param {HTMLElement} widget - The target DOM element.
 * @param {Object|null} props - Processed props object from `processProps`, or
 *   `null` / `undefined` to no-op.
 * @returns {HTMLElement} The same widget (for chaining).
 */
export const assignProps = (widget, props) => {
  if (!props) return widget;

  const wasUpdating = widget._updating;
  widget._updating = true;

  try {
    // ============================================================
    // 1. STYLES
    // ============================================================
    // Implicit animation: `animate` turns every later style change of this
    // widget into a CSS transition. It goes in before the styles, so the same
    // batch that changes them also carries the transition. Only a transition
    // this code wrote is ever cleared.
    const animateMs = timeMs(props.special?.animate);
    // Only an explicit animate value may clear the transition: a patch that
    // does not mention it leaves the widget as it was.
    const animateGiven = Boolean(props.special && "animate" in props.special);
    if (animateMs > 0) {
      widget.style.transition = `all ${animateMs}ms ${cssTiming(props.special?.animateCurve)}`;
      widget._fbImplicitTransition = true;
    } else if (animateGiven && widget._fbImplicitTransition) {
      widget.style.transition = "";
      widget._fbImplicitTransition = false;
    }
    if (props.style) {
      setStyles(widget, props.style);
      // CSS gives every flex item `min-width: auto`, so it refuses to shrink
      // below its text: a long label pushed its row past the screen even with
      // overflow: hidden and an ellipsis. Flutter's Expanded hands the child a
      // tight width, so `flex` here implies the same 0 minimum unless the app
      // asked for another one.
      if (props.style.flex !== undefined && !widget.style.minWidth) {
        widget.style.minWidth = "0";
      }
    }

    // ============================================================
    // 2. TEXT
    // ============================================================
    // `null` is `processProps`' sentinel for "this prop set carries no text".
    // Only an explicitly present value (including "") may touch textContent:
    // assigning null stringifies to "" and therefore REMOVES every child, which
    // silently wiped widgets on any `update()` that did not re-pass `child`.
    if (props.textContent !== undefined && props.textContent !== null) {
      const textValue = getValue(props.textContent);
      if (widget.tagName === "INPUT" || widget.tagName === "TEXTAREA") {
        if (widget.value !== textValue) widget.value = textValue;
      } else {
        // Only touch the text this prop owns: assigning textContent would also
        // delete the element children added by child/children, whose
        // bookkeeping (PROP_CHILDREN, _children) cannot see the loss.
        if (widget._fbAppliedText !== textValue) {
          const owned = widget._fbTextNode;
          if (owned && owned.parentNode === widget) owned.remove();
          const node = document.createTextNode(String(textValue));
          widget.insertBefore(node, widget.firstChild);
          widget._fbTextNode = node;
          widget._fbAppliedText = textValue;
        }
      }
    }

    // ============================================================
    // 3. EVENTS
    // ============================================================
    // Remove the listeners that changed. One whose handler is the same
    // function is already bound: tearing it down and rebuilding its guard
    // wrapper was work with no effect (and it re-ran on every update).
    const nextEvents =
      props.events && typeof props.events === "object" ? props.events : EMPTY_EVENTS;
    if (widget._events && widget._events.length > 0) {
      widget._events = widget._events.filter((entry) => {
        if (entry.raw && nextEvents[entry.event] === entry.raw) return true;
        // A prop the call did not mention is unchanged: only a new value, or
        // an explicit removal (clearRemovedProp), drops the listener.
        if (!(entry.event in nextEvents)) return true;
        widget.removeEventListener(entry.event, entry.handler);
        return false;
      });
    }

    // Same for the click, which the engine keeps as a property.
    if ("click" in nextEvents && nextEvents.click !== widget._fbClickRaw) {
      widget.onclick = null;
      widget._fbClickRaw = undefined;
    }

    if (Object.keys(nextEvents).length > 0) {
      Object.entries(nextEvents).forEach(([event, handler]) => {
        if (typeof handler !== "function") return;
        // Already bound by the filter above (or by the previous click).
        if (event === "click" && widget._fbClickRaw === handler) return;
        if (event !== "click" && widget._events.some((entry) => entry.event === event && entry.raw === handler)) return;
        // The handler is wrapped where it is attached, so a throw inside it is
        // reported with the name of the widget that owns it instead of
        // arriving as an anonymous stack.
        const guarded = guardHandler(handler, {
          widgetName: widget._widgetName,
          event,
        });
        if (event === "click") {
          widget.onclick = guarded;
          widget._fbClickRaw = handler;
        } else {
          widget.addEventListener(event, guarded);
          widget._events.push({ event, handler: guarded, raw: handler });
        }
      });
    }

    // ============================================================
    // 4. ATTRIBUTES
    // ============================================================
    if (props.attributes) {
      for (const key in props.attributes) {
        if (!Object.prototype.hasOwnProperty.call(props.attributes, key)) continue;
        const value = props.attributes[key];
        const finalValue = getValue(value);
        try {
          if (key === "className" || key === "class") {
            widget.className = finalValue;
          } else if (BOOLEAN_ATTRIBUTES.has(key)) {
            const next = toBooleanAttribute(finalValue);
            // A click moves `checked` in the DOM (the attribute is only its
            // default), so re-applying the stored value on an unrelated update
            // would silently revert the user's choice. Adopt the DOM change the
            // way `value` does; a stored prop that really moved still wins.
            if (
              key === "checked" &&
              "checked" in widget &&
              widget._fbAppliedChecked === next &&
              widget.checked !== next
            ) {
              if (widget._originalProps) widget._originalProps.checked = widget.checked;
            } else {
              widget[key] = next;
              if (key === "checked") widget._fbAppliedChecked = next;
            }
          } else if (finalValue === false || finalValue === null || finalValue === undefined) {
            // An attribute's presence IS its truth in HTML: writing
            // open="false" leaves the element open. A boolean means present
            // or absent.
            widget.removeAttribute(key);
          } else if (finalValue === true) {
            widget.setAttribute(key, "");
          } else {
            widget.setAttribute(key, finalValue);
          }
        } catch (error) {
          // An attribute the platform refused is a prop that did nothing: name
          // the widget and the prop, once, instead of a silent no-op.
          let warned = warnedAttributes.get(widget);
          if (!warned) {
            warned = new Set();
            warnedAttributes.set(widget, warned);
          }
          if (!warned.has(key)) {
            warned.add(key);
            console.warn(
              `⚠️ [${widget._widgetName || widget.tagName}] could not apply "${key}": ${error?.message || error}`,
            );
          }
        }
      }
    }

    // ============================================================
    // 5. SPECIALS
    // ============================================================
    if (props.special) {
      for (const key in props.special) {
        if (!Object.prototype.hasOwnProperty.call(props.special, key)) continue;
        applySpecial(widget, key, props.special[key]);
      }
    }

    // ============================================================
    // 6. FALLBACK FOR FLAT PROPS
    // ============================================================
    // Props not belonging to any known category are handled here as a best-
    // effort: event handlers, common HTML attributes, and inline CSS.
    for (const key in props) {
      if (KNOWN_PROCESSED_KEYS.has(key)) continue;
      {
        const value = props[key];
        if (value === undefined || value === null) continue;

        if (key.startsWith("on") && typeof value === "function") {
          const eventName = key.slice(2).toLowerCase();
          const guarded = guardHandler(value, {
            widgetName: widget._widgetName,
            event: eventName,
          });
          if (eventName === "click") {
            widget.onclick = guarded;
          } else {
            widget.addEventListener(eventName, guarded);
            widget._events.push({ event: eventName, handler: guarded });
          }
        } else if (
          [
            "className",
            "class",
            "id",
            "type",
            "href",
            "src",
            "alt",
            "title",
            "role",
          ].includes(key)
        ) {
          const finalValue = getValue(value);
          if (key === "className" || key === "class") {
            widget.className = finalValue;
          } else {
            try {
              widget.setAttribute(key, finalValue);
            } catch (e) {}
          }
        } else if (key === "text" || key === "label" || key === "caption") {
          const textValue = getValue(value);
          if (widget.tagName === "INPUT" || widget.tagName === "TEXTAREA") {
            if (widget.value !== textValue) widget.value = textValue;
          } else {
            if (widget.textContent !== textValue) widget.textContent = textValue;
          }
        } else {
          const finalValue = getValue(value);
          if (key.startsWith("--")) {
            // A design token keeps its own token value: appending `px` to a
            // number would change what `var(--gap)` means at every use site.
            try {
              widget.style.setProperty(
                key,
                typeof finalValue === "number" ? String(finalValue) : finalValue,
              );
            } catch (e) {}
          } else {
            const cssValue =
              typeof finalValue === "number" ? finalValue + "px" : finalValue;
            try {
              widget.style[key] = cssValue;
            } catch (e) {}
          }
        }
      }
    }
  } catch (error) {
    console.error("❌ [assignProps] Error:", error);
  } finally {
    widget._updating = wasUpdating;
  }

  return widget;
};

export default assignProps;
