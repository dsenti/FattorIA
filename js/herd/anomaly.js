// Il pascolo — Opzione 3: "Il gregge misterioso" (Feature Selection, Unsupervised Clustering &
// Anomaly Detection, 9 levels). Unlabeled mountain sheep (and hidden wolves/sick anomalies) each
// have 4 measurable traits: lana, taglia, campana, passo. Pick the right 2 traits as X and Y axes
// so the hidden flocks separate and outliers jump out! Place herd flags and/or mark anomalies.
import { CONFIG } from '../config.js';
import { fitPixelCanvas } from '../pixel.js';
import { withPixels, spriteImgHTML } from '../weighing/sprites.js';
import { drawDetailedSheep, drawDetailedWolf } from './art.js';
import { tr, isEn, FLOCK_LEVELS_EN } from '../i18n.js';

export const ANOMALY_HELP =
  '<h2>La radura · Il gregge misterioso</h2>' +
  '<p>Prima tappa vicino al bosco! Le pecore nella radura non hanno etichette, ma puoi misurare 4 caratteristiche: <b>Lana</b>, <b>Taglia</b>, <b>Campana</b> e <b>Passo</b>.</p>' +
  '<p>Scegli quali 2 misure mettere sugli assi X e Y: con gli assi giusti i gruppi nascosti si separano e gli <b>intrusi (anomalie)</b> saltano subito all\'occhio!</p>' +
  '<p>Posa le bandierine dei <b>gruppi</b> (<em>clustering</em>) o tocca gli intrusi per smascherarli: completando La radura sblocchi <b>Il bosco</b> qui accanto!</p>';

export function anomalyHelpHTML() {
  return tr(
    ANOMALY_HELP,
    '<h2>The Clearing · The Mystery Flock</h2>' +
    '<p>First stop by the woods! The sheep have no labels, but you can measure 4 traits: <b>Wool</b>, <b>Size</b>, <b>Bell</b>, and <b>Stride</b>.</p>' +
    '<p>Pick which 2 measurements to plot on the X and Y axes: with the right axes, hidden clusters separate and <b>intruders (outliers)</b> jump right out!</p>' +
    '<p>Place flags for the <b>clusters</b> or tap intruders to unmask them: finishing The Clearing unlocks <b>The Woods</b> right next door!</p>',
  );
}

export const TRAITS = [
  { id: 'lana', label: 'Lana' },
  { id: 'taglia', label: 'Taglia' },
  { id: 'campana', label: 'Campana' },
  { id: 'passo', label: 'Passo' },
];
const TRAITS_EN = { lana: 'Wool', taglia: 'Size', campana: 'Bell', passo: 'Stride' };
const traitLabel = (id) => (isEn() && TRAITS_EN[id] ? TRAITS_EN[id] : (TRAITS.find((t) => t.id === id)?.label || id));
const anomTitle = (lv) => (isEn() && FLOCK_LEVELS_EN[lv.id] ? FLOCK_LEVELS_EN[lv.id] : lv.title);
const ANOM_HINTS_EN = {
  a_due: 'Place 2 flags in the two groups of sheep!',
  a_assi: 'On Wool & Size they are all mixed up: change the X and Y axes!',
  a_lupo1: 'One "sheep" is a wolf in disguise: find the right axes and tap it!',
  a_tre: 'There are 3 hidden breeds: find the 2 traits that separate them and place 3 flags.',
  a_lupi2: 'Two intruders are hiding in the flock: switch axes to spot them!',
  a_malate: 'Two sheep walk strangely among two healthy flocks: find the 2 outliers!',
  a_misto1: 'Separate the 2 flocks with flags AND mark 1 intruder!',
  a_misto2: 'Find the axes showing 3 flocks and 2 far-out intruders.',
  a_raduno: 'Final challenge: 3 flocks and 3 intruders in the Matese clearing!',
};
const anomHint = (lv) => (isEn() && ANOM_HINTS_EN[lv.id] ? ANOM_HINTS_EN[lv.id] : lv.hint);

