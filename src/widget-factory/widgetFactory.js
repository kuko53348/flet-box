// core/widgetFactory.js
import { createWidget } from "./createWidget.js";
import { makeParentable } from "./makeParentable.js";
import { addLifecycle } from "./lifecycle.js";
import { applyEffects } from "./effects.js";
import { makeReactive } from "./reactivity.js";
import { processProps } from "./processProps.js";
import { applyBgBlur, assignProps } from "./assignProps.js";
import { getPropDefinition, PROP_MAP } from "./translateProps.js";
import { warnDeprecatedProps } from "./deprecations.js";
import { isBreakpointValue, onBreakpointChange } from "../tools/breakpoints.js";
import { stackPosition } from "./stackPosition.js";
import { watchResize } from "../utils/resizeWatcher.js";
import { guardHandler } from "../utils/errorBoundary.js";
import { addChildren, takePropChildren } from "./addChildren.js";
import { isReactive, reactiveKeyOf, resolveReactive } from "./reactiveValue.js";
import { registerWidget, releaseWidgetBinding } from "../tools/useState.js";
import {
  FAILURE_ATTR,
  clearFailure,
  paintFailure,
  renderFailure,
  reportFailure,
} from "../utils/errorBoundary.js";
import { applyImplicitAnimations } from "../animations/implicit.js";

/**
 * Style props whose paint depends on another prop (the bgBlur special moves
 * the background image onto a layer), so a one-key patch cannot be processed
 * alone.
 * @type {Set<string>}
 */
const COUPLED_STYLE_PROPS = new Set([
  "bgImage", "bgSize", "bgPosition", "bgRepeat", "bgBlur", "gradient",
  "background", "backgroundImage", "backgroundSize", "backgroundPosition",
  "backgroundRepeat",
]);

/**
 * The DOM targets still claimed by the props that survived an update.
 *
 * A prop has aliases (`bg` ≡ `bgColor`, `w` ≡ `width`), so removing one
 * spelling while another writes the same CSS property used to clear what the
 * survivor had just applied. The merged props are the truth about what is
 * still there.
 *
 * @param {Object} props - The merged props after the update.
 * @param {string} widgetName
 * @returns {{style: Set<string>, attribute: Set<string>, text: boolean}}
 */
const claimedTargets = (props, widgetName) => {
  const claimed = { style: new Set(), attribute: new Set(), event: new Set(), text: false };
  for (const key of Object.keys(props)) {
    const def = getPropDefinition(key, { widgetName });
    if (!def) continue;
    if (def.type === "style") {
      for (const target of def.targets || [def.domProp]) claimed.style.add(target);
    } else if (def.type === "attribute") {
      claimed.attribute.add(def.domProp);
    } else if (def.type === "event") {
      claimed.event.add(def.domProp);
    } else if (def.type === "text") {
      claimed.text = true;
    }
  }
  return claimed;
};

/**
 * Clears one prop an update removed with an explicit `null`: styles and
 * attributes come off the element instead of staying stale forever (the
 * merged props no longer carry the key, so the normal apply path has
 * nothing to clear with). A target another surviving prop still writes is
 * left alone.
 *
 * @param {HTMLElement} widget - The widget being updated.
 * @param {string} key - The removed prop name, as the caller spelled it.
 * @param {{style: Set<string>, attribute: Set<string>, text: boolean}} claimed
 *   - Targets the surviving props still own.
 * @returns {void}
 */
const clearRemovedProp = (widget, key, claimed) => {
  const def = getPropDefinition(key, { widgetName: widget._widgetName });
  if (!def) return;
  if (def.type === "style") {
    for (const target of def.targets || [def.domProp]) {
      if (!claimed.style.has(target)) widget.style[target] = "";
    }
  } else if (def.type === "attribute") {
    if (claimed.attribute.has(def.domProp)) return;
    try {
      widget[def.domProp] = false;
    } catch {
      // A read-only IDL attribute: the removeAttribute below is the path.
    }
    widget.removeAttribute(def.domProp);
  } else if (def.type === "event") {
    if (claimed.event.has(def.domProp)) return;
    if (def.domProp === "click") {
      widget.onclick = null;
      widget._fbClickRaw = undefined;
    } else if (Array.isArray(widget._events)) {
      widget._events = widget._events.filter((entry) => {
        if (entry.event !== def.domProp) return true;
        widget.removeEventListener(entry.event, entry.handler);
        return false;
      });
    }
  } else if (def.type === "text") {
    if (claimed.text) return;
    widget.textContent = "";
    widget._fbAppliedText = "";
  } else if (def.type === "special") {
    if (def.domProp === "bgBlur") applyBgBlur(widget, 0);
    else if (def.domProp === "value" && "value" in widget) widget.value = "";
    else if (def.domProp === "variant") delete widget.dataset.variant;
    else if (def.domProp === "animate") {
      widget.style.transition = "";
      widget._fbImplicitTransition = false;
    }
  }
};

