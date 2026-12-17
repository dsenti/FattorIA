// Model checks, no browser needed:  node tests/run.mjs   (from Game/)
import assert from 'node:assert/strict';
import { CONFIG } from '../js/config.js';
import { EMOJIS, NOUNS, ADJECTIVES, formatName, nameChoices, isValidName } from '../js/names.js';
import { FARMERS } from '../js/weighing/farmers.js';
import { makeRound, takeUnit, measure, scoreLine, coinsForRatio, sliderToLine, startSliders, dataSlope, autoFit, lineToSliders, scannerOffer, isSmartScanner, scannerIndex, lineToEnds, endsToLine, clampEnds } from '../js/weighing/round.js';
import { sanitize } from '../js/storage.js';
import { leastSquares } from '../js/stats.js';
import { readFileSync, readdirSync } from 'node:fs';
import { LEVELS, TRUCKS } from '../js/sorting/levels.js';
import { QUESTIONS, QUESTION_IDS, SENSORS, parseItem, itemKey, questionUnlocked } from '../js/sorting/questions.js';
import { compile, solutionOf, trainingBatch, testBatch, runBatch, countSolutions, bruteForce, layoutTree, treeDepth, rng, route, wrongGates } from '../js/sorting/tree.js';
import { levelStatus, requiredSensors, startLevel } from '../js/sorting/progress.js';
import { truckSpec, PIPE_COLOUR } from '../js/sorting/trucks.js';
import { defaultSort, sanitizeSort, defaultLab, sanitizeLab, defaultHerd, sanitizeHerd, defaultQuiz, sanitizeQuiz, defaultFlock, sanitizeFlock, defaultForest, sanitizeForest } from '../js/storage.js';
import { ORCHARD_LEVELS, makeEndlessLevel } from '../js/orchard/levels.js';
import * as O from '../js/orchard/model.js';
import { SCOUT_LEVELS, rotZone, makeScoutTest, evaluateScout, makeEndlessScoutLevel, scoutStreakPay } from '../js/orchard/scout.js';
import { BIAS_LEVELS, minCardsFor, evaluateBias } from '../js/herd/bias.js';
import { RL_LEVELS, createAgent, trainEpisodes, runGreedyPolicy } from '../js/herd/rl.js';
import { STAKES_LEVELS, STAKES_ROUNDS, drawStakesRound, evaluateStakes } from '../js/herd/stakes.js';
import { HERD_OPTION_IDS } from '../js/herd/levels.js';
import { ANOMALY_LEVELS, makeFlock, evaluateAnomaly } from '../js/herd/anomaly.js';
import { CARDS, ROUNDS, CHOICES, VILLAGERS } from '../js/quiz/cards.js';
import * as Q from '../js/quiz/model.js';
import { flockComplete, FLOCK_OPTION_IDS } from '../js/forest/flock.js';
import { SENSOR_LEVELS, evaluateSensors } from '../js/forest/sensors.js';
import { CAPACITY_LEVELS, KNN_K_VALUES, evaluateCapacity, makeEndlessTreeLevel, streakPay } from '../js/forest/capacity.js';
import { KNN_LEVELS, makeKnnData, evaluateKnn } from '../js/forest/knn.js';
import { VALLEY_ITEMS, STATION_MONUMENTS } from '../js/valley.js';
import {
  CROPS, FIELD_COSTS, MAX_FIELDS, BIRD_TYPES, UPGRADE_TRACKS, CONSULTING_EMAILS,
  SOIL_PROBE_SPECS, canUnlockAdditionalFields,
  bestDefenseForBird, fieldAutomationScore, seasonDurationSec, evaluateHarvestTree,
  HARVEST_TREE_VARIANTS, getHarvestTreeVariant, pickNextHarvestVariantIdx,
  defaultFarm, sanitizeFarm,
} from '../js/farm/data.js';
import {
  makeWinterCurves, scoreWinterCurve, openWinterEthicsModal, buildBirdPhotoPool, evaluateBirdDataset,
  BIRD_DEFENSE_SPECS, BIRD_VISITORS, classifyBirdSnapshot, syncBirdModelSummary,
  makeFungusSample, evaluateFungusSpray, makeSoilTruth, evaluateSoilPlan, clipLineToBox,
} from '../js/farm/minigames.js';
import {
  fieldUVToNorm, farmhouseDoorNorm, getComputerDeskNorm, drawCentralComputerDeskPx,
  tractorSeedPose, drawFieldWarningSignPx, drawFieldFarmerPx, drawShopItemIcon,
  drawHarvestCategoryIconPx, drawHarvestQuestionIconPx,
  drawNeighborReaction, NEIGHBOR_CELEBRATIONS, NEIGHBOR_ANGER_STYLES,
} from '../js/farm/art.js';
import { computeConsultingPenalty, computeFieldPerimeterRoute, healthFromStress, selectLossDrivenFarmerTip, getNextWinterEthicsIndices, FarmGame } from '../js/farm/game.js';
import {
  ETHICS_EPOCH, WINTER_ETHICS_BATCH_SIZE, WINTER_ETHICS_COIN_PER_Q, WINTER_ETHICS_COMPLETION_BONUS,
  ETHICS_DIMENSIONS, ETHICS_QUESTIONS, ETHICS_ARCHETYPES, EXAMPLE_PARTICIPANTS,
  HAIR_STYLES, HAIR_COLORS, FARMER_HATS, FARMER_OUTFITS, FARMER_GADGETS,
  isValidEthicsAnswers, nextWinterEthicsIndices, computeEthicsDimensions, dimensionToPercent,
  matchEthicsArchetypes, computeInfluentialQuestions, evaluateEthicsProfile,
  defaultProfile, sanitizeProfile, resolveFarmerAppearance, drawFarmerAvatarCanvas, drawEthicsSpiderChart,
  buildEthicsRecord,
} from '../js/profile.js';
import {
  isValidPin, nameKeyFromName, normalizeNameKey, parseNameFromKey, applyCoinAdjustment,
  encodeAvatarTag, decodeAvatarTag, decodeSignedCoins,
  encodeEthicsTag, decodeEthicsTag, encodePartialEthicsTag, decodePartialEthicsTag, packStateForCloud,
  registerAccount, loginAccount, syncAccount, fetchRanking,
  adminListPlayers, adminUpdatePlayer, adminDeletePlayer, LOCAL_PREVIEW_ADMIN_PASS,
} from '../js/cloud.js';
import {
  getLang, setLang, tr,
  NOUNS_EN, ADJECTIVES_EN, VEHICLE_NAMES_EN, UNLOADER_NAMES_EN, HERDER_NAMES_EN,
  VALLEY_EN, FARMERS_EN, QUIZ_ROUNDS_EN, QUIZ_CARDS_EN,
  SORT_TRUCKS_EN, SORT_SENSORS_EN, SORT_QUESTIONS_EN, SORT_LEVELS_EN,
  ORCHARD_LEVELS_EN, HERD_BIAS_EN, HERD_RL_EN, FLOCK_LEVELS_EN, FOREST_LEVELS_EN,
} from '../js/i18n.js';

let passed = 0;
const pending = [];
const test = (name, fn) => {
  const r = fn();
  if (r && typeof r.then === 'function') {
    pending.push(r.then(() => { passed++; console.log('ok  ', name); }));
  } else {
    passed++;
    console.log('ok  ', name);
  }
};

