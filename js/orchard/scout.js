// Station 4 · Tab 2: Foggy Orchard (Active Sampling & Unlimited Fences, 10 levels).
// The orchard starts hidden under drifting pixel clouds. Tap locations through the clouds (using a
// limited sampling budget) to reveal whether each spot has apple trees or sheep, then draw as many
// straight or circular fences as you like! Locking clears all clouds to test on the full hidden map.
// No emoji, no L4 words.
import { CONFIG } from '../config.js';
import { fitPixelCanvas } from '../pixel.js';
import { withPixels, spriteImgHTML } from '../weighing/sprites.js';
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

export function scoutHelpHTML() {
  return tr(
    '<h2>Frutteto nebbioso · Campiona i dati!</h2>' +
    '<p>Il frutteto è coperto dalle <b>nuvole</b>! Hai un numero limitato di <b>esplorazioni</b>: tocca i punti che vuoi osservare per scoprire se sotto ci sono <b>alberi</b> o <b>pecore</b>.</p>' +
    '<p>Scegli bene dove campionare per capire dov\'è il <b>confine di decisione</b> <em>(decision boundary)</em>, poi passa a <b>Recinto dritto</b> o <b>Recinto tondo</b> (puoi metterne quanti vuoi!).</p>' +
    '<p>Quando tocchi <b>Blocca</b>, le nuvole spariscono e vedi tutto il frutteto reale: più il confine è preciso sul test, più stelle e monete guadagni!</p>',
    '<h2>Foggy Orchard · Sample Your Data!</h2>' +
    '<p>The orchard is hidden under <b>clouds</b>! You have a limited <b>sampling budget</b>: tap spots in the clouds to reveal whether <b>trees</b> or <b>sheep</b> live there.</p>' +
    '<p>Sample smartly to locate the hidden boundary, then switch to <b>Straight fence</b> or <b>Round fence</b> (unlimited fences!).</p>' +
    '<p>When you tap <b>Lock</b>, all clouds clear to reveal the full unseen test orchard!</p>',
  );
}

const C = (mx, my, r) => ({ type: 'circle', mx, my, r });
const inCirc = (c, x, y) => Math.hypot(x - c.mx, y - c.my) < c.r;

