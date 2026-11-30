// App shell: map, shop, leaderboard, settings, name picker, day summary.
import { CONFIG } from './config.js';
import { loadState, saveState, clearState, defaultState, averageCoins } from './storage.js';
import { nameChoices, formatName } from './names.js';
import { submitScore, fetchBoard } from './leaderboard.js';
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
import { HerdGame, helpHTML as herdHelpHTML } from './herd/game.js';
import { QuizGame, helpHTML as quizHelpHTML } from './quiz/game.js';
import { FlockGame, flockComplete, helpHTML as flockHelpHTML } from './forest/flock.js';
import { ForestGame, helpHTML as forestHelpHTML } from './forest/game.js';
import { installDebugButton } from './debug.js'; // TODO(Dominik): remove before the course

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

function save() {
  if (!saveState(state)) toast('Attenzione: non riesco a salvare i progressi su questo browser.');
}

function toast(msg, ms = 2400) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.hidden = true; }, ms);
}

function pushScore() {
  if (!state.name) return;
  submitScore({
    playerId: state.playerId, name: state.name, totalCoins: state.totalEarned,
    avgCoins: averageCoins(state), farmers: state.farmersServed,
  }).catch(() => {});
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

// ------------------------------------------------------------ name picker
function pickName(canCancel) {
  return new Promise((resolve) => {
    const m = $('#modal');
    const render = () => {
      const choices = nameChoices(3);
      $('#modal-body').innerHTML =
        '<h2>Scegli il tuo nome</h2>' +
        '<p>Nel gioco non usi il tuo vero nome. Scegline uno: lo vedrà la classe nella classifica.</p>';
      const acts = $('#modal-actions');
      acts.innerHTML = '';
      for (const c of choices) {
        const b = document.createElement('button');
        b.className = 'btn name-choice';
        b.textContent = formatName(c);
        b.addEventListener('click', () => { m.hidden = true; resolve(c); });
        acts.appendChild(b);
      }
      const re = document.createElement('button');
      re.className = 'btn olive';
      re.textContent = '🎲 Altri nomi';
      re.addEventListener('click', render);
      acts.appendChild(re);
      if (canCancel) {
        const x = document.createElement('button');
        x.className = 'btn';
        x.textContent = 'Annulla';
        x.addEventListener('click', () => { m.hidden = true; resolve(null); });
        acts.appendChild(x);
      }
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
  openForest: () => onForestPlace(),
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
  const nextPlace = !state.sort.unlocked ? ['lo smistamento', CONFIG.SORT.UNLOCK_COST]
    : !state.lab.unlocked ? ['il frutteto', CONFIG.ORCHARD.UNLOCK_COST]
      : !state.herd.unlocked ? ['il pascolo', CONFIG.HERD.UNLOCK_COST]
        : !state.flock.unlocked ? ['la radura', CONFIG.FLOCK.UNLOCK_COST] : null;
  const tip = state.levels.scanner + state.levels.belt + state.levels.truck === 0
    ? 'Consiglio: nel negozio 🛒 puoi migliorare scanner, scarico e camion.'
    : nextPlace && state.coins >= nextPlace[1] * 0.6
      ? `Con ${nextPlace[1]} monete sblocchi ${nextPlace[0]} sulla mappa 🗺️.`
      : 'Dati migliori o più dati? Nel negozio 🛒 decidi tu.';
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

function showScreen(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  if (id === 'screen-weigh') game.show(); else game.hide();
  if (id === 'screen-sort') sortGame.show(); else sortGame.hide();
  if (id === 'screen-lab') labGame.show(); else labGame.hide();
  if (id === 'screen-herd') herdGame.show(); else herdGame.hide();
  if (id === 'screen-quiz') quizGame.show(); else quizGame.hide();
  if (id === 'screen-flock') flockGame.show(); else flockGame.hide();
  if (id === 'screen-forest') forestGame.show(); else forestGame.hide();
  if (id === 'screen-map') renderMap();
}

function renderMap() {
  const who = state.name ? formatName(state.name) : '';
  const stats = state.farmersServed > 0
    ? ` · ${state.farmersServed} agricoltori · media ${fmt1(averageCoins(state))} 🪙`
    : '';
  $('#map-player').textContent = who + stats;
  renderCoins(false);
  const tm = !!state.testMode;
  const open = state.sort.unlocked || tm;
  const place = $('#place-sort');
  place.classList.toggle('locked', !open);
  place.classList.toggle('buyable', !open);
  $('#place-sort-lock').innerHTML = open ? '' : `Sblocca · ${CONFIG.SORT.UNLOCK_COST} ${svg40(ICON.coin, 14, 'coin-ic')}`;
  place.setAttribute('aria-label', open ? 'Lo smistamento' : `Lo smistamento, si sblocca con ${CONFIG.SORT.UNLOCK_COST} monete`);
  const labOpen = state.lab.unlocked || tm;
  const lab = $('#place-lab');
  lab.classList.toggle('locked', !labOpen);
  lab.classList.toggle('buyable', !labOpen);
  $('#place-lab-lock').innerHTML = labOpen ? '' : `Sblocca · ${CONFIG.ORCHARD.UNLOCK_COST} ${svg40(ICON.coin, 14, 'coin-ic')}`;
  lab.setAttribute('aria-label', labOpen ? 'Il frutteto' : `Il frutteto, si sblocca con ${CONFIG.ORCHARD.UNLOCK_COST} monete`);
  const herdOpen = state.herd.unlocked || tm;
  const barn = $('#place-barn');
  barn.classList.toggle('locked', !herdOpen);
  barn.classList.toggle('buyable', !herdOpen);
  $('#place-barn-lock').innerHTML = herdOpen ? '' : `Sblocca · ${CONFIG.HERD.UNLOCK_COST} ${svg40(ICON.coin, 14, 'coin-ic')}`;
  barn.setAttribute('aria-label', herdOpen ? 'Il pascolo' : `Il pascolo, si sblocca con ${CONFIG.HERD.UNLOCK_COST} monete`);
  const flockOpen = state.flock.unlocked || tm;
  const flock = $('#place-flock');
  flock.classList.toggle('locked', !flockOpen);
  flock.classList.toggle('buyable', !flockOpen);
  $('#place-flock-lock').innerHTML = flockOpen ? '' : `Sblocca · ${CONFIG.FLOCK.UNLOCK_COST} ${svg40(ICON.coin, 14, 'coin-ic')}`;
  flock.setAttribute('aria-label', flockOpen ? 'La radura' : `La radura, si sblocca con ${CONFIG.FLOCK.UNLOCK_COST} monete`);
  const forestOpen = state.forest.unlocked || flockComplete(state.flock) || sheetApp.unlockAllLevels();
  const forest = $('#place-forest');
  forest.classList.toggle('locked', !forestOpen);
  forest.classList.toggle('buyable', !forestOpen);
  $('#place-forest-lock').innerHTML = forestOpen ? '' : 'Dopo: La radura';
  forest.setAttribute('aria-label', forestOpen ? 'Il bosco' : 'Il bosco, si sblocca completando La radura');
  // the valley picture: day or dusk, with the places that are open
  const night = isNight();
  $('#map-img').src = `assets/map/map-${night ? 'night' : 'day'}-s${open ? 1 : 0}l${labOpen ? 1 : 0}.png?v=${VERSION}`;
  $('#screen-map').classList.toggle('night', night);
  $('#map-time').innerHTML = svg40(night ? ICON.sun : ICON.moon, 26);
  $('#map-time').setAttribute('aria-label', night ? 'Passa al giorno' : 'Passa alla notte');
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

async function onSortPlace() {
  if (!state.sort.unlocked && !state.testMode) {
    const cost = CONFIG.SORT.UNLOCK_COST;
    if (state.coins < cost) {
      toast(`Lo smistamento si sblocca con ${cost} monete. Ne hai ${state.coins}: guadagnale alla pesatura!`, 3200);
      return;
    }
    const ok = await modal(`<h2>Lo smistamento</h2><p>Una nuova stazione della valle: qui il raccolto si divide nei camion giusti. La sblocchi con <b>${cost}</b> monete.</p>`, [
      { label: `Sblocca · ${cost} monete`, value: true, cls: 'primary' },
      { label: 'Non ora', value: false },
    ]);
    if (!ok || state.coins < cost) return;
    state.coins -= cost;
    state.sort.unlocked = true;
    save();
    renderMap();
  }
  showScreen('screen-sort');
  if (!state.sort.seenHelp) { await showSortHelp(); state.sort.seenHelp = true; save(); }
}

function showSortHelp() {
  return modal(sortHelpHTML(), [{ label: 'Capito, si parte!', value: 'ok', cls: 'primary' }]);
}

// Buy a place on the map (once), then open its screen; the help shows the first time.
async function openPlace(key, screen, cost, title, pitch, help) {
  const st = state[key];
  if (!st.unlocked && !state.testMode) {
    if (state.coins < cost) {
      toast(`${title} si sblocca con ${cost} monete. Ne hai ${state.coins}: guadagnale nelle altre stazioni!`, 3200);
      return;
    }
    const ok = await modal(`<h2>${title}</h2><p>${pitch} Lo sblocchi con <b>${cost}</b> monete.</p>`, [
      { label: `Sblocca · ${cost} monete`, value: true, cls: 'primary' },
      { label: 'Non ora', value: false },
    ]);
    if (!ok || state.coins < cost) return;
    state.coins -= cost;
    st.unlocked = true;
    save();
    renderMap();
  }
  showScreen(screen);
  if (!st.seenHelp) { await help(); st.seenHelp = true; save(); }
}
const onLabPlace = () => openPlace('lab', 'screen-lab', CONFIG.ORCHARD.UNLOCK_COST, 'Il frutteto',
  'Le capre del vicino vogliono la frutta: metti i recinti con calma e mettili alla prova sul test.', showLabHelp);
const onHerdPlace = () => openPlace('herd', 'screen-herd', CONFIG.HERD.UNLOCK_COST, 'Il pascolo',
  'Due sfide al pascolo: scegli i dati giusti e addestra il robot pastore!', showHerdHelp);
const onFlockPlace = () => openPlace('flock', 'screen-flock', CONFIG.FLOCK.UNLOCK_COST, 'La radura',
  'Un gregge misterioso pascola vicino al bosco: trova gli assi giusti per scoprire gruppi e intrusi e sbloccare Il bosco!', showFlockHelp);
async function onForestPlace() {
  const unlocked = state.forest.unlocked || flockComplete(state.flock) || sheetApp.unlockAllLevels();
  if (!unlocked) {
    toast('Completa prima La radura (qui accanto!) per sbloccare Il bosco!', 3200);
    return;
  }
  if (!state.forest.unlocked && flockComplete(state.flock)) {
    state.forest.unlocked = true;
    save();
  }
  showScreen('screen-forest');
  if (!state.forest.seenHelp) { await showForestHelp(); state.forest.seenHelp = true; save(); }
}
async function onQuizPlace() {   // open from the start
  showScreen('screen-quiz');
  if (!state.quiz.seenHelp) { await showQuizHelp(); state.quiz.seenHelp = true; save(); }
}
const gotIt = [{ label: 'Capito, si parte!', value: 'ok', cls: 'primary' }];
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
    '<li><b>Muovi i cursori</b> pendenza <em>(slope)</em> e intercetta <em>(intercept)</em> finché la retta passa vicino ai puntini. Oppure, in Impostazioni ⚙️, scegli <b>Trascina la retta</b> e sposta i due pallini alle sue estremità.</li>' +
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

// The shop has one tab per open station (the minigame 2 tab uses no emoji).
// Purchases are scoped to `activeStation` ('weigh' or 'sort') so players cannot accidentally
// buy upgrades for a different station while inside another one (or from the map).
const SHOP_STATION_NAMES = { weigh: 'La pesatura', sort: 'Lo smistamento' };
function openShop(onClose, tab = 'weigh', activeStation = 'map') {
  const tabs = [['weigh', 'Pesatura']];
  if (state.sort.unlocked || state.testMode || activeStation === 'sort') tabs.push(['sort', 'Smistamento']);
  let current = tabs.some((t) => t[0] === tab) ? tab : tabs[0][0];
  const title = () => (current === 'weigh' ? '🛒 Negozio' : 'Negozio');
  const goToStation = (id) => {
    closeSheet();
    if (id === 'weigh') {
      showScreen('screen-weigh');
      if (!state.seenHelp) { showHelp().then(() => { state.seenHelp = true; save(); }); }
    } else if (id === 'sort') {
      onSortPlace();
    }
  };
  openSheet(title(), (body) => {
    const canBuyHere = () => activeStation === current;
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
      const targetName = SHOP_STATION_NAMES[current] || current;
      const hereName = SHOP_STATION_NAMES[activeStation];
      const bar = document.createElement('div');
      bar.className = 'shop-lock-bar';
      if (hereName) {
        bar.innerHTML = `<span>Sei in <b>${hereName}</b>: puoi comprare gli oggetti di <b>${targetName}</b> solo dentro ${targetName}.</span>`;
      } else {
        bar.innerHTML = `<span>Per comprare gli oggetti di <b>${targetName}</b>, entra prima nella stazione.</span>` +
          `<button class="btn primary" id="shop-go-station">Apri ${targetName}</button>`;
        bar.querySelector('#shop-go-station').addEventListener('click', () => goToStation(current));
      }
      body.appendChild(bar);
    };
    const draw = () => {
      body.innerHTML = '';
      if (tabs.length > 1) {
        body.innerHTML =
          `<div class="tabs${tabs.length > 2 ? ' three' : ''}" role="tablist">` +
          tabs.map(([k, label]) => `<button class="btn" role="tab" data-tab="${k}" aria-selected="${current === k}">${label}</button>`).join('') +
          '</div>';
        body.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => {
          current = b.dataset.tab;
          $('#sheet-title').textContent = title();
          draw();
        }));
      }
      renderLockBanner();
      const buyable = canBuyHere();
      const targetName = SHOP_STATION_NAMES[current] || current;
      if (current === 'sort') {
        renderSortShop(body, { state, buy, redraw: draw });
        if (!buyable) {
          body.querySelectorAll('.shop-item .btn').forEach((btn) => {
            if (btn.textContent.trim() !== 'Comprato') {
              btn.disabled = true;
              btn.textContent = `Compra in ${targetName}`;
            }
          });
        }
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
            draw();
          });
        }
        box.appendChild(btn);
        body.appendChild(box);
      }
    };
    draw();
    // Animate the previews while the shop is open.
    const tick = (now) => {
      if ($('#sheet').hidden) return;
      for (const c of body.querySelectorAll('canvas.preview')) drawPreview(c, c.dataset.key, c.dataset.lv === 'secret' ? 'secret' : Number(c.dataset.lv), now);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, onClose);
}

// ------------------------------------------------------------ leaderboard
function openBoard() {
  pushScore();
  openSheet('🏆 Classifica', (body) => {
    let kind = 'rich';
    const draw = async () => {
      body.innerHTML =
        '<div class="tabs" role="tablist">' +
        `<button class="btn" role="tab" data-k="rich" aria-selected="${kind === 'rich'}">Più ricchi</button>` +
        `<button class="btn" role="tab" data-k="precise" aria-selected="${kind === 'precise'}">Più precisi</button>` +
        '</div>' +
        `<p class="sheet-note">${kind === 'rich' ? 'Monete guadagnate in tutto.' : 'Monete medie per agricoltore (dopo almeno ' + CONFIG.MIN_FARMERS_FOR_PRECISION + ' agricoltori).'}</p>` +
        '<div id="board-content">…</div>';
      body.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => { kind = b.dataset.k; draw(); }));
      let res;
      try { res = await fetchBoard(kind); } catch (e) { res = { online: false, note: 'Classifica non raggiungibile', rows: [] }; }
      const box = body.querySelector('#board-content');
      if (!box) return;
      let html = res.note ? `<div class="banner">📡 ${res.note}. Per ora vedi solo te.</div>` : '';
      if (!res.rows.length) {
        html += kind === 'precise'
          ? `<p class="sheet-note">Servi almeno ${CONFIG.MIN_FARMERS_FOR_PRECISION} agricoltori per entrare in questa classifica.</p>`
          : '<p class="sheet-note">Servi il primo agricoltore per entrare in classifica.</p>';
      } else {
        html += '<ol class="board">' + res.rows.map((r, i) =>
          `<li class="${r.isMe ? 'me' : ''}"><span class="rank">${i + 1}</span><span class="who">${formatName(r.name)}</span>` +
          `<span class="val">${kind === 'precise' ? fmt1(r.value) : r.value} 🪙</span></li>`).join('') + '</ol>';
      }
      box.innerHTML = html;
    };
    draw();
  });
}

