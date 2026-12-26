// src/components/flet-box/utils/themes.js
import { readableInk } from "./readableInk.js";
import { color } from "../tools/color.js";
import { ACCENT_PRESETS, accentSurfaces, accentTokens, accentStop } from "./colors.js";
import { reportFailure } from "../services/errorJournal.js";

// ========== DEFAULT COLORS (static, safe) ==========
const DEFAULT_COLORS = {
  // #6366f1 put white on 4.47:1 — a hair under AA for a button label. Two units
  // darker measures 4.55:1, the same indigo, and every brand button passes.
  primary: "#6165ef",
  secondary: "#8b5cf6",
  success: "#10b981",
  warning: "#f59e0b",
  // The readable greens and ambers, same rule as the red below: #10b981 and
  // #f59e0b carry white at 2.54:1 and 2.15:1, so they are dots and borders. These
  // are the ones a person can read or press — 5.48:1 and 5.02:1, both directions.
  successStrong: "#047857",
  warningStrong: "#b45309",
  // #ef4444 is the error *signal*: a badge, an icon, a border. As words on a
  // white page it measures 3.76:1, which is not AA, and white on it is 3.76 too.
  danger: "#ef4444",
  // The red a person can read and press: 6.47:1 against white in both directions,
  // so it is legal as the label of a delete and as the plate under white words.
  dangerStrong: "#b91c1c",
  // `*Strong` answers "what may I write words in?" and its answer moves with the
  // theme; `*Plate` answers "what may I fill, with white words on it?" and stays
  // deep everywhere. On a light page the two are the same red — #b91c1c reads at
  // 6.47:1 and carries white at 6.47:1 — so the light values below coincide with
  // the Strong ones on purpose. On a dark page they part: the readable red is
  // light, the plate behind white has to be dark.
  successPlate: "#047857",
  warningPlate: "#b45309",
  dangerPlate: "#b91c1c",
  // `info` had no readable sibling and it showed: a filled chip, a selected page
  // or a tooltip that asks for `colors.info` paints white on #3b82f6, which is
  // 3.68:1. This is the blue that carries the label — 6.70:1 in both directions.
  infoStrong: "#1d4ed8",
  infoPlate: "#1d4ed8",
  info: "#3b82f6",
  background: "#ffffff",
  surface: "#f8fafc",
  card: "#ffffff",
  text: "#0f172a",
  textSecondary: "#64748b",
  textDisabled: "#94a3b8",
  // What to write on a `primary` fill. White measures 4.55:1 on #6165ef.
  onPrimary: "#ffffff",
  // What to write on a `secondary` fill (badges, tooltips). Neutral secondary is
  // a dark plate in both themes, so its ink is white as well.
  onSecondary: "#ffffff",
  // The soft brand tint a card or icon chip uses instead of `primary + '15'`.
  primaryBg: "#eef2ff",
  // Categorical chart palette (shadcn-style chart-1..5). Chart, CircularChart
  // and Rings cycle through it by default and read it live from the theme.
  chart1: "#2563eb",
  chart2: "#10b981",
  chart3: "#f59e0b",
  chart4: "#8b5cf6",
  chart5: "#ef4444",
  // Glass is a translucent surface meant to sit over content with
  // `backdropFilter`. It is a token and not an `rgba()` in the app for the same
  // reason as every other color: the theme has to be able to move it, and the
  // app's clean-UI gate rejects a hand-written literal (`RAW_COLOR`).
  glass: "rgba(255, 255, 255, 0.66)",
  glassBorder: "rgba(255, 255, 255, 0.75)",
  border: "#e2e8f0",
  // The ring around whatever the keyboard is on. It is a token for the same
  // reason the rim is one: the theme has to be able to move it. It answers to
  // WCAG 2.2's 3:1 against the surface it is drawn on, which `#1d4ed8` clears at
  // 6.4:1 on this boot page and 6.4:1 on its `surface`. It is deliberately not
  // `primary`: in both shipped palettes the brand plate is neutral zinc, so a
  // brand-coloured ring would read as "this is selected" instead of "this is
  // where my keys are".
  focusRing: "#1d4ed8",
  gray50: "#f8fafc",
  gray100: "#f1f5f9",
  gray200: "#e2e8f0",
  gray300: "#cbd5e1",
  gray400: "#94a3b8",
  gray500: "#64748b",
  gray600: "#475569",
  gray700: "#334155",
  gray800: "#1e293b",
  gray900: "#0f172a",
  overlay: "rgba(0, 0, 0, 0.4)",
  shadow: "rgba(0, 0, 0, 0.1)",
  divider: "#eeeeee",
  error: "#ff3b30",
  errorBg: "#ffe5e5",
  successBg: "#e5f5e5",
  warningBg: "#fff5e5",
  infoBg: "#e5f5ff",
};

// ========== EXPORT colors (always defined) ==========
export let colors = { ...DEFAULT_COLORS };

