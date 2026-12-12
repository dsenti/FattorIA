// "La mia fattoria" / "My Farm" — Capstone Season Simulation & Screen Controller.
// Features:
//   - Winter Farmhouse PC Overfitting Curve Fitting
//   - Blinking Shop & bare plowed fields during Prep before "Inizia stagione"
//   - 16-spot plant-by-plant manual sowing (upgradable to Seeder Tractor & Auto-Seeder Robot)
//   - Animated Pixel Farmer running around on manual tasks (sowing, chasing birds, watering, fertilizing, spraying)
//   - Floating small Field Info Tab on field click with 4 stressors (greyed-out green OK -> amber -> orange -> pulsing red)
//   - Direct stressor click combats it immediately; click-to-harvest opens per-field visual Lo smistamento Decision Tree
//   - Second field unlockable only after completing 1 whole season; smart contextual upgrade highlights in Shop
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
import { drawFarmsteadScene } from './art.js';
import {
  openWinterAnalytics, openBirdTrainer, openFungusLab, openSoilSampler,
  openConsultingModal, openHarvestModal,
} from './minigames.js';

const PLANT_SPOTS = 16; // 4 x 4 plant-by-plant grid per field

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

export class FarmGame {
  constructor(root, app) {
    this.root = root;
    this.app = app;
    this.active = false;
    this.selectedField = 0;
    this.infoTabOpen = false;

    // Season state machine: 'prep' -> 'growing' (manual click-to-harvest per ripe field -> next year's 'prep')
    this.phase = 'prep';
    this.winterDoneForSeason = 0;
    this.winterSpeedBonus = 0;
    this.turbo = false;

    this.seasonElapsed = 0;
    this.seasonTotal = 85;
    this.runtime = null;       // Per-field live state during 'growing'
    this.pendingEmail = null;  // { email, ttl }
    this.emailCooldown = 14;
    this.usedEmails = new Set();

    this.hitBoxes = [];
    this.raf = 0;
    this.lastTs = 0;
    this.stopSubModal = null;
    this._statusSig = '';
    this._infoSig = '';
    this._dockSig = '';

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

  show() {
    this.active = true;
    if (!this.farm.fields[this.selectedField]?.owned) this.selectedField = 0;
    this._statusSig = '';
    this._infoSig = '';
    this._dockSig = '';
    this.renderUI();
    if (this.phase === 'prep' && this.winterDoneForSeason !== this.farm.season && this.el.overlay.hidden) {
      this.openWinterBriefing();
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
    this._dockSig = '';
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
    this.runtime = null;
    this.pendingEmail = null;
    this._statusSig = '';
    this._infoSig = '';
    this._dockSig = '';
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
      const paused = !this.el.overlay.hidden || this.app.overlayOpen();
      if (this.phase === 'growing' && !paused) {
        this.stepGrowing(dt * (this.turbo ? 1.85 : 1));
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
      selectedField: this.selectedField,
      pendingEmail: this.pendingEmail,
    };
  }

  // ------------------------------------------------------------------ Winter PC Curve Fitting
  openWinterBriefing() {
    if (this.stopSubModal) this.stopSubModal();
    this.stopSubModal = openWinterAnalytics(this.el.overlay, {
      seasonNo: this.farm.season,
      onEarn: (c) => { if (c > 0) this.app.earn({ coins: c }); },
      onDone: ({ speedBonus }) => {
        this.stopSubModal = null;
        this.winterDoneForSeason = this.farm.season;
        this.winterSpeedBonus = speedBonus || 0;
        this.renderUI();
      },
    });
  }

  // ------------------------------------------------------------------ Start Growing Season
  makeFieldRuntime(f, idx) {
    const autoSeed = f.upgrades.seeder >= 2;
    return {
      planted: Array(PLANT_SPOTS).fill(autoSeed),
      seededFrac: autoSeed ? 1 : 0,
      seedingAnim: autoSeed ? 0.9 : 0,
      growth: 0,
      health: 1.0,
      harvestReady: false,
      harvested: false,
      birds: [],
      birdUrgency: 0,
      nextBirdIn: 6 + idx * 3,
      birdSeq: 1,
      fungus: null,
      fungusSpawned: 0,
      nextFungusAt: 0.36 + (idx % 2) * 0.12,
      dryAlert: false,
      dryUrgency: 0,
      dryDone: false,
      dryCenter: { x: 0.34 + (idx % 2) * 0.3, y: 0.46 },
      nutAlert: false,
      nutUrgency: 0,
      nutDone: false,
      nutCenter: { x: 0.65 - (idx % 2) * 0.3, y: 0.62 },
      waterFx: 0,
      fertFx: 0,
      activeFx: null,
      farmer: { u: 0.14, v: 0.86, tu: 0.14, tv: 0.86, task: 'sow', moving: false, dir: 1, ttl: 0, waypoints: [] },
      diag: autoSeed
        ? tr('Robot seminatore IA: tutte le 16 piante seminate!', 'Auto-Seeder Robot: all 16 plants sown!')
        : f.upgrades.seeder === 1
          ? tr('Premi "Avvia trattore" per seminare il campo!', 'Tap "Run Tractor" to sow the whole field!')
          : tr('Semina a mano pianta per pianta (0/16) o compra il Trattore!', 'Sow plant-by-plant (0/16) or buy the Seeder Tractor!'),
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
    this.seasonTotal = seasonDurationSec(this.farm, this.winterSpeedBonus);
    this.emailCooldown = 12;
    this.pendingEmail = null;

    this.runtime = this.farm.fields.map((f, idx) => (f.owned ? this.makeFieldRuntime(f, idx) : null));
    this.renderUI();
  }

  // Dispatch the visible Pixel Farmer on a manual chore across the field!
  dispatchFarmer(rt, tu, tv, task, ttl = 2.0, waypoints = []) {
    if (!rt) return;
    if (!rt.farmer || rt.farmer.ttl <= 0) {
      rt.farmer = { u: 0.14, v: 0.86, tu, tv, task, moving: true, dir: tu >= 0.14 ? 1 : -1, ttl, waypoints: waypoints.slice() };
      return;
    }
    rt.farmer.tu = tu;
    rt.farmer.tv = tv;
    rt.farmer.task = task;
    rt.farmer.dir = tu >= rt.farmer.u ? 1 : -1;
    rt.farmer.moving = true;
    rt.farmer.ttl = Math.max(rt.farmer.ttl, ttl);
    rt.farmer.waypoints = waypoints.slice();
  }

  stepFarmer(rt, dt) {
    const fm = rt.farmer;
    if (!fm || fm.ttl <= 0) return;
    fm.ttl = Math.max(0, fm.ttl - dt);
    const dx = fm.tu - fm.u, dy = fm.tv - fm.v;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.025) {
      const step = Math.min(dist, dt * 0.95);
      fm.u += (dx / dist) * step;
      fm.v += (dy / dist) * step;
      fm.dir = dx >= 0 ? 1 : -1;
      fm.moving = true;
    } else if (fm.waypoints && fm.waypoints.length > 0) {
      const next = fm.waypoints.shift();
      fm.tu = next[0];
      fm.tv = next[1];
      fm.moving = true;
    } else {
      fm.moving = false;
    }
  }

  // ------------------------------------------------------------------ Live Simulation Step
  stepGrowing(dt) {
    this.seasonTotal = seasonDurationSec(this.farm, this.winterSpeedBonus);
    this.seasonElapsed += dt;

    // Neighbor Consulting Email director
    if (this.pendingEmail) {
      this.pendingEmail.ttl -= dt;
      if (this.pendingEmail.ttl <= 0) {
        this.pendingEmail = null;
        this.emailCooldown = 18;
      }
    } else {
      this.emailCooldown -= dt;
      if (this.emailCooldown <= 0) {
        const pool = CONSULTING_EMAILS.filter((e) => !this.usedEmails.has(e.id));
        const src = pool.length ? pool : CONSULTING_EMAILS;
        if (!pool.length) this.usedEmails.clear();
        const pick = src[Math.floor(Math.random() * src.length)];
        this.usedEmails.add(pick.id);
        this.pendingEmail = { email: pick, ttl: 24 };
      }
    }

    // Step each owned field simultaneously!
    this.farm.fields.forEach((f, idx) => {
      const rt = this.runtime?.[idx];
      if (!f.owned || !rt) return;
      const crop = CROP_BY_ID[f.cropId] || CROP_BY_ID.wheat;
      const up = f.upgrades;

      this.stepFarmer(rt, dt);

      // Tractor seeding sweep fills all 16 plant spots smoothly
      if (rt.seedingAnim > 0) {
        const prevSeeded = rt.seededFrac;
        rt.seedingAnim = Math.max(0, rt.seedingAnim - dt * 0.72);
        if (up.seeder >= 1) {
          rt.seededFrac = Math.max(rt.seededFrac, 1 - rt.seedingAnim);
          const count = Math.round(rt.seededFrac * PLANT_SPOTS);
          for (let k = 0; k < count; k++) rt.planted[k] = true;
        }
        if (prevSeeded < 1 && rt.seededFrac >= 1) {
          rt.seededFrac = 1;
          rt.planted.fill(true);
          rt.diag = tr('Semina completata! Le piante stanno crescendo.', 'Seeding complete! Crops are growing.');
          this.renderDock();
        }
      }
      if (rt.waterFx > 0) rt.waterFx = Math.max(0, rt.waterFx - dt);
      if (rt.fertFx > 0) rt.fertFx = Math.max(0, rt.fertFx - dt);
      if (rt.activeFx) {
        rt.activeFx.ttl -= dt;
        if (rt.activeFx.ttl <= 0) rt.activeFx = null;
      }

      if (rt.harvested) return;

      // Update flying / fleeing birds even while waiting for seeding or harvest
      for (const b of rt.birds) {
        b.age += dt;
        if (b.state === 'fly' && b.age >= 2.3) {
          b.state = 'peck';
          this.tryAutoBirdDefense(f, rt, b, 'earth');
        } else if (b.state === 'peck' && !rt.harvested) {
          const urgMult = 1 + (rt.birdUrgency || 0) * 0.7;
          rt.health = Math.max(0.2, rt.health - dt * 0.0075 * urgMult);
        } else if (b.state === 'flee') {
          b.v -= dt * 0.58;
        }
      }
      rt.birds = rt.birds.filter((b) => !(b.state === 'flee' && b.v < -0.18) && b.age < 22);

      const liveBirds = rt.birds.filter((b) => b.state !== 'flee');
      if (liveBirds.length > 0) {
        rt.birdUrgency = Math.min(1, Math.max(0.16, (rt.birdUrgency || 0.16) + dt * 0.055));
        // On manual fields with no deterrent hardware, show the farmer anxiously waving at the edge!
        if (up.birdDefense === 0 && (!rt.farmer || rt.farmer.ttl <= 0)) {
          this.dispatchFarmer(rt, 0.15, 0.72, 'chase', 1.4);
        }
      } else {
        rt.birdUrgency = 0;
      }

      // Escalate unattended stressor urgency smoothly toward red (1.0)!
      if (rt.fungus) {
        rt.fungus.severity = Math.min(1, rt.fungus.severity + dt * 0.045);
        rt.health = Math.max(0.24, rt.health - dt * 0.0055 * (0.6 + rt.fungus.severity));
      }
      if (rt.dryAlert) {
        rt.dryUrgency = Math.min(1, Math.max(0.16, (rt.dryUrgency || 0.16) + dt * 0.048));
        rt.health = Math.max(0.24, rt.health - dt * 0.0035 * (0.7 + rt.dryUrgency));
      } else {
        rt.dryUrgency = 0;
      }
      if (rt.nutAlert) {
        rt.nutUrgency = Math.min(1, Math.max(0.16, (rt.nutUrgency || 0.16) + dt * 0.048));
        rt.health = Math.max(0.24, rt.health - dt * 0.003 * (0.7 + rt.nutUrgency));
      } else {
        rt.nutUrgency = 0;
      }

      // Wait until all 16 plants are sown before advancing crop growth
      if (rt.seededFrac < 1) return;

      // Once 100% grown, wait for the player to CLICK the field to harvest (never auto-harvest!)
      if (rt.harvestReady) return;

      const activeAlerts = (rt.fungus ? 1 : 0) + (rt.dryAlert ? 1 : 0) + (rt.nutAlert ? 1 : 0);
      const penaltyFactor = (rt.dryAlert ? 0.72 : 1) * (rt.nutAlert ? 0.78 : 1) * (rt.fungus ? 0.68 : 1);
      rt.growth = Math.min(1, rt.growth + (dt / Math.max(22, this.seasonTotal * 0.82)) * penaltyFactor);

      if (rt.growth >= 1) {
        rt.harvestReady = true;
        rt.diag = tr('Raccolto maturo al 100%! Tocca il campo per raccogliere e smistare!', 'Crop 100% ripe! Click the field to harvest & sort!');
        this.renderDock();
        return;
      }

      // ---- 1. Dryness event (~25% growth)
      if (!rt.dryDone && rt.growth >= 0.24 && activeAlerts < 2) {
        rt.dryDone = true;
        if (up.irrigation >= 2) {
          rt.waterFx = 2.6;
          rt.diag = tr('Irrigazione IA autonoma: zona secca irrigata da sola!', 'Auto-Drip AI: dry pocket irrigated automatically!');
        } else {
          rt.dryAlert = true;
          rt.dryUrgency = 0.2;
          rt.diag = tr('Terreno secco! Tocca la chiazza secca sul campo per irrigare.', 'Dry soil! Tap the cracked dry patch on the field to irrigate.');
        }
        this.renderDock();
      }

      // ---- 2. Soil Nutrition event (~55% growth on Strawberries+)
      if (!rt.nutDone && rt.growth >= 0.54 && crop.soilComplexity >= 2 && activeAlerts < 2) {
        rt.nutDone = true;
        if (up.fertilizer >= 2) {
          rt.fertFx = 2.6;
          rt.diag = tr('Fertirrigazione IA: nutrienti dosati dal rover!', 'Auto-Fertilizer Rover: nutrients dosed automatically!');
        } else {
          rt.nutAlert = true;
          rt.nutUrgency = 0.2;
          rt.diag = tr('Carenza di nutrienti! Tocca la zona chiara per concimare.', 'Low nutrients! Tap the pale patch to fertilize.');
        }
        this.renderDock();
      }

      // ---- 3. Fungus Slime outbreak
      if (!rt.fungus && rt.fungusSpawned < 1 && rt.growth >= rt.nextFungusAt && activeAlerts < 2) {
        rt.fungusSpawned += 1;
        if (up.fungusLab >= 2) {
          const eff = Math.min(1, 0.78 + up.fungicide * 0.12);
          rt.health = Math.max(0.35, rt.health - (1 - eff) * 0.12);
          rt.fertFx = 1.6;
          rt.diag = eff >= 0.98
            ? tr('Robot fungicida IA: spore eliminate al 100%!', 'Auto-Fungicide Rover: 100% of spores neutralized!')
            : tr('Robot fungicida IA attivo (compra gli altri Fungicidi per il 100%)!', 'Auto-Fungicide Rover active (buy Violet/Emerald Fungicide for 100%)!');
        } else {
          rt.fungus = {
            x: 0.34 + Math.random() * 0.34,
            y: 0.38 + Math.random() * 0.3,
            strains: crop.fungusStrains,
            severity: 0.24,
            seed: Math.floor(Math.random() * 9000) + 1,
          };
          rt.diag = tr('Fungo sul campo! Tocca la macchia scura per il Lab Funghi!', 'Fungus outbreak! Tap the dark blight patch to open Fungus Lab!');
        }
        this.renderDock();
      }

      // ---- 4. Birds (fly in -> land & peck seeds / harvest!)
      rt.nextBirdIn -= dt;
      if (rt.nextBirdIn <= 0 && liveBirds.length < 2) {
        rt.nextBirdIn = Math.max(6.5, 13 - crop.birds.length * 1.3);
        const sp = crop.birds[Math.floor(Math.random() * crop.birds.length)];
        const bird = {
          id: rt.birdSeq++,
          type: sp,
          u: 0.2 + Math.random() * 0.6,
          v: 0.3 + Math.random() * 0.46,
          state: 'fly',
          age: 0,
          hp: sp === 'vip' ? 2 : 1,
        };
        rt.birds.push(bird);
        this.tryAutoBirdDefense(f, rt, bird, 'sky');
        if (bird.state !== 'flee' && up.birdDefense === 0) {
          rt.diag = tr('Uccelli nel campo! Toccali per far correre il contadino a cacciarli (o compra Difese)!', 'Birds on the field! Tap them so the farmer chases them off (or buy Bird Defenses)!');
        }
        this.renderDock();
      }
    });

    this.renderStatusBar();
    this.renderInfoTab();
  }

  tryAutoBirdDefense(field, rt, bird, bg) {
    if (bird.state === 'flee') return;
    const up = field.upgrades;
    const bm = field.birdModel;
    const bInfo = BIRD_TYPES[bird.type];
    const bName = isEn() ? bInfo.nameEn : bInfo.name;

    if (up.birdDefense >= 4 && (up.camera < 2 || !bm.trained)) {
      if (Math.random() < 0.72) {
        bird.state = 'flee';
        rt.diag = tr(`Drone guardiano IA ha scacciato ${bName}!`, `Guardian Drone chased off ${bName}!`);
        return;
      }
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
    if (Math.random() <= bm.accuracy + 0.12) {
      bird.state = 'flee';
      rt.activeFx = { type: tool, ttl: 1.1 };
      rt.diag = tr(`IA Uccelli → ${bName} scacciato in automatico!`, `Bird AI → ${bName} scared off automatically!`);
    }
  }

  // Manual bird tap: farmer visibly sprints over waving arms (and snaps camera photo if owned)!
  handleBirdTap(fieldIdx, birdId) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt) return;
    const bird = rt.birds.find((b) => b.id === birdId && b.state !== 'flee');
    if (!bird) return;

    let snappedNew = false;
    if (f.upgrades.camera >= 1) {
      const bg = bird.state === 'fly' ? 'sky' : 'earth';
      const pid = `${bird.type}_${bg}`;
      if (!f.photos.includes(pid)) {
        f.photos.push(pid);
        snappedNew = true;
        this.app.save();
        const bName = isEn() ? BIRD_TYPES[bird.type].nameEn : BIRD_TYPES[bird.type].name;
        this.app.toast(
          tr(`Foto salvata: ${bName} (${bg === 'sky' ? 'cielo' : 'terra'})!`, `Photo saved: ${bName} (${bg})!`),
          2200,
        );
      }
    }

    // Farmer runs right up to the bird to snap/shoo it by hand!
    this.dispatchFarmer(rt, clampVal(bird.u - 0.06, 0.08, 0.9), bird.v, snappedNew ? 'snap' : 'chase', 1.8);

    bird.hp -= 1;
    if (bird.hp <= 0) {
      bird.state = 'flee';
      rt.diag = tr('Il contadino ha scacciato l\'uccello a mano!', 'The farmer ran over and chased the bird off!');
    } else {
      this.app.toast(tr('Corvo VIP resistente: toccalo ancora!', 'Tough VIP Raven: tap once more!'), 1600);
    }
    if (!rt.birds.some((b) => b.state !== 'flee')) rt.birdUrgency = 0;
    this.renderInfoTab();
    this.renderDock();
  }

  fireManualDefense(fieldIdx) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt) return;
    if (f.upgrades.birdDefense < 1) {
      // No hardware yet -> farmer runs out to chase 1 bird by hand!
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

  // Plant-by-plant manual sowing (16 clicks by hand at Lv 0 -> 1 click Tractor at Lv 1)!
  manualSeedTap(fieldIdx, preferredSpot = null) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || rt.seededFrac >= 1) return;

