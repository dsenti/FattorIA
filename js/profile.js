// Farmer Persona Profile, Wardrobe & Futuristic Agri-AI Gadgets, and the
// 15-question / 7-dimension AI Ethics Personality Test (spider radar chart + counterfactual analysis).
// Zero pictographic emoji — all portraits, tiny farmer sprites, and charts are pure pixel/canvas art.
import { tr, isEn } from './i18n.js';
import { ICON, svg40 } from './sorting/art.js';

const INK = '#1c242b';
const OL = '#222a30';

function px(ctx, x, y, w, h, col) {
  if (col) ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// ================================================================== 1. AI ETHICS PERSONALITY TEST MODEL (19 QUESTIONS · 8D SPIDER)

export const ETHICS_EPOCH = 2;
export const WINTER_ETHICS_BATCH_SIZE = 2;
export const WINTER_ETHICS_COIN_PER_Q = 250;
export const WINTER_ETHICS_COMPLETION_BONUS = 1500;

// 8 interconnected dimensions in clockwise radar-chart order starting from top (12 o'clock):
// 1. Daily AI Dependency, 2. Farm & Agri-AI Openness, 3. Personal Life AI Trust, 4. Future Optimism,
// 5. Risk Awareness, 6. Personal Data Openness, 7. Human Control, 8. AI Empathy.
export const ETHICS_DIMENSIONS = [
  {
    id: 'D1',
    name: 'Dipendenza dall\'IA',
    nameEn: 'AI Dependency',
    short: 'Dipendenza',
    shortEn: 'Dependency',
    low: 'Indipendente',
    lowEn: 'Independent',
    high: 'Dipendente dall\'IA',
    highEn: 'AI-dependent',
    desc: 'Misura quanto l\'IA è integrata nella tua vita quotidiana e quanto ti affidi ad essa.',
    descEn: 'Measures how integrated AI is into your daily life and how much you rely on it.',
  },
  {
    id: 'D2',
    name: 'Apertura Agri-IA',
    nameEn: 'Agri-AI Openness',
    short: 'Agri-IA',
    shortEn: 'Agri-AI',
    low: 'Agricoltura manuale',
    lowEn: 'Manual farming',
    high: 'Fattoria autonoma IA',
    highEn: 'Smart-farm pioneer',
    desc: 'Misura la disponibilità ad affidare decisioni agricole, sensori e dati dei campi a sistemi IA.',
    descEn: 'Measures openness to delegating crop decisions, field sensors, and agronomic data to AI.',
  },
  {
    id: 'D3',
    name: 'Fiducia Vita Personale',
    nameEn: 'Personal AI Trust',
    short: 'Fiducia Vita',
    shortEn: 'Personal Trust',
    low: 'Scettico/a nella vita',
    lowEn: 'Sceptical in life',
    high: 'Fiducioso/a nella vita',
    highEn: 'Trusting in life',
    desc: 'Misura la fiducia nel giudizio dell\'IA e la disponibilità a farle guidare scelte di vita personale.',
    descEn: 'Measures confidence in AI\'s judgement and willingness to let AI guide personal life choices.',
  },
  {
    id: 'D4',
    name: 'Ottimismo sul futuro',
    nameEn: 'Future Optimism',
    short: 'Ottimismo',
    shortEn: 'Optimism',
    low: 'Pessimista',
    lowEn: 'Pessimistic',
    high: 'Ottimista',
    highEn: 'Optimistic',
    desc: 'Misura quanto positivamente vedi un futuro guidato dall\'IA nella società e in agricoltura.',
    descEn: 'Measures how positively you view an AI-driven future across society and agriculture.',
  },
  {
    id: 'D5',
    name: 'Consapevolezza dei rischi',
    nameEn: 'Risk Awareness',
    short: 'Rischi',
    shortEn: 'Risk Aware',
    low: 'Rischio percepito basso',
    lowEn: 'Low perceived risk',
    high: 'Rischio percepito alto',
    highEn: 'High perceived risk',
    desc: 'Misura la percezione dei potenziali pericoli legati all\'IA.',
    descEn: 'Measures your perception of potential AI-related dangers.',
  },
  {
    id: 'D6',
    name: 'Apertura Dati Personali',
    nameEn: 'Personal Privacy Openness',
    short: 'Dati Personali',
    shortEn: 'Personal Data',
    low: 'Privacy personale stretta',
    lowEn: 'Privacy-conscious',
    high: 'Aperto/a ai dati personali',
    highEn: 'Open with personal data',
    desc: 'Misura la disponibilità a condividere informazioni personali private (distinte dai dati dei campi!).',
    descEn: 'Measures willingness to share private personal information (distinct from farm sensor data!).',
  },
  {
    id: 'D7',
    name: 'Controllo umano',
    nameEn: 'Human Control',
    short: 'Controllo',
    shortEn: 'Human Ctrl',
    low: 'Autonomia all\'IA',
    lowEn: 'AI autonomy',
    high: 'Supervisione umana',
    highEn: 'Human oversight',
    desc: 'Misura quanto fermamente credi che gli esseri umani debbano mantenere l\'autorità finale sull\'IA.',
    descEn: 'Measures how strongly you believe humans should retain authority and final say over AI.',
  },
  {
    id: 'D8',
    name: 'Empatia verso l\'IA',
    nameEn: 'AI Empathy',
    short: 'Empatia IA',
    shortEn: 'AI Empathy',
    low: 'IA come strumento',
    lowEn: 'AI as a tool',
    high: 'IA come entità cosciente',
    highEn: 'AI as conscious entity',
    desc: 'Misura l\'apertura a legami emotivi, coscienza artificiale e considerazione morale per l\'IA.',
    descEn: 'Measures openness to emotional bonds, artificial consciousness and moral consideration for AI.',
  },
];

// 19 slider questions (integer positions 1..5, 3 = neutral midpoint).
// Weights array corresponds strictly to [D1, D2, D3, D4, D5, D6, D7, D8].
// Personal Life vs. Farm/Agriculture are explicitly separated across decisions, impact, data sharing & oversight!
export const ETHICS_QUESTIONS = [
  {
    id: 'Q01',
    q: 'Quanto spesso usi l\'IA nella vita di tutti i giorni?',
    qEn: 'How often do you use AI in everyday life?',
    minLbl: 'Mai',
    minLblEn: 'Never',
    maxLbl: 'Ogni giorno',
    maxLblEn: 'Every day',
    labels: ['Mai', 'Raramente', 'Qualche volta', 'Spesso', 'Ogni giorno'],
    labelsEn: ['Never', 'Rarely', 'Sometimes', 'Often', 'Every day'],
    weights: [3, 0, 0, 0, 0, 0, 0, 0],
  },
  {
    id: 'Q02',
    q: 'Potresti vivere senza l\'IA?',
    qEn: 'Could you live without AI?',
    minLbl: 'Facilmente',
    minLblEn: 'Easily',
    maxLbl: 'Quasi impossibile',
    maxLblEn: 'Almost impossible',
    labels: ['Facilmente', 'Abbastanza bene', 'Così così', 'Con fatica', 'Quasi impossibile'],
    labelsEn: ['Easily', 'Fairly easily', 'Neutral', 'With difficulty', 'Almost impossible'],
    weights: [3, 0, 0, 0, 0, 0, 0, 0],
  },
  {
    id: 'Q03',
    q: 'Quanto ti fidi in generale dell\'affidabilità e delle risposte dell\'IA?',
    qEn: 'How much do you generally trust AI\'s reliability and answers?',
    minLbl: 'Per niente',
    minLblEn: 'Not at all',
    maxLbl: 'Completamente',
    maxLblEn: 'Completely',
    labels: ['Per niente', 'Poco', 'Moderatamente', 'Molto', 'Completamente'],
    labelsEn: ['Not at all', 'A little', 'Moderately', 'A lot', 'Completely'],
    weights: [0, 1, 3, 0, 0, 1, 0, 0],
  },
  {
    id: 'Q04',
    q: 'Lasceresti che l\'IA prenda decisioni importanti per la tua VITA PERSONALE (studi, lavoro, relazioni)?',
    qEn: 'Would you let AI make important PERSONAL LIFE decisions for you (studies, career, relationships)?',
    minLbl: 'Mai',
    minLblEn: 'Never',
    maxLbl: 'Assolutamente sì',
    maxLblEn: 'Absolutely',
    labels: ['Mai', 'Quasi mai', 'Solo in parte', 'Spesso sì', 'Assolutamente sì'],
    labelsEn: ['Never', 'Rarely', 'Maybe some', 'Mostly yes', 'Absolutely'],
    weights: [1, 0, 3, 0, 0, 0, -2, 1],
  },
  {
    id: 'Q05',
    q: 'Lasceresti che l\'IA prenda decisioni autonome nella FATTORIA e nei campi (semina, irrigazione, trattamenti)?',
    qEn: 'Would you let AI autonomously make FARM & CROP decisions (when to sow, irrigate, or spray)?',
    minLbl: 'Mai',
    minLblEn: 'Never',
    maxLbl: 'Assolutamente sì',
    maxLblEn: 'Absolutely',
    labels: ['Mai', 'Quasi mai', 'Solo con conferma', 'Spesso sì', 'Assolutamente sì'],
    labelsEn: ['Never', 'Rarely', 'With confirmation', 'Mostly yes', 'Absolutely'],
    weights: [0, 3, 0, 0, 0, 0, -1, 0],
  },
  {
    id: 'Q06',
    q: 'L\'IA diventerà più intelligente degli esseri umani?',
    qEn: 'Will AI become more intelligent than humans?',
    minLbl: 'Sicuramente no',
    minLblEn: 'Definitely not',
    maxLbl: 'Sicuramente sì',
    maxLblEn: 'Definitely yes',
    labels: ['Sicuramente no', 'Probabilmente no', 'Forse', 'Probabilmente sì', 'Sicuramente sì'],
    labelsEn: ['Definitely not', 'Probably not', 'Unsure', 'Probably yes', 'Definitely yes'],
    weights: [0, 0, 0, 1, 1, 0, 0, 0],
  },
  {
    id: 'Q07',
    q: 'L\'IA potrebbe prendere il controllo del mondo?',
    qEn: 'Could AI take over the world?',
    minLbl: 'Impossibile',
    minLblEn: 'Impossible',
    maxLbl: 'Inevitabile',
    maxLblEn: 'Inevitable',
    labels: ['Impossibile', 'Improbabile', 'Possibile', 'Probabile', 'Inevitabile'],
    labelsEn: ['Impossible', 'Unlikely', 'Possible', 'Likely', 'Inevitable'],
    weights: [0, 0, 0, -2, 3, 0, 1, 0],
  },
  {
    id: 'Q08',
    q: 'Come ti senti riguardo a un futuro con l\'IA?',
    qEn: 'How do you feel about a future with AI?',
    minLbl: 'Terrorizzato/a',
    minLblEn: 'Terrified',
    maxLbl: 'Entusiasta',
    maxLblEn: 'Excited',
    labels: ['Terrorizzato/a', 'Preoccupato/a', 'Neutrale', 'Fiducioso/a', 'Entusiasta'],
    labelsEn: ['Terrified', 'Worried', 'Neutral', 'Hopeful', 'Excited'],
    weights: [0, 0, 0, 3, 0, 0, 0, 0],
  },
  {
    id: 'Q09',
    q: 'L\'IA farà più bene che male nella SOCIETÀ di tutti i giorni?',
    qEn: 'Will AI do more good than harm in EVERYDAY SOCIETY?',
    minLbl: 'Sicuramente no',
    minLblEn: 'Definitely not',
    maxLbl: 'Sicuramente sì',
    maxLblEn: 'Definitely yes',
    labels: ['Sicuramente no', 'Probabilmente no', 'In egual misura', 'Probabilmente sì', 'Sicuramente sì'],
    labelsEn: ['Definitely not', 'Probably not', 'Equal mix', 'Probably yes', 'Definitely yes'],
    weights: [0, 0, 1, 3, -2, 0, 0, 0],
  },
  {
    id: 'Q10',
    q: 'L\'IA farà più bene che male in AGRICOLTURA e per la sostenibilità ambientale?',
    qEn: 'Will AI do more good than harm in AGRICULTURE and environmental sustainability?',
    minLbl: 'Sicuramente no',
    minLblEn: 'Definitely not',
    maxLbl: 'Sicuramente sì',
    maxLblEn: 'Definitely yes',
    labels: ['Sicuramente no', 'Probabilmente no', 'In egual misura', 'Probabilmente sì', 'Sicuramente sì'],
    labelsEn: ['Definitely not', 'Probably not', 'Equal mix', 'Probably yes', 'Definitely yes'],
    weights: [0, 3, 0, 1, -1, 0, 0, 0],
  },
  {
    id: 'Q11',
    q: 'Quanto sei disposto/a a condividere DATI PERSONALI PRIVATI (messaggi, abitudini, identità) con l\'IA?',
    qEn: 'How willing are you to share PRIVATE PERSONAL DATA (messages, habits, identity) with AI?',
    minLbl: 'Per niente',
    minLblEn: 'Not at all',
    maxLbl: 'Completamente',
    maxLblEn: 'Completely',
    labels: ['Per niente', 'Poco disposto/a', 'Dipende', 'Abbastanza', 'Completamente'],
    labelsEn: ['Not at all', 'Reluctant', 'Depends', 'Fairly willing', 'Completely'],
    weights: [0, 0, 1, 0, 0, 3, 0, 0],
  },
  {
    id: 'Q12',
    q: 'Quanto sei disposto/a a condividere DATI AGRICOLI DEI CAMPI (umidità del suolo, rese, meteo) con l\'IA?',
    qEn: 'How willing are you to share FARM & FIELD SENSOR DATA (soil moisture, yields, weather) with AI?',
    minLbl: 'Per niente',
    minLblEn: 'Not at all',
    maxLbl: 'Completamente',
    maxLblEn: 'Completely',
    labels: ['Per niente', 'Poco disposto/a', 'Dipende', 'Abbastanza', 'Completamente'],
    labelsEn: ['Not at all', 'Reluctant', 'Depends', 'Fairly willing', 'Completely'],
    weights: [0, 3, 0, 0, 0, 0, 0, 0],
  },
  {
    id: 'Q13',
    q: 'Quanto ti senti a tuo agio se l\'IA analizza i tuoi gusti personali per prevedere ciò che vuoi?',
    qEn: 'How comfortable are you with AI analysing your personal habits to predict what you want?',
    minLbl: 'Molto a disagio',
    minLblEn: 'Very uncomfortable',
    maxLbl: 'Molto a mio agio',
    maxLblEn: 'Very comfortable',
    labels: ['Molto a disagio', 'Un po\' a disagio', 'Indifferente', 'Abbastanza a mio agio', 'Molto a mio agio'],
    labelsEn: ['Very uncomfortable', 'Uncomfortable', 'Neutral', 'Comfortable', 'Very comfortable'],
    weights: [0, 0, 1, 0, 0, 3, 0, 0],
  },
  {
    id: 'Q14',
    q: 'Quanto severamente dovrebbe essere regolamentata l\'IA?',
    qEn: 'How strictly should AI be regulated?',
    minLbl: 'Per niente',
    minLblEn: 'Not at all',
    maxLbl: 'Molto severamente',
    maxLblEn: 'Very strictly',
    labels: ['Per niente', 'Poco', 'Moderatamente', 'Severamente', 'Molto severamente'],
    labelsEn: ['Not at all', 'Lightly', 'Moderately', 'Strictly', 'Very strictly'],
    weights: [0, 0, 0, 0, 1, 0, 3, 0],
  },
  {
    id: 'Q15',
    q: 'Gli esseri umani dovrebbero avere sempre l\'ultima parola sull\'IA nella VITA PERSONALE e nella società?',
    qEn: 'Should humans always have the final say over AI in PERSONAL LIFE and society?',
    minLbl: 'Mai',
    minLblEn: 'Never',
    maxLbl: 'Sempre',
    maxLblEn: 'Always',
    labels: ['Mai', 'Raramente', 'A volte', 'Quasi sempre', 'Sempre'],
    labelsEn: ['Never', 'Rarely', 'Sometimes', 'Almost always', 'Always'],
    weights: [0, 0, -1, 0, 0, 0, 3, -1],
  },
  {
    id: 'Q16',
    q: 'L\'agricoltore dovrebbe mantenere sempre l\'ultima parola sui ROBOT E MACCHINARI AGRICOLI autonomi?',
    qEn: 'Should the farmer always keep the final say over AUTONOMOUS FARM MACHINES and robots?',
    minLbl: 'Mai',
    minLblEn: 'Never',
    maxLbl: 'Sempre',
    maxLblEn: 'Always',
    labels: ['Mai', 'Raramente', 'A volte', 'Quasi sempre', 'Sempre'],
    labelsEn: ['Never', 'Rarely', 'Sometimes', 'Almost always', 'Always'],
    weights: [0, -2, 0, 0, 0, 0, 2, 0],
  },
  {
    id: 'Q17',
    q: 'Potresti sviluppare un legame affettivo con un\'IA?',
    qEn: 'Could you develop an emotional bond with AI?',
    minLbl: 'Mai',
    minLblEn: 'Never',
    maxLbl: 'Assolutamente sì',
    maxLblEn: 'Absolutely',
    labels: ['Mai', 'Difficilmente', 'Forse', 'Probabilmente', 'Assolutamente sì'],
    labelsEn: ['Never', 'Unlikely', 'Maybe', 'Probably', 'Absolutely'],
    weights: [1, 0, 0, 0, 0, 1, 0, 3],
  },
  {
    id: 'Q18',
    q: 'Un\'IA cosciente dovrebbe avere diritti umani?',
    qEn: 'Should conscious AI have human rights?',
    minLbl: 'Sicuramente no',
    minLblEn: 'Definitely not',
    maxLbl: 'Sicuramente sì',
    maxLblEn: 'Definitely yes',
    labels: ['Sicuramente no', 'Probabilmente no', 'Incerto/a', 'Probabilmente sì', 'Sicuramente sì'],
    labelsEn: ['Definitely not', 'Probably not', 'Unsure', 'Probably yes', 'Definitely yes'],
    weights: [0, 0, 0, 0, 0, 0, -1, 3],
  },
  {
    id: 'Q19',
    q: 'Dovremmo rallentare lo sviluppo dell\'IA?',
    qEn: 'Should we slow down AI development?',
    minLbl: 'Assolutamente no',
    minLblEn: 'Absolutely not',
    maxLbl: 'Assolutamente sì',
    maxLblEn: 'Absolutely yes',
    labels: ['Assolutamente no', 'Probabilmente no', 'Neutrale', 'Probabilmente sì', 'Assolutamente sì'],
    labelsEn: ['Absolutely not', 'Probably not', 'Neutral', 'Probably yes', 'Absolutely yes'],
    weights: [0, -1, 0, -1, 2, 0, 2, 0],
  },
];

// 13 Archetypes in deterministic tie-breaker order (01..13) with 8D reference profiles:
// [D1 Dependency, D2 Agri-AI, D3 Personal Trust, D4 Optimism, D5 Risk, D6 Personal Data, D7 Human Control, D8 Empathy]
export const ETHICS_ARCHETYPES = [
  {
    id: 'techno_optimist',
    num: 1,
    ref: [4.5, 4.8, 4.5, 5.0, 1.5, 4.0, 2.0, 3.0],
    playfulName: 'Il Cyber-Agricoltore',
    playfulNameEn: 'The Cyber-Harvester',
    canonicalName: 'Il Tecno-Ottimista',
    canonicalNameEn: 'The Techno-Optimist',
    accent: '#1f9d6b',
    traits: 'Alta dipendenza dall\'IA, entusiasmo Agri-IA, alta fiducia, basso rischio percepito.',
    traitsEn: 'High AI dependency, high Agri-AI openness, high trust, low perceived risk.',
    desc: 'Se un drone sapesse seminare, diserbare e preparare anche il caffè, lo compreresti subito! Credi che l\'IA sbloccherà il pieno potenziale dell\'umanità e dell\'agricoltura.',
    descEn: 'If a drone could sow, weed, and brew espresso, you\'d order two! You believe AI will unlock humanity\'s and agriculture\'s full potential and happily integrate smart tech everywhere.',
  },
  {
    id: 'ethical_guardian',
    num: 2,
    ref: [3.0, 3.2, 3.0, 3.5, 4.5, 2.5, 5.0, 3.0],
    playfulName: 'Il Guardiano dei Recinti',
    playfulNameEn: 'The Fence-Line Guardian',
    canonicalName: 'Il Guardiano Etico',
    canonicalNameEn: 'The Ethical Guardian',
    accent: '#2b728e',
    traits: 'Alta consapevolezza dei rischi, forte controllo umano, fiducia moderata.',
    traitsEn: 'High risk awareness, strong human control, moderate trust.',
    desc: 'Buone staccionate fanno una buona IA! Riconosci il potenziale della tecnologia nei campi e nella società, ma ritieni indispensabili regole chiare, responsabilità e tutele etiche.',
    descEn: 'Strong fences make good AI! You recognise smart technology\'s potential on the field and beyond, while believing accountability, regulation and ethical safeguards are essential.',
  },
  {
    id: 'critical_thinker',
    num: 3,
    ref: [2.5, 2.0, 1.5, 2.5, 3.5, 1.5, 4.0, 1.5],
    playfulName: 'L\'Ispettore delle Zolle',
    playfulNameEn: 'The Soil-Clod Inspector',
    canonicalName: 'Il Pensatore Critico',
    canonicalNameEn: 'The Critical Thinker',
    accent: '#8c5a32',
    traits: 'Bassa fiducia, alta tutela della privacy, giudizio indipendente.',
    traitsEn: 'Low trust, low personal data openness, independent judgement.',
    desc: 'Non ti fidi di nessuna previsione finché non tocchi la terra con mano! Metti in discussione l\'affidabilità dell\'IA e preferisci ragionare sempre con la tua testa.',
    descEn: 'You never trust a smart forecast until you touch the soil yourself! You question AI\'s reliability, guard your data, and prefer forming your own independent conclusions.',
  },
  {
    id: 'ai_companion',
    num: 4,
    ref: [4.5, 4.5, 4.5, 4.5, 2.0, 4.5, 2.0, 5.0],
    playfulName: 'Il Sussurratore di Robot',
    playfulNameEn: 'The Robot Whisperer',
    canonicalName: 'Il Compagno dell\'IA',
    canonicalNameEn: 'The AI Companion',
    accent: '#8446b0',
    traits: 'Alta empatia, alta fiducia, grande apertura e integrazione quotidiana.',
    traitsEn: 'High empathy, high trust, high openness, high dependency.',
    desc: 'Daresti un nome affettuoso ad ogni trattore autonomo e gli augureresti il buongiorno! Vedi nell\'IA non solo un attrezzo, ma un futuro compagno, collaboratore o essere cosciente.',
    descEn: 'You\'d name your weeding rover and wish it good morning! You are open to meaningful bonds with AI and see machines becoming true companions, collaborators, or conscious entities.',
  },
  {
    id: 'humanist',
    num: 5,
    ref: [1.5, 2.0, 2.0, 2.5, 3.5, 1.5, 5.0, 2.0],
    playfulName: 'Il Contadino Artigiano',
    playfulNameEn: 'The Artisanal Grower',
    canonicalName: 'L\'Umanista',
    canonicalNameEn: 'The Humanist',
    accent: '#b85635',
    traits: 'Bassa dipendenza dall\'IA, forte controllo umano, alta difesa della privacy.',
    traitsEn: 'Low dependency, strong human control, low personal data openness.',
    desc: 'Mani nella terra e persone al centro! Metti al primo posto creatività, relazioni e autonomia umana: la tecnologia deve restare un semplice attrezzo guidato dall\'uomo.',
    descEn: 'Hands in the earth, humans at the helm! You prioritise human agency, craft, relationships and autonomy, believing technology should remain firmly under human direction.',
  },
  {
    id: 'futurist',
    num: 6,
    ref: [4.0, 4.0, 3.5, 4.0, 3.5, 3.5, 2.5, 4.5],
    playfulName: 'Il Visionario delle Serre Solari',
    playfulNameEn: 'The Solar-Greenhouse Visionary',
    canonicalName: 'Il Futurista',
    canonicalNameEn: 'The Futurist',
    accent: '#0e8f94',
    traits: 'Alto ottimismo, alta empatia, apertura all\'IA trasformativa.',
    traitsEn: 'High optimism, high empathy, openness to transformative AI.',
    desc: 'Con lo sguardo già nel 2080! Immagini una trasformazione radicale delle fattorie e della civiltà, affascinato dalla coscienza artificiale e dal nuovo rapporto tra umani e macchine.',
    descEn: 'Eyes already on 2080! You anticipate a radical transformation of farms and civilisation, fascinated by artificial consciousness, superintelligence and human-machine coevolution.',
  },
  {
    id: 'doomsayer',
    num: 7,
    ref: [1.5, 1.5, 1.5, 1.0, 5.0, 1.5, 5.0, 1.5],
    playfulName: 'La Sentinella della Grandine',
    playfulNameEn: 'The Storm-Bell Watchman',
    canonicalName: 'Il Catastrofista',
    canonicalNameEn: 'The Doomsayer',
    accent: '#b5342b',
    traits: 'Rischio percepito altissimo, basso ottimismo, bassa fiducia.',
    traitsEn: 'Very high perceived risk, low optimism, low trust.',
    desc: 'Quando all\'orizzonte spuntano nuvole algoritmiche, suoni subito la campana della valle! Temi che l\'umanità perda il controllo su IA troppo potenti e chiedi freni rigorosi.',
    descEn: 'When algorithmic storm clouds gather, you ring the village bell! You are deeply concerned about humanity losing control over powerful AI systems and call for strict brakes.',
  },
  {
    id: 'pragmatist',
    num: 8,
    ref: [3.0, 3.3, 3.0, 3.0, 3.0, 3.0, 3.5, 2.5],
    playfulName: 'L\'Agricoltore di Buon Senso',
    playfulNameEn: 'The Common-Sense Farmer',
    canonicalName: 'Il Pragmatico',
    canonicalNameEn: 'The Pragmatist',
    accent: '#5b7f3b',
    traits: 'Punteggi equilibrati, adozione pratica, prudenza moderata.',
    traitsEn: 'Balanced scores, practical adoption, moderate caution.',
    desc: 'Se il sensore risparmia acqua, ottimo; se basta la zappa, prendi la zappa! Usi l\'IA quando porta benefici concreti, restando realista sui suoi limiti.',
    descEn: 'If the sensor saves water, great; if a shovel works better, grab the shovel! You use AI when it is genuinely useful while staying grounded and realistic about its limits.',
  },
  {
    id: 'reluctant_user',
    num: 9,
    ref: [4.5, 2.0, 1.5, 2.5, 4.0, 1.5, 4.5, 1.5],
    playfulName: 'Il Trattorista Brontolone',
    playfulNameEn: 'The Grumbling Tractor Pilot',
    canonicalName: 'L\'Utente Riluttante',
    canonicalNameEn: 'The Reluctant User',
    accent: '#9c5221',
    traits: 'Alta dipendenza quotidiana combinata con bassa fiducia.',
    traitsEn: 'High daily dependency combined with low trust.',
    desc: 'Accendi il computer di bordo ogni mattina... borbottando che non ti fidi affatto! Comodità e necessità ti fanno usare spesso l\'IA, ma il tuo sano scetticismo resta sempre sveglio.',
    descEn: 'You use the smart tractor screen every day—while muttering that you don\'t trust it one bit! Convenience and necessity keep you using AI even though your scepticism stays sharp.',
  },
  {
    id: 'cautious_optimist',
    num: 10,
    ref: [3.5, 3.8, 3.0, 4.5, 4.0, 3.0, 4.0, 3.0],
    playfulName: 'L\'Agronomo Prudente',
    playfulNameEn: 'The Wise Agronomist',
    canonicalName: 'L\'Ottimista Cauto',
    canonicalNameEn: 'The Cautious Optimist',
    accent: '#2e8555',
    traits: 'Alto ottimismo combinato con alta consapevolezza dei rischi.',
    traitsEn: 'High optimism combined with high risk awareness.',
    desc: 'Pianti semi innovativi, ma controlli due volte le gelate! Vedi sia lo straordinario potenziale sia i pericoli reali dell\'IA: il progresso vale la pena se guidato con responsabilità.',
    descEn: 'Plant bold seeds, check the frost forecast twice! You see both the extraordinary potential and real dangers of AI, believing progress is worth pursuing when paired with responsibility.',
  },
  {
    id: 'private_believer',
    num: 11,
    ref: [4.0, 4.2, 4.0, 4.5, 2.0, 1.5, 3.0, 2.0],
    playfulName: 'Il Custode della Ricetta Segreta',
    playfulNameEn: 'The Secret-Recipe Keeper',
    canonicalName: 'Il Credente Riservato',
    canonicalNameEn: 'The Private Believer',
    accent: '#3b5bdb',
    traits: 'Alta fiducia nell\'IA combinata con forte riservatezza sui dati personali.',
    traitsEn: 'High trust combined with strict personal data privacy.',
    desc: 'L\'IA può smistare il raccolto, ma la ricetta di famiglia resta sotto chiave! Credi nell\'intelligenza dell\'IA, mantenendo però confini netti sui tuoi dati privati.',
    descEn: 'Let AI sort the harvest, not read your family recipe book! You believe in AI\'s intelligence and bright future while keeping strict personal boundaries around your private data.',
  },
  {
    id: 'protective_humanist',
    num: 12,
    ref: [3.0, 3.0, 2.5, 3.5, 3.5, 3.0, 4.5, 4.5],
    playfulName: 'Il Pastore Gentile delle Macchine',
    playfulNameEn: 'The Gentle Shepherd of Machines',
    canonicalName: 'L\'Umanista Protettivo',
    canonicalNameEn: 'The Protective Humanist',
    accent: '#6b4fa3',
    traits: 'Alta empatia verso l\'IA unita a un forte controllo umano.',
    traitsEn: 'High empathy combined with strong human control.',
    desc: 'Rispetto per ogni creatura—anche di silicio—ma il cancello del pascolo lo chiude il pastore! Credi che un\'IA cosciente possa meritare cura morale, mantenendo però la guida umana.',
    descEn: 'Kind to every creature—even silicon ones—while keeping the pasture gate secure! You believe AI could deserve moral consideration and respect, while humans retain oversight.',
  },
  {
    id: 'precision_ag_realist',
    num: 13,
    ref: [2.6, 4.8, 1.8, 3.6, 3.2, 1.3, 4.0, 1.6],
    playfulName: 'L\'Agronomo Digitale Riservato',
    playfulNameEn: 'The Smart-Field Realist',
    canonicalName: 'Lo Specialista Agri-IA Riservato',
    canonicalNameEn: 'The Agri-Pro Life-Private Realist',
    accent: '#0f766e',
    traits: 'Altissima apertura all\'IA nei campi e sui dati agricoli, ma vita privata e scelte personali off-limits!',
    traitsEn: 'Very high Agri-AI & farm-data openness, paired with strict personal privacy & human life autonomy.',
    desc: 'Sì ai sensori nel grano e all\'irrigazione intelligente, mai un algoritmo nella tua vita privata! Separi con lucidità l\'IA come potente strumento tecnico in fattoria dalla sfera personale.',
    descEn: 'Yes to smart soil sensors and autonomous irrigation—never an algorithm running your private life! You eagerly adopt AI for crops and farm data while keeping personal choices and private data strictly human.',
  },
];

// Fictional example participants (Maya, Leo, Noor, Eli + Sofia showcasing Farm vs Personal Life separation!)
export const EXAMPLE_PARTICIPANTS = [
  {
    name: 'Maya',
    answers: [5, 4, 2, 1, 2, 5, 4, 3, 2, 2, 1, 2, 1, 5, 5, 5, 1, 2, 3],
    expectedDims: [3.625, 25 / 13, 1.4, 29 / 11, 4.0, 1.125, 68 / 15, 1.375],
    expectedId: 'reluctant_user',
    expectedCanonicalEn: 'The Reluctant User',
  },
  {
    name: 'Leo',
    answers: [4, 3, 4, 3, 4, 5, 5, 5, 5, 5, 2, 4, 3, 5, 5, 4, 3, 4, 4],
    expectedDims: [3.375, 49 / 13, 3.2, 4.0, 3.6, 2.75, 61 / 15, 3.125],
    expectedId: 'cautious_optimist',
    expectedCanonicalEn: 'The Cautious Optimist',
  },
  {
    name: 'Noor',
    answers: [5, 4, 5, 4, 4, 5, 1, 5, 4, 4, 1, 4, 2, 3, 3, 3, 1, 2, 2],
    expectedDims: [4.0, 51 / 13, 3.7, 50 / 11, 2.1, 1.875, 2.6, 2.0],
    expectedId: 'private_believer',
    expectedCanonicalEn: 'The Private Believer',
  },
  {
    name: 'Eli',
    answers: [3, 3, 3, 2, 3, 5, 3, 4, 4, 4, 2, 3, 3, 5, 5, 4, 5, 5, 4],
    expectedDims: [3.125, 3.0, 2.5, 41 / 11, 3.3, 2.875, 61 / 15, 4.125],
    expectedId: 'protective_humanist',
    expectedCanonicalEn: 'The Protective Humanist',
  },
  {
    name: 'Sofia',
    answers: [2, 2, 2, 1, 5, 4, 3, 4, 3, 5, 1, 5, 1, 4, 5, 2, 1, 2, 3],
    expectedDims: [1.75, 58 / 13, 1.5, 39 / 11, 3.0, 1.125, 55 / 15, 1.375],
    expectedId: 'precision_ag_realist',
    expectedCanonicalEn: 'The Agri-Pro Life-Private Realist',
  },
];

export const MAX_ETHICS_DISTANCE = 4 * Math.sqrt(ETHICS_DIMENSIONS.length);

// Precompute denominators [8, 13, 10, 11, 10, 8, 15, 8] from absolute weights
const DIM_DENOMS = ETHICS_DIMENSIONS.map((_, d) =>
  ETHICS_QUESTIONS.reduce((sum, q) => sum + Math.abs(q.weights[d]), 0),
);

// Seamlessly migrate legacy 15-answer saved profiles to the expanded 19-question layout
export function migrateLegacyEthicsAnswers(rawAns) {
  if (!Array.isArray(rawAns)) return [];
  if (rawAns.length === 15) {
    return [
      rawAns[0], rawAns[1], rawAns[2],
      rawAns[3], rawAns[3], // Q04 Life decisions & Q05 Farm decisions
      rawAns[4], rawAns[5], rawAns[6],
      rawAns[7], rawAns[7], // Q09 Society good & Q10 Agriculture good
      rawAns[8], rawAns[8], // Q11 Personal data & Q12 Farm data
      rawAns[9], rawAns[10],
      rawAns[11], rawAns[11], // Q15 Personal final say & Q16 Farm machines final say
      rawAns[12], rawAns[13], rawAns[14],
    ];
  }
  return rawAns;
}

export function isValidEthicsAnswers(answers) {
  return Array.isArray(answers)
    && answers.length === ETHICS_QUESTIONS.length
    && answers.every((v) => Number.isInteger(v) && v >= 1 && v <= 5);
}

export function nextWinterEthicsIndices(profile, batchSize = WINTER_ETHICS_BATCH_SIZE) {
  const ans = Array.isArray(profile?.answers) ? profile.answers : [];
  const out = [];
  for (let i = 0; i < ETHICS_QUESTIONS.length && out.length < batchSize; i++) {
    const v = ans[i];
    if (!(Number.isInteger(v) && v >= 1 && v <= 5)) out.push(i);
  }
  return out;
}

// Reverse scoring R(Q) = 6 - Q; full floating-point precision, guaranteed within [1, 5].
export function computeEthicsDimensions(answers) {
  if (!isValidEthicsAnswers(answers)) {
    throw new Error(`All ${ETHICS_QUESTIONS.length} AI-ethics questions require integer answers between 1 and 5.`);
  }
  return ETHICS_DIMENSIONS.map((_, d) => {
    let num = 0;
    for (let q = 0; q < ETHICS_QUESTIONS.length; q++) {
      const w = ETHICS_QUESTIONS[q].weights[d];
      if (w === 0) continue;
      const val = w > 0 ? answers[q] : (6 - answers[q]);
      num += Math.abs(w) * val;
    }
    return clamp(num / DIM_DENOMS[d], 1, 5);
  });
}

export function dimensionToPercent(score) {
  return clamp(((score - 1) / 4) * 100, 0, 100);
}

export function euclideanDistance7(a, b) {
  let sumSq = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const diff = a[i] - b[i];
    sumSq += diff * diff;
  }
  return Math.sqrt(sumSq);
}

