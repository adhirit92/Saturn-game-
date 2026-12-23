import { applyStatEffects, checkDefeatReason, clamp } from '../game/engine';
import { computeAtmosphere } from '../game/science';
import { CHAPTERS, CRUSHED_ENDING, METALLIC_SIGNAL_ENDING } from './story3d';
import type {
  ChapterId,
  FlightEntity,
  FlightInput,
  FlightSimState,
  HazardKind,
  SimHudSnapshot,
} from './types';

export const BOUNDS = {
  minX: -12.5,
  maxX: 12.5,
  minY: 2.2,
  maxY: 13.0,
  playerRadius: 1.15,
};

const MAX_Z = 220;

export function createInitialSimState(persistedLogs: string[] = []): FlightSimState {
  const start = CHAPTERS.upper_clouds;
  return {
    mode: 'title',
    chapterId: 'upper_clouds',
    storyStage: 'intro',
    stats: { hull: 100, thermal: 100, fuel: 85, power: 95 },
    depthKm: start.depthKm,
    maxDepthKm: start.depthKm,
    peakPressureBar: computeAtmosphere(start.depthKm).pressureBar,
    score: 0,
    collected: 0,
    targetCount: start.targetCount,
    timeElapsed: 0,
    chapterTime: 0,
    playerX: 0,
    playerY: 7.4,
    playerVx: 0,
    playerVy: 0,
    bankRoll: 0,
    pitchAngle: 0,
    boosting: false,
    invulnTimer: 0,
    hitstopTimer: 0,
    shakeTrauma: 0,
    distanceZ: 0,
    entities: [],
    nextEntityId: 1,
    spawnTimer: 1.2,
    gateTimer: 1.8,
    activeComms: null,
    commsTimer: 0,
    discoveredLogIds: Array.from(new Set(persistedLogs)),
    ending: null,
    defeatReason: null,
    lastDamageFlash: 0,
    threatLevel: start.baseThreat,
    crosswind: 0,
  };
}

export function computeThreatLevel(
  chapterId: ChapterId,
  collected: number,
  chapterTime: number,
): number {
  const cfg = CHAPTERS[chapterId];
  const raw = cfg.baseThreat + collected * 0.16 + chapterTime * 0.018;
  return Math.round(Math.min(3.2, raw) * 100) / 100;
}

export function getThreatLabel(
  threatLevel: number,
): 'LOW' | 'ELEVATED' | 'SEVERE' | 'EXTREME' {
  if (threatLevel >= 2.2) return 'EXTREME';
  if (threatLevel >= 1.65) return 'SEVERE';
  if (threatLevel >= 1.2) return 'ELEVATED';
  return 'LOW';
}

export function enterChapter(
  prev: FlightSimState,
  chapterId: ChapterId,
  effects?: Partial<FlightSimState['stats']>,
  startFlyingImmediately = false,
): FlightSimState {
  const cfg = CHAPTERS[chapterId];
  const nextStats = applyStatEffects(prev.stats, effects);
  const discovered = new Set(prev.discoveredLogIds);
  discovered.add(cfg.discoverLogId);

  const atmo = computeAtmosphere(cfg.depthKm);
  const defeatReason = checkDefeatReason(nextStats);
  if (defeatReason) {
    return {
      ...prev,
      mode: 'gameover',
      chapterId,
      stats: nextStats,
      ending: CRUSHED_ENDING,
      defeatReason,
      discoveredLogIds: Array.from(discovered),
    };
  }

  return {
    ...prev,
    mode: startFlyingImmediately ? 'flying' : 'story',
    chapterId,
    storyStage: 'intro',
    stats: nextStats,
    depthKm: cfg.depthKm,
    maxDepthKm: Math.max(prev.maxDepthKm, cfg.depthKm >= 0 ? cfg.depthKm : 0),
    peakPressureBar: Math.max(prev.peakPressureBar, atmo.pressureBar),
    collected: 0,
    targetCount: cfg.targetCount,
    chapterTime: 0,
    playerX: 0,
    playerY: 7.4,
    playerVx: 0,
    playerVy: 0,
    bankRoll: 0,
    pitchAngle: 0,
    boosting: false,
    invulnTimer: 0.8,
    hitstopTimer: 0,
    shakeTrauma: 0,
    entities: createStarterEntities(chapterId, prev.nextEntityId),
    nextEntityId: prev.nextEntityId + 6,
    spawnTimer: 1.6,
    gateTimer: 4.0,
    activeComms: cfg.commsLines[0] ?? null,
    commsTimer: 4.5,
    discoveredLogIds: Array.from(discovered),
    ending: null,
    defeatReason: null,
    lastDamageFlash: 0,
    threatLevel: cfg.baseThreat,
    crosswind: 0,
  };
}

