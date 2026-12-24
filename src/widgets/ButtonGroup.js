/**
 * @file ButtonGroup.js
 * @description A row of buttons that act as one control: the M3E segmented
 * shape where the two outer ends are generously round (32) and the seams
 * between neighbours stay tight (16), because joined buttons sit flush.
 *
 * With `joined: true` (the default) the radii are computed from each
 * button's position — first `32px 16px 16px 32px`, middles `16px`, last
 * `16px 32px 32px 16px` — flush with no gap and their own borders, so the seam
 * reads as a single hairline. With `joined: false` every button is a
 * standalone pill of radius 32 with a gap between them. The group stretches
 * to its parent's width and shares it equally, so wrap it in a sized
 * container when it should hug its content (the projects header trio).
 *
 * Selection is controlled: pass `value`, hear about changes in `onChange`,
 * and the group repaints itself on every theme change because its buttons
 * are rebuilt from the live `colors` whenever `update()` is called.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Button } from "./Button.js";
import { Container } from "./Container.js";
import { colors } from "../utils/themes.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { toREM } from "../utils/units.js";
import { TAP_MINIMUM } from "../tools/scale.js";
import { OUTER_RADIUS, SEAM_RADIUS } from "../utils/radii.js";



/**
 * A joined row of toggle buttons with automatic corner radii.
 *
 * @param {Object} [props]
 * @param {Array<{value: string, label?: string, icon?: string, ariaLabel?: string, disabled?: boolean}>} [props.items=[]] - The buttons, in order.
 * @param {string} [props.value] - Currently selected item value. Defaults to the first item.
 * @param {Function} [props.onChange] - Called with `(value, item)` after the selection changes.
 * @param {boolean} [props.joined=true] - Flush neighbours with position-based radii; false renders standalone pills with a gap.
 * @param {number} [props.size=40] - Button height in framework units.
 * @param {number} [props.textSize] - Font size (framework units) of the segment labels. When set, segment padding tightens to 4 so long labels fit narrow groups instead of truncating to an ellipsis. Defaults to the Button preset size.
 * @param {string} [props.label="Button group"] - Accessible name of the group.
 * @param {boolean} [props.disabled=false] - Disables every item.
 * @returns {HTMLElement} The group root.
 */
