/**
 * @file barcode.js
 * @description Barcode scanning from an image: the platform BarcodeDetector
 *   when present, with a pure-JS QR decoder fallback for clean images.
 */

// QR error-correction tables: [dataCodewords, ecCodewordsPerBlock, blocks].
// Mirrors src/widgets/QRCode.js so the fallback decoder and the generator agree.
const EC_TABLE = {
  1: { L: [19, 7, 1], M: [16, 10, 1], Q: [13, 13, 1], H: [9, 17, 1] },
  2: { L: [34, 10, 1], M: [28, 16, 1], Q: [22, 22, 1], H: [16, 28, 1] },
  3: { L: [55, 15, 1], M: [44, 26, 1], Q: [34, 18, 2], H: [26, 22, 2] },
  4: { L: [80, 20, 1], M: [64, 18, 2], Q: [48, 26, 2], H: [36, 16, 4] },
  5: { L: [108, 26, 1], M: [86, 24, 2], Q: [62, 18, 4], H: [46, 22, 2] },
  6: { L: [136, 18, 2], M: [108, 16, 4], Q: [76, 24, 4], H: [60, 28, 4] },
  7: { L: [156, 20, 2], M: [124, 18, 4], Q: [88, 18, 6], H: [66, 26, 4] },
  8: { L: [194, 24, 2], M: [154, 22, 2], Q: [110, 22, 4], H: [86, 26, 4] },
  9: { L: [232, 30, 2], M: [182, 22, 3], Q: [132, 20, 4], H: [100, 24, 4] },
  10: { L: [274, 18, 4], M: [216, 26, 4], Q: [154, 24, 6], H: [122, 28, 6] },
};

const ALIGN_POS = {
  1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30],
  6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
};

// The two format-info bits (ecBits) in index order 0..3.
const EC_LEVELS = ["M", "L", "H", "Q"];

const MASK_FNS = [
  (r, c) => (r + c) % 2 === 0,
  (r, c) => r % 2 === 0,
  (r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

const ALNUM_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";

// GF(256) with the QR polynomial x^8 + x^4 + x^3 + x^2 + 1, for the Reed-Solomon
// syndrome check (a sampled matrix with a bit error is rejected, not decoded to noise).
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();
const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]);

const blockIsValid = (block, ecCount) => {
  for (let i = 0; i < ecCount; i++) {
    const x = GF_EXP[i];
    let value = 0;
    for (const byte of block) value = gfMul(value, x) ^ byte;
    if (value !== 0) return false;
  }
  return true;
};

// ---------------------------------------------------------------------------
// Small QR decoder (clean images, versions 1-10)
// ---------------------------------------------------------------------------

/** Otsu's threshold from the luminance histogram. */
const otsuThreshold = (luma) => {
  const hist = new Uint32Array(256);
  for (let i = 0; i < luma.length; i++) hist[luma[i]]++;
  const total = luma.length;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sumB = 0;
  let weightB = 0;
  let best = -1;
  let threshold = 127;
  for (let i = 0; i < 256; i++) {
    weightB += hist[i];
    if (!weightB) continue;
    const weightF = total - weightB;
    if (!weightF) break;
    sumB += i * hist[i];
    const meanB = sumB / weightB;
    const meanF = (sum - sumB) / weightF;
    const between = weightB * weightF * (meanB - meanF) * (meanB - meanF);
    if (between > best) {
      best = between;
      threshold = i;
    }
  }
  return threshold;
};

/** Samples a module grid from the dark-pixel bounding box. */
const sampleMatrix = (dark, width, height, minX, minY, boxWidth, boxHeight, size) => {
  const matrix = Array.from({ length: size }, () => new Uint8Array(size));
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const x = Math.min(width - 1, Math.max(0, Math.floor(minX + ((c + 0.5) * boxWidth) / size)));
      const y = Math.min(height - 1, Math.max(0, Math.floor(minY + ((r + 0.5) * boxHeight) / size)));
      matrix[r][c] = dark[y * width + x] ? 1 : 0;
    }
  }
  return matrix;
};

/** Share of the three 7x7 finder patterns that match the expected shape. */
const finderScore = (matrix, size) => {
  let matches = 0;
  let total = 0;
  const check = (row, col) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const expected =
          r === 0 || r === 6 || c === 0 || c === 6
            ? 1
            : r >= 2 && r <= 4 && c >= 2 && c <= 4
              ? 1
              : 0;
        total++;
        if (matrix[row + r][col + c] === expected) matches++;
      }
    }
  };
  check(0, 0);
  check(0, size - 7);
  check(size - 7, 0);
  return matches / total;
};

