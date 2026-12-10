// Station 5 · Tab 2: Loss Choice — Illustrated Animated Farming Dioramas (12 levels).
// For each real-world farm story, the player sees a rich hero-scale animated pixel-art diorama
// and chooses WHICH of the two mistakes should carry the heavier loss penalty (-9..-15 vs -1..-2).
// Clicking either button swaps the heavy & light loss badges; tapping Test AI plays a multi-beat
// 2-second pixel-art animation showing the consequence of that loss weighting! No emoji.
import { blit, size, has, onSpritesReady, spriteImgHTML } from '../weighing/sprites.js';
import { drawDetailedWolf, drawDetailedSheep } from './art.js';
import { tr, isEn } from '../i18n.js';

export function stakesHelpHTML() {
  return tr(
    '<h2>Rischi e scelte · Quale errore pesa di più?</h2>' +
    '<p>Nella vita reale <b>non tutti gli errori costano uguale</b>! Ogni giro propone <b>4 scenari mescolati</b> della fattoria.</p>' +
    '<p>Tocca uno dei due pulsanti in basso per assegnare la <b>penalità più pesante</b> all\'errore più grave, poi premi <b>Metti alla prova</b> per vedere l\'animazione! Fai <b>4 su 4</b> per passare al giro successivo e sbloccare il <b>Robot pastore</b>.</p>',
    '<h2>Stakes & Loss · Which Mistake Hurts More?</h2>' +
    '<p>In real life, <b>not all mistakes cost the same</b>! Each round draws <b>4 randomized farm scenarios</b>.</p>' +
    '<p>Tap one of the two buttons below to assign the <b>heavier loss penalty</b> to the worse mistake, then hit <b>Test AI</b> to watch what happens! Score <b>4/4</b> to unlock the next round and reach the <b>Sheepdog Robot</b>.</p>',
  );
}

export const STAKES_LEVELS = [
  {
    id: 'st_lupo', scene: 'wolf', heavy: -12, light: -1, answer: 'B',
    title: 'Allarme lupi', titleEn: 'Wolf Trail-Cam',
    story: 'La fototrappola sorveglia l\'ovile di notte. Meglio punire di più un falso allarme o un lupo non visto?',
    storyEn: 'The trail-cam guards the sheep pen at night. Which mistake should carry the heavier loss?',
    optA: 'Falso allarme', optAEn: 'False alarm',
    optB: 'Lupo non visto', optBEn: 'Missed wolf',
    good: 'La telecamera suona subito: il contadino accende la lanterna e il lupo scappa!',
    goodEn: 'Camera flashes early: the farmer shines a lantern and the wolf runs away!',
    bad: 'La telecamera tace per evitare falsi allarmi… e il lupo entra nel recinto!',
    badEn: 'Camera stayed quiet to avoid false alarms… and the wolf snuck into the pen!',
  },
  {
    id: 'st_fragole', scene: 'crates', heavy: -10, light: -2, answer: 'B',
    title: 'Cassette per le fragole', titleEn: 'Strawberry Crates',
    story: 'Domani raccogli fragole fragilissime! Qualche cassetta vuota in più costa poco, ma se mancano cassette le fragole marciscono al sole.',
    storyEn: 'Tomorrow you pick delicate strawberries! Spare empty crates are cheap, but running short spoils ripe fruit in the sun.',
    optA: 'Troppe cassette', optAEn: 'Too many crates',
    optB: 'Poche cassette', optBEn: 'Not enough crates',
    good: 'Avanzano 2 cassette vuote, ma tutte le fragole sono fresche e al sicuro!',
    goodEn: 'Two spare crates left over, and every single strawberry is packed fresh!',
    bad: 'L\'IA ordina al risparmio: finiscono le cassette e le fragole si guastano al sole!',
    badEn: 'AI under-ordered crates: you ran out and ripe strawberries spoiled in the sun!',
  },
  {
    id: 'st_tempesta', scene: 'storm', heavy: -10, light: -2, answer: 'B',
    title: 'Temporale e batteria', titleEn: 'Storm & Farm Battery',
    story: 'Le nuvole si avvicinano alla serra. Comprare energia in anticipo costa poco, ma restare a batteria scarica durante il temporale blocca tutto!',
    storyEn: 'Storm clouds are rolling in! Buying extra charge early costs little, but running out of battery during the storm shuts down the farm!',
    optA: 'Caricare troppo', optAEn: 'Over-charging early',
    optB: 'Restare scarichi', optBEn: 'Running out of power',
    good: 'Batteria carica al 100%: arriva il temporale ma luci e pompe restano accese!',
    goodEn: 'Battery topped up: the storm hits, and every barn light and pump stays on!',
    bad: 'L\'IA risparmia corrente… arriva il fulmine e la batteria si spegne a metà notte!',
    badEn: 'AI skimped on charging… lightning strikes and the battery dies mid-storm!',
  },
  {
    id: 'st_spam', scene: 'mail', heavy: -10, light: -1, answer: 'A',
    title: 'Email del veterinario', titleEn: 'Vet Email Filter',
    story: 'L\'IA filtra la posta della fattoria. Far passare una pubblicità di trattori dà poco fastidio, ma buttare un\'email urgente del veterinario è grave!',
    storyEn: 'An AI filters farm emails. Letting tractor spam through is a mild annoyance, but trashing an urgent vet email is serious!',
    optA: 'Cancellare email vera', optAEn: 'Deleting real vet mail',
    optB: 'Lasciar passare spam', optBEn: 'Letting spam through',
    good: 'L\'email del veterinario arriva subito in cima; solo una pubblicità da chiudere!',
    goodEn: 'The urgent vet email lands safely in your inbox; just one ad to dismiss!',
    bad: 'Filtro troppo severo: l\'email del veterinario finisce dritta nel cestino!',
    badEn: 'Over-strict filter: the urgent vet email flew straight into the trash!',
  },
  {
    id: 'st_ponte', scene: 'bridge', heavy: -14, light: -2, answer: 'A',
    title: 'Il ponte del fieno', titleEn: 'Old Hay-Truck Bridge',
    story: 'L\'IA stima quanto fieno regge il vecchio ponte di legno. Fare un giro in più costa tempo, ma sovrastimare il peso fa crollare il ponte!',
    storyEn: 'AI estimates how much hay the old wooden bridge can hold. Under-loading means one extra trip, but over-estimating collapses the bridge!',
    optA: 'Sovrastimare il peso', optAEn: 'Over-estimating limit',
    optB: 'Caricare troppo poco', optBEn: 'Under-loading truck',
    good: 'Carico prudente: il trattore attraversa il ponte sano e salvo!',
    goodEn: 'Safe cautious load: the hay truck rolls smoothly across the wooden bridge!',
    bad: 'L\'IA stima troppo peso: le assi scricchiolano e il ponte cede sotto il carro!',
    badEn: 'AI over-estimated capacity: the planks crack under the overloaded truck!',
  },
  {
    id: 'st_funghi', scene: 'mushroom', heavy: -15, light: -1, answer: 'B',
    title: 'Scanner funghi', titleEn: 'Mushroom Scanner',
    story: 'Lo scanner controlla i funghi per la sagra. Scartare un porcino buono è un piccolo peccato, ma lasciar passare un fungo velenoso è pericolosissimo!',
    storyEn: 'The scanner checks mushrooms for the village feast. Tossing one good mushroom is minor, but missing a poisonous one is dangerous!',
    optA: 'Scartare fungo buono', optAEn: 'Tossing edible one',
    optB: 'Far passare veleno', optBEn: 'Missing poison one',
    good: 'Ogni fungo sospetto viene scartato: la zuppa della sagra è sicura e deliziosa!',
    goodEn: 'Suspicious mushrooms tossed out: the village feast soup is 100% safe!',
    bad: 'Lo scanner rischia troppo: un fungo velenoso finisce nel cesto della cucina!',
    badEn: 'Scanner took a risk: a poisonous toadstool slipped into the feast basket!',
  },
  {
    id: 'st_drone', scene: 'drone', heavy: -9, light: -2, answer: 'A',
    title: 'Drone spray prezioso', titleEn: 'Pricey Bio-Spray Drone',
    story: 'Il drone spruzza un siero bio costosissimo sulle erbacce. Spruzzare per errore piante sane spreca un tesoro; saltare un\'erbaccia si sistema domani.',
    storyEn: 'The drone sprays super-expensive organic serum on weeds. Spraying healthy crops wastes a fortune; skipping a small weed can wait.',
    optA: 'Spruzzare piante sane', optAEn: 'Spraying healthy crops',
    optB: 'Saltare un\'erbaccia', optBEn: 'Skipping a weed',
    good: 'Il drone spruzza solo quando è sicuro: zero sprechi di siero bio!',
    goodEn: 'The drone only sprays when certain: zero wasted organic serum!',
    bad: 'Il drone spruzza ovunque a caso: flacone vuoto sulle piante sane!',
    badEn: 'The drone sprayed everywhere recklessly: expensive tank emptied on healthy leaves!',
  },
  {
    id: 'st_camion', scene: 'truck', heavy: -10, light: -2, answer: 'B',
    title: 'Partenza per il mercato', titleEn: 'Market Truck Departure',
    story: 'L\'IA stima il tempo di viaggio per il mercato del mattino. Arrivare 10 minuti prima fa bere un caffè; arrivare tardi fa perdere il banco!',
    storyEn: 'AI predicts travel time to the morning market. Arriving 10 min early means a calm coffee; arriving late loses your market stall!',
    optA: 'Partire troppo presto', optAEn: 'Leaving too early',
    optB: 'Arrivare in ritardo', optBEn: 'Arriving too late',
    good: 'Partenza con margine: il camion arriva in anticipo e apre il banco migliore!',
    goodEn: 'Left with buffer time: the truck arrives early and claims the best stall!',
    bad: 'Stima troppo ottimista: traffico in salita e il mercato ha già chiuso i cancelli!',
    badEn: 'Over-optimistic estimate: hill traffic hits and the market gates are closed!',
  },
  {
    id: 'st_pollaio', scene: 'coop', heavy: -12, light: -2, answer: 'B',
    title: 'Porta del pollaio', titleEn: 'Smart Coop Door',
    story: 'La porta automatica chiude il pollaio al tramonto. Chiudere un po\' presto interrompe una beccata, ma chiudere tardi lascia entrare la volpe!',
    storyEn: 'The auto-door closes the chicken coop at dusk. Closing a bit early ends pecking early, but closing late lets the fox sneak in!',
    optA: 'Chiudere troppo presto', optAEn: 'Closing too early',
    optB: 'Chiudere troppo tardi', optBEn: 'Closing too late',
    good: 'Porta chiusa in tempo: galline al caldo e la volpe resta fuori!',
    goodEn: 'Door shut in time: hens tucked safely inside while the fox prowls outside!',
    bad: 'Porta aperta troppo a lungo: la volpe fa visita al pollaio nel buio!',
    badEn: 'Door stayed open too long: the sneaky fox wandered right up to the coop!',
  },
  {
    id: 'st_latte', scene: 'milk', heavy: -9, light: -2, answer: 'A',
    title: 'Spesa latte al caseificio', titleEn: 'Daily Fresh Milk Order',
    story: 'Il latte crudo scade subito! Se ne avanza troppo va buttato via (spreco enorme); se finisce un po\' prima, i clienti tornano domani.',
    storyEn: 'Fresh raw milk spoils fast! Ordering too much wastes whole jugs down the drain; selling out slightly early just means returning tomorrow.',
    optA: 'Ordinare troppo latte', optAEn: 'Ordering too much',
    optB: 'Finire leggermente prima', optBEn: 'Selling out early',
    good: 'Quantità azzeccata: scaffale venduto tutto, zero litri di latte sprecati!',
    goodEn: 'Smart modest order: every bottle sold, zero spoiled milk wasted!',
    bad: 'Troppi bidoni rimasti invenduti: a fine giornata il latte va buttato!',
    badEn: 'Way too many jugs left over: fresh milk spoiled at closing time!',
  },
  {
    id: 'st_febbre', scene: 'calf', heavy: -12, light: -2, answer: 'B',
    title: 'Collare febbre vitelli', titleEn: 'Calf Fever Collar',
    story: 'Il collare controlla la temperatura dei vitelli. Un controllo in più dal veterinario dura 2 minuti, ma ignorare una febbre vera fa ammalare la stalla!',
    storyEn: 'The smart collar tracks calf temperature. An extra vet check takes 2 minutes, but missing a real fever risks the whole barn!',
    optA: 'Controllo extra', optAEn: 'Extra vet check',
    optB: 'Ignorare febbre vera', optBEn: 'Missing real fever',
    good: 'Allarme rapido: il veterinario cura subito il vitellino che torna a saltellare!',
    goodEn: 'Early alert: the vet treats the little calf right away and it bounces back!',
    bad: 'Soglia troppo alta: la febbre passa inosservata e il vitellino resta a terra!',
    badEn: 'Too slow to alert: the real fever went unnoticed in the barn!',
  },
  {
    id: 'st_uova', scene: 'eggs', heavy: -11, light: -2, answer: 'A',
    title: 'Incubatrice delle uova', titleEn: 'Egg Incubator Heat',
    story: 'La lampada scalda le uova di gallina. Un grado in meno rallenta la schiusa, ma surriscaldare le uova le rovina per sempre!',
    storyEn: 'The heat lamp warms hatching eggs. Slightly cool slows hatching slightly, but overheating the eggs ruins them permanently!',
    optA: 'Surriscaldare le uova', optAEn: 'Overheating eggs',
    optB: 'Tenere 1°C più fresco', optBEn: '1°C cooler air',
    good: 'Calore delicato e sicuro: le uova si schiudono e nascono i pulcini!',
    goodEn: 'Gentle safe warmth: the eggs hatch into cheerful little chicks!',
    bad: 'Lampada troppo forte: il calore eccessivo rovina la covata!',
    badEn: 'Lamp ran way too hot: overheating ruined the clutch of eggs!',
  },
];

