import { useState } from 'react';
import { TITLE_KEY_ART } from '../game/assets';
import { SCIENCE_LOGS } from '../game/science';

interface TitleScreenProps {
  discoveredCount: number;
  unlockedEndingsCount: number;
  onStart: () => void;
  onOpenDossier: () => void;
}

export function TitleScreen({
  discoveredCount,
  unlockedEndingsCount,
  onStart,
  onOpenDossier,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#0b0d12]">
      {/* Full-bleed Saturn key art */}
      {!imgFailed ? (
        <img
          src={TITLE_KEY_ART}
          alt="Saturn's golden-ochre cloud decks and sweeping icy rings arching behind a drifting research probe"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 74% 62%, #b07a3b 0%, #3d2817 34%, #0b0d12 72%)',
          }}
        />
      )}

      {/* Measured contrast scrim anchored to left negative-space third */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(11,13,18,0.92) 0%, rgba(11,13,18,0.68) 38%, rgba(11,13,18,0.12) 72%, rgba(11,13,18,0.22) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32"
        style={{
          background: 'linear-gradient(to top, rgba(11,13,18,0.88), transparent)',
        }}
      />

      {/* Left-third negative-space title lockup */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between px-6 py-8 sm:px-12 sm:py-12 lg:px-16">
        <div className="flex items-center justify-end">
          <div className="font-mono text-xs tracking-wide text-[#cfc4b2] tabular-nums">
            <span>{discoveredCount}/{SCIENCE_LOGS.length} Science Logs</span>
            {unlockedEndingsCount > 0 && (
              <>
                <span className="mx-2 text-[#f3ead8]/35" aria-hidden="true">·</span>
                <span>{unlockedEndingsCount}/5 Endings</span>
              </>
            )}
          </div>
        </div>

        <div className="max-w-xl">
          {/* Custom inline SVG Title Emblem */}
          <div className="mb-5 flex items-center gap-3 text-[#e0a94f]">
            <svg width="46" height="22" viewBox="0 0 46 22" fill="none" aria-hidden="true">
              <ellipse
                cx="23"
                cy="11"
                rx="20"
                ry="4.5"
                transform="rotate(-14 23 11)"
                stroke="#e0a94f"
                strokeWidth="1.4"
                opacity="0.88"
              />
              <circle cx="23" cy="11" r="6.5" fill="#0b0d12" stroke="#f3ead8" strokeWidth="1.5" />
            </svg>
            <span className="font-mono text-xs tracking-widest text-[#e0a94f] uppercase">
              Saturn Survival Story
            </span>
          </div>

          <h1
            className="font-display text-5xl font-semibold leading-[1.03] tracking-tight text-[#f3ead8] sm:text-6xl lg:text-7xl"
            style={{ textWrap: 'balance' }}
          >
            Below the Rings
          </h1>

          <p className="mt-5 max-w-md text-base leading-relaxed text-[#d4cab8] sm:text-lg">
            There is no ground beneath Saturn’s clouds. Survive the crushing descent—or chart an escape to Enceladus or Titan.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="min-h-[48px] cursor-pointer whitespace-nowrap rounded px-7 py-3 text-sm font-semibold tracking-wide text-[#0b0d12] bg-[#e0a94f] hover:bg-[#f0c674] transition-colors"
            >
              Begin Descent
            </button>

            <button
              type="button"
              onClick={onOpenDossier}
              className="min-h-[48px] cursor-pointer whitespace-nowrap rounded border border-[#f3ead8]/25 bg-[#0b0d12]/55 px-6 py-3 text-sm font-medium text-[#f3ead8] hover:border-[#e0a94f]/65 hover:text-[#f0c674] transition-colors"
            >
              Science Dossier
            </button>
          </div>
        </div>

        {/* Single flat, borderless control hint line */}
        <p className="font-mono text-xs text-[#b6ab96]">
          Enter Start <span className="mx-1.5 text-[#f3ead8]/30" aria-hidden="true">·</span> 1–3 Choose <span className="mx-1.5 text-[#f3ead8]/30" aria-hidden="true">·</span> Space Thrust <span className="mx-1.5 text-[#f3ead8]/30" aria-hidden="true">·</span> Esc Pause
        </p>
      </div>
    </main>
  );
}