test('per-level arrays have 11 entries', () => {
  for (const k of ['BELT_BOXES', 'TRUCK_CRATES', 'SCANNER_NOISE', 'SCANNER_GLITCH']) assert.equal(CONFIG[k].length, CONFIG.MAX_LEVEL + 1, k);
  assert.ok(CONFIG.SCANNER_NOISE.every((v) => v > 0), 'scanner noise never zero');
  for (let i = 1; i < CONFIG.SCANNER_NOISE.length; i++) assert.ok(CONFIG.SCANNER_NOISE[i] < CONFIG.SCANNER_NOISE[i - 1], 'noise falls with every level');
  assert.ok(CONFIG.SCANNER_NOISE[10] <= 0.002, 'practically no noise at level 10');
  assert.equal(CONFIG.SCANNER_GLITCH[10], 0);
  assert.ok(CONFIG.HARVEST_SIZE > CONFIG.UNITS_PER_BOX * CONFIG.TRUCK_CRATES[10], 'harvest bigger than max sample');
  assert.deepEqual(CONFIG.TRUCK_CRATES, [3, 5, 7, 10, 15, 23, 34, 51, 77, 115, 173]);
  assert.deepEqual(CONFIG.BELT_BOXES, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
});

test('shop costs: each track 55, total 165', () => {
  let s = 0; for (let n = 1; n <= CONFIG.MAX_LEVEL; n++) s += CONFIG.levelCost(n);
  assert.equal(s, 55);
});

test('every name combination formats, with gender agreement', () => {
  for (const a of ADJECTIVES) assert.equal(a.length, 2);
  for (const n of NOUNS) { assert.ok(n.g === 'm' || n.g === 'f'); assert.ok(typeof n.e === 'string' && n.e.length > 0); }
  assert.equal(EMOJIS.length, NOUNS.length, '1-to-1 emoji per noun');
  const nouns = new Set(NOUNS.map((n) => n.w));
  assert.equal(nouns.size, NOUNS.length, 'no duplicate nouns');
  const emojis = new Set(EMOJIS);
  assert.equal(emojis.size, EMOJIS.length, 'no duplicate emojis');
  for (let n = 0; n < NOUNS.length; n++) for (let a = 0; a < ADJECTIVES.length; a++) {
    const s = formatName({ e: n, n, a, num: 42 });
    assert.ok(s.startsWith(NOUNS[n].e + ' ' + NOUNS[n].w + ' '));
  }
  assert.equal(formatName({ e: 0, n: NOUNS.findIndex((x) => x.w === 'Mucca'), a: 0, num: 27 }), '🐄 Mucca Coraggiosa 27');
  assert.equal(formatName({ e: 16, n: NOUNS.findIndex((x) => x.w === 'Trattore'), a: 0, num: 27 }), '🚜 Trattore Coraggioso 27');
  for (let i = 0; i < 200; i++) {
    const c = nameChoices(3);
    assert.equal(c.length, 3);
    c.forEach((x) => { assert.ok(isValidName(x)); assert.equal(x.e, x.n, 'emoji index always matches noun index'); });
  }
  assert.ok(!isValidName({ e: 0, n: 0, a: 0, num: 9 }));
  assert.ok(!isValidName({ e: EMOJIS.length, n: 0, a: 0, num: 10 }));
});

test('coins thresholds', () => {
  assert.equal(coinsForRatio(0.9), 10);
  assert.equal(coinsForRatio(1.0), 10);
  assert.equal(coinsForRatio(1.002), 10);
  assert.equal(coinsForRatio(1.005), 9);
  assert.equal(coinsForRatio(1.02), 8);
  assert.equal(coinsForRatio(1.05), 7);
  assert.equal(coinsForRatio(1.08), 6);
  assert.equal(coinsForRatio(1.15), 5);
  assert.equal(coinsForRatio(1.3), 4);
  assert.equal(coinsForRatio(1.4), 3);
  assert.equal(coinsForRatio(1.9), 2);
  assert.equal(coinsForRatio(2.9), 1);
  assert.equal(coinsForRatio(3.1), 0);
  assert.equal(CONFIG.REACTIONS.length, CONFIG.MAX_PAY + 1);
  // thresholds strictly increasing, coins strictly decreasing
  const t = CONFIG.SCORE_THRESHOLDS;
  for (let i = 1; i < t.length; i++) assert.ok(t[i].maxRatio > t[i - 1].maxRatio && t[i].coins < t[i - 1].coins);
});

test('true lines: positive in reality, axis flips give the visible sign, inside the plot, all farmers', () => {
  const seen = new Set();
  const combos = new Map();
  const lv = { scanner: 0, belt: 0, truck: 0 };
  let last = null, neg = 0, flat = 0, steep = 0, n = 0;
  for (let v = 0; v < 4000; v++) {
    const visit = v % 40;
    const r = makeRound({ visitNo: visit, lastFarmerId: last, levels: lv });
    if (visit !== 0) assert.notEqual(r.farmer.id, last, 'no farmer twice in a row');
    last = r.farmer.id;
    seen.add(r.farmer.id);
    const { a, b } = r.trueLine;
    const m = CONFIG.LINE_MARGIN - 1e-9;
    assert.ok(a >= m && a <= 1 - m && a + b >= m && a + b <= 1 - m, `line ends in plot: a=${a} b=${b}`);
    for (const p of r.harvest) assert.ok(p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1, 'harvest dot in plot');
    assert.equal(r.harvest.length, CONFIG.HARVEST_SIZE);
    // The real relation is always "more x -> more y", for every farmer.
    assert.ok(dataSlope(r.trueLine, r.axes) > 0, `${r.farmer.id}: real relation positive`);
    // The harvest's best line agrees too, except when the true line is almost flat: then a noisy
    // 240-unit harvest can, rarely, tilt the other way.
    if (Math.abs(r.trueLine.b) > 0.15) assert.ok(dataSlope(r.best, r.axes) > 0, `${r.farmer.id}: best line positive in data space`);
    // Visible sign = flipX xor flipY.
    assert.equal(b < 0, r.axes.flipX !== r.axes.flipY, 'visible slope sign matches the axis flips');
    if (visit === 0) { assert.ok(!r.axes.flipX && !r.axes.flipY, 'first farmer: normal axes'); continue; }
    const key = `${r.axes.flipX ? 'X-' : 'X+'} ${r.axes.flipY ? 'Y-' : 'Y+'}`;
    combos.set(key, (combos.get(key) || 0) + 1);
    n++;
    if (b < 0) neg++;
    if (Math.abs(b) < 0.1) flat++;
    if (Math.abs(b) > 0.7) steep++;
  }
  assert.equal(seen.size, FARMERS.length);
  assert.equal(combos.size, 4, 'all 4 axis-direction combinations appear');
  for (const [k, c] of combos) assert.ok(c / n > 0.2, `combo ${k} share ${c / n}`);
  assert.ok(Math.abs(neg / n - 0.5) < 0.05, `falling-line share ${neg / n}`);
  assert.ok(flat / n > 0.03, `almost-flat share ${flat / n}`);
  assert.ok(steep / n > 0.1, `steep share ${steep / n}`);
  const r0 = makeRound({ visitNo: 0, lastFarmerId: null, levels: lv });
  assert.equal(r0.farmer.id, 'mele');
  assert.equal(r0.glitchProb, 0);
  assert.ok(r0.trueLine.b > 0, 'first farmer: fixed easy positive line');
});

test('sliders reach every true line; start is flat, in the middle', () => {
  const s0 = startSliders();
  assert.ok(Math.abs(s0.slope - 0.5) < 1e-9);
  const flat = sliderToLine(s0.slope, s0.intercept);
  assert.ok(Math.abs(flat.b) < 1e-9 && Math.abs(flat.a - CONFIG.START_INTERCEPT) < 1e-9);
  const lo = sliderToLine(0, 0), hi = sliderToLine(1, 1);
  const maxB = CONFIG.SLOPE_ABS_RANGE[1];
  assert.ok(lo.b < -maxB - 0.1 && hi.b > maxB + 0.1, 'slope range covers both signs with slack');
  assert.ok(lo.a < CONFIG.LINE_MARGIN - 0.1 && hi.a > 1 - CONFIG.LINE_MARGIN + 0.1, 'intercept range with slack');
});

test('scoring: best line pays 10 for any slope; ratios sane for flat and negative lines', () => {
  const lv = { scanner: 0, belt: 0, truck: 0 };
  let flatSeen = 0, negSeen = 0;
  for (let i = 0; i < 600; i++) {
    const r = makeRound({ visitNo: 7, lastFarmerId: null, levels: lv });
    assert.equal(scoreLine(r, r.best).coins, CONFIG.MAX_PAY);
    assert.ok(r.bestError > 0.01, `best error not tiny: ${r.bestError}`);
    // Shifting the line up makes it worse, monotonically, whatever the slope.
    const s1 = scoreLine(r, { a: r.best.a + 0.05, b: r.best.b }).ratio;
    const s2 = scoreLine(r, { a: r.best.a + 0.15, b: r.best.b }).ratio;
    assert.ok(s1 > 1 && s2 > s1 && Number.isFinite(s2));
    // The mirrored line (same middle, opposite slope) is clearly bad unless the line is nearly flat.
    if (Math.abs(r.trueLine.b) > 0.4) assert.ok(scoreLine(r, { a: r.best.a + r.best.b, b: -r.best.b }).coins <= 1);
    if (Math.abs(r.trueLine.b) < 0.1) flatSeen++;
    if (r.trueLine.b < 0) negSeen++;
  }
  assert.ok(flatSeen > 0 && negSeen > 0);
});

test('belt changes boxes per trip, not the amount of data', () => {
  for (const belt of [0, 5, 9, 10]) {
    const r = makeRound({ visitNo: 3, lastFarmerId: null, levels: { scanner: 0, belt, truck: 0 } });
    if (belt >= CONFIG.UNLOAD_ALL_LEVEL) assert.ok(r.unloadAll && r.perTrip >= CONFIG.TRUCK_CRATES[10], 'top level empties the truck in one tap');
    else assert.equal(r.perTrip, CONFIG.BELT_BOXES[belt]);
    assert.equal(r.unitsPerBox, CONFIG.UNITS_PER_BOX);
    assert.equal(r.cratesTotal * r.unitsPerBox, 3, 'level-0 truck gives 3 data points');
  }
});

// Collect the whole truck into round.sample, like the game does.
function collectAll(r) {
  for (let c = 0; c < r.cratesTotal * r.unitsPerBox; c++) {
    const idx = takeUnit(r);
    if (idx < 0) break;
    r.sample.push(measure(r, idx));
  }
}
// What the level-100 scanner does at the end: its fit, through the sliders (clamped), then score.
function fitterCoins(r) {
  const s = lineToSliders(autoFit(r));
  return scoreLine(r, sliderToLine(s.slope, s.intercept));
}

test('scanner 100 fit: least squares on the measured points only, never the harvest', () => {
  const lv = { scanner: 100, belt: 0, truck: 3 };
  for (let i = 0; i < 300; i++) {
    const r = makeRound({ visitNo: 8, lastFarmerId: null, levels: lv });
    assert.ok(r.smart, 'level 100 is the smart scanner');
    assert.equal(r.scannerNoise, CONFIG.SCANNER_NOISE[10], 'noise as at level 10');
    assert.equal(r.glitchProb, CONFIG.SCANNER_GLITCH[10]);
    assert.equal(autoFit(r), null, 'no fit without points');
    r.sample.push(measure(r, takeUnit(r)));
    assert.equal(autoFit(r), null, 'no fit with one point');
    collectAll(r);
    const fit = autoFit(r), ls = leastSquares(r.sample);
    assert.ok(Math.abs(fit.a - ls.a) < 1e-12 && Math.abs(fit.b - ls.b) < 1e-12, 'equals least squares on the sample');
    // Replacing the whole harvest must not change the fit.
    const saved = r.harvest;
    r.harvest = saved.map((p) => ({ x: p.x, y: 1 - p.y }));
    const fit2 = autoFit(r);
    assert.ok(fit2.a === fit.a && fit2.b === fit.b, 'the harvest is never used');
    r.harvest = saved;
    // The slider round trip keeps the line (when it is inside the slider ranges).
    const s = lineToSliders(fit), back = sliderToLine(s.slope, s.intercept);
    if (s.slope > 0 && s.slope < 1 && s.intercept > 0 && s.intercept < 1) assert.ok(Math.abs(back.a - fit.a) < 1e-9 && Math.abs(back.b - fit.b) < 1e-9);
  }
});

test('scanner 100 with everything else maxed scores 10 most of the time', () => {
  const lv = { scanner: 100, belt: 10, truck: 10 };
  let tens = 0; const N = 400;
  for (let i = 0; i < N; i++) {
    const r = makeRound({ visitNo: 20, lastFarmerId: null, levels: lv });
    collectAll(r);
    if (fitterCoins(r).coins === 10) tens++;
  }
  console.log(`      scanner 100 + all 10: ${((100 * tens) / N).toFixed(0)}% of farmers pay 10`);
  assert.ok(tens / N > 0.5, `share of 10s: ${tens / N}`);
});

test('secret scanner level 100: offered only after level 10; old saves migrate', () => {
  for (let lv = 0; lv < 10; lv++) {
    const o = scannerOffer(lv);
    assert.equal(o.kind, 'level'); assert.equal(o.level, lv + 1); assert.equal(o.cost, lv + 1);
  }
  const o10 = scannerOffer(10);
  assert.deepEqual(o10, { kind: 'secret', level: 100, cost: CONFIG.SECRET_SCANNER_COST });
  assert.equal(CONFIG.SECRET_SCANNER_COST, 100);
  assert.equal(scannerOffer(100), null, 'nothing after 100');
  assert.ok(!isSmartScanner(10) && isSmartScanner(100));
  assert.equal(scannerIndex(100), 10);
  // saves
  const base = { playerId: '11111111-2222-4333-8444-555555555555', coins: 3, levels: { scanner: 10, belt: 2, truck: 4 } };
  assert.equal(sanitize({ ...base, levels: { ...base.levels, fitter: 1 } }).levels.scanner, 100, 'fitter -> scanner 100');
  assert.equal(sanitize({ ...base, levels: { ...base.levels, scanner: 4, fitter: 1 } }).levels.scanner, 100, 'fitter at any scanner level -> 100');
  assert.equal(sanitize({ ...base, levels: { ...base.levels, fitter: 0 } }).levels.scanner, 10);
  assert.equal(sanitize({ ...base, levels: { ...base.levels, scanner: 100 } }).levels.scanner, 100);
  assert.equal(sanitize({ ...base, levels: { ...base.levels, scanner: 55 } }).levels.scanner, 10, 'other values clamp to 0..10');
  assert.ok(!('fitter' in sanitize(base).levels), 'no fitter key any more');
});

test('drag mode: end points <-> slope/intercept round-trip; every true line reachable', () => {
  const close = (u, v) => Math.abs(u - v) < 1e-9;
  for (let i = 0; i < 2000; i++) {
    const ends = { left: Math.random(), right: Math.random() };
    const line = endsToLine(ends);
    const back = lineToEnds(line);
    assert.ok(close(back.left, ends.left) && close(back.right, ends.right), 'ends -> line -> ends');
    // ...and through the sliders (the game keeps the sliders as the source of truth)
    const s = lineToSliders(line);
    assert.ok(s.slope > 0 && s.slope < 1 && s.intercept > 0 && s.intercept < 1, 'every drag line is inside the slider ranges');
    const viaSliders = lineToEnds(sliderToLine(s.slope, s.intercept));
    assert.ok(close(viaSliders.left, ends.left) && close(viaSliders.right, ends.right), 'ends -> sliders -> ends');
    const l2 = { a: Math.random() * 1.2 - 0.1, b: Math.random() * 2 - 1 };
    const l3 = endsToLine(lineToEnds(l2));
    assert.ok(close(l3.a, l2.a) && close(l3.b, l2.b), 'line -> ends -> line');
  }
  const c = clampEnds({ left: -0.3, right: 1.7 });
  assert.ok(c.left === 0 && c.right === 1);
  // every hidden true line has both ends inside the plot, so clamping never changes it
  const lv = { scanner: 0, belt: 0, truck: 0 };
  for (let v = 0; v < 2000; v++) {
    const r = makeRound({ visitNo: v % 30, lastFarmerId: null, levels: lv });
    for (const line of [r.trueLine, r.best]) {
      const e = lineToEnds(line), ce = clampEnds(e);
      if (line === r.trueLine) assert.ok(ce.left === e.left && ce.right === e.right, 'true line reachable by dragging');
      else assert.ok(Math.abs(ce.left - e.left) < 0.05 && Math.abs(ce.right - e.right) < 0.05, 'best line (almost) reachable');
    }
  }
});

test('glitch rate at scanner level 0 is about 1/8', () => {
  const r = makeRound({ visitNo: 5, lastFarmerId: null, levels: { scanner: 0, belt: 0, truck: 0 } });
  let g = 0; const N = 40000;
  for (let i = 0; i < N; i++) if (measure(r, i % r.harvest.length).glitch) g++;
  assert.ok(Math.abs(g / N - 0.125) < 0.01, `rate ${g / N}`);
});

// Tuning report: a player who fits the sample perfectly (least squares on the measured dots).
function simulate(levels, visitNo, n = 800) {
  let coins = 0;
  for (let i = 0; i < n; i++) {
    const r = makeRound({ visitNo, lastFarmerId: null, levels });
    const pts = [];
    // The belt only changes how many taps this takes, not how many dots there are.
    for (let c = 0; c < r.cratesTotal * r.unitsPerBox; c++) pts.push(measure(r, takeUnit(r)));
    coins += scoreLine(r, leastSquares(pts)).coins;
  }
  return coins / n;
}
test('tuning report (sample-perfect player)', () => {
  const rows = [
    ['level 0 all, first farmer', { scanner: 0, belt: 0, truck: 0 }, 0],
    ['level 0 all, farmer 20', { scanner: 0, belt: 0, truck: 0 }, 20],
    ['unloading 10 only, farmer 20', { scanner: 0, belt: 10, truck: 0 }, 20],
    ['scanner 5 only, farmer 20', { scanner: 5, belt: 0, truck: 0 }, 20],
    ['scanner 10 only, farmer 20', { scanner: 10, belt: 0, truck: 0 }, 20],
    ['truck 3 only (10 boxes), farmer 20', { scanner: 0, belt: 0, truck: 3 }, 20],
    ['truck 5 only (23 boxes), farmer 20', { scanner: 0, belt: 0, truck: 5 }, 20],
    ['truck 10 only, farmer 20', { scanner: 0, belt: 0, truck: 10 }, 20],
    ['scanner 5 + truck 5, farmer 20', { scanner: 5, belt: 0, truck: 5 }, 20],
    ['level 5 all, farmer 20', { scanner: 5, belt: 5, truck: 5 }, 20],
    ['level 10 all, farmer 20', { scanner: 10, belt: 10, truck: 10 }, 20],
  ];

  for (const [name, lv, v] of rows) console.log(`      avg coins ${simulate(lv, v).toFixed(2)}  ${name}`);
  let sum = 0; const n = 800;
  for (let i = 0; i < n; i++) {
    const r = makeRound({ visitNo: 20, lastFarmerId: null, levels: { scanner: 100, belt: 10, truck: 10 } });
    collectAll(r);
    sum += fitterCoins(r).coins;
  }
  console.log(`      avg coins ${(sum / n).toFixed(2)}  scanner 100 + all 10 (automatic fit), farmer 20`);
});

// ------------------------------------------------------------------ minigame 2: Lo smistamento
const ALLQ = QUESTION_IDS;
function otherSolutions(c, items) {
  // list up to 5 perfect assignments (for a helpful failure message)
  const rec = (n, its) => {
    if (n.kind === 'leaf') return its.every((i) => i.label === n.truck) ? [[]] : [];
    const out = [];
    for (const q of ALLQ) {
      const f = QUESTIONS.find((x) => x.id === q).f;
      const y = [], no = []; for (const it of its) (f(it) ? y : no).push(it);
      const sn = rec(n.no, no); if (!sn.length) continue;
      const sy = rec(n.yes, y); if (!sy.length) continue;
      for (const a of sn.slice(0, 5)) for (const b of sy.slice(0, 5)) out.push([[n.idx, q], ...a, ...b]);
    }
    return out;
  };
  return rec(c.root, items).slice(0, 5).map((sol) => { const m = Object.fromEntries(sol); return c.gates.map((g) => m[g.idx] ?? '*').join(' '); });
}

test('smistamento: 12-15 levels, well formed (items, trucks, leaves, limits)', () => {
  assert.ok(LEVELS.length >= 12 && LEVELS.length <= 15, `${LEVELS.length} levels`);
  assert.equal(new Set(LEVELS.map((l) => l.id)).size, LEVELS.length, 'unique ids');
  assert.equal(QUESTIONS.length, 18);
  assert.ok(!QUESTIONS.some((q) => q.id === 'grande'), 'size is not a feature any more');
  let prevGates = 0, maxGates = 0;
  LEVELS.forEach((lv, i) => {
    const c = compile(lv.tree);
    for (const t of lv.trucks) assert.ok(TRUCKS[t], `${lv.id}: unknown truck ${t}`);
    assert.equal(new Set(lv.trucks).size, lv.trucks.length, `${lv.id}: truck listed twice`);
    for (const leaf of c.leaves) assert.ok(lv.trucks.includes(leaf.truck), `${lv.id}: leaf truck ${leaf.truck} not in trucks`);
    for (const t of lv.trucks) assert.ok(c.leaves.some((l) => l.truck === t), `${lv.id}: truck ${t} has no pipe`);
    for (const g of c.gates) assert.ok(ALLQ.includes(g.q), `${lv.id}: unknown question ${g.q}`);
    for (const [str, label, n = 1] of lv.items) {
      parseItem(str);
      assert.ok(lv.trucks.includes(label), `${lv.id}: item label ${label} is not a truck of the level`);
      assert.ok(Number.isInteger(n) && n >= 1);
    }
    assert.ok(c.gates.length <= 9, `${lv.id}: at most 9 gates`);
    assert.ok(treeDepth(c.root) <= 5, `${lv.id}: depth at most 5`);
    assert.ok(lv.trucks.length <= 6, `${lv.id}: at most 6 trucks`);
    const perRow = {};
    for (const g of c.gates) perRow[g.depth] = (perRow[g.depth] || 0) + 1;
    assert.ok(Math.max(...Object.values(perRow)) <= 5, `${lv.id}: at most 5 gates per row`);
    assert.ok(c.gates.length >= prevGates - 2, `${lv.id}: no big drop in size`);
    prevGates = c.gates.length; maxGates = Math.max(maxGates, c.gates.length);
    if (i === 0) assert.equal(c.gates.length, 1, 'level 1 has one gate');
  });
  assert.ok(maxGates >= 7, 'the biggest level has 7-9 gates');
  assert.ok(LEVELS.some((lv) => treeDepth(compile(lv.tree).root) >= 4), 'some deep trees');
});

test('smistamento: item model (big = heavy, lone animals, attached worm/snail)', () => {
  const q = (id, str) => QUESTIONS.find((x) => x.id === id).f(parseItem(str));
  assert.ok(q('pesante', 'mela rosso grande') && !q('pesante', 'mela rosso'), 'big means heavy');
  for (const a of ['ape giallo', 'farfalla arancione', 'coccinella rosso', 'lumaca marrone', 'verme rosso']) {
    assert.ok(q('vivo', a), `${a} is alive`);
    for (const t of ['mela', 'pera', 'patata', 'pomodoro', 'carota']) assert.ok(!q(t, a), `${a} is not a ${t}`);
  }
  assert.ok(!q('vivo', 'mela rosso verme') && !q('vivo', 'patata marrone lumaca'), 'produce with an animal is not alive');
  assert.ok(q('verme', 'verme rosso') && q('verme', 'mela rosso verme') && !q('verme', 'lumaca marrone'));
  assert.ok(q('lumaca', 'lumaca marrone') && q('lumaca', 'carota arancione lumaca') && !q('lumaca', 'verme rosso'));
  assert.ok(q('carota', 'carota giallo strano sporco') && q('strano', 'carota giallo strano sporco') && q('sporco', 'carota giallo strano sporco'));
  assert.throws(() => parseItem('ape giallo sporco'), /lone animal/);
  assert.throws(() => parseItem('mela rosso leggero'), /unknown token/);
  // every animal and every flag appears in some level
  const all = LEVELS.flatMap((lv) => lv.items.map(([str]) => parseItem(str)));
  for (const t of ['ape', 'farfalla', 'coccinella', 'lumaca', 'verme', 'carota']) assert.ok(all.some((it) => it.t === t), `${t} appears`);
  for (const f of ['dirty', 'odd', 'worm', 'snail', 'rot']) assert.ok(all.some((it) => it[f] && !it.alive), `produce with ${f} appears`);
  // helpers go to the orto, worms and snails to the hens (the story behind the trucks)
  for (const lv of LEVELS) for (const [str, label] of lv.items) {
    const it = parseItem(str);
    if (['ape', 'farfalla', 'coccinella'].includes(it.t)) assert.equal(label, 'orto', `${lv.id}: ${str}`);
    if (it.t === 'verme' || it.t === 'lumaca') assert.equal(label, 'galline', `${lv.id}: ${str}`);
  }
  for (const gone of ['succo', 'passata', 'prato']) assert.ok(!TRUCKS[gone], `${gone} truck removed`);
  for (const t of ['lavaggio', 'brutti', 'orto', 'mercato', 'compost', 'galline']) assert.ok(TRUCKS[t], `${t} truck`);
});

test('smistamento: the solution sorts the training batch 100% and every leaf gets an item', () => {
  LEVELS.forEach((lv, i) => {
    const c = compile(lv.tree);
    const items = trainingBatch(lv, i + 1);
    const r = runBatch(c, solutionOf(c), items);
    assert.equal(r.right, r.total, `${lv.id}: solution ${r.right}/${r.total}`);
    for (const leaf of c.leaves) assert.ok(r.results.some((x) => x.leaf === leaf), `${lv.id}: leaf ${leaf.idx} (${leaf.truck}) gets no training item`);
  });
});

test('smistamento: EXACTLY ONE question assignment (of all 18 questions) sorts each training batch perfectly', () => {
  let literal = 0;
  LEVELS.forEach((lv, i) => {
    const c = compile(lv.tree);
    const items = trainingBatch(lv, i + 1);
    // exhaustive over all 18^gates assignments, factorised per subtree
    const n = countSolutions(c, items, ALLQ);
    assert.equal(n, 1, `${lv.id}: ${n} perfect assignments, e.g.\n        ${otherSolutions(c, items).join('\n        ')}\n        (gates in pre-order; solution: ${solutionOf(c).join(' ')})`);
    // literal brute force, one assignment at a time, where it is fast enough (18^5 = 1.9 million)
    if (c.gates.length <= 5) {
      const bf = bruteForce(c, items, ALLQ);
      assert.equal(bf.tried, ALLQ.length ** c.gates.length);
      assert.equal(bf.found.length, 1, `${lv.id}: brute force found ${bf.found.length}`);
      assert.deepEqual(bf.found[0], solutionOf(c));
      literal++;
    }
  });
  // the factorised count agrees with the literal brute force on small synthetic trees too
  const c3 = compile(LEVELS.find((l) => l.id === 'verme').tree);
  const items = trainingBatch(LEVELS.find((l) => l.id === 'verme'), 7).slice(0, 3);
  assert.equal(countSolutions(c3, items, ALLQ), bruteForce(c3, items, ALLQ, 1e9).found.length, 'count = brute force');
  console.log(`      literal brute force on ${literal} levels, factorised exhaustive count on all ${LEVELS.length}`);
});

test('smistamento: the correct tree scores 100% on generated test batches (same kinds, new mix)', () => {
  LEVELS.forEach((lv, i) => {
    const c = compile(lv.tree);
    const kinds = new Set(lv.items.map(([str, label]) => `${itemKey(parseItem(str))}>${label}`));
    const size = lv.items.reduce((s, x) => s + (x[2] || 1), 0);
    const r = rng(1000 + i);
    for (let k = 0; k < 300; k++) {
      const batch = testBatch(lv, r);
      assert.equal(batch.length, lv.testSize || size);
      for (const it of batch) assert.ok(kinds.has(`${itemKey(it)}>${it.label}`), `${lv.id}: test item of a new kind`);
      const res = runBatch(c, solutionOf(c), batch);
      assert.equal(res.right, res.total, `${lv.id}: test ${res.right}/${res.total}`);
    }
  });
});

test('smistamento: wrong items always have a gate to blame; accuracy counts', () => {
  const r = rng(7);
  LEVELS.forEach((lv, i) => {
    const c = compile(lv.tree);
    const items = trainingBatch(lv, i + 1);
    for (let k = 0; k < 200; k++) {
      const assign = c.gates.map(() => ALLQ[Math.floor(r() * ALLQ.length)]);
      const res = runBatch(c, assign, items);
      assert.equal(res.right, res.results.filter((x) => x.ok).length);
      for (const x of res.results) {
        if (x.ok) continue;
        assert.ok(x.blame >= 0, `${lv.id}: wrong item without a guilty gate`);
        assert.ok(x.path.some((p) => p.gate.idx === x.blame), 'the guilty gate is on the path');
      }
    }
  });
});

test('smistamento: every truck symbol shows only what goes into that truck', () => {
  for (const lv of LEVELS) {
    for (const id of lv.trucks) {
      const spec = truckSpec(id, lv.items);
      const routed = lv.items.filter(([, l]) => l === id).map(([str]) => parseItem(str));
      const produce = routed.filter((it) => !it.alive);
      if (['produce', 'scale', 'wash', 'odd'].includes(spec.kind)) assert.ok(spec.show.length > 0, `${lv.id}/${id}: symbol shows something`);
      for (const x of spec.show) {
        const match = produce.filter((it) => it.t === x.t && it.c === x.c && (!x.dirty || it.dirty) && (!x.odd || it.odd));
        assert.ok(match.length > 0, `${lv.id}/${id}: symbol shows ${x.t} ${x.c}${x.dirty ? ' sporco' : ''}${x.odd ? ' strano' : ''}, but none goes in`);
      }
      if (spec.kind === 'produce') {
        // single-type trucks: every type that goes in is shown, with its colours (up to 3)
        const types = new Set(produce.map((it) => it.t));
        for (const t of types) assert.ok(spec.show.some((x) => x.t === t), `${lv.id}/${id}: ${t} goes in but isn't shown`);
        const colours = new Set(produce.map((it) => it.c));
        assert.ok(spec.show.length === Math.min(3, colours.size), `${lv.id}/${id}: shows ${spec.show.length} of ${colours.size} colours`);
      }
      if (spec.kind === 'scale') {
        const types = new Set(produce.map((it) => it.t));
        assert.ok(spec.show.length === Math.min(2, types.size), `${lv.id}/${id}: scale shows the level's produce types`);
        for (const it of produce) assert.equal(it.heavy, id === 'grandi', `${lv.id}/${id}: ${it.t} weight fits the scale`);
      }
      if (spec.kind === 'fixed') assert.equal(spec.show.length, 0);
    }
  }
});

test('smistamento: pipe colours differ within every level; lone animals look like their colour', () => {
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const dist = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
  for (const lv of LEVELS) {
    for (const t of lv.trucks) assert.ok(PIPE_COLOUR[t], `${t}: pipe colour`);
    for (const a of lv.trucks) for (const b of lv.trucks) {
      if (a < b) assert.ok(dist(PIPE_COLOUR[a], PIPE_COLOUR[b]) > 45, `${lv.id}: pipes ${a} and ${b} too similar`);
    }
  }
  // the drawings: a bee is yellow, a ladybird and a lone worm are red; butterflies and snails are
  // drawn in their own colour, so any colour is fine for them
  const DRAWN = { ape: 'giallo', coccinella: 'rosso', verme: 'rosso' };
  for (const lv of LEVELS) for (const [str] of lv.items) {
    const it = parseItem(str);
    if (DRAWN[it.t]) assert.equal(it.c, DRAWN[it.t], `${lv.id}: ${str} must be ${DRAWN[it.t]}`);
  }
});

test('smistamento: after failed tries only the truly wrong (or empty) gates are marked', () => {
  const c = compile(LEVELS.find((l) => l.id === 'verme').tree);   // rosso, marcio, verme
  assert.deepEqual(wrongGates(c, ['rosso', 'marcio', 'verme']), []);
  assert.deepEqual(wrongGates(c, ['rosso', 'verme', 'verme']), [1]);
  assert.deepEqual(wrongGates(c, ['verde', 'marcio', null]), [0, 2]);
  // the failure counter is saved per level and survives a reload
  const base = { playerId: '11111111-2222-4333-8444-555555555555', coins: 0 };
  const s = sanitize({ ...base, sort: { ...defaultSort(), fails: { verme: 3, nope: 2, marce: -1, lumache: 'x' } } }).sort;
  assert.deepEqual(s.fails, { verme: 3 });
});

test('smistamento: layout fits 360 px without horizontal scrolling', () => {
  for (const W of [344, 360, 468]) {
    LEVELS.forEach((lv) => {
      const c = compile(lv.tree);
      layoutTree(c, W, { top: 0, rowH: 76, pad: 6 });
      for (const n of [...c.gates, ...c.leaves]) assert.ok(n.x >= 6 && n.x <= W - 6, `${lv.id}: node inside ${W}px`);
      for (const a of c.gates) for (const b of c.gates) {
        if (a !== b && a.depth === b.depth) assert.ok(Math.abs(a.x - b.x) >= 54, `${lv.id}: gates overlap at ${W}px`);
      }
      for (const a of c.gates) for (const l of c.leaves) {
        if (l.depth === a.depth) assert.ok(Math.abs(a.x - l.x) >= 30, `${lv.id}: gate and pipe mouth overlap`);
      }
      const xs = c.leaves.map((l) => l.x);
      for (let k = 1; k < xs.length; k++) assert.ok(xs[k] - xs[k - 1] >= 30, `${lv.id}: pipes too close at ${W}px`);
      // a pipe goes straight down from its leaf: it must not pass through a gate below it
      for (const l of c.leaves) for (const g of c.gates) {
        if (g.depth > l.depth) assert.ok(Math.abs(g.x - l.x) > 23 + 6, `${lv.id}: pipe through a gate`);
      }
    });
  }
});

test('smistamento: sensors, level locks, prices', () => {
  const free = QUESTIONS.filter((q) => !q.sensor).map((q) => q.group);
  assert.deepEqual([...new Set(free)], ['colore', 'tipo', 'sporco', 'lumaca'], 'colour, type, soil and snail are free');
  for (const s of SENSORS) {
    assert.ok(QUESTIONS.some((q) => q.id === s.q && q.sensor === s.id));
    assert.ok(Number.isInteger(CONFIG.SORT.SENSOR_COST[s.id]) && CONFIG.SORT.SENSOR_COST[s.id] > 0, `price for ${s.id}`);
  }
  assert.ok(questionUnlocked('rosso', []) && questionUnlocked('patata', []) && !questionUnlocked('vivo', []));
  assert.deepEqual(requiredSensors(0), []);
  assert.deepEqual(requiredSensors(1), []);
  let s = defaultSort();
  assert.ok(levelStatus(s, 0).playable && !levelStatus(s, 1).open, 'only level 1 open at the start');
  s.solved = LEVELS.slice(0, 2).map((l) => l.id);
  assert.ok(levelStatus(s, 2).open && !levelStatus(s, 2).playable, 'level 3 needs the rot detector');
  assert.deepEqual(levelStatus(s, 2).missing, ['naso']);
  s.sensors = ['naso'];
  assert.ok(levelStatus(s, 2).playable);
  assert.equal(startLevel(s), 2);
  // every sensor is needed by some level
  for (const sen of SENSORS) assert.ok(LEVELS.some((_, i) => requiredSensors(i).includes(sen.id)), `${sen.id} is used`);
  assert.equal(CONFIG.SORT.UNLOCK_COST, 100);
  assert.ok(CONFIG.SORT.hintCost(1) > CONFIG.SORT.hintCost(0), 'hint price rises');
  assert.equal(CONFIG.SORT.pay(1), 7);
});

test('smistamento: saves migrate (no "sort"; older levels; calibro refund) and are sanitised', () => {
  const base = { playerId: '11111111-2222-4333-8444-555555555555', coins: 3, levels: { scanner: 2, belt: 2, truck: 4 } };
  const old = sanitize(base);
  assert.deepEqual(old.sort, defaultSort(), 'save without minigame 2 gets an empty progress');
  assert.equal(old.coins, 3);
  // a save from the first version of the levels (no levelsVersion), with the removed calibro
  const v1 = { unlocked: true, solved: ['rosse-verdi', 'marce'], current: 'marce', sensors: ['naso', 'calibro', 'bilancia'], hints: 2, hintsBought: 3,
    lente: true, fast: true, boards: { 'rosse-verdi': ['rosso'] }, hinted: { 'rosse-verdi': [0] }, seenHelp: true };
  const m = sanitize({ ...base, sort: v1 });
  assert.equal(m.coins, 3 + CONFIG.SORT.CALIBRO_REFUND, 'calibro refunded');
  assert.deepEqual(m.sort.sensors, ['naso', 'bilancia'], 'other sensors kept');
  assert.deepEqual(m.sort.solved, [], 'level progress starts over');
  assert.equal(m.sort.current, null);
  assert.deepEqual(m.sort.boards, {});
  assert.ok(m.sort.unlocked && m.sort.lente && m.sort.fast && m.sort.seenHelp && m.sort.hints === 2 && m.sort.hintsBought === 3);
  const again = sanitize(JSON.parse(JSON.stringify(m)));
  assert.equal(again.coins, m.coins, 'refund only once');
  assert.deepEqual(again.sort, m.sort, 'round trip');
  // a current save is kept and cleaned
  const good = { ...defaultSort(), unlocked: true, solved: ['rosse-verdi', 'nope'], current: 'marce', sensors: ['naso', 'laser'],
    fast: 'yes', boards: { 'rosse-verdi': ['rosso'], 'tre-camion': ['marcio', 'xx'], marce: ['a', 'b'] }, hinted: { 'rosse-verdi': [0, 5] } };
  const s = sanitize({ ...base, sort: good }).sort;
  assert.deepEqual(s.solved, ['rosse-verdi']);
  assert.equal(s.current, 'marce');
  assert.deepEqual(s.sensors, ['naso']);
  assert.equal(s.fast, false);
  assert.deepEqual(s.boards, { 'rosse-verdi': ['rosso'], 'tre-camion': ['marcio', null] }, 'boards of the wrong length are dropped');
  assert.deepEqual(s.hinted, { 'rosse-verdi': [0] });
  assert.deepEqual(sanitizeSort('garbage'), defaultSort());
});

test('smistamento: no emoji in minigame 2; no L3 words in minigame 1; no "bias"', () => {
  const emoji = /\p{Extended_Pictographic}/u;
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  for (const f of ['js/sorting/trucks.js', 'js/sorting/questions.js', 'js/sorting/levels.js', 'js/sorting/tree.js', 'js/sorting/progress.js', 'js/sorting/art.js', 'js/sorting/game.js', 'js/sorting/shop.js']) {
    const src = read(f);
    const m = src.match(emoji);
    assert.ok(!m, `${f}: emoji ${m && m[0]}`);
    assert.ok(!/\bbias\b/i.test(src), `${f}: says "bias"`);
  }
  const html = read('index.html');
  const sortHtml = html.slice(html.indexOf('id="screen-sort"'), html.indexOf('SHEETS AND MODALS'));
  assert.ok(sortHtml.length > 100 && !emoji.test(sortHtml), 'sorting screen HTML has no emoji');
  const weighHtml = html.slice(html.indexOf('id="screen-weigh"'), html.indexOf('SORTING STATION'));
  const L3 = /classificazione|etichett|albero di decisione|addestramento|accuratezza/i;
  assert.ok(!L3.test(weighHtml), 'weighing screen HTML');
  for (const f of ['js/weighing/game.js', 'js/weighing/farmers.js', 'js/weighing/round.js']) assert.ok(!L3.test(read(f)), `${f} uses an L3 word`);
  // the weighing help text in main.js
  const main = read('js/main.js');
  const help = main.slice(main.indexOf('function showHelp'), main.indexOf('// ------------------------------------------------------------ shop'));
  assert.ok(help.length > 100 && !L3.test(help), 'weighing help');
});

// ------------------------------------------------------------------ minigame 3: Il frutteto (reworked)
test('frutteto: 12 levels + endless, straight & circular fences, unique ids', () => {
  assert.equal(ORCHARD_LEVELS.length, 12);
  assert.equal(new Set(ORCHARD_LEVELS.map((l) => l.id)).size, ORCHARD_LEVELS.length);
  for (const lv of ORCHARD_LEVELS) {
    assert.ok(lv.fences >= 1 && lv.fences <= 3, lv.id);
    assert.ok(lv.truth.length <= lv.fences, `${lv.id}: true fences fit`);
    assert.ok(lv.pass > 0.6 && lv.pass <= 1, lv.id);
  }
  assert.ok(ORCHARD_LEVELS.some((l) => l.tools.includes('circle')), 'later levels unlock circular fences');
  for (let n = 1; n <= 8; n++) {
    const e = makeEndlessLevel(n);
    const { train, test: te } = O.makeDataset(e, n);
    assert.ok(O.bestScore(e, train, te) >= e.pass, `endless #${n} solvable`);
  }
});

test('frutteto: train/test datasets, true fences pass test, no fence fails', () => {
  for (const lv of ORCHARD_LEVELS) {
    for (let seed = 1; seed <= 12; seed++) {
      const { train, test: te } = O.makeDataset(lv, seed);
      assert.equal(train.length, lv.n, `${lv.id}: train size`);
      assert.equal(te.length, lv.testN, `${lv.id}: test size`);
      const best = O.bestScore(lv, train, te);
      assert.ok(best >= lv.pass, `${lv.id} seed ${seed}: best ${best} < pass ${lv.pass}`);
      assert.ok(O.evaluateTrainTest(train, te, []).test.score < lv.pass, `${lv.id}: empty fences fail`);
      assert.equal(O.starsFor(lv, best, best), 3);
    }
  }
});

test('frutteto: line + circle evaluation, handles, stars, multi-option lab saves & Foggy Orchard scout', () => {
  const items = [{ x: 0.2, y: 0.5, c: 'tree' }, { x: 0.3, y: 0.5, c: 'tree' }, { x: 0.8, y: 0.5, c: 'goat' }, { x: 0.25, y: 0.2, c: 'goat' }];
  const e = O.evaluate(items, [{ type: 'line', x1: 0.5, y1: 0, x2: 0.5, y2: 1 }]);
  assert.equal(e.pieces.size, 2);
  assert.deepEqual(e.wrong, [3]);
  assert.equal(e.score, 0.75);
  const cEv = O.evaluate(
    [{ x: 0.5, y: 0.5, c: 'tree' }, { x: 0.55, y: 0.5, c: 'tree' }, { x: 0.1, y: 0.1, c: 'goat' }, { x: 0.9, y: 0.9, c: 'goat' }],
    [{ type: 'circle', mx: 0.5, my: 0.5, r: 0.25 }],
  );
  assert.equal(cEv.score, 1);
  assert.ok(O.lineHandles({ type: 'line', x1: 0.4, y1: 0.5, x2: 0.6, y2: 0.5 }).length === 2);

  // Station 4 Tab 2: Foggy Orchard (10 levels + Infinity Mode, active sampling + rotation + exponential streak pay)
  assert.equal(SCOUT_LEVELS.length, 11);
  assert.equal(new Set(SCOUT_LEVELS.map((l) => l.id)).size, 11);
  assert.ok(SCOUT_LEVELS[SCOUT_LEVELS.length - 1].endless, 'last Foggy Orchard entry is Infinity Mode');
  assert.equal(scoutStreakPay(1), 5);
  assert.equal(scoutStreakPay(2), 10);
  assert.equal(scoutStreakPay(5), 80);
  assert.ok(makeEndlessScoutLevel(1).endless, 'procedural endless Foggy Orchard generator works');
  assert.notEqual(rotZone(SCOUT_LEVELS[0], 0.2, 0.2, 0), rotZone(SCOUT_LEVELS[0], 0.2, 0.2, 2), 'rotZone rotates ground truth on restart');
  for (let i = 0; i < SCOUT_LEVELS.length; i++) {
    const lv = SCOUT_LEVELS[i];
    const testPts = makeScoutTest(lv, i + 1, 0);
    assert.ok(testPts.length >= 24, `${lv.id}: test map populated`);
    const samples = testPts.slice(0, lv.budget).map((p) => ({ x: p.x, y: p.y, c: rotZone(lv, p.x, p.y, 0) }));
    const emptyRes = evaluateScout(lv, [], samples, testPts);
    assert.ok(!emptyRes.pass, `${lv.id}: 0 fences must fail (got ${emptyRes.acc})`);
  }

  const lab = sanitizeLab({
    levelsVersion: 3, unlocked: true, option: 'scout',
    options: { scout: { passed: [SCOUT_LEVELS[0].id], stars: { [SCOUT_LEVELS[0].id]: 3 }, current: SCOUT_LEVELS[1].id } },
  });
  assert.equal(lab.option, 'scout');
  assert.deepEqual(lab.options.scout.passed, [SCOUT_LEVELS[0].id]);
  assert.ok(O.levelOpen(lab.options.scout, 1, SCOUT_LEVELS) && !O.levelOpen(lab.options.scout, 2, SCOUT_LEVELS));
  assert.ok(O.levelOpen(lab.options.scout, 5, SCOUT_LEVELS, true), 'testMode unlocks all levels');
});

// ------------------------------------------------------------------ La piazza (reworked: 48 cards, 4 rounds)
test('piazza: 48 cards well formed; 4 rounds (2-way and 3-way); Catalogo saves', () => {
  const sprites = JSON.parse(readFileSync(new URL('../assets/ui/sprites.json', import.meta.url), 'utf8'));
  const wSprites = JSON.parse(readFileSync(new URL('../assets/weigh/sprites.json', import.meta.url), 'utf8'));
  assert.equal(CARDS.length, 48);
  assert.equal(new Set(CARDS.map((c) => c.id)).size, CARDS.length);
  for (const c of CARDS) {
    assert.ok(sprites[`qz_${c.icon}`], `${c.id}: sprite qz_${c.icon}`);
    assert.ok(VILLAGERS[c.who] && wSprites[VILLAGERS[c.who].sprite], `${c.id}: villager ${c.who}`);
    assert.ok(CHOICES[c.answer], `${c.id}: valid choice ${c.answer}`);
    assert.ok(c.title.length <= 75 && c.why.length <= 110, `${c.id}: concise texts`);
  }
  for (let ri = 0; ri < ROUNDS.length; ri++) {
    const rd = ROUNDS[ri];
    for (let seed = 1; seed <= 15; seed++) {
      const cards = Q.drawRound(ri, seed);
      assert.equal(cards.length, CONFIG.QUIZ.CARDS);
      assert.equal(new Set(cards.map((c) => c.id)).size, cards.length, 'no duplicate in round');
      assert.ok(cards.every((c) => c.lvl === rd.lvl && rd.choices.includes(c.answer)));
    }
  }
  const c0 = Q.drawRound(2, 1);
  assert.equal(Q.score(c0, c0.map((c) => c.answer)).right, 10);
  assert.equal(Q.score(c0, c0.map(() => null)).missed.length, 10);
  const qs = sanitizeQuiz({ ...defaultQuiz(), passed: ['giro1'], seen: ['vite', 'nope', 'vite'] });
  assert.deepEqual(qs.seen, ['vite']);
});

// ------------------------------------------------------------------ Station 4 Tab 1: Dataset Curation (10 multi-theme levels)
test('frutteto tab 1 (dataset curation): 10 multi-theme levels, no fake apple direction, min 4-5 cards, balanced sets pass', () => {
  assert.equal(BIAS_LEVELS.length, 10);
  assert.equal(new Set(BIAS_LEVELS.map((l) => l.id)).size, 10);
  const themes = new Set(BIAS_LEVELS.map((l) => l.theme));
  assert.ok(themes.has('wolf') && themes.has('apple') && themes.has('insect') && themes.has('vehicle'), '4 diverse themes');

  // Cannot win with only 2 training cards!
  const lv0 = BIAS_LEVELS[0];
  assert.equal(minCardsFor(lv0), 4);
  const twoOnly = [lv0.album[0], lv0.album[6]];
  assert.ok(!evaluateBias(lv0, twoOnly).pass, '2 training cards must NEVER win a level');

  // Apples: sticker-biased set fails (and NEVER claims a direction shortcut!), while balanced 4-card apple set passes 6/6!
  const appleLv = BIAS_LEVELS.find((l) => l.id === 'b_mele_cassette');
  const naiveApples = [
    ...appleLv.album.filter((p) => p.cls === 'pos' && p.tag === 'none').slice(0, 3),
    ...appleLv.album.filter((p) => p.cls === 'neg' && p.tag === 'sticker').slice(0, 3),
  ];
  const naiveRes = evaluateBias(appleLv, naiveApples);
  assert.ok(!naiveRes.pass, 'b_mele_cassette: sticker-biased dataset should fail');
  assert.ok(naiveRes.results.every((r) => !/direzione|direction/i.test(r.reason)), 'apples must never claim direction shortcut');

  const balanced4Apples = ['r1', 'r4', 'f3', 'f4'].map((id) => appleLv.album.find((p) => p.id === id));
  const balRes = evaluateBias(appleLv, balanced4Apples);
  assert.ok(balRes.pass && balRes.right === 6, `balanced 4-card apple set must pass 6/6 (got ${balRes.right}/6)`);

  for (const lv of BIAS_LEVELS) {
    const clean = lv.album.filter((p) => !p.badLabel);
    const pos = clean.filter((p) => p.cls === 'pos');
    const neg = clean.filter((p) => p.cls === 'neg');
    const half = Math.floor(lv.budget / 2);
    const pickDiverse = (arr, k) => {
      const out = [], seenBg = new Set(), seenAnim = new Set(), seenCoat = new Set(), seenTag = new Set(), seenZoom = new Set(), seenDir = new Set();
      const rest = arr.slice();
      while (out.length < k && rest.length) {
        rest.sort((a, b) => {
          const score = (x) => (seenBg.has(x.bg) ? 0 : 3) + (seenAnim.has(x.animal) ? 0 : 3) + (seenCoat.has(x.coat) ? 0 : 2)
            + (seenTag.has(x.tag) ? 0 : 3) + (seenZoom.has(x.zoom) ? 0 : 2) + (seenDir.has(x.dir) ? 0 : 1);
          return score(b) - score(a);
        });
        const x = rest.shift();
        out.push(x); seenBg.add(x.bg); seenAnim.add(x.animal); seenCoat.add(x.coat); seenTag.add(x.tag); seenZoom.add(x.zoom); seenDir.add(x.dir);
      }
      return out;
    };
    const picked = [...pickDiverse(pos, half), ...pickDiverse(neg, lv.budget - half)];
    const res = evaluateBias(lv, picked);
    assert.ok(res.pass, `${lv.id}: balanced selection scored ${res.right}/${res.total} (need ${lv.pass})`);
  }
});

// ------------------------------------------------------------------ Station 5: Loss Functions (RL without signposts, Illustrated Stakes)
test('pascolo tab 1 (RL robot pastore): 9 levels, no curiosity/signposts, Level 3 wolf always attacks at wolf=0', () => {
  assert.equal(RL_LEVELS.length, 9);
  assert.equal(new Set(RL_LEVELS.map((l) => l.id)).size, 9);
  assert.ok(RL_LEVELS.every((l) => l.treats === 0), 'signposts removed from all RL levels');
  const tradeoffs = RL_LEVELS.filter((l) => l.maxMud > 0);
  assert.deepEqual(tradeoffs.map((l) => l.id), ['r_batteria', 'r_bivio', 'r_tempesta']);

  const lupoLv = RL_LEVELS[2];
  assert.equal(lupoLv.id, 'r_lupo');
  const agLupoZero = createAgent(lupoLv);
  trainEpisodes(lupoLv, agLupoZero, { mud: 0, wolf: 0, eps: lupoLv.defaults.eps }, 200, []);
  const resLupoZero = runGreedyPolicy(lupoLv, agLupoZero);
  assert.ok(!resLupoZero.pass && resLupoZero.wolfHit, `r_lupo: wolf=0 must hit the wolf (got wolfHit=${resLupoZero.wolfHit}, reached=${resLupoZero.reached})`);

  for (const lv of RL_LEVELS) {
    assert.ok(lv.battery > 0, `${lv.id}: has battery limit`);
    const ag = createAgent(lv);
    const mud = lv.maxMud > 0 ? -2 : -6;
    trainEpisodes(lv, ag, { mud, wolf: -18, eps: lv.defaults.eps }, 200, []);
    const res = runGreedyPolicy(lv, ag);
    assert.ok(res.pass, `${lv.id}: RL failed (reached=${res.reached}, mud=${res.mudHits}, wolf=${res.wolfHit}, battDead=${res.batteryDead}, steps=${res.steps}/${lv.battery})`);
    if (lv.maxMud === 0) assert.equal(res.washFee, 0, `${lv.id}: spotless arrival has no wash fee`);
    else assert.equal(res.washFee, 2, `${lv.id}: 1-mud trade-off incurs -2 wash fee`);
  }

  for (const lv of tradeoffs) {
    const agMax = createAgent(lv);
    trainEpisodes(lv, agMax, { mud: -6, wolf: -18, eps: lv.defaults.eps }, 200, []);
    const rMax = runGreedyPolicy(lv, agMax);
    assert.ok(!rMax.pass && rMax.batteryDead, `${lv.id}: mud=-6 must run out of battery (got steps=${rMax.steps}/${lv.battery})`);

    const agZero = createAgent(lv);
    trainEpisodes(lv, agZero, { mud: 0, wolf: -18, eps: lv.defaults.eps }, 200, []);
    const rZero = runGreedyPolicy(lv, agZero);
    assert.ok(!rZero.pass && rZero.tooMuddy, `${lv.id}: mud=0 must fail for too much mud (got mud=${rZero.mudHits})`);
  }
});

test('training tab 1 (Illustrated Stakes & Loss): comes before RL, 3 randomized rounds of 4/4 from 12 scenarios', () => {
  assert.deepEqual(HERD_OPTION_IDS, ['stakes', 'rl'], 'Stakes & Loss comes before Sheepdog RL');
  assert.equal(STAKES_ROUNDS.length, 3);
  assert.equal(STAKES_LEVELS.length, 12);
  assert.equal(new Set(STAKES_LEVELS.map((l) => l.id)).size, 12);
  const rd0 = drawStakesRound(0, 42);
  assert.equal(rd0.length, 4);
  assert.equal(new Set(rd0.map((c) => c.id)).size, 4, '4 distinct scenarios in a round');
  for (const lv of STAKES_LEVELS) {
    assert.ok(lv.answer === 'A' || lv.answer === 'B', `${lv.id}: valid answer`);
    assert.ok(lv.heavy < lv.light, `${lv.id}: heavy loss more negative than light`);
    const good = evaluateStakes(lv, lv.answer);
    assert.ok(good.pass && good.stars === 3, `${lv.id}: right choice passes with 3 stars`);
    const bad = evaluateStakes(lv, lv.answer === 'A' ? 'B' : 'A');
    assert.ok(!bad.pass, `${lv.id}: wrong choice fails`);
  }
});

// ------------------------------------------------------------------ Station 6: Data Cleaning (Sensors first, then Mystery Flock)
test('data cleaning (2 tabs — Sensors first, then Mystery Flock): all levels solvable, counts hidden on Sensors Lv 3-8', () => {
  assert.deepEqual(FLOCK_OPTION_IDS, ['sensors', 'flock'], 'Sensors comes before Flock');
  assert.equal(ANOMALY_LEVELS.length, 9);
  assert.equal(new Set(ANOMALY_LEVELS.map((l) => l.id)).size, 9);
  const st = defaultFlock();
  assert.equal(flockComplete(st), false, 'incomplete station');
  assert.equal(SENSOR_LEVELS.length, 8);
  assert.equal(new Set(SENSOR_LEVELS.map((l) => l.id)).size, 8);
  SENSOR_LEVELS.forEach((lv, i) => {
    const emptyRes = evaluateSensors(lv, new Set(), new Map());
    assert.ok(!emptyRes.pass, `${lv.id}: untouched broken sensors must fail`);
    const dis = new Set(lv.channels.filter((c) => c.status !== 'ok').map((c) => c.id));
    const rem = new Map(lv.channels.filter((c) => c.badIdx?.length).map((c) => [c.id, new Set(c.badIdx)]));
    const cleanRes = evaluateSensors(lv, dis, rem);
    assert.ok(cleanRes.pass && cleanRes.stars === 3, `${lv.id}: exact cleaning passes with 3 stars`);
    if (i >= 2) {
      assert.ok(!/\b[12]\b/.test(lv.story) && !/\b[12]\b/.test(lv.storyEn), `${lv.id}: levels 3-8 must not leak bad counts`);
    }
    st.options.sensors.passed.push(lv.id);
  });
  for (let i = 0; i < ANOMALY_LEVELS.length; i++) {
    const lv = ANOMALY_LEVELS[i];
    const items = makeFlock(lv, i + 1);
    const [ax, ay] = lv.signal;
    const flags = lv.k > 0 ? lv.groups.map((g) => ({ x: g.c[ax], y: g.c[ay] })) : [];
    const marked = new Set(items.filter((it) => it.anomaly).map((it) => it.id));
    const res = evaluateAnomaly(lv, items, ax, ay, flags, marked);
    assert.ok(res.pass, `${lv.id}: acc=${res.clusterAcc}, anom=${res.anomFound}/${lv.anomaliesCount}`);
    st.options.flock.passed.push(lv.id);
  }
  assert.equal(flockComplete(st), true, 'completing both Sensors and Flock completes Data Cleaning');
});

// ------------------------------------------------------------------ Station 7: Model Tuning (5 Systematic k-NN FIRST + 8 Tree Splits + Infinity Mode)
test('model tuning (5 systematic k-NN first + 8 tree splits + Tree Infinity Mode): exponential streak pay & clear sweet spots', () => {
  assert.equal(CAPACITY_LEVELS.length, 14);
  assert.equal(new Set(CAPACITY_LEVELS.map((l) => l.id)).size, 14);
  for (let i = 0; i < 5; i++) assert.equal(CAPACITY_LEVELS[i].mode, 'knn', `Level ${i + 1} must be Mushroom k-NN`);
  for (let i = 5; i < 13; i++) assert.ok(CAPACITY_LEVELS[i].mode === 'reg' || CAPACITY_LEVELS[i].mode === 'cls', `Level ${i + 1} must be Tree Splits`);
  assert.ok(CAPACITY_LEVELS[13].endless, 'Level 14 is Infinity Mode');
  assert.equal(streakPay(1), 5);
  assert.equal(streakPay(4), 40);
  assert.equal(streakPay(8), 640);
  // Endless generator ONLY produces 1D reg or 2D cls tree splits (NEVER k-NN!)
  for (let r = 1; r <= 12; r++) {
    const gen = makeEndlessTreeLevel(r);
    assert.ok(gen.lv.mode === 'reg' || gen.lv.mode === 'cls', `Infinity #${r} must be reg/cls, not knn`);
  }

  const mkR = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  // Forest Berries (cp_2d_linea): 8 splits and 16 splits must produce distinct trees!
  const fbIdx = CAPACITY_LEVELS.findIndex((l) => l.id === 'cp_2d_linea');
  const fbData = CAPACITY_LEVELS[fbIdx].gen(mkR((fbIdx + 1) * 4099 + 17));
  const fb8 = evaluateCapacity(CAPACITY_LEVELS[fbIdx], fbData, 8);
  const fb16 = evaluateCapacity(CAPACITY_LEVELS[fbIdx], fbData, 16);
  assert.ok(fb16.model.boxes.length > fb8.model.boxes.length, `cp_2d_linea: 16 splits (${fb16.model.boxes.length}) must split further than 8 (${fb8.model.boxes.length})`);

  for (let i = 0; i < 13; i++) {
    const lv = CAPACITY_LEVELS[i];
    const data = lv.gen(mkR((i + 1) * 4099 + 17));
    if (lv.mode === 'knn') {
      const passingKs = KNN_K_VALUES.filter((k) => evaluateCapacity(lv, data, k).pass);
      assert.ok(passingKs.length >= 1 && passingKs.length <= 3, `${lv.id}: expected 1-3 clear passing ks out of 8, got [${passingKs}]`);
    } else {
      const caps = Array.from({ length: lv.maxCap }, (_, k) => k + 1);
      const results = caps.map((c) => evaluateCapacity(lv, data, c));
      assert.ok(results.some((r) => r.pass), `${lv.id}: at least one split count passes`);
      assert.ok(results.some((r) => !r.pass), `${lv.id}: bad split counts fail`);
    }
  }
});

test('saves: existing Stations 1-3 + coins/valley preserved 100%, and Stations 4-7 saves sanitize cleanly', () => {
  const existingPlayer = {
    playerId: '11111111-2222-4333-8444-555555555555',
    name: { e: 0, n: 0, a: 0, num: 12 },
    coins: 123,
    totalEarned: 456,
    farmersServed: 9,
    weighUnlocked: true,
    keys: ['weigh', 'sort', 'lab'],
    valley: ['girasoli', 'anatre'],
    levels: { belt: 4, truck: 5, scanner: 6 },
    quiz: { ...defaultQuiz(), passed: ['giro1', 'giro2'], best: { giro1: 10, giro2: 9 }, seen: ['vite'], current: 2 },
    sort: { ...defaultSort(), unlocked: true, solved: ['rosse-verdi', 'mele-patate'], sensors: ['naso'], current: 'marce' },
    testMode: false,
  };
  const migrated = sanitize(existingPlayer);
  assert.equal(migrated.coins, 123, 'coins untouched');
  assert.equal(migrated.totalEarned, 456, 'totalEarned untouched');
  assert.equal(migrated.farmersServed, 9, 'weighing progress untouched');
  assert.deepEqual(migrated.levels, { belt: 4, truck: 5, scanner: 6 }, 'weighing upgrades untouched');
  assert.deepEqual(migrated.valley, ['girasoli', 'anatre'], 'valley items untouched');
  assert.deepEqual(migrated.keys, ['weigh', 'sort', 'lab'], 'keys untouched');
  assert.deepEqual(migrated.quiz.passed, ['giro1', 'giro2'], 'quiz progress untouched');
  assert.deepEqual(migrated.sort.solved, ['rosse-verdi', 'mele-patate'], 'sorting progress untouched');
  assert.deepEqual(migrated.sort.sensors, ['naso'], 'sorting sensors untouched');

  // Removed greenhouse option cleanly falls back to first option ('stakes')
  const h = sanitizeHerd({
    levelsVersion: 4, unlocked: true, option: 'greenhouse',
    options: { rl: { passed: ['r_prato', 'nope'], stars: { r_prato: 5 }, current: 'r_fango' } },
  });
  assert.equal(h.option, 'stakes');
  assert.deepEqual(h.options.rl.passed, ['r_prato']);
  assert.equal(h.options.rl.stars.r_prato, 3);

  // Legacy herd.options.anomaly migrates cleanly into flock.options.flock
  const fl = sanitizeFlock(undefined, {
    levelsVersion: 2, unlocked: true,
    options: { anomaly: { passed: ['a_due', 'nope'], stars: { a_due: 3 }, current: 'a_assi' } },
  });
  assert.equal(fl.unlocked, true);
  assert.deepEqual(fl.options.flock.passed, ['a_due']);
  assert.equal(fl.options.flock.current, 'a_assi');

  // Misplaced flock IDs under options.sensors recover cleanly into options.flock
  const flRec = sanitizeFlock({
    levelsVersion: 3, unlocked: true, option: 'flock',
    options: {
      sensors: { passed: ['sn_picco', 'a_due'], stars: { sn_picco: 3, a_due: 3 } },
      flock: { passed: [], stars: {} },
    },
  });
  assert.deepEqual(flRec.options.sensors.passed, ['sn_picco']);
  assert.deepEqual(flRec.options.flock.passed, ['a_due']);
  assert.equal(flRec.options.flock.stars.a_due, 3);

  // Unified forest sanitizes cleanly
  const f = sanitizeForest({
    levelsVersion: 4, unlocked: true, option: 'trees',
    options: { trees: { passed: ['cp_mele_scalini', 'nope'], stars: { cp_mele_scalini: 3 }, current: 'cp_knn_rumore' } },
  });
  assert.equal(f.unlocked, true);
  assert.deepEqual(f.options.trees.passed, ['cp_mele_scalini']);
  assert.equal(f.options.trees.current, 'cp_knn_rumore');
});

test('progression: levels require passing every previous level (unless unlocked in debug)', () => {
  assert.equal(CONFIG.ENFORCE_LOCK_IN_DEBUG, false, 'debug mode stays unlocked until activated');
  const lab = { passed: [SCOUT_LEVELS[2].id] };
  assert.equal(O.levelOpen(lab, 0, SCOUT_LEVELS, false), true);
  assert.equal(O.levelOpen(lab, 1, SCOUT_LEVELS, false), false);
  assert.equal(O.levelOpen(lab, 2, SCOUT_LEVELS, false), false);
  assert.equal(O.levelOpen(lab, 2, SCOUT_LEVELS, true), true, 'debug unlock opens all');
  lab.passed.push(SCOUT_LEVELS[0].id);
  assert.equal(O.levelOpen(lab, 1, SCOUT_LEVELS, false), true);
  assert.equal(O.levelOpen(lab, 2, SCOUT_LEVELS, false), false);
  lab.passed.push(SCOUT_LEVELS[1].id);
  assert.equal(O.levelOpen(lab, 2, SCOUT_LEVELS, false), true);
  const qst = { passed: [ROUNDS[2].id] };
  assert.equal(Q.levelOpen(qst, 0, ROUNDS, false), true);
  assert.equal(Q.levelOpen(qst, 1, ROUNDS, false), false);
  assert.equal(Q.levelOpen(qst, 2, ROUNDS, false), false);
  qst.passed.push(ROUNDS[0].id);
  assert.equal(Q.levelOpen(qst, 1, ROUNDS, false), true);
});

test('replays: passing an already-completed level awards 0 coins in stations 3-6, while La piazza pays 0.5 coins per right answer rounded down at end (80% to pass)', () => {
  assert.equal(CONFIG.ORCHARD.REPLAY_FACTOR, 0);
  assert.equal(CONFIG.HERD.REPLAY_FACTOR, 0);
  assert.equal(CONFIG.FLOCK.REPLAY_FACTOR, 0);
  assert.equal(CONFIG.FOREST.REPLAY_FACTOR, 0);
  assert.equal(CONFIG.QUIZ.PASS, 8, 'La piazza requires 80% (8/10) to advance');
  assert.equal(CONFIG.QUIZ.COINS_PER_RIGHT, 0.5, 'La piazza pays 0.5 coins per right answer');
  assert.equal(CONFIG.QUIZ.REPLAY_FACTOR, 1, 'La piazza pays on replays too');
  assert.equal(Q.starsFor(7), 0, '7/10 does not pass');
  assert.equal(Q.starsFor(8), 1, '8/10 (80%) passes with 1 star');
  assert.equal(Q.starsFor(9), 2, '9/10 passes with 2 stars');
  assert.equal(Q.starsFor(10), 3, '10/10 passes with 3 stars');
  assert.equal(Q.payFor(0), 0, '0 right -> 0 coins');
  assert.equal(Q.payFor(1), 0, '1 right -> floor(0.5) = 0 coins');
  assert.equal(Q.payFor(7, false), 3, '7 right -> floor(3.5) = 3 coins');
  assert.equal(Q.payFor(9, false), 4, '9 right -> floor(4.5) = 4 coins');
  assert.equal(Q.payFor(10, true), 5, '10 right -> floor(5.0) = 5 coins even on replays');
  assert.ok(O.payFor(ORCHARD_LEVELS[0], 1, 1, false) > 0, 'orchard first pass pays');
  assert.equal(O.payFor(ORCHARD_LEVELS[0], 1, 1, true), 0, 'orchard replay pays 0');
  assert.ok(O.payFor({ ...ORCHARD_LEVELS[0], endless: true }, 1, 1, true) > 0, 'orchard endless still pays');
});

test('code hygiene: no emoji in minigames 2-6, no L4 words in orchard/quiz, sw.js caches every JS file', () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const emoji = /\p{Extended_Pictographic}/u;
  const L4 = /distanz|somiglian|simil|vicin|\bknn\b|k-means|cluster|raggrupp|supervisionat|centr/i;
  const walk = (dir) => readdirSync(new URL(`../${dir}`, import.meta.url), { withFileTypes: true })
    .flatMap((d) => (d.isDirectory() ? walk(`${dir}/${d.name}`) : [`${dir}/${d.name}`]));
  const allJs = walk('js').filter((x) => x.endsWith('.js'));

  for (const f of allJs) {
    if (f.startsWith('js/orchard') || f.startsWith('js/herd') || f.startsWith('js/quiz') || f.startsWith('js/forest') || f.startsWith('js/farm') || f === 'js/profile.js') {
      const src = read(f);
      assert.ok(!emoji.test(src), `${f}: emoji ${(src.match(emoji) || [])[0]}`);
      if (!f.startsWith('js/herd/bias.js') && !f.startsWith('js/herd/levels.js') && !f.startsWith('js/herd/game.js') && !f.startsWith('js/orchard/game.js') && !f.startsWith('js/farm/')) {
        assert.ok(!/\bbias\b/i.test(src), `${f}: says "bias"`);
      }
      if (f.startsWith('js/orchard') || f.startsWith('js/quiz')) {
        assert.ok(!L4.test(src), `${f}: L4 word "${(src.match(L4) || [])[0]}"`);
      }
    }
  }
  const html = read('index.html');
  for (const [id, end] of [['screen-lab', 'TRAINING'], ['screen-herd', 'LA PIAZZA'], ['screen-quiz', 'DATA CLEANING'], ['screen-flock', 'MODEL TUNING'], ['screen-forest', 'MY FARM'], ['screen-farm', 'SHEETS AND MODALS']]) {
    const part = html.slice(html.indexOf(`<section id="${id}"`), html.indexOf(end)).replace(/<!--[\s\S]*?-->|<!--[\s\S]*$/g, '');
    assert.ok(part.length > 100 && !emoji.test(part), `${id} HTML has no emoji`);
  }
  assert.ok(read('js/orchard/scout.js').includes('confine di decisione</b> <em>(decision boundary)</em>'), 'orchard key term');
  const sw = read('sw.js');
  for (const f of allJs) assert.ok(sw.includes(`'${f}'`), `sw.js FILES misses ${f}`);
  for (const f of ['assets/ui/alpine.png', 'assets/ui/orchard.png', 'assets/ui/cobbles.png', 'assets/ui/piazza-1.png', 'assets/ui/piazza-2.png', 'assets/ui/piazza-3.png', 'assets/ui/piazza-4.png']) {
    assert.ok(sw.includes(`'${f}'`), `sw.js FILES misses ${f}`);
  }
});

