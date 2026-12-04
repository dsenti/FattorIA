// Minigame "La piazza": IA o no? (lesson 1). 48 curated cards across 4 rounds:
// - Giro 1 (lvl 1): clear AI vs Non IA
// - Giro 2 (lvl 2): tricky AI vs Non IA
// - Giro 3 (lvl 3): 3-way: Non IA (regole fisse) / Raccoglie dati / IA
// - Giro 4 (lvl 4): Che tipo di IA è? Riconosce / Prevede / Genera
// Every icon maps to sprite qz_<icon> in assets/ui/sprites.json. No emoji, no L4 terms.
export const QUIZ_VERSION = 2;

export const VILLAGERS = {
  donato: { name: 'Donato', role: 'Agricoltore', sprite: 'man_bust' },
  assunta: { name: 'Assunta', role: 'Allevatrice', sprite: 'woman_bust' },
  carmine: { name: 'Carmine', role: 'Meccanico', sprite: 'person_bust' },
  titina: { name: 'Nonna Titina', role: 'Mercato', sprite: 'nonna_stand' },
  ciro: { name: 'Ciro', role: 'Studente', sprite: 'boy_stand' },
};

export const CHOICES = {
  no: { id: 'no', label: 'Non IA', short: 'Non IA', cls: 'q-no' },
  data: { id: 'data', label: 'Raccoglie dati', sub: '(no AI)', short: 'Dati', cls: 'q-data' },
  ai: { id: 'ai', label: 'IA', short: 'IA', cls: 'q-yes' },
  riconosce: { id: 'riconosce', label: 'Riconosce', sub: '(classification)', short: 'Riconosce', cls: 'q-rec' },
  prevede: { id: 'prevede', label: 'Prevede', sub: '(regression)', short: 'Prevede', cls: 'q-prev' },
  genera: { id: 'genera', label: 'Crea', sub: '(generative)', short: 'Crea', cls: 'q-gen' },
};

export const ROUNDS = [
  {
    id: 'giro1',
    title: 'Mercato del mattino',
    subtitle: 'IA o Non IA? Casi chiari',
    mode: 'binary',
    lvl: 1,
    choices: ['no', 'ai'],
    prompt: 'Questa macchina è IA o no?',
  },
  {
    id: 'giro2',
    title: 'Casi difficili',
    subtitle: 'Automatico non vuol dire IA',
    mode: 'binary',
    lvl: 2,
    choices: ['no', 'ai'],
    prompt: 'Attenzione ai trucchi: è IA o no?',
  },
  {
    id: 'giro3',
    title: 'Regole, dati o IA?',
    subtitle: 'Chi raccoglie dati prepara il lavoro all\'IA',
    mode: 'data',
    lvl: 3,
    choices: ['no', 'data', 'ai'],
    prompt: 'Segue regole fisse, raccoglie dati o è IA?',
  },
  {
    id: 'giro4',
    title: 'Che tipo di IA è?',
    subtitle: 'Qui sono tutte IA: cosa hanno imparato a fare?',
    mode: 'task',
    lvl: 4,
    choices: ['riconosce', 'prevede', 'genera'],
    prompt: 'Questa IA riconosce, prevede o crea?',
  },
];

