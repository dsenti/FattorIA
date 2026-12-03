// Bilingual IT / EN support for FattorIA (student app + teacher admin site).
// Language choice is stored in localStorage ('fattoria.lang': 'it' | 'en').
// Crisp SVG flags are used so buttons render identically across every phone and desktop OS.

const LANG_KEY = 'fattoria.lang';
let currentLang = 'it';
const listeners = new Set();

try {
  if (typeof localStorage !== 'undefined') {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'it') currentLang = saved;
  }
} catch (e) { /* private mode / node */ }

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
  if (next === currentLang) return;
  currentLang = next;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(LANG_KEY, next);
  } catch (e) { /* ignore */ }
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = next;
  }
  applyStaticDOM();
  for (const fn of listeners) {
    try { fn(next); } catch (e) { /* ignore */ }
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

  // Map places & topbar
  setText('#place-quiz .place-name', 'La piazza', 'The Square');
  setText('#place-weigh .place-name', 'La pesatura', 'Weighing');
  setText('#place-sort .place-name', 'Lo smistamento', 'Sorting');
  setText('#place-lab .place-name', 'Il frutteto', 'The Orchard');
  setText('#place-barn .place-name', 'Il pascolo', 'The Pasture');
  setText('#place-flock .place-name', 'La radura', 'The Clearing');
  setText('#place-forest .place-name', 'Il bosco', 'The Woods');

  setAttr('#btn-shop', 'aria-label', 'Negozio', 'Shop');
  setAttr('#btn-board', 'aria-label', 'Classifica', 'Ranking');
  setAttr('#btn-settings', 'aria-label', 'Impostazioni', 'Settings');
  setAttr('#sheet-close', 'aria-label', 'Chiudi', 'Close');

  // Screen titles
  setText('#screen-weigh .topbar .title', 'Pesatura', 'Weighing');
  setText('#screen-sort .topbar .title', 'Smistamento', 'Sorting');
  setText('#screen-lab .topbar .title', 'Frutteto', 'Orchard');
  setText('#screen-herd .topbar .title', 'Pascolo', 'Pasture');
  setText('#screen-quiz .topbar .title', 'Piazza', 'Square');
  setText('#screen-flock .topbar .title', 'Radura', 'Clearing');
  setText('#screen-forest .topbar .title', 'Bosco', 'Woods');

  // Weighing static UI
  setText('#w-drag-info .drag-hint', '👆 Trascina i due pallini per spostare la retta', '👆 Drag the two handles to move the line');
  const sl = document.querySelectorAll('#screen-weigh .slider-label');
  if (sl[0]) sl[0].innerHTML = en ? 'slope' : 'pendenza <em>(slope)</em>';
  if (sl[1]) sl[1].innerHTML = en ? 'intercept' : 'intercetta <em>(intercept)</em>';
  setText('#w-lock', 'Blocca la retta 🔒', 'Lock the line 🔒');
  setHTML('#w-result .result-label', 'Errore <em>(error)</em> medio sul raccolto intero:', 'Average error on the full harvest:');
  const bars = document.querySelectorAll('#w-result .bar-name');
  if (bars[0]) bars[0].innerHTML = en ? '<i class="swatch me"></i>your line' : '<i class="swatch me"></i>la tua retta';
  if (bars[1]) bars[1].innerHTML = en ? '<i class="swatch best"></i>line of best fit' : '<i class="swatch best"></i>retta migliore <em>(line of best fit)</em>';
  setText('#w-next', 'Prossimo agricoltore ➜', 'Next farmer ➜');

  // Orchard static buttons
  setText('#o-tool-line', 'Dritto', 'Straight');
  setText('#o-tool-circ', 'Tondo', 'Circle');
  setText('#o-lock', 'Blocca', 'Lock');
  setText('#o-next', 'Avanti', 'Next');

  // Quiz static buttons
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
  giro4: { title: 'What Kind of AI?', prompt: 'Does this AI recognize, predict, or generate?' },
};

