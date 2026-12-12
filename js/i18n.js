// Bilingual IT / EN support for FattorIA (student app + teacher admin site).
// Language choice is stored in localStorage ('fattoria.lang': 'it' | 'en').
// Crisp SVG flags are used so buttons render identically across every phone and desktop OS.

const LANG_KEY = 'fattoria.lang';
let currentLang = 'it';
let savedLangFlag = false;
const listeners = new Set();

try {
  if (typeof localStorage !== 'undefined') {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'it') {
      currentLang = saved;
      savedLangFlag = true;
    }
  }
} catch (e) { /* private mode / node */ }

export function hasSavedLang() {
  return savedLangFlag;
}

export function getLang() {
  return currentLang;
}

export function isEn() {
  return currentLang === 'en';
}

export function tr(it, en) {
  return currentLang === 'en' ? en : it;
}

export function setLang(lang) {
  const next = lang === 'en' ? 'en' : 'it';
  const changed = next !== currentLang;
  currentLang = next;
  savedLangFlag = true;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(LANG_KEY, next);
  } catch (e) { /* ignore */ }
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = next;
  }
  applyStaticDOM();
  if (changed) {
    for (const fn of listeners) {
      try { fn(next); } catch (e) { /* ignore */ }
    }
  }
}

export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Crisp inline SVG flags (28 x 20)
export const FLAG_IT_SVG =
  '<svg class="flag-ic" width="24" height="17" viewBox="0 0 24 17" aria-hidden="true">' +
  '<rect x="0" y="0" width="8" height="17" fill="#009246"/>' +
  '<rect x="8" y="0" width="8" height="17" fill="#FFFFFF"/>' +
  '<rect x="16" y="0" width="8" height="17" fill="#CE2B37"/>' +
  '<rect x="0.75" y="0.75" width="22.5" height="15.5" fill="none" stroke="#22313A" stroke-width="1.5"/>' +
  '</svg>';

export const FLAG_EN_SVG =
  '<svg class="flag-ic" width="24" height="17" viewBox="0 0 24 17" aria-hidden="true">' +
  '<rect x="0" y="0" width="24" height="17" fill="#012169"/>' +
  '<path d="M0 0L24 17M24 0L0 17" stroke="#FFFFFF" stroke-width="3.2"/>' +
  '<path d="M0 0L24 17M24 0L0 17" stroke="#C8102E" stroke-width="1.4"/>' +
  '<path d="M12 0V17M0 8.5H24" stroke="#FFFFFF" stroke-width="4.6"/>' +
  '<path d="M12 0V17M0 8.5H24" stroke="#C8102E" stroke-width="2.6"/>' +
  '<rect x="0.75" y="0.75" width="22.5" height="15.5" fill="none" stroke="#22313A" stroke-width="1.5"/>' +
  '</svg>';

