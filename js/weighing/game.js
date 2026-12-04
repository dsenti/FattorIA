import { fitPixelCanvas, fitSharpCanvas } from '../pixel.js';
// Minigame 1: La stazione di pesatura (the weighing station).
// Owns the weighing screen: plot canvas, scene canvas (truck, farmer, belt, scanner),
// the two sliders and the result panel.
import { CONFIG } from '../config.js';
import { Slider } from '../slider.js';
import { xLabel, yLabel, farmerView } from './farmers.js';
import { tr, isEn, VEHICLE_NAMES_EN, UNLOADER_NAMES_EN, HERDER_NAMES_EN } from '../i18n.js';
import { makeRound, takeUnit, measure, scoreLine, sliderToLine, startSliders, applyLiveLevels, autoFit, lineToSliders, scannerIndex, isSmartScanner, lineToEnds, endsToLine, clampEnds } from './round.js';
import { clamp } from '../stats.js';
import { C, FONT } from './draw.js';
import { drawScanner, drawScannerBeam, drawFitter, drawUpgradeFx, drawFinaleFx, upgradePop, scannerMetrics } from './scanner.js';
import { drawVehicle, VEHICLE_NAMES } from './vehicles.js';
import { drawUnloader, UNLOADER_NAMES, HERDER_NAMES } from './unloaders.js';
import { drawPile } from './pile.js';
import { loadSprites, onSpritesReady, portrait } from './sprites.js';
import { drawShed, drawBelt, drawVehicleS, drawPileS, drawUnitS, drawScannerS, drawBeamS, drawFitterS, drawUnloaderS, drawLabels, axisIcon, drawIcon, farmerKind, unitSprite, crateSprite } from './scene.js';

const UNLOADER_LABEL = (animal, level) => `${(isEn() ? (animal ? HERDER_NAMES_EN : UNLOADER_NAMES_EN) : (animal ? HERDER_NAMES : UNLOADER_NAMES))[level]}!`;
const VEHICLE_LABEL = (level) => `${(isEn() ? VEHICLE_NAMES_EN : VEHICLE_NAMES)[level]}!`;


const easeOut = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function fitCanvas(canvas) {
  return fitPixelCanvas(canvas);
}

export class WeighingGame {
  // app: { getState(), onRoundDone({farmerId, coins, ratio}), beforeNextFarmer() -> Promise }
  constructor(root, app) {
    this.root = root;
    this.app = app;
    const $ = (id) => root.querySelector(`#${id}`);
    this.el = {
      plot: $('w-plot'), scene: $('w-scene'),
      face: $('w-face'), who: $('w-who'), text: $('w-text'), sub: $('w-sub'),
      crates: $('w-crates'), count: $('w-count'),
      controls: $('w-controls'), lock: $('w-lock'), dragInfo: $('w-drag-info'), dragWords: $('w-drag-words'),
      result: $('w-result'), resTitle: $('w-res-title'), resCoins: $('w-res-coins'),
      barMe: $('w-bar-me'), barBest: $('w-bar-best'), resNote: $('w-res-note'), next: $('w-next'),
    };
    loadSprites();
    const s0 = startSliders();
    this.slope = new Slider($('w-slope'), { value: s0.slope, label: tr('pendenza', 'slope'), onInput: () => this.onSlider() });
    this.intercept = new Slider($('w-intercept'), { value: s0.intercept, label: tr('intercetta', 'intercept'), onInput: () => this.onSlider() });

    this.el.lock.addEventListener('click', () => this.lock());
    this.el.next.addEventListener('click', () => this.nextFarmer());
    this.el.scene.addEventListener('pointerdown', (e) => this.onSceneTap(e));
    // Drag mode: grab one of the two line handles on the plot.
    const plot = this.el.plot;
    plot.addEventListener('pointerdown', (e) => this.onPlotDown(e));
    plot.addEventListener('pointermove', (e) => { if (this.drag) { e.preventDefault(); this.onPlotMove(e); } });
    const endDrag = () => { this.drag = null; };
    plot.addEventListener('pointerup', endDrag);
    plot.addEventListener('pointercancel', endDrag);
    plot.addEventListener('lostpointercapture', endDrag);
    this.drag = null;       // { side: 'left' | 'right' } while a handle is dragged

    this.round = null;
    this.phase = 'idle';
    this.active = false;
    this.units = [];       // units on the belt: { idx, x, spawnAt, measured, gone }
    this.carry = null;     // { t0 }
    this.scanFlash = 0;
    this.fx = {};          // start times of upgrade moments: { scanner, belt, truck }
    this.shown = null;     // levels the scene last showed
    this.lastFarmerId = null;
    this.raf = 0;
    this.loop = (t) => this.frame(t);
  }

