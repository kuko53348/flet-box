// src/modules/FletBox/services/Storage.js
import { clearAppStorage } from "../helpers/originStorage.js";

/**
 * Storage - Local DOM storage (synchronous, similar to localStorage)
 *
 * @description Uses the browser's localStorage to persist data.
 * Supports strings, objects, arrays, numbers, booleans.
 *
 * @example
 * import { saveData, getData, deleteData, clearAllData, getAllKeys, getAllData } from './services/Storage.js';
 *
 * // Save
 * saveData('user', { name: 'Juan', age: 30 });
 *
 * // Read
 * const user = getData('user');
 *
 * // Delete
 * deleteData('user');
 *
 * // Clear everything
 * clearAllData();
 *
 * // Get all keys
 * const keys = getAllKeys();
 *
 * // Get all data
 * const allData = getAllData();
 */

// ========== TTL ==========
/**
 * A value saved with a `ttl` wears this envelope so the expiry survives a
 * reload: `{ __fletboxTtl: <epoch ms>, value }`. The marker is reserved: a
 * plain value is stored untouched, so nothing that existed before changes.
 */
const TTL_MARK = "__fletboxTtl";

const isEnvelope = (parsed) =>
  parsed &&
  typeof parsed === "object" &&
  !Array.isArray(parsed) &&
  TTL_MARK in parsed;

/** Whether an already-parsed entry is past its ttl. */
const expired = (parsed) => isEnvelope(parsed) && Date.now() >= parsed[TTL_MARK];

/** The value inside a ttl envelope, or the parsed value itself. */
const payload = (parsed) => (isEnvelope(parsed) ? parsed.value : parsed);

const withTtl = (value, ttl) => {
  const ms = Math.max(0, Number(ttl) || 0);
  return ms > 0 ? { [TTL_MARK]: Date.now() + ms, value } : value;
};

// ========== NAMED ERRORS ==========
/**
 * A storage failure with a name an app can branch on.
 *
 * `code` is `"QUOTA_EXCEEDED"` when the browser refused the write because the
 * storage is full, and `"UNAVAILABLE"` for anything else (private mode, a
 * blocked origin, a value that cannot be serialized).
 */
export class StorageError extends Error {
  constructor(message, code, cause) {
    super(message);
    this.name = "StorageError";
    this.code = code;
    this.cause = cause;
  }
}

/**
 * Whether an error is the browser refusing a write because the storage is full.
 * Chrome and Firefox throw a DOMException named `QuotaExceededError`; older
 * Safari reports code 22 and iOS private mode code 1014.
 *
 * @param {*} error
 * @returns {boolean}
 */
export const isQuotaError = (error) =>
  Boolean(error) &&
  (error.name === "QuotaExceededError" ||
    error.code === 22 ||
    error.code === 1014 ||
    /quota/i.test(String(error.message || "")));

let lastStorageError = null;

/**
 * The last failure a write reported, or `null`. It is how an app tells a full
 * storage from a blocked one after `saveData` answered `false`.
 *
 * @returns {StorageError|null}
 */
export const getLastStorageError = () => lastStorageError;

/**
 * Names a write failure, remembers it and logs it.
 *
 * @param {*} error - What the browser threw.
 * @param {string} action - What was being done, for the message.
 * @returns {StorageError}
 */
const reportStorageError = (error, action) => {
  const failure = isQuotaError(error)
    ? new StorageError(
        `${action} failed: the storage is full. Remove data and try again.`,
        "QUOTA_EXCEEDED",
        error,
      )
    : new StorageError(`${action} failed: ${error?.message || error}`, "UNAVAILABLE", error);
  lastStorageError = failure;
  console.error(failure.message, error);
  return failure;
};

// ========== CHANGE SUBSCRIPTION ==========
/** Callbacks told about every write this tab makes. */
const storageListeners = new Set();

/**
 * Subscribes to changes made through this module.
 *
 * @param {(key: string|null, newValue: any, oldValue: any) => void} listener
 *   Called after each save/update/delete (and once per key removed by a clear)
 *   with the parsed values; `newValue` is null for a removal.
 * @returns {Function} Unsubscribe.
 */
export const subscribeStorage = (listener) => {
  if (typeof listener !== "function") return () => {};
  storageListeners.add(listener);
  return () => storageListeners.delete(listener);
};

const notifyStorage = (key, newValue, oldValue) => {
  for (const listener of [...storageListeners]) {
    try {
      listener(key, newValue, oldValue);
    } catch (error) {
      // One throwing subscriber must not stop the others, nor the write.
      console.error("Error in storage listener:", error);
    }
  }
};

// ========== CREATE / UPDATE ==========
/**
 * Saves or updates a value in localStorage
 * @param {string} key - Data key
 * @param {any} value - Value to save (string, object, array, number, boolean)
 * @param {Object} [options={}] - Extra options
 * @param {number} [options.ttl=0] - Milliseconds until the value expires on read (0 = never)
 * @returns {boolean} - true if saved successfully
 */
