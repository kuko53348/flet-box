/**
 * @file Input.js
 * @description Text input with label, validation and controlled/uncontrolled value.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { TAP_MINIMUM } from "../tools/index.js";
import { Icon } from "./Icon.js";
import { TextInputValidator } from "../utils/TextInputValidator.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { injectStyle } from "../utils/styleInjector.js";
import { isReactive, reactiveKeyOf, resolveReactive } from "../widget-factory/reactiveValue.js";
import { registerWidget } from "../tools/useState.js";

/**
 * @typedef {Object} InputProps
 * @property {string} [value=""] - Initial value of the input field.
 * @property {string} [placeholder=""] - Placeholder text shown when the field is empty.
 * @property {string} [type="text"] - HTML input type (e.g. "text", "password", "email").
 * @property {string} [label] - Label text rendered above the input.
 * @property {boolean|string} [error=false] - If truthy, renders the input in error state. A string value is used as the error message.
 * @property {boolean} [disabled=false] - Disables interaction with the input.
 * @property {boolean} [readonly=false] - Makes the input read-only (focusable but not editable).
 * @property {boolean} [readOnly=false] - Common-prop spelling of `readonly`; both names reach the native field.
 * @property {"small"|"medium"|"large"} [size="medium"] - Controls padding and font size.
 * @property {"outlined"|"filled"|"underlined"} [variant="outlined"] - Visual style of the input border.
 * @property {boolean} [fullWidth=false] - When true, the input stretches to fill its container.
 * @property {number} [borderRadius=24] - Border radius of the input wrapper in pixels.
 * @property {string} [iconLeft] - Material icon name to show on the left side.
 * @property {string} [iconRight] - Material icon name to show on the right side.
 * @property {string} [iconColor] - Color of the icons.
 * @property {number} [iconSize=20] - Size of the icons in pixels.
 * @property {Function} [onIconPress] - Called when either icon is pressed.
 * @property {boolean} [clearable=false] - Shows a trailing button that empties the field.
 * @property {boolean} [passwordToggle=false] - Shows a trailing button that reveals or hides the value.
 * @property {Function} [onEnter] - Called with (value, event) when the user presses Enter in the field.
 * @property {"none"|"letters"|"numbers"|"email"|"alphanumeric"|"safe"|"custom"} [validation="none"] - Validation mode applied on each keystroke and on blur.
 * @property {number} [maxLength] - Maximum number of characters allowed.
 * @property {boolean} [required=false] - Marks the field as required; validation fails on empty values.
 * @property {string} [customPattern] - RegExp string used when validation is "custom".
 * @property {string|RegExp|Function} [inputFilter] - Live filter on every keystroke: a regex the whole value must match, or a function returning the filtered string, true to accept or false/null to reject.
 * @property {Function} [onValidated] - Called with (isValid, message) after every validation run.
 * @property {boolean} [showValidationMessage=true] - Whether to display the inline validation message below the input.
 * @property {boolean} [showValidationIcon=true] - Whether to show the ✓/✗ icon inside the input.
 * @property {string} [helper] - Permanent hint below the field; an error message takes its place.
 * @property {boolean} [showCounter=false] - Shows the current/max character count when `maxLength` is set.
 * @property {*} [prefix] - Widget rendered inside the field, before the native input.
 * @property {*} [suffix] - Widget rendered inside the field, after the native input.
 * @property {Function} [onSelectionChange] - Called with `{ start, end, value }` whenever the selection can change.
 * @property {string} [selectionColor] - Background of the selected text; defaults to the live theme's primary token (null keeps the browser default).
 * @property {string} [selectionTextColor] - Ink of the selected text; defaults to the live theme's onPrimary token.
 * @property {Function} [onInput] - Called with (value, event) on every keystroke.
 * @property {Function} [onChange] - Called with (value, event) after filtering/validation.
 * @property {Function} [onFocus] - Called when the input receives focus.
 * @property {Function} [onBlur] - Called when the input loses focus and final validation runs.
 */

/** Suffix for generated field ids, so two Inputs never share one. */
let inputIdSeed = 0;

// The selection highlight defaults to the live theme's primary plate and its
// readable ink. Both are CSS variables applyPalette writes on :root, so an
// accent or theme change moves the highlight without rebuilding every input.
const DEFAULT_SELECTION_COLOR = "var(--color-primary)";
const DEFAULT_SELECTION_INK = "var(--color-onPrimary)";
const SELECTION_RULE =
  "[data-fb-selection]::selection { background-color: var(--fb-selection-color, var(--color-primary, #18181b)); color: var(--fb-selection-ink, var(--color-onPrimary, #ffffff)); }";

const applySelectionHighlight = (input, selectionColor, selectionTextColor) => {
  if (!input) return;
  if (selectionColor === null) {
    input.removeAttribute("data-fb-selection");
    input.style.removeProperty("--fb-selection-color");
    input.style.removeProperty("--fb-selection-ink");
    return;
  }
  injectStyle("fletbox-input-selection", SELECTION_RULE);
  input.setAttribute("data-fb-selection", "");
  input.style.setProperty(
    "--fb-selection-color",
    selectionColor === undefined ? DEFAULT_SELECTION_COLOR : selectionColor,
  );
  input.style.setProperty(
    "--fb-selection-ink",
    selectionTextColor === undefined || selectionTextColor === null
      ? DEFAULT_SELECTION_INK
      : selectionTextColor,
  );
};

/** Maps the public `align` values to the native CSS text-align. */
const ALIGN_TO_TEXT_ALIGN = (align) => {
  const value = String(align ?? "left").toLowerCase();
  if (value === "start") return "left";
  if (value === "end") return "right";
  return ["left", "center", "right", "justify"].includes(value) ? value : "left";
};

