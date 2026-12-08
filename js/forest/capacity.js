// Station 7 · Tab 1: Model Capacity & Overfitting Lab (1D Step-Regression Trees & 2D Classification Trees).
// Directly brings "La regressione a scalini" (1 / 3 / 15 splits) to life alongside 2D tree splits!
// Students choose model capacity (number of tree splits) for tasks of varying complexity & noise,
// seeing live Training fit vs unseen Test generalization (Underfitting / Sweet Spot / Overfitting). No emoji.
import { fitPixelCanvas } from '../pixel.js';
import { spriteImgHTML } from '../weighing/sprites.js';
import { tr, isEn } from '../i18n.js';

export function capacityHelpHTML() {
  return tr(
    '<h2>Alberi e capacità · Underfitting & Overfitting</h2>' +
    '<p>Scegli la <b>capacità del modello</b> (quante <b>domande / nodi</b> può fare l\'albero) in base al compito!</p>' +
    '<p><b>Poche domande</b> = modello troppo rigido (<b>underfitting</b>): non cattura la forma vera dei dati.<br>' +
    '<b>Troppe domande</b> = modello troppo complesso (<b>overfitting</b>): memorizza il rumore del training (errore vicino a 0!) ma sbaglia sui <b>dati di test</b> nuovi!</p>' +
    '<p>Osserva i dati di addestramento, scegli la capacità giusta e premi <b>Testa l\'IA</b>!</p>',
    '<h2>Tree Capacity · Underfitting & Overfitting</h2>' +
    '<p>Choose the right <b>model capacity</b> (how many <b>splits / nodes</b> the tree is allowed to make) for each task!</p>' +
    '<p><b>Too few splits</b> = model is too rigid (<b>underfitting</b>): misses the real pattern.<br>' +
    '<b>Too many splits</b> = model is too flexible (<b>overfitting</b>): memorizes training noise (~0 train error!) and fails on unseen <b>test data</b>!</p>' +
    '<p>Inspect the training points, pick the right capacity, and tap <b>Test AI</b>!</p>',
  );
}

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const gauss = (r) => (r() + r() + r() + r() - 2) * 0.85;

// ------------------------------------------------------------------ Real Greedy CART 1D Regression Tree
// Builds a piecewise-constant step function with up to `maxSplits` splits!
export function fitRegTree(train, maxSplits) {
  const mean = (arr) => arr.reduce((s, p) => s + p.y, 0) / Math.max(1, arr.length);
  const sse = (arr) => {
    const m = mean(arr);
    return arr.reduce((s, p) => s + (p.y - m) ** 2, 0);
  };
  const leaves = [{ lo: 0, hi: 1, pts: train.slice(), val: mean(train) }];

  for (let sp = 0; sp < maxSplits; sp++) {
    let bestGain = 1e-6, bestLeafIdx = -1, bestCut = 0, bestL = null, bestR = null;
    leaves.forEach((lf, li) => {
      if (lf.pts.length < 2) return;
      const baseErr = sse(lf.pts);
      const sorted = lf.pts.slice().sort((a, b) => a.x - b.x);
      for (let k = 1; k < sorted.length; k++) {
        if (sorted[k].x - sorted[k - 1].x < 1e-4) continue;
        const cut = (sorted[k - 1].x + sorted[k].x) / 2;
        const L = sorted.slice(0, k), R = sorted.slice(k);
        const gain = baseErr - (sse(L) + sse(R));
        if (gain > bestGain) {
          bestGain = gain; bestLeafIdx = li; bestCut = cut; bestL = L; bestR = R;
        }
      }
    });
    if (bestLeafIdx < 0) break;
    const old = leaves[bestLeafIdx];
    leaves.splice(
      bestLeafIdx, 1,
      { lo: old.lo, hi: bestCut, pts: bestL, val: mean(bestL) },
      { lo: bestCut, hi: old.hi, pts: bestR, val: mean(bestR) },
    );
  }
  const predict = (x) => {
    for (const lf of leaves) if (x <= lf.hi) return lf.val;
    return leaves[leaves.length - 1].val;
  };
  return { leaves, predict };
}