// ========== PALETTES ==========
export const palettes = {
  light: {
    // Chakra's neutral scale: a white page, #09090B ink, #E4E4E7 hairlines,
    // #FAFAFA panels and a near-black solid for everything selected or primary.
    // `primary` is the plate under a checked box, an active page, a filled chip
    // and the slider fill, so it has to be dark enough to carry its label:
    // #18181B measures 17.3:1 with white, and reads as ink on the page too.
    primary: "#18181b",
    secondary: "#52525b",
    success: "#10b981",
    warning: "#f59e0b",
    danger: "#ef4444",
    dangerStrong: "#b91c1c",
    successStrong: "#047857",
    warningStrong: "#b45309",
    // On a white page the readable red and the plate under white words are the
    // same red, so the plates repeat the Strong values rather than inventing a
    // fourth tone that no one would notice the difference from.
    dangerPlate: "#b91c1c",
    successPlate: "#047857",
    warningPlate: "#b45309",
    infoStrong: "#1d4ed8",
    infoPlate: "#1d4ed8",
    info: "#3b82f6",
    // The alert tints, and the red the word "error" names. `check-ui` tells an app
    // that "`colors.primaryBg`, `colors.errorBg` and friends are the tints" and the
    // boot palette has had these five since the start, but the light palette did
    // not — so an app that themed its alerts the framework way lost every tint the
    // moment it booted into light (`colors.errorBg` came back `undefined`, and a
    // `bgColor` of undefined is no background at all). Dark answered them first
    // because a pale pink fill is unreadable on a black page and had to be
    // invented; this is the same idea read from the light end: the tint is nearly
    // white, so the ink on it is the `*Strong` of that hue — 5.91, 5.21, 4.84 and
    // 6.16:1 in order, all over the AA line — and the page ink `#09090B` sits on
    // all four at 18:1 and up.
    error: "#ef4444",
    errorBg: "#fef2f2",
    successBg: "#ecfdf5",
    warningBg: "#fffbeb",
    infoBg: "#eff6ff",
    background: "#ffffff",
    surface: "#fafafa",
    card: "#ffffff",
    text: "#09090b",
    // What to write on a `primary` fill. This is the theme's answer, not the
    // widget's: `#18181B` is dark, so its ink is white.
    onPrimary: "#ffffff",
    // Badges and tooltips sit on `secondary` (#52525B), dark enough for white.
    onSecondary: "#ffffff",
    // The soft neutral tint a card or icon chip uses instead of `primary + '15'`.
    primaryBg: "#f4f4f5",
    // Categorical chart palette (shadcn-style chart-1..5).
    chart1: "#2563eb",
    chart2: "#10b981",
    chart3: "#f59e0b",
    chart4: "#8b5cf6",
    chart5: "#ef4444",
    glass: "rgba(255, 255, 255, 0.78)",
    glassBorder: "rgba(9, 9, 11, 0.10)",
    textSecondary: "#52525b",
    textDisabled: "#a1a1aa",
    border: "#e4e4e7",
    // The blue is this palette's own `infoStrong`, measured 6.70:1 on the page,
    // 6.42:1 on `surface` and 6.10:1 on `primaryBg` — over the 3:1 a focus
    // indicator needs wherever it lands, and never mistaken for the zinc plate.
    focusRing: "#1d4ed8",
    gray50: "#fafafa",
    gray100: "#f4f4f5",
    gray200: "#e4e4e7",
    gray300: "#d4d4d8",
    gray400: "#a1a1aa",
    gray500: "#71717a",
    gray600: "#52525b",
    gray700: "#3f3f46",
    gray800: "#27272a",
    gray900: "#18181b",
    divider: "#e4e4e7",
    overlay: "rgba(0, 0, 0, 0.5)",
    shadow: "rgba(0, 0, 0, 0.08)",
  },
  dark: {
    // The same zinc ladder read from the other end: #09090B page, #18181B cards
    // and bars, #27272A hairlines, #A1A1AA secondary words. Every surface token
    // is a true grey, so any widget that paints `surface`, `card`, `gray*` or
    // `border` lands on the same black/grey/white hierarchy; only the semantic
    // signals below keep a hue.
    //
    // `primary` is the inverse of the light theme: a near-white solid whose
    // labels are the page ink (#09090B on #FAFAFA = 17.4:1). That is the same
    // solid Chakra paints in dark mode, and it only works because a widget that
    // writes on a primary fill asks the theme — `colors.onPrimary` — instead of
    // assuming white.
    primary: "#fafafa",
    secondary: "#71717a",
    success: "#10b981",
    warning: "#fbbf24",
    danger: "#f87171",
    // On this page "the tone a person can read" is the light one, because the
    // page is dark: #fca5a5 measures 9.33:1 on a card, 10.48:1 on the page, and
    // the base signal #f87171 is already readable at 6.40:1. `*Strong` keeps its
    // promise here — the red you may write words in — it just points the other
    // way down the ladder than it does on a white page.
    dangerStrong: "#fca5a5",
    successStrong: "#34d399",
    warningStrong: "#fcd34d",
    // The deep plates are the tokens that used to hide inside `*Strong`. A badge
    // or a completed step is a fill carrying white words, which on this page means
    // going dark: white on #7f1d1d is 10.02:1, on #14532d 9.11:1, on #78350f 9.07:1.
    dangerPlate: "#7f1d1d",
    successPlate: "#14532d",
    warningPlate: "#78350f",
    // The same pair for the blue: #93c5fd is the word a person reads on this page
    // (11.03:1), #1e40af is the plate a white label sits on (8.72:1).
    infoStrong: "#93c5fd",
    infoPlate: "#1e40af",
    // The alert tints are a *fill*, and a pale pink fill is the wrong answer on a
    // black page: `#fafafa` on `#ffe5e5` measures 1.14:1, so an error card that
    // used to be painted from the boot value went unreadable in dark mode. These
    // are the same deep tints a generated app's own palette declares, so an app
    // that themes its alert the framework way and one that themes it by hand land
    // on one number: the Strong ink of that hue sits on them at 6.04–10.51:1.
    error: "#f87171",
    errorBg: "#3b1113",
    successBg: "#0c2f22",
    warningBg: "#33230a",
    infoBg: "#12263c",
    info: "#60a5fa",
    background: "#09090b",
    surface: "#18181b",
    card: "#18181b",
    text: "#fafafa",
    onPrimary: "#09090b",
    // `secondary` stays a mid grey so badges and tooltips can carry white
    // (4.6:1 on #71717A) while it still reads as ink on the surface.
    onSecondary: "#ffffff",
    primaryBg: "#27272a",
    // Categorical chart palette (shadcn-style chart-1..5), lifted for dark.
    chart1: "#60a5fa",
    chart2: "#34d399",
    chart3: "#fbbf24",
    chart4: "#a78bfa",
    chart5: "#f87171",
    // A dark pane with a light rim, at the same alpha as the light token.
    glass: "rgba(24, 24, 27, 0.72)",
    glassBorder: "rgba(250, 250, 250, 0.12)",
    textSecondary: "#a1a1aa",
    textDisabled: "#52525b",
    border: "#27272a",
    // Points the other way down the ladder like every other token here: this is
    // dark's `infoStrong`, 11.03:1 on the page and 9.82:1 on a card.
    focusRing: "#93c5fd",
    gray50: "#111111",
    gray100: "#1f1f1f",
    gray200: "#27272a",
    gray300: "#3f3f46",
    gray400: "#52525b",
    gray500: "#71717a",
    gray600: "#a1a1aa",
    gray700: "#d4d4d8",
    gray800: "#e4e4e7",
    gray900: "#fafafa",
    divider: "#27272a",
    overlay: "rgba(0, 0, 0, 0.72)",
    shadow: "rgba(0, 0, 0, 0.6)",
  },
};

// ========== SUBSCRIBERS ==========
const themeSubscribers = [];

/**
 * Subscribes a callback to theme change events.
 * @param {function(Object): void} callback - Function called with the live `colors` object (the same reference every time, mutated in place) on every theme change.
 * @returns {function(): void} Unsubscribe function — call it to remove the listener.
 * @example
 * const unsub = subscribeTheme((colors) => console.log(colors.primary));
 * unsub(); // stop listening
 */
export const subscribeTheme = (callback) => {
  if (typeof callback === "function") {
    themeSubscribers.push(callback);
  }
  return () => {
    const index = themeSubscribers.indexOf(callback);
    if (index > -1) themeSubscribers.splice(index, 1);
  };
};

/**
 * Notifies all registered theme subscribers of a color change.
 * Errors thrown by individual subscribers are caught and warned.
 * @private
 */
const notifyThemeChange = () => {
  // A copy: a subscriber that unsubscribes itself mid-notify used to skip the
  // next subscriber in line.
  [...themeSubscribers].forEach((cb) => {
    try {
      cb(colors);
    } catch (error) {
      reportFailure(error, { phase: "theme", widgetName: "Theme", event: "theme" });
    }
  });
};

// A theme name (or accent id) may arrive wrapped in a Ram reactive value: a
// `useState` handle is a function carrying `_value`, and the setters below
// read it the way a component read would instead of treating the function
// itself as a palette name.
const resolveThemeValue = (theme) => {
  if (typeof theme === "function") {
    try {
      return theme();
    } catch {
      return theme.valueOf?. () ?? theme;
    }
  }
  if (theme && typeof theme === "object" && theme._isReactive) {
    return theme._value ?? theme.valueOf?. () ?? theme;
  }
  return theme;
};

/**
 * The palette actually painted right now, or `null` before the first apply.
 * `getTheme()` only ever answers the light/dark *preference* (storage/OS), so
 * after `applyPalette("brand")` the two disagree — and every repaint helper
 * that asked `getTheme()` quietly repainted light/dark over the brand.
 */
let livePaletteName = null;

