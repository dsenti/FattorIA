// Minigame 2: Lo smistamento (the sorting station). A decision tree sorts a batch into trucks.
// Owns the #screen-sort screen: the hopper with the batch, the tree (gates, branches, pipes),
// the trucks, the question palette, the Prova run, "Avanti" (test + pay + trucks drive off), the level list.
// Everything is one inline SVG, rebuilt on each level/run; only moving items change per frame.
import { CONFIG } from '../config.js';
import { LEVELS, TRUCKS } from './levels.js';
import { QUESTIONS, Q, SENSOR_BY_ID, questionUnlocked } from './questions.js';
import { COMPILED, levelStatus, startLevel, hintCost } from './progress.js';
import { layoutTree, runBatch, trainingBatch, testBatch, solutionOf, treeDepth, wrongGates } from './tree.js';
import { pxImageSVG } from '../pixel.js';
import { spritesReady, onSpritesReady } from '../weighing/sprites.js';
import { P, questionArt, truckArt, truckSpecArt, ICON, svg40, itemArt, itemSymbolId, ensureItemSymbols, symbolHTML } from './art.js';
import { truckSpec, PIPE_COLOUR } from './trucks.js';
import {
  tr, isEn,
  SORT_LEVELS_EN, SORT_TRUCKS_EN, SORT_SENSORS_EN, SORT_QUESTIONS_EN,
} from '../i18n.js';

const GS = 23;           // half size of a gate square
const ROW_H = 76;        // vertical distance between tree rows
const MANIFOLD = 70;     // height of the zone where pipes bend (and cross) towards the trucks
const CELL_W = 42;       // hopper grid cell
const PILE = 15;         // item size in a truck pile
const METAL = '#B7C4C8'; // the connectors between gates
const FAILS_BEFORE_MARKS = 3;
const marksLine = () => tr(
  'Dopo 3 tentativi: i cancelli con la domanda sbagliata sono segnati in rosso.',
  'After 3 tries: gates with the wrong question are highlighted in red.',
);

const lvTitle = (lv) => (isEn() && SORT_LEVELS_EN[lv.id] ? SORT_LEVELS_EN[lv.id][0] : lv.title);
const lvStory = (lv) => (isEn() && SORT_LEVELS_EN[lv.id] ? SORT_LEVELS_EN[lv.id][1] : lv.story);
const qText = (qid) => (isEn() && SORT_QUESTIONS_EN[qid] ? SORT_QUESTIONS_EN[qid] : (Q[qid]?.text || qid));
const truckName = (id) => (isEn() && SORT_TRUCKS_EN[id] ? SORT_TRUCKS_EN[id] : (TRUCKS[id]?.name || id));
const sensorName = (id) => (isEn() && SORT_SENSORS_EN[id] ? SORT_SENSORS_EN[id].name : (SENSOR_BY_ID[id]?.name || id));

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const coinSvg = (size = 16) => svg40(ICON.coin, size, 'coin-ic');
export const yesSvg = (size = 16) => svg40(ICON.yes, size, 'yn-ic');
export const noSvg = (size = 16) => svg40(ICON.no, size, 'yn-ic');
// the red cross used on the ✗ (no) branches
export const noRedSvg = (size = 16) => svg40(ICON.noRed, size, 'yn-ic');

export function helpHTML() {
  return tr(
    '<h2>Lo smistamento</h2>' +
    '<p>Il raccolto arriva tutto mescolato. Una macchina lo divide nei camion: è una <b>classificazione</b> <em>(classification)</em>, ogni pezzo va nella sua classe.</p>' +
    `<p>La macchina è un <b>albero di decisione</b> <em>(decision tree)</em>: ogni cancello fa una domanda con risposta sì o no. ${yesSvg()} sì: il pezzo va a destra. ${noRedSvg()} no: va a sinistra. In fondo un tubo lo porta a un camion.</p>` +
    '<ol>' +
    '<li>In alto c\'è il <b>lotto di addestramento</b> <em>(training)</em>. Sotto ogni pezzo c\'è la sua <b>etichetta</b> <em>(label)</em>: il camion giusto. Tocca un pezzo per vedere le sue caratteristiche <em>(features)</em>.</li>' +
    '<li>Tocca un cancello <b>?</b> e scegli una domanda.</li>' +
    '<li><b>Prova l\'albero</b> quante volte vuoi: vedi l\'<b>accuratezza</b> <em>(accuracy)</em>, cioè quanti pezzi finiscono nel camion giusto. Tocca un pezzo cerchiato di rosso per vedere la sua strada.</li>' +
    '<li>Quando è tutto giusto, l\'albero smista anche un lotto nuovo, mai visto: il <b>test</b>. Se funziona anche lì, guadagni monete. Poi <b>Avanti</b>: i camion partono e arriva il prossimo livello.</li>' +
    '</ol>' +
    '<p>Api, farfalle e coccinelle aiutano l\'orto. Vermi e lumache piacciono alle galline. Nel negozio ci sono i sensori: ognuno aggiunge una domanda nuova.</p>',
    '<h2>The Sorting House</h2>' +
    '<p>The harvest arrives all mixed together. A machine sorts it into trucks: this is <b>classification</b>, where every item goes to its right class.</p>' +
    `<p>The machine is a <b>decision tree</b>: each gate asks a yes-or-no question. ${yesSvg()} yes sends the item right; ${noRedSvg()} no sends it left. Pipes at the bottom guide it into a truck.</p>` +
    '<ol>' +
    '<li>At the top is the <b>training batch</b>. Under each item is its <b>label</b> (the right truck). Tap any item to inspect its <em>features</em>.</li>' +
    '<li>Tap a <b>?</b> gate and pick a question.</li>' +
    '<li><b>Test the tree</b> as often as you like to check its <b>accuracy</b>. Tap any item circled in red to trace its path.</li>' +
    '<li>When it reaches 100%, the tree is also checked on an unseen <b>test batch</b>. Pass that to earn coins, then tap <b>Next</b>!</li>' +
    '</ol>' +
    '<p>Bees, butterflies, and ladybugs help the garden. Worms and snails go to the hens. Buy sensors in the shop to unlock new gate questions.</p>',
  );
}

