import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { step } from '../src/sim/step.js';
import { makeRng } from '../src/sim/rng.js';
import { CONFIG } from '../src/sim/config.js';

test('trees grow on the left, many bears roam on the right', () => {
  const s = createState(1);
  assert.equal(s.trees.length, 36);
  assert.equal(s.bears.filter(b => b.zone === 1).length, 8);
  assert.equal(s.bears.filter(b => b.zone === 2).length, 6);
  assert.ok(s.trees.every(t => t.x < -1));
  assert.ok(s.bears.every(b => b.x > 1));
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