/**
 * Auto-binds reactive props to their state key.
 *
 * A prop whose value is a live reactive (what `useState` returns) carries the key
 * it came from, so the factory can subscribe this widget to that key. A later
 * change then updates **only this widget** instead of rebuilding the whole app —
 * which is what makes the plain
 * `const [color, setColor] = useState("color", "red"); Widget({ bgColor: color })`
 * syntax surgical.
 *
 * @param {HTMLElement} widget - The widget being built or updated.
 * @param {Object} props - The props to scan.
 * @returns {void}
 */
/**
 * Keeps a widget's responsive style props in step with the breakpoint.
 *
 * `processProps` resolves `{ xs: 8, md: 16 }` against the current breakpoint on
 * every pass, so the only missing piece is a repaint when the window crosses a
 * step. `tools/breakpoints.js` already shares one resize listener; this
 * subscribes to it once per widget and releases it on unmount.
 *
 * @param {HTMLElement} widget - The widget to watch.
 * @returns {void}
 */
const watchResponsiveProps = (widget) => {
  const props = widget._originalProps || {};
  const adaptiveOn = props.adaptive !== false;
  // Any routed prop can carry a breakpoint map, not only styles.
  let responsive = false;
  if (adaptiveOn) {
    for (const key in props) {
      if (key !== "adaptive" && isBreakpointValue(props[key])) {
        responsive = true;
        break;
      }
    }
  }
  if (responsive && !widget._fbResponsiveStop) {
    widget._fbResponsiveStop = onBreakpointChange(() => widget.update({}));
    if (!widget._fbResponsiveUnmount) {
      widget._fbResponsiveUnmount = true;
      widget.onUnmount(() => {
        if (widget._fbResponsiveStop) {
          widget._fbResponsiveStop();
          widget._fbResponsiveStop = null;
        }
      });
    }
  } else if (!responsive && widget._fbResponsiveStop) {
    // `adaptive: false` after the fact stops the subscription too.
    widget._fbResponsiveStop();
    widget._fbResponsiveStop = null;
  }
};

const watchElementResize = (widget, props) => {
  const callback = props && typeof props.onResize === "function" ? props.onResize : null;
  if (callback) {
    widget._fbResizeCallback = guardHandler(callback, {
      widgetName: widget._widgetName,
      event: "resize",
    });
    if (!widget._fbResizeStop) {
      widget._fbResizeStop = watchResize(widget, (entry) => {
        const box = entry && entry.contentRect;
        if (!box || !widget._fbResizeCallback) return;
        widget._fbResizeCallback({ width: box.width, height: box.height });
      });
      widget.onUnmount(() => {
        if (widget._fbResizeStop) {
          widget._fbResizeStop();
          widget._fbResizeStop = null;
        }
        widget._fbResizeCallback = null;
      });
    }
  } else if (widget._fbResizeStop) {
    widget._fbResizeStop();
    widget._fbResizeStop = null;
    widget._fbResizeCallback = null;
  }
};

/**
 * Releases the generic live subscription of one prop (i18n live values and
 * other `_subscribe` reactives). Idempotent.
 *
 * @param {HTMLElement} widget
 * @param {string} prop
 * @returns {void}
 */
const releaseLiveBinding = (widget, prop) => {
  const stops = widget._fbLiveStops;
  if (!stops) return;
  const entry = stops.get(prop);
  if (!entry) return;
  try {
    entry.stop();
  } catch {
    // A listener that already detached is fine; the binding is leaving.
  }
  stops.delete(prop);
};

