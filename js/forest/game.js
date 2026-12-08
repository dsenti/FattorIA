// Station 7: Il bosco — Overfitting, Underfitting & Model Capacity (2 tabs):
//   1. Alberi e capacità / Tree Capacity (1D Step-Regression Trees & 2D Classification Trees)
//   2. Guida funghi (k-NN) / Mushroom Guide (k-NN Overfitting & Underfitting)
import { spriteImgHTML } from '../weighing/sprites.js';
import { CapacityGame, CAPACITY_LEVELS, capacityHelpHTML } from './capacity.js';
import { KNN_LEVELS, KnnGame, knnHelpHTML } from './knn.js';
import { tr, isEn, FOREST_LEVELS_EN } from '../i18n.js';

export const FOREST_VERSION = 2;
export const FOREST_OPTIONS = {
  trees: { id: 'trees', label: '1. Alberi e capacità', labelEn: '1. Tree Capacity', levels: CAPACITY_LEVELS },
  knn: { id: 'knn', label: '2. Guida funghi (k-NN)', labelEn: '2. Mushroom k-NN', levels: KNN_LEVELS },
};
export const FOREST_OPTION_IDS = ['trees', 'knn'];

const optLabel = (id) => (isEn() ? FOREST_OPTIONS[id].labelEn : FOREST_OPTIONS[id].label);
const lvTitle = (id, lv) => {
  if (!isEn()) return lv.title;
  if (id === 'knn') return FOREST_LEVELS_EN[lv.id] || lv.title;
  return lv.titleEn || lv.title;
};

export function helpHTML(opt = 'trees') {
  return opt === 'knn' ? knnHelpHTML() : capacityHelpHTML();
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
    this.sub = {
      trees: new CapacityGame(this.el.mount, this),
      knn: new KnnGame(this.el.mount, this),
    };
    this.el.levels.addEventListener('click', () => this.openLevels());
    this.el.restart.addEventListener('click', () => this.load(this.currentSub().li));
    this.renderTabs();
  }

  get st() { return this.app.getState().forest; }
  get unlockAll() { return this.app.unlockAllLevels ? this.app.unlockAllLevels() : !!this.app.getState().testMode; }
  get activeOpt() { return FOREST_OPTIONS[this.st.option] ? this.st.option : 'trees'; }
  currentSub() { return this.sub[this.activeOpt]; }

  optState(id) {
    const key = FOREST_OPTIONS[id] ? id : 'trees';
    if (!this.st.options) this.st.options = {};
    if (!this.st.options[key]) this.st.options[key] = { passed: [], stars: {}, current: null };
    return this.st.options[key];
  }

  isLevelOpen(id, i) {
    const key = FOREST_OPTIONS[id] ? id : 'trees';
    const levels = FOREST_OPTIONS[key].levels;
    const st = this.optState(key);
    return this.unlockAll || i === 0 || levels.slice(0, i).every((l) => st.passed.includes(l.id));
  }

  helpHTML() { return helpHTML(this.activeOpt); }

  show() {
    this.active = true;
    this.renderTabs();
    this.openOption(this.activeOpt);
  }
  hide() {
    this.active = false;
    clearInterval(this.sub.knn.animTimer);
  }
  refresh() {
    this.renderTabs();
    if (this.active && this.currentSub().lv) this.currentSub().render();
  }
  reset() {
    clearInterval(this.sub.knn.animTimer);
  }

  renderTabs() {
    if (!this.el.tabs) return;
    this.el.tabs.innerHTML = FOREST_OPTION_IDS.map((id) => {
      const on = this.activeOpt === id;
      return `<button class="btn opt-tab${on ? ' on' : ''}" data-opt="${id}" aria-selected="${on}">${optLabel(id)}</button>`;
    }).join('');
    this.el.tabs.querySelectorAll('[data-opt]').forEach((b) => {
      b.addEventListener('click', () => this.openOption(b.dataset.opt));
    });
  }

  openOption(id) {
    clearInterval(this.sub.knn.animTimer);
    this.st.option = id;
    this.app.save();
    this.renderTabs();
    const st = this.optState(id);
    const levels = FOREST_OPTIONS[id].levels;
    let i = levels.findIndex((l) => l.id === st.current);
    if (i < 0) i = levels.findIndex((l) => !st.passed.includes(l.id));
    if (i < 0) i = 0;
    this.load(i);
  }

  load(i) {
    clearInterval(this.sub.knn.animTimer);
    const id = this.activeOpt;
    const levels = FOREST_OPTIONS[id].levels;
    const st = this.optState(id);
    if (!this.isLevelOpen(id, i)) i = Math.max(0, levels.findIndex((l) => !st.passed.includes(l.id)));
    st.current = levels[i].id;
    this.app.save();
    this.currentSub().load(i);
  }

  updateHeader(li, total, badgeText) {
    this.el.levelNo.textContent = `${li + 1}/${total}`;
    this.el.badge.textContent = badgeText;
  }

  recordPass(optId, lvId, stars, coins) {
    const key = FOREST_OPTIONS[optId] ? optId : 'trees';
    const st = this.optState(key);
    const first = !st.passed.includes(lvId);
    if (first) st.passed.push(lvId);
    st.stars[lvId] = Math.max(st.stars[lvId] || 0, stars);
    const earned = first ? coins : 0;
    this.app.save();
    if (earned > 0) this.app.earn({ coins: earned });
    return earned;
  }

  openLevels() {
    const id = this.activeOpt;
    const opt = FOREST_OPTIONS[id];
    const st = this.optState(id);
    const curIdx = this.currentSub().li;
    this.app.openSheet(`${tr('Il bosco', 'The Woods')} · ${optLabel(id)}`, (body) => {
      let html = '<div class="s-levels-grid">';
      opt.levels.forEach((lv, i) => {
        const open = this.isLevelOpen(id, i);
        const s = st.stars[lv.id] || 0;
        const stars = [0, 1, 2].map((k) => `<span class="o-star small${k < s ? ' on' : ''}"></span>`).join('');
        html += `<button class="btn s-lv${i === curIdx ? ' on' : ''}${open ? '' : ' closed'}" data-i="${i}" ${open ? '' : 'disabled'}>` +
          `<span class="s-lv-no">${i + 1}</span><span class="s-lv-t">${lvTitle(id, lv)}</span>` +
          `<span class="s-lv-b">${open ? stars : spriteImgHTML('u_lock', 16, 16)}</span></button>`;
      });
      body.innerHTML = html + '</div>';
      body.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { this.app.closeSheet(); this.load(Number(b.dataset.i)); }));
    });
  }
}
