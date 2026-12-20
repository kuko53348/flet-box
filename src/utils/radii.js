/**
 * @file radii.js
 * @description The one radius scale for joined controls.
 *
 * `ButtonGroup` (joined) and `JoinedGroup` draw the same shape: a pill whose
 * outer corners are fully round and whose seams are tighter. They carried the
 * same two numbers twice, so a change in one left the other looking off.
 */

/** Radius of the group's outer corners. */
export const OUTER_RADIUS = 32;

/** Radius of the seam between two neighbours. */
export const SEAM_RADIUS = 16;
