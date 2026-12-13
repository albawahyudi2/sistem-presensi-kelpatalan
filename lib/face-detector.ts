import type { FaceDetector } from "@mediapipe/tasks-vision";
import type { FaceBox } from "./face-frame";

// Model & runtime dilayani dari domain sendiri (public/mediapipe), diunduh sekali
// lalu disimpan cache peramban. Dimuat malas agar halaman lain tidak terbebani.
let loading: Promise<FaceDetector> | null = null;

export function loadFaceDetector(): Promise<FaceDetector> {
  loading ??= (async () => {
    const { FaceDetector, FilesetResolver } =
      await import("@mediapipe/tasks-vision");
    const vision = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
    return FaceDetector.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: "/mediapipe/blaze_face_short_range.tflite",
        delegate: "CPU",
      },
      runningMode: "VIDEO",
      minDetectionConfidence: 0.5,
    });
  })().catch((e) => {
    loading = null; // izinkan percobaan ulang
    throw e;
  });
  return loading;
}

// Memastikan ada wajah di bingkai. Dicoba beberapa kali agar satu bingkai buram
// tidak langsung menolak. Batas dibuat longgar (wajah di mana pun, tidak harus pas).
export async function hasFace(
  detector: FaceDetector,
  video: HTMLVideoElement,
  attempts = 4,
): Promise<boolean> {
  for (let i = 0; i < attempts; i++) {
    if (detectFaces(detector, video).length > 0) return true;
    await new Promise((r) => setTimeout(r, 150));
  }
  return false;
}

export function detectFaces(
  detector: FaceDetector,
  video: HTMLVideoElement,
): FaceBox[] {
  const result = detector.detectForVideo(video, performance.now());
  return result.detections.flatMap((d) =>
    d.boundingBox
      ? [
          {
            x: d.boundingBox.originX,
            y: d.boundingBox.originY,
            width: d.boundingBox.width,
            height: d.boundingBox.height,
          },
        ]
      : [],
  );
}
