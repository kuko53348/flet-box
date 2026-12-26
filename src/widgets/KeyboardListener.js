/**
 * @file KeyboardListener.js
 * @description A focusable wrapper that reports key presses inside it as
 * normalized keyboard events.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { guardHandler } from "../utils/errorBoundary.js";
import { normalizeKeyboardEvent } from "../tools/keyboard.js";

const WIDGET_PROP_KEYS = ["content", "autofocus", "onKeyDown", "onKeyUp", "onKeyRepeat"];

/**
 * A focusable listener whose subtree receives key down, repeat and key up
 * events. With `autofocus: true` it takes focus as soon as it mounts, which is
 * how a game or remote control captures the arrow keys without a text field.
 *
 * @param {Object} [props]
 * @param {HTMLElement|HTMLElement[]} [props.content] - Content shown inside the listener.
 * @param {HTMLElement|HTMLElement[]} [props.child] - Alias for `content`.
 * @param {boolean} [props.autofocus=false] - Focus the listener when it mounts.
 * @param {(event: Object) => void} [props.onKeyDown] - Key pressed (not a repeat).
 * @param {(event: Object) => void} [props.onKeyRepeat] - Key held and repeating.
 * @param {(event: Object) => void} [props.onKeyUp] - Key released.
 * @returns {HTMLElement} The focusable listener root.
 */
export const KeyboardListener = (props = {}) => {
  const {
    content,
    child,
    children,
    autofocus = false,
    onKeyDown,
    onKeyUp,
    onKeyRepeat,
    tabIndex,
    ...rest
  } = props;

  const initial = content !== undefined ? content : child !== undefined ? child : children;
  let currentOnKeyDown = onKeyDown;
  let currentOnKeyUp = onKeyUp;
  let currentOnKeyRepeat = onKeyRepeat;
  let currentAutofocus = Boolean(autofocus);

  const root = WidgetFactory({
    tag: "div",
    widgetName: "KeyboardListener",
    tabIndex: tabIndex === undefined ? 0 : tabIndex,
    ...rest,
  });

  const setSlot = (next) => {
    const nodes = next == null ? [] : Array.isArray(next) ? next : [next];
    root.replaceChildren(...nodes);
  };
  if (initial !== undefined) setSlot(initial);

  const handleDown = guardHandler(
    (event) => {
      const normalized = normalizeKeyboardEvent(event, "down");
      if (event.repeat) {
        if (typeof currentOnKeyRepeat === "function") currentOnKeyRepeat(normalized);
        return;
      }
      if (typeof currentOnKeyDown === "function") currentOnKeyDown(normalized);
    },
    { widgetName: "KeyboardListener", event: "keydown" },
  );
  const handleUp = guardHandler(
    (event) => {
      if (typeof currentOnKeyUp === "function") {
        currentOnKeyUp(normalizeKeyboardEvent(event, "up"));
      }
    },
    { widgetName: "KeyboardListener", event: "keyup" },
  );

  root.addEventListener("keydown", handleDown);
  root.addEventListener("keyup", handleUp);

  if (currentAutofocus) {
    root.onMount(() => {
      if (currentAutofocus && typeof root.focus === "function") root.focus();
    });
  }

  composeUpdate(root, WIDGET_PROP_KEYS, (next) => {
    if (next.onKeyDown !== undefined) currentOnKeyDown = next.onKeyDown;
    if (next.onKeyUp !== undefined) currentOnKeyUp = next.onKeyUp;
    if (next.onKeyRepeat !== undefined) currentOnKeyRepeat = next.onKeyRepeat;
    if (next.autofocus !== undefined) {
      currentAutofocus = Boolean(next.autofocus);
      if (currentAutofocus && typeof root.focus === "function") root.focus();
    }
    if (next.content !== undefined) setSlot(next.content);
  });

  let released = false;
  root.onUnmount(() => {
    if (released) return;
    released = true;
    root.removeEventListener("keydown", handleDown);
    root.removeEventListener("keyup", handleUp);
  });

  return root;
};

export default KeyboardListener;
