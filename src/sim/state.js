import { CONFIG } from './config.js';
import { makeRng } from './rng.js';

// Dünya yerleşimi (metre). Kamp (0,0); tezgâhlar güneyde, orman kuzeyde.
export const LAYOUT = Object.freeze({
  spawn: { x: 0, z: 0 },
  customerSpawn: { x: 0, z: 20 },
  counters: {
    log: { x: -6, z: 8, drop: { x: -6, z: 6.5 }, register: { x: -6, z: 9.5 } },
    plank: { x: 0, z: 8, drop: { x: 0, z: 6.5 }, register: { x: 0, z: 9.5 } },
    meat: { x: 6, z: 8, drop: { x: 6, z: 6.5 }, register: { x: 6, z: 9.5 } },
  },
  machines: {
    sawmill: { x: -7, z: 0, input: { x: -9, z: 0 }, output: { x: -7, z: 2 } },
    grill: { x: 7, z: 0, input: { x: 9, z: 0 }, output: { x: 7, z: 2 } },
  },
  zones: {
    1: { minX: -14, maxX: 14, minZ: -22, maxZ: -8 },
    2: { minX: -14, maxX: 14, minZ: -40, maxZ: -26 },
  },
});

function scatter(rng, zone, count, minGap, taken) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < 5000) {
    const x = zone.minX + rng() * (zone.maxX - zone.minX);
    const z = zone.minZ + rng() * (zone.maxZ - zone.minZ);
    if (taken.every(p => Math.hypot(p.x - x, p.z - z) >= minGap)) {
      const p = { x, z };
      out.push(p); taken.push(p);
    }
  }
  return out;
}

export function createState(seed = 1) {
  const rng = makeRng(seed);
  let nextId = 1;
  const trees = [], bears = [];
  for (const zone of [1, 2]) {
    const taken = [];
    for (const p of scatter(rng, LAYOUT.zones[zone], 18, 2.4, taken)) {
      trees.push({ id: nextId++, x: p.x, z: p.z, zone, hp: CONFIG.tree.hp, regrowT: 0 });
    }
    for (const p of scatter(rng, LAYOUT.zones[zone], 3, 1.5, taken)) {
      bears.push({
        id: nextId++, x: p.x, z: p.z, zone, hp: CONFIG.bear[zone].hp, mode: 'wander',
        tx: p.x, tz: p.z, attackT: 0, respawnT: 0, homeX: p.x, homeZ: p.z,
      });
    }
  }
  return {
    time: 0, money: 0, events: [],
    player: { x: LAYOUT.spawn.x, z: LAYOUT.spawn.z, dir: 0, hp: CONFIG.player.hp, stack: [], attackT: 0, deadT: 0 },
    trees, bears,
    machines: {
      sawmill: { built: false, input: 0, output: 0, t: 0 },
      grill: { built: false, input: 0, output: 0, t: 0 },
    },
    counters: {
      log: { built: true, stock: 0 },
      plank: { built: false, stock: 0 },
      meat: { built: false, stock: 0 },
    },
    customers: [], cashPiles: [], workers: [],
    upgrades: { axe: 0, bag: 0, boots: 0, health: 0, sawmill: 0, grill: 0, priceLog: 0, pricePlank: 0, priceMeat: 0 },
    unlocks: {
      sawmill: false, plankCounter: false, grill: false, meatCounter: false,
      lumberjack: false, hunter: false, cashier: false, zone2: false,
    },
    padPaid: {},
    timers: {},
    nextId,
  };
}

// Açılış ve yükseltme alanları. Görünmesi için requires'taki her şey açık olmalı.
const up = (key, x, z, requires = []) => ({ id: 'up-' + key, kind: 'upgrade', key, x, z, requires });
const un = (key, x, z, requires = []) => ({ id: key, kind: 'unlock', key, x, z, requires });
export const PADS = Object.freeze([
  un('sawmill', -7, 0),
  un('plankCounter', 0, 8, ['sawmill']),
  un('grill', 7, 0, ['sawmill']),
  un('meatCounter', 6, 8, ['grill']),
  un('lumberjack', -11, -4, ['sawmill']),
  un('hunter', 11, -4, ['meatCounter']),
  un('cashier', 2.5, 10.5, ['plankCounter']),
  un('zone2', 0, -24, ['hunter']),
  up('axe', -6, -3), up('bag', -2, -3), up('boots', 2, -3), up('health', 6, -3),
  up('sawmill', -4.5, 0, ['sawmill']), up('grill', 4.5, 0, ['grill']),
  up('priceLog', -3.5, 6.5), up('pricePlank', 2.5, 6.5, ['plankCounter']), up('priceMeat', 8.5, 6.5, ['meatCounter']),
]);
