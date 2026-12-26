/**
 * @file transpileFletBox.mjs
 * @description
 * Transpiles a small declarative JSON UI definition into FletBox API calls.
 *
 * Input shape:
 * {
 *   root: { type: "Column", props: { gap: 8 }, children: [ { type: "Text", props: { text: "Hi" } } ] }
 * }
 *
 * The transpiler validates every widget type against the widget registry and
 * every prop against that widget's schema, then emits:
 * import { Column, Text } from "flet-box";
 * Column({ gap: 8, children: [ Text({ text: "Hi" }) ] });
 *
 * Only the declarative JSON subset is supported; arbitrary source languages
 * are out of scope (see docs/plans/transpile-to-fletbox.md).
 */
import * as widgetModules from "../../src/widgets/index.js";
import { getWidgetSchema } from "../../src/widget-factory/schema.js";
import { toIr } from "./transcodeMap.mjs";

const WIDGET_NAMES = new Set(Object.keys(widgetModules));
const IR_ALIASES = { ScrollView: "Column" };
const resolveWidgetType = (type) => {
  if (typeof type !== "string" || !type) return null;
  if (WIDGET_NAMES.has(type)) return type;
  const aliased = IR_ALIASES[type];
  if (aliased && WIDGET_NAMES.has(aliased)) return aliased;
  const schema = getWidgetSchema(type);
  // getWidgetSchema() returns a generic fallback for unknown names; accept only
  // names that have widget-scoped props (a real registered widget).
  if (Array.isArray(schema?.props) && schema.props.some((p) => p.widgetScoped)) return type;
  return null;
};

const fail = (message) => {
  throw new Error(message);
};

const childrenOf = (node) => {
  if (Array.isArray(node.children)) return node.children;
  if (node.child !== undefined) return [node.child];
  return [];
};

const validateNode = (node) => {
  if (!node || typeof node !== "object") fail("widget node must be an object");
  const type = resolveWidgetType(node.type);
  if (!type) {
    fail("unknown widget: " + String(node.type));
  }
  if (type !== node.type) node.type = type;
  const schema = getWidgetSchema(type);
  const allowed = new Set(schema.props.map((p) => p.name));
  allowed.add("child");
  allowed.add("children");
  if (node.props) {
    for (const key of Object.keys(node.props)) {
      if (!allowed.has(key)) {
        fail("unknown prop " + key + " for widget " + type);
      }
    }
  }
  return true;
};

const callNode = (node) => {
  validateNode(node);
  const type = node.type;
  const entries = [];
  if (node.props) {
    for (const key of Object.keys(node.props)) {
      entries.push(key + ": " + JSON.stringify(node.props[key]));
    }
  }
  const children = childrenOf(node);
  if (children.length > 0) {
    const childCalls = children.map(callNode);
    entries.push("children: [ " + childCalls.join(", ") + " ]");
  }
  return type + "({ " + entries.join(", ") + " })";
};

const collectUsed = (node, used) => {
  if (!node || typeof node !== "object") return;
  if (!used.includes(node.type)) used.push(node.type);
  for (const child of childrenOf(node)) collectUsed(child, used);
};

export const transpileUi = (definition, options = {}) => {
  const { from, map } = options;
  const ir = from ? toIr(definition, from, map) : definition;
  let root = ir && ir.root ? ir.root : ir;
  if (!root || typeof root !== "object") fail("definition must contain a root widget");
  validateNode(root);
  const used = [];
  collectUsed(root, used);
  const importLine = "import { " + used.join(", ") + " } from \"flet-box\";";
  const call = callNode(root);
  return importLine + "\n" + call + ";";
};
