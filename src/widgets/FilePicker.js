/**
 * @file FilePicker.js
 * @description Drop zone that opens the browser's native file dialog and reports
 * the chosen (or dropped) `File` objects. One pressable surface: click, Enter,
 * Space or a drop all end in `onFiles`.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { Icon } from "./Icon.js";
import { Text } from "./Text.js";
import { composeUpdate } from "../utils/composeUpdate.js";

/**
 * @typedef {Object} FilePickerProps
 * @property {string} [label="Choose a file"] - Main line inside the drop zone.
 * @property {string} [hint="Drag and drop, or click to browse"] - Secondary line under the label.
 * @property {string} [icon="upload_file"] - Material icon name shown above the label.
 * @property {string} [accept] - Native input `accept`: MIME types or extensions (e.g. `"audio/*"`, `".mp3"`). Defaults to any file.
 * @property {boolean} [multiple=false] - Allows selecting more than one file at a time.
 * @property {number} [maxSize] - Largest file accepted, in bytes. Larger files are reported in `meta.rejected`.
 * @property {Function} [onFiles] - Called with `(files, meta)`: the accepted `File[]` and `{ rejected }`.
 */

/** Human-readable byte count for the "skipped" status line. */
const formatSize = (bytes) => {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let amount = value;
  let unit = 0;
  while (amount >= 1024 && unit < units.length - 1) {
    amount /= 1024;
    unit += 1;
  }
  const rounded = unit === 0 || amount >= 10 ? Math.round(amount) : Math.round(amount * 10) / 10;
  return `${rounded} ${units[unit]}`;
};

/**
 * File picker: a dashed surface that opens the OS file dialog on press and also
 * accepts dragged files. The native `<input>` stays hidden; the widget is the
 * control, so the whole surface is one keyboard-reachable target.
 *
 * @param {FilePickerProps} props
 * @returns {HTMLElement} The drop zone, augmented with:
 *   - `open()` → opens the native file dialog
 *   - `clear()` → forgets the current selection
 *   - `getFiles()` → copy of the accepted `File[]`
 */