  // ------------------------------------------------------------ lifecycle
  show() {
    this.active = true;
    if (!this.round) this.newRound();
    this.applyLineMode();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this.loop);
  }

  hide() {
    this.active = false;
    cancelAnimationFrame(this.raf);
  }

  // Called after "Ricomincia".
  reset() {
    this.round = null;
    this.lastFarmerId = null;
    this.phase = 'idle';
  }

  renderFarmerHeader() {
    if (!this.round) return;
    const f = this.round.farmer;
    const fv = farmerView(f);
    this.el.who.textContent = `${fv.person}, ${fv.role}`;
    if (this.phase !== 'result') this.el.text.textContent = fv.question;
    this.el.sub.innerHTML =
      `<span class="chip">${tr('caratteristica <em>(feature)</em>', 'feature')}: ${fv.x} ${this.icon(axisIcon(f, 'x'))}</span>` +
      `<span class="chip">${tr('obiettivo da prevedere <em>(target)</em>', 'target')}: ${fv.y} ${this.icon(axisIcon(f, 'y'))}</span>`;
  }

  refresh() {
    if (!this.round) return;
    this.lastWords = null;
    this.renderFarmerHeader();
    this.updateInfo();
  }

  newRound() {
    const st = this.app.getState();
    this.round = makeRound({ visitNo: st.farmersServed, lastFarmerId: this.lastFarmerId, levels: st.levels });
    this.lastFarmerId = this.round.farmer.id;
    this.units = [];
    this.carry = null;
    this.truckLeave = null;   // { t0 } while the empty truck drives away
    this.smartReadyAt = null; // scanner 100: when the automatic lock may happen
    this.truckGone = false;
    this.emptySince = null;
    this.result = null;
    this.phase = 'arriving';
    this.phaseT0 = performance.now();
    const s0 = startSliders();
    this.slope.set(s0.slope, false);
    this.intercept.set(s0.intercept, false);
    this.slope.setEnabled(true);
    this.intercept.setEnabled(true);
    this.el.result.hidden = true;
    this.el.controls.hidden = false;

    const f = this.round.farmer;
    this.setFace(f);
    this.renderFarmerHeader();
    if (!portrait('crate')) onSpritesReady(() => { if (this.round && this.round.farmer === f) { this.setFace(f); this.updateInfo(); this.renderFarmerHeader(); } });
    this.updateInfo();
    const ax = this.round.axes;
    if ((ax.flipX || ax.flipY) && this.app.onAxesFlipped) this.app.onAxesFlipped(ax);
    this.applyLineMode();
  }

  // ------------------------------------------------------------ input
  onSlider() {
    // The plot is redrawn every frame from the slider values; nothing else to do.
  }

  get line() {
    return sliderToLine(this.slope.value, this.intercept.value);
  }

  truckTappable(now) {
    return this.phase === 'collect' && this.round.cratesLeft > 0 && !this.carry &&
      now >= (this.cooldownUntil || 0);
  }

  // The empty truck drives off by itself TRUCK_AUTO_LEAVE_MS after the last load has left the bed
  // and the farmer (or robot) is clear. Called every frame.
  checkTruckLeave(now) {
    const empty = this.phase !== 'arriving' && this.round.cratesLeft === 0 && !this.carry &&
      !this.truckLeave && !this.truckGone;
    if (!empty) { this.emptySince = null; return; }
    if (this.emptySince == null) this.emptySince = now;
    if (now - this.emptySince >= CONFIG.TRUCK_AUTO_LEAVE_MS) this.truckLeave = { t0: now };
  }

  onSceneTap(e) {
    const r = this.el.scene.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    // Generous hit area: the whole left part of the scene (truck + farmer).
    if (x > 0.46) return;
    const now = performance.now();
    if (!this.truckTappable(now)) return;
    const boxes = Math.min(this.round.perTrip, this.round.cratesLeft);
    this.round.cratesLeft -= boxes;
    if (this.round.unloadAll) {
      // One continuous animation: the robot shuttles a few times and drops a share each time.
      const trips = Math.max(1, Math.min(CONFIG.UNLOAD_ALL_MAX_TRIPS, Math.ceil(boxes / CONFIG.BELT_BOXES[CONFIG.MAX_LEVEL])));
      const shares = Array.from({ length: trips }, (_, i) => Math.floor(boxes / trips) + (i < boxes % trips ? 1 : 0));
      this.carry = { t0: now, boxes, all: true, trips, shares, period: CONFIG.UNLOAD_ALL_MS / trips, dropped: 0 };
      this.cooldownUntil = now + CONFIG.UNLOAD_ALL_MS;
    } else {
      this.carry = { t0: now, boxes };
      this.cooldownUntil = now + CONFIG.CARRY_MS + CONFIG.RETURN_MS;
    }
    this.updateInfo();
  }

  dropCrate(now, boxes = this.carry.boxes) {
    const n = boxes * this.round.unitsPerBox;
    const W = this.sceneW || 390;
    const spacing = 26 / W;                       // in scene-width units
    const span = this.carry && this.carry.all ? this.carry.period : CONFIG.TRIP_UNLOAD_MS;
    const interval = Math.min(spacing / CONFIG.BELT_SPEED * 1000, span / n);
    let t = Math.max(now, this.nextSpawnAt || 0);
    for (let i = 0; i < n; i++) {
      const idx = takeUnit(this.round);
      if (idx < 0) break;
      this.units.push({ idx, spawnAt: t, x: this.geo().beltStart, measured: false, gone: false });
      t += interval;
    }
    this.nextSpawnAt = t;
  }

  // ------------------------------------------------------------ drag mode
  dragMode() {
    return this.app.getState().lineMode === 'drag';
  }

  dragAllowed() {
    return this.dragMode() && this.phase === 'collect' && !this.round.smart;
  }

  // Pixel positions of the two handles (plot geometry from the last drawPlot).
  handlePositions() {
    const g = this.plotGeom;
    if (!g) return null;
    const e = lineToEnds(this.line);
    return {
      left: { x: g.L, y: g.B - clampEnds(e).left * (g.B - g.T) },
      right: { x: g.R, y: g.B - clampEnds(e).right * (g.B - g.T) },
    };
  }

  onPlotDown(e) {
    if (!this.dragAllowed()) return;
    const hp = this.handlePositions();
    if (!hp) return;
    const r = this.el.plot.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const dist = (p) => Math.hypot(p.x - x, p.y - y);
    const HIT = 30; // px radius: a 60 px touch target, bigger than the drawn handle
    const dl = dist(hp.left), dr = dist(hp.right);
    const side = dl <= dr ? 'left' : 'right';   // overlapping hit areas: the nearest one wins
    if (Math.min(dl, dr) > HIT) return;
    e.preventDefault();
    this.el.plot.setPointerCapture(e.pointerId);
    this.drag = { side };
    this.onPlotMove(e);
  }

  onPlotMove(e) {
    if (!this.drag || !this.dragAllowed()) { this.drag = null; return; }
    const g = this.plotGeom;
    const r = this.el.plot.getBoundingClientRect();
    const v = (g.B - (e.clientY - r.top)) / (g.B - g.T);
    const ends = clampEnds(lineToEnds(this.line));
    ends[this.drag.side] = v;
    this.setLine(endsToLine(clampEnds(ends)));
  }

  // Move the line (the sliders stay the single source of truth, also in drag mode).
  setLine(line) {
    const s = lineToSliders(line);
    this.slope.set(s.slope, false);
    this.intercept.set(s.intercept, false);
  }

  // Called when the setting changes: show/hide sliders, keep the handles inside the plot.
  applyLineMode() {
    const drag = this.dragMode();
    this.el.controls.classList.toggle('drag', drag);
    this.el.dragInfo.hidden = !drag;
    if (drag && this.round && this.phase === 'collect' && !this.round.smart) {
      this.setLine(endsToLine(clampEnds(lineToEnds(this.line))));
    }
    this.drag = null;
  }

  // Words only (no numbers): how steep the line is and where it meets the vertical axis.
  dragWords() {
    const l = this.line;
    const b = l.b;
    const slope = b > 0.6 ? tr('↗ ripida in salita', '↗ steep uphill')
      : b > 0.15 ? tr('↗ in salita', '↗ uphill')
      : b >= -0.15 ? tr('→ quasi piatta', '→ nearly flat')
      : b >= -0.6 ? tr('↘ in discesa', '↘ downhill')
      : tr('↘ ripida in discesa', '↘ steep downhill');
    const icpt = l.a > 0.67 ? tr('in alto', 'high') : l.a > 0.33 ? tr('a metà', 'middle') : tr('in basso', 'low');
    const auto = this.round && this.round.smart ? tr(' · automatico 🤖', ' · automatic 🤖') : '';
    return tr(
      `pendenza <em>(slope)</em>: <b>${slope}</b> · intercetta <em>(intercept)</em>: <b>${icpt}</b>${auto}`,
      `slope: <b>${slope}</b> · intercept: <b>${icpt}</b>${auto}`,
    );
  }

  // Scanner level 100: the line keeps following the least-squares line of the measured points
  // (never the whole harvest); the sliders move with it. Once the truck is empty and every dot is
  // in, it waits SMART_LOCK_DELAY_MS and locks by itself.
  stepSmart(now, dt) {
    const r = this.round;
    if (!r.smart || this.phase !== 'collect') { this.smartReadyAt = null; return; }
    const fit = autoFit(r);
    if (fit) {
      const to = lineToSliders(fit);
      const k = Math.min(1, dt * CONFIG.SMART_FOLLOW_RATE);
      this.slope.set(this.slope.value + (to.slope - this.slope.value) * k, false);
      this.intercept.set(this.intercept.value + (to.intercept - this.intercept.value) * k, false);
      this.smartTarget = to;
    }
    const done = r.cratesLeft === 0 && !this.carry && this.canLock();
    if (!done) { this.smartReadyAt = null; return; }
    if (this.smartReadyAt == null) this.smartReadyAt = now;
    if (now - this.smartReadyAt >= CONFIG.SMART_LOCK_DELAY_MS) {
      // snap exactly onto the fit, then lock
      this.slope.set(this.smartTarget.slope, false);
      this.intercept.set(this.smartTarget.intercept, false);
      this.lock();
    }
  }

  lock() {
    if (this.phase !== 'collect' || !this.canLock()) return;
    const line = this.line;
    this.lockedLine = line;
    this.result = scoreLine(this.round, line);
    this.phase = 'reveal';
    this.phaseT0 = performance.now();
    this.slope.setEnabled(false);
    this.intercept.setEnabled(false);
    this.el.lock.disabled = true;
    // Award immediately so nothing is lost if the page closes during the animation.
    this.app.onRoundDone({ farmerId: this.round.farmer.id, coins: this.result.coins, ratio: this.result.ratio });
  }

  canLock() {
    return this.round.sample.length >= 2 && this.units.every((u) => u.measured) && !this.carry;
  }

  showResult() {
    const res = this.result;
    const f = this.round.farmer;
    this.phase = 'result';
    this.el.controls.hidden = true;
    this.el.result.hidden = false;
    const titles = isEn()
      ? ['Not quite…', 'Hmm…', 'So-so', 'Getting there', 'Fair', 'Good!', 'Very good!', 'Great!', 'Almost perfect!', 'Awesome!', 'Perfect!']
      : ['Proprio no…', 'Mah…', 'Così così', 'Meglio', 'Discreta', 'Bene!', 'Molto bene!', 'Ottimo!', 'Quasi perfetta!', 'Bravissimo!', 'Perfetta!'];
    this.el.resTitle.textContent = `${CONFIG.REACTIONS[res.coins]} ${titles[res.coins]}`;
    this.el.face.textContent = CONFIG.REACTIONS[res.coins];
    const says = isEn()
      ? [
        'This line doesn\'t help me at all.',
        'Hmm, it misses a lot on my full harvest.',
        'It guesses a few right, but still misses quite a lot.',
        'A bit better, though we can do much closer.',
        'Decent, but it still misses on the full harvest.',
        'Good! It works nicely on the whole harvest.',
        'Very good, we are really close.',
        'Great line, very close to the best fit!',
        'Almost identical to the line of best fit!',
        'Awesome, practically spot-on!',
        'Perfect! Exactly what I needed.',
      ]
      : [
        'Questa retta non mi aiuta proprio.',
        'Mmh, sul mio raccolto sbaglia parecchio.',
        'Qualcosa indovina, ma sbaglia ancora tanto.',
        'Va un po\' meglio, ma si può fare di più.',
        'Discreta, però sul raccolto intero sbaglia.',
        'Buona! Sul raccolto intero funziona bene.',
        'Molto buona, ci siamo quasi.',
        'Ottima retta, vicina alla migliore!',
        'Quasi uguale alla retta migliore!',
        'Bravissimo, praticamente perfetta!',
        'Perfetta! Proprio quello che mi serviva.',
      ];
    this.el.text.textContent = says[res.coins];

    const maxErr = Math.max(res.playerError, res.bestError);
    this.el.barMe.style.width = `${(res.playerError / maxErr) * 100}%`;
    this.el.barBest.style.width = `${(res.bestError / maxErr) * 100}%`;

    // One short note (the most useful one), so the panel fits on small phones.
    const glitches = this.round.sample.filter((d) => d.glitch).length;
    const left = this.round.cratesLeft;
    let note;
    if (glitches > 0) {
      note = glitches === 1
        ? tr(
          '⚠️ Lo scanner ha sbagliato una misura: è un valore anomalo <em>(outlier)</em>, cerchiato in rosso.',
          '⚠️ The scanner misread 1 item: that\'s an <em>outlier</em>, circled in red.',
        )
        : tr(
          `⚠️ Lo scanner ha sbagliato ${glitches} misure: sono valori anomali <em>(outlier)</em>, cerchiati in rosso.`,
          `⚠️ The scanner misread ${glitches} items: those are <em>outliers</em>, circled in red.`,
        );
    } else if (left > 0) {
      if (f.animal) {
        note = tr(
          `Nel camion sono rimasti ${left * this.round.unitsPerBox} animali: più dati <em>(data)</em>, retta più sicura.`,
          `${left * this.round.unitsPerBox} animals stayed on the truck: more <em>data</em> means a more reliable line.`,
        );
      } else {
        note = tr(
          `Nel camion ${left === 1 ? 'è rimasta 1 cassetta' : `sono rimaste ${left} cassette`}: più dati <em>(data)</em>, retta più sicura.`,
          `${left === 1 ? '1 crate stayed' : `${left} crates stayed`} on the truck: more <em>data</em> means a more reliable line.`,
        );
      }
    } else {
      note = tr(
        'I puntini chiari sono il raccolto intero: la paga dipende da quelli, non solo dai tuoi dati.',
        'The light dots are the full harvest: your reward depends on those, not just your sample.',
      );
    }
    this.el.resNote.innerHTML = note;

    // Count the coins up.
    const target = res.coins;
    this.el.resCoins.textContent = '+0 🪙';
    let k = 0;
    const step = Math.min(CONFIG.COIN_COUNT_MS, CONFIG.COIN_COUNT_TOTAL_MS / Math.max(1, target));
    const tick = () => {
      if (k >= target) return;
      k++;
      this.el.resCoins.textContent = `+${k} 🪙`;
      this.el.resCoins.classList.remove('pop');
      void this.el.resCoins.offsetWidth;
      this.el.resCoins.classList.add('pop');
      setTimeout(tick, step);
    };
    setTimeout(tick, step);
    this.el.next.focus({ preventScroll: true });
  }

  async nextFarmer() {
    if (this.phase !== 'result') return;
    this.phase = 'leaving';
    try { await this.app.beforeNextFarmer(); } catch (e) { /* ignore */ }
    if (this.phase === 'leaving') this.newRound();
  }

  updateInfo() {
    const r = this.round;
    if (!r) return;
    const f = r.farmer;
    const k = r.unitsPerBox;
    const ic = (name) => { const u = portrait(name, 2); return u ? `<img class="ic-px" src="${u}" alt="">` : ''; };
    this.el.crates.innerHTML = f.animal
      ? `${ic(unitSprite(f))} ${r.cratesLeft * k}/${r.cratesTotal * k} · ${r.unloadAll ? tr('tutti in un colpo', 'all at once') : tr(`${r.perTrip * k} per viaggio`, `${r.perTrip * k} per trip`)}`
      : `${ic(crateSprite(f))} ${tr('cassette:', 'crates:')} ${r.cratesLeft}/${r.cratesTotal} · ${r.unloadAll ? tr('tutte in un colpo', 'all at once') : tr(`${r.perTrip} per viaggio`, `${r.perTrip} per trip`)}`;
    this.el.count.innerHTML = tr(`dati <em>(data)</em>: ${r.sample.length}`, `data points: ${r.sample.length}`);
    // Scanner 100 fits and locks by itself: sliders and Blocca are disabled.
    const smart = !!r.smart;
    this.el.controls.classList.toggle('smart', smart);
    this.el.lock.disabled = smart || !(this.phase === 'collect' && this.canLock());
    this.el.lock.textContent = smart ? tr('🤖 Retta automatica', '🤖 Automatic line') : tr('Blocca la retta 🔒', 'Lock the line 🔒');
    if (this.phase === 'collect' || this.phase === 'arriving') {
      this.slope.setEnabled(!smart);
      this.intercept.setEnabled(!smart);
    }
  }

  // ------------------------------------------------------------ simulation + drawing
  geo() {
    return { truckRear: 0.37, farmerIdle: 0.42, beltStart: 0.48, beltEnd: 0.99, scanner: 0.75, pick: 0.36 };
  }

  frame(now) {
    if (!this.active) return;
    this.raf = requestAnimationFrame(this.loop);
    const r = this.round;
    if (!r) return;
    if (this.phase === 'arriving' && now - this.phaseT0 >= CONFIG.TRUCK_ARRIVE_MS) {
      this.phase = 'collect';
      this.updateInfo();
    }
    // Carry animation: drop the crate at the end.
    if (this.carry && this.carry.all) {
      // unload-all: trip i drops its share half-way through its period
      const c = this.carry;
      while (c.dropped < c.trips && now - c.t0 >= (c.dropped + 0.5) * c.period) {
        this.dropCrate(now, c.shares[c.dropped]);
        c.dropped++;
      }
      if (now - c.t0 >= CONFIG.UNLOAD_ALL_MS) { this.carry = null; this.updateInfo(); }
    } else if (this.carry && now - this.carry.t0 >= CONFIG.CARRY_MS && !this.carry.dropped) {
      this.carry.dropped = true;
      this.dropCrate(now);
    }
    if (this.carry && !this.carry.all && now - this.carry.t0 >= CONFIG.CARRY_MS + CONFIG.RETURN_MS) {
      this.carry = null;
      this.updateInfo();
    }
    // Belt.
    const dt = Math.min(0.05, (now - (this.lastNow || now)) / 1000);
    this.lastNow = now;
    const g = this.geo();
    let changed = false;
    for (const u of this.units) {
      if (now < u.spawnAt || u.gone) continue;
      u.x += CONFIG.BELT_SPEED * dt;
      if (!u.measured && u.x >= g.scanner) {
        u.measured = true;
        const d = measure(r, u.idx);
        d.born = now;
        r.sample.push(d);
        this.scanFlash = now;
        changed = true;
      }
      if (u.x > g.beltEnd + 0.05) u.gone = true;
    }
    if (this.units.length && this.units.every((u) => u.gone)) this.units = [];
    if (changed) this.updateInfo();

    this.checkTruckLeave(now);
    this.stepSmart(now, dt);
    if (this.phase === 'reveal') {
      const total = CONFIG.REVEAL_HARVEST_MS + CONFIG.REVEAL_RESIDUALS_MS + 200;
      if (now - this.phaseT0 >= total) this.showResult();
    }
    this.drawPlot(now);
    if (this.dragMode()) {
      const words = this.dragWords();
      if (words !== this.lastWords) {
        this.el.dragWords.innerHTML = words;
        this.lastWords = words;
        const hint = this.el.dragInfo.querySelector('.drag-hint');
        if (hint) {
          hint.textContent = this.round.smart
            ? tr('🤖 Lo scanner sposta la retta da solo', '🤖 The scanner moves the line automatically')
            : tr('👆 Trascina i due pallini per spostare la retta', '👆 Drag the two handles to move the line');
        }
      }
    }
    this.drawScene(now);
  }

  drawPlot(now) {
    const { ctx, W, H } = fitSharpCanvas(this.el.plot);
    const r = this.round;
    const f = r.farmer;
    ctx.clearRect(0, 0, W, H);
    // Plot area; the axes sit just outside it, with a gutter on the left for the y-axis markers.
    const L = 42, R = W - 16, T = 26, B = H - 32;
    this.plotGeom = { L, R, T, B };
    const px = (x) => L + x * (R - L);
    const py = (y) => B - y * (B - T);

    // grid (no numbers)
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(px(i / 5), T); ctx.lineTo(px(i / 5), B); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(L, py(i / 5)); ctx.lineTo(R, py(i / 5)); ctx.stroke();
    }
    this.drawAxes(ctx, { L, R, T, B, W }, f, r.axes || { flipX: false, flipY: false });

    const revealing = this.phase === 'reveal' || this.phase === 'result' || this.phase === 'leaving';
    const trAge = revealing ? now - this.phaseT0 : 0;
    const line = revealing ? this.lockedLine : this.line;

    ctx.save();
    ctx.beginPath(); ctx.rect(L, T - 6, R - L, B - T + 6); ctx.clip();

    if (revealing) {
      const aH = clamp(trAge / CONFIG.REVEAL_HARVEST_MS, 0, 1);
      // residuals to the player's line: flash, then stay faint
      const tRes = trAge - CONFIG.REVEAL_HARVEST_MS;
      if (tRes > 0) {
        let a;
        if (tRes < CONFIG.REVEAL_RESIDUALS_MS) a = 0.25 + 0.45 * (0.5 - 0.5 * Math.cos((tRes / CONFIG.REVEAL_RESIDUALS_MS) * 4 * Math.PI));
        else a = 0.18;
        ctx.strokeStyle = `rgba(217,80,43,${a})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (const p of r.harvest) {
          ctx.moveTo(px(p.x), py(p.y));
          ctx.lineTo(px(p.x), py(line.a + line.b * p.x));
        }
        ctx.stroke();
      }
      ctx.fillStyle = C.harvest;
      ctx.globalAlpha = 0.5 * aH;
      ctx.beginPath();
      for (const p of r.harvest) {
        const X = px(p.x), Y = py(p.y);
        ctx.moveTo(X + 2.6, Y);
        ctx.arc(X, Y, 2.6, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // measured dots (smaller when there are many)
    const dotR = r.sample.length > 150 ? 4.5 : r.sample.length > 60 ? 5.5 : 6.5;
    for (const d of r.sample) {
      const t = clamp((now - d.born) / 260, 0, 1);
      const s = t < 1 ? 1 + 0.6 * Math.sin(t * Math.PI) : 1;
      const rad = dotR * s * (t < 0.15 ? t / 0.15 : 1);
      ctx.fillStyle = C.soil;
      ctx.beginPath(); ctx.arc(px(d.x), py(d.y), rad, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = C.cream; ctx.lineWidth = 1.2; ctx.stroke();
      if (revealing && d.glitch && trAge > CONFIG.REVEAL_HARVEST_MS) {
        ctx.strokeStyle = C.tomato; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.arc(px(d.x), py(d.y), 11, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // best line, drawn from left to right
    if (revealing) {
      const tb = clamp((trAge - CONFIG.REVEAL_HARVEST_MS - 400) / CONFIG.REVEAL_BEST_LINE_MS, 0, 1);
      if (tb > 0) {
        const b = r.best;
        const xe = easeOut(tb);
        ctx.strokeStyle = C.olive; ctx.lineWidth = 3.5; ctx.setLineDash([10, 6]);
        ctx.beginPath(); ctx.moveTo(px(0), py(b.a)); ctx.lineTo(px(xe), py(b.a + b.b * xe)); ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // player's line
    ctx.strokeStyle = C.tomato; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px(0), py(line.a)); ctx.lineTo(px(1), py(line.a + line.b)); ctx.stroke();
    ctx.restore();

    // intercept marker on the y axis
    if (line.a >= -0.02 && line.a <= 1.02) {
      // dotted link to the vertical axis, which sits a little left of the plot
      ctx.strokeStyle = 'rgba(217,80,43,0.6)'; ctx.lineWidth = 1.5; ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.moveTo(L - 16, py(line.a)); ctx.lineTo(px(0), py(line.a)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.tomato; ctx.strokeStyle = C.cream; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px(0), py(line.a), 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // drag mode: two big handles at the ends of the line (hidden during the reveal)
    if (this.dragMode() && !revealing) {
      const hp = this.handlePositions();
      const off = this.round.smart;
      for (const side of ['left', 'right']) {
        const p = hp[side];
        const active = this.drag && this.drag.side === side;
        const rad = active ? 13 : 10;
        if (active) { ctx.fillStyle = 'rgba(217,80,43,0.22)'; ctx.beginPath(); ctx.arc(p.x, p.y, 22, 0, 7); ctx.fill(); }
        ctx.fillStyle = off ? '#B9A48A' : C.tomato;
        ctx.strokeStyle = '#fff'; ctx.lineWidth = active ? 4 : 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 7); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = C.soil; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, rad + 2, 0, 7); ctx.stroke();
        // small up/down arrows on the handle
        ctx.fillStyle = '#fff';
        for (const d of [-1, 1]) {
          ctx.beginPath(); ctx.moveTo(p.x, p.y + d * (rad - 3)); ctx.lineTo(p.x - 3, p.y + d * (rad - 7)); ctx.lineTo(p.x + 3, p.y + d * (rad - 7)); ctx.fill();
        }
      }
    }

    if (r.sample.length === 0 && this.phase === 'collect') {
      ctx.fillStyle = 'rgba(91,58,41,0.55)';
      ctx.font = `500 14px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(tr('Ancora nessun dato: tocca il camion', 'No data yet: tap the truck'), (L + R) / 2, (T + B) / 2 - 30);
    }
  }

  // Axes without numbers: "−" and a small emoji at the low end, "+" and a big emoji at the high
  // end, and an arrowhead pointing to "+". A reversed axis ("+" on the left / at the bottom) is
  // drawn in tomato so it stands out.
  drawAxes(ctx, { L, R, T, B }, f, axes) {
    const fv = farmerView(f);
    const ax = L - 16;            // x of the vertical axis
    const ay = B + 10;            // y of the horizontal axis
    const xIcon = axisIcon(f, 'x'), yIcon = axisIcon(f, 'y');
    const arrow = (x, y, dx, dy) => {   // arrowhead with its tip at (x, y), pointing along (dx, dy)
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - dx * 9 - dy * 5, y - dy * 9 - dx * 5);
      ctx.lineTo(x - dx * 9 + dy * 5, y - dy * 9 + dx * 5);
      ctx.closePath(); ctx.fill();
    };
    const sign = (txt, x, y) => { ctx.font = `800 15px ${FONT}`; ctx.fillText(txt, x, y); };
    const icon = (big, name, x, y) => drawIcon(ctx, name, x, y, big);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2;

    // vertical axis
    const yCol = axes.flipY ? C.tomato : C.soil;
    ctx.strokeStyle = yCol; ctx.fillStyle = yCol;
    ctx.beginPath(); ctx.moveTo(ax, T - 4); ctx.lineTo(ax, B + 2); ctx.stroke();
    if (!axes.flipY) arrow(ax, T - 12, 0, -1); else arrow(ax, B + 8, 0, 1);
    const gx = 12;                // gutter column for the markers
    const topPlus = !axes.flipY;
    sign(topPlus ? '+' : '−', gx, T - 6);
    icon(topPlus, yIcon, gx, T + 12);
    icon(!topPlus, yIcon, gx, B - 12);
    sign(topPlus ? '−' : '+', gx, B + 6);

    // horizontal axis
    const xCol = axes.flipX ? C.tomato : C.soil;
    ctx.strokeStyle = xCol; ctx.fillStyle = xCol;
    ctx.beginPath(); ctx.moveTo(L - 2, ay); ctx.lineTo(R + 2, ay); ctx.stroke();
    if (!axes.flipX) arrow(R + 10, ay, 1, 0); else arrow(L - 10, ay, -1, 0);
    const row = ay + 13;
    const rightPlus = !axes.flipX;
    sign(rightPlus ? '−' : '+', L + 2, row);
    icon(!rightPlus, xIcon, L + 18, row);
    icon(rightPlus, xIcon, R - 14, row);
    sign(rightPlus ? '+' : '−', R + 4, row);

    // quantity names (localized): y at the top, x centred under the axis
    ctx.fillStyle = C.soil;
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(fv.y, L + 2, T - 14);
    ctx.textAlign = 'center';
    ctx.fillText(fv.x, (L + R) / 2, row);
    ctx.textBaseline = 'alphabetic';
  }

  drawScene(now) {
    const { ctx, W, H } = fitCanvas(this.el.scene);
    this.sceneW = W;
    const r = this.round;
    const f = r.farmer;
    const g = this.geo();
    const lv = this.app.getState().levels;
    const ground = H * 0.86;
    ctx.clearRect(0, 0, W, H);
    this.checkUpgrades(now, lv);

    // the shed, the belt
    drawShed(ctx, W, H, ground);
    const bx0 = g.beltStart * W, bx1 = g.beltEnd * W, by = ground - 14;
    drawBelt(ctx, bx0, bx1, by, ground, now, W);
    const hopOf = (key) => (upgradePop(now - (this.fx[key] ?? -1e9)) - 1) * 60;

    // scanner, then the products passing through it, then the scan beam on top
    const sc = {
      cx: g.scanner * W, ground, H, level: scannerIndex(lv.scanner), smart: isSmartScanner(lv.scanner), now, beltY: by,
      flashAge: now - (this.scanFlash || -1e9), upgradeAge: now - (this.fx.scanner ?? -1e9), hop: hopOf('scanner'),
    };
    const sgeo = drawScannerS(ctx, sc);
    for (const u of this.units) {
      if (now < u.spawnAt || u.gone) continue;
      drawUnitS(ctx, f, u.x * W, by, now, u.idx);
    }
    drawBeamS(ctx, sc, sgeo);
    if (sc.smart) {
      // scanner 100: the small computer on top, busy while dots arrive
      const busy = this.phase === 'collect' && now - (this.scanFlash || -1e9) < 600;
      drawFitterS(ctx, sc, sgeo, busy ? ((now / 600) % 1) : null);
    }

    // vehicle: drives in from the left, and drives back out to the left when sent away
    let tOff = 0;
    if (this.phase === 'arriving') tOff = -(1 - easeOut(clamp((now - this.phaseT0) / CONFIG.TRUCK_ARRIVE_MS, 0, 1))) * W * 0.6;
    if (this.truckLeave) {
      const t = clamp((now - this.truckLeave.t0) / CONFIG.TRUCK_LEAVE_MS, 0, 1);
      tOff = -(t * t * t) * W * 0.75;
      if (t >= 1) { this.truckGone = true; this.truckLeave = null; }
    }
    if (!this.truckGone) {
      const tappable = this.truckTappable(now) && r.sample.length === 0;
      const nudge = tappable && Math.sin(now / 220) > 0.4 ? 1 : 0;   // one art pixel, no more
      const bed = drawVehicleS(ctx, { level: r.truckLevel, xRear: g.truckRear * W, ground, now, off: tOff, hop: hopOf('truck') + nudge });
      // While the farmer walks to the truck, the boxes being fetched are still on the pile.
      let shown = r.cratesLeft;
      if (this.carry && this.carry.all) {
        // shares of trips that haven't been picked up yet are still on the pile
        const c = this.carry, started = Math.min(c.trips, Math.floor((now - c.t0) / c.period) + 1);
        for (let i = started; i < c.trips; i++) shown += c.shares[i];
      } else if (this.carry && now - this.carry.t0 < CONFIG.CARRY_MS * 0.35) shown += this.carry.boxes;
      const per = f.animal ? r.unitsPerBox : 1;   // animals are drawn one by one
      drawPileS(ctx, f, r.cratesTotal * per, shown * per, bed);
      if (bed) bed.lip();
    }

    // unloading: farmer, helpers or tools, moving between truck and belt
    const idleX = g.farmerIdle * W, pickX = g.pick * W, dropX = (g.beltStart + 0.01) * W;
    let x = idleX, carrying = false, tripP = null, walking = false, load = this.carry ? this.carry.boxes : 0;
    if (this.carry && this.carry.all) {
      // shuttle: truck -> belt (carrying) -> truck ...; the last run ends back at the idle spot
      const c = this.carry, t = now - c.t0;
      const i = Math.min(c.trips - 1, Math.floor(t / c.period));
      const q = clamp((t - i * c.period) / c.period, 0, 1);
      walking = true;
      load = c.shares[i];
      tripP = q;
      if (q < 0.5) { x = pickX + (dropX - pickX) * easeInOut(q / 0.5); carrying = true; }
      else { const back = i === c.trips - 1 ? idleX : pickX; x = dropX + (back - dropX) * easeInOut((q - 0.5) / 0.5); }
    } else if (this.carry) {
      const t = now - this.carry.t0;
      tripP = clamp(t / (CONFIG.CARRY_MS + CONFIG.RETURN_MS), 0, 1);
      walking = true;
      if (t < CONFIG.CARRY_MS) {
        const p = t / CONFIG.CARRY_MS;
        if (p < 0.35) x = idleX + (pickX - idleX) * easeInOut(p / 0.35);
        else { x = pickX + (dropX - pickX) * easeInOut((p - 0.35) / 0.65); carrying = true; }
      } else {
        const p = (t - CONFIG.CARRY_MS) / CONFIG.RETURN_MS;
        x = dropX + (idleX - dropX) * easeInOut(clamp(p, 0, 1));
      }
    }
    if (this.phase !== 'arriving') {
      drawUnloaderS(ctx, {
        level: lv.belt, f, x, ground, now, carrying, walking,
        boxes: load, unitsPerBox: r.unitsPerBox, tripP, pickX, dropX, idleX, hop: hopOf('belt'),
      });
    }
    drawLabels(ctx);

    // upgrade moments: sparkles and a label
    const scAge = now - (this.fx.scanner ?? -1e9);
    const scTop = sgeo ? sgeo.top / sgeo.k : ground - H * 0.5;
    if (sc.smart) drawFinaleFx(ctx, sc.cx, (scTop + ground) / 2, scAge, W, H);
    else drawUpgradeFx(ctx, sc.cx, scTop + (ground - scTop) * 0.35, scAge, `Scanner ${lv.scanner}!`);
    drawUpgradeFx(ctx, idleX, ground - H * 0.45, now - (this.fx.belt ?? -1e9), UNLOADER_LABEL(f.animal, lv.belt));
    if (!this.truckGone) drawUpgradeFx(ctx, g.truckRear * W * 0.55, H * 0.3, now - (this.fx.truck ?? -1e9), VEHICLE_LABEL(r.truckLevel));

    // hints (to the right of the pile, which can be tall), outlined so they read over anything
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    const hint = (msg, color, size) => {
      ctx.font = `700 ${size}px ${FONT}`;
      const room = W * 0.6;
      const wide = ctx.measureText(msg).width;
      if (wide > room) ctx.font = `700 ${Math.max(9, Math.floor(size * room / wide))}px ${FONT}`;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(251,247,239,0.9)';
      ctx.strokeText(msg, W * 0.38, 11);
      ctx.fillStyle = color;
      ctx.fillText(msg, W * 0.38, 11);
    };
    const finale = sc.smart && scAge < 2600;   // keep the level-100 finale readable
    if (!finale && this.truckTappable(now) && r.sample.length === 0 && this.units.length === 0) {
      hint(tr('← Tocca il camion!', '← Tap the truck!'), `rgba(217,80,43,${0.6 + 0.4 * Math.sin(now / 250)})`, 14);
    }
    ctx.textBaseline = 'alphabetic';
  }

  icon(name) {
    const u = portrait(name, 2);
    return u ? `<img class="ic-px" src="${u}" alt="">` : '';
  }

  // The farmer's pixel portrait in the speech bubble (emoji until the sprites have loaded).
  setFace(f) {
    const url = portrait(`${farmerKind(f)}_bust`, 3);
    if (url) this.el.face.innerHTML = `<img class="face-px" src="${url}" alt="">`;
    else { this.el.face.textContent = f.face; onSpritesReady(() => { if (this.round && this.round.farmer === f) this.setFace(f); }); }
  }

  // Detect bought upgrades and start their "upgrade moment" (only while no sheet covers the scene).
  // Scanner and unloading apply at once; a new truck arrives with the next farmer.
  checkUpgrades(now, lv) {
    if (!this.shown) {
      this.shown = { scanner: lv.scanner, belt: lv.belt, truck: this.round.truckLevel };
      return;
    }
    if (this.app.overlayOpen && this.app.overlayOpen()) return;
    for (const key of ['scanner', 'belt']) {
      if (lv[key] !== this.shown[key]) {
        if (lv[key] > this.shown[key]) this.fx[key] = now;
        this.shown[key] = lv[key];
        applyLiveLevels(this.round, lv);
        this.updateInfo();
      }
    }
    if (this.round.truckLevel !== this.shown.truck && this.phase !== 'arriving') {
      if (this.round.truckLevel > this.shown.truck) this.fx.truck = now;
      this.shown.truck = this.round.truckLevel;
    }
  }
}
