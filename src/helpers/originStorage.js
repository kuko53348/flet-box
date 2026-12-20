/**
 * originStorage.js - Who owns a key in localStorage / sessionStorage.
 *
 * `clearAllData()` and `clearAllSession()` are documented as "delete all data",
 * and they were implemented as `storage.clear()`: that is the whole origin, so
 * the framework's own preferences (theme, accent, contrast, shell UI) and the
 * HMR snapshot went with the app's data. A "reset progress" button turned the
 * app back to the boot theme.
 *
 * The framework's keys are the `fletbox-*` preferences and the
 * `__fletbox*` internal snapshots; everything else in the storage belongs to
 * the app and is what a clear should remove.
 *
 * This module imports nothing on purpose: it is a pure helper over a Storage
 * object, callable from any layer.
 */

/**
 * Whether a storage key belongs to the framework rather than to the app.
 *
 * @param {string|null} key - A key read from localStorage/sessionStorage.
 * @returns {boolean}
 */
export const isFrameworkStorageKey = (key) =>
  typeof key === "string" &&
  (key.startsWith("fletbox-") || key.startsWith("__fletbox"));

/**
 * Removes every app-owned key from a Storage object, keeping the framework's.
 *
 * Keys are collected before anything is removed: `removeItem` reindexes the
 * live `storage.length` being walked.
 *
 * @param {Storage} storage - `localStorage` or `sessionStorage`.
 * @returns {string[]} The keys that were removed.
 */
export const clearAppStorage = (storage) => {
  const appKeys = [];
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (key !== null && !isFrameworkStorageKey(key)) appKeys.push(key);
  }
  appKeys.forEach((key) => storage.removeItem(key));
  return appKeys;
};
