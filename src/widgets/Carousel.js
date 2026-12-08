/**
 * @file Carousel.js
 * @description Swipeable carousel of slides with navigation controls.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Icon } from "./Icon.js";
import { colors } from "../utils/themes.js";

import { toREM } from "../utils/units.js";

export const Carousel = (props = {}) => {
  const {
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

  let currentIndex = 0;
  let autoPlayInterval = null;
  let transitionTimer = null;
  let isTransitioning = false;
  let trackRef = null;
  let dotsContainerRef = null;

  const updatePosition = (animate = true) => {
    if (!trackRef) return;
    trackRef.style.transition = animate ? "transform 0.3s ease-in-out" : "none";
    trackRef.style.transform = `translateX(-${currentIndex * (100 / items.length)}%)`;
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

  const next = () => {
    if (isTransitioning) return;
    isTransitioning = true;

    let newIndex = currentIndex + 1;
    const wrapping = newIndex >= items.length;
    if (wrapping) {
      if (infinite) newIndex = 0;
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
    const cb = onIndexChange || onPress;
    if (cb) cb(currentIndex);
  };

  const prev = () => {
    if (isTransitioning) return;
    isTransitioning = true;

    let newIndex = currentIndex - 1;
    const wrapping = newIndex < 0;
    if (wrapping) {
      if (infinite) newIndex = items.length - 1;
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
    const cb = onIndexChange || onPress;
    if (cb) cb(currentIndex);
  };

  const goTo = (index) => {
    if (isTransitioning) return;
    if (index < 0 || index >= items.length) return;
    isTransitioning = true;
    currentIndex = index;
    updatePosition(true);
    updateDots();
    transitionTimer = setTimeout(() => {
      transitionTimer = null;
      isTransitioning = false;
    }, 350);
    const cb = onIndexChange || onPress;
    if (cb) cb(currentIndex);
  };

  const startAutoPlay = () => {
    if (!autoPlay || items.length <= 1) return;
    if (autoPlayInterval) clearInterval(autoPlayInterval);
    autoPlayInterval = setInterval(next, interval);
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

  // Track container
  const track = WidgetFactory({
    display: "flex",
    transition: "transform 0.3s ease-in-out",
    height: "100%",
    width: `${items.length * 100}%`,
  });
  trackRef = track;

  // Createste slides
  items.forEach((item) => {
    const slide = WidgetFactory({
      width: `${100 / items.length}%`,
      height: "100%",
      flexShrink: 0,
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      overflow: "hidden",
    });

    if (item instanceof HTMLElement) {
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

  // Navigation arrows
  if (showArrows && items.length > 1) {
    const prevArrow = createArrow("left", "chevron_left", prev);
    const nextArrow = createArrow("right", "chevron_right", next);
    container.appendChild(prevArrow);
    container.appendChild(nextArrow);
  }

  // Dots indicators
  if (showDots && items.length > 1) {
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

    items.forEach((_, index) => {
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

  // Initialize position
  updatePosition(false);
  updateDots();

  // Autoplay setup — start from onMount, not from construction.
  // If the widget is built but never inserted into the DOM, setInterval would
  // run forever because lifecycle's orphan-prune never fires unmount on a node
  // that was never mounted. Hover listeners must follow the same path.
  if (autoPlay) {
    container.onMount(() => {
      startAutoPlay();
      container.addEventListener("mouseenter", stopAutoPlay);
      container.addEventListener("mouseleave", startAutoPlay);
    });
  }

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