/** Repaints whichever palette is on screen (or the preference, before any apply). */
const repaintLive = () => applyPalette(livePaletteName || getTheme());

/** The raw stored theme pin, registered or not. Registration paths compare
 *  against it: a palette registered at boot under the name the reader pinned
 *  last session is that pin made real, and it repaints immediately. */
const storedThemePin = () => {
  try {
    return localStorage.getItem("fletbox-theme");
  } catch {
    return null;
  }
};

/** The stored theme pin, when it names a palette that exists. A stale or
 *  bogus stored value is not a pin: it must not stop the OS from being followed. */
const savedThemeName = () => {
  try {
    const saved = localStorage.getItem("fletbox-theme");
    return saved && Object.hasOwn(palettes, saved) ? saved : null;
  } catch {
    return null;
  }
};

/** True while `setContrast` itself is registering the derived palettes, so
 *  those writes do not feed back into the standard snapshot. */
let applyingContrast = false;

// ========== THEME FUNCTIONS ==========
/**
 * Moves the browser's own chrome — the PWA status bar and navigation bar, the
 * scrollbar and form-control canvases — onto the palette that was just painted.
 *
 * An installed web app paints those bars from `<meta name="theme-color">`, which
 * is a document-level value the page must rewrite itself: nothing in CSS reaches
 * it. Left alone, the app keeps whatever literal the scaffold wrote — the indigo
 * every FletBox PWA shipped before the zinc rebuild — and the reader sees a
 * system bar from the old palette hanging over the new one. `color-scheme` is the
 * same problem in the other direction: without it the OS draws light-mode
 * scrollbars and form controls on a dark page.
 *
 * @private
 */
const syncBrowserChrome = () => {
  try {
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    // The bars sit directly against the AppBar and the BottomBar, and
    // both paint `surface` — matching `background` would put a band of the page
    // color between two panels and look like a gap in the chrome.
    meta.setAttribute("content", colors.surface);
    // Whether the page is dark is read from its own background, not from the
    // palette's name: `registerPalette` lets an app call a dark scale anything.
    document.documentElement.style.colorScheme =
      readableInk(colors.background, "#ffffff") === "#ffffff" ? "dark" : "light";
  } catch (e) {
    // Non-browser environments have no chrome to sync.
  }
};

/**
 * Copies a registered palette onto the live `colors` object and refreshes the
 * CSS custom properties. Shared by `setTheme` and `registerPalette`; it does not
 * persist anything, because "this is the palette now" and "the user picked this
 * theme" are two different sentences.
 * @param {string} themeName
 * @returns {Object} the updated `colors` object
 */
/** Keys the shipped palettes own. Anything else on `colors` arrived from an
 *  app palette and leaves with it, instead of leaking into every later theme. */
const BASELINE_KEYS = new Set(Object.keys(DEFAULT_COLORS));
const liveExtraTokens = new Set();

export const applyPalette = (themeName) => {
  const name = resolveThemeValue(themeName);
  const palette = typeof name === "string" && Object.hasOwn(palettes, name) ? palettes[name] : null;
  if (!palette) {
    console.warn(
      `[flet-box] applyPalette: unknown palette "${String(name)}" — register it with registerPalette first. Known palettes: ${Object.keys(palettes).join(", ")}.`,
    );
    return colors;
  }
  {
    livePaletteName = name;
    // The accent sits on top of the neutral scale and owns three tokens by
    // default — `primary`, the ink that reads on it and its tint — so switching
    // theme keeps every surface and moves only the brand. Worn as a *theme*
    // (`setAccent(id, { surfaces: true })`) it also writes the page, the panels,
    // the cards and the hairlines off the same five stops, which is the difference
    // between a colored button and a colored app. Merging here, rather than
    // writing the tokens straight onto `colors`, is what makes the choice survive a
    // `setTheme`, an OS flip and a re-register: the layer is re-applied on every
    // repaint instead of being overwritten by the next palette.
    //
    // It therefore also wins over a palette's own `primary`, including one an app
    // wrote with `registerPalette` — the reader's choice of color is the later
    // word. An app that wants its brand back calls `setAccent(null)`.
    const accent = activeAccent ? accents[activeAccent] : null;
    // Accent ends exist only for light/dark. A custom palette borrows the end
    // its own background reads as (the same test syncBrowserChrome uses for
    // color-scheme), instead of silently losing the accent layer entirely.
    const accentMode =
      name === "light" || name === "dark"
        ? name
        : readableInk(palette.background ?? colors.background, "#ffffff") === "#ffffff"
          ? "dark"
          : "light";
    const layer = accent
      ? {
          ...accent[accentMode],
          ...(accentSurfacesOn && accent[`${accentMode}Surfaces`]),
        }
      : null;
    const merged = layer ? { ...palette, ...layer } : palette;
    // The focus ring follows the brand the reader chose. The neutral ring is
    // deliberate for the shipped palettes (it says "the keys are here", not
    // "this is selected"), but an accent IS the app's identity: a blue ring
    // on a yellow app reads as a foreign element. An accent that declares
    // its own `focusRing` still wins.
    if (layer && !layer.focusRing && layer.primary) merged.focusRing = layer.primary;
    // Extra tokens an earlier palette seeded leave with it; the shipped keys
    // always carry over, so a partial palette (custom brand tokens only)
    // still paints over the current scale instead of blanking what it omits.
    for (const key of [...liveExtraTokens]) {
      if (!(key in merged)) {
        delete colors[key];
        liveExtraTokens.delete (key);
        try {
          document.documentElement.style.removeProperty(`--color-${key}`);
        } catch {
          // Non-browser environment: no CSS variables to clean.
        }
      }
    }
    Object.keys(merged).forEach((key) => {
      colors[key] = merged[key];
      if (!BASELINE_KEYS.has(key)) liveExtraTokens.add(key);
    });
  }

  // Update CSS variables
  try {
    const root = document.documentElement;
    Object.keys(colors).forEach((key) => {
      root.style.setProperty(`--color-${key}`, colors[key]);
    });
  } catch (e) {
    // Silently fail in non-browser environments
  }

  syncBrowserChrome();

  notifyThemeChange();
  return colors;
};

// The theme-change ball: an expanding disc in the *new* background colour
// (white into light, near-black into dark) that blooms from the reader's last
// tap and dissolves. The palette itself still applies synchronously above —
// the ball is pure flourish on top and never delays a repaint contract.
let lastInputAt = 0;
let lastInputX = 0;
let lastInputY = 0;
let inputTracked = false;
let activeThemeBall = null;

const trackThemeInput = () => {
  if (inputTracked || typeof window === "undefined") return;
  inputTracked = true;
  const remember = (event) => {
    lastInputAt = Date.now();
    if (typeof event.clientX === "number") {
      lastInputX = event.clientX;
      lastInputY = event.clientY;
    }
  };
  window.addEventListener("pointerdown", remember, { capture: true, passive: true });
  window.addEventListener("keydown", remember, { capture: true, passive: true });
};

// Registered at load, not on first setTheme: the tap that causes the first
// theme change of a session happens before any setTheme had a chance to ask.
trackThemeInput();

