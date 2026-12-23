import { useEffect, useRef } from 'react';
import type { Biome } from '../game/types';

interface AtmosphereCanvasProps {
  biome: Biome;
  paused: boolean;
  shakeIntensity: number; // 0..1
  onShakeConsumed?: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  length: number;
}

const POOL_SIZE = 140;

/**
 * Isolated full-viewport 2D canvas rendering live Saturnian/moon atmospheric physics
 * (ammonia ice streaks, storm rain & lightning flashes, helium rain / metallic aurora sparks,
 * Enceladus rising water-plume crystals, Titan hydrocarbon haze & droplets).
 * Uses a fixed pre-allocated particle pool for zero-GC animation.
 */
export function AtmosphereCanvas({
  biome,
  paused,
  shakeIntensity,
}: AtmosphereCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const biomeRef = useRef<Biome>(biome);
  const pausedRef = useRef<boolean>(paused);
  const traumaRef = useRef<number>(0);

  useEffect(() => {
    biomeRef.current = biome;
  }, [biome]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (shakeIntensity > 0) {
      traumaRef.current = Math.min(1, traumaRef.current + shakeIntensity);
    }
  }, [shakeIntensity]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Pre-allocated particle ring buffer
    const pool: Particle[] = Array.from({ length: POOL_SIZE }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 0,
      vy: 0,
      size: 1.5,
      alpha: 0.3,
      life: Math.random(),
      maxLife: 1,
      length: 0,
    }));

    const seedParticle = (p: Particle, b: Biome, scatterY = false) => {
      p.life = 0;
      if (b === 'upper_clouds') {
        p.x = scatterY ? Math.random() * width : -30;
        p.y = Math.random() * height;
        p.vx = 48 + Math.random() * 72;
        p.vy = -8 + Math.random() * 16;
        p.size = 1.2 + Math.random() * 2.2;
        p.alpha = 0.14 + Math.random() * 0.25;
        p.length = 18 + Math.random() * 34;
        p.maxLife = 4 + Math.random() * 4;
      } else if (b === 'storm_deck') {
        p.x = Math.random() * (width + 160) - 80;
        p.y = scatterY ? Math.random() * height : -40;
        p.vx = -65 - Math.random() * 90;
        p.vy = 220 + Math.random() * 260;
        p.size = 1 + Math.random() * 1.4;
        p.alpha = 0.18 + Math.random() * 0.28;
        p.length = 14 + Math.random() * 26;
        p.maxLife = 2 + Math.random() * 2;
      } else if (b === 'metallic_deep') {
        p.x = Math.random() * width;
        p.y = scatterY ? Math.random() * height : -20;
        p.vx = (Math.random() - 0.5) * 18;
        p.vy = 65 + Math.random() * 95;
        p.size = 1.5 + Math.random() * 2.2;
        p.alpha = 0.2 + Math.random() * 0.35;
        p.length = 8 + Math.random() * 16;
        p.maxLife = 4 + Math.random() * 3;
      } else if (b === 'enceladus') {
        p.x = Math.random() * width;
        p.y = scatterY ? Math.random() * height : height + 20;
        p.vx = (Math.random() - 0.5) * 18;
        p.vy = -42 - Math.random() * 68;
        p.size = 1 + Math.random() * 2.6;
        p.alpha = 0.18 + Math.random() * 0.32;
        p.length = 0;
        p.maxLife = 6 + Math.random() * 4;
      } else {
        // titan
        p.x = Math.random() * width;
        p.y = scatterY ? Math.random() * height : -20;
        p.vx = 12 + Math.random() * 20;
        p.vy = 24 + Math.random() * 42;
        p.size = 1.2 + Math.random() * 2.4;
        p.alpha = 0.12 + Math.random() * 0.22;
        p.length = 6 + Math.random() * 8;
        p.maxLife = 6 + Math.random() * 4;
      }
    };

    for (let i = 0; i < POOL_SIZE; i++) {
      seedParticle(pool[i], biomeRef.current, true);
    }

    let lastBiome = biomeRef.current;
    let rafId = 0;
    let lastTime = performance.now();
    let lightningFlash = 0;
    let lightningCooldown = 2.8;

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      const currentBiome = biomeRef.current;
      if (currentBiome !== lastBiome) {
        lastBiome = currentBiome;
        for (let i = 0; i < POOL_SIZE; i++) {
          seedParticle(pool[i], currentBiome, true);
        }
      }

      ctx.clearRect(0, 0, width, height);

      if (!pausedRef.current && !prefersReduced) {
        // Decay screen trauma
        if (traumaRef.current > 0) {
          traumaRef.current = Math.max(0, traumaRef.current - dt * 1.6);
        }

        // Subtle lightning pulse in Saturn's storm deck
        if (currentBiome === 'storm_deck') {
          lightningCooldown -= dt;
          if (lightningCooldown <= 0) {
            lightningFlash = 0.3 + Math.random() * 0.25;
            lightningCooldown = 3.2 + Math.random() * 5.2;
          }
          if (lightningFlash > 0) {
            ctx.fillStyle = `rgba(255, 244, 214, ${lightningFlash * 0.26})`;
            ctx.fillRect(0, 0, width, height);
            lightningFlash = Math.max(0, lightningFlash - dt * 1.9);
          }
        }

        const shake = traumaRef.current * traumaRef.current * 8;
        if (shake > 0.2) {
          ctx.save();
          ctx.translate(
            (Math.random() - 0.5) * shake * 2,
            (Math.random() - 0.5) * shake * 2,
          );
        }

        const activeCount = currentBiome === 'enceladus' ? 90 : currentBiome === 'titan' ? 75 : POOL_SIZE;
        ctx.lineCap = 'round';

        for (let i = 0; i < activeCount; i++) {
          const p = pool[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life += dt;

          const outOfBounds =
            p.x < -80 || p.x > width + 80 || p.y < -80 || p.y > height + 80 || p.life > p.maxLife;
          if (outOfBounds) {
            seedParticle(p, currentBiome, false);
          }

          if (currentBiome === 'upper_clouds') {
            ctx.strokeStyle = `rgba(244, 226, 186, ${p.alpha})`;
            ctx.lineWidth = p.size;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - p.length, p.y - p.vy * 0.08);
            ctx.stroke();
          } else if (currentBiome === 'storm_deck') {
            ctx.strokeStyle = `rgba(232, 184, 128, ${p.alpha})`;
            ctx.lineWidth = p.size;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x + p.vx * 0.06, p.y + p.length);
            ctx.stroke();
          } else if (currentBiome === 'metallic_deep') {
            ctx.strokeStyle =
              i % 3 === 0
                ? `rgba(148, 210, 240, ${p.alpha * 0.85})`
                : `rgba(236, 178, 92, ${p.alpha})`;
            ctx.lineWidth = p.size * 0.8;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x, p.y + p.length);
            ctx.stroke();
          } else if (currentBiome === 'enceladus') {
            ctx.fillStyle = `rgba(202, 240, 255, ${p.alpha})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = `rgba(236, 165, 92, ${p.alpha})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (shake > 0.2) {
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="atmosphere-canvas"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