test('la mia valle + lecture passcodes: 20 escalating valley items + 6 special station monuments, valid keys/codes, and clean save sanitization', () => {
  assert.equal(VALLEY_ITEMS.length, 26, '20 standard + 6 special station valley items');
  assert.equal(new Set(VALLEY_ITEMS.map((i) => i.id)).size, 26, 'unique valley ids');
  const regular = VALLEY_ITEMS.filter((it) => !it.requiresStation);
  const special = VALLEY_ITEMS.filter((it) => it.requiresStation);
  assert.equal(regular.length, 20);
  assert.equal(special.length, 6);
  assert.ok(STATION_MONUMENTS.quiz && STATION_MONUMENTS.weigh && STATION_MONUMENTS.sort && STATION_MONUMENTS.lab && STATION_MONUMENTS.herd && STATION_MONUMENTS.forest, 'special monuments cover stations');
  assert.ok(regular[0].cost <= 25, 'first item affordable early');
  assert.ok(regular[regular.length - 1].cost >= 10000, 'top item super fancy & practically unaffordable');
  for (let i = 0; i < VALLEY_ITEMS.length; i++) {
    const it = VALLEY_ITEMS[i];
    assert.ok(it.x > 0 && it.x < 260 && it.y > 0 && it.y < 467, `${it.id} inside 260x467 map`);
  }
  for (let i = 1; i < regular.length; i++) assert.ok(regular[i].cost > regular[i - 1].cost, `${regular[i].id} cost strictly increases`);
  for (let i = 1; i < special.length; i++) assert.ok(special[i].cost > special[i - 1].cost, `${special[i].id} special cost increases`);
  assert.deepEqual(CONFIG.COURSE_ORDER, ['quiz', 'weigh', 'sort', 'flock', 'lab', 'herd', 'forest'], 'course order: Data Cleaning -> Sampling -> Training -> Model Tuning');
  for (const id of CONFIG.COURSE_ORDER.slice(1)) {
    const code = CONFIG.LECTURE_CODES[id];
    assert.ok(typeof code === 'string' && code.trim().length >= 3, `lecture code for ${id}`);
  }
  const adminSrc = readFileSync(new URL('../js/admin.js', import.meta.url), 'utf8');
  const adminIds = [...adminSrc.matchAll(/\{\s*id:\s*'([a-z0-9]+)',\s*lecture:\s*\d+/g)].map((m) => m[1]);
  assert.deepEqual(adminIds, [...CONFIG.COURSE_ORDER.slice(1), 'farm', 'farm2'], 'admin console lecture order matches COURSE_ORDER + My Farm Part 1 & Part 2');
  const base = { playerId: '11111111-2222-4333-8444-555555555555', coins: 50 };
  const fresh = sanitize(base);
  assert.equal(fresh.weighUnlocked, false, 'fresh save has La pesatura locked behind La piazza key + passcode');
  assert.deepEqual(fresh.keys, []);
  assert.deepEqual(fresh.valley, []);
  const legacy = sanitize({ ...base, farmersServed: 3 });
  assert.equal(legacy.weighUnlocked, true, 'legacy save with served farmers keeps La pesatura unlocked');
  const cleaned = sanitize({
    ...base,
    weighUnlocked: true,
    keys: ['weigh', 'sort', 'bogus', 'weigh'],
    valley: ['girasoli', 'drone', 'nonexistent', 'satellite', 'mongolfiera', 'girasoli'],
  });
  assert.equal(cleaned.weighUnlocked, true);
  assert.deepEqual(cleaned.keys, ['weigh', 'sort']);
  assert.deepEqual(cleaned.valley, ['girasoli', 'drone', 'satellite', 'mongolfiera']);
});

test('accounts, ranking & admin: PINs, coin add/sub rule, login sync, totalEarned sorting, and admin edits', async () => {
  assert.ok(isValidPin('0000') && isValidPin('4821') && !isValidPin('123') && !isValidPin('12a4'));
  const nm1 = { e: 0, n: NOUNS.findIndex((x) => x.w === 'Mucca'), a: 0, num: 27 };
  const nm2 = { e: 16, n: NOUNS.findIndex((x) => x.w === 'Trattore'), a: 0, num: 44 };
  assert.equal(nameKeyFromName(nm1), 'mucca coraggiosa 27');
  assert.equal(normalizeNameKey('🐄  Mucca   Coraggiosa 27 '), 'mucca coraggiosa 27');

  // Exact coin adjustment rule
  assert.deepEqual(applyCoinAdjustment(50, 200, 30), { coins: 80, totalEarned: 230 }, 'add increases both wallet and total');
  assert.deepEqual(applyCoinAdjustment(50, 200, -30), { coins: 20, totalEarned: 170 }, 'subtract lowers both when wallet >= amt');
  assert.deepEqual(applyCoinAdjustment(20, 200, -50), { coins: 0, totalEarned: 150 }, 'subtract clamps wallet at 0 and still subtracts from total');
  assert.deepEqual(applyCoinAdjustment(0, 40, -100), { coins: 0, totalEarned: 0 }, 'subtract clamps both at 0');

  // In-memory storage adapter for local cloud tests
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };

  const sofiaAnswers = EXAMPLE_PARTICIPANTS[4].answers;
  const customProf = sanitizeProfile({
    ethicsEpoch: ETHICS_EPOCH,
    hair: 'long', hairColor: 'blonde', quizDone: true, rewardClaimed: true,
    answers: sofiaAnswers, hat: 'cowboy', outfit: 'ethics_gold', gadget: 'bee_drone',
    ethicsData: { updatedAt: '2026-12-14T18:50:00.000Z', epoch: ETHICS_EPOCH },
    ownedHats: ['straw', 'cowboy'], ownedOutfits: ['classic', 'ethics_gold'], ownedGadgets: ['none', 'bee_drone'],
  });
  assert.ok(customProf.ethicsData && customProf.ethicsData.dims.length === 8, 'sanitizeProfile populates 8D ethicsData');
  assert.equal(customProf.ethicsData.primaryArchetypeId, 'precision_ag_realist');
  assert.deepEqual(customProf.ethicsData.answers, sofiaAnswers);

  const tag = encodeAvatarTag(customProf);
  assert.ok(tag.startsWith('__av:1|long|blonde|cowboy|ethics_gold|bee_drone'), `avatar tag encodes appearance (${tag})`);
  const decoded = decodeAvatarTag(['girasoli', tag]);
  assert.equal(resolveFarmerAppearance(decoded).customized, true, 'decoded avatar tag stays customized without forcing quizDone');
  assert.equal(decoded.hair, 'long');
  assert.equal(decoded.hairColor, 'blonde');
  assert.equal(decoded.hat, 'cowboy');
  assert.equal(decoded.outfit, 'ethics_gold');
  assert.equal(decoded.gadget, 'bee_drone');

  const ethTag = encodeEthicsTag(customProf);
  assert.equal(ethTag, `__eth2:${sofiaAnswers.join('')}|2026-12-14T18:50:00.000Z`);
  assert.equal(decodeEthicsTag(['girasoli', `__eth:${sofiaAnswers.join('')}|2026-12-14T18:50:00.000Z`]), null, 'pre-reset __eth: tag ignored');
  const decodedEth = decodeEthicsTag(['girasoli', tag, ethTag]);
  assert.deepEqual(decodedEth.answers, sofiaAnswers);
  assert.equal(decodedEth.dims.length, 8);
  assert.equal(decodedEth.primaryArchetypeId, 'precision_ag_realist');

  const p1 = { playerId: '11111111-1111-4111-8111-111111111111', name: nm1, coins: 10, totalEarned: 500, farmersServed: 6, valley: ['girasoli', 'mulino'], profile: customProf, accountSynced: true, adminRev: 0 };
  const p2 = { playerId: '22222222-2222-4222-8222-222222222222', name: nm2, coins: 300, totalEarned: 300, farmersServed: 4, valley: ['anatre'], accountSynced: true, adminRev: 0 };

  assert.equal((await registerAccount(p1, '12', { storage })).ok, false, 'short PIN rejected');
  assert.equal((await registerAccount(p1, '1234', { storage })).ok, true, 'p1 registered');
  assert.equal((await registerAccount({ ...p2, name: nm1 }, '9999', { storage })).ok, false, 'duplicate name rejected');
  assert.equal((await registerAccount(p2, '5678', { storage })).ok, true, 'p2 registered');

  // Login from another device (typed lowercase without emoji)
  assert.equal((await loginAccount('mucca coraggiosa 27', '0000', { storage })).ok, false, 'wrong PIN fails');
  const logged = await loginAccount('mucca coraggiosa 27', '1234', { storage });
  assert.equal(logged.ok, true, 'correct name + PIN logs in');
  assert.equal(logged.coins, 10);
  assert.equal(logged.totalEarned, 500);
  assert.deepEqual(logged.valley, ['girasoli', 'mulino'], 'avatar & ethics tags never pollute valley items');
  assert.deepEqual(logged.state?.profile?.ethicsData?.answers, sofiaAnswers, 'full spider & 19 answers saved on account state');

  // Public ranking exposes customized face symbol, NEVER leaks private ethics answers to other students!
  const board1 = await fetchRanking('mucca coraggiosa 27', { storage });
  assert.equal(board1.rows.length, 2);
  assert.equal(board1.rows[0].nameKey, 'mucca coraggiosa 27', 'sorted by totalEarned, not current wallet');
  assert.equal(board1.rows[0].coins, 10);
  assert.equal(board1.rows[0].isMe, true);
  assert.equal(board1.rows[0].avatar?.hat, 'cowboy', 'ranking row includes customized farmer hat');
  assert.equal(board1.rows[0].avatar?.hairColor, 'blonde', 'ranking row includes customized hair color');
  assert.equal(board1.rows[0].ethics, undefined, 'public ranking never exposes ethics answers');
  assert.deepEqual(board1.rows[0].valley, ['girasoli', 'mulino']);

  // Teacher Admin receives full account-linked 8D spider + 19 answers & preserves them across coin/valley edits!
  assert.equal((await adminListPlayers('WRONG', { storage })).ok, false, 'wrong admin password blocked');
  const adm = await adminListPlayers(LOCAL_PREVIEW_ADMIN_PASS, { storage });
  assert.equal(adm.ok, true);
  assert.equal(adm.players[0].playerId, p1.playerId);
  assert.equal(adm.players[0].avatar?.gadget, 'bee_drone', 'admin ranking includes student avatar');
  assert.deepEqual(adm.players[0].ethics?.answers, sofiaAnswers, 'admin receives all 19 answers linked to student account');
  assert.equal(adm.players[0].ethics?.primaryArchetypeId, 'precision_ag_realist');
  assert.equal(adm.players[1].ethics, null, 'student without completed quiz has ethics=null');

  // Teacher edits p1 coins -> p1's spider & 19 answers stay 100% preserved!
  const p1Adj = applyCoinAdjustment(p1.coins, p1.totalEarned, 25);
  await adminUpdatePlayer(LOCAL_PREVIEW_ADMIN_PASS, p1.playerId, {
    ...p1Adj, valley: ['girasoli', 'mulino'], avatar: adm.players[0].avatar, ethics: adm.players[0].ethics,
  }, { storage });
  const admAfterP1Edit = await adminListPlayers(LOCAL_PREVIEW_ADMIN_PASS, { storage });
  assert.deepEqual(admAfterP1Edit.players[0].ethics?.answers, sofiaAnswers, 'admin coin edit preserves student spider & answers');

  // Give p2 +550 coins (wallet 850, total 850) and add 'drone' achievement -> p2 jumps to #1!
  const adj = applyCoinAdjustment(p2.coins, p2.totalEarned, 550);
  const upd = await adminUpdatePlayer(LOCAL_PREVIEW_ADMIN_PASS, p2.playerId, { ...adj, valley: ['anatre', 'drone'] }, { storage });
  assert.equal(upd.ok, true);
  const board2 = await fetchRanking('', { storage });
  assert.equal(board2.rows[0].nameKey, 'trattore coraggioso 44', 'admin bonus re-ranked p2 to #1');
  assert.deepEqual(board2.rows[0].valley, ['anatre', 'drone']);

  // When p2's phone syncs next, it picks up adminUpdated=true with teacher's coins & valley!
  const synced = await syncAccount(p2, { storage });
  assert.equal(synced.ok, true);
  assert.equal(synced.adminUpdated, true);
  assert.equal(synced.coins, 850);
  assert.equal(synced.totalEarned, 850);
  assert.deepEqual(synced.valley, ['anatre', 'drone']);

  // Admin delete removes player
  assert.equal((await adminDeletePlayer(LOCAL_PREVIEW_ADMIN_PASS, p1.playerId, { storage })).ok, true);
  const board3 = await fetchRanking('', { storage });
  assert.equal(board3.rows.length, 1);
});