export class SortingGame {
  // app: { getState(), save(), onDeliver({ levelIdx, coins, first }), openSheet(title, render, onClose),
  //        closeSheet(), toast(msg), openShop(), overlayOpen() }
  constructor(root, app) {
    this.root = root;
    this.app = app;
    const $ = (id) => root.querySelector(`#${id}`);
    this.el = {
      scroll: $('s-scroll'), svg: $('s-svg'), caption: $('s-caption'),
      result: $('s-result'), tryBtn: $('s-try'), deliver: $('s-deliver'),
      levels: $('s-levels'), levelNo: $('s-level-no'), title: $('s-title'), story: $('s-story'),
      card: $('s-card'),
    };
    this.li = -1;
    this.phase = 'edit';   // edit | run | result | delivered
    this.active = false;
    this.follow = false;
    this.raf = 0;
    this.roofRaf = 0;
    this.roofLast = 0;
    this.loop = (t) => this.frame(t);
    this.roofLoop = (t) => this.roofFrame(t);

    this.el.svg.addEventListener('click', (e) => this.onSvgClick(e));
    this.el.tryBtn.addEventListener('click', () => this.onTry());
    this.el.deliver.addEventListener('click', () => this.onDeliverBtn());
    this.el.levels.addEventListener('click', () => this.openLevels());
    const stopFollow = () => { this.follow = false; };
    for (const ev of ['pointerdown', 'wheel', 'touchstart']) this.el.scroll.addEventListener(ev, stopFollow, { passive: true });
    this.el.card.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) this.closeCard(); });
    // tapping anywhere outside the item card closes it (a tap on another item then opens that one)
    document.addEventListener('pointerdown', (e) => {
      if (!this.el.card.hidden && !this.el.card.contains(e.target)) this.closeCard();
    }, true);
    window.addEventListener('resize', () => { if (this.active && this.phase !== 'run' && this.phase !== 'leaving') this.render(); });
  }

  get sort() { return this.app.getState().sort; }
  get level() { return LEVELS[this.li]; }

  statusOf(i) {
    const st = levelStatus(this.sort, i);
    return this.app.unlockAllLevels?.() ? { ...st, open: true, missing: [], playable: true } : st;
  }

  // ------------------------------------------------------------ lifecycle
  show() {
    this.active = true;
    const want = startLevel(this.sort);
    if (this.li < 0 || !this.statusOf(this.li).open) this.load(want);
    else if (this.phase !== 'run') this.render();
    this.updateUI();
    this.startRoofAnim();
  }

  hide() {
    this.active = false;
    if (this.phase === 'run') this.finishRunNow();
    cancelAnimationFrame(this.raf);
    cancelAnimationFrame(this.roofRaf);
    this.roofRaf = 0;
    this.closeCard();
  }

  startRoofAnim() {
    if (this.roofRaf || !this.active) return;
    this.roofLast = 0;
    this.roofRaf = requestAnimationFrame(this.roofLoop);
  }

  roofFrame(now) {
    if (!this.active) { this.roofRaf = 0; return; }
    if (now - this.roofLast >= 40) {
      this.roofLast = now;
      this.drawRoofCrew(now / 1000);
    }
    this.roofRaf = requestAnimationFrame(this.roofLoop);
  }

  reset() { this.li = -1; this.phase = 'edit'; }

  // Something outside changed (shop purchase or language switch): refresh without losing the level.
  refresh() {
    if (this.li < 0) return;
    this.el.title.textContent = lvTitle(this.level);
    this.el.story.textContent = lvStory(this.level);
    if (!this.active) return;
    if (this.phase !== 'run') this.render();
    this.updateUI();
  }

  load(li, driveIn = false) {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.leaveTimer);
    this.settled = null;
    this.markWrong = new Set();   // gates shown as wrong, after FAILS_BEFORE_MARKS failed Provas
    this.li = li;
    this.c = COMPILED[li];
    const lv = this.level;
    const s = this.sort;
    s.current = lv.id;
    const saved = s.boards[lv.id];
    this.board = saved && saved.length === this.c.gates.length ? saved.slice() : new Array(this.c.gates.length).fill(null);
    this.training = trainingBatch(lv, li + 1);
    // what each truck's symbol shows in this level (built from the items that go in)
    this.specs = Object.fromEntries(lv.trucks.map((id) => [id, truckSpec(id, lv.items)]));
    this.batch = this.training;
    this.mode = 'train';
    this.run = null;
    this.perfectKey = null;
    this.phase = 'edit';
    this.overlay = null;
    this.closeCard();
    this.app.save();
    this.el.levelNo.textContent = `${li + 1}/${LEVELS.length}`;
    this.el.title.textContent = lvTitle(lv);
    this.el.story.textContent = lvStory(lv);
    this.render();
    this.updateUI();
    this.el.scroll.scrollTop = 0;
    if (driveIn) this.el.svg.querySelectorAll('.s-tg').forEach((g) => g.classList.add('drive-in'));
  }

  boardKey() { return this.board.join('|'); }

  setGate(g, qid, hinted = false) {
    this.board[g] = qid;
    this.markWrong.delete(g);   // don't tell whether the new question is right
    const s = this.sort;
    s.boards[this.level.id] = this.board.slice();
    const h = new Set(s.hinted[this.level.id] || []);
    if (hinted) h.add(g); else h.delete(g);
    s.hinted[this.level.id] = [...h];
    this.app.save();
    this.settled = null;
    if (this.phase !== 'edit') this.backToTraining();
    else { this.run = null; this.render(); }
    this.updateUI();
  }

  backToTraining() {
    this.settled = null;
    this.mode = 'train';
    this.batch = this.training;
    this.run = null;
    this.phase = 'edit';
    this.overlay = null;
    this.render();
  }

  // ------------------------------------------------------------ bottom bar
  // Buttons: "Prova l'albero" (run the training batch through the tree, as often as you like) and
  // "Avanti": enabled once a run sorts everything right. The test batch is checked at that moment
  // (no replay of the animation), the coins are paid, and "Avanti" sends the trucks off.
  updateUI() {
    if (this.li < 0) return;
    const st = this.statusOf(this.li);
    const full = this.board.every((q) => q);
    const busy = this.phase === 'run' || this.phase === 'leaving';
    const T = this.el.tryBtn, D = this.el.deliver, R = this.el.result;
    this.el.caption.innerHTML = tr(
      `<b>Lotto di addestramento</b> <em>(training)</em>: ${this.batch.length} pezzi. Sotto ognuno, la sua etichetta <em>(label)</em>: il camion giusto.`,
      `<b>Training batch</b>: ${this.batch.length} items. Under each item is its <em>label</em> (the right truck).`,
    );
    T.textContent = tr('Prova l\'albero', 'Test the tree');
    D.textContent = this.li + 1 < LEVELS.length ? tr('Avanti', 'Next') : tr('Fine', 'Finish');
    T.disabled = busy || !full || !st.playable;
    D.disabled = this.phase === 'leaving' || !this.settled || !st.playable;
    D.classList.toggle('ready', !D.disabled);

    if (!st.playable) {
      const names = st.missing.map((id) => `${svg40(questionArt(SENSOR_BY_ID[id].q), 20)} <b>${sensorName(id)}</b>`).join(', ');
      R.innerHTML = st.open
        ? `<div class="s-msg">${tr(`Per questo livello serve: ${names}. Lo trovi nel negozio.`, `This level requires: ${names}. Find it in the shop.`)}</div><button class="btn" id="s-go-shop">${tr('Vai al negozio', 'Open shop')}</button>`
        : `<div class="s-msg">${svg40(ICON.lock, 18)} ${tr(`Prima risolvi il livello ${this.li}.`, `Solve level ${this.li} first.`)}</div>`;
      const b = R.querySelector('#s-go-shop');
      if (b) b.addEventListener('click', () => this.app.openShop());
      return;
    }
    if (this.phase === 'leaving') { R.innerHTML = `<div class="s-msg">${tr('I camion partono…', 'Trucks departing…')}</div>`; return; }
    if (this.settled) {
      const t = this.settled;
      R.innerHTML = accLine(this.run, tr('Addestramento', 'Training')) +
        `<div class="s-msg">${tr(`Test su ${t.total} pezzi nuovi, mai visti: <b>${t.right}/${t.total}</b> giusti.`, `Unseen test (${t.total} new items): <b>${t.right}/${t.total}</b> right.`)} ` +
        `<b class="s-pay">+${t.coins} ${coinSvg(16)}</b></div>`;
      return;
    }
    if (this.phase === 'run') { R.innerHTML = `<div class="s-msg">${tr('L\'albero smista…', 'Sorting harvest…')}</div>`; return; }
    if (this.phase === 'result' && this.run) {
      const r = this.run;
      const wrong = r.total - r.right;
      R.innerHTML = accLine(r, tr('Addestramento', 'Training')) +
        `<div class="s-msg">${tr(
          `${wrong} ${wrong === 1 ? 'pezzo è finito' : 'pezzi sono finiti'} nel camion sbagliato: toccali (cerchio rosso) per vedere la strada.`,
          `${wrong} ${wrong === 1 ? 'item went' : 'items went'} to the wrong truck: tap red-circled items to trace their path.`,
        )}` +
        (this.markWrong.size ? ` <b>${marksLine()}</b>` : '') + '</div>';
      return;
    }
    const empty = this.board.filter((q) => !q).length;
    R.innerHTML = `<div class="s-msg">${empty
      ? tr(
        `Tocca i cancelli <b>?</b> e scegli una domanda (${empty} ${empty === 1 ? 'cancello vuoto' : 'cancelli vuoti'}).`,
        `Tap the <b>?</b> gates to pick a question (${empty} empty ${empty === 1 ? 'gate' : 'gates'}).`,
      )
      : tr('Pronto: prova l\'albero sul lotto di addestramento.', 'Ready: test your tree on the training batch.')}</div>`;
  }

  onTry() {
    if (this.phase === 'run' || this.phase === 'leaving') return;
    this.closeCard();
    this.startRun();
  }

  // A perfect run: check the test batch (new items of the same kinds) at once and pay.
  // Called when the last item of a perfect run has left the hopper, or at the end of the run.
  settle() {
    if (this.settled || !this.run || this.run.right !== this.run.total) return;
    const lv = this.level;
    const test = runBatch(this.c, this.board, testBatch(lv));
    const first = !this.sort.solved.includes(lv.id);
    const coins = first ? Math.round(CONFIG.SORT.pay(this.li + 1) * test.accuracy) : (test.accuracy === 1 ? CONFIG.SORT.REPLAY_PAY : 0);
    this.settled = { right: test.right, total: test.total, coins };
    delete this.sort.fails[lv.id];   // solved: the count of failed tries starts over
    this.markWrong = new Set();
    this.app.onDeliver({ levelIdx: this.li, coins, first: first && test.accuracy === 1 });
    this.updateUI();
  }

  // "Avanti": the loaded trucks drive off, then the next level comes in. Works while the last
  // items are still sliding: they are put into their trucks at once.
  onDeliverBtn() {
    if (!this.settled || this.phase === 'leaving') return;
    if (this.phase === 'run') this.finishRunNow(true);
    this.closeCard();
    this.phase = 'leaving';
    this.updateUI();
    const W = this.geo.W;
    this.el.svg.querySelectorAll('.s-tg').forEach((g, k) => {
      const to = `translateX(${W + 90}px)`;
      if (g.animate) {
        g.animate([{ transform: 'translateX(0px)' }, { transform: 'translateX(-10px)', offset: 0.15 }, { transform: to }],
          { duration: CONFIG.SORT.DRIVE_OFF_MS, delay: k * 70, easing: 'ease-in', fill: 'forwards' });
      } else g.style.transform = to;
    });
    const sc = this.el.scroll;
    sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' });
    clearTimeout(this.leaveTimer);
    this.leaveTimer = setTimeout(() => {
      if (this.li + 1 < LEVELS.length) this.load(this.li + 1, true);
      else {
        this.load(this.li, true);
        this.app.toast(tr('Hai finito tutti i livelli dello smistamento. Bravissimi!', 'You completed all Sorting levels. Well done!'), 3500);
        this.openLevels();
      }
    }, CONFIG.SORT.DRIVE_OFF_MS + 70 * this.level.trucks.length + 100);
  }

  // ------------------------------------------------------------ SVG
  render() {
    if (!spritesReady() && !this.waitSprites) { this.waitSprites = true; onSpritesReady(() => this.render()); }
    if (this.li < 0) return;
    const W = Math.max(280, Math.floor(this.el.scroll.clientWidth || 360));
    const lv = this.level, c = this.c, items = this.batch;
    const tags = this.mode === 'train';
    const ROOF_H = 74;
    const g = {};
    g.W = W;
    g.roofY = ROOF_H;
    const cellH = tags ? 60 : 42;
    const perRow = Math.max(4, Math.floor((W - 34) / CELL_W));
    const rows = Math.ceil(items.length / perRow);
    const gridW = Math.min(items.length, perRow) * CELL_W;
    const gx0 = (W - gridW) / 2;
    g.hopTop = ROOF_H + 14;
    g.hopH = rows * cellH + 8;
    g.hop = items.map((_, i) => ({ x: gx0 + (i % perRow) * CELL_W + CELL_W / 2, y: g.hopTop + 6 + Math.floor(i / perRow) * cellH + 17 }));
    g.funnelTop = g.hopTop + g.hopH;
    g.funnelBot = g.funnelTop + 24;
    g.treeTop = g.funnelBot + 36;
    layoutTree(c, W, { top: g.treeTop, rowH: ROW_H, pad: 14 });
    g.pipesTop = g.treeTop + treeDepth(c.root) * ROW_H + 12;
    g.pipeEnd = g.pipesTop + MANIFOLD;
    // trucks
    const T = lv.trucks.length;
    const slotW = (W - 12) / T;
    const truckAt = Object.fromEntries(lv.trucks.map((id, k) => [id, 6 + (k + 0.5) * slotW]));
    const ta = truckArt('', slotW);
    const perPile = Math.max(2, Math.floor((ta.bedW - 4) / PILE));
    const counts = {};
    if (this.run) for (const r of this.run.results) counts[r.truck] = (counts[r.truck] || 0) + 1;
    else for (const it of items) counts[it.label] = (counts[it.label] || 0) + 1;
    const pileRows = Math.max(1, ...Object.values(counts).map((n) => Math.ceil(n / perPile)));
    g.pileH = pileRows * (PILE - 1) + 10;
    g.bedTop = g.pipeEnd + g.pileH;
    g.H = g.bedTop + 68;
    g.truckAt = truckAt; g.slotW = slotW; g.perPile = perPile; g.bedX = ta.bedX; g.bedW = ta.bedW;
    // pipe end points: leaves sharing a truck get side-by-side inlets
    const byTruck = {};
    for (const leaf of c.leaves) (byTruck[leaf.truck] ||= []).push(leaf);
    for (const [tid, ls] of Object.entries(byTruck)) {
      ls.forEach((leaf, k) => { leaf.tx = truckAt[tid] + (k - (ls.length - 1) / 2) * 9; });
    }
    this.geo = g;

    const hinted = new Set(this.sort.hinted[lv.id] || []);
    const marked = this.phase === 'run' ? new Set() : this.markWrong;
    const roadY = g.bedTop + 16;

    let s = '<defs id="s-defs">';
    for (const q of QUESTIONS) s += symbolHTML(`q-${q.id}`, questionArt(q.id), 40);
    for (const id of lv.trucks) s += symbolHTML(`tr-${id}`, truckSpecArt(this.specs[id]), 28);
    s += symbolHTML('ic-yes', ICON.yes, 16) + symbolHTML('ic-no', ICON.noRed, 16) + symbolHTML('ic-hint', ICON.hint, 18);
    s += '</defs>';

    // 1. Sorting House cross-section backdrop + outdoor sky & roof deck above!
    s += renderSortingHouseBG(W, ROOF_H, roadY, this.li);

    // 2. Central roof intake hopper pot feeding into the training hopper inside the house
    const rx = c.root.x;
    const potX = W / 2;
    s += `<path d="M${potX - 30} ${ROOF_H - 12}H${potX + 30}L${potX + 20} ${ROOF_H + 14}H${potX - 20}Z" fill="#7D8F99" stroke="${P.ink}" stroke-width="2" stroke-linejoin="round"/>` +
      `<rect x="${potX - 33}" y="${ROOF_H - 16}" width="66" height="5.5" rx="2" fill="#A2B3BD" stroke="${P.ink}" stroke-width="1.8"/>` +
      `<ellipse cx="${potX}" cy="${ROOF_H - 13.5}" rx="26" ry="2.2" fill="#2A3942"/>`;
    // Animated roof harvesting robots/drones live in this group!
    s += '<g id="s-roof-crew"></g>';

    // 3. Training batch hopper and funnel inside the house
    s += `<rect x="14" y="${g.hopTop}" width="${W - 28}" height="${g.hopH}" rx="10" fill="#FBF5E6" stroke="#B6996A" stroke-width="2.2"/>`;
    s += `<path d="M24 ${g.funnelTop}H${W - 24}L${rx + 14} ${g.funnelBot}H${rx - 14}Z" fill="#DFC89B" stroke="${P.soil}" stroke-opacity=".55" stroke-width="1.6"/>`;
    s += `<rect x="${rx - 8}" y="${g.funnelBot}" width="16" height="${g.treeTop - GS - g.funnelBot}" fill="#C7B284" stroke="${P.soil}" stroke-opacity=".5"/>`;

    // 4. Pipes (under the tree edges)
    s += '<g class="s-pipes">';
    for (const leaf of c.leaves) {
      const d = pipePath(leaf, g);
      s += `<path d="${d}" fill="none" stroke="${P.soil}" stroke-width="11" stroke-linecap="round" opacity=".85"/><path d="${d}" fill="none" stroke="${PIPE_COLOUR[leaf.truck] || METAL}" stroke-width="7" stroke-linecap="round"/>` +
        `<path d="${d}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".35" transform="translate(-1.6 0)"/>`;
    }
    s += '</g>';

    // 5. Branches with the no/yes markers
    s += '<g class="s-edges">';
    for (const gate of c.gates) {
      for (const side of ['no', 'yes']) {
        const ch = gate[side];
        const x0 = gate.x + (side === 'yes' ? 13 : -13), y0 = gate.y + GS;
        const x1 = ch.x, y1 = ch.kind === 'gate' ? ch.y - GS : ch.y - 8;
        s += `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="${P.soil}" stroke-width="10" stroke-linecap="round" opacity=".85"/>` +
          `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="${METAL}" stroke-width="6" stroke-linecap="round"/>` +
          `<path d="M${x0 - 1.4} ${y0}L${x1 - 1.4} ${y1}" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".45"/>`;
        const mx = x0 + (x1 - x0) * 0.42, my = y0 + (y1 - y0) * 0.42;
        s += `<circle cx="${mx}" cy="${my}" r="9.5" fill="${P.cream}" stroke="${side === 'yes' ? P.olive : P.tomato}" stroke-width="2"/>` +
          `<use href="#ic-${side}" x="${mx - 6.5}" y="${my - 6.5}" width="13" height="13"/>`;
      }
    }
    s += '</g>';

    // 6. Leaves (pipe mouths)
    for (const leaf of c.leaves) {
      s += `<path d="M${leaf.x - 12} ${leaf.y - 9}H${leaf.x + 12}L${leaf.x + 6} ${leaf.y + 2}H${leaf.x - 6}Z" fill="${PIPE_COLOUR[leaf.truck] || METAL}" stroke="${P.soil}" stroke-width="1.8" stroke-linejoin="round"/>`;
    }

    // 7. Gates (with crisp 40x40 HD vector question icons!)
    for (const gate of c.gates) {
      const q = this.board[gate.idx];
      const cls = ['s-gate', q ? 'filled' : 'empty'];
      if (marked.has(gate.idx)) cls.push('wrong-q');
      s += `<g class="${cls.join(' ')}" data-g="${gate.idx}" transform="translate(${gate.x} ${gate.y})" role="button" aria-label="${tr('Cancello', 'Gate')} ${gate.idx + 1}${q ? ': ' + esc(qText(q)) : tr(', vuoto', ', empty')}">` +
        `<rect x="-29" y="-29" width="58" height="58" fill="transparent"/>` +
        `<rect class="box" x="${-GS}" y="${-GS}" width="${2 * GS}" height="${2 * GS}" rx="8"/>` +
        (q ? `<use href="#q-${q}" x="-20" y="-20" width="40" height="40"/>` : '<text class="qmark" y="9" text-anchor="middle">?</text>') +
        (hinted.has(gate.idx) && q ? '<use href="#ic-hint" x="12" y="-33" width="18" height="18"/>' : '') +
        `<g class="f-yes"><circle cx="${GS + 5}" cy="${-GS + 2}" r="11" fill="${P.cream}" stroke="${P.olive}" stroke-width="2"/><use href="#ic-yes" x="${GS - 3}" y="${-GS - 6}" width="16" height="16"/></g>` +
        `<g class="f-no"><circle cx="${-GS - 5}" cy="${-GS + 2}" r="11" fill="${P.cream}" stroke="${P.tomato}" stroke-width="2"/><use href="#ic-no" x="${-GS - 13}" y="${-GS - 6}" width="16" height="16"/></g>` +
        '</g>';
    }

    // 8. Road under the loading bay where the HD trucks wait to be filled
    s += `<defs><pattern id="s-road" patternUnits="userSpaceOnUse" width="48" height="48"><image href="assets/ui/road.png" width="48" height="48" style="image-rendering:pixelated"/></pattern></defs>` +
      `<rect x="0" y="${roadY}" width="${W}" height="${g.H - roadY}" fill="url(#s-road)"/>` +
      `<rect x="0" y="${roadY}" width="${W}" height="3" fill="#2c3639"/><rect x="0" y="${roadY + 3}" width="${W}" height="1.5" fill="#7d8b92"/>` +
      `<path d="M0 ${g.H - 6}H${W}" stroke="#e8dfc8" stroke-width="3" stroke-dasharray="15 12"/>`;

    // 9. HD Trucks with large crisp vector logos!
    for (const id of lv.trucks) {
      const x = truckAt[id];
      const t = truckArt(truckSpecArt(this.specs[id]), slotW);
      const tw = -2 * t.bedX + 2;
      const tsvg = t.pixel ? t.svg : pxImageSVG(t.svg, t.bedX - 1, -1, tw, t.height + 2, `${t.bedX - 1} -1 ${tw} ${t.height + 2}`);
      s += `<g class="s-tg" data-tg="${id}"><g class="s-truck" data-truck="${id}" transform="translate(${x} ${g.bedTop})" aria-label="${esc(truckName(id))}">${tsvg}</g><g class="s-tp" data-tp="${id}"></g></g>`;
    }
    s += '<g id="s-overlay"></g><g id="s-hopper"></g><g id="s-movers"></g>';
    this.el.svg.setAttribute('viewBox', `0 0 ${W} ${g.H}`);
    this.el.svg.setAttribute('width', W);
    this.el.svg.setAttribute('height', g.H);
    this.el.svg.innerHTML = s;
    const defs = this.el.svg.querySelector('#s-defs');
    ensureItemSymbols(defs, items);

    // hopper items
    let h = '';
    items.forEach((it, i) => {
      const p = g.hop[i];
      const res = this.run && this.run.results[i];
      const gone = this.phase === 'run' && res && this.spawned && this.spawned[i];
      h += `<g class="s-item${gone ? ' gone' : ''}" data-i="${i}" transform="translate(${p.x} ${p.y})">` +
        `<rect x="${-CELL_W / 2}" y="-19" width="${CELL_W}" height="${cellH - 2}" fill="transparent"/>` +
        `<circle class="ring" r="17" fill="none" stroke="${P.tomato}" stroke-width="3"/>` +
        `<use href="#${itemSymbolId(it)}" x="-15" y="-15" width="30" height="30"/>` +
        (tags ? `<rect x="-13" y="17" width="26" height="20" rx="5" fill="#fff" stroke="${P.soil}" stroke-opacity=".55" stroke-width="1.3"/><use href="#tr-${it.label}" x="-9" y="18" width="18" height="18"/>` : '') +
        '</g>';
    });
    this.el.svg.querySelector('#s-hopper').innerHTML = h;
    // truck piles (from the last run)
    if (this.run && this.run.results.every((r) => r.slot !== undefined)) this.renderPiles(this.phase === 'run');
    if (this.overlay != null) this.drawOverlay(this.overlay);
    this.drawRoofCrew(performance.now() / 1000);
    this.startRoofAnim();
  }

  drawRoofCrew(sec) {
    const layer = this.el.svg && this.el.svg.querySelector('#s-roof-crew');
    if (!layer || !this.geo) return;
    const W = this.geo.W, roofY = this.geo.roofY;
    const potX = W / 2;
    const mode = this.phase === 'run'
      ? 'watch'
      : (this.settled || this.phase === 'leaving')
        ? 'celebrate'
        : (this.phase === 'result' && this.run && this.run.right < this.run.total)
          ? 'puzzled'
          : 'harvest';
    layer.innerHTML = buildRoofCrewSVG(W, roofY, potX, this.li, mode, sec);
  }

  renderPiles(hidden) {
    const p = {};
    this.run.results.forEach((r, i) => {
      const pos = this.slotPos(r.truck, r.slot);
      p[r.truck] = (p[r.truck] || '') + `<g class="s-pile${hidden ? ' hidden' : ''}${!r.ok && this.phase !== 'run' ? ' wrong' : ''}" data-p="${i}" transform="translate(${pos.x} ${pos.y})">` +
        '<rect x="-9" y="-9" width="18" height="18" fill="transparent"/>' +
        `<circle class="ring" r="${PILE / 2 + 1}" fill="none" stroke="${P.tomato}" stroke-width="2.5"/>` +
        `<use href="#${itemSymbolId(r.item)}" x="${-PILE / 2}" y="${-PILE / 2}" width="${PILE}" height="${PILE}"/></g>`;
    });
    for (const tp of this.el.svg.querySelectorAll('.s-tp')) tp.innerHTML = p[tp.dataset.tp] || '';
  }

  slotPos(truck, j) {
    const g = this.geo;
    const col = j % g.perPile, row = Math.floor(j / g.perPile);
    return { x: g.truckAt[truck] + g.bedX + 3 + PILE / 2 + col * PILE, y: g.bedTop - PILE / 2 + 3 - row * (PILE - 1) };
  }

  // Waypoints of an item from the hopper to its truck: [{ x, y, pause?, gate?, ans? }]
  waypoints(i, r, withHopper = true) {
    const g = this.geo, c = this.c;
    const pts = [];
    if (withHopper) pts.push({ x: g.hop[i].x, y: g.hop[i].y });
    pts.push({ x: c.root.x, y: g.funnelBot - 4 });
    for (const step of r.path) {
      const gt = step.gate;
      pts.push({ x: gt.x, y: gt.y - GS });
      pts.push({ x: gt.x, y: gt.y, pause: true, gate: gt.idx, ans: step.ans });
      pts.push({ x: gt.x + (step.ans ? 13 : -13), y: gt.y + GS });
    }
    const leaf = r.leaf;
    pts.push({ x: leaf.x, y: leaf.y - 8 });
    for (const q of pipePoints(leaf, g)) pts.push(q);
    return pts;
  }

  // Timeline: keyframes [{ t, x, y }] and gate events [{ t, gate, ans }], times in ms from start.
  timeline(pts, factor) {
    const cfg = CONFIG.SORT;
    const speed = cfg.SPEED * factor / 1000;
    const pause = cfg.GATE_PAUSE_MS / factor;
    const keys = [{ t: 0, x: pts[0].x, y: pts[0].y }];
    const events = [];
    let t = 0;
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1], b = pts[k];
      t += Math.hypot(b.x - a.x, b.y - a.y) / speed;
      keys.push({ t, x: b.x, y: b.y });
      if (b.pause) {
        events.push({ t, gate: b.gate, ans: b.ans, dur: pause + 60 });
        t += pause;
        keys.push({ t, x: b.x, y: b.y });
      }
    }
    return { keys, events, dur: t };
  }

  // ------------------------------------------------------------ runs
  startRun() {
    this.mode = 'train';
    this.batch = this.training;
    this.settled = null;
    this.overlay = null;
    const run = runBatch(this.c, this.board, this.batch);
    this.run = run;
    this.phase = 'run';
    this.spawned = [];
    this.render();   // layout for this batch (pile space)
    const fast = this.sort.fast ? CONFIG.SORT.FAST_FACTOR : 1;
    const spawnGap = CONFIG.SORT.SPAWN_MS / fast;
    // timelines up to the pipe end, then slots in arrival order per truck
    const tls = run.results.map((r, i) => {
      const tl = this.timeline(this.waypoints(i, r), fast);
      return { i, r, tl, start: i * spawnGap };
    });
    const arrivals = {};
    for (const x of [...tls].sort((a, b) => (a.start + a.tl.dur) - (b.start + b.tl.dur))) {
      const n = arrivals[x.r.truck] || 0;
      arrivals[x.r.truck] = n + 1;
      x.r.slot = n;
    }
    for (const x of tls) {
      const last = x.tl.keys[x.tl.keys.length - 1];
      const pos = this.slotPos(x.r.truck, x.r.slot);
      const d = Math.hypot(pos.x - last.x, pos.y - last.y) / (CONFIG.SORT.SPEED * fast / 1000);
      x.tl.keys.push({ t: last.t + d, x: pos.x, y: pos.y });
      x.tl.dur = last.t + d;
    }
    this.renderPiles(true);
    this.movers = tls.map((x) => ({ ...x, el: null, ev: 0, done: false }));
    this.flashes = [];
    this.t0 = performance.now();
    this.follow = true;   // until the player scrolls by hand
    this.updateUI();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this.loop);
  }

  frame(now) {
    if (this.phase !== 'run' && !this.replay) return;
    if (this.replay) { this.replayFrame(now); return; }
    const t = now - this.t0;
    const layer = this.el.svg.querySelector('#s-movers');
    let active = 0, maxY = 0, left = 0, waiting = 0;
    for (const m of this.movers) {
      if (m.done) continue;
      left++;
      const lt = t - m.start;
      if (lt < 0) { waiting++; continue; }
      if (!m.el) {
        m.el = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        m.el.setAttribute('href', `#${itemSymbolId(m.r.item)}`);
        m.el.setAttribute('width', 24); m.el.setAttribute('height', 24);
        m.el.setAttribute('x', -12); m.el.setAttribute('y', -12);
        layer.appendChild(m.el);
        this.spawned[m.i] = true;
        const hi = this.el.svg.querySelector(`.s-item[data-i="${m.i}"]`);
        if (hi) hi.classList.add('gone');
        m.k = 0;
      }
      while (m.ev < m.tl.events.length && m.tl.events[m.ev].t <= lt) {
        const e = m.tl.events[m.ev++];
        this.flash(e.gate, e.ans, now + e.dur);
      }
      if (lt >= m.tl.dur) {
        m.done = true;
        m.el.remove();
        const pe = this.el.svg.querySelector(`.s-pile[data-p="${m.i}"]`);
        if (pe) pe.classList.remove('hidden');
        continue;
      }
      const pos = posAt(m, lt);
      m.el.setAttribute('transform', `translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)})`);
      active++; maxY = Math.max(maxY, pos.y);
    }
    // a perfect run: once every item has left the hopper, "Avanti" is ready (no need to wait)
    if (waiting === 0 && this.run.right === this.run.total && !this.settled) this.settle();
    // gate flashes
    this.flashes = this.flashes.filter((f) => {
      if (f.until > now) return true;
      const ge = this.el.svg.querySelector(`.s-gate[data-g="${f.gate}"]`);
      if (ge && !this.flashes.some((o) => o !== f && o.gate === f.gate && o.until > now)) ge.classList.remove('lit-yes', 'lit-no');
      return false;
    });
    // Auto-scroll: follow the lowest item down, then stay at the bottom with the trucks.
    // Only ever downwards; stops for good if the player scrolls by hand.
    if (this.follow && active) {
      const sc = this.el.scroll;
      const bottom = sc.scrollHeight - sc.clientHeight;
      const target = Math.min(bottom, maxY - sc.clientHeight * 0.55);
      if (target > sc.scrollTop + 0.5) sc.scrollTop = Math.min(bottom, sc.scrollTop + Math.max(1, (target - sc.scrollTop) * 0.12));
    }
    if (left === 0) { this.endRun(); return; }
    this.raf = requestAnimationFrame(this.loop);
  }

  flash(gate, ans, until) {
    const ge = this.el.svg.querySelector(`.s-gate[data-g="${gate}"]`);
    if (!ge) return;
    ge.classList.remove('lit-yes', 'lit-no');
    ge.classList.add(ans ? 'lit-yes' : 'lit-no');
    this.flashes.push({ gate, until });
  }

  finishRunNow() {
    if (this.phase !== 'run') return;
    for (const m of this.movers) m.done = true;
    this.endRun(true);
  }

  endRun(silent) {
    const run = this.run;
    this.movers = [];
    this.phase = 'result';
    if (run.right === run.total) this.settle();
    else this.countFail();
    this.render();
    this.updateUI();
    if (!silent && this.follow) {
      const sc = this.el.scroll;
      if (sc.scrollHeight - sc.clientHeight > sc.scrollTop) sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' });
    }
    this.follow = false;
  }

  // A failed Prova. From the FAILS_BEFORE_MARKS-th failure on this level, the gates whose question
  // differs from the level's one correct tree (and empty gates) are marked in red.
  countFail() {
    const id = this.level.id;
    const n = (this.sort.fails[id] || 0) + 1;
    this.sort.fails[id] = n;
    this.app.save();
    if (n < FAILS_BEFORE_MARKS) return;
    this.markWrong = new Set(wrongGates(this.c, this.board));
    if (n === FAILS_BEFORE_MARKS) this.app.toast(marksLine(), 4200);
  }

  // ------------------------------------------------------------ taps
  onSvgClick(e) {
    if (this.app.overlayOpen()) return;
    const gateEl = e.target.closest('[data-g]');
    if (this.phase === 'leaving') return;
    if (gateEl) {
      if (this.phase === 'run') return;
      if (!this.statusOf(this.li).playable) { this.app.toast(tr('Per questo livello serve un sensore del negozio.', 'This level needs a sensor from the shop.')); return; }
      this.openPalette(Number(gateEl.dataset.g));
      return;
    }
    const itemEl = e.target.closest('[data-i]') || e.target.closest('[data-p]');
    if (itemEl) {
      const i = Number(itemEl.dataset.i ?? itemEl.dataset.p);
      if (this.phase === 'run') return;
      this.showItem(i);
    }
  }

  showItem(i) {
    const it = this.batch[i];
    const res = this.run && this.phase !== 'run' ? this.run.results[i] : null;
    const sensors = this.sort.sensors;
    const allOpen = Boolean(this.app.unlockAllLevels?.());
    let feats = '';
    for (const q of QUESTIONS) {
      const known = questionUnlocked(q.id, sensors) || allOpen;
      const ans = q.f(it);
      if (known && q.group === 'colore' && !ans) continue;   // only the item's own colour
      if (known && q.group === 'tipo' && !ans && it.t !== 'lumaca' && it.t !== 'coccinella') continue;
      const qt = qText(q.id);
      feats += `<span class="s-feat${known ? '' : ' unknown'}" title="${esc(qt)}" aria-label="${esc(qt)} ${known ? (ans ? tr('sì', 'yes') : 'no') : tr('non misurato', 'not measured')}">` +
        svg40(questionArt(q.id), 30) + (known ? (ans ? yesSvg(15) : noSvg(15)) : svg40(ICON.lock, 15)) + '</span>';
    }
    const label = true
      ? `<div class="s-label"><span>${tr('Etichetta <em>(label)</em>:', 'Label:')}</span> ${svg40(truckSpecArt(this.specs[it.label]), 30, 'lbl')}` +
        (res && !res.ok ? ` <span class="s-wrong">${tr('finito qui:', 'landed here:')} ${svg40(truckSpecArt(this.specs[res.truck]), 30, 'lbl')}</span>` : '') + '</div>'
      : '';
    this.el.card.innerHTML =
      `<button class="btn icon s-card-x" data-close aria-label="${tr('Chiudi', 'Close')}">` + svg40(ICON.no, 22) + '</button>' +
      `<div class="s-card-top">${svg40(itemArt(it), 56)}<div><div class="s-card-title">${tr('Caratteristiche <em>(features)</em>', 'Features')}</div><div class="s-feats">${feats}</div></div></div>` + label +
      (res && !res.ok ? `<div class="s-msg">${this.sort.lente ? tr('La lente ripercorre la sua strada, piano piano.', 'The magnifying glass replays its path step by step.') : tr('In rosso la sua strada nell\'albero.', 'Its path through the tree is shown in red.')}</div>` : '');
    this.el.card.style.bottom = `${this.root.querySelector('.s-bottom').offsetHeight + 6}px`;
    this.el.card.hidden = false;
    if (res && !res.ok) {
      this.overlay = i;
      this.drawOverlay(i);
      if (this.sort.lente) this.startReplay(i);
    } else {
      this.overlay = null;
      this.drawOverlay(null);
    }
  }

  closeCard() {
    if (this.el.card) this.el.card.hidden = true;
    if (this.overlay != null) { this.overlay = null; this.drawOverlay(null); }
    this.stopReplay();
  }

  drawOverlay(i) {
    const layer = this.el.svg.querySelector('#s-overlay');
    if (!layer) return;
    if (i == null || !this.run) { layer.innerHTML = ''; return; }
    const r = this.run.results[i];
    const pts = this.waypoints(i, r, false);
    const d = 'M' + pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L');
    const g = this.geo;
    const tx = g.truckAt[r.item.label];
    layer.innerHTML =
      `<path d="${d}" fill="none" stroke="${P.tomato}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 8" opacity=".9"/>` +
      `<rect x="${tx - g.slotW / 2 + 3}" y="${g.pipeEnd - 4}" width="${g.slotW - 6}" height="${g.bedTop - g.pipeEnd + 46}" rx="10" fill="none" stroke="${P.olive}" stroke-width="3" stroke-dasharray="6 4"/>`;
  }

  startReplay(i) {
    this.stopReplay();
    const r = this.run.results[i];
    const tl = this.timeline(this.waypoints(i, r), CONFIG.SORT.REPLAY_FACTOR);
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    el.setAttribute('href', `#${itemSymbolId(r.item)}`);
    el.setAttribute('width', 28); el.setAttribute('height', 28); el.setAttribute('x', -14); el.setAttribute('y', -14);
    this.el.svg.querySelector('#s-movers').appendChild(el);
    this.flashes = [];
    this.replay = { el, tl, ev: 0, t0: performance.now() + 250, k: 0 };
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this.loop);
  }

  stopReplay() {
    if (!this.replay) return;
    this.replay.el.remove();
    this.replay = null;
    for (const ge of this.el.svg.querySelectorAll('.s-gate')) ge.classList.remove('lit-yes', 'lit-no');
  }

  replayFrame(now) {
    const R = this.replay;
    const lt = Math.max(0, now - R.t0);
    while (R.ev < R.tl.events.length && R.tl.events[R.ev].t <= lt) {
      const e = R.tl.events[R.ev++];
      this.flash(e.gate, e.ans, now + e.dur);
    }
    this.flashes = this.flashes.filter((f) => {
      if (f.until > now) return true;
      const ge = this.el.svg.querySelector(`.s-gate[data-g="${f.gate}"]`);
      if (ge) ge.classList.remove('lit-yes', 'lit-no');
      return false;
    });
    if (lt >= R.tl.dur + 600) { this.stopReplay(); return; }
    const pos = posAt({ tl: R.tl, k: R.k }, Math.min(lt, R.tl.dur), R);
    R.el.setAttribute('transform', `translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)})`);
    this.raf = requestAnimationFrame(this.loop);
  }

  // ------------------------------------------------------------ question palette
  openPalette(gi) {
    const s = this.sort;
    const cur = this.board[gi];
    const allOpen = Boolean(this.app.unlockAllLevels?.());
    this.app.openSheet(tr('Che cosa chiede il cancello?', 'What should this gate ask?'), (body) => {
      const st = this.app.getState();
      let html = `<p class="sheet-note">${tr(
        `Scegli una domanda. ${yesSvg(15)} sì: il pezzo va a destra. ${noRedSvg(15)} no: va a sinistra.`,
        `Pick a question. ${yesSvg(15)} yes sends it right; ${noRedSvg(15)} no sends it left.`,
      )}</p><div class="s-palette">`;
      const locked = [];
      for (const q of QUESTIONS) {
        if (!questionUnlocked(q.id, s.sensors) && !allOpen) { locked.push(q); continue; }
        const qt = qText(q.id);
        html += `<button class="btn s-q${cur === q.id ? ' on' : ''}" data-q="${q.id}" title="${esc(qt)}" aria-label="${esc(qt)}">${svg40(questionArt(q.id), 50)}</button>`;
      }
      html += '</div>';
      if (locked.length) {
        html += `<p class="sheet-note s-locked">${tr('Altre domande, con i sensori del negozio:', 'More questions via shop sensors:')} ${locked.map((q) => svg40(questionArt(q.id), 26, 'dim')).join(' ')}</p>`;
      }
      const hinted = (s.hinted[this.level.id] || []).includes(gi) && cur === this.c.gates[gi].q;
      const cost = hintCost(s, CONFIG);
      const hintLabel = s.hints > 0
        ? tr(`Suggerimento <em>(hint)</em> · ne hai ${s.hints}`, `Hint · ${s.hints} left`)
        : tr(`Suggerimento <em>(hint)</em> · ${cost} ${coinSvg(16)}`, `Hint · ${cost} ${coinSvg(16)}`);
      html += '<div class="s-pal-actions">' +
        `<button class="btn" id="s-clear" ${cur ? '' : 'disabled'}>${svg40(ICON.clear, 22)} ${tr('Svuota', 'Clear')}</button>` +
        `<button class="btn" id="s-hint" ${hinted || (s.hints === 0 && st.coins < cost) ? 'disabled' : ''}>${svg40(ICON.hint, 22)} ${hintLabel}</button>` +
        '</div>';
      body.innerHTML = html;
      body.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => {
        this.app.closeSheet();
        this.setGate(gi, b.dataset.q, false);
      }));
      body.querySelector('#s-clear').addEventListener('click', () => { this.app.closeSheet(); this.setGate(gi, null); });
      body.querySelector('#s-hint').addEventListener('click', () => {
        const st2 = this.app.getState();
        const c2 = hintCost(s, CONFIG);
        if (s.hints > 0) s.hints -= 1;
        else if (st2.coins >= c2) { st2.coins -= c2; s.hintsBought += 1; this.app.coinsChanged(); }
        else return;
        this.app.closeSheet();
        this.setGate(gi, this.c.gates[gi].q, true);
        this.app.toast(tr('Suggerimento: questa è la domanda giusta per il cancello.', 'Hint: that is the right question for this gate.'));
      });
    });
  }

  // ------------------------------------------------------------ level list
  openLevels() {
    this.app.openSheet(tr('Livelli', 'Levels'), (body) => {
      let html = `<p class="sheet-note">${tr(
        'I livelli si aprono uno dopo l\'altro. Alcuni hanno bisogno di un sensore del negozio.',
        'Levels unlock one by one. Some levels require a sensor from the shop.',
      )}</p><div class="s-levels-grid">`;
      LEVELS.forEach((lv, i) => {
        const st = this.statusOf(i);
        const gates = COMPILED[i].gates.length;
        const badge = st.solved ? svg40(ICON.yes, 20) : !st.open ? svg40(ICON.lock, 20)
          : st.missing.length ? st.missing.map((id) => svg40(questionArt(SENSOR_BY_ID[id].q), 18, 'dim')).join('') + svg40(ICON.lock, 16) : '';
        html += `<button class="btn s-lv${i === this.li ? ' on' : ''}${st.open ? '' : ' closed'}" data-lv="${i}">` +
          `<span class="s-lv-no">${i + 1}</span><span class="s-lv-t">${esc(lvTitle(lv))}</span>` +
          `<span class="s-lv-g">${gates} ${gates === 1 ? tr('cancello', 'gate') : tr('cancelli', 'gates')}</span><span class="s-lv-b">${badge}</span></button>`;
      });
      body.innerHTML = html + '</div>';
      body.querySelectorAll('[data-lv]').forEach((b) => b.addEventListener('click', () => {
        const i = Number(b.dataset.lv);
        const st = this.statusOf(i);
        if (!st.open) { this.app.toast(tr(`Prima risolvi il livello ${i}.`, `Solve level ${i} first.`)); return; }
        this.app.closeSheet();
        if (this.phase === 'run') this.finishRunNow();
        this.load(i);
      }));
    });
  }
}

