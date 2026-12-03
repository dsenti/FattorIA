// App shell: map, shop, leaderboard, settings, account modal, day summary.
import { CONFIG } from './config.js';
import { loadState, saveState, clearState, defaultState, sanitize, averageCoins } from './storage.js';
import { nameChoices, formatName } from './names.js';
import {
  registerAccount, loginAccount, syncAccount, fetchRanking, fetchRegisteredNames,
  nameKeyFromName, normalizeNameKey, isValidPin,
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
import { OrchardGame, helpHTML as labHelpHTML } from './orchard/game.js';
import { ORCHARD_LEVELS } from './orchard/levels.js';
import { HerdGame, helpHTML as herdHelpHTML } from './herd/game.js';
import { HERD_OPTIONS, HERD_OPTION_IDS } from './herd/levels.js';
import { QuizGame, helpHTML as quizHelpHTML } from './quiz/game.js';
import { ROUNDS as QUIZ_ROUNDS } from './quiz/cards.js';
import { FlockGame, flockComplete, helpHTML as flockHelpHTML } from './forest/flock.js';
import { ForestGame, helpHTML as forestHelpHTML } from './forest/game.js';
import { VALLEY_ITEMS, drawValleyPreview, drawValleyOverlay } from './valley.js';
import { installDebugButton } from './debug.js'; // TODO(Dominik): remove before the course

const VALLEY_BY_ID = Object.fromEntries(VALLEY_ITEMS.map((it) => [it.id, it]));

let state = loadState();
const $ = (sel) => document.querySelector(sel);
const fmt1 = (v) => v.toFixed(1).replace('.', ',');

// ------------------------------------------------------------ coins
let shownCoins = state.coins;
function renderCoins(animate) {
  const to = state.coins;
  const els = document.querySelectorAll('.coin-value');
  if (!animate || to <= shownCoins) {
    shownCoins = to;
    els.forEach((e) => { e.textContent = String(to); });
    return;
  }
  const step = () => {
    shownCoins++;
    els.forEach((e) => {
      e.textContent = String(shownCoins);
      const pill = e.parentElement;
      pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
    });
    if (shownCoins < to) setTimeout(step, delay);
  };
  const delay = Math.min(CONFIG.COIN_COUNT_MS, CONFIG.COIN_COUNT_TOTAL_MS / Math.max(1, to - shownCoins));
  setTimeout(step, delay);
}

let checkingKeys = false;
function save() {
  if (!saveState(state)) toast('Attenzione: non riesco a salvare i progressi su questo browser.');
  if (!checkingKeys) {
    checkingKeys = true;
    try { checkKeyUnlocks(); } finally { checkingKeys = false; }
  }
  scheduleSync();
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
  if (!state.name || !state.accountSynced) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => { pushScore(true); }, 650);
}

async function pushScore(immediate = false) {
  if (!state.name || !state.accountSynced) return;
  if (!immediate) { scheduleSync(); return; }
  clearTimeout(syncTimer);
  try {
    const res = await syncAccount(state);
    if (res && res.ok && res.adminUpdated) {
      state.coins = res.coins;
      state.totalEarned = res.totalEarned;
      state.valley = Array.isArray(res.valley) ? res.valley : state.valley;
      state.adminRev = res.adminRev;
      saveState(state);
      renderCoins(false);
      if (!$('#screen-map').hidden) renderMap();
      toast('Il prof ha aggiornato le tue monete o la tua valle!', 3200);
    }
  } catch (e) { /* offline: retry on next save */ }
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
}

