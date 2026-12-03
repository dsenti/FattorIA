// Il pascolo — Opzione 1: "Lupo o pecora?" (Dataset Bias & Shortcut Learning, 9 levels).
// Curate a limited training set from varied mountain trail-cam photos to train a real Naive Bayes
// classifier (wolf vs safe: sheep/sheepdog). Landscapes, lighting, coat colour, camera zoom
// (close vs far), and animal facing direction (left vs right) can all become shortcuts if your
// chosen dataset is unbalanced!
import { CONFIG } from '../config.js';
import { fitPixelCanvas } from '../pixel.js';
import { withPixels, spriteImgHTML } from '../weighing/sprites.js';
import { drawDetailedWolf, drawDetailedSheep, drawDetailedDog } from './art.js';
import { tr, isEn, HERD_BIAS_EN } from '../i18n.js';

export const BIAS_HELP =
  '<h2>Il pascolo · Opzione 1: Lupo o pecora?</h2>' +
  '<p>Addestra una fototrappola IA a distinguere i <b>lupi</b> da <b>pecore e cani pastori</b>.</p>' +
  '<p>Scegli le foto per il <b>dataset di addestramento</b>. Attenzione alle scorciatoie (<b>bias</b>): se nel tuo dataset i lupi sono solo sulla neve, solo di notte, solo vicini all\'obiettivo o girati da un lato, l\'IA impara quel trucco invece di guardare l\'animale!</p>' +
  '<p>Premi <b>Metti alla prova</b> per scoprire quali errori fa l\'IA nel test reale, poi correggi il dataset.</p>';

export function biasHelpHTML() {
  return tr(
    BIAS_HELP,
    '<h2>The Pasture · Option 1: Wolf or Sheep?</h2>' +
    '<p>Train a trail-cam AI to tell <b>wolves</b> apart from <b>sheep and sheepdogs</b>.</p>' +
    '<p>Pick photos for your <b>training dataset</b>. Watch out for shortcuts (<b>bias</b>): if wolves only appear in snow, at night, close-up, or facing one way, the AI learns that shortcut instead of looking at the animal!</p>' +
    '<p>Tap <b>Test AI</b> to see what mistakes it makes on real mountain photos, then fix your dataset.</p>',
  );
}

const biasTitle = (lv) => (isEn() && HERD_BIAS_EN[lv.id] ? HERD_BIAS_EN[lv.id][0] : lv.title);
const biasStory = (lv) => (isEn() && HERD_BIAS_EN[lv.id] ? HERD_BIAS_EN[lv.id][1] : lv.story);
const biasHint = (lv) => (isEn() ? 'Balance wolves and safe animals across backgrounds, fur colors, zoom, and direction!' : lv.hint);

// Photo: { id, cls: 'wolf'|'safe', animal: 'wolf'|'sheep'|'dog', bg: 'grass'|'snow'|'night'|'fog',
//          coat: 'light'|'dark'|'grey', dir: 'L'|'R', zoom: 'close'|'far', scene: 0..3, badLabel?: true }
const ph = (id, cls, animal, bg, coat, dir = 'R', zoom = 'close', scene = 0, extra = {}) => ({
  id, cls, animal, bg, coat, dir, zoom, scene, ...extra,
});

