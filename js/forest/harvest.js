// Station 6 · Tab 3: Harvest Feature Lab (Feature Scaling / Normalization & Engineered Ratios, 8 levels).
// Teaches why raw feature scales (grams 0..500 vs acidity 0..1) break distance-based AI until
// normalized, AND how engineering derived features (Density = Weight/Size, Sweetness = Sugar/Acid)
// separates classes that overlap on every raw axis! No emoji.
import { fitPixelCanvas } from '../pixel.js';
import { spriteImgHTML } from '../weighing/sprites.js';
import { tr, isEn } from '../i18n.js';

export function harvestHelpHTML() {
  return tr(
    '<h2>Laboratorio raccolto · Scala e crea nuove misure</h2>' +
    '<p>Due segreti fondamentali dei dati per l\'IA:</p>' +
    '<p>1. <b>Normalizza le scale</b>: se un asse va da 0 a 500 g e l\'altro da 0 a 1, l\'IA guarda solo i grammi! Attiva <b>Normalizza (0–1)</b> per dar loro lo stesso peso.<br>' +
    '2. <b>Crea nuove caratteristiche</b>: a volte né il Peso né il Diametro da soli bastano, ma il loro rapporto (<b>Densità = Peso / Diametro</b>) separa subito le mele sane da quelle vuote!</p>',
    '<h2>Harvest Feature Lab · Scaling & Engineering</h2>' +
    '<p>Two essential data superpowers for AI:</p>' +
    '<p>1. <b>Normalize scales</b>: if one axis spans 0–500 g and the other spans 0–1, AI ignores the tiny axis! Toggle <b>Normalize (0–1)</b> so both matter equally.<br>' +
    '2. <b>Engineer new features</b>: sometimes neither Weight nor Size alone separates crisp from hollow apples — until you plot <b>Density = Weight / Size</b>!</p>',
  );
}

