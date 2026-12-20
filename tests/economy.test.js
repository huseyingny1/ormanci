import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, PADS } from '../src/sim/state.js';
import { upgradeCost, sellPrice } from '../src/sim/economy.js';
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

test('pad payment is partial and persists', () => {
  const s = createState(1);
  standOn(s, 'sawmill');
  s.money = 10;
  run(s, 1);
  assert.equal(s.money, 0);
  assert.equal(s.padPaid.sawmill, 10);
  assert.equal(s.unlocks.sawmill, false);
  s.money = 25;
  run(s, 1);
  assert.equal(s.unlocks.sawmill, true);
  assert.equal(s.machines.sawmill.built, true);
  assert.equal(s.money, 5);
  assert.equal(s.padPaid.sawmill, 0);
});

test('hidden pad takes no money', () => {
  const s = createState(1);
  standOn(s, 'plankCounter');
  s.money = 100;
  run(s, 1);
  assert.equal(s.money, 100);
});

test('buying lumberjack adds one worker', () => {
  const s = createState(1);
  s.unlocks.sawmill = true; s.machines.sawmill.built = true;
  standOn(s, 'lumberjack');
  s.money = 200;
  run(s, 2);
  assert.equal(s.unlocks.lumberjack, true);
  assert.equal(s.workers.length, 1);
  assert.equal(s.workers[0].type, 'lumberjack');
});

test('upgrade pad raises level and next price appears', () => {
  const s = createState(1);
  standOn(s, 'up-axe');
  s.money = 40;
  run(s, 1);
  assert.equal(s.upgrades.axe, 1);
  assert.equal(s.money, 0);
});
