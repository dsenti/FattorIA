// Minigame "La piazza": IA o no? Untimed market-day game in the village square.
// Villagers present farm and everyday machines in speech bubbles. On rounds 1-2 swipe or tap
// Non IA / IA; on round 3 distinguish Non IA / Raccoglie dati / IA; on round 4 identify what
// kind of AI it is (Riconosce / Prevede / Genera). After every card, read the explanation at your
// own pace and tap Avanti. Mistakes are reviewed at the end, and discovered machines fill the
// collectible Catalogo delle macchine.
import { spriteImgHTML, portrait, onSpritesReady } from '../weighing/sprites.js';
import { CONFIG } from '../config.js';
import { CARDS, ROUNDS, VILLAGERS, CHOICES } from './cards.js';
import { drawRound, score, starsFor, payFor, levelOpen } from './model.js';
import { tr, isEn, QUIZ_ROUNDS_EN, QUIZ_CARDS_EN } from '../i18n.js';

const SWIPE = 76;   // px to count a swipe on 2-choice rounds

const CHOICES_EN = {
  no: { label: 'Not AI', short: 'Not AI' },
  ai: { label: 'AI', short: 'AI' },
  regole: { label: 'Fixed rules', short: 'Rules' },
  data: { label: 'Collects data', sub: '(no AI)', short: 'Data (no AI)' },
  riconosce: { label: 'Recognizes', sub: '(classification)', short: 'Recognizes' },
  prevede: { label: 'Predicts', sub: '(regression)', short: 'Predicts' },
  genera: { label: 'Creates', sub: '(generative)', short: 'Creates' },
};
const VILLAGERS_EN = {
  donato: { name: 'Donato', role: 'Farmer' },
  assunta: { name: 'Assunta', role: 'Livestock farmer' },
  carmine: { name: 'Carmine', role: 'Mechanic' },
  titina: { name: 'Grandma Titina', role: 'Market' },
  ciro: { name: 'Ciro', role: 'Student' },
};

const choiceLabel = (cid) => (isEn() && CHOICES_EN[cid] ? CHOICES_EN[cid].label : (CHOICES[cid]?.label || cid));
const choiceSub = (cid) => (isEn() && CHOICES_EN[cid] ? (CHOICES_EN[cid].sub || '') : (CHOICES[cid]?.sub || ''));
const choiceFullText = (cid) => {
  const lbl = choiceLabel(cid);
  const sub = choiceSub(cid);
  return sub ? `${lbl} ${sub}` : lbl;
};
const choiceShort = (cid) => (isEn() && CHOICES_EN[cid] ? CHOICES_EN[cid].short : (CHOICES[cid]?.short || cid));
const roundTitle = (r) => (isEn() && QUIZ_ROUNDS_EN[r.id] ? QUIZ_ROUNDS_EN[r.id].title : r.title);
const roundPrompt = (r) => (isEn() && QUIZ_ROUNDS_EN[r.id] ? QUIZ_ROUNDS_EN[r.id].prompt : r.prompt);
const cardTitle = (c) => (isEn() && QUIZ_CARDS_EN[c.id] ? QUIZ_CARDS_EN[c.id][0] : c.title);
const cardWhy = (c) => (isEn() && QUIZ_CARDS_EN[c.id] ? QUIZ_CARDS_EN[c.id][1] : c.why);
const cardQuote = (c) => (isEn() && QUIZ_CARDS_EN[c.id] ? (QUIZ_CARDS_EN[c.id][2] || QUIZ_CARDS_EN[c.id][0]) : c.quote);
const villagerName = (id, v) => (isEn() && VILLAGERS_EN[id] ? VILLAGERS_EN[id].name : v.name);
const villagerRole = (id, v) => (isEn() && VILLAGERS_EN[id] ? VILLAGERS_EN[id].role : v.role);

