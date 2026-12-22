/**
 * @file faceBoxes.js
 * @description Turns MediaPipe's face detections into boxes clamped to the
 * video frame. Pure, so it can be checked without a camera or a model.
 */

/**
 * @param {{detections?: Array}} result - What the detector returned.
 * @param {number} width - Frame width in pixels.
 * @param {number} height - Frame height in pixels.
 * @param {number} [minScore=0.5] - Detections below this confidence are dropped.
 * @returns {Array<{x: number, y: number, w: number, h: number, score: number}>}
 */
export const faceBoxes = (result, width, height, minScore = 0.5) => {
  const detections = Array.isArray(result?.detections) ? result.detections : [];
  return detections
    .map((detection) => {
      const box = detection?.boundingBox || {};
      const score = detection?.categories?.[0]?.score ?? 0;
      const rawX = Number(box.originX) || 0;
      const rawY = Number(box.originY) || 0;
      // A box may start before the frame: clamp both ends, not only the origin.
      const x = Math.max(0, Math.min(rawX, width));
      const y = Math.max(0, Math.min(rawY, height));
      const w = Math.max(0, Math.min(rawX + (Number(box.width) || 0), width) - x);
      const h = Math.max(0, Math.min(rawY + (Number(box.height) || 0), height) - y);
      return { x, y, w, h, score };
    })
    .filter((box) => box.score >= minScore && box.w > 0 && box.h > 0);
};
