import { LAYOUT } from './state.js';
import { hitTree, hitBear } from './combat.js';
import { depositToMachine, depositToCounter } from './production.js';

const SPEED = 3, CAP = 5, HIT_EVERY = 0.6, REACH = 1.2;
// Her yükseltme seviyesi: %15 hız, +2 taşıma.
const lvl = (s, w) => s.upgrades[w.type] || 0;
const wSpeed = (s, w) => SPEED * (1 + 0.15 * lvl(s, w));
const wCap = (s, w) => CAP + 2 * lvl(s, w);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const zoneOpen = (state, zone) => zone === 1 || state.unlocks.zone2;

function moveTo(w, tx, tz, dt, stopAt, speed = SPEED) {
  const dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz);
  if (d <= stopAt) return d;
  const s = Math.min(speed * dt, d - stopAt);
  w.x += (dx / d) * s; w.z += (dz / d) * s;
  w.dir = Math.atan2(dx, dz);
  return d - s;
}

// Oduncu ve avcı: hedefe git, vur, dolunca makineye taşı.
function gatherer(state, w, dt, cfg) {
  if (w.mode === 'deliver') {
    const to = cfg.dropAt();
    if (moveTo(w, to.x, to.z, dt, 0.4, wSpeed(state, w)) <= 0.4) {
      cfg.deliver(state, w.stack);
      w.mode = 'seek';
    }
    return;
  }
  let target = cfg.list(state).find(t => t.id === w.targetId && cfg.alive(t));
  if (!target) {
    target = cfg.list(state).filter(t => cfg.alive(t) && zoneOpen(state, t.zone))
      .sort((a, b) => dist(a, w) - dist(b, w))[0];
    w.targetId = target ? target.id : null;
  }
  if (!target) {
    if (w.stack.length) w.mode = 'deliver';
    return;
  }
  if (moveTo(w, target.x, target.z, dt, REACH, wSpeed(state, w)) > REACH + 1e-6) { w.t = 0; return; }
  w.t += dt;
  const every = HIT_EVERY / (1 + 0.15 * lvl(state, w));
  if (w.t + 1e-9 < every) return;
  w.t -= every;
  cfg.hit(state, target, w, wCap(state, w));
  if (w.stack.length >= wCap(state, w)) { w.mode = 'deliver'; w.targetId = null; }
}

const KINDS = {
  lumberjack: {
    dropAt: () => LAYOUT.counters.log.drop,
    deliver: (s, stack) => depositToCounter(s, 'log', stack),
    list: s => s.trees,
    alive: t => t.hp > 0,
    hit: (s, t, w, cap) => hitTree(s, t, w.stack, cap),
  },
  hunter: {
    dropAt: () => LAYOUT.machines.grill.input,
    deliver: (s, stack) => depositToMachine(s, 'grill', stack),
    list: s => s.bears,
    alive: b => b.mode !== 'dead',
    hit: (s, b, w, cap) => hitBear(s, b, 2 + Math.floor(s.upgrades.axe / 2), w.stack, cap),
  },
};

export function updateWorkers(state, dt) {
  for (const w of state.workers) {
    if (w.type === 'cashier') {
      const r = LAYOUT.counters[w.counter].register;
      moveTo(w, r.x, r.z, dt, 0);
    } else gatherer(state, w, dt, KINDS[w.type]);
  }
}
