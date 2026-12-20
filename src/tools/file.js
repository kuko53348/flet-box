/**
 * @file file.js
 * @description Saving what an app generated: one blob, one named link.
 */

/**
 * Download a piece of content as a file.
 *
 * A Blob is taken as-is (its own type wins); anything else is wrapped in one
 * with the given type. The link is clicked and removed in the same call, and
 * the object URL is revoked on the next tick, once the browser took it.
 *
 * @param {string} name - File name, extension included.
 * @param {string|Blob|ArrayBuffer|Uint8Array} content
 * @param {Object} [options]
 * @param {string} [options.type="text/plain;charset=utf-8"] - MIME type of the blob.
 * @returns {boolean} false when there is no document (a Node host).
 */
export const downloadFile = (name, content, { type = "text/plain;charset=utf-8" } = {}) => {
  if (typeof document === "undefined") return false;
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = String(name || "download");
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  // The browser reads the URL on the click; revoking later frees the blob.
  setTimeout(() => URL.revokeObjectURL(url), 0);
  return true;
};
