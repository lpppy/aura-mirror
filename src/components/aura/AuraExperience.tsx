"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CameraView } from "@/components/aura/CameraView";
import { AuraCanvas } from "@/components/aura/AuraCanvas";
import { CountdownOverlay } from "@/components/aura/CountdownOverlay";
import { GestureHud } from "@/components/aura/GestureHud";
import { HandLandmarkOverlay } from "@/components/aura/HandLandmarkOverlay";
import { ResultPoster } from "@/components/aura/ResultPoster";
import { useCamera } from "@/hooks/useCamera";
import { useGestureRecognizer } from "@/hooks/useGestureRecognizer";
import { useGestureStability } from "@/hooks/useGestureStability";
import { generateAuraPoster } from "@/lib/poster-generator";
import type { ExperienceStage, PosterAsset } from "@/types/aura";

function LockIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3M6 10h12v10H6V10Z" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m7 7 10 10M17 7 7 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function AuraExperience() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const auraCanvasRef = useRef<HTMLCanvasElement>(null);
  const captureRequestRef = useRef(0);
  const [stage, setStage] = useState<ExperienceStage>("landing");
  const [poster, setPoster] = useState<PosterAsset | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [debugEnabled] = useState(
    () =>
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("debug") === "1",
  );
  const { stream, error, startCamera, stopCamera } = useCamera();
  const gestureEnabled = stage === "live" && stream !== null;
  const beginCountdown = useCallback(() => {
    setCaptureError(null);
    setStage((current) => (current === "live" ? "countdown" : current));
  }, []);
  const {
    state: stableGesture,
    update: updateGesture,
    reset: resetGesture,
  } = useGestureStability(beginCountdown);
  const gestureRecognition = useGestureRecognizer({
    videoRef,
    enabled: gestureEnabled,
    onFrame: updateGesture,
  });

  useEffect(() => {
    return () => {
      if (poster) URL.revokeObjectURL(poster.url);
    };
  }, [poster]);

  useEffect(() => {
    return () => {
      captureRequestRef.current += 1;
    };
  }, []);

  const enterMirror = async () => {
    captureRequestRef.current += 1;
    setPoster(null);
    setCaptureError(null);
    setStage("requesting-camera");
    const nextStream = await startCamera();
    setStage(nextStream ? "live" : "error");
  };

  const exitMirror = () => {
    captureRequestRef.current += 1;
    resetGesture();
    stopCamera();
    setPoster(null);
    setCaptureError(null);
    setStage("landing");
  };

  const captureFrame = useCallback(async () => {
    const captureRequest = ++captureRequestRef.current;
    const video = videoRef.current;
    const effectCanvas = auraCanvasRef.current;

    if (!video || !effectCanvas) {
      setCaptureError("画面尚未准备完成，请重新尝试。");
      setStage("live");
      return;
    }

    setStage("capturing");

    try {
      const blob = await generateAuraPoster(video, effectCanvas);
      if (captureRequest !== captureRequestRef.current) return;

      const date = new Date().toISOString().slice(0, 10);
      setPoster({
        blob,
        url: URL.createObjectURL(blob),
        filename: `aura-mirror-${date}.jpg`,
      });
      resetGesture();
      stopCamera();
      setStage("result");
    } catch (caughtError) {
      if (captureRequest !== captureRequestRef.current) return;

      console.error("Poster generation failed", caughtError);
      setCaptureError("海报生成失败，请保持画面稳定后重新尝试。");
      setStage("live");
    }
  }, [resetGesture, stopCamera]);

  if (stage === "result" && poster) {
    return (
      <ResultPoster
        poster={poster}
        onRetry={enterMirror}
        onExit={exitMirror}
      />
    );
  }

  if (stage === "requesting-camera") {
    return (
      <main className="aura-shell loading-screen" aria-live="polite">
        <div className="loading-copy">
          <div className="loading-glyph" aria-hidden="true" />
          <h1>正在连接镜面</h1>
          <p>请在系统提示中允许摄像头访问</p>
        </div>
      </main>
    );
  }

  if (stage === "error") {
    return (
      <main className="aura-shell error-screen">
        <section className="error-card" aria-labelledby="camera-error-title">
          <div className="error-symbol" aria-hidden="true"><LockIcon /></div>
          <h1 id="camera-error-title">镜面连接失败</h1>
          <p>{error ?? "无法访问摄像头，请检查浏览器权限后重试。"}</p>
          <div className="error-actions">
            <button className="primary-button" type="button" onClick={enterMirror}>
              <span>重新尝试</span>
              <span className="button-arrow" aria-hidden="true">↗</span>
            </button>
            <button className="secondary-button" type="button" onClick={exitMirror}>返回首页</button>
          </div>
        </section>
      </main>
    );
  }

  if (["live", "countdown", "capturing"].includes(stage) && stream) {
    return (
      <main className="camera-stage">
        <CameraView stream={stream} videoRef={videoRef} />
        <div className="camera-grade" aria-hidden="true" />
        <AuraCanvas
          canvasRef={auraCanvasRef}
          frame={gestureRecognition.frame}
          stable={stableGesture}
        />
        {debugEnabled ? <HandLandmarkOverlay frame={gestureRecognition.frame} /> : null}
        <div className="camera-interface">
          <header className="camera-header">
            <div className="live-status"><span className="live-dot" />MIRROR ONLINE</div>
            <button className="icon-button" type="button" onClick={exitMirror} aria-label="关闭摄像头并返回首页">
              <CloseIcon />
            </button>
          </header>
          <div className="camera-guide" aria-hidden="true" />
          <footer className="camera-footer">
            <button
              className="shutter-button"
              type="button"
              onClick={beginCountdown}
              disabled={stage !== "live"}
              aria-label="开始三秒倒计时并拍摄"
            >
              <span />
            </button>
            {captureError ? (
              <div className="gesture-notice gesture-error">{captureError}</div>
            ) : (
              <GestureHud
                frame={gestureRecognition.frame}
                stable={stableGesture}
                isReady={gestureRecognition.isReady}
                error={gestureRecognition.error}
              />
            )}
          </footer>
        </div>
        {stage === "countdown" ? <CountdownOverlay onComplete={captureFrame} /> : null}
        {stage === "capturing" ? (
          <div className="capture-overlay" aria-live="polite">
            <span />
            正在凝结你的能量
          </div>
        ) : null}
      </main>
    );
  }

  return (
    <main className="aura-shell landing-screen">
      <header className="topline">
        <span className="topline-mark">LOCAL VISION</span>
        <span>EST. 2026</span>
      </header>

      <section className="hero" aria-labelledby="aura-title">
        <div className="mirror-orbit" aria-hidden="true"><span className="orbit-glint" /></div>
        <div className="hero-copy">
          <p className="eyebrow">灵魂显影镜</p>
          <h1 className="hero-title" id="aura-title">AURA<span>MIRROR</span></h1>
          <p className="hero-description">伸出手，让镜面捕捉此刻环绕你的能量。</p>
        </div>
      </section>

      <footer className="entry-panel">
        <button className="primary-button" type="button" onClick={enterMirror}>
          <span>开始显影</span>
          <span className="button-arrow" aria-hidden="true">↗</span>
        </button>
        <p className="privacy-note"><LockIcon />摄像头画面仅在你的设备上处理</p>
      </footer>
    </main>
  );
}
