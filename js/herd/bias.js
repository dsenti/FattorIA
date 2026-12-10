// Station 4 · Tab 1: Dataset Curation (Train/Test & Shortcut Learning, 10 multi-theme levels).
// Themes: Wolves & Sheep, Healthy & Rotten Apples (crate/sticker bias), Bees & Wasps (flower bias),
// Tractors & Vans (road/weather bias), plus mislabeled-card hygiene!
// Features: yellow selection borders, in-place selection (no scroll jump unless over max),
// color-ramping budget counter, fewer-card bonus coins, 3D flip-card test reveal, and split
// Selected / Unselected comparison right below the Test set. No emoji.
import { CONFIG } from '../config.js';
import { fitPixelCanvas } from '../pixel.js';
import { withPixels, spriteImgHTML } from '../weighing/sprites.js';
import { drawDetailedWolf, drawDetailedSheep, drawDetailedDog } from './art.js';
import { tr, isEn } from '../i18n.js';

export function biasHelpHTML() {
  return tr(
    '<h2>Scegli i dati di addestramento</h2>' +
    '<p>Scegli quali carte mettere nel <b>set di addestramento</b> per insegnare all\'IA a distinguere due classi (lupi/pecore, mele sane/marce, api/vespe, trattori/furgoni).</p>' +
    '<p>Attenzione alle <b>scorciatoie</b>: se nel tuo set una classe appare solo sulla neve, solo col bollino o solo su un fiore giallo, l\'IA impara quel trucco e sbaglia sul <b>test</b>!</p>' +
    '<p>Usa il <b>minor numero possibile</b> di carte bilanciate: usare meno carte del massimo ti fa guadagnare <b>monete bonus</b>!</p>',
    '<h2>Pick the Training Data</h2>' +
    '<p>Choose which cards go into the <b>training set</b> to teach the AI to tell two classes apart (wolves/sheep, fresh/rotten apples, bees/wasps, tractors/vans).</p>' +
    '<p>Watch out for <b>shortcuts</b>: if one class only appears on snow, with a farm sticker, or on a yellow flower, the AI learns that shortcut and fails the <b>test set</b>!</p>' +
    '<p>Use <b>as few balanced cards as you can</b>: passing with fewer than the max earns <b>bonus coins</b>!</p>',
  );
}

// Card schema:
// { id, cls: 'pos'|'neg', kind, bg, coat, dir: 'L'|'R', zoom: 'close'|'far', tag: 'none'|'sticker', scene: 0..3, badLabel?: true }
// For backward compatibility with existing tests, 'wolf'/'safe' map cleanly to pos/neg via theme.
const ph = (id, cls, kind, bg, coat, dir = 'R', zoom = 'close', scene = 0, extra = {}) => ({
  id, cls, kind, animal: kind, bg, coat, dir, zoom, tag: extra.tag || 'none', scene, ...extra,
});

const THEMES = {
  wolf: {
    pos: { it: 'Lupo', en: 'Wolf' },
    neg: { it: 'Sicuro', en: 'Safe' },
  },
  apple: {
    pos: { it: 'Marcia', en: 'Rotten' },
    neg: { it: 'Sana', en: 'Fresh' },
  },
  insect: {
    pos: { it: 'Vespa', en: 'Wasp' },
    neg: { it: 'Ape', en: 'Bee' },
  },
  vehicle: {
    pos: { it: 'Furgone', en: 'Van' },
    neg: { it: 'Trattore', en: 'Tractor' },
  },
};