// ------------------------------------------------------------------ Real Greedy CART 2D Classification Tree
export function fitClsTree(train, maxSplits) {
  const gini = (arr) => {
    if (!arr.length) return 0;
    const p = arr.filter((a) => a.c === 1).length / arr.length;
    return 1 - p * p - (1 - p) * (1 - p);
  };
  const maj = (arr) => (arr.filter((a) => a.c === 1).length * 2 >= arr.length ? 1 : 0);
  const leaves = [{ x0: 0, x1: 1, y0: 0, y1: 1, pts: train.slice(), cls: maj(train) }];

  for (let sp = 0; sp < maxSplits; sp++) {
    let bestGain = 1e-5, bestIdx = -1, bestAxis = 'x', bestCut = 0, bestL = null, bestR = null;
    leaves.forEach((lf, li) => {
      if (lf.pts.length < 2) return;
      const base = gini(lf.pts) * lf.pts.length;
      if (base < 1e-6) return;
      for (const ax of ['x', 'y']) {
        const sorted = lf.pts.slice().sort((a, b) => a[ax] - b[ax]);
        for (let k = 1; k < sorted.length; k++) {
          if (sorted[k][ax] - sorted[k - 1][ax] < 1e-4) continue;
          const L = sorted.slice(0, k), R = sorted.slice(k);
          const gain = base - (gini(L) * L.length + gini(R) * R.length);
          if (gain > bestGain) {
            bestGain = gain; bestIdx = li; bestAxis = ax; bestCut = (sorted[k - 1][ax] + sorted[k][ax]) / 2; bestL = L; bestR = R;
          }
        }
      }
    });
    if (bestIdx < 0) break;
    const o = leaves[bestIdx];
    if (bestAxis === 'x') {
      leaves.splice(bestIdx, 1,
        { x0: o.x0, x1: bestCut, y0: o.y0, y1: o.y1, pts: bestL, cls: maj(bestL) },
        { x0: bestCut, x1: o.x1, y0: o.y0, y1: o.y1, pts: bestR, cls: maj(bestR) },
      );
    } else {
      leaves.splice(bestIdx, 1,
        { x0: o.x0, x1: o.x1, y0: o.y0, y1: bestCut, pts: bestL, cls: maj(bestL) },
        { x0: o.x0, x1: o.x1, y0: bestCut, y1: o.y1, pts: bestR, cls: maj(bestR) },
      );
    }
  }
  const predict = (x, y) => {
    for (const lf of leaves) if (x >= lf.x0 && x <= lf.x1 && y >= lf.y0 && y <= lf.y1) return lf.cls;
    return leaves[0].cls;
  };
  return { leaves, predict };
}

