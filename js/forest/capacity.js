// Station 7: Il bosco — Model Capacity, Overfitting & Underfitting (13 unified levels):
//   Levels 1–8: Decision Trees (1D Step Regression & 2D Classification) with continuous split slider (0..max)
//   Levels 9–13: Mushroom k-NN (pure k-capacity selection with tight sweet spots: k = 1..15)
// Every level starts at 0 (raw data only, no model drawn) until the player moves the slider! No emoji.
import { fitPixelCanvas } from '../pixel.js';
import { spriteImgHTML } from '../weighing/sprites.js';
import { tr, isEn } from '../i18n.js';

export function capacityHelpHTML() {
  return tr(
    '<h2>Il bosco · Capacità del modello (Overfitting e Underfitting)</h2>' +
    '<p>Un modello troppo semplice fa <b>underfitting</b> (non coglie la forma dei dati); uno troppo complesso fa <b>overfitting</b> (memorizza il rumore del training e sbaglia sui dati nuovi!).</p>' +
    '<p>1. All\'inizio vedi solo i <b>dati di addestramento</b>: sposta lo <b>slider</b> per scegliere il numero di tagli dell\'albero (o il numero <b>k</b> di funghi vicini).<br>' +
    '2. Premi <b>Testa l\'IA</b> per confrontare il risultato sul <b>Test</b> invisibile e trovare il punto di equilibrio perfetto!</p>',
    '<h2>The Woods · Model Capacity (Overfitting vs. Underfitting)</h2>' +
    '<p>A model that is too simple <b>underfits</b> (misses the true pattern); one that is too complex <b>overfits</b> (memorizes training noise and fails on unseen test data!).</p>' +
    '<p>1. Each level starts showing only the <b>training data</b>: drag the <b>slider</b> to pick the number of tree splits (or the number of nearest neighbors <b>k</b>).<br>' +
    '2. Tap <b>Test AI</b> to check performance on unseen <b>Test</b> data and find the sweet spot!</p>',
  );
}

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function gauss(r) {
  return Math.sqrt(-2 * Math.log(Math.max(1e-6, r()))) * Math.cos(2 * Math.PI * r());
}

// ------------------------------------------------------------------ 1D Step-Function Regression Tree (Greedy CART)
export function fitRegTree(train, maxSplits) {
  if (maxSplits <= 0) {
    const mean = train.reduce((s, p) => s + p.y, 0) / Math.max(1, train.length);
    return { leaves: [{ lo: 0, hi: 1, mean, pts: train }], predict: () => mean };
  }
  const sorted = train.slice().sort((a, b) => a.x - b.x);
  const sse = (arr) => {
    if (!arr.length) return 0;
    const m = arr.reduce((s, p) => s + p.y, 0) / arr.length;
    return arr.reduce((s, p) => s + (p.y - m) ** 2, 0);
  };
  const leaves = [{ lo: 0, hi: 1, pts: sorted }];

  for (let step = 0; step < maxSplits; step++) {
    let bestGain = 1e-7, bestIdx = -1, bestThr = 0, bestL = null, bestR = null;
    for (let li = 0; li < leaves.length; li++) {
      const pts = leaves[li].pts;
      if (pts.length < 2) continue;
      const base = sse(pts);
      for (let i = 1; i < pts.length; i++) {
        if (Math.abs(pts[i].x - pts[i - 1].x) < 1e-5) continue;
        const L = pts.slice(0, i), R = pts.slice(i);
        const gain = base - (sse(L) + sse(R));
        if (gain > bestGain) {
          bestGain = gain; bestIdx = li; bestThr = (pts[i - 1].x + pts[i].x) / 2; bestL = L; bestR = R;
        }
      }
    }
    if (bestIdx < 0) break;
    const old = leaves[bestIdx];
    leaves.splice(bestIdx, 1, { lo: old.lo, hi: bestThr, pts: bestL }, { lo: bestThr, hi: old.hi, pts: bestR });
  }
  const finalLeaves = leaves.map((l) => ({
    lo: l.lo, hi: l.hi,
    mean: l.pts.reduce((s, p) => s + p.y, 0) / Math.max(1, l.pts.length),
  }));
  const predict = (x) => {
    for (const l of finalLeaves) if (x <= l.hi + 1e-9) return l.mean;
    return finalLeaves[finalLeaves.length - 1].mean;
  };
  return { leaves: finalLeaves, predict };
}

