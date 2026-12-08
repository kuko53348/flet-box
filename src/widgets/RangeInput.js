/**
 * @file RangeInput.js
 * @description Native `<input type="range">` wrapper for cases where the custom
 * Slider widget styling does not fit (e.g. heavily CSS-styled native ranges).
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";

export const RangeInput = (props = {}) => {
  let {
    value = 0,
    min = 0,
    max = 100,
    step = 1,
    disabled = false,
    onInput,
    onChange,
    ref,
    ...rest
  } = props;

  const input = WidgetFactory({
    tag: "input",
    widgetName: "RangeInput",
    type: "range",
    min: String(min),
    max: String(max),
    step: String(step),
    value: String(value),
    disabled: Boolean(disabled),
    ...rest,
  });

  let inputHandler = typeof onInput === "function" ? onInput : null;
  let changeHandler = typeof onChange === "function" ? onChange : null;
  if (inputHandler) input.addEventListener("input", inputHandler);
  if (changeHandler) input.addEventListener("change", changeHandler);

  composeUpdate(
    input,
    ["value", "min", "max", "step", "disabled", "onInput", "onChange"],
    (next) => {
      if (next.value !== undefined) input.value = String(next.value ?? "");
      if (next.min !== undefined) input.setAttribute("min", String(next.min));
      if (next.max !== undefined) input.setAttribute("max", String(next.max));
      if (next.step !== undefined) input.setAttribute("step", String(next.step));
      if (next.disabled !== undefined) input.disabled = Boolean(next.disabled);
      if (next.onInput !== undefined) {
        if (inputHandler) input.removeEventListener("input", inputHandler);
        inputHandler = typeof next.onInput === "function" ? next.onInput : null;
        if (inputHandler) input.addEventListener("input", inputHandler);
      }
      if (next.onChange !== undefined) {
        if (changeHandler) input.removeEventListener("change", changeHandler);
        changeHandler = typeof next.onChange === "function" ? next.onChange : null;
        if (changeHandler) input.addEventListener("change", changeHandler);
      }
    },
  );

  if (typeof ref === "function") ref(input);
  return input;
};

export default RangeInput;
