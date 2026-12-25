// src/utils/index.js
/**
 * @module utils
 * @description
 * Central barrel file — re-exports every public utility from the `utils/`
 * directory so consumers can import from a single entry point:
 *
 * ```js
 * import { colors, toREM, addNavigation, TextInputValidator } from './utils';
 * ```
 *
 * Included utilities:
 * - **themes**         — color palette, theme switching, CSS variable sync,
 *                        accent presets (a hue family painted over the palette)
 * - **getWidgetProps** — read widget `_props` safely
 * - **syntaxHighlight** — JavaScript/FletBox tokenizer and HTML highlighter
 * - **markdownParser** — markdown → FletBox widget tree converter
 * - **visualEffects**  — CSS animations (stripes, shimmer, glow, pulse)
 * - **stackPosition**  — absolute positioning for a widget layered over its parent
 * - **units**          — px ↔ rem conversion helpers
 * - **navigation**     — tree-navigation mixin for widget objects
 * - **stopWebRefresh** — disables browser refresh gestures
 * - **TextInputValidator** — input filtering and XSS sanitization
 * - **mediaTime**      — time formatting for media players
 */
export {
  colors,
  setTheme,
  applyPalette,
  getContrast,
  setContrast,
  isSystemTheme,
  useSystemTheme,
  registerPalette,
  registerAccent,
  setAccent,
  applyAccentPreference,
  getAccent,
  getAccentSurfaces,
  listAccents,
  listAccentRamps,
  getTheme,
  toggleTheme,
  subscribeTheme,
  applySystemTheme,
  watchSystemTheme,
  getColor,
  palettes,
  ThemeProvider,
  useTheme,
} from "./themes.js";
export {
  getWidgetProps,
  getWidgetProp,
  stringifyWidgetProps,
} from "./getWidgetProps.js";
export {
  tokenize,
  generateHighlightedHtml,
  highlightColors,
} from "./syntaxHighlight.js";
export {
  markdownToWidgets,
  parseMarkdownToWidgets,
  parseInlineToWidgets,
  parseMarkdown,
  parseInlineMarkdown,
  escapeHtml,
} from "./markdownParser.js";
export {
  applyStripes,
  removeStripes,
  applyShimmer,
  applyGlow,
  applyIndeterminate,
  applyPulse,
  injectKeyframes,
} from "./visualEffects.js";
export { default as stackPosition } from "./stackPosition.js";
export { toREM, setBaseFontSize, toPX, getBaseFontSize } from "./units.js";
export { setDocumentMeta } from "./documentMeta.js";
export { isDangerousUrl } from "../helpers/url.js";
export { sanitizeHtml, setSafeHtml } from "./sanitize.js";
export { setHtml, clearElement, toTrustedHtml, TRUSTED_TYPES_POLICY } from "./trustedTypes.js";
export {
  DEFAULT_CSP,
  recommendedCsp,
  serializeCsp,
  cspMetaTag,
} from "./csp.js";
export { addNavigation } from "./navigation.js";
export { stopWebRefresh } from "./stopWebRefresh.js";
export { TextInputValidator } from "./TextInputValidator.js";
export {
  formatMediaTime,
  formatMediaTimeLong,
  getProgressPercent,
  percentToSeconds,
  formatMediaProgress,
} from "./mediaTime.js";
