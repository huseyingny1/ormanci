// Tüm oyun ayarları tek yerde.
export const CONFIG = Object.freeze({
  maxDt: 0.05,
  player: { speed: 4, hp: 100, regen: 5, respawn: 3, attackInterval: 0.4, reach: 1.6, stackBase: 30 },
  items: { log: 2, rawMeat: 0, cookedMeat: 12 },
  tree: { hp: 3, regrow: 8 },
  bear: {
    1: { hp: 10, dmg: 8, drop: 2 },
    2: { hp: 25, dmg: 15, drop: 3 },
    aggro: 6, speed: 2.2, attackInterval: 1.0, reach: 1.4, respawn: 15,
  },
  machines: { grill: { interval: 2.0 } },
  customer: { spawnEvery: 4, maxQueue: 4, wantMin: 1, wantMax: 3, patience: 25, speed: 2 },
  counterCap: 30,
  transferInterval: 0.08,
  unlockPrices: {
    grill: 60, meatCounter: 80, cashierLog: 200, cashierMeat: 300,
    lumberjack: 150, hunter: 250, lumberjack2: 400, hunter2: 500, saw: 250, zone2: 800,
  },
  upgrades: {
    axe: { base: 40, max: 10 }, bag: { base: 30, max: 10 }, boots: { base: 35, max: 8 }, health: { base: 50, max: 8 },
    grill: { base: 80, max: 8 }, lumberjack: { base: 120, max: 8 }, hunter: { base: 150, max: 8 }, priceLog: { base: 50, max: 10 }, priceMeat: { base: 90, max: 10 },
  },
  sawAxeLevel: 3,
  costGrowth: 1.6,
  bounds: { minX: -18, maxX: 18, minZ: -44, maxZ: 22, lockedMinZ: -24 },
});
