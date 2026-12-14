// "La mia fattoria" / "My Farm" — Capstone Season Simulation & Screen Controller.
// Features:
//   - Direct season start right after Winter Farmhouse PC Curve Fitting
//   - Convex diminishing-loss health/harvest curve: the first few percent drop fast when sowing slowly or
//     leaving stressors active (making 100% harvest require clean automation), then slow down more and more
//     so manual play stays forgiving, fun, and rewarding!
//   - Field-wide scattered warnings (big Warning Sign above the field + random purple / light-brown / pale soil patches
//     + random plants drooping down a bit) instead of single localized blobs
//   - Boustrophedon row-by-row Seeder Tractor passing all 16 plant spots
//   - Single physical Farmstead Farmer who runs via the central lane between fields, is occupied during manual tasks,
//     and occasionally shares clickable upgrade tips in a speech bubble!
// Zero raw emoji; 100% bilingual IT / EN.
import { applyCoinAdjustment } from '../cloud.js';
import { spriteImgHTML } from '../weighing/sprites.js';
import { tr, isEn } from '../i18n.js';
import {
  CROPS, CROP_BY_ID, FIELD_COSTS, MAX_FIELDS, BIRD_TYPES, UPGRADE_TRACKS,
  CONSULTING_EMAILS, bestDefenseForBird, fieldAutomationScore, seasonDurationSec,
  canUnlockAdditionalFields, evaluateHarvestTree, getHarvestTreeVariant, pickNextHarvestVariantIdx,
  defaultField, cropTitle, trackTitle, tierTitle, tierDesc, farmHelpHTML,
} from './data.js';
import { drawFarmsteadScene, fieldUVToNorm, tractorSeedPose } from './art.js';
import { drawFarmerAvatarCanvas } from '../profile.js';
import {
  openWinterAnalytics, openBirdTrainer, openFungusLab, openSoilSampler,
  openConsultingModal, openHarvestModal,
} from './minigames.js';

const PLANT_SPOTS = 16; // 4 x 4 plant-by-plant grid per field
const FARMER_SPEED = 0.40; // Brisk cross-field run speed (~1.3-1.8s via central dirt lane)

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

// Log-hyperbolic diminishing-loss curve: first few percent drop fast, then slow down smoothly,
// motivating upgrades (<50% harvest on un-upgraded manual play, up to 100% with AI automation).
export function healthFromStress(s) {
  if (!Number.isFinite(s) || s <= 0) return 1;
  const x = Math.log1p(s * 16);
  return 1 - 0.74 * (x / (x + 1.85));
}

// Selects the single farmer hint corresponding to what is costing the player the MOST harvest/time right now!
// Never suggests seeding once the player has already bought a Seeder Tractor (up.seeder >= 1).
export function selectLossDrivenFarmerTip(fields, runtime, dismissedKeys = null) {
  if (!Array.isArray(fields) || !Array.isArray(runtime)) return null;
  const dismissed = dismissedKeys instanceof Set ? dismissedKeys : new Set();
  const candidates = [];

  fields.forEach((f, idx) => {
    const rt = runtime[idx];
    if (!f?.owned || !rt || rt.harvested || rt.ruined || rt.harvestReady) return;
    const up = f.upgrades || {};
    const crop = CROP_BY_ID[rt.cropId || f.cropId] || CROP_BY_ID.wheat;
    const loss = rt.lossByCause || {};
    const fn = `#${idx + 1}`;

    // 1. Seeding — ONLY if player has NOT bought any seeding tractor yet (up.seeder === 0)!
    if ((up.seeder || 0) === 0) {
      const score = (loss.seeding || 0) + (rt.seededFrac < 1 ? (1 - rt.seededFrac) * 0.25 : 0);
      if (score >= 0.14) {
        candidates.push({
          fieldIdx: idx,
          trackId: 'seeder',
          cause: 'seeding',
          score,
          text: tr(
            `Seminare a mano ti sta costando più raccolto sul Campo ${fn}: compra il Trattore seminatore nel Negozio!`,
            `Slow hand-sowing is costing you the most harvest on Field ${fn} — buy the Seeder Tractor in the Shop!`,
          ),
        });
      }
    }

    // 2. Birds
    const liveBirds = Array.isArray(rt.birds) ? rt.birds.filter((b) => b.state !== 'flee') : [];
    const birdScore = (loss.birds || 0) + liveBirds.length * 0.44 + (rt.killedByBirds || 0) * 0.35;
    if (birdScore >= 0.14 && ((up.birdDefense || 0) < 4 || (up.camera || 0) < 2)) {
      const uncoveredBird = liveBirds.some((b) => !bestDefenseForBird(up.birdDefense || 0, b.type))
        || crop.birds.some((sp) => !bestDefenseForBird(up.birdDefense || 0, sp));
      if ((up.birdDefense || 0) === 0) {
        candidates.push({
          fieldIdx: idx,
          trackId: 'birdDefense',
          cause: 'birds',
          score: birdScore,
          text: tr(
            `Gli uccelli ti stanno costando più raccolto sul Campo ${fn}: compra lo Spaventapasseri nel Negozio!`,
            `Birds are costing you the most harvest on Field ${fn} — buy a Scarecrow in the Shop!`,
          ),
        });
      } else if (uncoveredBird && (up.birdDefense || 0) < 4) {
        candidates.push({
          fieldIdx: idx,
          trackId: 'birdDefense',
          cause: 'birds',
          score: birdScore,
          text: tr(
            `Gli uccelli sul Campo ${fn} superano la tua difesa: potenzia Difesa uccelli (Suono/Laser/Drone)!`,
            `Birds on Field ${fn} bypass your current gear — upgrade Bird Defense (Sound/Laser/Drone)!`,
          ),
        });
      } else if ((up.camera || 0) < 2 || !f.birdModel?.trained) {
        candidates.push({
          fieldIdx: idx,
          trackId: 'camera',
          cause: 'birds',
          score: birdScore,
          text: tr(
            `Scacciare uccelli a mano ti costa tempo sul Campo ${fn}: potenzia Fotocamera & Rilevatore IA!`,
            `Manual bird chasing is costing Field ${fn} — upgrade Bird Camera & AI Detector!`,
          ),
        });
      }
    }

    // 3. Fungus
    const fungScore = (loss.fungus || 0)
      + (rt.fungus && !rt.fungusPending ? 0.45 + (rt.fungus.severity || 0.25) * 0.35 : 0)
      + (rt.killedByFungus || 0) * 0.35;
    if (fungScore >= 0.14 && ((up.fungusLab || 0) < 2 || (up.fungicide || 0) < crop.fungusStrains - 1)) {
      if ((up.fungicide || 0) < crop.fungusStrains - 1) {
        candidates.push({
          fieldIdx: idx,
          trackId: 'fungicide',
          cause: 'fungus',
          score: fungScore,
          text: tr(
            `I funghi ti stanno costando più raccolto sul Campo ${fn}: compra il nuovo Fungicida nel Negozio!`,
            `Fungus is costing you the most harvest on Field ${fn} — buy the new Fungicide in the Shop!`,
          ),
        });
      } else {
        candidates.push({
          fieldIdx: idx,
          trackId: 'fungusLab',
          cause: 'fungus',
          score: fungScore,
          text: tr(
            `I funghi riducono il raccolto sul Campo ${fn}: potenzia Spettrometro / Robot fungicida IA!`,
            `Fungus is hurting Field ${fn} the most — upgrade Spectrometer / Auto-Fungicide Rover!`,
          ),
        });
      }
    }

    // 4. Dryness / Irrigation / Slow Soil Sensors
    const dryScore = (loss.dry || 0)
      + (rt.dryAlert && !rt.dryPending ? 0.42 + (rt.dryUrgency || 0.25) * 0.35 : 0)
      + (rt.sickenedByWater || 0) * 0.25;
    if (dryScore >= 0.14 && ((up.irrigation || 0) < 2 || (up.soilProbe || 0) === 0)) {
      if ((up.soilProbe || 0) === 0 && ((rt.sickenedByWater || 0) > 0 || (up.irrigation || 0) >= 1)) {
        candidates.push({
          fieldIdx: idx,
          trackId: 'soilProbe',
          cause: 'dry',
          score: dryScore,
          text: tr(
            `Sensori lenti o troppa acqua sul Campo ${fn}: compra i Sensori digitali rapidi nel Negozio!`,
            `Slow soil sensors or overspray are costing Field ${fn} — buy Fast Digital Sensors!`,
          ),
        });
      } else if ((up.irrigation || 0) < 2) {
        candidates.push({
          fieldIdx: idx,
          trackId: 'irrigation',
          cause: 'dry',
          score: dryScore,
          text: tr(
            `La siccità ti sta costando più raccolto sul Campo ${fn}: potenzia l'Irrigazione nel Negozio!`,
            `Dryness is costing you the most harvest on Field ${fn} — upgrade Irrigation in the Shop!`,
          ),
        });
      }
    }

    // 5. Nutrients / Fertilizer
    const nutScore = (loss.nut || 0)
      + (rt.nutAlert && !rt.nutPending ? 0.40 + (rt.nutUrgency || 0.25) * 0.32 : 0)
      + (rt.sickenedByFert || 0) * 0.25;
    if (nutScore >= 0.14 && (up.fertilizer || 0) < 2) {
      candidates.push({
        fieldIdx: idx,
        trackId: 'fertilizer',
        cause: 'nut',
        score: nutScore,
        text: tr(
          `La carenza di nutrienti ti costa raccolto sul Campo ${fn}: potenzia lo Spandiconcime!`,
          `Nutrient loss is costing Field ${fn} the most — upgrade Fertilizer in the Shop!`,
        ),
      });
    }
  });

  const filtered = candidates.filter((c) => !dismissed.has(`${c.fieldIdx}:${c.trackId}`));
  filtered.sort((a, b) => b.score - a.score);
  return filtered[0] || null;
}

