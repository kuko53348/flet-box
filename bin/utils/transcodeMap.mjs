/**
 * @file transcodeMap.mjs
 * @description
 * Declarative mapping tables from source frameworks to the FletBox IR
 * (`{ root: { type, props, children } }`).
 *
 * Each adapter maps widget names and prop names; it never invents a FletBox
 * widget or prop. Anything unmapped is reported as an error so a human decides.
 *
 * Flet / Flutter / React / Kotlin (Compose) / Swift (SwiftUI) are represented
 * as JSON trees of the same shape as the source UI declaration:
 *   { root: { type: "<source widget>", props: { ... }, children: [ ... ] } }
 *
 * This is the first half of the transcode path documented in
 * docs/plans/team-transcode-to-fletbox.md; the second half is the validated
 * emitter in bin/utils/transpileFletBox.mjs.
 */
import { getWidgetSchema } from "../../src/widget-factory/schema.js";

export const ORIGINS = ["flet", "flutter", "react", "kotlin", "swift"];

/** Special mapping targets handled by toIr(). */
const CHILDREN = "$children";
const CHILD = "$child";
const TEXT = "$text";

const MAPS = {
  flet: {
    widgets: {
      Column: { type: "Column", props: { spacing: "gap", controls: CHILDREN } },
      Row: { type: "Row", props: { spacing: "gap", controls: CHILDREN } },
      Container: { type: "Container", props: { content: CHILD, bgcolor: "bgColor", padding: "padding", margin: "margin", width: "width", height: "height" } },
      Text: { type: "Text", props: { value: "text", size: "size", color: "color", weight: "weight", text_align: "align" } },
      ElevatedButton: { type: "Button", props: { text: "text", on_click: "onPress" } },
      TextButton: { type: "Button", props: { text: "text", on_click: "onPress" } },
      IconButton: { type: "IconButton", props: { icon: "icon", on_click: "onPress" } },
      TextField: { type: "Input", props: { value: "value", hint_text: "placeholder", on_change: "onChange" } },
      Checkbox: { type: "Checkbox", props: { value: "checked", label: "label", on_change: "onChange" } },
      Switch: { type: "Switch", props: { value: "checked", on_change: "onChange" } },
      Image: { type: "Image", props: { src: "src", width: "width", height: "height" } },
      Card: { type: "Card", props: { content: CHILD } },
      Divider: { type: "Divider", props: {} },
      ListView: { type: "ListView", props: { controls: CHILDREN } },
    },
  },
  flutter: {
    widgets: {
      Column: { type: "Column", props: { children: CHILDREN, spacing: "gap", mainAxisAlignment: "justify", crossAxisAlignment: "alignItems" } },
      Row: { type: "Row", props: { children: CHILDREN, spacing: "gap", mainAxisAlignment: "justify", crossAxisAlignment: "alignItems" } },
      Container: { type: "Container", props: { child: CHILD, color: "bgColor", padding: "padding", margin: "margin", width: "width", height: "height" } },
      Text: { type: "Text", props: { data: "text" } },
      ElevatedButton: { type: "Button", props: { onPressed: "onPress", child: CHILD } },
      Icon: { type: "Icon", props: { icon: "icon", size: "size", color: "color" } },
      Image: { type: "Image", props: { src: "src", width: "width", height: "height" } },
      TextField: { type: "Input", props: { onChanged: "onChange" } },
      Checkbox: { type: "Checkbox", props: { value: "checked", onChanged: "onChange" } },
      Switch: { type: "Switch", props: { value: "checked", onChanged: "onChange" } },
      Card: { type: "Card", props: { child: CHILD } },
      Divider: { type: "Divider", props: {} },
      ListView: { type: "ListView", props: { children: CHILDREN } },
    },
  },
  react: {
    widgets: {
      div: { type: "Container", props: { className: "class" } },
      View: { type: "Container", props: { className: "class" } },
      Text: { type: "Text", props: { children: TEXT } },
      span: { type: "Text", props: { children: TEXT } },
      Button: { type: "Button", props: { title: "text", onPress: "onPress", children: TEXT } },
      TouchableOpacity: { type: "Button", props: { onPress: "onPress", children: CHILDREN } },
      Image: { type: "Image", props: { src: "src", alt: "alt", width: "width", height: "height" } },
      TextInput: { type: "Input", props: { value: "value", placeholder: "placeholder", onChangeText: "onChange" } },
      input: { type: "Input", props: { value: "value", placeholder: "placeholder", onChange: "onChange" } },
      ScrollView: { type: "Column", props: { children: CHILDREN } },
      FlatList: { type: "ListView", props: { data: "items", children: CHILDREN } },
      Switch: { type: "Switch", props: { value: "checked", onValueChange: "onChange" } },
      CheckBox: { type: "Checkbox", props: { value: "checked", onChange: "onChange" } },
    },
  },
  kotlin: {
    widgets: {
      Column: { type: "Column", props: { children: CHILDREN, verticalArrangement: "justify", horizontalAlignment: "alignItems" } },
      Row: { type: "Row", props: { children: CHILDREN, horizontalArrangement: "justify", verticalAlignment: "alignItems" } },
      Box: { type: "Container", props: { children: CHILDREN, modifier: "class" } },
      Text: { type: "Text", props: { text: "text", fontSize: "size", color: "color", fontWeight: "weight" } },
      Button: { type: "Button", props: { text: "text", onClick: "onPress" } },
      Image: { type: "Image", props: { src: "src", contentDescription: "alt" } },
      TextField: { type: "Input", props: { value: "value", placeholder: "placeholder", onValueChange: "onChange" } },
      OutlinedTextField: { type: "Input", props: { value: "value", placeholder: "placeholder", onValueChange: "onChange" } },
      Checkbox: { type: "Checkbox", props: { checked: "checked", onCheckedChange: "onChange" } },
      Switch: { type: "Switch", props: { checked: "checked", onCheckedChange: "onChange" } },
      Divider: { type: "Divider", props: {} },
      Card: { type: "Card", props: { children: CHILDREN } },
      LazyColumn: { type: "ListView", props: { children: CHILDREN } },
      LazyRow: { type: "ListView", props: { children: CHILDREN } },
      ScrollView: { type: "Column", props: { children: CHILDREN } },
    },
  },
  swift: {
    widgets: {
      VStack: { type: "Column", props: { spacing: "gap", alignment: "alignItems", children: CHILDREN } },
      HStack: { type: "Row", props: { spacing: "gap", alignment: "alignItems", children: CHILDREN } },
      ZStack: { type: "Stack", props: { children: CHILDREN } },
      Text: { type: "Text", props: { value: "text", text: "text" } },
      Button: { type: "Button", props: { title: "text", action: "onPress" } },
      Image: { type: "Image", props: { name: "src", src: "src" } },
      TextField: { type: "Input", props: { text: "value", prompt: "placeholder" } },
      Toggle: { type: "Switch", props: { isOn: "checked" } },
      Divider: { type: "Divider", props: {} },
      ScrollView: { type: "Column", props: { children: CHILDREN } },
      List: { type: "ListView", props: { children: CHILDREN } },
      NavigationLink: { type: "Button", props: { destination: CHILD, children: CHILDREN } },
      LazyVStack: { type: "Column", props: { children: CHILDREN } },
      LazyHStack: { type: "Row", props: { children: CHILDREN } },
    },
  },
};

