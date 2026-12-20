import { CONFIG } from './config.js';
import { PADS } from './state.js';

const PRICE_KEY = { log: 'priceLog', plank: 'pricePlank', cookedMeat: 'priceMeat' };
const PAD_RADIUS = 1.2, PAY_TICK = 0.035;

export function upgradeCost(key, level) {
  const u = CONFIG.upgrades[key];
  if (level >= u.max) return null;
  return Math.round(u.base * CONFIG.costGrowth ** level);
}

export function sellPrice(state, item) {
  const k = PRICE_KEY[item];
  return Math.round(CONFIG.items[item] * 1.15 ** (k ? state.upgrades[k] : 0));
}

export const speed = state => CONFIG.player.speed * (1 + 0.08 * state.upgrades.boots);
export const machineInterval = (state, m) => CONFIG.machines[m].interval * 0.85 ** state.upgrades[m];

export function padPrice(state, pad) {
  return pad.kind === 'unlock' ? CONFIG.unlockPrices[pad.key] : upgradeCost(pad.key, state.upgrades[pad.key]);
}

export function padVisible(state, pad) {
  if (!pad.requires.every(r => state.unlocks[r])) return false;
  return pad.kind === 'unlock' ? !state.unlocks[pad.key] : padPrice(state, pad) !== null;
}

const BUILDS = {
  sawmill: s => { s.machines.sawmill.built = true; },
  grill: s => { s.machines.grill.built = true; },
  plankCounter: s => { s.counters.plank.built = true; },
  meatCounter: s => { s.counters.meat.built = true; },
};

export function addWorker(state, type, x, z) {
  state.workers.push({ id: state.nextId++, type, x, z, stack: [], mode: 'seek', targetId: null, t: 0 });
}

function complete(state, pad) {
  if (pad.kind === 'unlock') {
    state.unlocks[pad.key] = true;
    BUILDS[pad.key]?.(state);
    if (['lumberjack', 'hunter', 'cashier'].includes(pad.key)) addWorker(state, pad.key, pad.x, pad.z);
  } else {
    state.upgrades[pad.key]++;
  }
  state.padPaid[pad.id] = 0;
  state.events.push({ type: 'unlock', id: pad.id, x: pad.x, z: pad.z });
}

export function updatePads(state, dt) {
  const p = state.player;
  if (p.deadT > 0) return;
  const pad = PADS.find(pd => Math.hypot(pd.x - p.x, pd.z - p.z) <= PAD_RADIUS && padVisible(state, pd));
  if (!pad) { state.timers.pay = 0; return; }
  state.timers.pay = (state.timers.pay || 0) + dt;
  while (state.timers.pay >= PAY_TICK && state.money > 0) {
    state.timers.pay -= PAY_TICK;
    const price = padPrice(state, pad);
    const paid = state.padPaid[pad.id] || 0;
    const amount = Math.min(state.money, price - paid, Math.max(1, Math.ceil(price / 35)));
    state.money -= amount;
    state.padPaid[pad.id] = paid + amount;
    if (state.padPaid[pad.id] >= price) { complete(state, pad); break; }
  }
}
