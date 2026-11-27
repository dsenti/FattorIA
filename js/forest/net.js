// Il bosco — Opzione 3: "Il cervello dei funghi" (Visual Perceptron & 2-Layer Neural Network,
// 9 levels). Wire positive/negative integer weights (-3..+3) and threshold (soglia) from mushroom
// clues into an output neuron (levels 1-5, with optional 1-step automatic perceptron learning!)
// or a 2-neuron hidden layer (levels 6-9, solving non-linear rules including XOR!).
// Uses "soglia (threshold)" to match the FATE-AI course terminology.
import { CONFIG } from '../config.js';
import { fitPixelCanvas } from '../pixel.js';
import { withPixels, spriteImgHTML } from '../weighing/sprites.js';

export const NET_HELP =
  '<h2>Il bosco · Opzione 3: Il cervello dei funghi</h2>' +
  '<p>Costruisci una piccola <b>rete neurale</b> <em>(neural network)</em> che guarda gli indizi di un fungo e decide se è <b>porcino</b> o <b>velenoso</b>.</p>' +
  '<p>Ogni filo ha un <b>peso</b> (verde positivo, rosso negativo). Il neurone somma i pesi degli indizi presenti: se raggiunge la <b>soglia</b> <em>(threshold)</em> si accende!</p>' +
  '<p>Tocca un fungo del campione per vedere i segnali correre sui fili. Nei livelli 1–5 puoi anche usare <b>Impara 1 passo</b>; dal livello 6 hai 2 neuroni nascosti per regole più furbe!</p>';

export const CLUES = {
  cap: { id: 'cap', label: 'Cappello bruno', short: 'Capp.' },
  stem: { id: 'stem', label: 'Gambo spesso', short: 'Gambo' },
  spots: { id: 'spots', label: 'Macchie bianche', short: 'Macchie' },
  smell: { id: 'smell', label: 'Buon odore', short: 'Odore' },
};

// Mushroom example: binary vector over level's clues, plus true class `good` (boolean)
function allCombos(clueIds, ruleFn) {
  const out = [];
  const n = clueIds.length;
  for (let mask = 0; mask < (1 << n); mask++) {
    const x = {};
    clueIds.forEach((id, i) => { x[id] = (mask >> i) & 1; });
    out.push({ id: mask, x, good: !!ruleFn(x) });
  }
  return out;
}

