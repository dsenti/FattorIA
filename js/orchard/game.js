// Station 4: Il campionamento / Sampling — 2-tab host screen:
//   1. Scegli i dati / Pick the Data (Dataset Curation & Shortcut Learning, 10 levels)
//   2. Frutteto nebbioso / Foggy Orchard (Active Cloud Sampling — unlocks after Part 1!)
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
  get activeOpt() {
    const pick = LAB_OPTIONS[this.lab.option] ? this.lab.option : LAB_OPTION_IDS[0];
    return this.isOptionOpen(pick) ? pick : LAB_OPTION_IDS[0];
  }
  currentSub() { return this.sub[this.activeOpt]; }

  optState(id) {
    if (!this.lab.options) this.lab.options = {};
    if (!this.lab.options[id]) this.lab.options[id] = { passed: [], stars: {}, current: null };
    return this.lab.options[id];
  }

  isOptionOpen(id) {
    const idx = LAB_OPTION_IDS.indexOf(id);
    if (idx <= 0 || this.unlockAll) return true;
    const prevId = LAB_OPTION_IDS[idx - 1];
    const prevSt = this.optState(prevId);
    return LAB_OPTIONS[prevId].levels.every((l) => prevSt.passed.includes(l.id));
  }

  isLevelOpen(id, i) {
    if (!this.isOptionOpen(id)) return false;
    const levels = LAB_OPTIONS[id].levels;
    const st = this.optState(id);
    return this.unlockAll || i === 0 || levels.slice(0, i).every((l) => l.endless || st.passed.includes(l.id));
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
      const open = this.isOptionOpen(id);
      const lock = open ? '' : ` ${spriteImgHTML('u_lock', 13, 13)}`;
      return `<button class="btn opt-tab${on ? ' on' : ''}${open ? '' : ' locked'}" data-opt="${id}" aria-selected="${on}">${optLabel(id)}${lock}</button>`;
    }).join('');
    this.el.tabs.querySelectorAll('[data-opt]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.opt;
        if (!this.isOptionOpen(id)) {
          if (this.app.toast) this.app.toast(tr('Completa prima tutti i livelli di 1. Scegli i dati!', 'Finish all levels of 1. Pick the Data first!'), 2400);
          return;
        }
        this.openOption(id);
      });
    });
  }

  openOption(id) {
    if (!this.isOptionOpen(id)) id = LAB_OPTION_IDS[0];
    this.sub.curation.clearFlipTimers();
    this.sub.scout.stopAnim();
    this.lab.option = id;
    this.app.save();
    this.renderTabs();
    const st = this.optState(id);
    const levels = LAB_OPTIONS[id].levels;
    let i = levels.findIndex((l) => l.id === st.current);
    if (i < 0) i = levels.findIndex((l) => !l.endless && !st.passed.includes(l.id));
    if (i < 0) i = levels.length - 1;
    this.load(i);
  }

  load(i) {
    const id = this.activeOpt;
    const levels = LAB_OPTIONS[id].levels;
    const st = this.optState(id);
    if (!this.isLevelOpen(id, i)) i = Math.max(0, levels.findIndex((l) => !l.endless && !st.passed.includes(l.id)));
    st.current = levels[i].id;
    this.app.save();
    this.currentSub().load(i);
  }

  updateHeader(li, total, badgeText, endless = false) {
    const fixedTotal = LAB_OPTIONS[this.activeOpt].levels.filter((l) => !l.endless).length;
    this.el.levelNo.textContent = endless ? '∞' : `${li + 1}/${fixedTotal}`;
    this.el.badge.textContent = badgeText;
  }

  recordEndlessWin(coins) {
    if (coins > 0) this.app.earn({ coins });
  }

  recordPass(optId, lvId, stars, coins) {
    const st = this.optState(optId);
    const wasTab2Open = this.isOptionOpen('scout');
    const scoutFixed = LAB_OPTIONS.scout.levels.filter((l) => !l.endless);
    const wasScoutDone = scoutFixed.every((l) => this.optState('scout').passed.includes(l.id));
    const first = !st.passed.includes(lvId);
    if (first) st.passed.push(lvId);
    st.stars[lvId] = Math.max(st.stars[lvId] || 0, stars);
    const earned = first ? coins : 0;
    this.app.save();
    if (earned > 0) this.app.earn({ coins: earned });
    this.renderTabs();
    if (!wasTab2Open && this.isOptionOpen('scout') && this.app.toast) {
      this.app.toast(tr('2. Frutteto nebbioso sbloccato!', '2. Foggy Orchard unlocked!'), 2800);
    }
    const nowScoutDone = scoutFixed.every((l) => this.optState('scout').passed.includes(l.id));
    if (!wasScoutDone && nowScoutDone && this.app.notifyStationMilestone) {
      this.app.notifyStationMilestone('lab');
    }
    return earned;
  }

  openLevels() {
    const id = this.activeOpt;
    const opt = LAB_OPTIONS[id];
    const st = this.optState(id);
    const curIdx = this.currentSub().li;
    this.app.openSheet(`${tr('Il campionamento', 'Sampling')} · ${optLabel(id)}`, (body) => {
      let html = '<div class="s-levels-grid">';
      opt.levels.forEach((lv, i) => {
        const open = this.isLevelOpen(id, i);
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