// Base text-selection contract, injected once at boot: press-and-hold is a
// gesture (row selection, drags), never a copy selection — except inside
// editable fields, which stay selectable for typing. An explicit inline
// `userSelect` on a widget still wins over this stylesheet rule, so copyable
// text opts back in per element. The stylesheet alone is not the whole
// contract: some WebViews still raise the Copy/Share selection callout or a
// context menu on a long press, so the same rule is enforced on the events
// (`selectionstart` / `contextmenu`) without stopping propagation — a widget
// with its own `onRightClick` still receives the event.
let baseStylesInjected = false;
const ensureBaseStyles = () => {
  if (baseStylesInjected || typeof document === "undefined" || !document.head) return;
  baseStylesInjected = true;
  const style = document.createElement("style");
  style.id = "fletbox-base-styles";
  style.textContent =
    "body *:not(input):not(textarea):not(select):not([contenteditable]){-webkit-touch-callout:none}" +
    "body *:not(input):not(textarea):not(select):not([contenteditable]){-webkit-user-select:none;user-select:none}";
  document.head.appendChild(style);
  const copyableTarget = (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return false;
    if (target.closest("input,textarea,select,[contenteditable]")) return true;
    let node = target;
    while (node && node !== document.body) {
      const value = getComputedStyle(node).userSelect;
      if (value === "text" || value === "all" || value === "contain") return true;
      if (value === "none") return false;
      node = node.parentElement;
    }
    return false;
  };
  document.addEventListener(
    "contextmenu",
    (event) => {
      if (!copyableTarget(event)) event.preventDefault();
    },
    { capture: true },
  );
  document.addEventListener(
    "selectionstart",
    (event) => {
      if (!copyableTarget(event)) event.preventDefault();
    },
    { capture: true },
  );
};

// First-paint splash: the generated index.html ships static markup
// (#fletbox-splash with the app icon) so the icon is on screen before any
// JavaScript runs — including while the OTA loader checks for an update.
// When the bundle executes against an older index.html (an installed APK
// receiving an OTA update), this creates the same element instead, so the
// icon still shows from import until the app mounts. `runApp` dismisses it
// on first render; the timeout is the backstop if boot never gets that far.
export const dismissSplash = () => {
  try {
    document.getElementById("fletbox-splash")?.remove();
  } catch (_) {}
};

const ensureSplash = () => {
  if (typeof document === "undefined") return;
  setTimeout(dismissSplash, 10000);
  if (document.getElementById("fletbox-splash") || !document.body) return;
  const bg =
    document.querySelector('meta[name="theme-color"]')?.getAttribute("content") ||
    "#18181b";
  const splash = document.createElement("div");
  splash.id = "fletbox-splash";
  Object.assign(splash.style, {
    position: "fixed",
    inset: "0",
    zIndex: "9999",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    background: bg,
  });
  // An app that ships `src/assets/splash-bg.webp` wakes up behind its own
  // world: the photo blurs into a texture at 5% behind the icon instead of a
  // flat slab. Missing file is not an error - the layer removes itself.
  const backdrop = document.createElement("img");
  backdrop.alt = "";
  backdrop.setAttribute("aria-hidden", "true");
  backdrop.src = "./src/assets/splash-bg.webp";
  Object.assign(backdrop.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    objectFit: "cover",
    opacity: "0.05",
    filter: "blur(28px) saturate(1.3)",
    transform: "scale(1.2)",
    pointerEvents: "none",
  });
  backdrop.onerror = () => backdrop.remove();
  splash.appendChild(backdrop);
  const img = document.createElement("img");
  img.alt = "";
  img.width = 112;
  img.height = 112;
  img.style.borderRadius = "24px";
  img.style.position = "relative";
  img.src = "./src/assets/icon-512-splash.png";
  img.onerror = () => {
    if (!img.dataset.fbk) {
      img.dataset.fbk = "1";
      img.src = "./src/assets/icon-192-splash.png";
    } else if (!img.dataset.fbk2) {
      img.dataset.fbk2 = "1";
      img.src = "./src/assets/icon-512.png";
    } else {
      img.remove();
    }
  };
  splash.appendChild(img);
  document.body.prepend(splash);
};
ensureSplash();
ensureBaseStyles();

const spawnThemeBall = () => {
  try {
    if (typeof document === "undefined" || !document.body || !document.createElement) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia?. ("(prefers-reduced-motion: reduce)").matches) return;
    if (Date.now() - lastInputAt > 800) return;
    const vw = window.innerWidth || document.documentElement.clientWidth || 0;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    if (!vw || !vh) return;
    if (activeThemeBall) {
      activeThemeBall.remove();
      activeThemeBall = null;
    }
    const ox = Math.max(0, Math.min(vw, lastInputX || vw / 2));
    const oy = Math.max(0, Math.min(vh, lastInputY || vh / 2));
    const maxR = Math.hypot(Math.max(ox, vw - ox), Math.max(oy, vh - oy));
    const ball = document.createElement("div");
    ball.setAttribute("aria-hidden", "true");
    ball.style.cssText =
      `position:fixed;left:${ox - maxR}px;top:${oy - maxR}px;width:${maxR * 2}px;height:${maxR * 2}px;` +
      `border-radius:50%;background:${colors.background};pointer-events:none;z-index:2147483647;` +
      "transform:scale(0);will-change:transform,opacity;";
    document.body.appendChild(ball);
    activeThemeBall = ball;
    const done = () => {
      if (activeThemeBall === ball) activeThemeBall = null;
      ball.remove();
    };
    const animation = ball.animate(
      [
        { transform: "scale(0)", opacity: "1" },
        { transform: "scale(1)", opacity: "1", offset: 0.72 },
        { transform: "scale(1)", opacity: "0" },
      ],
      { duration: 540, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" },
    );
    if (animation?.finished) animation.finished.then(done).catch (done);
    else setTimeout(done, 580);
  } catch {
    // The theme already applied; the ball is only flourish.
  }
};

/**
 * Applies a named theme palette to the global `colors` object, updates all
 * CSS custom properties on `:root`, persists the choice to `localStorage`,
 * and notifies all subscribers.
 * @param {string} themeName - Name of the palette to apply (e.g. `"light"` or `"dark"`).
 * @returns {Object} The updated `colors` object after the theme is applied.
 */
export const setTheme = (themeName) => {
  const name = resolveThemeValue(themeName);
  // An unknown name used to be persisted *before* the no-op paint, poisoning
  // every later system-following check with a pin nothing could paint. Refuse
  // it up front: nothing is stored, nothing is painted, nobody is notified.
  if (typeof name !== "string" || !Object.hasOwn(palettes, name)) {
    console.warn(
      `[flet-box] setTheme: unknown palette "${String(name)}" — register it with registerPalette first. Known palettes: ${Object.keys(palettes).join(", ")}.`,
    );
    return colors;
  }
  // Persist before repainting: applyPalette notifies subscribers synchronously,
  // and a subscriber that reads `getTheme()` while it rebuilds (a toggle button
  // labelling itself, a theme-aware screen) has to see the new preference, not
  // the one being replaced. (For a custom palette getTheme still answers the
  // light/dark preference; the stored pin carries the custom name.)
  //
  // `window` is the test, not a try/catch around the call: Node 22+ defines a
  // global `localStorage` that only answers with a warning and then throws, so
  // an import-time theme would print an ExperimentalWarning on every server run.
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem("fletbox-theme", name);
    } catch (e) {
      // Silently fail
    }
  }

  trackThemeInput();
  const previousName = livePaletteName;
  applyPalette(name);
  if (previousName && previousName !== name) spawnThemeBall();
  return colors;
};