test('i18n: IT/EN language toggle + 100% English content coverage across all stations', async () => {
  assert.equal(getLang(), 'it');
  assert.equal(tr('Ciao', 'Hello'), 'Ciao');
  const cowIdx = NOUNS.findIndex((x) => x.w === 'Mucca');
  const braveIdx = ADJECTIVES.findIndex((x) => x[0] === 'Coraggioso');
  const nm = { e: cowIdx, n: cowIdx, a: braveIdx, num: 27 };
  assert.equal(formatName(nm), '🐄 Mucca Coraggiosa 27');

  setLang('en');
  assert.equal(getLang(), 'en');
  assert.equal(tr('Ciao', 'Hello'), 'Hello');
  assert.equal(formatName(nm), '🐄 Brave Cow 27');

  // Cross-language login: account registered in IT can be logged into using EN name (and vice versa)
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  setLang('it');
  const reg = await registerAccount({ playerId: '33333333-3333-4333-8333-333333333333', name: nm, coins: 42, totalEarned: 42, valley: [] }, '1234', { storage });
  assert.equal(reg.ok, true);
  setLang('en');
  const logEn = await loginAccount('Brave Cow 27', '1234', { storage });
  assert.equal(logEn.ok, true, 'English player name resolves to canonical account');
  assert.equal(logEn.coins, 42);
  const logIt = await loginAccount('Mucca Coraggiosa 27', '1234', { storage });
  assert.equal(logIt.ok, true, 'Italian player name still logs in while in EN mode');
  setLang('it');
  assert.equal(getLang(), 'it');

  assert.equal(NOUNS_EN.length, NOUNS.length);
  assert.equal(ADJECTIVES_EN.length, ADJECTIVES.length);
  assert.equal(VEHICLE_NAMES_EN.length, 11);
  assert.equal(UNLOADER_NAMES_EN.length, 11);
  assert.equal(HERDER_NAMES_EN.length, 11);

  // Quiz button subtitles in IT
  assert.equal(CHOICES.data.sub, '(no AI)');
  assert.equal(CHOICES.riconosce.sub, '(classification)');
  assert.equal(CHOICES.prevede.sub, '(regression)');
  assert.equal(CHOICES.genera.label, 'Crea');
  assert.equal(CHOICES.genera.sub, '(generative)');

  for (const it of VALLEY_ITEMS) assert.ok(VALLEY_EN[it.id]?.name && VALLEY_EN[it.id]?.desc, `valley EN: ${it.id}`);
  for (const f of FARMERS) assert.ok(FARMERS_EN[f.id]?.question && FARMERS_EN[f.id]?.x && FARMERS_EN[f.id]?.y, `farmer EN: ${f.id}`);
  for (const r of ROUNDS) assert.ok(QUIZ_ROUNDS_EN[r.id]?.title && QUIZ_ROUNDS_EN[r.id]?.prompt, `quiz round EN: ${r.id}`);
  for (const c of CARDS) assert.ok(QUIZ_CARDS_EN[c.id]?.[0] && QUIZ_CARDS_EN[c.id]?.[1] && QUIZ_CARDS_EN[c.id]?.[2], `quiz card EN (title+why+quote): ${c.id}`);
  for (const tid of Object.keys(TRUCKS)) assert.ok(SORT_TRUCKS_EN[tid], `sort truck EN: ${tid}`);
  for (const s of SENSORS) assert.ok(SORT_SENSORS_EN[s.id]?.name && SORT_SENSORS_EN[s.id]?.desc, `sort sensor EN: ${s.id}`);
  for (const q of QUESTIONS) assert.ok(SORT_QUESTIONS_EN[q.id], `sort question EN: ${q.id}`);
  for (const lv of LEVELS) assert.ok(SORT_LEVELS_EN[lv.id]?.[0] && SORT_LEVELS_EN[lv.id]?.[1], `sort level EN: ${lv.id}`);
  for (const lv of ORCHARD_LEVELS) assert.ok(ORCHARD_LEVELS_EN[lv.id], `orchard EN: ${lv.id}`);
  for (const lv of BIAS_LEVELS) assert.ok(lv.titleEn && lv.storyEn, `bias EN: ${lv.id}`);
  for (const lv of SCOUT_LEVELS) assert.ok(lv.titleEn && lv.hintEn, `scout EN: ${lv.id}`);
  for (const lv of RL_LEVELS) assert.ok(HERD_RL_EN[lv.id]?.[0] && HERD_RL_EN[lv.id]?.[1], `rl EN: ${lv.id}`);
  for (const lv of STAKES_LEVELS) assert.ok(lv.titleEn && lv.storyEn && lv.optAEn && lv.optBEn && lv.goodEn && lv.badEn, `stakes EN: ${lv.id}`);
  for (const lv of ANOMALY_LEVELS) assert.ok(FLOCK_LEVELS_EN[lv.id], `flock EN: ${lv.id}`);
  for (const lv of SENSOR_LEVELS) assert.ok(lv.titleEn && lv.storyEn, `sensors EN: ${lv.id}`);
  for (const lv of CAPACITY_LEVELS) assert.ok(lv.titleEn && lv.storyEn, `capacity EN: ${lv.id}`);
  for (const lv of KNN_LEVELS) assert.ok(FOREST_LEVELS_EN[lv.id], `forest EN: ${lv.id}`);
  for (const c of CROPS) {
    assert.ok(c.nameEn && c.descEn, `farm crop EN: ${c.id}`);
    for (const q of c.tree.questions) assert.ok(q.labelEn, `farm tree q EN: ${c.id}.${q.id}`);
    for (const o of c.tree.outputs) assert.ok(o.labelEn && o.ruleEn, `farm tree out EN: ${c.id}.${o.id}`);
  }
  for (const t of UPGRADE_TRACKS) {
    assert.ok(t.nameEn, `farm track EN: ${t.id}`);
    for (const tier of t.tiers) assert.ok(tier.nameEn && tier.descEn, `farm tier EN: ${t.id}`);
  }
  for (const b of Object.values(BIRD_TYPES)) assert.ok(b.nameEn, `bird EN: ${b.id}`);
  for (const em of CONSULTING_EMAILS) {
    assert.ok(em.senderEn && em.askEn && em.explainEn, `consulting EN: ${em.id}`);
    if (em.kind === 'loss') assert.ok(em.optAEn && em.optBEn, `consulting loss opts EN: ${em.id}`);
  }
});

