// Interactive AI Mini-Games integrated into "La mia fattoria" / "My Farm":
//   1. Winter Farmhouse PC Curve Fitting (Overfitting / Decision-Tree Splits)
//   2. Bird Camera & Train/Test Dataset Curation ('Scegli i dati' sky vs earth + bird gear)
//   3. Fungus Lab Spore Clustering ('Pulizia dati' X/Y feature selection + fungicide targeting)
//   4. Cloudy Soil Sampling ('Frutteto nebbioso' probe reveal + line/circle precision irrigation/fertilizer)
//   5. Farmhouse Neighbor Consulting ('La Piazza' + 'Stakes & Loss') & Per-Field Harvest Decision Trees
// Zero raw emoji; 100% bilingual IT / EN.
import { fitRegTree } from '../forest/capacity.js';
import { spriteImgHTML } from '../weighing/sprites.js';
import { tr, isEn } from '../i18n.js';
import {
  CROP_BY_ID, BIRD_TYPES, SOIL_PROBE_SPECS, evaluateHarvestTree, cropTitle,
} from './data.js';
import {
  drawWinterOffice, drawNeighborReaction, drawBirdPhotoCard,
  drawSoilBackdropPx, drawSoilCellPx, drawSoilSensorPx,
  drawCropHarvestItemPx, drawHarvestTruckPx,
  drawHarvestCategoryIconPx, drawHarvestQuestionIconPx,
} from './art.js';

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function gauss(r) {
  return Math.sqrt(-2 * Math.log(Math.max(1e-6, r()))) * Math.cos(2 * Math.PI * r());
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ================================================================== 1. WINTER PC CURVE FITTING
export function makeWinterCurves(seasonNo = 1) {
  const r = rng(seasonNo * 9973 + 31);
  const specs = [
    {
      title: 'Pioggia della stagione passata', titleEn: 'Past Season Rainfall',
      xLbl: 'Settimane →', xLblEn: 'Weeks →',
      fn: (x) => (x < 0.48 ? 0.68 : 0.28),
      nTrain: 24, noise: 0.14, maxCap: 14,
    },
    {
      title: 'Curva di temperatura e sole', titleEn: 'Sun & Temperature Arch',
      xLbl: 'Mesi →', xLblEn: 'Months →',
      fn: (x) => 0.84 - 2.15 * (x - 0.52) ** 2,
      nTrain: 28, noise: 0.085, maxCap: 14,
    },
    {
      title: 'Ritmo di crescita nei campi', titleEn: 'Field Crop Growth Curve',
      xLbl: 'Acqua + Sole →', xLblEn: 'Water + Sun →',
      fn: (x) => 0.16 + 0.68 * x + 0.1 * Math.sin(x * Math.PI * 2),
      nTrain: 26, noise: 0.08, maxCap: 14,
    },
  ];
  return specs.map((sp) => {
    const mk = (n, sig) => Array.from({ length: n }, (_, i) => {
      const x = 0.04 + ((i + 0.2 + r() * 0.6) / n) * 0.92;
      return { x, y: clamp(sp.fn(x) + gauss(r) * sig, 0.04, 0.96) };
    });
    return { ...sp, train: mk(sp.nTrain, sp.noise), test: mk(44, 0.035) };
  });
}

export function scoreWinterCurve(curve, splits) {
  const calc = (c) => {
    const model = fitRegTree(curve.train, c);
    const rmse = (arr) => Math.sqrt(arr.reduce((s, p) => s + (model.predict(p.x) - p.y) ** 2, 0) / arr.length);
    return { model, trainErr: rmse(curve.train), testErr: rmse(curve.test) };
  };
  const mine = calc(splits);
  let best = { cap: 1, testErr: Infinity };
  for (let c = 1; c <= curve.maxCap; c++) {
    const sc = calc(c);
    if (sc.testErr < best.testErr) best = { cap: c, testErr: sc.testErr };
  }
  const pass = splits >= 1 && mine.testErr <= best.testErr * 1.15 + 0.01;
  const perfect = pass && mine.testErr <= best.testErr * 1.05 + 0.004;
  const verdict = pass ? 'sweet' : splits < best.cap ? 'under' : 'over';
  const coins = !pass ? 5 : perfect ? 25 : 16;
  const speedBonus = !pass ? 0 : perfect ? 0.12 : 0.07;
  return { ...mine, bestCap: best.cap, pass, perfect, verdict, coins, speedBonus };
}

export function openWinterAnalytics(overlay, { seasonNo, getProfile, initialState = null, onProgress = null, onEarn, onDone }) {
  const curves = makeWinterCurves(seasonNo);
  let idx = Number.isInteger(initialState?.idx) ? clamp(initialState.idx, 0, curves.length - 1) : 0;
  let splits = 0;
  let tested = null;
  let totalCoins = Number(initialState?.totalCoins) || 0;
  let totalSpeed = Number(initialState?.totalSpeed) || 0;
  let raf = 0;

  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
  const emitProgress = () => { onProgress?.({ seasonNo, idx, totalCoins, totalSpeed }); };

  const drawPlot = (cv, cur, ev) => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.fillStyle = '#fbf7ef'; ctx.fillRect(0, 0, W, H);
    const padL = 18, padR = 10, padT = 10, padB = 18;
    const pw = W - padL - padR, ph = H - padT - padB;
    const sx = (x) => padL + x * pw;
    const sy = (y) => padT + (1 - y) * ph;

    ctx.strokeStyle = '#e4dccb'; ctx.lineWidth = 1;
    for (let g = 0; g <= 3; g++) {
      const y = padT + (g / 3) * ph;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
    }
    ctx.strokeStyle = '#5a6b73'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ph); ctx.lineTo(W - padR, padT + ph); ctx.stroke();

    if (tested && ev) {
      for (const p of cur.test) {
        ctx.fillStyle = '#2e86ab';
        ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 2.8, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (const p of cur.train) {
      ctx.fillStyle = '#5B3A29';
      ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 3.3, 0, Math.PI * 2); ctx.fill();
    }
    if (ev && splits > 0) {
      ctx.strokeStyle = '#e05a2b'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ev.model.leaves.forEach((lf, i) => {
        const x0 = sx(lf.lo), x1 = sx(lf.hi), y = sy(lf.mean);
        if (i === 0) ctx.moveTo(x0, y); else ctx.lineTo(x0, y);
        ctx.lineTo(x1, y);
      });
      ctx.stroke();
    }
    ctx.fillStyle = '#5B3A29'; ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(isEn() ? cur.xLblEn : cur.xLbl, padL + pw / 2, H - 4);
  };

  const render = () => {
    emitProgress();
    const cur = curves[idx];
    const ev = splits > 0 ? scoreWinterCurve(cur, splits) : null;
    const title = isEn() ? cur.titleEn : cur.title;

    let msgHTML = tr(
      'È inverno e nevica fuori! Al computer analizza i dati della stagione passata senza fare overfitting per guadagnare bonus!',
      'Snow falls outside! On your farmhouse PC, fit last season\'s curves without overfitting to earn coins & growth speed!',
    );
    if (tested) {
      const diag = tested.verdict === 'sweet'
        ? tr('Modello bilanciato! Ottima previsione per la primavera.', 'Sweet spot! Great forecast for spring.')
        : tested.verdict === 'under'
          ? tr('Underfitting (troppo semplice): piccolo premio di consolazione.', 'Underfitting (too simple): small consolation bonus.')
          : tr('Overfitting (ha copiato il rumore!): piccolo premio di consolazione.', 'Overfitting (chased noise!): small consolation bonus.');
      msgHTML = `<b>+${tested.coins}</b> ${spriteImgHTML('u_coin', 14, 14)} · <b>+${Math.round(tested.speedBonus * 100)}%</b> ${tr('velocità stagione', 'season speed')} — ${diag}`;
    }

    overlay.innerHTML =
      '<div class="fm-card">' +
        '<div class="fm-card-head">' +
          `<b>${tr(`Inverno Anno ${seasonNo} · Curva ${idx + 1}/3`, `Winter Year ${seasonNo} · Curve ${idx + 1}/3`)}</b>` +
          `<button class="btn rl-mini" id="wm-skip">${tr('Vai ai campi ➜', 'Skip to fields ➜')}</button>` +
        '</div>' +
        '<canvas class="fm-winter-scene" id="wm-scene" width="268" height="94"></canvas>' +
        `<div class="fm-subhead">${title}</div>` +
        '<canvas class="fm-plot-can" id="wm-plot" width="300" height="132"></canvas>' +
        '<div class="fm-slider-row">' +
          `<span id="wm-sl-txt">${splits === 0 ? tr('Sposta lo slider dei tagli (0)', 'Move splits slider (0)') : `${tr('Tagli albero', 'Tree splits')}: <b>${splits}</b>`}</span>` +
          `<input type="range" class="cap-range" id="wm-range" min="0" max="${cur.maxCap}" step="1" value="${splits}" ${tested ? 'disabled' : ''}>` +
        '</div>' +
        `<div class="fm-note">${msgHTML}</div>` +
        '<div class="fm-actions">' +
          (!tested
            ? `<button class="btn olive" id="wm-fit" ${splits > 0 ? '' : 'disabled'}>${tr('Valuta modello', 'Evaluate fit')}</button>`
            : `<button class="btn primary" id="wm-next">${idx < 2 ? tr('Prossima curva ➜', 'Next curve ➜') : tr('Inizia primavera! ➜', 'Start Spring! ➜')}</button>`) +
        '</div>' +
      '</div>';
    overlay.hidden = false;

    const plotCv = overlay.querySelector('#wm-plot');
    drawPlot(plotCv, cur, tested || ev);
    drawWinterOffice(overlay.querySelector('#wm-scene'), performance.now() / 1000, getProfile ? getProfile() : null);

    overlay.querySelector('#wm-range')?.addEventListener('input', (e) => {
      splits = Number(e.target.value);
      const lbl = overlay.querySelector('#wm-sl-txt');
      if (lbl) lbl.innerHTML = splits === 0 ? tr('Sposta lo slider dei tagli (0)', 'Move splits slider (0)') : `${tr('Tagli albero', 'Tree splits')}: <b>${splits}</b>`;
      const fitBtn = overlay.querySelector('#wm-fit');
      if (fitBtn) fitBtn.disabled = splits <= 0;
      drawPlot(plotCv, cur, splits > 0 ? scoreWinterCurve(cur, splits) : null);
    });

    overlay.querySelector('#wm-fit')?.addEventListener('click', () => {
      if (splits <= 0 || tested) return;
      tested = scoreWinterCurve(cur, splits);
      totalCoins += tested.coins;
      totalSpeed += tested.speedBonus;
      onEarn(tested.coins);
      emitProgress();
      render();
    });

    overlay.querySelector('#wm-next')?.addEventListener('click', () => {
      if (idx < 2) {
        idx += 1; splits = 0; tested = null; render();
      } else {
        stop(); overlay.hidden = true; onDone({ coins: totalCoins, speedBonus: totalSpeed });
      }
    });

    overlay.querySelector('#wm-skip')?.addEventListener('click', () => {
      stop(); overlay.hidden = true; onDone({ coins: totalCoins, speedBonus: totalSpeed });
    });
  };

  render();
  const loop = (now) => {
    const sc = overlay.querySelector('#wm-scene');
    if (sc && !overlay.hidden) {
      drawWinterOffice(sc, now / 1000, getProfile ? getProfile() : null);
      raf = requestAnimationFrame(loop);
    }
  };
  raf = requestAnimationFrame(loop);
  return stop;
}

