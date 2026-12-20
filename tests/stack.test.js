import { test } from 'node:test';
import assert from 'node:assert/strict';
import { capacity, pushItem, takeLast, count } from '../src/sim/stack.js';
import { createState } from '../src/sim/state.js';

test('pushItem refuses at capacity', () => {
  const s = ['log', 'log'];
  assert.equal(pushItem(s, 'log', 2), false);
  assert.equal(s.length, 2);
  assert.equal(pushItem(s, 'plank', 3), true);
  assert.deepEqual(s, ['log', 'log', 'plank']);
});

test('takeLast removes topmost matching item', () => {
  const s = ['log', 'plank', 'log'];
  assert.equal(takeLast(s, 'plank'), true);
  assert.deepEqual(s, ['log', 'log']);
  assert.equal(takeLast(s, 'rawMeat'), false);
  assert.equal(count(s, 'log'), 2);
});

test('capacity starts at 30 and grows 4 per bag level', () => {
  assert.equal(capacity(createState(1)), 30);
  const st = createState(1);
  st.upgrades.bag = 2;
  assert.equal(capacity(st), 38);
});
