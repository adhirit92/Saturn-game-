import assert from 'node:assert/strict';
import test from 'node:test';
import {
  beginFlyingChapter,
  BOUNDS,
  createInitialSimState,
  enterChapter,
  selectChapterChoice,
  startNewMission,
  stepFlightSim,
} from './sim';
import { CHAPTERS } from './story3d';
import type { FlightInput } from './types';

const IDLE_INPUT: FlightInput = { left: false, right: false, up: false, down: false, boost: false };

test('initial title state has zero discovered logs and valid starter mission flow', () => {
  const title = createInitialSimState();
  assert.equal(title.mode, 'title');
  assert.equal(title.discoveredLogIds.length, 0);

  const mission = startNewMission();
  assert.equal(mission.mode, 'story');
  assert.equal(mission.chapterId, 'upper_clouds');
  assert.ok(mission.discoveredLogIds.includes('no_surface'));

  const flying = beginFlyingChapter(mission);
  assert.equal(flying.mode, 'flying');
  assert.ok(flying.entities.some((e) => e.kind === 'gate'));
});

test('player probe responds to lateral/vertical controls and stays within safe corridor bounds', () => {
  let sim = beginFlyingChapter(startNewMission());
  for (let i = 0; i < 60; i++) {
    sim = stepFlightSim(sim, { ...IDLE_INPUT, right: true, up: true }, 0.05);
  }
  assert.ok(sim.playerX > 2, `expected probe to move right, got ${sim.playerX}`);
  assert.ok(sim.playerY > 8, `expected probe to climb, got ${sim.playerY}`);
  assert.ok(sim.playerX <= BOUNDS.maxX);
  assert.ok(sim.playerY <= BOUNDS.maxY);

  // Boost drains fuel and increases travel speed
  const startFuel = sim.stats.fuel;
  const startZ = sim.distanceZ;
  sim = stepFlightSim(sim, { ...IDLE_INPUT, boost: true }, 0.05);
  assert.ok(sim.stats.fuel < startFuel);
  assert.ok(sim.distanceZ > startZ);
});

test('collecting telemetry gates advances chapter objectives and triggers story complete beat', () => {
  let sim = beginFlyingChapter(startNewMission());
  sim = {
    ...sim,
    collected: CHAPTERS.upper_clouds.targetCount - 1,
    entities: [
      {
        id: 99,
        x: sim.playerX,
        y: sim.playerY,
        z: -0.5,
        vx: 0,
        vy: 0,
        vz: 0,
        radius: 3.1,
        kind: 'gate',
        active: true,
        phase: 0,
        scale: 1,
      },
    ],
  };

  sim = stepFlightSim(sim, IDLE_INPUT, 0.05);
  assert.equal(sim.collected, CHAPTERS.upper_clouds.targetCount);
  assert.equal(sim.mode, 'story');
  assert.equal(sim.storyStage, 'complete');
  assert.ok(sim.discoveredLogIds.includes('ammonia_decks'));
});

test('hazard collision damages hull and triggers reachable defeat ending at zero hull', () => {
  let sim = beginFlyingChapter(startNewMission());
  sim = {
    ...sim,
    invulnTimer: 0,
    stats: { ...sim.stats, hull: 10 },
    entities: [
      {
        id: 77,
        x: sim.playerX,
        y: sim.playerY,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        radius: 2.0,
        kind: 'ice_shard',
        active: true,
        phase: 0,
        scale: 1,
      },
    ],
  };

  sim = stepFlightSim(sim, IDLE_INPUT, 0.05);
  assert.equal(sim.mode, 'gameover');
  assert.equal(sim.ending?.isVictory, false);
  assert.equal(sim.stats.hull, 0);
});

test('branching storyline reaches Enceladus, Titan, and Metallic Deep Signal victory endings', () => {
  // Path 1: Upper clouds -> Storm Deck -> Metallic Deep -> Signal broadcast ending
  let s1 = beginFlyingChapter(startNewMission());
  s1 = { ...s1, mode: 'story', storyStage: 'complete' };
  s1 = selectChapterChoice(s1, 'dive_storm');
  assert.equal(s1.chapterId, 'storm_deck');
  s1 = { ...s1, mode: 'story', storyStage: 'complete' };
  s1 = selectChapterChoice(s1, 'plunge_metallic');
  assert.equal(s1.chapterId, 'metallic_deep');
  s1 = { ...s1, mode: 'story', storyStage: 'complete' };
  s1 = selectChapterChoice(s1, 'beam_signal');
  assert.equal(s1.mode, 'gameover');
  assert.equal(s1.ending?.id, 'metallic_deep_signal');

  // Path 2: Enceladus objective completion triggers Enceladus victory ending
  let s2 = beginFlyingChapter(enterChapter(createInitialSimState(), 'enceladus'));
  s2 = {
    ...s2,
    collected: CHAPTERS.enceladus.targetCount - 1,
    entities: [
      {
        id: 50,
        x: s2.playerX,
        y: s2.playerY,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        radius: 3.1,
        kind: 'gate',
        active: true,
        phase: 0,
        scale: 1,
      },
    ],
  };
  s2 = stepFlightSim(s2, IDLE_INPUT, 0.05);
  assert.equal(s2.mode, 'gameover');
  assert.equal(s2.ending?.id, 'enceladus_beacon');

  // Path 3: Titan objective completion triggers Titan victory ending
  let s3 = beginFlyingChapter(enterChapter(createInitialSimState(), 'titan'));
  s3 = {
    ...s3,
    collected: CHAPTERS.titan.targetCount - 1,
    entities: [
      {
        id: 51,
        x: s3.playerX,
        y: s3.playerY,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        radius: 3.1,
        kind: 'gate',
        active: true,
        phase: 0,
        scale: 1,
      },
    ],
  };
  s3 = stepFlightSim(s3, IDLE_INPUT, 0.05);
  assert.equal(s3.mode, 'gameover');
  assert.equal(s3.ending?.id, 'titan_sanctuary');
});

test('all story choice nextChapterId targets exist in CHAPTERS', () => {
  for (const cfg of Object.values(CHAPTERS)) {
    for (const c of cfg.completeChoices ?? []) {
      assert.ok(CHAPTERS[c.nextChapterId], `missing chapter ${c.nextChapterId}`);
    }
  }
});

test('progressive difficulty escalates threat, speed, and wave density across chapters and time', () => {
  const early = beginFlyingChapter(startNewMission());
  let progressed = early;
  for (let i = 0; i < 80; i++) {
    progressed = stepFlightSim(progressed, IDLE_INPUT, 0.05);
  }
  assert.ok(progressed.threatLevel > early.threatLevel, 'threat should climb with flight time');

  const storm = beginFlyingChapter(enterChapter(createInitialSimState(), 'storm_deck'));
  const deep = beginFlyingChapter(enterChapter(createInitialSimState(), 'metallic_deep'));
  assert.ok(storm.threatLevel > early.threatLevel, 'storm deck must start harder than upper clouds');
  assert.ok(deep.threatLevel > storm.threatLevel, 'metallic deep must start harder than storm deck');
  assert.ok(CHAPTERS.metallic_deep.forwardSpeed > CHAPTERS.storm_deck.forwardSpeed);
  assert.ok(CHAPTERS.storm_deck.forwardSpeed > CHAPTERS.upper_clouds.forwardSpeed);
  assert.ok(CHAPTERS.metallic_deep.hazardDensity > CHAPTERS.storm_deck.hazardDensity);
});
