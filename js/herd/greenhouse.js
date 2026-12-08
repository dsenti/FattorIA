// Station 5 · Tab 3: Smart Greenhouse (Multi-Factor Loss Optimization + Upgrades Shop, 8 campaigns).
// Tune 4 loss-function weights (Dryness, Mold/Overwater, Temp Stress, Energy Cost) for an AI
// greenhouse controller over a 7-day growing cycle with weather surprises! Spend coins on 4 upgrades
// (Weather Radar, Soil Sensors, Solar Battery, Drip Irrigation) to handle tough campaigns. No emoji.
import { fitPixelCanvas } from '../pixel.js';
import { withPixels, spriteImgHTML } from '../weighing/sprites.js';
import { tr, isEn } from '../i18n.js';

export function greenhouseHelpHTML() {
  return tr(
    '<h2>Serra intelligente · Ottimizza la perdita</h2>' +
    '<p>Gestisci una <b>serra IA</b> per un ciclo di <b>7 giorni</b> con previsioni meteo e <b>imprevisti</b> (gelate improvvise, ondate di caldo, nebbia fungina, rincari elettrici)!</p>' +
    '<p>Imposta i <b>4 pesi della funzione di perdita</b> (Sete, Muffa, Temperatura, Costo energia): l\'IA sceglierà acqua e riscaldamento ogni giorno per minimizzare la tua perdita pesata.</p>' +
    '<p>Usa il pulsante <b>Migliorie</b> per potenziare <b>Radar meteo</b>, <b>Sensori</b>, <b>Batteria solare</b> e <b>Irrigazione a goccia</b> con le tue monete!</p>',
    '<h2>Smart Greenhouse · Multi-Factor Loss</h2>' +
    '<p>Run an <b>AI greenhouse</b> over a <b>7-day</b> growing cycle with weather forecasts and <b>hidden surprises</b> (sudden frosts, heatwaves, fungal fog, power-price spikes)!</p>' +
    '<p>Tune the <b>4 loss-function weights</b> (Dryness, Mold, Temp Stress, Energy Cost): every day the AI chooses watering and heating/cooling to minimize your weighted loss.</p>' +
    '<p>Open <b>Upgrades</b> to buy a better <b>Weather Radar</b>, <b>Sensors</b>, <b>Solar Battery</b>, and <b>Drip Irrigation</b> with your coins!</p>',
  );
}

export const GH_UPGRADES = [
  {
    key: 'radar', costs: [4, 8, 14],
    name: 'Radar meteo', nameEn: 'Weather Radar',
    desc: 'Riduce gli errori di previsione e svela in anticipo gli imprevisti meteo.',
    descEn: 'Cuts forecast error and reveals hidden weather shocks in advance.',
  },
  {
    key: 'sensor', costs: [4, 8, 14],
    name: 'Sensori suolo & clima', nameEn: 'Soil & Climate Sensors',
    desc: 'Misure più precise di umidità e temperatura: l\'IA sbaglia molto meno.',
    descEn: 'Sharper moisture & temp readings so the AI controller stays on target.',
  },
  {
    key: 'solar', costs: [5, 10, 16],
    name: 'Batteria solare termica', nameEn: 'Solar Thermal Battery',
    desc: 'Taglia il costo di riscaldamento/raffreddamento e smorza gelate e picchi di caldo.',
    descEn: 'Cuts heating/cooling energy bills and cushions frost & heat spikes.',
  },
  {
    key: 'drip', costs: [5, 10, 16],
    name: 'Irrigazione a goccia', nameEn: 'Drip Irrigation',
    desc: 'Consuma meno acqua e riduce nettamente il rischio di muffa sulle foglie.',
    descEn: 'Uses less water per drop and sharply lowers fungal mold risk.',
  },
];

