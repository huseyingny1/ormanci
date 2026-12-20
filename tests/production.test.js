import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, LAYOUT } from '../src/sim/state.js';
import { step } from '../src/sim/step.js';
import { makeRng } from '../src/sim/rng.js';
import { run, STILL } from './helpers.js';

function quiet(s) { s.bears = []; s.trees = []; s.player.x = 0; s.player.z = 0; return s; }
const at = (s, p) => { s.player.x = p.x; s.player.z = p.z; };
const L = LAYOUT.counters.log;
function customer(s, slot, want, counter = 'log') {
  return { id: s.nextId++, counter, x: LAYOUT.counters[counter].x, z: 11 + 1.2 * slot, want, patience: 25, mode: 'wait' };
}

test('grill turns 3 raw meat into 3 cooked in 6s', () => {
  const s = quiet(createState(1));
  s.machines.grill.built = true;
  s.machines.grill.input = 3;
  run(s, 6.05);
  assert.equal(s.machines.grill.input, 0);
  assert.equal(s.machines.grill.output, 3);
});

test('player feeds only raw meat into grill and picks cooked meat', () => {
  const s = quiet(createState(1));
  s.machines.grill.built = true;
  s.player.stack = ['log', 'rawMeat', 'rawMeat'];
  at(s, LAYOUT.machines.grill.input);
  run(s, 0.5);
  assert.deepEqual(s.player.stack, ['log']);
  s.machines.grill.output = 2;
  at(s, LAYOUT.machines.grill.output);
  run(s, 0.5);
  assert.deepEqual(s.player.stack, ['log', 'cookedMeat', 'cookedMeat']);
});

test('player deposits only matching items on counter', () => {
  const s = quiet(createState(1));
  s.player.stack = ['log', 'rawMeat', 'log'];
  at(s, L.drop);
  run(s, 1);
  assert.equal(s.counters.log.stock, 2);
  assert.deepEqual(s.player.stack, ['rawMeat']);
});

test('front customer buys when stock enough and player at register', () => {
  const s = quiet(createState(1));
  s.counters.log.stock = 5;
  s.customers = [customer(s, 0, 2)];
  at(s, L.register);
  run(s, 0.1);
  assert.equal(s.counters.log.stock, 3);
  assert.equal(s.customers[0].mode, 'leave');
  assert.equal(s.money, 4);
});

test('without player or cashier nobody buys', () => {
  const s = quiet(createState(1));
  s.counters.log.stock = 5;
  s.customers = [customer(s, 0, 2)];
  run(s, 2);
  assert.equal(s.counters.log.stock, 5);
});

test('log cashier sells at log counter but not at meat counter', () => {
  const s = quiet(createState(1));
  s.unlocks.cashierLog = true;
  s.counters.meat.built = true;
  s.counters.log.stock = 5;
  s.counters.meat.stock = 5;
  s.customers = [customer(s, 0, 2), customer(s, 0, 2, 'meat')];
  run(s, 0.5);
  assert.equal(s.counters.log.stock, 3);
  assert.equal(s.counters.meat.stock, 5);
});

test('customer without enough stock leaves unpaid after patience and next moves to front', () => {
  const s = quiet(createState(1));
  s.unlocks.cashierLog = true;
  s.counters.log.stock = 2;
  const a = customer(s, 0, 3), b = { ...customer(s, 1, 1), patience: 60 };
  s.customers = [a, b];
  run(s, 24.9);
  assert.equal(s.customers.find(c => c.id === a.id).mode, 'wait');
  assert.equal(s.counters.log.stock, 2);
  run(s, 1.2);
  const first = s.customers.find(c => c.id === a.id);
  assert.ok(!first || first.mode === 'leave');
  assert.equal(s.counters.log.stock, 1);
  assert.equal(s.cashPiles.find(p => p.counter === 'log').amount, 2);
});

test('cash pile collected into money at register', () => {
  const s = quiet(createState(1));
  s.cashPiles = [{ counter: 'log', amount: 7 }];
  at(s, L.register);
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