// ------------------------------------------------------------ settings
function openSettings() {
  openSheet('⚙️ Impostazioni', (body) => {
    body.innerHTML =
      `<div class="settings-row">Il tuo nome nel gioco:<br><b>${formatName(state.name)}</b>` +
      '<button class="btn" id="set-name">Cambia nome</button></div>' +
      '<div class="settings-row"><b>Come muovi la retta</b>' +
      '<div class="choice-row" role="radiogroup" aria-label="Come muovi la retta">' +
      `<button class="btn choice" data-mode="sliders" role="radio" aria-checked="${state.lineMode !== 'drag'}">🎚️ Cursori (pendenza e intercetta)</button>` +
      `<button class="btn choice" data-mode="drag" role="radio" aria-checked="${state.lineMode === 'drag'}">👆 Trascina la retta</button>` +
      '</div></div>' +
      '<div class="settings-row"><b>Modalità test (temporanea)</b><br>' +
      'Sblocca subito tutti i luoghi sulla mappa e tutti i livelli per provare ogni opzione liberamente.' +
      `<button class="btn ${state.testMode ? 'primary' : ''}" id="set-test">${state.testMode ? 'Modalità test: ATTIVA ✔' : 'Attiva modalità test'}</button></div>` +
      '<div class="settings-row">I progressi restano solo su questo telefono (o computer). ' +
      'Nella classifica vanno solo il nome del gioco e il punteggio: niente nome vero, niente email.</div>' +
      '<div class="settings-row">Ricomincia da zero: monete, migliorie e agricoltori serviti tornano a 0, lo smistamento, il frutteto, il pascolo e il bosco si chiudono di nuovo.' +
      '<button class="btn danger" id="set-reset">Ricomincia</button></div>';
    body.querySelectorAll('.choice[data-mode]').forEach((b) => b.addEventListener('click', () => {
      state.lineMode = b.dataset.mode;
      state.lineModeSet = true;
      save();
      body.querySelectorAll('.choice[data-mode]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      game.applyLineMode();
    }));
    body.querySelector('#set-test').addEventListener('click', () => {
      state.testMode = !state.testMode;
      save();
      renderMap();
      labGame.refresh();
      herdGame.refresh();
      quizGame.refresh();
      flockGame.refresh();
      forestGame.refresh();
      closeSheet();
      openSettings();
      toast(state.testMode ? 'Modalità test attiva: tutto sbloccato!' : 'Modalità test spenta.');
    });
    body.querySelector('#set-name').addEventListener('click', async () => {
      const nm = await pickName(true);
      if (nm) { state.name = nm; save(); pushScore(); renderMap(); closeSheet(); openSettings(); }
    });
    body.querySelector('#set-reset').addEventListener('click', async () => {
      const ok = await modal('<h2>Ricominciare?</h2><p>Perdi tutte le monete e le migliorie. Il tuo nome resta lo stesso.</p>', [
        { label: 'Sì, ricomincia', value: true, cls: 'primary' },
        { label: 'No, annulla', value: false },
      ]);
      if (!ok) return;
      const keep = { playerId: state.playerId, name: state.name, lineMode: state.lineMode, lineModeSet: state.lineModeSet, testMode: state.testMode };
      clearState();
      state = { ...defaultState(), ...keep };
      save();
      pushScore();
      game.reset();
      sortGame.reset();
      labGame.reset();
      herdGame.reset();
      quizGame.reset();
      flockGame.reset();
      forestGame.reset();
      closeSheet();
      renderMap();
      toast('Si ricomincia! 🌱');
    });
  });
}

// ------------------------------------------------------------ wiring
$('#place-weigh').addEventListener('click', async () => {
  showScreen('screen-weigh');
  if (!state.seenHelp) { await showHelp(); state.seenHelp = true; save(); }
});
$('#place-sort').addEventListener('click', onSortPlace);
$('#s-back').addEventListener('click', () => showScreen('screen-map'));
$('#s-shop').addEventListener('click', () => openShop(() => sortGame.refresh(), 'sort', 'sort'));
$('#s-help').addEventListener('click', showSortHelp);
$('#s-back').innerHTML = svg40(ICON.map, 26);
$('#s-help').innerHTML = svg40(ICON.help, 26);
$('#s-shop').innerHTML = svg40(ICON.shop, 26);
$('#screen-sort .coin-ic-slot').innerHTML = svg40(ICON.coin, 18, 'coin-ic');
$('#screen-sort .s-levels-ic').innerHTML = svg40(ICON.levels, 20);
$('#place-lab').addEventListener('click', onLabPlace);
$('#place-barn').addEventListener('click', onHerdPlace);
$('#place-quiz').addEventListener('click', onQuizPlace);
$('#place-flock').addEventListener('click', onFlockPlace);
$('#place-forest').addEventListener('click', onForestPlace);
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
$('#btn-shop').addEventListener('click', () => openShop(() => renderMap(), 'weigh', 'map'));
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

if (new URLSearchParams(location.search).has('debug')) {
  state.testMode = true;
  window.fattoriaDebug = { game, sortGame, labGame, herdGame, quizGame, flockGame, forestGame, getState: () => state, save, renderMap };
}

async function boot() {
  showScreen('screen-map');
  if (!state.name) {
    state.name = await pickName(false);
    save();
    renderMap();
  }
  pushScore();
}
boot();
installDebugButton({ getState: () => state, save, renderCoins: (a) => { renderCoins(a); sortGame.refresh(); labGame.refresh(); herdGame.refresh(); flockGame.refresh(); forestGame.refresh(); } }); // TODO(Dominik): remove before the course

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
