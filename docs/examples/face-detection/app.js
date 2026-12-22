/**
 * Face detection example.
 *
 * The app brings MediaPipe (the script in index.html, the wasm and the model);
 * FletBox brings the camera surface and the detection loop.
 */
import {
  Camera,
  Container,
  Text,
  colors,
  runApp,
  toREM,
  useState,
  vision,
} from "../../../src/index.js";
import { faceBoxes } from "./faceBoxes.js";

// App side: the MediaPipe task. It needs the runtime loaded by index.html.
const detectorFor = async () => {
  const fileset = await FilesetResolver.forVisionTasks("./wasm");
  return FaceDetector.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: "./face.task" },
    runningMode: "VIDEO",
  });
};

const FaceDetection = () => {
  const [status, setStatus] = useState("face-status", "Starting the camera...");
  const camera = Camera({ facingMode: "user", mirrored: true, height: 360 });
  const overlay = Container({ position: "absolute", inset: 0, pointerEvents: "none" });

  camera.start().then((started) => {
    setStatus(started ? "Looking for faces" : "Camera unavailable");
    if (!started) return;
    detectorFor().then((detector) => {
      vision.watch(camera.getVideo(), {
        detector,
        onResult: (result) => {
          const video = camera.getVideo();
          const boxes = faceBoxes(result, video.videoWidth, video.videoHeight);
          overlay.replaceChildren(
            ...boxes.map((box) =>
              Container({
                position: "absolute",
                left: toREM(box.x + "px"),
                top: toREM(box.y + "px"),
                width: toREM(box.w + "px"),
                height: toREM(box.h + "px"),
                border: "2px solid " + colors.success,
                borderRadius: 8,
              }),
            ),
          );
          setStatus(boxes.length + " face(s)");
        },
      });
    });
  });

  return Container({
    height: "100vh",
    padding: 16,
    gap: 12,
    children: [
      Text({ text: "Face detection", size: 24, weight: "700" }),
      Text({ text: status }),
      Container({ position: "relative", height: 360, children: [camera, overlay] }),
    ],
  });
};

runApp(FaceDetection, "root");