export const BIAS_LEVELS = [
  {
    id: 'b_neve', theme: 'wolf', budget: 6, pass: 5,
    title: 'Neve e lupi', titleEn: 'Snow & Wolves',
    story: 'In inverno le pecore camminano sulla neve e i lupi scendono sull\'erba.',
    storyEn: 'In winter sheep walk on snow and wolves come down onto the grass.',
    hint: 'Bilancia neve ed erba tra lupi e pecore (anche solo 4 carte ben scelte bastano!).',
    hintEn: 'Balance snow and grass across wolves and sheep (even 4 well-chosen cards work!).',
    album: [
      ph('w1', 'pos', 'wolf', 'snow', 'grey', 'R', 'close', 0),
      ph('w2', 'pos', 'wolf', 'snow', 'grey', 'L', 'far', 1),
      ph('w3', 'pos', 'wolf', 'snow', 'dark', 'R', 'close', 2),
      ph('w4', 'pos', 'wolf', 'snow', 'grey', 'L', 'close', 3),
      ph('w5', 'pos', 'wolf', 'grass', 'grey', 'L', 'far', 1),
      ph('w6', 'pos', 'wolf', 'grass', 'dark', 'R', 'close', 2),
      ph('s1', 'neg', 'sheep', 'grass', 'light', 'R', 'close', 0),
      ph('s2', 'neg', 'sheep', 'grass', 'light', 'L', 'far', 2),
      ph('s3', 'neg', 'sheep', 'grass', 'light', 'R', 'far', 3),
      ph('s4', 'neg', 'sheep', 'grass', 'light', 'L', 'close', 1),
      ph('s5', 'neg', 'sheep', 'snow', 'light', 'R', 'close', 0),
      ph('s6', 'neg', 'sheep', 'snow', 'light', 'L', 'far', 3),
    ],
    test: [
      ph('t1', 'pos', 'wolf', 'grass', 'grey', 'L', 'far', 0),
      ph('t2', 'pos', 'wolf', 'grass', 'dark', 'R', 'close', 3),
      ph('t3', 'pos', 'wolf', 'snow', 'grey', 'L', 'close', 1),
      ph('t4', 'neg', 'sheep', 'snow', 'light', 'R', 'close', 2),
      ph('t5', 'neg', 'sheep', 'snow', 'light', 'L', 'far', 0),
      ph('t6', 'neg', 'sheep', 'grass', 'light', 'R', 'far', 1),
    ],
  },
  {
    id: 'b_mele_cassette', theme: 'apple', budget: 6, pass: 5,
    title: 'Mele e bollini', titleEn: 'Apples & Stickers',
    story: 'In magazzino molte mele sane hanno un bollino oro e stanno in cassetta, ma nel test arrivano mele senza bollino!',
    storyEn: 'In storage most fresh apples have a gold sticker on a wooden crate, but the test batch has no stickers!',
    hint: 'Se scegli solo mele sane col bollino, l\'IA impara "bollino = sana" invece di guardare la mela!',
    hintEn: 'If all your fresh apples have stickers, the AI learns "sticker = fresh" instead of checking the apple!',
    album: [
      ph('r1', 'pos', 'rotten', 'grass', 'dark', 'R', 'close', 0, { tag: 'none' }),
      ph('r2', 'pos', 'rotten', 'grass', 'dark', 'L', 'close', 1, { tag: 'none' }),
      ph('r3', 'pos', 'rotten', 'grass', 'dark', 'R', 'far', 2, { tag: 'none' }),
      ph('r4', 'pos', 'rotten', 'crate', 'dark', 'L', 'close', 3, { tag: 'sticker' }),
      ph('r5', 'pos', 'rotten', 'crate', 'dark', 'R', 'close', 0, { tag: 'sticker' }),
      ph('r6', 'pos', 'rotten', 'grass', 'dark', 'L', 'far', 2, { tag: 'sticker' }),
      ph('f1', 'neg', 'fresh', 'crate', 'light', 'R', 'close', 0, { tag: 'sticker' }),
      ph('f2', 'neg', 'fresh', 'crate', 'light', 'L', 'close', 1, { tag: 'sticker' }),
      ph('f3', 'neg', 'fresh', 'crate', 'light', 'R', 'far', 2, { tag: 'sticker' }),
      ph('f4', 'neg', 'fresh', 'grass', 'light', 'L', 'close', 3, { tag: 'none' }),
      ph('f5', 'neg', 'fresh', 'grass', 'light', 'R', 'close', 1, { tag: 'none' }),
      ph('f6', 'neg', 'fresh', 'crate', 'light', 'L', 'far', 0, { tag: 'none' }),
    ],
    test: [
      ph('t1', 'pos', 'rotten', 'crate', 'dark', 'R', 'close', 1, { tag: 'sticker' }),
      ph('t2', 'pos', 'rotten', 'crate', 'dark', 'L', 'far', 2, { tag: 'none' }),
      ph('t3', 'pos', 'rotten', 'grass', 'dark', 'R', 'close', 0, { tag: 'sticker' }),
      ph('t4', 'neg', 'fresh', 'grass', 'light', 'L', 'close', 3, { tag: 'none' }),
      ph('t5', 'neg', 'fresh', 'grass', 'light', 'R', 'far', 1, { tag: 'none' }),
      ph('t6', 'neg', 'fresh', 'crate', 'light', 'L', 'close', 2, { tag: 'none' }),
    ],
  },
  {
    id: 'b_api_fiori', theme: 'insect', budget: 6, pass: 5,
    title: 'Api sui fiori, vespe sulle foglie', titleEn: 'Bees & Wasps',
    story: 'Il sensore dell\'orto deve riconoscere le api utili dalle vespe. Ma molte api sono state fotografate su fiori gialli!',
    storyEn: 'The garden camera must tell helpful bees apart from wasps. Most bee photos were taken on yellow flowers!',
    hint: 'Includi api anche sulle foglie verdi e vespe anche sui fiori gialli!',
    hintEn: 'Include bees on green leaves AND wasps on yellow flowers!',
    album: [
      ph('p1', 'pos', 'wasp', 'leaf', 'dark', 'R', 'close', 0),
      ph('p2', 'pos', 'wasp', 'leaf', 'dark', 'L', 'far', 1),
      ph('p3', 'pos', 'wasp', 'leaf', 'dark', 'R', 'close', 2),
      ph('p4', 'pos', 'wasp', 'flower', 'dark', 'L', 'close', 3),
      ph('p5', 'pos', 'wasp', 'flower', 'dark', 'R', 'far', 1),
      ph('p6', 'pos', 'wasp', 'leaf', 'dark', 'L', 'close', 0),
      ph('b1', 'neg', 'bee', 'flower', 'light', 'R', 'close', 0),
      ph('b2', 'neg', 'bee', 'flower', 'light', 'L', 'far', 2),
      ph('b3', 'neg', 'bee', 'flower', 'light', 'R', 'close', 3),
      ph('b4', 'neg', 'bee', 'leaf', 'light', 'L', 'close', 1),
      ph('b5', 'neg', 'bee', 'leaf', 'light', 'R', 'far', 0),
      ph('b6', 'neg', 'bee', 'flower', 'light', 'L', 'close', 2),
    ],
    test: [
      ph('t1', 'pos', 'wasp', 'flower', 'dark', 'L', 'close', 0),
      ph('t2', 'pos', 'wasp', 'flower', 'dark', 'R', 'far', 2),
      ph('t3', 'pos', 'wasp', 'leaf', 'dark', 'L', 'close', 1),
      ph('t4', 'neg', 'bee', 'leaf', 'light', 'R', 'close', 3),
      ph('t5', 'neg', 'bee', 'leaf', 'light', 'L', 'far', 1),
      ph('t6', 'neg', 'bee', 'flower', 'light', 'R', 'close', 2),
    ],
  },
  {
    id: 'b_veicoli', theme: 'vehicle', budget: 6, pass: 5,
    title: 'Trattori e furgoni', titleEn: 'Tractors & Vans',
    story: 'La sbarra della fattoria apre solo ai trattori. Ma i furgoni arrivano anche nel fango e i trattori vanno su asfalto!',
    storyEn: 'The farm gate opens only for tractors. Vans also drive on muddy tracks and tractors drive on paved roads!',
    hint: 'Mescola strada asfaltata, campo fangoso e verso di marcia per entrambi i mezzi.',
    hintEn: 'Mix paved road, muddy field, and driving direction for both vehicles.',
    album: [
      ph('v1', 'pos', 'van', 'road', 'light', 'R', 'close', 0),
      ph('v2', 'pos', 'van', 'road', 'light', 'R', 'far', 1),
      ph('v3', 'pos', 'van', 'road', 'light', 'R', 'close', 2),
      ph('v4', 'pos', 'van', 'mud', 'light', 'L', 'close', 3),
      ph('v5', 'pos', 'van', 'mud', 'light', 'L', 'far', 1),
      ph('v6', 'pos', 'van', 'road', 'light', 'L', 'close', 0),
      ph('tr1', 'neg', 'tractor', 'mud', 'dark', 'L', 'close', 0),
      ph('tr2', 'neg', 'tractor', 'mud', 'dark', 'L', 'far', 2),
      ph('tr3', 'neg', 'tractor', 'mud', 'dark', 'L', 'close', 3),
      ph('tr4', 'neg', 'tractor', 'road', 'dark', 'R', 'close', 1),
      ph('tr5', 'neg', 'tractor', 'road', 'dark', 'R', 'far', 0),
      ph('tr6', 'neg', 'tractor', 'mud', 'dark', 'R', 'close', 2),
    ],
    test: [
      ph('t1', 'pos', 'van', 'mud', 'light', 'L', 'close', 1),
      ph('t2', 'pos', 'van', 'mud', 'light', 'L', 'far', 2),
      ph('t3', 'pos', 'van', 'road', 'light', 'R', 'close', 0),
      ph('t4', 'neg', 'tractor', 'road', 'dark', 'R', 'close', 3),
      ph('t5', 'neg', 'tractor', 'road', 'dark', 'R', 'far', 1),
      ph('t6', 'neg', 'tractor', 'mud', 'dark', 'L', 'close', 2),
    ],
  },
  {
    id: 'b_notte', theme: 'wolf', budget: 6, pass: 5,
    title: 'Notte sul pascolo', titleEn: 'Night on the Pasture',
    story: 'Di notte anche le pecore pascolano, e i lupi possono arrivare in pieno giorno.',
    storyEn: 'Sheep graze at night too, and wolves can show up in broad daylight.',
    hint: 'Mescola giorno e notte e controlla anche da che lato guardano gli animali!',
    hintEn: 'Mix day and night, and balance which direction animals face!',
    album: [
      ph('w1', 'pos', 'wolf', 'night', 'grey', 'R', 'close', 0),
      ph('w2', 'pos', 'wolf', 'night', 'dark', 'R', 'far', 2),
      ph('w3', 'pos', 'wolf', 'night', 'grey', 'L', 'close', 1),
      ph('w4', 'pos', 'wolf', 'grass', 'grey', 'L', 'far', 3),
      ph('w5', 'pos', 'wolf', 'grass', 'dark', 'R', 'close', 0),
      ph('w6', 'pos', 'wolf', 'night', 'grey', 'L', 'far', 3),
      ph('s1', 'neg', 'sheep', 'grass', 'light', 'L', 'close', 1),
      ph('s2', 'neg', 'sheep', 'grass', 'light', 'R', 'far', 0),
      ph('s3', 'neg', 'sheep', 'grass', 'light', 'L', 'far', 2),
      ph('s4', 'neg', 'sheep', 'night', 'light', 'R', 'close', 1),
      ph('s5', 'neg', 'sheep', 'night', 'light', 'L', 'far', 3),
      ph('s6', 'neg', 'sheep', 'grass', 'light', 'R', 'close', 2),
    ],
    test: [
      ph('t1', 'pos', 'wolf', 'grass', 'grey', 'L', 'far', 2),
      ph('t2', 'pos', 'wolf', 'grass', 'dark', 'R', 'close', 1),
      ph('t3', 'pos', 'wolf', 'night', 'grey', 'L', 'close', 0),
      ph('t4', 'neg', 'sheep', 'night', 'light', 'R', 'close', 2),
      ph('t5', 'neg', 'sheep', 'night', 'light', 'L', 'far', 0),
      ph('t6', 'neg', 'sheep', 'grass', 'light', 'R', 'far', 3),
    ],
  },
  {
    id: 'b_zoom', theme: 'wolf', budget: 6, pass: 5,
    title: 'Vicino o lontano?', titleEn: 'Close or Far?',
    story: 'La fototrappola scatta sia primi piani sia foto da lontano, a destra e a sinistra!',
    storyEn: 'The trail-cam shoots both close-ups and distant shots facing left or right!',
    hint: 'Attento allo zoom e alla direzione: non mettere solo lupi vicini e pecore lontane.',
    hintEn: 'Watch zoom and direction: don\'t pick only close-up wolves and distant sheep.',
    album: [
      ph('w1', 'pos', 'wolf', 'grass', 'grey', 'R', 'close', 0),
      ph('w2', 'pos', 'wolf', 'grass', 'dark', 'R', 'close', 1),
      ph('w3', 'pos', 'wolf', 'grass', 'grey', 'R', 'close', 2),
      ph('w4', 'pos', 'wolf', 'grass', 'grey', 'L', 'far', 3),
      ph('w5', 'pos', 'wolf', 'grass', 'dark', 'L', 'far', 0),
      ph('w6', 'pos', 'wolf', 'grass', 'grey', 'L', 'close', 1),
      ph('s1', 'neg', 'sheep', 'grass', 'light', 'L', 'far', 2),
      ph('s2', 'neg', 'sheep', 'grass', 'light', 'L', 'far', 3),
      ph('s3', 'neg', 'sheep', 'grass', 'light', 'L', 'far', 0),
      ph('s4', 'neg', 'sheep', 'grass', 'light', 'R', 'close', 1),
      ph('s5', 'neg', 'sheep', 'grass', 'light', 'R', 'close', 3),
      ph('s6', 'neg', 'sheep', 'grass', 'light', 'R', 'far', 2),
    ],
    test: [
      ph('t1', 'pos', 'wolf', 'grass', 'grey', 'L', 'far', 1),
      ph('t2', 'pos', 'wolf', 'grass', 'dark', 'L', 'far', 2),
      ph('t3', 'pos', 'wolf', 'grass', 'grey', 'R', 'close', 3),
      ph('t4', 'neg', 'sheep', 'grass', 'light', 'R', 'close', 0),
      ph('t5', 'neg', 'sheep', 'grass', 'light', 'R', 'close', 2),
      ph('t6', 'neg', 'sheep', 'grass', 'light', 'L', 'far', 1),
    ],
  },
  {
    id: 'b_cani', theme: 'wolf', budget: 6, pass: 5,
    title: 'I cani pastori!', titleEn: 'Sheepdogs!',
    story: 'I cani pastori difendono il gregge e portano un collare rosso: non sono lupi!',
    storyEn: 'Sheepdogs guard the flock and wear a red collar — they are NOT wolves!',
    hint: 'Includi almeno un cane pastore tra i sicuri, altrimenti l\'IA lo scambia per un lupo!',
    hintEn: 'Include collared sheepdogs among safe animals so the AI learns they are friendly!',
    album: [
      ph('w1', 'pos', 'wolf', 'grass', 'grey', 'R', 'close', 0),
      ph('w2', 'pos', 'wolf', 'snow', 'dark', 'L', 'far', 2),
      ph('w3', 'pos', 'wolf', 'grass', 'dark', 'L', 'close', 1),
      ph('w4', 'pos', 'wolf', 'night', 'grey', 'R', 'far', 3),
      ph('s1', 'neg', 'sheep', 'grass', 'light', 'R', 'close', 0),
      ph('s2', 'neg', 'sheep', 'snow', 'light', 'L', 'far', 1),
      ph('s3', 'neg', 'sheep', 'night', 'dark', 'R', 'close', 2),
      ph('d1', 'neg', 'dog', 'grass', 'grey', 'R', 'close', 1),
      ph('d2', 'neg', 'dog', 'snow', 'dark', 'L', 'far', 3),
      ph('d3', 'neg', 'dog', 'night', 'grey', 'L', 'close', 0),
      ph('w5', 'pos', 'wolf', 'snow', 'grey', 'R', 'close', 3),
      ph('s4', 'neg', 'sheep', 'grass', 'dark', 'L', 'far', 2),
    ],
    test: [
      ph('t1', 'neg', 'dog', 'grass', 'grey', 'L', 'close', 2),
      ph('t2', 'neg', 'dog', 'snow', 'dark', 'R', 'far', 0),
      ph('t3', 'pos', 'wolf', 'grass', 'dark', 'R', 'close', 1),
      ph('t4', 'pos', 'wolf', 'snow', 'grey', 'L', 'far', 3),
      ph('t5', 'neg', 'sheep', 'night', 'dark', 'L', 'close', 1),
      ph('t6', 'pos', 'wolf', 'night', 'grey', 'R', 'close', 2),
    ],
  },
  {
    id: 'b_etichette', theme: 'apple', budget: 6, pass: 5,
    title: 'Etichette sbagliate!', titleEn: 'Wrong Labels!',
    story: 'Qualcuno ha etichettato male 3 foto di mele nell\'archivio: guarda bene la mela, non fidarti solo della scritta!',
    storyEn: 'Someone mislabeled 3 apple photos in the archive: inspect each apple carefully and skip bad labels!',
    hint: 'Evita le carte dove l\'etichetta contraddice la foto (es. mela sana scritta "Marcia")!',
    hintEn: 'Skip cards where the text label contradicts the photo (e.g. a fresh apple tagged "Rotten")!',
    album: [
      ph('r1', 'pos', 'rotten', 'grass', 'dark', 'R', 'close', 0, { tag: 'none' }),
      ph('r2', 'pos', 'rotten', 'crate', 'dark', 'L', 'far', 1, { tag: 'sticker' }),
      ph('r3', 'pos', 'rotten', 'grass', 'dark', 'L', 'close', 2, { tag: 'sticker' }),
      ph('bad1', 'pos', 'fresh', 'crate', 'light', 'R', 'close', 3, { tag: 'sticker', badLabel: true }),
      ph('bad2', 'pos', 'fresh', 'grass', 'light', 'L', 'close', 0, { tag: 'none', badLabel: true }),
      ph('f1', 'neg', 'fresh', 'crate', 'light', 'R', 'close', 1, { tag: 'sticker' }),
      ph('f2', 'neg', 'fresh', 'grass', 'light', 'L', 'far', 2, { tag: 'none' }),
      ph('f3', 'neg', 'fresh', 'grass', 'light', 'R', 'close', 3, { tag: 'none' }),
      ph('bad3', 'neg', 'rotten', 'grass', 'dark', 'L', 'close', 1, { tag: 'none', badLabel: true }),
      ph('r4', 'pos', 'rotten', 'crate', 'dark', 'R', 'far', 2, { tag: 'none' }),
      ph('f4', 'neg', 'fresh', 'crate', 'light', 'L', 'close', 0, { tag: 'none' }),
      ph('r5', 'pos', 'rotten', 'grass', 'dark', 'R', 'close', 3, { tag: 'none' }),
    ],
    test: [
      ph('t1', 'pos', 'rotten', 'crate', 'dark', 'L', 'close', 0, { tag: 'sticker' }),
      ph('t2', 'pos', 'rotten', 'grass', 'dark', 'R', 'far', 1, { tag: 'none' }),
      ph('t3', 'neg', 'fresh', 'grass', 'light', 'L', 'close', 2, { tag: 'none' }),
      ph('t4', 'neg', 'fresh', 'crate', 'light', 'R', 'far', 3, { tag: 'none' }),
      ph('t5', 'pos', 'rotten', 'crate', 'dark', 'R', 'close', 1, { tag: 'none' }),
      ph('t6', 'neg', 'fresh', 'grass', 'light', 'R', 'close', 0, { tag: 'sticker' }),
    ],
  },
  {
    id: 'b_meteo_veicoli', theme: 'vehicle', budget: 6, pass: 5,
    title: 'Pioggia e fango', titleEn: 'Rain & Mud',
    story: 'Arriva il temporale: furgoni e trattori circolano sotto la pioggia, sul fango e sull\'asfalto con adesivi aziendali.',
    storyEn: 'Stormy week! Vans and tractors drive in rain, mud, and on asphalt, some with farm stickers.',
    hint: 'Bilancia meteo, fondo stradale e bollini senza sprecare carte!',
    hintEn: 'Balance weather, road surface, and stickers without wasting cards!',
    album: [
      ph('v1', 'pos', 'van', 'rain', 'light', 'R', 'close', 0, { tag: 'sticker' }),
      ph('v2', 'pos', 'van', 'rain', 'light', 'L', 'far', 1, { tag: 'sticker' }),
      ph('v3', 'pos', 'van', 'mud', 'light', 'L', 'close', 2, { tag: 'none' }),
      ph('v4', 'pos', 'van', 'road', 'light', 'R', 'far', 3, { tag: 'none' }),
      ph('v5', 'pos', 'van', 'rain', 'light', 'R', 'close', 1, { tag: 'none' }),
      ph('bad1', 'pos', 'tractor', 'mud', 'dark', 'L', 'close', 0, { tag: 'none', badLabel: true }),
      ph('tr1', 'neg', 'tractor', 'mud', 'dark', 'L', 'close', 2, { tag: 'none' }),
      ph('tr2', 'neg', 'tractor', 'mud', 'dark', 'R', 'far', 3, { tag: 'none' }),
      ph('tr3', 'neg', 'tractor', 'rain', 'dark', 'R', 'close', 0, { tag: 'sticker' }),
      ph('tr4', 'neg', 'tractor', 'road', 'dark', 'L', 'far', 1, { tag: 'sticker' }),
      ph('tr5', 'neg', 'tractor', 'rain', 'dark', 'L', 'close', 2, { tag: 'none' }),
      ph('bad2', 'neg', 'van', 'road', 'light', 'R', 'close', 3, { tag: 'sticker', badLabel: true }),
    ],
    test: [
      ph('t1', 'pos', 'van', 'mud', 'light', 'L', 'close', 0, { tag: 'none' }),
      ph('t2', 'pos', 'van', 'road', 'light', 'R', 'far', 2, { tag: 'none' }),
      ph('t3', 'pos', 'van', 'rain', 'light', 'L', 'close', 1, { tag: 'sticker' }),
      ph('t4', 'neg', 'tractor', 'rain', 'dark', 'R', 'close', 3, { tag: 'sticker' }),
      ph('t5', 'neg', 'tractor', 'road', 'dark', 'L', 'far', 0, { tag: 'sticker' }),
      ph('t6', 'neg', 'tractor', 'mud', 'dark', 'R', 'close', 2, { tag: 'none' }),
    ],
  },
  {
    id: 'b_finale', theme: 'wolf', budget: 8, pass: 7,
    title: 'Audit della valle', titleEn: 'Valley Grand Audit',
    story: 'Sfida finale: neve, notte, nebbia, pecore nere, cani pastori e 2 etichette sbagliate! Meno carte usi, più monete guadagni.',
    storyEn: 'Final audit: snow, night, fog, black sheep, sheepdogs, and 2 bad labels! Fewer cards = bigger bonus.',
    hint: 'Salta le 2 foto con etichetta sbagliata e bilancia bene sfondi, colori e cani pastori!',
    hintEn: 'Skip the 2 mislabeled photos and balance backgrounds, fur colors, and sheepdogs!',
    album: [
      ph('w1', 'pos', 'wolf', 'snow', 'grey', 'R', 'close', 0),
      ph('w2', 'pos', 'wolf', 'grass', 'dark', 'L', 'far', 1),
      ph('w3', 'pos', 'wolf', 'night', 'grey', 'R', 'close', 2),
      ph('w4', 'pos', 'wolf', 'fog', 'dark', 'L', 'close', 3),
      ph('bad1', 'pos', 'sheep', 'snow', 'light', 'R', 'close', 0, { badLabel: true }),
      ph('s1', 'neg', 'sheep', 'snow', 'dark', 'L', 'close', 1),
      ph('s2', 'neg', 'sheep', 'grass', 'light', 'R', 'far', 2),
      ph('s3', 'neg', 'sheep', 'night', 'dark', 'L', 'close', 3),
      ph('d1', 'neg', 'dog', 'fog', 'grey', 'R', 'close', 0),
      ph('d2', 'neg', 'dog', 'grass', 'dark', 'L', 'far', 1),
      ph('bad2', 'neg', 'wolf', 'fog', 'grey', 'L', 'close', 2, { badLabel: true }),
      ph('s4', 'neg', 'sheep', 'fog', 'light', 'R', 'far', 3),
    ],
    test: [
      ph('t1', 'pos', 'wolf', 'grass', 'grey', 'L', 'far', 0),
      ph('t2', 'pos', 'wolf', 'fog', 'dark', 'R', 'close', 2),
      ph('t3', 'pos', 'wolf', 'night', 'grey', 'L', 'close', 1),
      ph('t4', 'neg', 'sheep', 'snow', 'dark', 'R', 'close', 3),
      ph('t5', 'neg', 'sheep', 'fog', 'dark', 'L', 'far', 0),
      ph('t6', 'neg', 'dog', 'grass', 'grey', 'L', 'close', 2),
      ph('t7', 'neg', 'dog', 'snow', 'dark', 'R', 'far', 1),
      ph('t8', 'pos', 'wolf', 'snow', 'dark', 'R', 'far', 3),
    ],
  },
];

