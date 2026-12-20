import * as THREE from 'three';
import { makeLabel, FONT } from './labels.js';

const CHIP = new THREE.BoxGeometry(0.09, 0.09, 0.09);
const COLORS = { chop: 0xc48a4a, hitBear: 0xf2f2f2, unlock: 0xffd23f, sale: 0xffd23f, bearHit: 0xff6b6b };

// Parçacıklar ve yükselen yazılar. Oyun kurallarına dokunmaz.
export function createFx(scene) {
  const parts = [], texts = [];
  const mats = {};
  const mat = c => (mats[c] ||= new THREE.MeshLambertMaterial({ color: c }));

  function burst(x, y, z, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(CHIP, mat(color));
      m.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      m.userData = { vx: Math.cos(a) * speed * (0.4 + Math.random()), vy: 2 + Math.random() * 3, vz: Math.sin(a) * speed * (0.4 + Math.random()), life: 0.8 };
      scene.add(m);
      parts.push(m);
    }
  }

  function float(x, y, z, text, color = '#ffe14d', size = 1.3) {
    const l = makeLabel(256, 80, size);
    l.draw(text, (g, w, h) => {
      g.font = `800 52px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 10; g.strokeStyle = 'rgba(40,25,10,0.75)'; g.strokeText(text, w / 2, h / 2);
      g.fillStyle = color; g.fillText(text, w / 2, h / 2);
    });
    l.sprite.position.set(x, y, z);
    l.sprite.userData.life = 1.1;
    scene.add(l.sprite);
    texts.push(l.sprite);
  }

  function handle(events) {
    for (const e of events) {
      switch (e.type) {
        case 'chop': burst(e.x, 1.1, e.z, COLORS.chop, 6, 2); break;
        case 'hitBear': burst(e.x, 1, e.z, COLORS.hitBear, 7, 2.5); break;
        case 'bearHit': float(e.x, 2.3, e.z, '-can', '#ff7b7b', 0.9); break;
        case 'drop': float(e.x, 2, e.z, '+et', '#ffb3a7'); break;
        case 'cash': float(e.x, 2.6, e.z, `+${e.amount} ₺`); break;
        case 'sale': burst(e.x, 1.6, e.z, COLORS.sale, 8, 1.5); break;
        case 'angry': float(e.x, 2.6, e.z, 'Of ya!', '#ffb0a0', 1); break;
        case 'unlock': burst(e.x, 0.5, e.z, COLORS.unlock, 40, 4); float(e.x, 2.5, e.z, 'Açıldı!', '#ffffff'); break;
        case 'playerDied': float(e.x, 2.4, e.z, 'Ayı seni yendi', '#ff8a8a', 1.6); break;
      }
    }
  }

  function update(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const m = parts[i], u = m.userData;
      u.vy -= 12 * dt;
      m.position.x += u.vx * dt; m.position.y += u.vy * dt; m.position.z += u.vz * dt;
      if (m.position.y < 0.05) { m.position.y = 0.05; u.vx *= 0.6; u.vz *= 0.6; u.vy = 0; }
      m.rotation.x += dt * 8; m.rotation.y += dt * 6;
      u.life -= dt;
      if (u.life <= 0) { scene.remove(m); parts.splice(i, 1); }
    }
    for (let i = texts.length - 1; i >= 0; i--) {
      const s = texts[i];
      s.position.y += dt * 1.2;
      s.userData.life -= dt;
      s.material.opacity = Math.min(1, s.userData.life * 2);
      if (s.userData.life <= 0) { scene.remove(s); s.material.map.dispose(); s.material.dispose(); texts.splice(i, 1); }
    }
  }

  return { handle, update };
}
