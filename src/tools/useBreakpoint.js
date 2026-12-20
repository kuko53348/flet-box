// src/tools/useBreakpoint.js
import {
  BREAKPOINT_NAMES,
  atLeast,
  currentBreakpoint,
  onBreakpointChange,
} from "./breakpoints.js";
import { saveRam } from "../services/RamStore.js";
import { useState } from "./useState.js";

/** The shared state key holding the current breakpoint name. */
const BREAKPOINT_KEY = "fletbox.breakpoint";

/** One key per threshold, so every `useAtLeast` caller shares the same value. */
const atLeastKey = (name) => `fletbox.atLeast.${name}`;

let syncing = false;

/**
 * Keeps the shared breakpoint keys current with ONE listener.
 *
 * The hook runs in a component body and has no widget to hang an unsubscribe
 * on, so the listener owns no widget and lives as long as the page: it only
 * writes the shared keys every caller reads. One listener, not one per call.
 *
 * @returns {void}
 */
const ensureBreakpointSync = () => {
  if (syncing) return;
  syncing = true;
  const sync = () => {
    saveRam(BREAKPOINT_KEY, currentBreakpoint());
    for (const name of BREAKPOINT_NAMES) saveRam(atLeastKey(name), atLeast(name));
  };
  onBreakpointChange(sync);
  sync();
};

/**
 * The current breakpoint name (`"xs"` … `"xl"`), re-read when the window
 * crosses a step.
 *
 * Returns a plain value: the read during the render pass marks the shared key
 * structural, so a crossing re-runs the app with the new value.
 *
 * @returns {"xs" | "sm" | "md" | "lg" | "xl"}
 */
export const useBreakpoint = () => {
  ensureBreakpointSync();
  const [value] = useState(BREAKPOINT_KEY, currentBreakpoint());
  return value.valueOf();
};

/**
 * Whether the viewport has reached a breakpoint: the boolean form of the
 * `useState` + `onBreakpointChange` pair every responsive screen wrote by hand.
 *
 * @param {"xs" | "sm" | "md" | "lg" | "xl"} name - The breakpoint to reach.
 * @returns {boolean}
 */
export const useAtLeast = (name) => {
  ensureBreakpointSync();
  const [value] = useState(atLeastKey(name), atLeast(name));
  return value.valueOf();
};

export default { useBreakpoint, useAtLeast };
