import { CONFIG } from './config.js';
import { LAYOUT } from './state.js';
import { capacity, pushItem } from './stack.js';

export const axeDamage = state => (1 + state.upgrades.axe) * (state.unlocks.saw ? 2 : 1);
export const treeDamage = state => (state.unlocks.saw ? CONFIG.tree.hp : 1);
export const maxHp = state => CONFIG.player.hp + 25 * state.upgrades.health;

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bearActive = (state, b) => b.zone === 1 || state.unlocks.zone2;

function moveToward(e, tx, tz, speed, dt, stopAt = 0) {
  const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz);
  if (d <= stopAt || d === 0) return d;
  const s = Math.min(speed * dt, d - stopAt);
  e.x += (dx / d) * s; e.z += (dz / d) * s;
  e.dir = Math.atan2(dx, dz);
  return d - s;
}

// Ağaca bir vuruş: her can puanı bir odun. Yer yoksa vurmaz.
export function hitTree(state, tree, stack, cap, dmg = 1) {
  if (tree.hp <= 0 || stack.length >= cap) return false;
  const n = Math.min(dmg, tree.hp, cap - stack.length);
  tree.hp -= n;
  for (let i = 0; i < n; i++) stack.push('log');
  state.events.push({ type: 'chop', x: tree.x, z: tree.z, id: tree.id });
  if (tree.hp <= 0) tree.regrowT = CONFIG.tree.regrow;
  return true;
}

// Ayıya bir vuruş: ölürse sığan kadar çiğ et düşer.
export function hitBear(state, bear, dmg, stack, cap) {
  if (bear.mode === 'dead') return false;
  bear.hp -= dmg;
  state.events.push({ type: 'hitBear', x: bear.x, z: bear.z, id: bear.id });
  if (bear.hp <= 0) {
    bear.mode = 'dead';
    bear.respawnT = CONFIG.bear.respawn;
    // Izgara yokken et düşmez: çiğ eti koyacak yer olmazdı.
    if (state.machines.grill.built) {
      for (let i = 0; i < CONFIG.bear[bear.zone].drop; i++) pushItem(stack, 'rawMeat', cap);
      state.events.push({ type: 'drop', x: bear.x, z: bear.z, id: bear.id });
    }
  }
  return true;
}

function killPlayer(state) {
  const p = state.player;
  p.hp = 0;
  p.deadT = CONFIG.player.respawn;
  p.stack.length = 0;
  for (const b of state.bears) if (b.mode === 'chase') b.mode = 'wander';
  state.events.push({ type: 'playerDied', x: p.x, z: p.z });
}

function updatePlayerAttack(state, dt, moving) {
  const p = state.player;
  const reach = CONFIG.player.reach;
  const bear = state.bears
    .filter(b => b.mode !== 'dead' && bearActive(state, b) && dist(b, p) <= reach)
    .sort((a, b) => dist(a, p) - dist(b, p))[0];
  const cap = capacity(state);
  const tree = bear ? null : state.trees
    .filter(t => t.hp > 0 && dist(t, p) <= reach)
    .sort((a, b) => dist(a, p) - dist(b, p))[0];
  if (moving || (!bear && !(tree && p.stack.length < cap))) { p.attackT = 0; return; }
  p.attackT += dt;
  if (p.attackT + 1e-9 < CONFIG.player.attackInterval) return;
  p.attackT -= CONFIG.player.attackInterval;
  if (bear) hitBear(state, bear, axeDamage(state), p.stack, cap);
  else hitTree(state, tree, p.stack, cap, treeDamage(state));
}

function updateBear(state, b, dt, rng) {
  const cfg = CONFIG.bear;
  const p = state.player;
  if (b.mode === 'dead') {
    b.respawnT -= dt;
    if (b.respawnT <= 0) {
      Object.assign(b, { mode: 'wander', hp: cfg[b.zone].hp, x: b.homeX, z: b.homeZ, tx: b.homeX, tz: b.homeZ, attackT: 0 });
    }
    return;
  }
  const alive = p.deadT <= 0;
  const d = dist(b, p);
  if (b.mode === 'wander' && alive && d <= cfg.aggro && p.z <= -6) b.mode = 'chase';
  const inCamp = p.z > -6;
  if (b.mode === 'chase' && (!alive || d > cfg.aggro * 1.5 || inCamp)) b.mode = 'wander';

  if (b.mode === 'chase') {
    moveToward(b, p.x, p.z, cfg.speed, dt, cfg.reach * 0.8);
    if (dist(b, p) <= cfg.reach) {
      b.attackT += dt;
      if (b.attackT + 1e-9 >= cfg.attackInterval) {
        b.attackT -= cfg.attackInterval;
        p.hp -= cfg[b.zone].dmg;
        state.events.push({ type: 'bearHit', x: p.x, z: p.z, id: b.id });
        if (p.hp <= 0) killPlayer(state);
      }
    } else b.attackT = 0;
  } else {
    if (Math.hypot(b.tx - b.x, b.tz - b.z) < 0.3) {
      const a = rng() * Math.PI * 2, r = rng() * 5;
      const zb = LAYOUT.bearAreas[b.zone];
      b.tx = Math.min(zb.maxX, Math.max(zb.minX, b.homeX + Math.cos(a) * r));
      b.tz = Math.min(zb.maxZ, Math.max(zb.minZ, b.homeZ + Math.sin(a) * r));
    }
    moveToward(b, b.tx, b.tz, cfg.speed * 0.4, dt);
  }
}

export function updateCombat(state, dt, rng, moving) {
  const p = state.player;
  for (const t of state.trees) {
    if (t.hp <= 0) { t.regrowT -= dt; if (t.regrowT <= 0) t.hp = CONFIG.tree.hp; }
  }
  if (p.deadT > 0) {
    p.deadT -= dt;
    if (p.deadT <= 0) {
      Object.assign(p, { deadT: 0, hp: maxHp(state), x: LAYOUT.spawn.x, z: LAYOUT.spawn.z, attackT: 0 });
    }
  } else {
    updatePlayerAttack(state, dt, moving);
    if (p.z > -6) p.hp = Math.min(maxHp(state), p.hp + CONFIG.player.regen * dt);
  }
  for (const b of state.bears) if (bearActive(state, b)) updateBear(state, b, dt, rng);
}