const bgLabel = (bg) => {
  const en = { snow: 'snow', night: 'night', grass: 'grass', fog: 'fog', crate: 'wooden crate', flower: 'yellow flower', leaf: 'green leaf', road: 'asphalt road', mud: 'muddy field', rain: 'rainy sky' };
  const it = { snow: 'neve', night: 'notte', grass: 'erba', fog: 'nebbia', crate: 'cassetta di legno', flower: 'fiore giallo', leaf: 'foglia verde', road: 'asfalto', mud: 'fango', rain: 'pioggia' };
  return (isEn() ? en : it)[bg] || bg;
};

const clsLabel = (theme, cls) => {
  const t = THEMES[theme] || THEMES.wolf;
  const side = cls === 'pos' || cls === 'wolf' ? t.pos : t.neg;
  return isEn() ? side.en : side.it;
};

export const minCardsFor = (lv) => (lv.budget >= 8 ? 5 : 4);

// ------------------------------------------------------------------ Pure ML model (Naive Bayes)
export function trainBiasModel(selected, theme = 'wolf') {
  const n = selected.length;
  const pos = selected.filter((p) => p.cls === 'pos' || p.cls === 'wolf');
  const neg = selected.filter((p) => p.cls === 'neg' || p.cls === 'safe');
  const badLabels = selected.filter((p) => p.badLabel).length;

  const count = (arr, fn) => arr.filter(fn).length;
  // Exact rate-based log-odds: strictly 0 when both classes share the same feature rate (even if pos.length !== neg.length)
  const rateOdds = (fn) => {
    const rp = count(pos, fn) / Math.max(1, pos.length);
    const rn = count(neg, fn) / Math.max(1, neg.length);
    return Math.log((rp + 0.25) / (rn + 0.25));
  };

  const posName = clsLabel(theme, 'pos');
  const negName = clsLabel(theme, 'neg');
  const seenBgs = new Set(selected.map((x) => x.bg));

  const predict = (p) => {
    if (!pos.length) return { pred: 'neg', reason: tr(`Non hai scelto nessun esempio di "${posName}"!`, `You didn't include any "${posName}" examples!`) };
    if (!neg.length) return { pred: 'pos', reason: tr(`Non hai scelto nessun esempio di "${negName}"!`, `You didn't include any "${negName}" examples!`) };

    const priorScore = Math.log((pos.length / n) / (neg.length / n)) * 1.65;
    const bgScore = rateOdds((x) => x.bg === p.bg) * 1.85;
    const tagWeight = (theme === 'apple' || theme === 'vehicle') ? 1.85 : 0;
    const tagScore = tagWeight ? rateOdds((x) => x.tag === p.tag) * tagWeight : 0;
    const zoomScore = rateOdds((x) => x.zoom === p.zoom) * 1.0;
    // Apples are radially symmetric — never invent a fake "direction" shortcut for apples!
    const dirWeight = theme === 'apple' ? 0 : 0.95;
    const dirScore = dirWeight ? rateOdds((x) => x.dir === p.dir) * dirWeight : 0;
    const coatWeight = theme === 'wolf' ? 1.45 : 0;
    const coatScore = coatWeight ? rateOdds((x) => x.coat === p.coat) * coatWeight : 0;

    const sawDogs = count(neg, (x) => x.kind === 'dog') > 0;
    const labelPurity = selected.filter((x) => !x.badLabel).length / Math.max(1, n);
    let shapeScore = 0;
    if (p.kind === 'dog') shapeScore = sawDogs ? -1.45 * (2 * labelPurity - 0.85) : 1.05;
    else if (p.cls === 'pos' || p.cls === 'wolf') shapeScore = 1.55 * (2 * labelPurity - 0.85);
    else shapeScore = -1.55 * (2 * labelPurity - 0.85);

    const truth = (p.cls === 'pos' || p.cls === 'wolf') ? 'pos' : 'neg';
    const unseenBg = !seenBgs.has(p.bg);

    let total = priorScore + bgScore + tagScore + coatScore + zoomScore + dirScore + shapeScore;
    let pred = total >= 0 ? 'pos' : 'neg';
    let reason = '';

    // If the AI has NEVER seen this test environment at all in training, it fails to generalize there!
    if (unseenBg && pred === truth) {
      pred = truth === 'pos' ? 'neg' : 'pos';
      reason = tr(
        `Ambiente mai visto ("${bgLabel(p.bg)}"): includi esempi anche su ${bgLabel(p.bg)} nel training!`,
        `Unseen environment ("${bgLabel(p.bg)}"): include examples on ${bgLabel(p.bg)} in your training set!`,
      );
    } else if (pred !== truth) {
      if (badLabels > 0) reason = tr('Hai incluso carte con etichetta sbagliata: hanno confuso l\'IA!', 'Mislabeled cards in your training set confused the AI!');
      else if (p.kind === 'dog' && !sawDogs) reason = tr('L\'IA non ha mai visto cani pastori col collare tra i sicuri!', 'The AI never saw collared sheepdogs among safe examples!');
      else if (unseenBg) reason = tr(`Ambiente mai visto ("${bgLabel(p.bg)}"): includi esempi anche su ${bgLabel(p.bg)}!`, `Unseen environment ("${bgLabel(p.bg)}"): include examples on ${bgLabel(p.bg)}!`);
      else {
        const sideOf = (s) => (s > 0 ? posName : negName);
        const cues = [
          { mag: Math.abs(priorScore), txt: pos.length < neg.length ? tr(`Troppo pochi esempi di "${posName}" nel set!`, `Too few "${posName}" examples in your set!`) : tr(`Troppo pochi esempi di "${negName}" nel set!`, `Too few "${negName}" examples in your set!`) },
          { mag: Math.abs(bgScore), txt: tr(`Scorciatoia sfondo: l'IA collega "${bgLabel(p.bg)}" a ${sideOf(bgScore)}!`, `Background shortcut: AI linked "${bgLabel(p.bg)}" with ${sideOf(bgScore)}!`) },
          { mag: Math.abs(tagScore), txt: tr(`Scorciatoia bollino: l'IA guarda il bollino oro invece del soggetto!`, `Sticker shortcut: AI looked at the gold sticker instead of the subject!`) },
          { mag: Math.abs(coatScore), txt: tr(`Scorciatoia colore pelo: l'IA associa quel colore a ${sideOf(coatScore)}!`, `Fur-color shortcut: AI linked that coat color with ${sideOf(coatScore)}!`) },
          { mag: Math.abs(zoomScore), txt: tr(`Scorciatoia dimensione: l'IA associa "${p.zoom === 'close' ? 'grande/vicino' : 'piccolo/lontano'}" a ${sideOf(zoomScore)}!`, `Size/zoom shortcut: AI linked "${p.zoom === 'close' ? 'large/close' : 'small/far'}" with ${sideOf(zoomScore)}!`) },
          ...(dirWeight > 0 ? [{ mag: Math.abs(dirScore), txt: tr('Scorciatoia direzione: l\'IA guarda da che lato è girato il soggetto!', 'Direction shortcut: AI used which way the subject is facing!') }] : []),
        ].sort((a, b) => b.mag - a.mag);
        reason = cues[0].txt;
      }
    }
    return { pred, reason, total };
  };

  return { predict, pos: pos.length, neg: neg.length, wolves: pos.length, safes: neg.length, badLabels };
}

