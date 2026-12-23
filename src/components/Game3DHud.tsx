import { BookOpen, Pause, RotateCcw, Settings, Volume2, VolumeX } from 'lucide-react';
import { getStatStatus } from '../game/engine';
import { computeAtmosphere, SCIENCE_LOGS } from '../game/science';
import type { StatKey } from '../game/types';
import { CHAPTERS } from '../game3d/story3d';
import type { SimHudSnapshot } from '../game3d/types';

interface Game3DHudProps {
  hud: SimHudSnapshot;
  muted: boolean;
  highContrastHud: boolean;
  onToggleMute: () => void;
  onOpenPause: () => void;
  onOpenDossier: () => void;
  onOpenSettings: () => void;
  onRestart: () => void;
  onTouchInput: (key: 'left' | 'right' | 'up' | 'down' | 'boost', pressed: boolean) => void;
}

const STAT_META: { key: StatKey; label: string }[] = [
  { key: 'hull', label: 'Hull' },
  { key: 'thermal', label: 'Shield' },
  { key: 'fuel', label: 'Fuel' },
  { key: 'power', label: 'Power' },
];

export function Game3DHud({
  hud,
  muted,
  highContrastHud,
  onToggleMute,
  onOpenPause,
  onOpenDossier,
  onOpenSettings,
  onRestart,
  onTouchInput,
}: Game3DHudProps) {
  const cfg = CHAPTERS[hud.chapterId];
  const atmo = computeAtmosphere(hud.depthKm);
  const isMoon = cfg.depthKm < 0;
  const panelSurface = highContrastHud
    ? 'border-[#f3ead8]/45 bg-[#05070c]/96'
    : 'border-[#f3ead8]/16 bg-[#0b0d12]/80';

  const pressureTone =
    atmo.dangerLevel === 'extreme'
      ? 'text-[#f28c7a]'
      : atmo.dangerLevel === 'severe'
        ? 'text-[#f0b46b]'
        : 'text-[#f3ead8]';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
      {/* Top perimeter bar: crisp telemetry & compact utility controls */}
      <div
        className={`pointer-events-auto flex flex-wrap items-center justify-between gap-2.5 rounded-lg border px-3.5 py-2 sm:px-4 ${panelSurface}`}
      >
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 font-mono tabular-nums">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[10px] tracking-wider text-[#9e9484] uppercase">
              {isMoon ? 'Moon' : 'Depth'}
            </span>
            <span className="text-sm font-semibold text-[#f3ead8]">
              {isMoon ? atmo.layerName : `${Math.round(hud.depthKm).toLocaleString('en-US')} km`}
            </span>
          </div>

          <div className="flex items-baseline gap-1.5">
            <span className="text-[10px] tracking-wider text-[#9e9484] uppercase">Pressure</span>
            <span className={`text-sm font-semibold ${pressureTone}`}>
              {atmo.pressureFormatted}
              <span className="ml-1 text-[11px] font-normal text-[#9e9484]">
                {atmo.pressureUnit}
              </span>
            </span>
          </div>

          <div className="hidden items-baseline gap-1.5 sm:flex">
            <span className="text-[10px] tracking-wider text-[#9e9484] uppercase">Temp</span>
            <span className="text-sm font-semibold text-[#f3ead8]">
              {atmo.tempK}
              <span className="ml-1 text-[11px] font-normal text-[#9e9484]">K</span>
            </span>
          </div>

          <div className="flex items-baseline gap-1.5">
            <span className="text-[10px] tracking-wider text-[#e0a94f] uppercase">
              {cfg.objectiveLabel}
            </span>
            <span className="text-sm font-semibold text-[#f0c674]">
              {hud.collected}/{hud.targetCount}
            </span>
          </div>

          <div className="hidden items-baseline gap-1.5 lg:flex">
            <span className="text-[10px] tracking-wider text-[#9e9484] uppercase">Threat</span>
            <span
              className={`text-sm font-semibold ${
                hud.threatLabel === 'EXTREME'
                  ? 'text-[#f28c7a]'
                  : hud.threatLabel === 'SEVERE'
                    ? 'text-[#f0b46b]'
                    : hud.threatLabel === 'ELEVATED'
                      ? 'text-[#e8d5a8]'
                      : 'text-[#d8cfc0]'
              }`}
            >
              {hud.threatLabel}
              <span className="ml-1 text-[11px] font-normal text-[#9e9484]">
                {hud.threatLevel.toFixed(1)}×
              </span>
            </span>
          </div>

          {Math.abs(hud.crosswind) >= 1.5 && (
            <div className="hidden items-baseline gap-1 text-[#c9b99c] lg:flex">
              <span className="text-[10px] tracking-wider text-[#9e9484] uppercase">Wind</span>
              <span className="text-xs font-semibold">
                {hud.crosswind > 0 ? '→' : '←'} {Math.abs(hud.crosswind).toFixed(1)}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenDossier();
            }}
            aria-label={`Open science dossier (${hud.discoveredLogIds.length} of ${SCIENCE_LOGS.length})`}
            className="flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded border border-[#f3ead8]/18 bg-[#12151e] px-2.5 font-mono text-xs text-[#f3ead8] hover:border-[#e0a94f]/65"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">
              {hud.discoveredLogIds.length}/{SCIENCE_LOGS.length}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#f3ead8]/18 bg-[#12151e] text-[#d4cab8] hover:border-[#e0a94f]/65 hover:text-[#f3ead8]"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" aria-hidden="true" /> : <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="Restart mission"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#f3ead8]/18 bg-[#12151e] text-[#d4cab8] hover:border-[#e0a94f]/65 hover:text-[#f3ead8]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            aria-label="Open settings"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#f3ead8]/18 bg-[#12151e] text-[#d4cab8] hover:border-[#e0a94f]/65 hover:text-[#f3ead8]"
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenPause();
            }}
            aria-label="Pause game"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#f3ead8]/18 bg-[#12151e] text-[#d4cab8] hover:border-[#e0a94f]/65 hover:text-[#f3ead8]"
          >
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Bottom perimeter dock: live radio line + compact gauges + mobile touch controls */}
      <div className="flex flex-col gap-2">
        {hud.mode === 'flying' && hud.activeComms && (
          <div className="mx-auto max-w-xl rounded border border-[#f3ead8]/14 bg-[#0b0d12]/78 px-4 py-1.5 text-center text-xs text-[#ece3d1] sm:text-sm">
            {hud.activeComms}
          </div>
        )}

        {/* Mobile touch pilot controls */}
        {hud.mode === 'flying' && (
          <div className="pointer-events-auto flex items-center justify-between gap-2 md:hidden">
            <div className="flex gap-1.5">
              {(['left', 'up', 'down', 'right'] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  aria-label={`Steer ${dir}`}
                  onPointerDown={() => onTouchInput(dir, true)}
                  onPointerUp={() => onTouchInput(dir, false)}
                  onPointerLeave={() => onTouchInput(dir, false)}
                  onPointerCancel={() => onTouchInput(dir, false)}
                  className="flex h-11 w-11 select-none items-center justify-center rounded border border-[#f3ead8]/22 bg-[#0b0d12]/80 font-mono text-sm font-semibold text-[#f3ead8] active:bg-[#e0a94f] active:text-[#0b0d12]"
                >
                  {dir === 'left' ? '←' : dir === 'right' ? '→' : dir === 'up' ? '↑' : '↓'}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-label="Boost thruster"
              onPointerDown={() => onTouchInput('boost', true)}
              onPointerUp={() => onTouchInput('boost', false)}
              onPointerLeave={() => onTouchInput('boost', false)}
              onPointerCancel={() => onTouchInput('boost', false)}
              className="h-11 select-none rounded bg-[#e0a94f] px-4 font-mono text-xs font-semibold text-[#0b0d12] uppercase active:bg-[#f0c674]"
            >
              Boost
            </button>
          </div>
        )}

        {/* Unified compact bottom gauge strip */}
        <div
          className={`pointer-events-auto mx-auto grid w-full max-w-4xl grid-cols-2 items-center gap-x-5 gap-y-2 rounded-lg border px-4 py-2 sm:grid-cols-5 ${panelSurface}`}
        >
          {STAT_META.map(({ key, label }) => {
            const val = hud.stats[key];
            const status = getStatStatus(val);
            const barColor =
              status === 'CRITICAL'
                ? 'bg-[#e26d5a]'
                : status === 'STRAINED'
                  ? 'bg-[#e0a94f]'
                  : key === 'power'
                    ? 'bg-[#9fd9ec]'
                    : 'bg-[#e5d5b6]';
            return (
              <div key={key}>
                <div className="mb-1 flex items-baseline justify-between font-mono text-[10px] tabular-nums">
                  <span className="text-[#a99e8b] uppercase tracking-wider">{label}</span>
                  <span className={status === 'CRITICAL' ? 'text-[#f28c7a]' : 'text-[#f3ead8]'}>
                    {val}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={label}
                  aria-valuenow={val}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-1.5 w-full overflow-hidden rounded bg-[#f3ead8]/12"
                >
                  <div
                    className={`h-full origin-left transition-transform duration-150 ${barColor}`}
                    style={{ transform: `scaleX(${Math.max(0, Math.min(1, val / 100))})` }}
                  />
                </div>
              </div>
            );
          })}

          <div className="hidden items-center justify-end gap-3 font-mono text-[11px] tabular-nums sm:flex">
            <span className="text-[#9e9484]">
              <strong className="text-[#e8dcc7]">{hud.speedKmh}</strong> km/h
            </span>
            <span className="text-[#9e9484]">
              Score <strong className="text-[#f3ead8]">{hud.score}</strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
