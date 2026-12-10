// Station 5 · Tab 2: Loss Choice — Illustrated Farming Scenarios (12 levels).
// For each real-world farm story, the player sees an illustrated pixel-art scene and chooses
// WHICH of the two mistakes should carry the heavier loss penalty (-10/-12/-15 vs -1/-2).
// Clicking either button swaps the heavy & light loss penalties; tapping Test plays a cute
// pixel-art animation showing what happens under that loss function! No emoji.
import { fitPixelCanvas } from '../pixel.js';
import { spriteImgHTML } from '../weighing/sprites.js';
import { tr, isEn } from '../i18n.js';

export function stakesHelpHTML() {
  return tr(
    '<h2>Soglia e rischi · Quale errore pesa di più?</h2>' +
    '<p>Nella vita reale <b>non tutti gli errori costano uguale</b>! Leggi la storia della fattoria e guarda la scena.</p>' +
    '<p>Tocca uno dei due pulsanti in basso per assegnare la <b>penalità più pesante</b> (es. <b>-10</b> invece di <b>-2</b>) all\'errore più grave. Puoi scambiarli quando vuoi, poi premi <b>Metti alla prova</b> per vedere cosa succede!</p>',
    '<h2>Stakes & Loss · Which Mistake Hurts More?</h2>' +
    '<p>In real life, <b>not all mistakes cost the same</b>! Read the farm story and look at the scene.</p>' +
    '<p>Tap one of the two buttons below to assign the <b>heavier loss penalty</b> (e.g. <b>-10</b> instead of <b>-2</b>) to the worse mistake. Tap either button to swap weights, then hit <b>Test AI</b> to watch what happens!</p>',
  );
}

// Each scenario has:
// - scene: visual renderer key
// - heavy / light: the two asymmetric loss numbers shown as swappable badges
// - answer: 'A' | 'B' (which mistake SHOULD get the heavy loss!)
// - optA / optB: short mistake labels for the two buttons
// - goodNote / badNote: cute outcome explanation after the animation plays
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

export function evaluateStakes(lv, choice) {
  const pass = choice === lv.answer;
  const stars = pass ? 3 : 0;
  return { choice, pass, stars, expected: lv.answer };
}

// ------------------------------------------------------------------ Cute Pixel-Art Scene & Outcome Animations
function drawFarmer(ctx, x, y, happy = true) {
  ctx.fillStyle = '#22313a'; ctx.fillRect(x - 6, y - 22, 12, 22);
  ctx.fillStyle = '#d9a443'; ctx.fillRect(x - 8, y - 25, 16, 4); ctx.fillRect(x - 5, y - 28, 10, 4); // straw hat
  ctx.fillStyle = '#f1c9aa'; ctx.fillRect(x - 4, y - 21, 8, 7); // face
  ctx.fillStyle = '#3f7696'; ctx.fillRect(x - 5, y - 14, 10, 9); // overalls
  ctx.fillStyle = '#5c3c24'; ctx.fillRect(x - 5, y - 5, 4, 5); ctx.fillRect(x + 1, y - 5, 4, 5); // boots
  if (!happy) { ctx.fillStyle = '#c93f32'; ctx.fillRect(x - 1, y - 34, 3, 5); ctx.fillRect(x - 1, y - 28, 3, 2); }
}

