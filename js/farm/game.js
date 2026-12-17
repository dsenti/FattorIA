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
import { spriteImgHTML } from '../weighing/sprites.js';
import { tr, isEn } from '../i18n.js';
import {
  CROPS, CROP_BY_ID, FIELD_COSTS, MAX_FIELDS, BIRD_TYPES, UPGRADE_TRACKS,
  CONSULTING_EMAILS, CONSULTING_REWARD, CONSULTING_PENALTY, FUNGUS_SPRAY_COST, FALSE_ALARM_PENALTY,
  bestDefenseForBird, fieldAutomationScore, seasonDurationSec,
  canUnlockAdditionalFields, evaluateHarvestTree, getHarvestTreeVariant, pickNextHarvestVariantIdx,
  defaultField, cropTitle, trackTitle, tierTitle, tierDesc, farmHelpHTML, fmtCoins,
} from './data.js';
import {
  drawFarmsteadScene, fieldUVToNorm, farmhouseDoorNorm, getComputerDeskNorm, tractorSeedPose, drawShopItemIcon,
} from './art.js';
import {
  ETHICS_QUESTIONS, isValidEthicsAnswers, buildEthicsRecord,
  sanitizeProfile, drawFarmerAvatarCanvas, renderTopbarProfileIcons,
} from '../profile.js';
import {
  openWinterAnalytics, openWinterEthicsModal, openBirdTrainer, openFungusLab, openSoilSampler,
  openConsultingModal, openHarvestModal,
  getBirdDefenseSpec, classifyBirdSnapshot, syncBirdModelSummary, getBirdSamples,
} from './minigames.js';

const PLANT_SPOTS = 16; // 4 x 4 plant-by-plant grid per field
const FARMER_SPEED = 0.40; // Brisk cross-field run speed (~1.3-1.8s via central dirt lane)
const WINTER_ETHICS_EPOCH = 2;
const WINTER_ETHICS_BATCH_SIZE = 2;
const WINTER_ETHICS_COIN_PER_Q = 250;
const WINTER_ETHICS_COMPLETION_BONUS = 1500;

export function getNextWinterEthicsIndices(profile, batchSize = WINTER_ETHICS_BATCH_SIZE) {
  const prof = sanitizeProfile(profile);
  const ans = Array.isArray(prof?.answers) ? prof.answers : [];
  const out = [];
  for (let i = 0; i < ETHICS_QUESTIONS.length; i++) {
    const v = ans[i];
    if (!(Number.isInteger(v) && v >= 1 && v <= 5)) {
      out.push(i);
      if (out.length >= batchSize) break;
    }
  }
  return out;
}

// Progressive debt-dampened consulting penalty:
// Full basePenalty when currentCoins >= 0 (allowing wallet money to go negative),
// then substantially & smoothly lowered once currentCoins < 0 so players don't spiral deep into debt.
export function computeConsultingPenalty(currentCoins, basePenalty = CONSULTING_PENALTY) {
  const c = Number(currentCoins) || 0;
  if (c >= 0) return Math.round(basePenalty);
  return Math.max(15, Math.round((basePenalty * 0.4) / (1 + Math.abs(c) / 200)));
}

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