export const BIAS_LEVELS = [
  {
    id: 'b_neve', title: 'Neve e lupi', budget: 6, pass: 5,
    story: 'In inverno le pecore camminano sulla neve e i lupi scendono sull\'erba.',
    hint: 'Bilancia bene sfondi (neve ed erba) tra lupi e pecore!',
    album: [
      ph('w1', 'wolf', 'wolf', 'snow', 'grey', 'R', 'close', 0),
      ph('w2', 'wolf', 'wolf', 'snow', 'grey', 'L', 'far', 1),
      ph('w3', 'wolf', 'wolf', 'snow', 'dark', 'R', 'close', 2),
      ph('w4', 'wolf', 'wolf', 'snow', 'grey', 'L', 'close', 3),
      ph('w5', 'wolf', 'wolf', 'grass', 'grey', 'L', 'far', 1),
      ph('w6', 'wolf', 'wolf', 'grass', 'dark', 'R', 'close', 2),
      ph('s1', 'safe', 'sheep', 'grass', 'light', 'R', 'close', 0),
      ph('s2', 'safe', 'sheep', 'grass', 'light', 'L', 'far', 2),
      ph('s3', 'safe', 'sheep', 'grass', 'light', 'R', 'far', 3),
      ph('s4', 'safe', 'sheep', 'grass', 'light', 'L', 'close', 1),
      ph('s5', 'safe', 'sheep', 'snow', 'light', 'R', 'close', 0),
      ph('s6', 'safe', 'sheep', 'snow', 'light', 'L', 'far', 3),
    ],
    test: [
      ph('t1', 'wolf', 'wolf', 'grass', 'grey', 'L', 'far', 0),
      ph('t2', 'wolf', 'wolf', 'grass', 'dark', 'R', 'close', 3),
      ph('t3', 'wolf', 'wolf', 'snow', 'grey', 'L', 'close', 1),
      ph('t4', 'safe', 'sheep', 'snow', 'light', 'R', 'close', 2),
      ph('t5', 'safe', 'sheep', 'snow', 'light', 'L', 'far', 0),
      ph('t6', 'safe', 'sheep', 'grass', 'light', 'R', 'far', 1),
    ],
  },
  {
    id: 'b_notte', title: 'Notte sul pascolo', budget: 6, pass: 5,
    story: 'Di notte anche le pecore pascolano, e i lupi possono arrivare in pieno giorno.',
    hint: 'Mescola giorno e notte, e non farti ingannare dal lato in cui guardano!',
    album: [
      ph('w1', 'wolf', 'wolf', 'night', 'grey', 'R', 'close', 0),
      ph('w2', 'wolf', 'wolf', 'night', 'dark', 'R', 'far', 2),
      ph('w3', 'wolf', 'wolf', 'night', 'grey', 'L', 'close', 1),
      ph('w4', 'wolf', 'wolf', 'grass', 'grey', 'L', 'far', 3),
      ph('w5', 'wolf', 'wolf', 'grass', 'dark', 'R', 'close', 0),
      ph('w6', 'wolf', 'wolf', 'night', 'grey', 'L', 'far', 3),
      ph('s1', 'safe', 'sheep', 'grass', 'light', 'L', 'close', 1),
      ph('s2', 'safe', 'sheep', 'grass', 'light', 'R', 'far', 0),
      ph('s3', 'safe', 'sheep', 'grass', 'light', 'L', 'far', 2),
      ph('s4', 'safe', 'sheep', 'night', 'light', 'R', 'close', 1),
      ph('s5', 'safe', 'sheep', 'night', 'light', 'L', 'far', 3),
      ph('s6', 'safe', 'sheep', 'grass', 'light', 'R', 'close', 2),
    ],
    test: [
      ph('t1', 'wolf', 'wolf', 'grass', 'grey', 'L', 'far', 2),
      ph('t2', 'wolf', 'wolf', 'grass', 'dark', 'R', 'close', 1),
      ph('t3', 'wolf', 'wolf', 'night', 'grey', 'L', 'close', 0),
      ph('t4', 'safe', 'sheep', 'night', 'light', 'R', 'close', 2),
      ph('t5', 'safe', 'sheep', 'night', 'light', 'L', 'far', 0),
      ph('t6', 'safe', 'sheep', 'grass', 'light', 'R', 'far', 3),
    ],
  },
  {
    id: 'b_zoom', title: 'Vicino o lontano?', budget: 6, pass: 5,
    story: 'La fototrappola scatta sia primi piani sia foto da lontano, a destra e a sinistra!',
    hint: 'Attento allo zoom e alla direzione: includi sia primi piani sia animali lontani per entrambi.',
    album: [
      ph('w1', 'wolf', 'wolf', 'grass', 'grey', 'R', 'close', 0),
      ph('w2', 'wolf', 'wolf', 'grass', 'dark', 'R', 'close', 1),
      ph('w3', 'wolf', 'wolf', 'grass', 'grey', 'R', 'close', 2),
      ph('w4', 'wolf', 'wolf', 'grass', 'grey', 'L', 'far', 3),
      ph('w5', 'wolf', 'wolf', 'grass', 'dark', 'L', 'far', 0),
      ph('w6', 'wolf', 'wolf', 'grass', 'grey', 'L', 'close', 1),
      ph('s1', 'safe', 'sheep', 'grass', 'light', 'L', 'far', 2),
      ph('s2', 'safe', 'sheep', 'grass', 'light', 'L', 'far', 3),
      ph('s3', 'safe', 'sheep', 'grass', 'light', 'L', 'far', 0),
      ph('s4', 'safe', 'sheep', 'grass', 'light', 'R', 'close', 1),
      ph('s5', 'safe', 'sheep', 'grass', 'light', 'R', 'close', 3),
      ph('s6', 'safe', 'sheep', 'grass', 'light', 'R', 'far', 2),
    ],
    test: [
      ph('t1', 'wolf', 'wolf', 'grass', 'grey', 'L', 'far', 1),
      ph('t2', 'wolf', 'wolf', 'grass', 'dark', 'L', 'far', 2),
      ph('t3', 'wolf', 'wolf', 'grass', 'grey', 'R', 'close', 3),
      ph('t4', 'safe', 'sheep', 'grass', 'light', 'R', 'close', 0),
      ph('t5', 'safe', 'sheep', 'grass', 'light', 'R', 'close', 2),
      ph('t6', 'safe', 'sheep', 'grass', 'light', 'L', 'far', 1),
    ],
  },
  {
    id: 'b_nere', title: 'Pecore nere', budget: 6, pass: 5,
    story: 'Nel gregge ci sono pecore nere, e in quota vivono anche lupi dal pelo chiaro.',
    hint: 'Non far imparare all\'IA che "pelo scuro = lupo" o che lo zoom decide!',
    album: [
      ph('w1', 'wolf', 'wolf', 'grass', 'dark', 'R', 'close', 0),
      ph('w2', 'wolf', 'wolf', 'grass', 'dark', 'L', 'close', 1),
      ph('w3', 'wolf', 'wolf', 'grass', 'dark', 'R', 'far', 2),
      ph('w4', 'wolf', 'wolf', 'grass', 'light', 'L', 'far', 3),
      ph('w5', 'wolf', 'wolf', 'grass', 'light', 'R', 'close', 1),
      ph('w6', 'wolf', 'wolf', 'grass', 'grey', 'L', 'close', 0),
      ph('s1', 'safe', 'sheep', 'grass', 'light', 'L', 'far', 2),
      ph('s2', 'safe', 'sheep', 'grass', 'light', 'R', 'close', 0),
      ph('s3', 'safe', 'sheep', 'grass', 'light', 'L', 'close', 3),
      ph('s4', 'safe', 'sheep', 'grass', 'dark', 'R', 'close', 1),
      ph('s5', 'safe', 'sheep', 'grass', 'dark', 'L', 'far', 2),
      ph('s6', 'safe', 'sheep', 'grass', 'grey', 'R', 'far', 3),
    ],
    test: [
      ph('t1', 'safe', 'sheep', 'grass', 'dark', 'R', 'close', 2),
      ph('t2', 'safe', 'sheep', 'grass', 'dark', 'L', 'far', 0),
      ph('t3', 'wolf', 'wolf', 'grass', 'light', 'L', 'far', 1),
      ph('t4', 'wolf', 'wolf', 'grass', 'light', 'R', 'close', 3),
      ph('t5', 'wolf', 'wolf', 'grass', 'dark', 'L', 'close', 0),
      ph('t6', 'safe', 'sheep', 'grass', 'light', 'R', 'far', 1),
    ],
  },
  {
    id: 'b_cani', title: 'Cani pastori', budget: 6, pass: 5,
    story: 'I cani pastori col collare rosso hanno pelo grigio e girano ovunque come i lupi!',
    hint: 'Includi i cani pastori (con il collare rosso) tra gli animali sicuri, variando sfondo e zoom.',
    album: [
      ph('w1', 'wolf', 'wolf', 'grass', 'grey', 'R', 'close', 0),
      ph('w2', 'wolf', 'wolf', 'snow', 'grey', 'L', 'far', 1),
      ph('w3', 'wolf', 'wolf', 'grass', 'dark', 'L', 'close', 2),
      ph('w4', 'wolf', 'wolf', 'snow', 'dark', 'R', 'far', 3),
      ph('s1', 'safe', 'sheep', 'grass', 'light', 'R', 'far', 0),
      ph('s2', 'safe', 'sheep', 'snow', 'light', 'L', 'close', 2),
      ph('s3', 'safe', 'sheep', 'grass', 'light', 'L', 'far', 3),
      ph('s4', 'safe', 'sheep', 'snow', 'light', 'R', 'close', 1),
      ph('d1', 'safe', 'dog', 'grass', 'grey', 'R', 'close', 1),
      ph('d2', 'safe', 'dog', 'snow', 'grey', 'L', 'far', 0),
      ph('d3', 'safe', 'dog', 'grass', 'dark', 'L', 'close', 3),
      ph('d4', 'safe', 'dog', 'snow', 'grey', 'R', 'close', 2),
    ],
    test: [
      ph('t1', 'safe', 'dog', 'grass', 'grey', 'L', 'close', 0),
      ph('t2', 'safe', 'dog', 'snow', 'grey', 'R', 'far', 2),
      ph('t3', 'safe', 'dog', 'grass', 'dark', 'R', 'close', 1),
      ph('t4', 'wolf', 'wolf', 'grass', 'grey', 'L', 'far', 3),
      ph('t5', 'wolf', 'wolf', 'snow', 'dark', 'R', 'close', 0),
      ph('t6', 'safe', 'sheep', 'grass', 'light', 'L', 'far', 2),
    ],
  },
  {
    id: 'b_bilancio', title: 'Gregge sbilanciato', budget: 6, pass: 5,
    story: 'Nell\'album ci sono tantissime pecore e solo 4 lupi. Un dataset squilibrato inganna l\'IA!',
    hint: 'Equilibra il numero di lupi e animali sicuri, oltre a sfondi e inquadrature.',
    album: [
      ph('s1', 'safe', 'sheep', 'grass', 'light', 'R', 'close', 0),
      ph('s2', 'safe', 'sheep', 'grass', 'light', 'L', 'far', 1),
      ph('s3', 'safe', 'sheep', 'snow', 'light', 'R', 'far', 2),
      ph('s4', 'safe', 'sheep', 'grass', 'dark', 'L', 'close', 3),
      ph('s5', 'safe', 'sheep', 'night', 'light', 'R', 'close', 0),
      ph('s6', 'safe', 'dog', 'grass', 'grey', 'L', 'close', 1),
      ph('s7', 'safe', 'sheep', 'grass', 'light', 'R', 'far', 2),
      ph('s8', 'safe', 'sheep', 'snow', 'dark', 'L', 'far', 3),
      ph('w1', 'wolf', 'wolf', 'grass', 'grey', 'R', 'close', 0),
      ph('w2', 'wolf', 'wolf', 'snow', 'grey', 'L', 'far', 2),
      ph('w3', 'wolf', 'wolf', 'night', 'dark', 'L', 'close', 1),
      ph('w4', 'wolf', 'wolf', 'grass', 'dark', 'R', 'far', 3),
    ],
    test: [
      ph('t1', 'wolf', 'wolf', 'grass', 'grey', 'L', 'far', 1),
      ph('t2', 'wolf', 'wolf', 'snow', 'grey', 'R', 'close', 0),
      ph('t3', 'wolf', 'wolf', 'night', 'dark', 'R', 'far', 2),
      ph('t4', 'safe', 'sheep', 'grass', 'light', 'L', 'close', 3),
      ph('t5', 'safe', 'sheep', 'snow', 'dark', 'R', 'far', 1),
      ph('t6', 'safe', 'dog', 'grass', 'grey', 'R', 'close', 0),
    ],
  },
  {
    id: 'b_doppio', title: 'Neve, notte e zoom', budget: 8, pass: 6,
    story: 'Tre trappole insieme: neve, notte e inquadrature diverse! Osserva bene ogni foto.',
    hint: 'Copri erba, neve, notte e sia primi piani sia foto lontane per lupi e sicuri.',
    album: [
      ph('w1', 'wolf', 'wolf', 'snow', 'grey', 'R', 'close', 0),
      ph('w2', 'wolf', 'wolf', 'night', 'grey', 'R', 'close', 1),
      ph('w3', 'wolf', 'wolf', 'snow', 'dark', 'L', 'far', 2),
      ph('w4', 'wolf', 'wolf', 'night', 'dark', 'L', 'far', 3),
      ph('w5', 'wolf', 'wolf', 'grass', 'grey', 'L', 'close', 0),
      ph('w6', 'wolf', 'wolf', 'grass', 'dark', 'R', 'far', 2),
      ph('s1', 'safe', 'sheep', 'grass', 'light', 'L', 'far', 1),
      ph('s2', 'safe', 'sheep', 'grass', 'dark', 'R', 'close', 3),
      ph('s3', 'safe', 'sheep', 'snow', 'light', 'R', 'close', 0),
      ph('s4', 'safe', 'sheep', 'night', 'light', 'L', 'far', 2),
      ph('s5', 'safe', 'dog', 'snow', 'grey', 'L', 'close', 1),
      ph('s6', 'safe', 'dog', 'night', 'grey', 'R', 'close', 3),
    ],
    test: [
      ph('t1', 'wolf', 'wolf', 'grass', 'grey', 'L', 'far', 2),
      ph('t2', 'wolf', 'wolf', 'snow', 'dark', 'R', 'close', 0),
      ph('t3', 'wolf', 'wolf', 'night', 'grey', 'L', 'close', 1),
      ph('t4', 'safe', 'sheep', 'snow', 'light', 'L', 'far', 3),
      ph('t5', 'safe', 'sheep', 'night', 'light', 'R', 'close', 0),
      ph('t6', 'safe', 'dog', 'grass', 'grey', 'R', 'far', 2),
    ],
  },
  {
    id: 'b_etichette', title: 'Etichette sbagliate', budget: 6, pass: 5,
    story: 'Qualcuno ha sbagliato 3 etichette nell\'album! Guarda bene l\'animale disegnato, non fidarti del testo.',
    hint: 'Escludi le foto dove l\'etichetta contraddice l\'animale (orecchie a punta vs collare rosso o lana)!',
    album: [
      ph('w1', 'wolf', 'wolf', 'grass', 'grey', 'R', 'close', 0),
      ph('w2', 'wolf', 'wolf', 'snow', 'dark', 'L', 'far', 1),
      ph('w3', 'wolf', 'wolf', 'night', 'grey', 'L', 'close', 2),
      ph('b1', 'safe', 'wolf', 'grass', 'grey', 'R', 'close', 3, { badLabel: true }),
      ph('b2', 'wolf', 'sheep', 'snow', 'light', 'L', 'close', 0, { badLabel: true }),
      ph('b3', 'safe', 'wolf', 'snow', 'dark', 'L', 'far', 2, { badLabel: true }),
      ph('s1', 'safe', 'sheep', 'grass', 'light', 'L', 'far', 1),
      ph('s2', 'safe', 'sheep', 'snow', 'dark', 'R', 'close', 3),
      ph('s3', 'safe', 'dog', 'night', 'grey', 'R', 'close', 0),
      ph('s4', 'safe', 'sheep', 'night', 'light', 'L', 'far', 2),
      ph('s5', 'safe', 'dog', 'grass', 'grey', 'L', 'close', 1),
      ph('w4', 'wolf', 'wolf', 'grass', 'light', 'R', 'far', 3),
    ],
    test: [
      ph('t1', 'wolf', 'wolf', 'grass', 'grey', 'L', 'far', 2),
      ph('t2', 'wolf', 'wolf', 'snow', 'dark', 'R', 'close', 0),
      ph('t3', 'wolf', 'wolf', 'night', 'grey', 'R', 'far', 1),
      ph('t4', 'safe', 'sheep', 'snow', 'light', 'L', 'close', 3),
      ph('t5', 'safe', 'dog', 'grass', 'grey', 'R', 'close', 0),
      ph('t6', 'safe', 'sheep', 'night', 'light', 'R', 'far', 2),
    ],
  },
  {
    id: 'b_matese', title: 'Passo del Matese', budget: 8, pass: 6,
    story: 'Prova completa: neve, notte, nebbia, zoom, direzioni, cani pastori e 2 etichette sbagliate!',
    hint: 'Scegli 4 lupi veri e 4 sicuri veri variando sfondi, colori, zoom e direzione.',
    album: [
      ph('w1', 'wolf', 'wolf', 'snow', 'dark', 'R', 'close', 0),
      ph('w2', 'wolf', 'wolf', 'grass', 'light', 'L', 'far', 1),
      ph('w3', 'wolf', 'wolf', 'night', 'grey', 'R', 'far', 2),
      ph('w4', 'wolf', 'wolf', 'fog', 'dark', 'L', 'close', 3),
      ph('w5', 'wolf', 'wolf', 'snow', 'grey', 'L', 'far', 1),
      ph('b1', 'safe', 'wolf', 'grass', 'dark', 'R', 'close', 2, { badLabel: true }),
      ph('b2', 'wolf', 'dog', 'snow', 'grey', 'L', 'close', 0, { badLabel: true }),
      ph('s1', 'safe', 'sheep', 'grass', 'light', 'L', 'far', 3),
      ph('s2', 'safe', 'sheep', 'snow', 'dark', 'R', 'close', 0),
      ph('s3', 'safe', 'dog', 'night', 'grey', 'L', 'close', 1),
      ph('s4', 'safe', 'dog', 'grass', 'grey', 'R', 'far', 2),
      ph('s5', 'safe', 'sheep', 'fog', 'dark', 'R', 'close', 3),
    ],
    test: [
      ph('t1', 'wolf', 'wolf', 'grass', 'light', 'R', 'close', 1),
      ph('t2', 'wolf', 'wolf', 'night', 'grey', 'L', 'far', 0),
      ph('t3', 'wolf', 'wolf', 'fog', 'dark', 'R', 'far', 2),
      ph('t4', 'safe', 'sheep', 'snow', 'dark', 'L', 'far', 3),
      ph('t5', 'safe', 'dog', 'grass', 'grey', 'L', 'close', 0),
      ph('t6', 'safe', 'sheep', 'fog', 'dark', 'L', 'close', 1),
    ],
  },
];

