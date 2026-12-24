// core/processProps.js
import { getPropDefinition, ATTRIBUTE_DOM_SET, PASSTHROUGH_PREFIXES, CUSTOM_PROPERTY_PREFIX } from "./translateProps.js";
import { warnInvalidPropType } from "./warnings.js";
import { toREM } from "./remTool.js"; // Centralized REM conversion utility
import { resolveReactive } from "./reactiveValue.js";
import { isBreakpointValue, pick } from "../tools/breakpoints.js";

// Hoisted: these were rebuilt on every prop of every widget.
const FIELD_TAGS = new Set(["input", "textarea", "select"]);

/**
 * Style props whose CSS value really can be `1`/`0`: a boolean `true` means
 * one, not a keyword. Everywhere else a boolean needs a `boolValues` mapping.
 * @type {Set<string>}
 */
const BOOLEAN_AS_NUMBER = new Set([
  "opacity", "fillOpacity", "strokeOpacity", "stopOpacity", "floodOpacity",
  "flexGrow", "flexShrink", "order", "zIndex",
]);

/**
 * Processes raw props and classifies them into:
 * - style       : CSS properties
 * - events      : DOM event listeners
 * - attributes  : HTML attributes
 * - textContent : text content
 * - special     : special props (like value for inputs) that need custom handling
 *
 * @param {Object} props - Raw props object
 * @param {string} tag - HTML tag of the widget (e.g., 'div', 'span', 'input')
 * @param {string} [widgetName] - Real FletBox widget name (e.g., 'QRCode'),
 *   used only to produce readable warnings. Falls back to the capitalized tag.
 * @returns {{ style: Object, events: Object, attributes: Object, textContent: *, special: Object }}
 */
/**
 * How many times a prop set has been processed. The perf guard reads it: a
 * no-op update must not add a call (it is not part of the public API).
 */
export const processPropsStats = { calls: 0, props: 0 };

export const processProps = (props, tag = "div", widgetName = null) => {
  processPropsStats.calls += 1;
  const style = {};
  const events = {};
  const attributes = {};
  const special = {};
  let textContent = null;
  // Which prop wrote it: several text props share one `textContent`.
  let textSource = null;

  // Derive widget name from tag (e.g., 'div' → 'Div', 'span' → 'Span')
  const name = widgetName || tag.charAt(0).toUpperCase() + tag.slice(1);
  // One context object for every prop of this widget instead of one per prop.
  const context = { widgetName: name };
  // Adaptive is the default; a widget can switch it off and keep values fixed.
  const adaptiveOn = props.adaptive !== false;

  // A for-in over the own keys, not Object.entries: entries builds one array
  // per prop (and one for the pairs) on every single widget.
  for (const key in props) {
    if (!Object.prototype.hasOwnProperty.call(props, key)) continue;
    processPropsStats.props += 1;
    const rawValue = props[key];
    if (rawValue === undefined || rawValue === null) continue;
    // Resolve the reactive-prop protocol once, here. A live value must be READ
    // now so `width: count` yields a number (and gets its px/rem unit), and a
    // function must never reach a CSS assignment.
    // A breakpoint map is resolved here for EVERY kind of prop the engine
    // routes, not only styles: an attribute or a special written { xs, md }
    // follows the screen too, and watchResponsiveProps repaints it on a crossing.
    let value = resolveReactive(rawValue);
    if (isBreakpointValue(value)) {
      if (!adaptiveOn) {
        // A map is not a fixed value: with adaptive off there is nothing to pick.
        warnInvalidPropType(key, "a fixed value (adaptive is off)", value);
        continue;
      }
      value = pick(value);
    }

    // `style` is deliberately NOT part of the API: FletBox uses flat, aliased
    // CSS props. Fail loudly instead of silently ignoring the object.
    if (key === "style") {
      console.warn(
        `⚠️ [${name}] The \`style\` prop is not supported. Pass CSS props flat ` +
          `(e.g. backgroundColor, padding, flexDirection).`,
      );
      continue;
    }

    // Pass widget name context for better warnings
    // `blur` collides with the Drawer's legacy special entry (boolean):
    // a numeric blur on any other widget is a filter, applied here.
    if (key === "blur" && name !== "Drawer") {
      const amount = blurAmountOf(value);
      if (Number.isFinite(amount)) {
        style.filter = `blur(${amount}px)`;
        continue;
      }
    }

    const def = getPropDefinition(key, context);

    if (def) {
      switch (def.type) {
        case "style": {
          // A plain object on a style prop is a responsive value:
          // `{ xs: 8, md: 16 }` resolves against the current breakpoint (and is
          // re-resolved on every repaint, so a crossing repaints it). It used
          // to reach CSS as "[object Object]" and be dropped in silence.
          const responsive =
            value && typeof value === "object" && !Array.isArray(value);
          // Shorthands may fan out to several CSS props (e.g. `px` →
          // paddingLeft + paddingRight). Everything else writes to its domProp.
          const cssValue = applyUnit(def, responsive ? pick(value) : value);
          if (cssValue === undefined) break;
          // No targets array allocated for the common single-target prop.
          if (def.targets) {
            for (const target of def.targets) style[target] = cssValue;
          } else {
            style[def.domProp] = cssValue;
          }
          break;
        }
        case "attribute":
          attributes[def.domProp] = value;
          break;
        case "event":
          events[def.domProp] = value;
          break;
        case "text":
          // 'value' on input-like elements must be handled as a special prop,
          // not as text content, to avoid conflicting with the DOM's own value.
          if (key === "value" && FIELD_TAGS.has(tag)) {
            special[def.domProp] = value;
          } else {
            // `text`, `label`, `caption`, `description`, `message`… all write
            // textContent: the last key in object order used to win silently.
            if (textSource !== null && textSource !== key) {
              console.warn(
                `⚠️ [${name}] "${key}" overwrites the text already set by "${textSource}".`,
              );
            }
            textSource = key;
            textContent = value;
          }
          break;
        case "special":
          // Store special props so assignProps can handle them with custom logic.
          special[def.domProp] = value;
          break;
        default:
          console.warn(`⚠️ Unknown type "${def.type}" for prop "${key}"`);
      }
    } else {
      // Unknown prop → intelligent fallback
      if (key.startsWith(CUSTOM_PROPERTY_PREFIX)) {
        // A design token: a style declaration, not an attribute. It is written
        // with setProperty in assignProps, which is the only API that accepts
        // a custom property name.
        style[key] = value;
      } else if (PASSTHROUGH_PREFIXES.some((prefix) => key.startsWith(prefix))) {
        attributes[key] = value;
      } else if (key.startsWith("on") && typeof value === "function") {
        const eventName = key.slice(2).toLowerCase();
        events[eventName] = value;
      } else if (ATTRIBUTE_DOM_SET.has(key)) {
        attributes[key] = value;
      } else if (key === "backgroundImage") {
        style[key] = normalizeBgImage(value);
      } else {
        style[key] = value;
      }
    }
  }

  return { style, events, attributes, textContent, special };
};

