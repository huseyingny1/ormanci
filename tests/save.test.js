import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { addWorker } from '../src/sim/economy.js';
import { serialize, deserialize } from '../src/sim/save.js';

test('round trip keeps progress', () => {
  const s = createState(1);
  s.money = 123;
  s.upgrades.axe = 3;
  s.unlocks.sawmill = true; s.machines.sawmill.built = true;
  s.unlocks.plankCounter = true; s.counters.plank.built = true;
  s.machines.sawmill.input = 4; s.machines.sawmill.output = 2;
  s.counters.log.stock = 9;
  s.padPaid.grill = 40;
  s.player.stack = ['log', 'plank'];
  addWorker(s, 'lumberjack', 0, 0);
  const r = deserialize(serialize(s), 1);
  assert.equal(r.money, 123);
  assert.equal(r.upgrades.axe, 3);
  assert.equal(r.unlocks.sawmill, true);
  assert.equal(r.machines.sawmill.built, true);
  assert.equal(r.counters.plank.built, true);
  assert.equal(r.machines.sawmill.input, 4);
  assert.equal(r.counters.log.stock, 9);
  assert.equal(r.padPaid.grill, 40);
  assert.deepEqual(r.player.stack, ['log', 'plank']);
  assert.equal(r.workers.length, 1);
  assert.equal(r.workers[0].type, 'lumberjack');
});

test('garbage save starts fresh', () => {
  assert.equal(deserialize('garbage', 1).money, 0);
  assert.equal(deserialize(null, 1).money, 0);
});

test('wrong version starts fresh', () => {
  assert.equal(deserialize(JSON.stringify({ v: 0, money: 50 }), 1).money, 0);
});

test('non-finite money starts fresh', () => {
  const bad = JSON.parse(serialize(createState(1)));
  bad.money = 'NaN';
  assert.equal(deserialize(JSON.stringify(bad), 1).money, 0);
});