test('my farm (capstone map): 2-field Part 1 / Part 2 split, hyper-scaled 1h economy, live password gate, 4 crops, bird AI & save safety', () => {
  assert.equal(MAX_FIELDS, 2);
  assert.deepEqual(FIELD_COSTS, [0, 14000]);
  assert.equal(CONFIG.LECTURE_CODES.farm, 'RACCOLTO');
  assert.equal(CONFIG.LECTURE_CODES.farm2, 'FUTURO');
  assert.equal(CONFIG.UNLOCK_WHOLE_GAME, true, 'whole game unlocked including My Farm Part 1 & Part 2');
  assert.equal(defaultFarm().unlocked, true, 'My Farm unlocked by default when UNLOCK_WHOLE_GAME is active');
  assert.equal(defaultFarm().part2Unlocked, true, 'My Farm Part 2 unlocked by default when UNLOCK_WHOLE_GAME is active');
  assert.equal(sanitizeFarm({ unlocked: false, part2Unlocked: false }).part2Unlocked, true, 'existing saves automatically unlock My Farm Part 2');
  assert.equal(CROPS[0].baseYield, 2200, 'hyper-scaled Wheat yield makes pre-farm coins negligible');
  for (const trk of UPGRADE_TRACKS) {
    assert.ok(trk.tiers[1].cost >= 2000, `${trk.id} tier 1 cost >= 2000 so leftover pre-farm money is negligible`);
  }
  const adminSrc = readFileSync(new URL('../js/admin.js', import.meta.url), 'utf8');
  assert.ok(adminSrc.includes("id: 'farm'") && adminSrc.includes("id: 'farm2'"), 'admin console includes My Farm Part 1 & Part 2 passcode cards');
  const mainSrc = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  assert.match(mainSrc, /function isFarmOpen\(\)\s*\{\s*if\s*\(IS_DEBUG\s*\|\|\s*CONFIG\.UNLOCK_WHOLE_GAME\)\s*return true;/, 'My Farm is unlocked across live & debug when UNLOCK_WHOLE_GAME is true');
  assert.ok(!/allStationsCompleted\(\)[\s\S]{0,120}state\.farm\.unlocked\s*=\s*true/.test(mainSrc), 'station completion check stays decoupled');

  // 1. Escalating crops & 1 -> 2 -> 3 -> 4 gate harvest Decision Trees
  assert.equal(CROPS.length, 4);
  CROPS.forEach((crop, idx) => {
    assert.equal(crop.tree.gates.length, idx + 1, `${crop.id}: expected ${idx + 1} gates`);
    if (idx > 0) {
      assert.ok(crop.unlockCost > CROPS[idx - 1].unlockCost, `${crop.id} unlock cost increases`);
      assert.ok(crop.baseYield > CROPS[idx - 1].baseYield, `${crop.id} yield increases`);
    }
    const solBoard = crop.tree.gates.map((g) => g.sol);
    const perfect = evaluateHarvestTree(crop, solBoard);
    assert.equal(perfect.ready, true);
    assert.equal(perfect.acc, 1, `${crop.id}: solution tree sorts 100% of harvest batch`);
    assert.equal(perfect.mult, 1.5, `${crop.id}: 100% tree awards 1.5x multiplier`);

    const badBoard = crop.tree.gates.map(() => crop.tree.questions[crop.tree.questions.length - 1].id);
    const bad = evaluateHarvestTree(crop, badBoard);
    assert.ok(bad.acc < 1 && bad.mult < 1.5, `${crop.id}: wrong tree scores below 1.5x`);
  });

  // 2. Unified 6-tier Bird Deterrent track (Lv 0=manual, 1=scarecrow, 2=AI sound, 3=laser+sound, 4=sky interceptor, 5=autonomous drone)
  assert.equal(UPGRADE_TRACKS.length, 8, 'camera + birdDefense unified into 8 farm upgrade tracks');
  assert.equal(UPGRADE_TRACKS.find((t) => t.id === 'birdDefense').tiers.length, 6, 'unified birdDefense has Lv 0..5');
  assert.equal(bestDefenseForBird(0, 'crow'), null);
  assert.equal(bestDefenseForBird(1, 'crow'), 'scarecrow');
  assert.equal(bestDefenseForBird(2, 'earmuff'), null, 'earmuff starling ignores scarecrow & loudspeaker');
  assert.equal(bestDefenseForBird(3, 'earmuff'), 'laser', 'laser scares earmuff starling');
  assert.equal(bestDefenseForBird(2, 'shades'), 'sound', 'loudspeaker scares sunglasses magpie');
  assert.equal(bestDefenseForBird(3, 'shades'), 'sound', 'field with sound+laser automatically routes sound to sunglasses magpie');
  assert.equal(bestDefenseForBird(3, 'vip'), null, 'VIP earmuff+shades raven ignores scarecrow, sound & laser');
  assert.equal(bestDefenseForBird(4, 'vip'), 'sky_interceptor', 'Lv 4 Pre-Landing Sky Radar AI scares VIP raven');
  assert.equal(bestDefenseForBird(5, 'vip'), 'drone', 'Lv 5 Autonomous Guardian Drone scares VIP raven');

  // 3. Winter PC Overfitting Curves
  const wCurves = makeWinterCurves(1);
  assert.equal(wCurves.length, 3);
  for (const c of wCurves) {
    const scores = Array.from({ length: c.maxCap }, (_, i) => scoreWinterCurve(c, i + 1));
    assert.ok(scores.some((s) => s.pass && s.coins >= 16), 'winter curve has passing sweet-spot split count');
    assert.ok(scores.some((s) => !s.pass), 'winter curve penalizes extreme under/overfitting');
  }

  // 4. Unified Active-Learning Bird Snapshot Trainer (empty set -> shortcuts -> memory cap -> false alarms -> negatives)
  assert.deepEqual(
    [BIRD_DEFENSE_SPECS[2].memCap, BIRD_DEFENSE_SPECS[3].memCap, BIRD_DEFENSE_SPECS[4].memCap],
    [5, 7, 9],
    'AI deterrent tiers expand Training Set memory cap 5 -> 7 -> 9',
  );
  assert.equal(BIRD_DEFENSE_SPECS[5].foundation, true, 'Lv 5 Drone uses pre-trained foundation model');
  for (const v of Object.values(BIRD_VISITORS)) assert.ok(v.name && v.nameEn, `visitor i18n: ${v.id}`);
  const activeFld = defaultFarm().fields[0];
  activeFld.upgrades.birdDefense = 2;
  assert.equal(activeFld.birdModel.samples.length, 0, 'freshly installed AI Sonic Deterrent starts with 0 training images');
  const emptyCls = classifyBirdSnapshot({ kind: 'bird', species: 'crow', bg: 'sky', dir: 'right', scale: 'large' }, []);
  assert.equal(emptyCls.pred, 'nobird');
  assert.equal(emptyCls.correct, false);
  assert.equal(emptyCls.reasonCode, 'empty');

  const oneShot = [{ id: 's1', label: 'bird', kind: 'bird', species: 'crow', bg: 'sky', dir: 'right', scale: 'large' }];
  assert.equal(classifyBirdSnapshot({ kind: 'bird', species: 'crow', bg: 'sky', dir: 'right', scale: 'large' }, oneShot).pred, 'bird');
  assert.equal(classifyBirdSnapshot({ kind: 'bird', species: 'crow', bg: 'earth', dir: 'right', scale: 'large' }, oneShot).reasonCode, 'bg', 'sky-only crow fails on earth background');
  assert.equal(classifyBirdSnapshot({ kind: 'bird', species: 'crow', bg: 'sky', dir: 'left', scale: 'large' }, oneShot).reasonCode, 'dir', 'right-only crow fails on left facing');
  assert.equal(classifyBirdSnapshot({ kind: 'bird', species: 'crow', bg: 'sky', dir: 'right', scale: 'small' }, oneShot).reasonCode, 'scale', 'large-only crow fails on distant small scale');
  assert.equal(classifyBirdSnapshot({ kind: 'bird', species: 'earmuff', bg: 'sky', dir: 'right', scale: 'large' }, oneShot).reasonCode, 'species', 'crow-only set fails on unseen earmuff species');

  // Harmless visitor triggers FALSE ALARM on sky when no negative example exists, and stops once negative is added!
  const misfire = classifyBirdSnapshot({ kind: 'visitor', visitor: 'bee', bg: 'sky', dir: 'left', scale: 'small' }, oneShot);
  assert.equal(misfire.pred, 'bird', 'harmless bee on sky triggers false alarm when no negative sky sample exists');
  assert.equal(misfire.correct, false);
  assert.equal(misfire.reasonCode, 'missing_neg');
  const withNegative = [
    ...oneShot,
    { id: 'n1', label: 'nobird', kind: 'visitor', visitor: 'bee', bg: 'sky', dir: 'left', scale: 'small' },
  ];
  const cured = classifyBirdSnapshot({ kind: 'visitor', visitor: 'leaves', bg: 'sky', dir: 'right', scale: 'small' }, withNegative);
  assert.equal(cured.pred, 'nobird', 'adding a negative NOT A BIRD sky example cures false alarms on sky');
  assert.equal(cured.correct, true);
  syncBirdModelSummary(activeFld);
  assert.equal(activeFld.birdModel.trained, false);

  // Legacy photo pool helper backward-compat check
  const fld = defaultFarm().fields[0];
  fld.cropId = 'straw';
  fld.photos = ['crow_sky', 'crow_earth', 'earmuff_sky', 'earmuff_earth'];
  const pool = buildBirdPhotoPool(fld);
  const balanced = evaluateBirdDataset(['crow_sky', 'crow_earth', 'earmuff_sky', 'earmuff_earth'], pool, 'straw');
  assert.equal(balanced.pass, true);
  assert.equal(balanced.accuracy, 1.0);

  // 5. Fungus Lab Clustering & Cloudy Soil Precision
  const fSample = makeFungusSample(2, 1, 5);
  const c0 = fSample.pts.filter((p) => p.strain === 0);
  const c1 = fSample.pts.filter((p) => p.strain === 1);
  const mean = (arr, k) => arr.reduce((s, p) => s + p.f[k], 0) / arr.length;
  const goodSpray = evaluateFungusSpray(fSample, fSample.sigX, fSample.sigY, [
    { strain: 0, x: mean(c0, fSample.sigX), y: mean(c0, fSample.sigY) },
    { strain: 1, x: mean(c1, fSample.sigX), y: mean(c1, fSample.sigY) },
  ], 1);
  assert.ok(goodSpray.killRate >= 0.85, `true axes + cluster centers kill >=85% spores (got ${goodSpray.killRate})`);

  const truth = (u) => u < 0.45;
  const fullOverspray = evaluateSoilPlan(truth, [], true, 0);
  const preciseFence = evaluateSoilPlan(truth, [{ type: 'line', x1: 0.45, y1: 0.1, x2: 0.45, y2: 0.9 }], false, 1);
  assert.ok(preciseFence.coverage >= 0.9, 'precise line covers dry half');
  assert.ok(preciseFence.cost < fullOverspray.cost, `precision costs less (${preciseFence.cost} < ${fullOverspray.cost})`);

  // Timed Soil Sensors speed up dramatically with upgrades up to nearly instantaneous!
  assert.equal(SOIL_PROBE_SPECS.length, 3);
  assert.ok(SOIL_PROBE_SPECS[0].readMs >= 2000, 'base soil sensor takes a few seconds');
  assert.ok(SOIL_PROBE_SPECS[1].readMs < SOIL_PROBE_SPECS[0].readMs, 'upgraded sensor reads faster');
  assert.ok(SOIL_PROBE_SPECS[2].readMs <= 200, 'max soil sensor is nearly instantaneous');

  // Orchard-style instantaneous edge-to-edge line clipping
  const clipped = clipLineToBox(80, 40, 120, 90, 280, 175);
  assert.ok(clipped && (clipped.ax === 0 || clipped.ay === 0 || clipped.ax === 280 || clipped.ay === 175), 'line extends to first plot edge');
  assert.ok(clipped && (clipped.bx === 0 || clipped.by === 0 || clipped.bx === 280 || clipped.by === 175), 'line extends to opposite plot edge');

  // Second field unlockable only after completing at least 1 whole season!
  const freshFarm = defaultFarm();
  assert.equal(canUnlockAdditionalFields(freshFarm), false, 'second field locked before completing 1st season');
  freshFarm.totalHarvests = 1;
  assert.equal(canUnlockAdditionalFields(freshFarm), true, 'second field unlocks after completing 1 whole season');

  // 6. Automation speeds up season & sanitizeFarm preserves/migrates existing accounts
  const manualFarm = defaultFarm();
  const autoFarm = defaultFarm();
  autoFarm.fields[0].upgrades = {
    seeder: 2, birdDefense: 5, fungicide: 2, fungusLab: 2,
    soilProbe: 2, irrigation: 2, fertilizer: 2, autoSorter: 1,
  };
  autoFarm.fields[0].birdModel = { trained: true, accuracy: 1, hasSky: true, hasEarth: true, species: ['crow'] };
  assert.equal(fieldAutomationScore(manualFarm.fields[0]), 0);
  assert.equal(fieldAutomationScore(autoFarm.fields[0]), 6);
  assert.ok(seasonDurationSec(manualFarm, 0) >= 115, `manual base season is longer (${seasonDurationSec(manualFarm, 0)}s >= 115s)`);
  assert.ok(seasonDurationSec(autoFarm, 0.24) < 60, `automated season speeds up (${seasonDurationSec(autoFarm, 0.24)}s < 60s)`);
  assert.ok(seasonDurationSec(autoFarm, 0.24) < seasonDurationSec(manualFarm, 0), 'automation + winter fit makes season much faster');
  const mkFg = (sheetOpen, overlayHidden, turbo = false) => ({
    turbo,
    app: { overlayOpen: () => sheetOpen },
    el: { overlay: { hidden: overlayHidden } },
    isPopupOpen: FarmGame.prototype.isPopupOpen,
  });
  assert.equal(FarmGame.prototype.getTimeScale.call(mkFg(false, true, false)), 1.0, 'normal 1.0x speed when no popup is open');
  assert.equal(FarmGame.prototype.getTimeScale.call(mkFg(false, true, true)), 1.85, 'turbo 1.85x speed when no popup is open');
  assert.equal(FarmGame.prototype.getTimeScale.call(mkFg(true, true, false)), 0.25, '25% velocity (0.25x) when shop/profile/settings/modal is open');
  assert.equal(FarmGame.prototype.getTimeScale.call(mkFg(false, false, true)), 0.25, '25% velocity (0.25x) when farm minigame/email/harvest popup is open');

  // Non-linear wavy / contained-island soil patterns & multi-circle / multi-line cancellation precision
  for (let comp = 1; comp <= 4; comp++) {
    for (let sd = 1; sd <= 6; sd++) {
      const st = makeSoilTruth(comp, sd);
      let dryCells = 0;
      for (let iy = 0; iy < 16; iy++) {
        for (let ix = 0; ix < 16; ix++) {
          if (st((ix + 0.5) / 16, (iy + 0.5) / 16)) dryCells++;
        }
      }
      assert.ok(dryCells >= 16 && dryCells <= 215, `soil truth c=${comp} s=${sd} has realistic pocket size (${dryCells}/256)`);
      // Verify no single vertical or horizontal straight line achieves <4% total error (never a trivial straight line!)
      let bestSingleAxisErr = 1;
      for (const cut of [0.25, 0.35, 0.45, 0.55, 0.65, 0.75]) {
        for (const vert of [true, false]) {
          for (const inv of [false, true]) {
            const line = vert ? { type: 'line', x1: cut, y1: 0.1, x2: cut, y2: 0.9 } : { type: 'line', x1: 0.1, y1: cut, x2: 0.9, y2: cut };
            const ev = evaluateSoilPlan(st, [line], inv, 0);
            bestSingleAxisErr = Math.min(bestSingleAxisErr, (1 - ev.coverage) + ev.wasteFrac);
          }
        }
      }
      assert.ok(bestSingleAxisErr > 0.06, `soil truth c=${comp} s=${sd} must not be a trivial single straight line (err=${bestSingleAxisErr.toFixed(3)})`);
    }
  }
  const twinIslandTruth = (u, v) => Math.hypot(u - 0.25, v - 0.28) <= 0.16 || Math.hypot(u - 0.74, v - 0.72) <= 0.16;
  const twinCirclesEv = evaluateSoilPlan(twinIslandTruth, [
    { type: 'circle', cx: 0.25, cy: 0.28, r: 0.17 },
    { type: 'circle', cx: 0.74, cy: 0.72, r: 0.17 },
  ], false, 1);
  assert.ok(twinCirclesEv.coverage >= 0.95 && twinCirclesEv.wasteFrac < 0.05, '2 circles union cleanly to wrap twin contained islands');

  // Drag-direction-invariant 2-line diagonal corridor cancellation (user screenshot regression test!)
  const diagBandTruth = (u, v) => {
    const s = 0.85 * u + 0.52 * v;
    return s >= 0.36 && s <= 0.68;
  };
  const bandSensors = [
    { u: 0.15, v: 0.15, dry: false, done: true },
    { u: 0.45, v: 0.32, dry: true, done: true },
    { u: 0.52, v: 0.40, dry: true, done: true },
    { u: 0.85, v: 0.80, dry: false, done: true },
    { u: 0.82, v: 0.82, dry: true, done: false }, // pending sensor ignored!
  ];
  // Both lines dragged left-to-right (0.85*u + 0.52*v = 0.36 and = 0.68)
  const twoLinesSameDir = evaluateSoilPlan(diagBandTruth, [
    { type: 'line', x1: 0.0, y1: 0.36 / 0.52, x2: 0.36 / 0.85, y2: 0.0 },
    { type: 'line', x1: 0.0, y1: 0.68 / 0.52, x2: 0.68 / 0.85, y2: 0.0 },
  ], false, 1, bandSensors);
  assert.ok(twoLinesSameDir.coverage >= 0.92 && twoLinesSameDir.wasteFrac < 0.06, `2 parallel lines dragged same direction isolate middle dry band (cov=${twoLinesSameDir.coverage.toFixed(2)}, waste=${twoLinesSameDir.wasteFrac.toFixed(2)})`);
  // Opposite drag direction produces identical cancellation!
  const twoLinesOppDir = evaluateSoilPlan(diagBandTruth, [
    { type: 'line', x1: 0.0, y1: 0.36 / 0.52, x2: 0.36 / 0.85, y2: 0.0 },
    { type: 'line', x1: 0.68 / 0.85, y1: 0.0, x2: 0.0, y2: 0.68 / 0.52 },
  ], false, 1, bandSensors);
  assert.ok(twoLinesOppDir.coverage >= 0.92 && twoLinesOppDir.wasteFrac < 0.06, '2 parallel lines dragged opposite directions also isolate middle dry band');

  // 3 lines enclosing a central dry triangle cancel all outer regions regardless of drag direction
  const triTruth = (u, v) => v > 0.25 && v < 0.82 && (v - 0.22) > 1.3 * Math.abs(u - 0.5);
  const triEv = evaluateSoilPlan(triTruth, [
    { type: 'line', x1: 0.10, y1: 0.82, x2: 0.90, y2: 0.82 },
    { type: 'line', x1: 0.50, y1: 0.22, x2: 0.06, y2: 0.79 },
    { type: 'line', x1: 0.50, y1: 0.22, x2: 0.94, y2: 0.79 },
  ], false, 2);
  assert.ok(triEv.coverage >= 0.88 && triEv.wasteFrac < 0.08, `3 lines isolate enclosed triangle (cov=${triEv.coverage.toFixed(2)}, waste=${triEv.wasteFrac.toFixed(2)})`);

  // 2 concentric circles cancel out the inner healthy oasis (donut ring)
  const donutTruth = (u, v) => {
    const r = Math.hypot(u - 0.5, v - 0.5);
    return r >= 0.16 && r <= 0.34;
  };
  const donutEv = evaluateSoilPlan(donutTruth, [
    { type: 'circle', cx: 0.5, cy: 0.5, r: 0.34 },
    { type: 'circle', cx: 0.5, cy: 0.5, r: 0.16 },
  ], false, 2);
  assert.ok(donutEv.coverage >= 0.92 && donutEv.wasteFrac < 0.06, `2 nested circles cancel inner oasis into donut ring (cov=${donutEv.coverage.toFixed(2)}, waste=${donutEv.wasteFrac.toFixed(2)})`);

  // Sensor-driven automatic half/cell selection across arbitrary partitions:
  // (a) 1 line + 1 WET sensor on right -> automatically selects opposite unsampled LEFT half!
  const leftDryTruth = (u) => u < 0.5;
  const wetRightOnly = evaluateSoilPlan(leftDryTruth, [
    { type: 'line', x1: 0.5, y1: 0.05, x2: 0.5, y2: 0.95 },
  ], false, 1, [{ u: 0.78, v: 0.5, dry: false, done: true }], 0.14);
  assert.equal(wetRightOnly.inRegion(0.25, 0.5), true, '1 wet sensor on right automatically selects unsampled left half');
  assert.equal(wetRightOnly.inRegion(0.75, 0.5), false);

  // (b) 2 parallel lines with dry-wet-dry sensors -> automatically selects BOTH outer dry halves!
  const outerDryTruth = (u) => u < 0.32 || u > 0.68;
  const dryWetDryEv = evaluateSoilPlan(outerDryTruth, [
    { type: 'line', x1: 0.32, y1: 0.05, x2: 0.32, y2: 0.95 },
    { type: 'line', x1: 0.68, y1: 0.05, x2: 0.68, y2: 0.95 },
  ], false, 1, [
    { u: 0.14, v: 0.5, dry: true, done: true },
    { u: 0.50, v: 0.5, dry: false, done: true },
    { u: 0.86, v: 0.5, dry: true, done: true },
  ], 0.14);
  assert.ok(dryWetDryEv.coverage >= 0.92 && dryWetDryEv.wasteFrac < 0.06, '2 parallel lines with dry-wet-dry sensors select both outer halves');

  // (c) 2 crossing lines (L-corner quadrant u > 0.5 && v < 0.5) -> selects ONLY the dry quadrant!
  const quadTruth = (u, v) => u > 0.5 && v < 0.5;
  const quadEv = evaluateSoilPlan(quadTruth, [
    { type: 'line', x1: 0.5, y1: 0.05, x2: 0.5, y2: 0.95 },
    { type: 'line', x1: 0.05, y1: 0.5, x2: 0.95, y2: 0.5 },
  ], false, 1, [
    { u: 0.75, v: 0.25, dry: true, done: true },
    { u: 0.25, v: 0.25, dry: false, done: true },
    { u: 0.25, v: 0.75, dry: false, done: true },
    { u: 0.75, v: 0.75, dry: false, done: true },
  ], 0.14);
  assert.ok(quadEv.coverage >= 0.92 && quadEv.wasteFrac < 0.06, '2 crossing lines automatically select only the dry quadrant');

  const cleanedFarm = sanitizeFarm({
    unlocked: true,
    season: 4,
    fields: [
      { owned: true, cropId: 'straw', unlockedCrops: ['wheat', 'straw'], upgrades: { seeder: 99, camera: 2, birdDefense: 4 } },
      { owned: true, cropId: 'bogus', upgrades: { camera: 2, birdDefense: 1 } },
    ],
  });
  assert.equal(cleanedFarm.unlocked, true);
  assert.equal(cleanedFarm.fields[0].upgrades.seeder, 2, 'clamps upgrade to max tier');
  assert.equal(cleanedFarm.fields[0].upgrades.birdDefense, 5, 'migrates legacy birdDefense=4 Drone save to Lv 5 Drone');
  assert.equal(cleanedFarm.fields[1].upgrades.birdDefense, 2, 'migrates legacy camera=2 + birdDefense=1 save to Lv 2 AI Sonic Deterrent');
  assert.equal(cleanedFarm.fields[1].owned, true);
  assert.equal(cleanedFarm.fields[1].cropId, 'wheat', 'new/sanitized field defaults safely to wheat');

  // 7. Cross-field farmer routing coordinates across central lane (nx = 0.50) for the 2 fields
  const f0 = fieldUVToNorm(360, 320, 0, 0.5, 0.5);
  const f1 = fieldUVToNorm(360, 320, 1, 0.5, 0.5);
  assert.ok(f0.nx < 0.5 && f1.nx > 0.5, 'Fields 1 and 2 straddle central farm lane nx=0.50');
  assert.ok(Math.abs(f0.ny - f1.ny) < 1e-6, 'Fields 1 and 2 align cleanly across the central farmhouse lane');

  // 8. Harvest Decision Tree variants (varying waiting trucks per harvest!), icons & Neighbor Dioramas
  const makeMockCtx = () => {
    let draws = 0;
    return {
      get count() { return draws; },
      imageSmoothingEnabled: false,
      fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '', textAlign: 'left',
      fillRect() { draws++; },
      strokeRect() { draws++; },
      beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, arc() {},
      fill() { draws++; }, stroke() { draws++; },
      fillText() { draws++; },
      measureText(s) { return { width: String(s).length * 5 }; },
    };
  };
  for (const crop of CROPS) {
    const variants = HARVEST_TREE_VARIANTS[crop.id];
    assert.ok(Array.isArray(variants) && variants.length >= 4, `${crop.id}: at least 4 waiting-truck harvest variants`);
    const vIdx1 = pickNextHarvestVariantIdx(crop.id, 1, 0, -1);
    const vIdx2 = pickNextHarvestVariantIdx(crop.id, 2, 0, vIdx1);
    assert.notEqual(vIdx1, vIdx2, `${crop.id}: consecutive seasons always present different waiting trucks`);

    variants.forEach((rawV, vi) => {
      const vt = getHarvestTreeVariant(crop, vi);
      for (const out of vt.outputs) {
        assert.ok(out.label && out.labelEn && out.rule && out.ruleEn, `${crop.id}/${rawV.id}/${out.id}: bilingual truck labels`);
        const m = makeMockCtx();
        drawHarvestCategoryIconPx(m, crop.id, out.id, 14, 14, 1);
        assert.ok(m.count >= 4, `${crop.id}/${rawV.id}/${out.id}: truck category icon draws pixels`);
      }
      const solBoard = vt.gates.map((g) => g.sol);
      const solEv = evaluateHarvestTree(vt, solBoard);
      assert.equal(solEv.acc, 1, `${crop.id}/${rawV.id}: exact solution sorts 100% into waiting trucks`);
      assert.equal(solEv.mult, 1.5);

      // Every single wrong filter in any gate must score < 100%!
      const qIds = vt.questions.map((q) => q.id);
      for (let gi = 0; gi < vt.gates.length; gi++) {
        for (const candQ of qIds) {
          if (candQ === solBoard[gi]) continue;
          const wrongBoard = solBoard.slice();
          wrongBoard[gi] = candQ;
          const wrongEv = evaluateHarvestTree(vt, wrongBoard);
          assert.ok(wrongEv.acc < 1, `${crop.id}/${rawV.id} gate ${gi}=${candQ} must score < 100% (got ${wrongEv.acc})`);
        }
      }
    });

    for (const q of crop.tree.questions) {
      const m = makeMockCtx();
      drawHarvestQuestionIconPx(m, q.id, 14, 14, 1);
      assert.ok(m.count >= 4, `${crop.id}/${q.id}: gate question icon draws pixels`);
    }
  }
  for (const em of CONSULTING_EMAILS) {
    for (const mood of ['ask', 'love', 'angry']) {
      const m = makeMockCtx();
      drawNeighborReaction({ width: 304, height: 112, getContext: () => m }, mood, 1.2, em.id);
      assert.ok(m.count >= 15, `${em.id}/${mood}: animated neighbor problem diorama draws scene`);
    }
  }
  assert.equal(typeof fullOverspray.truth, 'function', 'evaluateSoilPlan returns truth function for per-plant overspray detection');
  assert.ok(fullOverspray.wasteFrac > 0.4 && preciseFence.wasteFrac < 0.06, 'overspray wasteFrac distinguishes flooding healthy soil from precision boundary');

  // 9. Diminishing-loss health curve (fast initial drop, then slower and slower) & 4-row tractor seeding pose
  assert.equal(healthFromStress(0), 1);
  const d1 = (1 - healthFromStress(0.2)) / 0.2;
  const d2 = (healthFromStress(0.2) - healthFromStress(0.8)) / 0.6;
  const d3 = (healthFromStress(0.8) - healthFromStress(2.0)) / 1.2;
  const d4 = (healthFromStress(2.0) - healthFromStress(4.5)) / 2.5;
  assert.ok(d1 > d2 && d2 > d3 && d3 > d4, `first few % drop fastest, then slow down (${d1.toFixed(2)} > ${d2.toFixed(2)} > ${d3.toFixed(2)} > ${d4.toFixed(2)})`);
  assert.ok(healthFromStress(10) >= 0.32, 'health cushions smoothly above 32%');

  const pRow0 = tractorSeedPose(0.88);
  const pRow1 = tractorSeedPose(0.62);
  const pRow2 = tractorSeedPose(0.38);
  const pRow3 = tractorSeedPose(0.12);
  assert.deepEqual([pRow0.row, pRow1.row, pRow2.row, pRow3.row], [0, 1, 2, 3], 'tractor passes through all 4 rows');
  assert.deepEqual([pRow0.dir, pRow1.dir, pRow2.dir, pRow3.dir], [1, -1, 1, -1], 'tractor alternates direction across rows');

  // 10. All 6 happy celebrations & 5 angry neighbor animations draw cleanly
  assert.equal(NEIGHBOR_CELEBRATIONS.length, 6);
  assert.equal(NEIGHBOR_ANGER_STYLES.length, 5);
  for (const st of NEIGHBOR_CELEBRATIONS) {
    const m = makeMockCtx();
    drawNeighborReaction({ width: 304, height: 112, getContext: () => m }, 'love', 1.4, 'em_termostato', st);
    assert.ok(m.count >= 18, `neighbor celebration ${st} draws scene`);
  }
  for (const st of NEIGHBOR_ANGER_STYLES) {
    const m = makeMockCtx();
    drawNeighborReaction({ width: 304, height: 112, getContext: () => m }, 'angry', 1.4, 'em_termostato', st);
    assert.ok(m.count >= 18, `neighbor anger ${st} draws scene`);
  }

  // 11. Loss-driven farmer hints: never suggests seeding after buying Seeder Tractor (up.seeder >= 1),
  //     and picks whichever issue is costing the most harvest ATM (respecting Part 1 vs Part 2 gating)!
  const fieldsWithTractor = [
    {
      owned: true,
      cropId: 'wheat',
      upgrades: { seeder: 1, birdDefense: 0, fungicide: 0, fungusLab: 0, soilProbe: 0, irrigation: 0, fertilizer: 0, autoSorter: 0 },
    },
  ];
  const rtOnlyUnsown = [
    {
      cropId: 'wheat',
      seededFrac: 0,
      lossByCause: { seeding: 0.45, birds: 0, fungus: 0, dry: 0, nut: 0 },
      birds: [],
    },
  ];
  assert.equal(
    selectLossDrivenFarmerTip(fieldsWithTractor, rtOnlyUnsown),
    null,
    'never recommends seeding once player already bought a Seeder Tractor (up.seeder >= 1)',
  );

  // When both dryness (mild) and birds (severe!) are hurting Field #1, birds win because bird loss is higher!
  const rtBirdsWorst = [
    {
      cropId: 'wheat',
      seededFrac: 1,
      dryAlert: true,
      dryUrgency: 0.25,
      killedByBirds: 2,
      lossByCause: { seeding: 0, birds: 0.85, fungus: 0, dry: 0.12, nut: 0 },
      birds: [{ id: 1, type: 'crow', state: 'peck' }],
    },
  ];
  const tipBirds = selectLossDrivenFarmerTip(fieldsWithTractor, rtBirdsWorst);
  assert.ok(tipBirds && tipBirds.trackId === 'birdDefense', `expected birdDefense when birds cost the most, got ${tipBirds?.trackId}`);
  const dismissed = new Set(['0:birdDefense']);
  const tipNext = selectLossDrivenFarmerTip(fieldsWithTractor, rtBirdsWorst, dismissed);
  assert.ok(tipNext && tipNext.trackId === 'irrigation', `dismissing bird tip falls back to next costliest issue (irrigation), got ${tipNext?.trackId}`);

  // In Part 1 (part2Unlocked === false), once birdDefense === 1 (Digital Scarecrow), tips fall back to irrigation instead of Lv 2 AI!
  const fieldsPart1Scarecrow = [
    {
      owned: true,
      cropId: 'wheat',
      upgrades: { seeder: 1, birdDefense: 1, fungicide: 0, fungusLab: 0, soilProbe: 0, irrigation: 0, fertilizer: 0, autoSorter: 0 },
    },
  ];
  const tipPart1 = selectLossDrivenFarmerTip(fieldsPart1Scarecrow, rtBirdsWorst, new Set(), false);
  assert.ok(tipPart1 && tipPart1.trackId === 'irrigation', `Part 1 caps birdDefense at Lv 1 and recommends irrigation next, got ${tipPart1?.trackId}`);

  // Settings toggle farmTips persists cleanly
  assert.equal(sanitize({}).farmTips, true);
  assert.equal(sanitize({ farmTips: false }).farmTips, false);
});

test('my farm polish: perimeter route to/from P0, shop icons, 3-stage warning signs, central computer desk, follower dogs & 15s false-alarm jam', () => {
  const makeColorMockCtx = () => {
    let draws = 0;
    const colors = [];
    let curFill = '#000';
    return {
      get count() { return draws; },
      colors,
      imageSmoothingEnabled: false,
      get fillStyle() { return curFill; },
      set fillStyle(v) { curFill = String(v).toLowerCase(); },
      strokeStyle: '#000',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      save() {},
      restore() {},
      translate() {},
      scale() {},
      clearRect() {},
      fillRect() { draws++; colors.push(curFill); },
      strokeRect() { draws++; },
      beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, arc() {}, ellipse() {},
      fill() { draws++; colors.push(curFill); },
      stroke() { draws++; },
      fillText() { draws++; colors.push(curFill); },
      measureText(s) { return { width: String(s).length * 5 }; },
    };
  };

  // 1. Rectangular perimeter route on both fields (MAX_FIELDS = 2): closest point P0 along the 4 edges, loops all 4 corners, closes back at exact P0!
  const fnNorm = (fi, u, v) => fieldUVToNorm(360, 320, fi, u, v);
  const desk = getComputerDeskNorm(360, 320);
  assert.ok(Math.abs(desk.nx - 0.50) < 0.015, `central computer desk centered horizontally at nx~0.50 (got ${desk.nx})`);
  const f0Bottom = fnNorm(0, 0.5, 1.0);
  assert.ok(desk.ny > f0Bottom.ny && desk.ny < 0.96, `central computer desk sits below the 2 fields on the central lane (${f0Bottom.ny} < ${desk.ny})`);

  const door = farmhouseDoorNorm(360, 320);
  assert.ok(Math.abs(door.nx - 0.503) < 0.02 && door.ny > 0.22 && door.ny < 0.34, `farmhouse door aligns with central path top (${door.nx}, ${door.ny})`);

  for (let fi = 0; fi < MAX_FIELDS; fi++) {
    const route = computeFieldPerimeterRoute(fnNorm, fi, desk.nx, desk.ny);
    assert.equal(route.travelWps.length, 1, `field ${fi}: travel goes straight to P0`);
    assert.deepEqual(route.travelWps[0], route.p0);
    const lastWp = route.workWps[route.workWps.length - 1];
    assert.ok(Math.hypot(lastWp.nx - route.p0.nx, lastWp.ny - route.p0.ny) < 1e-9, `field ${fi}: perimeter loop closes back at exact P0`);
    assert.ok(route.workWps.length >= 4 && route.workWps.length <= 5, `field ${fi}: visits all 4 corners and closes at P0 (${route.workWps.length} wps)`);

    // Verify P0 is genuinely minimal distance along the rectangle perimeter
    const [c0, c1, c2, c3] = route.corners;
    const perimExpected =
      Math.hypot(c1.nx - c0.nx, c1.ny - c0.ny) +
      Math.hypot(c2.nx - c1.nx, c2.ny - c1.ny) +
      Math.hypot(c3.nx - c2.nx, c3.ny - c2.ny) +
      Math.hypot(c0.nx - c3.nx, c0.ny - c3.ny);
    let perimGot = 0;
    let prev = route.p0;
    for (const wp of route.workWps) {
      perimGot += Math.hypot(wp.nx - prev.nx, wp.ny - prev.ny);
      prev = wp;
    }
    assert.ok(Math.abs(perimGot - perimExpected) < 1e-6, `field ${fi}: workWps traverses 100% of perimeter (${perimGot} vs ${perimExpected})`);
    const dP0 = Math.hypot(desk.nx - route.p0.nx, desk.ny - route.p0.ny);
    for (let s = 0; s < 4; s++) {
      const a = route.corners[s], b = route.corners[(s + 1) % 4];
      for (let k = 0; k <= 20; k++) {
        const t = k / 20;
        const candD = Math.hypot(desk.nx - (a.nx + (b.nx - a.nx) * t), desk.ny - (a.ny + (b.ny - a.ny) * t));
        assert.ok(dP0 <= candD + 1e-9, `field ${fi}: P0 is closest point on perimeter`);
      }
    }
  }

  // Follower companions (farm_dog, robo_dog, plasma_hound, singularity_pack) & luxury prestige items
  assert.ok(FARMER_OUTFITS.some((o) => o.cost >= 700000), 'includes ultra-expensive prestige outfits impossible to buy all');
  assert.ok(FARMER_HATS.some((h) => h.cost >= 600000), 'includes ultra-expensive prestige hats');
  for (const dogId of ['farm_dog', 'robo_dog', 'plasma_hound', 'singularity_pack']) {
    const dogProf = sanitizeProfile({
      hair: 'long', hairColor: 'blonde', quizDone: true, rewardClaimed: true,
      answers: Array(19).fill(3), hat: 'cosmic_sovereign', outfit: 'omega_suit', gadget: dogId,
      ownedHats: ['straw', 'cosmic_sovereign'], ownedOutfits: ['classic', 'omega_suit'], ownedGadgets: ['none', dogId],
    });
    const ctxDog = makeColorMockCtx();
    drawFieldFarmerPx(ctxDog, 120, 120, { dir: 1, moving: true }, 0.8, dogProf);
    assert.ok(ctxDog.count >= 25, `${dogId}: renders running field farmer + follower companion`);
  }

  // 2. Shop icons: all 8 unified upgrade tracks + all 4 crops render crisp pixels
  const shopKeys = [...UPGRADE_TRACKS.map((t) => t.id), ...CROPS.map((c) => c.id)];
  assert.equal(shopKeys.length, 12);
  for (const key of shopKeys) {
    const m = makeColorMockCtx();
    const cv = { width: 0, height: 0, getContext: () => m };
    drawShopItemIcon(cv, key);
    assert.equal(cv.width, 28, `${key}: sets 28px base width`);
    assert.equal(cv.height, 28, `${key}: sets 28px base height`);
    assert.ok(m.count >= 10, `${key}: shop icon renders detailed pixel art (${m.count} ops)`);
  }

  // 3. Redesigned warning signs: custom blue drop, green drop, purple fungus + 3-stage '!' -> red '!' -> two red '!!' -> treating check
  const ctxDry1 = makeColorMockCtx();
  drawFieldWarningSignPx(ctxDry1, 60, 20, 68, { kind: 'dry', lbl: 'ACQUA', col: '#1b769e', urg: 0.20 }, 0.5);
  assert.ok(ctxDry1.colors.includes('#2696e8'), 'dry warning draws blue water drop (#2696e8)');
  assert.ok(ctxDry1.colors.includes('#fff3c4') && ctxDry1.colors.includes('#1b2631'), 'Stage 1 draws non-red charcoal ! on cream halo');
  assert.ok(!ctxDry1.colors.includes('#e52521'), 'Stage 1 (urg < 0.42) has ZERO bright red ! pixels');

  const ctxNut2 = makeColorMockCtx();
  drawFieldWarningSignPx(ctxNut2, 60, 20, 68, { kind: 'nut', lbl: ' CONCIME', col: '#2f8a4c', urg: 0.55 }, 0.5);
  assert.ok(ctxNut2.colors.includes('#3eb54a'), 'nut warning draws green nutrient drop (#3eb54a)');
  const redStage2 = ctxNut2.colors.filter((c) => c === '#e52521').length;
  assert.ok(redStage2 >= 2, `Stage 2 (0.42 <= urg < 0.75) draws single bright red ! (${redStage2} ops)`);

  const ctxFungus3 = makeColorMockCtx();
  drawFieldWarningSignPx(ctxFungus3, 60, 20, 68, { kind: 'fungus', lbl: 'FUNGHI', col: '#7b2cbf', urg: 0.85 }, 0.1);
  assert.ok(ctxFungus3.colors.includes('#7b2cbf'), 'fungus warning draws purple mushroom cap (#7b2cbf)');
  const redStage3 = ctxFungus3.colors.filter((c) => c === '#e52521').length;
  assert.ok(redStage3 >= redStage2 * 2, `Stage 3 (urg >= 0.75) draws TWO bright red !! (${redStage3} vs ${redStage2})`);

  const ctxTreating = makeColorMockCtx();
  drawFieldWarningSignPx(ctxTreating, 60, 20, 68, { kind: 'dry', lbl: 'ACQUA', col: '#1b769e', urg: 0.90, treating: true }, 0.5);
  assert.ok(ctxTreating.colors.includes('#1f9d62') && !ctxTreating.colors.includes('#e52521'), 'treating warning draws emerald checkmark badge instead of red !');

  // 4. Central computer desk & farmer stacked crates / pulsating OCCUPATO! banner render cleanly
  const ctxDesk = makeColorMockCtx();
  drawCentralComputerDeskPx(ctxDesk, 180, 175, true, 1.0);
  assert.ok(ctxDesk.count >= 20, 'central computer desk draws monitor, keyboard, antenna & stool');

  const ctxFarmerHaul = makeColorMockCtx();
  drawFieldFarmerPx(ctxFarmerHaul, 180, 150, {
    dir: 1, moving: true, task: 'haul', carriedCrates: 4, perspScale: 0.55, busyFlash: 1.6, busyPulse: 1.0,
  }, 1.0, defaultProfile());
  assert.ok(ctxFarmerHaul.colors.includes('#ff2525') || ctxFarmerHaul.colors.includes('#e02424'), 'busy farmer draws red OCCUPATO!/BUSY! banner');
  assert.ok(ctxFarmerHaul.colors.includes('#c89658'), 'hauling farmer draws stacked wooden harvest crates');

  // 5. Headless FarmGame check: flashFarmerBusy produces zero toast + bounces busyPulse; untreated stressor age accelerates & escalates urg!
  let toastCalls = 0;
  const mockState = { coins: 100, farm: defaultFarm(), profile: defaultProfile(), farmTips: true };
  const mockRoot = { querySelector: () => null };
  const fg = new FarmGame(mockRoot, {
    getState: () => mockState,
    save() {},
    toast() { toastCalls++; },
    syncCoins() {},
  });
  fg.farmer = {
    fieldIdx: 0, nx: 0.25, ny: 0.65, dir: 1, facing: 1, moving: false,
    waypoints: [], job: null, sowQueue: [], busyFlash: 0, busyPulse: 0,
    carriedCrates: 0, crateColors: [], perspScale: 1, inHouse: false,
    tip: null, tipCooldown: 999,
  };
  fg.flashFarmerBusy();
  assert.equal(toastCalls, 0, 'flashFarmerBusy triggers ZERO toast popups');
  assert.equal(fg.farmer.busyFlash, 1.8);
  assert.equal(fg.farmer.busyPulse, 0.65, 'initial busy click gives subtle 0.65 pop');
  fg.flashFarmerBusy();
  assert.equal(toastCalls, 0, 'repeated busy click still triggers ZERO toast popups');
  assert.equal(fg.farmer.busyPulse, 1.0, 'repeated busy click while visible bounces busyPulse to 1.0');

  // Accelerating untreated dryness stress & escalating urgency (<0.42 -> 0.42..0.75 -> >=0.75)
  fg.phase = 'growing';
  fg.seasonEnded = false;
  fg.seasonDur = 60;
  fg.seasonTime = 10;
  fg.runtime = [fg.makeFieldRuntime(fg.farm.fields[0], 0)];
  const rt = fg.runtime[0];
  rt.seededCount = 16;
  rt.seededFrac = 1;
  rt.spotPlanted = Array(16).fill(true);
  rt.birdCooldown = 999;
  rt.fungusCooldown = 999;
  rt.nutTimer = 999;
  rt.dryAlert = true;
  rt.dryAge = 0;
  rt.dryDmg = 0;

  const stressBefore = rt.stress;
  fg.stepGrowing(1.0);
  const rateEarly = rt.stress - stressBefore;
  const urgStage1 = rt.dryUrgency;
  assert.ok(urgStage1 < 0.42, `fresh dryness starts in Stage 1 non-red ! (urg=${urgStage1.toFixed(3)})`);

  for (let i = 0; i < 8; i++) fg.stepGrowing(1.0);
  const urgStage2 = rt.dryUrgency;
  assert.ok(urgStage2 >= 0.42 && urgStage2 < 0.75, `medium untreated dryness escalates to Stage 2 single red ! (urg=${urgStage2.toFixed(3)})`);

  for (let i = 0; i < 10; i++) fg.stepGrowing(1.0);
  const stressPreLate = rt.stress;
  fg.stepGrowing(1.0);
  const rateLate = rt.stress - stressPreLate;
  const urgStage3 = rt.dryUrgency;
  assert.ok(urgStage3 >= 0.75, `long untreated dryness escalates to Stage 3 double red !! (urg=${urgStage3.toFixed(3)})`);
  assert.ok(rateLate > rateEarly * 2.0, `untreated dryness damage accelerates significantly over time (${rateLate.toFixed(4)} > 2x ${rateEarly.toFixed(4)})`);

  // 6. Strict zero raw emoji check across js/farm/*, js/profile.js, My Farm/Profile CSS, and #screen-farm in index.html
  const emojiRe = /\p{Extended_Pictographic}/u;
  for (const rel of ['js/farm/game.js', 'js/farm/art.js', 'js/farm/data.js', 'js/farm/minigames.js', 'js/profile.js']) {
    const txt = readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
    assert.equal(emojiRe.test(txt), false, `${rel} must contain ZERO raw emoji`);
  }
  const styleCss = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8');
  const farmCssIdx = styleCss.indexOf('MY FARM (CAPSTONE MAP)');
  assert.ok(farmCssIdx > 0, 'MY FARM section exists in css/style.css');
  assert.equal(emojiRe.test(styleCss.slice(farmCssIdx)), false, 'My Farm & Profile CSS must contain ZERO raw emoji');
  const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const farmStart = indexHtml.indexOf('id="screen-farm"');
  assert.ok(farmStart > 0, '#screen-farm exists in index.html');
  const nextSection = indexHtml.indexOf('<section', farmStart + 10);
  const farmHtml = indexHtml.slice(farmStart, nextSection > 0 ? nextSection : undefined);
  assert.equal(emojiRe.test(farmHtml), false, '#screen-farm HTML must contain ZERO raw emoji');
});

test('farmer profile, free hair colors, & 19-question 8D AI ethics spider test (Life vs Farm split + Maya, Leo, Noor, Eli, Sofia)', () => {
  assert.equal(ETHICS_DIMENSIONS.length, 8);
  assert.equal(ETHICS_QUESTIONS.length, 19);
  assert.equal(ETHICS_ARCHETYPES.length, 13);
  assert.deepEqual(HAIR_COLORS.map((c) => c.id), ['black', 'brown', 'blonde']);

  // Bilingual 100% IT + EN coverage across all questions, dimensions, archetypes, hair styles/colors & wardrobe items
  for (const d of ETHICS_DIMENSIONS) assert.ok(d.name && d.nameEn && d.low && d.lowEn && d.high && d.highEn, `dim i18n: ${d.id}`);
  for (const q of ETHICS_QUESTIONS) assert.ok(q.q && q.qEn && q.minLbl && q.minLblEn && q.maxLbl && q.maxLblEn && q.labels.length === 5 && q.labelsEn.length === 5, `q i18n: ${q.id}`);
  for (const a of ETHICS_ARCHETYPES) assert.ok(a.playfulName && a.playfulNameEn && a.canonicalName && a.canonicalNameEn && a.desc && a.descEn, `arch i18n: ${a.id}`);
  for (const h of HAIR_STYLES) assert.ok(h.name && h.nameEn);
  for (const hc of HAIR_COLORS) assert.ok(hc.name && hc.nameEn && hc.dark && hc.main && hc.hi);
  for (const it of [...FARMER_HATS, ...FARMER_OUTFITS, ...FARMER_GADGETS]) assert.ok(it.name && it.nameEn && it.desc && it.descEn, `wardrobe i18n: ${it.id}`);

  // Validation rules: reject untouched nulls, floats, out-of-range, or wrong length
  assert.equal(isValidEthicsAnswers(Array(19).fill(null)), false, 'untouched sliders rejected');
  assert.equal(isValidEthicsAnswers([...Array(18).fill(3), null]), false, '18/19 answered rejected');
  assert.equal(isValidEthicsAnswers([...Array(18).fill(3), 3.5]), false, 'float rejected');
  assert.equal(isValidEthicsAnswers([...Array(18).fill(3), 0]), false, '0 rejected');
  assert.equal(isValidEthicsAnswers([...Array(18).fill(3), 6]), false, '6 rejected');
  assert.equal(isValidEthicsAnswers(Array(19).fill(3)), true, '19 integers 1..5 accepted');

  // All 3s -> exact eight scores of 3, 50% each, and zero single-question positive counterfactual influence
  const neutral = evaluateEthicsProfile(Array(19).fill(3));
  assert.deepEqual(neutral.dims, [3, 3, 3, 3, 3, 3, 3, 3], 'all 3s produce eight exact scores of 3');
  assert.deepEqual(neutral.percentages, [50, 50, 50, 50, 50, 50, 50, 50]);
  assert.equal(neutral.influential.noPositiveInfluence, true, 'all-3s reports overall combination determined result');

  // Extreme answers stay strictly in [1, 5]
  for (const fillVal of [1, 5]) {
    const d = computeEthicsDimensions(Array(19).fill(fillVal));
    assert.ok(d.every((v) => v >= 1 && v <= 5), `extreme ${fillVal} stays in [1, 5]`);
  }
  assert.equal(dimensionToPercent(1), 0);
  assert.equal(dimensionToPercent(3), 50);
  assert.equal(dimensionToPercent(5), 100);

  // Validate all 5 Example Participants (Maya, Leo, Noor, Eli, Sofia) to full floating-point precision!
  for (const ex of EXAMPLE_PARTICIPANTS) {
    const res = evaluateEthicsProfile(ex.answers);
    assert.ok(res, `${ex.name}: valid profile`);
    res.dims.forEach((got, i) => {
      assert.ok(
        Math.abs(got - ex.expectedDims[i]) < 1e-9,
        `${ex.name} D${i + 1}: expected ${ex.expectedDims[i]}, got ${got}`,
      );
    });
    assert.equal(res.primary.archetype.id, ex.expectedId, `${ex.name}: expected ${ex.expectedCanonicalEn}, got ${res.primary.archetype.canonicalNameEn}`);
    assert.equal(res.primary.archetype.canonicalNameEn, ex.expectedCanonicalEn);
    assert.ok(res.primary.similarity > res.secondary.similarity, `${ex.name}: primary similarity > secondary`);
    assert.ok(res.influential.mostInfluential && res.influential.mostInfluential.influence > 0, `${ex.name}: has dynamic most influential question`);
    assert.ok(res.influential.mostInfluential.affectedDims.length >= 1, `${ex.name}: most influential question lists affected dimensions`);
  }

  // Epoch-2 15-answer profile migrates seamlessly without losing quizDone or unlocks!
  const migrated15 = sanitizeProfile({
    ethicsEpoch: ETHICS_EPOCH,
    hair: 'long',
    hairColor: 'blonde',
    quizDone: true,
    rewardClaimed: true,
    answers: [5, 4, 2, 1, 5, 4, 3, 2, 1, 1, 5, 5, 1, 2, 3],
    hat: 'ethics_emerald',
    outfit: 'ethics_gold',
  });
  assert.equal(migrated15.quizDone, true, 'epoch-2 15-answer profile stays quizDone=true');
  assert.equal(migrated15.answers.length, 19);
  assert.equal(migrated15.hairColor, 'blonde');

  // Save sanitization & uncustomized shadow face -> quiz unlock free dual rewards + hairColor
  const defP = defaultProfile();
  assert.equal(defP.quizDone, false);
  assert.equal(defP.ethicsEpoch, ETHICS_EPOCH);
  assert.equal(defP.hairColor, 'brown');
  assert.equal(resolveFarmerAppearance(defP).customized, false, 'starts uncustomized in shadow');
  const sanUnlocked = sanitizeProfile({
    ethicsEpoch: ETHICS_EPOCH,
    hair: 'long',
    hairColor: 'black',
    quizDone: true,
    rewardClaimed: true,
    answers: EXAMPLE_PARTICIPANTS[0].answers,
    hat: 'ethics_emerald',
    outfit: 'ethics_gold',
    gadget: 'bee_drone',
    ownedGadgets: ['none', 'bee_drone'],
  });
  assert.equal(sanUnlocked.quizDone, true);
  assert.equal(sanUnlocked.hair, 'long');
  assert.equal(sanUnlocked.hairColor, 'black');
  assert.equal(sanUnlocked.hat, 'ethics_emerald');
  assert.equal(sanUnlocked.outfit, 'ethics_gold');
  assert.equal(sanUnlocked.gadget, 'bee_drone');
  const app = resolveFarmerAppearance(sanUnlocked);
  assert.equal(app.customized, true);
  assert.equal(app.hair, 'long');
  assert.equal(app.hairColor, 'black');
  assert.equal(app.hatId, 'ethics_emerald');
  assert.equal(app.outfitId, 'ethics_gold');
  assert.equal(app.gadgetId, 'bee_drone');

  // Shadow vs revealed avatar drawing works in mock canvas across hair styles & colors
  let shadowRects = 0, colorRects = 0;
  const mockCv = (counter) => ({
    width: 28, height: 28,
    getContext: () => ({ imageSmoothingEnabled: false, clearRect() {}, fillRect() { counter(); } }),
  });
  drawFarmerAvatarCanvas(mockCv(() => shadowRects++), defP);
  drawFarmerAvatarCanvas(mockCv(() => colorRects++), sanUnlocked);
  assert.ok(shadowRects >= 8 && colorRects > shadowRects, `shadow (${shadowRects}) vs detailed customized avatar (${colorRects})`);

  // Quiz uses 1-5 range sliders instead of 1-5 buttons
  const profileSrc = readFileSync(new URL('../js/profile.js', import.meta.url), 'utf8');
  assert.ok(profileSrc.includes('type="range"') && profileSrc.includes('min="1" max="5" step="1"'), 'AI Ethics Quiz uses 1-5 range sliders');
  assert.ok(!profileSrc.includes('pf-stop'), 'legacy 1-5 quiz buttons removed');
});

test('old-account Spider sync, negative wallet & debt-dampened penalties, -10/-1 consulting confirm, and temporary station unlocks', async () => {
  // 1. Legacy Dec 9-12 old account with float coins (12.5), missing profile, & teacher-bumped adminRev syncs Spider cleanly
  const legacyRaw = sanitize({
    playerId: '33333333-3333-4333-8333-333333333333',
    name: { e: 0, n: NOUNS.findIndex((x) => x.w === 'Mucca'), a: 0, num: 19 },
    coins: 12.5,
    totalEarned: 88.5,
    farmersServed: 5,
    valley: ['anatre'],
    accountSynced: true,
    adminRev: 0,
  });
  assert.equal(Number.isInteger(legacyRaw.coins), true, 'legacy float coins rounded to safe integer');
  assert.equal(Number.isInteger(legacyRaw.totalEarned), true, 'legacy float totalEarned rounded to safe integer');
  assert.equal(legacyRaw.profile.quizDone, false, 'legacy account starts with clean defaultProfile');

  const packedFloat = packStateForCloud({ ...legacyRaw, coins: 19.5, totalEarned: 101.5, farmersServed: 4.5 });
  assert.equal(Number.isInteger(packedFloat.coins), true);
  assert.equal(Number.isInteger(packedFloat.totalEarned), true);
  assert.equal(Number.isInteger(packedFloat.farmersServed), true);

  const recoveredName = parseNameFromKey('mucca coraggiosa 19');
  assert.ok(recoveredName && isValidName(recoveredName), 'parseNameFromKey deterministically reconstructs name tuple from legacy name_key');
  assert.equal(formatName(recoveredName), '🐄 Mucca Coraggiosa 19');

  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  assert.equal((await registerAccount(legacyRaw, '4321', { storage })).ok, true, 'legacy pre-Spider account registered');

  // Teacher gave +50 bonus while student's browser still had adminRev=0
  await adminUpdatePlayer(LOCAL_PREVIEW_ADMIN_PASS, legacyRaw.playerId, {
    coins: legacyRaw.coins + 50,
    totalEarned: legacyRaw.totalEarned + 50,
    valley: ['anatre', 'girasoli'],
  }, { storage });

  // Student now completes the 19-question AI Ethics Spider across winters on their old account!
  const leoAnswers = EXAMPLE_PARTICIPANTS[1].answers;
  legacyRaw.profile = sanitizeProfile({
    ethicsEpoch: ETHICS_EPOCH,
    hair: 'short', hairColor: 'brown', quizDone: true, rewardClaimed: true,
    answers: leoAnswers, hat: 'ethics_emerald', outfit: 'ethics_gold', gadget: 'none',
    ethicsData: { updatedAt: '2026-12-16T07:00:00.000Z', epoch: ETHICS_EPOCH },
  });

  // Step 1 receives adminUpdated=true; Step 2 immediately pushes Spider with updated adminRev (mirroring pushScore(true))
  const step1 = await syncAccount(legacyRaw, { storage });
  assert.equal(step1.ok, true);
  assert.equal(step1.adminUpdated, true);
  legacyRaw.adminRev = step1.adminRev;
  legacyRaw.coins = step1.coins;
  legacyRaw.totalEarned = step1.totalEarned;
  legacyRaw.valley = step1.valley;
  const step2 = await syncAccount(legacyRaw, { storage });
  assert.equal(step2.ok, true);
  assert.equal(step2.adminUpdated, false);

  const admList = await adminListPlayers(LOCAL_PREVIEW_ADMIN_PASS, { storage });
  assert.equal(admList.ok, true);
  assert.equal(admList.players.length, 1);
  assert.deepEqual(admList.players[0].ethics?.answers, leoAnswers, 'old account Spider appears in Admin Console after two-step sync');
  assert.deepEqual(admList.players[0].valley, ['anatre', 'girasoli'], 'teacher-added valley items preserved on old account');

  // 2. Negative wallet balance (debt) & progressive lowered wrong-answer penalty below 0
  assert.equal(sanitize({ coins: -170 }).coins, -170, 'sanitize preserves negative wallet coins');
  assert.equal(encodeAvatarTag(legacyRaw.profile).split('|').length, 6, '1-arg encodeAvatarTag stays 6-field backward-compatible');
  const debtTag = encodeAvatarTag(legacyRaw.profile, -170);
  assert.equal(decodeSignedCoins(['anatre', debtTag], 0), -170, '7th avatar tag field round-trips negative debt even when DB column clamps to 0');

  legacyRaw.coins = -170;
  await syncAccount(legacyRaw, { storage });
  const admDebt = await adminListPlayers(LOCAL_PREVIEW_ADMIN_PASS, { storage });
  assert.equal(admDebt.players[0].coins, -170, 'Admin Console sees exact negative debt balance');
  const loginDebt = await loginAccount('mucca coraggiosa 19', '4321', { storage });
  assert.equal(loginDebt.ok, true);
  assert.equal(loginDebt.coins, -170, 'loginAccount restores exact negative debt balance');
  assert.deepEqual(loginDebt.state?.profile?.ethicsData?.answers, leoAnswers, 'loginAccount preserves Spider on debt account');

  assert.equal(computeConsultingPenalty(50, 200), 200, 'full 200 penalty when coins >= 0');
  assert.equal(computeConsultingPenalty(0, 200), 200, 'full 200 penalty at 0 coins (allows crossing into negative)');
  const penAtMinus10 = computeConsultingPenalty(-10, 200);
  const penAtMinus170 = computeConsultingPenalty(-170, 200);
  const penAtMinus600 = computeConsultingPenalty(-600, 200);
  assert.ok(penAtMinus10 < 200 && penAtMinus170 < penAtMinus10 && penAtMinus600 <= penAtMinus170 && penAtMinus600 >= 15,
    `debt penalty lowers smoothly below 0 (${penAtMinus10} -> ${penAtMinus170} -> ${penAtMinus600})`);

  // 3. Consulting modal has -10 / -1 dual loss weights + explicit #cm-confirm lock-in button
  const mgSrc = readFileSync(new URL('../js/farm/minigames.js', import.meta.url), 'utf8');
  assert.ok(mgSrc.includes('id="cm-confirm"') && mgSrc.includes('sel-heavy') && mgSrc.includes('sel-light'),
    'consulting email renders -10 (sel-heavy) and -1 (sel-light) weights with #cm-confirm lock-in button');

  // 4. Whole game unlocked (Stations 1-7 + My Farm Part 1 & Part 2)
  assert.equal(CONFIG.UNLOCK_ALL_PREVIOUS_LEVELS, true, 'all previous Stations 1-7 unlocked');
  assert.equal(CONFIG.UNLOCK_WHOLE_GAME, true, 'whole game unlocked');
});

test('Spider Epoch 2 reset preserving character shop items, 2-questions-per-Winter batch progression, and My Farm home screen', async () => {
  // 1. Pre-reset student account with all-3s Spider + purchased cyber helmet, gold tee, and AI robot dog:
  //    Spider resets cleanly while 100% of bought/equipped character items stay equipped & visible!
  const preResetSave = sanitize({
    playerId: '44444444-4444-4444-8444-444444444444',
    name: { e: 1, n: 1, a: 0, num: 33 },
    coins: 420,
    totalEarned: 1850,
    farmersServed: 8,
    valley: ['anatre', 'mulino'],
    profile: {
      // Notice: NO ethicsEpoch (legacy pre-reset Spider!)
      hair: 'long',
      hairColor: 'blonde',
      hairChosen: true,
      quizDone: true,
      rewardClaimed: true,
      answers: Array(19).fill(3),
      hat: 'cyber_helm',
      outfit: 'ethics_gold',
      gadget: 'robo_dog',
      ownedHats: ['straw', 'ethics_emerald', 'cyber_helm'],
      ownedOutfits: ['classic', 'ethics_gold'],
      ownedGadgets: ['none', 'farm_dog', 'robo_dog'],
    },
  });
  assert.equal(preResetSave.profile.ethicsEpoch, ETHICS_EPOCH, 'bumped to ETHICS_EPOCH = 2');
  assert.equal(preResetSave.profile.quizDone, false, 'pre-reset Spider quizDone reset to false');
  assert.equal(preResetSave.profile.ethicsData, null, 'pre-reset Spider ethicsData cleared');
  assert.ok(preResetSave.profile.answers.every((v) => v === null), 'all 19 pre-reset answers reset to null');
  assert.equal(preResetSave.profile.hat, 'cyber_helm', 'bought cyber_helm stays equipped after Spider reset');
  assert.equal(preResetSave.profile.outfit, 'ethics_gold', 'unlocked ethics_gold tee stays equipped after Spider reset');
  assert.equal(preResetSave.profile.gadget, 'robo_dog', 'bought robo_dog companion stays equipped after Spider reset');
  assert.deepEqual(preResetSave.profile.ownedGadgets, ['none', 'farm_dog', 'robo_dog'], 'all bought dogs/gadgets preserved');
  const resetAppearance = resolveFarmerAppearance(preResetSave.profile);
  assert.equal(resetAppearance.customized, true, 'farmer stays colorful & customized (not reverted to shadow)');
  assert.equal(resetAppearance.hatId, 'cyber_helm');
  assert.equal(resetAppearance.gadgetId, 'robo_dog');

  // 2. 2-questions-per-Winter sequential progression across 10 winters (9 pairs of 2 + final 1 = 19)
  assert.equal(WINTER_ETHICS_BATCH_SIZE, 2);
  assert.equal(WINTER_ETHICS_COIN_PER_Q, 250);
  assert.equal(WINTER_ETHICS_COMPLETION_BONUS, 1500);
  assert.equal(typeof openWinterEthicsModal, 'function');

  const simProf = sanitizeProfile(preResetSave.profile);
  const batches = [];
  while (true) {
    const pair = nextWinterEthicsIndices(simProf);
    assert.deepEqual(getNextWinterEthicsIndices(simProf), pair);
    if (!pair.length) break;
    batches.push(pair);
    for (const qIdx of pair) simProf.answers[qIdx] = EXAMPLE_PARTICIPANTS[4].answers[qIdx];
  }
  assert.equal(batches.length, 10, '19 questions asked across 10 winters (9 pairs + 1 final)');
  assert.deepEqual(batches[0], [0, 1], 'Winter 1 asks Q01 & Q02');
  assert.deepEqual(batches[1], [2, 3], 'Winter 2 asks Q03 & Q04');
  assert.deepEqual(batches[8], [16, 17], 'Winter 9 asks Q17 & Q18');
  assert.deepEqual(batches[9], [18], 'Winter 10 asks Q19');

  // 3. Partial Winter answers sync via __ethp2: and appear as ethicsPartial in Admin Console;
  //    completing 19/19 promotes to __eth2: full Spider!
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  const partialPlayer = {
    ...preResetSave,
    accountSynced: true,
    adminRev: 0,
    profile: sanitizeProfile({
      ...preResetSave.profile,
      ethicsEpoch: ETHICS_EPOCH,
      quizDone: false,
      answers: [4, 5, 2, 4, ...Array(15).fill(null)],
    }),
  };
  const pTag = encodePartialEthicsTag(partialPlayer.profile);
  assert.ok(pTag && pTag.startsWith('__ethp2:4524'), `partial winter tag encodes 4 answers (${pTag})`);
  const pDec = decodePartialEthicsTag(['anatre', pTag]);
  assert.equal(pDec.answeredCount, 4);
  assert.deepEqual(pDec.answers.slice(0, 4), [4, 5, 2, 4]);

  await registerAccount(partialPlayer, '2468', { storage });
  const admPartial = await adminListPlayers(LOCAL_PREVIEW_ADMIN_PASS, { storage });
  assert.equal(admPartial.players[0].ethics, null, 'partial 4/19 player is not yet counted as completed Spider');
  assert.equal(admPartial.players[0].ethicsPartial?.answeredCount, 4, 'Admin Console tracks 4/19 partial winter progress');

  // 4. My Farm is the default boot Home Screen while keeping Valley Map accessible via #fm-back
  const mainSrc = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  const bootIdx = mainSrc.indexOf('async function boot()');
  assert.ok(bootIdx > 0);
  const bootBody = mainSrc.slice(bootIdx);
  assert.ok(bootBody.includes("showScreen('screen-farm')"), 'boot() opens My Farm (screen-farm) as the new home page');
  assert.ok(mainSrc.includes("$('#fm-back').addEventListener('click', () => showScreen('screen-map'))"), 'Valley Map remains accessible from My Farm via #fm-back');
});

await Promise.all(pending);
console.log(`\n${passed} checks passed`);

