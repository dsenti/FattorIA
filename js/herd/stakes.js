// Station 5 · Tab 2: Stakes & Threshold (Asymmetric Classification Loss + Under/Over-Prediction Loss).
// 12 quirky farm-themed scenarios (from wolf alarms and berry baskets to barn spam filters,
// cow-fever triage, hay-truck bridges, and flying-cheese airport radar!).
// Players tune a Loss-Stakes slider and watch the AI's optimal decision threshold / quantile move live!
// No emoji.
import { CONFIG } from '../config.js';
import { fitPixelCanvas } from '../pixel.js';
import { spriteImgHTML } from '../weighing/sprites.js';
import { tr, isEn } from '../i18n.js';

export function stakesHelpHTML() {
  return tr(
    '<h2>Soglia e rischi · Funzioni di perdita</h2>' +
    '<p>Nel mondo reale non tutti gli errori costano uguale! Scegli la <b>funzione di perdita</b> con lo slider in base alla storia: conta di più evitare un <b>falso allarme</b> o non perdere un <b>pericolo vero</b>? O è peggio <b>sottostimare</b> o <b>sovrastimare</b>?</p>' +
    '<p>Mentre sposti lo slider dei rischi, guarda la <b>linea di soglia dell\'IA</b> spostarsi dal vivo sul grafico!</p>' +
    '<p>Premi <b>Metti alla prova</b> per vedere gli esiti reali e la perdita totale della fattoria.</p>',
    '<h2>Stakes & Threshold · Loss Functions</h2>' +
    '<p>In real life, not all mistakes cost the same! Move the <b>loss-function slider</b> to match the story: is a <b>false alarm</b> worse, or <b>missing a real danger</b>? Or is <b>under-predicting</b> worse than <b>over-predicting</b>?</p>' +
    '<p>As you slide the stakes, watch the AI\'s <b>optimal threshold line</b> move live on the chart!</p>' +
    '<p>Tap <b>Test AI</b> to reveal real outcomes and your farm\'s total loss.</p>',
  );
}

// Slider value s in [-4 .. +4]:
//   For 'cls': ratio = costFN / costFP = 2^(s * 0.85)  -> threshold T = 1 / (1 + ratio)
//     s = -4 -> T ~ 0.91 (strict: avoids false alarms!)
//     s =  0 -> T = 0.50 (symmetric)
//     s = +4 -> T ~ 0.09 (cautious: catches almost every danger!)
//   For 'reg': quantile q = ratio / (1 + ratio) = 1 - T
//     s = -4 -> q ~ 0.09 (aims low: avoids over-predicting!)
//     s =  0 -> q = 0.50 (median)
//     s = +4 -> q ~ 0.91 (aims high: avoids running short!)
export function sliderToThreshold(s) {
  const ratio = Math.pow(2, s * 0.82);
  return 1 / (1 + ratio);
}

export function sliderToQuantile(s) {
  return 1 - sliderToThreshold(s);
}

