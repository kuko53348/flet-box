// core/reactivity.js
import { ALL_PROPS, REACTIVE_PROPS } from "./translateProps.js";

// Alias groups share one domProp (bgColor/backgroundColor, w/width, …). A
// getter for a spelling the caller did not use falls back to whichever
// spelling is stored, so widget.bgColor and widget.backgroundColor agree.
const aliasGroups = (() => {
  const byDomProp = new Map();
  for (const entry of ALL_PROPS) {
    if (!byDomProp.has(entry.domProp)) byDomProp.set(entry.domProp, []);
    byDomProp.get(entry.domProp).push(entry.prop);
  }
  const groups = new Map();
  for (const group of byDomProp.values()) {
    if (group.length > 1) for (const name of group) groups.set(name, group);
  }
  return groups;
})();

/**
 * Tags where `width` and `height` are native IDL attributes with their own
 * semantics (intrinsic size, aspect-ratio, etc.). Overriding them with a custom
 * `defineProperty` accessor would break that native behaviour, so these props
 * are NOT shadowed on these tags.
 *
 * @type {Set<string>}
 */
const REPLACED_ELEMENT_TAGS = new Set([
  "img",
  "canvas",
  "video",
  "iframe",
  "embed",
  "object",
  "source",
]);

/**
 * Props that must NEVER be shadowed with a custom accessor because the browser
 * maintains live, user-controlled state for them. For example, shadowing `value`
 * on an `<input>` would disconnect `widget.value` from what the user is actually
 * typing.
 *
 * @type {Set<string>}
 */
const NEVER_SHADOW = new Set(["value"]);

/**
 * Installs reactive property accessors on a widget for every prop in
 * `REACTIVE_PROPS`, excluding those guarded by `NEVER_SHADOW` and those that
 * conflict with native IDL attributes on replaced elements.
 *
 * Each accessor follows this contract:
 * - **getter** – returns the prop's current value from `_originalProps`.
 * - **setter** – writes the new value to `_originalProps` and calls `updateFn`
 *   with a partial change object `{ [prop]: newValue }` only when the value
 *   actually changed (strict equality check prevents redundant updates).
 *
 * Additionally, for `<input>`, `<textarea>`, and `<select>` elements, syncs the
 * DOM's own `value` back into `_originalProps` on every `input` and `change`
 * event so that the stored props always reflect the live field content.
 *
 * @param {HTMLElement} widget - The widget to make reactive.
 * @param {function(Object): void} updateFn - Callback invoked with the changed
 *   partial props whenever a reactive prop is set. Typically calls
 *   `widget.update(changedProps)`.
 * @returns {HTMLElement} The same widget (for chaining).
 */
// Shared accessor prototypes, one per tag class. Installing ~200
// accessors per widget with fresh closures cost ~64ms per 2000 widgets;
// the same accessors defined once on a prototype inserted into the
// element's chain cost ~1ms — the getters/setters are identical, they
// just live on the prototype instead of the instance (`this` is the
// widget either way, and the per-widget update callback is read from
// `_reactiveUpdate`). Measured: 2000 widgets, fresh closures 64ms,
// shared descriptors 39ms, shared prototype 1ms.
const sharedProtoCache = new Map();

const sharedReactiveProto = (tag, parentProto, isReplacedTag) => {
  const key = tag;
  const cached = sharedProtoCache.get(key);
  if (cached) return cached;

  // Inserted between the element and its REAL native prototype
  // (HTMLDivElement, HTMLAudioElement, …): parenting on
  // HTMLElement.prototype directly would skip the tag's own methods
  // and IDL attributes (audio.play, input.value, img.src).
  const proto = Object.create(parentProto);
  for (const prop of REACTIVE_PROPS) {
    if (NEVER_SHADOW.has(prop)) continue;
    if (isReplacedTag && (prop === "width" || prop === "height")) continue;
    Object.defineProperty(proto, prop, {
      get() {
        const store = this._originalProps;
        if (!store) return undefined;
        if (prop in store) return store[prop];
        const group = aliasGroups.get(prop);
        if (group) {
          for (const alias of group) {
            if (alias in store) return store[alias];
          }
        }
        return undefined;
      },
      set(newValue) {
        if (!this._originalProps) return;
        const current = this._originalProps[prop];
        if (current === newValue) return;
        this._originalProps[prop] = newValue;
        const notify = this._reactiveUpdate;
        if (notify) notify({ [prop]: newValue });
      },
      enumerable: true,
      configurable: true,
    });
  }
  sharedProtoCache.set(key, proto);
  return proto;
};

export const makeReactive = (widget, updateFn) => {
  const tag = widget.tagName ? widget.tagName.toLowerCase() : "";
  const isReplacedTag = REPLACED_ELEMENT_TAGS.has(tag);

  Object.defineProperty(widget, "_reactiveUpdate", {
    value: updateFn,
    writable: true,
    configurable: true,
  });

  if (typeof HTMLElement !== "undefined" && widget instanceof HTMLElement) {
    Object.setPrototypeOf(widget, sharedReactiveProto(tag, Object.getPrototypeOf(widget), isReplacedTag));
  } else {
    // SVG/MathML and other non-HTML elements keep the per-instance path:
    // their prototype chain must stay untouched.
    REACTIVE_PROPS.forEach((prop) => {
      if (NEVER_SHADOW.has(prop)) return;
      if (isReplacedTag && (prop === "width" || prop === "height")) return;

      Object.defineProperty(widget, prop, {
        get() {
          return widget._originalProps ? widget._originalProps[prop] : undefined;
        },
        set(newValue) {
          if (!widget._originalProps) return;
          const current = widget._originalProps[prop];
          if (current === newValue) return;

          widget._originalProps[prop] = newValue;
          updateFn({ [prop]: newValue });
        },
        enumerable: true,
        configurable: true,
      });
    });
  }

  // For form elements, keep _originalProps in sync with the live DOM value so
  // that getProps() always returns what the user has typed.
  if (tag === "input" || tag === "textarea" || tag === "select") {
    const syncValueFromDOM = () => {
      if (widget._originalProps) {
        widget._originalProps.value = widget.value;
      }
    };
    widget.addEventListener("input", syncValueFromDOM);
    widget.addEventListener("change", syncValueFromDOM);
  }

  return widget;
};

export default { makeReactive, REACTIVE_PROPS };
