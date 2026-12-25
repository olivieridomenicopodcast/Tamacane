'use strict';
/* ============================================================
   LOGICA DI GIOCO
   ============================================================ */
let A = null;              // animazione corrente { type, t0, dur }
let MODE = 'room';         // room | walk | catch | simon | cups
const EGG_NEED = 8;
const V = { x: 80, tx: 80, nextWander: 0, hatchShake: 0, food: null, ball: null, tub: false, walk: null, lastPet: 0, petCombo: 0, nextThink: 0, friend: null };
let weather = Q.get('weather') || pick(['sun', 'sun', 'cloud', 'rain']);
let evolving = false;

const hourNow = () => { if (Q.get('hour') != null) return +Q.get('hour'); const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
const isNight = () => { const h = hourNow(); return h >= 21 || h < 7; };
const ageDays = p => p.ageMin / DAY;
const now = () => performance.now();

function startAnim(type, dur, fx = []) {
  A = { type, t0: now(), dur };
  fx.forEach(([at, fn]) => setTimeout(() => { try { fn(); } catch (e) { console.error(e); } }, at));
  return A;
}
const animBusy = () => (A && now() < A.t0 + A.dur) || MODE !== 'room' || evolving;
const dogX = () => V.x, dogHeadY = () => GY - 36;

/* ---------- achievement ---------- */
function unlock(id) {
  if (G.ach[id] || !ACHS[id]) return;
  G.ach[id] = Date.now();
  toast(ACHS[id][0], `<b>${ACHS[id][1]}</b><br><small>${ACHS[id][2]}</small>`);
  SFX.win(); logEv('Medaglia: ' + ACHS[id][1]);
}
function checkAch() {
  const p = G.pet;
  if (G.coins >= 300) unlock('rich');
  if (Object.keys(G.owned).length >= 6) unlock('dresser');
  if (Object.keys(G.ownedRooms).length >= 4) unlock('decorator');
  if (!p) return;
  if (G.st.pets >= 50) unlock('pet50');
  if (G.st.cleaned >= 10) unlock('clean10');
  if (G.st.walks >= 5) unlock('walk5');
  if (Object.values(p.tricks).every(v => v >= 1)) unlock('tricks');
  if (Object.values(p.tricks).some(v => v >= 3)) unlock('trick3');
  if (p.disc >= 80) unlock('disc80');
  if (ageDays(p) >= 5) unlock('day5');
  if (p.stage >= 3) unlock('adult');
  if (p.stage >= 4) unlock('senior');
  if (p.form === 'leggenda') unlock('legend');
}
function addCoins(n, quiet) {
  if (n <= 0) return;
  G.coins += n; G.st.earned += n;
  if (!quiet) { SFX.coin(); for (let i = 0; i < Math.min(n, 6); i++) emit('coin', V.x + rnd(-14, 14), GY - 40, rnd(-20, 20), rnd(-50, -25), 1.1, { g: 60 }); }
  checkAch(); renderHUD();
}

/* ---------- umore / chiamate ---------- */
const CALL_TEXT = {
  hungry: 'Ho fame! 🍖', dirty: 'Che puzza… sono sporco! 🧼', sad: 'Mi annoio… giochiamo? 🎾', sleepy: 'Zzz… ho sonno 💤',
  sick: 'Non mi sento bene… 🤒', fake: 'Bau! (Voglio attenzioni 😏)',
};
function callAlert() { const p = G.pet; SFX.call(); say(CALL_TEXT[p.call.t], 3500); logEv('Richiamo: ' + CALL_TEXT[p.call.t]); }

function updateCalls(m) {
  const p = G.pet;
  if (p.sleeping || p.stage === 0) { p.call = null; return; }
  let need = null;
  if (p.sick) need = 'sick'; else if (p.full < 22) need = 'hungry'; else if (p.hyg < 22 || p.poops.length >= 3) need = 'dirty';
  else if (p.happy < 22) need = 'sad'; else if (p.energy < 18) need = 'sleepy';
  if (p.call && p.call.t !== 'fake' && p.call.t !== need) p.call = null;
  if (!p.call && need) { p.call = { t: need, age: 0 }; callAlert(); }
  else if (!p.call && !need && p.stage >= 2 && p.disc < 85 && Math.random() < .012 * m) { p.call = { t: 'fake', age: 0 }; callAlert(); }
  if (p.call) {
    p.call.age += m;
    if (p.call.t === 'fake') { if (p.call.age > 6) { p.call = null; p.disc = clamp(p.disc - 2); } }
    else if (p.call.age > 12) { p.mistakes++; p.health = clamp(p.health - 4); p.call.age = 0; say('Mi stai ignorando… 😢', 3000); logEv('Errore di cura!'); }
  }
}

/* ---------- avanzamento del tempo ---------- */
function advance(m, offline = false) {
  const p = G.pet; if (!p || G.dead || p.stage === 0) return;
  const mm = offline ? m * .35 : m;
  p.ageMin += mm;
  if (p.sleeping) {
    p.energy = clamp(p.energy + 2.4 * mm); p.full = clamp(p.full - .35 * mm); p.hyg = clamp(p.hyg - .08 * mm);
    if (p.energy >= 100 && !offline) wakeUp(true);
    if (p.energy >= 100 && offline) p.sleeping = false;
  } else {
    p.full = clamp(p.full - .9 * mm); p.happy = clamp(p.happy - .7 * mm);
    p.energy = clamp(p.energy - .45 * mm * (isNight() ? 1.5 : 1));
    p.hyg = clamp(p.hyg - (.3 + p.poops.length * .25) * mm);
    p.fat = clamp(p.fat - .02 * mm);
  }
  // cacca
  if (!offline && p.poopTimer > 0 && !p.sleeping) { p.poopTimer -= mm; if (p.poopTimer <= 0) doPoop(); }
  if (offline && p.poopTimer > 0 && p.poops.length < 3) { p.poopTimer = 0; p.poops.push({ x: rnd(26, 136) }); }
  // malattia
  if (!offline && !p.sick && (p.hyg < 25 || p.poops.length >= 3 || p.full < 6) && Math.random() < .05 * mm) getSick('Si è ammalato per la poca igiene.');
  // salute
  let dh = 0;
  if (p.sick) dh -= .9; if (p.full <= 0) dh -= 1.2; if (p.hyg <= 0) dh -= .5; if (p.energy <= 0) dh -= .5;
  if (!dh && p.full > 40 && p.hyg > 40 && p.happy > 30) dh = .35;
  p.health = clamp(p.health + dh * mm);
  if (offline) { p.full = Math.max(p.full, 12); p.happy = Math.max(p.happy, 12); p.energy = Math.max(p.energy, 10); p.hyg = Math.max(p.hyg, 12); p.health = Math.max(p.health, 25); }
  if (p.health <= 0 && !offline) { die(p.sick ? 'malattia' : p.full <= 0 ? 'fame' : 'trascuratezza'); return; }
  if (!offline) updateCalls(mm);
  // evoluzione e vecchiaia
  const d = ageDays(p);
  if (d >= OLD_AGE_DAYS && !offline) { die('vecchiaia'); return; }
  let ns = p.stage; while (ns < 4 && d >= STAGE_DAYS[ns + 1]) ns++;
  if (ns > p.stage) evolveTo(ns, offline);
}

function getSick(why) {
  const p = G.pet; if (p.sick) return;
  p.sick = true; p.health = clamp(p.health - 10); say('Uhm… non sto bene 🤒', 3500); SFX.bad(); logEv(why || 'Si è ammalato.');
}
function doPoop() {
  const p = G.pet; p.poops.push({ x: clamp(V.x + rnd(-30, 30), 20, 140) });
  if (!animBusy()) startAnim('poop', 1100);
  SFX.poop(); say('Ops! 💩', 2200); logEv('Ha fatto la cacca.');
  burst('fly', V.x, GY - 10, 0);
}
function decideForm(p) {
  if (p.mistakes === 0 && p.disc >= 70 && Object.values(p.tricks).every(v => v >= 1) && p.fat < 62) return 'leggenda';
  if (p.mistakes >= 6 || p.disc < 25) return 'birbante';
  if (p.fat >= 66) return 'pigrone';
  if (p.activity >= 6 && p.fat < 58) return 'atleta';
  return 'campione';
}
function evolveTo(ns, instant) {
  const p = G.pet;
  const apply = () => {
    p.stage = ns;
    if (ns === 3) { p.form = decideForm(p); }
    evolving = false; save();
    const F = FORMS[p.form];
    if (ns === 3) { say(`Sono diventato un ${F.n}! ${F.e}`, 5000); logEv(`Evoluzione: ${F.n}`); }
    else say(ns === 2 ? 'Sto crescendo! 🌱' : 'Ora sono anziano… ma sempre un cucciolo dentro. 👴', 4500);
    checkAch(); renderHUD();
  };
  if (instant) { apply(); return; }
  if (evolving) return;
  evolving = true;
  SFX.evolve(); flash(1700); startAnim('evolve', 3200);
  setTimeout(() => { confetti(V.x, GY - 40, 50); burst('star', V.x, GY - 36, 14, 50, 1.6); apply(); }, 1700);
}
function die(cause) {
  const p = G.pet, old = cause === 'vecchiaia';
  G.dead = { cause, t: Date.now(), old };
  G.grave.unshift({ name: p.name, form: p.form, days: +ageDays(p).toFixed(1), cause, gen: G.gen });
  p.sleeping = false; p.call = null; SFX.die(); logEv(`${p.name} è volato in cielo (${cause}).`);
  save(); renderHUD(); renderActions();
  setTimeout(() => openDeathModal(), 1400);
}

/* ---------- guardie ---------- */
function canAct(allowSleep) {
  const p = G.pet;
  if (!p || G.dead) return false;
  if (p.stage === 0) { say('Scalda prima l\'uovo! Toccalo 🥚', 2500); return false; }
  if (animBusy()) { return false; }
  if (p.sleeping && !allowSleep) { say('Shh… sta dormendo 💤', 1800); return false; }
  return true;
}

/* ---------- azioni ---------- */
function feed(id) {
  if (!canAct()) return;
  const p = G.pet, f = FOODS[id];
  if (id !== 'croc' && !(G.inv[id] > 0)) { toast('🛒', 'Non ne hai più! Compralo nel negozio.'); return; }
  if (p.full >= 95) { startAnim('refuse', 1500); say('Non ho fame! 🤢', 2000); SFX.bad(); return; }
  if (p.call && p.call.t === 'fake') { p.disc = clamp(p.disc - 6); p.call = null; say('Era solo un capriccio… 🙄', 2500); }
  if (id !== 'croc') G.inv[id]--;
  V.tx = 100; V.food = { id, t0: now() };
  startAnim('eat', 3000, [
    [600, () => SFX.eat()],
    [1400, () => {
      p.full = clamp(p.full + f.full); p.happy = clamp(p.happy + f.happy); p.fat = clamp(p.fat + f.fat); p.health = clamp(p.health + f.hp);
      G.st.meals++; unlock('meal');
      if (!p.poopTimer) p.poopTimer = rnd(3, 7);
      if (f.junk && Math.random() < f.junk) getSick('Troppo cibo spazzatura…');
      burst('dot', V.x + 6, GY - 22, 8, 40, .8, { col: '#d98a3a', g: 120 });
      renderHUD();
    }],
    [2300, () => { SFX.happy(); burst('heart', V.x, GY - 50, 3, 24, 1.4); if (p.full > 92) say('Che pancia piena! 😋', 2200); else say(pick(['Gnam gnam! 😋', 'Buonissimo! 🤤', 'Bau! (grazie!)', 'Ancora! …scherzo. 😋']), 2200); }],
  ]);
  setTimeout(() => { V.food = null; V.tx = 80; }, 3000);
  save();
}

function playBall() {
  if (!canAct()) return;
  const p = G.pet;
  if (p.energy < 15) { say('Sono troppo stanco… 😮‍💨', 2200); startAnim('refuse', 1200); return; }
  V.ball = { t0: now() };
  startAnim('ball', 3600, [
    [3300, () => { p.happy = clamp(p.happy + 16); p.energy = clamp(p.energy - 8); p.full = clamp(p.full - 4); p.fat = clamp(p.fat - 1.2); p.activity += .5; burst('star', V.x, GY - 48, 6, 40); say('Ancora, ancora! 🎾', 2200); renderHUD(); if (Math.random() < .35) addCoins(2); }],
  ]);
  setTimeout(() => { V.ball = null; }, 3600);
  SFX.yip(); save();
}

function cleanPoops() {
  if (!canAct(true)) return;
  const p = G.pet;
  if (!p.poops.length) { say('Qui è già tutto pulito! ✨', 2000); return; }
  const n = p.poops.length;
  p.poops.forEach(q => burst('spark', q.x, GY - 6, 4, 26, .9));
  p.poops = []; p.hyg = clamp(p.hyg + 8 * n); G.st.cleaned += n;
  SFX.ok(); if (!p.sleeping) startAnim('clean', 1000);
  say(n > 1 ? 'Ahhh, che aria pulita! 🌸' : 'Grazie! 🌸', 2000); checkAch(); renderHUD(); save();
}
function bath() {
  if (!canAct()) return;
  const p = G.pet; V.tx = 80; V.tub = true;
  startAnim('bath', 3600, [
    [200, () => SFX.splash()], [1500, () => SFX.splash()],
    [3000, () => { p.hyg = 100; p.happy = clamp(p.happy - 3); G.st.baths++; burst('drop', V.x, GY - 36, 12, 70, 1); say(pick(['Profumo di pulito! 🧼', 'Brrr… che freddo! 🥶', 'Sono un cane profumato! 🌼']), 2500); renderHUD(); }],
  ]);
  setTimeout(() => { V.tub = false; }, 3600);
  const bi = setInterval(() => { if (!V.tub) return clearInterval(bi); emit('bub', V.x + rnd(-16, 16), GY - 14, rnd(-6, 6), rnd(-24, -10), 1.5, { sc: 1 + (Math.random() < .3 ? 1 : 0) }); }, 130);
  save();
}
function medicine() {
  if (!canAct()) return;
  const p = G.pet;
  if (!p.sick) { say('Non sono malato! Meglio non esagerare 💊', 2400); return; }
  if (!(G.inv.med > 0)) { toast('🛒', 'Niente medicine! Compra una medicina nel negozio.'); return; }
  G.inv.med--; G.st.meds++;
  startAnim('med', 2600, [[1500, () => { p.sick = false; p.health = clamp(p.health + 25); p.happy = clamp(p.happy - 4); p.call = null; SFX.heal(); burst('spark', V.x, GY - 40, 12, 50, 1.2); say('Mi sento rinato! 💚', 3000); unlock('heal'); renderHUD(); }]]);
  SFX.eat(); save();
}
function scold() {
  if (!canAct()) return;
  const p = G.pet; G.st.scolds++;
  startAnim('scold', 1800); SFX.bark();
  emit('anger', V.x + 18, GY - 52, 0, -4, 1.4, { sc: 2 });
  if (p.call && p.call.t === 'fake') { p.call = null; p.disc = clamp(p.disc + 12); say('Ok ok, ho capito… 😔', 2500); }
  else { p.happy = clamp(p.happy - 10); p.disc = clamp(p.disc + 2); say('Perché mi sgridi?! 😢', 2500); }
  renderHUD(); checkAch(); save();
}
function toggleLight() {
  const p = G.pet;
  if (!p || G.dead) return;
  if (p.stage === 0) { say('Dopo la schiusa! 🥚', 1800); return; }
  if (animBusy()) return;
  if (p.sleeping) { if (p.energy < 40) { p.happy = clamp(p.happy - 6); say('Uffa… avevo ancora sonno 😾', 2500); } wakeUp(false); }
  else {
    if (p.energy >= 92 && !isNight()) { say('Non ho sonno! Ho energia da vendere ☀️', 2500); startAnim('refuse', 1200); return; }
    p.sleeping = true; p.call = null; V.tx = 36; SFX.zzz(); say('Buonanotte… 🌙', 2000); unlock('night'); logEv('Va a dormire.');
  }
  renderHUD(); save();
}
function wakeUp(natural) {
  const p = G.pet; p.sleeping = false; V.tx = 80;
  startAnim('wake', 1600); SFX.happy();
  if (natural) { say('Che dormita! 🥱 Sono carico!', 3000); logEv('Si è svegliato riposato.'); }
  renderHUD();
}

function petDog() {
  const p = G.pet, t = now();
  if (!p || G.dead || MODE !== 'room' || evolving) return;
  if (p.stage === 0) return tapEgg();
  if (t - V.lastPet < 260) return; V.lastPet = t;
  if (p.sleeping) { say('Zzz… 💤', 1200); emit('z', V.x + 10, GY - 44, 4, -10, 1.6, { sc: 2 }); return; }
  if (A && now() < A.t0 + A.dur && A.type !== 'pet' && A.type !== 'happy') return;
  A = { type: 'pet', t0: t, dur: 800 };
  p.happy = clamp(p.happy + 2.2); G.st.pets++; V.petCombo++; SFX.pet();
  burst('heart', V.x + rnd(-8, 8), GY - 46, 2, 20, 1.5);
  if (p.call && p.call.t === 'fake') { p.call = null; p.happy = clamp(p.happy + 3); say('Ahh, proprio quello che volevo! 💕', 2400); }
  else if (G.st.pets % 12 === 0) say(pick(['Ti voglio bene! 💕', 'Dietro l\'orecchio, ti prego… 😍', 'Sei il miglior umano! 🌟', 'Bau! (che significa: ti adoro)']), 2500);
  if (V.petCombo % 8 === 0) { A = { type: 'love', t0: t, dur: 1600 }; SFX.happy(); burst('heart', V.x, GY - 50, 8, 40, 1.8); }
  if (p.disc > 0 && Math.random() < .02) p.disc = clamp(p.disc - 1);
  checkAch(); renderHUD();
}
function tapEgg() {
  const p = G.pet; if (p.stage !== 0 || evolving) return;
  p.eggTaps++; SFX.tap(); V.hatchShake = now(); burst('spark', 80, 72, 3, 20, .7);
  if (p.eggTaps === 3) say('Sento qualcosa muoversi… 👀', 2500);
  if (p.eggTaps === 6) say('Sta per schiudersi!! 😮', 2500);
  if (p.eggTaps >= EGG_NEED) hatch(); else save();
}
function hatch() {
  const p = G.pet; evolving = true; SFX.hatch(); flash(1200);
  setTimeout(() => {
    p.stage = 1; p.ageMin = 0; evolving = false; p.bornAt = Date.now();
    confetti(80, 70, 50); burst('shell', 80, 80, 10, 50, 1.4, { sc: 2 });
    startAnim('happy', 2200); SFX.bark();
    say(`Bau! Sono ${p.name}! 🐶`, 4500); unlock('hatch'); logEv('È nato ' + p.name + '!');
    renderHUD(); renderActions(); save();
  }, 900);
}

/* ---------- addestramento ---------- */
function trainTrick(id) {
  if (!canAct()) return;
  const p = G.pet, lv = p.tricks[id];
  if (p.energy < 12) { say('Sono stanco… 😮‍💨', 2000); return; }
  if (lv >= 3) { say('Questo lo so già a memoria! 🎓', 2000); return; }
  const chance = clamp(.5 + p.disc / 250 - lv * .12, .25, .92);
  const ok = Math.random() < chance;
  p.energy = clamp(p.energy - 10); p.full = clamp(p.full - 4); p.disc = clamp(p.disc + (ok ? 4 : 2));
  if (ok) {
    p.tricks[id]++; G.st.tricks++;
    startAnim('tr_' + id, trickDur(id), [[trickDur(id) - 500, () => { burst('star', V.x, GY - 50, 8, 40); SFX.win(); say(`Ho imparato: ${TRICKS[id].n}! (livello ${p.tricks[id]}) ⭐`, 3000); renderHUD(); checkAch(); }]]);
    setTrickFx(id);
    addCoins(1, true);
  } else {
    startAnim('tr_fail', 1800); SFX.bad(); say(pick(['Uhm… non ci sono riuscito 😵', 'Riproviamo? 🥺', 'Ho le zampe di burro…']), 2400);
  }
  renderHUD(); save();
}
function showTrick(id) {
  if (!canAct()) return;
  const p = G.pet, lv = p.tricks[id];
  if (lv < 1) { say('Questo non lo so ancora fare! 🥺', 2000); return; }
  if (p.energy < 5) { say('Troppo stanco per esibirmi… 😮‍💨', 2000); return; }
  p.energy = clamp(p.energy - 3);
  startAnim('tr_' + id, trickDur(id), [[trickDur(id) - 300, () => { p.happy = clamp(p.happy + 6 + lv * 3); addCoins(lv); SFX.happy(); say(pick(['Tadaa! 🎉', 'Applausi! 👏', 'Sono un artista! 🎭']), 2200); renderHUD(); }]]);
  setTrickFx(id); renderHUD(); save();
}
const trickDur = id => ({ sit: 2000, paw: 2400, spin: 2400, dead: 3200, dance: 3600 }[id]);
function setTrickFx(id) {
  SFX.yip();
  if (id === 'dance') { const iv = setInterval(() => { if (!A || A.type !== 'tr_dance' || now() > A.t0 + A.dur) return clearInterval(iv); emit('note', V.x + rnd(-24, 24), GY - 50, rnd(-6, 6), -22, 1.3, { sc: 2 }); }, 220); seq([523, 659, 784, 659, 523, 784, 1047], .22, 'square', .04, .18); }
  if (id === 'spin') seq([392, 523, 659, 784], .2, 'triangle', .05);
  if (id === 'dead') { setTimeout(() => SFX.bad(), 300); setTimeout(() => SFX.happy(), 2600); }
}

/* ---------- negozio ---------- */
function buy(kind, id) {
  let cost, ok = false;
  if (kind === 'food') { cost = FOODS[id].cost; if (G.coins >= cost) { G.inv[id]++; ok = true; } }
  if (kind === 'med') { cost = 10; if (G.coins >= cost) { G.inv.med++; ok = true; } }
  if (kind === 'item') { cost = ITEMS[id].cost; if (!G.owned[id] && G.coins >= cost) { G.owned[id] = 1; ok = true; } }
  if (kind === 'room') { cost = ROOMS[id].cost; if (!G.ownedRooms[id] && G.coins >= cost) { G.ownedRooms[id] = 1; ok = true; } }
  if (!ok) { SFX.bad(); toast('🙁', 'Non hai abbastanza ossi!'); return false; }
  G.coins -= cost; SFX.coin(); checkAch(); renderHUD(); save(); return true;
}
function equip(id) { const it = ITEMS[id]; if (!G.owned[id]) return; G.equip[it.slot] = G.equip[it.slot] === id ? null : id; SFX.ok(); save(); }
function setRoom(id) { if (G.ownedRooms[id]) { G.room = id; SFX.ok(); save(); } }

/* ---------- passeggiata ---------- */
function startWalk() {
  if (!canAct()) return;
  const p = G.pet;
  if (p.energy < 25) { say('Sono troppo stanco per uscire… 😮‍💨', 2400); return; }
  if (p.sick) { say('Sono malato… niente passeggiate 🤒', 2400); return; }
  closeModal();
  MODE = 'walk'; renderActions();
  const pool = ['coin', 'coin', 'friend', 'puddle', 'butterfly', 'sock', 'stick'];
  const kinds = [...new Set(pool)].sort(() => Math.random() - .5);
  const evs = [2.4, 5.4, 8.4].map((t, i) => ({ at: t * 1000, kind: kinds[i], spawned: false }));
  V.walk = { t0: now(), dur: 12000, scroll: 0, ents: [], evs, coins: 0, happy: 22, hyg: -4, notes: [], pooped: false };
  say('Si va a spasso! 🦮', 2500); SFX.bark();
}
function updateWalk(dt) {
  const w = V.walk; if (!w) return;
  const el = now() - w.t0; w.scroll += dt * 60;
  w.evs.forEach(e => { if (!e.spawned && el >= e.at) { e.spawned = true; w.ents.push({ kind: e.kind, x: 175, done: false, dy: 0 }); } });
  if (!w.pooped && el > 6500 && G.pet.poopTimer > 0) { w.pooped = true; G.pet.poopTimer = 0; w.notes.push('Ha fatto i bisogni all\'aperto 🌳'); say('Missione compiuta! 💩', 2000); }
  w.ents.forEach(e => {
    if (!e.done) { e.x -= dt * 60; if (e.x <= 84) { e.done = true; walkEvent(e); } }
    else { e.x -= dt * 60; e.dy -= dt * 14; }
  });
  w.ents = w.ents.filter(e => e.x > -30);
  if (el >= w.dur) endWalk();
}
function walkEvent(e) {
  const w = V.walk, p = G.pet;
  switch (e.kind) {
    case 'coin': { const n = rint(3, 8); w.coins += n; w.notes.push(`Ha trovato ${n} ossi 🦴`); SFX.coin(); burst('coin', 70, 70, 5, 40, 1); say('Un tesoro! 🦴', 1800); break; }
    case 'friend': w.happy += 10; w.notes.push('Ha incontrato un amico a quattro zampe 🐕'); SFX.yip(); burst('heart', 70, 62, 5, 30, 1.4); say('Ciao amico! 🐕', 2200); break;
    case 'puddle': w.hyg -= 14; w.happy -= 4; w.notes.push('Ha pestato una pozzanghera 💦'); SFX.splash(); burst('drop', 70, 100, 8, 50, .9); say('Splash! Che schifo… 💦', 2000); break;
    case 'butterfly': w.happy += 6; w.notes.push('Ha rincorso una farfalla 🦋'); SFX.yip(); say('Una farfalla! 🦋', 2000); break;
    case 'sock': w.happy += 5; w.coins += 2; w.notes.push('Ha trovato un calzino misterioso 🧦'); say('Il tesoro dei tesori: un calzino! 🧦', 2400); SFX.ok(); break;
    case 'stick': w.happy += 6; w.notes.push('Ha riportato un bastone 🪵'); say('Bastone! Il migliore! 🪵', 2000); SFX.bark(); break;
  }
}
function endWalk() {
  const w = V.walk, p = G.pet; V.walk = null; MODE = 'room'; V.tx = 80;
  if (weather === 'rain') { w.hyg -= 8; w.notes.push('Ha preso la pioggia ☔'); }
  p.energy = clamp(p.energy - 18); p.full = clamp(p.full - 10); p.happy = clamp(p.happy + w.happy); p.hyg = clamp(p.hyg + w.hyg);
  p.fat = clamp(p.fat - 3); p.activity++; G.st.walks++;
  addCoins(w.coins + rint(2, 5), true);
  renderHUD(); renderActions(); checkAch(); save(); SFX.win();
  openModal('🦮 Passeggiata finita!', `<div class="center"><div class="big">🌳🐕🌳</div></div>
    <div class="kv"><span>Ossi guadagnati</span><span>🦴 +${w.coins}</span><span>Felicità</span><span>+${Math.max(0, w.happy)}</span><span>Energia</span><span>−18</span></div>
    <div class="sec">Cosa è successo</div>${(w.notes.length ? w.notes : ['Una bella camminata tranquilla.']).map(n => `<div class="tomb">${n}</div>`).join('')}
    <div class="center"><button class="btn" onclick="closeModal()">Che bello!</button></div>`);
}

/* ---------- ricompensa minigiochi ---------- */
function minigameReward(key, score, coins, title, extra = '') {
  const p = G.pet; G.st.games++;
  const rec = score > (G.st.best[key] || 0); if (rec) G.st.best[key] = score;
  p.happy = clamp(p.happy + 20); p.energy = clamp(p.energy - 14); p.full = clamp(p.full - 6); p.fat = clamp(p.fat - 1.5); p.activity++;
  addCoins(coins, true);
  if (key === 'catch' && score >= 40) unlock('catch100');
  if (key === 'simon' && score >= 8) unlock('simon8');
  if (key === 'cups' && score >= 6) unlock('cups6');
  renderHUD(); renderActions(); save();
  if (coins > 0) SFX.win(); else SFX.bad();
  startAnim(coins > 0 ? 'win' : 'scold', 2000);
  openModal(title, `<div class="center"><div class="big">${coins > 0 ? '🏆' : '😅'}</div><h3>Punteggio: ${score}${rec ? ' — Nuovo record! 🎉' : ''}</h3>
   <div class="kv"><span>Ossi guadagnati</span><span>🦴 +${coins}</span><span>Record</span><span>${G.st.best[key]}</span></div>${extra}
   <button class="btn" onclick="closeModal()">Ok!</button></div>`);
}

/* ---------- tick ---------- */
let lastTick = performance.now(), lastSave = 0;
function tick() {
  const t = performance.now(), dtMin = (t - lastTick) / 60000 * SPEED; lastTick = t;
  if (!G.pet) return;
  if (G.pet.stage > 0 && !G.dead) advance(Math.min(dtMin, 5));
  if (t - lastSave > 5000) { save(); lastSave = t; }
  if (G.pet.stage === 0 && !G.dead && t > V.nextThink && !modalOpen()) { say('Tocca l\'uovo per scaldarlo! 🥚', 3500); V.nextThink = t + 14000; }
  // pensieri spontanei
  if (t > V.nextThink && G.pet.stage > 0 && !G.dead && MODE === 'room' && !animBusy()) { think(); V.nextThink = t + rnd(18000, 32000); }
  renderHUD();
}
function think() {
  const p = G.pet;
  if (p.sleeping) { emit('z', V.x + 8, GY - 42, 5, -8, 2, { sc: 2 }); return; }
  if (p.call) return;
  const r = Math.random();
  if (p.energy < 35 && r < .5) say('Sbadiglio… 🥱', 2500);
  else if (p.full < 40 && r < .5) say('Mmm, il mio stomaco canta! 🎶', 2800);
  else if (p.happy > 80 && r < .3) say('Sono felicissimo! 💕', 2500);
  else if (isNight() && r < .4) say('È notte… non è ora di dormire? 🌙', 3000);
  else if (weather === 'rain' && r < .4) say('Piove… che coccole sotto la coperta! ☔', 3200);
  else say(pick(PUNS), 5200);
}
function offlineCatchUp() {
  const away = (Date.now() - G.last) / 60000;
  if (away < 2 || !G.pet || G.dead || G.pet.stage === 0) return null;
  const p = G.pet, before = { full: p.full, happy: p.happy, hyg: p.hyg, stage: p.stage };
  advance(Math.min(away, 24 * 60), true);
  return { away, before };
}
