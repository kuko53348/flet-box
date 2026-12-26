// src/navigations/Drawer.js
import { Container } from "../widgets/Container.js";
import { Column } from "../widgets/Column.js";
import { dimensions } from "../tools/dimensions.js";
import { colors } from "../utils/themes.js";
import { getUiPref, subscribeUiPrefs } from "../utils/uiPrefs.js";

/**
 * Module-level singleton reference to the most recently created Drawer.
 * The global helpers (openDrawer, closeDrawer, toggleDrawer, destroyDrawer)
 * operate on this instance, which means only one drawer is reachable via the
 * global API at a time. Use the returned instance object directly when you
 * need to manage multiple drawers.
 *
 * @type {{open: Function, close: Function, toggle: Function, destroy: Function, element: HTMLElement}|null}
 */
let drawerInstance = null;

/**
 * @typedef {Object} DrawerProps
 * @property {HTMLElement|null} [header] - Widget rendered at the top of the drawer panel.
 * @property {HTMLElement[]} [body=[]] - Array of widgets filling the scrollable middle section.
 * @property {HTMLElement|null} [footer] - Widget rendered at the bottom of the drawer panel.
 * @property {"left"|"right"} [position="left"] - Which edge the drawer slides in from.
 * @property {number|string} [width=280] - Width of the drawer panel (number = pixels).
 * @property {Function} [onClose] - Callback fired after the close animation completes.
 * @property {Function} [onOpen] - Callback fired immediately when the drawer opens.
 * @property {boolean} [blur=true] - Whether to apply a backdrop blur behind the overlay.
 * @property {number} [blurIntensity=4] - Blur radius in pixels (used when blur is true).
 * @property {string} [bgColor] - Background color of the drawer panel.
 * @property {number} [elevation=4] - Box-shadow depth for the panel edge.
 * @property {boolean} [closeOnOverlayClick=true] - Whether a tap on the backdrop closes the drawer.
 * @property {boolean} [closeOnEsc=true] - Whether the Escape key closes the drawer.
 * @property {number} [borderRadius=24] - Corner radius applied to the panel's outer corners.
 * @property {number} [margin=0] - Offset from the screen edge (pushes panel inward).
 */

/**
 * @typedef {Object} DrawerInstance
 * @property {Function} open - Slide the drawer into view.
 * @property {Function} close - Slide the drawer out of view.
 * @property {Function} toggle - Toggle between open and closed states.
 * @property {Function} destroy - Remove the drawer from the DOM and clean up all listeners.
 * @property {Function} updateContent - Replace the header/body/footer without recreating the drawer.
 * @property {HTMLElement} element - The outer wrapper element appended to document.body.
 */

/**
 * Drawer creates a slide-in panel anchored to the left or right edge of the
 * screen. It is appended directly to `document.body` and uses a full-screen
 * wrapper so the overlay backdrop can cover the entire viewport.
 *
 * Corner radius is applied only to the outer corners of the panel (i.e. the
 * two corners that face away from the screen edge) to maintain a flush
 * attachment at the edge side.
 *
 * The panel paints edge to edge and pads its content by the device's safe-area
 * insets, so a header clears the notch and a footer clears the home indicator
 * without the background leaving a gap at either edge.
 *
 * The module keeps a singleton reference so the standalone helper functions
 * (openDrawer, closeDrawer, etc.) can be called without passing an instance.
 *
 * @param {DrawerProps} [props={}]
 * @returns {DrawerInstance}
 */
import { toREM } from "../utils/units.js";
import { trapFocus } from "../utils/focusScope.js";