function drawScene(ctx, w, h, lv, phase, choice, t) {
  // phase: 'idle' | 'anim' | 'done'; t in [0..1]
  const ok = choice === lv.answer;
  const playing = phase !== 'idle';
  const k = playing ? t : 0;
  const gy = Math.round(h * 0.74);

  // Sky + ground base (themed per scene)
  const night = lv.scene === 'wolf' || lv.scene === 'coop';
  const stormy = lv.scene === 'storm';
  ctx.fillStyle = night ? '#24344d' : stormy ? '#5d7485' : '#85c4e2';
  ctx.fillRect(0, 0, w, h);
  if (night) {
    ctx.fillStyle = '#f5e6a4';
    ctx.fillRect(w - 38, 14, 14, 14);
    ctx.fillStyle = '#24344d';
    ctx.fillRect(w - 33, 14, 10, 10);
  }
  ctx.fillStyle = night ? '#38633e' : '#63a34e';
  ctx.fillRect(0, gy, w, h - gy);
  ctx.fillStyle = night ? '#2c5031' : '#538c41';
  ctx.fillRect(0, gy, w, 4);

  const sc = lv.scene;

  if (sc === 'wolf') {
    // Barn + fence + sheep + trail-cam + wolf!
    ctx.fillStyle = '#8f3a2a'; ctx.fillRect(w - 64, gy - 44, 52, 44);
    ctx.fillStyle = '#5c3c24'; ctx.fillRect(w - 68, gy - 50, 60, 8);
    // Sheep inside pen
    const sx = w - 88 + (playing && !ok ? Math.sin(k * 20) * 6 : 0);
    ctx.fillStyle = '#fbf7ef'; ctx.fillRect(sx - 10, gy - 14, 18, 10);
    ctx.fillStyle = '#22313a'; ctx.fillRect(sx + 6, gy - 14, 6, 7);
    // Trail-cam pole
    ctx.fillStyle = '#5c3c24'; ctx.fillRect(w * 0.44, gy - 44, 4, 44);
    ctx.fillStyle = '#3a4850'; ctx.fillRect(w * 0.44 - 5, gy - 48, 14, 9);
    // Camera flash if good!
    if (playing && ok) {
      ctx.fillStyle = (Math.floor(k * 10) % 2 === 0) ? '#f5ca63' : '#c93f32';
      ctx.fillRect(w * 0.44 - 2, gy - 46, 8, 5);
      // Light cone
      ctx.fillStyle = 'rgba(245, 202, 99, 0.35)';
      ctx.beginPath(); ctx.moveTo(w * 0.44, gy - 43); ctx.lineTo(24, gy); ctx.lineTo(w * 0.42, gy); ctx.fill();
      drawFarmer(ctx, Math.round(w * 0.56), gy, true);
    }
    // Wolf moves in or flees!
    const wx = playing ? (ok ? Math.max(12, w * 0.28 - k * 65) : w * 0.22 + k * (w * 0.44)) : w * 0.24;
    ctx.fillStyle = '#48545c'; ctx.fillRect(wx - 12, gy - 16, 22, 11);
    ctx.fillStyle = '#22313a'; ctx.fillRect(wx + 6, gy - 21, 9, 8); ctx.fillRect(wx - 10, gy - 6, 4, 6); ctx.fillRect(wx + 4, gy - 6, 4, 6);
    ctx.fillStyle = '#f5ca63'; ctx.fillRect(wx + 11, gy - 19, 2, 2);
  } else if (sc === 'crates') {
    // Strawberry patch on left + farmer + stacked crates on right
    for (let i = 0; i < 6; i++) {
      const bx = 22 + i * 24;
      ctx.fillStyle = '#3d7d3a'; ctx.fillRect(bx, gy - 12, 16, 12);
      ctx.fillStyle = (!playing || ok || i < 2) ? '#d94832' : '#735834'; // turn brown/spoiled if bad!
      ctx.fillRect(bx + 3, gy - 9, 4, 4); ctx.fillRect(bx + 9, gy - 6, 4, 4);
    }
    drawFarmer(ctx, Math.round(w * 0.50), gy, !playing || ok);
    // Crates stack!
    const crateCount = playing ? (ok ? 5 : 2) : 3;
    for (let i = 0; i < crateCount; i++) {
      const cx = Math.round(w * 0.66 + (i % 2) * 34);
      const cy = gy - 18 - Math.floor(i / 2) * 18;
      ctx.fillStyle = '#a87a45'; ctx.fillRect(cx, cy, 28, 16);
      ctx.strokeStyle = '#5c3c24'; ctx.lineWidth = 2; ctx.strokeRect(cx, cy, 28, 16);
      if (playing && (i < 3 || !ok)) {
        ctx.fillStyle = '#d94832';
        ctx.fillRect(cx + 4, cy + 3, 5, 5); ctx.fillRect(cx + 12, cy + 4, 5, 5); ctx.fillRect(cx + 20, cy + 3, 5, 5);
      }
    }
    if (playing && !ok) {
      // Hot sun + squished strawberries piling on ground!
      ctx.fillStyle = '#f5ca63'; ctx.fillRect(w - 36, 10, 22, 22);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = '#9c3124';
        ctx.fillRect(w * 0.62 + i * 12, gy - 3, 8, 4);
      }
    }
  } else if (sc === 'storm') {
    // Dark storm clouds + lightning + farm battery indicator + greenhouse
    const cloudX = playing ? 20 + k * 70 : 18;
    ctx.fillStyle = '#384652';
    ctx.fillRect(cloudX, 14, 78, 22); ctx.fillRect(cloudX + 14, 6, 48, 16);
    if (playing && Math.floor(k * 8) % 2 === 1) {
      ctx.fillStyle = '#f5e25d';
      ctx.fillRect(cloudX + 34, 36, 6, 18); ctx.fillRect(cloudX + 30, 52, 8, 14);
    }
    // Battery meter box on left
    const bx = 26, by = gy - 52;
    ctx.fillStyle = '#22313a'; ctx.fillRect(bx, by, 34, 48); ctx.fillRect(bx + 10, by - 5, 14, 5);
    const charge = playing ? (ok ? 0.85 : Math.max(0.06, 0.45 - k * 0.42)) : 0.55;
    ctx.fillStyle = charge > 0.4 ? '#52b862' : '#d94832';
    const bh = Math.round(40 * charge);
    ctx.fillRect(bx + 4, by + 44 - bh, 26, bh);
    // Barn on right — lit warm if ok, dark blackout if bad!
    ctx.fillStyle = '#9c4332'; ctx.fillRect(w - 92, gy - 46, 66, 46);
    ctx.fillStyle = '#5c3c24'; ctx.fillRect(w - 96, gy - 54, 74, 10);
    ctx.fillStyle = (!playing || ok) ? '#f5ca63' : '#263238';
    ctx.fillRect(w - 78, gy - 32, 16, 14); ctx.fillRect(w - 50, gy - 32, 16, 14);
  } else if (sc === 'mail') {
    // Inbox screen + flying vet envelope (red cross) + trash can
    ctx.fillStyle = '#fbf7ef'; ctx.fillRect(22, 18, w * 0.52, h - 36);
    ctx.strokeStyle = '#22313a'; ctx.lineWidth = 2; ctx.strokeRect(22, 18, w * 0.52, h - 36);
    ctx.fillStyle = '#3e6d7d'; ctx.fillRect(22, 18, w * 0.52, 14);
    // Trash can on right
    const tx = w - 62, ty = gy - 32;
    ctx.fillStyle = '#55626a'; ctx.fillRect(tx, ty, 30, 32);
    ctx.fillStyle = '#22313a'; ctx.fillRect(tx - 3, ty - 4, 36, 5);
    // Vet envelope with red cross
    const ex = playing ? (ok ? 40 + k * 24 : 50 + k * (tx - 54)) : 46;
    const ey = playing ? (ok ? 44 : 44 + k * (ty - 42)) : 46;
    ctx.fillStyle = '#fff'; ctx.fillRect(ex, ey, 34, 22);
    ctx.strokeStyle = '#22313a'; ctx.strokeRect(ex, ey, 34, 22);
    ctx.fillStyle = '#c93f32'; ctx.fillRect(ex + 15, ey + 5, 4, 12); ctx.fillRect(ex + 11, ey + 9, 12, 4);
  } else if (sc === 'bridge') {
    // River valley + wooden bridge + hay truck!
    ctx.fillStyle = '#4c9ec4'; ctx.fillRect(w * 0.28, gy + 4, w * 0.44, h - gy);
    const cracked = playing && !ok && k > 0.45;
    ctx.fillStyle = '#8b5e34';
    if (!cracked) {
      ctx.fillRect(w * 0.25, gy - 4, w * 0.50, 9);
    } else {
      ctx.fillRect(w * 0.25, gy - 4, w * 0.20, 9);
      ctx.fillRect(w * 0.55, gy - 4, w * 0.20, 9);
    }
    // Truck driving across
    const tx = playing ? (ok ? 24 + k * (w - 92) : 24 + Math.min(k, 0.5) * (w * 0.72)) : 26;
    const ty = cracked ? gy - 10 + (k - 0.45) * 35 : gy - 20;
    const loadH = (playing && !ok) ? 26 : 12;
    ctx.fillStyle = '#e5be5c'; ctx.fillRect(tx, ty - loadH + 6, 30, loadH); // hay bales
    ctx.fillStyle = '#d94832'; ctx.fillRect(tx + 28, ty - 4, 18, 16); // cab
    ctx.fillStyle = '#22313a'; ctx.fillRect(tx + 4, ty + 10, 10, 10); ctx.fillRect(tx + 32, ty + 10, 10, 10);
  } else if (sc === 'mushroom') {
    // Feast table + basket + scanner beam + edible & red-spotted mushroom
    ctx.fillStyle = '#a87a45'; ctx.fillRect(20, gy - 20, w - 40, 20);
    // Basket on right
    ctx.fillStyle = '#c99449'; ctx.fillRect(w - 86, gy - 44, 52, 24);
    ctx.strokeStyle = '#5c3c24'; ctx.strokeRect(w - 86, gy - 44, 52, 24);
    // Edible brown mushroom
    ctx.fillStyle = '#755033'; ctx.fillRect(54, gy - 36, 18, 10);
    ctx.fillStyle = '#efe2c4'; ctx.fillRect(60, gy - 26, 6, 6);
    // Red spotted toxic mushroom moving either away (ok) or into basket (bad)!
    const mx = playing ? (ok ? 105 - k * 45 : 105 + k * (w - 172)) : 105;
    const my = playing && ok ? gy - 36 - Math.sin(k * Math.PI) * 26 : gy - 36;
    ctx.fillStyle = '#d94832'; ctx.fillRect(mx, my, 20, 11);
    ctx.fillStyle = '#fff'; ctx.fillRect(mx + 4, my + 3, 3, 3); ctx.fillRect(mx + 12, my + 5, 3, 3);
    ctx.fillStyle = '#efe2c4'; ctx.fillRect(mx + 7, my + 11, 6, 7);
    if (playing && !ok && k > 0.7) drawFarmer(ctx, w - 34, gy, false);
  } else if (sc === 'drone') {
    // Crops row + 1 weed + flying drone
    for (let i = 0; i < 6; i++) {
      const cx = 26 + i * 44;
      ctx.fillStyle = i === 4 ? '#9c6e2b' : '#439448';
      ctx.fillRect(cx, gy - 16, 16, 16);
    }
    const dx = playing ? 30 + k * (w - 90) : w * 0.48;
    const dy = 26 + Math.sin(k * 8) * 3;
    ctx.fillStyle = '#3a4850'; ctx.fillRect(dx - 14, dy, 28, 7);
    ctx.fillStyle = '#89c4e1'; ctx.fillRect(dx - 18, dy - 4, 10, 3); ctx.fillRect(dx + 8, dy - 4, 10, 3);
    // Spray stream: everywhere if bad, only over weed (i=4) if ok!
    if (playing && (!ok || Math.abs(dx - (26 + 4 * 44)) < 28)) {
      ctx.fillStyle = 'rgba(245, 202, 99, 0.55)';
      ctx.fillRect(dx - 8, dy + 8, 16, gy - dy - 10);
    }
  } else if (sc === 'truck') {
    // Market stall on right + road + truck
    ctx.fillStyle = '#6c777d'; ctx.fillRect(0, gy - 2, w, 24);
    ctx.fillStyle = '#d94832'; ctx.fillRect(w - 74, gy - 46, 56, 12); // stall awning
    ctx.fillStyle = '#fbf7ef'; ctx.fillRect(w - 70, gy - 34, 48, 32);
    if (playing && !ok && k > 0.5) {
      // Closed gate sign!
      ctx.fillStyle = '#c93f32'; ctx.fillRect(w - 64, gy - 24, 36, 14);
      ctx.fillStyle = '#fff'; ctx.font = '700 8px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(tr('CHIUSO', 'CLOSED'), w - 46, gy - 14);
    }
    const tx = playing ? (ok ? 20 + k * (w - 135) : 20 + k * (w * 0.34)) : 28;
    ctx.fillStyle = '#3f7696'; ctx.fillRect(tx, gy - 24, 38, 18);
    ctx.fillStyle = '#22313a'; ctx.fillRect(tx + 4, gy - 8, 9, 9); ctx.fillRect(tx + 25, gy - 8, 9, 9);
  } else if (sc === 'coop') {
    // Wooden coop + door (closed early if ok, wide open with fox if bad)
    ctx.fillStyle = '#a87a45'; ctx.fillRect(w - 106, gy - 54, 84, 54);
    ctx.fillStyle = '#734b24'; ctx.fillRect(w - 112, gy - 62, 96, 10);
    const doorClosed = playing && ok && k > 0.25;
    ctx.fillStyle = doorClosed ? '#6b4724' : '#1b2229';
    ctx.fillRect(w - 92, gy - 28, 22, 28);
    // Fox sneaking from left
    const fx = playing ? (ok ? 24 + Math.sin(k * 6) * 14 : 24 + k * (w - 130)) : 32;
    ctx.fillStyle = '#d96b27'; ctx.fillRect(fx, gy - 15, 22, 11);
    ctx.fillStyle = '#fff'; ctx.fillRect(fx - 6, gy - 13, 8, 6); // fluffy tail tip
    ctx.fillStyle = '#22313a'; ctx.fillRect(fx + 18, gy - 14, 4, 3);
  } else if (sc === 'milk') {
    // Dairy shop counter + milk bottles
    ctx.fillStyle = '#e8dec8'; ctx.fillRect(24, gy - 22, w - 48, 22);
    const bottles = playing ? (ok ? 3 : 8) : 5;
    for (let i = 0; i < bottles; i++) {
      const bx = 38 + i * 28;
      ctx.fillStyle = (playing && !ok && i >= 3) ? '#b8c98f' : '#ffffff'; // sour greenish tint if over-ordered!
      ctx.fillRect(bx, gy - 44, 14, 22);
      ctx.fillStyle = '#4c9ec4'; ctx.fillRect(bx + 2, gy - 48, 10, 5);
    }
    drawFarmer(ctx, w - 40, gy, !playing || ok);
  } else if (sc === 'calf') {
    // Little calf + smart collar + vet
    const cx = w * 0.42;
    ctx.fillStyle = '#8b5e34'; ctx.fillRect(cx - 18, gy - 24, 34, 18);
    ctx.fillStyle = '#fbf7ef'; ctx.fillRect(cx - 10, gy - 20, 10, 8);
    ctx.fillStyle = '#22313a'; ctx.fillRect(cx - 16, gy - 6, 4, 6); ctx.fillRect(cx + 10, gy - 6, 4, 6);
    // Collar blinks red when alerting
    ctx.fillStyle = (playing && ok && Math.floor(k * 10) % 2 === 0) ? '#f5ca63' : '#c93f32';
    ctx.fillRect(cx + 12, gy - 23, 5, 10);
    if (playing && ok) {
      drawFarmer(ctx, Math.round(w * 0.72 - k * 34), gy, true);
    } else if (playing && !ok) {
      // Fever sweat waves above calf
      ctx.fillStyle = '#d94832';
      ctx.fillRect(cx + 14, gy - 36 - (Math.floor(k * 8) % 4), 4, 8);
    }
  } else {
    // Egg incubator + heat lamp + eggs / chicks!
    ctx.fillStyle = '#d9cdb8'; ctx.fillRect(46, gy - 32, w - 92, 32);
    ctx.strokeStyle = '#5c3c24'; ctx.lineWidth = 2; ctx.strokeRect(46, gy - 32, w - 92, 32);
    // Heat lamp above
    const tooHot = playing && !ok;
    ctx.fillStyle = tooHot ? '#e03e28' : '#f5ca63';
    ctx.fillRect(w / 2 - 14, 14, 28, 12);
    ctx.fillStyle = tooHot ? 'rgba(224, 62, 40, 0.28)' : 'rgba(245, 202, 99, 0.22)';
    ctx.beginPath(); ctx.moveTo(w / 2 - 12, 26); ctx.lineTo(54, gy - 20); ctx.lineTo(w - 54, gy - 20); ctx.lineTo(w / 2 + 12, 26); ctx.fill();
    for (let i = 0; i < 4; i++) {
      const ex = 74 + i * 44;
      if (playing && ok && k > 0.5) {
        // Cute yellow chicks hatched!
        ctx.fillStyle = '#f5ca63'; ctx.fillRect(ex, gy - 42, 14, 12);
        ctx.fillStyle = '#d96b27'; ctx.fillRect(ex + 13, gy - 37, 4, 3);
        ctx.fillStyle = '#22313a'; ctx.fillRect(ex + 9, gy - 39, 2, 2);
      } else {
        ctx.fillStyle = tooHot ? '#8f4536' : '#fbf7ef';
        ctx.fillRect(ex, gy - 42, 13, 16);
      }
    }
  }
}