export function startNewMission(persistedLogs: string[] = []): FlightSimState {
  const base = createInitialSimState(persistedLogs);
  return enterChapter(base, 'upper_clouds');
}

export function beginFlyingChapter(state: FlightSimState): FlightSimState {
  if (state.mode !== 'story' || state.storyStage !== 'intro') return state;
  const cfg = CHAPTERS[state.chapterId];
  return {
    ...state,
    mode: 'flying',
    activeComms: cfg.commsLines[0] ?? null,
    commsTimer: 4.5,
    invulnTimer: 0.8,
  };
}

export function selectChapterChoice(state: FlightSimState, choiceId: string): FlightSimState {
  if (state.mode !== 'story' || state.storyStage !== 'complete') return state;
  const cfg = CHAPTERS[state.chapterId];
  const choice = cfg.completeChoices?.find((c) => c.id === choiceId);
  if (!choice) return state;
  if (typeof choice.requiresFuel === 'number' && state.stats.fuel < choice.requiresFuel) {
    return state;
  }

  // Special ending choice inside Metallic Hydrogen abyss
  if (choice.id === 'beam_signal') {
    return {
      ...state,
      mode: 'gameover',
      score: state.score + 1000,
      ending: METALLIC_SIGNAL_ENDING,
      defeatReason: null,
    };
  }

  return enterChapter(state, choice.nextChapterId, choice.effects, false);
}

function pickHazardKind(chapterId: ChapterId, seed: number): HazardKind {
  if (chapterId === 'storm_deck') return seed % 2 === 0 ? 'lightning_pillar' : 'ice_shard';
  if (chapterId === 'metallic_deep') return seed % 2 === 0 ? 'helium_squall' : 'lightning_pillar';
  if (chapterId === 'enceladus') return seed % 2 === 0 ? 'cryo_geyser' : 'ice_shard';
  return 'ice_shard';
}

function createStarterEntities(chapterId: ChapterId, startId: number): FlightEntity[] {
  const list: FlightEntity[] = [];
  // First clear welcoming telemetry gate right ahead in open view!
  list.push({
    id: startId,
    x: 0,
    y: 7.4,
    z: -62,
    vx: 0,
    vy: 0,
    vz: 0,
    radius: 3.1,
    kind: 'gate',
    active: true,
    phase: 0,
    scale: 1,
  });

  // Two gentle side hazards well clear of the center spawn lane
  const k1 = pickHazardKind(chapterId, 1);
  list.push({
    id: startId + 1,
    x: -7.6,
    y: k1 === 'lightning_pillar' || k1 === 'cryo_geyser' ? 0 : 7.0,
    z: -88,
    vx: 0,
    vy: 0,
    vz: 0,
    radius: k1 === 'lightning_pillar' || k1 === 'cryo_geyser' ? 2.1 : 1.7,
    kind: k1,
    active: true,
    phase: 0.4,
    scale: 1,
    telegraphing: false,
  });

  const k2 = pickHazardKind(chapterId, 2);
  list.push({
    id: startId + 2,
    x: 8.2,
    y: k2 === 'lightning_pillar' || k2 === 'cryo_geyser' ? 0 : 8.5,
    z: -115,
    vx: 0,
    vy: 0,
    vz: 0,
    radius: k2 === 'lightning_pillar' || k2 === 'cryo_geyser' ? 2.1 : 1.75,
    kind: k2,
    active: true,
    phase: 1.5,
    scale: 1.05,
    telegraphing: false,
  });

  return list;
}