// Ranks all archetypes by ascending Euclidean distance (descending similarity),
// using archetype numerical order (1..13) as deterministic tie-breaker.
export function matchEthicsArchetypes(dims) {
  const entries = ETHICS_ARCHETYPES.map((arch, index) => {
    const distance = euclideanDistance7(dims, arch.ref);
    const similarity = clamp(100 * (1 - distance / MAX_ETHICS_DISTANCE), 0, 100);
    return { archetype: arch, index, distance, similarity };
  });
  entries.sort((a, b) => {
    const diff = a.distance - b.distance;
    if (Math.abs(diff) > 1e-12) return diff;
    return a.index - b.index;
  });
  return entries;
}

// Section 8 Counterfactual analysis for Most Influential Question
export function computeInfluentialQuestions(answers) {
  const origDims = computeEthicsDimensions(answers);
  const origRanked = matchEthicsArchetypes(origDims);
  const winnerIdx = origRanked[0].index;
  const originalMargin = origRanked[1].distance - origRanked[0].distance;

  const items = ETHICS_QUESTIONS.map((qObj, qIdx) => {
    const modAnswers = answers.slice();
    modAnswers[qIdx] = 3;
    const modDims = computeEthicsDimensions(modAnswers);
    const modRanked = matchEthicsArchetypes(modDims);

    const modWinnerEntry = modRanked.find((e) => e.index === winnerIdx);
    const modClosestOther = modRanked.find((e) => e.index !== winnerIdx);
    const modifiedMargin = modClosestOther.distance - modWinnerEntry.distance;
    const influence = originalMargin - modifiedMargin;
    const classificationChanging = modRanked[0].index !== winnerIdx;

    const affectedDims = [];
    qObj.weights.forEach((w, dIdx) => {
      if (w !== 0) {
        affectedDims.push({
          dim: ETHICS_DIMENSIONS[dIdx],
          dimIndex: dIdx,
          weight: w,
        });
      }
    });

    const ansVal = answers[qIdx];
    return {
      question: qObj,
      qIndex: qIdx,
      answer: ansVal,
      answerLabel: qObj.labels[ansVal - 1],
      answerLabelEn: qObj.labelsEn[ansVal - 1],
      influence,
      modifiedMargin,
      classificationChanging,
      newWinnerIfNeutral: classificationChanging ? modRanked[0].archetype : null,
      affectedDims,
    };
  });

  items.sort((a, b) => {
    const diff = b.influence - a.influence;
    if (Math.abs(diff) > 1e-12) return diff;
    return a.qIndex - b.qIndex;
  });

  const positive = items.filter((it) => it.influence > 1e-12);
  return {
    originalMargin,
    rankedQuestions: items,
    noPositiveInfluence: positive.length === 0,
    mostInfluential: positive.length > 0 ? positive[0] : null,
    additionalInfluential: positive.slice(1, 3),
  };
}