export function evaluateBias(lv, selected) {
  const minCards = minCardsFor(lv);
  const model = trainBiasModel(selected, lv.theme);
  const results = lv.test.map((p) => {
    const r = model.predict(p);
    const truth = (p.cls === 'pos' || p.cls === 'wolf') ? 'pos' : 'neg';
    return { photo: p, pred: r.pred, ok: r.pred === truth, reason: r.reason };
  });
  const right = results.filter((r) => r.ok).length;
  const enoughData = selected.length >= minCards;
  const pass = enoughData && right >= lv.pass;
  const saved = Math.max(0, lv.budget - selected.length);
  const efficiencyBonus = pass ? Math.min(2, saved) : 0;
  const stars = !pass ? 0 : right === lv.test.length ? 3 : right >= lv.pass + 1 ? 2 : 1;
  return { model, results, right, total: lv.test.length, pass, stars, efficiencyBonus, saved, enoughData, minCards };
}

// ------------------------------------------------------------------ Multi-Theme Pixel-Art Card Renderer
function drawCardBg(ctx, w, h, p) {
  const hor = Math.round(h * (p.zoom === 'far' ? 0.36 : 0.46));
  const sc = p.scene || 0;

  if (p.bg === 'crate') {
    // Warm wooden farm crate planks
    ctx.fillStyle = '#c89b63'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a87a45';
    for (let y = 0; y < h; y += 11) ctx.fillRect(0, y, w, 2);
    ctx.fillStyle = '#ddb47c';
    for (let y = 3; y < h; y += 11) ctx.fillRect(0, y, w, 2);
    ctx.fillStyle = '#6f4b24';
    ctx.fillRect(0, 0, 4, h); ctx.fillRect(w - 4, 0, 4, h);
    return hor;
  }
  if (p.bg === 'flower') {
    // Bright yellow sunflower / meadow petals backdrop
    ctx.fillStyle = '#89c4e1'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f2c138';
    const cx = w / 2, cy = h * 0.56;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + sc * 0.2;
      ctx.fillRect(Math.round(cx + Math.cos(a) * 18 - 6), Math.round(cy + Math.sin(a) * 14 - 5), 12, 10);
    }
    ctx.fillStyle = '#ffe066'; ctx.fillRect(Math.round(cx - 14), Math.round(cy - 10), 28, 20);
    ctx.fillStyle = '#99642c'; ctx.fillRect(Math.round(cx - 8), Math.round(cy - 6), 16, 12);
    return hor;
  }
  if (p.bg === 'leaf') {
    // Lush green orchard leaf closeup
    ctx.fillStyle = '#4e8a45'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#66a857'; ctx.fillRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#3b6e34';
    ctx.fillRect(0, Math.round(h / 2) - 1, w, 2);
    for (let x = 10; x < w - 8; x += 14) {
      ctx.fillRect(x, 6, 2, Math.round(h / 2) - 7);
      ctx.fillRect(x + 4, Math.round(h / 2) + 1, 2, Math.round(h / 2) - 7);
    }
    return hor;
  }

  const skies = {
    grass: ['#6eaed1', '#8cc5e0', '#b8deeb'],
    snow: ['#7ba8ba', '#9fc5d4', '#cfe3ea'],
    night: ['#151a2e', '#202946', '#2e3a5c'],
    fog: ['#9daab0', '#b6c1c6', '#cfd8db'],
    road: ['#7eb5d4', '#9ecce3', '#c8e3f0'],
    mud: ['#849ca8', '#9eb4be', '#c2d2d9'],
    rain: ['#4b5e6e', '#627687', '#7f93a3'],
  }[p.bg] || ['#6eaed1', '#8cc5e0', '#b8deeb'];

  const band = Math.max(1, Math.ceil(hor / 3));
  ctx.fillStyle = skies[0]; ctx.fillRect(0, 0, w, band);
  ctx.fillStyle = skies[1]; ctx.fillRect(0, band, w, band);
  ctx.fillStyle = skies[2]; ctx.fillRect(0, band * 2, w, hor - band * 2 + 1);

  if (p.bg === 'night') {
    ctx.fillStyle = '#f5ca63';
    const mx = sc % 2 === 0 ? w - 12 : 9;
    ctx.fillRect(mx, 4, 5, 5);
    ctx.fillStyle = skies[0]; ctx.fillRect(mx + 2, 4, 3, 3);
    ctx.fillStyle = '#fbf7ef';
    for (let i = 0; i < 7; i++) ctx.fillRect((i * 13 + sc * 7 + 4) % w, (i * 5 + 2) % Math.max(4, hor - 6), 1, 1);
  } else if (p.bg === 'grass' || p.bg === 'road') {
    ctx.fillStyle = '#f4f8fa';
    const cx = (sc * 19 + 8) % Math.max(12, w - 16);
    ctx.fillRect(cx, 5, 12, 3); ctx.fillRect(cx + 2, 3, 7, 2);
  }

  // Mountain ridge
  const mCol = p.bg === 'night' ? '#253147' : p.bg === 'snow' ? '#8ea8b5' : p.bg === 'rain' ? '#495a66' : '#638ea0';
  for (let x = 0; x < w; x++) {
    const mh = Math.max(2, Math.round(6 + Math.sin((x + sc * 17) / 11) * 4 + Math.cos((x + sc * 7) / 6) * 2));
    ctx.fillStyle = mCol;
    ctx.fillRect(x, hor - mh, 1, mh + 1);
  }

  const grounds = {
    grass: ['#66a055', '#5a924a', '#7ab366'],
    snow: ['#e6eff2', '#d7e5ea', '#f5fafc'],
    night: ['#24383a', '#1d2f32', '#2e4647'],
    fog: ['#809482', '#738776', '#98aa9a'],
    road: ['#586068', '#4a5259', '#666e76'],
    mud: ['#7d593d', '#694930', '#8f694b'],
    rain: ['#4c6b53', '#3f5c46', '#5b7a62'],
  }[p.bg] || ['#66a055', '#5a924a', '#7ab366'];

  ctx.fillStyle = grounds[0]; ctx.fillRect(0, hor, w, h - hor);
  ctx.fillStyle = grounds[1]; ctx.fillRect(0, hor, w, 3);
  ctx.fillStyle = grounds[2]; ctx.fillRect(0, hor + Math.round((h - hor) * 0.55), w, Math.round((h - hor) * 0.45));

  if (p.bg === 'road') {
    ctx.fillStyle = '#f2e8cf';
    for (let x = 4; x < w; x += 14) ctx.fillRect(x, hor + Math.round((h - hor) * 0.48), 8, 2);
  } else if (p.bg === 'mud') {
    ctx.fillStyle = '#4e3522';
    ctx.fillRect(6, hor + 8, 16, 4); ctx.fillRect(w - 22, hor + 14, 15, 4);
  } else if (p.bg === 'rain') {
    ctx.fillStyle = 'rgba(205, 228, 245, 0.65)';
    for (let i = 0; i < 16; i++) {
      const rx = (i * 11 + sc * 5) % w;
      const ry = (i * 9 + sc * 7) % h;
      ctx.fillRect(rx, ry, 1, 5);
    }
  } else if (p.bg === 'fog') {
    ctx.fillStyle = 'rgba(235, 242, 244, 0.34)';
    ctx.fillRect(0, hor - 3, w, 7);
    ctx.fillRect(0, hor + 11, w, 4);
  }
  return hor;
}

