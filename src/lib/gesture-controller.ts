import type { AuraGesture } from "@/types/aura";

interface GestureControllerResult {
  gesture: AuraGesture;
  holdProgress: number;
  victoryTriggered: boolean;
}

const HOLD_DURATION_MS: Record<AuraGesture, number> = {
  None: 0,
  Open_Palm: 180,
  Closed_Fist: 250,
  Victory: 800,
};

export class GestureController {
  private candidate: AuraGesture = "None";
  private candidateStartedAt = 0;
  private victoryArmed = true;
  private lastVictoryAt = Number.NEGATIVE_INFINITY;

  reset() {
    this.candidate = "None";
    this.candidateStartedAt = 0;
    this.victoryArmed = true;
    this.lastVictoryAt = Number.NEGATIVE_INFINITY;
  }

  update(
    gesture: AuraGesture,
    confidence: number,
    now: number,
  ): GestureControllerResult {
    if (gesture !== "Victory") {
      this.victoryArmed = true;
    }

    if (gesture === "None" || confidence < 0.65) {
      this.candidate = "None";
      this.candidateStartedAt = now;
      return { gesture: "None", holdProgress: 0, victoryTriggered: false };
    }

    if (gesture !== this.candidate) {
      this.candidate = gesture;
      this.candidateStartedAt = now;
      return { gesture: "None", holdProgress: 0, victoryTriggered: false };
    }

    const holdDuration = HOLD_DURATION_MS[gesture];
    const holdProgress = Math.min((now - this.candidateStartedAt) / holdDuration, 1);

    if (holdProgress < 1) {
      return { gesture: "None", holdProgress, victoryTriggered: false };
    }

    const canTriggerVictory =
      gesture === "Victory" &&
      this.victoryArmed &&
      now - this.lastVictoryAt >= 2500;

    if (canTriggerVictory) {
      this.victoryArmed = false;
      this.lastVictoryAt = now;
    }

    return {
      gesture,
      holdProgress: 1,
      victoryTriggered: canTriggerVictory,
    };
  }
}
