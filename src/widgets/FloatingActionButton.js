/**
 * @file FloatingActionButton.js
 * @description Circular floating action button anchored to a corner.
 */
import { Container } from "./Container.js";
import { Button } from "./Button.js";
import { Column } from "./Column.js";
import { Row } from "./Row.js";
import { Stack } from "./Stack.js";
import { Text } from "./Text.js";
import { Icon } from "./Icon.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { SHADOW_LEVELS, PILL } from "../tools/index.js";
import { stackPosition } from "../utils/stackPosition.js";
import { applyEffects } from "../widget-factory/effects.js";
import { composeUpdate } from "../utils/composeUpdate.js";

export const FloatingActionButton = (props = {}) => {
  let {
    icon = "add",
    label,
    onPress,
    actions: rawActions = [],
    actionRadius = 88,
    actionLayout = "radial",
    backgroundColor = colors.primary,
    foregroundColor = colors.onPrimary,
    // Depth is the 0-5 scale, like every other widget; 6 was a number the scale
    // does not have, which only worked because this widget built its own string.
    elevation = 4,
    borderRadius = PILL,
    padding = 12,
    mini = false,
    extended = false,
    iconSize: iconSizeProp,
    actionIconSize,
    disabled = false,
    ...rest
  } = props;
  const actions = Array.isArray(rawActions) ? rawActions : [];
  let fabIcon = icon;
  let fabLabel = label;
  let fabOnPress = onPress;
  let fabDisabled = Boolean(disabled);
  let menuExpanded = false;

  // 48 and 40 are both scale steps, and both clear the Fitts floor: the mini FAB
  // sits exactly on it, which is as small as a floating target may get.
  const size = mini ? 40 : 48;
  // Icon glyph size: 24 (20 mini) by default; iconSize overrides it for the
  // main button, actionIconSize for the radial speed-dial items.
  let fabIconSize = iconSizeProp ?? (mini ? 20 : 24);

  const makeIconNode = (value) =>
    value && typeof value === "object" && "nodeType" in value
      ? value
      : Icon({
          padding,
          borderRadius,
          name: typeof value === "string" ? value : "add",
          size: fabIconSize,
          color: foregroundColor,
        });
  let iconNode = makeIconNode(fabIcon);

  const children = [iconNode];

  let labelEl = null;
  if (extended && label) {
    labelEl = Text({
      // FIX: `value` es special y `applySpecial` solo lo aplica en inputs
      // a span did nothing and the label stayed empty.
      text: label,
      size: 14,
      fontWeight: "500",
      color: foregroundColor,
    });
    children.push(labelEl);
  }

  const button = Container({
    widgetName: "FloatingActionButton",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    width: extended ? "auto" : size,
    height: size,
    borderRadius: extended ? borderRadius : "50%",
    backgroundColor: backgroundColor,
    color: foregroundColor,
    cursor: fabDisabled ? "not-allowed" : "pointer",
    opacity: fabDisabled ? 0.6 : 1,
    boxShadow: SHADOW_LEVELS[elevation] ?? SHADOW_LEVELS[4],
    transition: "all 0.2s ease",
    padding: extended ? `0 ${toREM(16)}` : 0,
    child: extended
      ? Row({ alignItems: "center", gap: 8, children })
      : children[0],
    "aria-label": rest["aria-label"] ?? (actions.length ? label ?? "Actions" : label ?? "Action"),
    ...rest,
  });
  // Touch hosts drag this button around (the Studio canvas moves its
  // FAB): without these, the browser takes the gesture for scrolling
  // or text selection and the drag never starts. The button is the
  // element the finger lands on, so the styles belong on it, not only
  // on some ancestor the host may or may not control.
  button.style.touchAction = "none";
  button.style.userSelect = "none";
  button.style.webkitUserSelect = "none";
  button.style.webkitTouchCallout = "none";

  // One press path for every shape of this widget: the handler is the
  // element's `onclick`, chained after any handler a caller's own `onclick`
  // prop already installed, and `applyEffects` makes the <div> reachable
  // (role/tabIndex/Enter-Space). Hand-rolled keydown→click listeners on top
  // of that fired the action twice — once from the listener, once from the
  // native activation of the menu <button>s — and a plain FAB had no
  // keyboard path at all.
  const priorOnClick = typeof button.onclick === "function" ? button.onclick : null;
  let toggleMenu = null;
  let collapseMenu = null;
  const armPress = () => {
    if (fabDisabled) {
      button.onclick = null;
      applyEffects(button);
      return;
    }
    if (!toggleMenu && !fabOnPress && !priorOnClick) return;
    button.onclick = (event) => {
      priorOnClick?. (event);
      toggleMenu?. ();
      fabOnPress?. (event);
    };
    applyEffects(button);
  };

  const syncIcon = () => {
    if (fabIcon && typeof fabIcon === "object" && "nodeType" in fabIcon) {
      if (iconNode !== fabIcon && iconNode.parentNode) {
        iconNode.parentNode.replaceChild(fabIcon, iconNode);
        iconNode = fabIcon;
      }
      return;
    }
    if (iconNode.classList?.contains("material-icons")) {
      if (!menuExpanded) iconNode.update({ name: String(fabIcon ?? "add") });
    } else {
      const replacement = makeIconNode(fabIcon);
      if (iconNode.parentNode) iconNode.parentNode.replaceChild(replacement, iconNode);
      iconNode = replacement;
    }
  };

  // The FAB's own state: without this, any factory update cleared the press
  // handler (assignProps re-applies _originalProps, which never held it) and
  // `label` wiped the button to bare text through the text-prop route.
  const FAB_PROP_KEYS = ["icon", "label", "onPress", "disabled", "actions", "iconSize", "actionIconSize"];
  const applyFabProps = (next) => {
    if (next.icon !== undefined) {
      fabIcon = next.icon;
      syncIcon();
    }
    if (next.iconSize !== undefined) {
      fabIconSize = next.iconSize;
      if (iconNode?.classList?.contains("material-icons")) iconNode.update({ size: fabIconSize });
    }
    if (next.label !== undefined) {
      fabLabel = next.label;
      if (labelEl) labelEl.update({ text: next.label == null ? "" : String(next.label) });
    }
    if (next.onPress !== undefined) fabOnPress = next.onPress;
    if (next.disabled !== undefined) {
      fabDisabled = Boolean(next.disabled);
      button.style.cursor = fabDisabled ? "not-allowed" : "pointer";
      button.style.opacity = fabDisabled ? "0.6" : "1";
      // Disabling must not leave an expanded dial (and its live actions)
      // floating over a button that no longer answers.
      if (fabDisabled) collapseMenu?. ();
    }
    // `actions` is a construction-time structure (the speed dial is built
    // once); owning the key keeps it from landing as a junk attribute.
    armPress();
    if (button._originalProps) button._originalProps.onclick = button.onclick;
  };
  composeUpdate(button, FAB_PROP_KEYS, applyFabProps);

  if (actions.length) button.setAttribute("aria-expanded", "false");

  if (actions.length) {
    let expanded = false;
    let menuRoot = null;
    const isMenu = actionLayout === "menu";
    const requestedRadius = Number(actionRadius);
    const minSpacingRadius = actions.length > 1
      ? 48 / (2 * Math.sin(Math.PI / actions.length))
      : 0;
    const radius = Math.max(
      48,
      Number.isFinite(requestedRadius) ? Math.max(0, requestedRadius) : 88,
      minSpacingRadius,
    );
    let menuPanel = null;
    const invokeAction = (action) => {
      try {
        action.onPress?. ();
      } finally {
        setExpanded(false);
      }
    };
    const closeOnOutsidePointer = (event) => {
      if (menuRoot && !menuRoot.contains(event.target)) setExpanded(false);
    };
    const actionButtons = actions.map((action, index) => {
      const actionButton = isMenu
        ? Button({
            text: action.label,
            iconLeft: typeof action.icon === "string" ? action.icon : undefined,
            size: "medium",
            fullWidth: true,
            justifyContent: "flex-start",
            variant: "filled",
            bgColor: action.backgroundColor ?? colors.surface,
            color: action.foregroundColor ?? colors.text,
            borderColor: colors.border,
            borderRadius: 12,
            padding: "8px 12px",
            disabled: action.disabled,
            onPress: () => invokeAction(action),
          })
        : FloatingActionButton({
            icon: action.icon,
            mini: true,
            iconSize: actionIconSize,
            disabled: action.disabled,
            backgroundColor: action.backgroundColor ?? backgroundColor,
            foregroundColor: action.foregroundColor ?? foregroundColor,
            "aria-label": action.label,
            onPress: () => invokeAction(action),
          });
      // `title` is a framework text prop (it maps to textContent), so passing it
      // into Container replaces the icon. Use the native tooltip attribute.
      if (action.label) actionButton.setAttribute("title", action.label);
      actionButton.setAttribute("role", "button");
      actionButton.setAttribute("tabindex", action.disabled ? "-1" : "0");
      // No hand-rolled keydown here: radial items are FABs (keyboard-ready
      // through their own onclick) and menu items are native <button>s
      // (Enter/Space activate natively). A keydown→click() shim fired both.
      if (isMenu) {
        actionButton.setAttribute("role", "menuitem");
      } else {
        const angle = - Math.PI / 2 + (Math.PI * 2 * index) / actions.length;
        const actionSize = actionButton.offsetWidth || 40;
        const left = size / 2 + Math.cos(angle) * radius - actionSize / 2;
        const top = size / 2 + Math.sin(angle) * radius - actionSize / 2;
        stackPosition(actionButton, { position: "stack", left, top });
      }
      actionButton.setAttribute("data-fb-speed-dial-action", "");
      actionButton.style.opacity = "0";
      actionButton.style.visibility = "hidden";
      actionButton.style.pointerEvents = "none";
      actionButton.style.transform = "scale(0.65)";
      actionButton.style.transition = "opacity 0.18s ease, transform 0.18s ease, visibility 0.18s";
      actionButton.style.zIndex = "1";
      return actionButton;
    });

    const setExpanded = (next) => {
      expanded = next;
      menuExpanded = next;
      button.setAttribute("aria-expanded", String(expanded));
      if (typeof document !== "undefined") {
        if (expanded) document.addEventListener("pointerdown", closeOnOutsidePointer, true);
        else document.removeEventListener("pointerdown", closeOnOutsidePointer, true);
      }
      const iconElement = button.querySelector(".material-icons");
      if (iconElement && typeof fabIcon === "string") {
        iconElement.textContent = expanded ? "close" : fabIcon;
      }
      if (expanded && typeof document !== "undefined") {
        // Keep the dial on screen: flip/clamp from the FAB's live rect so a
        // corner placement does not throw actions off the right/top edge.
        const rect = button.getBoundingClientRect();
        const vw = window.innerWidth || 360;
        const vh = window.innerHeight || 640;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        if (isMenu && menuPanel) {
          const panelW = 232;
          if (rect.right - panelW < 8) {
            menuPanel.style.left = `${Math.max(8 - rect.left, Math.min(rect.left, vw - 8 - panelW) - rect.left)}px`;
            menuPanel.style.right = "auto";
          } else {
            menuPanel.style.right = toREM(0);
            menuPanel.style.left = "auto";
          }
        }
        if (!isMenu) {
          actionButtons.forEach((ab, i) => {
            const angle = - Math.PI / 2 + (Math.PI * 2 * i) / actions.length;
            const sz = ab.offsetWidth || 40;
            const rawLeft = size / 2 + (cx > vw / 2 ? - Math.cos(angle) : Math.cos(angle)) * radius - sz / 2;
            const rawTop = size / 2 + (cy < vh / 2 ? - Math.sin(angle) : Math.sin(angle)) * radius - sz / 2;
            ab.style.left = `${Math.max(8 - rect.left, Math.min(rawLeft, vw - 8 - sz - rect.left))}px`;
            ab.style.top = `${Math.max(8 - rect.top, Math.min(rawTop, vh - 8 - sz - rect.top))}px`;
          });
        }
      }
      for (const actionButton of actionButtons) {
        actionButton.style.opacity = expanded ? "1" : "0";
        actionButton.style.visibility = expanded ? "visible" : "hidden";
        actionButton.style.pointerEvents = expanded ? "auto" : "none";
        actionButton.style.transform = expanded ? "scale(1)" : "scale(0.65)";
      }
      if (menuPanel) {
        menuPanel.style.opacity = expanded ? "1" : "0";
        menuPanel.style.visibility = expanded ? "visible" : "hidden";
        menuPanel.style.pointerEvents = expanded ? "auto" : "none";
        menuPanel.style.transform = expanded ? "translateY(0) scale(1)" : "translateY(8px) scale(0.98)";
      }
    };

    if (isMenu) {
      menuPanel = Container({
        width: 232,
        padding: 8,
        borderRadius: 16,
        backgroundColor: colors.surface,
        border: `1px solid ${colors.border}`,
        boxShadow: SHADOW_LEVELS[elevation] ?? SHADOW_LEVELS[4],
        transform: "translateY(8px) scale(0.98)",
        transition: "opacity 0.18s ease, transform 0.18s ease, visibility 0.18s",
        child: Column({ gap: 4, children: actionButtons }),
      });
      menuPanel.setAttribute("role", "menu");
      menuPanel.setAttribute("aria-label", label || "Actions");
      menuPanel.style.opacity = "0";
      menuPanel.style.visibility = "hidden";
      menuPanel.style.pointerEvents = "none";
      menuPanel.style.zIndex = "2";
      stackPosition(menuPanel, { position: "stack", right: 0, bottom: size + 12 });
    }

    // Assigned unconditionally: gating this on the construction-time
    // disabled state meant a dial built disabled stayed dead forever —
    // `update({disabled:false})` re-armed the press around a null toggle.
    button.setAttribute("data-fb-speed-dial-trigger", "");
    toggleMenu = () => setExpanded(!expanded);
    collapseMenu = () => setExpanded(false);
    button.addEventListener("mouseenter", () => {
      if (!fabDisabled) button.style.transform = "scale(1.05)";
    });
    button.addEventListener("mouseleave", () => {
      if (!fabDisabled) button.style.transform = "scale(1)";
    });
    armPress();

    const menu = Stack({
      width: size,
      height: size,
      overflow: "visible",
      children: isMenu ? [menuPanel, button] : [button, ...actionButtons],
    });
    menuRoot = menu;
    // The returned root is this Stack: updates land here, so it owns the same
    // keys the button does (an update({label}) must not empty the dial).
    composeUpdate(menu, FAB_PROP_KEYS, applyFabProps);
    menu.setAttribute("data-fb-speed-dial", "");
    // Unmounting while expanded must not leave the document listener (and
    // the detached tree it closes over) behind for the page's lifetime.
    if (typeof menu.onUnmount === "function") {
      menu.onUnmount(() => {
        if (typeof document !== "undefined") {
          document.removeEventListener("pointerdown", closeOnOutsidePointer, true);
        }
      });
    }
    return menu;
  }

  armPress();

  button.addEventListener("mouseenter", () => {
    if (!fabDisabled) button.style.transform = "scale(1.05)";
  });
  button.addEventListener("mouseleave", () => {
    if (!fabDisabled) button.style.transform = "scale(1)";
  });

  return button;
};

export default FloatingActionButton;
