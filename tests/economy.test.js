import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, PADS } from '../src/sim/state.js';
import { upgradeCost, sellPrice, padVisible } from '../src/sim/economy.js';
import { run } from './helpers.js';

const pad = id => PADS.find(p => p.id === id);
function standOn(s, id) { const p = pad(id); s.player.x = p.x; s.player.z = p.z; s.bears = []; s.trees = []; }

test('upgradeCost grows by 1.6 and stops at max', () => {
  assert.equal(upgradeCost('axe', 0), 40);
  assert.equal(upgradeCost('axe', 2), 102);
  assert.equal(upgradeCost('axe', 10), null);
});

test('sellPrice rises 15% per price level', () => {
  const s = createState(1);
  assert.equal(sellPrice(s, 'cookedMeat'), 12);
  s.upgrades.priceMeat = 2;
  assert.equal(sellPrice(s, 'cookedMeat'), 16);
});

test('there is no plank or sawmill anywhere', () => {
  const s = createState(1);
  assert.deepEqual(Object.keys(s.counters), ['log', 'meat']);
  assert.deepEqual(Object.keys(s.machines), ['grill']);
  assert.ok(!PADS.some(p => /sawmill|plank/i.test(p.id)));
});

test('pad payment is partial and persists', () => {
  const s = createState(1);
  standOn(s, 'grill');
  s.money = 10;
  run(s, 1);
  assert.equal(s.money, 0);
  assert.equal(s.padPaid.grill, 10);
  assert.equal(s.unlocks.grill, false);
  s.money = 55;
  run(s, 1);
  assert.equal(s.unlocks.grill, true);
  assert.equal(s.machines.grill.built, true);
  assert.equal(s.money, 5);
  assert.equal(s.padPaid.grill, 0);
});

test('hidden pad takes no money', () => {
  const s = createState(1);
  standOn(s, 'meatCounter');
  s.money = 100;
  run(s, 1);
  assert.equal(s.money, 100);
});

test('no cashier pad is offered at the start or right after the grill', () => {
  const s = createState(1);
  const visible = () => PADS.filter(p => /cashier/.test(p.id) && padVisible(s, p)).length;
  assert.equal(visible(), 0);
  s.unlocks.grill = true;
  assert.equal(visible(), 0);
  s.unlocks.meatCounter = true;
  assert.equal(visible(), 1);
});

test('hiring the log cashier adds a cashier for the log counter', () => {
  const s = createState(1);
  s.unlocks.grill = s.machines.grill.built = true;
  s.unlocks.meatCounter = s.counters.meat.built = true;
  standOn(s, 'cashierLog');
  s.money = 200;
  run(s, 2);
  assert.equal(s.unlocks.cashierLog, true);
  assert.equal(s.workers.length, 1);
  assert.equal(s.workers[0].type, 'cashier');
  assert.equal(s.workers[0].counter, 'log');
});

test('buying lumberjack adds one worker', () => {
  const s = createState(1);
  s.unlocks.grill = s.unlocks.meatCounter = true;
  standOn(s, 'lumberjack');
  s.money = 150;
  run(s, 2);
  assert.equal(s.unlocks.lumberjack, true);
  assert.equal(s.workers.length, 1);
  assert.equal(s.workers[0].type, 'lumberjack');
});

test('upgrade pad raises level', () => {
  const s = createState(1);
  standOn(s, 'up-axe');
  s.money = 40;
  run(s, 1);
  assert.equal(s.upgrades.axe, 1);
  assert.equal(s.money, 0);
});

test('saw pad appears only after axe level 3 and unlocks the saw', () => {
  const s = createState(1);
  standOn(s, 'saw');
  s.money = 500;
  run(s, 1);
  assert.equal(s.money, 500);
  s.upgrades.axe = 3;
  run(s, 3);
  assert.equal(s.unlocks.saw, true);
});

test('overpaid pad never gives money back', () => {
  const s = createState(1);
  standOn(s, 'grill');
  s.padPaid.grill = 999;
  s.money = 10;
  run(s, 0.5);
  assert.ok(s.money <= 10);
});

test('a second lumberjack and hunter can be hired after the first', () => {
  const s = createState(1);
  s.unlocks.grill = s.machines.grill.built = true;
  s.unlocks.meatCounter = true;
  const shown = id => padVisible(s, pad(id));
  assert.equal(shown('lumberjack2'), false);
  assert.equal(shown('up-lumberjack'), false);
  s.unlocks.lumberjack = true; s.unlocks.hunter = true;
  assert.equal(shown('lumberjack2'), true);
  assert.equal(shown('hunter2'), true);
  assert.equal(shown('up-lumberjack'), true);
  assert.equal(shown('up-hunter'), true);
  standOn(s, 'hunter2');
  s.money = 1000;
  run(s, 3);
  assert.equal(s.unlocks.hunter2, true);
  assert.deepEqual(s.workers.map(w => w.type), ['hunter']);
});