// Each day: { fcTemp, trueTemp, fcHum, trueHum, sun (0..1), powerMult (1..2.4), shock?: 'frost'|'heat'|'fog'|'spike'|'wind' }
export const GH_LEVELS = [
  {
    id: 'gh_fragole', pass: 72,
    title: 'Fragole alpine', titleEn: 'Alpine Strawberries',
    crop: [16, 23], moist: [45, 72], moldRisk: 1.0, costScale: 1.0,
    story: 'Primavera mite ma una notte di gelo a sorpresa al Giorno 5! Bilancia temperatura e acqua.',
    storyEn: 'Mild spring with a surprise frost snap on Day 5! Balance temperature and water.',
    days: [
      { fcTemp: 18, trueTemp: 18, fcHum: 52, trueHum: 54, sun: 0.7, powerMult: 1 },
      { fcTemp: 19, trueTemp: 20, fcHum: 48, trueHum: 46, sun: 0.8, powerMult: 1 },
      { fcTemp: 17, trueTemp: 16, fcHum: 58, trueHum: 60, sun: 0.5, powerMult: 1 },
      { fcTemp: 16, trueTemp: 15, fcHum: 60, trueHum: 62, sun: 0.4, powerMult: 1 },
      { fcTemp: 14, trueTemp: 7,  fcHum: 55, trueHum: 55, sun: 0.3, powerMult: 1.2, shock: 'frost' },
      { fcTemp: 18, trueTemp: 19, fcHum: 50, trueHum: 48, sun: 0.8, powerMult: 1 },
      { fcTemp: 20, trueTemp: 21, fcHum: 46, trueHum: 45, sun: 0.9, powerMult: 1 },
    ],
  },
  {
    id: 'gh_pomodori', pass: 73,
    title: 'Pomodori del Matese', titleEn: 'Matese Tomatoes',
    crop: [19, 26], moist: [50, 74], moldRisk: 1.05, costScale: 1.0,
    story: 'Settimana soleggiata con vento caldo a sorpresa al Giorno 4 che asciuga il terreno!',
    storyEn: 'Sunny week with a surprise hot dry wind on Day 4 that parches the soil!',
    days: [
      { fcTemp: 22, trueTemp: 23, fcHum: 45, trueHum: 44, sun: 0.85, powerMult: 1 },
      { fcTemp: 24, trueTemp: 25, fcHum: 40, trueHum: 38, sun: 0.9,  powerMult: 1 },
      { fcTemp: 25, trueTemp: 27, fcHum: 36, trueHum: 34, sun: 0.95, powerMult: 1 },
      { fcTemp: 26, trueTemp: 34, fcHum: 35, trueHum: 22, sun: 1.0,  powerMult: 1.2, shock: 'heat' },
      { fcTemp: 24, trueTemp: 26, fcHum: 40, trueHum: 36, sun: 0.85, powerMult: 1 },
      { fcTemp: 21, trueTemp: 21, fcHum: 50, trueHum: 52, sun: 0.65, powerMult: 1 },
      { fcTemp: 22, trueTemp: 23, fcHum: 48, trueHum: 46, sun: 0.8,  powerMult: 1 },
    ],
  },
  {
    id: 'gh_orchidee', pass: 74,
    title: 'Orchidee nella nebbia', titleEn: 'Fungal-Fog Orchids',
    crop: [18, 24], moist: [42, 62], moldRisk: 1.85, costScale: 1.0,
    story: 'Umidità altissima e nebbia fungina a sorpresa: se annaffi troppo la muffa rovina tutto!',
    storyEn: 'Sky-high humidity and surprise fungal fog: overwatering triggers rapid mold rot!',
    days: [
      { fcTemp: 20, trueTemp: 20, fcHum: 72, trueHum: 76, sun: 0.35, powerMult: 1 },
      { fcTemp: 19, trueTemp: 18, fcHum: 78, trueHum: 84, sun: 0.25, powerMult: 1 },
      { fcTemp: 19, trueTemp: 19, fcHum: 76, trueHum: 94, sun: 0.15, powerMult: 1.1, shock: 'fog' },
      { fcTemp: 20, trueTemp: 20, fcHum: 80, trueHum: 88, sun: 0.2,  powerMult: 1 },
      { fcTemp: 21, trueTemp: 22, fcHum: 70, trueHum: 72, sun: 0.5,  powerMult: 1 },
      { fcTemp: 20, trueTemp: 19, fcHum: 74, trueHum: 90, sun: 0.2,  powerMult: 1.1, shock: 'fog' },
      { fcTemp: 21, trueTemp: 21, fcHum: 66, trueHum: 66, sun: 0.6,  powerMult: 1 },
    ],
  },
  {
    id: 'gh_basilico', pass: 75,
    title: 'Basilico anti-gelo', titleEn: 'Frost-Sensitive Basil',
    crop: [18, 25], moist: [48, 70], moldRisk: 1.2, costScale: 1.25,
    story: 'Il basilico odia il freddo, ma l\'elettricità schizza alle stelle al Giorno 5!',
    storyEn: 'Basil hates the cold, yet electricity prices skyrocket on Day 5!',
    days: [
      { fcTemp: 15, trueTemp: 14, fcHum: 55, trueHum: 58, sun: 0.5,  powerMult: 1.1 },
      { fcTemp: 13, trueTemp: 11, fcHum: 60, trueHum: 64, sun: 0.4,  powerMult: 1.2 },
      { fcTemp: 12, trueTemp: 5,  fcHum: 62, trueHum: 66, sun: 0.25, powerMult: 1.3, shock: 'frost' },
      { fcTemp: 15, trueTemp: 14, fcHum: 58, trueHum: 60, sun: 0.55, powerMult: 1.2 },
      { fcTemp: 14, trueTemp: 12, fcHum: 56, trueHum: 58, sun: 0.45, powerMult: 2.3, shock: 'spike' },
      { fcTemp: 17, trueTemp: 17, fcHum: 52, trueHum: 52, sun: 0.7,  powerMult: 1.4 },
      { fcTemp: 19, trueTemp: 20, fcHum: 50, trueHum: 48, sun: 0.8,  powerMult: 1.1 },
    ],
  },
  {
    id: 'gh_peperoni', pass: 76,
    title: 'Peperoni in bolletta', titleEn: 'Energy-Crunch Peppers',
    crop: [20, 27], moist: [48, 70], moldRisk: 1.25, costScale: 1.65,
    story: 'Tariffe elettriche alte tutta la settimana: non sprecare energia, ma salva il raccolto!',
    storyEn: 'High electricity tariffs all week: keep energy waste down without stressing the crops!',
    days: [
      { fcTemp: 17, trueTemp: 16, fcHum: 54, trueHum: 56, sun: 0.5,  powerMult: 1.8 },
      { fcTemp: 18, trueTemp: 17, fcHum: 58, trueHum: 60, sun: 0.45, powerMult: 2.0 },
      { fcTemp: 26, trueTemp: 33, fcHum: 38, trueHum: 28, sun: 0.95, powerMult: 2.2, shock: 'heat' },
      { fcTemp: 21, trueTemp: 21, fcHum: 52, trueHum: 54, sun: 0.65, powerMult: 1.8 },
      { fcTemp: 16, trueTemp: 13, fcHum: 60, trueHum: 62, sun: 0.35, powerMult: 2.4, shock: 'spike' },
      { fcTemp: 20, trueTemp: 21, fcHum: 48, trueHum: 46, sun: 0.75, powerMult: 1.7 },
      { fcTemp: 22, trueTemp: 23, fcHum: 46, trueHum: 45, sun: 0.8,  powerMult: 1.6 },
    ],
  },
  {
    id: 'gh_meloni', pass: 76,
    title: 'Meloni nell\'ondata di caldo', titleEn: 'Heatwave Melons',
    crop: [21, 28], moist: [55, 78], moldRisk: 1.15, costScale: 1.35,
    story: 'Caldo torrido e vento secco: i meloni bevono tantissimo! Un\'irrigazione a goccia aiuta molto.',
    storyEn: 'Scorching sun and dry winds: melons drink heavily! Drip irrigation helps a lot.',
    days: [
      { fcTemp: 27, trueTemp: 29, fcHum: 32, trueHum: 28, sun: 0.95, powerMult: 1.2 },
      { fcTemp: 29, trueTemp: 36, fcHum: 28, trueHum: 18, sun: 1.0,  powerMult: 1.4, shock: 'heat' },
      { fcTemp: 30, trueTemp: 33, fcHum: 30, trueHum: 24, sun: 1.0,  powerMult: 1.5 },
      { fcTemp: 28, trueTemp: 34, fcHum: 34, trueHum: 20, sun: 0.95, powerMult: 1.6, shock: 'wind' },
      { fcTemp: 26, trueTemp: 27, fcHum: 38, trueHum: 35, sun: 0.9,  powerMult: 1.3 },
      { fcTemp: 25, trueTemp: 26, fcHum: 42, trueHum: 40, sun: 0.85, powerMult: 1.2 },
      { fcTemp: 27, trueTemp: 29, fcHum: 35, trueHum: 30, sun: 0.95, powerMult: 1.3 },
    ],
  },
  {
    id: 'gh_zafferano', pass: 78,
    title: 'Zafferano del Matese', titleEn: 'Mountain Saffron',
    crop: [16, 22], moist: [44, 62], moldRisk: 1.75, costScale: 1.45,
    story: 'Spezia preziosissima con finestra stretta: gelata improvvisa al Giorno 2 e nebbia fungina al Giorno 5!',
    storyEn: 'Ultra-picky spice with a tight comfort band: sudden frost Day 2 AND fungal fog Day 5!',
    days: [
      { fcTemp: 17, trueTemp: 16, fcHum: 62, trueHum: 66, sun: 0.5,  powerMult: 1.2 },
      { fcTemp: 13, trueTemp: 4,  fcHum: 65, trueHum: 68, sun: 0.2,  powerMult: 1.5, shock: 'frost' },
      { fcTemp: 16, trueTemp: 15, fcHum: 68, trueHum: 72, sun: 0.4,  powerMult: 1.3 },
      { fcTemp: 19, trueTemp: 20, fcHum: 64, trueHum: 68, sun: 0.6,  powerMult: 1.2 },
      { fcTemp: 18, trueTemp: 18, fcHum: 74, trueHum: 94, sun: 0.15, powerMult: 1.4, shock: 'fog' },
      { fcTemp: 17, trueTemp: 16, fcHum: 70, trueHum: 76, sun: 0.35, powerMult: 1.8, shock: 'spike' },
      { fcTemp: 19, trueTemp: 19, fcHum: 58, trueHum: 58, sun: 0.7,  powerMult: 1.2 },
    ],
  },
  {
    id: 'gh_finale', pass: 80,
    title: 'Grande serra d\'alta quota', titleEn: 'Grand Alpine Greenhouse',
    crop: [17, 24], moist: [46, 66], moldRisk: 1.75, costScale: 1.6,
    story: 'Sfida finale: gelo, caldo torrido, nebbia fungina e rincaro energia nella stessa settimana! Servono sia ottimi pesi sia migliorie.',
    storyEn: 'Final challenge: frost, heatwave, fungal fog, and power spike all in one week! Needs smart loss tuning + upgrades.',
    days: [
      { fcTemp: 16, trueTemp: 14, fcHum: 60, trueHum: 64, sun: 0.45, powerMult: 1.3 },
      { fcTemp: 12, trueTemp: 4,  fcHum: 64, trueHum: 68, sun: 0.2,  powerMult: 1.5, shock: 'frost' },
      { fcTemp: 21, trueTemp: 22, fcHum: 76, trueHum: 93, sun: 0.15, powerMult: 1.4, shock: 'fog' },
      { fcTemp: 25, trueTemp: 34, fcHum: 34, trueHum: 22, sun: 1.0,  powerMult: 1.6, shock: 'heat' },
      { fcTemp: 18, trueTemp: 16, fcHum: 62, trueHum: 66, sun: 0.4,  powerMult: 2.5, shock: 'spike' },
      { fcTemp: 20, trueTemp: 21, fcHum: 54, trueHum: 56, sun: 0.7,  powerMult: 1.4 },
      { fcTemp: 19, trueTemp: 18, fcHum: 72, trueHum: 88, sun: 0.25, powerMult: 1.5, shock: 'fog' },
    ],
  },
];