function drawApple(ctx, cx, cy, rotten, sc = 1) {
  const px = (x, y, w = 1, h = 1) => ctx.fillRect(Math.round(cx + x * sc), Math.round(cy + y * sc), Math.ceil(w * sc), Math.ceil(h * sc));
  ctx.fillStyle = 'rgba(20,30,35,0.22)'; px(-9, 9, 18, 2);
  // Outline
  ctx.fillStyle = '#22313a';
  px(-9, -6, 18, 15); px(-7, -8, 14, 19);
  px(-1, -12, 2, 5); // stem
  // Flesh
  ctx.fillStyle = rotten ? '#7a633b' : '#d94832';
  px(-8, -5, 16, 13); px(-6, -7, 12, 17);
  // Highlight or rot spots
  if (rotten) {
    ctx.fillStyle = '#4a3a21';
    px(-5, -3, 5, 5); px(2, 1, 5, 5); px(-2, 4, 4, 3);
    ctx.fillStyle = '#9aa84c';
    px(1, -4, 3, 2); px(-6, 3, 2, 2); // mold specks
    ctx.fillStyle = '#5c462b'; px(0, -11, 2, 4);
  } else {
    ctx.fillStyle = '#ff7d63'; px(-6, -5, 4, 4);
    ctx.fillStyle = '#fff3e0'; px(-5, -4, 2, 2);
    ctx.fillStyle = '#5a8f3d'; px(1, -11, 5, 3); // crisp green leaf
    ctx.fillStyle = '#5c4028'; px(-1, -11, 2, 4);
  }
}

