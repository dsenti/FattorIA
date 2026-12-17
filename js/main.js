// App shell: map, shop, leaderboard, settings, account modal, day summary.
import { CONFIG } from './config.js';
import { loadState, saveState, clearState, defaultState, sanitize, averageCoins } from './storage.js';
import { nameChoices, formatName } from './names.js';
import {
  registerAccount, loginAccount, syncAccount, fetchRanking, fetchRegisteredNames,
  nameKeyFromName, normalizeNameKey, resolveNameKey, parseNameFromKey, isValidPin,
} from './cloud.js';
import { WeighingGame } from './weighing/game.js';
import { drawPreview } from './weighing/previews.js';
import { scannerOffer, scannerIndex, isSmartScanner } from './weighing/round.js';
import { VEHICLE_NAMES } from './weighing/vehicles.js';
import { UNLOADER_NAMES } from './weighing/unloaders.js';
import { SortingGame, helpHTML as sortHelpHTML } from './sorting/game.js';
import { renderSortShop } from './sorting/shop.js';
import { LEVELS as SORT_LEVELS } from './sorting/levels.js';
import { ICON, svg40 } from './sorting/art.js';
import { VERSION } from './version.js';
import { portrait, spriteImgHTML, onSpritesReady } from './weighing/sprites.js';

// The shop's machine icons: pixel portraits from the weighing sprites (emoji until they load).
function shopIcon(it) {
  const u = it.sprite && portrait(it.sprite, it.sprite.startsWith('veh') ? 1 : 2);
  return u ? `<img class="shop-px" src="${u}" alt="">` : it.icon;
}
import { OrchardGame, helpHTML as labHelpHTML, LAB_OPTIONS, LAB_OPTION_IDS } from './orchard/game.js';
import { HerdGame, helpHTML as herdHelpHTML } from './herd/game.js';
import { HERD_OPTIONS, HERD_OPTION_IDS } from './herd/levels.js';
import { QuizGame, helpHTML as quizHelpHTML } from './quiz/game.js';
import { ROUNDS as QUIZ_ROUNDS } from './quiz/cards.js';
import { FlockGame, flockComplete, helpHTML as flockHelpHTML } from './forest/flock.js';
import { ForestGame, FOREST_LEVELS, helpHTML as forestHelpHTML } from './forest/game.js';
import { FarmGame } from './farm/game.js';
import { farmHelpHTML } from './farm/data.js';
import { drawTinyFarmerPreviewCanvas } from './farm/art.js';
import { openProfileSheet, renderTopbarProfileIcons, drawFarmerAvatarCanvas, sanitizeProfile } from './profile.js';
import { VALLEY_ITEMS, STATION_MONUMENTS, drawValleyPreview, drawValleyOverlay } from './valley.js';
import {
  tr, isEn, getLang, setLang, hasSavedLang, onLangChange, applyStaticDOM,
  FLAG_IT_SVG, FLAG_EN_SVG, VALLEY_EN, VEHICLE_NAMES_EN, UNLOADER_NAMES_EN,
} from './i18n.js';
import { installDebugButton } from './debug.js'; // TODO(Dominik): remove before the course

const VALLEY_BY_ID = Object.fromEntries(VALLEY_ITEMS.map((it) => [it.id, it]));
const valleyInfo = (it) => {
  const en = isEn() ? VALLEY_EN[it.id] : null;
  return en ? { ...it, ...en } : it;
};

const URL_PARAMS = new URLSearchParams(location.search);
const IS_DEBUG = URL_PARAMS.has('debug');
const IS_GUEST_PARAM = IS_DEBUG && (URL_PARAMS.has('guest') || URL_PARAMS.get('debug') === 'guest');
let guestMode = false;

let state = loadState();
function ensureWholeGameUnlocked() {
  if (!CONFIG.UNLOCK_WHOLE_GAME) return;
  if (state.farm) {
    state.farm.unlocked = true;
    state.farm.part2Unlocked = true;
  }
}
ensureWholeGameUnlocked();

let bootModalPending = false;
const $ = (sel) => document.querySelector(sel);
const isOverlayOpen = () => bootModalPending || !$('#sheet').hidden || !$('#modal').hidden;
const fmt1 = (v) => (isEn() ? v.toFixed(1) : v.toFixed(1).replace('.', ','));

// ------------------------------------------------------------ coins
let shownCoins = state.coins;
function renderCoins(animate) {
  const to = Math.round(Number(state.coins) || 0);
  state.coins = to;
  const els = document.querySelectorAll('.coin-value');
  els.forEach((e) => { e.parentElement?.classList.toggle('debt', to < 0); });
  if (!animate || to <= shownCoins || to < 0) {
    shownCoins = to;
    els.forEach((e) => {
      e.textContent = String(to);
      e.parentElement?.classList.toggle('debt', to < 0);
    });
    return;
  }
  const step = () => {
    shownCoins++;
    els.forEach((e) => {
      e.textContent = String(shownCoins);
      const pill = e.parentElement;
      if (pill) {
        pill.classList.toggle('debt', shownCoins < 0);
        pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
      }
    });
    if (shownCoins < to) setTimeout(step, delay);
  };
  const delay = Math.min(CONFIG.COIN_COUNT_MS, CONFIG.COIN_COUNT_TOTAL_MS / Math.max(1, to - shownCoins));
  setTimeout(step, delay);
}

let checkingKeys = false;
function save() {
  if (!guestMode) {
    if (!saveState(state)) toast(tr('Attenzione: non riesco a salvare i progressi su questo browser.', 'Warning: could not save progress in this browser.'));
  }
  if (!checkingKeys) {
    checkingKeys = true;
    try { checkKeyUnlocks(); } finally { checkingKeys = false; }
  }
  if (!guestMode) scheduleSync();
}

function toast(msg, ms = 2400) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.hidden = true; }, ms);
}

let syncTimer = 0;
function scheduleSync() {
  if (guestMode || !state.name || !state.accountSynced) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => { pushScore(true); }, 650);
}

async function pushScore(immediate = false) {
  if (guestMode) return { ok: false, error: 'guest' };
  if (!state.name || !state.accountSynced) return { ok: false, error: 'unsynced' };
  if (!immediate) { scheduleSync(); return { ok: true, scheduled: true }; }
  clearTimeout(syncTimer);
  try {
    let res = await syncAccount(state);
    if (res && res.ok && res.adminUpdated) {
      state.coins = Math.round(Number(res.coins) || 0);
      state.totalEarned = Math.max(0, Math.round(Number(res.totalEarned) || 0));
      state.valley = Array.isArray(res.valley) ? res.valley : state.valley;
      state.adminRev = res.adminRev;
      saveState(state);
      renderCoins(false);
      if (!$('#screen-map').hidden) renderMap();
      toast(tr('Il prof ha aggiornato le tue monete o la tua valle!', 'Your teacher updated your coins or valley!'), 3200);
      // Immediately complete step 2 of two-step sync so __av: and __eth: are committed right now!
      res = await syncAccount(state);
    }
    if (res && !res.ok && res.error === 'not_found') {
      state.accountSynced = false;
      saveState(state);
      triggerMissingAccountRecovery();
    }
    return res || { ok: false };
  } catch (e) {
    return { ok: false, error: 'offline' };
  }
}

// ------------------------------------------------------------ modal
function modal(html, buttons) {
  return new Promise((resolve) => {
    const m = $('#modal');
    $('#modal-body').innerHTML = html;
    const acts = $('#modal-actions');
    acts.innerHTML = '';
    for (const b of buttons) {
      const el = document.createElement('button');
      el.className = `btn ${b.cls || ''}`;
      el.textContent = b.label;
      el.addEventListener('click', () => { m.hidden = true; resolve(b.value); });
      acts.appendChild(el);
    }
    m.hidden = false;
    acts.querySelector('button')?.focus({ preventScroll: true });
  });
}

