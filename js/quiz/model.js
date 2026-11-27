// Minigame "La piazza": pure model. Draw 10 balanced cards per round (with zero repeats from the
// previous draw when possible), score 2-way or 3-way answers, stars, coins and Catalogo progress.
import { CONFIG } from '../config.js';
import { CARDS, ROUNDS } from './cards.js';

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function shuffle(list, r) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Draw `total` cards for round `ri` balanced across the round's choices.
// `recentIds` (optional Set/Array) are deprioritised so consecutive replays feel fresh.
export function drawRound(ri, seed = 1, total = CONFIG.QUIZ.CARDS, recentIds = []) {
  const r = rng(seed * 2654435761 + ri * 97 + 13);
  const round = ROUNDS[ri];
  const recent = new Set(recentIds);
  const pool = CARDS.filter((c) => c.lvl === round.lvl);
  const choices = round.choices;
  const base = Math.floor(total / choices.length);
  const extra = total - base * choices.length;
  const orderChoices = shuffle(choices, r);

  const picked = [];
  orderChoices.forEach((ch, idx) => {
    const need = base + (idx < extra ? 1 : 0);
    const matching = pool.filter((c) => c.answer === ch);
    const fresh = shuffle(matching.filter((c) => !recent.has(c.id)), r);
    const old = shuffle(matching.filter((c) => recent.has(c.id)), r);
    picked.push(...fresh.concat(old).slice(0, need));
  });
  return shuffle(picked, r);
}

// answers: choice id string ('ai', 'no', 'data', 'riconosce', 'prevede', 'genera') or null
export function score(cards, answers) {
  let right = 0, streak = 0, best = 0;
  const missed = [];
  cards.forEach((c, i) => {
    if (answers[i] === c.answer) {
      right += 1;
      streak += 1;
      best = Math.max(best, streak);
    } else {
      streak = 0;
      missed.push({ card: c, said: answers[i] ?? null });
    }
  });
  return { right, best, missed };
}

export const starsFor = (right, n = CONFIG.QUIZ.CARDS) => (right >= n ? 3 : right >= n - 2 ? 2 : right >= CONFIG.QUIZ.PASS ? 1 : 0);

export function payFor(right, replay) {
  if (right < CONFIG.QUIZ.PASS) return 0;
  return replay ? Math.round(right * CONFIG.QUIZ.REPLAY_FACTOR) : right;
}

export function levelOpen(st, i, levels, unlockAll = false) {
  return unlockAll || i === 0 || st.passed.includes(levels[i - 1].id) || st.passed.includes(levels[i].id);
}