// Update static HTML elements in index.html & admin.html for the active language.
export function applyStaticDOM() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = currentLang;
  const en = isEn();
  const setText = (sel, it, enTxt) => {
    const el = document.querySelector(sel);
    if (el) el.textContent = en ? enTxt : it;
  };
  const setHTML = (sel, it, enHtml) => {
    const el = document.querySelector(sel);
    if (el) el.innerHTML = en ? enHtml : it;
  };
  const setAttr = (sel, attr, it, enTxt) => {
    const el = document.querySelector(sel);
    if (el) el.setAttribute(attr, en ? enTxt : it);
  };
  const setAllAttr = (sel, attr, it, enTxt) => {
    for (const el of document.querySelectorAll(sel)) el.setAttribute(attr, en ? enTxt : it);
  };

  setAttr('meta[name="description"]', 'content', 'FattorIA: il gioco del corso FATE-AI.', 'FattorIA: the FATE-AI course game.');

  // Map places & topbar
  setText('#place-quiz .place-name', 'La piazza', 'The Square');
  setText('#place-weigh .place-name', 'La pesatura', 'Weighing');
  setText('#place-sort .place-name', 'Lo smistamento', 'Sorting');
  setText('#place-lab .place-name', 'Il campionamento', 'Sampling');
  setText('#place-barn .place-name', 'L\'addestramento', 'Training');
  setText('#place-flock .place-name', 'La pulizia dati', 'Data Cleaning');
  setText('#place-forest .place-name', 'La taratura', 'Model Tuning');
  setAttr('#place-quiz', 'aria-label', 'La piazza', 'The Square');
  setAttr('#place-weigh', 'aria-label', 'La pesatura', 'Weighing');
  setAttr('#place-sort', 'aria-label', 'Lo smistamento', 'Sorting');
  setAttr('#place-lab', 'aria-label', 'Il campionamento', 'Sampling');
  setAttr('#place-barn', 'aria-label', 'L\'addestramento', 'Training');
  setAttr('#place-flock', 'aria-label', 'La pulizia dati', 'Data Cleaning');
  setAttr('#place-forest', 'aria-label', 'La taratura', 'Model Tuning');
  setAttr('#map-img', 'alt',
    'La valle di FattorIA: le montagne del Matese, il villaggio, il fiume e le stazioni',
    'FattorIA valley: the Matese mountains, village, river, and AI stations');

  setAllAttr('.coins', 'aria-label', 'Monete', 'Coins');
  setAllAttr('#btn-shop, #w-shop, #s-shop, #fm-shop', 'aria-label', 'Negozio', 'Shop');
  setAttr('#btn-board', 'aria-label', 'Classifica', 'Ranking');
  setAllAttr('#btn-settings, #w-settings, #s-settings, #l-settings, #h-settings, #q-settings, #fl-settings, #f-settings, #fm-settings', 'aria-label', 'Impostazioni', 'Settings');
  setAllAttr('#w-back, #s-back, #l-back, #h-back, #q-back, #fl-back, #f-back, #fm-back', 'aria-label', 'Torna alla mappa', 'Back to map');
  setAllAttr('#w-help, #s-help, #l-help, #h-help, #q-help, #fl-help, #f-help, #fm-help', 'aria-label', 'Come si gioca', 'How to play');
  setAllAttr('#s-levels, #o-levels, #l-levels, #h-levels, #fl-levels, #f-levels', 'aria-label', 'Livelli', 'Levels');
  setAllAttr('#o-retry, #l-restart, #h-restart, #fl-restart, #f-restart', 'aria-label', 'Ricomincia il livello', 'Restart level');
  setAttr('#sheet-close', 'aria-label', 'Chiudi', 'Close');
  setText('#btn-farm-map .map-farm-lbl', 'La mia fattoria ➜', 'My Farm ➜');
  setAttr('#btn-farm-map', 'aria-label', 'La mia fattoria', 'My Farm');

  // Screen titles
  setText('#screen-weigh .topbar .title', 'Pesatura', 'Weighing');
  setText('#screen-sort .topbar .title', 'Smistamento', 'Sorting');
  setText('#screen-lab .topbar .title', 'Campionamento', 'Sampling');
  setText('#screen-herd .topbar .title', 'Addestramento', 'Training');
  setText('#screen-quiz .topbar .title', 'Piazza', 'Square');
  setText('#screen-flock .topbar .title', 'Pulizia dati', 'Data Cleaning');
  setText('#screen-forest .topbar .title', 'Taratura', 'Model Tuning');
  setText('#screen-farm .topbar .title', 'La mia fattoria', 'My Farm');

  // Weighing static UI
  setAttr('#w-scene', 'aria-label',
    'Camion, nastro e scanner. Tocca il camion per scaricare una cassetta.',
    'Truck, conveyor belt, and scanner. Tap the truck to unload a crate.');
  setText('#w-drag-info .drag-hint', '👆 Trascina i due pallini per spostare la retta', '👆 Drag the two handles to move the line');
  const sl = document.querySelectorAll('#screen-weigh .slider-label');
  if (sl[0]) sl[0].innerHTML = en ? 'slope' : 'pendenza <em>(slope)</em>';
  if (sl[1]) sl[1].innerHTML = en ? 'intercept' : 'intercetta <em>(intercept)</em>';
  setAttr('#w-slope .slider', 'aria-label', 'pendenza', 'slope');
  setAttr('#w-intercept .slider', 'aria-label', 'intercetta', 'intercept');
  setText('#w-lock', 'Blocca la retta 🔒', 'Lock the line 🔒');
  setHTML('#w-result .result-label', 'Errore <em>(error)</em> medio sul raccolto intero:', 'Average error on the full harvest:');
  const bars = document.querySelectorAll('#w-result .bar-name');
  if (bars[0]) bars[0].innerHTML = en ? '<i class="swatch me"></i>your line' : '<i class="swatch me"></i>la tua retta';
  if (bars[1]) bars[1].innerHTML = en ? '<i class="swatch best"></i>line of best fit' : '<i class="swatch best"></i>retta migliore <em>(line of best fit)</em>';
  setText('#w-next', 'Prossimo agricoltore ➜', 'Next farmer ➜');

  // Sorting static UI
  setAttr('#s-svg', 'aria-label', 'La macchina smistatrice: tramoggia, cancelli, tubi e camion', 'The sorting machine: hopper, gates, pipes, and trucks');
  setText('#s-try', 'Prova l\'albero', 'Test the tree');
  setText('#s-deliver', 'Avanti', 'Next');

  // Station tabs aria-labels
  setAttr('#l-opt-tabs', 'aria-label', 'Attività Campionamento', 'Sampling activities');
  setAttr('#h-opt-tabs', 'aria-label', 'Attività Addestramento', 'Training activities');
  setAttr('#fl-opt-tabs', 'aria-label', 'Attività Pulizia dati', 'Data Cleaning activities');
  setAttr('#f-opt-tabs', 'aria-label', 'Attività Taratura', 'Model Tuning activities');

  // Quiz static buttons & aria-labels
  setAttr('#q-levels', 'aria-label', 'Giri', 'Rounds');
  setAttr('#q-dots', 'aria-label', 'Carte', 'Cards');
  setAttr('#q-combo', 'aria-label', 'Di fila', 'Streak');
  setAttr('#q-catalog', 'aria-label', 'Catalogo delle macchine', 'Machine catalog');
  setText('#q-why-next', 'Avanti', 'Next');
  setText('#q-retry', 'Ancora', 'Retry');
  setText('#q-next', 'Avanti', 'Next');

  // Admin page static elements (when on admin.html)
  if (document.body && document.body.classList.contains('admin-body')) {
    document.title = en ? 'FattorIA · Teacher Ranking' : 'FattorIA · Classifica Docente';
    setText('.admin-topbar .title', 'FattorIA · Classifica', 'FattorIA · Ranking');
    setText('.admin-topbar a.admin-top-btn', 'Gioco', 'Game');
    setText('#admin-refresh', 'Aggiorna', 'Refresh');
    setText('#admin-logout', 'Esci', 'Log out');
    setText('#admin-login-view h2', 'Accesso Docente', 'Teacher Login');
    setHTML('#admin-login-view .admin-note',
      'Inserisci la password amministratore per visualizzare la classifica dettagliata per <b>monete guadagnate in tutto</b> e modificare monete e obiettivi della valle.',
      'Enter the administrator password to view the detailed ranking by <b>total coins earned</b> and edit player coins and valley items.');
    setText('#admin-login-btn', 'Accedi', 'Sign in');
    setText('[data-admin-tab="ranking"]', '🏆 Classifica', '🏆 Ranking');
    setText('[data-admin-tab="codes"]', '🔑 Codici lezione', '🔑 Lecture codes');
    setAttr('#admin-search', 'placeholder', 'Cerca nome animale…', 'Search player name…');
    setText('#admin-tab-ranking .admin-list-head h2', 'Classifica (per monete guadagnate in tutto)', 'Ranking (by total coins earned)');
    setText('#admin-tab-codes .admin-list-head h2', 'Codici di sblocco per lezione', 'Lecture unlock codes');
    setText('#admin-hide-codes', 'Nascondi tutti', 'Hide all');
    setText('#admin-tab-codes .admin-note',
      'Tutti i codici sono nascosti per sicurezza sullo schermo. Tocca una stazione per mostrare il codice alla classe sul proiettore, poi toccala di nuovo per nasconderlo.',
      'All codes are hidden by default so they are safe to project. Click a station to reveal its code on the beamer, and click again to hide it.');
    const statSpans = document.querySelectorAll('#admin-stats .stat span');
    if (statSpans[0]) statSpans[0].textContent = en ? 'players' : 'giocatori';
    if (statSpans[1]) statSpans[1].textContent = en ? 'total coins earned' : 'monete guadagnate';
    if (statSpans[2]) statSpans[2].textContent = en ? 'valley items' : 'oggetti valle';
  }
}

