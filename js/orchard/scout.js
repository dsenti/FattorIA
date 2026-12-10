// Station 4 · Tab 2: Foggy Orchard (Active Sampling & Unlimited Fences, 10 levels).
// The orchard starts hidden under drifting layered pixel clouds. Tap spots through the clouds
// (using a limited sampling budget) to reveal whether each spot has apple trees or sheep, then
// draw straight (edge-to-edge) or round fences! Locking parts the clouds to reveal the hidden
// test map — and any unfenced sheep dash over and chomp the unprotected apple trees!
// No emoji, no L4 words.
import { PX } from '../pixel.js';
import { spriteImgHTML } from '../weighing/sprites.js';
import { evaluate, evaluateTrainTest, pieceKey } from './model.js';
import { tr, isEn } from '../i18n.js';

function makeFence(type, x1, y1, x2, y2) {
  if (type === 'circle') {
    const r = Math.hypot(x2 - x1, y2 - y1);
    return r >= 0.04 ? { type: 'circle', mx: x1, my: y1, r } : null;
  }
  return Math.hypot(x2 - x1, y2 - y1) >= 0.04 ? { type: 'line', x1, y1, x2, y2 } : null;
}

function classifyPoint(fences, winnerMap, x, y) {
  const k = pieceKey(fences, x, y);
  return winnerMap.get(k) || 'goat';
}

// Clip an infinite straight fence through (x1,y1)-(x2,y2) onto the plot edges [0..w] x [0..h].
function clipLineToBox(x1, y1, x2, y2, w, h) {
  const dx = x2 - x1, dy = y2 - y1;
  if (Math.hypot(dx, dy) < 1e-6) return null;
  const ts = [];
  if (Math.abs(dx) > 1e-6) {
    for (const bx of [0, w]) {
      const t = (bx - x1) / dx;
      const y = y1 + t * dy;
      if (y >= -1 && y <= h + 1) ts.push({ t, x: bx, y: Math.max(0, Math.min(h, y)) });
    }
  }
  if (Math.abs(dy) > 1e-6) {
    for (const by of [0, h]) {
      const t = (by - y1) / dy;
      const x = x1 + t * dx;
      if (x >= -1 && x <= w + 1) ts.push({ t, x: Math.max(0, Math.min(w, x)), y: by });
    }
  }
  if (ts.length < 2) return null;
  ts.sort((a, b) => a.t - b.t);
  return { ax: ts[0].x, ay: ts[0].y, bx: ts[ts.length - 1].x, by: ts[ts.length - 1].y };
}

export function scoutHelpHTML() {
  return tr(
    '<h2>Frutteto nebbioso · Campiona i dati!</h2>' +
    '<p>Il frutteto è coperto dalle <b>nuvole</b>! Hai un numero limitato di <b>esplorazioni</b>: tocca i punti che vuoi osservare per scoprire se sotto ci sono <b>alberi</b> o <b>pecore</b>.</p>' +
    '<p>Scegli bene dove campionare per capire dov\'è il <b>confine di decisione</b> <em>(decision boundary)</em>, poi passa a <b>Recinto dritto</b> o <b>Recinto tondo</b> (puoi metterne quanti vuoi!).</p>' +
    '<p>Quando tocchi <b>Blocca e scopri</b>, le nuvole si aprono: se una pecora può raggiungere un albero senza recinto in mezzo, lo mangia!</p>',
    '<h2>Foggy Orchard · Sample Your Data!</h2>' +
    '<p>The orchard is hidden under <b>clouds</b>! You have a limited <b>sampling budget</b>: tap spots in the clouds to reveal whether <b>trees</b> or <b>sheep</b> live there.</p>' +
    '<p>Sample smartly to locate the hidden boundary, then switch to <b>Straight</b> or <b>Round</b> fence (unlimited fences!).</p>' +
    '<p>When you tap <b>Lock & Reveal</b>, the clouds part: any sheep not fenced off from trees will rush over and eat them!</p>',
  );
}

const C = (mx, my, r) => ({ type: 'circle', mx, my, r });
const inCirc = (c, x, y) => Math.hypot(x - c.mx, y - c.my) < c.r;