export const STAKES_ROUNDS = [
  { id: 'sr_1', count: 4, title: 'Giro 1 · Scelte in fattoria', titleEn: 'Round 1 · Farm Stakes' },
  { id: 'sr_2', count: 4, title: 'Giro 2 · Rischi reali', titleEn: 'Round 2 · Real Risks' },
  { id: 'sr_3', count: 4, title: 'Giro 3 · Sfida finale', titleEn: 'Round 3 · Final Stakes' },
];

export function drawStakesRound(roundIdx, seed = 1, deckOrder = null) {
  let order = deckOrder;
  if (!order || order.length !== STAKES_LEVELS.length) {
    order = STAKES_LEVELS.map((_, i) => i);
    let s = ((seed >>> 0) || 1);
    const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
  }
  const start = (roundIdx % STAKES_ROUNDS.length) * 4;
  return order.slice(start, start + 4).map((idx) => STAKES_LEVELS[idx]);
}

export function evaluateStakes(lv, choice) {
  const pass = choice === lv.answer;
  const stars = pass ? 3 : 0;
  return { choice, pass, stars, expected: lv.answer };
}

// ------------------------------------------------------------------ Hero-Scale Pixel-Art Diorama Primitives
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeOut = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;
const easeInOut = (t) => { const x = clamp(t, 0, 1); return x < 0.5 ? 2 * x * x : 1 - ((-2 * x + 2) ** 2) / 2; };

function r(ctx, x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function outlineBox(ctx, x, y, w, h, fill, edge = '#22313a', hi = null) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  ctx.fillStyle = edge; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill; ctx.fillRect(x + 1, y + 1, Math.max(0, w - 2), Math.max(0, h - 2));
  if (hi && h > 3) { ctx.fillStyle = hi; ctx.fillRect(x + 1, y + 1, Math.max(0, w - 2), 1); }
}

function blitAt(ctx, name, cx, bottomY, flip = false, scale = 1) {
  if (!has(name)) return false;
  const [sw, sh] = size(name);
  blit(ctx, name, Math.round(cx - (sw * scale) / 2), Math.round(bottomY - sh * scale), flip, scale);
  return true;
}

const FONT35 = {
  A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6],
  E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4], G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5],
  I: [7, 2, 2, 2, 7], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7], M: [5, 7, 5, 5, 5],
  N: [6, 5, 5, 5, 5], O: [2, 5, 5, 5, 2], P: [6, 5, 6, 4, 4], R: [6, 5, 6, 5, 5],
  S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2],
  X: [5, 5, 2, 5, 5], Z: [7, 1, 2, 4, 7], '0': [7, 5, 5, 5, 7], '1': [2, 6, 2, 2, 7],
  '2': [6, 1, 2, 4, 7], '3': [6, 1, 2, 1, 6], '4': [5, 5, 7, 1, 1], '5': [7, 4, 6, 1, 6],
  '6': [3, 4, 7, 5, 7], '7': [7, 1, 2, 2, 2], '8': [7, 5, 7, 5, 7], '9': [7, 5, 7, 1, 6],
  '!': [2, 2, 2, 0, 2], '?': [6, 1, 2, 0, 2], '%': [5, 1, 2, 4, 5], ' ': [0, 0, 0, 0, 0],
};

function drawPxText(ctx, text, cx, topY, col = '#ffffff', shadow = null) {
  const s = text.toUpperCase();
  const tw = s.length * 4 - 1;
  let x0 = Math.round(cx - tw / 2);
  const y0 = Math.round(topY);
  for (let i = 0; i < s.length; i++) {
    const g = FONT35[s[i]] || FONT35[' '];
    for (let row = 0; row < 5; row++) {
      for (let bit = 0; bit < 3; bit++) {
        if ((g[row] >> (2 - bit)) & 1) {
          if (shadow) { ctx.fillStyle = shadow; ctx.fillRect(x0 + bit + 1, y0 + row + 1, 1, 1); }
          ctx.fillStyle = col; ctx.fillRect(x0 + bit, y0 + row, 1, 1);
        }
      }
    }
    x0 += 4;
  }
}

function drawSky(ctx, w, gy, mode, idleT, flash = 0) {
  const palettes = {
    day: ['#589fd1', '#77bae0', '#9cd4ee', '#c7e9f6'],
    dawn: ['#566a9c', '#987a9c', '#df9b7a', '#f9d498'],
    dusk: ['#24284f', '#483b6e', '#8c526c', '#db8a60'],
    night: ['#131d33', '#1b2b47', '#243a5c', '#304b6e'],
    storm: ['#283440', '#374654', '#495a69', '#5e7180'],
    hot: ['#569ed1', '#88c5e0', '#d1e5c8', '#f7e6ad'],
  };
  const bands = palettes[mode] || palettes.day;
  const bh = Math.ceil(gy / bands.length);
  for (let i = 0; i < bands.length; i++) r(ctx, 0, i * bh, w, bh + 1, bands[i]);

  if (flash > 0.05) {
    ctx.fillStyle = `rgba(255, 252, 224, ${Math.min(0.68, flash * 0.68)})`;
    ctx.fillRect(0, 0, w, gy);
  }

  if (mode === 'night' || mode === 'dusk') {
    const stars = [[14, 8], [34, 15], [62, 7], [88, 17], [116, 9], [142, 14], [166, 8], [48, 24], [104, 21], [130, 6]];
    for (let i = 0; i < stars.length; i++) {
      const [sx, sy] = stars[i];
      if (sx >= w - 18) continue;
      const tw = Math.sin(idleT * 3.2 + i * 1.7);
      r(ctx, sx, sy, 1, 1, tw > 0.35 ? '#fff8cc' : tw > -0.3 ? '#b8cce0' : '#637a99');
      if (tw > 0.78 && i % 2 === 0) {
        r(ctx, sx - 1, sy, 3, 1, '#fff8cc');
        r(ctx, sx, sy - 1, 1, 3, '#fff8cc');
      }
    }
    const mx = w - 24, my = 8;
    r(ctx, mx, my + 2, 11, 7, '#f8e9a8');
    r(ctx, mx + 2, my, 7, 11, '#f8e9a8');
    r(ctx, mx + 1, my + 1, 9, 9, '#fff5c8');
    r(ctx, mx + 5, my + 1, 7, 8, bands[0]);
    r(ctx, mx + 6, my, 6, 9, bands[0]);
  } else if (mode === 'day' || mode === 'dawn' || mode === 'hot') {
    const sx = mode === 'dawn' ? w - 26 : w - 20;
    const sy = mode === 'dawn' ? gy - 26 : 12;
    const pulse = Math.sin(idleT * 3) > 0 ? 1 : 0;
    const rad = mode === 'hot' ? 8 : 6;
    r(ctx, sx - rad - 1, sy - rad + 1, (rad + 1) * 2, (rad - 1) * 2, mode === 'hot' ? '#f7ad3e' : '#f5ca63');
    r(ctx, sx - rad + 1, sy - rad - 1, (rad - 1) * 2, (rad + 1) * 2, mode === 'hot' ? '#f7ad3e' : '#f5ca63');
    r(ctx, sx - rad + 1, sy - rad + 1, (rad - 1) * 2, (rad - 1) * 2, '#fff2b0');
    const rc = mode === 'hot' ? '#ffe078' : '#fbe3a0';
    const d = rad + 3 + pulse;
    r(ctx, sx - d, sy, 2, 1, rc); r(ctx, sx + d - 1, sy, 2, 1, rc);
    r(ctx, sx, sy - d, 1, 2, rc); r(ctx, sx, sy + d - 1, 1, 2, rc);
  }

  if (mode !== 'storm') {
    const cloudCol = mode === 'night' ? '#365070' : mode === 'dusk' ? '#c27b6d' : '#fbf7ef';
    const cloudSh = mode === 'night' ? '#273c57' : mode === 'dusk' ? '#8c536d' : '#d8e6ee';
    for (let i = 0; i < 3; i++) {
      const cw = 26 + (i % 2) * 10;
      const cx = Math.floor(((idleT * (4 + i * 1.4) + i * 74) % (w + 54)) - 30);
      const cy = 9 + i * 9;
      r(ctx, cx + 4, cy, cw - 8, 5, cloudCol);
      r(ctx, cx, cy + 3, cw, 5, cloudCol);
      r(ctx, cx + 8, cy - 3, cw - 16, 4, cloudCol);
      r(ctx, cx + 1, cy + 7, cw - 2, 2, cloudSh);
    }
  }
}

function drawAlps(ctx, w, gy, mode = 'day') {
  const night = mode === 'night' || mode === 'dusk';
  const storm = mode === 'storm';
  const mtnCol = night ? '#273852' : storm ? '#435563' : '#7395ab';
  const mtnSh = night ? '#1d2b40' : storm ? '#34434f' : '#5e7f94';
  const snowCol = night ? '#8ea5bd' : storm ? '#9fb0ba' : '#f2f7fa';
  const hillFar = night ? '#284738' : storm ? '#3e6342' : '#5b9c57';
  const hillNear = night ? '#31593c' : storm ? '#4a7547' : '#70b35c';

  const peaks = [[0.14, 34], [0.40, 44], [0.68, 36], [0.92, 38]];
  for (const [fx, ph] of peaks) {
    const px = Math.round(w * fx);
    for (let y = 0; y < ph; y++) {
      const span = Math.round(y * 1.15);
      const col = y < ph * 0.34 ? snowCol : mtnCol;
      r(ctx, px - span, gy - ph + y - 6, span * 2 + 1, 1, col);
      if (y >= ph * 0.34) r(ctx, px + 1, gy - ph + y - 6, span, 1, mtnSh);
    }
  }
  for (let x = 0; x < w; x += 2) {
    const h1 = Math.round(15 + Math.sin(x * 0.036 + 0.6) * 6 + Math.cos(x * 0.02) * 3);
    r(ctx, x, gy - h1, 2, h1, hillFar);
    const h2 = Math.round(8 + Math.sin(x * 0.055 + 2.4) * 3);
    r(ctx, x, gy - h2, 2, h2, hillNear);
  }
}

function drawMeadow(ctx, w, h, gy, mode = 'day') {
  const night = mode === 'night' || mode === 'dusk';
  const storm = mode === 'storm';
  const top = night ? '#284d32' : storm ? '#3d693c' : '#559645';
  const base = night ? '#325c3b' : storm ? '#497a46' : '#68aa50';
  const deep = night ? '#22422a' : storm ? '#385e36' : '#508a3d';
  r(ctx, 0, gy, w, h - gy, base);
  r(ctx, 0, gy, w, 2, top);
  r(ctx, 0, gy + 2, w, 1, night ? '#44754d' : '#85c468');
  for (let x = 5; x < w - 5; x += 15) {
    const fy = gy + 4 + ((x * 7) % Math.max(5, h - gy - 8));
    r(ctx, x, fy, 2, 1, deep);
    r(ctx, x + 1, fy - 1, 1, 1, deep);
    if (!night && x % 3 === 0) r(ctx, x + 6, fy - 1, 2, 2, x % 2 === 0 ? '#fbe3a0' : '#ffffff');
  }
}

function drawFence(ctx, x0, x1, gy) {
  r(ctx, x0, gy - 11, x1 - x0, 2, '#5c3c24');
  r(ctx, x0, gy - 10, x1 - x0, 1, '#a9825c');
  r(ctx, x0, gy - 6, x1 - x0, 2, '#5c3c24');
  r(ctx, x0, gy - 5, x1 - x0, 1, '#a9825c');
  for (let x = x0; x <= x1; x += 13) {
    outlineBox(ctx, x - 2, gy - 14, 4, 15, '#9e754f', '#3f2a1e', '#c9a074');
  }
}

