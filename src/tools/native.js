/**
 * @file native.js
 * @description One shape for a Capacitor plugin's answers, so a caller does
 * not write the web/Android difference again.
 */

/**
 * A listener handle as a plain function.
 *
 * A plugin answers with a function, with an object carrying remove() (Android
 * answers synchronously that way), or with nothing. The returned function is
 * always callable and idempotent from the caller's side.
 *
 * @param {{ remove?: Function }|Function|null|undefined} handle
 * @returns {() => void}
 */
export const normalizePluginHandle = (handle) => {
  if (typeof handle === "function") return handle;
  if (handle && typeof handle.remove === "function") return () => handle.remove();
  return () => {};
};

/**
 * Calls one plugin method and reports what happened instead of throwing.
 *
 * @param {Object|null} plugin - The Capacitor plugin object.
 * @param {string} method
 * @param {...any} args
 * @returns {Promise<{ ok: boolean, value?: any, error?: Error, unsupported?: boolean }>}
 *   ok with the value, ok false with the error it threw, or ok false and
 *   unsupported when the plugin has no such method (the web has no native API).
 */
export const callPlugin = async (plugin, method, ...args) => {
  const fn = plugin ? plugin[method] : null;
  if (typeof fn !== "function") return { ok: false, unsupported: true };
  try {
    return { ok: true, value: await fn.apply(plugin, args) };
  } catch (error) {
    return { ok: false, error };
  }
};