// ------------------------------------------------------------ sorting house & roof harvesters
const SKY_THEMES = [
  { top: '#7EB8D8', bot: '#D2E9F2', hill: '#7EA96B', hill2: '#5E8A55', wall: '#B8543D', roof: '#9E422E', inner: '#F2EAD9', beam: '#9E744B', night: false },
  { top: '#68AFD1', bot: '#C9E6EB', hill: '#75A362', hill2: '#55824E', wall: '#C46C45', roof: '#A65232', inner: '#F3ECD9', beam: '#A3794E', night: false },
  { top: '#83A8C9', bot: '#F2DFBC', hill: '#8CA35D', hill2: '#6A8046', wall: '#B85E42', roof: '#94442C', inner: '#F2E7D3', beam: '#946B43', night: false },
  { top: '#6A75A3', bot: '#F2BD96', hill: '#787382', hill2: '#58556B', wall: '#A64D42', roof: '#823630', inner: '#EFE2CF', beam: '#8A5F3D', night: false },
  { top: '#272A4D', bot: '#5C5B8C', hill: '#3D4866', hill2: '#2C344D', wall: '#78464E', roof: '#5C313A', inner: '#EAE2D5', beam: '#785842', night: true },
];

function renderSortingHouseBG(W, roofY, roadY, li) {
  const th = SKY_THEMES[Math.min(SKY_THEMES.length - 1, Math.floor(li / 3))];
  const gid = `s-sky-${li}`;
  let out =
    `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0%" stop-color="${th.top}"/><stop offset="100%" stop-color="${th.bot}"/></linearGradient></defs>` +
    // Outdoor sky behind the roof deck
    `<rect x="0" y="0" width="${W}" height="${roofY + 4}" fill="url(#${gid})"/>`;
  if (th.night) {
    for (let i = 0; i < 16; i++) {
      const sx = ((i * 53 + 17) % (W - 16)) + 8;
      const sy = ((i * 29 + 7) % (roofY - 26)) + 5;
      out += `<circle cx="${sx}" cy="${sy}" r="${i % 3 === 0 ? 1.4 : 0.9}" fill="#FFF5C4" opacity=".85"/>`;
    }
    out += `<circle cx="${W - 28}" cy="16" r="7" fill="#FAF0C2"/><circle cx="${W - 25}" cy="14" r="6" fill="${th.top}"/>`;
  } else {
    // Soft sun & clouds
    out += `<circle cx="${W - 30}" cy="16" r="8" fill="#FFF3B8" opacity=".92"/>` +
      `<g fill="#fff" opacity=".7"><ellipse cx="52" cy="18" rx="18" ry="5.5"/><ellipse cx="64" cy="16" rx="12" ry="4.5"/><ellipse cx="${W - 86}" cy="22" rx="16" ry="5"/></g>`;
  }
  // Distant rolling harvest hills behind the sorting house roof
  out += `<path d="M0 ${roofY}Q${W * 0.25} ${roofY - 22} ${W * 0.52} ${roofY - 8}T${W} ${roofY - 14}V${roofY + 2}H0Z" fill="${th.hill}" opacity=".75"/>` +
    `<path d="M0 ${roofY}Q${W * 0.35} ${roofY - 10} ${W * 0.72} ${roofY - 18}T${W} ${roofY - 6}V${roofY + 2}H0Z" fill="${th.hill2}" opacity=".85"/>`;

  // House interior cross-section (the decision tree lives inside this cozy sorting barn!)
  const inH = Math.max(40, roadY - roofY);
  out +=
    `<rect x="0" y="${roofY}" width="${W}" height="${inH}" fill="${th.inner}"/>` +
    // Subtle warm wood-plank interior texture lines
    `<g stroke="#DFD2B8" stroke-width="1" opacity=".55">` +
    Array.from({ length: Math.floor(inH / 26) }, (_, k) => `<line x1="10" y1="${roofY + 18 + k * 26}" x2="${W - 10}" y2="${roofY + 18 + k * 26}"/>`).join('') +
    '</g>' +
    // Cozy interior barn windows showing the sunny sky/hills outside
    `<g opacity=".85">` +
      `<rect x="20" y="${roofY + 96}" width="26" height="32" rx="4" fill="${th.bot}" stroke="${th.beam}" stroke-width="2.5"/>` +
      `<line x1="33" y1="${roofY + 96}" x2="33" y2="${roofY + 128}" stroke="${th.beam}" stroke-width="1.6"/>` +
      `<line x1="20" y1="${roofY + 112}" x2="46" y2="${roofY + 112}" stroke="${th.beam}" stroke-width="1.6"/>` +
      `<rect x="${W - 46}" y="${roofY + 96}" width="26" height="32" rx="4" fill="${th.bot}" stroke="${th.beam}" stroke-width="2.5"/>` +
      `<line x1="${W - 33}" y1="${roofY + 96}" x2="${W - 33}" y2="${roofY + 128}" stroke="${th.beam}" stroke-width="1.6"/>` +
      `<line x1="${W - 46}" y1="${roofY + 112}" x2="${W - 20}" y2="${roofY + 112}" stroke="${th.beam}" stroke-width="1.6"/>` +
    '</g>' +
    // Left & right structural barn walls + timber support posts
    `<rect x="0" y="${roofY}" width="10" height="${inH}" fill="${th.wall}" stroke="${P.ink}" stroke-width="1.8"/>` +
    `<rect x="${W - 10}" y="${roofY}" width="10" height="${inH}" fill="${th.wall}" stroke="${P.ink}" stroke-width="1.8"/>` +
    `<rect x="10" y="${roofY + 6}" width="5" height="${inH - 6}" fill="${th.beam}"/>` +
    `<rect x="${W - 15}" y="${roofY + 6}" width="5" height="${inH - 6}" fill="${th.beam}"/>` +
    // Roof terrace deck + eaves beam (robots drive along y = roofY!)
    `<rect x="0" y="${roofY - 3}" width="${W}" height="10" fill="${th.roof}" stroke="${P.ink}" stroke-width="2"/>` +
    `<rect x="0" y="${roofY - 3}" width="${W}" height="3" fill="#D48B6E" opacity=".55"/>` +
    // Safety handrail posts along outer roof edges
    `<g stroke="${P.ink}" stroke-width="1.5" opacity=".55">` +
    `<line x1="6" y1="${roofY - 12}" x2="6" y2="${roofY - 3}"/><line x1="36" y1="${roofY - 12}" x2="36" y2="${roofY - 3}"/>` +
    `<line x1="0" y1="${roofY - 11}" x2="40" y2="${roofY - 11}"/>` +
    `<line x1="${W - 6}" y1="${roofY - 12}" x2="${W - 6}" y2="${roofY - 3}"/><line x1="${W - 36}" y1="${roofY - 12}" x2="${W - 36}" y2="${roofY - 3}"/>` +
    `<line x1="${W - 40}" y1="${roofY - 11}" x2="${W}" y2="${roofY - 11}"/></g>` +
    // Lower loading-bay masonry arch strip right above the road
    `<rect x="10" y="${roadY - 10}" width="${W - 20}" height="10" fill="#B5A68E" stroke="${P.ink}" stroke-width="1.5"/>`;
  return out;
}

