// Il bosco — "La guida dei funghi" (Part 2 of the Forest duo: Interactive k-NN & Feature Axes, 12 levels).
// Builds directly on La radura (Il gregge misterioso):
//   Act 1 (1-4): Understand k-NN (overfitting at k=1, underfitting at k=9, cleaning bad labels)
//   Act 2 (5-7): Separate mushrooms by choosing the right 2 feature axes
//   Act 3 (8-12): First find the good axes, THEN define the right number of neighbors k (+ clean outliers!)
import { CONFIG } from '../config.js';
import { fitPixelCanvas } from '../pixel.js';
import { withPixels, blit, size, spriteImgHTML } from '../weighing/sprites.js';
import { tr, isEn, FOREST_LEVELS_EN } from '../i18n.js';

export const KNN_HELP =
  '<h2>Il bosco · La guida dei funghi</h2>' +
  '<p>Seconda tappa dopo <b>La radura</b>! Prepara la <b>guida IA</b> della cercatrice con i <b>k vicini più prossimi</b> <em>(k-nearest neighbours)</em>: ogni fungo nuovo viene classificato guardando i <b>k</b> funghi più vicini sulla mappa.</p>' +
  '<p>Prima impari come funziona <b>k</b> (k = 1 insegue gli errori, k = 9 cancella le piccole radure), poi usi ciò che hai imparato nella Radura per <b>scegliere gli assi giusti</b> e infine combini <b>assi + numero di vicini k</b>!</p>' +
  '<p>Quando serve, tocca un fungo sospetto per rimuoverlo dalla guida, poi premi <b>Vai nel bosco</b>!</p>';

export function knnHelpHTML() {
  return tr(
    KNN_HELP,
    '<h2>The Woods · The Mushroom Guide</h2>' +
    '<p>Part 2 after <b>The Clearing</b>! Build the forager\'s <b>AI guide</b> using <b>k-nearest neighbors</b>: every new mushroom is classified by its <b>k</b> closest neighbors on the map.</p>' +
    '<p>First learn how <b>k</b> works (k = 1 chases errors, k = 9 erases small patches), then apply what you learned in The Clearing to <b>pick the best axes</b>, and finally combine <b>axes + neighbor count k</b>!</p>' +
    '<p>When allowed, tap a suspicious mushroom to remove it from the guide, then tap <b>Forage</b>!</p>',
  );
}

export const MUSH_FEATS = [
  { id: 'cap', label: 'Cappello' },
  { id: 'stem', label: 'Gambo' },
  { id: 'gill', label: 'Lamelle' },
  { id: 'smell', label: 'Odore' },
];
const MUSH_FEATS_EN = { cap: 'Cap', stem: 'Stem', gill: 'Gills', smell: 'Scent' };
const featLabel = (id) => (isEn() && MUSH_FEATS_EN[id] ? MUSH_FEATS_EN[id] : (MUSH_FEATS.find((t) => t.id === id)?.label || id));
const knnTitle = (lv) => (isEn() && FOREST_LEVELS_EN[lv.id] ? FOREST_LEVELS_EN[lv.id] : lv.title);
const KNN_HINTS_EN = {
  k_intro: 'Look at the colored neighbor zones and send the forager into the woods!',
  k_overfit: 'With k = 1, errors in the guide create wrong islands: try k = 3 or k = 5!',
  k_isole: 'With k = 9 the small edible mushroom patches vanish! Lower k.',
  k_pulisci: 'Just like in The Clearing, spot the mislabeled mushrooms: tap up to 3 to remove them!',
  k_misure: 'Cap and Stem don\'t separate these mushrooms: change the X and Y axes!',
  k_gambo_odore: 'Here the mushrooms form 4 patches: find the 2 traits that separate them!',
  k_cappello_lamelle: 'Stem and Scent mix everything up: find the 2 axes that separate edible mushrooms!',
  k_assi_overfit: '1. Find the right axes · 2. With k = 1 errors fool the guide: raise k!',
  k_assi_radure: '1. Find the axes revealing the 2 small clearings · 2. Lower k so they don\'t vanish!',
  k_assi_fascia: '1. Pick the right axes · 2. k = 1 chases errors and k = 9 is too broad: find the balance!',
  k_nebbia: '1. Find the 2 signal axes · 2. Clean the mislabeled errors · 3. Pick the right k!',
  k_matese: 'Final challenge: pick the right axes, clean the 3 errors, and choose the perfect k!',
};
const knnHint = (lv) => (isEn() && KNN_HINTS_EN[lv.id] ? KNN_HINTS_EN[lv.id] : lv.hint);

