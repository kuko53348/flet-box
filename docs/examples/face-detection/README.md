# Face detection example

A camera preview with MediaPipe face detection drawn over it. FletBox provides
the camera (Camera) and the detection loop (vision); the app provides the
runtime, the wasm and the model.

## Run it

1. From the repo root: npm run dev
2. Open /examples/face-detection/
3. Put the MediaPipe assets next to this file:
   - wasm/ (copied from @mediapipe/tasks-vision/wasm)
   - face.task (a face detector model)

The script tag in index.html points at the CDN; swap it for a local copy if the
app must work offline.

## What to look at

- app.js wires Camera + vision.watch and the MediaPipe task.
- faceBoxes.js is the pure mapping from detections to clamped boxes; it is the
  part covered by the framework's browser suite.
