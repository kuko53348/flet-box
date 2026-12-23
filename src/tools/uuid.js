// tools/uuid.js
//
// IDs are security-adjacent (keys, tokens, DOM identities), so they come from
// the platform CSPRNG. `crypto.randomUUID` is used when present; otherwise
// bytes from `crypto.getRandomValues`; only a non-secure environment without
// either falls back to Math.random, and that path is explicit.

const randomBytes = (length) => {
  const crypto = globalThis.crypto;
  if (crypto?.getRandomValues) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return bytes;
  }
  return Uint8Array.from({ length }, () => (Math.random() * 256) | 0);
};

const randomString = (length, alphabet) =>
  Array.from(randomBytes(length), (byte) => alphabet[byte % alphabet.length]).join(
    "",
  );

/**
 * Generate a UUID v4
 * @returns {string} UUID
 */
export const uuid = () => {
  const native = globalThis.crypto?.randomUUID?.();
  if (native) return native;
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = randomBytes(1)[0] % 16;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

/**
 * Generate a short ID (8 characters)
 * @returns {string} Short ID
 */
export const shortId = () => randomString(8, "abcdefghijklmnopqrstuvwxyz0123456789");

/**
 * Generate a numeric ID
 * @param {number} length - Length of the ID
 * @returns {string} Numeric ID
 */
export const numericId = (length = 6) => randomString(length, "0123456789");

/**
 * Generate a timestamp-based ID
 * @returns {string} Timestamp ID
 */
export const timestampId = () =>
  Date.now().toString(36) + randomString(6, "abcdefghijklmnopqrstuvwxyz0123456789");

export default { uuid, shortId, numericId, timestampId };
