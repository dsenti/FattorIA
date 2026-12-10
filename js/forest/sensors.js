// Station 6 · Tab 2: Smart Barn Sensor Detective (Outliers, Stuck Sensors & Noise Channels, 8 levels).
// Inspect 4 farm telemetry channels (Temp, Humidity, Wind, Weight/Light). Tap impossible outlier
// spikes to clean them, and toggle off frozen/stuck or useless-noise channels before validating data!
// No emoji.
import { fitPixelCanvas } from '../pixel.js';
import { spriteImgHTML } from '../weighing/sprites.js';
import { tr, isEn } from '../i18n.js';

export function sensorsHelpHTML() {
  return tr(
    '<h2>Sensori rotti · Pulizia dei dati</h2>' +
    '<p>Prima di addestrare un\'IA agricola, controlla i <b>4 sensori della stalla</b>!</p>' +
    '<p>1. <b>Tocca un punto anomalo</b> (es. 92°C in inverno o un peso negativo) per ripulirlo.<br>' +
    '2. <b>Disattiva un sensore rotto</b> se è <b>bloccato</b> su un valore fisso o se registra solo <b>rumore casuale</b> inutile.</p>' +
    '<p>Quando i dati sono puliti, premi <b>Convalida dati</b>!</p>',
    '<h2>Sensor Detective · Data Cleaning</h2>' +
    '<p>Before training a farm AI, inspect the <b>4 barn sensor channels</b>!</p>' +
    '<p>1. <b>Tap an impossible outlier point</b> (like 92°C in winter or negative weight) to remove it.<br>' +
    '2. <b>Disable a broken channel</b> if a sensor is <b>stuck/frozen</b> at one flat value or outputs useless <b>random noise</b>.</p>' +
    '<p>Once the data is clean, tap <b>Validate Data</b>!</p>',
  );
}

