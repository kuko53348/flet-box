// src/animations/Reveal.js
import { WidgetFactory } from "../widget-factory/index.js";
import { AnimatedBox } from "./AnimatedBox.js";
import { prefersReducedMotion } from "./motion.js";
import { observeIntersection } from "../tools/intersection.js";

/**
 * Plays an entrance when its content scrolls into view.
 *
 * A wrapper with one `IntersectionObserver`: the first intersection runs the
 * preset on the child (once by default) and then disconnects, and the observer
 * is released on unmount. With no observer available, or when the reader asked
 * for reduced motion, the content is simply there.
 *
 * @param {Object} [props]
 * @param {HTMLElement} [props.child] - The content to reveal.
 * @param {string} [props.onEnter="fadeInUp"] - Preset played on the child (see `AnimatedBox`).
 * @param {number} [props.threshold=0.2] - Share of the wrapper that must be visible.
 * @param {string} [props.rootMargin="0px"] - Observer margin around the viewport.
 * @param {boolean} [props.once=true] - Reveal only the first time it becomes visible.
 * @returns {HTMLElement} The wrapper.
 */
export const Reveal = (props = {}) => {
  const {
    child,
    onEnter = "fadeInUp",
    threshold = 0.2,
    rootMargin = "0px",
    once = true,
    ...rest
  } = props;

  const container = WidgetFactory({
    tag: "div",
    widgetName: "Reveal",
    ...rest,
  });
  if (child) container.appendChild(child);

  // No observer, or the reader asked for no motion: the content is simply there.
  if (typeof IntersectionObserver === "undefined" || prefersReducedMotion()) {
    return container;
  }

  let revealed = false;
  let stopObserving = null;
  // The shared helper: the observer, its options and its teardown live in one
  // place, and Reveal only decides what to do when the entry arrives.
  stopObserving = observeIntersection(
    container,
    (entry) => {
      if (!entry.isIntersecting) return;
      if (revealed && once) return;
      revealed = true;
      if (child) AnimatedBox({ preset: onEnter, child });
      // Disconnect is idempotent: the unmount below calls it again.
      if (once && stopObserving) stopObserving();
    },
    { threshold, rootMargin },
  );
  // A disconnected observer would keep the wrapper (and its child) reachable.
  container.onUnmount(() => {
    if (stopObserving) stopObserving();
  });
  return container;
};

export default Reveal;