/**
 * A background image written as a bare path (`https://…/hero.jpg`, `/hero.jpg`,
 * `hero.jpg`) is what a person types in a field; CSS needs `url(…)`. Values
 * that are already CSS (`url(…)`, a gradient, `none`) pass through untouched.
 *
 * @param {*} value
 * @returns {*}
 */
const normalizeBgImage = (value) => {
  if (typeof value !== "string") return value;
  const text = value.trim();
  if (!text || text === "none" || /^url\(/i.test(text) || /gradient\(/i.test(text)) return value;
  if (
    /^(https?:\/\/|\/\/|\.\.?\/|\/|data:|blob:)/i.test(text) ||
    /^[^\s"']+\.[a-z0-9]{2,5}(?:[?#].*)?$/i.test(text)
  ) {
    return `url("${text.replace(/"/g, "%22")}")`;
  }
  return value;
};

/**
 * A blur amount from a number or a numeric string (`"6"`, `"6px"`, `".5"`),
 * clamped to the non-negative range CSS accepts.
 *
 * @param {*} value - The raw blur value.
 * @returns {number} The amount in px, or NaN when it is not numeric.
 */
const blurAmountOf = (value) => {
  if (typeof value === "number") return Math.max(0, value);
  if (typeof value === "string") {
    const match = value.trim().match(/^(-?(?:\d+(?:\.\d+)?|\.\d+))(px)?$/);
    if (match) return Math.max(0, Number(match[1]));
  }
  return NaN;
};

/**
 * Applies the correct CSS unit to a numeric value based on the prop definition:
 * `boolValues` mappings, `true`/`false` coerced to `1`/`0`, non-numeric values
 * unchanged, `unit: "none"` raw, `unit: "rem"` via the centralized `toREM`
 * converter, and `"px"` as the default. A background image goes through
 * `normalizeBgImage` first so a bare path becomes a CSS `url(…)`.
 *
 * @param {Object} def - Prop definition from the prop database (see `translateProps.js`).
 * @param {*} value - The value to convert.
 * @returns {string|number|undefined} Value with the correct CSS unit applied.
 */
function applyUnit(def, value) {
  if (def.domProp === "backgroundImage") return normalizeBgImage(value);
  if (def.prop === "blur" || def.prop === "backdropBlur") {
    const amount = blurAmountOf(value);
    return Number.isFinite(amount) ? `blur(${amount}px)` : value;
  }
  if (def.prop === "rotate" && typeof value === "number") return `${value}deg`;
  if (def.prop === "translate" && typeof value === "number") return toREM(value);
  if (def.prop === "textUnderlineOffset" && typeof value === "number") return toREM(value);
  // Track sizes are CSS lists ("120px 1fr"): strings pass through untouched,
  // but a bare number is a framework unit like anywhere else.
  if (
    (def.prop === "gridAutoRows" || def.prop === "gridAutoColumns") &&
    typeof value === "number"
  )
    return toREM(value);
  // A boolean on a style prop only means something when the property accepts
  // 1/0 or the prop maps it to a keyword. Anything else used to become an
  // invalid `1`/`0` declaration in silence.
  if (typeof value === "boolean") {
    if (def.boolValues) return def.boolValues[String(value)];
    if (BOOLEAN_AS_NUMBER.has(def.prop)) return value ? 1 : 0;
    warnInvalidPropType(def.prop, "a keyword (or boolValues on the prop)", value);
    return undefined;
  }
  const unit = def.unit || "px";
  // A rem prop written as a pixel *string* ("8px 12px") is the same framework
  // number written a different way, so it converts like the number does. `toREM`
  // only rewrites strings made entirely of pixel lengths, which leaves "100%",
  // "auto", "calc(100% - 16px)" and "2px solid red" exactly as they were.
  if (unit === "rem" && typeof value === "string") return toREM(value);
  // A rem prop written as a *list* (`padding: [8, 16]`) is the same pair of
  // framework units again; the generic formatter would suffix each item with px.
  if (unit === "rem" && Array.isArray(value))
    return value.map((item) => toREM(item)).join(" ");
  if (typeof value !== "number") return value;
  if (unit === "none") return value;

  // Use the dynamic REM converter instead of a hard-coded division.
  if (unit === "rem") return toREM(value);

  return `${value}px`;
}
