// Cloud accounts, full-state sync, class ranking, and teacher admin client.
// Uses Supabase REST/RPC when CONFIG.SUPABASE_URL + CONFIG.SUPABASE_ANON_KEY are set;
// falls back seamlessly to a localStorage preview store so every flow works offline & locally.
import { CONFIG } from './config.js';
import { EMOJIS, NOUNS, ADJECTIVES, formatName, isValidName } from './names.js';
import { VALLEY_IDS } from './valley.js';
import { tr, isEn, NOUNS_EN, ADJECTIVES_EN } from './i18n.js';
import {
  ETHICS_EPOCH,
  sanitizeProfile,
  resolveFarmerAppearance,
  ETHICS_QUESTIONS,
  buildEthicsRecord,
  isValidEthicsAnswers,
  migrateLegacyEthicsAnswers,
} from './profile.js';

const LOCAL_CLOUD_KEY = 'fattoria.localCloud.v1';
export const LOCAL_PREVIEW_ADMIN_PASS = 'FATTORIA';
const AVATAR_TAG_PREFIX = '__av:';
const ETHICS_TAG_PREFIX = '__eth2:';
const LEGACY_ETHICS_TAG_PREFIX = '__eth:';
const ETHICS_PARTIAL_PREFIX = '__ethp2:';

const EN_NOUN_TO_IDX = Object.fromEntries(NOUNS_EN.map((w, i) => [w.toLowerCase(), i]));
const EN_ADJ_TO_IDX = Object.fromEntries(ADJECTIVES_EN.map((w, i) => [w.toLowerCase(), i]));

const SERVER_ERR_EN = {
  'Il codice deve essere di 4 cifre.': 'PIN must be 4 digits.',
  'Questo nome è già stato scelto: provane un altro!': 'That name is already taken: try another one!',
  'Nome non trovato. Controlla di aver scelto il nome giusto.': 'Name not found. Check you picked the right one.',
  'Codice di 4 cifre errato!': 'Wrong 4-digit PIN!',
  'Password amministratore errata.': 'Wrong admin password.',
  'Giocatore non trovato.': 'Player not found.',
};

function localizeServerError(err) {
  if (!err || !isEn()) return err;
  return SERVER_ERR_EN[String(err).trim()] || err;
}