// ================================================================== 2. BIRD CAMERA & DATASET CURATION
export function buildBirdPhotoPool(field) {
  const crop = CROP_BY_ID[field.cropId] || CROP_BY_ID.wheat;
  // Every bird species active on this crop (or already photographed) gets Sky & Earth candidate cards
  const speciesSet = new Set(['crow', ...crop.birds]);
  for (const p of field.photos || []) {
    const sp = p.split('_')[0];
    if (BIRD_TYPES[sp]) speciesSet.add(sp);
  }
  const cards = [];
  for (const sp of speciesSet) {
    const b = BIRD_TYPES[sp];
    const nm = isEn() ? b.nameEn : b.name;
    const hasSkySnap = (field.photos || []).includes(`${sp}_sky`) || sp === 'crow';
    const hasEarthSnap = (field.photos || []).includes(`${sp}_earth`) || sp === 'crow';
    if (hasSkySnap) {
      cards.push({ id: `${sp}_sky`, isBird: true, species: sp, bg: 'sky', label: `${nm} (${tr('cielo', 'sky')})` });
    }
    if (hasEarthSnap) {
      cards.push({ id: `${sp}_earth`, isBird: true, species: sp, bg: 'earth', label: `${nm} (${tr('terra', 'earth')})` });
    }
  }
  // Always include 2 non-bird decoys so the player must NOT include false positives!
  cards.push(
    { id: 'decoy_leaf', isBird: false, decoy: 'leaf', bg: 'sky', label: tr('Foglie nel vento (NO uccello)', 'Blowing leaves (NOT bird)') },
    { id: 'decoy_tractor', isBird: false, decoy: 'tractor', bg: 'earth', label: tr('Trattore rosso (NO uccello)', 'Red tractor (NOT bird)') },
  );
  return cards;
}

export function evaluateBirdDataset(selectedIds, pool, cropId) {
  const crop = CROP_BY_ID[cropId] || CROP_BY_ID.wheat;
  const byId = Object.fromEntries(pool.map((c) => [c.id, c]));
  const picked = selectedIds.map((id) => byId[id]).filter(Boolean);
  const birdsPicked = picked.filter((c) => c.isBird);
  const decoysPicked = picked.filter((c) => !c.isBird);

  if (birdsPicked.length < 2) {
    return {
      pass: false, accuracy: 0.2, hasSky: false, hasEarth: false, species: [],
      note: tr('Seleziona almeno 2 foto di uccelli veri per addestrare il modello!', 'Select at least 2 real bird photos to train the model!'),
    };
  }
  const hasSky = birdsPicked.some((c) => c.bg === 'sky');
  const hasEarth = birdsPicked.some((c) => c.bg === 'earth');
  const species = [...new Set(birdsPicked.map((c) => c.species))];
  const coveredNeeded = crop.birds.filter((s) => species.includes(s)).length / crop.birds.length;

  let acc = 0.35 + 0.35 * coveredNeeded + (hasSky ? 0.15 : 0) + (hasEarth ? 0.15 : 0);
  acc -= decoysPicked.length * 0.28;
  acc = clamp(Number(acc.toFixed(2)), 0.1, 1.0);

  let note = '';
  if (decoysPicked.length > 0) {
    note = tr('Attenzione: hai messo oggetti NON-uccello (foglie/trattore) tra gli esempi positivi! L\'IA farà falsi allarmi.', 'Careful: you included non-bird photos (leaves/tractor)! Remove decoys for higher accuracy.');
  } else if (!hasSky || !hasEarth) {
    note = !hasSky
      ? tr('Scorciatoia sullo sfondo! Hai scelto solo foto a TERRA: l\'IA non riconoscerà gli uccelli in CIELO!', 'Background shortcut! You only picked EARTH photos: the AI will miss birds in the SKY!')
      : tr('Scorciatoia sullo sfondo! Hai scelto solo foto in CIELO: l\'IA non vedrà gli uccelli posati a TERRA!', 'Background shortcut! You only picked SKY photos: the AI will miss birds perched on EARTH!');
  } else if (coveredNeeded < 1) {
    const missing = crop.birds.find((s) => !species.includes(s));
    const mName = isEn() ? BIRD_TYPES[missing].nameEn : BIRD_TYPES[missing].name;
    note = tr(
      `Manca "${mName}"! Scattagli una foto sul campo con la fotocamera quando atterra, poi ri-addestra.`,
      `Missing "${mName}"! Snap a photo of it on the field when it visits, then retrain.`,
    );
  } else {
    note = tr('Training set bilanciato (cielo + terra + tutte le specie)! Il rilevatore IA è pronto!', 'Balanced training set (sky + earth + all crop bird species)! Bird AI is locked in!');
  }

  return { pass: acc >= 0.72 && decoysPicked.length === 0, accuracy: acc, hasSky, hasEarth, species, note };
}

export function openBirdTrainer(overlay, { field, fieldIdx, onSaved, onClose }) {
  const pool = buildBirdPhotoPool(field);
  const selected = new Set(
    pool.filter((c) => c.isBird && field.birdModel.species.includes(c.species) && ((c.bg === 'sky' && field.birdModel.hasSky) || (c.bg === 'earth' && field.birdModel.hasEarth))).map((c) => c.id),
  );
  let res = null;

  const render = () => {
    overlay.innerHTML =
      '<div class="fm-card">' +
        '<div class="fm-card-head">' +
          `<b>${tr(`Campo #${fieldIdx + 1} · Addestra IA Uccelli`, `Field #${fieldIdx + 1} · Train Bird AI`)}</b>` +
          `<button class="btn rl-mini" id="bm-close">${tr('Chiudi', 'Close')}</button>` +
        '</div>' +
        `<div class="fm-hint">${tr('Scegli solo foto di uccelli bilanciando sfondo CIELO e TERRA (tocca gli uccelli nuovi sul campo per fotografarli!):', 'Pick only real bird photos balancing SKY and EARTH backgrounds (tap new birds on the field to snap their photo!):')}</div>` +
        '<div class="fm-photo-grid">' +
          pool.map((c) => {
            const on = selected.has(c.id);
            return `<button type="button" class="fm-photo-card${on ? ' sel' : ''}" data-cid="${c.id}">` +
              `<canvas width="76" height="52" data-pcan="${c.id}"></canvas>` +
              `<span>${c.label}</span>` +
            '</button>';
          }).join('') +
        '</div>' +
        (res ? `<div class="fm-note ${res.pass ? 'ok' : 'warn'}"><b>${tr('Precisione test:', 'Test accuracy:')} ${Math.round(res.accuracy * 100)}%</b> — ${res.note}</div>` : '') +
        '<div class="fm-actions">' +
          `<button class="btn olive" id="bm-train">${tr('Addestra e Testa IA', 'Train & Test AI')}</button>` +
          (res ? `<button class="btn primary" id="bm-done">${tr('Salva modello sul campo', 'Deploy model to field')}</button>` : '') +
        '</div>' +
      '</div>';
    overlay.hidden = false;

    for (const cv of overlay.querySelectorAll('[data-pcan]')) {
      const card = pool.find((c) => c.id === cv.dataset.pcan);
      if (card) drawBirdPhotoCard(cv, card, 0.4);
    }
    overlay.querySelectorAll('[data-cid]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.cid;
      if (selected.has(id)) selected.delete(id);
      else if (selected.size < 8) selected.add(id);
      res = null;
      render();
    }));
    overlay.querySelector('#bm-train')?.addEventListener('click', () => {
      res = evaluateBirdDataset([...selected], pool, field.cropId);
      field.birdModel = {
        trained: res.accuracy >= 0.45,
        accuracy: res.accuracy,
        hasSky: res.hasSky,
        hasEarth: res.hasEarth,
        species: res.species,
      };
      onSaved();
      render();
    });
    overlay.querySelector('#bm-done')?.addEventListener('click', () => { overlay.hidden = true; onClose(); });
    overlay.querySelector('#bm-close')?.addEventListener('click', () => { overlay.hidden = true; onClose(); });
  };
  render();
}

// ================================================================== 3. FUNGUS LAB CLUSTERING ('Pulizia dati')
const FUNGUS_AXES = [
  { id: 'ph', label: 'pH Spore', labelEn: 'Spore pH', minLab: 0 },
  { id: 'diam', label: 'Diametro', labelEn: 'Diameter', minLab: 0 },
  { id: 'umid', label: 'Umidità', labelEn: 'Moisture', minLab: 0 },
  { id: 'fluo', label: 'Luce UV', labelEn: 'UV Glow', minLab: 1 },
];
const STRAIN_COLORS = ['#f4a236', '#b55cff', '#2ec47a'];
const STRAIN_NAMES = [
  { it: 'Ambra', en: 'Amber' },
  { it: 'Viola', en: 'Violet' },
  { it: 'Smeraldo', en: 'Emerald' },
];

export function makeFungusSample(strainsCount = 1, labLv = 0, seed = 1) {
  const r = rng(seed * 4999 + 73);
  const avail = FUNGUS_AXES.filter((a) => labLv >= a.minLab).map((a) => a.id);
  // Pick 2 true separating signal axes among available axes!
  const shuffled = avail.slice().sort(() => r() - 0.5);
  const sigX = shuffled[0], sigY = shuffled[1];
  const centers = [[0.24, 0.28], [0.76, 0.74], [0.26, 0.76]];
  const spread = labLv >= 1 ? 0.055 : 0.085;
  const pts = [];

  for (let s = 0; s < strainsCount; s++) {
    for (let i = 0; i < 8; i++) {
      const f = {};
      for (const ax of FUNGUS_AXES) {
        if (ax.id === sigX) f[ax.id] = clamp(centers[s][0] + gauss(r) * spread, 0.06, 0.94);
        else if (ax.id === sigY) f[ax.id] = clamp(centers[s][1] + gauss(r) * spread, 0.06, 0.94);
        else f[ax.id] = clamp(0.5 + gauss(r) * 0.21, 0.06, 0.94);
      }
      pts.push({ strain: s, f });
    }
  }
  return { pts, sigX, sigY, strainsCount };
}