export const SCOUT_LEVELS = [
  {
    id: 'sc_meta', budget: 8, testN: 40, pass: 0.82,
    title: 'Oltre la nebbia', titleEn: 'Through the Fog',
    hint: 'Esplora tra le nuvole per trovare la linea verticale, poi traccia il recinto!',
    hintEn: 'Sample through the clouds to find the vertical boundary, then draw your fence!',
    zone: (x) => (x < 0.44 ? 'tree' : 'goat'),
  },
  {
    id: 'sc_diagonale', budget: 9, testN: 42, pass: 0.82,
    title: 'Sentiero obliquo', titleEn: 'Diagonal Ridge',
    hint: 'Il confine è inclinato: bastano pochi campioni lungo il bordo per indovinarlo!',
    hintEn: 'The boundary is tilted: sample near the edge to pinpoint the angle!',
    zone: (x, y) => (y < 0.18 + 0.66 * x ? 'tree' : 'goat'),
  },
  {
    id: 'sc_angolo', budget: 11, testN: 44, pass: 0.82,
    title: 'L\'angolo segreto', titleEn: 'Hidden Corner',
    hint: 'Gli alberi occupano solo un angolo del prato: usa due recinti dritti!',
    hintEn: 'Trees fill only one corner of the meadow: combine two straight fences!',
    zone: (x, y) => (x < 0.56 && y < 0.54 ? 'tree' : 'goat'),
  },
  {
    id: 'sc_fascia', budget: 12, testN: 44, pass: 0.82,
    title: 'La valle verde', titleEn: 'The Green Strip',
    hint: 'C\'è una fascia di alberi in mezzo alle pecore: scopri dove inizia e dove finisce.',
    hintEn: 'A band of trees runs across the middle: locate both borders.',
    zone: (x, y) => (y > 0.30 && y < 0.68 ? 'tree' : 'goat'),
  },
  {
    id: 'sc_isola', budget: 12, testN: 46, pass: 0.82,
    title: 'L\'isola tra le nuvole', titleEn: 'Cloud Island',
    hint: 'Un\'isola tonda di alberi! Campionando attorno scopri dove sta e il raggio, poi usa il recinto tondo.',
    hintEn: 'A round island of trees! Sample around it to find its spot & radius, then draw a round fence.',
    zone: (x, y) => (inCirc(C(0.54, 0.46, 0.27), x, y) ? 'tree' : 'goat'),
  },
  {
    id: 'sc_buco', budget: 13, testN: 46, pass: 0.82,
    title: 'Pecore in mezzo', titleEn: 'Sheep in the Middle',
    hint: 'Stavolta le pecore sono chiuse in un\'area tonda in mezzo agli alberi!',
    hintEn: 'This time the sheep live inside a circular patch surrounded by trees!',
    zone: (x, y) => (inCirc(C(0.45, 0.52, 0.27), x, y) ? 'goat' : 'tree'),
  },
  {
    id: 'sc_scacchi', budget: 14, testN: 48, pass: 0.80,
    title: 'Quattro campi', titleEn: 'Four Fields',
    hint: 'Esplora tutti e quattro i quadranti: due recinti che si incrociano bastano!',
    hintEn: 'Sample all four quadrants: two crossing straight fences separate them!',
    zone: (x, y) => ((x < 0.48) === (y < 0.52) ? 'tree' : 'goat'),
  },
  {
    id: 'sc_due_isole', budget: 15, testN: 48, pass: 0.80,
    title: 'Due radure nascoste', titleEn: 'Two Hidden Groves',
    hint: 'Ci sono due isole separate tra le nuvole: non fermarti dopo aver trovato la prima!',
    hintEn: 'Two separate tree islands hide under the clouds: keep exploring after finding the first!',
    zone: (x, y) => (inCirc(C(0.28, 0.30, 0.20), x, y) || inCirc(C(0.73, 0.70, 0.21), x, y) ? 'tree' : 'goat'),
  },
  {
    id: 'sc_cuneo', budget: 14, testN: 48, pass: 0.80,
    title: 'Il cuneo', titleEn: 'The Wedge',
    hint: 'Un triangolo di alberi spunta da un lato: combina due recinti obliqui.',
    hintEn: 'A wedge of trees juts out from one side: combine two angled fences.',
    zone: (x, y) => (x < 0.22 + 0.44 * y && y < 0.78 - 0.44 * x ? 'tree' : 'goat'),
  },
  {
    id: 'sc_misto', budget: 16, testN: 52, pass: 0.80,
    title: 'Frutteto del Matese', titleEn: 'Matese Orchard',
    hint: 'Sfida finale: una fascia e una radura nascosta! Usa campioni intelligenti e recinti misti.',
    hintEn: 'Final challenge: a strip and a hidden pocket! Sample smartly and mix straight + round fences.',
    zone: (x, y) => {
      const right = x >= 0.54;
      const pocket = inCirc(C(0.26, 0.50, 0.18), x, y);
      return (right || pocket) ? 'goat' : 'tree';
    },
  },
];

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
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

function drawTreePx(ctx, cx, cy, wrong) {
  ctx.fillStyle = 'rgba(20,35,30,0.22)'; ctx.fillRect(cx - 5, cy + 5, 10, 2);
  ctx.fillStyle = '#5c3c24'; ctx.fillRect(cx - 2, cy + 1, 4, 5);
  ctx.fillStyle = '#22313a';
  ctx.fillRect(cx - 7, cy - 7, 14, 9); ctx.fillRect(cx - 5, cy - 9, 10, 12);
  ctx.fillStyle = wrong ? '#b85a47' : '#3d7d3a';
  ctx.fillRect(cx - 6, cy - 6, 12, 7); ctx.fillRect(cx - 4, cy - 8, 8, 10);
  ctx.fillStyle = '#6db856'; ctx.fillRect(cx - 4, cy - 7, 5, 3);
  ctx.fillStyle = '#d94832'; ctx.fillRect(cx - 3, cy - 3, 2, 2); ctx.fillRect(cx + 2, cy - 5, 2, 2);
}

