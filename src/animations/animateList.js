// src/animations/animateList.js
import { AnimatedBox } from "./AnimatedBox.js";

/**
 * The items the list currently owns, remembered on its container.
 *
 * @param {HTMLElement} container
 * @returns {Map<HTMLElement, true>}
 */
const ownedItems = (container) =>
  container._fbAnimatedItems || (container._fbAnimatedItems = new Map());

/**
 * Animates a list into its next shape: new items enter, gone items exit (and
 * are removed when the exit ends), and kept items are put back in the order
 * the caller asked for.
 *
 * The list owns its container: every direct child is one of the items, and an
 * item's identity (the node itself) is its key. The presets are the ones
 * `AnimatedBox` knows, and reduced motion collapses them to one frame.
 *
 * @param {HTMLElement} container - The element that holds the items.
 * @param {Array<HTMLElement>} items - The items in their new order.
 * @param {Object} [options]
 * @param {string|null} [options.enter=null] - Preset played on an item that just appeared.
 * @param {string|null} [options.exit=null] - Preset played on an item that is leaving;
 *   without it the item is removed at once.
 * @param {boolean} [options.move=true] - Reorder the kept items in the DOM.
 * @returns {Promise<Array<HTMLElement>>} Resolves with the items that exited,
 *   once their exit animation ended.
 */
export const animateList = (container, items = [], options = {}) => {
  if (!container) return Promise.resolve([]);
  const { enter = null, exit = null, move = true } = options;
  const next = (items || []).filter(Boolean);
  const previous = ownedItems(container);
  const nextSet = new Set(next);
  const exits = [];

  // Gone first: an exiting item keeps its slot until its exit ends, which is
  // what lets the entrance of a neighbour start where it still is.
  previous.forEach((_, item) => {
    if (nextSet.has(item)) return;
    previous.delete(item);
    if (!exit) {
      item.remove();
      return;
    }
    exits.push(
      new Promise((resolve) => {
        AnimatedBox({
          preset: exit,
          leaving: true,
          child: item,
          onComplete: () => {
            item.remove();
            resolve(item);
          },
        });
      }),
    );
  });

  next.forEach((item, index) => {
    const isNew = !previous.has(item);
    previous.set(item, true);
    if (isNew) {
      container.appendChild(item);
      if (enter) AnimatedBox({ preset: enter, child: item });
    }
    // Keep the DOM order the caller asked for. An exiting item may still be in
    // front of this one, so the cursor is the item's own index, not a counter.
    if (move && container.children[index] !== item) {
      container.insertBefore(item, container.children[index] || null);
    }
  });

  return Promise.all(exits);
};

export default animateList;