export function helpHTML() {
  return tr(
    '<h2>La piazza: IA o no?</h2>' +
    '<p>È giorno di mercato in paese: gli abitanti mostrano le loro macchine nuove. Leggi con calma, senza fretta!</p>' +
    '<p><b>IA</b>: ha imparato da esempi (dati) a riconoscere, prevedere o creare. <b>Non IA</b>: segue regole fisse scritte da una persona. Nel giro 3 scopri anche chi <b>raccoglie dati</b> (non IA) utili all\'IA.</p>' +
    '<p>Ogni risposta giusta vale <b>1 moneta</b>. Fai almeno <b>8 su 10 (80%)</b> per passare al giro successivo. Ogni macchina scoperta entra nel <b>Catalogo</b>.</p>',
    '<h2>The Square: AI or Not?</h2>' +
    '<p>It\'s market day in the village: neighbors show off their new machines. Read carefully, no rush!</p>' +
    '<p><b>AI</b>: learned from examples (data) to recognize, predict, or create. <b>Not AI</b>: follows fixed rules written by a person. In Round 3 you also spot machines that <b>collect data</b> (no AI) for AI.</p>' +
    '<p>Each right answer earns <b>1 coin</b>. Score at least <b>8 out of 10 (80%)</b> to unlock the next round. Every machine you meet joins your <b>Catalog</b>.</p>',
  );
}

export class QuizGame {
  constructor(root, app) {
    this.root = root;
    this.app = app;
    const $ = (id) => root.querySelector(`#${id}`);
    this.el = {
      stage: $('q-stage'), levels: $('q-levels'), levelNo: $('q-level-no'), dots: $('q-dots'),
      combo: $('q-combo'), catalog: $('q-catalog'),
      prompt: $('q-prompt'), actions: $('q-actions'), whyNextWrap: $('q-why-next-wrap'), whyNext: $('q-why-next'),
      result: $('q-result'), retry: $('q-retry'), next: $('q-next'),
    };
    this.ri = 0;
    this.attempt = 0;
    this.lastIds = [];
    this.el.whyNext.addEventListener('click', () => this.nextCard());
    this.el.retry.addEventListener('click', () => this.load(this.ri));
    this.el.next.addEventListener('click', () => this.load(Math.min(this.ri + 1, ROUNDS.length - 1)));
    this.el.levels.addEventListener('click', () => this.openLevels());
    this.el.catalog.addEventListener('click', () => this.openCatalog());
    this.el.stage.addEventListener('pointerdown', (e) => this.down(e));
    this.el.stage.addEventListener('pointermove', (e) => this.move(e));
    this.el.stage.addEventListener('pointerup', () => this.up());
    this.el.stage.addEventListener('pointercancel', () => this.snapBack());
    onSpritesReady(() => {
      if (this.cards && this.phase !== 'done') this.renderCard();
      this.renderCatalogBtn();
    });
  }

  get st() { return this.app.getState().quiz; }
  get unlockAll() { return this.app.unlockAllLevels ? this.app.unlockAllLevels() : !!this.app.getState().testMode; }

  show() {
    this.active = true;
    let i = ROUNDS.findIndex((r) => r.id === this.st.current);
    if (i < 0) i = this.firstUnpassed();
    this.load(i);
  }
  hide() { this.active = false; }
  refresh() {
    this.renderCatalogBtn();
    if (!this.round || !this.cards) return;
    if (this.phase === 'card') {
      this.renderActionButtons();
      this.renderCard();
    } else if (this.phase === 'why') {
      this.el.prompt.textContent = roundPrompt(this.round);
      this.el.whyNext.textContent = this.ci === this.cards.length - 1
        ? tr('Vedi risultato', 'See result')
        : tr('Avanti', 'Next');
    } else if (this.phase === 'done') {
      this.renderFinishView();
    }
  }
  reset() { this.ri = 0; this.cards = null; this.lastIds = []; }

  firstUnpassed() {
    const i = ROUNDS.findIndex((r) => !this.st.passed.includes(r.id));
    return i < 0 ? 0 : i;
  }

  load(i) {
    if (!levelOpen(this.st, i, ROUNDS, this.unlockAll)) i = this.firstUnpassed();
    this.ri = i;
    this.round = ROUNDS[i];
    this.st.current = this.round.id;
    this.app.save();
    this.attempt += 1;
    this.cards = drawRound(i, this.attempt * 31 + i, undefined, this.lastIds);
    this.lastIds = this.cards.map((c) => c.id);
    this.answers = [];
    this.ci = 0;
    this.combo = 0;
    this.phase = 'card';
    this.el.stage.dataset.piazza = String(i + 1);
    this.el.levelNo.textContent = `${i + 1}/${ROUNDS.length}`;
    this.el.whyNextWrap.hidden = true;
    this.el.result.hidden = true;
    this.renderActionButtons();
    this.renderCard();
    this.renderDots();
    this.renderCatalogBtn();
  }

