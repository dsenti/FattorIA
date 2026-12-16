// Progress saved in the browser only (localStorage). No accounts, no personal data.
import { CONFIG } from './config.js';
import { isValidName } from './names.js';
import { LEVELS, LEVELS_VERSION } from './sorting/levels.js';
import { SENSORS, QUESTION_IDS } from './sorting/questions.js';
import { compile } from './sorting/tree.js';
import { LAB_OPTIONS, LAB_OPTION_IDS, LAB_VERSION } from './orchard/game.js';
import { HERD_OPTIONS, HERD_OPTION_IDS, HERD_LEVELS_VERSION } from './herd/levels.js';
import { CARDS as QUIZ_CARDS, ROUNDS as QUIZ_ROUNDS, QUIZ_VERSION } from './quiz/cards.js';
import { FLOCK_OPTIONS, FLOCK_OPTION_IDS, FLOCK_VERSION } from './forest/flock.js';
import { FOREST_OPTIONS, FOREST_OPTION_IDS, FOREST_VERSION } from './forest/game.js';
import { VALLEY_IDS } from './valley.js';
import { defaultFarm, sanitizeFarm } from './farm/data.js';
import { defaultProfile, sanitizeProfile } from './profile.js';

const VALID_KEYS = new Set(['weigh', 'sort', 'lab', 'herd', 'flock', 'forest']);
const MAX_HISTORY = 50;

