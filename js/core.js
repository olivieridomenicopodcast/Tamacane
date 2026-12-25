'use strict';
/* ============ UTILITÀ ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const lerp = (a, b, t) => a + (b - a) * t;
const Q = new URLSearchParams(location.search);
const SPEED = +(Q.get('speed') || 1);        // ?speed=30 per provare tutto in fretta
const DAY = 20;                              // minuti reali per "giorno" del cane
const KEY = 'tamacane.v1';
const BUILD = 6;                             // incrementa a ogni rilascio
const STAGES = ['Uovo', 'Cucciolo', 'Giovane', 'Adulto', 'Anziano'];
const STAGE_DAYS = [0, 0, 1, 3, 9];          // giorni a cui inizia ogni stadio
const LIFE_BASE = 12;                        // giorni di vita base (+ gene vigore)
const EGG_NEED = 6;

/* ============ DATI ============ */
const FORMS = {
  base:     { n: 'Cucciolone', base: '#e8b06a', ear: '#b9763a', light: '#fff1d6', ears: 'floppy', e: '🐶' },
  campione: { n: 'Campione',  base: '#f2b84b', ear: '#c98524', light: '#ffeec2', ears: 'floppy', e: '🏅', d: 'Equilibrato e affettuoso: un vero campione!' },
  atleta:   { n: 'Atleta',    base: '#8fa3b8', ear: '#5d6f86', light: '#f4f8fb', ears: 'pointy', mask: 1, e: '⚡', d: 'Scattante e instancabile: corre più del Wi-Fi.' },
  birbante: { n: 'Birbante',  base: '#7a4a2c', ear: '#4a2b18', light: '#d9b48a', ears: 'one', patch: '#f0dcc0', e: '😈', d: 'Un monello matricolato. Ti vuole bene lo stesso!' },
  pigrone:  { n: 'Pigrone',   base: '#f3d9a4', ear: '#d3a967', light: '#fff7e3', ears: 'floppy', lazy: 1, e: '🛋️', d: 'Divano, croccantini, divano. Filosofia di vita.' },
  leggenda: { n: 'Leggenda',  base: '#f4eefc', ear: '#c9b6ee', light: '#ffffff', ears: 'floppy', star: 1, e: '🌟', d: 'Cresciuto con amore perfetto: una leggenda!' },
};