  renderCatalogBtn() {
    if (!this.el.catalog) return;
    const seen = (this.st.seen || []).length;
    this.el.catalog.textContent = `${seen}/${CARDS.length}`;
  }

  renderActionButtons() {
    this.el.prompt.textContent = roundPrompt(this.round);
    this.el.actions.hidden = false;
    this.el.actions.className = `s-actions q-actions${this.round.choices.length === 3 ? ' three' : ''}`;
    this.el.actions.innerHTML = this.round.choices.map((cid) => {
      const ch = CHOICES[cid];
      const prim = cid === 'ai' || cid === 'riconosce' ? ' primary' : cid === 'data' || cid === 'prevede' ? ' olive' : '';
      const sub = choiceSub(cid);
      const inner = `<span class="q-lbl">${choiceLabel(cid)}</span>${sub ? `<span class="q-sub">${sub}</span>` : ''}`;
      return `<button class="btn big${prim} ${ch.cls}" data-ans="${cid}">${inner}</button>`;
    }).join('');
    this.el.actions.querySelectorAll('[data-ans]').forEach((b) => {
      b.addEventListener('click', () => this.answer(b.dataset.ans));
    });
  }

  // ------------------------------------------------------------ one card
  renderCard() {
    if (this.phase === 'done') return;
    const c = this.cards[this.ci];
    const whoId = VILLAGERS[c.who] ? c.who : 'donato';
    const v = VILLAGERS[whoId];
    const vImg = portrait(v.sprite, 2);
    const swipeable = this.round.mode === 'binary';
    const sides = swipeable
      ? `<div class="q-side q-side-no">${tr('Non IA', 'Not AI')}</div><div class="q-side q-side-yes">${tr('IA', 'AI')}</div>`
      : `<div class="q-round-pill">${roundTitle(this.round)}</div>`;
    this.el.stage.innerHTML =
      sides +
      `<div class="q-card${swipeable ? '' : ' no-swipe'}" id="q-card">` +
      `<div class="q-vill">${vImg ? `<img class="px q-vill-img" src="${vImg}" alt="">` : ''}` +
      `<div class="q-vill-say"><div class="q-vill-who">${villagerName(whoId, v)} <span>· ${villagerRole(whoId, v)}</span></div>` +
      `<div class="q-vill-quote">“${cardQuote(c)}”</div></div></div>` +
      `<div class="q-ic">${spriteImgHTML(`qz_${c.icon}`, 84, 84)}</div>` +
      `<div class="q-title">${cardTitle(c)}</div>` +
      '<div class="q-why" hidden></div></div>';
    this.card = this.el.stage.querySelector('#q-card');
    this.el.actions.hidden = false;
    this.el.whyNextWrap.hidden = true;
    this.el.actions.querySelectorAll('button').forEach((b) => { b.disabled = false; });
  }

  answer(said) {
    if (this.phase !== 'card') return;
    this.phase = 'why';
    const c = this.cards[this.ci];
    this.answers[this.ci] = said;
    const ok = said === c.answer;
    this.combo = ok ? this.combo + 1 : 0;
    this.drag = null;

    // Record card in the collectible Catalogo
    if (!Array.isArray(this.st.seen)) this.st.seen = [];
    if (!this.st.seen.includes(c.id)) {
      this.st.seen.push(c.id);
      this.app.save();
      this.renderCatalogBtn();
    }
    // Every correct answer immediately earns 1 coin, even on repeated rounds.
    if (ok) this.app.earn({ coins: 1 });

    const card = this.card;
    card.style.transform = '';
    card.classList.add(ok ? 'right' : 'wrong');
    const rightLbl = choiceFullText(c.answer);
    const saidLbl = CHOICES[said] ? choiceFullText(said) : '';
    const why = card.querySelector('.q-why');
    why.hidden = false;
    const wrongNote = !ok && saidLbl ? `<div class="q-said">${tr('Hai scelto:', 'You chose:')} ${saidLbl}</div>` : '';
    const coinPop = ok ? `<span class="q-coin-pop">+1 ${spriteImgHTML('u_coin', 16, 16)}</span>` : '';
    why.innerHTML =
      `<span class="q-verdict">${spriteImgHTML(ok ? 'u_yes' : 'u_noRed', 22, 22)}<b>${rightLbl}</b>${coinPop}</span>` +
      `${wrongNote}<div class="q-why-txt">${cardWhy(c)}</div>`;

    this.el.actions.hidden = true;
    this.el.whyNextWrap.hidden = false;
    this.el.whyNext.textContent = this.ci === this.cards.length - 1
      ? tr('Vedi risultato', 'See result')
      : tr('Avanti', 'Next');
    this.renderDots();
  }