// Non-obvious evocative Alpine names so players must actively scout to discover the shape!
export const SCOUT_LEVELS = [
  {
    id: 'sc_meta', budget: 8, testN: 40, pass: 0.82,
    title: 'Nebbia del mattino', titleEn: 'Morning Mist',
    hint: 'Esplora tra le nuvole per scoprire dove vivono alberi e pecore, poi traccia il recinto!',
    hintEn: 'Sample through the clouds to discover where trees and sheep live, then draw your fence!',
    zone: (x) => (x < 0.44 ? 'tree' : 'goat'),
  },
  {
    id: 'sc_diagonale', budget: 9, testN: 42, pass: 0.82,
    title: 'Prato d\'alta quota', titleEn: 'High Meadow',
    hint: 'Pochi campioni ben scelti ti fanno capire come corre il confine nascosto.',
    hintEn: 'A few smart samples reveal how the hidden boundary runs across the meadow.',
    zone: (x, y) => (y < 0.18 + 0.66 * x ? 'tree' : 'goat'),
  },
  {
    id: 'sc_angolo', budget: 11, testN: 44, pass: 0.82,
    title: 'Radura del vento', titleEn: 'Windy Glade',
    hint: 'Esplora zone diverse del prato: forse un solo recinto non basta!',
    hintEn: 'Explore different parts of the field: a single fence might not be enough!',
    zone: (x, y) => (x < 0.56 && y < 0.54 ? 'tree' : 'goat'),
  },
  {
    id: 'sc_fascia', budget: 12, testN: 44, pass: 0.82,
    title: 'Sentiero tra i meli', titleEn: 'Apple Path',
    hint: 'Campiona in lungo e in largo per non farti sorprendere dalla forma del frutteto.',
    hintEn: 'Sample far and wide so the orchard shape does not surprise you.',
    zone: (x, y) => (y > 0.30 && y < 0.68 ? 'tree' : 'goat'),
  },
  {
    id: 'sc_isola', budget: 12, testN: 46, pass: 0.82,
    title: 'Cima velata', titleEn: 'Veiled Ridge',
    hint: 'Ricorda che puoi usare anche recinti tondi oltre a quelli dritti!',
    hintEn: 'Remember you can use round fences as well as straight ones!',
    zone: (x, y) => (inCirc(C(0.54, 0.46, 0.27), x, y) ? 'tree' : 'goat'),
  },
  {
    id: 'sc_buco', budget: 13, testN: 46, pass: 0.82,
    title: 'Pascolo nascosto', titleEn: 'Hidden Pasture',
    hint: 'Non dare nulla per scontato: controlla chi sta in mezzo e chi sta ai bordi.',
    hintEn: 'Assume nothing: check who lives near the middle and who lives along the edges.',
    zone: (x, y) => (inCirc(C(0.45, 0.52, 0.27), x, y) ? 'goat' : 'tree'),
  },
  {
    id: 'sc_scacchi', budget: 14, testN: 48, pass: 0.80,
    title: 'Colle delle nubi', titleEn: 'Cloudy Hill',
    hint: 'Esplora tutte le parti del prato prima di tracciare i recinti!',
    hintEn: 'Scout every region of the meadow before placing your fences!',
    zone: (x, y) => ((x < 0.48) === (y < 0.52) ? 'tree' : 'goat'),
  },
  {
    id: 'sc_due_isole', budget: 15, testN: 48, pass: 0.80,
    title: 'Bosco nebbioso', titleEn: 'Misty Grove',
    hint: 'Non fermarti ai primi alberi che trovi: controlla se ci sono altre sorprese!',
    hintEn: 'Do not stop at the first patch you find: check for hidden surprises elsewhere!',
    zone: (x, y) => (inCirc(C(0.28, 0.30, 0.20), x, y) || inCirc(C(0.73, 0.70, 0.21), x, y) ? 'tree' : 'goat'),
  },
  {
    id: 'sc_cuneo', budget: 14, testN: 48, pass: 0.80,
    title: 'Passo alpino', titleEn: 'Alpine Pass',
    hint: 'Segui il confine con pochi campioni mirati per tracciare recinti precisi.',
    hintEn: 'Follow the boundary with targeted samples to place crisp fences.',
    zone: (x, y) => (x < 0.22 + 0.44 * y && y < 0.78 - 0.44 * x ? 'tree' : 'goat'),
  },
  {
    id: 'sc_misto', budget: 16, testN: 52, pass: 0.80,
    title: 'Frutteto del Matese', titleEn: 'Matese Orchard',
    hint: 'Sfida finale nella nebbia fitta: combina i campioni e i recinti che preferisci!',
    hintEn: 'Final challenge in thick fog: combine smart sampling with any fences you need!',
    zone: (x, y) => {
      const right = x >= 0.54;
      const pocket = inCirc(C(0.26, 0.50, 0.18), x, y);
      return (right || pocket) ? 'goat' : 'tree';
    },
  },
  {
    id: 'sc_infinito', budget: 13, testN: 48, pass: 0.80, endless: true,
    title: 'Modalità infinita', titleEn: 'Infinity Mode',
    hint: 'Sfide infinite tra le nuvole! Ogni vittoria consecutiva raddoppia le monete: mantieni viva la serie!',
    hintEn: 'Endless foggy challenges! Every win in a row doubles your coin reward — keep your streak alive!',
    zone: (x) => (x < 0.5 ? 'tree' : 'goat'),
  },
];

export function scoutStreakPay(streak) {
  if (streak < 1) return 0;
  return Math.min(5000, 5 * (2 ** (streak - 1)));
}

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function makeEndlessScoutLevel(roundNo, r = rng(Date.now() + roundNo * 9157)) {
  const kind = Math.floor(r() * 7);
  const inv = r() < 0.5;
  const pick = (isTree) => ((inv ? !isTree : isTree) ? 'tree' : 'goat');
  let zone, budget = 11;
  if (kind === 0) {
    const cut = 0.34 + r() * 0.32;
    zone = (x) => pick(x < cut);
    budget = 9;
  } else if (kind === 1) {
    const a = 0.12 + r() * 0.2, b = 0.45 + r() * 0.4;
    zone = (x, y) => pick(y < a + b * x);
    budget = 10;
  } else if (kind === 2) {
    const cx = 0.44 + r() * 0.2, cy = 0.44 + r() * 0.2;
    zone = (x, y) => pick(x < cx && y < cy);
    budget = 12;
  } else if (kind === 3) {
    const lo = 0.22 + r() * 0.14, hi = lo + 0.32 + r() * 0.1;
    zone = (_x, y) => pick(y > lo && y < hi);
    budget = 12;
  } else if (kind === 4) {
    const mx = 0.38 + r() * 0.24, my = 0.38 + r() * 0.24, rad = 0.23 + r() * 0.06;
    const circ = C(mx, my, rad);
    zone = (x, y) => pick(inCirc(circ, x, y));
    budget = 13;
  } else if (kind === 5) {
    const cx = 0.42 + r() * 0.16, cy = 0.42 + r() * 0.16;
    zone = (x, y) => pick((x < cx) === (y < cy));
    budget = 14;
  } else {
    const c1 = C(0.28 + r() * 0.06, 0.28 + r() * 0.06, 0.19);
    const c2 = C(0.68 + r() * 0.06, 0.68 + r() * 0.06, 0.19);
    zone = (x, y) => pick(inCirc(c1, x, y) || inCirc(c2, x, y));
    budget = 15;
  }
  return {
    id: 'sc_infinito', budget, testN: 48, pass: 0.80, endless: true,
    title: `Infinito #${roundNo}`, titleEn: `Infinity #${roundNo}`,
    hint: 'Esplora tra le nuvole e proteggi gli alberi per raddoppiare il premio della tua serie!',
    hintEn: 'Scout through the clouds and fence off the sheep to double your streak reward!',
    zone,
  };
}