// ------------------------------------------------------------------ 2D Axis-Aligned Classification Tree (Greedy CART)
// Allows minLeaf = 1 so high split counts genuinely carve tight overfitting boxes around noisy training points!
export function fitClsTree(train, maxSplits) {
  const gini = (arr) => {
    if (!arr.length) return 0;
    const p1 = arr.filter((p) => p.c === 1).length / arr.length;
    return 1 - p1 * p1 - (1 - p1) * (1 - p1);
  };
  const leaves = [{ x0: 0, x1: 1, y0: 0, y1: 1, pts: train }];

  for (let step = 0; step < maxSplits; step++) {
    let bestGain = 1e-7, bestIdx = -1, bestAxis = 'x', bestThr = 0.5, bestL = null, bestR = null;
    for (let li = 0; li < leaves.length; li++) {
      const leaf = leaves[li];
      const pts = leaf.pts;
      if (pts.length < 2) continue;
      const base = gini(pts) * pts.length;
      if (base < 1e-7) continue; // already pure
      for (const ax of ['x', 'y']) {
        const ord = pts.slice().sort((a, b) => a[ax] - b[ax]);
        for (let i = 1; i < ord.length; i++) {
          if (Math.abs(ord[i][ax] - ord[i - 1][ax]) < 1e-4) continue;
          const L = ord.slice(0, i), R = ord.slice(i);
          const gain = base - (gini(L) * L.length + gini(R) * R.length);
          if (gain > bestGain) {
            bestGain = gain; bestIdx = li; bestAxis = ax; bestThr = (ord[i - 1][ax] + ord[i][ax]) / 2; bestL = L; bestR = R;
          }
        }
      }
    }
    if (bestIdx < 0) break;
    const old = leaves[bestIdx];
    if (bestAxis === 'x') {
      leaves.splice(bestIdx, 1,
        { x0: old.x0, x1: bestThr, y0: old.y0, y1: old.y1, pts: bestL },
        { x0: bestThr, x1: old.x1, y0: old.y0, y1: old.y1, pts: bestR },
      );
    } else {
      leaves.splice(bestIdx, 1,
        { x0: old.x0, x1: old.x1, y0: old.y0, y1: bestThr, pts: bestL },
        { x0: old.x0, x1: old.x1, y0: bestThr, y1: old.y1, pts: bestR },
      );
    }
  }
  const boxes = leaves.map((l) => {
    const c1 = l.pts.filter((p) => p.c === 1).length;
    return { x0: l.x0, x1: l.x1, y0: l.y0, y1: l.y1, pred: c1 >= l.pts.length / 2 ? 1 : 0 };
  });
  const predict = (x, y) => {
    for (const b of boxes) if (x >= b.x0 - 1e-9 && x <= b.x1 + 1e-9 && y >= b.y0 - 1e-9 && y <= b.y1 + 1e-9) return b.pred;
    return boxes[0].pred;
  };
  return { boxes, predict };
}

// ------------------------------------------------------------------ 2D Mushroom k-NN Classifier (pure k-capacity)
export const KNN_K_VALUES = [1, 3, 5, 7, 9, 11, 13, 15];

export function fitKnn(train, k) {
  const predict = (x, y) => {
    const ds = train.map((p) => ({ d: (p.x - x) ** 2 + (p.y - y) ** 2, c: p.c }));
    ds.sort((a, b) => a.d - b.d);
    const kk = Math.min(k, ds.length);
    let votes = 0;
    for (let i = 0; i < kk; i++) votes += ds[i].c;
    return votes * 2 >= kk ? 1 : 0;
  };
  return { predict };
}

