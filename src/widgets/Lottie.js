/**
 * @file Lottie.js
 * @description Plays a Lottie/Bodymovin animation through lottie-web when the
 * app provides it, and keeps a quiet placeholder when it does not. FletBox
 * ships no third-party runtime, so the engine is the app's to load.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";

const LOTTIE_KEYS = [
  "animationData", "src", "autoplay", "loop", "speed", "renderer",
  "onComplete", "onLoop", "onLoadError",
];

/**
 * A Lottie player.
 *
 * @param {Object} [props]
 * @param {Object} [props.animationData] - The Lottie JSON object.
 * @param {string} [props.src] - URL of the animation JSON, used when animationData is absent.
 * @param {boolean} [props.autoplay=true]
 * @param {boolean} [props.loop=true]
 * @param {number} [props.speed=1]
 * @param {"svg"|"canvas"|"html"} [props.renderer="svg"]
 * @param {Function} [props.onComplete] - Called when a non-looping animation ends.
 * @param {Function} [props.onLoop] - Called when a looping animation restarts.
 * @param {Function} [props.onLoadError] - Called when the data fails to load.
 * @param {number|string} [props.width=200]
 * @param {number|string} [props.height=200]
 * @returns {HTMLElement} The player element, with play/pause/stop/setSpeed/
 *   goToAndStop/goToAndPlay/getAnimation attached.
 */
export const Lottie = (props = {}) => {
  let {
    animationData,
    src,
    autoplay = true,
    loop = true,
    speed = 1,
    renderer = "svg",
    onComplete,
    onLoop,
    onLoadError,
    width = 200,
    height = 200,
    ...rest
  } = props;

  const container = WidgetFactory({
    tag: "div",
    widgetName: "Lottie",
    width,
    height,
    display: "block",
    position: "relative",
    overflow: "hidden",
    ...rest,
  });

  const stage = document.createElement("div");
  stage.setAttribute("data-fb-lottie-stage", "");
  stage.style.width = "100%";
  stage.style.height = "100%";
  container.appendChild(stage);

  let animation = null;
  let warned = false;

  // lottie-web is loaded by the app (a script tag or a bundler import that
  // assigns the global). Reading it live means loading it later still works.
  const library = () => (typeof window === "undefined" ? undefined : window.lottie);

  const release = () => {
    if (animation && typeof animation.destroy === "function") {
      try {
        animation.destroy();
      } catch (error) {
        // A half-built instance is still gone; the next paint starts fresh.
      }
    }
    animation = null;
  };

  const paint = () => {
    release();
    stage.replaceChildren();
    const engine = library();
    if (!engine || typeof engine.loadAnimation !== "function") {
      stage.setAttribute("data-lottie-missing", "");
      if (!warned) {
        warned = true;
        console.warn(
          "⚠️ [Lottie] lottie-web is not loaded: include it and the animation renders here.",
        );
      }
      return;
    }
    stage.removeAttribute("data-lottie-missing");
    const lottieConfig = { container: stage, renderer, loop, autoplay };
    if (animationData !== undefined && animationData !== null) {
      lottieConfig.animationData = animationData;
    } else if (src) {
      lottieConfig.path = src;
    }
    animation = engine.loadAnimation(lottieConfig);
    if (!animation) return;
    if (typeof speed === "number") animation.setSpeed?.(speed);
    animation.addEventListener?.("complete", (event) => onComplete?.(event));
    animation.addEventListener?.("loop", (event) => onLoop?.(event));
    animation.addEventListener?.("data_failed", (event) => onLoadError?.(event));
  };
  paint();

  container.play = () => animation?.play?.();
  container.pause = () => animation?.pause?.();
  container.stop = () => animation?.stop?.();
  container.setSpeed = (value) => {
    speed = value;
    animation?.setSpeed?.(value);
  };
  container.goToAndStop = (value, isFrame = true) => animation?.goToAndStop?.(value, isFrame);
  container.goToAndPlay = (value, isFrame = true) => animation?.goToAndPlay?.(value, isFrame);
  container.getAnimation = () => animation;

  composeUpdate(container, LOTTIE_KEYS, (next) => {
    let repaint = false;
    if (next.animationData !== undefined) {
      animationData = next.animationData;
      repaint = true;
    }
    if (next.src !== undefined) {
      src = next.src;
      repaint = true;
    }
    if (next.renderer !== undefined) {
      renderer = next.renderer;
      repaint = true;
    }
    if (next.loop !== undefined) loop = Boolean(next.loop);
    if (next.autoplay !== undefined) autoplay = Boolean(next.autoplay);
    if (next.speed !== undefined) {
      speed = next.speed;
      animation?.setSpeed?.(speed);
    }
    if (next.onComplete !== undefined) onComplete = next.onComplete;
    if (next.onLoop !== undefined) onLoop = next.onLoop;
    if (next.onLoadError !== undefined) onLoadError = next.onLoadError;
    if (repaint) paint();
  });

  container.onUnmount(release);
  return container;
};

export default Lottie;
