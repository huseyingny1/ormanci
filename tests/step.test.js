import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { step } from '../src/sim/step.js';
import { makeRng } from '../src/sim/rng.js';
import { CONFIG } from '../src/sim/config.js';

test('createState has 36 trees and 6 bears, zone2 trees locked out', () => {
  const s = createState(1);
  assert.equal(s.trees.length, 36);
  assert.equal(s.bears.length, 6);
  assert.equal(s.unlocks.zone2, false);
  assert.equal(s.money, 0);
  assert.equal(s.counters.log.built, true);
});

test('step clamps dt', () => {
  const s = createState(1);
  step(s, { moveX: 1, moveZ: 0 }, 10, makeRng(1));
  assert.ok(Math.abs(s.player.x - CONFIG.player.speed * 0.05) < 1e-6);
});

test('makeRng is deterministic', () => {
  const a = makeRng(7), b = makeRng(7);
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
});
