"use client";

import { useEffect, useRef } from "react";

interface OceanFireworksCanvasProps {
  burstTrigger: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
  isConfetti: boolean;
  rotation: number;
  vRot: number;
}

const OCEAN_PALETTE = [
  "#38BDF8",
  "#0EA5E9",
  "#22D3EE",
  "#7DD3FC",
  "#67E8F9",
  "#F8FAFC",
];

export function OceanFireworksCanvas({
  burstTrigger,
}: OceanFireworksCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const list = particlesRef.current;

      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.isConfetti ? 0.08 : 0.14;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.alpha -= p.decay;
        p.rotation += p.vRot;

        if (p.alpha <= 0) {
          list.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.isConfetti ? 6 : 12;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        if (p.isConfetti) {
          ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  useEffect(() => {
    if (burstTrigger <= 0) return;
    const w = window.innerWidth;
    const h = window.innerHeight;

    const spawnBurst = (cx: number, cy: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = 2.5 + Math.random() * 7.5;
        const isConfetti = i % 3 === 0;
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.5,
          alpha: 1,
          decay: isConfetti
            ? 0.006 + Math.random() * 0.005
            : 0.011 + Math.random() * 0.008,
          size: isConfetti ? 4 + Math.random() * 4 : 2 + Math.random() * 2.5,
          color:
            OCEAN_PALETTE[Math.floor(Math.random() * OCEAN_PALETTE.length)],
          isConfetti,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.2,
        });
      }
    };

    // Launch staggered bursts across the stage
    spawnBurst(w * 0.5, h * 0.34, 85);
    const t1 = setTimeout(() => spawnBurst(w * 0.26, h * 0.38, 65), 220);
    const t2 = setTimeout(() => spawnBurst(w * 0.74, h * 0.38, 65), 420);
    const t3 = setTimeout(() => spawnBurst(w * 0.5, h * 0.24, 70), 680);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [burstTrigger]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
      aria-hidden="true"
    />
  );
}