export const NET_LEVELS = [
  {
    id: 'n_uno', title: 'Un solo indizio', hidden: 0, clues: ['smell', 'cap'],
    hint: 'Qui conta solo il Buon odore: metti peso +1 su Odore e soglia 1.',
    rule: (x) => x.smell === 1,
    sol: { w: [1, 0], thr: 1 },
  },
  {
    id: 'n_and', title: 'Due indizi insieme', hidden: 0, clues: ['cap', 'stem'],
    hint: 'Serve SIA Cappello bruno SIA Gambo spesso (regola E): peso +1 ciascuno e soglia 2!',
    rule: (x) => x.cap === 1 && x.stem === 1,
    sol: { w: [1, 1], thr: 2 },
  },
  {
    id: 'n_neg', title: 'Indizio contrario', hidden: 0, clues: ['cap', 'spots'],
    hint: 'Le macchie bianche indicano veleno! Usa un peso NEGATIVO su Macchie.',
    rule: (x) => x.cap === 1 && x.spots === 0,
    sol: { w: [1, -2], thr: 1 },
  },
  {
    id: 'n_tre', title: 'Almeno due su tre', hidden: 0, clues: ['cap', 'stem', 'smell'],
    hint: 'È buono se ha almeno 2 dei 3 indizi positivi!',
    rule: (x) => (x.cap + x.stem + x.smell) >= 2,
    sol: { w: [1, 1, 1], thr: 2 },
  },
  {
    id: 'n_quattro', title: 'Quattro indizi', hidden: 0, clues: ['cap', 'stem', 'spots', 'smell'],
    hint: 'Macchie bianche = sempre veleno! Senza macchie, bastano 2 buoni indizi. Prova anche Impara 1 passo!',
    rule: (x) => x.spots === 0 && (x.cap + x.stem + x.smell) >= 2,
    sol: { w: [1, 1, -3, 1], thr: 2 },
  },
  {
    id: 'n_or_and', title: 'Due neuroni nascosti', hidden: 2, clues: ['cap', 'stem', 'smell'],
    hint: 'Buono se (Cappello E Gambo) OPPURE (solo Odore senza Cappello)! Usa Neurone A e Neurone B.',
    rule: (x) => (x.cap && x.stem) || (!x.cap && x.smell),
    sol: { h: [{ w: [1, 1, 0], thr: 2 }, { w: [-2, 0, 1], thr: 1 }], o: { w: [1, 1], thr: 1 } },
  },
  {
    id: 'n_specie', title: 'Due specie buone', hidden: 2, clues: ['cap', 'stem', 'spots', 'smell'],
    hint: 'Specie A: Cappello + Gambo (senza macchie). Specie B: Buon odore + Macchie (gambo sottile)!',
    rule: (x) => (x.cap && x.stem && !x.spots) || (x.smell && x.spots && !x.stem),
    sol: { h: [{ w: [1, 1, -2, 0], thr: 2 }, { w: [0, -2, 1, 1], thr: 2 }], o: { w: [1, 1], thr: 1 } },
  },
  {
    id: 'n_xor', title: 'Il paradosso XOR', hidden: 2, clues: ['cap', 'stem'],
    hint: 'Classico XOR: buono se ha Cappello OPPURE Gambo, ma NON entrambi! Un solo neurone non può: due sì!',
    rule: (x) => (x.cap ^ x.stem) === 1,
    sol: { h: [{ w: [1, -2], thr: 1 }, { w: [-2, 1], thr: 1 }], o: { w: [1, 1], thr: 1 } },
  },
  {
    id: 'n_esperto', title: 'Rete del cercatore', hidden: 2, clues: ['cap', 'stem', 'spots', 'smell'],
    hint: 'Sfida finale: buono se (Cappello XOR Gambo) E Buon odore, sempre senza Macchie!',
    rule: (x) => ((x.cap ^ x.stem) === 1) && x.smell === 1 && x.spots === 0,
    sol: { h: [{ w: [1, -2, -3, 1], thr: 2 }, { w: [-2, 1, -3, 1], thr: 2 }], o: { w: [1, 1], thr: 1 } },
  },
];

// ------------------------------------------------------------------ Pure Neural Network model
export function makeNetState(lv) {
  const n = lv.clues.length;
  if (lv.hidden === 0) return { hidden: 0, w: Array(n).fill(0), thr: 1 };
  return {
    hidden: 2,
    h: [
      { w: Array(n).fill(0), thr: 1 },
      { w: Array(n).fill(0), thr: 1 },
    ],
    o: { w: [1, 1], thr: 1 },
  };
}

export function forwardNet(lv, net, x) {
  const vec = lv.clues.map((id) => x[id] || 0);
  if (net.hidden === 0) {
    const sum = vec.reduce((t, v, i) => t + v * net.w[i], 0);
    const out = sum >= net.thr ? 1 : 0;
    return { vec, hSums: [], hOut: [], sum, out, good: out === 1 };
  }
  const hSums = net.h.map((hn) => vec.reduce((t, v, i) => t + v * hn.w[i], 0));
  const hOut = hSums.map((s, idx) => (s >= net.h[idx].thr ? 1 : 0));
  const sum = hOut.reduce((t, v, i) => t + v * net.o.w[i], 0);
  const out = sum >= net.o.thr ? 1 : 0;
  return { vec, hSums, hOut, sum, out, good: out === 1 };
}

export function levelExamples(lv) {
  return allCombos(lv.clues, lv.rule);
}

export function evaluateNet(lv, net) {
  const items = levelExamples(lv);
  let right = 0;
  const rows = items.map((it) => {
    const f = forwardNet(lv, net, it.x);
    const ok = f.good === it.good;
    if (ok) right += 1;
    return { item: it, fwd: f, ok };
  });
  const acc = items.length ? right / items.length : 1;
  const pass = acc === 1;
  const stars = pass ? 3 : 0;
  return { right, total: items.length, acc, pass, stars, rows };
}

// One step of integer Perceptron learning on the first misclassified example (levels 1-5).
const clampW = (v) => Math.max(-3, Math.min(3, v));
const clampT = (v) => Math.max(-4, Math.min(4, v));

