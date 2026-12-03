// FattorIA Teacher Admin Website: password-protected detailed ranking sorted by totalEarned,
// with live coin add/subtract (wallet + total rule) and 20-item valley achievement editor.
import { CONFIG } from './config.js';
import {
  isOnline, LOCAL_PREVIEW_ADMIN_PASS, applyCoinAdjustment,
  adminListPlayers, adminUpdatePlayer, adminDeletePlayer,
} from './cloud.js';
import { VALLEY_ITEMS, drawValleyPreview } from './valley.js';

const COIN_SVG =
  '<svg class="coin-ic" width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="9.5" fill="#f5ca63" stroke="#22313a" stroke-width="2.4"/>' +
  '<circle cx="12" cy="12" r="6" fill="#ffd978" stroke="#c9932c" stroke-width="1.5"/>' +
  '<rect x="11" y="7.5" width="2" height="9" fill="#b87d1a"/>' +
  '</svg>';

const LECTURE_STATIONS = [
  { id: 'weigh',  lecture: 2, title: 'La pesatura',    note: 'Regressione lineare · si sblocca anche completando La piazza' },
  { id: 'sort',   lecture: 3, title: 'Lo smistamento', note: 'Alberi decisionali e sensori' },
  { id: 'lab',    lecture: 4, title: 'Il frutteto',    note: 'Confini di decisione e overfitting' },
  { id: 'herd',   lecture: 5, title: 'Il pascolo',     note: 'Dataset bilanciati e robot pastore (RL)' },
  { id: 'flock',  lecture: 6, title: 'La radura',      note: 'Assi, gruppi e anomalie nel gregge' },
  { id: 'forest', lecture: 7, title: 'Il bosco',       note: 'Classificazione k-NN dei funghi' },
];

const $ = (sel) => document.querySelector(sel);
const VALLEY_BY_ID = Object.fromEntries(VALLEY_ITEMS.map((it) => [it.id, it]));
const SESSION_KEY = 'fattoria.adminPass.session';

let adminPass = '';
let allPlayers = [];
let activeTab = 'ranking';
const revealedCodes = new Set();

function toast(msg, ms = 2600) {
  const t = $('#admin-toast');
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
  el.innerHTML =
    `Modalità anteprima locale (Supabase non ancora collegato). Password anteprima: <b>${LOCAL_PREVIEW_ADMIN_PASS}</b>. ` +
    'Vedi <code>SUPABASE_SETUP.md</code> per attivare la classifica online.';
}

