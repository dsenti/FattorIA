// Minigame "La radura" — Part 1 of the Forest duo (Feature Axes, Groups & Sheep Outliers).
// Completing La radura unlocks Il bosco (Part 2: KNN Mushrooms) right next door on the map!
import { spriteImgHTML } from '../weighing/sprites.js';
import { AnomalyGame, anomalyHelpHTML, ANOMALY_LEVELS } from '../herd/anomaly.js';
import { tr, isEn, FLOCK_LEVELS_EN } from '../i18n.js';

export const FLOCK_VERSION = 1;
export const FLOCK_LEVELS = ANOMALY_LEVELS;

export function flockComplete(st) {
  return !!st && Array.isArray(st.passed) && ANOMALY_LEVELS.every((l) => st.passed.includes(l.id));
}

export function helpHTML() {
  return anomalyHelpHTML();
}

export class FlockGame {
  constructor(root, app) {
    this.root = root;
    this.app = app;
    const $ = (id) => root.querySelector(`#${id}`);
    this.el = {
      levels: $('fl-levels'), levelNo: $('fl-level-no'),
      badge: $('fl-count'), restart: $('fl-restart'), mount: $('fl-mount'),
    };
    this.sub = new AnomalyGame(this.el.mount, this);
    this.el.levels.addEventListener('click', () => this.openLevels());
    this.el.restart.addEventListener('click', () => this.load(this.sub.li));
  }

  get st() { return this.app.getState().flock; }
  get unlockAll() { return this.app.unlockAllLevels ? this.app.unlockAllLevels() : !!this.app.getState().testMode; }
  optState() { return this.st; }

  isLevelOpen(i) {
    return this.unlockAll || i === 0 || ANOMALY_LEVELS.slice(0, i).every((l) => this.st.passed.includes(l.id));
  }

  helpHTML() { return helpHTML(); }

  show() {
    this.active = true;
    let i = ANOMALY_LEVELS.findIndex((l) => l.id === this.st.current);
    if (i < 0) i = ANOMALY_LEVELS.findIndex((l) => !this.st.passed.includes(l.id));
    if (i < 0) i = 0;
    this.load(i);
  }
  hide() { this.active = false; }
  refresh() { if (this.active && this.sub.lv) this.sub.render(); }
  reset() { /* stateless between reloads */ }

  load(i) {
    if (!this.isLevelOpen(i)) i = Math.max(0, ANOMALY_LEVELS.findIndex((l) => !this.st.passed.includes(l.id)));
    this.st.current = ANOMALY_LEVELS[i].id;
    this.app.save();
    this.sub.load(i);
  }

  updateHeader(li, total, badgeText) {
    this.el.levelNo.textContent = `${li + 1}/${total}`;
    this.el.badge.textContent = badgeText;
  }

  recordPass(_optId, lvId, stars, coins) {
    const first = !this.st.passed.includes(lvId);
    if (first) this.st.passed.push(lvId);
    this.st.stars[lvId] = Math.max(this.st.stars[lvId] || 0, stars);
    if (flockComplete(this.st)) {
      const forest = this.app.getState().forest;
      if (forest) forest.unlocked = true;
    }
    const earned = first ? coins : 0;
    this.app.save();
    if (earned > 0) this.app.earn({ coins: earned });
    return earned;
  }

  openForest() {
    if (this.app.openForest) this.app.openForest();
  }

  openLevels() {
    const curIdx = this.sub.li;
    this.app.openSheet(tr('La radura · Il gregge misterioso', 'The Clearing · The Mystery Flock'), (body) => {
      let html = '<div class="s-levels-grid">';
      ANOMALY_LEVELS.forEach((lv, i) => {
        const open = this.isLevelOpen(i);
        const s = this.st.stars[lv.id] || 0;
        const stars = [0, 1, 2].map((k) => `<span class="o-star small${k < s ? ' on' : ''}"></span>`).join('');
        const title = isEn() && FLOCK_LEVELS_EN[lv.id] ? FLOCK_LEVELS_EN[lv.id] : lv.title;
        html += `<button class="btn s-lv${i === curIdx ? ' on' : ''}${open ? '' : ' closed'}" data-i="${i}" ${open ? '' : 'disabled'}>` +
          `<span class="s-lv-no">${i + 1}</span><span class="s-lv-t">${title}</span>` +
          `<span class="s-lv-b">${open ? stars : spriteImgHTML('u_lock', 16, 16)}</span></button>`;
      });
      body.innerHTML = html + '</div>';
      body.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { this.app.closeSheet(); this.load(Number(b.dataset.i)); }));
    });
  }
}