// ------------------------------------------------------------------ Pure Greenhouse Optimizer & Simulator
export function simulateGreenhouse(lv, weights, rawUpgrades = {}) {
  const up = {
    radar: Math.max(0, Math.min(3, rawUpgrades.radar || 0)),
    sensor: Math.max(0, Math.min(3, rawUpgrades.sensor || 0)),
    solar: Math.max(0, Math.min(3, rawUpgrades.solar || 0)),
    drip: Math.max(0, Math.min(3, rawUpgrades.drip || 0)),
  };
  const { wDry, wMold, wTemp, wCost } = weights;
  const [minT, maxT] = lv.crop;
  const [minM, maxM] = lv.moist;

  let soil = (minM + maxM) / 2;
  let totalDry = 0, totalMold = 0, totalTemp = 0, totalBill = 0;
  const log = [];

  // Forecast blending via Weather Radar: Lv0 sees pure forecast; Lv3 sees 90% of true shock in advance!
  const radarBlend = up.radar * 0.30;
  // Sensor drift shrinks with Sensor upgrade
  const sensorErr = [5.5, 3.2, 1.4, 0.3][up.sensor];
  // Solar battery cuts energy cost & softens extreme temperature swings
  const energyDisc = 1 - up.solar * 0.18;
  const thermalBuffer = up.solar * 1.1;
  // Drip irrigation cuts water bill & reduces mold risk
  const waterDisc = 1 - up.drip * 0.20;
  const moldShield = 1 - up.drip * 0.22;

  lv.days.forEach((d, idx) => {
    // What the AI controller believes today's weather & soil are:
    const estTemp = d.fcTemp + (d.trueTemp - d.fcTemp) * radarBlend;
    const estHum = d.fcHum + (d.trueHum - d.fcHum) * radarBlend;
    const estPower = 1 + (d.powerMult - 1) * (0.4 + 0.6 * radarBlend);
    const drift = ((idx % 2 === 0 ? 1 : -1) * sensorErr);
    const estSoil = Math.max(10, Math.min(95, soil + drift));

    // AI chooses (water in 0..4, hvac in -3..+3) minimizing player's weighted loss!
    let bestAct = { water: 1, hvac: 0, obj: Infinity };
    for (let water = 0; water <= 4; water++) {
      for (let hvac = -3; hvac <= 3; hvac++) {
        const evap = 8 + d.sun * 12 + Math.max(0, estTemp - 20) * 0.8 + (estHum < 35 ? 5 : 0);
        const nextSoil = Math.max(5, Math.min(100, estSoil - evap + water * 9.5));
        const inTemp = estTemp + hvac * 3.2;

        const dryPen = Math.max(0, minM - nextSoil) * 0.42;
        const wetExcess = Math.max(0, nextSoil - maxM);
        const humFactor = estHum > 70 ? 1 + (estHum - 70) / 25 : 0.6;
        const moldPen = (wetExcess * 0.38 * humFactor + (estHum > 82 && water >= 2 ? (water - 1) * 2.2 : 0)) * lv.moldRisk * moldShield;
        const tempPen = (Math.max(0, minT - inTemp) + Math.max(0, inTemp - maxT)) * 1.55;
        const bill = (water * 0.85 * waterDisc + Math.abs(hvac) * 1.15 * estPower * energyDisc) * lv.costScale;

        const obj = wDry * dryPen + wMold * moldPen + wTemp * tempPen + wCost * bill;
        if (obj < bestAct.obj) bestAct = { water, hvac, obj };
      }
    }

    // Apply chosen AI action to the TRUE weather (including surprises!)
    const trueEvap = 8 + d.sun * 12 + Math.max(0, d.trueTemp - 20) * 0.9 + (d.trueHum < 35 ? 6 : 0) + (d.shock === 'wind' ? 7 : 0);
    soil = Math.max(5, Math.min(100, soil - trueEvap + bestAct.water * 9.5));
    let rawInTemp = d.trueTemp + bestAct.hvac * 3.2;
    // Solar thermal battery cushions extreme temperatures toward crop band
    if (rawInTemp < minT) rawInTemp = Math.min(minT, rawInTemp + thermalBuffer);
    else if (rawInTemp > maxT) rawInTemp = Math.max(maxT, rawInTemp - thermalBuffer);

    const dryDmg = Math.max(0, minM - soil) * 0.42;
    const wetEx = Math.max(0, soil - maxM);
    const humF = d.trueHum > 70 ? 1 + (d.trueHum - 70) / 24 : 0.6;
    const moldDmg = (wetEx * 0.38 * humF + (d.trueHum > 82 && bestAct.water >= 2 ? (bestAct.water - 1) * 2.4 : 0)) * lv.moldRisk * moldShield;
    const tempDmg = (Math.max(0, minT - rawInTemp) + Math.max(0, rawInTemp - maxT)) * 1.55;
    const bill = (bestAct.water * 0.85 * waterDisc + Math.abs(bestAct.hvac) * 1.15 * d.powerMult * energyDisc) * lv.costScale;

    totalDry += dryDmg;
    totalMold += moldDmg;
    totalTemp += tempDmg;
    totalBill += bill * 0.55;

    log.push({
      day: idx + 1, ...d, water: bestAct.water, hvac: bestAct.hvac,
      soil: Math.round(soil), inTemp: Math.round(rawInTemp),
      dryDmg, moldDmg, tempDmg, bill: bill * 0.55,
    });
  });

  const totalLoss = totalDry + totalMold + totalTemp + totalBill;
  const score = Math.max(0, Math.min(100, Math.round(100 - totalLoss)));
  const pass = score >= lv.pass;
  const stars = !pass ? 0 : score >= Math.min(96, lv.pass + 12) ? 3 : score >= lv.pass + 5 ? 2 : 1;
  return {
    score, pass, stars, log,
    dry: Math.round(totalDry), mold: Math.round(totalMold),
    temp: Math.round(totalTemp), bill: Math.round(totalBill),
  };
}

