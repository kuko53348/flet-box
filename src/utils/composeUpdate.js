/**
 * @file composeUpdate.js
 * @description
 * Composes a widget's own prop-application logic with the factory's reactive
 * `update` instead of overwriting it.
 *
 * Widgets such as Accordion, Slider and Dropdown keep widget state (currentValue,
 * currentOptions, …) in a closure and need a bespoke `update` to apply it. The
 * naive implementation `container.update = update` destroys the factory's update,
 * which re-applies styles, events, effects and children — so generic calls like
 * `slider.update({ opacity: .5 })` silently stopped working.
 *
 * `composeUpdate` splits every `update(newProps)` call in two:
 *  - keys owned by the widget (the `widgetPropKeys` set) → `applyWidgetProps`
 *  - everything else → the factory's original `update`
 *
 * Widget-owned keys are also stripped from `_originalProps`, because the factory
 * merges them back on every update: a stale construction-time value (say
 * `border: "1px solid red"`) would be re-applied as a style and silently clobber
 * a later widget-level change of the same prop.
 *
 * @module composeUpdate
 */

/**
 * Wires `container.update` so widget props and factory props coexist.
 *
 * @param {HTMLElement} container - The widget root returned by `WidgetFactory`.
 * @param {Iterable<string>} widgetPropKeys - Prop names owned by the widget.
 *   These are routed to `applyWidgetProps` and never reach the factory.
 * @param {function(Object): void} applyWidgetProps - The widget's own prop
 *   application logic. It receives only widget-owned keys and may ignore keys it
 *   does not handle (preserving each widget's existing behavior).
 * @returns {HTMLElement} The same container, for chaining.
 */
import {
  isReactive,
  reactiveKeyOf,
  resolveReactive,
} from "../widget-factory/reactiveValue.js";
import { registerWidget, releaseWidgetBinding } from "../tools/useState.js";

export function composeUpdate(container, widgetPropKeys, applyWidgetProps) {
  const widgetKeys = new Set(widgetPropKeys);
  const factoryUpdate = container.update;

  // Live values (i18n, derived) bound to a widget-owned key: same contract as
  // the factory's bindReactiveProps, kept here because these keys never reach
  // the factory.
  const releaseLiveBinding = (key) => {
    const stops = container._fbLiveStops;
    const entry = stops && stops.get(key);
    if (!entry) return;
    try {
      entry.stop();
    } catch {
      // A listener that already detached is fine.
    }
    stops.delete(key);
  };
  const bindLiveValue = (key, value) => {
    releaseWidgetBinding(container, key);
    releaseLiveBinding(key);
    const stops = container._fbLiveStops || (container._fbLiveStops = new Map());
    const stop = value._subscribe(() => {
      container.update(
        { [key]: resolveReactive(value) },
        { keepBindings: new Set([key]) },
      );
    });
    stops.set(key, { value, stop });
    if (!container._fbLiveUnmount) {
      container._fbLiveUnmount = true;
      container.onUnmount(() => {
        for (const name of [...(container._fbLiveStops?.keys() || [])]) {
          releaseLiveBinding(name);
        }
      });
    }
  };

  // The factory re-processes `_originalProps` on every update; widget-owned keys
  // must not live there or they would be re-applied as styles/attributes from
  // their construction-time values.
  if (container._originalProps) {
    for (const key of widgetKeys) delete container._originalProps[key];
  }

  container.update = (newProps = {}, options = null) => {
    const keep =
      options && options.keepBindings instanceof Set ? options.keepBindings : null;
    const widgetProps = {};
    const factoryProps = {};
    const stateBindings = [];
    const liveBindings = [];
    const plainKeys = [];
    let hasWidgetProps = false;
    let hasFactoryProps = false;
    for (const key in newProps) {
      if (!Object.prototype.hasOwnProperty.call(newProps, key)) continue;
      if (widgetKeys.has(key)) {
        const value = newProps[key];
        hasWidgetProps = true;
        if (isReactive(value)) {
          // A reactive prop handed to a widget-owned key (adoption after a
          // re-render): resolve it for the handler and keep the subscription,
          // exactly as the factory does for ordinary props.
          widgetProps[key] = resolveReactive(value);
          const stateKey = reactiveKeyOf(value);
          if (stateKey) stateBindings.push([key, stateKey]);
          else if (typeof value._subscribe === "function") liveBindings.push([key, value]);
        } else {
          widgetProps[key] = value;
          plainKeys.push(key);
        }
      } else {
        factoryProps[key] = newProps[key];
        hasFactoryProps = true;
      }
    }

    // Do not call the widget's own handler when none of its keys came in:
    // it used to run on every internal root.update and a handler that repaints
    // unconditionally recursed.
    if (hasWidgetProps) applyWidgetProps(widgetProps);
    for (const key of plainKeys) {
      if (keep && keep.has(key)) continue;
      releaseWidgetBinding(container, key);
      releaseLiveBinding(key);
    }
    for (const [key, stateKey] of stateBindings) {
      releaseLiveBinding(key);
      registerWidget(stateKey, container, key);
    }
    for (const [key, value] of liveBindings) bindLiveValue(key, value);
    if (hasFactoryProps) factoryUpdate(factoryProps, options);

    return container;
  };

  return container;
}

export default composeUpdate;