function renderLectureCodes() {
  const box = $('#admin-codes-list');
  if (!box) return;
  box.innerHTML = LECTURE_STATIONS.map((st) => {
    const code = String(CONFIG.LECTURE_CODES[st.id] || '').trim().toUpperCase();
    const shown = revealedCodes.has(st.id);
    return `<button type="button" class="btn admin-code-card${shown ? ' open' : ''}" data-code-id="${st.id}" aria-expanded="${shown}">` +
      '<div class="admin-code-head">' +
        `<span class="admin-code-lec">Lezione ${st.lecture}</span>` +
        `<span class="admin-code-action">${shown ? 'Nascondi' : 'Mostra codice'}</span>` +
      '</div>' +
      `<div class="admin-code-title">${st.title}</div>` +
      `<div class="admin-code-note">${st.note}</div>` +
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
  activeTab = tab === 'codes' ? 'codes' : 'ranking';
  if (activeTab !== 'codes') revealedCodes.clear();
  $('#admin-tab-ranking').hidden = activeTab !== 'ranking';
  $('#admin-tab-codes').hidden = activeTab !== 'codes';
  document.querySelectorAll('[data-admin-tab]').forEach((b) => {
    const on = b.dataset.adminTab === activeTab;
    b.setAttribute('aria-selected', String(on));
    b.setAttribute('aria-pressed', String(on));
  });
  if (activeTab === 'codes') renderLectureCodes();
}

function setAuthed(ok) {
  $('#admin-login-view').hidden = ok;
  $('#admin-dash-view').hidden = !ok;
  $('#admin-refresh').hidden = !ok;
  $('#admin-logout').hidden = !ok;
  $('#admin-sub').textContent = ok
    ? (isOnline() ? 'Classifica online attiva' : 'Anteprima locale')
    : 'Area docente';
  if (!ok) {
    revealedCodes.clear();
    switchAdminTab('ranking');
  } else {
    renderLectureCodes();
  }
  showModeBanner($('#admin-mode-banner'));
  showModeBanner($('#admin-dash-banner'));
}

async function loadPlayers(silent = false) {
  const res = await adminListPlayers(adminPass);
  if (!res.ok) {
    if (!silent) toast(res.error || 'Errore nel caricamento.');
    return res;
  }
  allPlayers = res.players || [];
  renderDashboard();
  return res;
}

function renderDashboard() {
  const totalEarnedSum = allPlayers.reduce((s, p) => s + (p.totalEarned || 0), 0);
  const totalValleySum = allPlayers.reduce((s, p) => s + (p.valley ? p.valley.length : 0), 0);
  $('#st-players').textContent = String(allPlayers.length);
  $('#st-total').textContent = totalEarnedSum.toLocaleString('it-IT');
  $('#st-valley').textContent = String(totalValleySum);

  const q = ($('#admin-search').value || '').trim().toLowerCase();
  // Preserve true global rank even while filtering by search!
  const ranked = allPlayers.map((p, idx) => ({ ...p, rank: idx + 1 }));
  const shown = q
    ? ranked.filter((p) => p.nameLabel.toLowerCase().includes(q) || (p.nameKey || '').includes(q))
    : ranked;

  $('#admin-count').textContent = shown.length === allPlayers.length
    ? `${allPlayers.length} giocatori`
    : `${shown.length} di ${allPlayers.length}`;

  const box = $('#admin-list');
  if (!shown.length) {
    box.innerHTML = allPlayers.length
      ? '<p class="sheet-note">Nessun giocatore trovato con questa ricerca.</p>'
      : '<p class="sheet-note">Nessun account registrato ancora. Appena uno studente crea un account nel gioco, apparirà qui!</p>';
    return;
  }

  box.innerHTML = '<ol class="board admin-board">' + shown.map((p) => {
    const rCls = p.rank === 1 ? ' r1' : p.rank === 2 ? ' r2' : p.rank === 3 ? ' r3' : '';
    const vIcons = p.valley.length
      ? '<div class="board-vlist">' + p.valley.map((vid) => {
        const info = VALLEY_BY_ID[vid];
        const lbl = info ? info.name : vid;
        return `<canvas class="board-vic" data-vid="${vid}" width="44" height="30" title="${lbl}" aria-label="${lbl}"></canvas>`;
      }).join('') + '</div>'
      : '<div class="admin-no-v">Nessun oggetto nella valle</div>';
    return '<li class="board-row admin-row">' +
      '<div class="admin-row-top">' +
        `<span class="rank${rCls}">${p.rank}</span>` +
        '<div class="admin-who-col">' +
          `<div class="who">${p.nameLabel}</div>` +
          '<div class="admin-metrics">' +
            `<span class="admin-metric total">Totale: <b>${p.totalEarned.toLocaleString('it-IT')}</b> ${COIN_SVG}</span>` +
            `<span class="admin-metric wallet">Portafoglio: <b>${p.coins.toLocaleString('it-IT')}</b> ${COIN_SVG}</span>` +
            `<span class="admin-metric">Valle: <b>${p.valley.length}/${VALLEY_ITEMS.length}</b></span>` +
          '</div>' +
        '</div>' +
        `<button class="btn primary admin-edit-btn" type="button" data-edit="${p.playerId}">Modifica</button>` +
      '</div>' +
      vIcons +
    '</li>';
  }).join('') + '</ol>';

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

  let draftCoins = player.coins;
  let draftTotal = player.totalEarned;
  const draftValley = new Set(player.valley || []);

  const drawModal = () => {
    body.innerHTML =
      `<h2>Modifica · ${player.nameLabel}</h2>` +
      '<div class="admin-edit-summary">' +
        `<div class="stat"><b>${draftTotal.toLocaleString('it-IT')} ${COIN_SVG}</b><span>Guadagnate in tutto (classifica)</span></div>` +
        `<div class="stat"><b>${draftCoins.toLocaleString('it-IT')} ${COIN_SVG}</b><span>Nel portafoglio (attuali)</span></div>` +
      '</div>' +
      '<div class="admin-edit-sec">' +
        '<h3>Aggiungi o togli monete</h3>' +
        '<p class="admin-hint">Aggiungere aumenta sia il portafoglio sia il totale. Togliere riduce il portafoglio fino a 0 e scala sempre dal totale (aggiornando la classifica).</p>' +
        '<div class="admin-quick-deltas">' +
          '<button type="button" class="btn olive" data-delta="10">+10</button>' +
          '<button type="button" class="btn olive" data-delta="50">+50</button>' +
          '<button type="button" class="btn olive" data-delta="100">+100</button>' +
          '<button type="button" class="btn danger" data-delta="-10">-10</button>' +
          '<button type="button" class="btn danger" data-delta="-50">-50</button>' +
          '<button type="button" class="btn danger" data-delta="-100">-100</button>' +
        '</div>' +
        '<div class="admin-custom-delta">' +
          '<input class="acc-input" id="ed-amt" type="number" min="1" step="1" placeholder="Quantità (es. 25)">' +
          '<button type="button" class="btn olive" id="ed-add">+ Aggiungi</button>' +
          '<button type="button" class="btn danger" id="ed-sub">− Togli</button>' +
        '</div>' +
      '</div>' +
      '<div class="admin-edit-sec">' +
        `<h3>Oggetti della valle (${draftValley.size}/${VALLEY_ITEMS.length})</h3>` +
        '<div class="admin-vgrid">' +
          VALLEY_ITEMS.map((it) => {
            const on = draftValley.has(it.id);
            return `<button type="button" class="btn admin-vpick${on ? ' on' : ''}" data-vid="${it.id}" aria-pressed="${on}">` +
              `<canvas class="admin-vcan" data-vid="${it.id}" width="44" height="30" aria-hidden="true"></canvas>` +
              `<span class="admin-vname">${it.name}</span>` +
              `<span class="admin-vcost">${it.cost.toLocaleString('it-IT')}</span>` +
            '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="code-err" id="ed-err" role="alert"></div>';

    for (const c of body.querySelectorAll('canvas.admin-vcan')) {
      drawValleyPreview(c, c.dataset.vid, 0.35);
    }

    const applyDelta = (delta) => {
      const next = applyCoinAdjustment(draftCoins, draftTotal, delta);
      draftCoins = next.coins;
      draftTotal = next.totalEarned;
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
    saveBtn.textContent = 'Salva e ricalcola classifica';
    saveBtn.addEventListener('click', async () => {
      saveBtn.disabled = true;
      const orderedValley = VALLEY_ITEMS.map((i) => i.id).filter((id) => draftValley.has(id));
      const res = await adminUpdatePlayer(adminPass, player.playerId, {
        coins: draftCoins,
        totalEarned: draftTotal,
        valley: orderedValley,
      });
      saveBtn.disabled = false;
      if (!res.ok) {
        $('#ed-err').textContent = res.error || 'Salvataggio non riuscito.';
        return;
      }
      m.hidden = true;
      await loadPlayers(true);
      toast(`Aggiornato ${player.nameLabel}!`);
    });

    const delBtn = document.createElement('button');
    delBtn.className = 'btn danger';
    delBtn.textContent = 'Elimina giocatore';
    delBtn.addEventListener('click', async () => {
      if (!confirm(`Eliminare definitivamente ${player.nameLabel} dalla classifica?`)) return;
      delBtn.disabled = true;
      const res = await adminDeletePlayer(adminPass, player.playerId);
      delBtn.disabled = false;
      if (!res.ok) {
        $('#ed-err').textContent = res.error || 'Impossibile eliminare il giocatore.';
        return;
      }
      m.hidden = true;
      await loadPlayers(true);
      toast(`Eliminato ${player.nameLabel}.`);
    });

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn';
    cancelBtn.textContent = 'Chiudi';
    cancelBtn.addEventListener('click', () => { m.hidden = true; });

    acts.append(saveBtn, delBtn, cancelBtn);
  };

  drawModal();
  m.hidden = false;
}

// ------------------------------------------------------------ wiring
$('#admin-login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const pass = $('#admin-pass').value;
  const err = $('#admin-login-err');
  const btn = $('#admin-login-btn');
  if (!pass.trim()) {
    err.textContent = 'Inserisci la password amministratore.';
    return;
  }
  btn.disabled = true;
  err.textContent = '';
  adminPass = pass;
  const res = await loadPlayers(true);
  btn.disabled = false;
  if (!res.ok) {
    adminPass = '';
    err.textContent = res.error || 'Password errata.';
    $('#admin-pass').select();
    $('#admin-pass').focus();
    return;
  }
  try { sessionStorage.setItem(SESSION_KEY, adminPass); } catch (ex) { /* ignore */ }
  $('#admin-pass').value = '';
  setAuthed(true);
});

$('#admin-refresh').addEventListener('click', async () => {
  await loadPlayers(false);
  toast('Classifica aggiornata!');
});

$('#admin-logout').addEventListener('click', () => {
  adminPass = '';
  allPlayers = [];
  try { sessionStorage.removeItem(SESSION_KEY); } catch (ex) { /* ignore */ }
  setAuthed(false);
});

$('#admin-search').addEventListener('input', () => renderDashboard());

document.querySelectorAll('[data-admin-tab]').forEach((b) => {
  b.addEventListener('click', () => switchAdminTab(b.dataset.adminTab));
});
$('#admin-hide-codes').addEventListener('click', () => {
  revealedCodes.clear();
  renderLectureCodes();
});

// Restore admin session if still open in this tab
async function bootAdmin() {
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