/* ---- specie: ogni mondo ha la sua ---- */
const SPECIES = {
  cane:     { n: 'Cane',        pl: 'Cani',    e: '🐶' },
  volpe:    { n: 'Volpe',       pl: 'Volpi',   e: '🦊', pal: { base: '#ec8a3c', ear: '#3a2418', light: '#fff3e0' }, ears: 'pointy', earH: 1.25, earIn: '#2a1a12', tail: 'bushy', tip: '#ffffff', whisk: 1 },
  lontra:   { n: 'Lontra',      pl: 'Lontre',  e: '🦦', pal: { base: '#8f6d4b', ear: '#6a4e34', light: '#ead7b5' }, ears: 'round', earIn: '#6a4e34', tail: 'flat', whisk: 1, nose: '#2a1a14' },
  orso:     { n: 'Orso polare', pl: 'Orsi polari', e: '🐻‍❄️', pal: { base: '#f1f6fb', ear: '#dbe6f1', light: '#ffffff' }, ears: 'round', earIn: '#bfd0e2', tail: 'short', nose: '#1d1d28' },
  coniglio: { n: 'Coniglio',    pl: 'Conigli', e: '🐰', pal: { base: '#efd8c6', ear: '#ebb5ae', light: '#fff6ee' }, ears: 'long', tail: 'short', nose: '#ff8fa8', whisk: 1 },
  gatto:    { n: 'Gatto',       pl: 'Gatti',   e: '🐱', pal: { base: '#938db0', ear: '#6b6684', light: '#ebe8f7' }, ears: 'pointy', earH: .85, earIn: '#f6a7b5', tail: 'thin', nose: '#ff8fa8', whisk: 1 },
  panda:    { n: 'Panda',       pl: 'Panda',   e: '🐼', pal: { base: '#f8f8f8', ear: '#23232b', light: '#ffffff' }, ears: 'round', earIn: '#23232b', tail: 'short', panda: 1, nose: '#23232b' },
  gufo:     { n: 'Gufo',        pl: 'Gufi',    e: '🦉', pal: { base: '#a98467', ear: '#6f4e37', light: '#f4e4c6' }, ears: 'tuft', tail: 'short', owl: 1 },
  drago:    { n: 'Draghetto',   pl: 'Draghetti', e: '🐲', pal: { base: '#5fcf8a', ear: '#2f8f5a', light: '#fff3b0' }, ears: 'horn', tail: 'spike', dragon: 1, nose: '#2f6f48' },
};
const FOODS = {
  croc:  { n: 'Crocchette', e: '🥣', cost: 0,  full: 28, happy: 0,  fat: 2, hp: 0,  junk: 0,   d: 'Sempre disponibili' },
  apple: { n: 'Mela',       e: '🍎', cost: 5,  full: 16, happy: 4,  fat: 0, hp: 6,  junk: 0,   d: 'Sana e leggera' },
  bone:  { n: 'Osso',       e: '🦴', cost: 8,  full: 20, happy: 16, fat: 1, hp: 0,  junk: 0,   d: 'Un classico che rende felici' },
  steak: { n: 'Bistecca',   e: '🥩', cost: 16, full: 46, happy: 10, fat: 4, hp: 0,  junk: 0,   d: 'Pasto abbondante' },
  pizza: { n: 'Pizza',      e: '🍕', cost: 10, full: 32, happy: 22, fat: 5, hp: 0,  junk: .12, d: 'Buonissima, ma pesa sullo stomaco' },
  cake:  { n: 'Torta',      e: '🍰', cost: 12, full: 14, happy: 34, fat: 6, hp: 0,  junk: .15, d: 'Felicità zuccherosa' },
};

const ITEMS = {
  cap:     { slot: 'head', n: 'Cappellino',        e: '🧢', cost: 30 },
  chef:    { slot: 'head', n: 'Cappello da chef',  e: '🍳', cost: 40 },
  top:     { slot: 'head', n: 'Cilindro',          e: '🎩', cost: 60 },
  antenna: { slot: 'head', n: 'Antenna IU6',       e: '📡', cost: 70 },
  phones:  { slot: 'head', n: 'Cuffie da podcaster', e: '🎧', cost: 80 },
  crown:   { slot: 'head', n: 'Corona',            e: '👑', cost: 150 },
  round:   { slot: 'face', n: 'Occhialini tondi',  e: '👓', cost: 35 },
  shades:  { slot: 'face', n: 'Occhiali da sole',  e: '🕶️', cost: 40 },
  stache:  { slot: 'face', n: 'Baffoni',           e: '🥸', cost: 25 },
  collar:  { slot: 'neck', n: 'Collare rosso',     e: '🔴', cost: 15 },
  bandana: { slot: 'neck', n: 'Bandana',           e: '🚩', cost: 20 },
  bow:     { slot: 'neck', n: 'Papillon',          e: '🎀', cost: 30 },
  scarf:   { slot: 'neck', n: 'Sciarpa',           e: '🧣', cost: 35 },
  d20:     { slot: 'neck', n: 'Medaglione D20',    e: '🎲', cost: 50 },
};
const SLOT_NAMES = { head: 'Testa', face: 'Viso', neck: 'Collo' };

const TRICKS = {
  sit:   { n: 'Seduto',        e: '🐕' },
  paw:   { n: 'Dammi la zampa', e: '🤝' },
  spin:  { n: 'Giravolta',     e: '🌀' },
  dead:  { n: 'Fai il morto',  e: '💀' },
  dance: { n: 'Balla',         e: '💃' },
};

