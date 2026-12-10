// Station 7: La taratura / Model Tuning — k-NN, Decision Tree Splits & Infinity Mode (13 levels + ∞):
//   Levels 1–5: Mushroom k-NN (systematic regular grids with clear visual sweet spots: k = 1..15)
//   Levels 6–13: Decision Trees (1D Step Regression & 2D Classification, continuous split slider)
//   Level 14 (∞): Infinity Mode — endless procedural 1D & 2D tree-split puzzles (NOT k-NN)
//                 with exponential streak coin payouts (5, 10, 20, 40, 80, ...)!
// Every level starts at 0 (raw data only, no model drawn) until the player moves the slider! No emoji.
import { fitPixelCanvas } from '../pixel.js';
import { spriteImgHTML } from '../weighing/sprites.js';
import { tr, isEn } from '../i18n.js';

export function capacityHelpHTML() {
  return tr(
    '<h2>La taratura · Capacità del modello (Overfitting e Underfitting)</h2>' +
    '<p>Un modello troppo semplice fa <b>underfitting</b> (non coglie la forma dei dati); uno troppo complesso fa <b>overfitting</b> (memorizza il rumore del training e sbaglia sui dati nuovi!).</p>' +
    '<p>1. Inizia dai <b>funghi k-NN</b> (scegli quanti vicini <b>k</b> guardare), poi passa ai <b>tagli degli alberi</b>!<br>' +
    '2. Ogni livello mostra prima solo i <b>dati di addestramento</b>: sposta lo <b>slider</b> e premi <b>Testa l\'IA</b>.<br>' +
    '3. Completati tutti i 13 livelli si apre la <b>Modalità infinita</b> con premi esponenziali in base alla tua serie vincente!</p>',
    '<h2>Model Tuning · Overfitting vs. Underfitting</h2>' +
    '<p>A model that is too simple <b>underfits</b> (misses the true pattern); one that is too complex <b>overfits</b> (memorizes training noise and fails on unseen test data!).</p>' +
    '<p>1. Start with <b>Mushroom k-NN</b> (choose how many neighbors <b>k</b> to trust), then tune <b>Decision Tree splits</b>!<br>' +
    '2. Each level starts showing only <b>training data</b>: drag the <b>slider</b> and tap <b>Test AI</b>.<br>' +
    '3. Finishing all 13 levels unlocks <b>Infinity Mode</b> with exponential coin payouts for winning streaks!</p>',
  );
}

export function streakPay(streak) {
  if (streak < 1) return 0;
  return Math.min(5000, 5 * (2 ** (streak - 1)));
}

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function gauss(r) {
  return Math.sqrt(-2 * Math.log(Math.max(1e-6, r()))) * Math.cos(2 * Math.PI * r());
}
function makeRegularGrid(nx, ny, r, jitter = 0.014) {
  const pts = [];
  for (let iy = 0; iy < ny; iy++) {
    for (let ix = 0; ix < nx; ix++) {
      pts.push({
        ix, iy,
        x: 0.07 + (ix / (nx - 1)) * 0.86 + (r() - 0.5) * jitter,
        y: 0.07 + (iy / (ny - 1)) * 0.86 + (r() - 0.5) * jitter,
      });
    }
  }
  return pts;
}

// Organic natural-looking forest floor scatter: stratified cells with generous random jitter
// plus soft repulsion passes so mushrooms never overlap and never look like a rigid grid.
function makeOrganicField(nx, ny, r, minDist = 0.092) {
  const pts = [];
  const margin = 0.07;
  const span = 1 - 2 * margin;
  const cw = span / nx, ch = span / ny;
  for (let iy = 0; iy < ny; iy++) {
    for (let ix = 0; ix < nx; ix++) {
      const x = margin + (ix + 0.1 + r() * 0.8) * cw;
      const y = margin + (iy + 0.1 + r() * 0.8) * ch;
      pts.push({ x, y });
    }
  }
  // Gentle repulsion relaxation to prevent overlap while keeping organic irregularity
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[j].x - pts[i].x, dy = pts[j].y - pts[i].y;
        const d = Math.hypot(dx, dy) || 1e-4;
        if (d < minDist) {
          const push = (minDist - d) * 0.52;
          const ux = dx / d, uy = dy / d;
          pts[i].x -= ux * push; pts[i].y -= uy * push;
          pts[j].x += ux * push; pts[j].y += uy * push;
        }
      }
      pts[i].x = Math.max(margin, Math.min(1 - margin, pts[i].x));
      pts[i].y = Math.max(margin, Math.min(1 - margin, pts[i].y));
    }
  }
  return pts;
}

