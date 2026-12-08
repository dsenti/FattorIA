// Station 6: La radura — General Data, Features & Outliers (3 tabs):
//   1. Gregge misterioso / Mystery Flock (Feature Axes, Clusters & Outliers)
//   2. Sensori rotti / Sensor Detective (Spikes, Frozen Sensors & Noise Channels)
//   3. Laboratorio raccolto / Harvest Lab (Feature Scaling & Engineered Ratios)
import { spriteImgHTML } from '../weighing/sprites.js';
import { AnomalyGame, anomalyHelpHTML, ANOMALY_LEVELS } from '../herd/anomaly.js';
import { SensorsGame, sensorsHelpHTML, SENSOR_LEVELS } from './sensors.js';
import { HarvestLabGame, harvestHelpHTML, HARVEST_LEVELS } from './harvest.js';
import { tr, isEn, FLOCK_LEVELS_EN } from '../i18n.js';

export const FLOCK_VERSION = 2;
export const FLOCK_OPTIONS = {
  flock: { id: 'flock', label: '1. Gregge', labelEn: '1. Flock', levels: ANOMALY_LEVELS },
  sensors: { id: 'sensors', label: '2. Sensori', labelEn: '2. Sensors', levels: SENSOR_LEVELS },
  harvest: { id: 'harvest', label: '3. Raccolto', labelEn: '3. Harvest', levels: HARVEST_LEVELS },
};
export const FLOCK_OPTION_IDS = ['flock', 'sensors', 'harvest'];
export const FLOCK_LEVELS = ANOMALY_LEVELS;

const optLabel = (id) => (isEn() ? FLOCK_OPTIONS[id].labelEn : FLOCK_OPTIONS[id].label);
const lvTitle = (id, lv) => {
  if (!isEn()) return lv.title;
  if (id === 'flock') return FLOCK_LEVELS_EN[lv.id] || lv.title;
  return lv.titleEn || lv.title;
};

export function flockComplete(st) {
  if (!st) return false;
  if (st.options) {
    return FLOCK_OPTION_IDS.some((oid) => FLOCK_OPTIONS[oid].levels.every((l) => (st.options[oid]?.passed || []).includes(l.id)));
  }
  return Array.isArray(st.passed) && ANOMALY_LEVELS.every((l) => st.passed.includes(l.id));
}

export function helpHTML(opt = 'flock') {
  if (opt === 'sensors') return sensorsHelpHTML();
  if (opt === 'harvest') return harvestHelpHTML();
  return anomalyHelpHTML();
}

export class FlockGame {
  constructor(root, app) {
    this.root = root;
    this.app = app;
    const $ = (id) => root.querySelector(`#${id}`);
    this.el = {
      tabs: $('fl-opt-tabs'), levels: $('fl-levels'), levelNo: $('fl-level-no'),
      badge: $('fl-count'), restart: $('fl-restart'), mount: $('fl-mount'),
    };
    this.sub = {
      flock: new AnomalyGame(this.el.mount, this),
      sensors: new SensorsGame(this.el.mount, this),
      harvest: new HarvestLabGame(this.el.mount, this),
    };
    this.el.levels.addEventListener('click', () => this.openLevels());
    this.el.restart.addEventListener('click', () => this.load(this.currentSub().li));
    this.renderTabs();
  }

  get st() { return this.app.getState().flock; }
  get unlockAll() { return this.app.unlockAllLevels ? this.app.unlockAllLevels() : !!this.app.getState().testMode; }
  get activeOpt() { return FLOCK_OPTIONS[this.st.option] ? this.st.option : 'flock'; }
  currentSub() { return this.sub[this.activeOpt]; }

  optState(id) {
    const key = FLOCK_OPTIONS[id] ? id : 'flock';
    if (!this.st.options) this.st.options = {};
    if (!this.st.options[key]) this.st.options[key] = { passed: [], stars: {}, current: null };
    return this.st.options[key];
  }

  isLevelOpen(id, i) {
    const key = FLOCK_OPTIONS[id] ? id : 'flock';
    const levels = FLOCK_OPTIONS[key].levels;
    const st = this.optState(key);
    return this.unlockAll || i === 0 || levels.slice(0, i).every((l) => st.passed.includes(l.id));
  }

  helpHTML() { return helpHTML(this.activeOpt); }

  show() {
    this.active = true;
    this.renderTabs();
    this.openOption(this.activeOpt);
  }
  hide() { this.active = false; }
  refresh() {
    this.renderTabs();
    if (this.active && this.currentSub().lv) this.currentSub().render();
  }
  reset() { /* stateless */ }

  renderTabs() {
    if (!this.el.tabs) return;
    this.el.tabs.innerHTML = FLOCK_OPTION_IDS.map((id) => {
      const on = this.activeOpt === id;
      return `<button class="btn opt-tab${on ? ' on' : ''}" data-opt="${id}" aria-selected="${on}">${optLabel(id)}</button>`;
    }).join('');
    this.el.tabs.querySelectorAll('[data-opt]').forEach((b) => {
      b.addEventListener('click', () => this.openOption(b.dataset.opt));
    });
  }

  openOption(id) {
    this.st.option = id;
    this.app.save();
    this.renderTabs();
    const st = this.optState(id);
    const levels = FLOCK_OPTIONS[id].levels;
    let i = levels.findIndex((l) => l.id === st.current);
    if (i < 0) i = levels.findIndex((l) => !st.passed.includes(l.id));
    if (i < 0) i = 0;
    this.load(i);
  }

  load(i) {
    const id = this.activeOpt;
    const levels = FLOCK_OPTIONS[id].levels;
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
    const key = FLOCK_OPTIONS[optId] ? optId : 'flock';
    const st = this.optState(key);
    const first = !st.passed.includes(lvId);
    if (first) st.passed.push(lvId);
    st.stars[lvId] = Math.max(st.stars[lvId] || 0, stars);
    const earned = first ? coins : 0;
    this.app.save();
    if (earned > 0) this.app.earn({ coins: earned });
    return earned;
  }

  openForest() {
    if (this.app.openForest) this.app.openForest();
  }

  openLevels() {
    const id = this.activeOpt;
    const opt = FLOCK_OPTIONS[id];
    const st = this.optState(id);
    const curIdx = this.currentSub().li;
    this.app.openSheet(`${tr('La radura', 'The Clearing')} · ${optLabel(id)}`, (body) => {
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
