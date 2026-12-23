// navigations/Tabs.js
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { Container } from "../widgets/Container.js";
import { Column } from "../widgets/Column.js";
import { Row } from "../widgets/Row.js";
import { Text } from "../widgets/Text.js";
import { Icon } from "../widgets/Icon.js";
import { toREM } from "../utils/units.js";
import { watchResize } from "../utils/resizeWatcher.js";
import { PILL } from "../tools/index.js";

/**
 * @typedef {Object} TabDefinition
 * @property {string} label - Display text for the tab.
 * @property {string} [title] - Alias for label.
 * @property {string} [icon] - Material Icon name shown alongside the label.
 * @property {number|string} [badge] - Badge value shown in a small chip on the tab.
 */

/**
 * @typedef {Object} TabsProps
 * @property {Array<string|TabDefinition>} [tabs=[]] - Tab definitions. A plain string is treated as the label.
 * @property {HTMLElement[]} [children=[]] - Content panels, one per tab (matched by index).
 * @property {number} [activeIndex=0] - Initially active tab index.
 * @property {Function} [onChange] - Called with the new index whenever the active tab changes.
 * @property {"underline"|"filled"|"pills"|"slider"} [variant="underline"] - Visual style of the tab bar.
 * @property {"small"|"medium"|"large"} [size="medium"] - Size preset controlling padding, font size, and height.
 * @property {string} [color] - Accent color (indicator, active icon).
 * @property {string} [textColor] - Label color for inactive tabs.
 * @property {string} [activeTextColor] - Label color for the active tab.
 * @property {string} [bgColor] - Background fill of the tab bar (slider/filled variants).
 * @property {string} [buttonColor] - Slider thumb color (slider variant).
 * @property {"left"|"center"|"right"} [alignment="left"] - Where the bar sits when `fullWidth` is false: left, centered or right. A full-width bar fills the row, so alignment has no visible effect there.
 * @property {boolean} [fullWidth=true] - Whether tabs stretch to fill the available width.
 * @property {boolean} [showDivider=true] - Whether to show a bottom border on the underline variant.
 * @property {string} [dividerColor] - Color of the underline divider.
 * @property {boolean} [showIcon=false] - Whether to render the tab's icon.
 * @property {"left"|"right"} [iconPosition="left"] - Position of the icon relative to the label.
 * @property {number} [iconSize=18] - Icon size in pixels.
 * @property {Array<number|string>} [badges=[]] - Badge values indexed by tab position; overrides tab-level badge.
 */

/**
 * Tabs renders a horizontal tab bar with associated content panels.
 *
 * Four visual variants are supported:
 * - `underline` — a moving underline indicator below the active tab.
 * - `filled` — tabs on a solid background, active tab visually distinct.
 * - `pills` — rounded pill-shaped tab buttons.
 * - `slider` — an animated filled thumb that slides under the active tab.
 *
 * The active tab tracks a `currentIndex` state internally. The bar is a
 * `tablist` of `tab`s that control a `tabpanel`: the bar is one stop on the Tab
 * path (roving `tabIndex`) and the arrow keys, Home and End move between the
 * tabs and activate what they land on. Enter and Space press the tab through
 * the engine's own keyboard handler.
 *
 * A ResizeObserver and a window resize listener keep the slider thumb
 * position correct when the tab bar dimensions change.
 *
 * @param {TabsProps} props
 * @returns {HTMLElement} The tabs container element, augmented with:
 *   - `activeIndex` (getter/setter) — read or set the active tab index.
 *   - `setActiveTab(index: number)` — alias for the setter.
 */
let tabsIdSeed = 0;