export const FilePicker = (props = {}) => {
  let {
    label = "Choose a file",
    hint = "Drag and drop, or click to browse",
    icon = "upload_file",
    accept = "*/*",
    multiple = false,
    maxSize,
    disabled = false,
    // Folder mode: the OS folder picker instead of the file picker.
    directory = false,
    onFiles,
    onEntries,
    ...rest
  } = props;

  let currentFiles = [];
  let isDisabled = Boolean(disabled);
  let dragDepth = 0;
  let disposed = false;

  // ---- hidden native input -------------------------------------------------
  // `document.createElement` is the only way to get a real file dialog; the
  // factory builds UI, not form controls. The input is `hidden` (display:none)
  // and `aria-hidden`, so the zone is the only thing a reader can reach.
  const nativeInput = document.createElement("input");
  nativeInput.type = "file";
  nativeInput.hidden = true;
  nativeInput.tabIndex = -1;
  nativeInput.setAttribute("aria-hidden", "true");
  if (accept) nativeInput.accept = accept;
  nativeInput.multiple = Boolean(multiple) || Boolean(directory);
  // The browser's own folder picker. Android's file chooser has no folder
  // entry at all, so the APK goes through the native tree picker below.
  if (directory) nativeInput.webkitdirectory = true;
  nativeInput.disabled = isDisabled;

  // ---- children ------------------------------------------------------------
  const iconElement = Icon({ name: icon, size: 32, color: colors.primary });
  const labelElement = Text({ text: label, size: 16, weight: "600", color: colors.text });
  const hintElement = Text({ text: hint, size: 12, color: colors.textSecondary });
  // `role="status"` makes the selection summary audible without stealing focus.
  const statusElement = Text({
    text: "",
    size: 12,
    color: colors.textSecondary,
    role: "status",
    display: "none",
  });

  // ---- root ----------------------------------------------------------------
  const picker = WidgetFactory({
    tag: "div",
    widgetName: "FilePicker",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    boxSizing: "border-box",
    minHeight: 96,
    padding: 24,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: colors.border,
    backgroundColor: colors.surface,
    cursor: isDisabled ? "not-allowed" : "pointer",
    opacity: isDisabled ? 0.6 : 1,
    textAlign: "center",
    transition: "border-color 150ms ease, background-color 150ms ease",
    "aria-disabled": isDisabled ? "true" : undefined,
    onPress: () => openDialog(),
    ...rest,
  });

  // The engine lists `onDrop`/`onDrag*` as `special` props but no widget applies
  // them (drag-and-drop widgets bind their own listeners), so binding here is
  // what makes a drop land instead of silently doing nothing.
  const onDragEnter = (event) => {
    if (isDisabled) return;
    event.preventDefault();
    dragDepth += 1;
    paintZone(true);
  };
  const onDragOver = (event) => {
    if (isDisabled) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  };
  const onDragLeave = () => {
    if (isDisabled) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) paintZone(false);
  };
  const onDrop = (event) => {
    event.preventDefault();
    dragDepth = 0;
    if (isDisabled) return;
    paintZone(false);
    handleFiles(Array.from(event.dataTransfer?.files ?? []));
  };
  picker.addEventListener("dragenter", onDragEnter);
  picker.addEventListener("dragover", onDragOver);
  picker.addEventListener("dragleave", onDragLeave);
  picker.addEventListener("drop", onDrop);

  picker.appendChild(nativeInput);
  picker.appendChild(iconElement);
  picker.appendChild(labelElement);
  picker.appendChild(hintElement);
  picker.appendChild(statusElement);

  // ---- behavior ------------------------------------------------------------
  /** `applyEffects` writes `cursor:pointer` on every pressable element, so the
   * disabled answer is painted after it, not instead of it. */
  function syncCursor() {
    picker.style.cursor = isDisabled ? "not-allowed" : "pointer";
  }
  syncCursor();

  /** Tints the zone while a drag hovers it; the border is the drop signal. */
  function paintZone(active) {
    picker.update({
      borderColor: active ? colors.primary : colors.border,
      backgroundColor: active ? colors.primaryBg : colors.surface,
    });
  }

  function openDialog() {
    if (isDisabled) return;
    // A folder on Android needs ACTION_OPEN_DOCUMENT_TREE, which no <input>
    // can ask for: when the APK ships the MediaLibrary plugin, it does it.
    const pickFolder = directory ? globalThis.Capacitor?.Plugins?.MediaLibrary?.pickFolder : null;
    if (pickFolder) {
      pickFolder()
        .then((result) => {
          reportEntries(
            (result?.items || []).map((item) => ({
              name: String(item.fileName || item.title || ""),
              title: String(item.title || ""),
              size: Number(item.size) || 0,
              mimeType: String(item.mimeType || ""),
              uri: String(item.uri || ""),
              // Media metadata the native scan may carry (folder path, tags):
              // passed through untouched so a caller grouping files by
              // folder/artist/album/genre does not lose them at this seam.
              folder: String(item.folder || ""),
              artist: String(item.artist || ""),
              album: String(item.album || ""),
              genre: String(item.genre || ""),
              duration: Number(item.duration) || null,
              file: null,
            })),
          );
        })
        .catch ((error) => {
          statusElement.update({ text: String(error?.message || error), display: "flex" });
        });
      return;
    }
    nativeInput.click();
  }

  /** Folder mode reports entries: Files in the browser, URIs on Android. */
  function reportEntries(entries) {
    const count = entries.length;
    if (count > 0) {
      statusElement.update({ text: `${count} ${count === 1 ? "entry" : "entries"} selected`, display: "flex" });
    } else {
      statusElement.update({ text: "", display: "none" });
    }
    if (onEntries) onEntries(entries);
  }

  /** Filters by `maxSize`, reports both groups, and keeps the accepted set. */
  function handleFiles(rawFiles) {
    const files = rawFiles.filter(Boolean);
    const accepted = [];
    const rejected = [];
    for (const file of files) {
      if (typeof maxSize === "number" && maxSize > 0 && file.size > maxSize) {
        rejected.push({ file, reason: "too-large" });
      } else {
        accepted.push(file);
      }
    }

    currentFiles = accepted;
    if (accepted.length > 0) {
      const count = `${accepted.length} ${accepted.length === 1 ? "file" : "files"} selected`;
      statusElement.update({ text: count, display: "flex" });
    } else if (rejected.length > 0) {
      statusElement.update({
        text: `${rejected.length} skipped (over ${formatSize(maxSize)})`,
        display: "flex",
      });
    } else {
      statusElement.update({ text: "", display: "none" });
    }

    // Reset so choosing the same file again still fires `change`.
    nativeInput.value = "";
    if (onFiles) onFiles(accepted, { rejected });
  }

  function handleChange() {
    const files = Array.from(nativeInput.files ?? []);
    if (directory) {
      // Reset so choosing the same folder again still fires `change`.
      nativeInput.value = "";
      reportEntries(
        files.map((file) => ({
          name: file.name,
          title: file.name.replace(/\.[a-z0-9]{2,5}$/i, ""),
          size: file.size,
          mimeType: file.type,
          uri: "",
          // Directory picks carry their path on the File itself
          // (`webkitRelativePath`); surface the parent folder as metadata.
          folder: file.webkitRelativePath && file.webkitRelativePath.includes("/")
            ? file.webkitRelativePath.slice(0, file.webkitRelativePath.lastIndexOf("/"))
            : "",
          file,
        })),
      );
      return;
    }
    handleFiles(files);
  }

  function applyDisabled(value) {
    isDisabled = Boolean(value);
    nativeInput.disabled = isDisabled;
    picker.update({
      cursor: isDisabled ? "not-allowed" : "pointer",
      opacity: isDisabled ? 0.6 : 1,
    });
    if (isDisabled) picker.setAttribute("aria-disabled", "true");
    else picker.removeAttribute("aria-disabled");
    syncCursor();
  }

  nativeInput.addEventListener("change", handleChange);

  // ---- public surface ------------------------------------------------------
  picker.open = openDialog;
  picker.clear = () => {
    currentFiles = [];
    nativeInput.value = "";
    statusElement.update({ text: "", display: "none" });
  };
  picker.getFiles = () => [...currentFiles];

  composeUpdate(
    picker,
    ["label", "hint", "icon", "accept", "multiple", "maxSize", "disabled", "directory"],
    (next) => {
      if (next.label !== undefined) labelElement.update({ text: String(next.label) });
      if (next.hint !== undefined) hintElement.update({ text: String(next.hint) });
      if (next.icon !== undefined) iconElement.update({ name: String(next.icon) });
      if (next.accept !== undefined) {
        accept = next.accept;
        nativeInput.accept = accept || "*/*";
      }
      if (next.multiple !== undefined) {
        multiple = Boolean(next.multiple);
        nativeInput.multiple = multiple || directory;
      }
      if (next.directory !== undefined) {
        directory = Boolean(next.directory);
        nativeInput.webkitdirectory = directory;
        nativeInput.multiple = Boolean(multiple) || directory;
      }
      if (next.maxSize !== undefined) maxSize = next.maxSize;
      if (next.disabled !== undefined) applyDisabled(next.disabled);
    },
  );

  // ---- resources -----------------------------------------------------------
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    nativeInput.removeEventListener("change", handleChange);
    picker.removeEventListener("dragenter", onDragEnter);
    picker.removeEventListener("dragover", onDragOver);
    picker.removeEventListener("dragleave", onDragLeave);
    picker.removeEventListener("drop", onDrop);
    nativeInput.remove();
  };
  picker.onUnmount(dispose);

  return picker;
};

export default FilePicker;