// Mystery closed harvest containers (crate, lidded wicker basket, covered box, harvest pod) — you can't see what's inside!
function mysteryCargoSVG(kind) {
  if (kind === 'basket') {
    return '<path d="M-8 -8H8L6.5 0H-6.5Z" fill="#C99652" stroke="#22313A" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<line x1="-6" y1="-4" x2="6" y2="-4" stroke="#8C5E2A" stroke-width="1"/>' +
      '<path d="M-9 -8Q0 -13 9 -8Z" fill="#B57E3B" stroke="#22313A" stroke-width="1.3"/>';
  }
  if (kind === 'pod') {
    return '<rect x="-8" y="-10" width="16" height="10" rx="3.5" fill="#DCE8ED" stroke="#22313A" stroke-width="1.3"/>' +
      '<rect x="-6" y="-7" width="12" height="2.5" rx="1" fill="#52C4D9"/>';
  }
  if (kind === 'box') {
    return '<rect x="-9" y="-9" width="18" height="9" rx="1.5" fill="#9D7748" stroke="#22313A" stroke-width="1.3"/>' +
      '<path d="M-10 -9Q0 -13 10 -9Z" fill="#5E9C6A" stroke="#22313A" stroke-width="1.2"/>';
  }
  // Closed wooden harvest crate with nailed lid
  return '<rect x="-8.5" y="-9.5" width="17" height="9.5" rx="1" fill="#C9975B" stroke="#22313A" stroke-width="1.3"/>' +
    '<line x1="-8" y1="-5" x2="8" y2="-5" stroke="#7A5229" stroke-width="1.1"/>' +
    '<line x1="-3" y1="-9" x2="-3" y2="0" stroke="#7A5229" stroke-width="1"/>' +
    '<line x1="3" y1="-9" x2="3" y2="0" stroke="#7A5229" stroke-width="1"/>' +
    '<rect x="-9.5" y="-11.5" width="19" height="2.5" rx=".8" fill="#DFB47A" stroke="#22313A" stroke-width="1.2"/>';
}