// ------------------------------------------------------------ sheet
let sheetOnClose = null;
function openSheet(title, render, onClose) {
  $('#sheet-title').textContent = title;
  const body = $('#sheet-body');
  body.innerHTML = '';
  render(body);
  $('#sheet').hidden = false;
  sheetOnClose = onClose || null;
}
function closeSheet() {
  $('#sheet').hidden = true;
  const cb = sheetOnClose; sheetOnClose = null;
  if (cb) cb();
}
$('#sheet-close').addEventListener('click', closeSheet);
$('#sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); });

// ------------------------------------------------------------ account modal (create or login on another device)
function resetAllGames() {
  game.reset();
  sortGame.reset();
  labGame.reset();
  herdGame.reset();
  quizGame.reset();
  flockGame.reset();
  forestGame.reset();
  farmGame.reset();
}

function enterGuestMode(silent = false) {
  guestMode = true;
  state = { ...defaultState(), testMode: IS_DEBUG };
  ensureWholeGameUnlocked();
  pendingKeys.length = 0;
  resetAllGames();
  renderCoins(false);
  if (!silent) toast(tr('Modalità ospite: i progressi non vengono salvati.', 'Guest mode: progress will not be saved.'), 2800);
}

function openLanguagePicker() {
  return new Promise((resolve) => {
    const m = $('#modal');
    $('#modal-body').innerHTML =
      '<div class="lang-pick-wrap">' +
        '<h2 class="lang-pick-title">FattorIA</h2>' +
        '<p class="lang-pick-sub">Scegli la tua lingua · Choose your language</p>' +
        '<div class="lang-pick-btns">' +
          `<button type="button" class="btn lang-pick-btn" data-pick-lang="it">${FLAG_IT_SVG}<span>Italiano</span></button>` +
          `<button type="button" class="btn lang-pick-btn" data-pick-lang="en">${FLAG_EN_SVG}<span>English</span></button>` +
        '</div>' +
      '</div>';
    $('#modal-actions').innerHTML = '';
    $('#modal-body').querySelectorAll('[data-pick-lang]').forEach((b) => {
      b.addEventListener('click', () => {
        setLang(b.dataset.pickLang);
        m.hidden = true;
        resolve(b.dataset.pickLang);
      });
    });
    m.hidden = false;
  });
}

function openRelinkPinModal(canCancel = true) {
  return new Promise((resolve) => {
    if (!state.name) { resolve(false); return; }
    const m = $('#modal');
    const body = $('#modal-body');
    const acts = $('#modal-actions');
    const nmLabel = formatName(state.name);
    let pinDraft = '';

    const render = () => {
      acts.innerHTML = '';
      body.innerHTML =
        `<h2>${tr('Ricollega il tuo account', 'Re-link your account')}</h2>` +
        `<p class="acc-note">${tr(
          `L'account <b>${nmLabel}</b> non risulta ancora salvato sul server. Inserisci un codice di <b>4 cifre</b> per salvare subito tutti i tuoi progressi e il tuo <b>Ragno Etica IA</b> senza perdere nulla!`,
          `Account <b>${nmLabel}</b> is not saved on the server yet. Enter a <b>4-digit</b> passcode to save all your progress and your <b>AI Ethics Spider</b> right away without losing anything!`,
        )}</p>` +
        '<div class="acc-field">' +
          `<label for="relink-pin">${tr('Password di 4 cifre', '4-digit passcode')}</label>` +
          '<input class="code-input acc-pin" id="relink-pin" type="tel" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="0000" autocomplete="off">' +
        '</div>' +
        '<div class="code-err" id="relink-err" role="alert"></div>';

      const pinEl = $('#relink-pin');
      if (pinEl) {
        pinEl.value = pinDraft;
        pinEl.addEventListener('input', () => { pinDraft = pinEl.value; });
      }

      const saveBtn = document.createElement('button');
      saveBtn.className = 'btn primary';
      saveBtn.textContent = tr('Salva sul server', 'Save to server');
      const doRelink = async () => {
        const pin = ($('#relink-pin')?.value || '').trim();
        const err = $('#relink-err');
        if (!isValidPin(pin)) {
          err.textContent = tr('Inserisci esattamente 4 cifre (es. 1234).', 'Enter exactly 4 digits (e.g. 1234).');
          $('#relink-pin')?.focus();
          return;
        }
        saveBtn.disabled = true;
        err.textContent = '';
        const candidate = { ...state, accountSynced: true, adminRev: 0 };
        const reg = await registerAccount(candidate, pin);
        saveBtn.disabled = false;
        if (!reg.ok) {
          err.textContent = reg.error || tr('Impossibile collegare l\'account, riprova.', 'Could not link account, please try again.');
          return;
        }
        guestMode = false;
        state.accountSynced = true;
        state.adminRev = reg.adminRev || 0;
        saveState(state);
        await pushScore(true);
        m.hidden = true;
        toast(tr(`Account ${formatName(state.name)} salvato sul server!`, `Account ${formatName(state.name)} saved to server!`), 2800);
        resolve(true);
      };
      saveBtn.addEventListener('click', doRelink);
      pinEl?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doRelink(); } });
      acts.appendChild(saveBtn);

      const switchBtn = document.createElement('button');
      switchBtn.className = 'btn';
      switchBtn.textContent = tr('Ho già un account', 'I have an account');
      switchBtn.addEventListener('click', async () => {
        m.hidden = true;
        const ok = await openAccountModal(canCancel, 'login', { prefillLoginName: nmLabel });
        resolve(ok);
      });
      acts.appendChild(switchBtn);

      if (canCancel) {
        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'btn';
        cancelBtn.textContent = tr('Non ora', 'Not now');
        cancelBtn.addEventListener('click', () => { m.hidden = true; resolve(false); });
        acts.appendChild(cancelBtn);
      }
      setTimeout(() => pinEl?.focus({ preventScroll: true }), 40);
    };

    render();
    m.hidden = false;
  });
}

let recoveryTimer = 0;
let recoveryRunning = false;
function triggerMissingAccountRecovery() {
  if (recoveryRunning || guestMode || !state.name || state.accountSynced) return;
  clearTimeout(recoveryTimer);
  const poll = async () => {
    recoveryTimer = 0;
    if (recoveryRunning || guestMode || !state.name || state.accountSynced) return;
    if (!$('#modal').hidden || !$('#sheet').hidden) {
      recoveryTimer = setTimeout(poll, 350);
      return;
    }
    recoveryRunning = true;
    try {
      const list = await fetchRegisteredNames().catch(() => []);
      if (guestMode || !state.name || state.accountSynced) return;
      if (!$('#modal').hidden || !$('#sheet').hidden) {
        recoveryRunning = false;
        recoveryTimer = setTimeout(poll, 350);
        return;
      }
      const myKey = nameKeyFromName(state.name);
      const taken = Boolean(myKey && list.some((x) => x.nameKey === myKey));
      if (taken) {
        await openAccountModal(false, 'login', { prefillLoginName: formatName(state.name) });
      } else {
        await openRelinkPinModal(true);
      }
      ensureWholeGameUnlocked();
      renderCoins(false);
      renderTopbarProfileIcons(state.profile);
      if (!$('#screen-map').hidden) renderMap();
      if (!$('#screen-farm').hidden) farmGame.show();
    } finally {
      recoveryRunning = false;
    }
  };
  recoveryTimer = setTimeout(poll, 250);
}

function openAccountModal(canCancel, startTab = 'new', opts = {}) {
  const normalizedOpts = typeof opts === 'string' ? { prefillLoginName: opts } : (opts || {});
  const prefillLoginName = String(normalizedOpts.prefillLoginName || '');
  const preserveProgress = Boolean(normalizedOpts.preserveProgress);
  return new Promise((resolve) => {
    const m = $('#modal');
    let tab = startTab;
    // Keep existing pre-cloud name as first choice if upgrading a local save
    let choices = ((!canCancel || preserveProgress) && state.name) ? [state.name, ...nameChoices(2)] : nameChoices(3);
    let selectedIdx = 0;
    let knownNames = [];
    let pinDraft = '';
    let loginNameDraft = prefillLoginName;
    let loginPinDraft = '';
    fetchRegisteredNames().then((list) => {
      knownNames = list;
      if (tab === 'login') updateSuggestions();
    }).catch(() => {});

    const knownLabel = (x) => (x.name && Number.isInteger(x.name.n) ? formatName(x.name) : x.nameLabel);

    const updateSuggestions = () => {
      const box = $('#acc-suggest');
      const inp = $('#acc-login-name');
      if (!box || !inp) return;
      const q = normalizeNameKey(inp.value);
      const matches = (q
        ? knownNames.filter((x) => {
          const lbl = knownLabel(x).toLowerCase();
          return x.nameKey.includes(q) || lbl.includes(q) || normalizeNameKey(lbl).includes(q);
        })
        : knownNames
      ).slice(0, 6);
      if (!matches.length) {
        box.innerHTML = knownNames.length
          ? `<div class="acc-empty">${tr('Nessun account corrisponde a questo testo.', 'No account matches that name.')}</div>`
          : `<div class="acc-empty">${tr('Scrivi il tuo nome animale (es. Mucca Coraggiosa 27).', 'Type your player name (e.g. Brave Cow 27).')}</div>`;
        return;
      }
      box.innerHTML = matches.map((x) =>
        `<button type="button" class="btn acc-pick" data-key="${x.nameKey}">${knownLabel(x)}</button>`,
      ).join('');
      box.querySelectorAll('.acc-pick').forEach((b) => b.addEventListener('click', () => {
        inp.value = b.textContent;
        loginNameDraft = inp.value;
        inp.dataset.key = b.dataset.key;
        $('#acc-login-pin')?.focus();
      }));
    };

    const saveDrafts = () => {
      if ($('#acc-pin')) pinDraft = $('#acc-pin').value;
      if ($('#acc-login-name')) loginNameDraft = $('#acc-login-name').value;
      if ($('#acc-login-pin')) loginPinDraft = $('#acc-login-pin').value;
    };

    const render = () => {
      const body = $('#modal-body');
      const acts = $('#modal-actions');
      acts.innerHTML = '';
      const lang = getLang();
      const langBar =
        '<div class="acc-lang-row" role="group" aria-label="Language">' +
          `<button type="button" class="btn lang-btn" data-acc-lang="it" aria-pressed="${lang === 'it'}">${FLAG_IT_SVG}<span>Italiano</span></button>` +
          `<button type="button" class="btn lang-btn" data-acc-lang="en" aria-pressed="${lang === 'en'}">${FLAG_EN_SVG}<span>English</span></button>` +
        '</div>';
      const tabBar =
        '<div class="tabs acc-tabs" role="tablist">' +
        `<button type="button" class="btn" role="tab" data-atab="new" aria-selected="${tab === 'new'}">${tr('Nuovo account', 'New account')}</button>` +
        `<button type="button" class="btn" role="tab" data-atab="login" aria-selected="${tab === 'login'}">${tr('Ho già un account', 'I have an account')}</button>` +
        '</div>';

      if (tab === 'new') {
        body.innerHTML =
          langBar +
          `<h2>${tr('Benvenuto in FattorIA!', 'Welcome to FattorIA!')}</h2>` +
          tabBar +
          `<p class="acc-note">${tr('Scegli il tuo nome animale e un codice segreto di <b>4 cifre</b>. Questo dispositivo ti ricorderà automaticamente!', 'Pick your player name and a secret <b>4-digit</b> code. This device will remember you automatically!')}</p>` +
          '<div class="acc-choices" id="acc-choices">' +
          choices.map((c, i) =>
            `<button type="button" class="btn name-choice" data-ci="${i}" aria-pressed="${i === selectedIdx}">${formatName(c)}</button>`,
          ).join('') +
          '</div>' +
          `<button type="button" class="btn olive acc-reroll" id="acc-reroll">🎲 ${tr('Altri nomi', 'More names')}</button>` +
          '<div class="acc-field">' +
            `<label for="acc-pin">${tr('Password di 4 cifre', '4-digit passcode')}</label>` +
            '<input class="code-input acc-pin" id="acc-pin" type="tel" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="0000" autocomplete="off">' +
          '</div>' +
          '<div class="code-err" id="acc-err" role="alert"></div>';

        const pinEl = $('#acc-pin');
        if (pinEl) {
          pinEl.value = pinDraft;
          pinEl.addEventListener('input', () => { pinDraft = pinEl.value; });
        }

        body.querySelectorAll('[data-ci]').forEach((b) => b.addEventListener('click', () => {
          selectedIdx = Number(b.dataset.ci);
          body.querySelectorAll('[data-ci]').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.ci) === selectedIdx)));
        }));
        body.querySelector('#acc-reroll').addEventListener('click', () => {
          saveDrafts();
          choices = nameChoices(3);
          selectedIdx = 0;
          render();
        });

        const createBtn = document.createElement('button');
        createBtn.className = 'btn primary';
        createBtn.textContent = tr('Crea account', 'Create account');
        const doCreate = async () => {
          const pin = ($('#acc-pin')?.value || '').trim();
          const err = $('#acc-err');
          if (!isValidPin(pin)) {
            err.textContent = tr('Inserisci esattamente 4 cifre (es. 1234).', 'Enter exactly 4 digits (e.g. 1234).');
            $('#acc-pin')?.focus();
            return;
          }
          createBtn.disabled = true;
          err.textContent = '';
          const localProf = state.profile?.quizDone ? JSON.parse(JSON.stringify(state.profile)) : null;
          const fresh = (canCancel && !preserveProgress) ? { ...defaultState(), testMode: IS_DEBUG } : { ...state };
          if (preserveProgress && localProf?.quizDone && !fresh.profile?.quizDone) {
            fresh.profile = sanitizeProfile(localProf);
          }
          if (CONFIG.UNLOCK_WHOLE_GAME && fresh.farm) {
            fresh.farm.unlocked = true;
            fresh.farm.part2Unlocked = true;
          }
          fresh.name = choices[selectedIdx];
          fresh.accountSynced = true;
          fresh.adminRev = 0;
          const res = await registerAccount(fresh, pin);
          createBtn.disabled = false;
          if (!res.ok) {
            err.textContent = res.error || tr('Impossibile creare l\'account, riprova.', 'Could not create account, please try again.');
            return;
          }
          guestMode = false;
          state = fresh;
          ensureWholeGameUnlocked();
          state.adminRev = res.adminRev || 0;
          saveState(state);
          if (canCancel && !preserveProgress) resetAllGames();
          if (state.profile?.quizDone) await pushScore(true);
          m.hidden = true;
          resolve(true);
        };
        createBtn.addEventListener('click', doCreate);
        $('#acc-pin')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doCreate(); } });
        acts.appendChild(createBtn);
      } else {
        body.innerHTML =
          langBar +
          `<h2>${tr('Accedi al tuo account', 'Sign in to your account')}</h2>` +
          tabBar +
          `<p class="acc-note">${tr('Scrivi il tuo nome animale (o sceglilo dalla lista) e inserisci le tue <b>4 cifre</b> per caricare i tuoi progressi.', 'Type your player name (or pick it from the list) and enter your <b>4 digits</b> to load your progress.')}</p>` +
          '<div class="acc-field">' +
            `<label for="acc-login-name">${tr('Il tuo nome animale', 'Your player name')}</label>` +
            `<input class="acc-input" id="acc-login-name" type="text" placeholder="${tr('Es. Mucca Coraggiosa 27', 'e.g. Brave Cow 27')}" autocomplete="off" spellcheck="false">` +
          '</div>' +
          '<div class="acc-suggest" id="acc-suggest"></div>' +
          '<div class="acc-field">' +
            `<label for="acc-login-pin">${tr('Password di 4 cifre', '4-digit passcode')}</label>` +
            '<input class="code-input acc-pin" id="acc-login-pin" type="tel" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="0000" autocomplete="off">' +
          '</div>' +
          '<div class="code-err" id="acc-err" role="alert"></div>';

        const nameEl = $('#acc-login-name');
        const lpinEl = $('#acc-login-pin');
        if (nameEl) {
          nameEl.value = loginNameDraft;
          nameEl.addEventListener('input', () => {
            loginNameDraft = nameEl.value;
            updateSuggestions();
          });
        }
        if (lpinEl) {
          lpinEl.value = loginPinDraft;
          lpinEl.addEventListener('input', () => { loginPinDraft = lpinEl.value; });
        }
        updateSuggestions();

        const loginBtn = document.createElement('button');
        loginBtn.className = 'btn primary';
        loginBtn.textContent = tr('Accedi', 'Sign in');
        const doLogin = async () => {
          const nameVal = $('#acc-login-name')?.value || '';
          const pin = ($('#acc-login-pin')?.value || '').trim();
          const err = $('#acc-err');
          if (!normalizeNameKey(nameVal)) {
            err.textContent = tr('Scrivi o tocca il tuo nome animale.', 'Type or tap your player name.');
            $('#acc-login-name')?.focus();
            return;
          }
          if (!isValidPin(pin)) {
            err.textContent = tr('Inserisci la password di 4 cifre.', 'Enter your 4-digit passcode.');
            $('#acc-login-pin')?.focus();
            return;
          }
          loginBtn.disabled = true;
          err.textContent = '';
          const localProf = state.profile?.quizDone ? JSON.parse(JSON.stringify(state.profile)) : null;
          const res = await loginAccount(nameVal, pin);
          loginBtn.disabled = false;
          if (!res.ok) {
            err.textContent = res.error || tr('Accesso non riuscito.', 'Sign in failed.');
            return;
          }
          const restored = sanitize(res.state || {});
          restored.playerId = res.playerId || restored.playerId;
          if (!restored.name) {
            const targetKey = resolveNameKey(nameVal);
            let knownMatch = knownNames.find((x) => x.nameKey === targetKey)?.name || null;
            if (!knownMatch) {
              const freshList = await fetchRegisteredNames().catch(() => []);
              knownNames = freshList;
              knownMatch = freshList.find((x) => x.nameKey === targetKey)?.name || null;
            }
            const recoveredName = knownMatch || parseNameFromKey(nameVal);
            if (recoveredName) restored.name = { ...recoveredName, e: recoveredName.n };
          }
          restored.coins = res.coins ?? restored.coins;
          if (Number.isFinite(res.state?.coins) && res.state.coins < 0 && (res.coins || 0) === 0) {
            restored.coins = Math.round(res.state.coins);
          }
          restored.totalEarned = res.totalEarned ?? restored.totalEarned;
          restored.valley = Array.isArray(res.valley) ? res.valley : restored.valley;
          let needImmediatePush = Boolean(restored.profile?.quizDone);
          if (localProf?.quizDone && !restored.profile?.quizDone) {
            restored.profile = sanitizeProfile(localProf);
            needImmediatePush = true;
          }
          restored.accountSynced = true;
          restored.adminRev = res.adminRev || 0;
          restored.testMode = IS_DEBUG;
          guestMode = false;
          state = restored;
          ensureWholeGameUnlocked();
          saveState(state);
          resetAllGames();
          renderCoins(false);
          renderTopbarProfileIcons(state.profile);
          await pushScore(true);
          m.hidden = true;
          toast(tr(`Bentornato, ${formatName(state.name)}!`, `Welcome back, ${formatName(state.name)}!`), 2600);
          resolve(true);
        };
        loginBtn.addEventListener('click', doLogin);
        $('#acc-login-pin')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doLogin(); } });
        acts.appendChild(loginBtn);
      }

      if (IS_DEBUG) {
        const guestBtn = document.createElement('button');
        guestBtn.className = 'btn guest-btn';
        guestBtn.id = 'acc-guest';
        guestBtn.textContent = tr('👤 Gioca come ospite (non salvato)', '👤 Play as guest (not saved)');
        guestBtn.addEventListener('click', () => {
          enterGuestMode();
          m.hidden = true;
          resolve(true);
        });
        acts.appendChild(guestBtn);
      }

      if (canCancel) {
        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'btn';
        cancelBtn.textContent = tr('Annulla', 'Cancel');
        cancelBtn.addEventListener('click', () => { m.hidden = true; resolve(false); });
        acts.appendChild(cancelBtn);
      }

      body.querySelectorAll('[data-acc-lang]').forEach((b) => b.addEventListener('click', () => {
        saveDrafts();
        setLang(b.dataset.accLang);
        render();
      }));

      body.querySelectorAll('[data-atab]').forEach((b) => b.addEventListener('click', () => {
        saveDrafts();
        tab = b.dataset.atab;
        render();
      }));
    };

    render();
    m.hidden = false;
  });
}

const unlockAllPreviousLevels = () =>
  Boolean(CONFIG.UNLOCK_WHOLE_GAME || CONFIG.UNLOCK_ALL_PREVIOUS_LEVELS || (!CONFIG.ENFORCE_LOCK_IN_DEBUG && (IS_DEBUG || state.testMode)));

// ------------------------------------------------------------ screens
const game = new WeighingGame($('#screen-weigh'), {
  getState: () => state,
  onRoundDone: ({ farmerId, coins, ratio }) => {
    const wasWeighDone = state.farmersServed >= CONFIG.WEIGH_KEY_FARMERS;
    state.coins += coins;
    state.totalEarned += coins;
    state.farmersServed += 1;
    state.dayFarmers += 1;
    state.dayCoins += coins;
    state.fits.push({ f: farmerId, c: coins, r: Math.round(ratio * 100) / 100 });
    save();
    const wait = CONFIG.REVEAL_HARVEST_MS + CONFIG.REVEAL_RESIDUALS_MS + 200;
    setTimeout(() => renderCoins(true), wait);
    pushScore();
    if (!wasWeighDone && state.farmersServed >= CONFIG.WEIGH_KEY_FARMERS) {
      setTimeout(() => notifyStationMilestone('weigh'), wait + 600);
    }
  },
  overlayOpen: isOverlayOpen,
  onAxesFlipped: (axes) => {
    if (state.seenFlip) return;
    state.seenFlip = true;
    save();
    const which = axes.flipX && axes.flipY
      ? tr('entrambi gli assi sono al contrario', 'both axes are reversed')
      : axes.flipX
        ? tr('l\'asse orizzontale è al contrario', 'the horizontal axis is reversed')
        : tr('l\'asse verticale è al contrario', 'the vertical axis is reversed');
    toast(tr(`⚠️ Attenzione: ${which}! Guarda dove sono il − e il +.`, `⚠️ Watch out: ${which}! Check where − and + are.`), 4500);
  },
  beforeNextFarmer: async () => {
    if (state.dayFarmers < CONFIG.FARMERS_PER_DAY) return;
    await daySummary();
  },
});

// Minigame 2: Lo smistamento
const sortGame = new SortingGame($('#screen-sort'), {
  getState: () => state,
  unlockAllLevels: unlockAllPreviousLevels,
  save,
  coinsChanged: () => renderCoins(false),
  onDeliver: ({ levelIdx, coins, first }) => {
    const wasSortDone = SORT_LEVELS.every((l) => state.sort.solved.includes(l.id));
    const lvId = sortLevelId(levelIdx);
    if (first && !state.sort.solved.includes(lvId)) state.sort.solved.push(lvId);
    state.coins += coins;
    state.totalEarned += coins;
    save();
    setTimeout(() => renderCoins(true), 300);
    pushScore();
    if (!wasSortDone && SORT_LEVELS.every((l) => state.sort.solved.includes(l.id))) {
      setTimeout(() => notifyStationMilestone('sort'), 900);
    }
  },
  openSheet: (title, render, onClose) => openSheet(title, render, onClose),
  closeSheet: () => closeSheet(),
  toast: (m) => toast(m),
  openShop: () => openShop(() => sortGame.refresh(), 'sort', 'sort'),
  overlayOpen: isOverlayOpen,
});
const sortLevelId = (i) => SORT_LEVELS[i].id;

// Minigames 3 and 4 share the way they pay
function earn({ coins }) {
  state.coins += coins;
  state.totalEarned += coins;
  save();
  setTimeout(() => renderCoins(true), 400);
  pushScore();
}
const sheetApp = {
  getState: () => state,
  unlockAllLevels: unlockAllPreviousLevels,
  save,
  earn,
  renderCoins,
  toast: (m, ms) => toast(m, ms),
  unlockValleyReward: (itemId, opts) => unlockValleyReward(itemId, opts),
  notifyStationMilestone: (stationId) => notifyStationMilestone(stationId),
  openForest: () => openStation('forest'),
  openSheet: (title, render, onClose) => openSheet(title, render, onClose),
  closeSheet: () => closeSheet(),
  overlayOpen: isOverlayOpen,   // the games pause their clocks
};

// Minigame 3: Il frutteto (stored as "lab", the place it replaced)
const labGame = new OrchardGame($('#screen-lab'), sheetApp);
// Minigame 4: Il pascolo
const herdGame = new HerdGame($('#screen-herd'), sheetApp);
// La piazza (IA o no?), La radura (Part 1: sheep outliers & axes) and Il bosco (Part 2: KNN mushrooms)
const quizGame = new QuizGame($('#screen-quiz'), sheetApp);
const flockGame = new FlockGame($('#screen-flock'), sheetApp);
const forestGame = new ForestGame($('#screen-forest'), sheetApp);
const farmGame = new FarmGame($('#screen-farm'), {
  ...sheetApp,
  unlockPart2: () => askFarmPart2Passcode(),
  openProfile: (opts) => openProfile(opts),
  syncNow: () => pushScore(true),
  refreshAvatarIcons: () => renderTopbarProfileIcons(state.profile),
});

async function daySummary() {
  const recent = state.fits.slice(-state.dayFarmers);
  const perfect = recent.filter((r) => r.c === CONFIG.MAX_PAY).length;
  const avg = state.dayFarmers ? state.dayCoins / state.dayFarmers : 0;
  const tip = state.levels.scanner + state.levels.belt + state.levels.truck === 0
    ? tr('Consiglio: nel negozio 🛒 puoi migliorare scanner, scarico e camion.', 'Tip: visit the shop 🛒 to upgrade your scanner, unloader, and truck.')
    : tr('Dati migliori, macchine nuove o decorazioni per La mia valle? Nel negozio 🛒 decidi tu.', 'Better data, faster machines, or decorations for My Valley? Decide in the shop 🛒.');
  const html =
    `<h2>🌅 ${tr('Giornata finita!', 'Day complete!')}</h2><p>${tr(`Giorno ${state.day}: ecco com'è andata.`, `Day ${state.day}: here is how it went.`)}</p>` +
    '<div class="stat-grid">' +
    `<div class="stat"><b>${state.dayFarmers}</b><span>${tr('agricoltori serviti', 'farmers served')}</span></div>` +
    `<div class="stat"><b>${state.dayCoins} 🪙</b><span>${tr('monete guadagnate', 'coins earned')}</span></div>` +
    `<div class="stat"><b>${fmt1(avg)}</b><span>${tr('monete per agricoltore', 'coins per farmer')}</span></div>` +
    `<div class="stat"><b>${perfect}</b><span>${tr('rette perfette', 'perfect lines')}</span></div>` +
    '</div>' +
    `<p>${tip}</p>`;
  state.day += 1;
  state.dayFarmers = 0;
  state.dayCoins = 0;
  save();
  const choice = await modal(html, [
    { label: tr('Nuova giornata ☀️', 'New day ☀️'), value: 'go', cls: 'primary' },
    { label: tr('🛒 Negozio', '🛒 Shop'), value: 'shop' },
  ]);
  if (choice === 'shop') await new Promise((res) => openShop(res, 'weigh', 'weigh'));
}

// ------------------------------------------------------------ golden keys & lecture passcodes
const KEY_SVG_BIG =
  '<svg class="key-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
  '<circle cx="22" cy="24" r="13" fill="#f5ca63" stroke="#22313a" stroke-width="4"/>' +
  '<circle cx="22" cy="24" r="5" fill="#fbf7ef" stroke="#22313a" stroke-width="3"/>' +
  '<rect x="17" y="13" width="6" height="3" rx="1" fill="#fff4c4"/>' +
  '<path d="M32 31 L56 55 L51 60 L46 55 L42 59 L37 54 L41 50 L27 36 Z" fill="#f5ca63" stroke="#22313a" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M33 35 L52 54" stroke="#fff4c4" stroke-width="2.5" stroke-linecap="round"/>' +
  '</svg>';

const BIG_LOCK_SVG =
  '<svg class="biglock-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
  '<path d="M20 28 V20 C20 12 25 8 32 8 C39 8 44 12 44 20 V28" stroke="#22313a" stroke-width="9" stroke-linecap="round"/>' +
  '<path d="M20 28 V20 C20 12 25 8 32 8 C39 8 44 12 44 20 V28" stroke="#c8d4dc" stroke-width="4" stroke-linecap="round"/>' +
  '<rect x="11" y="26" width="42" height="32" rx="6" fill="#546670" stroke="#22313a" stroke-width="4"/>' +
  '<rect x="15" y="30" width="34" height="5" rx="2" fill="#8296a1"/>' +
  '<rect x="15" y="50" width="34" height="4" rx="2" fill="#3a4952"/>' +
  '<circle cx="32" cy="40" r="4.5" fill="#22313a"/>' +
  '<path d="M29.5 42 L34.5 42 L35.5 50 L28.5 50 Z" fill="#22313a"/>' +
  '</svg>';

const BIG_KEY_LOCK_SVG =
  '<svg class="biglock-svg gold" viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
  '<path d="M20 28 V20 C20 12 25 8 32 8 C39 8 44 12 44 20 V28" stroke="#22313a" stroke-width="9" stroke-linecap="round"/>' +
  '<path d="M20 28 V20 C20 12 25 8 32 8 C39 8 44 12 44 20 V28" stroke="#fff0b3" stroke-width="4" stroke-linecap="round"/>' +
  '<rect x="11" y="26" width="42" height="32" rx="6" fill="#f5ca63" stroke="#22313a" stroke-width="4"/>' +
  '<rect x="15" y="30" width="34" height="5" rx="2" fill="#fff4c4"/>' +
  '<rect x="15" y="50" width="34" height="4" rx="2" fill="#c99732"/>' +
  '<circle cx="32" cy="40" r="4.5" fill="#22313a"/>' +
  '<path d="M29.5 42 L34.5 42 L35.5 50 L28.5 50 Z" fill="#22313a"/>' +
  '</svg><span class="biglock-code">CODICE</span>';

const FARM_BTN_LOCK_SVG =
  '<svg class="farm-lock-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
  '<path d="M7.5 10.5V7.8C7.5 4.9 9.4 3.2 12 3.2C14.6 3.2 16.5 4.9 16.5 7.8V10.5" stroke="#22313a" stroke-width="3.6" stroke-linecap="round"/>' +
  '<path d="M7.5 10.5V7.8C7.5 4.9 9.4 3.2 12 3.2C14.6 3.2 16.5 4.9 16.5 7.8V10.5" stroke="#fff0b3" stroke-width="1.6" stroke-linecap="round"/>' +
  '<rect x="4.5" y="10" width="15" height="11" rx="2.2" fill="#d9a84e" stroke="#22313a" stroke-width="2.2"/>' +
  '<rect x="6" y="11.4" width="12" height="2" rx="0.8" fill="#fff4c4"/>' +
  '<circle cx="12" cy="15" r="1.6" fill="#22313a"/>' +
  '<path d="M11.1 15.8H12.9L13.3 18.6H10.7L11.1 15.8Z" fill="#22313a"/>' +
  '</svg>';

const STATIONS = {
  weigh: {
    title: 'La pesatura', titleEn: 'Weighing', prevTitle: 'La piazza',
    placeSel: '#place-weigh', lockSel: '#place-weigh-lock', bigLockSel: '#place-weigh-biglock', screen: 'screen-weigh', lectureNo: 2,
    pitch: 'Gli agricoltori della valle vogliono una retta per prevedere il raccolto dai dati dello scanner.',
    help: () => showHelp(),
    seenHelp: () => state.seenHelp, markSeenHelp: () => { state.seenHelp = true; },
    isUnlocked: () => state.weighUnlocked, markUnlocked: () => { state.weighUnlocked = true; },
  },
  sort: {
    title: 'Lo smistamento', titleEn: 'Sorting', prevTitle: 'La pesatura',
    placeSel: '#place-sort', lockSel: '#place-sort-lock', bigLockSel: '#place-sort-biglock', screen: 'screen-sort', lectureNo: 3,
    pitch: 'Qui il raccolto si divide automaticamente nei camion giusti costruendo regole passo dopo passo.',
    help: () => showSortHelp(),
    seenHelp: () => state.sort.seenHelp, markSeenHelp: () => { state.sort.seenHelp = true; },
    isUnlocked: () => state.sort.unlocked, markUnlocked: () => { state.sort.unlocked = true; },
  },
  flock: {
    title: 'La pulizia dati', titleEn: 'Data Cleaning', prevTitle: 'Lo smistamento',
    placeSel: '#place-flock', lockSel: '#place-flock-lock', bigLockSel: '#place-flock-biglock', screen: 'screen-flock', lectureNo: 4,
    pitch: 'Ripulisci i sensori rotti e smaschera gli intrusi nel gregge!',
    help: () => showFlockHelp(),
    seenHelp: () => state.flock.seenHelp, markSeenHelp: () => { state.flock.seenHelp = true; },
    isUnlocked: () => state.flock.unlocked, markUnlocked: () => { state.flock.unlocked = true; },
  },
  lab: {
    title: 'Il campionamento', titleEn: 'Sampling', prevTitle: 'La pulizia dati',
    placeSel: '#place-lab', lockSel: '#place-lab-lock', bigLockSel: '#place-lab-biglock', screen: 'screen-lab', lectureNo: 5,
    pitch: 'Scegli dati bilanciati ed esplora il frutteto tra le nuvole per mettere i recinti giusti.',
    help: () => showLabHelp(),
    seenHelp: () => state.lab.seenHelp, markSeenHelp: () => { state.lab.seenHelp = true; },
    isUnlocked: () => state.lab.unlocked, markUnlocked: () => { state.lab.unlocked = true; },
  },
  herd: {
    title: 'L\'addestramento', titleEn: 'Training', prevTitle: 'Il campionamento',
    placeSel: '#place-barn', lockSel: '#place-barn-lock', bigLockSel: '#place-barn-biglock', screen: 'screen-herd', lectureNo: 6,
    pitch: 'Decidi quali errori pesano di più e addestra il robot pastore con le penalità giuste!',
    help: () => showHerdHelp(),
    seenHelp: () => state.herd.seenHelp, markSeenHelp: () => { state.herd.seenHelp = true; },
    isUnlocked: () => state.herd.unlocked, markUnlocked: () => { state.herd.unlocked = true; },
  },
  forest: {
    title: 'La taratura', titleEn: 'Model Tuning', prevTitle: 'L\'addestramento',
    placeSel: '#place-forest', lockSel: '#place-forest-lock', bigLockSel: '#place-forest-biglock', screen: 'screen-forest', lectureNo: 7,
    pitch: 'Trova il numero perfetto di vicini k e tagli dell\'albero senza overfitting né underfitting!',
    help: () => showForestHelp(),
    seenHelp: () => state.forest.seenHelp, markSeenHelp: () => { state.forest.seenHelp = true; },
    isUnlocked: () => state.forest.unlocked, markUnlocked: () => { state.forest.unlocked = true; },
  },
};
const stTitle = (st) => (isEn() ? (st.titleEn || st.title) : st.title);
const stationDisplayName = (id) => (id === 'quiz' ? tr('La piazza', 'The Square') : (STATIONS[id] ? stTitle(STATIONS[id]) : id));

function isStationOpen(id) {
  const st = STATIONS[id];
  return !st || st.isUnlocked() || sheetApp.unlockAllLevels();
}

function stationCompleted(id) {
  if (id === 'quiz') return QUIZ_ROUNDS.every((r) => state.quiz.passed.includes(r.id));
  if (id === 'weigh') return state.farmersServed >= CONFIG.WEIGH_KEY_FARMERS;
  if (id === 'sort') return SORT_LEVELS.every((l) => state.sort.solved.includes(l.id));
  if (id === 'lab') {
    return LAB_OPTION_IDS.every((oid) => LAB_OPTIONS[oid].levels.filter((l) => !l.endless).every((l) => (state.lab.options?.[oid]?.passed || []).includes(l.id)));
  }
  if (id === 'herd') {
    return HERD_OPTION_IDS.every((oid) => HERD_OPTIONS[oid].levels.every((l) => (state.herd.options[oid]?.passed || []).includes(l.id)));
  }
  if (id === 'flock') return flockComplete(state.flock);
  if (id === 'forest') {
    return FOREST_LEVELS.filter((l) => !l.endless).every((l) => (state.forest.options?.trees?.passed || []).includes(l.id));
  }
  return false;
}

function allStationsCompleted() {
  return CONFIG.COURSE_ORDER.every((id) => stationCompleted(id));
}

function isFarmOpen() {
  if (IS_DEBUG || CONFIG.UNLOCK_WHOLE_GAME) return true;
  return Boolean(state.farm?.unlocked && state.profile?.quizDone);
}

// Celebratory Congrats modal when unlocking a FREE map reward (Sensor Stations / Flock of Sheep)
async function unlockValleyReward(itemId, { onNext = null, nextLabel = null, extraNote = '' } = {}) {
  const raw = VALLEY_BY_ID[itemId];
  if (!raw) return;
  if (!state.valley.includes(itemId)) {
    state.valley.push(itemId);
    save();
    if (!$('#screen-map').hidden) renderMap();
  }
  const it = valleyInfo(raw);
  const bodyHTML =
    '<div class="key-celebrate">' +
      '<canvas class="reward-preview" id="reward-cvs" width="88" height="60" aria-hidden="true"></canvas>' +
      `<h2>${tr('Complimenti!', 'Congrats!')}</h2>` +
      `<p>${tr(`Hai sbloccato <b>${it.name}</b> gratis sulla mappa della tua valle!`, `You unlocked <b>${it.name}</b> for free on your valley map!`)}</p>` +
      (extraNote ? `<p>${extraNote}</p>` : '') +
    '</div>';
  const btns = [];
  if (onNext && nextLabel) btns.push({ label: nextLabel, value: 'next', cls: 'primary' });
  btns.push({ label: tr('Vedi sulla mappa', 'View on map'), value: 'map', cls: onNext ? '' : 'primary' });
  if (!onNext) btns.push({ label: tr('Fantastico!', 'Awesome!'), value: 'ok' });

  setTimeout(() => {
    const c = $('#reward-cvs');
    if (c) drawValleyPreview(c, itemId, performance.now() / 1000);
  }, 40);
  const choice = await modal(bodyHTML, btns);
  if (choice === 'next' && onNext) onNext();
  else if (choice === 'map') showScreen('screen-map');
}

// Celebratory Congrats modal when completing a station unlocks a Special Monument in My Valley Shop!
async function notifyStationMilestone(stationId) {
  if (stationId === 'herd' && pendingKeys.includes('forest')) return;
  const raw = STATION_MONUMENTS[stationId];
  if (!raw || state.valley.includes(raw.id)) return;
  const it = valleyInfo(raw);
  const stName = stationDisplayName(stationId);
  const locale = isEn() ? 'en-US' : 'it-IT';
  const bodyHTML =
    '<div class="key-celebrate">' +
      '<canvas class="reward-preview" id="reward-cvs" width="88" height="60" aria-hidden="true"></canvas>' +
      `<h2>${tr('Complimenti!', 'Congrats!')}</h2>` +
      `<p>${tr(`Hai completato <b>${stName}</b>! Nel negozio <b>La mia valle</b> ora puoi comprare l'oggetto speciale <b>${it.name}</b> (${it.cost.toLocaleString(locale)} monete)!`, `You completed <b>${stName}</b>! You unlocked the special item <b>${it.name}</b> (${it.cost.toLocaleString(locale)} coins) to buy in the <b>My Valley</b> shop!`)}</p>` +
      `<p>${tr('Consiglio: fai lunghe serie in Modalità infinita per guadagnare monete esponenziali!', 'Tip: build long streaks in Infinity Mode for exponential coin rewards!')}</p>` +
    '</div>';
  setTimeout(() => {
    const c = $('#reward-cvs');
    if (c) drawValleyPreview(c, raw.id, performance.now() / 1000);
  }, 40);
  const choice = await modal(bodyHTML, [
    { label: tr('Vai alla mappa', 'Go to map'), value: 'map', cls: 'primary' },
    { label: tr('Resta qui', 'Stay here'), value: 'stay' },
  ]);
  if (choice === 'map') showScreen('screen-map');
}

const pendingKeys = [];
let keyWaitTimer = 0;

// Automatic Golden Key unlocks triggered upon completing the prerequisite station.
// Each target station can ALSO be unlocked directly with its teacher lecture code.
const AUTO_UNLOCK_PAIRS = [
  { from: 'quiz', target: 'weigh' },
  { from: 'flock', target: 'lab' },
  { from: 'herd', target: 'forest' },
];

async function celebrateKey(targetId) {
  const keyStage =
    '<div class="key-stage" aria-hidden="true">' +
      '<div class="key-glow"></div>' +
      '<span class="key-spark s1"></span><span class="key-spark s2"></span>' +
      '<span class="key-spark s3"></span><span class="key-spark s4"></span>' +
      KEY_SVG_BIG +
    '</div>';

  if (targetId === 'farm') {
    const farmHTML =
      '<div class="key-celebrate">' +
        keyStage +
        `<h2>${tr('Nuova mappa sbloccata!', 'New Map Unlocked!')}</h2>` +
        `<p>${tr('Hai completato tutte e 7 le stazioni di FattorIA! In alto a destra sulla mappa ora è apparso il pulsante per <b>La mia fattoria</b>!', 'You completed all 7 FattorIA stations! A button to <b>My Farm</b> has appeared at the top right of your map!')}</p>` +
        `<p>${tr('Gestisci i tuoi campi, automatizza le difese IA e moltiplica i raccolti!', 'Run your own fields, automate AI defenses, and grow your farmstead!')}</p>` +
      '</div>';
    const choice = await modal(farmHTML, [
      { label: tr('Vai a La mia fattoria ➜', 'Go to My Farm ➜'), value: 'farm', cls: 'primary' },
      { label: tr('Vai alla mappa', 'Go to map'), value: 'map' },
    ]);
    if (choice === 'farm') openFarm();
    else if (choice === 'map') showScreen('screen-map');
    return;
  }

  const st = STATIONS[targetId];
  if (!st) return;
  const title = stTitle(st);

  let bodyHTML = '';
  if (targetId === 'weigh') {
    bodyHTML =
      '<div class="key-celebrate">' +
        keyStage +
        `<h2>${tr('Chiave conquistata!', 'Key unlocked!')}</h2>` +
        `<p>${tr(`Ottimo lavoro! Hai superato tutti e 4 i giri de La piazza e hai sbloccato <b>${title}</b>!`, `Great job! You finished all 4 rounds in The Square and unlocked <b>${title}</b>!`)}</p>` +
        `<p>${tr('In più ora nel negozio <b>La mia valle</b> puoi comprare la <b>Fontana della Piazza</b>!', 'Plus you unlocked the <b>Village Fountain</b> to buy in the <b>My Valley</b> shop!')}</p>` +
      '</div>';
  } else if (targetId === 'lab') {
    bodyHTML =
      '<div class="key-celebrate">' +
        keyStage +
        `<h2>${tr('Chiave conquistata!', 'Key found!')}</h2>` +
        `<p>${tr(`Ottimo lavoro! Hai completato <b>La pulizia dati</b> e hai trovato la chiave per <b>${title}</b>!`, `Great job! You completed <b>Data Cleaning</b> and found a key to the <b>${title}</b> levels!`)}</p>` +
        `<p>${tr(`<b>${title}</b> ora è sbloccato sulla tua mappa!`, `<b>${title}</b> is now unlocked on your map!`)}</p>` +
      '</div>';
  } else if (targetId === 'forest') {
    bodyHTML =
      '<div class="key-celebrate">' +
        keyStage +
        `<h2>${tr('Chiave conquistata!', 'Key found!')}</h2>` +
        `<p>${tr(`Ottimo lavoro! Hai completato <b>L'addestramento</b> e hai trovato la chiave per <b>${title}</b>!`, `Great job! You completed <b>Training</b> and found a key to the <b>${title}</b> levels!`)}</p>` +
        `<p>${tr(`<b>${title}</b> ora è sbloccata sulla tua mappa! In più nel negozio <b>La mia valle</b> ora puoi comprare il <b>Faro del pastore</b>!`, `<b>${title}</b> is now unlocked on your map! Plus you unlocked the <b>Shepherd's Lighthouse</b> to buy in the <b>My Valley</b> shop!`)}</p>` +
      '</div>';
  } else {
    bodyHTML =
      '<div class="key-celebrate">' +
        keyStage +
        `<h2>${tr('Chiave conquistata!', 'Key unlocked!')}</h2>` +
        `<p>${tr('Ottimo lavoro! Hai trovato la chiave d\'oro per la prossima stazione!', 'Great job! You found the golden key for the next station!')}</p>` +
        `<p>${tr(`Torna sulla mappa, tocca il lucchetto dorato e inserisci il <b>codice della lezione ${st.lectureNo}</b>.`, `Return to the map, tap the golden lock and enter the <b>lecture ${st.lectureNo} code</b>.`)}</p>` +
      '</div>';
  }

  const autoOpen = AUTO_UNLOCK_PAIRS.some((p) => p.target === targetId);
  const btns = autoOpen
    ? [{ label: tr('Vai alla mappa', 'Go to map'), value: 'map', cls: 'primary' }, { label: tr('Resta qui', 'Stay here'), value: 'stay' }]
    : [{ label: tr('Fantastico!', 'Awesome!'), value: 'ok', cls: 'primary' }];
  const choice = await modal(bodyHTML, btns);
  if (choice === 'map') showScreen('screen-map');
}

function flushKeyCelebrations() {
  if (keyWaitTimer || !pendingKeys.length) return;
  const poll = async () => {
    keyWaitTimer = 0;
    if (!pendingKeys.length) return;
    if (!$('#modal').hidden || !$('#sheet').hidden) {
      keyWaitTimer = setTimeout(poll, 350);
      return;
    }
    const nextId = pendingKeys.shift();
    await celebrateKey(nextId);
    if (!$('#screen-map').hidden) renderMap();
    if (pendingKeys.length) keyWaitTimer = setTimeout(poll, 250);
  };
  keyWaitTimer = setTimeout(poll, 450);
}

function checkKeyUnlocks(silent = false) {
  let changed = false;
  for (const { from, target } of AUTO_UNLOCK_PAIRS) {
    const st = STATIONS[target];
    if (!st) continue;
    if (!state.keys.includes(target) && stationCompleted(from)) {
      const wasUnlocked = st.isUnlocked();
      state.keys.push(target);
      st.markUnlocked();
      changed = true;
      if (!silent && !wasUnlocked && !pendingKeys.includes(target)) {
        pendingKeys.push(target);
      }
    }
  }
  if (changed) {
    if (!guestMode) saveState(state);
    if (!$('#screen-map').hidden) renderMap();
    flushKeyCelebrations();
  }
}

function redeemAnyLectureCode(rawCode) {
  const entered = String(rawCode || '').trim().toUpperCase();
  if (!entered) return null;
  const farmExpected = String(CONFIG.LECTURE_CODES.farm || '').trim().toUpperCase();
  const farm2Expected = String(CONFIG.LECTURE_CODES.farm2 || '').trim().toUpperCase();
  if ((farmExpected && entered === farmExpected) || (farm2Expected && entered === farm2Expected)) {
    if (!IS_DEBUG && !CONFIG.UNLOCK_WHOLE_GAME && !state.profile?.quizDone) {
      toast(tr('Completa prima il questionario Ragno Etica IA nel tuo Profilo!', 'Complete the AI Ethics Spider questionnaire in your Profile first!'), 3200);
      return null;
    }
  }
  if (farmExpected && entered === farmExpected) {
    state.farm.unlocked = true;
    save();
    renderMap();
    farmGame.refresh();
    return 'farm';
  }
  if (farm2Expected && entered === farm2Expected) {
    state.farm.unlocked = true;
    state.farm.part2Unlocked = true;
    save();
    renderMap();
    farmGame.refresh();
    return 'farm2';
  }
  for (const [sid, st] of Object.entries(STATIONS)) {
    const exp = String(CONFIG.LECTURE_CODES[sid] || '').trim().toUpperCase();
    if (exp && entered === exp) {
      st.markUnlocked();
      save();
      renderMap();
      return sid;
    }
  }
  return null;
}

function askPasscode(id) {
  const expected = String(CONFIG.LECTURE_CODES[id] || '').trim().toUpperCase();
  const farmExpected = String(CONFIG.LECTURE_CODES.farm || '').trim().toUpperCase();
  const farm2Expected = String(CONFIG.LECTURE_CODES.farm2 || '').trim().toUpperCase();
  const hint = id === 'weigh'
    ? tr(
      'Completa tutti e 4 i giri de <b>La piazza</b> per aprirla automaticamente, oppure inserisci il codice dato dal prof:',
      'Complete all 4 rounds in <b>The Square</b> to open it automatically, or enter the code given by your teacher:',
    )
    : id === 'lab'
      ? tr(
        'Completa <b>La pulizia dati</b> per sbloccarlo automaticamente, oppure inserisci il codice dato dal prof:',
        'Complete <b>Data Cleaning</b> to unlock it automatically, or enter the code given by your teacher:',
      )
      : id === 'forest'
        ? tr(
          'Completa <b>L\'addestramento</b> per sbloccarla automaticamente, oppure inserisci il codice dato dal prof:',
          'Complete <b>Training</b> to unlock it automatically, or enter the code given by your teacher:',
        )
        : tr(
          'Inserisci il <b>codice della lezione</b> dato dal prof per aprire questo lucchetto:',
          'Enter the <b>lecture code</b> given by your teacher to unlock this station:',
        );
  return new Promise((resolve) => {
    const m = $('#modal');
    $('#modal-body').innerHTML =
      '<div class="key-celebrate">' +
        `<div class="key-stage" aria-hidden="true"><div class="key-glow"></div>${BIG_LOCK_SVG}</div>` +
        `<h2>${tr('Stazione bloccata', 'Locked station')}</h2>` +
        `<p>${hint}</p>` +
      '</div>' +
      '<form class="code-form" id="code-form">' +
        `<input class="code-input" id="code-input" type="text" placeholder="${tr('CODICE', 'CODE')}" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24">` +
        '<div class="code-err" id="code-err" role="alert"></div>' +
      '</form>';
    const form = $('#code-form');
    const input = $('#code-input');
    const err = $('#code-err');
    const submit = () => {
      const entered = input.value.trim().toUpperCase();
      if (!entered) {
        err.textContent = tr('Scrivi il codice della lezione!', 'Type the lecture code!');
        input.focus();
        return;
      }
      if ((farmExpected && entered === farmExpected) || (farm2Expected && entered === farm2Expected)) {
        if (!IS_DEBUG && !state.profile?.quizDone) {
          m.hidden = true;
          resolve(false);
          openFarm();
          return;
        }
      }
      if (farmExpected && entered === farmExpected) {
        state.farm.unlocked = true;
        save();
        renderMap();
        farmGame.refresh();
        m.hidden = true;
        toast(tr('La mia fattoria sbloccata!', 'My Farm unlocked!'), 2600);
        openFarm();
        resolve(false);
        return;
      }
      if (farm2Expected && entered === farm2Expected) {
        state.farm.unlocked = true;
        state.farm.part2Unlocked = true;
        save();
        renderMap();
        farmGame.refresh();
        m.hidden = true;
        toast(tr('Parte 2 sbloccata! Nuove colture, IA Uccelli e Concime disponibili!', 'Part 2 unlocked! New crops, Bird AI & Fertilizer available!'), 3200);
        openFarm();
        resolve(false);
        return;
      }
      if (entered !== expected) {
        err.textContent = tr('Codice non valido: chiedi la parola al prof!', 'Wrong code: ask your teacher for the password!');
        input.select();
        input.focus();
        return;
      }
      m.hidden = true;
      resolve(true);
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    const acts = $('#modal-actions');
    acts.innerHTML = '';
    const okBtn = document.createElement('button');
    okBtn.className = 'btn primary';
    okBtn.textContent = tr('Sblocca', 'Unlock');
    okBtn.addEventListener('click', submit);
    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn';
    cancelBtn.textContent = tr('Non ora', 'Not now');
    cancelBtn.addEventListener('click', () => { m.hidden = true; resolve(false); });
    acts.append(okBtn, cancelBtn);
    m.hidden = false;
    setTimeout(() => input.focus({ preventScroll: true }), 40);
  });
}

function askFarmPasscode(mode = 'farm') {
  const isPart2 = mode === 'farm2';
  const farmExpected = String(CONFIG.LECTURE_CODES.farm || '').trim().toUpperCase();
  const farm2Expected = String(CONFIG.LECTURE_CODES.farm2 || '').trim().toUpperCase();
  const spiderDone = Boolean(state.profile?.quizDone);

  let introHTML = '';
  if (isPart2) {
    introHTML = `<p>${tr(
      'Inserisci la password della seconda lezione data dal prof per sbloccare la <b>Parte 2</b> (nuove colture, Fotocamera IA Uccelli e Concime):',
      'Enter the second lecture password from your teacher to unlock <b>Part 2</b> (new crops, Bird AI Camera & Fertilizer):',
    )}</p>`;
  } else if (!spiderDone) {
    introHTML = `<div class="farm-gate-callout">${tr(
      'Prima completa il tuo <b>Ragno Etica IA</b> e personalizza il tuo contadino nel <b>Profilo</b> in alto, poi inserisci la password del prof per entrare ne <b>La mia fattoria</b>!',
      'First complete your <b>AI Ethics Spider</b> & customize your farmer in your <b>Profile</b> above, then enter your teacher\'s password to unlock <b>My Farm</b>!',
    )}</div>`;
  } else {
    introHTML = `<p>${tr(
      'Inserisci la password della lezione data dal prof per sbloccare <b>La mia fattoria</b>:',
      'Enter the lecture password from your teacher to unlock <b>My Farm</b>:',
    )}</p>`;
  }

  const heading = isPart2
    ? tr('La mia fattoria · Parte 2', 'My Farm · Part 2')
    : tr('La mia fattoria', 'My Farm');

  return new Promise((resolve) => {
    const m = $('#modal');
    $('#modal-body').innerHTML =
      '<div class="key-celebrate">' +
        `<div class="key-stage" aria-hidden="true"><div class="key-glow"></div>${BIG_LOCK_SVG}</div>` +
        `<h2>${heading}</h2>` +
        introHTML +
      '</div>' +
      '<form class="code-form" id="code-form">' +
        `<input class="code-input" id="code-input" type="text" placeholder="${tr('CODICE', 'CODE')}" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24">` +
        '<div class="code-err" id="code-err" role="alert"></div>' +
      '</form>';
    const form = $('#code-form');
    const input = $('#code-input');
    const err = $('#code-err');
    const submit = () => {
      const entered = input.value.trim().toUpperCase();
      if (!entered) {
        err.textContent = tr('Scrivi la password della lezione!', 'Type the lecture password!');
        input.focus();
        return;
      }
      if (!IS_DEBUG && !state.profile?.quizDone) {
        err.textContent = tr('Completa prima il questionario Ragno Etica IA nel tuo Profilo!', 'Complete the AI Ethics Spider questionnaire in your Profile first!');
        return;
      }
      if (isPart2) {
        if (farm2Expected && entered === farm2Expected) {
          state.farm.unlocked = true;
          state.farm.part2Unlocked = true;
          save();
          renderMap();
          farmGame.refresh();
          m.hidden = true;
          toast(tr('Parte 2 sbloccata! Nuove colture, IA Uccelli e Concime disponibili!', 'Part 2 unlocked! New crops, Bird AI & Fertilizer available!'), 3200);
          resolve(true);
          return;
        }
        if (farmExpected && entered === farmExpected) {
          err.textContent = tr('Quella è la password della Parte 1! Chiedi al prof il codice della Parte 2.', 'That is the Part 1 password! Ask your teacher for the Part 2 code.');
          input.select();
          input.focus();
          return;
        }
        err.textContent = tr('Codice non valido: chiedi la parola al prof!', 'Wrong code: ask your teacher for the password!');
        input.select();
        input.focus();
        return;
      }

      if (farm2Expected && entered === farm2Expected) {
        state.farm.unlocked = true;
        state.farm.part2Unlocked = true;
        save();
        renderMap();
        farmGame.refresh();
        m.hidden = true;
        toast(tr('La mia fattoria sbloccata!', 'My Farm unlocked!'), 2600);
        resolve(true);
        return;
      }
      if (farmExpected && entered === farmExpected) {
        state.farm.unlocked = true;
        save();
        renderMap();
        farmGame.refresh();
        m.hidden = true;
        toast(tr('La mia fattoria sbloccata!', 'My Farm unlocked!'), 2600);
        resolve(true);
        return;
      }
      err.textContent = tr('Codice non valido: chiedi la parola al prof!', 'Wrong code: ask your teacher for the password!');
      input.select();
      input.focus();
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    const acts = $('#modal-actions');
    acts.innerHTML = '';
    const okBtn = document.createElement('button');
    okBtn.className = 'btn primary';
    okBtn.textContent = tr('Sblocca', 'Unlock');
    okBtn.addEventListener('click', submit);
    acts.appendChild(okBtn);
    if (!isPart2 && !spiderDone) {
      const profBtn = document.createElement('button');
      profBtn.className = 'btn olive';
      profBtn.textContent = tr('Apri Profilo', 'Open Profile');
      profBtn.addEventListener('click', () => {
        m.hidden = true;
        resolve(false);
        openProfile();
      });
      acts.appendChild(profBtn);
    }
    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn';
    cancelBtn.textContent = tr('Non ora', 'Not now');
    cancelBtn.addEventListener('click', () => { m.hidden = true; resolve(false); });
    acts.appendChild(cancelBtn);
    m.hidden = false;
    setTimeout(() => input.focus({ preventScroll: true }), 40);
  });
}

async function askFarmPart2Passcode() {
  if (CONFIG.UNLOCK_WHOLE_GAME) {
    ensureWholeGameUnlocked();
    save();
    farmGame.refresh();
    return true;
  }
  return askFarmPasscode('farm2');
}

// ------------------------------------------------------------ map & live valley overlay
let mapAnimId = 0;
function drawMapValley(now = performance.now()) {
  const c = $('#map-valley');
  if (c) drawValleyOverlay(c, state.valley, now / 1000, isNight());
}
function startMapAnim() {
  stopMapAnim();
  let last = 0;
  const loop = (now) => {
    if ($('#screen-map').hidden) { mapAnimId = 0; return; }
    if (now - last >= 33) {
      last = now;
      drawMapValley(now);
    }
    mapAnimId = requestAnimationFrame(loop);
  };
  drawMapValley();
  mapAnimId = requestAnimationFrame(loop);
}
function stopMapAnim() {
  if (mapAnimId) { cancelAnimationFrame(mapAnimId); mapAnimId = 0; }
}

function showScreen(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  if (id === 'screen-weigh') game.show(); else game.hide();
  if (id === 'screen-sort') sortGame.show(); else sortGame.hide();
  if (id === 'screen-lab') labGame.show(); else labGame.hide();
  if (id === 'screen-herd') herdGame.show(); else herdGame.hide();
  if (id === 'screen-quiz') quizGame.show(); else quizGame.hide();
  if (id === 'screen-flock') flockGame.show(); else flockGame.hide();
  if (id === 'screen-forest') forestGame.show(); else forestGame.hide();
  if (id === 'screen-farm') {
    if (state.farm && !state.farm.seenHelp) state.farm.seenHelp = true;
    farmGame.show();
  } else {
    farmGame.hide();
  }
  if (id === 'screen-map') { renderMap(); startMapAnim(); } else stopMapAnim();
}

function renderMap() {
  const who = guestMode
    ? tr('👤 Ospite (non salvato)', '👤 Guest (not saved)')
    : (state.name ? formatName(state.name) : '');
  const stats = state.farmersServed > 0
    ? tr(
      ` · ${state.farmersServed} agricoltori · media ${fmt1(averageCoins(state))} 🪙`,
      ` · ${state.farmersServed} farmers · avg ${fmt1(averageCoins(state))} 🪙`,
    )
    : '';
  $('#map-player').textContent = who + stats;
  renderCoins(false);
  renderTopbarProfileIcons(state.profile);

  for (const id of Object.keys(STATIONS)) {
    const st = STATIONS[id];
    const open = isStationOpen(id);
    const el = $(st.placeSel);
    const bigLock = $(st.bigLockSel);
    el.classList.toggle('locked', !open);
    el.classList.toggle('buyable', !open);
    $(st.lockSel).innerHTML = '';
    if (bigLock) {
      bigLock.innerHTML = open ? '' : BIG_LOCK_SVG;
      bigLock.classList.remove('key-ready');
    }
    el.setAttribute('aria-label', open ? stTitle(st) : tr('Stazione bloccata: inserisci il codice della lezione', 'Locked station: enter the lecture code'));
  }

  const farmBtn = $('#btn-farm-map');
  if (farmBtn) {
    const farmOpen = isFarmOpen();
    farmBtn.hidden = false;
    farmBtn.classList.toggle('locked', !farmOpen);
    farmBtn.innerHTML = farmOpen
      ? `<span class="map-farm-lbl">${tr('La mia fattoria ➜', 'My Farm ➜')}</span>`
      : `<span class="map-farm-lock-ic" aria-hidden="true">${FARM_BTN_LOCK_SVG}</span><span class="map-farm-lbl">${tr('La mia fattoria', 'My Farm')}</span>`;
    farmBtn.setAttribute(
      'aria-label',
      farmOpen
        ? tr('La mia fattoria', 'My Farm')
        : (!state.profile?.quizDone
          ? tr('La mia fattoria (bloccata: completa prima il Ragno Etica IA nel Profilo)', 'My Farm (locked: complete the AI Ethics Spider in Profile first)')
          : tr('La mia fattoria (bloccata: inserisci la password del prof)', 'My Farm (locked: enter teacher password)')),
    );
  }

  // the valley picture: day or dusk, with the places that are open
  const sortOpen = isStationOpen('sort');
  const labOpen = isStationOpen('lab');
  const night = isNight();
  $('#map-img').src = `assets/map/map-${night ? 'night' : 'day'}-s${sortOpen ? 1 : 0}l${labOpen ? 1 : 0}.png?v=${VERSION}`;
  $('#screen-map').classList.toggle('night', night);
  $('#map-time').innerHTML = svg40(night ? ICON.sun : ICON.moon, 26);
  $('#map-time').setAttribute('aria-label', night ? tr('Passa al giorno', 'Switch to day') : tr('Passa alla notte', 'Switch to night'));
  drawMapValley();
  // when the picture is taller than the screen, start with the places in view (the peaks scroll up)
  const sc = $('#map-scroll');
  if (!sc.dataset.placed && sc.clientHeight) { sc.scrollTop = sc.scrollHeight; sc.dataset.placed = '1'; }
}

// Day from 7 to 19 by the phone's clock, unless the player chose with the sun / moon button.
let mapTime = null;
try { mapTime = localStorage.getItem('fattoria.mapTime'); } catch (e) { /* private mode */ }
function isNight() {
  if (mapTime === 'day') return false;
  if (mapTime === 'night') return true;
  const h = new Date().getHours();
  return h < 7 || h >= 19;
}

async function openStation(id) {
  const st = STATIONS[id];
  if (!st) return;
  if (!isStationOpen(id)) {
    const ok = await askPasscode(id);
    if (!ok) return;
    st.markUnlocked();
    save();
    renderMap();
    toast(tr(`${stTitle(st)} sbloccata!`, `${stTitle(st)} unlocked!`), 2600);
  }
  showScreen(st.screen);
  if (!st.seenHelp()) { await st.help(); st.markSeenHelp(); save(); }
}

async function openFarm() {
  if (CONFIG.UNLOCK_WHOLE_GAME) {
    ensureWholeGameUnlocked();
    if (state.farm && !state.farm.seenHelp) {
      state.farm.seenHelp = true;
      save();
    }
    showScreen('screen-farm');
    return;
  }
  if (!IS_DEBUG && !state.profile?.quizDone) {
    const choice = await modal(
      '<div class="key-celebrate">' +
        `<div class="key-stage" aria-hidden="true"><div class="key-glow"></div>${BIG_LOCK_SVG}</div>` +
        `<h2>${tr('Prima completa il Ragno Etica IA!', 'Complete the AI Ethics Spider First!')}</h2>` +
        `<p>${tr(
          'Per sbloccare e giocare a <b>La mia fattoria</b> devi prima completare il questionario <b>Ragno Etica IA</b> (19 domande) e personalizzare il tuo contadino nel <b>Profilo</b>!',
          'To unlock and play <b>My Farm</b>, you must first complete the <b>AI Ethics Spider</b> questionnaire (19 questions) and customize your farmer in your <b>Profile</b>!',
        )}</p>` +
      '</div>',
      [
        { label: tr('Apri Profilo & Ragno IA ➜', 'Open Profile & AI Spider ➜'), value: 'profile', cls: 'primary' },
        { label: tr('Non ora', 'Not now'), value: 'cancel' },
      ],
    );
    if (choice === 'profile') openProfile();
    return;
  }
  if (!state.farm?.unlocked && !IS_DEBUG) {
    const unlocked = await askFarmPasscode('farm');
    if (!unlocked) return;
  }
  if (state.farm && !state.farm.seenHelp) {
    state.farm.seenHelp = true;
    save();
  }
  showScreen('screen-farm');
}

async function onQuizPlace() {   // Step 1: open from the start
  showScreen('screen-quiz');
  if (!state.quiz.seenHelp) { await showQuizHelp(); state.quiz.seenHelp = true; save(); }
}

const gotIt = () => [{ label: tr('Capito, si parte!', 'Got it, let\'s go!'), value: 'ok', cls: 'primary' }];
function showSortHelp() { return modal(sortHelpHTML(), gotIt()); }
function showLabHelp() { return modal(labGame.helpHTML ? labGame.helpHTML() : labHelpHTML(), gotIt()); }
function showHerdHelp() { return modal(herdGame.helpHTML ? herdGame.helpHTML() : herdHelpHTML(), gotIt()); }
function showQuizHelp() { return modal(quizHelpHTML(), gotIt()); }
function showFlockHelp() { return modal(flockGame.helpHTML ? flockGame.helpHTML() : flockHelpHTML(), gotIt()); }
function showForestHelp() { return modal(forestGame.helpHTML ? forestGame.helpHTML() : forestHelpHTML(), gotIt()); }
function showFarmHelp() { return modal(farmGame.helpHTML ? farmGame.helpHTML() : farmHelpHTML(), gotIt()); }

// ------------------------------------------------------------ help
function showHelp() {
  return modal(
    tr(
      '<h2>⚖️ La stazione di pesatura</h2>' +
      '<p>Gli agricoltori della valle vogliono una regola per prevedere una cosa da un\'altra.</p>' +
      '<ol>' +
      '<li><b>Tocca il camion 🚚.</b> L\'agricoltore porta una cassetta sul nastro. Lo scanner misura ogni pezzo: ogni misura è un dato <em>(data)</em>, un puntino nel grafico. Quando il camion è vuoto, riparte da solo.</li>' +
      '<li><b>Trascina la retta 👆</b> spostando con il dito i due pallini alle sue estremità finché la retta passa vicino ai puntini.</li>' +
      '<li><b>Blocca la retta 🔒.</b> L\'agricoltore la prova sul suo raccolto intero. Più piccolo è l\'errore <em>(error)</em>, più monete ti dà (fino a 10 🪙).</li>' +
      '</ol>' +
      '<p>Attenzione: all\'inizio lo scanner a volte sbaglia. Apri il <b>negozio 🛒</b> in alto per comprare migliorie: scanner più preciso, scarico più veloce e camion più grandi!</p>',
      '<h2>⚖️ The Weighing Station</h2>' +
      '<p>The valley\'s farmers want a rule to predict one measurement from another.</p>' +
      '<ol>' +
      '<li><b>Tap the truck 🚚.</b> The farmer puts a crate on the belt. The scanner measures every item: each measurement is a <em>data point</em> on the chart. When the truck is empty, it drives off.</li>' +
      '<li><b>Drag the line 👆</b> by moving the two handles at its ends until the line runs close to the dots.</li>' +
      '<li><b>Lock the line 🔒.</b> The farmer tests it on the whole harvest. The smaller the <em>error</em>, the more coins you earn (up to 10 🪙).</li>' +
      '</ol>' +
      '<p>Watch out: at first the scanner sometimes makes noisy measurements. Open the <b>shop 🛒</b> at the top to buy upgrades: a more accurate scanner, faster unloader, and bigger trucks!</p>',
    ),
    gotIt(),
  );
}

// ------------------------------------------------------------ shop
const normalOffer = (lv) => (lv < CONFIG.MAX_LEVEL ? { kind: 'level', level: lv + 1, cost: CONFIG.levelCost(lv + 1) } : null);
const SHOP = [
  {
    key: 'scanner', icon: '📡', sprite: 'scanner_4',
    name: (lv) => (isSmartScanner(lv) ? tr('Scanner intelligente', 'Smart Scanner') : 'Scanner'),
    desc: (lv) => (isSmartScanner(lv)
      ? tr(
        'Lo scanner impara da solo la retta migliore dai punti che misura: la retta si sistema mentre arrivano i dati, poi si blocca da sola. Il raccolto intero non lo vede.',
        'The scanner automatically fits the best line to the points it measures and locks itself once unloading finishes. It never sees the full harvest.',
      )
      : tr(
        'Misure con meno rumore e meno valori anomali <em>(outlier)</em>: migliore qualità dei dati <em>(data quality)</em>.',
        'Readings with less noise and fewer outliers: higher data quality.',
      )),
    offer: scannerOffer,
    levelText: (lv) => (isSmartScanner(lv) ? tr('Livello 100', 'Level 100') : tr(`Livello ${lv}/${CONFIG.MAX_LEVEL}`, `Level ${lv}/${CONFIG.MAX_LEVEL}`)),
    effect: (lv) => {
      if (isSmartScanner(lv)) return tr('Trova e blocca la retta da solo', 'Fits and locks the line automatically');
      const p = CONFIG.SCANNER_GLITCH[scannerIndex(lv)];
      const glitch = p > 0
        ? tr(`Sbaglia di grosso circa 1 misura su ${Math.round(1 / p)}`, `Glitches roughly 1 in ${Math.round(1 / p)} readings`)
        : tr('Non sbaglia più di grosso', 'No more outlier glitches');
      return glitch;
    },
  },
  {
    key: 'belt', icon: '🦾', sprite: 'man_carry', name: () => tr('Scarico', 'Unloader'),
    desc: () => tr(
      'Chi scarica il camion: prima aiutanti, poi attrezzi e macchine. Più cassette (o più animali) a ogni viaggio: scarichi più in fretta. Non dà più dati, fa risparmiare tempo.',
      'Who unloads the truck: helpers first, then tools and machines. Carries more crates per trip so unloading is faster (saves time, same data).',
    ),
    offer: normalOffer,
    effect: (lv) => (lv >= CONFIG.UNLOAD_ALL_LEVEL
      ? tr('Robot: svuota tutto il camion in un colpo', 'Robot: unloads the whole truck in one tap')
      : tr(
        `${UNLOADER_NAMES[lv]}: ${CONFIG.BELT_BOXES[lv]} ${CONFIG.BELT_BOXES[lv] === 1 ? 'cassetta' : 'cassette'} per viaggio`,
        `${UNLOADER_NAMES_EN[lv]}: ${CONFIG.BELT_BOXES[lv]} ${CONFIG.BELT_BOXES[lv] === 1 ? 'crate' : 'crates'} per trip`,
      )),
  },
  {
    key: 'truck', icon: '🚚', sprite: 'veh_1', name: () => tr('Camion', 'Truck'),
    desc: () => tr(
      'Un mezzo più grande porta più cassette: più dati <em>(data)</em> per ogni agricoltore.',
      'A bigger vehicle brings more crates: more training data from every farmer.',
    ),
    offer: normalOffer,
    effect: (lv) => tr(
      `${VEHICLE_NAMES[lv]}: ${CONFIG.TRUCK_CRATES[lv]} cassette = ${CONFIG.TRUCK_CRATES[lv] * CONFIG.UNITS_PER_BOX} dati`,
      `${VEHICLE_NAMES_EN[lv]}: ${CONFIG.TRUCK_CRATES[lv]} crates = ${CONFIG.TRUCK_CRATES[lv] * CONFIG.UNITS_PER_BOX} data points`,
    ),
  },
];

const shopStationName = (k) => (k === 'map'
  ? tr('La mia valle', 'My Valley')
  : k === 'weigh' ? tr('La pesatura', 'Weighing') : tr('Lo smistamento', 'Sorting'));

function openShop(onClose, tab = 'valley', activeStation = 'map') {
  const tabs = [['valley', tr('La mia valle', 'My Valley')]];
  if (isStationOpen('weigh') || activeStation === 'weigh') tabs.push(['weigh', tr('Pesatura', 'Weighing')]);
  if (isStationOpen('sort') || activeStation === 'sort') tabs.push(['sort', tr('Smistamento', 'Sorting')]);
  let current = tabs.some((t) => t[0] === tab) ? tab : tabs[0][0];
  const title = () => (current === 'weigh' ? tr('🛒 Negozio', '🛒 Shop') : current === 'valley' ? tr('La mia valle', 'My Valley') : tr('Negozio', 'Shop'));
  const goToStation = (id) => {
    closeSheet();
    openStation(id);
  };
  openSheet(title(), (body) => {
    const canBuyHere = () => (current === 'valley' ? activeStation === 'map' : activeStation === current);
    const buy = (cost, apply) => {
      if (!canBuyHere() || state.coins < cost) return false;
      state.coins -= cost;
      apply();
      save();
      renderCoins(false);
      return true;
    };
    const renderLockBanner = () => {
      if (canBuyHere()) return;
      const targetName = current === 'valley' ? tr('La mia valle', 'My Valley') : shopStationName(current);
      const hereName = shopStationName(activeStation);
      const bar = document.createElement('div');
      bar.className = 'shop-lock-bar';
      if (current === 'valley') {
        bar.innerHTML = `<span>${tr(`Sei in <b>${hereName}</b>: puoi comprare gli oggetti di <b>La mia valle</b> solo dalla Mappa.`, `You are in <b>${hereName}</b>: you can only buy <b>My Valley</b> items from the Map.`)}</span>`;
      } else if (activeStation === 'map') {
        bar.innerHTML = `<span>${tr(`Per comprare gli oggetti di <b>${targetName}</b>, entra prima nella stazione.`, `To buy upgrades for <b>${targetName}</b>, open that station first.`)}</span>` +
          `<button class="btn primary" id="shop-go-station">${tr(`Apri ${targetName}`, `Open ${targetName}`)}</button>`;
        bar.querySelector('#shop-go-station').addEventListener('click', () => goToStation(current));
      } else {
        bar.innerHTML = `<span>${tr(`Sei in <b>${hereName}</b>: puoi comprare gli oggetti di <b>${targetName}</b> solo dentro ${targetName}.`, `You are in <b>${hereName}</b>: you can only buy <b>${targetName}</b> upgrades inside ${targetName}.`)}</span>`;
      }
      body.appendChild(bar);
    };
    const draw = (keepScroll = false) => {
      const prevScroll = keepScroll ? body.scrollTop : 0;
      body.innerHTML = '';
      if (tabs.length > 1) {
        body.innerHTML =
          `<div class="tabs${tabs.length > 2 ? ' three' : ''}" role="tablist">` +
          tabs.map(([k, label]) => `<button class="btn" role="tab" data-tab="${k}" aria-selected="${current === k}">${label}</button>`).join('') +
          '</div>';
        body.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => {
          current = b.dataset.tab;
          $('#sheet-title').textContent = title();
          draw(false);
        }));
      }
      renderLockBanner();
      const buyable = canBuyHere();
      const targetName = current === 'valley' ? tr('La mia valle', 'My Valley') : shopStationName(current);
      const locale = isEn() ? 'en-US' : 'it-IT';
      if (current === 'valley') {
        const owned = new Set(state.valley);
        body.insertAdjacentHTML('beforeend',
          `<p class="sheet-note">${tr('Hai', 'You have')} <b>${state.coins}</b> ${svg40(ICON.coin, 14, 'coin-ic')} · ` +
          `<b>${owned.size}/${VALLEY_ITEMS.length}</b> ${tr('elementi nella tua valle. Arricchisci la mappa con animali, droni, macchine agricole e sogni futuristici!', 'items in your valley. Decorate the map with animals, drones, farm tech, and futuristic dreams!')}</p>`);
        for (const rawIt of VALLEY_ITEMS) {
          const it = valleyInfo(rawIt);
          const has = owned.has(it.id);
          const box = document.createElement('div');
          box.className = 'shop-item';
          box.innerHTML =
            '<div class="valley-card-top">' +
              `<canvas class="valley-preview" data-vid="${it.id}" width="44" height="30" aria-hidden="true"></canvas>` +
              '<div class="valley-meta">' +
                `<span class="valley-tier t-${rawIt.tier}">${it.tier}</span>` +
                `<div class="shop-name">${it.name}</div>` +
              '</div>' +
            '</div>' +
            `<div class="shop-desc">${it.desc}</div>`;
          const btn = document.createElement('button');
          btn.className = 'btn primary';
          const reqSt = rawIt.requiresStation;
          const milestoneOpen = !reqSt || stationCompleted(reqSt) || sheetApp.unlockAllLevels();
          if (has) {
            btn.textContent = tr('Nella tua valle', 'In your valley');
            btn.disabled = true;
          } else if (!milestoneOpen) {
            btn.textContent = tr(`🔒 Completa ${stationDisplayName(reqSt)}`, `🔒 Complete ${stationDisplayName(reqSt)}`);
            btn.disabled = true;
          } else if (!buyable) {
            btn.textContent = tr('Compra sulla Mappa', 'Buy on the Map');
            btn.disabled = true;
          } else {
            btn.innerHTML = `${tr('Compra', 'Buy')} · ${it.cost.toLocaleString(locale)} ${svg40(ICON.coin, 14, 'coin-ic')}`;
            btn.disabled = state.coins < it.cost;
            btn.addEventListener('click', () => {
              if (!buy(it.cost, () => {
                if (!state.valley.includes(it.id)) state.valley.push(it.id);
              })) return;
              drawMapValley();
              draw(true);
              toast(tr(`${it.name} aggiunto alla tua valle!`, `${VALLEY_EN[it.id]?.name || it.name} added to your valley!`), 2200);
            });
          }
          box.appendChild(btn);
          body.appendChild(box);
        }
        const t0 = performance.now() / 1000;
        for (const c of body.querySelectorAll('canvas.valley-preview')) drawValleyPreview(c, c.dataset.vid, t0);
        if (keepScroll) body.scrollTop = prevScroll;
        return;
      }
      if (current === 'sort') {
        renderSortShop(body, { state, buy, redraw: () => draw(true) });
        if (!buyable) {
          const ownedTxt = tr('Comprato', 'Owned');
          body.querySelectorAll('.shop-item .btn').forEach((btn) => {
            if (btn.textContent.trim() !== ownedTxt) {
              btn.disabled = true;
              btn.textContent = tr(`Compra in ${targetName}`, `Buy in ${targetName}`);
            }
          });
        }
        if (keepScroll) body.scrollTop = prevScroll;
        return;
      }
      body.insertAdjacentHTML('beforeend',
        `<p class="sheet-note">${tr(`Hai <b>${state.coins} 🪙</b>. Il livello <i>n</i> costa <i>n</i> monete. Scanner e scarico valgono subito; il mezzo nuovo arriva con il prossimo agricoltore.`, `You have <b>${state.coins} 🪙</b>. Level <i>n</i> costs <i>n</i> coins. Scanner & unloader apply right away; a bigger truck arrives with the next farmer.`)}</p>`);
      for (const it of SHOP) {
        const lv = state.levels[it.key] || 0;
        const offer = it.offer(lv);
        const secret = offer && offer.kind === 'secret';
        const box = document.createElement('div');
        box.className = 'shop-item';
        const pips = Array.from({ length: CONFIG.MAX_LEVEL }, (_, i) => `<span class="pip ${i < lv ? 'on' : ''}"></span>`).join('');
        const next = !offer ? '' : secret ? tr(' → <b>Una sorpresa… 🎁</b>', ' → <b>A surprise… 🎁</b>') : ` → <b>${it.effect(offer.level)}</b>`;
        const levelText = it.levelText ? it.levelText(lv) : tr(`Livello ${lv}/${CONFIG.MAX_LEVEL}`, `Level ${lv}/${CONFIG.MAX_LEVEL}`);
        box.innerHTML =
          `<div class="shop-top"><span class="shop-icon">${shopIcon(it)}</span><div><div class="shop-name">${it.name(lv)}</div>` +
          `<div>${levelText}${secret ? tr(' · <b>Livello ???</b>', ' · <b>Level ???</b>') : ''}</div></div></div>` +
          `<div class="pips">${pips}</div>` +
          `<div class="preview-row"><canvas class="preview" data-key="${it.key}" data-lv="${lv}" aria-hidden="true"></canvas>` +
          (!offer ? '' : `<span class="preview-arrow">➜</span><canvas class="preview" data-key="${it.key}" data-lv="${secret ? 'secret' : offer.level}" aria-hidden="true"></canvas>`) +
          '</div>' +
          `<div class="shop-desc">${it.desc(lv)}</div>` +
          `<div class="shop-effect">${it.effect(lv)}${next}</div>`;
        const btn = document.createElement('button');
        btn.className = 'btn primary';
        if (!offer) {
          btn.textContent = isSmartScanner(lv) && it.key === 'scanner'
            ? tr('Livello massimo (100) ✔', 'Max level (100) ✔')
            : tr('Livello massimo ✔', 'Max level ✔');
          btn.disabled = true;
        } else if (!buyable) {
          btn.textContent = tr(`Compra in ${targetName}`, `Buy in ${targetName}`);
          btn.disabled = true;
        } else {
          btn.textContent = secret
            ? tr(`Compra ??? · ${offer.cost} 🪙`, `Buy ??? · ${offer.cost} 🪙`)
            : tr(`Compra livello ${offer.level} · ${offer.cost} 🪙`, `Buy level ${offer.level} · ${offer.cost} 🪙`);
          btn.disabled = state.coins < offer.cost;
          btn.addEventListener('click', () => {
            if (!canBuyHere()) return;
            const o2 = it.offer(state.levels[it.key] || 0);
            if (!o2 || state.coins < o2.cost) return;
            state.coins -= o2.cost;
            state.levels[it.key] = o2.level;
            save();
            renderCoins(false);
            draw(true);
          });
        }
        box.appendChild(btn);
        body.appendChild(box);
      }
      if (keepScroll) body.scrollTop = prevScroll;
    };
    draw(false);
    const tick = (now) => {
      if ($('#sheet').hidden) return;
      const t = now / 1000;
      for (const c of body.querySelectorAll('canvas.preview')) drawPreview(c, c.dataset.key, c.dataset.lv === 'secret' ? 'secret' : Number(c.dataset.lv), now);
      for (const c of body.querySelectorAll('canvas.valley-preview')) drawValleyPreview(c, c.dataset.vid, t);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, onClose);
}

// ------------------------------------------------------------ leaderboard
function openBoard() {
  openSheet(tr('🏆 Classifica', '🏆 Ranking'), (body) => {
    const draw = async () => {
      const locale = isEn() ? 'en-US' : 'it-IT';
      body.innerHTML =
        '<div class="board-head-row">' +
          `<p class="sheet-note">${tr('Ordinata per monete guadagnate in tutto (spendere nella valle non fa scendere!). Accanto a ogni nome vedi il saldo attuale e gli oggetti della valle.', 'Ranked by total coins earned (spending in My Valley never lowers your rank!). Next to each name are current wallet coins and valley items.')}</p>` +
          `<button class="btn board-refresh" id="board-refresh" type="button">${tr('Aggiorna', 'Refresh')}</button>` +
        '</div>' +
        `<div id="board-content">${tr('Caricamento…', 'Loading…')}</div>`;
      body.querySelector('#board-refresh').addEventListener('click', () => draw());
      await pushScore(true);
      let res;
      try {
        res = await fetchRanking(nameKeyFromName(state.name));
      } catch (e) {
        res = { online: false, note: tr('Classifica non raggiungibile', 'Ranking unreachable'), rows: [] };
      }
      const box = body.querySelector('#board-content');
      if (!box) return;
      let html = res.note ? `<div class="banner">📡 ${res.note}</div>` : '';
      if (!res.rows.length) {
        html += `<p class="sheet-note">${tr('Nessun giocatore ancora in classifica. Gioca la prima stazione!', 'No players on the ranking yet. Play the first station!')}</p>`;
      } else {
        html += '<ol class="board">' + res.rows.map((r, i) => {
          const rankCls = i === 0 ? ' r1' : i === 1 ? ' r2' : i === 2 ? ' r3' : '';
          const vIcons = r.valley.length
            ? '<div class="board-vlist">' + r.valley.map((vid) => {
              const info = VALLEY_BY_ID[vid] ? valleyInfo(VALLEY_BY_ID[vid]) : null;
              const lbl = info ? info.name : vid;
              return `<canvas class="board-vic" data-vid="${vid}" width="44" height="30" title="${lbl}" aria-label="${lbl}"></canvas>`;
            }).join('') + '</div>'
            : '';
          return `<li class="board-row${r.isMe ? ' me' : ''}">` +
            '<div class="board-main">' +
              `<span class="rank${rankCls}">${i + 1}</span>` +
              `<canvas class="board-face" data-bface="${i}" width="28" height="28" aria-hidden="true"></canvas>` +
              `<span class="who">${r.nameLabel}${r.isMe ? ` <span class="me-pill">${tr('Tu', 'You')}</span>` : ''}</span>` +
              `<span class="val">${r.coins.toLocaleString(locale)} ${svg40(ICON.coin, 15, 'coin-ic')}</span>` +
            '</div>' +
            vIcons +
          '</li>';
        }).join('') + '</ol>';
      }
      box.innerHTML = html;
      for (const c of box.querySelectorAll('canvas.board-face')) {
        const row = res.rows[Number(c.dataset.bface)];
        drawFarmerAvatarCanvas(c, row && row.isMe ? state.profile : row?.avatar);
      }
      for (const c of box.querySelectorAll('canvas.board-vic')) {
        drawValleyPreview(c, c.dataset.vid, 0.35);
      }
    };
    draw();
  });
}

async function relinkAccountFromProfile() {
  closeSheet();
  if (!guestMode && state.name && !state.accountSynced) {
    const list = await fetchRegisteredNames().catch(() => []);
    const myKey = nameKeyFromName(state.name);
    const taken = Boolean(myKey && list.some((x) => x.nameKey === myKey));
    const ok = taken
      ? await openAccountModal(true, 'login', { prefillLoginName: formatName(state.name), preserveProgress: true })
      : await openRelinkPinModal(true);
    if (ok) {
      ensureWholeGameUnlocked();
      await pushScore(true);
      renderCoins(false);
      renderTopbarProfileIcons(state.profile);
      if (!$('#screen-map').hidden) renderMap();
      openProfile();
      if (!$('#screen-farm').hidden) farmGame.show();
    }
    return;
  }
  const ok = await openAccountModal(true, state.name ? 'login' : 'new', {
    prefillLoginName: state.name ? formatName(state.name) : '',
    preserveProgress: true,
  });
  if (ok) {
    ensureWholeGameUnlocked();
    await pushScore(true);
    renderCoins(false);
    renderTopbarProfileIcons(state.profile);
    if (!$('#screen-map').hidden) renderMap();
    openProfile();
    if (!$('#screen-farm').hidden) farmGame.show();
  }
}

function openProfile(opts = {}) {
  const initialTab = (opts && typeof opts.tab === 'string') ? opts.tab : null;
  openProfileSheet({
    openSheet,
    getState: () => state,
    save,
    renderCoins,
    toast,
    drawTinyFarmerPreview: drawTinyFarmerPreviewCanvas,
    isGuest: () => guestMode,
    formatAccountName: (nm) => (nm ? formatName(nm) : ''),
    syncNow: () => pushScore(true),
    onRelinkAccount: () => relinkAccountFromProfile(),
    onAppearanceChanged: ({ skipPush = false } = {}) => {
      farmGame.refresh();
      if (!skipPush) pushScore(true);
    },
    initialTab,
  });
}

// ------------------------------------------------------------ settings
function openSettings() {
  openSheet(tr('⚙️ Impostazioni', '⚙️ Settings'), (body) => {
    const drawSettings = () => {
      $('#sheet-title').textContent = tr('⚙️ Impostazioni', '⚙️ Settings');
      const lang = getLang();
      const tipsOn = state.farmTips !== false;
      const activeAcc = guestMode
        ? tr('👤 Ospite (progressi non salvati)', '👤 Guest (progress not saved)')
        : (state.name ? formatName(state.name) : '—');
      const guestBtnHTML = IS_DEBUG && !guestMode
        ? `<button class="btn guest-btn" id="set-guest">${tr('👤 Gioca come ospite (non salvato)', '👤 Play as guest (not saved)')}</button>`
        : '';
      const deviceNote = guestMode
        ? tr(
          'Sei in modalità ospite: puoi provare tutte le stazioni senza account, ma i progressi non vengono salvati né inviati alla classifica.',
          'You are in guest mode: you can try every station without an account, and your progress will not be saved or sent to the ranking.',
        )
        : tr(
          'Questo dispositivo ricorda automaticamente il tuo account. Su un altro telefono puoi accedere usando il tuo nome animale e la tua password di 4 cifre. Niente nome vero, niente email.',
          'This device remembers your account automatically. On another device you can sign in using your player name and 4-digit passcode. No real name or email needed.',
        );
      const farmTipsRowHTML = isFarmOpen()
        ? '<div class="settings-row">' +
            `<div>${tr('<b>Consigli del contadino</b> (suggerimenti in basso nella fattoria):', '<b>Farmer hints</b> (upgrade tips at the bottom of My Farm):')}</div>` +
            '<div class="lang-btns" role="group" aria-label="Farmer hints">' +
              `<button type="button" class="btn lang-btn" data-farmtips="on" aria-pressed="${tipsOn}">${tr('Attivi', 'On')}</button>` +
              `<button type="button" class="btn lang-btn" data-farmtips="off" aria-pressed="${!tipsOn}">${tr('Disattivati', 'Off')}</button>` +
            '</div>' +
          '</div>'
        : '';
      body.innerHTML =
        '<div class="lang-row">' +
          `<div class="lang-label">${tr('Lingua / Language', 'Language / Lingua')}</div>` +
          '<div class="lang-btns" role="group" aria-label="Language">' +
            `<button type="button" class="btn lang-btn" data-lang="it" aria-pressed="${lang === 'it'}">${FLAG_IT_SVG}<span>Italiano</span></button>` +
            `<button type="button" class="btn lang-btn" data-lang="en" aria-pressed="${lang === 'en'}">${FLAG_EN_SVG}<span>English</span></button>` +
          '</div>' +
        '</div>' +
        farmTipsRowHTML +
        `<div class="settings-row">${tr('Account attivo su questo dispositivo:', 'Active account on this device:')}<br><b>${activeAcc}</b>` +
        '<div class="acc-set-btns">' +
          `<button class="btn" id="set-switch">${tr('Accedi con un altro account', 'Sign in to another account')}</button>` +
          `<button class="btn olive" id="set-new-acc">${tr('Crea nuovo account', 'Create new account')}</button>` +
          guestBtnHTML +
        '</div></div>' +
        '<div class="settings-row">' +
          `<div>${tr('Hai un <b>codice lezione</b> del prof? Inseriscilo qui:', 'Have a teacher <b>lecture code</b>? Enter it here:')}</div>` +
          '<div class="set-code-row">' +
            `<input class="acc-input" id="set-code-in" type="text" placeholder="${tr('CODICE', 'CODE')}" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24">` +
            `<button class="btn olive" type="button" id="set-code-btn">${tr('Sblocca', 'Unlock')}</button>` +
          '</div>' +
          '<div class="code-err" id="set-code-err"></div>' +
        '</div>' +
        `<div class="settings-row">${deviceNote}</div>` +
        '<div class="settings-row collab-row">' +
          `<div class="collab-text">${tr(
            'Questo progetto è stato realizzato in collaborazione tra <b>Agroscope</b> e <b>NeurIPS Foundation</b>.',
            'This project was created as a collaboration between <b>Agroscope</b> and the <b>NeurIPS Foundation</b>.',
          )}</div>` +
          '<div class="collab-logos">' +
            `<img class="collab-logo collab-agroscope" src="assets/ui/agroscope-logo.png?v=${VERSION}" alt="Agroscope">` +
            `<img class="collab-logo collab-neurips" src="assets/ui/neurips-logo.svg?v=${VERSION}" alt="NeurIPS Foundation">` +
          '</div>' +
        '</div>' +
        `<div class="settings-row">${tr('Ricomincia da zero con questo account: monete, migliorie, chiavi, decorazioni della valle e agricoltori serviti tornano a 0.', 'Start over from scratch with this account: coins, upgrades, keys, valley items, and farmers served reset to 0.')}` +
        `<button class="btn danger" id="set-reset">${tr('Ricomincia', 'Reset progress')}</button></div>`;

      body.querySelectorAll('[data-lang]').forEach((b) => {
        b.addEventListener('click', () => {
          setLang(b.dataset.lang);
          drawSettings();
        });
      });
      body.querySelectorAll('[data-farmtips]').forEach((b) => {
        b.addEventListener('click', () => {
          state.farmTips = b.dataset.farmtips === 'on';
          save();
          farmGame.refresh();
          drawSettings();
        });
      });
      const submitSetCode = () => {
        const inp = body.querySelector('#set-code-in');
        const errEl = body.querySelector('#set-code-err');
        const rawVal = inp?.value;
        const unlockedId = redeemAnyLectureCode(rawVal);
        if (!unlockedId) {
          if (errEl) {
            const entered = String(rawVal || '').trim().toUpperCase();
            const farmExp = String(CONFIG.LECTURE_CODES.farm || '').trim().toUpperCase();
            const farm2Exp = String(CONFIG.LECTURE_CODES.farm2 || '').trim().toUpperCase();
            const isFarmCode = entered && (entered === farmExp || entered === farm2Exp);
            errEl.textContent = (isFarmCode && !IS_DEBUG && !CONFIG.UNLOCK_WHOLE_GAME && !state.profile?.quizDone)
              ? tr('Completa prima il questionario Ragno Etica IA nel tuo Profilo!', 'Complete the AI Ethics Spider questionnaire in your Profile first!')
              : tr('Codice non valido!', 'Invalid code!');
          }
          return;
        }
        closeSheet();
        if (unlockedId === 'farm') {
          toast(tr('La mia fattoria sbloccata!', 'My Farm unlocked!'), 2600);
          openFarm();
        } else if (unlockedId === 'farm2') {
          toast(tr('Parte 2 sbloccata! Nuove colture, IA Uccelli e Concime disponibili!', 'Part 2 unlocked! New crops, Bird AI & Fertilizer available!'), 3200);
          openFarm();
        } else {
          toast(tr(`${stationDisplayName(unlockedId)} sbloccata!`, `${stationDisplayName(unlockedId)} unlocked!`), 2600);
          openStation(unlockedId);
        }
      };
      body.querySelector('#set-code-btn')?.addEventListener('click', submitSetCode);
      body.querySelector('#set-code-in')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); submitSetCode(); }
      });
      body.querySelector('#set-switch').addEventListener('click', async () => {
        closeSheet();
        const ok = await openAccountModal(true, 'login');
        if (ok) {
          ensureWholeGameUnlocked();
          renderMap();
          renderCoins(false);
          renderTopbarProfileIcons(state.profile);
          showScreen('screen-farm');
        }
      });
      body.querySelector('#set-new-acc').addEventListener('click', async () => {
        closeSheet();
        const ok = await openAccountModal(true, 'new');
        if (ok) {
          ensureWholeGameUnlocked();
          renderMap();
          renderCoins(false);
          renderTopbarProfileIcons(state.profile);
          showScreen('screen-farm');
        }
      });
      body.querySelector('#set-guest')?.addEventListener('click', () => {
        enterGuestMode();
        ensureWholeGameUnlocked();
        closeSheet();
        renderMap();
        renderTopbarProfileIcons(state.profile);
        showScreen('screen-farm');
      });
      body.querySelector('#set-reset').addEventListener('click', async () => {
        const ok = await modal(
          `<h2>${tr('Ricominciare?', 'Start over?')}</h2><p>${tr('Perdi tutte le monete, le chiavi, le decorazioni, la fattoria e le migliorie. Il tuo account resta lo stesso.', 'You will lose all coins, keys, decorations, your farm, and upgrades. Your account stays the same.')}</p>`,
          [
            { label: tr('Sì, ricomincia', 'Yes, reset'), value: true, cls: 'primary' },
            { label: tr('No, annulla', 'No, cancel'), value: false },
          ],
        );
        if (!ok) return;
        const wasOnMap = !$('#screen-map').hidden;
        pendingKeys.length = 0;
        if (guestMode) {
          enterGuestMode(true);
          ensureWholeGameUnlocked();
        } else {
          const keep = {
            playerId: state.playerId, name: state.name, accountSynced: state.accountSynced,
            adminRev: state.adminRev, lineMode: 'drag', lineModeSet: false, testMode: IS_DEBUG,
          };
          clearState();
          state = { ...defaultState(), ...keep };
          ensureWholeGameUnlocked();
          save();
          pushScore(true);
          resetAllGames();
        }
        closeSheet();
        renderCoins(false);
        renderTopbarProfileIcons(state.profile);
        renderMap();
        if (wasOnMap) {
          showScreen('screen-map');
        } else {
          showScreen('screen-farm');
        }
        toast(tr('Si ricomincia! 🌱', 'Fresh start! 🌱'));
      });
    };
    drawSettings();
  });
}