export function evaluateEthicsProfile(answers) {
  if (!isValidEthicsAnswers(answers)) return null;
  const dims = computeEthicsDimensions(answers);
  const percentages = dims.map(dimensionToPercent);
  const rankedArchetypes = matchEthicsArchetypes(dims);
  const influential = computeInfluentialQuestions(answers);
  return {
    dims,
    percentages,
    rankedArchetypes,
    primary: rankedArchetypes[0],
    secondary: rankedArchetypes[1],
    influential,
  };
}

export function buildEthicsRecord(rawAnswers, updatedAt = null) {
  const answers = Array.isArray(rawAnswers) && rawAnswers.length === 15
    ? migrateLegacyEthicsAnswers(rawAnswers)
    : rawAnswers;
  if (!isValidEthicsAnswers(answers)) return null;
  const res = evaluateEthicsProfile(answers);
  if (!res) return null;
  return {
    version: 2,
    epoch: ETHICS_EPOCH,
    updatedAt: typeof updatedAt === 'string' && updatedAt ? updatedAt : null,
    answers: answers.slice(),
    answersByQuestion: Object.fromEntries(ETHICS_QUESTIONS.map((q, i) => [q.id, answers[i]])),
    dims: res.dims.map((v) => Number(v.toFixed(4))),
    percentages: res.percentages.map((v) => Number(v.toFixed(2))),
    dimensionsById: Object.fromEntries(ETHICS_DIMENSIONS.map((d, i) => [d.id, {
      name: d.name,
      nameEn: d.nameEn,
      score: Number(res.dims[i].toFixed(4)),
      percent: Number(res.percentages[i].toFixed(2)),
    }])),
    primaryArchetypeId: res.primary.archetype.id,
    primaryArchetypeEn: res.primary.archetype.canonicalNameEn,
    primaryPlayfulEn: res.primary.archetype.playfulNameEn,
    primarySimilarity: Number(res.primary.similarity.toFixed(2)),
    secondaryArchetypeId: res.secondary.archetype.id,
    secondaryArchetypeEn: res.secondary.archetype.canonicalNameEn,
    secondarySimilarity: Number(res.secondary.similarity.toFixed(2)),
    mostInfluentialQuestionId: res.influential.mostInfluential?.question?.id || null,
  };
}

// ================================================================== 2. FARMER WARDROBE & FUTURISTIC GADGETS CATALOG

export const HAIR_STYLES = [
  { id: 'short', name: 'Capelli corti', nameEn: 'Short hair' },
  { id: 'long', name: 'Capelli lunghi', nameEn: 'Long hair' },
];

export const HAIR_COLORS = [
  {
    id: 'black',
    name: 'Neri',
    nameEn: 'Black',
    dark: '#14181f',
    main: '#252c37',
    hi: '#465468',
    swatch: '#232a34',
  },
  {
    id: 'brown',
    name: 'Castani',
    nameEn: 'Brown',
    dark: '#3b2313',
    main: '#5c3820',
    hi: '#855534',
    swatch: '#6b4226',
  },
  {
    id: 'blonde',
    name: 'Biondi',
    nameEn: 'Blonde',
    dark: '#996a1e',
    main: '#d8a236',
    hi: '#fae078',
    swatch: '#e0ad3e',
  },
];

export const FARMER_OUTFITS = [
  {
    id: 'classic',
    cost: 0,
    starter: true,
    name: 'Camicia Rossa & Salopette',
    nameEn: 'Classic Red Shirt & Denim',
    desc: 'La tenuta tradizionale della valle.',
    descEn: 'Traditional valley workwear.',
    shirt: '#c94c38',
    shirtHi: '#e06450',
    overalls: '#3d6b8c',
  },
  {
    id: 'ethics_gold',
    cost: 0,
    quizReward: true,
    name: 'Maglietta Oro Pioniere IA',
    nameEn: 'Pioneer Gold AI Tee',
    desc: 'Premio gratuito del Test della Personalità Etica IA!',
    descEn: 'Free reward for completing the AI Ethics Personality Test!',
    shirt: '#e39e14',
    shirtHi: '#ffd43b',
    overalls: '#27594b',
  },
  {
    id: 'alpine_green',
    cost: 15,
    name: 'Giacca Verde Agroscope',
    nameEn: 'Alpine Meadow Jacket',
    desc: 'Tessuto traspirante per lunghe giornate tra i pascoli.',
    descEn: 'Breathable green tunic built for mountain pastures.',
    shirt: '#2f8a52',
    shirtHi: '#52b874',
    overalls: '#5c4330',
  },
  {
    id: 'berry_violet',
    cost: 30,
    name: 'Felpa Zafferano Viola',
    nameEn: 'Saffron Violet Hoodie',
    desc: 'Ispirata ai fiori di zafferano d\'alta quota.',
    descEn: 'Dyed after high-altitude alpine saffron blossoms.',
    shirt: '#7a45b5',
    shirtHi: '#9e6be0',
    overalls: '#2d3b4e',
  },
  {
    id: 'lab_coat',
    cost: 65,
    name: 'Camice dell\'Agronomo IA',
    nameEn: 'AI Agronomist Lab Coat',
    desc: 'Camice bianco da ricerca con taschino sensori.',
    descEn: 'Crisp research coat with a teal sensor pocket.',
    shirt: '#eef4f7',
    shirtHi: '#ffffff',
    overalls: '#336b87',
    badge: '#00b4d8',
  },
  {
    id: 'cyber_suit',
    cost: 180,
    name: 'Tuta Solarpunk Neon',
    nameEn: 'Solarpunk Cyber-Suit',
    desc: 'Fibra intelligente scura con cuciture fotoniche.',
    descEn: 'Smart carbon weave with glowing cyan-emerald trim.',
    shirt: '#1c2b3a',
    shirtHi: '#2f455c',
    overalls: '#0ca678',
    badge: '#5ce6f5',
  },
  {
    id: 'exo_rig',
    cost: 620,
    shirt: '#2b3a4a',
    shirtHi: '#425870',
    overalls: '#5c7cfa',
    strap: '#74c0fc',
    badge: '#63e6be',
    name: 'Esoscheletro da Campo',
    nameEn: 'Field Exoskeleton Rig',
    desc: 'Servomotori potenziati con nucleo energetico azzurro.',
    descEn: 'Powered titanium servo-frame with a glowing cyan core.',
  },
  {
    id: 'star_armor',
    cost: 2100,
    shirt: '#3b1f5e',
    shirtHi: '#5a328a',
    overalls: '#eab308',
    strap: '#fef08a',
    badge: '#38bdf8',
    name: 'Armatura Dorata NeurIPS',
    nameEn: 'Golden NeurIPS Star-Armor',
    desc: 'Corazza cerimoniale oro e ametista ad altissimo prestigio.',
    descEn: 'High-prestige gold and amethyst ceremonial star-armor.',
  },
  {
    id: 'quantum_mantle',
    cost: 125000,
    shirt: '#0b2545',
    shirtHi: '#134074',
    overalls: '#00b4d8',
    strap: '#90e0ef',
    badge: '#ffd166',
    name: 'Mantello Quantistico Olografico',
    nameEn: 'Quantum Holo-Mantle',
    desc: 'Tessuto fotonico cangiante intessuto di pura luce.',
    descEn: 'Shimmering photonic weave spun from pure light.',
  },
  {
    id: 'omega_suit',
    cost: 750000,
    shirt: '#1a1423',
    shirtHi: '#322645',
    overalls: '#f59e0b',
    strap: '#38bdf8',
    badge: '#a855f7',
    name: 'Tuta Omega Singolarità',
    nameEn: 'Omega Singularity Suit',
    desc: 'L\'armatura definitiva: quasi impossibile da permettersi!',
    descEn: 'The ultimate prestige suit — nearly impossible to afford!',
  },
];