// ------------------------------------------------------------------ 10 Progressive Capacity Levels
export const CAPACITY_LEVELS = [
  {
    id: 'cp_mele_scalini', mode: 'reg', options: [1, 3, 7, 15], startCap: 1,
    title: 'Mele a scalini', titleEn: 'Apple Step-Tree',
    xLbl: 'Diametro mela (cm)', xLblEn: 'Apple diameter (cm)', yLbl: 'Peso (g)', yLblEn: 'Weight (g)',
    story: 'Prevedi il peso delle mele dal diametro: 1 domanda è troppo rigida, 15 domande inseguono il rumore!',
    storyEn: 'Predict apple weight from diameter: 1 split underfits, while 15 splits chase noisy dots!',
    gen(r) {
      const fn = (x) => 0.14 + 0.72 * x;
      const mk = (n, noise) => Array.from({ length: n }, (_, i) => {
        const x = 0.05 + (i + 0.2 + r() * 0.6) / n * 0.9;
        return { x, y: Math.max(0.04, Math.min(0.96, fn(x) + gauss(r) * noise)) };
      });
      return { train: mk(24, 0.11), test: mk(40, 0.09) };
    },
  },
  {
    id: 'cp_rumore_alto', mode: 'reg', options: [1, 2, 5, 15], startCap: 15,
    title: 'Sensori rumorosi!', titleEn: 'Noisy Scale!',
    story: 'Questi dati sono molto rumorosi intorno a due soli livelli! Quante domande bastano senza fare overfitting?',
    storyEn: 'Very noisy data around just two true levels! Pick a small capacity so it doesn\'t overfit.',
    gen(r) {
      const fn = (x) => (x < 0.5 ? 0.28 : 0.74);
      const mk = (n, noise) => Array.from({ length: n }, () => {
        const x = 0.04 + r() * 0.92;
        return { x, y: Math.max(0.03, Math.min(0.97, fn(x) + gauss(r) * noise)) };
      });
      return { train: mk(26, 0.16), test: mk(45, 0.12) };
    },
  },
  {
    id: 'cp_curva_sole', mode: 'reg', options: [1, 2, 5, 15], startCap: 1,
    title: 'Sole e raccolto', titleEn: 'Sun & Yield Curve',
    story: 'Troppo poco sole o troppo caldo fanno calare i pomodori (curva ad arco): serve una capacità media!',
    storyEn: 'Too little sun OR too much heat lowers tomato yield (arch curve): medium capacity is needed!',
    gen(r) {
      const fn = (x) => 0.85 - 2.3 * (x - 0.5) ** 2;
      const mk = (n, noise) => Array.from({ length: n }, (_, i) => {
        const x = 0.05 + (i + 0.2 + r() * 0.6) / n * 0.9;
        return { x, y: Math.max(0.04, Math.min(0.96, fn(x) + gauss(r) * noise)) };
      });
      return { train: mk(28, 0.08), test: mk(44, 0.07) };
    },
  },
  {
    id: 'cp_2d_linea', mode: 'cls', options: [1, 3, 8, 16], startCap: 16,
    title: 'Bacche nel bosco', titleEn: 'Forest Berries',
    story: 'Una semplice soglia separa bacche buone e amare, ma ci sono 4 errori nel training! Non usare troppi nodi.',
    storyEn: 'One clean split separates sweet from bitter berries, with 4 noisy training points! Don\'t over-split.',
    gen(r) {
      const mk = (n, flips) => {
        const arr = [];
        for (let i = 0; i < n; i++) {
          const x = 0.05 + r() * 0.9, y = 0.05 + r() * 0.9;
          let c = x > 0.5 ? 1 : 0;
          if (i < flips) c = 1 - c;
          arr.push({ x, y, c });
        }
        return arr;
      };
      return { train: mk(30, 5), test: mk(60, 0) };
    },
  },
  {
    id: 'cp_2d_scacchi', mode: 'cls', options: [1, 2, 4, 16], startCap: 1,
    title: 'Quattro appezzamenti', titleEn: 'Four Farm Plots',
    story: 'I dati puliti formano 4 quadranti a scacchiera! Qui 1 o 2 nodi fanno underfitting: scegli la capacità giusta.',
    storyEn: 'Clean data forms a 4-quadrant checkerboard! Here 1–2 splits underfit: pick the matching capacity.',
    gen(r) {
      const mk = (n, flips) => {
        const arr = [];
        for (let i = 0; i < n; i++) {
          const x = 0.05 + r() * 0.9, y = 0.05 + r() * 0.9;
          let c = ((x < 0.5) === (y < 0.5)) ? 1 : 0;
          if (i < flips) c = 1 - c;
          arr.push({ x, y, c });
        }
        return arr;
      };
      return { train: mk(36, 3), test: mk(64, 0) };
    },
  },
  {
    id: 'cp_onda_pulita', mode: 'reg', options: [1, 3, 8, 18], startCap: 1,
    title: 'Onda delle stagioni', titleEn: 'Seasonal Wave',
    story: 'Tanti dati puliti su un\'onda stagionale: qui serve un albero più capace (8 domande) per seguire salite e discese!',
    storyEn: 'Lots of clean data on a seasonal wave: here you genuinely need higher capacity (8 splits)!',
    gen(r) {
      const fn = (x) => 0.5 + 0.36 * Math.sin(x * Math.PI * 2.2);
      const mk = (n, noise) => Array.from({ length: n }, (_, i) => {
        const x = 0.03 + (i + 0.3 + r() * 0.4) / n * 0.94;
        return { x, y: Math.max(0.04, Math.min(0.96, fn(x) + gauss(r) * noise)) };
      });
      return { train: mk(44, 0.03), test: mk(50, 0.03) };
    },
  },
  {
    id: 'cp_2d_isola', mode: 'cls', options: [1, 2, 5, 16], startCap: 16,
    title: 'L\'isola di funghi', titleEn: 'Mushroom Island',
    story: 'Un\'isola centrale di funghi buoni con 4 intrusi rumorosi attorno: 4–5 tagli la chiudono bene senza memorizzare gli errori!',
    storyEn: 'A central island of good mushrooms with 4 noisy errors around it: ~5 splits close it cleanly without overfitting!',
    gen(r) {
      const mk = (n, flips) => {
        const arr = [];
        for (let i = 0; i < n; i++) {
          const x = 0.05 + r() * 0.9, y = 0.05 + r() * 0.9;
          let c = (x > 0.28 && x < 0.72 && y > 0.28 && y < 0.72) ? 1 : 0;
          if (i < flips) c = 1 - c;
          arr.push({ x, y, c });
        }
        return arr;
      };
      return { train: mk(40, 5), test: mk(64, 0) };
    },
  },
  {
    id: 'cp_pochi_dati', mode: 'reg', options: [1, 2, 5, 12], startCap: 12,
    title: 'Pochi dati in archivio!', titleEn: 'Tiny Training Set!',
    story: 'Hai solo 12 punti di addestramento e sono rumorosi! Con pochi dati, un albero grande fa subito overfitting.',
    storyEn: 'Only 12 noisy training points! With little data, a complex tree overfits immediately.',
    gen(r) {
      const fn = (x) => 0.22 + 0.56 * x;
      const mk = (n, noise) => Array.from({ length: n }, (_, i) => {
        const x = 0.06 + (i + 0.15 + r() * 0.7) / n * 0.88;
        return { x, y: Math.max(0.04, Math.min(0.96, fn(x) + gauss(r) * noise)) };
      });
      return { train: mk(12, 0.17), test: mk(48, 0.03) };
    },
  },
];

