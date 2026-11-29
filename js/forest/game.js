// Minigame "Il bosco" — host screen with a clean switcher bar between 3 full 9-level
// playable options so Dominik can play-test and pick the best game:
//   1. La guida dei funghi (Interactive KNN Trainer & Overfitting)
//   2. Il cane da tartufi (Matese Truffle-Dog RL — Patience & Scent Trails)
//   3. Il cervello dei funghi (Visual Perceptron & 2-Layer Neural Network)
import { spriteImgHTML } from '../weighing/sprites.js';
import { FOREST_OPTIONS, FOREST_OPTION_IDS } from './levels.js';
import { KnnGame, KNN_HELP } from './knn.js';
import { TruffleGame, TRUFFLE_HELP } from './truffle.js';
import { NetGame, NET_HELP } from './net.js';

const HELPS = { knn: KNN_HELP, truffle: TRUFFLE_HELP, net: NET_HELP };

export function helpHTML(opt = 'knn') {
  return HELPS[opt] || KNN_HELP;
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
      knn: new KnnGame(this.el.mount, this),
      truffle: new TruffleGame(this.el.mount, this),
      net: new NetGame(this.el.mount, this),
    };
    this.el.levels.addEventListener('click', () => this.openLevels());
    this.el.restart.addEventListener('click', () => this.load(this.currentSub().li));
    this.renderTabs();
  }

  get st() { return this.app.getState().forest; }
  get unlockAll() { return this.app.unlockAllLevels ? this.app.unlockAllLevels() : !!this.app.getState().testMode; }
  get activeOpt() { return FOREST_OPTIONS[this.st.option] ? this.st.option : 'knn'; }
  currentSub() { return this.sub[this.activeOpt]; }

  optState(id) {
    if (!this.st.options) this.st.options = {};
    if (!this.st.options[id]) this.st.options[id] = { passed: [], stars: {}, current: null };
    return this.st.options[id];
  }

  isLevelOpen(id, i) {
    const levels = FOREST_OPTIONS[id].levels;
    const ost = this.optState(id);
    return this.unlockAll || i === 0 || levels.slice(0, i).every((l) => ost.passed.includes(l.id));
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
    this.sub.truffle.stopAnim(true);
  }
  refresh() {
    if (this.active) this.currentSub().render();
  }
  reset() {
    clearInterval(this.sub.knn.animTimer);
    this.sub.truffle.stopAnim(true);
  }

  renderTabs() {
    if (!this.el.tabs) return;
    this.el.tabs.innerHTML = FOREST_OPTION_IDS.map((id) => {
      const o = FOREST_OPTIONS[id];
      const on = this.activeOpt === id;
      return `<button class="btn opt-tab${on ? ' on' : ''}" data-opt="${id}" aria-selected="${on}">${o.label}</button>`;
    }).join('');
    this.el.tabs.querySelectorAll('[data-opt]').forEach((b) => {
      b.addEventListener('click', () => this.openOption(b.dataset.opt));
    });
  }

  openOption(id) {
    clearInterval(this.sub.knn.animTimer);
    this.sub.truffle.stopAnim(true);
    this.st.option = id;
    this.app.save();
    this.renderTabs();
    const ost = this.optState(id);
    const levels = FOREST_OPTIONS[id].levels;
    let i = levels.findIndex((l) => l.id === ost.current);
    if (i < 0) i = levels.findIndex((l) => !ost.passed.includes(l.id));
    if (i < 0) i = 0;
    this.load(i);
  }

  load(i) {
    const id = this.activeOpt;
    const levels = FOREST_OPTIONS[id].levels;
    const ost = this.optState(id);
    if (!this.isLevelOpen(id, i)) i = Math.max(0, levels.findIndex((l) => !ost.passed.includes(l.id)));
    ost.current = levels[i].id;
    this.app.save();
    this.currentSub().load(i);
  }

  updateHeader(li, total, badgeText) {
    this.el.levelNo.textContent = `${li + 1}/${total}`;
    this.el.badge.textContent = badgeText;
  }

  recordPass(optId, lvId, stars, coins) {
    const ost = this.optState(optId);
    const first = !ost.passed.includes(lvId);
    if (first) ost.passed.push(lvId);
    ost.stars[lvId] = Math.max(ost.stars[lvId] || 0, stars);
    const earned = first ? coins : 0;
    this.app.save();
    if (earned > 0) this.app.earn({ coins: earned });
    return earned;
  }

  openLevels() {
    const id = this.activeOpt;
    const opt = FOREST_OPTIONS[id];
    const ost = this.optState(id);
    const curIdx = this.currentSub().li;
    this.app.openSheet(`Il bosco · ${opt.label}`, (body) => {
      let html = '<div class="s-levels-grid">';
      opt.levels.forEach((lv, i) => {
        const open = this.isLevelOpen(id, i);
        const s = ost.stars[lv.id] || 0;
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
