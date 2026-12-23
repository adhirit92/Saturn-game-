import type { Biome, EndingId, EndingInfo, Stats } from '../game/types';

export type PlayMode =
  | 'title'
  | 'story' // Narrative beat / branching decision card hovering over live 3D scene
  | 'flying' // Active real-time 3D flight piloting Aurelia-7
  | 'paused'
  | 'gameover';

export type HazardKind = 'ice_shard' | 'lightning_pillar' | 'cryo_geyser' | 'helium_squall';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface FlightEntity {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  kind: 'gate' | HazardKind;
  active: boolean;
  phase: number; // animation phase / telegraph timing
  scale: number;
  telegraphing?: boolean;
}

export interface StoryBeatChoice {
  id: string;
  label: string;
  hint: string;
  nextChapterId: ChapterId;
  effects?: Partial<Stats>;
  requiresFuel?: number;
}

export type ChapterId =
  | 'upper_clouds'
  | 'storm_deck'
  | 'metallic_deep'
  | 'enceladus'
  | 'titan';

export interface ChapterConfig {
  id: ChapterId;
  biome: Biome;
  actLabel: string;
  locationName: string;
  title: string;
  depthKm: number; // -1 = Enceladus, -2 = Titan
  objectiveLabel: string;
  targetCount: number;
  discoverLogId: string;
  introProse: string[];
  introActionLabel: string;
  commsLines: string[]; // Short radio lines triggered as you collect gates
  completeTitle: string;
  completeProse: string[];
  completeLogId?: string;
  completeChoices?: StoryBeatChoice[];
  completeEnding?: EndingInfo;
  // Flight tuning & escalating difficulty
  forwardSpeed: number;
  pressureDrainPerSec: number;
  heatDrainPerSec: number;
  hazardDensity: number;
  gateSpacingZ: number;
  baseThreat: number;
  crosswindStrength: number;
}

export interface FlightInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  boost: boolean;
}

export interface FlightSimState {
  mode: PlayMode;
  chapterId: ChapterId;
  storyStage: 'intro' | 'complete';
  stats: Stats;
  depthKm: number;
  maxDepthKm: number;
  peakPressureBar: number;
  score: number;
  collected: number;
  targetCount: number;
  timeElapsed: number;
  chapterTime: number;
  // Player 3D probe state in local corridor coordinates
  playerX: number; // -14..14
  playerY: number; // 2.5..13.5
  playerVx: number;
  playerVy: number;
  bankRoll: number; // radians
  pitchAngle: number; // radians
  boosting: boolean;
  invulnTimer: number;
  hitstopTimer: number;
  shakeTrauma: number;
  distanceZ: number;
  entities: FlightEntity[];
  nextEntityId: number;
  spawnTimer: number;
  gateTimer: number;
  activeComms: string | null;
  commsTimer: number;
  discoveredLogIds: string[];
  ending: EndingInfo | null;
  defeatReason: string | null;
  lastDamageFlash: number;
  threatLevel: number;
  crosswind: number;
}

export interface SimHudSnapshot {
  mode: PlayMode;
  chapterId: ChapterId;
  storyStage: 'intro' | 'complete';
  stats: Stats;
  depthKm: number;
  maxDepthKm: number;
  collected: number;
  targetCount: number;
  score: number;
  activeComms: string | null;
  discoveredLogIds: string[];
  ending: EndingInfo | null;
  defeatReason: string | null;
  boosting: boolean;
  speedKmh: number;
  damageFlash: number;
  threatLevel: number;
  threatLabel: 'LOW' | 'ELEVATED' | 'SEVERE' | 'EXTREME';
  crosswind: number;
}

export type EndingKey = EndingId;