export function rotZone(lv, x, y, rot = 0) {
  let u = x, v = y;
  const r = ((rot % 8) + 8) % 8;
  if (r >= 4) u = 1 - u;
  const q = r % 4;
  if (q === 1) { const t = u; u = 1 - v; v = t; }
  else if (q === 2) { u = 1 - u; v = 1 - v; }
  else if (q === 3) { const t = u; u = v; v = 1 - t; }
  return lv.zone(u, v);
}

export function makeScoutTest(lv, seed = 1, rot = 0) {
  const r = rng(seed * 2654435761 + rot * 1013 + 41);
  const pts = [];
  for (let i = 0; i < lv.testN; i++) {
    const x = 0.06 + r() * 0.88;
    const y = 0.06 + r() * 0.88;
    const c = rotZone(lv, x, y, rot);
    pts.push({ x, y, c, kind: c });
  }
  return pts;
}

export function evaluateScout(lv, fences, samples, testPts) {
  const normSamples = samples.map((s) => ({ x: s.x, y: s.y, c: s.c || s.kind }));
  const normTest = testPts.map((t) => ({ x: t.x, y: t.y, c: t.c || t.kind }));
  const { train, test } = evaluateTrainTest(normSamples, normTest, fences);
  const testAcc = test.score;
  const pass = fences.length > 0 && testAcc >= lv.pass;
  const stars = !pass ? 0 : testAcc >= 0.94 ? 3 : testAcc >= 0.88 ? 2 : 1;
  return { winner: train.winner, trainAcc: train.score, testAcc, pass, stars };
}

// Compute which unfenced sheep can reach which trees (same fenced region!) and plan their chomp raid!
function planSheepFeast(fences, testPts) {
  const regions = new Map();
  testPts.forEach((p, idx) => {
    const k = pieceKey(fences, p.x, p.y);
    if (!regions.has(k)) regions.set(k, { sheep: [], trees: [] });
    if (p.kind === 'tree') regions.get(k).trees.push(idx);
    else regions.get(k).sheep.push(idx);
  });

  const raids = new Map(); // sheepIdx -> { stops: [{ treeIdx, startT, arriveT, eatT }] }
  const treeEatTime = new Map(); // treeIdx -> t when it turns bare!
  let exposedCount = 0;

  for (const reg of regions.values()) {
    if (!reg.sheep.length || !reg.trees.length) continue;
    exposedCount += reg.trees.length;
    // Assign each exposed tree to the least-busy sheep in the same region!
    const queues = new Map(reg.sheep.map((si) => [si, []]));
    for (const ti of reg.trees) {
      const tp = testPts[ti];
      let bestS = reg.sheep[0], bestScore = Infinity;
      for (const si of reg.sheep) {
        const q = queues.get(si);
        const last = q.length ? testPts[q[q.length - 1]] : testPts[si];
        const score = Math.hypot(tp.x - last.x, tp.y - last.y) + q.length * 0.45;
        if (score < bestScore) { bestScore = score; bestS = si; }
      }
      queues.get(bestS).push(ti);
    }

    for (const [si, treeList] of queues.entries()) {
      if (!treeList.length) continue;
      // Schedule stops smoothly across t in [0.22 .. 0.94] after clouds clear
      const maxStops = Math.min(treeList.length, 4);
      const slot = 0.72 / maxStops;
      const stops = [];
      for (let m = 0; m < maxStops; m++) {
        const ti = treeList[m];
        const startT = 0.22 + m * slot;
        const arriveT = startT + slot * 0.62;
        const eatT = startT + slot * 0.88;
        stops.push({ treeIdx: ti, startT, arriveT, eatT });
        treeEatTime.set(ti, eatT);
      }
      // Any overflow trees in a huge unfenced meadow also get nibbled by the end of the raid!
      for (let m = maxStops; m < treeList.length; m++) {
        treeEatTime.set(treeList[m], 0.90);
      }
      raids.set(si, { stops });
    }
  }
  return { raids, treeEatTime, exposedCount };
}

