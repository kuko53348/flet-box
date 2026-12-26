/**
 * @file tests/visualMeasure.js
 * @description
 * The one measurement shared by the visual baseline pages (`visual.html` and
 * `visual-surfaces.html`). Both pages pin the root font-size, family and
 * line-height; this module turns the mounted rows into the same fingerprint
 * shape `scripts/check-visual.mjs` compares against the baseline.
 */

export const round2 = (n) => Math.round(n * 2) / 2;

/**
 * The colour actually painted behind an element: its own background when it
 * has one, otherwise the closest ancestor that does.
 *
 * @param {HTMLElement} el
 * @returns {string} An `rgb(r, g, b)` string.
 */
export const effectiveBackground = (el) => {
  let node = el;
  while (node && node.nodeType === 1) {
    const bg = getComputedStyle(node).backgroundColor;
    if (bg && bg !== "transparent" && !/rgba\(0, 0, 0, 0\)/.test(bg)) return bg;
    node = node.parentElement;
  }
  return getComputedStyle(document.body).backgroundColor || "rgb(255, 255, 255)";
};

/**
 * The WCAG contrast ratio between two `rgb()` strings.
 *
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export const contrast = (a, b) => {
  const parse = (value) => {
    const m = /rgba?\(([^)]+)\)/.exec(value || "");
    if (!m) return [0, 0, 0];
    const [r, g, bl] = m[1].split(",").map((n) => parseFloat(n));
    return [r, g, bl];
  };
  const lum = (rgb) =>
    rgb
      .map((c) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      })
      .reduce((acc, c, i) => acc + c * [0.2126, 0.7152, 0.0722][i], 0);
  const l1 = lum(parse(a));
  const l2 = lum(parse(b));
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  return Math.round(ratio * 100) / 100;
};

/**
 * The fingerprint of one widget: what it looks like, in numbers.
 *
 * `data-fb-v-box` records width for widgets whose size the framework pins;
 * `data-fb-v-text` drops height for inline roots whose line box belongs to
 * the font.
 *
 * @param {HTMLElement} el
 * @returns {object}
 */
export const measure = (el) => {
  const cs = getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  const out = {
    bg: cs.backgroundColor,
    fg: cs.color,
    border: `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`,
    radius: cs.borderRadius,
    font: `${cs.fontSize} ${cs.fontWeight} ${cs.lineHeight}`,
    pad: cs.padding,
    h: round2(rect.height),
    contrast: contrast(cs.color, effectiveBackground(el)),
  };
  if (el.getAttribute("data-fb-v-box")) out.w = round2(rect.width);
  if (el.getAttribute("data-fb-v-text")) delete out.h;
  return out;
};

/**
 * Measures every `[data-fb-v]` element after fonts and layout settle and
 * publishes `window.__VISUAL = { theme, items }`.
 *
 * @param {string} theme
 */
export const publishVisual = async (theme) => {
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  const items = {};
  for (const el of document.querySelectorAll("[data-fb-v]")) {
    items[el.getAttribute("data-fb-v")] = measure(el);
  }
  window.__VISUAL = { theme, items };
  document.title = "flet-box — visual baseline ready";
};
