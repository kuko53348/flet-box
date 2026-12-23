/**
 * @file Stepper.js
 * @description Multi-step progress indicator with a horizontally scrollable track.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Container } from "./Container.js";
import { Row } from "./Row.js";
import { Column } from "./Column.js";
import { Text } from "./Text.js";
import { Icon } from "./Icon.js";
import { Button } from "./Button.js";
import { JoinedGroup } from "./JoinedGroup.js";
import { colors } from "../utils/themes.js";

import { toREM } from "../utils/units.js";
import { composeUpdate } from "../utils/composeUpdate.js";

// Nodes already reported by the shared-content warning below. A screen that
// reuses one `steps` array steals it once per stepper per render, and a wall of
// identical warnings is a warning nobody reads.
const warnedContent = new WeakSet();

export const Stepper = (props = {}) => {
  let {
    steps = [],
    activeStep = 0,
    onStepChange,
    orientation = "horizontal",
    variant = "circles",
    showLabels = true,
    showNavigation = true,
    nextLabel = "Next",
    backLabel = "Back",
    finishLabel = "Finish",
    onFinish,

    // Styling props
    bgColor = colors.surface,
    borderRadius = 16,
    border,
    borderColor = colors.border,
    borderWidth = 1,
    shadow,
    padding = 24,
    margin = 0,
    width = "100%",
    ...rest
  } = props;

  let currentSteps = Array.isArray(steps) ? [...steps] : [];
  let stepChangeHandler = onStepChange;
  let finishHandler = onFinish;
  let labels = { next: nextLabel, back: backLabel, finish: finishLabel };
  let currentStep = Math.min(Math.max(activeStep, 0), Math.max(0, currentSteps.length - 1));
  // The two orientations share the marker, the state and the press, and disagree
  // about everything else — so the branch is decided once, here.
  const vertical = orientation !== "horizontal";
  let stepsContainer = null;
  let contentContainer = null;
  let navContainer = null;
  let stepEls = [];

  const goToStep = (index) => {
    if (index < 0 || index >= currentSteps.length) return;
    // Pressing the step you are already on is not a change: firing
    // `onStepChange` for it made callers re-render/unlock on every tap.
    if (index === currentStep) return;
    // `updateUI` rebuilds the whole track, destroying the pressed step
    // (and the nav button) under the keyboard — remember focus was inside
    // and restore it onto the new active step afterwards.
    const hadFocus = container?.contains?. (document.activeElement);
    currentStep = index;
    if (stepChangeHandler) stepChangeHandler(currentStep);
    updateUI();
    if (hadFocus) stepEls[currentStep]?.focus?. ();
  };

  const next = () => goToStep(currentStep + 1);
  const back = () => goToStep(currentStep - 1);
  const finish = () => finishHandler?. ();

  const updateUI = () => {
    if (!stepsContainer) return;

    // Clear steps container
    while (stepsContainer.firstChild) {
      stepsContainer.removeChild(stepsContainer.firstChild);
    }
    stepEls = [];

    // Calculatesteste if we need to wrap or scroll
    const stepWidth = 80;
    const totalSteps = currentSteps.length;
    const availableWidth = stepsContainer.parentElement?.offsetWidth || 800;
    const needsWrap =
      orientation === "horizontal" && totalSteps * stepWidth > availableWidth;
    const wrapStepMin = Math.max(52, Math.floor(availableWidth / Math.max(1, totalSteps)) - 8);

    // Draw each step
    currentSteps.forEach((step, idx) => {
      const isActive = idx === currentStep;
      const isCompleted = idx < currentStep;
      const isLast = idx === currentSteps.length - 1;

      // Step indicator
      let indicator;
      if (variant === "circles") {
        indicator = Container({
          width: 30,
          height: 30,
          borderRadius: 999,
          flexShrink: 0,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          bgColor: isActive
            ? colors.primary
            : isCompleted
              ? colors.successPlate
              : colors.surface,
          borderWidth: isActive || isCompleted ? 0 : 1,
          borderColor: colors.border,
          borderStyle: "solid",
          // The active step is where you are, so it gets the one halo on the
          // screen; a completed one is a fact and needs no ring.
          boxShadow: isActive ? `0 0 0 4px ${colors.primaryBg}` : "none",
          transition: "background-color 160ms ease, box-shadow 160ms ease",
          child: isCompleted
            ? Icon({ name: "check", size: 16, color: colors.onSecondary })
            : Text({
                text: String(idx + 1),
                size: 14,
                weight: "700",
                // On the grey step plate, `textSecondary` measured 4.07:1 in
                // dark; gray700 stays muted and clears AA on both themes.
                color: isActive ? colors.onPrimary : colors.gray700,
              }),
        });
      } else if (variant === "numbers") {
        indicator = Text({
          text: String(idx + 1),
          size: 16,
          weight: "bold",
          color: isActive ? colors.primary : isCompleted ? colors.successStrong : colors.gray700,
        });
      } else {
        indicator = Icon({
          name: isCompleted ? "check_circle" : step.icon || "circle",
          size: 24,
          color: isActive ? colors.primary : isCompleted ? colors.successStrong : colors.gray500,
        });
      }

      // The label, in the ink the stage decides, placed where the orientation
      // puts it: under the marker in the horizontal track, beside it in the
      // vertical one. Both branches used to draw their own, so a vertical step
      // read "Account" twice — once under the circle and once stranded at the far
      // edge of a row the marker column had already stretched across.
      const labelColor = isActive
        ? colors.primary
        : isCompleted
          ? colors.text
          : colors.textSecondary;
      const label = showLabels
        ? vertical
          ? Column({
              flex: 1,
              gap: 4,
              children: [
                Text({
                  text: step.label,
                  size: 14,
                  weight: isActive ? "700" : "600",
                  color: labelColor,
                }),
                step.description
                  ? Text({ text: step.description, size: 12, color: colors.textSecondary })
                  : null,
              ].filter(Boolean),
            })
          : Text({
              text: step.label,
              size: 12,
              weight: isActive ? "700" : "500",
              color: labelColor,
              marginTop: 8,
              align: "center",
              lineClamp: 1,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              maxWidth: "100%",
            })
        : null;

      // The number, the check and the accent carry the stage, and all three are
      // drawn: the check is a decorative glyph and the label alone does not say
      // whether the step is behind, ahead or where you are. The state goes in
      // the name, and `aria-current` marks the step you are on. The press lives
      // on this box, so the whole strip answers — not only the circle.
      const press = {
        cursor: "pointer",
        "aria-label": `${step.label || `Step ${idx + 1}`} (${
          isCompleted ? "completed" : isActive ? "current" : "upcoming"
        })`,
        "aria-current": isActive ? "step" : undefined,
        onclick: () => goToStep(idx),
      };

      const stepEl = vertical
          ? Row({
              alignItems: "stretch",
              gap: 12,
              width: "100%",
              ...press,
              children: [
                Column({
                  alignItems: "center",
                  width: 30,
                  flexShrink: 0,
                  children: [
                    indicator,
                    // The rail under the marker is the vertical connector: it
                    // turns green up to where you are, like the horizontal one.
                    isLast
                      ? null
                      : Container({
                          width: 2,
                          flex: 1,
                          minHeight: 16,
                          marginTop: 4,
                          borderRadius: 4,
                          backgroundColor:
                            idx < currentStep ? colors.successStrong : colors.gray200,
                        }),
                  ].filter(Boolean),
                }),
                showLabels
                  ? label
                  : Container({ flex: 1, paddingBottom: isLast ? 0 : 16 }),
              ],
              // The row keeps its breathing room through the label column, so
              // the rail can touch the next marker.
              paddingBottom: 0,
            })
          : Column({
              alignItems: "center",
              flex: needsWrap ? "auto" : 1,
              minWidth: needsWrap ? `${wrapStepMin}px` : "0",
              minHeight: !showLabels ? 40 : undefined,
              ...press,
              children: [indicator, label].filter(Boolean),
            });
      stepEls[idx] = stepEl;
      stepsContainer.appendChild(stepEl);

      // Only the horizontal track links its markers; a vertical list is already
      // read in order, and its connector lives under the marker.
      if (!vertical && !isLast) {
        stepsContainer.appendChild(
          needsWrap
            ? Container({ flex: 1, minWidth: 8 })
            : Container({
                flex: 1,
                height: "2px",
                minWidth: "10px",
                marginBottom: showLabels ? 20 : 0,
                borderRadius: 4,
                backgroundColor:
                  idx < currentStep ? colors.successStrong : colors.gray200,
              }),
        );
      }
    });

    // Update content. Every step's content mounts once and stays mounted;
    // navigation only toggles visibility. Removing and re-appending the live
    // node on each step drained its mount lifecycle (a ListView pane came
    // back frozen) and threw away layout, caret and transitions.
    if (contentContainer) {
      currentSteps.forEach((step, idx) => {
        const stepContent = step?.content;
        if (!(stepContent instanceof HTMLElement)) return;
        if (stepContent.parentElement !== contentContainer) {
          // A DOM node has one parent, so the same `content` cannot show in two
          // steppers: the second `appendChild` moves it and leaves the first with
          // an empty slot that reads as "the widget is invisible". Nothing else
          // says so, and the stepper that lost it looks like it never rendered.
          if (stepContent.parentElement && !warnedContent.has(stepContent)) {
            warnedContent.add(stepContent);
            console.warn(
              "Stepper: this step's content is already mounted in another tree, " +
                "so that stepper is now empty — a widget node has one parent. Build " +
                "the steps array where the Stepper is built; do not share one array " +
                "between steppers.",
            );
          }
          if (stepContent._fbStepperDisplay === undefined) {
            stepContent._fbStepperDisplay = stepContent.style.display || "";
          }
          contentContainer.appendChild(stepContent);
        }
        stepContent.style.display =
          idx === currentStep ? stepContent._fbStepperDisplay ?? "" : "none";
      });
    }

    // Update navigation buttons
    if (navContainer) {
      while (navContainer.firstChild) {
        navContainer.removeChild(navContainer.firstChild);
      }

      const buttons = [];
      if (currentStep > 0) {
        buttons.push(
          Button({
            text: labels.back,
            variant: "outlined",
            borderRadius: 0,
            onPress: back,
          }),
        );
      }
      // One filled call, not a filled call per branch: the last step swaps the
      // label, the plate and the handler, and never paints two primaries.
      const isLast = currentStep === currentSteps.length - 1;
      // No steps, no primary action: with an empty list `isLast` was false
      // (0 !== -1) and a live Next button sat under an empty track.
      if (currentSteps.length) {
        buttons.push(
          Button({
            text: isLast ? labels.finish : labels.next,
            variant: "filled",
            borderRadius: 0,
            bgColor: isLast ? colors.successPlate : colors.primary,
            onPress: isLast ? finish : next,
          }),
        );
      }

      const navRow = JoinedGroup({
        joined: true,
        grow: false,
        width: "auto",
        justifyContent: "flex-end",
        children: buttons,
      });
      navContainer.appendChild(navRow);
    }
  };

  // Build style for main container using WidgetFactory
  let style = {
    width: toREM(width),
    backgroundColor: bgColor,
    borderRadius:
      toREM(borderRadius),
    padding: toREM(padding),
    margin: toREM(margin),
    display: "flex",
    flexDirection: "column",
    gap: "24px",
    boxSizing: "border-box",
    overflow: "hidden",
  };

  if (border) {
    style.border = border;
  } else if (borderWidth !== undefined) {
    style.borderWidth = `${borderWidth}px`;
    style.borderStyle = "solid";
    style.borderColor = borderColor;
  }

  if (shadow) {
    style.boxShadow = shadow;
  }

  const container = WidgetFactory({
    widgetName: "Stepper",
    ...style,
    ...rest,
  });

  // Steps wrapper with horizontal scroll
  const stepsWrapper = WidgetFactory({
    tag: "div",
    overflowX: "auto",
    overflowY: "visible",
    width: "100%",
  });

  stepsContainer =
    orientation === "horizontal"
      ? Row({
          alignItems: "center",
          display: "flex",
          flexDirection: "row",
          minWidth: "min-content",
          width: "100%",
        })
      : Column({ gap: 16 });

  stepsWrapper.appendChild(stepsContainer);

  // Content container — built empty. `updateUI()` below is the only writer of
  // this slot, so the first paint goes through the same code as every
  // navigation, instead of mounting the node here and detaching it a line later
  // to mount the same node again.
  contentContainer = Container({
    width: "100%",
    // The scroll slot must be able to shrink inside the bounded column:
    // Container defaults flexShrink to 0, which gave the slot its full
    // content height and clipped the navigation row instead of scrolling.
    flex: 1,
    minHeight: 0,
    overflow: "auto",
  });

  // Navigation container — only built when the stepper is allowed to drive itself.
  // `updateUI()` below skips the whole nav branch while `navContainer` is null.
  navContainer = showNavigation ? Container({ width: "100%" }) : null;

  container.appendChild(stepsWrapper);
  container.appendChild(contentContainer);
  if (navContainer) container.appendChild(navContainer);

  // Initial render
  updateUI();

  // The first paint reads the parent width before insertion (falling back
  // to a fictional 800px), so the wrap-or-scroll decision can flip on mount
  // in a narrow body. Re-run once mounted, when the real width is known.
  if (typeof container.onMount === "function") {
    container.onMount(() => updateUI());
  }

  composeUpdate(
    container,
    ["steps", "activeStep", "onStepChange", "onFinish", "nextLabel", "backLabel", "finishLabel", "showNavigation", "variant", "showLabels"],
    (nextProps) => {
      if (nextProps.onStepChange !== undefined) stepChangeHandler = nextProps.onStepChange;
      if (nextProps.onFinish !== undefined) finishHandler = nextProps.onFinish;
      if (nextProps.nextLabel !== undefined) labels.next = nextProps.nextLabel;
      if (nextProps.backLabel !== undefined) labels.back = nextProps.backLabel;
      if (nextProps.finishLabel !== undefined) labels.finish = nextProps.finishLabel;
      if (nextProps.variant !== undefined) variant = nextProps.variant;
      if (nextProps.showLabels !== undefined) showLabels = Boolean(nextProps.showLabels);
      if (nextProps.steps !== undefined) {
        // Detach the previous steps' contents first: updateUI only toggles
        // the new steps' nodes, so a replaced step's content would stay
        // mounted (and visible) forever.
        for (const step of currentSteps) {
          const oldContent = step?.content;
          if (oldContent instanceof HTMLElement && oldContent.parentElement === contentContainer) {
            oldContent.remove();
          }
        }
        currentSteps = Array.isArray(nextProps.steps) ? [...nextProps.steps] : [];
      }
      if (nextProps.activeStep !== undefined) {
        currentStep = Math.min(
          Math.max(Number(nextProps.activeStep) || 0, 0),
          Math.max(0, currentSteps.length - 1),
        );
      } else {
        currentStep = Math.min(currentStep, Math.max(0, currentSteps.length - 1));
      }
      if (nextProps.showNavigation !== undefined) {
        showNavigation = Boolean(nextProps.showNavigation);
        if (showNavigation && !navContainer) {
          navContainer = Container({ width: "100%" });
          container.appendChild(navContainer);
        } else if (!showNavigation && navContainer) {
          navContainer.remove();
          navContainer = null;
        }
      }
      updateUI();
    },
  );

  // Public methods
  container.goTo = goToStep;
  container.next = next;
  container.back = back;
  container.getActiveStep = () => currentStep;

  return container;
};

export default Stepper;
