// Minigame 3: Il frutteto. Untimed decision-boundary game:
// - Draw straight or circular fences with live full-boundary preview and live shaded decision zones.
// - Adjust fences by dragging their handles, undo or clear freely before locking in.
// - Tap "Blocca recinti" to reveal unseen test trees & goats and see how well your boundary generalizes!
// - 12 progressive levels + endless mode once completed. No emoji, no L4 words.
import { CONFIG } from '../config.js';
import { fitPixelCanvas } from '../pixel.js';
import { withPixels, blit, size, onSpritesReady, spriteImgHTML } from '../weighing/sprites.js';
import { ORCHARD_LEVELS, makeEndlessLevel } from './levels.js';
import { makeDataset, evaluate, evaluateTrainTest, bestScore, starsFor, payFor, clipToSquare, lineHandles, pieceKey, levelOpen } from './model.js';
import { tr, isEn, ORCHARD_LEVELS_EN } from '../i18n.js';

const MARGIN = 14;
const HIT = 24;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => 1 - (1 - t) ** 3;

const ORCHARD_HINTS_EN = {
  meta: 'Drag a straight fence between trees and goats.',
  storto: 'Your fence can also be slanted.',
  ripido: 'One rebel goat does not change the best boundary.',
  angolo: 'Use two straight fences to close off a corner.',
  striscia: 'Two parallel fences protect the middle strip.',
  cuneo: 'Two angled fences and a few stray intruders.',
  vento: 'Some mistakes are unavoidable: think about the test set!',
  scacchi: 'Two crossing fences split the field into four zones.',
  isola: 'New! Pick the round fence to enclose an island.',
  anello: 'A round fence can trap the goats inside!',
  due_isole: 'Use two round fences for two separate islands.',
  misto: 'Combine a straight fence and a round fence!',
};
const orchardTitle = (lv) => {
  if (!isEn()) return lv.title;
  if (lv.endless) return lv.title.replace(/^Infinito/, 'Endless');
  return ORCHARD_LEVELS_EN[lv.id] || lv.title;
};
const orchardHint = (lv) => {
  if (!isEn()) return lv.hint;
  if (lv.endless) return 'Check the sample carefully and place your fences!';
  return ORCHARD_HINTS_EN[lv.id] || lv.hint;
};

export function helpHTML() {
  return tr(
    '<h2>Il frutteto</h2>' +
    '<p>Le capre vogliono la frutta! Trascina sul prato per mettere un recinto dritto (o tondo nei livelli avanzati). Puoi spostare i pallini gialli per sistemarlo con calma, senza cronometro.</p>' +
    '<p>Le zone verdi sono protette per gli alberi, quelle rosse restano alle capre. Quando tocchi <b>Blocca recinti</b> arrivano nuovi alberi e capre del <b>test</b>!</p>' +
    '<p>Il recinto è un <b>confine di decisione</b> <em>(decision boundary)</em>: divide lo spazio in zone, una per tipo.</p>',
    '<h2>The Orchard</h2>' +
    '<p>The goats want the fruit! Drag across the meadow to place a straight fence (or a round fence in later levels). Drag the yellow handles to adjust it carefully, with no timer.</p>' +
    '<p>Green zones protect the trees, red zones belong to the goats. When you tap <b>Lock</b>, unseen <b>test</b> trees and goats appear!</p>' +
    '<p>Each fence is a <b>decision boundary</b>: it splits space into zones, one for each class.</p>',
  );
}

