import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { run } from './helpers.js';

function bearAt(s, x, z, zone = 1) {
  const b = s.bears.find(b => b.zone === zone);
  Object.assign(b, { x, z, homeX: x, homeZ: z, tx: x, tz: z });
  s.bears = [b];
  return b;
}

test('standing next to tree for 1.35s yields 3 logs and tree regrows after 8s', () => {
  const s = createState(1);
  s.bears = [];
  const t = s.trees[0];
  s.player.x = t.x + 1; s.player.z = t.z;
  run(s, 1.35);
  assert.deepEqual(s.player.stack, ['log', 'log', 'log']);
  assert.equal(t.hp, 0);
  s.player.x = 0; s.player.z = 0;
  run(s, 8.1);
  assert.equal(t.hp, 3);
});

test('moving player does not attack', () => {
  const s = createState(1);
  s.bears = [];
  s.player.x = 18; s.player.z = s.trees[0].z;
  s.trees[0].x = 17;
  run(s, 1, { moveX: 1, moveZ: 0 });
  assert.equal(s.player.stack.length, 0);
});

test('bear hp10 dies after 10 hits at axe 0 and drops 2 rawMeat', () => {
  const s = createState(1);
  s.machines.grill.built = true;
  s.trees = [];
  const b = bearAt(s, 0, -12);
  s.player.x = 1; s.player.z = -12;
  run(s, 3.8);
  assert.ok(b.hp > 0);
  run(s, 0.25);
  assert.equal(b.mode, 'dead');
  assert.deepEqual(s.player.stack, ['rawMeat', 'rawMeat']);
});

test('axe level 4 kills a 10hp bear in 2 hits', () => {
  const s = createState(1);
  s.trees = [];
  s.upgrades.axe = 4;
  const b = bearAt(s, 0, -12);
  s.player.x = 1; s.player.z = -12;
  run(s, 0.85);
  assert.equal(b.mode, 'dead');
});

test('bear chases and damages player inside aggro', () => {
  const s = createState(1);
  s.trees = [];
  bearAt(s, 0, -12);
  s.player.x = 3; s.player.z = -12;
  run(s, 2);
  assert.ok(s.player.hp < 100);
});

test('player death clears stack and respawns at camp after 3s with full hp', () => {
  const s = createState(1);
  s.trees = [];
  const b = bearAt(s, 0, -12);
  s.player.x = 1; s.player.z = -12;
  s.player.hp = 1; s.player.stack = ['log', 'log'];
  run(s, 1.1);
  assert.ok(s.player.deadT > 0);
  assert.equal(s.player.stack.length, 0);
  assert.equal(b.mode, 'wander');
  run(s, 3.05);
  assert.equal(s.player.deadT, 0);
  assert.equal(s.player.hp, 100);
  assert.equal(s.player.x, 0);
  assert.equal(s.player.z, 0);
});

test('wandering bears stay on the bear side', () => {
  const s = createState(1);
  s.player.x = 0; s.player.z = 10;
  run(s, 60);
  assert.ok(s.bears.every(b => b.x >= 2 - 1e-9));
});

test('zone2 bears do nothing while locked', () => {
  const s = createState(1);
  s.trees = [];
  const b = bearAt(s, 0, -30, 2);
  s.player.x = 1; s.player.z = -30;
  run(s, 2);
  assert.equal(s.player.hp, 100);
  assert.equal(b.x, 0);
  assert.equal(b.hp, 25);
});

test('saw fells a whole tree in one hit', () => {
  const s = createState(1);
  s.bears = [];
  s.unlocks.saw = true;
  const t = s.trees[0];
  s.player.x = t.x + 1; s.player.z = t.z;
  run(s, 0.45);
  assert.deepEqual(s.player.stack, ['log', 'log', 'log']);
});

test('bears drop no meat before the grill exists', () => {
  const s = createState(1);
  s.trees = [];
  s.upgrades.axe = 9;
  const b = bearAt(s, 0, -12);
  s.player.x = 1; s.player.z = -12;
  run(s, 0.45);
  assert.equal(b.mode, 'dead');
  assert.deepEqual(s.player.stack, []);
});