  nextCard() {
    if (this.phase !== 'why') return;
    this.ci += 1;
    if (this.ci >= this.cards.length) { this.finish(); return; }
    this.phase = 'card';
    this.renderCard();
  }

  finish() {
    this.phase = 'done';
    const { right, best, missed } = score(this.cards, this.answers);
    const stars = starsFor(right);
    const replay = this.st.passed.includes(this.round.id);
    const coins = payFor(right, replay);
    if (stars > 0) {
      if (!replay) this.st.passed.push(this.round.id);
      this.st.stars[this.round.id] = Math.max(this.st.stars[this.round.id] || 0, stars);
      this.app.save();
    }
    this.lastFinish = { right, best, missed, stars, coins };
    this.renderFinishView();
    this.el.actions.hidden = true;
    this.el.whyNextWrap.hidden = true;
    this.el.result.hidden = false;
    const last = this.ri === ROUNDS.length - 1;
    const canNext = (this.st.passed.includes(this.round.id) || this.unlockAll) && !last;
    this.el.next.disabled = !canNext;
    this.el.next.classList.toggle('ready', stars > 0 && !last);
    this.renderDots();
  }

  renderFinishView() {
    if (!this.lastFinish) return;
    const { right, best, missed, stars, coins } = this.lastFinish;
    const st = [0, 1, 2].map((i) => `<span class="o-star big${i < stars ? ' on' : ''}"></span>`).join('');
    const reviewHTML = missed.length === 0
      ? `<div class="q-perfect">${tr('Nessun errore: conosci benissimo il mercato!', 'No mistakes: you know the market inside out!')}</div>`
      : `<div class="q-review-title">${tr('Rivedi gli errori:', 'Review mistakes:')}</div><div class="q-review-list">` +
        missed.map(({ card, said }) => {
          const rightLbl = choiceFullText(card.answer);
          const saidLbl = said && CHOICES[said] ? choiceFullText(said) : '—';
          return `<div class="q-rev-item"><div class="q-rev-head">${spriteImgHTML(`qz_${card.icon}`, 48, 48)}<div><b>${cardTitle(card)}</b>` +
            `<div class="q-rev-tags"><span class="q-tag ko">${saidLbl}</span> → <span class="q-tag ok">${rightLbl}</span></div></div></div>` +
            `<div class="q-rev-why">${cardWhy(card)}</div></div>`;
        }).join('') + '</div>';

    this.el.stage.innerHTML =
      `<div class="q-end-scroll"><div class="q-card q-end"><div class="q-big">${right}/${this.cards.length}</div>` +
      `<div class="o-stars">${st}</div>` +
      `${coins ? `<div class="o-coins q-endcoins">+${coins} ${spriteImgHTML('u_coin', 22, 22)}</div>` : ''}` +
      `<div class="q-best">${tr('serie migliore', 'best streak')} ×${best}</div></div>${reviewHTML}</div>`;

    this.el.prompt.textContent = stars > 0
      ? tr('Giro completato!', 'Round completed!')
      : tr(
        `Riprova: servono almeno ${CONFIG.QUIZ.PASS} risposte giuste (80%).`,
        `Try again: you need at least ${CONFIG.QUIZ.PASS} correct answers (80%).`,
      );
  }

  renderDots() {
    let h = '';
    this.cards.forEach((c, i) => {
      const a = this.answers[i];
      const cls = i >= this.answers.length || a === undefined ? (i === this.ci && this.phase !== 'done' ? 'now' : '') : a === c.answer ? 'ok' : 'ko';
      h += `<span class="q-dot ${cls}"></span>`;
    });
    this.el.dots.innerHTML = h;
    this.el.combo.textContent = this.combo >= 2 ? `×${this.combo}` : '';
    this.el.combo.classList.toggle('hot', this.combo >= 2);
    if (this.combo >= 2) { this.el.combo.classList.remove('pop'); void this.el.combo.offsetWidth; this.el.combo.classList.add('pop'); }
  }