export class StakesGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
    this.choice = null; // 'A' | 'B'
    this.phase = 'idle'; // 'idle' | 'anim' | 'done'
    this.animT = 0;
    this.raf = 0;
    this.tested = null;
  }

  stopAnim() {
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
  }

  load(i) {
    this.stopAnim();
    this.li = i;
    this.lv = STAKES_LEVELS[i];
    this.choice = null;
    this.phase = 'idle';
    this.animT = 0;
    this.tested = null;
    this.render();
  }

  render() {
    const lv = this.lv;
    const title = isEn() ? lv.titleEn : lv.title;
    const story = isEn() ? lv.storyEn : lv.story;
    const optA = isEn() ? lv.optAEn : lv.optA;
    const optB = isEn() ? lv.optBEn : lv.optB;
    this.host.updateHeader(this.li, STAKES_LEVELS.length, title);

    // Loss badges swap dynamically depending on which mistake the player picked as heavier!
    const badgeA = this.choice === 'A' ? lv.heavy : this.choice === 'B' ? lv.light : '?';
    const badgeB = this.choice === 'B' ? lv.heavy : this.choice === 'A' ? lv.light : '?';
    const clsA = this.choice === 'A' ? 'heavy' : this.choice === 'B' ? 'light' : '';
    const clsB = this.choice === 'B' ? 'heavy' : this.choice === 'A' ? 'light' : '';

    let resHTML = tr(
      'Tocca quale dei due errori deve avere la penalità più pesante, poi premi Prova!',
      'Tap which mistake should carry the heavier loss penalty, then tap Test AI!',
    );
    if (this.tested && this.phase === 'done') {
      const ev = this.tested;
      const st = [0, 1, 2].map((k) => `<span class="o-star${k < ev.stars ? ' on' : ''}"></span>`).join('');
      const coinSpan = ev.earned > 0 ? `<span class="o-coins">+${ev.earned} ${spriteImgHTML('u_coin', 16, 16)}</span>` : '';
      const note = ev.pass ? (isEn() ? lv.goodEn : lv.good) : (isEn() ? lv.badEn : lv.bad);
      resHTML = `<div class="o-res-top"><span class="o-stars">${st}</span><span><b>${ev.pass ? tr('Scelta giusta!', 'Right loss!') : tr('Riprova!', 'Try swapping!')}</b></span>${coinSpan}</div>` +
        `<div class="o-res-note">${note}</div>`;
    } else if (this.phase === 'anim') {
      resHTML = tr('Simulazione in corso… guarda cosa succede!', 'Simulating… watch what happens!');
    }

    const last = this.li === STAKES_LEVELS.length - 1;
    const canNext = !last && this.host.isLevelOpen('stakes', this.li + 1);

    this.mount.innerHTML =
      `<div class="stk-story"><b>${title}:</b> ${story}</div>` +
      '<div class="stk-chart-wrap stk-scene-wrap"><canvas id="stk-canvas"></canvas></div>' +
      '<div class="stk-pick-row">' +
        `<button class="btn stk-pick ${clsA}" id="stk-pick-a" ${this.phase === 'anim' ? 'disabled' : ''}>` +
          `<span class="stk-loss-badge ${clsA}">${tr('Perdita', 'Loss')}: <b>${badgeA}</b></span>` +
          `<span class="stk-pick-lbl">${optA}</span>` +
        '</button>' +
        `<button class="btn stk-pick ${clsB}" id="stk-pick-b" ${this.phase === 'anim' ? 'disabled' : ''}>` +
          `<span class="stk-loss-badge ${clsB}">${tr('Perdita', 'Loss')}: <b>${badgeB}</b></span>` +
          `<span class="stk-pick-lbl">${optB}</span>` +
        '</button>' +
      '</div>' +
      '<div class="s-bottom">' +
        `<div class="o-result">${resHTML}</div>` +
        '<div class="s-actions">' +
          `<button class="btn olive big" id="stk-test" ${!this.choice || this.phase === 'anim' ? 'disabled' : ''}>${tr('Metti alla prova', 'Test AI')}</button>` +
          `<button class="btn primary big${canNext ? ' ready' : ''}" id="stk-next" ${canNext ? '' : 'disabled'}>${tr('Avanti', 'Next')}</button>` +
        '</div>' +
      '</div>';

    this.canvas = this.mount.querySelector('#stk-canvas');
    this.mount.querySelector('#stk-pick-a')?.addEventListener('click', () => this.pick('A'));
    this.mount.querySelector('#stk-pick-b')?.addEventListener('click', () => this.pick('B'));
    this.mount.querySelector('#stk-test')?.addEventListener('click', () => this.runTest());
    this.mount.querySelector('#stk-next')?.addEventListener('click', () => { if (this.li + 1 < STAKES_LEVELS.length) this.host.load(this.li + 1); });

    this.draw();
  }

  pick(side) {
    if (this.phase === 'anim') return;
    this.choice = side;
    this.phase = 'idle';
    this.animT = 0;
    this.tested = null;
    this.render();
  }

  runTest() {
    if (!this.choice || this.phase === 'anim') return;
    this.stopAnim();
    const ev = evaluateStakes(this.lv, this.choice);
    this.phase = 'anim';
    this.animT = 0;
    this.tested = null;
    this.render();

    const start = performance.now();
    const dur = 1150;
    const step = (now) => {
      this.animT = Math.min(1, (now - start) / dur);
      this.draw();
      if (this.animT < 1) {
        this.raf = requestAnimationFrame(step);
      } else {
        this.raf = 0;
        let earned = 0;
        if (ev.pass) earned = this.host.recordPass('stakes', this.lv.id, ev.stars, 6);
        this.tested = { ...ev, earned };
        this.phase = 'done';
        this.render();
      }
    };
    this.raf = requestAnimationFrame(step);
  }

  draw() {
    if (!this.canvas) return;
    const { ctx, W: w, H: h } = fitPixelCanvas(this.canvas);
    drawScene(ctx, w, h, this.lv, this.phase, this.choice, this.animT);
  }
}
