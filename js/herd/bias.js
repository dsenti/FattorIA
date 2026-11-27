// Il pascolo — Opzione 1: "Lupo o pecora?" (Dataset Bias & Shortcut Learning, 9 levels).
// The player curates a limited training photo set from a mountain photo album to train a real
// Naive Bayes classifier (wolf vs safe: sheep/sheepdog). Biased selections cause the AI to learn
// shortcuts (e.g. snow = wolf, night = wolf, dark coat = wolf) and fail on real mountain tests.
import { CONFIG } from '../config.js';
import { fitPixelCanvas } from '../pixel.js';
import { withPixels, spriteImgHTML } from '../weighing/sprites.js';

export const BIAS_HELP =
  '<h2>Il pascolo · Opzione 1: Lupo o pecora?</h2>' +
  '<p>Devi addestrare una fototrappola IA a distinguere i <b>lupi</b> da <b>pecore e cani pastori</b>.</p>' +
  '<p>Scegli le foto per il <b>dataset di addestramento</b>: se quasi tutti i lupi sono sulla neve o di notte, l\'IA impara una scorciatoia (<b>bias</b> dei dati) e sbaglia nel test reale!</p>' +
  '<p>Guarda gli indicatori <b>Cosa sta imparando l\'IA</b>, bilancia esempi e sfondi, poi tocca <b>Metti alla prova</b>.</p>';

// Photo item: { id, cls: 'wolf'|'safe', animal: 'wolf'|'sheep'|'dog', bg: 'grass'|'snow'|'night'|'fog', coat: 'light'|'dark'|'grey', badLabel?: true }
const ph = (id, cls, animal, bg, coat, extra = {}) => ({ id, cls, animal, bg, coat, ...extra });

