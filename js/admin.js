// FattorIA Teacher Admin Website:
// 1. Password-protected detailed ranking sorted by totalEarned, with live coin add/subtract
//    (wallet + total rule) and 20-item valley achievement editor (preserving avatar + ethics).
// 2. Beamer-safe Lecture Passcodes tab.
// 3. Beamer-ready AI Ethics Spiders & 19-Answer Analytics tab + CSV / Full JSON dataset export.
import { CONFIG } from './config.js';
import {
  isOnline, LOCAL_PREVIEW_ADMIN_PASS, applyCoinAdjustment,
  adminListPlayers, adminUpdatePlayer, adminDeletePlayer,
} from './cloud.js';
import { VALLEY_ITEMS, drawValleyPreview } from './valley.js';
import {
  ETHICS_EPOCH,
  ETHICS_QUESTIONS,
  ETHICS_DIMENSIONS,
  ETHICS_ARCHETYPES,
  migrateLegacyEthicsAnswers,
  isValidEthicsAnswers,
  dimensionToPercent,
  matchEthicsArchetypes,
  evaluateEthicsProfile,
  drawEthicsSpiderChart,
  drawFarmerAvatarCanvas,
} from './profile.js';
import {
  tr, isEn, setLang, onLangChange, applyStaticDOM,
  FLAG_IT_SVG, FLAG_EN_SVG, VALLEY_EN,
} from './i18n.js';

const COIN_SVG =
  '<svg class="coin-ic" width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="9.5" fill="#f5ca63" stroke="#22313a" stroke-width="2.4"/>' +
  '<circle cx="12" cy="12" r="6" fill="#ffd978" stroke="#c9932c" stroke-width="1.5"/>' +
  '<rect x="11" y="7.5" width="2" height="9" fill="#b87d1a"/>' +
  '</svg>';

const LECTURE_STATIONS = [
  { id: 'weigh',  lecture: 2, title: 'La pesatura',      titleEn: 'Weighing',      note: 'Regressione lineare · si sblocca anche completando La piazza', noteEn: 'Linear regression · also unlocks by completing The Square' },
  { id: 'sort',   lecture: 3, title: 'Lo smistamento',   titleEn: 'Sorting',       note: 'Alberi decisionali e sensori',                                 noteEn: 'Decision trees & sensors' },
  { id: 'flock',  lecture: 4, title: 'La pulizia dati',  titleEn: 'Data Cleaning', note: 'Sensori rotti, canali inutili, gruppi e intrusi',              noteEn: 'Broken sensors, noise channels, clusters & outliers' },
  { id: 'lab',    lecture: 5, title: 'Il campionamento', titleEn: 'Sampling',      note: 'Training/test, campionamento tra le nuvole e recinti · si sblocca anche completando La pulizia dati', noteEn: 'Train/test sets, cloud sampling & fences · also unlocks by completing Data Cleaning' },
  { id: 'herd',   lecture: 6, title: 'L\'addestramento', titleEn: 'Training',      note: 'Funzioni di perdita (4/4) e robot pastore (RL)',               noteEn: 'Asymmetric loss (4/4) & sheepdog robot (RL)' },
  { id: 'forest', lecture: 7, title: 'La taratura',      titleEn: 'Model Tuning',  note: 'Funghi k-NN, tagli degli alberi, overfitting e modalità ∞ · si sblocca anche completando L\'addestramento', noteEn: 'Mushroom k-NN, tree splits, overfitting & ∞ mode · also unlocks by completing Training' },
  { id: 'farm',   lecture: 8, title: 'La mia fattoria · Parte 1', titleEn: 'My Farm · Part 1', note: '2 campi, Grano tenero, irrigazione, funghi e corvi (dopo Ragno Etica IA e negozio look)', noteEn: '2 fields, Soft Wheat, irrigation, fungi & basic crows (after AI Ethics Spider & look shop)' },
  { id: 'farm2',  lecture: 9, title: 'La mia fattoria · Parte 2', titleEn: 'My Farm · Part 2', note: 'Espansione IA: fotocamera uccelli Train/Test e falsi allarmi, Fragole/Uva/Zafferano e concime', noteEn: 'AI Expansion: Bird AI camera (Train/Test & false alarms), Strawberries/Grapes/Saffron & fertilizer' },
];

const CSV_DIM_COLUMNS = [
  'D1_AI_Dependency',
  'D2_Agri_AI_Openness',
  'D3_Personal_AI_Trust',
  'D4_Future_Optimism',
  'D5_Risk_Awareness',
  'D6_Personal_Privacy_Openness',
  'D7_Human_Control',
  'D8_AI_Empathy',
];

const CLASS_SPIDER_ACCENT = '#1f7a5c';

const $ = (sel) => document.querySelector(sel);
const VALLEY_BY_ID = Object.fromEntries(VALLEY_ITEMS.map((it) => [it.id, it]));
const ARCH_BY_ID = Object.fromEntries(ETHICS_ARCHETYPES.map((a) => [a.id, a]));
const QUESTION_BY_ID = Object.fromEntries(ETHICS_QUESTIONS.map((q) => [q.id, q]));
const valleyName = (vid) => (isEn() && VALLEY_EN[vid] ? VALLEY_EN[vid].name : VALLEY_BY_ID[vid]?.name || vid);
const SESSION_KEY = 'fattoria.adminPass.session';

let adminPass = '';
let allPlayers = [];
let activeTab = 'ranking';
const revealedCodes = new Set();
let inspectedEthicsPlayerId = null;
let lastClassMeanDims = null;
let lastStudentModalSpider = null;
let lastLoadedAt = 0;
let isLoadingPlayers = false;
let inflightLoadPromise = null;

function isAdminAuthed() {
  const dash = $('#admin-dash-view');
  return Boolean(adminPass && dash && !dash.hidden);
}

function formatSyncTime(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleTimeString(isEn() ? 'en-GB' : 'it-IT', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch (e) {
    return '';
  }
}

function renderEthicsSyncStatus() {
  const pill = $('#admin-ethics-sync-status');
  const txt = $('#admin-ethics-sync-text');
  const btn = $('#admin-ethics-refresh');
  if (btn) btn.disabled = isLoadingPlayers;
  if (!pill || !txt) return;
  pill.classList.toggle('is-syncing', isLoadingPlayers);
  const hhmmss = formatSyncTime(lastLoadedAt);
  if (isLoadingPlayers && !hhmmss) {
    txt.textContent = tr('Live · Caricamento…', 'Live · Syncing…');
  } else if (isLoadingPlayers && hhmmss) {
    txt.textContent = tr(`Live · Aggiornamento… (${hhmmss})`, `Live · Syncing… (${hhmmss})`);
  } else if (hhmmss) {
    txt.textContent = tr(`Live · Aggiornato ${hhmmss}`, `Live · Synced ${hhmmss}`);
  } else {
    txt.textContent = 'Live';
  }
}

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function applyAdminLocalStaticDOM() {
  const en = isEn();
  document.querySelectorAll('[data-i18n-it]').forEach((el) => {
    el.textContent = en ? (el.dataset.i18nEn || el.dataset.i18nIt) : el.dataset.i18nIt;
  });
  document.querySelectorAll('[data-i18n-placeholder-it]').forEach((el) => {
    el.setAttribute(
      'placeholder',
      en ? (el.dataset.i18nPlaceholderEn || el.dataset.i18nPlaceholderIt) : el.dataset.i18nPlaceholderIt,
    );
  });
  const tabsEl = $('.admin-tabs');
  if (tabsEl) tabsEl.setAttribute('aria-label', en ? 'Teacher sections' : 'Sezioni docente');
  const archSel = $('#admin-ethics-arch-filter');
  if (archSel) archSel.setAttribute('aria-label', en ? 'Filter by archetype' : 'Filtra per archetipo');
}

function renderLangToggle() {
  const b = $('#admin-lang');
  if (!b) return;
  const en = isEn();
  b.innerHTML = en ? `${FLAG_EN_SVG}<span>EN</span>` : `${FLAG_IT_SVG}<span>IT</span>`;
  b.title = en ? 'Switch to Italian' : 'Passa all\'inglese';
}

function toast(msg, ms = 2600) {
  const t = $('#admin-toast');
  if (!t) return;
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.hidden = true; }, ms);
}

function showModeBanner(el) {
  if (!el) return;
  if (isOnline()) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.innerHTML = tr(
    `Modalità anteprima locale (Supabase non ancora collegato). Password anteprima: <b>${LOCAL_PREVIEW_ADMIN_PASS}</b>. Vedi <code>SUPABASE_SETUP.md</code> per attivare la classifica online.`,
    `Local preview mode (Supabase not configured yet). Preview password: <b>${LOCAL_PREVIEW_ADMIN_PASS}</b>. See <code>SUPABASE_SETUP.md</code> to go live.`,
  );
}

function renderLectureCodes() {
  const box = $('#admin-codes-list');
  if (!box) return;
  box.innerHTML = LECTURE_STATIONS.map((st) => {
    const code = String(CONFIG.LECTURE_CODES[st.id] || '').trim().toUpperCase();
    const shown = revealedCodes.has(st.id);
    const lecLabel = st.bonus ? (isEn() ? st.badgeEn : st.badge) : tr(`Lezione ${st.lecture}`, `Lecture ${st.lecture}`);
    return `<button type="button" class="btn admin-code-card${shown ? ' open' : ''}" data-code-id="${st.id}" aria-expanded="${shown}">` +
      '<div class="admin-code-head">' +
        `<span class="admin-code-lec">${lecLabel}</span>` +
        `<span class="admin-code-action">${shown ? tr('Nascondi', 'Hide') : tr('Mostra codice', 'Show code')}</span>` +
      '</div>' +
      `<div class="admin-code-title">${isEn() ? st.titleEn : st.title}</div>` +
      `<div class="admin-code-note">${isEn() ? st.noteEn : st.note}</div>` +
      `<div class="admin-code-box${shown ? ' revealed' : ''}">${shown ? code : '• • • • • •'}</div>` +
    '</button>';
  }).join('');

  box.querySelectorAll('[data-code-id]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.codeId;
      if (revealedCodes.has(id)) revealedCodes.delete(id);
      else revealedCodes.add(id);
      renderLectureCodes();
    });
  });
}

