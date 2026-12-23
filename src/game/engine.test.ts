import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyChoice,
  applyStatEffects,
  buildRunSnapshot,
  checkDefeatReason,
  completeBuoyancyChallenge,
  createBuoyancyState,
  createInitialGameState,
  isChoiceAvailable,
  startGame,
  stepBuoyancyState,
} from './engine';
import { computeAtmosphere, formatPressure, SCIENCE_LOG_BY_ID, SCIENCE_LOGS } from './science';
import { STARTING_NODE_ID, STORY_NODES } from './story';

test('story graph integrity: every choice and challenge points to an existing node', () => {
  assert.ok(STORY_NODES[STARTING_NODE_ID], 'starting node must exist');
  for (const node of Object.values(STORY_NODES)) {
    for (const choice of node.choices) {
      assert.ok(
        STORY_NODES[choice.nextNodeId],
        `choice ${choice.id} in ${node.id} references missing node ${choice.nextNodeId}`,
      );
      if (choice.discoverLogId) {
        assert.ok(SCIENCE_LOG_BY_ID[choice.discoverLogId], `missing log ${choice.discoverLogId}`);
      }
    }
    if (node.buoyancyChallenge) {
      assert.ok(
        STORY_NODES[node.buoyancyChallenge.successNodeId],
        `buoyancy success node missing in ${node.id}`,
      );
      assert.ok(
        STORY_NODES[node.buoyancyChallenge.failNodeId],
        `buoyancy fail node missing in ${node.id}`,
      );
    }
    if (node.discoverLogId) {
      assert.ok(SCIENCE_LOG_BY_ID[node.discoverLogId], `missing node log ${node.discoverLogId}`);
    }
  }
});

test('all story nodes are reachable from the starting node', () => {
  const visited = new Set<string>();
  const queue = [STARTING_NODE_ID];
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    const node = STORY_NODES[id];
    for (const c of node.choices) {
      if (!visited.has(c.nextNodeId)) queue.push(c.nextNodeId);
    }
    if (node.buoyancyChallenge) {
      queue.push(node.buoyancyChallenge.successNodeId);
      queue.push(node.buoyancyChallenge.failNodeId);
    }
  }
  const unreachable = Object.keys(STORY_NODES).filter((id) => !visited.has(id));
  assert.deepEqual(unreachable, [], `unreachable nodes: ${unreachable.join(', ')}`);
});

test('atmosphere curve increases monotonically with Saturn depth and handles moon sentinels', () => {
  const shallow = computeAtmosphere(30);
  const mid = computeAtmosphere(500);
  const deep = computeAtmosphere(4000);
  const metallic = computeAtmosphere(16500);

  assert.ok(mid.pressureBar > shallow.pressureBar);
  assert.ok(deep.pressureBar > mid.pressureBar);
  assert.ok(metallic.pressureBar > 100000);
  assert.ok(metallic.tempK > deep.tempK && deep.tempK > mid.tempK && mid.tempK > shallow.tempK);

  const enceladus = computeAtmosphere(-1);
  assert.equal(enceladus.layerName, 'Enceladus South Pole');
  assert.equal(enceladus.dangerLevel, 'nominal');

  const titan = computeAtmosphere(-2);
  assert.equal(titan.layerName, 'Titan · Kraken Mare');
  assert.equal(titan.pressureFormatted, '1.45');

  assert.equal(formatPressure(25000).unit, 'GPa');
});

test('stat clamping and defeat detection have no unkillable floor', () => {
  const clamped = applyStatEffects({ hull: 50, thermal: 95, fuel: 10, power: 5 }, {
    hull: -80,
    thermal: +20,
    fuel: -30,
    power: -10,
  });
  assert.deepEqual(clamped, { hull: 0, thermal: 100, fuel: 0, power: 0 });
  assert.ok(checkDefeatReason(clamped) !== null);
  assert.equal(checkDefeatReason({ hull: 12, thermal: 15, fuel: 0, power: 10 }), null);
});

