/**
 * @file Image.js
 * @description Thin `<img>` wrapper that forwards all props to the factory.
 * Three props are handled here because they are not CSS the engine can apply:
 * `circular` picks a shape, and `downloadable` decides what a click does.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import {
  isReactive,
  reactiveKeyOf,
  resolveReactive,
} from "../widget-factory/reactiveValue.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { registerWidget } from "../tools/useState.js";

// Placeholder painted behind an image with no `src`: only the centred photo
// glyph on a transparent ground (no filled box), instead of the browser's
// broken-image icon. It is only background, so a later `src` paints over it.
const PLACEHOLDER_BG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23757575' d='M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 11l2.5 3.01L14.5 10l4.5 6H5l3.5-5z'/%3E%3C/svg%3E")`;
const PLACEHOLDER_SIZE = "48px";
// 1x1 transparent GIF: an <img> with NO src attribute makes Chrome paint its
// broken-image outline (thin segments hugging the box). A valid transparent
// pixel paints nothing, so the placeholder glyph background shows clean.
const TRANSPARENT_PIXEL =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/**
 * The name the browser offers when saving an image with no `downloadFileName`:
 * the last path segment of the URL, with the query string and fragment removed.
 * A `data:` URL has no path — its base64 tail is not a file name — so it gets a
 * neutral one.
 *
 * @param {string} src - Value of the `src` attribute.
 * @returns {string} A file name.
 */
const nameFromSrc = (src) => {
  const raw = String(src || "");
  if (!raw || raw.startsWith("data:")) return "image";
  const tail = raw.split("?")[0].split("#")[0].split("/").pop();
  return tail || "image";
};

/**
 * Saves the image under `name`.
 *
 * The `download` attribute is only honoured for a same-origin (or CORS-served)
 * image; for anything else the click would turn into a navigation, which is why
 * the anchor opens in a tab instead of replacing the app.
 *
 * @param {HTMLImageElement} img - The rendered image.
 * @param {string} name - File name to suggest.
 */
const saveImage = (img, name) => {
  const link = document.createElement("a");
  link.href = img.src;
  link.download = name;
  link.target = "_blank";
  link.rel = "noopener";
  link.click();
};

