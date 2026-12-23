/**
 * @file Carousel.js
 * @description Swipeable carousel of slides with navigation controls.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Icon } from "./Icon.js";
import { colors } from "../utils/themes.js";

import { toREM } from "../utils/units.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { afterTransition } from "../helpers/afterTransition.js";
import { onMotionModeChange, prefersReducedMotion } from "../animations/motion.js";

export const Carousel = (props = {}) => {
  let {
    items = [],
    autoPlay = false,
    interval = 3000,
    showArrows = true,
    showDots = true,
    infinite = true,
    height = 300,
    width = "100%",
    borderRadius = 12,
    // How much of the viewport one slide takes, and whether the first/last
    // slide is centred instead of flush with the edge.
    viewportFraction = 1,
    padEnds = true,
    // Horizontal pages by default; vertical stacks them.
    orientation = "horizontal",
    // Mirror the visual order and the spatial gestures.
    reverse = false,
    onIndexChange,
    // The slide to show; update({ index }) jumps.
    index,
    // `onPress` is a common prop (a press on the widget): it stays in `rest`
    // and reaches the engine. It used to double as the index callback.

    // Dot customization
    dotColor = colors.gray300,
    dotActiveColor = colors.primary,
    dotSize = 8,
    dotActiveSize = 20,

    // Button customization
    buttonBgColor = colors.surface,
    buttonIconColor = colors.secondary,
    buttonSize = 40,
    buttonIconSize = 24,
    buttonTop = "46%",

    ...rest
  } = props;

  // An empty carousel is nothing to show: the documented contract is `null`,
  // not an invisible box that still takes layout space.
  if (!items.length) return null;

  let currentItems = [...items];
  let fraction = Math.min(Math.max(Number(viewportFraction) || 1, 0.05), 1);
  let padEndsOn = padEnds !== false;
  let horizontalOn = orientation !== "vertical";
  let reverseOn = Boolean(reverse);
  let autoPlayOn = Boolean(autoPlay);
  let intervalMs = interval;
  let arrowsOn = Boolean(showArrows);
  let dotsOn = Boolean(showDots);
  let infiniteOn = Boolean(infinite);
  let indexChangeHandler = onIndexChange;

  let currentIndex = Math.min(
    Math.max(Number(index) || 0, 0),
    Math.max(0, currentItems.length - 1),
  );
  let autoPlayInterval = null;
  let cancelSettle = null;
  let isTransitioning = false;
  let trackRef = null;
  let dotsContainerRef = null;

  const updatePosition = (animate = true) => {
    if (!trackRef) return;
    // Reduced motion: jump to the slide instead of sweeping to it.
    const moving = animate && !prefersReducedMotion();
    trackRef.style.transition = moving ? "transform 0.3s ease-in-out" : "none";
    // The pad half-slide is what centres a peeking first/last slide.
    const pad = padEndsOn ? (1 - fraction) / 2 : 0;
    const visualIndex = reverseOn ? currentItems.length - 1 - currentIndex : currentIndex;
    const offset = (visualIndex - pad) * (100 / currentItems.length);
    trackRef.style.transform = horizontalOn
      ? `translateX(-${offset}%)`
      : `translateY(-${offset}%)`;
  };

  // The slide has arrived when its own transition says so, not after a
  // hardcoded 350 ms that a reduced-motion or restyled track no longer matches.
  const settleAfterTransition = () => {
    if (cancelSettle) cancelSettle();
    cancelSettle = trackRef
      ? afterTransition(trackRef, () => {
        cancelSettle = null;
        isTransitioning = false;
      })
      : null;
  };

  const updateDots = () => {
    if (!dotsContainerRef) return;
    const dots = dotsContainerRef.children;
    for (let i = 0; i < dots.length; i++) {
      const dot = dots[i];
      if (i === currentIndex) {
        dot.setAttribute("aria-current", "true");
        dot.style.backgroundColor = dotActiveColor;
        dot.style.width =
          typeof dotActiveSize === "number"
            ? toREM(dotActiveSize)
            : dotActiveSize;
      } else {
        dot.removeAttribute("aria-current");
        dot.style.backgroundColor = dotColor;
        dot.style.width =
          toREM(dotSize);
      }
    }
  };

  const fireIndexChange = () => {
    // Only the index callback hears an index change: `onPress` is a press on
    // the widget and was being handed a number it never asked for.
    if (indexChangeHandler) indexChangeHandler(currentIndex);
  };

  const next = () => {
    if (isTransitioning) return;
    isTransitioning = true;

    let newIndex = currentIndex + 1;
    const wrapping = newIndex >= currentItems.length;
    if (wrapping) {
      if (infiniteOn) newIndex = 0;
      else {
        isTransitioning = false;
        return;
      }
    }

    currentIndex = newIndex;
    // Wrapping jumps without sweeping backwards through every slide.
    updatePosition(!wrapping);
    updateDots();

    if (wrapping) isTransitioning = false;
    else settleAfterTransition();
    fireIndexChange();
  };

  const prev = () => {
    if (isTransitioning) return;
    isTransitioning = true;

    let newIndex = currentIndex - 1;
    const wrapping = newIndex < 0;
    if (wrapping) {
      if (infiniteOn) newIndex = currentItems.length - 1;
      else {
        isTransitioning = false;
        return;
      }
    }

    currentIndex = newIndex;
    updatePosition(!wrapping);
    updateDots();

    if (wrapping) isTransitioning = false;
    else settleAfterTransition();
    fireIndexChange();
  };

  const goTo = (index) => {
    if (isTransitioning) return;
    if (index < 0 || index >= currentItems.length) return;
    isTransitioning = true;
    currentIndex = index;
    updatePosition(true);
    updateDots();
    settleAfterTransition();
    fireIndexChange();
  };

  const startAutoPlay = () => {
    if (!autoPlayOn || currentItems.length <= 1) return;
    // Automatic movement is motion too: a reader who asked for less should
    // not have slides moving under them.
    if (prefersReducedMotion()) return;
    if (autoPlayInterval) clearInterval(autoPlayInterval);
    autoPlayInterval = setInterval(next, intervalMs);
  };

  const stopAutoPlay = () => {
    if (autoPlayInterval) {
      clearInterval(autoPlayInterval);
      autoPlayInterval = null;
    }
  };

  const createArrow = (position, iconName, onClick) => {
    const isLeft = position === "left";
    const isVerticalArrow = position === "top" || position === "bottom";
    return WidgetFactory({
      position: "absolute",
      ...(isVerticalArrow
        ? {
            left: "50%",
            transform: "translateX(-50%)",
            top: position === "top" ? "10px" : "auto",
            bottom: position === "top" ? "auto" : "10px",
          }
        : {
            left: isLeft ? "10px" : "auto",
            right: isLeft ? "auto" : "10px",
            top: buttonTop,
          }),
      cursor: "pointer",
      backgroundColor: buttonBgColor,
      borderRadius: "50%",
      width: toREM(buttonSize),
      height: toREM(buttonSize),
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 10,
      "aria-label": isLeft ? "Diapositiva anterior" : "Siguiente diapositiva",
      child: Icon({
        name: iconName,
        size: buttonIconSize,
        color: buttonIconColor,
      }),
      // The engine's press prop, not a bare onclick: it gets the role, the Tab
      // stop and Enter/Space for free.
      onPress: onClick,
    });
  };

  // Main container
  const container = WidgetFactory({
    widgetName: "Carousel",
    position: "relative",
    width: toREM(width),
    height: toREM(height),
    overflow: "hidden",
    borderRadius:
      toREM(borderRadius),
    // A carousel is a region a keyboard can reach and move through.
    tabIndex: 0,
    role: "region",
    "aria-roledescription": "carousel",
    ...rest,
  });

  // The keyboard is the one way to move it that no pointer can do by accident.
  const handleKeyDown = (event) => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      if (reverseOn) prev();
      else next();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      if (reverseOn) next();
      else prev();
    }
  };

  // Track, arrows and dots are rebuilt as one piece whenever the items or
  // the chrome visibility change live.
  const rebuildSlides = () => {
    container.replaceChildren();
    dotsContainerRef = null;

    const track = WidgetFactory({
      display: "flex",
      flexDirection: horizontalOn ? "row" : "column",
      transition: "transform 0.3s ease-in-out",
      height: horizontalOn ? "100%" : `${currentItems.length * 100}%`,
      width: horizontalOn ? `${currentItems.length * 100}%` : "100%",
      // While it turns by itself, announcing every slide is noise; stopped, it
      // is the only way a screen reader hears that the slide changed.
      "aria-live": autoPlayOn ? "off" : "polite",
      // A horizontal drag belongs to the carousel; vertical scrolling still
      // belongs to the page.
      touchAction: horizontalOn ? "pan-y" : "pan-x",
    });
    trackRef = track;
    track.setAttribute("data-fb-carousel-track", "");

    // Swipe: the header has always said "swipeable", but only the arrows
    // moved it. A drag past the threshold is one slide in that direction.
    let swipeStart = null;
    track.addEventListener("pointerdown", (event) => {
      swipeStart = { x: event.clientX, y: event.clientY };
    });
    track.addEventListener("pointerup", (event) => {
      if (!swipeStart) return;
      const delta = horizontalOn
        ? event.clientX - swipeStart.x
        : event.clientY - swipeStart.y;
      swipeStart = null;
      if (Math.abs(delta) < 40) return;
      const forward = reverseOn ? delta > 0 : delta < 0;
      if (forward) next();
      else prev();
    });
    track.addEventListener("pointercancel", () => {
      swipeStart = null;
    });

    const slides = [];
    currentItems.forEach((item, index) => {
      const slide = WidgetFactory({
        role: "group",
        "aria-roledescription": "slide",
        "aria-label": `${index + 1} de ${currentItems.length}`,
        width: horizontalOn ? `${(100 / currentItems.length) * fraction}%` : "100%",
        height: horizontalOn ? "100%" : `${(100 / currentItems.length) * fraction}%`,
        flexShrink: 0,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        overflow: "hidden",
      });

      if (item instanceof HTMLElement) {
        // A slide is the whole frame: the item fills it instead of sitting
        // at its own size (a dropped 200px image) in the middle. Media
        // crops to cover so filling never distorts.
        item.style.width = "100%";
        item.style.height = "100%";
        if (
          item.tagName === "IMG" ||
          item.tagName === "VIDEO" ||
          item.tagName === "IFRAME"
        ) {
          item.style.objectFit = "cover";
        }
        slide.appendChild(item);
      } else if (typeof item === "string") {
        const img = document.createElement("img");
        img.src = item;
        img.style.width = "100%";
        img.style.height = "100%";
        img.style.objectFit = "cover";
        img.onerror = () => {
          console.error("Image not loaded:", item);
        };
        slide.appendChild(img);
      } else if (item && typeof item === "object" && item.src) {
        const img = document.createElement("img");
        img.src = item.src;
        img.alt = item.alt || "";
        img.style.width = "100%";
        img.style.height = "100%";
        img.style.objectFit = "cover";
        slide.appendChild(img);
      }

      slides.push(slide);
    });
    (reverseOn ? slides.slice().reverse() : slides).forEach((slide) => track.appendChild(slide));

    container.appendChild(track);

    if (arrowsOn && currentItems.length > 1) {
      if (horizontalOn) {
        container.appendChild(createArrow("left", "chevron_left", reverseOn ? next : prev));
        container.appendChild(createArrow("right", "chevron_right", reverseOn ? prev : next));
      } else {
        container.appendChild(createArrow("top", "keyboard_arrow_up", reverseOn ? next : prev));
        container.appendChild(createArrow("bottom", "keyboard_arrow_down", reverseOn ? prev : next));
      }
    }

    if (dotsOn && currentItems.length > 1) {
      const dotsContainer = WidgetFactory({
        position: "absolute",
        bottom: "15px",
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        gap: "8px",
        zIndex: 10,
      });
      dotsContainerRef = dotsContainer;

      currentItems.forEach((_, index) => {
        const active = index === currentIndex;
        // The visible dot stays small; the press target is a 40x40 hit area
        // so the dots meet the touch-target floor without changing the look.
        const visual = WidgetFactory({
          width:
            active
              ? typeof dotActiveSize === "number"
                ? toREM(dotActiveSize)
                : dotActiveSize
              : typeof dotSize === "number"
                ? toREM(dotSize)
                : dotSize,
          height: toREM(dotSize),
          borderRadius: "4px",
          backgroundColor: active ? dotActiveColor : dotColor,
          transition: "all 0.2s",
        });
        const hit = WidgetFactory({
          width: "40px",
          height: "40px",
          flex: "0 0 40px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          "aria-label": `Ir a la diapositiva ${index + 1}`,
          ...(active ? { "aria-current": "true" } : null),
          onPress: () => goTo(index),
          child: visual,
        });
        dotsContainer.appendChild(hit);
      });

      container.appendChild(dotsContainer);
    }

    updatePosition(false);
    updateDots();
  };
  rebuildSlides();

  composeUpdate(
    container,
    ["items", "onIndexChange", "index", "autoPlay", "interval", "infinite", "showArrows", "showDots", "viewportFraction", "padEnds", "orientation", "reverse"],
    (nextProps) => {
      if (nextProps.onIndexChange !== undefined) indexChangeHandler = nextProps.onIndexChange;
      if (nextProps.infinite !== undefined) infiniteOn = Boolean(nextProps.infinite);
      let rebuild = false;
      if (nextProps.items !== undefined) {
        currentItems = Array.isArray(nextProps.items) ? [...nextProps.items] : [];
        currentIndex = Math.min(currentIndex, Math.max(0, currentItems.length - 1));
        rebuild = true;
      }
      if (nextProps.showArrows !== undefined) {
        arrowsOn = Boolean(nextProps.showArrows);
        rebuild = true;
      }
      if (nextProps.showDots !== undefined) {
        dotsOn = Boolean(nextProps.showDots);
        rebuild = true;
      }
      if (nextProps.viewportFraction !== undefined) {
        fraction = Math.min(Math.max(Number(nextProps.viewportFraction) || 1, 0.05), 1);
        rebuild = true;
      }
      if (nextProps.padEnds !== undefined) {
        padEndsOn = nextProps.padEnds !== false;
        rebuild = true;
      }
      if (nextProps.orientation !== undefined) {
        horizontalOn = nextProps.orientation !== "vertical";
        rebuild = true;
      }
      if (nextProps.reverse !== undefined) {
        reverseOn = Boolean(nextProps.reverse);
        rebuild = true;
      }
      if (rebuild) rebuildSlides();
      if (nextProps.index !== undefined) {
        const wanted = Math.min(
          Math.max(Number(nextProps.index) || 0, 0),
          Math.max(0, currentItems.length - 1),
        );
        if (wanted !== currentIndex) goTo(wanted);
      }
      if (nextProps.autoPlay !== undefined) autoPlayOn = Boolean(nextProps.autoPlay);
      if (nextProps.interval !== undefined) intervalMs = nextProps.interval;
      if (nextProps.autoPlay !== undefined || nextProps.interval !== undefined || rebuild) {
        stopAutoPlay();
        if (container.isConnected) startAutoPlay();
      }
    },
  );

  // Autoplay setup — start from onMount, not from construction.
  // If the widget is built but never inserted into the DOM, setInterval would
  // run forever because lifecycle's orphan-prune never fires unmount on a node
  // that was never mounted. Hover listeners must follow the same path.
  let unsubscribeMotion = null;
  container.onMount(() => {
    startAutoPlay();
    const onVisibility = () => (document.hidden ? stopAutoPlay() : startAutoPlay());
    document.addEventListener("visibilitychange", onVisibility);
    container.addEventListener("mouseenter", stopAutoPlay);
    container.addEventListener("mouseleave", startAutoPlay);
    // Hovering is not the only reason to stop: a keyboard user focused inside
    // the carousel is reading it, and slides must not move under them.
    container.addEventListener("focusin", stopAutoPlay);
    container.addEventListener("focusout", startAutoPlay);
    container.addEventListener("keydown", handleKeyDown);
    unsubscribeMotion = onMotionModeChange(() => {
      stopAutoPlay();
      startAutoPlay();
    });
  });

  // Public methods
  container.next = next;
  container.prev = prev;
  container.goTo = goTo;
  container.getCurrentIndex = () => currentIndex;

  // Cleanup
  container.onUnmount(() => {
    stopAutoPlay();
    if (cancelSettle) {
      cancelSettle();
      cancelSettle = null;
    }
    if (unsubscribeMotion) {
      unsubscribeMotion();
      unsubscribeMotion = null;
    }
    isTransitioning = false;
    // Remove the listeners regardless of whether onMount ran
    document.removeEventListener("visibilitychange", onVisibility);
    container.removeEventListener("mouseenter", stopAutoPlay);
    container.removeEventListener("mouseleave", startAutoPlay);
    container.removeEventListener("focusin", stopAutoPlay);
    container.removeEventListener("focusout", startAutoPlay);
    container.removeEventListener("keydown", handleKeyDown);
  });

  return container;
};

export default Carousel;
