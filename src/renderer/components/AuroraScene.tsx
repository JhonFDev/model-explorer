/**
 * AuroraScene Component
 * Renders the Aurora animated background scene from Gentle Shell GPUI
 * Respects prefers-reduced-motion and visibility API
 */

import { useEffect, useRef, useState } from 'react';

interface AuroraSceneProps {
  sceneCode?: string;
  opacity?: number;
  targetFPS?: number;
}

export function AuroraScene({ sceneCode, opacity = 0.5, targetFPS = 20 }: AuroraSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  // Scene parameters (from aurora.js)
  const curtains = [
    { share: 0.42, speed: 0.11, phase: 0, color: '#5cf2b8' },
    { share: 0.36, speed: 0.08, phase: 2.1, color: '#7aa8ff' },
    { share: 0.30, speed: 0.14, phase: 4.2, color: '#b48cff' },
  ];
  const starCount = 140;
  const glowColor = '#5cf2b8';

  useEffect(() => {
    // Check reduced motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };
    mediaQuery.addEventListener('change', handleChange);

    // Visibility API
    const handleVisibilityChange = () => {
      setIsVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let time = 0;
    let running = false;
    let rafId: number | null = null;
    let lastFrameTime = 0;
    const frameInterval = 1000 / targetFPS;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      width = canvas.width = window.innerWidth * dpr;
      height = canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
    };

    const hash = (a: number, b: number, c = 0): number => {
      let h = (a * 12345 + b * 67890 + c * 54321) & 0x7fffffff;
      h = (h ^ (h >>> 13)) * 0x5bd1e995;
      h = (h ^ (h >>> 15)) * 0x5bd1e995;
      const result = (h ^ (h >>> 15)) >>> 0;
      return result / 0x7fffffff;
    };

    const hexToRgba = (hex: string, alpha: number): string => {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    };

    const drawAurora = (t: number) => {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = opacity;
      const W = width;
      const H = height;

      // Stars: fixed positions, twinkling
      for (let i = 0; i < starCount; i++) {
        const x = hash(i, 1) * W;
        const y = hash(i, 2) * H * 0.7;
        const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (0.8 + hash(i, 3) * 2) + i));
        const r = 0.6 + hash(i, 4) * 1.1;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(232, 240, 255, ${0.55 * tw})`;
        ctx.fill();
      }

      // Curtains: overlapping vertical streaks with wave motion
      const step = Math.max(3, W / 360);
      curtains.forEach((curtain, k) => {
        for (let x = -step; x < W + step; x += step) {
          const u = x / W;
          const wave = Math.sin(u * 5 + t * curtain.speed * 6 + curtain.phase) * 0.5 +
                       Math.sin(u * 9 - t * curtain.speed * 4 + curtain.phase * 2) * 0.2;
          const top = H * (0.08 + 0.1 * k + 0.08 * wave);
          const len = H * curtain.share * (0.75 + 0.25 * Math.sin(u * 3 + t * 0.3 + curtain.phase));
          const bright = 0.5 + 0.5 * Math.sin(u * 3.5 + t * curtain.speed * 7 + curtain.phase);
          const a = 0.1 + 0.14 * bright;
          const head = len * 0.18;

          // Fade-in at top
          const grad1 = ctx.createLinearGradient(x, top - head, x, top);
          grad1.addColorStop(0, 'rgba(0,0,0,0)');
          grad1.addColorStop(1, hexToRgba(curtain.color, a));
          ctx.fillStyle = grad1;
          ctx.fillRect(x, top - head, step * 2, head);

          // Main curtain fade-out
          const grad2 = ctx.createLinearGradient(x, top, x, top + len);
          grad2.addColorStop(0, hexToRgba(curtain.color, a));
          grad2.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad2;
          ctx.fillRect(x, top, step * 2, len);
        }
      });

      // Horizon glow: drifting warm glow
      const gx = W * (0.5 + 0.4 * Math.sin(t * 0.05));
      const glow = ctx.createRadialGradient(gx, H * 0.95, 0, gx, H * 0.95, Math.max(W, H) * 0.35);
      glow.addColorStop(0, hexToRgba(glowColor, 0.25));
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      ctx.globalAlpha = 1;
    };

    const drawStaticFallback = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const W = width;
      const H = height;

      // Static sky gradient
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#0b1a2e');
      grad.addColorStop(0.5, '#070a14');
      grad.addColorStop(1, '#05060d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Subtle horizon glow
      const glow = ctx.createRadialGradient(W * 0.5, H * 0.95, 0, W * 0.5, H * 0.95, Math.max(W, H) * 0.35);
      glow.addColorStop(0, 'rgba(92, 242, 184, 0.15)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
    };

    const animate = (now: number) => {
      if (!running || !isVisible) return;

      const elapsed = now - lastFrameTime;
      if (elapsed >= frameInterval) {
        time += elapsed * 0.001;
        lastFrameTime = now - (elapsed % frameInterval);
        drawAurora(time);
      }
      rafId = requestAnimationFrame(animate);
    };

    const start = () => {
      running = true;
      lastFrameTime = performance.now();
      resize();
      drawAurora(time);
      rafId = requestAnimationFrame(animate);
    };

    const stop = () => {
      running = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    resize();
    window.addEventListener('resize', resize);

    if (!prefersReducedMotion) {
      start();
    } else {
      drawStaticFallback();
    }

    return () => {
      stop();
      window.removeEventListener('resize', resize);
    };
  }, [prefersReducedMotion, isVisible, targetFPS, opacity]);

  if (prefersReducedMotion) {
    return (
      <div
        className="aurora-scene"
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          pointerEvents: 'none',
          background: 'linear-gradient(180deg, var(--sky-0), var(--sky-1) 50%, var(--sky-2))',
        }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      className="aurora-scene"
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        display: isVisible ? 'block' : 'none',
      }}
    />
  );
}