/** Format-info cell positions, in the order the generator writes the 15 bits. */
const formatPositions = (size) => [
  [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]],
  [[size - 1, 8], [size - 2, 8], [size - 3, 8], [size - 4, 8], [size - 5, 8], [size - 6, 8], [size - 7, 8], [8, size - 8], [8, size - 7], [8, size - 6], [8, size - 5], [8, size - 4], [8, size - 3], [8, size - 2], [8, size - 1]],
];

const readFormatFrom = (matrix, positions) => {
  let bits = 0;
  for (const [r, c] of positions) bits = (bits << 1) | matrix[r][c];
  const value = bits ^ 0x5412;
  let bch = (value >> 10) << 10;
  for (let i = 14; i >= 10; i--) if ((bch >> i) & 1) bch ^= 0x537 << (i - 10);
  if ((bch & 0x3ff) !== (value & 0x3ff)) return null;
  const data = value >> 10;
  return { ecLevel: EC_LEVELS[(data >> 3) & 0b11], mask: data & 0b111 };
};

const readFormatInfo = (matrix, size) => {
  for (const positions of formatPositions(size)) {
    const result = readFormatFrom(matrix, positions);
    if (result) return result;
  }
  return null;
};

/** Function-pattern cells, mirroring the generator's reservation order. */
const reservedMap = (size, version) => {
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));
  const mark = (r, c) => {
    if (r >= 0 && r < size && c >= 0 && c < size) reserved[r][c] = 1;
  };
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      mark(r, c);
      mark(r, size - 8 + c);
      mark(size - 8 + r, c);
    }
  }
  for (let i = 8; i < size - 8; i++) {
    mark(6, i);
    mark(i, 6);
  }
  mark(size - 8, 8);
  const ap = ALIGN_POS[version] || [];
  for (const r of ap) {
    for (const c of ap) {
      if (reserved[r][c] || r === 6 || c === 6) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) mark(r + dr, c + dc);
      }
    }
  }
  for (let i = 0; i < 9; i++) {
    mark(8, i);
    mark(i, 8);
  }
  for (let i = size - 8; i < size; i++) {
    mark(8, i);
    mark(i, 8);
  }
  return reserved;
};

/** Reads the unmasked data modules in the same zigzag order the generator writes. */
const readCodewords = (matrix, size, reserved, maskId, needed) => {
  const maskFn = MASK_FNS[maskId];
  const bits = [];
  let goingUp = true;
  let col = size - 1;
  const limit = needed * 8;
  while (col > 0 && bits.length < limit) {
    if (col === 6) col--;
    for (let rowOffset = 0; rowOffset < size && bits.length < limit; rowOffset++) {
      const row = goingUp ? size - 1 - rowOffset : rowOffset;
      for (let c = col; c >= col - 1; c--) {
        if (reserved[row][c]) continue;
        let bit = matrix[row][c];
        if (maskFn(row, c)) bit ^= 1;
        bits.push(bit);
        if (bits.length >= limit) break;
      }
    }
    goingUp = !goingUp;
    col -= 2;
  }
  const codewords = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    codewords.push(byte);
  }
  return codewords;
};

/** Inverse of the generator's block interleaving. */
const deinterleave = (codewords, dataCodewords, ecPerBlock, numBlocks) => {
  const blockSize = Math.floor(dataCodewords / numBlocks);
  const extraBlocks = dataCodewords - blockSize * numBlocks;
  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < numBlocks; b++) {
    const len = b < numBlocks - extraBlocks ? blockSize : blockSize + 1;
    dataBlocks.push(new Array(len));
    ecBlocks.push(new Array(ecPerBlock));
  }
  let index = 0;
  const maxData = Math.max(...dataBlocks.map((block) => block.length));
  for (let i = 0; i < maxData; i++) {
    for (let b = 0; b < numBlocks; b++) {
      if (i < dataBlocks[b].length) dataBlocks[b][i] = codewords[index++];
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (let b = 0; b < numBlocks; b++) ecBlocks[b][i] = codewords[index++];
  }
  return { dataBlocks, ecBlocks };
};