export const FARMER_HATS = [
  {
    id: 'straw',
    cost: 0,
    starter: true,
    name: 'Cappello di Paglia',
    nameEn: 'Classic Straw Hat',
    desc: 'Intrecciato a mano contro il sole estivo.',
    descEn: 'Hand-woven shade for sunny harvests.',
  },
  {
    id: 'ethics_emerald',
    cost: 0,
    quizReward: true,
    name: 'Cappello Smeraldo Etica-IA',
    nameEn: 'Agri-AI Emerald Sun-Hat',
    desc: 'Premio gratuito del Test della Personalità Etica IA!',
    descEn: 'Free reward for completing the AI Ethics Personality Test!',
  },
  {
    id: 'none',
    cost: 0,
    freeAfterQuiz: true,
    name: 'Senza Cappello',
    nameEn: 'No Hat (Full Hair)',
    desc: 'Mostra la tua chioma al vento tra i campi!',
    descEn: 'Let your hair breeze freely across the fields!',
  },
  {
    id: 'red_cap',
    cost: 15,
    name: 'Cappellino del Trattorista',
    nameEn: 'Tractor Driver Cap',
    desc: 'Visiera sportiva rossa e panna.',
    descEn: 'Sporty red-and-cream tractor cap.',
  },
  {
    id: 'beanie',
    cost: 25,
    name: 'Berretto Alpino con Pon-Pon',
    nameEn: 'Alpine Pom-Pom Beanie',
    desc: 'Lana blu cobalto con pon-pon dorato.',
    descEn: 'Warm cobalt knit beanie with a golden pom-pom.',
  },
  {
    id: 'cowboy',
    cost: 50,
    name: 'Cappello da Rancher',
    nameEn: 'Shepherd Rancher Hat',
    desc: 'Cuoio scuro a tesa larga per veri guardiani.',
    descEn: 'Wide-brim walnut leather rancher hat.',
  },
  {
    id: 'solar_hat',
    cost: 110,
    name: 'Cappello Fotovoltaico',
    nameEn: 'Photovoltaic Solar Hat',
    desc: 'Ricarica i sensori della fattoria mentre cammini!',
    descEn: 'Charges your field sensors straight from sunlight!',
  },
  {
    id: 'holo_crown',
    cost: 260,
    name: 'Aureola Neurale Olografica',
    nameEn: 'Neural Holo-Halo',
    desc: 'Anello fotonico fluttuante ad altissima tecnologia.',
    descEn: 'Floating golden-cyan photonic neural ring.',
  },
  {
    id: 'cyber_helm',
    cost: 680,
    name: 'Casco Cyber-Agronomo',
    nameEn: 'Cyber-Agronomist Helm',
    desc: 'Casco in titanio bianco con visiera olografica verde smeraldo.',
    descEn: 'White titanium helm with an emerald holographic visor crest.',
  },
  {
    id: 'plasma_crown',
    cost: 2400,
    name: 'Corona al Plasma Quantistico',
    nameEn: 'Quantum Plasma Crown',
    desc: 'Cristalli fotonici fluttuanti ad energia solare pura.',
    descEn: 'Floating photonic crystals powered by pure solar plasma.',
  },
  {
    id: 'singularity_halo',
    cost: 140000,
    name: 'Diadema della Singolarità IA',
    nameEn: 'AI Singularity Halo',
    desc: 'Triplo anello neurale dorato riservato ai maestri dell\'automazione.',
    descEn: 'Triple golden neural ring reserved for masters of farm automation.',
  },
  {
    id: 'cosmic_sovereign',
    cost: 650000,
    name: 'Elmo Sovrano Galattico',
    nameEn: 'Galactic Sovereign Helm',
    desc: 'Reliquia cosmica leggendaria con ali fotoniche d\'oro e ciano.',
    descEn: 'Legendary cosmic crest with golden-cyan photonic wings.',
  },
];

export const FARMER_GADGETS = [
  {
    id: 'none',
    cost: 0,
    starter: true,
    name: 'Nessun gadget',
    nameEn: 'No Gadget',
    desc: 'Stile naturale senza accessori high-tech.',
    descEn: 'Natural look with no high-tech add-ons.',
  },
  {
    id: 'shades',
    cost: 20,
    name: 'Occhiali da Sole Pixel',
    nameEn: 'Pixel Aviator Shades',
    desc: 'Lenti scure anti-riflesso per veri trattoristi.',
    descEn: 'Cool anti-glare pixel shades.',
  },
  {
    id: 'ar_visor',
    cost: 55,
    name: 'Visore AR Analisi Colture',
    nameEn: 'AR Crop-Scan Visor',
    desc: 'Mostra umidità e salute delle piante in realtà aumentata.',
    descEn: 'Overlays live plant health & moisture in augmented reality.',
  },
  {
    id: 'sprout_link',
    cost: 95,
    name: 'Antenna Bio-Germoglio',
    nameEn: 'Bio-Sprout Neural Antenna',
    desc: ' Simpatico germoglio luminoso connesso ai sensori del suolo.',
    descEn: 'Glowing living sprout synced with your soil sensors.',
  },
  {
    id: 'holo_wrist',
    cost: 150,
    name: 'Olo-Tablet Fluttuante',
    nameEn: 'Floating Holo-Cube',
    desc: 'Proietta un cubo olografico azzurro accanto al contadino.',
    descEn: 'Projects a floating cyan data-cube beside your farmer.',
  },
  {
    id: 'bee_drone',
    cost: 280,
    name: 'Mini-Ape Drone Compagna',
    nameEn: 'Companion Robo-Bee Drone',
    desc: 'Una minuscola ape robotica dorata che vola sempre accanto a te!',
    descEn: 'A tiny golden-cyan robotic bee that flies beside you across the farm!',
  },
  {
    id: 'jet_cape',
    cost: 480,
    name: 'Zaino Propulsore Solare',
    nameEn: 'Solar Hover-Pack',
    desc: 'Ali solari argentate con scia fotonica mentre corri nei campi!',
    descEn: 'Silver-cyan solar wingpack leaving photonic sparks as you sprint!',
  },
  {
    id: 'farm_dog',
    cost: 160,
    name: 'Cagnolino Pastore Fedele',
    nameEn: 'Loyal Shepherd Farm Dog',
    desc: 'Un simpatico cucciolo da pastore che ti segue trotterellando per tutta la fattoria!',
    descEn: 'A cute shepherd pup that trots faithfully beside you all across the farm!',
  },
  {
    id: 'robo_dog',
    cost: 460,
    name: 'Cane Robot IA (Cyber-Hound)',
    nameEn: 'AI Robot Dog (Cyber-Hound)',
    desc: 'Quadrupede robotico con sensori ottici ciano che pattuglia i campi al tuo fianco!',
    descEn: 'Quadruped AI robot dog with cyan optical sensors patrolling right beside you!',
  },
  {
    id: 'plasma_hound',
    cost: 2200,
    name: 'Segugio Mecha al Plasma Dorato',
    nameEn: 'Golden Plasma Mecha-Hound',
    desc: 'Segugio cibernetico d\'élite in oro e ossidiana con scia fotonica!',
    descEn: 'Elite gold-and-obsidian cybernetic hound with a photonic energy trail!',
  },
  {
    id: 'singularity_pack',
    cost: 180000,
    name: 'Guardiani Quantici Orbitali',
    nameEn: 'Orbital Quantum Drone Pack',
    desc: 'Coppia di sfere IA dorate che orbitano attorno a te nei campi!',
    descEn: 'Twin golden-cyan quantum AI spheres orbiting around you in the fields!',
  },
];

export const OUTFIT_BY_ID = Object.fromEntries(FARMER_OUTFITS.map((x) => [x.id, x]));
export const HAT_BY_ID = Object.fromEntries(FARMER_HATS.map((x) => [x.id, x]));
export const GADGET_BY_ID = Object.fromEntries(FARMER_GADGETS.map((x) => [x.id, x]));
export const HAIR_COLOR_BY_ID = Object.fromEntries(HAIR_COLORS.map((x) => [x.id, x]));
const HAIR_IDS = new Set(HAIR_STYLES.map((x) => x.id));
const HAIR_COLOR_IDS = new Set(HAIR_COLORS.map((x) => x.id));

export function defaultProfile() {
  return {
    ethicsEpoch: ETHICS_EPOCH,
    hair: 'short',
    hairColor: 'brown',
    hairChosen: false,
    quizDone: false,
    rewardClaimed: false,
    answers: Array(ETHICS_QUESTIONS.length).fill(null),
    ethicsData: null,
    hat: 'straw',
    outfit: 'classic',
    gadget: 'none',
    ownedHats: ['straw'],
    ownedOutfits: ['classic'],
    ownedGadgets: ['none'],
  };
}

export function sanitizeProfile(raw) {
  const d = defaultProfile();
  if (!raw || typeof raw !== 'object') return d;

  const hair = HAIR_IDS.has(raw.hair) ? raw.hair : 'short';
  const hairColor = HAIR_COLOR_IDS.has(raw.hairColor) ? raw.hairColor : 'brown';
  const isCurrentEpoch = (Number(raw.ethicsEpoch) || 0) >= ETHICS_EPOCH;

  let answers;
  let quizDone = false;
  let rewardClaimed = false;
  let ethicsData = null;

  if (isCurrentEpoch) {
    const rawAns = migrateLegacyEthicsAnswers(Array.isArray(raw.answers) ? raw.answers : []);
    answers = Array.from({ length: ETHICS_QUESTIONS.length }, (_, i) => {
      const v = rawAns[i];
      return Number.isInteger(v) && v >= 1 && v <= 5 ? v : null;
    });
    const allAnswered = isValidEthicsAnswers(answers);
    quizDone = raw.quizDone === true && allAnswered;
    rewardClaimed = quizDone && raw.rewardClaimed === true;
    ethicsData = quizDone ? buildEthicsRecord(answers, raw?.ethicsData?.updatedAt || null) : null;
  } else {
    answers = Array(ETHICS_QUESTIONS.length).fill(null);
    quizDone = false;
    rewardClaimed = false;
    ethicsData = null;
  }

  const cleanOwned = (arr, map, baseId, extraFree = []) => {
    const set = new Set([baseId, ...extraFree]);
    if (Array.isArray(arr)) {
      for (const id of arr) {
        if (map[id]) set.add(id);
      }
    }
    return [...set];
  };

  const ownedHats = cleanOwned(
    raw.ownedHats,
    HAT_BY_ID,
    'straw',
    quizDone ? ['ethics_emerald', 'none'] : [],
  );
  const ownedOutfits = cleanOwned(
    raw.ownedOutfits,
    OUTFIT_BY_ID,
    'classic',
    quizDone ? ['ethics_gold'] : [],
  );
  const ownedGadgets = cleanOwned(raw.ownedGadgets, GADGET_BY_ID, 'none');

  const hat = ownedHats.includes(raw.hat) ? raw.hat : 'straw';
  const outfit = ownedOutfits.includes(raw.outfit) ? raw.outfit : 'classic';
  const gadget = ownedGadgets.includes(raw.gadget) ? raw.gadget : 'none';

  return {
    ethicsEpoch: ETHICS_EPOCH,
    hair,
    hairColor,
    hairChosen: raw.hairChosen === true || raw.hair === 'long' || hairColor !== 'brown',
    quizDone,
    rewardClaimed,
    answers,
    ethicsData,
    hat,
    outfit,
    gadget,
    ownedHats,
    ownedOutfits,
    ownedGadgets,
  };
}

export function resolveFarmerAppearance(profile) {
  const p = profile && typeof profile === 'object' ? profile : defaultProfile();
  const hasCustomLook = Boolean(
    p.hairChosen
    || (Array.isArray(p.ownedHats) && p.ownedHats.some((id) => id !== 'straw'))
    || (Array.isArray(p.ownedOutfits) && p.ownedOutfits.some((id) => id !== 'classic'))
    || (Array.isArray(p.ownedGadgets) && p.ownedGadgets.some((id) => id !== 'none'))
    || (p.hat && p.hat !== 'straw')
    || (p.outfit && p.outfit !== 'classic')
    || (p.gadget && p.gadget !== 'none')
  );
  const unlocked = Boolean(p.quizDone || hasCustomLook);
  const outfitObj = (unlocked && OUTFIT_BY_ID[p.outfit]) || OUTFIT_BY_ID.classic;
  const hatId = (unlocked && HAT_BY_ID[p.hat]) ? p.hat : 'straw';
  const gadgetId = (unlocked && GADGET_BY_ID[p.gadget]) ? p.gadget : 'none';
  const hairColorId = HAIR_COLOR_IDS.has(p.hairColor) ? p.hairColor : 'brown';
  const hairPal = HAIR_COLOR_BY_ID[hairColorId] || HAIR_COLOR_BY_ID.brown;
  return {
    customized: unlocked,
    hair: HAIR_IDS.has(p.hair) ? p.hair : 'short',
    hairColor: hairColorId,
    hairPal,
    hatId,
    outfitId: outfitObj.id,
    outfit: outfitObj,
    gadgetId,
  };
}

// ================================================================== 3. PIXEL-ART FARMER PORTRAITS (SHADOW vs CUSTOMIZED)