export function evaluateCapacity(lv, data, cap) {
  if (lv.mode === 'reg') {
    const score = (c) => {
      const trModel = fitRegTree(data.train, c);
      const rmse = (arr) => Math.sqrt(arr.reduce((s, p) => s + (trModel.predict(p.x) - p.y) ** 2, 0) / Math.max(1, arr.length));
      return { model: trModel, trainErr: rmse(data.train), testErr: rmse(data.test) };
    };
    const mine = score(cap);
    const all = lv.options.map((c) => ({ cap: c, ...score(c) }));
    const best = all.slice().sort((a, b) => a.testErr - b.testErr)[0];
    const pass = mine.testErr <= best.testErr * 1.14 + 0.008;
    const stars = !pass ? 0 : cap === best.cap ? 3 : 2;
    const verdict = pass ? 'sweet' : cap < best.cap ? 'under' : 'over';
    return { mode: 'reg', ...mine, bestCap: best.cap, bestErr: best.testErr, pass, stars, verdict };
  }

  const score = (c) => {
    const model = fitClsTree(data.train, c);
    const acc = (arr) => arr.filter((p) => model.predict(p.x, p.y) === p.c).length / Math.max(1, arr.length);
    return { model, trainAcc: acc(data.train), testAcc: acc(data.test) };
  };
  const mine = score(cap);
  const all = lv.options.map((c) => ({ cap: c, ...score(c) }));
  const best = all.slice().sort((a, b) => b.testAcc - a.testAcc)[0];
  const pass = mine.testAcc >= best.testAcc - 0.045;
  const stars = !pass ? 0 : cap === best.cap ? 3 : 2;
  const verdict = pass ? 'sweet' : cap < best.cap ? 'under' : 'over';
  return { mode: 'cls', ...mine, bestCap: best.cap, bestAcc: best.testAcc, pass, stars, verdict };
}