test('starting game discovers no_surface log and advances cleanly to Titan ending', () => {
  const titleState = createInitialGameState();
  assert.equal(titleState.discoveredLogIds.length, 0);

  let state = startGame();
  assert.equal(state.phase, 'playing');
  assert.ok(state.discoveredLogIds.includes('no_surface'));

  state = applyChoice(state, 'deploy_drogue');
  assert.equal(state.currentNodeId, 'ammonia_shear');
  assert.ok(state.discoveredLogIds.includes('ammonia_decks'));

  state = applyChoice(state, 'sweep_moons');
  assert.equal(state.currentNodeId, 'orbital_window_sight');

  state = applyChoice(state, 'choose_titan');
  assert.equal(state.currentNodeId, 'titan_descent');
  assert.ok(state.discoveredLogIds.includes('titan_methane'));

  state = applyChoice(state, 'soft_flare_landing');
  assert.equal(state.phase, 'gameover');
  assert.equal(state.ending?.id, 'titan_sanctuary');
  assert.equal(state.ending?.isVictory, true);

  const snap = buildRunSnapshot(state);
  assert.equal(snap.totalLogs, SCIENCE_LOGS.length);
  assert.ok(snap.logsFound >= 3);
});

test('metallic hydrogen deep dive can trigger both victory transmission and fatal crush endings', () => {
  let state = startGame();
  state = applyChoice(state, 'dive_amber');
  state = completeBuoyancyChallenge(state, true);
  assert.equal(state.currentNodeId, 'water_storms');

  state = applyChoice(state, 'push_supercritical');
  assert.equal(state.currentNodeId, 'supercritical_drift');
  assert.ok(state.discoveredLogIds.includes('helium_rain'));

  state = applyChoice(state, 'descend_metallic');
  assert.equal(state.currentNodeId, 'metallic_boundary');
  assert.ok(state.discoveredLogIds.includes('metallic_hydrogen'));

  const signalState = applyChoice(state, 'transmit_and_yield');
  assert.equal(signalState.phase, 'gameover');
  assert.equal(signalState.ending?.id, 'metallic_deep_signal');

  const crushState = applyChoice(state, 'sink_to_core');
  assert.equal(crushState.phase, 'gameover');
  assert.equal(crushState.ending?.isVictory, false);
  assert.equal(crushState.ending?.id, 'crushed_by_saturn');
});

test('choice requirement gates block choices when resources are insufficient', () => {
  const lowFuel = { hull: 80, thermal: 80, fuel: 5, power: 80 };
  const gatedChoice = STORY_NODES.ring_skimmer_approach.choices.find(
    (c) => c.id === 'burn_enceladus',
  )!;
  assert.equal(isChoiceAvailable(gatedChoice, lowFuel), false);
  assert.equal(isChoiceAvailable(gatedChoice, { ...lowFuel, fuel: 30 }), true);
});

test('buoyancy simulation rises on thrust, falls without thrust, and resolves failure cleanly', () => {
  const cfg = STORY_NODES.hydrosulfide_wall.buoyancyChallenge!;
  let sim = createBuoyancyState(cfg);

  // Without thrust, probe sinks steadily toward crushing bottom
  for (let i = 0; i < 60; i++) {
    sim = stepBuoyancyState(sim, cfg, 0.05, false);
  }
  assert.ok(sim.altitude < 0.25, `expected altitude to drop without thrust, got ${sim.altitude}`);

  // Holding thrust lifts probe back upward
  let rise = createBuoyancyState(cfg);
  for (let i = 0; i < 20; i++) {
    rise = stepBuoyancyState(rise, cfg, 0.05, true);
  }
  assert.ok(rise.altitude > cfg.bandCenter, `expected altitude to rise with thrust, got ${rise.altitude}`);

  // Drifting out of band eventually drains integrity buffer and finishes as failure
  let failSim = createBuoyancyState(cfg);
  for (let i = 0; i < 300 && !failSim.finished; i++) {
    failSim = stepBuoyancyState(failSim, cfg, 0.05, false);
  }
  assert.equal(failSim.finished, true);
  assert.equal(failSim.succeeded, false);
});