export const QUIZ_CARDS_EN = {
  vite: ['App that spots grapevine disease from a photo', 'It learned from thousands of labeled photos of healthy and sick leaves.'],
  drone: ['Drone that finds sick plants in the field', 'It recognizes sick plants in images after learning from many examples.'],
  chat: ['Chatbot that answers questions about the tractor', 'It learned to write answers by reading huge amounts of manuals and texts.'],
  erbacce: ['Robot that tells weeds apart from crops and pulls them', 'It learned from many photos how to distinguish weeds from seedlings.'],
  traduttore: ['Automatic translator from Dutch to Italian', 'It learned from millions of translated sentences how to pick the right words.'],
  viso: ['Phone that unlocks with your face', 'It learned to recognize faces by analyzing many photographs.'],
  timer: ['Irrigation that turns on every day at 6 AM', 'It only follows a fixed schedule set by a person: it does not learn anything.'],
  calcolatrice: ['Calculator for adding up market sales', 'It always runs the exact same math operations using fixed rules.'],
  bilancia: ['Electronic scale for cheese', 'It measures weight and shows a number: it neither learns nor decides.'],
  recinto: ['Electric fence for the cows', 'It always gives the same pulse to anyone who touches it: no decision-making.'],
  allarme: ['Barn alarm that rings when the door opens', 'Just one fixed rule written by a person: door open, ring the bell.'],
  semaforo: ['Timed traffic light in the village', 'It changes color on a fixed timer, even when the road is empty.'],
  zoppia: ['Camera that detects if a cow is limping', 'It learned from many videos how healthy cows and limping cows walk.'],
  trappola: ['Trap that photographs insects and counts stink bugs', 'It recognizes stink bugs among other insects in photos: learned from examples.'],
  tastiera: ['Phone keyboard that suggests the next word', 'It learned from lots of text which word usually follows another.'],
  musica: ['App that recommends new songs to you', 'It learns from what you and other people listen to in order to pick songs.'],
  spam: ['Email that moves spam into a folder on its own', 'It learned what to filter from millions of messages marked as spam.'],
  satellite: ['Crop yield estimate from satellite imagery', 'It learned from past fields and harvests how to predict this year\'s yield.'],
  gps: ['GPS tractor that follows the line you drew', 'It is automatic, but it follows a fixed GPS path without learning from examples.'],
  mungitrice: ['Milking machine that stops when milk flow drops', 'It uses a flow sensor and a fixed rule: low flow, shut off.'],
  serra: ['Greenhouse that opens its windows above 30 °C', 'A fixed rule written by a person: temperature over 30 °C, open up.'],
  irrigazione_soglia: ['Sprinkler that starts if humidity drops below 20%', 'It compares a reading to a fixed threshold: automatic, but not AI.'],
  cancello_luce: ['Automatic gate with a safety light beam', 'A simple rule: beam interrupted, stop the motor. No learning involved.'],
  peso_automatico: ['Mechanical apple sorter with sized holes', 'It only uses the physical size of the holes: no examples, no learning.'],
  stazione_meteo: ['Weather station recording rain and temperature', 'On its own it does not learn: it collects valuable data that an AI can use later!'],
  collare: ['Collar that counts a cow\'s daily steps', 'It counts and logs numbers. An AI can later use this data to spot illness.'],
  sonda_suolo: ['Soil probe recording moisture every hour', 'It measures and stores data over time: the starting point for future AI.'],
  mappa_gps_log: ['GPS logger saving the tractor\'s routes', 'It records location data, but does not learn or decide anything on its own.'],
  luce_crepuscolo: ['Courtyard lamp that switches on at dusk', 'It follows a fixed light rule: low light, turn on. It does not collect a dataset.'],
  frigo_latte: ['Milk cooler with a 4 °C thermostat', 'A fixed rule: above 4 °C cool down, below 4 °C switch off. Not AI.'],
  conta_uova: ['Mechanical egg counter on the belt', 'It adds one each time an egg passes using a fixed rule: no AI.'],
  fischietto_timer: ['Electric barn bell on a fixed schedule', 'Just a clock connected to a switch: no learning and no data collection.'],
  ai_tosse_stalla: ['Microphone that recognizes calf coughs from sound', 'It learned from hours of recordings to tell coughs apart from normal barn noise.'],
  ai_frutta_matura: ['Robotic arm judging apple ripeness from photos', 'It learned from thousands of images of unripe and ripe apples.'],
  ai_gelata: ['App that predicts overnight frost from past weather data', 'Here AI uses the data collected by weather stations to make a forecast!'],
  ai_funghi_app: ['App that identifies plants and mushrooms from photos', 'It learned from huge collections of labeled photos (always check with an expert in the woods!).'],
  t_foglie: ['AI classifying leaves as healthy or sick from a photo', 'It assigns a category (healthy or sick) to an image: it is recognizing.'],
  t_api: ['Hive camera telling honeybees apart from hornets', 'It distinguishes between two kinds of insects in photos: that is recognition.'],
  t_targa: ['System reading arriving trucks\' license plates', 'It recognizes letters and numbers in an image to identify the vehicle.'],
  t_voce_cani: ['Audio sensor distinguishing sheepdogs from wolves', 'It classifies a sound into the right category: this AI recognizes.'],
  t_latte_domani: ['AI estimating next week\'s milk production', 'It uses past data to estimate a future amount: it is predicting.'],
  t_prezzo_mele: ['AI estimating how many apple crates are needed Sunday', 'It forecasts a future number from weather and past sales: it predicts.'],
  t_guasto_trattore: ['AI warning if a tractor bearing will fail in a few days', 'It estimates an event that hasn\'t happened yet: predictive maintenance.'],
  t_acqua_campo: ['AI calculating water needs for the coming days', 'From soil and satellite data, it forecasts how much water will be needed.'],
  t_locandina: ['AI designing a brand-new poster for the village fair', 'It creates a brand-new image from scratch from a description: it generates.'],
  t_ricetta: ['Chatbot writing new recipes with Matese produce', 'It produces original text word by word: that is generative AI.'],
  t_jingle: ['AI composing a short original jingle for a video', 'It creates a brand-new melody after learning from many songs: it generates.'],
  t_lettera: ['AI writing an advertisement flyer for chestnuts', 'It invents and writes a complete new text: this AI generates.'],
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
  r_ponte: ['The Narrow Bridge', 'With low curiosity the robot misses the clean crossing: turn up curiosity!'],
  r_biscotto: ['Guide Signposts', 'Tap an empty tile along the way to place 1 guide signpost for the robot!'],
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