// ------------------------------------------------------------------ English content dictionaries

// 1-to-1 English equivalents for js/names.js NOUNS (0..29) and ADJECTIVES (0..35).
export const NOUNS_EN = [
  'Cow', 'Fox', 'Wolf', 'Horse', 'Bee', 'Ladybug', 'Owl', 'Eagle', 'Squirrel', 'Hedgehog',
  'Deer', 'Sheep', 'Bear', 'Lion', 'Tiger', 'Dolphin', 'Tractor', 'Train', 'Bicycle', 'Rocket',
  'Helicopter', 'Boat', 'Airplane', 'Truck', 'Bus', 'Ship', 'Panda', 'Penguin', 'Turtle', 'Butterfly',
];

export const ADJECTIVES_EN = [
  'Brave', 'Fast', 'Wise', 'Cheerful', 'Curious', 'Kind', 'Brilliant', 'Tireless', 'Clever', 'Calm',
  'Bright', 'Lucky', 'Patient', 'Elegant', 'Genius', 'Bold', 'Lively', 'Smiling', 'Legendary', 'Magnificent',
  'Precise', 'Generous', 'Singing', 'Dancing', 'Cosmic', 'Supersonic', 'Epic', 'Mysterious', 'Fearless', 'Serene',
  'Energetic', 'Dreamy', 'Swift', 'Flying', 'Optimistic', 'Scholarly',
];

