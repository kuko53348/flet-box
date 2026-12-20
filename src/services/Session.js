/**
 * @file Session.js
 * @description The tab-scoped storage: Storage's implementation over
 * sessionStorage, with the historical names kept.
 */
import { createStorage } from "./Storage.js";

// One implementation, another backend: everything Storage knows (ttl,
// named errors, change notifications, prefix and suffix deletes) is here too.
const session =
  typeof sessionStorage === "undefined"
    ? createStorage()
    : createStorage({ backend: sessionStorage });

export const saveSession = (key, value) => session.saveData(key, value);
export const getSession = (key) => session.getData(key);
export const getSessionSync = (key) => session.getDataSync(key);
export const updateSession = (key, value) => session.updateData(key, value);
export const deleteSession = (key) => session.deleteData(key);
export const clearAllSession = () => session.clearAllData();
export const hasSession = (key) => session.hasData(key);
export const getAllSessionKeys = () => session.getAllKeys();
export const getAllSessionData = () => session.getAllData();
export const getSessionSize = () => session.getStorageSize();
export const deleteSessionByPrefix = (prefix) => session.deleteDataByPrefix(prefix);
export const deleteSessionBySuffix = (suffix) => session.deleteDataBySuffix(suffix);
export const getSessionItemCount = () => session.getItemCount();
export const isSessionAvailable = () => session.isStorageAvailable();

// ========== EXPORT DEFAULT ==========
const Session = {
  saveSession,
  getSession,
  getSessionSync,
  updateSession,
  deleteSession,
  clearAllSession,
  hasSession,
  getAllSessionKeys,
  getAllSessionData,
  getSessionSize,
  deleteSessionByPrefix,
  deleteSessionBySuffix,
  getSessionItemCount,
  isSessionAvailable,
};

export default Session;
