import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { addWorker } from '../src/sim/economy.js';
import { serialize, deserialize } from '../src/sim/save.js';

test('round trip keeps progress', () => {
  const s = createState(1);
  s.money = 123;
  s.upgrades.axe = 3;
  s.unlocks.grill = true; s.machines.grill.built = true;
  s.unlocks.meatCounter = true; s.counters.meat.built = true;
  s.machines.grill.input = 4; s.machines.grill.output = 2;
  s.counters.log.stock = 9;
  s.padPaid.cashierLog = 40;
  s.player.stack = ['log', 'rawMeat'];
  s.cashPiles = [{ counter: 'log', amount: 33 }];
  addWorker(s, 'lumberjack', 0, 0);
  addWorker(s, 'cashier', 0, 0, { counter: 'meat' });
  const r = deserialize(serialize(s), 1);
  assert.equal(r.money, 123);
  assert.equal(r.upgrades.axe, 3);
  assert.equal(r.machines.grill.built, true);
  assert.equal(r.counters.meat.built, true);
  assert.equal(r.machines.grill.input, 4);
  assert.equal(r.counters.log.stock, 9);
  assert.equal(r.padPaid.cashierLog, 40);
  assert.deepEqual(r.player.stack, ['log', 'rawMeat']);
  assert.equal(r.cashPiles.find(p => p.counter === 'log').amount, 33);
  assert.deepEqual(r.workers.map(w => [w.type, w.counter ?? null]), [['lumberjack', null], ['cashier', 'meat']]);
});

test('garbage save starts fresh', () => {
  assert.equal(deserialize('garbage', 1).money, 0);
  assert.equal(deserialize(null, 1).money, 0);
});

test('older version save starts fresh', () => {
  assert.equal(deserialize(JSON.stringify({ v: 1, money: 50 }), 1).money, 0);
});

test('non-finite money starts fresh', () => {
  const bad = JSON.parse(serialize(createState(1)));
  bad.money = 'NaN';
  assert.equal(deserialize(JSON.stringify(bad), 1).money, 0);
});