// Each channel: { id, name, nameEn, unit, status: 'ok'|'stuck'|'noise', vals: [8 nums], badIdx: [indices of spikes] }
export const SENSOR_LEVELS = [
  {
    id: 'sn_picco',
    title: 'Caldo impossibile!', titleEn: 'Impossible Spike!',
    story: 'Un sensore di temperatura ha registrato un picco assurdo in pieno inverno: toccalo per ripulirlo!',
    storyEn: 'The barn thermometer logged an absurd spike in mid-winter: tap the bad reading to clean it!',
    channels: [
      { id: 'temp', name: 'Temp', nameEn: 'Temp', unit: '°C', status: 'ok', vals: [12, 13, 14, 94, 13, 12, 14, 13], badIdx: [3] },
      { id: 'hum', name: 'Umidità', nameEn: 'Humidity', unit: '%', status: 'ok', vals: [58, 60, 62, 61, 59, 57, 60, 61], badIdx: [] },
      { id: 'wind', name: 'Vento', nameEn: 'Wind', unit: 'km/h', status: 'ok', vals: [8, 10, 12, 11, 9, 13, 10, 8], badIdx: [] },
      { id: 'wt', name: 'Peso latte', nameEn: 'Milk kg', unit: 'kg', status: 'ok', vals: [24, 25, 24, 26, 25, 24, 25, 26], badIdx: [] },
    ],
  },
  {
    id: 'sn_bloccato',
    title: 'Sensore congelato', titleEn: 'Frozen Sensor',
    story: 'Uno dei 4 sensori si è bloccato e ripete sempre lo stesso numero identico! Disattivalo.',
    storyEn: 'One of the 4 sensors froze and repeats the exact same number every hour! Turn it off.',
    channels: [
      { id: 'temp', name: 'Temp', nameEn: 'Temp', unit: '°C', status: 'ok', vals: [15, 17, 19, 21, 20, 18, 16, 15], badIdx: [] },
      { id: 'hum', name: 'Umidità', nameEn: 'Humidity', unit: '%', status: 'stuck', vals: [50, 50, 50, 50, 50, 50, 50, 50], badIdx: [] },
      { id: 'wind', name: 'Vento', nameEn: 'Wind', unit: 'km/h', status: 'ok', vals: [5, 8, 11, 14, 12, 9, 7, 6], badIdx: [] },
      { id: 'wt', name: 'Peso', nameEn: 'Weight', unit: 'kg', status: 'ok', vals: [18, 20, 22, 21, 19, 20, 21, 23], badIdx: [] },
    ],
  },
  {
    id: 'sn_negativo',
    title: 'Formaggi volanti?', titleEn: 'Negative Cheese?',
    story: 'Controlla i dati della cantina: trova e ripulisci eventuali valori impossibili prima di addestrare l\'IA!',
    storyEn: 'Inspect the cellar telemetry: spot and clean any impossible readings before training the AI!',
    channels: [
      { id: 'temp', name: 'Cantina', nameEn: 'Cellar', unit: '°C', status: 'ok', vals: [11, 11.5, 12, 11.8, 11.2, 11.5, 12, 11.4], badIdx: [] },
      { id: 'hum', name: 'Umidità', nameEn: 'Humidity', unit: '%', status: 'ok', vals: [74, 75, 76, 74, 75, 77, 76, 75], badIdx: [] },
      { id: 'wt', name: 'Forma', nameEn: 'Wheel', unit: 'kg', status: 'ok', vals: [4.2, -3.5, 4.5, 4.1, 4.4, -2.0, 4.3, 4.6], badIdx: [1, 5] },
      { id: 'age', name: 'Giorni', nameEn: 'Days', unit: 'g', status: 'ok', vals: [30, 32, 34, 35, 36, 38, 40, 42], badIdx: [] },
    ],
  },
  {
    id: 'sn_rumore',
    title: 'Colonna inutile!', titleEn: 'Useless Feature!',
    story: 'Tra i dati meteo c\'è un segnale che non c\'entra nulla con la fattoria (puro rumore). Trovalo e disattivalo!',
    storyEn: 'One channel in the weather feed has nothing to do with the farm (pure random noise). Find and disable it!',
    channels: [
      { id: 'temp', name: 'Temp', nameEn: 'Temp', unit: '°C', status: 'ok', vals: [14, 16, 18, 20, 22, 21, 19, 17], badIdx: [] },
      { id: 'hum', name: 'Umidità', nameEn: 'Humidity', unit: '%', status: 'ok', vals: [68, 64, 60, 55, 50, 53, 58, 63], badIdx: [] },
      { id: 'social', name: 'Like social', nameEn: 'Social likes', unit: '#', status: 'noise', vals: [99, 2, 87, 5, 91, 1, 78, 3], badIdx: [] },
      { id: 'sun', name: 'Luce', nameEn: 'Sunlight', unit: '%', status: 'ok', vals: [30, 45, 65, 80, 90, 82, 60, 40], badIdx: [] },
    ],
  },
  {
    id: 'sn_decimale',
    title: 'Virgola saltata ×10', titleEn: 'Missing Decimal ×10',
    story: 'Alcune misure di pioggia sembrano stranamente enormi! Ispeziona tutti i canali e ripulisci gli errori.',
    storyEn: 'Some rainfall readings look suspiciously huge! Inspect all channels and clean any errors you spot.',
    channels: [
      { id: 'rain', name: 'Pioggia', nameEn: 'Rain', unit: 'mm', status: 'ok', vals: [4.2, 5.1, 48.0, 4.9, 5.4, 5.0, 52.0, 4.6], badIdx: [2, 6] },
      { id: 'temp', name: 'Temp', nameEn: 'Temp', unit: '°C', status: 'ok', vals: [16, 15, 14, 14, 15, 16, 15, 16], badIdx: [] },
      { id: 'hum', name: 'Umidità', nameEn: 'Humidity', unit: '%', status: 'ok', vals: [72, 76, 80, 82, 79, 75, 78, 74], badIdx: [] },
      { id: 'wind', name: 'Vento', nameEn: 'Wind', unit: 'km/h', status: 'ok', vals: [10, 12, 15, 14, 11, 9, 13, 10], badIdx: [] },
    ],
  },
  {
    id: 'sn_doppio',
    title: 'Controllo stalla', titleEn: 'Barn Checkup',
    story: 'Ispeziona bene tutti e quattro i sensori: disattiva quelli guasti e pulisci eventuali picchi assurdi!',
    storyEn: 'Inspect all four sensors carefully: turn off any broken ones and clean any impossible spikes!',
    channels: [
      { id: 'temp', name: 'Temp', nameEn: 'Temp', unit: '°C', status: 'ok', vals: [18, 19, 88, 20, 21, 19, -40, 18], badIdx: [2, 6] },
      { id: 'hum', name: 'Umidità', nameEn: 'Humidity', unit: '%', status: 'ok', vals: [55, 53, 52, 50, 48, 51, 54, 56], badIdx: [] },
      { id: 'wind', name: 'Vento', nameEn: 'Wind', unit: 'km/h', status: 'stuck', vals: [12, 12, 12, 12, 12, 12, 12, 12], badIdx: [] },
      { id: 'sun', name: 'Luce', nameEn: 'Sunlight', unit: '%', status: 'ok', vals: [60, 68, 75, 82, 80, 72, 65, 58], badIdx: [] },
    ],
  },
  {
    id: 'sn_trio',
    title: 'Stalla in disordine', titleEn: 'Messy Barn Feed',
    story: 'I dati della stalla sono sporchi! Decidi tu quali sensori disattivare e quali picchi rimuovere.',
    storyEn: 'The barn feed is messy! Decide for yourself which channels to disable and which spikes to remove.',
    channels: [
      { id: 'temp', name: 'Temp', nameEn: 'Temp', unit: '°C', status: 'ok', vals: [20, 21, 22, 115, 22, 21, 20, 19], badIdx: [3] },
      { id: 'milk', name: 'Latte', nameEn: 'Milk', unit: 'L', status: 'ok', vals: [28, 29, 30, 29, 28, -9, 30, 31], badIdx: [5] },
      { id: 'soccer', name: 'Gol calcio', nameEn: 'Soccer goals', unit: '#', status: 'noise', vals: [4, 98, 11, 95, 3, 89, 7, 92], badIdx: [] },
      { id: 'hum', name: 'Umidità', nameEn: 'Humidity', unit: '%', status: 'ok', vals: [52, 54, 55, 53, 51, 50, 52, 54], badIdx: [] },
    ],
  },
  {
    id: 'sn_finale',
    title: 'Revisione completa', titleEn: 'Full Telemetry Audit',
    story: 'Audit finale senza suggerimenti: controlla ogni grafico e lascia solo dati puliti e utili per l\'IA!',
    storyEn: 'Final audit with no hints: inspect every chart and keep only clean, useful data for the AI!',
    channels: [
      { id: 'temp', name: 'Temp', nameEn: 'Temp', unit: '°C', status: 'ok', vals: [16, 17, 19, 20, 99, 19, 18, 17], badIdx: [4] },
      { id: 'hum', name: 'Umidità', nameEn: 'Humidity', unit: '%', status: 'stuck', vals: [64, 64, 64, 64, 64, 64, 64, 64], badIdx: [] },
      { id: 'wt', name: 'Peso mele', nameEn: 'Apple g', unit: 'g', status: 'ok', vals: [160, 165, 172, 168, 170, 166, 1740, 169], badIdx: [6] },
      { id: 'rand', name: 'Numero random', nameEn: 'Random number', unit: '#', status: 'noise', vals: [95, 6, 88, 12, 99, 4, 83, 9], badIdx: [] },
    ],
  },
];

