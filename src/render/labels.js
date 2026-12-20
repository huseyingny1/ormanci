import * as THREE from 'three';

// Kanvas üzerine yazılı, kameraya bakan etiket.
export function makeLabel(widthPx = 256, heightPx = 96, worldWidth = 1.6) {
  const canvas = document.createElement('canvas');
  canvas.width = widthPx; canvas.height = heightPx;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set(worldWidth, worldWidth * heightPx / widthPx, 1);
  let last = '';
  return {
    sprite,
    draw(key, paint) {
      if (key === last) return;
      last = key;
      const g = canvas.getContext('2d');
      g.clearRect(0, 0, widthPx, heightPx);
      paint(g, widthPx, heightPx);
      tex.needsUpdate = true;
    },
  };
}

export function pill(g, x, y, w, h, r, fill) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
}

export const FONT = '"Baloo 2", "Trebuchet MS", system-ui, sans-serif';
