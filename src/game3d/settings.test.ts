import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_SETTINGS, normalizeSettings } from './settings';

test('normalizeSettings preserves valid graphics and sensory options', () => {
  const custom = normalizeSettings({
    graphicsQuality: 'low',
    screenShake: false,
    flashLevel: 'soft',
    highContrastHud: true,
    volume: 0.45,
    muted: true,
    haptics: false,
    sensitivity: 1.35,
  });
  assert.deepEqual(custom, {
    graphicsQuality: 'low',
    screenShake: false,
    flashLevel: 'soft',
    highContrastHud: true,
    volume: 0.45,
    muted: true,
    haptics: false,
    sensitivity: 1.35,
  });
});

test('normalizeSettings clamps out-of-range numeric values and falls back on invalid enums', () => {
  const clamped = normalizeSettings({
    graphicsQuality: 'ultra' as unknown as 'high',
    flashLevel: 'blinding' as unknown as 'full',
    volume: 5,
    sensitivity: -2,
  });
  assert.equal(clamped.graphicsQuality, DEFAULT_SETTINGS.graphicsQuality);
  assert.equal(clamped.flashLevel, DEFAULT_SETTINGS.flashLevel);
  assert.equal(clamped.volume, 1);
  assert.equal(clamped.sensitivity, 0.6);
});
