// "La mia fattoria" / "My Farm" — Capstone Season Simulation & Screen Controller.
// Features:
//   - Direct season start right after Winter Farmhouse PC Curve Fitting (slow sowing costs growing time & harvest!)
//   - Single physical Farmstead Farmer who runs via the central dirt lane between fields and is OCCUPIED during manual chores
//   - Live unpaused stressors even while solving mini-games (#fm-overlay)
//   - Individual 16-plant simulation: birds kill plants one-by-one, unkilled fungi kill plants with spore-burst animations,
//     and excess water / excess fertilizer makes over-treated plants sick (waterlogged / burned) so 100% harvest is super hard
//     manually — yet clean & effortless once automated!
//   - Animated Neighbor Problem Dioramas in consulting emails & Lo smistamento-style icon Harvest Decision Trees
// Zero raw emoji; 100% bilingual IT / EN.
import { applyCoinAdjustment } from '../cloud.js';
import { spriteImgHTML } from '../weighing/sprites.js';
import { tr, isEn } from '../i18n.js';
import {
  CROPS, CROP_BY_ID, FIELD_COSTS, MAX_FIELDS, BIRD_TYPES, UPGRADE_TRACKS,
  CONSULTING_EMAILS, bestDefenseForBird, fieldAutomationScore, seasonDurationSec,
  canUnlockAdditionalFields, evaluateHarvestTree, defaultField, cropTitle,
  trackTitle, tierTitle, tierDesc, farmHelpHTML,
} from './data.js';
import { drawFarmsteadScene, fieldUVToNorm } from './art.js';
import {
  openWinterAnalytics, openBirdTrainer, openFungusLab, openSoilSampler,
  openConsultingModal, openHarvestModal,
} from './minigames.js';

const PLANT_SPOTS = 16; // 4 x 4 plant-by-plant grid per field
const FARMER_SPEED = 0.28; // Normalized canvas units/sec (~1.9-3.0s to sprint across to another field!)

function spotCoords(spotIdx) {
  const r = Math.floor(spotIdx / 4);
  const c = spotIdx % 4;
  return {
    u: 0.16 + (c / 3) * 0.68,
    v: 0.24 + (r / 3) * 0.56,
  };
}

function urgencyClass(u) {
  if (u <= 0) return 'ok';
  if (u < 0.38) return 'u1';
  if (u < 0.70) return 'u2';
  return 'u3';
}