/* ---- materiali raccolti esplorando (servono a sbloccare i mondi) ---- */
const MATS = {
  fiore: ['🌼', 'Fiore'], fungo: ['🍄', 'Fungo'], conchiglia: ['🐚', 'Conchiglia'], cristallo: ['❄️', 'Cristallo di neve'],
  mattone: ['🧱', 'Mattoncino d\'oro'], polvere: ['☄️', 'Polvere di stella'], nota: ['🎵', 'Nota d\'oro'], dado: ['🎲', 'Dado raro'], brace: ['🔥', 'Brace eterna'],
};
const NO_MOD = { dec: 1, grow: 1, find: 1, coin: 1, ess: 1, luck: 1, learn: 1, happy: 1, energy: 1, hyg: 1 };
/* ---- mondi: biomi e universi. Si sbloccano con eredità, cuccioli cresciuti e materiali ---- */
const WORLDS = {
  prato:      { sp: 'cane', n: 'Prato Sereno',      e: '🌼', cat: 'Bioma',    cap: 2, mat: 'fiore',      coat: null,      mod: {}, perk: 'Equilibrato: il posto ideale per iniziare.', req: null },
  foresta:    { sp: 'volpe', n: 'Foresta Incantata', e: '🌲', cat: 'Bioma',    cap: 2, mat: 'fungo',      coat: '#5fae63', mod: { find: 1.25 }, perk: 'Bottino delle esplorazioni +25%.', req: { adults: 1, mats: { fiore: 8 } } },
  spiaggia:   { sp: 'lontra', n: 'Spiaggia Corallo',  e: '🏖️', cat: 'Bioma',    cap: 3, mat: 'conchiglia', coat: '#f4d58a', mod: { happy: .65 }, perk: 'La felicità cala molto più lentamente.', req: { adults: 2, mats: { fiore: 12, fungo: 6 } } },
  neve:       { sp: 'orso', n: 'Vette Innevate',    e: '🏔️', cat: 'Bioma',    cap: 2, mat: 'cristallo',  coat: '#bfe0ff', mod: { energy: .65, hyg: .65 }, perk: 'Energia e igiene calano più lentamente.', req: { passed: 1, mats: { fungo: 10, conchiglia: 6 } } },
  mattoncini: { sp: 'coniglio', n: 'Universo Mattoncini', e: '🧱', cat: 'Universo', cap: 3, mat: 'mattone',  coat: '#ff8f8f', mod: { learn: 1.6 }, perk: 'Imparano i trucchi molto più in fretta.', req: { adults: 4, passed: 2, mats: { cristallo: 6, conchiglia: 8 } } },
  spazio:     { sp: 'gatto', n: 'Universo Stellare', e: '🌌', cat: 'Universo', cap: 3, mat: 'polvere',    coat: '#a28cff', mod: { grow: 1.3 }, perk: 'Crescita +30% (bassa gravità).', req: { adults: 5, passed: 3, mats: { mattone: 6, cristallo: 8 } } },
  studio:     { sp: 'panda', n: 'Universo Podcast',  e: '🎙️', cat: 'Universo', cap: 2, mat: 'nota',       coat: '#ff7d9a', mod: { coin: 2 }, perk: 'Trucchi e minigiochi rendono il doppio degli ossi.', req: { adults: 6, passed: 4, mats: { polvere: 6, mattone: 8 } } },
  dadi:       { sp: 'gufo', n: 'Universo Dadi',     e: '🎲', cat: 'Universo', cap: 3, mat: 'dado',       coat: '#ffd36b', mod: { luck: 2 }, perk: 'Fortuna: gli oggetti rari sono il doppio.', req: { adults: 7, passed: 6, legends: 1, mats: { nota: 8, polvere: 10 } } },
  metal:      { sp: 'drago', n: 'Universo Metal',    e: '🤘', cat: 'Universo', cap: 2, mat: 'brace',      coat: '#c24848', mod: { ess: 1.5 }, perk: 'Eredità: +50% Cuori d\'oro al congedo.', req: { adults: 8, passed: 8, legends: 2, mats: { dado: 8, nota: 10 } } },
};
const WORLD_ORDER = Object.keys(WORLDS);
const wmod = (wid, k) => (WORLDS[wid].mod[k] ?? NO_MOD[k]);

