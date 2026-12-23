import { BookOpen, Lock } from 'lucide-react';
import { SCIENCE_LOG_BY_ID } from '../game/science';
import { CHAPTERS } from '../game3d/story3d';
import type { ChapterId, SimHudSnapshot } from '../game3d/types';

interface StoryOverlayProps {
  chapterId: ChapterId;
  stage: 'intro' | 'complete';
  hud: SimHudSnapshot;
  onBeginFlight: () => void;
  onSelectChoice: (choiceId: string) => void;
  onOpenDossier: () => void;
}

export function StoryOverlay({
  chapterId,
  stage,
  hud,
  onBeginFlight,
  onSelectChoice,
  onOpenDossier,
}: StoryOverlayProps) {
  const cfg = CHAPTERS[chapterId];
  const logId = stage === 'intro' ? cfg.discoverLogId : cfg.completeLogId;
  const log = logId ? SCIENCE_LOG_BY_ID[logId] : null;
  const title = stage === 'intro' ? cfg.title : cfg.completeTitle;
  const paragraphs = stage === 'intro' ? cfg.introProse : cfg.completeProse;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-start bg-[#07090d]/42 p-4 sm:p-8 lg:p-12"
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-beat-title"
    >
      <div className="animate-panel-enter w-full max-w-[540px] rounded-lg border border-[#f3ead8]/20 bg-[#0b0d12]/90 p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#c7bba7]">
          <span className="text-[#e0a94f]">{cfg.actLabel}</span>
          <span className="text-[#f3ead8]/30" aria-hidden="true">·</span>
          <span>{cfg.locationName}</span>
        </div>

        <h2
          id="story-beat-title"
          className="mt-2 font-display text-2xl font-semibold leading-tight text-[#f3ead8] sm:text-3xl"
          style={{ textWrap: 'balance' }}
        >
          {title}
        </h2>

        <div className="mt-3.5 flex flex-col gap-2.5 text-[15px] leading-[1.65] text-[#dfd5c3]">
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        {log && (
          <button
            type="button"
            onClick={onOpenDossier}
            className="mt-4 flex w-full cursor-pointer items-center justify-between gap-3 rounded border border-[#9fd9ec]/30 bg-[#101822]/90 px-4 py-2.5 text-left transition-colors hover:border-[#9fd9ec]/60"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#9fd9ec]">
                <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Science Log Logged · {log.number}</span>
              </div>
              <p className="mt-0.5 text-sm font-medium text-[#f3ead8]">{log.title}</p>
            </div>
            <span className="shrink-0 font-mono text-xs text-[#9fd9ec]">Read</span>
          </button>
        )}

        {stage === 'intro' ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              data-start="true"
              onClick={onBeginFlight}
              className="min-h-[46px] flex-1 cursor-pointer rounded bg-[#e0a94f] px-6 py-2.5 text-sm font-semibold text-[#0b0d12] transition-colors hover:bg-[#f0c674]"
            >
              {cfg.introActionLabel}
            </button>
          </div>
        ) : (
          <div className="mt-5 flex flex-col gap-2.5" role="group" aria-label="Storyline choices">
            {(cfg.completeChoices ?? []).map((choice, idx) => {
              const locked =
                typeof choice.requiresFuel === 'number' && hud.stats.fuel < choice.requiresFuel;
              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={locked}
                  onClick={() => onSelectChoice(choice.id)}
                  className={`group flex min-h-[50px] w-full cursor-pointer items-start gap-3 rounded border px-4 py-2.5 text-left transition-colors ${
                    locked
                      ? 'cursor-not-allowed border-[#f3ead8]/10 bg-[#0f1219]/65 text-[#7e776a]'
                      : 'border-[#f3ead8]/20 bg-[#141824] text-[#f3ead8] hover:border-[#e0a94f]/75 hover:bg-[#1a1f2d]'
                  }`}
                >
                  <span
                    className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border font-mono text-[11px] tabular-nums ${
                      locked
                        ? 'border-[#f3ead8]/15 text-[#7e776a]'
                        : 'border-[#e0a94f]/45 text-[#e0a94f] group-hover:bg-[#e0a94f] group-hover:text-[#0b0d12]'
                    }`}
                  >
                    {locked ? <Lock className="h-3 w-3" aria-hidden="true" /> : idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{choice.label}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#a99e8b]">
                      {choice.hint}
                      {locked && choice.requiresFuel && (
                        <span className="ml-1.5 text-[#e26d5a]">
                          · Needs {choice.requiresFuel}% fuel
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <p className="mt-4 font-mono text-[11px] text-[#9e9484]">
          {stage === 'intro'
            ? 'WASD / Arrows steer · Space boost · Enter launch'
            : 'Press 1–3 to choose your trajectory'}
        </p>
      </div>
    </div>
  );
}