// ------------------------------------------------------------------ 13 Unified Levels (8 Tree Capacity + 5 Sharp k-NN)
export const CAPACITY_LEVELS = [
  {
    id: 'cp_mele_scalini', mode: 'reg', maxCap: 15,
    title: 'Mele a scalini', titleEn: 'Apple Step-Tree',
    story: 'Trascina lo slider per aggiungere domande (tagli): 1 è troppo semplice (underfitting), 15 insegue il rumore (overfitting)!',
    storyEn: 'Drag the slider to add splits: 1 is too simple (underfitting), 15 chases noise (overfitting)!',
    gen(r) {
      const fn = (x) => 0.14 + 0.72 * x;
      const mk = (n, noise) => Array.from({ length: n }, (_, i) => {
        const x = 0.04 + (i + 0.25 + r() * 0.5) / n * 0.92;
        return { x, y: Math.max(0.03, Math.min(0.97, fn(x) + gauss(r) * noise)) };
      });
      return { train: mk(28, 0.075), test: mk(44, 0.04) };
    },
  },
  {
    id: 'cp_due_scalini', mode: 'reg', maxCap: 15,
    title: 'Due campi, tanto rumore', titleEn: 'Noisy Two-Step Field',
    story: 'Questi dati sono molto rumorosi intorno a due soli livelli! Scegli la capacità giusta senza memorizzare il rumore.',
    storyEn: 'Very noisy data around just two true levels! Pick a small capacity so it does not overfit.',
    gen(r) {
      const fn = (x) => (x < 0.5 ? 0.28 : 0.74);
      const mk = (n, noise) => Array.from({ length: n }, () => {
        const x = 0.04 + r() * 0.92;
        return { x, y: Math.max(0.03, Math.min(0.97, fn(x) + gauss(r) * noise)) };
      });
      return { train: mk(28, 0.16), test: mk(50, 0.04) };
    },
  },
  {
    id: 'cp_curva_sole', mode: 'reg', maxCap: 16,
    title: 'Sole e raccolto', titleEn: 'Sun & Yield Curve',
    story: 'Troppo poco sole o troppo caldo fanno calare i pomodori (curva ad arco): trova il numero ideale di tagli!',
    storyEn: 'Too little sun OR too much heat lowers tomato yield (arch curve): find the sweet-spot split count!',
    gen(r) {
      const fn = (x) => 0.85 - 2.3 * (x - 0.5) ** 2;
      const mk = (n, noise) => Array.from({ length: n }, (_, i) => {
        const x = 0.05 + (i + 0.2 + r() * 0.6) / n * 0.9;
        return { x, y: Math.max(0.04, Math.min(0.96, fn(x) + gauss(r) * noise)) };
      });
      return { train: mk(28, 0.09), test: mk(48, 0.035) };
    },
  },
  {
    id: 'cp_2d_linea', mode: 'cls', maxCap: 16,
    title: 'Bacche nel bosco', titleEn: 'Forest Berries',
    story: 'Una semplice soglia separa bacche buone e amare, ma ci sono punti rumorosi nel training! Guarda cosa succede alzando lo slider.',
    storyEn: 'One clean split separates sweet from bitter berries, with noisy training points! Watch what happens as you raise splits.',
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
      return { train: mk(52, 14), test: mk(70, 0) };
    },
  },
  {
    id: 'cp_2d_scacchi', mode: 'cls', maxCap: 16,
    title: 'Quattro appezzamenti', titleEn: 'Four Farm Plots',
    story: 'I dati formano 4 quadranti a scacchiera con qualche errore! Troppi pochi tagli fanno underfitting, troppi fanno overfitting.',
    storyEn: 'Data forms a 4-quadrant checkerboard with a few noisy points! Too few splits underfit, too many overfit.',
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
      return { train: mk(42, 6), test: mk(72, 0) };
    },
  },
  {
    id: 'cp_onda_pulita', mode: 'reg', maxCap: 18,
    title: 'Onda delle stagioni', titleEn: 'Seasonal Wave',
    story: 'Tanti dati puliti su un\'onda stagionale: qui serve un albero abbastanza capace per seguire salite e discese!',
    storyEn: 'Clean data on a seasonal wave: here you genuinely need higher capacity to follow peaks and valleys!',
    gen(r) {
      const fn = (x) => 0.5 + 0.36 * Math.sin(x * Math.PI * 2.2);
      const mk = (n, noise) => Array.from({ length: n }, (_, i) => {
        const x = 0.03 + (i + 0.3 + r() * 0.4) / n * 0.94;
        return { x, y: Math.max(0.04, Math.min(0.96, fn(x) + gauss(r) * noise)) };
      });
      return { train: mk(44, 0.03), test: mk(54, 0.025) };
    },
  },
  {
    id: 'cp_2d_isola', mode: 'cls', maxCap: 16,
    title: 'L\'isola di bacche', titleEn: 'Berry Island',
    story: 'Un\'isola centrale di bacche buone con punti rumorosi attorno: chiudila bene senza memorizzare gli errori!',
    storyEn: 'A central island of sweet berries with noisy errors around it: close it cleanly without overfitting!',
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
      return { train: mk(44, 7), test: mk(72, 0) };
    },
  },
  {
    id: 'cp_pochi_dati', mode: 'reg', maxCap: 12,
    title: 'Pochi dati in archivio!', titleEn: 'Tiny Training Set!',
    story: 'Hai solo 12 punti rumorosi! Con pochissimi dati, un albero troppo complesso fa subito overfitting.',
    storyEn: 'Only 12 noisy training points! With very little data, a complex tree overfits right away.',
    gen(r) {
      const fn = (x) => 0.22 + 0.56 * x;
      const mk = (n, noise) => Array.from({ length: n }, (_, i) => {
        const x = 0.06 + (i + 0.15 + r() * 0.7) / n * 0.88;
        return { x, y: Math.max(0.04, Math.min(0.96, fn(x) + gauss(r) * noise)) };
      });
      return { train: mk(12, 0.17), test: mk(48, 0.03) };
    },
  },

  // ---------------- Levels 9–13: Mushroom k-NN (pure k-capacity, sharply tuned!)
  {
    id: 'cp_knn_rumore', mode: 'knn', passAcc: 0.895,
    title: 'Funghi · Bosco rumoroso', titleEn: 'Mushrooms · Noisy Woods',
    story: 'Ora scegli il numero di vicini k! Molti funghi di training hanno errori: serve un k grande per non seguire il rumore!',
    storyEn: 'Now pick the number of neighbors k! Training has heavy label noise: you need a large k to smooth out noise!',
    gen(r) {
      const zone = (x, y) => (y > 0.50 + 0.28 * Math.sin((x - 0.15) * Math.PI * 1.9) ? 1 : 0);
      const train = [];
      for (let i = 0; i < 64; i++) {
        const x = 0.05 + r() * 0.90, y = 0.05 + r() * 0.90;
        let c = zone(x, y);
        if (i < 16) c = 1 - c; // 25% label noise!
        train.push({ x, y, c });
      }
      const test = [];
      for (let i = 0; i < 90; i++) {
        const x = 0.06 + r() * 0.88, y = 0.06 + r() * 0.88;
        test.push({ x, y, c: zone(x, y) });
      }
      return { train, test };
    },
  },
  {
    id: 'cp_knn_isole', mode: 'knn', passAcc: 0.91,
    title: 'Funghi · Piccole radure', titleEn: 'Mushrooms · Tiny Pockets',
    story: 'Tre piccole radure di porcini buoni in mezzo a funghi velenosi: se k è troppo grande, i vicini velenosi soffocano le radure!',
    storyEn: 'Three small pockets of edible mushrooms inside toxic woods: if k is too big, surrounding toxic neighbors drown them out!',
    gen(r) {
      const centers = [[0.23, 0.25], [0.76, 0.28], [0.49, 0.77]];
      const inPocket = (x, y) => centers.some(([cx, cy]) => Math.hypot(x - cx, y - cy) < 0.145);
      const train = [];
      // 3 clean edible mushrooms in each small pocket (9 total) + 38 poisonous around
      for (const [cx, cy] of centers) {
        for (let j = 0; j < 3; j++) {
          const a = (j / 3) * Math.PI * 2 + 0.4;
          train.push({ x: cx + Math.cos(a) * 0.07, y: cy + Math.sin(a) * 0.07, c: 1 });
        }
      }
      let tries = 0;
      while (train.length < 48 && tries++ < 400) {
        const x = 0.05 + r() * 0.90, y = 0.05 + r() * 0.90;
        if (centers.every(([cx, cy]) => Math.hypot(x - cx, y - cy) > 0.175)) train.push({ x, y, c: 0 });
      }
      const test = [];
      for (const [cx, cy] of centers) {
        for (let j = 0; j < 10; j++) {
          const ang = r() * Math.PI * 2, rad = r() * 0.11;
          test.push({ x: cx + Math.cos(ang) * rad, y: cy + Math.sin(ang) * rad, c: 1 });
        }
      }
      for (let i = 0; i < 60; i++) {
        const x = 0.06 + r() * 0.88, y = 0.06 + r() * 0.88;
        test.push({ x, y, c: inPocket(x, y) ? 1 : 0 });
      }
      return { train, test };
    },
  },
  {
    id: 'cp_knn_sentiero', mode: 'knn', passAcc: 0.90,
    title: 'Funghi · Sentiero stretto', titleEn: 'Mushrooms · Narrow Trail',
    story: 'Una stretta fascia di porcini con qualche errore di etichetta: k=1 sbaglia sugli errori, k troppo alto esce dal sentiero!',
    storyEn: 'A narrow edible mushroom strip with a few noisy labels: k=1 overfits noise, huge k washes across the strip!',
    gen(r) {
      const inBand = (x, y) => Math.abs(y - (0.28 + 0.44 * x)) < 0.135;
      const train = [];
      for (let i = 0; i < 24; i++) {
        const x = 0.06 + (i / 23) * 0.88;
        const y = 0.28 + 0.44 * x + (r() - 0.5) * 0.21;
        train.push({ x, y: Math.max(0.05, Math.min(0.95, y)), c: i === 6 || i === 17 ? 0 : 1 });
      }
      let tries = 0;
      while (train.length < 58 && tries++ < 500) {
        const x = 0.05 + r() * 0.90, y = 0.05 + r() * 0.90;
        if (Math.abs(y - (0.28 + 0.44 * x)) > 0.175) {
          train.push({ x, y, c: train.length < 28 ? 1 : 0 }); // 4 noisy poisonous->edible flips!
        }
      }
      const test = [];
      for (let i = 0; i < 90; i++) {
        const x = 0.06 + r() * 0.88, y = 0.06 + r() * 0.88;
        test.push({ x, y, c: inBand(x, y) ? 1 : 0 });
      }
      return { train, test };
    },
  },
  {
    id: 'cp_knn_scacchi', mode: 'knn', passAcc: 0.805,
    title: 'Funghi · Quattro radure', titleEn: 'Mushrooms · Four Glades',
    story: 'Quattro zone alternate con rumore nel bosco: trova l\'unico intervallo di k che supera il test!',
    storyEn: 'Four alternating mushroom glades with noisy spots: find the narrow k sweet spot that passes!',
    gen(r) {
      const zone = (x, y) => (((x < 0.5) === (y < 0.5)) ? 1 : 0);
      const train = [];
      for (let i = 0; i < 56; i++) {
        const x = 0.05 + r() * 0.90, y = 0.05 + r() * 0.90;
        let c = zone(x, y);
        if (i < 11) c = 1 - c; // ~20% noise
        train.push({ x, y, c });
      }
      const test = [];
      for (let i = 0; i < 96; i++) {
        const x = 0.06 + r() * 0.88, y = 0.06 + r() * 0.88;
        test.push({ x, y, c: zone(x, y) });
      }
      return { train, test };
    },
  },
  {
    id: 'cp_knn_matese', mode: 'knn', passAcc: 0.91,
    title: 'Funghi · L\'isola del Matese', titleEn: 'Mushrooms · Matese Ring',
    story: 'Sfida finale k-NN: un\'isola compatta circondata da veleno e piena di trappole rumorose. Serve il k esatto!',
    storyEn: 'Final k-NN challenge: a compact edible island surrounded by toxic woods with noisy traps. Nail the exact k!',
    gen(r) {
      const inRing = (x, y) => Math.hypot(x - 0.5, y - 0.5) < 0.24;
      const train = [];
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2 + r() * 0.25;
        const rad = 0.04 + r() * 0.17;
        train.push({ x: 0.5 + Math.cos(ang) * rad, y: 0.5 + Math.sin(ang) * rad, c: i < 2 ? 0 : 1 });
      }
      let tries = 0;
      while (train.length < 56 && tries++ < 500) {
        const x = 0.05 + r() * 0.90, y = 0.05 + r() * 0.90;
        if (Math.hypot(x - 0.5, y - 0.5) > 0.28) {
          train.push({ x, y, c: train.length < 23 ? 1 : 0 }); // 7 noisy flips outside!
        }
      }
      const test = [];
      for (let i = 0; i < 36; i++) {
        const ang = r() * Math.PI * 2, rad = Math.sqrt(r()) * 0.22;
        test.push({ x: 0.5 + Math.cos(ang) * rad, y: 0.5 + Math.sin(ang) * rad, c: 1 });
      }
      for (let i = 0; i < 64; i++) {
        const x = 0.06 + r() * 0.88, y = 0.06 + r() * 0.88;
        if (Math.hypot(x - 0.5, y - 0.5) > 0.26) test.push({ x, y, c: 0 });
      }
      return { train, test };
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
    const all = [];
    for (let c = 1; c <= lv.maxCap; c++) all.push({ cap: c, ...score(c) });
    const best = all.slice().sort((a, b) => a.testErr - b.testErr)[0];
    const pass = cap >= 1 && mine.testErr <= best.testErr * 1.12 + 0.008;
    const stars = !pass ? 0 : mine.testErr <= best.testErr * 1.04 + 0.003 ? 3 : 2;
    const verdict = pass ? 'sweet' : cap < best.cap ? 'under' : 'over';
    return { mode: 'reg', ...mine, bestCap: best.cap, bestErr: best.testErr, pass, stars, verdict };
  }

  if (lv.mode === 'cls') {
    const score = (c) => {
      const model = fitClsTree(data.train, c);
      const acc = (arr) => arr.filter((p) => model.predict(p.x, p.y) === p.c).length / Math.max(1, arr.length);
      return { model, trainAcc: acc(data.train), testAcc: acc(data.test) };
    };
    const mine = score(cap);
    const all = [];
    for (let c = 1; c <= lv.maxCap; c++) all.push({ cap: c, ...score(c) });
    const best = all.slice().sort((a, b) => b.testAcc - a.testAcc)[0];
    const pass = cap >= 1 && mine.testAcc >= best.testAcc - 0.035;
    const stars = !pass ? 0 : mine.testAcc >= best.testAcc - 0.012 ? 3 : 2;
    const verdict = pass ? 'sweet' : cap < best.cap ? 'under' : 'over';
    return { mode: 'cls', ...mine, bestCap: best.cap, bestAcc: best.testAcc, pass, stars, verdict };
  }

  // mode === 'knn' (remember: SMALL k = high capacity/overfitting, LARGE k = low capacity/underfitting!)
  const score = (k) => {
    const model = fitKnn(data.train, k);
    const acc = (arr) => arr.filter((p) => model.predict(p.x, p.y) === p.c).length / Math.max(1, arr.length);
    return { model, trainAcc: acc(data.train), testAcc: acc(data.test) };
  };
  const mine = score(cap);
  const all = KNN_K_VALUES.map((k) => ({ cap: k, ...score(k) }));
  const best = all.slice().sort((a, b) => b.testAcc - a.testAcc)[0];
  const pass = cap >= 1 && mine.testAcc >= (lv.passAcc || best.testAcc - 0.025);
  const stars = !pass ? 0 : mine.testAcc >= best.testAcc - 0.015 ? 3 : 2;
  const verdict = pass ? 'sweet' : cap < best.cap ? 'over' : 'under';
  return { mode: 'knn', ...mine, bestCap: best.cap, bestAcc: best.testAcc, pass, stars, verdict };
}