// Deterministic pseudo-random helper so unit tests stay reproducible
function pseudoRand(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Pure simulation tick for real-time 3D flight, hazard spawning, collisions, and chapter progression.
 * dt is always clamped <= 0.05s for rock-solid physics across slow frames or tab switches.
 */
export function stepFlightSim(
  prev: FlightSimState,
  input: FlightInput,
  rawDt: number,
  sensitivity = 1.0,
): FlightSimState {
  if (prev.mode !== 'flying') return prev;
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  const cfg = CHAPTERS[prev.chapterId];
  const sens = clamp(sensitivity, 0.6, 1.5);

  // Brief impact hitstop freeze (decays trauma & flash smoothly while pausing actors)
  if (prev.hitstopTimer > 0) {
    return {
      ...prev,
      hitstopTimer: Math.max(0, prev.hitstopTimer - dt),
      shakeTrauma: Math.max(0, prev.shakeTrauma - dt * 1.4),
      lastDamageFlash: Math.max(0, prev.lastDamageFlash - dt * 2.5),
    };
  }

  const chapterTime = prev.chapterTime + dt;
  const threatLevel = computeThreatLevel(prev.chapterId, prev.collected, chapterTime);
  const speedScale = 1 + (threatLevel - cfg.baseThreat) * 0.24;

  const canBoost = input.boost && prev.stats.fuel > 1;
  const speed = cfg.forwardSpeed * speedScale * (canBoost ? 1.52 : 1.0);
  const lateralAccel = (canBoost ? 50 : 40) * sens;
  const verticalAccel = (canBoost ? 35 : 29) * sens;

  // Dynamic crosswind shear that intensifies as you descend deeper into Saturn
  const crosswind =
    Math.sin(chapterTime * 0.55 + prev.timeElapsed * 0.2) *
    cfg.crosswindStrength *
    (0.65 + (threatLevel - 1) * 0.35);

  let ax = crosswind;
  let ay = 0;
  if (input.left) ax -= lateralAccel;
  if (input.right) ax += lateralAccel;
  if (input.up) ay += verticalAccel;
  if (input.down) ay -= verticalAccel;

  const maxVx = 20 * (0.85 + sens * 0.15);
  const maxVy = 15 * (0.85 + sens * 0.15);
  const damp = Math.pow(0.06, dt);
  const playerVx = clamp((prev.playerVx + ax * dt) * (input.left || input.right ? Math.pow(0.28, dt) : damp), -maxVx, maxVx);
  const playerVy = clamp((prev.playerVy + ay * dt) * (ay === 0 ? damp : Math.pow(0.28, dt)), -maxVy, maxVy);

  let playerX = prev.playerX + playerVx * dt;
  let playerY = prev.playerY + playerVy * dt;
  playerX = clamp(playerX, BOUNDS.minX, BOUNDS.maxX);
  playerY = clamp(playerY, BOUNDS.minY, BOUNDS.maxY);

  // Subtle banking & pitch attitude for dynamic 3D probe feel
  const targetRoll = -playerVx * 0.038;
  const targetPitch = playerVy * 0.03;
  const kRot = 1 - Math.exp(-8.5 * dt);
  const bankRoll = prev.bankRoll + (targetRoll - prev.bankRoll) * kRot;
  const pitchAngle = prev.pitchAngle + (targetPitch - prev.pitchAngle) * kRot;

  // Environmental survival drain scales gently with threat pressure
  const drainMult = 1 + (threatLevel - cfg.baseThreat) * 0.28;
  let hull = prev.stats.hull;
  let thermal = prev.stats.thermal;
  let fuel = prev.stats.fuel;
  let power = prev.stats.power;

  if (canBoost) {
    fuel = Math.max(0, fuel - 9.0 * dt);
  }
  if (cfg.pressureDrainPerSec > 0) {
    hull = Math.max(0, hull - cfg.pressureDrainPerSec * drainMult * dt);
  }
  if (cfg.heatDrainPerSec > 0) {
    thermal = Math.max(0, thermal - cfg.heatDrainPerSec * drainMult * dt);
  }
  power = Math.max(0, power - 0.22 * drainMult * dt);

  let score = prev.score + speed * dt * 0.45 * threatLevel;
  let collected = prev.collected;
  let shakeTrauma = Math.max(0, prev.shakeTrauma - dt * 1.45);
  let invulnTimer = Math.max(0, prev.invulnTimer - dt);
  let hitstopTimer = 0;
  let lastDamageFlash = Math.max(0, prev.lastDamageFlash - dt * 2.8);
  let activeComms = prev.activeComms;
  let commsTimer = Math.max(0, prev.commsTimer - dt);
  if (commsTimer === 0 && activeComms) {
    activeComms = null;
  }

  // Advance & collide entities
  let entities: FlightEntity[] = [];
  let tookHit = false;
  let hitGate = false;

  for (let i = 0; i < prev.entities.length; i++) {
    const e = prev.entities[i];
    if (!e.active) continue;
    const z = e.z + speed * dt;
    const phase = e.phase + dt;
    if (z > 24 || z < -MAX_Z) continue;

    // Lateral drift on moving hazards & late-act oscillating telemetry gates
    let x = e.x;
    let vx = e.vx;
    let y = e.y;
    if (e.kind === 'helium_squall') {
      x = clamp(e.x + Math.sin(phase * 1.95) * (5.5 + threatLevel * 1.8) * dt, BOUNDS.minX + 1, BOUNDS.maxX - 1);
    } else if (e.kind === 'gate' && e.vx !== 0) {
      x += vx * dt;
      if (x > BOUNDS.maxX - 3.6 || x < BOUNDS.minX + 3.6) {
        vx = -vx;
        x = clamp(x, BOUNDS.minX + 3.6, BOUNDS.maxX - 3.6);
      }
      y = clamp(e.y + Math.sin(phase * 1.6) * 0.8 * dt, BOUNDS.minY + 1.8, BOUNDS.maxY - 1.8);
    } else if (vx !== 0) {
      x += vx * dt;
      if (x > BOUNDS.maxX - 1.2 || x < BOUNDS.minX + 1.2) {
        vx = -vx;
        x = clamp(x, BOUNDS.minX + 1.2, BOUNDS.maxX - 1.2);
      }
    }

    const telegraphing =
      (e.kind === 'lightning_pillar' || e.kind === 'cryo_geyser') &&
      z > -95 &&
      z < -24;

    // Collision check around player Z = 0
    if (Math.abs(z) < (e.kind === 'gate' ? 3.5 : 2.35)) {
      if (e.kind === 'gate') {
        const dx = playerX - x;
        const dy = playerY - y;
        const dist = Math.hypot(dx, dy);
        if (dist < e.radius + BOUNDS.playerRadius + 0.65) {
          collected += 1;
          score += Math.round(250 * threatLevel) + (canBoost ? 100 : 0);
          hitGate = true;
          // Tighter recovery so late chapters demand precision dodging
          fuel = Math.min(100, fuel + 5);
          power = Math.min(100, power + 4);
          const line = cfg.commsLines[Math.min(collected, cfg.commsLines.length - 1)];
          if (line) {
            activeComms = line;
            commsTimer = 4.2;
          }
          continue; // consume gate
        }
      } else if (invulnTimer <= 0) {
        const isColumn = e.kind === 'lightning_pillar' || e.kind === 'cryo_geyser';
        const dx = playerX - x;
        const hitDist = isColumn ? Math.abs(dx) : Math.hypot(dx, playerY - y);
        if (hitDist < e.radius + BOUNDS.playerRadius * 0.78) {
          const dmgScale = Math.min(1.45, 0.95 + (threatLevel - 1) * 0.28);
          const baseDmg =
            e.kind === 'lightning_pillar'
              ? 24
              : e.kind === 'cryo_geyser'
                ? 20
                : e.kind === 'helium_squall'
                  ? 18
                  : 15;
          hull = Math.max(0, hull - Math.round(baseDmg * dmgScale));
          thermal = Math.max(0, thermal - Math.round((e.kind === 'lightning_pillar' ? 16 : 8) * dmgScale));
          invulnTimer = Math.max(0.75, 1.05 - (threatLevel - 1) * 0.14);
          hitstopTimer = 0.045;
          shakeTrauma = Math.min(1, shakeTrauma + 0.8);
          lastDamageFlash = 0.9;
          tookHit = true;
          activeComms = 'Warning: Impact detected! Check hull integrity.';
          commsTimer = 2.8;
          continue;
        }
      }
    }

    entities.push({ ...e, x, y, vx, z, phase, telegraphing });
  }

  // Spawn escalating hazard waves ahead in -Z (always preserving a guaranteed flyable lane!)
  let nextEntityId = prev.nextEntityId;
  let spawnTimer = prev.spawnTimer - dt;
  const spawnInterval = Math.max(0.46, 1.28 / (cfg.hazardDensity * (0.92 + threatLevel * 0.34)));

  if (spawnTimer <= 0) {
    spawnTimer = spawnInterval;
    const r1 = pseudoRand(nextEntityId * 1.7 + chapterTime);
    const r2 = pseudoRand(nextEntityId * 3.1 + prev.distanceZ);
    const safeLaneX = (r1 * 2 - 1) * (BOUNDS.maxX - 3.6);
    const safeGapHalf = Math.max(3.3, 4.4 - (threatLevel - 1) * 0.45);

    const waveCount = threatLevel >= 2.0 ? 3 : threatLevel >= 1.32 ? 2 : 1;
    for (let w = 0; w < waveCount; w++) {
      const rw1 = pseudoRand(nextEntityId * 2.3 + w * 9.1 + chapterTime);
      const rw2 = pseudoRand(nextEntityId * 4.7 + w * 5.3 + prev.distanceZ);
      const kind = pickHazardKind(prev.chapterId, nextEntityId + w);
      const isColumn = kind === 'lightning_pillar' || kind === 'cryo_geyser';

      // Spread across corridor while strictly respecting the safe flyable gap
      let x = (rw1 * 2 - 1) * (BOUNDS.maxX - 1.3);
      if (Math.abs(x - safeLaneX) < safeGapHalf) {
        x = x >= safeLaneX ? safeLaneX + safeGapHalf + 0.8 : safeLaneX - safeGapHalf - 0.8;
        if (x > BOUNDS.maxX - 1.2) x = Math.max(BOUNDS.minX + 1.2, safeLaneX - safeGapHalf - 0.9);
        if (x < BOUNDS.minX + 1.2) x = Math.min(BOUNDS.maxX - 1.2, safeLaneX + safeGapHalf + 0.9);
      }

      const y = isColumn ? 0 : BOUNDS.minY + 1.1 + rw2 * (BOUNDS.maxY - BOUNDS.minY - 2.2);
      const driftSpeed =
        !isColumn && threatLevel >= 1.45 && rw1 > 0.48
          ? (rw2 > 0.5 ? 1 : -1) * (2.6 + (threatLevel - 1.3) * 2.4)
          : 0;

      entities.push({
        id: nextEntityId++,
        x,
        y,
        z: -158 - w * 14 - rw2 * 18,
        vx: driftSpeed,
        vy: 0,
        vz: 0,
        radius: isColumn ? 2.05 : 1.55 + rw1 * 0.72,
        kind,
        active: true,
        phase: rw1 * Math.PI * 2,
        scale: 0.9 + rw2 * 0.36,
        telegraphing: false,
      });
    }
  }

  let gateTimer = prev.gateTimer - dt;
  const hasActiveGate = entities.some((e) => e.kind === 'gate');
  if (!hasActiveGate && gateTimer <= 0) {
    gateTimer = 2.1;
    const rg1 = pseudoRand(nextEntityId * 5.3 + chapterTime);
    const rg2 = pseudoRand(nextEntityId * 7.9 + prev.distanceZ);
    const movingGate =
      prev.chapterId !== 'upper_clouds' && threatLevel >= 1.5 && rg1 > 0.35;
    entities.push({
      id: nextEntityId++,
      x: (rg1 * 2 - 1) * (BOUNDS.maxX - 4.0),
      y: BOUNDS.minY + 2.0 + rg2 * (BOUNDS.maxY - BOUNDS.minY - 4.0),
      z: -152,
      vx: movingGate ? (rg2 > 0.5 ? 1 : -1) * (2.2 + threatLevel * 0.85) : 0,
      vy: 0,
      vz: 0,
      radius: Math.max(2.65, 3.2 - (threatLevel - 1) * 0.22),
      kind: 'gate',
      active: true,
      phase: 0,
      scale: 1,
    });
  }

  // Slight depth shimmer during Saturn descents
  let depthKm = prev.depthKm;
  if (depthKm >= 0) {
    depthKm = cfg.depthKm + Math.sin(chapterTime * 0.35) * (depthKm > 1000 ? 180 : 14) + chapterTime * (depthKm > 1000 ? 4 : 0.8);
  }
  const atmo = computeAtmosphere(depthKm);
  const nextStats = {
    hull: Math.round(hull * 10) / 10,
    thermal: Math.round(thermal * 10) / 10,
    fuel: Math.round(fuel * 10) / 10,
    power: Math.round(power * 10) / 10,
  };

  // Defeat check (reachable — zero unkillable floor!)
  const defeatReason = checkDefeatReason({
    hull: Math.floor(nextStats.hull),
    thermal: Math.floor(nextStats.thermal),
    fuel: Math.floor(nextStats.fuel),
    power: Math.floor(nextStats.power),
  });
  if (defeatReason) {
    return {
      ...prev,
      mode: 'gameover',
      stats: {
        ...nextStats,
        hull: Math.round(nextStats.hull),
        thermal: Math.round(nextStats.thermal),
        fuel: Math.round(nextStats.fuel),
        power: Math.round(nextStats.power),
      },
      depthKm,
      maxDepthKm: Math.max(prev.maxDepthKm, depthKm >= 0 ? depthKm : 0),
      peakPressureBar: Math.max(prev.peakPressureBar, atmo.pressureBar),
      score: Math.round(score),
      entities,
      ending: CRUSHED_ENDING,
      defeatReason,
      shakeTrauma: 1,
      lastDamageFlash: 1,
      activeComms: defeatReason,
      commsTimer: 5,
    };
  }

  // Chapter objective completed!
  if (collected >= cfg.targetCount) {
    const discovered = new Set(prev.discoveredLogIds);
    if (cfg.completeLogId) discovered.add(cfg.completeLogId);

    if (cfg.completeEnding) {
      return {
        ...prev,
        mode: 'gameover',
        stats: nextStats,
        depthKm,
        maxDepthKm: Math.max(prev.maxDepthKm, depthKm >= 0 ? depthKm : 0),
        peakPressureBar: Math.max(prev.peakPressureBar, atmo.pressureBar),
        collected,
        score: Math.round(score + 1000),
        entities: [],
        discoveredLogIds: Array.from(discovered),
        ending: cfg.completeEnding,
        defeatReason: null,
        activeComms: cfg.commsLines[cfg.commsLines.length - 1] ?? null,
        commsTimer: 6,
      };
    }

    return {
      ...prev,
      mode: 'story',
      storyStage: 'complete',
      stats: nextStats,
      depthKm,
      maxDepthKm: Math.max(prev.maxDepthKm, depthKm >= 0 ? depthKm : 0),
      peakPressureBar: Math.max(prev.peakPressureBar, atmo.pressureBar),
      collected,
      score: Math.round(score + 500),
      entities: [],
      boosting: false,
      discoveredLogIds: Array.from(discovered),
      activeComms: cfg.commsLines[cfg.commsLines.length - 1] ?? null,
      commsTimer: 5,
    };
  }

  // Avoid unused lint warning while keeping explicit flags useful for caller hooks
  void tookHit;
  void hitGate;

  return {
    ...prev,
    stats: nextStats,
    depthKm,
    maxDepthKm: Math.max(prev.maxDepthKm, depthKm >= 0 ? depthKm : 0),
    peakPressureBar: Math.max(prev.peakPressureBar, atmo.pressureBar),
    score,
    collected,
    timeElapsed: prev.timeElapsed + dt,
    chapterTime,
    playerX,
    playerY,
    playerVx,
    playerVy,
    bankRoll,
    pitchAngle,
    boosting: canBoost,
    invulnTimer,
    hitstopTimer,
    shakeTrauma,
    distanceZ: prev.distanceZ + speed * dt,
    entities,
    nextEntityId,
    spawnTimer,
    gateTimer,
    activeComms,
    commsTimer,
    lastDamageFlash,
    threatLevel,
    crosswind,
  };
}

export function buildHudSnapshot(state: FlightSimState): SimHudSnapshot {
  const cfg = CHAPTERS[state.chapterId];
  const speedScale = 1 + (state.threatLevel - cfg.baseThreat) * 0.24;
  return {
    mode: state.mode,
    chapterId: state.chapterId,
    storyStage: state.storyStage,
    stats: {
      hull: Math.round(state.stats.hull),
      thermal: Math.round(state.stats.thermal),
      fuel: Math.round(state.stats.fuel),
      power: Math.round(state.stats.power),
    },
    depthKm: state.depthKm,
    maxDepthKm: Math.round(state.maxDepthKm),
    collected: state.collected,
    targetCount: state.targetCount,
    score: Math.round(state.score),
    activeComms: state.activeComms,
    discoveredLogIds: state.discoveredLogIds,
    ending: state.ending,
    defeatReason: state.defeatReason,
    boosting: state.boosting,
    speedKmh: Math.round(cfg.forwardSpeed * speedScale * (state.boosting ? 1.52 : 1.0) * 14),
    damageFlash: state.lastDamageFlash,
    threatLevel: state.threatLevel,
    threatLabel: getThreatLabel(state.threatLevel),
    crosswind: Math.round(state.crosswind * 10) / 10,
  };
}