function newPlayerId() {
  try {
    if (crypto.randomUUID) return crypto.randomUUID();
  } catch (e) { /* not a secure context */ }
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function defaultState() {
  return {
    version: 1,
    playerId: newPlayerId(),
    name: null,            // { e, n, a, num } indices, see names.js
    coins: 0,              // coins in the wallet
    totalEarned: 0,        // all coins ever earned (leaderboard "Più ricchi")
    farmersServed: 0,      // number of finished rounds
    levels: { scanner: 0, belt: 0, truck: 0 },   // scanner 0..10, or 100 (secret level)
    day: 1,
    dayFarmers: 0,
    dayCoins: 0,
    fits: [],              // last rounds: { f: farmer id, c: coins, r: error ratio }
    seenHelp: false,       // "how to play" shown once
    seenFlip: false,       // "axis reversed" warning shown once
    lineMode: 'drag',      // how the line is moved: 'drag' (default) or 'sliders' (a setting; kept on restart)
    lineModeSet: false,    // true once the player chose in Impostazioni (older saves switch to 'drag' until then)
    farmTips: true,        // toggleable in Settings: show loss-based farmer upgrade hints at bottom of My Farm
    testMode: false,       // temporary play-test switch: unlocks all map places and all levels
    weighUnlocked: false,  // La pesatura unlocks after La piazza key + lecture passcode
    keys: [],              // Golden Keys earned by finishing stations: ['weigh', 'sort', ...]
    valley: [],            // "La mia valle" owned decorations & agri-tech item IDs
    accountSynced: false,  // true once registered or logged in with animal name + 4-digit PIN
    adminRev: 0,           // server-side revision counter for teacher admin edits
    sort: defaultSort(),   // minigame 2 (Lo smistamento)
    lab: defaultLab(),     // minigame 3 (Il frutteto; stored as "lab", the place it replaced)
    herd: defaultHerd(),   // minigame 4 (Il pascolo — 2 options: bias, rl)
    quiz: defaultQuiz(),   // La piazza (IA o no?), open from the start
    flock: defaultFlock(), // La radura (Il gregge misterioso — Part 1 of Forest duo)
    forest: defaultForest(), // Il bosco (La guida dei funghi KNN — Part 2 of Forest duo)
    farm: defaultFarm(),   // Capstone map: La mia fattoria / My Farm
    profile: defaultProfile(), // Farmer persona look, gadgets & 15Q AI Ethics Spider Profile
  };
}

// Minigame 2 progress. Old saves without it get this.
export function defaultSort() {
  return {
    levelsVersion: LEVELS_VERSION,
    unlocked: false,
    solved: [],
    current: null,
    sensors: [],
    hints: 0,
    hintsBought: 0,
    lente: false,
    fast: false,
    boards: {},
    hinted: {},
    fails: {},
    seenHelp: false,
  };
}

function defaultLevels(version) {
  return {
    levelsVersion: version,
    unlocked: false,
    passed: [],
    stars: {},
    current: null,
    seenHelp: false,
  };
}

export const defaultLab = () => defaultMultiOption(LAB_VERSION, LAB_OPTION_IDS);

export function defaultQuiz() {
  return { ...defaultLevels(QUIZ_VERSION), seen: [] };
}

function defaultMultiOption(version, optIds) {
  const options = {};
  for (const id of optIds) options[id] = { passed: [], stars: {}, current: null };
  return {
    levelsVersion: version,
    unlocked: false,
    option: optIds[0],
    options,
    seenHelp: false,
  };
}

export function defaultHerd() {
  return defaultMultiOption(HERD_LEVELS_VERSION, HERD_OPTION_IDS);
}
export const defaultFlock = () => defaultMultiOption(FLOCK_VERSION, FLOCK_OPTION_IDS);
export const defaultForest = () => defaultMultiOption(FOREST_VERSION, FOREST_OPTION_IDS);

function sanitizeLevels(raw, version, levels) {
  const d = defaultLevels(version);
  if (!raw || typeof raw !== 'object') return d;
  const ids = new Set(levels.map((l) => l.id));
  const same = raw.levelsVersion === version && !('boards' in raw);
  const stars = {};
  if (same && raw.stars && typeof raw.stars === 'object') {
    for (const id of ids) {
      const v = raw.stars[id];
      if (Number.isInteger(v) && v >= 1) stars[id] = Math.min(3, v);
    }
  }
  return {
    levelsVersion: version,
    unlocked: raw.unlocked === true,
    passed: same && Array.isArray(raw.passed) ? [...new Set(raw.passed.filter((id) => ids.has(id)))] : [],
    stars,
    current: same && ids.has(raw.current) ? raw.current : null,
    seenHelp: same && raw.seenHelp === true,
  };
}

export const sanitizeLab = (raw) => sanitizeMultiOption(raw, LAB_VERSION, LAB_OPTIONS, LAB_OPTION_IDS);

const QUIZ_CARD_IDS = new Set(QUIZ_CARDS.map((c) => c.id));
export function sanitizeQuiz(raw) {
  const base = sanitizeLevels(raw, QUIZ_VERSION, QUIZ_ROUNDS);
  const same = raw && raw.levelsVersion === QUIZ_VERSION;
  const seen = same && Array.isArray(raw.seen) ? [...new Set(raw.seen.filter((id) => QUIZ_CARD_IDS.has(id)))] : [];
  return { ...base, seen };
}

function sanitizeMultiOption(raw, version, optMap, optIds) {
  const d = defaultMultiOption(version, optIds);
  if (!raw || typeof raw !== 'object') return d;
  const same = raw.levelsVersion === version;
  const options = {};
  for (const id of optIds) {
    const ids = new Set(optMap[id].levels.map((l) => l.id));
    const src = same && raw.options && raw.options[id];
    const stars = {};
    if (src && src.stars && typeof src.stars === 'object') {
      for (const lid of ids) {
        const v = src.stars[lid];
        if (Number.isInteger(v) && v >= 1) stars[lid] = Math.min(3, v);
      }
    }
    options[id] = {
      passed: src && Array.isArray(src.passed) ? [...new Set(src.passed.filter((lid) => ids.has(lid)))] : [],
      stars,
      current: src && ids.has(src.current) ? src.current : null,
    };
  }
  return {
    levelsVersion: version,
    unlocked: raw.unlocked === true,
    option: same && optIds.includes(raw.option) ? raw.option : optIds[0],
    options,
    seenHelp: same && raw.seenHelp === true,
  };
}

export function sanitizeHerd(raw) {
  return sanitizeMultiOption(raw, HERD_LEVELS_VERSION, HERD_OPTIONS, HERD_OPTION_IDS);
}

export function sanitizeFlock(raw, legacyHerd) {
  if (raw && typeof raw === 'object') {
    if (!raw.options && Array.isArray(raw.passed)) {
      return sanitizeMultiOption({
        levelsVersion: FLOCK_VERSION,
        unlocked: raw.unlocked === true,
        option: 'flock',
        options: { flock: { passed: raw.passed, stars: raw.stars, current: raw.current } },
        seenHelp: raw.seenHelp === true,
      }, FLOCK_VERSION, FLOCK_OPTIONS, FLOCK_OPTION_IDS);
    }
    // Recover any Flock level IDs (e.g. a_due) that may have been written under options.sensors
    const flockValid = new Set(FLOCK_OPTIONS.flock.levels.map((l) => l.id));
    const rawSensors = raw.options?.sensors;
    const misplaced = Array.isArray(rawSensors?.passed) ? rawSensors.passed.filter((id) => flockValid.has(id)) : [];
    if (misplaced.length) {
      const prevFlock = raw.options?.flock || {};
      const mergedPassed = [...new Set([...(Array.isArray(prevFlock.passed) ? prevFlock.passed : []), ...misplaced])];
      const mergedStars = { ...(prevFlock.stars && typeof prevFlock.stars === 'object' ? prevFlock.stars : {}) };
      for (const id of misplaced) {
        const s = rawSensors?.stars?.[id];
        if (Number.isInteger(s) && s > (mergedStars[id] || 0)) mergedStars[id] = s;
      }
      return sanitizeMultiOption({
        ...raw,
        options: { ...raw.options, flock: { ...prevFlock, passed: mergedPassed, stars: mergedStars } },
      }, FLOCK_VERSION, FLOCK_OPTIONS, FLOCK_OPTION_IDS);
    }
    return sanitizeMultiOption(raw, FLOCK_VERSION, FLOCK_OPTIONS, FLOCK_OPTION_IDS);
  }
  const legacy = legacyHerd && legacyHerd.options && legacyHerd.options.anomaly;
  if (!legacy) return defaultFlock();
  return sanitizeMultiOption({
    levelsVersion: FLOCK_VERSION,
    unlocked: legacyHerd.unlocked === true,
    option: 'flock',
    options: { flock: legacy },
    seenHelp: false,
  }, FLOCK_VERSION, FLOCK_OPTIONS, FLOCK_OPTION_IDS);
}

export function sanitizeForest(raw) {
  return sanitizeMultiOption(raw, FOREST_VERSION, FOREST_OPTIONS, FOREST_OPTION_IDS);
}

const LEVEL_GATES = new Map(LEVELS.map((lv) => [lv.id, compile(lv.tree).gates.length]));
const SENSOR_IDS = new Set(SENSORS.map((x) => x.id));
const QIDS = new Set(QUESTION_IDS);

export function sanitizeSort(raw, refund = () => {}) {
  const d = defaultSort();
  if (!raw || typeof raw !== 'object') return d;
  const n = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);
  const sameLevels = raw.levelsVersion === LEVELS_VERSION;
  const boards = {}, hinted = {}, fails = {};
  if (sameLevels) {
    for (const [id, G] of LEVEL_GATES) {
      const b = raw.boards && raw.boards[id];
      if (Array.isArray(b) && b.length === G) boards[id] = b.map((q) => (QIDS.has(q) ? q : null));
      const h = raw.hinted && raw.hinted[id];
      if (Array.isArray(h)) hinted[id] = [...new Set(h.filter((i) => Number.isInteger(i) && i >= 0 && i < G))];
      const f = raw.fails && raw.fails[id];
      if (Number.isInteger(f) && f > 0) fails[id] = Math.min(f, 999);
    }
  }
  const rawSensors = Array.isArray(raw.sensors) ? raw.sensors : [];
  if (rawSensors.includes('calibro')) refund(CONFIG.SORT.CALIBRO_REFUND);
  return {
    levelsVersion: LEVELS_VERSION,
    unlocked: raw.unlocked === true,
    solved: sameLevels && Array.isArray(raw.solved) ? [...new Set(raw.solved.filter((id) => LEVEL_GATES.has(id)))] : [],
    current: sameLevels && LEVEL_GATES.has(raw.current) ? raw.current : null,
    sensors: [...new Set(rawSensors.filter((id) => SENSOR_IDS.has(id)))],
    hints: n(raw.hints),
    hintsBought: n(raw.hintsBought),
    lente: raw.lente === true,
    fast: raw.fast === true,
    boards,
    hinted,
    fails,
    seenHelp: raw.seenHelp === true,
  };
}

