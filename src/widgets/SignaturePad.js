/**
 * @file SignaturePad.js
 * @description A drawing surface for a signature, with a value and a clear action.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { Canvas } from "./Canvas.js";
import { Button } from "./Button.js";
import { Text } from "./Text.js";

/**
 * A signature pad.
 *
 * The surface is the `Canvas` widget (reused) drawn with pointer events at the
 * device pixel ratio, so the stroke is sharp on every screen. `getValue()`
 * returns a PNG data URL of the signature (or the last `setValue`), `clear()`
 * empties it, and `onChange` fires once per finished stroke and on the clear
 * button. `setValue` and `clear` are silent.
 *
 * @param {Object} [props]
 * @param {number} [props.width=320] - Surface width, in framework units.
 * @param {number} [props.height=160] - Surface height, in framework units.
 * @param {string} [props.penColor] - Stroke colour (defaults to the text token).
 * @param {number} [props.penWidth=2] - Stroke thickness.
 * @param {string} [props.backgroundColor] - Surface fill (it is part of the exported PNG).
 * @param {(value: string) => void} [props.onChange] - Called with the data URL after a stroke, and with `""` after clearing.
 * @param {boolean} [props.disabled=false]
 * @param {string} [props.ariaLabel="Firma"] - Accessible name of the surface.
 * @param {string} [props.hint="Firma aquí"] - Text beside the clear button.
 * @param {string} [props.clearText="Limpiar"]
 * @returns {HTMLElement} The root, with `getValue()`, `setValue()`, `clear()` and `isEmpty()`.
 */
export const SignaturePad = (props = {}) => {
  const {
    width = null,
    height = null,
    penColor = colors.text,
    penWidth = 2,
    backgroundColor = colors.surface,
    onChange,
    disabled = false,
    ariaLabel = "Firma",
    hint = "Firma aquí",
    clearText = "Limpiar",
    ...rest
  } = props;

  // Responsive by default (no width/height): the surface fills the container.
  // Explicit numbers keep the fixed authored size.
  const responsive = width == null || height == null;
  const w = Math.max(1, Number(width ?? 320));
  const h = Math.max(1, Number(height ?? 160));
  const dpr = (typeof window !== "undefined" && window.devicePixelRatio) || 1;
  let changeHandler = onChange;
  let saved = "";
  let dirty = false;
  let drawing = false;
  let strokeMoved = false;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "SignaturePad",
    display: "inline-flex",
    flexDirection: "column",
    gap: 8,
    width: "100%",
    maxWidth: "100%",
    boxSizing: "border-box",
    ...rest,
  });

  const surface = Canvas({
    width: responsive ? "100%" : w,
    height: responsive ? "100%" : h,
    bufferWidth: responsive ? undefined : Math.round(w * dpr),
    bufferHeight: responsive ? undefined : Math.round(h * dpr),
    pixelRatio: responsive ? "auto" : dpr,
    autoResize: responsive,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.border,
    touchAction: "none",
    cursor: disabled ? "not-allowed" : "crosshair",
  });
  surface.style.boxSizing = "border-box";
  if (responsive) {
    // The Canvas owns the buffer (autoResize + pixelRatio auto); this observer
    // only re-applies the transform and repaints the background after a box
    // change, so the drawing stays in CSS pixels and stays sharp.
    let raf = 0;
    const resizeSurface = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const rect = surface.getBoundingClientRect();
        const c = surface.getContext("2d");
        if (c) {
          c.setTransform(dpr, 0, 0, dpr, 0, 0);
          c.fillStyle = backgroundColor;
          c.fillRect(0, 0, rect.width, rect.height);
        }
      });
    };
    const observer = new ResizeObserver(resizeSurface);
    observer.observe(surface);
    resizeSurface();
    root.onUnmount(() => observer.disconnect());
  }
  surface.setAttribute("aria-label", ariaLabel);
  surface.setAttribute("tabindex", disabled ? "-1" : "0");
  if (disabled) surface.setAttribute("aria-disabled", "true");
  root.appendChild(surface);

  const ctx = surface.getContext("2d");
  if (ctx) ctx.scale(dpr, dpr);

  const paintBackground = () => {
    if (!ctx) return;
    const rect = surface.getBoundingClientRect();
    const cw = responsive ? (rect.width || w) : w;
    const ch = responsive ? (rect.height || h) : h;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, cw, ch);
    ctx.restore();
  };
  paintBackground();

  const footer = WidgetFactory({
    tag: "div",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  });
  root.appendChild(footer);
  footer.appendChild(Text({ text: hint, size: 12, color: colors.textSecondary }));
  const clearButton = Button({
    text: clearText,
    iconLeft: "delete",
    variant: "text",
    disabled,
    onPress: () => {
      root.clear();
      notify();
    },
  });
  footer.appendChild(clearButton);

  const notify = () => {
    if (typeof changeHandler === "function") changeHandler(root.getValue());
  };

  const positionOf = (event) => {
    const rect = surface.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const onDown = (event) => {
    if (disabled || !ctx) return;
    event.preventDefault();
    drawing = true;
    strokeMoved = false;
    saved = "";
    const { x, y } = positionOf(event);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    try {
      surface.setPointerCapture(event.pointerId);
    } catch {
      // A synthetic pointer has no capture target; the document still works.
    }
  };

  const onMove = (event) => {
    if (!drawing || !ctx) return;
    event.preventDefault();
    const { x, y } = positionOf(event);
    ctx.lineTo(x, y);
    ctx.stroke();
    strokeMoved = true;
    dirty = true;
  };

  const onUp = () => {
    if (!drawing) return;
    drawing = false;
    if (strokeMoved) notify();
  };

  surface.addEventListener("pointerdown", onDown);
  surface.addEventListener("pointermove", onMove);
  surface.addEventListener("pointerup", onUp);
  surface.addEventListener("pointercancel", onUp);
  surface.addEventListener("pointerleave", onUp);

  root.getValue = () => {
    if (dirty) return surface.toDataURL("image/png");
    return saved;
  };
  root.setValue = (next) => {
    saved = next ? String(next) : "";
    dirty = false;
    paintBackground();
    if (!saved || !ctx) return;
    const image = new Image();
    image.onload = () => {
      if (saved !== next) return;
      const rect = surface.getBoundingClientRect();
      const cw = responsive ? (rect.width || w) : w;
      const ch = responsive ? (rect.height || h) : h;
      ctx.drawImage(image, 0, 0, cw, ch);
    };
    image.src = saved;
  };
  root.clear = () => {
    saved = "";
    dirty = false;
    strokeMoved = false;
    paintBackground();
  };
  root.isEmpty = () => !dirty && !saved;

  composeUpdate(root, ["onChange"], (next) => {
    if (next.onChange !== undefined) changeHandler = next.onChange;
  });

  root.onUnmount(() => {
    surface.removeEventListener("pointerdown", onDown);
    surface.removeEventListener("pointermove", onMove);
    surface.removeEventListener("pointerup", onUp);
    surface.removeEventListener("pointercancel", onUp);
    surface.removeEventListener("pointerleave", onUp);
  });

  return root;
};

export default SignaturePad;
