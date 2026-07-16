"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { mapVideoPointToCover } from "@/lib/camera-crop";
import type { GestureFrame, StableGestureState } from "@/types/aura";

interface AuraCanvasProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  frame: GestureFrame;
  stable: StableGestureState;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  ambient: boolean;
}

export function AuraCanvas({ canvasRef, frame, stable }: AuraCanvasProps) {
  const frameRef = useRef(frame);
  const stableRef = useRef(stable);

  useEffect(() => {
    frameRef.current = frame;
  }, [frame]);

  useEffect(() => {
    stableRef.current = stable;
  }, [stable]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const particles: Particle[] = [];
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lowPowerDevice = (navigator.hardwareConcurrency ?? 4) <= 4;
    const maxParticles = reducedMotion ? 60 : lowPowerDevice ? 120 : 220;
    const ambientTarget = reducedMotion ? 10 : lowPowerDevice ? 16 : 24;
    let width = 0;
    let height = 0;
    let animationFrame = 0;
    let previousTime = performance.now();
    let lastBurstAt = Number.NEGATIVE_INFINITY;
    let lastChargeParticleAt = Number.NEGATIVE_INFINITY;
    let handledVictoryAt: number | null = null;
    let ambientCount = 0;

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const pixelRatio = Math.min(window.devicePixelRatio, 1.25);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const addParticle = (particle: Particle) => {
      particles.push(particle);
      if (particle.ambient) ambientCount += 1;

      if (particles.length > maxParticles) {
        const removed = particles.splice(0, particles.length - maxParticles);
        for (const removedParticle of removed) {
          if (removedParticle.ambient) ambientCount -= 1;
        }
      }
    };

    const addAmbientParticle = () => {
      addParticle({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.08,
        vy: -0.04 - Math.random() * 0.08,
        radius: 0.7 + Math.random() * 1.5,
        life: Number.POSITIVE_INFINITY,
        maxLife: Number.POSITIVE_INFINITY,
        ambient: true,
      });
    };

    const spawnBurst = (x: number, y: number, count: number) => {
      for (let index = 0; index < count; index += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.7 + Math.random() * 2.4;
        const life = 520 + Math.random() * 720;
        addParticle({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 1.1 + Math.random() * 2.5,
          life,
          maxLife: life,
          ambient: false,
        });
      }
    };

    const spawnRing = (x: number, y: number) => {
      const count = reducedMotion ? 20 : 56;
      for (let index = 0; index < count; index += 1) {
        const angle = (index / count) * Math.PI * 2;
        const speed = 1.45 + Math.random() * 0.45;
        const life = 900 + Math.random() * 280;
        addParticle({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 1.2 + Math.random() * 1.8,
          life,
          maxLife: life,
          ambient: false,
        });
      }
    };

    const getHandPosition = () => {
      const currentFrame = frameRef.current;
      const palm = currentFrame.landmarks[9];
      if (
        !palm ||
        currentFrame.videoWidth <= 0 ||
        currentFrame.videoHeight <= 0 ||
        width <= 0 ||
        height <= 0
      ) {
        return null;
      }

      return mapVideoPointToCover({
        normalizedX: palm.x,
        normalizedY: palm.y,
        videoWidth: currentFrame.videoWidth,
        videoHeight: currentFrame.videoHeight,
        viewportWidth: width,
        viewportHeight: height,
      });
    };

    const draw = (now: number) => {
      const delta = Math.min(now - previousTime, 32);
      const frameStep = delta / 16.67;
      previousTime = now;

      if (document.visibilityState === "visible") {
        const hand = getHandPosition();
        const currentStable = stableRef.current;

        while (ambientCount < ambientTarget) {
          addAmbientParticle();
        }

        if (hand && currentStable.gesture === "Open_Palm" && now - lastBurstAt >= 220) {
          spawnBurst(hand.x, hand.y, reducedMotion ? 10 : 26);
          lastBurstAt = now;
        }

        if (hand && currentStable.gesture === "Closed_Fist" && now - lastChargeParticleAt >= 80) {
          spawnBurst(hand.x, hand.y, 2);
          lastChargeParticleAt = now;
        }

        if (
          hand &&
          currentStable.victoryTriggeredAt !== null &&
          currentStable.victoryTriggeredAt !== handledVictoryAt
        ) {
          spawnRing(hand.x, hand.y);
          handledVictoryAt = currentStable.victoryTriggeredAt;
        }

        context.clearRect(0, 0, width, height);
        context.save();
        context.globalCompositeOperation = "lighter";
        context.shadowColor = "rgba(122, 238, 220, 0.65)";
        context.shadowBlur = lowPowerDevice ? 5 : 8;

        for (let index = particles.length - 1; index >= 0; index -= 1) {
          const particle = particles[index];

          if (!particle.ambient) {
            particle.life -= delta;
            if (particle.life <= 0) {
              particles.splice(index, 1);
              continue;
            }
          }

          if (hand && currentStable.gesture === "Closed_Fist" && !particle.ambient) {
            const dx = hand.x - particle.x;
            const dy = hand.y - particle.y;
            const distance = Math.max(Math.hypot(dx, dy), 18);
            particle.vx += (dx / distance) * 0.12;
            particle.vy += (dy / distance) * 0.12;
          }

          particle.vx *= particle.ambient ? 0.999 : 0.985;
          particle.vy *= particle.ambient ? 0.999 : 0.985;
          particle.x += particle.vx * frameStep;
          particle.y += particle.vy * frameStep;

          if (particle.ambient && particle.y < -10) {
            particle.y = height + 10;
            particle.x = Math.random() * width;
          }

          const opacity = particle.ambient
            ? 0.22
            : Math.max(particle.life / particle.maxLife, 0) * 0.88;
          context.beginPath();
          context.fillStyle = `rgba(157, 232, 220, ${opacity})`;
          context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
          context.fill();
        }

        context.restore();
      }

      animationFrame = requestAnimationFrame(draw);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();
    animationFrame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      particles.length = 0;
    };
  }, [canvasRef]);

  return <canvas ref={canvasRef} className="aura-canvas" aria-hidden="true" />;
}