function drawInsect(ctx, cx, cy, wasp, dir = 'R', sc = 1) {
  const f = dir === 'L' ? -1 : 1;
  const px = (x, y, w = 1, h = 1) => {
    const rx = f === 1 ? cx + x * sc : cx - (x + w) * sc;
    ctx.fillRect(Math.round(rx), Math.round(cy + y * sc), Math.ceil(w * sc), Math.ceil(h * sc));
  };
  // Wings
  ctx.fillStyle = 'rgba(245, 250, 255, 0.82)';
  px(-4, -11, 7, 6); px(1, -10, 6, 5);
  ctx.fillStyle = '#22313a';
  if (wasp) {
    // Sleek pointed wasp with thin waist & stinger
    px(-11, -3, 10, 5); px(-13, -1, 3, 2); // sharp stinger + pointed abdomen
    px(-1, -2, 3, 3); // narrow waist
    px(2, -4, 6, 6); // thorax
    px(8, -4, 4, 5); // head
    ctx.fillStyle = '#f5d22e';
    px(-9, -2, 2, 3); px(-5, -2, 2, 3); px(3, -3, 4, 4);
    ctx.fillStyle = '#1b2226';
    px(-7, -2, 2, 3); px(-3, -2, 2, 3); px(9, -3, 2, 2);
  } else {
    // Round fuzzy bee
    px(-9, -5, 16, 10); px(-7, -7, 12, 14);
    ctx.fillStyle = '#f5b82e';
    px(-8, -4, 14, 8); px(-6, -6, 10, 12);
    ctx.fillStyle = '#241e18';
    px(-5, -5, 3, 10); px(0, -5, 3, 10);
    px(5, -3, 3, 5); // fuzzy head
    ctx.fillStyle = '#fff'; px(6, -2, 1, 1);
  }
}