/** Reads numeric, alphanumeric and byte segments out of the data codewords. */
const parsePayload = (bytes, version) => {
  const bits = [];
  for (const byte of bytes) for (let i = 7; i >= 0; i--) bits.push((byte >> i) & 1);
  let pos = 0;
  const take = (n) => {
    if (pos + n > bits.length) return null;
    let value = 0;
    for (let i = 0; i < n; i++) value = (value << 1) | bits[pos++];
    return value;
  };
  let out = "";
  while (pos + 4 <= bits.length) {
    const mode = take(4);
    if (mode === 0) break;
    if (mode === 4) {
      const countBits = version < 10 ? 8 : 16;
      const count = take(countBits);
      if (count === null) return null;
      const buf = new Uint8Array(count);
      for (let i = 0; i < count; i++) {
        const byte = take(8);
        if (byte === null) return null;
        buf[i] = byte;
      }
      out += typeof TextDecoder !== "undefined" ? new TextDecoder().decode(buf) : String.fromCharCode(...buf);
    } else if (mode === 1) {
      let count = take(version < 10 ? 10 : 12);
      if (count === null) return null;
      while (count >= 3) {
        const value = take(10);
        if (value === null) return null;
        out += String(value).padStart(3, "0");
        count -= 3;
      }
      if (count === 2) {
        const value = take(7);
        if (value === null) return null;
        out += String(value).padStart(2, "0");
      } else if (count === 1) {
        const value = take(4);
        if (value === null) return null;
        out += String(value);
      }
    } else if (mode === 2) {
      let count = take(version < 10 ? 9 : 11);
      if (count === null) return null;
      while (count >= 2) {
        const value = take(11);
        if (value === null) return null;
        out += ALNUM_CHARS[Math.floor(value / 45)] + ALNUM_CHARS[value % 45];
        count -= 2;
      }
      if (count === 1) {
        const value = take(6);
        if (value === null) return null;
        out += ALNUM_CHARS[value];
      }
    } else if (mode === 7) {
      const first = take(8);
      if (first === null) return null;
      if ((first & 0x80) === 0) {
        // 1-byte ECI designator
      } else if ((first & 0xc0) === 0x80) take(8);
      else if ((first & 0xe0) === 0xc0) take(16);
      else return null;
    } else {
      return null;
    }
  }
  return out;
};

/**
 * Decodes one clean QR code from raw pixels.
 *
 * The bounding box of the dark pixels is the symbol (the three finder patterns
 * touch every side), the candidate grid size is chosen by how well the finder
 * patterns match, the format info gives the level and mask, and the payload is
 * read back in the generator's own order. Reed-Solomon syndromes are checked so
 * a mis-sampled matrix is rejected instead of returning garbage. Returns null
 * when the image has no readable QR (or one with perspective/noise).
 *
 * @param {ImageData} imageData
 * @returns {Array<{value: string, format: string}>|null}
 */
export const decodeQRImage = (imageData) => {
  if (!imageData || !imageData.data || !imageData.width || !imageData.height) return null;
  const { data, width, height } = imageData;
  const luma = new Uint8Array(width * height);
  for (let i = 0, p = 0; i < luma.length; i++, p += 4) {
    luma[i] = data[p + 3] < 128
      ? 255
      : Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
  }
  const threshold = otsuThreshold(luma);
  const dark = new Uint8Array(luma.length);
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (luma[i] > threshold) continue;
      dark[i] = 1;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) return null;
  const boxWidth = maxX - minX + 1;
  const boxHeight = maxY - minY + 1;
  if (boxWidth < 21 || boxHeight < 21) return null;
  if (Math.abs(boxWidth - boxHeight) > Math.max(boxWidth, boxHeight) * 0.2) return null;

  let best = null;
  for (let version = 1; version <= 10; version++) {
    const size = version * 4 + 17;
    const matrix = sampleMatrix(dark, width, height, minX, minY, boxWidth, boxHeight, size);
    const score = finderScore(matrix, size);
    if (!best || score > best.score) best = { version, size, matrix, score };
  }
  if (!best || best.score < 0.9) return null;

  const { version, size, matrix } = best;
  const format = readFormatInfo(matrix, size);
  if (!format) return null;
  const table = EC_TABLE[version] && EC_TABLE[version][format.ecLevel];
  if (!table) return null;
  const [dataCodewords, ecPerBlock, numBlocks] = table;
  const needed = dataCodewords + ecPerBlock * numBlocks;
  const reserved = reservedMap(size, version);
  const codewords = readCodewords(matrix, size, reserved, format.mask, needed);
  if (codewords.length < needed) return null;
  const { dataBlocks, ecBlocks } = deinterleave(codewords, dataCodewords, ecPerBlock, numBlocks);
  for (let b = 0; b < numBlocks; b++) {
    if (!blockIsValid([...dataBlocks[b], ...ecBlocks[b]], ecPerBlock)) return null;
  }
  const value = parsePayload(dataBlocks.flat(), version);
  if (value === null || value === "") return null;
  return [{ value, format: "qr_code" }];
};

