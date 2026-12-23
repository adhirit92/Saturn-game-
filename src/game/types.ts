export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type Biome =
  | 'upper_clouds'
  | 'storm_deck'
  | 'metallic_deep'
  | 'enceladus'
  | 'titan';

export interface Stats {
  hull: number;
  thermal: number;
  fuel: number;
  power: number;
}

export type StatKey = keyof Stats;

export interface AtmosphereReading {
  depthKm: number;
  pressureBar: number;
  pressureFormatted: string;
  pressureUnit: string;
  tempK: number;
  tempC: number;
  layerName: string;
  phaseLabel: string;
  dangerLevel: 'nominal' | 'elevated' | 'severe' | 'extreme';
}

export interface ChoiceRequirement {
  stat: StatKey;
  min: number;
  label: string;
}

export interface StoryChoice {
  id: string;
  label: string;
  hint: string;
  nextNodeId: string;
  effects?: Partial<Stats>;
  depthDeltaKm?: number;
  outcomeText?: string;
  discoverLogId?: string;
  requires?: ChoiceRequirement;
  shake?: number;
}

export interface BuoyancyChallengeConfig {
  title: string;
  brief: string;
  durationSec: number;
  gravityPull: number;
  thrustPower: number;
  turbulence: number;
  bandCenter: number;
  bandHalfHeight: number;
  successNodeId: string;
  failNodeId: string;
  successEffects?: Partial<Stats>;
  failEffects?: Partial<Stats>;
  successOutcome: string;
  failOutcome: string;
}

export type EndingId =
  | 'titan_sanctuary'
  | 'enceladus_beacon'
  | 'ring_skimmer'
  | 'metallic_deep_signal'
  | 'crushed_by_saturn';

export interface EndingInfo {
  id: EndingId;
  title: string;
  subtitle: string;
  isVictory: boolean;
  summary: string;
  scienceTakeaway: string;
}

export interface StoryNode {
  id: string;
  chapterLabel: string;
  location: string;
  title: string;
  biome: Biome;
  targetDepthKm: number;
  body: string[];
  discoverLogId?: string;
  ambientShake?: number;
  choices: StoryChoice[];
  buoyancyChallenge?: BuoyancyChallengeConfig;
  ending?: EndingInfo;
}

export interface ScienceLog {
  id: string;
  number: string;
  title: string;
  category: 'Interior' | 'Atmosphere' | 'Physics' | 'Moons';
  summary: string;
  detail: string;
}

export interface GameState {
  phase: GamePhase;
  currentNodeId: string;
  stats: Stats;
  depthKm: number;
  maxDepthKm: number;
  peakPressureBar: number;
  turnsTaken: number;
  discoveredLogIds: string[];
  lastOutcome: string | null;
  lastEffects: Partial<Stats> | null;
  newlyDiscoveredLogId: string | null;
  ending: EndingInfo | null;
  defeatReason: string | null;
  buoyancyActive: boolean;
  history: string[];
}

export interface RunSnapshot {
  ending: EndingInfo;
  maxDepthKm: number;
  peakPressureFormatted: string;
  peakPressureUnit: string;
  logsFound: number;
  totalLogs: number;
  turnsTaken: number;
  stats: Stats;
  defeatReason: string | null;
}

export interface PersistentProgress {
  discoveredLogIds: string[];
  unlockedEndings: EndingId[];
  bestMaxDepthKm: number;
  runsCompleted: number;
}

export interface BuoyancyState {
  altitude: number; // 0 (crushing bottom) to 1 (safe upper edge)
  velocity: number;
  bandCenter: number;
  elapsed: number;
  integrityBuffer: number; // 0..100 stability score
  outOfBandTime: number;
  finished: boolean;
  succeeded: boolean;
  timeInBand: number;
}