function harvesterBotSVG(type, dir, hasCargo, cargoKind, lookDown, celebrate, t) {
  const bob = celebrate ? -Math.abs(Math.sin(t * 10)) * 7 : 0;
  const eyeY = lookDown ? 2.4 : 0;
  const eyeX = lookDown ? 0 : 1.5;
  const armWave = celebrate ? Math.sin(t * 14) * 5 : 0;
  let body = '';

  if (type === 'drone') {
    const hover = Math.sin(t * 5) * 2.5 + bob;
    const rotorW = 9 + Math.sin(t * 36) * 2.5;
    body =
      `<g transform="translate(0 ${hover.toFixed(1)})">` +
      `<line x1="-12" y1="-6" x2="12" y2="-6" stroke="#22313A" stroke-width="2"/>` +
      `<line x1="${(-12 - rotorW / 2).toFixed(1)}" y1="-10" x2="${(-12 + rotorW / 2).toFixed(1)}" y2="-10" stroke="#4D7E94" stroke-width="2.2" stroke-linecap="round"/>` +
      `<line x1="${(12 - rotorW / 2).toFixed(1)}" y1="-10" x2="${(12 + rotorW / 2).toFixed(1)}" y2="-10" stroke="#4D7E94" stroke-width="2.2" stroke-linecap="round"/>` +
      `<rect x="-10" y="-6" width="20" height="10" rx="4" fill="#F2F7F9" stroke="#22313A" stroke-width="1.6"/>` +
      `<rect x="-6" y="-4" width="12" height="6" rx="2" fill="#2A3942"/>` +
      `<circle cx="${(-2 + eyeX).toFixed(1)}" cy="${(-1 + eyeY).toFixed(1)}" r="1.4" fill="${celebrate ? '#F5CA63' : '#74E8F5'}"/>` +
      `<circle cx="${(2.5 + eyeX).toFixed(1)}" cy="${(-1 + eyeY).toFixed(1)}" r="1.4" fill="${celebrate ? '#F5CA63' : '#74E8F5'}"/>` +
      (hasCargo ? `<line x1="-4" y1="4" x2="-4" y2="9" stroke="#22313A" stroke-width="1.3"/><line x1="4" y1="4" x2="4" y2="9" stroke="#22313A" stroke-width="1.3"/><g transform="translate(0 18)">${mysteryCargoSVG(cargoKind)}</g>` : '') +
      '</g>';
  } else if (type === 'tractor') {
    body =
      `<g transform="translate(0 ${bob.toFixed(1)})">` +
      `<rect x="-13" y="-13" width="24" height="10" rx="2.5" fill="#D9502B" stroke="#22313A" stroke-width="1.6"/>` +
      `<rect x="-11" y="-21" width="11" height="9" rx="2" fill="#E87D5E" stroke="#22313A" stroke-width="1.5"/>` +
      `<rect x="-9" y="-19" width="7" height="5" rx="1" fill="#2A3942"/>` +
      `<circle cx="${(-6 + eyeX * 0.7).toFixed(1)}" cy="${(-16.5 + eyeY * 0.6).toFixed(1)}" r="1.2" fill="${celebrate ? '#F5CA63' : '#8CF0FF'}"/>` +
      `<circle cx="${(-3.5 + eyeX * 0.7).toFixed(1)}" cy="${(-16.5 + eyeY * 0.6).toFixed(1)}" r="1.2" fill="${celebrate ? '#F5CA63' : '#8CF0FF'}"/>` +
      `<rect x="-14" y="-4" width="27" height="5" rx="2.5" fill="#2C3639"/>` +
      `<circle cx="-9" cy="-1.5" r="2" fill="#B8C4CA"/><circle cx="0" cy="-1.5" r="2" fill="#B8C4CA"/><circle cx="9" cy="-1.5" r="2" fill="#B8C4CA"/>` +
      (hasCargo ? `<g transform="translate(5 -13)">${mysteryCargoSVG(cargoKind)}</g>` : '') +
      '</g>';
  } else {
    // Wheeled / futuristic farm rover robot
    const col = type === 'future' ? '#56B8CF' : '#E8B84B';
    body =
      `<g transform="translate(0 ${bob.toFixed(1)})">` +
      `<line x1="0" y1="-23" x2="0" y2="-28" stroke="#22313A" stroke-width="1.6"/>` +
      `<circle cx="0" cy="-29" r="2" fill="${celebrate ? '#F5CA63' : '#E05A47'}"/>` +
      `<rect x="-11" y="-16" width="22" height="12" rx="3" fill="${col}" stroke="#22313A" stroke-width="1.6"/>` +
      `<rect x="-8" y="-23" width="16" height="8.5" rx="2.5" fill="#EAF1F4" stroke="#22313A" stroke-width="1.5"/>` +
      `<rect x="-6" y="-21" width="12" height="5" rx="1.5" fill="#22313A"/>` +
      `<circle cx="${(-2.4 + eyeX).toFixed(1)}" cy="${(-18.6 + eyeY * 0.65).toFixed(1)}" r="1.4" fill="${celebrate ? '#F5CA63' : '#74E8F5'}"/>` +
      `<circle cx="${(2.4 + eyeX).toFixed(1)}" cy="${(-18.6 + eyeY * 0.65).toFixed(1)}" r="1.4" fill="${celebrate ? '#F5CA63' : '#74E8F5'}"/>` +
      // Robot arms (hold cargo, or wave up in celebration!)
      (celebrate
        ? `<path d="M-11 -12L-17 ${(-20 + armWave).toFixed(1)}M11 -12L17 ${(-20 - armWave).toFixed(1)}" stroke="#22313A" stroke-width="2.2" stroke-linecap="round"/>`
        : `<path d="M10 -11L16 -13" stroke="#22313A" stroke-width="2" stroke-linecap="round"/>`) +
      `<circle cx="-6.5" cy="-2.5" r="3.5" fill="#22313A"/><circle cx="-6.5" cy="-2.5" r="1.3" fill="#FBF7EF"/>` +
      `<circle cx="6.5" cy="-2.5" r="3.5" fill="#22313A"/><circle cx="6.5" cy="-2.5" r="1.3" fill="#FBF7EF"/>` +
      (hasCargo ? `<g transform="translate(15 -10)">${mysteryCargoSVG(cargoKind)}</g>` : '') +
      '</g>';
  }
  const flip = dir < 0 ? 'scale(-1 1)' : '';
  return `<g transform="${flip}">${body}</g>`;
}

