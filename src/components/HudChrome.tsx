import { BookOpen, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { getStatStatus } from '../game/engine';
import { SCIENCE_LOGS } from '../game/science';
import type { AtmosphereReading, StatKey, Stats } from '../game/types';

interface HudChromeProps {
  atmosphere: AtmosphereReading;
  stats: Stats;
  discoveredCount: number;
  muted: boolean;
  onToggleMute: () => void;
  onOpenPause: () => void;
  onOpenDossier: () => void;
  onRestart: () => void;
}

const STAT_META: { key: StatKey; label: string }[] = [
  { key: 'hull', label: 'Hull' },
  { key: 'thermal', label: 'Shield' },
  { key: 'fuel', label: 'Fuel' },
  { key: 'power', label: 'Power' },
];

export function HudChrome({
  atmosphere,
  stats,
  discoveredCount,
  muted,
  onToggleMute,
  onOpenPause,
  onOpenDossier,
  onRestart,
}: HudChromeProps) {
  const isMoon = atmosphere.layerName.includes('Enceladus') || atmosphere.layerName.includes('Titan');

  const dangerColor =
    atmosphere.dangerLevel === 'extreme'
      ? 'text-[#f28c7a]'
      : atmosphere.dangerLevel === 'severe'
        ? 'text-[#f0b46b]'
        : atmosphere.dangerLevel === 'elevated'
          ? 'text-[#f0c674]'
          : 'text-[#d4cab8]';

  return (
    <div className="pointer-events-none relative z-20 flex w-full flex-col gap-2 px-4 pt-3 sm:px-6 sm:pt-4">
      {/* Row 1: Unified atmospheric telemetry + utility controls */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#f3ead8]/14 bg-[#0b0d12]/88 px-4 py-2.5">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 font-mono tabular-nums">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[10px] tracking-wider text-[#9e9484] uppercase">
              {isMoon ? 'Location' : 'Depth'}
            </span>
            <span className="text-sm font-semibold text-[#f3ead8]">
              {isMoon ? atmosphere.layerName : `${atmosphere.depthKm.toLocaleString('en-US')} km`}
            </span>
          </div>

          <div className="flex items-baseline gap-1.5">
            <span className="text-[10px] tracking-wider text-[#9e9484] uppercase">Pressure</span>
            <span className={`text-sm font-semibold ${dangerColor}`}>
              {atmosphere.pressureFormatted}
              <span className="ml-1 text-[11px] font-normal text-[#9e9484]">
                {atmosphere.pressureUnit}
              </span>
            </span>
          </div>

          <div className="flex items-baseline gap-1.5">
            <span className="text-[10px] tracking-wider text-[#9e9484] uppercase">Temp</span>
            <span className="text-sm font-semibold text-[#f3ead8]">
              {atmosphere.tempK}
              <span className="ml-1 text-[11px] font-normal text-[#9e9484]">K</span>
            </span>
          </div>

          <div className="hidden items-baseline gap-1.5 md:flex">
            <span className="text-[10px] tracking-wider text-[#9e9484] uppercase">State</span>
            <span className="text-xs font-medium text-[#d4cab8]">{atmosphere.phaseLabel}</span>
          </div>
        </div>

        {/* Utility buttons (square icon controls + Science Log) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenDossier();
            }}
            aria-label={`Open science dossier (${discoveredCount} of ${SCIENCE_LOGS.length} discovered)`}
            className="flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded border border-[#f3ead8]/18 bg-[#12151e] px-3 font-mono text-xs text-[#f3ead8] transition-colors hover:border-[#e0a94f]/65 hover:text-[#f0c674]"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">
              {discoveredCount}/{SCIENCE_LOGS.length}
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
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-[#f3ead8]/18 bg-[#12151e] text-[#d4cab8] transition-colors hover:border-[#e0a94f]/65 hover:text-[#f3ead8]"
          >
            {muted ? <VolumeX className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="Restart descent"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-[#f3ead8]/18 bg-[#12151e] text-[#d4cab8] transition-colors hover:border-[#e0a94f]/65 hover:text-[#f3ead8]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenPause();
            }}
            aria-label="Pause game"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-[#f3ead8]/18 bg-[#12151e] text-[#d4cab8] transition-colors hover:border-[#e0a94f]/65 hover:text-[#f3ead8]"
          >
            <Pause className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Row 2: Compact 4-gauge vessel integrity bar */}
      <div className="pointer-events-auto grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border border-[#f3ead8]/12 bg-[#0b0d12]/82 px-4 py-2 sm:grid-cols-4">
        {STAT_META.map(({ key, label }) => {
          const val = stats[key];
          const status = getStatStatus(val);
          const barColor =
            status === 'CRITICAL'
              ? 'bg-[#e26d5a]'
              : status === 'STRAINED'
                ? 'bg-[#e0a94f]'
                : key === 'power'
                  ? 'bg-[#9fd9ec]'
                  : 'bg-[#e5d5b6]';

          const textColor =
            status === 'CRITICAL'
              ? 'text-[#f28c7a]'
              : status === 'STRAINED'
                ? 'text-[#f0c674]'
                : 'text-[#d4cab8]';

          return (
            <div key={key} className="min-w-0">
              <div className="mb-1 flex items-baseline justify-between gap-2 font-mono text-[11px] tabular-nums">
                <span className="text-[#a99e8b] uppercase tracking-wider">{label}</span>
                <span className={textColor}>
                  <strong className="font-semibold text-[#f3ead8]">{val}%</strong>
                  <span className="ml-1.5 hidden text-[10px] lg:inline">
                    {status === 'CRITICAL' ? 'LOW' : status === 'STRAINED' ? 'WARN' : 'OK'}
                  </span>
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
                  className={`h-full origin-left transition-transform duration-300 ${barColor}`}
                  style={{ transform: `scaleX(${Math.max(0, Math.min(1, val / 100))})` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
