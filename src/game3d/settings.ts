export type GraphicsQuality = 'low' | 'medium' | 'high';
export type FlashLevel = 'full' | 'soft' | 'off';

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  screenShake: boolean;
  flashLevel: FlashLevel;
  highContrastHud: boolean;
  volume: number; // 0..1
  muted: boolean;
  haptics: boolean;
  sensitivity: number; // 0.6..1.5
}

export const SETTINGS_STORAGE_KEY = 'below_the_rings_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  graphicsQuality: 'high',
  screenShake: true,
  flashLevel: 'full',
  highContrastHud: false,
  volume: 0.7,
  muted: false,
  haptics: true,
  sensitivity: 1.0,
};

function clampRange(n: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function normalizeSettings(raw: Partial<GameSettings> | null | undefined): GameSettings {
  const src = raw ?? {};
  const graphicsQuality: GraphicsQuality =
    src.graphicsQuality === 'low' || src.graphicsQuality === 'medium' || src.graphicsQuality === 'high'
      ? src.graphicsQuality
      : DEFAULT_SETTINGS.graphicsQuality;

  const flashLevel: FlashLevel =
    src.flashLevel === 'full' || src.flashLevel === 'soft' || src.flashLevel === 'off'
      ? src.flashLevel
      : DEFAULT_SETTINGS.flashLevel;

  return {
    graphicsQuality,
    screenShake: typeof src.screenShake === 'boolean' ? src.screenShake : DEFAULT_SETTINGS.screenShake,
    flashLevel,
    highContrastHud:
      typeof src.highContrastHud === 'boolean'
        ? src.highContrastHud
        : DEFAULT_SETTINGS.highContrastHud,
    volume: Math.round(clampRange(Number(src.volume), 0, 1, DEFAULT_SETTINGS.volume) * 100) / 100,
    muted: typeof src.muted === 'boolean' ? src.muted : DEFAULT_SETTINGS.muted,
    haptics: typeof src.haptics === 'boolean' ? src.haptics : DEFAULT_SETTINGS.haptics,
    sensitivity:
      Math.round(clampRange(Number(src.sensitivity), 0.6, 1.5, DEFAULT_SETTINGS.sensitivity) * 100) /
      100,
  };
}

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return normalizeSettings(JSON.parse(raw) as Partial<GameSettings>);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(normalizeSettings(settings)));
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}