function switchAdminTab(tab) {
  activeTab = (tab === 'codes' || tab === 'ethics') ? tab : 'ranking';
  if (activeTab !== 'codes') revealedCodes.clear();
  $('#admin-tab-ranking').hidden = activeTab !== 'ranking';
  $('#admin-tab-codes').hidden = activeTab !== 'codes';
  const ethicsTab = $('#admin-tab-ethics');
  if (ethicsTab) ethicsTab.hidden = activeTab !== 'ethics';

  document.querySelectorAll('[data-admin-tab]').forEach((b) => {
    const on = b.dataset.adminTab === activeTab;
    b.setAttribute('aria-selected', String(on));
    b.setAttribute('aria-pressed', String(on));
  });
  if (activeTab === 'ranking' && isAdminAuthed()) {
    renderDashboard();
    maybeRefreshPlayers(1500);
  } else if (activeTab === 'codes') {
    renderLectureCodes();
  } else if (activeTab === 'ethics') {
    renderEthicsTab();
    if (isAdminAuthed()) maybeRefreshPlayers(1500);
  }
}

function setAuthed(ok) {
  $('#admin-login-view').hidden = ok;
  $('#admin-dash-view').hidden = !ok;
  $('#admin-refresh').hidden = !ok;
  $('#admin-logout').hidden = !ok;
  $('#admin-sub').textContent = ok
    ? (isOnline() ? tr('Classifica online attiva', 'Online ranking active') : tr('Anteprima locale', 'Local preview'))
    : tr('Area docente', 'Teacher area');
  if (!ok) {
    revealedCodes.clear();
    closeEthicsModal();
    switchAdminTab('ranking');
  } else {
    renderLectureCodes();
    if (activeTab === 'ethics') renderEthicsTab();
  }
  renderEthicsSyncStatus();
  showModeBanner($('#admin-mode-banner'));
  showModeBanner($('#admin-dash-banner'));
}

async function loadPlayers(silent = false) {
  if (isLoadingPlayers && inflightLoadPromise) {
    const res = await inflightLoadPromise;
    if (!silent && res && !res.ok) {
      toast(res.error || tr('Errore nel caricamento.', 'Error loading data.'));
    }
    return res;
  }
  isLoadingPlayers = true;
  renderEthicsSyncStatus();
  inflightLoadPromise = (async () => {
    try {
      const passSnapshot = adminPass;
      const res = await adminListPlayers(passSnapshot);
      if (passSnapshot !== adminPass) return res;
      if (!res.ok) {
        if (!silent) toast(res.error || tr('Errore nel caricamento.', 'Error loading data.'));
        return res;
      }
      allPlayers = res.players || [];
      lastLoadedAt = Date.now();
      renderDashboard();
      renderEthicsTab();
      if (inspectedEthicsPlayerId && !$('#admin-ethics-modal').hidden) {
        const stillThere = allPlayers.find((p) => p.playerId === inspectedEthicsPlayerId && resolvePlayerEthics(p));
        if (stillThere) openStudentEthicsModal(stillThere.playerId, true);
        else closeEthicsModal();
      }
      return res;
    } catch (err) {
      if (!silent) toast(tr('Errore di rete nel caricamento.', 'Network error loading data.'));
      return { ok: false, error: String(err?.message || err || '') };
    } finally {
      isLoadingPlayers = false;
      inflightLoadPromise = null;
      renderEthicsSyncStatus();
    }
  })();
  return inflightLoadPromise;
}

async function maybeRefreshPlayers(minAgeMs = 2500) {
  if (!isAdminAuthed()) return null;
  if (isLoadingPlayers) return null;
  if (Date.now() - lastLoadedAt < minAgeMs) return null;
  return loadPlayers(true);
}

// ================================================================== TAB 1: RANKING & PLAYER EDITOR

function renderDashboard() {
  const loc = isEn() ? 'en-US' : 'it-IT';
  const totalEarnedSum = allPlayers.reduce((s, p) => s + (p.totalEarned || 0), 0);
  const totalValleySum = allPlayers.reduce((s, p) => s + (p.valley ? p.valley.length : 0), 0);
  $('#st-players').textContent = String(allPlayers.length);
  $('#st-total').textContent = totalEarnedSum.toLocaleString(loc);
  $('#st-valley').textContent = String(totalValleySum);

  const q = ($('#admin-search').value || '').trim().toLowerCase();
  // Preserve true global rank even while filtering by search!
  const ranked = allPlayers.map((p, idx) => ({ ...p, rank: idx + 1 }));
  const shown = q
    ? ranked.filter((p) => p.nameLabel.toLowerCase().includes(q) || (p.nameKey || '').includes(q))
    : ranked;

  $('#admin-count').textContent = shown.length === allPlayers.length
    ? tr(`${allPlayers.length} giocatori`, `${allPlayers.length} players`)
    : tr(`${shown.length} di ${allPlayers.length}`, `${shown.length} of ${allPlayers.length}`);

  const box = $('#admin-list');
  if (!shown.length) {
    box.innerHTML = allPlayers.length
      ? `<p class="sheet-note">${tr('Nessun giocatore trovato con questa ricerca.', 'No players match this search.')}</p>`
      : `<p class="sheet-note">${tr('Nessun account registrato ancora. Appena uno studente crea un account nel gioco, apparirà qui!', 'No accounts registered yet. As soon as a student creates an account in the game, they will appear here!')}</p>`;
    return;
  }

  box.innerHTML = '<ol class="board admin-board">' + shown.map((p, idx) => {
    const rCls = p.rank === 1 ? ' r1' : p.rank === 2 ? ' r2' : p.rank === 3 ? ' r3' : '';
    const coinsVal = Math.round(Number(p.coins) || 0);
    const totalVal = Math.max(0, Math.round(Number(p.totalEarned) || 0));
    const vIcons = p.valley.length
      ? '<div class="board-vlist">' + p.valley.map((vid) => {
        const lbl = esc(valleyName(vid));
        return `<canvas class="board-vic" data-vid="${esc(vid)}" width="44" height="30" title="${lbl}" aria-label="${lbl}"></canvas>`;
      }).join('') + '</div>'
      : `<div class="admin-no-v">${tr('Nessun oggetto nella valle', 'No valley items yet')}</div>`;
    return '<li class="board-row admin-row">' +
      '<div class="admin-row-top">' +
        `<span class="rank${rCls}">${p.rank}</span>` +
        `<canvas class="adm-face" data-aface="${idx}" width="28" height="28" style="width:28px;height:28px;border-radius:6px;image-rendering:pixelated;vertical-align:middle;margin-right:6px;flex:0 0 28px" aria-hidden="true"></canvas>` +
        '<div class="admin-who-col">' +
          `<div class="who">${esc(p.nameLabel)}</div>` +
          '<div class="admin-metrics">' +
            `<span class="admin-metric total">${tr('Totale:', 'Total:')} <b>${totalVal.toLocaleString(loc)}</b> ${COIN_SVG}</span>` +
            `<span class="admin-metric wallet${coinsVal < 0 ? ' is-debt' : ''}">${tr('Portafoglio:', 'Wallet:')} <b>${coinsVal.toLocaleString(loc)}</b> ${COIN_SVG}</span>` +
            `<span class="admin-metric">${tr('Valle:', 'Valley:')} <b>${p.valley.length}/${VALLEY_ITEMS.length}</b></span>` +
          '</div>' +
        '</div>' +
        `<button class="btn primary admin-edit-btn" type="button" data-edit="${esc(p.playerId)}">${tr('Modifica', 'Edit')}</button>` +
      '</div>' +
      vIcons +
    '</li>';
  }).join('') + '</ol>';

  for (const c of box.querySelectorAll('canvas.adm-face')) {
    const p = shown[Number(c.dataset.aface)];
    drawFarmerAvatarCanvas(c, p?.avatar);
  }
  for (const c of box.querySelectorAll('canvas.board-vic')) {
    drawValleyPreview(c, c.dataset.vid, 0.35);
  }
  box.querySelectorAll('[data-edit]').forEach((b) => {
    b.addEventListener('click', () => {
      const p = allPlayers.find((x) => x.playerId === b.dataset.edit);
      if (p) openEditModal(p);
    });
  });
}