/* ---- geni (ereditari, max 8) e tratti ---- */
const GENES = {
  vigor:    ['💪', 'Vigore',    'Bisogni più lenti, vita più lunga'],
  charme:   ['💕', 'Fascino',   'Più affetto e più ossi'],
  mente:    ['🧠', 'Mente',     'Impara i trucchi più facilmente'],
  curiosita:['🧭', 'Curiosità', 'Esplorazioni più ricche e brevi'],
  fortuna:  ['🍀', 'Fortuna',   'Più oggetti rari'],
};
const GENE_KEYS = Object.keys(GENES), GENE_MAX = 8;
const TRAITS = {
  goloso:     ['🍰', 'Goloso',      'Il cibo sazia di più (ma ingrassa).'],
  dormiglione:['😴', 'Dormiglione', 'Recupera energia molto più in fretta.'],
  giocherellone:['🎾', 'Giocherellone', 'Si diverte di più e annoia meno.'],
  esploratore:['🧭', 'Esploratore', '+25% bottino nelle esplorazioni.'],
  musicista:  ['🎵', 'Musicista',   'Balli e trucchi rendono il doppio.'],
  pulito:     ['🫧', 'Pulito',      'Si sporca molto più lentamente.'],
  fortunato:  ['🍀', 'Fortunato',   'Trova più cose rare.'],
  coccolone:  ['💕', 'Coccolone',   'Si affeziona il 50% più in fretta.'],
};
const COATS = { dorato: '#ffd54a', arcobaleno: 'rainbow' };

/* ---- Albero dell'Eredità: potenziamenti permanenti pagati con i Cuori d'oro ---- */
const TREE = [
  { id: 'cuore',   n: 'Cuore Generoso',  e: '💛', d: '+20 ossi in dono a ogni nuovo uovo (per livello)', max: 5, cost: l => 2 + l * 2 },
  { id: 'pancia',  n: 'Pancia Piena',    e: '🍖', d: 'I bisogni calano il 7% più lentamente (per livello)', max: 5, cost: l => 3 + l * 2 },
  { id: 'esplora', n: 'Zaino Capiente',  e: '🎒', d: '+10% bottino dalle esplorazioni (per livello)', max: 5, cost: l => 3 + l * 2 },
  { id: 'mani',    n: 'Mani d\'oro',     e: '🪙', d: '+10% ossi guadagnati (per livello)', max: 5, cost: l => 3 + l * 2 },
  { id: 'mutaz',   n: 'Uova Fortunate',  e: '🧬', d: '+8% probabilità di mutazione genetica (per livello)', max: 5, cost: l => 4 + l * 3 },
  { id: 'ciotola', n: 'Ciotola Maxi',    e: '🥣', d: 'La ciotola contiene +4 porzioni (per livello)', max: 3, cost: l => 2 + l * 2 },
  { id: 'scopa',   n: 'Scopa Magica',    e: '🧹', d: 'Le cacche spariscono da sole', max: 1, cost: () => 6 },
  { id: 'nido',    n: 'Nido Spazioso',   e: '🪺', d: '+1 posto in ogni mondo (per livello)', max: 2, cost: l => 10 + l * 10 },
  { id: 'memoria', n: 'Memoria Genetica',e: '🧠', d: 'Ogni erede riceve +1 gene casuale gratis (per livello)', max: 3, cost: l => 6 + l * 4 },
];
const treeLv = id => (G && G.meta.tree[id]) || 0;

