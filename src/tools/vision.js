/**
 * @file vision.js
 * @description The seam for on-device vision: the app loads a runtime
 * (MediaPipe Tasks Vision or anything with the same detectForVideo shape),
 * FletBox frames the video, drives the detector and keeps the loop alive.
 * No runtime or model is bundled.
 */

/** One running loop per video element. @type {WeakMap<object, () => void>} */
const loops = new WeakMap();

/**
 * Drives a detector over a video and reports what it returns.
 *
 * The detector is the app's: FletBox only owns the loop. A new watch on the
 * same video replaces the previous one, and a detector that throws (or a frame
 * with no detection) never breaks it.
 *
 * @param {HTMLVideoElement} video - The live source.
 * @param {Object} options
 * @param {{detectForVideo: Function}} options.detector - The task instance.
 * @param {(result: Object, timestamp: number) => void} [options.onResult]
 * @param {number} [options.interval=66] - Milliseconds between detections.
 * @returns {() => void} The stop.
 */
export const watchVision = (video, { detector, onResult, interval = 66 } = {}) => {
  if (!video || !detector || typeof detector.detectForVideo !== "function") {
    return () => {};
  }
  const previous = loops.get(video);
  if (previous) previous();
  let timer = null;
  let stopped = false;
  const tick = () => {
    if (stopped) return;
    const timestamp = typeof performance !== "undefined" ? performance.now() : Date.now();
    try {
      const result = detector.detectForVideo(video, timestamp);
      if (result && typeof onResult === "function") onResult(result, timestamp);
    } catch (error) {
      // A frame without a detection is the normal case, not a failure.
    }
    timer = setTimeout(tick, Math.max(0, Number(interval) || 66));
  };
  tick();
  const stop = () => {
    stopped = true;
    if (timer !== null) clearTimeout(timer);
    timer = null;
    loops.delete(video);
  };
  loops.set(video, stop);
  return stop;
};

/**
 * The vision helpers, grouped. \`available()\` answers whether the app loaded a
 * runtime; \`watch()\` runs the loop; \`stop()\` ends it from elsewhere.
 */
export const vision = {
  /**
   * Whether a vision runtime is on the page (MediaPipe Tasks Vision or a
   * compatible global).
   *
   * @returns {boolean}
   */
  available: () =>
    typeof globalThis !== "undefined" &&
    Boolean(globalThis.mediapipe || globalThis.tasksVision || globalThis.vision),

  watch: watchVision,

  /**
   * Stops the loop running on a video, if any.
   *
   * @param {HTMLVideoElement} video
   * @returns {void}
   */
  stop: (video) => {
    const stop = loops.get(video);
    if (stop) stop();
  },
};

export default vision;
