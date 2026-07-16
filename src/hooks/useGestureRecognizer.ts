"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { GestureRecognizer } from "@mediapipe/tasks-vision";
import type { AuraGesture, GestureFrame } from "@/types/aura";

const EMPTY_FRAME: GestureFrame = {
  gesture: "None",
  confidence: 0,
  handedness: null,
  landmarks: [],
  videoWidth: 0,
  videoHeight: 0,
  inferenceFps: 0,
  timestamp: 0,
};

const SUPPORTED_GESTURES = new Set<AuraGesture>([
  "Open_Palm",
  "Closed_Fist",
  "Victory",
]);

const BENIGN_MEDIAPIPE_LOGS = [
  "INFO:",
  "OpenGL error checking is disabled",
  "Feedback manager requires a model with a single signature inference",
  "Using NORM_RECT without IMAGE_DIMENSIONS",
];

async function initializeWithFilteredMediaPipeLogs<T>(
  initialize: () => Promise<T>,
): Promise<T> {
  const originalConsoleError = console.error;
  const filteredConsoleError = (...args: unknown[]) => {
    const isBenignMediaPipeLog = args.some(
      (value) =>
        typeof value === "string" &&
        BENIGN_MEDIAPIPE_LOGS.some((message) => value.includes(message)),
    );

    if (!isBenignMediaPipeLog) {
      originalConsoleError(...args);
    }
  };

  console.error = filteredConsoleError;

  try {
    return await initialize();
  } finally {
    if (console.error === filteredConsoleError) {
      console.error = originalConsoleError;
    }
  }
}

function toAuraGesture(categoryName: string | undefined): AuraGesture {
  return SUPPORTED_GESTURES.has(categoryName as AuraGesture)
    ? (categoryName as AuraGesture)
    : "None";
}

interface UseGestureRecognizerOptions {
  videoRef: RefObject<HTMLVideoElement | null>;
  enabled: boolean;
  onFrame: (frame: GestureFrame) => void;
}

export function useGestureRecognizer({
  videoRef,
  enabled,
  onFrame,
}: UseGestureRecognizerOptions) {
  const recognizerRef = useRef<GestureRecognizer | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastInferenceAtRef = useRef(0);
  const lastVideoTimeRef = useRef(-1);
  const [frame, setFrame] = useState<GestureFrame>(EMPTY_FRAME);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let disposed = false;

    async function initialize() {
      try {
        const recognizer = await initializeWithFilteredMediaPipeLogs(
          async () => {
            const { FilesetResolver, GestureRecognizer } = await import(
              "@mediapipe/tasks-vision"
            );
            const vision = await FilesetResolver.forVisionTasks("/wasm");
            const createRecognizer = (delegate: "GPU" | "CPU") =>
              GestureRecognizer.createFromOptions(vision, {
                baseOptions: {
                  modelAssetPath: "/models/gesture_recognizer.task",
                  delegate,
                },
                runningMode: "VIDEO",
                numHands: 1,
                minHandDetectionConfidence: 0.6,
                minHandPresenceConfidence: 0.6,
                minTrackingConfidence: 0.6,
                cannedGesturesClassifierOptions: {
                  scoreThreshold: 0.6,
                  categoryAllowlist: ["Open_Palm", "Closed_Fist", "Victory"],
                },
              });

            try {
              return await createRecognizer("GPU");
            } catch (gpuError) {
              console.warn("GPU gesture delegate unavailable; using CPU", gpuError);
              return createRecognizer("CPU");
            }
          },
        );

        if (disposed) {
          recognizer.close();
          return;
        }

        recognizerRef.current = recognizer;
        setIsReady(true);
      } catch (caughtError) {
        if (!disposed) {
          console.error("Gesture recognizer initialization failed", caughtError);
          setError("手势模型加载失败，请退出镜面后重新尝试。");
        }
      }
    }

    void initialize();

    return () => {
      disposed = true;
      recognizerRef.current?.close();
      recognizerRef.current = null;
      setIsReady(false);
      setError(null);
      setFrame(EMPTY_FRAME);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !isReady) return;

    const detect = (now: number) => {
      const video = videoRef.current;
      const recognizer = recognizerRef.current;
      const pageVisible = document.visibilityState === "visible";
      const hasNewFrame = video?.currentTime !== lastVideoTimeRef.current;
      const inferenceDue = now - lastInferenceAtRef.current >= 66;

      if (
        pageVisible &&
        video &&
        recognizer &&
        video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        hasNewFrame &&
        inferenceDue
      ) {
        const interval = now - lastInferenceAtRef.current;
        lastInferenceAtRef.current = now;
        lastVideoTimeRef.current = video.currentTime;

        try {
          const result = recognizer.recognizeForVideo(video, now);
          const topGesture = result.gestures[0]?.[0];
          const gesture = toAuraGesture(topGesture?.categoryName);

          const nextFrame: GestureFrame = {
            gesture,
            confidence: topGesture?.score ?? 0,
            handedness: result.handedness[0]?.[0]?.categoryName ?? null,
            landmarks: (result.landmarks[0] ?? []).map(({ x, y, z }) => ({
              x,
              y,
              z,
            })),
            videoWidth: video.videoWidth,
            videoHeight: video.videoHeight,
            inferenceFps: interval > 0 ? Math.round(1000 / interval) : 0,
            timestamp: now,
          };

          setFrame(nextFrame);
          onFrame(nextFrame);
        } catch (caughtError) {
          console.error("Gesture recognition failed", caughtError);
        }
      }

      animationFrameRef.current = requestAnimationFrame(detect);
    };

    animationFrameRef.current = requestAnimationFrame(detect);

    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [enabled, isReady, onFrame, videoRef]);

  return { frame, isReady, error };
}