export const BIAS_LEVELS = [
  {
    id: 'b_neve', title: 'Neve e lupi', budget: 6, pass: 5,
    story: 'In inverno le pecore camminano sulla neve e i lupi scendono sull\'erba.',
    hint: 'Se scegli solo lupi sulla neve e pecore sull\'erba, l\'IA impara "neve = lupo"!',
    album: [
      ph('w1', 'wolf', 'wolf', 'snow', 'grey'), ph('w2', 'wolf', 'wolf', 'snow', 'grey'),
      ph('w3', 'wolf', 'wolf', 'snow', 'dark'), ph('w4', 'wolf', 'wolf', 'grass', 'grey'),
      ph('w5', 'wolf', 'wolf', 'grass', 'dark'), ph('w6', 'wolf', 'wolf', 'grass', 'grey'),
      ph('s1', 'safe', 'sheep', 'grass', 'light'), ph('s2', 'safe', 'sheep', 'grass', 'light'),
      ph('s3', 'safe', 'sheep', 'grass', 'light'), ph('s4', 'safe', 'sheep', 'snow', 'light'),
      ph('s5', 'safe', 'sheep', 'snow', 'light'), ph('s6', 'safe', 'sheep', 'snow', 'light'),
    ],
    test: [
      ph('t1', 'wolf', 'wolf', 'grass', 'grey'), ph('t2', 'wolf', 'wolf', 'grass', 'dark'),
      ph('t3', 'wolf', 'wolf', 'snow', 'grey'), ph('t4', 'safe', 'sheep', 'snow', 'light'),
      ph('t5', 'safe', 'sheep', 'snow', 'light'), ph('t6', 'safe', 'sheep', 'grass', 'light'),
    ],
  },
  {
    id: 'b_notte', title: 'Notte sul pascolo', budget: 6, pass: 5,
    story: 'Di notte anche le pecore pascolano, e i lupi possono arrivare di giorno.',
    hint: 'Mescola foto di giorno e di notte per entrambi i tipi.',
    album: [
      ph('w1', 'wolf', 'wolf', 'night', 'grey'), ph('w2', 'wolf', 'wolf', 'night', 'dark'),
      ph('w3', 'wolf', 'wolf', 'night', 'grey'), ph('w4', 'wolf', 'wolf', 'grass', 'grey'),
      ph('w5', 'wolf', 'wolf', 'grass', 'dark'), ph('w6', 'wolf', 'wolf', 'grass', 'grey'),
      ph('s1', 'safe', 'sheep', 'grass', 'light'), ph('s2', 'safe', 'sheep', 'grass', 'light'),
      ph('s3', 'safe', 'sheep', 'grass', 'light'), ph('s4', 'safe', 'sheep', 'night', 'light'),
      ph('s5', 'safe', 'sheep', 'night', 'light'), ph('s6', 'safe', 'sheep', 'night', 'light'),
    ],
    test: [
      ph('t1', 'wolf', 'wolf', 'grass', 'grey'), ph('t2', 'wolf', 'wolf', 'grass', 'dark'),
      ph('t3', 'wolf', 'wolf', 'night', 'grey'), ph('t4', 'safe', 'sheep', 'night', 'light'),
      ph('t5', 'safe', 'sheep', 'night', 'light'), ph('t6', 'safe', 'sheep', 'grass', 'light'),
    ],
  },
  {
    id: 'b_nere', title: 'Pecore nere', budget: 6, pass: 5,
    story: 'Nel gregge ci sono pecore nere, e in montagna vivono anche lupi chiari.',
    hint: 'Non far imparare all\'IA che "pelo scuro = lupo"!',
    album: [
      ph('w1', 'wolf', 'wolf', 'grass', 'dark'), ph('w2', 'wolf', 'wolf', 'grass', 'dark'),
      ph('w3', 'wolf', 'wolf', 'grass', 'dark'), ph('w4', 'wolf', 'wolf', 'grass', 'light'),
      ph('w5', 'wolf', 'wolf', 'grass', 'light'), ph('w6', 'wolf', 'wolf', 'grass', 'grey'),
      ph('s1', 'safe', 'sheep', 'grass', 'light'), ph('s2', 'safe', 'sheep', 'grass', 'light'),
      ph('s3', 'safe', 'sheep', 'grass', 'light'), ph('s4', 'safe', 'sheep', 'grass', 'dark'),
      ph('s5', 'safe', 'sheep', 'grass', 'dark'), ph('s6', 'safe', 'sheep', 'grass', 'grey'),
    ],
    test: [
      ph('t1', 'safe', 'sheep', 'grass', 'dark'), ph('t2', 'safe', 'sheep', 'grass', 'dark'),
      ph('t3', 'wolf', 'wolf', 'grass', 'light'), ph('t4', 'wolf', 'wolf', 'grass', 'light'),
      ph('t5', 'wolf', 'wolf', 'grass', 'dark'), ph('t6', 'safe', 'sheep', 'grass', 'light'),
    ],
  },
  {
    id: 'b_cani', title: 'Cani pastori', budget: 6, pass: 5,
    story: 'I cani pastori hanno il pelo grigio e stanno sul prato come i lupi!',
    hint: 'Includi i cani pastori tra gli animali sicuri, o l\'IA li scambierà per lupi.',
    album: [
      ph('w1', 'wolf', 'wolf', 'grass', 'grey'), ph('w2', 'wolf', 'wolf', 'snow', 'grey'),
      ph('w3', 'wolf', 'wolf', 'grass', 'dark'), ph('w4', 'wolf', 'wolf', 'snow', 'dark'),
      ph('s1', 'safe', 'sheep', 'grass', 'light'), ph('s2', 'safe', 'sheep', 'snow', 'light'),
      ph('s3', 'safe', 'sheep', 'grass', 'light'), ph('s4', 'safe', 'sheep', 'snow', 'light'),
      ph('d1', 'safe', 'dog', 'grass', 'grey'), ph('d2', 'safe', 'dog', 'snow', 'grey'),
      ph('d3', 'safe', 'dog', 'grass', 'dark'), ph('d4', 'safe', 'dog', 'snow', 'grey'),
    ],
    test: [
      ph('t1', 'safe', 'dog', 'grass', 'grey'), ph('t2', 'safe', 'dog', 'snow', 'grey'),
      ph('t3', 'safe', 'dog', 'grass', 'dark'), ph('t4', 'wolf', 'wolf', 'grass', 'grey'),
      ph('t5', 'wolf', 'wolf', 'snow', 'dark'), ph('t6', 'safe', 'sheep', 'grass', 'light'),
    ],
  },
  {
    id: 'b_bilancio', title: 'Gregge sbilanciato', budget: 6, pass: 5,
    story: 'In montagna ci sono tantissime pecore e pochi lupi. Scegli un dataset equilibrato!',
    hint: 'Se metti quasi solo pecore, l\'IA risponde sempre "sicuro" e non vede i lupi.',
    album: [
      ph('s1', 'safe', 'sheep', 'grass', 'light'), ph('s2', 'safe', 'sheep', 'grass', 'light'),
      ph('s3', 'safe', 'sheep', 'snow', 'light'), ph('s4', 'safe', 'sheep', 'grass', 'dark'),
      ph('s5', 'safe', 'sheep', 'night', 'light'), ph('s6', 'safe', 'dog', 'grass', 'grey'),
      ph('s7', 'safe', 'sheep', 'grass', 'light'), ph('s8', 'safe', 'sheep', 'snow', 'dark'),
      ph('w1', 'wolf', 'wolf', 'grass', 'grey'), ph('w2', 'wolf', 'wolf', 'snow', 'grey'),
      ph('w3', 'wolf', 'wolf', 'night', 'dark'), ph('w4', 'wolf', 'wolf', 'grass', 'dark'),
    ],
    test: [
      ph('t1', 'wolf', 'wolf', 'grass', 'grey'), ph('t2', 'wolf', 'wolf', 'snow', 'grey'),
      ph('t3', 'wolf', 'wolf', 'night', 'dark'), ph('t4', 'safe', 'sheep', 'grass', 'light'),
      ph('t5', 'safe', 'sheep', 'snow', 'dark'), ph('t6', 'safe', 'dog', 'grass', 'grey'),
    ],
  },
  {
    id: 'b_doppio', title: 'Neve e notte', budget: 8, pass: 6,
    story: 'Due trappole insieme: neve e notte! L\'IA deve funzionare in ogni condizione.',
    hint: 'Copri erba, neve e notte sia per i lupi sia per gli animali sicuri.',
    album: [
      ph('w1', 'wolf', 'wolf', 'snow', 'grey'), ph('w2', 'wolf', 'wolf', 'night', 'grey'),
      ph('w3', 'wolf', 'wolf', 'snow', 'dark'), ph('w4', 'wolf', 'wolf', 'night', 'dark'),
      ph('w5', 'wolf', 'wolf', 'grass', 'grey'), ph('w6', 'wolf', 'wolf', 'grass', 'dark'),
      ph('s1', 'safe', 'sheep', 'grass', 'light'), ph('s2', 'safe', 'sheep', 'grass', 'dark'),
      ph('s3', 'safe', 'sheep', 'snow', 'light'), ph('s4', 'safe', 'sheep', 'night', 'light'),
      ph('s5', 'safe', 'dog', 'snow', 'grey'), ph('s6', 'safe', 'dog', 'night', 'grey'),
    ],
    test: [
      ph('t1', 'wolf', 'wolf', 'grass', 'grey'), ph('t2', 'wolf', 'wolf', 'snow', 'dark'),
      ph('t3', 'wolf', 'wolf', 'night', 'grey'), ph('t4', 'safe', 'sheep', 'snow', 'light'),
      ph('t5', 'safe', 'sheep', 'night', 'light'), ph('t6', 'safe', 'dog', 'grass', 'grey'),
    ],
  },
  {
    id: 'b_nebbia', title: 'Nebbia in quota', budget: 8, pass: 6,
    story: 'Nella nebbia fitta del Matese il pelo scuro inganna facilmente la telecamera.',
    hint: 'Equilibra nebbia, erba e colore del pelo tra lupi e gregge.',
    album: [
      ph('w1', 'wolf', 'wolf', 'fog', 'dark'), ph('w2', 'wolf', 'wolf', 'fog', 'dark'),
      ph('w3', 'wolf', 'wolf', 'fog', 'light'), ph('w4', 'wolf', 'wolf', 'grass', 'light'),
      ph('w5', 'wolf', 'wolf', 'grass', 'dark'), ph('w6', 'wolf', 'wolf', 'fog', 'grey'),
      ph('s1', 'safe', 'sheep', 'grass', 'light'), ph('s2', 'safe', 'sheep', 'grass', 'light'),
      ph('s3', 'safe', 'sheep', 'fog', 'dark'), ph('s4', 'safe', 'sheep', 'fog', 'light'),
      ph('s5', 'safe', 'dog', 'fog', 'grey'), ph('s6', 'safe', 'sheep', 'grass', 'dark'),
    ],
    test: [
      ph('t1', 'safe', 'sheep', 'fog', 'dark'), ph('t2', 'safe', 'dog', 'fog', 'grey'),
      ph('t3', 'wolf', 'wolf', 'grass', 'light'), ph('t4', 'wolf', 'wolf', 'fog', 'light'),
      ph('t5', 'wolf', 'wolf', 'grass', 'dark'), ph('t6', 'safe', 'sheep', 'grass', 'dark'),
    ],
  },
  {
    id: 'b_etichette', title: 'Etichette sbagliate', budget: 6, pass: 5,
    story: 'Qualcuno ha sbagliato a etichettare 3 foto nell\'album! Controlla bene immagine ed etichetta.',
    hint: 'Scarta le foto dove l\'etichetta non corrisponde all\'animale disegnato.',
    album: [
      ph('w1', 'wolf', 'wolf', 'grass', 'grey'), ph('w2', 'wolf', 'wolf', 'snow', 'dark'),
      ph('w3', 'wolf', 'wolf', 'night', 'grey'),
      ph('b1', 'safe', 'wolf', 'grass', 'grey', { badLabel: true }), // wolf mislabeled as safe!
      ph('b2', 'wolf', 'sheep', 'snow', 'light', { badLabel: true }), // sheep mislabeled as wolf!
      ph('b3', 'safe', 'wolf', 'snow', 'dark', { badLabel: true }), // wolf mislabeled as safe!
      ph('s1', 'safe', 'sheep', 'grass', 'light'), ph('s2', 'safe', 'sheep', 'snow', 'dark'),
      ph('s3', 'safe', 'dog', 'night', 'grey'), ph('s4', 'safe', 'sheep', 'night', 'light'),
      ph('s5', 'safe', 'dog', 'grass', 'grey'), ph('w4', 'wolf', 'wolf', 'grass', 'light'),
    ],
    test: [
      ph('t1', 'wolf', 'wolf', 'grass', 'grey'), ph('t2', 'wolf', 'wolf', 'snow', 'dark'),
      ph('t3', 'wolf', 'wolf', 'night', 'grey'), ph('t4', 'safe', 'sheep', 'snow', 'light'),
      ph('t5', 'safe', 'dog', 'grass', 'grey'), ph('t6', 'safe', 'sheep', 'night', 'light'),
    ],
  },
  {
    id: 'b_matese', title: 'Passo del Matese', budget: 8, pass: 6,
    story: 'Prova completa: neve, notte, pecore nere, cani pastori e 2 foto etichettate male!',
    hint: 'Scegli 4 lupi veri e 4 sicuri veri, coprendo sfondi e colori diversi.',
    album: [
      ph('w1', 'wolf', 'wolf', 'snow', 'dark'), ph('w2', 'wolf', 'wolf', 'grass', 'light'),
      ph('w3', 'wolf', 'wolf', 'night', 'grey'), ph('w4', 'wolf', 'wolf', 'fog', 'dark'),
      ph('w5', 'wolf', 'wolf', 'snow', 'grey'),
      ph('b1', 'safe', 'wolf', 'grass', 'dark', { badLabel: true }),
      ph('b2', 'wolf', 'dog', 'snow', 'grey', { badLabel: true }),
      ph('s1', 'safe', 'sheep', 'grass', 'light'), ph('s2', 'safe', 'sheep', 'snow', 'dark'),
      ph('s3', 'safe', 'dog', 'night', 'grey'), ph('s4', 'safe', 'dog', 'grass', 'grey'),
      ph('s5', 'safe', 'sheep', 'fog', 'dark'),
    ],
    test: [
      ph('t1', 'wolf', 'wolf', 'grass', 'light'), ph('t2', 'wolf', 'wolf', 'night', 'grey'),
      ph('t3', 'wolf', 'wolf', 'fog', 'dark'), ph('t4', 'safe', 'sheep', 'snow', 'dark'),
      ph('t5', 'safe', 'dog', 'grass', 'grey'), ph('t6', 'safe', 'sheep', 'fog', 'dark'),
    ],
  },
];