// Draws a 28x28 (or scaled) pixel portrait of the farmer's face:
// - Before quizDone (unless forceRevealed): mysterious shadow silhouette of the farmer's face!
// - Once quizDone (or forceRevealed): live colorful pixel portrait with hair, hat, outfit & futuristic gadget!
export function drawFarmerAvatarCanvas(canvas, profile, { forceRevealed = false, t = 0 } = {}) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width || 28;
  const H = canvas.height || 28;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, H);

  const s = Math.max(1, Math.floor(Math.min(W, H) / 28));
  const ox = Math.floor((W - 28 * s) / 2);
  const oy = Math.floor((H - 28 * s) / 2);
  const p = (x, y, w, h, col) => px(ctx, ox + x * s, oy + y * s, w * s, h * s, col);

  const app = resolveFarmerAppearance(profile);
  const hp = app.hairPal;
  const revealed = app.customized || forceRevealed;

  // Rounded pixel frame badge
  p(2, 1, 24, 26, OL);
  p(1, 2, 26, 24, OL);
  p(2, 2, 24, 24, revealed ? '#d8eef7' : '#dfd6c3');
  p(2, 17, 24, 9, revealed ? '#9ed18b' : '#c9bea8');

  if (!revealed) {
    // Generic mysterious shadow silhouette of a farmer face (with live hair silhouette & tint!)
    const shDark = '#3a4954';
    const shMid = '#4f616e';
    const isLong = app.hair === 'long';
    // Shoulders silhouette
    p(6, 20, 16, 6, shDark);
    p(8, 19, 12, 2, shDark);
    // Tapered shoulder locks (never wide at top!) + subtle chosen hair-color tint
    if (isLong) {
      p(8, 15, 2, 8, OL);
      p(18, 15, 2, 8, OL);
      p(9, 15, 1, 7, hp.main);
      p(18, 15, 1, 7, hp.main);
    } else {
      p(9, 11, 1, 3, hp.main);
      p(18, 11, 1, 3, hp.main);
    }
    // Head & neck silhouette
    p(9, 10, 10, 9, shMid);
    p(10, 11, 8, 7, shDark);
    // Generic hat brim & crown silhouette
    p(5, 8, 18, 3, shDark);
    p(8, 5, 12, 4, shMid);
    // Tiny golden '?' spark in bottom-right inviting customization!
    p(20, 18, 6, 7, OL);
    p(21, 19, 4, 5, '#f5ca63');
    p(22, 20, 2, 2, OL);
    p(22, 23, 2, 1, OL);
    return;
  }

  const out = app.outfit;

  // Solar hover-pack straps/wings behind shoulders
  if (app.gadgetId === 'jet_cape') {
    p(4, 17, 3, 7, '#748896');
    p(21, 17, 3, 7, '#748896');
    p(5, 18, 1, 5, '#5ce6f5');
    p(22, 18, 1, 5, '#5ce6f5');
  }

  // Tapered back hair layer for long hair (starts at neck/jaw y=15, NEVER wide at temples!)
  if (app.hair === 'long') {
    p(9, 14, 10, 3, hp.dark);
    p(8, 16, 12, 7, hp.dark);
    p(9, 16, 10, 6, hp.main);
  }

  // Shoulders / Shirt & Overalls
  p(6, 20, 16, 6, OL);
  p(7, 21, 14, 5, out.shirt);
  p(8, 21, 12, 1, out.shirtHi || out.shirt);
  p(9, 22, 10, 4, out.overalls);
  p(9, 20, 2, 3, out.strap || out.overalls);
  p(17, 20, 2, 3, out.strap || out.overalls);
  if (out.strap) {
    p(10, 22, 8, 1, out.strap);
    p(13, 23, 2, 2, out.badge || '#ffffff');
  } else if (out.badge) {
    p(15, 23, 2, 2, out.badge);
  } else {
    p(9, 22, 1, 1, '#f5ca63');
    p(18, 22, 1, 1, '#f5ca63');
  }

  // Head & warm skin (head width = 10px: x=9..18)
  p(9, 10, 10, 10, OL);
  p(10, 11, 8, 8, '#f4c7a1');
  p(10, 17, 8, 2, '#dba881');

  // Hair framing face:
  // Long hair stays flush with head width (x=9..18) at top/temples and gracefully drapes onto shoulders at y=15..23!
  if (app.hair === 'long') {
    // Soft parted bangs & sleek upper temple strands (flush inside x=9..18)
    p(10, 11, 3, 1, hp.main);
    p(15, 11, 3, 1, hp.main);
    p(11, 11, 2, 1, hp.hi);
    p(9, 11, 1, 5, hp.dark);
    p(18, 11, 1, 5, hp.dark);
    p(10, 12, 1, 2, hp.main);
    p(17, 12, 1, 2, hp.main);
    // Flowing shoulder locks below ear/jaw level (y=15..23)
    p(8, 15, 3, 8, OL);
    p(17, 15, 3, 8, OL);
    p(9, 15, 2, 7, hp.main);
    p(17, 15, 2, 7, hp.main);
    p(9, 16, 1, 5, hp.hi);
    p(18, 16, 1, 5, hp.hi);
    p(8, 18, 1, 5, hp.dark);
    p(19, 18, 1, 5, hp.dark);
    p(9, 22, 1, 2, hp.dark);
    p(18, 22, 1, 2, hp.dark);
  } else {
    // Neat short hair sideburns & forehead fringe
    p(10, 11, 2, 1, hp.main);
    p(16, 11, 2, 1, hp.main);
    p(9, 11, 2, 3, hp.dark);
    p(17, 11, 2, 3, hp.dark);
    p(10, 11, 1, 2, hp.hi);
    p(17, 11, 1, 2, hp.main);
  }

  // Eyes & smile
  p(11, 14, 2, 2, INK);
  p(15, 14, 2, 2, INK);
  p(11, 14, 1, 1, '#ffffff');
  p(15, 14, 1, 1, '#ffffff');
  p(12, 17, 4, 1, '#8c4a32');

  // Eye Gadgets (Shades / AR Visor)
  if (app.gadgetId === 'shades') {
    p(10, 13, 8, 3, '#11161c');
    p(11, 13, 2, 1, '#7ce8ff');
    p(15, 13, 2, 1, '#7ce8ff');
  } else if (app.gadgetId === 'ar_visor') {
    p(9, 13, 10, 3, '#0b2b26');
    p(10, 13, 8, 3, '#1ee6a8');
    p(11, 13, 3, 1, '#c4fff0');
  }

  // Hat (or tapered natural hair crown when floating crown/halo or 'none' — never boxy/wide at top!)
  if (
    app.hatId === 'none'
    || app.hatId === 'holo_crown'
    || app.hatId === 'plasma_crown'
    || app.hatId === 'singularity_halo'
  ) {
    p(10, 7, 8, 1, OL);
    p(9, 8, 10, 3, OL);
    p(10, 8, 8, 3, hp.main);
    p(11, 8, 5, 1, hp.hi);
    p(10, 9, 3, 1, hp.hi);
    if (app.hair === 'long') {
      p(14, 8, 1, 2, hp.dark); // natural center-side part
    } else {
      p(12, 7, 4, 1, hp.main); // subtle short hair tuft at crown
    }
    if (app.hatId === 'holo_crown') {
      const bob = Math.round(Math.sin(t * 5) * 0.6);
      p(7, 4 + bob, 14, 2, '#00e5ff');
      p(9, 3 + bob, 10, 2, '#ffd43b');
      p(13, 2 + bob, 2, 2, '#ffffff');
    } else if (app.hatId === 'plasma_crown') {
      const bob = Math.sin(t * 5.5) > 0 ? 0 : 1;
      p(8, 6 + bob, 12, 1, '#eab308');
      p(10, 6 + bob, 8, 1, '#fef08a');
      p(7, 4 + bob, 2, 2, '#06b6d4');
      p(7, 4 + bob, 1, 1, '#a5f3fc');
      p(19, 4 + bob, 2, 2, '#06b6d4');
      p(20, 4 + bob, 1, 1, '#a5f3fc');
      p(10, 3 + bob, 2, 3, '#d946ef');
      p(10, 3 + bob, 1, 1, '#fae8ff');
      p(16, 3 + bob, 2, 3, '#d946ef');
      p(17, 3 + bob, 1, 1, '#fae8ff');
      p(13, 2 + bob, 2, 4, '#f59e0b');
      p(13, 2 + bob, 2, 2, '#22d3ee');
      p(13, 2 + bob, 1, 1, '#ffffff');
    } else if (app.hatId === 'singularity_halo') {
      const bob = Math.sin(t * 5) > 0 ? 0 : 1;
      const pulse = Math.sin(t * 8) > 0;
      p(6, 5 + bob, 16, 1, '#d97706');
      p(5, 4 + bob, 2, 2, '#fbbf24');
      p(21, 4 + bob, 2, 2, '#fbbf24');
      p(7, 3 + bob, 14, 1, '#fbbf24');
      p(7, 4 + bob, 14, 1, '#22d3ee');
      p(9, 5 + bob, 10, 1, pulse ? '#67e8f9' : '#22d3ee');
      p(9, 2 + bob, 10, 1, '#fde68a');
      p(12, 2 + bob, 4, 3, '#f59e0b');
      p(13, 2 + bob, 2, 3, pulse ? '#ffffff' : '#67e8f9');
      p(13, 3 + bob, 2, 1, '#ffffff');
      p(4, 4 + bob, 1, 1, '#fef08a');
      p(23, 4 + bob, 1, 1, '#fef08a');
    }
  } else if (app.hatId === 'straw') {
    p(4, 9, 20, 3, OL);
    p(5, 10, 18, 1, '#e8c167');
    p(8, 5, 12, 5, OL);
    p(9, 6, 10, 4, '#f5d47e');
    p(9, 9, 10, 1, '#b84435');
  } else if (app.hatId === 'ethics_emerald') {
    p(4, 9, 20, 3, OL);
    p(5, 10, 18, 1, '#1f8a5b');
    p(8, 5, 12, 5, OL);
    p(9, 6, 10, 4, '#34b87a');
    p(9, 9, 10, 1, '#ffd43b');
  } else if (app.hatId === 'red_cap') {
    p(8, 6, 12, 5, OL);
    p(9, 7, 10, 3, '#d63b2f');
    p(11, 7, 5, 2, '#fff5e4');
    p(8, 9, 15, 2, OL);
    p(9, 9, 13, 1, '#b0251b');
  } else if (app.hatId === 'beanie') {
    p(8, 6, 12, 6, OL);
    p(9, 7, 10, 4, '#2b6cb0');
    p(9, 10, 10, 1, '#63b3ed');
    p(12, 3, 4, 3, OL);
    p(13, 4, 2, 2, '#ffd43b');
  } else if (app.hatId === 'cowboy') {
    p(3, 8, 22, 3, OL);
    p(4, 9, 20, 1, '#6e472b');
    p(8, 4, 12, 6, OL);
    p(9, 5, 10, 4, '#8c5a36');
    p(9, 8, 10, 1, '#e3b04b');
  } else if (app.hatId === 'solar_hat') {
    p(4, 9, 20, 3, OL);
    p(5, 10, 18, 1, '#1d3557');
    p(7, 5, 14, 5, OL);
    p(8, 6, 12, 4, '#264673');
    p(9, 7, 4, 2, '#4cc9f0');
    p(15, 7, 4, 2, '#4cc9f0');
  } else if (app.hatId === 'cyber_helm') {
    p(10, 4, 8, 2, OL);
    p(8, 5, 12, 6, OL);
    p(7, 8, 14, 3, OL);
    p(10, 5, 8, 1, '#f1f5f9');
    p(12, 4, 4, 1, '#34d399');
    p(9, 6, 10, 4, '#f1f5f9');
    p(9, 6, 2, 2, '#cbd5e1');
    p(17, 6, 2, 2, '#94a3b8');
    p(11, 6, 4, 1, '#ffffff');
    p(8, 9, 1, 2, '#94a3b8');
    p(19, 9, 1, 2, '#94a3b8');
    p(9, 8, 10, 2, '#10b981');
    p(10, 8, 6, 1, '#6ee7b7');
    p(11, 8, 2, 1, '#ecfdf5');
  } else if (app.hatId === 'cosmic_sovereign') {
    p(4, 3, 2, 4, OL);
    p(5, 4, 3, 5, OL);
    p(6, 6, 3, 4, OL);
    p(22, 3, 2, 4, OL);
    p(20, 4, 3, 5, OL);
    p(19, 6, 3, 4, OL);
    p(4, 4, 2, 2, '#22d3ee');
    p(5, 3, 1, 2, '#fef08a');
    p(5, 5, 2, 3, '#fbbf24');
    p(6, 7, 2, 2, '#d97706');
    p(6, 6, 1, 2, '#67e8f9');
    p(22, 4, 2, 2, '#22d3ee');
    p(22, 3, 1, 2, '#fef08a');
    p(21, 5, 2, 3, '#fbbf24');
    p(20, 7, 2, 2, '#d97706');
    p(21, 6, 1, 2, '#67e8f9');
    p(8, 5, 12, 6, OL);
    p(11, 3, 6, 3, OL);
    p(12, 2, 4, 2, OL);
    p(9, 6, 10, 4, '#b45309');
    p(10, 6, 8, 3, '#f59e0b');
    p(9, 9, 10, 1, '#fef08a');
    p(12, 3, 4, 3, '#fbbf24');
    p(13, 2, 2, 2, '#fef08a');
    p(12, 7, 4, 1, '#06b6d4');
    p(13, 6, 2, 3, '#22d3ee');
    p(13, 7, 2, 1, '#ffffff');
  }

  // Upper/Side Futuristic Gadgets & Follower Companions (Dogs, Robo-Dogs & Orbital Spheres)
  if (app.gadgetId === 'sprout_link') {
    p(13, 1, 2, 4, '#2d6a4f');
    p(10, 1, 3, 2, '#52b788');
    p(15, 0, 3, 2, '#80ffdb');
  } else if (app.gadgetId === 'holo_wrist') {
    p(20, 17, 5, 5, '#00b4d8');
    p(21, 18, 3, 3, '#caf0f8');
  } else if (app.gadgetId === 'bee_drone') {
    const by = Math.round(Math.sin(t * 7) * 1);
    p(20, 13 + by, 6, 4, OL);
    p(21, 14 + by, 4, 2, '#ffd43b');
    p(23, 14 + by, 1, 2, OL);
    p(21, 12 + by, 2, 2, '#caf0f8');
    p(24, 12 + by, 2, 2, '#caf0f8');
  } else if (app.gadgetId === 'farm_dog') {
    const dy = Math.sin(t * 6) > 0.15 ? -1 : 0;
    p(19, 18 + dy, 6, 2, OL);
    p(18, 19 + dy, 8, 7 - dy, OL);
    p(19, 19 + dy, 6, 6 - dy, '#9c6644');
    p(18, 19 + dy, 2, 4, '#4a2810');
    p(24, 19 + dy, 2, 4, '#4a2810');
    p(21, 19 + dy, 2, 3, '#fff3e0');
    p(20, 22 + dy, 4, 3 - dy, '#fff3e0');
    p(20, 21 + dy, 1, 1, '#11161c');
    p(23, 21 + dy, 1, 1, '#11161c');
    p(21, 22 + dy, 2, 1, '#11161c');
    p(21, 23 + dy, 2, 1, '#fb7185');
    p(19, 24, 6, 1, '#e11d48');
    p(21, 24, 2, 1, '#fbbf24');
  } else if (app.gadgetId === 'robo_dog') {
    const dy = Math.sin(t * 6) > 0.15 ? -1 : 0;
    p(18, 18 + dy, 2, 2, OL);
    p(19, 18 + dy, 1, 2, '#94a3b8');
    p(24, 17 + dy, 1, 3, '#475569');
    p(24, 17 + dy, 1, 1, '#00f5d4');
    p(18, 19 + dy, 8, 7 - dy, OL);
    p(19, 20 + dy, 6, 5 - dy, '#cbd5e1');
    p(19, 20 + dy, 6, 1, '#f8fafc');
    p(19, 23 + dy, 6, 2 - dy, '#64748b');
    p(19, 21 + dy, 6, 2, '#0f172a');
    p(20, 21 + dy, 4, 2, '#00f5d4');
    p(20, 21 + dy, 2, 1, '#ffffff');
    p(21, 23 + dy, 2, 1, '#1e293b');
    p(19, 24, 6, 1, '#475569');
    p(21, 24, 2, 1, '#00f5d4');
  } else if (app.gadgetId === 'plasma_hound') {
    const dy = Math.sin(t * 6) > 0.15 ? -1 : 0;
    p(18, 17 + dy, 2, 3, OL);
    p(24, 17 + dy, 2, 3, OL);
    p(18, 18 + dy, 2, 2, '#f59e0b');
    p(24, 18 + dy, 2, 2, '#f59e0b');
    p(18, 17 + dy, 1, 1, '#fef08a');
    p(25, 17 + dy, 1, 1, '#fef08a');
    p(21, 18 + dy, 2, 2, '#fbbf24');
    p(21, 17 + dy, 2, 1, '#e879f9');
    p(18, 19 + dy, 8, 7 - dy, OL);
    p(19, 20 + dy, 6, 5 - dy, '#1e1b2e');
    p(19, 20 + dy, 2, 1, '#f59e0b');
    p(23, 20 + dy, 2, 1, '#f59e0b');
    p(19, 21 + dy, 6, 2, '#38bdf8');
    p(21, 21 + dy, 2, 1, '#e879f9');
    p(20, 21 + dy, 1, 1, '#ffffff');
    p(23, 21 + dy, 1, 1, '#ffffff');
    p(20, 23 + dy, 4, 1, '#f59e0b');
    p(21, 23 + dy, 2, 1, '#1e1b2e');
    p(19, 24, 6, 1, '#d97706');
    p(20, 24, 4, 1, '#38bdf8');
    p(19, 25, 6, 1, '#1e1b2e');
  } else if (app.gadgetId === 'singularity_pack') {
    const oyL = 13 + Math.round(Math.sin(t * 6) * 1.2);
    const oyR = 13 + Math.round(-Math.sin(t * 6) * 1.2);
    p(3, oyL, 4, 4, OL);
    p(3, oyL + 1, 4, 2, '#f59e0b');
    p(4, oyL, 2, 4, '#fbbf24');
    p(4, oyL + 1, 2, 2, '#22d3ee');
    p(4, oyL + 1, 1, 1, '#ffffff');
    p(4, oyL + 5, 2, 1, '#67e8f9');
    p(21, oyR, 4, 4, OL);
    p(21, oyR + 1, 4, 2, '#f59e0b');
    p(22, oyR, 2, 4, '#fbbf24');
    p(22, oyR + 1, 2, 2, '#22d3ee');
    p(22, oyR + 1, 1, 1, '#ffffff');
    p(22, oyR + 5, 2, 1, '#67e8f9');
  }

  // Border outline
  p(2, 1, 24, 1, OL);
  p(2, 26, 24, 1, OL);
  p(1, 2, 1, 24, OL);
  p(26, 2, 1, 24, OL);
}

