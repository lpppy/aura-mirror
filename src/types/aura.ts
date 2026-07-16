export type ExperienceStage =
  | "landing"
  | "requesting-camera"
  | "live"
  | "countdown"
  | "capturing"
  | "result"
  | "error";

export type CameraStatus =
  | "idle"
  | "requesting"
  | "ready"
  | "denied"
  | "unavailable";

export type AuraGesture =
  | "None"
  | "Open_Palm"
  | "Closed_Fist"
  | "Victory";

export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

export interface GestureFrame {
  gesture: AuraGesture;
  confidence: number;
  handedness: string | null;
  landmarks: HandLandmark[];
  videoWidth: number;
  videoHeight: number;
  inferenceFps: number;
  timestamp: number;
}

export interface StableGestureState {
  gesture: AuraGesture;
  holdProgress: number;
  victoryTriggeredAt: number | null;
}

export interface PosterAsset {
  blob: Blob;
  url: string;
  filename: string;
}