const FEAT_DEFS = {
  wt:      { it: 'Peso (g)',         en: 'Weight (g)',     fn: (p) => p.wt },
  sz:      { it: 'Diametro (cm)',    en: 'Size (cm)',      fn: (p) => p.sz },
  sug:     { it: 'Zucchero (Brix)',  en: 'Sugar (Brix)',   fn: (p) => p.sug },
  acid:    { it: 'Acidità (pH)',     en: 'Acidity (pH)',   fn: (p) => p.acid },
  density: { it: 'Densità (Peso/Diam)', en: 'Density (Wt/Size)', fn: (p) => p.wt / Math.max(0.5, p.sz) },
  sweet:   { it: 'Dolcezza (Zucc/Acid)', en: 'Sweetness (Sug/Acid)', fn: (p) => p.sug / Math.max(0.2, p.acid) },
  area:    { it: 'Volume (Diam²)',   en: 'Area (Size²)',   fn: (p) => p.sz * p.sz },
};
const fLbl = (id) => (isEn() ? FEAT_DEFS[id].en : FEAT_DEFS[id].it);

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export const HARVEST_LEVELS = [
  {
    id: 'hv_scale1', pass: 0.90, mode: 'scale',
    title: 'Grammi contro pH!', titleEn: 'Grams vs. pH!',
    story: 'Il Peso va da 100 a 300 g, l\'Acidità da 3,0 a 4,0: senza normalizzare l\'IA vede solo i grammi! Attiva Normalizza.',
    storyEn: 'Weight ranges 100–300 g while Acidity is 3.0–4.0: without scaling, AI only sees grams! Toggle Normalize.',
    feats: ['wt', 'acid', 'sz'], startAxes: ['wt', 'acid'], allowNorm: true, startNorm: false,
    gen(r) {
      const pts = [];
      for (let i = 0; i < 14; i++) {
        pts.push({ c: 'good', wt: 120 + r() * 160, acid: 3.1 + r() * 0.22, sz: 6 + r() * 3, sug: 12 });
        pts.push({ c: 'bad',  wt: 120 + r() * 160, acid: 3.68 + r() * 0.24, sz: 6 + r() * 3, sug: 12 });
      }
      return pts;
    },
  },
  {
    id: 'hv_density', pass: 0.90, mode: 'eng',
    title: 'Mele vuote dentro!', titleEn: 'Hollow Apples!',
    story: 'Il Peso da solo inganna (una mela piccola sana pesa come una grande vuota)! Seleziona Densità (Peso/Diam).',
    storyEn: 'Weight alone fools the AI (a small crisp apple weighs the same as a big hollow one)! Plot Density (Wt/Size).',
    feats: ['wt', 'sz', 'density', 'acid'], startAxes: ['wt', 'acid'], allowNorm: true, startNorm: true,
    gen(r) {
      const pts = [];
      for (let i = 0; i < 15; i++) {
        const s1 = 3 + r() * 7;
        pts.push({ c: 'good', sz: s1, wt: s1 * (25 + r() * 3), acid: 3.2 + r() * 0.6, sug: 12 });
        const s2 = 3 + r() * 7;
        pts.push({ c: 'bad',  sz: s2, wt: s2 * (14 + r() * 3), acid: 3.2 + r() * 0.6, sug: 12 });
      }
      return pts;
    },
  },
  {
    id: 'hv_scale2', pass: 0.90, mode: 'scale',
    title: 'Miele e zucchero', titleEn: 'Honey & Sugar Scale',
    story: 'Trova gli assi giusti (Peso e Zucchero) E normalizza le scale, perché i grammi schiacciano lo zucchero!',
    storyEn: 'Pick the right axes (Weight & Sugar) AND normalize scales so grams stop drowning out sugar!',
    feats: ['wt', 'sz', 'sug', 'acid'], startAxes: ['wt', 'sz'], allowNorm: true, startNorm: false,
    gen(r) {
      const pts = [];
      for (let i = 0; i < 14; i++) {
        pts.push({ c: 'good', wt: 200 + r() * 260, sug: 14.5 + r() * 1.4, sz: 5 + r() * 4, acid: 3.5 + r() * 0.4 });
        pts.push({ c: 'bad',  wt: 200 + r() * 260, sug: 9.0 + r() * 1.4,  sz: 5 + r() * 4, acid: 3.5 + r() * 0.4 });
      }
      return pts;
    },
  },
  {
    id: 'hv_sweet', pass: 0.90, mode: 'eng',
    title: 'Uva matura', titleEn: 'Ripe Grapes Ratio',
    story: 'Lo Zucchero da solo non basta (conta il rapporto Zucchero / Acidità)! Scegli la caratteristica composta Dolcezza.',
    storyEn: 'Sugar alone is misleading (the Sugar / Acidity ratio matters)! Plot the engineered Sweetness feature.',
    feats: ['sug', 'acid', 'sweet', 'wt'], startAxes: ['sug', 'wt'], allowNorm: true, startNorm: true,
    gen(r) {
      const pts = [];
      for (let i = 0; i < 15; i++) {
        const a1 = 2.0 + r() * 2.5;
        pts.push({ c: 'good', acid: a1, sug: a1 * (4.8 + r() * 0.5), wt: 100 + r() * 100, sz: 5 });
        const a2 = 2.0 + r() * 2.5;
        pts.push({ c: 'bad',  acid: a2, sug: a2 * (2.6 + r() * 0.5), wt: 100 + r() * 100, sz: 5 });
      }
      return pts;
    },
  },
  {
    id: 'hv_combo1', pass: 0.90, mode: 'both',
    title: 'Formaggi leggeri + scala', titleEn: 'Cheese Density + Scale',
    story: 'Combina tutto: scegli Densità contro Peso E ricorda di normalizzare le scale!',
    storyEn: 'Combine both skills: pick Density vs Weight AND normalize the scales!',
    feats: ['wt', 'sz', 'density', 'acid'], startAxes: ['wt', 'acid'], allowNorm: true, startNorm: false,
    gen(r) {
      const pts = [];
      for (let i = 0; i < 15; i++) {
        const s1 = 8 + r() * 16;
        pts.push({ c: 'good', sz: s1, wt: s1 * (36 + r() * 3), acid: 4.5 + r() * 0.6, sug: 10 });
        const s2 = 8 + r() * 16;
        pts.push({ c: 'bad',  sz: s2, wt: s2 * (22 + r() * 3), acid: 4.5 + r() * 0.6, sug: 10 });
      }
      return pts;
    },
  },
  {
    id: 'hv_two_ratios', pass: 0.88, mode: 'both',
    title: 'Doppia ricetta!', titleEn: 'Double Engineered!',
    story: 'Serve sia Densità sia Dolcezza sugli assi X e Y per separare i 4 lotti del raccolto!',
    storyEn: 'Put BOTH Density and Sweetness on X and Y to separate the 4 harvest lots!',
    feats: ['wt', 'sz', 'sug', 'acid', 'density', 'sweet'], startAxes: ['wt', 'sug'], allowNorm: true, startNorm: false,
    gen(r) {
      const pts = [];
      const mk = (c, d, sw) => {
        const sz = 5 + r() * 4, acid = 2.2 + r() * 1.8;
        pts.push({ c, sz, wt: sz * (d + r() * 2), acid, sug: acid * (sw + r() * 0.4) });
      };
      for (let i = 0; i < 8; i++) { mk('good', 27, 5.0); mk('good', 15, 2.7); mk('bad', 27, 2.7); mk('bad', 15, 5.0); }
      return pts;
    },
  },
];

