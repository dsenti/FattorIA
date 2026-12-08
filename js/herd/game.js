// Station 5: Il pascolo — Loss Functions & Optimization (3 tabs):
//   1. Robot pastore / Sheepdog Robot (RL Penalties)
//   2. Soglia e rischi / Stakes & Threshold (Asymmetric Classification & Over/Under Loss)
//   3. Serra intelligente / Smart Greenhouse (Multi-Factor Loss + Upgrades Shop)
import { spriteImgHTML } from '../weighing/sprites.js';
import { HERD_OPTIONS, HERD_OPTION_IDS } from './levels.js';
import { RLGame, rlHelpHTML } from './rl.js';
import { StakesGame, stakesHelpHTML } from './stakes.js';
import { GreenhouseGame, greenhouseHelpHTML } from './greenhouse.js';
import { tr, isEn, HERD_RL_EN } from '../i18n.js';

const optLabel = (id) => (isEn() ? HERD_OPTIONS[id].labelEn : HERD_OPTIONS[id].label);
const levelTitle = (id, lv) => {
  if (!isEn()) return lv.title;
  if (id === 'rl') return HERD_RL_EN[lv.id] ? HERD_RL_EN[lv.id][0] : lv.title;
  return lv.titleEn || lv.title;
};

export function helpHTML(opt = 'rl') {
  if (opt === 'stakes') return stakesHelpHTML();
  if (opt === 'greenhouse') return greenhouseHelpHTML();
  return rlHelpHTML();
}

export class HerdGame {
  constructor(root, app) {
    this.root = root;
    this.app = app;
    const $ = (id) => root.querySelector(`#${id}`);
    this.el = {
      tabs: $('h-opt-tabs'), levels: $('h-levels'), levelNo: $('h-level-no'),
      badge: $('h-count'), restart: $('h-restart'), mount: $('h-mount'),
    };
    this.sub = {
      rl: new RLGame(this.el.mount, this),
      stakes: new StakesGame(this.el.mount, this),
      greenhouse: new GreenhouseGame(this.el.mount, this),
    };
    this.el.levels.addEventListener('click', () => this.openLevels());
    this.el.restart.addEventListener('click', () => this.load(this.currentSub().li));
    this.renderTabs();
  }

  get herd() { return this.app.getState().herd; }
  get unlockAll() { return this.app.unlockAllLevels ? this.app.unlockAllLevels() : !!this.app.getState().testMode; }
  get activeOpt() { return HERD_OPTIONS[this.herd.option] ? this.herd.option : 'rl'; }
  currentSub() { return this.sub[this.activeOpt]; }

  optState(id) {
    if (!this.herd.options) this.herd.options = {};
    if (!this.herd.options[id]) this.herd.options[id] = { passed: [], stars: {}, current: null };
    return this.herd.options[id];
  }

  isLevelOpen(id, i) {
    const levels = HERD_OPTIONS[id].levels;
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
    this.sub.rl.stopAnim(true);
    this.sub.greenhouse.stopAnim();
  }
  refresh() {
    this.renderTabs();
    if (this.active && this.currentSub().lv) this.currentSub().render();
  }
  reset() {
    this.sub.rl.stopAnim(true);
    this.sub.greenhouse.stopAnim();
  }

  renderTabs() {
    if (!this.el.tabs) return;
    this.el.tabs.innerHTML = HERD_OPTION_IDS.map((id) => {
      const on = this.activeOpt === id;
      return `<button class="btn opt-tab${on ? ' on' : ''}" data-opt="${id}" aria-selected="${on}">${optLabel(id)}</button>`;
    }).join('');
    this.el.tabs.querySelectorAll('[data-opt]').forEach((b) => {
      b.addEventListener('click', () => this.openOption(b.dataset.opt));
    });
  }

  openOption(id) {
    this.sub.rl.stopAnim(true);
    this.sub.greenhouse.stopAnim();
    this.herd.option = id;
    this.app.save();
    this.renderTabs();
    const st = this.optState(id);
    const levels = HERD_OPTIONS[id].levels;
    let i = levels.findIndex((l) => l.id === st.current);
    if (i < 0) i = levels.findIndex((l) => !st.passed.includes(l.id));
    if (i < 0) i = 0;
    this.load(i);
  }

  load(i) {
    const id = this.activeOpt;
    const levels = HERD_OPTIONS[id].levels;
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
    const opt = HERD_OPTIONS[id];
    const st = this.optState(id);
    const curIdx = this.currentSub().li;
    this.app.openSheet(`${tr('Il pascolo', 'The Pasture')} · ${optLabel(id)}`, (body) => {
      let html = '<div class="s-levels-grid">';
      opt.levels.forEach((lv, i) => {
        const open = this.isLevelOpen(id, i);
        const s = st.stars[lv.id] || 0;
        const stars = [0, 1, 2].map((k) => `<span class="o-star small${k < s ? ' on' : ''}"></span>`).join('');
        html += `<button class="btn s-lv${i === curIdx ? ' on' : ''}${open ? '' : ' closed'}" data-i="${i}" ${open ? '' : 'disabled'}>` +
          `<span class="s-lv-no">${i + 1}</span><span class="s-lv-t">${levelTitle(id, lv)}</span>` +
          `<span class="s-lv-b">${open ? stars : spriteImgHTML('u_lock', 16, 16)}</span></button>`;
      });
      body.innerHTML = html + '</div>';
      body.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { this.app.closeSheet(); this.load(Number(b.dataset.i)); }));
    });
  }
}
