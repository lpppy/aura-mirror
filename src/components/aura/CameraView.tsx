"use client";

import { useEffect } from "react";
import type { RefObject } from "react";

interface CameraViewProps {
  stream: MediaStream;
  videoRef: RefObject<HTMLVideoElement | null>;
}

export function CameraView({ stream, videoRef }: CameraViewProps) {
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.srcObject = stream;
    void video.play().catch(() => {
      // Safari may defer playback briefly while the stream becomes active.
    });

    return () => {
      video.srcObject = null;
    };
  }, [stream, videoRef]);

  return (
    <video
      ref={videoRef}
      className="camera-video"
      autoPlay
      muted
      playsInline
      aria-label="前置摄像头实时画面"
    />
  );
}