// Evaluates a simple nearest-centroid / 3-NN classifier on the chosen 2 axes (raw vs normalized!)
export function evaluateHarvest(pts, axX, axY, normalized) {
  const xs = pts.map(FEAT_DEFS[axX].fn);
  const ys = pts.map(FEAT_DEFS[axY].fn);
  const minX = Math.min(...xs), maxX = Math.max(...xs), spanX = Math.max(1e-6, maxX - minX);
  const minY = Math.min(...ys), maxY = Math.max(...ys), spanY = Math.max(1e-6, maxY - minY);

  const coords = pts.map((p, i) => ({
    c: p.c,
    x: normalized ? (xs[i] - minX) / spanX : xs[i],
    y: normalized ? (ys[i] - minY) / spanY : ys[i],
    nx: (xs[i] - minX) / spanX,
    ny: (ys[i] - minY) / spanY,
  }));

  // Leave-one-out 3-NN accuracy directly reflects whether raw scale ruins distances!
  let right = 0;
  for (let i = 0; i < coords.length; i++) {
    const a = coords[i];
    const dists = [];
    for (let j = 0; j < coords.length; j++) {
      if (i === j) continue;
      const b = coords[j];
      dists.push({ d: Math.hypot(a.x - b.x, a.y - b.y), c: b.c });
    }
    dists.sort((u, v) => u.d - v.d);
    const votes = dists.slice(0, 3).filter((u) => u.c === 'good').length;
    const pred = votes >= 2 ? 'good' : 'bad';
    if (pred === a.c) right += 1;
  }
  const acc = right / Math.max(1, coords.length);
  return { acc, right, total: coords.length, coords, minX, maxX, minY, maxY };
}