const COL = ['#d8604c', '#4f78b0', '#e0ac3c'];
const TAGS = ['r', 'b', 'y'];

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Each level defines `groups` (each has a 4D centre { lana, taglia, campana, passo } and spread)
// and optional `anomalies` (4D points that stand out on the signal axes!).
export const ANOMALY_LEVELS = [
  {
    id: 'a_due', title: 'Due razze', mode: 'clusters', k: 2, anomaliesCount: 0,
    startAxes: ['lana', 'taglia'], signal: ['lana', 'taglia'],
    hint: 'Posa 2 bandierine nei due gruppi di pecore!',
    groups: [
      { n: 9, c: { lana: 0.24, taglia: 0.28, campana: 0.5, passo: 0.5 }, s: { lana: 0.06, taglia: 0.06, campana: 0.22, passo: 0.22 } },
      { n: 9, c: { lana: 0.76, taglia: 0.74, campana: 0.5, passo: 0.5 }, s: { lana: 0.06, taglia: 0.06, campana: 0.22, passo: 0.22 } },
    ],
    anomalies: [],
  },
  {
    id: 'a_assi', title: 'Scegli le misure', mode: 'clusters', k: 2, anomaliesCount: 0,
    startAxes: ['lana', 'taglia'], signal: ['campana', 'passo'],
    hint: 'Su Lana e Taglia sono tutte mischiate: cambia gli assi X e Y!',
    groups: [
      { n: 9, c: { lana: 0.5, taglia: 0.5, campana: 0.22, passo: 0.75 }, s: { lana: 0.2, taglia: 0.2, campana: 0.055, passo: 0.06 } },
      { n: 9, c: { lana: 0.5, taglia: 0.5, campana: 0.78, passo: 0.26 }, s: { lana: 0.2, taglia: 0.2, campana: 0.055, passo: 0.06 } },
    ],
    anomalies: [],
  },
  {
    id: 'a_lupo1', title: 'Il lupo travestito', mode: 'anomaly', k: 0, anomaliesCount: 1,
    startAxes: ['lana', 'taglia'], signal: ['campana', 'passo'],
    hint: 'Una "pecora" è un lupo travestito: trova gli assi giusti e toccalo!',
    groups: [
      { n: 15, c: { lana: 0.5, taglia: 0.5, campana: 0.45, passo: 0.32 }, s: { lana: 0.16, taglia: 0.16, campana: 0.09, passo: 0.07 } },
    ],
    anomalies: [{ lana: 0.52, taglia: 0.48, campana: 0.88, passo: 0.88 }],
  },
  {
    id: 'a_tre', title: 'Tre greggi', mode: 'clusters', k: 3, anomaliesCount: 0,
    startAxes: ['campana', 'passo'], signal: ['lana', 'campana'],
    hint: 'Ci sono 3 razze nascoste: scopri quali 2 misure le separano e posa 3 bandierine.',
    groups: [
      { n: 8, c: { lana: 0.22, taglia: 0.5, campana: 0.24, passo: 0.5 }, s: { lana: 0.055, taglia: 0.2, campana: 0.055, passo: 0.2 } },
      { n: 8, c: { lana: 0.78, taglia: 0.5, campana: 0.26, passo: 0.5 }, s: { lana: 0.055, taglia: 0.2, campana: 0.055, passo: 0.2 } },
      { n: 8, c: { lana: 0.5, taglia: 0.5, campana: 0.78, passo: 0.5 }, s: { lana: 0.06, taglia: 0.2, campana: 0.055, passo: 0.2 } },
    ],
    anomalies: [],
  },
  {
    id: 'a_lupi2', title: 'Doppio intruso', mode: 'anomaly', k: 0, anomaliesCount: 2,
    startAxes: ['lana', 'campana'], signal: ['taglia', 'passo'],
    hint: 'Due intrusi si nascondono nel gregge: cambia assi per smascherarli!',
    groups: [
      { n: 16, c: { lana: 0.5, taglia: 0.38, campana: 0.5, passo: 0.36 }, s: { lana: 0.18, taglia: 0.075, campana: 0.18, passo: 0.075 } },
    ],
    anomalies: [
      { lana: 0.45, taglia: 0.86, campana: 0.55, passo: 0.82 },
      { lana: 0.58, taglia: 0.82, campana: 0.42, passo: 0.14 },
    ],
  },
  {
    id: 'a_malate', title: 'Pecore malate', mode: 'anomaly', k: 0, anomaliesCount: 2,
    startAxes: ['taglia', 'lana'], signal: ['campana', 'passo'],
    hint: 'Due pecore camminano in modo strano tra due greggi sani: trova le 2 anomalie!',
    groups: [
      { n: 9, c: { lana: 0.5, taglia: 0.5, campana: 0.25, passo: 0.68 }, s: { lana: 0.19, taglia: 0.19, campana: 0.06, passo: 0.06 } },
      { n: 9, c: { lana: 0.5, taglia: 0.5, campana: 0.75, passo: 0.72 }, s: { lana: 0.19, taglia: 0.19, campana: 0.06, passo: 0.06 } },
    ],
    anomalies: [
      { lana: 0.48, taglia: 0.52, campana: 0.5, passo: 0.14 },
      { lana: 0.52, taglia: 0.48, campana: 0.18, passo: 0.18 },
    ],
  },
  {
    id: 'a_misto1', title: 'Greggi e lupo', mode: 'both', k: 2, anomaliesCount: 1,
    startAxes: ['campana', 'taglia'], signal: ['lana', 'passo'],
    hint: 'Separa i 2 greggi con le bandierine E tocca 1 intruso!',
    groups: [
      { n: 8, c: { lana: 0.24, taglia: 0.5, campana: 0.5, passo: 0.28 }, s: { lana: 0.055, taglia: 0.2, campana: 0.2, passo: 0.055 } },
      { n: 8, c: { lana: 0.76, taglia: 0.5, campana: 0.5, passo: 0.34 }, s: { lana: 0.055, taglia: 0.2, campana: 0.2, passo: 0.055 } },
    ],
    anomalies: [{ lana: 0.5, taglia: 0.5, campana: 0.5, passo: 0.88 }],
  },
  {
    id: 'a_misto2', title: 'Tre greggi, due lupi', mode: 'both', k: 3, anomaliesCount: 2,
    startAxes: ['lana', 'passo'], signal: ['taglia', 'campana'],
    hint: 'Trova gli assi che mostrano 3 greggi e 2 intrusi lontani da tutti.',
    groups: [
      { n: 7, c: { lana: 0.5, taglia: 0.22, campana: 0.24, passo: 0.5 }, s: { lana: 0.2, taglia: 0.05, campana: 0.05, passo: 0.2 } },
      { n: 7, c: { lana: 0.5, taglia: 0.78, campana: 0.24, passo: 0.5 }, s: { lana: 0.2, taglia: 0.05, campana: 0.05, passo: 0.2 } },
      { n: 7, c: { lana: 0.5, taglia: 0.5, campana: 0.76, passo: 0.5 }, s: { lana: 0.2, taglia: 0.05, campana: 0.05, passo: 0.2 } },
    ],
    anomalies: [
      { lana: 0.44, taglia: 0.14, campana: 0.86, passo: 0.54 },
      { lana: 0.56, taglia: 0.86, campana: 0.84, passo: 0.46 },
    ],
  },
  {
    id: 'a_raduno', title: 'Grande raduno', mode: 'both', k: 3, anomaliesCount: 3,
    startAxes: ['campana', 'lana'], signal: ['taglia', 'passo'],
    hint: 'Sfida finale: 3 greggi e 3 intrusi sul Matese!',
    groups: [
      { n: 7, c: { lana: 0.5, taglia: 0.22, campana: 0.5, passo: 0.24 }, s: { lana: 0.2, taglia: 0.05, campana: 0.2, passo: 0.05 } },
      { n: 7, c: { lana: 0.5, taglia: 0.78, campana: 0.5, passo: 0.24 }, s: { lana: 0.2, taglia: 0.05, campana: 0.2, passo: 0.05 } },
      { n: 7, c: { lana: 0.5, taglia: 0.5, campana: 0.5, passo: 0.68 }, s: { lana: 0.2, taglia: 0.05, campana: 0.2, passo: 0.05 } },
    ],
    anomalies: [
      { lana: 0.4, taglia: 0.12, campana: 0.6, passo: 0.88 },
      { lana: 0.6, taglia: 0.88, campana: 0.4, passo: 0.88 },
      { lana: 0.5, taglia: 0.5, campana: 0.5, passo: 0.08 },
    ],
  },
];

