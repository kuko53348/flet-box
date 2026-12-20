/**
 * @file RadioGroup.js
 * @description One choice out of a list, with the group semantics and the
 * roving focus the radio pattern asks for.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { Radio } from "./Radio.js";

/** One option as `{ value, label, disabled }`: a bare string is both. */
const normalize = (item) => {
  if (item === null || item === undefined) return null;
  if (typeof item === "object") {
    const value = item.value ?? item.label;
    return {
      value: String(value),
      label: String(item.label ?? value),
      disabled: item.disabled === true,
    };
  }
  return { value: String(item), label: String(item), disabled: false };
};

/**
 * A radio group.
 *
 * Each option is a real `Radio` (its own dot and label), and the group adds
 * what a pile of radios does not have: one `radiogroup` with a name, a roving
 * tab stop, and arrows/Home/End that move the selection. `onChange` fires on a
 * press or a key, never on `setValue()`.
 *
 * @param {Object} [props]
 * @param {Array<string|{ value: any, label?: string, disabled?: boolean }>} [props.items=[]]
 * @param {string} [props.value] - Selected value (the first enabled option by default).
 * @param {(value: string, item: Object) => void} [props.onChange]
 * @param {"row"|"column"} [props.direction="column"] - Layout of the options.
 * @param {string} [props.label="Opciones"] - Accessible name of the group.
 * @param {boolean} [props.disabled=false] - Disables every option.
 * @returns {HTMLElement} The root, with `getValue()` and `setValue()`.
 */
export const RadioGroup = (props = {}) => {
  const {
    items = [],
    value,
    onChange,
    direction = "column",
    label = "Opciones",
    disabled = false,
    ...rest
  } = props;

  const toChoices = (list) => (Array.isArray(list) ? list : [list]).map(normalize).filter(Boolean);
  let choices = toChoices(items);
  let current = value !== undefined ? String(value) : choices.find((item) => !item.disabled)?.value ?? null;
  let pressHandler = onChange;
  let isDisabled = Boolean(disabled);

  const root = WidgetFactory({
    tag: "div",
    widgetName: "RadioGroup",
    role: "radiogroup",
    "aria-label": label,
    display: "flex",
    flexDirection: direction === "row" ? "row" : "column",
    gap: 8,
    ...rest,
  });

  let radios = [];

  const focusAt = (index) => {
    const radio = radios[index];
    if (!radio) return;
    if (typeof radio.focus === "function") radio.focus();
  };

  const paint = () => {
    radios.forEach((radio, index) => {
      const item = choices[index];
      const selected = item.value === current;
      radio.update({ selected, disabled: isDisabled || item.disabled });
      // Roving tab stop: the group is one Tab stop and the arrows move inside.
      radio.tabIndex = selected ? 0 : -1;
    });
  };

  const select = (next, notify = true) => {
    if (next === current) return;
    current = next;
    paint();
    if (notify && typeof pressHandler === "function") {
      pressHandler(next, choices.find((item) => item.value === next));
    }
  };

  const rebuild = () => {
    while (root.firstChild) root.removeChild(root.firstChild);
    radios = choices.map((item) =>
      Radio({
        label: item.label,
        selected: item.value === current,
        disabled: isDisabled || item.disabled,
        onPress: () => select(item.value),
      }),
    );
    radios.forEach((radio) => root.appendChild(radio));
    paint();
  };

  const onKeyDown = (event) => {
    if (isDisabled) return;
    const keys = ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const enabled = choices
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => !item.disabled);
    if (!enabled.length) return;
    let target;
    if (event.key === "Home") {
      target = enabled[0];
    } else if (event.key === "End") {
      target = enabled[enabled.length - 1];
    } else {
      const step = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1;
      const at = enabled.findIndex(({ item }) => item.value === current);
      target = enabled[(((at < 0 ? 0 : at) + step) % enabled.length + enabled.length) % enabled.length];
    }
    select(target.item.value);
    focusAt(target.index);
  };
  root.addEventListener("keydown", onKeyDown);
  root.onUnmount(() => root.removeEventListener("keydown", onKeyDown));

  root.getValue = () => current;
  root.setValue = (next) => select(String(next), false);

  composeUpdate(root, ["items", "value", "disabled", "onChange", "label"], (next) => {
    if (next.onChange !== undefined) pressHandler = next.onChange;
    if (next.label !== undefined) root.setAttribute("aria-label", next.label);
    let rebuildNeeded = false;
    if (next.items !== undefined) {
      choices = toChoices(next.items);
      rebuildNeeded = true;
    }
    if (next.value !== undefined) {
      current = String(next.value);
      rebuildNeeded = true;
    }
    if (next.disabled !== undefined) {
      isDisabled = Boolean(next.disabled);
      rebuildNeeded = true;
    }
    if (rebuildNeeded) rebuild();
  });

  rebuild();
  return root;
};

export default RadioGroup;
