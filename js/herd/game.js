// Minigame 4: Il pascolo — host screen with a clean switcher bar between 3 full 9-level
// playable options so Dominik can play-test and pick the best game:
//   1. Lupo o pecora? (Dataset Bias & Shortcut Learning)
//   2. Addestra il cane (Reinforcement Learning / Q-learning)
//   3. Il gregge misterioso (Feature Selection & Anomaly Detection)
import { spriteImgHTML } from '../weighing/sprites.js';
import { HERD_OPTIONS, HERD_OPTION_IDS } from './levels.js';
import { BiasGame, BIAS_HELP } from './bias.js';
import { RLGame, RL_HELP } from './rl.js';
import { AnomalyGame, ANOMALY_HELP } from './anomaly.js';

const HELPS = { bias: BIAS_HELP, rl: RL_HELP, anomaly: ANOMALY_HELP };

export function helpHTML(opt = 'bias') {
  return HELPS[opt] || BIAS_HELP;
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
      bias: new BiasGame(this.el.mount, this),
      rl: new RLGame(this.el.mount, this),
      anomaly: new AnomalyGame(this.el.mount, this),
    };
    this.el.levels.addEventListener('click', () => this.openLevels());
    this.el.restart.addEventListener('click', () => this.load(this.currentSub().li));
    this.renderTabs();
  }

  get herd() { return this.app.getState().herd; }
  get unlockAll() { return this.app.unlockAllLevels ? this.app.unlockAllLevels() : !!this.app.getState().testMode; }
  get activeOpt() { return HERD_OPTIONS[this.herd.option] ? this.herd.option : 'bias'; }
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
  }
  refresh() {
    if (this.active) this.currentSub().render();
  }
  reset() {
    this.sub.rl.stopAnim(true);
  }

  renderTabs() {
    if (!this.el.tabs) return;
    this.el.tabs.innerHTML = HERD_OPTION_IDS.map((id) => {
      const o = HERD_OPTIONS[id];
      const on = this.activeOpt === id;
      return `<button class="btn opt-tab${on ? ' on' : ''}" data-opt="${id}" aria-selected="${on}">${o.label}</button>`;
    }).join('');
    this.el.tabs.querySelectorAll('[data-opt]').forEach((b) => {
      b.addEventListener('click', () => this.openOption(b.dataset.opt));
    });
  }

  openOption(id) {
    this.sub.rl.stopAnim(true);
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
    this.app.openSheet(`Il pascolo · ${opt.label}`, (body) => {
      let html = '<div class="s-levels-grid">';
      opt.levels.forEach((lv, i) => {
        const open = this.isLevelOpen(id, i);
        const s = st.stars[lv.id] || 0;
        const stars = [0, 1, 2].map((k) => `<span class="o-star small${k < s ? ' on' : ''}"></span>`).join('');
        html += `<button class="btn s-lv${i === curIdx ? ' on' : ''}${open ? '' : ' closed'}" data-i="${i}" ${open ? '' : 'disabled'}>` +
          `<span class="s-lv-no">${i + 1}</span><span class="s-lv-t">${lv.title}</span>` +
          `<span class="s-lv-b">${open ? stars : spriteImgHTML('u_lock', 16, 16)}</span></button>`;
      });
      body.innerHTML = html + '</div>';
      body.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { this.app.closeSheet(); this.load(Number(b.dataset.i)); }));
    });
  }
}
