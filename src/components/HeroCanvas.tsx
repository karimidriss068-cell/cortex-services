"use client";

import { useEffect, useRef } from "react";

type Particle = {
  x: number;
  y: number;
  size: number;
  speed: number;
  drift: number;
  opacity: number;
};

export default function HeroCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    const count = reduceMotion ? 14 : isMobile ? 18 : 46;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let width = window.innerWidth;
    let height = window.innerHeight;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas!.width = width * dpr;
      canvas!.height = height * dpr;
      canvas!.style.width = `${width}px`;
      canvas!.style.height = `${height}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 13 + Math.random() * 11,
      speed: 0.15 + Math.random() * 0.35,
      drift: (Math.random() - 0.5) * 0.3,
      opacity: 0.08 + Math.random() * 0.18,
    }));

    function paint(animate: boolean) {
      ctx!.clearRect(0, 0, width, height);
      ctx!.textAlign = "center";
      particles.forEach((p) => {
        if (animate) {
          p.y -= p.speed;
          p.x += p.drift;
          if (p.y < -20) {
            p.y = height + 20;
            p.x = Math.random() * width;
          }
        }
        ctx!.font = `500 ${p.size}px var(--font-geist-sans), sans-serif`;
        ctx!.fillStyle = `rgba(217, 184, 114, ${p.opacity})`;
        ctx!.fillText("$", p.x, p.y);
      });
    }

    if (reduceMotion) {
      paint(false);
      return () => window.removeEventListener("resize", resize);
    }

    // Once the real video is actually playing it fully covers this canvas
    // (it sits above it, -z-20 vs -z-30) — keep painting until then, but
    // stop the rAF loop entirely rather than animating invisibly forever.
    const video = canvas.closest("section")?.querySelector("video") ?? null;

    let frame: number | null = null;
    function loop() {
      paint(true);
      frame = requestAnimationFrame(loop);
    }
    function stop() {
      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
    }
    function start() {
      if (frame === null) loop();
    }

    start();
    video?.addEventListener("playing", stop);
    video?.addEventListener("pause", start);
    video?.addEventListener("emptied", start);
    video?.addEventListener("ended", start);
    video?.addEventListener("stalled", start);
    video?.addEventListener("error", start);

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      video?.removeEventListener("playing", stop);
      video?.removeEventListener("pause", start);
      video?.removeEventListener("emptied", start);
      video?.removeEventListener("ended", start);
      video?.removeEventListener("stalled", start);
      video?.removeEventListener("error", start);
    };
  }, []);

  return (
    <canvas ref={canvasRef} className="absolute inset-0 -z-30 h-full w-full" aria-hidden="true" />
  );
}