function drawSheepPx(ctx, cx, cy, wrong) {
  ctx.fillStyle = 'rgba(20,35,30,0.22)'; ctx.fillRect(cx - 6, cy + 5, 12, 2);
  ctx.fillStyle = '#22313a';
  ctx.fillRect(cx - 7, cy - 5, 12, 8); ctx.fillRect(cx - 5, cy - 7, 8, 11);
  ctx.fillRect(cx + 3, cy - 4, 5, 5);
  ctx.fillRect(cx - 5, cy + 2, 2, 4); ctx.fillRect(cx + 1, cy + 2, 2, 4);
  ctx.fillStyle = wrong ? '#f7b2a6' : '#f7f2e6';
  ctx.fillRect(cx - 6, cy - 4, 10, 6); ctx.fillRect(cx - 4, cy - 6, 6, 9);
  ctx.fillStyle = '#3a464e'; ctx.fillRect(cx + 4, cy - 3, 3, 3);
  ctx.fillStyle = '#fbf7ef'; ctx.fillRect(cx + 6, cy - 2, 1, 1);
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
    this.rotByLevel = new Map();
    this.rot = 0;
  }

  load(i, rotate = false) {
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
    this.li = i;
    this.lv = SCOUT_LEVELS[i];
    this.mode = 'scout';
    this.samples = [];
    this.fences = [];
    this.testPts = makeScoutTest(this.lv, i + 1, this.rot);
    this.phase = 'play';
    this.drag = null;
    this.lastEval = null;
    this.render();
  }

  budgetLeft() { return Math.max(0, this.lv.budget - this.samples.length); }

  render() {
    const lv = this.lv;
    const left = this.budgetLeft();
    const title = isEn() ? lv.titleEn : lv.title;
    const hint = isEn() ? lv.hintEn : lv.hint;
    const badge = this.phase === 'done'
      ? `${title} · ${Math.round(this.lastEval.testAcc * 100)}%`
      : `${title} · ${this.samples.length}/${lv.budget}`;
    this.host.updateHeader(this.li, SCOUT_LEVELS.length, badge);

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
      const st = [0, 1, 2].map((k) => `<span class="o-star${k < ev.stars ? ' on' : ''}"></span>`).join('');
      const coinSpan = ev.earned > 0 ? `<span class="o-coins">+${ev.earned} ${spriteImgHTML('u_coin', 16, 16)}</span>` : '';
      resHTML = `<div class="o-res-top"><span class="o-stars">${st}</span><span>${tr('Test:', 'Test:')} <b>${Math.round(ev.testAcc * 100)}%</b></span>${coinSpan}</div>` +
        `<div class="o-res-note">${ev.pass ? tr('Le nuvole si sono aperte: ottimo campionamento!', 'Clouds cleared: great sampling & boundary!') : tr(`Serve almeno ${Math.round(lv.pass * 100)}% sul test: riprova (la mappa ruota)!`, `Need at least ${Math.round(lv.pass * 100)}% on test: retry (map rotates)!`)}</div>`;
    }

    const last = this.li === SCOUT_LEVELS.length - 1;
    const canNext = !last && this.host.isLevelOpen('scout', this.li + 1);

    this.mount.innerHTML =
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
            ? `<button class="btn big" id="sc-retry">${tr('Riprova', 'Retry')}</button>` +
              `<button class="btn primary big${canNext ? ' ready' : ''}" id="sc-next" ${canNext ? '' : 'disabled'}>${tr('Avanti', 'Next')}</button>`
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
    this.mount.querySelector('#sc-next')?.addEventListener('click', () => { if (this.li + 1 < SCOUT_LEVELS.length) this.host.load(this.li + 1); });

    this.canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    this.canvas.addEventListener('pointermove', (e) => this.onMove(e));
    this.canvas.addEventListener('pointerup', (e) => this.onUp(e));
    this.canvas.addEventListener('pointercancel', () => { this.drag = null; this.draw(); });

    this.draw();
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
      // Sample directly from the exact rotated ground truth right under the cursor (zero noise!)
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
    if (ev.pass) {
      const base = ev.stars === 3 ? 8 : ev.stars === 2 ? 6 : 4;
      earned = this.host.recordPass('scout', this.lv.id, ev.stars, base);
    }
    this.lastEval = { ...ev, earned };
    this.phase = 'done';
    this.render();
  }

  draw() {
    if (!this.canvas) return;
    const { ctx, W: w, H: h } = fitPixelCanvas(this.canvas);
    const activeFences = this.drag
      ? [...this.fences, makeFence(this.drag.type, this.drag.x1, this.drag.y1, this.drag.x2, this.drag.y2)].filter(Boolean)
      : this.fences;
    const evNow = activeFences.length && this.samples.length ? evaluate(this.samples, activeFences) : null;

    // Base orchard meadow (drawn directly in fitPixelCanvas CSS coordinates so 100% aligned with clicks!)
    ctx.fillStyle = '#6da656'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#639b4d';
    for (let y = 0; y < h; y += 16) for (let x = (y % 32 === 0 ? 0 : 8); x < w; x += 16) ctx.fillRect(x, y, 8, 8);

    // Tint predicted tree vs sheep zones if fences exist
    if (evNow) {
      const step = 6;
      for (let py = 0; py < h; py += step) {
        for (let px = 0; px < w; px += step) {
          const pred = classifyPoint(activeFences, evNow.winner, (px + step / 2) / w, (py + step / 2) / h);
          ctx.fillStyle = pred === 'tree' ? 'rgba(62, 140, 68, 0.28)' : 'rgba(205, 86, 62, 0.25)';
          ctx.fillRect(px, py, step, step);
        }
      }
    }

    // While playing: cover in pixel clouds, punching only a tiny tight peek window around each sampled icon!
    if (this.phase === 'play') {
      const cStep = 6;
      const peekPx = 15;
      for (let py = 0; py < h; py += cStep) {
        for (let px = 0; px < w; px += cStep) {
          const mx = px + cStep / 2, my = py + cStep / 2;
          let cleared = false;
          for (const s of this.samples) {
            if (Math.hypot(mx - s.x * w, my - s.y * h) < peekPx) { cleared = true; break; }
          }
          if (!cleared) {
            const puff = ((Math.floor(px / 18) * 7 + Math.floor(py / 15) * 11) % 3);
            ctx.fillStyle = puff === 0 ? 'rgba(235, 242, 246, 0.92)' : puff === 1 ? 'rgba(218, 229, 236, 0.92)' : 'rgba(246, 250, 252, 0.92)';
            ctx.fillRect(px, py, cStep, cStep);
          }
        }
      }
    }

    // Draw revealed unseen test points once locked!
    if (this.phase === 'done' && this.lastEval) {
      for (const p of this.testPts) {
        const pred = classifyPoint(this.fences, this.lastEval.winner, p.x, p.y);
        const wrong = pred !== p.kind;
        const cx = Math.round(p.x * w), cy = Math.round(p.y * h);
        if (p.kind === 'tree') drawTreePx(ctx, cx, cy, wrong);
        else drawSheepPx(ctx, cx, cy, wrong);
        if (wrong) {
          ctx.strokeStyle = '#c43e29'; ctx.lineWidth = 2;
          ctx.strokeRect(cx - 9, cy - 9, 18, 18);
        }
      }
    }

    // Draw sampled ground-truth spots (tiny crisp yellow ring right around the single revealed icon!)
    for (const s of this.samples) {
      const cx = Math.round(s.x * w), cy = Math.round(s.y * h);
      ctx.strokeStyle = '#f5ca63'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.stroke();
      if (s.kind === 'tree') drawTreePx(ctx, cx, cy, false);
      else drawSheepPx(ctx, cx, cy, false);
    }

    // Draw fences (matching model.js normalized coordinates pixel-for-pixel!)
    for (const f of activeFences) {
      ctx.strokeStyle = '#22313a'; ctx.lineWidth = 5;
      ctx.beginPath();
      if (f.type === 'line') {
        ctx.moveTo(f.x1 * w, f.y1 * h); ctx.lineTo(f.x2 * w, f.y2 * h);
      } else {
        ctx.ellipse(f.mx * w, f.my * h, f.r * w, f.r * h, 0, 0, Math.PI * 2);
      }
      ctx.stroke();
      ctx.strokeStyle = '#e5b869'; ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }
}
