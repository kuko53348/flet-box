/**
 * @file keepAlive.js
 * @description The screens a keepAlive route keeps mounted, held outside any
 * one Scaffold so a full app rebuild does not lose them.
 */

/** path -> element */
const screens = new Map();

// True only while runApp is tearing down and rebuilding a tree. A kept screen
// that leaves the DOM inside that window is coming back; one that leaves
// outside it belongs to a shell that is gone.
let rebuilding = false;

export const beginKeptRebuild = () => {
  rebuilding = true;
};

export const endKeptRebuild = () => {
  rebuilding = false;
};

export const isKeptRebuild = () => rebuilding;

/** The kept element for a path, if any. */
export const keptScreen = (path) => screens.get(path) ?? null;

/** Remembers an element as the kept screen of a path. */
export const keepScreen = (path, element) => {
  if (path && element) screens.set(path, element);
};

/** Every kept element (the ones the shell must not clean up). */
export const keptScreens = () => [...screens.values()];

/**
 * Takes every kept screen out of the tree that is about to be torn down.
 *
 * runApp calls this before teardownTree (which runs the _cleanup of the whole
 * subtree for good). The new tree re-appends them in the same synchronous
 * render, before the lifecycle prune timers fire, and a quick reparent is the
 * pattern the lifecycle already supports.
 */
export const detachKeptScreens = () => {
  for (const [path, element] of [...screens]) {
    if (!element || typeof element.remove !== "function") {
      screens.delete(path);
      continue;
    }
    if (element.parentNode) element.remove();
  }
};

/** Every identity the cache holds (`path:/x`, `key:x`). */
export const keptIdentities = () => [...screens.keys()];

/** Forgets one kept screen by its identity (`path:/x` or `key:x`). */
export const dropKeptScreen = (identity) => screens.delete(identity);

/** Forgets every kept screen (app destroy). */
export const clearKeptScreens = () => screens.clear();

/**
 * Drops the entries that are no longer in the document.
 *
 * A kept screen from a shell that was removed for good is dead: it must not be
 * handed to the next shell. runApp prunes before it detaches, so the screens of
 * the tree being rebuilt (still connected) survive.
 */
export const pruneKeptScreens = () => {
  for (const [path, element] of [...screens]) {
    if (!element || !element.isConnected) screens.delete(path);
  }
};