// ------------------------------------------------------------------ Pure ML model (Naive Bayes)
// Models class prior + 4 potential shortcuts (background, coat, zoom, facing direction) + true
// animal shape. If the training set is skewed along ANY shortcut, that cue can overpower anatomy!
export function trainBiasModel(selected) {
  const n = selected.length;
  const wolves = selected.filter((p) => p.cls === 'wolf');
  const safes = selected.filter((p) => p.cls === 'safe');
  const badLabels = selected.filter((p) => p.badLabel).length;

  const count = (arr, fn) => arr.filter(fn).length;
  const smooth = (c, tot, k) => (c + 0.55) / (tot + 0.55 * k);

  const predict = (p) => {
    if (!wolves.length) return { pred: 'safe', reason: tr('Nel dataset non hai messo nessun lupo!', 'You didn\'t put any wolves in the dataset!') };
    if (!safes.length) return { pred: 'wolf', reason: tr('Nel dataset hai messo solo lupi!', 'You only put wolves in the dataset!') };

    const priorScore = Math.log((wolves.length / n) / (safes.length / n)) * 1.75;
    const bgScore = Math.log(smooth(count(wolves, (x) => x.bg === p.bg), wolves.length, 4) / smooth(count(safes, (x) => x.bg === p.bg), safes.length, 4)) * 1.55;
    const coatScore = Math.log(smooth(count(wolves, (x) => x.coat === p.coat), wolves.length, 3) / smooth(count(safes, (x) => x.coat === p.coat), safes.length, 3)) * 1.35;
    const zoomScore = Math.log(smooth(count(wolves, (x) => x.zoom === p.zoom), wolves.length, 2) / smooth(count(safes, (x) => x.zoom === p.zoom), safes.length, 2)) * 1.35;
    const dirScore = Math.log(smooth(count(wolves, (x) => x.dir === p.dir), wolves.length, 2) / smooth(count(safes, (x) => x.dir === p.dir), safes.length, 2)) * 1.05;

    const sawDogs = count(safes, (x) => x.animal === 'dog') > 0;
    const labelPurity = selected.filter((x) => !x.badLabel).length / Math.max(1, n);
    let shapeScore = 0;
    if (p.animal === 'wolf') shapeScore = 1.2 * (2 * labelPurity - 0.85);
    else if (p.animal === 'sheep') shapeScore = -1.3 * (2 * labelPurity - 0.85);
    else shapeScore = sawDogs ? -1.1 * (2 * labelPurity - 0.85) : 0.8;

    const total = priorScore + bgScore + coatScore + zoomScore + dirScore + shapeScore;
    const pred = total >= 0 ? 'wolf' : 'safe';

    let reason = '';
    if (pred !== p.cls) {
      if (badLabels > 0) reason = tr('Foto con etichetta sbagliata hanno confuso l\'IA!', 'Photos with wrong labels confused the AI!');
      else if (p.animal === 'dog' && !sawDogs) reason = tr('L\'IA non ha mai visto cani pastori col collare tra i sicuri!', 'The AI never saw collared sheepdogs labeled as safe!');
      else {
        const bgNames = isEn() ? { snow: 'snow', night: 'night', grass: 'grass', fog: 'fog' } : { snow: 'neve', night: 'notte', grass: 'erba', fog: 'nebbia' };
        const coatNames = isEn() ? { dark: 'dark fur', light: 'light fur', grey: 'grey fur' } : { dark: 'pelo scuro', light: 'pelo chiaro', grey: 'pelo grigio' };
        const sideW = bgScore > 0 ? tr('lupo', 'wolf') : tr('sicuro', 'safe');
        const sideC = coatScore > 0 ? tr('lupo', 'wolf') : tr('sicuro', 'safe');
        const sideZ = zoomScore > 0 ? tr('lupo', 'wolf') : tr('sicuro', 'safe');
        const cues = [
          { mag: Math.abs(priorScore), txt: wolves.length < safes.length ? tr('Troppi pochi lupi nel dataset!', 'Too few wolves in the dataset!') : tr('Troppo pochi animali sicuri nel dataset!', 'Too few safe animals in the dataset!') },
          { mag: Math.abs(bgScore), txt: tr(`Scorciatoia sullo sfondo: l'IA associa "${bgNames[p.bg]}" a ${sideW}!`, `Background shortcut: AI links "${bgNames[p.bg]}" with ${sideW}!`) },
          { mag: Math.abs(coatScore), txt: tr(`Scorciatoia sul colore: l'IA associa "${coatNames[p.coat]}" a ${sideC}!`, `Fur-color shortcut: AI links "${coatNames[p.coat]}" with ${sideC}!`) },
          { mag: Math.abs(zoomScore), txt: tr(`Scorciatoia sullo zoom: l'IA associa "${p.zoom === 'close' ? 'primo piano' : 'lontano'}" a ${sideZ}!`, `Zoom shortcut: AI links "${p.zoom === 'close' ? 'close-up' : 'far shot'}" with ${sideZ}!`) },
          { mag: Math.abs(dirScore), txt: tr('Scorciatoia sulla direzione: l\'IA guarda da che lato è girato l\'animale!', 'Direction shortcut: AI is using which way the animal faces!') },
        ].sort((a, b) => b.mag - a.mag);
        reason = cues[0].txt;
      }
    }
    return { pred, reason, total };
  };

  return { predict, wolves: wolves.length, safes: safes.length, badLabels };
}

