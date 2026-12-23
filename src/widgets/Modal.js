/**
 * @file Modal.js
 * @description Modal dialog instance with `open`/`close`/`updateContent`.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { transition } from "../tools/index.js";
import { colors, subscribeTheme } from "../utils/themes.js";
import { injectKeyframes } from "../utils/styleInjector.js";
import { trapFocus } from "../utils/focusScope.js";
import { Container } from "./Container.js";
import { Column } from "./Column.js";
import { Row } from "./Row.js";
import { Text } from "./Text.js";
import { Icon } from "./Icon.js";
import { afterTransition } from "../helpers/afterTransition.js";
import { registerPortal } from "../core/portals.js";

// ========== INTERNAL COMPONENTS ==========

import { toREM } from "../utils/units.js";
import { markMotionLoop } from "../animations/motion.js";

// Plain-string modal content is wrapped in Text here, not by the caller. The
// marker lets the theme subscription repaint those nodes too.
const modalText = (text) => {
  const node = Text({ text, size: 14, color: colors.text });
  node.dataset.modalText = "1";
  return node;
};

// Open modals, bottom first. Escape must close only the topmost: every
// open instance used to hear the same keydown and dismiss together.
const openModalStack = [];

const ModalOverlay = ({
  closeOnOverlayClick,
  onClose,
  zIndex = 9998,
  overlayColor,
  backdropFilter = "blur(8px)",
}) => {
  // main modal transparent
  return WidgetFactory({
    tag: "div",
    // The scrim closes the dialog for a pointer, and is nothing at all for a
    // keyboard: the close button and the actions are the controls. Without these
    // two the engine would read its `click` as a control and put a full-viewport
    // "button" on the Tab path, inside the trap, ahead of the dialog's own.
    role: "presentation",
    tabIndex: -1,
    // And no press feedback either: the panel is this element's child, so the
    // engine's `scale: 0.98` shrank the whole layer — the dialog dipped 1.45px and
    // lost 9px of width for the length of the press. A scrim dismisses; it is not
    // a control that answers to being pushed.
    disableTransform: true,
    position: "fixed",
    top: "0",
    left: "0",
    width: "100%",
    height: "100%",
    backgroundColor: overlayColor || colors.overlay,
    backdropFilter,
    zIndex: zIndex,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    opacity: "0",
    visibility: "hidden",
    transition: transition({
      property: "opacity",
      duration: 0.3,
      timing: "ease",
      delay: 0.1,
    }),
    onclick: (e) => {
      // The panel is the overlay's only child, so a click whose target is the
      // overlay itself landed on the backdrop and nowhere else.
      if (e.target === e.currentTarget && closeOnOverlayClick) onClose();
    },
  });
};

const ModalHeader = ({
  title,
  showCloseButton,
  onClose,
  headerBgColor,
  headerTextColor,
  headerBorder,
  headerPadding,
  headerElevation,
}) => {
  const children = [];
  if (title) {
    children.push(
      Text({
        text: title,
        className: "modal-title",
        size: 18,
        // `80%` is not a font weight — the browser drops the declaration and the
        // dialog title rendered at the body weight. The sibling overlay header
        // (`BottomSheet`) asks for `bold`, and this is the same decision.
        weight: "bold",
        color: headerTextColor || colors.text,
        flex: 1,
      }),
    );
  }
  if (showCloseButton) {
    const closeIcon = Icon({
      name: "close",
      size: 24,
      color: headerTextColor || colors.textSecondary,
      cursor: "pointer",
      onclick: onClose,
      // A glyph is not a name. The engine makes this pressable reachable; this is
      // what a screen reader then reads.
      "aria-label": "Close dialog",
      transition: transition({
        property: "opacity",
        duration: 0.2,
        timing: "ease",
        delay: 0.1,
      }),
      // transition: "opacity 0.2s ease",
      borderRadius: "50%",
      // 24 + 2 x 8 = the 40-unit target; framework units, so it scales with the
      // reader's font instead of freezing at a pixel size.
      paddingVertical: 8,
      paddingHorizontal: 8,
    });
    // Hover effect for close button
    closeIcon.addEventListener("mouseenter", () => {
      closeIcon.style.backgroundColor = colors.gray100;
    });
    closeIcon.addEventListener("mouseleave", () => {
      closeIcon.style.backgroundColor = "transparent";
    });
    children.push(closeIcon);
  }

  // Default border: subtle divider
  const defaultBorder = `1px solid ${colors.border}`;
  const finalBorder =
    headerBorder === false ? "none" : headerBorder || defaultBorder;

  // Optional elevation shadow for header
  const headerShadow = headerElevation
    ? `0 ${headerElevation}px ${headerElevation * 2}px rgba(0,0,0,0.05)`
    : "none";

  return children.length
    ? Row({
        alignItems: "center",
        justifyContent: "space-between",
        padding: headerPadding || "16px 20px",
        backgroundColor: headerBgColor || "transparent",
        borderBottom: finalBorder,
        flexShrink: 0,
        boxShadow: headerShadow,
        position: "relative",
        zIndex: 1,
        children,
      })
    : null;
};

const ModalContent = ({
  content,
  padding,
  contentBgColor,
  contentElevation,
}) => {
  const wrapper = Container({
    flex: 1,
    overflow: "auto",
    padding: padding,
    backgroundColor: contentBgColor || "transparent",
    boxShadow: contentElevation
      ? `inset 0 ${contentElevation}px ${contentElevation * 2}px rgba(0,0,0,0.02)`
      : "none",
  });

  if (content) {
    if (content instanceof HTMLElement) {
      wrapper.appendChild(content);
    } else if (typeof content === "string") {
      wrapper.appendChild(modalText(content));
    } else if (Array.isArray(content)) {
      content.forEach((item) => {
        if (item instanceof HTMLElement) wrapper.appendChild(item);
        else if (typeof item === "string") wrapper.appendChild(modalText(item));
      });
    }
  }
  return wrapper;
};

const ModalFooter = ({
  actions,
  footerBgColor,
  footerBorder,
  footerPadding,
  footerElevation,
}) => {
  if (!actions || !actions.length) return null;

  const defaultBorder = `1px solid ${colors.border}`;
  const finalBorder =
    footerBorder === false ? "none" : footerBorder || defaultBorder;
  const footerShadow = footerElevation
    ? `0 -${footerElevation}px ${footerElevation * 2}px rgba(0,0,0,0.05)`
    : "none";

  return Row({
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    padding: footerPadding || "12px 20px",
    backgroundColor: footerBgColor || "transparent",
    borderTop: finalBorder,
    flexShrink: 0,
    boxShadow: footerShadow,
    position: "relative",
    zIndex: 1,
    children: actions,
  });
};

const ModalContainer = ({
  width,
  minWidth,
  maxWidth,
  maxHeight,
  backgroundColor,
  borderRadius,
  border,
  borderColor,
  borderWidth,
  shadow,
  elevation,
  children,
}) => {
  // Elevation to shadow mapping
  const elevationShadows = {
    0: "none",
    1: "0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.24)",
    2: "0 3px 6px rgba(0,0,0,0.15), 0 2px 4px rgba(0,0,0,0.12)",
    3: "0 10px 20px rgba(0,0,0,0.15), 0 3px 6px rgba(0,0,0,0.10)",
    4: "0 15px 25px rgba(0,0,0,0.15), 0 5px 10px rgba(0,0,0,0.05)",
    5: "0 20px 40px rgba(0,0,0,0.2), 0 8px 16px rgba(0,0,0,0.1)",
  };

  const finalShadow =
    shadow || (elevation ? elevationShadows[elevation] : elevationShadows[3]);

  let containerStyle = {
    display: "flex",
    flexDirection: "column",
    backgroundColor: backgroundColor || colors.surface,
    borderRadius:
      typeof borderRadius === "number"
        ? toREM(borderRadius)
        : borderRadius || "16px",
    width: toREM(width),
    minWidth: toREM(minWidth),
    maxWidth: maxWidth || "90%",
    maxHeight: maxHeight || "80vh",
    overflow: "hidden",
    boxShadow: finalShadow,
    transform: "scale(0.9)",
    opacity: 0,

    transition:
      "transform 0.3s cubic-bezier(0.2, 0.9, 0.4, 1.1), opacity 0.3s ease",
  };

  // Apply custom border
  if (border) {
    containerStyle.border = border;
  } else if (borderWidth !== undefined && borderColor) {
    containerStyle.border = `${borderWidth}px solid ${borderColor}`;
  }

  return WidgetFactory({
    tag: "div",
    children,
    ...containerStyle,
  });
};

// ========== MAIN MODAL ==========
export const Modal = (props = {}) => {
  const {
    // Content
    title,
    ariaLabel,
    content,
    actions = [],

    // Behavior
    closeOnOverlayClick = true,
    closeOnEsc = true,

    // Dimensions
    width = 480,
    minWidth = 320,
    maxWidth = "90%",
    maxHeight = "80vh",

    // Main container styles. Leaving a color undefined follows the live
    // palette token; an explicit value wins as before.
    backgroundColor,
    borderRadius = 16,
    border = null,
    borderColor,
    borderWidth = 1,
    shadow = null,
    elevation = 3,

    // Content padding
    padding = 24,
    contentBgColor,
    contentElevation = 0,

    // Customizable header
    showCloseButton = true,
    headerBgColor,
    headerTextColor,
    headerBorder,
    headerPadding = null,
    headerElevation = 0,

    // Customizable footer
    footerBgColor,
    footerBorder,
    footerPadding = null,
    footerElevation = 0,

    // Overlay
    overlayColor,
    backdropFilter = "blur(8px)",
    zIndex = 9998,

    // Callbacks
    onOpen,
    onClose,
  } = props;

  let isOpen = false;
  let overlay = null;
  // Pending "hide after the close animation", so it can be cancelled. The
  // close transition decides when it runs; a hardcoded 300 ms went stale the
  // moment the panel's duration changed.
  let cancelHide = null;
  let modalBody = null;
  // What `trapFocus` hands back while the dialog is open: a keyboard user must
  // not be able to Tab out behind the scrim, and focus must return to the button
  // that opened the dialog when it closes. The release is idempotent, so close
  // and unmount can both call it.
  let releaseFocusScope = () => {};
  const stackToken = {};

  const removeFromStack = () => {
    const i = openModalStack.indexOf(stackToken);
    if (i >= 0) openModalStack.splice(i, 1);
  };

  // Handlers
  const handleClose = () => {
    if (!isOpen) return;
    isOpen = false;
    removeFromStack();
    if (modalBody) {
      modalBody.style.transform = "scale(0.9)";
      modalBody.style.opacity = "0";
    }
    if (overlay) overlay.style.opacity = "0";
    // Keep the handle: `handleOpen` cancels it, otherwise a reopen within the
    // animation window gets a stale hide that leaves an OPEN modal invisible.
    if (cancelHide) cancelHide();
    const hideTarget = modalBody || overlay;
    cancelHide = hideTarget
      ? afterTransition(hideTarget, () => {
        cancelHide = null;
        if (overlay) overlay.style.visibility = "hidden";
      })
      : null;
    if (closeOnEsc) document.removeEventListener("keydown", handleKeyDown);
    releaseFocusScope();
    if (onClose) onClose();
  };

  const handleOpen = () => {
    if (isOpen) return;
    isOpen = true;
    // Cancel any pending hide from a close that is still animating out.
    if (cancelHide) {
      cancelHide();
      cancelHide = null;
    }
    if (overlay) {
      overlay.style.visibility = "visible";
      overlay.style.opacity = "1";
    }
    if (modalBody) {
      modalBody.style.transform = "scale(1)";
      modalBody.style.opacity = "1";
    }
    if (onOpen) onOpen();
    if (closeOnEsc) document.addEventListener("keydown", handleKeyDown);
    if (!openModalStack.includes(stackToken)) openModalStack.push(stackToken);
    releaseFocusScope = trapFocus(modalBody);
  };

  const handleKeyDown = (e) => {
    if (e.key !== "Escape" || !isOpen) return;
    if (openModalStack[openModalStack.length - 1] !== stackToken) return;
    handleClose();
  };

  // Resolve each token-backed prop against the live palette. Explicit values
  // stay untouched; defaults follow a theme flip while the dialog is open.
  const resolveContainerBg = () =>
    props.backgroundColor == null ? colors.surface : backgroundColor;
  const resolveContainerBorderColor = () =>
    borderColor === undefined ? colors.border : borderColor;
  const resolveHeaderBg = () =>
    props.headerBgColor === undefined ? colors.surface : headerBgColor || "transparent";
  const resolveHeaderBorder = () =>
    headerBorder === false ? "none" : headerBorder || `1px solid ${colors.border}`;
  const resolveFooterBg = () =>
    props.footerBgColor === undefined ? colors.surface : footerBgColor || "transparent";
  const resolveFooterBorder = () =>
    footerBorder === false ? "none" : footerBorder || `1px solid ${colors.border}`;
  const resolveContentBg = () =>
    props.contentBgColor === undefined ? colors.surface : contentBgColor || "transparent";
  const resolveOverlayColor = () =>
    props.overlayColor == null ? colors.overlay : props.overlayColor;

  // Build modal UI
  let headerElement = ModalHeader({
    title,
    showCloseButton,
    onClose: handleClose,
    headerBgColor: resolveHeaderBg(),
    headerTextColor,
    headerBorder: resolveHeaderBorder(),
    headerPadding,
    headerElevation,
  });

  const contentElement = ModalContent({
    content,
    padding: toREM(padding),
    contentBgColor: resolveContentBg(),
    contentElevation,
  });

  const footerElement = ModalFooter({
    actions,
    footerBgColor: resolveFooterBg(),
    footerBorder: resolveFooterBorder(),
    footerPadding,
    footerElevation,
  });

  // Filter out null elements
  const modalChildren = [headerElement, contentElement, footerElement].filter(
    Boolean,
  );

  modalBody = ModalContainer({
    width,
    minWidth,
    maxWidth,
    maxHeight,
    backgroundColor: resolveContainerBg(),
    borderRadius,
    border,
    borderColor: resolveContainerBorderColor(),
    borderWidth,
    shadow,
    elevation,
    children: modalChildren,
  });

  overlay = ModalOverlay({
    closeOnOverlayClick,
    onClose: handleClose,
    zIndex,
    overlayColor: resolveOverlayColor(),
    backdropFilter,
  });
  // What the panel is to an assistive technology: a dialog, modal while it is
  // open, and named by `ariaLabel` or its title. `aria-modal` is not decoration —
  // without it a screen reader keeps reading the page behind the scrim as if it
  // were live.
  modalBody.setAttribute("role", "dialog");
  modalBody.setAttribute("aria-modal", "true");
  const accessibleName = ariaLabel || title;
  if (typeof accessibleName === "string" && accessibleName) {
    modalBody.setAttribute("aria-label", accessibleName);
  }

  overlay.appendChild(modalBody);
  document.body.appendChild(overlay);
  // A dialog with a fixed 320px minWidth overflows a 200px viewport: the
  // viewport has to cap both ends, in px, so the same modal works on a phone
  // and on a desktop without the caller knowing the width.
  const applyViewportSize = () => {
    if (!modalBody || typeof window === "undefined") return;
    const viewport = window.innerWidth || 0;
    if (!viewport) return;
    const max = typeof maxWidth === "number"
      ? maxWidth
      : String(maxWidth).includes("%")
        ? (parseFloat(maxWidth) / 100) * viewport
        : parseFloat(maxWidth) || viewport;
    const border = borderWidth || 0;
    const available = Math.max(0, viewport - border * 2);
    const min = Math.min(minWidth, available);
    modalBody.style.minWidth = `${min}px`;
    modalBody.style.maxWidth = `${Math.min(max, available)}px`;
  };
  const handleViewportResize = () => applyViewportSize();
  if (typeof window !== "undefined") {
    applyViewportSize();
    window.addEventListener("resize", handleViewportResize);
  }
  // A body child is outside the tree runApp tears down. Register it so a
  // rebuild disposes of this dialog instead of leaving it open with its
  // listeners and theme subscription alive and no way to close it.
  const unregisterPortal = registerPortal(overlay);

  // The dialog shell is built once, so its own surface, border, header and
  // footer used to keep the palette that was active when it was created — the
  // Theme modal stayed white after picking Dark. Repaint them with the widgets
  // inside it on every palette change.
  const applyThemeTokens = () => {
    if (modalBody) {
      modalBody.style.backgroundColor = resolveContainerBg();
      if (!border && borderWidth !== undefined) {
        const edge = resolveContainerBorderColor();
        if (edge) modalBody.style.border = `${borderWidth}px solid ${edge}`;
      }
    }
    if (overlay) overlay.style.backgroundColor = resolveOverlayColor();
    if (contentElement) {
      contentElement.style.backgroundColor = resolveContentBg();
      contentElement.querySelectorAll("[data-modal-text]").forEach((node) => {
        node.style.color = colors.text;
      });
    }
    if (headerElement) {
      headerElement.style.backgroundColor = resolveHeaderBg();
      headerElement.style.borderBottom = resolveHeaderBorder();
      const titleEl = headerElement.querySelector(".modal-title");
      if (titleEl) titleEl.style.color = headerTextColor == null ? colors.text : headerTextColor;
      const closeEl = headerElement.querySelector('[aria-label="Close dialog"]');
      if (closeEl) closeEl.style.color = headerTextColor == null ? colors.textSecondary : headerTextColor;
    }
    if (footerElement) {
      footerElement.style.backgroundColor = resolveFooterBg();
      footerElement.style.borderTop = resolveFooterBorder();
    }
  };
  const unsubscribeModalTheme = subscribeTheme(applyThemeTokens);
  let modalThemeReleased = false;
  const releaseModalTheme = () => {
    if (modalThemeReleased) return;
    modalThemeReleased = true;
    unsubscribeModalTheme();
  };

  // The overlay lives in `document.body` and can be removed without `close()`
  // ever running (a state rebuild, a route change, a plain removeChild of the
  // host). `_cleanup` is not called on that path, so release the document
  // listener and any pending animation timer through the lifecycle hook too.
  overlay.onUnmount(() => {
    unregisterPortal();
    if (cancelHide) {
      cancelHide();
      cancelHide = null;
    }
    removeFromStack();
    if (closeOnEsc) document.removeEventListener("keydown", handleKeyDown);
    releaseFocusScope();
    releaseModalTheme();
    if (typeof window !== "undefined") window.removeEventListener("resize", handleViewportResize);
  });

  // Public API
  // FIX [MODAL-3]: track the "live" content so setLoading(false) restores
  // whatever updateContent last set, not the original construction value.
  let currentContent = content;

  const instance = {
    // The one controller shape of every overlay: the element itself, plus
    // open/close/update/setLoading/destroy. A builder mounts `el`; a host that
    // frames the app reparents it instead of document.body.
    el: overlay,
    getElement: () => overlay,
    open: handleOpen,
    close: handleClose,
    // The generic door to the specific updaters below.
    update: (props = {}) => {
      if (props.content !== undefined) instance.updateContent(props.content);
      if (props.title !== undefined) instance.updateTitle(props.title);
      if (props.padding !== undefined) instance.updatePadding(props.padding);
      return instance;
    },
    toggle: () => (isOpen ? handleClose() : handleOpen()),
    destroy: () => {
      // The pending hide must die with the instance, not fire into the
      // detached overlay later.
      unregisterPortal();
      if (cancelHide) { cancelHide(); cancelHide = null; }
      removeFromStack();
      if (overlay && overlay.parentNode)
        overlay.parentNode.removeChild(overlay);
      if (closeOnEsc) document.removeEventListener("keydown", handleKeyDown);
      releaseFocusScope();
      releaseModalTheme();
    },
    get isOpen() {
      return isOpen;
    },

    // Methods for dynamic updates
    updateContent: (newContent) => {
      // Track the most recent content so setLoading(false) can restore it
      currentContent = newContent;
      if (contentElement) {
        while (contentElement.firstChild) {
          contentElement.removeChild(contentElement.firstChild);
        }
        if (newContent instanceof HTMLElement) {
          contentElement.appendChild(newContent);
        } else if (typeof newContent === "string") {
          contentElement.appendChild(modalText(newContent));
        } else if (Array.isArray(newContent)) {
          // Construction accepts an array; dropping it here emptied the dialog.
          newContent.forEach((item) => {
            if (item instanceof HTMLElement) contentElement.appendChild(item);
            else if (typeof item === "string")
              contentElement.appendChild(modalText(item));
          });
        }
      }
    },

    updateTitle: (newTitle) => {
      // The title element specifically: the old fallback (`span:first-child`)
      // matched the close glyph when the dialog was built without a title and
      // overwrote the "close" icon with the title text.
      let titleText = headerElement?.querySelector(".modal-title") || null;
      if (!titleText && typeof newTitle === "string" && newTitle) {
        titleText = Text({
          text: newTitle,
          className: "modal-title",
          size: 18,
          weight: "bold",
          color: headerTextColor || colors.text,
          flex: 1,
        });
        if (headerElement) {
          headerElement.insertBefore(titleText, headerElement.firstChild);
        } else if (modalBody) {
          const lateHeader = Row({
            alignItems: "center",
            justifyContent: "space-between",
            padding: headerPadding || "16px 20px",
            backgroundColor: headerBgColor || "transparent",
            borderBottom: headerBorder === false ? "none" : headerBorder || `1px solid ${colors.border}`,
            flexShrink: 0,
            children: [titleText],
          });
          modalBody.insertBefore(lateHeader, modalBody.firstChild);
          // Keep the closure honest for later title updates.
          headerElement = lateHeader;
        }
      } else if (titleText) {
        titleText.textContent = newTitle ?? "";
      }
      if (!ariaLabel) {
        if (typeof newTitle === "string" && newTitle) {
          modalBody.setAttribute("aria-label", newTitle);
        } else {
          modalBody.removeAttribute("aria-label");
        }
      }
    },

    updatePadding: (newPadding) => {
      if (contentElement) {
        contentElement.style.padding =
          toREM(newPadding);
      }
    },

    setLoading: (loading = true, loadingText = "Loading...") => {
      if (loading) {
        const loadingEl = Container({
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          padding: 40,
          child: Column({
            alignItems: "center",
            gap: 12,
            children: [
              markMotionLoop(
                WidgetFactory({
                  tag: "div",
                  width: 32,
                  height: 32,
                  border: `2px solid ${colors.border}`,
                  borderTop: `2px solid ${colors.primary}`,
                  borderRadius: "50%",
                  animation: "modal-spin 0.8s linear infinite",
                }),
              ),
              Text({
                text: loadingText,
                size: 14,
                color: colors.textSecondary,
              }),
            ],
          }),
        });

        injectKeyframes(
          "modal-spin",
          "0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); }",
        );

        instance.updateContent(loadingEl);
      } else {
        instance.updateContent(currentContent);
      }
    },
  };

  return instance;
};

export default Modal;