const ACHS = {
  hatch:   ['🥚', 'Benvenuto al mondo', 'Fai schiudere il primo uovo.'],
  meal:    ['🍖', 'Primo pasto', 'Dai da mangiare a un cane.'],
  pet50:   ['🤗', 'Coccolone', 'Coccola i cani 50 volte.'],
  clean10: ['🧹', 'Pulizie di primavera', 'Raccogli 10 cacche.'],
  walk5:   ['🦮', 'Camminatore', 'Fai 5 passeggiate.'],
  tricks:  ['🎓', 'Cane prodigio', 'Un cane conosce tutti i trucchi.'],
  trick3:  ['⭐', 'Maestro d\'addestramento', 'Porta un trucco al livello 3.'],
  catch100:['🏀', 'Portiere', 'Fai 40 punti a "Prendi al volo".'],
  simon8:  ['🧠', 'Memoria d\'elefante', 'Raggiungi il round 8 a Simon Zampa.'],
  cups6:   ['🎯', 'Occhio di falco', 'Vinci 6 round di "Dov\'è l\'osso?".'],
  rich:    ['💰', 'Paperone', 'Possiedi 300 ossi.'],
  dresser: ['🎩', 'Fashion dog', 'Possiedi 6 accessori.'],
  adult:   ['🐕‍🦺', 'Adulto!', 'Un cucciolo diventa adulto.'],
  legend:  ['🌟', 'Leggenda', 'Fai nascere una Leggenda.'],
  senior:  ['👴', 'Saggezza canina', 'Un cane diventa anziano.'],
  night:   ['🌙', 'Sogni d\'oro', 'Metti a dormire un cane.'],
  heal:    ['💊', 'Dottor Bau', 'Cura un cane malato.'],
  explore1:['🧭', 'In esplorazione', 'Manda un cane in esplorazione.'],
  world2:  ['🗺️', 'Nuovi orizzonti', 'Sblocca un nuovo mondo.'],
  universe:['🌌', 'Viaggiatore di universi', 'Sblocca il primo Universo.'],
  herd3:   ['🐕‍🦺', 'Piccola mandria', 'Avere 3 cani insieme.'],
  herd6:   ['🐾', 'Grande famiglia', 'Avere 6 cani in totale.'],
  heir:    ['🌈', 'Eredità', 'Accompagna un cane al Ponte dell\'Arcobaleno.'],
  gene5:   ['🧬', 'Linea di sangue', 'Un cane con un gene a livello 5.'],
  breed:   ['🪺', 'Nido d\'amore', 'Ottieni un uovo da una coppia di adulti.'],
  wish10:  ['🌠', 'Esaudisci-desideri', 'Realizza 10 desideri.'],
  mutant:  ['✨', 'Mutazione rara', 'Ottieni un mantello dorato o arcobaleno.'],
  allw:    ['👑', 'Signore dei mondi', 'Sblocca tutti i mondi.'],
  zoo5:    ['🦊', 'Piccolo zoo', 'Avere 5 specie diverse.'],
  zoo9:    ['🐲', 'Arca di Noè', 'Avere tutte e 9 le specie.'],
  sock10:  ['🧦', 'Collezionista di calzini', 'Trova 10 calzini misteriosi.'],
  album10: ['📔', 'Piccolo album', 'Riempi 10 pagine della collezione.'],
  album:   ['📚', 'Collezione completa', 'Trova TUTTO nell\'album.'],
  tree5:   ['🌳', 'Radici profonde', 'Spendi 20 Cuori d\'oro nell\'Albero.'],
};

const PUNS = [
  'Come si chiama un cane che fa podcast? Un Podcaneast! 🎙️',
  'Giochiamo a Risiko? No: a Rosicchio! 🦴',
  'Che musica ascolto? Il metal… il Metalcane! 🤘',
  'CQ CQ CQ… qui Bau Bau Bau, passo! 📡',
  'Non sono pigro: sono in modalità risparmio croccantino.',
  'Sono bravo in informatica: ho il byte facile! 💻',
  'Il colmo per un cane? Fare la muta… e stare zitto!',
  'Cosa fa un cane in ufficio? Il can-didato! 📝',
  'Ho cercato il senso della vita: era sotto il divano, con un calzino.',
  'Bau significa "ti voglio bene". Bau! Significa anche "e la cena?".',
  'Sai perché amo i dadi? Sono ossi… a 20 facce! 🎲',
  'Se la vita ti dà limoni… falli rotolare e riportali!',
  'Mi sa che ho trovato il bug: era la mia coda. 🐛',
  'Ho 4 zampe e 0 preoccupazioni. Tu quante ne hai?',
];
const NAMES = ['Bau', 'Fido', 'Briciola', 'Macs', 'Poldo', 'Zampa', 'Nuvola', 'Tobia', 'Rocky', 'Pallina', 'Scooby', 'Dado', 'Mattoncino', 'Biscotto', 'Polpetta', 'Gnocco', 'Luna', 'Birba', 'Ciuffo', 'Tartufo', 'Kira', 'Orso', 'Menta', 'Stella'];