export function isOnline() {
  return !!(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
}

export function isValidPin(pin) {
  return /^[0-9]{4}$/.test(String(pin ?? '').trim());
}

// Plain searchable canonical animal name without leading emoji, e.g. "Mucca Coraggiosa 27".
export function nameText(name) {
  if (!name) return '';
  const noun = NOUNS[name.n];
  const adj = ADJECTIVES[name.a];
  if (!noun || !adj) return '';
  return `${noun.w} ${adj[noun.g === 'f' ? 1 : 0]} ${name.num}`;
}

// Normalized lookup key for case-insensitive login matching, e.g. "mucca coraggiosa 27".
export function nameKeyFromName(name) {
  return nameText(name).trim().toLowerCase().replace(/\s+/g, ' ');
}

export function normalizeNameKey(raw) {
  return String(raw ?? '')
    .replace(/\p{Extended_Pictographic}/gu, ' ')
    .replace(/\uFE0F/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

// Resolves EITHER an Italian name ("Mucca Coraggiosa 27") OR an English name ("Brave Cow 27")
// to the canonical database name_key ("mucca coraggiosa 27") so accounts work across languages!
export function resolveNameKey(raw) {
  const norm = normalizeNameKey(raw);
  const parts = norm.split(' ');
  if (parts.length === 3 && /^\d+$/.test(parts[2])) {
    const num = Number(parts[2]);
    // English order: "<Adjective> <Noun> <num>" (or "<Noun> <Adjective> <num>")
    let a = EN_ADJ_TO_IDX[parts[0]];
    let n = EN_NOUN_TO_IDX[parts[1]];
    if (a === undefined || n === undefined) {
      n = EN_NOUN_TO_IDX[parts[0]];
      a = EN_ADJ_TO_IDX[parts[1]];
    }
    if (a !== undefined && n !== undefined) {
      return nameKeyFromName({ e: n, n, a, num });
    }
  }
  return norm;
}

// Reconstructs { e, n, a, num } deterministically from any canonical or localized name string
// so legacy accounts whose state_json lacked a valid name object can always recover their name!
export function parseNameFromKey(raw) {
  const key = resolveNameKey(raw);
  const parts = key.split(' ');
  if (parts.length !== 3 || !/^\d+$/.test(parts[2])) return null;
  const num = Number(parts[2]);
  if (!Number.isInteger(num) || num < 10 || num > 99) return null;
  const n = NOUNS.findIndex((x) => x.w.toLowerCase() === parts[0]);
  if (n < 0) return null;
  const gIdx = NOUNS[n].g === 'f' ? 1 : 0;
  let a = ADJECTIVES.findIndex((x) => x[gIdx].toLowerCase() === parts[1]);
  if (a < 0) a = ADJECTIVES.findIndex((x) => x[0].toLowerCase() === parts[1] || x[1].toLowerCase() === parts[1]);
  if (a < 0) return null;
  return { e: n, n, a, num };
}

// Admin coin adjustment rule:
// - Adding (+X): adds X to BOTH current wallet and totalEarned.
// - Subtracting (-X): subtracts from current wallet down to 0 AND subtracts X from totalEarned down to 0
//   (so totalEarned always reflects the penalty and re-ranks immediately without negative wallet balance).
export function applyCoinAdjustment(coins, totalEarned, delta) {
  const c = Math.max(0, Math.round(Number(coins) || 0));
  const t = Math.max(0, Math.round(Number(totalEarned) || 0));
  const d = Math.round(Number(delta) || 0);
  if (d >= 0) return { coins: c + d, totalEarned: t + d };
  const sub = -d;
  return {
    coins: Math.max(0, c - sub),
    totalEarned: Math.max(0, t - sub),
  };
}

function isInternalValleyTag(id) {
  return typeof id === 'string' && (
    id.startsWith(AVATAR_TAG_PREFIX)
    || id.startsWith(LEGACY_ETHICS_TAG_PREFIX)
    || id.startsWith(ETHICS_TAG_PREFIX)
    || id.startsWith(ETHICS_PARTIAL_PREFIX)
  );
}

function cleanValley(arr) {
  if (!Array.isArray(arr)) return [];
  return [...new Set(arr.filter((id) => !isInternalValleyTag(id) && VALLEY_IDS.has(id)))];
}

function normalizeAvatarProfile(profile) {
  if (!profile || typeof profile !== 'object') return null;
  const isEpoch2 = (Number(profile.ethicsEpoch) || 0) >= ETHICS_EPOCH;
  const wantQuizDone = isEpoch2 && profile.quizDone === true;
  const hasValidAnswers = Array.isArray(profile.answers)
    && profile.answers.length > 0
    && profile.answers.every((v) => Number.isInteger(v) && v >= 1 && v <= 5);
  const p = sanitizeProfile({
    ...profile,
    ethicsEpoch: ETHICS_EPOCH,
    quizDone: wantQuizDone,
    answers: wantQuizDone && !hasValidAnswers
      ? Array(ETHICS_QUESTIONS.length).fill(3)
      : profile.answers,
    ownedHats: Array.isArray(profile.ownedHats)
      ? [...profile.ownedHats, profile.hat]
      : [profile.hat],
    ownedOutfits: Array.isArray(profile.ownedOutfits)
      ? [...profile.ownedOutfits, profile.outfit]
      : [profile.outfit],
    ownedGadgets: Array.isArray(profile.ownedGadgets)
      ? [...profile.ownedGadgets, profile.gadget]
      : [profile.gadget],
  });
  const prevApp = resolveFarmerAppearance(profile);
  return {
    quizDone: p.quizDone,
    hairChosen: Boolean(p.hairChosen || profile.hairChosen || profile.quizDone || prevApp.customized),
    hair: p.hair,
    hairColor: p.hairColor,
    hat: p.hat,
    outfit: p.outfit,
    gadget: p.gadget,
  };
}

export function encodeAvatarTag(profile, coins) {
  const p = normalizeAvatarProfile(profile) || {
    quizDone: false,
    hairChosen: false,
    hair: 'short',
    hairColor: 'brown',
    hat: 'straw',
    outfit: 'classic',
    gadget: 'none',
  };
  const revealed = resolveFarmerAppearance(p).customized;
  const fields = [
    revealed ? '1' : '0',
    p.hair || 'short',
    p.hairColor || 'brown',
    p.hat || 'straw',
    p.outfit || 'classic',
    p.gadget || 'none',
  ];
  if (Number.isFinite(coins) && Math.round(coins) < 0) {
    fields.push(String(Math.round(coins)));
  }
  return AVATAR_TAG_PREFIX + fields.join('|');
}

export function decodeAvatarTag(rawValley) {
  if (!Array.isArray(rawValley)) return null;
  let tag = null;
  for (const item of rawValley) {
    if (typeof item === 'string' && item.startsWith(AVATAR_TAG_PREFIX)) tag = item;
  }
  if (!tag) return null;
  const parts = tag.slice(AVATAR_TAG_PREFIX.length).split('|');
  if (parts.length < 6) return null;
  return normalizeAvatarProfile({
    hairChosen: parts[0] === '1',
    hair: parts[1],
    hairColor: parts[2],
    hat: parts[3],
    outfit: parts[4],
    gadget: parts[5],
  });
}

// Recovers negative wallet balances across Supabase views/RPCs where the SQL `coins` column clamps >= 0.
export function decodeSignedCoins(rawValley, fallbackCoins = 0) {
  const base = Math.round(Number(fallbackCoins) || 0);
  if (base < 0) return base;
  if (base === 0 && Array.isArray(rawValley)) {
    let tag = null;
    for (const item of rawValley) {
      if (typeof item === 'string' && item.startsWith(AVATAR_TAG_PREFIX)) tag = item;
    }
    if (tag) {
      const parts = tag.slice(AVATAR_TAG_PREFIX.length).split('|');
      if (parts.length >= 7) {
        const neg = Number(parts[6]);
        if (Number.isFinite(neg) && Math.round(neg) < 0) return Math.round(neg);
      }
    }
  }
  return base;
}

export function encodeEthicsTag(profileOrRecord) {
  if (!profileOrRecord || typeof profileOrRecord !== 'object') return null;
  if (profileOrRecord.quizDone === false) return null;
  if ('ethicsEpoch' in profileOrRecord && Number(profileOrRecord.ethicsEpoch || 0) < ETHICS_EPOCH) return null;
  if ('epoch' in profileOrRecord && Number(profileOrRecord.epoch || 0) < ETHICS_EPOCH) return null;
  const rawAns = profileOrRecord?.answers;
  if (!Array.isArray(rawAns)) return null;
  const ans = rawAns.length === 15 ? migrateLegacyEthicsAnswers(rawAns) : rawAns;
  if (!isValidEthicsAnswers(ans)) return null;
  const rawTs = profileOrRecord?.ethicsData?.updatedAt || profileOrRecord?.updatedAt || '';
  const ts = typeof rawTs === 'string' && rawTs.length > 0 && rawTs.length < 40 && !/[\s|]/.test(rawTs)
    ? rawTs
    : '';
  return ETHICS_TAG_PREFIX + ans.join('') + (ts ? '|' + ts : '');
}

export function decodeEthicsTag(rawValley) {
  if (!Array.isArray(rawValley)) return null;
  let tag = null;
  for (const item of rawValley) {
    if (typeof item === 'string' && item.startsWith(ETHICS_TAG_PREFIX)) tag = item;
  }
  if (!tag) return null;
  const parts = tag.slice(ETHICS_TAG_PREFIX.length).split('|');
  const digits = parts[0] || '';
  const ts = parts[1] || null;
  if (!/^[1-5]{19}$/.test(digits)) return null;
  const ans = [...digits].map(Number);
  return buildEthicsRecord(ans, ts);
}

export function encodePartialEthicsTag(profile) {
  if (!profile || typeof profile !== 'object') return null;
  const ep = Number(profile.ethicsEpoch ?? profile.epoch) || 0;
  if (ep < ETHICS_EPOCH) return null;
  const rawAns = Array.isArray(profile.answers) ? profile.answers : [];
  if (isValidEthicsAnswers(rawAns)) return null;
  let answeredCount = 0;
  const chars = [];
  for (let i = 0; i < ETHICS_QUESTIONS.length; i++) {
    const v = rawAns[i];
    if (Number.isInteger(v) && v >= 1 && v <= 5) {
      answeredCount++;
      chars.push(String(v));
    } else {
      chars.push('.');
    }
  }
  if (answeredCount <= 0 || answeredCount >= ETHICS_QUESTIONS.length) return null;
  return ETHICS_PARTIAL_PREFIX + chars.join('');
}

export function decodePartialEthicsTag(rawValley) {
  if (!Array.isArray(rawValley)) return null;
  let tag = null;
  for (const item of rawValley) {
    if (typeof item === 'string' && item.startsWith(ETHICS_PARTIAL_PREFIX)) tag = item;
  }
  if (!tag) return null;
  const payload = tag.slice(ETHICS_PARTIAL_PREFIX.length).split('|')[0] || '';
  if (payload.length !== ETHICS_QUESTIONS.length || !/^[1-5.]+$/.test(payload)) return null;
  let answeredCount = 0;
  const answers = [...payload].map((ch) => {
    if (ch >= '1' && ch <= '5') {
      answeredCount++;
      return Number(ch);
    }
    return null;
  });
  if (answeredCount <= 0) return null;
  return {
    epoch: ETHICS_EPOCH,
    answeredCount,
    total: ETHICS_QUESTIONS.length,
    answers,
  };
}

function enrichProfileForCloud(profile) {
  if (!profile || typeof profile !== 'object') return profile;
  const ep = Number(profile.ethicsEpoch) || 0;
  if (ep >= ETHICS_EPOCH && profile.quizDone && isValidEthicsAnswers(profile.answers)) {
    const ethicsData = buildEthicsRecord(profile.answers, profile.ethicsData?.updatedAt || null);
    return { ...profile, ethicsEpoch: ETHICS_EPOCH, ethicsData };
  }
  return { ...profile, ethicsData: null };
}

export function packStateForCloud(state) {
  const signedCoins = Math.round(Number(state.coins) || 0);
  const cleanTotal = Math.max(0, Math.round(Number(state.totalEarned) || 0));
  const cleanFarmers = Math.max(0, Math.round(Number(state.farmersServed) || 0));
  const enrichedProfile = state.profile ? enrichProfileForCloud(state.profile) : state.profile;
  const isEpoch2 = Number(enrichedProfile?.ethicsEpoch) >= ETHICS_EPOCH;
  const ethTag = (enrichedProfile && isEpoch2) ? encodeEthicsTag(enrichedProfile) : null;
  const partialEthTag = (!ethTag && enrichedProfile && isEpoch2) ? encodePartialEthicsTag(enrichedProfile) : null;
  const needAvTag = Boolean(enrichedProfile || signedCoins < 0);
  return {
    ...state,
    coins: signedCoins,
    totalEarned: cleanTotal,
    farmersServed: cleanFarmers,
    ...(enrichedProfile ? { profile: enrichedProfile } : {}),
    valley: [
      ...cleanValley(state.valley),
      ...(needAvTag ? [encodeAvatarTag(enrichedProfile, signedCoins)] : []),
      ...(ethTag ? [ethTag] : (partialEthTag ? [partialEthTag] : [])),
    ],
  };
}

function cloneEnrichedLocalState(state) {
  const copy = JSON.parse(JSON.stringify(state));
  copy.coins = Math.round(Number(state.coins) || 0);
  copy.totalEarned = Math.max(0, Math.round(Number(state.totalEarned) || 0));
  copy.farmersServed = Math.max(0, Math.round(Number(state.farmersServed) || 0));
  copy.valley = cleanValley(state.valley);
  if (copy.profile) copy.profile = enrichProfileForCloud(copy.profile);
  return copy;
}

export function resolvePlayerEthics(p) {
  if (!p || typeof p !== 'object') return null;
  const fromValley = decodeEthicsTag(p.valley) || decodeEthicsTag(p.state?.valley);
  if (fromValley) return fromValley;

  for (const ed of [p.ethicsData, p.ethics]) {
    if (ed && typeof ed === 'object' && Number(ed.epoch) >= ETHICS_EPOCH && Array.isArray(ed.answers)) {
      const rec = buildEthicsRecord(ed.answers, ed.updatedAt);
      if (rec) return rec;
    }
  }

  const prof = p.state?.profile;
  if (prof && prof.quizDone === true && Number(prof.ethicsEpoch) >= ETHICS_EPOCH && Array.isArray(prof.answers)) {
    return buildEthicsRecord(prof.answers, prof.ethicsData?.updatedAt || null);
  }
  return null;
}

export function resolvePlayerPartialEthics(p) {
  if (!p || typeof p !== 'object') return null;
  if (resolvePlayerEthics(p)) return null;

  const fromTag = decodePartialEthicsTag(p.valley) || decodePartialEthicsTag(p.state?.valley);
  if (fromTag && fromTag.answeredCount > 0 && fromTag.answeredCount < ETHICS_QUESTIONS.length) {
    return fromTag;
  }

  if (
    p.ethicsPartial
    && typeof p.ethicsPartial === 'object'
    && Number(p.ethicsPartial.epoch) >= ETHICS_EPOCH
    && Array.isArray(p.ethicsPartial.answers)
  ) {
    const enc = encodePartialEthicsTag(p.ethicsPartial);
    if (enc) return decodePartialEthicsTag([enc]);
  }

  const prof = p.state?.profile;
  if (prof && Number(prof.ethicsEpoch) >= ETHICS_EPOCH && Array.isArray(prof.answers)) {
    const answers = Array.from({ length: ETHICS_QUESTIONS.length }, (_, i) => {
      const v = prof.answers[i];
      return Number.isInteger(v) && v >= 1 && v <= 5 ? v : null;
    });
    const answeredCount = answers.filter((v) => v !== null).length;
    if (answeredCount > 0 && answeredCount < ETHICS_QUESTIONS.length) {
      return {
        epoch: ETHICS_EPOCH,
        answeredCount,
        total: ETHICS_QUESTIONS.length,
        answers,
      };
    }
  }
  return null;
}

// ------------------------------------------------------------------ Supabase HTTP helpers
async function sbFetch(path, { method = 'GET', body = null, timeoutMs = 8000 } = {}) {
  const base = CONFIG.SUPABASE_URL.replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
  const key = String(CONFIG.SUPABASE_ANON_KEY || '').trim();
  const headers = {
    apikey: key,
    'Content-Type': 'application/json',
  };
  // Legacy JWT anon keys (eyJ...) use Bearer auth; new sb_publishable_ keys use apikey only.
  if (key.split('.').length === 3) {
    headers.Authorization = `Bearer ${key}`;
  }
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : 0;
  try {
    const res = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
      signal: ctrl ? ctrl.signal : undefined,
    });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
    if (!res.ok) {
      return { ok: false, error: localizeServerError((data && (data.message || data.error)) || tr(`Errore server (${res.status})`, `Server error (${res.status})`)) };
    }
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: tr('Connessione non raggiungibile. Riprova tra poco.', 'Connection unreachable. Try again shortly.') };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function sbRpc(fnName, params) {
  const res = await sbFetch(`/rest/v1/rpc/${fnName}`, { method: 'POST', body: params });
  if (!res.ok) return res;
  if (res.data && typeof res.data === 'object' && 'ok' in res.data) {
    if (!res.data.ok && res.data.error) return { ...res.data, error: localizeServerError(res.data.error) };
    return res.data;
  }
  return { ok: true, data: res.data };
}

// ------------------------------------------------------------------ Local preview store (when Supabase is not configured yet)
function makeDefaultLocalStore() {
  return { players: {} };
}

function readLocalStore(storage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  if (!storage) return makeDefaultLocalStore();
  try {
    const raw = storage.getItem(LOCAL_CLOUD_KEY);
    if (!raw) return makeDefaultLocalStore();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.players !== 'object') return makeDefaultLocalStore();
    return parsed;
  } catch (e) {
    return makeDefaultLocalStore();
  }
}

function writeLocalStore(store, storage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  if (!storage) return;
  try { storage.setItem(LOCAL_CLOUD_KEY, JSON.stringify(store)); } catch (e) { /* ignore */ }
}

function sortPlayersDesc(list) {
  return list.slice().sort((a, b) => (
    (b.totalEarned - a.totalEarned) ||
    (b.coins - a.coins) ||
    String(a.updatedAt || '').localeCompare(String(b.updatedAt || ''))
  ));
}

// ------------------------------------------------------------------ Public API

export async function registerAccount(state, pin, { storage } = {}) {
  const cleanPin = String(pin ?? '').trim();
  if (!isValidPin(cleanPin)) return { ok: false, error: tr('Inserisci un codice di 4 cifre (es. 1234).', 'Enter a 4-digit PIN (e.g. 1234).') };
  if (!state || !state.name) return { ok: false, error: tr('Scegli prima un nome animale.', 'Choose a name first.') };
  const label = formatName(state.name);
  const key = nameKeyFromName(state.name);

  if (isOnline() && !storage) {
    return sbRpc('register_player', {
      p_id: state.playerId,
      p_emoji: state.name.e,
      p_noun: state.name.n,
      p_adj: state.name.a,
      p_number: state.name.num,
      p_name_label: label,
      p_name_key: key,
      p_pin: cleanPin,
      p_state: packStateForCloud(state),
    });
  }

  const store = readLocalStore(storage);
  const clash = Object.values(store.players).some((p) => p.nameKey === key && p.playerId !== state.playerId);
  if (clash) return { ok: false, error: tr('Questo nome è già stato scelto: provane un altro!', 'That name is already taken: try another one!') };

  const localState = cloneEnrichedLocalState(state);
  const signedCoins = Math.round(Number(state.coins) || 0);
  store.players[state.playerId] = {
    playerId: state.playerId,
    name: { ...state.name },
    nameLabel: label,
    nameKey: key,
    pin: cleanPin,
    coins: signedCoins,
    totalEarned: Math.max(0, Math.round(Number(state.totalEarned) || 0)),
    farmers: Math.max(0, Math.round(Number(state.farmersServed) || 0)),
    valley: cleanValley(state.valley),
    ethics: resolvePlayerEthics({ state: localState }),
    ethicsPartial: resolvePlayerPartialEthics({ state: localState }),
    state: localState,
    adminRev: 0,
    updatedAt: new Date().toISOString(),
  };
  writeLocalStore(store, storage);
  return { ok: true, playerId: state.playerId, adminRev: 0, local: true };
}

export async function loginAccount(rawName, pin, { storage } = {}) {
  const key = resolveNameKey(rawName);
  const cleanPin = String(pin ?? '').trim();
  if (!key) return { ok: false, error: tr('Scrivi o scegli il tuo nome animale.', 'Type or select your player name.') };
  if (!isValidPin(cleanPin)) return { ok: false, error: tr('Il codice deve essere di 4 cifre.', 'PIN must be 4 digits.') };

  if (isOnline() && !storage) {
    const res = await sbRpc('login_player', { p_name_key: key, p_pin: cleanPin });
    if (res && res.ok) {
      const rawValley = Array.isArray(res.valley)
        ? res.valley
        : (Array.isArray(res.state?.valley) ? res.state.valley : []);
      const ethFromV = decodeEthicsTag(rawValley);
      const partialFromV = !ethFromV ? decodePartialEthicsTag(rawValley) : null;
      const avFromV = decodeAvatarTag(rawValley);
      const curProf = res.state?.profile && typeof res.state.profile === 'object' ? res.state.profile : null;
      const curEpoch2 = Number(curProf?.ethicsEpoch || 0) >= ETHICS_EPOCH;

      if (ethFromV && !(curEpoch2 && curProf?.quizDone)) {
        res.state = {
          ...(res.state || {}),
          profile: {
            ...(avFromV || {}),
            ...(curProf || {}),
            ethicsEpoch: ETHICS_EPOCH,
            quizDone: true,
            answers: ethFromV.answers,
            ethicsData: ethFromV,
          },
        };
      } else if (partialFromV) {
        const curAns = curEpoch2 && Array.isArray(curProf?.answers) ? curProf.answers : [];
        const curAnswered = curAns.filter((v) => Number.isInteger(v) && v >= 1 && v <= 5).length;
        if (!curEpoch2 || (!curProf?.quizDone && curAnswered < partialFromV.answeredCount)) {
          const mergedAnswers = partialFromV.answers.map((v, idx) => {
            const cv = curAns[idx];
            return (Number.isInteger(cv) && cv >= 1 && cv <= 5) ? cv : v;
          });
          res.state = {
            ...(res.state || {}),
            profile: {
              ...(avFromV || {}),
              ...(curProf || {}),
              ethicsEpoch: ETHICS_EPOCH,
              quizDone: false,
              answers: mergedAnswers,
              ethicsData: null,
            },
          };
        }
      } else if (avFromV && !res.state?.profile) {
        res.state = { ...(res.state || {}), profile: { ...avFromV } };
      }
      const stCoins = Number(res.state?.coins);
      if (Number.isFinite(stCoins) && Math.round(stCoins) < 0 && (res.coins || 0) === 0) {
        res.coins = Math.round(stCoins);
      } else {
        res.coins = decodeSignedCoins(rawValley, res.coins);
      }
      if (Array.isArray(res.valley)) res.valley = cleanValley(res.valley);
      if (res.state && typeof res.state === 'object' && Array.isArray(res.state.valley)) {
        res.state = { ...res.state, valley: cleanValley(res.state.valley) };
      }
    }
    return res;
  }

  const store = readLocalStore(storage);
  const found = Object.values(store.players).find((p) => p.nameKey === key);
  if (!found) return { ok: false, error: tr('Nome non trovato. Controlla di aver scelto il nome giusto.', 'Name not found. Check you picked the right one.') };
  if (found.pin !== cleanPin) return { ok: false, error: tr('Codice di 4 cifre errato!', 'Wrong 4-digit PIN!') };
  const stCoins = Number(found.state?.coins);
  const signedCoins = Number.isFinite(stCoins) && Math.round(stCoins) < 0 && (found.coins || 0) === 0
    ? Math.round(stCoins)
    : decodeSignedCoins(found.valley, found.coins);
  let restoredState = found.state;
  const foundEth = resolvePlayerEthics(found);
  const foundPartial = !foundEth ? resolvePlayerPartialEthics(found) : null;
  const curProf = restoredState?.profile && typeof restoredState.profile === 'object' ? restoredState.profile : null;
  const curEpoch2 = Number(curProf?.ethicsEpoch || 0) >= ETHICS_EPOCH;

  if (foundEth && !(curEpoch2 && curProf?.quizDone)) {
    restoredState = {
      ...(restoredState || {}),
      profile: {
        ...(found.avatar || {}),
        ...(curProf || {}),
        ethicsEpoch: ETHICS_EPOCH,
        quizDone: true,
        answers: foundEth.answers,
        ethicsData: foundEth,
      },
    };
  } else if (foundPartial) {
    const curAns = curEpoch2 && Array.isArray(curProf?.answers) ? curProf.answers : [];
    const curAnswered = curAns.filter((v) => Number.isInteger(v) && v >= 1 && v <= 5).length;
    if (!curEpoch2 || (!curProf?.quizDone && curAnswered < foundPartial.answeredCount)) {
      const mergedAnswers = foundPartial.answers.map((v, idx) => {
        const cv = curAns[idx];
        return (Number.isInteger(cv) && cv >= 1 && cv <= 5) ? cv : v;
      });
      restoredState = {
        ...(restoredState || {}),
        profile: {
          ...(found.avatar || {}),
          ...(curProf || {}),
          ethicsEpoch: ETHICS_EPOCH,
          quizDone: false,
          answers: mergedAnswers,
          ethicsData: null,
        },
      };
    }
  }
  return {
    ok: true,
    playerId: found.playerId,
    coins: signedCoins,
    totalEarned: found.totalEarned,
    valley: cleanValley(found.valley),
    adminRev: found.adminRev || 0,
    state: restoredState,
    local: true,
  };
}

export async function syncAccount(state, { storage } = {}) {
  if (!state || !state.name || !state.accountSynced) return { ok: false, skipped: true };

  if (isOnline() && !storage) {
    const res = await sbRpc('sync_player', {
      p_id: state.playerId,
      p_state: packStateForCloud(state),
      p_admin_rev: state.adminRev || 0,
    });
    if (res && res.ok) {
      if (res.adminUpdated && Array.isArray(res.valley)) {
        res.coins = decodeSignedCoins(res.valley, res.coins);
      }
      if (Array.isArray(res.valley)) {
        res.valley = cleanValley(res.valley);
      }
    }
    return res;
  }

  const store = readLocalStore(storage);
  const rec = store.players[state.playerId];
  if (!rec) return { ok: false, error: 'not_found', local: true };

  const localState = cloneEnrichedLocalState(state);
  if ((rec.adminRev || 0) > (state.adminRev || 0)) {
    const merged = {
      ...localState,
      coins: rec.coins,
      totalEarned: rec.totalEarned,
      valley: cleanValley(rec.valley),
      adminRev: rec.adminRev,
    };
    rec.farmers = Math.max(0, Math.round(Number(state.farmersServed) || 0));
    rec.ethics = resolvePlayerEthics({ state: localState }) || resolvePlayerEthics(rec) || null;
    rec.ethicsPartial = rec.ethics
      ? null
      : (resolvePlayerPartialEthics({ state: localState }) || resolvePlayerPartialEthics(rec) || null);
    rec.state = merged;
    rec.updatedAt = new Date().toISOString();
    writeLocalStore(store, storage);
    return {
      ok: true,
      adminUpdated: true,
      adminRev: rec.adminRev,
      coins: rec.coins,
      totalEarned: rec.totalEarned,
      valley: cleanValley(rec.valley),
      local: true,
    };
  }

  rec.coins = Math.round(Number(state.coins) || 0);
  rec.totalEarned = Math.max(0, Math.round(Number(state.totalEarned) || 0));
  rec.farmers = Math.max(0, Math.round(Number(state.farmersServed) || 0));
  rec.valley = cleanValley(state.valley);
  rec.ethics = resolvePlayerEthics({ state: localState });
  rec.ethicsPartial = resolvePlayerPartialEthics({ state: localState });
  rec.state = localState;
  rec.updatedAt = new Date().toISOString();
  writeLocalStore(store, storage);
  return { ok: true, adminUpdated: false, adminRev: rec.adminRev || 0, local: true };
}

export async function fetchRanking(myNameKey = '', { storage } = {}) {
  const meKey = resolveNameKey(myNameKey);
  if (isOnline() && !storage) {
    const res = await sbFetch(
      '/rest/v1/board?select=emoji,noun,adj,number,name_label,name_key,coins,total_coins,valley,updated_at&order=total_coins.desc,coins.desc&limit=100',
    );
    if (!res.ok) return { online: false, note: res.error || tr('Classifica non raggiungibile', 'Ranking unreachable'), rows: [] };
    const rows = (res.data || []).map((r) => {
      const nm = { e: r.emoji, n: r.noun, a: r.adj, num: r.number };
      return {
        name: nm,
        nameLabel: isValidName(nm) ? formatName(nm) : (r.name_label || ''),
        nameKey: r.name_key,
        coins: decodeSignedCoins(r.valley, r.coins || 0),
        totalEarned: r.total_coins || 0,
        valley: cleanValley(r.valley),
        avatar: decodeAvatarTag(r.valley),
        isMe: !!meKey && r.name_key === meKey,
      };
    });
    return { online: true, note: null, rows };
  }

  const store = readLocalStore(storage);
  const rows = sortPlayersDesc(Object.values(store.players)).map((p) => ({
    name: p.name,
    nameLabel: isValidName(p.name) ? formatName(p.name) : (p.nameLabel || ''),
    nameKey: p.nameKey,
    coins: decodeSignedCoins(p.valley, p.coins ?? p.state?.coins ?? 0),
    totalEarned: p.totalEarned || 0,
    valley: cleanValley(p.valley),
    avatar: p.state?.profile ? decodeAvatarTag([encodeAvatarTag(p.state.profile)]) : (decodeAvatarTag(p.valley) || p.avatar || null),
    isMe: !!meKey && p.nameKey === meKey,
  }));
  return {
    online: false,
    note: tr(
      'Anteprima locale: collega Supabase in js/config.js per condividere la classifica con tutta la classe.',
      'Local preview: connect Supabase in js/config.js to share the ranking with the whole class.',
    ),
    rows,
  };
}

export async function fetchRegisteredNames({ storage } = {}) {
  const res = await fetchRanking('', { storage });
  return res.rows.map((r) => ({ name: r.name, nameLabel: r.nameLabel, nameKey: r.nameKey }));
}

// ------------------------------------------------------------------ Teacher Admin API

export async function adminListPlayers(pass, { storage } = {}) {
  if (isOnline() && !storage) {
    const res = await sbRpc('admin_list_players', { p_pass: String(pass ?? '') });
    if (res.ok && Array.isArray(res.players)) {
      res.players = res.players.map((p) => {
        const stCoins = Number(p.state?.coins);
        const fallbackC = Number.isFinite(stCoins) && Math.round(stCoins) < 0 && (p.coins || 0) === 0
          ? Math.round(stCoins)
          : (p.coins || 0);
        const ethics = resolvePlayerEthics(p);
        const ethicsPartial = ethics ? null : resolvePlayerPartialEthics(p);
        return {
          ...p,
          coins: decodeSignedCoins(p.valley, fallbackC),
          nameLabel: isValidName(p.name) ? formatName(p.name) : p.nameLabel,
          avatar: decodeAvatarTag(p.valley) || (p.state?.profile ? decodeAvatarTag([encodeAvatarTag(p.state.profile)]) : null),
          ethics,
          ethicsPartial,
          valley: cleanValley(p.valley),
        };
      });
    }
    return res;
  }
  if (String(pass ?? '').trim() !== LOCAL_PREVIEW_ADMIN_PASS) {
    return { ok: false, error: tr(`Password errata (in anteprima locale usa: ${LOCAL_PREVIEW_ADMIN_PASS}).`, `Wrong password (local preview password: ${LOCAL_PREVIEW_ADMIN_PASS}).`) };
  }
  const store = readLocalStore(storage);
  const players = sortPlayersDesc(Object.values(store.players)).map((p) => {
    const ethics = resolvePlayerEthics(p);
    const ethicsPartial = ethics ? null : resolvePlayerPartialEthics(p);
    return {
      playerId: p.playerId,
      name: p.name,
      nameLabel: isValidName(p.name) ? formatName(p.name) : (p.nameLabel || ''),
      nameKey: p.nameKey,
      coins: decodeSignedCoins(p.valley, p.coins ?? p.state?.coins ?? 0),
      totalEarned: p.totalEarned || 0,
      farmers: p.farmers || 0,
      valley: cleanValley(p.valley),
      avatar: decodeAvatarTag(p.valley) || (p.state?.profile ? decodeAvatarTag([encodeAvatarTag(p.state.profile)]) : (p.avatar || null)),
      ethics,
      ethicsPartial,
      adminRev: p.adminRev || 0,
      updatedAt: p.updatedAt,
    };
  });
  return { ok: true, players, local: true };
}

export async function adminUpdatePlayer(pass, playerId, { coins, totalEarned, valley, avatar, ethics, ethicsPartial } = {}, { storage } = {}) {
  const signedC = Math.round(Number(coins) || 0);
  const cleanC = Math.max(0, signedC);
  const cleanT = Math.max(0, Math.round(Number(totalEarned) || 0));
  const inheritedAvatar = avatar || decodeAvatarTag(valley);
  const inheritedEthics = ethics !== undefined ? ethics : decodeEthicsTag(valley);
  const ethTag = inheritedEthics ? encodeEthicsTag(inheritedEthics) : null;
  const inheritedPartial = !ethTag
    ? (ethicsPartial !== undefined ? ethicsPartial : decodePartialEthicsTag(valley))
    : null;
  const partialEthTag = (!ethTag && inheritedPartial) ? encodePartialEthicsTag(inheritedPartial) : null;
  const cleanV = cleanValley(valley);
  const needAvTag = Boolean(inheritedAvatar || signedC < 0);
  const packedV = [
    ...cleanV,
    ...(needAvTag ? [encodeAvatarTag(inheritedAvatar, signedC)] : []),
    ...(ethTag ? [ethTag] : (partialEthTag ? [partialEthTag] : [])),
  ];

  if (isOnline() && !storage) {
    return sbRpc('admin_update_player', {
      p_pass: String(pass ?? ''),
      p_id: playerId,
      p_coins: cleanC,
      p_total_coins: cleanT,
      p_valley: packedV,
    });
  }

  if (String(pass ?? '').trim() !== LOCAL_PREVIEW_ADMIN_PASS) {
    return { ok: false, error: tr('Password amministratore errata.', 'Wrong admin password.') };
  }
  const store = readLocalStore(storage);
  const rec = store.players[playerId];
  if (!rec) return { ok: false, error: tr('Giocatore non trovato.', 'Player not found.') };
  rec.coins = signedC;
  rec.totalEarned = cleanT;
  rec.valley = cleanV;
  if (inheritedAvatar) rec.avatar = normalizeAvatarProfile(inheritedAvatar);
  const preservedLocalEthics = ethTag
    ? decodeEthicsTag([ethTag])
    : (ethics === undefined ? resolvePlayerEthics(rec) : null);
  const preservedLocalPartial = preservedLocalEthics
    ? null
    : (partialEthTag
      ? decodePartialEthicsTag([partialEthTag])
      : (ethicsPartial === undefined ? resolvePlayerPartialEthics(rec) : null));
  rec.ethics = preservedLocalEthics;
  rec.ethicsPartial = preservedLocalPartial;
  rec.adminRev = (rec.adminRev || 0) + 1;
  rec.state = { ...(rec.state || {}), coins: signedC, totalEarned: cleanT, valley: cleanV, adminRev: rec.adminRev };
  rec.updatedAt = new Date().toISOString();
  writeLocalStore(store, storage);
  return { ok: true, adminRev: rec.adminRev, local: true };
}

export async function adminDeletePlayer(pass, playerId, { storage } = {}) {
  if (isOnline() && !storage) {
    return sbRpc('admin_delete_player', { p_pass: String(pass ?? ''), p_id: playerId });
  }
  if (String(pass ?? '').trim() !== LOCAL_PREVIEW_ADMIN_PASS) {
    return { ok: false, error: tr('Password amministratore errata.', 'Wrong admin password.') };
  }
  const store = readLocalStore(storage);
  delete store.players[playerId];
  writeLocalStore(store, storage);
  return { ok: true, local: true };
}
