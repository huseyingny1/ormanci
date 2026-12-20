import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, LAYOUT, PADS } from '../src/sim/state.js';
import { nextGoal } from '../src/sim/goal.js';
import { capacity } from '../src/sim/stack.js';

test('empty-handed player is pointed at nearest tree', () => {
  const s = createState(1);
  const g = nextGoal(s);
  const nearest = [...s.trees].filter(t => t.zone === 1).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
  assert.deepEqual(g, { x: nearest.x, z: nearest.z });
});

test('full stack of logs points to log counter when no sawmill', () => {
  const s = createState(1);
  s.player.stack = Array(capacity(s)).fill('log');
  assert.deepEqual(nextGoal(s), LAYOUT.counters.log.drop);
});

test('affordable pad wins over chopping', () => {
  const s = createState(1);
  s.money = 30;
  const p = PADS.find(p => p.id === 'sawmill');
  assert.deepEqual(nextGoal(s), { x: p.x, z: p.z });
});

test('full stack with logs goes to sawmill input once built', () => {
  const s = createState(1);
  s.unlocks.sawmill = s.machines.sawmill.built = true;
  s.player.stack = Array(capacity(s)).fill('log');
  assert.deepEqual(nextGoal(s), LAYOUT.machines.sawmill.input);
});