export function evaluateSensors(lv, disabledSet, removedMap) {
  let neededActions = 0, goodActions = 0, mistakes = 0;
  for (const ch of lv.channels) {
    const isOff = disabledSet.has(ch.id);
    const shouldOff = ch.status !== 'ok';
    if (shouldOff) {
      neededActions += 1;
      if (isOff) goodActions += 1;
    } else {
      if (isOff) mistakes += 1;
      const rem = removedMap.get(ch.id) || new Set();
      neededActions += ch.badIdx.length;
      for (const bi of ch.badIdx) if (rem.has(bi)) goodActions += 1;
      for (const r of rem) if (!ch.badIdx.includes(r)) mistakes += 1;
    }
  }
  const pass = goodActions === neededActions && mistakes === 0;
  const stars = pass ? 3 : 0;
  return { pass, stars, goodActions, neededActions, mistakes };
}

export class SensorsGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
    this.disabled = new Set();
    this.removed = new Map();
    this.checked = null;
  }

  load(i) {
    this.li = i;
    this.lv = SENSOR_LEVELS[i];
    this.disabled = new Set();
    this.removed = new Map();
    this.checked = null;
    this.render();
  }

  render() {
    const lv = this.lv;
    const title = isEn() ? lv.titleEn : lv.title;
    const story = isEn() ? lv.storyEn : lv.story;
    this.host.updateHeader(this.li, SENSOR_LEVELS.length, title);

    const cardsHTML = lv.channels.map((ch) => {
      const off = this.disabled.has(ch.id);
      const cname = isEn() ? ch.nameEn : ch.name;
      return `<div class="sn-card${off ? ' off' : ''}" data-ch="${ch.id}">` +
        `<div class="sn-ch-head"><b>${cname} (${ch.unit})</b>` +
        `<button class="btn sn-toggle${off ? ' off' : ''}" data-tog="${ch.id}">${off ? tr('Disattivato', 'Disabled') : tr('Attivo', 'Active')}</button></div>` +
        `<canvas class="sn-can" data-scan="${ch.id}"></canvas>` +
      '</div>';
    }).join('');

    let resHTML = story;
    if (this.checked) {
      const c = this.checked;
      const st = [0, 1, 2].map((k) => `<span class="o-star${k < c.stars ? ' on' : ''}"></span>`).join('');
      const coinSpan = c.earned > 0 ? `<span class="o-coins">+${c.earned} ${spriteImgHTML('u_coin', 16, 16)}</span>` : '';
      const msg = c.pass
        ? tr('Dati puliti al 100%! L\'IA ora si fida di questi sensori.', 'Data 100% clean! The AI can trust these sensors now.')
        : c.mistakes > 0
          ? tr(`Hai rimosso o spento ${c.mistakes} dato/sensore sano: controlla bene!`, `You disabled or removed ${c.mistakes} healthy item(s): double-check!`)
          : tr(`Trovati ${c.goodActions}/${c.neededActions} problemi: controlla picchi, linee piatte o rumore!`, `Found ${c.goodActions}/${c.neededActions} issues: check spikes, flatlines, or random noise!`);
      resHTML = `<div class="o-res-top"><span class="o-stars">${st}</span><span>${msg}</span>${coinSpan}</div>`;
    }

    const last = this.li === SENSOR_LEVELS.length - 1;
    const canNext = !last && this.host.isLevelOpen('sensors', this.li + 1);

    this.mount.innerHTML =
      `<div class="sn-grid">${cardsHTML}</div>` +
      '<div class="s-bottom">' +
        `<div class="o-result">${resHTML}</div>` +
        '<div class="s-actions">' +
          `<button class="btn olive big" id="sn-check">${tr('Convalida dati', 'Validate data')}</button>` +
          `<button class="btn primary big${canNext ? ' ready' : ''}" id="sn-next" ${canNext ? '' : 'disabled'}>${tr('Avanti', 'Next')}</button>` +
        '</div>' +
      '</div>';

    this.mount.querySelectorAll('[data-tog]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.tog;
        if (this.disabled.has(id)) this.disabled.delete(id);
        else this.disabled.add(id);
        this.checked = null;
        this.render();
      });
    });

    for (const can of this.mount.querySelectorAll('canvas[data-scan]')) {
      const ch = lv.channels.find((x) => x.id === can.dataset.scan);
      if (!ch) continue;
      this.drawChannel(can, ch);
      can.addEventListener('pointerdown', (e) => {
        if (this.disabled.has(ch.id)) return;
        const r = can.getBoundingClientRect();
        const fx = (e.clientX - r.left) / Math.max(1, r.width);
        const idx = Math.max(0, Math.min(ch.vals.length - 1, Math.round((fx - 0.14) / 0.78 * (ch.vals.length - 1))));
        if (!this.removed.has(ch.id)) this.removed.set(ch.id, new Set());
        const set = this.removed.get(ch.id);
        if (set.has(idx)) set.delete(idx);
        else set.add(idx);
        this.checked = null;
        this.drawChannel(can, ch);
      });
    }

    this.mount.querySelector('#sn-check').addEventListener('click', () => {
      const ev = evaluateSensors(lv, this.disabled, this.removed);
      let earned = 0;
      if (ev.pass) earned = this.host.recordPass('sensors', lv.id, ev.stars, 7);
      this.checked = { ...ev, earned };
      this.render();
    });
    this.mount.querySelector('#sn-next').addEventListener('click', () => {
      if (this.li + 1 < SENSOR_LEVELS.length) this.host.load(this.li + 1);
    });
  }

  drawChannel(canvas, ch) {
    const { ctx, W: w, H: h } = fitPixelCanvas(canvas);
    const off = this.disabled.has(ch.id);
    const rem = this.removed.get(ch.id) || new Set();

    ctx.fillStyle = off ? '#e2e6e8' : '#fbf7ef';
    ctx.fillRect(0, 0, w, h);

    const padL = 28, padR = 10, padT = 10, padB = 12;
    const pw = w - padL - padR, ph = h - padT - padB;
    const minV = Math.min(...ch.vals);
    const maxV = Math.max(...ch.vals);
    const span = maxV === minV ? 10 : (maxV - minV) * 1.15;
    const lo = maxV === minV ? minV - 5 : minV - span * 0.08;
    const xOf = (i) => padL + (i / (ch.vals.length - 1)) * pw;
    const yOf = (v) => padT + ph * (1 - (v - lo) / span);

    // Axis bounds
    ctx.fillStyle = '#6b7980'; ctx.font = '700 8px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(String(Math.round(maxV)), padL - 3, padT + 6);
    ctx.fillText(String(Math.round(minV)), padL - 3, padT + ph + 2);

    // Connect active points
    ctx.strokeStyle = off ? '#9aa6ad' : '#3e6d7d'; ctx.lineWidth = 2;
    ctx.beginPath();
    let started = false;
    ch.vals.forEach((v, i) => {
      if (rem.has(i)) return;
      const x = xOf(i), y = yOf(v);
      if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Points
    ch.vals.forEach((v, i) => {
      const x = xOf(i), y = yOf(v);
      const isRem = rem.has(i);
      ctx.beginPath(); ctx.arc(x, y, isRem ? 4.5 : 4, 0, Math.PI * 2);
      ctx.fillStyle = isRem ? '#c93f32' : off ? '#9aa6ad' : '#22313a';
      ctx.fill();
      if (!isRem && !off) {
        ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#f5ca63'; ctx.fill();
      }
      if (isRem) {
        ctx.strokeStyle = '#fbf7ef'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x - 2.5, y - 2.5); ctx.lineTo(x + 2.5, y + 2.5);
        ctx.moveTo(x + 2.5, y - 2.5); ctx.lineTo(x - 2.5, y + 2.5); ctx.stroke();
      }
    });
  }
}
