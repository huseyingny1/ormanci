import { CONFIG } from './config.js';
import { updateCombat } from './combat.js';
import { speed, updatePads } from './economy.js';
import { updateProduction } from './production.js';
import { updateWorkers } from './workers.js';

function movePlayer(state, input, dt) {
  const p = state.player;
  let { moveX: mx, moveZ: mz } = input;
  const len = Math.hypot(mx, mz);
  if (len > 1) { mx /= len; mz /= len; }
  const moving = len > 0.05;
  if (p.deadT > 0 || !moving) return false;
  const sp = speed(state);
  const b = CONFIG.bounds;
  p.x = Math.min(b.maxX, Math.max(b.minX, p.x + mx * sp * dt));
  p.z = Math.min(b.maxZ, Math.max(state.unlocks.zone2 ? b.minZ : b.lockedMinZ, p.z + mz * sp * dt));
  p.dir = Math.atan2(mx, mz);
  return true;
}

// Tüm sistemleri bir adım ilerletir. state yerinde değişir.
export function step(state, input, dt, rng) {
  dt = Math.min(Math.max(dt, 0), CONFIG.maxDt);
  state.events = [];
  state.time += dt;
  const moving = movePlayer(state, input, dt);
  updateCombat(state, dt, rng, moving);
  updatePads(state, dt);
  updateProduction(state, dt, rng);
  updateWorkers(state, dt);
}