function openAccountModal(canCancel, startTab = 'new') {
  return new Promise((resolve) => {
    const m = $('#modal');
    let tab = startTab;
    // Keep existing pre-cloud name as first choice if upgrading a local save
    let choices = (!canCancel && state.name) ? [state.name, ...nameChoices(2)] : nameChoices(3);
    let selectedIdx = 0;
    let knownNames = [];
    fetchRegisteredNames().then((list) => {
      knownNames = list;
      if (tab === 'login') updateSuggestions();
    }).catch(() => {});

    const updateSuggestions = () => {
      const box = $('#acc-suggest');
      const inp = $('#acc-login-name');
      if (!box || !inp) return;
      const q = normalizeNameKey(inp.value);
      const matches = (q
        ? knownNames.filter((x) => x.nameKey.includes(q) || x.nameLabel.toLowerCase().includes(q))
        : knownNames
      ).slice(0, 6);
      if (!matches.length) {
        box.innerHTML = knownNames.length
          ? '<div class="acc-empty">Nessun account corrisponde a questo testo.</div>'
          : '<div class="acc-empty">Scrivi il tuo nome animale (es. Mucca Coraggiosa 27).</div>';
        return;
      }
      box.innerHTML = matches.map((x) =>
        `<button type="button" class="btn acc-pick" data-key="${x.nameKey}">${x.nameLabel}</button>`,
      ).join('');
      box.querySelectorAll('.acc-pick').forEach((b) => b.addEventListener('click', () => {
        inp.value = b.textContent;
        inp.dataset.key = b.dataset.key;
        $('#acc-login-pin')?.focus();
      }));
    };

    const render = () => {
      const body = $('#modal-body');
      const acts = $('#modal-actions');
      acts.innerHTML = '';
      const tabBar =
        '<div class="tabs acc-tabs" role="tablist">' +
        `<button type="button" class="btn" role="tab" data-atab="new" aria-selected="${tab === 'new'}">Nuovo account</button>` +
        `<button type="button" class="btn" role="tab" data-atab="login" aria-selected="${tab === 'login'}">Ho già un account</button>` +
        '</div>';

      if (tab === 'new') {
        body.innerHTML =
          '<h2>Benvenuto in FattorIA!</h2>' +
          tabBar +
          '<p class="acc-note">Scegli il tuo nome animale e un codice segreto di <b>4 cifre</b>. Questo dispositivo ti ricorderà automaticamente!</p>' +
          '<div class="acc-choices" id="acc-choices">' +
          choices.map((c, i) =>
            `<button type="button" class="btn name-choice" data-ci="${i}" aria-pressed="${i === selectedIdx}">${formatName(c)}</button>`,
          ).join('') +
          '</div>' +
          '<button type="button" class="btn olive acc-reroll" id="acc-reroll">🎲 Altri nomi</button>' +
          '<div class="acc-field">' +
            '<label for="acc-pin">Password di 4 cifre</label>' +
            '<input class="code-input acc-pin" id="acc-pin" type="tel" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="0000" autocomplete="off">' +
          '</div>' +
          '<div class="code-err" id="acc-err" role="alert"></div>';

        body.querySelectorAll('[data-ci]').forEach((b) => b.addEventListener('click', () => {
          selectedIdx = Number(b.dataset.ci);
          body.querySelectorAll('[data-ci]').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.ci) === selectedIdx)));
        }));
        body.querySelector('#acc-reroll').addEventListener('click', () => {
          choices = nameChoices(3);
          selectedIdx = 0;
          render();
        });

        const createBtn = document.createElement('button');
        createBtn.className = 'btn primary';
        createBtn.textContent = 'Crea account';
        const doCreate = async () => {
          const pin = ($('#acc-pin')?.value || '').trim();
          const err = $('#acc-err');
          if (!isValidPin(pin)) {
            err.textContent = 'Inserisci esattamente 4 cifre (es. 1234).';
            $('#acc-pin')?.focus();
            return;
          }
          createBtn.disabled = true;
          err.textContent = '';
          const fresh = canCancel ? { ...defaultState(), testMode: IS_DEBUG } : { ...state };
          fresh.name = choices[selectedIdx];
          fresh.accountSynced = true;
          fresh.adminRev = 0;
          const res = await registerAccount(fresh, pin);
          createBtn.disabled = false;
          if (!res.ok) {
            err.textContent = res.error || 'Impossibile creare l\'account, riprova.';
            return;
          }
          state = fresh;
          state.adminRev = res.adminRev || 0;
          saveState(state);
          if (canCancel) resetAllGames();
          m.hidden = true;
          resolve(true);
        };
        createBtn.addEventListener('click', doCreate);
        $('#acc-pin')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doCreate(); } });
        acts.appendChild(createBtn);
      } else {
        body.innerHTML =
          '<h2>Accedi al tuo account</h2>' +
          tabBar +
          '<p class="acc-note">Scrivi il tuo nome animale (o sceglilo dalla lista) e inserisci le tue <b>4 cifre</b> per caricare i tuoi progressi.</p>' +
          '<div class="acc-field">' +
            '<label for="acc-login-name">Il tuo nome animale</label>' +
            '<input class="acc-input" id="acc-login-name" type="text" placeholder="Es. Mucca Coraggiosa 27" autocomplete="off" spellcheck="false">' +
          '</div>' +
          '<div class="acc-suggest" id="acc-suggest"></div>' +
          '<div class="acc-field">' +
            '<label for="acc-login-pin">Password di 4 cifre</label>' +
            '<input class="code-input acc-pin" id="acc-login-pin" type="tel" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="0000" autocomplete="off">' +
          '</div>' +
          '<div class="code-err" id="acc-err" role="alert"></div>';

        $('#acc-login-name').addEventListener('input', updateSuggestions);
        updateSuggestions();

        const loginBtn = document.createElement('button');
        loginBtn.className = 'btn primary';
        loginBtn.textContent = 'Accedi';
        const doLogin = async () => {
          const nameVal = $('#acc-login-name')?.value || '';
          const pin = ($('#acc-login-pin')?.value || '').trim();
          const err = $('#acc-err');
          if (!normalizeNameKey(nameVal)) {
            err.textContent = 'Scrivi o tocca il tuo nome animale.';
            $('#acc-login-name')?.focus();
            return;
          }
          if (!isValidPin(pin)) {
            err.textContent = 'Inserisci la password di 4 cifre.';
            $('#acc-login-pin')?.focus();
            return;
          }
          loginBtn.disabled = true;
          err.textContent = '';
          const res = await loginAccount(nameVal, pin);
          loginBtn.disabled = false;
          if (!res.ok) {
            err.textContent = res.error || 'Accesso non riuscito.';
            return;
          }
          const restored = sanitize(res.state || {});
          restored.playerId = res.playerId || restored.playerId;
          restored.coins = res.coins ?? restored.coins;
          restored.totalEarned = res.totalEarned ?? restored.totalEarned;
          restored.valley = Array.isArray(res.valley) ? res.valley : restored.valley;
          restored.accountSynced = true;
          restored.adminRev = res.adminRev || 0;
          restored.testMode = IS_DEBUG;
          state = restored;
          saveState(state);
          resetAllGames();
          m.hidden = true;
          toast(`Bentornato, ${formatName(state.name)}!`, 2600);
          resolve(true);
        };
        loginBtn.addEventListener('click', doLogin);
        $('#acc-login-pin')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doLogin(); } });
        acts.appendChild(loginBtn);
      }

      if (canCancel) {
        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'btn';
        cancelBtn.textContent = 'Annulla';
        cancelBtn.addEventListener('click', () => { m.hidden = true; resolve(false); });
        acts.appendChild(cancelBtn);
      }

      body.querySelectorAll('[data-atab]').forEach((b) => b.addEventListener('click', () => {
        tab = b.dataset.atab;
        render();
      }));
    };

    render();
    m.hidden = false;
  });
}