/**
 * Merges an app's own tokens into a named palette and, when that palette is the
 * one currently on screen, repaints with it. An app that only declares a
 * `colors` object changes nothing: every widget reads the framework's live
 * `colors`, so the tokens have to be registered to reach the page.
 *
 * Unlike `setTheme` this never writes the theme preference — an app supplying
 * its brand colors is not the user choosing light or dark.
 *
 * @param {string} themeName - Palette to extend, usually `"light"` or `"dark"`.
 * @param {Object} palette - Token names to override. Keys the framework never
 *   heard of are kept as extra tokens on `colors` while this palette is the
 *   one painted; they leave with it when another palette takes over.
 * @returns {Object} The registered palette.
 */
export const registerPalette = (themeName, paletteInput) => {
  const name = resolveThemeValue(themeName);
  const palette = resolveThemeValue(paletteInput);
  if (typeof name !== "string" || !name || !palette || typeof palette !== "object" || Array.isArray(palette)) {
    return palettes;
  }
  if (name === "__proto__" || name === "constructor" || name === "prototype") {
    console.warn(`[flet-box] registerPalette: "${name}" is not a usable palette name.`);
    return palettes;
  }
  // Token values land on `colors` and in CSS variables verbatim, so only
  // strings (after unwrapping a reactive value) are kept; anything else was
  // painted as the literal text "123"/"null" or stored as a function.
  const clean = {};
  const dropped = [];
  for (const [key, value] of Object.entries(palette)) {
    const resolved = resolveThemeValue(value);
    if (typeof resolved === "string") clean[key] = resolved;
    else dropped.push(key);
  }
  if (dropped.length) {
    console.warn(
      `[flet-box] registerPalette("${name}"): dropped non-string token value(s): ${dropped.join(", ")}.`,
    );
  }
  const existedBefore = Object.hasOwn(palettes, name);
  palettes[name] = { ...(existedBefore ? palettes[name] : {}), ...clean };
  // A contrast snapshot holds the standard values of the contrast keys: a
  // registration that writes one of them is the new standard, so the snapshot
  // follows it instead of restoring the first-call values forever. Writes
  // made by setContrast itself are exempt (see applyingContrast there).
  if (!applyingContrast && contrastSnapshots[name]) {
    for (const key of CONTRAST_KEYS) {
      if (key in clean) contrastSnapshots[name][key] = clean[key];
    }
  }
  // Repaint when THIS palette is on screen — or when it is the reader's
  // stored pin being registered for the first time at boot, after initTheme
  // already painted the OS palette because the name did not exist yet. The
  // first-registration condition keeps later registrations (setContrast's
  // own light/dark writes included) from hijacking the live palette.
  // getTheme() answers the light/dark preference, which disagrees with the
  // screen after applyPalette("brand"), so it cannot decide either case.
  if (livePaletteName === name || (!existedBefore && storedThemePin() === name)) applyPalette(name);
  return palettes[name];
};

// ========== ACCENTS ==========
/**
 * The selectable brand colors, keyed by id.
 *
 * An accent is not a fourth palette: it is the three tokens a palette cannot
 * agree on between its own two themes. `palettes.light` and `palettes.dark`
 * still own every surface, border and ink; this map owns only `primary`,
 * `onPrimary` and `primaryBg`, and `applyPalette` lays it over whichever palette
 * is live. That is why one tap changes the buttons, icons and selection of the
 * screen without changing whether the screen is dark.
 *
 * @type {Object<string, {id: string, label: string, light: Object, dark: Object}>}
 */
const accents = {};

/** What the stored value puts between a family's id and "it also paints the page". */
const SURFACES_SUFFIX = "+surfaces";

/** The accent currently laid over the palette, or `null` for the palette's own. */
let activeAccent = null;

/** Whether that accent also paints the page and its panels, or only the brand. */
let accentSurfacesOn = false;

/**
 * The three tokens one end of an accent writes, from either shape an accent can
 * arrive in: a family's ramp, whose wash is a designed stop, or a bare hex, whose
 * wash has to be derived.
 *
 * @param {string|string[]} spec - The accent for one theme.
 * @param {"light"|"dark"} theme
 */
const accentLayer = (spec, theme) =>
  accentTokens(
    Array.isArray(spec) ? accentStop(spec, theme) : spec,
    theme,
    Array.isArray(spec) ? spec : undefined
  );

/**
 * The page and panel tokens the same end writes when the accent is worn as a
 * theme. Only a ramp can produce them: five stops are a scale, and a bare brand
 * hex is one color with no lightness to walk.
 *
 * @param {string|string[]} spec
 * @param {"light"|"dark"} theme
 * @returns {Object|null}
 */
const accentSurfaceLayer = (spec, theme) =>
  Array.isArray(spec) ? accentSurfaces(spec, theme) : null;

