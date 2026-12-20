import * as THREE from 'three';
import { instance } from './assets.js';
import { makeLabel, pill, FONT } from './labels.js';
import { LAYOUT, PADS } from '../sim/state.js';
import { CONFIG } from '../sim/config.js';
import { padPrice, padVisible } from '../sim/economy.js';
import { nextGoal } from '../sim/goal.js';
import { makeRng } from '../sim/rng.js';

const ITEM_H = { log: 0.2, plank: 0.09, rawMeat: 0.15, cookedMeat: 0.17 };
const PAD_NAMES = {
  saw: 'Testere', grill: 'Izgara', meatCounter: 'Et tezgâhı',
  lumberjack: 'Oduncu', hunter: 'Avcı', lumberjack2: '2. Oduncu', hunter2: '2. Avcı', cashierLog: 'Odun kasiyeri', cashierMeat: 'Et kasiyeri', zone2: 'Derin orman',
  axe: 'Balta', bag: 'Çanta', boots: 'Hız', health: 'Can',
  'up-grill': 'Izgara hızı', 'up-lumberjack': 'Oduncu gücü', 'up-hunter': 'Avcı gücü',
  priceLog: 'Odun fiyatı', priceMeat: 'Et fiyatı',
};
const COUNTER_NAMES = { log: 'Odun', meat: 'Et' };
const COUNTER_ITEM = { log: 'log', meat: 'cookedMeat' };
const qx = new THREE.Quaternion(), AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1);

function angleLerp(a, b, k) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}

// İskeletli karakter: yürüme ve balta sallama kemiklerle elle yapılır.
// Dönüşler karakter uzayında verilir (+Z ileri, +X sol), kemik uzayına çevrilir.
const AY = new THREE.Vector3(0, 1, 0);
function makeCharacter(assets, key, withAxe) {
  const root = new THREE.Group();
  const body = instance(assets[key]);
  root.add(body);
  root.updateMatrixWorld(true);
  const rootInv = root.getWorldQuaternion(new THREE.Quaternion()).invert();
  const bones = {};
  body.traverse(o => {
    if (!o.isBone) return;
    const parentQ = rootInv.clone().multiply(o.parent.getWorldQuaternion(new THREE.Quaternion()));
    bones[o.name.replace(/[^A-Za-z0-9]/g, '')] = { bone: o, rest: o.quaternion.clone(), parentQ, parentInv: parentQ.clone().invert() };
  });
  const tmp = new THREE.Quaternion(), acc = new THREE.Quaternion();
  // rots: [[eksen, açı], ...] sırayla uygulanır.
  const pose = (name, rots) => {
    const b = bones[name];
    if (!b) return;
    acc.identity();
    for (const [ax, a] of rots) acc.premultiply(tmp.setFromAxisAngle(ax, a));
    b.bone.quaternion.copy(b.parentInv).multiply(acc).multiply(b.parentQ).multiply(b.rest);
  };
  const ARM_DOWN = 1.3;
  let phase = 0, swing = 0, stackKey = '';
  function animate(moving, dt) {
    phase = moving ? phase + dt * 10 : 0;
    swing = Math.max(0, swing - dt * 3.2);
    const s = moving ? Math.sin(phase) : 0;
    pose('UpperLegL', [[AX, -s * 0.6]]);
    pose('UpperLegR', [[AX, s * 0.6]]);
    pose('LowerLegL', [[AX, Math.max(0, s) * 0.8]]);
    pose('LowerLegR', [[AX, Math.max(0, -s) * 0.8]]);
    pose('UpperArmL', [[AZ, -ARM_DOWN], [AX, s * 0.5]]);
    // Balta: önce kaldır, sonra hızla indir.
    const chop = swing > 0.45 ? (1 - swing) / 0.55 : swing / 0.45;
    pose('UpperArmR', [[AZ, ARM_DOWN], [AX, -s * 0.5 - chop * 2.3]]);
    pose('LowerArmR', [[AX, -0.35 - chop * 0.4]]);
    body.position.y = moving ? Math.abs(Math.sin(phase)) * 0.05 : 0;
  }
  animate(false, 0);
  const tools = {};
  if (withAxe && bones['HandR']) {
    const hand = bones['HandR'].bone;
    root.updateMatrixWorld(true);
    const ws = hand.getWorldScale(new THREE.Vector3());
    const want = new THREE.Quaternion().setFromUnitVectors(AY, new THREE.Vector3(0, 0.35, 1).normalize());
    const handInv = hand.getWorldQuaternion(new THREE.Quaternion()).invert();
    for (const key of ['axe', 'saw']) {
      const t = instance(assets[key]);
      t.scale.setScalar(1 / ws.x);
      t.quaternion.copy(handInv).multiply(want);
      t.visible = key === 'axe';
      hand.add(t);
      tools[key] = t;
    }
  }
  const stack = new THREE.Group();
  stack.position.set(0, 1.05, -0.32);
  root.add(stack);
  return {
    root, stack, animate,
    swing() { swing = 1; },
    setTool(key) { for (const [k, t] of Object.entries(tools)) t.visible = k === key; },
    dispose() {
      root.traverse(o => {
        if (o.isSkinnedMesh) o.skeleton.dispose();
        if (o.isSprite) { o.material.map?.dispose(); o.material.dispose(); }
      });
    },
    setStack(items, assetsRef) {
      const key = items.join(',');
      if (key === stackKey) return;
      stackKey = key;
      stack.clear();
      // İki sıra halinde: 30 eşya sırtta 3 metreyi geçmesin.
      const y = [0, 0];
      items.forEach((it, i) => {
        const col = i % 2;
        const m = instance(assetsRef[it]);
        m.position.set(0, y[col], -0.26 * col);
        if (it === 'log') m.rotation.y = Math.PI / 2;
        m.traverse(o => { o.castShadow = false; });
        stack.add(m);
        y[col] += ITEM_H[it];
      });
    },
  };
}

