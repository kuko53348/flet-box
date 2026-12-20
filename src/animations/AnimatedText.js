/**
 * AnimatedText - Animates individual characters of a Text widget.
 *
 * Splits the original text into individual letter widgets, wraps each one in
 * an {@link AnimatedBox}, and lays them out in a flex container. Supports both
 * simultaneous and staggered (per-character delay) animation modes.
 *
 * @module animations/AnimatedText
 */
import { Container } from "../widgets/Container.js";
import { AnimatedBox } from "./AnimatedBox.js";
import { Text } from "../widgets/Text.js";
import { stagger } from "./motion.js";

/**
 * A step delay as milliseconds. `AnimatedBox` reads a number as ms and a unit
 * string by its suffix, but this module has to add two delays together, which
 * needs one unit first.
 *
 * @param {number|string|undefined} value
 * @param {number} fallback
 * @returns {number}
 */
const toMs = (value, fallback = 0) => {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  }
  if (typeof value !== "string") return fallback;
  const text = value.trim();
  const parsed = parseFloat(text);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  if (/ms\s*$/i.test(text)) return parsed;
  if (/s\s*$/i.test(text)) return parsed * 1000;
  return parsed;
};

/**
 * Splits text into user-perceived characters. `split("")` cuts by UTF-16 code
 * unit, so an emoji or an accented letter becomes several broken fragments;
 * grapheme segmentation keeps a family emoji or a flag as the one character a
 * reader sees. `Intl.Segmenter` is used when the platform has it, with a
 * code-point fallback that is still better than code units.
 *
 * @param {string} text - The text to split.
 * @returns {string[]} One entry per grapheme cluster.
 */
const splitGraphemes = (text) => {
  const source = String(text ?? "");
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    return [...segmenter.segment(source)].map((part) => part.segment);
  }
  return Array.from(source);
};

/**
 * Renders each character of a Text widget as an independently animated element.
 *
 * @param {object}          props
 * @param {HTMLElement}     props.child            - A Text widget whose characters will be animated.
 * @param {Array<object>}   [props.animations]     - Animation descriptors passed to each character's
 *   AnimatedBox. When absent or empty the original `child` is returned unchanged.
 * @param {boolean}         [props.sameTime=false] - When `true`, all characters animate simultaneously
 *   (no per-character delay). When `false`, each character is delayed by `delayBetween` seconds
 *   multiplied by its index.
 * @param {number}          [props.delayBetween=0.1] - Seconds between consecutive character animations
 *   (only used when `sameTime` is `false`). The stagger caps at 8 characters, so a
 *   long paragraph cannot become a multi-second wait.
 * @param {"row"|"column"}  [props.orientation="row"] - Flex direction for the character container.
 *   `"row"` lays characters horizontally (normal reading order);
 *   `"column"` stacks them vertically.
 * @returns {HTMLElement|null} A flex Container holding each animated letter, or `null` if no
 *   `child` was provided.
 */
export const AnimatedText = ({
  child,
  animations,
  sameTime = false,
  delayBetween = 0.1,
  orientation = "row",
}) => {
  if (!child) return null;
  if (!animations || animations.length === 0) return child;

  // Extract text content and props from the original Text widget. The factory
  // stores props in `_originalProps`; `_props` is never assigned by anything, so
  // reading it here silently dropped every style (font, size, colour) and the
  // documented per-letter inheritance never happened.
  const sourceProps = child._originalProps || child._props || {};
  const originalText = sourceProps.text || child.textContent || "";
  const originalProps = { ...sourceProps };
  // Ensure no background animation styles bleed into individual letter widgets
  delete originalProps.animations;

  const container = Container({
    display: "flex",
    flexDirection: orientation === "row" ? "row" : "column",
    flexWrap: orientation === "row" ? "wrap" : "nowrap",
    alignItems: orientation === "row" ? "center" : "flex-start",
    // The word is announced once. The letters are decoration for the eye: a
    // reader that walks them hears "H o l a" as four fragments.
    "aria-label": originalText,
  });

  const letters = splitGraphemes(originalText);

  letters.forEach((letter, index) => {
    // Render spaces as fixed-width spacers rather than animated characters
    if (letter === " ") {
      const space = Container({
        textContent: " ",
        display: "inline-block",
        width: orientation === "row" ? "0.3em" : "100%",
        height: orientation === "column" ? "0.3em" : "auto",
        "aria-hidden": "true",
      });
      container.appendChild(space);
      return;
    }

    // Per-character delay, capped like every other stagger: 20 letters at
    // 0.1s is a two-second entrance. `delayBetween` is in seconds (the
    // documented unit, kept for compatibility); AnimatedBox reads ms.
    const baseDelay = sameTime
      ? 0
      : stagger(index, { step: (Number(delayBetween) || 0) * 1000, max: 8 });

    // A step's own delay is part of its timing: add it to the letter's delay
    // instead of overwriting it.
    const letterAnimations = animations.map((anim) => ({
      ...anim,
      delay: toMs(anim.delay, 0) + baseDelay,
    }));

    // Createste a new Text widget for this single character, inheriting all original
    // text props (font, color, size, etc.) but rendering only the one letter.
    const letterWidget = Text({
      ...originalProps,
      text: letter,
      children: undefined,
    });

    // The container's aria-label carries the word; a letter is not a word.
    letterWidget.setAttribute("aria-hidden", "true");

    // Match the flex layout of the container
    letterWidget.style.display =
      orientation === "row" ? "inline-block" : "block";
    if (orientation === "column") {
      letterWidget.style.textAlign = "center";
    }

    const animatedLetter = AnimatedBox({
      animations: letterAnimations,
      child: letterWidget,
    });

    container.appendChild(animatedLetter);
  });

  return container;
};

export default AnimatedText;