export class FarmGame {
  constructor(root, app) {
    this.root = root;
    this.app = app;
    this.active = false;
    this.selectedField = 0;
    this.infoTabOpen = false;

    this.phase = 'prep';
    this.winterDoneForSeason = 0;
    this.winterSpeedBonus = 0;
    this.turbo = false;

    this.seasonElapsed = 0;
    this.seasonTotal = 80;
    this.seasonEnded = false;
    this.pendingNextYear = false;
    this.runtime = null;
    this.farmer = null;
    this.dismissedTips = new Set();
    this.pendingEmail = null;
    this.emailCooldown = 12;
    this.usedEmails = new Set();

    this.hitBoxes = [];
    this.raf = 0;
    this.lastTs = 0;
    this.stopSubModal = null;
    this._statusSig = '';
    this._infoSig = '';
    this._tipSig = '';

    this.el = {
      statusBar: root.querySelector('#fm-statusbar'),
      canvas: root.querySelector('#fm-canvas'),
      infoTab: root.querySelector('#fm-info-tab'),
      tipBar: root.querySelector('#fm-tip-bar'),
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
    this._tipSig = '';
    if (this.phase === 'prep') {
      if (this.winterDoneForSeason !== this.farm.season) {
        this.renderUI();
        if (this.el.overlay.hidden) this.openWinterBriefing();
      } else {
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
    this._tipSig = '';
    this.renderUI();
  }

  isPopupOpen() {
    return Boolean(this.app.overlayOpen?.() || (this.el.overlay && !this.el.overlay.hidden));
  }

  getTimeScale() {
    if (this.isPopupOpen()) return 0.5;
    return this.turbo ? 1.85 : 1.0;
  }

  reset() {
    this.hide();
    this.selectedField = 0;
    this.infoTabOpen = false;
    this.phase = 'prep';
    this.winterDoneForSeason = 0;
    this.winterSpeedBonus = 0;
    this.winterResumeState = null;
    this.overlayKind = null;
    this.turbo = false;
    this.seasonElapsed = 0;
    this.seasonEnded = false;
    this.pendingNextYear = false;
    this.runtime = null;
    this.farmer = null;
    this.dismissedTips.clear();
    this.usedEmails.clear();
    this.emailCooldown = 12;
    this.pendingEmail = null;
    this.sceneTime = 0;
    this._statusSig = '';
    this._infoSig = '';
    this._tipSig = '';
    if (this.el.overlay) this.el.overlay.hidden = true;
    if (this.el.infoTab) this.el.infoTab.hidden = true;
    if (this.el.tipBar) this.el.tipBar.hidden = true;
    this.renderUI();
    if (this.el.canvas) {
      this.hitBoxes = drawFarmsteadScene(this.el.canvas, this.viewSnapshot(), 0);
    }
  }

  startLoop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.lastTs = performance.now();
    if (typeof this.sceneTime !== 'number') this.sceneTime = 0;
    const tick = (now) => {
      if (!this.active) return;
      const dt = Math.min(0.1, Math.max(0, (now - this.lastTs) / 1000));
      this.lastTs = now;
      // Time keeps passing at half speed (0.5x) whenever a popup/window is open during the growing season!
      const popupOpen = this.isPopupOpen();
      const scale = this.getTimeScale();
      this.sceneTime += dt * (popupOpen ? 0.5 : 1.0);
      if (this.phase === 'growing' && !this.seasonEnded) {
        this.stepGrowing(dt * scale);
      }
      if (!popupOpen) {
        if (this.pendingNextYear) {
          this.pendingNextYear = false;
          this.finishSeasonYear();
        } else if (this.phase === 'prep') {
          if (this.winterDoneForSeason !== this.farm.season) {
            this.openWinterBriefing();
          } else {
            this.startSeason();
          }
        }
      }
      this.hitBoxes = drawFarmsteadScene(this.el.canvas, this.viewSnapshot(), this.sceneTime);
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
      profile: this.app.getState()?.profile || null,
      selectedField: this.selectedField,
      pendingEmail: this.phase === 'growing' && !this.seasonEnded ? this.pendingEmail : null,
    };
  }

  // ------------------------------------------------------------------ Winter PC Curve Fitting -> Direct Season Start!
  openWinterBriefing() {
    if (this.stopSubModal) this.stopSubModal();
    this.phase = 'prep';
    this.pendingEmail = null;
    this.overlayKind = 'winter';
    this.renderStatusBar();
    const resume = this.winterResumeState?.seasonNo === this.farm.season ? this.winterResumeState : null;
    this.stopSubModal = openWinterAnalytics(this.el.overlay, {
      seasonNo: this.farm.season,
      getProfile: () => this.app.getState()?.profile || null,
      initialState: resume,
      onProgress: (st) => { this.winterResumeState = st; },
      onEarn: (c) => { if (c > 0) this.app.earn({ coins: c }); },
      onDone: ({ speedBonus }) => {
        this.stopSubModal = null;
        this.overlayKind = null;
        this.winterResumeState = null;
        this.winterDoneForSeason = this.farm.season;
        this.winterSpeedBonus = speedBonus || 0;
        this.startSeason();
      },
    });
  }

  // ------------------------------------------------------------------ Growing Season Initialization
  makeFieldRuntime(f, idx) {
    const autoSeed = f.upgrades.seeder >= 2;
    const crop = CROP_BY_ID[f.cropId] || CROP_BY_ID.wheat;
    return {
      cropId: f.cropId || 'wheat',
      planted: Array(PLANT_SPOTS).fill(autoSeed),
      queuedSpots: Array(PLANT_SPOTS).fill(false),
      spotGrowth: Array(PLANT_SPOTS).fill(0),
      spotState: Array(PLANT_SPOTS).fill('ok'), // 'ok' | 'waterlogged' | 'burned' | 'dead'
      spotFx: Array(PLANT_SPOTS).fill(null),
      seededFrac: autoSeed ? 1 : 0,
      seedingAnim: 0,
      stress: 0, // Accumulated stress mapped through diminishing-loss healthFromStress(stress)!
      lossByCause: { seeding: 0, birds: 0, fungus: 0, dry: 0, nut: 0 },
      growth: 0,
      health: 1.0,
      ruined: false,
      harvestReady: false,
      autumnReady: false,
      harvestingNow: false,
      harvested: false,
      birds: [],
      birdUrgency: 0,
      nextBirdIn: 7.5 + idx * 2.5,
      birdSeq: 1,
      manualBirdChases: 0,
      stressorCooldown: 0,
      fungus: null,
      fungusPending: false,
      fungusSpawned: 0,
      fungusThresholds: crop.soilComplexity >= 3
        ? [0.28 + (idx % 2) * 0.03, 0.54 + (idx % 2) * 0.03, 0.78]
        : [0.32 + (idx % 2) * 0.04, 0.70 + (idx % 2) * 0.03],
      dryAlert: false,
      dryPending: false,
      dryUrgency: 0,
      drySpotScale: 1,
      autoDry: null,
      dryWavesDone: 0,
      dryThresholds: [0.15 + (idx % 2) * 0.04, 0.54 + (idx % 2) * 0.04],
      nutAlert: false,
      nutPending: false,
      nutUrgency: 0,
      nutSpotScale: 1,
      autoNut: null,
      nutWavesDone: 0,
      nutThresholds: crop.soilComplexity >= 2 ? [0.24 + (idx % 2) * 0.04, 0.64 + (idx % 2) * 0.04] : [],
      waterFx: 0,
      fertFx: 0,
      fungusFx: 0,
      activeFx: null,
      killedByBirds: 0,
      killedByFungus: 0,
      sickenedCount: 0,
      sickenedByWater: 0,
      sickenedByFert: 0,
      diag: autoSeed
        ? tr('Robot seminatore IA: tutte le 16 piante seminate a t=0!', 'Auto-Seeder Robot: all 16 plants sown at t=0!')
        : f.upgrades.seeder === 1
          ? tr('La stagione è iniziata! Premi "Avvia trattore" per seminare tutte le file!', 'Season started! Tap "Run Tractor" to sow every plant row!')
          : tr('La stagione scorre! Semina le piante (0/16) o compra i potenziamenti Semina!', 'Season started! Sow plants (0/16) or buy Seeding upgrades in the Shop!'),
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
    this.seasonTotal = Math.max(42, Math.round(seasonDurationSec(this.farm, this.winterSpeedBonus)));
    this.emailCooldown = 12;
    this.pendingEmail = null;
    this.dismissedTips.clear();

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
      tip: null,
      tipCooldown: 7.0,
    };

    this.runtime = this.farm.fields.map((f, idx) => (f.owned ? this.makeFieldRuntime(f, idx) : null));
    this._statusSig = '';
    this._infoSig = '';
    this._tipSig = '';
    this.renderUI();
  }

  // ------------------------------------------------------------------ Loss-Driven Bottom Farmer Hint Bar (toggleable in Settings!)
  tipsEnabled() {
    return this.app.getState()?.farmTips !== false;
  }

  maybeTriggerFarmerTip(preferredTrackId = null) {
    if (!this.farmer) return;
    if (!this.tipsEnabled()) {
      if (this.farmer.tip) {
        this.farmer.tip = null;
        this.renderTipBar();
      }
      return;
    }
    if (this.farmer.tip && this.farmer.tip.ttl > 0) return;
    if (!this.runtime) return;

    const best = selectLossDrivenFarmerTip(this.farm.fields, this.runtime, this.dismissedTips);
    if (!best) return;
    if (preferredTrackId && best.trackId !== preferredTrackId && best.score < 0.25) return;

    this.farmer.tip = { ...best, ttl: 10.5 };
    this.farmer.tipCooldown = 18.0;
    this.renderTipBar();
  }

  dismissFarmerTip() {
    if (this.farmer?.tip) {
      const key = `${this.farmer.tip.fieldIdx}:${this.farmer.tip.trackId}`;
      this.dismissedTips.add(key);
      this.farmer.tip = null;
      this.farmer.tipCooldown = 20.0;
    }
    this.renderTipBar();
  }

  renderTipBar() {
    const bar = this.el.tipBar;
    if (!bar) return;
    const tip = (this.phase === 'growing' && this.tipsEnabled() && this.farmer?.tip && this.farmer.tip.ttl > 0)
      ? this.farmer.tip
      : null;

    if (!tip) {
      bar.hidden = true;
      this._tipSig = '';
      return;
    }

    const prof = this.app.getState()?.profile;
    const sig = `${tip.fieldIdx}|${tip.trackId}|${tip.text}|${prof?.quizDone}|${prof?.hair}|${prof?.hat}|${prof?.outfit}|${prof?.gadget}|${isEn()}`;
    bar.hidden = false;
    if (this._tipSig === sig) return;
    this._tipSig = sig;

    bar.innerHTML =
      '<canvas class="fm-tip-avatar" id="fm-tip-av" width="28" height="28"></canvas>' +
      `<div class="fm-tip-txt">${tip.text}</div>` +
      `<button type="button" class="btn olive rl-mini fm-tip-shop" id="fm-tip-shop">${tr('Negozio', 'Shop')}</button>` +
      `<button type="button" class="fm-tip-close" id="fm-tip-close" aria-label="${tr('Chiudi consiglio', 'Dismiss hint')}">✕</button>`;

    const av = bar.querySelector('#fm-tip-av');
    if (av) drawFarmerAvatarCanvas(av, prof, { forceRevealed: !!prof?.quizDone });

    bar.querySelector('#fm-tip-shop')?.addEventListener('click', () => {
      const fIdx = tip.fieldIdx ?? this.selectedField;
      const trkId = tip.trackId || null;
      this.dismissFarmerTip();
      this.openShop(fIdx, trkId);
    });
    bar.querySelector('#fm-tip-close')?.addEventListener('click', () => {
      this.dismissFarmerTip();
    });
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
    this.farmer.busyFlash = 1.3;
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
      wps.push({ nx: 0.50, ny: this.farmer.ny });
      wps.push({ nx: 0.50, ny: dest.ny });
    }
    wps.push(dest);
    for (const [eu, ev] of extraUVs) {
      wps.push(this.fieldNorm(toFieldIdx, eu, ev));
    }
    return wps;
  }

  assignFarmerJob({ type, fieldIdx, u, v, workSec, extraUVs = [], faceTargetNx = null, statusText = '', onComplete = null }) {
    if (!this.farmer) return false;
    const route = this.buildFarmerRoute(fieldIdx, u, v, extraUVs);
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
      workSpeed: FARMER_SPEED,
      faceTargetNx,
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
        workSec: 0.16,
        statusText: tr(`Semina (${rem})`, `Sowing (${rem})`),
        onComplete: () => {
          if (!rt.ruined && !rt.harvested) {
            rt.queuedSpots[next.spot] = false;
            rt.planted[next.spot] = true;
            const plantedCount = rt.planted.filter(Boolean).length;
            rt.seededFrac = plantedCount / PLANT_SPOTS;
            if (plantedCount >= PLANT_SPOTS) {
              rt.seededFrac = 1;
              rt.diag = tr('Semina a mano completata! Le piante stanno crescendo.', 'Hand-sowing complete! Crops are growing.');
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

    // Step bottom-of-screen loss-driven farmer hint bar!
    if (!this.tipsEnabled()) {
      if (fm.tip) {
        fm.tip = null;
        this.renderTipBar();
      }
    } else if (fm.tip) {
      fm.tip.ttl -= dt;
      if (fm.tip.ttl <= 0) {
        fm.tip = null;
        this.renderTipBar();
      }
    } else {
      fm.tipCooldown = (fm.tipCooldown ?? 14) - dt;
      if (fm.tipCooldown <= 0) {
        this.maybeTriggerFarmerTip();
        if (!fm.tip) fm.tipCooldown = 10;
      }
    }

    if (!fm.job && fm.sowQueue.length > 0) {
      this.startNextQueuedSow();
    }
    if (!fm.job) {
      fm.moving = false;
      return;
    }

    // Phase 1: Sprinting to the target spot / field corner BEFORE workSec starts!
    if (!fm.job.arrived) {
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

      fm.job.arrived = true;
      fm.fieldIdx = fm.job.fieldIdx;
      if (fm.job.workWps && fm.job.workWps.length > 0) {
        // Pace the field-walk speed across all rows so the farmer walks continuously for the entire workTotal buff!
        let pathLen = 0;
        let px0 = fm.nx, py0 = fm.ny;
        for (const w of fm.job.workWps) {
          pathLen += Math.hypot(w.nx - px0, w.ny - py0);
          px0 = w.nx; py0 = w.ny;
        }
        fm.job.workSpeed = Math.max(0.05, pathLen / Math.max(0.35, fm.job.workTotal));
        fm.waypoints = fm.job.workWps.slice();
        fm.job.workWps = [];
        fm.moving = true;
      } else {
        fm.moving = false;
        if (typeof fm.job.faceTargetNx === 'number') {
          fm.dir = fm.job.faceTargetNx >= fm.nx ? 1 : -1;
        }
      }
    }

    // Phase 2: Performing the task! If workWps were loaded (water / spray / fert), walk across the field WHILE workLeft ticks down!
    if (fm.waypoints.length > 0) {
      const spd = fm.job.workSpeed || FARMER_SPEED;
      let remMove = dt * spd;
      while (remMove > 0 && fm.waypoints.length > 0) {
        const wp = fm.waypoints[0];
        const dx = wp.nx - fm.nx, dy = wp.ny - fm.ny;
        const dist = Math.hypot(dx, dy);
        if (dist > remMove) {
          fm.nx += (dx / dist) * remMove;
          fm.ny += (dy / dist) * remMove;
          if (Math.abs(dx) > 0.001) fm.dir = dx >= 0 ? 1 : -1;
          remMove = 0;
          fm.moving = true;
        } else {
          fm.nx = wp.nx;
          fm.ny = wp.ny;
          remMove -= dist;
          fm.waypoints.shift();
        }
      }
      if (fm.waypoints.length === 0) fm.moving = false;
    } else {
      fm.moving = false;
      if (typeof fm.job.faceTargetNx === 'number') {
        fm.dir = fm.job.faceTargetNx >= fm.nx ? 1 : -1;
      }
    }

    fm.job.workLeft = Math.max(0, fm.job.workLeft - dt);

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

  // Kills a single plant with animation, adding stress along our diminishing-loss curve (never wipes out the last 7 live plants!)
  killPlantSpot(rt, spotIdx, kind = 'bird-kill') {
    if (!rt || spotIdx < 0 || spotIdx >= PLANT_SPOTS) return false;
    if (!rt.planted[spotIdx] || rt.spotState[spotIdx] === 'dead') return false;
    const liveCount = this.findLiveSpots(rt).length;
    const plantedCount = rt.planted.filter(Boolean).length;
    if (!rt.lossByCause) rt.lossByCause = { seeding: 0, birds: 0, fungus: 0, dry: 0, nut: 0 };
    if (plantedCount >= 8 && liveCount <= 7) {
      // Cushion: don't kill the remaining plants, just add gentle stress so yield slows down smoothly!
      rt.stress += 0.14;
      if (kind === 'bird-kill') rt.lossByCause.birds += 0.14;
      else rt.lossByCause.fungus += 0.14;
      return false;
    }
    rt.spotState[spotIdx] = 'dead';
    rt.spotFx[spotIdx] = { kind, ttl: 1.4, maxTtl: 1.4 };
    rt.stress += 0.18;
    if (kind === 'bird-kill') {
      rt.killedByBirds += 1;
      rt.lossByCause.birds += 0.25;
    } else {
      rt.killedByFungus += 1;
      rt.lossByCause.fungus += 0.25;
    }
    return true;
  }

  sickenPlantSpots(rt, count, stateKind, preferFn = null) {
    if (!rt || count <= 0) return 0;
    const healthy = this.findLiveSpots(rt, (k) => rt.spotState[k] === 'ok');
    if (!healthy.length) return 0;
    if (!rt.lossByCause) rt.lossByCause = { seeding: 0, birds: 0, fungus: 0, dry: 0, nut: 0 };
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
      if (stateKind === 'waterlogged') {
        rt.sickenedByWater = (rt.sickenedByWater || 0) + 1;
        rt.lossByCause.dry += 0.15;
      } else {
        rt.sickenedByFert = (rt.sickenedByFert || 0) + 1;
        rt.lossByCause.nut += 0.15;
      }
      hit += 1;
    }
    return hit;
  }

  updateFieldSummaryStats(rt) {
    let growthSum = 0;
    let aliveOrUnplanted = 0;
    for (let k = 0; k < PLANT_SPOTS; k++) {
      if (rt.spotState[k] !== 'dead') {
        aliveOrUnplanted += 1;
        if (rt.planted[k]) growthSum += rt.spotGrowth[k];
      }
    }
    rt.growth = aliveOrUnplanted > 0 ? growthSum / PLANT_SPOTS : 0;
    rt.health = rt.ruined ? 0 : healthFromStress(rt.stress);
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
        this.pendingEmail = { email: pick, ttl: 26 };
      }
    }

    // Step each owned field simultaneously!
    this.farm.fields.forEach((f, idx) => {
      const rt = this.runtime?.[idx];
      if (!f.owned || !rt) return;
      const crop = CROP_BY_ID[rt.cropId || f.cropId] || CROP_BY_ID.wheat;
      const up = f.upgrades;
      if (!rt.lossByCause) rt.lossByCause = { seeding: 0, birds: 0, fungus: 0, dry: 0, nut: 0 };

      for (let k = 0; k < PLANT_SPOTS; k++) {
        if (rt.spotFx[k]) {
          rt.spotFx[k].ttl -= dt;
          if (rt.spotFx[k].ttl <= 0) rt.spotFx[k] = null;
        }
      }
      if (rt.waterFx > 0) rt.waterFx = Math.max(0, rt.waterFx - dt);
      if (rt.fertFx > 0) rt.fertFx = Math.max(0, rt.fertFx - dt);
      if (rt.fungusFx > 0) rt.fungusFx = Math.max(0, rt.fungusFx - dt);
      if (rt.activeFx) {
        rt.activeFx.ttl -= dt;
        if (rt.activeFx.ttl <= 0) rt.activeFx = null;
      }

      // Row-by-row boustrophedon Seeder Tractor sweep: plants each of the 16 spots right as the tractor passes over it!
      if (rt.seedingAnim > 0) {
        const prevSeeded = rt.seededFrac;
        rt.seedingAnim = Math.max(0, rt.seedingAnim - dt * 0.35);
        if (up.seeder >= 1) {
          const tp = tractorSeedPose(rt.seedingAnim);
          for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
              const spotIdx = r * 4 + c;
              const spotU = 0.16 + (c / 3) * 0.68;
              const passed = (r < tp.row) || (r === tp.row && (tp.even ? tp.u >= spotU - 0.01 : tp.u <= spotU + 0.01));
              if (passed) {
                rt.planted[spotIdx] = true;
                rt.queuedSpots[spotIdx] = false;
              }
            }
          }
          rt.seededFrac = rt.planted.filter(Boolean).length / PLANT_SPOTS;
        }
        if (prevSeeded < 1 && rt.seedingAnim <= 0) {
          rt.seededFrac = 1;
          rt.planted.fill(true);
          rt.queuedSpots.fill(false);
          rt.diag = tr('Trattore: tutte le 16 piante seminate fila per fila!', 'Tractor: all 16 plants sown row by row!');
          this.renderDock();
        }
      }

      if (rt.harvested || rt.ruined || rt.harvestingNow) return;

      const plantedCount = rt.planted.filter(Boolean).length;

      // ---- 0. Slow-Sowing Stress: unsown spots accumulate gentle stress -> first few % drop fast, then slow down!
      if (!rt.harvestReady && rt.seededFrac < 1) {
        const sLoss = dt * 0.032 * (1 - rt.seededFrac);
        rt.stress += sLoss;
        rt.lossByCause.seeding += sLoss;
      }

      // ---- 1. Birds: visibly fly onto the field -> get treated ('deterred') if automated, or land & peck -> flee!
      for (const b of rt.birds) {
        b.age += dt;
        if (b.state === 'fly') {
          if (typeof b.startU === 'number' && typeof b.destU === 'number') {
            const p = Math.min(1, b.age / 1.35);
            const ease = 1 - (1 - p) * (1 - p);
            b.u = b.startU + (b.destU - b.startU) * ease;
            b.v = b.startV + (b.destV - b.startV) * ease;
          }
          // Once the bird has visibly flown over the field (~1.05s), fire any sky-capable automated defense!
          if (!b.skyChecked && b.age >= 1.05) {
            b.skyChecked = true;
            this.tryAutoBirdDefense(f, rt, b, 'sky');
          }
          if (b.state === 'fly' && b.age >= 1.48) {
            b.state = 'peck';
            b.peckAge = 0;
            b.peckTimer = 6.2;
            b.killsDone = 0;
          }
        } else if (b.state === 'peck' && !rt.harvestReady) {
          b.peckAge = (b.peckAge || 0) + dt;
          // Let earth-only AI models visibly observe the landed bird pecking for ~0.75s before firing!
          const autoEarthReady = up.birdDefense >= 1 && (up.birdDefense >= 4 || (up.camera >= 2 && f.birdModel?.trained && f.birdModel?.hasEarth));
          if (!b.earthChecked && b.peckAge >= 0.75) {
            b.earthChecked = true;
            this.tryAutoBirdDefense(f, rt, b, 'earth');
          }
          if (b.state === 'peck') {
            if (!autoEarthReady || b.earthChecked) {
              const bLoss = dt * (b.beingShooed ? 0.085 : 0.040);
              rt.stress += bLoss;
              rt.lossByCause.birds += bLoss;
            }
            if (typeof b.targetSpot !== 'number' || !rt.planted[b.targetSpot] || rt.spotState[b.targetSpot] === 'dead') {
              const live = this.findLiveSpots(rt);
              b.targetSpot = live.length ? live[Math.floor(Math.random() * live.length)] : null;
            }
            if (typeof b.targetSpot === 'number') {
              const sc = spotCoords(b.targetSpot);
              b.u += (sc.u - b.u) * Math.min(1, dt * 3.0);
              b.v += (sc.v - b.v) * Math.min(1, dt * 3.0);
              if (!b.beingShooed) {
                b.peckTimer = (b.peckTimer ?? 6.2) - dt;
                if (b.peckTimer <= 0) {
                  const killed = this.killPlantSpot(rt, b.targetSpot, 'bird-kill');
                  b.killsDone = (b.killsDone || 0) + 1;
                  if (killed) {
                    rt.diag = tr(
                      'Un uccello ha beccato una pianta (-1)! Toccalo o compra Difese anti-uccelli!',
                      'A bird killed a plant (-1)! Tap it or buy Bird Defenses in the Shop!',
                    );
                  }
                  if (b.killsDone >= 2) {
                    b.state = 'flee';
                    b.fleeVx = b.u < 0.5 ? -0.30 : 0.30;
                  } else {
                    const remaining = this.findLiveSpots(rt);
                    b.targetSpot = remaining.length ? remaining[Math.floor(Math.random() * remaining.length)] : null;
                    b.peckTimer = 6.5 + rt.killedByBirds * 2.0;
                  }
                  this.renderDock();
                }
              }
            }
          }
        } else if (b.state === 'deterred') {
          // Visible deterrent treatment reaction (~0.95s: startled flutter + beam/sound/scarecrow/drone FX) before fleeing!
          b.deterTtl = (b.deterTtl ?? 0.95) - dt;
          b.v -= dt * 0.07;
          if (rt.activeFx) {
            rt.activeFx.targetU = b.u;
            rt.activeFx.targetV = b.v;
          }
          if (b.deterTtl <= 0) {
            b.state = 'flee';
          }
        } else if (b.state === 'flee') {
          b.u += (b.fleeVx || 0) * dt;
          b.v -= dt * 0.72;
        }
      }
      rt.birds = rt.birds.filter((b) => !(b.state === 'flee' && (b.v < -0.22 || b.u < -0.25 || b.u > 1.25)) && b.age < 24);

      const liveBirds = rt.birds.filter((b) => b.state === 'fly' || b.state === 'peck');
      rt.birdUrgency = liveBirds.length > 0
        ? Math.min(1, Math.max(0.22, (rt.birdUrgency || 0.22) + dt * 0.055 * liveBirds.length))
        : 0;

      // ---- 2. Field-Wide Fungus Warning (visibly commences -> either automated rover sprays & dissolves it, or awaits player!)
      if (rt.fungus) {
        if (rt.fungus.autoStage === 'onset') {
          rt.fungus.autoTimer -= dt;
          const p = 1 - Math.max(0, rt.fungus.autoTimer) / Math.max(0.1, rt.fungus.autoDur || 1.4);
          rt.fungus.spotScale = 0.42 + 0.58 * p;
          if (rt.fungus.autoTimer <= 0) {
            rt.fungus.autoStage = 'treating';
            rt.fungus.autoDur = 2.3;
            rt.fungus.autoTimer = 2.3;
            rt.fungusFx = 2.4;
            if (rt.fungus.hasAllChems !== false) {
              rt.diag = tr('Robot fungicida IA in azione: macchie viola neutralizzate!', 'Auto-Fungicide Rover spraying: neutralizing purple fungus!');
            } else {
              rt.stress += 0.22;
              rt.lossByCause.fungus += 0.22;
              rt.diag = tr('Robot fungicida IA attivo, ma compra anche il Fungicida Viola/Smeraldo!', 'Auto-Fungicide Rover active, but buy Violet/Emerald Fungicide for 100%!');
            }
            this.renderDock();
          }
        } else if (rt.fungus.autoStage === 'treating') {
          rt.fungus.autoTimer -= dt;
          rt.fungus.spotScale = Math.max(0, rt.fungus.autoTimer / Math.max(0.1, rt.fungus.autoDur || 2.3));
          if (rt.fungus.autoTimer <= 0) {
            rt.fungus = null;
            if (crop.soilComplexity === 1) rt.stressorCooldown = 3.0;
            this.renderDock();
          }
        } else {
          rt.fungus.spotScale = 1;
          rt.fungus.severity = Math.min(1, rt.fungus.severity + dt * 0.024);
          if (!rt.harvestReady && !rt.fungusPending) {
            const fLoss = dt * 0.044;
            rt.stress += fLoss;
            rt.lossByCause.fungus += fLoss;
            rt.fungus.killTimer = (rt.fungus.killTimer ?? 9.5) - dt;
            if (rt.fungus.killTimer <= 0) {
              rt.fungus.killTimer = 10.5;
              const live = this.findLiveSpots(rt);
              if (live.length > 0) {
                const pick = live[Math.floor(Math.random() * live.length)];
                if (this.killPlantSpot(rt, pick, 'fungus-kill')) {
                  rt.diag = tr(
                    'Il fungo ha fatto morire una pianta (-1)! Tocca il segnale FUNGO! sopra il campo!',
                    'Fungus killed a plant (-1)! Tap the big FUNGUS! warning sign above the field!',
                  );
                  this.renderDock();
                }
              }
            }
          }
        }
      }

      // ---- 3. Field-Wide Dryness & Nutrient Warnings (visibly commence -> visibly shut down by sprinklers / rover!)
      if (rt.dryAlert) {
        if (rt.autoDry) {
          rt.autoDry.timer -= dt;
          if (rt.autoDry.stage === 'onset') {
            const p = 1 - Math.max(0, rt.autoDry.timer) / Math.max(0.1, rt.autoDry.dur || 1.4);
            rt.drySpotScale = 0.42 + 0.58 * p;
            if (rt.autoDry.timer <= 0) {
              rt.autoDry = { stage: 'treating', timer: 2.3, dur: 2.3 };
              rt.waterFx = 2.5;
              rt.diag = tr('Irrigazione IA autonoma: zampilli attivi, terreno idratato!', 'Auto-Drip AI sprinklers active: quenching dry patches!');
              this.renderDock();
            }
          } else {
            rt.drySpotScale = Math.max(0, rt.autoDry.timer / Math.max(0.1, rt.autoDry.dur || 2.3));
            if (rt.autoDry.timer <= 0) {
              rt.autoDry = null;
              rt.dryAlert = false;
              rt.dryUrgency = 0;
              rt.drySpotScale = 1;
              if (crop.soilComplexity === 1) rt.stressorCooldown = 3.0;
              this.renderDock();
            }
          }
        } else {
          rt.drySpotScale = 1;
          rt.dryUrgency = Math.min(1, Math.max(0.22, (rt.dryUrgency || 0.22) + dt * 0.040));
          if (!rt.harvestReady && !rt.dryPending) {
            const dLoss = dt * 0.038;
            rt.stress += dLoss;
            rt.lossByCause.dry += dLoss;
          }
        }
      } else {
        rt.dryUrgency = 0;
        rt.drySpotScale = 1;
      }

      if (rt.nutAlert) {
        if (rt.autoNut) {
          rt.autoNut.timer -= dt;
          if (rt.autoNut.stage === 'onset') {
            const p = 1 - Math.max(0, rt.autoNut.timer) / Math.max(0.1, rt.autoNut.dur || 1.4);
            rt.nutSpotScale = 0.42 + 0.58 * p;
            if (rt.autoNut.timer <= 0) {
              rt.autoNut = { stage: 'treating', timer: 2.3, dur: 2.3 };
              rt.fertFx = 2.5;
              rt.diag = tr('Fertirrigazione IA in azione: nutrienti dosati alla perfezione!', 'Auto-Fertilizer Rover active: restoring soil nutrients!');
              this.renderDock();
            }
          } else {
            rt.nutSpotScale = Math.max(0, rt.autoNut.timer / Math.max(0.1, rt.autoNut.dur || 2.3));
            if (rt.autoNut.timer <= 0) {
              rt.autoNut = null;
              rt.nutAlert = false;
              rt.nutUrgency = 0;
              rt.nutSpotScale = 1;
              this.renderDock();
            }
          }
        } else {
          rt.nutSpotScale = 1;
          rt.nutUrgency = Math.min(1, Math.max(0.22, (rt.nutUrgency || 0.22) + dt * 0.038));
          if (!rt.harvestReady && !rt.nutPending) {
            const nLoss = dt * 0.034;
            rt.stress += nLoss;
            rt.lossByCause.nut += nLoss;
          }
        }
      } else {
        rt.nutUrgency = 0;
        rt.nutSpotScale = 1;
      }

      if (rt.ruined || rt.harvestReady) {
        this.updateFieldSummaryStats(rt);
        return;
      }

      // ---- 4. Individual Plant Growth (harvest unlocks strictly at the very end of the season!)
      const activeDrySlow = (rt.dryAlert && !rt.autoDry) ? 0.88 : 1;
      const activeNutSlow = (rt.nutAlert && !rt.autoNut) ? 0.90 : 1;
      const activeFungSlow = (rt.fungus && !rt.fungus.autoStage) ? 0.86 : 1;
      const stressSlowdown = activeDrySlow * activeNutSlow * activeFungSlow;
      const growNeeded = Math.max(24, this.seasonTotal * 0.88);
      for (let k = 0; k < PLANT_SPOTS; k++) {
        if (!rt.planted[k] || rt.spotState[k] === 'dead') continue;
        const stateSpeed = rt.spotState[k] === 'ok' ? 1.0 : 0.85;
        rt.spotGrowth[k] = Math.min(1, rt.spotGrowth[k] + (dt / growNeeded) * stressSlowdown * stateSpeed);
      }
      this.updateFieldSummaryStats(rt);

      // While fewer than 3 plants are sown, advance any already-passed stressor windows so late sowing never dumps backlogged stressors!
      if (plantedCount < 3) {
        while (rt.dryWavesDone < rt.dryThresholds.length && seasonProg > rt.dryThresholds[rt.dryWavesDone] + 0.10) rt.dryWavesDone += 1;
        while (rt.nutWavesDone < rt.nutThresholds.length && seasonProg > rt.nutThresholds[rt.nutWavesDone] + 0.10) rt.nutWavesDone += 1;
        while (rt.fungusSpawned < rt.fungusThresholds.length && seasonProg > rt.fungusThresholds[rt.fungusSpawned] + 0.10) rt.fungusSpawned += 1;
        rt.nextBirdIn = Math.max(rt.nextBirdIn, 5.5);
      }

      // ---- 5. Stressor Director:
      // Soft Wheat (soilComplexity === 1): calm 1-at-a-time issues (never stressful overlaps!), while higher crops allow 2-3 at once!
      // Never spawn brand-new stressors in the final 10% of the season (seasonProg >= 0.90)!
      if (rt.stressorCooldown > 0) rt.stressorCooldown = Math.max(0, rt.stressorCooldown - dt);
      if (plantedCount >= 3 && !this.seasonEnded && seasonProg < 0.90) {
        const maxConcurrent = crop.soilComplexity === 1 ? 1 : (crop.soilComplexity === 2 ? 2 : 3);
        const countIssues = () =>
          (rt.birds.some((b) => b.state === 'fly' || b.state === 'peck') ? 1 : 0) +
          (rt.fungus ? 1 : 0) +
          (rt.dryAlert ? 1 : 0) +
          (rt.nutAlert ? 1 : 0);
        const canSpawnNext = () => countIssues() < maxConcurrent && (crop.soilComplexity >= 2 || (rt.stressorCooldown || 0) <= 0);

        if (!rt.dryAlert && canSpawnNext() && rt.dryWavesDone < rt.dryThresholds.length && seasonProg >= rt.dryThresholds[rt.dryWavesDone]) {
          rt.dryWavesDone += 1;
          rt.dryAlert = true;
          rt.dryPending = false;
          rt.dryUrgency = 0.32;
          if (up.irrigation >= 2) {
            rt.drySpotScale = 0.42;
            rt.autoDry = { stage: 'onset', timer: 1.4, dur: 1.4 };
            rt.diag = tr('Terreno secco rilevato! I sensori IA avviano l\'irrigazione…', 'Dryness commencing! AI sensors activating drip sprinklers…');
          } else {
            rt.drySpotScale = 1;
            rt.autoDry = null;
            rt.diag = tr('Allarme siccità! Tocca il grande segnale IRRIGA! sopra il campo.', 'Dryness warning! Tap the big WATER! sign above the field.');
          }
          this.renderDock();
        }

        if (!rt.nutAlert && canSpawnNext() && rt.nutWavesDone < rt.nutThresholds.length && seasonProg >= rt.nutThresholds[rt.nutWavesDone]) {
          rt.nutWavesDone += 1;
          rt.nutAlert = true;
          rt.nutPending = false;
          rt.nutUrgency = 0.32;
          if (up.fertilizer >= 2) {
            rt.nutSpotScale = 0.42;
            rt.autoNut = { stage: 'onset', timer: 1.4, dur: 1.4 };
            rt.diag = tr('Calo nutrienti rilevato! Il rover di fertirrigazione IA parte…', 'Low nutrients detected! AI Fertigation Rover deploying…');
          } else {
            rt.nutSpotScale = 1;
            rt.autoNut = null;
            rt.diag = tr('Carenza nutrienti! Tocca il segnale CONCIMA! sopra il campo.', 'Low nutrients! Tap the big FEED! sign above the field.');
          }
          this.renderDock();
        }

        if (!rt.fungus && canSpawnNext() && rt.fungusSpawned < rt.fungusThresholds.length && seasonProg >= rt.fungusThresholds[rt.fungusSpawned]) {
          rt.fungusSpawned += 1;
          const hasAllChems = (up.fungicide + 1) >= crop.fungusStrains;
          rt.fungus = {
            strains: crop.fungusStrains,
            severity: 0.34,
            killTimer: 9.5,
            seed: Math.floor(Math.random() * 9000) + 1,
            spotScale: up.fungusLab >= 2 ? 0.42 : 1,
            autoStage: up.fungusLab >= 2 ? 'onset' : null,
            autoTimer: up.fungusLab >= 2 ? 1.4 : 0,
            autoDur: 1.4,
            hasAllChems,
          };
          rt.fungusPending = false;
          if (up.fungusLab >= 2) {
            rt.diag = tr('Spore fungine rilevate! Il Robot Fungicida IA parte all\'attacco…', 'Fungus outbreak commencing! AI Fungicide Rover deploying…');
          } else {
            rt.diag = tr('Allarme funghi! Macchie viola nel campo: tocca il segnale FUNGO! in alto!', 'Fungus warning! Purple spots on the field — tap the big FUNGUS! sign above!');
          }
          this.renderDock();
        }

        // Birds: fly visibly in from above the field edge; on Soft Wheat they wait calmly until no other issue is active!
        const maxBirds = crop.birds.length >= 3 ? 2 : 1;
        const activeBirdCount = rt.birds.filter((b) => b.state === 'fly' || b.state === 'peck').length;
        rt.nextBirdIn -= dt;
        if (rt.nextBirdIn <= 0 && activeBirdCount < maxBirds && (activeBirdCount > 0 ? countIssues() <= maxConcurrent : canSpawnNext())) {
          rt.nextBirdIn = crop.soilComplexity === 1
            ? 14.5
            : Math.max(8.5, 13.5 - crop.birds.length * 1.1);
          const sp = crop.birds[Math.floor(Math.random() * crop.birds.length)];
          const live = this.findLiveSpots(rt);
          const pickSpot = live.length ? live[Math.floor(Math.random() * live.length)] : Math.floor(Math.random() * PLANT_SPOTS);
          const sc = spotCoords(pickSpot);
          const destU = clampVal(sc.u + (Math.random() - 0.5) * 0.14, 0.18, 0.82);
          const destV = clampVal(sc.v + (Math.random() - 0.5) * 0.12, 0.24, 0.78);
          const startU = destU < 0.5 ? Math.max(0.04, destU - 0.24) : Math.min(0.96, destU + 0.24);
          const startV = -0.10;
          const bird = {
            id: rt.birdSeq++,
            type: sp,
            u: startU,
            v: startV,
            startU,
            startV,
            destU,
            destV,
            targetSpot: pickSpot,
            peckTimer: 6.2,
            killsDone: 0,
            beingShooed: false,
            state: 'fly',
            skyChecked: false,
            earthChecked: false,
            age: 0,
            hp: sp === 'vip' ? 2 : 1,
          };
          rt.birds.push(bird);
          if (up.birdDefense === 0) {
            rt.diag = tr('Un uccello entra nel campo! Toccalo per scacciarlo o compra lo Spaventapasseri!', 'A bird is flying onto the field! Tap it to shoo it off or buy a Scarecrow!');
            if (!this.farmer?.tip && (this.farmer?.tipCooldown ?? 0) < 6) {
              this.maybeTriggerFarmerTip('birdDefense');
            }
          }
          this.renderDock();
        }
      }
    });

    // ---- 6. End of Season Calendar (Autumn arrives strictly when seasonElapsed >= seasonTotal!)
    if (!this.seasonEnded && this.seasonElapsed >= this.seasonTotal) {
      this.seasonEnded = true;
      this.seasonElapsed = this.seasonTotal;
      if (this.farmer) {
        this.farmer.sowQueue = [];
        this.farmer.job = null;
        this.farmer.waypoints = [];
        this.farmer.moving = false;
        this.farmer.tip = null;
      }
      if (this.overlayKind === 'soil' || this.overlayKind === 'fungus' || this.overlayKind === 'bird') {
        if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
        this.overlayKind = null;
        if (this.el.overlay) this.el.overlay.hidden = true;
      }

      let zeroFields = 0;
      let readyFields = 0;
      this.farm.fields.forEach((f, idx) => {
        const rt = this.runtime?.[idx];
        if (!f.owned || !rt || rt.harvested) return;
        rt.seedingAnim = 0;
        rt.queuedSpots.fill(false);
        rt.birds = [];
        rt.birdUrgency = 0;
        rt.fungus = null;
        rt.fungusPending = false;
        rt.fungusFx = 0;
        rt.dryAlert = false;
        rt.dryPending = false;
        rt.autoDry = null;
        rt.dryUrgency = 0;
        rt.nutAlert = false;
        rt.nutPending = false;
        rt.autoNut = null;
        rt.nutUrgency = 0;
        this.updateFieldSummaryStats(rt);

        const yInfo = this.computeFieldHarvestYield(f, rt);
        if (yInfo.rawCoins <= 0 || yInfo.yieldPct <= 0) {
          zeroFields += 1;
          rt.harvested = true;
          rt.harvestReady = false;
          rt.ruined = false;
          rt.health = 0;
          rt.diag = tr('Stagione finita senza semina utile: 0 raccolto!', 'Season ended without grown crops: 0 harvest!');
        } else {
          readyFields += 1;
          rt.harvestReady = true;
          rt.autumnReady = true;
          rt.harvestVariantIdx = pickNextHarvestVariantIdx(f.cropId, this.farm.season, idx, f.lastHarvestVariant);
          rt.diag = tr(
            `Autunno! Raccolto pronto (${yInfo.yieldPct}%): tocca il campo per raccogliere!`,
            `Autumn! Harvest ready (${yInfo.yieldPct}%) — tap the field to harvest!`,
          );
        }
      });

      this.renderTipBar();
      this.renderDock();
      if (zeroFields > 0 && readyFields === 0) {
        this.app.toast(
          tr('Stagione conclusa senza semina: 0 raccolto!', 'Season over without sowing: 0 harvest!'),
          2600,
        );
        this.checkAllFieldsHarvested();
      }
    }

    this.renderStatusBar();
    this.renderInfoTab();
  }