function clampVal(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export class FarmGame {
  constructor(root, app) {
    this.root = root;
    this.app = app;
    this.active = false;
    this.selectedField = 0;
    this.infoTabOpen = false;

    // Season state: 'prep' (only while Winter PC modal is open) -> 'growing' (starts directly!)
    this.phase = 'prep';
    this.winterDoneForSeason = 0;
    this.winterSpeedBonus = 0;
    this.turbo = false;

    this.seasonElapsed = 0;
    this.seasonTotal = 76;
    this.seasonEnded = false;
    this.pendingNextYear = false;
    this.runtime = null;       // Per-field live state during 'growing'
    this.farmer = null;        // Single physical Farmstead Farmer across all 4 fields!
    this.pendingEmail = null;  // { email, ttl }
    this.emailCooldown = 11;
    this.usedEmails = new Set();

    this.hitBoxes = [];
    this.raf = 0;
    this.lastTs = 0;
    this.stopSubModal = null;
    this._statusSig = '';
    this._infoSig = '';

    this.el = {
      statusBar: root.querySelector('#fm-statusbar'),
      canvas: root.querySelector('#fm-canvas'),
      infoTab: root.querySelector('#fm-info-tab'),
      dock: root.querySelector('#fm-dock'),
      overlay: root.querySelector('#fm-overlay'),
      topShopBtn: root.querySelector('#fm-shop'),
    };

    this.el.canvas?.addEventListener('pointerdown', (e) => this.onCanvasTap(e));
  }

  get farm() { return this.app.getState().farm; }
  get coins() { return this.app.getState().coins; }

  helpHTML() { return farmHelpHTML(); }

  canvasSize() {
    const r = this.el.canvas?.getBoundingClientRect();
    return {
      W: Math.max(280, Math.round(r?.width || 360)),
      H: Math.max(210, Math.round(r?.height || 320)),
    };
  }

  fieldNorm(fieldIdx, u, v) {
    const { W, H } = this.canvasSize();
    return fieldUVToNorm(W, H, fieldIdx, u, v);
  }

  show() {
    this.active = true;
    if (!this.farm.fields[this.selectedField]?.owned) this.selectedField = 0;
    this._statusSig = '';
    this._infoSig = '';
    if (this.phase === 'prep') {
      if (this.winterDoneForSeason !== this.farm.season) {
        this.renderUI();
        if (this.el.overlay.hidden) this.openWinterBriefing();
      } else {
        // Season starts directly!
        this.startSeason();
      }
    } else {
      this.renderUI();
    }
    this.startLoop();
  }

  hide() {
    this.active = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
    this.el.topShopBtn?.classList.remove('fm-shop-blink');
  }

  refresh() {
    if (!this.active) return;
    this._statusSig = '';
    this._infoSig = '';
    this.renderUI();
  }

  reset() {
    this.hide();
    this.selectedField = 0;
    this.infoTabOpen = false;
    this.phase = 'prep';
    this.winterDoneForSeason = 0;
    this.winterSpeedBonus = 0;
    this.turbo = false;
    this.seasonElapsed = 0;
    this.seasonEnded = false;
    this.pendingNextYear = false;
    this.runtime = null;
    this.farmer = null;
    this.pendingEmail = null;
    this._statusSig = '';
    this._infoSig = '';
    if (this.el.overlay) this.el.overlay.hidden = true;
    if (this.el.infoTab) this.el.infoTab.hidden = true;
  }

  startLoop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.lastTs = performance.now();
    const tick = (now) => {
      if (!this.active) return;
      const dt = Math.min(0.1, Math.max(0, (now - this.lastTs) / 1000));
      this.lastTs = now;
      // IMPORTANT: Do NOT pause when #fm-overlay mini-games are open! Stressors continue live while solving issues!
      const paused = this.app.overlayOpen();
      if (this.phase === 'growing' && !paused) {
        this.stepGrowing(dt * (this.turbo ? 1.85 : 1));
      }
      if (this.pendingNextYear && this.el.overlay.hidden && !paused) {
        this.pendingNextYear = false;
        this.finishSeasonYear();
      }
      this.hitBoxes = drawFarmsteadScene(this.el.canvas, this.viewSnapshot(), now / 1000);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  viewSnapshot() {
    return {
      phase: this.phase,
      progress: this.phase === 'growing' ? Math.min(1, this.seasonElapsed / Math.max(1, this.seasonTotal)) : 0,
      totalHarvests: this.farm.totalHarvests || 0,
      fields: this.farm.fields,
      runtime: this.runtime,
      farmer: this.farmer,
      selectedField: this.selectedField,
      pendingEmail: this.pendingEmail,
    };
  }

  // ------------------------------------------------------------------ Winter PC Curve Fitting -> Direct Season Start!
  openWinterBriefing() {
    if (this.stopSubModal) this.stopSubModal();
    this.phase = 'prep';
    this.stopSubModal = openWinterAnalytics(this.el.overlay, {
      seasonNo: this.farm.season,
      onEarn: (c) => { if (c > 0) this.app.earn({ coins: c }); },
      onDone: ({ speedBonus }) => {
        this.stopSubModal = null;
        this.winterDoneForSeason = this.farm.season;
        this.winterSpeedBonus = speedBonus || 0;
        // Start the growing season DIRECTLY! Every second spent hand-sowing now counts!
        this.startSeason();
      },
    });
  }

  // ------------------------------------------------------------------ Growing Season Initialization
  makeFieldRuntime(f, idx) {
    const autoSeed = f.upgrades.seeder >= 2;
    return {
      cropId: f.cropId || 'wheat',
      planted: Array(PLANT_SPOTS).fill(autoSeed),
      queuedSpots: Array(PLANT_SPOTS).fill(false),
      spotGrowth: Array(PLANT_SPOTS).fill(0),
      spotState: Array(PLANT_SPOTS).fill('ok'), // 'ok' | 'waterlogged' | 'burned' | 'dead'
      spotFx: Array(PLANT_SPOTS).fill(null),    // { kind, ttl, maxTtl }
      seededFrac: autoSeed ? 1 : 0,
      seedingAnim: autoSeed ? 0.85 : 0,
      growth: 0,
      health: 1.0,
      ruined: false,
      harvestReady: false,
      autumnReady: false,
      harvestingNow: false,
      harvested: false,
      birds: [],
      birdUrgency: 0,
      nextBirdIn: 4.5 + idx * 2.2,
      birdSeq: 1,
      fungus: null,
      fungusPending: false,
      fungusSpawned: 0,
      fungusThresholds: [0.24 + (idx % 2) * 0.05, 0.62 + (idx % 2) * 0.05],
      dryAlert: false,
      dryPending: false,
      dryUrgency: 0,
      drySickTimer: 4.6,
      dryWavesDone: 0,
      dryThresholds: [0.15 + (idx % 2) * 0.04, 0.56 + (idx % 2) * 0.04],
      dryCenter: { x: 0.34 + (idx % 2) * 0.3, y: 0.46 },
      nutAlert: false,
      nutPending: false,
      nutUrgency: 0,
      nutSickTimer: 5.0,
      nutWavesDone: 0,
      nutThresholds: [0.38 + (idx % 2) * 0.04, 0.72],
      nutCenter: { x: 0.65 - (idx % 2) * 0.3, y: 0.62 },
      waterFx: 0,
      fertFx: 0,
      activeFx: null,
      killedByBirds: 0,
      killedByFungus: 0,
      sickenedCount: 0,
      diag: autoSeed
        ? tr('Robot seminatore IA: tutte le 16 piante seminate all\'istante!', 'Auto-Seeder Robot: all 16 plants sown instantly at t=0!')
        : f.upgrades.seeder === 1
          ? tr('La stagione scorre! Avvia subito il trattore per non perdere crescita!', 'Season clock is running! Run Tractor now so crops have time to mature!')
          : tr('La stagione è iniziata! Semina subito (0/16): chi semina tardi raccoglie meno!', 'Season started! Sow fast (0/16): late-sown plants lose harvest!'),
    };
  }

  startSeason() {
    let seedBill = 0;
    for (const f of this.farm.fields) {
      if (!f.owned) continue;
      const c = CROP_BY_ID[f.cropId] || CROP_BY_ID.wheat;
      seedBill += c.seedCost;
    }
    if (seedBill > 0 && this.coins >= seedBill) {
      this.spendCoins(seedBill);
    }

    this.phase = 'growing';
    this.seasonElapsed = 0;
    this.seasonEnded = false;
    this.pendingNextYear = false;
    // Slightly brisker season (~74s manual -> ~36s automated) so slow hand-sowing visibly costs growing time!
    this.seasonTotal = Math.max(36, Math.round(seasonDurationSec(this.farm, this.winterSpeedBonus) * 0.85));
    this.emailCooldown = 10;
    this.pendingEmail = null;

    const p0 = this.fieldNorm(0, 0.16, 0.82);
    this.farmer = {
      fieldIdx: 0,
      nx: p0.nx,
      ny: p0.ny,
      dir: 1,
      moving: false,
      waypoints: [],
      job: null,
      sowQueue: [],
      busyFlash: 0,
    };

    this.runtime = this.farm.fields.map((f, idx) => (f.owned ? this.makeFieldRuntime(f, idx) : null));
    this._statusSig = '';
    this._infoSig = '';
    this.renderUI();
  }

  // ------------------------------------------------------------------ Single Physical Farmstead Farmer & Occupation
  farmerTaskLabel(type, fieldIdx) {
    const fn = `#${fieldIdx + 1}`;
    switch (type) {
      case 'sow': return tr(`Semina ${fn}`, `Sowing ${fn}`);
      case 'water': return tr(`Irriga ${fn}`, `Watering ${fn}`);
      case 'fert': return tr(`Concima ${fn}`, `Fertilizing ${fn}`);
      case 'spray': return tr(`Spruzza ${fn}`, `Spraying ${fn}`);
      case 'snap': return tr(`Foto ${fn}`, `Photo ${fn}`);
      case 'chase':
      default: return tr(`Caccia uccelli ${fn}`, `Chasing bird ${fn}`);
    }
  }

  flashFarmerBusy(customMsg = null) {
    if (!this.farmer) return;
    this.farmer.busyFlash = 1.35;
    const curJob = this.farmer.job;
    const doing = curJob ? this.farmerTaskLabel(curJob.type, curJob.fieldIdx) : '';
    const msg = customMsg || tr(
      `Contadino occupato (${doing})! Automatizza nel Negozio per fare più cose insieme!`,
      `Farmer is busy (${doing})! Buy AI automation in the Shop to multitask!`,
    );
    this.app.toast(msg, 2200);
    const rt = this.runtime?.[this.selectedField];
    if (rt && !rt.harvested && !rt.ruined) rt.diag = msg;
    this.renderDock();
  }

  buildFarmerRoute(toFieldIdx, u, v, extraUVs = []) {
    const dest = this.fieldNorm(toFieldIdx, u, v);
    const wps = [];
    if (this.farmer && this.farmer.fieldIdx !== toFieldIdx) {
      // Cross-field travel MUST run out to the central dirt road (nx = 0.50) and down/up to the other field!
      wps.push({ nx: 0.50, ny: this.farmer.ny });
      wps.push({ nx: 0.50, ny: dest.ny });
    }
    wps.push(dest);
    for (const [eu, ev] of extraUVs) {
      wps.push(this.fieldNorm(toFieldIdx, eu, ev));
    }
    return wps;
  }

  assignFarmerJob({ type, fieldIdx, u, v, workSec, extraUVs = [], statusText = '', onComplete = null }) {
    if (!this.farmer) return false;
    const route = this.buildFarmerRoute(fieldIdx, u, v, extraUVs);
    // First arrival point is `route` up to main destination; any extraUVs are patrolled during work!
    const travelWps = extraUVs.length > 0 ? route.slice(0, route.length - extraUVs.length) : route;
    const workWps = extraUVs.length > 0 ? route.slice(route.length - extraUVs.length) : [];
    this.farmer.waypoints = travelWps;
    this.farmer.moving = true;
    this.farmer.job = {
      type,
      fieldIdx,
      arrived: false,
      workTotal: workSec,
      workLeft: workSec,
      workWps,
      statusText: statusText || this.farmerTaskLabel(type, fieldIdx),
      onComplete,
    };
    return true;
  }

  startNextQueuedSow() {
    if (!this.farmer || this.farmer.job) return;
    while (this.farmer.sowQueue.length > 0) {
      const next = this.farmer.sowQueue.shift();
      const rt = this.runtime?.[next.fieldIdx];
      if (!rt || rt.ruined || rt.harvested || rt.harvestReady || rt.planted[next.spot]) {
        if (rt) rt.queuedSpots[next.spot] = false;
        continue;
      }
      const sc = spotCoords(next.spot);
      const rem = this.farmer.sowQueue.length + 1;
      this.assignFarmerJob({
        type: 'sow',
        fieldIdx: next.fieldIdx,
        u: sc.u,
        v: sc.v,
        workSec: 0.28,
        statusText: tr(`Semina (${rem})`, `Sowing (${rem})`),
        onComplete: () => {
          if (!rt.ruined && !rt.harvested) {
            rt.queuedSpots[next.spot] = false;
            rt.planted[next.spot] = true;
            const plantedCount = rt.planted.filter(Boolean).length;
            rt.seededFrac = plantedCount / PLANT_SPOTS;
            if (plantedCount >= PLANT_SPOTS) {
              rt.seededFrac = 1;
              rt.diag = tr('Semina a mano finita! Ora difendi le piante!', 'Hand-sowing finished! Now protect the crops!');
            }
            this.renderInfoTab();
            this.renderDock();
          }
        },
      });
      return;
    }
  }

  stepGlobalFarmer(dt) {
    const fm = this.farmer;
    if (!fm) return;
    if (fm.busyFlash > 0) fm.busyFlash = Math.max(0, fm.busyFlash - dt);

    if (!fm.job && fm.sowQueue.length > 0) {
      this.startNextQueuedSow();
    }
    if (!fm.job) {
      fm.moving = false;
      return;
    }

    // Move along waypoints
    if (fm.waypoints.length > 0) {
      const wp = fm.waypoints[0];
      const dx = wp.nx - fm.nx, dy = wp.ny - fm.ny;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.008) {
        const step = Math.min(dist, dt * FARMER_SPEED);
        fm.nx += (dx / dist) * step;
        fm.ny += (dy / dist) * step;
        if (Math.abs(dx) > 0.002) fm.dir = dx >= 0 ? 1 : -1;
        fm.moving = true;
      } else {
        fm.nx = wp.nx;
        fm.ny = wp.ny;
        fm.waypoints.shift();
      }
      if (fm.waypoints.length > 0) return;
    }

    // Reached destination field!
    if (!fm.job.arrived) {
      fm.job.arrived = true;
      fm.fieldIdx = fm.job.fieldIdx;
      if (fm.job.workWps && fm.job.workWps.length > 0) {
        fm.waypoints = fm.job.workWps.slice();
        fm.job.workWps = [];
      } else {
        fm.moving = false;
      }
    }

    fm.job.workLeft = Math.max(0, fm.job.workLeft - dt);
    if (fm.waypoints.length === 0) fm.moving = false;

    if (fm.job.workLeft <= 0) {
      const doneJob = fm.job;
      fm.job = null;
      fm.waypoints = [];
      fm.moving = false;
      doneJob.onComplete?.();
      if (!fm.job && fm.sowQueue.length > 0) {
        this.startNextQueuedSow();
      }
    }
  }

  // ------------------------------------------------------------------ Individual Plant Death & Sickness Helpers
  findLiveSpots(rt, filterFn = null) {
    const out = [];
    for (let k = 0; k < PLANT_SPOTS; k++) {
      if (rt.planted[k] && rt.spotState[k] !== 'dead') {
        if (!filterFn || filterFn(k)) out.push(k);
      }
    }
    return out;
  }

  killPlantSpot(rt, spotIdx, kind = 'bird-kill') {
    if (!rt || spotIdx < 0 || spotIdx >= PLANT_SPOTS) return false;
    if (!rt.planted[spotIdx] || rt.spotState[spotIdx] === 'dead') return false;
    rt.spotState[spotIdx] = 'dead';
    rt.spotFx[spotIdx] = { kind, ttl: 1.4, maxTtl: 1.4 };
    if (kind === 'bird-kill') rt.killedByBirds += 1;
    else rt.killedByFungus += 1;

    // Check if every single plant on the field has been wiped out (and no more can be sown)!
    const deadCount = rt.spotState.filter((s) => s === 'dead').length;
    if (deadCount >= PLANT_SPOTS) {
      this.markFieldRuined(rt, tr('Tutte le 16 piante sono state distrutte (0 raccolto)!', 'All 16 plants were wiped out (0 harvest)!'));
    }
    return true;
  }

  sickenPlantSpots(rt, count, stateKind, preferFn = null) {
    if (!rt || count <= 0) return 0;
    const healthy = this.findLiveSpots(rt, (k) => rt.spotState[k] === 'ok');
    if (!healthy.length) return 0;
    healthy.sort((a, b) => {
      const pa = preferFn ? (preferFn(a) ? 0 : 1) : 0;
      const pb = preferFn ? (preferFn(b) ? 0 : 1) : 0;
      return pa - pb;
    });
    let hit = 0;
    for (let i = 0; i < Math.min(count, healthy.length); i++) {
      const k = healthy[i];
      rt.spotState[k] = stateKind; // 'waterlogged' | 'burned'
      rt.spotFx[k] = { kind: stateKind, ttl: 1.5, maxTtl: 1.5 };
      rt.sickenedCount += 1;
      hit += 1;
    }
    return hit;
  }

  markFieldRuined(rt, reason) {
    if (!rt || rt.harvested || rt.ruined) return;
    rt.ruined = true;
    rt.harvestReady = false;
    rt.health = 0;
    rt.growth = 0;
    rt.birds = [];
    rt.birdUrgency = 0;
    rt.fungus = null;
    rt.dryAlert = false;
    rt.nutAlert = false;
    rt.diag = reason || tr('Raccolto perso (0 monete)! Tocca per pulire il campo.', 'Crop lost (0 coins)! Tap to clear the field.');
    this.renderInfoTab();
    this.renderDock();
  }

  updateFieldSummaryStats(rt) {
    let growthSum = 0;
    let healthUnits = PLANT_SPOTS;
    for (let k = 0; k < PLANT_SPOTS; k++) {
      if (rt.spotState[k] === 'dead') {
        healthUnits -= 1.0;
      } else if (rt.spotState[k] === 'waterlogged' || rt.spotState[k] === 'burned') {
        healthUnits -= 0.55;
        if (rt.planted[k]) growthSum += rt.spotGrowth[k];
      } else if (rt.planted[k]) {
        growthSum += rt.spotGrowth[k];
      }
    }
    rt.growth = growthSum / PLANT_SPOTS;
    const activeStress = (rt.fungus ? 0.06 * rt.fungus.severity : 0) + (rt.dryAlert ? 0.04 * rt.dryUrgency : 0) + (rt.nutAlert ? 0.04 * rt.nutUrgency : 0);
    rt.health = rt.ruined ? 0 : clampVal(healthUnits / PLANT_SPOTS - activeStress, 0, 1);
  }

  // ------------------------------------------------------------------ Live Simulation Step
  stepGrowing(dt) {
    this.seasonElapsed += dt;
    const seasonProg = Math.min(1, this.seasonElapsed / Math.max(1, this.seasonTotal));

    this.stepGlobalFarmer(dt);

    // Neighbor Consulting Email director
    if (this.pendingEmail) {
      this.pendingEmail.ttl -= dt;
      if (this.pendingEmail.ttl <= 0) {
        this.pendingEmail = null;
        this.emailCooldown = 16;
      }
    } else {
      this.emailCooldown -= dt;
      if (this.emailCooldown <= 0) {
        const pool = CONSULTING_EMAILS.filter((e) => !this.usedEmails.has(e.id));
        const src = pool.length ? pool : CONSULTING_EMAILS;
        if (!pool.length) this.usedEmails.clear();
        const pick = src[Math.floor(Math.random() * src.length)];
        this.usedEmails.add(pick.id);
        this.pendingEmail = { email: pick, ttl: 25 };
      }
    }

    // Step each owned field simultaneously!
    this.farm.fields.forEach((f, idx) => {
      const rt = this.runtime?.[idx];
      if (!f.owned || !rt) return;
      const crop = CROP_BY_ID[rt.cropId || f.cropId] || CROP_BY_ID.wheat;
      const up = f.upgrades;

      // Decay per-plant animations & field FX
      for (let k = 0; k < PLANT_SPOTS; k++) {
        if (rt.spotFx[k]) {
          rt.spotFx[k].ttl -= dt;
          if (rt.spotFx[k].ttl <= 0) rt.spotFx[k] = null;
        }
      }
      if (rt.waterFx > 0) rt.waterFx = Math.max(0, rt.waterFx - dt);
      if (rt.fertFx > 0) rt.fertFx = Math.max(0, rt.fertFx - dt);
      if (rt.activeFx) {
        rt.activeFx.ttl -= dt;
        if (rt.activeFx.ttl <= 0) rt.activeFx = null;
      }

      // Tractor seeding sweep fills all 16 plant spots smoothly (~2.0s)
      if (rt.seedingAnim > 0) {
        const prevSeeded = rt.seededFrac;
        rt.seedingAnim = Math.max(0, rt.seedingAnim - dt * 0.55);
        if (up.seeder >= 1) {
          rt.seededFrac = Math.max(rt.seededFrac, 1 - rt.seedingAnim);
          const count = Math.round(rt.seededFrac * PLANT_SPOTS);
          for (let k = 0; k < count; k++) {
            rt.planted[k] = true;
            rt.queuedSpots[k] = false;
          }
        }
        if (prevSeeded < 1 && rt.seededFrac >= 1) {
          rt.seededFrac = 1;
          rt.planted.fill(true);
          rt.queuedSpots.fill(false);
          rt.diag = tr('Trattore: tutte le 16 piante seminate!', 'Tractor: all 16 plants sown!');
          this.renderDock();
        }
      }

      if (rt.harvested || rt.ruined || rt.harvestingNow) return;

      const plantedCount = rt.planted.filter(Boolean).length;

      // ---- 1. Birds: fly in -> land on live plants -> KILL plants one after the other if not chased away!
      for (const b of rt.birds) {
        b.age += dt;
        if (b.state === 'fly' && b.age >= 1.9) {
          b.state = 'peck';
          b.peckTimer = 3.1;
          this.tryAutoBirdDefense(f, rt, b, 'earth');
        } else if (b.state === 'peck' && !rt.harvestReady) {
          // Move onto a live planted spot and peck it to death!
          if (typeof b.targetSpot !== 'number' || !rt.planted[b.targetSpot] || rt.spotState[b.targetSpot] === 'dead') {
            const live = this.findLiveSpots(rt);
            b.targetSpot = live.length ? live[Math.floor(Math.random() * live.length)] : null;
          }
          if (typeof b.targetSpot === 'number') {
            const sc = spotCoords(b.targetSpot);
            b.u += (sc.u - b.u) * Math.min(1, dt * 3.5);
            b.v += (sc.v - b.v) * Math.min(1, dt * 3.5);
            b.peckTimer = (b.peckTimer ?? 3.1) - dt;
            if (b.peckTimer <= 0) {
              this.killPlantSpot(rt, b.targetSpot, 'bird-kill');
              rt.diag = tr(
                `Un uccello ha distrutto una pianta (-1)! Scacciali subito o compra Difese + IA!`,
                `A bird killed a plant (-1)! Chase it off fast or buy Bird Defenses + AI!`,
              );
              const remaining = this.findLiveSpots(rt);
              b.targetSpot = remaining.length ? remaining[Math.floor(Math.random() * remaining.length)] : null;
              b.peckTimer = 3.1;
              this.renderDock();
            }
          }
        } else if (b.state === 'flee') {
          b.v -= dt * 0.62;
        }
      }
      rt.birds = rt.birds.filter((b) => !(b.state === 'flee' && b.v < -0.18) && b.age < 26);

      const liveBirds = rt.birds.filter((b) => b.state !== 'flee');
      rt.birdUrgency = liveBirds.length > 0
        ? Math.min(1, Math.max(0.22, (rt.birdUrgency || 0.22) + dt * 0.085 * liveBirds.length))
        : 0;

      // ---- 2. Fungus: spreads MORE AND MORE across the field & kills live plants with spore-burst animation!
      if (rt.fungus) {
        rt.fungus.severity = Math.min(1, rt.fungus.severity + dt * (0.035 + rt.fungus.severity * 0.055));
        if (!rt.harvestReady) {
          rt.fungus.killTimer = (rt.fungus.killTimer ?? 4.2) - dt * (0.75 + rt.fungus.severity * 0.9);
          if (rt.fungus.killTimer <= 0) {
            rt.fungus.killTimer = 4.0;
            const live = this.findLiveSpots(rt);
            if (live.length > 0) {
              // Kill the live plant closest to the spreading mycelium center!
              live.sort((a, b) => {
                const ca = spotCoords(a), cb = spotCoords(b);
                return Math.hypot(ca.u - rt.fungus.x, ca.v - rt.fungus.y) - Math.hypot(cb.u - rt.fungus.x, cb.v - rt.fungus.y);
              });
              this.killPlantSpot(rt, live[0], 'fungus-kill');
              rt.diag = tr(
                'Il fungo si espande e uccide le piante (-1)! Puliscilo subito nel Lab Funghi!',
                'Spreading fungus killed a plant (-1)! Clean it out in Fungus Lab now!',
              );
              this.renderDock();
            }
          }
        }
      }

      // ---- 3. Unattended Dryness & Nutrient Depletion escalate -> sicken & eventually wither plants!
      if (rt.dryAlert) {
        rt.dryUrgency = Math.min(1, Math.max(0.2, (rt.dryUrgency || 0.2) + dt * 0.068));
        if (!rt.harvestReady && rt.dryUrgency >= 0.65) {
          rt.drySickTimer -= dt;
          if (rt.drySickTimer <= 0) {
            rt.drySickTimer = 4.2;
            const gotSick = this.sickenPlantSpots(rt, 1, 'burned');
            if (!gotSick && rt.dryUrgency >= 0.92) {
              const live = this.findLiveSpots(rt);
              if (live.length) this.killPlantSpot(rt, live[0], 'bird-kill');
            }
          }
        }
      } else {
        rt.dryUrgency = 0;
      }

      if (rt.nutAlert) {
        rt.nutUrgency = Math.min(1, Math.max(0.2, (rt.nutUrgency || 0.2) + dt * 0.062));
        if (!rt.harvestReady && rt.nutUrgency >= 0.68) {
          rt.nutSickTimer -= dt;
          if (rt.nutSickTimer <= 0) {
            rt.nutSickTimer = 4.6;
            this.sickenPlantSpots(rt, 1, 'burned');
          }
        }
      } else {
        rt.nutUrgency = 0;
      }

      if (rt.ruined || rt.harvestReady) {
        this.updateFieldSummaryStats(rt);
        return;
      }

      // ---- 4. Individual Plant Growth (ONLY sown, living plants grow — late sowing loses season time!)
      const stressSlowdown = (rt.dryAlert ? 0.52 : 1) * (rt.nutAlert ? 0.58 : 1) * (rt.fungus ? 0.48 : 1);
      const growNeeded = Math.max(24, this.seasonTotal * 0.75);
      for (let k = 0; k < PLANT_SPOTS; k++) {
        if (!rt.planted[k] || rt.spotState[k] === 'dead') continue;
        const stateSpeed = rt.spotState[k] === 'ok' ? 1.0 : 0.74;
        rt.spotGrowth[k] = Math.min(1, rt.spotGrowth[k] + (dt / growNeeded) * stressSlowdown * stateSpeed);
      }
      this.updateFieldSummaryStats(rt);

      // Early 100% ripeness if all 16 spots are planted, alive, and 100% grown!
      const liveSpots = this.findLiveSpots(rt);
      if (liveSpots.length > 0 && plantedCount >= PLANT_SPOTS && liveSpots.every((k) => rt.spotGrowth[k] >= 0.995)) {
        rt.harvestReady = true;
        rt.birds = [];
        rt.birdUrgency = 0;
        rt.diag = tr('Campo maturo! Tocca il campo per raccogliere e smistare!', 'Field ripe! Tap the field to harvest & sort!');
        this.renderDock();
        return;
      }

      // ---- 5. Stressor Spawns driven by Season Calendar (no activeAlerts cap — threats overlap freely!)
      if (plantedCount >= 2 && !this.seasonEnded) {
        // Dryness waves (up to 2 per season)
        if (!rt.dryAlert && rt.dryWavesDone < rt.dryThresholds.length && seasonProg >= rt.dryThresholds[rt.dryWavesDone]) {
          rt.dryWavesDone += 1;
          if (up.irrigation >= 2) {
            rt.waterFx = 2.6;
            rt.diag = tr('Irrigazione IA autonoma: zona secca irrigata con precisione 100%!', 'Auto-Drip AI: dry pocket watered with 100% precision!');
          } else {
            rt.dryAlert = true;
            rt.dryPending = false;
            rt.dryUrgency = 0.22;
            rt.drySickTimer = 4.4;
            rt.diag = tr('Terreno secco! Tocca la chiazza secca per irrigare.', 'Dry soil! Tap the cracked dry patch to irrigate.');
          }
          this.renderDock();
        }

        // Soil Nutrition waves (Wave 1 on ALL crops including Wheat; Wave 2 on complex crops!)
        const maxNutWaves = crop.soilComplexity >= 2 ? 2 : 1;
        if (!rt.nutAlert && rt.nutWavesDone < maxNutWaves && seasonProg >= rt.nutThresholds[rt.nutWavesDone]) {
          rt.nutWavesDone += 1;
          if (up.fertilizer >= 2) {
            rt.fertFx = 2.6;
            rt.diag = tr('Fertirrigazione IA: nutrienti dosati al 100% senza eccessi!', 'Auto-Fertilizer Rover: nutrients dosed cleanly with zero burn!');
          } else {
            rt.nutAlert = true;
            rt.nutPending = false;
            rt.nutUrgency = 0.22;
            rt.nutSickTimer = 4.8;
            rt.diag = tr('Carenza di nutrienti! Tocca la zona chiara per concimare.', 'Low nutrients! Tap the pale patch to fertilize.');
          }
          this.renderDock();
        }

        // Fungus Slime outbreaks (up to 2 per season!)
        if (!rt.fungus && rt.fungusSpawned < rt.fungusThresholds.length && seasonProg >= rt.fungusThresholds[rt.fungusSpawned]) {
          rt.fungusSpawned += 1;
          if (up.fungusLab >= 2) {
            const hasAllChems = (up.fungicide + 1) >= crop.fungusStrains;
            rt.fertFx = 1.8;
            if (hasAllChems) {
              rt.diag = tr('Robot fungicida IA: spore eliminate al 100%, zero piante perse!', 'Auto-Fungicide Rover: 100% spores neutralized, zero plants lost!');
            } else {
              const live = this.findLiveSpots(rt);
              if (live.length) this.killPlantSpot(rt, live[0], 'fungus-kill');
              rt.diag = tr('Robot fungicida IA attivo, ma manca il Fungicida Viola/Smeraldo (-1 pianta)!', 'Auto-Fungicide Rover active, but missing Violet/Emerald Fungicide (-1 plant)!');
            }
          } else {
            rt.fungus = {
              x: 0.30 + Math.random() * 0.40,
              y: 0.34 + Math.random() * 0.34,
              strains: crop.fungusStrains,
              severity: 0.22,
              killTimer: 4.0,
              seed: Math.floor(Math.random() * 9000) + 1,
            };
            rt.fungusPending = false;
            rt.diag = tr('Fungo sul campo! Si espande e uccide le piante: apri il Lab Funghi!', 'Fungus outbreak! It spreads and kills plants — open Fungus Lab!');
          }
          this.renderDock();
        }

        // Birds (up to 3 concurrent birds per field!)
        rt.nextBirdIn -= dt;
        if (rt.nextBirdIn <= 0 && liveBirds.length < 3) {
          rt.nextBirdIn = Math.max(4.4, 8.8 - crop.birds.length * 1.0);
          const sp = crop.birds[Math.floor(Math.random() * crop.birds.length)];
          const live = this.findLiveSpots(rt);
          const pickSpot = live.length ? live[Math.floor(Math.random() * live.length)] : Math.floor(Math.random() * PLANT_SPOTS);
          const sc = spotCoords(pickSpot);
          const bird = {
            id: rt.birdSeq++,
            type: sp,
            u: clampVal(sc.u + (Math.random() - 0.5) * 0.14, 0.16, 0.84),
            v: clampVal(sc.v + (Math.random() - 0.5) * 0.14, 0.22, 0.80),
            targetSpot: pickSpot,
            peckTimer: 3.1,
            state: 'fly',
            age: 0,
            hp: sp === 'vip' ? 2 : 1,
          };
          rt.birds.push(bird);
          this.tryAutoBirdDefense(f, rt, bird, 'sky');
          if (bird.state !== 'flee' && up.birdDefense === 0) {
            rt.diag = tr('Uccelli nel campo! Uccidono le piante una dopo l\'altra: toccali subito!', 'Birds in the field! They kill plants one by one — tap them fast!');
          }
          this.renderDock();
        }
      }
    });

    // ---- 6. End of Season Calendar (Autumn arrives when seasonElapsed >= seasonTotal!)
    if (!this.seasonEnded && this.seasonElapsed >= this.seasonTotal) {
      this.seasonEnded = true;
      if (this.farmer) {
        this.farmer.sowQueue = [];
        if (this.farmer.job?.type === 'sow') this.farmer.job = null;
      }
      this.farm.fields.forEach((f, idx) => {
        const rt = this.runtime?.[idx];
        if (!f.owned || !rt || rt.harvested || rt.ruined || rt.harvestReady) return;
        const yInfo = this.computeFieldHarvestYield(f, rt);
        if (yInfo.rawCoins <= 0) {
          this.markFieldRuined(
            rt,
            tr('Autunno arrivato: semina troppo lenta o piante perse (0 raccolto)!', 'Autumn arrived: sown too late or plants lost (0 harvest)!'),
          );
        } else {
          rt.harvestReady = true;
          rt.autumnReady = true;
          rt.birds = [];
          rt.birdUrgency = 0;
          rt.diag = tr(
            `Autunno! Solo ${yInfo.yieldPct}% raccolto maturo: tocca il campo per raccogliere!`,
            `Autumn! ${yInfo.yieldPct}% harvest matured — tap the field to harvest!`,
          );
        }
      });
      this.renderDock();
    }

    this.renderStatusBar();
    this.renderInfoTab();
  }

  tryAutoBirdDefense(field, rt, bird, bg) {
    if (bird.state === 'flee') return;
    const up = field.upgrades;
    const bm = field.birdModel;
    const bInfo = BIRD_TYPES[bird.type];
    const bName = isEn() ? bInfo.nameEn : bInfo.name;

    // Level 4 AI Guardian Drone has onboard vision and scares all species!
    if (up.birdDefense >= 4) {
      bird.state = 'flee';
      rt.activeFx = { type: 'drone', ttl: 1.1 };
      rt.diag = tr(`Drone guardiano IA ha scacciato ${bName}!`, `AI Guardian Drone chased off ${bName}!`);
      return;
    }
    if (up.camera < 2 || !bm.trained) return;

    if (bg === 'sky' && !bm.hasSky) {
      rt.diag = tr('IA Uccelli: manca sfondo CIELO nel training set!', 'Bird AI: missing SKY background photos in training set!');
      return;
    }
    if (bg === 'earth' && !bm.hasEarth) {
      rt.diag = tr('IA Uccelli: manca sfondo TERRA nel training set!', 'Bird AI: missing EARTH background photos in training set!');
      return;
    }
    if (!bm.species.includes(bird.type)) {
      rt.diag = tr(`IA Uccelli: non conosce "${bName}"! Toccalo sul campo per fotografarlo.`, `Bird AI: doesn't know "${bName}" yet! Tap it on the field to snap its photo.`);
      return;
    }
    const tool = bestDefenseForBird(up.birdDefense, bird.type);
    if (!tool) {
      const why = isEn() ? bInfo.immuneNoteEn : bInfo.immuneNote;
      rt.diag = why || tr('Compra una difesa anti-uccelli nel Negozio!', 'Buy a Bird Defense device in the Shop!');
      return;
    }
    if (bm.accuracy >= 0.92 || Math.random() <= bm.accuracy + 0.1) {
      bird.state = 'flee';
      rt.activeFx = { type: tool, ttl: 1.1 };
      rt.diag = tr(`IA Uccelli → ${bName} scacciato in automatico!`, `Bird AI → ${bName} scared off automatically!`);
    }
  }

  // Manual bird tap: if defense machine scares it & no new photo needed, fire machine;
  // otherwise the physical farmer MUST be free and MUST run all the way to the bird!
  handleBirdTap(fieldIdx, birdId) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || rt.ruined || rt.harvested) return;
    const bird = rt.birds.find((b) => b.id === birdId && b.state !== 'flee');
    if (!bird) return;

    const bg = bird.state === 'fly' ? 'sky' : 'earth';
    const pid = `${bird.type}_${bg}`;
    const wantsPhoto = f.upgrades.camera >= 1 && !f.photos.includes(pid);
    const machineTool = f.upgrades.birdDefense >= 1 ? bestDefenseForBird(f.upgrades.birdDefense, bird.type) : null;

    // Installed mechanical defense can fire immediately if we don't need the farmer to snap a new photo!
    if (machineTool && !wantsPhoto) {
      bird.state = 'flee';
      rt.activeFx = { type: machineTool, ttl: 1.1 };
      if (!rt.birds.some((b) => b.state !== 'flee')) rt.birdUrgency = 0;
      rt.diag = tr('Difesa attivata contro l\'uccello!', 'Bird defense fired!');
      this.renderInfoTab();
      this.renderDock();
      return;
    }

    // Requires the physical farmer on foot! Check if he is OCCUPIED!
    if (this.farmer && this.farmer.job) {
      this.flashFarmerBusy();
      return;
    }

    this.assignFarmerJob({
      type: wantsPhoto ? 'snap' : 'chase',
      fieldIdx,
      u: clampVal(bird.u - 0.05, 0.08, 0.9),
      v: bird.v,
      workSec: 0.48,
      onComplete: () => {
        const curRt = this.runtime?.[fieldIdx];
        if (!curRt) return;
        if (wantsPhoto && !f.photos.includes(pid)) {
          f.photos.push(pid);
          this.app.save();
          const bName = isEn() ? BIRD_TYPES[bird.type].nameEn : BIRD_TYPES[bird.type].name;
          this.app.toast(
            tr(`Foto salvata: ${bName} (${bg === 'sky' ? 'cielo' : 'terra'})!`, `Photo saved: ${bName} (${bg})!`),
            2200,
          );
        }
        const liveBird = curRt.birds.find((b) => b.id === birdId && b.state !== 'flee');
        if (liveBird) {
          liveBird.hp -= 1;
          if (liveBird.hp <= 0) {
            liveBird.state = 'flee';
            curRt.diag = tr('Il contadino è arrivato e ha scacciato l\'uccello!', 'The farmer ran over and chased the bird away!');
          } else {
            this.app.toast(tr('Corvo VIP resistente: toccalo ancora!', 'Tough VIP Raven: tap once more!'), 1600);
          }
        }
        if (!curRt.birds.some((b) => b.state !== 'flee')) curRt.birdUrgency = 0;
        this.renderInfoTab();
        this.renderDock();
      },
    });
  }

  fireManualDefense(fieldIdx) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || rt.ruined || rt.harvested) return;
    if (f.upgrades.birdDefense < 1) {
      const target = rt.birds.find((b) => b.state !== 'flee');
      if (target) this.handleBirdTap(fieldIdx, target.id);
      else this.openShop(fieldIdx, 'birdDefense');
      return;
    }
    let scared = 0;
    let blockedNote = '';
    for (const b of rt.birds) {
      if (b.state === 'flee') continue;
      const tool = bestDefenseForBird(f.upgrades.birdDefense, b.type);
      if (tool) {
        b.state = 'flee';
        rt.activeFx = { type: tool, ttl: 1.2 };
        scared += 1;
      } else {
        blockedNote = isEn() ? BIRD_TYPES[b.type].immuneNoteEn : BIRD_TYPES[b.type].immuneNote;
      }
    }
    if (scared > 0) {
      rt.birdUrgency = rt.birds.some((b) => b.state !== 'flee') ? rt.birdUrgency : 0;
      rt.diag = tr(`Difesa attivata: ${scared} uccelli scacciati!`, `Defense triggered: ${scared} birds scared off!`);
    } else if (blockedNote) {
      rt.diag = blockedNote;
      this.app.toast(blockedNote, 2600);
    } else {
      const topTool = ['scarecrow', 'sound', 'laser', 'drone'][f.upgrades.birdDefense - 1];
      rt.activeFx = { type: topTool, ttl: 0.9 };
    }
    this.renderInfoTab();
    this.renderDock();
  }

  // Plant-by-plant manual sowing: queues spots for the physical farmer (occupying him & taking real season time!)
  manualSeedTap(fieldIdx, preferredSpot = null) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || rt.ruined || rt.harvested || rt.harvestReady || this.seasonEnded || rt.seededFrac >= 1) return;

    if (f.upgrades.seeder >= 1) {
      rt.seedingAnim = 1.0;
      rt.seededFrac = Math.max(rt.seededFrac, 0.12);
      rt.diag = tr('Trattore seminatore in azione!', 'Seeder Tractor rolling across the field!');
      this.renderDock();
      return;
    }

    // If farmer is busy doing a non-sowing manual job (irrigating, chasing, spraying, fertilizing), he is OCCUPIED!
    if (this.farmer && this.farmer.job && this.farmer.job.type !== 'sow') {
      this.flashFarmerBusy();
      return;
    }

    let spot = (typeof preferredSpot === 'number' && !rt.planted[preferredSpot] && !rt.queuedSpots[preferredSpot])
      ? preferredSpot
      : rt.planted.findIndex((p, idx) => !p && !rt.queuedSpots[idx]);
    if (spot < 0) return;

    rt.queuedSpots[spot] = true;
    this.farmer.sowQueue.push({ fieldIdx, spot });
    if (!this.farmer.job) {
      this.startNextQueuedSow();
    } else if (this.farmer.job.type === 'sow') {
      const rem = this.farmer.sowQueue.length + 1;
      this.farmer.job.statusText = tr(`Semina (${rem})`, `Sowing (${rem})`);
    }

    const totalQueuedOrPlanted = rt.planted.filter(Boolean).length + rt.queuedSpots.filter(Boolean).length;
    rt.diag = tr(
      `Semina a mano: ${totalQueuedOrPlanted}/${PLANT_SPOTS} in coda (il contadino è occupato finché semina!).`,
      `Hand-sowing: ${totalQueuedOrPlanted}/${PLANT_SPOTS} queued (farmer is occupied while sowing!).`,
    );
    this.renderInfoTab();
    this.renderDock();
  }

  clearRuinedField(fieldIdx) {
    const rt = this.runtime?.[fieldIdx];
    if (!rt || !rt.ruined || rt.harvested) return;
    rt.harvested = true;
    this.checkAllFieldsHarvested();
  }

  // ------------------------------------------------------------------ Canvas Hit Handling
  onCanvasTap(e) {
    if (!this.el.canvas || !this.el.overlay.hidden) return;
    const r = this.el.canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const hit = this.hitBoxes.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
    if (!hit) {
      if (this.infoTabOpen) {
        this.infoTabOpen = false;
        this.renderInfoTab();
      }
      return;
    }

    if (hit.kind === 'email') {
      this.openEmail();
      return;
    }
    if (hit.kind === 'buy-field') {
      this.promptBuyField(hit.fieldIdx);
      return;
    }

    if (typeof hit.fieldIdx === 'number' && this.farm.fields[hit.fieldIdx]?.owned) {
      this.selectedField = hit.fieldIdx;
    }

    if (hit.kind === 'bird') {
      this.handleBirdTap(hit.fieldIdx, hit.birdId);
    } else if (hit.kind === 'seed-spot') {
      this.manualSeedTap(hit.fieldIdx, hit.spotIdx);
    } else if (hit.kind === 'seed') {
      this.manualSeedTap(hit.fieldIdx);
    } else if (hit.kind === 'fungus') {
      this.openFungusForField(hit.fieldIdx);
    } else if (hit.kind === 'dry' || hit.kind === 'nut') {
      this.openSoilForField(hit.fieldIdx, hit.kind);
    } else if (hit.kind === 'harvest') {
      this.harvestField(hit.fieldIdx);
    } else if (hit.kind === 'clear-ruined') {
      this.clearRuinedField(hit.fieldIdx);
    } else if (hit.kind === 'select-field') {
      this.infoTabOpen = true;
      this.renderInfoTab();
      this.renderDock();
    }
  }

  // ------------------------------------------------------------------ Sub-Modal Launchers (Stressors Continue Live!)
  openFungusForField(fieldIdx) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || !rt.fungus || rt.fungusPending || rt.ruined || rt.harvested) return;
    if (f.upgrades.fungusLab < 2 && this.farmer?.job) {
      this.flashFarmerBusy();
      return;
    }
    const fx = rt.fungus.x, fy = rt.fungus.y;
    if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
    openFungusLab(this.el.overlay, {
      field: f,
      fieldIdx,
      outbreak: rt.fungus,
      onSprayed: (killRate) => {
        const curRt = this.runtime?.[fieldIdx];
        if (!curRt || curRt.ruined || curRt.harvested || !curRt.fungus) return;

        const applyFungicideResult = () => {
          if (curRt.ruined || curRt.harvested || !curRt.fungus) return;
          curRt.fungusPending = false;
          // If you didn't kill ALL fungi (killRate < 0.90), surviving spores kill 1..4 plants with animation!
          if (killRate < 0.90) {
            const casualties = Math.max(1, Math.round((1 - killRate) * 4));
            for (let i = 0; i < casualties; i++) {
              const live = this.findLiveSpots(curRt);
              if (!live.length) break;
              live.sort((a, b) => {
                const ca = spotCoords(a), cb = spotCoords(b);
                return Math.hypot(ca.u - fx, ca.v - fy) - Math.hypot(cb.u - fx, cb.v - fy);
              });
              this.killPlantSpot(curRt, live[0], 'fungus-kill');
            }
          }
          if (killRate >= 0.68) {
            curRt.fungus = null;
            curRt.diag = killRate >= 0.90
              ? tr('Fungicida preciso al 100%: fungo eliminato senza perdere piante!', '100% precise fungicide: fungus wiped out with zero plant loss!')
              : tr('Fungo eliminato, ma le spore sopravvissute hanno ucciso alcune piante!', 'Fungus cleared, but surviving spores killed some plants!');
          } else if (curRt.fungus) {
            curRt.fungus.severity = Math.max(0.2, curRt.fungus.severity * (1 - killRate * 0.7));
            curRt.diag = tr('Troppo fungo sopravvissuto: piante perse e la macchia continua a crescere!', 'Too much fungus survived: plants died and the blight keeps spreading!');
          }
          this.updateFieldSummaryStats(curRt);
          this.renderUI();
        };

        if (f.upgrades.fungusLab < 2) {
          if (this.farmer?.job) {
            this.flashFarmerBusy();
            return;
          }
          curRt.fungusPending = true;
          curRt.diag = tr('Il contadino corre a spruzzare il fungicida (occupato!)...', 'Farmer running out to spray fungicide (occupied!)...');
          this.assignFarmerJob({
            type: 'spray',
            fieldIdx,
            u: clampVal(fx - 0.08, 0.1, 0.88),
            v: fy,
            workSec: 3.8,
            extraUVs: [[clampVal(fx + 0.08, 0.1, 0.88), fy]],
            onComplete: applyFungicideResult,
          });
          this.renderUI();
        } else {
          applyFungicideResult();
        }
      },
      onOpenShop: (trackId) => this.openShop(fieldIdx, trackId),
      onClose: () => this.renderUI(),
    });
  }

  openSoilForField(fieldIdx, kind) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || rt.ruined || rt.harvested) return;
    const isWater = kind === 'dry';
    if ((isWater && rt.dryPending) || (!isWater && rt.nutPending)) return;
    const sysLv = isWater ? f.upgrades.irrigation : f.upgrades.fertilizer;
    if (sysLv < 2 && this.farmer?.job) {
      this.flashFarmerBusy();
      return;
    }

    if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
    this.stopSubModal = openSoilSampler(this.el.overlay, {
      field: f,
      fieldIdx,
      kind,
      activeCropId: rt.cropId || f.cropId,
      seed: this.farm.season * 37 + fieldIdx * 11 + (isWater ? 1 + rt.dryWavesDone : 5 + rt.nutWavesDone),
      onApplied: (ev) => {
        const curRt = this.runtime?.[fieldIdx];
        if (!curRt || curRt.ruined || curRt.harvested) return;
        if (this.coins >= ev.cost) this.spendCoins(ev.cost);

        const finishSoilWork = () => {
          if (curRt.ruined || curRt.harvested) return;
          // Excess water or excess fertilizer onto healthy soil makes healthy plants feel sick -> less harvest!
          let sickCount = 0;
          if (ev.wasteFrac > 0.08) {
            const toSicken = Math.max(1, Math.min(8, Math.round(ev.wasteFrac * 12)));
            sickCount = this.sickenPlantSpots(
              curRt,
              toSicken,
              isWater ? 'waterlogged' : 'burned',
              (spotIdx) => {
                const sc = spotCoords(spotIdx);
                return !!(ev.inRegion && ev.truth && ev.inRegion(sc.u, sc.v) && !ev.truth(sc.u, sc.v));
              },
            );
          }

          if (isWater) {
            curRt.dryPending = false;
            if (ev.coverage >= 0.58) {
              curRt.dryAlert = false;
              curRt.dryUrgency = 0;
              curRt.waterFx = 2.4;
              curRt.diag = sickCount > 0
                ? tr(`Irrigato, ma troppa acqua ha reso fradice ${sickCount} piante (-raccolto)!`, `Watered, but excess water waterlogged ${sickCount} plants (-harvest)!`)
                : tr('Irrigazione precisa completata: piante dissetate!', 'Precise irrigation complete: plants refreshed!');
            } else {
              curRt.diag = tr('Zona secca mancata: pianta altri sensori e riprova!', 'Dry pocket missed — place sensors & try again!');
            }
          } else {
            curRt.nutPending = false;
            if (ev.coverage >= 0.58) {
              curRt.nutAlert = false;
              curRt.nutUrgency = 0;
              curRt.fertFx = 2.4;
              curRt.diag = sickCount > 0
                ? tr(`Concimato, ma troppo concime ha stressato ${sickCount} piante (-raccolto)!`, `Fertilized, but excess fertilizer burned ${sickCount} plants (-harvest)!`)
                : tr('Concimazione precisa completata!', 'Precise fertilization complete!');
            } else {
              curRt.diag = tr('Zona carente mancata: riprova con i sensori!', 'Hungry zone missed — try again with sensors!');
            }
          }
          this.updateFieldSummaryStats(curRt);
          this.renderUI();
        };

        if (sysLv < 2) {
          if (this.farmer?.job) {
            this.flashFarmerBusy();
            return;
          }
          if (isWater) curRt.dryPending = true;
          else curRt.nutPending = true;
          const ctr = isWater ? (curRt.dryCenter || { x: 0.4, y: 0.5 }) : (curRt.nutCenter || { x: 0.6, y: 0.55 });
          curRt.diag = isWater
            ? tr('Il contadino sta irrigando a mano (occupato: non può cacciare uccelli!)...', 'Farmer is watering by hand (occupied: cannot chase birds!)...')
            : tr('Il contadino sta concimando a mano (occupato!)...', 'Farmer is fertilizing by hand (occupied!)...');
          this.assignFarmerJob({
            type: isWater ? 'water' : 'fert',
            fieldIdx,
            u: clampVal(ctr.x - 0.12, 0.1, 0.88),
            v: ctr.y,
            workSec: isWater ? 4.3 : 3.9,
            extraUVs: [
              [clampVal(ctr.x + 0.12, 0.1, 0.88), clampVal(ctr.y + 0.05, 0.18, 0.84)],
              [ctr.x, clampVal(ctr.y - 0.05, 0.18, 0.84)],
            ],
            onComplete: finishSoilWork,
          });
          this.renderUI();
        } else {
          finishSoilWork();
        }
      },
      onOpenShop: (trackId) => {
        this.stopSubModal = null;
        this.openShop(fieldIdx, trackId);
      },
      onClose: () => {
        this.stopSubModal = null;
        this.renderUI();
      },
    });
  }

  openBirdTrainerForField(fieldIdx) {
    const f = this.farm.fields[fieldIdx];
    if (!f || f.upgrades.camera < 2) return;
    if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
    openBirdTrainer(this.el.overlay, {
      field: f,
      fieldIdx,
      onSaved: () => {
        this.app.save();
        const rt = this.runtime?.[fieldIdx];
        if (rt) {
          for (const b of rt.birds) {
            this.tryAutoBirdDefense(f, rt, b, b.state === 'fly' ? 'sky' : 'earth');
          }
        }
      },
      onClose: () => this.renderUI(),
    });
  }

  openEmail() {
    if (!this.pendingEmail) return;
    const { email } = this.pendingEmail;
    this.pendingEmail = null;
    this.emailCooldown = 20;
    this.renderStatusBar();

    const ownedCount = this.farm.fields.filter((f) => f.owned).length;
    const rewardCoins = 50 + ownedCount * 20;
    const penaltyCoins = 15 + (ownedCount - 1) * 5;

    if (this.stopSubModal) this.stopSubModal();
    this.stopSubModal = openConsultingModal(this.el.overlay, {
      email,
      rewardCoins,
      penaltyCoins,
      onAnswer: (ok) => {
        if (ok) {
          this.farm.consultingRight += 1;
          this.app.earn({ coins: rewardCoins });
        } else {
          const st = this.app.getState();
          const adj = applyCoinAdjustment(st.coins, st.totalEarned, -penaltyCoins);
          st.coins = adj.coins;
          st.totalEarned = adj.totalEarned;
          this.app.save();
          this.app.renderCoins(false);
        }
      },
      onClose: () => {
        this.stopSubModal = null;
        this.renderUI();
      },
    });
  }

  // ------------------------------------------------------------------ Per-Plant Harvest Yield & Decision Tree!
  computeFieldHarvestYield(f, rt) {
    const crop = CROP_BY_ID[rt.cropId || f.cropId] || CROP_BY_ID.wheat;
    let totalScore = 0;
    let healthyFull = 0;
    let immature = 0;
    let sick = 0;
    let dead = 0;
    let unsown = 0;

    for (let k = 0; k < PLANT_SPOTS; k++) {
      if (!rt.planted[k]) {
        unsown += 1;
        continue;
      }
      const st = rt.spotState[k];
      if (st === 'dead') {
        dead += 1;
        continue;
      }
      const g = rt.spotGrowth[k];
      const mat = g >= 0.96 ? 1.0 : g < 0.25 ? 0 : Math.pow((g - 0.25) / 0.71, 1.3);
      if (g < 0.96) immature += 1;
      if (st === 'waterlogged' || st === 'burned') {
        sick += 1;
        totalScore += mat * 0.45;
      } else {
        if (g >= 0.96) healthyFull += 1;
        totalScore += mat;
      }
    }

    const yieldFrac = totalScore / PLANT_SPOTS;
    const yieldPct = Math.round(yieldFrac * 100);
    const winterBoost = 1 + this.winterSpeedBonus * 0.45;
    const rawCoins = yieldFrac <= 0.04
      ? 0
      : Math.max(2, Math.round(crop.baseYield * Math.pow(yieldFrac, 1.15) * winterBoost));

    let yieldBreakdownHTML = '';
    if (healthyFull === PLANT_SPOTS) {
      yieldBreakdownHTML = tr(
        '<b>Raccolto perfetto al 100%!</b> Tutte le 16 piante sane e mature!',
        '<b>100% Perfect Field Harvest!</b> All 16 plants healthy & fully ripe!',
      );
    } else {
      const reasons = [];
      if (unsown > 0 || immature > 0) {
        reasons.push(tr(
          `${unsown + immature} poco mature/non seminate (semina lenta!)`,
          `${unsown + immature} immature/unsown (slow sowing!)`,
        ));
      }
      if (dead > 0) {
        reasons.push(tr(`${dead} uccise da uccelli/funghi`, `${dead} killed by birds/fungi`));
      }
      if (sick > 0) {
        reasons.push(tr(`${sick} fradice/stressate da troppa acqua o concime`, `${sick} sick from excess water/fertilizer`));
      }
      yieldBreakdownHTML = `<b>${tr('Resa piante:', 'Plant yield:')} ${yieldPct}%</b> (${reasons.join(' · ')})`;
    }

    return { crop, yieldFrac, yieldPct, rawCoins, yieldBreakdownHTML };
  }

  harvestField(fieldIdx) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !f.owned || !rt || !rt.harvestReady || rt.harvested || rt.ruined) return;

    const yInfo = this.computeFieldHarvestYield(f, rt);
    if (yInfo.rawCoins <= 0) {
      this.markFieldRuined(rt);
      return;
    }

    const crop = yInfo.crop;
    const autoSorted = f.upgrades.autoSorter >= 1;
    const board = Array.isArray(f.harvestBoard) && f.harvestBoard.length === crop.tree.gates.length
      ? f.harvestBoard.slice()
      : Array(crop.tree.gates.length).fill(null);
    const preEv = !autoSorted && board.every(Boolean) ? evaluateHarvestTree(crop, board) : null;

    rt.harvestingNow = true;
    const report = {
      fieldIdx,
      field: f,
      crop,
      rawCoins: yInfo.rawCoins,
      yieldPct: yInfo.yieldPct,
      yieldBreakdownHTML: yInfo.yieldBreakdownHTML,
      autoSorted,
      board,
      testedEv: preEv,
    };

    if (this.stopSubModal) this.stopSubModal();
    this.stopSubModal = openHarvestModal(this.el.overlay, {
      seasonNo: this.farm.season,
      fieldReport: report,
      onFinishFieldHarvest: (payout) => {
        this.stopSubModal = null;
        rt.harvestingNow = false;
        if (payout > 0) this.app.earn({ coins: payout });
        rt.harvested = true;
        rt.harvestReady = false;
        rt.birds = [];
        rt.birdUrgency = 0;
        rt.fungus = null;
        rt.dryAlert = false;
        rt.nutAlert = false;
        rt.diag = tr('Campo raccolto! Quando tutti i campi sono finiti, arriva l\'inverno.', 'Field harvested! Once all fields finish, winter begins.');
        this.app.save();
        this.checkAllFieldsHarvested();
      },
      onClose: () => {
        this.stopSubModal = null;
        rt.harvestingNow = false;
        this.renderUI();
      },
    });
  }

  checkAllFieldsHarvested() {
    if (!this.runtime) return;
    const ownedRts = this.farm.fields
      .map((f, idx) => (f.owned ? this.runtime[idx] : null))
      .filter(Boolean);
    if (ownedRts.length > 0 && ownedRts.every((r) => r.harvested)) {
      if (!this.el.overlay.hidden) {
        this.pendingNextYear = true;
      } else {
        this.finishSeasonYear();
      }
    } else {
      this.renderUI();
    }
  }

  finishSeasonYear() {
    this.farm.totalHarvests = (this.farm.totalHarvests || 0) + 1;
    this.farm.season += 1;
    this.phase = 'prep';
    this.runtime = null;
    this.farmer = null;
    this.winterSpeedBonus = 0;
    this.infoTabOpen = false;
    this.app.save();
    this.renderUI();
    this.openWinterBriefing();
  }

  // ------------------------------------------------------------------ Buying Fields, Crops & Smart Upgrade Shop
  spendCoins(cost) {
    const st = this.app.getState();
    if (st.coins < cost) return false;
    st.coins -= cost;
    this.app.save();
    this.app.renderCoins(false);
    return true;
  }

  promptBuyField(idx) {
    if (idx < 1 || idx >= MAX_FIELDS || this.farm.fields[idx].owned) return;
    if (!canUnlockAdditionalFields(this.farm)) {
      this.app.toast(
        tr('Completa prima una stagione intera nel Campo #1 per sbloccare un secondo campo!', 'Complete one full season on Field #1 first to unlock a second field!'),
        2800,
      );
      return;
    }
    const cost = FIELD_COSTS[idx];
    if (this.coins < cost) {
      this.app.toast(tr(`Servono ${cost} monete per comprare il Campo #${idx + 1}!`, `You need ${cost} coins to buy Field #${idx + 1}!`), 2500);
      return;
    }
    this.spendCoins(cost);
    this.farm.fields[idx] = defaultField(true);
    if (this.phase === 'growing' && this.runtime) {
      this.runtime[idx] = this.makeFieldRuntime(this.farm.fields[idx], idx);
    }
    this.selectedField = idx;
    this.app.save();
    this.app.toast(tr(`Campo #${idx + 1} acquistato! Parte da zero: automatizzalo!`, `Field #${idx + 1} unlocked! Remember the farmer must run between fields until automated!`), 3000);
    this.renderUI();
  }

  selectCropForField(fieldIdx, cid) {
    const f = this.farm.fields[fieldIdx];
    if (!f || !f.unlockedCrops.includes(cid)) return;
    f.cropId = cid;
    f.harvestBoard = null;
    const rt = this.runtime?.[fieldIdx];
    // If right at the start of the season (<14% growth), switch the active field crop immediately!
    if (rt && !rt.harvested && !rt.ruined && rt.growth < 0.14 && this.seasonElapsed < this.seasonTotal * 0.28) {
      rt.cropId = cid;
      rt.spotGrowth.fill(0);
      rt.spotState.fill('ok');
      const autoSeed = f.upgrades.seeder >= 2;
      rt.planted.fill(autoSeed);
      rt.queuedSpots.fill(false);
      rt.seededFrac = autoSeed ? 1 : 0;
      if (this.farmer) {
        this.farmer.sowQueue = this.farmer.sowQueue.filter((q) => q.fieldIdx !== fieldIdx);
      }
      this.app.toast(tr(`Coltura cambiata in ${cropTitle(CROP_BY_ID[cid])}!`, `Switched field crop to ${cropTitle(CROP_BY_ID[cid])}!`), 2000);
    } else if (rt) {
      this.app.toast(tr(`${cropTitle(CROP_BY_ID[cid])} sarà seminata la prossima primavera!`, `${cropTitle(CROP_BY_ID[cid])} set for next spring!`), 2200);
    }
    this.app.save();
    this.renderUI();
  }

  getRecommendedUpgrades(field, rt) {
    const rec = new Map();
    const crop = CROP_BY_ID[rt?.cropId || field.cropId] || CROP_BY_ID.wheat;
    const up = field.upgrades;

    if (up.seeder === 0) {
      rec.set('seeder', tr('Semina veloce = +raccolto!', 'Sow fast = +harvest!'));
    } else if (up.seeder === 1) {
      rec.set('seeder', tr('Semina a t=0 in automatico!', 'Instant t=0 auto-sowing!'));
    }
    if ((rt && rt.birds?.some((b) => b.state !== 'flee')) || up.birdDefense === 0) {
      if (up.birdDefense === 0) rec.set('birdDefense', tr('Salva le piante dai corvi!', 'Stop birds killing plants!'));
    }
    if (crop.birds.includes('earmuff') && up.birdDefense < 3) {
      rec.set('birdDefense', tr('Serve Laser per cuffie!', 'Laser needed for earmuffs!'));
    } else if (crop.birds.includes('shades') && up.birdDefense < 2) {
      rec.set('birdDefense', tr('Serve Suono per occhiali!', 'Sound needed for shades!'));
    } else if (crop.birds.includes('vip') && up.birdDefense < 4) {
      rec.set('birdDefense', tr('Serve Drone per VIP!', 'Drone needed for VIP birds!'));
    }
    if (up.camera < 2 && up.birdDefense >= 1) {
      rec.set('camera', tr('Automatizza difese uccelli!', 'Automates bird defenses!'));
    }
    const neededFungLv = Math.max(0, crop.fungusStrains - 1);
    if (up.fungicide < neededFungLv || (rt?.fungus && rt.fungus.strains > up.fungicide + 1)) {
      rec.set('fungicide', crop.fungusStrains >= 3
        ? tr('Serve Fungicida Smeraldo!', 'Emerald Fungicide needed!')
        : tr('Serve Fungicida Viola!', 'Violet Fungicide needed!'));
    }
    if (rt?.dryAlert || up.soilProbe === 0) {
      if (up.soilProbe === 0) rec.set('soilProbe', tr('Sensori istantanei!', 'Faster sensor readings!'));
      if (rt?.dryAlert && up.irrigation < 2) rec.set('irrigation', tr('Evita piante fradice!', 'Zero waterlogging!'));
    }
    if (rt?.nutAlert && up.fertilizer < 2) {
      rec.set('fertilizer', tr('Evita eccesso concime!', 'Zero fertilizer burn!'));
    }
    return rec;
  }

  hasAffordableRec(field, rt) {
    if (!field) return false;
    const recs = this.getRecommendedUpgrades(field, rt);
    for (const tid of recs.keys()) {
      const trk = UPGRADE_TRACKS.find((t) => t.id === tid);
      const next = trk?.tiers[(field.upgrades[tid] || 0) + 1];
      if (next && this.coins >= next.cost) return true;
    }
    return false;
  }

  openShop(initialFieldIdx = this.selectedField, focusTrackId = null) {
    let fIdx = this.farm.fields[initialFieldIdx]?.owned ? initialFieldIdx : 0;

    this.app.openSheet(tr('Negozio della Fattoria', 'Farm Upgrade Shop'), (body) => {
      const draw = () => {
        const f = this.farm.fields[fIdx];
        const rt = this.runtime?.[fIdx];
        const recs = this.getRecommendedUpgrades(f, rt);
        const nextFieldIdx = this.farm.fields.findIndex((x) => !x.owned);
        const canBuy2nd = canUnlockAdditionalFields(this.farm);

        const fieldTabs = '<div class="rl-pills" style="margin-bottom:8px">' +
          this.farm.fields.map((fl, i) => {
            if (fl.owned) {
              return `<button class="btn rl-pill${i === fIdx ? ' on' : ''}" data-sfield="${i}">${tr('Campo', 'Field')} #${i + 1}</button>`;
            }
            if (i === nextFieldIdx) {
              return canBuy2nd
                ? `<button class="btn olive rl-pill" data-buyf="${i}">+ ${tr('Campo', 'Field')} #${i + 1} (${FIELD_COSTS[i]})</button>`
                : `<button class="btn rl-pill" data-buyf="${i}" disabled>+ ${tr('Campo', 'Field')} #${i + 1} (${tr('dopo 1 stagione', 'after 1 season')})</button>`;
            }
            return '';
          }).join('') +
        '</div>';

        const orderedTracks = UPGRADE_TRACKS.slice().sort((a, b) => {
          const aFocus = a.id === focusTrackId ? -2 : recs.has(a.id) ? -1 : 0;
          const bFocus = b.id === focusTrackId ? -2 : recs.has(b.id) ? -1 : 0;
          return aFocus - bFocus;
        });

        const upgSec =
          `<h3 class="fm-sec-h">${tr(`Fungicidi, Sensori e Automazione IA · Campo #${fIdx + 1}`, `Fungicides, Sensors & AI Automation · Field #${fIdx + 1}`)}</h3>` +
          '<div class="fm-shop-list">' +
            orderedTracks.map((trk) => {
              const curLv = f.upgrades[trk.id] || 0;
              const maxLv = trk.tiers.length - 1;
              const curTier = trk.tiers[curLv];
              const nextTier = curLv < maxLv ? trk.tiers[curLv + 1] : null;
              const dots = trk.tiers.slice(1).map((_, di) => `<i class="fm-lvl-dot${di < curLv ? ' on' : ''}"></i>`).join('');
              const recReason = nextTier ? recs.get(trk.id) : null;
              const isHi = trk.id === focusTrackId || !!recReason;
              return `<div class="fm-shop-item${isHi ? ' rec' : ''}" data-trkcard="${trk.id}">` +
                '<div class="fm-shop-info">' +
                  `<div class="fm-shop-title-row"><b>${trackTitle(trk)}</b><span class="fm-dots">${dots}</span>` +
                  (recReason ? `<span class="fm-rec-pill">${recReason}</span>` : '') +
                  '</div>' +
                  `<div class="fm-shop-cur">${tr('Attuale:', 'Current:')} <b>${tierTitle(curTier)}</b></div>` +
                  `<div class="fm-shop-desc">${nextTier ? `${tr('Compra:', 'Buy:')} <b>${tierTitle(nextTier)}</b> — ${tierDesc(nextTier)}` : tierDesc(curTier)}</div>` +
                '</div>' +
                (nextTier
                  ? `<button class="btn primary" data-buyup="${trk.id}" ${this.coins >= nextTier.cost ? '' : 'disabled'}>${nextTier.cost} ${spriteImgHTML('u_coin', 13, 13)}</button>`
                  : `<span class="fm-max-tag">${tr('MAX IA', 'MAX AI')}</span>`) +
              '</div>';
            }).join('') +
          '</div>';

        const canSwitchNow = !rt || (!rt.harvested && !rt.ruined && rt.growth < 0.14 && this.seasonElapsed < this.seasonTotal * 0.28);
        const cropsSec =
          `<h3 class="fm-sec-h">${tr(`Colture del Campo #${fIdx + 1} (sblocco per singolo campo)`, `Field #${fIdx + 1} Crops (unlocked per field)`)}</h3>` +
          '<div class="fm-shop-list">' +
            CROPS.map((c) => {
              const unlocked = f.unlockedCrops.includes(c.id);
              const active = f.cropId === c.id;
              const gatesN = c.tree.gates.length;
              return '<div class="fm-shop-item">' +
                '<div class="fm-shop-info">' +
                  `<b>${cropTitle(c)}</b> <span class="fm-chip">${tr('Base', 'Base')}: ~${c.baseYield} ${spriteImgHTML('u_coin', 12, 12)} · ${gatesN} ${gatesN === 1 ? tr('cancello', 'gate') : tr('cancelli', 'gates')}</span>` +
                  `<div class="fm-shop-desc">${isEn() ? c.descEn : c.desc}</div>` +
                '</div>' +
                (unlocked
                  ? `<button class="btn ${active ? 'olive' : ''}" data-pickcrop="${c.id}" ${active ? 'disabled' : ''}>${active ? tr('Scelta', 'Active') : (canSwitchNow ? tr('Pianta ora', 'Plant now') : tr('Prossima prim.', 'Next spring'))}</button>`
                  : `<button class="btn primary" data-buycrop="${c.id}" ${this.coins >= c.unlockCost ? '' : 'disabled'}>${c.unlockCost} ${spriteImgHTML('u_coin', 13, 13)}</button>`) +
              '</div>';
            }).join('') +
          '</div>';

        body.innerHTML = fieldTabs + upgSec + cropsSec;

        if (focusTrackId) {
          const targetEl = body.querySelector(`[data-trkcard="${focusTrackId}"]`);
          targetEl?.scrollIntoView?.({ block: 'nearest' });
        }

        body.querySelectorAll('[data-sfield]').forEach((b) => b.addEventListener('click', () => {
          fIdx = Number(b.dataset.sfield);
          this.selectedField = fIdx;
          focusTrackId = null;
          draw();
          this.renderUI();
        }));
        body.querySelectorAll('[data-buyf]').forEach((b) => b.addEventListener('click', () => {
          const idx = Number(b.dataset.buyf);
          this.promptBuyField(idx);
          if (this.farm.fields[idx]?.owned) fIdx = idx;
          draw();
        }));
        body.querySelectorAll('[data-buycrop]').forEach((b) => b.addEventListener('click', () => {
          const cid = b.dataset.buycrop;
          const c = CROP_BY_ID[cid];
          if (!c || !this.spendCoins(c.unlockCost)) return;
          if (!f.unlockedCrops.includes(cid)) f.unlockedCrops.push(cid);
          this.selectCropForField(fIdx, cid);
          draw();
        }));
        body.querySelectorAll('[data-pickcrop]').forEach((b) => b.addEventListener('click', () => {
          this.selectCropForField(fIdx, b.dataset.pickcrop);
          draw();
        }));
        body.querySelectorAll('[data-buyup]').forEach((b) => b.addEventListener('click', () => {
          const tid = b.dataset.buyup;
          const trk = UPGRADE_TRACKS.find((t) => t.id === tid);
          if (!trk) return;
          const lv = f.upgrades[tid] || 0;
          const next = trk.tiers[lv + 1];
          if (!next || !this.spendCoins(next.cost)) return;
          f.upgrades[tid] = lv + 1;
          if (rt && !rt.ruined && !rt.harvested) {
            if (tid === 'seeder' && f.upgrades.seeder >= 2 && rt.seededFrac < 1) {
              rt.seededFrac = 1; rt.planted.fill(true); rt.queuedSpots.fill(false); rt.seedingAnim = 0.7;
              if (this.farmer) this.farmer.sowQueue = this.farmer.sowQueue.filter((q) => q.fieldIdx !== fIdx);
            }
            if (tid === 'irrigation' && f.upgrades.irrigation >= 2 && rt.dryAlert) {
              rt.dryAlert = false; rt.dryPending = false; rt.dryUrgency = 0; rt.waterFx = 2.2;
            }
            if (tid === 'fertilizer' && f.upgrades.fertilizer >= 2 && rt.nutAlert) {
              rt.nutAlert = false; rt.nutPending = false; rt.nutUrgency = 0; rt.fertFx = 2.2;
            }
            if (tid === 'fungusLab' && f.upgrades.fungusLab >= 2 && rt.fungus) {
              rt.fungus = null; rt.fungusPending = false; rt.fertFx = 1.8;
            }
            if (tid === 'birdDefense' && f.upgrades.birdDefense >= 4) {
              for (const brd of rt.birds) brd.state = 'flee';
              rt.birdUrgency = 0;
            }
          }
          this.app.save();
          draw();
          this.renderUI();
        }));
      };
      draw();
    });
  }

  // ------------------------------------------------------------------ UI Rendering
  renderUI() {
    const f = this.farm.fields[this.selectedField] || this.farm.fields[0];
    const rt = this.runtime?.[this.selectedField];
    const shouldBlink = this.active && (this.hasAffordableRec(f, rt) || (this.seasonElapsed < 8 && fieldAutomationScore(f) === 0));
    this.el.topShopBtn?.classList.toggle('fm-shop-blink', shouldBlink);
    this.renderStatusBar();
    this.renderInfoTab();
    this.renderDock();
  }

  renderStatusBar() {
    if (!this.el.statusBar) return;
    const calPct = this.phase === 'growing'
      ? Math.min(100, Math.round((this.seasonElapsed / Math.max(1, this.seasonTotal)) * 100))
      : 0;
    const phaseLbl = this.phase === 'prep'
      ? tr(`Anno ${this.farm.season} · Inverno`, `Year ${this.farm.season} · Winter`)
      : this.seasonEnded
        ? tr(`Anno ${this.farm.season} · Autunno (Raccogli!)`, `Year ${this.farm.season} · Autumn (Harvest!)`)
        : tr(`Anno ${this.farm.season} · Stagione ${calPct}%`, `Year ${this.farm.season} · Season ${calPct}%`);

    const anyAuto = this.farm.fields.some((f) => f.owned && fieldAutomationScore(f) > 0);
    const sig = `${this.phase}|${this.seasonEnded}|${this.farm.season}|${!!this.pendingEmail}|${anyAuto}|${this.turbo}|${isEn()}`;

    if (this._statusSig !== sig) {
      this._statusSig = sig;
      const emailBtn = this.pendingEmail
        ? `<button class="btn primary rl-mini fm-mail-pill" id="fm-open-mail">${tr('Email vicino!', 'Neighbor Email!')}</button>`
        : '';
      const turboBtn = this.phase === 'growing' && anyAuto
        ? `<button class="btn rl-mini${this.turbo ? ' olive' : ''}" id="fm-turbo">${this.turbo ? '2×' : '1×'}</button>`
        : '';

      this.el.statusBar.innerHTML =
        `<span class="fm-season-lbl">${phaseLbl}</span>` +
        `<div class="fm-prog-track"><div class="fm-prog-fill" style="width:${calPct}%"></div></div>` +
        emailBtn +
        turboBtn;

      this.el.statusBar.querySelector('#fm-open-mail')?.addEventListener('click', () => this.openEmail());
      this.el.statusBar.querySelector('#fm-turbo')?.addEventListener('click', () => {
        this.turbo = !this.turbo;
        this.renderStatusBar();
      });
    } else {
      const lbl = this.el.statusBar.querySelector('.fm-season-lbl');
      if (lbl && lbl.textContent !== phaseLbl) lbl.textContent = phaseLbl;
      const fill = this.el.statusBar.querySelector('.fm-prog-fill');
      if (fill) fill.style.width = `${calPct}%`;
    }
  }

  renderInfoTab() {
    const tab = this.el.infoTab;
    if (!tab) return;
    if (!this.infoTabOpen || !this.farm.fields[this.selectedField]?.owned) {
      tab.hidden = true;
      this._infoSig = '';
      return;
    }
    tab.hidden = false;
    const fIdx = this.selectedField;
    const f = this.farm.fields[fIdx];
    const rt = this.runtime?.[fIdx];
    const crop = CROP_BY_ID[rt?.cropId || f.cropId] || CROP_BY_ID.wheat;
    const autoPts = fieldAutomationScore(f);

    const growthPct = !rt ? 0 : rt.harvested ? 100 : Math.round((rt.growth || 0) * 100);
    const deadN = rt ? rt.spotState.filter((s) => s === 'dead').length : 0;
    const sickN = rt ? rt.spotState.filter((s) => s === 'waterlogged' || s === 'burned').length : 0;
    const aliveN = PLANT_SPOTS - deadN;

    const birdUrg = rt ? (rt.birdUrgency || 0) : 0;
    const fungUrg = rt && rt.fungus ? (rt.fungus.severity || 0.25) : 0;
    const dryUrg = rt && rt.dryAlert ? (rt.dryUrgency || 0.2) : 0;
    const nutUrg = rt && rt.nutAlert ? (rt.nutUrgency || 0.2) : 0;

    const sig = `${fIdx}|${crop.id}|${isEn()}`;
    if (this._infoSig !== sig) {
      this._infoSig = sig;
      tab.innerHTML =
        '<div class="fm-info-head">' +
          `<span class="fm-info-title">#${fIdx + 1} ${cropTitle(crop)}</span>` +
          '<span class="fm-info-metrics" id="fm-it-metrics"></span>' +
          `<button type="button" class="fm-info-close" id="fm-it-close" aria-label="${tr('Chiudi', 'Close')}">✕</button>` +
        '</div>' +
        '<div class="fm-stress-grid">' +
          `<button type="button" class="fm-stress ok" data-stress="birds"><b><i class="fm-sdot"></i>${tr('Uccelli', 'Birds')}</b><small></small></button>` +
          `<button type="button" class="fm-stress ok" data-stress="fungi"><b><i class="fm-sdot"></i>${tr('Funghi', 'Fungi')}</b><small></small></button>` +
          `<button type="button" class="fm-stress ok" data-stress="water"><b><i class="fm-sdot"></i>${tr('Irrigaz.', 'Irrigation')}</b><small></small></button>` +
          `<button type="button" class="fm-stress ok" data-stress="nut"><b><i class="fm-sdot"></i>${tr('Nutrienti', 'Nutrients')}</b><small></small></button>` +
        '</div>';

      tab.querySelector('#fm-it-close')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.infoTabOpen = false;
        this.renderInfoTab();
      });
      tab.querySelectorAll('[data-stress]').forEach((btn) => btn.addEventListener('click', () => {
        const curRt = this.runtime?.[this.selectedField];
        if (!curRt) return;
        const kind = btn.dataset.stress;
        if (kind === 'birds' && curRt.birds?.some((b) => b.state !== 'flee')) {
          this.fireManualDefense(this.selectedField);
        } else if (kind === 'fungi' && curRt.fungus) {
          this.openFungusForField(this.selectedField);
        } else if (kind === 'water' && curRt.dryAlert) {
          this.openSoilForField(this.selectedField, 'dry');
        } else if (kind === 'nut' && curRt.nutAlert) {
          this.openSoilForField(this.selectedField, 'nut');
        }
      }));
    }

    const metEl = tab.querySelector('#fm-it-metrics');
    if (metEl) {
      const sickTag = sickN > 0 ? ` (${sickN} ${tr('malate', 'sick')})` : '';
      metEl.textContent = `${growthPct}% · ${tr('Vive', 'Alive')} ${aliveN}/16${sickTag} · IA ${autoPts}/6`;
    }
    const updatePill = (key, urg) => {
      const el = tab.querySelector(`[data-stress="${key}"]`);
      if (!el) return;
      const cls = `fm-stress ${urgencyClass(urg)}`;
      if (el.className !== cls) el.className = cls;
      const sm = el.querySelector('small');
      if (sm) {
        const lbl = urg <= 0
          ? tr('Tutto ok', 'All good')
          : urg < 0.38
            ? tr('Attenzione', 'Active')
            : urg < 0.70
              ? tr('Urgente!', 'Urgent!')
              : tr('CRITICO!', 'CRITICAL!');
        if (sm.textContent !== lbl) sm.textContent = lbl;
      }
    };
    updatePill('birds', birdUrg);
    updatePill('fungi', fungUrg);
    updatePill('water', dryUrg);
    updatePill('nut', nutUrg);
  }

  renderDock() {
    if (!this.el.dock) return;
    if (!this.farm.fields[this.selectedField]?.owned) this.selectedField = 0;
    const f = this.farm.fields[this.selectedField];
    const rt = this.runtime?.[this.selectedField];
    const crop = CROP_BY_ID[rt?.cropId || f.cropId] || CROP_BY_ID.wheat;
    const up = f.upgrades;

    const shouldBlink = this.active && (this.hasAffordableRec(f, rt) || (this.seasonElapsed < 8 && fieldAutomationScore(f) === 0));
    this.el.topShopBtn?.classList.toggle('fm-shop-blink', shouldBlink);

    const ownedFields = this.farm.fields.map((fl, i) => ({ fl, i })).filter((x) => x.fl.owned);
    const tabs = ownedFields.length > 1
      ? '<div class="fm-field-tabs">' +
          ownedFields.map(({ i }) => `<button class="btn rl-mini${i === this.selectedField ? ' olive' : ''}" data-dfield="${i}">#${i + 1}</button>`).join('') +
        '</div>'
      : '';

    let diagTxt = `<b>#${this.selectedField + 1} ${cropTitle(crop)}:</b> ${rt ? rt.diag : ''}`;
    let btnsHTML = '';

    if (rt) {
      const quick = [];
      const plantedCount = rt.planted.filter(Boolean).length;
      const queuedCount = rt.queuedSpots.filter(Boolean).length;
      const hasLiveBirds = rt.birds.some((b) => b.state !== 'flee');

      if (rt.ruined && !rt.harvested) {
        quick.push(`<button class="btn primary" id="fm-act-clear">${tr('Pulisci campo perso ➜', 'Clear lost field ➜')}</button>`);
      } else if (rt.harvestReady && !rt.harvested) {
        quick.push(`<button class="btn primary" id="fm-act-harvest">${tr(`Raccogli #${this.selectedField + 1}! ➜`, `Harvest #${this.selectedField + 1}! ➜`)}</button>`);
      } else if (!rt.harvested && !this.seasonEnded && (plantedCount + queuedCount) < PLANT_SPOTS) {
        quick.push(
          `<button class="btn primary" id="fm-act-seed">${up.seeder >= 1
            ? tr('Avvia trattore', 'Run Tractor')
            : tr(`Semina (${plantedCount + queuedCount}/${PLANT_SPOTS})`, `Sow (${plantedCount + queuedCount}/${PLANT_SPOTS})`)}</button>`,
        );
      }

      if (hasLiveBirds && !rt.ruined && !rt.harvested) {
        quick.push(`<button class="btn olive" id="fm-act-scare">${up.birdDefense >= 1 ? tr('Attiva difesa!', 'Fire Defense!') : tr('Scaccia uccello!', 'Shoo Bird!')}</button>`);
      }
      if (up.camera >= 2) {
        quick.push(`<button class="btn" id="fm-dock-birdai">${tr('IA Uccelli', 'Bird AI')} (${Math.round(f.birdModel.accuracy * 100)}%)</button>`);
      }
      if (rt.fungus && !rt.fungusPending && !rt.ruined) {
        quick.push(`<button class="btn olive" id="fm-act-fung">${tr('Lab Funghi!', 'Fungus Lab!')}</button>`);
      }
      if (rt.dryAlert && !rt.dryPending && !rt.ruined) {
        quick.push(`<button class="btn olive" id="fm-act-dry">${tr('Irriga!', 'Irrigate!')}</button>`);
      }
      if (rt.nutAlert && !rt.nutPending && !rt.ruined) {
        quick.push(`<button class="btn olive" id="fm-act-nut">${tr('Concima!', 'Fertilize!')}</button>`);
      }

      quick.push(`<button class="btn${shouldBlink ? ' fm-shop-blink' : ''}" id="fm-dock-shop">${tr(`Negozio #${this.selectedField + 1}`, `Shop #${this.selectedField + 1}`)}</button>`);
      btnsHTML = `<div class="fm-dock-actions">${quick.join('')}</div>`;
    }

    this.el.dock.innerHTML =
      `<div class="fm-dock-top">${tabs}<div class="fm-diag">${diagTxt}</div></div>` +
      btnsHTML;

    this.el.dock.querySelectorAll('[data-dfield]').forEach((b) => b.addEventListener('click', () => {
      this.selectedField = Number(b.dataset.dfield);
      this.renderInfoTab();
      this.renderDock();
    }));
    this.el.dock.querySelector('#fm-dock-shop')?.addEventListener('click', () => this.openShop(this.selectedField));
    this.el.dock.querySelector('#fm-dock-birdai')?.addEventListener('click', () => this.openBirdTrainerForField(this.selectedField));
    this.el.dock.querySelector('#fm-act-seed')?.addEventListener('click', () => this.manualSeedTap(this.selectedField));
    this.el.dock.querySelector('#fm-act-scare')?.addEventListener('click', () => this.fireManualDefense(this.selectedField));
    this.el.dock.querySelector('#fm-act-fung')?.addEventListener('click', () => this.openFungusForField(this.selectedField));
    this.el.dock.querySelector('#fm-act-dry')?.addEventListener('click', () => this.openSoilForField(this.selectedField, 'dry'));
    this.el.dock.querySelector('#fm-act-nut')?.addEventListener('click', () => this.openSoilForField(this.selectedField, 'nut'));
    this.el.dock.querySelector('#fm-act-harvest')?.addEventListener('click', () => this.harvestField(this.selectedField));
    this.el.dock.querySelector('#fm-act-clear')?.addEventListener('click', () => this.clearRuinedField(this.selectedField));
  }
}
