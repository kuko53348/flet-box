/**
 * @file Carousel.js
 * @description Swipeable carousel of slides with navigation controls.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Icon } from "./Icon.js";
import { colors } from "../utils/themes.js";

import { toREM } from "../utils/units.js";
import { composeUpdate } from "../utils/composeUpdate.js";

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
    onIndexChange,
    onPress,

    // Dot customization
    dotColor = colors.gray300,
    dotActiveColor = colors.primary,
    dotSize = 8,
    dotActiveSize = 20,

    // Button customization
    buttonBgColor = colors.surface,
    buttonIconColor = colors.secondary,
    buttonSize = 36,
    buttonIconSize = 24,
    buttonTop = "46%",

    ...rest
  } = props;

  // An empty carousel is nothing to show: the documented contract is `null`,
  // not an invisible box that still takes layout space.
  if (!items.length) return null;

  let currentItems = [...items];
  let autoPlayOn = Boolean(autoPlay);
  let intervalMs = interval;
  let arrowsOn = Boolean(showArrows);
  let dotsOn = Boolean(showDots);
  let infiniteOn = Boolean(infinite);
  let indexChangeHandler = onIndexChange;
  let pressHandler = onPress;

  let currentIndex = 0;
  let autoPlayInterval = null;
  let transitionTimer = null;
  let isTransitioning = false;
  let trackRef = null;
  let dotsContainerRef = null;

  const updatePosition = (animate = true) => {
    if (!trackRef) return;
    trackRef.style.transition = animate ? "transform 0.3s ease-in-out" : "none";
    trackRef.style.transform = `translateX(-${currentIndex * (100 / currentItems.length)}%)`;
  };

  const updateDots = () => {
    if (!dotsContainerRef) return;
    const dots = dotsContainerRef.children;
    for (let i = 0; i < dots.length; i++) {
      const dot = dots[i];
      if (i === currentIndex) {
        dot.style.backgroundColor = dotActiveColor;
        dot.style.width =
          typeof dotActiveSize === "number"
            ? toREM(dotActiveSize)
            : dotActiveSize;
      } else {
        dot.style.backgroundColor = dotColor;
        dot.style.width =
          toREM(dotSize);
      }
    }
  };

  const fireIndexChange = () => {
    const cb = indexChangeHandler || pressHandler;
    if (cb) cb(currentIndex);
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

    if (wrapping) {
      isTransitioning = false;
    } else {
      transitionTimer = setTimeout(() => {
        transitionTimer = null;
        isTransitioning = false;
      }, 350);
    }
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

    if (wrapping) {
      isTransitioning = false;
    } else {
      transitionTimer = setTimeout(() => {
        transitionTimer = null;
        isTransitioning = false;
      }, 350);
    }
    fireIndexChange();
  };

  const goTo = (index) => {
    if (isTransitioning) return;
    if (index < 0 || index >= currentItems.length) return;
    isTransitioning = true;
    currentIndex = index;
    updatePosition(true);
    updateDots();
    transitionTimer = setTimeout(() => {
      transitionTimer = null;
      isTransitioning = false;
    }, 350);
    fireIndexChange();
  };

  const startAutoPlay = () => {
    if (!autoPlayOn || currentItems.length <= 1) return;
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
    return WidgetFactory({
      position: "absolute",
      left: isLeft ? "10px" : "auto",
      right: isLeft ? "auto" : "10px",
      top: buttonTop,
      cursor: "pointer",
      backgroundColor: buttonBgColor,
      borderRadius: "50%",
      width: toREM(buttonSize),
      height: toREM(buttonSize),
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 10,
      child: Icon({
        name: iconName,
        size: buttonIconSize,
        color: buttonIconColor,
      }),
      onclick: onClick,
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
    ...rest,
  });

  // Track, arrows and dots are rebuilt as one piece whenever the items or
  // the chrome visibility change live.
  const rebuildSlides = () => {
    container.replaceChildren();
    dotsContainerRef = null;

    const track = WidgetFactory({
      display: "flex",
      transition: "transform 0.3s ease-in-out",
      height: "100%",
      width: `${currentItems.length * 100}%`,
    });
    trackRef = track;

    currentItems.forEach((item) => {
      const slide = WidgetFactory({
        width: `${100 / currentItems.length}%`,
        height: "100%",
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

      track.appendChild(slide);
    });

    container.appendChild(track);

    if (arrowsOn && currentItems.length > 1) {
      container.appendChild(createArrow("left", "chevron_left", prev));
      container.appendChild(createArrow("right", "chevron_right", next));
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
        const dot = WidgetFactory({
          width:
            index === currentIndex
              ? typeof dotActiveSize === "number"
                ? toREM(dotActiveSize)
                : dotActiveSize
              : typeof dotSize === "number"
                ? toREM(dotSize)
                : dotSize,
          height: toREM(dotSize),
          borderRadius: "4px",
          backgroundColor: index === currentIndex ? dotActiveColor : dotColor,
          cursor: "pointer",
          transition: "all 0.2s",
          onclick: () => goTo(index),
        });
        dotsContainer.appendChild(dot);
      });

      container.appendChild(dotsContainer);
    }

    updatePosition(false);
    updateDots();
  };
  rebuildSlides();

  composeUpdate(
    container,
    ["items", "onIndexChange", "onPress", "autoPlay", "interval", "infinite", "showArrows", "showDots"],
    (nextProps) => {
      if (nextProps.onIndexChange !== undefined) indexChangeHandler = nextProps.onIndexChange;
      if (nextProps.onPress !== undefined) pressHandler = nextProps.onPress;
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
      if (rebuild) rebuildSlides();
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
  container.onMount(() => {
    startAutoPlay();
    container.addEventListener("mouseenter", stopAutoPlay);
    container.addEventListener("mouseleave", startAutoPlay);
  });

  // Public methods
  container.next = next;
  container.prev = prev;
  container.goTo = goTo;
  container.getCurrentIndex = () => currentIndex;

  // Cleanup
  container.onUnmount(() => {
    stopAutoPlay();
    if (transitionTimer !== null) {
      clearTimeout(transitionTimer);
      transitionTimer = null;
    }
    isTransitioning = false;
    // Remove hover listeners regardless of whether onMount ran
    container.removeEventListener("mouseenter", stopAutoPlay);
    container.removeEventListener("mouseleave", startAutoPlay);
  });

  return container;
};

export default Carousel;
