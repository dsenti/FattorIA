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
  CONSULTING_REWARD, CONSULTING_PENALTY, FUNGUS_SPRAY_COST, fmtCoins,
} from './data.js';
import {
  drawWinterOffice, drawNeighborReaction, drawBirdPhotoCard,
  drawSoilBackdropPx, drawSoilCellPx, drawSoilSensorPx,
  drawCropHarvestItemPx, drawHarvestTruckPx,
  drawHarvestCategoryIconPx, drawHarvestQuestionIconPx,
} from './art.js';
import {
  ETHICS_QUESTIONS, evaluateEthicsProfile, drawEthicsSpiderChart,
} from '../profile.js';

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
  const coins = !pass ? 30 : perfect ? 220 : 110;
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

  const stop = () => {
    if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
    raf = 0;
  };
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
  if (typeof requestAnimationFrame === 'function') {
    const loop = (now) => {
      const sc = overlay.querySelector('#wm-scene');
      if (sc && !overlay.hidden) {
        drawWinterOffice(sc, now / 1000, getProfile ? getProfile() : null);
        raf = requestAnimationFrame(loop);
      }
    };
    raf = requestAnimationFrame(loop);
  }
  return stop;
}

// ================================================================== 1B. WINTER 2-QUESTIONS AI ETHICS SPIDER MODAL
export function openWinterEthicsModal(overlay, {
  seasonNo = 1,
  getProfile = null,
  questionIndices = [],
  rewardPerQuestion = 250,
  completionBonus = 1500,
  onCommitBatch = null,
  onOpenCharShop = null,
  onOpenFarmShop = null,
  onDone = null,
} = {}) {
  const qTotal = ETHICS_QUESTIONS.length;
  const indices = Array.isArray(questionIndices)
    ? questionIndices.filter((i) => Number.isInteger(i) && i >= 0 && i < qTotal)
    : [];
  if (!overlay || indices.length === 0) {
    onDone?.({ completedAll: false, coins: 0 });
    const noop = () => {};
    noop.refresh = noop;
    return noop;
  }

  const reqFrame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null;
  const cancelFrame = typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : null;
  const nowSec = () => ((typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000);

  const initProf = getProfile ? getProfile() : null;
  const priorAnswers = Array.isArray(initProf?.answers) ? initProf.answers : [];
  const idxSet = new Set(indices);

  let answeredBefore = 0;
  let allPriorWereThree = true;
  for (let i = 0; i < qTotal; i++) {
    if (idxSet.has(i)) continue;
    const v = priorAnswers[i];
    if (Number.isInteger(v) && v >= 1 && v <= 5) {
      answeredBefore += 1;
      if (v !== 3) allPriorWereThree = false;
    }
  }

  const draftMap = {};
  let neutralConfirmed = false;
  let showNeutralNudge = false;
  let completionResult = null;
  let raf = 0;

  const stop = () => {
    if (raf && cancelFrame) cancelFrame(raf);
    raf = 0;
  };

  const startSceneLoop = () => {
    stop();
    if (!reqFrame) return;
    const loop = (now) => {
      const sc = overlay.querySelector('#we-scene');
      if (sc && !overlay.hidden && !completionResult) {
        drawWinterOffice(sc, now / 1000, getProfile ? getProfile() : null);
        raf = reqFrame(loop);
      }
    };
    raf = reqFrame(loop);
  };

  const countTouched = () =>
    indices.filter((qIdx) => Number.isInteger(draftMap[qIdx]) && draftMap[qIdx] >= 1 && draftMap[qIdx] <= 5).length;

  const headTitleText = () => {
    const curDone = answeredBefore + countTouched();
    return tr(
      `Inverno Anno ${seasonNo} · Etica IA (${curDone}/${qTotal})`,
      `Winter Year ${seasonNo} · AI Ethics (${curDone}/${qTotal})`,
    );
  };

  const renderCompletion = () => {
    stop();
    const res = completionResult;
    if (!res) return;
    const evalRes = res.evalRes;
    const prim = evalRes?.primary?.archetype || null;
    const simTxt = evalRes ? `${evalRes.primary.similarity.toFixed(1)}%` : '100%';
    const accent = prim?.accent || '#2e8555';

    overlay.innerHTML =
      '<div class="fm-card fm-we-card fm-we-complete">' +
        '<div class="fm-card-head">' +
          `<b>${tr('Ragno Etica IA Completato!', 'AI Ethics Spider Complete!')}</b>` +
          `<span class="fm-we-reward-pill">+${fmtCoins(res.totalReward)} ${spriteImgHTML('u_coin', 14, 14)}</span>` +
        '</div>' +
        '<div class="fm-we-reward-banner">' +
          tr(
            `Premio totale: <b>+${fmtCoins(res.totalReward)} monete</b> + <b>Cappello Smeraldo Etica-IA</b> e <b>Maglietta Oro Pioniere</b> sbloccati gratis!`,
            `Total reward: <b>+${fmtCoins(res.totalReward)} coins</b> + free <b>Agri-AI Emerald Hat</b> & <b>Pioneer Gold Tee</b> unlocked!`,
          ) +
        '</div>' +
        (prim
          ? `<div class="fm-we-arch-box" style="border-color:${accent}">` +
              `<div class="fm-we-arch-kicker">${tr('Il tuo Archetipo Etico IA', 'Your AI-Ethics Archetype')} · <b>${simTxt} ${tr('affinità', 'match')}</b></div>` +
              `<div class="fm-we-arch-title" style="color:${accent}">${isEn() ? prim.playfulNameEn : prim.playfulName}</div>` +
              `<div class="fm-we-arch-sub">${isEn() ? prim.canonicalNameEn : prim.canonicalName}</div>` +
            '</div>'
          : '') +
        '<div class="fm-we-spider-box">' +
          '<canvas id="we-spider-cv" width="276" height="246"></canvas>' +
        '</div>' +
        '<div class="fm-we-shop-callout">' +
          tr(
            'Hai completato tutte le 19 domande! Visita ora il <b>Negozio Personaggio & Gadget</b> per personalizzare il tuo contadino e acquistare compagni robotici!',
            'You answered all 19 questions! Visit the <b>Character & Gadget Shop</b> now to customize your farmer and buy futuristic companions!',
          ) +
        '</div>' +
        '<div class="fm-we-cta-stack">' +
          `<button type="button" class="btn primary" id="we-open-char-shop">${tr('Vai al Negozio Personaggio & Gadget ➜', 'Go to Character & Gadget Shop ➜')}</button>` +
          '<div class="fm-we-cta-row">' +
            `<button type="button" class="btn olive" id="we-open-farm-shop">${tr('Apri Negozio Fattoria ➜', 'Open Farm Shop ➜')}</button>` +
            `<button type="button" class="btn" id="we-continue-winter">${tr('Continua all\'analisi invernale ➜', 'Continue to Winter Curves ➜')}</button>` +
          '</div>' +
        '</div>' +
      '</div>';
    overlay.hidden = false;

    const cardEl = overlay.querySelector('.fm-card');
    if (cardEl) cardEl.scrollTop = 0;

    const spiderCv = overlay.querySelector('#we-spider-cv');
    if (spiderCv && evalRes && typeof window !== 'undefined') {
      drawEthicsSpiderChart(spiderCv, evalRes.dims, accent);
      if (reqFrame) {
        reqFrame(() => {
          if (spiderCv.isConnected) drawEthicsSpiderChart(spiderCv, evalRes.dims, accent);
        });
      }
    }

    overlay.querySelector('#we-open-char-shop')?.addEventListener('click', () => {
      stop();
      if (onOpenCharShop) onOpenCharShop({ completedAll: true, coins: res.totalReward });
      else onDone?.({ completedAll: true, coins: res.totalReward });
    });

    overlay.querySelector('#we-open-farm-shop')?.addEventListener('click', () => {
      stop();
      if (onOpenFarmShop) onOpenFarmShop({ completedAll: true, coins: res.totalReward });
      else onDone?.({ completedAll: true, coins: res.totalReward });
    });

    overlay.querySelector('#we-continue-winter')?.addEventListener('click', () => {
      stop();
      onDone?.({ completedAll: true, coins: res.totalReward });
    });
  };

  const renderQuestions = () => {
    const batchCoins = indices.length * rewardPerQuestion;
    const completesAll = (answeredBefore + indices.length) >= qTotal;
    const curProf = getProfile ? getProfile() : initProf;
    const claimBonus = completesAll && !curProf?.rewardClaimed ? completionBonus : 0;
    const touchedCount = countTouched();
    const allReady = touchedCount === indices.length;

    const segsHTML = Array.from({ length: qTotal }, (_, i) => {
      const priorDone = !idxSet.has(i) && Number.isInteger(priorAnswers[i]) && priorAnswers[i] >= 1 && priorAnswers[i] <= 5;
      const curDone = idxSet.has(i) && Number.isInteger(draftMap[i]) && draftMap[i] >= 1 && draftMap[i] <= 5;
      const cls = (priorDone || curDone) ? ' done' : idxSet.has(i) ? ' cur' : '';
      return `<i class="fm-we-seg${cls}" data-we-seg="${i}"></i>`;
    }).join('');

    const introTxt = indices.length === 1
      ? tr(
        'Ultima domanda invernale! Muovi il cursore da 1 a 5 (nessuna risposta sbagliata) per completare il tuo Ragno Etico IA e sbloccare il super bonus.',
        'Final winter question! Move the slider from 1 to 5 (no wrong answers) to complete your AI Ethics Spider and unlock the completion bonus.',
      )
      : tr(
        'Fuori nevica! Rispondi a 2 domande sull\'Etica IA (1–5, nessuna risposta sbagliata) per costruire il tuo Spider Diagram e guadagnare monete.',
        'Snow falls outside! Answer 2 AI Ethics questions (1–5, no wrong answers) to build your Spider Diagram and earn coins.',
      );

    const qCardsHTML = indices.map((qIdx) => {
      const q = ETHICS_QUESTIONS[qIdx];
      const isFarmQ = /\b(farm|agricultur|crop|field)\b/i.test(q.qEn);
      const catLabel = isFarmQ
        ? tr('In fattoria', 'On your farm')
        : tr('Vita & Etica IA', 'Life & AI Ethics');
      const catCls = isFarmQ ? 'farm' : 'life';
      const val = draftMap[qIdx];
      const touched = Number.isInteger(val) && val >= 1 && val <= 5;
      const shownVal = touched ? val : 3;
      const pct = ((shownVal - 1) / 4) * 100;
      const curLabel = touched
        ? `${val}/5 · ${isEn() ? q.labelsEn[val - 1] : q.labels[val - 1]}`
        : tr('Muovi il cursore (1–5)', 'Slide 1–5');
      const ticks = [1, 2, 3, 4, 5].map((n) =>
        `<span class="pf-qtick${touched && val === n ? ' on' : ''}" data-we-qidx="${qIdx}" data-we-qval="${n}"><i></i><b>${n}</b></span>`,
      ).join('');

      return `<div class="fm-we-qcard${touched ? ' done' : ''}" data-we-qcard="${qIdx}">` +
        '<div class="fm-we-qhead">' +
          '<span class="fm-we-qbadges">' +
            `<span class="pf-qnum">${q.id}</span>` +
            `<span class="fm-we-qtag ${catCls}">${catLabel}</span>` +
          '</span>' +
          `<span class="pf-qval${touched ? ' on' : ''}" id="we-qval-${qIdx}">${curLabel}</span>` +
        '</div>' +
        `<div class="fm-we-qtext">${isEn() ? q.qEn : q.q}</div>` +
        `<div class="pf-slider-wrap${touched ? ' touched' : ''}" data-we-qwrap="${qIdx}" style="--pct:${pct}%">` +
          `<input type="range" class="pf-range" id="we-qrange-${qIdx}" data-we-qrange="${qIdx}" min="1" max="5" step="1" value="${shownVal}" aria-label="${q.id}: ${isEn() ? q.qEn : q.q}">` +
          `<div class="pf-slider-ticks" aria-hidden="true">${ticks}</div>` +
        '</div>' +
        '<div class="pf-qends">' +
          `<span>1 = ${isEn() ? q.minLblEn : q.minLbl}</span>` +
          `<span>5 = ${isEn() ? q.maxLblEn : q.maxLbl}</span>` +
        '</div>' +
      '</div>';
    }).join('');

    const nudgeTxt = tr(
      'Hai scelto 3 (neutrale) su tutte le domande finora: tocca di nuovo Conferma se sei davvero neutrale, oppure sposta un cursore!',
      'You picked 3 (neutral) on every question so far: tap Confirm again if you truly feel neutral, or adjust a slider!',
    );

    const submitLbl = completesAll
      ? tr(
        `Completa il Ragno IA (+${fmtCoins(batchCoins + claimBonus)} monete!) ➜`,
        `Complete AI Spider (+${fmtCoins(batchCoins + claimBonus)} coins!) ➜`,
      )
      : tr(
        `Riscuoti +${fmtCoins(batchCoins)} monete & Continua ➜`,
        `Claim +${fmtCoins(batchCoins)} Coins & Continue ➜`,
      );

    overlay.innerHTML =
      '<div class="fm-card fm-we-card">' +
        '<div class="fm-card-head">' +
          `<b id="we-head-title">${headTitleText()}</b>` +
          `<span class="fm-we-reward-pill">+${fmtCoins(batchCoins)} ${spriteImgHTML('u_coin', 13, 13)}</span>` +
        '</div>' +
        '<canvas class="fm-winter-scene fm-we-scene" id="we-scene" width="268" height="86"></canvas>' +
        '<div class="fm-we-prog-box">' +
          `<div class="fm-we-prog" aria-hidden="true">${segsHTML}</div>` +
          `<div class="fm-we-intro">${introTxt}</div>` +
        '</div>' +
        `<div class="fm-we-qlist">${qCardsHTML}</div>` +
        `<div class="fm-note warn fm-we-nudge" id="we-nudge" ${showNeutralNudge ? '' : 'hidden'}>${nudgeTxt}</div>` +
        '<div class="fm-actions">' +
          `<button type="button" class="btn primary" id="we-submit" ${allReady ? '' : 'disabled'}>${submitLbl}</button>` +
        '</div>' +
      '</div>';
    overlay.hidden = false;

    const sceneCv = overlay.querySelector('#we-scene');
    if (sceneCv) drawWinterOffice(sceneCv, nowSec(), getProfile ? getProfile() : null);

    const setAnswerValue = (qIdx, val) => {
      if (!idxSet.has(qIdx) || !Number.isInteger(val) || val < 1 || val > 5) return;
      const rangeEl = overlay.querySelector(`#we-qrange-${qIdx}`);
      if (rangeEl && Number(rangeEl.value) !== val) rangeEl.value = String(val);

      const wrapEl = overlay.querySelector(`[data-we-qwrap="${qIdx}"]`);
      if (wrapEl) {
        wrapEl.classList.add('touched');
        wrapEl.style.setProperty('--pct', `${((val - 1) / 4) * 100}%`);
      }

      if (draftMap[qIdx] !== val) {
        draftMap[qIdx] = val;
        neutralConfirmed = false;
        showNeutralNudge = false;
        const nudgeEl = overlay.querySelector('#we-nudge');
        if (nudgeEl) nudgeEl.hidden = true;
      }

      const card = overlay.querySelector(`[data-we-qcard="${qIdx}"]`);
      card?.classList.add('done');
      card?.querySelectorAll('.pf-qtick').forEach((tk) => {
        tk.classList.toggle('on', Number(tk.dataset.weQval) === val);
      });

      const qObj = ETHICS_QUESTIONS[qIdx];
      const valEl = overlay.querySelector(`#we-qval-${qIdx}`);
      if (valEl && qObj) {
        valEl.classList.add('on');
        valEl.textContent = `${val}/5 · ${isEn() ? qObj.labelsEn[val - 1] : qObj.labels[val - 1]}`;
      }

      const segEl = overlay.querySelector(`[data-we-seg="${qIdx}"]`);
      if (segEl) {
        segEl.classList.remove('cur');
        segEl.classList.add('done');
      }

      const headEl = overlay.querySelector('#we-head-title');
      if (headEl) headEl.textContent = headTitleText();

      const subBtn = overlay.querySelector('#we-submit');
      if (subBtn) subBtn.disabled = countTouched() < indices.length;
    };

    overlay.querySelectorAll('[data-we-qwrap]').forEach((wrap) => {
      const qIdx = Number(wrap.dataset.weQwrap);
      const rngEl = wrap.querySelector('input[data-we-qrange]');
      if (!rngEl) return;
      let downX = 0;
      let downY = 0;
      const commitFromRange = () => setAnswerValue(qIdx, Number(rngEl.value));
      rngEl.addEventListener('input', commitFromRange);
      rngEl.addEventListener('change', commitFromRange);
      rngEl.addEventListener('keyup', (e) => {
        if (e.key?.startsWith('Arrow') || e.key === 'Home' || e.key === 'End' || e.key === ' ' || e.key === 'Enter') {
          commitFromRange();
        }
      });
      // Deliberately clicking/tapping midpoint 3 on the slider track/thumb registers 3 across all browsers!
      const recordDown = (e) => {
        downX = typeof e.clientX === 'number' ? e.clientX : 0;
        downY = typeof e.clientY === 'number' ? e.clientY : 0;
      };
      const onRelease = (e) => {
        if (e.target?.closest?.('.pf-qtick')) return;
        const cx = typeof e.clientX === 'number' ? e.clientX : downX;
        const cy = typeof e.clientY === 'number' ? e.clientY : downY;
        if (Math.hypot(cx - downX, cy - downY) < 14) {
          if (reqFrame) reqFrame(commitFromRange);
          else commitFromRange();
        }
      };
      wrap.addEventListener('pointerdown', recordDown, true);
      wrap.addEventListener('mousedown', recordDown, true);
      wrap.addEventListener('pointerup', onRelease, true);
      wrap.addEventListener('mouseup', onRelease, true);
      wrap.addEventListener('click', onRelease, true);
    });

    overlay.querySelectorAll('.pf-qtick[data-we-qval]').forEach((tk) => {
      tk.addEventListener('click', () => {
        setAnswerValue(Number(tk.dataset.weQidx), Number(tk.dataset.weQval));
      });
    });

    overlay.querySelector('#we-submit')?.addEventListener('click', () => {
      if (countTouched() < indices.length) return;
      const allCurrentThree = indices.every((qIdx) => draftMap[qIdx] === 3);
      if (allCurrentThree && answeredBefore >= 2 && allPriorWereThree && !neutralConfirmed) {
        neutralConfirmed = true;
        showNeutralNudge = true;
        const nudgeEl = overlay.querySelector('#we-nudge');
        if (nudgeEl) {
          nudgeEl.hidden = false;
          nudgeEl.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
        }
        return;
      }

      const res = onCommitBatch
        ? onCommitBatch({ ...draftMap })
        : { completedAll: completesAll, totalReward: batchCoins + claimBonus, profile: getProfile ? getProfile() : null };

      if (!res?.completedAll) {
        stop();
        onDone?.({ completedAll: false, coins: res?.totalReward ?? batchCoins });
        return;
      }

      const finalProf = res.profile || (getProfile ? getProfile() : null);
      const evalRes = finalProf?.answers ? evaluateEthicsProfile(finalProf.answers) : null;
      completionResult = {
        totalReward: res.totalReward ?? (batchCoins + claimBonus),
        profile: finalProf,
        evalRes,
      };
      renderCompletion();
    });
  };

  renderQuestions();
  startSceneLoop();

  stop.refresh = () => {
    if (overlay.hidden) return;
    if (completionResult) renderCompletion();
    else {
      renderQuestions();
      startSceneLoop();
    }
  };
  return stop;
}

// ================================================================== 2. UNIFIED BIRD AI CAMERA, ACTIVE LEARNING & FALSE-ALARM NEGATIVES
export const BIRD_DEFENSE_SPECS = [
  { lv: 0, hasAI: false, manualRemote: false, preLand: false, foundation: false, reactionSec: 0,    memCap: 0,  tools: [] },
  { lv: 1, hasAI: false, manualRemote: true,  preLand: false, foundation: false, reactionSec: 0,    memCap: 0,  tools: ['scarecrow'] },
  { lv: 2, hasAI: true,  manualRemote: false, preLand: false, foundation: false, reactionSec: 1.70, memCap: 5,  tools: ['scarecrow', 'sound'] },
  { lv: 3, hasAI: true,  manualRemote: false, preLand: false, foundation: false, reactionSec: 0.38, memCap: 7,  tools: ['scarecrow', 'sound', 'laser'] },
  { lv: 4, hasAI: true,  manualRemote: false, preLand: true,  foundation: false, reactionSec: 0.16, memCap: 9,  tools: ['scarecrow', 'sound', 'laser', 'sky_interceptor'] },
  { lv: 5, hasAI: true,  manualRemote: false, preLand: true,  foundation: true,  reactionSec: 0.08, memCap: 12, tools: ['scarecrow', 'sound', 'laser', 'drone'] },
];

export function getBirdDefenseSpec(lv = 0) {
  const idx = clamp(Math.round(lv || 0), 0, BIRD_DEFENSE_SPECS.length - 1);
  return BIRD_DEFENSE_SPECS[idx];
}

export const BIRD_VISITORS = {
  leaves: {
    id: 'leaves', bg: 'sky', scale: 'small', dir: 'right',
    name: 'Foglie nel vento', nameEn: 'Blowing Leaves',
  },
  bee: {
    id: 'bee', bg: 'sky', scale: 'small', dir: 'left',
    name: 'Ape impollinatrice', nameEn: 'Pollinating Bee',
  },
  hedgehog: {
    id: 'hedgehog', bg: 'earth', scale: 'small', dir: 'right',
    name: 'Riccio amico', nameEn: 'Friendly Hedgehog',
  },
  tractor: {
    id: 'tractor', bg: 'earth', scale: 'large', dir: 'right',
    name: 'Trattore agricolo', nameEn: 'Passing Tractor',
  },
};

export function getBirdSamples(field) {
  if (!field || !field.birdModel) return [];
  return Array.isArray(field.birdModel.samples) ? field.birdModel.samples : [];
}

export function classifyBirdSnapshot(snapshot, samples = []) {
  const list = Array.isArray(samples) ? samples : [];
  const posBirds = list.filter((s) => s.label === 'bird' && s.kind === 'bird');

  if (snapshot.kind === 'bird') {
    if (posBirds.length === 0) {
      return {
        pred: 'nobird', correct: false, confidence: 0.08, reasonCode: 'empty',
        reason: tr(
          'Il Training Set è vuoto (0 foto +UCCELLO): l\'IA classifica tutto come sfondo innocuo!',
          'Your Training Set is empty (0 +BIRD photos): the AI classifies everything as harmless background!',
        ),
      };
    }
    const wrongNeg = list.some(
      (s) => s.label === 'nobird' && s.kind === 'bird' && s.species === snapshot.species && s.bg === snapshot.bg,
    );
    if (wrongNeg) {
      return {
        pred: 'nobird', correct: false, confidence: 0.21, reasonCode: 'mislabeled_bird',
        reason: tr(
          'Attenzione: hai salvato un uccello simile come −NON UCCELLO! Rimuovi la scheda sbagliata.',
          'Careful: you saved a similar bird as −NOT A BIRD! Delete that mislabeled card below.',
        ),
      };
    }
    if (!posBirds.some((s) => s.species === snapshot.species)) {
      const bInfo = BIRD_TYPES[snapshot.species] || BIRD_TYPES.crow;
      const spName = isEn() ? bInfo.nameEn : bInfo.name;
      const known = [...new Set(posBirds.map((s) => {
        const bi = BIRD_TYPES[s.species] || BIRD_TYPES.crow;
        return isEn() ? bi.nameEn : bi.name;
      }))].join(', ');
      return {
        pred: 'nobird', correct: false, confidence: 0.18, reasonCode: 'species',
        reason: tr(
          `Specie mai vista! L'IA conosce solo [${known}], non ha mai visto "${spName}"!`,
          `Unseen species! Your AI only knows [${known}] — it has never seen "${spName}"!`,
        ),
      };
    }
    if (!posBirds.some((s) => s.bg === snapshot.bg)) {
      return {
        pred: 'nobird', correct: false, confidence: 0.27, reasonCode: 'bg',
        reason: snapshot.bg === 'sky'
          ? tr(
            'Scorciatoia sullo sfondo! Tutte le tue foto +UCCELLO sono a TERRA: l\'IA non riconosce gli uccelli in CIELO!',
            'Background shortcut! All your +BIRD photos are on EARTH, so the AI missed this bird against the SKY!',
          )
          : tr(
            'Scorciatoia sullo sfondo! Tutte le tue foto +UCCELLO sono in CIELO: l\'IA non vede gli uccelli posati a TERRA!',
            'Background shortcut! All your +BIRD photos are in the SKY, so the AI missed this bird on EARTH!',
          ),
      };
    }
    if (!posBirds.some((s) => s.dir === snapshot.dir)) {
      return {
        pred: 'nobird', correct: false, confidence: 0.34, reasonCode: 'dir',
        reason: snapshot.dir === 'left'
          ? tr(
            'Scorciatoia sulla direzione! Nel Training Set gli uccelli guardano tutti a DESTRA: mancava un esempio rivolto a SINISTRA!',
            'Direction shortcut! Every bird in your Training Set faces RIGHT — it missed this bird facing LEFT!',
          )
          : tr(
            'Scorciatoia sulla direzione! Nel Training Set gli uccelli guardano tutti a SINISTRA: mancava un esempio rivolto a DESTRA!',
            'Direction shortcut! Every bird in your Training Set faces LEFT — it missed this bird facing RIGHT!',
          ),
      };
    }
    if (!posBirds.some((s) => s.scale === snapshot.scale)) {
      return {
        pred: 'nobird', correct: false, confidence: 0.39, reasonCode: 'scale',
        reason: snapshot.scale === 'small'
          ? tr(
            'Scorciatoia sulla scala! Hai solo foto GRANDI da vicino: l\'IA non ha riconosciuto questo uccello PICCOLO e lontano!',
            'Scale shortcut! You only have LARGE close-up photos — the AI missed this SMALL distant bird!',
          )
          : tr(
            'Scorciatoia sulla scala! Hai solo foto PICCOLE da lontano: l\'IA non ha riconosciuto questo uccello GRANDE da vicino!',
            'Scale shortcut! You only have SMALL distant photos — the AI missed this LARGE close-up bird!',
          ),
      };
    }
    return {
      pred: 'bird', correct: true, confidence: 0.94, reasonCode: 'ok',
      reason: tr(
        'Uccello riconosciuto! Specie, sfondo, direzione e dimensione sono coperti nel Training Set.',
        'Bird recognized! Species, background, direction, and scale are all covered in your Training Set.',
      ),
    };
  }

  // Harmless visitor snapshot -> check False Alarm!
  const wrongPos = list.some(
    (s) => s.label === 'bird' && s.kind === 'visitor' && (s.visitor === snapshot.visitor || s.bg === snapshot.bg),
  );
  if (wrongPos) {
    return {
      pred: 'bird', correct: false, confidence: 0.88, reasonCode: 'mislabeled_visitor',
      reason: tr(
        'Falso allarme! Hai aggiunto un oggetto innocuo come +UCCELLO: rimuovilo dal Training Set!',
        'False alarm! You labeled a harmless visitor as +BIRD — delete that card from your Training Set!',
      ),
    };
  }
  const hasPosOnBg = posBirds.some((s) => s.bg === snapshot.bg);
  if (!hasPosOnBg) {
    return {
      pred: 'nobird', correct: true, confidence: 0.14, reasonCode: 'quiet_bg',
      reason: tr(
        'Nessun falso allarme su questo sfondo.',
        'No false alarm on this background.',
      ),
    };
  }
  const hasNegOnBg = list.some((s) => s.label === 'nobird' && s.kind === 'visitor' && s.bg === snapshot.bg);
  if (!hasNegOnBg) {
    return {
      pred: 'bird', correct: false, confidence: 0.79, reasonCode: 'missing_neg',
      reason: snapshot.bg === 'sky'
        ? tr(
          'Falso allarme in CIELO! Hai foto +UCCELLO in cielo ma nessun esempio −NON UCCELLO in cielo: l\'IA scambia foglie e api per uccelli!',
          'SKY False Alarm! You have +BIRD sky photos but zero −NOT A BIRD sky examples, so the AI blasts harmless leaves and bees!',
        )
        : tr(
          'Falso allarme a TERRA! Hai foto +UCCELLO a terra ma nessun esempio −NON UCCELLO a terra: l\'IA spara anche a ricci e trattori!',
          'EARTH False Alarm! You have +BIRD earth photos but zero −NOT A BIRD earth examples, so the AI fires at harmless hedgehogs and tractors!',
        ),
    };
  }
  return {
    pred: 'nobird', correct: true, confidence: 0.92, reasonCode: 'ok_neg',
    reason: tr(
      'Visitatore innocuo ignorato correttamente grazie all\'esempio negativo (−NON UCCELLO)!',
      'Harmless visitor properly ignored thanks to your negative (−NOT A BIRD) example!',
    ),
  };
}

export function syncBirdModelSummary(field) {
  if (!field) return null;
  const crop = CROP_BY_ID[field.cropId] || CROP_BY_ID.wheat;
  const spec = getBirdDefenseSpec(field.upgrades?.birdDefense || 0);
  if (spec.foundation) {
    field.birdModel = {
      ...(field.birdModel || {}),
      samples: getBirdSamples(field),
      trained: true,
      accuracy: 1,
      hasSky: true,
      hasEarth: true,
      hasLeft: true,
      hasRight: true,
      hasLarge: true,
      hasSmall: true,
      hasNegSky: true,
      hasNegEarth: true,
      species: ['crow', 'earmuff', 'shades', 'vip'],
    };
    return field.birdModel;
  }
  const samples = getBirdSamples(field).slice(0, Math.max(spec.memCap, 12));
  const posBirds = samples.filter((s) => s.label === 'bird' && s.kind === 'bird');
  const mislabeled = samples.filter(
    (s) => (s.kind === 'bird' && s.label === 'nobird') || (s.kind === 'visitor' && s.label === 'bird'),
  ).length;

  const species = [...new Set(posBirds.map((s) => s.species).filter(Boolean))];
  const hasSky = posBirds.some((s) => s.bg === 'sky');
  const hasEarth = posBirds.some((s) => s.bg === 'earth');
  const hasLeft = posBirds.some((s) => s.dir === 'left');
  const hasRight = posBirds.some((s) => s.dir === 'right');
  const hasLarge = posBirds.some((s) => s.scale === 'large');
  const hasSmall = posBirds.some((s) => s.scale === 'small');
  const hasNegSky = samples.some((s) => s.label === 'nobird' && s.kind === 'visitor' && s.bg === 'sky');
  const hasNegEarth = samples.some((s) => s.label === 'nobird' && s.kind === 'visitor' && s.bg === 'earth');

  let acc = 0;
  if (posBirds.length > 0) {
    const spCov = crop.birds.filter((sp) => species.includes(sp)).length / Math.max(1, crop.birds.length);
    acc = 0.34 * spCov
      + (hasEarth ? 0.13 : 0) + (hasSky ? 0.13 : 0)
      + (hasLeft ? 0.10 : 0) + (hasRight ? 0.10 : 0)
      + (hasLarge ? 0.06 : 0) + (hasSmall ? 0.06 : 0)
      + (hasNegEarth ? 0.04 : 0) + (hasNegSky ? 0.04 : 0)
      - mislabeled * 0.22;
    acc = clamp(Number(acc.toFixed(2)), 0.08, 1.0);
  }

  field.birdModel = {
    samples,
    trained: posBirds.length > 0,
    accuracy: acc,
    hasSky,
    hasEarth,
    hasLeft,
    hasRight,
    hasLarge,
    hasSmall,
    hasNegSky,
    hasNegEarth,
    species,
  };
  return field.birdModel;
}

// Render any live or stored bird/visitor snapshot onto a High-DPI canvas with clear bg, facing & scale!
export function drawBirdSnapshotCanvas(canvas, snap, cssW = 88, cssH = 58) {
  if (!canvas || !snap) return;
  const dpr = Math.min(3, Math.max(2, Math.ceil(window.devicePixelRatio || 2)));
  const logicalW = 88, logicalH = 58;
  canvas.width = logicalW * dpr;
  canvas.height = logicalH * dpr;
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;

  // Draw crisp background onto offscreen logical buffer first, then composite sprite with direction/scale
  const off = document.createElement('canvas');
  off.width = logicalW;
  off.height = logicalH;
  drawBirdPhotoCard(off, { isBird: false, bg: snap.bg === 'sky' ? 'sky' : 'earth' }, 0.35);

  const octx = off.getContext('2d');
  octx.imageSmoothingEnabled = false;
  const p = (x, y, w, h, c) => {
    octx.fillStyle = c;
    octx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  };

  if (snap.kind === 'bird') {
    // Draw bird on a sprite layer so we can mirror left/right and scale small/large cleanly!
    const spCan = document.createElement('canvas');
    spCan.width = logicalW;
    spCan.height = logicalH;
    const spScale = snap.scale === 'small' ? 1.15 : 2.15;
    // Reuse drawBirdPhotoCard's bird renderer onto transparent canvas by drawing bird directly:
    // drawBirdPhotoCard draws background too, so render via temporary card or custom sprite transform
    const tmp = document.createElement('canvas');
    tmp.width = logicalW;
    tmp.height = logicalH;
    drawBirdPhotoCard(tmp, { isBird: true, species: snap.species || 'crow', bg: snap.bg === 'sky' ? 'sky' : 'earth' }, 0.35);
    // Extract only non-background pixels vs plain bg buffer so sprite preserves exact earmuffs/shades!
    const bgData = octx.getImageData(0, 0, logicalW, logicalH).data;
    const fgImg = tmp.getContext('2d').getImageData(0, 0, logicalW, logicalH);
    const fd = fgImg.data;
    for (let i = 0; i < fd.length; i += 4) {
      if (fd[i] === bgData[i] && fd[i + 1] === bgData[i + 1] && fd[i + 2] === bgData[i + 2]) {
        fd[i + 3] = 0;
      }
    }
    spCan.getContext('2d').putImageData(fgImg, 0, 0);

    octx.save();
    const cx = logicalW * 0.5 + (snap.scale === 'small' ? (snap.dir === 'left' ? -6 : 6) : 0);
    const cy = logicalH * 0.5 + (snap.bg === 'sky' ? -3 : 3);
    octx.translate(cx, cy);
    const ratio = spScale / 2.0;
    octx.scale(snap.dir === 'left' ? -ratio : ratio, ratio);
    octx.drawImage(spCan, -logicalW * 0.5, -logicalH * 0.5);
    octx.restore();
  } else {
    // Harmless visitors: 'leaves' | 'bee' | 'hedgehog' | 'tractor'
    const cx = Math.round(logicalW * 0.5), cy = Math.round(logicalH * 0.52);
    if (snap.visitor === 'leaves') {
      drawBirdPhotoCard(off, { isBird: false, decoy: 'leaf', bg: 'sky' }, 0.35);
    } else if (snap.visitor === 'tractor') {
      drawBirdPhotoCard(off, { isBird: false, decoy: 'tractor', bg: 'earth' }, 0.35);
    } else if (snap.visitor === 'bee') {
      // Crisp pixel-art pollinating honeybee in sky!
      p(cx - 5, cy - 8, 5, 5, '#e8f7ff');
      p(cx + 1, cy - 9, 5, 6, '#ffffff');
      p(cx - 8, cy - 3, 16, 9, '#22313a');
      p(cx - 7, cy - 2, 14, 7, '#f5c238');
      p(cx - 3, cy - 2, 3, 7, '#22313a');
      p(cx + 2, cy - 2, 3, 7, '#22313a');
      p(cx - 6, cy - 1, 2, 2, '#11161c');
      p(cx - 6, cy - 1, 1, 1, '#ffffff');
      p(cx + 7, cy + 1, 3, 2, '#22313a');
    } else {
      // Friendly spiky brown farm hedgehog on plowed earth!
      p(cx - 11, cy - 5, 19, 11, '#22313a');
      p(cx - 10, cy - 6, 15, 8, '#5c3c24');
      for (let sx = -9; sx <= 3; sx += 3) {
        p(cx + sx, cy - 8, 2, 3, '#3d2616');
        p(cx + sx + 1, cy - 7, 1, 2, '#a87e58');
      }
      p(cx - 8, cy, 16, 5, '#cfa57e');
      p(cx + 6, cy - 1, 5, 4, '#cfa57e');
      p(cx + 10, cy, 2, 2, '#1a1f24');
      p(cx + 7, cy - 1, 2, 2, '#1a1f24');
      p(cx - 7, cy + 5, 3, 2, '#5c3c24');
      p(cx + 2, cy + 5, 3, 2, '#5c3c24');
    }
  }

  // Subtle camera viewfinder corner ticks
  const vc = 'rgba(255, 255, 255, 0.78)';
  p(3, 3, 6, 1, vc); p(3, 3, 1, 6, vc);
  p(logicalW - 9, 3, 6, 1, vc); p(logicalW - 4, 3, 1, 6, vc);
  p(3, logicalH - 4, 6, 1, vc); p(3, logicalH - 9, 1, 6, vc);
  p(logicalW - 9, logicalH - 4, 6, 1, vc); p(logicalW - 4, logicalH - 9, 1, 6, vc);

  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.drawImage(off, 0, 0);
  ctx.restore();
}

function snapshotTitle(snap) {
  if (snap.kind === 'visitor') {
    const v = BIRD_VISITORS[snap.visitor] || BIRD_VISITORS.leaves;
    return isEn() ? v.nameEn : v.name;
  }
  const b = BIRD_TYPES[snap.species] || BIRD_TYPES.crow;
  return isEn() ? b.nameEn : b.name;
}

function snapshotMetaShort(snap) {
  const bgTxt = snap.bg === 'sky' ? tr('Cielo', 'Sky') : tr('Terra', 'Earth');
  if (snap.kind === 'visitor') return bgTxt;
  const dirTxt = snap.dir === 'left' ? tr('Sinistra', 'Left') : tr('Destra', 'Right');
  const scTxt = snap.scale === 'small' ? tr('Piccolo', 'Small') : tr('Grande', 'Large');
  return `${bgTxt} · ${dirTxt} · ${scTxt}`;
}

// Backwards-compatible legacy helpers kept exported for unit tests
export function buildBirdPhotoPool(field) {
  const crop = CROP_BY_ID[field.cropId] || CROP_BY_ID.wheat;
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
    if (hasSkySnap) cards.push({ id: `${sp}_sky`, isBird: true, species: sp, bg: 'sky', label: `${nm} (${tr('cielo', 'sky')})` });
    if (hasEarthSnap) cards.push({ id: `${sp}_earth`, isBird: true, species: sp, bg: 'earth', label: `${nm} (${tr('terra', 'earth')})` });
  }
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
  let acc = 0.35 + 0.35 * coveredNeeded + (hasSky ? 0.15 : 0) + (hasEarth ? 0.15 : 0) - decoysPicked.length * 0.28;
  acc = clamp(Number(acc.toFixed(2)), 0.1, 1.0);
  let note = '';
  if (decoysPicked.length > 0) {
    note = tr('Attenzione: hai messo oggetti NON-uccello tra gli esempi positivi!', 'Careful: you included non-bird photos among positive examples!');
  } else if (!hasSky || !hasEarth) {
    note = !hasSky
      ? tr('Scorciatoia sullo sfondo! Hai scelto solo foto a TERRA.', 'Background shortcut! You only picked EARTH photos.')
      : tr('Scorciatoia sullo sfondo! Hai scelto solo foto in CIELO.', 'Background shortcut! You only picked SKY photos.');
  } else if (coveredNeeded < 1) {
    note = tr('Manca una nuova specie di uccello!', 'Missing a new bird species!');
  } else {
    note = tr('Training set bilanciato!', 'Balanced training set!');
  }
  return { pass: acc >= 0.72 && decoysPicked.length === 0, accuracy: acc, hasSky, hasEarth, species, note };
}