// ------------------------------------------------------------ wiring
$('#place-weigh').addEventListener('click', () => openStation('weigh'));
$('#place-sort').addEventListener('click', () => openStation('sort'));
$('#s-back').addEventListener('click', () => showScreen('screen-map'));
$('#s-shop').addEventListener('click', () => openShop(() => sortGame.refresh(), 'sort', 'sort'));
$('#s-help').addEventListener('click', showSortHelp);
$('#s-back').innerHTML = svg40(ICON.map, 26);
$('#s-help').innerHTML = svg40(ICON.help, 26);
$('#s-shop').innerHTML = svg40(ICON.shop, 26);
$('#screen-sort .coin-ic-slot').innerHTML = svg40(ICON.coin, 18, 'coin-ic');
$('#screen-sort .s-levels-ic').innerHTML = svg40(ICON.levels, 20);
$('#place-lab').addEventListener('click', () => openStation('lab'));
$('#place-barn').addEventListener('click', () => openStation('herd'));
$('#place-quiz').addEventListener('click', onQuizPlace);
$('#place-flock').addEventListener('click', () => openStation('flock'));
$('#place-forest').addEventListener('click', () => openStation('forest'));
$('#btn-farm-map').addEventListener('click', () => openFarm());
$('#fm-back').addEventListener('click', () => showScreen('screen-map'));
$('#fm-help').addEventListener('click', showFarmHelp);
$('#fm-shop').addEventListener('click', () => farmGame.openShop());
$('#fm-profile').addEventListener('click', () => openProfile());
$('#fm-back').innerHTML = svg40(ICON.map, 26);
$('#fm-help').innerHTML = svg40(ICON.help, 26);
$('#fm-shop').innerHTML = svg40(ICON.shop, 26);
$('#screen-farm .coin-ic-slot').innerHTML = svg40(ICON.coin, 18, 'coin-ic');
for (const [k, help] of [['l', showLabHelp], ['h', showHerdHelp], ['q', showQuizHelp], ['fl', showFlockHelp], ['f', showForestHelp]]) {
  $(`#${k}-back`).addEventListener('click', () => showScreen('screen-map'));
  $(`#${k}-help`).addEventListener('click', help);
  $(`#${k}-back`).innerHTML = svg40(ICON.map, 26);
  $(`#${k}-help`).innerHTML = svg40(ICON.help, 26);
}
for (const id of ['#screen-lab', '#screen-herd', '#screen-quiz', '#screen-flock', '#screen-forest']) {
  $(`${id} .coin-ic-slot`).innerHTML = svg40(ICON.coin, 18, 'coin-ic');
  $(`${id} .g-levels-ic`).innerHTML = svg40(ICON.levels, 20);
  const r = $(`${id} .g-restart`);
  if (r) r.innerHTML = svg40(ICON.restart, 24);
}
$('#map-time').addEventListener('click', () => {
  mapTime = isNight() ? 'day' : 'night';
  try { localStorage.setItem('fattoria.mapTime', mapTime); } catch (e) { /* private mode */ }
  renderMap();
});
$('#btn-shop').innerHTML = svg40(ICON.shop, 26);
$('#btn-board').innerHTML = svg40(ICON.trophy, 26);
renderTopbarProfileIcons(state.profile);
for (const id of ['#btn-settings', '#w-settings', '#s-settings', '#l-settings', '#h-settings', '#q-settings', '#fl-settings', '#f-settings', '#fm-settings']) {
  $(id).innerHTML = svg40(ICON.cog, 26);
  if (id !== '#btn-settings') $(id).addEventListener('click', openSettings);
}
$('#w-back').innerHTML = svg40(ICON.map, 26);
$('#w-help').innerHTML = svg40(ICON.help, 26);
$('#w-shop').innerHTML = svg40(ICON.shop, 26);
for (const id of ['#screen-map', '#screen-weigh']) $(`${id} .coin-ic-slot`).innerHTML = svg40(ICON.coin, 18, 'coin-ic');
$('#btn-shop').addEventListener('click', () => openShop(() => renderMap(), 'valley', 'map'));
$('#btn-board').addEventListener('click', openBoard);
$('#btn-profile').addEventListener('click', () => openProfile());
$('#btn-settings').addEventListener('click', openSettings);
$('#w-back').addEventListener('click', () => showScreen('screen-map'));
$('#w-shop').addEventListener('click', () => openShop(null, 'weigh', 'weigh'));
$('#w-help').addEventListener('click', showHelp);

