import { Award, PenTool, ShieldCheck, X } from 'lucide-react';

interface CreditsModalProps {
  onClose: () => void;
}

export function CreditsModal({ onClose }: CreditsModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070f]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="credits-title"
    >
      <div className="animate-panel-enter w-full max-w-[448px] rounded-2xl border border-[#2b374d] bg-[#070d19] p-6 sm:p-7 shadow-2xl">
        {/* Header Row */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-[#f5a623]">
            <Award className="h-4 w-4" aria-hidden="true" />
            <span className="font-mono text-xs font-semibold tracking-[0.22em] uppercase">
              Credits
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close credits"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#2c384e] bg-[#0e1525] text-[#cbd5e1] transition-colors hover:border-[#f5a623]/60 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Title & Subtitle */}
        <h2
          id="credits-title"
          className="mt-3 text-[28px] font-bold leading-tight tracking-tight text-[#f8fafc] sm:text-[31px]"
        >
          Made by Adhirit Gupta
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[#9ca8bc]">
          Creator, Designer &amp; Developer of{' '}
          <span className="font-medium text-[#56bdf8]">Below the Rings.</span>
        </p>

        {/* Digital Signature Card */}
        <div className="mt-5 rounded-xl border border-[#263248] bg-[#050a14] px-5 pt-4 pb-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-[#56bdf8]">
              <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono text-[10px] font-semibold tracking-[0.14em] uppercase sm:text-[11px]">
                Digital Signature
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[#34d399]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono text-[10px] font-semibold tracking-[0.14em] uppercase sm:text-[11px]">
                Verified Creator
              </span>
            </div>
          </div>

          {/* Glowing gradient cursive signature matching reference */}
          <div className="mt-2 flex items-center justify-center py-2">
            <svg
              viewBox="0 0 420 112"
              className="h-auto w-full max-w-[360px]"
              role="img"
              aria-label="Adhirit Gupta signature"
            >
              <defs>
                <linearGradient id="adhirit-sig-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#f6e9be" />
                  <stop offset="36%" stopColor="#f3b644" />
                  <stop offset="68%" stopColor="#92d19f" />
                  <stop offset="100%" stopColor="#4cc3f7" />
                </linearGradient>
                <filter id="adhirit-sig-glow" x="-15%" y="-25%" width="130%" height="150%">
                  <feGaussianBlur stdDeviation="2.8" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <text
                x="208"
                y="67"
                textAnchor="middle"
                fill="url(#adhirit-sig-grad)"
                filter="url(#adhirit-sig-glow)"
                style={{
                  fontFamily: "'Great Vibes', 'Brush Script MT', cursive",
                  fontSize: '60px',
                  fontWeight: 400,
                }}
              >
                Adhirit Gupta
              </text>

              {/* Sweeping underline flourish & cyan terminal dot */}
              <path
                d="M 32 88 Q 195 75 372 82"
                fill="none"
                stroke="url(#adhirit-sig-grad)"
                strokeWidth="2.8"
                strokeLinecap="round"
                filter="url(#adhirit-sig-glow)"
              />
              <path
                d="M 244 91 Q 322 86 378 78"
                fill="none"
                stroke="url(#adhirit-sig-grad)"
                strokeWidth="1.9"
                strokeLinecap="round"
                opacity="0.88"
              />
              <circle cx="387" cy="75" r="2.7" fill="#56c7fa" filter="url(#adhirit-sig-glow)" />
            </svg>
          </div>

          <div className="my-2.5 border-t border-[#1e293b]" />

          <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.08em] sm:text-[11px]">
            <span className="text-[#8fa0b8] uppercase">Author: ADH-GUPTA</span>
            <span className="font-medium text-[#eab308]">&copy; Adhirit Gupta</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 min-h-[46px] w-full cursor-pointer rounded-xl bg-[#f59e0b] px-5 py-3 text-sm font-bold text-[#070d19] transition-colors hover:bg-[#fbbf24]"
        >
          Close Credits
        </button>
      </div>
    </div>
  );
}