export class OrchardGame {
  constructor(root, app) {
    this.root = root;
    this.app = app;
    const $ = (id) => root.querySelector(`#${id}`);
    this.el = {
      canvas: $('o-field'), levels: $('o-levels'), levelNo: $('o-level-no'), fences: $('o-fences'),
      title: $('o-title'), tools: $('o-tools'), toolLine: $('o-tool-line'), toolCirc: $('o-tool-circ'),
      undo: $('o-undo'), clear: $('o-clear'), lock: $('o-lock'),
      result: $('o-result'), retry: $('o-retry'), next: $('o-next'),
    };
    this.loop = (t) => this.frame(t);
    this.li = 0;
    this.endlessN = 0;
    this.attempt = 0;
    this.tool = 'line';
    const c = this.el.canvas;
    c.addEventListener('pointerdown', (e) => this.down(e));
    c.addEventListener('pointermove', (e) => this.move(e));
    c.addEventListener('pointerup', (e) => this.up(e));
    c.addEventListener('pointercancel', () => { this.draft = null; this.dragHandle = null; });
    this.el.toolLine.addEventListener('click', () => this.setTool('line'));
    this.el.toolCirc.addEventListener('click', () => this.setTool('circle'));
    this.el.undo.addEventListener('click', () => this.undoFence());
    this.el.clear.addEventListener('click', () => this.clearFences());
    this.el.lock.addEventListener('click', () => this.lockIn());
    this.el.retry.addEventListener('click', () => this.reloadCurrent());
    this.el.next.addEventListener('click', () => this.goNext());
    this.el.levels.addEventListener('click', () => this.openLevels());
    onSpritesReady(() => this.renderBar());
  }

  get lab() { return this.app.getState().lab; }
  get unlockAll() { return this.app.unlockAllLevels ? this.app.unlockAllLevels() : !!this.app.getState().testMode; }