export const saveData = (key, value, options = {}) => {
  try {
    const previous = getData(key);
    const serialized = JSON.stringify(withTtl(value, options?.ttl));
    localStorage.setItem(key, serialized);
    notifyStorage(key, value, previous);
    return true;
  } catch (error) {
    reportStorageError(error, "Saving data");
    return false;
  }
};

// ========== READ ==========
/**
 * Gets a value from localStorage, dropping it when its ttl has passed
 * @param {string} key - Data key
 * @returns {any} - The saved value or null if it does not exist
 */
export const getData = (key) => {
  try {
    const value = localStorage.getItem(key);
    if (value === null) return null;
    const parsed = JSON.parse(value);
    if (expired(parsed)) {
      localStorage.removeItem(key);
      return null;
    }
    return payload(parsed);
  } catch (error) {
    console.error("Error reading data:", error);
    return null;
  }
};

// ========== READ (direct synchronous) ==========
/**
 * Gets a value from localStorage synchronously (alias of getData)
 * @param {string} key - Data key
 * @returns {any} - The saved value or null if it does not exist
 */
export const getDataSync = (key) => {
  return getData(key);
};

// ========== UPDATE ==========
/**
 * Updates an existing value (only if it exists)
 * @param {string} key - Data key
 * @param {any} newValue - New value
 * @returns {boolean} - true if updated, false if it did not exist
 */
export const updateData = (key, newValue) => {
  try {
    // `hasData` drops an expired entry and answers false for it.
    if (!hasData(key)) return false;

    const previous = getData(key);
    localStorage.setItem(key, JSON.stringify(newValue));
    notifyStorage(key, newValue, previous);
    return true;
  } catch (error) {
    reportStorageError(error, "Updating data");
    return false;
  }
};

// ========== DELETE ==========
/**
 * Deletes a value from localStorage
 * @param {string} key - Data key
 * @returns {boolean} - true if removed successfully
 */
export const deleteData = (key) => {
  try {
    const raw = localStorage.getItem(key);
    const previous = getData(key);
    localStorage.removeItem(key);
    if (raw !== null) notifyStorage(key, null, previous);
    return true;
  } catch (error) {
    reportStorageError(error, "Deleting data");
    return false;
  }
};

// ========== DELETE ALL ==========
/**
 * Deletes ALL data from localStorage
 * @returns {boolean} - true if cleared successfully
 */
export const clearAllData = () => {
  try {
    // Only the app's keys: `localStorage.clear()` also deleted the
    // framework's own preferences (theme, accent, contrast, shell UI)
    // and every other app on the origin.
    const removed = clearAppStorage(localStorage);
    removed.forEach((key) => notifyStorage(key, null, null));
    return true;
  } catch (error) {
    reportStorageError(error, "Clearing data");
    return false;
  }
};

// ========== UTILS ==========
/**
 * Checks whether a key exists in localStorage
 * @param {string} key - Key to check
 * @returns {boolean} - true if it exists
 */
export const hasData = (key) => {
  let raw;
  try {
    raw = localStorage.getItem(key);
  } catch (error) {
    console.error("Error checking data:", error);
    return false;
  }
  if (raw === null) return false;
  try {
    if (expired(JSON.parse(raw))) {
      localStorage.removeItem(key);
      return false;
    }
  } catch {
    // Not JSON, but present: it exists.
  }
  return true;
};

/**
 * Gets all keys saved in localStorage
 * @returns {string[]} - Array of keys
 */
export const getAllKeys = () => {
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) keys.push(key);
    }
    return keys;
  } catch (error) {
    console.error("Error getting all keys:", error);
    return [];
  }
};

/**
 * Gets all data saved in localStorage
 * @returns {Object} - Object with all keys and values
 */
export const getAllData = () => {
  try {
    const result = {};
    // Expired entries are removed after the walk, never during it: removing
    // shifts the indices `localStorage.key(i)` is being read with.
    const expiredKeys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        const raw = localStorage.getItem(key);
        if (raw === null) {
          result[key] = null;
          continue;
        }
        try {
          const parsed = JSON.parse(raw);
          if (expired(parsed)) {
            expiredKeys.push(key);
            continue;
          }
          result[key] = payload(parsed);
        } catch {
          result[key] = raw;
        }
      }
    }
    expiredKeys.forEach((key) => localStorage.removeItem(key));
    return result;
  } catch (error) {
    console.error("Error getting all data:", error);
    return {};
  }
};

/**
 * Approximate bytes used by a list of keys (UTF-16 code units, as the DOM
 * storage counts them).
 *
 * @param {string[]} keys
 * @returns {number}
 */