function drawBarn(ctx, x, gy, lit = true, night = false, idleT = 0) {
  const bw = 46, bh = 32;
  outlineBox(ctx, x, gy - 5, bw, 6, '#7a878f', '#22313a', '#a3b0b8');
  outlineBox(ctx, x + 1, gy - bh, bw - 2, bh - 4, night ? '#7a3126' : '#ad4434', '#22313a');
  ctx.fillStyle = night ? '#5e241b' : '#873326';
  for (let px = x + 6; px < x + bw - 4; px += 5) ctx.fillRect(px, gy - bh + 2, 1, bh - 7);
  // Chimney + animated smoke
  outlineBox(ctx, x + bw - 13, gy - bh - 16, 7, 11, '#7d4a3c', '#22313a', '#a86958');
  if (lit) {
    for (let i = 0; i < 3; i++) {
      const p = (idleT * 0.7 + i * 0.33) % 1;
      const sx = x + bw - 10 + Math.sin(p * 5 + i) * 3 + p * 6;
      const sy = gy - bh - 18 - p * 14;
      const sr = 2 + Math.floor(p * 3);
      ctx.fillStyle = `rgba(238, 244, 248, ${(1 - p) * 0.7})`;
      ctx.fillRect(Math.round(sx), Math.round(sy), sr, sr);
    }
  }
  for (let row = 0; row < 15; row++) {
    const inset = Math.round(row * 1.38);
    const rw = bw + 6 - inset * 2;
    if (rw <= 2) break;
    const ry = gy - bh - row;
    r(ctx, x - 3 + inset, ry, rw, 1, row % 3 === 0 ? '#3f281b' : '#5e3c27');
    r(ctx, x - 3 + inset, ry, 2, 1, '#22313a');
    r(ctx, x - 3 + inset + rw - 2, ry, 2, 1, '#22313a');
  }
  outlineBox(ctx, x + bw / 2 - 5, gy - bh - 7, 10, 8, lit ? '#f8d675' : '#26323d', '#22313a');
  const dx = x + 14, dy = gy - 20;
  outlineBox(ctx, dx, dy, 18, 19, '#734a28', '#22313a', '#9c6b43');
  r(ctx, dx + 8, dy + 1, 2, 17, '#3f281b');
  r(ctx, dx + 1, dy + 1, 16, 1, '#fbf7ef');
  r(ctx, dx + 1, dy + 17, 16, 1, '#fbf7ef');
  const winCol = lit ? '#fce07c' : '#24303b';
  const winGlow = lit ? '#fff5c2' : '#354554';
  for (const wx of [x + 3, x + bw - 12]) {
    outlineBox(ctx, wx, gy - 24, 9, 9, winCol, '#22313a');
    r(ctx, wx + 2, gy - 22, 2, 2, winGlow);
    r(ctx, wx + 4, gy - 23, 1, 7, '#5c3c24');
    r(ctx, wx + 1, gy - 20, 7, 1, '#5c3c24');
    if (lit && night) {
      ctx.fillStyle = 'rgba(252, 224, 124, 0.18)';
      ctx.fillRect(wx - 2, gy - 26, 13, 13);
    }
  }
}

function drawBubble(ctx, cx, cy, kind, idleT = 0) {
  const bob = Math.round(Math.sin(idleT * 6) * 1);
  const bx = Math.round(cx - 7), by = Math.round(cy - 12 + bob);
  r(ctx, bx + 1, by, 12, 12, '#22313a');
  r(ctx, bx, by + 1, 14, 10, '#22313a');
  r(ctx, bx + 1, by + 1, 12, 10, '#fbf7ef');
  r(ctx, bx + 5, by + 12, 4, 2, '#22313a');
  r(ctx, bx + 6, by + 11, 2, 2, '#fbf7ef');
  if (kind === '!') {
    r(ctx, bx + 6, by + 2, 2, 5, '#d93d2b');
    r(ctx, bx + 6, by + 8, 2, 2, '#d93d2b');
  } else if (kind === '?') {
    drawPxText(ctx, '?', bx + 7, by + 3, '#3c6e8f');
  } else if (kind === 'heart') {
    if (!blitAt(ctx, 's_heart', bx + 7, by + 10, false, 1)) {
      r(ctx, bx + 4, by + 4, 2, 2, '#e04848'); r(ctx, bx + 8, by + 4, 2, 2, '#e04848');
      r(ctx, bx + 4, by + 5, 6, 3, '#e04848'); r(ctx, bx + 6, by + 8, 2, 1, '#e04848');
    }
  } else if (kind === 'check') {
    r(ctx, bx + 3, by + 6, 2, 2, '#3d994c');
    r(ctx, bx + 5, by + 7, 2, 2, '#3d994c');
    r(ctx, bx + 7, by + 5, 2, 2, '#3d994c');
    r(ctx, bx + 9, by + 3, 2, 2, '#3d994c');
  } else if (kind === 'x') {
    for (let i = 0; i < 6; i++) {
      r(ctx, bx + 4 + i, by + 3 + i, 1, 1, '#c93f32');
      r(ctx, bx + 9 - i, by + 3 + i, 1, 1, '#c93f32');
    }
  } else if (kind === 'zzz') {
    drawPxText(ctx, 'ZZ', bx + 7, by + 3, '#5c6e82');
  }
}

function drawSparkle(ctx, cx, cy, t, col = '#fff0a0') {
  if (Math.sin(t * 9) <= -0.2) return;
  const x = Math.round(cx), y = Math.round(cy);
  r(ctx, x - 2, y, 5, 1, col);
  r(ctx, x, y - 2, 1, 5, col);
  r(ctx, x, y, 1, 1, '#ffffff');
}

function drawDust(ctx, cx, cy, rSize, col = 'rgba(235, 224, 200, 0.8)') {
  ctx.fillStyle = col;
  const s = Math.max(2, Math.round(rSize));
  ctx.fillRect(Math.round(cx - s), Math.round(cy - s * 0.7), s * 2, Math.round(s * 1.4));
  ctx.fillRect(Math.round(cx - s * 0.6), Math.round(cy - s), Math.round(s * 1.2), s * 2);
}

function drawFox(ctx, cx, gy, dir = 'R', t = 0) {
  const f = dir === 'L' ? -1 : 1;
  const px = (x, y, w = 1, h = 1, col) => {
    ctx.fillStyle = col;
    const rx = f === 1 ? cx + x : cx - (x + w);
    ctx.fillRect(Math.round(rx), Math.round(gy + y), w, h);
  };
  const step = Math.round(Math.sin(t * 14));
  px(-12, -1, 22, 2, 'rgba(15, 22, 32, 0.35)');
  const ty = Math.round(Math.sin(t * 7));
  px(-16, -9 + ty, 8, 5, '#22313a');
  px(-15, -8 + ty, 6, 3, '#de6b28');
  px(-16, -8 + ty, 3, 3, '#fbf7ef');
  px(-9, -11, 16, 7, '#22313a');
  px(-8, -10, 14, 5, '#de6b28');
  px(-7, -10, 11, 2, '#f29046');
  px(-6, -6, 10, 1, '#fbf7ef');
  px(-7 + step, -5, 3, 5, '#22313a'); px(-2 - step, -5, 3, 5, '#22313a');
  px(2 + step, -5, 3, 5, '#22313a'); px(5 - step, -5, 3, 5, '#22313a');
  px(4, -15, 9, 7, '#22313a');
  px(5, -14, 7, 5, '#de6b28');
  px(10, -12, 5, 3, '#22313a');
  px(10, -11, 4, 2, '#de6b28');
  px(8, -10, 4, 2, '#fbf7ef');
  px(13, -11, 2, 1, '#141a1e');
  px(5, -18, 3, 4, '#22313a'); px(9, -18, 3, 4, '#22313a');
  px(6, -16, 1, 2, '#f29046'); px(10, -16, 1, 2, '#f29046');
  px(9, -13, 2, 1, '#f5ca63');
}

// Hero-sized adorable spotted calf with smart collar
function drawCalf(ctx, cx, gy, sick = false, happy = false, t = 0) {
  const hop = happy ? Math.abs(Math.round(Math.sin(t * 10) * 5)) : 0;
  const by = gy - hop + (sick ? 6 : 0);
  r(ctx, cx - 20, gy - 1, 40, 3, 'rgba(30, 22, 14, 0.25)');
  outlineBox(ctx, cx - 19, by - 24, 32, 17, '#8f5d36', '#22313a', '#b37a4c');
  r(ctx, cx - 14, by - 21, 10, 8, '#fbf7ef');
  r(ctx, cx - 1, by - 16, 8, 6, '#fbf7ef');
  r(ctx, cx - 23, by - 22, 5, 3, '#22313a');
  r(ctx, cx - 22, by - 21, 3, 2, '#fbf7ef');
  if (!sick) {
    for (const lx of [-16, -10, 2, 8]) outlineBox(ctx, cx + lx, by - 8, 5, 9, '#734828', '#22313a');
  } else {
    outlineBox(ctx, cx - 16, by - 8, 10, 5, '#734828', '#22313a');
    outlineBox(ctx, cx + 2, by - 8, 10, 5, '#734828', '#22313a');
  }
  const hy = sick ? by - 22 : by - 31;
  outlineBox(ctx, cx + 8, hy, 16, 14, '#8f5d36', '#22313a', '#b37a4c');
  outlineBox(ctx, cx + 4, hy + 1, 5, 5, '#734828', '#22313a');
  r(ctx, cx + 10, hy - 2, 2, 3, '#dfd2b8'); r(ctx, cx + 18, hy - 2, 2, 3, '#dfd2b8'); // tiny nub horns
  outlineBox(ctx, cx + 14, hy + 6, 10, 8, '#f5bca6', '#22313a');
  r(ctx, cx + 17, hy + 9, 1, 2, '#5c3c24'); r(ctx, cx + 21, hy + 9, 1, 2, '#5c3c24');
  if (sick) {
    r(ctx, cx + 13, hy + 4, 4, 1, '#22313a');
  } else {
    r(ctx, cx + 13, hy + 3, 3, 3, '#22313a');
    r(ctx, cx + 13, hy + 3, 1, 1, '#ffffff');
  }
  const alertLed = happy ? '#52c464' : (Math.floor(t * 8) % 2 === 0 ? '#ff4a38' : '#f5ca63');
  outlineBox(ctx, cx + 8, by - 20, 6, 12, '#36606a', '#22313a');
  r(ctx, cx + 10, by - 16, 3, 4, sick ? '#707e87' : alertLed);
}

// Bigger plump shaded pixel egg & adorable hopping fluffy chick
function drawEgg(ctx, cx, by, wobble = 0, scorched = false, cracked = false) {
  const x = Math.round(cx + wobble);
  const body = scorched ? '#784638' : '#fbf4e4';
  const hi = scorched ? '#9c5f4b' : '#ffffff';
  const sh = scorched ? '#522c22' : '#dfd2b8';
  r(ctx, x - 6, by - 16, 12, 13, '#22313a');
  r(ctx, x - 5, by - 19, 10, 17, '#22313a');
  r(ctx, x - 4, by - 21, 8, 20, '#22313a');
  r(ctx, x - 5, by - 15, 10, 11, body);
  r(ctx, x - 4, by - 18, 8, 15, body);
  r(ctx, x - 3, by - 20, 6, 17, body);
  r(ctx, x - 3, by - 17, 2, 6, hi);
  r(ctx, x + 2, by - 8, 3, 4, sh);
  if (cracked) {
    r(ctx, x - 4, by - 11, 2, 1, '#22313a');
    r(ctx, x - 2, by - 10, 3, 1, '#22313a');
    r(ctx, x + 1, by - 12, 3, 1, '#22313a');
  }
}

function drawChick(ctx, cx, by, t, seed = 0) {
  const hop = Math.max(0, Math.round(Math.sin(t * 10 + seed * 1.6) * 5));
  const y = by - hop;
  const flap = Math.sin(t * 16 + seed) > 0 ? -1 : 1;
  r(ctx, cx - 9, by - 5, 6, 5, '#22313a'); r(ctx, cx - 8, by - 4, 4, 3, '#fbf4e4');
  r(ctx, cx + 4, by - 5, 6, 5, '#22313a'); r(ctx, cx + 5, by - 4, 4, 3, '#fbf4e4');
  r(ctx, cx - 7, y - 15, 14, 11, '#22313a');
  r(ctx, cx - 5, y - 18, 10, 15, '#22313a');
  r(ctx, cx - 6, y - 14, 12, 9, '#f8d24c');
  r(ctx, cx - 4, y - 17, 8, 13, '#f8d24c');
  r(ctx, cx - 3, y - 15, 4, 4, '#fff2a8');
  r(ctx, cx - 8, y - 11 + flap, 3, 4, '#e0a928');
  r(ctx, cx + 5, y - 12, 4, 3, '#e06424');
  r(ctx, cx + 1, y - 13, 2, 2, '#22313a'); r(ctx, cx + 1, y - 13, 1, 1, '#ffffff');
  r(ctx, cx - 3, y - 3, 2, 3, '#e06424'); r(ctx, cx + 1, y - 3, 2, 3, '#e06424');
}

