/**
 * @file AnimatedSwitcher.js
 * @description One slot that crossfades to new content instead of replacing it
 * in place.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { animateAsync, stopAnimation } from "../animations/animate.js";

/**
 * A single-content container that fades the old content out before showing the
 * new one.
 *
 * `content` is the switcher's own slot (it is one of the widgets that own that
 * name), so `update({ content })` routes here instead of through the engine's
 * child handling and can animate. `switchTo()` is the same path as a method.
 * A second swap during the first wins: the older one stops at its next await.
 *
 * @param {Object} [props]
 * @param {HTMLElement} [props.content] - What is shown.
 * @param {number} [props.duration=200] - Total fade time in milliseconds (half out, half in).
 * @returns {HTMLElement} The root, with `switchTo(next)`.
 */
export const AnimatedSwitcher = (props = {}) => {
  const { content, duration = 200, ...rest } = props;

  let current = content || null;
  let generation = 0;
  const half = Math.max(0, Number(duration) / 2) || 0;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "AnimatedSwitcher",
    ...rest,
  });
  if (current) root.appendChild(current);

  const switchTo = async (next) => {
    if (!next || next === current) return;
    const token = ++generation;
    const previous = current;
    // `from` is read from the widget: a swap that interrupts another one
    // continues from where the opacity actually is, instead of jumping to 1.
    await animateAsync(root, "opacity", undefined, 0, half, "easeIn");
    if (token !== generation) return;
    if (previous && previous.parentNode === root) root.removeChild(previous);
    current = next;
    root.appendChild(next);
    await animateAsync(root, "opacity", undefined, 1, half, "easeOut");
  };

  root.switchTo = switchTo;
  root.getContent = () => current;

  composeUpdate(root, ["content"], (next) => {
    if (next.content !== undefined) switchTo(next.content);
  });

  root.onUnmount(() => stopAnimation(root, "opacity"));

  return root;
};

export default AnimatedSwitcher;