  deterBirdWithTool(rt, bird, tool, diagMsg = '') {
    if (!bird || bird.state === 'flee' || bird.state === 'deterred') return;
    bird.beingShooed = false;
    bird.state = 'deterred';
    bird.deterTool = tool || 'scarecrow';
    bird.deterTtl = 0.95;
    bird.deterMax = 0.95;
    bird.fleeVx = bird.u < 0.5 ? -0.34 : 0.34;
    rt.activeFx = {
      type: bird.deterTool,
      ttl: 1.2,
      maxTtl: 1.2,
      targetU: bird.u,
      targetV: bird.v,
    };
    if (!rt.birds.some((b) => b.state === 'fly' || b.state === 'peck')) {
      rt.birdUrgency = 0;
      const crop = CROP_BY_ID[rt.cropId] || CROP_BY_ID.wheat;
      if (crop.soilComplexity === 1) rt.stressorCooldown = 3.2;
    }
    if (diagMsg) rt.diag = diagMsg;
  }

  tryAutoBirdDefense(field, rt, bird, bg) {
    if (bird.state === 'flee' || bird.state === 'deterred') return;
    const up = field.upgrades;
    const bm = field.birdModel;
    const bInfo = BIRD_TYPES[bird.type];
    const bName = isEn() ? bInfo.nameEn : bInfo.name;

    if (up.birdDefense >= 4) {
      this.deterBirdWithTool(rt, bird, 'drone', tr(`Drone guardiano IA intercetta e scaccia ${bName}!`, `AI Guardian Drone intercepts & chases off ${bName}!`));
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
      this.deterBirdWithTool(rt, bird, tool, tr(`IA Uccelli → ${bName} dissuaso in automatico!`, `Bird AI → ${bName} deterred automatically!`));
    }
  }