// ------------------------------------------------------------------ 12 Hand-Crafted Hero-Scale Animated Dioramas
function drawScene(ctx, w, h, lv, phase, choice, animT, idleT) {
  const ok = choice === lv.answer;
  const playing = phase !== 'idle';
  const k = playing ? clamp(animT, 0, 1) : 0;
  const gy = Math.round(h * 0.78);
  const sc = lv.scene;

  if (sc === 'wolf') {
    const flash = playing && ok && k > 0.12 && k < 0.75 && Math.floor(k * 16) % 2 === 0 ? 0.35 : 0;
    drawSky(ctx, w, gy, 'night', idleT, flash);
    drawAlps(ctx, w, gy, 'night');
    blitAt(ctx, 'fpine', 12, gy + 1, false, 1);
    blitAt(ctx, 'fpine', 28, gy + 2, false, 1);
    drawMeadow(ctx, w, h, gy, 'night');
    drawBarn(ctx, w - 49, gy + 1, true, true, idleT);
    drawFence(ctx, Math.round(w * 0.48), w - 47, gy + 1);

    // Gentle glowing fireflies in the night air
    for (let i = 0; i < 3; i++) {
      const fx = 42 + i * 32 + Math.round(Math.sin(idleT * 2 + i * 2) * 8);
      const fy = gy - 18 - Math.round(Math.cos(idleT * 2.5 + i) * 7);
      if (Math.sin(idleT * 5 + i * 2) > 0) r(ctx, fx, fy, 2, 2, '#f8e98a');
    }

    const panic = playing && !ok && k > 0.52;
    const s1x = Math.round(w * 0.58) + (panic ? Math.round(Math.sin(idleT * 28) * 3) : 0);
    const s2x = Math.round(w * 0.69) + (panic ? Math.round(Math.cos(idleT * 24) * 3) : 0);
    const sHop = panic ? Math.abs(Math.round(Math.sin(idleT * 18) * 4)) : (playing && ok && k > 0.65 ? Math.abs(Math.round(Math.sin(idleT * 8) * 2)) : 0);
    drawDetailedSheep(ctx, s1x, gy - sHop, 'light', 'L', 0.88, '#e05344');
    drawDetailedSheep(ctx, s2x, gy + 2 - (sHop ? 2 : 0), 'grey', 'L', 0.82);

    // Trail-cam wooden post + flashing strobe
    const camX = Math.round(w * 0.42);
    outlineBox(ctx, camX - 2, gy - 32, 4, 33, '#6b4f38', '#22313a');
    outlineBox(ctx, camX - 6, gy - 38, 12, 9, '#46545e', '#22313a', '#7c8c96');
    r(ctx, camX - 4, gy - 35, 4, 4, '#22313a'); r(ctx, camX - 3, gy - 34, 2, 2, '#62b0d4');
    const ledOn = (playing && ok && k > 0.1) ? (Math.floor(idleT * 12) % 2 === 0 ? '#ff4a38' : '#ffe066') : (playing && !ok ? '#3d4a52' : (Math.floor(idleT * 3) % 2 === 0 ? '#e04838' : '#5e2a24'));
    r(ctx, camX + 2, gy - 35, 2, 2, ledOn);

    if (playing && ok && k > 0.12) {
      ctx.fillStyle = 'rgba(255, 232, 130, 0.28)';
      ctx.beginPath(); ctx.moveTo(camX - 5, gy - 34); ctx.lineTo(6, gy + 4); ctx.lineTo(camX - 2, gy + 4); ctx.fill();
      if (k < 0.85) drawBubble(ctx, camX, gy - 41, '!', idleT);
      const fx = Math.round(w - 52 - easeOut(clamp((k - 0.18) / 0.5, 0, 1)) * (w * 0.20));
      const walking = k < 0.72 && Math.floor(idleT * 10) % 2 === 0;
      blitAt(ctx, walking ? 'man_walk1' : 'man_stand', fx, gy + 2, true, 1);
      r(ctx, fx - 10, gy - 14, 4, 6, '#22313a');
      r(ctx, fx - 9, gy - 13, 2, 4, '#ffe678');
      ctx.fillStyle = 'rgba(255, 230, 120, 0.24)';
      ctx.fillRect(fx - 16, gy - 20, 16, 16);
      if (k > 0.72) drawBubble(ctx, s1x, gy - 19, 'heart', idleT);
    } else if (playing && !ok && k > 0.1) {
      drawBubble(ctx, camX, gy - 41, 'zzz', idleT);
    }

    let wx = Math.round(w * 0.20 + Math.sin(idleT * 1.8) * 3);
    let wDir = 'R';
    let wy = gy + 2;
    if (playing && ok) {
      if (k < 0.24) wx = Math.round(w * 0.20 + (k / 0.24) * 16);
      else {
        const flee = easeOut((k - 0.24) / 0.76);
        wx = Math.round(w * 0.20 + 16 - flee * (w * 0.38));
        wDir = 'L';
        wy = gy + 2 - Math.abs(Math.round(Math.sin(flee * 18) * 4));
        if (k < 0.85) drawDust(ctx, wx + 14, gy + 2, 3);
      }
    } else if (playing && !ok) {
      const sneak = easeInOut(k);
      wx = Math.round(w * 0.20 + sneak * (w * 0.38));
      wy = gy + 2 - (k > 0.55 ? Math.abs(Math.round(Math.sin(k * 16) * 3)) : 0);
      if (k > 0.55) drawBubble(ctx, s1x, gy - 21, '!', idleT);
    }
    if (wx > -18) drawDetailedWolf(ctx, wx, wy, 'dark', wDir, 0.94);

  } else if (sc === 'crates') {
    const blazing = playing && !ok && k > 0.35;
    drawSky(ctx, w, gy, blazing ? 'hot' : 'day', idleT);
    drawAlps(ctx, w, gy, 'day');
    blitAt(ctx, 'ftree', 16, gy + 1, false, 1);
    drawMeadow(ctx, w, h, gy, 'day');

    // Raised wooden strawberry garden bed on left!
    const bedW = Math.round(w * 0.44);
    outlineBox(ctx, 6, gy + 2, bedW, 14, '#6b4a2e', '#3f281b', '#a87a45');
    r(ctx, 7, gy + 11, bedW - 2, 4, '#9c6e42'); // timber raised-bed front plank!
    for (let i = 0; i < 4; i++) {
      const bx = 10 + i * 20;
      const by = gy + 4;
      r(ctx, bx, by - 9, 16, 9, '#22313a');
      r(ctx, bx + 1, by - 8, 14, 7, '#3d8a40');
      r(ctx, bx + 3, by - 10, 10, 4, '#62bd57');
      r(ctx, bx + 6, by - 9, 2, 2, '#ffffff'); // cute white strawberry blossom
      const picked = playing && ok && k > 0.2 + i * 0.12;
      const wilted = playing && !ok && k > 0.55 && i >= 1;
      if (!picked) {
        const bc = wilted ? '#6e3a28' : '#e03c2c';
        const bh = wilted ? '#8c533c' : '#ff9482';
        for (const [ox, oy] of [[2, -5], [8, -4], [11, -7]]) {
          r(ctx, bx + ox, by + oy, 3, 3, bc);
          r(ctx, bx + ox, by + oy, 1, 1, bh);
        }
      }
    }

    // Packing shed awning on right!
    const px0 = Math.round(w * 0.62);
    r(ctx, px0 - 2, gy - 36, 3, 38, '#5c3c24'); r(ctx, w - 11, gy - 36, 3, 38, '#5c3c24');
    for (let i = 0; i < 8; i++) {
      r(ctx, px0 - 5 + i * 9, gy - 41, 9, 7, i % 2 === 0 ? '#cf4434' : '#fbf7ef');
    }
    r(ctx, px0 - 5, gy - 42, 72, 1, '#22313a'); r(ctx, px0 - 5, gy - 34, 72, 1, '#22313a');
    outlineBox(ctx, px0 - 3, gy + 1, 66, 5, '#8b6238', '#22313a', '#ba8c5a');

    // Farmer shuttling fresh strawberries!
    const fxBase = Math.round(w * 0.52);
    const fx = playing && ok ? Math.round(fxBase + Math.sin(k * Math.PI * 3) * 10) : fxBase;
    const fSprite = playing && ok && k < 0.85 ? (Math.floor(idleT * 10) % 2 === 0 ? 'woman_carry1' : 'woman_carry2') : 'woman_stand';
    blitAt(ctx, fSprite, fx, gy + 5, playing && !ok, 1.05);

    const targetCrates = playing ? (ok ? 5 : 2) : 3;
    for (let i = 0; i < targetCrates; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const cx = px0 + col * 20;
      const cy = gy + 1 - row * 12;
      if (playing && k <= i * 0.14) continue;
      const filled = playing && (i < 3);
      if (!blitAt(ctx, 'crate', cx + 9, cy, false, 1.3)) outlineBox(ctx, cx, cy - 12, 18, 12, '#b3824c', '#22313a');
      if (filled) {
        for (let b = 0; b < 5; b++) {
          r(ctx, cx + 3 + b * 3, cy - 13 - (b % 2), 3, 3, '#e03c2c');
          r(ctx, cx + 3 + b * 3, cy - 13 - (b % 2), 1, 1, '#ff9482');
        }
      }
    }
    if (playing && ok && k > 0.72) {
      drawBubble(ctx, fx, gy - 28, 'heart', idleT);
      drawSparkle(ctx, px0 + 16, gy - 26, idleT);
      drawSparkle(ctx, px0 + 48, gy - 20, idleT + 1);
    }
    if (playing && !ok && k > 0.45) {
      for (let i = 0; i < 8; i++) {
        r(ctx, px0 - 2 + i * 7, gy + 8 + (i % 2) * 2, 5, 3, '#8f2c22');
        r(ctx, px0 + i * 7, gy + 7 + (i % 2) * 2, 2, 1, '#c44638');
      }
      for (let i = 0; i < 4; i++) {
        const flx = px0 + 8 + i * 13 + Math.round(Math.sin(idleT * 10 + i * 2) * 4);
        const fly = gy - 4 - Math.round(Math.abs(Math.cos(idleT * 9 + i)) * 8);
        r(ctx, flx, fly, 2, 1, '#1c242b');
      }
      drawBubble(ctx, fx, gy - 28, '!', idleT);
    }

  } else if (sc === 'storm') {
    const lightning = playing && ((k > 0.36 && k < 0.46) || (k > 0.64 && k < 0.73));
    drawSky(ctx, w, gy, 'storm', idleT, lightning ? 0.85 : 0);
    drawAlps(ctx, w, gy, 'storm');
    drawMeadow(ctx, w, h, gy, 'storm');

    const batX = 18;
    const barnX = w - 52;
    const powerAlive = !playing || ok || k < 0.60;
    r(ctx, batX + 28, gy + 4, barnX - (batX + 26), 3, '#22313a');
    r(ctx, batX + 28, gy + 5, barnX - (batX + 26), 1, powerAlive ? '#59c769' : '#55626a');
    if (powerAlive) {
      for (let p = 0; p < 3; p++) {
        const px = batX + 30 + Math.floor(((idleT * 38 + p * 28) % Math.max(12, barnX - batX - 30)));
        r(ctx, px, gy + 4, 4, 3, '#fff08a');
      }
    }

    drawBarn(ctx, barnX, gy + 1, powerAlive, true, idleT);
    const ghX = barnX - 30;
    outlineBox(ctx, ghX, gy - 19, 28, 20, powerAlive ? '#d9f0c5' : '#32424d', '#22313a');
    r(ctx, ghX + 2, gy - 18, 24, 16, powerAlive ? '#bce3d4' : '#26343d');
    if (powerAlive) {
      r(ctx, ghX + 4, gy - 16, 20, 4, '#fff2a6');
      for (let i = 0; i < 4; i++) r(ctx, ghX + 4 + i * 5, gy - 6, 4, 5, '#469e4a');
    } else {
      for (let i = 0; i < 4; i++) r(ctx, ghX + 4 + i * 5, gy - 5, 4, 4, '#2a4a33');
    }
    r(ctx, ghX + 9, gy - 19, 1, 19, '#22313a'); r(ctx, ghX + 18, gy - 19, 1, 19, '#22313a');

    // Farm Battery Cabinet with bold charge bars!
    const by = gy - 44;
    outlineBox(ctx, batX + 8, by - 4, 12, 5, '#7c8c96', '#22313a', '#b8c4cc');
    outlineBox(ctx, batX, by, 28, 45, '#354552', '#22313a', '#5a6d7a');
    outlineBox(ctx, batX + 3, by + 4, 22, 37, '#1d272e', '#11181c');
    let charge = 0.55 + Math.sin(idleT * 2.5) * 0.04;
    if (playing && ok) charge = k < 0.34 ? 0.55 + (k / 0.34) * 0.45 : 1.0 - ((k - 0.34) / 0.66) * 0.30;
    if (playing && !ok) charge = Math.max(0.0, 0.42 - k * 0.68);
    const litSegs = Math.round(charge * 6);
    for (let s = 0; s < 6; s++) {
      const sy = by + 35 - s * 6;
      const on = s < litSegs;
      const col = !on ? '#293640' : charge > 0.45 ? '#52c462' : charge > 0.2 ? '#f5b83d' : '#e03e2c';
      r(ctx, batX + 5, sy, 18, 4, col);
      if (on) r(ctx, batX + 6, sy, 6, 1, '#ffffff');
    }
    drawPxText(ctx, `${Math.round(charge * 100)}%`, batX + 14, by - 12, charge > 0.25 ? '#eef5f8' : '#ff6b57', '#22313a');

    // Huge dramatic multi-lobe Thunderhead Cloud + heavy slanted rain + forked lightning!
    const cx = Math.round((playing ? 12 + easeInOut(k) * (w * 0.36) : 14 + Math.sin(idleT * 0.9) * 6));
    r(ctx, cx + 16, 2, 58, 12, '#495a69');
    r(ctx, cx + 4, 8, 84, 15, '#33424f');
    r(ctx, cx - 2, 14, 96, 12, '#24303b');
    r(ctx, cx + 22, 6, 44, 8, '#627687');
    const rainN = playing ? 22 : 9;
    ctx.fillStyle = '#a2cce0';
    for (let i = 0; i < rainN; i++) {
      const rp = (idleT * 2.6 + i * 0.17) % 1;
      const rx = cx + 4 + ((i * 19) % 86) - rp * 12;
      const ry = 25 + rp * (gy - 22);
      ctx.fillRect(Math.round(rx), Math.round(ry), 1, 5);
    }
    if (lightning) {
      const lx = cx + 46;
      r(ctx, lx, 25, 5, 16, '#fff6a1');
      r(ctx, lx - 7, 39, 8, 16, '#fff6a1');
      r(ctx, lx - 3, 53, 6, 22, '#ffe047');
      r(ctx, lx + 1, 25, 2, 15, '#ffffff');
      r(ctx, lx - 4, 40, 2, 14, '#ffffff');
      r(ctx, lx - 1, 54, 2, 19, '#ffffff');
    }
    if (playing && ok && k > 0.78) drawBubble(ctx, barnX + 23, gy - 47, 'heart', idleT);
    if (playing && !ok && k > 0.60) {
      if (Math.floor(idleT * 14) % 2 === 0) {
        drawSparkle(ctx, batX + 14, by + 2, idleT, '#78e0ff');
        drawSparkle(ctx, batX + 25, by + 18, idleT + 0.5, '#ffe066');
      }
      drawBubble(ctx, barnX + 23, gy - 47, '!', idleT);
    }

  } else if (sc === 'mail') {
    // Cozy wood-paneled farm office + window + bookshelf + widescreen Monitor + AI Filter Bot!
    r(ctx, 0, 0, w, gy, '#eadcc3');
    for (let x = 0; x < w; x += 12) r(ctx, x, 0, 1, gy, '#dccba9');
    // Sunny farm window on top-right
    const winX = w - 58;
    outlineBox(ctx, winX, 7, 46, 32, '#8acae6', '#5c3c24');
    r(ctx, winX + 2, 28, 42, 9, '#63a84f');
    r(ctx, winX + 22, 8, 2, 30, '#5c3c24'); r(ctx, winX + 1, 22, 44, 2, '#5c3c24');
    // Desk surface
    r(ctx, 0, gy - 6, w, h - gy + 6, '#a67546');
    r(ctx, 0, gy - 6, w, 2, '#5c3c24');
    r(ctx, 0, gy - 4, w, 2, '#cfa06e');
    // Cozy steaming coffee mug on desk!
    outlineBox(ctx, 98, gy - 12, 8, 8, '#fbf7ef', '#22313a');
    r(ctx, 106, gy - 10, 2, 4, '#22313a');
    r(ctx, 100, gy - 15 - (Math.floor(idleT * 3) % 3), 1, 2, '#ffffff');
    r(ctx, 103, gy - 16 - (Math.floor(idleT * 3 + 1) % 3), 1, 2, '#ffffff');

    // Widescreen Farm Computer Monitor (balanced realistic proportions!)
    const mx = 10, my = 14, mw = 80, mh = 56;
    outlineBox(ctx, mx - 3, my - 3, mw + 6, mh + 6, '#46545e', '#22313a', '#7c8c96');
    outlineBox(ctx, mx, my, mw, mh, '#fbf7ef', '#22313a');
    outlineBox(ctx, mx + mw / 2 - 7, my + mh + 3, 14, Math.max(8, (gy - 8) - (my + mh + 3)), '#46545e', '#22313a');
    outlineBox(ctx, mx + mw / 2 - 16, gy - 9, 32, 4, '#5e6f7a', '#22313a');
    r(ctx, mx + 1, my + 1, mw - 2, 10, '#3e6d7d');
    drawPxText(ctx, 'INBOX', mx + 17, my + 3, '#ffffff');
    const rowCols = ['#52b862', '#4c9ec4', '#d8a443', '#8f9ca3'];
    for (let i = 0; i < 4; i++) {
      const ry = my + 14 + i * 10;
      r(ctx, mx + 4, ry, mw - 8, 8, i === 0 && playing && ok && k > 0.65 ? '#d9f2d8' : '#efe6d6');
      r(ctx, mx + 6, ry + 2, 4, 4, rowCols[i]);
      r(ctx, mx + 13, ry + 2, 26 + (i % 2) * 14, 2, '#7d8a91');
      r(ctx, mx + 13, ry + 5, 18, 1, '#aeb8bd');
    }

    // AI Filter Bot sitting on desk middle!
    const botX = Math.round(w * 0.61);
    blitAt(ctx, 'robot_herder', botX, gy - 5, false, 1);

    // Trash Bin on right with hinged lid!
    const tx = w - 34, ty = gy - 26;
    const lidOpen = playing && !ok && k > 0.40 && k < 0.88;
    outlineBox(ctx, tx, ty, 24, 24, '#6b7a82', '#22313a', '#98a7b0');
    for (let i = 0; i < 3; i++) r(ctx, tx + 5 + i * 6, ty + 4, 2, 16, '#48545c');
    if (lidOpen) outlineBox(ctx, tx + 20, ty - 14, 5, 16, '#48545c', '#22313a');
    else outlineBox(ctx, tx - 2, ty - 4, 28, 5, '#48545c', '#22313a', '#7f9099');

    const drawEnv = (ex, ey, vet) => {
      outlineBox(ctx, ex, ey, 26, 17, vet ? '#ffffff' : '#fbe078', '#22313a');
      r(ctx, ex + 2, ey + 2, 22, 1, vet ? '#d9e3e8' : '#d8a443');
      r(ctx, ex + 5, ey + 4, 16, 1, vet ? '#d9e3e8' : '#d8a443');
      if (vet) {
        r(ctx, ex + 11, ey + 4, 4, 10, '#d93d2b');
        r(ctx, ex + 8, ey + 7, 10, 4, '#d93d2b');
      } else {
        drawPxText(ctx, '%', ex + 13, ey + 6, '#9c5a18');
      }
    };

    const startX = botX - 13, startY = 22 + Math.round(Math.sin(idleT * 3) * 2);
    if (!playing) {
      drawEnv(startX, startY, true);
      drawEnv(startX + 8, startY + 21, false);
      drawBubble(ctx, startX + 13, startY - 3, '!', idleT);
    } else if (ok) {
      const p = easeOut(clamp(k / 0.72, 0, 1));
      const vx = startX + p * (mx + 26 - startX);
      const vy = startY + p * (my + 16 - startY) - Math.sin(p * Math.PI) * 10;
      drawEnv(vx, vy, true);
      drawEnv(mx + mw - 28, my + 36, false);
      if (k > 0.72) {
        drawBubble(ctx, mx + 39, my + 12, 'check', idleT);
        drawSparkle(ctx, mx + 18, my + 20, idleT);
        drawSparkle(ctx, mx + 58, my + 24, idleT + 1.2);
      }
    } else {
      const p = easeInOut(clamp(k / 0.76, 0, 1));
      const vx = startX + p * (tx - 1 - startX);
      const vy = startY + p * (ty - 2 - startY) - Math.sin(p * Math.PI) * 16;
      if (k < 0.35) r(ctx, startX - 6, startY + 7, 38, 2, '#ff4a38');
      if (k < 0.80) drawEnv(vx, vy, true);
      else {
        r(ctx, tx + 6, ty - 7, 10, 6, '#ffffff');
        r(ctx, tx + 9, ty - 6, 3, 3, '#d93d2b');
        drawBubble(ctx, tx + 12, ty - 14, 'x', idleT);
      }
    }

  } else if (sc === 'bridge') {
    drawSky(ctx, w, gy, 'day', idleT);
    drawAlps(ctx, w, gy, 'day');
    const gL = Math.round(w * 0.27), gR = Math.round(w * 0.73);
    r(ctx, 0, gy, gL, h - gy, '#68aa50'); r(ctx, 0, gy, gL, 3, '#4c853c');
    r(ctx, gR, gy, w - gR, h - gy, '#68aa50'); r(ctx, gR, gy, w - gR, 3, '#4c853c');
    outlineBox(ctx, gL - 8, gy, 10, h - gy, '#7f8b91', '#22313a');
    outlineBox(ctx, gR - 2, gy, 10, h - gy, '#7f8b91', '#22313a');
    r(ctx, gL + 2, gy + 7, gR - gL - 4, h - gy - 7, '#3b8eb5');
    r(ctx, gL + 2, gy + 7, gR - gL - 4, 3, '#68bede');
    for (let i = 0; i < 6; i++) {
      const rx = gL + 6 + Math.floor(((idleT * 18 + i * 19) % Math.max(10, gR - gL - 16)));
      r(ctx, rx, gy + 11 + (i % 3) * 4, 7, 1, '#daf2fa');
    }
    blitAt(ctx, 'fpine', 12, gy + 1, false, 1);
    blitAt(ctx, 'ftree', w - 14, gy + 1, false, 1);

    const snap = playing && !ok && k > 0.44;
    const midX = Math.round((gL + gR) / 2);
    if (!snap) {
      const sag = playing && !ok && k > 0.25 ? Math.round(Math.sin(k * 60) * 1.5) : 0;
      r(ctx, gL + 4, gy + 4, 3, 10, '#5c3c24'); r(ctx, gR - 7, gy + 4, 3, 10, '#5c3c24');
      outlineBox(ctx, gL - 4, gy - 1 + sag, gR - gL + 8, 6, '#9c6b43', '#22313a', '#c99763');
      for (let x = gL; x < gR; x += 6) r(ctx, x, gy + sag, 1, 4, '#5c3c24');
      for (let x = gL; x <= gR; x += 16) r(ctx, x, gy - 9 + sag, 2, 9, '#5c3c24');
      r(ctx, gL, gy - 8 + sag, gR - gL, 1, '#d9b27c');
    } else {
      const drop = easeOut(clamp((k - 0.44) / 0.35, 0, 1));
      ctx.save(); ctx.translate(gL, gy); ctx.rotate(drop * 0.52);
      outlineBox(ctx, -2, -1, midX - gL, 6, '#9c6b43', '#22313a');
      ctx.restore();
      ctx.save(); ctx.translate(gR, gy); ctx.rotate(-drop * 0.52);
      outlineBox(ctx, -(gR - midX), -1, gR - midX + 2, 6, '#9c6b43', '#22313a');
      ctx.restore();
      for (let i = 0; i < 5; i++) {
        const sx = midX + (i - 2) * 10;
        const sy = gy - 4 - Math.sin(drop * Math.PI) * (12 + (i % 2) * 8) + drop * 16;
        r(ctx, sx, sy, 4, 2, '#8b5e34');
      }
    }

    let tx = 22, ty = gy, rot = 0;
    if (playing && ok) tx = 22 + easeInOut(k) * (w - 64);
    else if (playing && !ok) {
      if (k < 0.44) tx = 22 + (k / 0.44) * (midX - 36);
      else {
        const fall = easeOut(clamp((k - 0.44) / 0.42, 0, 1));
        tx = midX - 14 + fall * 5;
        ty = gy + fall * 14;
        rot = fall * 0.28;
      }
    }
    const bales = (playing && !ok) ? 6 : 2;
    ctx.save();
    ctx.translate(Math.round(tx + 16), Math.round(ty - 4));
    ctx.rotate(rot);
    for (let i = 0; i < bales; i++) {
      const col = i % 2, row = Math.floor(i / 2);
      outlineBox(ctx, -19 + col * 11, -18 - row * 8, 12, 9, '#ebd06a', '#5c3c24', '#fff0a8');
      r(ctx, -16 + col * 11, -18 - row * 8, 1, 8, '#a87a32');
      r(ctx, -11 + col * 11, -18 - row * 8, 1, 8, '#a87a32');
    }
    outlineBox(ctx, -21, -10, 25, 6, '#7a5230', '#22313a');
    outlineBox(ctx, 2, -20, 16, 16, '#cf4434', '#22313a', '#eb6c5b');
    outlineBox(ctx, 8, -17, 8, 7, '#a8ddf0', '#22313a');
    r(ctx, 16, -9, 3, 3, '#ffe678');
    const wName = `wheel_5_${Math.floor((playing ? k * 24 : 0)) % 4}`;
    if (!blitAt(ctx, wName, -12, 4, false, 1)) outlineBox(ctx, -16, -5, 9, 9, '#22313a', '#11181c');
    if (!blitAt(ctx, wName, 11, 4, false, 1)) outlineBox(ctx, 7, -5, 9, 9, '#22313a', '#11181c');
    ctx.restore();

    if (snap && k > 0.56) {
      const sp = clamp((k - 0.56) / 0.35, 0, 1);
      for (let i = -3; i <= 3; i++) {
        r(ctx, midX + i * 7, gy + 8 - Math.sin(sp * Math.PI) * (12 + (Math.abs(i) % 2) * 5), 3, 3, '#eaf8ff');
      }
      drawBubble(ctx, midX, gy - 28, '!', idleT);
    } else if (playing && ok && k > 0.78) {
      drawBubble(ctx, tx + 22, gy - 32, 'heart', idleT);
    }

  } else if (sc === 'mushroom') {
    // Cozy Alpine festival kitchen + wooden herb shelf + chef + red reject bin + AI optical scanner!
    r(ctx, 0, 0, w, gy, '#eadcc4');
    for (let y = 0; y < gy; y += 11) r(ctx, 0, y, w, 1, '#ddd0b6');
    outlineBox(ctx, 10, 8, 34, 28, '#85c4e2', '#5c3c24');
    blitAt(ctx, 'fpine', 21, 35, false, 0.75);
    blitAt(ctx, 'fpine', 33, 35, false, 0.75);
    r(ctx, 26, 9, 2, 26, '#5c3c24');

    // Kitchen wall shelf with colorful spice/jam jars on top-right!
    const shX = w - 62;
    outlineBox(ctx, shX, 24, 52, 4, '#8b5e34', '#3f281b', '#ba8c5a');
    for (let i = 0; i < 4; i++) {
      const jc = ['#d94832', '#e8b648', '#52a858', '#9c5a78'][i];
      outlineBox(ctx, shX + 4 + i * 12, 13, 8, 11, jc, '#22313a');
      r(ctx, shX + 5 + i * 12, 11, 6, 3, '#fbf7ef');
    }

    // Wooden counter & conveyor belt
    r(ctx, 0, gy - 4, w, h - gy + 4, '#9c6e42');
    r(ctx, 0, gy - 4, w, 2, '#5c3c24');
    // Red Reject Bin on left
    blitAt(ctx, 'u_trash', 14, gy - 4, false, 1.2);
    const beltX = 28, beltW = Math.round(w * 0.45);
    outlineBox(ctx, beltX, gy - 12, beltW, 10, '#3a4850', '#22313a', '#55626a');
    for (let i = 0; i < 6; i++) {
      const bx = beltX + 3 + Math.floor(((idleT * 26 + i * 15) % (beltW - 6)));
      r(ctx, bx, gy - 10, 2, 6, '#5f707a');
    }

    // Overhead Optical Scanner + animated laser beam!
    const scanX = Math.round(beltX + beltW * 0.56);
    outlineBox(ctx, scanX - 3, 2, 6, 15, '#46545e', '#22313a');
    outlineBox(ctx, scanX - 13, 16, 26, 10, '#3a4850', '#22313a', '#7c8c96');
    const scanAlert = playing && ok && k > 0.34 && k < 0.72;
    r(ctx, scanX - 5, 19, 10, 4, scanAlert ? '#ff5242' : '#6be6f0');
    ctx.fillStyle = scanAlert ? 'rgba(235, 68, 52, 0.36)' : 'rgba(90, 212, 224, 0.28)';
    ctx.beginPath(); ctx.moveTo(scanX - 6, 26); ctx.lineTo(scanX - 18, gy - 12); ctx.lineTo(scanX + 18, gy - 12); ctx.lineTo(scanX + 6, 26); ctx.fill();

    // Friendly Chef + Feast Soup Cauldron + Basket on right!
    const potX = w - 34;
    const toxicSoup = playing && !ok && k > 0.72;
    const chefHop = toxicSoup ? Math.abs(Math.round(Math.sin(idleT * 16) * 3)) : 0;
    blitAt(ctx, 'nonna_stand', potX + 20, gy - 4 - chefHop, true, 1.1);
    outlineBox(ctx, potX - 16, gy - 25, 32, 22, '#333d45', '#1a2126', '#5e6b75');
    r(ctx, potX - 14, gy - 26, 28, 4, toxicSoup ? '#96d938' : '#e8b658');
    for (let i = 0; i < 3; i++) {
      const sp = (idleT * 1.1 + i * 0.33) % 1;
      const sx = potX - 7 + i * 7 + Math.sin(sp * 6 + i) * 2;
      const sy = gy - 28 - sp * 15;
      r(ctx, sx, sy, toxicSoup ? 4 : 3, toxicSoup ? 4 : 3, toxicSoup ? '#a4eb3b' : 'rgba(255,255,255,0.75)');
    }
    blitAt(ctx, 'u_basket', potX - 28, gy - 4, false, 1.25);

    const goodX = playing ? Math.min(potX - 28, beltX + 12 + k * 82) : beltX + 16;
    if (!playing || k < 0.65 || ok) blitAt(ctx, 'mush_good', goodX, gy - 11, false, 1.15);

    let badX = beltX + 38, badY = gy - 11;
    if (playing && ok) {
      if (k < 0.38) badX = beltX + 38 + (k / 0.38) * (scanX - (beltX + 38));
      else {
        const fl = easeOut((k - 0.38) / 0.62);
        badX = scanX - fl * (scanX - 14);
        badY = gy - 11 - Math.sin(fl * Math.PI) * 34;
      }
      if (k > 0.72) drawBubble(ctx, potX, gy - 35, 'heart', idleT);
    } else if (playing && !ok) {
      const slide = easeInOut(clamp(k / 0.72, 0, 1));
      badX = beltX + 38 + slide * (potX - (beltX + 38));
      badY = gy - 11 - (slide > 0.75 ? Math.sin(((slide - 0.75) / 0.25) * Math.PI) * 14 : 0);
      if (k > 0.74) drawBubble(ctx, potX, gy - 35, '!', idleT);
    }
    if (!(playing && !ok && k > 0.76) && !(playing && ok && k > 0.92)) {
      blitAt(ctx, 'mush_bad', badX, badY, false, 1.2);
    }

  } else if (sc === 'drone') {
    drawSky(ctx, w, gy, 'day', idleT);
    drawAlps(ctx, w, gy, 'day');
    drawMeadow(ctx, w, h, gy, 'day');
    // Terraced raised garden furrow with wooden edging!
    outlineBox(ctx, 6, gy + 2, w - 12, 14, '#6b4a2e', '#3f281b', '#a87a45');

    const weedIdx = 4;
    const weedX = Math.round(20 + weedIdx * ((w - 40) / 5));
    for (let i = 0; i < 6; i++) {
      const cx = Math.round(20 + i * ((w - 40) / 5));
      if (i === weedIdx) {
        const shrunk = playing && ok && k > 0.78;
        if (!shrunk) {
          r(ctx, cx - 7, gy - 11, 14, 13, '#22313a');
          r(ctx, cx - 6, gy - 10, 12, 11, '#7c4c63');
          r(ctx, cx - 2, gy - 15, 4, 6, '#9c5a78');
          r(ctx, cx - 5, gy - 12, 2, 2, '#d97852'); r(ctx, cx + 4, gy - 12, 2, 2, '#d97852');
        } else {
          r(ctx, cx - 4, gy - 1, 8, 3, '#5c4028');
        }
      } else {
        const soaked = playing && !ok && (18 + k * (w - 36)) > cx;
        const leaf = soaked ? '#8c9640' : '#3f994a';
        const hi = soaked ? '#b5b85c' : '#73cc68';
        r(ctx, cx - 8, gy - 10, 16, 12, '#22313a');
        r(ctx, cx - 7, gy - 9, 14, 10, leaf);
        r(ctx, cx - 5, gy - 11, 10, 5, hi);
        if (soaked) r(ctx, cx - 2, gy - 3, 2, 4, '#f5ca63');
      }
    }

    const serum = !playing ? 1.0 : ok ? (k > 0.65 ? 0.85 : 1.0) : Math.max(0.04, 1.0 - k * 1.15);
    outlineBox(ctx, 8, 7, 56, 13, '#22313a', '#141a1e');
    r(ctx, 10, 9, Math.round(52 * serum), 9, serum > 0.3 ? '#f5c442' : '#e04838');
    if (serum > 0.2) r(ctx, 10, 9, Math.round(52 * serum), 2, '#fff2a6');
    drawPxText(ctx, 'BIO', 20, 11, '#22313a');

    // Hero-sized spinning Drone flying closer over the crops!
    const dx = playing ? 18 + easeInOut(k) * (w - 38) : Math.round(w * 0.48 + Math.sin(idleT * 1.6) * 8);
    const dy = Math.round(gy * 0.46) + Math.round(Math.sin(idleT * 7) * 2);
    const spraying = playing && (!ok || Math.abs(dx - weedX) < 15);
    if (spraying) {
      ctx.fillStyle = 'rgba(248, 212, 82, 0.44)';
      ctx.beginPath(); ctx.moveTo(dx - 3, dy + 4); ctx.lineTo(dx - 16, gy + 2); ctx.lineTo(dx + 16, gy + 2); ctx.lineTo(dx + 3, dy + 4); ctx.fill();
      for (let d = 0; d < 6; d++) {
        const dp = (idleT * 4 + d * 0.17) % 1;
        r(ctx, dx - 8 + (d * 5) % 16, dy + 6 + dp * (gy - dy - 6), 2, 2, '#fff09c');
      }
      if (!ok) {
        // Golden money/serum waste sparkles floating away!
        drawSparkle(ctx, dx - 10, dy + 14, idleT, '#ffd84d');
        drawSparkle(ctx, dx + 10, dy + 22, idleT + 0.8, '#ff7a4d');
      }
    }
    outlineBox(ctx, dx - 4, dy - 1, 8, 6, serum > 0.15 ? '#f5c442' : '#55626a', '#22313a');
    blitAt(ctx, Math.floor(idleT * 18) % 2 === 0 ? 'drone_0' : 'drone_1', dx, dy + 1, false, 2);

    if (playing && ok && k > 0.80) drawBubble(ctx, weedX, gy - 20, 'check', idleT);
    if (playing && !ok && k > 0.72) drawBubble(ctx, dx, dy - 16, '!', idleT);

  } else if (sc === 'truck') {
    const late = playing && !ok && k > 0.45;
    drawSky(ctx, w, gy, late ? 'day' : 'dawn', idleT);
    drawAlps(ctx, w, gy, 'day');
    // Charming village rooftops behind the market square!
    const stX = w - 58;
    outlineBox(ctx, stX - 18, gy - 36, 20, 34, '#e5d4b8', '#22313a');
    r(ctx, stX - 20, gy - 41, 24, 6, '#9c4332');
    outlineBox(ctx, stX + 34, gy - 44, 18, 42, '#f0e2c8', '#22313a');
    r(ctx, stX + 32, gy - 49, 22, 6, '#7a3c2c');
    // Festive colorful bunting flags strung across market!
    const bCols = ['#e04838', '#f5ca63', '#4c9ec4', '#52b862'];
    for (let i = 0; i < 7; i++) r(ctx, stX - 14 + i * 9, gy - 44 + Math.abs(i - 3), 5, 3, bCols[i % 4]);

    drawMeadow(ctx, w, h, gy, 'day');
    r(ctx, 0, gy - 3, w, 15, '#59636b');
    r(ctx, 0, gy - 3, w, 1, '#22313a');
    r(ctx, 0, gy + 12, w, 1, '#22313a');
    for (let x = 6; x < w; x += 15) r(ctx, x, gy + 4, 8, 2, '#ebe4cf');

    // Market clock post
    outlineBox(ctx, stX - 10, gy - 34, 10, 10, '#fbf7ef', '#22313a');
    r(ctx, stX - 6, gy - 24, 2, 22, '#3a4850');
    r(ctx, stX - 6, gy - 31, 1, 3, '#22313a');
    r(ctx, stX - 6, gy - 29, late ? 3 : -2, 1, '#c93f32');

    // Farmers Market Stall with striped awning!
    outlineBox(ctx, stX, gy - 32, 48, 30, '#fbf4e4', '#22313a');
    for (let i = 0; i < 10; i++) r(ctx, stX - 2 + i * 5, gy - 38, 5, 8, i % 2 === 0 ? '#d94832' : '#ffffff');
    r(ctx, stX - 2, gy - 39, 50, 1, '#22313a'); r(ctx, stX - 2, gy - 30, 50, 1, '#22313a');
    if (late) {
      outlineBox(ctx, stX + 2, gy - 28, 44, 24, '#59636b', '#22313a');
      for (let y = gy - 24; y < gy - 6; y += 4) r(ctx, stX + 3, y, 42, 1, '#3a4248');
      outlineBox(ctx, stX + 6, gy - 22, 36, 11, '#c93f32', '#22313a');
      drawPxText(ctx, tr('CHIUSO', 'CLOSED'), stX + 24, gy - 19, '#ffffff');
    } else {
      blitAt(ctx, 'crate_mele', stX + 14, gy - 4, false, 1.2);
      blitAt(ctx, 'crate_uva', stX + 34, gy - 4, false, 1.2);
      if (playing && ok && k > 0.72) blitAt(ctx, 'man_stand', stX + 24, gy - 14, false, 0.9);
    }

    if (playing && !ok) {
      const trX = Math.round(w * 0.44 + k * 12);
      outlineBox(ctx, trX, gy - 16, 22, 13, '#8f7d3a', '#22313a', '#baaa5e');
      r(ctx, trX + 14, gy - 14, 6, 5, '#a8ddf0');
      r(ctx, trX + 3, gy - 4, 5, 5, '#22313a'); r(ctx, trX + 15, gy - 4, 5, 5, '#22313a');
      if (k > 0.3) drawBubble(ctx, trX + 10, gy - 20, '!', idleT);
    }

    const tx = playing ? (ok ? 24 + easeOut(k) * (stX - 54) : 22 + easeOut(k) * (w * 0.22)) : 26;
    const bounce = playing && k < 0.85 ? Math.round(Math.sin(idleT * 20) * 1) : 0;
    if (!blitAt(ctx, 'offroad', tx, gy + 5 + bounce, false, 1)) outlineBox(ctx, tx - 16, gy - 14, 32, 14, '#3f7696', '#22313a');
    if (playing && k < 0.8) drawDust(ctx, tx - 21, gy + 2, 2.5);
    if (playing && ok && k > 0.76) drawBubble(ctx, stX + 24, gy - 45, 'heart', idleT);

  } else if (sc === 'coop') {
    const dark = playing && k > 0.22;
    drawSky(ctx, w, gy, dark ? 'night' : 'dusk', idleT);
    drawAlps(ctx, w, gy, dark ? 'night' : 'dusk');
    blitAt(ctx, 'fpine', 14, gy + 1, false, 1);
    drawMeadow(ctx, w, h, gy, dark ? 'night' : 'dusk');
    drawFence(ctx, Math.round(w * 0.28), w - 70, gy + 1);

    const cx = w - 68;
    outlineBox(ctx, cx, gy - 42, 60, 43, '#9c6e42', '#22313a', '#bd8e5c');
    for (let x = cx + 6; x < cx + 56; x += 6) r(ctx, x, gy - 40, 1, 39, '#7a522e');
    for (let row = 0; row < 12; row++) {
      const rw = 66 - row * 3;
      if (rw < 8) break;
      r(ctx, cx - 3 + Math.round(row * 1.5), gy - 42 - row, rw, 1, row % 2 === 0 ? '#4d3220' : '#6b472d');
    }
    const coopLit = !playing || ok || k < 0.6;
    outlineBox(ctx, cx + 34, gy - 32, 18, 12, coopLit ? '#fce07c' : '#26323d', '#22313a');
    if (playing && ok && k > 0.3) blitAt(ctx, 'unit_galline_0', cx + 43, gy - 21, true, 0.95);

    const doorX = cx + 7, doorY = gy - 22;
    outlineBox(ctx, doorX, doorY, 18, 22, '#182028', '#22313a');
    const closedFrac = playing && ok ? easeOut(clamp((k - 0.16) / 0.28, 0, 1)) : 0;
    const hatchH = Math.round(20 * closedFrac);
    if (hatchH > 0) outlineBox(ctx, doorX + 1, doorY + 1, 16, hatchH, '#7d532d', '#22313a', '#a87648');
    outlineBox(ctx, doorX + 4, doorY - 6, 10, 6, '#46545e', '#22313a');
    r(ctx, doorX + 8, doorY - 4, 2, 2, closedFrac > 0.8 ? '#52c462' : '#f5b83d');
    r(ctx, doorX - 10, gy - 1, 12, 3, '#a87a45');

    const henIn = playing && ok && k > 0.20;
    if (!henIn) {
      const hx1 = cx - 12 + (playing && ok ? k * 75 : Math.round(Math.sin(idleT * 3) * 2));
      const hFrame = Math.floor(idleT * 5) % 2 === 0 ? 'unit_galline_0' : 'unit_galline_1';
      if (!(playing && !ok && k > 0.72)) {
        blitAt(ctx, hFrame, hx1, gy + 2, false, 1.3);
        blitAt(ctx, hFrame, hx1 - 15, gy + 4, true, 1.2);
      }
    }

    let fx = 30 + Math.round(Math.sin(idleT * 2) * 3), fDir = 'R';
    if (playing && ok) {
      if (k < 0.56) fx = 30 + easeInOut(k / 0.56) * (doorX - 48);
      else { fx = (doorX - 18) - easeInOut((k - 0.56) / 0.44) * 48; fDir = 'L'; }
      if (k > 0.48 && k < 0.72) drawBubble(ctx, fx + 8, gy - 20, '?', idleT);
      if (k > 0.72) drawBubble(ctx, cx + 43, gy - 44, 'heart', idleT);
    } else if (playing && !ok) {
      fx = 30 + easeInOut(clamp(k / 0.72, 0, 1)) * (doorX - 28);
      if (k > 0.68) {
        for (let i = 0; i < 6; i++) {
          const ang = i * 1.1 + idleT * 3;
          r(ctx, doorX + 6 + Math.cos(ang) * (8 + i * 2), doorY + 4 - Math.abs(Math.sin(ang)) * 14, 3, 2, '#fbf7ef');
        }
        drawBubble(ctx, doorX + 9, doorY - 12, '!', idleT);
      }
    }
    if (!(playing && !ok && k > 0.78)) drawFox(ctx, fx, gy + 3, fDir, playing ? idleT * 1.5 : idleT * 0.4);

  } else if (sc === 'milk') {
    // Cozy Alpine Dairy Shop with wall chalkboard, cheese shelf & glowing milk jugs!
    r(ctx, 0, 0, w, gy, '#f4ebd9');
    for (let y = 0; y < gy - 10; y += 10) {
      for (let x = 0; x < w; x += 10) if ((x / 10 + y / 10) % 2 === 0) r(ctx, x, y, 10, 10, '#e5f0f5');
    }
    r(ctx, 0, gy, w, h - gy, '#c9a67a');
    for (let x = 0; x < w; x += 14) r(ctx, x, gy + 2, 7, h - gy, '#b38c5f');

    // Hanging wooden Dairy Chalkboard sign!
    outlineBox(ctx, 16, 10, 56, 22, '#2d4039', '#6b4f38');
    drawPxText(ctx, tr('LATTE', 'MILK'), 44, 15, '#ffffff');
    r(ctx, 24, 24, 40, 2, '#8fc0c8');

    // Cheese & butter wooden shelf on back wall!
    outlineBox(ctx, 84, 30, 56, 4, '#8b5e34', '#3f281b', '#ba8c5a');
    blitAt(ctx, 'i_cheese', 98, 30, false, 1.2);
    blitAt(ctx, 'i_cheese', 114, 30, false, 1.2);
    blitAt(ctx, 'i_butter', 130, 30, false, 1.2);

    // Wall Clock
    outlineBox(ctx, w - 26, 8, 16, 16, '#ffffff', '#22313a');
    const clkA = (playing ? k * Math.PI * 1.6 : 0.4) - Math.PI / 2;
    r(ctx, w - 18, 15, 2, 2, '#22313a');
    r(ctx, w - 18 + Math.round(Math.cos(clkA) * 4), 15 + Math.round(Math.sin(clkA) * 4), 2, 2, '#c93f32');

    blitAt(ctx, 'nonna_stand', w - 34, gy - 10, true, 1.25);

    const cntX = 18, cntW = w - 36;
    outlineBox(ctx, cntX, gy - 16, cntW, 20, '#a67546', '#22313a', '#cfa06e');
    r(ctx, cntX + 4, gy - 11, cntW - 8, 12, '#8b5e34');

    const total = playing ? (ok ? 4 : 8) : 5;
    const sold = playing ? Math.min(total, Math.floor(k * (ok ? 4.8 : 3.2))) : 0;
    const sour = playing && !ok && k > 0.62;
    for (let i = 0; i < total; i++) {
      if (i < sold) continue;
      const bx = cntX + 8 + i * Math.min(18, Math.floor((cntW - 44) / total));
      const by = gy - 16;
      const milkCol = sour ? '#b5cc72' : '#ffffff';
      const hiCol = sour ? '#d4e396' : '#e6f5fa';
      outlineBox(ctx, bx, by - 16, 12, 16, milkCol, '#22313a');
      r(ctx, bx + 2, by - 14, 2, 11, hiCol);
      outlineBox(ctx, bx + 2, by - 21, 8, 6, '#4c9ec4', '#22313a');
      if (sour) {
        const sy = by - 25 - Math.round((idleT * 6 + i) % 5);
        r(ctx, bx + 4 + Math.round(Math.sin(idleT * 5 + i)), sy, 2, 3, '#7ea838');
      }
    }

    if (playing && k < 0.78) {
      const custX = Math.round(14 + Math.sin(k * Math.PI * 2.5) * 26);
      blitAt(ctx, Math.floor(idleT * 10) % 2 === 0 ? 'boy_walk1' : 'boy_stand', Math.max(16, custX), gy + 11, false, 1.2);
    }
    if (playing && ok && k > 0.72) {
      drawBubble(ctx, w - 34, gy - 41, 'heart', idleT);
      drawSparkle(ctx, cntX + 26, gy - 26, idleT);
      drawSparkle(ctx, cntX + 58, gy - 24, idleT + 1.1);
    } else if (sour) {
      drawBubble(ctx, w - 34, gy - 41, '!', idleT);
    }

  } else if (sc === 'calf') {
    // Cozy Straw-Bedded Barn Stall with timber roof rafters & hanging warm barn lantern!
    r(ctx, 0, 0, w, gy, '#8f623c');
    for (let x = 0; x < w; x += 14) r(ctx, x, 0, 1, gy, '#6e492a');
    // Heavy horizontal timber cross-beam + hanging barn lantern!
    outlineBox(ctx, 0, 0, w, 9, '#5c3c24', '#22313a', '#7d532d');
    const lanX = Math.round(w * 0.50);
    r(ctx, lanX, 9, 2, 9, '#22313a');
    outlineBox(ctx, lanX - 4, 18, 10, 11, '#fce07c', '#22313a');
    ctx.fillStyle = 'rgba(255, 232, 130, 0.16)';
    ctx.fillRect(lanX - 14, 14, 30, 24);
    // Sunlit stall window
    outlineBox(ctx, 14, 16, 36, 26, '#9fd4ed', '#4d321c');
    r(ctx, 31, 17, 2, 24, '#4d321c'); r(ctx, 15, 28, 34, 2, '#4d321c');
    // Wooden stall rail along mid-back
    r(ctx, 0, gy - 24, w, 4, '#5c3c24'); r(ctx, 0, gy - 23, w, 2, '#9c6e42');

    // Warm golden straw floor
    r(ctx, 0, gy - 2, w, h - gy + 2, '#e3be62');
    r(ctx, 0, gy - 2, w, 2, '#b8913b');
    for (let i = 0; i < 16; i++) r(ctx, 6 + (i * 19) % (w - 14), gy + 2 + (i % 4) * 4, 7, 1, i % 2 === 0 ? '#f7de8b' : '#b88f37');
    outlineBox(ctx, w - 42, gy - 22, 32, 20, '#ebd06a', '#5c3c24', '#fff0a8');
    r(ctx, w - 32, gy - 21, 1, 18, '#a87a32'); r(ctx, w - 20, gy - 21, 1, 18, '#a87a32');

    // Wall Thermometer Gauge
    const tx = w - 20, ty = 14;
    outlineBox(ctx, tx, ty, 10, 34, '#fbf7ef', '#22313a');
    const temp = !playing ? 0.68 : ok ? Math.max(0.28, 0.78 - clamp((k - 0.52) / 0.4, 0, 1) * 0.5) : Math.min(0.98, 0.68 + k * 0.34);
    const th = Math.round(28 * temp);
    r(ctx, tx + 3, ty + 31 - th, 4, th, temp > 0.6 ? '#e03c2c' : '#4ab55c');
    outlineBox(ctx, tx - 1, ty + 29, 12, 9, temp > 0.6 ? '#e03c2c' : '#4ab55c', '#22313a');

    // Hero-sized Spotted Calf!
    const calfX = Math.round(w * 0.38);
    const calfSick = playing && !ok && k > 0.38;
    const calfHappy = playing && ok && k > 0.62;
    drawCalf(ctx, calfX, gy + 3, calfSick, calfHappy, idleT);

    if (playing && ok) {
      if (k < 0.55) {
        const ring = Math.round((idleT * 18) % 14);
        ctx.strokeStyle = '#ff6b57'; ctx.lineWidth = 1;
        ctx.strokeRect(calfX + 12 - ring, gy - 16 - ring, ring * 2, ring * 2);
      }
      const vx = Math.round(w - 28 - easeOut(clamp(k / 0.58, 0, 1)) * (w * 0.28));
      blitAt(ctx, k < 0.58 && Math.floor(idleT * 10) % 2 === 0 ? 'woman_walk1' : 'woman_stand', vx, gy + 5, true, 1.25);
      outlineBox(ctx, vx - 13, gy - 9, 10, 8, '#ffffff', '#22313a');
      r(ctx, vx - 9, gy - 8, 2, 6, '#d93d2b'); r(ctx, vx - 11, gy - 6, 6, 2, '#d93d2b');
      if (k > 0.64) {
        drawBubble(ctx, calfX + 12, gy - 38, 'heart', idleT);
        drawSparkle(ctx, calfX - 12, gy - 30, idleT);
      }
    } else if (calfSick) {
      for (let i = 0; i < 3; i++) {
        const wy = gy - 26 - Math.round((idleT * 10 + i * 6) % 14);
        r(ctx, calfX + 6 + i * 6 + Math.round(Math.sin(idleT * 6 + i)), wy, 2, 4, '#ff5942');
      }
      drawBubble(ctx, calfX + 14, gy - 30, '!', idleT);
    }

  } else {
    // Cozy Wooden Hatchery Incubator Console with control knobs, dome lamp & hero-sized hatching Chicks!
    const tooHot = playing && !ok && k > 0.22;
    r(ctx, 0, 0, w, h, tooHot ? '#5e322a' : '#43525c');
    const bx = 18, bw = w - 38;
    // Wooden incubator cabinet frame + front control panel strip at bottom!
    outlineBox(ctx, bx - 4, 8, bw + 8, h - 14, '#8b5e34', '#22313a', '#ba8c5a');
    outlineBox(ctx, bx, 12, bw, gy - 6, tooHot ? '#6e3b30' : '#f4ece0', '#22313a');
    // Control knobs & LED status indicator on wooden base!
    for (let i = 0; i < 3; i++) outlineBox(ctx, bx + 10 + i * 16, gy + 9, 8, 8, '#3a4850', '#22313a', '#7c8c96');
    outlineBox(ctx, bx + bw - 26, gy + 10, 18, 6, tooHot ? '#e03c2c' : '#52c462', '#22313a');

    // Cozy golden straw nest inside incubator
    r(ctx, bx + 2, gy - 12, bw - 4, 16, '#d9a443');
    for (let i = 0; i < 18; i++) r(ctx, bx + 6 + (i * 15) % (bw - 14), gy - 10 + (i % 4) * 3, 7, 1, i % 2 === 0 ? '#f7d979' : '#9c6c24');

    // Dome Infrared Heat Lamp + warm glow beam
    const lx = Math.round(bx + bw / 2);
    r(ctx, lx - 1, 12, 2, 7, '#22313a');
    outlineBox(ctx, lx - 14, 18, 28, 8, '#3a4850', '#22313a', '#7c8c96');
    const bulbCol = tooHot ? (Math.floor(idleT * 12) % 2 === 0 ? '#ff3b24' : '#ff8a3d') : '#ffe278';
    r(ctx, lx - 9, 26, 18, 4, bulbCol);
    ctx.fillStyle = tooHot ? 'rgba(255, 65, 38, 0.28)' : 'rgba(255, 228, 118, 0.26)';
    ctx.beginPath(); ctx.moveTo(lx - 10, 30); ctx.lineTo(bx + 6, gy - 4); ctx.lineTo(bx + bw - 6, gy - 4); ctx.lineTo(lx + 10, 30); ctx.fill();

    // Side Thermometer Gauge
    const tx = w - 14;
    outlineBox(ctx, tx, 14, 9, 48, '#fbf7ef', '#22313a');
    const heat = tooHot ? Math.min(1, 0.55 + k * 0.55) : 0.52 + Math.sin(idleT * 2) * 0.03;
    const hh = Math.round(40 * heat);
    r(ctx, tx + 2, 58 - hh, 5, hh, tooHot ? '#e03c2c' : '#f0a832');

    // 4 Hero-sized Eggs wobbling & hatching into adorable hopping Chicks!
    for (let i = 0; i < 4; i++) {
      const ex = Math.round(bx + 20 + i * ((bw - 40) / 3));
      const ey = gy - 2;
      if (playing && ok && k > 0.46 + i * 0.08) {
        drawChick(ctx, ex, ey, idleT, i);
      } else {
        const wob = playing && ok && k > 0.14 ? Math.round(Math.sin(idleT * 26 + i * 2) * 1.5) : 0;
        const crack = (playing && ok && k > 0.32) || (tooHot && k > 0.55);
        drawEgg(ctx, ex, ey, wob, tooHot && k > 0.45, crack);
        if (tooHot && k > 0.48) {
          const sp = (idleT * 1.4 + i * 0.25) % 1;
          r(ctx, ex - 2 + Math.round(Math.sin(sp * 6 + i) * 3), ey - 22 - sp * 16, 4, 4, `rgba(60, 48, 44, ${(1 - sp) * 0.72})`);
        }
      }
    }
    // Crisp glass highlight reflection streak
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(bx + 6, 16, 4, 24);
    ctx.fillRect(bx + 12, 16, 2, 14);

    if (playing && ok && k > 0.72) {
      drawBubble(ctx, lx, 48, 'heart', idleT);
      drawSparkle(ctx, bx + 24, 44, idleT);
      drawSparkle(ctx, bx + bw - 24, 48, idleT + 1.2);
    } else if (tooHot && k > 0.56) {
      drawBubble(ctx, lx, 48, '!', idleT);
    }
  }
}

