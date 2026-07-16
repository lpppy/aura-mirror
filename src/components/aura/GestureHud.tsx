import type { GestureFrame, StableGestureState } from "@/types/aura";

interface GestureHudProps {
  frame: GestureFrame;
  stable: StableGestureState;
  isReady: boolean;
  error: string | null;
}

const GESTURE_COPY = {
  None: "将一只手放入框中",
  Open_Palm: "手掌已连接 · 释放",
  Closed_Fist: "拳心已连接 · 聚能",
  Victory: "姿势已锁定",
};

export function GestureHud({
  frame,
  stable,
  isReady,
  error,
}: GestureHudProps) {
  const victoryJustTriggered =
    stable.victoryTriggeredAt !== null &&
    frame.timestamp - stable.victoryTriggeredAt < 1200;
  const activeGesture = stable.gesture !== "None" ? stable.gesture : frame.gesture;

  if (error) {
    return <div className="gesture-notice gesture-error">{error}</div>;
  }

  if (!isReady) {
    return (
      <div className="gesture-notice">
        <span className="model-spinner" aria-hidden="true" />
        正在加载本地视觉模型
      </div>
    );
  }

  return (
    <div className="gesture-hud" aria-live="polite">
      <div className={victoryJustTriggered ? "gesture-prompt gesture-confirmed" : "gesture-prompt"}>
        <span>{victoryJustTriggered ? "VICTORY 已确认" : GESTURE_COPY[activeGesture]}</span>
        {frame.gesture !== "None" && stable.gesture === "None" ? (
          <span className="hold-track" aria-hidden="true">
            <span style={{ transform: `scaleX(${stable.holdProgress})` }} />
          </span>
        ) : null}
      </div>

      <dl className="gesture-metrics">
        <div><dt>GESTURE</dt><dd>{frame.gesture}</dd></div>
        <div><dt>CONF</dt><dd>{Math.round(frame.confidence * 100)}%</dd></div>
        <div><dt>HAND</dt><dd>{frame.handedness ?? "—"}</dd></div>
        <div><dt>AI FPS</dt><dd>{frame.inferenceFps || "—"}</dd></div>
      </dl>
    </div>
  );
}
