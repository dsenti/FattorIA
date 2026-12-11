// Station 6: La pulizia dati / Data Cleaning — Noise, Sensors & Outliers (2 tabs):
//   1. Sensori / Sensors (Spikes, Frozen Sensors & Useless Channels — unlocks Sensor Stations on map!)
//   2. Gregge / Flock (Feature Axes, Clusters & Outliers — unlocks after Sensors; unlocks Flock of Sheep on map!)
import { spriteImgHTML } from '../weighing/sprites.js';
import { AnomalyGame, anomalyHelpHTML, ANOMALY_LEVELS } from '../herd/anomaly.js';
import { SensorsGame, sensorsHelpHTML, SENSOR_LEVELS } from './sensors.js';
import { tr, isEn, FLOCK_LEVELS_EN } from '../i18n.js';

export const FLOCK_VERSION = 3;
export const FLOCK_OPTIONS = {
  sensors: { id: 'sensors', label: '1. Sensori', labelEn: '1. Sensors', levels: SENSOR_LEVELS },
  flock: { id: 'flock', label: '2. Gregge', labelEn: '2. Flock', levels: ANOMALY_LEVELS },
};
export const FLOCK_OPTION_IDS = ['sensors', 'flock'];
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
    return FLOCK_OPTION_IDS.every((oid) => FLOCK_OPTIONS[oid].levels.every((l) => (st.options[oid]?.passed || []).includes(l.id)));
  }
  return Array.isArray(st.passed) && ANOMALY_LEVELS.every((l) => st.passed.includes(l.id));
}

export function helpHTML(opt = 'sensors') {
  if (opt === 'flock') return anomalyHelpHTML();
  return sensorsHelpHTML();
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
      sensors: new SensorsGame(this.el.mount, this),
      flock: new AnomalyGame(this.el.mount, this),
    };
    this.el.levels.addEventListener('click', () => this.openLevels());
    this.el.restart.addEventListener('click', () => this.load(this.currentSub().li));
    this.renderTabs();
  }

  get st() { return this.app.getState().flock; }
  get unlockAll() { return this.app.unlockAllLevels ? this.app.unlockAllLevels() : !!this.app.getState().testMode; }
  get activeOpt() {
    const pick = FLOCK_OPTIONS[this.st.option] ? this.st.option : FLOCK_OPTION_IDS[0];
    return this.isOptionOpen(pick) ? pick : FLOCK_OPTION_IDS[0];
  }
  currentSub() { return this.sub[this.activeOpt]; }

  optKey(id) {
    const norm = id === 'anomaly' ? 'flock' : id;
    return FLOCK_OPTIONS[norm] ? norm : FLOCK_OPTION_IDS[0];
  }

  optState(id) {
    const key = this.optKey(id);
    if (!this.st.options) this.st.options = {};
    if (!this.st.options[key]) this.st.options[key] = { passed: [], stars: {}, current: null };
    return this.st.options[key];
  }

  isOptionOpen(id) {
    const idx = FLOCK_OPTION_IDS.indexOf(id);
    if (idx <= 0 || this.unlockAll) return true;
    const prevId = FLOCK_OPTION_IDS[idx - 1];
    const prevSt = this.optState(prevId);
    return FLOCK_OPTIONS[prevId].levels.every((l) => prevSt.passed.includes(l.id));
  }

  isLevelOpen(id, i) {
    const key = this.optKey(id);
    if (!this.isOptionOpen(key)) return false;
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
      const open = this.isOptionOpen(id);
      const lock = open ? '' : ` ${spriteImgHTML('u_lock', 13, 13)}`;
      return `<button class="btn opt-tab${on ? ' on' : ''}${open ? '' : ' locked'}" data-opt="${id}" aria-selected="${on}">${optLabel(id)}${lock}</button>`;
    }).join('');
    this.el.tabs.querySelectorAll('[data-opt]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.opt;
        if (!this.isOptionOpen(id)) {
          if (this.app.toast) this.app.toast(tr('Completa prima tutti i livelli di 1. Sensori!', 'Finish all levels of 1. Sensors first!'), 2400);
          return;
        }
        this.openOption(id);
      });
    });
  }

  openOption(id) {
    if (!this.isOptionOpen(id)) id = FLOCK_OPTION_IDS[0];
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
    const key = this.optKey(optId);
    const st = this.optState(key);
    const wasDone = FLOCK_OPTIONS[key].levels.every((l) => st.passed.includes(l.id));
    const first = !st.passed.includes(lvId);
    if (first) st.passed.push(lvId);
    st.stars[lvId] = Math.max(st.stars[lvId] || 0, stars);
    const earned = first ? coins : 0;
    this.app.save();
    if (earned > 0) this.app.earn({ coins: earned });
    this.renderTabs();
    const nowDone = FLOCK_OPTIONS[key].levels.every((l) => st.passed.includes(l.id));
    if (!wasDone && nowDone && this.app.unlockValleyReward) {
      if (key === 'sensors') {
        this.app.unlockValleyReward('sensori', {
          onNext: () => this.openOption('flock'),
          nextLabel: tr('Vai a 2. Gregge ➜', 'Go to 2. Flock ➜'),
          extraNote: tr('Ora è sbloccata anche la parte <b>2. Gregge</b>!', 'Part <b>2. Flock</b> is now unlocked too!'),
        });
      } else if (key === 'flock') {
        this.app.unlockValleyReward('pecorelle', {});
      }
    }
    return earned;
  }

  openLevels() {
    const id = this.activeOpt;
    const opt = FLOCK_OPTIONS[id];
    const st = this.optState(id);
    const curIdx = this.currentSub().li;
    this.app.openSheet(`${tr('La pulizia dati', 'Data Cleaning')} · ${optLabel(id)}`, (body) => {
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