const shockLabel = (s) => {
  const m = isEn()
    ? { frost: 'Frost snap!', heat: 'Heatwave!', fog: 'Fungal fog!', spike: 'Power spike!', wind: 'Dry wind!' }
    : { frost: 'Gelata!', heat: 'Caldo torrido!', fog: 'Nebbia fungina!', spike: 'Picco energia!', wind: 'Vento secco!' };
  return m[s] || '';
};

export class GreenhouseGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
    this.weights = { wDry: 2, wMold: 2, wTemp: 2, wCost: 2 };
    this.sim = null;
    this.animDay = -1;
    this.animTimer = null;
  }

  get upgrades() {
    const h = this.host.herd;
    if (!h.ghUpgrades) h.ghUpgrades = { radar: 0, sensor: 0, solar: 0, drip: 0 };
    return h.ghUpgrades;
  }

  stopAnim() {
    clearInterval(this.animTimer);
    this.animTimer = null;
  }

  load(i) {
    this.stopAnim();
    this.li = i;
    this.lv = GH_LEVELS[i];
    this.weights = { wDry: 2, wMold: 2, wTemp: 2, wCost: 2 };
    this.sim = null;
    this.animDay = -1;
    this.render();
  }

  openUpgradeShop() {
    const app = this.host.app;
    app.openSheet(tr('Migliorie Serra', 'Greenhouse Upgrades'), (body) => {
      const drawShop = () => {
        const coins = app.getState().coins;
        const up = this.upgrades;
        body.innerHTML = `<p class="sheet-note">${tr(`Hai <b>${coins}</b> monete. Potenzia sensori e impianti per domare imprevisti e bollette!`, `You have <b>${coins}</b> coins. Upgrade sensors & tools to handle shocks and energy bills!`)}</p>` +
          GH_UPGRADES.map((u) => {
            const lv = up[u.key] || 0;
            const cost = lv < u.costs.length ? u.costs[lv] : null;
            const pips = [0, 1, 2].map((k) => `<span class="pip${k < lv ? ' on' : ''}"></span>`).join('');
            return '<div class="shop-item gh-up-item">' +
              `<div class="gh-up-top"><b>${isEn() ? u.nameEn : u.name}</b><span>${tr(`Livello ${lv}/3`, `Level ${lv}/3`)}</span></div>` +
              `<div class="pips">${pips}</div>` +
              `<div class="shop-desc">${isEn() ? u.descEn : u.desc}</div>` +
              (cost !== null
                ? `<button class="btn primary" data-buy="${u.key}" ${coins < cost ? 'disabled' : ''}>${tr(`Compra Lv ${lv + 1} · ${cost}`, `Buy Lv ${lv + 1} · ${cost}`)} ${spriteImgHTML('u_coin', 15, 15)}</button>`
                : `<button class="btn" disabled>${tr('Livello massimo', 'Max level')}</button>`) +
            '</div>';
          }).join('');
        body.querySelectorAll('[data-buy]').forEach((b) => {
          b.addEventListener('click', () => {
            const k = b.dataset.buy;
            const def = GH_UPGRADES.find((x) => x.key === k);
            const cur = up[k] || 0;
            const cost = def && cur < def.costs.length ? def.costs[cur] : null;
            const st = app.getState();
            if (cost === null || st.coins < cost) return;
            st.coins -= cost;
            up[k] = cur + 1;
            app.save();
            if (app.renderCoins) app.renderCoins(false);
            else document.querySelectorAll('.coin-value').forEach((el) => { el.textContent = String(st.coins); });
            drawShop();
          });
        });
      };
      drawShop();
    }, () => this.render());
  }

  runWeek() {
    this.stopAnim();
    const res = simulateGreenhouse(this.lv, this.weights, this.upgrades);
    let earned = 0;
    if (res.pass) {
      const base = res.stars === 3 ? 10 : res.stars === 2 ? 7 : 5;
      earned = this.host.recordPass('greenhouse', this.lv.id, res.stars, base);
    }
    this.sim = { ...res, earned };
    this.animDay = 0;
    this.render();
    this.animTimer = setInterval(() => {
      this.animDay += 1;
      if (this.animDay >= 6) {
        this.animDay = 6;
        this.stopAnim();
        this.render();
      } else {
        this.draw();
      }
    }, 240);
  }

  render() {
    const lv = this.lv;
    const up = this.upgrades;
    const upSum = up.radar + up.sensor + up.solar + up.drip;
    const title = isEn() ? lv.titleEn : lv.title;
    const story = isEn() ? lv.storyEn : lv.story;
    this.host.updateHeader(this.li, GH_LEVELS.length, `${title} · ${lv.crop[0]}-${lv.crop[1]}°C`);

    // 7-day forecast strip (Radar reveals more shock info!)
    const fcStrip = lv.days.map((d, i) => {
      const dayLog = this.sim && i <= this.animDay ? this.sim.log[i] : null;
      const showTemp = dayLog ? `${dayLog.trueTemp}°` : `${d.fcTemp}°`;
      let shockTag = '';
      if (dayLog && d.shock) shockTag = `<span class="gh-shock hit">${shockLabel(d.shock)}</span>`;
      else if (d.shock && up.radar >= 2) shockTag = `<span class="gh-shock warn">${shockLabel(d.shock)}</span>`;
      else if (d.shock && up.radar === 1) shockTag = `<span class="gh-shock warn">!</span>`;
      const active = this.sim && i === this.animDay ? ' now' : '';
      return `<div class="gh-day${active}"><b>${tr('G', 'D')}${i + 1}</b><span>${showTemp}</span><span>${d.fcHum}%</span>${shockTag}</div>`;
    }).join('');

    const wRow = (key, lbl) =>
      `<div class="gh-wrow"><span class="gh-wlbl">${lbl}</span>` +
      `<input type="range" class="gh-range" data-wk="${key}" min="1" max="5" step="1" value="${this.weights[key]}">` +
      `<b class="gh-wval" data-wv="${key}">${this.weights[key]}</b></div>`;

    let resHTML = story;
    if (this.sim && this.animDay >= 6) {
      const s = this.sim;
      const st = [0, 1, 2].map((k) => `<span class="o-star${k < s.stars ? ' on' : ''}"></span>`).join('');
      const coinSpan = s.earned > 0 ? `<span class="o-coins">+${s.earned} ${spriteImgHTML('u_coin', 16, 16)}</span>` : '';
      const bk = tr(
        `Sete -${s.dry} · Muffa -${s.mold} · Temp -${s.temp} · Bolletta -${s.bill}`,
        `Dry -${s.dry} · Mold -${s.mold} · Temp -${s.temp} · Bill -${s.bill}`,
      );
      resHTML = `<div class="o-res-top"><span class="o-stars">${st}</span><span>${tr('Resa:', 'Yield:')} <b>${s.score}/100</b> (${tr('min', 'need')} ${lv.pass})</span>${coinSpan}</div>` +
        `<div class="o-res-note">${bk}</div>`;
    }

    const last = this.li === GH_LEVELS.length - 1;
    const canNext = !last && this.host.isLevelOpen('greenhouse', this.li + 1);

    this.mount.innerHTML =
      '<div class="gh-wrap">' +
        `<div class="gh-head"><span>${tr('Comfort:', 'Target:')} <b>${lv.crop[0]}–${lv.crop[1]}°C</b> · ${lv.moist[0]}–${lv.moist[1]}%</span>` +
        `<button class="btn gh-shop-btn" id="gh-shop">${tr(`Migliorie (${upSum}/12)`, `Upgrades (${upSum}/12)`)}</button></div>` +
        `<div class="gh-days">${fcStrip}</div>` +
        '<div class="gh-canvas-wrap"><canvas id="gh-canvas"></canvas></div>' +
        '<div class="gh-weights">' +
          wRow('wDry', tr('Penalità sete', 'Dryness loss')) +
          wRow('wMold', tr('Penalità muffa', 'Mold loss')) +
          wRow('wTemp', tr('Penalità temp.', 'Temp loss')) +
          wRow('wCost', tr('Costo energia', 'Energy cost')) +
        '</div>' +
      '</div>' +
      '<div class="s-bottom">' +
        `<div class="o-result">${resHTML}</div>` +
        '<div class="s-actions">' +
          `<button class="btn olive big" id="gh-run">${this.sim ? tr('Risimula 7g', 'Re-run 7d') : tr('Avvia 7 giorni', 'Run 7 days')}</button>` +
          `<button class="btn primary big${canNext ? ' ready' : ''}" id="gh-next" ${canNext ? '' : 'disabled'}>${tr('Avanti', 'Next')}</button>` +
        '</div>' +
      '</div>';

    this.canvas = this.mount.querySelector('#gh-canvas');
    this.mount.querySelector('#gh-shop').addEventListener('click', () => this.openUpgradeShop());
    this.mount.querySelectorAll('.gh-range').forEach((inp) => {
      inp.addEventListener('input', () => {
        const k = inp.dataset.wk;
        this.weights[k] = Number(inp.value);
        const vEl = this.mount.querySelector(`[data-wv="${k}"]`);
        if (vEl) vEl.textContent = String(this.weights[k]);
      });
    });
    this.mount.querySelector('#gh-run').addEventListener('click', () => this.runWeek());
    this.mount.querySelector('#gh-next').addEventListener('click', () => {
      if (this.li + 1 < GH_LEVELS.length) this.host.load(this.li + 1);
    });
    this.draw();
  }

  draw() {
    if (!this.canvas) return;
    const { ctx, W: w, H: h } = fitPixelCanvas(this.canvas);
    const dayLog = this.sim && this.animDay >= 0 ? this.sim.log[this.animDay] : null;
    const shock = dayLog ? dayLog.shock : null;

    // Sky outside greenhouse
    ctx.fillStyle = shock === 'frost' ? '#7fa7bd' : shock === 'heat' ? '#e8a85a' : shock === 'fog' ? '#9faeb3' : '#7ec0de';
    ctx.fillRect(0, 0, w, h);
    // Outside ground
    const gy = Math.round(h * 0.78);
    ctx.fillStyle = shock === 'frost' ? '#e3eef2' : '#5f964e';
    ctx.fillRect(0, gy, w, h - gy);

    // Glass greenhouse frame
    const gx = Math.round(w * 0.12), gw = Math.round(w * 0.76);
    const roofTop = Math.round(h * 0.22), wallTop = Math.round(h * 0.44);
    ctx.fillStyle = 'rgba(245, 252, 255, 0.56)';
    ctx.fillRect(gx, wallTop, gw, gy - wallTop);
    // Gable roof fill
    ctx.beginPath();
    ctx.moveTo(gx, wallTop); ctx.lineTo(w / 2, roofTop); ctx.lineTo(gx + gw, wallTop); ctx.closePath();
    ctx.fill();

    // Warm heater glow or cool vent tint inside
    if (dayLog && dayLog.hvac > 0) {
      ctx.fillStyle = 'rgba(242, 134, 62, 0.22)';
      ctx.fillRect(gx + 2, wallTop + 2, gw - 4, gy - wallTop - 4);
    } else if (dayLog && dayLog.hvac < 0) {
      ctx.fillStyle = 'rgba(92, 175, 224, 0.22)';
      ctx.fillRect(gx + 2, wallTop + 2, gw - 4, gy - wallTop - 4);
    }

    // Soil bed inside greenhouse
    ctx.fillStyle = '#5c3c24'; ctx.fillRect(gx + 8, gy - 10, gw - 16, 12);
    ctx.fillStyle = '#755033'; ctx.fillRect(gx + 10, gy - 9, gw - 20, 5);

    // 5 crops growing (height & color reflect health!)
    const stress = dayLog ? (dayLog.dryDmg + dayLog.moldDmg + dayLog.tempDmg) : 0;
    const lush = Math.max(0, Math.min(1, 1 - stress / 14));
    for (let i = 0; i < 5; i++) {
      const px = Math.round(gx + 24 + (i * (gw - 48)) / 4);
      const grow = 12 + Math.round((this.animDay + 1) * 3.0 * (0.5 + 0.5 * lush));
      ctx.fillStyle = stress > 6 ? '#8d7d3f' : '#3d8540';
      ctx.fillRect(px - 2, gy - 10 - grow, 5, grow);
      ctx.fillStyle = stress > 6 ? '#a8964e' : '#63b354';
      ctx.fillRect(px - 8, gy - 10 - grow + 2, 16, 7);
      // Fruit dots
      if (lush > 0.55) {
        ctx.fillStyle = '#d94832';
        ctx.fillRect(px - 5, gy - 10 - Math.round(grow * 0.6), 4, 4);
        ctx.fillRect(px + 2, gy - 10 - Math.round(grow * 0.4), 4, 4);
      }
      // Mold specks if high mold damage
      if (dayLog && dayLog.moldDmg > 2.5) {
        ctx.fillStyle = '#cfd8dc';
        ctx.fillRect(px - 4, gy - 14, 8, 4);
      }
    }

    // Water droplets from irrigation pipe when watering
    if (dayLog && dayLog.water > 0) {
      ctx.fillStyle = '#4aa3df';
      for (let i = 0; i < dayLog.water * 3; i++) {
        const dx = gx + 16 + ((i * 31 + this.animDay * 11) % Math.max(12, gw - 32));
        const dy = wallTop + 8 + ((i * 15) % Math.max(10, gy - wallTop - 22));
        ctx.fillRect(dx, dy, 3, 5);
      }
    }

    // Crisp dark frame outlines
    ctx.strokeStyle = '#22313a'; ctx.lineWidth = 2;
    ctx.strokeRect(gx, wallTop, gw, gy - wallTop);
    ctx.beginPath();
    ctx.moveTo(gx, wallTop); ctx.lineTo(w / 2, roofTop); ctx.lineTo(gx + gw, wallTop);
    ctx.stroke();

    // Day HUD badge inside top of canvas
    if (dayLog) {
      ctx.fillStyle = 'rgba(34, 49, 58, 0.84)';
      ctx.fillRect(6, 5, w - 12, 18);
      ctx.fillStyle = '#fbf7ef'; ctx.font = '700 10.5px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(
        `${tr('Giorno', 'Day')} ${dayLog.day}: ${dayLog.inTemp}°C · ${tr('Suolo', 'Soil')} ${dayLog.soil}% · ${tr('Acqua', 'Water')} ${dayLog.water} · ${tr('Clima', 'HVAC')} ${dayLog.hvac >= 0 ? '+' : ''}${dayLog.hvac}`,
        11, 17,
      );
    }
  }
}