export class StakesGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;         // current round index (0..2)
    this.qi = 0;         // question index within round (0..3)
    this.round = STAKES_ROUNDS[0];
    this.cards = [];     // 4 randomized STAKES_LEVELS scenarios for this round
    this.results = [];   // boolean[] per question in round
    this.deckOrder = null;
    this.attempt = 0;
    this.choice = null;  // 'A' | 'B'
    this.phase = 'idle'; // 'idle' | 'anim' | 'done' | 'summary'
    this.animT = 0;
    this.idleT = 0;
    this.raf = 0;
    this.lastFrame = 0;
    this.tested = null;
    this.roundEarned = 0;
    this.animStart = 0;
    this.pendingEv = null;
    onSpritesReady(() => this.draw());
  }

  stopAnim() {
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
  }

  startLoop() {
    if (this.raf || this.phase === 'summary') return;
    this.lastFrame = performance.now();
    const tick = (now) => {
      if (!this.canvas || !this.canvas.isConnected) { this.raf = 0; return; }
      const dt = Math.min(0.1, (now - this.lastFrame) / 1000);
      if (dt >= 0.032) {
        this.lastFrame = now;
        this.idleT += dt;
        if (this.phase === 'anim') {
          const dur = 1950;
          this.animT = Math.min(1, (now - this.animStart) / dur);
          if (this.animT >= 1) {
            const ev = this.pendingEv;
            this.tested = ev;
            this.results[this.qi] = !!(ev && ev.pass);
            this.phase = 'done';
            this.raf = 0;
            this.render();
            return;
          }
        }
        this.draw();
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  makeShuffledDeck() {
    const order = STAKES_LEVELS.map((_, idx) => idx);
    let s = ((Date.now() ^ (this.attempt * 2654435761)) >>> 0) || 1;
    const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let j = order.length - 1; j > 0; j--) {
      const k = Math.floor(rand() * (j + 1));
      [order[j], order[k]] = [order[k], order[j]];
    }
    return order;
  }

  load(i, reshuffle = false) {
    this.stopAnim();
    this.li = Math.max(0, Math.min(STAKES_ROUNDS.length - 1, i));
    this.round = STAKES_ROUNDS[this.li];
    this.attempt += 1;
    if (!this.deckOrder || reshuffle) this.deckOrder = this.makeShuffledDeck();
    this.cards = drawStakesRound(this.li, Date.now() + this.attempt * 97, this.deckOrder);
    this.qi = 0;
    this.lv = this.cards[0];
    this.results = [];
    this.choice = null;
    this.phase = 'idle';
    this.animT = 0;
    this.tested = null;
    this.roundEarned = 0;
    this.pendingEv = null;
    this.render();
  }

  nextQuestion() {
    if (this.qi + 1 < this.cards.length) {
      this.stopAnim();
      this.qi += 1;
      this.lv = this.cards[this.qi];
      this.choice = null;
      this.phase = 'idle';
      this.animT = 0;
      this.tested = null;
      this.pendingEv = null;
      this.render();
    } else {
      // Round complete: require 4/4 right to pass!
      this.stopAnim();
      const right = this.results.filter(Boolean).length;
      const passed = right === this.cards.length;
      this.roundEarned = passed ? this.host.recordPass('stakes', this.round.id, 3, 10) : 0;
      this.phase = 'summary';
      this.render();
    }
  }

  render() {
    const rdTitle = isEn() ? this.round.titleEn : this.round.title;
    const dots = this.cards.map((_, idx) => {
      const done = idx < this.results.length;
      const cls = done ? (this.results[idx] ? ' ok' : ' bad') : (idx === this.qi && this.phase !== 'summary' ? ' cur' : '');
      return `<span class="stk-dot${cls}"></span>`;
    }).join('');

    if (this.phase === 'summary') {
      const right = this.results.filter(Boolean).length;
      const total = this.cards.length;
      const passed = right === total;
      const last = this.li === STAKES_ROUNDS.length - 1;
      const st = [0, 1, 2].map((k) => `<span class="o-star${passed && k < 3 ? ' on' : ''}"></span>`).join('');
      const coinSpan = this.roundEarned > 0 ? `<span class="o-coins">+${this.roundEarned} ${spriteImgHTML('u_coin', 16, 16)}</span>` : '';
      this.host.updateHeader(this.li, STAKES_ROUNDS.length, `${rdTitle} · ${right}/${total}`);

      const review = this.cards.map((c, idx) => {
        const ok = this.results[idx];
        const t = isEn() ? c.titleEn : c.title;
        const note = ok ? (isEn() ? c.goodEn : c.good) : (isEn() ? c.badEn : c.bad);
        return `<div class="stk-sum-row ${ok ? 'ok' : 'bad'}"><b>${ok ? '✓' : '✕'} ${t}</b><span>${note}</span></div>`;
      }).join('');

      const nextBtn = passed
        ? (last
          ? `<button class="btn primary big ready" id="stk-to-rl">${tr('Vai a 2. Robot pastore ➜', 'Go to 2. Sheepdog ➜')}</button>`
          : `<button class="btn primary big ready" id="stk-next-round">${tr('Prossimo giro ➜', 'Next round ➜')}</button>`)
        : `<button class="btn primary big" id="stk-retry-round">${tr('Riprova (nuovo ordine)', 'Retry (reshuffle)')}</button>`;

      this.mount.innerHTML =
        `<div class="stk-progress"><span>${rdTitle}</span><span class="stk-dots">${dots}</span><span><b>${right}/${total}</b></span></div>` +
        '<div class="stk-summary">' +
          `<div class="o-res-top"><span class="o-stars">${st}</span><span><b>${passed ? tr('Giro superato! 4/4!', 'Round cleared! 4/4!') : tr(`Hai fatto ${right}/${total}: servono 4/4!`, `Scored ${right}/${total}: need 4/4!`)}</b></span>${coinSpan}</div>` +
          `<div class="stk-sum-list">${review}</div>` +
        '</div>' +
        '<div class="s-bottom"><div class="s-actions">' +
          (passed ? `<button class="btn big" id="stk-retry-round">${tr('Rigioca', 'Replay')}</button>` : '') +
          nextBtn +
        '</div></div>';

      this.canvas = null;
      this.mount.querySelector('#stk-retry-round')?.addEventListener('click', () => this.load(this.li, true));
      this.mount.querySelector('#stk-next-round')?.addEventListener('click', () => this.host.load(this.li + 1));
      this.mount.querySelector('#stk-to-rl')?.addEventListener('click', () => this.host.openOption('rl'));
      return;
    }

    const lv = this.lv;
    const title = isEn() ? lv.titleEn : lv.title;
    const story = isEn() ? lv.storyEn : lv.story;
    const optA = isEn() ? lv.optAEn : lv.optA;
    const optB = isEn() ? lv.optBEn : lv.optB;
    this.host.updateHeader(this.li, STAKES_ROUNDS.length, `${rdTitle} · ${this.qi + 1}/${this.cards.length}`);

    const badgeA = this.choice === 'A' ? lv.heavy : this.choice === 'B' ? lv.light : '?';
    const badgeB = this.choice === 'B' ? lv.heavy : this.choice === 'A' ? lv.light : '?';
    const clsA = this.choice === 'A' ? 'heavy' : this.choice === 'B' ? 'light' : '';
    const clsB = this.choice === 'B' ? 'heavy' : this.choice === 'A' ? 'light' : '';
    const locked = this.phase === 'anim' || this.phase === 'done';

    let resHTML = tr(
      'Tocca quale dei due errori deve avere la penalità più pesante, poi premi Prova!',
      'Tap which mistake should carry the heavier loss penalty, then tap Test AI!',
    );
    if (this.tested && this.phase === 'done') {
      const ev = this.tested;
      const note = ev.pass ? (isEn() ? lv.goodEn : lv.good) : (isEn() ? lv.badEn : lv.bad);
      resHTML = `<div class="o-res-top"><span class="stk-verdict ${ev.pass ? 'ok' : 'bad'}">${ev.pass ? tr('✓ Giusto!', '✓ Right!') : tr('✕ Sbagliato!', '✕ Missed!')}</span><span><b>${title}</b></span></div>` +
        `<div class="o-res-note">${note}</div>`;
    } else if (this.phase === 'anim') {
      resHTML = tr('Simulazione in corso… guarda cosa succede!', 'Simulating… watch what happens!');
    }

    const isLastQ = this.qi === this.cards.length - 1;
    const nextLbl = isLastQ ? tr('Vedi risultato', 'See result') : tr('Prossimo scenario ➜', 'Next scenario ➜');

    this.mount.innerHTML =
      `<div class="stk-progress"><span>${tr('Domanda', 'Question')} <b>${this.qi + 1}/${this.cards.length}</b></span><span class="stk-dots">${dots}</span><span class="stk-req">${tr('Obiettivo: 4/4', 'Goal: 4/4')}</span></div>` +
      `<div class="stk-story"><b>${title}:</b> ${story}</div>` +
      '<div class="stk-chart-wrap stk-scene-wrap"><canvas id="stk-canvas"></canvas></div>' +
      '<div class="stk-pick-row">' +
        `<button class="btn stk-pick ${clsA}" id="stk-pick-a" ${locked ? 'disabled' : ''}>` +
          `<span class="stk-loss-badge ${clsA}">${tr('Perdita', 'Loss')}: <b>${badgeA}</b></span>` +
          `<span class="stk-pick-lbl">${optA}</span>` +
        '</button>' +
        `<button class="btn stk-pick ${clsB}" id="stk-pick-b" ${locked ? 'disabled' : ''}>` +
          `<span class="stk-loss-badge ${clsB}">${tr('Perdita', 'Loss')}: <b>${badgeB}</b></span>` +
          `<span class="stk-pick-lbl">${optB}</span>` +
        '</button>' +
      '</div>' +
      '<div class="s-bottom">' +
        `<div class="o-result">${resHTML}</div>` +
        '<div class="s-actions">' +
          (this.phase === 'done'
            ? `<button class="btn primary big ready" id="stk-next">${nextLbl}</button>`
            : `<button class="btn olive big" id="stk-test" ${!this.choice || this.phase === 'anim' ? 'disabled' : ''}>${tr('Metti alla prova', 'Test AI')}</button>`) +
        '</div>' +
      '</div>';

    this.canvas = this.mount.querySelector('#stk-canvas');
    this.mount.querySelector('#stk-pick-a')?.addEventListener('click', () => this.pick('A'));
    this.mount.querySelector('#stk-pick-b')?.addEventListener('click', () => this.pick('B'));
    this.mount.querySelector('#stk-test')?.addEventListener('click', () => this.runTest());
    this.mount.querySelector('#stk-next')?.addEventListener('click', () => this.nextQuestion());

    this.draw();
    this.startLoop();
  }

  pick(side) {
    if (this.phase !== 'idle') return;
    this.choice = side;
    this.animT = 0;
    this.tested = null;
    this.render();
  }

  runTest() {
    if (!this.choice || this.phase !== 'idle') return;
    this.stopAnim();
    this.pendingEv = evaluateStakes(this.lv, this.choice);
    this.phase = 'anim';
    this.animT = 0;
    this.animStart = performance.now();
    this.tested = null;
    this.render();
  }

  draw() {
    if (!this.canvas || !this.lv) return;
    const rect = this.canvas.getBoundingClientRect();
    const w = 196;
    const h = clamp(Math.round(w * (rect.height / Math.max(1, rect.width))), 108, 138);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    const ctx = this.canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    drawScene(ctx, w, h, this.lv, this.phase, this.choice, this.animT, this.idleT);
  }
}
