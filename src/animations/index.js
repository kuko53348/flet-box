/**
 * animations/index.js - Public entry point for the animations module.
 *
 * Re-exports all animation widgets and imperative animation utilities so
 * consumers can import from a single path:
 *
 * @example
 * import { AnimatedBox, animate, fadeInAsync } from "./animations/index.js";
 *
 * @module animations
 */
export { ParallaxBox } from "./ParallaxBox.js";
export { Reveal } from "./Reveal.js";
export { animateList } from "./animateList.js";
export { AnimatedBox } from "./AnimatedBox.js";
export { AnimatedText } from "./AnimatedText.js";
export {
  animate,
  animateAsync,
  animateSpring,
  animateSpringAsync,
  sequence,
  runAnimation,
  stopAnimation,
  fadeOut,
  fadeIn,
  pulse,
  fadeOutAsync,
  fadeInAsync,
  pulseAsync,
} from "./animate.js";
export {
  slideIn,
  slideInAsync,
  slideOut,
  slideOutAsync,
  leave,
  popIn,
  popInAsync,
  shake,
  shakeAsync,
} from "./transitions.js";
export {
  prefersReducedMotion,
  getMotionMode,
  setMotionMode,
  onMotionModeChange,
  motionDuration,
  stagger,
  MOTION,
} from "./motion.js";
export { EASINGS, EASING_NAMES, cubicBezier, spring } from "./easings.js";