// Computes the closest point P0 along the 4 edges of a target field's perimeter rectangle
// to the farmer's current (farmerNx, farmerNy), walking straight to P0 (travelWps) and then
// running once around all 4 sides passing every corner in order and closing back at P0 (workWps)!
export function computeFieldPerimeterRoute(fieldNormFn, fieldIdx, farmerNx, farmerNy, rect = null) {
  const { uMin = 0.08, uMax = 0.92, vMin = 0.14, vMax = 0.88 } = rect || {};
  const corners = [
    fieldNormFn(fieldIdx, uMin, vMin),
    fieldNormFn(fieldIdx, uMax, vMin),
    fieldNormFn(fieldIdx, uMax, vMax),
    fieldNormFn(fieldIdx, uMin, vMax),
  ];

  let bestSeg = 0;
  let bestD2 = Infinity;
  let p0 = { nx: corners[0].nx, ny: corners[0].ny };
  for (let i = 0; i < 4; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % 4];
    const vx = b.nx - a.nx;
    const vy = b.ny - a.ny;
    const lenSq = vx * vx + vy * vy;
    const t = lenSq > 1e-12
      ? clampVal(((farmerNx - a.nx) * vx + (farmerNy - a.ny) * vy) / lenSq, 0, 1)
      : 0;
    const px = a.nx + t * vx;
    const py = a.ny + t * vy;
    const d2 = (farmerNx - px) ** 2 + (farmerNy - py) ** 2;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestSeg = i;
      p0 = { nx: px, ny: py };
    }
  }

  const travelWps = [{ nx: p0.nx, ny: p0.ny }];
  const workWps = [];
  const pushDistinct = (pt) => {
    const prev = workWps.length > 0 ? workWps[workWps.length - 1] : p0;
    if (Math.hypot(pt.nx - prev.nx, pt.ny - prev.ny) > 1e-5) {
      workWps.push({ nx: pt.nx, ny: pt.ny });
    }
  };
  for (let k = 1; k <= 4; k++) {
    pushDistinct(corners[(bestSeg + k) % 4]);
  }
  pushDistinct(p0);
  // Guarantee final waypoint is exact P0
  if (workWps.length > 0) {
    workWps[workWps.length - 1] = { nx: p0.nx, ny: p0.ny };
  } else {
    workWps.push({ nx: p0.nx, ny: p0.ny });
  }
  return { p0, corners, bestSeg, travelWps, workWps };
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
export function selectLossDrivenFarmerTip(fields, runtime, dismissedKeys = null, part2Unlocked = true) {
  if (!Array.isArray(fields) || !Array.isArray(runtime)) return null;
  const isPart2 = (part2Unlocked && typeof part2Unlocked === 'object')
    ? part2Unlocked.part2Unlocked !== false
    : part2Unlocked !== false;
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

    // 2. Birds (Part 1 caps birdDefense at Lv 1 Scarecrow; Part 2 unlocks Lv 2..5 AI System)
    const liveBirds = Array.isArray(rt.birds) ? rt.birds.filter((b) => b.state !== 'flee') : [];
    const birdScore = (loss.birds || 0) + liveBirds.length * 0.44 + (rt.killedByBirds || 0) * 0.35;
    const bLv = up.birdDefense || 0;
    const birdMaxCap = isPart2 ? 5 : 1;
    if (birdScore >= 0.14 && bLv < birdMaxCap) {
      const uncoveredBird = liveBirds.some((b) => !bestDefenseForBird(bLv, b.type))
        || crop.birds.some((sp) => !bestDefenseForBird(bLv, sp));
      if (bLv === 0) {
        candidates.push({
          fieldIdx: idx,
          trackId: 'birdDefense',
          cause: 'birds',
          score: birdScore,
          text: tr(
            `Gli uccelli ti stanno costando più raccolto sul Campo ${fn}: compra lo Spaventapasseri digitale nel Negozio!`,
            `Birds are costing you the most harvest on Field ${fn} — buy the Digital Scarecrow in the Shop!`,
          ),
        });
      } else if (isPart2 && (bLv === 1 || uncoveredBird)) {
        candidates.push({
          fieldIdx: idx,
          trackId: 'birdDefense',
          cause: 'birds',
          score: birdScore,
          text: tr(
            `Automatizza o potenzia il Sistema Anti-Uccelli & IA sul Campo ${fn} per reazioni più rapide!`,
            `Upgrade the Bird Deterrent & AI System on Field ${fn} for faster AI reaction & stronger gear!`,
          ),
        });
      } else if (isPart2 && (f.birdModel?.accuracy || 0) < 0.72) {
        candidates.push({
          fieldIdx: idx,
          trackId: 'birdDefense',
          cause: 'birds',
          score: birdScore,
          text: tr(
            `Clicca gli uccelli "?" o i falsi allarmi sul Campo ${fn} per completare il Training Set IA al computer!`,
            `Click "?" unrecognized birds or false alarms on Field ${fn} to add snapshots to your Bird AI Training Set!`,
          ),
        });
      }
    }

    // 3. Fungus (in Part 1 never recommend multi-strain 'fungicide', only 'fungusLab'!)
    const fungScore = (loss.fungus || 0)
      + (rt.fungus && !rt.fungusPending ? 0.45 + (rt.fungus.severity || 0.25) * 0.35 : 0)
      + (rt.killedByFungus || 0) * 0.35;
    const needExtraFung = isPart2 && (up.fungicide || 0) < crop.fungusStrains - 1;
    if (fungScore >= 0.14 && ((up.fungusLab || 0) < 2 || needExtraFung)) {
      if (needExtraFung) {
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
      } else if ((up.fungusLab || 0) < 2) {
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

    // 5. Nutrients / Fertilizer (Part 2 ONLY!)
    if (isPart2) {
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

    this.haulSteps = [];
    this.haulingHasCrates = false;
    this.haulPickupWait = 0;
    this.haulElapsed = 0;
    this.houseEmailQueue = [];
    this.houseEmailShown = false;
    this.emergeTimer = 0;
    this.emergeDuration = 1.3;
    this.emergeStartNy = 0.28;
    this.emergeEndNy = 0.43;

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

  syncDebtBadge() {
    if (typeof document === 'undefined') return;
    const inDebt = (Number(this.app.getState()?.coins) || 0) < 0;
    document.querySelectorAll('.coins').forEach((el) => el.classList.toggle('debt', inDebt));
  }

  syncWalletUI(animate = false) {
    if (typeof this.app.syncCoins === 'function') {
      this.app.syncCoins(animate);
    } else if (typeof this.app.renderCoins === 'function') {
      this.app.renderCoins(animate);
    }
    this.syncDebtBadge();
  }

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

  doorNorm() {
    const { W, H } = this.canvasSize();
    return farmhouseDoorNorm(W, H);
  }

  deskNorm() {
    const { W, H } = this.canvasSize();
    return getComputerDeskNorm(W, H);
  }

  computeFarmerPerspScale(ny) {
    const door = this.doorNorm();
    const nearNy = Math.min(0.62, door.ny + 0.26);
    if (ny >= nearNy) return 1.0;
    const t = clampVal((ny - door.ny) / Math.max(0.05, nearNy - door.ny), 0, 1);
    return 0.40 + 0.60 * t;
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
        if (this.el.overlay && (this.el.overlay.hidden || !this.stopSubModal) && !this.app.overlayOpen?.()) {
          this.openWinterBriefing();
        }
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
    if (this.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
    this.el.topShopBtn?.classList.remove('fm-shop-blink');
  }

  refresh() {
    if (!this.active) return;
    this._statusSig = '';
    this._infoSig = '';
    this._tipSig = '';
    if (this.overlayKind === 'winter_ethics' && typeof this.stopSubModal?.refresh === 'function') {
      this.stopSubModal.refresh();
    }
    this.renderUI();
  }

  isPopupOpen() {
    return Boolean(this.app.overlayOpen?.() || (this.el.overlay && !this.el.overlay.hidden));
  }

  getTimeScale() {
    if (this.isPopupOpen()) return 0.25;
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
    this.haulSteps = [];
    this.haulingHasCrates = false;
    this.haulPickupWait = 0;
    this.haulElapsed = 0;
    this.houseEmailQueue = [];
    this.houseEmailShown = false;
    this.emergeTimer = 0;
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
    if (typeof requestAnimationFrame !== 'function') return;
    if (this.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.raf);
    this.lastTs = performance.now();
    if (typeof this.sceneTime !== 'number') this.sceneTime = 0;
    const tick = (now) => {
      if (!this.active) return;
      const dt = Math.min(0.1, Math.max(0, (now - this.lastTs) / 1000));
      this.lastTs = now;
      // Time keeps passing at quarter speed (0.25x) whenever a popup/window is open during the growing season!
      const popupOpen = this.isPopupOpen();
      const scale = this.getTimeScale();
      this.sceneTime += dt * (popupOpen ? 0.25 : 1.0);
      if (this.phase === 'growing') {
        if (!this.seasonEnded) {
          this.stepGrowing(dt * scale);
        } else {
          this.stepGlobalFarmer(dt * (popupOpen ? 0.25 : (this.turbo ? 1.85 : 1.0)));
        }
      } else if (this.phase === 'hauling' || this.phase === 'house_emails' || this.phase === 'emerging') {
        this.stepEndSeason(dt * (popupOpen ? 0 : (this.turbo ? 1.85 : 1.0)));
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
      progress: this.phase === 'prep'
        ? 0
        : this.phase === 'growing'
          ? Math.min(1, this.seasonElapsed / Math.max(1, this.seasonTotal))
          : 1,
      totalHarvests: this.farm.totalHarvests || 0,
      fields: this.farm.fields,
      runtime: this.runtime,
      farmer: this.farmer,
      profile: this.app.getState()?.profile || null,
      selectedField: this.selectedField,
      pendingEmail: (this.phase === 'house_emails' || this.phase === 'emerging') ? this.pendingEmail : null,
    };
  }

  // ------------------------------------------------------------------ Winter AI Ethics (2 Qs / Winter) -> PC Curve Fitting -> Season Start!
  openWinterBriefing() {
    if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
    this.phase = 'prep';
    this.pendingEmail = null;
    if (!this.el.overlay) {
      this.renderStatusBar();
      return;
    }

    const st = this.app.getState?.();
    if (st) {
      st.profile = sanitizeProfile(st.profile);
    }
    const unanswered = st?.profile
      ? getNextWinterEthicsIndices(st.profile, WINTER_ETHICS_BATCH_SIZE)
      : [];

    if (unanswered.length > 0 && this.farm.lastEthicsSeason !== this.farm.season) {
      this.overlayKind = 'winter_ethics';
      this.renderStatusBar();
      this.stopSubModal = openWinterEthicsModal(this.el.overlay, {
        seasonNo: this.farm.season,
        getProfile: () => this.app.getState?.()?.profile || null,
        questionIndices: unanswered,
        rewardPerQuestion: WINTER_ETHICS_COIN_PER_Q,
        completionBonus: WINTER_ETHICS_COMPLETION_BONUS,
        onCommitBatch: (pickedByIdx) => {
          const curSt = this.app.getState();
          curSt.profile = sanitizeProfile(curSt.profile);
          let answeredBatchCount = 0;
          for (const [k, rawVal] of Object.entries(pickedByIdx || {})) {
            const qIdx = Number(k);
            const val = Number(rawVal);
            if (Number.isInteger(qIdx) && qIdx >= 0 && qIdx < ETHICS_QUESTIONS.length
              && Number.isInteger(val) && val >= 1 && val <= 5) {
              curSt.profile.answers[qIdx] = val;
              answeredBatchCount += 1;
            }
          }
          curSt.profile.ethicsEpoch = WINTER_ETHICS_EPOCH;
          this.farm.lastEthicsSeason = this.farm.season;

          const completedAll = isValidEthicsAnswers(curSt.profile.answers);
          let reward = answeredBatchCount * WINTER_ETHICS_COIN_PER_Q;

          if (completedAll) {
            curSt.profile.quizDone = true;
            const rec = buildEthicsRecord(curSt.profile.answers, new Date().toISOString());
            if (rec) {
              rec.epoch = WINTER_ETHICS_EPOCH;
              curSt.profile.ethicsData = rec;
            }
            if (!curSt.profile.ownedHats.includes('ethics_emerald')) curSt.profile.ownedHats.push('ethics_emerald');
            if (!curSt.profile.ownedHats.includes('none')) curSt.profile.ownedHats.push('none');
            if (!curSt.profile.ownedOutfits.includes('ethics_gold')) curSt.profile.ownedOutfits.push('ethics_gold');
            if (!curSt.profile.rewardClaimed) {
              curSt.profile.rewardClaimed = true;
              reward += WINTER_ETHICS_COMPLETION_BONUS;
              if (curSt.profile.hat === 'straw') curSt.profile.hat = 'ethics_emerald';
              if (curSt.profile.outfit === 'classic') curSt.profile.outfit = 'ethics_gold';
            }
          }

          if (reward > 0) {
            if (typeof this.app.earn === 'function') {
              this.app.earn({ coins: reward });
            } else {
              curSt.coins = (Number(curSt.coins) || 0) + reward;
              curSt.totalEarned = (Number(curSt.totalEarned) || 0) + reward;
            }
            this.syncDebtBadge();
          }

          this.app.save?.();
          if (typeof this.app.refreshAvatarIcons === 'function') {
            this.app.refreshAvatarIcons();
          } else if (typeof document !== 'undefined') {
            renderTopbarProfileIcons(curSt.profile);
          }
          this.app.syncNow?.();

          if (!completedAll) {
            const answeredNow = curSt.profile.answers.filter((v) => Number.isInteger(v) && v >= 1 && v <= 5).length;
            this.app.toast?.(
              tr(
                `+${fmtCoins(reward)} monete! Risposte Etica IA (${answeredNow}/${ETHICS_QUESTIONS.length})`,
                `+${fmtCoins(reward)} coins! AI Ethics answers (${answeredNow}/${ETHICS_QUESTIONS.length})`,
              ),
              2600,
            );
          }

          return { completedAll, totalReward: reward, profile: curSt.profile };
        },
        onOpenCharShop: () => {
          this.stopSubModal = null;
          this.openWinterCurvesBriefing();
          const profBtn = this.root?.querySelector?.('#fm-profile');
          if (profBtn) {
            profBtn.classList.add('fm-shop-blink');
            setTimeout(() => profBtn.classList.remove('fm-shop-blink'), 4200);
          }
          if (typeof this.app.openProfile === 'function') {
            this.app.openProfile({ tab: 'look' });
          } else if (profBtn) {
            profBtn.click();
          }
        },
        onOpenFarmShop: () => {
          this.stopSubModal = null;
          this.openWinterCurvesBriefing();
          this.openShop(this.selectedField);
        },
        onDone: () => {
          this.stopSubModal = null;
          this.openWinterCurvesBriefing();
        },
      });
      return;
    }

    this.openWinterCurvesBriefing();
  }

  openWinterCurvesBriefing() {
    if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
    this.phase = 'prep';
    this.pendingEmail = null;
    if (!this.el.overlay) {
      this.renderStatusBar();
      return;
    }
    this.overlayKind = 'winter';
    this.renderStatusBar();
    const resume = this.winterResumeState?.seasonNo === this.farm.season ? this.winterResumeState : null;
    this.stopSubModal = openWinterAnalytics(this.el.overlay, {
      seasonNo: this.farm.season,
      getProfile: () => this.app.getState?.()?.profile || null,
      initialState: resume,
      onProgress: (st) => { this.winterResumeState = st; },
      onEarn: (c) => {
        if (c > 0) {
          this.app.earn({ coins: c });
          this.syncDebtBadge();
        }
      },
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
    syncBirdModelSummary(f);
    const autoSeed = f.upgrades.seeder >= 2;
    const crop = CROP_BY_ID[f.cropId] || CROP_BY_ID.wheat;
    const isPart2 = Boolean(this.farm?.part2Unlocked);
    const initBirdCd = 3.5 + Math.random() * 1.3 + idx * 0.6;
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
      fieldCrates: 0,
      birds: [],
      visitors: [],
      visitorSeq: 1,
      nextVisitorIn: 6.5 + idx * 2.0,
      turretCooldown: 0,
      birdUrgency: 0,
      birdCooldown: initBirdCd,
      nextBirdIn: initBirdCd,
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
      dryAge: 0,
      dryDmg: 0,
      drySpotScale: 1,
      autoDry: null,
      dryWavesDone: 0,
      dryThresholds: [0.15 + (idx % 2) * 0.04, 0.54 + (idx % 2) * 0.04],
      nutTimer: isPart2 ? 0 : 9999,
      nutAlert: false,
      nutPending: false,
      nutUrgency: 0,
      nutAge: 0,
      nutDmg: 0,
      nutSpotScale: 1,
      autoNut: null,
      nutWavesDone: 0,
      nutThresholds: isPart2
        ? (crop.soilComplexity >= 2 ? [0.24 + (idx % 2) * 0.04, 0.64 + (idx % 2) * 0.04] : [0.46 + (idx % 2) * 0.04])
        : [],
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
    if (seedBill > 0) {
      this.spendCoins(seedBill, true);
    }

    this.phase = 'growing';
    this.seasonElapsed = 0;
    this.seasonEnded = false;
    this.pendingNextYear = false;
    this.seasonTotal = Math.max(42, Math.round(seasonDurationSec(this.farm, this.winterSpeedBonus)));
    this.emailCooldown = 12;
    this.pendingEmail = null;
    this.haulSteps = [];
    this.haulingHasCrates = false;
    this.haulPickupWait = 0;
    this.haulElapsed = 0;
    this.houseEmailQueue = [];
    this.houseEmailShown = false;
    this.emergeTimer = 0;
    this.dismissedTips.clear();

    const p0 = this.fieldNorm(0, 0.16, 0.82);
    this.farmer = {
      fieldIdx: 0,
      nx: p0.nx,
      ny: p0.ny,
      dir: 1,
      facing: 1,
      moving: false,
      waypoints: [],
      job: null,
      sowQueue: [],
      busyFlash: 0,
      busyPulse: 0,
      carriedCrates: 0,
      crateColors: [],
      perspScale: 1,
      inHouse: false,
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

    const best = selectLossDrivenFarmerTip(
      this.farm.fields,
      this.runtime,
      this.dismissedTips,
      Boolean(this.farm?.part2Unlocked),
    );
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
    const sig = `${tip.fieldIdx}|${tip.trackId}|${tip.text}|${prof?.quizDone}|${prof?.hair}|${prof?.hairColor}|${prof?.hat}|${prof?.outfit}|${prof?.gadget}|${isEn()}`;
    bar.hidden = false;
    if (this._tipSig === sig) return;
    this._tipSig = sig;

    bar.innerHTML =
      '<canvas class="fm-tip-avatar" id="fm-tip-av" width="28" height="28"></canvas>' +
      `<div class="fm-tip-txt">${tip.text}</div>` +
      `<button type="button" class="btn olive rl-mini fm-tip-shop" id="fm-tip-shop">${tr('Potenzia', 'Upgrade')}</button>` +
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
      case 'computer': return tr('Al PC…', 'To PC…');
      case 'chase':
      default: return tr(`Caccia uccelli ${fn}`, `Chasing bird ${fn}`);
    }
  }

  isFarmerBusy(excludeComputer = false) {
    if (!this.farmer || !this.farmer.job) return false;
    if (excludeComputer && this.farmer.job.type === 'computer') return false;
    return true;
  }

  flashFarmerBusy(customMsg = null) {
    if (!this.farmer) return;
    const alreadyShowing = (this.farmer.busyFlash || 0) > 0;
    this.farmer.busyPulse = alreadyShowing ? 1.0 : 0.65;
    this.farmer.busyFlash = 1.8;
    const curJob = this.farmer.job;
    const doing = curJob ? this.farmerTaskLabel(curJob.type, curJob.fieldIdx) : '';
    const msg = customMsg || tr(
      `Contadino occupato (${doing})! Automatizza nel Negozio per fare più cose insieme!`,
      `Farmer is busy (${doing})! Buy AI automation in the Shop to multitask!`,
    );
    const rt = this.runtime?.[this.selectedField];
    if (rt && !rt.harvested && !rt.ruined) rt.diag = msg;
    this.renderDock();
  }

  // Sends the farmer running to the Central Crossroads Computer Desk before opening an on-field minigame!
  // If already at the desk (dist < 0.03), opens the minigame immediately.
  runFarmerToComputerThen(fieldIdx, statusText, openFn) {
    if (!this.farmer) {
      openFn();
      return true;
    }
    if (this.isFarmerBusy(true)) {
      this.flashFarmerBusy();
      return false;
    }
    const desk = this.deskNorm();
    const dist = Math.hypot(desk.nx - this.farmer.nx, desk.ny - this.farmer.ny);
    if (dist < 0.03 && !this.farmer.job) {
      this.farmer.nx = desk.nx;
      this.farmer.ny = desk.ny;
      this.farmer.moving = false;
      openFn();
      return true;
    }
    const rt = this.runtime?.[fieldIdx];
    if (rt && !rt.harvested && !rt.ruined) {
      rt.diag = tr('Il contadino corre al PC centrale per analizzare il campo…', 'Farmer running to the central computer desk…');
    }
    this.farmer.waypoints = [{ nx: desk.nx, ny: desk.ny }];
    this.farmer.moving = true;
    this.farmer.job = {
      type: 'computer',
      fieldIdx,
      arrived: false,
      travelSpeed: 0.54,
      workTotal: 0.04,
      workLeft: 0.04,
      workWps: [],
      workSpeed: 0.54,
      endPos: { nx: desk.nx, ny: desk.ny },
      faceTargetNx: null,
      statusText: statusText || tr('PC…', 'PC…'),
      onComplete: () => {
        if (this.active) openFn();
      },
    };
    this.renderDock();
    return true;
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

  assignFarmerJob({ type, fieldIdx, u = 0.5, v = 0.5, workSec, extraUVs = [], faceTargetNx = null, birdId = null, statusText = '', onComplete = null }) {
    if (!this.farmer) return false;
    let travelWps;
    let workWps;
    let p0 = null;
    if (type === 'water' || type === 'spray' || type === 'fert') {
      const perim = computeFieldPerimeterRoute(
        (fi, u0, v0) => this.fieldNorm(fi, u0, v0),
        fieldIdx,
        this.farmer.nx,
        this.farmer.ny,
      );
      travelWps = perim.travelWps;
      workWps = perim.workWps;
      p0 = perim.p0;
    } else {
      const route = this.buildFarmerRoute(fieldIdx, u, v, extraUVs);
      travelWps = extraUVs.length > 0 ? route.slice(0, route.length - extraUVs.length) : route;
      workWps = extraUVs.length > 0 ? route.slice(route.length - extraUVs.length) : [];
    }
    this.farmer.waypoints = travelWps;
    this.farmer.moving = true;
    this.farmer.job = {
      type,
      fieldIdx,
      birdId,
      p0,
      endPos: p0 ? { nx: p0.nx, ny: p0.ny } : null,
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
    if ((fm.busyPulse || 0) > 0) fm.busyPulse = Math.max(0, fm.busyPulse - dt * 2.0);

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
    } else if (!this.seasonEnded) {
      fm.tipCooldown = (fm.tipCooldown ?? 14) - dt;
      if (fm.tipCooldown <= 0) {
        this.maybeTriggerFarmerTip();
        if (!fm.tip) fm.tipCooldown = 10;
      }
    }

    if (!fm.job && fm.sowQueue.length > 0 && !this.seasonEnded) {
      this.startNextQueuedSow();
    }
    if (!fm.job) {
      fm.moving = false;
      return;
    }

    // Phase 1: Sprinting to the target spot / closest perimeter point P0 / central PC desk BEFORE workSec starts!
    if (!fm.job.arrived) {
      const travelSpd = fm.job.travelSpeed || FARMER_SPEED;
      if (fm.waypoints.length > 0) {
        const wp = fm.waypoints[0];
        const dx = wp.nx - fm.nx, dy = wp.ny - fm.ny;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.008) {
          const step = Math.min(dist, dt * travelSpd);
          fm.nx += (dx / dist) * step;
          fm.ny += (dy / dist) * step;
          if (Math.abs(dx) > 0.002) {
            fm.dir = dx >= 0 ? 1 : -1;
            fm.facing = fm.dir;
          }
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
        // Pace the perimeter walk speed so the farmer loops around all 4 sides and closes back at P0 over workTotal!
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
          fm.facing = fm.dir;
        }
      }
    }

    // Phase 2: Performing the task! If workWps were loaded (water / spray / fert), run around the perimeter rectangle WHILE workLeft ticks down!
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
          if (Math.abs(dx) > 0.001) {
            fm.dir = dx >= 0 ? 1 : -1;
            fm.facing = fm.dir;
          }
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
    } else if (fm.job.type !== 'chase') {
      fm.moving = false;
      if (typeof fm.job.faceTargetNx === 'number') {
        fm.dir = fm.job.faceTargetNx >= fm.nx ? 1 : -1;
        fm.facing = fm.dir;
      }
    }

    fm.job.workLeft = Math.max(0, fm.job.workLeft - dt);

    if (fm.job.workLeft <= 0) {
      const doneJob = fm.job;
      if (doneJob.endPos) {
        fm.nx = doneJob.endPos.nx;
        fm.ny = doneJob.endPos.ny;
      }
      fm.job = null;
      fm.waypoints = [];
      fm.moving = false;
      doneJob.onComplete?.();
      if (!fm.job && fm.sowQueue.length > 0 && !this.seasonEnded) {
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

      // ---- 1. Birds: Lv 4-5 intercept mid-air BEFORE landing; Lv 2-3 scan after landing (1.70s slow vs 0.38s fast); unrecognized show '?'!
      rt.turretCooldown = Math.max(0, (rt.turretCooldown || 0) - dt);
      const bSpec = getBirdDefenseSpec(up.birdDefense || 0);

      for (const b of rt.birds) {
        b.age += dt;
        if (b.state === 'fly') {
          if (typeof b.startU === 'number' && typeof b.destU === 'number') {
            const p = Math.min(1, b.age / 1.35);
            const ease = 1 - (1 - p) * (1 - p);
            b.u = b.startU + (b.destU - b.startU) * ease;
            b.v = b.startV + (b.destV - b.startV) * ease;
          }
          // Pre-Landing Sky Radar (Lv 4) & Foundation Guardian Drone (Lv 5) intercept birds MID-AIR before touchdown (0% crop loss)!
          if (bSpec.preLand && !b.skyChecked && b.age >= (0.68 + bSpec.reactionSec) && (rt.turretCooldown || 0) <= 0) {
            b.skyChecked = true;
            this.tryAutoBirdDefense(f, rt, b);
          }
          if (b.state === 'fly' && b.age >= 1.48) {
            b.state = 'peck';
            b.peckAge = 0;
            b.untreatedAge = 0;
            b.peckTimer = 6.4;
            b.killsDone = 0;
          }
        } else if (b.state === 'peck' && !rt.harvestReady) {
          b.peckAge = (b.peckAge || 0) + dt;
          // At Lv 2 (reactionSec=1.70s), bird lands & nibbles briefly while scanned; at Lv 3 (0.38s), blasted right on touchdown!
          const fastTouchdownShield = bSpec.hasAI && bSpec.reactionSec <= 0.5 && !b.earthChecked && (rt.turretCooldown || 0) <= 0;
          if (bSpec.hasAI && !b.earthChecked && b.peckAge >= bSpec.reactionSec && (rt.turretCooldown || 0) <= 0) {
            b.earthChecked = true;
            this.tryAutoBirdDefense(f, rt, b);
          }
          if (b.state === 'peck') {
            const activeChase = Boolean(
              b.beingShooed &&
              this.farmer?.job?.type === 'chase' &&
              this.farmer.job.arrived &&
              this.farmer.job.fieldIdx === idx &&
              (!this.farmer.job.birdId || this.farmer.job.birdId === b.id),
            );

            if (activeChase) {
              // Evading bird darts/hops around the field every ~0.45s while the farmer chases close behind waving hands!
              const cLoss = dt * 0.055;
              rt.stress += cLoss;
              rt.lossByCause.birds += cLoss;

              b.evadeTimer = (b.evadeTimer ?? 0) - dt;
              if (b.evadeTimer <= 0 || typeof b.evadeU !== 'number') {
                b.evadeTimer = 0.43 + Math.random() * 0.08;
                let candU = b.u;
                let candV = b.v;
                for (let tries = 0; tries < 5; tries++) {
                  const ang = Math.random() * Math.PI * 2;
                  candU = clampVal(b.u + (0.22 + Math.random() * 0.14) * Math.cos(ang), 0.16, 0.84);
                  candV = clampVal(b.v + (0.16 + Math.random() * 0.12) * Math.sin(ang), 0.22, 0.80);
                  if (Math.hypot(candU - b.u, candV - b.v) >= 0.15) break;
                }
                if (Math.hypot(candU - b.u, candV - b.v) < 0.12) {
                  candU = b.u < 0.5 ? 0.70 : 0.30;
                  candV = b.v < 0.5 ? 0.66 : 0.34;
                }
                b.evadeU = candU;
                b.evadeV = candV;
              }

              const du = b.evadeU - b.u;
              const dv = b.evadeV - b.v;
              const d = Math.hypot(du, dv);
              if (d > 0.003) {
                const stepB = Math.min(d, dt * 0.56);
                b.u += (du / d) * stepB;
                b.v += (dv / d) * stepB;
                if (Math.abs(du) > 0.002) b.facing = du >= 0 ? 1 : -1;
              }

              const fm = this.farmer;
              const birdNorm = this.fieldNorm(idx, b.u, b.v);
              const toDx = birdNorm.nx - fm.nx;
              const toDy = birdNorm.ny - fm.ny;
              const toDist = Math.hypot(toDx, toDy);
              const closeRange = 0.026;
              if (toDist > closeRange) {
                const stepF = Math.min(toDist - closeRange, dt * (FARMER_SPEED * 0.96));
                fm.nx += (toDx / toDist) * stepF;
                fm.ny += (toDy / toDist) * stepF;
                fm.moving = stepF > 0.0003;
              } else {
                fm.moving = false;
              }
              if (Math.abs(toDx) > 0.001) {
                fm.dir = toDx >= 0 ? 1 : -1;
                fm.facing = fm.dir;
              }
              fm.job.faceTargetNx = birdNorm.nx;
            } else {
              if (!b.beingShooed) {
                b.untreatedAge = (b.untreatedAge || 0) + dt;
              }
              const birdAccel = b.beingShooed ? 1 : (1 + Math.min(1.5, (b.untreatedAge || 0) * 0.065));
              if (!fastTouchdownShield) {
                const bLoss = dt * (b.beingShooed ? 0.055 : 0.035 * birdAccel);
                rt.stress += bLoss;
                rt.lossByCause.birds += bLoss;
              }
              if (typeof b.targetSpot !== 'number' || !rt.planted[b.targetSpot] || rt.spotState[b.targetSpot] === 'dead') {
                const live = this.findLiveSpots(rt);
                b.targetSpot = live.length ? live[Math.floor(Math.random() * live.length)] : null;
              }
              if (typeof b.targetSpot === 'number' && !b.beingShooed) {
                const sc = spotCoords(b.targetSpot);
                const sdx = sc.u - b.u;
                b.u += sdx * Math.min(1, dt * 3.0);
                b.v += (sc.v - b.v) * Math.min(1, dt * 3.0);
                b.peckTimer = (b.peckTimer ?? 6.4) - dt * birdAccel;
                if (b.peckTimer <= 0) {
                  const killed = this.killPlantSpot(rt, b.targetSpot, 'bird-kill');
                  b.killsDone = (b.killsDone || 0) + 1;
                  if (killed) {
                    rt.diag = b.aiMissed
                      ? tr('Uccello "?" non riconosciuto ha beccato una pianta! Cliccalo per aggiungerlo al Training Set!', 'Unrecognized "?" bird killed a plant! Click it to add its snapshot to your Training Set!')
                      : tr('Un uccello ha beccato una pianta (-1)! Toccalo o potenzia il Sistema Anti-Uccelli!', 'A bird killed a plant (-1)! Tap it or upgrade Bird Deterrent in the Shop!');
                  }
                  if (b.killsDone >= 2) {
                    b.leaving = true;
                    b.state = 'flee';
                    b.fleeVx = b.u < 0.5 ? -0.30 : 0.30;
                  } else {
                    const remaining = this.findLiveSpots(rt);
                    b.targetSpot = remaining.length ? remaining[Math.floor(Math.random() * remaining.length)] : null;
                    b.peckTimer = Math.max(4.5, 6.5 + rt.killedByBirds * 1.5 - Math.min(2.2, (b.untreatedAge || 0) * 0.12));
                  }
                  this.renderDock();
                }
              }
            }
          }
        } else if (b.state === 'deterred') {
          b.deterTtl = (b.deterTtl ?? 0.95) - dt;
          b.v -= dt * 0.07;
          if (rt.activeFx) {
            rt.activeFx.targetU = b.u;
            rt.activeFx.targetV = b.v;
          }
          if (b.deterTtl <= 0) {
            b.leaving = true;
            b.state = 'flee';
          }
        } else if (b.state === 'flee') {
          b.u += (b.fleeVx || 0) * dt;
          b.v -= dt * 0.72;
        }
      }
      rt.birds = rt.birds.filter((b) => !(b.state === 'flee' && (b.v < -0.22 || b.u < -0.25 || b.u > 1.25)) && b.age < 24);

      // ---- 1B. Harmless Farm Visitors (Leaves, Pollinating Bee, Hedgehog) -> trigger 15s FALSE ALARM if no negative example!
      if (!Array.isArray(rt.visitors)) rt.visitors = [];
      const isPart2 = Boolean(this.farm?.part2Unlocked);
      if (!isPart2) {
        rt.nutTimer = 9999;
        rt.nutAlert = false;
        rt.nutPending = false;
        rt.autoNut = null;
        rt.nutUrgency = 0;
        rt.nutAge = 0;
        rt.nutDmg = 0;
      } else if (Array.isArray(rt.nutThresholds) && rt.nutThresholds.length === 0) {
        rt.nutThresholds = crop.soilComplexity >= 2
          ? [0.24 + (idx % 2) * 0.04, 0.64 + (idx % 2) * 0.04]
          : [0.46 + (idx % 2) * 0.04];
        if ((rt.nutTimer || 0) >= 9000) rt.nutTimer = 0;
      }

      for (const v of rt.visitors) {
        v.age = (v.age || 0) + dt;
        v.ttl -= dt;
        if (v.falseAlarm || v.misfire) {
          // Keep misfiring visitor hovering on the field for the full ~15s jam while turret periodically misfires!
          v.u = clampVal((v.misfireU ?? v.u) + Math.sin(v.age * 3.4) * 0.045, 0.18, 0.82);
          v.misfirePulse = (v.misfirePulse ?? 1.4) - dt;
          if (v.misfirePulse <= 0) {
            v.misfirePulse = 1.55;
            if (!rt.activeFx || rt.activeFx.falseAlarm) {
              const faTool = up.birdDefense >= 4 ? 'sky_interceptor' : up.birdDefense >= 3 ? 'laser' : 'sound';
              rt.activeFx = { type: faTool, ttl: 0.95, maxTtl: 0.95, targetU: v.u, targetV: v.v, falseAlarm: true };
            }
          }
        } else {
          v.u += v.vx * dt;
        }
        if (isPart2 && !v.checked && bSpec.hasAI && !bSpec.foundation && v.u >= 0.24 && v.u <= 0.76 && (rt.turretCooldown || 0) <= 0) {
          v.checked = true;
          const cls = classifyBirdSnapshot(v.snap, getBirdSamples(f));
          if (cls.pred === 'bird') {
            v.falseAlarm = true;
            v.misfire = true;
            v.misfireU = clampVal(v.u, 0.24, 0.76);
            v.misfirePulse = 1.4;
            v.ttl = 15.0;
            rt.turretCooldown = 15.0;
            // Make a real bird swoop in almost immediately while the turret is jammed!
            const curBirdCd = typeof rt.birdCooldown === 'number' ? rt.birdCooldown : (rt.nextBirdIn ?? 8.0);
            rt.birdCooldown = Math.min(curBirdCd, 1.8 + Math.random() * 1.6);
            rt.nextBirdIn = rt.birdCooldown;

            const faTool = up.birdDefense >= 4 ? 'sky_interceptor' : up.birdDefense >= 3 ? 'laser' : 'sound';
            rt.activeFx = { type: faTool, ttl: 1.25, maxTtl: 1.25, targetU: v.u, targetV: v.v, falseAlarm: true };
            const effFalsePen = this.coins < 0
              ? Math.max(8, Math.round(FALSE_ALARM_PENALTY * 0.35))
              : FALSE_ALARM_PENALTY;
            this.spendCoins(effFalsePen, true);
            rt.stress += 0.05;
            rt.lossByCause.birds += 0.05;
            rt.diag = tr(
              `FALSO ALLARME! La torretta si è inceppata per 15s su un visitatore innocuo (-${effFalsePen} monete): clicca "FALSO ALLARME!" per aggiungere −NON UCCELLO!`,
              `FALSE ALARM! Turret jammed for 15s on a harmless visitor (-${effFalsePen} coins) — click "FALSE ALARM!" to add a −NOT A BIRD negative example!`,
            );
            this.renderDock();
          }
        }
      }
      rt.visitors = rt.visitors.filter((v) => v.ttl > 0 && v.u > -0.15 && v.u < 1.15);

      const liveBirds = rt.birds.filter((b) => b.state === 'fly' || b.state === 'peck');
      if (liveBirds.length > 0) {
        const maxBirdAge = Math.max(...liveBirds.map((b) => b.untreatedAge || 0));
        rt.birdUrgency = clampVal(0.18 + maxBirdAge * 0.048 + (liveBirds.length - 1) * 0.18, 0.18, 1.0);
      } else {
        rt.birdUrgency = 0;
      }

      // ---- 2. Field-Wide Fungus Warning (accelerating spread & damage the longer it stays untreated!)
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
            if (crop.soilComplexity === 1) rt.stressorCooldown = 2.4;
            this.renderDock();
          }
        } else {
          rt.fungus.spotScale = 1;
          if (!rt.harvestReady && !rt.fungusPending) {
            rt.fungus.age = (rt.fungus.age || 0) + dt;
            const fungAccel = 1 + Math.min(2.2, rt.fungus.age * 0.085);
            rt.fungus.spread = Math.min(1, (rt.fungus.spread ?? 0.25) + dt * 0.028 * fungAccel);
            const fLoss = dt * 0.036 * fungAccel;
            rt.stress += fLoss;
            rt.fungus.dmg = (rt.fungus.dmg || 0) + fLoss;
            rt.lossByCause.fungus += fLoss;
            rt.fungus.severity = clampVal(0.16 + rt.fungus.age * 0.042 + rt.fungus.dmg * 0.28, 0.16, 1.0);
            const killAccel = 1 + Math.min(1.6, rt.fungus.age * 0.065);
            rt.fungus.killTimer = (rt.fungus.killTimer ?? 9.8) - dt * killAccel;
            if (rt.fungus.killTimer <= 0) {
              rt.fungus.killTimer = Math.max(5.2, 10.2 - Math.min(4.5, rt.fungus.age * 0.18));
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

      // ---- 3. Field-Wide Dryness & Nutrient Warnings (accelerating untreated stress & escalating ! -> red ! -> red !!)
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
              rt.dryAge = 0;
              rt.dryDmg = 0;
              rt.drySpotScale = 1;
              if (crop.soilComplexity === 1) rt.stressorCooldown = 2.4;
              this.renderDock();
            }
          }
        } else {
          rt.drySpotScale = 1;
          if (!rt.harvestReady && !rt.dryPending) {
            rt.dryAge = (rt.dryAge || 0) + dt;
            const dryAccel = 1 + Math.min(2.2, rt.dryAge * 0.08);
            const dLoss = dt * 0.032 * dryAccel;
            rt.stress += dLoss;
            rt.dryDmg = (rt.dryDmg || 0) + dLoss;
            rt.lossByCause.dry += dLoss;
            rt.dryUrgency = clampVal(0.16 + rt.dryAge * 0.042 + rt.dryDmg * 0.28, 0.16, 1.0);
          }
        }
      } else {
        rt.dryUrgency = 0;
        rt.dryAge = 0;
        rt.dryDmg = 0;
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
              rt.nutAge = 0;
              rt.nutDmg = 0;
              rt.nutSpotScale = 1;
              this.renderDock();
            }
          }
        } else {
          rt.nutSpotScale = 1;
          if (!rt.harvestReady && !rt.nutPending) {
            rt.nutAge = (rt.nutAge || 0) + dt;
            const nutAccel = 1 + Math.min(2.2, rt.nutAge * 0.08);
            const nLoss = dt * 0.029 * nutAccel;
            rt.stress += nLoss;
            rt.nutDmg = (rt.nutDmg || 0) + nLoss;
            rt.lossByCause.nut += nLoss;
            rt.nutUrgency = clampVal(0.16 + rt.nutAge * 0.042 + rt.nutDmg * 0.28, 0.16, 1.0);
          }
        }
      } else {
        rt.nutUrgency = 0;
        rt.nutAge = 0;
        rt.nutDmg = 0;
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

      if (typeof rt.birdCooldown !== 'number') {
        rt.birdCooldown = typeof rt.nextBirdIn === 'number' ? rt.nextBirdIn : 4.5;
      }
      // While no plants are sown yet, advance already-passed soil/fungus windows & keep first bird ready in 3.5–5.5s!
      if (plantedCount < 3) {
        while (rt.dryWavesDone < rt.dryThresholds.length && seasonProg > rt.dryThresholds[rt.dryWavesDone] + 0.10) rt.dryWavesDone += 1;
        while (rt.nutWavesDone < rt.nutThresholds.length && seasonProg > rt.nutThresholds[rt.nutWavesDone] + 0.10) rt.nutWavesDone += 1;
        while (rt.fungusSpawned < rt.fungusThresholds.length && seasonProg > rt.fungusThresholds[rt.fungusSpawned] + 0.10) rt.fungusSpawned += 1;
      }
      if (plantedCount === 0 && rt.birdCooldown < 100) {
        rt.birdCooldown = clampVal(rt.birdCooldown, 3.5, 5.5);
        rt.nextBirdIn = rt.birdCooldown;
      }

      // ---- 5. Stressor Director:
      if (rt.stressorCooldown > 0) rt.stressorCooldown = Math.max(0, rt.stressorCooldown - dt);
      const maxConcurrent = crop.soilComplexity === 1 ? 1 : (crop.soilComplexity === 2 ? 2 : 3);
      const countSoilFungusIssues = () =>
        (rt.fungus ? 1 : 0) +
        (rt.dryAlert ? 1 : 0) +
        (rt.nutAlert ? 1 : 0);
      const canSpawnSoilFungus = () =>
        countSoilFungusIssues() < maxConcurrent && (crop.soilComplexity >= 2 || (rt.stressorCooldown || 0) <= 0);

      if (plantedCount >= 3 && !this.seasonEnded && seasonProg < 0.90) {
        if (!rt.dryAlert && canSpawnSoilFungus() && rt.dryWavesDone < rt.dryThresholds.length && seasonProg >= rt.dryThresholds[rt.dryWavesDone]) {
          rt.dryWavesDone += 1;
          rt.dryAlert = true;
          rt.dryPending = false;
          rt.dryAge = 0;
          rt.dryDmg = 0;
          rt.dryUrgency = 0.18;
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

        if (isPart2 && (rt.nutTimer || 0) < 900 && !rt.nutAlert && canSpawnSoilFungus() && rt.nutWavesDone < rt.nutThresholds.length && seasonProg >= rt.nutThresholds[rt.nutWavesDone]) {
          rt.nutWavesDone += 1;
          rt.nutAlert = true;
          rt.nutPending = false;
          rt.nutAge = 0;
          rt.nutDmg = 0;
          rt.nutUrgency = 0.18;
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

        if (!rt.fungus && canSpawnSoilFungus() && rt.fungusSpawned < rt.fungusThresholds.length && seasonProg >= rt.fungusThresholds[rt.fungusSpawned]) {
          rt.fungusSpawned += 1;
          const hasAllChems = (up.fungicide + 1) >= crop.fungusStrains;
          rt.fungus = {
            strains: crop.fungusStrains,
            age: 0,
            dmg: 0,
            spread: 0.25,
            severity: 0.18,
            killTimer: 9.8,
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
      }

      // Birds: first bird arrives 3.5–5.5s after sowing starts; subsequent birds every 5.0–8.5s (3x faster during active False Alarms!),
      // allowing up to 2 simultaneous birds once seededFrac >= 0.5!
      if (plantedCount >= 1 && !this.seasonEnded && seasonProg < 0.93) {
        const hasMisfire = (rt.turretCooldown || 0) > 0 || rt.visitors.some((vis) => vis.falseAlarm || vis.misfire);
        const maxBirds = (rt.seededFrac >= 0.5 || crop.birds.length >= 3 || hasMisfire) ? 2 : 1;
        const activeBirdCount = rt.birds.filter((b) => b.state === 'fly' || b.state === 'peck').length;
        rt.birdCooldown -= dt * (hasMisfire ? 3.0 : 1.0);
        rt.nextBirdIn = rt.birdCooldown;

        if (rt.birdCooldown <= 0 && activeBirdCount < maxBirds) {
          const minBirdCd = Math.max(4.6, 5.4 - (crop.soilComplexity - 1) * 0.25);
          const spanBirdCd = Math.max(2.2, 3.1 - (crop.soilComplexity - 1) * 0.25);
          rt.birdCooldown = minBirdCd + Math.random() * spanBirdCd;
          rt.nextBirdIn = rt.birdCooldown;

          const birdPool = isPart2 ? crop.birds : ['crow'];
          const samples = getBirdSamples(f);
          const posBirds = samples.filter((s) => s.label === 'bird' && s.kind === 'bird');
          const unseenSp = birdPool.filter((s) => !posBirds.some((p) => p.species === s));
          const sp = (isPart2 && up.birdDefense >= 2 && up.birdDefense < 5 && unseenSp.length > 0 && Math.random() < 0.78)
            ? unseenSp[Math.floor(Math.random() * unseenSp.length)]
            : birdPool[Math.floor(Math.random() * birdPool.length)];

          // Pick snapshot features (bg, dir, scale) so fresh installs experience 2-3 clear generalization steps!
          let snapBg = Math.random() < 0.5 ? 'earth' : 'sky';
          let snapDir = Math.random() < 0.5 ? 'right' : 'left';
          let snapScale = Math.random() < 0.5 ? 'large' : 'small';
          if (isPart2 && up.birdDefense >= 2 && up.birdDefense < 5) {
            if (posBirds.length === 0) {
              snapBg = up.birdDefense >= 4 ? 'sky' : 'earth';
              snapDir = 'right';
              snapScale = 'large';
            } else if (!posBirds.some((p) => p.bg === 'sky')) {
              snapBg = 'sky';
              snapDir = posBirds[0].dir || 'right';
              snapScale = posBirds[0].scale || 'large';
            } else if (!posBirds.some((p) => p.bg === 'earth')) {
              snapBg = 'earth';
              snapDir = posBirds[0].dir || 'right';
              snapScale = posBirds[0].scale || 'large';
            } else if (!posBirds.some((p) => p.dir === 'left')) {
              snapDir = 'left';
              snapScale = !posBirds.some((p) => p.scale === 'small') ? 'small' : 'large';
            } else if (!posBirds.some((p) => p.dir === 'right')) {
              snapDir = 'right';
              snapScale = !posBirds.some((p) => p.scale === 'small') ? 'small' : 'large';
            } else if (!posBirds.some((p) => p.scale === 'small')) {
              snapScale = 'small';
            } else if (!posBirds.some((p) => p.scale === 'large')) {
              snapScale = 'large';
            }
          }

          const live = this.findLiveSpots(rt);
          const pickSpot = live.length ? live[Math.floor(Math.random() * live.length)] : Math.floor(Math.random() * PLANT_SPOTS);
          const sc = spotCoords(pickSpot);
          const destU = clampVal(sc.u + (Math.random() - 0.5) * 0.14, 0.18, 0.82);
          const destV = clampVal(sc.v + (Math.random() - 0.5) * 0.12, 0.24, 0.78);
          const startU = snapDir === 'right' ? Math.max(0.04, destU - 0.24) : Math.min(0.96, destU + 0.24);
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
            facing: snapDir === 'left' ? -1 : 1,
            scale: snapScale,
            snap: { kind: 'bird', species: sp, bg: snapBg, dir: snapDir, scale: snapScale },
            aiMissed: false,
            targetSpot: pickSpot,
            peckTimer: 6.4,
            killsDone: 0,
            beingShooed: false,
            leaving: false,
            state: 'fly',
            skyChecked: false,
            earthChecked: false,
            age: 0,
            untreatedAge: 0,
            hp: sp === 'vip' ? 2 : 1,
          };
          rt.birds.push(bird);
          if (up.birdDefense === 0) {
            rt.diag = hasMisfire
              ? tr('Un uccello approfitta del Falso Allarme! Scaccialo o addestra subito −NON UCCELLO!', 'A real bird is exploiting the False Alarm! Shoo it or train −NOT A BIRD fast!')
              : tr('Un uccello entra nel campo! Toccalo per scacciarlo o compra lo Spaventapasseri!', 'A bird is flying onto the field! Tap it to shoo it off or buy a Digital Scarecrow!');
            if (!this.farmer?.tip && (this.farmer?.tipCooldown ?? 0) < 6) {
              this.maybeTriggerFarmerTip('birdDefense');
            }
          } else if (hasMisfire) {
            rt.diag = tr(
              'Uccello vero in attacco mentre la torretta è bloccata dal Falso Allarme! Clicca "FALSO ALLARME!" per sbloccarla!',
              'Real bird attacking while the turret is jammed by the False Alarm! Click "FALSE ALARM!" to unjam it!',
            );
          }
          this.renderDock();
        }

        // Harmless Visitors (Leaves / Pollinating Bee / Friendly Hedgehog) -> test negative decision boundary in Part 2 when AI is active!
        if (isPart2 && plantedCount >= 3 && seasonProg < 0.90 && up.birdDefense >= 2 && up.birdDefense < 5) {
          rt.nextVisitorIn = (rt.nextVisitorIn ?? 8.5) - dt;
          if (rt.nextVisitorIn <= 0 && (!rt.visitors || rt.visitors.length === 0) && (rt.turretCooldown || 0) <= 0) {
            rt.nextVisitorIn = 9.5 + Math.random() * 4.0;
            const samples = getBirdSamples(f);
            const posBirds = samples.filter((s) => s.label === 'bird' && s.kind === 'bird');
            if (posBirds.length > 0) {
              const needSkyNeg = posBirds.some((s) => s.bg === 'sky') && !samples.some((s) => s.label === 'nobird' && s.kind === 'visitor' && s.bg === 'sky');
              const needEarthNeg = posBirds.some((s) => s.bg === 'earth') && !samples.some((s) => s.label === 'nobird' && s.kind === 'visitor' && s.bg === 'earth');
              let vType = 'leaves';
              if (needEarthNeg && !needSkyNeg) vType = 'hedgehog';
              else if (needSkyNeg && !needEarthNeg) vType = Math.random() < 0.5 ? 'bee' : 'leaves';
              else vType = ['leaves', 'bee', 'hedgehog'][Math.floor(Math.random() * 3)];
              const vBg = vType === 'hedgehog' ? 'earth' : 'sky';
              const fromLeft = Math.random() < 0.5;
              rt.visitors.push({
                id: (rt.visitorSeq = (rt.visitorSeq || 1) + 1),
                visitor: vType,
                bg: vBg,
                u: fromLeft ? 0.04 : 0.96,
                v: vBg === 'sky' ? 0.34 + Math.random() * 0.22 : 0.62 + Math.random() * 0.18,
                vx: fromLeft ? 0.15 : -0.15,
                ttl: 8.5,
                age: 0,
                checked: false,
                falseAlarm: false,
                misfire: false,
                snap: { kind: 'visitor', visitor: vType, bg: vBg, dir: fromLeft ? 'right' : 'left', scale: 'small' },
              });
            }
          }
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
        rt.visitors = [];
        rt.turretCooldown = 0;
        rt.birdUrgency = 0;
        rt.fungus = null;
        rt.fungusPending = false;
        rt.fungusFx = 0;
        rt.dryAlert = false;
        rt.dryPending = false;
        rt.autoDry = null;
        rt.dryUrgency = 0;
        rt.dryAge = 0;
        rt.dryDmg = 0;
        rt.nutAlert = false;
        rt.nutPending = false;
        rt.autoNut = null;
        rt.nutUrgency = 0;
        rt.nutAge = 0;
        rt.nutDmg = 0;
        this.updateFieldSummaryStats(rt);

        const yInfo = this.computeFieldHarvestYield(f, rt);
        if (yInfo.rawCoins <= 0 || yInfo.yieldPct <= 0) {
          zeroFields += 1;
          rt.harvested = true;
          rt.harvestReady = false;
          rt.ruined = false;
          rt.fieldCrates = 0;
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
    bird.aiMissed = false;
    bird.leaving = true;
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

  tryAutoBirdDefense(field, rt, bird) {
    if (!bird || bird.state === 'flee' || bird.state === 'deterred') return;
    const up = field.upgrades;
    const spec = getBirdDefenseSpec(up.birdDefense || 0);
    const bInfo = BIRD_TYPES[bird.type] || BIRD_TYPES.crow;
    const bName = isEn() ? bInfo.nameEn : bInfo.name;

    if (spec.foundation) {
      this.deterBirdWithTool(rt, bird, 'drone', tr(`Drone Guardiano Autonomo intercetta in volo ${bName}!`, `Autonomous Guardian Drone intercepts ${bName} mid-air!`));
      return;
    }
    if (!spec.hasAI || (rt.turretCooldown || 0) > 0) return;

    const snap = bird.snap || {
      kind: 'bird',
      species: bird.type,
      bg: bird.state === 'fly' ? 'sky' : 'earth',
      dir: bird.facing === -1 ? 'left' : 'right',
      scale: bird.scale || 'large',
    };
    bird.snap = snap;

    const cls = classifyBirdSnapshot(snap, getBirdSamples(field));
    if (cls.pred !== 'bird') {
      // If preLand missed in mid-air because sky wasn't covered yet, let it land and show '?'!
      bird.aiMissed = true;
      rt.diag = `${tr('IA non riconosce l\'uccello (?): cliccalo per aggiungere la foto al Training Set!', 'AI missed this bird (?): click it to add its snapshot to your Training Set!')}`;
      this.renderDock();
      return;
    }

    bird.aiMissed = false;
    const tool = bestDefenseForBird(up.birdDefense, bird.type);
    if (!tool) {
      const why = isEn() ? bInfo.immuneNoteEn : bInfo.immuneNote;
      rt.diag = why || tr('Potenzia il Sistema Anti-Uccelli nel Negozio!', 'Upgrade Bird Deterrent in the Shop!');
      this.renderDock();
      return;
    }
    const modeNote = spec.preLand
      ? tr(`Radar Pre-Atterraggio → ${bName} intercettato in volo (0 danni)!`, `Pre-Landing Sky Radar → ${bName} intercepted mid-air (0 loss)!`)
      : tr(`IA Uccelli → ${bName} riconosciuto e scacciato!`, `Bird AI → ${bName} recognized & deterred!`);
    this.deterBirdWithTool(rt, bird, tool, modeNote);
    this.renderDock();
  }

  handleVisitorTap(fieldIdx, visitorId = null) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || this.seasonEnded || rt.ruined || rt.harvested) return;
    const vis = visitorId
      ? rt.visitors?.find((x) => x.id === visitorId)
      : rt.visitors?.find((x) => x.falseAlarm || x.misfire);
    if (!vis) return;
    const snap = vis.snap || { kind: 'visitor', visitor: vis.visitor, bg: vis.bg, dir: 'right', scale: 'small' };
    this.openBirdTrainerForField(fieldIdx, snap, () => {
      const curRt = this.runtime?.[fieldIdx];
      if (!curRt) return;
      vis.falseAlarm = false;
      vis.misfire = false;
      vis.ttl = Math.min(vis.ttl, 0.9);
      curRt.turretCooldown = 0;
      curRt.diag = tr(
        'Esempio negativo (−NON UCCELLO) aggiunto! La difesa non sparerà più ai visitatori innocui su questo sfondo.',
        'Negative example (−NOT A BIRD) added! The deterrent will stop false-alarming on this background.',
      );
      for (const b of curRt.birds) {
        this.tryAutoBirdDefense(f, curRt, b);
      }
      this.renderDock();
    });
  }

  handleBirdTap(fieldIdx, birdId) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || rt.ruined || rt.harvested) return;
    const bird = rt.birds.find((b) => b.id === birdId && b.state !== 'flee' && b.state !== 'deterred');
    if (!bird || bird.beingShooed) return;

    const defLv = f.upgrades.birdDefense || 0;
    const spec = getBirdDefenseSpec(defLv);
    const snap = bird.snap || {
      kind: 'bird',
      species: bird.type,
      bg: bird.state === 'fly' ? 'sky' : 'earth',
      dir: bird.facing === -1 ? 'left' : 'right',
      scale: bird.scale || 'large',
    };
    bird.snap = snap;

    // Lv 2..4 AI Deterrent: clicking an unrecognized ('?') bird opens the Central Computer Snapshot Trainer!
    if (spec.hasAI && !spec.foundation) {
      const cls = classifyBirdSnapshot(snap, getBirdSamples(f));
      if (bird.aiMissed || cls.pred !== 'bird') {
        bird.aiMissed = true;
        this.openBirdTrainerForField(fieldIdx, snap, () => {
          const curRt = this.runtime?.[fieldIdx];
          if (!curRt) return;
          const liveB = curRt.birds.find((x) => x.id === bird.id && x.state !== 'flee' && x.state !== 'deterred');
          if (liveB) {
            const tool = bestDefenseForBird(f.upgrades.birdDefense, liveB.type);
            if (tool) {
              const bInfo = BIRD_TYPES[liveB.type] || BIRD_TYPES.crow;
              const bName = isEn() ? bInfo.nameEn : bInfo.name;
              this.deterBirdWithTool(curRt, liveB, tool, tr(`Training Set aggiornato → ${bName} riconosciuto e scacciato!`, `Training Set updated → ${bName} recognized & deterred!`));
            } else {
              liveB.aiMissed = false;
              const bInfo = BIRD_TYPES[liveB.type] || BIRD_TYPES.crow;
              curRt.diag = (isEn() ? bInfo.immuneNoteEn : bInfo.immuneNote) || tr('Potenzia la difesa per scacciare questa specie!', 'Upgrade deterrent hardware to scare this species!');
            }
          }
          this.renderDock();
        });
        return;
      }
    }

    // Lv 1 Digital Scarecrow (manual 1-click remote) or manual backup fire when hardware can scare this bird!
    const machineTool = defLv >= 1 ? bestDefenseForBird(defLv, bird.type) : null;
    if (machineTool) {
      rt.stress += 0.055;
      if (rt.lossByCause) rt.lossByCause.birds += 0.055;
      this.deterBirdWithTool(rt, bird, machineTool, tr('Spaventapasseri / difesa attivata contro l\'uccello!', 'Deterrent triggered against the bird!'));
      this.renderInfoTab();
      this.renderDock();
      return;
    }

    if (this.farmer && this.farmer.job) {
      this.flashFarmerBusy();
      return;
    }

    // Lv 0 Farmer on Foot (or hardware-immune bird): farmer runs up to chase the evading bird with waving hands!
    if (bird.state === 'fly') {
      bird.state = 'peck';
      bird.u = typeof bird.destU === 'number' ? bird.destU : bird.u;
      bird.v = typeof bird.destV === 'number' ? bird.destV : Math.max(0.24, bird.v);
    }
    bird.beingShooed = true;
    const standU = clampVal(bird.u + (bird.u > 0.5 ? -0.09 : 0.09), 0.10, 0.90);
    const standV = clampVal(bird.v + 0.02, 0.20, 0.84);
    const birdNorm = this.fieldNorm(fieldIdx, bird.u, bird.v);
    rt.diag = tr('Il contadino corre dall\'uccello e agita le braccia per scacciarlo…', 'Farmer running over to chase & shoo the bird by hand…');
    this.renderDock();

    this.assignFarmerJob({
      type: 'chase',
      fieldIdx,
      birdId: bird.id,
      u: standU,
      v: standV,
      faceTargetNx: birdNorm.nx,
      workSec: 2.8,
      onComplete: () => {
        const curRt = this.runtime?.[fieldIdx];
        if (!curRt) return;
        const liveBird = curRt.birds.find((b) => b.id === birdId && b.state !== 'flee' && b.state !== 'deterred');
        if (liveBird) {
          liveBird.beingShooed = false;
          liveBird.hp -= 1;
          curRt.manualBirdChases = (curRt.manualBirdChases || 0) + 1;
          curRt.stress += 0.12;
          if (curRt.lossByCause) curRt.lossByCause.birds += 0.12;
          if (f.upgrades.birdDefense === 0 && curRt.manualBirdChases % 2 === 1 && typeof liveBird.targetSpot === 'number') {
            this.killPlantSpot(curRt, liveBird.targetSpot, 'bird-kill');
          }
          if (liveBird.hp <= 0) {
            liveBird.leaving = true;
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
    const defLv = f.upgrades.birdDefense || 0;
    if (defLv < 1) {
      const target = rt.birds.find((b) => b.state === 'fly' || b.state === 'peck');
      if (target) this.handleBirdTap(fieldIdx, target.id);
      else this.openShop(fieldIdx, 'birdDefense');
      return;
    }
    // If an AI-missed '?' bird is on the field at Lv 2..4, open its snapshot trainer!
    const missedBird = defLv >= 2 && defLv < 5
      ? rt.birds.find((b) => (b.state === 'fly' || b.state === 'peck') && b.aiMissed)
      : null;
    if (missedBird) {
      this.handleBirdTap(fieldIdx, missedBird.id);
      return;
    }
    let scared = 0;
    let blockedNote = '';
    for (const b of rt.birds) {
      if (b.state === 'flee' || b.state === 'deterred') continue;
      const tool = bestDefenseForBird(defLv, b.type);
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
    } else {
      const topTool = ['scarecrow', 'sound', 'laser', 'sky_interceptor', 'drone'][Math.min(4, defLv - 1)];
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
    rt.fieldCrates = 0;
    this.checkAllFieldsHarvested();
  }

  // ------------------------------------------------------------------ Canvas Hit Handling
  onCanvasTap(e) {
    if (!this.el.canvas || !this.el.overlay.hidden) return;
    const r = this.el.canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const hit = this.hitBoxes.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
    if (!hit) {
      this.infoTabOpen = false;
      if (this.el.infoTab) this.el.infoTab.hidden = true;
      return;
    }

    if (hit.kind === 'email') {
      this.openEmail();
      return;
    }
    if (this.phase !== 'growing') return;

    if (hit.kind === 'farmer') {
      if (this.farmer?.job) this.flashFarmerBusy();
      return;
    }
    if (hit.kind === 'farmer-tip') {
      this.openShop(hit.fieldIdx ?? this.selectedField, hit.trackId || null);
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
    } else if (hit.kind === 'visitor') {
      this.handleVisitorTap(hit.fieldIdx, hit.visitorId);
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
      this.infoTabOpen = false;
      if (this.el.infoTab) this.el.infoTab.hidden = true;
      this.renderDock();
    }
  }

  // ------------------------------------------------------------------ Sub-Modal Launchers (Farmer runs to Central Computer Desk first!)
  openFungusLabModal(fieldIdx) { return this.openFungusForField(fieldIdx); }
  openSoilModal(fieldIdx, kind) { return this.openSoilForField(fieldIdx, kind); }
  openBirdAIModal(fieldIdx) { return this.openBirdTrainerForField(fieldIdx); }

  openFungusForField(fieldIdx) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || this.seasonEnded || !rt.fungus || rt.fungus.autoStage || rt.fungusPending || rt.ruined || rt.harvested) return;
    if (f.upgrades.fungusLab < 2 && this.isFarmerBusy(true)) {
      this.flashFarmerBusy();
      return;
    }

    const launchFungusModal = () => {
      const curRt0 = this.runtime?.[fieldIdx];
      if (!curRt0 || this.seasonEnded || !curRt0.fungus || curRt0.fungus.autoStage || curRt0.fungusPending || curRt0.ruined || curRt0.harvested) return;
      if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
      this.overlayKind = 'fungus';
      this.stopSubModal = openFungusLab(this.el.overlay, {
        field: f,
        fieldIdx,
        outbreak: curRt0.fungus,
        part2Unlocked: Boolean(this.farm?.part2Unlocked),
        onSprayed: (killRate) => {
          const curRt = this.runtime?.[fieldIdx];
          if (!curRt || this.seasonEnded || curRt.ruined || curRt.harvested || !curRt.fungus) return;
          this.spendCoins(FUNGUS_SPRAY_COST, true);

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
              curRt.fungus.age = 0;
              curRt.fungus.dmg = 0;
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
              curRt.fungus.age = Math.max(0, (curRt.fungus.age || 0) * 0.5);
              curRt.fungus.severity = Math.max(0.18, curRt.fungus.severity * 0.6);
              curRt.diag = tr('Troppo fungo rimasto: controlla gli assi o compra il nuovo Fungicida!', 'Too many spores survived — check axes or buy Violet/Emerald Fungicide!');
            }
            this.updateFieldSummaryStats(curRt);
            this.renderUI();
          };

          if (f.upgrades.fungusLab < 2) {
            if (this.isFarmerBusy(true)) {
              this.flashFarmerBusy();
              return;
            }
            curRt.fungusPending = true;
            curRt.diag = tr('Il contadino percorre il perimetro del campo spruzzando il fungicida…', 'Farmer running around the field perimeter spraying fungicide…');
            this.assignFarmerJob({
              type: 'spray',
              fieldIdx,
              workSec: 3.8,
              onComplete: applyFungicideResult,
            });
            this.renderUI();
          } else {
            applyFungicideResult();
          }
        },
        onOpenShop: (trkId) => {
          if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
          this.overlayKind = null;
          if (this.el.overlay) this.el.overlay.hidden = true;
          const targetTrack = typeof trkId === 'string' && trkId ? trkId : 'fungusLab';
          this.openShop(fieldIdx, targetTrack);
        },
        onClose: () => {
          this.stopSubModal = null;
          this.overlayKind = null;
          this.renderUI();
        },
      }) || null;
    };

    this.runFarmerToComputerThen(fieldIdx, tr('PC Funghi…', 'Fungus PC…'), launchFungusModal);
  }

  openSoilForField(fieldIdx, kind) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || this.seasonEnded || rt.ruined || rt.harvested) return;
    const isWater = kind === 'dry';
    if ((isWater && (!rt.dryAlert || rt.dryPending || rt.autoDry)) || (!isWater && (!rt.nutAlert || rt.nutPending || rt.autoNut))) return;
    const sysLv = isWater ? f.upgrades.irrigation : f.upgrades.fertilizer;
    if (sysLv < 2 && this.isFarmerBusy(true)) {
      this.flashFarmerBusy();
      return;
    }

    const launchSoilModal = () => {
      const curRt0 = this.runtime?.[fieldIdx];
      if (!curRt0 || this.seasonEnded || curRt0.ruined || curRt0.harvested) return;
      if ((isWater && (!curRt0.dryAlert || curRt0.dryPending || curRt0.autoDry)) || (!isWater && (!curRt0.nutAlert || curRt0.nutPending || curRt0.autoNut))) return;

      if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
      this.overlayKind = 'soil';
      this.stopSubModal = openSoilSampler(this.el.overlay, {
        field: f,
        fieldIdx,
        kind,
        activeCropId: curRt0.cropId || f.cropId,
        seed: this.farm.season * 37 + fieldIdx * 11 + (isWater ? 1 + curRt0.dryWavesDone : 5 + curRt0.nutWavesDone),
        onApplied: (ev) => {
          const curRt = this.runtime?.[fieldIdx];
          if (!curRt || this.seasonEnded || curRt.ruined || curRt.harvested) return;
          if (ev.cost > 0) this.spendCoins(ev.cost, true);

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
            const curSysLv = isWater ? f.upgrades.irrigation : f.upgrades.fertilizer;
            const manualToll = curSysLv === 0 ? 0.24 : curSysLv === 1 ? 0.07 : 0;

            if (isWater) {
              curRt.dryPending = false;
              if (ev.coverage >= 0.58) {
                if (manualToll > 0) {
                  curRt.stress += manualToll;
                  if (curRt.lossByCause) curRt.lossByCause.dry += manualToll;
                }
                curRt.dryAge = 0;
                curRt.dryDmg = 0;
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
                curRt.nutAge = 0;
                curRt.nutDmg = 0;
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

          const curSysLv = isWater ? f.upgrades.irrigation : f.upgrades.fertilizer;
          if (curSysLv < 2) {
            if (this.isFarmerBusy(true)) {
              this.flashFarmerBusy();
              return;
            }
            if (isWater) curRt.dryPending = true;
            else curRt.nutPending = true;
            curRt.diag = isWater
              ? tr('Il contadino percorre il perimetro del campo irrigando a mano (occupato)…', 'Farmer running around the field perimeter watering by hand (occupied)…')
              : tr('Il contadino percorre il perimetro del campo concimando a mano (occupato)…', 'Farmer running around the field perimeter fertilizing by hand (occupied)…');
            this.assignFarmerJob({
              type: isWater ? 'water' : 'fert',
              fieldIdx,
              workSec: 3.8,
              onComplete: finishSoilWork,
            });
            this.renderUI();
          } else {
            finishSoilWork();
          }
        },
        onOpenShop: (trkId) => {
          if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
          this.overlayKind = null;
          if (this.el.overlay) this.el.overlay.hidden = true;
          const fallbackTrack = isWater ? 'irrigation' : 'fertilizer';
          const targetTrack = typeof trkId === 'string' && trkId ? trkId : fallbackTrack;
          this.openShop(fieldIdx, targetTrack);
        },
        onClose: () => {
          this.stopSubModal = null;
          this.overlayKind = null;
          this.renderUI();
        },
      });
    };

    this.runFarmerToComputerThen(
      fieldIdx,
      isWater ? tr('PC Irriga…', 'Water PC…') : tr('PC Concime…', 'Feed PC…'),
      launchSoilModal,
    );
  }

  openBirdTrainerForField(fieldIdx, capture = null, onResolved = null) {
    const f = this.farm.fields[fieldIdx];
    if (!f || (f.upgrades.birdDefense || 0) < 2 || this.phase !== 'growing') return;
    if (this.isFarmerBusy(true)) {
      this.flashFarmerBusy();
      return;
    }

    const launchBirdModal = () => {
      if (this.phase !== 'growing' || !this.farm.fields[fieldIdx]) return;
      if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
      this.overlayKind = 'bird';
      this.stopSubModal = openBirdTrainer(this.el.overlay, {
        field: f,
        fieldIdx,
        capture,
        onResolved,
        onSaved: () => {
          syncBirdModelSummary(f);
          this.app.save();
          const rt = this.runtime?.[fieldIdx];
          if (rt && !this.seasonEnded) {
            for (const b of rt.birds) {
              this.tryAutoBirdDefense(f, rt, b);
            }
          }
        },
        onOpenShop: (trkId) => {
          if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
          this.overlayKind = null;
          if (this.el.overlay) this.el.overlay.hidden = true;
          const targetTrack = typeof trkId === 'string' && trkId ? trkId : 'birdDefense';
          this.openShop(fieldIdx, targetTrack);
        },
        onClose: () => {
          this.stopSubModal = null;
          this.overlayKind = null;
          this.renderUI();
        },
      }) || null;
    };

    this.runFarmerToComputerThen(fieldIdx, tr('PC Uccelli…', 'Bird PC…'), launchBirdModal);
  }

  openEmail() {
    if (!this.pendingEmail || !this.el.overlay) return;
    const { email } = this.pendingEmail;
    let wasAnswered = false;
    let closedHandled = false;
    this.renderStatusBar();

    const st0 = this.app.getState();
    const rewardCoins = CONSULTING_REWARD;
    const effPenalty = computeConsultingPenalty(st0?.coins, CONSULTING_PENALTY);

    const handleFinishOrDismiss = (answered) => {
      if (closedHandled) return;
      closedHandled = true;
      this.stopSubModal = null;
      this.overlayKind = null;

      if (answered) {
        if (this.houseEmailQueue && this.houseEmailQueue.length > 0) {
          const nextEm = this.houseEmailQueue.shift();
          this.pendingEmail = { email: nextEm, ttl: 999 };
          this.renderStatusBar();
          this.openEmail();
          return;
        }
        this.pendingEmail = null;
      }

      if (this.phase === 'house_emails') {
        this.pendingEmail = null;
        this.houseEmailQueue = [];
        this.beginEmergingFromFarmhouse();
        return;
      }
      if (this.phase === 'prep') {
        if (this.winterDoneForSeason !== this.farm.season) {
          this.openWinterBriefing();
        } else {
          this.startSeason();
        }
        return;
      }
      this.renderUI();
    };

    if (this.stopSubModal) this.stopSubModal();
    this.overlayKind = 'email';
    this.stopSubModal = openConsultingModal(this.el.overlay, {
      email,
      rewardCoins,
      penaltyCoins: effPenalty,
      onAnswer: (ok) => {
        wasAnswered = true;
        if (ok) {
          this.farm.consultingRight += 1;
          this.app.earn({ coins: rewardCoins });
          this.syncDebtBadge();
        } else {
          const st = this.app.getState();
          st.coins = Math.round((st.coins || 0) - effPenalty);
          st.totalEarned = Math.max(0, Math.round((st.totalEarned || 0) - effPenalty));
          this.app.save();
          this.syncWalletUI(false);
        }
      },
      onClose: () => {
        handleFinishOrDismiss(wasAnswered);
      },
    });

    // Inject early Close button into consulting card header without editing js/farm/minigames.js!
    const headEl = this.el.overlay?.querySelector('.fm-card-head');
    if (headEl && !headEl.querySelector('#cm-close')) {
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'btn rl-mini';
      closeBtn.id = 'cm-close';
      closeBtn.textContent = tr('Chiudi', 'Close');
      closeBtn.addEventListener('click', () => {
        if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
        if (this.el.overlay) this.el.overlay.hidden = true;
        handleFinishOrDismiss(wasAnswered);
      });
      headEl.appendChild(closeBtn);
    }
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

  applyHarvestResult(fieldIdx, rt, yInfo, payout) {
    rt.harvestingNow = false;
    if (payout > 0) {
      this.app.earn({ coins: payout });
      this.syncDebtBadge();
    }
    const crates = yInfo.yieldPct >= 75 ? 3 : yInfo.yieldPct >= 40 ? 2 : 1;
    rt.fieldCrates = yInfo.yieldPct > 0 ? crates : 0;
    rt.harvested = true;
    rt.harvestReady = false;
    rt.birds = [];
    rt.birdUrgency = 0;
    rt.fungus = null;
    rt.dryAlert = false;
    rt.nutAlert = false;
    rt.diag = tr('Campo raccolto! Casse pronte per la consegna alla casa colonica.', 'Field harvested! Crates stacked & ready to haul to the farmhouse.');
    this.app.save();
    this.checkAllFieldsHarvested();
  }

  harvestField(fieldIdx) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !f.owned || !rt || !rt.harvestReady || rt.harvested || rt.ruined || rt.harvestingNow) return;

    const yInfo = this.computeFieldHarvestYield(f, rt);
    if (yInfo.rawCoins <= 0 || yInfo.yieldPct <= 0) {
      rt.harvested = true;
      rt.harvestReady = false;
      rt.fieldCrates = 0;
      this.checkAllFieldsHarvested();
      return;
    }

    const autoSorted = f.upgrades.autoSorter >= 1;
    if (!autoSorted && this.isFarmerBusy(true)) {
      this.flashFarmerBusy();
      return;
    }

    const launchHarvestModal = () => {
      const curRt = this.runtime?.[fieldIdx];
      if (!curRt || !curRt.harvestReady || curRt.harvested || curRt.ruined || curRt.harvestingNow) return;
      const curAutoSorted = (this.farm.fields[fieldIdx]?.upgrades?.autoSorter || 0) >= 1;
      const crop = yInfo.crop;
      const variantIdx = Number.isInteger(curRt.harvestVariantIdx)
        ? curRt.harvestVariantIdx
        : pickNextHarvestVariantIdx(crop.id, this.farm.season, fieldIdx, f.lastHarvestVariant);
      f.lastHarvestVariant = variantIdx;
      const tree = getHarvestTreeVariant(crop, variantIdx);
      const board = Array(tree.gates.length).fill(null);

      curRt.harvestingNow = true;
      const report = {
        fieldIdx,
        field: f,
        crop,
        tree,
        rawCoins: yInfo.rawCoins,
        yieldPct: yInfo.yieldPct,
        yieldBreakdownHTML: yInfo.yieldBreakdownHTML,
        autoSorted: curAutoSorted,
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
          this.applyHarvestResult(fieldIdx, curRt, yInfo, payout);
        },
        onOpenShop: (trkId) => {
          if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
          this.overlayKind = null;
          if (this.el.overlay) this.el.overlay.hidden = true;
          curRt.harvestingNow = false;
          const targetTrack = typeof trkId === 'string' && trkId ? trkId : 'autoSorter';
          this.openShop(fieldIdx, targetTrack);
          this.renderUI();
        },
        onClose: () => {
          this.stopSubModal = null;
          this.overlayKind = null;
          curRt.harvestingNow = false;
          this.renderUI();
        },
      });
    };

    if (!autoSorted) {
      this.runFarmerToComputerThen(fieldIdx, tr('PC Raccolto…', 'Harvest PC…'), launchHarvestModal);
    } else {
      launchHarvestModal();
    }
  }

  checkAllFieldsHarvested() {
    if (!this.runtime) return;
    const ownedRts = this.farm.fields
      .map((f, idx) => (f.owned ? this.runtime[idx] : null))
      .filter(Boolean);
    if (ownedRts.length > 0 && ownedRts.every((r) => r.harvested)) {
      if (this.phase === 'growing') {
        this.beginEndOfSeasonHaul();
      }
    } else {
      this.renderUI();
    }
  }

  // ------------------------------------------------------------------ End-of-Season: Crate-Stacking Haul -> Farmhouse Emails -> Emerging -> Winter!
  beginEndOfSeasonHaul() {
    this.phase = 'hauling';
    this.haulSteps = [];
    this.haulPickupWait = 0;
    this.haulElapsed = 0;
    this.pendingNextYear = false;

    const door = this.doorNorm();
    if (!this.farmer) {
      const p0 = this.fieldNorm(0, 0.5, 0.6);
      this.farmer = {
        fieldIdx: 0, nx: p0.nx, ny: p0.ny, dir: 1, facing: 1, moving: false,
        waypoints: [], job: null, sowQueue: [], busyFlash: 0, busyPulse: 0,
        carriedCrates: 0, crateColors: [], perspScale: 1, inHouse: false,
        tip: null, tipCooldown: 10,
      };
    }
    const fm = this.farmer;
    fm.job = null;
    fm.sowQueue = [];
    fm.waypoints = [];
    fm.busyFlash = 0;
    fm.busyPulse = 0;
    fm.tip = null;
    fm.inHouse = false;
    fm.carriedCrates = 0;
    fm.crateColors = [];
    fm.perspScale = this.computeFarmerPerspScale(fm.ny);

    const pickupOrder = [0, 1].filter((idx) => {
      const f = this.farm.fields[idx];
      const rt = this.runtime?.[idx];
      return f?.owned && rt && (rt.fieldCrates || 0) > 0;
    });
    this.haulingHasCrates = pickupOrder.length > 0;

    let curNy = fm.ny;
    for (const idx of pickupOrder) {
      const pu = (idx % 2 === 0) ? 0.72 : 0.28;
      const pField = this.fieldNorm(idx, pu, 0.56);
      this.haulSteps.push({ nx: door.nx, ny: curNy });
      this.haulSteps.push({ nx: door.nx, ny: pField.ny });
      this.haulSteps.push({ nx: pField.nx, ny: pField.ny, pickupFieldIdx: idx });
      this.haulSteps.push({ nx: door.nx, ny: pField.ny });
      curNy = pField.ny;
    }

    this.haulSteps.push({ nx: door.nx, ny: Math.max(door.ny, curNy) });
    this.haulSteps.push({ nx: door.nx, ny: door.ny, enterHouse: true });
    this.renderUI();
  }

  enterFarmhouseForEmails() {
    const door = this.doorNorm();
    if (this.farmer) {
      this.farmer.nx = door.nx;
      this.farmer.ny = door.ny;
      this.farmer.perspScale = this.computeFarmerPerspScale(door.ny);
      this.farmer.moving = false;
      this.farmer.carriedCrates = 0;
      this.farmer.crateColors = [];
      this.farmer.inHouse = true;
    }
    this.phase = 'house_emails';
    this.houseEmailShown = false;
    this.houseEmailQueue = [];

    const ownedCount = this.farm.fields.filter((f) => f.owned).length;
    const count = (ownedCount >= 2 || this.farm.season >= 2) ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const pool = CONSULTING_EMAILS.filter((e) => !this.usedEmails.has(e.id));
      const src = pool.length ? pool : CONSULTING_EMAILS;
      if (!pool.length) this.usedEmails.clear();
      const pick = src[Math.floor(Math.random() * src.length)];
      this.usedEmails.add(pick.id);
      this.houseEmailQueue.push(pick);
    }
    const first = this.houseEmailQueue.shift();
    this.pendingEmail = first ? { email: first, ttl: 999 } : null;
    this.renderUI();

    if (!this.pendingEmail) {
      this.beginEmergingFromFarmhouse();
    } else if (!this.isPopupOpen()) {
      this.houseEmailShown = true;
      this.openEmail();
    }
  }

  beginEmergingFromFarmhouse() {
    const door = this.doorNorm();
    this.phase = 'emerging';
    this.emergeTimer = 0;
    this.emergeDuration = 1.3;
    this.emergeStartNy = door.ny;
    this.emergeEndNy = Math.min(0.56, door.ny + 0.152);
    if (this.farmer) {
      this.farmer.inHouse = false;
      this.farmer.carriedCrates = 0;
      this.farmer.crateColors = [];
      this.farmer.nx = door.nx;
      this.farmer.ny = door.ny;
      this.farmer.perspScale = this.computeFarmerPerspScale(door.ny);
      this.farmer.dir = 1;
      this.farmer.facing = 1;
      this.farmer.moving = true;
    }
    this.renderUI();
  }

  stepEndSeason(dt) {
    if (dt <= 0) return;
    const fm = this.farmer;

    if (this.phase === 'hauling') {
      this.haulElapsed = (this.haulElapsed || 0) + dt;
      if (this.haulElapsed > 18 || !fm) {
        this.enterFarmhouseForEmails();
        return;
      }
      if (this.haulPickupWait > 0) {
        this.haulPickupWait = Math.max(0, this.haulPickupWait - dt);
        fm.moving = false;
        return;
      }
      const spd = fm.carriedCrates > 0 ? 0.36 : 0.42;
      let rem = dt * spd;
      while (rem > 0 && this.haulSteps.length > 0) {
        const st = this.haulSteps[0];
        const dx = st.nx - fm.nx;
        const dy = st.ny - fm.ny;
        const dist = Math.hypot(dx, dy);
        if (dist > rem && dist > 0.004) {
          fm.nx += (dx / dist) * rem;
          fm.ny += (dy / dist) * rem;
          if (Math.abs(dx) > 0.001) {
            fm.dir = dx >= 0 ? 1 : -1;
            fm.facing = fm.dir;
          }
          fm.perspScale = this.computeFarmerPerspScale(fm.ny);
          fm.moving = true;
          rem = 0;
        } else {
          fm.nx = st.nx;
          fm.ny = st.ny;
          fm.perspScale = this.computeFarmerPerspScale(fm.ny);
          rem = Math.max(0, rem - dist);
          this.haulSteps.shift();

          if (typeof st.pickupFieldIdx === 'number') {
            const rt = this.runtime?.[st.pickupFieldIdx];
            const f = this.farm.fields[st.pickupFieldIdx];
            const crop = CROP_BY_ID[rt?.cropId || f?.cropId] || CROP_BY_ID.wheat;
            const n = rt?.fieldCrates || 0;
            if (n > 0) {
              fm.carriedCrates = (fm.carriedCrates || 0) + n;
              if (!Array.isArray(fm.crateColors)) fm.crateColors = [];
              for (let k = 0; k < n; k++) fm.crateColors.push(crop.color);
              rt.fieldCrates = 0;
              this.haulPickupWait = 0.16;
              break;
            }
          }
          if (st.enterHouse) {
            this.enterFarmhouseForEmails();
            return;
          }
        }
      }
      if (this.haulSteps.length === 0 && this.phase === 'hauling') {
        this.enterFarmhouseForEmails();
      }
      return;
    }

    if (this.phase === 'house_emails') {
      if (!this.isPopupOpen()) {
        if (this.pendingEmail && !this.houseEmailShown) {
          this.houseEmailShown = true;
          this.openEmail();
        } else {
          this.beginEmergingFromFarmhouse();
        }
      }
      return;
    }

    if (this.phase === 'emerging') {
      this.emergeTimer += dt;
      const p = clampVal(this.emergeTimer / Math.max(0.2, this.emergeDuration), 0, 1);
      if (fm) {
        const door = this.doorNorm();
        fm.inHouse = false;
        fm.nx = door.nx;
        fm.ny = this.emergeStartNy + (this.emergeEndNy - this.emergeStartNy) * p;
        fm.perspScale = this.computeFarmerPerspScale(fm.ny);
        fm.moving = p < 1;
      }
      if (p >= 1) {
        if (fm) fm.moving = false;
        this.finishSeasonYear();
      }
    }
  }

  finishSeasonYear() {
    this.farm.totalHarvests = (this.farm.totalHarvests || 0) + 1;
    this.farm.season += 1;
    this.phase = 'prep';
    this.runtime = null;
    this.farmer = null;
    this.pendingEmail = null;
    this.haulSteps = [];
    this.haulingHasCrates = false;
    this.haulPickupWait = 0;
    this.haulElapsed = 0;
    this.houseEmailQueue = [];
    this.houseEmailShown = false;
    this.emergeTimer = 0;
    this.winterResumeState = null;
    this.winterSpeedBonus = 0;
    this.infoTabOpen = false;
    this.app.save();
    this.renderUI();
    this.openWinterBriefing();
  }

  // ------------------------------------------------------------------ Buying Fields, Crops & Smart Upgrade Shop
  spendCoins(cost, allowDebt = false) {
    const amt = Math.round(Number(cost) || 0);
    if (amt <= 0) return true;
    const st = this.app.getState();
    const cur = Number(st.coins) || 0;
    if (!allowDebt && cur < amt) return false;
    st.coins = Math.round(cur - amt);
    this.app.save();
    this.syncWalletUI(false);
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
      this.app.toast(tr(`Servono ${fmtCoins(cost)} monete per comprare il Campo #${idx + 1}!`, `You need ${fmtCoins(cost)} coins to buy Field #${idx + 1}!`), 2500);
      return;
    }
    this.spendCoins(cost);
    this.farm.fields[idx] = defaultField(true);
    if (this.phase === 'growing' && this.runtime) {
      const rtNew = this.makeFieldRuntime(this.farm.fields[idx], idx);
      if (this.seasonEnded) {
        rtNew.harvested = true;
        rtNew.harvestReady = false;
        rtNew.fieldCrates = 0;
        rtNew.planted.fill(false);
        rtNew.seededFrac = 0;
        rtNew.diag = tr('Campo pronto per essere seminato la prossima primavera!', 'Field ready to sow next spring!');
      }
      this.runtime[idx] = rtNew;
    }
    this.selectedField = idx;
    this.app.save();
    this.app.toast(tr(`Campo #${idx + 1} acquistato! Parte da zero: automatizzalo!`, `Field #${idx + 1} unlocked! Remember the farmer must run between fields until automated!`), 3000);
    this.renderUI();
  }

  selectCropForField(fieldIdx, cid) {
    const f = this.farm.fields[fieldIdx];
    if (!f || !f.unlockedCrops.includes(cid)) return;
    if (!this.farm.part2Unlocked && cid !== 'wheat') return;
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
    const isPart2 = Boolean(this.farm?.part2Unlocked);
    const crop = CROP_BY_ID[rt?.cropId || field.cropId] || CROP_BY_ID.wheat;
    const up = field.upgrades;

    if (up.seeder === 0) {
      rec.set('seeder', tr('Consigliato: semina veloce!', 'Tip: sow fast in 1 tap!'));
    } else if (up.seeder === 1) {
      rec.set('seeder', tr('Semina a t=0 in automatico!', 'Instant t=0 auto-sowing!'));
    }
    if ((rt && rt.birds?.some((b) => b.state !== 'flee')) || up.birdDefense === 0) {
      if (up.birdDefense === 0) rec.set('birdDefense', tr('Spaventapasseri digitale!', 'Digital Scarecrow!'));
      else if (isPart2 && up.birdDefense === 1) rec.set('birdDefense', tr('Sblocca Fotocamera IA!', 'Unlock Bird AI Camera!'));
    }
    if (isPart2) {
      if (crop.birds.includes('earmuff') && up.birdDefense < 3) {
        rec.set('birdDefense', tr('Serve Laser-Sonoro (Lv 3)!', 'Laser-Sonic (Lv 3) for earmuffs!'));
      } else if (crop.birds.includes('shades') && up.birdDefense < 2) {
        rec.set('birdDefense', tr('Serve Suono IA (Lv 2)!', 'AI Sonic (Lv 2) for shades!'));
      } else if (crop.birds.includes('vip') && up.birdDefense < 4) {
        rec.set('birdDefense', tr('Serve Radar Aereo (Lv 4)!', 'Sky Radar (Lv 4) for VIPs!'));
      } else if (up.birdDefense === 1) {
        rec.set('birdDefense', tr('Automatizza con IA!', 'Automate with Bird AI!'));
      }
      const neededFungLv = Math.max(0, crop.fungusStrains - 1);
      if (up.fungicide < neededFungLv || (rt?.fungus && rt.fungus.strains > up.fungicide + 1)) {
        rec.set('fungicide', crop.fungusStrains >= 3
          ? tr('Serve Fungicida Smeraldo!', 'Emerald Fungicide needed!')
          : tr('Serve Fungicida Viola!', 'Violet Fungicide needed!'));
      }
    }
    if (rt?.dryAlert || up.soilProbe === 0) {
      if (up.soilProbe === 0) rec.set('soilProbe', tr('Sensori più rapidi!', 'Faster sensor readings!'));
      if (rt?.dryAlert && up.irrigation < 2) rec.set('irrigation', tr('Irrigazione precisa!', 'Precise irrigation!'));
    }
    if (isPart2 && rt?.nutAlert && up.fertilizer < 2) {
      rec.set('fertilizer', tr('Dosaggio preciso!', 'Precise fertilizer!'));
    }
    return rec;
  }

  hasAffordableRec(field, rt) {
    if (!field) return false;
    const isPart2 = Boolean(this.farm?.part2Unlocked);
    const recs = this.getRecommendedUpgrades(field, rt);
    for (const tid of recs.keys()) {
      if (!isPart2 && (tid === 'fungicide' || tid === 'fertilizer')) continue;
      if (!isPart2 && tid === 'birdDefense' && (field.upgrades.birdDefense || 0) >= 1) continue;
      const trk = UPGRADE_TRACKS.find((t) => t.id === tid);
      const next = trk?.tiers[(field.upgrades[tid] || 0) + 1];
      if (next && this.coins >= next.cost) return true;
    }
    return false;
  }

  openShop(focusFieldIdx = this.selectedField, focusTrackId = null) {
    let fIdx = this.farm.fields[focusFieldIdx]?.owned ? focusFieldIdx : 0;
    let activeFocusTrack = typeof focusTrackId === 'string' && focusTrackId ? focusTrackId : null;
    let scrollPending = Boolean(activeFocusTrack);

    this.app.openSheet(tr('Negozio della Fattoria', 'Farm Upgrade Shop'), (body) => {
      const draw = () => {
        const isPart2 = Boolean(this.farm?.part2Unlocked);
        const isDebugUrl = typeof window !== 'undefined' && Boolean(window.location?.search?.includes('debug'));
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
                ? `<button class="btn olive rl-pill" data-buyf="${i}">+ ${tr('Campo', 'Field')} #${i + 1} (${fmtCoins(FIELD_COSTS[i])})</button>`
                : `<button class="btn rl-pill" data-buyf="${i}" disabled>+ ${tr('Campo', 'Field')} #${i + 1} (${tr('dopo 1 stagione', 'after 1 season')})</button>`;
            }
            return '';
          }).join('') +
        '</div>';

        const visibleTracks = UPGRADE_TRACKS.filter((trk) => {
          if (!isPart2 && (trk.id === 'fertilizer' || trk.id === 'fungicide')) return false;
          return true;
        });

        const orderedTracks = visibleTracks.slice().sort((a, b) => {
          const aFocus = a.id === activeFocusTrack ? -2 : recs.has(a.id) ? -1 : 0;
          const bFocus = b.id === activeFocusTrack ? -2 : recs.has(b.id) ? -1 : 0;
          return aFocus - bFocus;
        });

        const upgSecTitle = isPart2
          ? tr(`Fungicidi, Sensori e Automazione IA · Campo #${fIdx + 1}`, `Fungicides, Sensors & AI Automation · Field #${fIdx + 1}`)
          : tr(`Sensori e Automazione IA (Parte 1) · Campo #${fIdx + 1}`, `Sensors & AI Automation (Part 1) · Field #${fIdx + 1}`);

        const upgSec =
          `<h3 class="fm-sec-h">${upgSecTitle}</h3>` +
          '<div class="fm-shop-list">' +
            orderedTracks.map((trk) => {
              const curLv = f.upgrades[trk.id] || 0;
              const isPart1BirdCap = !isPart2 && trk.id === 'birdDefense';
              const maxLv = isPart1BirdCap ? 1 : (trk.tiers.length - 1);
              const curTier = trk.tiers[curLv];
              const nextTier = curLv < maxLv ? trk.tiers[curLv + 1] : null;
              const shownTiers = isPart1BirdCap ? trk.tiers.slice(1, 2) : trk.tiers.slice(1);
              const dots = shownTiers.map((_, di) => `<i class="fm-lvl-dot${di < curLv ? ' on' : ''}"></i>`).join('');
              const isFocus = trk.id === activeFocusTrack && !!nextTier;
              const recReason = nextTier ? (recs.get(trk.id) || (isFocus ? tr('Potenzia questo!', 'Upgrade this!') : null)) : null;
              const isHi = isFocus || !!recReason;
              const maxTagTxt = (isPart1BirdCap && curLv >= 1)
                ? tr('Max Parte 1 ✓ (IA in Parte 2)', 'Part 1 Max ✓ (AI in Part 2)')
                : tr('MAX IA', 'MAX AI');
              return `<div class="fm-shop-item${isHi ? ' rec' : ''}${isFocus ? ' fm-shop-highlight' : ''}" data-trkcard="${trk.id}">` +
                `<canvas class="fm-shop-icon" width="28" height="28" data-shopicon="${trk.id}" aria-hidden="true"></canvas>` +
                '<div class="fm-shop-info">' +
                  `<div class="fm-shop-title-row"><b>${trackTitle(trk)}</b><span class="fm-dots">${dots}</span>` +
                  (recReason ? `<span class="fm-rec-pill">${recReason}</span>` : '') +
                  '</div>' +
                  `<div class="fm-shop-cur">${tr('Attuale:', 'Current:')} <b>${tierTitle(curTier)}</b></div>` +
                  `<div class="fm-shop-desc">${nextTier ? `${tr('Compra:', 'Buy:')} <b>${tierTitle(nextTier)}</b> — ${tierDesc(nextTier)}` : tierDesc(curTier)}</div>` +
                '</div>' +
                (nextTier
                  ? `<button class="btn primary" data-buyup="${trk.id}" ${this.coins >= nextTier.cost ? '' : 'disabled'}>${fmtCoins(nextTier.cost)} ${spriteImgHTML('u_coin', 13, 13)}</button>`
                  : `<span class="fm-max-tag">${maxTagTxt}</span>`) +
              '</div>';
            }).join('') +
          '</div>';

        const canSwitchNow = !rt || (!rt.harvested && !rt.ruined && rt.growth < 0.14 && this.seasonElapsed < this.seasonTotal * 0.28);
        const visibleCrops = isPart2 ? CROPS : CROPS.filter((c) => c.id === 'wheat');
        const cropsSec =
          `<h3 class="fm-sec-h">${tr(`Colture del Campo #${fIdx + 1} (sblocco per singolo campo)`, `Field #${fIdx + 1} Crops (unlocked per field)`)}</h3>` +
          '<div class="fm-shop-list">' +
            visibleCrops.map((c) => {
              const unlocked = f.unlockedCrops.includes(c.id);
              const active = f.cropId === c.id;
              const gatesN = c.tree.gates.length;
              const isCropFocus = c.id === activeFocusTrack && !active;
              return `<div class="fm-shop-item${isCropFocus ? ' rec fm-shop-highlight' : ''}" data-cropcard="${c.id}">` +
                `<canvas class="fm-shop-icon" width="28" height="28" data-shopicon="${c.id}" aria-hidden="true"></canvas>` +
                '<div class="fm-shop-info">' +
                  `<b>${cropTitle(c)}</b> <span class="fm-chip">${tr('Base', 'Base')}: ~${fmtCoins(c.baseYield)} ${spriteImgHTML('u_coin', 12, 12)} · ${gatesN} ${gatesN === 1 ? tr('cancello', 'gate') : tr('cancelli', 'gates')}</span>` +
                  `<div class="fm-shop-desc">${isEn() ? c.descEn : c.desc}</div>` +
                '</div>' +
                (unlocked
                  ? `<button class="btn ${active ? 'olive' : ''}" data-pickcrop="${c.id}" ${active ? 'disabled' : ''}>${active ? tr('Scelta', 'Active') : (canSwitchNow ? tr('Pianta ora', 'Plant now') : tr('Prossima prim.', 'Next spring'))}</button>`
                  : `<button class="btn primary" data-buycrop="${c.id}" ${this.coins >= c.unlockCost ? '' : 'disabled'}>${fmtCoins(c.unlockCost)} ${spriteImgHTML('u_coin', 13, 13)}</button>`) +
              '</div>';
            }).join('') +
          '</div>';

        const part2Banner = !isPart2
          ? '<div class="fm-part2-banner" style="margin-top:12px;padding:12px 14px;border-radius:12px;border:2px dashed #c99732;background:linear-gradient(135deg,#fffbf0,#f6eedb)">' +
              `<div style="font-weight:900;font-size:0.98rem;color:#4a3310;margin-bottom:4px">${tr('Espansione Parte 2 · IA Avanzata & Nuove Colture', 'Part 2 Expansion · Advanced AI & High-Yield Crops')}</div>` +
              `<div style="font-size:0.84rem;color:#5f4b28;line-height:1.38;margin-bottom:10px">${tr('Nella prossima lezione sbloccherai Fotocamera IA Anti-Uccelli (Train/Test + Falsi Allarmi), Fragole, Uva, Zafferano e Concimazione di precisione!', 'In the next class, unlock the Bird AI Camera (Train/Test + False Alarms), Strawberries, Grapes, Saffron & Precision Fertilization!')}</div>` +
              '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' +
                `<button type="button" class="btn primary" id="fm-unlock-part2">${tr('Inserisci codice Parte 2', 'Enter Part 2 Code')}</button>` +
                (isDebugUrl
                  ? `<button type="button" class="btn rl-mini" id="fm-debug-toggle-part2">[${tr('Debug: Sblocca Parte 2', 'Debug: Unlock Part 2')}]</button>`
                  : '') +
              '</div>' +
            '</div>'
          : (isDebugUrl
            ? '<div style="margin-top:12px;display:flex;justify-content:flex-end">' +
                `<button type="button" class="btn rl-mini" id="fm-debug-toggle-part2">[${tr('Debug: Torna a Parte 1', 'Debug: Back to Part 1')}]</button>` +
              '</div>'
            : '');

        body.innerHTML = fieldTabs + upgSec + cropsSec + part2Banner;
        body.querySelectorAll('[data-shopicon]').forEach((cv) => drawShopItemIcon(cv, cv.dataset.shopicon));

        if (activeFocusTrack && scrollPending) {
          scrollPending = false;
          requestAnimationFrame(() => {
            const targetEl =
              body.querySelector(`[data-trkcard="${activeFocusTrack}"]`) ||
              body.querySelector(`[data-cropcard="${activeFocusTrack}"]`);
            targetEl?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
          });
        }

        body.querySelector('#fm-unlock-part2')?.addEventListener('click', async () => {
          const unlocked = await this.app.unlockPart2?.();
          if (unlocked === true && !this.farm.part2Unlocked) {
            this.farm.part2Unlocked = true;
            this.app.save();
          }
          if (this.farm.part2Unlocked) {
            if (this.runtime) {
              this.farm.fields.forEach((fl, i) => {
                const r = this.runtime[i];
                if (!fl.owned || !r) return;
                const cr = CROP_BY_ID[r.cropId || fl.cropId] || CROP_BY_ID.wheat;
                r.nutTimer = 0;
                if (!r.nutThresholds || r.nutThresholds.length === 0) {
                  r.nutThresholds = cr.soilComplexity >= 2
                    ? [0.24 + (i % 2) * 0.04, 0.64 + (i % 2) * 0.04]
                    : [0.46 + (i % 2) * 0.04];
                }
              });
            }
            draw();
            this.renderUI();
          }
        });

        body.querySelector('#fm-debug-toggle-part2')?.addEventListener('click', () => {
          this.farm.part2Unlocked = !this.farm.part2Unlocked;
          if (!this.farm.part2Unlocked) {
            this.farm.fields.forEach((fl, i) => {
              if (fl.cropId !== 'wheat') fl.cropId = 'wheat';
              const r = this.runtime?.[i];
              if (r) {
                r.nutTimer = 9999;
                r.nutAlert = false;
                r.nutPending = false;
                r.autoNut = null;
                r.visitors = [];
                r.turretCooldown = 0;
              }
            });
          } else if (this.runtime) {
            this.farm.fields.forEach((fl, i) => {
              const r = this.runtime[i];
              if (!fl.owned || !r) return;
              const cr = CROP_BY_ID[r.cropId || fl.cropId] || CROP_BY_ID.wheat;
              r.nutTimer = 0;
              if (!r.nutThresholds || r.nutThresholds.length === 0) {
                r.nutThresholds = cr.soilComplexity >= 2
                  ? [0.24 + (i % 2) * 0.04, 0.64 + (i % 2) * 0.04]
                  : [0.46 + (i % 2) * 0.04];
              }
            });
          }
          this.app.save();
          draw();
          this.renderUI();
        });

        body.querySelectorAll('[data-sfield]').forEach((b) => b.addEventListener('click', () => {
          fIdx = Number(b.dataset.sfield);
          this.selectedField = fIdx;
          activeFocusTrack = null;
          scrollPending = false;
          draw();
          this.renderUI();
        }));
        body.querySelectorAll('[data-buyf]').forEach((b) => b.addEventListener('click', () => {
          const idx = Number(b.dataset.buyf);
          this.promptBuyField(idx);
          if (this.farm.fields[idx]?.owned) fIdx = idx;
          activeFocusTrack = null;
          scrollPending = false;
          draw();
        }));
        body.querySelectorAll('[data-buycrop]').forEach((b) => b.addEventListener('click', () => {
          if (!this.farm.part2Unlocked && b.dataset.buycrop !== 'wheat') return;
          const cid = b.dataset.buycrop;
          const c = CROP_BY_ID[cid];
          if (!c || !this.spendCoins(c.unlockCost)) return;
          if (!f.unlockedCrops.includes(cid)) f.unlockedCrops.push(cid);
          if (activeFocusTrack === cid) activeFocusTrack = null;
          this.selectCropForField(fIdx, cid);
          draw();
        }));
        body.querySelectorAll('[data-pickcrop]').forEach((b) => b.addEventListener('click', () => {
          const cid = b.dataset.pickcrop;
          if (!this.farm.part2Unlocked && cid !== 'wheat') return;
          if (activeFocusTrack === cid) activeFocusTrack = null;
          this.selectCropForField(fIdx, cid);
          draw();
        }));
        body.querySelectorAll('[data-buyup]').forEach((b) => b.addEventListener('click', () => {
          const tid = b.dataset.buyup;
          const trk = UPGRADE_TRACKS.find((t) => t.id === tid);
          if (!trk) return;
          if (!this.farm.part2Unlocked && (tid === 'fertilizer' || tid === 'fungicide')) return;
          const lv = f.upgrades[tid] || 0;
          if (!this.farm.part2Unlocked && tid === 'birdDefense' && lv >= 1) return;
          const next = trk.tiers[lv + 1];
          if (!next || !this.spendCoins(next.cost)) return;
          f.upgrades[tid] = lv + 1;
          if (activeFocusTrack === tid) activeFocusTrack = null;
          if (tid === 'birdDefense') syncBirdModelSummary(f);
          if (this.farmer?.tip?.trackId === tid) this.farmer.tip = null;
          if (rt && !rt.ruined && !rt.harvested) {
            if (tid === 'autoSorter' && f.upgrades.autoSorter >= 1 && rt.harvestReady) {
              rt.diag = tr('Smistatore ottico IA installato! Tocca il campo per raccogliere al 100% (×1.5)!', 'AI Optical Auto-Sorter installed! Tap the field to harvest at 100% (×1.5)!');
            }
          }
          if (rt && !this.seasonEnded && !rt.ruined && !rt.harvested) {
            if (tid === 'seeder' && f.upgrades.seeder === 1 && rt.seededFrac < 1) {
              if (this.farmer) this.farmer.sowQueue = this.farmer.sowQueue.filter((q) => q.fieldIdx !== fIdx);
              rt.queuedSpots.fill(false);
              rt.seedingAnim = 1.0;
            } else if (tid === 'seeder' && f.upgrades.seeder >= 2 && rt.seededFrac < 1) {
              rt.seededFrac = 1; rt.planted.fill(true); rt.queuedSpots.fill(false); rt.seedingAnim = 0;
              if (this.farmer) this.farmer.sowQueue = this.farmer.sowQueue.filter((q) => q.fieldIdx !== fIdx);
            }
            if (tid === 'irrigation' && f.upgrades.irrigation >= 2 && rt.dryAlert) {
              rt.dryPending = false;
              rt.dryAge = 0;
              rt.dryDmg = 0;
              rt.autoDry = { stage: 'treating', timer: 2.2, dur: 2.2 };
              rt.waterFx = 2.4;
              rt.diag = tr('Irrigazione IA attivata: zampilli in azione!', 'Auto-Drip AI activated: sprinklers quenching dry patches!');
            }
            if (tid === 'fertilizer' && f.upgrades.fertilizer >= 2 && rt.nutAlert) {
              rt.nutPending = false;
              rt.nutAge = 0;
              rt.nutDmg = 0;
              rt.autoNut = { stage: 'treating', timer: 2.2, dur: 2.2 };
              rt.fertFx = 2.4;
              rt.diag = tr('Fertirrigazione IA attivata: nutrienti in arrivo!', 'Auto-Fertilizer Rover activated: feeding hungry soil!');
            }
            if (tid === 'fungusLab' && f.upgrades.fungusLab >= 2 && rt.fungus) {
              rt.fungusPending = false;
              rt.fungus.age = 0;
              rt.fungus.dmg = 0;
              rt.fungus.autoStage = 'treating';
              rt.fungus.autoDur = 2.2;
              rt.fungus.autoTimer = 2.2;
              rt.fungusFx = 2.3;
              rt.diag = tr('Robot fungicida IA attivato: spruzza contro il fungo!', 'Auto-Fungicide Rover activated: neutralizing purple fungus!');
            }
            if (tid === 'birdDefense') {
              if (f.upgrades.birdDefense >= 5) {
                rt.visitors = [];
                rt.turretCooldown = 0;
                for (const brd of rt.birds) {
                  this.deterBirdWithTool(rt, brd, 'drone', tr('Drone Guardiano Autonomo in volo!', 'Autonomous Guardian Drone intercepting all birds!'));
                }
              } else if (f.upgrades.birdDefense >= 2) {
                for (const brd of rt.birds) {
                  this.tryAutoBirdDefense(f, rt, brd);
                }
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
    this.syncDebtBadge();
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
    const calPct = this.phase === 'prep'
      ? 0
      : this.phase === 'growing'
        ? Math.min(100, Math.round((this.seasonElapsed / Math.max(1, this.seasonTotal)) * 100))
        : 100;
    const phaseLbl = this.phase === 'prep'
      ? tr(`Anno ${this.farm.season} · Inverno`, `Year ${this.farm.season} · Winter`)
      : this.phase === 'hauling'
        ? (this.haulingHasCrates
          ? tr(`Anno ${this.farm.season} · Consegna raccolto`, `Year ${this.farm.season} · Hauling harvest`)
          : tr(`Anno ${this.farm.season} · Rientro in fattoria`, `Year ${this.farm.season} · Returning to farmhouse`))
        : this.phase === 'house_emails'
          ? tr(`Anno ${this.farm.season} · Email in fattoria`, `Year ${this.farm.season} · Farmhouse Emails`)
          : this.phase === 'emerging'
            ? tr(`Anno ${this.farm.season} · Fine stagione`, `Year ${this.farm.season} · Season complete`)
            : this.seasonEnded
              ? tr(`Anno ${this.farm.season} · Autunno (Raccogli!)`, `Year ${this.farm.season} · Autumn (Harvest!)`)
              : tr(`Anno ${this.farm.season} · Stagione ${calPct}%`, `Year ${this.farm.season} · Season ${calPct}%`);

    const anyAuto = this.farm.fields.some((f) => f.owned && fieldAutomationScore(f) > 0);
    const mailCount = (this.pendingEmail ? 1 : 0) + (this.houseEmailQueue?.length || 0);
    const showMail = (this.phase === 'house_emails' || this.phase === 'emerging') && !!this.pendingEmail;
    const sig = `${this.phase}|${this.haulingHasCrates}|${this.seasonEnded}|${this.farm.season}|${showMail}|${mailCount}|${anyAuto}|${this.turbo}|${isEn()}`;

    if (this._statusSig !== sig) {
      this._statusSig = sig;
      const badgeTxt = mailCount > 1
        ? `${tr('Email vicino!', 'Neighbor Email!')} (${mailCount})`
        : tr('Email vicino!', 'Neighbor Email!');
      const emailBtn = showMail
        ? `<button class="btn primary rl-mini fm-mail-pill" id="fm-btn-email">${badgeTxt}</button>`
        : '';
      const turboBtn = this.phase === 'growing' && !this.seasonEnded && anyAuto
        ? `<button class="btn rl-mini${this.turbo ? ' olive' : ''}" id="fm-turbo">${this.turbo ? '2×' : '1×'}</button>`
        : '';

      this.el.statusBar.innerHTML =
        `<span class="fm-season-lbl">${phaseLbl}</span>` +
        `<div class="fm-prog-track"><div class="fm-prog-fill" style="width:${calPct}%"></div></div>` +
        emailBtn +
        turboBtn;

      this.el.statusBar.querySelector('#fm-btn-email')?.addEventListener('click', () => this.openEmail());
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
    this.infoTabOpen = false;
    if (this.el.infoTab) this.el.infoTab.hidden = true;
    this._infoSig = '';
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

    const diagBody = this.phase === 'hauling'
      ? (this.haulingHasCrates
        ? tr('Il contadino raccoglie e impila le casse di raccolto verso la casa colonica…', 'Farmer stacking & hauling the harvest crates up to the farmhouse…')
        : tr('Il contadino rientra alla casa colonica per controllare le email…', 'Farmer walking up to the farmhouse to check neighbor emails…'))
      : this.phase === 'house_emails'
        ? tr('Dentro la casa colonica: controlla le email di consulenza dei vicini!', 'Inside the farmhouse: checking neighbor consulting emails!')
        : this.phase === 'emerging'
          ? tr('Stagione conclusa! Il contadino esce dalla casa colonica verso il nuovo anno…', 'Season complete! Farmer stepping out of the farmhouse for the new year…')
          : rt
            ? rt.diag
            : tr('Prepara la stagione e acquista migliorie nel Negozio!', 'Prepare for the season & buy upgrades in the Shop!');
    const diagTxt = `<b>#${this.selectedField + 1} ${cropTitle(crop)}:</b> ${diagBody}`;
    const quick = [];

    if (rt && this.phase === 'growing') {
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

      const isPart2Dock = Boolean(this.farm?.part2Unlocked);
      const hasMissedBird = isPart2Dock && up.birdDefense >= 2 && up.birdDefense < 5 && rt.birds.some((b) => (b.state === 'fly' || b.state === 'peck') && b.aiMissed);
      const hasFalseAlarm = isPart2Dock && up.birdDefense >= 2 && up.birdDefense < 5 && Array.isArray(rt.visitors) && rt.visitors.some((v) => v.falseAlarm || v.misfire);

      if (hasMissedBird && !rt.ruined && !rt.harvested) {
        quick.push(`<button class="btn primary" id="fm-act-scare">${tr('? Aggiungi foto uccello!', '? Add Bird Snapshot!')}</button>`);
      } else if (hasLiveBirds && !rt.ruined && !rt.harvested) {
        quick.push(`<button class="btn olive" id="fm-act-scare">${up.birdDefense >= 1 ? tr('Attiva difesa!', 'Fire Defense!') : tr('Scaccia!', 'Shoo Bird!')}</button>`);
      }
      if (hasFalseAlarm && !rt.ruined && !rt.harvested) {
        quick.push(`<button class="btn" id="fm-act-falsealarm" style="border-color:#d95424;color:#a63612;font-weight:800">${tr('Falso allarme!', 'False Alarm!')}</button>`);
      }
      if (isPart2Dock && up.birdDefense >= 2 && up.birdDefense < 5 && !this.seasonEnded) {
        const bSpecDock = getBirdDefenseSpec(up.birdDefense);
        const slotCount = getBirdSamples(f).length;
        quick.push(`<button class="btn" id="fm-dock-birdai">${tr('IA Uccelli', 'Bird AI')} (${slotCount}/${bSpecDock.memCap})</button>`);
      }
      if (rt.fungus && !rt.fungus.autoStage && !rt.fungusPending && !rt.ruined) {
        quick.push(`<button class="btn olive" id="fm-act-fung">${tr('Funghi!', 'Fungus!')}</button>`);
      }
      if (rt.dryAlert && !rt.autoDry && !rt.dryPending && !rt.ruined) {
        quick.push(`<button class="btn olive" id="fm-act-dry">${tr('Irriga!', 'Irrigate!')}</button>`);
      }
      if (isPart2Dock && rt.nutAlert && !rt.autoNut && !rt.nutPending && !rt.ruined) {
        quick.push(`<button class="btn olive" id="fm-act-nut">${tr('Concima!', 'Fertilize!')}</button>`);
      }
    }

    if ((this.phase === 'house_emails' || this.phase === 'emerging') && this.pendingEmail) {
      quick.push(`<button class="btn primary" id="fm-dock-email">${tr('Apri email vicino!', 'Open Neighbor Email!')}</button>`);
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
    this.el.dock.querySelector('#fm-dock-email')?.addEventListener('click', () => this.openEmail());
    this.el.dock.querySelector('#fm-dock-birdai')?.addEventListener('click', () => this.openBirdTrainerForField(this.selectedField));
    this.el.dock.querySelector('#fm-act-falsealarm')?.addEventListener('click', () => this.handleVisitorTap(this.selectedField));
    this.el.dock.querySelector('#fm-act-seed')?.addEventListener('click', () => this.manualSeedTap(this.selectedField));
    this.el.dock.querySelector('#fm-act-scare')?.addEventListener('click', () => this.fireManualDefense(this.selectedField));
    this.el.dock.querySelector('#fm-act-fung')?.addEventListener('click', () => this.openFungusForField(this.selectedField));
    this.el.dock.querySelector('#fm-act-dry')?.addEventListener('click', () => this.openSoilForField(this.selectedField, 'dry'));
    this.el.dock.querySelector('#fm-act-nut')?.addEventListener('click', () => this.openSoilForField(this.selectedField, 'nut'));
    this.el.dock.querySelector('#fm-act-harvest')?.addEventListener('click', () => this.harvestField(this.selectedField));
    this.el.dock.querySelector('#fm-act-clear')?.addEventListener('click', () => this.clearRuinedField(this.selectedField));
  }
}

