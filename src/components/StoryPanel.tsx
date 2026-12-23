import { BookOpen, Lock } from 'lucide-react';
import { formatEffectsSummary, isChoiceAvailable } from '../game/engine';
import { SCIENCE_LOG_BY_ID } from '../game/science';
import type { Stats, StoryNode } from '../game/types';
import { BuoyancyGame } from './BuoyancyGame';

interface StoryPanelProps {
  node: StoryNode;
  stats: Stats;
  lastOutcome: string | null;
  lastEffects: Partial<Stats> | null;
  newlyDiscoveredLogId: string | null;
  paused: boolean;
  onSelectChoice: (choiceId: string) => void;
  onBuoyancyComplete: (succeeded: boolean) => void;
  onOpenDossier: () => void;
}

export function StoryPanel({
  node,
  stats,
  lastOutcome,
  lastEffects,
  newlyDiscoveredLogId,
  paused,
  onSelectChoice,
  onBuoyancyComplete,
  onOpenDossier,
}: StoryPanelProps) {
  const newLog = newlyDiscoveredLogId ? SCIENCE_LOG_BY_ID[newlyDiscoveredLogId] : null;
  const effectNote = formatEffectsSummary(lastEffects ?? undefined);
  const isCompact = Boolean(node.buoyancyChallenge);

  return (
    <section
      key={node.id}
      aria-label={node.title}
      className={`animate-panel-enter story-scroll pointer-events-auto flex max-h-[calc(100dvh-215px)] w-full max-w-[620px] flex-col overflow-y-auto rounded-lg border border-[#f3ead8]/16 bg-[#0b0d12]/88 sm:max-h-[calc(100dvh-146px)] ${
        isCompact ? 'gap-2.5 p-4 sm:p-5' : 'gap-4 p-5 sm:p-7'
      }`}
    >
      {/* Quiet unboxed chapter metadata */}
      <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#c7bba7]">
        <span className="text-[#e0a94f]">{node.chapterLabel}</span>
        <span className="text-[#f3ead8]/30" aria-hidden="true">·</span>
        <span>{node.location}</span>
      </div>

      {/* Title */}
      <h2
        className={`font-display font-semibold leading-tight tracking-tight text-[#f3ead8] ${
          isCompact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
        }`}
        style={{ textWrap: 'balance' }}
      >
        {node.title}
      </h2>

      {/* Previous action feedback */}
      {lastOutcome && (
        <div
          className={`rounded border border-[#f3ead8]/12 bg-[#12151e]/90 text-[#e6dcc9] ${
            isCompact ? 'px-3.5 py-2 text-xs leading-snug' : 'px-4 py-2.5 text-sm leading-relaxed'
          }`}
        >
          <p>{lastOutcome}</p>
          {effectNote && (
            <p className="mt-1 font-mono text-[11px] text-[#e0a94f] tabular-nums">{effectNote}</p>
          )}
        </div>
      )}

      {/* Main story prose */}
      <div
        className={`flex flex-col text-[#dfd5c3] ${
          isCompact ? 'gap-1.5 text-sm leading-[1.52]' : 'gap-3 text-[15px] leading-[1.68] sm:text-base'
        }`}
      >
        {node.body.map((paragraph, idx) => (
          <p key={idx}>{paragraph}</p>
        ))}
      </div>

      {/* Newly discovered astronomy log callout */}
      {newLog && (
        <button
          type="button"
          onClick={onOpenDossier}
          className="flex cursor-pointer items-center justify-between gap-3 rounded border border-[#9fd9ec]/30 bg-[#101822]/90 px-4 py-2.5 text-left transition-colors hover:border-[#9fd9ec]/60"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#9fd9ec]">
              <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Science Log Unlocked · {newLog.number}</span>
            </div>
            <p className="mt-0.5 text-sm font-medium text-[#f3ead8]">{newLog.title}</p>
            <p className="text-xs text-[#b9cde0]">{newLog.summary}</p>
          </div>
          <span className="shrink-0 font-mono text-xs text-[#9fd9ec]">Read</span>
        </button>
      )}

      {/* Optional live Buoyancy Stabilization mini-game inside storm chapters */}
      {node.buoyancyChallenge && (
        <BuoyancyGame
          config={node.buoyancyChallenge}
          paused={paused}
          onComplete={onBuoyancyComplete}
        />
      )}

      {/* Choices */}
      {node.choices.length > 0 && (
        <div className={`flex flex-col ${isCompact ? 'gap-1.5 pt-0' : 'gap-2.5 pt-1'}`} role="group" aria-label="Available actions">
          {node.choices.map((choice, index) => {
            const available = isChoiceAvailable(choice, stats);
            const effectsSummary = formatEffectsSummary(choice.effects);

            return (
              <button
                key={choice.id}
                type="button"
                disabled={!available}
                onClick={() => onSelectChoice(choice.id)}
                className={`group flex w-full cursor-pointer items-start justify-between gap-4 rounded border px-4 text-left transition-all ${
                  isCompact ? 'min-h-[44px] py-2' : 'min-h-[52px] py-3'
                } ${
                  available
                    ? 'border-[#f3ead8]/18 bg-[#131722]/92 text-[#f3ead8] hover:border-[#e0a94f]/75 hover:bg-[#1a1f2d]'
                    : 'cursor-not-allowed border-[#f3ead8]/10 bg-[#0f1219]/65 text-[#7e776a]'
                }`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border font-mono text-[11px] tabular-nums ${
                      available
                        ? 'border-[#e0a94f]/45 text-[#e0a94f] group-hover:bg-[#e0a94f] group-hover:text-[#0b0d12]'
                        : 'border-[#f3ead8]/15 text-[#7e776a]'
                    }`}
                  >
                    {available ? index + 1 : <Lock className="h-3 w-3" aria-hidden="true" />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium leading-snug sm:text-[15px]">
                      {choice.label}
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-[#a99e8b]">
                      <span>{choice.hint}</span>
                      {effectsSummary && (
                        <>
                          <span className="mx-1.5 text-[#f3ead8]/25" aria-hidden="true">·</span>
                          <span className={available ? 'text-[#c9b99c]' : 'text-[#7e776a]'}>
                            {effectsSummary}
                          </span>
                        </>
                      )}
                      {!available && choice.requires && (
                        <>
                          <span className="mx-1.5 text-[#f3ead8]/25" aria-hidden="true">·</span>
                          <span className="text-[#e26d5a]">Needs {choice.requires.label}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