function drawVehicle(ctx, cx, by, van, dir = 'R', sc = 1) {
  const f = dir === 'L' ? -1 : 1;
  const px = (x, y, w = 1, h = 1) => {
    const rx = f === 1 ? cx + x * sc : cx - (x + w) * sc;
    ctx.fillRect(Math.round(rx), Math.round(by + y * sc), Math.ceil(w * sc), Math.ceil(h * sc));
  };
  ctx.fillStyle = 'rgba(20,30,35,0.28)'; px(-15, 0, 30, 2);
  if (van) {
    // Boxy white/blue delivery van with equal wheels
    ctx.fillStyle = '#22313a';
    px(-15, -16, 25, 14); px(8, -13, 7, 11);
    ctx.fillStyle = '#f2f5f7';
    px(-14, -15, 23, 12); px(9, -12, 5, 9);
    ctx.fillStyle = '#3f7696';
    px(-14, -8, 23, 3); // blue stripe
    ctx.fillStyle = '#89c4e1';
    px(9, -11, 4, 4); // windshield
    ctx.fillStyle = '#1f262b';
    px(-11, -5, 6, 6); px(6, -5, 6, 6);
    ctx.fillStyle = '#a5b1b8';
    px(-9, -3, 2, 2); px(8, -3, 2, 2);
  } else {
    // Classic red farm tractor: giant rear wheel, small front wheel, exhaust chimney
    ctx.fillStyle = '#22313a';
    px(-13, -18, 12, 12); px(-2, -13, 14, 9); px(7, -20, 3, 8);
    ctx.fillStyle = '#d94832';
    px(-12, -17, 10, 10); px(-1, -12, 12, 7);
    ctx.fillStyle = '#89c4e1';
    px(-10, -16, 6, 5); // cab window
    ctx.fillStyle = '#47545c'; px(8, -19, 1, 6); // exhaust
    ctx.fillStyle = '#1f262b';
    px(-14, -10, 11, 11); // giant rear tire
    px(5, -6, 6, 7); // small front tire
    ctx.fillStyle = '#f5ca63';
    px(-11, -7, 5, 5); px(7, -4, 2, 3);
  }
}

function drawGoldSticker(ctx) {
  // Bright gold "DOC / FARM" sticker badge in top-left corner of card (clear of top-right checkbox!)
  ctx.fillStyle = '#22313a';
  ctx.fillRect(4, 4, 14, 14);
  ctx.fillStyle = '#f5ca63';
  ctx.fillRect(5, 5, 12, 12);
  ctx.fillStyle = '#fff4c4';
  ctx.fillRect(7, 7, 8, 3);
  ctx.fillStyle = '#a66516';
  ctx.fillRect(7, 11, 8, 4);
}

function drawPhoto(canvas, p) {
  const { ctx, W: w, H: h } = fitPixelCanvas(canvas);
  const hor = drawCardBg(ctx, w, h, p);
  const sc = p.zoom === 'far' ? 1.15 : 1.6;
  const cx = Math.round(w / 2);
  const by = Math.round(hor + (h - hor) * (p.zoom === 'far' ? 0.56 : 0.78));
  const cy = Math.round(h * 0.54);

  if (p.kind === 'wolf') drawDetailedWolf(ctx, cx, by, p.coat, p.dir, sc);
  else if (p.kind === 'sheep') drawDetailedSheep(ctx, cx, by, p.coat, p.dir, sc);
  else if (p.kind === 'dog') drawDetailedDog(ctx, cx, by, p.coat, p.dir, sc);
  else if (p.kind === 'rotten' || p.kind === 'fresh') drawApple(ctx, cx, cy, p.kind === 'rotten', sc * 1.15);
  else if (p.kind === 'wasp' || p.kind === 'bee') drawInsect(ctx, cx, cy, p.kind === 'wasp', p.dir, sc * 1.15);
  else if (p.kind === 'van' || p.kind === 'tractor') drawVehicle(ctx, cx, by, p.kind === 'van', p.dir, sc * 1.05);

  if (p.tag === 'sticker') drawGoldSticker(ctx, w);
}