export const VEHICLE_NAMES_EN = [
  'Three-wheeler', 'Pickup truck', 'High-side pickup', 'Flatbed van', 'Mini truck', 'Farm truck',
  'Tractor & trailer', 'Big tractor & trailer', 'Heavy truck', 'Semi-truck', 'Future truck',
];

export const UNLOADER_NAMES_EN = [
  'By hand', 'With Ciro, the son', 'With Ciro & Grandma Titina', 'Hand cart', 'Wheelbarrow', 'Pallet jack',
  'Forklift', 'Loader tractor', 'Telehandler', 'Robotic arm', 'Autonomous robot',
];

export const HERDER_NAMES_EN = [
  'On foot', 'With Ciro, the son', 'With Ciro & Grandma Titina', 'With sheepdog', 'With two dogs',
  'On horseback', 'By quad bike', 'Quad bike & dog', 'By off-roader', 'With farm drone', 'Sheepdog robot',
];

export const VALLEY_EN = {
  girasoli: { name: 'Sunflower Field', tier: 'Farm', desc: 'A patch of golden sunflowers swaying in the valley breeze.' },
  anatre: { name: 'River Ducks', tier: 'Farm', desc: 'Mother duck and three ducklings swimming down the Matese stream.' },
  galline: { name: 'Free-Range Coop', tier: 'Farm', desc: 'A cozy wooden chicken coop with curious hens pecking in the grass.' },
  lanterne: { name: 'Pathway Lanterns', tier: 'Farm', desc: 'Wrought-iron streetlamps along the paths that glow warmly at night!' },
  pecorelle: { name: 'Meadow Flock', tier: 'Farm', desc: 'A cheerful flock of fluffy sheep grazing on the open pasture.' },
  api: { name: 'Beehives & Bees', tier: 'Farm', desc: 'Three wooden beehives with busy bees pollinating the orchard.' },
  cane: { name: 'Sheepdog', tier: 'Country', desc: 'A loyal sheepdog running happily along the bridge path.' },
  mulino: { name: 'Windmill', tier: 'Country', desc: 'An alpine stone-and-timber windmill with tall sails spinning in the wind.' },
  trattore: { name: 'Red Tractor', tier: 'Country', desc: 'A chugging vintage tractor working across the golden wheat field.' },
  serra: { name: 'Glass Greenhouse', tier: 'Country', desc: 'A sunlit Victorian glasshouse growing lush vegetables year-round.' },
  pannelli: { name: 'Solar Panels', tier: 'Agri-Tech', desc: 'Clean solar energy from the Matese sun to power every AI station.' },
  sensori: { name: 'IoT Field Sensors', tier: 'Agri-Tech', desc: 'Wireless soil stations measuring moisture and crop health in real time.' },
  drone: { name: 'Farm Drone', tier: 'Agri-Tech', desc: 'An autonomous quadcopter with an optical scanner surveying the fields.' },
  robot_campo: { name: 'Harvest Rover', tier: 'Agri-Tech', desc: 'A tracked field rover with a robotic arm inspecting the farm.' },
  eolico: { name: 'Wind Turbine', tier: 'Agri-Tech', desc: 'A sleek modern turbine harnessing the mountain ridge winds.' },
  trattore_futuro: { name: 'Hover-Tractor', tier: 'Future', desc: 'Antigravity tractor with cyan thrusters: plows fields without touching soil!' },
  sciame_droni: { name: 'AI Drone Swarm', tier: 'Future', desc: 'Five networked micro-drones patrolling the valley in formation.' },
  cupola: { name: 'Hydroponic Dome', tier: 'Future', desc: 'A futuristic geodesic dome with LED-lit vertical farming towers.' },
  dirigibile: { name: 'Solar Airship', tier: 'Legend', desc: 'A majestic golden photovoltaic airship gliding above the Matese peaks.' },
  satellite: { name: 'FattorIA Orbital Station', tier: 'Legend', desc: 'A golden orbital station casting a shimmering aurora over the crops!' },
  statua_piazza: { name: 'Village Fountain', tier: 'Special', desc: 'Unlocked by completing The Square! A stone fountain with sparkling water arcs.' },
  bilancia_oro: { name: 'Golden Silo', tier: 'Special', desc: 'Unlocked after Weighing! A gleaming golden grain silo with a spinning vane.' },
  mulino_smist: { name: 'Sorting Watermill', tier: 'Special', desc: 'Unlocked by completing Sorting! A cozy timber watermill spinning by the stream.' },
  mongolfiera: { name: 'Cloud Hot-Air Balloon', tier: 'Special', desc: 'Unlocked by completing Sampling! A colorful balloon floating over the clouds.' },
  torre_robot: { name: 'Shepherd Beacon Tower', tier: 'Special', desc: 'Unlocked by completing Training! A stone watchtower sweeping a warm beacon.' },
  osservatorio: { name: 'Alpine Observatory', tier: 'Special', desc: 'Unlocked by completing Model Tuning! A brass mountain dome scanning the stars.' },
};