function flatSquare(size, color, text) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = color; g.globalAlpha = 0.45; g.fillRect(8, 8, 112, 112);
  g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 6; g.setLineDash([14, 10]);
  g.strokeRect(8, 8, 112, 112);
  if (text) {
    g.setLineDash([]); g.fillStyle = '#fff'; g.font = `700 22px ${FONT}`; g.textAlign = 'center';
    g.fillText(text, 64, 72);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.03;
  return m;
}

// Sabit sayıda nesne havuzu; count kadarı görünür.
function makePile(scene, asset, max, layout, at) {
  const items = [];
  for (let i = 0; i < max; i++) {
    const m = instance(asset);
    const p = layout(i);
    m.position.set(at.x + p.x, (at.y || 0) + p.y, at.z + p.z);
    if (p.ry) m.rotation.y = p.ry;
    m.visible = false;
    scene.add(m);
    items.push(m);
  }
  return n => items.forEach((m, i) => { m.visible = i < n; });
}
const gridLayout = (cols, rows, w, d, h) => i => {
  const layer = Math.floor(i / (cols * rows)), k = i % (cols * rows);
  return { x: ((k % cols) - (cols - 1) / 2) * w, z: (Math.floor(k / cols) - (rows - 1) / 2) * d, y: layer * h, ry: 0 };
};

function popIn(obj, dt) {
  obj.userData.pop = Math.min(1, (obj.userData.pop ?? 0) + dt * 4);
  const t = obj.userData.pop;
  const s = t < 1 ? 1 + Math.sin(t * Math.PI) * 0.25 - (1 - t) * 0.8 : 1;
  obj.scale.setScalar(Math.max(0.01, s));
}

