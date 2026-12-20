import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { addWorker } from '../src/sim/economy.js';
import { run } from './helpers.js';

test('lumberjack delivers 5 logs to sawmill input within 30s', () => {
  const s = createState(1);
  s.bears = [];
  s.unlocks.sawmill = s.machines.sawmill.built = true;
  addWorker(s, 'lumberjack', -11, -4);
  run(s, 30);
  const m = s.machines.sawmill;
  assert.ok(m.input + m.output >= 5, `got ${m.input + m.output}`);
  assert.equal(s.player.stack.length, 0);
});

test('hunter brings rawMeat to grill', () => {
  const s = createState(1);
  s.trees = [];
  s.unlocks.grill = s.machines.grill.built = true;
  addWorker(s, 'hunter', 11, -4);
  run(s, 60);
  const g = s.machines.grill;
  assert.ok(g.input + g.output > 0);
  assert.ok(s.bears.some(b => b.mode === 'dead' || b.hp < 10));
});

test('cashier lets customers buy with player far away', () => {
  const s = createState(1);
  s.bears = []; s.trees = [];
  s.unlocks.cashier = true;
  addWorker(s, 'cashier', 2.5, 10.5);
  s.counters.log.stock = 30;
  s.player.x = 0; s.player.z = -5;
  run(s, 20);
  assert.ok(s.counters.log.stock < 30);
  assert.ok(Math.hypot(s.workers[0].x - 0, s.workers[0].z - 9.5) < 0.5);
});