// ------------------------------------------------------------------ Pure model
export function makeFlock(lv, seed = 1) {
  const r = rng(seed * 6151 + lv.id.length * 43);
  const gauss = () => { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
  const items = [];
  lv.groups.forEach((g, gi) => {
    for (let i = 0; i < g.n; i++) {
      const f = {};
      for (const t of TRAITS) f[t.id] = clamp(g.c[t.id] + gauss() * g.s[t.id], 0.05, 0.95);
      items.push({ id: items.length, group: gi, anomaly: false, f });
    }
  });
  lv.anomalies.forEach((a) => {
    const f = {};
    for (const t of TRAITS) f[t.id] = clamp(a[t.id], 0.05, 0.95);
    items.push({ id: items.length, group: -1, anomaly: true, f });
  });
  return items;
}

// Compute best permutation accuracy of k flags assigning normal sheep on axes (ax, ay)
export function evaluateAnomaly(lv, items, ax, ay, flags, markedSet) {
  let clusterAcc = 1;
  if (lv.k > 0) {
    if (flags.length < lv.k) {
      clusterAcc = 0;
    } else {
      const normals = items.filter((it) => !it.anomaly);
      const assigned = normals.map((it) => {
        let best = 0, bd = Infinity;
        flags.forEach((fl, fi) => {
          const d = Math.hypot(it.f[ax] - fl.x, it.f[ay] - fl.y);
          if (d < bd) { bd = d; best = fi; }
        });
        return best;
      });
      // Try all k! permutations (k <= 3 -> at most 6)
      const perms = lv.k === 1 ? [[0]] : lv.k === 2 ? [[0, 1], [1, 0]]
        : [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
      let bestMatch = 0;
      for (const p of perms) {
        let m = 0;
        normals.forEach((it, idx) => { if (p[assigned[idx]] === it.group) m += 1; });
        if (m > bestMatch) bestMatch = m;
      }
      clusterAcc = normals.length ? bestMatch / normals.length : 1;
    }
  }

  let anomFound = 0, anomFalse = 0;
  if (lv.anomaliesCount > 0) {
    for (const it of items) {
      const marked = markedSet.has(it.id);
      if (it.anomaly && marked) anomFound += 1;
      if (!it.anomaly && marked) anomFalse += 1;
    }
  }

  const clusterOk = lv.k === 0 || clusterAcc >= 0.88;
  const anomOk = lv.anomaliesCount === 0 || (anomFound === lv.anomaliesCount && anomFalse === 0);
  const pass = clusterOk && anomOk;
  const stars = !pass ? 0 : (clusterAcc >= 0.96 && anomFalse === 0 ? 3 : 2);
  return { clusterAcc, anomFound, anomFalse, clusterOk, anomOk, pass, stars };
}

// ------------------------------------------------------------------ Interactive Controller
export class AnomalyGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
  }

  get levels() { return ANOMALY_LEVELS; }
  get st() { return this.host.optState('anomaly'); }

  load(i) {
    this.li = i;
    this.lv = ANOMALY_LEVELS[i];
    this.items = makeFlock(this.lv, i + 1);
    this.ax = this.lv.startAxes[0];
    this.ay = this.lv.startAxes[1];
    this.flags = [];
    this.marked = new Set();
    this.tool = this.lv.anomaliesCount > 0 ? 'mark' : 'flag';
    this.evalRes = null;
    this.render();
  }

  setAxis(which, tid) {
    if (this.evalRes) this.evalRes = null;
    if (which === 'x') {
      if (tid === this.ay) this.ay = this.ax;
      this.ax = tid;
    } else {
      if (tid === this.ax) this.ax = this.ay;
      this.ay = tid;
    }
    this.flags = [];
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
    if (this.evalRes && this.evalRes.pass) return;
    if (this.evalRes) { this.evalRes = null; }
    const g = this.plotGeo();
    const px = e.clientX - g.r.left, py = e.clientY - g.r.top;
    const ux = clamp((px - g.x0) / g.s, 0.02, 0.98);
    const uy = clamp(1 - (py - g.y0) / g.s, 0.02, 0.98);

    if (this.tool === 'mark') {
      let best = -1, bd = 24;
      for (const it of this.items) {
        const ix = g.x0 + it.f[this.ax] * g.s, iy = g.y0 + (1 - it.f[this.ay]) * g.s;
        const d = Math.hypot(ix - px, iy - py);
        if (d < bd) { bd = d; best = it.id; }
      }
      if (best >= 0) {
        if (this.marked.has(best)) this.marked.delete(best);
        else if (this.marked.size < this.lv.anomaliesCount) this.marked.add(best);
      }
    } else {
      // Tap near existing flag removes it; placing beyond k drops the oldest flag (FIFO queue)!
      const hit = this.flags.findIndex((fl) => Math.hypot((fl.x - ux) * g.s, (fl.y - uy) * g.s) < 20);
      if (hit >= 0) this.flags.splice(hit, 1);
      else {
        if (this.flags.length >= this.lv.k) this.flags.shift();
        this.flags.push({ x: ux, y: uy });
      }
    }
    this.draw();
    this.renderStatus();
  }

  verify() {
    const res = evaluateAnomaly(this.lv, this.items, this.ax, this.ay, this.flags, this.marked);
    this.evalRes = res;
    if (res.pass) {
      const replay = this.st.passed.includes(this.lv.id);
      const base = res.stars === 3 ? 10 : 7;
      const coins = Math.round(base * (replay ? CONFIG.FLOCK.REPLAY_FACTOR : 1));
      const earned = this.host.recordPass('anomaly', this.lv.id, res.stars, coins);
      this.evalRes.coins = earned ?? coins;
    }
    this.draw();
    this.renderStatus();
  }

  draw() {
    if (!this.canvas || !this.lv) return;
    const { ctx, W, H } = fitPixelCanvas(this.canvas);
    ctx.clearRect(0, 0, W, H);
    const g = this.plotGeo();

    withPixels(ctx, (k) => {
      const gx = Math.round(g.x0 * k), gy = Math.round(g.y0 * k), gs = Math.round(g.s * k);
      ctx.fillStyle = '#e7f0dc'; ctx.fillRect(gx, gy, gs, gs);

      // Live Voronoi cluster tint when flags are placed
      if (this.flags.length > 0) {
        const step = 6;
        for (let py = 0; py < gs; py += step) {
          for (let px = 0; px < gs; px += step) {
            const ux = (px + step / 2) / gs, uy = 1 - (py + step / 2) / gs;
            let best = 0, bd = Infinity;
            this.flags.forEach((fl, fi) => {
              const d = Math.hypot(ux - fl.x, uy - fl.y);
              if (d < bd) { bd = d; best = fi; }
            });
            ctx.fillStyle = best === 0 ? 'rgba(216,96,76,0.16)' : best === 1 ? 'rgba(79,120,176,0.16)' : 'rgba(224,172,60,0.18)';
            ctx.fillRect(gx + px, gy + py, step, step);
          }
        }
      }

      // Subtle alpine grass tufts so the pasture feels alive
      ctx.fillStyle = '#c5dcb5';
      for (let i = 0; i < 16; i++) {
        const tx = gx + 8 + ((i * 37) % Math.max(10, gs - 16));
        const ty = gy + 8 + ((i * 53) % Math.max(10, gs - 16));
        ctx.fillRect(tx, ty, 3, 1); ctx.fillRect(tx + 1, ty - 1, 1, 1);
      }

      // Axes
      ctx.fillStyle = '#3a4850';
      ctx.fillRect(gx - 2, gy, 2, gs + 2);
      ctx.fillRect(gx - 2, gy + gs, gs + 2, 2);

      // Animals (sorted top to bottom for clean overlap)
      const sorted = this.items.slice().sort((a, b) => b.f[this.ay] - a.f[this.ay]);
      for (const it of sorted) {
        const px = Math.round((g.x0 + it.f[this.ax] * g.s) * k);
        const py = Math.round((g.y0 + (1 - it.f[this.ay]) * g.s) * k);
        const dir = it.id % 2 === 0 ? 'R' : 'L';
        const revealed = !!this.evalRes;
        if (revealed && it.anomaly) {
          drawDetailedWolf(ctx, px, py + 5, 'grey', dir, 0.72);
        } else {
          let ribbon = null;
          let coat = 'light';
          if (revealed && !it.anomaly) {
            ribbon = COL[it.group % 3];
            coat = it.group === 1 ? 'grey' : it.group === 2 ? 'dark' : 'light';
          } else if (this.flags.length > 0) {
            let best = 0, bd = Infinity;
            this.flags.forEach((fl, fi) => {
              const d = Math.hypot(it.f[this.ax] - fl.x, it.f[this.ay] - fl.y);
              if (d < bd) { bd = d; best = fi; }
            });
            ribbon = COL[best % 3];
          }
          drawDetailedSheep(ctx, px, py + 5, coat, dir, 0.72, ribbon);
        }

        // Marked anomaly frame
        if (this.marked.has(it.id)) {
          ctx.fillStyle = '#d8604c';
          ctx.fillRect(px - 10, py - 10, 20, 2); ctx.fillRect(px - 10, py + 7, 20, 2);
          ctx.fillRect(px - 10, py - 10, 2, 19); ctx.fillRect(px + 8, py - 10, 2, 19);
        }
      }

      // Placed herd flags
      this.flags.forEach((fl, fi) => {
        const px = Math.round((g.x0 + fl.x * g.s) * k);
        const py = Math.round((g.y0 + (1 - fl.y) * g.s) * k);
        ctx.fillStyle = '#22313a'; ctx.fillRect(px - 1, py - 12, 2, 14);
        ctx.fillStyle = COL[fi % 3]; ctx.fillRect(px + 1, py - 12, 9, 6);
        ctx.fillStyle = '#22313a'; ctx.fillRect(px - 3, py + 1, 6, 2);
      });
    });

    // Crisp axis labels
    const xl = traitLabel(this.ax);
    const yl = traitLabel(this.ay);
    ctx.font = '700 12px "Chakra Petch", system-ui, sans-serif';
    ctx.fillStyle = '#3a4850';
    ctx.textAlign = 'right'; ctx.textBaseline = 'top';
    ctx.fillText(`${xl} →`, g.x0 + g.s, g.y0 + g.s + 6);
    ctx.save(); ctx.translate(g.x0 - 8, g.y0 + g.s); ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(`${yl} →`, 0, 0); ctx.restore();
  }

  renderStatus() {
    const box = this.mount.querySelector('#an-status');
    const nextBtn = this.mount.querySelector('#an-next');
    const verifyBtn = this.mount.querySelector('#an-verify');
    if (!box) return;
    const lv = this.lv;
    const isLast = this.li === ANOMALY_LEVELS.length - 1;
    const ready = (lv.k === 0 || this.flags.length === lv.k) && (lv.anomaliesCount === 0 || this.marked.size === lv.anomaliesCount);
    if (verifyBtn) verifyBtn.disabled = !ready;

    if (!this.evalRes) {
      const parts = [];
      if (lv.k > 0) parts.push(`${tr('Bandierine', 'Flags')} ${this.flags.length}/${lv.k}`);
      if (lv.anomaliesCount > 0) parts.push(`${tr('Intrusi', 'Intruders')} ${this.marked.size}/${lv.anomaliesCount}`);
      box.innerHTML = `<div class="o-hint"><span>${parts.join(' · ')}</span><span class="rl-hint-sub">${anomHint(lv)}</span></div>`;
    } else {
      const r = this.evalRes;
      const msg = r.pass
        ? (isLast
          ? tr('Radura completata! Ora porta questa abilità nel Bosco!', 'Clearing complete! Now bring this skill into The Woods!')
          : tr('Perfetto! Hai trovato le misure giuste!', 'Perfect! You found the right measurements!'))
        : !r.anomOk
          ? tr(`Intrusi trovati: ${r.anomFound}/${lv.anomaliesCount}. Prova altri assi!`, `Intruders found: ${r.anomFound}/${lv.anomaliesCount}. Try different axes!`)
          : tr(`Gruppi separati al ${Math.round(r.clusterAcc * 100)}%: prova a cambiare gli assi X/Y!`, `Clusters separated at ${Math.round(r.clusterAcc * 100)}%: try changing the X/Y axes!`);
      const stars = [0, 1, 2].map((k) => `<span class="o-star${k < r.stars ? ' on' : ''}"></span>`).join('');
      box.innerHTML = `<div class="o-row"><span>${msg}</span>${r.pass ? `<span class="o-stars">${stars}</span>` : ''}` +
        `${r.coins ? `<b class="o-coins">+${r.coins} ${spriteImgHTML('u_coin', 16, 16)}</b>` : ''}</div>`;
    }
    const passed = this.st.passed.includes(lv.id) || this.host.unlockAll;
    if (nextBtn) {
      nextBtn.textContent = tr('Avanti', 'Next');
      nextBtn.disabled = !passed || isLast;
    }
    const markPill = this.mount.querySelector('[data-tool="mark"]');
    if (markPill) markPill.textContent = `${tr('Segna intruso', 'Mark intruder')} (${this.marked.size}/${lv.anomaliesCount})`;
    const flagPill = this.mount.querySelector('[data-tool="flag"]');
    if (flagPill) flagPill.textContent = `${tr('Bandierina', 'Flag')} (${this.flags.length}/${lv.k})`;
    this.host.updateHeader(this.li, ANOMALY_LEVELS.length, anomTitle(lv));
  }

  render() {
    const lv = this.lv;
    const axisBtns = (which, cur) =>
      `<div class="rl-row"><span class="rl-lbl">${tr('Asse', 'Axis')} ${which.toUpperCase()}</span><div class="rl-pills">` +
      TRAITS.map((t) => `<button class="btn rl-pill${cur === t.id ? ' on' : ''}" data-ax="${which}" data-t="${t.id}">${traitLabel(t.id)}</button>`).join('') +
      '</div></div>';

    const toolBar = lv.mode === 'both'
      ? `<div class="rl-row"><span class="rl-lbl">${tr('Strumento', 'Tool')}</span><div class="rl-pills">` +
        `<button class="btn rl-pill${this.tool === 'mark' ? ' on' : ''}" data-tool="mark">${tr('Segna intruso', 'Mark intruder')} (${this.marked.size}/${lv.anomaliesCount})</button>` +
        `<button class="btn rl-pill${this.tool === 'flag' ? ' on' : ''}" data-tool="flag">${tr('Bandierina', 'Flag')} (${this.flags.length}/${lv.k})</button>` +
        '</div></div>'
      : '';

    this.mount.innerHTML =
      `<div class="rl-stage"><div class="rl-head"><b>${anomTitle(lv)}</b>` +
      `<button class="btn rl-mini" id="an-clear">${tr('Pulisci', 'Clear')}</button></div>` +
      `<div class="rl-canvas-wrap an-canvas-wrap"><canvas id="an-canvas"></canvas></div>` +
      `<div class="rl-controls">${axisBtns('x', this.ax)}${axisBtns('y', this.ay)}${toolBar}</div></div>` +
      `<div class="s-bottom"><div class="o-result" id="an-status"></div>` +
      `<div class="s-actions">` +
      `<button class="btn primary big" id="an-verify">${tr('Verifica', 'Check')}</button>` +
      `<button class="btn olive big" id="an-next" disabled>${tr('Avanti', 'Next')}</button>` +
      '</div></div>';

    this.canvas = this.mount.querySelector('#an-canvas');
    this.canvas.addEventListener('pointerdown', (e) => this.onTapCanvas(e));
    this.mount.querySelectorAll('[data-ax]').forEach((b) => b.addEventListener('click', () => this.setAxis(b.dataset.ax, b.dataset.t)));
    this.mount.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => { this.tool = b.dataset.tool; this.render(); }));
    this.mount.querySelector('#an-clear').addEventListener('click', () => { this.flags = []; this.marked.clear(); this.evalRes = null; this.draw(); this.renderStatus(); });
    this.mount.querySelector('#an-verify').addEventListener('click', () => this.verify());
    this.mount.querySelector('#an-next').addEventListener('click', () => {
      if (this.li + 1 < ANOMALY_LEVELS.length) this.host.load(this.li + 1);
    });
    this.draw();
    this.renderStatus();
  }
}