export const FARMERS_EN = {
  mele: { role: 'apple grower', unitName: 'annurca apple', x: 'size', y: 'weight', question: 'I want to know how much an apple weighs from its size.' },
  carote: { role: 'vegetable grower', unitName: 'carrot', x: 'length', y: 'weight', question: 'If I know how long a carrot is, can I predict its weight?' },
  mucche: { role: 'dairy farmer', unitName: 'cow', x: 'daily feed', y: 'milk per day', question: 'If I give my cows more feed, how much milk do they produce per day?' },
  castagne: { role: 'chestnut grower', unitName: 'chestnut', x: 'size', y: 'weight', question: 'From the size of a chestnut, I want to predict its weight.' },
  uva: { role: 'winemaker', unitName: 'grape bunch', x: 'length', y: 'weight', question: 'How much does a bunch of grapes weigh if I measure its length?' },
  galline: { role: 'poultry farmer', unitName: 'hen', x: 'hours of light', y: 'eggs per week', question: 'With more hours of light, how many eggs do my hens lay per week?' },
  zucche: { role: 'pumpkin grower', unitName: 'pumpkin', x: 'circumference', y: 'weight', question: 'From a pumpkin\'s circumference, I want to know how much it weighs.' },
};

export const QUIZ_ROUNDS_EN = {
  giro1: { title: 'Morning Market', prompt: 'Is this machine AI or not?' },
  giro2: { title: 'Tricky Cases', prompt: 'Watch out for tricks: is it AI or not?' },
  giro3: { title: 'Rules, Data, or AI?', prompt: 'Does it follow fixed rules, collect data, or use AI?' },
  giro4: { title: 'What Kind of AI?', prompt: 'Does this AI recognize, predict, or create?' },
};

