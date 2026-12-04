// Leaderboard names: matching emoji + animal/vehicle noun + adjective + 2-digit number.
// Names are stored (locally and online) as list indices.
// Every noun has its own exact matching emoji (animals and vehicles only; indices 0..29 fit
// Supabase check constraints emoji 0..30 and noun 0..60).
// Curation rules: positive or funny adjectives; Italian slang/double-meaning words avoided.

// { w: Italian word, g: 'm' (maschile) or 'f' (femminile), e: matching emoji }
export const NOUNS = [
  { w: 'Mucca', g: 'f', e: '🐄' },
  { w: 'Volpe', g: 'f', e: '🦊' },
  { w: 'Lupo', g: 'm', e: '🐺' },
  { w: 'Cavallo', g: 'm', e: '🐴' },
  { w: 'Ape', g: 'f', e: '🐝' },
  { w: 'Coccinella', g: 'f', e: '🐞' },
  { w: 'Gufo', g: 'm', e: '🦉' },
  { w: 'Aquila', g: 'f', e: '🦅' },
  { w: 'Scoiattolo', g: 'm', e: '🐿️' },
  { w: 'Riccio', g: 'm', e: '🦔' },
  { w: 'Cervo', g: 'm', e: '🦌' },
  { w: 'Pecora', g: 'f', e: '🐑' },
  { w: 'Orso', g: 'm', e: '🐻' },
  { w: 'Leone', g: 'm', e: '🦁' },
  { w: 'Tigre', g: 'f', e: '🐯' },
  { w: 'Delfino', g: 'm', e: '🐬' },
  { w: 'Trattore', g: 'm', e: '🚜' },
  { w: 'Treno', g: 'm', e: '🚂' },
  { w: 'Bicicletta', g: 'f', e: '🚲' },
  { w: 'Razzo', g: 'm', e: '🚀' },
  { w: 'Elicottero', g: 'm', e: '🚁' },
  { w: 'Barca', g: 'f', e: '⛵' },
  { w: 'Aereo', g: 'm', e: '✈️' },
  { w: 'Camion', g: 'm', e: '🚚' },
  { w: 'Autobus', g: 'm', e: '🚌' },
  { w: 'Nave', g: 'f', e: '🚢' },
  { w: 'Panda', g: 'm', e: '🐼' },
  { w: 'Pinguino', g: 'm', e: '🐧' },
  { w: 'Tartaruga', g: 'f', e: '🐢' },
  { w: 'Farfalla', g: 'f', e: '🦋' },
];

export const EMOJIS = NOUNS.map((n) => n.e);

// [maschile, femminile]
export const ADJECTIVES = [
  ['Coraggioso', 'Coraggiosa'],
  ['Veloce', 'Veloce'],
  ['Saggio', 'Saggia'],
  ['Allegro', 'Allegra'],
  ['Curioso', 'Curiosa'],
  ['Gentile', 'Gentile'],
  ['Brillante', 'Brillante'],
  ['Instancabile', 'Instancabile'],
  ['Astuto', 'Astuta'],
  ['Tranquillo', 'Tranquilla'],
  ['Luminoso', 'Luminosa'],
  ['Fortunato', 'Fortunata'],
  ['Paziente', 'Paziente'],
  ['Elegante', 'Elegante'],
  ['Geniale', 'Geniale'],
  ['Audace', 'Audace'],
  ['Vivace', 'Vivace'],
  ['Sorridente', 'Sorridente'],
  ['Leggendario', 'Leggendaria'],
  ['Magnifico', 'Magnifica'],
  ['Preciso', 'Precisa'],
  ['Generoso', 'Generosa'],
  ['Canterino', 'Canterina'],
  ['Ballerino', 'Ballerina'],
  ['Cosmico', 'Cosmica'],
  ['Supersonico', 'Supersonica'],
  ['Epico', 'Epica'],
  ['Misterioso', 'Misteriosa'],
  ['Intrepido', 'Intrepida'],
  ['Sereno', 'Serena'],
  ['Energico', 'Energica'],
  ['Sognatore', 'Sognatrice'],
  ['Rapido', 'Rapida'],
  ['Volante', 'Volante'],
  ['Ottimista', 'Ottimista'],
  ['Sapiente', 'Sapiente'],
];

export const NUMBER_MIN = 10;
export const NUMBER_MAX = 99;

const randInt = (n) => Math.floor(Math.random() * n);

export function randomName() {
  const idx = randInt(NOUNS.length);
  return {
    e: idx,
    n: idx,
    a: randInt(ADJECTIVES.length),
    num: NUMBER_MIN + randInt(NUMBER_MAX - NUMBER_MIN + 1),
  };
}

// Three distinct names (different nouns) to choose from.
export function nameChoices(count = 3) {
  const out = [];
  const usedNouns = new Set();
  while (out.length < count) {
    const nm = randomName();
    if (usedNouns.has(nm.n)) continue;
    usedNouns.add(nm.n);
    out.push(nm);
  }
  return out;
}

export function isValidName(nm) {
  return !!nm &&
    Number.isInteger(nm.e) && nm.e >= 0 && nm.e < EMOJIS.length &&
    Number.isInteger(nm.n) && nm.n >= 0 && nm.n < NOUNS.length &&
    Number.isInteger(nm.a) && nm.a >= 0 && nm.a < ADJECTIVES.length &&
    Number.isInteger(nm.num) && nm.num >= NUMBER_MIN && nm.num <= NUMBER_MAX;
}

import { isEn, NOUNS_EN, ADJECTIVES_EN } from './i18n.js';

export function formatName(nm) {
  if (!isValidName(nm)) return '';
  const noun = NOUNS[nm.n];
  if (isEn() && NOUNS_EN[nm.n] && ADJECTIVES_EN[nm.a]) {
    return `${noun.e} ${ADJECTIVES_EN[nm.a]} ${NOUNS_EN[nm.n]} ${nm.num}`;
  }
  const adj = ADJECTIVES[nm.a][noun.g === 'f' ? 1 : 0];
  return `${noun.e} ${noun.w} ${adj} ${nm.num}`;
}