// 12 varied scenarios (7 classification + 5 over/under regression)
export const STAKES_LEVELS = [
  {
    id: 'st_lupo', mode: 'cls', costFP: 1, costFN: 12,
    title: 'Allarme lupi', titleEn: 'Wolf Trail-Cam Alarm',
    story: 'La fototrappola suona se vede un lupo. Un falso allarme sveglia il contadino (-1), ma un lupo non visto attacca il gregge (-12)!',
    storyEn: 'The trail-cam sounds an alarm for wolves. A false alarm wakes the farmer (-1), but a missed wolf attacks the flock (-12)!',
    leftLbl: 'Falso allarme peggio', leftLblEn: 'False alarm worse',
    rightLbl: 'Lupo mancato peggio', rightLblEn: 'Missed wolf worse',
    cases: [
      { p: 0.06, y: 0 }, { p: 0.14, y: 1 }, { p: 0.22, y: 0 }, { p: 0.28, y: 1 }, { p: 0.36, y: 0 },
      { p: 0.45, y: 1 }, { p: 0.58, y: 0 }, { p: 0.72, y: 1 }, { p: 0.85, y: 1 }, { p: 0.93, y: 1 },
    ],
  },
  {
    id: 'st_spam', mode: 'cls', costFP: 10, costFN: 1,
    title: 'Filtro spam della stalla', titleEn: 'Barn Email Spam Filter',
    story: 'L\'IA filtra le email di pubblicità di trattori. Far passare una pubblicità annoia (-1), ma cancellare un\'email urgente del veterinario è un disastro (-10)!',
    storyEn: 'An AI filters tractor-part spam. Letting spam into the inbox is annoying (-1), but deleting an urgent vet email is a disaster (-10)!',
    leftLbl: 'Email buona persa peggio', leftLblEn: 'Lost vet email worse',
    rightLbl: 'Spam passato peggio', rightLblEn: 'Missed spam worse',
    cases: [
      { p: 0.10, y: 0 }, { p: 0.24, y: 0 }, { p: 0.38, y: 1 }, { p: 0.52, y: 0 }, { p: 0.64, y: 1 },
      { p: 0.71, y: 0 }, { p: 0.79, y: 0 }, { p: 0.86, y: 1 }, { p: 0.91, y: 1 }, { p: 0.96, y: 1 },
    ],
  },
  {
    id: 'st_fragole', mode: 'reg', costOver: 1, costUnder: 7, unit: 'cassette', unitEn: 'crates',
    title: 'Cassette per le fragole', titleEn: 'Strawberry Crate Order',
    story: 'Domani raccogli fragole fragilissime! Ordinare una cassetta vuota in più costa -1, ma se mancano cassette le fragole marciscono al sole (-7 ciascuna)!',
    storyEn: 'Tomorrow you harvest delicate strawberries! Extra empty crates cost -1 each, but running short spoils fruit in the sun (-7 each)!',
    leftLbl: 'Troppe cassette peggio', leftLblEn: 'Over-ordering worse',
    rightLbl: 'Poche cassette peggio', rightLblEn: 'Running short worse',
    // Each case has forecast range [lo, hi] and actual realization y
    cases: [
      { lo: 12, hi: 22, y: 20 }, { lo: 15, hi: 25, y: 24 }, { lo: 10, hi: 20, y: 17 },
      { lo: 18, hi: 28, y: 26 }, { lo: 14, hi: 24, y: 16 }, { lo: 20, hi: 30, y: 29 },
      { lo: 11, hi: 21, y: 19 }, { lo: 16, hi: 26, y: 23 },
    ],
  },
  {
    id: 'st_funghi', mode: 'cls', costFP: 1, costFN: 15,
    title: 'Scanner funghi velenosi', titleEn: 'Poison Mushroom Scanner',
    story: 'Lo scanner scarta i funghi sospetti per la sagra del paese. Buttare un fungo buono costa -1, ma lasciar passare un fungo velenoso fa stare male tutti (-15)!',
    storyEn: 'The scanner rejects suspicious mushrooms for the village feast. Tossing a good mushroom costs -1, but missing a toxic one poisons guests (-15)!',
    leftLbl: 'Scartare buono peggio', leftLblEn: 'Tossing edible worse',
    rightLbl: 'Veleno mancato peggio', rightLblEn: 'Missed poison worse',
    cases: [
      { p: 0.04, y: 0 }, { p: 0.09, y: 0 }, { p: 0.13, y: 1 }, { p: 0.19, y: 0 }, { p: 0.27, y: 1 },
      { p: 0.39, y: 0 }, { p: 0.51, y: 1 }, { p: 0.67, y: 1 }, { p: 0.81, y: 1 }, { p: 0.94, y: 1 },
    ],
  },
  {
    id: 'st_drone', mode: 'cls', costFP: 9, costFN: 2,
    title: 'Drone spray biologico', titleEn: 'Pricey Organic Spray Drone',
    story: 'Il drone spruzza un siero bio carissimo sulle erbacce. Spruzzare per sbaglio piante sane spreca siero (-9), mentre saltare qualche erbaccia costa poco (-2).',
    storyEn: 'The drone sprays ultra-expensive organic serum on weeds. Spraying healthy crops wastes serum (-9), while missing a mild weed costs little (-2).',
    leftLbl: 'Spreco spray peggio', leftLblEn: 'Wasted spray worse',
    rightLbl: 'Erbaccia mancata peggio', rightLblEn: 'Missed weed worse',
    cases: [
      { p: 0.12, y: 0 }, { p: 0.29, y: 0 }, { p: 0.44, y: 1 }, { p: 0.56, y: 0 }, { p: 0.65, y: 0 },
      { p: 0.72, y: 1 }, { p: 0.77, y: 0 }, { p: 0.84, y: 1 }, { p: 0.90, y: 1 }, { p: 0.95, y: 1 },
    ],
  },
  {
    id: 'st_ponte', mode: 'reg', costOver: 14, costUnder: 2, unit: 'q', unitEn: 't',
    title: 'Il vecchio ponte del fieno', titleEn: 'Old Hay-Truck Bridge',
    story: 'Quanto peso regge il ponticello di legno? Caricare un po\' meno fieno fa fare un giro in più (-2), ma sovrastimare la portata fa crollare il ponte (-14)!',
    storyEn: 'How heavy a hay load can the wooden bridge hold? Under-loading means an extra trip (-2), but over-estimating collapses the bridge (-14)!',
    leftLbl: 'Sovrastimare peggio', leftLblEn: 'Over-estimating worse',
    rightLbl: 'Sottostimare peggio', rightLblEn: 'Under-estimating worse',
    cases: [
      { lo: 10, hi: 20, y: 12 }, { lo: 14, hi: 24, y: 16 }, { lo: 12, hi: 22, y: 19 },
      { lo: 16, hi: 26, y: 18 }, { lo: 10, hi: 20, y: 14 }, { lo: 15, hi: 25, y: 17 },
      { lo: 11, hi: 21, y: 13 }, { lo: 13, hi: 23, y: 20 },
    ],
  },
  {
    id: 'st_aeroporto', mode: 'cls', costFP: 2, costFN: 14,
    title: 'Radar uccelli (formaggi volanti!)', titleEn: 'Cheese-Plane Bird Radar',
    story: 'La fattoria spedisce caciocavalli col piccolo aereo postale! Ritardare il decollo per un falso allarme costa -2, ma decollare contro uno stormo è pericolosissimo (-14)!',
    storyEn: 'The farm ships cheese by tiny mail plane! Delaying takeoff for a false alarm costs -2, but flying into a flock of birds is dangerous (-14)!',
    leftLbl: 'Ritardo volo peggio', leftLblEn: 'Flight delay worse',
    rightLbl: 'Stormo mancato peggio', rightLblEn: 'Missed flock worse',
    cases: [
      { p: 0.05, y: 0 }, { p: 0.16, y: 1 }, { p: 0.21, y: 0 }, { p: 0.30, y: 1 }, { p: 0.41, y: 0 },
      { p: 0.50, y: 1 }, { p: 0.62, y: 1 }, { p: 0.74, y: 0 }, { p: 0.86, y: 1 }, { p: 0.95, y: 1 },
    ],
  },
  {
    id: 'st_pizza', mode: 'reg', costOver: 4, costUnder: 4, unit: 'pizze', unitEn: 'pizzas',
    title: 'Impasto per la sagra', titleEn: 'Village Fair Pizza Dough',
    story: 'Quante pizze cuocere alla festa del paese? Avanzare impasto (-4) e restare senza pizze (-4) costano esattamente uguale!',
    storyEn: 'How many pizzas to prep for the village fair? Leftover dough (-4) and running out of pizza (-4) cost the exact same!',
    leftLbl: 'Avanzarne peggio', leftLblEn: 'Too much worse',
    rightLbl: 'Finirle peggio', rightLblEn: 'Running out worse',
    cases: [
      { lo: 20, hi: 40, y: 31 }, { lo: 25, hi: 45, y: 34 }, { lo: 15, hi: 35, y: 26 },
      { lo: 30, hi: 50, y: 39 }, { lo: 20, hi: 40, y: 28 }, { lo: 22, hi: 42, y: 33 },
      { lo: 18, hi: 38, y: 29 }, { lo: 26, hi: 46, y: 36 },
    ],
  },
  {
    id: 'st_febbre', mode: 'cls', costFP: 1, costFN: 10,
    title: 'Triage febbre delle mucche', titleEn: 'Cow Fever Triage',
    story: 'Una termocamera controlla le mucche in stalla. Un controllo veloce su una mucca sana costa -1, ma non accorgersi di una mucca malata contagia la stalla (-10)!',
    storyEn: 'A thermal camera screens cows in the barn. A quick check on a healthy cow costs -1, but missing a sick cow spreads illness (-10)!',
    leftLbl: 'Controllo extra peggio', leftLblEn: 'Extra check worse',
    rightLbl: 'Malattia mancata peggio', rightLblEn: 'Missed fever worse',
    cases: [
      { p: 0.08, y: 0 }, { p: 0.17, y: 1 }, { p: 0.25, y: 0 }, { p: 0.33, y: 1 }, { p: 0.42, y: 0 },
      { p: 0.54, y: 1 }, { p: 0.66, y: 0 }, { p: 0.78, y: 1 }, { p: 0.87, y: 1 }, { p: 0.92, y: 1 },
    ],
  },
  {
    id: 'st_latte', mode: 'reg', costOver: 2, costUnder: 10, unit: 'L', unitEn: 'L',
    title: 'Ghiaccio per l\'autocisterna', titleEn: 'Milk Tanker Cooling',
    story: 'Prevedi quanto ghiaccio serve per il viaggio estivo del latte. Portare ghiaccio in più costa -2, ma restare senza fa inacidire il latte (-10)!',
    storyEn: 'Predict how much ice the summer milk truck needs. Extra ice costs -2, but running short sours the whole tank (-10)!',
    leftLbl: 'Troppo ghiaccio peggio', leftLblEn: 'Extra ice worse',
    rightLbl: 'Latte caldo peggio', rightLblEn: 'Running out worse',
    cases: [
      { lo: 30, hi: 50, y: 46 }, { lo: 25, hi: 45, y: 42 }, { lo: 35, hi: 55, y: 48 },
      { lo: 20, hi: 40, y: 37 }, { lo: 28, hi: 48, y: 33 }, { lo: 32, hi: 52, y: 49 },
      { lo: 24, hi: 44, y: 41 }, { lo: 30, hi: 50, y: 45 },
    ],
  },
  {
    id: 'st_pollaio', mode: 'cls', costFP: 2, costFN: 12,
    title: 'Porta smart del pollaio', titleEn: 'Smart Chicken Coop Door',
    story: 'La porta automatica resta chiusa se la telecamera teme una volpe. Lasciare fuori il gatto di casa per sbaglio costa -2, ma aprire a una volpe costa -12!',
    storyEn: 'The smart door stays locked if the camera suspects a fox. Locking out the barn cat by mistake costs -2, but opening for a fox costs -12!',
    leftLbl: 'Gatto fuori peggio', leftLblEn: 'Locking cat worse',
    rightLbl: 'Volpe dentro peggio', rightLblEn: 'Fox inside worse',
    cases: [
      { p: 0.07, y: 0 }, { p: 0.18, y: 1 }, { p: 0.24, y: 0 }, { p: 0.31, y: 1 }, { p: 0.46, y: 0 },
      { p: 0.57, y: 1 }, { p: 0.69, y: 1 }, { p: 0.76, y: 0 }, { p: 0.88, y: 1 }, { p: 0.94, y: 1 },
    ],
  },
  {
    id: 'st_incubatrice', mode: 'reg', costOver: 1, costUnder: 12, unit: 'kWh', unitEn: 'kWh',
    title: 'Batteria solare dell\'incubatrice', titleEn: 'Egg Incubator Battery',
    story: 'Settimana di tempesta: quanta energia mettere da parte per le uova? Riserva extra costa -1, ma restare senza corrente raffredda le uova (-12)!',
    storyEn: 'Stormy week ahead: how much backup battery to reserve for the egg incubator? Extra reserve costs -1, but running dry cools the eggs (-12)!',
    leftLbl: 'Troppa riserva peggio', leftLblEn: 'Extra reserve worse',
    rightLbl: 'Restare a secco peggio', rightLblEn: 'Running dry worse',
    cases: [
      { lo: 10, hi: 26, y: 24 }, { lo: 14, hi: 30, y: 27 }, { lo: 8, hi: 24, y: 22 },
      { lo: 12, hi: 28, y: 25 }, { lo: 16, hi: 32, y: 29 }, { lo: 10, hi: 26, y: 18 },
      { lo: 15, hi: 31, y: 30 }, { lo: 11, hi: 27, y: 23 },
    ],
  },
];

