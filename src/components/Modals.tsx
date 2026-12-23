import { X } from 'lucide-react';
import { SCIENCE_LOGS } from '../game/science';
import type { EndingId, RunSnapshot } from '../game/types';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onOpenCredits: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  onResume,
  onRestart,
  onOpenSettings,
  onOpenCredits,
  onReturnTitle,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07090d]/78 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="animate-panel-enter w-full max-w-sm rounded-lg border border-[#f3ead8]/20 bg-[#10131b] p-6">
        <p className="font-mono text-xs tracking-wider text-[#e0a94f] uppercase">Descent Paused</p>
        <h2 id="pause-title" className="mt-1 font-display text-2xl font-semibold text-[#f3ead8]">
          Hold Position
        </h2>
        <p className="mt-2 text-sm text-[#c7bba7]">
          Simulation and storm audio are paused. Your mission progress is waiting.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="min-h-[44px] cursor-pointer rounded bg-[#e0a94f] px-5 py-2.5 text-sm font-semibold text-[#0b0d12] transition-colors hover:bg-[#f0c674]"
          >
            Resume Descent
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[42px] cursor-pointer rounded border border-[#f3ead8]/20 bg-[#161b26] px-4 py-2 text-sm font-medium text-[#f3ead8] transition-colors hover:border-[#e0a94f]/60"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={onOpenCredits}
              className="min-h-[42px] cursor-pointer rounded border border-[#f3ead8]/20 bg-[#161b26] px-4 py-2 text-sm font-medium text-[#f3ead8] transition-colors hover:border-[#e0a94f]/60"
            >
              Credits
            </button>
          </div>
          <button
            type="button"
            onClick={onRestart}
            className="min-h-[44px] cursor-pointer rounded border border-[#f3ead8]/20 bg-[#161b26] px-5 py-2.5 text-sm font-medium text-[#f3ead8] transition-colors hover:border-[#e0a94f]/60"
          >
            Restart Mission
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="min-h-[44px] cursor-pointer rounded px-5 py-2.5 text-sm font-medium text-[#c7bba7] transition-colors hover:text-[#f3ead8]"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
}

interface DossierModalProps {
  discoveredLogIds: string[];
  unlockedEndings: EndingId[];
  bestMaxDepthKm: number;
  onClose: () => void;
}

