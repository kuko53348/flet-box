/**
 * @file schema.js
 * @description The runtime describing itself: one function that answers
 * "what does this widget accept?" from the prop registry instead of a table
 * kept by hand in a builder.
 */
import { ALL_PROPS } from "./translateProps.js";

/** The semantic kind of one registry entry. */
const kindOf = (entry) => {
  if (entry.type === "text") return "text";
  if (entry.type === "event") return "callback";
  if (entry.type === "attribute") return "attribute";
  if (entry.type === "special") return "special";
  if (/color/i.test(entry.domProp || "")) return "color";
  return entry.unit === "rem" ? "length" : "style";
};

/**
 * What a widget accepts, read from the prop registry.
 *
 * Every widget shares the engine props (style, attributes, events) plus the
 * specials the registry scopes to its name; aliases are the entries that write
 * the same DOM property. Slots are the two content props the factory handles.
 *
 * @param {string} name - The widget name, e.g. Button or Video.
 * @returns {{ name: string, slots: string[], aliases: Object.<string, string[]>, props: Array<{ name: string, kind: string, unit?: string, domProp?: string, widgetScoped: boolean }> }}
 */
export const getWidgetSchema = (name) => {
  const widget = String(name ?? "");
  const props = [];
  const byDomProp = new Map();
  for (const entry of ALL_PROPS) {
    // A scoped entry belongs to the widgets it names, and to no other.
    if (Array.isArray(entry.widgets) && !entry.widgets.includes(widget)) continue;
    const widgetScoped = Array.isArray(entry.widgets);
    props.push({
      name: entry.prop,
      kind: kindOf(entry),
      unit: entry.unit,
      domProp: entry.domProp,
      widgetScoped,
    });
    if (entry.type !== "style" || !entry.domProp) continue;
    if (!byDomProp.has(entry.domProp)) byDomProp.set(entry.domProp, []);
    byDomProp.get(entry.domProp).push(entry.prop);
  }
  const aliases = {};
  for (const [domProp, names] of byDomProp) {
    if (names.length > 1) aliases[domProp] = names;
  }
  return {
    name: widget,
    // The two content props the engine handles for every widget.
    slots: ["child", "children"],
    aliases,
    props,
  };
};