export function evaluateStakes(lv, sliderVal) {
  if (lv.mode === 'cls') {
    const T = sliderToThreshold(sliderVal);
    let fp = 0, fn = 0, loss = 0;
    const rows = lv.cases.map((c) => {
      const alert = c.p >= T ? 1 : 0;
      const err = alert === c.y ? null : alert === 1 ? 'FP' : 'FN';
      if (err === 'FP') { fp++; loss += lv.costFP; }
      if (err === 'FN') { fn++; loss += lv.costFN; }
      return { ...c, alert, err };
    });
    // Compute best possible loss across integer slider stops [-4..4]
    let bestLoss = Infinity, bestS = 0;
    for (let s = -4; s <= 4; s += 0.5) {
      const t = sliderToThreshold(s);
      let l = 0;
      for (const c of lv.cases) {
        const a = c.p >= t ? 1 : 0;
        if (a === 1 && c.y === 0) l += lv.costFP;
        if (a === 0 && c.y === 1) l += lv.costFN;
      }
      if (l < bestLoss) { bestLoss = l; bestS = s; }
    }
    const maxAllowed = bestLoss + Math.max(4, Math.round(bestLoss * 0.45));
    const pass = loss <= maxAllowed;
    const stars = !pass ? 0 : loss <= bestLoss + 1 ? 3 : loss <= bestLoss + 3 ? 2 : 1;
    return { mode: 'cls', threshold: T, fp, fn, loss, bestLoss, bestS, pass, stars, rows };
  }

  // Regression over/under prediction
  const q = sliderToQuantile(sliderVal);
  const evalQ = (qv) => {
    let over = 0, under = 0, loss = 0;
    const rows = lv.cases.map((c) => {
      const pred = Math.round(c.lo + (c.hi - c.lo) * qv);
      const diff = pred - c.y;
      if (diff > 0) { over += diff; loss += diff * lv.costOver; }
      else if (diff < 0) { under += -diff; loss += (-diff) * lv.costUnder; }
      return { ...c, pred, diff };
    });
    return { over, under, loss, rows };
  };
  const mine = evalQ(q);
  let bestLoss = Infinity, bestS = 0;
  for (let s = -4; s <= 4; s += 0.5) {
    const r = evalQ(sliderToQuantile(s));
    if (r.loss < bestLoss) { bestLoss = r.loss; bestS = s; }
  }
  const margin = Math.max(12, Math.round(bestLoss * 0.30));
  const pass = mine.loss <= bestLoss + margin;
  const stars = !pass ? 0 : mine.loss <= bestLoss + Math.max(4, Math.round(bestLoss * 0.08)) ? 3 : mine.loss <= bestLoss + Math.round(margin * 0.6) ? 2 : 1;
  return { mode: 'reg', quantile: q, ...mine, bestLoss, bestS, pass, stars };
}