const ACCENT_SPEC_RE =
  /^(#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%a-z]+\)|var\(--[\w-]+\)|transparent|currentColor)$/i;

/** The bare color names the framework's own parser understands (`color()`),
 *  plus the two CSS-wide keywords that paint as-is. Any other bare word was
 *  painted verbatim while its ink/tint were derived from the parser's black
 *  fallback — a garbage word looked like a deliberate color. */
const NAMED_ACCENT_COLORS = new Set([
  "black", "white", "red", "green", "blue", "yellow", "cyan", "magenta",
  "gray", "darkgray", "lightgray", "transparent", "currentcolor",
]);

const validAccentColor = (value) =>
  typeof value === "string" &&
  (ACCENT_SPEC_RE.test(value.trim()) || NAMED_ACCENT_COLORS.has(value.trim().toLowerCase()));

/** One accent end: a single color, or a ramp with at least the five stops the
 *  token derivation reads (indices 0–4). Anything else used to paint
 *  `undefined`/garbage straight into `colors.primary`. */
const validAccentSpec = (spec) =>
  Array.isArray(spec)
    ? spec.length >= 5 && spec.every(validAccentColor)
    : validAccentColor(spec);

const putAccent = (preset) => {
  const { id, label, light, dark } = preset || {};
  if (!id || !light || !dark) return null;
  if (
    typeof id !== "string" ||
    id === "__proto__" ||
    id === "constructor" ||
    id === "prototype" ||
    // "+" is the surfaces separator in storage (`id+surfaces`): an id carrying
    // it would be read back as a different accent on the next boot.
    / [\s +] /.test(id) ||
    !validAccentSpec(light) ||
    !validAccentSpec(dark)
  ) {
    console.warn(
      `[flet-box] registerAccent: rejected accent "${String(id)}" — the id must be a plain string and each end a hex/rgb/hsl/var() color or a ramp of at least five stops.`,
    );
    return null;
  }
  accents[id] = {
    id,
    label: label || id,
    light: accentLayer(light, "light"),
    dark: accentLayer(dark, "dark"),
    lightSurfaces: accentSurfaceLayer(light, "light"),
    darkSurfaces: accentSurfaceLayer(dark, "dark"),
    // Kept only when the accent arrived as a ramp; a picker paints the family,
    // not just its accent stop, and a pair of hexes has no family to show.
    ramp: Array.isArray(light) || Array.isArray(dark) ? { light, dark } : null,
  };
  return accents[id];
};

ACCENT_PRESETS.forEach(putAccent);

/**
 * Writes the reader's accent choice down, or removes it. `window` is the test, not
 * a try/catch around the call, for the same reason `setTheme` uses it: Node 22+
 * has a global `localStorage` that warns and throws.
 *
 * Surfaces ride on the end of the same value (`"teal+surfaces"`) so the stored
 * form stays a string a person can read in devtools, and a bare id — what every
 * app wrote before surfaces existed — still parses.
 * @param {string|null} id
 * @param {boolean} surfaces
 */
const persistAccent = (id, surfaces) => {
  if (typeof window === "undefined") return;
  try {
    if (id) {
      localStorage.setItem(
        "fletbox-accent",
        surfaces ? `${id}${SURFACES_SUFFIX}` : id,
      );
    } else localStorage.removeItem("fletbox-accent");
  } catch (e) {
    // A full or private store is not a reason to stop painting the page.
  }
};

/**
 * The stored accent, when it is one the engine knows. A stale id — a family an
 * older build shipped and this one dropped — reads as "no choice" rather than
 * painting a color nothing derives from.
 * @returns {{id: string, surfaces: boolean}|null}
 */
const readStoredAccent = () => {
  try {
    const raw = localStorage.getItem("fletbox-accent");
    if (!raw) return null;
    const surfaces = raw.endsWith(SURFACES_SUFFIX);
    const id = surfaces ? raw.slice(0, - SURFACES_SUFFIX.length) : raw;
    return id && accents[id] ? { id, surfaces } : null;
  } catch (e) {
    return null;
  }
};

/**
 * Adds (or replaces) one selectable accent.
 *
 * The pair is what a picker shows and what the engine paints: `light` is the deep
 * end of the hue, dark enough to carry white words on a light page, and `dark` is
 * the lifted end, bright enough to carry a dark page's own ink. The ink and the
 * soft tint are derived from each stop, so an app cannot register a family whose
 * label is unreadable — the same derivation the shipped presets pass.
 *
 * Each end may be a single hex or a five-stop ramp (dark-to-light in `light`,
 * bright-to-dark in `dark`), in which case the accent and its wash are read off
 * the stops the shipped families use.
 *
 * Repaints only when the id being replaced is the one on screen.
 *
 * @param {Object} preset
 * @param {string} preset.id - Stable key, e.g. `"teal"`.
 * @param {string} [preset.label] - Accessible name shown to the reader; defaults to `id`.
 * @param {string|string[]} preset.light - The accent, or its ramp, for the light theme.
 * @param {string|string[]} preset.dark - The accent, or its ramp, for the dark theme.
 * @returns {Object|null} The stored accent, or `null` when the preset is incomplete.
 */
export const registerAccent = (preset) => {
  const accent = putAccent(preset);
  if (!accent) return null;
  if (activeAccent === accent.id) {
    // Re-registering the live accent may have dropped its ramp: the surfaces
    // flag must not claim a layer that is no longer painted.
    accentSurfacesOn = Boolean(
      accentSurfacesOn && (accent.lightSurfaces || accent.darkSurfaces),
    );
    persistAccent(activeAccent, accentSurfacesOn);
    repaintLive();
  } else if (!activeAccent) {
    // The reader's stored choice, registered at boot after initTheme already
    // looked for it: make it live now instead of waiting for a manual setAccent.
    const stored = readStoredAccent();
    if (stored && stored.id === accent.id) {
      activeAccent = accent.id;
      accentSurfacesOn = Boolean(
        stored.surfaces && (accent.lightSurfaces || accent.darkSurfaces),
      );
      repaintLive();
    }
  }
  return accent;
};

/**
 * Lays an accent over the live palette and persists the choice.
 *
 * Pass `null` (or an unknown id) to take it back off: the screen returns to
 * whatever `primary` the palette itself ships, and the stored preference is
 * cleared so the next boot does it too.
 *
 * With `{ surfaces: true }` the family is worn as a whole theme: the same five
 * stops also write `background`, `surface`, `card`, `border` and `divider`, so the
 * page, the panels and the hairlines take the hue and not only the buttons. The
 * ink scale, the focus ring and the semantic signals stay the palette's — a tinted
 * theme still has to be able to say "this failed". An accent registered as a bare
 * pair of hexes has no scale to walk, so it keeps painting brand only.
 *
 * @param {string|null} id - A registered accent, or `null` for the palette's own.
 * @param {Object} [options]
 * @param {boolean} [options.surfaces] - Also paint the page and its panels.
 * @returns {Object} The updated `colors` object.
 */
export const setAccent = (id, options) => {
  const resolvedId = resolveThemeValue(id);
  // An unknown id takes the accent back off, exactly like null: leaving the
  // previous accent in place made a documented clear call a silent no-op.
  activeAccent =
    typeof resolvedId === "string" && Object.hasOwn(accents, resolvedId) ? resolvedId : null;
  accentSurfacesOn = Boolean(
    activeAccent &&
      options?.surfaces &&
      (accents[activeAccent].lightSurfaces || accents[activeAccent].darkSurfaces),
  );
  persistAccent(activeAccent, accentSurfacesOn);
  repaintLive();
  return colors;
};

/**
 * Applies an accent only when the reader has never picked one.
 *
 * This is the one an app calls at boot with its own brand: it sets the default
 * without writing the reader's preference down, so a picker still shows nothing
 * selected on the first visit and a later choice still wins over it.
 *
 * @param {string} id - A registered accent.
 * @param {Object} [options]
 * @param {boolean} [options.surfaces] - Wear it as a theme, not only as a brand.
 * @returns {string|null} The accent now active.
 */
export const applyAccentPreference = (id, options) => {
  const resolvedId = resolveThemeValue(id);
  if (readStoredAccent() || typeof resolvedId !== "string" || !Object.hasOwn(accents, resolvedId)) {
    return activeAccent;
  }
  activeAccent = resolvedId;
  accentSurfacesOn = Boolean(
    options?.surfaces &&
      (accents[resolvedId].lightSurfaces || accents[resolvedId].darkSurfaces),
  );
  repaintLive();
  return activeAccent;
};

/**
 * The accent currently laid over the palette.
 * @returns {string|null} Its id, or `null` when the palette's own `primary` is showing.
 */
export const getAccent = () => activeAccent;

/**
 * Whether the active accent also paints the page and its panels, or only the brand.
 *
 * A picker needs this to decide whether a tap on the cell already ticked is a
 * no-op: the same family means two different things, and re-tapping it to move
 * between them must repaint.
 *
 * @returns {boolean}
 */
export const getAccentSurfaces = () => accentSurfacesOn;

/**
 * Every selectable accent, in registration order, as the two stops a picker paints.
 * @returns {Array<{id: string, label: string, light: string, dark: string}>}
 */
export const listAccents = () =>
  Object.values(accents).map(({ id, label, light, dark }) => ({
    id,
    label,
    light: light.primary,
    dark: dark.primary,
  }));

/**
 * The same list with each family's five stops beside it, for a picker that shows
 * the ramp rather than one square: `light` runs dark-to-light and `dark`
 * bright-to-dark, so the accent stop of each theme is the one `listAccents` names.
 * @returns {Array<{id: string, label: string, light: string[], dark: string[]}>}
 */
export const listAccentRamps = () =>
  Object.values(accents).filter(({ ramp }) => ramp).map(({ id, label, ramp }) => ({
    id,
    label,
    light: ramp.light,
    dark: ramp.dark,
  }));

/**
 * Returns the reader's light/dark preference: the stored pin when it names a
 * base palette, else the OS `prefers-color-scheme` answer, else `"light"`.
 * A custom palette painted with `applyPalette`/`setTheme` is not reported
 * here — this answers the preference, not necessarily what is on screen.
 * @returns {"light"|"dark"} The light/dark preference.
 */
export const getTheme = () => {
  try {
    const savedTheme = localStorage.getItem("fletbox-theme");
    if (savedTheme && (savedTheme === "light" || savedTheme === "dark")) {
      return savedTheme;
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  } catch (e) {
    return "light";
  }
};

/**
 * Switches between `"light"` and `"dark"` themes.
 * @returns {"light"|"dark"} The new theme name after toggling.
 */
export const toggleTheme = () => {
  const currentTheme =
    livePaletteName === "light" || livePaletteName === "dark" ? livePaletteName : getTheme();
  const newTheme = currentTheme === "light" ? "dark" : "light";
  setTheme(newTheme);
  return newTheme;
};

/**
 * Applies the OS-level color scheme preference only when no theme has been
 * explicitly saved to `localStorage`.
 * @returns {"light"|"dark"} The theme that was applied or already saved.
 */
export const applySystemTheme = () => {
  try {
    const savedTheme = savedThemeName();
    if (!savedTheme) {
      const systemTheme = window.matchMedia("(prefers-color-scheme: dark)")
        .matches
        ? "dark"
        : "light";
      // applyPalette, not setTheme: painting what the OS asked for is not the
      // reader choosing a theme. Persisting here would pin the first answer and
      // make watchSystemTheme's own savedTheme check bail forever.
      applyPalette(systemTheme);
      return systemTheme;
    }
    return savedTheme;
  } catch (e) {
    return "light";
  }
};

/**
 * Registers a listener on the OS `prefers-color-scheme` media query and
 * repaints with the new system palette whenever it changes — via
 * `applyPalette`, never `setTheme`, so following the OS is not persisted as a
 * reader's own choice — but only while no valid theme is pinned in storage.
 * @returns {function(): void} Cleanup function that removes the media-query listener.
 */
let systemThemeCleanup = null;

export const watchSystemTheme = () => {
  // One watcher for the page: every extra call used to add another media
  // listener, repainting (and notifying) once per call on every OS flip.
  if (systemThemeCleanup) return systemThemeCleanup;
  try {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e) => {
      if (!savedThemeName()) {
        // Same rule as applySystemTheme: the OS changing its mind is not the
        // reader choosing a theme, so it must not be written down as one.
        applyPalette(e.matches ? "dark" : "light");
      }
    };
    mediaQuery.addEventListener("change", handler);
    systemThemeCleanup = () => {
      mediaQuery.removeEventListener("change", handler);
      systemThemeCleanup = null;
    };
    return systemThemeCleanup;
  } catch (e) {
    return () => {};
  }
};

/**
 * Resolves a color by name from the active palette and optionally applies an
 * alpha channel to hex values.
 * @param {string} colorName - Key in the `colors` map (e.g. `"primary"`, `"border"`) or a raw CSS color string.
 * @param {number} [opacity=1] - Alpha value between 0 and 1. Ignored for non-hex values.
 * @returns {string} CSS color string (hex or `rgba(...)`).
 * @example
 * getColor("#6366f1")        // "#6366f1"
 * getColor("#6366f1", 0.5)   // "rgba(99, 102, 241, 0.5)"
 */
const CONTRAST_STORAGE_KEY = "fletbox-contrast";
const CONTRAST_KEYS = [
  "text", "textSecondary", "textDisabled", "border", "divider",
  "background", "surface", "card", "focusRing",
];
const contrastSnapshots = {};

const readContrastPreference = () => {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(CONTRAST_STORAGE_KEY) === "high";
  } catch {
    return false;
  }
};

