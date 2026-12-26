/**
 * @file BarcodeScanner.js
 * @description Camera barcode scanning through the platform's own
 * BarcodeDetector, with a visible placeholder when the platform has neither
 * the detector nor a camera. Nothing is fetched: the camera stream is the input.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { scanImage } from "../tools/barcode.js";

/**
 * A camera preview that reports barcodes as it sees them.
 *
 * @param {Object} [props]
 * @param {Function} [props.onScan] - Called with (value, format) for each code.
 * @param {string[]} [props.formats] - Barcode formats to detect (platform list).
 * @param {"environment"|"user"} [props.facingMode="environment"] - Back or front camera.
 * @param {boolean} [props.active=false] - Start the camera at construction.
 * @param {number} [props.scanInterval=300] - Milliseconds between detections.
 * @param {string} [props.placeholder] - Text shown when scanning is unavailable.
 * @param {number|string} [props.width="100%"]
 * @param {number|string} [props.height=240]
 * @returns {HTMLElement} The scanner, with start/stop/isScanning attached.
 */
export const BarcodeScanner = (props = {}) => {
  let {
    onScan,
    formats,
    facingMode = "environment",
    active = false,
    scanInterval = 300,
    placeholder = "Camera scanning is not available here",
    width = "100%",
    height = 240,
    ...rest
  } = props;

  const container = WidgetFactory({
    tag: "div",
    widgetName: "BarcodeScanner",
    width,
    height,
    position: "relative",
    overflow: "hidden",
    borderRadius: 12,
    backgroundColor: colors.gray900,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    ...rest,
  });

  const video = document.createElement("video");
  video.setAttribute("playsinline", "");
  video.setAttribute("aria-label", "Camera preview");
  video.muted = true;
  video.style.width = "100%";
  video.style.height = "100%";
  video.style.objectFit = "cover";
  container.appendChild(video);

  const note = WidgetFactory({
    tag: "div",
    position: "absolute",
    inset: 0,
    display: "none",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    textAlign: "center",
    // The words sit on the scanner's own dark plate, not on the page.
    bgColor: colors.gray900,
    color: colors.onPrimary,
    fontSize: 14,
    pointerEvents: "none",
    text: placeholder,
  });
  note.setAttribute("data-barcode-missing", "");
  container.appendChild(note);

  let stream = null;
  let timer = null;
  let detector = null;
  let scanning = false;
  let lastValue = null;

  const supported = () =>
    typeof window !== "undefined" &&
    typeof window.BarcodeDetector === "function" &&
    typeof navigator !== "undefined" &&
    navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === "function";

  const stop = () => {
    scanning = false;
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    if (stream) {
      stream.getTracks?.().forEach((track) => track.stop?.());
      stream = null;
    }
    video.srcObject = null;
  };

  const start = async () => {
    stop();
    if (!supported()) {
      note.style.display = "flex";
      return false;
    }
    note.style.display = "none";
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facingMode } },
        audio: false,
      });
    } catch (error) {
      note.style.display = "flex";
      return false;
    }
    try {
      video.srcObject = stream;
    } catch (error) {
      // A stream the platform refuses (or a mock) must not abort the scan.
    }
    // Playback is not a precondition for detection, and its promise can stay
    // pending under an autoplay policy: start it and move on.
    try {
      const playing = video.play();
      if (playing && typeof playing.catch === "function") playing.catch(() => {});
    } catch (error) {
      // A platform without playable video still detects frames.
    }
    detector = new window.BarcodeDetector(formats ? { formats } : undefined);
    scanning = true;
    timer = setInterval(async () => {
      if (!scanning || !detector) return;
      try {
        const codes = await detector.detect(video);
        const code = codes && codes[0];
        if (!code || !code.rawValue || code.rawValue === lastValue) return;
        lastValue = code.rawValue;
        if (typeof onScan === "function") onScan(code.rawValue, code.format);
      } catch (error) {
        // A frame without a readable code is the normal case, not a failure.
      }
    }, Math.max(10, Number(scanInterval) || 300));
    return true;
  };

  container.start = start;
  container.stop = stop;
  container.isScanning = () => scanning;
  // Reads a still image with the same formats and reports through the same onScan:
  // the camera loop stays untouched, and a photo can be scanned beside it.
  container.scanImage = (source, options = {}) =>
    scanImage(source, {
      formats,
      ...options,
      onScan: (value, format, code) => {
        if (typeof options.onScan === "function") options.onScan(value, format, code);
        if (typeof onScan === "function") onScan(value, format);
      },
    });

  composeUpdate(container, ["onScan", "formats", "facingMode", "scanInterval"], (next) => {
    if (next.onScan !== undefined) onScan = next.onScan;
    if (next.formats !== undefined) formats = next.formats;
    if (next.facingMode !== undefined) facingMode = next.facingMode;
    if (next.scanInterval !== undefined) scanInterval = next.scanInterval;
  });

  container.onUnmount(stop);

  if (active) start();

  return container;
};

export default BarcodeScanner;