function openEditModal(player) {
  const m = $('#admin-modal');
  const body = $('#admin-modal-body');
  const acts = $('#admin-modal-actions');

  let draftCoins = Math.round(Number(player.coins) || 0);
  let draftTotal = Math.max(0, Math.round(Number(player.totalEarned) || 0));
  const draftValley = new Set(player.valley || []);

  const drawModal = () => {
    const loc = isEn() ? 'en-US' : 'it-IT';
    const isDebt = draftCoins < 0;
    body.innerHTML =
      `<h2><canvas class="adm-face" id="ed-face" width="28" height="28" style="width:28px;height:28px;border-radius:6px;image-rendering:pixelated;vertical-align:middle;margin-right:6px;flex:0 0 28px" aria-hidden="true"></canvas>${tr('Modifica', 'Edit')} · ${esc(player.nameLabel)}</h2>` +
      '<div class="admin-edit-summary">' +
        `<div class="stat"><b>${draftTotal.toLocaleString(loc)} ${COIN_SVG}</b><span>${tr('Guadagnate in tutto (classifica)', 'Total earned (ranking)')}</span></div>` +
        `<div class="stat${isDebt ? ' is-debt' : ''}"><b>${draftCoins.toLocaleString(loc)} ${COIN_SVG}</b><span>${isDebt ? tr('Nel portafoglio (in debito)', 'In wallet (in debt)') : tr('Nel portafoglio (attuali)', 'In wallet (current)')}</span></div>` +
      '</div>' +
      '<div class="admin-edit-sec">' +
        `<h3>${tr('Aggiungi o togli monete', 'Add or remove coins')}</h3>` +
        `<p class="admin-hint">${tr('Aggiungere aumenta sia il portafoglio sia il totale. Togliere riduce il portafoglio fino a 0 e scala sempre dal totale (aggiornando la classifica).', 'Adding increases both wallet and total. Subtracting lowers wallet down to 0 and also deducts from total (updating ranking).')}</p>` +
        '<div class="admin-quick-deltas">' +
          '<button type="button" class="btn olive" data-delta="10">+10</button>' +
          '<button type="button" class="btn olive" data-delta="50">+50</button>' +
          '<button type="button" class="btn olive" data-delta="100">+100</button>' +
          '<button type="button" class="btn danger" data-delta="-10">-10</button>' +
          '<button type="button" class="btn danger" data-delta="-50">-50</button>' +
          '<button type="button" class="btn danger" data-delta="-100">-100</button>' +
        '</div>' +
        '<div class="admin-custom-delta">' +
          `<input class="acc-input" id="ed-amt" type="number" min="1" step="1" placeholder="${tr('Quantità (es. 25)', 'Amount (e.g. 25)')}">` +
          `<button type="button" class="btn olive" id="ed-add">${tr('+ Aggiungi', '+ Add')}</button>` +
          `<button type="button" class="btn danger" id="ed-sub">${tr('− Togli', '− Remove')}</button>` +
        '</div>' +
      '</div>' +
      '<div class="admin-edit-sec">' +
        `<h3>${tr(`Oggetti della valle (${draftValley.size}/${VALLEY_ITEMS.length})`, `Valley items (${draftValley.size}/${VALLEY_ITEMS.length})`)}</h3>` +
        '<div class="admin-vgrid">' +
          VALLEY_ITEMS.map((it) => {
            const on = draftValley.has(it.id);
            return `<button type="button" class="btn admin-vpick${on ? ' on' : ''}" data-vid="${esc(it.id)}" aria-pressed="${on}">` +
              `<canvas class="admin-vcan" data-vid="${esc(it.id)}" width="44" height="30" aria-hidden="true"></canvas>` +
              `<span class="admin-vname">${esc(valleyName(it.id))}</span>` +
              `<span class="admin-vcost">${it.cost.toLocaleString(loc)}</span>` +
            '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="code-err" id="ed-err" role="alert"></div>';

    drawFarmerAvatarCanvas(body.querySelector('#ed-face'), player.avatar);
    for (const c of body.querySelectorAll('canvas.admin-vcan')) {
      drawValleyPreview(c, c.dataset.vid, 0.35);
    }

    const applyDelta = (delta) => {
      const d = Math.round(Number(delta) || 0);
      if (!d) return;
      const next = applyCoinAdjustment(draftCoins, draftTotal, d);
      if (draftCoins < 0) {
        draftCoins = d > 0
          ? draftCoins + d
          : (next.coins < 0 ? next.coins : draftCoins);
        draftTotal = next.totalEarned;
      } else {
        draftCoins = next.coins;
        draftTotal = next.totalEarned;
      }
      drawModal();
    };
    body.querySelectorAll('[data-delta]').forEach((b) => {
      b.addEventListener('click', () => applyDelta(Number(b.dataset.delta)));
    });
    body.querySelector('#ed-add').addEventListener('click', () => {
      const v = Math.floor(Number($('#ed-amt').value));
      if (v > 0) applyDelta(v);
    });
    body.querySelector('#ed-sub').addEventListener('click', () => {
      const v = Math.floor(Number($('#ed-amt').value));
      if (v > 0) applyDelta(-v);
    });
    body.querySelectorAll('.admin-vpick').forEach((b) => {
      b.addEventListener('click', () => {
        const vid = b.dataset.vid;
        if (draftValley.has(vid)) draftValley.delete(vid);
        else draftValley.add(vid);
        drawModal();
      });
    });

    acts.innerHTML = '';
    const saveBtn = document.createElement('button');
    saveBtn.className = 'btn primary';
    saveBtn.textContent = tr('Salva e ricalcola classifica', 'Save & recalculate ranking');
    saveBtn.addEventListener('click', async () => {
      saveBtn.disabled = true;
      const orderedValley = VALLEY_ITEMS.map((i) => i.id).filter((id) => draftValley.has(id));
      // Preserve avatar, completed ethics AND partial Winter ethics so admin coin/valley edits never drop spider data!
      const res = await adminUpdatePlayer(adminPass, player.playerId, {
        coins: draftCoins,
        totalEarned: draftTotal,
        valley: orderedValley,
        avatar: player.avatar,
        ethics: player.ethics,
        ethicsPartial: player.ethicsPartial,
      });
      saveBtn.disabled = false;
      if (!res.ok) {
        $('#ed-err').textContent = res.error || tr('Salvataggio non riuscito.', 'Save failed.');
        return;
      }
      m.hidden = true;
      await loadPlayers(true);
      toast(tr(`Aggiornato ${player.nameLabel}!`, `Updated ${player.nameLabel}!`));
    });

    const delBtn = document.createElement('button');
    delBtn.className = 'btn danger';
    delBtn.textContent = tr('Elimina giocatore', 'Delete player');
    delBtn.addEventListener('click', async () => {
      if (!confirm(tr(`Eliminare definitivamente ${player.nameLabel} dalla classifica?`, `Permanently delete ${player.nameLabel} from the ranking?`))) return;
      delBtn.disabled = true;
      const res = await adminDeletePlayer(adminPass, player.playerId);
      delBtn.disabled = false;
      if (!res.ok) {
        $('#ed-err').textContent = res.error || tr('Impossibile eliminare il giocatore.', 'Could not delete player.');
        return;
      }
      m.hidden = true;
      await loadPlayers(true);
      toast(tr(`Eliminato ${player.nameLabel}.`, `Deleted ${player.nameLabel}.`));
    });

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn';
    cancelBtn.textContent = tr('Chiudi', 'Close');
    cancelBtn.addEventListener('click', () => { m.hidden = true; });

    acts.append(saveBtn, delBtn, cancelBtn);
  };

  drawModal();
  m.hidden = false;
}

// ================================================================== TAB 3: AI ETHICS SPIDERS, BEAMER OVERVIEW & DATASET EXPORT

function extractNormalizedAnswers(rawEthics) {
  if (!rawEthics || typeof rawEthics !== 'object') return null;
  let candidate = null;
  if (Array.isArray(rawEthics.answers)) {
    candidate = migrateLegacyEthicsAnswers(rawEthics.answers).map((v) => Number(v));
  } else if (rawEthics.answersByQuestion && typeof rawEthics.answersByQuestion === 'object') {
    candidate = ETHICS_QUESTIONS.map((q) => Number(rawEthics.answersByQuestion[q.id]));
  }
  return isValidEthicsAnswers(candidate) ? candidate : null;
}

function resolvePlayerEthics(player) {
  const raw = player?.ethics;
  if (!raw || typeof raw !== 'object') return null;
  if (raw.epoch !== undefined && Number(raw.epoch) < ETHICS_EPOCH) return null;

  const answers = extractNormalizedAnswers(raw);
  const ev = answers ? evaluateEthicsProfile(answers) : null;

  let dims = null;
  let percentages = null;
  let primaryArch = null;
  let primarySimilarity = 0;
  let secondaryArch = null;
  let secondarySimilarity = 0;
  let mostInfluential = null;
  let mostInfluentialQuestionId = raw.mostInfluentialQuestionId || null;

  if (ev) {
    dims = ev.dims;
    percentages = ev.percentages;
    primaryArch = ev.primary.archetype;
    primarySimilarity = ev.primary.similarity;
    secondaryArch = ev.secondary.archetype;
    secondarySimilarity = ev.secondary.similarity;
    mostInfluential = ev.influential.mostInfluential;
    mostInfluentialQuestionId = mostInfluential ? mostInfluential.question.id : null;
  } else if (
    Array.isArray(raw.dims)
    && raw.dims.length === ETHICS_DIMENSIONS.length
    && raw.dims.every((v) => Number.isFinite(Number(v)))
  ) {
    dims = raw.dims.map((v) => Math.min(5, Math.max(1, Number(v))));
    percentages = dims.map(dimensionToPercent);
    const ranked = matchEthicsArchetypes(dims);
    primaryArch = ARCH_BY_ID[raw.primaryArchetypeId] || ranked[0].archetype;
    primarySimilarity = Number.isFinite(Number(raw.primarySimilarity))
      ? Number(raw.primarySimilarity)
      : ranked[0].similarity;
    secondaryArch = ARCH_BY_ID[raw.secondaryArchetypeId] || ranked[1].archetype;
    secondarySimilarity = Number.isFinite(Number(raw.secondarySimilarity))
      ? Number(raw.secondarySimilarity)
      : ranked[1].similarity;
  } else {
    return null;
  }

  const answersByQuestion = {};
  if (answers) {
    ETHICS_QUESTIONS.forEach((q, idx) => {
      answersByQuestion[q.id] = answers[idx];
    });
  } else if (raw.answersByQuestion && typeof raw.answersByQuestion === 'object') {
    Object.assign(answersByQuestion, raw.answersByQuestion);
  }

  const updatedAt = typeof raw.updatedAt === 'string' && raw.updatedAt.trim()
    ? raw.updatedAt.trim()
    : null;

  const exportEthics = {
    status: 'complete',
    epoch: ETHICS_EPOCH,
    version: raw.version || 2,
    updatedAt,
    answers: answers ? answers.slice() : null,
    answersByQuestion: Object.keys(answersByQuestion).length ? answersByQuestion : null,
    dims: dims.map((d) => Number(d.toFixed(4))),
    percentages: percentages.map((p) => Number(p.toFixed(2))),
    primaryArchetypeId: primaryArch.id,
    primaryArchetypeEn: primaryArch.canonicalNameEn,
    primaryPlayfulEn: primaryArch.playfulNameEn,
    primarySimilarity: Number(primarySimilarity.toFixed(2)),
    secondaryArchetypeId: secondaryArch.id,
    secondaryArchetypeEn: secondaryArch.canonicalNameEn,
    secondarySimilarity: Number(secondarySimilarity.toFixed(2)),
    mostInfluentialQuestionId,
  };

  return {
    updatedAt,
    answers,
    answersByQuestion,
    dims,
    percentages,
    primaryArch,
    primarySimilarity,
    secondaryArch,
    secondarySimilarity,
    mostInfluential,
    mostInfluentialQuestionId,
    exportEthics,
  };
}

function resolveAdminPartialEthics(player) {
  const part = player?.ethicsPartial;
  if (!part || typeof part !== 'object') return null;
  if (Number(part.epoch || 0) < ETHICS_EPOCH) return null;
  if (!Array.isArray(part.answers)) return null;
  const answers = Array.from({ length: ETHICS_QUESTIONS.length }, (_, i) => {
    const v = part.answers[i];
    return Number.isInteger(v) && v >= 1 && v <= 5 ? v : null;
  });
  const answeredCount = answers.filter((v) => v !== null).length;
  if (answeredCount <= 0 || answeredCount >= ETHICS_QUESTIONS.length) return null;
  return {
    epoch: ETHICS_EPOCH,
    answeredCount,
    total: ETHICS_QUESTIONS.length,
    answers,
  };
}

function buildClassEthicsDataset() {
  const entries = allPlayers.map((player) => {
    const resolved = resolvePlayerEthics(player);
    const partial = resolved ? null : resolveAdminPartialEthics(player);
    return { player, resolved, partial };
  });

  // Sort completed accounts first, then in-progress Winter accounts (highest X/19 first), then alphabetically
  const sortedEntries = entries.slice().sort((a, b) => {
    const aDone = Boolean(a.resolved);
    const bDone = Boolean(b.resolved);
    if (aDone !== bDone) return aDone ? -1 : 1;
    if (!aDone && !bDone) {
      const aCnt = a.partial?.answeredCount || 0;
      const bCnt = b.partial?.answeredCount || 0;
      if (aCnt !== bCnt) return bCnt - aCnt;
    }
    const ak = (a.player.nameKey || a.player.nameLabel || '').toLowerCase();
    const bk = (b.player.nameKey || b.player.nameLabel || '').toLowerCase();
    return ak.localeCompare(bk);
  });

  const completedEntries = sortedEntries.filter((e) => Boolean(e.resolved));
  const pendingEntries = sortedEntries.filter((e) => !e.resolved);
  const inProgressEntries = pendingEntries.filter((e) => Boolean(e.partial));
  const completedCount = completedEntries.length;
  const inProgressCount = inProgressEntries.length;
  const totalAccounts = sortedEntries.length;

  const archetypeCounts = {};
  ETHICS_ARCHETYPES.forEach((a) => { archetypeCounts[a.id] = 0; });

  let classMeanDims = null;
  let highestDimIdx = 0;
  let lowestDimIdx = 0;

  // Class Spider analytics strictly average ONLY completed 19/19 Spiders!
  if (completedCount > 0) {
    const sums = new Array(ETHICS_DIMENSIONS.length).fill(0);
    for (const { resolved } of completedEntries) {
      archetypeCounts[resolved.primaryArch.id] = (archetypeCounts[resolved.primaryArch.id] || 0) + 1;
      for (let d = 0; d < ETHICS_DIMENSIONS.length; d++) {
        sums[d] += resolved.dims[d];
      }
    }
    classMeanDims = sums.map((s) => s / completedCount);
    for (let d = 1; d < classMeanDims.length; d++) {
      if (classMeanDims[d] > classMeanDims[highestDimIdx]) highestDimIdx = d;
      if (classMeanDims[d] < classMeanDims[lowestDimIdx]) lowestDimIdx = d;
    }
  }

  const sortedArchetypes = ETHICS_ARCHETYPES.map((arch) => ({
    arch,
    count: archetypeCounts[arch.id] || 0,
    pct: completedCount > 0 ? ((archetypeCounts[arch.id] || 0) / completedCount) * 100 : 0,
  })).sort((a, b) => (b.count - a.count) || (a.arch.num - b.arch.num));

  return {
    sortedEntries,
    completedEntries,
    pendingEntries,
    inProgressEntries,
    totalAccounts,
    completedCount,
    inProgressCount,
    classMeanDims,
    archetypeCounts,
    sortedArchetypes,
    highestDimIdx,
    lowestDimIdx,
  };
}

function formatEthicsTimestamp(iso) {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return String(iso);
  try {
    return dt.toLocaleString(isEn() ? 'en-GB' : 'it-IT', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch (e) {
    return iso;
  }
}

function csvCell(val) {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerBlobDownload(filename, mimeType, content) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function downloadEthicsCSV() {
  const ds = buildClassEthicsDataset();
  const questionCols = ETHICS_QUESTIONS.map((q) => q.id);
  const headers = [
    'player_id',
    'name_key',
    'name_label',
    'status',
    'answered_count',
    'quiz_completed',
    'updated_at',
    'primary_archetype_id',
    'primary_archetype_en',
    'primary_playful_en',
    'primary_similarity_pct',
    'secondary_archetype_id',
    'secondary_archetype_en',
    'most_influential_q',
    ...CSV_DIM_COLUMNS,
    ...questionCols,
  ];

  const rows = [headers.join(',')];
  for (const { player, resolved, partial } of ds.sortedEntries) {
    if (resolved) {
      const dimVals = resolved.dims.map((d) => d.toFixed(4));
      const qVals = ETHICS_QUESTIONS.map((q, idx) => {
        if (resolved.answers && Number.isInteger(resolved.answers[idx])) return String(resolved.answers[idx]);
        const byQ = resolved.answersByQuestion?.[q.id];
        return Number.isInteger(Number(byQ)) ? String(byQ) : '';
      });
      rows.push([
        csvCell(player.playerId),
        csvCell(player.nameKey || ''),
        csvCell(player.nameLabel || ''),
        'complete',
        String(ETHICS_QUESTIONS.length),
        'true',
        csvCell(resolved.updatedAt || ''),
        csvCell(resolved.primaryArch.id),
        csvCell(resolved.primaryArch.canonicalNameEn),
        csvCell(resolved.primaryArch.playfulNameEn),
        csvCell(resolved.primarySimilarity.toFixed(2)),
        csvCell(resolved.secondaryArch.id),
        csvCell(resolved.secondaryArch.canonicalNameEn),
        csvCell(resolved.mostInfluentialQuestionId || ''),
        ...dimVals,
        ...qVals,
      ].join(','));
    } else if (partial && partial.answeredCount > 0) {
      const emptyMetaAndDims = new Array(8 + CSV_DIM_COLUMNS.length).fill('');
      const qVals = ETHICS_QUESTIONS.map((_, idx) => {
        const v = partial.answers[idx];
        return Number.isInteger(v) && v >= 1 && v <= 5 ? String(v) : '';
      });
      rows.push([
        csvCell(player.playerId),
        csvCell(player.nameKey || ''),
        csvCell(player.nameLabel || ''),
        'partial',
        String(partial.answeredCount),
        'false',
        ...emptyMetaAndDims,
        ...qVals,
      ].join(','));
    } else {
      const emptyEthics = new Array(headers.length - 6).fill('');
      rows.push([
        csvCell(player.playerId),
        csvCell(player.nameKey || ''),
        csvCell(player.nameLabel || ''),
        'pending',
        '0',
        'false',
        ...emptyEthics,
      ].join(','));
    }
  }

  // Prepend UTF-8 BOM (\uFEFF) so Excel opens Italian accents cleanly!
  const csvContent = '\uFEFF' + rows.join('\r\n') + '\r\n';
  triggerBlobDownload('fattoria_ai_ethics_spiders.csv', 'text/csv;charset=utf-8', csvContent);
  toast(tr(
    `CSV scaricato (${ds.completedCount} completi, ${ds.inProgressCount} in corso su ${ds.totalAccounts})!`,
    `CSV downloaded (${ds.completedCount} complete, ${ds.inProgressCount} partial of ${ds.totalAccounts})!`,
  ));
}

function downloadEthicsJSON() {
  const ds = buildClassEthicsDataset();
  const payload = {
    exportedAt: new Date().toISOString(),
    ethicsEpoch: ETHICS_EPOCH,
    totalAccounts: ds.totalAccounts,
    completedCount: ds.completedCount,
    inProgressCount: ds.inProgressCount,
    dimensionsMeta: ETHICS_DIMENSIONS,
    questionsMeta: ETHICS_QUESTIONS,
    classAverageDims: ds.classMeanDims ? ds.classMeanDims.map((d) => Number(d.toFixed(4))) : null,
    archetypeCounts: ds.archetypeCounts,
    players: ds.sortedEntries.map(({ player, resolved, partial }) => {
      const status = resolved ? 'complete' : (partial ? 'partial' : 'pending');
      const answeredCount = resolved ? ETHICS_QUESTIONS.length : (partial ? partial.answeredCount : 0);
      const partialExport = partial
        ? {
            status: 'partial',
            epoch: ETHICS_EPOCH,
            answeredCount: partial.answeredCount,
            total: partial.total,
            updatedAt: null,
            answers: partial.answers.slice(),
            answersByQuestion: Object.fromEntries(ETHICS_QUESTIONS.map((q, i) => [q.id, partial.answers[i]])),
            dims: null,
            percentages: null,
            primaryArchetypeId: null,
            secondaryArchetypeId: null,
            mostInfluentialQuestionId: null,
          }
        : null;
      return {
        playerId: player.playerId,
        nameKey: player.nameKey || '',
        nameLabel: player.nameLabel,
        status,
        answeredCount,
        quizCompleted: Boolean(resolved),
        coins: player.coins ?? 0,
        totalEarned: player.totalEarned ?? 0,
        avatar: player.avatar || null,
        ethics: resolved ? resolved.exportEthics : partialExport,
        ethicsPartial: partial ? { ...partial } : null,
      };
    }),
  };

  triggerBlobDownload(
    'fattoria_ai_ethics_spiders.json',
    'application/json;charset=utf-8',
    JSON.stringify(payload, null, 2),
  );
  toast(tr(
    `JSON completo scaricato (${ds.completedCount} completi, ${ds.inProgressCount} in corso, ${ds.totalAccounts} account)!`,
    `Full JSON downloaded (${ds.completedCount} complete, ${ds.inProgressCount} partial, ${ds.totalAccounts} accounts)!`,
  ));
}

function dimRoleClass(dimId) {
  if (dimId === 'D2') return ' agri';
  if (dimId === 'D3' || dimId === 'D6') return ' pers';
  return '';
}

function dimBarColor(dimId) {
  if (dimId === 'D2') return '#1f7a5c';
  if (dimId === 'D3' || dimId === 'D6') return '#b85635';
  return '#3e6d7d';
}

function renderEthicsArchFilter(ds) {
  const sel = $('#admin-ethics-arch-filter');
  if (!sel) return;
  const prev = sel.value;
  const en = isEn();
  const opts = [
    `<option value="">${esc(tr('Tutti gli archetipi', 'All personality types'))} (${ds.completedCount})</option>`,
  ];
  for (const { arch, count } of ds.sortedArchetypes) {
    if (count === 0 && prev !== arch.id) continue;
    const pName = en ? arch.playfulNameEn : arch.playfulName;
    const cName = en ? arch.canonicalNameEn : arch.canonicalName;
    opts.push(`<option value="${esc(arch.id)}">${esc(pName)} · ${esc(cName)} (${count})</option>`);
  }
  const nextHTML = opts.join('');
  if (sel.dataset.lastHtml !== nextHTML) {
    sel.innerHTML = nextHTML;
    sel.dataset.lastHtml = nextHTML;
  }
  if (prev && [...sel.options].some((o) => o.value === prev)) {
    sel.value = prev;
  } else {
    sel.value = '';
  }
}

function renderEthicsOverview(ds) {
  const box = $('#admin-ethics-overview');
  if (!box) return;
  const en = isEn();
  const prevZeroOpen = Boolean(box.querySelector('details.adm-zero-archs')?.open);

  if (ds.completedCount === 0) {
    lastClassMeanDims = null;
    const inProgBanner = ds.inProgressCount > 0
      ? `<div style="margin-bottom:8px;padding:7px 11px;border-radius:10px;background:#e6f6ec;border:1.5px solid #2e8555;color:#185a37;font-size:13.5px;font-weight:700">${tr(
          `Domande invernali in corso: ${ds.inProgressCount} su ${ds.totalAccounts} studenti hanno già iniziato il nuovo Spider (2 domande ogni Inverno)!`,
          `Winter questions in progress: ${ds.inProgressCount} of ${ds.totalAccounts} students have already started the new Spider (2 questions each Winter)!`,
        )}</div>`
      : '';
    box.innerHTML =
      '<div class="admin-panel">' +
        `<h2>${tr('Panoramica Classe (Proiettore)', 'Class Overview (Beamer)')}</h2>` +
        inProgBanner +
        `<p class="admin-note" style="margin-bottom:0">${tr(
          `Nessuno dei <b>${ds.totalAccounts}</b> account registrati ha ancora completato tutte le 19 risposte invernali dello Spider Etica IA. Appena almeno uno studente raggiunge <b>19/19</b>, qui appariranno il <b>Ragno Medio a 8 Assi della Classe</b>, la distribuzione degli archetipi e il confronto Agri-IA vs Vita Personale!`,
          `None of the <b>${ds.totalAccounts}</b> registered accounts has completed all 19 Winter AI Ethics Spider questions yet. As soon as at least one student reaches <b>19/19</b>, the live <b>Class-Average 8-Axis Spider Diagram</b>, archetype distribution, and Agri-AI vs. Personal Life comparison will appear here!`,
        )}</p>` +
      '</div>';
    return;
  }

  lastClassMeanDims = ds.classMeanDims.slice();
  const completionPct = ds.totalAccounts > 0 ? Math.round((ds.completedCount / ds.totalAccounts) * 100) : 100;
  const topArchEntry = ds.sortedArchetypes[0];
  const tiedTop = ds.sortedArchetypes.filter((x) => x.count === topArchEntry.count && x.count > 0);
  const topPlayful = en ? topArchEntry.arch.playfulNameEn : topArchEntry.arch.playfulName;
  const topCanon = en ? topArchEntry.arch.canonicalNameEn : topArchEntry.arch.canonicalName;
  const topSub = tiedTop.length > 1
    ? tr(
      `${topArchEntry.count} studenti (${Math.round(topArchEntry.pct)}%) · pari merito (${tiedTop.length})`,
      `${topArchEntry.count} students (${Math.round(topArchEntry.pct)}%) · ${tiedTop.length}-way tie`,
    )
    : tr(
      `${topCanon} · ${topArchEntry.count} (${Math.round(topArchEntry.pct)}%)`,
      `${topCanon} · ${topArchEntry.count} (${Math.round(topArchEntry.pct)}%)`,
    );

  const hiDim = ETHICS_DIMENSIONS[ds.highestDimIdx];
  const loDim = ETHICS_DIMENSIONS[ds.lowestDimIdx];
  const hiScore = ds.classMeanDims[ds.highestDimIdx];
  const loScore = ds.classMeanDims[ds.lowestDimIdx];

  // Agri-AI (D2, idx 1) vs Personal Trust (D3, idx 2) & Personal Data (D6, idx 5)
  const d2Agri = ds.classMeanDims[1];
  const d3Trust = ds.classMeanDims[2];
  const d6Priv = ds.classMeanDims[5];
  const deltaTrust = d2Agri - d3Trust;
  const deltaPriv = d2Agri - d6Priv;
  const fmtSigned = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}`;

  const presentArchs = ds.sortedArchetypes.filter((a) => a.count > 0);
  const zeroArchs = ds.sortedArchetypes.filter((a) => a.count === 0);

  const archBarsHTML = presentArchs.map(({ arch, count, pct }) => {
    const pName = en ? arch.playfulNameEn : arch.playfulName;
    const cName = en ? arch.canonicalNameEn : arch.canonicalName;
    return '<div class="adm-arch-row">' +
      '<div class="adm-arch-top">' +
        '<span class="adm-arch-title">' +
          `<span class="adm-arch-dot" style="background:${arch.accent}"></span>` +
          `<b>${esc(pName)}</b>` +
          `<span class="adm-arch-canon">(${esc(cName)})</span>` +
        '</span>' +
        `<span class="adm-arch-cnt">${count} · ${pct.toFixed(0)}%</span>` +
      '</div>' +
      '<div class="adm-bar-track">' +
        `<div class="adm-bar-fill" style="width:${Math.max(4, pct).toFixed(1)}%;background:${arch.accent}"></div>` +
      '</div>' +
    '</div>';
  }).join('');

  const zeroArchsHTML = zeroArchs.length
    ? `<details class="adm-zero-archs"${prevZeroOpen ? ' open' : ''}>` +
        `<summary>${tr(`Archetipi con 0 studenti (${zeroArchs.length})`, `Archetypes with 0 students (${zeroArchs.length})`)}</summary>` +
        '<div class="adm-zero-chips">' +
          zeroArchs.map(({ arch }) =>
            `<span class="adm-zero-chip">${esc(en ? arch.playfulNameEn : arch.playfulName)} · ${esc(en ? arch.canonicalNameEn : arch.canonicalName)}</span>`,
          ).join('') +
        '</div>' +
      '</details>'
    : '';

  const dimBarsHTML = ETHICS_DIMENSIONS.map((dim, idx) => {
    const mean = ds.classMeanDims[idx];
    const pct = dimensionToPercent(mean);
    const roleCls = dimRoleClass(dim.id);
    const fillCol = dimBarColor(dim.id);
    return '<div class="adm-dim-row">' +
      '<div class="adm-dim-top">' +
        '<span class="adm-dim-name">' +
          `<span class="adm-dim-code${roleCls}">${esc(dim.id)}</span>` +
          `<span>${esc(en ? dim.nameEn : dim.name)}</span>` +
        '</span>' +
        `<span class="adm-dim-val">${mean.toFixed(2)} / 5</span>` +
      '</div>' +
      '<div class="adm-bar-track" title="3.00 = neutral">' +
        '<span class="adm-bar-mid"></span>' +
        `<div class="adm-bar-fill" style="width:${pct.toFixed(1)}%;background:${fillCol}"></div>` +
      '</div>' +
      '<div class="adm-dim-poles">' +
        `<span>1 · ${esc(en ? dim.lowEn : dim.low)}</span>` +
        `<span>5 · ${esc(en ? dim.highEn : dim.high)}</span>` +
      '</div>' +
    '</div>';
  }).join('');

  const completionSub = ds.inProgressCount > 0
    ? tr(
        `${completionPct}% completi · ${ds.inProgressCount} in corso tra gli inverni`,
        `${completionPct}% complete · ${ds.inProgressCount} in progress across Winters`,
      )
    : tr(`${completionPct}% degli account registrati`, `${completionPct}% of registered accounts`);

  box.innerHTML =
    '<div class="adm-ethics-stats">' +
      '<div class="adm-estat">' +
        `<span class="adm-estat-lbl">${tr('Test completati', 'Completed quizzes')}</span>` +
        `<b class="adm-estat-val">${ds.completedCount} / ${ds.totalAccounts}</b>` +
        `<span class="adm-estat-sub">${esc(completionSub)}</span>` +
      '</div>' +
      `<div class="adm-estat" style="box-shadow:var(--frame),var(--drop),inset 0 4px 0 ${topArchEntry.arch.accent}">` +
        `<span class="adm-estat-lbl">${tr('Personalità più comune', 'Most common personality')}</span>` +
        `<b class="adm-estat-val" style="font-size:16.5px">${esc(topPlayful)}</b>` +
        `<span class="adm-estat-sub">${esc(topSub)}</span>` +
      '</div>' +
      '<div class="adm-estat">' +
        `<span class="adm-estat-lbl">${tr('Dimensione più alta', 'Highest class dimension')}</span>` +
        `<b class="adm-estat-val" style="color:#186649;font-size:17px">${esc(hiDim.id)} · ${hiScore.toFixed(2)}/5</b>` +
        `<span class="adm-estat-sub">${esc(en ? hiDim.nameEn : hiDim.name)} (${Math.round(dimensionToPercent(hiScore))}%)</span>` +
      '</div>' +
      '<div class="adm-estat">' +
        `<span class="adm-estat-lbl">${tr('Dimensione più bassa', 'Lowest class dimension')}</span>` +
        `<b class="adm-estat-val" style="color:#8f3c24;font-size:17px">${esc(loDim.id)} · ${loScore.toFixed(2)}/5</b>` +
        `<span class="adm-estat-sub">${esc(en ? loDim.nameEn : loDim.name)} (${Math.round(dimensionToPercent(loScore))}%)</span>` +
      '</div>' +
    '</div>' +

    '<div class="adm-ethics-grid">' +
      '<div class="adm-ethics-card">' +
        `<h3><span>${tr('Ragno Medio della Classe (8 Assi)', 'Class-Average 8-Axis Spider')}</span><span class="admin-count">N = ${ds.completedCount}</span></h3>` +
        `<p class="adm-card-sub">${tr('Media aritmetica 1.00–5.00 su tutte le 8 dimensioni etiche IA (anello centrale = 3.00 neutrale).', 'Arithmetic mean (1.00–5.00) across all 8 AI-ethics dimensions (middle ring = 3.00 neutral).')}</p>` +
        '<div class="adm-spider-stage">' +
          `<canvas id="admin-class-spider" class="adm-spider-cv" aria-label="${esc(tr('Diagramma a ragno medio della classe', 'Class-average spider chart'))}"></canvas>` +
        '</div>' +
        '<div class="adm-contrast-box">' +
          `<div class="adm-contrast-title">${tr('Spunto discussione: Fattoria vs. Vita Personale', 'Lecture talking point: Farm AI vs. Personal Life')}</div>` +
          '<div class="adm-contrast-pills">' +
            `<span class="adm-cpill agri">D2 ${esc(tr('Agri-IA', 'Agri-AI'))}: ${d2Agri.toFixed(2)}</span>` +
            `<span class="adm-cpill pers">D3 ${esc(tr('Fiducia Vita', 'Personal Trust'))}: ${d3Trust.toFixed(2)} (${fmtSigned(deltaTrust)})</span>` +
            `<span class="adm-cpill pers">D6 ${esc(tr('Dati Personali', 'Personal Privacy'))}: ${d6Priv.toFixed(2)} (${fmtSigned(deltaPriv)})</span>` +
          '</div>' +
          `<div>${tr(
            'Confronta quanto la classe si apre ai sensori e alle decisioni IA nei campi (D2) rispetto alle scelte di vita privata (D3) e alla condivisione di dati personali (D6).',
            'Compare how open the class is to delegating crop & sensor decisions to AI (D2) versus trusting AI in personal life (D3) and sharing private personal data (D6).',
          )}</div>` +
        '</div>' +
        '<div style="margin-top:2px">' +
          `<h3 style="margin-bottom:6px"><span>${tr('Distribuzione Archetipi in Classe', 'Class Personality Archetype Distribution')}</span></h3>` +
          `<div class="adm-arch-list">${archBarsHTML}</div>` +
          zeroArchsHTML +
        '</div>' +
      '</div>' +

      '<div class="adm-ethics-card">' +
        `<h3><span>${tr('Medie delle 8 Dimensioni (1.00–5.00)', '8-Dimension Class Averages (1.00–5.00)')}</span></h3>` +
        `<p class="adm-card-sub">${tr('La tacca verticale indica il punto neutrale 3.00. Verde = Agri-IA, Terracotta = Sfera personale.', 'Vertical tick marks neutral 3.00. Green = Agri-AI, Terracotta = Personal sphere.')}</p>` +
        `<div class="adm-dim-list">${dimBarsHTML}</div>` +
      '</div>' +
    '</div>';

  const tabEl = $('#admin-tab-ethics');
  const cv = $('#admin-class-spider');
  if (cv && tabEl && !tabEl.hidden) {
    drawEthicsSpiderChart(cv, lastClassMeanDims, CLASS_SPIDER_ACCENT);
  }
}

function renderEthicsStudentsList(ds) {
  const listEl = $('#admin-ethics-list');
  const countEl = $('#admin-ethics-count');
  if (!listEl || !countEl) return;

  const prevPendingEl = listEl.querySelector('details.adm-pending-box');
  const pendingOpen = prevPendingEl ? prevPendingEl.open : (ds.completedCount === 0 || ds.inProgressCount > 0);

  const en = isEn();
  const q = ($('#admin-ethics-search')?.value || '').trim().toLowerCase();
  const archFilter = $('#admin-ethics-arch-filter')?.value || '';

  const filteredCompleted = ds.completedEntries.filter(({ player, resolved }) => {
    if (archFilter && resolved.primaryArch.id !== archFilter) return false;
    if (!q) return true;
    const hay = [
      player.nameLabel,
      player.nameKey,
      player.playerId,
      resolved.primaryArch.playfulName,
      resolved.primaryArch.playfulNameEn,
      resolved.primaryArch.canonicalName,
      resolved.primaryArch.canonicalNameEn,
    ].join(' ').toLowerCase();
    return hay.includes(q);
  });

  const countParts = filteredCompleted.length === ds.completedCount
    ? tr(`${ds.completedCount} completati su ${ds.totalAccounts}`, `${ds.completedCount} of ${ds.totalAccounts} completed`)
    : tr(`${filteredCompleted.length} mostrati (${ds.completedCount} completati)`, `${filteredCompleted.length} shown (${ds.completedCount} completed)`);
  countEl.textContent = ds.inProgressCount > 0
    ? `${countParts} · ${tr(`${ds.inProgressCount} in corso`, `${ds.inProgressCount} in progress`)}`
    : countParts;

  let completedHTML = '';
  if (!ds.totalAccounts) {
    completedHTML = `<p class="sheet-note">${tr(
      'Nessun account registrato ancora.',
      'No student accounts registered yet.',
    )}</p>`;
  } else if (!ds.completedCount) {
    completedHTML = `<p class="sheet-note">${tr(
      ds.inProgressCount > 0
        ? `Nessuno studente ha ancora raggiunto 19/19 (${ds.inProgressCount} in corso tra gli inverni qui sotto).`
        : 'Nessuno studente ha ancora completato le 19 domande invernali. Vedi sotto l\'elenco degli account in attesa.',
      ds.inProgressCount > 0
        ? `No student has reached 19/19 yet (${ds.inProgressCount} in progress across Winters below).`
        : 'No student has completed the 19 Winter questions yet. See the pending accounts section below.',
    )}</p>`;
  } else if (!filteredCompleted.length) {
    completedHTML = `<p class="sheet-note">${tr(
      'Nessun profilo corrisponde ai filtri selezionati.',
      'No completed profile matches the current search/filter.',
    )}</p>`;
  } else {
    completedHTML = '<div class="adm-stu-list">' + filteredCompleted.map(({ player, resolved }, idx) => {
      const arch = resolved.primaryArch;
      const pName = en ? arch.playfulNameEn : arch.playfulName;
      const cName = en ? arch.canonicalNameEn : arch.canonicalName;
      const ts = formatEthicsTimestamp(resolved.updatedAt);

      const dimPills = ETHICS_DIMENSIONS.map((dim, dIdx) => {
        const val = resolved.dims[dIdx];
        const roleCls = dimRoleClass(dim.id);
        const dTitle = `${dim.id} · ${en ? dim.nameEn : dim.name}: ${val.toFixed(2)} / 5`;
        return `<span class="adm-dpill${roleCls}" title="${esc(dTitle)}"><b>${esc(dim.id)}</b> ${val.toFixed(1)}</span>`;
      }).join('');

      return '<div class="adm-stu-row">' +
        '<div class="adm-stu-top">' +
          `<canvas class="adm-face adm-face-md" data-eface="${idx}" width="38" height="38" aria-hidden="true"></canvas>` +
          '<div class="adm-stu-who">' +
            '<div class="adm-stu-name">' +
              `<span>${esc(player.nameLabel)}</span>` +
              (player.nameKey ? `<span class="adm-stu-key">${esc(player.nameKey)}</span>` : '') +
            '</div>' +
            (ts ? `<div class="adm-stu-meta">${esc(tr('Salvato:', 'Saved:'))} ${esc(ts)}</div>` : '') +
          '</div>' +
          `<span class="adm-arch-badge" style="--arch-col:${arch.accent}">` +
            `<span>${esc(pName)}</span>` +
            `<span style="opacity:0.75;font-weight:600">· ${esc(cName)}</span>` +
            `<span class="adm-arch-sim">${resolved.primarySimilarity.toFixed(0)}%</span>` +
          '</span>' +
          `<button type="button" class="btn primary adm-inspect-btn" data-inspect-ethics="${esc(player.playerId)}">${tr('Vedi ragno e risposte', 'View spider & answers')}</button>` +
        '</div>' +
        `<div class="adm-dpills">${dimPills}</div>` +
      '</div>';
    }).join('') + '</div>';
  }

  const filteredPending = q
    ? ds.pendingEntries.filter(({ player }) =>
      `${player.nameLabel} ${player.nameKey || ''}`.toLowerCase().includes(q))
    : ds.pendingEntries;
  const filteredInProgressCount = filteredPending.filter((e) => Boolean(e.partial)).length;

  const pendingSummaryTxt = filteredInProgressCount > 0
    ? tr(
        `In corso tra gli inverni (${filteredInProgressCount}) e in attesa (${filteredPending.length} totali non ancora a 19/19)`,
        `In progress across Winters (${filteredInProgressCount}) & pending (${filteredPending.length} total not yet at 19/19)`,
      )
    : tr(
        `Account che non hanno ancora completato il test (${filteredPending.length})`,
        `Accounts that haven't completed the test yet (${filteredPending.length})`,
      );

  const pendingHTML = filteredPending.length
    ? `<details class="adm-pending-box"${pendingOpen ? ' open' : ''}>` +
        `<summary>${pendingSummaryTxt}</summary>` +
        '<div class="adm-pending-grid">' +
          filteredPending.map(({ player, partial }, idx) => {
            const progPill = partial
              ? ` <b class="adm-partial-pill" style="display:inline-block;padding:1px 7px;border-radius:999px;background:#e6f6ec;border:1.5px solid #2e8555;color:#185a37;font-size:11.5px;font-weight:700">(${partial.answeredCount}/${partial.total})</b>`
              : '';
            const chipStyle = partial ? ' style="border-color:#2e8555;background:#f4fbf6"' : '';
            return `<span class="adm-pending-chip"${chipStyle}>` +
              `<canvas class="adm-face" data-pface="${idx}" width="24" height="24" style="width:24px;height:24px" aria-hidden="true"></canvas>` +
              `<span>${esc(player.nameLabel)}</span>` +
              progPill +
              (player.nameKey ? `<span class="adm-stu-key">${esc(player.nameKey)}</span>` : '') +
            '</span>';
          }).join('') +
        '</div>' +
      '</details>'
    : '';

  listEl.innerHTML = completedHTML + pendingHTML;

  listEl.querySelectorAll('canvas[data-eface]').forEach((cv) => {
    const entry = filteredCompleted[Number(cv.dataset.eface)];
    if (entry) drawFarmerAvatarCanvas(cv, entry.player.avatar);
  });
  listEl.querySelectorAll('canvas[data-pface]').forEach((cv) => {
    const entry = filteredPending[Number(cv.dataset.pface)];
    if (entry) drawFarmerAvatarCanvas(cv, entry.player.avatar);
  });
  listEl.querySelectorAll('[data-inspect-ethics]').forEach((btn) => {
    btn.addEventListener('click', () => openStudentEthicsModal(btn.dataset.inspectEthics));
  });
}

function renderEthicsTab() {
  if (!$('#admin-tab-ethics')) return;
  renderEthicsSyncStatus();
  const ds = buildClassEthicsDataset();
  renderEthicsArchFilter(ds);
  renderEthicsOverview(ds);
  renderEthicsStudentsList(ds);
}

function closeEthicsModal() {
  const m = $('#admin-ethics-modal');
  if (m) m.hidden = true;
  inspectedEthicsPlayerId = null;
  lastStudentModalSpider = null;
}

function openStudentEthicsModal(playerId, preserveScroll = false) {
  const ds = buildClassEthicsDataset();
  const idx = ds.completedEntries.findIndex((e) => e.player.playerId === playerId);
  if (idx < 0) return;

  const { player, resolved } = ds.completedEntries[idx];
  inspectedEthicsPlayerId = player.playerId;

  const m = $('#admin-ethics-modal');
  const body = $('#admin-ethics-modal-body');
  const acts = $('#admin-ethics-modal-actions');
  if (!m || !body || !acts) return;
  const prevScrollTop = (preserveScroll && !m.hidden) ? body.scrollTop : 0;

  const en = isEn();
  const pArch = resolved.primaryArch;
  const sArch = resolved.secondaryArch;
  const ts = formatEthicsTimestamp(resolved.updatedAt);

  const prevEntry = ds.completedEntries.length > 1
    ? ds.completedEntries[(idx - 1 + ds.completedEntries.length) % ds.completedEntries.length]
    : null;
  const nextEntry = ds.completedEntries.length > 1
    ? ds.completedEntries[(idx + 1) % ds.completedEntries.length]
    : null;

  const infQId = resolved.mostInfluentialQuestionId;
  const infObj = resolved.mostInfluential;
  const infQMeta = infQId ? QUESTION_BY_ID[infQId] : null;
  let infHTML = '';
  if (infObj) {
    const qMeta = infObj.question;
    const ansLbl = en ? infObj.answerLabelEn : infObj.answerLabel;
    const flipNote = infObj.classificationChanging && infObj.newWinnerIfNeutral
      ? tr(
        `Se fosse neutrale (3/5), il profilo passerebbe a <b>${esc(infObj.newWinnerIfNeutral.playfulName)}</b>.`,
        `If answered neutrally (3/5), the profile would shift to <b>${esc(infObj.newWinnerIfNeutral.playfulNameEn)}</b>.`,
      )
      : tr(
        'Domanda che consolida maggiormente il margine rispetto agli altri archetipi.',
        'Question that contributes the largest margin toward this primary archetype.',
      );
    infHTML =
      '<div class="adm-em-archcard" style="--arch-col:#d99116">' +
        `<div class="adm-em-kicker">${tr('Domanda più influente', 'Most influential question')} · ${esc(qMeta.id)}</div>` +
        `<div style="font-weight:700;font-size:13px;line-height:1.3">${esc(en ? qMeta.qEn : qMeta.q)}</div>` +
        `<div style="margin-top:5px;font-size:12.5px"><b>${infObj.answer}/5 · ${esc(ansLbl)}</b> — ${flipNote}</div>` +
      '</div>';
  } else if (infQMeta) {
    const rawAns = resolved.answersByQuestion?.[infQMeta.id];
    const ansTxt = Number.isInteger(Number(rawAns))
      ? `${rawAns}/5 · ${esc(en ? infQMeta.labelsEn[rawAns - 1] : infQMeta.labels[rawAns - 1])}`
      : '';
    infHTML =
      '<div class="adm-em-archcard" style="--arch-col:#d99116">' +
        `<div class="adm-em-kicker">${tr('Domanda più influente', 'Most influential question')} · ${esc(infQMeta.id)}</div>` +
        `<div style="font-weight:700;font-size:13px;line-height:1.3">${esc(en ? infQMeta.qEn : infQMeta.q)}</div>` +
        (ansTxt ? `<div style="margin-top:4px;font-size:12.5px"><b>${ansTxt}</b></div>` : '') +
      '</div>';
  }

  const miniDimsHTML = ETHICS_DIMENSIONS.map((dim, dIdx) => {
    const score = resolved.dims[dIdx];
    const pct = resolved.percentages[dIdx];
    const roleCls = dimRoleClass(dim.id);
    const fillCol = dimBarColor(dim.id);
    return '<div class="adm-dim-row" style="padding:5px 8px">' +
      '<div class="adm-dim-top" style="font-size:12px">' +
        '<span class="adm-dim-name">' +
          `<span class="adm-dim-code${roleCls}">${esc(dim.id)}</span>` +
          `<span>${esc(en ? dim.nameEn : dim.name)}</span>` +
        '</span>' +
        `<span class="adm-dim-val">${score.toFixed(2)} / 5 (${Math.round(pct)}%)</span>` +
      '</div>' +
      '<div class="adm-bar-track" style="height:7px">' +
        '<span class="adm-bar-mid"></span>' +
        `<div class="adm-bar-fill" style="width:${pct.toFixed(1)}%;background:${fillCol}"></div>` +
      '</div>' +
    '</div>';
  }).join('');

  const questionsHTML = ETHICS_QUESTIONS.map((q, qIdx) => {
    const rawVal = resolved.answers
      ? resolved.answers[qIdx]
      : Number(resolved.answersByQuestion?.[q.id]);
    const hasVal = Number.isInteger(rawVal) && rawVal >= 1 && rawVal <= 5;
    const ansLabel = hasVal
      ? `${rawVal}/5 · ${en ? q.labelsEn[rawVal - 1] : q.labels[rawVal - 1]}`
      : tr('N/D', 'N/A');
    const isInf = q.id === infQId;
    const steps = [1, 2, 3, 4, 5].map((n) => {
      const cls = !hasVal ? '' : n === rawVal ? ' exact' : n < rawVal ? ' filled' : '';
      return `<span class="adm-em-step${cls}"></span>`;
    }).join('');

    return `<div class="adm-em-qrow${isInf ? ' influential' : ''}">` +
      '<div class="adm-em-qhead">' +
        '<span class="adm-em-qid">' +
          `<span class="adm-em-qid-pill">${esc(q.id)}</span>` +
          (isInf ? `<span class="adm-em-inf-tag">${tr('★ Più influente', '★ Most influential')}</span>` : '') +
        '</span>' +
        `<span class="adm-em-qans">${esc(ansLabel)}</span>` +
      '</div>' +
      `<div class="adm-em-qtxt">${esc(en ? q.qEn : q.q)}</div>` +
      `<div class="adm-em-scale" aria-hidden="true">${steps}</div>` +
      '<div class="adm-em-poles">' +
        `<span>1 · ${esc(en ? q.minLblEn : q.minLbl)}</span>` +
        `<span>5 · ${esc(en ? q.maxLblEn : q.maxLbl)}</span>` +
      '</div>' +
    '</div>';
  }).join('');

  body.innerHTML =
    '<div class="adm-em-head">' +
      '<canvas class="adm-face adm-face-lg" id="adm-em-face" width="52" height="52" aria-hidden="true"></canvas>' +
      '<div class="adm-em-title">' +
        `<h2><span>${esc(player.nameLabel)}</span>${player.nameKey ? `<span class="adm-stu-key">${esc(player.nameKey)}</span>` : ''}</h2>` +
        `<div class="adm-em-sub">ID: ${esc(player.playerId)}${ts ? ` · ${esc(tr('Aggiornato:', 'Updated:'))} ${esc(ts)}` : ''}</div>` +
      '</div>' +
      (ds.completedEntries.length > 1
        ? '<div class="adm-em-nav">' +
            `<button type="button" class="btn" id="adm-em-prev" title="${esc(prevEntry.player.nameLabel)}">← ${tr('Prec.', 'Prev')}</button>` +
            `<button type="button" class="btn" id="adm-em-next" title="${esc(nextEntry.player.nameLabel)}">${tr('Succ.', 'Next')} →</button>` +
          '</div>'
        : '') +
    '</div>' +

    '<div class="adm-em-topgrid">' +
      '<div style="display:flex;flex-direction:column;gap:8px">' +
        '<div class="adm-spider-stage">' +
          `<canvas id="admin-student-spider" class="adm-spider-cv" aria-label="${esc(player.nameLabel)}"></canvas>` +
        '</div>' +
        `<div class="adm-dim-list">${miniDimsHTML}</div>` +
      '</div>' +

      '<div style="display:flex;flex-direction:column;justify-content:flex-start">' +
        `<div class="adm-em-archcard" style="--arch-col:${pArch.accent}">` +
          `<div class="adm-em-kicker">${tr('Archetipo Primario', 'Primary Archetype')} · ${resolved.primarySimilarity.toFixed(1)}% ${tr('affinità', 'similarity')}</div>` +
          `<div class="adm-em-archname" style="color:${pArch.accent}">${esc(en ? pArch.playfulNameEn : pArch.playfulName)}</div>` +
          `<div class="adm-em-archcanon">${esc(en ? pArch.canonicalNameEn : pArch.canonicalName)}</div>` +
          `<p class="adm-em-archdesc"><b>${esc(en ? pArch.traitsEn : pArch.traits)}</b><br>${esc(en ? pArch.descEn : pArch.desc)}</p>` +
        '</div>' +

        `<div class="adm-em-archcard" style="--arch-col:${sArch.accent}">` +
          `<div class="adm-em-kicker">${tr('Archetipo Secondario', 'Secondary Archetype')} · ${resolved.secondarySimilarity.toFixed(1)}% ${tr('affinità', 'similarity')}</div>` +
          `<div class="adm-em-archname" style="font-size:15px">${esc(en ? sArch.playfulNameEn : sArch.playfulName)}</div>` +
          `<div class="adm-em-archcanon">${esc(en ? sArch.canonicalNameEn : sArch.canonicalName)}</div>` +
        '</div>' +

        infHTML +
      '</div>' +
    '</div>' +

    '<div class="admin-edit-sec" style="margin-bottom:0">' +
      `<h3 style="margin-bottom:8px">${tr('Tutte le 19 risposte del questionario (Q01–Q19)', 'All 19 Questionnaire Answers (Q01–Q19)')}</h3>` +
      `<div class="adm-em-qgrid">${questionsHTML}</div>` +
    '</div>';

  acts.innerHTML = '';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn primary';
  closeBtn.textContent = tr('Chiudi', 'Close');
  closeBtn.addEventListener('click', closeEthicsModal);
  acts.append(closeBtn);

  m.hidden = false;
  if (preserveScroll) body.scrollTop = prevScrollTop;

  drawFarmerAvatarCanvas(body.querySelector('#adm-em-face'), player.avatar);
  lastStudentModalSpider = { dims: resolved.dims.slice(), accent: pArch.accent };
  const spiderCv = body.querySelector('#admin-student-spider');
  if (spiderCv) {
    drawEthicsSpiderChart(spiderCv, lastStudentModalSpider.dims, lastStudentModalSpider.accent);
  }

  const prevBtn = body.querySelector('#adm-em-prev');
  if (prevBtn && prevEntry) {
    prevBtn.addEventListener('click', () => openStudentEthicsModal(prevEntry.player.playerId));
  }
  const nextBtn = body.querySelector('#adm-em-next');
  if (nextBtn && nextEntry) {
    nextBtn.addEventListener('click', () => openStudentEthicsModal(nextEntry.player.playerId));
  }
}

// ------------------------------------------------------------ wiring
$('#admin-login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const pass = $('#admin-pass').value;
  const err = $('#admin-login-err');
  const btn = $('#admin-login-btn');
  if (!pass.trim()) {
    err.textContent = tr('Inserisci la password amministratore.', 'Enter the admin password.');
    return;
  }
  btn.disabled = true;
  err.textContent = '';
  adminPass = pass;
  const res = await loadPlayers(true);
  btn.disabled = false;
  if (!res.ok) {
    adminPass = '';
    err.textContent = res.error || tr('Password errata.', 'Wrong password.');
    $('#admin-pass').select();
    $('#admin-pass').focus();
    return;
  }
  try { sessionStorage.setItem(SESSION_KEY, adminPass); } catch (ex) { /* ignore */ }
  $('#admin-pass').value = '';
  setAuthed(true);
});

$('#admin-refresh').addEventListener('click', async () => {
  const res = await loadPlayers(false);
  if (res && res.ok) toast(tr('Dati aggiornati!', 'Data refreshed!'));
});

const ethicsRefreshBtn = $('#admin-ethics-refresh');
if (ethicsRefreshBtn) {
  ethicsRefreshBtn.addEventListener('click', async () => {
    const res = await loadPlayers(false);
    if (res && res.ok) toast(tr('Ragni aggiornati!', 'Spiders refreshed!'));
  });
}

$('#admin-logout').addEventListener('click', () => {
  adminPass = '';
  allPlayers = [];
  lastLoadedAt = 0;
  try { sessionStorage.removeItem(SESSION_KEY); } catch (ex) { /* ignore */ }
  setAuthed(false);
});

$('#admin-search').addEventListener('input', () => renderDashboard());

const ethicsSearchEl = $('#admin-ethics-search');
if (ethicsSearchEl) {
  ethicsSearchEl.addEventListener('input', () => renderEthicsStudentsList(buildClassEthicsDataset()));
}
const ethicsArchSelEl = $('#admin-ethics-arch-filter');
if (ethicsArchSelEl) {
  ethicsArchSelEl.addEventListener('change', () => renderEthicsStudentsList(buildClassEthicsDataset()));
}
const exportCsvBtn = $('#admin-export-csv');
if (exportCsvBtn) exportCsvBtn.addEventListener('click', downloadEthicsCSV);
const exportJsonBtn = $('#admin-export-json');
if (exportJsonBtn) exportJsonBtn.addEventListener('click', downloadEthicsJSON);

document.querySelectorAll('[data-admin-tab]').forEach((b) => {
  b.addEventListener('click', () => switchAdminTab(b.dataset.adminTab));
});
$('#admin-hide-codes').addEventListener('click', () => {
  revealedCodes.clear();
  renderLectureCodes();
});

// Live auto-refresh when tab/window regains focus, on local preview storage sync, and hands-free on beamer
window.addEventListener('focus', () => {
  maybeRefreshPlayers(2000);
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) maybeRefreshPlayers(2000);
});
window.addEventListener('storage', (e) => {
  if (e.key === 'fattoria.localCloud.v1') maybeRefreshPlayers(400);
});
setInterval(() => {
  if (!document.hidden) maybeRefreshPlayers(10000);
}, 12000);

// Backdrop click & Escape key support for modals
['#admin-modal', '#admin-ethics-modal'].forEach((sel) => {
  const modalEl = $(sel);
  if (!modalEl) return;
  modalEl.addEventListener('click', (e) => {
    if (e.target === modalEl) {
      if (sel === '#admin-ethics-modal') closeEthicsModal();
      else modalEl.hidden = true;
    }
  });
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const em = $('#admin-ethics-modal');
    if (em && !em.hidden) {
      closeEthicsModal();
      return;
    }
    const pm = $('#admin-modal');
    if (pm && !pm.hidden) pm.hidden = true;
  }
});

