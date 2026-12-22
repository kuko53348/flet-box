# On-device vision

FletBox does not bundle a model runtime. `vision` is the seam: the app brings
MediaPipe Tasks Vision (or any runtime with a `detectForVideo` task), and
FletBox frames the camera and runs the loop.

## What the app provides

- the runtime script (MediaPipe Tasks Vision, loaded before the detector is built),
- the model asset (a `.task` file the runtime reads),
- a task instance, for example a face or pose detector.

FletBox provides the camera surface (`Camera`), the loop (`vision.watch`) and
the cleanup.

## Wiring

```javascript
import { Camera, Container, Text, vision } from "flet-box";

const camera = Camera({ facingMode: "user", mirrored: true, height: 360 });
const readout = Text({ text: "No faces yet" });
const overlay = Container({ position: "absolute", inset: 0, pointerEvents: "none" });

camera.start();

// App side: the runtime is loaded and the task built from the model asset.
const detector = await FaceLandmarker.createFromOptions(runtime, {
  baseOptions: { modelAssetPath: "/face.task" },
});

const stop = vision.watch(camera.getVideo(), {
  detector,
  interval: 66,
  onResult: (result) => {
    readout.update({ text: result.faceLandmarks.length + " face(s)" });
  },
});

// Later, from a button or on unmount:
stop();
camera.stop();
```

## Lifecycle and cost

- One loop per video: a second `vision.watch` on the same video replaces the
  first; `vision.stop(video)` ends it from elsewhere.
- Stop the camera too: `Camera.stop()` releases the stream and its tracks.
- `vision.available()` answers whether the runtime global is there; call it
  after loading the script.
- Detection runs on an interval (66 ms is about 15 fps by default): raise it for
  a heavy model, lower it for gesture feedback.
- A frame with no detection, or a detector that throws, never breaks the loop.

## Permissions and privacy

- `getUserMedia` needs HTTPS (or localhost) and a user gesture: call
  `Camera.start()` from a press, not from render.
- Frames stay on the device: the detector is local unless the app sends them
  somewhere.
