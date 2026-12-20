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

/**
 * Read a picked `File` as text (JSON, CSV, Markdown…).
 *
 * A missing file rejects instead of hanging: a promise nobody settles is the
 * usual shape of a hand-written FileReader.
 *
 * @param {File|Blob} file
 * @returns {Promise<string>}
 */
export const readFileAsText = (file) =>
  new Promise((resolve, reject) => {
    if (!file || typeof FileReader === "undefined") {
      reject(new Error("readFileAsText: a File is required in a browser"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error || new Error("readFileAsText failed"));
    reader.readAsText(file);
  });