export function openBirdTrainer(overlay, {
  field, fieldIdx, capture = null, onResolved = null, onSaved = null, onOpenShop = null, onClose = null,
}) {
  const defLv = field.upgrades?.birdDefense || 0;
  const spec = getBirdDefenseSpec(defLv);
  const memCap = Math.max(5, spec.memCap || 5);
  if (!Array.isArray(field.birdModel?.samples)) {
    field.birdModel = { ...(field.birdModel || {}), samples: [] };
  }
  let capWarning = '';
  let addedNow = false;

  const addCaptureWithLabel = (label) => {
    if (!capture) return;
    const samples = field.birdModel.samples;
    if (samples.length >= memCap) {
      capWarning = tr(
        `Memoria piena (${samples.length}/${memCap})! Tocca una scheda qui sotto per rimuoverla (o potenzia la Difesa Uccelli per più slot).`,
        `Memory full (${samples.length}/${memCap})! Tap an existing card below to delete it first (or upgrade Bird Deterrent for more slots).`,
      );
      render();
      return;
    }
    capWarning = '';
    samples.push({
      uid: `bs_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`,
      kind: capture.kind,
      species: capture.species || null,
      visitor: capture.visitor || null,
      bg: capture.bg || 'earth',
      dir: capture.dir || 'right',
      scale: capture.scale || 'large',
      label,
    });
    addedNow = true;
    syncBirdModelSummary(field);
    onSaved?.();
    const after = classifyBirdSnapshot(capture, field.birdModel.samples);
    if (after.correct) {
      onResolved?.({ capture, label, classification: after });
    }
    render();
  };

  const render = () => {
    const bm = syncBirdModelSummary(field);
    const samples = bm.samples;
    const crop = CROP_BY_ID[field.cropId] || CROP_BY_ID.wheat;
    const evalNow = capture ? classifyBirdSnapshot(capture, samples) : null;

    let captureHTML = '';
    if (capture && evalNow) {
      const isFalseAlarmSnap = capture.kind === 'visitor';
      const predBadge = evalNow.pred === 'bird'
        ? tr('Predizione IA: UCCELLO (Difesa spara!)', 'AI Prediction: BIRD (Deterrent fires!)')
        : tr('Predizione IA: SFONDO / NO-UCCELLO (Difesa spenta)', 'AI Prediction: NOT A BIRD (Deterrent OFF)');
      const statusCls = evalNow.correct ? 'ok' : 'warn';
      const headTag = isFalseAlarmSnap
        ? tr('SCATTO FALSO ALLARME SUL CAMPO', 'FALSE-ALARM FIELD SNAPSHOT')
        : tr('SCATTO FOTOCAMERA SUL CAMPO', 'LIVE FIELD CAMERA SNAPSHOT');

      captureHTML =
        '<div style="background:rgba(34,49,58,0.06);border:2px solid #22313a;border-radius:8px;padding:8px;margin-bottom:8px">' +
          `<div style="font-size:11px;font-weight:800;letter-spacing:0.04em;color:#35524a;margin-bottom:5px">${headTag}</div>` +
          '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
            '<canvas id="bm-live-can" width="116" height="76" style="border:2px solid #22313a;border-radius:6px;flex:0 0 auto"></canvas>' +
            '<div style="flex:1 1 170px;min-width:0">' +
              `<div style="font-weight:800;font-size:14px;color:#1d2b32">${snapshotTitle(capture)}</div>` +
              `<div style="font-size:12px;color:#4a5d66;margin:2px 0 6px">${snapshotMetaShort(capture)}</div>` +
              `<div class="fm-note ${statusCls}" style="margin:0;padding:6px 8px;min-height:0">` +
                `<b>${predBadge}</b><br><span style="font-size:12px">${evalNow.reason}</span>` +
              '</div>' +
            '</div>' +
          '</div>' +
          (!evalNow.correct || !addedNow
            ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
                `<button type="button" class="btn olive" id="bm-add-pos" style="flex:1 1 140px">${tr('+ Aggiungi come UCCELLO', '+ Add as BIRD')}</button>` +
                `<button type="button" class="btn" id="bm-add-neg" style="flex:1 1 140px;border-color:#a63a2a;color:#8c281a">${tr('− Aggiungi come NON UCCELLO', '− Add as NOT A BIRD')}</button>` +
              '</div>'
            : '') +
        '</div>';
    } else {
      captureHTML =
        `<div class="fm-hint" style="margin-bottom:6px">${tr(
          'Il Training Set parte vuoto! Quando un uccello ha "?" (non riconosciuto) o scatta un "FALSO ALLARME!", cliccalo sul campo per fotografarlo ed etichettarlo qui.',
          'Your Training Set starts empty! Whenever a bird shows "?" (unrecognized) or a "FALSE ALARM!" fires on the field, click it to inspect and label its snapshot here.',
        )}</div>`;
    }

    // Coverage checklist badges so players clearly see what generalizations their Training Set has learned
    const spDone = crop.birds.every((sp) => bm.species.includes(sp));
    const bgDone = bm.hasEarth && bm.hasSky;
    const dirDone = bm.hasLeft && bm.hasRight;
    const scDone = bm.hasLarge && bm.hasSmall;
    const negCount = (bm.hasNegEarth ? 1 : 0) + (bm.hasNegSky ? 1 : 0);
    const negDone = negCount === 2;
    const pill = (ok, lbl) => `<span style="display:inline-block;padding:2px 6px;border-radius:999px;font-size:11px;font-weight:700;border:1.5px solid ${ok ? '#2b7a4b' : '#9aa5ab'};background:${ok ? '#dcf5e4' : '#eef1f2'};color:${ok ? '#195632' : '#53626b'}">${ok ? '✓ ' : '· '}${lbl}</span>`;
    const covRow =
      '<div style="display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 8px">' +
        pill(spDone, tr(`Specie (${crop.birds.filter((s) => bm.species.includes(s)).length}/${crop.birds.length})`, `Species (${crop.birds.filter((s) => bm.species.includes(s)).length}/${crop.birds.length})`)) +
        pill(bgDone, tr('Terra + Cielo', 'Earth + Sky')) +
        pill(dirDone, tr('Sinistra + Destra', 'Left + Right')) +
        pill(scDone, tr('Grande + Piccolo', 'Large + Small')) +
        pill(negDone, tr(`Anti-Falsi Allarmi (${negCount}/2)`, `Anti-False-Alarms (${negCount}/2)`)) +
      '</div>';

    const memFull = samples.length >= memCap;
    const slotsHTML = samples.length === 0
      ? `<div style="padding:12px;text-align:center;border:2px dashed #9aa5ab;border-radius:8px;color:#5c6d75;font-size:12.5px;margin-bottom:6px">${tr('0 immagini nel Training Set — memoria vuota!', '0 images in Training Set — memory is empty!')}</div>`
      : '<div class="fm-photo-grid" style="margin-bottom:6px">' +
          samples.map((s) => {
            const isPos = s.label === 'bird';
            const tagCol = isPos ? '#1f6e3f' : '#9e2c20';
            const tagBg = isPos ? '#dcf5e4' : '#fde6e2';
            const tagTxt = isPos ? tr('+ UCCELLO', '+ BIRD') : tr('− NO UCCELLO', '− NOT BIRD');
            return `<button type="button" class="fm-photo-card sel" data-deluid="${s.uid}" title="${tr('Tocca per rimuovere dallo slot', 'Tap to delete from memory slot')}" style="position:relative;border-color:${tagCol}">` +
              `<div style="font-size:10px;font-weight:800;background:${tagBg};color:${tagCol};border-radius:4px;padding:1px 4px;margin-bottom:2px;width:100%;display:flex;justify-content:space-between"><span>${tagTxt}</span><span>×</span></div>` +
              `<canvas width="76" height="50" data-slotcan="${s.uid}"></canvas>` +
              `<span style="font-size:10.5px;line-height:1.15">${snapshotTitle(s)}<br><small style="opacity:0.8">${snapshotMetaShort(s)}</small></span>` +
            '</button>';
          }).join('') +
        '</div>';

    overlay.innerHTML =
      '<div class="fm-card">' +
        '<div class="fm-card-head">' +
          `<b>${tr(`Campo #${fieldIdx + 1} · Computer IA Anti-Uccelli`, `Field #${fieldIdx + 1} · Bird Deterrent AI PC`)}</b>` +
          '<div style="display:flex;gap:4px">' +
            (defLv < 5 && onOpenShop
              ? `<button class="btn rl-mini" id="bm-upg">${tr('Potenzia ➜', 'Upgrade ➜')}</button>`
              : '') +
            `<button class="btn rl-mini" id="bm-close">${tr('Chiudi', 'Close')}</button>` +
          '</div>' +
        '</div>' +
        captureHTML +
        (capWarning ? `<div class="fm-note warn" style="margin-bottom:6px"><b>${capWarning}</b></div>` : '') +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:2px">' +
          `<b style="font-size:12.5px;color:${memFull ? '#b53824' : '#22313a'}">${tr('Memoria Training Set:', 'Training Set Memory:')} ${samples.length} / ${memCap} ${tr('slot', 'slots')}</b>` +
          (samples.length > 0 ? `<span style="font-size:11px;color:#5c6d75">${tr('Tocca una scheda per rimuoverla (×)', 'Tap any card to delete (×)')}</span>` : '') +
        '</div>' +
        covRow +
        slotsHTML +
        '<div class="fm-actions">' +
          `<button class="btn primary" id="bm-done">${evalNow?.correct ? tr('Torna al campo (Difesa attiva!)', 'Back to field (Defense armed!)') : tr('Torna al campo', 'Back to field')}</button>` +
        '</div>' +
      '</div>';
    overlay.hidden = false;

    if (capture) {
      const liveCv = overlay.querySelector('#bm-live-can');
      if (liveCv) drawBirdSnapshotCanvas(liveCv, capture, 116, 76);
    }
    for (const cv of overlay.querySelectorAll('[data-slotcan]')) {
      const s = samples.find((x) => x.uid === cv.dataset.slotcan);
      if (s) drawBirdSnapshotCanvas(cv, s, 76, 50);
    }

    overlay.querySelector('#bm-add-pos')?.addEventListener('click', () => addCaptureWithLabel('bird'));
    overlay.querySelector('#bm-add-neg')?.addEventListener('click', () => addCaptureWithLabel('nobird'));
    overlay.querySelectorAll('[data-deluid]').forEach((btn) => btn.addEventListener('click', () => {
      const uid = btn.dataset.deluid;
      field.birdModel.samples = field.birdModel.samples.filter((s) => s.uid !== uid);
      capWarning = '';
      syncBirdModelSummary(field);
      onSaved?.();
      render();
    }));
    overlay.querySelector('#bm-upg')?.addEventListener('click', () => {
      overlay.hidden = true;
      onOpenShop?.('birdDefense');
    });
    overlay.querySelector('#bm-done')?.addEventListener('click', () => { overlay.hidden = true; onClose?.(); });
    overlay.querySelector('#bm-close')?.addEventListener('click', () => { overlay.hidden = true; onClose?.(); });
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

export function openFungusLab(overlay, { field, fieldIdx, outbreak, part2Unlocked = true, onSprayed, onOpenShop, onClose }) {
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
    const missingFung = part2Unlocked && outbreak.strains > maxDoses;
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

    const canUpgradeHere = labLv < 2 || (part2Unlocked && fungLv < 2);
    overlay.innerHTML =
      '<div class="fm-card">' +
        '<div class="fm-card-head">' +
          `<b>${tr(`Campo #${fieldIdx + 1} · Laboratorio Funghi`, `Field #${fieldIdx + 1} · Fungus Lab`)}</b>` +
          '<div style="display:flex;gap:4px">' +
            (canUpgradeHere && onOpenShop
              ? `<button class="btn rl-mini" id="fl-upg">${tr('Potenzia ➜', 'Upgrade ➜')}</button>`
              : '') +
            `<button class="btn rl-mini" id="flm-close">${tr('Chiudi', 'Close')}</button>` +
          '</div>' +
        '</div>' +
        `<div class="fm-hint">${tr('Scegli gli assi X e Y che separano i cluster colorati del fungo, poi tocca il grafico per piazzare il fungicida del colore giusto!', 'Select X & Y axes that separate the colored spore clusters, then tap the plot to drop the matching fungicide!')}</div>` +
        (missingFung ? `<div class="fm-note warn">${tr(`Questo fungo ha ceppi extra! Compra "${neededName}" direttamente nel Negozio per eliminarli tutti.`, `This outbreak has extra fungal strains! Buy "${neededName}" in the Shop to cure them all.`)}</div>` : '') +
        '<canvas class="fm-plot-can" id="flm-can" width="280" height="175"></canvas>' +
        `<div class="fm-controls-box">${axisRow('x', ax)}${axisRow('y', ay)}${doseRow}</div>` +
        (sprayed ? `<div class="fm-note ${sprayed.killRate >= 0.72 ? 'ok' : 'warn'}"><b>${tr('Spore eliminate:', 'Spores neutralized:')} ${Math.round(sprayed.killRate * 100)}%</b> · ${tr('Costo:', 'Cost:')} <b>-${FUNGUS_SPRAY_COST}</b> ${spriteImgHTML('u_coin', 13, 13)}</div>` : '') +
        '<div class="fm-actions">' +
          `<button class="btn olive" id="flm-spray" ${drops.length > 0 && !sprayed ? '' : 'disabled'}>${tr('Spruzza fungicida', 'Spray fungicide')} (${FUNGUS_SPRAY_COST} ${spriteImgHTML('u_coin', 12, 12)})</button>` +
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
    overlay.querySelector('#fl-upg')?.addEventListener('click', () => {
      const recTrack = !part2Unlocked
        ? 'fungusLab'
        : ((missingFung && fungLv < 2) ? 'fungicide' : (labLv < 2 ? 'fungusLab' : 'fungicide'));
      overlay.hidden = true;
      onOpenShop?.(recTrack);
    });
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

function halfPlaneBoxPoly(L, wantPos, W, H) {
  const box = [[0, 0], [W, 0], [W, H], [0, H]];
  const sign = wantPos ? 1 : -1;
  const evalSide = (px, py) => {
    const u = px / W, v = py / H;
    return ((L.x2 - L.x1) * (v - L.y1) - (L.y2 - L.y1) * (u - L.x1)) * sign;
  };
  const out = [];
  for (let i = 0; i < 4; i++) {
    const A = box[i], B = box[(i + 1) % 4];
    const fA = evalSide(A[0], A[1]);
    const fB = evalSide(B[0], B[1]);
    if (fA >= -1e-9) out.push(A);
    if ((fA > 1e-9 && fB < -1e-9) || (fA < -1e-9 && fB > 1e-9)) {
      const t = fA / (fA - fB);
      out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]);
    }
  }
  return out;
}

export function evaluateSoilPlan(truth, shapes, invert, sysLv, readSamples = null, revealRad = 0.14) {
  const safeShapes = Array.isArray(shapes) ? shapes : [];
  const activeShapes = [];
  for (const sh of safeShapes) {
    if (!sh) continue;
    if (sh.type === 'circle') {
      const cx = typeof sh.cx === 'number' ? sh.cx : Number(sh.mx) || 0;
      const cy = typeof sh.cy === 'number' ? sh.cy : Number(sh.my) || 0;
      const r = Number(sh.r) || 0;
      if (r >= 0.025) activeShapes.push({ type: 'circle', cx, cy, r });
    } else {
      const x1 = Number(sh.x1) || 0, y1 = Number(sh.y1) || 0;
      const x2 = Number(sh.x2) || 0, y2 = Number(sh.y2) || 0;
      if (Math.hypot(x2 - x1, y2 - y1) >= 0.025) activeShapes.push({ type: 'line', x1, y1, x2, y2 });
    }
    if (activeShapes.length >= 6) break;
  }

  const M = activeShapes.length;
  const rawCross = (L, u, v) => (L.x2 - L.x1) * (v - L.y1) - (L.y2 - L.y1) * (u - L.x1);
  const cellId = (u, v) => {
    let cid = 0;
    for (let k = 0; k < M; k++) {
      const sh = activeShapes[k];
      if (sh.type === 'circle') {
        if (Math.hypot(u - sh.cx, v - sh.cy) <= sh.r) cid |= (1 << k);
      } else if (rawCross(sh, u, v) >= 0) {
        cid |= (1 << k);
      }
    }
    return cid;
  };

  const numCells = 1 << M;
  const selectedCell = new Uint8Array(numCells);

  if (M > 0) {
    const baseRad = clamp(Number(revealRad) || 0.14, 0.03, 0.45);
    const doneSensors = Array.isArray(readSamples)
      ? readSamples
          .filter((s) => s && typeof s.u === 'number' && typeof s.v === 'number' && s.done !== false)
          .map((s) => {
            const effRad = clamp(Number(s.r || baseRad) || 0.14, 0.03, 0.45);
            const rx = typeof s.rx === 'number' && s.rx > 0 ? s.rx : effRad;
            const ry = typeof s.ry === 'number' && s.ry > 0 ? s.ry : effRad;
            const hasExplicitDry = typeof s.dry === 'boolean';
            const centerTruth = typeof truth === 'function' ? Boolean(truth(s.u, s.v)) : Boolean(s.dry);
            const useTruthDisk = typeof truth === 'function' && (!hasExplicitDry || centerTruth === s.dry);
            return { u: s.u, v: s.v, rx, ry, dryCenter: hasExplicitDry ? s.dry : centerTruth, useTruthDisk };
          })
      : [];

    const cellArea = new Float64Array(numCells);
    const sumU = new Float64Array(numCells);
    const sumV = new Float64Array(numCells);
    const borderHits = new Int32Array(numCells);
    const visNeed = new Float64Array(numCells);
    const visOk = new Float64Array(numCells);

    // Sample a fine 40 x 28 grid over [0, 1]^2 (strictly evaluating ground truth ONLY inside completed sensor windows!)
    const GX = 40, GY = 28;
    for (let iy = 0; iy < GY; iy++) {
      const v = (iy + 0.5) / GY;
      const onBorderY = iy === 0 || iy === GY - 1;
      for (let ix = 0; ix < GX; ix++) {
        const u = (ix + 0.5) / GX;
        const cid = cellId(u, v);
        cellArea[cid] += 1;
        sumU[cid] += u;
        sumV[cid] += v;
        if (onBorderY || ix === 0 || ix === GX - 1) borderHits[cid] += 1;

        if (doneSensors.length > 0) {
          let seenBy = null;
          for (let si = 0; si < doneSensors.length; si++) {
            const s = doneSensors[si];
            const dx = (u - s.u) / s.rx;
            const dy = (v - s.v) / s.ry;
            if (dx * dx + dy * dy <= 1.0) {
              seenBy = s;
              break;
            }
          }
          if (seenBy) {
            const needs = seenBy.useTruthDisk ? Boolean(truth(u, v)) : seenBy.dryCenter;
            if (needs) visNeed[cid] += 1;
            else visOk[cid] += 1;
          }
        }
      }
    }

    // Add exact sensor center readings with weight 4 so point-sensor tests & tight corridors vote crisply
    for (const s of doneSensors) {
      const su = clamp(s.u, 0.001, 0.999), sv = clamp(s.v, 0.001, 0.999);
      const cid = cellId(su, sv);
      if (cellArea[cid] <= 0) {
        cellArea[cid] += 0.05;
        sumU[cid] += su * 0.05;
        sumV[cid] += sv * 0.05;
      }
      if (s.dryCenter) visNeed[cid] += 4;
      else visOk[cid] += 4;
    }

    // Add analytic interior probe points so thin bands, small circles, or tight triangles always register
    const lineIdx = [];
    const circIdx = [];
    for (let k = 0; k < M; k++) {
      if (activeShapes[k].type === 'circle') circIdx.push(k);
      else lineIdx.push(k);
    }
    const probeInterior = (u, v) => {
      if (u < 0 || u > 1 || v < 0 || v > 1) return;
      const cid = cellId(u, v);
      if (cellArea[cid] <= 0) {
        cellArea[cid] += 0.05;
        sumU[cid] += u * 0.05;
        sumV[cid] += v * 0.05;
      }
    };
    const lineMidInUnitBox = (L) => {
      const seg = clipLineToBox(L.x1 * 1000, L.y1 * 1000, L.x2 * 1000, L.y2 * 1000, 1000, 1000);
      if (seg) return { u: (seg.ax + seg.bx) / 2000, v: (seg.ay + seg.by) / 2000 };
      return { u: clamp((L.x1 + L.x2) * 0.5, 0, 1), v: clamp((L.y1 + L.y2) * 0.5, 0, 1) };
    };
    const intersectLines = (A, B) => {
      const dax = A.x2 - A.x1, day = A.y2 - A.y1;
      const dbx = B.x2 - B.x1, dby = B.y2 - B.y1;
      const det = dax * dby - day * dbx;
      if (Math.abs(det) < 1e-7) return null;
      const t = ((B.x1 - A.x1) * dby - (B.y1 - A.y1) * dbx) / det;
      return { u: A.x1 + t * dax, v: A.y1 + t * day };
    };
    const mids = lineIdx.map((k) => lineMidInUnitBox(activeShapes[k]));
    for (let i = 0; i < mids.length; i++) {
      for (let j = i + 1; j < mids.length; j++) {
        probeInterior((mids[i].u + mids[j].u) * 0.5, (mids[i].v + mids[j].v) * 0.5);
      }
    }
    if (lineIdx.length === 3) {
      const L0 = activeShapes[lineIdx[0]], L1 = activeShapes[lineIdx[1]], L2 = activeShapes[lineIdx[2]];
      const p01 = intersectLines(L0, L1), p12 = intersectLines(L1, L2), p20 = intersectLines(L2, L0);
      if (p01 && p12 && p20) probeInterior((p01.u + p12.u + p20.u) / 3, (p01.v + p12.v + p20.v) / 3);
    }
    for (const ck of circIdx) {
      const c = activeShapes[ck];
      probeInterior(clamp(c.cx, 0.001, 0.999), clamp(c.cy, 0.001, 0.999));
    }

    // Build clean geometric default selection mask (used before sensors finish reading, or when only wet sides were probed)
    let geomNested = false;
    let bigK = -1, smallK = -1;
    if (circIdx.length >= 2) {
      const k0 = circIdx[0], k1 = circIdx[1];
      const c0 = activeShapes[k0], c1 = activeShapes[k1];
      bigK = c0.r >= c1.r ? k0 : k1;
      smallK = bigK === k0 ? k1 : k0;
      const big = activeShapes[bigK], small = activeShapes[smallK];
      const centerDist = Math.hypot(c0.cx - c1.cx, c0.cy - c1.cy);
      geomNested = centerDist < big.r * 0.8 && (big.r - small.r) > 0.035;
    }
    const inCircleGeom = (cid) => {
      if (!circIdx.length) return true;
      if (circIdx.length === 1) return ((cid >> circIdx[0]) & 1) === 1;
      if (geomNested) return ((cid >> bigK) & 1) === 1 && ((cid >> smallK) & 1) === 0;
      return circIdx.some((ck) => ((cid >> ck) & 1) === 1);
    };

    const geomSelected = new Uint8Array(numCells);
    if (lineIdx.length === 0) {
      for (let cid = 0; cid < numCells; cid++) {
        if (cellArea[cid] > 0 && inCircleGeom(cid)) geomSelected[cid] = 1;
      }
    } else if (lineIdx.length === 1 && circIdx.length === 0) {
      const k0 = lineIdx[0];
      for (let cid = 0; cid < numCells; cid++) {
        if (cellArea[cid] > 0 && (((cid >> k0) & 1) === 1)) geomSelected[cid] = 1;
      }
    } else {
      const allLinesMask = lineIdx.reduce((m, lk) => m | (1 << lk), 0);
      const cands = [];
      let maxAct = -1;
      const actBounds = new Int32Array(numCells);
      for (let cid = 0; cid < numCells; cid++) {
        if (cellArea[cid] <= 0 || !inCircleGeom(cid)) continue;
        let act = 0;
        for (const lk of lineIdx) {
          const nb = cid ^ (1 << lk);
          if (cellArea[nb] > 0 && inCircleGeom(nb)) act++;
        }
        actBounds[cid] = act;
        if (act > maxAct) maxAct = act;
        cands.push(cid);
      }
      const topCands = cands.filter((cid) => actBounds[cid] === maxAct);
      if (topCands.length > 0) {
        if (circIdx.length > 0) {
          const ccU = circIdx.reduce((a, ck) => a + activeShapes[ck].cx, 0) / circIdx.length;
          const ccV = circIdx.reduce((a, ck) => a + activeShapes[ck].cy, 0) / circIdx.length;
          const rankCircSlice = (cid) => {
            let match = 0;
            for (const lk of lineIdx) {
              const cr = rawCross(activeShapes[lk], ccU, ccV);
              if (Math.abs(cr) > 1e-4 && ((cr >= 0 ? 1 : 0) === ((cid >> lk) & 1))) match++;
            }
            return match * 10000 + cellArea[cid];
          };
          topCands.sort((a, b) => rankCircSlice(b) - rankCircSlice(a));
          geomSelected[topCands[0]] = 1;
        } else {
          const totalGrid = GX * GY;
          const rankLineCell = (cid) => {
            const enclosed = borderHits[cid] === 0 ? 1000 : 0;
            const oppEmpty = cellArea[cid ^ allLinesMask] <= 0 ? 100 : 0;
            const cu = sumU[cid] / cellArea[cid];
            const cv = sumV[cid] / cellArea[cid];
            return enclosed + oppEmpty - (cellArea[cid] / totalGrid) * 2.0 - Math.hypot(cu - 0.5, cv - 0.5);
          };
          topCands.sort((a, b) => rankLineCell(b) - rankLineCell(a));
          geomSelected[topCands[0]] = 1;
        }
      }
    }

    if (doneSensors.length === 0) {
      selectedCell.set(geomSelected);
    } else {
      // Case A: Select every partitioned cell whose visible sensor ground truth shows net water/fertilizer need!
      let anySelected = false;
      let maxDryRatio = 0;
      for (let cid = 0; cid < numCells; cid++) {
        if (cellArea[cid] <= 0) continue;
        const tot = visNeed[cid] + visOk[cid];
        if (tot > 0) {
          if (visNeed[cid] > visOk[cid]) {
            selectedCell[cid] = 1;
            anySelected = true;
          }
          const ratio = visNeed[cid] / tot;
          if (ratio > maxDryRatio) maxDryRatio = ratio;
        }
      }

      // Subtle edge-clip fallback: if a sensor barely clipped a dry border (0 < visNeed <= visOk everywhere)
      if (!anySelected && maxDryRatio >= 0.25) {
        for (let cid = 0; cid < numCells; cid++) {
          const tot = visNeed[cid] + visOk[cid];
          if (cellArea[cid] > 0 && tot > 0 && (visNeed[cid] / tot) >= maxDryRatio - 0.05) {
            selectedCell[cid] = 1;
            anySelected = true;
          }
        }
      }

      // If player drew 2 disjoint circles and ran out of sensors for the 2nd circle (not probed wet & not a donut cutout)
      if (anySelected && !geomNested && circIdx.length >= 2 && lineIdx.length === 0) {
        for (const ck of circIdx) {
          let circVisTot = 0;
          for (let cid = 0; cid < numCells; cid++) {
            if (((cid >> ck) & 1) === 1) circVisTot += visNeed[cid] + visOk[cid];
          }
          if (circVisTot === 0) {
            for (let cid = 0; cid < numCells; cid++) {
              if (cellArea[cid] > 0 && ((cid >> ck) & 1) === 1) selectedCell[cid] = 1;
            }
          }
        }
      }

      // Case B: If ALL probed cells were healthy/wet (anySelected === false), automatically irrigate the unsampled opposite/interior zone!
      if (!anySelected) {
        let anyGeomUnsampled = false;
        for (let cid = 0; cid < numCells; cid++) {
          if (cellArea[cid] > 0 && (visNeed[cid] + visOk[cid]) === 0 && geomSelected[cid] === 1) {
            anyGeomUnsampled = true;
            break;
          }
        }
        for (let cid = 0; cid < numCells; cid++) {
          if (cellArea[cid] > 0 && (visNeed[cid] + visOk[cid]) === 0) {
            if (!anyGeomUnsampled || geomSelected[cid] === 1) {
              selectedCell[cid] = 1;
            }
          }
        }
      }
    }
  }

  const inRegion = (u, v) => {
    if (!M) return Boolean(invert);
    const raw = selectedCell[cellId(u, v)] === 1;
    return invert ? !raw : raw;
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
  const cost = Math.max(15, Math.round((25 + wasteFrac * 220) * discount));
  return { coverage, wasteFrac, cost, inRegion, truth, activeShapes, selectedCell };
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

  const LOG_W = 280;
  const LOG_H = 175;
  const dpr = Math.max(2, Math.min(3, Math.ceil((typeof window !== 'undefined' && window.devicePixelRatio) || 2)));
  const HI_W = LOG_W * dpr;
  const HI_H = LOG_H * dpr;

  const samples = []; // { u, v, placedAt, readMs, rx, ry }
  const shapes = [];  // { type:'line', x1,y1,x2,y2 } | { type:'circle', cx,cy,r }
  let tool = 'sample'; // 'sample' | 'line' | 'circle'
  let invert = false;
  let liveDrag = null; // Instantaneous Orchard-style live drag preview!
  let applied = null;
  let raf = 0;

  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
  const shadeSolid = isWater ? '#38bdf8' : '#74c69d';
  const shadeAlpha = isWater ? 0.31 : 0.30;
  const pipeCore = isWater ? '#48cae4' : '#52b788';
  const pipeGlow = isWater ? '#caf0f8' : '#d8f3dc';

  // Pre-render crisp 1x pixel-art soil textures once so 2x/3x High-DPI blits stay razor-sharp & fast!
  const mkOff = (w, h) => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const coverBuf = mkOff(LOG_W, LOG_H);
  const truthBuf = mkOff(LOG_W, LOG_H);
  const shadeBuf = mkOff(HI_W, HI_H);
  if (coverBuf) {
    const cctx = coverBuf.getContext('2d');
    cctx.imageSmoothingEnabled = false;
    drawSoilBackdropPx(cctx, LOG_W, LOG_H, truth, false, isWater);
  }
  if (truthBuf) {
    const tctx = truthBuf.getContext('2d');
    tctx.imageSmoothingEnabled = false;
    drawSoilBackdropPx(tctx, LOG_W, LOG_H, truth, true, isWater);
  }

  const makeLiveShape = (d) => {
    if (!d || Math.hypot(d.x2 - d.x1, d.y2 - d.y1) < 0.025) return null;
    if (d.type === 'circle') {
      return { type: 'circle', cx: d.x1, cy: d.y1, r: clamp(Math.hypot(d.x2 - d.x1, d.y2 - d.y1), 0.06, 0.48) };
    }
    return { type: 'line', x1: d.x1, y1: d.y1, x2: d.x2, y2: d.y2 };
  };

  // Completed sensors ONLY (never peeking at unprobed or still-measuring soil!)
  const getReadSamples = (now = performance.now()) => samples.filter((s) => now - s.placedAt >= s.readMs);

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
    if (cv.width !== HI_W || cv.height !== HI_H) {
      cv.width = HI_W;
      cv.height = HI_H;
    }
    const ctx = cv.getContext('2d');
    const W = HI_W, H = HI_H;

    // 1. Crisp pixel-art topsoil cover (or full revealed ground-truth map after applying!)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    const baseSrc = applied ? truthBuf : coverBuf;
    if (baseSrc) {
      ctx.drawImage(baseSrc, 0, 0, W, H);
    } else {
      ctx.save();
      ctx.scale(dpr, dpr);
      drawSoilBackdropPx(ctx, LOG_W, LOG_H, truth, !!applied, isWater);
      ctx.restore();
    }

    // 2. Revealed circular soil reading windows around completed sensors (crisp soil pixels inside smooth High-DPI ring!)
    if (!applied) {
      for (const s of samples) {
        const elapsed = now - s.placedAt;
        if (elapsed < s.readMs) continue;
        const pop = clamp((elapsed - s.readMs) / 180, 0.25, 1);
        const cx = s.u * W, cy = s.v * H;
        const rad = revealRad * Math.min(W, H) * pop;
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.clip();
        ctx.imageSmoothingEnabled = false;
        if (truthBuf) {
          ctx.drawImage(truthBuf, 0, 0, W, H);
        } else {
          ctx.scale(dpr, dpr);
          drawSoilBackdropPx(ctx, LOG_W, LOG_H, truth, true, isWater);
        }
        ctx.restore();

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.strokeStyle = '#1d2d36';
        ctx.lineWidth = 3.0 * dpr;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#f5ca63';
        ctx.lineWidth = 1.5 * dpr;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Buttery-smooth anti-aliased vector treatment zone shading (zero blocky staircase edges!)
    const activeShapes = getActiveShapes();
    if (activeShapes.length > 0) {
      const effInvert = makeLiveShape(liveDrag) ? false : invert;
      const ev = evaluateSoilPlan(truth, activeShapes, effInvert, sysLv, getReadSamples(now), revealRad);
      const parsed = ev.activeShapes || [];
      const selMask = ev.selectedCell;
      const M = parsed.length;

      if (M > 0 && selMask) {
        const targetCtx = shadeBuf ? shadeBuf.getContext('2d') : ctx;
        if (shadeBuf) {
          targetCtx.setTransform(1, 0, 0, 1, 0, 0);
          targetCtx.clearRect(0, 0, W, H);
          targetCtx.imageSmoothingEnabled = true;
        }
        const totalCids = 1 << M;
        for (let cid = 0; cid < totalCids; cid++) {
          const isChosen = effInvert ? (selMask[cid] === 0) : (selMask[cid] === 1);
          if (!isChosen) continue;
          targetCtx.save();
          let validPoly = true;
          for (let k = 0; k < M; k++) {
            const sh = parsed[k];
            const bit = (cid >> k) & 1;
            targetCtx.beginPath();
            if (sh.type === 'circle') {
              if (bit === 1) {
                targetCtx.ellipse(sh.cx * W, sh.cy * H, sh.r * W, sh.r * H, 0, 0, Math.PI * 2);
                targetCtx.clip();
              } else {
                targetCtx.rect(-8, -8, W + 16, H + 16);
                targetCtx.ellipse(sh.cx * W, sh.cy * H, sh.r * W, sh.r * H, 0, 0, Math.PI * 2);
                targetCtx.clip('evenodd');
              }
            } else {
              const poly = halfPlaneBoxPoly(sh, bit === 1, W, H);
              if (poly.length < 3) { validPoly = false; break; }
              targetCtx.moveTo(poly[0][0], poly[0][1]);
              for (let pi = 1; pi < poly.length; pi++) targetCtx.lineTo(poly[pi][0], poly[pi][1]);
              targetCtx.closePath();
              targetCtx.clip();
            }
          }
          if (validPoly) {
            targetCtx.fillStyle = shadeSolid;
            if (!shadeBuf) targetCtx.globalAlpha = shadeAlpha;
            targetCtx.fillRect(0, 0, W, H);
          }
          targetCtx.restore();
        }
        if (shadeBuf) {
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.globalAlpha = shadeAlpha;
          ctx.drawImage(shadeBuf, 0, 0);
          ctx.restore();
        }
      }
    }

    // 4. Crisp 2x/3x pixel-art IoT Soil Sensor stakes planted in the soil
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.scale(dpr, dpr);
    for (const s of samples) {
      const prog = clamp((now - s.placedAt) / Math.max(1, s.readMs), 0, 1);
      drawSoilSensorPx(ctx, s.u * LOG_W, s.v * LOG_H, prog, probeLv, now / 1000);
    }
    ctx.restore();

    // 5. Silky-smooth High-DPI anti-aliased irrigation / fertilizer boundary lines & circles!
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const sh of activeShapes) {
      if (sh.type === 'circle') {
        const cx = sh.cx * LOG_W, cy = sh.cy * LOG_H;
        const rx = sh.r * LOG_W, ry = sh.r * LOG_H;
        ctx.strokeStyle = 'rgba(15, 28, 36, 0.25)';
        ctx.lineWidth = 6.4;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = '#1d2d36';
        ctx.lineWidth = 4.6;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = pipeCore;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = pipeGlow;
        ctx.lineWidth = 0.95;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();

        // Smooth circular brass coupling handle on the perimeter
        const hx = cx + rx, hy = cy;
        ctx.fillStyle = '#1d2d36';
        ctx.beginPath(); ctx.arc(hx, hy, 3.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f5ca63';
        ctx.beginPath(); ctx.arc(hx, hy, 1.9, 0, Math.PI * 2); ctx.fill();
      } else {
        const seg = clipLineToBox(sh.x1 * LOG_W, sh.y1 * LOG_H, sh.x2 * LOG_W, sh.y2 * LOG_H, LOG_W, LOG_H);
        if (!seg) continue;
        ctx.strokeStyle = 'rgba(15, 28, 36, 0.25)';
        ctx.lineWidth = 6.6;
        ctx.beginPath(); ctx.moveTo(seg.ax, seg.ay); ctx.lineTo(seg.bx, seg.by); ctx.stroke();

        ctx.strokeStyle = '#1d2d36';
        ctx.lineWidth = 4.6;
        ctx.beginPath(); ctx.moveTo(seg.ax, seg.ay); ctx.lineTo(seg.bx, seg.by); ctx.stroke();

        ctx.strokeStyle = pipeCore;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(seg.ax, seg.ay); ctx.lineTo(seg.bx, seg.by); ctx.stroke();

        ctx.strokeStyle = pipeGlow;
        ctx.lineWidth = 0.95;
        ctx.beginPath(); ctx.moveTo(seg.ax, seg.ay); ctx.lineTo(seg.bx, seg.by); ctx.stroke();

        // Smooth circular border valve couplings at clipped endpoints (no stair-stepped blocks along the line!)
        for (const [vx, vy] of [[seg.ax, seg.ay], [seg.bx, seg.by]]) {
          ctx.fillStyle = '#1d2d36';
          ctx.beginPath(); ctx.arc(vx, vy, 3.3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f5ca63';
          ctx.beginPath(); ctx.arc(vx, vy, 2.0, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.restore();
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
      const now = performance.now();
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
        const effInvert = makeLiveShape(liveDrag) ? false : invert;
        const previewEv = evaluateSoilPlan(truth, activeShapes, effInvert, sysLv, getReadSamples(now), revealRad);
        noteEl.hidden = false;
        noteEl.className = 'fm-note';
        const upgTip = sysLv === 0
          ? tr('1 sola linea bagna anche zone sane sulle isole/curve: potenzia per Cerchi e 3 Linee!', '1 straight line oversprays islands & curves — upgrade for Circles & 3 Lines!')
          : tr('L\'IA seleziona in automatico i lati secchi/poveri visti dai sensori!', 'AI automatically selects the dry/hungry zones seen by your sensors!');
        noteEl.innerHTML = `${tr('Costo stimato:', 'Est. cost:')} <b>${previewEv.cost}</b> ${spriteImgHTML('u_coin', 13, 13)} · ${upgTip}`;
      } else {
        const pending = samples.some((s) => now - s.placedAt < s.readMs);
        noteEl.hidden = false;
        noteEl.className = 'fm-note';
        if (pending && probeLv === 0) {
          noteEl.innerHTML = tr('Sensore in lettura (~2.8s)... Potenzia "Sensori del suolo" per mappare isole e curve all\'istante!', 'Sensor measuring (~2.8s)... Upgrade "Soil Sensors" to map islands & curves fast!');
        } else {
          noteEl.innerHTML = tool === 'sample'
            ? tr('Tocca il campo per piantare un sensore, poi traccia linee o cerchi: la zona da trattare viene scelta in automatico!', 'Tap the plot to plant a sensor, then draw lines or circles — the target side is chosen automatically!')
            : tr('Trascina sul campo per tracciare linee o cerchi: il sistema sceglie il lato migliore in base ai sensori.', 'Drag across the plot to draw lines or circles — the system picks the best side from your sensors.');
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
        ? tr(`1. Pianta sensori (${speedHint}; ocra = secco, scuro = umido). 2. Traccia linee o cerchi: l'IA irriga in automatico le metà secche viste dai sensori!`, `1. Plant sensors (${speedHint}; tan = dry, dark = moist). 2. Draw lines or circles: the AI automatically waters the dry zones seen by your sensors!`)
        : tr(`1. Pianta sensori (${speedHint}; giallo = carente, verde = ricco). 2. Traccia linee o cerchi: l'IA concima in automatico le zone povere viste dai sensori!`, `1. Plant sensors (${speedHint}; yellow = hungry, green = rich). 2. Draw lines or circles: the AI automatically fertilizes the hungry zones seen by your sensors!`)}</div>` +
      '<div class="rl-pills" style="margin-bottom:4px">' +
        `<button class="btn rl-pill on" data-stool="sample">${tr('Sensore', 'Sensor')} (0/${maxSamples})</button>` +
        `<button class="btn rl-pill" data-stool="line">${tr('Linea', 'Line')} (0/${maxLines})</button>` +
        (allowCircle ? `<button class="btn rl-pill" data-stool="circle">${tr('Cerchio', 'Circle')} (0/${maxCircles})</button>` : '') +
        `<button class="btn rl-pill" id="sm-flip" disabled>${tr('Inverti', 'Flip side')}</button>` +
        `<button class="btn rl-pill" id="sm-clear" disabled>${tr('Reset', 'Reset')}</button>` +
      '</div>' +
      `<canvas class="fm-plot-can sharp" id="sm-can" width="${HI_W}" height="${HI_H}" style="image-rendering:auto;aspect-ratio:280/175"></canvas>` +
      '<div class="fm-note" id="sm-note"></div>' +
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
        samples.push({
          u: p.u,
          v: p.v,
          placedAt: performance.now(),
          readMs,
          rx: revealRad * (LOG_H / LOG_W),
          ry: revealRad,
        });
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
      }
      invert = false;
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
  overlay.querySelector('#sm-clear')?.addEventListener('click', () => { shapes.length = 0; invert = false; syncUI(); drawSoil(); });
  overlay.querySelector('#sm-apply')?.addEventListener('click', () => {
    if (!shapes.length || applied) return;
    applied = evaluateSoilPlan(truth, shapes, invert, sysLv, getReadSamples(), revealRad);
    onApplied(applied);
    syncUI();
    drawSoil();
  });
  overlay.querySelector('#sm-upg')?.addEventListener('click', () => {
    const recTrack = sysLv === 0
      ? (isWater ? 'irrigation' : 'fertilizer')
      : probeLv === 0
        ? 'soilProbe'
        : sysLv < 2
          ? (isWater ? 'irrigation' : 'fertilizer')
          : 'soilProbe';
    stop();
    overlay.hidden = true;
    onOpenShop?.(recTrack);
  });
  overlay.querySelector('#sm-done')?.addEventListener('click', () => { stop(); overlay.hidden = true; onClose(); });
  overlay.querySelector('#sm-close')?.addEventListener('click', () => { stop(); overlay.hidden = true; onClose(); });

  let lastReadCount = getReadSamples().length;
  syncUI();
  drawSoil();
  const loop = (now) => {
    if (overlay.hidden || !overlay.contains(cv)) { raf = 0; return; }
    const curRead = getReadSamples(now).length;
    if (curRead !== lastReadCount) {
      lastReadCount = curRead;
      syncUI();
    }
    drawSoil(now);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return stop;
}

// ================================================================== 5. NEIGHBOR CONSULTING EMAIL
export function openConsultingModal(overlay, {
  email,
  rewardCoins = CONSULTING_REWARD,
  penaltyCoins = CONSULTING_PENALTY,
  onAnswer,
  onClose,
}) {
  let selectedAns = null;
  let answered = null; // { ok, picked }
  let raf = 0;
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };

  const initSender = isEn() ? email.senderEn : email.sender;
  const initAsk = isEn() ? email.askEn : email.ask;
  const initRewTxt = fmtCoins(rewardCoins);
  const initPenTxt = fmtCoins(penaltyCoins);

  overlay.innerHTML =
    '<div class="fm-card">' +
      '<div class="fm-card-head">' +
        `<b>${tr('Email di consulenza', 'Consulting Email')} · ${initSender}</b>` +
        `<span class="fm-fee-badge" id="cm-fee-badge">+${initRewTxt} / -${initPenTxt} ${spriteImgHTML('u_coin', 13, 13)}</span>` +
      '</div>' +
      '<canvas class="fm-neighbor-can" id="cm-can" width="304" height="112"></canvas>' +
      `<div class="fm-email-quote">${initAsk}</div>` +
      '<div class="fm-consult-body" id="cm-body"></div>' +
    '</div>';
  overlay.hidden = false;

  const render = () => {
    const sender = isEn() ? email.senderEn : email.sender;
    const ask = isEn() ? email.askEn : email.ask;
    const explain = isEn() ? email.explainEn : email.explain;
    const rewTxt = fmtCoins(rewardCoins);
    const penTxt = fmtCoins(penaltyCoins);

    const headTitle = overlay.querySelector('.fm-card-head > b');
    if (headTitle) headTitle.textContent = `${tr('Email di consulenza', 'Consulting Email')} · ${sender}`;
    const feeBadge = overlay.querySelector('#cm-fee-badge');
    if (feeBadge) {
      feeBadge.hidden = Boolean(answered);
      if (!answered) feeBadge.innerHTML = `+${rewTxt} / -${penTxt} ${spriteImgHTML('u_coin', 13, 13)}`;
    }
    const quoteEl = overlay.querySelector('.fm-email-quote');
    if (quoteEl) quoteEl.textContent = ask;

    const bodyEl = overlay.querySelector('#cm-body');
    if (!bodyEl) return;

    if (!answered) {
      let choicesHTML = '';
      if (email.kind === 'piazza') {
        const opts = [
          ['noai', tr('Raccoglie dati', 'Collects data'), tr('(no IA)', '(no AI)')],
          ['reg', tr('Prevede', 'Predicts'), tr('(regressione)', '(regression)')],
          ['cls', tr('Riconosce', 'Recognizes'), tr('(classificazione)', '(classification)')],
          ['gen', tr('Crea', 'Creates'), tr('(generativa)', '(generative)')],
        ];
        choicesHTML = '<div class="fm-piazza-grid">' +
          opts.map(([k, top, sub]) => (
            `<button type="button" class="btn fm-consult-btn${selectedAns === k ? ' sel' : ''}" data-pick="${k}" aria-pressed="${selectedAns === k}">` +
              `<b>${top}</b><small>${sub}</small>` +
            '</button>'
          )).join('') +
        '</div>';
      } else {
        const renderLossBtn = (k, optTxt) => {
          const isHeavy = selectedAns === k;
          const isLight = selectedAns !== null && selectedAns !== k;
          const btnCls = isHeavy ? 'btn fm-loss-btn sel-heavy' : isLight ? 'btn fm-loss-btn sel-light' : 'btn fm-loss-btn';
          const tagCls = isHeavy ? 'fm-pen-tag heavy' : isLight ? 'fm-pen-tag light' : 'fm-pen-tag neutral';
          const tagTxt = isHeavy ? '−10' : isLight ? '−1' : '?';
          const subHTML = isHeavy
            ? `<small class="fm-loss-sub heavy">${tr('Peso maggiore (−10 nella loss)', 'Major weight (−10 in loss)')}</small>`
            : isLight
              ? `<small class="fm-loss-sub light">${tr('Peso minore (−1, resta nella loss)', 'Minor weight (−1, still in loss)')}</small>`
              : '';
          return (
            `<button type="button" class="${btnCls}" data-pick="${k}" aria-pressed="${isHeavy}">` +
              `<span class="${tagCls}">${tagTxt}</span>` +
              `<span class="fm-loss-copy"><span>${optTxt}</span>${subHTML}</span>` +
            '</button>'
          );
        };
        choicesHTML =
          `<div class="fm-loss-hint">${tr('Entrambi gli errori restano nella funzione di perdita (loss): tocca l\'errore più grave per dargli peso <b>−10</b> (l\'altro riceverà peso minore <b>−1</b>), poi conferma!', 'Both errors remain in the loss function: tap the worse error to assign weight <b>−10</b> (the other gets minor weight <b>−1</b>), then confirm!')}</div>` +
          '<div class="fm-loss-list">' +
            renderLossBtn('a', isEn() ? email.optAEn : email.optA) +
            renderLossBtn('b', isEn() ? email.optBEn : email.optB) +
          '</div>';
      }

      bodyEl.innerHTML =
        choicesHTML +
        `<div class="fm-actions"><button type="button" class="btn primary" id="cm-confirm" ${selectedAns ? '' : 'disabled'}>${tr('Conferma risposta', 'Confirm answer')}</button></div>`;

      bodyEl.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
        selectedAns = b.dataset.pick;
        render();
      }));
      bodyEl.querySelector('#cm-confirm')?.addEventListener('click', () => {
        if (!selectedAns || answered) return;
        const ok = selectedAns === email.answer;
        answered = { ok, picked: selectedAns };
        onAnswer(ok);
        render();
      });
    } else {
      bodyEl.innerHTML =
        `<div class="fm-note ${answered.ok ? 'ok' : 'warn'}">` +
          `<b>${answered.ok ? tr(`Risposta esatta! +${rewTxt} monete!`, `Spot on! +${rewTxt} coins!`) : tr(`Oh no, vicino infuriato! -${penTxt} monete!`, `Uh oh, furious neighbor! -${penTxt} coins!`)}</b><br>${explain}` +
        '</div>' +
        `<div class="fm-actions"><button type="button" class="btn primary" id="cm-done">${tr('Torna alla fattoria', 'Back to farm')}</button></div>`;

      bodyEl.querySelector('#cm-done')?.addEventListener('click', () => {
        stop();
        overlay.hidden = true;
        onClose();
      });
    }
  };

  render();
  drawNeighborReaction(
    overlay.querySelector('#cm-can'),
    'ask',
    performance.now() / 1000,
    email.id,
  );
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
  const onOpenShop = opts.onOpenShop || null;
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
    const payoutTxt = fmtCoins(payout);
    const breakdownHTML = rep.yieldBreakdownHTML ? `<div class="fm-note ${rep.yieldPct >= 95 ? 'ok' : 'warn'}">${rep.yieldBreakdownHTML}</div>` : '';
    const statusHTML = rep.autoSorted
      ? `<div class="fm-note ok"><b>${tr('Smistatore ottico IA attivo!', 'AI Optical Auto-Sorter active!')}</b> ${tr('Raccolto smistato al 100% automaticamente per i camion in attesa (×1.50)!', 'Harvest graded at 100% automatically for the waiting trucks (×1.50)!')}</div>`
      : rep.testedEv
        ? `<div class="fm-note ${rep.testedEv.acc === 1 ? 'ok' : 'warn'}"><b>${tr('Accuratezza:', 'Sorting accuracy:')} ${rep.testedEv.right}/${rep.testedEv.total} (${Math.round(rep.testedEv.acc * 100)}%)</b> → <b>×${rep.testedEv.mult.toFixed(2)}</b> (+${payoutTxt} ${spriteImgHTML('u_coin', 13, 13)})</div>`
        : `<div class="fm-note">${emptyCount > 0
          ? tr(`Guarda quali camion aspettano in basso e scegli il filtro giusto nei cancelli ? (${emptyCount} vuoti)! Tocca un pezzo in alto per ispezionarlo.`, `Check which trucks are waiting below and pick the matching filter in the ? gates (${emptyCount} empty)! Tap any item above to inspect it.`)
          : tr('Tutti i cancelli sono impostati! Premi "Prova l\'albero" per vedere il raccolto scendere nei camion.', 'All gates set! Tap "Test tree" to watch your harvest roll into the waiting trucks.')}</div>`;

    overlay.innerHTML =
      '<div class="fm-card">' +
        '<div class="fm-card-head">' +
          `<b>${tr(`Raccolto Campo #${rep.fieldIdx + 1}`, `Harvest Field #${rep.fieldIdx + 1}`)} · ${cropTitle(rep.crop)}</b>` +
          '<div style="display:flex;gap:4px;align-items:center">' +
            `<span class="fm-fee-badge">+${payoutTxt} ${spriteImgHTML('u_coin', 14, 14)}</span>` +
            (!rep.autoSorted && onOpenShop
              ? `<button class="btn rl-mini" id="hm-upg">${tr('Potenzia ➜', 'Upgrade ➜')}</button>`
              : '') +
          '</div>' +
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
          `<button class="btn primary" id="hm-collect">${tr(`Incassa +${payoutTxt}`, `Collect +${payoutTxt}`)} ${spriteImgHTML('u_coin', 13, 13)} ➜</button>` +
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

    overlay.querySelector('#hm-upg')?.addEventListener('click', () => {
      stop();
      overlay.hidden = true;
      onClose();
      onOpenShop?.('autoSorter');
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

