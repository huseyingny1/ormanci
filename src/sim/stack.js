import { CONFIG } from './config.js';

// Sırttaki yığın: dizinin sonu yığının tepesi.
export const capacity = state => CONFIG.player.stackBase + 4 * state.upgrades.bag;

export function pushItem(stack, item, cap) {
  if (stack.length >= cap) return false;
  stack.push(item);
  return true;
}

export function takeLast(stack, item) {
  const i = stack.lastIndexOf(item);
  if (i < 0) return false;
  stack.splice(i, 1);
  return true;
}

export const count = (stack, item) => stack.reduce((n, it) => n + (it === item), 0);
