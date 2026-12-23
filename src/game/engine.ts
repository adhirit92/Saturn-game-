import { computeAtmosphere, SCIENCE_LOGS } from './science';
import { ENDINGS, STARTING_NODE_ID, STORY_NODES } from './story';
import type {
  BuoyancyChallengeConfig,
  BuoyancyState,
  EndingId,
  GameState,
  PersistentProgress,
  RunSnapshot,
  StatKey,
  Stats,
  StoryChoice,
} from './types';

export const STORAGE_KEY = 'below_the_rings_progress_v1';

export const INITIAL_STATS: Stats = {
  hull: 100,
  thermal: 100,
  fuel: 80,
  power: 90,
};

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function clampStat(value: number): number {
  return Math.round(clamp(value, 0, 100));
}

export function applyStatEffects(stats: Stats, effects?: Partial<Stats>): Stats {
  if (!effects) return { ...stats };
  return {
    hull: clampStat(stats.hull + (effects.hull ?? 0)),
    thermal: clampStat(stats.thermal + (effects.thermal ?? 0)),
    fuel: clampStat(stats.fuel + (effects.fuel ?? 0)),
    power: clampStat(stats.power + (effects.power ?? 0)),
  };
}

export function getStatStatus(value: number): 'STABLE' | 'STRAINED' | 'CRITICAL' {
  if (value >= 60) return 'STABLE';
  if (value >= 30) return 'STRAINED';
  return 'CRITICAL';
}

export function isChoiceAvailable(choice: StoryChoice, stats: Stats): boolean {
  if (!choice.requires) return true;
  return stats[choice.requires.stat] >= choice.requires.min;
}

export function formatEffectsSummary(effects?: Partial<Stats>): string {
  if (!effects) return '';
  const labels: Record<StatKey, string> = {
    hull: 'Hull',
    thermal: 'Shield',
    fuel: 'Fuel',
    power: 'Power',
  };
  const parts: string[] = [];
  (Object.keys(labels) as StatKey[]).forEach((key) => {
    const delta = effects[key];
    if (typeof delta === 'number' && delta !== 0) {
      const sign = delta > 0 ? '+' : '';
      parts.push(`${sign}${delta} ${labels[key]}`);
    }
  });
  return parts.join(' · ');
}

export function createInitialGameState(persistedLogs: string[] = []): GameState {
  const startNode = STORY_NODES[STARTING_NODE_ID];
  const initialDepth = startNode.targetDepthKm;
  const atmo = computeAtmosphere(initialDepth);

  return {
    phase: 'title',
    currentNodeId: STARTING_NODE_ID,
    stats: { ...INITIAL_STATS },
    depthKm: initialDepth,
    maxDepthKm: Math.max(0, initialDepth),
    peakPressureBar: atmo.pressureBar,
    turnsTaken: 0,
    discoveredLogIds: Array.from(new Set(persistedLogs)),
    lastOutcome: null,
    lastEffects: null,
    newlyDiscoveredLogId: null,
    ending: null,
    defeatReason: null,
    buoyancyActive: false,
    history: [STARTING_NODE_ID],
  };
}

export function startGame(persistedLogs: string[] = []): GameState {
  const state = createInitialGameState(persistedLogs);
  const startNode = STORY_NODES[STARTING_NODE_ID];
  const discovered = new Set(state.discoveredLogIds);
  let newlyDiscovered: string | null = null;
  if (startNode.discoverLogId && !discovered.has(startNode.discoverLogId)) {
    discovered.add(startNode.discoverLogId);
    newlyDiscovered = startNode.discoverLogId;
  }
  return {
    ...state,
    phase: 'playing',
    discoveredLogIds: Array.from(discovered),
    newlyDiscoveredLogId: newlyDiscovered,
  };
}

export function checkDefeatReason(stats: Stats): string | null {
  if (stats.hull <= 0) return 'Hull integrity collapsed under Saturn’s crushing pressure.';
  if (stats.thermal <= 0) return 'Thermal shielding failed against extreme interior heat.';
  if (stats.power <= 0) return 'Reserve power depleted, leaving buoyancy control dark.';
  return null;
}