    if (f.upgrades.seeder >= 1) {
      rt.seedingAnim = 1.0;
      rt.seededFrac = Math.max(rt.seededFrac, 0.12);
      rt.diag = tr('Trattore seminatore in azione!', 'Seeder Tractor rolling across the field!');
      this.renderDock();
      return;
    }

    let spot = (typeof preferredSpot === 'number' && !rt.planted[preferredSpot])
      ? preferredSpot
      : rt.planted.findIndex((p) => !p);
    if (spot < 0) spot = 0;
    rt.planted[spot] = true;
    const plantedCount = rt.planted.filter(Boolean).length;
    rt.seededFrac = plantedCount / PLANT_SPOTS;

    const sc = spotCoords(spot);
    this.dispatchFarmer(rt, sc.u, sc.v, 'sow', 1.5);

    if (plantedCount >= PLANT_SPOTS) {
      rt.seededFrac = 1;
      rt.diag = tr('Tutte le 16 piante seminate a mano! Le colture crescono.', 'All 16 plants sown by hand! Crops are growing.');
    } else {
      rt.diag = tr(
        `Semina a mano: ${plantedCount}/${PLANT_SPOTS} piante (compra il Trattore nel Negozio per farlo in 1 clic!).`,
        `Hand-sowing: ${plantedCount}/${PLANT_SPOTS} plants (buy Seeder Tractor in Shop for 1-tap sowing!).`,
      );
    }
    this.renderInfoTab();
    this.renderDock();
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

