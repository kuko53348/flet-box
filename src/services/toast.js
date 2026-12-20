/**
 * @file toast.js
 * @description One SnackBar shown at a time: messages queue instead of
 * replacing each other.
 */
import { SnackBar } from "../widgets/SnackBar.js";

/** Messages waiting for the one on screen to leave. */
const queue = [];
/** The SnackBar currently shown (or hiding). */
let current = null;

const showNext = () => {
  if (current || queue.length === 0) return;
  const item = queue.shift();
  current = SnackBar({
    message: item.message,
    duration: item.duration,
    ...(item.type ? { type: item.type } : null),
    ...(item.action ? { action: item.action, onAction: item.onAction } : null),
    onClose: () => {
      current = null;
      if (typeof item.onClose === "function") item.onClose();
      showNext();
    },
  });
  current.show();
};

/**
 * Queues a short message at the bottom of the screen.
 *
 * One SnackBar is reused: a second call waits for the first to leave instead
 * of replacing it (which is what a bare SnackBar does, and why every app
 * wrapped it).
 *
 * @param {string} message
 * @param {Object} [options]
 * @param {number} [options.duration=3000] - Time on screen, in ms.
 * @param {"normal"|"success"|"error"|"warning"|"info"} [options.type]
 * @param {string} [options.action] - Action label.
 * @param {() => void} [options.onAction]
 * @param {() => void} [options.onClose] - Runs when this message leaves.
 * @returns {number} How many messages are pending (including the visible one).
 */
export const toast = (message, options = {}) => {
  queue.push({
    message: String(message ?? ""),
    duration: options.duration ?? 3000,
    type: options.type,
    action: options.action,
    onAction: options.onAction,
    onClose: options.onClose,
  });
  showNext();
  return queue.length + (current ? 1 : 0);
};

/** Drops the queue and hides the visible message. */
export const clearToasts = () => {
  queue.length = 0;
  const shown = current;
  current = null;
  if (shown && typeof shown.close === "function") shown.close();
};
