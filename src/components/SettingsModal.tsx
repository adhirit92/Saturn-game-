import { Eye, Sliders, Volume2, X } from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  type FlashLevel,
  type GameSettings,
  type GraphicsQuality,
} from '../game3d/settings';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

const QUALITY_OPTIONS: { id: GraphicsQuality; label: string; desc: string }[] = [
  { id: 'low', label: 'Low', desc: 'Fast & minimal haze' },
  { id: 'medium', label: 'Medium', desc: 'Balanced visuals' },
  { id: 'high', label: 'High', desc: 'Full detail & shadows' },
];

const FLASH_OPTIONS: { id: FlashLevel; label: string }[] = [
  { id: 'full', label: 'Full' },
  { id: 'soft', label: 'Soft' },
  { id: 'off', label: 'Off' },
];

function ToggleRow({
  label,
  hint,
  checked,
  onToggle,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div>
        <div className="text-sm font-medium text-[#f3ead8]">{label}</div>
        <div className="text-xs text-[#9e9484]">{hint}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full border transition-colors ${
          checked
            ? 'border-[#e0a94f] bg-[#e0a94f]'
            : 'border-[#f3ead8]/25 bg-[#151a26]'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-[#0b0d12] transition-transform ${
            checked ? 'left-6 bg-[#070d19]' : 'left-0.5 bg-[#cbd5e1]'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsModal({ settings, onChange, onClose }: SettingsModalProps) {
  const update = <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => {
    onChange({ ...settings, [key]: val });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070f]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="animate-panel-enter flex max-h-[88vh] w-full max-w-lg flex-col rounded-2xl border border-[#2b374d] bg-[#0a101d] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#f3ead8]/12 px-6 py-4">
          <div>
            <div className="flex items-center gap-2 text-[#e0a94f]">
              <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold tracking-[0.18em] uppercase">
                Settings
              </span>
            </div>
            <h2 id="settings-title" className="mt-1 font-display text-2xl font-semibold text-[#f3ead8]">
              Graphics &amp; Sensory
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#2c384e] bg-[#0e1525] text-[#cbd5e1] transition-colors hover:border-[#e0a94f]/60 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="story-scroll flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Graphics Section */}
          <section>
            <div className="mb-2.5 flex items-center gap-2 text-[#9fd9ec]">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <h3 className="font-mono text-xs font-semibold tracking-wider uppercase">
                Graphics Quality
              </h3>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {QUALITY_OPTIONS.map((opt) => {
                const active = settings.graphicsQuality === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update('graphicsQuality', opt.id)}
                    aria-pressed={active}
                    className={`cursor-pointer rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#e0a94f] bg-[#e0a94f]/16 text-[#f3ead8]'
                        : 'border-[#263248] bg-[#0e1525] text-[#a9b4c6] hover:border-[#f3ead8]/35'
                    }`}
                  >
                    <div className="text-sm font-semibold">{opt.label}</div>
                    <div className="mt-0.5 text-[11px] text-[#8f9ab0]">{opt.desc}</div>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 divide-y divide-[#f3ead8]/10 border-t border-[#f3ead8]/10 pt-1">
              <ToggleRow
                label="Camera Shake"
                hint="Impact shake and turbulence rumble"
                checked={settings.screenShake}
                onToggle={() => update('screenShake', !settings.screenShake)}
              />
              <ToggleRow
                label="High Contrast HUD"
                hint="Darker solid panels and brighter text"
                checked={settings.highContrastHud}
                onToggle={() => update('highContrastHud', !settings.highContrastHud)}
              />
            </div>

            <div className="mt-3 flex items-center justify-between gap-4 border-t border-[#f3ead8]/10 pt-3">
              <div>
                <div className="text-sm font-medium text-[#f3ead8]">Impact Flash</div>
                <div className="text-xs text-[#9e9484]">Red vignette on collisions</div>
              </div>
              <div className="flex gap-1.5">
                {FLASH_OPTIONS.map((f) => {
                  const active = settings.flashLevel === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => update('flashLevel', f.id)}
                      aria-pressed={active}
                      className={`cursor-pointer rounded border px-2.5 py-1 font-mono text-xs transition-colors ${
                        active
                          ? 'border-[#e0a94f] bg-[#e0a94f] font-semibold text-[#0b0d12]'
                          : 'border-[#263248] bg-[#0e1525] text-[#c7bba7] hover:border-[#f3ead8]/35'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Sensory & Audio Section */}
          <section className="border-t border-[#f3ead8]/14 pt-4">
            <div className="mb-2.5 flex items-center gap-2 text-[#9fd9ec]">
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              <h3 className="font-mono text-xs font-semibold tracking-wider uppercase">
                Sensory &amp; Audio
              </h3>
            </div>

            <div className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-baseline justify-between text-sm">
                  <label htmlFor="settings-volume" className="font-medium text-[#f3ead8]">
                    Master Volume
                  </label>
                  <span className="font-mono text-xs text-[#e0a94f] tabular-nums">
                    {settings.muted ? 'Muted' : `${Math.round(settings.volume * 100)}%`}
                  </span>
                </div>
                <input
                  id="settings-volume"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(settings.volume * 100)}
                  onChange={(e) => {
                    const vol = Number(e.target.value) / 100;
                    onChange({ ...settings, volume: vol, muted: vol === 0 });
                  }}
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#1d273a] accent-[#e0a94f]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-baseline justify-between text-sm">
                  <label htmlFor="settings-sensitivity" className="font-medium text-[#f3ead8]">
                    Steering Sensitivity
                  </label>
                  <span className="font-mono text-xs text-[#9fd9ec] tabular-nums">
                    {settings.sensitivity.toFixed(2)}&times;
                  </span>
                </div>
                <input
                  id="settings-sensitivity"
                  type="range"
                  min={60}
                  max={150}
                  step={5}
                  value={Math.round(settings.sensitivity * 100)}
                  onChange={(e) => update('sensitivity', Number(e.target.value) / 100)}
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#1d273a] accent-[#56bdf8]"
                />
              </div>

              <div className="divide-y divide-[#f3ead8]/10 border-t border-[#f3ead8]/10 pt-1">
                <ToggleRow
                  label="Sound & Storm Ambience"
                  hint="Toggle all effects and atmospheric wind audio"
                  checked={!settings.muted}
                  onToggle={() => update('muted', !settings.muted)}
                />
                <ToggleRow
                  label="Haptics / Vibration"
                  hint="Pulse feedback on beacon locks and impacts"
                  checked={settings.haptics}
                  onToggle={() => update('haptics', !settings.haptics)}
                />
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#f3ead8]/12 px-6 py-3.5">
          <button
            type="button"
            onClick={() => onChange(DEFAULT_SETTINGS)}
            className="cursor-pointer rounded px-3 py-2 text-xs font-medium text-[#9e9484] transition-colors hover:text-[#f3ead8]"
          >
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] cursor-pointer rounded-lg bg-[#e0a94f] px-6 py-2 text-sm font-semibold text-[#0b0d12] transition-colors hover:bg-[#f0c674]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
