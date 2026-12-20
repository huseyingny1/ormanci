// Ekranda nereye dokunulursa orada açılan joystick + klavye.
// Kamera güneyden kuzeye baktığı için ekranda yukarı = dünyada -z.
const RADIUS = 50, DEAD = 6;

export function createInput(surface, knobEl) {
  let joy = null;
  const keys = new Set();

  surface.addEventListener('pointerdown', e => {
    if (joy) return; // ikinci parmak joystick'i devralmasın
    joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
    try { surface.setPointerCapture(e.pointerId); } catch {}
    show();
  });
  surface.addEventListener('pointermove', e => {
    if (!joy || e.pointerId !== joy.id) return;
    joy.x = e.clientX; joy.y = e.clientY;
    show();
  });
  const end = e => { if (joy && e.pointerId === joy.id) { joy = null; show(); } };
  surface.addEventListener('pointerup', end);
  surface.addEventListener('pointercancel', end);
  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); e.preventDefault(); }
  });
  window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => { keys.clear(); joy = null; show(); });

  function show() {
    if (!knobEl) return;
    knobEl.hidden = !joy;
    if (!joy) return;
    const dx = joy.x - joy.ox, dy = joy.y - joy.oy, m = Math.hypot(dx, dy), k = m > RADIUS ? RADIUS / m : 1;
    knobEl.style.left = joy.ox + 'px';
    knobEl.style.top = joy.oy + 'px';
    knobEl.firstElementChild.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
  }

  function read() {
    let x = 0, z = 0;
    if (joy) {
      const dx = joy.x - joy.ox, dy = joy.y - joy.oy, m = Math.hypot(dx, dy);
      if (m > DEAD) { const s = Math.min(1, m / RADIUS) / m; x = dx * s; z = dy * s; }
    }
    if (keys.has('a') || keys.has('arrowleft')) x = -1;
    if (keys.has('d') || keys.has('arrowright')) x = 1;
    if (keys.has('w') || keys.has('arrowup')) z = -1;
    if (keys.has('s') || keys.has('arrowdown')) z = 1;
    return { moveX: x, moveZ: z };
  }

  return { read };
}