// [title, why, quote]
export const QUIZ_CARDS_EN = {
  vite: ['App that spots grapevine disease from a photo', 'It learned from thousands of labeled photos of healthy and sick leaves.', 'Look at this app on my phone!'],
  drone: ['Drone that finds sick plants in the field', 'It recognizes sick plants in images after learning from many examples.', 'I fly it over the fields every week.'],
  chat: ['Chatbot that answers questions about the tractor', 'It learned to write answers by reading huge amounts of manuals and texts.', 'I ask it how to fix the tractor!'],
  erbacce: ['Robot that tells weeds apart from crops and pulls them', 'It learned from many photos how to distinguish weeds from seedlings.', 'It drives between the rows all day by itself.'],
  traduttore: ['Automatic translator from Dutch to Italian', 'It learned from millions of translated sentences how to pick the right words.', 'Now I can chat with Dutch tourists too!'],
  viso: ['Phone that unlocks with your face', 'It learned to recognize faces by analyzing many photographs.', 'Just look at it and it unlocks right away.'],
  timer: ['Irrigation that turns on every day at 6 AM', 'It only follows a fixed schedule set by a person: it does not learn anything.', 'Right on time like clockwork, every morning!'],
  calcolatrice: ['Calculator for adding up market sales', 'It always runs the exact same math operations using fixed rules.', 'Without this I\'d mess up change at the stall.'],
  bilancia: ['Electronic scale for cheese', 'It measures weight and shows a number: it neither learns nor decides.', 'Weighs every cheese wheel down to the gram.'],
  recinto: ['Electric fence for the cows', 'It always gives the same pulse to anyone who touches it: no decision-making.', 'Keeps the cows safely inside the meadow.'],
  allarme: ['Barn alarm that rings when the door opens', 'Just one fixed rule written by a person: door open, ring the bell.', 'If someone opens the gate, I hear it from the house.'],
  semaforo: ['Timed traffic light in the village', 'It changes color on a fixed timer, even when the road is empty.', 'At the village crossroads it switches every 40 seconds.'],
  zoppia: ['Camera that detects if a cow is limping', 'It learned from many videos how healthy cows and limping cows walk.', 'A camera watches them walk through the barn.'],
  trappola: ['Trap that photographs insects and counts stink bugs', 'It recognizes stink bugs among other insects in photos: learned from examples.', 'It alerts my phone how many stink bugs are around!'],
  tastiera: ['Phone keyboard that suggests the next word', 'It learned from lots of text which word usually follows another.', 'It almost always guesses what I\'m about to type.'],
  musica: ['App that recommends new songs to you', 'It learns from what you and other people listen to in order to pick songs.', 'It always finds songs that I like.'],
  spam: ['Email that moves spam into a folder on its own', 'It learned what to filter from millions of messages marked as spam.', 'Scam emails disappear all by themselves!'],
  satellite: ['Crop yield estimate from satellite imagery', 'It learned from past fields and harvests how to predict this year\'s yield.', 'From space it estimates how much I\'ll harvest.'],
  gps: ['GPS tractor that follows the line you drew', 'It is automatic, but it follows a fixed GPS path without learning from examples.', 'Look: the steering wheel turns along the furrow by itself!'],
  mungitrice: ['Milking machine that stops when milk flow drops', 'It uses a flow sensor and a fixed rule: low flow, shut off.', 'When the cow is done, it switches off automatically.'],
  serra: ['Greenhouse that opens its windows above 30 °C', 'A fixed rule written by a person: temperature over 30 °C, open up.', 'In summer I don\'t have to run out to open the vents.'],
  irrigazione_soglia: ['Sprinkler that starts if humidity drops below 20%', 'It compares a reading to a fixed threshold: automatic, but not AI.', 'It only turns on when the soil gets dry.'],
  cancello_luce: ['Automatic gate with a safety light beam', 'A simple rule: beam interrupted, stop the motor. No learning involved.', 'If the tractor passes through, the gate stops right away.'],
  peso_automatico: ['Mechanical apple sorter with sized holes', 'It only uses the physical size of the holes: no examples, no learning.', 'Drops big apples in one crate and small ones in another.'],
  stazione_meteo: ['Weather station recording rain and temperature', 'On its own it does not learn: it collects valuable data that an AI can use later!', 'Logs rain, wind, and sun hour by hour.'],
  collare: ['Collar that counts a cow\'s daily steps', 'It counts and logs numbers. An AI can later use this data to spot illness.', 'Every cow wears her own step counter around her neck.'],
  sonda_suolo: ['Soil probe recording moisture every hour', 'It measures and stores data over time: the starting point for future AI.', 'I stick it in the field and it logs readings to a diary.'],
  mappa_gps_log: ['GPS logger saving the tractor\'s routes', 'It records location data, but does not learn or decide anything on its own.', 'Saves the tractor\'s route onto a USB drive.'],
  luce_crepuscolo: ['Courtyard lamp that switches on at dusk', 'It follows a fixed light rule: low light, turn on. It does not collect a dataset.', 'As soon as the sun sets, the yard lights up.'],
  frigo_latte: ['Milk cooler with a 4 °C thermostat', 'A fixed rule: above 4 °C cool down, below 4 °C switch off. Not AI.', 'Always keeps the milk at exactly 4 degrees.'],
  conta_uova: ['Mechanical egg counter on the belt', 'It adds one each time an egg passes using a fixed rule: no AI.', 'Every egg that rolls by ticks +1.'],
  fischietto_timer: ['Electric barn bell on a fixed schedule', 'Just a clock connected to a switch: no learning and no data collection.', 'Rings every evening at 6 PM to call the herd in.'],
  ai_tosse_stalla: ['Microphone that recognizes calf coughs from sound', 'It learned from hours of recordings to tell coughs apart from normal barn noise.', 'Listens to the barn at night and alerts me right away!'],
  ai_frutta_matura: ['Robotic arm judging apple ripeness from photos', 'It learned from thousands of images of unripe and ripe apples.', 'Picks only the ripe apples and leaves the unripe ones.'],
  ai_gelata: ['App that predicts overnight frost from past weather data', 'Here AI uses the data collected by weather stations to make a forecast!', 'Uses the last 10 years of data to warn me ahead of time.'],
  ai_funghi_app: ['App that identifies plants and mushrooms from photos', 'It learned from huge collections of labeled photos (always check with an expert in the woods!).', 'Snap a photo of a mushroom and it suggests the species.'],
  t_foglie: ['AI classifying leaves as healthy or sick from a photo', 'It assigns a category (healthy or sick) to an image: that is classification.', 'Looks at the photo and tells if the leaf has mildew.'],
  t_api: ['Hive camera telling honeybees apart from hornets', 'It distinguishes between two kinds of insects in photos: that is classification.', 'Counts the bees and alerts if a hornet shows up.'],
  t_targa: ['System reading arriving trucks\' license plates', 'It recognizes letters and numbers in an image to identify the vehicle (classification).', 'Reads the co-op trucks\' license plates at the gate.'],
  t_voce_cani: ['Audio sensor distinguishing sheepdogs from wolves', 'It classifies a sound into the right category: this AI recognizes (classification).', 'Tells from the sound if a dog is barking or a wolf is howling.'],
  t_latte_domani: ['AI estimating next week\'s milk production', 'It uses past data to estimate a future number: that is prediction (regression).', 'Estimates how many liters of milk we\'ll get next week.'],
  t_prezzo_mele: ['AI estimating how many apple crates are needed Sunday', 'It forecasts a future number from weather and past sales: prediction (regression).', 'Helps the co-op estimate demand at Sunday\'s market.'],
  t_guasto_trattore: ['AI warning if a tractor bearing will fail in a few days', 'It predicts a future failure from engine vibrations: predictive maintenance (regression).', 'From engine vibrations it warns me before it breaks down.'],
  t_acqua_campo: ['AI calculating water needs for the coming days', 'From soil and satellite data, it forecasts how much water will be needed (regression).', 'Calculates how much water the field will need over the next 3 days.'],
  t_locandina: ['AI designing a brand-new poster for the village fair', 'It creates a brand-new image from scratch from a description: generative AI.', 'I type two lines and it designs the village fair poster!'],
  t_ricetta: ['Chatbot writing new recipes with Matese produce', 'It creates original text word by word: that is generative AI.', 'I tell it what\'s in my pantry and it writes a brand-new recipe.'],
  t_jingle: ['AI composing a short original jingle for a video', 'It creates a brand-new melody after learning from many songs: generative AI.', 'It composed a catchy jingle for our farm video!'],
  t_lettera: ['AI writing an advertisement flyer for chestnuts', 'It invents and creates a complete new text: this is generative AI.', 'Writes a draft announcement to sell our chestnuts.'],
};

