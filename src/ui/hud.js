import { capacity } from '../sim/stack.js';
import { maxHp } from '../sim/combat.js';

// Ekrandaki bilgiler: para, can, çanta.
export function createHud(root) {
  const $ = sel => root.querySelector(sel);
  const money = $('#money'), bag = $('#bag'), hpWrap = $('#hp'), hpFill = $('#hp-fill'), dead = document.getElementById('dead');
  let shown = -1, bump = 0;
  return {
    update(state, dt) {
      const m = Math.floor(state.money);
      if (m !== shown) {
        if (m > shown && shown >= 0) bump = 1;
        shown = m;
        money.textContent = m.toLocaleString('tr-TR');
      }
      bump = Math.max(0, bump - dt * 4);
      money.parentElement.style.transform = `scale(${1 + bump * 0.12})`;
      const cap = capacity(state), n = state.player.stack.length;
      bag.textContent = n >= cap ? 'DOLU' : `${n} / ${cap}`;
      bag.parentElement.classList.toggle('full', n >= cap);
      const hp = Math.max(0, state.player.hp) / maxHp(state);
      hpWrap.hidden = hp >= 0.999 || state.player.deadT > 0;
      hpFill.style.width = (hp * 100).toFixed(1) + '%';
      dead.hidden = state.player.deadT <= 0;
    },
  };
}
