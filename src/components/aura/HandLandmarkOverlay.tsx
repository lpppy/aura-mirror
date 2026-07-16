import type { GestureFrame } from "@/types/aura";

interface HandLandmarkOverlayProps {
  frame: GestureFrame;
}

export function HandLandmarkOverlay({ frame }: HandLandmarkOverlayProps) {
  if (
    frame.landmarks.length === 0 ||
    frame.videoWidth === 0 ||
    frame.videoHeight === 0
  ) {
    return null;
  }

  return (
    <svg
      className="landmark-overlay"
      viewBox={`0 0 ${frame.videoWidth} ${frame.videoHeight}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {frame.landmarks.map((landmark, index) => (
        <circle
          key={`${index}-${frame.timestamp}`}
          cx={landmark.x * frame.videoWidth}
          cy={landmark.y * frame.videoHeight}
          r={index === 9 ? 6 : 3.5}
          className={index === 9 ? "landmark-point landmark-palm" : "landmark-point"}
        />
      ))}
    </svg>
  );
}