// ---------------------------------------------------------------------------
// Image sources
// ---------------------------------------------------------------------------

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("scanImage: the image could not be loaded"));
    img.src = src;
  });

const imageSize = (source) => ({
  width: source.naturalWidth || source.videoWidth || source.width || 0,
  height: source.naturalHeight || source.videoHeight || source.height || 0,
});

/** Reads the pixels of an image-ish source into an ImageData. */
const readPixels = async (source) => {
  if (!source) throw new Error("scanImage: an image source is required");
  if (typeof ImageData !== "undefined" && source instanceof ImageData) return source;

  let drawable = source;
  let revoke = null;
  let owned = false;
  if (typeof Blob !== "undefined" && source instanceof Blob) {
    if (typeof createImageBitmap === "function") {
      drawable = await createImageBitmap(source);
      owned = true;
    } else {
      revoke = URL.createObjectURL(source);
      drawable = await loadImage(revoke);
    }
  } else if (typeof source === "string") {
    drawable = await loadImage(source);
  }

  try {
    if (typeof drawable.getContext === "function" && drawable.width && drawable.height) {
      const ctx = drawable.getContext("2d");
      if (ctx) return ctx.getImageData(0, 0, drawable.width, drawable.height);
    }
    const { width, height } = imageSize(drawable);
    if (!width || !height) throw new Error("scanImage: the image has no size yet");
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(drawable, 0, 0, width, height);
    return ctx.getImageData(0, 0, width, height);
  } finally {
    if (revoke) URL.revokeObjectURL(revoke);
    if (owned && drawable && typeof drawable.close === "function") drawable.close();
  }
};

/** Builds the platform detector, if the browser (or options.detector) has one. */
const makeDetector = (options) => {
  if (options.detector && typeof options.detector.detect === "function") return options.detector;
  const Detector = globalThis.BarcodeDetector;
  if (typeof Detector !== "function") return null;
  try {
    return new Detector(options.formats ? { formats: options.formats } : undefined);
  } catch (error) {
    try {
      return new Detector();
    } catch (fallbackError) {
      return null;
    }
  }
};

const toCode = (raw) => ({
  value: String(raw.rawValue ?? raw.value ?? ""),
  format: raw.format || "unknown",
  boundingBox: raw.boundingBox || null,
  cornerPoints: raw.cornerPoints || null,
});

/**
 * Scans barcodes and QR codes out of a still image.
 *
 * The source may be a File/Blob, an image URL or data URL, an Image, a canvas,
 * an ImageBitmap or ImageData. The platform BarcodeDetector is used when present
 * (any supported format, multiple codes per image, bounding boxes for an
 * overlay); without it, or when it finds nothing, the built-in QR decoder reads
 * clean QR images. Every code found is also handed to options.onScan(value, format,
 * code).
 *
 * @param {File|Blob|string|HTMLImageElement|HTMLCanvasElement|ImageBitmap|ImageData} source
 * @param {Object} [options]
 * @param {string[]} [options.formats] - Platform format names, e.g. ["qr_code", "ean_13"].
 * @param {(value: string, format: string, code: Object) => void} [options.onScan]
 * @param {{detect: Function}} [options.detector] - An explicit detector (e.g. one constructed once).
 * @returns {Promise<{ok: boolean, method: "detector"|"qr"|"none", codes: Array<{value: string, format: string, boundingBox: any, cornerPoints: any}>, value: string|null, format: string|null}>}
 */
export const scanImage = async (source, options = {}) => {
  const detector = makeDetector(options);
  let codes = [];
  let method = "none";

  if (detector) {
    try {
      const input = typeof source === "string" ? await loadImage(source) : source;
      const found = await detector.detect(input);
      codes = (found || []).map(toCode).filter((code) => code.value);
      if (codes.length) method = "detector";
    } catch (error) {
      codes = [];
    }
  }

  if (!codes.length) {
    try {
      const pixels = await readPixels(source);
      const decoded = decodeQRImage(pixels);
      if (decoded && decoded.length) {
        codes = decoded.map((code) => ({ ...code, boundingBox: null, cornerPoints: null }));
        method = "qr";
      }
    } catch (error) {
      codes = [];
    }
  }

  if (typeof options.onScan === "function") {
    for (const code of codes) options.onScan(code.value, code.format, code);
  }
  const first = codes[0] || null;
  return {
    ok: codes.length > 0,
    method,
    codes,
    value: first ? first.value : null,
    format: first ? first.format : null,
  };
};

export default scanImage;