export function evaluateFungusSpray(sample, ax, ay, drops, fungicideLv) {
  const radius = 0.21 + fungicideLv * 0.05;
  let killed = 0;
  for (const p of sample.pts) {
    const hit = drops.some((d) => d.strain === p.strain && Math.hypot(p.f[ax] - d.x, p.f[ay] - d.y) <= radius);
    if (hit) killed += 1;
  }
  const killRate = sample.pts.length ? killed / sample.pts.length : 1;
  return { killed, total: sample.pts.length, killRate, radius };
}

export function openFungusLab(overlay, { field, fieldIdx, outbreak, onSprayed, onOpenShop, onClose }) {
  const labLv = field.upgrades.fungusLab;
  const fungLv = field.upgrades.fungicide;
  const sample = makeFungusSample(outbreak.strains, labLv, outbreak.seed || 7);
  const availAxes = FUNGUS_AXES.filter((a) => labLv >= a.minLab);
  let ax = availAxes[0].id;
  let ay = availAxes[1].id;
  const maxDoses = Math.min(outbreak.strains, fungLv + 1);
  let activeStrain = 0;
  const drops = []; // { strain, x, y }
  let sprayed = null;

  const drawLab = (cv) => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.fillStyle = '#1e1928'; ctx.fillRect(0, 0, W, H);
    const pad = 18, pw = W - pad * 2, ph = H - pad * 2;
    const sx = (u) => pad + u * pw;
    const sy = (v) => pad + (1 - v) * ph;
    const radPx = (0.21 + fungLv * 0.05) * Math.min(pw, ph);

    ctx.strokeStyle = '#4f4363'; ctx.lineWidth = 1.2;
    ctx.strokeRect(pad, pad, pw, ph);

    for (const d of drops) {
      ctx.fillStyle = `${STRAIN_COLORS[d.strain]}33`;
      ctx.strokeStyle = STRAIN_COLORS[d.strain];
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx(d.x), sy(d.y), radPx, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    for (const p of sample.pts) {
      ctx.fillStyle = STRAIN_COLORS[p.strain];
      ctx.strokeStyle = '#120e1a'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(sx(p.f[ax]), sy(p.f[ay]), 4.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  };

  const render = () => {
    const missingFung = outbreak.strains > maxDoses;
    const neededName = outbreak.strains >= 3
      ? tr('Fungicida Smeraldo', 'Emerald Fungicide')
      : tr('Fungicida Viola', 'Violet Fungicide');
    const axisRow = (which, cur) =>
      `<div class="rl-row"><span class="rl-lbl">${tr('Asse', 'Axis')} ${which.toUpperCase()}</span><div class="rl-pills">` +
      availAxes.map((a) => `<button class="btn rl-pill${cur === a.id ? ' on' : ''}" data-fax="${which}" data-id="${a.id}">${isEn() ? a.labelEn : a.label}</button>`).join('') +
      '</div></div>';

    const doseRow = `<div class="rl-row"><span class="rl-lbl">${tr('Fungicida', 'Fungicide')}</span><div class="rl-pills">` +
      Array.from({ length: maxDoses }, (_, s) => {
        const placed = drops.some((d) => d.strain === s);
        return `<button class="btn rl-pill${activeStrain === s ? ' on' : ''}" data-strain="${s}" style="border-bottom:3px solid ${STRAIN_COLORS[s]}">${isEn() ? STRAIN_NAMES[s].en : STRAIN_NAMES[s].it}${placed ? ' ✓' : ''}</button>`;
      }).join('') +
      (missingFung && onOpenShop
        ? `<button class="btn primary rl-pill" id="flm-buy-fung">+ ${tr('Compra', 'Buy')} ${neededName}</button>`
        : '') +
      '</div></div>';

    overlay.innerHTML =
      '<div class="fm-card">' +
        '<div class="fm-card-head">' +
          `<b>${tr(`Campo #${fieldIdx + 1} · Laboratorio Funghi`, `Field #${fieldIdx + 1} · Fungus Lab`)}</b>` +
          `<button class="btn rl-mini" id="flm-close">${tr('Chiudi', 'Close')}</button>` +
        '</div>' +
        `<div class="fm-hint">${tr('Scegli gli assi X e Y che separano i cluster colorati del fungo, poi tocca il grafico per piazzare il fungicida del colore giusto!', 'Select X & Y axes that separate the colored spore clusters, then tap the plot to drop the matching fungicide!')}</div>` +
        (missingFung ? `<div class="fm-note warn">${tr(`Questo fungo ha ceppi extra! Compra "${neededName}" direttamente nel Negozio per eliminarli tutti.`, `This outbreak has extra fungal strains! Buy "${neededName}" in the Shop to cure them all.`)}</div>` : '') +
        '<canvas class="fm-plot-can" id="flm-can" width="280" height="175"></canvas>' +
        `<div class="fm-controls-box">${axisRow('x', ax)}${axisRow('y', ay)}${doseRow}</div>` +
        (sprayed ? `<div class="fm-note ${sprayed.killRate >= 0.72 ? 'ok' : 'warn'}"><b>${tr('Spore eliminate:', 'Spores neutralized:')} ${Math.round(sprayed.killRate * 100)}%</b></div>` : '') +
        '<div class="fm-actions">' +
          `<button class="btn olive" id="flm-spray" ${drops.length > 0 && !sprayed ? '' : 'disabled'}>${tr('Spruzza fungicida', 'Spray fungicide')}</button>` +
          (sprayed ? `<button class="btn primary" id="flm-done">${tr('Torna al campo', 'Back to field')}</button>` : '') +
        '</div>' +
      '</div>';
    overlay.hidden = false;

    const cv = overlay.querySelector('#flm-can');
    drawLab(cv);

    cv?.addEventListener('pointerdown', (e) => {
      if (sprayed) return;
      const r = cv.getBoundingClientRect();
      const pad = 18 * (r.width / cv.width);
      const u = clamp((e.clientX - r.left - pad) / (r.width - pad * 2), 0.04, 0.96);
      const v = clamp(1 - (e.clientY - r.top - pad) / (r.height - pad * 2), 0.04, 0.96);
      const idxExisting = drops.findIndex((d) => d.strain === activeStrain);
      if (idxExisting >= 0) drops.splice(idxExisting, 1);
      drops.push({ strain: activeStrain, x: u, y: v });
      if (maxDoses > 1) activeStrain = (activeStrain + 1) % maxDoses;
      render();
    });

    overlay.querySelectorAll('[data-fax]').forEach((b) => b.addEventListener('click', () => {
      const w = b.dataset.fax, id = b.dataset.id;
      if (w === 'x') { if (id === ay) ay = ax; ax = id; }
      else { if (id === ax) ax = ay; ay = id; }
      drops.length = 0; sprayed = null;
      render();
    }));
    overlay.querySelectorAll('[data-strain]').forEach((b) => b.addEventListener('click', () => {
      activeStrain = Number(b.dataset.strain);
      render();
    }));
    overlay.querySelector('#flm-buy-fung')?.addEventListener('click', () => {
      overlay.hidden = true;
      onOpenShop?.('fungicide');
    });
    overlay.querySelector('#flm-spray')?.addEventListener('click', () => {
      sprayed = evaluateFungusSpray(sample, ax, ay, drops, fungLv);
      onSprayed(sprayed.killRate);
      render();
    });
    overlay.querySelector('#flm-done')?.addEventListener('click', () => { overlay.hidden = true; onClose(); });
    overlay.querySelector('#flm-close')?.addEventListener('click', () => { overlay.hidden = true; onClose(); });
  };
  render();
}

// ================================================================== 4. CLOUDY SOIL SAMPLING (Physical Timed Sensors + Instantaneous Orchard Lines!)
export function clipLineToBox(x1, y1, x2, y2, w, h) {
  const dx = x2 - x1, dy = y2 - y1;
  if (Math.hypot(dx, dy) < 1e-4) return null;
  const pts = [];
  if (Math.abs(dx) > 1e-6) {
    for (const bx of [0, w]) {
      const t = (bx - x1) / dx;
      const y = y1 + t * dy;
      if (y >= -0.5 && y <= h + 0.5) pts.push([bx, clamp(y, 0, h), t]);
    }
  }
  if (Math.abs(dy) > 1e-6) {
    for (const by of [0, h]) {
      const t = (by - y1) / dy;
      const x = x1 + t * dx;
      if (x >= -0.5 && x <= w + 0.5) pts.push([clamp(x, 0, w), by, t]);
    }
  }
  if (pts.length < 2) return null;
  pts.sort((a, b) => a[2] - b[2]);
  const first = pts[0], last = pts[pts.length - 1];
  return { ax: first[0], ay: first[1], bx: last[0], by: last[1] };
}

export function makeSoilTruth(complexity = 1, seed = 1) {
  const r = rng(seed * 7331 + 19);
  const modesCount = complexity >= 2 ? 5 : 4;
  const mode = Math.floor(r() * modesCount);
  const ph1 = r() * Math.PI * 2;
  const ph2 = r() * Math.PI * 2;

  if (mode === 0) {
    // Contained wobbling organic island surrounded by healthy soil on all sides
    const cx = 0.28 + r() * 0.44;
    const cy = 0.28 + r() * 0.44;
    const rx = 0.22 + r() * 0.06;
    const ry = 0.21 + r() * 0.06;
    return (u, v) => {
      const dx = (u - cx) / rx;
      const dy = (v - cy) / ry;
      const ang = Math.atan2(dy, dx);
      const wobble = 1 + 0.17 * Math.sin(2 * ang + ph1) + 0.11 * Math.cos(3 * ang - ph2);
      return Math.hypot(dx, dy) <= wobble;
    };
  }

  if (mode === 1) {
    // Deep wavy S-curve / C-bend front (never a single straight line!)
    const vertical = r() < 0.5;
    const cut = 0.43 + r() * 0.14;
    const amp = 0.19 + Math.min(0.06, complexity * 0.015);
    const freq = 1.45 + r() * 0.55;
    const flip = r() < 0.5;
    return (u, v) => {
      const t = vertical ? v : u;
      const coord = vertical ? u : v;
      const wave = cut + amp * Math.sin(t * Math.PI * freq + ph1) + 0.08 * Math.cos(t * Math.PI * 2.5 + ph2);
      const inside = coord < wave;
      return flip ? !inside : inside;
    };
  }

  if (mode === 2) {
    // Undulating curved corridor / valley band across the middle (healthy soil on BOTH sides!)
    const vertical = r() < 0.5;
    const slope = (r() - 0.5) * 0.85;
    const center = 0.46 + (r() - 0.5) * 0.14;
    const halfW = 0.16 + r() * 0.035;
    return (u, v) => {
      const t = vertical ? v : u;
      const coord = vertical ? u : v;
      const spine = center + slope * (t - 0.5) + 0.12 * Math.sin(t * Math.PI * 1.8 + ph1);
      return Math.abs(coord - spine) <= halfW;
    };
  }

  if (mode === 3) {
    // Twin contained islands / kidney pockets in two different regions of the plot
    const sideFlip = r() < 0.5;
    const c1x = sideFlip ? 0.28 + r() * 0.12 : 0.60 + r() * 0.12;
    const c1y = 0.27 + r() * 0.16;
    const c2x = sideFlip ? 0.60 + r() * 0.14 : 0.26 + r() * 0.14;
    const c2y = 0.58 + r() * 0.16;
    const r1 = 0.18 + r() * 0.035;
    const r2 = 0.16 + r() * 0.035;
    return (u, v) => {
      const a1 = Math.atan2(v - c1y, u - c1x);
      const a2 = Math.atan2(v - c2y, u - c2x);
      const d1 = Math.hypot(u - c1x, v - c1y) <= r1 * (1 + 0.13 * Math.sin(2 * a1 + ph1));
      const d2 = Math.hypot(u - c2x, v - c2y) <= r2 * (1 + 0.13 * Math.cos(2 * a2 + ph2));
      return d1 || d2;
    };
  }

  // mode 4 (complexity >= 2): Healthy moist/fertile oasis in the middle surrounded by a curved dry/hungry ring!
  const cx = 0.38 + r() * 0.24;
  const cy = 0.38 + r() * 0.24;
  const innerR = 0.25 + r() * 0.04;
  const cutAngle = ph1;
  return (u, v) => {
    const dx = u - cx, dy = v - cy;
    const ang = Math.atan2(dy, dx);
    const dist = Math.hypot(dx, dy);
    const oasis = dist <= innerR * (1 + 0.12 * Math.sin(3 * ang + ph2));
    // Leave one small side open so it forms a realistic horseshoe/ring around the oasis
    const openGap = Math.cos(ang - cutAngle) > 0.78 && dist > innerR * 0.85;
    return !oasis && !openGap && u > 0.05 && u < 0.95 && v > 0.05 && v < 0.95;
  };
}

export function evaluateSoilPlan(truth, shapes, invert, sysLv) {
  const lines = shapes.filter((sh) => sh.type !== 'circle');
  const circles = shapes.filter((sh) => sh.type === 'circle');

  const inRegion = (u, v) => {
    if (!shapes.length) return invert;
    const inLines = lines.every((sh) => {
      const cross = (sh.x2 - sh.x1) * (v - sh.y1) - (sh.y2 - sh.y1) * (u - sh.x1);
      return cross >= 0;
    });
    const inCircles = circles.some((sh) => Math.hypot(u - sh.cx, v - sh.cy) <= sh.r);
    const side = lines.length && circles.length
      ? (inLines && inCircles)
      : lines.length
        ? inLines
        : inCircles;
    return invert ? !side : side;
  };

  let needTotal = 0, healed = 0, wasted = 0, totalCells = 0;
  for (let iy = 0; iy < 16; iy++) {
    for (let ix = 0; ix < 16; ix++) {
      const u = (ix + 0.5) / 16, v = (iy + 0.5) / 16;
      const needs = truth(u, v);
      const treated = inRegion(u, v);
      totalCells += 1;
      if (needs) {
        needTotal += 1;
        if (treated) healed += 1;
      } else if (treated) {
        wasted += 1;
      }
    }
  }
  const coverage = needTotal ? healed / needTotal : 1;
  const wasteFrac = totalCells ? wasted / totalCells : 0;
  const discount = sysLv >= 1 ? 0.6 : 1.0;
  const cost = Math.max(2, Math.round((2 + wasteFrac * 18) * discount));
  return { coverage, wasteFrac, cost, inRegion, truth };
}

export function openSoilSampler(overlay, { field, fieldIdx, kind, seed, activeCropId, onApplied, onOpenShop, onClose }) {
  const isWater = kind === 'dry';
  const probeLv = field.upgrades.soilProbe || 0;
  const sysLv = isWater ? field.upgrades.irrigation : field.upgrades.fertilizer;
  const crop = CROP_BY_ID[activeCropId || field.cropId] || CROP_BY_ID.wheat;
  const truth = makeSoilTruth(crop.soilComplexity, seed || 11);

  const spec = SOIL_PROBE_SPECS[Math.min(SOIL_PROBE_SPECS.length - 1, Math.max(0, probeLv))];
  const maxSamples = spec.count;
  const revealRad = spec.radius;
  const readMs = spec.readMs; // ~2800ms at Lv 0 -> ~1000ms at Lv 1 -> ~140ms (nearly instant!) at Lv 2
  const maxLines = sysLv >= 1 ? 3 : 1;
  const maxCircles = sysLv >= 1 ? 2 : 0;
  const allowCircle = maxCircles > 0;

  const samples = []; // { u, v, placedAt, readMs }
  const shapes = [];  // { type:'line', x1,y1,x2,y2 } | { type:'circle', cx,cy,r }
  let tool = 'sample'; // 'sample' | 'line' | 'circle'
  let invert = false;
  let liveDrag = null; // Instantaneous Orchard-style live drag preview!
  let applied = null;
  let raf = 0;

  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
  const tintCol = isWater ? 'rgba(66, 188, 245, 0.28)' : 'rgba(164, 224, 68, 0.28)';
  const pipeCol = isWater ? '#7ce8ff' : '#c8f560';

  const makeLiveShape = (d) => {
    if (!d || Math.hypot(d.x2 - d.x1, d.y2 - d.y1) < 0.02) return null;
    if (d.type === 'circle') {
      return { type: 'circle', cx: d.x1, cy: d.y1, r: clamp(Math.hypot(d.x2 - d.x1, d.y2 - d.y1), 0.06, 0.48) };
    }
    return { type: 'line', x1: d.x1, y1: d.y1, x2: d.x2, y2: d.y2 };
  };

  // Orient the first line using ONLY already-completed sensor readings (never peeking at unprobed soil!)
  const pickInvertFromReadSensors = (candShapes, now = performance.now()) => {
    const readSensors = samples.filter((s) => now - s.placedAt >= s.readMs);
    if (!readSensors.length) return invert;
    const scoreInv = (invFlag) => {
      const ev = evaluateSoilPlan(truth, candShapes, invFlag, sysLv);
      let sc = 0;
      for (const s of readSensors) {
        const needs = truth(s.u, s.v);
        const hit = ev.inRegion(s.u, s.v);
        if (hit) sc += needs ? 1.2 : -1.0;
      }
      return sc;
    };
    const scFalse = scoreInv(false);
    const scTrue = scoreInv(true);
    if (scFalse === scTrue) return invert;
    return scTrue > scFalse;
  };

  const getActiveShapes = () => {
    const dragShape = makeLiveShape(liveDrag);
    if (!dragShape) return shapes;
    if (dragShape.type === 'circle') {
      const circles = shapes.filter((s) => s.type === 'circle');
      const base = circles.length >= maxCircles
        ? shapes.filter((s, idx) => idx !== shapes.findIndex((x) => x.type === 'circle'))
        : shapes;
      return [...base, dragShape];
    }
    if (maxLines === 1) {
      return [...shapes.filter((s) => s.type !== 'line'), dragShape];
    }
    const lines = shapes.filter((s) => s.type === 'line');
    const base = lines.length >= maxLines
      ? shapes.filter((s, idx) => idx !== shapes.findIndex((x) => x.type === 'line'))
      : shapes;
    return [...base, dragShape];
  };

  const drawSoil = (now = performance.now()) => {
    const cv = overlay.querySelector('#sm-can');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.imageSmoothingEnabled = false;

    // 1. Pixel-art topsoil cover (or full revealed truth map after applying!)
    drawSoilBackdropPx(ctx, W, H, truth, !!applied, isWater);

    // 2. Revealed circular soil reading windows around sensors whose reading timer has completed!
    if (!applied) {
      for (const s of samples) {
        const elapsed = now - s.placedAt;
        if (elapsed < s.readMs) continue;
        const pop = clamp((elapsed - s.readMs) / 180, 0.25, 1);
        const cx = s.u * W, cy = s.v * H;
        const rad = revealRad * Math.min(W, H) * pop;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.clip();
        const step = 4;
        const x0 = Math.max(0, Math.floor((cx - rad) / step) * step);
        const y0 = Math.max(0, Math.floor((cy - rad) / step) * step);
        for (let py = y0; py < Math.min(H, cy + rad); py += step) {
          for (let px0 = x0; px0 < Math.min(W, cx + rad); px0 += step) {
            drawSoilCellPx(ctx, px0, py, step, truth((px0 + 2) / W, (py + 2) / H), isWater);
          }
        }
        ctx.restore();
        ctx.strokeStyle = '#22313a';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#f5ca63';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      }
    }

    // 3. Live shaded treatment zone tint (updates INSTANTANEOUSLY as you drag!)
    const activeShapes = getActiveShapes();
    if (activeShapes.length > 0) {
      let previewInv = invert;
      if (liveDrag && shapes.length === 0 && activeShapes.length === 1 && activeShapes[0].type === 'line') {
        previewInv = pickInvertFromReadSensors(activeShapes, now);
      }
      const ev = evaluateSoilPlan(truth, activeShapes, previewInv, sysLv);
      const step = 8;
      ctx.fillStyle = tintCol;
      for (let py = 0; py < H; py += step) {
        for (let px0 = 0; px0 < W; px0 += step) {
          if (ev.inRegion((px0 + 4) / W, (py + 4) / H)) {
            ctx.fillRect(px0, py, step, step);
          }
        }
      }
    }

    // 4. Physical IoT Soil Sensor stakes planted in the soil (with live progress bars while measuring!)
    for (const s of samples) {
      const prog = clamp((now - s.placedAt) / Math.max(1, s.readMs), 0, 1);
      drawSoilSensorPx(ctx, s.u * W, s.v * H, prog, probeLv, now / 1000);
    }

    // 5. Orchard-style edge-to-edge clipped boundary pipes/fences with brass valve posts!
    for (const sh of activeShapes) {
      if (sh.type === 'circle') {
        const rPx = sh.r * Math.min(W, H);
        ctx.strokeStyle = '#22313a'; ctx.lineWidth = 5.2;
        ctx.beginPath(); ctx.arc(sh.cx * W, sh.cy * H, rPx, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = pipeCol; ctx.lineWidth = 2.4;
        ctx.stroke();
      } else {
        const seg = clipLineToBox(sh.x1 * W, sh.y1 * H, sh.x2 * W, sh.y2 * H, W, H);
        if (!seg) continue;
        ctx.strokeStyle = '#22313a'; ctx.lineWidth = 5.4;
        ctx.beginPath(); ctx.moveTo(seg.ax, seg.ay); ctx.lineTo(seg.bx, seg.by); ctx.stroke();
        ctx.strokeStyle = pipeCol; ctx.lineWidth = 2.5;
        ctx.stroke();
        const len = Math.hypot(seg.bx - seg.ax, seg.by - seg.ay);
        const posts = Math.max(2, Math.floor(len / 28));
        for (let i = 1; i < posts; i++) {
          const u = i / posts;
          const vx = Math.round(seg.ax + (seg.bx - seg.ax) * u);
          const vy = Math.round(seg.ay + (seg.by - seg.ay) * u);
          ctx.fillStyle = '#22313a'; ctx.fillRect(vx - 3, vy - 3, 6, 6);
          ctx.fillStyle = '#f5ca63'; ctx.fillRect(vx - 2, vy - 2, 4, 4);
        }
      }
    }
  };

  // Update buttons & note IN PLACE without replacing <canvas>, keeping drags & sensor timers 100% instantaneous!
  const syncUI = () => {
    const sampleBtn = overlay.querySelector('[data-stool="sample"]');
    if (sampleBtn) {
      sampleBtn.textContent = `${tr('Sensore', 'Sensor')} (${samples.length}/${maxSamples})`;
    }
    const lineBtn = overlay.querySelector('[data-stool="line"]');
    if (lineBtn) {
      const lc = shapes.filter((s) => s.type === 'line').length;
      lineBtn.textContent = `${tr('Linea', 'Line')} (${lc}/${maxLines})`;
    }
    const circBtn = overlay.querySelector('[data-stool="circle"]');
    if (circBtn) {
      const cc = shapes.filter((s) => s.type === 'circle').length;
      circBtn.textContent = `${tr('Cerchio', 'Circle')} (${cc}/${maxCircles})`;
    }
    overlay.querySelectorAll('[data-stool]').forEach((b) => {
      b.classList.toggle('on', b.dataset.stool === tool);
      b.disabled = !!applied;
    });
    const flipBtn = overlay.querySelector('#sm-flip');
    const clearBtn = overlay.querySelector('#sm-clear');
    const applyBtn = overlay.querySelector('#sm-apply');
    const doneBtn = overlay.querySelector('#sm-done');
    if (flipBtn) flipBtn.disabled = !!applied || shapes.length === 0;
    if (clearBtn) clearBtn.disabled = !!applied || shapes.length === 0;
    if (applyBtn) {
      applyBtn.hidden = !!applied;
      applyBtn.disabled = shapes.length === 0;
    }
    if (doneBtn) doneBtn.hidden = !applied;

    const noteEl = overlay.querySelector('#sm-note');
    if (noteEl) {
      const activeShapes = getActiveShapes();
      if (applied) {
        noteEl.hidden = false;
        const tooMuch = applied.wasteFrac > 0.10;
        noteEl.className = `fm-note ${applied.coverage >= 0.68 && !tooMuch ? 'ok' : 'warn'}`;
        const overHint = sysLv === 0
          ? tr('Potenzia per Cerchi e 3 Linee!', 'Upgrade to Circles & Multi-Lines!')
          : tr('Pianta più sensori o passa all\'IA autonoma!', 'Place more sensors or upgrade to Auto AI!');
        const overTxt = tooMuch
          ? `<br><b>${isWater
            ? `${tr(`Troppa acqua sul suolo già umido (${Math.round(applied.wasteFrac * 100)}% eccesso): piante fradice (-raccolto)!`, `Too much water on moist soil (${Math.round(applied.wasteFrac * 100)}% excess): soggy plants (-harvest)!`)} ${overHint}`
            : `${tr(`Troppo concime sul suolo già ricco (${Math.round(applied.wasteFrac * 100)}% eccesso): piante stressate (-raccolto)!`, `Too much fertilizer on rich soil (${Math.round(applied.wasteFrac * 100)}% excess): stressed plants (-harvest)!`)} ${overHint}`}</b>`
          : '';
        noteEl.innerHTML = `<b>${tr('Zona curata:', 'Zone healed:')} ${Math.round(applied.coverage * 100)}%</b> · ${tr('Costo:', 'Cost:')} <b>-${applied.cost}</b> ${spriteImgHTML('u_coin', 13, 13)}${overTxt}`;
      } else if (activeShapes.length > 0) {
        const previewEv = evaluateSoilPlan(truth, activeShapes, invert, sysLv);
        noteEl.hidden = false;
        noteEl.className = 'fm-note';
        const upgTip = sysLv === 0
          ? tr('1 sola linea bagna anche zone sane sulle isole/curve: potenzia per Cerchi e 3 Linee!', '1 straight line oversprays islands & curves — upgrade for Circles & 3 Lines!')
          : tr('Combina fino a 3 linee o 2 cerchi per isolare isole e curve!', 'Combine up to 3 lines or 2 circles to wrap islands & curves!');
        noteEl.innerHTML = `${tr('Costo stimato:', 'Est. cost:')} <b>${previewEv.cost}</b> ${spriteImgHTML('u_coin', 13, 13)} · ${upgTip}`;
      } else {
        const pending = samples.some((s) => performance.now() - s.placedAt < s.readMs);
        if (pending && probeLv === 0) {
          noteEl.hidden = false;
          noteEl.className = 'fm-note';
          noteEl.innerHTML = tr('Sensore in lettura (~2.8s)... Potenzia "Sensori del suolo" per mappare isole e curve all\'istante!', 'Sensor measuring (~2.8s)... Upgrade "Soil Sensors" to map islands & curves fast!');
        } else {
          noteEl.hidden = true;
        }
      }
    }
  };

  const title = isWater
    ? tr(`Campo #${fieldIdx + 1} · Irrigazione di precisione`, `Field #${fieldIdx + 1} · Precision Irrigation`)
    : tr(`Campo #${fieldIdx + 1} · Concimazione di precisione`, `Field #${fieldIdx + 1} · Precision Fertilizer`);
  const speedHint = probeLv === 0
    ? tr('~3s/lettura', '~3s/read')
    : probeLv === 1 ? tr('~1s/lettura', '~1s/read') : tr('istantaneo!', 'instant!');

  overlay.innerHTML =
    '<div class="fm-card">' +
      '<div class="fm-card-head">' +
        `<b>${title}</b>` +
        '<div style="display:flex;gap:4px">' +
          ((probeLv < 2 || sysLv < 2) && onOpenShop
            ? `<button class="btn rl-mini" id="sm-upg">${tr('Potenzia ➜', 'Upgrade ➜')}</button>`
            : '') +
          `<button class="btn rl-mini" id="sm-close">${tr('Chiudi', 'Close')}</button>` +
        '</div>' +
      '</div>' +
      `<div class="fm-hint">${isWater
        ? tr(`1. Pianta sensori (${speedHint}; ocra = secco, scuro = umido) per scovare isole o onde secche. 2. Delimita la zona senza allagare il suolo sano!`, `1. Plant sensors (${speedHint}; tan = dry, dark = moist) to map wavy zones or dry islands. 2. Enclose the dry area without flooding healthy soil!`)
        : tr(`1. Pianta sensori (${speedHint}; giallo = carente, verde = ricco) per scovare isole o fasce povere. 2. Concima con precisione!`, `1. Plant sensors (${speedHint}; yellow = hungry, green = rich) to map wavy bands or islands. 2. Fertilize with precision!`)}</div>` +
      '<div class="rl-pills" style="margin-bottom:4px">' +
        `<button class="btn rl-pill on" data-stool="sample">${tr('Sensore', 'Sensor')} (0/${maxSamples})</button>` +
        `<button class="btn rl-pill" data-stool="line">${tr('Linea', 'Line')} (0/${maxLines})</button>` +
        (allowCircle ? `<button class="btn rl-pill" data-stool="circle">${tr('Cerchio', 'Circle')} (0/${maxCircles})</button>` : '') +
        `<button class="btn rl-pill" id="sm-flip" disabled>${tr('Inverti', 'Flip side')}</button>` +
        `<button class="btn rl-pill" id="sm-clear" disabled>${tr('Reset', 'Reset')}</button>` +
      '</div>' +
      '<canvas class="fm-plot-can" id="sm-can" width="280" height="175"></canvas>' +
      '<div class="fm-note" id="sm-note" hidden></div>' +
      '<div class="fm-actions">' +
        `<button class="btn olive" id="sm-apply" disabled>${isWater ? tr('Irriga zona scelta', 'Irrigate selected zone') : tr('Concima zona scelta', 'Fertilize selected zone')}</button>` +
        `<button class="btn primary" id="sm-done" hidden>${tr('Torna al campo', 'Back to field')}</button>` +
      '</div>' +
    '</div>';
  overlay.hidden = false;

  const cv = overlay.querySelector('#sm-can');
  const ptOf = (e) => {
    const r = cv.getBoundingClientRect();
    return {
      u: clamp((e.clientX - r.left) / Math.max(1, r.width), 0.02, 0.98),
      v: clamp((e.clientY - r.top) / Math.max(1, r.height), 0.02, 0.98),
    };
  };

  cv?.addEventListener('pointerdown', (e) => {
    if (applied) return;
    const p = ptOf(e);
    if (tool === 'sample') {
      if (samples.length < maxSamples) {
        samples.push({ u: p.u, v: p.v, placedAt: performance.now(), readMs });
        if (samples.length >= maxSamples) {
          tool = allowCircle ? 'circle' : 'line';
        }
        syncUI();
        drawSoil();
      } else {
        tool = allowCircle ? 'circle' : 'line';
        syncUI();
      }
      return;
    }
    cv.setPointerCapture?.(e.pointerId);
    liveDrag = { type: tool, x1: p.u, y1: p.v, x2: p.u, y2: p.v };
    drawSoil();
  });

  cv?.addEventListener('pointermove', (e) => {
    if (!liveDrag || applied) return;
    const p = ptOf(e);
    liveDrag.x2 = p.u;
    liveDrag.y2 = p.v;
    drawSoil();
    syncUI();
  });

  const finishDrag = () => {
    if (!liveDrag || applied) return;
    const sh = makeLiveShape(liveDrag);
    liveDrag = null;
    if (sh) {
      if (sh.type === 'circle') {
        const circleCount = shapes.filter((s) => s.type === 'circle').length;
        if (circleCount >= maxCircles) {
          const firstCirc = shapes.findIndex((s) => s.type === 'circle');
          if (firstCirc >= 0) shapes.splice(firstCirc, 1);
        }
        shapes.push(sh);
      } else {
        const lineCount = shapes.filter((s) => s.type === 'line').length;
        if (lineCount >= maxLines) {
          const firstLine = shapes.findIndex((s) => s.type === 'line');
          if (firstLine >= 0) shapes.splice(firstLine, 1);
        }
        shapes.push(sh);
        if (shapes.length === 1) {
          invert = pickInvertFromReadSensors(shapes);
        }
      }
    }
    syncUI();
    drawSoil();
  };

  cv?.addEventListener('pointerup', finishDrag);
  cv?.addEventListener('pointercancel', () => { liveDrag = null; syncUI(); drawSoil(); });

  overlay.querySelectorAll('[data-stool]').forEach((b) => b.addEventListener('click', () => {
    tool = b.dataset.stool;
    syncUI();
  }));
  overlay.querySelector('#sm-flip')?.addEventListener('click', () => { invert = !invert; syncUI(); drawSoil(); });
  overlay.querySelector('#sm-clear')?.addEventListener('click', () => { shapes.length = 0; syncUI(); drawSoil(); });
  overlay.querySelector('#sm-apply')?.addEventListener('click', () => {
    if (!shapes.length || applied) return;
    applied = evaluateSoilPlan(truth, shapes, invert, sysLv);
    onApplied(applied);
    syncUI();
    drawSoil();
  });
  overlay.querySelector('#sm-upg')?.addEventListener('click', () => {
    stop();
    overlay.hidden = true;
    onOpenShop?.(probeLv < 2 ? 'soilProbe' : (isWater ? 'irrigation' : 'fertilizer'));
  });
  overlay.querySelector('#sm-done')?.addEventListener('click', () => { stop(); overlay.hidden = true; onClose(); });
  overlay.querySelector('#sm-close')?.addEventListener('click', () => { stop(); overlay.hidden = true; onClose(); });

  syncUI();
  drawSoil();
  const loop = (now) => {
    if (overlay.hidden || !overlay.contains(cv)) { raf = 0; return; }
    drawSoil(now);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return stop;
}

// ================================================================== 5. NEIGHBOR CONSULTING EMAIL
export function openConsultingModal(overlay, { email, rewardCoins, penaltyCoins, onAnswer, onClose }) {
  let answered = null; // { ok }
  let raf = 0;
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };

  const render = () => {
    const sender = isEn() ? email.senderEn : email.sender;
    const ask = isEn() ? email.askEn : email.ask;
    const explain = isEn() ? email.explainEn : email.explain;

    let choicesHTML = '';
    if (!answered) {
      if (email.kind === 'piazza') {
        const opts = [
          ['noai', tr('Raccoglie dati', 'Collects data'), tr('(no IA)', '(no AI)')],
          ['reg', tr('Prevede', 'Predicts'), tr('(regressione)', '(regression)')],
          ['cls', tr('Riconosce', 'Recognizes'), tr('(classificazione)', '(classification)')],
          ['gen', tr('Crea', 'Creates'), tr('(generativa)', '(generative)')],
        ];
        choicesHTML = '<div class="fm-piazza-grid">' +
          opts.map(([k, top, sub]) => `<button class="btn fm-consult-btn" data-ans="${k}"><b>${top}</b><small>${sub}</small></button>`).join('') +
        '</div>';
      } else {
        choicesHTML = '<div class="fm-loss-list">' +
          `<button class="btn fm-loss-btn" data-ans="a"><span class="fm-pen-tag">-10</span><span>${isEn() ? email.optAEn : email.optA}</span></button>` +
          `<button class="btn fm-loss-btn" data-ans="b"><span class="fm-pen-tag">-10</span><span>${isEn() ? email.optBEn : email.optB}</span></button>` +
        '</div>';
      }
    }

    overlay.innerHTML =
      '<div class="fm-card">' +
        '<div class="fm-card-head">' +
          `<b>${tr('Email di consulenza', 'Consulting Email')} · ${sender}</b>` +
          (!answered ? `<span class="fm-fee-badge">+${rewardCoins} / -${penaltyCoins} ${spriteImgHTML('u_coin', 13, 13)}</span>` : '') +
        '</div>' +
        '<canvas class="fm-neighbor-can" id="cm-can" width="304" height="112"></canvas>' +
        `<div class="fm-email-quote">${ask}</div>` +
        choicesHTML +
        (answered
          ? `<div class="fm-note ${answered.ok ? 'ok' : 'warn'}">` +
              `<b>${answered.ok ? tr(`Risposta esatta! +${rewardCoins} monete!`, `Spot on! +${rewardCoins} coins!`) : tr(`Oh no, vicino infuriato! -${penaltyCoins} monete!`, `Uh oh, furious neighbor! -${penaltyCoins} coins!`)}</b><br>${explain}` +
            '</div>' +
            `<div class="fm-actions"><button class="btn primary" id="cm-done">${tr('Torna alla fattoria', 'Back to farm')}</button></div>`
          : '') +
      '</div>';
    overlay.hidden = false;
    drawNeighborReaction(
      overlay.querySelector('#cm-can'),
      !answered ? 'ask' : answered.ok ? 'love' : 'angry',
      performance.now() / 1000,
      email.id,
    );

    overlay.querySelectorAll('[data-ans]').forEach((b) => b.addEventListener('click', () => {
      const ok = b.dataset.ans === email.answer;
      answered = { ok };
      onAnswer(ok);
      render();
    }));
    overlay.querySelector('#cm-done')?.addEventListener('click', () => {
      stop(); overlay.hidden = true; onClose();
    });
  };

  render();
  const loop = (now) => {
    const cv = overlay.querySelector('#cm-can');
    if (cv && !overlay.hidden) {
      drawNeighborReaction(cv, !answered ? 'ask' : answered.ok ? 'love' : 'angry', now / 1000, email.id);
      raf = requestAnimationFrame(loop);
    }
  };
  raf = requestAnimationFrame(loop);
  return stop;
}

// ================================================================== 6. HD VISUAL LO SMISTAMENTO-STYLE PER-FIELD HARVEST DECISION TREE
// Computes gate coordinates, flared colored chute funnel heights & truck slots for 1..4-gate trees on a 360x286 logical HD canvas.
// Matches Lo smistamento convention: NO (✗) branches LEFT, YES (✓) branches RIGHT!
function computeVisualTreeLayout(treeOrCrop, W = 360, H = 286) {
  const tree = treeOrCrop?.tree || treeOrCrop;
  const outs = tree.outputs;
  const nOut = outs.length;
  const nGates = tree.gates.length;
  const padX = 12;
  const slotW = (W - padX * 2) / nOut;
  // Reverse outputs left-to-right so NO (reject/feed) lands naturally on the left and YES (prime/gold) on the right!
  const orderedOuts = outs.slice().reverse();
  const leafX = {};
  const funnelYByLeaf = {};
  const baseFunnelY = nGates === 1 ? 162 : nGates === 2 ? 192 : nGates === 3 ? 192 : 200;

  const trucks = orderedOuts.map((o, i) => {
    const cx = Math.round(padX + slotW * (i + 0.5));
    leafX[o.id] = cx;
    const fy = (nGates === 2 && i === 0) ? 156 : baseFunnelY;
    funnelYByLeaf[o.id] = fy;
    const tw = Math.round(Math.min(84, slotW - 5));
    return { ...o, cx, funnelY: fy, x: Math.round(cx - tw / 2), y: H - 48, w: tw, h: 31 };
  });

  let gateCoords = [];
  if (nGates === 1) {
    gateCoords = [{ x: Math.round(W / 2), y: 114 }];
  } else if (nGates === 2) {
    gateCoords = [
      { x: 142, y: 102 },
      { x: 234, y: 152 },
    ];
  } else if (nGates === 3) {
    gateCoords = [
      { x: Math.round(W / 2), y: 98 },
      { x: 266, y: 150 }, // gate 1 (YES from 0)
      { x: 94, y: 150 },  // gate 2 (NO from 0)
    ];
  } else {
    // 4 gates (Alpine Saffron: 0 -> NO:compost, YES:1; 1 -> NO:3, YES:2)
    gateCoords = [
      { x: 124, y: 92 },
      { x: 214, y: 130 },
      { x: 274, y: 168 },
      { x: 158, y: 168 },
    ];
  }
  const gateSize = nGates >= 4 ? 32 : 36;
  return { trucks, leafX, funnelYByLeaf, gateCoords, gateSize };
}

function traceHarvestItem(treeOrCrop, board, item) {
  const tree = treeOrCrop?.tree || treeOrCrop;
  const gates = tree.gates;
  const path = [{ kind: 'gate', idx: 0 }];
  let cur = 0;
  for (let step = 0; step < 8; step++) {
    const g = gates[cur];
    const qid = board[cur];
    const ans = !!(qid && item.traits[qid]);
    const next = ans ? g.yes : g.no;
    if (next.leaf) {
      path.push({ kind: 'leaf', leaf: next.leaf, viaYes: ans });
      return { leaf: next.leaf, ok: next.leaf === item.target, path };
    }
    cur = next.gate;
    path.push({ kind: 'gate', idx: cur, viaYes: ans });
  }
  return { leaf: null, ok: false, path };
}

export function openHarvestModal(overlay, opts) {
  const rep = opts.fieldReport || (opts.fieldReports && opts.fieldReports[0]);
  if (!rep) return () => {};
  const seasonNo = opts.seasonNo || opts.farm?.season || 1;
  const onDone = opts.onFinishFieldHarvest || opts.onFinishHarvest;
  const onClose = opts.onClose || (() => {});

  const tree = rep.tree || rep.crop.tree;
  const LOG_W = 360;
  const LOG_H = 286;
  const dpr = Math.max(2, Math.min(3, Math.ceil((typeof window !== 'undefined' && window.devicePixelRatio) || 2)));

  if (rep.autoSorted) {
    rep.board = tree.gates.map((g) => g.sol);
    rep.testedEv = { ready: true, acc: 1, mult: 1.5, right: tree.batch.length, total: tree.batch.length };
  }

  let pickingGate = null;
  let inspectedIdx = null;
  let animStart = rep.autoSorted ? 1 : 0;
  let animProgress = rep.autoSorted ? 1 : 0;
  let raf = 0;
  let gateHitBoxes = [];
  let itemHitBoxes = [];

  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };

  const drawTreeCanvas = () => {
    const cv = overlay.querySelector('#hm-tree-can');
    if (!cv) return;
    if (cv.width !== LOG_W * dpr || cv.height !== LOG_H * dpr) {
      cv.width = LOG_W * dpr;
      cv.height = LOG_H * dpr;
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    const W = LOG_W, H = LOG_H;

    // 1. HD Sorting Barn timber wall, vertical studs, warm sconce glow, framed multi-pane windows & asphalt loading bay
    ctx.fillStyle = '#f1e7d4';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e5d8c0';
    for (let y = 16; y < H - 32; y += 16) ctx.fillRect(0, y, W, 1);
    ctx.fillStyle = 'rgba(176, 146, 104, 0.14)';
    for (const sx of [54, 180, 306]) ctx.fillRect(sx, 0, 3, H - 32);

    // Asphalt road strip + stone curb along bottom for waiting buyer trucks
    ctx.fillStyle = '#434f57';
    ctx.fillRect(0, H - 31, W, 31);
    ctx.fillStyle = '#6c7982';
    ctx.fillRect(0, H - 33, W, 2.5);
    ctx.fillStyle = '#22313a';
    ctx.fillRect(0, H - 31, W, 1.5);
    ctx.fillStyle = 'rgba(238, 230, 212, 0.55)';
    for (let rx = 8; rx < W; rx += 22) ctx.fillRect(rx, H - 21, 11, 2);

    // Framed multi-pane sorting-barn windows flanking the tree
    for (const wx of [10, W - 30]) {
      ctx.fillStyle = '#7d5c3c'; ctx.fillRect(wx - 1.5, 78, 23, 25);
      ctx.fillStyle = '#a8815a'; ctx.fillRect(wx, 79.5, 20, 22);
      ctx.fillStyle = '#d3eef7'; ctx.fillRect(wx + 1.5, 81, 17, 19);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath(); ctx.moveTo(wx + 2, 82); ctx.lineTo(wx + 9, 82); ctx.lineTo(wx + 3, 94); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8b6643';
      ctx.fillRect(wx + 9.5, 81, 1.2, 19);
      ctx.fillRect(wx + 1.5, 90, 17, 1.2);
      ctx.fillRect(wx - 2.5, 102, 25, 2.5);
    }

    const lay = computeVisualTreeLayout(tree, W, H);
    const outById = Object.fromEntries(tree.outputs.map((o) => [o.id, o]));
    const halfG = Math.round(lay.gateSize / 2);
    gateHitBoxes = [];
    itemHitBoxes = [];

    // 2. HD Top Hopper Tray + Crop-Specific Harvested Items & White Rounded Target-Truck Emblem Pills
    const hx = 12, hy = 5, hw = W - 24, hh = 56;
    const g0 = lay.gateCoords[0];
    ctx.fillStyle = '#d8be94';
    ctx.strokeStyle = '#6f583c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(hx + 22, hy + hh);
    ctx.lineTo(hx + hw - 22, hy + hh);
    ctx.lineTo(g0.x + 9, g0.y - halfG - 6);
    ctx.lineTo(g0.x - 9, g0.y - halfG - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vertical feed collar into Gate 0
    ctx.fillStyle = '#c5a678';
    ctx.fillRect(g0.x - 6.5, g0.y - halfG - 7, 13, 8);
    ctx.strokeStyle = '#22313a';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(g0.x - 6.5, g0.y - halfG - 7, 13, 8);

    // Hopper inspection box with subtle inner shadow & corner rivets
    ctx.fillStyle = 'rgba(34, 49, 58, 0.10)';
    ctx.fillRect(hx + 2, hy + 2, hw, hh);
    ctx.fillStyle = '#fbf7ef';
    ctx.strokeStyle = '#6f583c';
    ctx.lineWidth = 2;
    ctx.fillRect(hx, hy, hw, hh);
    ctx.strokeRect(hx, hy, hw, hh);
    ctx.fillStyle = '#efe5d2';
    ctx.fillRect(hx + 1, hy + 1, hw - 2, 3);
    for (const [rx, ry] of [[hx + 4, hy + 4], [hx + hw - 4, hy + 4], [hx + 4, hy + hh - 4], [hx + hw - 4, hy + hh - 4]]) {
      ctx.fillStyle = '#8c6d48';
      ctx.beginPath(); ctx.arc(rx, ry, 1.5, 0, Math.PI * 2); ctx.fill();
    }

    const nItems = tree.batch.length;
    const cellW = (hw - 12) / nItems;
    tree.batch.forEach((it, idx) => {
      const ix = hx + 6 + cellW * (idx + 0.5);
      const iy = hy + 18;
      if (inspectedIdx === idx) {
        ctx.fillStyle = '#fff0b3';
        ctx.fillRect(ix - cellW * 0.46, hy + 2, cellW * 0.92, hh - 4);
        ctx.strokeStyle = '#d99116';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(ix - cellW * 0.46, hy + 2, cellW * 0.92, hh - 4);
      }
      drawCropHarvestItemPx(ctx, rep.crop.id, it, ix, iy, 1.2);

      // Crisp white rounded emblem pill showing which waiting truck this item belongs to!
      const out = outById[it.target];
      const pw = 24, ph = 17;
      const px0 = ix - pw / 2, py0 = hy + 35;
      ctx.fillStyle = '#3b4850';
      ctx.fillRect(px0 - 1, py0 - 1, pw + 2, ph + 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px0, py0, pw, ph);
      if (out) {
        ctx.fillStyle = out.color;
        ctx.fillRect(px0, py0 + ph - 2.5, pw, 2.5);
      }
      drawHarvestCategoryIconPx(ctx, rep.crop.id, it.target, ix, py0 + 8, 1.02);
      itemHitBoxes.push({ x: ix - cellW / 2, y: hy, w: cellW, h: hh, idx });
    });

    // 3A. HD Metallic Diagonal Branch Pipes from Gates (NO ✗ -> Left, YES ✓ -> Right)
    const drawGreyBranch = (x1, y1, x2, y2, isYes) => {
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#22313a';
      ctx.lineWidth = 7.0;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

      ctx.strokeStyle = '#aebdc2';
      ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(x1 - 0.6, y1 - 0.6); ctx.lineTo(x2 - 0.6, y2 - 0.6); ctx.stroke();

      // Crisp high-DPI circular badge with red ✗ (NO left) or green ✓ (YES right)
      const mx = x1 + (x2 - x1) * 0.47;
      const my = y1 + (y2 - y1) * 0.47;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#22313a';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(mx, my, 7.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = isYes ? '#248a3d' : '#c92a2a';
      ctx.font = '800 9.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isYes ? '✓' : '✗', mx, my + 3.3);
    };

    tree.gates.forEach((g, gi) => {
      const gp = lay.gateCoords[gi];
      for (const [isYes, br] of [[false, g.no], [true, g.yes]]) {
        const startX = gp.x + (isYes ? 10 : -10);
        const startY = gp.y + halfG - 1;
        if (br.leaf) {
          const tx = lay.leafX[br.leaf];
          const fy = lay.funnelYByLeaf[br.leaf];
          drawGreyBranch(startX, startY, tx, fy + 2, isYes);
        } else {
          const child = lay.gateCoords[br.gate];
          drawGreyBranch(startX, startY, child.x, child.y - halfG + 1, isYes);
        }
      }
    });

    // 3B. Flared Colored Chute Funnels & Vertical Buyer-Colored Pipes above each Waiting Truck
    for (const trk of lay.trucks) {
      const cx = trk.cx;
      const topY = trk.funnelY;
      const botY = trk.y - 5;
      // Vertical colored chute tube + specular highlight + collar ring
      ctx.fillStyle = '#22313a';
      ctx.fillRect(cx - 5.5, topY + 6.5, 11, Math.max(8, botY - topY - 6.5));
      ctx.beginPath(); ctx.arc(cx, botY, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = trk.color;
      ctx.fillRect(cx - 3.6, topY + 6.5, 7.2, Math.max(8, botY - topY - 6.5));
      ctx.beginPath(); ctx.arc(cx, botY, 3.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.36)';
      ctx.fillRect(cx - 2.3, topY + 7.5, 2, Math.max(6, botY - topY - 8.5));

      // Flared colored trapezoid funnel mouth at topY
      ctx.fillStyle = trk.color;
      ctx.strokeStyle = '#22313a';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(cx - 10, topY);
      ctx.lineTo(cx + 10, topY);
      ctx.lineTo(cx + 5.5, topY + 7.5);
      ctx.lineTo(cx - 5.5, topY + 7.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.fillRect(cx - 8, topY + 1, 16, 1.5);
    }

    // 4. HD Beveled Gate Nodes ('?' when empty, or HD Question Icon when assigned!)
    tree.gates.forEach((g, gi) => {
      const gp = lay.gateCoords[gi];
      const qid = rep.board[gi];
      const qObj = tree.questions.find((q) => q.id === qid);
      const isPick = pickingGate === gi;
      const gs = lay.gateSize;
      const gx = Math.round(gp.x - gs / 2), gy = Math.round(gp.y - gs / 2);

      // Soft drop shadow
      ctx.fillStyle = 'rgba(20, 32, 40, 0.22)';
      ctx.fillRect(gx - 1, gy + 2, gs + 2, gs + 2);

      // Rounded-corner dark frame + beveled interior
      ctx.fillStyle = '#22313a';
      ctx.fillRect(gx - 2, gy - 1, gs + 4, gs + 2);
      ctx.fillRect(gx - 1, gy - 2, gs + 2, gs + 4);
      ctx.fillStyle = isPick ? '#ffd43b' : qObj ? '#ffffff' : '#fce29c';
      ctx.fillRect(gx, gy, gs, gs);
      if (qObj && !isPick) {
        ctx.strokeStyle = '#e5bc5c';
        ctx.lineWidth = 2;
        ctx.strokeRect(gx + 1, gy + 1, gs - 2, gs - 2);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillRect(gx, gy, gs, 3);
      }

      if (qObj) {
        drawHarvestQuestionIconPx(ctx, qObj.id, gp.x, gp.y, lay.gateSize >= 36 ? 1.45 : 1.25);
      } else {
        ctx.fillStyle = '#22313a';
        ctx.textAlign = 'center';
        ctx.font = '800 18px "Chakra Petch", system-ui, sans-serif';
        ctx.fillText('?', gp.x, gp.y + 6.2);
      }
      gateHitBoxes.push({ x: gx - 6, y: gy - 6, w: gs + 12, h: gs + 12, gateIdx: gi });
    });

    // 5. Waiting HD Delivery Trucks at the bottom of the pipes!
    for (const trk of lay.trucks) {
      drawHarvestTruckPx(ctx, trk.x, trk.y, trk.w, trk.h, trk.color, isEn() ? trk.labelEn : trk.label, rep.crop.id, trk.id);
    }

    // 6. Animated Harvested Crop Items sliding down through the gates & colored chutes into waiting trucks!
    if (rep.testedEv && animStart > 0) {
      const countsPerLeaf = {};
      tree.batch.forEach((it, idx) => {
        const trc = traceHarvestItem(tree, rep.board, it);
        const pts = [[hx + 6 + cellW * (idx + 0.5), hy + 19]];
        for (const step of trc.path) {
          if (step.kind === 'gate') {
            const gp = lay.gateCoords[step.idx];
            pts.push([gp.x, gp.y]);
          } else if (step.kind === 'leaf') {
            const slot = countsPerLeaf[step.leaf] || 0;
            countsPerLeaf[step.leaf] = slot + 1;
            const lx = lay.leafX[step.leaf] || W / 2;
            const fy = lay.funnelYByLeaf[step.leaf] || (H - 84);
            pts.push([lx, fy + 3]);
            pts.push([lx + ((slot % 3) - 1) * 7.5, H - 54]);
          }
        }
        const localP = clamp((animProgress * 1.35) - idx * 0.05, 0, 1);
        const segFloat = localP * (pts.length - 1);
        const si = Math.min(pts.length - 2, Math.floor(segFloat));
        const sf = segFloat - si;
        const ax = pts[si][0] + (pts[si + 1][0] - pts[si][0]) * sf;
        const ay = pts[si][1] + (pts[si + 1][1] - pts[si][1]) * sf;
        drawCropHarvestItemPx(ctx, rep.crop.id, it, ax, ay, 1.05);
        if (localP >= 0.99 && !trc.ok) {
          ctx.strokeStyle = '#d92b2b';
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(ax, ay, 9.5, 0, Math.PI * 2); ctx.stroke();
        }
      });
    }
  };

  const render = () => {
    const ev = rep.autoSorted
      ? rep.testedEv
      : evaluateHarvestTree(tree, rep.board);
    const mult = rep.autoSorted ? 1.5 : (rep.testedEv ? rep.testedEv.mult : 1.0);
    const payout = Math.round(rep.rawCoins * mult);

    let inspectHTML = '';
    if (inspectedIdx !== null && tree.batch[inspectedIdx]) {
      const it = tree.batch[inspectedIdx];
      const out = tree.outputs.find((o) => o.id === it.target);
      const traitsTxt = tree.questions
        .map((q) => `${isEn() ? q.labelEn : q.label} <b>${it.traits[q.id] ? tr('SÌ', 'YES') : 'NO'}</b>`)
        .join(' · ');
      inspectHTML = `<div class="fm-note"><b>${tr('Pezzo', 'Item')} #${inspectedIdx + 1} → ${out ? (isEn() ? out.labelEn : out.label) : ''}:</b> ${traitsTxt}</div>`;
    }

    let pickerHTML = '';
    if (pickingGate !== null && !rep.autoSorted) {
      const curQ = rep.board[pickingGate] || '';
      pickerHTML =
        '<div class="fm-qpick-box">' +
          `<div class="fm-gate-top"><b>${tr(`Quale filtro applica il Cancello ${pickingGate + 1}?`, `Which filter goes in Gate ${pickingGate + 1}?`)}</b>` +
          `<span class="fm-gate-branches">✗ NO → ${tr('sinistra', 'left')} · ✓ ${tr('SÌ', 'YES')} → ${tr('destra', 'right')}</span></div>` +
          '<div class="fm-qpick-grid">' +
            tree.questions.map((q) => (
              `<button class="btn fm-qpick-btn${curQ === q.id ? ' olive' : ''}" data-pickq="${q.id}">` +
                `<canvas class="fm-qpick-ic" width="${28 * dpr}" height="${28 * dpr}" data-qicon="${q.id}"></canvas>` +
                `<span>${isEn() ? q.labelEn : q.label}</span>` +
              '</button>'
            )).join('') +
          '</div>' +
          '<div style="display:flex;gap:5px">' +
            `<button class="btn rl-mini" id="hm-qclear">${tr('Svuota', 'Clear gate')}</button>` +
            `<button class="btn rl-mini" id="hm-qclose">${tr('Chiudi', 'Done')}</button>` +
          '</div>' +
        '</div>';
    }

    const emptyCount = rep.board.filter((x) => !x).length;
    const breakdownHTML = rep.yieldBreakdownHTML ? `<div class="fm-note ${rep.yieldPct >= 95 ? 'ok' : 'warn'}">${rep.yieldBreakdownHTML}</div>` : '';
    const statusHTML = rep.autoSorted
      ? `<div class="fm-note ok"><b>${tr('Smistatore ottico IA attivo!', 'AI Optical Auto-Sorter active!')}</b> ${tr('Raccolto smistato al 100% automaticamente per i camion in attesa (×1.50)!', 'Harvest graded at 100% automatically for the waiting trucks (×1.50)!')}</div>`
      : rep.testedEv
        ? `<div class="fm-note ${rep.testedEv.acc === 1 ? 'ok' : 'warn'}"><b>${tr('Accuratezza:', 'Sorting accuracy:')} ${rep.testedEv.right}/${rep.testedEv.total} (${Math.round(rep.testedEv.acc * 100)}%)</b> → <b>×${rep.testedEv.mult.toFixed(2)}</b> (+${payout} ${spriteImgHTML('u_coin', 13, 13)})</div>`
        : `<div class="fm-note">${emptyCount > 0
          ? tr(`Guarda quali camion aspettano in basso e scegli il filtro giusto nei cancelli ? (${emptyCount} vuoti)! Tocca un pezzo in alto per ispezionarlo.`, `Check which trucks are waiting below and pick the matching filter in the ? gates (${emptyCount} empty)! Tap any item above to inspect it.`)
          : tr('Tutti i cancelli sono impostati! Premi "Prova l\'albero" per vedere il raccolto scendere nei camion.', 'All gates set! Tap "Test tree" to watch your harvest roll into the waiting trucks.')}</div>`;

    overlay.innerHTML =
      '<div class="fm-card">' +
        '<div class="fm-card-head">' +
          `<b>${tr(`Raccolto Campo #${rep.fieldIdx + 1}`, `Harvest Field #${rep.fieldIdx + 1}`)} · ${cropTitle(rep.crop)}</b>` +
          `<span class="fm-fee-badge">+${payout} ${spriteImgHTML('u_coin', 14, 14)}</span>` +
        '</div>' +
        breakdownHTML +
        '<div class="fm-out-chips">' +
          tree.outputs.map((o) => `<span class="fm-out-chip" style="border-left:4px solid ${o.color}"><b>${isEn() ? o.labelEn : o.label}:</b> ${isEn() ? o.ruleEn : o.rule}</span>`).join('') +
        '</div>' +
        `<canvas class="fm-htree-can" id="hm-tree-can" width="${LOG_W * dpr}" height="${LOG_H * dpr}"></canvas>` +
        pickerHTML +
        inspectHTML +
        statusHTML +
        '<div class="fm-actions">' +
          (!rep.autoSorted
            ? `<button class="btn olive" id="hm-test" ${ev.ready ? '' : 'disabled'}>${tr('Prova l\'albero', 'Test tree')}</button>`
            : '') +
          `<button class="btn primary" id="hm-collect">${tr(`Incassa +${payout}`, `Collect +${payout}`)} ${spriteImgHTML('u_coin', 13, 13)} ➜</button>` +
        '</div>' +
      '</div>';
    overlay.hidden = false;

    const cv = overlay.querySelector('#hm-tree-can');
    drawTreeCanvas();

    // Render High-DPI question icons into each Question Picker button canvas!
    overlay.querySelectorAll('[data-qicon]').forEach((ic) => {
      const c2 = ic.getContext('2d');
      c2.setTransform(dpr, 0, 0, dpr, 0, 0);
      c2.imageSmoothingEnabled = true;
      c2.fillStyle = '#ffffff';
      c2.fillRect(0, 0, 28, 28);
      drawHarvestQuestionIconPx(c2, ic.dataset.qicon, 14, 14, 1.38);
    });

    cv?.addEventListener('pointerdown', (e) => {
      const r = cv.getBoundingClientRect();
      const x = ((e.clientX - r.left) / Math.max(1, r.width)) * LOG_W;
      const y = ((e.clientY - r.top) / Math.max(1, r.height)) * LOG_H;
      const gHit = gateHitBoxes.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
      if (gHit && !rep.autoSorted) {
        pickingGate = pickingGate === gHit.gateIdx ? null : gHit.gateIdx;
        render();
        return;
      }
      const iHit = itemHitBoxes.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
      if (iHit) {
        inspectedIdx = inspectedIdx === iHit.idx ? null : iHit.idx;
        render();
      }
    });

    overlay.querySelectorAll('[data-pickq]').forEach((b) => b.addEventListener('click', () => {
      if (pickingGate === null) return;
      rep.board[pickingGate] = b.dataset.pickq;
      rep.testedEv = null;
      animStart = 0;
      const nextEmpty = rep.board.findIndex((v) => !v);
      pickingGate = nextEmpty >= 0 ? nextEmpty : null;
      render();
    }));
    overlay.querySelector('#hm-qclear')?.addEventListener('click', () => {
      if (pickingGate === null) return;
      rep.board[pickingGate] = null;
      rep.testedEv = null;
      animStart = 0;
      render();
    });
    overlay.querySelector('#hm-qclose')?.addEventListener('click', () => {
      pickingGate = null;
      render();
    });

    overlay.querySelector('#hm-test')?.addEventListener('click', () => {
      pickingGate = null;
      rep.testedEv = evaluateHarvestTree(tree, rep.board);
      animStart = performance.now();
      animProgress = 0;
      render();
      stop();
      const stepAnim = (now) => {
        animProgress = clamp((now - animStart) / 980, 0, 1);
        drawTreeCanvas();
        if (animProgress < 1 && !overlay.hidden) {
          raf = requestAnimationFrame(stepAnim);
        } else {
          raf = 0;
        }
      };
      raf = requestAnimationFrame(stepAnim);
    });

    overlay.querySelector('#hm-collect')?.addEventListener('click', () => {
      stop();
      overlay.hidden = true;
      onDone(payout, rep);
      onClose();
    });
  };

  render();
  void seasonNo;
  return stop;
}