export function DossierModal({
  discoveredLogIds,
  unlockedEndings,
  bestMaxDepthKm,
  onClose,
}: DossierModalProps) {
  const discoveredSet = new Set(discoveredLogIds);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07090d]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dossier-title"
    >
      <div className="animate-panel-enter flex max-h-[86vh] w-full max-w-2xl flex-col rounded-lg border border-[#f3ead8]/20 bg-[#10131b]">
        <div className="flex items-start justify-between gap-4 border-b border-[#f3ead8]/12 px-6 py-4">
          <div>
            <p className="font-mono text-xs text-[#9fd9ec] tabular-nums">
              {discoveredLogIds.length}/{SCIENCE_LOGS.length} Discovered
              <span className="mx-2 text-[#f3ead8]/30" aria-hidden="true">·</span>
              {unlockedEndings.length}/5 Endings
              {bestMaxDepthKm > 0 && (
                <>
                  <span className="mx-2 text-[#f3ead8]/30" aria-hidden="true">·</span>
                  Best {bestMaxDepthKm.toLocaleString('en-US')} km
                </>
              )}
            </p>
            <h2 id="dossier-title" className="mt-1 font-display text-2xl font-semibold text-[#f3ead8]">
              Saturn Science Dossier
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close science dossier"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded border border-[#f3ead8]/18 text-[#d4cab8] hover:border-[#e0a94f]/65 hover:text-[#f3ead8]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="story-scroll flex-1 space-y-3 overflow-y-auto px-6 py-5">
          {SCIENCE_LOGS.map((log) => {
            const unlocked = discoveredSet.has(log.id);
            return (
              <article
                key={log.id}
                className={`rounded border px-4 py-3.5 ${
                  unlocked
                    ? 'border-[#f3ead8]/16 bg-[#141824]'
                    : 'border-[#f3ead8]/8 bg-[#0d1017]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2 font-mono text-[11px]">
                  <span className={unlocked ? 'text-[#e0a94f]' : 'text-[#6c665c]'}>
                    {log.number} · {log.category}
                  </span>
                  <span className={unlocked ? 'text-[#9fd9ec]' : 'text-[#6c665c]'}>
                    {unlocked ? 'Logged' : 'Locked'}
                  </span>
                </div>
                <h3 className={`mt-1 font-display text-lg font-semibold ${unlocked ? 'text-[#f3ead8]' : 'text-[#7c7569]'}`}>
                  {unlocked ? log.title : 'Undiscovered Entry'}
                </h3>
                <p className={`mt-1 text-sm leading-relaxed ${unlocked ? 'text-[#d4cab8]' : 'text-[#6c665c]'}`}>
                  {unlocked
                    ? log.detail
                    : 'Descend deeper through Saturn’s cloud decks or reach its orbiting moons to unlock this observation.'}
                </p>
              </article>
            );
          })}
        </div>

        <div className="flex justify-end border-t border-[#f3ead8]/12 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] cursor-pointer rounded bg-[#e0a94f] px-5 py-2 text-sm font-semibold text-[#0b0d12] hover:bg-[#f0c674]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

interface EndingModalProps {
  snapshot: RunSnapshot;
  unlockedEndingsCount: number;
  onPlayAgain: () => void;
  onOpenDossier: () => void;
  onReturnTitle: () => void;
}

export function EndingModal({
  snapshot,
  unlockedEndingsCount,
  onPlayAgain,
  onOpenDossier,
  onReturnTitle,
}: EndingModalProps) {
  const { ending } = snapshot;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#07090d]/72 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ending-title"
    >
      <div className="animate-panel-enter w-full max-w-lg rounded-lg border border-[#f3ead8]/22 bg-[#0e1118]/96 p-6 sm:p-8">
        <p
          className={`font-mono text-xs tracking-wider uppercase ${
            ending.isVictory ? 'text-[#e0a94f]' : 'text-[#e26d5a]'
          }`}
        >
          {ending.subtitle}
        </p>

        <h2
          id="ending-title"
          className="mt-1.5 font-display text-3xl font-semibold leading-tight text-[#f3ead8]"
          style={{ textWrap: 'balance' }}
        >
          {ending.title}
        </h2>

        <p className="mt-3 text-[15px] leading-relaxed text-[#dfd5c3]">{ending.summary}</p>

        {snapshot.defeatReason && !ending.isVictory && (
          <p className="mt-2 font-mono text-xs text-[#f28c7a]">{snapshot.defeatReason}</p>
        )}

        {/* Run summary metrics */}
        <div className="mt-5 grid grid-cols-3 gap-3 border-y border-[#f3ead8]/12 py-4 font-mono tabular-nums">
          <div>
            <div className="text-[10px] tracking-wider text-[#9e9484] uppercase">Max Depth</div>
            <div className="mt-0.5 text-lg font-semibold text-[#f3ead8]">
              {snapshot.maxDepthKm.toLocaleString('en-US')}
              <span className="ml-1 text-xs font-normal text-[#9e9484]">km</span>
            </div>
          </div>
          <div>
            <div className="text-[10px] tracking-wider text-[#9e9484] uppercase">Peak Pressure</div>
            <div className="mt-0.5 text-lg font-semibold text-[#f3ead8]">
              {snapshot.peakPressureFormatted}
              <span className="ml-1 text-xs font-normal text-[#9e9484]">
                {snapshot.peakPressureUnit}
              </span>
            </div>
          </div>
          <div>
            <div className="text-[10px] tracking-wider text-[#9e9484] uppercase">Logs Found</div>
            <div className="mt-0.5 text-lg font-semibold text-[#f3ead8]">
              {snapshot.logsFound}
              <span className="text-xs font-normal text-[#9e9484]">/{snapshot.totalLogs}</span>
            </div>
          </div>
        </div>

        {/* Real astronomy takeaway */}
        <p className="mt-4 text-sm leading-relaxed text-[#b6ab96]">
          <strong className="font-medium text-[#e0a94f]">Field Note: </strong>
          {ending.scienceTakeaway}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="min-h-[44px] cursor-pointer rounded bg-[#e0a94f] px-6 py-2.5 text-sm font-semibold text-[#0b0d12] transition-colors hover:bg-[#f0c674]"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onOpenDossier}
            className="min-h-[44px] cursor-pointer rounded border border-[#f3ead8]/22 bg-[#161b26] px-5 py-2.5 text-sm font-medium text-[#f3ead8] transition-colors hover:border-[#9fd9ec]/60 hover:text-[#9fd9ec]"
          >
            Dossier ({unlockedEndingsCount}/5 Endings)
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="min-h-[44px] cursor-pointer rounded px-4 py-2.5 text-sm font-medium text-[#b6ab96] transition-colors hover:text-[#f3ead8]"
          >
            Title
          </button>
        </div>
      </div>
    </div>
  );
}
