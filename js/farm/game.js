// "La mia fattoria" / "My Farm" — Capstone Season Simulation & Screen Controller.
// Combines Overfitting Curve Fitting (Winter), Train/Test Bird Camera Curation, Fungus Lab Clustering,
// Cloudy Soil Sampling (Precision Irrigation & Fertilizer), Farmhouse Neighbor Consulting, and
// Per-Field Decision-Tree Harvest Sorting, scaling from manual farming to full multi-field AI automation!
// Zero raw emoji; 100% bilingual IT / EN.
import { applyCoinAdjustment } from '../cloud.js';
import { spriteImgHTML } from '../weighing/sprites.js';
import { tr, isEn } from '../i18n.js';
import {
  CROPS, CROP_BY_ID, FIELD_COSTS, MAX_FIELDS, BIRD_TYPES, UPGRADE_TRACKS,
  CONSULTING_EMAILS, bestDefenseForBird, fieldAutomationScore, seasonDurationSec,
  evaluateHarvestTree, defaultField, cropTitle, trackTitle, tierTitle, tierDesc, farmHelpHTML,
} from './data.js';
import { drawFarmsteadScene } from './art.js';
import {
  openWinterAnalytics, openBirdTrainer, openFungusLab, openSoilSampler,
  openConsultingModal, openHarvestModal,
} from './minigames.js';

export class FarmGame {
  constructor(root, app) {
    this.root = root;
    this.app = app;
    this.active = false;
    this.selectedField = 0;

    // Season state machine: 'prep' -> 'growing' -> 'harvest' (with Winter PC curves at the start of each year)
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

    this.el = {
      statusBar: root.querySelector('#fm-statusbar'),
      canvas: root.querySelector('#fm-canvas'),
      dock: root.querySelector('#fm-dock'),
      overlay: root.querySelector('#fm-overlay'),
    };

    this.el.canvas?.addEventListener('pointerdown', (e) => this.onCanvasTap(e));
  }

  get farm() { return this.app.getState().farm; }
  get coins() { return this.app.getState().coins; }

  helpHTML() { return farmHelpHTML(); }

  show() {
    this.active = true;
    if (!this.farm.fields[this.selectedField]?.owned) this.selectedField = 0;
    this.renderUI();
    // Start of a new year: offer the cozy Winter Farmhouse Computer curve-fitting briefing!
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
  }

  refresh() {
    if (!this.active) return;
    this._statusSig = '';
    this.renderUI();
  }

  reset() {
    this.hide();
    this.selectedField = 0;
    this.phase = 'prep';
    this.winterDoneForSeason = 0;
    this.winterSpeedBonus = 0;
    this.turbo = false;
    this.seasonElapsed = 0;
    this.runtime = null;
    this.pendingEmail = null;
    this._statusSig = '';
    if (this.el.overlay) this.el.overlay.hidden = true;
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
  startSeason() {
    // Charge any per-field advanced seed cost if affordable (never blocks starting if low on coins)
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

    this.runtime = this.farm.fields.map((f, idx) => {
      if (!f.owned) return null;
      const autoSeed = f.upgrades.seeder >= 2;
      return {
        seededFrac: autoSeed ? 1 : 0,
        seedingAnim: autoSeed ? 1.0 : 0,
        growth: 0,
        health: 1.0,
        birds: [],
        nextBirdIn: 6 + idx * 3,
        birdSeq: 1,
        fungus: null,
        fungusSpawned: 0,
        nextFungusAt: 0.36 + (idx % 2) * 0.12,
        dryAlert: false,
        dryDone: false,
        dryCenter: { x: 0.32 + (idx % 2) * 0.34, y: 0.45 },
        nutAlert: false,
        nutDone: false,
        nutCenter: { x: 0.66 - (idx % 2) * 0.32, y: 0.62 },
        waterFx: 0,
        fertFx: 0,
        activeFx: null, // { type: 'scarecrow'|'sound'|'laser', ttl, tx, ty }
        diag: autoSeed
          ? tr('Robot seminatore IA: campo seminato!', 'Auto-Seeder Robot: field sown!')
          : tr('Semina il campo per far crescere le piante!', 'Sow the field so crops begin growing!'),
      };
    });

    this.renderUI();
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
        this.renderStatusBar();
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
        this.renderStatusBar();
      }
    }