export function createSync(scene, assets, seed = 1) {
  const rng = makeRng(seed + 99);

  // Süs: çalı, kaya, çim tutamları. Yollardan ve kamptan uzak.
  const clear = (x, z) => (Math.abs(x) < 14 && z > -6 && z < 21) || (Math.abs(x) < 2.5 && z < -4 && z > -9);
  for (let i = 0; i < 140; i++) {
    const x = -24 + rng() * 48, z = -46 + rng() * 70;
    if (clear(x, z)) continue;
    const kind = rng() < 0.55 ? 'grass' : rng() < 0.6 ? 'bush' : 'rock';
    const m = instance(assets[kind]);
    m.position.set(x, 0, z);
    m.rotation.y = rng() * Math.PI * 2;
    m.scale.setScalar(0.8 + rng() * 0.6);
    scene.add(m);
  }
  // Dış kenarda yoğun orman (kesilemez, sadece görüntü).
  for (let i = 0; i < 60; i++) {
    const side = rng() < 0.5 ? -1 : 1;
    const x = side * (19 + rng() * 6), z = -46 + rng() * 64;
    const m = instance(assets[rng() < 0.5 ? 'tree' : 'tree2']);
    m.position.set(x, 0, z);
    m.rotation.y = rng() * 6;
    m.scale.setScalar(0.9 + rng() * 0.5);
    scene.add(m);
  }
  // 2. bölgenin çiti.
  const fence = new THREE.Group();
  for (let x = -17; x <= 17; x += 2) {
    const f = instance(assets.fence);
    f.position.set(x, 0, -24.6);
    fence.add(f);
  }
  scene.add(fence);
  // Ormanın iki yanı: tabelalar.
  for (const [text, x, color] of [['Ağaçlar', -7, '#3f7d32'], ['Ayılar', 7, '#8a3b22']]) {
    const sign = makeLabel(256, 80, 2.2);
    sign.draw(text, (g, w, h) => {
      pill(g, 4, 4, w - 8, h - 8, 34, color);
      g.fillStyle = '#fff'; g.font = `800 44px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, w / 2, h / 2 + 2);
    });
    sign.sprite.position.set(x, 2.2, -6.5);
    scene.add(sign.sprite);
  }

  // Ağaçlar
  const trees = new Map();
  function treeView(t) {
    let v = trees.get(t.id);
    if (v) return v;
    const g = new THREE.Group();
    const model = instance(assets[t.id % 3 === 0 ? 'tree2' : 'tree']);
    model.rotation.y = (t.id * 1.7) % 6.28;
    const mats = [];
    model.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); mats.push(o.material); } });
    const stump = instance(assets.stump);
    g.add(model, stump);
    g.position.set(t.x, 0, t.z);
    scene.add(g);
    v = { g, model, stump, mats, wob: 0, grow: 1, fade: 1 };
    trees.set(t.id, v);
    return v;
  }

  // Ayılar
  const bears = new Map();
  function bearView(b) {
    let v = bears.get(b.id);
    if (v) return v;
    const g = new THREE.Group();
    const model = instance(assets.bear);
    g.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const clip = assets.bear.animations[0];
    const action = clip ? mixer.clipAction(clip).play() : null;
    const bar = makeLabel(128, 20, 1.1);
    bar.sprite.position.y = 1.9;
    g.add(bar.sprite);
    scene.add(g);
    v = { g, model, mixer, action, bar, lastX: b.x, lastZ: b.z, flash: 0, fall: 0 };
    bears.set(b.id, v);
    return v;
  }

  // Binalar ve bölgeler
  const L = LAYOUT;
  const building = (key, x, z, ry = 0) => {
    const m = instance(assets[key]);
    m.position.set(x, 0, z);
    m.rotation.y = ry;
    m.visible = false;
    scene.add(m);
    return m;
  };
  const grill = building('grill', L.machines.grill.x, L.machines.grill.z);
  const zones = [];
  const zone = (at, color, text, visibleFn) => {
    const m = flatSquare(1.9, color, text);
    m.position.x = at.x; m.position.z = at.z;
    scene.add(m);
    zones.push({ m, visibleFn });
  };
  zone(L.machines.grill.input, '#c8454a', 'ÇİĞ ET', s => s.machines.grill.built);
  zone(L.machines.grill.output, '#a0522d', 'PİŞMİŞ', s => s.machines.grill.built);
  const counters = {};
  for (const [key, c] of Object.entries(L.counters)) {
    const stand = building('counter', c.x, c.z, Math.PI);
    const sign = makeLabel(256, 72, 1.8);
    sign.sprite.position.set(c.x, 2.75, c.z + 0.5);
    sign.draw(key, (g, w, h) => {
      pill(g, 4, 4, w - 8, h - 8, 30, 'rgba(60,35,20,0.85)');
      g.fillStyle = '#fff'; g.font = `800 40px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(COUNTER_NAMES[key], w / 2, h / 2 + 2);
    });
    sign.sprite.visible = false;
    scene.add(sign.sprite);
    zone(c.drop, '#ffd23f', 'BIRAK', s => s.counters[key].built);
    zone(c.register, '#5cb85c', 'KASA', s => s.counters[key].built);
    const stock = makePile(scene, assets[COUNTER_ITEM[key]], 18, gridLayout(3, 2, 0.6, 0.35, ITEM_H[COUNTER_ITEM[key]] + 0.02), { x: c.x, y: 0.95, z: c.z - 0.1 });
    const coins = makePile(scene, assets.coin, 6, i => ({ x: (i % 3 - 1) * 0.35, z: Math.floor(i / 3) * 0.35, y: 0 }), { x: c.register.x + 1.1, z: c.register.z });
    counters[key] = { stand, sign, stock, coins };
  }
  // Tezgâh üstündeki eşyalar tezgâh yüksekliğinde dursun.
  const machinePiles = {
    grillIn: makePile(scene, assets.rawMeat, 20, gridLayout(3, 2, 0.4, 0.4, 0.16), L.machines.grill.input),
    grillOut: makePile(scene, assets.cookedMeat, 20, gridLayout(3, 2, 0.4, 0.4, 0.18), L.machines.grill.output),
  };

  // Alanlar (pad)
  const pads = new Map();
  for (const pd of PADS) {
    const g = new THREE.Group();
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = 0.04;
    g.add(plane);
    g.position.set(pd.x, 0, pd.z);
    g.visible = false;
    scene.add(g);
    pads.set(pd.id, { g, c, tex, key: '' });
  }
  function drawPad(v, pd, state) {
    const price = padPrice(state, pd), paid = state.padPaid[pd.id] || 0;
    const name = PAD_NAMES[pd.kind === 'unlock' ? pd.key : (PAD_NAMES['up-' + pd.key] ? 'up-' + pd.key : pd.key)];
    const lvl = pd.kind === 'upgrade' ? ` ${state.upgrades[pd.key] + 1}` : '';
    const key = `${name}${lvl}|${price - paid}|${Math.round(paid / price * 40)}`;
    if (key === v.key) return;
    v.key = key;
    const g = v.c.getContext('2d');
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(10, 10, 236, 236);
    g.fillStyle = 'rgba(255,205,60,0.85)';
    const f = paid / price; g.fillRect(10, 246 - 236 * f, 236, 236 * f);
    g.strokeStyle = '#fff'; g.lineWidth = 9; g.setLineDash([26, 16]); g.strokeRect(10, 10, 236, 236);
    g.setLineDash([]);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 6;
    g.font = `800 38px ${FONT}`; g.fillText(name + lvl, 128, 92);
    g.font = `800 56px ${FONT}`; g.fillText(`${price - paid} ₺`, 128, 160);
    g.shadowBlur = 0;
    v.tex.needsUpdate = true;
  }

  // Karakterler
  const player = makeCharacter(assets, 'player', true);
  scene.add(player.root);
  const workers = new Map(), customers = new Map();

  // İpucu oku
  const arrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.7, 3),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }),
  );
  arrow.rotation.x = Math.PI / 2;
  const arrowHolder = new THREE.Group();
  arrowHolder.add(arrow);
  scene.add(arrowHolder);

  function handle(events, state) {
    for (const e of events) {
      if (e.type === 'chop') {
        const v = trees.get(e.id);
        if (v) v.wob = 1;
      }
      if (e.type === 'hitBear') { const v = bears.get(e.id); if (v) v.flash = 1; }
      if (e.type === 'chop' || e.type === 'hitBear') {
        const p = state.player;
        if (Math.hypot(e.x - p.x, e.z - p.z) < CONFIG.player.reach + 0.3) player.swing();
        for (const w of state.workers) {
          if (Math.hypot(e.x - w.x, e.z - w.z) < 1.5) workers.get(w.id)?.swing();
        }
      }
    }
  }

  function update(state, dt, now) {
    handle(state.events, state);
    // Ağaçlar
    for (const t of state.trees) {
      const v = treeView(t);
      const alive = t.hp > 0;
      v.wob = Math.max(0, v.wob - dt * 3);
      if (alive && !v.model.visible) { v.grow = 0; }
      v.model.visible = alive;
      v.stump.visible = !alive || v.grow < 1;
      if (alive) {
        v.grow = Math.min(1, v.grow + dt * 1.5);
        v.model.scale.setScalar(0.2 + 0.8 * v.grow);
        v.model.rotation.z = Math.sin(now * 0.04) * 0.07 * v.wob;
      }
      // Oyuncuyu kapatan (kameraya daha yakın) ağaç yarı saydam olur.
      const p = state.player;
      const blocks = t.z > p.z - 0.5 && t.z < p.z + 5 && Math.abs(t.x - p.x) < 2.4;
      const f = blocks ? 0.3 : 1;
      if (v.fade !== f) {
        v.fade += (f - v.fade) * Math.min(1, dt * 8);
        if (Math.abs(v.fade - f) < 0.01) v.fade = f;
        for (const m of v.mats) { m.opacity = v.fade; m.depthWrite = v.fade === 1; m.transparent = v.fade < 1; }
      }
    }
    // Ayılar
    for (const b of state.bears) {
      const v = bearView(b);
      const locked = b.zone === 2 && !state.unlocks.zone2;
      const dead = b.mode === 'dead';
      v.fall = dead ? Math.min(1, v.fall + dt * 3) : 0;
      v.g.visible = !dead || v.fall < 1;
      const moved = Math.hypot(b.x - v.lastX, b.z - v.lastZ) / Math.max(dt, 1e-3);
      v.lastX = b.x; v.lastZ = b.z;
      v.g.position.set(b.x, 0, b.z);
      if (b.dir !== undefined) v.g.rotation.y = angleLerp(v.g.rotation.y, b.dir, 1 - Math.exp(-dt * 10));
      v.model.rotation.z = v.fall * Math.PI / 2;
      v.flash = Math.max(0, v.flash - dt * 4);
      v.model.scale.setScalar(1 + v.flash * 0.12);
      if (v.action) v.action.timeScale = locked || dead ? 0 : Math.min(1.6, 0.25 + moved / 2.2);
      v.mixer.update(dt);
      const maxHp = CONFIG.bear[b.zone].hp;
      v.bar.sprite.visible = !dead && b.hp < maxHp;
      v.bar.draw(`${b.hp}`, (g, w, h) => {
        pill(g, 0, 0, w, h, 8, 'rgba(0,0,0,0.5)');
        pill(g, 3, 3, (w - 6) * Math.max(0, b.hp) / maxHp, h - 6, 6, '#e84a4a');
      });
    }
    // Binalar
    const showBuilt = (obj, on) => { if (on) { if (!obj.visible) obj.userData.pop = 0; obj.visible = true; popIn(obj, dt); } else obj.visible = false; };
    showBuilt(grill, state.machines.grill.built);
    for (const z of zones) z.m.visible = z.visibleFn(state);
    for (const [key, v] of Object.entries(counters)) {
      const built = state.counters[key].built;
      showBuilt(v.stand, built);
      v.sign.sprite.visible = built;
      v.stock(built ? state.counters[key].stock : 0);
      const pile = state.cashPiles.find(p => p.counter === key);
      v.coins(pile ? Math.min(6, Math.ceil(pile.amount / 15)) : 0);
    }
    machinePiles.grillIn(state.machines.grill.built ? state.machines.grill.input : 0);
    machinePiles.grillOut(state.machines.grill.built ? state.machines.grill.output : 0);
    fence.visible = !state.unlocks.zone2;
    // Alanlar
    for (const pd of PADS) {
      const v = pads.get(pd.id);
      const vis = padVisible(state, pd) && !(pd.kind === 'unlock' && state.unlocks[pd.key]);
      if (vis && !v.g.visible) v.g.userData.pop = 0;
      v.g.visible = vis;
      if (vis) { drawPad(v, pd, state); popIn(v.g, dt); }
    }
    // Oyuncu
    const p = state.player;
    const pv = player.root;
    const pm = Math.hypot(p.x - pv.position.x, p.z - pv.position.z) > 0.002;
    pv.position.set(p.x, 0, p.z);
    pv.rotation.y = angleLerp(pv.rotation.y, p.dir, 1 - Math.exp(-dt * 14));
    pv.visible = p.deadT <= 0;
    player.setTool(state.unlocks.saw ? 'saw' : 'axe');
    player.animate(pm, dt);
    player.setStack(p.stack, assets);
    // İşçiler
    const seenW = new Set();
    for (const w of state.workers) {
      seenW.add(w.id);
      let v = workers.get(w.id);
      if (!v) { v = makeCharacter(assets, 'worker', w.type !== 'cashier'); v.last = { x: w.x, z: w.z }; scene.add(v.root); workers.set(w.id, v); }
      const moving = Math.hypot(w.x - v.last.x, w.z - v.last.z) > 0.002;
      v.last = { x: w.x, z: w.z };
      v.root.position.set(w.x, 0, w.z);
      if (w.dir !== undefined) v.root.rotation.y = angleLerp(v.root.rotation.y, w.dir, 1 - Math.exp(-dt * 12));
      v.animate(moving, dt);
      v.setStack(w.stack, assets);
    }
    for (const [id, v] of workers) if (!seenW.has(id)) { scene.remove(v.root); v.dispose(); workers.delete(id); }
    // Müşteriler
    const seenC = new Set();
    for (const c of state.customers) {
      seenC.add(c.id);
      let v = customers.get(c.id);
      if (!v) {
        v = makeCharacter(assets, c.id % 2 ? 'customer' : 'customer2', false);
        v.bubble = makeLabel(160, 64, 1.0);
        v.bubble.sprite.position.y = 2.25;
        v.root.add(v.bubble.sprite);
        v.last = { x: c.x, z: c.z };
        scene.add(v.root);
        customers.set(c.id, v);
      }
      const moving = Math.hypot(c.x - v.last.x, c.z - v.last.z) > 0.002;
      v.last = { x: c.x, z: c.z };
      v.root.position.set(c.x, 0, c.z);
      const face = moving && c.dir !== undefined ? c.dir : Math.PI;
      v.root.rotation.y = angleLerp(v.root.rotation.y, face, 1 - Math.exp(-dt * 10));
      v.animate(moving, dt);
      v.bubble.sprite.visible = c.mode !== 'leave';
      const mood = c.patience > 15 ? '#ffffff' : c.patience > 7 ? '#ffe08a' : '#ff9a8a';
      v.bubble.draw(`${c.want}|${c.counter}|${mood}`, (g, w, h) => {
        pill(g, 2, 2, w - 4, h - 4, 26, mood);
        g.fillStyle = '#3a2a1a'; g.font = `800 34px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(`${c.want} ${COUNTER_NAMES[c.counter]}`, w / 2, h / 2 + 2);
      });
    }
    for (const [id, v] of customers) if (!seenC.has(id)) { scene.remove(v.root); v.dispose(); customers.delete(id); }
    // İpucu oku
    const goal = p.deadT <= 0 ? nextGoal(state) : null;
    const gd = goal ? Math.hypot(goal.x - p.x, goal.z - p.z) : 0;
    arrowHolder.visible = !!goal && gd > 2.2;
    if (arrowHolder.visible) {
      const a = Math.atan2(goal.x - p.x, goal.z - p.z);
      const r = 1.4 + Math.sin(now * 0.008) * 0.15;
      arrowHolder.position.set(p.x + Math.sin(a) * r, 0.15, p.z + Math.cos(a) * r);
      arrowHolder.rotation.y = a;
    }
  }

  return { update };
}
