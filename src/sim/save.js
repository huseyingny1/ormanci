import { CONFIG } from './config.js';
import { createState, LAYOUT } from './state.js';
import { addWorker } from './economy.js';

const VERSION = 1;
const ITEMS = new Set(['log', 'plank', 'rawMeat', 'cookedMeat']);
const WORKER_TYPES = new Set(['lumberjack', 'hunter', 'cashier']);

export function serialize(s) {
  return JSON.stringify({
    v: VERSION,
    money: s.money,
    upgrades: s.upgrades,
    unlocks: s.unlocks,
    padPaid: s.padPaid,
    machines: Object.fromEntries(Object.entries(s.machines).map(([k, m]) => [k, { built: m.built, input: m.input, output: m.output }])),
    counters: Object.fromEntries(Object.entries(s.counters).map(([k, c]) => [k, { built: c.built, stock: c.stock }])),
    stack: s.player.stack,
    workers: s.workers.map(w => w.type),
  });
}

const num = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;

function overlay(s, d) {
  if (!d || d.v !== VERSION || !num(d.money)) throw new Error('bad save');
  s.money = d.money;
  for (const k of Object.keys(s.upgrades)) {
    const v = d.upgrades?.[k];
    if (v === undefined) continue;
    if (!Number.isInteger(v) || v < 0 || v > CONFIG.upgrades[k].max) throw new Error('bad upgrade');
    s.upgrades[k] = v;
  }
  for (const k of Object.keys(s.unlocks)) s.unlocks[k] = d.unlocks?.[k] === true;
  for (const [k, v] of Object.entries(d.padPaid || {})) { if (!num(v)) throw new Error('bad pad'); s.padPaid[k] = v; }
  for (const k of Object.keys(s.machines)) {
    const m = d.machines?.[k];
    if (!m) continue;
    if (!num(m.input) || !num(m.output)) throw new Error('bad machine');
    Object.assign(s.machines[k], { built: m.built === true, input: m.input, output: m.output });
  }
  for (const k of Object.keys(s.counters)) {
    const c = d.counters?.[k];
    if (!c) continue;
    if (!num(c.stock)) throw new Error('bad counter');
    Object.assign(s.counters[k], { built: k === 'log' || c.built === true, stock: c.stock });
  }
  s.player.stack = (Array.isArray(d.stack) ? d.stack : []).filter(i => ITEMS.has(i));
  for (const t of Array.isArray(d.workers) ? d.workers : []) {
    if (WORKER_TYPES.has(t)) addWorker(s, t, LAYOUT.spawn.x, LAYOUT.spawn.z);
  }
  return s;
}

// Bozuk ya da eski kayıt: temiz başlangıç.
export function deserialize(str, seed) {
  try {
    return overlay(createState(seed), JSON.parse(str));
  } catch {
    return createState(seed);
  }
}