/* ============ STATO ============ */
let G = null;   // salvataggio globale

function freshWorld(wid) { return { unlocked: 1, pets: [], bowl: 4, poops: [], eggTimer: 0 }; }
function freshG() {
  return wire({
    v: 2, coins: 60, mats: {},
    inv: { apple: 0, bone: 0, steak: 0, pizza: 0, cake: 0, med: 1 },
    owned: {}, ach: {}, log: [], memorial: [], pending: [], heir: null,
    meta: { species: {}, forms: {}, born: 0, adults: 0, passed: 0, legends: 0, essence: 0, spent: 0, tree: {}, gen: 0, wishes: 0, bestDays: 0 },
    st: { pets: 0, walks: 0, meals: 0, cleaned: 0, games: 0, tricks: 0, earned: 0, baths: 0, meds: 0, expeds: 0, best: { catch: 0, simon: 0, cups: 0 } },
    worlds: { prato: freshWorld('prato') }, cw: 'prato', sel: 0,
    last: Date.now(), bonusDay: '', sound: true, music: false, coddleAt: 0, guideSeen: false, expLog: [], coll: {},
  });
}
/** G.pet = il cane selezionato (getter non serializzato) */
function wire(g) {
  Object.defineProperty(g, 'pet', { get() { const w = g.worlds[g.cw]; return (w && w.pets[g.sel]) || null; }, configurable: true, enumerable: false });
  return g;
}
const curW = () => G.worlds[G.cw];
const cap = wid => WORLDS[wid].cap + treeLv('nido');
const rgenes = () => Object.fromEntries(GENE_KEYS.map(k => [k, 0]));
function newPet(name, o = {}) {
  return {
    id: Math.random().toString(36).slice(2, 8), name, species: o.species || 'cane', stage: 0, form: 'base', coat: o.coat || null, ageMin: 0, eggTaps: 0, eggMin: 0, eggHue: rint(0, 5),
    full: 75, happy: 75, energy: 85, hyg: 90, health: 100, love: 10,
    disc: 20, fat: 38, poopTimer: 0, sick: false, sickMin: 0, sleeping: false,
    activity: 0, qSum: 0, qN: 0, wish: null, wishT: rnd(2, 4), wishes: 0,
    tricks: { sit: 0, paw: 0, spin: 0, dead: 0, dance: 0 },
    genes: Object.assign(rgenes(), o.genes || {}), traits: o.traits || [], equip: { head: null, face: null, neck: null },
    gen: o.gen || 1, parents: o.parents || null, life: 0, exp: null, bornAt: Date.now(),
  };
}

/* runtime = chiavi che iniziano con "_" (non vengono salvate) */
const jreplacer = (k, v) => (k[0] === '_' ? undefined : v);
function save() {
  if (!G) return;
  G.last = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(G, jreplacer)); } catch (e) { /* storage pieno/disabilitato */ }
}
function migrate(d) {
  // vecchio salvataggio (v1): un solo cane -> Prato Sereno
  const g = freshG();
  g.coins = d.coins || 60; g.inv = Object.assign(g.inv, d.inv || {}); g.owned = d.owned || {}; g.ach = d.ach || {}; g.log = d.log || [];
  g.st = Object.assign(g.st, d.st || {}); g.st.best = Object.assign({ catch: 0, simon: 0, cups: 0 }, (d.st || {}).best || {});
  g.sound = d.sound !== false; g.music = !!d.music; g.bonusDay = d.bonusDay || '';
  if (d.pet) {
    const p = Object.assign(newPet(d.pet.name), d.pet, { equip: Object.assign({ head: null, face: null, neck: null }, d.equip || {}) });
    delete p.call; delete p.poops; delete p.mistakes; p.eggMin = 0; p.love = p.love ?? 40; p.life = 0; p.genes = rgenes(); p.traits = [];
    p.tricks = Object.assign({ sit: 0, paw: 0, spin: 0, dead: 0, dance: 0 }, p.tricks || {});
    g.worlds.prato.pets.push(p);
  }
  return g;
}
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d.v || d.v < 2) return migrate(d);
    const f = freshG(), g = Object.assign(f, d);
    g.st = Object.assign(f.st, d.st || {}); g.st.best = Object.assign(f.st.best, (d.st || {}).best || {});
    g.inv = Object.assign(f.inv, d.inv || {}); g.meta = Object.assign(f.meta, d.meta || {}); g.meta.tree = d.meta && d.meta.tree || {}; g.meta.species = (d.meta && d.meta.species) || {}; g.meta.forms = (d.meta && d.meta.forms) || {}; g.coll = d.coll || {};
    g.worlds = d.worlds || f.worlds;
    for (const w of Object.values(g.worlds)) w.pets.forEach(p => { p.tricks = Object.assign({ sit: 0, paw: 0, spin: 0, dead: 0, dance: 0 }, p.tricks || {}); p.genes = Object.assign(rgenes(), p.genes || {}); p.species = p.species || 'cane'; p.equip = Object.assign({ head: null, face: null, neck: null }, p.equip || {}); p.traits = p.traits || []; });
    return wire(g);
  } catch (e) { console.error(e); return null; }
}
function logEv(txt) { G.log.unshift({ t: Date.now(), txt }); G.log.length = Math.min(G.log.length, 40); }

