import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, LAYOUT } from '../src/sim/state.js';
import { step } from '../src/sim/step.js';
import { makeRng } from '../src/sim/rng.js';
import { run, STILL } from './helpers.js';

function quiet(s) { s.bears = []; s.trees = []; s.player.x = 0; s.player.z = 0; return s; }
const at = (s, p) => { s.player.x = p.x; s.player.z = p.z; };
function customer(s, id, slot, want) {
  return { id, counter: 'log', x: -6, z: 11 + 1.2 * slot, want, patience: 25, mode: 'wait' };
}

test('sawmill turns 3 logs into 3 planks in 3.6s', () => {
  const s = quiet(createState(1));
  s.machines.sawmill.built = true;
  s.machines.sawmill.input = 3;
  run(s, 3.65);
  assert.equal(s.machines.sawmill.input, 0);
  assert.equal(s.machines.sawmill.output, 3);
});

test('player feeds only logs into sawmill and picks planks from output', () => {
  const s = quiet(createState(1));
  s.machines.sawmill.built = true;
  s.player.stack = ['rawMeat', 'log', 'log'];
  at(s, LAYOUT.machines.sawmill.input);
  run(s, 0.5);
  assert.deepEqual(s.player.stack, ['rawMeat']);
  s.machines.sawmill.output = 2;
  at(s, LAYOUT.machines.sawmill.output);
  run(s, 0.5);
  assert.deepEqual(s.player.stack.slice(1), ['plank', 'plank']);
});

test('player deposits only matching items on counter', () => {
  const s = quiet(createState(1));
  s.player.stack = ['log', 'plank', 'log'];
  at(s, LAYOUT.counters.log.drop);
  run(s, 1);
  assert.equal(s.counters.log.stock, 2);
  assert.deepEqual(s.player.stack, ['plank']);
});

test('front customer buys when stock enough and player at register', () => {
  const s = quiet(createState(1));
  s.counters.log.stock = 5;
  s.customers = [customer(s, 900, 0, 2)];
  at(s, LAYOUT.counters.log.register);
  run(s, 0.1);
  assert.equal(s.counters.log.stock, 3);
  assert.equal(s.customers[0].mode, 'leave');
  assert.equal(s.money, 4);
});

test('customer without enough stock leaves unpaid after patience and next moves to front', () => {
  const s = quiet(createState(1));
  s.unlocks.cashier = true;
  s.counters.log.stock = 2;
  const a = s.nextId++, b = s.nextId++;
  s.customers = [customer(s, a, 0, 3), { ...customer(s, b, 1, 1), patience: 60 }];
  run(s, 24.9);
  assert.equal(s.customers.find(c => c.id === a).mode, 'wait');
  assert.equal(s.counters.log.stock, 2);
  run(s, 1.2);
  const first = s.customers.find(c => c.id === a);
  assert.ok(!first || first.mode === 'leave');
  assert.equal(s.counters.log.stock, 1);
  assert.equal(s.cashPiles.find(p => p.counter === 'log').amount, 2);
});

test('cash pile collected into money at register', () => {
  const s = quiet(createState(1));
  s.cashPiles = [{ counter: 'log', amount: 7 }];
  at(s, LAYOUT.counters.log.register);
  run(s, 0.1);
  assert.equal(s.money, 7);
  assert.equal(s.cashPiles.find(p => p.counter === 'log').amount, 0);
});

test('queue never exceeds 4', () => {
  const s = quiet(createState(1));
  const rng = makeRng(5);
  for (let i = 0; i < 1200; i++) {
    step(s, STILL, 0.05, rng);
    const q = s.customers.filter(c => c.counter === 'log' && c.mode !== 'leave').length;
    assert.ok(q <= 4);
  }
  assert.ok(s.customers.length > 0);
});