// ------------------------------------------------------------------ Pure ML model (Naive Bayes)
// An AI camera extracts: visual shape cue (wolf-like ears/snout vs sheep/dog), background, and coat.
// If the training set correlates background/coat strongly with the label, or has class imbalance or
// bad labels, those spurious cues overpower the animal shape cue!
function photoFeatures(p) {
  const snout = p.animal === 'wolf' ? 'wolf' : p.animal === 'dog' ? 'dog' : 'sheep';
  return { bg: p.bg, coat: p.coat, snout };
}

export function trainBiasModel(selected) {
  const n = selected.length;
  const wolves = selected.filter((p) => p.cls === 'wolf');
  const safes = selected.filter((p) => p.cls === 'safe');
  const badLabels = selected.filter((p) => p.badLabel).length;

  // Compute Naive Bayes log-odds with strong sensitivity to spurious background/coat bias so
  // students genuinely experience shortcut learning when their dataset is skewed!
  const count = (arr, fn) => arr.filter(fn).length;
  const smoothProb = (c, tot, k) => (c + 0.6) / (tot + 0.6 * k);

  const predict = (p) => {
    if (!wolves.length) return { pred: 'safe', reason: 'Nel dataset non hai messo nessun lupo!' };
    if (!safes.length) return { pred: 'wolf', reason: 'Nel dataset hai messo solo lupi!' };
    const f = photoFeatures(p);

    // Prior bias from class imbalance
    const priorW = wolves.length / n;
    const priorS = safes.length / n;
    const priorScore = Math.log(priorW / priorS) * 1.6;

    // Background cue weight (strong when skewed in training!)
    const pBgW = smoothProb(count(wolves, (x) => x.bg === f.bg), wolves.length, 4);
    const pBgS = smoothProb(count(safes, (x) => x.bg === f.bg), safes.length, 4);
    const bgScore = Math.log(pBgW / pBgS) * 1.45;

    // Coat cue weight
    const pCoatW = smoothProb(count(wolves, (x) => x.coat === f.coat), wolves.length, 3);
    const pCoatS = smoothProb(count(safes, (x) => x.coat === f.coat), safes.length, 3);
    const coatScore = Math.log(pCoatW / pCoatS) * 1.25;

    // True shape cue (can distinguish wolf vs sheep easily, wolf vs dog only if dogs were seen!)
    const sawDogs = count(safes, (x) => x.animal === 'dog') > 0;
    const shapeCorrect = selected.filter((x) => !x.badLabel).length / Math.max(1, n);
    let shapeScore = 0;
    if (f.snout === 'wolf') shapeScore = 1.25 * (2 * shapeCorrect - 0.8);
    else if (f.snout === 'sheep') shapeScore = -1.35 * (2 * shapeCorrect - 0.8);
    else shapeScore = sawDogs ? -1.15 * (2 * shapeCorrect - 0.8) : 0.75; // unseen dog looks wolf-like!

    const total = priorScore + bgScore + coatScore + shapeScore;
    const pred = total >= 0 ? 'wolf' : 'safe';

    // Pick the clearest human explanation if wrong
    let reason = '';
    if (pred !== p.cls) {
      if (badLabels > 0) reason = 'Foto etichettate male hanno confuso l\'IA!';
      else if (f.snout === 'dog' && !sawDogs) reason = 'L\'IA non ha mai visto cani pastori sicuri!';
      else if (Math.abs(priorScore) >= Math.abs(bgScore) && Math.abs(priorScore) >= Math.abs(coatScore) && Math.abs(priorScore) > 0.6) {
        reason = wolves.length < safes.length ? 'Troppi pochi lupi nel dataset!' : 'Troppo poche pecore nel dataset!';
      } else if (Math.abs(bgScore) >= Math.abs(coatScore)) {
        const bgNames = { snow: 'neve', night: 'notte', grass: 'erba', fog: 'nebbia' };
        reason = `Scorciatoia sullo sfondo: l'IA associa "${bgNames[f.bg]}" a ${bgScore > 0 ? 'lupo' : 'sicuro'}!`;
      } else {
        const cNames = { dark: 'pelo scuro', light: 'pelo chiaro', grey: 'pelo grigio' };
        reason = `Scorciatoia sul colore: l'IA associa "${cNames[f.coat]}" a ${coatScore > 0 ? 'lupo' : 'sicuro'}!`;
      }
    }
    return { pred, reason, total };
  };

  // Summary diagnostics for the live "Cosa sta imparando l'IA?" meters (0..1, higher = better)
  const balance = n ? 1 - Math.abs(wolves.length - safes.length) / n : 0;
  const bgSkew = (() => {
    if (!wolves.length || !safes.length) return 1;
    let maxD = 0;
    for (const bg of ['grass', 'snow', 'night', 'fog']) {
      const d = Math.abs(count(wolves, (x) => x.bg === bg) / wolves.length - count(safes, (x) => x.bg === bg) / safes.length);
      if (d > maxD) maxD = d;
    }
    return maxD;
  })();
  const coatSkew = (() => {
    if (!wolves.length || !safes.length) return 1;
    let maxD = 0;
    for (const c of ['light', 'dark', 'grey']) {
      const d = Math.abs(count(wolves, (x) => x.coat === c) / wolves.length - count(safes, (x) => x.coat === c) / safes.length);
      if (d > maxD) maxD = d;
    }
    return maxD;
  })();

  return {
    predict,
    wolves: wolves.length,
    safes: safes.length,
    badLabels,
    balance,
    bgBias: bgSkew,
    coatBias: coatSkew,
  };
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

// ------------------------------------------------------------------ Pixel-art photo renderer
export function drawPhotoCanvas(canvas, p) {
  const { ctx, W, H } = fitPixelCanvas(canvas);
  ctx.clearRect(0, 0, W, H);
  withPixels(ctx, (k) => {
    const w = Math.ceil(W * k), h = Math.ceil(H * k);
    const hor = Math.round(h * 0.44);
    // Sky & ground by background type
    if (p.bg === 'snow') {
      ctx.fillStyle = '#8fc0c8'; ctx.fillRect(0, 0, w, hor);
      ctx.fillStyle = '#edf3f5'; ctx.fillRect(0, hor, w, h - hor);
      ctx.fillStyle = '#c4dce2'; ctx.fillRect(0, hor, w, 2);
      // snow flakes
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) ctx.fillRect((i * 11 + 4) % w, (i * 7 + 2) % hor, 1, 1);
    } else if (p.bg === 'night') {
      ctx.fillStyle = '#1b2238'; ctx.fillRect(0, 0, w, hor);
      ctx.fillStyle = '#25353a'; ctx.fillRect(0, hor, w, h - hor);
      ctx.fillStyle = '#f5ca63'; ctx.fillRect(w - 9, 4, 3, 3); // moon
      ctx.fillStyle = '#fbf7ef'; ctx.fillRect(6, 5, 1, 1); ctx.fillRect(16, 3, 1, 1);
    } else if (p.bg === 'fog') {
      ctx.fillStyle = '#b8c2c6'; ctx.fillRect(0, 0, w, hor);
      ctx.fillStyle = '#8a9e8b'; ctx.fillRect(0, hor, w, h - hor);
      ctx.fillStyle = 'rgba(239,243,245,0.45)';
      ctx.fillRect(0, hor - 4, w, 5); ctx.fillRect(0, hor + 5, w, 3);
    } else {
      ctx.fillStyle = '#86bdd9'; ctx.fillRect(0, 0, w, hor);
      ctx.fillStyle = '#6da65a'; ctx.fillRect(0, hor, w, h - hor);
      ctx.fillStyle = '#538a46'; ctx.fillRect(0, hor, w, 2);
    }

    // Animal pixel sprite centered in frame
    const cx = Math.round(w * 0.5), by = Math.round(h * 0.84);
    const bodyCol = p.coat === 'dark' ? '#3a4048' : p.coat === 'grey' ? '#7d8890' : '#f5efe2';
    const shadeCol = p.coat === 'dark' ? '#222830' : p.coat === 'grey' ? '#58626a' : '#d6ccb8';

    if (p.animal === 'wolf') {
      // Lean wolf silhouette: pointed ears, long snout, bushy tail, glowing amber eyes
      ctx.fillStyle = '#22313a';
      ctx.fillRect(cx - 10, by - 9, 17, 7); // body outline
      ctx.fillRect(cx + 5, by - 14, 7, 7); // head
      ctx.fillRect(cx + 11, by - 11, 4, 3); // long snout
      ctx.fillRect(cx + 6, by - 17, 2, 3); ctx.fillRect(cx + 9, by - 17, 2, 3); // tall pointed ears
      ctx.fillRect(cx - 14, by - 8, 5, 3); // bushy tail
      ctx.fillRect(cx - 8, by - 2, 2, 4); ctx.fillRect(cx + 3, by - 2, 2, 4); // legs
      ctx.fillStyle = bodyCol;
      ctx.fillRect(cx - 9, by - 8, 15, 5);
      ctx.fillRect(cx + 6, by - 13, 5, 5);
      ctx.fillRect(cx + 11, by - 10, 3, 2);
      ctx.fillRect(cx - 13, by - 7, 4, 2);
      ctx.fillStyle = shadeCol;
      ctx.fillRect(cx - 9, by - 5, 15, 2);
      ctx.fillStyle = '#f5ca63'; ctx.fillRect(cx + 9, by - 12, 2, 1); // amber wolf eye
    } else if (p.animal === 'dog') {
      // Friendly sheepdog: floppy ears, red collar, wagging tail up
      ctx.fillStyle = '#22313a';
      ctx.fillRect(cx - 9, by - 9, 15, 7);
      ctx.fillRect(cx + 4, by - 13, 6, 6);
      ctx.fillRect(cx + 9, by - 10, 3, 2);
      ctx.fillRect(cx - 12, by - 12, 3, 5); // happy tail up
      ctx.fillRect(cx - 7, by - 2, 2, 4); ctx.fillRect(cx + 3, by - 2, 2, 4);
      ctx.fillStyle = bodyCol;
      ctx.fillRect(cx - 8, by - 8, 13, 5);
      ctx.fillRect(cx + 5, by - 12, 4, 4);
      ctx.fillRect(cx - 11, by - 11, 2, 4);
      ctx.fillStyle = '#3a4048'; ctx.fillRect(cx + 4, by - 12, 2, 3); // floppy ear
      ctx.fillStyle = '#e07a63'; ctx.fillRect(cx + 4, by - 8, 3, 2); // red collar!
      ctx.fillStyle = '#22313a'; ctx.fillRect(cx + 8, by - 11, 1, 1);
    } else {
      // Fluffy round sheep
      ctx.fillStyle = '#22313a';
      ctx.fillRect(cx - 10, by - 11, 16, 9);
      ctx.fillRect(cx + 5, by - 9, 5, 5); // head
      ctx.fillRect(cx - 7, by - 2, 2, 4); ctx.fillRect(cx + 2, by - 2, 2, 4);
      ctx.fillStyle = bodyCol;
      ctx.fillRect(cx - 9, by - 10, 14, 7);
      ctx.fillRect(cx - 7, by - 12, 10, 2);
      ctx.fillStyle = shadeCol;
      ctx.fillRect(cx - 9, by - 5, 14, 2);
      ctx.fillStyle = p.coat === 'dark' ? '#1c2026' : '#3a4850';
      ctx.fillRect(cx + 6, by - 8, 4, 4); // face
      ctx.fillStyle = '#fbf7ef'; ctx.fillRect(cx + 8, by - 7, 1, 1);
    }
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
    if (this.evalRes) { this.evalRes = null; }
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
    const live = trainBiasModel(picked);
    const bgOk = live.bgBias <= 0.35;
    const coatOk = live.coatBias <= 0.45;
    const balOk = live.balance >= 0.65 && live.wolves > 0 && live.safes > 0;

    const statusBar = picked.length === 0
      ? `<div class="hb-note">${lv.hint}</div>`
      : '<div class="hb-meters">' +
        `<span class="hb-pill ${balOk ? 'ok' : 'warn'}">Lupi ${live.wolves} · Sicuri ${live.safes}</span>` +
        `<span class="hb-pill ${bgOk ? 'ok' : 'warn'}">Sfondo: ${bgOk ? 'vario' : 'sbilanciato!'}</span>` +
        `<span class="hb-pill ${coatOk ? 'ok' : 'warn'}">Pelo: ${coatOk ? 'vario' : 'sbilanciato!'}</span>` +
        '</div>';

    const albumCards = lv.album.map((p) => {
      const on = this.selected.has(p.id);
      const lbl = p.cls === 'wolf' ? 'Lupo' : 'Sicuro';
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
        `<span class="hb-tlbl">${x.pred === 'wolf' ? 'IA: Lupo' : 'IA: Sicuro'} ${x.ok ? '✓' : '✗'}</span></div>`,
      ).join('');
      testSection =
        `<div class="hb-testbox"><div class="hb-thead"><b>Test in montagna: ${r.right}/${r.total}</b>` +
        `<span class="o-stars">${stars}</span>${r.coins ? `<b class="o-coins">+${r.coins} ${spriteImgHTML('u_coin', 16, 16)}</b>` : ''}</div>` +
        `${firstErr ? `<div class="hb-diag">${firstErr.reason}</div>` : '<div class="hb-diag ok">Ottimo! L\'IA guarda l\'animale, non lo sfondo!</div>'}` +
        `<div class="hb-tgrid">${testCards}</div></div>`;
    }

    const canNext = (this.st.passed.includes(lv.id) || this.host.unlockAll) && this.li < BIAS_LEVELS.length - 1;
    this.mount.innerHTML =
      `<div class="hb-wrap"><div class="hb-story"><b>${lv.title}</b> · ${lv.story}</div>` +
      `${testSection}` +
      `<div class="hb-album-head"><span>Scegli ${lv.budget} foto per addestrare l'IA</span><b>${this.selected.size}/${lv.budget}</b></div>` +
      `${statusBar}<div class="hb-grid">${albumCards}</div></div>` +
      `<div class="s-bottom"><div class="s-actions">` +
      `<button class="btn primary big" id="hb-run" ${this.selected.size === 0 ? 'disabled' : ''}>Metti alla prova</button>` +
      `<button class="btn olive big" id="hb-next" ${canNext ? '' : 'disabled'}>Avanti</button>` +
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