const P = (c, cap, stem, scap, sstem = scap, extra = {}) => ({
  c,
  m: { cap, stem, gill: extra.gill ?? 0.5, smell: extra.smell ?? 0.5 },
  s: { cap: scap, stem: sstem, gill: extra.sgill ?? 0.22, smell: extra.ssmell ?? 0.22 },
});

export const KNN_LEVELS = [
  // ---- Act 1: Understand k-NN (fixed axes Cappello x Gambo) ----
  {
    id: 'k_intro', title: 'Prima guida', known: 7, testN: 8, cleanBudget: 0, startK: 1,
    chooseAxes: false, startAxes: ['cap', 'stem'], signal: ['cap', 'stem'], pass: 0.85,
    hint: 'Guarda le zone colorate dei vicini e manda la cercatrice nel bosco!',
    patches: [P('good', 0.72, 0.68, 0.08), P('bad', 0.28, 0.3, 0.08)],
    mislabeled: [],
  },
  {
    id: 'k_overfit', title: 'Scegli il k giusto', known: 7, testN: 10, cleanBudget: 0, startK: 1,
    chooseAxes: false, startAxes: ['cap', 'stem'], signal: ['cap', 'stem'], pass: 0.85,
    hint: 'Con k = 1 gli errori nella guida creano isole sbagliate: prova k = 3 o k = 5!',
    patches: [P('good', 0.72, 0.68, 0.085), P('bad', 0.28, 0.32, 0.085)],
    mislabeled: [
      { c: 'bad', f: { cap: 0.72, stem: 0.68, gill: 0.5, smell: 0.5 } },
      { c: 'bad', f: { cap: 0.66, stem: 0.73, gill: 0.5, smell: 0.5 } },
      { c: 'bad', f: { cap: 0.77, stem: 0.63, gill: 0.5, smell: 0.5 } },
      { c: 'good', f: { cap: 0.28, stem: 0.32, gill: 0.5, smell: 0.5 } },
      { c: 'good', f: { cap: 0.23, stem: 0.27, gill: 0.5, smell: 0.5 } },
      { c: 'good', f: { cap: 0.34, stem: 0.36, gill: 0.5, smell: 0.5 } },
    ],
  },
  {
    id: 'k_isole', title: 'Piccole radure', known: 4, testN: 10, cleanBudget: 0, startK: 9,
    chooseAxes: false, startAxes: ['cap', 'stem'], signal: ['cap', 'stem'], pass: 0.85,
    hint: 'Con k = 9 le piccole macchie di porcini spariscono! Abbassa k.',
    patches: [
      P('good', 0.22, 0.76, 0.055), P('good', 0.78, 0.24, 0.055),
      P('bad', 0.5, 0.5, 0.08), P('bad', 0.78, 0.78, 0.07), P('bad', 0.22, 0.24, 0.07),
    ],
    mislabeled: [],
  },
  {
    id: 'k_pulisci', title: 'Errori nella guida', known: 5, testN: 10, cleanBudget: 3, startK: 3,
    chooseAxes: false, startAxes: ['cap', 'stem'], signal: ['cap', 'stem'], pass: 0.85,
    hint: 'Come nella Radura, trova gli intrusi: tocca fino a 3 funghi etichettati male!',
    patches: [P('good', 0.72, 0.66, 0.07), P('bad', 0.28, 0.34, 0.07)],
    mislabeled: [
      { c: 'bad', f: { cap: 0.70, stem: 0.66, gill: 0.5, smell: 0.5 } },
      { c: 'bad', f: { cap: 0.74, stem: 0.65, gill: 0.5, smell: 0.5 } },
      { c: 'bad', f: { cap: 0.72, stem: 0.69, gill: 0.5, smell: 0.5 } },
    ],
  },

  // ---- Act 2: Separate mushrooms by axis (building on La radura!) ----
  {
    id: 'k_misure', title: 'Scegli le misure', known: 8, testN: 10, cleanBudget: 0, startK: 3,
    chooseAxes: true, startAxes: ['cap', 'stem'], signal: ['gill', 'smell'], pass: 0.85,
    hint: 'Cappello e Gambo qui non separano i funghi: cambia gli assi X e Y!',
    patches: [
      P('good', 0.5, 0.5, 0.22, 0.22, { gill: 0.24, smell: 0.76, sgill: 0.06, ssmell: 0.06 }),
      P('bad', 0.5, 0.5, 0.22, 0.22, { gill: 0.76, smell: 0.24, sgill: 0.06, ssmell: 0.06 }),
    ],
    mislabeled: [],
  },
  {
    id: 'k_gambo_odore', title: 'Profumo di sottobosco', known: 6, testN: 10, cleanBudget: 0, startK: 3,
    chooseAxes: true, startAxes: ['cap', 'gill'], signal: ['stem', 'smell'], pass: 0.85,
    hint: 'Qui i funghi formano 4 gruppi: trova le 2 misure che li separano!',
    patches: [
      P('good', 0.5, 0.24, 0.22, 0.055, { gill: 0.5, smell: 0.76, sgill: 0.22, ssmell: 0.055 }),
      P('good', 0.5, 0.76, 0.22, 0.055, { gill: 0.5, smell: 0.24, sgill: 0.22, ssmell: 0.055 }),
      P('bad', 0.5, 0.24, 0.22, 0.055, { gill: 0.5, smell: 0.24, sgill: 0.22, ssmell: 0.055 }),
      P('bad', 0.5, 0.76, 0.22, 0.055, { gill: 0.5, smell: 0.76, sgill: 0.22, ssmell: 0.055 }),
    ],
    mislabeled: [],
  },
  {
    id: 'k_cappello_lamelle', title: 'Sotto il cappello', known: 7, testN: 10, cleanBudget: 0, startK: 3,
    chooseAxes: true, startAxes: ['stem', 'smell'], signal: ['cap', 'gill'], pass: 0.85,
    hint: 'Gambo e Odore confondono tutto: cerca i 2 assi dove i porcini si separano!',
    patches: [
      P('good', 0.24, 0.5, 0.06, 0.22, { gill: 0.24, smell: 0.5, sgill: 0.06, ssmell: 0.22 }),
      P('good', 0.76, 0.5, 0.06, 0.22, { gill: 0.76, smell: 0.5, sgill: 0.06, ssmell: 0.22 }),
      P('bad', 0.5, 0.5, 0.09, 0.22, { gill: 0.5, smell: 0.5, sgill: 0.09, ssmell: 0.22 }),
    ],
    mislabeled: [],
  },

  // ---- Act 3: First find the good axes, THEN define the right number of neighbors k (+ clean outliers!) ----
  {
    id: 'k_assi_overfit', title: 'Assi e falsi amici', known: 8, testN: 12, cleanBudget: 0, startK: 1,
    chooseAxes: true, startAxes: ['cap', 'stem'], signal: ['gill', 'smell'], pass: 0.85,
    hint: '1. Trova gli assi giusti · 2. Con k = 1 gli errori ingannano la guida: alza k!',
    patches: [
      P('good', 0.5, 0.5, 0.22, 0.22, { gill: 0.72, smell: 0.72, sgill: 0.085, ssmell: 0.085 }),
      P('bad', 0.5, 0.5, 0.22, 0.22, { gill: 0.28, smell: 0.28, sgill: 0.085, ssmell: 0.085 }),
    ],
    mislabeled: [
      { c: 'bad', f: { cap: 0.5, stem: 0.5, gill: 0.72, smell: 0.72 } },
      { c: 'bad', f: { cap: 0.5, stem: 0.5, gill: 0.66, smell: 0.77 } },
      { c: 'good', f: { cap: 0.5, stem: 0.5, gill: 0.28, smell: 0.28 } },
      { c: 'good', f: { cap: 0.5, stem: 0.5, gill: 0.23, smell: 0.34 } },
    ],
  },
  {
    id: 'k_assi_radure', title: 'Radure nascoste', known: 4, testN: 12, cleanBudget: 0, startK: 9,
    chooseAxes: true, startAxes: ['gill', 'stem'], signal: ['cap', 'smell'], pass: 0.85,
    hint: '1. Trova gli assi che mostrano le 2 piccole radure · 2. Abbassa k per non cancellarle!',
    patches: [
      P('good', 0.22, 0.5, 0.055, 0.22, { gill: 0.5, smell: 0.78, sgill: 0.22, ssmell: 0.055 }),
      P('good', 0.78, 0.5, 0.055, 0.22, { gill: 0.5, smell: 0.22, sgill: 0.22, ssmell: 0.055 }),
      P('bad', 0.5, 0.5, 0.08, 0.22, { gill: 0.5, smell: 0.5, sgill: 0.22, ssmell: 0.08 }),
      P('bad', 0.22, 0.5, 0.065, 0.22, { gill: 0.5, smell: 0.22, sgill: 0.22, ssmell: 0.065 }),
      P('bad', 0.78, 0.5, 0.065, 0.22, { gill: 0.5, smell: 0.78, sgill: 0.22, ssmell: 0.065 }),
    ],
    mislabeled: [],
  },
  {
    id: 'k_assi_fascia', title: 'Equilibrio dei vicini', known: 4, testN: 12, cleanBudget: 0, startK: 9,
    chooseAxes: true, startAxes: ['cap', 'gill'], signal: ['stem', 'smell'], pass: 0.85,
    hint: '1. Scegli gli assi giusti · 2. k = 1 insegue gli errori e k = 9 è troppo largo: trova la via di mezzo!',
    patches: [
      P('good', 0.5, 0.24, 0.22, 0.055, { gill: 0.5, smell: 0.76, sgill: 0.22, ssmell: 0.055 }),
      P('good', 0.5, 0.76, 0.22, 0.055, { gill: 0.5, smell: 0.24, sgill: 0.22, ssmell: 0.055 }),
      P('bad', 0.5, 0.5, 0.22, 0.07, { gill: 0.5, smell: 0.5, sgill: 0.22, ssmell: 0.07 }),
      P('bad', 0.5, 0.24, 0.22, 0.06, { gill: 0.5, smell: 0.24, sgill: 0.22, ssmell: 0.06 }),
      P('bad', 0.5, 0.76, 0.22, 0.06, { gill: 0.5, smell: 0.76, sgill: 0.22, ssmell: 0.06 }),
      P('bad', 0.5, 0.5, 0.22, 0.07, { gill: 0.5, smell: 0.5, sgill: 0.22, ssmell: 0.07 }),
    ],
    mislabeled: [
      { c: 'bad', f: { cap: 0.5, stem: 0.24, gill: 0.5, smell: 0.76 } },
      { c: 'bad', f: { cap: 0.5, stem: 0.76, gill: 0.5, smell: 0.24 } },
      { c: 'good', f: { cap: 0.5, stem: 0.50, gill: 0.5, smell: 0.50 } },
      { c: 'good', f: { cap: 0.5, stem: 0.24, gill: 0.5, smell: 0.24 } },
      { c: 'good', f: { cap: 0.5, stem: 0.76, gill: 0.5, smell: 0.76 } },
    ],
  },
  {
    id: 'k_nebbia', title: 'Nebbia nel bosco', known: 6, testN: 12, cleanBudget: 3, startK: 1,
    chooseAxes: true, startAxes: ['cap', 'gill'], signal: ['stem', 'smell'], pass: 0.85,
    hint: '1. Trova le 2 misure giuste · 2. Pulisci gli errori · 3. Scegli k!',
    patches: [
      P('good', 0.5, 0.26, 0.22, 0.065, { gill: 0.5, smell: 0.76, sgill: 0.22, ssmell: 0.065 }),
      P('bad', 0.5, 0.74, 0.22, 0.065, { gill: 0.5, smell: 0.24, sgill: 0.22, ssmell: 0.065 }),
    ],
    mislabeled: [
      { c: 'bad', f: { cap: 0.5, stem: 0.25, gill: 0.5, smell: 0.75 } },
      { c: 'bad', f: { cap: 0.5, stem: 0.28, gill: 0.5, smell: 0.78 } },
      { c: 'good', f: { cap: 0.5, stem: 0.74, gill: 0.5, smell: 0.24 } },
    ],
  },
  {
    id: 'k_matese', title: 'Gran raccolta', known: 4, testN: 12, cleanBudget: 3, startK: 9,
    chooseAxes: true, startAxes: ['cap', 'stem'], signal: ['gill', 'smell'], pass: 0.83,
    hint: 'Sfida finale: trova gli assi giusti, pulisci i 3 errori e imposta il k perfetto!',
    patches: [
      P('good', 0.5, 0.5, 0.22, 0.22, { gill: 0.22, smell: 0.78, sgill: 0.055, ssmell: 0.055 }),
      P('good', 0.5, 0.5, 0.22, 0.22, { gill: 0.78, smell: 0.78, sgill: 0.055, ssmell: 0.055 }),
      P('bad', 0.5, 0.5, 0.22, 0.22, { gill: 0.5, smell: 0.42, sgill: 0.14, ssmell: 0.08 }),
      P('bad', 0.5, 0.5, 0.22, 0.22, { gill: 0.5, smell: 0.78, sgill: 0.06, ssmell: 0.06 }),
    ],
    mislabeled: [
      { c: 'bad', f: { cap: 0.5, stem: 0.5, gill: 0.22, smell: 0.78 } },
      { c: 'bad', f: { cap: 0.5, stem: 0.5, gill: 0.78, smell: 0.77 } },
      { c: 'good', f: { cap: 0.5, stem: 0.5, gill: 0.5, smell: 0.42 } },
    ],
  },
];