/* ============ AUDIO (chiptune via WebAudio) ============ */
let AC = null;
function audio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = false; } }
  if (AC && AC.state === 'suspended') AC.resume();
  return AC || null;
}
function tone(f, d = .1, type = 'square', v = .05, slide = 0, delay = 0) {
  if (!G || !G.sound) return;
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + .03);
}
const seq = (notes, step = .09, type = 'square', v = .05, dur = .12) => notes.forEach((f, i) => f && tone(f, dur, type, v, 0, i * step));
const SFX = {
  tap:    () => tone(660, .05, 'square', .035),
  ok:     () => seq([523, 784], .08),
  bad:    () => tone(220, .2, 'sawtooth', .05, -100),
  bark:   () => { tone(430, .09, 'sawtooth', .06, -200); tone(390, .12, 'sawtooth', .06, -200, .13); },
  yip:    () => { tone(900, .07, 'square', .04, -300); tone(1000, .08, 'square', .04, -300, .09); },
  eat:    () => { for (let i = 0; i < 5; i++) tone(240 + Math.random() * 120, .05, 'square', .04, 0, i * .11); },
  happy:  () => seq([523, 659, 784, 1047], .08),
  call:   () => { tone(880, .08, 'square', .05); tone(880, .08, 'square', .05, 0, .15); },
  poop:   () => tone(180, .25, 'triangle', .08, -90),
  splash: () => { for (let i = 0; i < 6; i++) tone(500 + Math.random() * 700, .06, 'sine', .04, 400, i * .07); },
  evolve: () => seq([392, 523, 659, 784, 1047, 1319, 1568], .12, 'square', .05, .2),
  die:    () => seq([392, 349, 311, 262], .28, 'triangle', .07, .4),
  coin:   () => { tone(988, .07, 'square', .04); tone(1319, .16, 'square', .04, 0, .07); },
  zzz:    () => tone(200, .5, 'sine', .04, -60),
  win:    () => seq([523, 659, 784, 659, 784, 1047], .1),
  heal:   () => seq([660, 880, 1100], .09, 'triangle', .06),
  hatch:  () => seq([300, 330, 300, 330, 523, 659, 784, 1047], .1),
  pet:    () => tone(760 + Math.random() * 200, .09, 'triangle', .05, 200),
};

/* musichetta di sottofondo (arpeggio dolce, opzionale) */
let musicTimer = null, musicStep = 0;
const CHORDS = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]];
function setMusic(on) {
  G.music = on;
  clearInterval(musicTimer); musicTimer = null;
  if (on) {
    audio();
    musicTimer = setInterval(() => {
      if (!G.sound) return;
      const ch = CHORDS[Math.floor(musicStep / 8) % 4], n = ch[[0, 1, 2, 1, 0, 2, 1, 2][musicStep % 8]];
      tone(n * 2, .35, 'triangle', .03);
      if (musicStep % 8 === 0) tone(ch[0] / 2, .9, 'sine', .04);
      musicStep++;
    }, 260);
  }
}