// ------------------------------------------------------------ screens
const game = new WeighingGame($('#screen-weigh'), {
  getState: () => state,
  onRoundDone: ({ farmerId, coins, ratio }) => {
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
  },
  overlayOpen: () => !$('#sheet').hidden || !$('#modal').hidden,
  onAxesFlipped: (axes) => {
    if (state.seenFlip) return;
    state.seenFlip = true;
    save();
    const which = axes.flipX && axes.flipY ? 'entrambi gli assi sono al contrario'
      : axes.flipX ? 'l\'asse orizzontale è al contrario' : 'l\'asse verticale è al contrario';
    toast(`⚠️ Attenzione: ${which}! Guarda dove sono il − e il +.`, 4500);
  },
  beforeNextFarmer: async () => {
    if (state.dayFarmers < CONFIG.FARMERS_PER_DAY) return;
    await daySummary();
  },
});

// Minigame 2: Lo smistamento
const sortGame = new SortingGame($('#screen-sort'), {
  getState: () => state,
  save,
  coinsChanged: () => renderCoins(false),
  onDeliver: ({ levelIdx, coins, first }) => {
    const lvId = sortLevelId(levelIdx);
    if (first && !state.sort.solved.includes(lvId)) state.sort.solved.push(lvId);
    state.coins += coins;
    state.totalEarned += coins;
    save();
    setTimeout(() => renderCoins(true), 300);
    pushScore();
  },
  openSheet: (title, render, onClose) => openSheet(title, render, onClose),
  closeSheet: () => closeSheet(),
  toast: (m) => toast(m),
  openShop: () => openShop(() => sortGame.refresh(), 'sort', 'sort'),
  overlayOpen: () => !$('#sheet').hidden || !$('#modal').hidden,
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
  unlockAllLevels: () => !!state.testMode && !CONFIG.ENFORCE_LOCK_IN_DEBUG,
  save,
  earn,
  openForest: () => openStation('forest'),
  openSheet: (title, render, onClose) => openSheet(title, render, onClose),
  closeSheet: () => closeSheet(),
  overlayOpen: () => !$('#sheet').hidden || !$('#modal').hidden,   // the games pause their clocks
};

// Minigame 3: Il frutteto (stored as "lab", the place it replaced)
const labGame = new OrchardGame($('#screen-lab'), sheetApp);
// Minigame 4: Il pascolo
const herdGame = new HerdGame($('#screen-herd'), sheetApp);
// La piazza (IA o no?), La radura (Part 1: sheep outliers & axes) and Il bosco (Part 2: KNN mushrooms)
const quizGame = new QuizGame($('#screen-quiz'), sheetApp);
const flockGame = new FlockGame($('#screen-flock'), sheetApp);
const forestGame = new ForestGame($('#screen-forest'), sheetApp);

async function daySummary() {
  const recent = state.fits.slice(-state.dayFarmers);
  const perfect = recent.filter((r) => r.c === CONFIG.MAX_PAY).length;
  const avg = state.dayFarmers ? state.dayCoins / state.dayFarmers : 0;
  const tip = state.levels.scanner + state.levels.belt + state.levels.truck === 0
    ? 'Consiglio: nel negozio 🛒 puoi migliorare scanner, scarico e camion.'
    : state.farmersServed >= CONFIG.WEIGH_KEY_FARMERS && !state.sort.unlocked
      ? 'Hai la chiave per Lo smistamento! Inserisci il codice della lezione sulla mappa 🗺️ oppure decora La mia valle nel negozio 🛒.'
      : 'Dati migliori, macchine nuove o decorazioni per La mia valle? Nel negozio 🛒 decidi tu.';
  const html =
    `<h2>🌅 Giornata finita!</h2><p>Giorno ${state.day}: ecco com'è andata.</p>` +
    '<div class="stat-grid">' +
    `<div class="stat"><b>${state.dayFarmers}</b><span>agricoltori serviti</span></div>` +
    `<div class="stat"><b>${state.dayCoins} 🪙</b><span>monete guadagnate</span></div>` +
    `<div class="stat"><b>${fmt1(avg)}</b><span>monete per agricoltore</span></div>` +
    `<div class="stat"><b>${perfect}</b><span>rette perfette</span></div>` +
    '</div>' +
    `<p>${tip}</p>`;
  state.day += 1;
  state.dayFarmers = 0;
  state.dayCoins = 0;
  save();
  const choice = await modal(html, [
    { label: 'Nuova giornata ☀️', value: 'go', cls: 'primary' },
    { label: '🛒 Negozio', value: 'shop' },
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

const STATIONS = {
  weigh: {
    title: 'La pesatura', prevTitle: 'La piazza',
    placeSel: '#place-weigh', lockSel: '#place-weigh-lock', bigLockSel: '#place-weigh-biglock', screen: 'screen-weigh', lectureNo: 2,
    pitch: 'Gli agricoltori della valle vogliono una retta per prevedere il raccolto dai dati dello scanner.',
    help: () => showHelp(),
    seenHelp: () => state.seenHelp, markSeenHelp: () => { state.seenHelp = true; },
    isUnlocked: () => state.weighUnlocked, markUnlocked: () => { state.weighUnlocked = true; },
  },
  sort: {
    title: 'Lo smistamento', prevTitle: 'La pesatura',
    placeSel: '#place-sort', lockSel: '#place-sort-lock', bigLockSel: '#place-sort-biglock', screen: 'screen-sort', lectureNo: 3,
    pitch: 'Qui il raccolto si divide automaticamente nei camion giusti costruendo regole passo dopo passo.',
    help: () => showSortHelp(),
    seenHelp: () => state.sort.seenHelp, markSeenHelp: () => { state.sort.seenHelp = true; },
    isUnlocked: () => state.sort.unlocked, markUnlocked: () => { state.sort.unlocked = true; },
  },
  lab: {
    title: 'Il frutteto', prevTitle: 'Lo smistamento',
    placeSel: '#place-lab', lockSel: '#place-lab-lock', bigLockSel: '#place-lab-biglock', screen: 'screen-lab', lectureNo: 4,
    pitch: 'Le capre del vicino vogliono la frutta: metti i recinti con calma e mettili alla prova sul test.',
    help: () => showLabHelp(),
    seenHelp: () => state.lab.seenHelp, markSeenHelp: () => { state.lab.seenHelp = true; },
    isUnlocked: () => state.lab.unlocked, markUnlocked: () => { state.lab.unlocked = true; },
  },
  herd: {
    title: 'Il pascolo', prevTitle: 'Il frutteto',
    placeSel: '#place-barn', lockSel: '#place-barn-lock', bigLockSel: '#place-barn-biglock', screen: 'screen-herd', lectureNo: 5,
    pitch: 'Due sfide al pascolo: scegli i dati giusti e guida il robot pastore!',
    help: () => showHerdHelp(),
    seenHelp: () => state.herd.seenHelp, markSeenHelp: () => { state.herd.seenHelp = true; },
    isUnlocked: () => state.herd.unlocked, markUnlocked: () => { state.herd.unlocked = true; },
  },
  flock: {
    title: 'La radura', prevTitle: 'Il pascolo',
    placeSel: '#place-flock', lockSel: '#place-flock-lock', bigLockSel: '#place-flock-biglock', screen: 'screen-flock', lectureNo: 6,
    pitch: 'Un gregge misterioso pascola vicino al bosco: trova gli assi giusti per scoprire gruppi e intrusi!',
    help: () => showFlockHelp(),
    seenHelp: () => state.flock.seenHelp, markSeenHelp: () => { state.flock.seenHelp = true; },
    isUnlocked: () => state.flock.unlocked, markUnlocked: () => { state.flock.unlocked = true; },
  },
  forest: {
    title: 'Il bosco', prevTitle: 'La radura',
    placeSel: '#place-forest', lockSel: '#place-forest-lock', bigLockSel: '#place-forest-biglock', screen: 'screen-forest', lectureNo: 7,
    pitch: 'La guida dei funghi del Matese: usa gli assi migliori e il numero giusto di vicini!',
    help: () => showForestHelp(),
    seenHelp: () => state.forest.seenHelp, markSeenHelp: () => { state.forest.seenHelp = true; },
    isUnlocked: () => state.forest.unlocked, markUnlocked: () => { state.forest.unlocked = true; },
  },
};

function isStationOpen(id) {
  const st = STATIONS[id];
  return !st || st.isUnlocked() || sheetApp.unlockAllLevels();
}

function stationCompleted(id) {
  if (id === 'quiz') return QUIZ_ROUNDS.every((r) => state.quiz.passed.includes(r.id));
  if (id === 'weigh') return state.farmersServed >= CONFIG.WEIGH_KEY_FARMERS;
  if (id === 'sort') return SORT_LEVELS.every((l) => state.sort.solved.includes(l.id));
  if (id === 'lab') return ORCHARD_LEVELS.every((l) => state.lab.passed.includes(l.id));
  if (id === 'herd') {
    return HERD_OPTION_IDS.some((oid) => HERD_OPTIONS[oid].levels.every((l) => (state.herd.options[oid]?.passed || []).includes(l.id)));
  }
  if (id === 'flock') return flockComplete(state.flock);
  return false;
}

const pendingKeys = [];
let keyWaitTimer = 0;

async function celebrateKey(targetId) {
  const st = STATIONS[targetId];
  if (!st) return;
  const autoOpen = targetId === 'weigh';
  const bodyHTML = autoOpen
    ? '<div class="key-celebrate">' +
        '<div class="key-stage" aria-hidden="true">' +
          '<div class="key-glow"></div>' +
          '<span class="key-spark s1"></span><span class="key-spark s2"></span>' +
          '<span class="key-spark s3"></span><span class="key-spark s4"></span>' +
          KEY_SVG_BIG +
        '</div>' +
        '<h2>Chiave conquistata!</h2>' +
        `<p>Ottimo lavoro! Hai superato tutti e 4 i giri de La piazza e hai sbloccato <b>${st.title}</b>!</p>` +
        '<p>Torna sulla mappa: il lucchetto si è aperto e la stazione è pronta per te.</p>' +
      '</div>'
    : '<div class="key-celebrate">' +
        '<div class="key-stage" aria-hidden="true">' +
          '<div class="key-glow"></div>' +
          '<span class="key-spark s1"></span><span class="key-spark s2"></span>' +
          '<span class="key-spark s3"></span><span class="key-spark s4"></span>' +
          KEY_SVG_BIG +
        '</div>' +
        '<h2>Chiave conquistata!</h2>' +
        '<p>Ottimo lavoro! Hai trovato la chiave d\'oro per la prossima stazione!</p>' +
        `<p>Torna sulla mappa, tocca il lucchetto dorato e inserisci il <b>codice della lezione ${st.lectureNo}</b>.</p>` +
      '</div>';
  const btns = autoOpen
    ? [{ label: 'Vai alla mappa', value: 'map', cls: 'primary' }, { label: 'Resta qui', value: 'stay' }]
    : [{ label: 'Fantastico!', value: 'ok', cls: 'primary' }];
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
  for (let i = 0; i < CONFIG.COURSE_ORDER.length - 1; i++) {
    const cur = CONFIG.COURSE_ORDER[i];
    const next = CONFIG.COURSE_ORDER[i + 1];
    if (!state.keys.includes(next) && stationCompleted(cur)) {
      const wasUnlocked = STATIONS[next].isUnlocked();
      state.keys.push(next);
      // Passing all 4 rounds of La piazza automatically unlocks La pesatura!
      if (next === 'weigh') state.weighUnlocked = true;
      changed = true;
      if (!silent && !wasUnlocked && !pendingKeys.includes(next)) {
        pendingKeys.push(next);
      }
    }
  }
  if (changed) {
    saveState(state);
    if (!$('#screen-map').hidden) renderMap();
    flushKeyCelebrations();
  }
}

function askPasscode(id) {
  const st = STATIONS[id];
  const expected = String(CONFIG.LECTURE_CODES[id] || '').trim().toUpperCase();
  return new Promise((resolve) => {
    const m = $('#modal');
    $('#modal-body').innerHTML =
      '<div class="key-celebrate">' +
        `<div class="key-stage" aria-hidden="true"><div class="key-glow"></div>${KEY_SVG_BIG}</div>` +
        '<h2>Nuova stazione!</h2>' +
        `<p>Hai la chiave d'oro! Inserisci il <b>codice della lezione ${st.lectureNo}</b> per aprire il lucchetto:</p>` +
      '</div>' +
      '<form class="code-form" id="code-form">' +
        '<input class="code-input" id="code-input" type="text" placeholder="CODICE" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24">' +
        '<div class="code-err" id="code-err" role="alert"></div>' +
      '</form>';
    const form = $('#code-form');
    const input = $('#code-input');
    const err = $('#code-err');
    const submit = () => {
      const entered = input.value.trim().toUpperCase();
      if (!entered) {
        err.textContent = 'Scrivi il codice della lezione!';
        input.focus();
        return;
      }
      if (entered !== expected) {
        err.textContent = 'Codice non valido: chiedi la parola al prof!';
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
    okBtn.textContent = 'Sblocca';
    okBtn.addEventListener('click', submit);
    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn';
    cancelBtn.textContent = 'Non ora';
    cancelBtn.addEventListener('click', () => { m.hidden = true; resolve(false); });
    acts.append(okBtn, cancelBtn);
    m.hidden = false;
    setTimeout(() => input.focus({ preventScroll: true }), 40);
  });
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
  if (id === 'screen-map') { renderMap(); startMapAnim(); } else stopMapAnim();
}

function renderMap() {
  const who = state.name ? formatName(state.name) : '';
  const stats = state.farmersServed > 0
    ? ` · ${state.farmersServed} agricoltori · media ${fmt1(averageCoins(state))} 🪙`
    : '';
  $('#map-player').textContent = who + stats;
  renderCoins(false);

  for (const id of Object.keys(STATIONS)) {
    const st = STATIONS[id];
    const open = isStationOpen(id);
    const hasKey = state.keys.includes(id);
    const el = $(st.placeSel);
    const bigLock = $(st.bigLockSel);
    el.classList.toggle('locked', !open);
    el.classList.toggle('buyable', !open);
    $(st.lockSel).innerHTML = '';
    if (bigLock) {
      bigLock.innerHTML = open ? '' : hasKey ? BIG_KEY_LOCK_SVG : BIG_LOCK_SVG;
      bigLock.classList.toggle('key-ready', !open && hasKey);
    }
    el.setAttribute('aria-label', open ? st.title
      : hasKey ? `Stazione pronta: inserisci il codice della lezione ${st.lectureNo}`
        : 'Stazione bloccata');
  }

  // the valley picture: day or dusk, with the places that are open
  const sortOpen = isStationOpen('sort');
  const labOpen = isStationOpen('lab');
  const night = isNight();
  $('#map-img').src = `assets/map/map-${night ? 'night' : 'day'}-s${sortOpen ? 1 : 0}l${labOpen ? 1 : 0}.png?v=${VERSION}`;
  $('#screen-map').classList.toggle('night', night);
  $('#map-time').innerHTML = svg40(night ? ICON.sun : ICON.moon, 26);
  $('#map-time').setAttribute('aria-label', night ? 'Passa al giorno' : 'Passa alla notte');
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
    if (!state.keys.includes(id)) {
      if (id === 'weigh') {
        toast('Completa tutti e 4 i giri de La piazza per aprire questo lucchetto!', 3200);
      } else {
        toast('Questa stazione è ancora chiusa! Completa la stazione precedente per conquistare la chiave.', 3200);
      }
      return;
    }
    const ok = await askPasscode(id);
    if (!ok) return;
    st.markUnlocked();
    save();
    renderMap();
    toast(`${st.title} sbloccata!`, 2600);
  }
  showScreen(st.screen);
  if (!st.seenHelp()) { await st.help(); st.markSeenHelp(); save(); }
}

async function onQuizPlace() {   // Step 1: open from the start
  showScreen('screen-quiz');
  if (!state.quiz.seenHelp) { await showQuizHelp(); state.quiz.seenHelp = true; save(); }
}

const gotIt = [{ label: 'Capito, si parte!', value: 'ok', cls: 'primary' }];
function showSortHelp() { return modal(sortHelpHTML(), gotIt); }
function showLabHelp() { return modal(labHelpHTML(), gotIt); }
function showHerdHelp() { return modal(herdGame.helpHTML ? herdGame.helpHTML() : herdHelpHTML(), gotIt); }
function showQuizHelp() { return modal(quizHelpHTML(), gotIt); }
function showFlockHelp() { return modal(flockGame.helpHTML ? flockGame.helpHTML() : flockHelpHTML(), gotIt); }
function showForestHelp() { return modal(forestGame.helpHTML ? forestGame.helpHTML() : forestHelpHTML(), gotIt); }

// ------------------------------------------------------------ help
function showHelp() {
  return modal(
    '<h2>⚖️ La stazione di pesatura</h2>' +
    '<p>Gli agricoltori della valle vogliono una regola per prevedere una cosa da un\'altra.</p>' +
    '<ol>' +
    '<li><b>Tocca il camion 🚚.</b> L\'agricoltore porta una cassetta sul nastro. Lo scanner misura ogni pezzo: ogni misura è un dato <em>(data)</em>, un puntino nel grafico. Quando il camion è vuoto, riparte da solo.</li>' +
    '<li><b>Trascina la retta 👆</b> spostando con il dito i due pallini alle sue estremità finché la retta passa vicino ai puntini.</li>' +
    '<li><b>Blocca la retta 🔒.</b> L\'agricoltore la prova sul suo raccolto intero. Più piccolo è l\'errore <em>(error)</em>, più monete ti dà (fino a 10 🪙).</li>' +
    '</ol>' +
    '<p>Attenzione: lo scanner a volte sbaglia. Con le monete puoi migliorarlo.</p>',
    [{ label: 'Capito, si parte!', value: 'ok', cls: 'primary' }],
  );
}

// ------------------------------------------------------------ shop
const normalOffer = (lv) => (lv < CONFIG.MAX_LEVEL ? { kind: 'level', level: lv + 1, cost: CONFIG.levelCost(lv + 1) } : null);
const SHOP = [
  {
    // Levels 0..10, then (only after 10) a surprise: the secret level 100 "Scanner intelligente".
    key: 'scanner', icon: '📡', sprite: 'scanner_4', name: (lv) => (isSmartScanner(lv) ? 'Scanner intelligente' : 'Scanner'),
    desc: (lv) => (isSmartScanner(lv)
      ? 'Lo scanner impara da solo la retta migliore dai punti che misura: la retta si sistema mentre arrivano i dati, poi si blocca da sola. Il raccolto intero non lo vede.'
      : 'Misure con meno rumore e meno valori anomali <em>(outlier)</em>: migliore qualità dei dati <em>(data quality)</em>.'),
    offer: scannerOffer,
    levelText: (lv) => (isSmartScanner(lv) ? 'Livello 100' : `Livello ${lv}/${CONFIG.MAX_LEVEL}`),
    effect: (lv) => {
      if (isSmartScanner(lv)) return 'Trova e blocca la retta da solo';
      const p = CONFIG.SCANNER_GLITCH[scannerIndex(lv)];
      const glitch = p > 0 ? `sbaglia di grosso circa 1 misura su ${Math.round(1 / p)}` : 'non sbaglia più di grosso';
      return glitch.charAt(0).toUpperCase() + glitch.slice(1);
    },
  },
  {
    // Stored as "belt" in the save file (the old name); shown as "Scarico" (unloading).
    key: 'belt', icon: '🦾', sprite: 'man_carry', name: () => 'Scarico',
    desc: () => 'Chi scarica il camion: prima aiutanti, poi attrezzi e macchine. Più cassette (o più animali) a ogni viaggio: scarichi più in fretta. Non dà più dati, fa risparmiare tempo.',
    offer: normalOffer,
    effect: (lv) => (lv >= CONFIG.UNLOAD_ALL_LEVEL
      ? 'Robot: svuota tutto il camion in un colpo'
      : `${UNLOADER_NAMES[lv]}: ${CONFIG.BELT_BOXES[lv]} ${CONFIG.BELT_BOXES[lv] === 1 ? 'cassetta' : 'cassette'} per viaggio`),
  },
  {
    key: 'truck', icon: '🚚', sprite: 'veh_1', name: () => 'Camion',
    desc: () => 'Un mezzo più grande porta più cassette: più dati <em>(data)</em> per ogni agricoltore.',
    offer: normalOffer,
    effect: (lv) => `${VEHICLE_NAMES[lv]}: ${CONFIG.TRUCK_CRATES[lv]} cassette = ${CONFIG.TRUCK_CRATES[lv] * CONFIG.UNITS_PER_BOX} dati`,
  },
];

// The shop has one tab for "La mia valle" (buyable from the map) plus one tab per open
// upgradeable station. Purchases are scoped to `activeStation` ('map', 'weigh', or 'sort')
// so players cannot accidentally buy items for another place.
const SHOP_STATION_NAMES = { map: 'La mia valle', weigh: 'La pesatura', sort: 'Lo smistamento' };
function openShop(onClose, tab = 'valley', activeStation = 'map') {
  const tabs = [['valley', 'La mia valle']];
  if (isStationOpen('weigh') || activeStation === 'weigh') tabs.push(['weigh', 'Pesatura']);
  if (isStationOpen('sort') || activeStation === 'sort') tabs.push(['sort', 'Smistamento']);
  let current = tabs.some((t) => t[0] === tab) ? tab : tabs[0][0];
  const title = () => (current === 'weigh' ? '🛒 Negozio' : current === 'valley' ? 'La mia valle' : 'Negozio');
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
      const targetName = current === 'valley' ? 'La mia valle' : (SHOP_STATION_NAMES[current] || current);
      const hereName = SHOP_STATION_NAMES[activeStation];
      const bar = document.createElement('div');
      bar.className = 'shop-lock-bar';
      if (current === 'valley') {
        bar.innerHTML = `<span>Sei in <b>${hereName}</b>: puoi comprare gli oggetti di <b>La mia valle</b> solo dalla Mappa.</span>`;
      } else if (activeStation === 'map') {
        bar.innerHTML = `<span>Per comprare gli oggetti di <b>${targetName}</b>, entra prima nella stazione.</span>` +
          `<button class="btn primary" id="shop-go-station">Apri ${targetName}</button>`;
        bar.querySelector('#shop-go-station').addEventListener('click', () => goToStation(current));
      } else {
        bar.innerHTML = `<span>Sei in <b>${hereName}</b>: puoi comprare gli oggetti di <b>${targetName}</b> solo dentro ${targetName}.</span>`;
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
      const targetName = current === 'valley' ? 'La mia valle' : (SHOP_STATION_NAMES[current] || current);
      if (current === 'valley') {
        const owned = new Set(state.valley);
        body.insertAdjacentHTML('beforeend',
          `<p class="sheet-note">Hai <b>${state.coins}</b> ${svg40(ICON.coin, 14, 'coin-ic')} · ` +
          `<b>${owned.size}/${VALLEY_ITEMS.length}</b> elementi nella tua valle. ` +
          'Arricchisci la mappa con animali, droni, macchine agricole e sogni futuristici!</p>');
        for (const it of VALLEY_ITEMS) {
          const has = owned.has(it.id);
          const box = document.createElement('div');
          box.className = 'shop-item';
          box.innerHTML =
            '<div class="valley-card-top">' +
              `<canvas class="valley-preview" data-vid="${it.id}" width="44" height="30" aria-hidden="true"></canvas>` +
              '<div class="valley-meta">' +
                `<span class="valley-tier t-${it.tier}">${it.tier}</span>` +
                `<div class="shop-name">${it.name}</div>` +
              '</div>' +
            '</div>' +
            `<div class="shop-desc">${it.desc}</div>`;
          const btn = document.createElement('button');
          btn.className = 'btn primary';
          if (has) {
            btn.textContent = 'Nella tua valle';
            btn.disabled = true;
          } else if (!buyable) {
            btn.textContent = 'Compra sulla Mappa';
            btn.disabled = true;
          } else {
            btn.innerHTML = `Compra · ${it.cost.toLocaleString('it-IT')} ${svg40(ICON.coin, 14, 'coin-ic')}`;
            btn.disabled = state.coins < it.cost;
            btn.addEventListener('click', () => {
              if (!buy(it.cost, () => {
                if (!state.valley.includes(it.id)) state.valley.push(it.id);
              })) return;
              drawMapValley();
              draw(true);
              toast(`${it.name} aggiunto alla tua valle!`, 2200);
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
          body.querySelectorAll('.shop-item .btn').forEach((btn) => {
            if (btn.textContent.trim() !== 'Comprato') {
              btn.disabled = true;
              btn.textContent = `Compra in ${targetName}`;
            }
          });
        }
        if (keepScroll) body.scrollTop = prevScroll;
        return;
      }
      body.insertAdjacentHTML('beforeend',
        `<p class="sheet-note">Hai <b>${state.coins} 🪙</b>. Il livello <i>n</i> costa <i>n</i> monete. ` +
        'Scanner e scarico valgono subito; il mezzo nuovo arriva con il prossimo agricoltore.</p>');
      for (const it of SHOP) {
        const lv = state.levels[it.key] || 0;
        const offer = it.offer(lv);
        const secret = offer && offer.kind === 'secret';
        const box = document.createElement('div');
        box.className = 'shop-item';
        const pips = Array.from({ length: CONFIG.MAX_LEVEL }, (_, i) => `<span class="pip ${i < lv ? 'on' : ''}"></span>`).join('');
        const next = !offer ? '' : secret ? ' → <b>Una sorpresa… 🎁</b>' : ` → <b>${it.effect(offer.level)}</b>`;
        const levelText = it.levelText ? it.levelText(lv) : `Livello ${lv}/${CONFIG.MAX_LEVEL}`;
        box.innerHTML =
          `<div class="shop-top"><span class="shop-icon">${shopIcon(it)}</span><div><div class="shop-name">${it.name(lv)}</div>` +
          `<div>${levelText}${secret ? ' · <b>Livello ???</b>' : ''}</div></div></div>` +
          `<div class="pips">${pips}</div>` +
          `<div class="preview-row"><canvas class="preview" data-key="${it.key}" data-lv="${lv}" aria-hidden="true"></canvas>` +
          (!offer ? '' : `<span class="preview-arrow">➜</span><canvas class="preview" data-key="${it.key}" data-lv="${secret ? 'secret' : offer.level}" aria-hidden="true"></canvas>`) +
          '</div>' +
          `<div class="shop-desc">${it.desc(lv)}</div>` +
          `<div class="shop-effect">${it.effect(lv)}${next}</div>`;
        const btn = document.createElement('button');
        btn.className = 'btn primary';
        if (!offer) { btn.textContent = isSmartScanner(lv) && it.key === 'scanner' ? 'Livello massimo (100) ✔' : 'Livello massimo ✔'; btn.disabled = true; }
        else if (!buyable) {
          btn.textContent = `Compra in ${targetName}`;
          btn.disabled = true;
        } else {
          btn.textContent = secret ? `Compra ??? · ${offer.cost} 🪙` : `Compra livello ${offer.level} · ${offer.cost} 🪙`;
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
    // Animate the previews while the shop is open.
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
  openSheet('🏆 Classifica', (body) => {
    const draw = async () => {
      body.innerHTML =
        '<div class="board-head-row">' +
          '<p class="sheet-note">Ordinata per monete guadagnate in tutto (spendere nella valle non fa scendere!). Accanto a ogni nome vedi il saldo attuale e gli oggetti della valle.</p>' +
          '<button class="btn board-refresh" id="board-refresh" type="button">Aggiorna</button>' +
        '</div>' +
        '<div id="board-content">Caricamento…</div>';
      body.querySelector('#board-refresh').addEventListener('click', () => draw());
      await pushScore(true);
      let res;
      try {
        res = await fetchRanking(nameKeyFromName(state.name));
      } catch (e) {
        res = { online: false, note: 'Classifica non raggiungibile', rows: [] };
      }
      const box = body.querySelector('#board-content');
      if (!box) return;
      let html = res.note ? `<div class="banner">📡 ${res.note}</div>` : '';
      if (!res.rows.length) {
        html += '<p class="sheet-note">Nessun giocatore ancora in classifica. Gioca la prima stazione!</p>';
      } else {
        html += '<ol class="board">' + res.rows.map((r, i) => {
          const rankCls = i === 0 ? ' r1' : i === 1 ? ' r2' : i === 2 ? ' r3' : '';
          const vIcons = r.valley.length
            ? '<div class="board-vlist">' + r.valley.map((vid) => {
              const info = VALLEY_BY_ID[vid];
              const lbl = info ? info.name : vid;
              return `<canvas class="board-vic" data-vid="${vid}" width="44" height="30" title="${lbl}" aria-label="${lbl}"></canvas>`;
            }).join('') + '</div>'
            : '';
          return `<li class="board-row${r.isMe ? ' me' : ''}">` +
            '<div class="board-main">' +
              `<span class="rank${rankCls}">${i + 1}</span>` +
              `<span class="who">${r.nameLabel}${r.isMe ? ' <span class="me-pill">Tu</span>' : ''}</span>` +
              `<span class="val">${r.coins.toLocaleString('it-IT')} ${svg40(ICON.coin, 15, 'coin-ic')}</span>` +
            '</div>' +
            vIcons +
          '</li>';
        }).join('') + '</ol>';
      }
      box.innerHTML = html;
      for (const c of box.querySelectorAll('canvas.board-vic')) {
        drawValleyPreview(c, c.dataset.vid, 0.35);
      }
    };
    draw();
  });
}

// ------------------------------------------------------------ settings
function openSettings() {
  openSheet('⚙️ Impostazioni', (body) => {
    body.innerHTML =
      `<div class="settings-row">Account attivo su questo dispositivo:<br><b>${state.name ? formatName(state.name) : '—'}</b>` +
      '<div class="acc-set-btns">' +
        '<button class="btn" id="set-switch">Accedi con un altro account</button>' +
        '<button class="btn olive" id="set-new-acc">Crea nuovo account</button>' +
      '</div></div>' +
      '<div class="settings-row">Questo dispositivo ricorda automaticamente il tuo account. ' +
      'Su un altro telefono puoi accedere usando il tuo nome animale e la tua password di 4 cifre. Niente nome vero, niente email.</div>' +
      '<div class="settings-row">Ricomincia da zero con questo account: monete, migliorie, chiavi, decorazioni della valle e agricoltori serviti tornano a 0.' +
      '<button class="btn danger" id="set-reset">Ricomincia</button></div>';
    body.querySelector('#set-switch').addEventListener('click', async () => {
      closeSheet();
      const ok = await openAccountModal(true, 'login');
      if (ok) { renderMap(); renderCoins(false); }
    });
    body.querySelector('#set-new-acc').addEventListener('click', async () => {
      closeSheet();
      const ok = await openAccountModal(true, 'new');
      if (ok) { renderMap(); renderCoins(false); }
    });
    body.querySelector('#set-reset').addEventListener('click', async () => {
      const ok = await modal('<h2>Ricominciare?</h2><p>Perdi tutte le monete, le chiavi, le decorazioni e le migliorie. Il tuo account resta lo stesso.</p>', [
        { label: 'Sì, ricomincia', value: true, cls: 'primary' },
        { label: 'No, annulla', value: false },
      ]);
      if (!ok) return;
      pendingKeys.length = 0;
      const keep = {
        playerId: state.playerId, name: state.name, accountSynced: state.accountSynced,
        adminRev: state.adminRev, lineMode: 'drag', lineModeSet: false, testMode: IS_DEBUG,
      };
      clearState();
      state = { ...defaultState(), ...keep };
      save();
      pushScore(true);
      resetAllGames();
      closeSheet();
      renderMap();
      toast('Si ricomincia! 🌱');
    });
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
for (const id of ['#btn-settings', '#w-settings', '#s-settings', '#l-settings', '#h-settings', '#q-settings', '#fl-settings', '#f-settings']) {
  $(id).innerHTML = svg40(ICON.cog, 26);
  if (id !== '#btn-settings') $(id).addEventListener('click', openSettings);
}
$('#w-back').innerHTML = svg40(ICON.map, 26);
$('#w-help').innerHTML = svg40(ICON.help, 26);
$('#w-shop').innerHTML = svg40(ICON.shop, 26);
for (const id of ['#screen-map', '#screen-weigh']) $(`${id} .coin-ic-slot`).innerHTML = svg40(ICON.coin, 18, 'coin-ic');
$('#btn-shop').addEventListener('click', () => openShop(() => renderMap(), 'valley', 'map'));
$('#btn-board').addEventListener('click', openBoard);
$('#btn-settings').addEventListener('click', openSettings);
$('#w-back').addEventListener('click', () => showScreen('screen-map'));
$('#w-shop').addEventListener('click', () => openShop(null, 'weigh', 'weigh'));
$('#w-help').addEventListener('click', showHelp);

// Canvases drawn before the font arrived: draw them again once it has.
if (document.fonts) document.fonts.ready.then(() => { sortGame.refresh(); labGame.refresh(); herdGame.refresh(); flockGame.refresh(); forestGame.refresh(); });

// Block double-tap and pinch-zoom gestures on iOS Safari / mobile browsers.
for (const ev of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) {
  document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
}
document.addEventListener('touchmove', (e) => {
  if (e.touches && e.touches.length > 1) e.preventDefault();
}, { passive: false });

const IS_DEBUG = new URLSearchParams(location.search).has('debug');
if (IS_DEBUG) {
  state.testMode = true;
  window.fattoriaDebug = {
    game, sortGame, labGame, herdGame, quizGame, flockGame, forestGame,
    getState: () => state, save, renderMap, openStation, pushScore, testKeyModal: (id = 'weigh') => celebrateKey(id),
  };
  installDebugButton({ getState: () => state, save, renderCoins: (a) => { renderCoins(a); sortGame.refresh(); labGame.refresh(); herdGame.refresh(); flockGame.refresh(); forestGame.refresh(); } });
} else if (state.testMode) {
  state.testMode = false;
  saveState(state);
}

async function boot() {
  checkKeyUnlocks(true);
  showScreen('screen-map');
  if (!state.name || !state.accountSynced) {
    await openAccountModal(false, 'new');
    renderMap();
  }
  pushScore(true);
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
