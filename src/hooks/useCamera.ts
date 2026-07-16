"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CameraStatus } from "@/types/aura";

function getCameraError(error: unknown): string {
  if (!(error instanceof DOMException)) {
    return "镜面暂时无法连接，请稍后重新尝试。";
  }

  switch (error.name) {
    case "NotAllowedError":
      return "摄像头权限未开启。请在浏览器设置中允许访问后重试。";
    case "NotFoundError":
      return "没有找到可用的摄像头。";
    case "NotReadableError":
      return "摄像头可能正被其他应用使用，请关闭后重试。";
    case "OverconstrainedError":
      return "当前摄像头不支持所需的画面设置。";
    case "SecurityError":
      return "摄像头需要通过 HTTPS 安全连接访问。";
    default:
      return "镜面暂时无法连接，请检查摄像头设置后重试。";
  }
}

export function useCamera() {
  const mountedRef = useRef(true);
  const streamRef = useRef<MediaStream | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setStream(null);
    setStatus("idle");
    setError(null);
  }, []);

  const startCamera = useCallback(async () => {
    setStatus("requesting");
    setError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("unavailable");
      setError("当前浏览器不支持摄像头访问，请使用最新版 Safari 或 Chrome。");
      return null;
    }

    try {
      const nextStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, max: 30 },
        },
      });

      if (!mountedRef.current) {
        nextStream.getTracks().forEach((track) => track.stop());
        return null;
      }

      streamRef.current = nextStream;
      setStream(nextStream);
      setStatus("ready");
      return nextStream;
    } catch (caughtError) {
      const denied =
        caughtError instanceof DOMException &&
        caughtError.name === "NotAllowedError";

      if (mountedRef.current) {
        setStatus(denied ? "denied" : "unavailable");
        setError(getCameraError(caughtError));
      }
      return null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  return { stream, status, error, startCamera, stopCamera };
}