export function resolveTransition(
  state: GameState,
  nextNodeId: string,
  effects?: Partial<Stats>,
  depthDeltaKm?: number,
  outcomeText?: string | null,
  explicitLogId?: string,
): GameState {
  const nextNode = STORY_NODES[nextNodeId];
  if (!nextNode) {
    return state;
  }

  const nextStats = applyStatEffects(state.stats, effects);

  // Use node's target depth for major location jumps, or add depth delta cleanly
  let nextDepth = nextNode.targetDepthKm;
  if (nextNode.targetDepthKm >= 0 && typeof depthDeltaKm === 'number' && state.depthKm >= 0) {
    const computed = state.depthKm + depthDeltaKm;
    // Anchor gently near the target node depth if the story jumped biomes
    if (Math.abs(computed - nextNode.targetDepthKm) > 1500) {
      nextDepth = nextNode.targetDepthKm;
    } else {
      nextDepth = Math.max(0, computed);
    }
  }

  const atmo = computeAtmosphere(nextDepth);
  const nextMaxDepth = Math.max(state.maxDepthKm, nextDepth >= 0 ? nextDepth : 0);
  const nextPeakPressure = Math.max(state.peakPressureBar, atmo.pressureBar);

  const discovered = new Set(state.discoveredLogIds);
  let newlyDiscovered: string | null = null;
  if (explicitLogId && !discovered.has(explicitLogId)) {
    discovered.add(explicitLogId);
    newlyDiscovered = explicitLogId;
  }
  if (nextNode.discoverLogId && !discovered.has(nextNode.discoverLogId)) {
    discovered.add(nextNode.discoverLogId);
    newlyDiscovered = nextNode.discoverLogId;
  }

  // Check if node is a deliberate narrative ending first (e.g. metallic_deep_signal)
  if (nextNode.ending) {
    return {
      ...state,
      phase: 'gameover',
      currentNodeId: nextNode.id,
      stats: nextStats,
      depthKm: nextDepth,
      maxDepthKm: nextMaxDepth,
      peakPressureBar: nextPeakPressure,
      turnsTaken: state.turnsTaken + 1,
      discoveredLogIds: Array.from(discovered),
      lastOutcome: outcomeText ?? null,
      lastEffects: effects ?? null,
      newlyDiscoveredLogId: newlyDiscovered,
      ending: nextNode.ending,
      defeatReason: nextNode.ending.isVictory ? null : nextNode.ending.subtitle,
      buoyancyActive: false,
      history: [...state.history, nextNode.id],
    };
  }

  // Check reachable stat-based defeat (no hidden Math.max(1, hp) floor!)
  const defeatReason = checkDefeatReason(nextStats);
  if (defeatReason) {
    return {
      ...state,
      phase: 'gameover',
      currentNodeId: 'ending_crushed',
      stats: nextStats,
      depthKm: nextDepth,
      maxDepthKm: nextMaxDepth,
      peakPressureBar: nextPeakPressure,
      turnsTaken: state.turnsTaken + 1,
      discoveredLogIds: Array.from(discovered),
      lastOutcome: outcomeText ?? defeatReason,
      lastEffects: effects ?? null,
      newlyDiscoveredLogId: newlyDiscovered,
      ending: ENDINGS.crushed_by_saturn,
      defeatReason,
      buoyancyActive: false,
      history: [...state.history, nextNode.id],
    };
  }

  return {
    ...state,
    phase: 'playing',
    currentNodeId: nextNode.id,
    stats: nextStats,
    depthKm: nextDepth,
    maxDepthKm: nextMaxDepth,
    peakPressureBar: nextPeakPressure,
    turnsTaken: state.turnsTaken + 1,
    discoveredLogIds: Array.from(discovered),
    lastOutcome: outcomeText ?? null,
    lastEffects: effects ?? null,
    newlyDiscoveredLogId: newlyDiscovered,
    ending: null,
    defeatReason: null,
    buoyancyActive: Boolean(nextNode.buoyancyChallenge),
    history: [...state.history, nextNode.id],
  };
}

export function applyChoice(state: GameState, choiceId: string): GameState {
  if (state.phase !== 'playing') return state;
  const node = STORY_NODES[state.currentNodeId];
  if (!node) return state;
  const choice = node.choices.find((c) => c.id === choiceId);
  if (!choice) return state;
  if (!isChoiceAvailable(choice, state.stats)) return state;

  return resolveTransition(
    state,
    choice.nextNodeId,
    choice.effects,
    choice.depthDeltaKm,
    choice.outcomeText ?? null,
    choice.discoverLogId,
  );
}

export function createBuoyancyState(config: BuoyancyChallengeConfig): BuoyancyState {
  return {
    altitude: config.bandCenter + 0.04,
    velocity: 0,
    bandCenter: config.bandCenter,
    elapsed: 0,
    integrityBuffer: 100,
    outOfBandTime: 0,
    finished: false,
    succeeded: false,
    timeInBand: 0,
  };
}

/**
 * Pure simulation step for the real-time Buoyancy Stabilization challenge.
 * dt is clamped <= 0.05s to stay rock solid across frame drops or tab switches.
 */