  // ------------------------------------------------------------ swipe on 2-choice rounds
  down(e) {
    if (this.phase !== 'card' || this.round.mode !== 'binary' || !e.target.closest('.q-card')) return;
    this.drag = { x0: e.clientX, dx: 0 };
    this.el.stage.setPointerCapture(e.pointerId);
    this.card.classList.add('dragging');
  }
  move(e) {
    if (!this.drag) return;
    this.drag.dx = e.clientX - this.drag.x0;
    const dx = this.drag.dx;
    this.card.style.transform = `translateX(${dx}px) rotate(${dx * 0.06}deg)`;
    this.el.stage.classList.toggle('lean-yes', dx > SWIPE / 2);
    this.el.stage.classList.toggle('lean-no', dx < -SWIPE / 2);
  }
  up() {
    if (!this.drag) return;
    const dx = this.drag.dx;
    this.drag = null;
    this.card.classList.remove('dragging');
    this.el.stage.classList.remove('lean-yes', 'lean-no');
    if (Math.abs(dx) >= SWIPE) this.answer(dx > 0 ? 'ai' : 'no'); else this.snapBack();
  }
  snapBack() {
    this.drag = null;
    if (this.card) { this.card.classList.remove('dragging'); this.card.style.transform = ''; }
    this.el.stage.classList.remove('lean-yes', 'lean-no');
  }

  openLevels() {
    this.app.openSheet(tr('La piazza', 'The Square'), (body) => {
      let html = '<div class="s-levels-grid">';
      ROUNDS.forEach((r, i) => {
        const open = levelOpen(this.st, i, ROUNDS, this.unlockAll);
        const s = this.st.stars[r.id] || 0;
        const stars = [0, 1, 2].map((k) => `<span class="o-star small${k < s ? ' on' : ''}"></span>`).join('');
        html += `<button class="btn s-lv${i === this.ri ? ' on' : ''}${open ? '' : ' closed'}" data-i="${i}" ${open ? '' : 'disabled'}>` +
          `<span class="s-lv-no">${i + 1}</span><span class="s-lv-t">${roundTitle(r)}</span><span class="s-lv-b">${open ? stars : spriteImgHTML('u_lock', 16, 16)}</span></button>`;
      });
      body.innerHTML = html + '</div>';
      body.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { this.app.closeSheet(); this.load(Number(b.dataset.i)); }));
    });
  }

  openCatalog() {
    const seen = new Set(this.st.seen || []);
    this.app.openSheet(tr(`Catalogo delle macchine (${seen.size}/${CARDS.length})`, `Machine Catalog (${seen.size}/${CARDS.length})`), (body) => {
      let html = `<p class="sheet-note">${tr('Tutte le macchine incontrate al mercato. Gioca tutti e 4 i giri per completare il catalogo!', 'Every machine you met at the market. Play all 4 rounds to complete the catalog!')}</p>`;
      ROUNDS.forEach((r, ri) => {
        const list = CARDS.filter((c) => c.lvl === r.lvl);
        html += `<div class="q-cat-head">${tr(`Giro ${ri + 1}`, `Round ${ri + 1}`)} · ${roundTitle(r)}</div><div class="q-cat-list">`;
        for (const c of list) {
          const got = seen.has(c.id);
          if (!got) {
            html += `<div class="q-cat-card locked"><div class="q-cat-ic">${spriteImgHTML('u_lock', 24, 24)}</div><div><b>???</b><div class="q-cat-why">${tr('Ancora da scoprire al mercato', 'Not discovered at the market yet')}</div></div></div>`;
          } else {
            html += `<div class="q-cat-card"><div class="q-cat-ic">${spriteImgHTML(`qz_${c.icon}`, 48, 48)}</div>` +
              `<div><div class="q-cat-top"><b>${cardTitle(c)}</b><span class="q-tag ok">${choiceShort(c.answer)}</span></div>` +
              `<div class="q-cat-why">${cardWhy(c)}</div></div></div>`;
          }
        }
        html += '</div>';
      });
      body.innerHTML = html;
    });
  }
}