const sizeOfKeys = (keys) =>
  keys.reduce((total, key) => {
    const value = localStorage.getItem(key);
    return total + (key.length + (value?.length || 0)) * 2;
  }, 0);

/**
 * Gets the approximate size used in localStorage (in bytes)
 * @returns {number} - Size in bytes
 */
export const getStorageSize = () => {
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) keys.push(key);
    }
    return sizeOfKeys(keys);
  } catch (error) {
    console.error("Error getting storage size:", error);
    return 0;
  }
};

/**
 * Deletes data by key prefix
 * @param {string} prefix - Prefix of the keys to delete
 * @returns {number} - Number of deleted items
 */
export const deleteDataByPrefix = (prefix) => {
  try {
    let deleted = 0;
    const keysToRemove = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefix)) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach((key) => {
      localStorage.removeItem(key);
      deleted++;
    });

    return deleted;
  } catch (error) {
    console.error("Error deleting data by prefix:", error);
    return 0;
  }
};

/**
 * Deletes data by key suffix
 * @param {string} suffix - Suffix of the keys to delete
 * @returns {number} - Number of deleted items
 */
export const deleteDataBySuffix = (suffix) => {
  try {
    let deleted = 0;
    const keysToRemove = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.endsWith(suffix)) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach((key) => {
      localStorage.removeItem(key);
      deleted++;
    });

    return deleted;
  } catch (error) {
    console.error("Error deleting data by suffix:", error);
    return 0;
  }
};

/**
 * Gets the total number of items in localStorage
 * @returns {number} - Number of items
 */
export const getItemCount = () => {
  try {
    return localStorage.length;
  } catch (error) {
    console.error("Error getting item count:", error);
    return 0;
  }
};

/**
 * Checks whether localStorage is available
 * @returns {boolean} - true if available
 */
export const isStorageAvailable = () => {
  try {
    const test = "__storage_test__";
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch (e) {
    return false;
  }
};

// ========== NAMESPACED STORE ==========
/** Separator between a namespace and a key: `app::user`. */
const NAMESPACE_SEPARATOR = "::";

/**
 * A Storage-shaped object whose keys live under one namespace.
 *
 * The global functions stay global (the framework's own preferences and every
 * existing app keep their flat keys); this is the opt-in scope for a project
 * that wants `clearAllData()` and `getAllKeys()` to mean "mine".
 *
 * @param {Object} [options={}]
 * @param {string} [options.namespace=""] - Prefix for every key ("" = the global store).
 * @param {number} [options.ttl=0] - Default ttl for saved values (0 = never).
 * @returns {Object} The same API as `Storage`, scoped to the namespace.
 */
export const createStorage = ({ namespace = "", ttl = 0 } = {}) => {
  const prefix = namespace ? `${namespace}${NAMESPACE_SEPARATOR}` : "";
  const keyOf = (key) => `${prefix}${key}`;
  const relative = (key) =>
    prefix && key.startsWith(prefix) ? key.slice(prefix.length) : key;
  const ownedKeys = () =>
    getAllKeys().filter((key) => !prefix || key.startsWith(prefix));

  return {
    namespace,
    saveData: (key, value, options = {}) =>
      saveData(keyOf(key), value, { ttl: options.ttl ?? ttl }),
    getData: (key) => getData(keyOf(key)),
    getDataSync: (key) => getDataSync(keyOf(key)),
    updateData: (key, value) => updateData(keyOf(key), value),
    deleteData: (key) => deleteData(keyOf(key)),
    hasData: (key) => hasData(keyOf(key)),
    getAllKeys: () => ownedKeys().map(relative),
    getAllData: () => {
      const all = getAllData();
      const result = {};
      for (const [key, value] of Object.entries(all)) {
        if (!prefix || key.startsWith(prefix)) result[relative(key)] = value;
      }
      return result;
    },
    getStorageSize: () => sizeOfKeys(ownedKeys()),
    deleteDataByPrefix: (keyPrefix) => deleteDataByPrefix(keyOf(keyPrefix)),
    deleteDataBySuffix: (suffix) => {
      let deleted = 0;
      ownedKeys().forEach((key) => {
        if (key.endsWith(suffix)) {
          deleteData(key);
          deleted++;
        }
      });
      return deleted;
    },
    getItemCount: () => ownedKeys().length,
    clearAllData: () => {
      if (!prefix) return clearAllData();
      deleteDataByPrefix(prefix);
      return true;
    },
    isStorageAvailable,
  };
};

// ========== EXPORT DEFAULT ==========
const Storage = {
  subscribeStorage,
  saveData,
  getData,
  getDataSync,
  updateData,
  deleteData,
  clearAllData,
  hasData,
  getAllKeys,
  getAllData,
  getStorageSize,
  deleteDataByPrefix,
  deleteDataBySuffix,
  getItemCount,
  isStorageAvailable,
};

export default Storage;
