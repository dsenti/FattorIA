// Station 7: La taratura / Model Tuning — Unified Overfitting, Underfitting & Infinity Mode:
//   Levels 1–5: Systematic Mushroom k-NN (pure k-capacity selection)
//   Levels 6–13: Decision Trees (1D Step Regression & 2D Classification, continuous split slider)
//   Level 14 (∞): Infinity Mode — endless 1D & 2D tree splits with exponential streak coins!
import { spriteImgHTML } from '../weighing/sprites.js';
import { CapacityGame, CAPACITY_LEVELS, capacityHelpHTML } from './capacity.js';
import { tr, isEn } from '../i18n.js';

export const FOREST_VERSION = 4;
export const FOREST_OPTIONS = {
  trees: { id: 'trees', label: 'Capacità e Overfitting', labelEn: 'Capacity & Overfitting', levels: CAPACITY_LEVELS },
};
export const FOREST_OPTION_IDS = ['trees'];
export const FOREST_LEVELS = CAPACITY_LEVELS;

const lvTitle = (lv) => (isEn() && lv.titleEn ? lv.titleEn : lv.title);

export function helpHTML() {
  return capacityHelpHTML();
}

export class ForestGame {
  constructor(root, app) {
    this.root = root;
    this.app = app;
    const $ = (id) => root.querySelector(`#${id}`);
    this.el = {
      tabs: $('f-opt-tabs'), levels: $('f-levels'), levelNo: $('f-level-no'),
      badge: $('f-count'), restart: $('f-restart'), mount: $('f-mount'),
    };
    if (this.el.tabs) this.el.tabs.hidden = true;
    this.sub = new CapacityGame(this.el.mount, this);
    this.el.levels.addEventListener('click', () => this.openLevels());
    this.el.restart.addEventListener('click', () => this.load(this.sub.li));
  }

  get st() { return this.app.getState().forest; }
  get unlockAll() { return this.app.unlockAllLevels ? this.app.unlockAllLevels() : !!this.app.getState().testMode; }

  optState() {
    if (!this.st.options) this.st.options = {};
    if (!this.st.options.trees) this.st.options.trees = { passed: [], stars: {}, current: null };
    return this.st.options.trees;
  }

  isLevelOpen(_id, i) {
    const st = this.optState();
    return this.unlockAll || i === 0 || CAPACITY_LEVELS.slice(0, i).every((l) => l.endless || st.passed.includes(l.id));
  }

  helpHTML() { return capacityHelpHTML(); }

  show() {
    this.active = true;
    const st = this.optState();
    let i = CAPACITY_LEVELS.findIndex((l) => l.id === st.current);
    if (i < 0) i = CAPACITY_LEVELS.findIndex((l) => !l.endless && !st.passed.includes(l.id));
    if (i < 0) i = CAPACITY_LEVELS.length - 1;
    this.load(i);
  }
  hide() { this.active = false; }
  refresh() {
    if (this.active && this.sub.lv) this.sub.render();
  }
  reset() { /* stateless */ }

  load(i) {
    const st = this.optState();
    if (!this.isLevelOpen('trees', i)) i = Math.max(0, CAPACITY_LEVELS.findIndex((l) => !l.endless && !st.passed.includes(l.id)));
    st.current = CAPACITY_LEVELS[i].id;
    this.app.save();
    this.sub.load(i);
  }

  updateHeader(li, total, badgeText, endless = false) {
    const fixedTotal = CAPACITY_LEVELS.filter((l) => !l.endless).length;
    this.el.levelNo.textContent = endless ? '∞' : `${li + 1}/${fixedTotal}`;
    this.el.badge.textContent = badgeText;
  }

  recordPass(_optId, lvId, stars, coins) {
    const st = this.optState();
    const fixedLevels = CAPACITY_LEVELS.filter((l) => !l.endless);
    const wasAllFixed = fixedLevels.every((l) => st.passed.includes(l.id));
    const first = !st.passed.includes(lvId);
    if (first) st.passed.push(lvId);
    st.stars[lvId] = Math.max(st.stars[lvId] || 0, stars);
    const earned = first ? coins : 0;
    this.app.save();
    if (earned > 0) this.app.earn({ coins: earned });
    const nowAllFixed = fixedLevels.every((l) => st.passed.includes(l.id));
    if (!wasAllFixed && nowAllFixed && this.app.notifyStationMilestone) {
      this.app.notifyStationMilestone('forest');
    }
    return earned;
  }

  recordEndlessWin(coins) {
    if (coins > 0) this.app.earn({ coins });
  }

  openLevels() {
    const st = this.optState();
    const curIdx = this.sub.li;
    this.app.openSheet(tr('La taratura · Livelli', 'Model Tuning · Levels'), (body) => {
      let html = '<div class="s-levels-grid">';
      CAPACITY_LEVELS.forEach((lv, i) => {
        const open = this.isLevelOpen('trees', i);
        const s = st.stars[lv.id] || 0;
        const stars = lv.endless
          ? '<span>∞</span>'
          : [0, 1, 2].map((k) => `<span class="o-star small${k < s ? ' on' : ''}"></span>`).join('');
        html += `<button class="btn s-lv${i === curIdx ? ' on' : ''}${open ? '' : ' closed'}" data-i="${i}" ${open ? '' : 'disabled'}>` +
          `<span class="s-lv-no">${lv.endless ? '∞' : i + 1}</span><span class="s-lv-t">${lvTitle(lv)}</span>` +
          `<span class="s-lv-b">${open ? stars : spriteImgHTML('u_lock', 16, 16)}</span></button>`;
      });
      body.innerHTML = html + '</div>';
      body.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { this.app.closeSheet(); this.load(Number(b.dataset.i)); }));
    });
  }
}
