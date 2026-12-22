/**
 * @file AccordionGroup.js
 * @description A list of Accordions with one shared open state: one panel at
 * a time by default, several when allowed. Each panel is a real Accordion, so
 * the animation, the header semantics and the collapsed palette come with it.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { Accordion } from "./Accordion.js";

const GROUP_KEYS = ["panels", "allowMultiple", "onChange"];

/**
 * A group of collapsible panels.
 *
 * @param {Object} [props]
 * @param {Array<{title: string|HTMLElement, children: *, expanded?: boolean, disabled?: boolean}>} [props.panels=[]]
 * @param {boolean} [props.allowMultiple=false] - Keep several panels open.
 * @param {Function} [props.onChange] - Called with the open indices after every change.
 * @param {number} [props.gap=8] - Space between panels.
 * @returns {HTMLElement} The group, with getExpanded/setExpanded attached.
 */
export const AccordionGroup = (props = {}) => {
  let {
    panels = [],
    allowMultiple = false,
    onChange,
    gap = 8,
    ...shared
  } = props;

  let currentPanels = Array.isArray(panels) ? [...panels] : [];
  let multiple = Boolean(allowMultiple);
  const openSet = new Set();
  currentPanels.forEach((entry, index) => {
    if (entry && entry.expanded && (multiple || openSet.size === 0)) openSet.add(index);
  });

  const container = WidgetFactory({
    tag: "div",
    widgetName: "AccordionGroup",
    display: "flex",
    flexDirection: "column",
    gap,
    width: "100%",
    ...shared,
  });

  let accordions = [];

  const report = () => {
    if (typeof onChange === "function") onChange([...openSet].sort((a, b) => a - b));
  };

  const sync = () => {
    accordions.forEach((accordion, index) => {
      accordion.setExpanded(openSet.has(index), false);
    });
  };

  const toggle = (index, isOpen) => {
    if (isOpen) {
      if (!multiple) openSet.clear();
      openSet.add(index);
    } else {
      openSet.delete(index);
    }
    sync();
    report();
  };

  const paint = () => {
    container.replaceChildren();
    accordions = currentPanels.map((entry, index) =>
      Accordion({
        title: entry?.title ?? "",
        children: entry?.children,
        expanded: openSet.has(index),
        disabled: Boolean(entry?.disabled),
        onPress: (isOpen) => toggle(index, isOpen),
      }),
    );
    accordions.forEach((accordion) => container.appendChild(accordion));
  };
  paint();

  container.getExpanded = () => [...openSet].sort((a, b) => a - b);
  container.setExpanded = (index, open = true) => {
    toggle(index, Boolean(open));
  };

  composeUpdate(container, GROUP_KEYS, (next) => {
    if (next.panels !== undefined) {
      currentPanels = Array.isArray(next.panels) ? [...next.panels] : [];
      paint();
    }
    if (next.allowMultiple !== undefined) {
      multiple = Boolean(next.allowMultiple);
      if (!multiple && openSet.size > 1) {
        const first = [...openSet].sort((a, b) => a - b)[0];
        openSet.clear();
        openSet.add(first);
        sync();
      }
    }
    if (next.onChange !== undefined) onChange = next.onChange;
  });

  return container;
};

export default AccordionGroup;