export const SORT_TRUCKS_EN = {
  rosse: 'Red apples',
  verdi: 'Green apples',
  mele: 'Apples',
  patate: 'Potatoes',
  carote: 'Carrots',
  pomodori: 'Tomatoes',
  pere: 'Pears',
  compost: 'Compost',
  orto: 'Garden (helpful insects)',
  galline: 'Hens (worms & snails)',
  mercato: 'Market',
  lavaggio: 'Wash station',
  brutti: 'Ugly but tasty',
  grandi: 'Big (heavy)',
  piccole: 'Small (light)',
};

export const SORT_SENSORS_EN = {
  naso: { name: 'Electronic nose', desc: 'Sniffs fruits and vegetables to detect if they are rotten.' },
  vermi: { name: 'Worm detector', desc: 'Looks inside too: finds worms inside fruit and on their own.' },
  bilancia: { name: 'Scale', desc: 'Weighs each item: separates big (heavy) ones from small ones.' },
  forma: { name: 'Shape camera', desc: 'A camera that spots unusual shapes: twin carrots, lumpy potatoes.' },
  vita: { name: 'Life sensor', desc: 'Detects lone animals (bees, butterflies, ladybugs, snails, worms) without produce. An apple with a snail on it does not count.' },
};

export const SORT_QUESTIONS_EN = {
  rosso: 'Is it red?',
  verde: 'Is it green?',
  giallo: 'Is it yellow?',
  arancione: 'Is it orange?',
  marrone: 'Is it brown?',
  mela: 'Is it an apple?',
  pera: 'Is it a pear?',
  patata: 'Is it a potato?',
  pomodoro: 'Is it a tomato?',
  carota: 'Is it a carrot?',
  farfalla: 'Is it a butterfly?',
  sporco: 'Is it covered in dirt?',
  lumaca: 'Is there a snail?',
  marcio: 'Is it rotten?',
  verme: 'Is there a worm?',
  pesante: 'Is it heavy?',
  strano: 'Does it have an unusual shape?',
  vivo: 'Is it a lone animal?',
};

export const SORT_LEVELS_EN = {
  'rosse-verdi': ['Red or Green', 'The grower picked two varieties of apples. Each truck wants its own.'],
  'mele-patate': ['Apples & Potatoes', 'Apples and potatoes ended up in the same crate. Watch out: not all potatoes are brown.'],
  marce: ['Remove the Rotten', 'One rotten apple spoils the whole crate. Keep them away from the healthy ones.'],
  lavare: ['Needs Washing', 'Carrots and potatoes fresh from the soil. Dirty ones go to the wash station first.'],
  'tre-camion': ['Three Trucks', 'Now there are three trucks and two gates: which question should go first?'],
  lumache: ['Snails!', 'There are snails in the garden crates, alone or riding on veggies. Hens love eating worms and snails.'],
  verme: ['The Worm', 'Red apples have worms, and a few crawled out. Hens love worms and snails; rotten fruit goes to compost.'],
  peso: ['By Weight', 'Apples are sold by weight: big and heavy on one side, small and light on the other. Potatoes all go together.'],
  brutti: ['Ugly but Tasty', 'A twin carrot tastes just as good: don\'t waste it! Misshapen veggies get their own truck.'],
  orto: ['Garden Friends', 'Bees, butterflies, and ladybugs help the garden: release them there. Hens love worms and snails.'],
  carretto: ['The Garden Cart', 'Freshly picked carrots and tomatoes—some dirty, some rotten, plus a few curious bees.'],
  pere: ['Pears by Weight', 'Pears are sold by weight; apples all stay together. Remove the snails first for the hens!'],
  mercato: ['To the Market', 'Only clean, neat produce goes to the market. Release helper insects to the garden, worms & snails to the hens.'],
  cooperativa: ['The Co-op', 'Harvest from the whole valley arrives at the co-op. Sort helpers to the garden and worms/snails to the hens.'],
  finale: ['Grand Finale', 'The last harvest of the season: carrots have their own rules, apples and potatoes have theirs, plus garden guests!'],
};