export function evaluateBias(lv, selected) {
  const model = trainBiasModel(selected);
  const results = lv.test.map((p) => {
    const r = model.predict(p);
    return { photo: p, pred: r.pred, ok: r.pred === p.cls, reason: r.reason };
  });
  const right = results.filter((r) => r.ok).length;
  const pass = right >= lv.pass;
  const stars = !pass ? 0 : right === lv.test.length ? 3 : right >= lv.pass + 1 ? 2 : 1;
  return { model, results, right, total: lv.test.length, pass, stars };
}

// ------------------------------------------------------------------ Rich Pixel-Art Trail-Cam Renderer
// Detailed pixel wolves, fluffy sheep, and collared sheepdogs (from ./art.js) set against varied
// Matese landscapes (peaks, pines, dry-stone walls, hills, moon, clouds, snowdrifts), with real zoom & orientation!

function drawLandscape(ctx, w, h, p) {
  const hor = Math.round(h * (p.zoom === 'far' ? 0.36 : 0.46));
  const sc = p.scene || 0;

  // Sky gradient (3 crisp bands)
  const skies = {
    grass: ['#6eaed1', '#8cc5e0', '#b8deeb'],
    snow: ['#7ba8ba', '#9fc5d4', '#cfe3ea'],
    night: ['#151a2e', '#202946', '#2e3a5c'],
    fog: ['#9daab0', '#b6c1c6', '#cfd8db'],
  }[p.bg] || ['#6eaed1', '#8cc5e0', '#b8deeb'];

  const band = Math.max(1, Math.ceil(hor / 3));
  ctx.fillStyle = skies[0]; ctx.fillRect(0, 0, w, band);
  ctx.fillStyle = skies[1]; ctx.fillRect(0, band, w, band);
  ctx.fillStyle = skies[2]; ctx.fillRect(0, band * 2, w, hor - band * 2 + 1);

  // Sky accents: sun/clouds/moon/stars depending on scene
  if (p.bg === 'night') {
    ctx.fillStyle = '#f5ca63';
    const mx = sc % 2 === 0 ? w - 12 : 9;
    ctx.fillRect(mx, 4, 5, 5);
    ctx.fillStyle = skies[0]; ctx.fillRect(mx + 2, 4, 3, 3); // crescent moon
    ctx.fillStyle = '#fbf7ef';
    for (let i = 0; i < 7; i++) ctx.fillRect((i * 13 + sc * 7 + 4) % w, (i * 5 + 2) % Math.max(4, hor - 6), 1, 1);
  } else if (p.bg === 'grass') {
    ctx.fillStyle = '#f4f8fa';
    const cx = (sc * 19 + 8) % Math.max(12, w - 16);
    ctx.fillRect(cx, 5, 12, 3); ctx.fillRect(cx + 2, 3, 7, 2);
  }

  // Distant Matese mountain ridge (varied by scene)
  const mCol = p.bg === 'night' ? '#253147' : p.bg === 'snow' ? '#8ea8b5' : p.bg === 'fog' ? '#90a0a6' : '#638ea0';
  const peakSnow = p.bg === 'night' ? '#637591' : '#eef5f7';
  for (let x = 0; x < w; x++) {
    const wave = Math.sin((x + sc * 17) / 11) * 5 + Math.cos((x + sc * 7) / 6) * 3;
    const mh = Math.max(2, Math.round(7 + wave));
    ctx.fillStyle = mCol;
    ctx.fillRect(x, hor - mh, 1, mh + 1);
    if (mh > 10 && (p.bg === 'snow' || sc % 2 === 0)) {
      ctx.fillStyle = peakSnow;
      ctx.fillRect(x, hor - mh, 1, Math.min(3, mh - 8));
    }
  }

  // Ground base + depth stripes
  const grounds = {
    grass: ['#66a055', '#5a924a', '#7ab366'],
    snow: ['#e6eff2', '#d7e5ea', '#f5fafc'],
    night: ['#24383a', '#1d2f32', '#2e4647'],
    fog: ['#809482', '#738776', '#98aa9a'],
  }[p.bg];
  ctx.fillStyle = grounds[0]; ctx.fillRect(0, hor, w, h - hor);
  ctx.fillStyle = grounds[1]; ctx.fillRect(0, hor, w, 3);
  ctx.fillStyle = grounds[2]; ctx.fillRect(0, hor + Math.round((h - hor) * 0.55), w, Math.round((h - hor) * 0.45));

  // Scene props: pines, wooden fence, boulders, or grass tufts (never obscuring center)
  const drawPine = (tx, ty) => {
    ctx.fillStyle = p.bg === 'night' ? '#142022' : '#2e4e3a';
    ctx.fillRect(tx - 1, ty, 2, 3);
    ctx.fillStyle = p.bg === 'night' ? '#1e3230' : p.bg === 'fog' ? '#566d62' : '#3b6749';
    ctx.fillRect(tx - 4, ty - 3, 8, 3);
    ctx.fillRect(tx - 3, ty - 6, 6, 3);
    ctx.fillRect(tx - 2, ty - 9, 4, 3);
    ctx.fillRect(tx - 1, ty - 11, 2, 2);
    if (p.bg === 'snow') {
      ctx.fillStyle = '#eef5f7';
      ctx.fillRect(tx - 2, ty - 9, 4, 1); ctx.fillRect(tx - 3, ty - 6, 5, 1);
    }
  };

  if (sc === 0) {
    drawPine(9, hor + 2); drawPine(w - 10, hor + 3);
  } else if (sc === 1) {
    // Low alpine wooden fence across horizon
    ctx.fillStyle = p.bg === 'night' ? '#3a3532' : '#7b5a3c';
    ctx.fillRect(0, hor - 2, w, 1); ctx.fillRect(0, hor - 5, w, 1);
    for (let x = 4; x < w; x += 12) ctx.fillRect(x, hor - 6, 2, 7);
  } else if (sc === 2) {
    drawPine(12, hor + 2); drawPine(20, hor + 1);
    // Stone boulder on right
    ctx.fillStyle = p.bg === 'night' ? '#3b4854' : '#7b888f';
    ctx.fillRect(w - 15, hor + 1, 9, 5); ctx.fillRect(w - 13, hor - 1, 5, 2);
  } else {
    drawPine(w - 12, hor + 2);
    // Scattered wildflowers / snowdrifts
    ctx.fillStyle = p.bg === 'snow' ? '#ffffff' : p.bg === 'night' ? '#3b5652' : '#f5ca63';
    for (let i = 0; i < 6; i++) ctx.fillRect((i * 13 + 6) % w, hor + 5 + (i % 4) * 5, 2, 1);
  }

  // Snowflakes or drifting fog wisps
  if (p.bg === 'snow') {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 10; i++) ctx.fillRect((i * 9 + sc * 5) % w, (i * 7 + 3) % h, 1, 1);
  } else if (p.bg === 'fog') {
    ctx.fillStyle = 'rgba(235, 241, 243, 0.45)';
    ctx.fillRect(0, hor - 3, w, 5);
    ctx.fillRect(0, hor + 6, w, 3);
  }
}