export const ButtonGroup = (props = {}) => {
  const {
    items = [],
    value,
    onChange,
    joined = true,
    size = TAP_MINIMUM,
    textSize,
    label = "Button group",
    disabled = false,
    // ToggleGroup's multi-select mode: value becomes string[] and aria-pressed
    // replaces the single-select radio semantics.
    multiple = false,
    ...rest
  } = props;

  let choices = items;
  let changeHandler = onChange;
  let isMultiple = Boolean(multiple);
  let current = isMultiple
    ? Array.isArray(value)
      ? [...value]
      : value !== undefined && value !== null && value !== ""
        ? [value]
        : []
    : value ?? items[0]?.value ?? null;
  const selectedOf = (itemValue) =>
    isMultiple ? current.includes(itemValue) : itemValue === current;
  let isJoined = joined;
  let btnSize = size;
  let labelSize = textSize;
  let off = disabled;
  let showSelectedIcon = props.showSelectedIcon === true;

  const radiusFor = (index) => {
    if (!isJoined || choices.length === 1) return OUTER_RADIUS;
    if (index === 0) return `${OUTER_RADIUS}px ${SEAM_RADIUS}px ${SEAM_RADIUS}px ${OUTER_RADIUS}px`;
    if (index === choices.length - 1) {
      return `${SEAM_RADIUS}px ${OUTER_RADIUS}px ${OUTER_RADIUS}px ${SEAM_RADIUS}px`;
    }
    return SEAM_RADIUS;
  };

  let btnRefs = [];

  const rebuild = () => {
    group.replaceChildren();
    group.style.gap = toREM(isJoined ? 0 : 8);
    // Roving tabindex: a radiogroup is one Tab stop, and the arrows move
    // inside it (see the key handler below). The stop sits on the selected
    // segment, or the first enabled one when nothing is selected.
    const tabbableIndex = (() => {
      const selectedIdx = choices.findIndex((it) => selectedOf(it.value) && !off && it.disabled !== true);
      if (selectedIdx >= 0) return selectedIdx;
      return choices.findIndex((it) => !off && it.disabled !== true);
    })();
    btnRefs = [];
    group.setAttribute("role", isMultiple ? "group" : "radiogroup");
    choices.forEach((item, index) => {
      const selected = selectedOf(item.value);
      const button = Button({
        text: item.label || "",
        icon: selected && showSelectedIcon && item.selectedIcon ? item.selectedIcon : item.icon,
        variant: selected ? "filled" : "outlined",
        width: "100%",
        height: btnSize,
        ...(item.label ? {} : { padding: 0 }),
        ...(labelSize !== undefined && item.label ? { fontSize: labelSize, padding: [4, 4] } : {}),
        borderRadius: radiusFor(index),
        ...(selected ? { bgColor: colors.primary, color: colors.onPrimary } : { color: colors.textSecondary }),
        ...(isMultiple
          ? { "aria-pressed": String(selected) }
          : { role: "radio", "aria-checked": String(selected) }),
        "aria-label": item.ariaLabel || item.label || item.value,
        disabled: off || item.disabled === true,
        tabIndex: index === tabbableIndex ? 0 : -1,
        onPress: () => {
          if (off || item.disabled === true) return;
          if (isMultiple) {
            current = current.includes(item.value)
              ? current.filter((entry) => entry !== item.value)
              : [...current, item.value];
            rebuild();
            btnRefs[index]?.focus?. ();
            if (typeof changeHandler === "function") changeHandler([...current], item);
            return;
          }
          const changed = current !== item.value;
          current = item.value;
          rebuild();
          // Rebuild replaced every button, the pressed one included: put
          // focus back on its replacement instead of dropping it on <body>.
          btnRefs[index]?.focus?. ();
          if (changed && typeof changeHandler === "function") changeHandler(item.value, item);
        },
      });
      btnRefs.push(button);
      group.appendChild(
        Container({
          flex: 1,
          child: button,
        }),
      );
    });
  };

  const group = WidgetFactory({
    widgetName: "ButtonGroup",
    role: "radiogroup",
    "aria-label": label,
    display: "flex",
    flexDirection: "row",
    width: "100%",
    ...rest,
  });

  rebuild();

  // Arrow keys move the selection (and focus) segment to segment, skipping
  // disabled ones and wrapping at the ends — the radiogroup contract the
  // role promises. Home/End jump to the first/last enabled segment.
  const onGroupKeyDown = (event) => {
    const keys = ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"];
    if (!keys.includes(event.key) || off) return;
    const enabled = choices.map((it, i) => (it.disabled === true ? -1 : i)).filter((i) => i >= 0);
    if (!enabled.length) return;
    const focusedIdx = btnRefs.indexOf(document.activeElement);
    const selectedIdx = choices.findIndex((it) => selectedOf(it.value));
    const from = focusedIdx >= 0 ? focusedIdx : selectedIdx >= 0 ? selectedIdx : enabled[0];
    let targetPos;
    if (event.key === "Home") targetPos = 0;
    else if (event.key === "End") targetPos = enabled.length - 1;
    else {
      const dir = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
      const curPos = enabled.indexOf(from);
      targetPos = (curPos + dir + enabled.length) % enabled.length;
    }
    const target = enabled[targetPos];
    event.preventDefault();
    if (isMultiple) {
      // Multi-select: arrows move focus only; the press toggles the value.
      btnRefs[target]?.focus?. ();
      return;
    }
    const changed = current !== choices[target].value;
    current = choices[target].value;
    rebuild();
    btnRefs[target]?.focus?. ();
    if (changed && typeof changeHandler === "function") changeHandler(current, choices[target]);
  };
  group.addEventListener("keydown", onGroupKeyDown);
  group.onUnmount(() => group.removeEventListener("keydown", onGroupKeyDown));

  // The selection can be read and moved from outside without pretending a
  // press happened: setValue never calls onChange.
  group.getValue = () => (isMultiple ? [...current] : current);
  group.setValue = (next) => {
    if (isMultiple) {
      const normalized = Array.isArray(next)
        ? [...next]
        : next !== undefined && next !== null && next !== ""
          ? [next]
          : [];
      if (
        normalized.length === current.length &&
        normalized.every((entry, index) => entry === current[index])
      ) {
        return;
      }
      current = normalized;
    } else {
      if (next === current) return;
      current = next;
    }
    rebuild();
  };

  composeUpdate(group, ["items", "value", "multiple", "joined", "size", "textSize", "disabled", "label", "onChange", "showSelectedIcon"], (next) => {
    if (next.onChange !== undefined) changeHandler = next.onChange;
    if (next.showSelectedIcon !== undefined) showSelectedIcon = Boolean(next.showSelectedIcon);
    if (next.label !== undefined) group.setAttribute("aria-label", next.label);
    if (next.multiple !== undefined) {
      isMultiple = Boolean(next.multiple);
      if (isMultiple) {
        current = Array.isArray(current)
          ? [...current]
          : current !== undefined && current !== null && current !== ""
            ? [current]
            : [];
      } else {
        current = Array.isArray(current) ? current[0] ?? null : current;
      }
    }
    if (next.value !== undefined) {
      current = isMultiple
        ? Array.isArray(next.value)
          ? [...next.value]
          : next.value !== undefined && next.value !== null && next.value !== ""
            ? [next.value]
            : []
        : next.value;
    }
    if (next.items !== undefined) choices = next.items;
    if (next.joined !== undefined) isJoined = next.joined;
    if (next.size !== undefined) btnSize = next.size;
    if (next.textSize !== undefined) labelSize = next.textSize;
    if (next.disabled !== undefined) off = next.disabled;
    if (
      next.items !== undefined ||
      next.value !== undefined ||
      next.multiple !== undefined ||
      next.joined !== undefined ||
      next.size !== undefined ||
      next.textSize !== undefined ||
      next.disabled !== undefined ||
      next.showSelectedIcon !== undefined
    ) {
      rebuild();
    }
  });

  return group;
};

export default ButtonGroup;
