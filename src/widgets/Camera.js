/**
 * @file Camera.js
 * @description A live camera preview with a capture method, built on
 * getUserMedia. It degrades to a named placeholder when the platform has no
 * camera API or the reader refuses it.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";

/**
 * A camera preview.
 *
 * @param {Object} [props]
 * @param {"environment"|"user"} [props.facingMode="environment"] - Back or front camera.
 * @param {boolean} [props.active=false] - Start the stream at construction.
 * @param {boolean} [props.mirrored=false] - Flip the preview (and the capture) horizontally.
 * @param {number|string} [props.width="100%"]
 * @param {number|string} [props.height=240]
 * @param {string} [props.placeholder] - Text shown when the camera cannot start.
 * @param {Function} [props.onReady] - Called once the stream is live.
 * @param {Function} [props.onError] - Called with the getUserMedia error.
 * @returns {HTMLElement} The preview, with start/stop/capture/getVideo/isActive.
 */
export const Camera = (props = {}) => {
  let {
    facingMode = "environment",
    active = false,
    mirrored = false,
    width = "100%",
    height = 240,
    placeholder = "Camera is not available here",
    onReady,
    onError,
    ...rest
  } = props;

  const container = WidgetFactory({
    tag: "div",
    widgetName: "Camera",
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
    bgColor: colors.gray900,
    color: colors.onPrimary,
    fontSize: 14,
    pointerEvents: "none",
    text: placeholder,
  });
  note.setAttribute("data-camera-missing", "");
  container.appendChild(note);

  let stream = null;
  let running = false;

  const paintMirror = () => {
    video.style.transform = mirrored ? "scaleX(-1)" : "";
  };
  paintMirror();

  const stop = () => {
    running = false;
    if (stream) {
      stream.getTracks?.().forEach((track) => track.stop?.());
      stream = null;
    }
    try {
      video.srcObject = null;
    } catch (error) {
      // Nothing was attached.
    }
    video.pause?.();
  };

  const start = async () => {
    stop();
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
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
      if (typeof onError === "function") onError(error);
      return false;
    }
    try {
      video.srcObject = stream;
    } catch (error) {
      // A stream the platform refuses (or a mock) still leaves the preview.
    }
    try {
      const playing = video.play();
      if (playing && typeof playing.catch === "function") playing.catch(() => {});
    } catch (error) {
      // Autoplay policy: the stream is live either way.
    }
    running = true;
    if (typeof onReady === "function") onReady();
    return true;
  };

  const capture = () => {
    if (!running || !video.videoWidth || !video.videoHeight) return null;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) return null;
    if (mirrored) {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  };

  container.start = start;
  container.stop = stop;
  container.capture = capture;
  container.getVideo = () => video;
  container.isActive = () => running;

  composeUpdate(container, ["mirrored", "facingMode", "onReady", "onError"], (next) => {
    if (next.mirrored !== undefined) {
      mirrored = next.mirrored;
      paintMirror();
    }
    if (next.facingMode !== undefined) facingMode = next.facingMode;
    if (next.onReady !== undefined) onReady = next.onReady;
    if (next.onError !== undefined) onError = next.onError;
  });

  container.onUnmount(stop);
  if (active) start();
  return container;
};

export default Camera;