function flipNearest(pts, targets) {
  const used = new Set();
  for (const [tx, ty] of targets) {
    let best = -1, bestD = Infinity;
    for (let i = 0; i < pts.length; i++) {
      if (used.has(i)) continue;
      const d = (pts[i].x - tx) ** 2 + (pts[i].y - ty) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
    if (best >= 0) {
      used.add(best);
      pts[best].c = 1 - pts[best].c;
    }
  }
  return pts;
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
      if (base < 1e-7) continue;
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

// ------------------------------------------------------------------ 13 Unified Levels + Infinity Mode
// Levels 1–5: Organic, natural-looking Mushroom k-NN (clear visual sweet spots!)
// Levels 6–13: 1D & 2D Decision Tree Splits (continuous slider)
// Level 14 (∞): Endless procedural 1D & 2D Decision Tree Splits ONLY (with exponential streak pay!)
export const CAPACITY_LEVELS = [
  // ---------------- Levels 1–5: Organic Forest-Floor Mushroom k-NN (FIRST!)
  {
    id: 'cp_knn_linea', mode: 'knn', passAcc: 0.91,
    title: 'Funghi · Quattro radure con intrusi', titleEn: 'Mushrooms · Four Patches & Intruders',
    story: 'Quattro zone alternate di funghi buoni e velenosi, con 4 intrusi isolati! Con k = 1 l\'IA copia gli errori; con k troppo grande mescola gli angoli.',
    storyEn: 'Four alternating patches of edible and toxic mushrooms with 4 lone intruders! k = 1 copies the errors; huge k blurs the corners.',
    gen(r) {
      const g = makeOrganicField(7, 7, r, 0.095);
      const testG = makeRegularGrid(12, 12, r, 0.015);
      const zone = (x, y) => (((x < 0.5) === (y < 0.5)) ? 1 : 0);
      const train = g.map((p) => ({ x: p.x, y: p.y, c: zone(p.x, p.y) }));
      flipNearest(train, [[0.22, 0.22], [0.78, 0.78], [0.22, 0.78], [0.78, 0.22]]);
      return {
        train,
        test: testG.map((p) => ({ x: p.x, y: p.y, c: zone(p.x, p.y) })),
      };
    },
  },
  {
    id: 'cp_knn_isole', mode: 'knn', passAcc: 0.85,
    title: 'Funghi · Tre radure nel bosco', titleEn: 'Mushrooms · Three Forest Groves',
    story: 'Tre piccole radure pulite di porcini buoni in mezzo al veleno! Nessun rumore: se k è troppo grande, i vicini rossi cancellano le radure.',
    storyEn: 'Three small, clean groves of edible mushrooms inside toxic woods! No noise here: if k is too large, red neighbors erase them.',
    gen(r) {
      const g = makeOrganicField(7, 7, r, 0.095);
      const testG = makeRegularGrid(12, 12, r, 0.015);
      const inGrove = (x, y) => [[0.24, 0.26], [0.76, 0.26], [0.50, 0.76]].some(([cx, cy]) => Math.hypot(x - cx, y - cy) < 0.175);
      return {
        train: g.map((p) => ({ x: p.x, y: p.y, c: inGrove(p.x, p.y) ? 1 : 0 })),
        test: testG.map((p) => ({ x: p.x, y: p.y, c: inGrove(p.x, p.y) ? 1 : 0 })),
      };
    },
  },
  {
    id: 'cp_knn_sentiero', mode: 'knn', passAcc: 0.895,
    title: 'Funghi · Sentiero stretto', titleEn: 'Mushrooms · Narrow Trail',
    story: 'Una fascia di porcini attraversa il bosco con qualche errore sparso: k = 1 buca il sentiero, k troppo grande lo sommerge!',
    storyEn: 'A ribbon of edible mushrooms runs across the woods with a few lone flips: k = 1 pokes holes, huge k drowns out the trail!',
    gen(r) {
      const g = makeOrganicField(7, 7, r, 0.095);
      const testG = makeRegularGrid(12, 12, r, 0.015);
      const zone = (_x, y) => (Math.abs(y - 0.5) < 0.145 ? 1 : 0);
      const train = g.map((p) => ({ x: p.x, y: p.y, c: zone(p.x, p.y) }));
      flipNearest(train, [[0.25, 0.50], [0.75, 0.50], [0.20, 0.16], [0.80, 0.16], [0.24, 0.84], [0.76, 0.84]]);
      return {
        train,
        test: testG.map((p) => ({ x: p.x, y: p.y, c: zone(p.x, p.y) })),
      };
    },
  },
  {
    id: 'cp_knn_isola', mode: 'knn', passAcc: 0.90,
    title: 'Funghi · L\'isola del Matese', titleEn: 'Mushrooms · Central Island',
    story: 'Un\'isola di porcini al centro del bosco con qualche fungo sbagliato: trova il k intermedio perfetto!',
    storyEn: 'An edible island in the center of the woods with a few noisy flips: find the balanced middle k!',
    gen(r) {
      const g = makeOrganicField(7, 7, r, 0.095);
      const testG = makeRegularGrid(12, 12, r, 0.015);
      const zone = (x, y) => (Math.hypot(x - 0.5, y - 0.5) < 0.25 ? 1 : 0);
      const train = g.map((p) => ({ x: p.x, y: p.y, c: zone(p.x, p.y) }));
      flipNearest(train, [[0.50, 0.50], [0.16, 0.18], [0.84, 0.18], [0.16, 0.82], [0.84, 0.82]]);
      return {
        train,
        test: testG.map((p) => ({ x: p.x, y: p.y, c: zone(p.x, p.y) })),
      };
    },
  },
  {
    id: 'cp_knn_rumore', mode: 'knn', passAcc: 0.82,
    title: 'Funghi · Bosco rumoroso', titleEn: 'Mushrooms · Heavy Noise',
    story: 'Qui il confine è una diagonale ma ci sono interi mucchietti di errori! Serve un k molto grande per ignorarli!',
    storyEn: 'A clean diagonal split buried under clumps of noisy errors! You need a large k to outvote them!',
    gen(r) {
      const g = makeOrganicField(7, 7, r, 0.095);
      const testG = makeRegularGrid(12, 12, r, 0.015);
      const zone = (x, y) => (x + y < 1.0 ? 1 : 0);
      const train = g.map((p) => ({ x: p.x, y: p.y, c: zone(p.x, p.y) }));
      flipNearest(train, [
        [0.22, 0.22], [0.22, 0.22], [0.22, 0.22], [0.22, 0.22], [0.22, 0.22],
        [0.78, 0.78], [0.78, 0.78], [0.78, 0.78], [0.78, 0.78], [0.78, 0.78],
        [0.16, 0.62], [0.84, 0.38],
      ]);
      return {
        train,
        test: testG.map((p) => ({ x: p.x, y: p.y, c: zone(p.x, p.y) })),
      };
    },
  },

  // ---------------- Levels 6–13: Decision Tree Capacity (1D & 2D Splits)
  {
    id: 'cp_mele_scalini', mode: 'reg', maxCap: 15,
    title: 'Mele a scalini', titleEn: 'Apple Step-Tree',
    story: 'Ora scegli i tagli dell\'albero! 1 taglio è troppo semplice (underfitting), 15 inseguono il rumore (overfitting)!',
    storyEn: 'Now tune tree splits! 1 split is too simple (underfitting), 15 chase training noise (overfitting)!',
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
  // ---------------- Level 14: Infinity Mode (Procedural 1D & 2D Tree Splits ONLY — NO k-NN!)
  {
    id: 'cp_infinito', mode: 'reg', maxCap: 16, endless: true,
    title: 'Modalità infinita', titleEn: 'Infinity Mode',
    story: 'Sfide infinite sugli alberi di decisione (1D e 2D)! Ogni vittoria consecutiva raddoppia le monete: non sbagliare!',
    storyEn: 'Endless 1D & 2D tree-split challenges! Every win in a row doubles your coin payout — keep the streak alive!',
    gen: (r) => makeEndlessTreeLevel(1, r).data,
  },
];

// Generate a fresh procedural 1D regression or 2D classification tree-split puzzle (never k-NN!).
export function makeEndlessTreeLevel(roundNo, r = rng(Date.now() + roundNo * 7919)) {
  const isReg = roundNo % 2 === 1 ? r() < 0.65 : r() < 0.35;
  if (isReg) {
    const kind = Math.floor(r() * 5);
    let fn, nTrain = 26 + Math.floor(r() * 14), noise = 0.06 + r() * 0.11;
    if (kind === 0) {
      const a = 0.15 + r() * 0.2, b = 0.55 + r() * 0.3, flip = r() < 0.5 ? 1 : -1;
      fn = (x) => (flip > 0 ? a + b * x : (1 - a) - b * x);
    } else if (kind === 1) {
      const cut = 0.32 + r() * 0.36, lo = 0.2 + r() * 0.18, hi = 0.64 + r() * 0.2;
      fn = (x) => (x < cut ? lo : hi);
      noise = 0.11 + r() * 0.07;
    } else if (kind === 2) {
      const mid = 0.38 + r() * 0.24, up = r() < 0.5;
      fn = (x) => (up ? 0.85 - 2.1 * (x - mid) ** 2 : 0.16 + 2.1 * (x - mid) ** 2);
    } else if (kind === 3) {
      const freq = 1.6 + r() * 1.1, ph = r() * Math.PI;
      fn = (x) => 0.5 + 0.34 * Math.sin(x * Math.PI * freq + ph);
      nTrain = 34 + Math.floor(r() * 12);
      noise = 0.03 + r() * 0.04;
    } else {
      const c1 = 0.28 + r() * 0.12, c2 = 0.62 + r() * 0.12;
      fn = (x) => (x < c1 ? 0.22 : x < c2 ? 0.78 : 0.36);
      noise = 0.07 + r() * 0.06;
    }
    const mk = (n, sig) => Array.from({ length: n }, (_, i) => {
      const x = 0.04 + (i + 0.2 + r() * 0.6) / n * 0.92;
      return { x, y: Math.max(0.04, Math.min(0.96, fn(x) + gauss(r) * sig)) };
    });
    return {
      lv: {
        id: 'cp_infinito', mode: 'reg', maxCap: 16, endless: true,
        title: `Infinito #${roundNo} · Curva 1D`, titleEn: `Infinity #${roundNo} · 1D Splits`,
        story: 'Sfida infinita (1D): trova il numero di tagli ideale per mantenere la serie vincente!',
        storyEn: 'Infinity challenge (1D): find the sweet-spot split count to keep your streak alive!',
      },
      data: { train: mk(nTrain, noise), test: mk(52, 0.035) },
    };
  }
  // 2D classification tree puzzle
  const kind = Math.floor(r() * 4);
  const cutX = 0.36 + r() * 0.28, cutY = 0.36 + r() * 0.28;
  const inv = r() < 0.5;
  let zone;
  if (kind === 0) zone = (x, y) => ((r() < 0 ? y > cutY : x > cutX) ? 1 : 0);
  else if (kind === 1) zone = (x, y) => (((x < cutX) === (y < cutY)) ? 1 : 0);
  else if (kind === 2) zone = (x, y) => (x > 0.24 && x < 0.76 && y > 0.26 && y < 0.74 ? 1 : 0);
  else zone = (x, y) => (x < cutX && y < cutY ? 1 : 0);
  const flips = 6 + Math.floor(r() * 8);
  const mk = (n, fl) => {
    const arr = [];
    for (let i = 0; i < n; i++) {
      const x = 0.05 + r() * 0.9, y = 0.05 + r() * 0.9;
      let c = zone(x, y);
      if (inv) c = 1 - c;
      if (i < fl) c = 1 - c;
      arr.push({ x, y, c });
    }
    return arr;
  };
  return {
    lv: {
      id: 'cp_infinito', mode: 'cls', maxCap: 16, endless: true,
      title: `Infinito #${roundNo} · Mappa 2D`, titleEn: `Infinity #${roundNo} · 2D Splits`,
      story: 'Sfida infinita (2D): scegli il numero giusto di tagli per non fare overfitting o underfitting!',
      storyEn: 'Infinity challenge (2D): pick the sweet-spot split count to keep your streak alive!',
    },
    data: { train: mk(46, flips), test: mk(74, 0) },
  };
}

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
  const ink = isTest ? '#1a425e' : '#241812';

  if (edible) {
    // Plump chestnut-brown porcini (rounded dome cap + thick cream stalk)
    ctx.fillStyle = ink;
    ctx.fillRect(cx - 5, cy - 9, 10, 2);
    ctx.fillRect(cx - 7, cy - 7, 14, 2);
    ctx.fillRect(cx - 8, cy - 5, 16, 4);
    ctx.fillRect(cx - 7, cy - 1, 14, 2);
    ctx.fillRect(cx - 4, cy + 1, 8, 8);
    // Warm chestnut cap + sunlit highlight + underside shadow
    ctx.fillStyle = '#9c622e';
    ctx.fillRect(cx - 7, cy - 4, 14, 3);
    ctx.fillRect(cx - 6, cy - 6, 12, 2);
    ctx.fillRect(cx - 4, cy - 8, 8, 2);
    ctx.fillStyle = '#cc9150';
    ctx.fillRect(cx - 4, cy - 7, 6, 2);
    ctx.fillRect(cx - 5, cy - 5, 4, 1);
    ctx.fillStyle = '#6c3f1b';
    ctx.fillRect(cx - 6, cy - 1, 12, 1);
    // Chunky cream stalk
    ctx.fillStyle = '#f5e8c8';
    ctx.fillRect(cx - 3, cy + 1, 6, 7);
    ctx.fillStyle = '#d9c398';
    ctx.fillRect(cx + 1, cy + 1, 2, 7);
  } else {
    // Bright crimson fly-agaric toadstool (domed red cap + bold white spots + slender white stem)
    ctx.fillStyle = ink;
    ctx.fillRect(cx - 5, cy - 9, 10, 2);
    ctx.fillRect(cx - 7, cy - 7, 14, 2);
    ctx.fillRect(cx - 8, cy - 5, 16, 5);
    ctx.fillRect(cx - 3, cy, 6, 9);
    // Scarlet red cap + bright top + darker rim
    ctx.fillStyle = '#e02f24';
    ctx.fillRect(cx - 7, cy - 4, 14, 3);
    ctx.fillRect(cx - 6, cy - 6, 12, 2);
    ctx.fillRect(cx - 4, cy - 8, 8, 2);
    ctx.fillStyle = '#ff5a47';
    ctx.fillRect(cx - 4, cy - 7, 6, 2);
    ctx.fillStyle = '#a31b13';
    ctx.fillRect(cx - 7, cy - 1, 14, 1);
    // Three bold crisp white toadstool spots
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 5, cy - 4, 2, 2);
    ctx.fillRect(cx - 1, cy - 7, 2, 2);
    ctx.fillRect(cx + 3, cy - 4, 2, 2);
    // Slender pale stem + neat collar inside dark outline
    ctx.fillStyle = '#fcf8f0';
    ctx.fillRect(cx - 2, cy, 4, 8);
    ctx.fillStyle = '#dfd3ba';
    ctx.fillRect(cx - 2, cy + 2, 4, 1);
    ctx.fillRect(cx + 1, cy, 1, 8);
  }
}

export class CapacityGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
    this.data = null;
    this.cap = 0;
    this.tested = null;
    this.endlessRound = 0;
    this.streak = 0;
  }

  load(i, keepStreak = false) {
    this.li = i;
    const baseLv = CAPACITY_LEVELS[i];
    if (baseLv.endless) {
      if (!keepStreak) this.streak = 0;
      this.endlessRound += 1;
      const gen = makeEndlessTreeLevel(this.endlessRound, rng((Date.now() ^ (this.endlessRound * 65537)) >>> 0));
      this.lv = gen.lv;
      this.data = gen.data;
    } else {
      this.lv = baseLv;
      this.data = baseLv.gen(rng((i + 1) * 4099 + 17));
    }
    this.cap = 0;
    this.tested = null;
    this.render();
  }

  render() {
    const lv = this.lv;
    const isKnn = lv.mode === 'knn';
    const isEndless = !!lv.endless;
    const title = isEn() ? lv.titleEn : lv.title;
    const story = isEn() ? lv.storyEn : lv.story;
    const hasModel = this.cap > 0;
    const curEv = hasModel ? evaluateCapacity(lv, this.data, this.cap) : null;

    let badge = title;
    if (hasModel) {
      if (isKnn) badge = `${title} · k = ${this.cap}`;
      else badge = `${title} · ${this.cap} ${this.cap === 1 ? tr('taglio', 'split') : tr('tagli', 'splits')}`;
    }
    this.host.updateHeader(this.li, CAPACITY_LEVELS.length, badge, isEndless);

    const trainBadge = !hasModel
      ? tr('Solo dati (sposta lo slider!)', 'Data only (move slider!)')
      : lv.mode === 'reg'
        ? `${tr('Errore train:', 'Train err:')} ${Math.round(curEv.trainErr * 100)}`
        : `${tr('Train:', 'Train:')} ${Math.round(curEv.trainAcc * 100)}%`;

    const slMax = isKnn ? KNN_K_VALUES.length : lv.maxCap;
    const slVal = isKnn ? (this.cap > 0 ? KNN_K_VALUES.indexOf(this.cap) + 1 : 0) : this.cap;
    const slLbl = !hasModel
      ? tr('Nessun modello ancora (0)', 'No model yet (0)')
      : isKnn
        ? `${tr('Vicini', 'Neighbors')}: <b>k = ${this.cap}</b>`
        : `${tr('Tagli albero', 'Tree splits')}: <b>${this.cap}</b> / ${lv.maxCap}`;
    const leftEnd = isKnn ? tr('Dati · k=1 (overfit)', 'Data · k=1 (overfit)') : tr('0 (solo dati)', '0 (data only)');
    const rightEnd = isKnn ? tr('k=15 (underfit)', 'k=15 (underfit)') : `${lv.maxCap} (${tr('overfit', 'overfit')})`;

    const nextWinPay = streakPay(this.streak + 1);
    const streakBar = isEndless
      ? `<div class="inf-bar"><span>${tr('Serie', 'Streak')}: <b>${this.streak}</b></span><span>${tr('Prossima vittoria', 'Next win')}: <b>+${nextWinPay}</b> ${spriteImgHTML('u_coin', 14, 14)}</span></div>`
      : '';

    let resHTML = story;
    if (this.tested) {
      const ev = this.tested;
      const st = [0, 1, 2].map((k) => `<span class="o-star${k < ev.stars ? ' on' : ''}"></span>`).join('');
      const coinSpan = ev.earned > 0 ? `<span class="o-coins">+${ev.earned} ${spriteImgHTML('u_coin', 16, 16)}</span>` : '';
      const scoreTxt = lv.mode === 'reg'
        ? `${tr('Train', 'Train')}: ${Math.round(ev.trainErr * 100)} · ${tr('Test', 'Test')}: <b>${Math.round(ev.testErr * 100)}</b> (${tr('meglio', 'best')}: ${Math.round(ev.bestErr * 100)})`
        : `${tr('Train', 'Train')}: ${Math.round(ev.trainAcc * 100)}% · ${tr('Test', 'Test')}: <b>${Math.round(ev.testAcc * 100)}%</b>`;
      let diag = ev.verdict === 'sweet'
        ? tr('Equilibrio perfetto! Generalizza bene sui dati nuovi.', 'Sweet spot! Great generalization on unseen test data.')
        : ev.verdict === 'under'
          ? (isKnn
            ? tr('Underfitting! k è troppo alto e cancella i dettagli locali.', 'Underfitting! k is too large and blurs local patterns.')
            : tr('Underfitting! Troppi pochi tagli: il modello è troppo semplice.', 'Underfitting! Too few splits: the model is too simple.'))
          : (isKnn
            ? tr('Overfitting! k è troppo piccolo e copia gli errori del training!', 'Overfitting! k is too small and copies training noise!')
            : tr('Overfitting! Troppi tagli: ha memorizzato il rumore del training!', 'Overfitting! Too many splits: it memorized training noise!'));
      if (isEndless && !ev.pass) {
        diag += ' ' + tr('Serie azzerata! Prova una nuova sfida.', 'Streak reset! Try a fresh puzzle.');
      }
      resHTML = `<div class="o-res-top"><span class="o-stars">${st}</span><span>${scoreTxt}</span>${coinSpan}</div><div class="o-res-note">${diag}</div>`;
    }

    const last = this.li === CAPACITY_LEVELS.length - 1;
    const canNext = isEndless ? !!this.tested : (!last && this.host.isLevelOpen('trees', this.li + 1));
    const nextLbl = isEndless
      ? tr('Prossima sfida ∞', 'Next puzzle ∞')
      : (this.li === CAPACITY_LEVELS.length - 2 ? tr('Modalità infinita ∞', 'Infinity Mode ∞') : tr('Avanti', 'Next'));
    const lockTest = isEndless && !!this.tested;

    this.mount.innerHTML =
      streakBar +
      '<div class="cap-wrap">' +
        `<div class="cap-bar"><span id="cap-train-lbl">${trainBadge}</span><span class="cap-leg"><i class="dot-tr"></i>${tr('Training', 'Train')}${this.tested ? ` · <i class="dot-te"></i>${tr('Test', 'Test')}` : ''}</span></div>` +
        '<div class="cap-canvas-wrap"><canvas id="cap-canvas"></canvas></div>' +
        '<div class="cap-slider-box">' +
          `<div class="cap-slider-head"><span id="cap-sl-lbl">${slLbl}</span></div>` +
          `<input type="range" class="cap-range" id="cap-range" min="0" max="${slMax}" step="1" value="${slVal}" ${lockTest ? 'disabled' : ''}>` +
          `<div class="stk-ends"><span>${leftEnd}</span><span>${rightEnd}</span></div>` +
        '</div>' +
      '</div>' +
      '<div class="s-bottom">' +
        `<div class="o-result">${resHTML}</div>` +
        '<div class="s-actions">' +
          `<button class="btn olive big" id="cap-test" ${hasModel && !lockTest ? '' : 'disabled'}>${this.tested && !isEndless ? tr('Ritesta', 'Test again') : tr('Testa l\'IA', 'Test AI')}</button>` +
          `<button class="btn primary big${canNext ? ' ready' : ''}" id="cap-next" ${canNext ? '' : 'disabled'}>${nextLbl}</button>` +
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
    this.mount.querySelector('#cap-next')?.addEventListener('click', () => {
      if (isEndless) this.load(this.li, true);
      else if (this.li + 1 < CAPACITY_LEVELS.length) this.host.load(this.li + 1);
    });

    this.draw(curEv);
  }

  syncLive() {
    const lv = this.lv;
    const isKnn = lv.mode === 'knn';
    const hasModel = this.cap > 0;
    const title = isEn() ? lv.titleEn : lv.title;
    const curEv = hasModel ? evaluateCapacity(lv, this.data, this.cap) : null;

    let badge = title;
    if (hasModel) badge = isKnn ? `${title} · k = ${this.cap}` : `${title} · ${this.cap} ${this.cap === 1 ? tr('taglio', 'split') : tr('tagli', 'splits')}`;
    this.host.updateHeader(this.li, CAPACITY_LEVELS.length, badge, !!lv.endless);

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
    if (this.lv.endless && this.tested) return;
    const ev = evaluateCapacity(this.lv, this.data, this.cap);
    let earned = 0;
    if (this.lv.endless) {
      if (ev.pass) {
        this.streak += 1;
        earned = streakPay(this.streak);
        this.host.recordEndlessWin(earned);
      } else {
        this.streak = 0;
      }
    } else if (ev.pass) {
      earned = this.host.recordPass('trees', this.lv.id, ev.stars, ev.stars === 3 ? 8 : 6);
    }
    this.tested = { ...ev, earned };
    this.render();
  }

  draw(ev) {
    if (!this.canvas) return;
    const { ctx, W: w, H: h } = fitPixelCanvas(this.canvas);
    ctx.fillStyle = '#fbf7ef'; ctx.fillRect(0, 0, w, h);

    const padL = this.lv.mode === 'knn' ? 12 : 26, padR = 12, padT = 10, padB = 22;
    const pw = w - padL - padR, ph = h - padT - padB;
    const sx = (x) => padL + x * pw;
    const sy = (y) => padT + (1 - y) * ph;

    if (this.lv.mode === 'reg') {
      ctx.strokeStyle = '#e5ddce'; ctx.lineWidth = 1;
      for (let g = 0; g <= 4; g++) {
        const y = padT + (g / 4) * ph;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      }
      ctx.strokeStyle = '#6f7f84'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ph); ctx.lineTo(w - padR, padT + ph); ctx.stroke();

      if (this.tested && ev) {
        for (const p of this.data.test) {
          const px = sx(p.x), py = sy(p.y), predY = sy(ev.model.predict(p.x));
          ctx.strokeStyle = 'rgba(46, 134, 171, 0.40)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, predY); ctx.stroke();
          ctx.fillStyle = '#2e86ab';
          ctx.beginPath(); ctx.arc(px, py, 3.2, 0, Math.PI * 2); ctx.fill();
        }
      }
      for (const p of this.data.train) {
        ctx.fillStyle = '#5B3A29';
        ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 3.7, 0, Math.PI * 2); ctx.fill();
      }
      if (ev) {
        ctx.strokeStyle = '#e05a2b'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ev.model.leaves.forEach((lf, idx) => {
          const x0 = sx(lf.lo), x1 = sx(lf.hi), y = sy(lf.mean);
          if (idx === 0) ctx.moveTo(x0, y); else ctx.lineTo(x0, y);
          ctx.lineTo(x1, y);
        });
        ctx.stroke();
      }
      ctx.fillStyle = '#5B3A29'; ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(tr('Diametro / Input →', 'Input feature →'), padL + pw / 2, h - 5);
    } else if (this.lv.mode === 'cls') {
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
      if (this.tested && ev) {
        for (const p of this.data.test) {
          const ok = ev.model.predict(p.x, p.y) === p.c;
          const px = sx(p.x), py = sy(p.y);
          ctx.fillStyle = p.c === 1 ? '#2e7d32' : '#c93f32';
          ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
          if (!ok) { ctx.strokeStyle = '#22313a'; ctx.lineWidth = 1.5; ctx.strokeRect(px - 4.5, py - 4.5, 9, 9); }
        }
      }
      for (const p of this.data.train) {
        ctx.fillStyle = p.c === 1 ? '#4ca362' : '#d95338';
        ctx.strokeStyle = '#fbf7ef'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#5B3A29'; ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(tr('Regioni albero di decisione (2D)', 'Decision Tree Regions (2D)'), padL + pw / 2, h - 5);
    } else {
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
      if (this.tested && ev) {
        for (const p of this.data.test) {
          const ok = ev.model.predict(p.x, p.y) === p.c;
          const px = sx(p.x), py = sy(p.y);
          ctx.fillStyle = p.c === 1 ? '#4e7a34' : '#c93f32';
          ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
          if (!ok) { ctx.strokeStyle = '#22313a'; ctx.lineWidth = 1.4; ctx.strokeRect(px - 4.5, py - 4.5, 9, 9); }
        }
      }
      const ordered = this.data.train.slice().sort((a, b) => b.y - a.y);
      for (const p of ordered) drawMushroom(ctx, sx(p.x), sy(p.y), p.c === 1, false);
      ctx.fillStyle = '#5B3A29'; ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(tr('Funghi (marrone = buono, rosso = velenoso)', 'Mushrooms (brown = edible, red = toxic)'), padL + pw / 2, h - 5);
    }
  }
}
