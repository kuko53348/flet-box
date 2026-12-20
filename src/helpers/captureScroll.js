/**
 * @file captureScroll.js
 * @description Records the scroll offset of every id-ed scroll container in a
 * tree, so a rebuild does not send every drawer and panel back to the top.
 */

/**
 * Containers without an id cannot be matched after the rebuild and are
 * skipped; the window scroll is recorded separately.
 *
 * The overflow test comes before the computed style on purpose: reading
 * `scrollHeight`/`clientHeight` forces one layout for the whole walk, while
 * `getComputedStyle` costs per element, and only the boxes that actually
 * overflow can be scroll containers worth recording.
 *
 * @param {HTMLElement} treeRoot - Root of the tree about to be discarded.
 * @returns {{ tops: Map<string, number>, windowTop: number }}
 */
export const captureScroll = (treeRoot) => {
  const tops = new Map();
  let windowTop = 0;
  if (typeof document !== "undefined") {
    try {
      windowTop = document.scrollingElement?.scrollTop || 0;
    } catch (_) {
      windowTop = 0;
    }
  }
  if (!treeRoot || typeof treeRoot.querySelectorAll !== "function") return { tops, windowTop };
  for (const el of treeRoot.querySelectorAll("[id]")) {
    // Not overflowing means not scrolling, whatever its overflow says.
    if (el.scrollHeight <= el.clientHeight) continue;
    const style = getComputedStyle(el);
    if (style.overflowY === "auto" || style.overflowY === "scroll") {
      tops.set(el.id, el.scrollTop);
    }
  }
  return { tops, windowTop };
};