function clampLevel(v) {
  const n = Number.isInteger(v) ? v : 0;
  return Math.max(0, Math.min(CONFIG.MAX_LEVEL, n));
}

export function sanitize(raw) {
  const d = defaultState();
  if (!raw || typeof raw !== 'object') return d;
  const signedInt = (v, def) => (Number.isFinite(v) ? Math.round(v) : def);
  const posInt = (v, def) => (Number.isFinite(v) && v >= 0 ? Math.round(v) : def);
  let refund = 0;
  const sort = sanitizeSort(raw.sort, (c) => { refund += c; });
  return {
    version: 1,
    playerId: typeof raw.playerId === 'string' && raw.playerId.length >= 32 ? raw.playerId : d.playerId,
    name: isValidName(raw.name) ? { ...raw.name, e: raw.name.n } : null,
    coins: signedInt(raw.coins, 0) + Math.round(refund),
    totalEarned: posInt(raw.totalEarned, 0),
    farmersServed: posInt(raw.farmersServed, 0),
    levels: {
      scanner: raw.levels?.scanner === CONFIG.SECRET_SCANNER_LEVEL || raw.levels?.fitter === 1 || raw.levels?.fitter === true
        ? CONFIG.SECRET_SCANNER_LEVEL : clampLevel(raw.levels?.scanner),
      belt: clampLevel(raw.levels?.belt),
      truck: clampLevel(raw.levels?.truck),
    },
    day: Math.max(1, posInt(raw.day, 1)),
    dayFarmers: posInt(raw.dayFarmers, 0),
    dayCoins: signedInt(raw.dayCoins, 0),
    fits: Array.isArray(raw.fits) ? raw.fits.slice(-MAX_HISTORY) : [],
    seenHelp: raw.seenHelp === true,
    seenFlip: raw.seenFlip === true,
    lineMode: 'drag',
    lineModeSet: false,
    farmTips: raw.farmTips !== false,
    testMode: raw.testMode === true,
    weighUnlocked: raw.weighUnlocked === true || posInt(raw.farmersServed, 0) > 0,
    keys: Array.isArray(raw.keys) ? [...new Set(raw.keys.filter((k) => VALID_KEYS.has(k)))] : [],
    valley: Array.isArray(raw.valley) ? [...new Set(raw.valley.filter((id) => VALLEY_IDS.has(id)))] : [],
    accountSynced: raw.accountSynced === true,
    adminRev: posInt(raw.adminRev, 0),
    sort,
    lab: sanitizeLab(raw.lab),
    herd: sanitizeHerd(raw.herd),
    quiz: sanitizeQuiz(raw.quiz),
    flock: sanitizeFlock(raw.flock, raw.herd),
    forest: sanitizeForest(raw.forest),
    farm: sanitizeFarm(raw.farm),
    profile: sanitizeProfile(raw.profile),
  };
}

export function loadState() {
  try {
    const txt = localStorage.getItem(CONFIG.STORAGE_KEY);
    if (!txt) return defaultState();
    return sanitize(JSON.parse(txt));
  } catch (e) {
    return defaultState();
  }
}

export function saveState(state) {
  try {
    state.fits = state.fits.slice(-MAX_HISTORY);
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    return false;
  }
}

export function clearState() {
  try { localStorage.removeItem(CONFIG.STORAGE_KEY); } catch (e) { /* ignore */ }
}

export function averageCoins(state) {
  return state.farmersServed > 0 ? state.totalEarned / state.farmersServed : 0;
}