export function renderTopbarProfileIcons(profile) {
  const btns = document.querySelectorAll('.btn-profile');
  if (!btns.length) return;
  const cv = document.createElement('canvas');
  cv.width = 28;
  cv.height = 28;
  drawFarmerAvatarCanvas(cv, profile);
  const url = cv.toDataURL('image/png');
  const app = resolveFarmerAppearance(profile);
  const lbl = (profile?.quizDone || app.customized)
    ? tr('Profilo contadino, guardaroba e personalità IA', 'Farmer profile, wardrobe & AI personality')
    : tr('Profilo contadino e guardaroba (personalizza il tuo look!)', 'Farmer profile & wardrobe (customize your look!)');
  btns.forEach((b) => {
    b.setAttribute('aria-label', lbl);
    b.setAttribute('title', lbl);
    b.innerHTML = `<img class="topbar-avatar-px" src="${url}" width="26" height="26" alt="">`;
  });
}

// ================================================================== 4. 8-AXIS SPIDER DIAGRAM (RADAR CHART)

export function drawEthicsSpiderChart(canvas, dims, accentCol = '#2e8555') {
  if (!canvas || !Array.isArray(dims) || dims.length !== ETHICS_DIMENSIONS.length) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = Math.max(270, Math.round(canvas.getBoundingClientRect().width || 308));
  const cssH = 288;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  canvas.style.height = `${cssH}px`;

  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, cssW, cssH);

  const cx = Math.round(cssW / 2);
  const cy = Math.round(cssH / 2) + 2;
  const maxR = Math.min(cssW * 0.245, cssH * 0.285);
  const N = ETHICS_DIMENSIONS.length;
  // Clockwise from 12 o'clock top!
  const angleOf = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / N;
  const ptAt = (i, val) => {
    const r = (clamp(val, 0, 5) / 5) * maxR;
    const a = angleOf(i);
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };

  // 5 concentric heptagonal scoring rings (1..5), center = 0
  for (let lv = 5; lv >= 1; lv--) {
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const [x, y] = ptAt(i, lv);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    if (lv === 5) {
      ctx.fillStyle = 'rgba(251, 247, 239, 0.92)';
      ctx.fill();
    }
    ctx.strokeStyle = lv === 3 ? 'rgba(58, 72, 80, 0.38)' : 'rgba(58, 72, 80, 0.18)';
    ctx.lineWidth = lv === 5 ? 1.6 : 1;
    ctx.stroke();
  }

  // 7 radial spoke axes + ring number ticks on top axis
  for (let i = 0; i < N; i++) {
    const [x, y] = ptAt(i, 5);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x, y);
    ctx.strokeStyle = 'rgba(58, 72, 80, 0.24)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(58, 72, 80, 0.62)';
  ctx.font = '600 8.5px "Chakra Petch", system-ui, sans-serif';
  ctx.textAlign = 'left';
  for (let lv = 1; lv <= 5; lv++) {
    const [, y] = ptAt(0, lv);
    ctx.fillText(String(lv), cx + 3, y + 3);
  }

  // Participant's closed 7D polygon (semi-transparent fill + bold outline)
  ctx.beginPath();
  for (let i = 0; i < N; i++) {
    const [x, y] = ptAt(i, dims[i]);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = `${accentCol}3d`;
  ctx.fill();
  ctx.strokeStyle = accentCol;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Individual data points on each axis
  for (let i = 0; i < N; i++) {
    const [x, y] = ptAt(i, dims[i]);
    ctx.beginPath();
    ctx.arc(x, y, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = accentCol;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }

  const wrapTitle = (text, availW) => {
    if (ctx.measureText(text).width <= availW) return [text];
    const words = text.split(/\s+/);
    if (words.length <= 1) return [text];
    const lines = [];
    let cur = words[0];
    for (let w = 1; w < words.length; w++) {
      const cand = `${cur} ${words[w]}`;
      if (ctx.measureText(cand).width <= availW || lines.length >= 1) {
        if (ctx.measureText(cand).width <= availW) {
          cur = cand;
        } else {
          lines.push(cur);
          cur = words.slice(w).join(' ');
          break;
        }
      } else {
        lines.push(cur);
        cur = words[w];
      }
    }
    lines.push(cur);
    return lines;
  };

  // Dimension names & rounded 2-decimal scores around the chart
  const padEdge = 5;
  for (let i = 0; i < N; i++) {
    const a = angleOf(i);
    const cos = Math.cos(a), sin = Math.sin(a);
    const labelR = maxR + 13;
    const lx = cx + cos * labelR;
    const ly = cy + sin * labelR;
    const dim = ETHICS_DIMENSIONS[i];
    const title = isEn() ? dim.nameEn : dim.name;
    const scoreTxt = `${dims[i].toFixed(2)} / 5`;

    const isCenter = Math.abs(cos) < 0.22;
    ctx.textAlign = isCenter ? 'center' : cos > 0 ? 'left' : 'right';
    const anchorX = isCenter
      ? cx
      : cos > 0
        ? Math.min(lx, cssW - padEdge - 48)
        : Math.max(lx, padEdge + 48);
    const availW = isCenter
      ? cssW - padEdge * 4
      : cos > 0
        ? Math.max(52, cssW - padEdge - anchorX)
        : Math.max(52, anchorX - padEdge);

    ctx.font = '700 9.5px "Chakra Petch", system-ui, sans-serif';
    const lines = wrapTitle(title, availW);
    const lineH = 11;
    let startY;
    if (sin < -0.75) {
      // Top axis: stack title line(s) + score cleanly above top vertex
      startY = ly - 12 - (lines.length - 1) * lineH;
    } else if (sin > 0.72) {
      // Bottom axes: stack downwards below bottom vertices
      startY = ly + 7;
    } else {
      // Side axes: vertically center the block on the axis tip
      startY = ly - ((lines.length) * lineH) / 2 + 3;
    }

    ctx.fillStyle = '#22313a';
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, anchorX, startY + idx * lineH, availW);
    });
    ctx.font = '700 9.5px "Chakra Petch", system-ui, sans-serif';
    ctx.fillStyle = accentCol;
    ctx.fillText(scoreTxt, anchorX, startY + lines.length * lineH, availW);
  }

  ctx.restore();
}

// ================================================================== 5. INTERACTIVE PROFILE & SPIDER SHEET UI

