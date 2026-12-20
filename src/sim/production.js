import { CONFIG } from './config.js';
import { LAYOUT } from './state.js';
import { capacity, pushItem, takeLast } from './stack.js';
import { sellPrice, machineInterval } from './economy.js';

const ZONE_R = 1.2, CASH_R = 1.5;
const MACHINE_IO = { grill: ['rawMeat', 'cookedMeat'] };
const COUNTER_ITEM = { log: 'log', meat: 'cookedMeat' };
const CASHIER = { log: 'cashierLog', meat: 'cashierMeat' };
const MACHINE_OUT_CAP = 40;

const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) <= r;

// Yığındaki tüm uygun malzemeyi makineye boşaltır.
export function depositToMachine(state, key, stack) {
  const [inItem] = MACHINE_IO[key];
  let n = 0;
  while (takeLast(stack, inItem)) n++;
  state.machines[key].input += n;
  return n;
}

// Yığındaki uygun malları tezgâha, yer kaldıkça koyar.
export function depositToCounter(state, key, stack) {
  const c = state.counters[key];
  let n = 0;
  while (c.stock < CONFIG.counterCap && takeLast(stack, COUNTER_ITEM[key])) { c.stock++; n++; }
  return n;
}

function playerTransfer(state) {
  const p = state.player;
  const cap = capacity(state);
  for (const key of Object.keys(MACHINE_IO)) {
    const m = state.machines[key], L = LAYOUT.machines[key];
    if (!m.built) continue;
    const [inItem, outItem] = MACHINE_IO[key];
    if (near(p, L.input, ZONE_R)) { if (takeLast(p.stack, inItem)) m.input++; return; }
    if (near(p, L.output, ZONE_R)) {
      if (m.output > 0 && pushItem(p.stack, outItem, cap)) m.output--;
      return;
    }
  }
  for (const key of Object.keys(COUNTER_ITEM)) {
    const c = state.counters[key];
    if (!c.built || !near(p, LAYOUT.counters[key].drop, ZONE_R)) continue;
    if (c.stock < CONFIG.counterCap && takeLast(p.stack, COUNTER_ITEM[key])) {
      c.stock++;
      state.events.push({ type: 'stock', counter: key });
    }
    return;
  }
}

function updateMachines(state, dt) {
  for (const key of Object.keys(MACHINE_IO)) {
    const m = state.machines[key];
    if (!m.built || m.input <= 0 || m.output >= MACHINE_OUT_CAP) { m.t = 0; continue; }
    m.t += dt;
    const iv = machineInterval(state, key);
    if (m.t + 1e-9 >= iv) { m.t -= iv; m.input--; m.output++; }
  }
}

function pile(state, counter) {
  let p = state.cashPiles.find(c => c.counter === counter);
  if (!p) { p = { counter, amount: 0 }; state.cashPiles.push(p); }
  return p;
}

function moveTo(c, tx, tz, dt) {
  const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
  if (d < 1e-6) return 0;
  const s = Math.min(CONFIG.customer.speed * dt, d);
  c.x += (dx / d) * s; c.z += (dz / d) * s;
  c.dir = Math.atan2(dx, dz);
  return d - s;
}

function updateCustomers(state, dt, rng) {
  const cc = CONFIG.customer, sp = LAYOUT.customerSpawn, p = state.player;
  for (const key of Object.keys(COUNTER_ITEM)) {
    const counter = state.counters[key], L = LAYOUT.counters[key];
    if (!counter.built) continue;
    const queue = state.customers.filter(c => c.counter === key && c.mode !== 'leave').sort((a, b) => a.id - b.id);

    const tk = 'spawn-' + key;
    state.timers[tk] = (state.timers[tk] || 0) + dt;
    if (state.timers[tk] >= cc.spawnEvery) {
      state.timers[tk] = 0;
      if (queue.length < cc.maxQueue) {
        const c = {
          id: state.nextId++, counter: key, x: sp.x, z: sp.z, mode: 'walk', patience: cc.patience,
          want: cc.wantMin + Math.floor(rng() * (cc.wantMax - cc.wantMin + 1)),
        };
        state.customers.push(c); queue.push(c);
      }
    }

    const cashierOrPlayer = state.unlocks[CASHIER[key]] || (p.deadT <= 0 && near(p, L.register, ZONE_R));
    queue.forEach((c, slot) => {
      const left = moveTo(c, L.x, 11 + 1.2 * slot, dt);
      if (c.mode === 'walk' && left < 0.05) c.mode = 'wait';
      if (c.mode !== 'wait') return;
      if (slot === 0 && left < 0.3 && counter.stock >= c.want && cashierOrPlayer) {
        counter.stock -= c.want;
        pile(state, key).amount += c.want * sellPrice(state, COUNTER_ITEM[key]);
        c.mode = 'leave';
        state.events.push({ type: 'sale', counter: key, x: c.x, z: c.z });
        return;
      }
      c.patience -= dt;
      if (c.patience <= 0) { c.mode = 'leave'; state.events.push({ type: 'angry', x: c.x, z: c.z }); }
    });
  }
  for (const c of state.customers) if (c.mode === 'leave') c.gone = moveTo(c, sp.x, sp.z, dt) < 0.5;
  state.customers = state.customers.filter(c => !c.gone);
}

function collectCash(state) {
  const p = state.player;
  if (p.deadT > 0) return;
  for (const pl of state.cashPiles) {
    if (pl.amount > 0 && near(p, LAYOUT.counters[pl.counter].register, CASH_R)) {
      state.money += pl.amount;
      state.events.push({ type: 'cash', amount: pl.amount, x: p.x, z: p.z });
      pl.amount = 0;
    }
  }
}

export function updateProduction(state, dt, rng) {
  state.timers.xfer = (state.timers.xfer || 0) + dt;
  while (state.timers.xfer + 1e-9 >= CONFIG.transferInterval) {
    state.timers.xfer -= CONFIG.transferInterval;
    if (state.player.deadT <= 0) playerTransfer(state);
  }
  updateMachines(state, dt);
  updateCustomers(state, dt, rng);
  collectCash(state);
}
