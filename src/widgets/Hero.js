/**
 * @file Hero.js
 * @description A shared-element transition: a box that can fly to another one.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";

/** The reader asked for less motion: the flight becomes a cut. */
const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A hero box.
 *
 * The element is a plain wrapper tagged with `data-hero`, and `flyTo(target)`
 * animates a clone from its box to the target's box (both ends hidden while it
 * flies, everything restored when it lands). It is the primitive a route
 * transition composes: same `tag` on both screens, `flyTo` across the change.
 * Positions come from measured rectangles, so the wrapper is expected to be
 * laid out already.
 *
 * @param {Object} [props]
 * @param {string} [props.tag] - Identity shared by the two ends (recorded as `data-hero`).
 * @param {HTMLElement} [props.child]
 * @param {number} [props.duration=300] - Flight time in ms; 0 cuts.
 * @param {string} [props.curve="ease"] - CSS easing of the flight.
 * @returns {HTMLElement} The wrapper, with `flyTo(target, options)` returning a promise.
 */
export const Hero = (props = {}) => {
  const { tag, child, duration = 300, curve = "ease", ...rest } = props;
  let flightDuration = Math.max(0, Number(duration) || 0);
  let flightCurve = curve;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "Hero",
    ...rest,
  });
  root.setAttribute("data-hero", String(tag ?? ""));
  if (child) root.appendChild(child);

  root.flyTo = (target, options = {}) =>
    new Promise((resolve) => {
      if (!target || typeof target.getBoundingClientRect !== "function") {
        resolve();
        return;
      }
      const from = root.getBoundingClientRect();
      const to = target.getBoundingClientRect();
      const ms = options.duration !== undefined ? Math.max(0, Number(options.duration) || 0) : flightDuration;
      const ease = options.curve ?? flightCurve;

      const settle = () => {
        root.style.visibility = "";
        target.style.visibility = "";
        resolve();
      };

      if (prefersReducedMotion() || ms === 0 || !from.width || !from.height) {
        settle();
        return;
      }

      const flying = root.cloneNode(true);
      flying.removeAttribute("id");
      flying.setAttribute("data-hero-flight", "1");
      flying.setAttribute("aria-hidden", "true");
      // Measured geometry: real pixels from two rectangles, not a design size.
      Object.assign(flying.style, {
        position: "fixed",
        margin: "0",
        zIndex: "10000",
        pointerEvents: "none",
        overflow: "hidden",
        left: `${from.left}px`,
        top: `${from.top}px`,
        width: `${from.width}px`,
        height: `${from.height}px`,
        transition: "none",
      });
      document.body.appendChild(flying);
      // Keep the browser from folding the first box into the last one.
      void flying.getBoundingClientRect();

      flying.style.transition = `left ${ms}ms ${ease}, top ${ms}ms ${ease}, width ${ms}ms ${ease}, height ${ms}ms ${ease}, opacity ${ms}ms ${ease}`;
      flying.style.left = `${to.left}px`;
      flying.style.top = `${to.top}px`;
      flying.style.width = `${to.width}px`;
      flying.style.height = `${to.height}px`;

      root.style.visibility = "hidden";
      target.style.visibility = "hidden";

      let done = false;
      let timer = 0;
      const finish = () => {
        if (done) return;
        done = true;
        if (timer) clearTimeout(timer);
        flying.remove();
        settle();
      };
      flying.addEventListener("transitionend", finish, { once: true });
      timer = setTimeout(finish, ms + 80);
    });

  composeUpdate(root, ["duration", "curve"], (next) => {
    if (next.duration !== undefined) flightDuration = Math.max(0, Number(next.duration) || 0);
    if (next.curve !== undefined) flightCurve = next.curve;
  });

  return root;
};

export default Hero;