export const CARDS = [
  // ------------------------------------------------------------------ Giro 1: clear IA vs Non IA (6 ai, 6 no)
  {
    id: 'vite', lvl: 1, answer: 'ai', icon: 'phone_leaf', who: 'donato',
    quote: 'Guarda questa app sul mio telefono!',
    title: 'App che riconosce la malattia della vite da una foto',
    why: 'Ha imparato da migliaia di foto di foglie sane e malate, con l\'etichetta giusta.',
  },
  {
    id: 'drone', lvl: 1, answer: 'ai', icon: 'drone', who: 'carmine',
    quote: 'Lo mando sopra i campi ogni settimana.',
    title: 'Drone che trova le piante malate nel campo',
    why: 'Riconosce le piante malate nelle immagini: ha imparato da moltissimi esempi.',
  },
  {
    id: 'chat', lvl: 1, answer: 'ai', icon: 'chat', who: 'ciro',
    quote: 'Gli chiedo come riparare il trattore!',
    title: 'Chatbot che risponde alle domande sul trattore',
    why: 'Ha imparato a scrivere risposte leggendo tantissimi testi e manuali.',
  },
  {
    id: 'erbacce', lvl: 1, answer: 'ai', icon: 'robot', who: 'donato',
    quote: 'Gira tra i filari da solo tutto il giorno.',
    title: 'Robot che distingue le erbacce dalle piantine e le toglie',
    why: 'Ha imparato da tante foto a distinguere le erbacce dalle colture.',
  },
  {
    id: 'traduttore', lvl: 1, answer: 'ai', icon: 'bubbles', who: 'titina',
    quote: 'Così parlo anche con i turisti olandesi!',
    title: 'Traduttore automatico dall\'olandese all\'italiano',
    why: 'Ha imparato da milioni di frasi già tradotte a scegliere le parole giuste.',
  },
  {
    id: 'viso', lvl: 1, answer: 'ai', icon: 'phone_face', who: 'ciro',
    quote: 'Basta guardarlo e si apre subito.',
    title: 'Telefono che si sblocca con il tuo viso',
    why: 'Ha imparato a riconoscere i volti analizzando moltissime fotografie.',
  },
  {
    id: 'timer', lvl: 1, answer: 'no', icon: 'sprinkler', who: 'donato',
    quote: 'Puntuale come un orologio, ogni mattina!',
    title: 'Irrigazione che si accende ogni giorno alle 6',
    why: 'Segue solo un orario fisso impostato da una persona: non impara niente.',
  },
  {
    id: 'calcolatrice', lvl: 1, answer: 'no', icon: 'calc', who: 'titina',
    quote: 'Senza questa sbaglio il resto al banco.',
    title: 'Calcolatrice per fare i conti al mercato',
    why: 'Fa sempre le stesse operazioni matematiche con regole fisse.',
  },
  {
    id: 'bilancia', lvl: 1, answer: 'no', icon: 'scale', who: 'titina',
    quote: 'Pesa al grammo ogni forma di caciocavallo.',
    title: 'Bilancia elettronica per il formaggio',
    why: 'Misura il peso e mostra un numero: non impara da esempi e non decide.',
  },
  {
    id: 'recinto', lvl: 1, answer: 'no', icon: 'fence_bolt', who: 'assunta',
    quote: 'Tiene le mucche dentro il prato.',
    title: 'Recinto elettrico per le mucche',
    why: 'Dà sempre la stessa scossa a chiunque lo tocchi: nessuna decisione.',
  },
  {
    id: 'allarme', lvl: 1, answer: 'no', icon: 'bell', who: 'assunta',
    quote: 'Se qualcuno apre il cancello, lo sento da casa.',
    title: 'Allarme della stalla che suona se si apre la porta',
    why: 'Una sola regola fissa scritta da una persona: porta aperta, suona.',
  },
  {
    id: 'semaforo', lvl: 1, answer: 'no', icon: 'traffic', who: 'carmine',
    quote: 'All\'incrocio del paese cambia ogni 40 secondi.',
    title: 'Semaforo a tempo in paese',
    why: 'Cambia colore seguendo un cronometro fisso, anche se la strada è vuota.',
  },

  // ------------------------------------------------------------------ Giro 2: tricky IA vs Non IA (6 ai, 6 no)
  {
    id: 'zoppia', lvl: 2, answer: 'ai', icon: 'camera_cow', who: 'assunta',
    quote: 'Una telecamera le guarda camminare in stalla.',
    title: 'Telecamera che capisce se una mucca zoppica',
    why: 'Ha imparato da tanti video come camminano le mucche sane e quelle zoppe.',
  },
  {
    id: 'trappola', lvl: 2, answer: 'ai', icon: 'trap', who: 'donato',
    quote: 'Mi avvisa sul telefono quante cimici ci sono!',
    title: 'Trappola che fotografa gli insetti e conta le cimici',
    why: 'Riconosce le cimici tra altri insetti nelle foto: ha imparato da esempi.',
  },
  {
    id: 'tastiera', lvl: 2, answer: 'ai', icon: 'keyboard', who: 'ciro',
    quote: 'Indovina quasi sempre cosa sto per scrivere.',
    title: 'Tastiera del telefono che suggerisce la parola dopo',
    why: 'Ha imparato da tanti testi quale parola compare più spesso dopo un\'altra.',
  },
  {
    id: 'musica', lvl: 2, answer: 'ai', icon: 'music', who: 'ciro',
    quote: 'Trova sempre canzoni che mi piacciono.',
    title: 'App che ti consiglia nuove canzoni',
    why: 'Impara dai tuoi ascolti e da quelli di altre persone per scegliere i brani.',
  },
  {
    id: 'spam', lvl: 2, answer: 'ai', icon: 'mail', who: 'titina',
    quote: 'Le email di truffe spariscono da sole!',
    title: 'Posta che sposta lo spam in una cartella da sola',
    why: 'Ha imparato da milioni di messaggi segnati come spam cosa filtrare.',
  },
  {
    id: 'satellite', lvl: 2, answer: 'ai', icon: 'satellite', who: 'donato',
    quote: 'Dallo spazio stima quanti quintali raccoglierò.',
    title: 'Stima del raccolto dalle immagini dei satelliti',
    why: 'Ha imparato dai campi e dai raccolti degli anni passati a prevedere la resa.',
  },
  {
    id: 'gps', lvl: 2, answer: 'no', icon: 'tractor_gps', who: 'carmine',
    quote: 'Guarda: il volante gira da solo lungo il solco!',
    title: 'Trattore GPS che segue la linea che hai tracciato',
    why: 'È automatico, ma segue una linea fissa calcolata col GPS: non impara da esempi.',
  },
  {
    id: 'mungitrice', lvl: 2, answer: 'no', icon: 'milk', who: 'assunta',
    quote: 'Quando la mucca ha finito, si stacca da sola.',
    title: 'Mungitrice che si stacca quando il latte smette di scendere',
    why: 'Usa un sensore di flusso e una regola fissa: poco latte, spegni.',
  },
  {
    id: 'serra', lvl: 2, answer: 'no', icon: 'thermo', who: 'donato',
    quote: 'D\'estate non devo correre ad aprire i vetri.',
    title: 'Serra che apre le finestre sopra i 30 °C',
    why: 'Una regola fissa scritta da una persona: temperatura oltre 30 °C, apri.',
  },
  {
    id: 'irrigazione_soglia', lvl: 2, answer: 'no', icon: 'sprinkler', who: 'donato',
    quote: 'Parte solo quando la terra diventa secca.',
    title: 'Irrigatore che parte se l\'umidità scende sotto il 20%',
    why: 'Confronta una misura con una soglia fissa: automatico, ma non è IA.',
  },
  {
    id: 'cancello_luce', lvl: 2, answer: 'no', icon: 'bell', who: 'carmine',
    quote: 'Se passa il trattore il cancello si ferma subito.',
    title: 'Cancello automatico con fotocellula di sicurezza',
    why: 'Una regola semplice: raggio interrotto, blocca il motore. Nessun apprendimento.',
  },
  {
    id: 'peso_automatico', lvl: 2, answer: 'no', icon: 'scale', who: 'titina',
    quote: 'Fa cadere le mele grandi in una cassa e le piccole nell\'altra.',
    title: 'Selezionatrice meccanica a buchi per grandezza delle mele',
    why: 'Usa solo la dimensione fisica dei fori: non raccoglie esempi e non impara.',
  },

  // ------------------------------------------------------------------ Giro 3: Non IA / Raccoglie dati / IA (4 no, 4 data, 4 ai)
  {
    id: 'stazione_meteo', lvl: 3, answer: 'data', icon: 'weather', who: 'donato',
    quote: 'Segna pioggia, vento e sole ora per ora.',
    title: 'Stazione meteo che registra pioggia e temperatura',
    why: 'Da sola non impara: raccoglie dati preziosi che poi un\'IA può usare!',
  },
  {
    id: 'collare', lvl: 3, answer: 'data', icon: 'collar', who: 'assunta',
    quote: 'Ogni mucca ha il suo contapassi al collo.',
    title: 'Collare che conta i passi giornalieri della mucca',
    why: 'Conta e salva i numeri. Un\'IA potrà usare questi dati per capire se sta male.',
  },
  {
    id: 'sonda_suolo', lvl: 3, answer: 'data', icon: 'thermo', who: 'donato',
    quote: 'La pianto nel campo e manda i numeri sul diario.',
    title: 'Sonda nel terreno che registra umidità ogni ora',
    why: 'Misura e salva dati nel tempo: è il punto di partenza per una futura IA.',
  },
  {
    id: 'mappa_gps_log', lvl: 3, answer: 'data', icon: 'tractor_gps', who: 'carmine',
    quote: 'Salva su una chiavetta il percorso fatto dal trattore.',
    title: 'Registratore GPS che salva i tragitti del trattore',
    why: 'Salva dati di posizione ma non decide né impara niente da solo.',
  },
  {
    id: 'luce_crepuscolo', lvl: 3, answer: 'no', icon: 'traffic', who: 'carmine',
    quote: 'Appena cala il sole il cortile si illumina.',
    title: 'Lampione del cortile che si accende quando fa buio',
    why: 'Segue una regola fissa sulla luce: poca luce, accendi. Non raccoglie dataset.',
  },
  {
    id: 'frigo_latte', lvl: 3, answer: 'no', icon: 'milk', who: 'assunta',
    quote: 'Tiene sempre il latte a 4 gradi esatti.',
    title: 'Frigorifero del latte con termostato a 4 °C',
    why: 'Una regola fissa: sopra 4 °C raffredda, sotto 4 °C spegne. Non è IA.',
  },
  {
    id: 'conta_uova', lvl: 3, answer: 'no', icon: 'calc', who: 'titina',
    quote: 'Ogni uovo che rotola fa scattare +1.',
    title: 'Contatore meccanico delle uova sul nastro',
    why: 'Aggiunge uno a ogni passaggio con una regola fissa: nessuna IA.',
  },
  {
    id: 'fischietto_timer', lvl: 3, answer: 'no', icon: 'bell', who: 'assunta',
    quote: 'Suona ogni sera alle 18 per il rientro.',
    title: 'Campanella elettrica della stalla a orario fisso',
    why: 'Un semplice orologio con interruttore: non impara e non raccoglie dati.',
  },
  {
    id: 'ai_tosse_stalla', lvl: 3, answer: 'ai', icon: 'camera_cow', who: 'assunta',
    quote: 'Ascolta la stalla di notte e mi avvisa subito!',
    title: 'Microfono che riconosce la tosse dei vitelli dai suoni',
    why: 'Ha imparato da ore di registrazioni a distinguere la tosse dai normali rumori.',
  },
  {
    id: 'ai_frutta_matura', lvl: 3, answer: 'ai', icon: 'robot', who: 'donato',
    quote: 'Raccoglie solo le mele pronte e lascia le acerbe.',
    title: 'Braccio robot che giudica la maturazione dalle foto',
    why: 'Ha imparato da migliaia di immagini di mele acerbe e mature.',
  },
  {
    id: 'ai_gelata', lvl: 3, answer: 'ai', icon: 'weather', who: 'donato',
    quote: 'Usa i dati degli ultimi 10 anni per avvisarmi prima.',
    title: 'App che prevede le gelate notturne dai dati meteo passati',
    why: 'Qui l\'IA usa i dati raccolti dalle stazioni meteo per fare una previsione!',
  },
  {
    id: 'ai_funghi_app', lvl: 3, answer: 'ai', icon: 'phone_leaf', who: 'ciro',
    quote: 'Fai una foto al fungo e ti dice che specie sembra.',
    title: 'App che identifica specie di piante e funghi da foto',
    why: 'Ha imparato da enormi raccolte di foto etichettate (ma in bosco serve sempre un esperto!).',
  },

  // ------------------------------------------------------------------ Giro 4: Che tipo di IA è? Riconosce / Prevede / Genera (4 each)
  {
    id: 't_foglie', lvl: 4, answer: 'riconosce', icon: 'phone_leaf', who: 'donato',
    quote: 'Guarda la foto e dice se la foglia ha la peronospora.',
    title: 'IA che classifica foglie sane o malate da una foto',
    why: 'Assegna una categoria (sana o malata) a un\'immagine: sta riconoscendo.',
  },
  {
    id: 't_api', lvl: 4, answer: 'riconosce', icon: 'trap', who: 'titina',
    quote: 'Conta le api e segnala se arriva un calabrone.',
    title: 'Telecamera sull\'arnia che distingue api e calabroni',
    why: 'Distingue tra due tipi di insetti nelle immagini: è riconoscimento.',
  },
  {
    id: 't_targa', lvl: 4, answer: 'riconosce', icon: 'tractor_gps', who: 'carmine',
    quote: 'Legge la targa dei camion del consorzio all\'ingresso.',
    title: 'Sistema che legge le targhe dei camion in arrivo',
    why: 'Riconosce lettere e numeri in un\'immagine per identificare il mezzo.',
  },
  {
    id: 't_voce_cani', lvl: 4, answer: 'riconosce', icon: 'camera_cow', who: 'assunta',
    quote: 'Capisce dall\'audio se in montagna abbaia un cane o ulula un lupo.',
    title: 'Sensore audio che distingue cani pastori e lupi',
    why: 'Classifica un suono nella categoria giusta: questa IA riconosce.',
  },
  {
    id: 't_latte_domani', lvl: 4, answer: 'prevede', icon: 'milk', who: 'assunta',
    quote: 'Stima quanti litri di latte faremo la prossima settimana.',
    title: 'IA che stima la produzione di latte della settimana dopo',
    why: 'Usa i dati passati per stimare una quantità futura: sta prevedendo.',
  },
  {
    id: 't_prezzo_mele', lvl: 4, answer: 'prevede', icon: 'scale', who: 'titina',
    quote: 'Aiuta la cooperativa a stimare la richiesta al mercato.',
    title: 'IA che stima quante cassette di mele serviranno domenica',
    why: 'Calcola un numero futuro a partire da meteo e vendite passate: prevede.',
  },
  {
    id: 't_guasto_trattore', lvl: 4, answer: 'prevede', icon: 'robot', who: 'carmine',
    quote: 'Dalle vibrazioni del motore mi avvisa prima che si rompa.',
    title: 'IA che avvisa se un cuscinetto si guasterà tra pochi giorni',
    why: 'Stima un evento che non è ancora successo: è manutenzione predittiva (prevede).',
  },
  {
    id: 't_acqua_campo', lvl: 4, answer: 'prevede', icon: 'satellite', who: 'donato',
    quote: 'Calcola quanta acqua servirà al campo nei prossimi 3 giorni.',
    title: 'IA che calcola il fabbisogno d\'acqua dei prossimi giorni',
    why: 'Dai dati di suolo e satelliti stima quanto servirà in futuro: prevede.',
  },
  {
    id: 't_locandina', lvl: 4, answer: 'genera', icon: 'phone_face', who: 'ciro',
    quote: 'Gli scrivo due righe e disegna il manifesto della sagra!',
    title: 'IA che disegna una locandina nuova per la sagra del paese',
    why: 'Crea un\'immagine nuova da zero a partire da una descrizione: genera.',
  },
  {
    id: 't_ricetta', lvl: 4, answer: 'genera', icon: 'chat', who: 'titina',
    quote: 'Gli dico cosa ho in dispensa e scrive una ricetta nuova.',
    title: 'Chatbot che scrive nuove ricette con i prodotti del Matese',
    why: 'Produce testo originale parola dopo parola: è IA generativa (genera).',
  },
  {
    id: 't_jingle', lvl: 4, answer: 'genera', icon: 'music', who: 'ciro',
    quote: 'Ha composto una musichetta per il video della fattoria!',
    title: 'IA che compone una breve musica nuova per un video',
    why: 'Crea una melodia nuova imparando da tanti brani: sta generando.',
  },
  {
    id: 't_lettera', lvl: 4, answer: 'genera', icon: 'mail', who: 'donato',
    quote: 'Scrive la bozza dell\'annuncio per vendere le castagne.',
    title: 'IA che scrive un volantino pubblicitario per le castagne',
    why: 'Inventa e compone un nuovo testo completo: questa IA genera.',
  },
];