    // Direct stressor / seed-spot / ripe-harvest clicks trigger their action right away!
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
    } else if (hit.kind === 'select-field') {
      // Clicking on the field opens the compact floating Field Info Tab showing stats & stressor urgency!
      this.infoTabOpen = true;
      this.renderInfoTab();
      this.renderDock();
    }
  }

  // ------------------------------------------------------------------ Sub-Modal Launchers
  openFungusForField(fieldIdx) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || !rt.fungus) return;
    const fx = rt.fungus.x, fy = rt.fungus.y;
    if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
    openFungusLab(this.el.overlay, {
      field: f,
      fieldIdx,
      outbreak: rt.fungus,
      onSprayed: (killRate) => {
        if (f.upgrades.fungusLab < 2) {
          this.dispatchFarmer(rt, clampVal(fx - 0.08, 0.08, 0.88), fy, 'spray', 2.6);
        }
        if (killRate >= 0.65) {
          rt.fungus = null;
          rt.health = Math.min(1, rt.health + 0.08);
          rt.diag = tr('Il contadino ha spruzzato il fungicida: fungo eliminato!', 'Fungicide sprayed: fungus cleared from the field!');
        } else {
          rt.fungus.severity = Math.max(0.18, rt.fungus.severity * (1 - killRate));
          rt.diag = tr('Fungo ridotto, ma restano spore: controlla gli assi o compra i Fungicidi nel Negozio!', 'Fungus weakened, spores remain: check axes or buy Violet/Emerald Fungicide in Shop!');
        }
        this.renderUI();
      },
      onOpenShop: (trackId) => this.openShop(fieldIdx, trackId),
      onClose: () => this.renderUI(),
    });
  }

  openSoilForField(fieldIdx, kind) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt) return;
    if (this.stopSubModal) { this.stopSubModal(); this.stopSubModal = null; }
    this.stopSubModal = openSoilSampler(this.el.overlay, {
      field: f,
      fieldIdx,
      kind,
      seed: this.farm.season * 37 + fieldIdx * 11 + (kind === 'dry' ? 1 : 2),
      onApplied: (ev) => {
        if (this.coins >= ev.cost) this.spendCoins(ev.cost);
        if (kind === 'dry') {
          if (ev.coverage >= 0.55) {
            rt.dryAlert = false;
            rt.dryUrgency = 0;
            rt.waterFx = 2.5;
            rt.health = Math.min(1, rt.health + 0.06 * ev.coverage);
            // Farmer visibly runs across the field carrying a watering can to irrigate manually!
            if (f.upgrades.irrigation < 2) {
              const dc = rt.dryCenter || { x: 0.4, y: 0.5 };
              this.dispatchFarmer(rt, dc.x - 0.12, dc.y, 'water', 3.4, [[dc.x + 0.12, dc.y + 0.06], [dc.x, dc.y - 0.05]]);
            }
            rt.diag = tr('Il contadino irriga la zona secca con l\'annaffiatoio!', 'The farmer runs out to water the dry zone!');
          } else {
            rt.diag = tr('Zona secca mancata: pianta altri sensori e riprova!', 'Dry pocket missed — plant sensors & try again!');
          }
        } else if (ev.coverage >= 0.55) {
          rt.nutAlert = false;
          rt.nutUrgency = 0;
          rt.fertFx = 2.5;
          rt.health = Math.min(1, rt.health + 0.06 * ev.coverage);
          if (f.upgrades.fertilizer < 2) {
            const nc = rt.nutCenter || { x: 0.6, y: 0.55 };
            this.dispatchFarmer(rt, nc.x - 0.1, nc.y, 'fert', 3.2, [[nc.x + 0.1, nc.y]]);
          }
          rt.diag = tr('Concimazione manuale completata!', 'Manual fertilization complete!');
        }
        this.renderUI();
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
    this.emailCooldown = 22;
    this.renderStatusBar();

    const ownedCount = this.farm.fields.filter((f) => f.owned).length;
    const rewardCoins = 45 + ownedCount * 20;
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

  // ------------------------------------------------------------------ Manual Per-Field Click-to-Harvest!
  harvestField(fieldIdx) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !f.owned || !rt || !rt.harvestReady || rt.harvested) return;

    const crop = CROP_BY_ID[f.cropId] || CROP_BY_ID.wheat;
    const healthFactor = Math.max(0.25, rt.health);
    const winterBoost = 1 + this.winterSpeedBonus * 0.5;
    const rawCoins = Math.max(15, Math.round(crop.baseYield * healthFactor * winterBoost));
    const autoSorted = f.upgrades.autoSorter >= 1;
    const board = Array.isArray(f.harvestBoard) && f.harvestBoard.length === crop.tree.gates.length
      ? f.harvestBoard.slice()
      : Array(crop.tree.gates.length).fill(null);
    const preEv = !autoSorted && board.every(Boolean) ? evaluateHarvestTree(crop, board) : null;

    const report = {
      fieldIdx,
      field: f,
      crop,
      rawCoins,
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
        if (payout > 0) this.app.earn({ coins: payout });
        rt.harvested = true;
        rt.harvestReady = false;
        rt.birds = [];
        rt.birdUrgency = 0;
        rt.fungus = null;
        rt.dryAlert = false;
        rt.nutAlert = false;
        rt.diag = tr('Campo raccolto! Quando tutti i campi seminati sono raccolti, arriva l\'inverno.', 'Field harvested! Once all sown fields are harvested, winter begins.');
        this.app.save();
        this.checkAllFieldsHarvested();
      },
      onClose: () => {
        this.stopSubModal = null;
        this.renderUI();
      },
    });
  }

  checkAllFieldsHarvested() {
    if (!this.runtime) return;
    const ownedRts = this.farm.fields
      .map((f, idx) => (f.owned ? this.runtime[idx] : null))
      .filter(Boolean);
    const anyHarvested = ownedRts.some((r) => r.harvested);
    const anyStillGrowingOrRipe = ownedRts.some((r) => !r.harvested && r.seededFrac > 0);
    if (anyHarvested && !anyStillGrowingOrRipe) {
      this.finishSeasonYear();
    } else {
      this.renderUI();
    }
  }

  finishSeasonYear() {
    this.farm.totalHarvests = (this.farm.totalHarvests || 0) + 1;
    this.farm.season += 1;
    this.phase = 'prep';
    this.runtime = null;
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
    this.app.toast(tr(`Campo #${idx + 1} acquistato! Parte da zero: potenzialo!`, `Field #${idx + 1} unlocked! It starts fresh — build it up!`), 2800);
    this.renderUI();
  }

  // Contextual upgrade guidance: tells the player WHICH upgrades solve their current field's bottlenecks!
  getRecommendedUpgrades(field, rt) {
    const rec = new Map(); // trackId -> short reason badge
    const crop = CROP_BY_ID[field.cropId] || CROP_BY_ID.wheat;
    const up = field.upgrades;

    if (up.seeder === 0) {
      rec.set('seeder', tr('Evita 16 clic a mano!', 'Skip 16 hand-sowing taps!'));
    }
    if ((rt && rt.birds?.some((b) => b.state !== 'flee')) || up.birdDefense === 0) {
      if (up.birdDefense === 0) rec.set('birdDefense', tr('Contro i corvi!', 'Stops crows!'));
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
      if (up.soilProbe === 0) rec.set('soilProbe', tr('Letture più veloci!', 'Faster sensor readings!'));
      if (rt?.dryAlert && up.irrigation === 0) rec.set('irrigation', tr('Cerchio + -40% costo acqua!', 'Circle + -40% water cost!'));
    }
    if (rt?.nutAlert && up.fertilizer === 0) {
      rec.set('fertilizer', tr('Cerchio + -40% concime!', 'Circle + -40% fertilizer!'));
    }
    return rec;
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

        // Put Fungicides & recommended upgrades cleanly organized so it's super easy to find what you need!
        const orderedTracks = UPGRADE_TRACKS.slice().sort((a, b) => {
          const aFocus = a.id === focusTrackId ? -2 : recs.has(a.id) ? -1 : 0;
          const bFocus = b.id === focusTrackId ? -2 : recs.has(b.id) ? -1 : 0;
          return aFocus - bFocus;
        });

        const upgSec =
          `<h3 class="fm-sec-h">${tr(`Fungicidi, Sensori e Macchine · Campo #${fIdx + 1}`, `Fungicides, Sensors & Machines · Field #${fIdx + 1}`)}</h3>` +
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
                  ? `<button class="btn ${active ? 'olive' : ''}" data-pickcrop="${c.id}" ${active || this.phase === 'growing' ? 'disabled' : ''}>${active ? tr('Scelta', 'Active') : (this.phase === 'growing' ? tr('Prossimo anno', 'Next year') : tr('Pianta', 'Select'))}</button>`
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
          if (this.phase === 'prep') {
            f.cropId = cid;
            f.harvestBoard = null;
          }
          this.app.save();
          draw();
          this.renderUI();
        }));
        body.querySelectorAll('[data-pickcrop]').forEach((b) => b.addEventListener('click', () => {
          if (this.phase !== 'prep') return;
          const cid = b.dataset.pickcrop;
          if (f.unlockedCrops.includes(cid)) {
            f.cropId = cid;
            f.harvestBoard = null;
            this.app.save();
            draw();
            this.renderUI();
          }
        }));
        body.querySelectorAll('[data-buyup]').forEach((b) => b.addEventListener('click', () => {
          const tid = b.dataset.buyup;
          const trk = UPGRADE_TRACKS.find((t) => t.id === tid);
          if (!trk) return;
          const lv = f.upgrades[tid] || 0;
          const next = trk.tiers[lv + 1];
          if (!next || !this.spendCoins(next.cost)) return;
          f.upgrades[tid] = lv + 1;
          if (rt) {
            if (tid === 'seeder' && f.upgrades.seeder >= 2 && rt.seededFrac < 1) {
              rt.seededFrac = 1; rt.planted.fill(true); rt.seedingAnim = 0.7;
            }
            if (tid === 'irrigation' && f.upgrades.irrigation >= 2 && rt.dryAlert) {
              rt.dryAlert = false; rt.dryUrgency = 0; rt.waterFx = 2.0;
            }
            if (tid === 'fertilizer' && f.upgrades.fertilizer >= 2 && rt.nutAlert) {
              rt.nutAlert = false; rt.nutUrgency = 0; rt.fertFx = 2.0;
            }
            if (tid === 'fungusLab' && f.upgrades.fungusLab >= 2 && rt.fungus) {
              rt.fungus = null; rt.fertFx = 1.6;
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
    this.el.topShopBtn?.classList.toggle('fm-shop-blink', this.phase === 'prep' && this.active);
    this.renderStatusBar();
    this.renderInfoTab();
    this.renderDock();
  }

  renderStatusBar() {
    if (!this.el.statusBar) return;
    let pct = 0;
    if (this.phase === 'growing' && this.runtime) {
      const ownedRts = this.farm.fields.map((f, i) => (f.owned ? this.runtime[i] : null)).filter(Boolean);
      const avgG = ownedRts.length
        ? ownedRts.reduce((s, r) => s + (r.harvested ? 1 : r.growth), 0) / ownedRts.length
        : 0;
      pct = Math.min(100, Math.round(avgG * 100));
    }
    const phaseLbl = this.phase === 'prep'
      ? tr(`Anno ${this.farm.season} · Preparazione`, `Year ${this.farm.season} · Prep`)
      : tr(`Anno ${this.farm.season} · Crescita (${pct}%)`, `Year ${this.farm.season} · Growing (${pct}%)`);

    const anyAuto = this.farm.fields.some((f) => f.owned && fieldAutomationScore(f) > 0);
    const sig = `${this.phase}|${this.farm.season}|${!!this.pendingEmail}|${anyAuto}|${this.turbo}|${isEn()}`;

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
        `<div class="fm-prog-track"><div class="fm-prog-fill" style="width:${pct}%"></div></div>` +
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
      if (fill) fill.style.width = `${pct}%`;
    }
  }

  // Small floating Field Info Tab showing current stats & 4 stressor pills (grey-green OK -> escalating red!)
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
    const crop = CROP_BY_ID[f.cropId] || CROP_BY_ID.wheat;
    const rt = this.runtime?.[fIdx];
    const autoPts = fieldAutomationScore(f);

    const growthPct = !rt ? 0 : rt.harvested ? 100 : Math.round(rt.growth * 100);
    const hpPct = rt ? Math.max(10, Math.round(rt.health * 100)) : 100;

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

    // Update live stats & stressor urgency classes IN PLACE (smooth real-time escalation, zero button detach!)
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
    this.el.topShopBtn?.classList.toggle('fm-shop-blink', this.phase === 'prep' && this.active);

    if (!this.farm.fields[this.selectedField]?.owned) this.selectedField = 0;
    const f = this.farm.fields[this.selectedField];
    const crop = CROP_BY_ID[f.cropId] || CROP_BY_ID.wheat;
    const up = f.upgrades;
    const rt = this.runtime?.[this.selectedField];
    const autoPts = fieldAutomationScore(f);

    const ownedFields = this.farm.fields.map((fl, i) => ({ fl, i })).filter((x) => x.fl.owned);
    const tabs = ownedFields.length > 1
      ? '<div class="fm-field-tabs">' +
          ownedFields.map(({ i }) => `<button class="btn rl-mini${i === this.selectedField ? ' olive' : ''}" data-dfield="${i}">#${i + 1}</button>`).join('') +
        '</div>'
      : '';

    let diagTxt = '';
    let btnsHTML = '';

    if (this.phase === 'prep') {
      const speedTxt = this.winterSpeedBonus > 0
        ? ` · +${Math.round(this.winterSpeedBonus * 100)}% ${tr('bonus inverno', 'winter speed')}`
        : '';
      diagTxt = `${tr('Campo', 'Field')} #${this.selectedField + 1}: <b>${cropTitle(crop)}</b> (${tr('Automazione', 'Automation')} ${autoPts}/6${speedTxt})`;

      const cropPills = f.unlockedCrops.length > 1
        ? f.unlockedCrops.map((cid) => {
          const cObj = CROP_BY_ID[cid];
          return `<button class="btn rl-mini${f.cropId === cid ? ' olive' : ''}" data-dcrop="${cid}">${cropTitle(cObj)}</button>`;
        }).join('')
        : '';

      btnsHTML =
        (cropPills ? `<div class="fm-quick-row">${cropPills}</div>` : '') +
        '<div class="fm-dock-actions">' +
          `<button class="btn fm-shop-blink" id="fm-dock-shop">${tr(`Negozio #${this.selectedField + 1}`, `Shop #${this.selectedField + 1}`)}</button>` +
          (up.camera >= 2 ? `<button class="btn" id="fm-dock-birdai">${tr('IA Uccelli', 'Bird AI')} (${Math.round(f.birdModel.accuracy * 100)}%)</button>` : '') +
          `<button class="btn primary" id="fm-start-season">${tr('Inizia stagione ➜', 'Start Season ➜')}</button>` +
        '</div>';
    } else if (this.phase === 'growing' && rt) {
      diagTxt = `<b>#${this.selectedField + 1} ${cropTitle(crop)}:</b> ${rt.diag}`;
      const quick = [];
      const plantedCount = Array.isArray(rt.planted) ? rt.planted.filter(Boolean).length : Math.round(rt.seededFrac * PLANT_SPOTS);
      const hasLiveBirds = rt.birds && rt.birds.some((b) => b.state !== 'flee');

      if (rt.harvestReady && !rt.harvested) {
        quick.push(`<button class="btn primary" id="fm-act-harvest">${tr(`Raccogli #${this.selectedField + 1}! ➜`, `Harvest #${this.selectedField + 1}! ➜`)}</button>`);
      } else if (!rt.harvested && rt.seededFrac < 1) {
        quick.push(
          `<button class="btn primary" id="fm-act-seed">${up.seeder >= 1
            ? tr('Avvia trattore', 'Run Tractor')
            : tr(`Semina (${plantedCount}/${PLANT_SPOTS})`, `Sow (${plantedCount}/${PLANT_SPOTS})`)}</button>`,
        );
      }

      if (hasLiveBirds) {
        if (up.birdDefense >= 1) {
          quick.push(`<button class="btn olive" id="fm-act-scare">${tr('Attiva difesa!', 'Fire Defense!')}</button>`);
        } else {
          quick.push(`<button class="btn olive" id="fm-act-scare">${tr('Scaccia uccello!', 'Shoo Bird!')}</button>`);
        }
      } else if (up.birdDefense >= 1 && !rt.harvested) {
        quick.push(`<button class="btn" id="fm-act-scare">${tr('Attiva difesa', 'Fire Defense')}</button>`);
      }

      if (up.camera >= 2) {
        quick.push(`<button class="btn" id="fm-dock-birdai">${tr('IA Uccelli', 'Bird AI')} (${Math.round(f.birdModel.accuracy * 100)}%)</button>`);
      }
      if (rt.fungus) {
        quick.push(`<button class="btn olive" id="fm-act-fung">${tr('Lab Funghi!', 'Fungus Lab!')}</button>`);
      }
      if (rt.dryAlert) {
        quick.push(`<button class="btn olive" id="fm-act-dry">${tr('Irriga!', 'Irrigate!')}</button>`);
      }
      if (rt.nutAlert) {
        quick.push(`<button class="btn olive" id="fm-act-nut">${tr('Concima!', 'Fertilize!')}</button>`);
      }

      // If at least one field is already harvested and remaining fields were never sown, offer End Year!
      const anyHarv = this.runtime.some((r) => r && r.harvested);
      const anyActiveSown = this.runtime.some((r) => r && !r.harvested && r.seededFrac > 0);
      if (anyHarv && !anyActiveSown) {
        quick.push(`<button class="btn primary" id="fm-end-year">${tr('Concludi anno ➜', 'End Year ➜')}</button>`);
      }

      quick.push(`<button class="btn" id="fm-dock-shop">${tr(`Negozio #${this.selectedField + 1}`, `Shop #${this.selectedField + 1}`)}</button>`);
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
    this.el.dock.querySelectorAll('[data-dcrop]').forEach((b) => b.addEventListener('click', () => {
      const cid = b.dataset.dcrop;
      if (this.phase === 'prep' && f.unlockedCrops.includes(cid)) {
        f.cropId = cid;
        f.harvestBoard = null;
        this.app.save();
        this.renderInfoTab();
        this.renderDock();
      }
    }));
    this.el.dock.querySelector('#fm-dock-shop')?.addEventListener('click', () => this.openShop(this.selectedField));
    this.el.dock.querySelector('#fm-dock-birdai')?.addEventListener('click', () => this.openBirdTrainerForField(this.selectedField));
    this.el.dock.querySelector('#fm-start-season')?.addEventListener('click', () => this.startSeason());
    this.el.dock.querySelector('#fm-act-seed')?.addEventListener('click', () => this.manualSeedTap(this.selectedField));
    this.el.dock.querySelector('#fm-act-scare')?.addEventListener('click', () => this.fireManualDefense(this.selectedField));
    this.el.dock.querySelector('#fm-act-fung')?.addEventListener('click', () => this.openFungusForField(this.selectedField));
    this.el.dock.querySelector('#fm-act-dry')?.addEventListener('click', () => this.openSoilForField(this.selectedField, 'dry'));
    this.el.dock.querySelector('#fm-act-nut')?.addEventListener('click', () => this.openSoilForField(this.selectedField, 'nut'));
    this.el.dock.querySelector('#fm-act-harvest')?.addEventListener('click', () => this.harvestField(this.selectedField));
    this.el.dock.querySelector('#fm-end-year')?.addEventListener('click', () => this.finishSeasonYear());
  }
}

function clampVal(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