  show() {
    this.active = true;
    const id = this.lab.current;
    let i = ORCHARD_LEVELS.findIndex((l) => l.id === id);
    if (i < 0) i = this.firstUnpassed();
    this.load(i);
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this.loop);
  }

  hide() { this.active = false; cancelAnimationFrame(this.raf); }
  refresh() { this.renderBar(); if (this.lv) this.renderResult(); }
  reset() { this.li = 0; this.endlessN = 0; this.train = null; this.test = null; }

  firstUnpassed() {
    const i = ORCHARD_LEVELS.findIndex((l) => !this.lab.passed.includes(l.id));
    return i < 0 ? 0 : i;
  }

  setTool(t) {
    if (!this.lv || !this.lv.tools.includes(t)) return;
    this.tool = t;
    this.renderBar();
  }

  reloadCurrent() {
    if (this.endlessN > 0) this.loadEndless(this.endlessN);
    else this.load(this.li);
  }

  goNext() {
    if (this.endlessN > 0) {
      if (this.outcome && this.outcome.pass) this.loadEndless(this.endlessN + 1);
      return;
    }
    if (!this.unlockAll && !this.lab.passed.includes(this.lv.id)) return;
    if (this.li < ORCHARD_LEVELS.length - 1) this.load(this.li + 1);
    else if (this.unlockAll || ORCHARD_LEVELS.every((l) => this.lab.passed.includes(l.id))) this.loadEndless(1);
  }

  load(i) {
    if (!levelOpen(this.lab, i, ORCHARD_LEVELS, this.unlockAll)) i = this.firstUnpassed();
    this.endlessN = 0;
    this.li = i;
    this.startLevel(ORCHARD_LEVELS[i]);
    this.lab.current = this.lv.id;
    this.app.save();
  }

  loadEndless(n) {
    this.endlessN = n;
    this.startLevel(makeEndlessLevel(n));
  }

  startLevel(lv) {
    this.lv = lv;
    this.tool = lv.defaultTool || lv.tools[0] || 'line';
    this.attempt += 1;
    const ds = makeDataset(lv, this.attempt * 13 + this.li + this.endlessN * 7);
    this.train = ds.train;
    this.test = ds.test;
    this.best = bestScore(lv, this.train, this.test);
    this.fences = [];
    this.draft = null;
    this.dragHandle = null;
    this.eats = [];
    this.phase = 'play';
    this.outcome = null;
    this.ev = null;
    this.eatT0 = 0;
    this.renderBar();
    this.renderResult();
  }

  undoFence() {
    if (this.phase !== 'play' || !this.fences.length) return;
    this.fences.pop();
    this.renderBar();
    this.renderResult();
  }

  clearFences() {
    if (this.phase !== 'play' || !this.fences.length) return;
    this.fences = [];
    this.renderBar();
    this.renderResult();
  }

  // ------------------------------------------------------------ geometry & pointer
  geo() {
    const r = this.el.canvas.getBoundingClientRect();
    return { r, x0: MARGIN, y0: MARGIN, w: Math.max(1, r.width - 2 * MARGIN), h: Math.max(1, r.height - 2 * MARGIN) };
  }
  toUnit(e) {
    const g = this.geo();
    return {
      x: clamp((e.clientX - g.r.left - g.x0) / g.w, 0, 1),
      y: clamp((e.clientY - g.r.top - g.y0) / g.h, 0, 1),
      px: e.clientX - g.r.left,
      py: e.clientY - g.r.top,
    };
  }
  toPx(g, x, y) { return { x: g.x0 + x * g.w, y: g.y0 + y * g.h }; }

  findHandle(px, py) {
    const g = this.geo();
    let best = null, bd = HIT;
    this.fences.forEach((f, fi) => {
      if (f.type === 'line') {
        const hs = lineHandles(f);
        if (!hs) return;
        hs.forEach((h, hi) => {
          const p = this.toPx(g, h.x, h.y);
          const d = Math.hypot(p.x - px, p.y - py);
          if (d < bd) { bd = d; best = { fi, kind: hi === 0 ? 'a' : 'b', other: hs[1 - hi] }; }
        });
      } else {
        const c = this.toPx(g, f.mx, f.my);
        const rim = this.toPx(g, clamp(f.mx + f.r, 0, 1), f.my);
        const dRim = Math.hypot(rim.x - px, rim.y - py);
        if (dRim < bd) { bd = dRim; best = { fi, kind: 'rim' }; }
        const dMid = Math.hypot(c.x - px, c.y - py);
        if (dMid < bd) { bd = dMid; best = { fi, kind: 'mid' }; }
      }
    });
    return best;
  }

  down(e) {
    if (this.phase !== 'play') return;
    const p = this.toUnit(e);
    const h = this.findHandle(p.px, p.py);
    if (h) {
      this.el.canvas.setPointerCapture(e.pointerId);
      this.dragHandle = h;
      return;
    }
    if (this.fences.length >= this.lv.fences) return;
    this.el.canvas.setPointerCapture(e.pointerId);
    this.draft = { tool: this.tool, a: p, b: p };
  }

  move(e) {
    if (this.phase !== 'play') return;
    const p = this.toUnit(e);
    if (this.dragHandle) {
      const dh = this.dragHandle;
      const f = this.fences[dh.fi];
      if (!f) return;
      if (f.type === 'line') {
        const o = dh.other;
        if (Math.hypot(p.x - o.x, p.y - o.y) > 0.04) {
          if (dh.kind === 'a') { f.x1 = p.x; f.y1 = p.y; f.x2 = o.x; f.y2 = o.y; }
          else { f.x1 = o.x; f.y1 = o.y; f.x2 = p.x; f.y2 = p.y; }
        }
      } else if (dh.kind === 'mid') {
        f.mx = clamp(p.x, 0.06, 0.94);
        f.my = clamp(p.y, 0.06, 0.94);
      } else {
        f.r = clamp(Math.hypot(p.x - f.mx, p.y - f.my), 0.08, 0.55);
      }
      this.renderResult();
      return;
    }
    if (this.draft) this.draft.b = p;
  }

  up(e) {
    if (this.dragHandle) {
      this.dragHandle = null;
      this.renderResult();
      return;
    }
    const d = this.draft;
    this.draft = null;
    if (!d || this.phase !== 'play' || this.fences.length >= this.lv.fences) return;
    d.b = this.toUnit(e);
    const pxLen = Math.hypot(d.b.px - d.a.px, d.b.py - d.a.py);
    if (pxLen < CONFIG.ORCHARD.MIN_SWIPE) return;
    if (d.tool === 'circle') {
      const r = clamp(Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y), 0.09, 0.55);
      this.fences.push({ type: 'circle', mx: d.a.x, my: d.a.y, r, t: performance.now() });
    } else {
      const line = { type: 'line', x1: d.a.x, y1: d.a.y, x2: d.b.x, y2: d.b.y, t: performance.now() };
      if (!clipToSquare(line)) return;
      this.fences.push(line);
    }
    this.renderBar();
    this.renderResult();
  }

  // ------------------------------------------------------------ lock in & test reveal
  lockIn() {
    if (this.phase !== 'play' || !this.fences.length) return;
    this.draft = null;
    this.dragHandle = null;
    const ev = evaluateTrainTest(this.train, this.test, this.fences);
    this.ev = ev;
    const allItems = [...this.train, ...this.test];
    // Animate goats in wrong test/train zones walking to eat a tree in that zone.
    const taken = new Set();
    this.eats = [];
    const addEats = (items, res, offset) => {
      for (const i of res.wrong) {
        const it = items[i];
        const key = pieceKey(this.fences, it.x, it.y);
        const p = res.pieces.get(key);
        const pickNear = (list) => list
          .map((j) => j + offset)
          .filter((j) => !taken.has(j))
          .sort((a, b) => Math.hypot(allItems[a].x - it.x, allItems[a].y - it.y) - Math.hypot(allItems[b].x - it.x, allItems[b].y - it.y))[0];
        if (it.c === 'goat') {
          const t = pickNear(p.tree);
          if (t !== undefined) { taken.add(t); this.eats.push({ goat: i + offset, tree: t }); }
        } else {
          const g = pickNear(p.goat.filter((j) => !this.eats.some((e) => e.goat === j + offset)));
          this.eats.push({ goat: g, tree: i + offset });
        }
      }
    };
    addEats(this.test, ev.test, this.train.length);
    this.phase = 'eat';
    this.eatT0 = performance.now();
    this.renderBar();
  }

  settle() {
    this.phase = 'done';
    const lv = this.lv;
    const trainScore = this.ev.train.score;
    const testScore = this.ev.test.score;
    const stars = starsFor(lv, testScore, this.best);
    const replay = !lv.endless && this.lab.passed.includes(lv.id);
    const coins = payFor(lv, testScore, this.best, replay);
    if (stars > 0) {
      if (lv.endless) {
        this.lab.endlessBest = Math.max(this.lab.endlessBest || 0, this.endlessN);
      } else {
        if (!replay) this.lab.passed.push(lv.id);
        this.lab.stars[lv.id] = Math.max(this.lab.stars[lv.id] || 0, stars);
      }
      this.app.save();
      if (coins > 0) this.app.earn({ coins });
    }
    this.outcome = { trainScore, testScore, stars, coins, pass: stars > 0 };
    this.renderBar();
    this.renderResult();
  }

  frame(now) {
    if (!this.active) return;
    this.raf = requestAnimationFrame(this.loop);
    if (this.phase === 'eat' && now - this.eatT0 > CONFIG.ORCHARD.EAT_MS + 250) this.settle();
    this.draw(now);
  }

  // ------------------------------------------------------------ drawing
  liveFences() {
    const list = this.fences.slice();
    if (this.draft) {
      const d = this.draft;
      if (Math.hypot(d.b.px - d.a.px, d.b.py - d.a.py) >= 10) {
        if (d.tool === 'circle') {
          list.push({ type: 'circle', mx: d.a.x, my: d.a.y, r: clamp(Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y), 0.05, 0.55), preview: true });
        } else {
          list.push({ type: 'line', x1: d.a.x, y1: d.a.y, x2: d.b.x, y2: d.b.y, preview: true });
        }
      }
    }
    return list;
  }

  draw(now) {
    const { ctx, W, H } = fitPixelCanvas(this.el.canvas);
    ctx.clearRect(0, 0, W, H);
    if (!this.train) return;
    const x0 = MARGIN, y0 = MARGIN, w = W - 2 * MARGIN, h = H - 2 * MARGIN;
    const P = (x, y) => [x0 + x * w, y0 + y * h];
    const activeFences = this.liveFences();
    const liveEv = activeFences.length ? evaluate(this.train, activeFences) : null;
    const showTest = this.phase === 'eat' || this.phase === 'done';
    const allItems = showTest ? [...this.train, ...this.test] : this.train;
    const eatP = showTest ? clamp((now - this.eatT0) / CONFIG.ORCHARD.EAT_MS, 0, 1) : 0;
    const bare = new Set(eatP >= 0.65 ? this.eats.map((e) => e.tree) : []);

    withPixels(ctx, (k) => {
      // 1. Live shaded decision zones (dithered pixel tint so grass shows through cleanly)
      if (liveEv && liveEv.winner.size) {
        const cell = 6;
        const gx0 = Math.round(x0 * k), gy0 = Math.round(y0 * k);
        const gw = Math.round(w * k), gh = Math.round(h * k);
        for (let py = 0; py < gh; py += cell) {
          for (let px = 0; px < gw; px += cell) {
            const ux = (px + cell * 0.5) / gw, uy = (py + cell * 0.5) / gh;
            const win = liveEv.winner.get(pieceKey(activeFences, ux, uy));
            if (!win) continue;
            ctx.fillStyle = win === 'tree' ? 'rgba(63, 122, 82, 0.24)' : 'rgba(216, 96, 76, 0.26)';
            ctx.fillRect(gx0 + px, gy0 + py, cell, cell);
          }
        }
      }

      // 2. Fences (committed + live preview)
      for (const f of activeFences) {
        if (f.type === 'circle') {
          const [cx, cy] = P(f.mx, f.my);
          this.circleFence(ctx, cx * k, cy * k, f.r * w * k, f.r * h * k, !!f.preview);
        } else {
          const seg = clipToSquare(f);
          if (!seg) continue;
          const [ax, ay] = P(seg[0], seg[1]), [bx, by] = P(seg[2], seg[3]);
          this.lineFence(ctx, ax * k, ay * k, bx * k, by * k, !!f.preview);
        }
      }

      // 3. Trees and goats, back to front
      const order = allItems.map((_, i) => i).sort((a, b) => allItems[a].y - allItems[b].y);
      for (const i of order) {
        const it = allItems[i];
        const isTest = i >= this.train.length;
        let [X, Y] = P(it.x, it.y);
        if (isTest && eatP < 0.2) {
          const pop = ease(eatP / 0.2);
          Y -= (1 - pop) * 10;
        }
        if (it.c === 'tree') {
          const name = bare.has(i) ? 'ftree_bare' : 'ftree';
          const [sw, sh] = size(name);
          if (isTest) {
            ctx.fillStyle = '#fbf7ef';
            ctx.fillRect(Math.round(X * k - 4), Math.round(Y * k + 1), 8, 2);
          }
          blit(ctx, name, Math.round(X * k - sw / 2), Math.round(Y * k - sh + 4));
        } else {
          const e = this.eats.find((q) => q.goat === i);
          let name = `goat_${Math.floor(now / 260 + i) % 2}`;
          let flip = (i % 2) === 1;
          if (e && eatP > 0) {
            const [tx, ty] = P(allItems[e.tree].x, allItems[e.tree].y);
            const q = ease(Math.min(1, eatP / 0.6));
            flip = tx < X;
            X += (tx + (flip ? 9 : -9) - X) * q;
            Y += (ty + 2 - Y) * q;
            if (eatP > 0.6) name = 'goat_2';
          }
          const [sw, sh] = size(name);
          if (isTest) {
            ctx.fillStyle = '#f5ca63';
            ctx.fillRect(Math.round(X * k - 4), Math.round(Y * k + 1), 8, 2);
          }
          blit(ctx, name, Math.round(X * k - sw / 2), Math.round(Y * k - sh + 3), flip);
        }
      }

      // 4. Draggable handles while editing
      if (this.phase === 'play') {
        for (const f of this.fences) {
          if (f.type === 'line') {
            const hs = lineHandles(f);
            if (!hs) continue;
            for (const h2 of hs) {
              const [hx, hy] = P(h2.x, h2.y);
              this.handleDot(ctx, hx * k, hy * k, '#f5ca63');
            }
          } else {
            const [cx, cy] = P(f.mx, f.my);
            const [rx, ry] = P(clamp(f.mx + f.r, 0, 1), f.my);
            this.handleDot(ctx, cx * k, cy * k, '#fbf7ef');
            this.handleDot(ctx, rx * k, ry * k, '#f5ca63');
          }
        }
      }
    });

    // Marks over eaten trees after reveal
    if (this.phase === 'done') {
      ctx.font = '700 15px "Chakra Petch", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const e of this.eats) {
        const [X, Y] = P(allItems[e.tree].x, allItems[e.tree].y);
        ctx.lineWidth = 3; ctx.strokeStyle = '#fbf7ef'; ctx.strokeText('✗', X + 9, Y - 20);
        ctx.fillStyle = '#b85a47'; ctx.fillText('✗', X + 9, Y - 20);
      }
    }
  }

  handleDot(ctx, x, y, fill) {
    const cx = Math.round(x), cy = Math.round(y);
    ctx.fillStyle = '#22313a';
    ctx.fillRect(cx - 5, cy - 4, 10, 8);
    ctx.fillRect(cx - 4, cy - 5, 8, 10);
    ctx.fillStyle = fill;
    ctx.fillRect(cx - 4, cy - 3, 8, 6);
    ctx.fillRect(cx - 3, cy - 4, 6, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 2, cy - 3, 2, 2);
  }

  lineFence(ctx, ax, ay, bx, by, preview) {
    const len = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.round(len));
    if (preview) {
      ctx.fillStyle = '#f5ca63';
      for (let i = 0; i <= n; i += 3) {
        const x = Math.round(ax + (bx - ax) * i / n), y = Math.round(ay + (by - ay) * i / n);
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
      return;
    }
    const px = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
    for (let i = 0; i <= n; i++) {
      const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n;
      px(x, y - 2, '#8b6849'); px(x, y - 5, '#ad8a62'); px(x, y - 1, '#4a3424');
    }
    for (let d = 0; d <= len; d += 8) {
      const x = ax + (bx - ax) * d / Math.max(1, len), y = ay + (by - ay) * d / Math.max(1, len);
      ctx.fillStyle = '#2c3639'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 8, 4, 9);
      ctx.fillStyle = '#8b6849'; ctx.fillRect(Math.round(x), Math.round(y) - 7, 2, 7);
      ctx.fillStyle = '#cfae84'; ctx.fillRect(Math.round(x), Math.round(y) - 7, 1, 1);
    }
  }

  circleFence(ctx, cx, cy, rx, ry, preview) {
    const perim = Math.PI * 2 * Math.hypot(rx, ry) * 0.72;
    const steps = Math.max(36, Math.round(perim));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      if (preview) {
        if (i % 3 === 0) { ctx.fillStyle = '#f5ca63'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2); }
      } else {
        ctx.fillStyle = '#8b6849'; ctx.fillRect(Math.round(x), Math.round(y) - 2, 1, 1);
        ctx.fillStyle = '#ad8a62'; ctx.fillRect(Math.round(x), Math.round(y) - 5, 1, 1);
        ctx.fillStyle = '#4a3424'; ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 1);
      }
    }
    if (!preview) {
      const posts = Math.max(10, Math.round(perim / 10));
      for (let i = 0; i < posts; i++) {
        const a = (i / posts) * Math.PI * 2;
        const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
        ctx.fillStyle = '#2c3639'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 8, 4, 9);
        ctx.fillStyle = '#8b6849'; ctx.fillRect(Math.round(x), Math.round(y) - 7, 2, 7);
        ctx.fillStyle = '#cfae84'; ctx.fillRect(Math.round(x), Math.round(y) - 7, 1, 1);
      }
    }
  }

  // ------------------------------------------------------------ bars
  renderBar() {
    if (!this.lv) return;
    this.el.levelNo.textContent = this.endlessN > 0 ? `∞ #${this.endlessN}` : `${this.li + 1}/${ORCHARD_LEVELS.length}`;
    this.el.title.textContent = orchardTitle(this.lv);
    let f = '';
    for (let i = 0; i < this.lv.fences; i++) f += `<span class="o-fence${i < this.fences.length ? ' used' : ''}">${spriteImgHTML('u_fence', 22, 22)}</span>`;
    this.el.fences.innerHTML = f;

    const hasCirc = this.lv.tools.includes('circle');
    this.el.tools.hidden = !hasCirc || this.phase !== 'play';
    this.el.toolLine.setAttribute('aria-pressed', String(this.tool === 'line'));
    this.el.toolCirc.setAttribute('aria-pressed', String(this.tool === 'circle'));
    this.el.undo.disabled = this.phase !== 'play' || this.fences.length === 0;
    this.el.clear.disabled = this.phase !== 'play' || this.fences.length === 0;
    this.el.lock.hidden = this.phase !== 'play';
    this.el.lock.disabled = this.fences.length === 0;
    this.el.next.hidden = this.phase === 'play';

    const last = !this.lv.endless && this.li === ORCHARD_LEVELS.length - 1;
    const passed = this.lv.endless ? !!(this.outcome && this.outcome.pass) : (this.lab.passed.includes(this.lv.id) || this.unlockAll);
    this.el.next.disabled = !passed;
    this.el.next.textContent = last ? tr('Modalità infinita', 'Endless mode') : tr('Avanti', 'Next');
    this.el.next.classList.toggle('ready', !!(this.outcome && this.outcome.pass));
  }

  renderResult() {
    const R = this.el.result;
    if (!this.outcome) {
      const live = this.fences.length ? evaluate(this.train, this.fences) : null;
      const pct = live ? tr(`${Math.round(live.score * 100)}% sul campione`, `${Math.round(live.score * 100)}% on sample`) : orchardHint(this.lv);
      R.innerHTML = `<div class="o-hint"><span>${pct}</span></div>`;
      return;
    }
    const o = this.outcome;
    const trPct = Math.round(o.trainScore * 100);
    const tePct = Math.round(o.testScore * 100);
    const stars = [0, 1, 2].map((i) => `<span class="o-star${i < o.stars ? ' on' : ''}"></span>`).join('');
    R.innerHTML =
      `<div class="o-score"><span class="o-lbl">Test</span><div class="o-sbar"><span style="width:${tePct}%" class="${o.pass ? 'pass' : 'fail'}"></span><i style="left:${Math.round(this.lv.pass * 100)}%"></i></div><b>${tePct}%</b></div>` +
      `<div class="o-row"><span class="o-sub">${tr('Campione', 'Sample')} ${trPct}%</span><span class="o-stars">${stars}</span>` +
      `${o.coins ? `<b class="o-coins">+${o.coins} ${spriteImgHTML('u_coin', 18, 18)}</b>` : ''}` +
      `<span class="o-mark">${spriteImgHTML(o.pass ? 'u_yes' : 'u_noRed', 20, 20)}</span></div>`;
  }

  openLevels() {
    const allDone = ORCHARD_LEVELS.every((l) => this.lab.passed.includes(l.id)) || this.unlockAll;
    this.app.openSheet(tr('Il frutteto', 'The Orchard'), (body) => {
      let html = '<div class="s-levels-grid">';
      ORCHARD_LEVELS.forEach((lv, i) => {
        const open = levelOpen(this.lab, i, ORCHARD_LEVELS, this.unlockAll);
        const st = this.lab.stars[lv.id] || 0;
        const stars = [0, 1, 2].map((k) => `<span class="o-star small${k < st ? ' on' : ''}"></span>`).join('');
        const tag = lv.tools.includes('circle') ? '◯' : '▮'.repeat(lv.fences);
        html += `<button class="btn s-lv${this.endlessN === 0 && i === this.li ? ' on' : ''}${open ? '' : ' closed'}" data-i="${i}" ${open ? '' : 'disabled'}>` +
          `<span class="s-lv-no">${i + 1}</span><span class="s-lv-t">${orchardTitle(lv)}</span><span class="o-lv-f">${tag}</span>` +
          `<span class="s-lv-b">${open ? stars : spriteImgHTML('u_lock', 16, 16)}</span></button>`;
      });
      html += `<button class="btn s-lv${this.endlessN > 0 ? ' on' : ''}${allDone ? '' : ' closed'}" data-endless="1" ${allDone ? '' : 'disabled'}>` +
        `<span class="s-lv-no">∞</span><span class="s-lv-t">${tr('Infinito', 'Endless')}</span><span class="o-lv-f">${tr('Record', 'Best')} ${this.lab.endlessBest || 0}</span>` +
        `<span class="s-lv-b">${allDone ? '' : spriteImgHTML('u_lock', 16, 16)}</span></button>`;
      body.innerHTML = html + '</div>';
      body.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { this.app.closeSheet(); this.load(Number(b.dataset.i)); }));
      const eb = body.querySelector('[data-endless]');
      if (eb) eb.addEventListener('click', () => { this.app.closeSheet(); this.loadEndless(1); });
    });
  }
}