    const seasonProg = Math.min(1, this.seasonElapsed / Math.max(1, this.seasonTotal));

    // Step each owned field simultaneously!
    this.farm.fields.forEach((f, idx) => {
      const rt = this.runtime?.[idx];
      if (!f.owned || !rt) return;
      const crop = CROP_BY_ID[f.cropId] || CROP_BY_ID.wheat;
      const up = f.upgrades;

      // Tractor seeding animation completion
      if (rt.seedingAnim > 0) {
        const prevSeeded = rt.seededFrac;
        rt.seedingAnim = Math.max(0, rt.seedingAnim - dt * 0.65);
        if (up.seeder >= 1) rt.seededFrac = Math.max(rt.seededFrac, 1 - rt.seedingAnim);
        if (prevSeeded < 1 && rt.seededFrac >= 1) {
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

      // If not seeded yet, wait for manual/tractor seeding
      if (rt.seededFrac < 1) return;

      // Count active manual crises on this field so we NEVER overwhelm the player (>2 at once)
      const activeAlerts = (rt.fungus ? 1 : 0) + (rt.dryAlert ? 1 : 0) + (rt.nutAlert ? 1 : 0);

      // Crop growth rate (slowed if dry, hungry, or covered in fungal slime)
      const penaltyFactor = (rt.dryAlert ? 0.72 : 1) * (rt.nutAlert ? 0.78 : 1) * (rt.fungus ? 0.68 : 1);
      rt.growth = Math.min(1, rt.growth + (dt / Math.max(24, this.seasonTotal * 0.86)) * penaltyFactor);

      // ---- 1. Dryness event (~26% progress)
      if (!rt.dryDone && rt.growth >= 0.24 && activeAlerts < 2) {
        rt.dryDone = true;
        if (up.irrigation >= 2) {
          rt.waterFx = 2.4;
          rt.diag = tr('Irrigazione IA autonoma: zona secca irrigata con precisione!', 'Auto-Drip AI: dry pocket irrigated automatically!');
        } else {
          rt.dryAlert = true;
          rt.diag = tr('Terreno secco rilevato! Campiona il suolo per irrigare.', 'Dry soil detected! Sample soil to irrigate.');
        }
        this.renderDock();
      }

      // ---- 2. Soil Nutrition event (~56% progress on crops >= Strawberries, or mild late check)
      if (!rt.nutDone && rt.growth >= 0.54 && crop.soilComplexity >= 2 && activeAlerts < 2) {
        rt.nutDone = true;
        if (up.fertilizer >= 2) {
          rt.fertFx = 2.4;
          rt.diag = tr('Fertirrigazione IA: nutrienti dosati in automatico!', 'Auto-Fertilizer Rover: nutrients dosed automatically!');
        } else {
          rt.nutAlert = true;
          rt.diag = tr('Carenza di nutrienti! Campiona il suolo per concimare.', 'Low soil nutrients! Sample soil to fertilize.');
        }
        this.renderDock();
      }

      // ---- 3. Fungus Slime outbreak
      if (!rt.fungus && rt.fungusSpawned < 1 && rt.growth >= rt.nextFungusAt && activeAlerts < 2) {
        rt.fungusSpawned += 1;
        if (up.fungusLab >= 2) {
          // Auto-Fungicide Rover neutralizes it automatically!
          const eff = Math.min(1, 0.78 + up.fungicide * 0.12);
          rt.health = Math.max(0.35, rt.health - (1 - eff) * 0.12);
          rt.fertFx = 1.6;
          rt.diag = eff >= 0.98
            ? tr('Robot fungicida IA: spore eliminate al 100%!', 'Auto-Fungicide Rover: 100% of spores neutralized!')
            : tr('Robot fungicida IA attivo (potenzia Spettro fungicidi per il 100%)!', 'Auto-Fungicide Rover active (upgrade Fungicide Spectrum for 100%)!');
        } else {
          rt.fungus = {
            x: 0.3 + Math.random() * 0.4,
            y: 0.35 + Math.random() * 0.35,
            strains: crop.fungusStrains,
            severity: 0.25,
            seed: Math.floor(Math.random() * 9000) + 1,
          };
          rt.diag = tr('Fungo scuro sul campo! Apri il Laboratorio Funghi!', 'Dark fungus spreading! Open the Fungus Lab!');
        }
        this.renderDock();
      }

      if (rt.fungus) {
        rt.fungus.severity = Math.min(1, rt.fungus.severity + dt * 0.035);
        rt.health = Math.max(0.25, rt.health - dt * 0.0055 * rt.fungus.severity);
      }
      if (rt.dryAlert) rt.health = Math.max(0.25, rt.health - dt * 0.0035);
      if (rt.nutAlert) rt.health = Math.max(0.25, rt.health - dt * 0.003);

      // ---- 4. Birds (fly in -> land & peck seeds / harvest!)
      rt.nextBirdIn -= dt;
      const liveBirds = rt.birds.filter((b) => b.state !== 'flee');
      if (rt.nextBirdIn <= 0 && liveBirds.length < 2) {
        rt.nextBirdIn = Math.max(6.5, 13 - crop.birds.length * 1.4);
        const sp = crop.birds[Math.floor(Math.random() * crop.birds.length)];
        const bird = {
          id: rt.birdSeq++,
          type: sp,
          u: 0.18 + Math.random() * 0.64,
          v: 0.28 + Math.random() * 0.5,
          state: 'fly', // 'fly' (sky bg!) -> 'peck' (earth bg!) -> 'flee'
          age: 0,
          hp: sp === 'vip' ? 2 : 1,
          checkedSky: false,
          checkedEarth: false,
        };
        rt.birds.push(bird);
        this.tryAutoBirdDefense(f, rt, bird, 'sky');
        this.renderDock();
      }

      for (const b of rt.birds) {
        b.age += dt;
        if (b.state === 'fly' && b.age >= 2.4) {
          b.state = 'peck';
          this.tryAutoBirdDefense(f, rt, b, 'earth');
        } else if (b.state === 'peck') {
          rt.health = Math.max(0.2, rt.health - dt * 0.008);
        } else if (b.state === 'flee') {
          b.v -= dt * 0.55;
        }
      }
      rt.birds = rt.birds.filter((b) => !(b.state === 'flee' && b.v < -0.15) && b.age < 20);
    });

    this.renderStatusBar();

    // End of season -> transition to Harvest & Per-Field Decision-Tree Sorting!
    const allGrown = this.farm.fields.every((f, idx) => !f.owned || (this.runtime[idx] && this.runtime[idx].growth >= 1));
    if (seasonProg >= 1 || allGrown) {
      this.enterHarvest();
    }
  }

  // Check if field's AI Bird Detector + installed Defense Hardware automatically scares `bird` on `bg` ('sky'|'earth')
  tryAutoBirdDefense(field, rt, bird, bg) {
    if (bird.state === 'flee') return;
    const up = field.upgrades;
    const bm = field.birdModel;
    const bInfo = BIRD_TYPES[bird.type];
    const bName = isEn() ? bInfo.nameEn : bInfo.name;

    // Guardian Drone Lv 4 with trained AI intercepts everything; even without full AI it intercepts 70% on sight!
    if (up.birdDefense >= 4 && (up.camera < 2 || !bm.trained)) {
      if (Math.random() < 0.72) {
        bird.state = 'flee';
        rt.diag = tr(`Drone guardiano IA ha scacciato ${bName}!`, `Guardian Drone chased off ${bName}!`);
        return;
      }
    }

    if (up.camera < 2 || !bm.trained) return;

    // Check background generalization (Sky vs Earth)!
    if (bg === 'sky' && !bm.hasSky) {
      rt.diag = tr('IA Uccelli: manca sfondo CIELO nel training set!', 'Bird AI: missing SKY background photos in training set!');
      return;
    }
    if (bg === 'earth' && !bm.hasEarth) {
      rt.diag = tr('IA Uccelli: manca sfondo TERRA nel training set!', 'Bird AI: missing EARTH background photos in training set!');
      return;
    }
    // Check species coverage!
    if (!bm.species.includes(bird.type)) {
      rt.diag = tr(`IA Uccelli: non conosce "${bName}"! Scattagli una foto e ri-addestra.`, `Bird AI: doesn't know "${bName}" yet! Snap its photo & retrain.`);
      return;
    }
    // Check hardware match!
    const tool = bestDefenseForBird(up.birdDefense, bird.type);
    if (!tool) {
      const why = isEn() ? bInfo.immuneNoteEn : bInfo.immuneNote;
      rt.diag = why || tr('Compra una difesa anti-uccelli nel negozio del campo!', 'Buy a Bird Defense device in the Field Shop!');
      return;
    }
    if (Math.random() <= bm.accuracy + 0.12) {
      bird.state = 'flee';
      rt.activeFx = { type: tool, ttl: 1.1 };
      rt.diag = tr(`IA Uccelli → ${bName} scacciato in automatico!`, `Bird AI → ${bName} scared off automatically!`);
    }
  }

  // Manual defense button or tapping a bird on the canvas
  handleBirdTap(fieldIdx, birdId) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt) return;
    const bird = rt.birds.find((b) => b.id === birdId && b.state !== 'flee');
    if (!bird) return;

