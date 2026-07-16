"use client";

import Image from "next/image";
import { useState } from "react";
import type { PosterAsset } from "@/types/aura";

interface ResultPosterProps {
  poster: PosterAsset;
  onRetry: () => void;
  onExit: () => void;
}

export function ResultPoster({ poster, onRetry, onExit }: ResultPosterProps) {
  const [shareMessage, setShareMessage] = useState<string | null>(null);

  const savePoster = () => {
    const link = document.createElement("a");
    link.href = poster.url;
    link.download = poster.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const sharePoster = async () => {
    const file = new File([poster.blob], poster.filename, {
      type: poster.blob.type || "image/jpeg",
    });

    if (!navigator.share || !navigator.canShare?.({ files: [file] })) {
      setShareMessage("当前浏览器不支持图片分享，请使用保存图片。");
      return;
    }

    try {
      await navigator.share({
        files: [file],
        title: "AURA MIRROR｜今日气场",
      });
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== "AbortError") {
        setShareMessage("分享没有完成，请稍后重试。");
      }
    }
  };

  return (
    <main className="result-screen">
      <header className="result-header">
        <div>
          <p>显影完成</p>
          <h1>你的能量已被记录</h1>
        </div>
        <button className="result-close" type="button" onClick={onExit}>
          退出
        </button>
      </header>

      <section className="poster-frame" aria-label="生成的今日气场海报">
        <Image
          src={poster.url}
          alt="AURA MIRROR 今日气场海报"
          width={540}
          height={720}
          unoptimized
          priority
        />
      </section>

      <div className="result-actions">
        <button className="primary-button" type="button" onClick={savePoster}>
          <span>保存海报</span>
          <span className="button-arrow" aria-hidden="true">↓</span>
        </button>
        <div className="result-secondary-actions">
          <button className="secondary-button" type="button" onClick={sharePoster}>系统分享</button>
          <button className="secondary-button" type="button" onClick={onRetry}>重新显影</button>
        </div>
        {shareMessage ? <p className="share-message">{shareMessage}</p> : null}
      </div>
    </main>
  );
}
