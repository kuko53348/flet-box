/**
 * @file firstRun.js
 * @description "Is this the first time?" answered once, from a stored key.
 */
import { getDataSync, saveData } from "../services/Storage.js";

/**
 * True the first time a key is asked for, false after that (and it records it).
 *
 * A welcome screen, a tour, a one-time hint: the flag lives in Storage, so it
 * survives a reload. Reset it with `Storage.deleteData(key)`.
 *
 * @param {string} [key="app.first-run"] - One key per feature that runs once.
 * @returns {boolean}
 */
export const useFirstRun = (key = "app.first-run") => {
  if (getDataSync(key)) return false;
  saveData(key, true);
  return true;
};