// Keep responsive spider canvases crisp on projector/window resize
let resizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const ethicsTab = $('#admin-tab-ethics');
    if (ethicsTab && !ethicsTab.hidden && lastClassMeanDims) {
      const cv = $('#admin-class-spider');
      if (cv) drawEthicsSpiderChart(cv, lastClassMeanDims, CLASS_SPIDER_ACCENT);
    }
    const em = $('#admin-ethics-modal');
    if (em && !em.hidden && lastStudentModalSpider) {
      const cv = $('#admin-student-spider');
      if (cv) drawEthicsSpiderChart(cv, lastStudentModalSpider.dims, lastStudentModalSpider.accent);
    }
  }, 120);
});

const langBtn = $('#admin-lang');
if (langBtn) {
  langBtn.addEventListener('click', () => {
    setLang(isEn() ? 'it' : 'en');
  });
}

onLangChange(() => {
  applyStaticDOM();
  applyAdminLocalStaticDOM();
  renderLangToggle();
  renderEthicsSyncStatus();
  const authed = !$('#admin-dash-view').hidden;
  $('#admin-sub').textContent = authed
    ? (isOnline() ? tr('Classifica online attiva', 'Online ranking active') : tr('Anteprima locale', 'Local preview'))
    : tr('Area docente', 'Teacher area');
  showModeBanner($('#admin-mode-banner'));
  showModeBanner($('#admin-dash-banner'));
  if (authed) {
    renderDashboard();
    renderLectureCodes();
    renderEthicsTab();
    if (inspectedEthicsPlayerId && !$('#admin-ethics-modal').hidden) {
      openStudentEthicsModal(inspectedEthicsPlayerId, true);
    }
  }
});

// Restore admin session if still open in this tab
async function bootAdmin() {
  applyStaticDOM();
  applyAdminLocalStaticDOM();
  renderLangToggle();
  setAuthed(false);
  let saved = '';
  try { saved = sessionStorage.getItem(SESSION_KEY) || ''; } catch (e) { /* ignore */ }
  if (saved) {
    adminPass = saved;
    const res = await loadPlayers(true);
    if (res.ok) setAuthed(true);
    else {
      adminPass = '';
      try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
    }
  }
}
bootAdmin();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // When a newly deployed service worker takes over, reload once so admin.html runs the latest code.
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();
  });
  const registerAdminSW = () => {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
      .then((reg) => reg.update())
      .catch(() => {});
  };
  if (document.readyState === 'complete') registerAdminSW();
  else window.addEventListener('load', registerAdminSW);
}