export const Drawer = (props = {}) => {
  const {
    header,
    body = [],
    footer,
    position = "left",
    width = 280,
    onClose,
    onOpen,
    blur = true,
    blurIntensity = 4,
    bgColor = colors?.surface || "#ffffff",
    elevation = 4,
    closeOnOverlayClick = true,
    closeOnEsc = true,
    borderRadius = 24,
    margin = 0,
  } = props;

  const element = document.createElement("div");
  let isOpen = false;
  let isDestroyed = false;
  let closeTimer = null;
  // What `trapFocus` hands back while the drawer is open: with a backdrop over
  // the page, Tab must not walk into that page (see Modal.js for the argument).
  // `trapFocus`'s release is idempotent, so close and unmount can both call it,
  // and the no-op default covers "closed before it was ever opened".
  let releaseFocusScope = () => {};

  // The outer wrapper covers the full screen so the backdrop sits above all
  // other content. It starts hidden and becomes visible on open().
  element.style.position = "fixed";
  element.style.top = "0";
  element.style.left = "0";
  element.style.width = `${dimensions.width}px`;
  element.style.height = `${dimensions.height}px`;
  element.style.zIndex = "10000";
  element.style.display = "none";

  // Overlay backdrop — semi-transparent with optional blur effect.
  const overlay = document.createElement("div");
  overlay.style.position = "absolute";
  overlay.style.top = "0";
  overlay.style.left = "0";
  overlay.style.width = "100%";
  overlay.style.height = "100%";
  overlay.style.backdropFilter = blur ? `blur(${blurIntensity}px)` : "none";
  overlay.style.backgroundColor = "rgba(0,0,0,0.3)";
  overlay.style.transition = "opacity 0.3s ease";
  overlay.style.opacity = "0";

  // Sliding drawer panel.
  const drawerPanel = document.createElement("div");
  drawerPanel.style.position = "absolute";
  drawerPanel.style.top = toREM(margin);
  drawerPanel.style.bottom = toREM(margin);
  drawerPanel.style.height = `calc(100% - ${toREM(margin * 2)})`;
  drawerPanel.style.display = "flex";
  drawerPanel.style.flexDirection = "column";
  drawerPanel.style.backgroundColor = bgColor;
  // The nav theme from Ajustes ("Navigation bar") dresses the drawer too: on a
  // phone it is the navigation surface. Glass frosts it; rounded is already
  // the panel's default shape. Repainted live, and released on destroy().
  const paintNavTheme = () => {
    drawerPanel.style.backgroundColor = bgColor;
    drawerPanel.style.backdropFilter = "";
    if (getUiPref("nav") === "glass") {
      drawerPanel.style.backgroundColor = colors.glass;
      drawerPanel.style.backdropFilter = "blur(16px)";
    }
  };
  paintNavTheme();
  const offUiPrefs = subscribeUiPrefs((_, key) => {
    if (key === "nav") paintNavTheme();
  });
  drawerPanel.style.overflow = "hidden";
  // A full-height panel reaches both edges of the screen, and on a notched
  // phone those edges are the status bar and the home indicator: the header
  // disappeared under the island and the footer's last row sat under the
  // gesture bar. The background must stay flush, so only the content moves —
  // which makes the insets padding, and `border-box` is what stops that padding
  // from pushing the panel past the height it was just given. `env()` reads 0
  // wherever the device has no inset, so this is the same no-configuration
  // platform detection the AppBar's top padding already uses.
  drawerPanel.style.boxSizing = "border-box";
  drawerPanel.style.paddingTop = "env(safe-area-inset-top, 0px)";
  drawerPanel.style.paddingBottom = "env(safe-area-inset-bottom, 0px)";

  // Apply border radius only to the corners that face away from the screen edge.
  // A left drawer gets rounded right corners; a right drawer gets rounded left corners.
  if (position === "left") {
    drawerPanel.style.left = toREM(margin);
    drawerPanel.style.right = "auto";
    // In landscape the notch moves to the anchored side, so the content steps
    // away from it while the panel keeps covering the edge.
    drawerPanel.style.paddingLeft = "env(safe-area-inset-left, 0px)";
    drawerPanel.style.borderTopRightRadius = toREM(borderRadius);
    drawerPanel.style.borderBottomRightRadius = toREM(borderRadius);
    drawerPanel.style.borderTopLeftRadius = "0";
    drawerPanel.style.borderBottomLeftRadius = "0";
  } else {
    drawerPanel.style.right = toREM(margin);
    drawerPanel.style.left = "auto";
    drawerPanel.style.paddingRight = "env(safe-area-inset-right, 0px)";
    drawerPanel.style.borderTopLeftRadius = toREM(borderRadius);
    drawerPanel.style.borderBottomLeftRadius = toREM(borderRadius);
    drawerPanel.style.borderTopRightRadius = "0";
    drawerPanel.style.borderBottomRightRadius = "0";
  }

  drawerPanel.style.width = toREM(width);
  // Start the panel off-screen so the entrance animation slides it in.
  drawerPanel.style.transform =
    position === "left" ? "translateX(-100%)" : "translateX(100%)";
  drawerPanel.style.transition = "transform 0.3s ease-out";

  // Shadow faces inward, away from the attachment edge.
  if (elevation > 0) {
    if (position === "left") {
      drawerPanel.style.boxShadow = `${elevation}px 0 ${elevation * 2}px rgba(0,0,0,0.15)`;
    } else {
      drawerPanel.style.boxShadow = `-${elevation}px 0 ${elevation * 2}px rgba(0,0,0,0.15)`;
    }
  }

  // ========== BUILD PANEL CONTENT ==========
  // The header and footer containers intentionally only round the corners
  // that align with the panel's outer edge, so content fills flush at the
  // attachment side.
  // The content is rebuilt from these three, so `updateContent()` can change
  // what the drawer shows without recreating the drawer itself (which would
  // lose its open state, focus trap and listeners).
  let currentHeader = header;
  let currentBody = Array.isArray(body) ? body : [];
  let currentFooter = footer;

  const buildContent = () => Column({
    height: "100%",
    display: "flex",
    flexDirection: "column",
    children: [
      currentHeader &&
        Container({
          flexShrink: 0,
          // A small top gutter so the header (a brand, a title) does not sit
          // flush against the panel's top edge; the panel's env() padding keeps
          // clearing the notch on top of this.
          paddingTop: 16,
          paddingBottom: 4,
          borderTopLeftRadius: position === "right" ? toREM(borderRadius) : "0",
          borderTopRightRadius: position === "left" ? toREM(borderRadius) : "0",
          overflow: "hidden",
          child: currentHeader,
        }),

      currentBody.length > 0 &&
        Column({
          flex: 1,
          paddingTop: 8,
          paddingBottom: 8,
          overflow: "auto",
          backgroundColor: bgColor,
          // This body is a scroll container inside a fixed-height flex column,
          // and every child defaults to `flex-shrink: 1`. Left alone, a short
          // drawer squeezed its rows down to their own padding (a DrawerItem
          // collapsed to ~24px) instead of overflowing. Pinning the children
          // keeps them at content height so the body scrolls as intended.
          children: currentBody.map((child) => {
            if (child && child.style) child.style.flexShrink = "0";
            return child;
          }),
        }),

      currentFooter &&
        Container({
          flexShrink: 0,
          // With a body, its flex:1 already pins the footer to the bottom;
          // without one the footer would sit right under the header.
          ...(currentBody.length === 0 ? { marginTop: "auto" } : {}),
          borderBottomLeftRadius:
            position === "right" ? toREM(borderRadius) : "0",
          borderBottomRightRadius:
            position === "left" ? toREM(borderRadius) : "0",
          overflow: "hidden",
          child: currentFooter,
        }),
    ].filter(Boolean),
  });

  let contentContainer = buildContent();
  drawerPanel.appendChild(contentContainer);

  /**
   * Replace what the drawer shows without recreating it. Each section is
   * optional: pass only the one that changed.
   *
   * @param {{header?: HTMLElement|null, body?: HTMLElement[]|HTMLElement|null, footer?: HTMLElement|null}} [next]
   * @returns {void}
   */
  const updateContent = (next = {}) => {
    if ("header" in next) currentHeader = next.header;
    if ("body" in next) {
      currentBody =
        next.body == null ? [] : Array.isArray(next.body) ? next.body : [next.body];
    }
    if ("footer" in next) currentFooter = next.footer;
    const nextContent = buildContent();
    contentContainer.replaceWith(nextContent);
    contentContainer = nextContent;
  };
  drawerPanel.setAttribute("role", "dialog");
  drawerPanel.setAttribute("aria-modal", "true");
  element.appendChild(overlay);
  element.appendChild(drawerPanel);

  // ========== KEYBOARD HANDLER ==========
  const handleKeyDown = (e) => {
    if (closeOnEsc && e.key === "Escape" && isOpen) {
      close();
    }
  };

  // ========== CLOSE ==========
  /**
   * Slide the drawer out of view with a CSS transition.
   * The outer wrapper is hidden after the transition completes (300ms) to
   * remove it from the accessibility tree. Re-entrant calls are ignored.
   */
  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    // Cancel any pending hide timer from a previous close call.
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    drawerPanel.style.transform =
      position === "left" ? "translateX(-100%)" : "translateX(100%)";
    overlay.style.opacity = "0";
    closeTimer = setTimeout(() => {
      element.style.display = "none";
      closeTimer = null;
      if (onClose) onClose();
    }, 300);
    // Released now, not with the 300 ms hide: the person closing the drawer
    // should have their keyboard back while it is still sliding out.
    releaseFocusScope();
    if (closeOnEsc) document.removeEventListener("keydown", handleKeyDown);
  };

  // ========== OPEN ==========
  /**
   * Slide the drawer into view.
   * Forces a reflow (offsetHeight read) before applying the transition so
   * the animation plays even when the element was just made visible.
   * Re-entrant calls are ignored.
   */
  const open = () => {
    if (isOpen || isDestroyed) return;
    isOpen = true;
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    element.style.display = "block";
    // Trigger a reflow so the browser registers the initial transform value
    // before the transition starts; without this the animation is skipped.
    void element.offsetHeight;
    overlay.style.opacity = "1";
    drawerPanel.style.transform = "translateX(0)";
    if (onOpen) onOpen();
    if (closeOnEsc) document.addEventListener("keydown", handleKeyDown);
    releaseFocusScope = trapFocus(drawerPanel);
  };

  /**
   * Toggle between open and closed states.
   */
  const toggle = () => {
    if (isOpen) close();
    else open();
  };

  /**
   * Remove the drawer element from the DOM and release all listeners.
   * After destroy() the instance is no longer usable.
   */
  const destroy = () => {
    isDestroyed = true;
    isOpen = false;
    if (drawerInstance === instance) drawerInstance = null;
    if (closeTimer) clearTimeout(closeTimer);
    releaseFocusScope();
    if (closeOnEsc) document.removeEventListener("keydown", handleKeyDown);
    removeResizeListener();
    offUiPrefs();
    if (element.parentNode) element.parentNode.removeChild(element);
  };

  if (closeOnOverlayClick) {
    overlay.addEventListener("click", close);
  }

  // Keep the wrapper dimensions in sync with the viewport when the window
  // is resized (e.g. orientation change on mobile).
  const handleResize = () => {
    element.style.width = `${dimensions.width}px`;
    element.style.height = `${dimensions.height}px`;
  };
  const removeResizeListener = dimensions.addListener(handleResize);

  const instance = { open, close, toggle, destroy, updateContent, element };
  // Register as the module-level singleton so global helpers work.
  drawerInstance = instance;
  document.body.appendChild(element);

  return instance;
};

// ========== GLOBAL HELPER FUNCTIONS ==========
// These operate on the most recently created Drawer instance.
// Use the instance returned by Drawer() directly when managing multiple drawers.

/**
 * Open the most recently created Drawer.
 * Logs a warning if no Drawer has been initialised yet.
 */
export const openDrawer = () => {
  if (drawerInstance) drawerInstance.open();
  else console.warn("Drawer not initialized");
};

/**
 * Close the most recently created Drawer.
 * Logs a warning if no Drawer has been initialised yet.
 */
export const closeDrawer = () => {
  if (drawerInstance) drawerInstance.close();
  else console.warn("Drawer not initialized");
};

/**
 * Toggle the most recently created Drawer.
 * Logs a warning if no Drawer has been initialised yet.
 */
export const toggleDrawer = () => {
  if (drawerInstance) drawerInstance.toggle();
  else console.warn("Drawer not initialized");
};

/**
 * Destroy the most recently created Drawer and clear the singleton reference.
 * Safe to call even when no drawer exists.
 */
export const destroyDrawer = () => {
  if (drawerInstance) {
    drawerInstance.destroy();
    drawerInstance = null;
  }
};

export default Drawer;