const allowedPropsFor = (widgetName) => {
  const schema = getWidgetSchema(widgetName);
  return new Set(schema.props.map((p) => p.name));
};

/**
 * Validate the origin name before using its table.
 * @param {string} origin
 * @returns {{ widgets: Object }}
 */
export const mappingFor = (origin) => {
  const table = MAPS[origin];
  if (!table) throw new Error("unknown origin: " + String(origin) + " (expected " + ORIGINS.join(", ") + ")");
  return table;
};

/**
 * Convert an origin-shaped JSON tree into the FletBox IR.
 * Unknown widgets and props are errors, never guesses.
 *
 * @param {Object} definition - { root: node } or node
 * @param {string} origin - one of ORIGINS
 * @param {Object} [extraWidgets] - additional widget entries for this origin
 * @returns {{ root: { type: string, props?: Object, children?: Array } }}
 */
export const toIr = (definition, origin, extraWidgets = {}) => {
  const table = mappingFor(origin);
  const widgets = { ...table.widgets, ...extraWidgets };
  const root = definition && definition.root ? definition.root : definition;
  if (!root || typeof root !== "object") throw new Error("definition must contain a root widget");

  const convert = (node) => {
    if (typeof node === "string" || typeof node === "number") {
      return { type: "Text", props: { text: String(node) } };
    }
    if (!node || typeof node !== "object") throw new Error("widget node must be an object");
    const sourceType = node.type || node.widget || node.name;
    const entry = widgets[sourceType];
    if (!entry) throw new Error("unknown " + origin + " widget: " + String(sourceType));
    const allowed = allowedPropsFor(entry.type);
    const props = {};
    const children = [];
    const sourceProps = { ...(node.props || {}) };
    if (node.children !== undefined) sourceProps.children = node.children;
    if (node.child !== undefined) sourceProps.child = node.child;

    for (const [key, value] of Object.entries(sourceProps)) {
      const target = entry.props[key];
      if (target === undefined && (key === "children" || key === "child")) {
        const list = key === "children" && Array.isArray(value) ? value : [value];
        for (const item of list) children.push(convert(item));
        continue;
      }
      if (target === CHILDREN) {
        const list = Array.isArray(value) ? value : [value];
        for (const item of list) children.push(convert(item));
      } else if (target === CHILD) {
        children.push(convert(value));
      } else if (target === TEXT) {
        if (typeof value === "string" || typeof value === "number") props.text = String(value);
        else children.push(convert(value));
      } else if (target) {
        if (value && typeof value === "object" && !Array.isArray(value)) {
          throw new Error("flat props only: " + key + " is an object");
        }
        props[target] = value;
      } else if (allowed.has(key)) {
        if (value && typeof value === "object" && !Array.isArray(value)) {
          throw new Error("flat props only: " + key + " is an object");
        }
        props[key] = value;
      } else {
        throw new Error("unmapped " + origin + " prop " + key + " for " + String(sourceType));
      }
    }
    if (children.length > 0) return { type: entry.type, props, children };
    return { type: entry.type, props };
  };

  return { root: convert(root) };
};
