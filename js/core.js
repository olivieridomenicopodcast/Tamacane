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
const SPEED = +(Q.get('speed') || 1);        // ?speed=30 per provare l'evoluzione in fretta
const DAY = 24;                              // minuti reali per "giorno" del cane
const KEY = 'tamacane.v1';
const BUILD = 1;                             // incrementa a ogni rilascio
const STAGES = ['Uovo', 'Cucciolo', 'Giovane', 'Adulto', 'Anziano'];
const STAGE_DAYS = [0, 0, 1, 3, 8];          // giorni a cui inizia ogni stadio
const OLD_AGE_DAYS = 16;

/* ============ DATI ============ */
const FORMS = {
  base:     { n: 'Cucciolone', base: '#e8b06a', ear: '#b9763a', light: '#fff1d6', ears: 'floppy' },
  campione: { n: 'Campione',  base: '#f2b84b', ear: '#c98524', light: '#ffeec2', ears: 'floppy', e: '🏅', d: 'Educato e affettuoso: un vero campione!' },
  atleta:   { n: 'Atleta',    base: '#8fa3b8', ear: '#5d6f86', light: '#f4f8fb', ears: 'pointy', mask: 1, e: '⚡', d: 'Scattante e instancabile: corre più del Wi-Fi.' },
  birbante: { n: 'Birbante',  base: '#7a4a2c', ear: '#4a2b18', light: '#d9b48a', ears: 'one', patch: '#f0dcc0', e: '😈', d: 'Un monello matricolato. Ti vuole bene lo stesso!' },
  pigrone:  { n: 'Pigrone',   base: '#f3d9a4', ear: '#d3a967', light: '#fff7e3', ears: 'floppy', lazy: 1, e: '🛋️', d: 'Divano, croccantini, divano. Filosofia di vita.' },
  leggenda: { n: 'Leggenda',  base: '#f4eefc', ear: '#c9b6ee', light: '#ffffff', ears: 'floppy', star: 1, e: '🌟', d: 'Cura perfetta: un cane da leggenda!' },
};

