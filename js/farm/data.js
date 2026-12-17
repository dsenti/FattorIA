// Capstone Game: "La mia fattoria" / "My Farm" — Data, Economy, Upgrade Tracks, Crops,
// Threat Compatibility Rules, Consulting Bank, Harvest Decision Trees & Save Sanitization.
// Zero raw emoji; 100% bilingual IT / EN via tr() / isEn().
import { CONFIG } from '../config.js';
import { tr, isEn } from '../i18n.js';

export const FARM_VERSION = 1;

// Up to 2 perspective fields flanking the central farmhouse lane.
// Field 1 is free; Field 2 costs 14,000 coins and starts from scratch!
export const MAX_FIELDS = 2;
export const FIELD_COSTS = [0, 14000];

export const CONSULTING_REWARD = 600;
export const CONSULTING_PENALTY = 200;
export const FUNGUS_SPRAY_COST = 35;
export const FALSE_ALARM_PENALTY = 35;

// ------------------------------------------------------------------ Crops (unlocked PER FIELD)
// Higher crops yield much more money, bring trickier birds (earmuffs, sunglasses, both) & multi-strain
// fungi + compound soil shapes, and use deeper Decision Trees (1 -> 2 -> 3 -> 4 gates) at harvest!
export const CROPS = [
  {
    id: 'wheat',
    name: 'Grano tenero', nameEn: 'Soft Wheat',
    unlockCost: 0,
    seedCost: 0,
    baseYield: 2200,
    color: '#e5be52', accent: '#b8862d',
    birds: ['crow'],
    fungusStrains: 1,
    soilComplexity: 1,
    desc: 'Coltura semplice: attira solo corvi comuni e muffa leggera. Albero raccolto: 1 cancello.',
    descEn: 'Starter crop: attracts only basic crows and mild mold. Harvest tree: 1 gate.',
    tree: {
      gates: [
        { id: 0, yes: { leaf: 'prime' }, no: { leaf: 'feed' }, sol: 'q_big' },
      ],
      questions: [
        { id: 'q_big', label: 'Chicco grande?', labelEn: 'Large grain?' },
        { id: 'q_dry', label: 'Chicco asciutto?', labelEn: 'Dry kernel?' },
        { id: 'q_straw', label: 'Gambo corto?', labelEn: 'Short stalk?' },
        { id: 'q_pale', label: 'Colore pallido?', labelEn: 'Pale husk?' },
        { id: 'q_twin', label: 'Spiga doppia?', labelEn: 'Twin spike?' },
      ],
      outputs: [
        { id: 'prime', label: 'Farina Extra', labelEn: 'Prime Flour', color: '#e8b948', rule: 'Chicchi grandi', ruleEn: 'Large grains' },
        { id: 'feed', label: 'Crusca', labelEn: 'Animal Feed', color: '#a87d4b', rule: 'Chicchi piccoli', ruleEn: 'Small grains' },
      ],
      batch: [
        { traits: { q_big: true, q_straw: true, q_pale: false, q_twin: false }, target: 'prime', tag: 'G+' },
        { traits: { q_big: true, q_straw: false, q_pale: true, q_twin: true }, target: 'prime', tag: 'G+' },
        { traits: { q_big: true, q_straw: false, q_pale: false, q_twin: false }, target: 'prime', tag: 'G+' },
        { traits: { q_big: false, q_straw: true, q_pale: false, q_twin: true }, target: 'feed', tag: 'g-' },
        { traits: { q_big: false, q_straw: false, q_pale: true, q_twin: false }, target: 'feed', tag: 'g-' },
        { traits: { q_big: false, q_straw: true, q_pale: true, q_twin: false }, target: 'feed', tag: 'g-' },
      ],
    },
  },
  {
    id: 'straw',
    name: 'Fragole di bosco', nameEn: 'Wild Strawberries',
    unlockCost: 9500,
    seedCost: 400,
    baseYield: 5400,
    color: '#e0483a', accent: '#4ca362',
    birds: ['crow', 'earmuff'],
    fungusStrains: 2,
    soilComplexity: 2,
    desc: 'Attira storni con cuffie antirumore e 2 ceppi di fungo! Albero raccolto: 2 cancelli.',
    descEn: 'Attracts earmuff starlings (ignore sound!) and 2 fungus strains. Harvest tree: 2 gates.',
    tree: {
      gates: [
        { id: 0, yes: { gate: 1 }, no: { leaf: 'compost' }, sol: 'q_intact' },
        { id: 1, yes: { leaf: 'prime' }, no: { leaf: 'jam' }, sol: 'q_ripe' },
      ],
      questions: [
        { id: 'q_intact', label: 'Frutto integro?', labelEn: 'Intact berry?' },
        { id: 'q_ripe', label: 'Rosso maturo?', labelEn: 'Ripe red?' },
        { id: 'q_big', label: 'Calibro gigante?', labelEn: 'Giant size?' },
        { id: 'q_leaf', label: 'Con fogliolina?', labelEn: 'Has green cap?' },
        { id: 'q_round', label: 'Forma tonda?', labelEn: 'Round shape?' },
      ],
      outputs: [
        { id: 'prime', label: 'Cestino Extra', labelEn: 'Prime Punnet', color: '#e0483a', rule: 'Integre e mature', ruleEn: 'Intact & ripe' },
        { id: 'jam', label: 'Confettura', labelEn: 'Berry Jam', color: '#d88438', rule: 'Integre acerbe', ruleEn: 'Intact unripe' },
        { id: 'compost', label: 'Compost', labelEn: 'Compost', color: '#708262', rule: 'Beccate / rovinate', ruleEn: 'Pecked / damaged' },
      ],
      batch: [
        { traits: { q_intact: true, q_ripe: true, q_big: true, q_leaf: true, q_round: false }, target: 'prime', tag: 'F*' },
        { traits: { q_intact: true, q_ripe: true, q_big: false, q_leaf: false, q_round: true }, target: 'prime', tag: 'F*' },
        { traits: { q_intact: true, q_ripe: false, q_big: true, q_leaf: false, q_round: true }, target: 'jam', tag: 'J' },
        { traits: { q_intact: true, q_ripe: false, q_big: false, q_leaf: true, q_round: false }, target: 'jam', tag: 'J' },
        { traits: { q_intact: false, q_ripe: true, q_big: true, q_leaf: true, q_round: true }, target: 'compost', tag: 'X' },
        { traits: { q_intact: false, q_ripe: false, q_big: false, q_leaf: false, q_round: false }, target: 'compost', tag: 'X' },
      ],
    },
  },
  {
    id: 'grape',
    name: 'Uva del Matese', nameEn: 'Matese Grapes',
    unlockCost: 24000,
    seedCost: 900,
    baseYield: 12500,
    color: '#7a49a5', accent: '#569862',
    birds: ['crow', 'earmuff', 'shades'],
    fungusStrains: 2,
    soilComplexity: 3,
    desc: 'Arrivano anche gazze con occhiali da sole (ignorano il laser)! Albero raccolto: 3 cancelli.',
    descEn: 'Sunglasses magpies join in (ignore laser!), plus circular soil pockets. Harvest tree: 3 gates.',
    tree: {
      gates: [
        { id: 0, yes: { gate: 1 }, no: { gate: 2 }, sol: 'q_clean' },
        { id: 1, yes: { leaf: 'reserve' }, no: { leaf: 'juice' }, sol: 'q_sweet' },
        { id: 2, yes: { leaf: 'vinegar' }, no: { leaf: 'compost' }, sol: 'q_firm' },
      ],
      questions: [
        { id: 'q_clean', label: 'Senza muffa?', labelEn: 'Mold-free?' },
        { id: 'q_sweet', label: 'Molto zuccherina?', labelEn: 'High sugar?' },
        { id: 'q_firm', label: 'Acino sodo?', labelEn: 'Firm skin?' },
        { id: 'q_big', label: 'Grappolo lungo?', labelEn: 'Long cluster?' },
        { id: 'q_seedless', label: 'Senza semi?', labelEn: 'Seedless?' },
        { id: 'q_dark', label: 'Buccia scura?', labelEn: 'Dark skin?' },
      ],
      outputs: [
        { id: 'reserve', label: 'Riserva DOC', labelEn: 'DOC Reserve', color: '#7a49a5', rule: 'Sana e dolce', ruleEn: 'Clean & sweet' },
        { id: 'juice', label: 'Succo d\'uva', labelEn: 'Grape Juice', color: '#4f86b8', rule: 'Sana poco dolce', ruleEn: 'Clean, mild sugar' },
        { id: 'vinegar', label: 'Aceto rustico', labelEn: 'Rustic Vinegar', color: '#b86843', rule: 'Macchiata ma soda', ruleEn: 'Spotted but firm' },
        { id: 'compost', label: 'Scarto', labelEn: 'Reject', color: '#6b7768', rule: 'Macchiata e molle', ruleEn: 'Spotted & soft' },
      ],
      batch: [
        { traits: { q_clean: true, q_sweet: true, q_firm: true, q_big: true, q_seedless: false, q_dark: true }, target: 'reserve', tag: 'R+' },
        { traits: { q_clean: true, q_sweet: true, q_firm: false, q_big: false, q_seedless: true, q_dark: false }, target: 'reserve', tag: 'R+' },
        { traits: { q_clean: true, q_sweet: false, q_firm: true, q_big: false, q_seedless: false, q_dark: true }, target: 'juice', tag: 'S' },
        { traits: { q_clean: true, q_sweet: false, q_firm: false, q_big: true, q_seedless: true, q_dark: false }, target: 'juice', tag: 'S' },
        { traits: { q_clean: false, q_sweet: true, q_firm: true, q_big: false, q_seedless: true, q_dark: true }, target: 'vinegar', tag: 'A' },
        { traits: { q_clean: false, q_sweet: false, q_firm: true, q_big: true, q_seedless: false, q_dark: false }, target: 'vinegar', tag: 'A' },
        { traits: { q_clean: false, q_sweet: true, q_firm: false, q_big: true, q_seedless: false, q_dark: true }, target: 'compost', tag: 'X' },
        { traits: { q_clean: false, q_sweet: false, q_firm: false, q_big: false, q_seedless: true, q_dark: false }, target: 'compost', tag: 'X' },
      ],
    },
  },
  {
    id: 'saffron',
    name: 'Zafferano alpino', nameEn: 'Alpine Saffron',
    unlockCost: 58000,
    seedCost: 2000,
    baseYield: 28000,
    color: '#b44ac4', accent: '#e0392a',
    birds: ['crow', 'earmuff', 'shades', 'vip'],
    fungusStrains: 3,
    soilComplexity: 4,
    desc: 'Oro rosso! Corvi VIP con cuffie + occhiali, 3 ceppi di fungo e albero raccolto a 4 cancelli!',
    descEn: 'Red gold! VIP ravens with earmuffs + shades, 3 fungus strains & a 4-gate harvest tree!',
    tree: {
      gates: [
        { id: 0, yes: { gate: 1 }, no: { leaf: 'compost' }, sol: 'q_pure' },
        { id: 1, yes: { gate: 2 }, no: { gate: 3 }, sol: 'q_long' },
        { id: 2, yes: { leaf: 'gold' }, no: { leaf: 'culinary' }, sol: 'q_dry' },
        { id: 3, yes: { leaf: 'tea' }, no: { leaf: 'compost' }, sol: 'q_aroma' },
      ],
      questions: [
        { id: 'q_pure', label: 'Senza polline?', labelEn: 'Pollen-free?' },
        { id: 'q_long', label: 'Stimma lungo?', labelEn: 'Long stigma?' },
        { id: 'q_dry', label: 'Essiccato al top?', labelEn: 'Perfectly dried?' },
        { id: 'q_aroma', label: 'Aroma intenso?', labelEn: 'Rich aroma?' },
        { id: 'q_petal', label: 'Con petalo viola?', labelEn: 'Purple petal?' },
        { id: 'q_thick', label: 'Filo spesso?', labelEn: 'Thick thread?' },
      ],
      outputs: [
        { id: 'gold', label: 'Oro Rosso DOP', labelEn: 'Red Gold Tin', color: '#d93829', rule: 'Puro, lungo, secco', ruleEn: 'Pure, long, dry' },
        { id: 'culinary', label: 'Grado Cucina', labelEn: 'Culinary Grade', color: '#e59a38', rule: 'Puro, lungo, fresco', ruleEn: 'Pure, long, fresh' },
        { id: 'tea', label: 'Tisana Alpina', labelEn: 'Herbal Tea', color: '#9c59b6', rule: 'Puro, corto, aromatico', ruleEn: 'Pure, short, aromatic' },
        { id: 'compost', label: 'Scarto', labelEn: 'Reject', color: '#6b7768', rule: 'Impuro o senza aroma', ruleEn: 'Impure or flat' },
      ],
      batch: [
        { traits: { q_pure: true, q_long: true, q_dry: true, q_aroma: true, q_petal: false, q_thick: true }, target: 'gold', tag: 'Z*' },
        { traits: { q_pure: true, q_long: true, q_dry: true, q_aroma: false, q_petal: true, q_thick: false }, target: 'gold', tag: 'Z*' },
        { traits: { q_pure: true, q_long: true, q_dry: false, q_aroma: true, q_petal: true, q_thick: true }, target: 'culinary', tag: 'C' },
        { traits: { q_pure: true, q_long: true, q_dry: false, q_aroma: false, q_petal: false, q_thick: false }, target: 'culinary', tag: 'C' },
        { traits: { q_pure: true, q_long: false, q_dry: true, q_aroma: true, q_petal: false, q_thick: true }, target: 'tea', tag: 'T' },
        { traits: { q_pure: true, q_long: false, q_dry: false, q_aroma: true, q_petal: true, q_thick: false }, target: 'tea', tag: 'T' },
        { traits: { q_pure: true, q_long: false, q_dry: true, q_aroma: false, q_petal: true, q_thick: true }, target: 'compost', tag: 'X' },
        { traits: { q_pure: false, q_long: true, q_dry: true, q_aroma: true, q_petal: false, q_thick: false }, target: 'compost', tag: 'X' },
      ],
    },
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// ------------------------------------------------------------------ Unified Bird Deterrent System (Lv 0..5)
//   Lv 0: None (farmer runs onto field by hand)
//   Lv 1: Digital Pop-up Scarecrow (manual 1-click remote, no AI yet; scares 'crow')
//   Lv 2: AI Sonic Deterrent (first AI camera + 5-slot empty Training Set! Slow ~1.7s lands-first scan; scares 'crow' & 'shades')
//   Lv 3: Fast Laser-Sonic Turret (Dual Laser + Sound scares 'crow', 'earmuff' & 'shades'; fast ~0.38s touchdown scan; 7 memory slots)
//   Lv 4: Pre-Landing Sky Radar AI (mid-air interception BEFORE landing = 0% crop loss! Scares ALL incl. 'vip'; 9 memory slots)
//   Lv 5: Autonomous Guardian Drone (pre-trained foundation model intercepts 100% of ALL birds mid-air with zero fine-tuning!)
export const BIRD_TYPES = {
  crow: {
    id: 'crow',
    name: 'Corvo comune', nameEn: 'Common Crow',
    scaredBy: ['scarecrow', 'sound', 'laser', 'sky_interceptor', 'drone'],
    immuneNote: '', immuneNoteEn: '',
  },
  earmuff: {
    id: 'earmuff',
    name: 'Storno con cuffie', nameEn: 'Earmuff Starling',
    scaredBy: ['laser', 'sky_interceptor', 'drone'],
    immuneNote: 'Ha le cuffie: ignora spaventapasseri e suono! Potenzia a Torretta Laser-Sonora (Lv 3+).',
    immuneNoteEn: 'Wearing earmuffs: ignores scarecrow & sound! Upgrade to Fast Laser-Sonic Turret (Lv 3+).',
  },
  shades: {
    id: 'shades',
    name: 'Gazza con occhiali', nameEn: 'Sunglasses Magpie',
    scaredBy: ['sound', 'sky_interceptor', 'drone'],
    immuneNote: 'Ha gli occhiali scuri: serve l\'onda sonora (Lv 2+) o il Radar/Drone!',
    immuneNoteEn: 'Wearing sunglasses: needs sonic deterrent (Lv 2+) or Sky Radar/Drone!',
  },
  vip: {
    id: 'vip',
    name: 'Corvo VIP (cuffie + occhiali)', nameEn: 'VIP Raven (earmuffs + shades)',
    scaredBy: ['sky_interceptor', 'drone'],
    immuneNote: 'Cuffie + occhiali da sole! Serve Radar Pre-Atterraggio (Lv 4) o Drone Guardiano (Lv 5)!',
    immuneNoteEn: 'Earmuffs + sunglasses! Needs Pre-Landing Sky Radar (Lv 4) or Guardian Drone (Lv 5)!',
  },
};

export const DEFENSE_TOOLS = [
  { id: 'scarecrow', minLv: 1, name: 'Spaventapasseri', nameEn: 'Scarecrow' },
  { id: 'sound', minLv: 2, name: 'Altoparlante IA', nameEn: 'AI Sonic Speaker' },
  { id: 'laser', minLv: 3, name: 'Laser-Sonoro', nameEn: 'Laser-Sonic Turret' },
  { id: 'sky_interceptor', minLv: 4, name: 'Radar Aereo IA', nameEn: 'Sky Radar AI' },
  { id: 'drone', minLv: 5, name: 'Drone Guardiano', nameEn: 'Guardian Drone' },
];

// Pick the best unlocked defense tool on `field` that actually scares `birdType`.
export function bestDefenseForBird(birdDefenseLv, birdType) {
  const b = BIRD_TYPES[birdType];
  if (!b) return null;
  const owned = DEFENSE_TOOLS.filter((d) => birdDefenseLv >= d.minLv).map((d) => d.id);
  for (let i = owned.length - 1; i >= 0; i--) {
    if (b.scaredBy.includes(owned[i])) return owned[i];
  }
  return null;
}

// ------------------------------------------------------------------ Per-Field Upgrade Tracks
// Every field starts at level 0 across all tracks!
export const UPGRADE_TRACKS = [
  {
    id: 'seeder',
    cat: 'machines',
    name: 'Semina', nameEn: 'Seeding',
    tiers: [
      { cost: 0, name: 'Semina pianta per pianta', nameEn: 'Plant-by-Plant Hand Sowing', desc: '16 clic a mano pianta per pianta ad ogni stagione.', descEn: '16 manual taps plant-by-plant every season.' },
      { cost: 2400, name: 'Trattore seminatore', nameEn: 'Seeder Tractor', desc: '1 solo clic invia il trattore a seminare tutte le 16 piante!', descEn: '1 tap sends the tractor to sow all 16 plants quickly!' },
      { cost: 7500, name: 'Robot seminatore IA', nameEn: 'Auto-Seeder Robot', desc: 'Semina da solo all\'istante a inizio stagione (+velocità)!', descEn: 'Automatically sows all plants at season start (+season speed)!' },
    ],
  },
  {
    id: 'birdDefense',
    cat: 'birds',
    name: 'Sistema Anti-Uccelli & IA', nameEn: 'Bird Deterrent & AI System',
    tiers: [
      { cost: 0, name: 'Contadino a piedi', nameEn: 'Farmer on Foot', desc: 'Nessun impianto: clicca l\'uccello e il contadino corre a cacciarlo a mano.', descEn: 'No device: tap a bird and the farmer runs over to shoo it by hand.' },
      { cost: 2000, name: 'Spaventapasseri digitale', nameEn: 'Digital Pop-up Scarecrow', desc: 'Comando manuale rapido (1 clic senza impegnare il contadino; scaccia i corvi).', descEn: '1-click manual remote trigger (frees the farmer; scares common crows).' },
      { cost: 6800, name: 'Altoparlante Smart IA (5 slot)', nameEn: 'AI Sonic Deterrent (5 slots)', desc: 'Fotocamera IA (Training Set vuoto 0/5): clicca gli uccelli "?" o i falsi allarmi per addestrarlo! (Scansione dopo l\'atterraggio).', descEn: 'AI camera (starts with 0/5 Training Set): click "?" missed birds or false alarms to train it! (Scans after landing).' },
      { cost: 14500, name: 'Torretta Laser-Sonora Rapida (7 slot)', nameEn: 'Fast Laser-Sonic Turret (7 slots)', desc: 'Reazione istantanea all\'atterraggio + Laser e Suono (scaccia cuffie e occhiali) + 7 slot memoria!', descEn: 'Fast touchdown reaction + Dual Laser & Sound (scares earmuffs & shades) + 7 memory slots!' },
      { cost: 27000, name: 'Radar Aereo Pre-Atterraggio (9 slot)', nameEn: 'Pre-Landing Sky Radar AI (9 slots)', desc: 'Intercetta gli uccelli IN VOLO prima che tocchino terra (0 danni, anche VIP!) + 9 slot memoria!', descEn: 'Intercepts recognized birds MID-AIR before they even land (0 crop loss, incl. VIP!) + 9 memory slots!' },
      { cost: 52000, name: 'Drone Guardiano Autonomo', nameEn: 'Autonomous Guardian Drone', desc: 'Modello fondazionale pre-addestrato: intercetta in volo il 100% degli uccelli senza addestramento!', descEn: 'Pre-trained foundation model: intercepts 100% of all birds mid-air automatically!' },
    ],
  },
  {
    id: 'fungicide',
    cat: 'fungus',
    name: 'Fungicidi (Ambra / Viola / Smeraldo)', nameEn: 'Fungicides (Amber / Violet / Emerald)',
    tiers: [
      { cost: 0, name: 'Fungicida Ambra', nameEn: 'Amber Fungicide', desc: 'Elimina solo il fungo Ambra (1 dose, raggio base).', descEn: 'Cures Amber fungus only (1 dose, base spray radius).' },
      { cost: 4500, name: 'Fungicida Viola (+Ambra)', nameEn: 'Violet Fungicide (+Amber)', desc: 'Sblocca il fungicida Viola per Fragole e Uva + raggio ampio!', descEn: 'Unlocks Violet fungicide for Strawberries & Grapes + wider spray!' },
      { cost: 11500, name: 'Fungicida Smeraldo (Tutti e 3)', nameEn: 'Emerald Fungicide (All 3)', desc: 'Sblocca tutti e 3 i fungicidi (Ambra + Viola + Smeraldo) per lo Zafferano!', descEn: 'Unlocks all 3 fungicides (Amber + Violet + Emerald) for Saffron!' },
    ],
  },
  {
    id: 'fungusLab',
    cat: 'fungus',
    name: 'Laboratorio funghi e Robot', nameEn: 'Fungus Lab & Rover',
    tiers: [
      { cost: 0, name: 'Vetrino rumoroso', nameEn: 'Noisy Slide Kit', desc: '3 misure con rumore alto nel grafico dei cluster.', descEn: '3 noisy measurements in the spore clustering plot.' },
      { cost: 3200, name: 'Spettrometro preciso', nameEn: 'Precision Spectrometer', desc: 'Sblocca 4 assi puliti con pochissimo rumore!', descEn: 'Unlocks 4 crisp axes with very low measurement noise!' },
      { cost: 12500, name: 'Robot fungicida IA', nameEn: 'Auto-Fungicide Rover', desc: 'Analizza i cluster e spruzza il fungicida giusto in automatico!', descEn: 'Automatically clusters spores & sprays outbreaks without clicking!' },
    ],
  },
  {
    id: 'soilProbe',
    cat: 'soil',
    name: 'Sensori del suolo', nameEn: 'Soil Sensors',
    tiers: [
      { cost: 0, name: 'Sensore a picchetto', nameEn: 'Basic Stake Sensor', desc: '6 sensori: la misura impiega qualche secondo (~2.8s).', descEn: '6 soil sensors: each reading takes a few seconds (~2.8s).' },
      { cost: 2800, name: 'Sensore digitale rapido', nameEn: 'Fast Digital Sensor', desc: '9 sensori più ampi con misura molto più veloce (~1.0s)!', descEn: '9 wider-range sensors with much faster readings (~1.0s)!' },
      { cost: 7200, name: 'Multi-sensore istantaneo', nameEn: 'Instant Multi-Sensor', desc: '13 sensori ad ampio raggio con lettura quasi istantanea!', descEn: '13 wide-radius sensors with nearly instantaneous readings!' },
    ],
  },
  {
    id: 'irrigation',
    cat: 'soil',
    name: 'Impianto irrigazione', nameEn: 'Irrigation System',
    tiers: [
      { cost: 0, name: 'Tubo singolo (1 linea)', nameEn: 'Basic Hose (1 line)', desc: '1 confine rettilineo manuale per irrigare.', descEn: '1 straight boundary line for manual watering.' },
      { cost: 3200, name: 'Irrigatori multi-zona', nameEn: 'Circles & Multi-Lines', desc: 'Fino a 3 linee + 2 cerchi per isole e curve (acqua -40% costo!).', descEn: 'Up to 3 lines + 2 circles for islands & wavy zones (-40% water cost!).' },
      { cost: 11500, name: 'Irrigazione IA autonoma', nameEn: 'Auto-Drip AI Irrigation', desc: 'Rileva e irriga solo le zone secche in totale autonomia!', descEn: 'Detects & waters dry pockets automatically with zero clicks!' },
    ],
  },
  {
    id: 'fertilizer',
    cat: 'soil',
    name: 'Spandiconcime', nameEn: 'Fertilizer System',
    tiers: [
      { cost: 0, name: 'Spaglio base (1 linea)', nameEn: 'Basic Spreader (1 line)', desc: '1 confine rettilineo manuale per concimare.', descEn: '1 straight boundary line for manual fertilizing.' },
      { cost: 3400, name: 'Micro-dosatore multi-zona', nameEn: 'Multi-Zone Micro-Doser', desc: 'Fino a 3 linee + 2 cerchi per isole e curve (concime -40% costo!).', descEn: 'Up to 3 lines + 2 circles for islands & wavy zones (-40% fertilizer cost!).' },
      { cost: 12000, name: 'Fertirrigazione IA autonoma', nameEn: 'Auto-Fertilizer Rover', desc: 'Nutre automaticamente solo le piante carenti senza clic!', descEn: 'Automatically feeds nutrient-poor zones with zero clicks!' },
    ],
  },
  {
    id: 'autoSorter',
    cat: 'machines',
    name: 'Smistamento raccolto', nameEn: 'Harvest Sorter',
    tiers: [
      { cost: 0, name: 'Albero manuale', nameEn: 'Manual Decision Tree', desc: 'Costruisci l\'albero di decisione a fine stagione (fino a ×1.5).', descEn: 'Build the harvest decision tree at season end (up to ×1.5).' },
      { cost: 9800, name: 'Smistatore ottico IA', nameEn: 'AI Optical Auto-Sorter', desc: 'Smista automaticamente il raccolto al 100% (×1.5 garantito)!', descEn: 'Automatically grades 100% of this field\'s harvest (×1.5 payout)!' },
    ],
  },
];

export const TRACK_BY_ID = Object.fromEntries(UPGRADE_TRACKS.map((t) => [t.id, t]));

// Soil sensor specs per soilProbe upgrade tier (0..2):
// Lv 0 takes ~2.8s to produce a reading; Lv 1 takes ~1.0s; Lv 2 is nearly instantaneous (0.14s)!
export const SOIL_PROBE_SPECS = [
  { count: 6, radius: 0.08, readMs: 2800 },
  { count: 9, radius: 0.125, readMs: 1000 },
  { count: 13, radius: 0.17, readMs: 140 },
];

// Additional field (Field #2) can only be purchased after completing at least 1 whole season!
export function canUnlockAdditionalFields(farm) {
  return (farm?.totalHarvests || 0) >= 1;
}

// ------------------------------------------------------------------ Automation & Speed Math
export function fieldAutomationScore(field) {
  if (!field || !field.upgrades) return 0;
  const u = field.upgrades;
  let pts = 0;
  if (u.seeder >= 2) pts += 1;
  if (u.birdDefense >= 5 || (u.birdDefense >= 2 && (field.birdModel?.accuracy || 0) >= 0.72)) pts += 1;
  if (u.fungusLab >= 2) pts += 1;
  if (u.irrigation >= 2) pts += 1;
  if (u.fertilizer >= 2) pts += 1;
  if (u.autoSorter >= 1) pts += 1;
  return pts; // 0 .. 6
}

// Base growing season is ~124s (all manual), accelerated down to ~45s by automation & winter curve fitting!
export function seasonDurationSec(farm, winterSpeedBonus = 0) {
  const owned = farm.fields.filter((f) => f.owned);
  const denom = farm.part2Unlocked ? 6 : 4.5;
  const avgAuto = owned.length
    ? Math.min(1, owned.reduce((s, f) => s + fieldAutomationScore(f), 0) / (owned.length * denom))
    : 0;
  const factor = 1 + avgAuto * 1.15 + winterSpeedBonus;
  return Math.max(42, Math.round(124 / factor));
}

// ------------------------------------------------------------------ Dynamic Per-Harvest Waiting-Truck Variants
// Every harvest brings slightly different buyer trucks to the sorting barn so players must inspect
// which trucks are waiting at the chutes and choose the matching filter(s) for that batch!
function buildHarvestVariantBatch(gates, questions) {
  const paths = [];
  const walk = (node, constraints) => {
    if (node.leaf) {
      paths.push({ leaf: node.leaf, constraints });
      return;
    }
    const g = gates[node.gate];
    walk(g.yes, [...constraints, { qid: g.sol, val: true }]);
    walk(g.no, [...constraints, { qid: g.sol, val: false }]);
  };
  walk({ gate: 0 }, []);

  const batch = [];
  paths.forEach((p, pIdx) => {
    const fixed = Object.fromEntries(p.constraints.map((c) => [c.qid, c.val]));
    const count = paths.length === 2 ? 3 : (paths.length === 5 && p.leaf === 'compost' ? 1 : 2);
    for (let k = 0; k < count; k++) {
      const traits = {};
      questions.forEach((q, qi) => {
        if (Object.prototype.hasOwnProperty.call(fixed, q.id)) {
          traits[q.id] = fixed[q.id];
        } else if (k === 0) {
          traits[q.id] = ((qi + pIdx) % 2) === 0;
        } else if (k === 1) {
          traits[q.id] = ((qi + pIdx) % 2) !== 0;
        } else {
          traits[q.id] = qi < 2;
        }
      });
      batch.push({ traits, target: p.leaf, tag: `${p.leaf.slice(0, 2).toUpperCase()}${k + 1}` });
    }
  });
  return batch;
}

export const HARVEST_TREE_VARIANTS = {
  wheat: [
    {
      id: 'w_flour',
      gates: [{ id: 0, yes: { leaf: 'prime' }, no: { leaf: 'feed' }, sol: 'q_big' }],
      outputs: [
        { id: 'prime', label: 'Farina Extra', labelEn: 'Prime Flour', color: '#e8b948', rule: 'Chicchi grandi', ruleEn: 'Large grains' },
        { id: 'feed', label: 'Crusca', labelEn: 'Animal Feed', color: '#a87d4b', rule: 'Chicchi piccoli', ruleEn: 'Small grains' },
      ],
    },
    {
      id: 'w_silo',
      gates: [{ id: 0, yes: { leaf: 'silo' }, no: { leaf: 'dryer' }, sol: 'q_dry' }],
      outputs: [
        { id: 'silo', label: 'Silo Stoccaggio', labelEn: 'Dry Grain Silo', color: '#3e8ab8', rule: 'Chicchi asciutti', ruleEn: 'Dry kernels' },
        { id: 'dryer', label: 'Essiccatoio', labelEn: 'Thermal Dryer', color: '#d97236', rule: 'Chicchi umidi', ruleEn: 'Damp kernels' },
      ],
    },
    {
      id: 'w_pasta',
      gates: [{ id: 0, yes: { leaf: 'semolina' }, no: { leaf: 'rustic' }, sol: 'q_pale' }],
      outputs: [
        { id: 'semolina', label: 'Semola Pasta', labelEn: 'Pasta Semolina', color: '#edd06b', rule: 'Chicchi chiari', ruleEn: 'Pale husk' },
        { id: 'rustic', label: 'Pane Rustico', labelEn: 'Rustic Loaf', color: '#8f5b34', rule: 'Chicchi ambrati', ruleEn: 'Dark amber husk' },
      ],
    },
    {
      id: 'w_seed',
      gates: [{ id: 0, yes: { leaf: 'seedbank' }, no: { leaf: 'prime' }, sol: 'q_twin' }],
      outputs: [
        { id: 'seedbank', label: 'Banca Semi', labelEn: 'Elite Seed Lot', color: '#4ca362', rule: 'Spiga doppia', ruleEn: 'Twin spike' },
        { id: 'prime', label: 'Mulino Comune', labelEn: 'Standard Mill', color: '#c99b3b', rule: 'Spiga singola', ruleEn: 'Single spike' },
      ],
    },
    {
      id: 'w_straw',
      gates: [{ id: 0, yes: { leaf: 'compact' }, no: { leaf: 'bale' }, sol: 'q_straw' }],
      outputs: [
        { id: 'compact', label: 'Granella Corta', labelEn: 'Short-Stalk Lot', color: '#d48c32', rule: 'Gambo corto', ruleEn: 'Short stalk' },
        { id: 'bale', label: 'Balle Paglia', labelEn: 'Straw Bedding', color: '#988c42', rule: 'Gambo lungo', ruleEn: 'Long stalk' },
      ],
    },
  ],
  straw: [
    {
      id: 's_classic',
      gates: [
        { id: 0, yes: { gate: 1 }, no: { leaf: 'compost' }, sol: 'q_intact' },
        { id: 1, yes: { leaf: 'prime' }, no: { leaf: 'jam' }, sol: 'q_ripe' },
      ],
      outputs: [
        { id: 'prime', label: 'Cestino Extra', labelEn: 'Prime Punnet', color: '#e0483a', rule: 'Integre e mature', ruleEn: 'Intact & ripe' },
        { id: 'jam', label: 'Confettura', labelEn: 'Berry Jam', color: '#d88438', rule: 'Integre acerbe', ruleEn: 'Intact unripe' },
        { id: 'compost', label: 'Compost', labelEn: 'Compost', color: '#708262', rule: 'Beccate / rovinate', ruleEn: 'Pecked / damaged' },
      ],
    },
    {
      id: 's_pastry',
      gates: [
        { id: 0, yes: { gate: 1 }, no: { leaf: 'compost' }, sol: 'q_intact' },
        { id: 1, yes: { leaf: 'pastry' }, no: { leaf: 'mini' }, sol: 'q_big' },
      ],
      outputs: [
        { id: 'pastry', label: 'Pasticceria XL', labelEn: 'Pastry XL Box', color: '#d6335c', rule: 'Integre e giganti', ruleEn: 'Intact & giant' },
        { id: 'mini', label: 'Coppetta Baby', labelEn: 'Mini Berry Cup', color: '#4b8ec2', rule: 'Integre piccole', ruleEn: 'Intact & small' },
        { id: 'compost', label: 'Compost', labelEn: 'Compost', color: '#708262', rule: 'Beccate / rovinate', ruleEn: 'Pecked / damaged' },
      ],
    },
    {
      id: 's_gift',
      gates: [
        { id: 0, yes: { gate: 1 }, no: { leaf: 'pickle' }, sol: 'q_ripe' },
        { id: 1, yes: { leaf: 'gift' }, no: { leaf: 'smoothie' }, sol: 'q_leaf' },
      ],
      outputs: [
        { id: 'gift', label: 'Cesto Regalo', labelEn: 'Gift Basket', color: '#c93b2b', rule: 'Mature con fogliolina', ruleEn: 'Ripe with green cap' },
        { id: 'smoothie', label: 'Frullato Fresco', labelEn: 'Smoothie Puree', color: '#e06397', rule: 'Mature senza foglia', ruleEn: 'Ripe without cap' },
        { id: 'pickle', label: 'Mostarda Verde', labelEn: 'Green Preserve', color: '#6fa843', rule: 'Acerbe verdi', ruleEn: 'Unripe green' },
      ],
    },
    {
      id: 's_gelato',
      gates: [
        { id: 0, yes: { gate: 1 }, no: { leaf: 'jam' }, sol: 'q_ripe' },
        { id: 1, yes: { leaf: 'gelato' }, no: { leaf: 'slice' }, sol: 'q_round' },
      ],
      outputs: [
        { id: 'gelato', label: 'Gelateria DOP', labelEn: 'Artisan Gelato', color: '#de456a', rule: 'Mature e tonde', ruleEn: 'Ripe & round' },
        { id: 'slice', label: 'Macedonia', labelEn: 'Fruit Salad Cut', color: '#e89438', rule: 'Mature a punta', ruleEn: 'Ripe & pointed' },
        { id: 'jam', label: 'Confettura', labelEn: 'Tart Berry Jam', color: '#7b9e48', rule: 'Acerbe verdi', ruleEn: 'Unripe green' },
      ],
    },
  ],
  grape: [
    {
      id: 'g_winery',
      gates: [
        { id: 0, yes: { gate: 1 }, no: { gate: 2 }, sol: 'q_clean' },
        { id: 1, yes: { leaf: 'reserve' }, no: { leaf: 'juice' }, sol: 'q_sweet' },
        { id: 2, yes: { leaf: 'vinegar' }, no: { leaf: 'compost' }, sol: 'q_firm' },
      ],
      outputs: [
        { id: 'reserve', label: 'Riserva DOC', labelEn: 'DOC Reserve', color: '#7a49a5', rule: 'Sana e dolce', ruleEn: 'Clean & sweet' },
        { id: 'juice', label: 'Succo d\'uva', labelEn: 'Grape Juice', color: '#4f86b8', rule: 'Sana poco dolce', ruleEn: 'Clean, mild sugar' },
        { id: 'vinegar', label: 'Aceto rustico', labelEn: 'Rustic Vinegar', color: '#b86843', rule: 'Macchiata ma soda', ruleEn: 'Spotted but firm' },
        { id: 'compost', label: 'Scarto', labelEn: 'Reject', color: '#6b7768', rule: 'Macchiata e molle', ruleEn: 'Spotted & soft' },
      ],
    },
    {
      id: 'g_table',
      gates: [
        { id: 0, yes: { gate: 1 }, no: { gate: 2 }, sol: 'q_clean' },
        { id: 1, yes: { leaf: 'table' }, no: { leaf: 'juice' }, sol: 'q_seedless' },
        { id: 2, yes: { leaf: 'grappa' }, no: { leaf: 'compost' }, sol: 'q_dark' },
      ],
      outputs: [
        { id: 'table', label: 'Uva da Tavola', labelEn: 'Table Grapes', color: '#4ca362', rule: 'Sana senza semi', ruleEn: 'Clean & seedless' },
        { id: 'juice', label: 'Mosto Pressato', labelEn: 'Pressed Must', color: '#4f86b8', rule: 'Sana con semi', ruleEn: 'Clean with seeds' },
        { id: 'grappa', label: 'Distilleria', labelEn: 'Pomace Still', color: '#9c6644', rule: 'Macchiata scura', ruleEn: 'Spotted & dark' },
        { id: 'compost', label: 'Scarto', labelEn: 'Reject', color: '#6b7768', rule: 'Macchiata chiara', ruleEn: 'Spotted & pale' },
      ],
    },
    {
      id: 'g_export',
      gates: [
        { id: 0, yes: { gate: 1 }, no: { gate: 2 }, sol: 'q_firm' },
        { id: 1, yes: { leaf: 'export' }, no: { leaf: 'table' }, sol: 'q_big' },
        { id: 2, yes: { leaf: 'raisin' }, no: { leaf: 'vinegar' }, sol: 'q_sweet' },
      ],
      outputs: [
        { id: 'export', label: 'Cassetta Export', labelEn: 'Export Crate', color: '#3a7ca5', rule: 'Soda e grappolo lungo', ruleEn: 'Firm & long cluster' },
        { id: 'table', label: 'Mercato Locale', labelEn: 'Local Basket', color: '#569862', rule: 'Soda e grappolo corto', ruleEn: 'Firm & short cluster' },
        { id: 'raisin', label: 'Uva Passa', labelEn: 'Sun Raisins', color: '#c9822b', rule: 'Morbida ma dolce', ruleEn: 'Soft & high sugar' },
        { id: 'vinegar', label: 'Aceto rustico', labelEn: 'Rustic Vinegar', color: '#b86843', rule: 'Morbida poco dolce', ruleEn: 'Soft & mild sugar' },
      ],
    },
    {
      id: 'g_varietal',
      gates: [
        { id: 0, yes: { gate: 1 }, no: { gate: 2 }, sol: 'q_dark' },
        { id: 1, yes: { leaf: 'reserve' }, no: { leaf: 'youngred' }, sol: 'q_sweet' },
        { id: 2, yes: { leaf: 'whitewine' }, no: { leaf: 'compost' }, sol: 'q_clean' },
      ],
      outputs: [
        { id: 'reserve', label: 'Passito Nero', labelEn: 'Dark Reserve', color: '#6c3a9e', rule: 'Scura e dolce', ruleEn: 'Dark & high sugar' },
        { id: 'youngred', label: 'Rosso Giovane', labelEn: 'Young Red', color: '#c23b5e', rule: 'Scura poco dolce', ruleEn: 'Dark & mild sugar' },
        { id: 'whitewine', label: 'Bianco Fresco', labelEn: 'Crisp White', color: '#c7a42e', rule: 'Chiara senza muffa', ruleEn: 'Pale & mold-free' },
        { id: 'compost', label: 'Scarto', labelEn: 'Reject', color: '#6b7768', rule: 'Chiara con muffa', ruleEn: 'Pale & moldy' },
      ],
    },
  ],
  saffron: [
    {
      id: 'z_classic',
      gates: [
        { id: 0, yes: { gate: 1 }, no: { leaf: 'compost' }, sol: 'q_pure' },
        { id: 1, yes: { gate: 2 }, no: { gate: 3 }, sol: 'q_long' },
        { id: 2, yes: { leaf: 'gold' }, no: { leaf: 'culinary' }, sol: 'q_dry' },
        { id: 3, yes: { leaf: 'tea' }, no: { leaf: 'compost' }, sol: 'q_aroma' },
      ],
      outputs: [
        { id: 'gold', label: 'Oro Rosso DOP', labelEn: 'Red Gold Tin', color: '#d93829', rule: 'Puro, lungo, secco', ruleEn: 'Pure, long, dry' },
        { id: 'culinary', label: 'Grado Cucina', labelEn: 'Culinary Grade', color: '#e59a38', rule: 'Puro, lungo, fresco', ruleEn: 'Pure, long, fresh' },
        { id: 'tea', label: 'Tisana Alpina', labelEn: 'Herbal Tea', color: '#9c59b6', rule: 'Puro, corto, aromatico', ruleEn: 'Pure, short, aromatic' },
        { id: 'compost', label: 'Scarto', labelEn: 'Reject', color: '#6b7768', rule: 'Impuro o senza aroma', ruleEn: 'Impure or flat' },
      ],
    },
    {
      id: 'z_risotto',
      gates: [
        { id: 0, yes: { gate: 1 }, no: { leaf: 'compost' }, sol: 'q_dry' },
        { id: 1, yes: { gate: 2 }, no: { gate: 3 }, sol: 'q_thick' },
        { id: 2, yes: { leaf: 'risotto' }, no: { leaf: 'extract' }, sol: 'q_pure' },
        { id: 3, yes: { leaf: 'floral' }, no: { leaf: 'compost' }, sol: 'q_petal' },
      ],
      outputs: [
        { id: 'risotto', label: 'Risotto Chef', labelEn: 'Chef Risotto Tin', color: '#e07a22', rule: 'Secco, spesso, puro', ruleEn: 'Dry, thick, pure' },
        { id: 'extract', label: 'Estratto Spezie', labelEn: 'Spice Extract', color: '#c94a38', rule: 'Secco, spesso, polline', ruleEn: 'Dry, thick, pollen' },
        { id: 'floral', label: 'Infuso Fiorito', labelEn: 'Petal Infusion', color: '#8e5ce6', rule: 'Secco, sottile, petalo', ruleEn: 'Dry, thin, petal' },
        { id: 'compost', label: 'Scarto', labelEn: 'Reject', color: '#6b7768', rule: 'Umido o senza petalo', ruleEn: 'Damp or no petal' },
      ],
    },
    {
      id: 'z_apothecary',
      gates: [
        { id: 0, yes: { gate: 1 }, no: { leaf: 'compost' }, sol: 'q_pure' },
        { id: 1, yes: { gate: 2 }, no: { gate: 3 }, sol: 'q_aroma' },
        { id: 2, yes: { leaf: 'elixir' }, no: { leaf: 'tea' }, sol: 'q_thick' },
        { id: 3, yes: { leaf: 'culinary' }, no: { leaf: 'compost' }, sol: 'q_dry' },
      ],
      outputs: [
        { id: 'elixir', label: 'Elisir Alpino', labelEn: 'Alpine Elixir', color: '#b83280', rule: 'Puro, aromatico, spesso', ruleEn: 'Pure, aromatic, thick' },
        { id: 'tea', label: 'Tisana Fine', labelEn: 'Delicate Tea', color: '#9c59b6', rule: 'Puro, aromatico, sottile', ruleEn: 'Pure, aromatic, thin' },
        { id: 'culinary', label: 'Polvere Cucina', labelEn: 'Dry Powder', color: '#d9822b', rule: 'Puro, tenue, secco', ruleEn: 'Pure, mild, dry' },
        { id: 'compost', label: 'Scarto', labelEn: 'Reject', color: '#6b7768', rule: 'Impuro o umido', ruleEn: 'Impure or damp' },
      ],
    },
    {
      id: 'z_boutique',
      gates: [
        { id: 0, yes: { gate: 1 }, no: { leaf: 'compost' }, sol: 'q_long' },
        { id: 1, yes: { gate: 2 }, no: { gate: 3 }, sol: 'q_pure' },
        { id: 2, yes: { leaf: 'gold' }, no: { leaf: 'culinary' }, sol: 'q_aroma' },
        { id: 3, yes: { leaf: 'floral' }, no: { leaf: 'compost' }, sol: 'q_petal' },
      ],
      outputs: [
        { id: 'gold', label: 'Filo Imperiale', labelEn: 'Imperial Threads', color: '#d93829', rule: 'Lungo, puro, aromatico', ruleEn: 'Long, pure, aromatic' },
        { id: 'culinary', label: 'Grado Cucina', labelEn: 'Culinary Grade', color: '#e59a38', rule: 'Lungo, puro, delicato', ruleEn: 'Long, pure, mild' },
        { id: 'floral', label: 'Miele Zafferano', labelEn: 'Saffron Honey', color: '#d49a1a', rule: 'Lungo, polline e petalo', ruleEn: 'Long, pollen & petal' },
        { id: 'compost', label: 'Scarto', labelEn: 'Reject', color: '#6b7768', rule: 'Corto o senza petalo', ruleEn: 'Short or no petal' },
      ],
    },
  ],
};

export function pickNextHarvestVariantIdx(cropOrId, seasonNo = 1, fieldIdx = 0, prevIdx = -1) {
  const cid = typeof cropOrId === 'string' ? cropOrId : cropOrId?.id || 'wheat';
  const list = HARVEST_TREE_VARIANTS[cid] || HARVEST_TREE_VARIANTS.wheat;
  if (list.length <= 1) return 0;
  let idx = ((Math.max(1, seasonNo) - 1) * 3 + fieldIdx * 2) % list.length;
  if (idx === prevIdx) idx = (idx + 1) % list.length;
  return idx;
}

export function getHarvestTreeVariant(cropOrId, variantIdx = 0) {
  const crop = typeof cropOrId === 'string' ? (CROP_BY_ID[cropOrId] || CROP_BY_ID.wheat) : (cropOrId || CROP_BY_ID.wheat);
  const list = HARVEST_TREE_VARIANTS[crop.id];
  if (!list || !list.length) return crop.tree;
  const v = list[((variantIdx % list.length) + list.length) % list.length];
  return {
    variantId: v.id,
    gates: v.gates,
    questions: crop.tree.questions,
    outputs: v.outputs,
    batch: buildHarvestVariantBatch(v.gates, crop.tree.questions),
  };
}

// Evaluate a player's gate assignment array `board` (length = tree.gates.length) on `crop` or a `tree` variant
export function evaluateHarvestTree(cropOrTree, board) {
  const tree = cropOrTree?.tree || cropOrTree;
  const { gates, batch } = tree;
  if (!Array.isArray(board) || board.length < gates.length || board.some((q) => !q)) {
    return { ready: false, right: 0, total: batch.length, acc: 0, mult: 1.0, results: [] };
  }
  const routeItem = (item) => {
    let cur = { gate: 0 };
    let guard = 0;
    while (cur && cur.gate !== undefined && guard++ < 10) {
      const g = gates[cur.gate];
      const qid = board[cur.gate];
      const ans = !!item.traits[qid];
      cur = ans ? g.yes : g.no;
    }
    return cur?.leaf || null;
  };
  let right = 0;
  const results = batch.map((it) => {
    const dest = routeItem(it);
    const ok = dest === it.target;
    if (ok) right += 1;
    return { ...it, dest, ok };
  });
  const acc = batch.length ? right / batch.length : 1;
  // Multiplier scales from 1.0x (<=50% accuracy) up to 1.5x (100% accuracy)!
  const mult = Number((1.0 + Math.max(0, (acc - 0.35) / 0.65) * 0.5).toFixed(2));
  return { ready: true, right, total: batch.length, acc, mult, results };
}

// ------------------------------------------------------------------ Farmhouse Office Consulting Bank
// Mix of Piazza 4-way tasks ('noai' | 'reg' | 'cls' | 'gen') & Stakes asymmetric loss ('fn' | 'fp')!
export const CONSULTING_EMAILS = [
  {
    id: 'em_termostato', kind: 'piazza', answer: 'noai',
    sender: 'Zio Armando', senderEn: 'Uncle Armando',
    ask: '«Ho messo un interruttore nel pollaio: se il termometro supera 29 °C, accende la ventola. Mi hanno venduto "IA pura", vero?»',
    askEn: '"I wired a switch in my coop: if temperature exceeds 29 °C, turn on the fan. They sold me pure AI, right?"',
    explain: 'È una semplice regola fissa (se > 29 allora accendi): nessuna IA!',
    explainEn: 'That is a fixed if-then threshold rule — no AI learning involved!',
  },
  {
    id: 'em_latte', kind: 'piazza', answer: 'reg',
    sender: 'Marta del Caseificio', senderEn: 'Marta (Dairy)',
    ask: '«Il mio programma stima quanti litri esatti di latte farà ogni mucca domani dai dati di erba, passi e temperatura!»',
    askEn: '"My model estimates the exact liters of milk each cow will produce tomorrow from grass, steps, and temperature!"',
    explain: 'Stima un numero continuo (litri di latte): è Prevede (Regressione)!',
    explainEn: 'Estimating a continuous number (liters of milk) is Predicts (Regression)!',
  },
  {
    id: 'em_foglia', kind: 'piazza', answer: 'cls',
    sender: 'Nonna Teresa', senderEn: 'Grandma Teresa',
    ask: '«Scatto una foto a una foglia di vite e l\'app mi dice quale delle 4 malattie ha (o se è sana). Che tipo di sistema è?»',
    askEn: '"I snap a photo of a grape leaf and the app picks which of 4 diseases it has (or healthy). What kind of system is it?"',
    explain: 'Assegna la foto a una categoria precisa: è Riconosce (Classificazione)!',
    explainEn: 'Assigning an image to discrete categories is Recognizes (Classification)!',
  },
  {
    id: 'em_etichetta', kind: 'piazza', answer: 'gen',
    sender: ' Cantina Colle Verde', senderEn: 'Green Hill Winery',
    ask: '«Scriviamo "illustrazione ad acquerello di una vigna al tramonto" e il software disegna un\'etichetta nuova mai vista prima!»',
    askEn: '"We type \'watercolor vineyard at sunset\' and the software paints a brand-new bottle label never seen before!"',
    explain: 'Inventa un\'immagine nuova a partire dal testo: è Crea (Generativa)!',
    explainEn: 'Creating a brand-new image from a prompt is Creates (Generative AI)!',
  },
  {
    id: 'em_registro', kind: 'piazza', answer: 'noai',
    sender: 'Cooperativa Grano', senderEn: 'Wheat Co-op',
    ask: '«Abbiamo un foglio elettronico che somma i sacchi raccolti ogni giorno e calcola il totale mensile. È intelligenza artificiale?»',
    askEn: '"Our spreadsheet adds up harvested sacks each day and computes the monthly sum. Is that AI?"',
    explain: 'Sommare colonne con una formula matematica fissa non usa IA!',
    explainEn: 'Adding numbers with a fixed spreadsheet formula uses no AI!',
  },
  {
    id: 'em_prezzo', kind: 'piazza', answer: 'reg',
    sender: ' Gianni Frutta', senderEn: 'Gianni Orchards',
    ask: '«Dai dati meteo e dei mercati degli ultimi 10 anni, il modello calcola il prezzo in euro/kg delle fragole la prossima settimana.»',
    askEn: '"From 10 years of weather and market data, our model predicts next week\'s strawberry price in EUR/kg."',
    explain: 'Prevedere una quantità numerica (euro al chilo) è Regressione!',
    explainEn: 'Predicting a numerical price (EUR/kg) is Predicts (Regression)!',
  },
  {
    id: 'em_gelata', kind: 'loss', answer: 'a',
    sender: 'Frutteto Bellavista', senderEn: 'Bellavista Orchard',
    ask: '«Alleno un\'IA per le gelate notturne sui fiori di melo! Quale errore devo penalizzare MOLTO di più (-10 invece di -1)?»',
    askEn: '"I\'m training a frost-alarm AI for apple blossoms! Which mistake must get the HUGE penalty (-10 instead of -1)?"',
    optA: 'Non prevedere una gelata vera (raccolto distrutto!)',
    optAEn: 'Missing a real frost (entire blossom crop freezes!)',
    optB: 'Accendere le stufe una notte senza gelo (spreco gasolio)',
    optBEn: 'Turning heaters on one mild night (wasted fuel)',
    explain: 'Perdere l\'intero raccolto è catastrofico rispetto a una notte di combustibile!',
    explainEn: 'Losing the entire harvest is catastrophic compared to one night of heater fuel!',
  },
  {
    id: 'em_funghi_veleno', kind: 'loss', answer: 'a',
    sender: 'Mercato del Bosco', senderEn: 'Forest Market',
    ask: '«La nostra IA controlla i funghi raccolti prima di venderli al mercato. Quale errore deve avere penalità -10?»',
    askEn: '"Our AI screens wild mushrooms before selling them at the market. Which error must carry the -10 penalty?"',
    optA: 'Vendere un fungo velenoso come buono!',
    optAEn: 'Labeling a toxic mushroom as edible!',
    optB: 'Scartare per prudenza un porcino buono',
    optBEn: 'Throwing away a safe edible porcino by mistake',
    explain: 'La salute delle persone viene prima: mai far passare un fungo velenoso!',
    explainEn: 'Human safety comes first: passing a toxic mushroom is vastly worse than discarding one porcino!',
  },
  {
    id: 'em_irrigazione_diga', kind: 'loss', answer: 'b',
    sender: 'Consorzio Irriguo', senderEn: 'Valley Water Board',
    ask: '«In piena estate la cisterna ha pochissima acqua di emergenza. L\'IA decide se aprire tutto per un leggero calo d\'umidità. Cosa puniamo con -10?»',
    askEn: '"Mid-drought, our emergency tank is nearly empty. The AI decides whether to dump reserve water on mild dryness. Punish with -10:"',
    optA: 'Aspettare la sera lasciando l\'erba leggermente assetata',
    optAEn: 'Waiting until evening while grass stays slightly thirsty',
    optB: 'Svuotare per falso allarme l\'ultima riserva anti-incendio!',
    optBEn: 'Draining the last fire-reserve tank on a false alarm!',
    explain: 'Svuotare per errore l\'unica riserva d\'emergenza lascia tutta la valle senza difesa!',
    explainEn: 'Wasting the last emergency water reserve on a false alarm leaves the whole valley defenseless!',
  },
  {
    id: 'em_allergene', kind: 'loss', answer: 'a',
    sender: 'Mulino San Rocco', senderEn: 'San Rocco Mill',
    ask: '«Smistiamo farine garantite "Senza Glutine" per clienti celiaci. Quale errore del sensore IA deve pesare -10?»',
    askEn: '"We certify \'Gluten-Free\' flour batches for celiac customers. Which AI sensor mistake must carry -10?"',
    optA: 'Approvare un lotto contaminato da grano!',
    optAEn: 'Approving a batch contaminated with wheat gluten!',
    optB: 'Ricontrollare in laboratorio un lotto in realtà puro',
    optBEn: 'Re-testing a clean batch in the lab unnecessarily',
    explain: 'Un lotto contaminato fa stare male i clienti celiaci; un test extra costa pochissimo!',
    explainEn: 'A contaminated batch harms celiac customers, whereas a lab re-check is a minor cost!',
  },
];

// ------------------------------------------------------------------ Default State & Sanitizer
export function defaultField(owned = false) {
  return {
    owned,
    cropId: 'wheat',
    unlockedCrops: ['wheat'],
    upgrades: {
      seeder: 0,
      birdDefense: 0,
      fungicide: 0,
      fungusLab: 0,
      soilProbe: 0,
      irrigation: 0,
      fertilizer: 0,
      autoSorter: 0,
    },
    photos: ['crow_sky', 'crow_earth', 'decoy_leaf', 'decoy_tractor'],
    // Training Set starts completely EMPTY (0 images!) when Bird AI is freshly installed
    birdModel: {
      samples: [],
      trained: false,
      accuracy: 0,
      hasSky: false,
      hasEarth: false,
      hasLeft: false,
      hasRight: false,
      hasLarge: false,
      hasSmall: false,
      hasNegSky: false,
      hasNegEarth: false,
      species: [],
    },
    harvestBoard: null, // Saved decision-tree gate choices for current crop
    lastHarvestVariant: -1,
  };
}

export function defaultFarm() {
  const forceWhole = Boolean(CONFIG.UNLOCK_WHOLE_GAME);
  return {
    version: FARM_VERSION,
    unlocked: forceWhole,
    part2Unlocked: forceWhole,
    notifiedUnlock: false,
    seenHelp: false,
    season: 1,
    lastEthicsSeason: 0,
    totalHarvests: 0,
    consultingRight: 0,
    fields: [
      defaultField(true),
      defaultField(false),
    ],
  };
}

export function sanitizeFarm(raw) {
  const d = defaultFarm();
  if (!raw || typeof raw !== 'object') return d;
  const posInt = (v, def = 0) => (Number.isInteger(v) && v >= 0 ? v : def);
  const validCrops = new Set(CROPS.map((c) => c.id));
  const validSpecies = new Set(Object.keys(BIRD_TYPES));
  const validVisitors = new Set(['leaves', 'bee', 'hedgehog', 'tractor']);

  const fields = Array.from({ length: MAX_FIELDS }, (_, idx) => {
    const rf = Array.isArray(raw.fields) ? raw.fields[idx] : null;
    const fd = defaultField(idx === 0);
    if (!rf || typeof rf !== 'object') return fd;
    const owned = idx === 0 ? true : rf.owned === true;
    const unlockedCrops = ['wheat'];
    if (Array.isArray(rf.unlockedCrops)) {
      for (const cid of rf.unlockedCrops) {
        if (validCrops.has(cid) && !unlockedCrops.includes(cid)) unlockedCrops.push(cid);
      }
    }
    const cropId = unlockedCrops.includes(rf.cropId) ? rf.cropId : 'wheat';
    const upgrades = {};
    for (const trk of UPGRADE_TRACKS) {
      const maxLv = trk.tiers.length - 1;
      const v = rf.upgrades && Number.isInteger(rf.upgrades[trk.id]) ? rf.upgrades[trk.id] : 0;
      upgrades[trk.id] = Math.max(0, Math.min(maxLv, v));
    }
    // Seamless migration of legacy two-track saves (camera + 4-tier birdDefense)
    const hadLegacyCamera = rf.upgrades && Object.prototype.hasOwnProperty.call(rf.upgrades, 'camera');
    if (hadLegacyCamera) {
      if (rf.upgrades.birdDefense === 4 && !Array.isArray(rf.birdModel?.samples)) {
        upgrades.birdDefense = 5; // Legacy max-tier Autonomous Drone -> new Lv 5 Drone
      } else if ((rf.upgrades.camera || 0) >= 2 && upgrades.birdDefense === 1) {
        upgrades.birdDefense = 2; // Legacy Scarecrow + AI Detector -> Lv 2 AI Sonic Deterrent
      }
    }
    const photos = Array.isArray(rf.photos) && rf.photos.length
      ? [...new Set(rf.photos.filter((p) => typeof p === 'string' && p.length < 32))]
      : fd.photos;
    const bm = rf.birdModel && typeof rf.birdModel === 'object' ? rf.birdModel : {};
    const samples = Array.isArray(bm.samples)
      ? bm.samples
          .filter((s) => s && typeof s === 'object' && (s.kind === 'bird' || s.kind === 'visitor'))
          .slice(0, 12)
          .map((s, sIdx) => ({
            uid: typeof s.uid === 'string' && s.uid.length < 40 ? s.uid : `bs_${idx}_${sIdx}`,
            kind: s.kind === 'visitor' ? 'visitor' : 'bird',
            species: s.kind === 'bird' && validSpecies.has(s.species) ? s.species : (s.kind === 'bird' ? 'crow' : null),
            visitor: s.kind === 'visitor' && validVisitors.has(s.visitor) ? s.visitor : (s.kind === 'visitor' ? 'leaves' : null),
            bg: s.bg === 'sky' ? 'sky' : 'earth',
            dir: s.dir === 'left' ? 'left' : 'right',
            scale: s.scale === 'small' ? 'small' : 'large',
            label: s.label === 'nobird' ? 'nobird' : 'bird',
          }))
      : [];
    const birdModel = {
      samples,
      trained: upgrades.birdDefense >= 5 ? true : (samples.length > 0 ? samples.some((s) => s.label === 'bird' && s.kind === 'bird') : bm.trained === true),
      accuracy: upgrades.birdDefense >= 5 ? 1 : (typeof bm.accuracy === 'number' && Number.isFinite(bm.accuracy) ? Math.max(0, Math.min(1, bm.accuracy)) : 0),
      hasSky: bm.hasSky === true,
      hasEarth: bm.hasEarth === true,
      hasLeft: bm.hasLeft === true,
      hasRight: bm.hasRight === true,
      hasLarge: bm.hasLarge === true,
      hasSmall: bm.hasSmall === true,
      hasNegSky: bm.hasNegSky === true,
      hasNegEarth: bm.hasNegEarth === true,
      species: Array.isArray(bm.species) ? [...new Set(bm.species.filter((s) => validSpecies.has(s)))] : [],
    };
    const cropObj = CROP_BY_ID[cropId];
    const validQ = new Set(cropObj.tree.questions.map((q) => q.id));
    let harvestBoard = null;
    if (Array.isArray(rf.harvestBoard) && rf.harvestBoard.length === cropObj.tree.gates.length) {
      harvestBoard = rf.harvestBoard.map((q) => (validQ.has(q) ? q : null));
    }
    const lastHarvestVariant = Number.isInteger(rf.lastHarvestVariant) ? rf.lastHarvestVariant : -1;
    return { owned, cropId, unlockedCrops, upgrades, photos, birdModel, harvestBoard, lastHarvestVariant };
  });

  const forceWhole = Boolean(CONFIG.UNLOCK_WHOLE_GAME);
  return {
    version: FARM_VERSION,
    unlocked: forceWhole || raw.unlocked === true,
    part2Unlocked: forceWhole || raw.part2Unlocked === true,
    notifiedUnlock: raw.notifiedUnlock === true,
    seenHelp: raw.seenHelp === true,
    season: Math.max(1, posInt(raw.season, 1)),
    lastEthicsSeason: posInt(raw.lastEthicsSeason, 0),
    totalHarvests: posInt(raw.totalHarvests, 0),
    consultingRight: posInt(raw.consultingRight, 0),
    fields,
  };
}

export function fmtCoins(n) {
  const v = Math.round(Number(n) || 0);
  const sign = v < 0 ? '-' : '';
  const abs = Math.abs(v);
  if (abs < 1000) return `${sign}${abs}`;
  const sep = isEn() ? ',' : '.';
  return sign + String(abs).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

export function cropTitle(crop) {
  return isEn() ? crop.nameEn : crop.name;
}
export function trackTitle(trk) {
  return isEn() ? trk.nameEn : trk.name;
}
export function tierTitle(tier) {
  return isEn() ? tier.nameEn : tier.name;
}
export function tierDesc(tier) {
  return isEn() ? tier.descEn : tier.desc;
}
export function farmHelpHTML() {
  return tr(
    '<h2>La mia fattoria · Tutte le IA al lavoro!</h2>' +
    '<p>Benvenuto nella tua azienda agricola! Ogni stagione combina tutto ciò che hai imparato:</p>' +
    '<p>1. <b>Inverno al PC (Overfitting)</b>: adatta le curve meteo e di crescita della stagione passata per ottenere bonus monete e velocità.<br>' +
    '2. <b>Semina e Colture</b>: sblocca colture sempre più ricche su ogni campo e automatizza la semina.<br>' +
    '3. <b>Difesa del campo</b>: scatta foto agli uccelli (anche con cuffie o occhiali!) per addestrare un <b>modello train/test</b> bilanciato cielo/terra; separa i <b>cluster di funghi</b> in laboratorio; campiona <b>siccità e nutrienti</b> nel suolo.<br>' +
    '4. <b>Consulenze e Raccolto</b>: rispondi alle email dei vicini nella casa colonica e costruisci l\'<b>albero di decisione</b> del raccolto (o compra i robot IA per automatizzare tutto!).</p>',
    '<h2>My Farm · Every AI Skill Working Together!</h2>' +
    '<p>Welcome to your own smart farmstead! Each season combines the AI tools you mastered:</p>' +
    '<p>1. <b>Winter PC Analytics (Overfitting)</b>: fit past-season weather and growth curves without overfitting to earn bonus coins and growth speed.<br>' +
    '2. <b>Seeding & Crops</b>: unlock high-value crops on each field and upgrade from hand-sowing to an Auto-Seeder Robot.<br>' +
    '3. <b>Live Field Protection</b>: snap bird photos (watch out for earmuffs & sunglasses!) to curate a balanced sky/earth <b>train/test model</b>; cluster <b>fungal strains</b> in the lab; probe underground <b>dryness & nutrients</b>.<br>' +
    '4. <b>Consulting & Harvest</b>: answer neighbor emails at the farmhouse and build each field\'s <b>Decision-Tree Sorter</b> (or buy futuristic AI machines to automate everything!).</p>',
  );
}