    // If field has Camera (Lv >= 1), automatically snap & save this bird + background photo!
    if (f.upgrades.camera >= 1) {
      const bg = bird.state === 'fly' ? 'sky' : 'earth';
      const pid = `${bird.type}_${bg}`;
      if (!f.photos.includes(pid)) {
        f.photos.push(pid);
        this.app.save();
        const bName = isEn() ? BIRD_TYPES[bird.type].nameEn : BIRD_TYPES[bird.type].name;
        this.app.toast(
          tr(`Foto salvata: ${bName} (${bg === 'sky' ? 'cielo' : 'terra'})!`, `Photo saved: ${bName} (${bg})!`),
          2200,
        );
      }
    }

    bird.hp -= 1;
    if (bird.hp <= 0) {
      bird.state = 'flee';
      rt.diag = tr('Uccello scacciato!', 'Bird chased away!');
    } else {
      this.app.toast(tr('Corvo VIP resistente: toccalo ancora!', 'Tough VIP Raven: tap once more!'), 1600);
    }
    this.renderDock();
  }

  fireManualDefense(fieldIdx) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || f.upgrades.birdDefense < 1) return;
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
      rt.diag = tr(`Difesa attivata: ${scared} uccelli scacciati!`, `Defense triggered: ${scared} birds scared off!`);
    } else if (blockedNote) {
      rt.diag = blockedNote;
      this.app.toast(blockedNote, 2600);
    } else {
      const topTool = ['scarecrow', 'sound', 'laser', 'drone'][f.upgrades.birdDefense - 1];
      rt.activeFx = { type: topTool, ttl: 0.9 };
    }
    this.renderDock();
  }

  manualSeedTap(fieldIdx) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || rt.seededFrac >= 1) return;
    if (f.upgrades.seeder >= 1) {
      rt.seedingAnim = 1.0;
      rt.seededFrac = 0.25;
      rt.diag = tr('Trattore seminatore in azione!', 'Seeder Tractor rolling!');
    } else {
      rt.seededFrac = Math.min(1, rt.seededFrac + 0.34);
      if (rt.seededFrac >= 0.99) {
        rt.seededFrac = 1;
        rt.diag = tr('Semina completata! Le piante stanno crescendo.', 'Seeding complete! Crops are growing.');
      }
    }
    this.renderDock();
  }

  // ------------------------------------------------------------------ Canvas Hit Handling
  onCanvasTap(e) {
    if (!this.el.canvas || !this.el.overlay.hidden) return;
    const r = this.el.canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const hit = this.hitBoxes.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
    if (!hit) return;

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
      this.renderDock();
    }
    if (hit.kind === 'bird') {
      this.handleBirdTap(hit.fieldIdx, hit.birdId);
    } else if (hit.kind === 'seed') {
      this.manualSeedTap(hit.fieldIdx);
    } else if (hit.kind === 'fungus') {
      this.openFungusForField(hit.fieldIdx);
    } else if (hit.kind === 'dry' || hit.kind === 'nut') {
      this.openSoilForField(hit.fieldIdx, hit.kind);
    }
  }

  // ------------------------------------------------------------------ Sub-Modal Launchers
  openFungusForField(fieldIdx) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt || !rt.fungus) return;
    openFungusLab(this.el.overlay, {
      field: f,
      fieldIdx,
      outbreak: rt.fungus,
      onSprayed: (killRate) => {
        if (killRate >= 0.65) {
          rt.fungus = null;
          rt.health = Math.min(1, rt.health + 0.08);
          rt.diag = tr('Fungo eliminato dal campo!', 'Fungus cleared from the field!');
        } else {
          rt.fungus.severity = Math.max(0.15, rt.fungus.severity * (1 - killRate));
          rt.diag = tr('Fungo ridotto, ma restano spore: migliora gli assi o il fungicida!', 'Fungus weakened, spores remain: check axes or upgrade fungicide!');
        }
        this.renderDock();
      },
      onClose: () => this.renderDock(),
    });
  }

  openSoilForField(fieldIdx, kind) {
    const f = this.farm.fields[fieldIdx];
    const rt = this.runtime?.[fieldIdx];
    if (!f || !rt) return;
    openSoilSampler(this.el.overlay, {
      field: f,
      fieldIdx,
      kind,
      seed: this.farm.season * 37 + fieldIdx * 11 + (kind === 'dry' ? 1 : 2),
      onApplied: (ev) => {
        if (this.coins >= ev.cost) this.spendCoins(ev.cost);
        if (kind === 'dry') {
          if (ev.coverage >= 0.55) {
            rt.dryAlert = false;
            rt.waterFx = 2.2;
            rt.health = Math.min(1, rt.health + 0.06 * ev.coverage);
            rt.diag = tr('Irrigazione mirata completata!', 'Precision irrigation complete!');
          } else {
            rt.diag = tr('La zona secca non è stata coperta abbastanza: riprova!', 'Dry pocket missed — sample & try again!');
          }
        } else if (ev.coverage >= 0.55) {
          rt.nutAlert = false;
          rt.fertFx = 2.2;
          rt.health = Math.min(1, rt.health + 0.06 * ev.coverage);
          rt.diag = tr('Concimazione di precisione completata!', 'Precision fertilization complete!');
        }
        this.renderDock();
      },
      onClose: () => this.renderDock(),
    });
  }

  openBirdTrainerForField(fieldIdx) {
    const f = this.farm.fields[fieldIdx];
    if (!f || f.upgrades.camera < 2) return;
    openBirdTrainer(this.el.overlay, {
      field: f,
      fieldIdx,
      onSaved: () => {
        this.app.save();
        // Immediately re-check any birds currently on this field!
        const rt = this.runtime?.[fieldIdx];
        if (rt) {
          for (const b of rt.birds) {
            this.tryAutoBirdDefense(f, rt, b, b.state === 'fly' ? 'sky' : 'earth');
          }
        }
      },
      onClose: () => this.renderDock(),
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

  // ------------------------------------------------------------------ End-of-Season Harvest
  enterHarvest() {
    this.phase = 'harvest';
    this.pendingEmail = null;
    const reports = [];
    this.farm.fields.forEach((f, idx) => {
      if (!f.owned) return;
      const crop = CROP_BY_ID[f.cropId] || CROP_BY_ID.wheat;
      const rt = this.runtime?.[idx];
      const seededFactor = rt ? Math.max(0.25, rt.seededFrac) : 1;
      const healthFactor = rt ? Math.max(0.25, rt.health) : 1;
      const winterBoost = 1 + this.winterSpeedBonus * 0.5;
      const rawCoins = Math.max(15, Math.round(crop.baseYield * seededFactor * healthFactor * winterBoost));
      const autoSorted = f.upgrades.autoSorter >= 1;
      const board = Array.isArray(f.harvestBoard) && f.harvestBoard.length === crop.tree.gates.length
        ? f.harvestBoard.slice()
        : Array(crop.tree.gates.length).fill(null);
      const preEv = !autoSorted && board.every(Boolean) ? evaluateHarvestTree(crop, board) : null;
      reports.push({
        fieldIdx: idx,
        field: f,
        crop,
        rawCoins,
        autoSorted,
        board,
        testedEv: preEv,
      });
    });

    openHarvestModal(this.el.overlay, {
      farm: this.farm,
      fieldReports: reports,
      onFinishHarvest: (payout) => {
        if (payout > 0) this.app.earn({ coins: payout });
        this.farm.totalHarvests += 1;
        this.farm.season += 1;
        this.phase = 'prep';
        this.runtime = null;
        this.winterSpeedBonus = 0;
        this.app.save();
        this.renderUI();
        this.openWinterBriefing();
      },
    });
  }

  // ------------------------------------------------------------------ Buying Fields, Crops & Upgrades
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
    const cost = FIELD_COSTS[idx];
    if (this.coins < cost) {
      this.app.toast(tr(`Servono ${cost} monete per comprare il Campo #${idx + 1}!`, `You need ${cost} coins to buy Field #${idx + 1}!`), 2500);
      return;
    }
    this.spendCoins(cost);
    this.farm.fields[idx] = defaultField(true);
    if (this.phase === 'growing' && this.runtime) {
      this.runtime[idx] = {
        seededFrac: 0, seedingAnim: 0, growth: 0, health: 1.0,
        birds: [], nextBirdIn: 8, birdSeq: 1, fungus: null, fungusSpawned: 0, nextFungusAt: 0.45,
        dryAlert: false, dryDone: false, dryCenter: { x: 0.4, y: 0.5 },
        nutAlert: false, nutDone: false, nutCenter: { x: 0.6, y: 0.5 },
        waterFx: 0, fertFx: 0, activeFx: null,
        diag: tr('Nuovo campo acquistato! Seminalo subito!', 'New field purchased! Sow it right away!'),
      };
    }
    this.selectedField = idx;
    this.app.save();
    this.app.toast(tr(`Campo #${idx + 1} acquistato! Parte da zero: potenzialo!`, `Field #${idx + 1} unlocked! It starts fresh — build it up!`), 2800);
    this.renderUI();
  }

  openShop(initialFieldIdx = this.selectedField) {
    let fIdx = this.farm.fields[initialFieldIdx]?.owned ? initialFieldIdx : 0;

    this.app.openSheet(tr('Negozio della Fattoria', 'Farm Upgrade Shop'), (body) => {
      const draw = () => {
        const f = this.farm.fields[fIdx];
        const nextFieldIdx = this.farm.fields.findIndex((x) => !x.owned);

        const fieldTabs = '<div class="rl-pills" style="margin-bottom:8px">' +
          this.farm.fields.map((fl, i) => (fl.owned
            ? `<button class="btn rl-pill${i === fIdx ? ' on' : ''}" data-sfield="${i}">${tr('Campo', 'Field')} #${i + 1}</button>`
            : (i === nextFieldIdx
              ? `<button class="btn olive rl-pill" data-buyf="${i}">+ ${tr('Campo', 'Field')} #${i + 1} (${FIELD_COSTS[i]})</button>`
              : ''))).join('') +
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

        const upgSec =
          `<h3 class="fm-sec-h">${tr(`Macchine e IA del Campo #${fIdx + 1}`, `Field #${fIdx + 1} Machines & AI`)}</h3>` +
          '<div class="fm-shop-list">' +
            UPGRADE_TRACKS.map((trk) => {
              const curLv = f.upgrades[trk.id] || 0;
              const maxLv = trk.tiers.length - 1;
              const curTier = trk.tiers[curLv];
              const nextTier = curLv < maxLv ? trk.tiers[curLv + 1] : null;
              const dots = trk.tiers.slice(1).map((_, di) => `<i class="fm-lvl-dot${di < curLv ? ' on' : ''}"></i>`).join('');
              return '<div class="fm-shop-item">' +
                '<div class="fm-shop-info">' +
                  `<div class="fm-shop-title-row"><b>${trackTitle(trk)}</b><span class="fm-dots">${dots}</span></div>` +
                  `<div class="fm-shop-cur">${tr('Attuale:', 'Current:')} <b>${tierTitle(curTier)}</b></div>` +
                  `<div class="fm-shop-desc">${nextTier ? `${tr('Prossimo:', 'Next:')} <b>${tierTitle(nextTier)}</b> — ${tierDesc(nextTier)}` : tierDesc(curTier)}</div>` +
                '</div>' +
                (nextTier
                  ? `<button class="btn primary" data-buyup="${trk.id}" ${this.coins >= nextTier.cost ? '' : 'disabled'}>${nextTier.cost} ${spriteImgHTML('u_coin', 13, 13)}</button>`
                  : `<span class="fm-max-tag">${tr('MAX IA', 'MAX AI')}</span>`) +
              '</div>';
            }).join('') +
          '</div>';

        body.innerHTML = fieldTabs + cropsSec + upgSec;

        body.querySelectorAll('[data-sfield]').forEach((b) => b.addEventListener('click', () => {
          fIdx = Number(b.dataset.sfield);
          this.selectedField = fIdx;
          draw();
          this.renderDock();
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
          // Apply live mid-season automation benefits immediately!
          const rt = this.runtime?.[fIdx];
          if (rt) {
            if (tid === 'seeder' && f.upgrades.seeder >= 2 && rt.seededFrac < 1) {
              rt.seededFrac = 1; rt.seedingAnim = 0.8;
            }
            if (tid === 'irrigation' && f.upgrades.irrigation >= 2 && rt.dryAlert) {
              rt.dryAlert = false; rt.waterFx = 2.0;
            }
            if (tid === 'fertilizer' && f.upgrades.fertilizer >= 2 && rt.nutAlert) {
              rt.nutAlert = false; rt.fertFx = 2.0;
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
    this.renderStatusBar();
    this.renderDock();
  }

  renderStatusBar() {
    if (!this.el.statusBar) return;
    const pct = this.phase === 'growing'
      ? Math.min(100, Math.round((this.seasonElapsed / Math.max(1, this.seasonTotal)) * 100))
      : this.phase === 'harvest' ? 100 : 0;
    const phaseLbl = this.phase === 'prep'
      ? tr(`Anno ${this.farm.season} · Preparazione`, `Year ${this.farm.season} · Prep`)
      : this.phase === 'growing'
        ? tr(`Anno ${this.farm.season} · Stagione (${pct}%)`, `Year ${this.farm.season} · Growing (${pct}%)`)
        : tr(`Anno ${this.farm.season} · Raccolto`, `Year ${this.farm.season} · Harvest`);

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

  renderDock() {
    if (!this.el.dock) return;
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
          `<button class="btn" id="fm-dock-shop">${tr(`Potenzia #${this.selectedField + 1}`, `Upgrade #${this.selectedField + 1}`)}</button>` +
          (up.camera >= 2 ? `<button class="btn" id="fm-dock-birdai">${tr('IA Uccelli', 'Bird AI')} (${Math.round(f.birdModel.accuracy * 100)}%)</button>` : '') +
          `<button class="btn primary" id="fm-start-season">${tr('Inizia stagione ➜', 'Start Season ➜')}</button>` +
        '</div>';
    } else if (this.phase === 'growing' && rt) {
      diagTxt = `<b>#${this.selectedField + 1} ${cropTitle(crop)}:</b> ${rt.diag}`;
      const quick = [];
      if (rt.seededFrac < 1) {
        quick.push(`<button class="btn primary" id="fm-act-seed">${up.seeder === 1 ? tr('Avvia trattore', 'Run Tractor') : tr('Semina!', 'Sow!')}</button>`);
      }
      if (up.birdDefense >= 1) {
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
      quick.push(`<button class="btn" id="fm-dock-shop">${tr(`Negozio #${this.selectedField + 1}`, `Shop #${this.selectedField + 1}`)}</button>`);
      btnsHTML = `<div class="fm-dock-actions">${quick.join('')}</div>`;
    }

    this.el.dock.innerHTML =
      `<div class="fm-dock-top">${tabs}<div class="fm-diag">${diagTxt}</div></div>` +
      btnsHTML;

    this.el.dock.querySelectorAll('[data-dfield]').forEach((b) => b.addEventListener('click', () => {
      this.selectedField = Number(b.dataset.dfield);
      this.renderDock();
    }));
    this.el.dock.querySelectorAll('[data-dcrop]').forEach((b) => b.addEventListener('click', () => {
      const cid = b.dataset.dcrop;
      if (this.phase === 'prep' && f.unlockedCrops.includes(cid)) {
        f.cropId = cid;
        f.harvestBoard = null;
        this.app.save();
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
  }
}
