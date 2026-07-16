"use client";

import { useCallback, useRef, useState } from "react";
import { GestureController } from "@/lib/gesture-controller";
import type { GestureFrame, StableGestureState } from "@/types/aura";

const INITIAL_STATE: StableGestureState = {
  gesture: "None",
  holdProgress: 0,
  victoryTriggeredAt: null,
};

export function useGestureStability(onVictory?: () => void) {
  const controllerRef = useRef<GestureController | null>(null);
  const [state, setState] = useState<StableGestureState>(INITIAL_STATE);

  if (controllerRef.current === null) {
    controllerRef.current = new GestureController();
  }

  const update = useCallback((frame: GestureFrame) => {
    if (frame.timestamp === 0) {
      setState(INITIAL_STATE);
      return;
    }

    const result = controllerRef.current?.update(
      frame.gesture,
      frame.confidence,
      frame.timestamp,
    );

    if (!result) return;

    if (result.victoryTriggered) {
      onVictory?.();
    }

    setState((current) => ({
      gesture: result.gesture,
      holdProgress: result.holdProgress,
      victoryTriggeredAt: result.victoryTriggered
        ? frame.timestamp
        : current.victoryTriggeredAt,
    }));
  }, [onVictory]);

  const reset = useCallback(() => {
    controllerRef.current?.reset();
    setState(INITIAL_STATE);
  }, []);

  return { state, update, reset };
}
