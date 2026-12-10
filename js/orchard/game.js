// Station 4: Train / Test & Sampling — 2-tab host screen:
//   1. Scegli i dati / Pick the Data (Dataset Curation & Shortcut Learning)
//   2. Frutteto nebbioso / Foggy Orchard (Active Cloud Sampling & Unlimited Fences)
import { spriteImgHTML } from '../weighing/sprites.js';
import { BiasGame, BIAS_LEVELS, biasHelpHTML } from '../herd/bias.js';
import { ScoutOrchardGame, SCOUT_LEVELS, scoutHelpHTML } from './scout.js';
import { tr, isEn } from '../i18n.js';

export const LAB_VERSION = 3;
export const LAB_OPTIONS = {
  curation: { id: 'curation', label: '1. Scegli i dati', labelEn: '1. Pick the Data', levels: BIAS_LEVELS },
  scout: { id: 'scout', label: '2. Frutteto nebbioso', labelEn: '2. Foggy Orchard', levels: SCOUT_LEVELS },
};
export const LAB_OPTION_IDS = ['curation', 'scout'];

const optLabel = (id) => (isEn() ? LAB_OPTIONS[id].labelEn : LAB_OPTIONS[id].label);
const lvTitle = (lv) => (isEn() && lv.titleEn ? lv.titleEn : lv.title);

export function helpHTML(opt = 'curation') {
  return opt === 'scout' ? scoutHelpHTML() : biasHelpHTML();
}

export class OrchardGame {
  constructor(root, app) {
    this.root = root;
    this.app = app;
    const $ = (id) => root.querySelector(`#${id}`);
    this.el = {
      tabs: $('l-opt-tabs'), levels: $('l-levels'), levelNo: $('l-level-no'),
      badge: $('l-count'), restart: $('l-restart'), mount: $('l-mount'),
    };
    this.sub = {
      curation: new BiasGame(this.el.mount, this),
      scout: new ScoutOrchardGame(this.el.mount, this),
    };
    this.el.levels.addEventListener('click', () => this.openLevels());
    this.el.restart.addEventListener('click', () => this.load(this.currentSub().li));
    this.renderTabs();
  }

  get lab() { return this.app.getState().lab; }
  get unlockAll() { return this.app.unlockAllLevels ? this.app.unlockAllLevels() : !!this.app.getState().testMode; }
  get activeOpt() { return LAB_OPTIONS[this.lab.option] ? this.lab.option : 'curation'; }
  currentSub() { return this.sub[this.activeOpt]; }

  optState(id) {
    if (!this.lab.options) this.lab.options = {};
    if (!this.lab.options[id]) this.lab.options[id] = { passed: [], stars: {}, current: null };
    return this.lab.options[id];
  }

  isLevelOpen(id, i) {
    const levels = LAB_OPTIONS[id].levels;
    const st = this.optState(id);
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
    this.sub.curation.clearFlipTimers();
    this.sub.scout.stopAnim();
  }
  refresh() {
    this.renderTabs();
    if (this.active && this.currentSub().lv) this.currentSub().render();
  }
  reset() {
    this.sub.curation.clearFlipTimers();
    this.sub.scout.stopAnim();
  }

  renderTabs() {
    if (!this.el.tabs) return;
    this.el.tabs.innerHTML = LAB_OPTION_IDS.map((id) => {
      const on = this.activeOpt === id;
      return `<button class="btn opt-tab${on ? ' on' : ''}" data-opt="${id}" aria-selected="${on}">${optLabel(id)}</button>`;
    }).join('');
    this.el.tabs.querySelectorAll('[data-opt]').forEach((b) => {
      b.addEventListener('click', () => this.openOption(b.dataset.opt));
    });
  }

  openOption(id) {
    this.sub.curation.clearFlipTimers();
    this.sub.scout.stopAnim();
    this.lab.option = id;
    this.app.save();
    this.renderTabs();
    const st = this.optState(id);
    const levels = LAB_OPTIONS[id].levels;
    let i = levels.findIndex((l) => l.id === st.current);
    if (i < 0) i = levels.findIndex((l) => !st.passed.includes(l.id));
    if (i < 0) i = 0;
    this.load(i);
  }

  load(i) {
    const id = this.activeOpt;
    const levels = LAB_OPTIONS[id].levels;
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
    const st = this.optState(optId);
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
    const opt = LAB_OPTIONS[id];
    const st = this.optState(id);
    const curIdx = this.currentSub().li;
    this.app.openSheet(`${tr('Il frutteto', 'The Orchard')} · ${optLabel(id)}`, (body) => {
      let html = '<div class="s-levels-grid">';
      opt.levels.forEach((lv, i) => {
        const open = this.isLevelOpen(id, i);
        const s = st.stars[lv.id] || 0;
        const stars = [0, 1, 2].map((k) => `<span class="o-star small${k < s ? ' on' : ''}"></span>`).join('');
        html += `<button class="btn s-lv${i === curIdx ? ' on' : ''}${open ? '' : ' closed'}" data-i="${i}" ${open ? '' : 'disabled'}>` +
          `<span class="s-lv-no">${i + 1}</span><span class="s-lv-t">${lvTitle(lv)}</span>` +
          `<span class="s-lv-b">${open ? stars : spriteImgHTML('u_lock', 16, 16)}</span></button>`;
      });
      body.innerHTML = html + '</div>';
      body.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { this.app.closeSheet(); this.load(Number(b.dataset.i)); }));
    });
  }
}