// Flush any pending cloud sync immediately when the student backgrounds the tab or locks their phone.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') pushScore(true);
});
window.addEventListener('pagehide', () => { pushScore(true); });

// Refresh active game screens whenever language changes in Settings.
onLangChange(() => {
  renderMap();
  renderTopbarProfileIcons(state.profile);
  if (!$('#screen-weigh').hidden && game.refresh) game.refresh();
  sortGame.refresh();
  labGame.refresh();
  herdGame.refresh();
  if (quizGame.refresh) quizGame.refresh();
  flockGame.refresh();
  forestGame.refresh();
  farmGame.refresh();
});

// Canvases drawn before the font arrived: draw them again once it has.
if (document.fonts) document.fonts.ready.then(() => { sortGame.refresh(); labGame.refresh(); herdGame.refresh(); flockGame.refresh(); forestGame.refresh(); farmGame.refresh(); });

// Block double-tap and pinch-zoom gestures on iOS Safari / mobile browsers.
for (const ev of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) {
  document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
}
document.addEventListener('touchmove', (e) => {
  if (e.touches && e.touches.length > 1) e.preventDefault();
}, { passive: false });

if (IS_DEBUG) {
  state.testMode = true;
  window.fattoriaDebug = {
    game, sortGame, labGame, herdGame, quizGame, flockGame, forestGame, farmGame,
    getState: () => state, save, renderMap, openStation, openFarm, openProfile, pushScore, testKeyModal: (id = 'weigh') => celebrateKey(id),
    setLang, getLang, isGuest: () => guestMode, enterGuestMode,
  };
  installDebugButton({ getState: () => state, save, renderCoins: (a) => { renderCoins(a); sortGame.refresh(); labGame.refresh(); herdGame.refresh(); flockGame.refresh(); forestGame.refresh(); farmGame.refresh(); } });
} else if (state.testMode) {
  state.testMode = false;
  saveState(state);
}