export function perceptronStep(lv, net) {
  if (net.hidden !== 0) return { changed: false };
  const items = levelExamples(lv);
  for (const it of items) {
    const f = forwardNet(lv, net, it.x);
    if (f.good === it.good) continue;
    const err = (it.good ? 1 : 0) - f.out; // +1 or -1
    lv.clues.forEach((cid, i) => {
      if (it.x[cid]) net.w[i] = clampW(net.w[i] + err);
    });
    net.thr = clampT(net.thr - err);
    return { changed: true, itemId: it.id, err };
  }
  return { changed: false };
}

// ------------------------------------------------------------------ Interactive Controller
export class NetGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
  }

  get levels() { return NET_LEVELS; }
  get st() { return this.host.optState('net'); }

  load(i) {
    this.li = i;
    this.lv = NET_LEVELS[i];
    this.net = makeNetState(this.lv);
    this.examples = levelExamples(this.lv);
    this.selIdx = 0;
    this.editNode = this.lv.hidden ? 'h0' : 'out';
    this.testRes = null;
    this.render();
  }

  nudgeWeight(idx, delta) {
    this.testRes = null;
    if (this.lv.hidden === 0) this.net.w[idx] = clampW(this.net.w[idx] + delta);
    else if (this.editNode === 'h0') this.net.h[0].w[idx] = clampW(this.net.h[0].w[idx] + delta);
    else if (this.editNode === 'h1') this.net.h[1].w[idx] = clampW(this.net.h[1].w[idx] + delta);
    else this.net.o.w[idx] = clampW(this.net.o.w[idx] + delta);
    this.render();
  }

  nudgeThr(delta) {
    this.testRes = null;
    if (this.lv.hidden === 0) this.net.thr = clampT(this.net.thr + delta);
    else if (this.editNode === 'h0') this.net.h[0].thr = clampT(this.net.h[0].thr + delta);
    else if (this.editNode === 'h1') this.net.h[1].thr = clampT(this.net.h[1].thr + delta);
    else this.net.o.thr = clampT(this.net.o.thr + delta);
    this.render();
  }

  learnStep() {
    const r = perceptronStep(this.lv, this.net);
    if (r.changed) {
      const idx = this.examples.findIndex((e) => e.id === r.itemId);
      if (idx >= 0) this.selIdx = idx;
    }
    this.testRes = null;
    this.render();
  }

  runTest() {
    const res = evaluateNet(this.lv, this.net);
    this.testRes = res;
    if (res.pass) {
      const replay = this.st.passed.includes(this.lv.id);
      const coins = Math.round(10 * (replay ? CONFIG.FOREST.REPLAY_FACTOR : 1));
      this.host.recordPass('net', this.lv.id, 3, coins);
      res.coins = coins;
    } else {
      const firstWrong = res.rows.findIndex((r) => !r.ok);
      if (firstWrong >= 0) this.selIdx = firstWrong;
    }
    this.render();
  }

  draw() {
    if (!this.canvas || !this.lv) return;
    const { ctx, W, H } = fitPixelCanvas(this.canvas);
    ctx.clearRect(0, 0, W, H);
    const cur = this.examples[this.selIdx] || this.examples[0];
    const fwd = forwardNet(this.lv, this.net, cur.x);
    const nIn = this.lv.clues.length;

    const inPos = this.lv.clues.map((_, i) => ({
      x: W * 0.17,
      y: H * (0.2 + (nIn === 1 ? 0.3 : (i / (nIn - 1)) * 0.62)),
    }));
    const hPos = this.lv.hidden ? [
      { x: W * 0.52, y: H * 0.3 },
      { x: W * 0.52, y: H * 0.72 },
    ] : [];
    const outPos = { x: W * (this.lv.hidden ? 0.85 : 0.78), y: H * 0.51 };

    const drawWire = (a, b, wVal, active) => {
      withPixels(ctx, (k) => {
        const ax = a.x * k, ay = a.y * k, bx = b.x * k, by = b.y * k;
        const len = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay)));
        const col = wVal === 0 ? '#9aa6ac' : wVal > 0 ? (active ? '#3f7a52' : '#8fc28a') : (active ? '#b85a47' : '#e8a290');
        const thick = wVal === 0 ? 1 : Math.min(4, Math.abs(wVal) + (active ? 1 : 0));
        ctx.fillStyle = col;
        for (let t = 0; t <= len; t++) {
          if (wVal === 0 && t % 4 >= 2) continue;
          const x = Math.round(ax + (bx - ax) * t / len);
          const y = Math.round(ay + (by - ay) * t / len);
          ctx.fillRect(x - Math.floor(thick / 2), y - Math.floor(thick / 2), thick, thick);
        }
      });
    };

    const drawNode = (p, on, fillOn, borderHi) => {
      withPixels(ctx, (k) => {
        const cx = Math.round(p.x * k), cy = Math.round(p.y * k), r = 13;
        ctx.fillStyle = borderHi ? '#f5ca63' : '#22313a';
        ctx.fillRect(cx - r - 2, cy - r - 2, (r + 2) * 2, (r + 2) * 2);
        ctx.fillStyle = '#22313a';
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        ctx.fillStyle = on ? fillOn : '#efe6d6';
        ctx.fillRect(cx - r + 2, cy - r + 2, (r - 2) * 2, (r - 2) * 2);
      });
    };

    // Wires
    if (this.lv.hidden === 0) {
      inPos.forEach((p, i) => drawWire(p, outPos, this.net.w[i], fwd.vec[i] === 1));
    } else {
      hPos.forEach((hp, hi) => {
        inPos.forEach((p, i) => drawWire(p, hp, this.net.h[hi].w[i], fwd.vec[i] === 1));
        drawWire(hp, outPos, this.net.o.w[hi], fwd.hOut[hi] === 1);
      });
    }

    // Nodes
    inPos.forEach((p, i) => drawNode(p, fwd.vec[i] === 1, '#f5ca63', false));
    hPos.forEach((p, hi) => drawNode(p, fwd.hOut[hi] === 1, '#5e909b', this.editNode === `h${hi}`));
    drawNode(outPos, fwd.good, '#5f9c6a', this.lv.hidden > 0 && this.editNode === 'out');

    // Sharp labels
    ctx.font = '700 11px "Chakra Petch", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    inPos.forEach((p, i) => {
      const cid = this.lv.clues[i];
      ctx.fillStyle = '#22313a';
      ctx.fillText(CLUES[cid].short, p.x, p.y - 4);
      ctx.fillText(fwd.vec[i] ? 'SI' : 'NO', p.x, p.y + 8);
    });
    hPos.forEach((p, hi) => {
      ctx.fillStyle = fwd.hOut[hi] ? '#ffffff' : '#22313a';
      ctx.fillText(hi === 0 ? 'A' : 'B', p.x, p.y - 6);
      ctx.fillText(`${fwd.hSums[hi]}/${this.net.h[hi].thr}`, p.x, p.y + 7);
    });
    ctx.fillStyle = fwd.good ? '#ffffff' : '#22313a';
    const outThr = this.lv.hidden ? this.net.o.thr : this.net.thr;
    ctx.fillText(fwd.good ? 'OK' : 'NO', outPos.x, outPos.y - 6);
    ctx.fillText(`${fwd.sum}/${outThr}`, outPos.x, outPos.y + 7);
  }

  render() {
    const lv = this.lv;
    const live = evaluateNet(lv, this.net);
    const cur = this.examples[this.selIdx] || this.examples[0];
    const fwd = forwardNet(lv, this.net, cur.x);

    // Build editable wire rows for the active neuron
    const isH = lv.hidden > 0;
    const nodeTabs = isH
      ? `<div class="rl-row"><span class="rl-lbl">Modifica</span><div class="rl-pills">` +
        `<button class="btn rl-pill${this.editNode === 'h0' ? ' on' : ''}" data-node="h0">Neurone A</button>` +
        `<button class="btn rl-pill${this.editNode === 'h1' ? ' on' : ''}" data-node="h1">Neurone B</button>` +
        `<button class="btn rl-pill${this.editNode === 'out' ? ' on' : ''}" data-node="out">Uscita</button>` +
        '</div></div>'
      : '';

    const activeWeights = !isH ? this.net.w : this.editNode === 'h0' ? this.net.h[0].w : this.editNode === 'h1' ? this.net.h[1].w : this.net.o.w;
    const activeThr = !isH ? this.net.thr : this.editNode === 'h0' ? this.net.h[0].thr : this.editNode === 'h1' ? this.net.h[1].thr : this.net.o.thr;
    const wireLabels = isH && this.editNode === 'out'
      ? ['Da Neurone A', 'Da Neurone B']
      : lv.clues.map((cid) => CLUES[cid].label);

    const wireRows = wireLabels.map((lbl, idx) => {
      const val = activeWeights[idx];
      const cls = val > 0 ? 'pos' : val < 0 ? 'neg' : '';
      return `<div class="fn-wrow"><span class="fn-wlbl">${lbl}</span>` +
        `<button class="btn fn-step" data-wi="${idx}" data-d="-1">−</button>` +
        `<b class="fn-wval ${cls}">${val > 0 ? `+${val}` : val}</b>` +
        `<button class="btn fn-step" data-wi="${idx}" data-d="1">+</button></div>`;
    }).join('');

    const thrRow =
      `<div class="fn-wrow thr"><span class="fn-wlbl">Soglia (threshold)</span>` +
      `<button class="btn fn-step" data-thr="-1">−</button>` +
      `<b class="fn-wval">${activeThr}</b>` +
      `<button class="btn fn-step" data-thr="1">+</button></div>`;

    // Sample basket strip (tap any mushroom to inspect its signal flow!)
    const basket = live.rows.map((r, idx) => {
      const sp = r.item.good ? 'mdot_good' : 'mdot_bad';
      return `<button class="fn-ex${idx === this.selIdx ? ' sel' : ''} ${r.ok ? 'ok' : 'ko'}" data-ex="${idx}" title="Ispeziona fungo">` +
        `${spriteImgHTML(sp, 18, 16)}<span>${r.ok ? '✓' : '✗'}</span></button>`;
    }).join('');

    const statusHTML = this.testRes && this.testRes.pass
      ? `<div class="o-row"><b>Rete perfetta! ${live.right}/${live.total}</b>` +
        `<span class="o-stars"><span class="o-star on"></span><span class="o-star on"></span><span class="o-star on"></span></span>` +
        `${this.testRes.coins ? `<b class="o-coins">+${this.testRes.coins} ${spriteImgHTML('u_coin', 16, 16)}</b>` : ''}</div>`
      : `<div class="o-hint"><span>Giusti: ${live.right}/${live.total} · Fungo selezionato: ${cur.good ? 'Porcino' : 'Velenoso'} (rete: ${fwd.good ? 'Porcino' : 'Velenoso'})</span>` +
        `<span class="rl-hint-sub">${lv.hint}</span></div>`;

    const canNext = (this.st.passed.includes(lv.id) || this.host.unlockAll) && this.li < NET_LEVELS.length - 1;
    const learnBtn = lv.hidden === 0 ? '<button class="btn olive big" id="fn-learn">Impara 1 passo</button>' : '';

    this.mount.innerHTML =
      `<div class="rl-stage"><div class="rl-head"><b>${lv.title}</b><span>${live.right}/${live.total} giusti</span></div>` +
      `<div class="fn-canvas-wrap"><canvas id="fn-canvas"></canvas></div>` +
      `<div class="fn-basket">${basket}</div>` +
      `<div class="rl-controls fn-controls">${nodeTabs}<div class="fn-wgrid">${wireRows}${thrRow}</div></div></div>` +
      `<div class="s-bottom"><div class="o-result">${statusHTML}</div>` +
      `<div class="s-actions">${learnBtn}` +
      `<button class="btn primary big" id="fn-test">Prova nel bosco</button>` +
      `<button class="btn big" id="fn-next" ${canNext ? '' : 'disabled'}>Avanti</button>` +
      '</div></div>';

    this.canvas = this.mount.querySelector('#fn-canvas');
    this.mount.querySelectorAll('[data-node]').forEach((b) => b.addEventListener('click', () => { this.editNode = b.dataset.node; this.render(); }));
    this.mount.querySelectorAll('[data-wi]').forEach((b) => b.addEventListener('click', () => this.nudgeWeight(Number(b.dataset.wi), Number(b.dataset.d))));
    this.mount.querySelectorAll('[data-thr]').forEach((b) => b.addEventListener('click', () => this.nudgeThr(Number(b.dataset.thr))));
    this.mount.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => { this.selIdx = Number(b.dataset.ex); this.render(); }));
    const lb = this.mount.querySelector('#fn-learn');
    if (lb) lb.addEventListener('click', () => this.learnStep());
    this.mount.querySelector('#fn-test').addEventListener('click', () => this.runTest());
    this.mount.querySelector('#fn-next').addEventListener('click', () => this.host.load(this.li + 1));
    this.draw();
    this.host.updateHeader(this.li, NET_LEVELS.length, `${live.right}/${live.total}`);
  }
}