export const Image = (props = {}) => {
  const inputProps = props || {};
  // `fit` is now a proper style prop in translateProps (→ object-fit), so it
  // flows through the factory like any other CSS property. Only `circular`
  // needs special handling — it maps to borderRadius 50%.
  const { circular, downloadable, downloadFileName, fallback, ...rest } = inputProps;

  // An <img> with no alt is announced by its URL (or as a broken image). No
  // name given means decorative, which is exactly what alt="" says; a real
  // alt (in `rest`) is left alone.
  if (rest.alt === undefined) rest.alt = "";

  // Both download props are `special`: nothing routes them, so the factory
  // never sees them and cannot re-apply or re-subscribe them. They are read
  // here instead — resolved once (a live `useState` value is a *function*,
  // which is truthy, so an image bound to `false` would download without this),
  // kept in `boundKeys`, and re-applied through `composeUpdate` when a later
  // patch or store change arrives.
  const boundKeys = new Map();
  let canDownload = Boolean(resolveReactive(downloadable));
  let fileName = resolveReactive(downloadFileName);
  for (const key of ["downloadable", "downloadFileName"]) {
    const value = inputProps[key];
    if (!isReactive(value)) continue;
    const stateKey = reactiveKeyOf(value);
    if (stateKey) boundKeys.set(key, stateKey);
  }

  const resolvedSrc = resolveReactive(inputProps.src);
  const emptySrc = resolvedSrc == null || String(resolvedSrc).trim() === "";
  // A blank or missing src becomes the transparent pixel (see above): a
  // reactive src is left alone so its store subscription keeps working, and
  // a later real src paints over the pixel.
  if (!isReactive(inputProps.src) && emptySrc) rest.src = TRANSPARENT_PIXEL;

  const img = WidgetFactory({
    tag: "img",
    widgetName: "Image",
    // A photo with no explicit width keeps its intrinsic size; without a cap
    // it overflows a narrow column. Callers can still set their own width.
    maxWidth: "100%",
    // As a flex item, an <img>'s automatic minimum is its min-content: with a
    // fixed height that is height×ratio (a 150px-tall 3:2 photo floors at
    // 225px), so flex:1 siblings could not shrink and the row overflowed its
    // card, clipping the last image. minWidth:0 lets flex sizing rule; a
    // caller who wants the floor sets their own minWidth in rest.
    minWidth: 0,
    ...(circular ? { borderRadius: "50%" } : null),
    // No image yet: paint only the photo glyph, centred, with no fill box
    // (explicit background props in `rest` still win, and a later `src`
    // paints over it). `minHeight` keeps the glyph visible when the caller
    // sized only the width: a 0-height <img> would clip it away.
    ...(emptySrc && fallback === undefined
      ? {
          bgImage: PLACEHOLDER_BG,
          bgRepeat: "no-repeat",
          bgPosition: "center",
          bgSize: "48px 48px",
          minHeight: "48px",
        }
      : null),
    ...rest,
  });

  // A caller who set `cursor` themselves keeps their own value; this widget
  // only borrows the property while it is offering a save.
  const paintsCursor = rest.cursor == null;

  const offerSave = () => {
    saveImage(img, fileName ? String(fileName) : nameFromSrc(img.src));
  };

  let attached = false;
  const applyDownloadProps = () => {
    if (canDownload && !attached) {
      img.addEventListener("click", offerSave);
      attached = true;
    } else if (!canDownload && attached) {
      img.removeEventListener("click", offerSave);
      attached = false;
    }
    if (paintsCursor) img.style.cursor = canDownload ? "pointer" : "";
  };

  applyDownloadProps();

  composeUpdate(img, ["downloadable", "downloadFileName", "src"], (next = {}) => {
    if ("src" in next) {
      const v = next.src;
      const empty = !isReactive(v) && (v == null || String(v).trim() === "");
      img.setAttribute("src", empty ? TRANSPARENT_PIXEL : String(resolveReactive(v) ?? TRANSPARENT_PIXEL));
    }
    if ("downloadable" in next) canDownload = Boolean(resolveReactive(next.downloadable));
    if ("downloadFileName" in next) fileName = resolveReactive(next.downloadFileName);
    applyDownloadProps();
  });

  // After composing: `registerWidget` pushes the current store value through
  // `update`, which must be the composed one that routes these keys here. It
  // releases the subscription again on unmount.
  for (const [propName, stateKey] of boundKeys) {
    registerWidget(stateKey, img, propName);
  }

  // No fallback asked for: the image stays the element it always was.
  if (fallback === undefined || fallback === null) return img;

  // A fallback is a layer over the image, and an <img> has no children: the
  // public root becomes a wrapper only for the callers that asked for one.
  const host = WidgetFactory({
    tag: "div",
    widgetName: "Image",
    position: "relative",
    display: "inline-flex",
    maxWidth: "100%",
  });
  const layer = WidgetFactory({
    tag: "div",
    position: "absolute",
    inset: 0,
    display: "none",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    // The image keeps its own click (download) underneath.
    pointerEvents: "none",
    child: fallback,
  });

  const paintFallback = () => {
    const src = img.getAttribute("src");
    const broken = img.dataset.fbBroken === "1" || !src || src === TRANSPARENT_PIXEL;
    layer.style.display = broken ? "flex" : "none";
  };
  img.addEventListener("error", () => {
    img.dataset.fbBroken = "1";
    paintFallback();
  });
  img.addEventListener("load", () => {
    delete img.dataset.fbBroken;
    paintFallback();
  });

  host.appendChild(img);
  host.appendChild(layer);
  // The wrapper is the public root now, so an update meant for the image has
  // to reach it. composeUpdate forwards the image props without overwriting
  // the factory's own update.
  composeUpdate(host, ["src", "alt", "fit", "width", "height"], (next) => {
    img.update(next);
  });
  paintFallback();
  return host;
};

export default Image;