export class HarvestLabGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
    this.pts = [];
    this.axX = 'wt';
    this.axY = 'acid';
    this.norm = false;
    this.tested = null;
  }

  load(i) {
    this.li = i;
    this.lv = HARVEST_LEVELS[i];
    this.pts = this.lv.gen(rng((i + 1) * 997));
    this.axX = this.lv.startAxes[0];
    this.axY = this.lv.startAxes[1];
    this.norm = !!this.lv.startNorm;
    this.tested = null;
    this.render();
  }

  render() {
    const lv = this.lv;
    const title = isEn() ? lv.titleEn : lv.title;
    const story = isEn() ? lv.storyEn : lv.story;
    this.host.updateHeader(this.li, HARVEST_LEVELS.length, title);

    const optBtns = (which, cur) => lv.feats.map((fid) =>
      `<button class="btn hv-ax${cur === fid ? ' on' : ''}" data-ax="${which}" data-f="${fid}">${fLbl(fid)}</button>`,
    ).join('');

    let resHTML = story;
    if (this.tested) {
      const ev = this.tested;
      const st = [0, 1, 2].map((k) => `<span class="o-star${k < ev.stars ? ' on' : ''}"></span>`).join('');
      const coinSpan = ev.earned > 0 ? `<span class="o-coins">+${ev.earned} ${spriteImgHTML('u_coin', 16, 16)}</span>` : '';
      const msg = ev.pass
        ? tr(`Separazione perfetta: ${Math.round(ev.acc * 100)}% di accuratezza!`, `Clean separation: ${Math.round(ev.acc * 100)}% accuracy!`)
        : tr(`Solo ${Math.round(ev.acc * 100)}%: prova a cambiare gli assi o attivare Normalizza!`, `Only ${Math.round(ev.acc * 100)}%: try switching axes or toggling Normalize!`);
      resHTML = `<div class="o-res-top"><span class="o-stars">${st}</span><span>${msg}</span>${coinSpan}</div>`;
    }

    const last = this.li === HARVEST_LEVELS.length - 1;
    const canNext = !last && this.host.isLevelOpen('harvest', this.li + 1);

    this.mount.innerHTML =
      '<div class="hv-wrap">' +
        `<div class="hv-row"><span>X:</span><div class="hv-pills">${optBtns('x', this.axX)}</div></div>` +
        `<div class="hv-row"><span>Y:</span><div class="hv-pills">${optBtns('y', this.axY)}</div></div>` +
        `<div class="hv-norm-row"><button class="btn hv-norm${this.norm ? ' on' : ''}" id="hv-norm">${tr('Normalizza scale (0–1):', 'Normalize scales (0–1):')} <b>${this.norm ? tr('SI', 'ON') : 'NO'}</b></button></div>` +
        '<div class="hv-canvas-wrap"><canvas id="hv-canvas"></canvas></div>' +
      '</div>' +
      '<div class="s-bottom">' +
        `<div class="o-result">${resHTML}</div>` +
        '<div class="s-actions">' +
          `<button class="btn olive big" id="hv-test">${tr('Testa l\'IA', 'Test AI')}</button>` +
          `<button class="btn primary big${canNext ? ' ready' : ''}" id="hv-next" ${canNext ? '' : 'disabled'}>${tr('Avanti', 'Next')}</button>` +
        '</div>' +
      '</div>';

    this.canvas = this.mount.querySelector('#hv-canvas');
    this.mount.querySelectorAll('[data-ax]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.dataset.ax === 'x') this.axX = b.dataset.f;
        else this.axY = b.dataset.f;
        this.tested = null;
        this.render();
      });
    });
    this.mount.querySelector('#hv-norm').addEventListener('click', () => {
      this.norm = !this.norm;
      this.tested = null;
      this.render();
    });
    this.mount.querySelector('#hv-test').addEventListener('click', () => {
      const ev = evaluateHarvest(this.pts, this.axX, this.axY, this.norm);
      const pass = ev.acc >= lv.pass;
      const stars = !pass ? 0 : ev.acc >= 0.96 ? 3 : 2;
      let earned = 0;
      if (pass) earned = this.host.recordPass('harvest', lv.id, stars, stars === 3 ? 8 : 6);
      this.tested = { ...ev, pass, stars, earned };
      this.render();
    });
    this.mount.querySelector('#hv-next').addEventListener('click', () => {
      if (this.li + 1 < HARVEST_LEVELS.length) this.host.load(this.li + 1);
    });
    this.draw();
  }

  draw() {
    if (!this.canvas) return;
    const { ctx, W: w, H: h } = fitPixelCanvas(this.canvas);
    ctx.fillStyle = '#fbf7ef'; ctx.fillRect(0, 0, w, h);

    const ev = evaluateHarvest(this.pts, this.axX, this.axY, this.norm);
    const padL = 36, padR = 14, padT = 14, padB = 26;
    const pw = w - padL - padR, ph = h - padT - padB;

    // Show actual aspect compression when NOT normalized so kids VISUALLY see why grams crush pH!
    const rawSpanX = Math.max(0.01, ev.maxX - ev.minX);
    const rawSpanY = Math.max(0.01, ev.maxY - ev.minY);
    const ratio = this.norm ? 1 : Math.min(14, Math.max(1 / 14, rawSpanX / rawSpanY));
    const effW = ratio >= 1 ? pw : Math.max(24, pw * ratio);
    const effH = ratio <= 1 ? ph : Math.max(20, ph / ratio);
    const ox = padL + (pw - effW) / 2;
    const oy = padT + (ph - effH) / 2;

    // Grid box
    ctx.fillStyle = '#f3ece0'; ctx.fillRect(padL, padT, pw, ph);
    ctx.strokeStyle = '#9aa8b0'; ctx.lineWidth = 1; ctx.strokeRect(padL, padT, pw, ph);
    if (!this.norm && (ratio > 2.2 || ratio < 0.45)) {
      ctx.fillStyle = 'rgba(201, 63, 50, 0.12)';
      ctx.fillRect(ox, oy, effW, effH);
      ctx.fillStyle = '#a83c2d'; ctx.font = '700 9px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(tr('Scala schiacciata! Attiva Normalizza', 'Squashed scale! Toggle Normalize'), padL + pw / 2, padT + 12);
    }

    // Plot points
    for (const pt of ev.coords) {
      const px = ox + pt.nx * effW;
      const py = oy + (1 - pt.ny) * effH;
      ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = pt.c === 'good' ? '#3f8c47' : '#c94c38';
      ctx.fill();
      ctx.strokeStyle = '#22313a'; ctx.lineWidth = 1.5; ctx.stroke();
    }

    // Axis labels
    ctx.fillStyle = '#22313a'; ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${fLbl(this.axX)} →`, padL + pw / 2, h - 7);
    ctx.save();
    ctx.translate(12, padT + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText(`${fLbl(this.axY)} →`, 0, 0);
    ctx.restore();
  }
}
