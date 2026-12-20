# Motion

Motion is optional content. FletBox decides whether it may run in one place
(`animations/motion.js`), gives you one vocabulary to ask for it, and turns it
off for a reader who asked for less.

## The decision is the reader's

```javascript
import { prefersReducedMotion, getMotionMode, setMotionMode } from "flet-box";

prefersReducedMotion();   // the OS preference, or the app's override
setMotionMode("reduce");   // an app setting wins over the OS
setMotionMode("auto");    // follow the OS again
getMotionMode();          // what is in force
```

Under reduced motion the engine disables transitions and shortens every
animation it knows about to one frame, so the end state still lands and an
`await` never hangs. A CSS loop written by hand is only covered if the element
carries the marker: `markMotionLoop(element)` after setting `animation`.

## The scale, so a screen does not invent a 250

```javascript
import { MOTION, EASINGS } from "flet-box";

MOTION.duration.base;   // the standard entrance
MOTION.easing.enter;    // its curve
EASINGS.easeOut;       // the raw curve table
```

## Entrances and exits

```javascript
import { AnimatedBox, Text, slideIn, leave, shake, popIn } from "flet-box";

const card = AnimatedBox({ preset: "fadeInUp", child: Text({ text: "Hola" }) });

slideIn(card, { direction: "up", distance: 16, duration: 240 });
leave(card);              // animates out, then removes (idempotent)
shake(card, { axis: "x", distance: 6, cycles: 3 });
popIn(card, { from: 0.94, duration: 180 });
```

`AnimatedBox({ preset, leaving: true })` plays the same preset backwards for an
exit, so an entrance and its exit are one table.

## One animation, several properties, a chain

```javascript
import { animate, animateAsync, sequence } from "flet-box";

const handle = animate(card, { opacity: [0, 1], scale: [0.9, 1] }, { duration: 240, easing: "easeOut" });
handle.cancel();                       // or await handle.done
await animateAsync(card, "width", 120, 240, 500, "easeInOut");
await sequence([
  { target: card, to: { opacity: [0, 1] }, duration: 200 },
  { target: card, to: { translateY: [8, 0] }, duration: 200 },
]);
```

A cancelled step ends the chain. Springs are for a value that should settle:
`animateSpring(card, "scale", 0.94, 1, { stiffness: 260, damping: 20 })`.

## A loop in a list

`stagger(index, { step: 60, max: 8 })` caps the delay, so twenty rows are not
1.2 s of waiting.

## On scroll

`Reveal({ child, onEnter: "fadeInUp" })` plays the entrance the first time the
content is visible (one shared `IntersectionObserver` helper) and then stops
observing.

## What must never animate

A reduced-motion preference is not a hint: never animate content into view
when it is the only way to read it, never loop a decorative animation that
cannot be stopped, and never move something under a reader who is typing into
it.
