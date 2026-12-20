import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, LAYOUT } from '../src/sim/state.js';
import { addWorker } from '../src/sim/economy.js';
import { run } from './helpers.js';

test('lumberjack brings 5 logs to the log counter within 30s', () => {
  const s = createState(1);
  s.bears = [];
  addWorker(s, 'lumberjack', -9, -3);
  run(s, 30);
  assert.ok(s.counters.log.stock >= 5, `got ${s.counters.log.stock}`);
  assert.equal(s.player.stack.length, 0);
});

test('hunter brings rawMeat to grill', () => {
  const s = createState(1);
  s.trees = [];
  s.unlocks.grill = s.machines.grill.built = true;
  addWorker(s, 'hunter', 10, -3);
  run(s, 60);
  const g = s.machines.grill;
  assert.ok(g.input + g.output > 0);
});

test('cashier stands at its own counter register', () => {
  const s = createState(1);
  s.bears = []; s.trees = [];
  s.unlocks.cashierLog = true;
  addWorker(s, 'cashier', -8, 9.5, { counter: 'log' });
  run(s, 5);
  const r = LAYOUT.counters.log.register;
  assert.ok(Math.hypot(s.workers[0].x - r.x, s.workers[0].z - r.z) < 0.1);
});