async function boot() {
  const needsAuthFlow = !IS_GUEST_PARAM && (!state.name || !state.accountSynced);
  const needsGuestLangModal = IS_GUEST_PARAM && !hasSavedLang();
  bootModalPending = needsAuthFlow || needsGuestLangModal;
  try {
    ensureWholeGameUnlocked();
    applyStaticDOM();
    renderCoins(false);
    renderTopbarProfileIcons(state.profile);
    checkKeyUnlocks(true);
    if (IS_GUEST_PARAM) {
      if (needsGuestLangModal) {
        showScreen('screen-farm');
        await openLanguagePicker();
      }
      bootModalPending = false;
      enterGuestMode();
      ensureWholeGameUnlocked();
      renderMap();
      showScreen('screen-farm');
      return;
    }
    showScreen('screen-farm');
    if (needsAuthFlow) {
      if (!hasSavedLang()) {
        await openLanguagePicker();
      }
      if (state.name && !state.accountSynced) {
        const list = await fetchRegisteredNames().catch(() => []);
        const myKey = nameKeyFromName(state.name);
        const taken = Boolean(myKey && list.some((x) => x.nameKey === myKey));
        const hasLocalProgress = Boolean(
          state.profile?.quizDone
          || (state.profile?.answeredIds?.length || 0) > 0
          || state.farmersServed > 0
          || state.totalEarned > 0
          || (state.quiz?.passed?.length || 0) > 0,
        );
        if (taken) {
          await openAccountModal(false, 'login', { prefillLoginName: formatName(state.name), preserveProgress: true });
        } else if (hasLocalProgress) {
          await openRelinkPinModal(false);
        } else {
          await openAccountModal(false, 'new');
        }
      } else {
        await openAccountModal(false, 'new');
      }
      bootModalPending = false;
      ensureWholeGameUnlocked();
      renderMap();
      showScreen('screen-farm');
    } else {
      renderMap();
    }
  } finally {
    bootModalPending = false;
  }
  if (!guestMode && state.name && state.accountSynced) {
    saveState(state);
    pushScore(true);
  }
}
boot();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // When a new version takes over (after a push), reload once so the whole new set of files runs.
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}
