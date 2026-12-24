/**
 * @file Menu.js
 * @description A trigger that opens an anchored menu of actions (kebab menu).
 */
import { colors } from "../utils/themes.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { Container } from "./Container.js";
import { Row } from "./Row.js";
import { Column } from "./Column.js";
import { Text } from "./Text.js";
import { Icon } from "./Icon.js";
import { Button } from "./Button.js";
import { TAP_MINIMUM } from "../tools/index.js";
import { toREM } from "../utils/units.js";
import { trapFocus } from "../utils/focusScope.js";
import { slideIn } from "../animations/transitions.js";

/**
 * Props owned by the closure. They are routed to `update()` and never to the
 * factory: `items` is an array of records, not something the DOM can receive.
 */
const MENU_PROP_KEYS = [
  "items",
  "disabled",
  "label",
  "width",
  "align",
  "icon",
  "triggerText",
  "trigger",
  "openSubmenusOnHover",
  "submenuMode",
  "portal",
  "bgColor",
  "borderRadius",
  "size",
];

/** The panel is a portal on `document.body`, so the trigger points at it by id. */
let menuIdSeed = 0;

/**
 * A kebab (or any icon) trigger with a menu of actions. It is the widget a row
 * uses for "rename / delete" without spending two permanent buttons on it.
 *
 * The panel is a real menu, not a list of links: the trigger keeps the Tab stop
 * and the arrow keys move focus through `role="menuitem"` rows. `Escape` closes
 * and returns focus; `Tab` closes and lets the page continue. Every listener it
 * adds is released when the widget unmounts.
 */
