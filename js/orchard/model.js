// Minigame 3: Il frutteto. Pure model: training + unseen test orchards, straight and circular
// fences, live region classification (learned on training, evaluated on test), stars and pay.
// No emoji, no L4 words.
import { CONFIG } from '../config.js';

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function boundaryGap(f, x, y) {
  if (f.type === 'circle') return Math.abs(Math.hypot(x - f.mx, y - f.my) - f.r);
  const dx = f.x2 - f.x1, dy = f.y2 - f.y1;
  return Math.abs(dy * (x - f.x1) - dx * (y - f.y1)) / Math.max(1e-9, Math.hypot(dx, dy));
}

function sampleBatch(lv, count, noiseCount, r, existing = []) {
  const items = [];
  const gap = lv.gap ?? 0.055;
  let tries = 0;
  const half = Math.ceil(count / 2);
  while (items.length < count && tries < 6000) {
    tries++;
    const x = 0.06 + r() * 0.88, y = 0.06 + r() * 0.88;
    if (lv.truth.some((f) => boundaryGap(f, x, y) < gap)) continue;
    const minD = tries < 2200 ? 0.095 : tries < 4000 ? 0.07 : 0.045;
    if (items.some((it) => Math.hypot(it.x - x, it.y - y) < minD)) continue;
    if (existing.some((it) => Math.hypot(it.x - x, it.y - y) < 0.042)) continue;
    const c = lv.zone(x, y);
    if (items.filter((it) => it.c === c).length >= half) continue;
    items.push({ x, y, c });
  }
  const kinds = new Set(items.map((it) => it.c));
  if (kinds.size < 2 && items.length) items[0].c = items[0].c === 'tree' ? 'goat' : 'tree';

  if (noiseCount > 0) {
    const far = items
      .map((it, i) => ({ i, c: it.c, d: Math.min(...lv.truth.map((f) => boundaryGap(f, it.x, it.y))) }))
      .sort((a, b) => b.d - a.d);
    for (let k = 0; k < noiseCount; k++) {
      const of = far.filter((f) => f.c === (k % 2 ? 'goat' : 'tree'));
      const pick = of[Math.floor(k / 2) * 2];
      if (pick) items[pick.i].c = pick.c === 'tree' ? 'goat' : 'tree';
    }
  }
  return items;
}

// Generate both the visible training sample and the hidden test orchard.
export function makeDataset(lv, seed = 1) {
  const r = rng(seed * 7919 + lv.id.length * 31 + 7);
  const train = sampleBatch(lv, lv.n, lv.noise || 0, r);
  const testNoise = Math.round(((lv.noise || 0) / Math.max(1, lv.n)) * (lv.testN || 24));
  const test = sampleBatch(lv, lv.testN || 24, testNoise, r, train);
  return { train, test };
}

// Backwards-compatible alias for tests/helpers needing one batch.
export const makeItems = (lv, seed = 1) => makeDataset(lv, seed).train;

// Which side of a fence (line or circle) a point falls on.
export function sideOf(f, x, y) {
  if (f.type === 'circle') return Math.hypot(x - f.mx, y - f.my) < f.r ? 1 : 0;
  return (f.x2 - f.x1) * (y - f.y1) - (f.y2 - f.y1) * (x - f.x1) < 0 ? 1 : 0;
}

export const pieceKey = (fences, x, y) => fences.map((f) => sideOf(f, x, y)).join('');

// Evaluate fences on a set of items; if `knownWinner` (Map from pieceKey -> 'tree'|'goat')
// is provided (for the unseen test batch), each piece keeps the label learned on training.
export function evaluate(items, fences, knownWinner = null) {
  const pieces = new Map();
  items.forEach((it, i) => {
    const k = pieceKey(fences, it.x, it.y);
    if (!pieces.has(k)) pieces.set(k, { tree: [], goat: [] });
    pieces.get(k)[it.c].push(i);
  });
  const winner = new Map();
  const wrong = [];
  for (const [k, p] of pieces) {
    const w = knownWinner && knownWinner.has(k)
      ? knownWinner.get(k)
      : (p.tree.length > p.goat.length ? 'tree' : 'goat');
    winner.set(k, w);
    for (const i of (w === 'tree' ? p.goat : p.tree)) wrong.push(i);
  }
  return { pieces, winner, wrong, score: items.length ? 1 - wrong.length / items.length : 1 };
}

// Score fences trained on `train` and evaluated on unseen `test`.
export function evaluateTrainTest(train, test, fences) {
  const tr = evaluate(train, fences);
  const te = evaluate(test, fences, tr.winner);
  return { train: tr, test: te };
}

export const bestScore = (lv, train, test = null) => (test ? evaluateTrainTest(train, test, lv.truth).test.score : evaluate(train, lv.truth).score);

export function starsFor(lv, score, best) {
  if (score < lv.pass) return 0;
  if (score >= best - 0.02) return 3;
  return score >= (lv.pass + best) / 2 ? 2 : 1;
}

export function payFor(lv, score, best, replay) {
  if (score < lv.pass) return 0;
  if (lv.endless) return CONFIG.ORCHARD.ENDLESS_PAY;
  const O = CONFIG.ORCHARD;
  const f = best > lv.pass ? Math.min(1, (score - lv.pass) / (best - lv.pass)) : 1;
  const coins = Math.round(O.MIN_PAY + (O.MAX_PAY - O.MIN_PAY) * f);
  return replay ? Math.round(coins * O.REPLAY_FACTOR) : coins;
}

// The part of a straight fence inside the unit square, or null.
export function clipToSquare(f) {
  const x1 = f.x1, y1 = f.y1, x2 = f.x2, y2 = f.y2;
  const dx = x2 - x1, dy = y2 - y1;
  let t0 = -1e9, t1 = 1e9;
  const test = (p, q) => {
    if (Math.abs(p) < 1e-12) return q >= 0;
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    return true;
  };
  if (!(test(-dx, x1) && test(dx, 1 - x1) && test(-dy, y1) && test(dy, 1 - y1))) return null;
  if (t1 < t0) return null;
  return [x1 + dx * t0, y1 + dy * t0, x1 + dx * t1, y1 + dy * t1];
}

// Two handle points inside the unit square for adjusting a straight fence.
export function lineHandles(f) {
  const seg = clipToSquare(f);
  if (!seg) return null;
  const [ax, ay, bx, by] = seg;
  return [
    { x: ax + (bx - ax) * 0.18, y: ay + (by - ay) * 0.18 },
    { x: ax + (bx - ax) * 0.82, y: ay + (by - ay) * 0.82 },
  ];
}

export function levelOpen(lab, i, levels, unlockAll = false) {
  return unlockAll || i === 0 || lab.passed.includes(levels[i - 1].id) || lab.passed.includes(levels[i].id);
}