function buildRoofCrewSVG(W, roofY, potX, li, mode, sec) {
  const crewSet = li % 5;
  const crew = crewSet === 0
    ? [{ side: -1, type: 'rover', cargo: 'crate', phase: 0.0 }, { side: 1, type: 'rover', cargo: 'box', phase: 0.48 }]
    : crewSet === 1
      ? [{ side: -1, type: 'drone', cargo: 'basket', phase: 0.1 }, { side: 1, type: 'drone', cargo: 'basket', phase: 0.58 }]
      : crewSet === 2
        ? [{ side: -1, type: 'tractor', cargo: 'box', phase: 0.05 }, { side: 1, type: 'rover', cargo: 'crate', phase: 0.52 }]
        : crewSet === 3
          ? [{ side: -1, type: 'rover', cargo: 'crate', phase: 0.0 }, { side: 1, type: 'drone', cargo: 'basket', phase: 0.45 }]
          : [{ side: -1, type: 'future', cargo: 'pod', phase: 0.08 }, { side: 1, type: 'drone', cargo: 'pod', phase: 0.54 }];

  let out = '';
  for (const bot of crew) {
    const isDrone = bot.type === 'drone';
    const baseY = isDrone ? roofY - 34 : roofY - 3;
    const stopX = potX + bot.side * 45;
    const edgeX = bot.side < 0 ? -24 : W + 24;

    if (mode === 'watch' || mode === 'celebrate' || mode === 'puzzled') {
      const lookDir = -bot.side; // face inward toward the hopper & look down at the tree
      out += `<g transform="translate(${stopX.toFixed(1)} ${baseY.toFixed(1)})">` +
        harvesterBotSVG(bot.type, lookDir, false, bot.cargo, mode === 'watch' || mode === 'puzzled', mode === 'celebrate', sec + bot.phase * 6) +
        '</g>';
      if (mode === 'puzzled') {
        out += `<g transform="translate(${(stopX + bot.side * 4).toFixed(1)} ${(baseY - (isDrone ? 16 : 36)).toFixed(1)})">` +
          `<circle r="7.5" fill="#FBF7EF" stroke="#22313A" stroke-width="1.4"/>` +
          `<text y="3.5" text-anchor="middle" font-family="Chakra Petch,sans-serif" font-weight="700" font-size="11" fill="#D9502B">?</text></g>`;
      }
      continue;
    }

    // Normal harvest cycle: bring closed crate/basket -> dump into central pot -> drive/fly away empty-handed!
    const cycle = ((sec * 0.16) + bot.phase) % 1;
    let x, dir, hasCargo, dropP = -1;
    if (cycle < 0.42) {
      const u = cycle / 0.42;
      x = edgeX + (stopX - edgeX) * u;
      dir = -bot.side;
      hasCargo = true;
    } else if (cycle < 0.56) {
      x = stopX;
      dir = -bot.side;
      hasCargo = cycle < 0.47;
      dropP = (cycle - 0.44) / 0.12;
    } else {
      const u = (cycle - 0.56) / 0.44;
      x = stopX + (edgeX - stopX) * u;
      dir = bot.side;   // turned around, leaving empty-handed!
      hasCargo = false;
    }
    out += `<g transform="translate(${x.toFixed(1)} ${baseY.toFixed(1)})">` +
      harvesterBotSVG(bot.type, dir, hasCargo, bot.cargo, false, false, sec) +
      '</g>';
    // Mystery tumble/sparkle falling into the central intake pot during dump phase
    if (dropP >= 0 && dropP <= 1) {
      const dx = stopX + (potX - stopX) * dropP;
      const dy = (isDrone ? baseY + 14 : baseY - 12) + ((roofY - 13) - (isDrone ? baseY + 14 : baseY - 12)) * dropP - Math.sin(dropP * Math.PI) * 10;
      out += `<g transform="translate(${dx.toFixed(1)} ${dy.toFixed(1)}) scale(${(0.75 - dropP * 0.3).toFixed(2)})">${mysteryCargoSVG(bot.cargo)}</g>`;
    }
  }

  // Celebration stars & colorful confetti above the roof when the tree works!
  if (mode === 'celebrate') {
    const colors = ['#F5CA63', '#5F9C6A', '#E07A63', '#5E909B', '#FFF5C4'];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + sec * 1.4;
      const rad = 16 + ((sec * 24 + i * 9) % 34);
      const cx = potX + Math.cos(a) * rad * 1.6;
      const cy = roofY - 26 - Math.abs(Math.sin(a)) * rad * 0.75;
      out += `<rect x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" width="4" height="4" rx="1" fill="${colors[i % colors.length]}" stroke="#22313A" stroke-width=".6" transform="rotate(${((sec * 180 + i * 40) % 360).toFixed(0)} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`;
    }
  }
  return out;
}