const bindReactiveProps = (widget, props, keepBindings = null) => {
  if (!props) return;
  for (const prop in props) {
    if (!Object.prototype.hasOwnProperty.call(props, prop)) continue;
    const value = props[prop];
    const key = reactiveKeyOf(value);
    if (key) {
      releaseLiveBinding(widget, prop);
      registerWidget(key, widget, prop);
      continue;
    }
    // A generic live value (an i18n translation, a derived value) carries its
    // own subscription: the widget patches just that prop when it notifies.
    if (isReactive(value) && typeof value._subscribe === "function") {
      releaseWidgetBinding(widget, prop);
      const stops = widget._fbLiveStops || (widget._fbLiveStops = new Map());
      const existing = stops.get(prop);
      if (existing && existing.value === value) continue;
      if (existing) releaseLiveBinding(widget, prop);
      const stop = value._subscribe(() => {
        if (widget._updateDepth) return;
        widget.update(
          { [prop]: resolveReactive(value) },
          { keepBindings: new Set([prop]) },
        );
      });
      stops.set(prop, { value, stop });
      if (!widget._fbLiveUnmount) {
        widget._fbLiveUnmount = true;
        widget.onUnmount(() => {
          for (const name of [...stops.keys()]) releaseLiveBinding(widget, name);
        });
      }
      continue;
    }
    // A state-driven update arrives as the resolved plain value; it is not the
    // app saying "stop being reactive", so keep that key's binding alive.
    if (keepBindings && keepBindings.has(prop)) continue;
    // A prop that stopped being reactive (updated to a plain value) must
    // release its old key, or that key keeps patching the widget later.
    releaseWidgetBinding(widget, prop);
    releaseLiveBinding(widget, prop);
  }
};

/**
 * Main widget factory. Creates a fully functional DOM widget with reactivity,
 * lifecycle hooks, prop processing, and child management.
 *
 * Accepts either a tag string or a config object (with an optional `tag` key).
 * When both `child` and `children` are provided, `children` takes precedence.
 *
 * @param {string|Object} tag - HTML tag name (e.g. `'div'`) or a config object
 *   whose `tag` property specifies the element type. Defaults to `'div'` when
 *   the value is not a string.
 * @param {Object} [customProps={}] - Additional props merged on top of any
 *   props already present in a config object passed as `tag`.
 * @param {HTMLElement|HTMLElement[]} [childrenArg] - Positional children, the
 *   spelling hand-written code reaches for first. Only used when the props
 *   carry no `child`/`children` of their own — without it those nodes were
 *   silently dropped and the widget came out empty.
 * @returns {HTMLElement} The constructed widget element, extended with reactive
 *   accessors, lifecycle hooks, and `update` / `getProps` methods.
 */
