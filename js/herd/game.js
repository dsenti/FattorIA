// Station 5: L'addestramento / Training — Loss Functions & Reinforcement Learning (2 tabs):
//   1. Rischi e scelte / Stakes & Loss (3 randomized rounds of 4/4)
//   2. Robot pastore / Sheepdog (RL Penalties — unlocks after clearing all 3 Stakes rounds!)
import { spriteImgHTML } from '../weighing/sprites.js';
import { HERD_OPTIONS, HERD_OPTION_IDS } from './levels.js';
import { RLGame, rlHelpHTML } from './rl.js';
import { StakesGame, stakesHelpHTML } from './stakes.js';
import { tr, isEn, HERD_RL_EN } from '../i18n.js';

const optLabel = (id) => (isEn() ? HERD_OPTIONS[id].labelEn : HERD_OPTIONS[id].label);
const levelTitle = (id, lv) => {
  if (!isEn()) return lv.title;
  if (id === 'rl') return HERD_RL_EN[lv.id] ? HERD_RL_EN[lv.id][0] : lv.title;
  return lv.titleEn || lv.title;
};

export function helpHTML(opt = 'stakes') {
  if (opt === 'rl') return rlHelpHTML();
  return stakesHelpHTML();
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
      stakes: new StakesGame(this.el.mount, this),
      rl: new RLGame(this.el.mount, this),
    };
    this.el.levels.addEventListener('click', () => this.openLevels());
    this.el.restart.addEventListener('click', () => this.load(this.currentSub().li));
    this.renderTabs();
  }

  get herd() { return this.app.getState().herd; }
  get unlockAll() { return this.app.unlockAllLevels ? this.app.unlockAllLevels() : !!this.app.getState().testMode; }
  get activeOpt() {
    const pick = HERD_OPTIONS[this.herd.option] ? this.herd.option : HERD_OPTION_IDS[0];
    return this.isOptionOpen(pick) ? pick : HERD_OPTION_IDS[0];
  }
  currentSub() { return this.sub[this.activeOpt]; }

  optState(id) {
    if (!this.herd.options) this.herd.options = {};
    if (!this.herd.options[id]) this.herd.options[id] = { passed: [], stars: {}, current: null };
    return this.herd.options[id];
  }

  isOptionOpen(id) {
    const idx = HERD_OPTION_IDS.indexOf(id);
    if (idx <= 0 || this.unlockAll) return true;
    const prevId = HERD_OPTION_IDS[idx - 1];
    const prevSt = this.optState(prevId);
    return HERD_OPTIONS[prevId].levels.every((l) => prevSt.passed.includes(l.id));
  }

  isLevelOpen(id, i) {
    if (!this.isOptionOpen(id)) return false;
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
    this.sub.stakes.stopAnim();
  }
  refresh() {
    this.renderTabs();
    if (this.active && this.currentSub().lv) this.currentSub().render();
  }
  reset() {
    this.sub.rl.stopAnim(true);
    this.sub.stakes.stopAnim();
  }

  renderTabs() {
    if (!this.el.tabs) return;
    this.el.tabs.innerHTML = HERD_OPTION_IDS.map((id) => {
      const on = this.activeOpt === id;
      const open = this.isOptionOpen(id);
      const lock = open ? '' : ` ${spriteImgHTML('u_lock', 13, 13)}`;
      return `<button class="btn opt-tab${on ? ' on' : ''}${open ? '' : ' locked'}" data-opt="${id}" aria-selected="${on}">${optLabel(id)}${lock}</button>`;
    }).join('');
    this.el.tabs.querySelectorAll('[data-opt]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.opt;
        if (!this.isOptionOpen(id)) {
          if (this.app.toast) this.app.toast(tr('Completa prima tutti i giri di 1. Rischi e scelte!', 'Finish all rounds of 1. Stakes & Loss first!'), 2400);
          return;
        }
        this.openOption(id);
      });
    });
  }

  openOption(id) {
    if (!this.isOptionOpen(id)) id = HERD_OPTION_IDS[0];
    this.sub.rl.stopAnim(true);
    this.sub.stakes.stopAnim();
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
    const wasTab2Open = this.isOptionOpen('rl');
    const wasRlDone = HERD_OPTIONS.rl.levels.every((l) => this.optState('rl').passed.includes(l.id));
    const first = !st.passed.includes(lvId);
    if (first) st.passed.push(lvId);
    st.stars[lvId] = Math.max(st.stars[lvId] || 0, stars);
    const earned = first ? coins : 0;
    this.app.save();
    if (earned > 0) this.app.earn({ coins: earned });
    this.renderTabs();
    if (!wasTab2Open && this.isOptionOpen('rl') && this.app.toast) {
      this.app.toast(tr('2. Robot pastore sbloccato!', '2. Sheepdog unlocked!'), 2800);
    }
    const nowRlDone = HERD_OPTIONS.rl.levels.every((l) => this.optState('rl').passed.includes(l.id));
    if (!wasRlDone && nowRlDone && this.app.notifyStationMilestone) {
      this.app.notifyStationMilestone('herd');
    }
    return earned;
  }

  openLevels() {
    const id = this.activeOpt;
    const opt = HERD_OPTIONS[id];
    const st = this.optState(id);
    const curIdx = this.currentSub().li;
    this.app.openSheet(`${tr('L\'addestramento', 'Training')} · ${optLabel(id)}`, (body) => {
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
