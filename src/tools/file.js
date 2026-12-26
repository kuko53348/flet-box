/**
 * @file file.js
 * @description Saving what an app generated: one named file, through the
 *   native filesystem when the app runs in Capacitor, the File System Access
 *   picker when asked for, and the browser download otherwise.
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

// ---------------------------------------------------------------------------
// Saving a generated file: native filesystem -> picker -> browser download
// ---------------------------------------------------------------------------

/** Files saved during this session, by name (the sandbox listing). */
const savedFiles = new Map();
const savedBytes = new Map();

/** The Capacitor Filesystem plugin, when the app runs in a Capacitor shell. */
const filesystemPlugin = () => globalThis.Capacitor?.Plugins?.Filesystem ?? null;

/** Any accepted content as raw bytes. */
const toBytes = async (content) => {
  if (content instanceof Uint8Array) return content.slice();
  if (content instanceof ArrayBuffer) return new Uint8Array(content);
  if (ArrayBuffer.isView(content)) {
    return new Uint8Array(content.buffer, content.byteOffset, content.byteLength).slice();
  }
  if (typeof Blob !== "undefined" && content instanceof Blob) {
    return new Uint8Array(await content.arrayBuffer());
  }
  return new TextEncoder().encode(String(content ?? ""));
};

/** Bytes to base64, in chunks so a large image cannot blow the call stack. */
const toBase64 = (bytes) => {
  const CHUNK = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
  }
  return typeof btoa === "function" ? btoa(binary) : Buffer.from(binary, "binary").toString("base64");
};

/** Base64 back to bytes (Capacitor's binary read answer). */
const fromBase64 = (text) => {
  if (typeof atob === "function") {
    const binary = atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }
  return new Uint8Array(Buffer.from(text, "base64"));
};

/**
 * Save a generated file and report where it went.
 *
 * The order is the one a device can honour: the Capacitor Filesystem plugin
 * when present (the bytes go to the app's documents directory and the file is
 * indexed for `listSavedFiles()`/`readSavedFile()`), then the File System
 * Access picker when `picker: true` and the browser has one, then the browser
 * download. A plain web page therefore behaves exactly like `downloadFile()`
 * and is not listed in the native sandbox, because the page never receives the
 * file back.
 *
 * @param {string} name - File name, extension included.
 * @param {string|Blob|ArrayBuffer|Uint8Array} content
 * @param {Object} [options]
 * @param {string} [options.type="text/plain;charset=utf-8"] - MIME type when content is not a Blob.
 * @param {boolean} [options.native=true] - Use the Capacitor Filesystem plugin when present.
 * @param {string} [options.directory="DOCUMENTS"] - Capacitor Directory value for the native write.
 * @param {boolean} [options.picker=false] - Offer `showSaveFilePicker()` before falling back to download.
 * @returns {Promise<{ok: boolean, method: "native"|"picker"|"download"|"none", name: string, path: string|null, directory: string|null, uri: string|null, size: number, type: string, savedAt: number, error?: any}>}
 */
export const saveFile = async (name, content, options = {}) => {
  const fileName = String(name || "download");
  const {
    type = "text/plain;charset=utf-8",
    native = true,
    directory = "DOCUMENTS",
    picker = false,
  } = options;
  const bytes = await toBytes(content);
  const savedAt = Date.now();
  const base = {
    name: fileName,
    path: null,
    directory: null,
    uri: null,
    size: bytes.length,
    type,
    savedAt,
  };

  const plugin = native ? filesystemPlugin() : null;
  if (plugin && typeof plugin.writeFile === "function") {
    const answer = await plugin.writeFile({
      path: fileName,
      data: toBase64(bytes),
      directory,
    });
    const record = {
      ...base,
      path: fileName,
      directory,
      uri: (answer && answer.uri) || null,
      method: "native",
    };
    savedFiles.set(fileName, record);
    savedBytes.set(fileName, bytes);
    return { ok: true, ...record };
  }

  if (picker && typeof globalThis.showSaveFilePicker === "function") {
    try {
      const handle = await globalThis.showSaveFilePicker({ suggestedName: fileName });
      const writable = await handle.createWritable();
      await writable.write(bytes);
      await writable.close();
      const pickedName = handle.name || fileName;
      const record = { ...base, name: pickedName, path: pickedName, method: "picker" };
      savedFiles.set(pickedName, record);
      savedBytes.set(pickedName, bytes);
      return { ok: true, ...record };
    } catch (error) {
      if (error && (error.name === "AbortError" || error.name === "SecurityError")) {
        return { ok: false, ...base, method: "picker", error };
      }
      // A picker that cannot open falls through to the download.
    }
  }

  if (typeof document !== "undefined") {
    const payload =
      typeof Blob !== "undefined" && content instanceof Blob ? content : new Blob([bytes], { type });
    const delivered = downloadFile(fileName, payload, { type });
    return { ok: delivered, ...base, method: "download" };
  }

  return { ok: false, ...base, method: "none" };
};

/**
 * List the files this session saved through `saveFile()` on the native or
 * picker path, newest last. A browser download is not listed: the page cannot
 * read it back.
 *
 * @returns {Array<{name: string, path: string|null, directory: string|null, uri: string|null, size: number, type: string, method: string, savedAt: number}>}
 */
export const listSavedFiles = () =>
  [...savedFiles.values()].map((record) => ({ ...record }));

/**
 * Read back a file saved by `saveFile()`.
 *
 * Inside Capacitor it asks the Filesystem plugin for the bytes again, which is
 * the only honest answer about what landed on disk; the in-memory copy is the
 * fallback when the plugin cannot read. Rejects with a clear message when the
 * name is not in the sandbox.
 *
 * @param {string} name
 * @returns {Promise<Uint8Array>}
 */
export const readSavedFile = async (name) => {
  const key = String(name);
  const record = savedFiles.get(key);
  if (!record) throw new Error(`saveFile: "${key}" is not in the saved-files sandbox`);

  const plugin = record.method === "native" ? filesystemPlugin() : null;
  if (plugin && typeof plugin.readFile === "function") {
    const answer = await plugin.readFile({ path: record.path, directory: record.directory });
    const data = answer && answer.data;
    if (typeof data === "string") return fromBase64(data);
    if (typeof Blob !== "undefined" && data instanceof Blob) return new Uint8Array(await data.arrayBuffer());
    if (data instanceof ArrayBuffer) return new Uint8Array(data);
    if (data instanceof Uint8Array) return data.slice();
  }

  const cached = savedBytes.get(key);
  if (!cached) throw new Error(`saveFile: "${key}" has no stored bytes`);
  return cached.slice();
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