export const ORCHARD_LEVELS_EN = {
  meta: 'Right Down the Middle',
  storto: 'At an Angle',
  ripido: 'One Rebel Goat',
  angolo: 'In the Corner',
  striscia: 'The Strip',
  cuneo: 'The Wedge',
  vento: 'Windy Day',
  scacchi: 'Checkerboard',
  isola: 'Apple Island',
  anello: 'Goats in the Middle',
  due_isole: 'Two Clearings',
  misto: 'Matese Orchard',
};

export const HERD_BIAS_EN = {
  b_neve: ['Snow and Wolves', 'In winter, sheep walk on snow and wolves come down onto the grass.'],
  b_notte: ['Night on the Pasture', 'Sheep also graze at night, and wolves can appear in broad daylight.'],
  b_zoom: ['Close or Far?', 'The trail camera takes both close-ups and wide shots, facing left and right!'],
  b_nere: ['Black Sheep', 'There are black sheep in the flock, and pale-furred wolves live high in the mountains.'],
  b_cani: ['Sheepdogs', 'Sheepdogs with red collars have grey fur and roam everywhere just like wolves!'],
  b_bilancio: ['Unbalanced Flock', 'The album has tons of sheep and only 4 wolves. An unbalanced dataset tricks the AI!'],
  b_doppio: ['Snow, Night & Zoom', 'Three traps at once: snow, night, and different camera angles! Inspect every photo carefully.'],
  b_etichette: ['Wrong Labels', 'Someone mislabeled 3 photos in the album! Look at the animal itself, not just the text.'],
  b_matese: ['Matese Pass', 'Full challenge: snow, night, fog, zoom, directions, sheepdogs, and 2 wrong labels!'],
};

export const HERD_RL_EN = {
  r_prato: ['Back to the Pen', 'Press Train and watch the arrows guide the robot to the sheep pen before the battery runs out!'],
  r_fango: ['The Mud', 'With Mud = 0 the robot walks right through and gets dirty: raise the mud penalty!'],
  r_lupo: ['Watch Out for the Wolf', 'The wolf blocks the shortcut: raise the wolf penalty to keep the sheep safe!'],
  r_batteria: ['Low Battery!', 'The dry detour drains the battery, while the swamp is too muddy: find the right mud penalty!'],
  r_ponte: ['The Narrow Bridge', 'Mud in the center and wolf below: raise both penalties to take the clean path!'],
  r_biscotto: ['The Rock Maze', 'Train the robot through the rock maze until the arrows reach the barn!'],
  r_burrone: ['Wolf Ridge', 'Classic cliff-walking problem: keep the wolf penalty high to stay safe!'],
  r_bivio: ['Balance the Penalties', 'Wolf on the right, dry detour too long: max out Wolf penalty and balance Mud!'],
  r_tempesta: ['Matese Pass', 'Final challenge: avoid the wolf and deep swamp without draining the battery on the long road!'],
};

export const FLOCK_LEVELS_EN = {
  a_due: 'Two Breeds',
  a_assi: 'Pick the Measures',
  a_lupo1: 'Wolf in Disguise',
  a_tre: 'Three Flocks',
  a_lupi2: 'Double Intruder',
  a_malate: 'Sick Sheep',
  a_misto1: 'Flocks & Wolf',
  a_misto2: 'Three Flocks, Two Wolves',
  a_raduno: 'Grand Gathering',
};

export const FOREST_LEVELS_EN = {
  k_intro: 'First Guidebook',
  k_overfit: 'Pick the Right k',
  k_isole: 'Small Clearings',
  k_pulisci: 'Errors in the Guide',
  k_misure: 'Pick the Measures',
  k_gambo_odore: 'Woodland Scent',
  k_cappello_lamelle: 'Under the Cap',
  k_assi_overfit: 'Axes & False Friends',
  k_assi_radure: 'Hidden Clearings',
  k_assi_fascia: 'Neighbor Balance',
  k_nebbia: 'Fog in the Woods',
  k_matese: 'Grand Foraging',
};
