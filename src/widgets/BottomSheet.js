/**
 * @file BottomSheet.js
 * @description Bottom sheet controller returned to callers (`open`/`close`/`toggle`/`destroy`).
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { Row } from "./Row.js";
import { Column } from "./Column.js";
import { Text } from "./Text.js";
import { Icon } from "./Icon.js";
import { Container } from "./Container.js";
import { toREM } from "../utils/units.js";
import { PILL } from "../tools/index.js";
import { trapFocus } from "../utils/focusScope.js";

export const BottomSheet = (props = {}) => {
  const {
    content,
    title,
    actions = [],
    height = "auto",
    maxHeight = "80%",
    showDragHandle = true,
    closeOnOverlayClick = true,
    closeOnDragDown = true,
    showCloseButton = true,

    // Colors
    backgroundColor = colors.surface,
    overlayColor = "rgba(0, 0, 0, 0.5)",
    dragHandleColor = colors.border,
    headerTextColor = colors.text,
    headerBorderColor = colors.border,
    actionBorderColor = colors.border,

    // Borders and shadows
    borderRadius = 16,
    shadow = "0 -4px 12px rgba(0,0,0,0.1)",

    // Spacing. These are CSS shorthands the widget writes by hand, so each
    // number goes through `toREM` — a literal "16px" here would leave the sheet
    // frozen at one text size while its own type grew.
    headerPadding = `0 ${toREM(16)} ${toREM(8)} ${toREM(16)}`,
    contentPadding = `0 ${toREM(16)}`,
    actionPadding = `${toREM(12)} ${toREM(16)}`,
    dragHandlePadding = `${toREM(16)} 0 ${toREM(8)} 0`,
    dragHandleWidth = 40,
    dragHandleHeight = 4,

    // Animation
    animationDuration = 300,

    // Z-index
    zIndex = 9999,
    overlayZIndex = 9998,

    // Callbacks
    onOpen,
    onClose,
  } = props;

  let isOpen = false;
  let overlay = null;
  // Pending "hide after the close animation" timer, so it can be cancelled.
  let closeTimer = null;
  let sheetContainer = null;
  // What `trapFocus` hands back while the sheet is open (see Modal.js for the
  // whole argument): Tab stays inside the panel and focus goes home on close.
  // The release is idempotent, so close and unmount can both call it.
  let releaseFocusScope = () => {};

  let startY = 0;
  let currentY = 0;
  // A drag only exists between mousedown/touchstart on the handle and its end.
  // Without this flag a plain mouse move was read as a drag from y=0: the sheet
  // slid down and faded out under the pointer, and the next click closed it.
  let dragging = false;

  // ✅ Overlay with onclick
  overlay = WidgetFactory({
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    backgroundColor: overlayColor,
    zIndex: overlayZIndex,
    // The scrim closes the sheet for a pointer and is nothing for a keyboard —
    // left to the engine, its `click` would become a full-viewport tab stop.
    role: "presentation",
    tabIndex: -1,
    // ...but it is also the panel's parent, and the engine's press feedback writes
    // `scale: 0.98` on whatever carries the handler: pressing the backdrop shrank the
    // whole layer, so the sheet dipped and grew a shadow-less frame for the length of
    // the press. A scrim is not a control — it presses nothing, it only dismisses.
    disableTransform: true,
    opacity: 0,
    visibility: "hidden",
    transition: `opacity ${animationDuration}ms ease, visibility ${animationDuration}ms ease`,
    onclick: (e) => {
      // Only close if the click was directly on the overlay, not on the sheet.
      if (e.target === e.currentTarget && closeOnOverlayClick) close();
    },
  });

  // ✅ Drag handle with stopPropagation
  const dragHandle = showDragHandle
    ? WidgetFactory({
        display: "flex",
        justifyContent: "center",
        padding: dragHandlePadding,
        cursor: "grab",
onclick: (e) => e.stopPropagation(), // ✅ Prevents the click from reaching the overlay
        child: WidgetFactory({
          width: dragHandleWidth,
          height: dragHandleHeight,
          backgroundColor: dragHandleColor,
          borderRadius: PILL,
        }),
      })
    : null;

  // Header
  const headerChildren = [];
  let titleElement = null;
  if (title) {
    titleElement = Text({
      text: title,
      size: 18,
      weight: "bold",
      color: headerTextColor,
      flex: 1,
    });
    headerChildren.push(titleElement);
  }
  if (showCloseButton) {
    // Both the name and the handler are props, not post-hoc assignments: `Icon`
    // decides whether it is decoration from the props it is handed, and the engine
    // only makes a control keyboard-operable when it can see the press while the
    // widget is built. Set after the fact, this close button was a mouse-only "×"
    // that a reader could not even find.
    const closeBtn = Icon({
      name: "close",
      size: 24,
      // 24 + 2 x 8 = 40 framework units: the same target floor every other
      // pressable control answers to, and it scales with the reader's font.
      paddingVertical: 8,
      paddingHorizontal: 8,
      color: colors.textSecondary,
      cursor: "pointer",
      onclick: () => close(),
      "aria-label": "Close sheet",
    });
    headerChildren.push(closeBtn);
  }

  let header =
    title || showCloseButton
      ? Row({
          alignItems: "center",
          justifyContent: "space-between",
          padding: headerPadding,
          borderBottom: title ? `1px solid ${headerBorderColor}` : "none",
          children: headerChildren,
        })
      : null;

  // Actions footer
  const actionsElement =
    actions.length > 0
      ? Row({
          alignItems: "center",
          justifyContent: "flex-end",
          flexShrink: 0,
          gap: 8,
          padding: actionPadding,
          borderTop: `1px solid ${actionBorderColor}`,
          marginTop: "auto",
          children: actions,
        })
      : null;

  // Content wrapper
  const contentWrapper = Container({
    flex: 1,
    overflow: "auto",
    padding: contentPadding,
    child: content,
  });

  // ✅ SheetContainer with stopPropagation
  sheetContainer = WidgetFactory({
    position: "fixed",
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: 12,
    backgroundColor: backgroundColor,
    borderRadius: `${toREM(borderRadius)} ${toREM(borderRadius)} 0 0`,
    boxShadow: shadow,
    transform: "translateY(100%)",
    transition: `transform ${animationDuration}ms ease`,
    maxHeight: maxHeight,
    height: height === "auto" ? "auto" : height,
    display: "flex",
    flexDirection: "column",
    zIndex: zIndex,
    overflow: "hidden",
    // onclick: (e) => e.stopPropagation(), // ✅ Prevents the click from reaching the overlay
  });

  // Body. `minHeight: 0` overrides the flex item's automatic minimum so the
  // body can shrink to the sheet's maxHeight cap and the inner content
  // wrapper scrolls — with `height:"auto"` (the default) the content was
  // clipped by the container's overflow instead of scrolling.
  const sheetBody = Column({
    height: "100%",
    minHeight: 0,
    gap: 12,
    children: [dragHandle, header, contentWrapper, actionsElement].filter(
      Boolean,
    ),
  });

  sheetContainer.setAttribute("role", "dialog");
  sheetContainer.setAttribute("aria-modal", "true");
  if (typeof title === "string" && title) {
    sheetContainer.setAttribute("aria-label", title);
  }

  sheetContainer.appendChild(sheetBody);
  overlay.appendChild(sheetContainer);
  document.body.appendChild(overlay);

  // The overlay lives in `document.body` and can be removed without `close()`
  // ever running (state rebuild, route change, plain removeChild of the host).
  // `_cleanup` is not called on that path, so release the document listener and
  // any pending animation timer through the lifecycle hook too.
  // Every drag listener `open()` may have armed, in one place: close,
  // destroy and unmount all have to release the same set or the document
  // keeps the sheet's closures for the page's lifetime.
  const removeDragListeners = () => {
    if (!dragHandle) return;
    dragging = false;
    dragHandle.removeEventListener("mousedown", onTouchStart);
    dragHandle.removeEventListener("mouseup", onTouchEnd);
    document.removeEventListener("mousemove", onTouchMove);
    document.removeEventListener("mouseup", onTouchEnd);
    dragHandle.removeEventListener("touchstart", onTouchStart);
    dragHandle.removeEventListener("touchmove", onTouchMove);
    dragHandle.removeEventListener("touchend", onTouchEnd);
  };

  overlay.onUnmount(() => {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    removeDragListeners();
    document.removeEventListener("keydown", handleKeyDown);
    releaseFocusScope();
  });

  // Drag handlers
  const onTouchStart = (e) => {
    // ✅ Prevent the drag event from propagating to the overlay
    e.stopPropagation();
    dragging = true;
    startY = e.touches ? e.touches[0].clientY : e.clientY;
    currentY = startY;
    sheetContainer.style.transition = "none";
    // A mouse drag leaves the handle behind, so it is tracked on the
    // document. Arming the pair here (and not in `open()`) is what keeps a
    // plain mouse move from being read as a drag: without a mousedown on the
    // handle there is nothing to move.
    if (!e.touches) {
      document.addEventListener("mousemove", onTouchMove);
      document.addEventListener("mouseup", onTouchEnd);
    }
  };

  const onTouchMove = (e) => {
    if (!dragging || !closeOnDragDown) return;
    e.preventDefault();
    const moveY = e.touches ? e.touches[0].clientY : e.clientY;
    const delta = moveY - startY;
    if (delta > 0) {
      currentY = moveY;
      sheetContainer.style.transform = `translateY(${delta}px)`;
      const opacity = 1 - delta / sheetContainer.offsetHeight;
      overlay.style.opacity = Math.max(0, Math.min(1, opacity));
    }
  };

  const onTouchEnd = (e) => {
    if (!dragging) return;
    dragging = false;
    e.stopPropagation();
    // The mouseup that ends a drag reaches this handler twice (handle,
    // then document). The second call must not resurrect a sheet the
    // first one just closed by snapping it back to translateY(0).
    if (!isOpen) {
      document.removeEventListener("mousemove", onTouchMove);
      document.removeEventListener("mouseup", onTouchEnd);
      return;
    }
    document.removeEventListener("mousemove", onTouchMove);
    document.removeEventListener("mouseup", onTouchEnd);
    sheetContainer.style.transition = `transform ${animationDuration}ms ease`;
    const delta = currentY - startY;
    if (delta > 100) {
      close();
    } else {
      sheetContainer.style.transform = "translateY(0)";
      overlay.style.opacity = "1";
    }
    startY = 0;
    currentY = 0;
  };

  const open = () => {
    if (isOpen) return;
    isOpen = true;
    // Cancel any pending hide from a close that is still animating out.
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    overlay.style.visibility = "visible";
    overlay.style.opacity = "1";
    sheetContainer.style.transform = "translateY(0)";
    if (onOpen) onOpen();
    document.addEventListener("keydown", handleKeyDown);
    releaseFocusScope = trapFocus(sheetContainer);

    if (closeOnDragDown && dragHandle) {
      dragHandle.addEventListener("mousedown", onTouchStart);
      dragHandle.addEventListener("mouseup", onTouchEnd);
      // The document mousemove/mouseup pair is armed by onTouchStart on
      // mousedown, never here: armed at open time, a plain mouse move was a
      // drag from y=0 and closed the sheet under the pointer.
      dragHandle.addEventListener("touchstart", onTouchStart);
      dragHandle.addEventListener("touchmove", onTouchMove);
      dragHandle.addEventListener("touchend", onTouchEnd);
    }
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    sheetContainer.style.transform = "translateY(100%)";
    overlay.style.opacity = "0";
    // Keep the id: `open()` clears it, otherwise reopening within the animation
    // window lets a stale timer hide an OPEN sheet (invisible but isOpen true).
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      closeTimer = null;
      overlay.style.visibility = "hidden";
    }, animationDuration);
    releaseFocusScope();
    if (onClose) onClose();
    document.removeEventListener("keydown", handleKeyDown);

    if (closeOnDragDown) removeDragListeners();
  };

  const toggle = () => {
    if (isOpen) close();
    else open();
  };

  const destroy = () => {
    // Same teardown as close() plus the pending hide: a destroyed-while-open
    // sheet used to leave its document drag listeners (and timer) behind.
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    removeDragListeners();
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    releaseFocusScope();
    document.removeEventListener("keydown", handleKeyDown);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape" && isOpen) close();
  };

  // Parity with Modal: the sheet's content and title can be replaced after
  // construction instead of only through a rebuild.
  const updateContent = (newContent) => {
    contentWrapper.replaceChildren();
    if (newContent instanceof HTMLElement) {
      contentWrapper.appendChild(newContent);
    } else if (typeof newContent === "string") {
      contentWrapper.appendChild(Text({ text: newContent, size: 14, color: colors.text }));
    }
  };

  const updateTitle = (newTitle) => {
    if (titleElement) {
      titleElement.textContent = newTitle ?? "";
      // Keep the dialog's accessible name in step with the visible title.
      if (typeof newTitle === "string" && newTitle) sheetContainer.setAttribute("aria-label", newTitle);
      else sheetContainer.removeAttribute("aria-label");
      return;
    }
    if (typeof newTitle !== "string" || !newTitle) return;
    titleElement = Text({
      text: newTitle,
      size: 18,
      weight: "bold",
      color: headerTextColor,
      flex: 1,
    });
    if (header) {
      header.insertBefore(titleElement, header.firstChild);
    } else {
      header = Row({
        alignItems: "center",
        justifyContent: "space-between",
        padding: headerPadding,
        borderBottom: `1px solid ${headerBorderColor}`,
        children: [titleElement],
      });
      sheetBody.insertBefore(header, contentWrapper);
    }
  };

  const bottomSheet = { open, close, toggle, destroy, updateContent, updateTitle, getElement: () => overlay };
  return bottomSheet;
};

export default BottomSheet;