export function WidgetFactory(tag, customProps = {}, childrenArg) {
  // ============================================================
  // 1. NORMALIZE TAG AND PROPS
  // ============================================================
  let finalTag = tag;
  let finalProps = customProps;

  if (typeof tag === "object" && tag !== null) {
    if (tag.tag) {
      finalTag = tag.tag;
      finalProps = { ...tag, ...customProps };
      delete finalProps.tag;
    } else {
      finalTag = "div";
      finalProps = { ...tag, ...customProps };
    }
  }

  if (typeof finalTag !== "string") {
    finalTag = "div";
  }

  // ------------------------------------------------------------
  // Reserved prop: `widgetName`
  // ------------------------------------------------------------
  // Labels the widget with its real FletBox name (e.g. "QRCode", "Button")
  // instead of the capitalized HTML tag. Consumed by Inspector, navigation
  // helpers and warnings; it never reaches the DOM. When omitted it falls
  // back to the capitalized tag, so bare factory calls keep working.
  //
  // NOTE: the key is `widgetName`, not `name`, because `name` is a legitimate
  // public prop of Icon/Avatar (Icon({ name: "add" })).
  let explicitName = null;
  if (finalProps && typeof finalProps === "object" && "widgetName" in finalProps) {
    if (typeof finalProps.widgetName === "string" && finalProps.widgetName) {
      explicitName = finalProps.widgetName;
    }
    finalProps = { ...finalProps };
    delete finalProps.widgetName;
  }
  const widgetName =
    explicitName || finalTag.charAt(0).toUpperCase() + finalTag.slice(1);

  // The migration table is a promise to the app, so the app hears it: once
  // per old name, not once per render.
  warnDeprecatedProps(widgetName, finalProps);

  // ============================================================
  // 2. NORMALIZE child/children IN INITIAL PROPS
  // ============================================================
  // When both are present, prefer `children` (expected behavior).
  if (
    finalProps.child !== undefined &&
    finalProps.children !== undefined
  ) {
    // The documented most-common mistake: `children` wins and the `child` the
    // caller also passed disappears without a word.
    console.warn(
      `⚠️ [${widgetName}] both "child" and "children" were given: children wins.`,
    );
    delete finalProps.child;
  }

  if (
    childrenArg !== undefined &&
    finalProps.child === undefined &&
    finalProps.children === undefined
  ) {
    finalProps = {
      ...finalProps,
      children: Array.isArray(childrenArg) ? childrenArg : [childrenArg],
    };
  }

  // ============================================================
  // 3. CREATE BASE WIDGET
  // ============================================================
  const widget = createWidget(finalTag);
  widget._widgetName = widgetName;
  widget._updating = false;
  widget._events = [];

  makeParentable(widget);
  addLifecycle(widget);

  widget._originalProps = { ...finalProps };

  // ============================================================
  // 4. APPLY INITIAL PROPS
  // ============================================================
  // A throw inside a widget must not take the screen with it. The widget
  // paints a placeholder in its own place — the rest of the tree keeps
  // working — and the error is reported with this widget's name.
  try {
    const initialProps = processProps(finalProps, finalTag, widgetName);
    assignProps(widget, initialProps);
    // What the DOM actually has: the reactive setters may rewrite
    // _originalProps before calling update, so that record cannot answer
    // "is this value already painted?".
    widget._appliedProps = { ...finalProps };
    bindReactiveProps(widget, finalProps);
    stackPosition(widget, finalProps);
    watchElementResize(widget, finalProps);

    if (finalProps.child !== undefined) {
      addChildren(widget, finalProps.child);
    }
    if (finalProps.children !== undefined) {
      addChildren(widget, finalProps.children);
    }

    applyEffects(widget);
    watchResponsiveProps(widget);

    if (finalProps.ref && typeof finalProps.ref === "function") {
      finalProps.ref(widget);
    }
  } catch (error) {
    renderFailure(widget, error, { widgetName, phase: "render" });
  }

  // ============================================================
  // 5. update METHOD WITH NORMALIZATION
  // ============================================================
  let updateDepth = 0;
  const MAX_UPDATE_DEPTH = 10;

  /**
   * Updates the widget with new props. Merges the new props into the stored
   * original props and re-applies styles, attributes, children, and effects.
   *
   * Prevents infinite loops via a recursion depth guard (`MAX_UPDATE_DEPTH`).
   * When both `child` and `children` are passed, `children` wins (same rule as
   * the constructor).
   *
   * @param {Object} [newProps={}] - Partial or full prop set to apply.
   * @param {Object} [options] - Internal: `keepBindings` (a Set of props) for a
   *   resolved value pushed by a reactive binding, so the binding survives.
   * @returns {HTMLElement} The widget itself (for chaining).
   */
  widget.update = (newProps = {}, options = null) => {
    if (updateDepth >= MAX_UPDATE_DEPTH) {
      console.warn("⚠️ [WidgetFactory] Max update depth reached, skipping");
      return widget;
    }

    updateDepth++;
    // Published for the reactive binder: a prop bound from inside an update
    // must not call update() again to push its value (see registerWidget).
    widget._updateDepth = updateDepth;
    try {
      // A previous failure painted a placeholder. This update may be the retry
      // that fixes it, so the placeholder goes before the real content comes
      // back.
      const hadFailure = Boolean(widget._failureBox);
      clearFailure(widget);

      // Normalize: never allow child AND children simultaneously
      const normalized = { ...newProps };
      // Reserved: `widgetName` labels the widget for Inspector and must never
      // persist in props. It may re-label the widget on update, nothing more.
      if ("widgetName" in normalized) {
        const nextName = normalized.widgetName;
        if (typeof nextName === "string" && nextName) widget._widgetName = nextName;
        delete normalized.widgetName;
      }
      // A prop renamed on update is as deprecated as one passed at creation.
      warnDeprecatedProps(widget._widgetName, normalized);
      const hasChild = "child" in normalized;
      const hasChildren = "children" in normalized;

      // Dirty-key tracking: a patch made only of primitives (or a handler)
      // equal to what is already painted changes nothing, and reprocessing the
      // merged set would rewrite every style for it. Objects are never
      // skipped: one can change inside while keeping its reference.
      const applied = widget._appliedProps || {};
      const incomingKeys = Object.keys(normalized);
      const isNoOp =
        incomingKeys.length > 0 &&
        !hasChild &&
        !hasChildren &&
        incomingKeys.every((key) => {
          const value = normalized[key];
          const simple = value === null || typeof value !== "object";
          return simple && value === applied[key];
        });
      if (isNoOp) return widget;

      if (hasChild || hasChildren) {
        delete widget._originalProps.child;
        delete widget._originalProps.children;
        if (hasChildren) delete normalized.child;
        else if (hasChild) delete normalized.children;
      }

      // Merge by patch order: deleting the patched keys first moves them to
      // the end, so an alias patch wins over an earlier spelling of the same
      // domProp instead of losing to the construction-time key order. An
      // explicit null removes the prop (styles/attributes cleared below);
      // child/children keep their own path.
      const merged = { ...widget._originalProps };
      for (const key of incomingKeys) delete merged[key];
      const removedKeys = [];
      for (const key of incomingKeys) {
        if (normalized[key] === null && key !== "child" && key !== "children") {
          removedKeys.push(key);
        } else {
          merged[key] = normalized[key];
        }
      }
      widget._originalProps = merged;
      // Implicit animateOpacity/animateScale: start before the new
      // styles land, then the normal apply writes the target and the rAF
      // loop takes over with the interpolation.
      applyImplicitAnimations(widget, widget._appliedProps, merged);

      // Fast path: a patch made only of plain style props owns nothing else,
      // so processing just those keys is the same paint without rewriting
      // every other style. Anything coupled (specials, events, text,
      // removals, children, the background family) keeps the full pass.
      const patchKeys = Object.keys(normalized);
      const plainPatch =
        removedKeys.length === 0 &&
        !hasChild &&
        !hasChildren &&
        patchKeys.length > 0 &&
        patchKeys.every((key) => {
          const def = getPropDefinition(key, { widgetName: widget._widgetName });
          return def && def.type === "style" && !COUPLED_STYLE_PROPS.has(def.prop);
        });
      const toProcess = plainPatch
        ? Object.fromEntries(patchKeys.map((key) => [key, normalized[key]]))
        : merged;
      const processed = processProps(toProcess, finalTag, widgetName);
      assignProps(widget, processed);
      const claimed = claimedTargets(merged, widget._widgetName);
      for (const key of removedKeys) clearRemovedProp(widget, key, claimed);
      widget._appliedProps = { ...merged };
      for (const key of removedKeys) delete widget._appliedProps[key];
      // Only the incoming keys can introduce a new binding; the ones present at
      // construction were registered then.
      bindReactiveProps(
        widget,
        normalized,
        options && options.keepBindings instanceof Set ? options.keepBindings : null,
      );
      stackPosition(widget, merged);
      watchElementResize(widget, merged);

      if (hasChild || hasChildren) {
        // The old content comes out first, but it is kept: if attaching the new
        // content throws, the widget goes back to what it had instead of being
        // left empty.
        const previous = takePropChildren(widget);
        try {
          if (hasChild) addChildren(widget, newProps.child);
          if (hasChildren) addChildren(widget, newProps.children);
        } catch (error) {
          addChildren(widget, previous);
          throw error;
        }
      } else if (hadFailure) {
        // The build failed before the children were attached, so this update is
        // the retry: they go in now.
        if (merged.child !== undefined) addChildren(widget, merged.child);
        if (merged.children !== undefined) addChildren(widget, merged.children);
      }

      applyEffects(widget);
      watchResponsiveProps(widget);

      if (newProps.ref && typeof newProps.ref === "function") {
        newProps.ref(widget);
      }
    } catch (error) {
      // The widget keeps the content it had: a failed refresh is stale, not
      // empty, and the screen must not blank over it.
      const failure = reportFailure(error, { widgetName, phase: "update" });
      widget.setAttribute(FAILURE_ATTR, "update");
      // A widget with nothing in it is a hole; one that says it failed is not.
      if (!widget.firstChild) {
        paintFailure(widget, failure, { widgetName, phase: "update" });
      }
    } finally {
      updateDepth--;
      widget._updateDepth = updateDepth;
    }

    return widget;
  };

  /**
   * Returns a shallow copy of the widget's current stored props.
   *
   * @returns {Object} Copy of `_originalProps`.
   */
  // What the screen has, not the live handles that produced it: a reactive
  // prop resolves to its current value (the function stays in _originalProps
  // for the binding to keep working). Handlers are values of their own and are
  // returned as they are.
  widget.getProps = () => {
    const props = { ...widget._originalProps };
    for (const key of Object.keys(props)) {
      if (isReactive(props[key])) props[key] = resolveReactive(props[key]);
    }
    return props;
  };

  // ============================================================
  // 6. REACTIVITY
  // ============================================================
  makeReactive(widget, (changedProps) => {
    widget.update(changedProps);
  });

  return widget;
}

export default WidgetFactory;
