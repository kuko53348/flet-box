/**
 * @file RangeInput.js
 * @description Native `<input type="range">` wrapper for cases where the custom
 * Slider widget styling does not fit (e.g. heavily CSS-styled native ranges).
 */
import { WidgetFactory } from "../widget-factory/index.js";

export const RangeInput = (props = {}) => {
  const {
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

  if (typeof onInput === "function") input.addEventListener("input", onInput);
  if (typeof onChange === "function") input.addEventListener("change", onChange);
  if (typeof ref === "function") ref(input);
  return input;
};

export default RangeInput;