const FOODS = {
  croc:  { n: 'Crocchette', e: '🥣', cost: 0,  full: 26, happy: 0,  fat: 2, hp: 0,  junk: 0,   d: 'Sempre disponibili' },
  apple: { n: 'Mela',       e: '🍎', cost: 5,  full: 16, happy: 4,  fat: 0, hp: 6,  junk: 0,   d: 'Sana e leggera' },
  bone:  { n: 'Osso',       e: '🦴', cost: 8,  full: 20, happy: 16, fat: 1, hp: 0,  junk: 0,   d: 'Un classico che rende felici' },
  steak: { n: 'Bistecca',   e: '🥩', cost: 16, full: 46, happy: 10, fat: 4, hp: 0,  junk: 0,   d: 'Pasto abbondante' },
  pizza: { n: 'Pizza',      e: '🍕', cost: 10, full: 32, happy: 22, fat: 5, hp: 0,  junk: .18, d: 'Buonissima, ma pesa sullo stomaco' },
  cake:  { n: 'Torta',      e: '🍰', cost: 12, full: 14, happy: 34, fat: 6, hp: 0,  junk: .22, d: 'Felicità zuccherosa' },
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

const ROOMS = {
  camera:     { n: 'Cameretta',     e: '🛏️', cost: 0 },
  stelle:     { n: 'Notte stellata', e: '🌌', cost: 60 },
  giungla:    { n: 'Giungla',       e: '🌴', cost: 80 },
  mattoncini: { n: 'Mattoncini',    e: '🧱', cost: 100 },
  studio:     { n: 'Studio Podcast', e: '🎙️', cost: 120 },
};

const TRICKS = {
  sit:   { n: 'Seduto',        e: '🐕' },
  paw:   { n: 'Dammi la zampa', e: '🤝' },
  spin:  { n: 'Giravolta',     e: '🌀' },
  dead:  { n: 'Fai il morto',  e: '💀' },
  dance: { n: 'Balla',         e: '💃' },
};

const ACHS = {
  hatch:   ['🥚', 'Benvenuto al mondo', 'Hai fatto schiudere l\'uovo.'],
  meal:    ['🍖', 'Primo pasto', 'Hai sfamato il tuo cane.'],
  pet50:   ['🤗', 'Coccolone', 'Coccola il cane 50 volte.'],
  clean10: ['🧹', 'Pulizie di primavera', 'Raccogli 10 cacche.'],
  walk5:   ['🦮', 'Camminatore', 'Fai 5 passeggiate.'],
  tricks:  ['🎓', 'Cane prodigio', 'Impara tutti i trucchi almeno al livello 1.'],
  trick3:  ['⭐', 'Maestro d\'addestramento', 'Porta un trucco al livello 3.'],
  catch100:['🏀', 'Portiere', 'Fai 40 punti a "Prendi al volo".'],
  simon8:  ['🧠', 'Memoria d\'elefante', 'Raggiungi il round 8 a Simon Zampa.'],
  cups6:   ['🎯', 'Occhio di falco', 'Vinci 6 round di "Dov\'è l\'osso?".'],
  rich:    ['💰', 'Paperone', 'Possiedi 300 ossi.'],
  dresser: ['🎩', 'Fashion dog', 'Possiedi 6 accessori.'],
  adult:   ['🐕‍🦺', 'Adulto!', 'Il tuo cane è diventato adulto.'],
  legend:  ['🌟', 'Leggenda', 'Ottieni la forma Leggenda.'],
  senior:  ['👴', 'Saggezza canina', 'Il tuo cane è anziano.'],
  day5:    ['📅', 'Cinque giorni insieme', 'Raggiungi il giorno 5.'],
  night:   ['🌙', 'Sogni d\'oro', 'Metti a dormire il cane.'],
  disc80:  ['🎖️', 'Cane modello', 'Raggiungi 80 di disciplina.'],
  heal:    ['💊', 'Dottor Bau', 'Cura il tuo cane dalla malattia.'],
  decorator:['🛋️','Arredatore', 'Possiedi 3 stanze.'],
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
  'Ho 4 zampe e 0 preoccupazioni. Tu quante ne hai?',
  'Sai perché amo i dadi? Sono ossi… a 20 facce! 🎲',
  'Se la vita ti dà limoni… falli rotolare e riportali!',
  'Cane che abbaia non morde. Cane che mastica, non può abbaiare.',
  'Mi sa che ho trovato il bug: era la mia coda. 🐛',
];

/* ============ STATO ============ */
let G = null;   // salvataggio globale

function freshG(legacy = 0) {
  return {
    v: 1, pet: null, dead: null, coins: 50 + legacy,
    inv: { apple: 0, bone: 0, steak: 0, pizza: 0, cake: 0, med: 1 },
    owned: {}, equip: { head: null, face: null, neck: null },
    ownedRooms: { camera: 1 }, room: 'camera',
    ach: {}, grave: [], log: [], gen: 1,
    st: { pets: 0, walks: 0, meals: 0, cleaned: 0, games: 0, tricks: 0, earned: 0, scolds: 0, baths: 0, meds: 0, best: { catch: 0, simon: 0, cups: 0 } },
    last: Date.now(), bonusDay: '', sound: true, music: false, intro: false,
  };
}

function newPet(name, gen = 1) {
  return {
    name, stage: 0, form: 'base', ageMin: 0, eggTaps: 0, eggHue: gen % 6,
    full: 70, happy: 75, energy: 85, hyg: 90, health: 100,
    disc: 20, fat: 38, poops: [], poopTimer: 0, sick: false, sleeping: false,
    call: null, mistakes: 0, activity: 0,
    tricks: { sit: 0, paw: 0, spin: 0, dead: 0, dance: 0 },
    bornAt: Date.now(),
  };
}

function save() {
  if (!G) return;
  G.last = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) { /* storage pieno/disabilitato */ }
}
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw), f = freshG();
    const g = Object.assign(f, d);
    g.st = Object.assign(f.st, d.st || {}); g.st.best = Object.assign(f.st.best, (d.st || {}).best || {});
    g.inv = Object.assign(f.inv, d.inv || {});
    g.equip = Object.assign(f.equip, d.equip || {});
    if (g.pet) g.pet.tricks = Object.assign({ sit: 0, paw: 0, spin: 0, dead: 0, dance: 0 }, g.pet.tricks || {});
    return g;
  } catch (e) { return null; }
}
function logEv(txt) { G.log.unshift({ t: Date.now(), txt }); G.log.length = Math.min(G.log.length, 30); }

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