export class CapacityGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
    this.data = null;
    this.cap = 1;
    this.tested = null;
  }

  load(i) {
    this.li = i;
    this.lv = CAPACITY_LEVELS[i];
    this.data = this.lv.gen(rng((i + 1) * 4099 + 17));
    this.cap = this.lv.startCap;
    this.tested = null;
    this.render();
  }

  render() {
    const lv = this.lv;
    const title = isEn() ? lv.titleEn : lv.title;
    const story = isEn() ? lv.storyEn : lv.story;
    const curEv = evaluateCapacity(lv, this.data, this.cap);
    const trainBadge = lv.mode === 'reg'
      ? `${tr('Errore train:', 'Train err:')} ${Math.round(curEv.trainErr * 100)}`
      : `${tr('Train:', 'Train:')} ${Math.round(curEv.trainAcc * 100)}%`;
    const unit = this.cap === 1 ? tr('dom.', 'split') : tr('dom.', 'splits');
    this.host.updateHeader(this.li, CAPACITY_LEVELS.length, `${title} · ${this.cap} ${unit}`);

    const capBtns = lv.options.map((c) =>
      `<button class="btn cap-pill${this.cap === c ? ' on' : ''}" data-cap="${c}">${c} ${c === 1 ? tr('domanda', 'split') : tr('domande', 'splits')}</button>`,
    ).join('');

    let resHTML = story;
    if (this.tested) {
      const ev = this.tested;
      const st = [0, 1, 2].map((k) => `<span class="o-star${k < ev.stars ? ' on' : ''}"></span>`).join('');
      const coinSpan = ev.earned > 0 ? `<span class="o-coins">+${ev.earned} ${spriteImgHTML('u_coin', 16, 16)}</span>` : '';
      const scoreTxt = lv.mode === 'reg'
        ? tr(`Train err: ${Math.round(ev.trainErr * 100)} · Test err: <b>${Math.round(ev.testErr * 100)}</b> (ottimo: ${Math.round(ev.bestErr * 100)})`, `Train err: ${Math.round(ev.trainErr * 100)} · Test err: <b>${Math.round(ev.testErr * 100)}</b> (best: ${Math.round(ev.bestErr * 100)})`)
        : tr(`Train: ${Math.round(ev.trainAcc * 100)}% · Test: <b>${Math.round(ev.testAcc * 100)}%</b>`, `Train: ${Math.round(ev.trainAcc * 100)}% · Test: <b>${Math.round(ev.testAcc * 100)}%</b>`);
      const diag = ev.verdict === 'sweet'
        ? tr('Equilibrio perfetto! Ottima generalizzazione sul test.', 'Sweet spot! Great generalization on unseen test data.')
        : ev.verdict === 'under'
          ? tr('Underfitting! Modello troppo semplice: prova più domande.', 'Underfitting! Model is too simple: try more splits.')
          : tr('Overfitting! Memorizza il rumore del training ma sbaglia sul test: riduci le domande!', 'Overfitting! Memorized training noise and hurt test score: use fewer splits!');
      resHTML = `<div class="o-res-top"><span class="o-stars">${st}</span><span>${scoreTxt}</span>${coinSpan}</div><div class="o-res-note">${diag}</div>`;
    }

    const last = this.li === CAPACITY_LEVELS.length - 1;
    const canNext = !last && this.host.isLevelOpen('trees', this.li + 1);

    this.mount.innerHTML =
      '<div class="cap-wrap">' +
        `<div class="cap-bar"><span>${trainBadge}</span><span class="cap-leg"><i class="dot-tr"></i>${tr('Training', 'Train')}${this.tested ? ` · <i class="dot-te"></i>${tr('Test', 'Test')}` : ''}</span></div>` +
        '<div class="cap-canvas-wrap"><canvas id="cap-canvas"></canvas></div>' +
        `<div class="cap-pills">${capBtns}</div>` +
      '</div>' +
      '<div class="s-bottom">' +
        `<div class="o-result">${resHTML}</div>` +
        '<div class="s-actions">' +
          `<button class="btn olive big" id="cap-test">${this.tested ? tr('Ritesta', 'Test again') : tr('Testa l\'IA', 'Test AI')}</button>` +
          `<button class="btn primary big${canNext ? ' ready' : ''}" id="cap-next" ${canNext ? '' : 'disabled'}>${tr('Avanti', 'Next')}</button>` +
        '</div>' +
      '</div>';

    this.canvas = this.mount.querySelector('#cap-canvas');
    this.mount.querySelectorAll('[data-cap]').forEach((b) => {
      b.addEventListener('click', () => {
        this.cap = Number(b.dataset.cap);
        this.tested = null;
        this.render();
      });
    });
    this.mount.querySelector('#cap-test').addEventListener('click', () => {
      const ev = evaluateCapacity(lv, this.data, this.cap);
      let earned = 0;
      if (ev.pass) earned = this.host.recordPass('trees', lv.id, ev.stars, ev.stars === 3 ? 8 : 6);
      this.tested = { ...ev, earned };
      this.render();
    });
    this.mount.querySelector('#cap-next').addEventListener('click', () => {
      if (this.li + 1 < CAPACITY_LEVELS.length) this.host.load(this.li + 1);
    });
    this.draw(curEv);
  }

  draw(ev) {
    if (!this.canvas) return;
    const { ctx, W: w, H: h } = fitPixelCanvas(this.canvas);
    ctx.fillStyle = '#fbf7ef'; ctx.fillRect(0, 0, w, h);

    const padL = 28, padR = 12, padT = 12, padB = 22;
    const pw = w - padL - padR, ph = h - padT - padB;
    const lv = this.lv;

    if (lv.mode === 'reg') {
      // Grid
      ctx.strokeStyle = 'rgba(34,49,58,0.09)'; ctx.lineWidth = 1;
      for (let k = 0; k <= 4; k++) {
        const y = padT + (ph * k) / 4;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y); ctx.stroke();
      }
      ctx.strokeStyle = '#6f6255'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ph); ctx.lineTo(padL + pw, padT + ph); ctx.stroke();

      // Unseen Test points (after Test AI)
      if (this.tested) {
        for (const p of this.data.test) {
          const px = padL + p.x * pw, py = padT + (1 - p.y) * ph;
          const predY = padT + (1 - ev.model.predict(p.x)) * ph;
          ctx.strokeStyle = 'rgba(46, 134, 171, 0.35)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, predY); ctx.stroke();
          ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = '#2e86ab'; ctx.fill();
        }
      }

      // Training points (brown dots matching slide!)
      for (const p of this.data.train) {
        const px = padL + p.x * pw, py = padT + (1 - p.y) * ph;
        ctx.beginPath(); ctx.arc(px, py, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = '#5B3A29'; ctx.fill();
      }

      // Crisp orange step-function curve ("La regressione a scalini"!)
      ctx.strokeStyle = '#d9502b'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ev.model.leaves.forEach((lf, idx) => {
        const x0 = padL + lf.lo * pw, x1 = padL + lf.hi * pw;
        const y = padT + (1 - lf.val) * ph;
        if (idx === 0) ctx.moveTo(x0, y);
        else ctx.lineTo(x0, y);
        ctx.lineTo(x1, y);
      });
      ctx.stroke();

      ctx.fillStyle = '#5B3A29'; ctx.font = '700 9px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(isEn() ? lv.xLblEn : lv.xLbl, padL + pw / 2, h - 6);
    } else {
      // 2D Classification Tree axis-aligned rectangles!
      for (const lf of ev.model.leaves) {
        const rx = padL + lf.x0 * pw, ry = padT + (1 - lf.y1) * ph;
        const rw = (lf.x1 - lf.x0) * pw, rh = (lf.y1 - lf.y0) * ph;
        ctx.fillStyle = lf.cls === 1 ? 'rgba(84, 158, 76, 0.28)' : 'rgba(217, 80, 43, 0.24)';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeStyle = 'rgba(34, 49, 58, 0.55)'; ctx.lineWidth = 1.2;
        ctx.strokeRect(rx, ry, rw, rh);
      }

      // Unseen Test dots (revealed after Test AI)
      if (this.tested) {
        for (const p of this.data.test) {
          const px = padL + p.x * pw, py = padT + (1 - p.y) * ph;
          const wrong = ev.model.predict(p.x, p.y) !== p.c;
          ctx.beginPath(); ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = p.c === 1 ? '#2d7a47' : '#c93f32'; ctx.fill();
          if (wrong) {
            ctx.strokeStyle = '#22313a'; ctx.lineWidth = 2;
            ctx.strokeRect(px - 5, py - 5, 10, 10);
          }
        }
      }

      // Training points (bigger ringed dots)
      for (const p of this.data.train) {
        const px = padL + p.x * pw, py = padT + (1 - p.y) * ph;
        ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = p.c === 1 ? '#4ea352' : '#d9502b'; ctx.fill();
        ctx.strokeStyle = '#fbf7ef'; ctx.lineWidth = 1.6; ctx.stroke();
      }
      ctx.fillStyle = '#5B3A29'; ctx.font = '700 9px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(tr('Regioni dell\'albero di decisione (2D)', 'Decision Tree Regions (2D)'), padL + pw / 2, h - 6);
    }
  }
}
