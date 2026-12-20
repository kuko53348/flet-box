// src/tools/media.js
// The device's media, scannable and filterable. One API, one implementation
// per platform: inside a Capacitor shell a `MediaLibrary` plugin does the
// reading (MediaStore on Android, Music/Photos on iOS — written into an app
// by `flet-box native media-library`); in a browser there is no bridge and no
// silent scan, so the web branch reads the files the user hands it (a picker,
// a directory handle, a chosen folder walked recursively). This module gives
// every answer one shape, one URL and one filter. With no bridge and nothing
// handed over, the scan resolves to [].

/**
 * One media entry. `uri` is the native address and `url` is what a media
 * element can play on this platform (`convertFileSrc` turns a `content://`
 * URI into the WebView's own server path).
 *
 * @typedef {Object} MediaItem
 * @property {string} id - Stable id, `audio:123` from MediaStore.
 * @property {'audio'|'video'|'image'|'file'} type
 * @property {string} title
 * @property {string} artist
 * @property {string} album
 * @property {number|null} duration - Seconds; null when the source has none.
 * @property {number} size - Bytes.
 * @property {string} mimeType
 * @property {string} fileName
 * @property {string} uri
 * @property {string} url
 * @property {number|null} addedAt - Milliseconds since the epoch.
 */

/**
 * @typedef {Object} MediaFilterOptions
 * @property {'audio'|'video'|'image'|'all'} [type='audio'] - What the scan
 *   reads; `filterMedia` matches it against each item.
 * @property {string} [query] - Case-insensitive text over title, artist, album.
 * @property {string|string[]} [ext] - Extension(s) without the dot.
 * @property {number} [minDuration] - Seconds.
 * @property {number} [maxDuration] - Seconds.
 * @property {number} [minSize] - Bytes.
 * @property {number} [maxSize] - Bytes.
 * @property {'title'|'artist'|'album'|'duration'|'size'|'added'} [sort]
 * @property {boolean} [desc=false] - Reverse the sort order.
 * @property {number} [limit] - Keep at most this many results.
 * @property {File[]} [files] - Web only: files already chosen (e.g. from a
 *   picker), scanned instead of the device library. No artist/album/duration
 *   is known for them; the title comes from the file name.
 * @property {FileSystemDirectoryHandle} [directory] - Web only: a directory
 *   handle from `showDirectoryPicker()`, walked recursively for files.
 * @property {boolean} [pickDirectory=false] - Web only: open the directory
 *   picker and scan the folder chosen. Only where the browser offers it
 *   (Chromium); cancelling resolves to [].
 */

/** The native bridge, when the app runs inside Capacitor. */
import { callPlugin } from "./native.js";

const bridge = () => globalThis.Capacitor?.Plugins?.MediaLibrary ?? null;

const TYPE_HEADS = new Set(["audio", "video", "image"]);

/** The media type, from the plugin's own field or from the MIME head. */
const typeOf = (item) => {
  const declared = String(item.type || "").toLowerCase();
  if (TYPE_HEADS.has(declared)) return declared;
  const head = String(item.mimeType || "").toLowerCase().split("/")[0];
  return TYPE_HEADS.has(head) ? head : "file";
};

