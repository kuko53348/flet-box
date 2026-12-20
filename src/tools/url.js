// src/tools/url.js

/**
 * Parses the query string of a URL or of a `?`-prefixed query string.
 *
 * It is the reader half of the pair `buildQuery` writes, with the same
 * vocabulary: `+` is a space, only the first `=` separates the key (a base64
 * value keeps its padding), a malformed percent sequence is kept as it arrived
 * instead of throwing, and a repeated key comes back as an array (the shape
 * `buildQuery` writes an array in).
 *
 * A string with no `?` has no query and answers `{}` (a path is not a query).
 *
 * @param {string} url - Full URL or `?`-prefixed query string.
 * @returns {Object.<string, string>} Decoded key/value pairs.
 */
export const parseQuery = (url) => {
  const text = String(url ?? "");
  const queryIndex = text.indexOf("?");
  if (queryIndex === -1) return {};

  const params = {};
  const decode = (value) => {
    try {
      return decodeURIComponent(String(value).replace(/\+/g, " "));
    } catch {
      return String(value);
    }
  };

  text
    .slice(queryIndex + 1)
    .split("&")
    .forEach((param) => {
      const [key, ...valueParts] = param.split("=");
      const value = valueParts.join("=");
      if (!key) return;
      const name = decode(key);
      const decoded = value ? decode(value) : "";
      // A repeated key is a list (that is how buildQuery writes an array), so
      // the second value must not overwrite the first.
      if (params[name] === undefined) params[name] = decoded;
      else if (Array.isArray(params[name])) params[name].push(decoded);
      else params[name] = [params[name], decoded];
    });
  return params;
};

/**
 * Serializes a params object into a query string, without the leading `?`.
 *
 * `null` and `undefined` values are skipped instead of being written as the
 * words "null" / "undefined"; everything else is encoded the way
 * `URLSearchParams` encodes it (a space is `+`), which is what `parseQuery`
 * reads back.
 *
 * @param {Object.<string, *>} [params={}] - Values to serialize.
 * @returns {string} The query string, or `""` when nothing is left.
 */
export const buildQuery = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params || {})) {
    if (value === undefined || value === null) continue;
    // An array is a repeated key (?tag=a&tag=b), which parseQuery reads back
    // as an array.
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item === undefined || item === null) continue;
        search.append(key, String(item));
      }
      continue;
    }
    search.append(key, String(value));
  }
  return search.toString();
};

export default { parseQuery, buildQuery };
