import { LAYOUT, PADS } from './state.js';
import { capacity, count } from './stack.js';
import { padPrice, padVisible } from './economy.js';

const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Oyuncuya gösterilen sıradaki hedef (ok bunu gösterir). Yoksa null.
export function nextGoal(state) {
  const p = state.player, st = p.stack;
  const full = st.length >= capacity(state);
  if (full) {
    if (count(st, 'log') && state.machines.sawmill.built && !state.counters.plank.built) return LAYOUT.machines.sawmill.input;
    if (count(st, 'rawMeat') && state.machines.grill.built) return LAYOUT.machines.grill.input;
    if (count(st, 'log') && state.machines.sawmill.built) return LAYOUT.machines.sawmill.input;
    if (count(st, 'plank') && state.counters.plank.built) return LAYOUT.counters.plank.drop;
    if (count(st, 'cookedMeat') && state.counters.meat.built) return LAYOUT.counters.meat.drop;
    return LAYOUT.counters.log.drop;
  }
  const pad = PADS.find(pd => padVisible(state, pd) && state.money >= padPrice(state, pd) - (state.padPaid[pd.id] || 0));
  if (pad) return { x: pad.x, z: pad.z };
  const pile = state.cashPiles.find(c => c.amount > 0);
  if (pile) return LAYOUT.counters[pile.counter].register;
  if (st.length === 0) {
    const t = state.trees.filter(t => t.hp > 0 && t.zone === 1).sort((a, b) => d(a, p) - d(b, p))[0];
    return t ? { x: t.x, z: t.z } : null;
  }
  return null;
}