export class StakesGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
    this.slider = 0;
    this.tested = null;
  }

  load(i) {
    this.li = i;
    this.lv = STAKES_LEVELS[i];
    this.slider = 0; // always starts neutral so student must read the stakes!
    this.tested = null;
    this.render();
  }

  render() {
    const lv = this.lv;
    const title = isEn() ? lv.titleEn : lv.title;
    const story = isEn() ? lv.storyEn : lv.story;
    const leftL = isEn() ? lv.leftLblEn : lv.leftLbl;
    const rightL = isEn() ? lv.rightLblEn : lv.rightLbl;
    const isCls = lv.mode === 'cls';
    const T = sliderToThreshold(this.slider);
    const Q = sliderToQuantile(this.slider);

    this.host.updateHeader(this.li, STAKES_LEVELS.length, `${title}`);

    const readout = isCls
      ? tr(`Soglia IA: scatta sopra il <b>${Math.round(T * 100)}%</b>`, `AI threshold: triggers above <b>${Math.round(T * 100)}%</b>`)
      : tr(`Previsione IA: <b>${Math.round(Q * 100)}%</b> dell'intervallo`, `AI forecast target: <b>${Math.round(Q * 100)}%</b> of range`);

    let resHTML = isCls
      ? tr('Leggi i costi nella storia, sposta lo slider dei rischi e osserva la soglia IA!', 'Read the costs in the story, slide the stakes, and watch the AI threshold move!')
      : tr('Bilancia il costo di sovrastimare vs sottostimare e guarda la barra verde!', 'Balance over- vs under-predicting cost and watch the green target bar!');

    if (this.tested) {
      const ev = this.tested;
      const st = [0, 1, 2].map((k) => `<span class="o-star${k < ev.stars ? ' on' : ''}"></span>`).join('');
      const coinSpan = ev.earned > 0 ? `<span class="o-coins">+${ev.earned} ${spriteImgHTML('u_coin', 16, 16)}</span>` : '';
      const breakdown = isCls
        ? tr(`Falsi allarmi: ${ev.fp} · Mancati: ${ev.fn} · Perdita: <b>${ev.loss}</b> (ottimo: ${ev.bestLoss})`, `False alarms: ${ev.fp} · Missed: ${ev.fn} · Loss: <b>${ev.loss}</b> (best: ${ev.bestLoss})`)
        : tr(`Eccesso: ${ev.over} · Mancanza: ${ev.under} · Perdita: <b>${ev.loss}</b> (ottimo: ${ev.bestLoss})`, `Over: ${ev.over} · Under: ${ev.under} · Loss: <b>${ev.loss}</b> (best: ${ev.bestLoss})`);
      const tip = ev.pass
        ? tr('Ottima funzione di perdita!', 'Great loss function choice!')
        : ev.bestS > this.slider
          ? tr('Sposta lo slider più a DESTRA per proteggerti dal rischio più caro!', 'Slide further RIGHT to guard against the costlier risk!')
          : tr('Sposta lo slider più a SINISTRA per evitare errori troppo costosi!', 'Slide further LEFT to avoid the costlier mistake!');
      resHTML = `<div class="o-res-top"><span class="o-stars">${st}</span><span>${breakdown}</span>${coinSpan}</div><div class="o-res-note">${tip}</div>`;
    }

    const last = this.li === STAKES_LEVELS.length - 1;
    const canNext = !last && this.host.isLevelOpen('stakes', this.li + 1);

    this.mount.innerHTML =
      `<div class="stk-story"><b>${title}:</b> ${story}</div>` +
      '<div class="stk-chart-wrap"><canvas id="stk-canvas"></canvas></div>' +
      '<div class="stk-ctrl">' +
        `<div class="stk-readout" id="stk-readout">${readout}</div>` +
        `<input type="range" class="stk-range" id="stk-range" min="-4" max="4" step="0.5" value="${this.slider}">` +
        `<div class="stk-ends"><span>← ${leftL}</span><span>${tr('Pari', 'Even')}</span><span>${rightL} →</span></div>` +
      '</div>' +
      '<div class="s-bottom">' +
        `<div class="o-result">${resHTML}</div>` +
        '<div class="s-actions">' +
          `<button class="btn olive big" id="stk-test">${this.tested ? tr('Riprova', 'Test again') : tr('Metti alla prova', 'Test AI')}</button>` +
          `<button class="btn primary big${canNext ? ' ready' : ''}" id="stk-next" ${canNext ? '' : 'disabled'}>${tr('Avanti', 'Next')}</button>` +
        '</div>' +
      '</div>';

    this.canvas = this.mount.querySelector('#stk-canvas');
    const range = this.mount.querySelector('#stk-range');
    range.addEventListener('input', () => {
      this.slider = Number(range.value);
      this.tested = null;
      const t = sliderToThreshold(this.slider);
      const q = sliderToQuantile(this.slider);
      this.mount.querySelector('#stk-readout').innerHTML = isCls
        ? tr(`Soglia IA: scatta sopra il <b>${Math.round(t * 100)}%</b>`, `AI threshold: triggers above <b>${Math.round(t * 100)}%</b>`)
        : tr(`Previsione IA: <b>${Math.round(q * 100)}%</b> dell'intervallo`, `AI forecast target: <b>${Math.round(q * 100)}%</b> of range`);
      this.draw();
    });
    this.mount.querySelector('#stk-test').addEventListener('click', () => this.runTest());
    this.mount.querySelector('#stk-next').addEventListener('click', () => {
      if (this.li + 1 < STAKES_LEVELS.length) this.host.load(this.li + 1);
    });
    this.draw();
  }

  runTest() {
    const ev = evaluateStakes(this.lv, this.slider);
    let earned = 0;
    if (ev.pass) {
      const base = ev.stars === 3 ? 8 : ev.stars === 2 ? 6 : 4;
      earned = this.host.recordPass('stakes', this.lv.id, ev.stars, base);
    }
    this.tested = { ...ev, earned };
    this.render();
  }

  draw() {
    if (!this.canvas) return;
    const { ctx, W: w, H: h } = fitPixelCanvas(this.canvas);
    ctx.fillStyle = '#fbf7ef'; ctx.fillRect(0, 0, w, h);

    const padL = 30, padR = 12, padT = 18, padB = 22;
    const pw = w - padL - padR, ph = h - padT - padB;
    const lv = this.lv;
    const n = lv.cases.length;
    const slot = pw / n;

    if (lv.mode === 'cls') {
      const T = sliderToThreshold(this.slider);
      const yT = padT + ph * (1 - T);
      // Danger alert zone above threshold
      ctx.fillStyle = 'rgba(217, 80, 43, 0.10)';
      ctx.fillRect(padL, padT, pw, Math.max(0, yT - padT));

      // Y-axis ticks (0%, 50%, 100%)
      ctx.fillStyle = '#6e7b82'; ctx.font = '700 9px system-ui, sans-serif'; ctx.textAlign = 'right';
      for (const pct of [0, 50, 100]) {
        const y = padT + ph * (1 - pct / 100);
        ctx.fillText(`${pct}%`, padL - 4, y + 3);
        ctx.fillStyle = 'rgba(34,49,58,0.09)'; ctx.fillRect(padL, y, pw, 1);
        ctx.fillStyle = '#6e7b82';
      }

      // Probability bars for each case
      lv.cases.forEach((c, i) => {
        const bx = padL + i * slot + slot * 0.16;
        const bw = Math.max(8, slot * 0.68);
        const bh = Math.max(3, c.p * ph);
        const by = padT + ph - bh;
        const triggered = c.p >= T;
        let fill = triggered ? '#e09a3e' : '#7ba6b8';
        if (this.tested) {
          const row = this.tested.rows[i];
          fill = !row.err ? '#5a9c52' : row.err === 'FN' ? '#c93f32' : '#d9822b';
        }
        ctx.fillStyle = '#22313a'; ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = fill; ctx.fillRect(bx, by, bw, bh);

        // Reveal true outcome marker after test
        ctx.textAlign = 'center';
        if (this.tested) {
          const row = this.tested.rows[i];
          ctx.fillStyle = row.err ? '#c93f32' : '#2b5a3a';
          ctx.font = '800 9px system-ui, sans-serif';
          ctx.fillText(row.err || 'OK', bx + bw / 2, padT + ph + 13);
        } else {
          ctx.fillStyle = '#5c6b73';
          ctx.font = '700 8px system-ui, sans-serif';
          ctx.fillText(`#${i + 1}`, bx + bw / 2, padT + ph + 13);
        }
      });

      // Live threshold line
      ctx.strokeStyle = '#c93f32'; ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 3]);
      ctx.beginPath(); ctx.moveTo(padL, yT); ctx.lineTo(padL + pw, yT); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#c93f32'; ctx.font = '800 10px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(`${tr('SOGLIA', 'THRESHOLD')} ${Math.round(T * 100)}%`, padL + 4, Math.max(11, yT - 4));
    } else {
      // Regression quantile over forecast range bars
      const Q = sliderToQuantile(this.slider);
      const minV = Math.min(...lv.cases.map((c) => c.lo)) - 2;
      const maxV = Math.max(...lv.cases.map((c) => c.hi)) + 2;
      const yOf = (v) => padT + ph * (1 - (v - minV) / Math.max(1, maxV - minV));

      ctx.fillStyle = '#6e7b82'; ctx.font = '700 9px system-ui, sans-serif'; ctx.textAlign = 'right';
      for (const v of [minV + 2, Math.round((minV + maxV) / 2), maxV - 2]) {
        const y = yOf(v);
        ctx.fillText(`${v}`, padL - 4, y + 3);
        ctx.fillStyle = 'rgba(34,49,58,0.09)'; ctx.fillRect(padL, y, pw, 1);
        ctx.fillStyle = '#6e7b82';
      }

      lv.cases.forEach((c, i) => {
        const cx = padL + (i + 0.5) * slot;
        const bw = Math.max(10, slot * 0.56);
        const yHi = yOf(c.hi), yLo = yOf(c.lo);
        // Uncertainty band
        ctx.fillStyle = '#d8e6ed';
        ctx.fillRect(cx - bw / 2, yHi, bw, Math.max(4, yLo - yHi));
        ctx.strokeStyle = '#5c7c8c'; ctx.lineWidth = 1;
        ctx.strokeRect(cx - bw / 2, yHi, bw, Math.max(4, yLo - yHi));

        // Live predicted level line
        const pred = Math.round(c.lo + (c.hi - c.lo) * Q);
        const yP = yOf(pred);
        ctx.fillStyle = '#2d7a47';
        ctx.fillRect(cx - bw / 2 - 2, yP - 2, bw + 4, 4);

        if (this.tested) {
          const yAct = yOf(c.y);
          // Error bar from prediction to actual
          ctx.strokeStyle = c.y > pred ? '#c93f32' : '#d9822b';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(cx, yP); ctx.lineTo(cx, yAct); ctx.stroke();
          // Actual dot
          ctx.fillStyle = '#22313a';
          ctx.beginPath(); ctx.arc(cx, yAct, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f5ca63';
          ctx.beginPath(); ctx.arc(cx, yAct, 2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#5c6b73'; ctx.font = '700 8px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`${tr('G', 'D')}${i + 1}`, cx, padT + ph + 13);
      });

      ctx.fillStyle = '#2d7a47'; ctx.font = '800 10px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(`${tr('PREVISIONE IA', 'AI TARGET')} (${Math.round(Q * 100)}%)`, padL + 4, 12);
    }
  }
}
