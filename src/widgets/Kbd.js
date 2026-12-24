/**
 * @file Kbd.js
 * @description Keyboard keycap for shortcut hints and command palettes.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { composeUpdate } from "../utils/composeUpdate.js";

const KEYCAP_FONT = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

const keycapStyle = () => ({
  fontFamily: KEYCAP_FONT,
  fontSize: 12,
  fontWeight: "600",
  lineHeight: 1.2,
  color: colors.textSecondary,
  backgroundColor: colors.gray100,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: colors.border,
  borderRadius: 6,
  paddingTop: 2,
  paddingBottom: 2,
  paddingLeft: 6,
  paddingRight: 6,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  boxSizing: "border-box",
  whiteSpace: "nowrap",
});

const plainStyle = () => ({
  backgroundColor: "transparent",
  borderWidth: 0,
  borderStyle: "solid",
  borderColor: "transparent",
  paddingTop: 0,
  paddingBottom: 0,
  paddingLeft: 0,
  paddingRight: 0,
});

/**
 * A keyboard keycap.
 *
 * Pass `text` for one keycap (e.g. "Ctrl + K" or "⌘K"), or `keys` to render a
 * combination as separate keycaps joined by a plus sign (e.g. ["Ctrl", "K"]).
 * The element is the semantic <kbd> element and follows the theme tokens.
 *
 * @param {Object} [props]
 * @param {string} [props.text=""] - Label of one keycap.
 * @param {string[]} [props.keys] - Keys of a combination, rendered as separate keycaps.
 * @returns {HTMLElement}
 */
export const Kbd = (props = {}) => {
  const { text = "", keys = [], ...rest } = props;
  let currentText = text;
  let currentKeys = Array.isArray(keys) ? keys.map((key) => String(key)) : [];

  const root = WidgetFactory({
    tag: "kbd",
    widgetName: "Kbd",
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    ...rest,
  });

  const paint = () => {
    if (currentKeys.length) {
      root.update({ ...plainStyle(), display: "inline-flex", alignItems: "center", gap: 4 });
      root.replaceChildren();
      currentKeys.forEach((key, index) => {
        if (index > 0) {
          root.appendChild(
            WidgetFactory({
              tag: "span",
              text: "+",
              fontSize: 12,
              color: colors.textSecondary,
              lineHeight: 1,
            }),
          );
        }
        root.appendChild(
          WidgetFactory({
            tag: "kbd",
            ...keycapStyle(),
            textContent: key,
          }),
        );
      });
      return;
    }
    root.replaceChildren();
    root.update({
      ...keycapStyle(),
      display: "inline-flex",
      alignItems: "center",
      gap: 0,
      textContent: String(currentText ?? ""),
    });
  };
  paint();

  composeUpdate(root, ["text", "keys"], (next) => {
    let changed = false;
    if (next.text !== undefined) {
      currentText = next.text;
      // A text update switches back from a combination to one keycap.
      if (next.keys === undefined) currentKeys = [];
      changed = true;
    }
    if (next.keys !== undefined) {
      currentKeys = Array.isArray(next.keys) ? next.keys.map((key) => String(key)) : [];
      changed = true;
    }
    if (changed) paint();
  });

  return root;
};

export default Kbd;
