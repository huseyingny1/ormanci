import { CONFIG } from './config.js';
import { makeRng } from './rng.js';

// Dünya yerleşimi (metre). Kamp (0,0); tezgâhlar güneyde, orman kuzeyde.
export const LAYOUT = Object.freeze({
  spawn: { x: 0, z: 0 },
  customerSpawn: { x: 0, z: 20 },
  counters: {
    log: { x: -4, z: 8, drop: { x: -4, z: 6.5 }, register: { x: -4, z: 9.5 } },
    meat: { x: 4, z: 8, drop: { x: 4, z: 6.5 }, register: { x: 4, z: 9.5 } },
  },
  machines: {
    grill: { x: 6, z: 0, input: { x: 8.5, z: 0 }, output: { x: 6, z: 2.2 } },
  },
  // Her bölgede sol taraf ağaç, sağ taraf ayı.
  zones: {
    1: { minX: -14, maxX: 14, minZ: -22, maxZ: -8 },
    2: { minX: -14, maxX: 14, minZ: -40, maxZ: -26 },
  },
  treeAreas: {
    1: { minX: -14, maxX: -2, minZ: -22, maxZ: -8 },
    2: { minX: -14, maxX: -2, minZ: -40, maxZ: -26 },
  },
  bearAreas: {
    1: { minX: 2, maxX: 14, minZ: -22, maxZ: -8 },
    2: { minX: 2, maxX: 14, minZ: -40, maxZ: -26 },
  },
  bearCount: { 1: 8, 2: 6 },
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
    for (const p of scatter(rng, LAYOUT.treeAreas[zone], 18, 2.2, [])) {
      trees.push({ id: nextId++, x: p.x, z: p.z, zone, hp: CONFIG.tree.hp, regrowT: 0 });
    }
    for (const p of scatter(rng, LAYOUT.bearAreas[zone], LAYOUT.bearCount[zone], 2.5, [])) {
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
      grill: { built: false, input: 0, output: 0, t: 0 },
    },
    counters: {
      log: { built: true, stock: 0 },
      meat: { built: false, stock: 0 },
    },
    customers: [], cashPiles: [], workers: [],
    upgrades: { axe: 0, bag: 0, boots: 0, health: 0, grill: 0, lumberjack: 0, hunter: 0, priceLog: 0, priceMeat: 0 },
    unlocks: {
      grill: false, meatCounter: false, cashierLog: false, cashierMeat: false,
      lumberjack: false, hunter: false, lumberjack2: false, hunter2: false, saw: false, zone2: false,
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
  un('grill', 6, 0),
  un('meatCounter', 4, 8, ['grill']),
  un('cashierLog', -7.5, 9.5, ['meatCounter']),
  un('cashierMeat', 7.5, 9.5, ['cashierLog']),
  un('lumberjack', -10, 1, ['meatCounter']),
  un('hunter', 10.5, -3, ['meatCounter']),
  un('lumberjack2', -12.5, 1, ['lumberjack']),
  un('hunter2', 13, -3, ['hunter']),
  up('lumberjack', -10, 3.5, ['lumberjack']),
  up('hunter', 11, -0.5, ['hunter']),
  { ...un('saw', -9.5, -3), minAxe: CONFIG.sawAxeLevel },
  un('zone2', 0, -24, ['hunter']),
  up('axe', -6, -3), up('bag', -2, -3), up('boots', 2, -3, ['grill']), up('health', 6, -3, ['grill']),
  up('grill', 3.5, 0, ['grill']),
  up('priceLog', -7, 6.5), up('priceMeat', 7, 6.5, ['meatCounter']),
]);