// ------------------------------------------------------------------ Pixel-Art Sprites & Pretty Fluffy Clouds
function drawTreePx(ctx, cx, cy, wrong, eaten = false, chomping = false, animT = 0) {
  cx = Math.round(cx); cy = Math.round(cy);
  ctx.fillStyle = 'rgba(20,35,30,0.22)'; ctx.fillRect(cx - 5, cy + 5, 10, 2);
  if (eaten) {
    // Gnawed bare apple-tree stump & chewed twigs + fallen leaves on the ground!
    ctx.fillStyle = '#3f281b';
    ctx.fillRect(cx - 3, cy - 3, 6, 9);
    ctx.fillRect(cx - 6, cy - 5, 4, 2);
    ctx.fillRect(cx + 2, cy - 6, 4, 2);
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(cx - 2, cy - 2, 4, 7);
    ctx.fillRect(cx - 5, cy - 4, 3, 1);
    ctx.fillRect(cx + 2, cy - 5, 3, 1);
    ctx.fillStyle = '#d8b482'; // fresh tooth-chewed pale wood top!
    ctx.fillRect(cx - 2, cy - 3, 4, 2);
    ctx.fillStyle = '#5ca34b'; // fallen gnawed leaves
    ctx.fillRect(cx - 7, cy + 4, 2, 2); ctx.fillRect(cx + 5, cy + 5, 2, 1);
    ctx.fillStyle = '#c43e29'; // fallen bitten apple core
    ctx.fillRect(cx + 3, cy + 3, 2, 2);
    return;
  }
  const shake = chomping ? Math.round(Math.sin(animT * 95) * 1.5) : 0;
  ctx.fillStyle = '#5c3c24'; ctx.fillRect(cx - 2, cy + 1, 4, 5);
  ctx.fillStyle = '#22313a';
  ctx.fillRect(cx - 7 + shake, cy - 7, 14, 9); ctx.fillRect(cx - 5 + shake, cy - 9, 10, 12);
  ctx.fillStyle = wrong ? '#b85a47' : '#3d7d3a';
  ctx.fillRect(cx - 6 + shake, cy - 6, 12, 7); ctx.fillRect(cx - 4 + shake, cy - 8, 8, 10);
  ctx.fillStyle = wrong ? '#d97a63' : '#6db856'; ctx.fillRect(cx - 4 + shake, cy - 7, 5, 3);
  ctx.fillStyle = '#d94832'; ctx.fillRect(cx - 3 + shake, cy - 3, 2, 2); ctx.fillRect(cx + 2 + shake, cy - 5, 2, 2);

  if (chomping) {
    // Flying green leaf & apple chomp crumbs!
    for (let i = 0; i < 4; i++) {
      const a = i * 1.6 + animT * 18;
      const lx = cx + Math.round(Math.cos(a) * 9);
      const ly = cy - 4 + Math.round(Math.sin(a) * 7);
      ctx.fillStyle = i % 2 === 0 ? '#6db856' : '#d94832';
      ctx.fillRect(lx, ly, 2, 2);
    }
  }
}

function drawSheepPx(ctx, cx, cy, wrong, dir = 1, hop = 0, chomping = false) {
  cx = Math.round(cx); cy = Math.round(cy - hop);
  ctx.fillStyle = 'rgba(20,35,30,0.22)'; ctx.fillRect(cx - 6, Math.round(cy + hop + 5), 12, 2);
  ctx.save();
  ctx.translate(cx, cy);
  if (dir < 0) ctx.scale(-1, 1);
  ctx.fillStyle = '#22313a';
  ctx.fillRect(-7, -5, 12, 8); ctx.fillRect(-5, -7, 8, 11);
  ctx.fillRect(3, chomping ? -2 : -4, 5, 5);
  ctx.fillRect(-5, 2, 2, 4); ctx.fillRect(1, 2, 2, 4);
  ctx.fillStyle = wrong ? '#f7c5b8' : '#f7f2e6';
  ctx.fillRect(-6, -4, 10, 6); ctx.fillRect(-4, -6, 6, 9);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-4, -5, 4, 2);
  ctx.fillStyle = '#3a464e'; ctx.fillRect(4, chomping ? -1 : -3, 3, 3);
  ctx.fillStyle = '#fbf7ef'; ctx.fillRect(6, chomping ? 0 : -2, 1, 1);
  ctx.restore();
}

// Draw a rich, billowy layered pixel-art cloud canopy with soft scalloped peek holes!
function renderCloudCanopy(cloudCvs, w, h, samples, idleT, fadeAlpha) {
  if (fadeAlpha <= 0.02) return;
  const cw = Math.max(120, Math.round(w / 2));
  const ch = Math.max(120, Math.round(h / 2));
  if (cloudCvs.width !== cw || cloudCvs.height !== ch) {
    cloudCvs.width = cw;
    cloudCvs.height = ch;
  }
  const c = cloudCvs.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, cw, ch);

  // Soft misty sky base layer
  c.fillStyle = '#cfe0eb';
  c.fillRect(0, 0, cw, ch);

  // Staggered rows of fluffy multi-lobe pixel clouds gently drifting!
  const drawPuff = (x, y, rad, col) => {
    c.fillStyle = col;
    const rx = Math.round(rad), ry = Math.round(rad * 0.72);
    for (let dy = -ry; dy <= ry; dy++) {
      const span = Math.round(Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)) * rx);
      c.fillRect(Math.round(x) - span, Math.round(y) + dy, span * 2 + 1, 1);
    }
  };

  const rows = 8;
  for (let row = -1; row <= rows; row++) {
    const cy = Math.round((row / rows) * ch + 6);
    const speed = (row % 2 === 0 ? 1 : -0.7) * (2.6 + (row % 3) * 0.9);
    const shift = (idleT * speed) % (cw + 48);
    for (let col = -1; col <= 5; col++) {
      let cx = Math.round(col * (cw / 4.2) + ((row % 2) * 18) + shift);
      while (cx < -34) cx += cw + 68;
      while (cx > cw + 34) cx -= cw + 68;
      const rad = 17 + ((row * 5 + col * 3) & 3) * 3;
      // Soft cool underside shadow
      drawPuff(cx, cy + 4, rad, '#b3c8d8');
      drawPuff(cx - rad * 0.65, cy + 5, rad * 0.78, '#b3c8d8');
      drawPuff(cx + rad * 0.68, cy + 5, rad * 0.74, '#b3c8d8');
      // Plump cloud mid-body
      drawPuff(cx, cy, rad, '#e5f0f6');
      drawPuff(cx - rad * 0.68, cy + 2, rad * 0.76, '#e5f0f6');
      drawPuff(cx + rad * 0.68, cy + 2, rad * 0.72, '#e5f0f6');
      // Bright sunlit creamy crown puffs
      drawPuff(cx - 2, cy - 4, rad * 0.72, '#fafdff');
      drawPuff(cx - rad * 0.52, cy - 2, rad * 0.52, '#f5fbff');
      drawPuff(cx + rad * 0.52, cy - 1, rad * 0.48, '#f5fbff');
    }
  }

  // Punch tight scalloped cloud-parting peek holes right around each sampled icon!
  if (samples.length) {
    c.globalCompositeOperation = 'destination-out';
    const sxScale = cw / w, syScale = ch / h;
    for (const s of samples) {
      const px = Math.round(s.x * cw);
      const py = Math.round(s.y * ch);
      const rad = Math.max(7, Math.round(15 * sxScale));
      drawPuff(px, py, rad + 1, '#000');
      drawPuff(px - 3, py - 2, rad * 0.78, '#000');
      drawPuff(px + 3, py + 1, rad * 0.78, '#000');
      void syScale;
    }
    c.globalCompositeOperation = 'source-over';
  }
}