/** The file extension, lowercased and without the dot. */
const extensionOf = (item) => {
  const name = String(item.fileName || item.name || item.uri || "");
  const match = /\.([a-z0-9]+)(?:[?#]|$)/i.exec(name);
  return match ? match[1].toLowerCase() : "";
};

/** A media element's URL for a native URI, untouched outside Capacitor. */
const playableUrl = (uri) => {
  const convert = globalThis.Capacitor?.convertFileSrc;
  return typeof convert === "function" && uri ? convert(uri) : uri;
};

/** The plugin's row -> MediaItem: every field present, every number sane. */
const normalize = (raw) => {
  if (!raw) return null;
  const uri = String(raw.uri || "");
  const fileName = String(raw.fileName || raw.name || "");
  const duration = Number(raw.duration);
  const size = Number(raw.size);
  const addedAt = Number(raw.addedAt);
  const title = String(raw.title || fileName.replace(/\.[a-z0-9]{2,5}$/i, "") || uri);
  return {
    id: String(raw.id || uri || title),
    type: typeOf(raw),
    title,
    artist: String(raw.artist || ""),
    album: String(raw.album || ""),
    duration: Number.isFinite(duration) && duration > 0 ? duration : null,
    size: Number.isFinite(size) && size > 0 ? size : 0,
    mimeType: String(raw.mimeType || ""),
    fileName,
    uri,
    url: playableUrl(uri),
    addedAt: Number.isFinite(addedAt) && addedAt > 0 ? addedAt : null,
  };
};

/** What each sortable field reads; a missing value sorts as zero/empty. */
const SORT_FIELDS = {
  title: (item) => item.title,
  artist: (item) => item.artist,
  album: (item) => item.album,
  duration: (item) => item.duration ?? 0,
  size: (item) => item.size,
  added: (item) => item.addedAt ?? 0,
};

/**
 * Narrows a media list: type, text, extension, duration, size, order and
 * limit. Pure, so it also filters anything shaped like a MediaItem (the
 * `File` objects a picker returns, once normalized).
 *
 * @param {MediaItem[]} items
 * @param {MediaFilterOptions} [options]
 * @returns {MediaItem[]}
 */
export const filterMedia = (items, options = {}) => {
  const list = (Array.isArray(items) ? items : []).filter(Boolean);
  const type = options.type && options.type !== "all" ? options.type : null;
  const query = String(options.query || "").trim().toLowerCase();
  const extensions = options.ext == null
    ? null
    : (Array.isArray(options.ext) ? options.ext : String(options.ext).split(","))
      .map((ext) => String(ext).trim().replace(/^\./, "").toLowerCase())
      .filter(Boolean);
  const minDuration = Number(options.minDuration);
  const maxDuration = Number(options.maxDuration);
  const minSize = Number(options.minSize);
  const maxSize = Number(options.maxSize);
  const hasMinDuration = Number.isFinite(minDuration) && minDuration > 0;
  const hasMaxDuration = Number.isFinite(maxDuration) && maxDuration > 0;
  const hasMinSize = Number.isFinite(minSize) && minSize > 0;
  const hasMaxSize = Number.isFinite(maxSize) && maxSize > 0;

  let result = list.filter((item) => {
    if (type && item.type !== type) return false;
    if (extensions && extensions.length && !extensions.includes(extensionOf(item))) return false;
    if (query) {
      const haystack = `${item.title} ${item.artist} ${item.album}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    // A duration bound only matches an item that reports a duration: an
    // unknown length is not evidence that a track is short.
    if (hasMinDuration && !(item.duration != null && item.duration >= minDuration)) return false;
    if (hasMaxDuration && !(item.duration != null && item.duration <= maxDuration)) return false;
    if (hasMinSize && item.size < minSize) return false;
    if (hasMaxSize && item.size > maxSize) return false;
    return true;
  });

  const field = SORT_FIELDS[options.sort];
  if (field) {
    const direction = options.desc ? -1 : 1;
    result = [...result].sort((a, b) => {
      const left = field(a);
      const right = field(b);
      if (typeof left === "string" || typeof right === "string") {
        return direction * String(left).localeCompare(String(right), undefined, { sensitivity: "base" });
      }
      return direction * (Number(left) - Number(right));
    });
  }

  const limit = Number(options.limit);
  return Number.isFinite(limit) && limit > 0 ? result.slice(0, limit) : result;
};

/** MIME by extension, for files whose picker reported no type (commonly .flac). */
const EXT_MIME = {
  mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", flac: "audio/flac",
  wav: "audio/wav", ogg: "audio/ogg", opus: "audio/ogg",
  mp4: "video/mp4", mov: "video/quicktime", mkv: "video/x-matroska", avi: "video/x-msvideo", webm: "video/webm",
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif",
  webp: "image/webp", heic: "image/heic", avif: "image/avif",
};

/** A chosen File -> the raw shape normalize() already understands. */
const fileToRaw = (file) => {
  const name = String(file.name || "");
  const ext = /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase() || "";
  const url = typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
    ? URL.createObjectURL(file)
    : "";
  return {
    id: `file:${name}:${file.size || 0}:${file.lastModified || 0}`,
    uri: url,
    fileName: name,
    size: file.size || 0,
    mimeType: file.type || EXT_MIME[ext] || "",
    addedAt: file.lastModified || null,
  };
};

/** Every file under a directory handle, depth-first; unreadable entries are skipped. */
const walkDirectory = async(handle, found = [], depth = 0) => {
  if (!handle || typeof handle.values !== "function" || depth > 24) return found;
  for await (const entry of handle.values()) {
    if (entry.kind === "file") {
      try {
        found.push(await entry.getFile());
      } catch {
        // The permission lapsed for this one file; the rest of the folder still scans.
      }
    } else if (entry.kind === "directory") {
      await walkDirectory(entry, found, depth + 1);
    }
  }
  return found;
};

/**
 * The web branch's files: what the caller handed over, or — with
 * `pickDirectory` — the folder the user chooses just now. No bridge and no
 * handover means no files: a browser cannot scan a device it was never shown.
 */
const webFiles = async(options) => {
  if (Array.isArray(options.files)) return options.files.filter(Boolean);
  if (options.directory) return walkDirectory(options.directory);
  if (options.pickDirectory && typeof globalThis.showDirectoryPicker === "function") {
    try {
      return await walkDirectory(await globalThis.showDirectoryPicker());
    } catch {
      return []; // The picker was cancelled or denied.
    }
  }
  return [];
};

/**
 * Reads the media and filters it. Inside a Capacitor shell the `MediaLibrary`
 * plugin asks for the platform permission on the first call; a denial rejects
 * with the plugin's message so the app can explain it. In a browser there is
 * no bridge to ask, so the scan reads what `files`, `directory` or
 * `pickDirectory` hands it — and nothing, when none is given.
 *
 * @param {MediaFilterOptions} [options]
 * @returns {Promise<MediaItem[]>}
 */
export const scanMedia = async(options = {}) => {
  const native = bridge();
  if (native && typeof native.scan === "function") {
    // The shared bridge shape: a throw comes back as a value, and the
    // rejection contract of this function is preserved below.
    const answer = await callPlugin(native, "scan", { type: options.type || "audio" });
    if (!answer.ok) throw answer.error;
    const raw = Array.isArray(answer.value?.items) ? answer.value.items : [];
    return filterMedia(raw.map(normalize).filter(Boolean), options);
  }
  const files = await webFiles(options);
  if (!files.length) return [];
  return filterMedia(files.map((file) => normalize(fileToRaw(file))).filter(Boolean), options);
};