// ------------------------------------------------------------------ Interactive Controller
export class BiasGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
    this.selected = new Set();
    this.lastEval = null;
    this.flipTimers = [];
  }

  clearFlipTimers() {
    for (const id of this.flipTimers) clearTimeout(id);
    this.flipTimers = [];
  }

  load(i) {
    this.clearFlipTimers();
    this.li = i;
    this.lv = BIAS_LEVELS[i];
    this.selected = new Set();
    this.lastEval = null;
    this.render();
  }

  budgetTier(n) {
    const b = this.lv.budget;
    if (n >= b) return 'tier-max';
    if (n === b - 1) return 'tier-warn';
    return 'tier-ok';
  }

  updateHeaderAndCounter(flashOver = false) {
    const lv = this.lv;
    const n = this.selected.size;
    const minC = minCardsFor(lv);
    const tier = this.budgetTier(n);
    const title = isEn() ? lv.titleEn : lv.title;
    this.host.updateHeader(this.li, BIAS_LEVELS.length, `${title} · ${n}/${lv.budget}`);

    const pill = this.mount.querySelector('#b-counter');
    if (pill) {
      pill.className = `bias-counter ${tier}${flashOver ? ' over-flash' : ''}`;
      pill.textContent = flashOver
        ? tr(`Massimo ${lv.budget} carte! Togli una carta o testa con meno carte.`, `Max ${lv.budget} cards! Deselect one or test with fewer.`)
        : n < minC
          ? tr(`${n} / ${lv.budget} carte · Scegli almeno ${minC} carte (${minC} = bonus max!)`, `${n} / ${lv.budget} cards · Pick at least ${minC} (${minC} = max bonus!)`)
          : n < lv.budget
            ? tr(`${n} / ${lv.budget} carte · Bonus efficienza: +${Math.min(2, lv.budget - n)}`, `${n} / ${lv.budget} cards · Efficiency bonus: +${Math.min(2, lv.budget - n)}`)
            : tr(`${n} / ${lv.budget} carte (massimo raggiunto)`, `${n} / ${lv.budget} cards (max reached)`);
      if (flashOver) {
        const sc = this.mount.querySelector('#b-scroll');
        if (sc) sc.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
    const testBtn = this.mount.querySelector('#b-test');
    if (testBtn) testBtn.disabled = n < minC;
  }

  cardHTML(p, theme, isSel) {
    const lbl = clsLabel(theme, p.cls);
    const badgeCls = (p.cls === 'pos' || p.cls === 'wolf') ? 'w' : 's';
    return `<button class="bias-card${isSel ? ' sel' : ''}" data-id="${p.id}" aria-pressed="${isSel}">` +
      `<canvas class="bias-can" data-pid="${p.id}"></canvas>` +
      `<span class="bias-tag ${badgeCls}">${lbl}</span>` +
      '<span class="bias-check" aria-hidden="true"></span>' +
    '</button>';
  }

  render() {
    this.clearFlipTimers();
    const lv = this.lv;
    const ev = this.lastEval;
    const n = this.selected.size;
    const story = isEn() ? lv.storyEn : lv.story;
    const hint = isEn() ? lv.hintEn : lv.hint;
    const title = isEn() ? lv.titleEn : lv.title;
    this.host.updateHeader(this.li, BIAS_LEVELS.length, `${title} · ${n}/${lv.budget}`);

    let bodyHTML = '';
    if (!ev) {
      // SELECTION PHASE — smooth in-place toggling without resetting scroll!
      bodyHTML =
        `<div class="bias-counter ${this.budgetTier(n)}" id="b-counter"></div>` +
        `<div class="bias-sec-head">${tr('Archivio di addestramento (tocca per selezionare)', 'Training archive (tap to select)')}</div>` +
        '<div class="bias-grid">' +
        lv.album.map((p) => this.cardHTML(p, lv.theme, this.selected.has(p.id))).join('') +
        '</div>';
    } else {
      // TEST PHASE — Test Set at very top with flip-reveal, then Selected (yellow), then Unselected!
      const selCards = lv.album.filter((p) => this.selected.has(p.id));
      const unselCards = lv.album.filter((p) => !this.selected.has(p.id));
      const firstErr = ev.results.find((r) => !r.ok);
      const diagBox = firstErr
        ? `<div class="bias-diag err"><b>${tr('Perché ha sbagliato:', 'Why it failed:')}</b> ${firstErr.reason}</div>`
        : `<div class="bias-diag ok"><b>${tr('Perfetto!', 'Spot on!')}</b> ${tr('L\'IA ha imparato le caratteristiche vere e non una scorciatoia!', 'The AI learned the true features instead of a shortcut!')}</div>`;

      const testCards = ev.results.map((r, idx) => {
        const predLbl = clsLabel(lv.theme, r.pred);
        return `<div class="bias-flip-wrap" data-flip="${idx}">` +
          '<div class="bias-flip-inner">' +
            '<div class="bias-flip-back"><span class="bias-qmark">?</span></div>' +
            `<div class="bias-card test ${r.ok ? 'ok' : 'err'} bias-flip-front">` +
              `<canvas class="bias-can" data-tid="${r.photo.id}"></canvas>` +
              `<span class="bias-tag ${r.ok ? 'ok' : 'err'}">${spriteImgHTML(r.ok ? 'u_yes' : 'u_noRed', 14, 14)} ${tr('IA:', 'AI:')} ${predLbl}</span>` +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('');

      bodyHTML =
        `<div class="bias-sec-head">${tr(`Set di test (${ev.right}/${ev.total} giuste)`, `Test set (${ev.right}/${ev.total} correct)`)}</div>` +
        `<div class="bias-grid test-grid">${testCards}</div>` +
        diagBox +
        `<div class="bias-sec-head sel-head">${tr(`Carte selezionate per l'addestramento (${selCards.length}/${lv.budget})`, `Selected training cards (${selCards.length}/${lv.budget})`)}</div>` +
        `<div class="bias-grid sel-group">${selCards.map((p) => this.cardHTML(p, lv.theme, true)).join('')}</div>` +
        (unselCards.length
          ? `<div class="bias-sec-head unsel-head">${tr(`Carte non selezionate (${unselCards.length})`, `Unselected cards (${unselCards.length})`)}</div>` +
            `<div class="bias-grid unsel-group">${unselCards.map((p) => this.cardHTML(p, lv.theme, false)).join('')}</div>`
          : '');
    }

    let resHTML = hint;
    if (ev) {
      const st = [0, 1, 2].map((i) => `<span class="o-star${i < ev.stars ? ' on' : ''}"></span>`).join('');
      const bonusNote = ev.pass && ev.efficiencyBonus > 0
        ? ` · ${tr(`Bonus efficienza +${ev.efficiencyBonus} (${this.selected.size}/${lv.budget} carte!)`, `Efficiency bonus +${ev.efficiencyBonus} (${this.selected.size}/${lv.budget} cards!)`)}`
        : ev.pass
          ? ` · ${tr('Consiglio: prova con meno carte per monete bonus!', 'Tip: pass with fewer cards for bonus coins!')}`
          : '';
      const coinSpan = ev.earned > 0 ? `<span class="o-coins">+${ev.earned} ${spriteImgHTML('u_coin', 16, 16)}</span>` : '';
      resHTML = `<div class="o-res-top"><span class="o-stars">${st}</span><span><b>${ev.right}/${ev.total}</b></span>${coinSpan}</div>` +
        `<div class="o-res-note">${ev.pass ? tr('Ottimo dataset!', 'Great dataset!') : tr('Confronta le carte gialle col test e riprova!', 'Compare your yellow cards with the test and retry!')}${bonusNote}</div>`;
    }

    const last = this.li === BIAS_LEVELS.length - 1;
    const canNext = !last && this.host.isLevelOpen('curation', this.li + 1);
    const minC = minCardsFor(lv);
    const actHTML = ev
      ? `<button class="btn big" id="b-edit">${tr('Modifica carte', 'Edit cards')}</button>` +
        `<button class="btn primary big${canNext ? ' ready' : ''}" id="b-next" ${canNext ? '' : 'disabled'}>${tr('Avanti', 'Next')}</button>`
      : `<button class="btn" id="b-clear" aria-label="${tr('Pulisci', 'Clear')}">✕</button>` +
        `<button class="btn primary big" id="b-test" ${n < minC ? 'disabled' : ''}>${tr('Metti alla prova l\'IA', 'Test AI')}</button>`;

    this.mount.innerHTML =
      `<div class="bias-story">${story}</div>` +
      `<div class="bias-scroll" id="b-scroll">${bodyHTML}</div>` +
      `<div class="s-bottom"><div class="o-result">${resHTML}</div><div class="s-actions">${actHTML}</div></div>`;

    if (!ev) this.updateHeaderAndCounter(false);

    // Paint card canvases
    const byId = new Map(lv.album.map((p) => [p.id, p]));
    const byTid = new Map(lv.test.map((p) => [p.id, p]));
    for (const c of this.mount.querySelectorAll('canvas[data-pid]')) {
      const p = byId.get(c.dataset.pid);
      if (p) drawPhoto(c, p);
    }
    for (const c of this.mount.querySelectorAll('canvas[data-tid]')) {
      const p = byTid.get(c.dataset.tid);
      if (p) drawPhoto(c, p);
    }

    // Wire events
    if (!ev) {
      // Toggle in-place so the scroll container NEVER jumps!
      this.mount.querySelectorAll('.bias-card[data-id]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.dataset.id;
          if (this.selected.has(id)) {
            this.selected.delete(id);
            b.classList.remove('sel');
            b.setAttribute('aria-pressed', 'false');
            this.updateHeaderAndCounter(false);
          } else if (this.selected.size < lv.budget) {
            this.selected.add(id);
            b.classList.add('sel');
            b.setAttribute('aria-pressed', 'true');
            this.updateHeaderAndCounter(false);
          } else {
            // Over limit -> scroll to top and flash red max warning!
            this.updateHeaderAndCounter(true);
          }
        });
      });
      this.mount.querySelector('#b-clear')?.addEventListener('click', () => {
        this.selected.clear();
        this.mount.querySelectorAll('.bias-card.sel').forEach((b) => {
          b.classList.remove('sel');
          b.setAttribute('aria-pressed', 'false');
        });
        this.updateHeaderAndCounter(false);
      });
      this.mount.querySelector('#b-test')?.addEventListener('click', () => this.runTest());
    } else {
      // Staggered 3D card flip reveal for the test set!
      const flips = [...this.mount.querySelectorAll('.bias-flip-wrap')];
      flips.forEach((el, idx) => {
        const t = setTimeout(() => el.classList.add('flipped'), 120 + idx * 130);
        this.flipTimers.push(t);
      });
      // Clicking any selected/unselected card jumps straight back to edit with that toggle
      this.mount.querySelectorAll('.bias-card[data-id]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.dataset.id;
          if (this.selected.has(id)) this.selected.delete(id);
          else if (this.selected.size < lv.budget) this.selected.add(id);
          this.lastEval = null;
          this.render();
        });
      });
      this.mount.querySelector('#b-edit')?.addEventListener('click', () => {
        this.lastEval = null;
        this.render();
      });
      this.mount.querySelector('#b-next')?.addEventListener('click', () => {
        if (this.li + 1 < BIAS_LEVELS.length) this.host.load(this.li + 1);
      });
    }
  }

  runTest() {
    const sel = this.lv.album.filter((p) => this.selected.has(p.id));
    if (sel.length < 2) return;
    const ev = evaluateBias(this.lv, sel);
    let earned = 0;
    if (ev.pass) {
      const basePay = CONFIG.HERD.PAY[3 - ev.stars] || 4;
      earned = this.host.recordPass('curation', this.lv.id, ev.stars, basePay + ev.efficiencyBonus);
    }
    this.lastEval = { ...ev, earned };
    this.render();
    const sc = this.mount.querySelector('#b-scroll');
    if (sc) sc.scrollTop = 0;
  }
}
