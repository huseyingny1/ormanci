import { LAYOUT } from './state.js';
import { hitTree, hitBear } from './combat.js';
import { depositToMachine, depositToCounter } from './production.js';

const SPEED = 3, CAP = 5, HIT_EVERY = 0.6, REACH = 1.2;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const zoneOpen = (state, zone) => zone === 1 || state.unlocks.zone2;

function moveTo(w, tx, tz, dt, stopAt) {
  const dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz);
  if (d <= stopAt) return d;
  const s = Math.min(SPEED * dt, d - stopAt);
  w.x += (dx / d) * s; w.z += (dz / d) * s;
  w.dir = Math.atan2(dx, dz);
  return d - s;
}

// Oduncu ve avcı: hedefe git, vur, dolunca makineye taşı.
function gatherer(state, w, dt, cfg) {
  if (w.mode === 'deliver') {
    const to = cfg.dropAt();
    if (moveTo(w, to.x, to.z, dt, 0.4) <= 0.4) {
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
  if (moveTo(w, target.x, target.z, dt, REACH) > REACH + 1e-6) { w.t = 0; return; }
  w.t += dt;
  if (w.t + 1e-9 < HIT_EVERY) return;
  w.t -= HIT_EVERY;
  cfg.hit(state, target, w);
  if (w.stack.length >= CAP) { w.mode = 'deliver'; w.targetId = null; }
}

const KINDS = {
  lumberjack: {
    dropAt: () => LAYOUT.counters.log.drop,
    deliver: (s, stack) => depositToCounter(s, 'log', stack),
    list: s => s.trees,
    alive: t => t.hp > 0,
    hit: (s, t, w) => hitTree(s, t, w.stack, CAP),
  },
  hunter: {
    dropAt: () => LAYOUT.machines.grill.input,
    deliver: (s, stack) => depositToMachine(s, 'grill', stack),
    list: s => s.bears,
    alive: b => b.mode !== 'dead',
    hit: (s, b, w) => hitBear(s, b, 2 + Math.floor(s.upgrades.axe / 2), w.stack, CAP),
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