export function stepBuoyancyState(
  prev: BuoyancyState,
  config: BuoyancyChallengeConfig,
  rawDt: number,
  thrusting: boolean,
): BuoyancyState {
  if (prev.finished) return prev;
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  const elapsed = prev.elapsed + dt;

  // Deterministic swirling Saturnian updraft/downdraft wave
  const wave =
    Math.sin(elapsed * 1.4) * config.turbulence * 0.65 +
    Math.sin(elapsed * 3.1 + 0.7) * config.turbulence * 0.35;

  // Gently meandering neutral buoyancy pocket
  const bandCenter = clamp(
    config.bandCenter + Math.sin(elapsed * 0.72) * 0.14 + Math.cos(elapsed * 1.15) * 0.04,
    0.26,
    0.74,
  );

  const accel = (thrusting ? config.thrustPower : 0) - config.gravityPull + wave;
  let velocity = (prev.velocity + accel * dt) * Math.pow(0.24, dt);
  velocity = clamp(velocity, -0.9, 0.9);
  const altitude = clamp(prev.altitude + velocity * dt, 0.02, 0.98);

  const inBand = Math.abs(altitude - bandCenter) <= config.bandHalfHeight;
  let integrityBuffer = prev.integrityBuffer;
  let outOfBandTime = prev.outOfBandTime;
  let timeInBand = prev.timeInBand;

  if (inBand) {
    integrityBuffer = clamp(integrityBuffer + 9 * dt, 0, 100);
    timeInBand += dt;
  } else {
    // Extra penalty if pressed against the crushing floor or tossed into upper shear
    const edgeFactor = altitude < 0.08 || altitude > 0.92 ? 1.55 : 1.0;
    integrityBuffer = clamp(integrityBuffer - 26 * edgeFactor * dt, 0, 100);
    outOfBandTime += dt;
  }

  if (integrityBuffer <= 0) {
    return {
      altitude,
      velocity,
      bandCenter,
      elapsed,
      integrityBuffer: 0,
      outOfBandTime,
      finished: true,
      succeeded: false,
      timeInBand,
    };
  }

  if (elapsed >= config.durationSec) {
    return {
      altitude,
      velocity,
      bandCenter,
      elapsed: config.durationSec,
      integrityBuffer,
      outOfBandTime,
      finished: true,
      succeeded: integrityBuffer >= 25,
      timeInBand,
    };
  }

  return {
    altitude,
    velocity,
    bandCenter,
    elapsed,
    integrityBuffer,
    outOfBandTime,
    finished: false,
    succeeded: false,
    timeInBand,
  };
}

export function completeBuoyancyChallenge(state: GameState, succeeded: boolean): GameState {
  const node = STORY_NODES[state.currentNodeId];
  const cfg = node?.buoyancyChallenge;
  if (!cfg) return state;

  return resolveTransition(
    state,
    succeeded ? cfg.successNodeId : cfg.failNodeId,
    succeeded ? cfg.successEffects : cfg.failEffects,
    succeeded ? 240 : 360,
    succeeded ? cfg.successOutcome : cfg.failOutcome,
  );
}

export function buildRunSnapshot(state: GameState): RunSnapshot {
  const atmo = computeAtmosphere(state.maxDepthKm);
  const ending = state.ending ?? ENDINGS.crushed_by_saturn;
  return {
    ending,
    maxDepthKm: Math.round(state.maxDepthKm),
    peakPressureFormatted: atmo.pressureFormatted,
    peakPressureUnit: atmo.pressureUnit,
    logsFound: state.discoveredLogIds.length,
    totalLogs: SCIENCE_LOGS.length,
    turnsTaken: state.turnsTaken,
    stats: { ...state.stats },
    defeatReason: state.defeatReason,
  };
}

export function loadProgress(): PersistentProgress {
  const fallback: PersistentProgress = {
    discoveredLogIds: [],
    unlockedEndings: [],
    bestMaxDepthKm: 0,
    runsCompleted: 0,
  };
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistentProgress>;
    return {
      discoveredLogIds: Array.isArray(parsed.discoveredLogIds) ? parsed.discoveredLogIds : [],
      unlockedEndings: Array.isArray(parsed.unlockedEndings)
        ? (parsed.unlockedEndings as EndingId[])
        : [],
      bestMaxDepthKm: typeof parsed.bestMaxDepthKm === 'number' ? parsed.bestMaxDepthKm : 0,
      runsCompleted: typeof parsed.runsCompleted === 'number' ? parsed.runsCompleted : 0,
    };
  } catch {
    return fallback;
  }
}

export function saveProgress(progress: PersistentProgress): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or privacy-mode failures cleanly
  }
}

export function mergeProgressAfterRun(
  prev: PersistentProgress,
  state: GameState,
): PersistentProgress {
  const logs = new Set([...prev.discoveredLogIds, ...state.discoveredLogIds]);
  const endings = new Set<EndingId>(prev.unlockedEndings);
  if (state.ending) {
    endings.add(state.ending.id);
  }
  return {
    discoveredLogIds: Array.from(logs),
    unlockedEndings: Array.from(endings),
    bestMaxDepthKm: Math.max(prev.bestMaxDepthKm, Math.round(state.maxDepthKm)),
    runsCompleted: prev.runsCompleted + (state.phase === 'gameover' ? 1 : 0),
  };
}