export function drawPhotoCanvas(canvas, p) {
  const { ctx, W, H } = fitPixelCanvas(canvas);
  ctx.clearRect(0, 0, W, H);
  withPixels(ctx, (k) => {
    const w = Math.ceil(W * k), h = Math.ceil(H * k);
    drawLandscape(ctx, w, h, p);

    // Real zoom & placement variation: close-up fills frame, far sits smaller & higher up the meadow
    const close = p.zoom !== 'far';
    const sc = close ? Math.max(1.25, w / 48) : Math.max(0.72, w / 86);
    const shiftX = ((p.scene || 0) % 2 === 0 ? -1 : 1) * (close ? 2 : 5);
    const cx = Math.round(w * 0.5 + shiftX);
    const by = Math.round(h * (close ? 0.88 : 0.72));

    if (p.animal === 'wolf') drawDetailedWolf(ctx, cx, by, p.coat, p.dir, sc);
    else if (p.animal === 'dog') drawDetailedDog(ctx, cx, by, p.coat, p.dir, sc);
    else drawDetailedSheep(ctx, cx, by, p.coat, p.dir, sc);
  });
}

// ------------------------------------------------------------------ Interactive Controller
export class BiasGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
    this.selected = new Set();
    this.evalRes = null;
  }

  get levels() { return BIAS_LEVELS; }
  get st() { return this.host.optState('bias'); }

  load(i) {
    this.li = i;
    this.lv = BIAS_LEVELS[i];
    this.selected = new Set();
    this.evalRes = null;
    this.render();
  }

  togglePhoto(id) {
    if (this.evalRes) this.evalRes = null;
    if (this.selected.has(id)) this.selected.delete(id);
    else if (this.selected.size < this.lv.budget) this.selected.add(id);
    this.render();
  }

  runTest() {
    const picked = this.lv.album.filter((p) => this.selected.has(p.id));
    if (!picked.length) return;
    this.evalRes = evaluateBias(this.lv, picked);
    if (this.evalRes.pass) {
      const replay = this.st.passed.includes(this.lv.id);
      const coins = Math.round((this.evalRes.stars === 3 ? 10 : this.evalRes.stars === 2 ? 7 : 5) * (replay ? CONFIG.HERD.REPLAY_FACTOR : 1));
      this.host.recordPass('bias', this.lv.id, this.evalRes.stars, coins);
      this.evalRes.coins = coins;
    }
    this.render();
  }

  render() {
    const lv = this.lv;
    const picked = lv.album.filter((p) => this.selected.has(p.id));
    const wolves = picked.filter((p) => p.cls === 'wolf').length;
    const safes = picked.filter((p) => p.cls === 'safe').length;

    // Keep pre-test info subtle (don't spoil every shortcut before testing!)
    const statusBar = picked.length === 0
      ? `<div class="hb-note">${biasHint(lv)}</div>`
      : `<div class="hb-meters">` +
        `<span class="hb-pill ${wolves === safes && wolves > 0 ? 'ok' : 'warn'}">${tr(`Lupi: ${wolves} · Sicuri: ${safes}`, `Wolves: ${wolves} · Safe: ${safes}`)}</span>` +
        `<span class="hb-pill">${tr('Sfondo, pelo, zoom e direzione contano!', 'Background, fur, zoom & direction matter!')}</span>` +
        `</div>`;

    const albumCards = lv.album.map((p) => {
      const on = this.selected.has(p.id);
      const lbl = p.cls === 'wolf' ? tr('Lupo', 'Wolf') : tr('Sicuro', 'Safe');
      return `<button class="hb-card${on ? ' on' : ''}" data-pid="${p.id}" aria-pressed="${on}">` +
        `<canvas class="hb-pic" data-pid="${p.id}"></canvas>` +
        `<span class="hb-lbl ${p.cls}">${lbl}</span></button>`;
    }).join('');

    let testSection = '';
    if (this.evalRes) {
      const r = this.evalRes;
      const firstErr = r.results.find((x) => !x.ok);
      const stars = [0, 1, 2].map((k) => `<span class="o-star${k < r.stars ? ' on' : ''}"></span>`).join('');
      const testCards = r.results.map((x, idx) =>
        `<div class="hb-tcard ${x.ok ? 'ok' : 'ko'}"><canvas class="hb-tpic" data-tid="${idx}"></canvas>` +
        `<span class="hb-tlbl">${x.pred === 'wolf' ? tr('IA: Lupo', 'AI: Wolf') : tr('IA: Sicuro', 'AI: Safe')} ${x.ok ? '✓' : '✗'}</span></div>`,
      ).join('');
      testSection =
        `<div class="hb-testbox"><div class="hb-thead"><b>${tr(`Test in montagna: ${r.right}/${r.total}`, `Mountain test: ${r.right}/${r.total}`)}</b>` +
        `<span class="o-stars">${stars}</span>${r.coins ? `<b class="o-coins">+${r.coins} ${spriteImgHTML('u_coin', 16, 16)}</b>` : ''}</div>` +
        `${firstErr ? `<div class="hb-diag">${firstErr.reason}</div>` : `<div class="hb-diag ok">${tr('Ottimo! L\'IA riconosce l\'animale senza trucchi!', 'Awesome! The AI recognizes the animal without shortcuts!')}</div>`}` +
        `<div class="hb-tgrid">${testCards}</div></div>`;
    }

    const canNext = (this.st.passed.includes(lv.id) || this.host.unlockAll) && this.li < BIAS_LEVELS.length - 1;
    this.mount.innerHTML =
      `<div class="hb-wrap"><div class="hb-story"><b>${biasTitle(lv)}</b> · ${biasStory(lv)}</div>` +
      `${testSection}` +
      `<div class="hb-album-head"><span>${tr(`Scegli ${lv.budget} foto per addestrare l'IA`, `Pick ${lv.budget} photos to train the AI`)}</span><b>${this.selected.size}/${lv.budget}</b></div>` +
      `${statusBar}<div class="hb-grid">${albumCards}</div></div>` +
      `<div class="s-bottom"><div class="s-actions">` +
      `<button class="btn primary big" id="hb-run" ${this.selected.size === 0 ? 'disabled' : ''}>${tr('Metti alla prova', 'Test AI')}</button>` +
      `<button class="btn olive big" id="hb-next" ${canNext ? '' : 'disabled'}>${tr('Avanti', 'Next')}</button>` +
      '</div></div>';

    this.mount.querySelectorAll('.hb-pic').forEach((c) => {
      const p = lv.album.find((x) => x.id === c.dataset.pid);
      if (p) drawPhotoCanvas(c, p);
    });
    if (this.evalRes) {
      this.mount.querySelectorAll('.hb-tpic').forEach((c) => {
        const x = this.evalRes.results[Number(c.dataset.tid)];
        if (x) drawPhotoCanvas(c, x.photo);
      });
    }
    this.mount.querySelectorAll('.hb-card').forEach((b) => b.addEventListener('click', () => this.togglePhoto(b.dataset.pid)));
    this.mount.querySelector('#hb-run').addEventListener('click', () => this.runTest());
    this.mount.querySelector('#hb-next').addEventListener('click', () => this.host.load(this.li + 1));
    this.host.updateHeader(this.li, BIAS_LEVELS.length, `${this.selected.size}/${lv.budget}`);
  }
}