/**
 * A fully-featured text input widget with built-in validation, icons, and theme support.
 *
 * Supports multiple visual variants (outlined, filled, underlined), configurable sizes,
 * optional left/right icons, and a rich validation system driven by `TextInputValidator`.
 * The public API exposed on the returned element allows programmatic control of the value,
 * validation state, focus, and blur.
 *
 * @param {InputProps} props
 * @returns {HTMLElement} A `<div>` acting as the input container, augmented with public methods:
 *   - `getValue()` → current string value
 *   - `setValue(newValue)` → updates value and reruns validation
 *   - `isValid()` → returns whether the current value passes validation
 *   - `validate()` → runs validation and updates the UI, returns `{ valid, message }`
 *   - `reset()` → clears the value
 *   - `focus()` / `blur()` → delegate to the native `<input>`
 *   - `_input` → reference to the underlying native `<input>` element
 */
export const Input = (props = {}) => {
  // ========== PROPS ==========
  let {
    value = "",
    placeholder = "",
    type = "text",
    label,
    error = false,
    disabled = false,
    readonly = false,
    readOnly: readOnlyProp,
    // Whether the field's text can be selected (Flet's interactive selection).
    selectable = true,
    size = "medium",
    variant = "outlined",
    fullWidth = false,
    borderRadius = 16,
    // The field's own vertical rhythm: a denser one or an explicit padding.
    dense = false,
    contentPadding,
    // The field wrapper is the painted box (it owns the border and the radius),
    // so the caller's fill belongs there, not on the outer layout container.
    bgColor,

    iconLeft,
    iconRight,
    iconColor = colors.textSecondary,
    iconSize = 20,
    onIconPress,

    clearable = false,
    passwordToggle = false,

    validation = "none",
    inputFilter,
    maxLength,
    required = false,
    customPattern,
    onValidated,
    showValidationMessage = true,
    showValidationIcon = true,
    helper,
    showCounter = false,
    prefix,
    suffix,
    onSelectionChange,

    // Off by default: without it the browser offers previously typed
    // values ("something old from memory") that append to what the user
    // is writing now — token fields especially. Callers who want
    // autofill (login forms) pass autocomplete="on" explicitly.
    autocomplete = "off",
    autofocus = false,
    // The platform's autocorrect hint, whether it offers suggestions, and the
    // colour of the selected text.
    autocorrect,
    enableSuggestions,
    selectionColor,
    selectionTextColor,

    onInput,
    onChange,
    // Explicit alias for `onChange`: apps that also use `<select>`/forms can
    // name the same handler consistently without guessing the field's event.
    onValueChange,
    onFocus,
    onBlur,
    onEnter,
    onTapOutside,
    ...rest
  } = props;

  // These describe the FIELD, not the wrapper. The generic engine would put
  // them on the outer div, where the browser never reads them, so they leave
  // `rest` here and are written on the native input below.
  const fieldAttributes = {};
  for (const name of [
    "accept", "capture", "enterKeyHint", "autoCapitalize", "inputMode",
    "inputmode", "multiple", "cols", "spellcheck",
  ]) {
    if (rest[name] !== undefined) {
      fieldAttributes[name] = rest[name];
      delete rest[name];
    }
  }

  // The common-prop spelling wins into the same state: `readOnly` is what
  // CommonProps promises, `readonly` is this widget's own name for it.
  readonly = Boolean(readonly || readOnlyProp);

  // A reactive `value` (a useState hook passed straight in) is resolved here,
  // like Dropdown does for its own keys. Left raw, the first String() the field
  // performs inside the component build coerces the live hook, marks the key
  // structural and turns every keystroke into a full app re-render. The key is
  // bound after composeUpdate so a state change patches the native field.
  let valueKey = null;
  if (isReactive(value)) {
    valueKey = reactiveKeyOf(value);
    value = resolveReactive(value);
  }

  // ========== INTERNAL STATE ==========
  let currentValue = value;
  let isValid = true;
  let validationMessage = "";

  // The `<label>` needs a `for` that matches the native input's `id`, otherwise
  // assistive tech never hears the field's name — the click-to-focus handler is
  // not an association. Deriving it from the caller's `id` keeps the generated
  // DOM predictable when the field is inside a form.
  const fieldId =
    typeof rest.id === "string" && rest.id
      ? `${rest.id}-input`
      : `fletbox-input-${++inputIdSeed}`;

  // The message under the field is what `aria-describedby` points at while the
  // field is invalid. A described-by that names a `display: none` node is a
  // control that claims a description it does not have, so the reference and the
  // message appear and disappear together.
  const errorId = `${fieldId}-error`;
  const helperId = `${fieldId}-helper`;
  // Built below the field; updateValidationUI owns their text and visibility,
  // so they are declared here where every closure can see them.
  let helperElement = null;
  let counterElement = null;
  let helperRow = null;
  // Slots stay in the wrapper so an update can swap their widget in place.
  let prefixSlot = null;
  let suffixSlot = null;

  // DOM element references — populated during the build phase below
  let inputElement = null;
  let validationIcon = null;
  let errorMessageElement = null;
  let inputWrapper = null;
  let container = null;
  let clearButton = null;

  // ========== SIZES ==========
  /**
   * Framework units, not CSS strings: this widget builds a real `<input>` and
   * writes `style.*` by hand, so every length here goes through `toREM` at the
   * point of use. Written as `"10px 14px"` the field froze at 16px base and the
   * reader who raises their font got small text inside a control that should have
   * grown with it. `minHeight` is the Fitts floor — a text field is a target.
   */
  const sizes = {
    small: { padding: [4, 12], fontSize: 12, iconSize: 16, minHeight: 32 },
    medium: { padding: [8, 12], fontSize: 14, iconSize: 20, minHeight: TAP_MINIMUM },
    large: { padding: [12, 16], fontSize: 16, iconSize: 24, minHeight: 48 },
  };
  const sz = sizes[size] || sizes.medium;

  // ========== VALIDATION ==========

  /**
   * Validates a value against the current validation rules.
   * Does NOT mutate state — just returns the result so it can be used
   * both inline (on input) and on blur.
   *
   * @param {string} val - The value to validate.
   * @returns {{ valid: boolean, message: string }}
   */
  const validateValue = (val) => {
    let valid = true;
    let message = "";

    if (required && !val) {
      valid = false;
      message = "This field is required";
    } else if (val && valid) {
      switch (validation) {
        case "letters":
          if (!TextInputValidator.isOnlyLetters(val)) {
            valid = false;
            message = "Only letters allowed";
          }
          break;
        case "numbers":
          if (!TextInputValidator.isOnlyNumbers(val)) {
            valid = false;
            message = "Only numbers allowed";
          }
          break;
        case "email":
          if (!TextInputValidator.isEmail(val)) {
            valid = false;
            message = "Invalid email address";
          }
          break;
        case "alphanumeric":
          if (!/^[a-zA-Z0-9\s]+$/.test(val)) {
            valid = false;
            message = "Only letters and numbers allowed";
          }
          break;
        case "safe":
          if (!TextInputValidator.isSafe(val)) {
            valid = false;
            message = "Contains unsafe characters";
          }
          break;
        case "custom":
          if (customPattern && !new RegExp(customPattern).test(val)) {
            valid = false;
            message = "Invalid format";
          }
          break;
      }
    }
    return { valid, message };
  };

  /**
   * Applies the caller's live inputFilter: a regex the whole candidate value
   * must match (rejecting the edit otherwise), or a function that returns the
   * filtered string, true/undefined to accept, or false/null to reject.
   *
   * @param {string} candidate
   * @returns {string|null} the accepted value, or null when the edit is rejected.
   */
  const applyInputFilter = (candidate) => {
    if (inputFilter === undefined || inputFilter === null || inputFilter === "") return candidate;
    try {
      if (typeof inputFilter === "function") {
        const result = inputFilter(candidate);
        if (result === false || result === null) return null;
        if (typeof result === "string") return result;
        return candidate;
      }
      const source = inputFilter instanceof RegExp ? inputFilter.source : String(inputFilter);
      const flags =
        inputFilter instanceof RegExp ? inputFilter.flags.replace(/[gy]/g, "") : "";
      const pattern = new RegExp(`^(?:${source})$`, flags);
      return pattern.test(candidate) ? candidate : null;
    } catch (error) {
      // A broken pattern never blocks typing.
      return candidate;
    }
  };

  /**
   * Strips disallowed characters from a raw input value based on the active
   * validation mode. This is a live filter applied on every keystroke so the
   * user cannot type invalid characters in the first place.
   *
   * @param {string} val - Raw value from the input event.
   * @returns {string} Filtered value safe to store and display.
   */
  const filterValue = (val) => {
    if (!val) return val;
    switch (validation) {
      case "letters":
        return TextInputValidator.onlyLetters(val);
      case "numbers":
        return TextInputValidator.onlyNumbers(val);
      case "email":
        return TextInputValidator.filterEmail(val);
      case "alphanumeric":
        return TextInputValidator.onlyAlphanumeric(val);
      case "safe":
        return TextInputValidator.safeText(val);
      default:
        return val;
    }
  };

  // ========== UPDATE VALIDATION UI ==========

  /**
   * Syncs the visible validation state (border color, icon, error message) with
   * the current `isValid` / `validationMessage` / `error` prop values.
   * Should be called after every state change that could affect the UI.
   *
   * @param {boolean} valid - Whether the current value passes validation.
   */
  const updateValidationUI = (valid) => {
    if (!inputWrapper) return;

    // Border color logic:
    // - error prop takes precedence over internal validation
    // - green border when valid and a non-trivial validation mode is active
    let borderColorValue = colors.border;
    if (error) {
      borderColorValue = colors.danger;
    } else if (!valid && currentValue) {
      borderColorValue = colors.danger;
    } else if (currentValue && valid && validation !== "none") {
      borderColorValue = colors.success;
    }

    // The border is the validation signal and nothing else: 1px in every state,
    // recoloured by the verdict. Focusing the field does not touch it — the ring
    // a focused control wears is the engine's (`src/utils/focusRing.js`), and a
    // second hand-painted ring beside it reads as a doubled, thicker box.
    if (variant === "outlined") {
      inputWrapper.style.borderColor = borderColorValue;
    } else if (variant === "underlined") {
      inputWrapper.style.borderBottomColor = borderColorValue;
    }

    if (showValidationIcon && validationIcon) {
      if (currentValue && validation !== "none") {
        validationIcon.textContent = isValid ? "✓" : "✗";
        validationIcon.style.color = isValid ? colors.success : colors.danger;
        validationIcon.style.display = "flex";
      } else {
        validationIcon.style.display = "none";
      }
    }

    let messageToShow = "";
    if (validationMessage && showValidationMessage && !isValid && !error) {
      messageToShow = validationMessage;
    } else if (error) {
      messageToShow = error === true ? "Invalid value" : error;
    }

    if (errorMessageElement) {
      if (messageToShow) {
        errorMessageElement.textContent = messageToShow;
        errorMessageElement.style.color = colors.dangerStrong;
        errorMessageElement.style.display = "block";
      } else {
        errorMessageElement.style.display = "none";
      }
    }

    // A red rim says "wrong" to an eye and nothing to anyone else. `aria-invalid`
    // is the state, and the description is the reason, so they toggle together:
    // a field that is invalid with no message attached reads as a broken control.
    if (inputElement) {
      const describedBy = [];
      if (messageToShow) describedBy.push(errorId);
      else if (helper) describedBy.push(helperId);
      if (describedBy.length) {
        inputElement.setAttribute("aria-describedby", describedBy.join(" "));
      } else {
        inputElement.removeAttribute("aria-describedby");
      }
      if (messageToShow) inputElement.setAttribute("aria-invalid", "true");
      else inputElement.removeAttribute("aria-invalid");
    }

    // The helper is the field's permanent hint and the counter its length
    // budget: the error message wins the helper's place, the counter stays.
    const counterOn = Boolean(showCounter) && Boolean(maxLength);
    if (helperElement) {
      helperElement.textContent = helper || "";
      helperElement.style.display = helper && !messageToShow ? "block" : "none";
    }
    if (counterElement) {
      counterElement.style.display = counterOn ? "block" : "none";
      if (counterOn) {
        counterElement.textContent = `${String(currentValue ?? "").length}/${maxLength}`;
      }
    }
    if (helperRow) {
      helperRow.style.display = helper || counterOn ? "flex" : "none";
    }
  };

  /**
   * Central handler for every input event. Filters the raw value, enforces
   * `maxLength`, runs validation, updates the UI, and fires all relevant
   * callbacks in the correct order.
   *
   * @param {string} val - The raw value from the native input event.
   * @param {Event} event - The originating DOM event (passed through to callbacks).
   */
  // Writes the native value without moving the caret: assigning
  // `inputElement.value` (even to the same string) sends the selection
  // to the end in Chrome, so mid-text editing jumped the cursor on
  // every keystroke and typed/deleted text landed in the wrong place.
  const setNativeValue = ( /** @type {any} */v) => {
    if (!inputElement || inputElement.value === v) return;
    const focused = document.activeElement === inputElement;
    const start = inputElement.selectionStart;
    const end = inputElement.selectionEnd;
    inputElement.value = v;
    if (focused && start !== null && end !== null) {
      try {
        inputElement.setSelectionRange(Math.min(start, v.length), Math.min(end, v.length));
      } catch (e) {}
    }
  };

  /**
   * Replaces a slot's content with one widget (or its text form).
   * @param {HTMLElement|null} slot
   * @param {*} content
   * @returns {void}
   */
  const fillSlot = (slot, content) => {
    if (!slot) return;
    slot.replaceChildren();
    if (content === null || content === undefined) return;
    const isNode = content && typeof content === "object" && "nodeType" in content;
    slot.appendChild(isNode ? content : document.createTextNode(String(content)));
  };

  // External value sync (update({ value }) / setValue / direct assignment):
  // the container is a <div>, so the factory's `value` handling never
  // reaches the native input — without this, controlled updates were
  // silently dropped and the field kept showing the previous value
  // (typed text appended to old text instead of replacing it).
  const syncExternalValue = ( /** @type {any} */newValue) => {
    const v = newValue === null || newValue === undefined ? "" : String(newValue);
    currentValue = v;
    setNativeValue(v);
    if (clearButton) clearButton.style.display = v ? "flex" : "none";
    const result = validateValue(v);
    isValid = result.valid;
    validationMessage = result.message;
    updateValidationUI(isValid);
  };

  const handleInput = (val, event) => {
    let filtered = filterValue(val);
    const accepted = applyInputFilter(filtered);
    if (accepted === null) {
      // The edit is rejected: put the field back to its previous value.
      setNativeValue(currentValue);
      return;
    }
    filtered = accepted;
    if (maxLength) filtered = filtered.slice(0, maxLength);

    currentValue = filtered;
    setNativeValue(filtered);
    if (clearButton) clearButton.style.display = filtered ? "flex" : "none";

    const result = validateValue(filtered);
    isValid = result.valid;
    validationMessage = result.message;

    updateValidationUI(isValid);

    if (onInput) onInput(filtered, event);
    if (onValidated) onValidated(isValid, validationMessage);
    if (onChange) onChange(filtered, event);
    if (onValueChange) onValueChange(filtered, event);
  };

  // ========== BUILD UI ==========

  // --- Main container — uses WidgetFactory so it inherits layout helpers ---
  container = WidgetFactory({
    tag: "div",
    widgetName: "Input",
    display: "inline-flex",
    flexDirection: "column",
    gap: 4,
    width: fullWidth ? "100%" : "auto",
    disableTransform: true,
    pointerEvents: "auto",
    touchAction: "manipulation",
    ...rest,
  });

  // --- Optional label rendered above the input ---
  let labelEl = null;
  const renderLabel = (text) => {
    if (labelEl) {
      labelEl.textContent = text;
      return;
    }
    if (!text) return;
    labelEl = WidgetFactory({
      tag: "label",
      for: fieldId,
      text,
      fontSize: 12,
      fontWeight: 500,
      color: error ? colors.dangerStrong : colors.textSecondary,
      marginBottom: 4,
      cursor: "text",
    });
    // Clicking the label focuses the native input — mirrors native <label for> behavior
    labelEl.addEventListener("click", () => {
      inputElement?.focus();
    });
    container.insertBefore(labelEl, container.firstChild);
  };

  if (label) renderLabel(label + (required ? " *" : ""));

  // `label` is registered as a REACTIVE_PROP that maps to `textContent`, so if the
  // factory ever sees it, `container.textContent = "…"` replaces this whole
  // composite widget (label + wrapper + native <input> + icons) with a bare text
  // node. Own the key and update the label element instead.
  composeUpdate(
    container,
    ["label", "value", "disabled", "readonly", "readOnly", "error", "placeholder", "type", "helper", "showCounter", "maxLength", "inputFilter", "prefix", "suffix", "onSelectionChange", "autocorrect", "enableSuggestions", "selectionColor", "selectionTextColor", "onTapOutside", "dense", "contentPadding", "autofocus", "selectable", "align"],
    (props) => {
      if (props.label !== undefined) {
        renderLabel(props.label ? String(props.label) + (required ? " *" : "") : "");
        // `makeReactive` writes the value back into `_originalProps` on every setter
        // call; leaving it there means the next factory update merges it, maps it to
        // `textContent` and wipes the widget anyway.
        delete container._originalProps.label;
      }
      if (props.value !== undefined) {
        syncExternalValue(props.value);
        delete container._originalProps.value;
      }
      // Native field state: before this, update({disabled:true}) put the
      // attribute on the container div while the field stayed editable.
      if (props.disabled !== undefined) {
        disabled = Boolean(props.disabled);
        for (const btn of trailingButtons) {
          btn.disabled = disabled;
          btn.style.cursor = disabled ? "not-allowed" : "pointer";
        }
        if (inputElement) {
          inputElement.disabled = disabled;
          inputElement.style.color = disabled ? colors.textDisabled : colors.text;
          inputElement.style.cursor = disabled ? "not-allowed" : "text";
        }
        delete container._originalProps.disabled;
      }
      if (props.readonly !== undefined || props.readOnly !== undefined) {
        readonly = Boolean(props.readonly ?? props.readOnly);
        if (inputElement) inputElement.readOnly = readonly;
        delete container._originalProps.readonly;
        delete container._originalProps.readOnly;
      }
      if (props.placeholder !== undefined) {
        placeholder = props.placeholder;
        if (inputElement) inputElement.placeholder = props.placeholder || "";
        delete container._originalProps.placeholder;
      }
      if (props.type !== undefined) {
        type = props.type;
        if (inputElement) inputElement.type = props.type;
        delete container._originalProps.type;
      }
      if (props.error !== undefined) {
        error = props.error;
        updateValidationUI(isValid);
        delete container._originalProps.error;
      }
      if (props.helper !== undefined) {
        helper = props.helper == null ? "" : String(props.helper);
        updateValidationUI(isValid);
        delete container._originalProps.helper;
      }
      if (props.showCounter !== undefined) {
        showCounter = Boolean(props.showCounter);
        updateValidationUI(isValid);
        delete container._originalProps.showCounter;
      }
      if (props.maxLength !== undefined) {
        maxLength = props.maxLength;
        updateValidationUI(isValid);
        delete container._originalProps.maxLength;
      }
      if (props.inputFilter !== undefined) {
        inputFilter = props.inputFilter;
        delete container._originalProps.inputFilter;
      }
      if (props.prefix !== undefined) {
        prefix = props.prefix;
        fillSlot(prefixSlot, prefix);
        delete container._originalProps.prefix;
      }
      if (props.suffix !== undefined) {
        suffix = props.suffix;
        fillSlot(suffixSlot, suffix);
        delete container._originalProps.suffix;
      }
      if (props.onSelectionChange !== undefined) {
        onSelectionChange = props.onSelectionChange;
        delete container._originalProps.onSelectionChange;
      }
      if (props.autocorrect !== undefined) {
        autocorrect = props.autocorrect;
        if (inputElement) {
          inputElement.setAttribute("autocorrect", autocorrect ? "on" : "off");
        }
        delete container._originalProps.autocorrect;
      }
      if (props.enableSuggestions !== undefined) {
        enableSuggestions = props.enableSuggestions;
        if (inputElement) inputElement.spellcheck = Boolean(enableSuggestions);
        delete container._originalProps.enableSuggestions;
      }
      if (props.onTapOutside !== undefined) {
        onTapOutside = props.onTapOutside;
        delete container._originalProps.onTapOutside;
      }
      if (props.dense !== undefined) {
        dense = Boolean(props.dense);
        paintFieldPadding();
        delete container._originalProps.dense;
      }
      if (props.contentPadding !== undefined) {
        contentPadding = props.contentPadding;
        paintFieldPadding();
        delete container._originalProps.contentPadding;
      }
      if (props.selectable !== undefined) {
        selectable = props.selectable !== false;
        if (inputElement) inputElement.style.userSelect = selectable ? "text" : "none";
        delete container._originalProps.selectable;
      }
      if (props.align !== undefined) {
        // The public `align` is the text alignment of the value inside the
        // native field, not a flex alignment of the wrapper. Before this,
        // declaring it in the types changed nothing on the page.
        if (inputElement) inputElement.style.textAlign = ALIGN_TO_TEXT_ALIGN(props.align);
        delete container._originalProps.align;
      }
      if (props.autofocus !== undefined) {
        autofocus = props.autofocus;
        if (autofocus && inputElement) inputElement.focus();
        delete container._originalProps.autofocus;
      }
      if (props.selectionColor !== undefined || props.selectionTextColor !== undefined) {
        if (props.selectionColor !== undefined) selectionColor = props.selectionColor;
        if (props.selectionTextColor !== undefined) selectionTextColor = props.selectionTextColor;
        applySelectionHighlight(inputElement, selectionColor, selectionTextColor);
        delete container._originalProps.selectionColor;
        delete container._originalProps.selectionTextColor;
      }
    },
  );

  // Bind after composing: registerWidget pushes the current store value through
  // the composed update, and releases the subscription on unmount by itself.
  if (valueKey) registerWidget(valueKey, container, "value");

  // Direct assignment (`input.value = "x"`) follows the same path:
  // `value` is a reactive prop, but it is never shadowed by makeReactive
  // (NEVER_SHADOW), so without this accessor the assignment would land
  // as a plain expando on the container and never reach the field.
  Object.defineProperty(container, "value", {
    get: () => (inputElement ? inputElement.value : currentValue),
    set: (newValue) => syncExternalValue(newValue),
    enumerable: true,
    configurable: true,
  });

  // --- Wrapper — contains icons + native input, owns the border/fill style ---
  let wrapperStyles = {
    display: "flex",
    alignItems: "center",
    width: "100%",
    transition: "all 0.2s ease",
    pointerEvents: "auto",
    touchAction: "manipulation",
  };

  if (variant === "filled") {
    wrapperStyles.backgroundColor = colors.gray100;
    wrapperStyles.borderRadius = toREM(borderRadius);
    wrapperStyles.border = "none";
  } else if (variant === "underlined") {
    wrapperStyles.backgroundColor = "transparent";
    wrapperStyles.borderBottom = `1px solid ${error ? colors.danger : colors.border}`;
    wrapperStyles.borderRadius = "0";
  } else {
    // Default: outlined
    wrapperStyles.backgroundColor = "transparent";
    wrapperStyles.borderRadius = toREM(borderRadius);
    wrapperStyles.border = `1px solid ${error ? colors.danger : colors.border}`;
  }
  // An explicit bgColor wins over the variant's own fill, and it paints inside
  // the radius instead of as a square behind it.
  if (bgColor !== undefined) wrapperStyles.backgroundColor = bgColor;

  inputWrapper = WidgetFactory({
    tag: "div",
    disableTransform: true,
    // Tells the engine's focus rule which box is the field: the ring belongs
    // around this element, not around the text box inside it.
    "data-fb-field": "true",
    ...wrapperStyles,
  });

  // Pressable side icons get a 40-unit box (padding paid to the thumb via
  // negative vertical margin, like Dropdown's clear icon) instead of a bare
  // 20-unit glyph that is easy to miss.
  const sideIconPad = Math.max(0, (TAP_MINIMUM - (iconSize || sz.iconSize)) / 2);

  // --- Optional left icon ---
  if (iconLeft) {
    // With `onIconPress` the icon is a control, so it is built as one: the click
    // goes in as a prop — which is what lets the engine give it a role, a Tab
    // stop and Enter — and it takes the glyph's own name, because an icon-only
    // control with no name reads as "button".
    const iconEl = Icon({
      name: iconLeft,
      size: iconSize || sz.iconSize,
      color: iconColor,
      marginLeft: onIconPress ? 12 - sideIconPad : 12,
      ...(onIconPress ? { paddingHorizontal: sideIconPad, paddingVertical: sideIconPad, marginVertical: - sideIconPad } : {}),
      flexShrink: 0,
      pointerEvents: "auto",
      "aria-label": onIconPress ? iconLeft : undefined,
      onclick: onIconPress,
    });
    inputWrapper.appendChild(iconEl);
  }

  // --- Widget slots around the native input ---
  prefixSlot = document.createElement("span");
  prefixSlot.setAttribute("data-fb-prefix", "");
  prefixSlot.style.display = "flex";
  prefixSlot.style.alignItems = "center";
  prefixSlot.style.flexShrink = "0";
  inputWrapper.appendChild(prefixSlot);
  fillSlot(prefixSlot, prefix);

  // --- Native <input> element ---
  // Using a real <input> (not a div) is critical for:
  //   - Mobile keyboard triggering
  //   - Accessibility (label association, screen readers)
  //   - Browser autofill support
  inputElement = document.createElement("input");
  inputElement.id = fieldId;
  inputElement.autocomplete = autocomplete;
  if (autocorrect !== undefined) {
    inputElement.setAttribute("autocorrect", autocorrect ? "on" : "off");
  }
  if (enableSuggestions !== undefined) {
    inputElement.spellcheck = Boolean(enableSuggestions);
  }
  // ::selection is a pseudo-element, not an inline declaration: one shared rule
  // reads the custom properties each field sets for itself. The default follows
  // the live theme tokens (primary / onPrimary); null opts out to the browser's.
  applySelectionHighlight(inputElement, selectionColor, selectionTextColor);
  inputElement.type = type;
  for (const [name, value] of Object.entries(fieldAttributes)) {
    if (value === null || value === false) continue;
    inputElement.setAttribute(name, value === true ? "" : String(value));
  }
  inputElement.placeholder = placeholder || "";
  inputElement.disabled = disabled || false;
  inputElement.readOnly = readonly || false;
  inputElement.value = currentValue;

  inputElement.style.flex = "1";
  // Padding is the field's density: the size's own, a denser one, or the
  // caller's explicit contentPadding.
  const paintFieldPadding = () => {
    const base =
      contentPadding !== undefined
        ? contentPadding
        : dense
          ? [Math.max(4, sz.padding[0] - 4), sz.padding[1]]
          : sz.padding;
    const parts = Array.isArray(base) ? base : [base];
    inputElement.style.padding = parts.map((part) => toREM(part)).join(" ");
  };
  paintFieldPadding();
  // The length is published for the engine's iOS floor: below 16px WebKit zooms
  // the whole page on focus, and `fieldFont.js` needs this exact rem value to
  // raise only what is under the threshold, not every field.
  inputElement.style.setProperty("--fb-field-font", toREM(sz.fontSize));
  inputElement.style.fontSize = toREM(sz.fontSize);
  inputElement.style.minHeight = toREM(sz.minHeight);
  inputElement.style.border = "none";
  // Deliberately no `outline` here. An inline declaration outranks every
  // stylesheet rule, so the `outline: none` this widget used to write is what
  // left a focused field with no ring — and the `filled` variant, which has no
  // border to highlight, no focus signal at all. `src/utils/focusRing.js` paints
  // the ring around the wrapper, where the whole control is.
  inputElement.style.backgroundColor = "transparent";
  inputElement.style.fontFamily = "inherit";
  inputElement.style.width = "100%";
  inputElement.style.boxSizing = "border-box";
  inputElement.style.touchAction = "manipulation";
  inputElement.style.userSelect = selectable ? "text" : "none";
  inputElement.style.color = disabled ? colors.textDisabled : colors.text;
  inputElement.style.cursor = disabled ? "not-allowed" : "text";

  // tabIndex ensures the element participates in keyboard navigation
  inputElement.tabIndex = 0;

  // Focus is a native-field fact, not a container attribute: the prop used to
  // land on the outer div and the field never got it. Mount, because the
  // element has to be in the document for focus to stick.
  if (autofocus) container.onMount(() => inputElement.focus());

  // --- Input events ---
  inputElement.addEventListener("input", (e) => {
    handleInput(e.target.value, e);
  });

  inputElement.addEventListener("focus", (e) => {
    // No paint here. The engine's `:focus-visible` rule draws the ring, and it
    // reaches this field only because nothing hides it with an inline `outline`.
    if (onFocus) onFocus(e);
  });

  inputElement.addEventListener("blur", (e) => {
    // Restore normal border and run final validation when the user leaves the field
    if (variant === "outlined") {
      inputWrapper.style.borderColor = error ? colors.danger : colors.border;
    } else if (variant === "underlined") {
      inputWrapper.style.borderBottomColor = error ? colors.danger : colors.border;
    }
    const result = validateValue(currentValue);
    isValid = result.valid;
    validationMessage = result.message;
    updateValidationUI(isValid);
    if (onBlur) onBlur(e);
  });

  inputWrapper.appendChild(inputElement);

  suffixSlot = document.createElement("span");
  suffixSlot.setAttribute("data-fb-suffix", "");
  suffixSlot.style.display = "flex";
  suffixSlot.style.alignItems = "center";
  suffixSlot.style.flexShrink = "0";
  inputWrapper.appendChild(suffixSlot);
  fillSlot(suffixSlot, suffix);

  // The selection is data an app can react to (a token field, a markdown
  // toolbar). Every event that can move it reports the current range.
  const emitSelection = () => {
    if (typeof onSelectionChange !== "function" || !inputElement) return;
    const start = inputElement.selectionStart ?? 0;
    const end = inputElement.selectionEnd ?? start;
    onSelectionChange({ start, end, value: inputElement.value.slice(start, end) });
  };
  for (const eventName of ["select", "keyup", "mouseup", "touchend", "input"]) {
    inputElement.addEventListener(eventName, emitSelection);
  }

  inputElement.addEventListener("keydown", (e) => {
    // Enter is not a DOM event of its own: the callback receives the value the
    // user just confirmed, after the same filtering `onChange` applies.
    if (e.key === "Enter" && onEnter) onEnter(currentValue, e);
  });

  // --- Trailing controls (clear / reveal) ---
  // Real `<button type="button">` elements: they are keyboard-reachable, and the
  // `type` keeps them from submitting a form the input happens to live in.
  //
  // The glyph is a Material icon name, drawn by the same `.material-icons` face
  // every other icon in the framework uses. An emoji is not a substitute: it is a
  // colour bitmap the field's own `color` cannot reach, it is painted by the
  // operating system's emoji font, and it is wider than the 16px slot it is given
  // — measured 20×17px for `👁` against 12.2px for the `✕` beside it, so one row
  // of trailing controls carried three different optical sizes and a glyph that
  // could not follow the theme.
  // Every trailing <button> created below, so a later `update({disabled})`
  // can take them off the Tab path too — guarding the click alone left a
  // disabled field's clear/reveal buttons focusable and announced as live.
  const trailingButtons = [];

  const makeTrailingButton = (iconName, label, onPress) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.disabled = Boolean(disabled);
    trailingButtons.push(btn);
    btn.setAttribute("aria-label", label);
    btn.appendChild(Icon({ name: iconName, size: 16, color: colors.textSecondary }));
    btn.style.width = toREM(TAP_MINIMUM);
    btn.style.height = toREM(TAP_MINIMUM);
    btn.style.flexShrink = "0";
    btn.style.marginRight = toREM(4);
    btn.style.padding = "0";
    btn.style.border = "none";
    btn.style.background = "transparent";
    btn.style.color = colors.textSecondary;
    btn.style.fontSize = toREM(16);
    btn.style.lineHeight = "1";
    btn.style.cursor = disabled ? "not-allowed" : "pointer";
    btn.style.display = "flex";
    btn.style.alignItems = "center";
    btn.style.justifyContent = "center";
    btn.addEventListener("click", (e) => {
      // The wrapper focuses the input on any click; a trailing control must not
      // steal that, and it must stay out of the form's submit path.
      e.preventDefault();
      e.stopPropagation();
      if (disabled || readonly) return;
      onPress(e);
    });
    inputWrapper.appendChild(btn);
    return btn;
  };

  if (clearable) {
    clearButton = makeTrailingButton("close", "Clear", () => {
      handleInput("", null);
      inputElement.focus();
    });
    clearButton.style.display = currentValue ? "flex" : "none";
  }

  if (passwordToggle) {
    let revealed = type !== "password";
    const paint = (btn) => {
      // The ligature is the text of the icon span, so changing the name is
      // changing the picture — and the button keeps its one accessible name.
      btn.firstElementChild.textContent = revealed ? "visibility_off" : "visibility";
      btn.setAttribute("aria-label", revealed ? "Hide value" : "Show value");
    };
    const btn = makeTrailingButton("visibility", "Show value", () => {
      revealed = !revealed;
      inputElement.type = revealed ? "text" : "password";
      paint(btn);
      // Keep the caret where the user left it: swapping the type recreates the
      // native field's rendering, so refocusing without restoring the selection
      // would jump the cursor to the end.
      const end = inputElement.value.length;
      inputElement.setSelectionRange?. (end, end);
      inputElement.focus();
    });
    paint(btn);
    // `inputElement.type` was already set from `type`; the button only mirrors it.
  }

  // --- Inline validation icon (✓ / ✗) shown inside the input on the right ---
  if (showValidationIcon && validation !== "none") {
    validationIcon = document.createElement("span");
    validationIcon.textContent = "";
    validationIcon.style.width = toREM(24);
    validationIcon.style.fontSize = toREM(16);
    validationIcon.style.display = "none";
    validationIcon.style.alignItems = "center";
    validationIcon.style.justifyContent = "center";
    validationIcon.style.marginRight = toREM(8);
    validationIcon.style.flexShrink = "0";
    inputWrapper.appendChild(validationIcon);
  }

  // --- Optional right icon ---
  if (iconRight) {
    const iconEl = Icon({
      name: iconRight,
      size: iconSize || sz.iconSize,
      color: iconColor,
      marginRight: onIconPress ? 12 - sideIconPad : 12,
      ...(onIconPress ? { paddingHorizontal: sideIconPad, paddingVertical: sideIconPad, marginVertical: - sideIconPad } : {}),
      flexShrink: 0,
      pointerEvents: "auto",
      "aria-label": onIconPress ? iconRight : undefined,
      onclick: onIconPress,
    });
    inputWrapper.appendChild(iconEl);
  }

  container.appendChild(inputWrapper);

  // --- Error message element rendered below the input ---
  errorMessageElement = document.createElement("span");
  errorMessageElement.id = errorId;
  // `polite`, not `assertive`: the message is the field's answer when the reader
  // leaves it, not an interruption. An assertive one would talk over whatever the
  // person was in the middle of hearing.
  errorMessageElement.setAttribute("aria-live", "polite");
  errorMessageElement.textContent = "";
  errorMessageElement.style.fontSize = toREM(12);
  errorMessageElement.style.color = colors.danger;
  errorMessageElement.style.marginTop = toREM(4);
  errorMessageElement.style.display = "none";
  container.appendChild(errorMessageElement);

  // --- Helper text and character counter, below the field ---
  helperRow = document.createElement("div");
  helperRow.style.display = "none";
  helperRow.style.alignItems = "baseline";
  helperRow.style.gap = toREM(8);
  helperRow.style.marginTop = toREM(4);
  helperRow.style.fontSize = toREM(12);
  helperRow.style.color = colors.textSecondary;

  helperElement = document.createElement("span");
  helperElement.id = helperId;
  helperElement.setAttribute("data-fb-helper", "");
  helperElement.textContent = helper || "";
  helperRow.appendChild(helperElement);

  counterElement = document.createElement("span");
  counterElement.setAttribute("data-fb-counter", "");
  counterElement.style.marginLeft = "auto";
  helperRow.appendChild(counterElement);

  container.appendChild(helperRow);
  // Paint the initial hint and `0/max`; from here every value path already
  // runs updateValidationUI.
  updateValidationUI(isValid);

  // ========== FORCE FOCUS (mobile and desktop) ==========
  // Clicking anywhere in the wrapper (not just on the <input>) should focus it.
  // This matters most on mobile where touch targets need to be larger.
  inputWrapper.addEventListener("click", (e) => {
    if (e.target !== inputElement) {
      inputElement.focus();
    }
  });

  inputWrapper.addEventListener(
    "touchstart",
    (e) => {
      if (e.target !== inputElement) {
        inputElement.focus();
      }
    },
    { passive: true },
  );

  container.addEventListener("click", (e) => {
    if (e.target === container || e.target === label) {
      inputElement.focus();
    }
  });

  // ========== PUBLIC API ==========
  // These methods are attached directly to the container DOM node so callers
  // can interact with the input without holding a separate reference.

  /** @returns {string} The current value of the input. */
  container.getValue = () => inputElement?.value || "";

  /**
   * Programmatically sets the input value and reruns validation.
   * @param {string} newValue - The value to set.
   */
  container.setValue = (newValue) => {
    // Same path as `update({value})`: it coerces null, drops the clear
    // button when the field empties, and repaints validation. The bespoke
    // body here left `reset()` showing a clear button over an empty field.
    syncExternalValue(newValue);
  };

  /** @returns {boolean} Whether the current value passes all validation rules. */
  container.isValid = () => validateValue(currentValue).valid;

  /**
   * Runs validation against the current value and updates the UI.
   * Useful for triggering validation on form submit without waiting for blur.
   * @returns {{ valid: boolean, message: string }}
   */
  container.validate = () => {
    const result = validateValue(currentValue);
    // `updateValidationUI` paints the icon/message from `isValid`, not from
    // its argument — storing the verdict first is what makes `validate()`
    // repaint the field it just judged instead of the previous one.
    isValid = result.valid;
    validationMessage = result.message;
    updateValidationUI(result.valid);
    return result;
  };

  /** Clears the input value (equivalent to `setValue("")`). */
  container.reset = () => container.setValue("");

  /** Focuses the native input element. */
  container.focus = () => inputElement?.focus();

  /** Removes focus from the native input element. */
  container.blur = () => inputElement?.blur();

  // Direct reference to the native <input> for advanced use cases
  container._input = inputElement;

  // `composeUpdate` reacts to updates, but the factory does not replay every
  // prop through it on first render. Apply `align` here so the initial value
  // is aligned too, not just the ones that arrive via `update()`.
  if (props.align !== undefined) {
    inputElement.style.textAlign = ALIGN_TO_TEXT_ALIGN(props.align);
  }

  // A tap outside is a document-level fact: listen only while mounted, and
  // read the handler live so an update can replace or remove it.
  const handleOutsideTap = (event) => {
    if (typeof onTapOutside !== "function") return;
    if (container.contains(event.target)) return;
    onTapOutside(event);
  };
  document.addEventListener("pointerdown", handleOutsideTap, true);
  container.onUnmount(() => {
    document.removeEventListener("pointerdown", handleOutsideTap, true);
  });

  return container;
};

export default Input;