export const Menu = (inputProps = {}) => {
  let {
    items = [],
    label = "Open menu",
    icon = "more_vert",
    // Words instead of the icon: what a menubar trigger needs.
    triggerText,
    // A widget (or factory) to use as the trigger instead of the kebab button.
    trigger: customTrigger = null,
    // A group opens on hover for a mouse; a touch surface should say no.
    openSubmenusOnHover = true,
    // inline (the panel grows) or floating (a panel beside the row).
    submenuMode = "inline",
    width = 200,
    align = "end",
    disabled = false,
    portal = true,
    bgColor = colors.surface,
    borderRadius = 8,
    size = TAP_MINIMUM,
    ...rest
  } = inputProps;

  let currentItems = Array.isArray(items) ? [...items] : [];
  let currentLabel = String(label);
  let currentDisabled = Boolean(disabled);
  let isOpen = false;
  let floatingOpen = [];
  let currentSubmenuMode = submenuMode === "floating" ? "floating" : "inline";
  let panel = null;
  let itemNodes = [];
  let outsideClickListener = null;
  let positionListener = null;
  let releaseFocus = null;

  const baseId =
    typeof rest.id === "string" && rest.id ? rest.id : `fletbox-menu-${++menuIdSeed}`;
  const panelId = `${baseId}-panel`;

  const hasTriggerText = triggerText !== undefined && triggerText !== null && triggerText !== "";
  const makeDefaultTrigger = () =>
    Button({
      ...(hasTriggerText
        ? { text: String(triggerText), width: "auto", paddingHorizontal: 12, role: "menuitem" }
        : { icon, width: size }),
      variant: "text",
      height: size,
      padding: 8,
      borderRadius,
      color: colors.textSecondary,
      bgColor: "transparent",
      "aria-label": currentLabel,
      "aria-haspopup": "menu",
      "aria-expanded": "false",
      onPress: () => {
        if (isOpen) closeMenu(true);
        else openMenu();
      },
    });
  const resolveTrigger = (value) => (typeof value === "function" ? value() : value);
  const initialTrigger = resolveTrigger(customTrigger);
  let isCustomTrigger = Boolean(initialTrigger && initialTrigger.nodeType);
  let trigger = isCustomTrigger ? initialTrigger : makeDefaultTrigger();

  const root = Container({
    widgetName: "Menu",
    position: "relative",
    width: "auto",
    display: "inline-flex",
    bgColor: "transparent",
    ...rest,
    children: [trigger],
  });

  // A row inside a shut submenu is not reachable by the arrows.
  const isVisible = (node) => {
    let el = node;
    while (el && el.getAttribute) {
      if (el.hasAttribute("data-fb-menu-group") && el.style.display === "none") return false;
      el = el.parentElement;
    }
    return true;
  };
  const enabledNodes = () =>
    itemNodes.filter(
      (node) => node.getAttribute("aria-disabled") !== "true" && isVisible(node),
    );

  const focusNode = (node) => {
    if (node) node.focus();
  };

  /** A floating submenu is its own panel; inline ones are groups in this one. */
  const floatingMode = () => currentSubmenuMode === "floating";

  /** Shuts every floating submenu at or below one level, newest first. */
  const closeFloatingFrom = (level) => {
    while (floatingOpen.length && floatingOpen[floatingOpen.length - 1].depth >= level) {
      const entry = floatingOpen.pop();
      entry.release?.();
      entry.panel.remove();
      entry.owner?.setAttribute("aria-expanded", "false");
      entry.owner?.removeAttribute("aria-controls");
      const glyph = entry.owner?.querySelector("[data-fb-submenu-icon]");
      if (glyph) glyph.textContent = "chevron_right";
    }
  };

  /** Places a floating panel beside its row, flipping left when there is no room. */
  const positionFloating = (entry) => {
    const rect = entry.owner.getBoundingClientRect();
    const panelRect = entry.panel.getBoundingClientRect();
    let left = rect.right + 4;
    if (left + panelRect.width > window.innerWidth - 8) {
      left = rect.left - panelRect.width - 4;
    }
    left = Math.max(8, Math.min(left, window.innerWidth - panelRect.width - 8));
    const top = Math.max(8, Math.min(rect.top, window.innerHeight - panelRect.height - 8));
    entry.panel.style.position = "fixed";
    entry.panel.style.left = toREM(left + "px");
    entry.panel.style.top = toREM(top + "px");
  };

  /**
   * Opens or shuts a submenu group. `focusFirst` moves the focus into it,
   * which is what ArrowRight promises.
   */
  const setGroupOpen = (owner, open, focusFirst = false) => {
    const group = owner._submenu;
    if (!group) return;
    if (group.floating) {
      if (open && typeof owner._openSubmenu === "function") owner._openSubmenu(focusFirst);
      else if (!open) closeFloatingFrom(group.depth);
      return;
    }
    group.style.display = open ? "flex" : "none";
    owner.setAttribute("aria-expanded", String(open));
    const glyph = owner.querySelector("[data-fb-submenu-icon]");
    if (glyph) glyph.textContent = open ? "expand_more" : "chevron_right";
    if (open && focusFirst) {
      const first = [...group.querySelectorAll('[role="menuitem"]')].find((candidate) =>
        enabledNodes().includes(candidate),
      );
      focusNode(first);
    }
  };

  /** Close first, then run the action: a modal opened by the action takes the
   *  focus after the trigger has already got it back. */
  const activate = (item) => {
    if (!item || item.disabled || currentDisabled) return;
    // An item that acts without leaving the menu (a pin, a toggle) keeps it
    // open.
    if (item.closeOnClick !== false) closeMenu(true);
    item.onPress?. ();
  };

  const buildPanel = () => {
    const node = Column({
      id: panelId,
      role: "menu",
      "aria-label": currentLabel,
      zIndex: 10000,
      width,
      maxHeight: 320,
      padding: 4,
      gap: 4,
      overflow: "auto",
      bgColor,
      border: `1px solid ${colors.border}`,
      borderRadius,
      boxShadow: "0 12px 32px rgba(15,23,42,0.16)",
      boxSizing: "border-box",
    });

    const buildItems = (parentNode, entries, depth, owner = null, nodes = itemNodes) => {
      entries.forEach((item) => {
      const danger = Boolean(item.danger);
      const itemDisabled = Boolean(item.disabled) || currentDisabled;
      const ink = danger ? colors.dangerStrong : colors.text;
      const row = Row({
        role: "menuitem",
        tabIndex: -1,
        // A menu item is reached with the arrows, never with Tab: the trigger is
        // the control, and the panel is a list of actions it owns.
        "aria-disabled": itemDisabled ? "true" : undefined,
        "aria-label": item.semanticLabel,
        minHeight: TAP_MINIMUM,
        paddingVertical: 8,
        paddingHorizontal: 12,
        gap: 8,
        borderRadius: 4,
        alignItems: "center",
        cursor: itemDisabled ? "not-allowed" : "pointer",
        opacity: itemDisabled ? 0.5 : 1,
        disableTransform: true,
        bgColor: "transparent",
        onclick: itemDisabled
          ? undefined
          : item.items && item.items.length
            ? () =>
                setGroupOpen(
                  row,
                  row._submenu?.floating
                    ? !floatingOpen.some((entry) => entry.owner === row)
                    : row._submenu?.style.display === "none",
                )
            : () => activate(item),
        children: [
          item.icon
            ? Icon({
                name: item.icon,
                size: 18,
                color: danger ? colors.dangerStrong : colors.textSecondary,
              })
            : null,
          Text({
            text: item.text || "",
            size: 14,
            color: ink,
            flex: 1,
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }),
          item.trailingIcon
            ? Icon({
                name: item.trailingIcon,
                size: 18,
                color: danger ? colors.dangerStrong : colors.textSecondary,
              })
            : null,
          item.items && item.items.length
            ? Icon({
                name: "chevron_right",
                size: 18,
                color: colors.textSecondary,
                "data-fb-submenu-icon": "",
              })
            : null,
        ].filter(Boolean),
      });
      row.onmouseenter = () => {
        if (!itemDisabled && item.focusOnHover) row.focus();
        if (!itemDisabled) row.style.backgroundColor = colors.border;
        // Hover opens a submenu, like a desktop menubar.
        if (!itemDisabled && openSubmenusOnHover && item.items && item.items.length) {
          setGroupOpen(row, true);
        }
      };
      row.onmouseleave = () => {
        row.style.backgroundColor = "transparent";
      };
      parentNode.appendChild(row);
      nodes.push(row);
      row._submenuOwner = owner;
      if (Array.isArray(item.items) && item.items.length) {
        row.setAttribute("aria-haspopup", "menu");
        row.setAttribute("aria-expanded", "false");
        if (floatingMode()) {
          // A floating submenu is a separate panel beside the row; it is only
          // built when it opens, so a deep tree costs nothing until visited.
          row._submenu = { floating: true, depth };
          row._openSubmenu = (focusFirst = false) => {
            closeFloatingFrom(depth);
            if (floatingOpen.some((entry) => entry.owner === row)) return;
            const node = Column({
              role: "menu",
              "aria-label": item.text || currentLabel,
              zIndex: 10001,
              width,
              maxHeight: 320,
              padding: 4,
              gap: 4,
              overflow: "auto",
              bgColor,
              border: "1px solid " + colors.border,
              borderRadius,
              boxShadow: "0 12px 32px rgba(15,23,42,0.16)",
              boxSizing: "border-box",
            });
            node.id = baseId + "-submenu-" + depth;
            node.setAttribute("data-fb-submenu-panel", "");
            row.setAttribute("aria-controls", node.id);
            const rows = [];
            buildItems(node, item.items, depth + 1, row, rows);
            document.body.appendChild(node);
            const entry = { owner: row, panel: node, depth, rows };
            const releaseSubmenuFocus = trapFocus(node);
            positionFloating(entry);
            const onKey = (event) => {
              const list = rows.filter((candidate) => candidate.getClientRects().length > 0);
              const at = list.indexOf(document.activeElement);
              if (event.key === "Escape" || event.key === "ArrowLeft") {
                event.preventDefault();
                event.stopPropagation();
                closeFloatingFrom(depth);
                focusNode(row);
                return;
              }
              if (event.key === "ArrowRight") {
                const focused = document.activeElement;
                if (focused && focused._submenu?.floating && typeof focused._openSubmenu === "function") {
                  event.preventDefault();
                  focused._openSubmenu(true);
                }
                return;
              }
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                if (!list.length) return;
                event.preventDefault();
                const step = event.key === "ArrowDown" ? 1 : -1;
                const next = at < 0
                  ? (step > 0 ? 0 : list.length - 1)
                  : (at + step + list.length) % list.length;
                focusNode(list[next]);
              }
            };
            node.addEventListener("keydown", onKey, true);
            entry.release = () => {
              node.removeEventListener("keydown", onKey, true);
              releaseSubmenuFocus();
            };
            floatingOpen.push(entry);
            row.setAttribute("aria-expanded", "true");
            const glyph = row.querySelector("[data-fb-submenu-icon]");
            if (glyph) glyph.textContent = "expand_more";
            if (focusFirst) focusNode(rows[0]);
          };
        } else {
          const group = Column({
            display: "none",
            flexDirection: "column",
            gap: 4,
            paddingLeft: 16,
            width: "100%",
            boxSizing: "border-box",
          });
          group.setAttribute("data-fb-menu-group", "");
          row._submenu = group;
          parentNode.appendChild(group);
          buildItems(group, item.items, depth + 1, row);
        }
      }
      });
    };
    buildItems(node, currentItems, 0);

    return node;
  };

  /** The panel is measured in px because it is already laid out: this is the
   *  one place a pixel is the truth (viewport geometry), not a frozen size. */
  const positionPanel = () => {
    if (!panel) return;
    // Cap by the viewport before measuring: on a short screen a 320-tall
    // panel anchored above its trigger had its top clamped to 8px and its
    // last items painted past the bottom edge, unreachable.
    panel.style.maxHeight = `${Math.max(0, Math.min(320, window.innerHeight - 16))}px`;
    const rect = trigger.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    const left =
      align === "end" ? rect.right - panelRect.width : rect.left;
    const topCandidate = rect.bottom + 4;
    const fitsBelow = topCandidate + panelRect.height <= window.innerHeight - 8;
    const top = fitsBelow
      ? topCandidate
      : Math.max(8, rect.top - panelRect.height - 4);
    panel.style.position = "fixed";
    panel.style.left = `${Math.max(8, Math.min(left, window.innerWidth - panelRect.width - 8))}px`;
    panel.style.top = `${Math.max(8, Math.min(top, window.innerHeight - 8))}px`;
  };

  const onPanelKeyDown = (event) => {
    const nodes = enabledNodes();
    const index = nodes.indexOf(document.activeElement);

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      // One level at a time: a floating submenu closes before the menu.
      if (floatingOpen.length) {
        const top = floatingOpen[floatingOpen.length - 1];
        closeFloatingFrom(top.depth);
        focusNode(top.owner);
        return;
      }
      const owner = document.activeElement?._submenuOwner;
      if (owner && owner._submenu && !owner._submenu.floating && owner._submenu.style.display !== "none") {
        setGroupOpen(owner, false);
        focusNode(owner);
      } else {
        closeMenu(true);
      }
      return;
    }
    if (event.key === "Tab") {
      // Release before the trap's own listener reads the key: a menu closes on
      // Tab, it does not keep the reader inside a panel they asked to leave.
      if (releaseFocus) {
        releaseFocus();
        releaseFocus = null;
      }
      closeMenu(false);
      return;
    }
    if (event.key === "ArrowRight") {
      const owner = document.activeElement;
      if (owner && owner._submenu) {
        event.preventDefault();
        setGroupOpen(owner, true, true);
      }
      return;
    }
    if (event.key === "ArrowLeft") {
      if (floatingOpen.length) {
        event.preventDefault();
        const top = floatingOpen[floatingOpen.length - 1];
        closeFloatingFrom(top.depth);
        focusNode(top.owner);
        return;
      }
      const owner = document.activeElement?._submenuOwner;
      if (owner) {
        event.preventDefault();
        setGroupOpen(owner, false);
        focusNode(owner);
      }
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!nodes.length) return;
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = index < 0
        ? (step > 0 ? 0 : nodes.length - 1)
        : (index + step + nodes.length) % nodes.length;
      focusNode(nodes[next]);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      focusNode(nodes[0]);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      focusNode(nodes[nodes.length - 1]);
    }
  };

  const openMenu = () => {
    if (currentDisabled || isOpen) return;
    isOpen = true;
    panel = buildPanel();
    if (portal) document.body.appendChild(panel);
    else root.appendChild(panel);
    positionPanel();
    // Entrance only: closing stays instant so focus returns without delay.
    slideIn(panel, { direction: "down", distance: 8, duration: 180, fade: true });
    // The panel holds Tab while it is open and gives focus back on close; this
    // is the same scope the three overlays use, not a second listener.
    releaseFocus = trapFocus(panel);
    // Capture: the Tab branch above has to release the trap before the trap's
    // own listener runs, or the browser swallows the key and the panel closes
    // without the focus moving on.
    panel.addEventListener("keydown", onPanelKeyDown, true);

    trigger.setAttribute("aria-expanded", "true");
    trigger.setAttribute("aria-controls", panelId);
    focusNode(enabledNodes()[0]);

    outsideClickListener = (event) => {
      if (root.contains(event.target)) return;
      if (panel && panel.contains(event.target)) return;
      if (floatingOpen.some((entry) => entry.panel.contains(event.target))) return;
      closeMenu(false);
    };
    positionListener = () => {
      positionPanel();
      floatingOpen.forEach(positionFloating);
    };
    document.addEventListener("click", outsideClickListener);
    window.addEventListener("resize", positionListener);
    window.addEventListener("scroll", positionListener, true);
  };

  const closeMenu = (returnFocus) => {
    if (!isOpen) return;
    isOpen = false;
    closeFloatingFrom(0);
    if (panel) {
      panel.removeEventListener("keydown", onPanelKeyDown, true);
      panel.remove();
    }
    panel = null;
    itemNodes = [];
    if (releaseFocus) {
      releaseFocus();
      releaseFocus = null;
    }
    trigger.setAttribute("aria-expanded", "false");
    trigger.removeAttribute("aria-controls");
    if (outsideClickListener) {
      document.removeEventListener("click", outsideClickListener);
      outsideClickListener = null;
    }
    if (positionListener) {
      window.removeEventListener("resize", positionListener);
      window.removeEventListener("scroll", positionListener, true);
      positionListener = null;
    }
    if (returnFocus) trigger.focus();
  };

  // ArrowDown/ArrowUp open the menu from the trigger, the way a native menu
  // button does. Enter and Space are the engine's own press path.
  const onTriggerClick = () => {
    if (isOpen) closeMenu(true);
    else openMenu();
  };
  const onTriggerKeyDown = (event) => {
    if (event.target !== trigger || currentDisabled) return;
    if (
      isCustomTrigger &&
      (event.key === "Enter" || event.key === " " || event.key === "Spacebar")
    ) {
      event.preventDefault();
      if (isOpen) closeMenu(true);
      else openMenu();
      return;
    }
    if (isOpen) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openMenu();
      const nodes = enabledNodes();
      focusNode(event.key === "ArrowDown" ? nodes[0] : nodes[nodes.length - 1]);
    }
  };
  const bindTrigger = (node, custom) => {
    if (custom) {
      node.addEventListener("click", onTriggerClick);
      if (!node.hasAttribute("role")) node.setAttribute("role", "button");
      if (node.tabIndex < 0) node.tabIndex = 0;
    }
    node.addEventListener("keydown", onTriggerKeyDown);
    if (!node.hasAttribute("aria-haspopup")) node.setAttribute("aria-haspopup", "menu");
    if (!node.hasAttribute("aria-expanded")) node.setAttribute("aria-expanded", "false");
    if (!node.hasAttribute("aria-label")) node.setAttribute("aria-label", currentLabel);
  };
  const unbindTrigger = (node, custom) => {
    if (custom) node.removeEventListener("click", onTriggerClick);
    node.removeEventListener("keydown", onTriggerKeyDown);
  };
  bindTrigger(trigger, isCustomTrigger);

  const update = (newProps) => {
    if (newProps.items !== undefined) {
      currentItems = Array.isArray(newProps.items) ? [...newProps.items] : [];
      if (isOpen) {
        closeMenu(false);
        openMenu();
      }
    }
    if (newProps.label !== undefined) {
      currentLabel = String(newProps.label);
      trigger.setAttribute("aria-label", currentLabel);
    }
    if (newProps.disabled !== undefined) {
      currentDisabled = Boolean(newProps.disabled);
      if (typeof trigger.update === "function") trigger.update({ disabled: currentDisabled });
      else trigger.setAttribute("aria-disabled", String(currentDisabled));
      if (currentDisabled) closeMenu(false);
    }
    if (newProps.trigger !== undefined) {
      const resolved = resolveTrigger(newProps.trigger);
      const nextIsCustom = Boolean(resolved && resolved.nodeType);
      const next = nextIsCustom ? resolved : makeDefaultTrigger();
      if (next !== trigger) {
        unbindTrigger(trigger, isCustomTrigger);
        if (isOpen) closeMenu(false);
        trigger.replaceWith(next);
        trigger = next;
        isCustomTrigger = nextIsCustom;
        bindTrigger(trigger, isCustomTrigger);
        if (currentDisabled) {
          if (typeof trigger.update === "function") trigger.update({ disabled: true });
          else trigger.setAttribute("aria-disabled", "true");
        }
      }
    }
    // Visual keys repaint the live panel/trigger instead of landing as
    // junk styles on the wrapper root.
    let panelChanged = false;
    if (newProps.width !== undefined) {
      width = newProps.width;
      if (panel) panel.style.width = typeof width === "number" ? toREM(width) : width;
      panelChanged = true;
    }
    if (newProps.align !== undefined) {
      align = newProps.align;
      panelChanged = true;
    }
    if (newProps.bgColor !== undefined) {
      bgColor = newProps.bgColor;
      if (panel) panel.style.backgroundColor = bgColor;
    }
    if (newProps.borderRadius !== undefined) {
      borderRadius = newProps.borderRadius;
      if (panel)
        panel.style.borderRadius =
          typeof borderRadius === "number" ? toREM(borderRadius) : borderRadius;
    }
    if (newProps.submenuMode !== undefined) {
      currentSubmenuMode = newProps.submenuMode === "floating" ? "floating" : "inline";
      closeFloatingFrom(0);
      if (isOpen) {
        closeMenu(false);
        openMenu();
      }
    }
    if (newProps.openSubmenusOnHover !== undefined) {
      openSubmenusOnHover = Boolean(newProps.openSubmenusOnHover);
    }
    if (newProps.triggerText !== undefined) {
      triggerText = newProps.triggerText;
      if (!isCustomTrigger) {
        const hasText = triggerText !== undefined && triggerText !== null && triggerText !== "";
        trigger.update({ text: hasText ? String(triggerText) : "", icon: hasText ? null : icon });
      }
    }
    if (newProps.icon !== undefined) {
      icon = newProps.icon;
      if (!isCustomTrigger) {
        const glyph = trigger.querySelector(".material-icons");
        if (glyph) glyph.textContent = String(icon);
      }
    }
    if (newProps.size !== undefined) {
      size = newProps.size;
      if (!isCustomTrigger) {
        trigger.update({ width: size, height: size });
        // The glyph follows the trigger, as construction promised.
        const glyph = trigger.querySelector(".material-icons");
        if (glyph) glyph.style.fontSize = toREM(Math.round(size / 2));
      }
    }
    if (newProps.portal !== undefined) {
      portal = Boolean(newProps.portal);
      if (isOpen) {
        closeMenu(false);
        openMenu();
      }
    }
    if (panelChanged && panel) positionPanel();
  };

  composeUpdate(root, MENU_PROP_KEYS, update);

  root.open = openMenu;
  root.close = () => closeMenu(false);

  root.onUnmount(() => {
    closeMenu(false);
    unbindTrigger(trigger, isCustomTrigger);
  });

  return root;
};

export default Menu;