/**
 * The active contrast level: `"standard"` or `"high"`. High contrast is a
 * derivation of each base palette (stronger ink, hairlines and page) layered
 * by {@link setContrast}; it persists like the theme name does.
 *
 * @returns {"standard" | "high"}
 */
export const getContrast = () => (readContrastPreference() ? "high" : "standard");

const shiftedToken = (hex, amount, direction) => {
  const painted = direction === "darken" ? color(hex).darken(amount) : color(hex).lighten(amount);
  return painted?.hex?. () || hex;
};

const highContrastPalette = (mode) => {
  const base = contrastSnapshots[mode] || palettes[mode];
  // A custom palette derives in the direction its own background reads,
  // exactly like the accent layer chooses its end.
  const darkMode =
    mode === "dark" ||
    (mode !== "light" &&
      readableInk(base?.background ?? colors.background, "#ffffff") === "#ffffff");
  if (!darkMode) {
    return {
      text: shiftedToken(base.text, 50, "darken"),
      textSecondary: shiftedToken(base.textSecondary, 35, "darken"),
      textDisabled: shiftedToken(base.textDisabled, 10, "darken"),
      border: shiftedToken(base.border, 35, "darken"),
      divider: shiftedToken(base.divider, 30, "darken"),
      background: shiftedToken(base.background, 100, "lighten"),
      surface: shiftedToken(base.surface, 100, "lighten"),
      card: shiftedToken(base.card, 100, "lighten"),
      focusRing: shiftedToken(base.focusRing, 20, "darken"),
    };
  }
  return {
    text: shiftedToken(base.text, 70, "lighten"),
    textSecondary: shiftedToken(base.textSecondary, 40, "lighten"),
    textDisabled: shiftedToken(base.textDisabled, 20, "lighten"),
    border: shiftedToken(base.border, 30, "lighten"),
    divider: shiftedToken(base.divider, 25, "lighten"),
    background: shiftedToken(base.background, 90, "darken"),
    surface: shiftedToken(base.surface, 80, "darken"),
    card: shiftedToken(base.card, 70, "darken"),
    focusRing: shiftedToken(base.focusRing, 20, "lighten"),
  };
};

/**
 * Applies (or removes) the high-contrast derivation on both base palettes and
 * repaints the live one. The standard contrast tokens are snapshotted on first
 * use and kept in step by `registerPalette` afterwards, so turning contrast
 * off restores the palette as it stands — including registrations made after
 * the snapshot — rather than the values frozen at the first call.
 *
 * @param {boolean} high
 * @returns {void}
 */
export const setContrast = (high) => {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(CONTRAST_STORAGE_KEY, high ? "high" : "standard");
    }
  } catch {
    // Sin almacenamiento la elección dura lo que dura la sesión.
  }
  applyingContrast = true;
  try {
    // The live custom palette derives too: contrast used to appear to do
    // nothing while a brand palette was on screen.
    const modes = ["light", "dark"];
    if (livePaletteName && livePaletteName !== "light" && livePaletteName !== "dark") {
      modes.push(livePaletteName);
    }
    for (const mode of modes) {
      if (!contrastSnapshots[mode]) {
        contrastSnapshots[mode] = Object.fromEntries(
          CONTRAST_KEYS.map((key) => [key, palettes[mode]?.[key]]),
        );
      }
      registerPalette(mode, high ? highContrastPalette(mode) : contrastSnapshots[mode]);
    }
  } finally {
    applyingContrast = false;
  }
  repaintLive();
};