export class ScoutOrchardGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
    this.mode = 'scout'; // 'scout' | 'line' | 'circle'
    this.samples = [];   // [{ x, y, c, kind }]
    this.fences = [];
    this.testPts = [];
    this.phase = 'play'; // 'play' | 'done'
    this.drag = null;
    this.lastEval = null;
    this.feast = null;
    this.revealStart = 0;
    this.revealT = 0;
    this.idleT = 0;
    this.raf = 0;
    this.lastFrame = 0;
    this.rotByLevel = new Map();
    this.rot = 0;
    this.endlessRound = 0;
    this.streak = 0;
    this.cloudCvs = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  }

  stopAnim() {
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
  }

  startLoop() {
    if (this.raf) return;
    this.lastFrame = performance.now();
    const tick = (now) => {
      if (!this.canvas || !this.canvas.isConnected) { this.raf = 0; return; }
      const dt = Math.min(0.1, (now - this.lastFrame) / 1000);
      if (dt >= 0.036) {
        this.lastFrame = now;
        this.idleT += dt;
        if (this.phase === 'done' && this.revealStart) {
          this.revealT = Math.min(1, (now - this.revealStart) / 2100);
        }
        this.draw();
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  load(i, rotate = false, keepStreak = false) {
    this.stopAnim();
    this.li = i;
    const baseLv = SCOUT_LEVELS[i];
    if (baseLv.endless) {
      if (!keepStreak) this.streak = 0;
      this.endlessRound += 1;
      const seed = (Date.now() ^ (this.endlessRound * 65537)) >>> 0;
      const r = rng(seed);
      this.rot = Math.floor(r() * 8);
      this.lv = makeEndlessScoutLevel(this.endlessRound, r);
      this.testPts = makeScoutTest(this.lv, seed & 0xffff, this.rot);
    } else {
      const prev = this.rotByLevel.get(i);
      if (prev === undefined) {
        this.rot = 0;
        this.rotByLevel.set(i, 0);
      } else if (rotate || i === this.li) {
        this.rot = (prev + 1) % 8;
        this.rotByLevel.set(i, this.rot);
      } else {
        this.rot = prev;
      }
      this.lv = baseLv;
      this.testPts = makeScoutTest(this.lv, i + 1, this.rot);
    }
    this.mode = 'scout';
    this.samples = [];
    this.fences = [];
    this.phase = 'play';
    this.drag = null;
    this.lastEval = null;
    this.feast = null;
    this.revealStart = 0;
    this.revealT = 0;
    this.render();
  }

  budgetLeft() { return Math.max(0, this.lv.budget - this.samples.length); }

  render() {
    const lv = this.lv;
    const isEndless = !!lv.endless;
    const left = this.budgetLeft();
    const title = isEn() ? lv.titleEn : lv.title;
    const hint = isEn() ? lv.hintEn : lv.hint;
    const badge = this.phase === 'done'
      ? `${title} · ${Math.round(this.lastEval.testAcc * 100)}%`
      : `${title} · ${this.samples.length}/${lv.budget}`;
    this.host.updateHeader(this.li, SCOUT_LEVELS.length, badge, isEndless);

    const nextWinPay = scoutStreakPay(this.streak + 1);
    const streakBar = isEndless
      ? `<div class="inf-bar"><span>${tr('Serie', 'Streak')}: <b>${this.streak}</b></span><span>${tr('Prossima vittoria', 'Next win')}: <b>+${nextWinPay}</b> ${spriteImgHTML('u_coin', 14, 14)}</span></div>`
      : '';

    let resHTML = hint;
    if (this.phase === 'play') {
      if (this.mode === 'scout') {
        resHTML = left > 0
          ? tr(`Tocca tra le nuvole per campionare un punto (${left} rimaste), poi traccia i recinti!`, `Tap through the clouds to sample a spot (${left} left), then draw fences!`)
          : tr('Campioni finiti! Ora scegli Recinto dritto o tondo (illimitati) e premi Blocca.', 'All samples used! Switch to Straight or Round fence (unlimited) and tap Lock.');
      } else {
        resHTML = tr(`Trascina sul prato per aggiungere recinti (${this.fences.length} messi · illimitati).`, `Drag on the field to add fences (${this.fences.length} placed · unlimited).`);
      }
    } else if (this.lastEval) {
      const ev = this.lastEval;
      const eaten = this.feast ? this.feast.exposedCount : 0;
      const st = [0, 1, 2].map((k) => `<span class="o-star${k < ev.stars ? ' on' : ''}"></span>`).join('');
      const coinSpan = ev.earned > 0 ? `<span class="o-coins">+${ev.earned} ${spriteImgHTML('u_coin', 16, 16)}</span>` : '';
      let note;
      if (eaten === 0 && ev.pass) {
        note = tr('Tutti gli alberi sono salvi: nessuna pecora è passata!', 'Every apple tree is safe: not a single sheep got through!');
      } else if (ev.pass) {
        note = tr(`Ottimo! Solo ${eaten} alberi erano esposti alle pecore, ma il confine regge!`, `Great job! ${eaten} exposed tree(s) got nibbled, and your boundary passed!`);
      } else if (eaten > 0) {
        note = tr(`Oh no! Le pecore hanno mangiato ${eaten} alberi non recintati! Serve almeno ${Math.round(lv.pass * 100)}%.`, `Oh no! Unfenced sheep ate ${eaten} apple trees! Need at least ${Math.round(lv.pass * 100)}%.`);
      } else {
        note = tr(`Serve almeno ${Math.round(lv.pass * 100)}% sul test: riprova!`, `Need at least ${Math.round(lv.pass * 100)}% on test: retry!`);
      }
      if (isEndless && !ev.pass) note += ' ' + tr('Serie azzerata!', 'Streak reset!');
      resHTML = `<div class="o-res-top"><span class="o-stars">${st}</span><span>${tr('Test:', 'Test:')} <b>${Math.round(ev.testAcc * 100)}%</b></span>${coinSpan}</div>` +
        `<div class="o-res-note">${note}</div>`;
    }

    const last = this.li === SCOUT_LEVELS.length - 1;
    const canNext = isEndless ? this.phase === 'done' : (!last && this.host.isLevelOpen('scout', this.li + 1));
    const nextLbl = isEndless
      ? tr('Prossima sfida ∞', 'Next puzzle ∞')
      : (this.li === SCOUT_LEVELS.length - 2 ? tr('Modalità infinita ∞', 'Infinity Mode ∞') : tr('Avanti', 'Next'));

    this.mount.innerHTML =
      streakBar +
      '<div class="sc-tools">' +
        `<button class="btn sc-tool${this.mode === 'scout' ? ' on' : ''}" id="sc-m-scout" ${this.phase === 'done' ? 'disabled' : ''}>${tr(`Esplora (${left})`, `Scout (${left})`)}</button>` +
        `<button class="btn sc-tool${this.mode === 'line' ? ' on' : ''}" id="sc-m-line" ${this.phase === 'done' ? 'disabled' : ''}>${tr('Recinto dritto', 'Straight')}</button>` +
        `<button class="btn sc-tool${this.mode === 'circle' ? ' on' : ''}" id="sc-m-circle" ${this.phase === 'done' ? 'disabled' : ''}>${tr('Recinto tondo', 'Round')}</button>` +
      '</div>' +
      '<div class="o-field-wrap sc-field-wrap"><canvas id="sc-canvas"></canvas></div>' +
      '<div class="s-bottom">' +
        `<div class="o-result">${resHTML}</div>` +
        '<div class="s-actions">' +
          (this.phase === 'done'
            ? (isEndless
              ? `<button class="btn primary big ready" id="sc-next">${nextLbl}</button>`
              : `<button class="btn big" id="sc-retry">${tr('Riprova', 'Retry')}</button>` +
                `<button class="btn primary big${canNext ? ' ready' : ''}" id="sc-next" ${canNext ? '' : 'disabled'}>${nextLbl}</button>`)
            : `<button class="btn" id="sc-undo" aria-label="${tr('Annulla recinto', 'Undo fence')}" ${this.fences.length ? '' : 'disabled'}>↶</button>` +
              `<button class="btn" id="sc-clear" aria-label="${tr('Pulisci recinti', 'Clear fences')}" ${this.fences.length ? '' : 'disabled'}>✕</button>` +
              `<button class="btn primary big" id="sc-lock" ${this.fences.length ? '' : 'disabled'}>${tr('Blocca e scopri', 'Lock & Reveal')}</button>`) +
        '</div>' +
      '</div>';

    this.canvas = this.mount.querySelector('#sc-canvas');
    this.mount.querySelector('#sc-m-scout')?.addEventListener('click', () => { this.mode = 'scout'; this.render(); });
    this.mount.querySelector('#sc-m-line')?.addEventListener('click', () => { this.mode = 'line'; this.render(); });
    this.mount.querySelector('#sc-m-circle')?.addEventListener('click', () => { this.mode = 'circle'; this.render(); });
    this.mount.querySelector('#sc-undo')?.addEventListener('click', () => { this.fences.pop(); this.render(); });
    this.mount.querySelector('#sc-clear')?.addEventListener('click', () => { this.fences = []; this.render(); });
    this.mount.querySelector('#sc-lock')?.addEventListener('click', () => this.lock());
    this.mount.querySelector('#sc-retry')?.addEventListener('click', () => this.load(this.li, true));
    this.mount.querySelector('#sc-next')?.addEventListener('click', () => {
      if (isEndless) this.load(this.li, true, true);
      else if (this.li + 1 < SCOUT_LEVELS.length) this.host.load(this.li + 1);
    });

    this.canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    this.canvas.addEventListener('pointermove', (e) => this.onMove(e));
    this.canvas.addEventListener('pointerup', (e) => this.onUp(e));
    this.canvas.addEventListener('pointercancel', () => { this.drag = null; this.draw(); });

    this.draw();
    this.startLoop();
  }

  ptOf(e) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: Math.max(0.02, Math.min(0.98, (e.clientX - r.left) / Math.max(1, r.width))),
      y: Math.max(0.02, Math.min(0.98, (e.clientY - r.top) / Math.max(1, r.height))),
    };
  }

  onDown(e) {
    if (this.phase !== 'play') return;
    const p = this.ptOf(e);
    if (this.mode === 'scout') {
      if (this.budgetLeft() <= 0) {
        this.mode = 'line';
        this.render();
        return;
      }
      const kind = rotZone(this.lv, p.x, p.y, this.rot);
      this.samples.push({ x: p.x, y: p.y, c: kind, kind });
      if (this.budgetLeft() === 0 && this.fences.length === 0) this.mode = 'line';
      this.render();
      return;
    }
    this.canvas.setPointerCapture(e.pointerId);
    this.drag = { type: this.mode, x1: p.x, y1: p.y, x2: p.x, y2: p.y };
    this.draw();
  }

  onMove(e) {
    if (!this.drag) return;
    const p = this.ptOf(e);
    this.drag.x2 = p.x;
    this.drag.y2 = p.y;
    this.draw();
  }

  onUp() {
    if (!this.drag) return;
    const d = this.drag;
    this.drag = null;
    if (Math.hypot(d.x2 - d.x1, d.y2 - d.y1) >= 0.05) {
      const f = makeFence(d.type, d.x1, d.y1, d.x2, d.y2);
      if (f) this.fences.push(f);
      this.render();
    } else {
      this.draw();
    }
  }

  lock() {
    if (!this.fences.length || this.phase === 'done') return;
    const ev = evaluateScout(this.lv, this.fences, this.samples, this.testPts);
    let earned = 0;
    if (this.lv.endless) {
      if (ev.pass) {
        this.streak += 1;
        earned = scoutStreakPay(this.streak);
        if (this.host.recordEndlessWin) this.host.recordEndlessWin(earned);
      } else {
        this.streak = 0;
      }
    } else if (ev.pass) {
      const base = ev.stars === 3 ? 8 : ev.stars === 2 ? 6 : 4;
      earned = this.host.recordPass('scout', this.lv.id, ev.stars, base);
    }
    this.lastEval = { ...ev, earned };
    this.feast = planSheepFeast(this.fences, this.testPts);
    this.phase = 'done';
    this.revealStart = performance.now();
    this.revealT = 0;
    this.render();
  }

  draw() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const bw = Math.max(1, Math.round(w / PX));
    const bh = Math.max(1, Math.round(h / PX));
    if (this.canvas.width !== bw || this.canvas.height !== bh) {
      this.canvas.width = bw;
      this.canvas.height = bh;
    }
    const ctx = this.canvas.getContext('2d');
    ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
    ctx.imageSmoothingEnabled = false;

    const activeFences = this.drag
      ? [...this.fences, makeFence(this.drag.type, this.drag.x1, this.drag.y1, this.drag.x2, this.drag.y2)].filter(Boolean)
      : this.fences;
    const evNow = activeFences.length && this.samples.length ? evaluate(this.samples, activeFences) : null;

    // Base lush orchard meadow (100% click-aligned CSS coordinates!)
    ctx.fillStyle = '#6da656'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#639b4d';
    for (let y = 0; y < h; y += 18) for (let x = (y % 36 === 0 ? 0 : 9); x < w; x += 18) ctx.fillRect(x, y, 9, 9);
    ctx.fillStyle = '#7ec060';
    for (let i = 0; i < 16; i++) {
      const fx = ((i * 67 + 19) % Math.max(20, Math.floor(w - 16))) + 8;
      const fy = ((i * 53 + 11) % Math.max(20, Math.floor(h - 16))) + 8;
      ctx.fillRect(fx, fy, 2, 2);
    }

    // Soft zone tint if fences exist
    if (evNow) {
      const step = 8;
      for (let py = 0; py < h; py += step) {
        for (let px = 0; px < w; px += step) {
          const pred = classifyPoint(activeFences, evNow.winner, (px + step / 2) / w, (py + step / 2) / h);
          ctx.fillStyle = pred === 'tree' ? 'rgba(62, 140, 68, 0.24)' : 'rgba(205, 86, 62, 0.22)';
          ctx.fillRect(px, py, step, step);
        }
      }
    }

    // Revealed unseen test points (with sheep trotting over to eat any unfenced apple trees!)
    if (this.phase === 'done' && this.lastEval) {
      const rt = this.revealT;
      const feast = this.feast;
      // 1) Draw trees first (lush, shaking while chomped, or bare gnawed stump once eaten!)
      this.testPts.forEach((p, idx) => {
        if (p.kind !== 'tree') return;
        const pred = classifyPoint(this.fences, this.lastEval.winner, p.x, p.y);
        const wrong = pred !== p.kind;
        const eatAt = feast ? feast.treeEatTime.get(idx) : undefined;
        const eaten = eatAt !== undefined && rt >= eatAt;
        const chomping = eatAt !== undefined && rt >= eatAt - 0.14 && rt < eatAt;
        const cx = Math.round(p.x * w), cy = Math.round(p.y * h);
        drawTreePx(ctx, cx, cy, wrong, eaten, chomping, this.idleT);
        if (wrong && !eaten) {
          ctx.strokeStyle = '#c43e29'; ctx.lineWidth = 1.8;
          ctx.strokeRect(cx - 9, cy - 9, 18, 18);
        }
      });

      // 2) Draw sheep (unfenced sheep dash over to exposed trees and chomp them!)
      this.testPts.forEach((p, idx) => {
        if (p.kind !== 'goat') return;
        const pred = classifyPoint(this.fences, this.lastEval.winner, p.x, p.y);
        const wrong = pred !== p.kind;
        let sx = p.x, sy = p.y, dir = 1, hop = 0, chomping = false;
        const raid = feast ? feast.raids.get(idx) : null;
        if (raid && rt >= raid.stops[0].startT) {
          // Find current segment along the sheep's chomp route
          let fromX = p.x, fromY = p.y;
          let activeStop = raid.stops[raid.stops.length - 1];
          for (const st of raid.stops) {
            const tp = this.testPts[st.treeIdx];
            const targetX = tp.x + (fromX < tp.x ? -0.032 : 0.032);
            const targetY = tp.y + 0.01;
            if (rt < st.arriveT) {
              const u = Math.max(0, Math.min(1, (rt - st.startT) / Math.max(0.01, st.arriveT - st.startT)));
              sx = fromX + (targetX - fromX) * u;
              sy = fromY + (targetY - fromY) * u;
              dir = targetX >= fromX ? 1 : -1;
              hop = Math.abs(Math.sin(u * Math.PI * 3)) * 4;
              activeStop = null;
              break;
            } else if (rt < st.eatT) {
              sx = targetX; sy = targetY;
              dir = tp.x >= targetX ? 1 : -1;
              chomping = Math.floor(this.idleT * 14) % 2 === 0;
              hop = chomping ? 1 : 0;
              activeStop = null;
              break;
            }
            fromX = targetX; fromY = targetY;
          }
          if (activeStop) {
            const tp = this.testPts[activeStop.treeIdx];
            sx = fromX; sy = fromY;
            dir = tp.x >= sx ? 1 : -1;
            hop = Math.abs(Math.sin(this.idleT * 6 + idx)) * 1.5;
          }
        }
        const cx = Math.round(sx * w), cy = Math.round(sy * h);
        drawSheepPx(ctx, cx, cy, wrong, dir, hop, chomping);
        if (raid && rt >= raid.stops[0].startT && rt < 0.96) {
          // Cute tiny red alert dot above hungry raiding sheep!
          ctx.fillStyle = '#d93d2b';
          ctx.fillRect(cx - 1, cy - 13, 2, 4);
          ctx.fillRect(cx - 1, cy - 8, 2, 2);
        } else if (wrong) {
          ctx.strokeStyle = '#c43e29'; ctx.lineWidth = 1.8;
          ctx.strokeRect(cx - 9, cy - 9, 18, 18);
        }
      });
    }

    // Fluffy drifting pixel cloud canopy (parts smoothly when Locked!)
    const cloudFade = this.phase === 'play' ? 1 : Math.max(0, 1 - this.revealT / 0.24);
    if (cloudFade > 0.02 && this.cloudCvs) {
      renderCloudCanopy(this.cloudCvs, w, h, this.samples, this.idleT, cloudFade);
      ctx.save();
      ctx.globalAlpha = cloudFade;
      ctx.drawImage(this.cloudCvs, 0, 0, w, h);
      ctx.restore();
    }

    // Draw sampled ground-truth spots (crisp golden peek ring right around each revealed icon!)
    for (const s of this.samples) {
      const cx = Math.round(s.x * w), cy = Math.round(s.y * h);
      ctx.strokeStyle = '#f5ca63'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.stroke();
      if (s.kind === 'tree') drawTreePx(ctx, cx, cy, false, false);
      else drawSheepPx(ctx, cx, cy, false);
    }

    // Draw fences: straight fences extend ALL THE WAY to the plot edges with wooden fenceposts!
    for (const f of activeFences) {
      if (f.type === 'line') {
        const seg = clipLineToBox(f.x1 * w, f.y1 * h, f.x2 * w, f.y2 * h, w, h);
        if (!seg) continue;
        ctx.strokeStyle = '#22313a'; ctx.lineWidth = 5.5;
        ctx.beginPath(); ctx.moveTo(seg.ax, seg.ay); ctx.lineTo(seg.bx, seg.by); ctx.stroke();
        ctx.strokeStyle = '#e5b869'; ctx.lineWidth = 2.6;
        ctx.stroke();
        // Cute evenly-spaced wooden fenceposts along the full edge-to-edge line!
        const len = Math.hypot(seg.bx - seg.ax, seg.by - seg.ay);
        const posts = Math.max(2, Math.floor(len / 26));
        for (let i = 1; i < posts; i++) {
          const u = i / posts;
          const px = Math.round(seg.ax + (seg.bx - seg.ax) * u);
          const py = Math.round(seg.ay + (seg.by - seg.ay) * u);
          ctx.fillStyle = '#22313a'; ctx.fillRect(px - 3, py - 3, 6, 6);
          ctx.fillStyle = '#c99754'; ctx.fillRect(px - 2, py - 2, 4, 4);
        }
      } else {
        ctx.strokeStyle = '#22313a'; ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.ellipse(f.mx * w, f.my * h, f.r * w, f.r * h, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#e5b869'; ctx.lineWidth = 2.6;
        ctx.stroke();
      }
    }
  }
}
