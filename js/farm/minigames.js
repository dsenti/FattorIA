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
  CROP_BY_ID, BIRD_TYPES, evaluateHarvestTree, cropTitle,
} from './data.js';
import {
  drawWinterOffice, drawNeighborReaction, drawBirdPhotoCard,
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

export function openWinterAnalytics(overlay, { seasonNo, onEarn, onDone }) {
  const curves = makeWinterCurves(seasonNo);
  let idx = 0;
  let splits = 0;
  let tested = null;
  let totalCoins = 0;
  let totalSpeed = 0;
  let raf = 0;

  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };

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
    drawWinterOffice(overlay.querySelector('#wm-scene'), performance.now() / 1000);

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
      drawWinterOffice(sc, now / 1000);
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

export function openFungusLab(overlay, { field, fieldIdx, outbreak, onSprayed, onClose }) {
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

    // Fungicide spray circles
    for (const d of drops) {
      ctx.fillStyle = `${STRAIN_COLORS[d.strain]}33`;
      ctx.strokeStyle = STRAIN_COLORS[d.strain];
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx(d.x), sy(d.y), radPx, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Colored fungal spores
    for (const p of sample.pts) {
      ctx.fillStyle = STRAIN_COLORS[p.strain];
      ctx.strokeStyle = '#120e1a'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(sx(p.f[ax]), sy(p.f[ay]), 4.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  };

  const render = () => {
    const missingFung = outbreak.strains > maxDoses;
    const axisRow = (which, cur) =>
      `<div class="rl-row"><span class="rl-lbl">${tr('Asse', 'Axis')} ${which.toUpperCase()}</span><div class="rl-pills">` +
      availAxes.map((a) => `<button class="btn rl-pill${cur === a.id ? ' on' : ''}" data-fax="${which}" data-id="${a.id}">${isEn() ? a.labelEn : a.label}</button>`).join('') +
      '</div></div>';

    const doseRow = maxDoses > 1
      ? `<div class="rl-row"><span class="rl-lbl">${tr('Fungicida', 'Fungicide')}</span><div class="rl-pills">` +
        Array.from({ length: maxDoses }, (_, s) => {
          const placed = drops.some((d) => d.strain === s);
          return `<button class="btn rl-pill${activeStrain === s ? ' on' : ''}" data-strain="${s}" style="border-bottom:3px solid ${STRAIN_COLORS[s]}">${isEn() ? STRAIN_NAMES[s].en : STRAIN_NAMES[s].it}${placed ? ' ✓' : ''}</button>`;
        }).join('') +
        '</div></div>'
      : '';

    overlay.innerHTML =
      '<div class="fm-card">' +
        '<div class="fm-card-head">' +
          `<b>${tr(`Campo #${fieldIdx + 1} · Laboratorio Funghi`, `Field #${fieldIdx + 1} · Fungus Lab`)}</b>` +
          `<button class="btn rl-mini" id="flm-close">${tr('Chiudi', 'Close')}</button>` +
        '</div>' +
        `<div class="fm-hint">${tr('Scegli gli assi X e Y che separano i cluster colorati del fungo, poi tocca il grafico per piazzare il fungicida del colore giusto!', 'Select X & Y axes that separate the colored spore clusters, then tap the plot to drop the matching fungicide!')}</div>` +
        (missingFung ? `<div class="fm-note warn">${tr('Attenzione: questo fungo ha più ceppi colorati del tuo fungicida attuale! Potenzia "Spettro fungicidi" nel negozio per eliminarli tutti.', 'Warning: this outbreak has more colored strains than your current Fungicide tier covers! Upgrade Fungicide Spectrum in the shop.')}</div>` : '') +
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

// ================================================================== 4. CLOUDY SOIL SAMPLING (Dryness & Nutrients)
export function makeSoilTruth(complexity = 1, seed = 1) {
  const r = rng(seed * 7331 + 19);
  if (complexity <= 1) {
    const vertical = r() < 0.5;
    const cut = 0.42 + r() * 0.18;
    const flip = r() < 0.5;
    return (u, v) => {
      const val = vertical ? u < cut : v < cut;
      return flip ? !val : val;
    };
  }
  if (complexity === 2) {
    const a = (r() - 0.5) * 1.2;
    const cut = 0.48 + (r() - 0.5) * 0.14;
    const flip = r() < 0.5;
    return (u, v) => {
      const val = (v - 0.5) > a * (u - 0.5) + (cut - 0.5);
      return flip ? !val : val;
    };
  }
  // Circular pocket or corner quadrant on advanced crops (motivates Circle Irrigation/Fertilizer upgrade!)
  const cx = 0.35 + r() * 0.3, cy = 0.35 + r() * 0.3, rad = 0.27;
  return (u, v) => Math.hypot(u - cx, v - cy) <= rad;
}

export function evaluateSoilPlan(truth, shapes, invert, sysLv) {
  const inRegion = (u, v) => {
    if (!shapes.length) return invert;
    let side = true;
    for (const sh of shapes) {
      if (sh.type === 'circle') {
        side = side && (Math.hypot(u - sh.cx, v - sh.cy) <= sh.r);
      } else {
        const cross = (sh.x2 - sh.x1) * (v - sh.y1) - (sh.y2 - sh.y1) * (u - sh.x1);
        side = side && (cross >= 0);
      }
    }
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
  // Precision saves money! Overspraying the whole field costs 14 coins; tight boundary costs only 2-4 coins!
  const discount = sysLv >= 1 ? 0.6 : 1.0;
  const cost = Math.max(2, Math.round((2 + wasteFrac * 18) * discount));
  return { coverage, wasteFrac, cost, inRegion };
}

export function openSoilSampler(overlay, { field, fieldIdx, kind, seed, onApplied, onClose }) {
  const isWater = kind === 'dry';
  const probeLv = field.upgrades.soilProbe;
  const sysLv = isWater ? field.upgrades.irrigation : field.upgrades.fertilizer;
  const crop = CROP_BY_ID[field.cropId] || CROP_BY_ID.wheat;
  const truth = makeSoilTruth(crop.soilComplexity, seed || 11);

  const maxSamples = 6 + probeLv * 3;
  const revealRad = 0.065 + probeLv * 0.045;
  const maxLines = sysLv >= 1 ? 2 : 1;
  const allowCircle = sysLv >= 1;

  const samples = []; // { u, v }
  const shapes = [];  // { type:'line', x1,y1,x2,y2 } | { type:'circle', cx,cy,r }
  let tool = 'sample'; // 'sample' | 'line' | 'circle'
  let invert = false;
  let dragStart = null;
  let applied = null;

  const needCol = isWater ? '#d4a359' : '#c9c255';
  const okCol = isWater ? '#3d8b6e' : '#4a9c52';
  const tintCol = isWater ? 'rgba(58, 172, 232, 0.28)' : 'rgba(154, 214, 58, 0.28)';

  const drawSoil = (cv) => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    // Underground soil fog background
    ctx.fillStyle = '#5c4636'; ctx.fillRect(0, 0, W, H);

    // If applied, reveal full underground ground-truth map; otherwise reveal circular probe windows!
    if (applied) {
      const cw = W / 20, ch = H / 20;
      for (let iy = 0; iy < 20; iy++) {
        for (let ix = 0; ix < 20; ix++) {
          const u = (ix + 0.5) / 20, v = (iy + 0.5) / 20;
          ctx.fillStyle = truth(u, v) ? needCol : okCol;
          ctx.fillRect(ix * cw, iy * ch, cw + 0.5, ch + 0.5);
        }
      }
    } else {
      // Subtle soil cloud texture
      ctx.fillStyle = '#6c5340';
      for (let i = 0; i < 18; i++) {
        ctx.fillRect((i * 47) % W, (i * 31) % H, 22, 10);
      }
      // Revealed circular probe windows (larger radius at higher Soil Probe upgrades!)
      for (const s of samples) {
        const cx = s.u * W, cy = s.v * H, rad = revealRad * Math.min(W, H);
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.clip();
        const step = 6;
        for (let py = Math.max(0, cy - rad); py < Math.min(H, cy + rad); py += step) {
          for (let px0 = Math.max(0, cx - rad); px0 < Math.min(W, cx + rad); px0 += step) {
            ctx.fillStyle = truth(px0 / W, py / H) ? needCol : okCol;
            ctx.fillRect(px0, py, step + 0.5, step + 0.5);
          }
        }
        ctx.restore();
        ctx.strokeStyle = '#fbf7ef'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      }
    }

    // Treated zone preview tint when shapes exist
    if (shapes.length > 0) {
      const ev = evaluateSoilPlan(truth, shapes, invert, sysLv);
      const cw = W / 20, ch = H / 20;
      ctx.fillStyle = tintCol;
      for (let iy = 0; iy < 20; iy++) {
        for (let ix = 0; ix < 20; ix++) {
          if (ev.inRegion((ix + 0.5) / 20, (iy + 0.5) / 20)) {
            ctx.fillRect(ix * cw, iy * ch, cw, ch);
          }
        }
      }
    }

    // Draw boundary lines & circles
    ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 2.6;
    for (const sh of shapes) {
      if (sh.type === 'circle') {
        ctx.beginPath(); ctx.arc(sh.cx * W, sh.cy * H, sh.r * Math.min(W, H), 0, Math.PI * 2); ctx.stroke();
      } else {
        // Extend line edge-to-edge!
        const dx = sh.x2 - sh.x1, dy = sh.y2 - sh.y1;
        ctx.beginPath();
        ctx.moveTo((sh.x1 - dx * 3) * W, (sh.y1 - dy * 3) * H);
        ctx.lineTo((sh.x1 + dx * 3) * W, (sh.y1 + dy * 3) * H);
        ctx.stroke();
      }
    }
  };

  const render = () => {
    const title = isWater
      ? tr(`Campo #${fieldIdx + 1} · Irrigazione di precisione`, `Field #${fieldIdx + 1} · Precision Irrigation`)
      : tr(`Campo #${fieldIdx + 1} · Concimazione di precisione`, `Field #${fieldIdx + 1} · Precision Fertilizer`);
    const previewEv = shapes.length > 0 ? evaluateSoilPlan(truth, shapes, invert, sysLv) : null;

    overlay.innerHTML =
      '<div class="fm-card">' +
        '<div class="fm-card-head">' +
          `<b>${title}</b>` +
          `<button class="btn rl-mini" id="sm-close">${tr('Chiudi', 'Close')}</button>` +
        '</div>' +
        `<div class="fm-hint">${isWater
          ? tr('1. Tocca per prendere campioni del suolo (ocra = secco, verde = umido). 2. Trascina un confine per irrigare solo la zona secca (sprechi meno monete!).', '1. Tap to take soil samples (tan = dry, green = moist). 2. Drag a boundary to water only the dry zone (precision costs fewer coins!).')
          : tr('1. Tocca per campionare i nutrienti (giallo = carente, verde = ricco). 2. Delimita solo la zona carente per risparmiare concime!', '1. Tap to sample nutrients (yellow = hungry, green = rich). 2. Fence off only the hungry zone to save fertilizer cost!')}</div>` +
        '<div class="rl-pills" style="margin-bottom:4px">' +
          `<button class="btn rl-pill${tool === 'sample' ? ' on' : ''}" data-stool="sample">${tr('Sonda', 'Probe')} (${samples.length}/${maxSamples})</button>` +
          `<button class="btn rl-pill${tool === 'line' ? ' on' : ''}" data-stool="line">${tr('Linea', 'Line')} (${maxLines})</button>` +
          (allowCircle ? `<button class="btn rl-pill${tool === 'circle' ? ' on' : ''}" data-stool="circle">${tr('Cerchio', 'Circle')}</button>` : '') +
          `<button class="btn rl-pill" id="sm-flip" ${shapes.length ? '' : 'disabled'}>${tr('Inverti zona', 'Flip side')}</button>` +
          `<button class="btn rl-pill" id="sm-clear" ${shapes.length ? '' : 'disabled'}>${tr('Reset', 'Reset')}</button>` +
        '</div>' +
        '<canvas class="fm-plot-can" id="sm-can" width="280" height="175"></canvas>' +
        (applied
          ? `<div class="fm-note ${applied.coverage >= 0.7 ? 'ok' : 'warn'}"><b>${tr('Zona curata:', 'Zone healed:')} ${Math.round(applied.coverage * 100)}%</b> · ${tr('Costo precisione:', 'Precision cost:')} <b>-${applied.cost}</b> ${spriteImgHTML('u_coin', 13, 13)}</div>`
          : previewEv
            ? `<div class="fm-note">${tr('Costo stimato applicazione:', 'Estimated application cost:')} <b>${previewEv.cost}</b> ${spriteImgHTML('u_coin', 13, 13)}</div>`
            : '') +
        '<div class="fm-actions">' +
          (!applied
            ? `<button class="btn olive" id="sm-apply" ${shapes.length ? '' : 'disabled'}>${isWater ? tr('Irriga zona scelta', 'Irrigate selected zone') : tr('Concima zona scelta', 'Fertilize selected zone')}</button>`
            : `<button class="btn primary" id="sm-done">${tr('Torna al campo', 'Back to field')}</button>`) +
        '</div>' +
      '</div>';
    overlay.hidden = false;

    const cv = overlay.querySelector('#sm-can');
    drawSoil(cv);

    const ptOf = (e) => {
      const r = cv.getBoundingClientRect();
      return {
        u: clamp((e.clientX - r.left) / r.width, 0.02, 0.98),
        v: clamp((e.clientY - r.top) / r.height, 0.02, 0.98),
      };
    };

    cv?.addEventListener('pointerdown', (e) => {
      if (applied) return;
      const p = ptOf(e);
      if (tool === 'sample') {
        if (samples.length < maxSamples) {
          samples.push(p);
          if (samples.length >= maxSamples) tool = allowCircle && crop.soilComplexity >= 3 ? 'circle' : 'line';
          render();
        }
      } else {
        dragStart = p;
        cv.setPointerCapture?.(e.pointerId);
      }
    });
    cv?.addEventListener('pointerup', (e) => {
      if (!dragStart || applied) return;
      const p = ptOf(e);
      const d = Math.hypot(p.u - dragStart.u, p.v - dragStart.v);
      if (d > 0.06) {
        if (tool === 'circle') {
          const existing = shapes.findIndex((s) => s.type === 'circle');
          if (existing >= 0) shapes.splice(existing, 1);
          shapes.push({ type: 'circle', cx: dragStart.u, cy: dragStart.v, r: clamp(d, 0.1, 0.46) });
        } else {
          const lineCount = shapes.filter((s) => s.type === 'line').length;
          if (lineCount >= maxLines) {
            const firstLine = shapes.findIndex((s) => s.type === 'line');
            if (firstLine >= 0) shapes.splice(firstLine, 1);
          }
          shapes.push({ type: 'line', x1: dragStart.u, y1: dragStart.v, x2: p.u, y2: p.v });
          // Auto-orient toward discovered dry/hungry probe samples on first line!
          if (shapes.length === 1 && samples.length > 0) {
            const evA = evaluateSoilPlan(truth, shapes, false, sysLv);
            const evB = evaluateSoilPlan(truth, shapes, true, sysLv);
            invert = evB.coverage - evB.wasteFrac > evA.coverage - evA.wasteFrac;
          }
        }
        render();
      }
      dragStart = null;
    });

    overlay.querySelectorAll('[data-stool]').forEach((b) => b.addEventListener('click', () => {
      tool = b.dataset.stool;
      render();
    }));
    overlay.querySelector('#sm-flip')?.addEventListener('click', () => { invert = !invert; render(); });
    overlay.querySelector('#sm-clear')?.addEventListener('click', () => { shapes.length = 0; render(); });
    overlay.querySelector('#sm-apply')?.addEventListener('click', () => {
      applied = evaluateSoilPlan(truth, shapes, invert, sysLv);
      onApplied(applied);
      render();
    });
    overlay.querySelector('#sm-done')?.addEventListener('click', () => { overlay.hidden = true; onClose(); });
    overlay.querySelector('#sm-close')?.addEventListener('click', () => { overlay.hidden = true; onClose(); });
  };
  render();
}

// ================================================================== 5. NEIGHBOR CONSULTING EMAIL
export function openConsultingModal(overlay, { email, rewardCoins, penaltyCoins, onAnswer, onClose }) {
  let answered = null; // { ok, delta }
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
        '<canvas class="fm-neighbor-can" id="cm-can" width="220" height="86"></canvas>' +
        `<div class="fm-email-quote">${ask}</div>` +
        choicesHTML +
        (answered
          ? `<div class="fm-note ${answered.ok ? 'ok' : 'warn'}">` +
              `<b>${answered.ok ? tr(` Risposta esatta! +${rewardCoins} monete!`, `Spot on! +${rewardCoins} coins!`) : tr(`Oh no, vicino infuriato! -${penaltyCoins} monete!`, `Uh oh, furious neighbor! -${penaltyCoins} coins!`)}</b><br>${explain}` +
            '</div>' +
            `<div class="fm-actions"><button class="btn primary" id="cm-done">${tr('Torna alla fattoria', 'Back to farm')}</button></div>`
          : '') +
      '</div>';
    overlay.hidden = false;
    drawNeighborReaction(
      overlay.querySelector('#cm-can'),
      !answered ? 'ask' : answered.ok ? 'love' : 'angry',
      performance.now() / 1000,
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
      drawNeighborReaction(cv, !answered ? 'ask' : answered.ok ? 'love' : 'angry', now / 1000);
      raf = requestAnimationFrame(loop);
    }
  };
  raf = requestAnimationFrame(loop);
  return stop;
}

// ================================================================== 6. HARVEST & PER-FIELD DECISION TREES
export function openHarvestModal(overlay, { farm, fieldReports, onFinishHarvest }) {
  // fieldReports: [{ fieldIdx, field, crop, rawCoins, autoSorted, board, testedEv }]
  let activeTab = fieldReports.findIndex((r) => !r.autoSorted);
  if (activeTab < 0) activeTab = 0;

  const render = () => {
    const cur = fieldReports[activeTab];
    const tree = cur.crop.tree;
    const ev = cur.autoSorted
      ? { ready: true, acc: 1, mult: 1.5, right: tree.batch.length, total: tree.batch.length }
      : evaluateHarvestTree(cur.crop, cur.board);

    const totalPayout = fieldReports.reduce((sum, rep) => {
      const m = rep.autoSorted ? 1.5 : (rep.testedEv ? rep.testedEv.mult : 1.0);
      return sum + Math.round(rep.rawCoins * m);
    }, 0);

    const tabsHTML = fieldReports.length > 1
      ? '<div class="rl-pills" style="margin-bottom:6px">' +
          fieldReports.map((rep, i) => {
            const m = rep.autoSorted ? 1.5 : (rep.testedEv ? rep.testedEv.mult : 1.0);
            return `<button class="btn rl-pill${i === activeTab ? ' on' : ''}" data-htab="${i}">#${rep.fieldIdx + 1} ${cropTitle(rep.crop)} (×${m.toFixed(2)})</button>`;
          }).join('') +
        '</div>'
      : '';

    const describeBranch = (br) => {
      if (br.gate !== undefined) return `${tr('Cancello', 'Gate')} ${br.gate + 1}`;
      const out = tree.outputs.find((o) => o.id === br.leaf);
      return out ? (isEn() ? out.labelEn : out.label) : br.leaf;
    };

    let bodyHTML = '';
    if (cur.autoSorted) {
      bodyHTML =
        `<div class="fm-note ok"><b>${tr('Smistatore ottico IA attivo!', 'AI Optical Auto-Sorter active!')}</b> ` +
        `${tr('Il raccolto di questo campo è stato classificato al 100% automaticamente (moltiplicatore ×1.50)!', 'This field\'s harvest was graded at 100% automatically (×1.50 multiplier)!')}</div>`;
    } else {
      bodyHTML =
        `<div class="fm-hint">${tr(`Costruisci l'albero di decisione (${tree.gates.length} ${tree.gates.length === 1 ? 'cancello' : 'cancelli'}) per smistare ${cropTitle(cur.crop)} nei contenitori giusti e ottenere fino a ×1.50 monete!`, `Build the Decision Tree (${tree.gates.length} ${tree.gates.length === 1 ? 'gate' : 'gates'}) to grade ${cropTitle(cur.crop)} into the right bins for up to ×1.50 coins!`)}</div>` +
        '<div class="fm-out-chips">' +
          tree.outputs.map((o) => `<span class="fm-out-chip" style="border-left:4px solid ${o.color}"><b>${isEn() ? o.labelEn : o.label}:</b> ${isEn() ? o.ruleEn : o.rule}</span>`).join('') +
        '</div>' +
        '<div class="fm-gates-list">' +
          tree.gates.map((g, gi) => {
            const curQ = cur.board[gi] || '';
            return '<div class="fm-gate-row">' +
              `<div class="fm-gate-top"><b>${tr('Cancello', 'Gate')} ${gi + 1}</b>` +
              `<span class="fm-gate-branches">${tr('SÌ', 'YES')} → ${describeBranch(g.yes)} · ${tr('NO', 'NO')} → ${describeBranch(g.no)}</span></div>` +
              `<select class="fm-gate-sel" data-gidx="${gi}">` +
                `<option value="">${tr('— Scegli la domanda —', '— Pick a question —')}</option>` +
                tree.questions.map((q) => `<option value="${q.id}" ${curQ === q.id ? 'selected' : ''}>${isEn() ? q.labelEn : q.label}</option>`).join('') +
              '</select>' +
            '</div>';
          }).join('') +
        '</div>' +
        (cur.testedEv
          ? `<div class="fm-note ${cur.testedEv.acc === 1 ? 'ok' : 'warn'}"><b>${tr('Precisione smistamento:', 'Sorting accuracy:')} ${cur.testedEv.right}/${cur.testedEv.total} (${Math.round(cur.testedEv.acc * 100)}%)</b> → ${tr('Valore campo:', 'Field value:')} <b>×${cur.testedEv.mult.toFixed(2)}</b> (${Math.round(cur.rawCoins * cur.testedEv.mult)} ${spriteImgHTML('u_coin', 13, 13)})</div>`
          : `<div class="fm-note">${tr('Valore non smistato:', 'Unsorted value:')} <b>${cur.rawCoins}</b> ${spriteImgHTML('u_coin', 13, 13)} (${tr('fino a', 'up to')} <b>${Math.round(cur.rawCoins * 1.5)}</b> ${tr('con albero perfetto!', 'with 100% tree!')})</div>`) +
        `<div class="fm-actions" style="margin-bottom:6px"><button class="btn olive" id="hm-test" ${ev.ready ? '' : 'disabled'}>${tr('Prova albero sul raccolto', 'Test tree on harvest')}</button></div>`;
    }

    overlay.innerHTML =
      '<div class="fm-card">' +
        '<div class="fm-card-head">' +
          `<b>${tr(`Raccolto Anno ${farm.season}`, `Year ${farm.season} Harvest`)}</b>` +
          `<span class="fm-fee-badge">+${totalPayout} ${spriteImgHTML('u_coin', 14, 14)}</span>` +
        '</div>' +
        tabsHTML +
        bodyHTML +
        '<div class="fm-actions">' +
          `<button class="btn primary" id="hm-collect">${tr(`Incassa +${totalPayout} monete e vai all'Inverno ➜`, `Collect +${totalPayout} coins & enter Winter ➜`)}</button>` +
        '</div>' +
      '</div>';
    overlay.hidden = false;

    overlay.querySelectorAll('[data-htab]').forEach((b) => b.addEventListener('click', () => {
      activeTab = Number(b.dataset.htab);
      render();
    }));
    overlay.querySelectorAll('[data-gidx]').forEach((sel) => sel.addEventListener('change', () => {
      cur.board[Number(sel.dataset.gidx)] = sel.value || null;
      cur.field.harvestBoard = cur.board.slice();
      cur.testedEv = null;
      render();
    }));
    overlay.querySelector('#hm-test')?.addEventListener('click', () => {
      cur.testedEv = evaluateHarvestTree(cur.crop, cur.board);
      cur.field.harvestBoard = cur.board.slice();
      render();
    });
    overlay.querySelector('#hm-collect')?.addEventListener('click', () => {
      overlay.hidden = true;
      onFinishHarvest(totalPayout);
    });
  };
  render();
}