function drawMushroom(ctx, x, y, edible, isTest) {
  const cx = Math.round(x), cy = Math.round(y);
  ctx.fillStyle = isTest ? '#1a425e' : '#22313a';
  ctx.fillRect(cx - 5, cy - 4, 10, 6);
  ctx.fillRect(cx - 2, cy + 2, 4, 4);
  ctx.fillStyle = edible ? '#8b5e34' : '#d94832';
  ctx.fillRect(cx - 4, cy - 3, 8, 4);
  ctx.fillStyle = '#efe2c4';
  ctx.fillRect(cx - 1, cy + 2, 2, 3);
  if (!edible) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(cx - 3, cy - 2, 2, 1); ctx.fillRect(cx + 1, cy - 1, 2, 1);
  }
}

export class CapacityGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
    this.data = null;
    this.cap = 0; // 0 = raw data only (no splits / no k selected yet!)
    this.tested = null;
  }

  load(i) {
    this.li = i;
    this.lv = CAPACITY_LEVELS[i];
    this.data = this.lv.gen(rng((i + 1) * 4099 + 17));
    this.cap = 0; // Always start with raw data only!
    this.tested = null;
    this.render();
  }

  render() {
    const lv = this.lv;
    const isKnn = lv.mode === 'knn';
    const title = isEn() ? lv.titleEn : lv.title;
    const story = isEn() ? lv.storyEn : lv.story;
    const hasModel = this.cap > 0;
    const curEv = hasModel ? evaluateCapacity(lv, this.data, this.cap) : null;

    let badge = title;
    if (hasModel) {
      if (isKnn) badge = `${title} · k = ${this.cap}`;
      else badge = `${title} · ${this.cap} ${this.cap === 1 ? tr('dom.', 'split') : tr('dom.', 'splits')}`;
    }
    this.host.updateHeader(this.li, CAPACITY_LEVELS.length, badge);

    const trainBadge = !hasModel
      ? tr('Solo dati (sposta lo slider!)', 'Data only (move slider!)')
      : lv.mode === 'reg'
        ? `${tr('Errore train:', 'Train err:')} ${Math.round(curEv.trainErr * 100)}`
        : `${tr('Train:', 'Train:')} ${Math.round(curEv.trainAcc * 100)}%`;

    // Slider HTML: continuous integer splits (0..maxCap) for trees, or index 0..8 (0=none, 1..8 -> k=1,3..15) for k-NN!
    const slMax = isKnn ? KNN_K_VALUES.length : lv.maxCap;
    const slVal = isKnn ? (this.cap > 0 ? KNN_K_VALUES.indexOf(this.cap) + 1 : 0) : this.cap;
    const slLbl = !hasModel
      ? tr('Nessun modello ancora (0)', 'No model yet (0)')
      : isKnn
        ? `${tr('Vicini', 'Neighbors')}: <b>k = ${this.cap}</b>`
        : `${tr('Tagli albero', 'Tree splits')}: <b>${this.cap}</b> / ${lv.maxCap}`;
    const leftEnd = isKnn ? tr('Dati · k=1 (overfit)', 'Data · k=1 (overfit)') : tr('0 (solo dati)', '0 (data only)');
    const rightEnd = isKnn ? tr('k=15 (underfit)', 'k=15 (underfit)') : `${lv.maxCap} (${tr('overfit', 'overfit')})`;

    let resHTML = story;
    if (this.tested) {
      const ev = this.tested;
      const st = [0, 1, 2].map((k) => `<span class="o-star${k < ev.stars ? ' on' : ''}"></span>`).join('');
      const coinSpan = ev.earned > 0 ? `<span class="o-coins">+${ev.earned} ${spriteImgHTML('u_coin', 16, 16)}</span>` : '';
      const scoreTxt = lv.mode === 'reg'
        ? `${tr('Train', 'Train')}: ${Math.round(ev.trainErr * 100)} · ${tr('Test', 'Test')}: <b>${Math.round(ev.testErr * 100)}</b> (${tr('meglio', 'best')}: ${Math.round(ev.bestErr * 100)})`
        : `${tr('Train', 'Train')}: ${Math.round(ev.trainAcc * 100)}% · ${tr('Test', 'Test')}: <b>${Math.round(ev.testAcc * 100)}%</b>`;
      const diag = ev.verdict === 'sweet'
        ? tr('Equilibrio perfetto! Generalizza bene sui dati nuovi.', 'Sweet spot! Great generalization on unseen test data.')
        : ev.verdict === 'under'
          ? (isKnn
            ? tr('Underfitting! k è troppo alto e cancella i dettagli locali.', 'Underfitting! k is too large and blurs local patterns.')
            : tr('Underfitting! Troppi pochi tagli: il modello è troppo semplice.', 'Underfitting! Too few splits: the model is too simple.'))
          : (isKnn
            ? tr('Overfitting! k è troppo piccolo e copia gli errori del training!', 'Overfitting! k is too small and copies training noise!')
            : tr('Overfitting! Troppi tagli: ha memorizzato il rumore del training!', 'Overfitting! Too many splits: it memorized training noise!'));
      resHTML = `<div class="o-res-top"><span class="o-stars">${st}</span><span>${scoreTxt}</span>${coinSpan}</div><div class="o-res-note">${diag}</div>`;
    }

    const last = this.li === CAPACITY_LEVELS.length - 1;
    const canNext = !last && this.host.isLevelOpen('trees', this.li + 1);

    this.mount.innerHTML =
      '<div class="cap-wrap">' +
        `<div class="cap-bar"><span id="cap-train-lbl">${trainBadge}</span><span class="cap-leg"><i class="dot-tr"></i>${tr('Training', 'Train')}${this.tested ? ` · <i class="dot-te"></i>${tr('Test', 'Test')}` : ''}</span></div>` +
        '<div class="cap-canvas-wrap"><canvas id="cap-canvas"></canvas></div>' +
        '<div class="cap-slider-box">' +
          `<div class="cap-slider-head"><span id="cap-sl-lbl">${slLbl}</span></div>` +
          `<input type="range" class="cap-range" id="cap-range" min="0" max="${slMax}" step="1" value="${slVal}">` +
          `<div class="stk-ends"><span>${leftEnd}</span><span>${rightEnd}</span></div>` +
        '</div>' +
      '</div>' +
      '<div class="s-bottom">' +
        `<div class="o-result">${resHTML}</div>` +
        '<div class="s-actions">' +
          `<button class="btn olive big" id="cap-test" ${hasModel ? '' : 'disabled'}>${this.tested ? tr('Ritesta', 'Test again') : tr('Testa l\'IA', 'Test AI')}</button>` +
          `<button class="btn primary big${canNext ? ' ready' : ''}" id="cap-next" ${canNext ? '' : 'disabled'}>${tr('Avanti', 'Next')}</button>` +
        '</div>' +
      '</div>';

    this.canvas = this.mount.querySelector('#cap-canvas');
    const range = this.mount.querySelector('#cap-range');
    range?.addEventListener('input', () => {
      const v = Number(range.value);
      this.cap = isKnn ? (v === 0 ? 0 : KNN_K_VALUES[v - 1]) : v;
      this.tested = null;
      this.syncLive();
    });
    this.mount.querySelector('#cap-test')?.addEventListener('click', () => this.runTest());
    this.mount.querySelector('#cap-next')?.addEventListener('click', () => { if (this.li + 1 < CAPACITY_LEVELS.length) this.host.load(this.li + 1); });

    this.draw(curEv);
  }

  // Smooth live updates while dragging slider without tearing down DOM or losing thumb focus!
  syncLive() {
    const lv = this.lv;
    const isKnn = lv.mode === 'knn';
    const hasModel = this.cap > 0;
    const title = isEn() ? lv.titleEn : lv.title;
    const curEv = hasModel ? evaluateCapacity(lv, this.data, this.cap) : null;

    let badge = title;
    if (hasModel) badge = isKnn ? `${title} · k = ${this.cap}` : `${title} · ${this.cap} ${this.cap === 1 ? tr('dom.', 'split') : tr('dom.', 'splits')}`;
    this.host.updateHeader(this.li, CAPACITY_LEVELS.length, badge);

    const trEl = this.mount.querySelector('#cap-train-lbl');
    if (trEl) {
      trEl.textContent = !hasModel
        ? tr('Solo dati (sposta lo slider!)', 'Data only (move slider!)')
        : lv.mode === 'reg'
          ? `${tr('Errore train:', 'Train err:')} ${Math.round(curEv.trainErr * 100)}`
          : `${tr('Train:', 'Train:')} ${Math.round(curEv.trainAcc * 100)}%`;
    }
    const slEl = this.mount.querySelector('#cap-sl-lbl');
    if (slEl) {
      slEl.innerHTML = !hasModel
        ? tr('Nessun modello ancora (0)', 'No model yet (0)')
        : isKnn
          ? `${tr('Vicini', 'Neighbors')}: <b>k = ${this.cap}</b>`
          : `${tr('Tagli albero', 'Tree splits')}: <b>${this.cap}</b> / ${lv.maxCap}`;
    }
    const tBtn = this.mount.querySelector('#cap-test');
    if (tBtn) tBtn.disabled = !hasModel;
    this.draw(curEv);
  }

  runTest() {
    if (this.cap <= 0) return;
    const ev = evaluateCapacity(this.lv, this.data, this.cap);
    let earned = 0;
    if (ev.pass) earned = this.host.recordPass('trees', this.lv.id, ev.stars, ev.stars === 3 ? 8 : 6);
    this.tested = { ...ev, earned };
    this.render();
  }

  draw(ev) {
    if (!this.canvas) return;
    const { ctx, W: w, H: h } = fitPixelCanvas(this.canvas);
    ctx.fillStyle = '#fbf7ef'; ctx.fillRect(0, 0, w, h);

    const padL = 26, padR = 12, padT = 12, padB = 22;
    const pw = w - padL - padR, ph = h - padT - padB;
    const sx = (x) => padL + x * pw;
    const sy = (y) => padT + (1 - y) * ph;

    if (this.lv.mode === 'reg') {
      // Grid & axes
      ctx.strokeStyle = '#e5ddce'; ctx.lineWidth = 1;
      for (let g = 0; g <= 4; g++) {
        const y = padT + (g / 4) * ph;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      }
      ctx.strokeStyle = '#6f7f84'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ph); ctx.lineTo(w - padR, padT + ph); ctx.stroke();

      // Test points & residual error sticks (after Test AI!)
      if (this.tested && ev) {
        for (const p of this.data.test) {
          const px = sx(p.x), py = sy(p.y), predY = sy(ev.model.predict(p.x));
          ctx.strokeStyle = 'rgba(46, 134, 171, 0.40)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, predY); ctx.stroke();
          ctx.fillStyle = '#2e86ab';
          ctx.beginPath(); ctx.arc(px, py, 3.2, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Training points (brown dots)
      for (const p of this.data.train) {
        ctx.fillStyle = '#5B3A29';
        ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 3.7, 0, Math.PI * 2); ctx.fill();
      }

      // Crisp orange step-function curve ONLY once slider >= 1!
      if (ev) {
        ctx.strokeStyle = '#e05a2b'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ev.model.leaves.forEach((lf, idx) => {
          const x0 = sx(lf.lo), x1 = sx(lf.hi), y = sy(lf.mean);
          if (idx === 0) ctx.moveTo(x0, y);
          else ctx.lineTo(x0, y);
          ctx.lineTo(x1, y);
        });
        ctx.stroke();
      }

      ctx.fillStyle = '#5B3A29'; ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(tr('Diametro / Input →', 'Input feature →'), padL + pw / 2, h - 5);
    } else if (this.lv.mode === 'cls') {
      // Shaded 2D Decision Tree regions ONLY once slider >= 1!
      if (ev) {
        for (const b of ev.model.boxes) {
          const rx = sx(b.x0), ry = sy(b.y1), rw = (b.x1 - b.x0) * pw, rh = (b.y1 - b.y0) * ph;
          ctx.fillStyle = b.pred === 1 ? 'rgba(95, 168, 94, 0.34)' : 'rgba(217, 94, 64, 0.30)';
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeStyle = 'rgba(34, 49, 58, 0.55)'; ctx.lineWidth = 1.2;
          ctx.strokeRect(rx, ry, rw, rh);
        }
      } else {
        ctx.strokeStyle = '#c8bfb0'; ctx.lineWidth = 1.2;
        ctx.strokeRect(padL, padT, pw, ph);
      }

      // Test dots (small diamonds after Test AI!)
      if (this.tested && ev) {
        for (const p of this.data.test) {
          const ok = ev.model.predict(p.x, p.y) === p.c;
          const px = sx(p.x), py = sy(p.y);
          ctx.fillStyle = p.c === 1 ? '#2e7d32' : '#c93f32';
          ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
          if (!ok) {
            ctx.strokeStyle = '#22313a'; ctx.lineWidth = 1.5;
            ctx.strokeRect(px - 4.5, py - 4.5, 9, 9);
          }
        }
      }

      // Training points (outlined circles)
      for (const p of this.data.train) {
        ctx.fillStyle = p.c === 1 ? '#4ca362' : '#d95338';
        ctx.strokeStyle = '#fbf7ef'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#5B3A29'; ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(tr('Regioni albero di decisione (2D)', 'Decision Tree Regions (2D)'), padL + pw / 2, h - 5);
    } else {
      // mode === 'knn' (Mushroom k-NN!)
      if (ev) {
        const step = 6;
        for (let py = 0; py < ph; py += step) {
          for (let px = 0; px < pw; px += step) {
            const pred = ev.model.predict((px + step / 2) / pw, 1 - (py + step / 2) / ph);
            ctx.fillStyle = pred === 1 ? 'rgba(139, 179, 98, 0.34)' : 'rgba(217, 94, 64, 0.28)';
            ctx.fillRect(padL + px, padT + py, step, step);
          }
        }
      }
      ctx.strokeStyle = '#6f7f84'; ctx.lineWidth = 1.4;
      ctx.strokeRect(padL, padT, pw, ph);

      // Test mushrooms (revealed after Test AI!)
      if (this.tested && ev) {
        for (const p of this.data.test) {
          const ok = ev.model.predict(p.x, p.y) === p.c;
          const px = sx(p.x), py = sy(p.y);
          ctx.fillStyle = p.c === 1 ? '#4e7a34' : '#c93f32';
          ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
          if (!ok) {
            ctx.strokeStyle = '#22313a'; ctx.lineWidth = 1.4;
            ctx.strokeRect(px - 4.5, py - 4.5, 9, 9);
          }
        }
      }
      // Training mushrooms (pixel mushroom sprites!)
      for (const p of this.data.train) drawMushroom(ctx, sx(p.x), sy(p.y), p.c === 1, false);
      ctx.fillStyle = '#5B3A29'; ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(tr('Funghi (marrone = buono, rosso = velenoso)', 'Mushrooms (brown = edible, red = toxic)'), padL + pw / 2, h - 5);
    }
  }
}