/**
 * Whether the app is following the OS color scheme: no theme has been pinned
 * by an explicit `setTheme` choice, so {@link applySystemTheme} and
 * `watchSystemTheme` own the live palette.
 *
 * @returns {boolean}
 */
export const isSystemTheme = () => {
  try {
    return typeof window !== "undefined" && !savedThemeName();
  } catch {
    return false;
  }
};

/**
 * Turns system following on or off. On clears the pinned preference and paints
 * what the OS asks for; off pins the mode currently on screen as the reader's
 * own choice.
 *
 * @param {boolean} on
 * @returns {void}
 */
export const useSystemTheme = (on) => {
  if (on) {
    try {
      if (typeof window !== "undefined") window.localStorage.removeItem("fletbox-theme");
    } catch {
      // Sin almacenamiento no hay preferencia que limpiar.
    }
    applySystemTheme();
  } else {
    // Pin what is actually on screen (a custom live palette included), not
    // the light/dark preference getTheme() answers from storage/OS.
    setTheme(livePaletteName || (getTheme() === "dark" ? "dark" : "light"));
  }
};

// La elección de contraste guardada se reaplica al importar, sobre las
// paletas todavía intactas (las instantáneas se toman antes de derivar).
if (readContrastPreference()) setContrast(true);

export const getColor = (colorNameInput, opacityInput = 1) => {
  const colorName = resolveThemeValue(colorNameInput);
  const opacity = resolveThemeValue(opacityInput);
  const value =
    typeof colorName === "string" && Object.hasOwn(colors, colorName)
      ? colors[colorName]
      : colorName;
  if (opacity === 1 || typeof value !== "string") return value;

  // Delegate the parse to color(): #rgb shorthand and rgb()/hsl() strings
  // survive, and the opacity is clamped to [0, 1]. A bare word passes through
  // untouched unless it is a name color() actually understands — feeding an
  // unknown word to the parser silently returned black with the new alpha.
  const trimmed = value.trim();
  const parseable =
    /^#/.test(trimmed) ||
    /^rgba?\([\d\s.,%]+\)$/i.test(trimmed) ||
    /^hsla?\([\d\s.,%a-z]+\)$/i.test(trimmed) ||
    NAMED_ACCENT_COLORS.has(trimmed.toLowerCase());
  if (!parseable) return value;
  return color(trimmed)
    .alpha(Math.min(1, Math.max(0, Number(opacity) || 0)))
    .rgba();
};

// ========== COMPONENTS ==========
// Applies a ThemeProvider `theme` prop in every form it is declared to
// accept: a palette name, a registered accent id, a { light, dark } palette
// map, a flat token object merged into the active palette, an accent preset
// ({ id, light, dark } stops), or { accent, surfaces }. Unknown shapes are
// ignored instead of being persisted as a bogus theme name.
const applyThemeProp = (rawTheme) => {
  const theme = resolveThemeValue(rawTheme);
  if (theme == null) return;
  if (typeof theme === "string") {
    if (theme === "light" || theme === "dark" || palettes[theme]) setTheme(theme);
    else if (accents[theme]) setAccent(theme);
    return;
  }
  if (typeof theme !== "object" || Array.isArray(theme)) return;

  const { accent, surfaces, light, dark, ...flat } = theme;
  const accentId = accent
    ? typeof accent === "string"
      ? accent
      : registerAccent(accent)?.id
    : null;
  if (accentId) setAccent(accentId, { surfaces: Boolean(surfaces) });

  const lightIsPalette = light && typeof light === "object" && !Array.isArray(light);
  const darkIsPalette = dark && typeof dark === "object" && !Array.isArray(dark);
  if (lightIsPalette || darkIsPalette) {
    if (lightIsPalette) registerPalette("light", light);
    if (darkIsPalette) registerPalette("dark", dark);
  } else if (light !== undefined || dark !== undefined) {
    // An accent preset passed directly: { id, light, dark } as stops, not palettes.
    if (!accentId && theme.id) {
      const preset = registerAccent(theme);
      if (preset) setAccent(preset.id, { surfaces: Boolean(surfaces) });
    }
    // Flat tokens riding along ({ id, light, dark, primary }) still apply;
    // only the preset's own id is not a token.
    const { id: _presetId, ...restFlat } = flat;
    if (Object.keys(restFlat).length) registerPalette(livePaletteName || getTheme(), restFlat);
    return;
  }
  if (Object.keys(flat).length) registerPalette(livePaletteName || getTheme(), flat);
};

/**
 * Thin wrapper component that applies a theme on render.
 * Pass `theme` to force a specific palette; omit it to leave the active theme unchanged.
 * @param {Object} props
 * @param {*} props.children - Child content to render.
 * @param {string|Object|null} [props.theme=null] - Theme to apply: a palette name (`"light"`/`"dark"` or any registered palette), a registered accent id, a `{ light, dark }` palette map, a flat token object, an accent preset, or `{ accent, surfaces }`.
 * @returns {*} The `children` value, unchanged.
 */
export const ThemeProvider = ({ children, child, theme = null } = {}) => {
  applyThemeProp(theme);
  return child ?? children;
};

/**
 * Returns a hook-like object with the most-used theme utilities. The rest of
 * the theme API (`registerPalette`, `applyPalette`, contrast, accents…) is
 * exported from the package root.
 * Useful for accessing the active colors and theme utilities from any component.
 * @returns {{
 *   colors: Object,
 *   setTheme: function,
 *   getTheme: function,
 *   toggleTheme: function,
 *   getColor: function,
 *   applySystemTheme: function,
 *   setAccent: function,
 *   getAccent: function,
 *   listAccents: function
 * }}
 */
export const useTheme = () => {
  return {
    colors,
    setTheme,
    getTheme,
    toggleTheme,
    getColor,
    applySystemTheme,
    setAccent,
    getAccent,
    listAccents,
  };
};

// ========== INITIALIZATION (safe) ==========
const initTheme = () => {
  try {
    // Restored before the first paint, not after: laying the accent on afterwards
    // would repaint the whole page a frame into boot and flash the brand color
    // over the reader's own choice.
    const stored = readStoredAccent();
    activeAccent = stored?.id ?? null;
    accentSurfacesOn = Boolean(stored?.surfaces);
    const savedTheme = savedThemeName();
    if (savedTheme) {
      applyPalette(savedTheme);
    } else {
      const systemTheme = window.matchMedia("(prefers-color-scheme: dark)")
        .matches
        ? "dark"
        : "light";
      // applyPalette, not setTheme: this runs the first time the module is
      // imported, so persisting here wrote the OS answer down as a reader
      // choice — and every later watcher then refused to follow the OS.
      applyPalette(systemTheme);
    }
    watchSystemTheme();
  } catch (e) {
    // If it fails, use default values
    console.warn("Theme initialization failed, using defaults");
  }
};

// Initialize only in browser environment
if (typeof window !== "undefined" && typeof document !== "undefined") {
  initTheme();
}

export default {
  colors,
  palettes,
  setTheme,
  applyPalette,
  registerPalette,
  getTheme,
  toggleTheme,
  getColor,
  subscribeTheme,
  applySystemTheme,
  watchSystemTheme,
  registerAccent,
  setAccent,
  applyAccentPreference,
  getAccent,
  getAccentSurfaces,
  listAccents,
  listAccentRamps,
  getContrast,
  setContrast,
  isSystemTheme,
  useSystemTheme,
  ThemeProvider,
  useTheme,
};
