import { useEffect, useRef, useState } from 'react';
import { createBuoyancyState, stepBuoyancyState } from '../game/engine';
import { audioEngine } from '../game/audio';
import type { BuoyancyChallengeConfig } from '../game/types';

interface BuoyancyGameProps {
  config: BuoyancyChallengeConfig;
  paused: boolean;
  onComplete: (succeeded: boolean) => void;
}

/**
 * Interactive real-time buoyancy stabilization micro-game embedded inside high-tension storm chapters.
 * Demonstrates Saturn's core physics: with zero solid ground below, you must trim thrust to hold
 * inside the shifting neutral-buoyancy air pocket.
 */
export function BuoyancyGame({ config, paused, onComplete }: BuoyancyGameProps) {
  const [started, setStarted] = useState(false);
  const [holding, setHolding] = useState(false);
  const holdingRef = useRef(false);
  const pausedRef = useRef(paused);
  const startedRef = useRef(false);
  const completedRef = useRef(false);

  const probeElRef = useRef<HTMLDivElement | null>(null);
  const bandElRef = useRef<HTMLDivElement | null>(null);
  const timerBarRef = useRef<HTMLDivElement | null>(null);
  const integrityBarRef = useRef<HTMLDivElement | null>(null);
  const statusTextRef = useRef<HTMLSpanElement | null>(null);
  const timeTextRef = useRef<HTMLSpanElement | null>(null);
  const integrityTextRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    startedRef.current = started;
  }, [started]);

  // Unified keyboard listener for Space / ArrowUp thrust control
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        if (pausedRef.current) return;
        e.preventDefault();
        if (!startedRef.current) {
          audioEngine.unlock();
          setStarted(true);
          startedRef.current = true;
        }
        if (!holdingRef.current) {
          audioEngine.playThrusterPulse();
        }
        holdingRef.current = true;
        setHolding(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        holdingRef.current = false;
        setHolding(false);
      }
    };
    const clearHold = () => {
      holdingRef.current = false;
      setHolding(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHold);
    document.addEventListener('visibilitychange', clearHold);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHold);
      document.removeEventListener('visibilitychange', clearHold);
    };
  }, []);

  // Isolated 60Hz loop mutating DOM styles directly without calling React setState per frame
  useEffect(() => {
    if (!started) return;
    let sim = createBuoyancyState(config);
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!pausedRef.current && !completedRef.current) {
        sim = stepBuoyancyState(sim, config, dt, holdingRef.current);

        // Position probe vertically (top: 0 = altitude 1, bottom: 100% = altitude 0)
        const probePct = (1 - sim.altitude) * 100;
        if (probeElRef.current) {
          probeElRef.current.style.top = `${probePct}%`;
        }

        const bandTopPct = (1 - (sim.bandCenter + config.bandHalfHeight)) * 100;
        const bandHeightPct = config.bandHalfHeight * 2 * 100;
        if (bandElRef.current) {
          bandElRef.current.style.top = `${bandTopPct}%`;
          bandElRef.current.style.height = `${bandHeightPct}%`;
        }

        const progressPct = (sim.elapsed / config.durationSec) * 100;
        if (timerBarRef.current) {
          timerBarRef.current.style.transform = `scaleX(${Math.max(0, Math.min(1, progressPct / 100))})`;
        }

        if (integrityBarRef.current) {
          integrityBarRef.current.style.transform = `scaleX(${Math.max(0, sim.integrityBuffer / 100)})`;
        }

        const inBand = Math.abs(sim.altitude - sim.bandCenter) <= config.bandHalfHeight;
        if (statusTextRef.current) {
          statusTextRef.current.textContent = inBand ? 'BUOYANT' : sim.altitude < sim.bandCenter ? 'SINKING' : 'OVERSHOOTING';
          statusTextRef.current.style.color = inBand ? '#f0c674' : '#e26d5a';
        }
        if (timeTextRef.current) {
          const left = Math.max(0, config.durationSec - sim.elapsed);
          timeTextRef.current.textContent = `${left.toFixed(1)}s`;
        }
        if (integrityTextRef.current) {
          integrityTextRef.current.textContent = `${Math.round(sim.integrityBuffer)}%`;
        }

        if (sim.finished && !completedRef.current) {
          completedRef.current = true;
          if (sim.succeeded) {
            audioEngine.playLogChime();
          } else {
            audioEngine.playHullStrain();
          }
          onComplete(sim.succeeded);
          return;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [started, config, onComplete]);

  const handlePressStart = () => {
    audioEngine.unlock();
    if (!started) {
      setStarted(true);
      startedRef.current = true;
    }
    holdingRef.current = true;
    setHolding(true);
    audioEngine.playThrusterPulse();
  };

  const handlePressEnd = () => {
    holdingRef.current = false;
    setHolding(false);
  };

  return (
    <div
      className="rounded-lg border border-[#e0a94f]/30 bg-[#0b0d12]/88 p-4"
      data-testid="buoyancy-challenge"
    >
      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-[#f3ead8]">{config.title}</h3>
          <p className="text-xs text-[#c7bba7]">{config.brief}</p>
        </div>
        <div className="flex items-center gap-3.5 font-mono text-xs tabular-nums">
          <span ref={statusTextRef} className="font-medium text-[#f0c674]">
            {started ? 'BUOYANT' : 'READY'}
          </span>
          <span className="text-[#9e9484]">
            Left <strong ref={timeTextRef} className="text-[#f3ead8]">{config.durationSec.toFixed(1)}s</strong>
          </span>
          <span className="text-[#9e9484]">
            Trim <strong ref={integrityTextRef} className="text-[#f3ead8]">100%</strong>
          </span>
        </div>
      </div>

      {/* Vertical altitude chamber */}
      <div className="relative h-36 w-full overflow-hidden rounded border border-[#f3ead8]/15 bg-[#12151e]">
        {/* Top shear danger label */}
        <div className="pointer-events-none absolute inset-x-0 top-1.5 flex justify-between px-3 font-mono text-[10px] tracking-wider text-[#e0a94f]/60 uppercase">
          <span>Upper Jet Shear</span>
          <span>No Solid Ground</span>
        </div>

        {/* Bottom crushing floor danger gradient */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-11"
          style={{ background: 'linear-gradient(to top, rgba(186, 72, 48, 0.42), transparent)' }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-1.5 px-3 font-mono text-[10px] tracking-wider text-[#f3a89a]/80 uppercase">
          Crushing Pressure Abyss
        </div>

        {/* Neutral buoyancy band */}
        <div
          ref={bandElRef}
          className="pointer-events-none absolute inset-x-0 border-y border-[#e0a94f]/70 bg-[#e0a94f]/14"
          style={{
            top: `${(1 - (config.bandCenter + config.bandHalfHeight)) * 100}%`,
            height: `${config.bandHalfHeight * 2 * 100}%`,
          }}
        >
          <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] tracking-wider text-[#f0c674]/85 uppercase">
            Safe Pocket
          </span>
        </div>

        {/* Probe craft */}
        <div
          ref={probeElRef}
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ top: `${(1 - config.bandCenter - 0.04) * 100}%` }}
        >
          <svg width="48" height="32" viewBox="0 0 48 32" fill="none" aria-hidden="true">
            {holding && (
              <path
                d="M20 22 L24 31 L28 22 Z"
                fill="#f0c674"
                opacity="0.9"
              />
            )}
            <ellipse cx="24" cy="14" rx="14" ry="8" fill="#1f2533" stroke="#f3ead8" strokeWidth="1.5" />
            <circle cx="24" cy="14" r="3" fill="#e0a94f" />
            <line x1="7" y1="14" x2="10" y2="14" stroke="#f3ead8" strokeWidth="1.5" />
            <line x1="38" y1="14" x2="41" y2="14" stroke="#f3ead8" strokeWidth="1.5" />
            <path d="M18 21 L15 25 M30 21 L33 25" stroke="#b6ab96" strokeWidth="1.5" />
          </svg>
        </div>
      </div>

      {/* Dual progress meters */}
      <div className="mt-2.5 grid grid-cols-2 gap-4">
        <div>
          <div className="mb-1 flex justify-between font-mono text-[10px] tracking-wider text-[#a99e8b] uppercase">
            <span>Squall Progress</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded bg-[#f3ead8]/10">
            <div
              ref={timerBarRef}
              className="h-full w-full origin-left bg-[#e0a94f]"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        </div>
        <div>
          <div className="mb-1 flex justify-between font-mono text-[10px] tracking-wider text-[#a99e8b] uppercase">
            <span>Trim Margin</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded bg-[#f3ead8]/10">
            <div
              ref={integrityBarRef}
              className="h-full w-full origin-left bg-[#9fd9ec]"
              style={{ transform: 'scaleX(1)' }}
            />
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onPointerDown={handlePressStart}
          onPointerUp={handlePressEnd}
          onPointerLeave={handlePressEnd}
          onPointerCancel={handlePressEnd}
          className={`min-h-[42px] flex-1 cursor-pointer select-none rounded px-5 py-2 text-sm font-semibold transition-colors ${
            holding
              ? 'bg-[#f0c674] text-[#0b0d12]'
              : 'bg-[#e0a94f] text-[#0b0d12] hover:bg-[#f0c674]'
          }`}
        >
          {!started ? 'Begin Trim (or Hold Space)' : holding ? 'Thrusting Upward...' : 'Hold to Fire Thruster'}
        </button>
      </div>
    </div>
  );
}