// ------------------------------------------------------------ helpers
function accLine(r, what) {
  const pct = Math.round((100 * r.right) / Math.max(1, r.total));
  return `<div class="s-acc"><span><b>${what}</b> · ${tr('accuratezza <em>(accuracy)</em>', 'accuracy')}: <b>${r.right}/${r.total}</b> ${tr('giusti', 'right')}</span>` +
    `<span class="s-accbar"><span style="width:${pct}%" class="${pct === 100 ? 'full' : ''}"></span></span></div>`;
}

function pipePath(leaf, g) {
  const x = leaf.x, tx = leaf.tx;
  const y1 = g.pipesTop, y2 = g.pipeEnd;
  return `M${x} ${leaf.y}V${y1}C${x} ${y1 + MANIFOLD * 0.62} ${tx} ${y2 - MANIFOLD * 0.62} ${tx} ${y2}`;
}

function pipePoints(leaf, g) {
  const x = leaf.x, tx = leaf.tx;
  const y1 = g.pipesTop, y2 = g.pipeEnd;
  const pts = [{ x, y: y1 }];
  const c1 = { x, y: y1 + MANIFOLD * 0.62 }, c2 = { x: tx, y: y2 - MANIFOLD * 0.62 };
  for (let k = 1; k <= 12; k++) {
    const t = k / 12, u = 1 - t;
    pts.push({
      x: u * u * u * x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * tx,
      y: u * u * u * y1 + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * y2,
    });
  }
  return pts;
}

// Position on a timeline at local time lt (keeps a moving index in m.k / store.k).
function posAt(m, lt, store = m) {
  const keys = m.tl.keys;
  let k = store.k || 0;
  while (k < keys.length - 2 && keys[k + 1].t <= lt) k++;
  store.k = k;
  const a = keys[k], b = keys[k + 1] || a;
  const f = b.t > a.t ? Math.min(1, Math.max(0, (lt - a.t) / (b.t - a.t))) : 1;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

export { accLine };