  handleBirdTap(fieldIdx, birdId) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || rt.ruined || rt.harvested) return;
    const bird = rt.birds.find((b) => b.id === birdId && b.state !== 'flee' && b.state !== 'deterred');
    if (!bird || bird.beingShooed) return;

    const bg = bird.state === 'fly' ? 'sky' : 'earth';
    const pid = `${bird.type}_${bg}`;
    const wantsPhoto = f.upgrades.camera >= 1 && !f.photos.includes(pid);
    const machineTool = f.upgrades.birdDefense >= 1 ? bestDefenseForBird(f.upgrades.birdDefense, bird.type) : null;

    if (machineTool && !wantsPhoto) {
      // Manual trigger of Scarecrow / Sound / Laser: much faster than hand-chasing, only a tiny reaction nibble (automated AI loses 0)!
      rt.stress += 0.06;
      if (rt.lossByCause) rt.lossByCause.birds += 0.06;
      this.deterBirdWithTool(rt, bird, machineTool, tr('Difesa attivata contro l\'uccello!', 'Bird defense fired!'));
      this.renderInfoTab();
      this.renderDock();
      return;
    }

    if (this.farmer && this.farmer.job) {
      this.flashFarmerBusy();
      return;
    }

    // Make the bird stay on its target spot while the farmer walks right up beside it and waves both hands around!
    if (bird.state === 'fly') {
      bird.state = 'peck';
      bird.u = typeof bird.destU === 'number' ? bird.destU : bird.u;
      bird.v = typeof bird.destV === 'number' ? bird.destV : Math.max(0.24, bird.v);
    }
    bird.beingShooed = true;
    const standU = clampVal(bird.u + (bird.u > 0.5 ? -0.09 : 0.09), 0.10, 0.90);
    const standV = clampVal(bird.v + 0.02, 0.20, 0.84);
    const birdNorm = this.fieldNorm(fieldIdx, bird.u, bird.v);
    rt.diag = wantsPhoto
      ? tr('Il contadino corre a fotografare e scacciare l\'uccello…', 'Farmer running over to snap photo & shoo the bird…')
      : tr('Il contadino corre dall\'uccello e agita le braccia per scacciarlo…', 'Farmer walking up to wave hands & shoo the stubborn bird…');
    this.renderDock();

    this.assignFarmerJob({
      type: wantsPhoto ? 'snap' : 'chase',
      fieldIdx,
      u: standU,
      v: standV,
      faceTargetNx: birdNorm.nx,
      workSec: wantsPhoto ? 1.4 : 2.8,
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
        const liveBird = curRt.birds.find((b) => b.id === birdId && b.state !== 'flee' && b.state !== 'deterred');
        if (liveBird) {
          liveBird.beingShooed = false;
          liveBird.hp -= 1;
          // Even when clicked right away, shooing by hand takes time so the bird still nibbles a bit of harvest!
          curRt.manualBirdChases = (curRt.manualBirdChases || 0) + 1;
          curRt.stress += 0.12;
          if (curRt.lossByCause) curRt.lossByCause.birds += 0.12;
          if (f.upgrades.birdDefense === 0 && curRt.manualBirdChases % 2 === 1 && typeof liveBird.targetSpot === 'number') {
            this.killPlantSpot(curRt, liveBird.targetSpot, 'bird-kill');
          }
          if (liveBird.hp <= 0) {
            this.deterBirdWithTool(
              curRt,
              liveBird,
              'farmer',
              tr('Uccello finalmente scacciato a mano (ma ha beccato un po\' di raccolto)!', 'Bird finally shooed away by hand (after nibbling some crop)!'),
            );
          } else {
            this.app.toast(tr('Corvo VIP resistente: toccalo ancora!', 'Tough VIP Raven: tap once more!'), 1600);
          }
        }
        if (!curRt.birds.some((b) => b.state === 'fly' || b.state === 'peck')) curRt.birdUrgency = 0;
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
      const target = rt.birds.find((b) => b.state === 'fly' || b.state === 'peck');
      if (target) this.handleBirdTap(fieldIdx, target.id);
      else this.openShop(fieldIdx, 'birdDefense');
      return;
    }
    let scared = 0;
    let blockedNote = '';
    for (const b of rt.birds) {
      if (b.state === 'flee' || b.state === 'deterred') continue;
      const tool = bestDefenseForBird(f.upgrades.birdDefense, b.type);
      if (tool) {
        this.deterBirdWithTool(rt, b, tool);
        scared += 1;
      } else {
        blockedNote = isEn() ? BIRD_TYPES[b.type].immuneNoteEn : BIRD_TYPES[b.type].immuneNote;
      }
    }
    if (scared > 0) {
      rt.birdUrgency = rt.birds.some((b) => b.state === 'fly' || b.state === 'peck') ? rt.birdUrgency : 0;
      rt.diag = tr(`Difesa attivata: ${scared} uccelli scacciati!`, `Defense triggered: ${scared} birds scared off!`);
    } else if (blockedNote) {
      rt.diag = blockedNote;
      this.app.toast(blockedNote, 2600);
    } else {
      const topTool = ['scarecrow', 'sound', 'laser', 'drone'][f.upgrades.birdDefense - 1];
      rt.activeFx = { type: topTool, ttl: 0.9, maxTtl: 0.9, targetU: 0.55, targetV: 0.45 };
    }
    this.renderInfoTab();
    this.renderDock();
  }

  manualSeedTap(fieldIdx, preferredSpot = null) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || rt.ruined || rt.harvested || rt.harvestReady || this.seasonEnded || rt.seededFrac >= 1 || rt.seedingAnim > 0) return;

    if (f.upgrades.seeder >= 1) {
      // Start row-by-row tractor sweep passing all 16 plants!
      rt.seedingAnim = 1.0;
      rt.diag = tr('Trattore seminatore in marcia su tutte le file!', 'Seeder Tractor driving past all 16 plant spots!');
      this.renderDock();
      return;
    }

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
    if (totalQueuedOrPlanted === 6) {
      this.maybeTriggerFarmerTip('seeder');
    }
    rt.diag = tr(
      `Semina a mano: ${totalQueuedOrPlanted}/${PLANT_SPOTS} (compra il Trattore nel Negozio per seminare subito!).`,
      `Hand-sowing: ${totalQueuedOrPlanted}/${PLANT_SPOTS} (buy Seeder Tractor in Shop to sow fast!).`,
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

    if (hit.kind === 'farmer-tip') {
      this.openShop(hit.fieldIdx ?? this.selectedField, hit.trackId || null);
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

  // ------------------------------------------------------------------ Sub-Modal Launchers
  openFungusForField(fieldIdx) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || this.seasonEnded || !rt.fungus || rt.fungus.autoStage || rt.fungusPending || rt.ruined || rt.harvested) return;
    if (f.upgrades.fungusLab < 2 && this.farmer?.job) {
      this.flashFarmerBusy();
      return;
    }
    if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
    this.overlayKind = 'fungus';
    openFungusLab(this.el.overlay, {
      field: f,
      fieldIdx,
      outbreak: rt.fungus,
      onSprayed: (killRate) => {
        const curRt = this.runtime?.[fieldIdx];
        if (!curRt || this.seasonEnded || curRt.ruined || curRt.harvested || !curRt.fungus) return;

        const applyFungicideResult = () => {
          if (this.seasonEnded || curRt.ruined || curRt.harvested || !curRt.fungus) return;
          curRt.fungusPending = false;
          // Manual backpack spraying (up.fungusLab === 0) still loses a plant & some vigor to initial spores even when solved well!
          if (killRate < 0.85) {
            const casualties = killRate < 0.45 ? 2 : 1;
            for (let i = 0; i < casualties; i++) {
              const live = this.findLiveSpots(curRt);
              if (!live.length) break;
              this.killPlantSpot(curRt, live[Math.floor(Math.random() * live.length)], 'fungus-kill');
            }
          } else if (f.upgrades.fungusLab === 0) {
            const live = this.findLiveSpots(curRt);
            if (live.length > 0) {
              this.killPlantSpot(curRt, live[Math.floor(Math.random() * live.length)], 'fungus-kill');
            }
            curRt.stress += 0.20;
            if (curRt.lossByCause) curRt.lossByCause.fungus += 0.20;
          } else if (f.upgrades.fungusLab === 1) {
            curRt.stress += 0.06;
            if (curRt.lossByCause) curRt.lossByCause.fungus += 0.06;
          }

          if (killRate >= 0.55) {
            // Visibly dissolve & shrink the purple fungus patches off the soil!
            curRt.fungus.autoStage = 'treating';
            curRt.fungus.autoDur = 1.4;
            curRt.fungus.autoTimer = 1.4;
            curRt.fungusFx = 1.6;
            curRt.diag = killRate >= 0.85
              ? (f.upgrades.fungusLab === 0
                ? tr('Fungo eliminato a mano (compra il Robot Fungicida per 0 perdite)!', 'Fungus sprayed by hand (upgrade Fungus Lab to prevent early spore loss)!')
                : tr('Fungicida preciso: fungo eliminato!', 'Precise fungicide: fungus cleared!'))
              : tr('Fungo eliminato, ma qualche spora rimasta ha danneggiato una pianta!', 'Fungus cleared, though surviving spores hurt a plant!');
          } else if (curRt.fungus) {
            curRt.fungus.severity = Math.max(0.2, curRt.fungus.severity * 0.6);
            curRt.diag = tr('Troppo fungo rimasto: controlla gli assi o compra il nuovo Fungicida!', 'Too many spores survived — check axes or buy Violet/Emerald Fungicide!');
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
          curRt.diag = tr('Il contadino attraversa tutto il campo spruzzando il fungicida…', 'Farmer walking across the whole field spraying fungicide…');
          this.assignFarmerJob({
            type: 'spray',
            fieldIdx,
            u: 0.18,
            v: 0.26,
            workSec: 3.8,
            extraUVs: [[0.82, 0.26], [0.82, 0.45], [0.18, 0.45], [0.18, 0.64], [0.82, 0.64], [0.22, 0.80]],
            onComplete: applyFungicideResult,
          });
          this.renderUI();
        } else {
          applyFungicideResult();
        }
      },
      onOpenShop: (trackId) => {
        this.overlayKind = null;
        this.openShop(fieldIdx, trackId);
      },
      onClose: () => {
        this.overlayKind = null;
        this.renderUI();
      },
    });
  }

  openSoilForField(fieldIdx, kind) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || this.seasonEnded || rt.ruined || rt.harvested) return;
    const isWater = kind === 'dry';
    if ((isWater && (rt.dryPending || rt.autoDry)) || (!isWater && (rt.nutPending || rt.autoNut))) return;
    const sysLv = isWater ? f.upgrades.irrigation : f.upgrades.fertilizer;
    if (sysLv < 2 && this.farmer?.job) {
      this.flashFarmerBusy();
      return;
    }

    if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
    this.overlayKind = 'soil';
    this.stopSubModal = openSoilSampler(this.el.overlay, {
      field: f,
      fieldIdx,
      kind,
      activeCropId: rt.cropId || f.cropId,
      seed: this.farm.season * 37 + fieldIdx * 11 + (isWater ? 1 + rt.dryWavesDone : 5 + rt.nutWavesDone),
      onApplied: (ev) => {
        const curRt = this.runtime?.[fieldIdx];
        if (!curRt || this.seasonEnded || curRt.ruined || curRt.harvested) return;
        if (this.coins >= ev.cost) this.spendCoins(ev.cost);

        const finishSoilWork = () => {
          if (this.seasonEnded || curRt.ruined || curRt.harvested) return;
          // Putting too much water or too much fertilizer onto healthy soil around islands/waves makes plants droop & adds stress!
          let sickCount = 0;
          if (ev.wasteFrac > 0.10) {
            const toSicken = Math.max(1, Math.min(4, Math.round(ev.wasteFrac * 6.5)));
            sickCount = this.sickenPlantSpots(
              curRt,
              toSicken,
              isWater ? 'waterlogged' : 'burned',
              (spotIdx) => {
                const sc = spotCoords(spotIdx);
                return !!(ev.inRegion && ev.truth && ev.inRegion(sc.u, sc.v) && !ev.truth(sc.u, sc.v));
              },
            );
            curRt.stress += ev.wasteFrac * 0.38;
          }

          // Manual watering-can / spreader incurs a mild delay toll compared to automated AI drip/rover!
          const manualToll = sysLv === 0 ? 0.24 : sysLv === 1 ? 0.07 : 0;

          if (isWater) {
            curRt.dryPending = false;
            if (ev.coverage >= 0.58) {
              if (manualToll > 0) {
                curRt.stress += manualToll;
                if (curRt.lossByCause) curRt.lossByCause.dry += manualToll;
              }
              curRt.autoDry = { stage: 'treating', timer: 1.4, dur: 1.4 };
              curRt.waterFx = 2.0;
              curRt.diag = sickCount > 0
                ? tr(`Irrigato, ma troppa acqua fuori dall'isola/curva ha appesantito ${sickCount} piante (-raccolto)!`, `Watered, though excess water outside the dry shape made ${sickCount} plants soggy (-harvest)!`)
                : tr('Irrigazione di precisione completata: chiazze secche idratate!', 'Precision irrigation complete: parched patches quenched!');
            } else {
              curRt.diag = tr('Isola/curva secca mancata: pianta più sensori e riprova!', 'Dry island/wave missed — place more sensors & try again!');
            }
          } else {
            curRt.nutPending = false;
            if (ev.coverage >= 0.58) {
              if (manualToll > 0) {
                curRt.stress += manualToll;
                if (curRt.lossByCause) curRt.lossByCause.nut += manualToll;
              }
              curRt.autoNut = { stage: 'treating', timer: 1.4, dur: 1.4 };
              curRt.fertFx = 2.0;
              curRt.diag = sickCount > 0
                ? tr(`Concimato, ma troppo concime sulle zone sane ha affaticato ${sickCount} piante (-raccolto)!`, `Fertilized, though excess fertilizer on healthy soil stressed ${sickCount} plants (-harvest)!`)
                : tr('Concimazione di precisione completata: terreno rigenerato!', 'Precision fertilization complete: soil nutrients restored!');
            } else {
              curRt.diag = tr('Zona carente mancata: pianta più sensori e riprova!', 'Hungry zone missed — place more sensors & try again!');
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
          curRt.diag = isWater
            ? tr('Il contadino percorre il campo irrigando a mano (occupato)…', 'Farmer walking across the field watering by hand (occupied)…')
            : tr('Il contadino percorre il campo concimando a mano (occupato)…', 'Farmer walking across the field fertilizing by hand (occupied)…');
          this.assignFarmerJob({
            type: isWater ? 'water' : 'fert',
            fieldIdx,
            u: 0.18,
            v: 0.26,
            workSec: 3.8,
            extraUVs: [[0.82, 0.26], [0.82, 0.45], [0.18, 0.45], [0.18, 0.64], [0.82, 0.64], [0.22, 0.80]],
            onComplete: finishSoilWork,
          });
          this.renderUI();
        } else {
          finishSoilWork();
        }
      },
      onOpenShop: (trackId) => {
        this.stopSubModal = null;
        this.overlayKind = null;
        this.openShop(fieldIdx, trackId);
      },
      onClose: () => {
        this.stopSubModal = null;
        this.overlayKind = null;
        this.renderUI();
      },
    });
  }

  openBirdTrainerForField(fieldIdx) {
    const f = this.farm.fields[fieldIdx];
    if (!f || f.upgrades.camera < 2) return;
    if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
    this.overlayKind = 'bird';
    openBirdTrainer(this.el.overlay, {
      field: f,
      fieldIdx,
      onSaved: () => {
        this.app.save();
        const rt = this.runtime?.[fieldIdx];
        if (rt && !this.seasonEnded) {
          for (const b of rt.birds) {
            this.tryAutoBirdDefense(f, rt, b, b.state === 'fly' ? 'sky' : 'earth');
          }
        }
      },
      onClose: () => {
        this.overlayKind = null;
        this.renderUI();
      },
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
    const penaltyCoins = 12 + (ownedCount - 1) * 4;

    if (this.stopSubModal) this.stopSubModal();
    this.overlayKind = 'email';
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
        this.overlayKind = null;
        if (this.phase === 'prep') {
          if (this.winterDoneForSeason !== this.farm.season) {
            this.openWinterBriefing();
          } else {
            this.startSeason();
          }
          return;
        }
        this.renderUI();
      },
    });
  }

  // ------------------------------------------------------------------ Harvest Yield (<50% on un-upgraded manual play, 0% if unsown/last-second, 100% with automation!)
  computeFieldHarvestYield(f, rt) {
    const crop = CROP_BY_ID[rt.cropId || f.cropId] || CROP_BY_ID.wheat;
    const plantedCount = rt.planted.filter(Boolean).length;
    if (plantedCount === 0 || rt.ruined) {
      return { crop, yieldFrac: 0, yieldPct: 0, rawCoins: 0, yieldBreakdownHTML: '' };
    }

    let matSum = 0;
    let dead = 0;
    let sick = 0;
    let immature = 0;
    const unsown = PLANT_SPOTS - plantedCount;

    for (let k = 0; k < PLANT_SPOTS; k++) {
      if (!rt.planted[k]) continue;
      if (rt.spotState[k] === 'dead') {
        dead += 1;
        continue;
      }
      const g = rt.spotGrowth[k];
      if (g < 0.94) immature += 1;
      if (rt.spotState[k] === 'waterlogged' || rt.spotState[k] === 'burned') sick += 1;
      // Seeds dropped right at the end of the season (g < 0.22) never sprouted into harvestable crop!
      if (g >= 0.22) {
        matSum += g >= 0.94 ? 1.0 : (0.20 + 0.80 * ((g - 0.22) / (0.94 - 0.22)));
      }
    }

    if (matSum < 0.22) {
      return { crop, yieldFrac: 0, yieldPct: 0, rawCoins: 0, yieldBreakdownHTML: '' };
    }

    const aliveFrac = clampVal(matSum / PLANT_SPOTS, 0.05, 1.0);
    const hpFactor = healthFromStress(rt.stress);
    const yieldFrac = (rt.stress <= 0.005 && unsown === 0 && dead === 0 && sick === 0 && immature === 0)
      ? 1.0
      : clampVal(hpFactor * aliveFrac, 0.05, 1.0);
    const yieldPct = Math.round(yieldFrac * 100);
    const winterBoost = 1 + this.winterSpeedBonus * 0.45;
    const rawCoins = Math.max(4, Math.round(crop.baseYield * yieldFrac * winterBoost));

    let yieldBreakdownHTML = '';
    if (yieldPct >= 99 && dead === 0 && sick === 0 && unsown === 0) {
      yieldBreakdownHTML = tr(
        '<b>Raccolto perfetto al 100%!</b> Tutte le 16 piante sane e mature!',
        '<b>100% Perfect Field Harvest!</b> All 16 plants healthy & fully ripe!',
      );
    } else {
      const reasons = [];
      if (unsown > 0 || immature > 0 || rt.stress > 0.04) {
        if (f.upgrades.seeder < 2) {
          reasons.push(tr('semina non istantanea', 'sowing time'));
        }
      }
      if (dead > 0) {
        reasons.push(tr(`${dead} perse per uccelli/funghi`, `${dead} lost to birds/fungi`));
      }
      if (sick > 0) {
        reasons.push(tr(`${sick} appesantite da troppa acqua/concime`, `${sick} soggy/stressed from excess water/fertilizer`));
      }
      const tail = reasons.length ? ` (${reasons.join(' · ')})` : '';
      yieldBreakdownHTML = `<b>${tr('Resa campo:', 'Field yield:')} ${yieldPct}%</b>${tail}`;
    }

    return { crop, yieldFrac, yieldPct, rawCoins, yieldBreakdownHTML };
  }

  harvestField(fieldIdx) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !f.owned || !rt || !rt.harvestReady || rt.harvested || rt.ruined) return;

    const yInfo = this.computeFieldHarvestYield(f, rt);
    if (yInfo.rawCoins <= 0 || yInfo.yieldPct <= 0) {
      rt.harvested = true;
      rt.harvestReady = false;
      this.checkAllFieldsHarvested();
      return;
    }

    const crop = yInfo.crop;
    const variantIdx = Number.isInteger(rt.harvestVariantIdx)
      ? rt.harvestVariantIdx
      : pickNextHarvestVariantIdx(crop.id, this.farm.season, fieldIdx, f.lastHarvestVariant);
    f.lastHarvestVariant = variantIdx;
    const tree = getHarvestTreeVariant(crop, variantIdx);
    const autoSorted = f.upgrades.autoSorter >= 1;
    // Start gates empty on manual harvests so you examine which buyer trucks arrived today and pick the matching filter!
    const board = Array(tree.gates.length).fill(null);

    rt.harvestingNow = true;
    const report = {
      fieldIdx,
      field: f,
      crop,
      tree,
      rawCoins: yInfo.rawCoins,
      yieldPct: yInfo.yieldPct,
      yieldBreakdownHTML: yInfo.yieldBreakdownHTML,
      autoSorted,
      board,
      testedEv: null,
    };

    if (this.stopSubModal) this.stopSubModal();
    this.overlayKind = 'harvest';
    this.stopSubModal = openHarvestModal(this.el.overlay, {
      seasonNo: this.farm.season,
      fieldReport: report,
      onFinishFieldHarvest: (payout) => {
        this.stopSubModal = null;
        this.overlayKind = null;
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
        this.overlayKind = null;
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
      if (!this.el.overlay.hidden || this.app.overlayOpen?.()) {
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
    this.pendingEmail = null;
    this.winterResumeState = null;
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
      rec.set('seeder', tr('Consigliato: semina veloce!', 'Tip: sow fast in 1 tap!'));
    } else if (up.seeder === 1) {
      rec.set('seeder', tr('Semina a t=0 in automatico!', 'Instant t=0 auto-sowing!'));
    }
    if ((rt && rt.birds?.some((b) => b.state !== 'flee')) || up.birdDefense === 0) {
      if (up.birdDefense === 0) rec.set('birdDefense', tr('Protegge dai corvi!', 'Protects from crows!'));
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
      if (up.soilProbe === 0) rec.set('soilProbe', tr('Sensori più rapidi!', 'Faster sensor readings!'));
      if (rt?.dryAlert && up.irrigation < 2) rec.set('irrigation', tr('Irrigazione precisa!', 'Precise irrigation!'));
    }
    if (rt?.nutAlert && up.fertilizer < 2) {
      rec.set('fertilizer', tr('Dosaggio preciso!', 'Precise fertilizer!'));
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
          if (this.farmer?.tip?.trackId === tid) this.farmer.tip = null;
          if (rt && !this.seasonEnded && !rt.ruined && !rt.harvested) {
            if (tid === 'seeder' && f.upgrades.seeder === 1 && rt.seededFrac < 1) {
              // Buying Seeder Tractor mid-season immediately sends the tractor down all 4 rows!
              if (this.farmer) this.farmer.sowQueue = this.farmer.sowQueue.filter((q) => q.fieldIdx !== fIdx);
              rt.queuedSpots.fill(false);
              rt.seedingAnim = 1.0;
            } else if (tid === 'seeder' && f.upgrades.seeder >= 2 && rt.seededFrac < 1) {
              rt.seededFrac = 1; rt.planted.fill(true); rt.queuedSpots.fill(false); rt.seedingAnim = 0;
              if (this.farmer) this.farmer.sowQueue = this.farmer.sowQueue.filter((q) => q.fieldIdx !== fIdx);
            }
            if (tid === 'irrigation' && f.upgrades.irrigation >= 2 && rt.dryAlert) {
              rt.dryPending = false;
              rt.autoDry = { stage: 'treating', timer: 2.2, dur: 2.2 };
              rt.waterFx = 2.4;
              rt.diag = tr('Irrigazione IA attivata: zampilli in azione!', 'Auto-Drip AI activated: sprinklers quenching dry patches!');
            }
            if (tid === 'fertilizer' && f.upgrades.fertilizer >= 2 && rt.nutAlert) {
              rt.nutPending = false;
              rt.autoNut = { stage: 'treating', timer: 2.2, dur: 2.2 };
              rt.fertFx = 2.4;
              rt.diag = tr('Fertirrigazione IA attivata: nutrienti in arrivo!', 'Auto-Fertilizer Rover activated: feeding hungry soil!');
            }
            if (tid === 'fungusLab' && f.upgrades.fungusLab >= 2 && rt.fungus) {
              rt.fungusPending = false;
              rt.fungus.autoStage = 'treating';
              rt.fungus.autoDur = 2.2;
              rt.fungus.autoTimer = 2.2;
              rt.fungusFx = 2.3;
              rt.diag = tr('Robot fungicida IA attivato: spruzza contro il fungo!', 'Auto-Fungicide Rover activated: neutralizing purple fungus!');
            }
            if (tid === 'birdDefense' && f.upgrades.birdDefense >= 4) {
              for (const brd of rt.birds) {
                this.deterBirdWithTool(rt, brd, 'drone', tr('Drone guardiano IA in volo!', 'AI Guardian Drone intercepting birds!'));
              }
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
    this.renderTipBar();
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
    const showMail = this.phase === 'growing' && !this.seasonEnded && !!this.pendingEmail;
    const sig = `${this.phase}|${this.seasonEnded}|${this.farm.season}|${showMail}|${anyAuto}|${this.turbo}|${isEn()}`;

    if (this._statusSig !== sig) {
      this._statusSig = sig;
      const emailBtn = showMail
        ? `<button class="btn primary rl-mini fm-mail-pill" id="fm-open-mail">${tr('Email vicino!', 'Neighbor Email!')}</button>`
        : '';
      const turboBtn = this.phase === 'growing' && !this.seasonEnded && anyAuto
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
    const hpPct = !rt ? 100 : rt.ruined ? 0 : Math.round(rt.health * 100);

    const birdUrg = rt ? (rt.birdUrgency || 0) : 0;
    const fungUrg = rt && rt.fungus ? (rt.fungus.severity || 0.25) : 0;
    const dryUrg = rt && rt.dryAlert ? (rt.dryUrgency || 0.25) : 0;
    const nutUrg = rt && rt.nutAlert ? (rt.nutUrgency || 0.25) : 0;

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
      metEl.textContent = `${tr('Crescita', 'Growth')} ${growthPct}% · ${tr('Sal', 'HP')} ${hpPct}% · IA ${autoPts}/6`;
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

    const diagBody = rt
      ? rt.diag
      : tr('Prepara la stagione e acquista migliorie nel Negozio!', 'Prepare for the season & buy upgrades in the Shop!');
    const diagTxt = `<b>#${this.selectedField + 1} ${cropTitle(crop)}:</b> ${diagBody}`;
    const quick = [];

    if (rt) {
      const plantedCount = rt.planted.filter(Boolean).length;
      const queuedCount = rt.queuedSpots.filter(Boolean).length;
      const hasLiveBirds = rt.birds.some((b) => (b.state === 'fly' || b.state === 'peck') && !b.beingShooed);

      if (rt.ruined && !rt.harvested) {
        quick.push(`<button class="btn primary" id="fm-act-clear">${tr('Pulisci campo ➜', 'Clear field ➜')}</button>`);
      } else if (rt.harvestReady && !rt.harvested) {
        quick.push(`<button class="btn primary" id="fm-act-harvest">${tr(`Raccogli #${this.selectedField + 1}! ➜`, `Harvest #${this.selectedField + 1}! ➜`)}</button>`);
      } else if (!rt.harvested && !this.seasonEnded && rt.seedingAnim <= 0 && (plantedCount + queuedCount) < PLANT_SPOTS) {
        quick.push(
          `<button class="btn primary" id="fm-act-seed">${up.seeder >= 1
            ? tr('Avvia trattore', 'Run Tractor')
            : tr(`Semina (${plantedCount + queuedCount}/${PLANT_SPOTS})`, `Sow (${plantedCount + queuedCount}/${PLANT_SPOTS})`)}</button>`,
        );
      }

      if (hasLiveBirds && !rt.ruined && !rt.harvested) {
        quick.push(`<button class="btn olive" id="fm-act-scare">${up.birdDefense >= 1 ? tr('Attiva difesa!', 'Fire Defense!') : tr('Scaccia!', 'Shoo Bird!')}</button>`);
      }
      if (up.camera >= 2) {
        quick.push(`<button class="btn" id="fm-dock-birdai">${tr('IA Uccelli', 'Bird AI')} (${Math.round(f.birdModel.accuracy * 100)}%)</button>`);
      }
      if (rt.fungus && !rt.fungus.autoStage && !rt.fungusPending && !rt.ruined) {
        quick.push(`<button class="btn olive" id="fm-act-fung">${tr('Funghi!', 'Fungus!')}</button>`);
      }
      if (rt.dryAlert && !rt.autoDry && !rt.dryPending && !rt.ruined) {
        quick.push(`<button class="btn olive" id="fm-act-dry">${tr('Irriga!', 'Irrigate!')}</button>`);
      }
      if (rt.nutAlert && !rt.autoNut && !rt.nutPending && !rt.ruined) {
        quick.push(`<button class="btn olive" id="fm-act-nut">${tr('Concima!', 'Fertilize!')}</button>`);
      }
    }

    quick.push(`<button class="btn${shouldBlink ? ' fm-shop-blink' : ''}" id="fm-dock-shop">${tr(`Negozio #${this.selectedField + 1}`, `Shop #${this.selectedField + 1}`)}</button>`);
    const btnsHTML = `<div class="fm-dock-actions">${quick.join('')}</div>`;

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