// ------------------------------------------------------------------ Pure KNN model
function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function samplePatch(p, gauss) {
  const f = {};
  for (const ft of MUSH_FEATS) f[ft.id] = clamp(p.m[ft.id] + gauss() * p.s[ft.id], 0.05, 0.95);
  return { c: p.c, f };
}

export function makeKnnData(lv, seed = 1) {
  const r = rng(seed * 40503 + lv.id.length * 19);
  const gauss = () => { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
  const train = [];
  for (const p of lv.patches) {
    for (let i = 0; i < lv.known; i++) train.push({ ...samplePatch(p, gauss), id: train.length, noisy: false });
  }
  for (const m of lv.mislabeled) {
    train.push({ c: m.c, f: { ...m.f }, id: train.length, noisy: true });
  }
  const goods = lv.patches.filter((p) => p.c === 'good');
  const bads = lv.patches.filter((p) => p.c === 'bad');
  const test = [];
  for (let i = 0; i < lv.testN; i++) {
    const src = i % 2 === 0 ? goods : bads;
    const p = src[Math.floor(r() * src.length)];
    test.push({ ...samplePatch(p, gauss), id: i });
  }
  return { train, test };
}

export function knnNearest(activeTrain, f, ax, ay, k) {
  return activeTrain
    .map((m) => ({ m, d: Math.hypot(m.f[ax] - f[ax], m.f[ay] - f[ay]) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, Math.min(k, activeTrain.length));
}

export function knnPredict(activeTrain, f, ax, ay, k) {
  const nn = knnNearest(activeTrain, f, ax, ay, k);
  const good = nn.filter((x) => x.m.c === 'good').length;
  return { pred: good * 2 >= nn.length ? 'good' : 'bad', nn };
}

export function evaluateKnn(lv, train, test, removedIds, ax, ay, k) {
  const active = train.filter((m) => !removedIds.has(m.id));
  if (!active.length) return { right: 0, total: test.length, acc: 0, aches: 0, basket: 0, pass: false, stars: 0, results: [] };
  let right = 0, aches = 0, basket = 0;
  const results = test.map((t) => {
    const { pred, nn } = knnPredict(active, t.f, ax, ay, k);
    const ok = pred === t.c;
    if (ok) right += 1;
    if (pred === 'good' && t.c === 'good') basket += 1;
    if (pred === 'good' && t.c === 'bad') aches += 1;
    return { item: t, pred, ok, nn };
  });
  const acc = test.length ? right / test.length : 1;
  const trainRight = active.filter((m) => knnPredict(active, m.f, ax, ay, k).pred === m.c).length;
  const trainAcc = active.length ? trainRight / active.length : 1;
  const pass = acc >= lv.pass;
  const stars = !pass ? 0 : acc >= 0.95 ? 3 : acc >= (lv.pass + 1) / 2 ? 2 : 1;
  return { right, total: test.length, acc, trainAcc, aches, basket, pass, stars, results };
}

// ------------------------------------------------------------------ Interactive Controller
export class KnnGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
    this.animTimer = null;
  }

  get levels() { return KNN_LEVELS; }
  get st() { return this.host.optState('knn'); }

  load(i) {
    clearInterval(this.animTimer);
    this.li = i;
    this.lv = KNN_LEVELS[i];
    const d = makeKnnData(this.lv, i + 1);
    this.train = d.train;
    this.test = d.test;
    this.removed = new Set();
    this.k = this.lv.startK;
    this.ax = this.lv.startAxes[0];
    this.ay = this.lv.startAxes[1];
    this.evalRes = null;
    this.stepIdx = -1;
    this.render();
  }

  setAxis(which, fid) {
    clearInterval(this.animTimer);
    this.evalRes = null; this.stepIdx = -1;
    if (which === 'x') { if (fid === this.ay) this.ay = this.ax; this.ax = fid; }
    else { if (fid === this.ax) this.ax = this.ay; this.ay = fid; }
    this.render();
  }

  plotGeo() {
    const r = this.canvas.getBoundingClientRect();
    const m = { l: 26, r: 10, t: 10, b: 24 };
    const side = Math.min(r.width - m.l - m.r, r.height - m.t - m.b);
    const x0 = m.l + (r.width - m.l - m.r - side) / 2;
    const y0 = m.t + (r.height - m.t - m.b - side) / 2;
    return { r, x0, y0, s: Math.max(10, side) };
  }

  onTapCanvas(e) {
    if (this.lv.cleanBudget <= 0 || this.stepIdx >= 0) return;
    if (this.evalRes) this.evalRes = null;
    const g = this.plotGeo();
    const px = e.clientX - g.r.left, py = e.clientY - g.r.top;
    let best = -1, bd = 20;
    for (const m of this.train) {
      const mx = g.x0 + m.f[this.ax] * g.s, my = g.y0 + (1 - m.f[this.ay]) * g.s;
      const d = Math.hypot(mx - px, my - py);
      if (d < bd) { bd = d; best = m.id; }
    }
    if (best < 0) return;
    if (this.removed.has(best)) this.removed.delete(best);
    else if (this.removed.size < this.lv.cleanBudget) this.removed.add(best);
    this.draw();
    this.renderStatus();
  }

  runTrail() {
    clearInterval(this.animTimer);
    const res = evaluateKnn(this.lv, this.train, this.test, this.removed, this.ax, this.ay, this.k);
    this.evalRes = res;
    this.stepIdx = 0;
    this.draw();
    this.renderStatus();
    this.animTimer = setInterval(() => {
      this.stepIdx += 1;
      if (this.stepIdx >= res.results.length) {
        clearInterval(this.animTimer);
        this.stepIdx = res.results.length;
        if (res.pass) {
          const replay = this.st.passed.includes(this.lv.id);
          const coins = Math.round((res.stars === 3 ? 10 : res.stars === 2 ? 7 : 5) * (replay ? CONFIG.FOREST.REPLAY_FACTOR : 1));
          const earned = this.host.recordPass('knn', this.lv.id, res.stars, coins);
          res.coins = earned ?? coins;
        }
        this.draw();
        this.renderStatus();
        return;
      }
      this.draw();
      this.renderStatus();
    }, 420);
  }

  draw() {
    if (!this.canvas || !this.lv) return;
    const { ctx, W, H } = fitPixelCanvas(this.canvas);
    ctx.clearRect(0, 0, W, H);
    const g = this.plotGeo();
    const active = this.train.filter((m) => !this.removed.has(m.id));
    const curStep = this.evalRes && this.stepIdx >= 0 && this.stepIdx < this.evalRes.results.length
      ? this.evalRes.results[this.stepIdx] : null;

    withPixels(ctx, (k) => {
      const gx = Math.round(g.x0 * k), gy = Math.round(g.y0 * k), gs = Math.round(g.s * k);
      // 1. Live KNN decision-region map (square metric!)
      const step = 6;
      for (let py = 0; py < gs; py += step) {
        for (let px = 0; px < gs; px += step) {
          const ux = (px + step / 2) / gs, uy = 1 - (py + step / 2) / gs;
          const pt = { [this.ax]: ux, [this.ay]: uy };
          const { pred } = knnPredict(active, pt, this.ax, this.ay, this.k);
          ctx.fillStyle = pred === 'good' ? '#dfcfad' : '#ebc6bc';
          ctx.fillRect(gx + px, gy + py, step, step);
        }
      }

      // Axes
      ctx.fillStyle = '#3a4850';
      ctx.fillRect(gx - 2, gy, 2, gs + 2);
      ctx.fillRect(gx - 2, gy + gs, gs + 2, 2);

      // Active test mushroom's k nearest neighbours + circle
      if (curStep) {
        const cx = Math.round((g.x0 + curStep.item.f[this.ax] * g.s) * k);
        const cy = Math.round((g.y0 + (1 - curStep.item.f[this.ay]) * g.s) * k);
        for (const n of curStep.nn) {
          const nx = Math.round((g.x0 + n.m.f[this.ax] * g.s) * k);
          const ny = Math.round((g.y0 + (1 - n.m.f[this.ay]) * g.s) * k);
          const len = Math.max(1, Math.round(Math.hypot(nx - cx, ny - cy)));
          ctx.fillStyle = n.m.c === 'good' ? '#6b4f38' : '#b85a47';
          for (let t = 0; t <= len; t += 3) {
            ctx.fillRect(Math.round(cx + (nx - cx) * t / len), Math.round(cy + (ny - cy) * t / len), 2, 2);
          }
        }
        const far = curStep.nn[curStep.nn.length - 1];
        if (far) {
          const rad = Math.round(far.d * gs) + 4;
          const nPts = Math.max(28, Math.round(rad * 1.6));
          ctx.fillStyle = '#f5ca63';
          for (let i = 0; i < nPts; i++) {
            if (i % 3 === 2) continue;
            const a = (i / nPts) * Math.PI * 2;
            ctx.fillRect(Math.round(cx + Math.cos(a) * rad), Math.round(cy + Math.sin(a) * rad), 2, 2);
          }
        }
      }

      // Training mushrooms on the guide board
      for (const m of this.train) {
        const px = Math.round((g.x0 + m.f[this.ax] * g.s) * k);
        const py = Math.round((g.y0 + (1 - m.f[this.ay]) * g.s) * k);
        const name = m.c === 'good' ? 'mdot_good' : 'mdot_bad';
        const [mw, mh] = size(name);
        if (this.removed.has(m.id)) {
          ctx.fillStyle = 'rgba(58,72,80,0.3)';
          ctx.fillRect(px - 6, py - 6, 12, 12);
          ctx.fillStyle = '#b85a47';
          ctx.fillRect(px - 5, py - 1, 10, 2);
        } else {
          blit(ctx, name, px - mw, py - mh, false, 2);
        }
      }

      // Revealed test mushrooms so far
      if (this.evalRes && this.stepIdx >= 0) {
        const shown = this.evalRes.results.slice(0, Math.min(this.stepIdx + 1, this.evalRes.results.length));
        for (const r of shown) {
          const px = Math.round((g.x0 + r.item.f[this.ax] * g.s) * k);
          const py = Math.round((g.y0 + (1 - r.item.f[this.ay]) * g.s) * k);
          ctx.fillStyle = r.ok ? '#3f7a52' : '#d8604c';
          ctx.fillRect(px - 5, py - 5, 10, 10);
          ctx.fillStyle = '#fbf7ef';
          ctx.fillRect(px - 3, py - 3, 6, 6);
          ctx.fillStyle = r.item.c === 'good' ? '#8b6849' : '#d8604c';
          ctx.fillRect(px - 2, py - 2, 4, 4);
        }
      }
    });

    const xl = featLabel(this.ax);
    const yl = featLabel(this.ay);
    ctx.font = '700 12px "Chakra Petch", system-ui, sans-serif';
    ctx.fillStyle = '#3a4850';
    ctx.textAlign = 'right'; ctx.textBaseline = 'top';
    ctx.fillText(`${xl} →`, g.x0 + g.s, g.y0 + g.s + 6);
    ctx.save(); ctx.translate(g.x0 - 8, g.y0 + g.s); ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(`${yl} →`, 0, 0); ctx.restore();
  }

  renderStatus() {
    const box = this.mount.querySelector('#fk-status');
    const nextBtn = this.mount.querySelector('#fk-next');
    if (!box) return;
    const lv = this.lv;
    if (!this.evalRes) {
      const cNote = lv.cleanBudget > 0 ? `${tr('Rimossi', 'Removed')} ${this.removed.size}/${lv.cleanBudget} · ` : '';
      box.innerHTML = `<div class="o-hint"><span>${cNote}k = ${this.k}</span><span class="rl-hint-sub">${knnHint(lv)}</span></div>`;
    } else if (this.stepIdx < this.evalRes.results.length) {
      const cur = this.evalRes.results[this.stepIdx];
      const txt = cur.ok
        ? tr('Classificato giusto!', 'Classified right!')
        : (cur.pred === 'good'
          ? tr('Ahi! Velenoso nel cestino!', 'Ouch! Poisonous one in the basket!')
          : tr('Porcino lasciato nel bosco...', 'Edible mushroom left behind...'));
      box.innerHTML = `<div class="o-hint"><span>${tr('Fungo', 'Mushroom')} ${this.stepIdx + 1}/${this.evalRes.total}</span><span class="rl-hint-sub">${txt}</span></div>`;
    } else {
      const r = this.evalRes;
      const pct = Math.round(r.acc * 100);
      const stars = [0, 1, 2].map((s) => `<span class="o-star${s < r.stars ? ' on' : ''}"></span>`).join('');
      const tPct = Math.round((r.trainAcc ?? 1) * 100);
      const fitNote = !r.pass && this.k === 1 && tPct >= 95
        ? tr(' · Overfitting (k=1 memorizza gli errori!)', ' · Overfitting (k=1 memorizes errors!)')
        : !r.pass && this.k >= 7
          ? tr(' · Underfitting (k troppo grande cancella le piccole zone!)', ' · Underfitting (k too large erases small patches!)')
          : '';
      box.innerHTML =
        `<div class="o-row"><b>${tr('Train:', 'Train:')} ${tPct}% · ${tr('Test:', 'Test:')} ${r.right}/${r.total} (${pct}%)</b>` +
        `${r.pass ? `<span class="o-stars">${stars}</span>` : ''}` +
        `${r.coins ? `<b class="o-coins">+${r.coins} ${spriteImgHTML('u_coin', 16, 16)}</b>` : ''}` +
        `<span class="o-mark">${spriteImgHTML(r.pass ? 'u_yes' : 'u_noRed', 20, 20)}</span></div>` +
        (fitNote ? `<div class="o-res-note">${fitNote.slice(3)}</div>` : '');
    }
    const canNext = (this.st.passed.includes(lv.id) || this.host.unlockAll) && this.li < KNN_LEVELS.length - 1;
    if (nextBtn) nextBtn.disabled = !canNext;
    this.host.updateHeader(this.li, KNN_LEVELS.length, `k = ${this.k}`);
  }

  render() {
    const lv = this.lv;
    const kBtns = [1, 3, 5, 7, 9].map((v) =>
      `<button class="btn rl-pill${this.k === v ? ' on' : ''}" data-k="${v}">k=${v}</button>`,
    ).join('');
    const axRow = (which, cur) =>
      `<div class="rl-row"><span class="rl-lbl">${tr('Asse', 'Axis')} ${which.toUpperCase()}</span><div class="rl-pills">` +
      MUSH_FEATS.map((f) => `<button class="btn rl-pill${cur === f.id ? ' on' : ''}" data-ax="${which}" data-f="${f.id}">${featLabel(f.id)}</button>`).join('') +
      '</div></div>';

    this.mount.innerHTML =
      `<div class="rl-stage"><div class="rl-head"><b>${knnTitle(lv)}</b>` +
      `<span class="fk-leg">${spriteImgHTML('mdot_good', 14, 12)} ${tr('porcino', 'edible')} · ${spriteImgHTML('mdot_bad', 14, 12)} ${tr('velenoso', 'poisonous')}</span></div>` +
      `<div class="rl-canvas-wrap fk-canvas-wrap"><canvas id="fk-canvas"></canvas></div>` +
      `<div class="rl-controls">` +
      `${lv.chooseAxes ? axRow('x', this.ax) + axRow('y', this.ay) : ''}` +
      `<div class="rl-row"><span class="rl-lbl">${tr('Vicini (k)', 'Neighbors (k)')}</span><div class="rl-pills">${kBtns}</div></div>` +
      `</div></div>` +
      `<div class="s-bottom"><div class="o-result" id="fk-status"></div>` +
      `<div class="s-actions">` +
      `<button class="btn primary big" id="fk-run">${tr('Vai nel bosco', 'Forage')}</button>` +
      `<button class="btn olive big" id="fk-next" disabled>${tr('Avanti', 'Next')}</button>` +
      '</div></div>';

    this.canvas = this.mount.querySelector('#fk-canvas');
    this.canvas.addEventListener('pointerdown', (e) => this.onTapCanvas(e));
    this.mount.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => {
      clearInterval(this.animTimer);
      this.k = Number(b.dataset.k);
      this.evalRes = null; this.stepIdx = -1;
      this.render();
    }));
    this.mount.querySelectorAll('[data-ax]').forEach((b) => b.addEventListener('click', () => this.setAxis(b.dataset.ax, b.dataset.f)));
    this.mount.querySelector('#fk-run').addEventListener('click', () => this.runTrail());
    this.mount.querySelector('#fk-next').addEventListener('click', () => this.host.load(this.li + 1));
    this.draw();
    this.renderStatus();
  }
}