export const Tabs = (props = {}) => {
  const {
    tabs = [],
    children = [],
    activeIndex = 0,
    // How long the indicator takes to slide to the active tab.
    animationDuration = 300,
    // Thickness of the underline indicator, in framework units.
    indicatorWeight = 2,
    // Long strips scroll instead of squeezing every tab.
    scrollable = true,
    onChange,
    variant = "underline",
    size = "medium",
    color = colors.primary,
    textColor = colors.textSecondary,
    // `background` made the active label the page color, so it vanished on a
    // transparent tab bar (2.4:1 in light, 1.3:1 in dark). Resolved per variant
    // below: the slider sits on a secondary thumb and needs the ink color.
    activeTextColor,
    bgColor = colors.gray100,
    // The thumb carries the accent, and its label is the ink color in both
    // themes. `secondary` missed AA on the light thumb (4.23:1); primary is
    // 6.65:1 with ink, 6.68:1 in dark.
    buttonColor = color,
    alignment = "left",
    fullWidth = true,
    showDivider = true,
    dividerColor = colors.border,
    showIcon = false,
    iconPosition = "left",
    iconSize = 18,
    badges = [],
    ...rest
  } = props;

  let currentIndex = Math.min(Math.max(0, activeIndex | 0), Math.max(0, tabs.length - 1));
  let indicatorMs = Math.max(0, Number(animationDuration) || 0);
  let weight = indicatorWeight;
  let scrollableProp = scrollable;
  let scrollableOn = Boolean(scrollable);
  const indicatorTransition = () =>
    indicatorMs > 0
      ? "transform " + indicatorMs + "ms ease, width " + indicatorMs + "ms ease"
      : "none";
  let activeIndicator = null;
  let tabsWrapperRef = null;
  let tabButtonsRef = [];

  // A tab and its panel point at each other (`aria-controls` one way,
  // `aria-labelledby` back), so both need ids. Derived from the caller's `id`
  // when there is one, so a re-render keeps the pairing instead of moving it.
  const baseId =
    typeof rest.id === "string" && rest.id
      ? rest.id
      : `fletbox-tabs-${++tabsIdSeed}`;
  const panelId = `${baseId}-panel`;
  const tabId = (idx) => `${baseId}-tab-${idx}`;

  // Size preset lookup — controls padding, font size, icon size, content
  // padding, and minimum height in a single prop for consistent scaling.
  const sizes = {
    small: { p: "6px 12px", f: 12, g: 4, i: 14, cp: 12, h: 32 },
    medium: { p: "8px 16px", f: 14, g: 8, i: 18, cp: 16, h: 40 },
    large: { p: "12px 20px", f: 16, g: 10, i: 22, cp: 20, h: 48 },
  };
  const sz = sizes[size] || sizes.medium;

  const resolvedActiveTextColor =
    activeTextColor ?? (variant === "slider" ? colors.onPrimary : colors.text);

  const tabBackground = (isActive) => {
    if (!isActive) return "transparent";
    if (variant === "pills") return `${color}1A`;
    if (variant === "filled") return colors.card;
    return "transparent";
  };

  /** Extract display label from a tab definition or plain string. */
  const getLabel = (t) =>
    typeof t === "object" ? t.label || t.title : String(t);

  /** Extract icon name from a tab definition (returns null for plain strings). */
  const getIcon = (t) => (typeof t === "object" ? t.icon || null : null);

  /**
   * Resolve the badge value for a given tab index.
   * The `badges` prop array takes priority over the tab-level `badge` field.
   */
  const getBadge = (i) => badges[i] || tabs[i]?.badge || null;

  const container = Container({
    width: "100%",
    display: "flex",
    flexDirection: "column",
    ...rest,
  });

  const tabBar = Container({
    position: "relative",
    backgroundColor:
      variant === "slider"
        ? bgColor
        : variant === "filled"
          ? bgColor
          : "transparent",
    borderBottom:
      variant === "underline" && showDivider
        ? `1px solid ${dividerColor}`
        : "none",
    borderRadius: variant === "slider" ? 24 : variant === "pills" ? 20 : 0,
    padding: variant === "slider" ? "4px" : 0,
    flexShrink: 0,
  });

  const tabsWrapper = Row({
    // The bar is a set of tabs, not a row of buttons: without the `tablist`
    // parent, a reader hears five unrelated controls and a panel belonging to
    // none of them.
    role: "tablist",
    alignItems: "center",
    justifyContent: fullWidth && !scrollableOn ? "space-between" : "flex-start",
    gap: variant === "pills" ? 4 : 0,
    position: "relative",
    flexWrap: "nowrap",
    // Not full width means the bar itself scrolls sideways when the tabs
    // outgrow it, instead of squeezing labels or spilling past the edge.
    width: "100%",
    ...(fullWidth && !scrollableOn ? {} : { overflowX: "auto" }),
    backgroundColor: variant === "slider" ? bgColor : "transparent",
    borderRadius: variant === "slider" ? 24 : 0,
    padding: variant === "slider" ? "4px" : 0,
  });
  tabsWrapperRef = tabsWrapper;

  const tabButtons = [];

  // alignment anchors the bar when the tabs hug their content (fullWidth:
  // false): auto margins push the row to the centre or right and still let a
  // scrolling bar reach its own start, which justifyContent would clip.
  const align = alignment === "center" || alignment === "right" ? alignment : "left";
  const alignmentMargins = (idx) => {
    if (fullWidth || align === "left") return {};
    return {
      ...(idx === 0 ? { marginLeft: "auto" } : {}),
      ...(align === "center" && idx === tabs.length - 1 ? { marginRight: "auto" } : {}),
    };
  };

  /**
   * Activate a tab and, when asked, hand it the keyboard.
   *
   * One helper because three doors lead here: the click, the arrow keys and the
   * public `activeIndex` setter. Each used to repeat the same three statements,
   * and only the click and the setter carried the panel with them.
   */
  const selectTab = (idx, moveFocus = false) => {
    if (idx < 0 || idx >= tabs.length || currentIndex === idx) return;
    currentIndex = idx;
    updateActiveTab(idx);
    revealActive();
    onChange?. (idx);
    if (moveFocus) tabButtonsRef[idx]?.focus();
  };

  /** The tab `delta` places along the bar, wrapping at both ends. */
  const stepTab = (from, delta) => {
    if (!tabs.length) return 0;
    return (((from + delta) % tabs.length) + tabs.length) % tabs.length;
  };

  tabs.forEach((tab, idx) => {
    const label = getLabel(tab);
    const icon = getIcon(tab);
    const badge = getBadge(idx);
    const isActive = currentIndex === idx;

    // Build the content inside each tab button. Every documented value of
    // `iconPosition` keeps the icon: "left" puts it before the label, "right"
    // after it, and "top"/"bottom" stack it above/below the label row.
    const iconWidget =
      showIcon && icon
        ? Icon({
            name: icon,
            size: iconSize || sz.i,
            color: isActive ? resolvedActiveTextColor : textColor,
          })
        : null;
    const labelWidget = label
      ? Text({
          text: label,
          size: sz.f,
          color: isActive ? resolvedActiveTextColor : textColor,
          weight: isActive ? "500" : "400",
          ...(fullWidth
            ? { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }
            : {}),
        })
      : null;
    const badgeWidget = badge
      ? Container({
          // The signal red is a words-on-a-page tone; white on it measured
          // 2.77:1 in the dark theme. A count is a fill carrying white, so it
          // takes the plate (`dangerPlate`) and the palette's white (`onSecondary`).
          backgroundColor: colors.dangerPlate,
          borderRadius: PILL,
          padding: "4px 8px",
          marginLeft: 4,
          child: Text({ text: String(badge), size: 12, color: colors.onSecondary }),
        })
      : null;

    const line = [labelWidget, badgeWidget].filter(Boolean);
    if (iconWidget && iconPosition !== "top" && iconPosition !== "bottom") {
      if (iconPosition === "left") line.unshift(iconWidget);
      else line.push(iconWidget);
    }
    const labelRow = Row({
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      children: line,
    });
    const stacked =
      iconWidget && (iconPosition === "top" || iconPosition === "bottom");
    const content = stacked
      ? Column({
          alignItems: "center",
          justifyContent: "center",
          gap: 4,
          children:
            iconPosition === "top"
              ? [iconWidget, labelRow]
              : [labelRow, iconWidget],
        })
      : labelRow;

    const btn = Container({
      borderRadius: variant === "slider" ? 20 : variant === "pills" ? 20 : 0,
      backgroundColor: tabBackground(isActive),
      color: isActive ? resolvedActiveTextColor : textColor,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: sz.g,
      padding: sz.p,
      cursor: "pointer",
      transition: "all 0.2s",
      flex: fullWidth && !scrollableOn ? 1 : "0 0 auto",
      whiteSpace: "nowrap",
      ...alignmentMargins(idx),
      // Subtract the slider's internal padding so buttons don't overflow it.
      minHeight: sz.h - (variant === "slider" ? 8 : 0),
      zIndex: 2,
      // Accessibility: a tab, selected or not, that owns the panel below it.
      // `aria-controls` is what tells a reader that pressing here has a place
      // they will land, not only a colour change.
      role: "tab",
      id: tabId(idx),
      "aria-controls": panelId,
      "aria-selected": isActive.toString(),
      // Roving tabindex: the whole bar is one stop on the Tab path and the
      // arrows move inside it. Every tab left at 0 would make a reader Tab
      // through the entire bar before reaching the content it is on about.
      tabIndex: isActive ? 0 : -1,
      // The press is a prop, not an assignment made after `Container()` has
      // returned: the engine reads `widget.onclick` while the widget is built,
      // and a handler wired afterwards is a tab only a mouse can press. That
      // is also why Enter and Space are absent below — the engine's own key
      // handler turns them into this click, and repeating them here would run
      // the press twice.
      onclick: () => selectTab(idx),
      // The indicator is placed from `getBoundingClientRect()`, so a press that
      // scaled the tab would report a narrower button than the one it is
      // measuring and the underline would land off-centre mid-press.
      disableTransform: true,
      onKeyDown: (e) => {
        switch (e.key) {
          case "ArrowRight":
          case "ArrowDown":
            e.preventDefault();
            selectTab(stepTab(currentIndex, 1), true);
            break;
          case "ArrowLeft":
          case "ArrowUp":
            e.preventDefault();
            selectTab(stepTab(currentIndex, -1), true);
            break;
          case "Home":
            e.preventDefault();
            selectTab(0, true);
            break;
          case "End":
            e.preventDefault();
            selectTab(tabs.length - 1, true);
            break;
        }
      },
      child: content,
    });

    tabButtons.push(btn);
    tabsWrapper.appendChild(btn);
  });
  tabButtonsRef = tabButtons;

  // The slider variant uses an absolutely positioned "thumb" div that
  // animates to the active tab's position via CSS transform. The default
  // `underline` variant needs the same moving element: without it the active
  // tab had no cue besides its label color.
  const usesIndicator = variant === "slider" || variant === "underline";
  if (usesIndicator) {
    activeIndicator = WidgetFactory({
      tag: "div",
      position: "absolute",
      ...(variant === "slider"
        ? {
            top: "4px",
            // 0, not the wrapper's 4px padding: `updateSliderPosition`
            // translates by the button's offset from the wrapper's border
            // box, which already includes that padding — adding it again
            // here parked the thumb 4px right of the active tab.
            left: "0",
            height: "calc(100% - 8px)",
            backgroundColor: buttonColor,
            borderRadius: 20,
          }
        : {
            bottom: "0",
            left: "0",
            height: weight,
            backgroundColor: color,
            borderRadius: "2px 2px 0 0",
          }),
      transition: indicatorTransition(),
      pointerEvents: "none",
      zIndex: 1,
    });
    activeIndicator.setAttribute("data-fb-tabs-indicator", "");
    tabsWrapper.appendChild(activeIndicator);
  }

  tabBar.appendChild(tabsWrapper);
  container.appendChild(tabBar);

  const contentContainer = Container({
    // The pane is the thing a tab `aria-controls`: named by the tab that opened
    // it, and a stop itself, so a reader who presses Tab from the bar lands
    // inside the content instead of jumping past it.
    role: "tabpanel",
    id: panelId,
    "aria-labelledby": tabs.length ? tabId(currentIndex) : undefined,
    tabIndex: 0,
    display: "flex",
    padding: `${toREM(sz.cp)} 0`,
    width: "100%",
    // Shrinkable scroll slot: without this the pane grows to full content
    // height inside the bounded column and the bar above it is what clips.
    flex: 1,
    minHeight: 0,
    overflow: "auto",
  });
  container.appendChild(contentContainer);

  // Every pane mounts once and stays mounted: removing and re-appending the
  // live node on each switch drains its mount lifecycle, so a ListView or
  // Carousel pane came back frozen. Visibility is display-only instead.
  const panes = (Array.isArray(children) ? children : [children]).filter(
    (child) => child instanceof HTMLElement,
  );
  for (const pane of panes) {
    pane._fbTabDisplay = pane.style.display || "";
    contentContainer.appendChild(pane);
  }

  /**
   * Show the content panel matching `currentIndex`, hide the rest.
   */
  const updateContent = () => {
    // A bar-only Tabs (no panels supplied) must not reserve the pane's
    // padding as an empty strip under the bar.
    contentContainer.style.display = panes.length ? "flex" : "none";
    panes.forEach((pane, idx) => {
      pane.style.display = idx === currentIndex ? pane._fbTabDisplay ?? "" : "none";
    });
  };

  /**
   * Reposition the slider thumb to sit under the active tab button.
   * Reads live DOM rectangles so it stays accurate after layout changes.
   */
  const updateSliderPosition = () => {
    if (!activeIndicator || !tabButtonsRef[currentIndex]) return;
    const btn = tabButtonsRef[currentIndex];
    const wrapperRect = tabsWrapperRef.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    // Content coordinates: a scrolled (non-full-width) bar shifts the
    // button's rect by the scroll amount, which the thumb must add back.
    const left = btnRect.left - wrapperRect.left + (tabsWrapperRef.scrollLeft || 0);
    activeIndicator.style.width = `${btnRect.width}px`;
    activeIndicator.style.transform = `translateX(${left}px)`;
  };

  /**
   * Apply active/inactive styles to all tab buttons and update the content
   * panel and slider position. Called on every tab change.
   *
   * @param {number} idx - The newly active tab index.
   */
  const updateActiveTab = (idx) => {
    tabButtonsRef.forEach((btn, i) => {
      const isActive = i === idx;

      // Keep the announced state, the Tab path and the panel's name in sync with
      // the visual state. All three are the same fact seen from the keyboard: a
      // tab that looks active but is not `aria-selected`, or a bar where every
      // tab is still a stop, is a control that answers differently to two senses.
      btn.setAttribute("aria-selected", isActive.toString());
      btn.tabIndex = isActive ? 0 : -1;

      const textSpan = btn.querySelector("span:not(.material-icons)");
      if (textSpan) {
        textSpan.style.color = isActive ? resolvedActiveTextColor : textColor;
        textSpan.style.fontWeight = isActive ? "500" : "400";
      }
      const iconEl = btn.querySelector(".material-icons");
      if (iconEl) {
        iconEl.style.color = isActive ? resolvedActiveTextColor : textColor;
      }
      btn.style.color = isActive ? resolvedActiveTextColor : textColor;
      btn.style.backgroundColor = tabBackground(isActive);
    });

    updateSliderPosition();
    updateContent();
    // The pane changed hands, so the tab it is named by changes too.
    contentContainer.setAttribute("aria-labelledby", tabId(idx));
  };

  // Mount the initially active pane during construction. Without this the pane
  // area stayed empty until the user clicked a *different* tab, even though the
  // first tab already rendered as `aria-selected="true"`.
  updateContent();

  // Defer the initial slider position calculation by one frame so the DOM
  // has been laid out and getBoundingClientRect() returns real values.
  let initialPositionTimer = setTimeout(() => {
    initialPositionTimer = null;
    updateSliderPosition();
  }, 16);

  // Debounced window resize handler — recomputes slider position after the
  // layout has stabilised following the resize event.
  let resizeTimeout = null;
  // Unwatch of the shared ResizeObserver.
  let stopWatchingResize = null;
  const handleResize = () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      if (activeIndicator && tabButtonsRef[currentIndex]) {
        updateSliderPosition();
      }
    }, 100);
  };
  window.addEventListener("resize", handleResize);

  // Also observe the tab bar element itself so the indicator repositions when
  // the container resizes independently of the window (e.g. sidebar toggle).
  // Only slider and underline render an indicator, so skip it for the others.
  if (usesIndicator && typeof ResizeObserver !== "undefined") {
    if (tabsWrapperRef) stopWatchingResize = watchResize(tabsWrapperRef, () => updateSliderPosition());
  }

  // Cleanup: release the timers, the window listener and the observer on EITHER
  // teardown path. `_cleanup` is only run by runApp's teardownTree / Scaffold; a
  // plain DOM disconnect goes through the lifecycle observer, which never calls
  // it — so without `onUnmount` the resize listener stayed registered and the
  // ResizeObserver kept observing (and retaining) a detached tab bar. The
  // disposer is idempotent because both paths can run.
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (initialPositionTimer) {
      clearTimeout(initialPositionTimer);
      initialPositionTimer = null;
    }
    if (resizeTimeout) {
      clearTimeout(resizeTimeout);
      resizeTimeout = null;
    }
    window.removeEventListener("resize", handleResize);
    if (stopWatchingResize) stopWatchingResize();
    stopWatchingResize = null;
  };
  container.onUnmount(dispose);

  const originalCleanup = container._cleanup;
  container._cleanup = () => {
    dispose();
    if (originalCleanup) originalCleanup();
  };

  // ========== PUBLIC API ==========
  Object.defineProperty(container, "activeIndex", {
    get: () => currentIndex,
    set: (idx) => selectTab(idx),
  });

  /**
   * Programmatically activate a tab by index.
   * Equivalent to setting `container.activeIndex = idx`.
   *
   * @param {number} idx - Zero-based tab index.
   */
  container.setActiveTab = (idx) => {
    container.activeIndex = idx;
  };

  // Scroll mode is the default: a long strip scrolls instead of squeezing
  // every label, and a short strip simply fits. An explicit scrollable
  // still wins, and `false` opts back into squeezing.
  const applyScrollMode = () => {
    if (scrollableProp !== undefined) scrollableOn = Boolean(scrollableProp);
    if (tabsWrapperRef) {
      tabsWrapperRef.style.justifyContent = fullWidth && !scrollableOn ? "space-between" : "flex-start";
      tabsWrapperRef.style.overflowX = scrollableOn ? "auto" : "";
    }
    tabButtonsRef.forEach((button) => {
      button.style.flex = fullWidth && !scrollableOn ? "1" : "0 0 auto";
    });
    revealActive();
  };

  // Keep the active tab inside the scrollport when it changes programmatically
  // (deep link, state restore) or on resize, without stealing focus.
  const prefersReduced = () =>
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealActive = () => {
    const btn = tabButtonsRef[currentIndex];
    const wrap = tabsWrapperRef;
    if (!btn || !wrap) return;
    const br = btn.getBoundingClientRect();
    const wr = wrap.getBoundingClientRect();
    if (br.left < wr.left || br.right > wr.right) {
      btn.scrollIntoView({ block: "nearest", inline: "nearest", behavior: prefersReduced() ? "auto" : "smooth" });
    }
  };

  composeUpdate(container, ["animationDuration", "indicatorWeight", "scrollable"], (next) => {
    if (next.scrollable !== undefined) {
      scrollableProp = next.scrollable;
      applyScrollMode();
      updateSliderPosition();
      delete container._originalProps.scrollable;
    }
    if (next.animationDuration !== undefined) {
      indicatorMs = Math.max(0, Number(next.animationDuration) || 0);
      if (activeIndicator) activeIndicator.style.transition = indicatorTransition();
      delete container._originalProps.animationDuration;
    }
    if (next.indicatorWeight !== undefined) {
      weight = next.indicatorWeight;
      if (activeIndicator && variant === "underline") {
        activeIndicator.style.height = toREM(weight);
      }
      delete container._originalProps.indicatorWeight;
    }
  });

  requestAnimationFrame(() => revealActive());
  return container;
};

export default Tabs;
