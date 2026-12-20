import { createState } from './sim/state.js';
import { step } from './sim/step.js';
import { makeRng } from './sim/rng.js';
import { serialize, deserialize } from './sim/save.js';
import { loadAssets } from './render/assets.js';
import { createScene } from './render/scene.js';
import { createSync } from './render/sync.js';
import { createFx } from './render/fx.js';
import { createInput } from './ui/input.js';
import { createHud } from './ui/hud.js';

const SAVE_KEY = 'ormanci-save-v1';
const SEED = 1;

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? deserialize(raw, SEED) : createState(SEED);
  } catch {
    return createState(SEED);
  }
}
function save(state) {
  try { localStorage.setItem(SAVE_KEY, serialize(state)); } catch {}
}

async function boot() {
  const canvas = document.getElementById('game');
  const loading = document.getElementById('loading');
  const bar = document.getElementById('loading-fill');
  const assets = await loadAssets('assets/models/', f => { bar.style.width = Math.round(f * 100) + '%'; });

  const state = loadSave();
  const view = createScene(canvas);
  const sync = createSync(view.scene, assets, SEED);
  const fx = createFx(view.scene);
  const input = createInput(document.getElementById('touch'), document.getElementById('joy'));
  const hud = createHud(document.getElementById('hud'));
  const rng = makeRng(Date.now() & 0xffff);

  view.follow(state.player.x, state.player.z, 0, true);
  sync.update(state, 0, performance.now());
  loading.hidden = true;

  let last = performance.now(), saveT = 0;
  function frame(now) {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
    last = now;
    step(state, input.read(), dt, rng);
    sync.update(state, dt, now);
    fx.handle(state.events);
    fx.update(dt);
    hud.update(state, dt);
    view.follow(state.player.x, state.player.z, dt);
    view.render();
    saveT += dt;
    if (saveT > 5) { saveT = 0; save(state); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(state); });
  window.addEventListener('pagehide', () => save(state));
  window.__ormanci = state;
}

boot().catch(e => {
  console.error(e);
  const t = document.getElementById('loading-text');
  if (t) t.textContent = 'Oyun açılamadı. Sayfayı yenilemeyi dene.';
});