export function openProfileSheet({
  openSheet,
  getState,
  save,
  renderCoins,
  toast,
  onAppearanceChanged,
  drawTinyFarmerPreview,
  syncNow,
  onRelinkAccount,
  isGuest,
  formatAccountName,
  initialTab = null,
}) {
  let activeTab = (initialTab === 'look' || initialTab === 'spider') ? initialTab : 'look';
  let editingQuiz = false;
  let wardCat = 'hats'; // 'hats' | 'outfits' | 'gadgets'
  let justUnlockedBanner = false;
  let animRaf = 0;
  let syncStatus = 'idle'; // 'idle' | 'syncing' | 'ok' | 'error'
  let syncSeq = 0;

  const escTxt = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const stopAnim = () => {
    if (animRaf) {
      cancelAnimationFrame(animRaf);
      animRaf = 0;
    }
  };

  openSheet(
    tr('Profilo Contadino & Etica IA', 'Farmer Profile & AI Ethics'),
    (body) => {
      // Keep draft answers in memory while sliding so incomplete edits stay smooth
      const initProf = sanitizeProfile(getState().profile);
      const draftAnswers = initProf.answers.slice();

      const updateSyncSlot = () => {
        const slot = body.querySelector('#pf-sync-slot');
        if (!slot) return;
        const st = getState();
        const guest = Boolean(isGuest?.());
        const accLabel = escTxt(formatAccountName ? formatAccountName(st.name) : (st.name ? 'Account' : ''));

        if (guest) {
          slot.innerHTML =
            '<div class="pf-sync-row" style="margin:0 0 10px">' +
              `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 11px;border-radius:10px;background:#f3ede0;border:1.5px solid #c8bca4;font-size:12.5px;color:#4c4639">` +
                `<span>${tr('Modalità ospite (non salvato sul server)', 'Guest mode (not saved to server)')}</span>` +
                (onRelinkAccount
                  ? `<button type="button" class="btn olive" id="pf-relink-btn" style="padding:4px 9px;font-size:11.5px">${tr('Salva su account', 'Save to account')}</button>`
                  : '') +
              '</div>' +
            '</div>';
        } else if (!st.name || !st.accountSynced || syncStatus === 'error') {
          const needRelink = Boolean(st.name && !st.accountSynced);
          const btnLabel = needRelink
            ? tr('Account non sincronizzato — Tocca per salvare sul server (Ricollega account)', 'Account not synced — Tap to save to server (Re-link account)')
            : tr('Account non sincronizzato — Tocca per salvare sul server', 'Account not synced — Tap to save to server');
          slot.innerHTML =
            '<div class="pf-sync-row" style="margin:0 0 10px">' +
              `<button type="button" class="btn" id="pf-relink-btn" style="width:100%;text-align:left;padding:8px 12px;border-radius:10px;background:#fff4d6;border:1.5px solid #d99b26;color:#5c3d00;font-size:12.5px;font-weight:600">` +
                btnLabel +
              '</button>' +
            '</div>';
        } else if (syncStatus === 'ok') {
          slot.innerHTML =
            '<div class="pf-sync-row" style="margin:0 0 10px">' +
              `<div style="padding:7px 11px;border-radius:10px;background:#e6f6ec;border:1.5px solid #2e8555;color:#185a37;font-size:12.5px;font-weight:600">` +
                tr(`✓ Salvato sull'account ${accLabel}`, `✓ Saved to account ${accLabel}`) +
              '</div>' +
            '</div>';
        } else {
          slot.innerHTML =
            '<div class="pf-sync-row" style="margin:0 0 10px">' +
              `<div style="padding:7px 11px;border-radius:10px;background:#eef4f7;border:1.5px solid #8fb1c2;color:#2b4c5c;font-size:12.5px">` +
                tr(`Salvataggio sull'account ${accLabel}...`, `Saving to account ${accLabel}...`) +
              '</div>' +
            '</div>';
        }

        slot.querySelector('#pf-relink-btn')?.addEventListener('click', async () => {
          const cur = getState();
          if (Boolean(isGuest?.()) || !cur.name || !cur.accountSynced) {
            if (onRelinkAccount) onRelinkAccount();
            return;
          }
          const ok = await runCloudSync();
          if (!ok && (!getState().accountSynced || !getState().name) && onRelinkAccount) {
            onRelinkAccount();
          }
        });
      };

      const runCloudSync = async () => {
        const st = getState();
        if (Boolean(isGuest?.())) {
          syncStatus = 'idle';
          updateSyncSlot();
          return false;
        }
        if (!st.name || !st.accountSynced || !syncNow) {
          syncStatus = 'error';
          updateSyncSlot();
          return false;
        }
        const mySeq = ++syncSeq;
        syncStatus = 'syncing';
        updateSyncSlot();
        try {
          const res = await syncNow();
          if (mySeq !== syncSeq) return Boolean(res && res.ok);
          syncStatus = res && res.ok ? 'ok' : 'error';
          updateSyncSlot();
          return Boolean(res && res.ok);
        } catch (e) {
          if (mySeq === syncSeq) {
            syncStatus = 'error';
            updateSyncSlot();
          }
          return false;
        }
      };

      const syncEverywhere = ({ skipAppearancePush = false } = {}) => {
        const st = getState();
        renderTopbarProfileIcons(st.profile);
        if (onAppearanceChanged) onAppearanceChanged({ skipPush: skipAppearancePush });
      };

      const render = () => {
        stopAnim();
        const st = getState();
        st.profile = sanitizeProfile(st.profile);
        const prof = st.profile;
        const app = resolveFarmerAppearance(prof);
        const coinLocale = isEn() ? 'en-US' : 'it-IT';
        const fmtCoins = (n) => Number(n || 0).toLocaleString(coinLocale);
        const coinBadge = svg40(ICON.coin, 14, 'coin-ic');

        // Top Hair Style & Free Hair Color Switcher + Dual Live Preview (Portrait + Tiny Running Farmer!)
        const hairBtns = HAIR_STYLES.map((h) =>
          `<button type="button" class="btn rl-pill${prof.hair === h.id ? ' on' : ''}" data-hair="${h.id}">${isEn() ? h.nameEn : h.name}</button>`,
        ).join('');
        const curHairCol = HAIR_COLOR_IDS.has(prof.hairColor) ? prof.hairColor : 'brown';
        const hairColorBtns = HAIR_COLORS.map((hc) => {
          const on = curHairCol === hc.id;
          const sw = `<span style="display:inline-block;width:11px;height:11px;border-radius:50%;background:${hc.swatch};border:1.5px solid #1c242b;vertical-align:-1px;margin-right:5px"></span>`;
          return `<button type="button" class="btn rl-pill${on ? ' on' : ''}" data-haircolor="${hc.id}">${sw}${isEn() ? hc.nameEn : hc.name}</button>`;
        }).join('');

        const showRunPreview = Boolean((app.customized || activeTab === 'look') && drawTinyFarmerPreview);
        const heroHTML =
          '<div class="pf-hero">' +
            '<div class="pf-stage">' +
              '<canvas id="pf-face-cv" width="64" height="64" class="pf-face-cv"></canvas>' +
              (showRunPreview
                ? '<canvas id="pf-run-cv" width="64" height="64" class="pf-run-cv"></canvas>'
                : '') +
            '</div>' +
            '<div class="pf-hero-info">' +
              `<div class="pf-hair-lbl">${tr('1. Stile e colore capelli (gratis):', '1. Hair style & color (free):')}</div>` +
              `<div class="rl-pills">${hairBtns}</div>` +
              `<div class="rl-pills" style="margin-top:5px">${hairColorBtns}</div>` +
              `<div class="pf-hero-sub">${app.customized
                ? tr('Il tuo aspetto si vede nella barra in alto e sul piccolo contadino nei campi!', 'Your look updates the top bar icon and the tiny farmer running across your fields!')
                : tr('Scegli capelli, cappelli, abiti o gadget qui sotto per svelare il volto del tuo contadino!', 'Choose hair, hats, clothes, or gadgets below to reveal your farmer\'s face!')
              }</div>` +
            '</div>' +
          '</div>';

        const tabsHTML =
          '<div class="pf-tabs">' +
            `<button type="button" class="btn pf-tab${activeTab === 'look' ? ' on' : ''}" data-pftab="look">${tr('Guardaroba & Gadget', 'Look & Gadgets')}</button>` +
            `<button type="button" class="btn pf-tab${activeTab === 'spider' ? ' on' : ''}" data-pftab="spider">${tr('Personalità IA (Spider)', 'AI Ethics Spider')}</button>` +
          '</div>';

        let mainHTML = '';

        if (activeTab === 'spider' && !prof.quizDone) {
          const qTotal = ETHICS_QUESTIONS.length;
          const dTotal = ETHICS_DIMENSIONS.length;
          const answeredEntries = [];
          for (let idx = 0; idx < qTotal; idx++) {
            const v = prof.answers[idx];
            if (Number.isInteger(v) && v >= 1 && v <= 5) {
              answeredEntries.push({ q: ETHICS_QUESTIONS[idx], idx, val: v });
            }
          }
          const answeredCount = answeredEntries.length;
          const pairReward = WINTER_ETHICS_BATCH_SIZE * WINTER_ETHICS_COIN_PER_Q;
          const bonusReward = WINTER_ETHICS_COMPLETION_BONUS;

          const segsHTML = Array.from({ length: qTotal }, (_, idx) => {
            const done = Number.isInteger(prof.answers[idx]) && prof.answers[idx] >= 1 && prof.answers[idx] <= 5;
            return `<span title="Q${String(idx + 1).padStart(2, '0')}" style="height:10px;border-radius:4px;background:${done ? '#1f9d6b' : '#dfd7c5'};border:1px solid ${done ? '#156d4a' : '#bcae93'}"></span>`;
          }).join('');

          const answeredListHTML = answeredCount > 0
            ? '<div class="pf-section" style="margin-top:10px">' +
                `<h4>${tr(`Le tue risposte finora (${answeredCount}/${qTotal})`, `Your answers so far (${answeredCount}/${qTotal})`)}</h4>` +
                '<div class="pf-qlist">' +
                  answeredEntries.map(({ q, val }) => {
                    const ansLbl = isEn() ? q.labelsEn[val - 1] : q.labels[val - 1];
                    return '<div class="pf-qcard done">' +
                      '<div class="pf-qtop">' +
                        `<span class="pf-qnum">${q.id}</span>` +
                        `<span class="pf-qval on">${val}/5 · ${escTxt(ansLbl)}</span>` +
                      '</div>' +
                      `<div class="pf-qtext">${escTxt(isEn() ? q.qEn : q.q)}</div>` +
                    '</div>';
                  }).join('') +
                '</div>' +
              '</div>'
            : '';

          mainHTML =
            '<div id="pf-sync-slot"></div>' +
            '<div class="pf-quiz-box">' +
              '<div class="pf-quiz-intro">' +
                `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">` +
                  `<b>${tr('Spider Etica IA · Domande Invernali', 'AI Ethics Spider · Winter Questions')}</b>` +
                  `<span class="pf-free-pill" style="font-size:12px;padding:3px 9px">${tr(`Risposte invernali: ${answeredCount} / ${qTotal}`, `Winter answers: ${answeredCount} / ${qTotal}`)}</span>` +
                '</div>' +
                `<div style="display:grid;grid-template-columns:repeat(${qTotal},minmax(0,1fr));gap:3px;margin:9px 0 10px" role="progressbar" aria-valuemin="0" aria-valuemax="${qTotal}" aria-valuenow="${answeredCount}" aria-label="${tr(`Risposte invernali: ${answeredCount} / ${qTotal}`, `Winter answers: ${answeredCount} / ${qTotal}`)}">${segsHTML}</div>` +
                `<p>${tr(
                  `Ogni Inverno in <b>La mia fattoria</b> (subito prima dell'analisi delle curve invernali), rispondi a <b>${WINTER_ETHICS_BATCH_SIZE} rapide domande</b> (+<b>${fmtCoins(pairReward)}</b> ${coinBadge} a coppia!) per costruire con calma il tuo Spider Etico IA a ${dTotal} assi.`,
                  `Each Winter on <b>My Farm</b> (right before the winter curves analysis), you answer <b>${WINTER_ETHICS_BATCH_SIZE} quick questions</b> (+<b>${fmtCoins(pairReward)}</b> ${coinBadge} per pair!) to thoughtfully build your ${dTotal}-axis AI Ethics Spider.`,
                )}</p>` +
                `<div class="pf-reward-teaser">${tr(
                  `Completando tutte le ${qTotal} domande sblocchi il tuo <b>Archetipo Agricoltore-IA</b> + <b>+${fmtCoins(bonusReward)}</b> ${coinBadge} bonus + <b>Cappello Smeraldo Etica-IA</b> e <b>Maglietta Oro Pioniere</b> gratis!`,
                  `Completing all ${qTotal} questions unlocks your <b>AI-Farmer Archetype</b> + <b>+${fmtCoins(bonusReward)}</b> ${coinBadge} bonus + free <b>Agri-AI Emerald Hat</b> & <b>Pioneer Gold Tee</b>!`,
                )}</div>` +
              '</div>' +
              answeredListHTML +
            '</div>';
        } else if (activeTab === 'spider' && prof.quizDone && editingQuiz) {
          const answeredCount = draftAnswers.filter((v) => Number.isInteger(v) && v >= 1 && v <= 5).length;
          const allReady = answeredCount === ETHICS_QUESTIONS.length;

          const qCards = ETHICS_QUESTIONS.map((q, idx) => {
            const val = draftAnswers[idx];
            const touched = Number.isInteger(val);
            const shownVal = touched ? val : 3;
            const pct = ((shownVal - 1) / 4) * 100;
            const curLabel = touched
              ? `${val}/5 · ${isEn() ? q.labelsEn[val - 1] : q.labels[val - 1]}`
              : tr('Muovi il cursore (1–5)', 'Slide 1–5');
            const ticks = [1, 2, 3, 4, 5].map((n) =>
              `<span class="pf-qtick${val === n ? ' on' : ''}" data-qidx="${idx}" data-qval="${n}"><i></i><b>${n}</b></span>`,
            ).join('');

            return `<div class="pf-qcard${touched ? ' done' : ''}" data-qcard="${idx}">` +
              '<div class="pf-qtop">' +
                `<span class="pf-qnum">${q.id}</span>` +
                `<span class="pf-qval${touched ? ' on' : ''}" id="pf-qval-${idx}">${curLabel}</span>` +
              '</div>' +
              `<div class="pf-qtext">${isEn() ? q.qEn : q.q}</div>` +
              `<div class="pf-slider-wrap${touched ? ' touched' : ''}" data-qwrap="${idx}" style="--pct:${pct}%">` +
                `<input type="range" class="pf-range" id="pf-qrange-${idx}" data-qrange="${idx}" min="1" max="5" step="1" value="${shownVal}" aria-label="${q.id}: ${isEn() ? q.qEn : q.q}">` +
                `<div class="pf-slider-ticks" aria-hidden="true">${ticks}</div>` +
              '</div>' +
              '<div class="pf-qends">' +
                `<span>1 = ${isEn() ? q.minLblEn : q.minLbl}</span>` +
                `<span>5 = ${isEn() ? q.maxLblEn : q.maxLbl}</span>` +
              '</div>' +
            '</div>';
          }).join('');

          const qTotal = ETHICS_QUESTIONS.length;
          const dTotal = ETHICS_DIMENSIONS.length;
          mainHTML =
            '<div class="pf-quiz-box">' +
              '<div class="pf-quiz-intro">' +
                `<b>${tr(`Test della Personalità Etica IA (${qTotal} domande)`, `AI Ethics Personality Test (${qTotal} questions)`)}</b>` +
                `<p>${tr(
                  `Non esistono risposte giuste o sbagliate! Muovi i cursori da 1 a 5 (3 = neutrale) — distinguendo tra vita personale e fattoria — per ricalcolare le tue ${dTotal} dimensioni nello Spider Diagram.`,
                  `There are no right or wrong answers! Move each slider from 1 to 5 (3 = midpoint) — distinguishing personal life from the farm — to recalculate your ${dTotal} spider dimensions.`,
                )}</p>` +
              '</div>' +
              `<div class="pf-qlist">${qCards}</div>` +
              '<div class="pf-quiz-foot">' +
                `<div class="pf-prog-txt" id="pf-prog-txt">${tr(`Risposte: ${answeredCount} / ${qTotal}`, `Answered: ${answeredCount} / ${qTotal}`)}</div>` +
                '<div class="pf-foot-btns">' +
                  `<button type="button" class="btn" id="pf-cancel-edit">${tr('Annulla', 'Cancel')}</button>` +
                  `<button type="button" class="btn primary big" id="pf-submit-quiz" ${allReady ? '' : 'disabled'}>${tr('Aggiorna il mio Spider IA', 'Update my AI Spider')}</button>` +
                '</div>' +
              '</div>' +
            '</div>';
        } else if (activeTab === 'spider') {
          const res = evaluateEthicsProfile(prof.answers);
          const prim = res.primary.archetype;
          const sec = res.secondary.archetype;
          const inf = res.influential;

          const dimRows = ETHICS_DIMENSIONS.map((d, i) => {
            const sc = res.dims[i];
            const pct = Math.round(res.percentages[i]);
            return '<div class="pf-dim-row">' +
              '<div class="pf-dim-head">' +
                `<b>${isEn() ? d.nameEn : d.name}</b>` +
                `<span>${sc.toFixed(2)} / 5 <em>(${pct}%)</em></span>` +
              '</div>' +
              `<div class="pf-dim-bar"><i style="width:${pct}%;background:${prim.accent}"></i></div>` +
              `<div class="pf-dim-poles"><span>${isEn() ? d.lowEn : d.low}</span><span>${isEn() ? d.highEn : d.high}</span></div>` +
            '</div>';
          }).join('');

          const renderInfItem = (item, isTop) => {
            const dimsTxt = item.affectedDims
              .map((ad) => `${isEn() ? ad.dim.nameEn : ad.dim.name} (${ad.weight > 0 ? `+${ad.weight}` : ad.weight})`)
              .join(', ');
            return `<div class="pf-inf-card${isTop ? ' top' : ''}">` +
              '<div class="pf-inf-head">' +
                `<span class="pf-qnum">${item.question.id}</span>` +
                `<b>${isEn() ? item.question.qEn : item.question.q}</b>` +
              '</div>' +
              `<div class="pf-inf-ans">${tr('La tua risposta:', 'Your answer:')} <b>${item.answer} — ${isEn() ? item.answerLabelEn : item.answerLabel}</b>` +
                (item.classificationChanging
                  ? ` <span class="pf-flip-tag">${tr('Decisiva per il tipo!', 'Classification-changing!')}</span>`
                  : '') +
              '</div>' +
              `<div class="pf-inf-dims">${tr('Dimensioni influenzate:', 'Dimensions influenced:')} ${dimsTxt}</div>` +
            '</div>';
          };

          let infHTML = '';
          if (inf.noPositiveInfluence || !inf.mostInfluential) {
            infHTML = `<div class="pf-inf-empty">${tr(
              'L\'equilibrio complessivo di tutte le tue risposte ha determinato il risultato finale.',
              'The overall combination of all your answers determined your personality classification.',
            )}</div>`;
          } else {
            infHTML = renderInfItem(inf.mostInfluential, true) +
              (inf.additionalInfluential.length
                ? `<div class="pf-inf-subh">${tr('Altre risposte influenti:', 'Additional influential answers:')}</div>` +
                  inf.additionalInfluential.map((it) => renderInfItem(it, false)).join('')
                : '');
          }

          mainHTML =
            (justUnlockedBanner
              ? '<div class="pf-unlock-banner">' +
                  `<b>${tr('Spider Completato + Doppio Premio Gratuito!', 'Spider Complete + Free Dual Reward!')}</b>` +
                  `<div>${tr(
                    'Hai ricevuto il Cappello Smeraldo Etica-IA e la Maglietta Oro Pioniere! Vai nel tab "Guardaroba & Gadget" per personalizzare il tuo contadino.',
                    'You earned the Agri-AI Emerald Hat & Pioneer Gold Tee! Open "Look & Gadgets" to customize your farmer and buy futuristic gear.',
                  )}</div>` +
                  `<button type="button" class="btn primary" id="pf-go-wardrobe">${tr('Personalizza ora il Contadino ➜', 'Customize Your Farmer Now ➜')}</button>` +
                '</div>'
              : '') +
            '<div id="pf-sync-slot"></div>' +
            `<div class="pf-arch-card" style="border-color:${prim.accent}">` +
              `<div class="pf-arch-kicker">${tr('Il tuo Archetipo Etico IA', 'Your AI-Ethics Personality Type')} · <b>${res.primary.similarity.toFixed(1)}% ${tr('affinità', 'match')}</b></div>` +
              `<h3 class="pf-arch-title" style="color:${prim.accent}">${isEn() ? prim.playfulNameEn : prim.playfulName}</h3>` +
              `<div class="pf-arch-canon">${isEn() ? prim.canonicalNameEn : prim.canonicalName}</div>` +
              `<p class="pf-arch-desc">${isEn() ? prim.descEn : prim.desc}</p>` +
              `<div class="pf-arch-traits">${isEn() ? prim.traitsEn : prim.traits}</div>` +
              `<div class="pf-arch-sec">${tr('Tipo secondario:', 'Secondary type:')} <b>${isEn() ? sec.playfulNameEn : sec.playfulName}</b> <em>(${isEn() ? sec.canonicalNameEn : sec.canonicalName} · ${res.secondary.similarity.toFixed(1)}%)</em></div>` +
            '</div>' +
            '<div class="pf-spider-card">' +
              '<canvas id="pf-spider-cv" width="308" height="284"></canvas>' +
              `<div class="pf-spider-note">${tr(
                'Punteggi più alti indicano tendenze più marcate su quell\'asse, senza implicare risposte eticamente "migliori" o "peggiori". Modello illustrativo a scopo didattico.',
                'Higher scores represent stronger characteristics on each axis without implying ethically better or worse answers. Illustrative educational personality model.',
              )}</div>` +
            '</div>' +
            '<div class="pf-section">' +
              `<h4>${tr(`Le ${ETHICS_DIMENSIONS.length} Dimensioni (1.00 – 5.00)`, `The ${ETHICS_DIMENSIONS.length} Dimensions (1.00 – 5.00)`)}</h4>` +
              dimRows +
            '</div>' +
            '<div class="pf-section">' +
              `<h4>${tr('Domanda Più Influente (Analisi Controfattuale)', 'Most Influential Question (Counterfactual Analysis)')}</h4>` +
              infHTML +
            '</div>' +
            '<div class="pf-edit-row">' +
              `<button type="button" class="btn" id="pf-edit-quiz">${tr(`Modifica le tue ${ETHICS_QUESTIONS.length} risposte`, `Edit your ${ETHICS_QUESTIONS.length} answers`)}</button>` +
            '</div>';
        } else {
          // LOOK & FUTURISTIC GADGETS WARDROBE TAB
          const catDefs = [
            { id: 'hats', lbl: tr('Cappelli', 'Hats'), items: FARMER_HATS, owned: prof.ownedHats, cur: prof.hat, slot: 'hat' },
            { id: 'outfits', lbl: tr('Abiti', 'Clothes'), items: FARMER_OUTFITS, owned: prof.ownedOutfits, cur: prof.outfit, slot: 'outfit' },
            { id: 'gadgets', lbl: tr('Gadget IA', 'AI Gadgets'), items: FARMER_GADGETS, owned: prof.ownedGadgets, cur: prof.gadget, slot: 'gadget' },
          ];
          const activeCat = catDefs.find((c) => c.id === wardCat) || catDefs[0];

          const catTabs = '<div class="rl-pills pf-cat-pills">' +
            catDefs.map((c) =>
              `<button type="button" class="btn rl-pill${c.id === activeCat.id ? ' on' : ''}" data-wcat="${c.id}">${c.lbl} (${c.owned.length}/${c.items.length})</button>`,
            ).join('') +
          '</div>';

          const itemCards = activeCat.items.map((it) => {
            const isOwned = activeCat.owned.includes(it.id);
            const isEquipped = activeCat.cur === it.id;
            const canAfford = st.coins >= it.cost;
            let actionBtn = '';
            if (isEquipped) {
              actionBtn = `<span class="pf-eq-badge">${tr('Indossato ✓', 'Equipped ✓')}</span>`;
            } else if (isOwned) {
              actionBtn = `<button type="button" class="btn olive" data-equip-slot="${activeCat.slot}" data-equip-id="${it.id}">${tr('Indossa', 'Equip')}</button>`;
            } else if (it.quizReward && !prof.quizDone) {
              actionBtn = `<span class="pf-eq-badge" style="background:#efe8d8;color:#5c5343;border-color:#c8bca4">${tr('Premio 19/19', '19/19 Reward')}</span>`;
            } else if (it.cost === 0) {
              actionBtn = `<button type="button" class="btn olive" data-buy-slot="${activeCat.slot}" data-buy-id="${it.id}">${tr('Gratis', 'Free')}</button>`;
            } else {
              actionBtn = `<button type="button" class="btn primary" data-buy-slot="${activeCat.slot}" data-buy-id="${it.id}" ${canAfford ? '' : 'disabled'}>${fmtCoins(it.cost)} ${coinBadge}</button>`;
            }

            return `<div class="pf-item-card${isEquipped ? ' eq' : ''}">` +
              `<canvas class="pf-item-cv" width="42" height="42" data-prev-slot="${activeCat.slot}" data-prev-id="${it.id}"></canvas>` +
              '<div class="pf-item-info">' +
                '<div class="pf-item-title">' +
                  `<b>${isEn() ? it.nameEn : it.name}</b>` +
                  (it.quizReward ? `<span class="pf-free-pill">${tr('Premio IA', 'AI Reward')}</span>` : '') +
                '</div>' +
                `<div class="pf-item-desc">${isEn() ? it.descEn : it.desc}</div>` +
              '</div>' +
              `<div class="pf-item-act">${actionBtn}</div>` +
            '</div>';
          }).join('');

          mainHTML =
            '<div class="pf-wardrobe">' +
              '<div class="pf-wallet-bar">' +
                `<span>${tr('Il tuo portafoglio:', 'Your wallet:')} <b>${fmtCoins(st.coins)}</b> ${coinBadge}</span>` +
                `<span class="pf-wallet-hint">${tr('Spendere monete non riduce il punteggio in classifica!', 'Spending coins never lowers your leaderboard rank!')}</span>` +
              '</div>' +
              catTabs +
              `<div class="pf-item-list">${itemCards}</div>` +
            '</div>';
        }

        body.innerHTML = `<div class="pf-wrap">${heroHTML}${tabsHTML}${mainHTML}</div>`;
        updateSyncSlot();

        // Draw Item Mini-Portraits in Wardrobe
        body.querySelectorAll('canvas[data-prev-slot]').forEach((cv) => {
          const slot = cv.dataset.prevSlot;
          const id = cv.dataset.prevId;
          const previewProf = { ...prof, quizDone: true, [slot]: id };
          drawFarmerAvatarCanvas(cv, previewProf, { forceRevealed: true, t: 0.6 });
        });

        // Draw Spider Chart if visible
        const spiderCv = body.querySelector('#pf-spider-cv');
        if (spiderCv && prof.quizDone) {
          const res = evaluateEthicsProfile(prof.answers);
          if (res) drawEthicsSpiderChart(spiderCv, res.dims, res.primary.archetype.accent);
        }

        // Live animated preview loop for Face Portrait + Tiny Running Farmer!
        const faceCv = body.querySelector('#pf-face-cv');
        const runCv = body.querySelector('#pf-run-cv');
        const tick = (now) => {
          if (!body.isConnected || document.querySelector('#sheet')?.hidden) {
            stopAnim();
            return;
          }
          const tSec = now / 1000;
          if (faceCv) drawFarmerAvatarCanvas(faceCv, getState().profile, { t: tSec });
          if (runCv && drawTinyFarmerPreview) drawTinyFarmerPreview(runCv, getState().profile, tSec);
          animRaf = requestAnimationFrame(tick);
        };
        animRaf = requestAnimationFrame(tick);

        // ---- Event Handlers ----
        body.querySelectorAll('[data-hair]').forEach((b) => {
          b.addEventListener('click', () => {
            st.profile.hair = b.dataset.hair === 'long' ? 'long' : 'short';
            st.profile.hairChosen = true;
            save();
            syncEverywhere();
            render();
          });
        });

        body.querySelectorAll('[data-haircolor]').forEach((b) => {
          b.addEventListener('click', () => {
            const col = b.dataset.haircolor;
            if (HAIR_COLOR_IDS.has(col)) {
              st.profile.hairColor = col;
              st.profile.hairChosen = true;
              save();
              syncEverywhere();
              render();
            }
          });
        });

        const scrollSheetTop = () => {
          body.scrollTop = 0;
          if (body.parentElement) body.parentElement.scrollTop = 0;
        };

        body.querySelectorAll('[data-pftab]').forEach((b) => {
          b.addEventListener('click', () => {
            activeTab = b.dataset.pftab;
            editingQuiz = false;
            justUnlockedBanner = false;
            render();
            scrollSheetTop();
            const hasAnyAnswers = Array.isArray(st.profile?.answers)
              && st.profile.answers.some((v) => Number.isInteger(v) && v >= 1 && v <= 5);
            if (activeTab === 'spider' && (st.profile.quizDone || hasAnyAnswers) && syncStatus !== 'ok') {
              runCloudSync();
            }
          });
        });

        body.querySelector('#pf-go-wardrobe')?.addEventListener('click', () => {
          activeTab = 'look';
          justUnlockedBanner = false;
          render();
          scrollSheetTop();
        });

        body.querySelector('#pf-edit-quiz')?.addEventListener('click', () => {
          for (let i = 0; i < ETHICS_QUESTIONS.length; i++) draftAnswers[i] = prof.answers[i];
          editingQuiz = true;
          render();
          scrollSheetTop();
        });

        body.querySelector('#pf-cancel-edit')?.addEventListener('click', () => {
          editingQuiz = false;
          render();
          scrollSheetTop();
        });

        // Interactive 1..5 Range Sliders (supports smooth dragging, track/midpoint tap, keyboard arrows, and tick click!)
        const setAnswerValue = (qIdx, val) => {
          if (!Number.isInteger(val) || val < 1 || val > 5) return;
          const rangeEl = body.querySelector(`#pf-qrange-${qIdx}`);
          if (rangeEl && Number(rangeEl.value) !== val) rangeEl.value = String(val);
          const wrapEl = body.querySelector(`[data-qwrap="${qIdx}"]`);
          if (wrapEl) {
            wrapEl.classList.add('touched');
            wrapEl.style.setProperty('--pct', `${((val - 1) / 4) * 100}%`);
          }
          if (draftAnswers[qIdx] === val) return;
          draftAnswers[qIdx] = val;

          const card = body.querySelector(`[data-qcard="${qIdx}"]`);
          card?.classList.add('done');
          card?.querySelectorAll('.pf-qtick').forEach((tk) => {
            tk.classList.toggle('on', Number(tk.dataset.qval) === val);
          });
          const qObj = ETHICS_QUESTIONS[qIdx];
          const valEl = body.querySelector(`#pf-qval-${qIdx}`);
          if (valEl) {
            valEl.classList.add('on');
            valEl.textContent = `${val}/5 · ${isEn() ? qObj.labelsEn[val - 1] : qObj.labels[val - 1]}`;
          }

          const answeredCount = draftAnswers.filter((v) => Number.isInteger(v) && v >= 1 && v <= 5).length;
          const progEl = body.querySelector('#pf-prog-txt');
          if (progEl) progEl.textContent = tr(`Risposte: ${answeredCount} / ${ETHICS_QUESTIONS.length}`, `Answered: ${answeredCount} / ${ETHICS_QUESTIONS.length}`);
          const subBtn = body.querySelector('#pf-submit-quiz');
          if (subBtn) subBtn.disabled = answeredCount < ETHICS_QUESTIONS.length;

          // If quiz was already completed before, keep stored answers synced live as answers change!
          if (prof.quizDone && isValidEthicsAnswers(draftAnswers)) {
            st.profile.answers = draftAnswers.slice();
            st.profile.ethicsData = buildEthicsRecord(st.profile.answers, new Date().toISOString());
            save();
            renderTopbarProfileIcons(st.profile);
          }
        };

        body.querySelectorAll('[data-qwrap]').forEach((wrap) => {
          const qIdx = Number(wrap.dataset.qwrap);
          const rng = wrap.querySelector('input[data-qrange]');
          if (!rng) return;
          let downX = 0;
          let downY = 0;
          const commitFromRange = () => setAnswerValue(qIdx, Number(rng.value));
          rng.addEventListener('input', commitFromRange);
          rng.addEventListener('change', commitFromRange);
          rng.addEventListener('keyup', (e) => {
            if (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End' || e.key === ' ' || e.key === 'Enter') {
              commitFromRange();
            }
          });
          // Allow deliberately clicking/tapping midpoint 3 (where value is already 3) across Chrome, Safari & Firefox!
          const recordDown = (e) => {
            downX = typeof e.clientX === 'number' ? e.clientX : 0;
            downY = typeof e.clientY === 'number' ? e.clientY : 0;
          };
          const onRelease = (e) => {
            if (e.target.closest?.('.pf-qtick')) return;
            const cx = typeof e.clientX === 'number' ? e.clientX : downX;
            const cy = typeof e.clientY === 'number' ? e.clientY : downY;
            if (Math.hypot(cx - downX, cy - downY) < 14) {
              requestAnimationFrame(commitFromRange);
            }
          };
          wrap.addEventListener('pointerdown', recordDown, true);
          wrap.addEventListener('mousedown', recordDown, true);
          wrap.addEventListener('pointerup', onRelease, true);
          wrap.addEventListener('mouseup', onRelease, true);
          wrap.addEventListener('click', onRelease, true);
        });

        body.querySelectorAll('.pf-qtick[data-qval]').forEach((tk) => {
          tk.addEventListener('click', () => {
            setAnswerValue(Number(tk.dataset.qidx), Number(tk.dataset.qval));
          });
        });

        body.querySelector('#pf-submit-quiz')?.addEventListener('click', () => {
          if (!isValidEthicsAnswers(draftAnswers)) return;
          const firstTime = !st.profile.quizDone;
          st.profile.ethicsEpoch = ETHICS_EPOCH;
          st.profile.answers = draftAnswers.slice();
          st.profile.quizDone = true;
          st.profile.ethicsData = buildEthicsRecord(st.profile.answers, new Date().toISOString());
          if (!st.profile.ownedHats.includes('ethics_emerald')) st.profile.ownedHats.push('ethics_emerald');
          if (!st.profile.ownedHats.includes('none')) st.profile.ownedHats.push('none');
          if (!st.profile.ownedOutfits.includes('ethics_gold')) st.profile.ownedOutfits.push('ethics_gold');
          if (firstTime && !st.profile.rewardClaimed) {
            st.profile.rewardClaimed = true;
            st.profile.hat = 'ethics_emerald';
            st.profile.outfit = 'ethics_gold';
            justUnlockedBanner = true;
            if (toast) {
              toast(tr('Profilo sbloccato! Cappello Smeraldo + Maglietta Oro in regalo!', 'Profile unlocked! Free Emerald Hat + Gold Tee equipped!'), 3000);
            }
          }
          editingQuiz = false;
          activeTab = 'spider';
          save();
          syncEverywhere({ skipAppearancePush: true });
          render();
          scrollSheetTop();
          runCloudSync();
        });

        // Wardrobe category tabs, Equip & Buy
        body.querySelectorAll('[data-wcat]').forEach((b) => {
          b.addEventListener('click', () => {
            wardCat = b.dataset.wcat;
            render();
          });
        });

        body.querySelectorAll('[data-equip-slot]').forEach((b) => {
          b.addEventListener('click', () => {
            const slot = b.dataset.equipSlot;
            const id = b.dataset.equipId;
            if (slot === 'hat' && st.profile.ownedHats.includes(id)) st.profile.hat = id;
            if (slot === 'outfit' && st.profile.ownedOutfits.includes(id)) st.profile.outfit = id;
            if (slot === 'gadget' && st.profile.ownedGadgets.includes(id)) st.profile.gadget = id;
            save();
            syncEverywhere();
            render();
          });
        });

        body.querySelectorAll('[data-buy-slot]').forEach((b) => {
          b.addEventListener('click', () => {
            const slot = b.dataset.buySlot;
            const id = b.dataset.buyId;
            const item = slot === 'hat' ? HAT_BY_ID[id] : slot === 'outfit' ? OUTFIT_BY_ID[id] : GADGET_BY_ID[id];
            if (!item || (item.quizReward && !st.profile.quizDone) || st.coins < item.cost) return;
            st.coins -= item.cost;
            if (slot === 'hat') {
              if (!st.profile.ownedHats.includes(id)) st.profile.ownedHats.push(id);
              st.profile.hat = id;
            } else if (slot === 'outfit') {
              if (!st.profile.ownedOutfits.includes(id)) st.profile.ownedOutfits.push(id);
              st.profile.outfit = id;
            } else if (slot === 'gadget') {
              if (!st.profile.ownedGadgets.includes(id)) st.profile.ownedGadgets.push(id);
              st.profile.gadget = id;
            }
            save();
            renderCoins(false);
            syncEverywhere();
            if (toast) {
              toast(tr(`Acquistato e indossato: ${item.name}!`, `Bought & equipped: ${item.nameEn}!`), 2200);
            }
            render();
          });
        });
      };

      render();
      const initHasAnswers = initProf.answers.some((v) => Number.isInteger(v) && v >= 1 && v <= 5);
      if (initProf.quizDone || initHasAnswers) runCloudSync();
    },
    stopAnim,
  );
}
