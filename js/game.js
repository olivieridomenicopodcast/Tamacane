'use strict';
/* ============================================================
   LOGICA DI GIOCO — versione "cozy"
   - i cani vivono da soli: mangiano dalla ciotola, dormono, vagano
   - nessuna morte per incuria: se trascurati smettono solo di crescere
   - muoiono (serenamente) solo di vecchiaia → eredità roguelike
   ============================================================ */
let MODE = 'room';         // room | walk | catch | simon | cups
const V = { nextThink: 0, walk: null, lastPet: 0, petCombo: 0, ball: null, tub: null, food: null };
let weather = Q.get('weather') || pick(['sun', 'sun', 'cloud', 'rain']);
let evolving = false;
const COZY = .42;          // quanto sono lenti i bisogni rispetto al Tamagotchi classico

const hourNow = () => { if (Q.get('hour') != null) return +Q.get('hour'); const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
const isNight = () => { const h = hourNow(); return h >= 21 || h < 7; };
const ageDays = p => p.ageMin / DAY;
const now = () => performance.now();
const cur = () => G.pet;
const px = p => (p._x == null ? 80 : p._x);
const hasT = (p, t) => p.traits.includes(t);
const allPets = () => Object.entries(G.worlds).flatMap(([wid, w]) => w.pets.map(p => [wid, p, w]));
const wOfPet = p => Object.keys(G.worlds).find(k => G.worlds[k].pets.includes(p));
const isCur = p => G.pet === p;
const bowlMax = () => 8 + 4 * treeLv('ciotola');

function rt(p, i = 0) { // stato di runtime (non salvato)
  if (p._x == null) { p._x = clamp(48 + i * 32 + rnd(-6, 6), 24, 136); p._y = GY - rint(0, 5); p._tx = p._x; p._ty = p._y; p._nw = 0; }
}
function startAnim(type, dur, fx = [], p = G.pet) {
  p._an = { type, t0: now(), dur };
  fx.forEach(([at, fn]) => setTimeout(() => { try { fn(); } catch (e) { console.error(e); } }, at));
  return p._an;
}
const petBusy = p => p._an && now() < p._an.t0 + p._an.dur;
const animBusy = (p = G.pet) => !p || petBusy(p) || MODE !== 'room' || evolving;
function sayP(p, txt, ms) { if (isCur(p)) say(txt, ms); else if (MODE === 'room' && G.worlds[G.cw].pets.includes(p)) emit('heart', px(p), (p._y || GY) - 44, 0, -10, 1.2); }

/* ---------- medaglie / monete / materiali ---------- */
function unlock(id) {
  if (G.ach[id] || !ACHS[id]) return;
  G.ach[id] = Date.now();
  toast(ACHS[id][0], `<b>${ACHS[id][1]}</b><br><small>${ACHS[id][2]}</small>`);
  SFX.win(); logEv('Medaglia: ' + ACHS[id][1]);
}
function checkAch() {
  if (G.coins >= 300) unlock('rich');
  if (Object.keys(G.owned).length >= 6) unlock('dresser');
  const pets = allPets();
  if (pets.length >= 6) unlock('herd6');
  if (Object.values(G.worlds).some(w => w.pets.length >= 3)) unlock('herd3');
  if (G.st.pets >= 50) unlock('pet50'); if (G.st.cleaned >= 10) unlock('clean10'); if (G.st.walks >= 5) unlock('walk5');
  if (G.meta.wishes >= 10) unlock('wish10');
  if (G.meta.spent >= 20) unlock('tree5');
  if (WORLD_ORDER.every(k => G.worlds[k])) unlock('allw');
  pets.forEach(([, p]) => { G.meta.species[p.species] = 1; });
  const ns = Object.keys(G.meta.species).length; if (ns >= 5) unlock('zoo5'); if (ns >= 9) unlock('zoo9');
  pets.forEach(([, p]) => {
    if (Object.values(p.tricks).every(v => v >= 1)) unlock('tricks');
    if (Object.values(p.tricks).some(v => v >= 3)) unlock('trick3');
    if (p.stage >= 3) { unlock('adult'); G.meta.forms[p.form] = 1; } if (p.stage >= 4) unlock('senior'); if (p.form === 'leggenda') unlock('legend');
    if (Object.values(p.genes).some(v => v >= 5)) unlock('gene5');
    if (p.coat === 'dorato' || p.coat === 'arcobaleno') unlock('mutant');
  });
}
function addCoins(n, quiet, raw) {
  const p = G.pet;
  if (!raw) n = Math.round(n * (1 + .1 * treeLv('mani')) * wmod(G.cw, 'coin') * (p ? 1 + .08 * p.genes.charme : 1));
  if (n <= 0) return 0;
  G.coins += n; G.st.earned += n;
  if (!quiet && p) { SFX.coin(); for (let i = 0; i < Math.min(n, 6); i++) emit('coin', px(p) + rnd(-14, 14), GY - 40, rnd(-20, 20), rnd(-50, -25), 1.1, { g: 60 }); }
  checkAch(); renderHUD(); return n;
}
function addMat(id, n = 1) { G.mats[id] = (G.mats[id] || 0) + n; collect('m_' + id, n); }

/* ---------- desideri (opzionali, nessuna penalità) ---------- */
const WISH = { food: ['🍎', 'Vorrei uno spuntino!', 'bone'], play: ['🎾', 'Giochiamo un po\'?', 'star'], pet: ['🤗', 'Voglio due coccole!', 'heart'], bath: ['🛁', 'Un bagnetto, magari?', 'drop'], trick: ['🎓', 'Facciamo un trucco!', 'note'], walk: ['🦮', 'Facciamo due passi?', 'coin'] };
function genWish(p) {
  let t;
  if (p.hyg < 45) t = 'bath'; else if (p.full < 55) t = 'food'; else if (p.happy < 55) t = 'play';
  else { const pool = ['pet', 'pet', 'play', 'food', 'walk']; if (Object.values(p.tricks).some(v => v >= 1)) pool.push('trick'); t = pick(pool); }
  p.wish = { t }; if (isCur(p)) { say(WISH[t][1] + ' ' + WISH[t][0], 3500); SFX.call(); }
}
function wishDone(p, type) {
  if (!p.wish || p.wish.t !== type) return;
  p.wish = null; p.wishT = rnd(5, 9); p.wishes++; G.meta.wishes++;
  p.love = clamp(p.love + 5 * (1 + .08 * p.genes.charme)); p.happy = clamp(p.happy + 8);
  const c = addCoins(rint(3, 6), true); if (Math.random() < .3 + .05 * p.genes.mente) addMat(WORLDS[wOfPet(p) || G.cw].mat, 1);
  burst('star', px(p), (p._y || GY) - 44, 6, 36, 1.2); SFX.happy();
  sayP(p, `Desiderio esaudito! 🌠 +${c}🦴`, 2800); checkAch();
}

/* ---------- avanzamento del tempo ---------- */
function advance(p, wid, m, offline = false) {
  const w = G.worlds[wid];
  if (p.stage === 0) { p.eggMin += m; if (p.eggMin >= 9) hatch(p, true); return; }
  const mm = offline ? m * .5 : m;
  if (p.exp) { p.ageMin += mm * .5; checkLife(p, wid); return; }
  const dec = COZY * (1 - .07 * treeLv('pancia')) * (1 - .06 * p.genes.vigor);
  const gm = k => wmod(wid, k);
  if (p.sleeping) {
    p.energy = clamp(p.energy + 2.2 * mm * (hasT(p, 'dormiglione') ? 1.5 : 1)); p.full = clamp(p.full - .12 * dec * mm); p.hyg = clamp(p.hyg - .03 * mm);
    if (!offline && (p.energy >= 99 || (!isNight() && p.energy >= 82))) wake(p, true);
    if (offline) { p.sleeping = false; p.energy = Math.max(p.energy, 60); }
  } else {
    p.full = clamp(p.full - .9 * dec * mm); p.happy = clamp(p.happy - .65 * dec * mm * gm('happy') * (hasT(p, 'giocherellone') ? .7 : 1) * (p.sick ? 1.5 : 1));
    p.energy = clamp(p.energy - .6 * dec * mm * gm('energy') * (isNight() ? 1.4 : 1)); p.hyg = clamp(p.hyg - (.35 + w.poops.length * .12) * dec * mm * gm('hyg') * (hasT(p, 'pulito') ? .5 : 1));
    p.fat = clamp(p.fat - .015 * mm);
    if (!offline && !p.sleeping && (p.energy < 24 || (isNight() && p.energy < 65))) startSleep(p);
  }
  if (!offline && p.poopTimer > 0 && !p.sleeping) { p.poopTimer -= mm; if (p.poopTimer <= 0) doPoop(p, w); }
  if (!offline && !p.sick && (p.hyg < 16 || w.poops.length >= 4) && Math.random() < .02 * mm) getSick(p);
  if (p.sick) { p.sickMin += mm; p.health = clamp(p.health - .25 * mm, 30, 100); if (p.sickMin > 35) { p.sick = false; p.sickMin = 0; sayP(p, 'Mi sono rimesso da solo! 💚', 2500); } }
  else p.health = clamp(p.health + .5 * mm);
  if (offline) { p.full = Math.max(p.full, 30); p.happy = Math.max(p.happy, 30); p.hyg = Math.max(p.hyg, 30); }
  const ok = p.full > 15 && p.hyg > 10 && p.happy > 15 && !p.sick;
  p.ageMin += mm * (ok ? 1 : .25) * gm('grow') * (.85 + p.love / 330);
  p.qSum += (p.full + p.happy + p.hyg + p.energy) / 4 * mm; p.qN += mm;
  if (ok) p.love = clamp(p.love + .035 * mm * (1 + .08 * p.genes.charme) * (hasT(p, 'coccolone') ? 1.5 : 1));
  if (!offline && !p.wish && p.stage >= 1 && !p.sleeping) { p.wishT -= mm; if (p.wishT <= 0) genWish(p); }
  checkLife(p, wid);
}
function checkLife(p, wid) {
  if (!p.life) p.life = LIFE_BASE + p.genes.vigor * 1.2 + rnd(0, 2);
  const d = ageDays(p);
  if (d >= p.life) { passAway(p, wid); return; }
  let ns = p.stage; while (ns < 4 && d >= STAGE_DAYS[ns + 1]) ns++;
  if (ns > p.stage) evolveTo(p, ns);
}
function advanceWorld(wid, w, m, offline) {
  w.poops.forEach(q => { q.age = (q.age || 0) + m; });
  if (treeLv('scopa')) w.poops = w.poops.filter(q => q.age < 8);
  const adults = w.pets.filter(p => p.stage >= 3 && !p.exp && p.love >= 25);
  if (adults.length >= 2 && w.pets.length < cap(wid)) {
    w.eggTimer += m * (offline ? .5 : 1);
    if (w.eggTimer >= 24) { w.eggTimer = 0; spawnEgg(wid, adults.slice(0, 2), true); }
  } else w.eggTimer = 0;
}

function getSick(p) {
  if (p.sick) return; p.sick = true; p.sickMin = 0; p.health = clamp(p.health - 10);
  sayP(p, 'Uhm… non sto bene 🤒 (passa col riposo, o con una medicina)', 4000); logEv(p.name + ' si è ammalato.');
}
function doPoop(p, w) {
  w.poops.push({ x: clamp(px(p) + rnd(-26, 26), 20, 140), age: 0 });
  if (!animBusy(p)) startAnim('poop', 1100, [], p);
  if (isCur(p)) { SFX.poop(); say('Ops! 💩', 2000); }
}
function startSleep(p) {
  if (p.sleeping) return; p.sleeping = true; p._eat = false;
  const w = G.worlds[wOfPet(p)], i = w ? w.pets.indexOf(p) : 0; p._tx = 22 + i * 12; p._ty = GY - 1;
  if (isCur(p)) { SFX.zzz(); unlock('night'); }
}
function wake(p, natural) {
  p.sleeping = false; p._tx = rint(52, 108); p._ty = GY - rint(0, 5);
  startAnim('wake', 1600, [], p); if (isCur(p)) { SFX.happy(); if (natural) say('Che dormita! 🥱 Sono carico!', 3000); }
}

function decideForm(p) {
  const q = p.qN ? p.qSum / p.qN : 60, tr = Object.values(p.tricks).filter(v => v >= 1).length;
  if (q >= 78 && p.love >= 55 && tr >= 3 && p.fat < 62) return 'leggenda';
  if (q < 45 || (p.disc < 15 && q < 60)) return 'birbante';
  if (p.fat >= 66) return 'pigrone';
  if (p.activity >= 5 && p.fat < 58) return 'atleta';
  return 'campione';
}
function evolveTo(p, ns, instant) {
  const apply = () => {
    p.stage = ns;
    if (ns === 3) { p.form = decideForm(p); G.meta.forms[p.form] = 1; G.meta.adults++; if (p.form === 'leggenda') G.meta.legends++; logEv(`${p.name} è diventato ${FORMS[p.form].n}`); }
    evolving = false; save();
    if (isCur(p)) { const F = FORMS[p.form]; say(ns === 3 ? `Sono diventato un ${F.n}! ${F.e}` : ns === 2 ? 'Sto crescendo! 🌱' : 'Ora sono anziano… ma sempre un cucciolo dentro. 👴', 4500); }
    checkAch(); renderHUD();
  };
  const visible = isCur(p) && MODE === 'room' && !evolving && !p.sleeping;
  if (instant || !visible) { apply(); return; }
  evolving = true; SFX.evolve(); flash(1700); startAnim('evolve', 3200, [], p);
  setTimeout(() => { confetti(px(p), GY - 40, 50); burst('star', px(p), GY - 36, 14, 50, 1.6); apply(); }, 1700);
}

/* ---------- congedo e eredità ---------- */
function passAway(p, wid) {
  const w = G.worlds[wid]; if (!w || !w.pets.includes(p)) return;
  const days = ageDays(p), q = p.qN ? p.qSum / p.qN : 60;
  let ess = (1 + q / 100 * 3 + days / 6 + p.love / 50 + (p.form === 'leggenda' ? 3 : 0) + p.wishes * .12) * wmod(wid, 'ess');
  ess = Math.max(2, Math.round(ess));
  G.meta.passed++; G.meta.essence += ess; G.meta.bestDays = Math.max(G.meta.bestDays, +days.toFixed(1));
  G.memorial.unshift({ name: p.name, form: p.form, days: +days.toFixed(1), ess, world: wid, gen: p.gen, coat: p.coat }); G.memorial.length = Math.min(G.memorial.length, 30);
  w.pets.splice(w.pets.indexOf(p), 1);
  if (wid === G.cw) G.sel = clamp(G.sel, 0, Math.max(0, w.pets.length - 1));
  G.pending.push({ species: p.species, name: p.name, form: p.form, genes: Object.assign({}, p.genes), traits: p.traits.slice(), coat: p.coat, ess, days: +days.toFixed(1), world: wid, gen: p.gen, q: Math.round(q) });
  logEv(`${p.name} ha raggiunto il Ponte dell'Arcobaleno (+${ess} 💛).`); unlock('heir'); SFX.die(); save(); renderHUD(); renderActions();
}

/* ---------- uova, schiusa ---------- */
function makeGenes(parents) {
  const g = rgenes();
  GENE_KEYS.forEach(k => { g[k] = parents.length ? Math.floor(parents.reduce((s, p) => s + p.genes[k], 0) / parents.length + (parents.length > 1 && Math.random() < .5 ? 1 : 0)) : 0; });
  return g;
}
/** crea un uovo nel mondo: eredita da genitori e/o dall'erede in coda */
function spawnEgg(wid, parents = [], fromBreeding = false, name) {
  const w = G.worlds[wid]; if (!w || w.pets.length >= cap(wid)) return null;
  const genes = makeGenes(parents), traits = [];
  const species = parents.length ? pick(parents).species : WORLDS[wid].sp;
  let coat = species === 'cane' ? WORLDS[wid].coat : null, gen = 1 + Math.max(0, ...parents.map(p => p.gen));
  if (parents.length && Math.random() < .35) coat = pick(parents).coat || coat;
  parents.forEach(p => p.traits.forEach(t => { if (Math.random() < .5 && !traits.includes(t)) traits.push(t); }));
  const h = G.heir; G.heir = null;
  if (h) { GENE_KEYS.forEach(k => { genes[k] = Math.max(genes[k], h.genes[k] || 0); }); (h.traits || []).forEach(t => { if (!traits.includes(t)) traits.push(t); }); gen = Math.max(gen, (h.gen || 0) + 1); if (h.coat && Math.random() < .5) coat = h.coat; (h.bonus || []).forEach(b => { if (b.gene) genes[b.gene] = Math.min(GENE_MAX, genes[b.gene] + 1); if (b.trait && !traits.includes(b.trait)) traits.push(b.trait); }); }
  for (let i = 0; i < treeLv('memoria'); i++) { const k = pick(GENE_KEYS); genes[k] = Math.min(GENE_MAX, genes[k] + 1); }
  let mutated = false;
  if (Math.random() < .3 + .08 * treeLv('mutaz')) { const k = pick(GENE_KEYS); genes[k] = Math.min(GENE_MAX, genes[k] + 1); mutated = true; }
  if (Math.random() < .12 + .04 * treeLv('mutaz') && traits.length < 2) { const t = pick(Object.keys(TRAITS).filter(x => !traits.includes(x))); traits.push(t); mutated = true; }
  if (Math.random() < .04 + .02 * treeLv('mutaz')) { coat = pick(Object.keys(COATS)); mutated = true; }
  const p = newPet(name || pick(NAMES), { species, genes, traits, coat, gen, parents: parents.map(q => q.name) });
  p._x = 80; p._tx = 80; p._y = GY - 2; p._ty = GY - 2; p._nw = 0;
  w.pets.push(p);
  const gift = 20 * treeLv('cuore'); if (gift) G.coins += gift;
  if (fromBreeding) { unlock('breed'); toast('🥚', `<b>Un uovo nel nido!</b><br><small>${esc(p.parents.join(' & '))} hanno un nuovo cucciolo in arrivo.</small>`); SFX.happy(); }
  if (mutated) logEv('Un uovo con una mutazione!');
  checkAch(); renderHUD(); renderActions(); save();
  return p;
}
function tapEgg(p) {
  if (p.stage !== 0 || evolving) return; p.eggTaps++; SFX.tap(); p._shake = now(); burst('spark', px(p), 70, 3, 20, .7);
  if (p.eggTaps >= EGG_NEED) hatch(p); else save();
}
function hatch(p, instant) {
  if (p.stage !== 0) return; p.stage = 1; p.ageMin = 0; p.eggMin = 0; p.bornAt = Date.now();
  p.life = LIFE_BASE + p.genes.vigor * 1.2 + rnd(0, 2); G.meta.born++; unlock('hatch'); logEv('È nato ' + p.name + '!');
  if (instant && !isCur(p)) { save(); renderHUD(); return; }
  evolving = true; SFX.hatch(); flash(1200);
  setTimeout(() => {
    evolving = false; confetti(px(p), 70, 50); burst('shell', px(p), 80, 10, 50, 1.4, { sc: 2 });
    startAnim('happy', 2200, [], p); SFX.bark(); if (isCur(p)) say(`Bau! Sono ${p.name}! 🐶`, 4500);
    renderHUD(); renderActions(); save();
  }, 900);
}

/* ---------- guardie ---------- */
function canAct(allowSleep) {
  const p = G.pet;
  if (!p) return false;
  if (p.stage === 0) { say('Scalda l\'uovo toccandolo! 🥚', 2500); return false; }
  if (p.exp) { say(`${p.name} è in esplorazione! 🧭`, 2200); return false; }
  if (animBusy()) return false;
  if (p.sleeping && !allowSleep) { say('Shh… sta dormendo 💤', 1800); return false; }
  return true;
}

/* ---------- azioni ---------- */
function eatFood(p, id, auto) {
  const f = FOODS[id];
  p._food = id;
  const goloso = hasT(p, 'goloso');
  startAnim('eat', 2800, [
    [500, () => SFX.eat()],
    [1300, () => {
      p.full = clamp(p.full + f.full * (goloso ? 1.2 : 1)); p.happy = clamp(p.happy + f.happy); p.fat = clamp(p.fat + f.fat * (goloso ? 1.3 : 1)); p.health = clamp(p.health + f.hp);
      G.st.meals++; unlock('meal'); if (!p.poopTimer) p.poopTimer = rnd(4, 9);
      if (f.junk && Math.random() < f.junk) getSick(p);
      burst('dot', px(p) + 6, (p._y || GY) - 22, 8, 40, .8, { col: '#d98a3a', g: 120 }); renderHUD();
    }],
    [2100, () => { burst('heart', px(p), (p._y || GY) - 50, 3, 24, 1.4); if (isCur(p)) say(pick(['Gnam gnam! 😋', 'Buonissimo! 🤤', 'Bau! (grazie!)']), 2000); }],
  ], p);
  setTimeout(() => { p._food = null; }, 2800);
}
function feed(id) {
  if (!canAct()) return; const p = G.pet;
  if (id !== 'croc' && !(G.inv[id] > 0)) { toast('🛒', 'Non ne hai più! Compralo nel negozio.'); return; }
  if (p.full >= 95) { startAnim('refuse', 1500); say('Non ho fame! 🤢', 2000); SFX.bad(); return; }
  if (id !== 'croc') G.inv[id]--;
  eatFood(p, id, false); wishDone(p, 'food'); save();
}
function fillBowl() {
  const w = curW(); if (w.bowl >= bowlMax()) { say('La ciotola è già piena! 🥣', 2000); return; }
  w.bowl = bowlMax(); SFX.ok(); burst('dot', 122, 100, 8, 30, .8, { col: '#b5651d', g: 80 }); toast('🥣', 'Ciotola riempita!'); save();
}
function autoEat(p, w) { if (w.bowl <= 0) return; w.bowl--; eatFood(p, 'croc', true); }

function playBall() {
  if (!canAct()) return; const p = G.pet;
  if (p.energy < 15) { say('Sono troppo stanco… 😮‍💨', 2200); startAnim('refuse', 1200); return; }
  V.ball = { p, t0: now() };
  startAnim('ball', 3600, [[3300, () => { p.happy = clamp(p.happy + (hasT(p, 'giocherellone') ? 26 : 18)); p.energy = clamp(p.energy - 8); p.full = clamp(p.full - 3); p.fat = clamp(p.fat - 1.2); p.activity += .5; p.love = clamp(p.love + 1.5); burst('star', px(p), GY - 48, 6, 40); say('Ancora, ancora! 🎾', 2000); renderHUD(); if (Math.random() < .35) addCoins(2); wishDone(p, 'play'); }]]);
  setTimeout(() => { V.ball = null; }, 3600); SFX.yip(); save();
}
function cleanPoops() {
  const w = curW(), n = w.poops.length;
  if (!n) { say('Qui è già tutto pulito! ✨', 2000); return; }
  w.poops.forEach(q => burst('spark', q.x, GY - 6, 4, 26, .9));
  w.poops = []; w.pets.forEach(p => { p.hyg = clamp(p.hyg + 6 * n); }); G.st.cleaned += n;
  SFX.ok(); say(n > 1 ? 'Ahhh, che aria pulita! 🌸' : 'Grazie! 🌸', 2000); checkAch(); renderHUD(); save();
}
function bath() {
  if (!canAct()) return; const p = G.pet; p._tx = 80; p._ty = GY - 1; V.tub = p;
  startAnim('bath', 3600, [[200, () => SFX.splash()], [1500, () => SFX.splash()],
    [3000, () => { p.hyg = 100; G.st.baths++; burst('drop', px(p), GY - 36, 12, 70, 1); say(pick(['Profumo di pulito! 🧼', 'Brrr… che freddo! 🥶']), 2200); wishDone(p, 'bath'); renderHUD(); }]]);
  setTimeout(() => { V.tub = null; }, 3600);
  const bi = setInterval(() => { if (!V.tub) return clearInterval(bi); emit('bub', px(p) + rnd(-16, 16), GY - 14, rnd(-6, 6), rnd(-24, -10), 1.5, { sc: 1 + (Math.random() < .3 ? 1 : 0) }); }, 130);
  save();
}
function medicine() {
  if (!canAct()) return; const p = G.pet;
  if (!p.sick) { say('Non sono malato! Meglio non esagerare 💊', 2400); return; }
  if (!(G.inv.med > 0)) { toast('🛒', 'Niente medicine! Compra una medicina nel negozio.'); return; }
  G.inv.med--; G.st.meds++;
  startAnim('med', 2600, [[1500, () => { p.sick = false; p.sickMin = 0; p.health = clamp(p.health + 25); SFX.heal(); burst('spark', px(p), GY - 40, 12, 50, 1.2); say('Mi sento rinato! 💚', 3000); unlock('heal'); renderHUD(); }]]);
  SFX.eat(); save();
}
function toggleLight() {
  const p = G.pet; if (!p) return;
  if (p.stage === 0) { say('Dopo la schiusa! 🥚', 1800); return; }
  if (p.exp) { canAct(); return; }
  if (animBusy()) return;
  if (p.sleeping) { if (p.energy < 40) { p.happy = clamp(p.happy - 4); say('Uffa… avevo ancora sonno 😾', 2500); } wake(p, false); }
  else {
    if (p.energy >= 92 && !isNight()) { say('Non ho sonno! Ho energia da vendere ☀️', 2500); startAnim('refuse', 1200); return; }
    startSleep(p); say('Buonanotte… 🌙', 2000);
  }
  renderHUD(); save();
}
function coddleAll() {
  const w = curW(), t = Date.now();
  if (t - G.coddleAt < 120000 / SPEED) { say('Le coccole di gruppo si ricaricano… 💤 (2 min)', 2400); return; }
  const ps = w.pets.filter(p => p.stage > 0 && !p.exp); if (!ps.length) { say('Nessuno da coccolare, qui! 🥚', 2000); return; }
  G.coddleAt = t;
  ps.forEach(p => { p.love = clamp(p.love + 3); p.happy = clamp(p.happy + 12); burst('heart', px(p), (p._y || GY) - 44, 3, 24, 1.6); if (!p.sleeping) startAnim('pet', 900, [], p); });
  SFX.happy(); say('Coccole per tutti! 💕', 2500); G.st.pets += ps.length; if (G.pet) wishDone(G.pet, 'pet'); checkAch(); renderHUD(); save();
}
function petDog(p) {
  const t = now();
  if (!p || MODE !== 'room' || evolving) return;
  if (p.stage === 0) return tapEgg(p);
  if (t - V.lastPet < 260) return; V.lastPet = t;
  if (p.exp) return;
  if (p.sleeping) { say('Zzz… 💤', 1200); emit('z', px(p) + 10, GY - 44, 4, -10, 1.6, { sc: 2 }); return; }
  if (petBusy(p) && p._an.type !== 'pet' && p._an.type !== 'happy') return;
  p._an = { type: 'pet', t0: t, dur: 800 };
  p.happy = clamp(p.happy + 2.2); p.love = clamp(p.love + .6 * (hasT(p, 'coccolone') ? 1.5 : 1)); G.st.pets++; V.petCombo++; SFX.pet();
  burst('heart', px(p) + rnd(-8, 8), GY - 46, 2, 20, 1.5);
  if (G.st.pets % 12 === 0) say(pick(['Ti voglio bene! 💕', 'Dietro l\'orecchio, ti prego… 😍', 'Sei il miglior umano! 🌟', 'Bau! (che significa: ti adoro)']), 2500);
  if (V.petCombo % 8 === 0) { p._an = { type: 'love', t0: t, dur: 1600 }; SFX.happy(); burst('heart', px(p), GY - 50, 8, 40, 1.8); }
  wishDone(p, 'pet'); checkAch(); renderHUD();
}

/* ---------- addestramento ---------- */
const trickDur = id => ({ sit: 2000, paw: 2400, spin: 2400, dead: 3200, dance: 3600 }[id]);
function setTrickFx(id, p) {
  SFX.yip();
  if (id === 'dance') { const iv = setInterval(() => { if (!p._an || p._an.type !== 'tr_dance' || now() > p._an.t0 + p._an.dur) return clearInterval(iv); emit('note', px(p) + rnd(-24, 24), GY - 50, rnd(-6, 6), -22, 1.3, { sc: 2 }); }, 220); seq([523, 659, 784, 659, 523, 784, 1047], .22, 'square', .04, .18); }
  if (id === 'spin') seq([392, 523, 659, 784], .2, 'triangle', .05);
  if (id === 'dead') { setTimeout(() => SFX.bad(), 300); setTimeout(() => SFX.happy(), 2600); }
}
function trainTrick(id) {
  if (!canAct()) return; const p = G.pet, lv = p.tricks[id];
  if (p.energy < 12) { say('Sono stanco… 😮‍💨', 2000); return; }
  if (lv >= 3) { say('Questo lo so già a memoria! 🎓', 2000); return; }
  const chance = clamp((.5 + p.disc / 250 - lv * .12 + p.genes.mente * .04) * wmod(G.cw, 'learn'), .25, .95);
  const ok = Math.random() < chance;
  p.energy = clamp(p.energy - 8); p.full = clamp(p.full - 3); p.disc = clamp(p.disc + (ok ? 4 : 2));
  if (ok) {
    p.tricks[id]++; G.st.tricks++;
    startAnim('tr_' + id, trickDur(id), [[trickDur(id) - 500, () => { burst('star', px(p), GY - 50, 8, 40); SFX.win(); say(`Ho imparato: ${TRICKS[id].n}! (livello ${p.tricks[id]}) ⭐`, 3000); renderHUD(); checkAch(); }]]);
    setTrickFx(id, p); addCoins(1, true);
  } else { startAnim('tr_fail', 1800); SFX.bad(); say(pick(['Uhm… non ci sono riuscito 😵', 'Riproviamo? 🥺', 'Ho le zampe di burro…'])); }
  renderHUD(); save();
}
function showTrick(id) {
  if (!canAct()) return; const p = G.pet, lv = p.tricks[id];
  if (lv < 1) { say('Questo non lo so ancora fare! 🥺', 2000); return; }
  if (p.energy < 5) { say('Troppo stanco per esibirmi… 😮‍💨', 2000); return; }
  p.energy = clamp(p.energy - 3);
  startAnim('tr_' + id, trickDur(id), [[trickDur(id) - 300, () => { p.happy = clamp(p.happy + 6 + lv * 3); p.love = clamp(p.love + 1); addCoins(lv * (hasT(p, 'musicista') ? 2 : 1)); SFX.happy(); say(pick(['Tadaa! 🎉', 'Applausi! 👏', 'Sono un artista! 🎭']), 2000); wishDone(p, 'trick'); renderHUD(); }]]);
  setTrickFx(id, p); renderHUD(); save();
}

/* ---------- negozio ---------- */
function buy(kind, id) {
  let cost, ok = false;
  if (kind === 'food') { cost = FOODS[id].cost; if (G.coins >= cost) { G.inv[id]++; ok = true; } }
  if (kind === 'med') { cost = 10; if (G.coins >= cost) { G.inv.med++; ok = true; } }
  if (kind === 'item') { cost = ITEMS[id].cost; if (!G.owned[id] && G.coins >= cost) { G.owned[id] = 1; ok = true; } }
  if (!ok) { SFX.bad(); toast('🙁', 'Non hai abbastanza ossi!'); return false; }
  G.coins -= cost; SFX.coin(); checkAch(); renderHUD(); save(); return true;
}
function equip(id) { const it = ITEMS[id], p = G.pet; if (!G.owned[id] || !p) return; p.equip[it.slot] = p.equip[it.slot] === id ? null : id; SFX.ok(); save(); }

/* ---------- passeggiata attiva (cane selezionato) ---------- */
function startWalk() {
  if (!canAct()) return; const p = G.pet;
  if (p.energy < 25) { say('Sono troppo stanco per uscire… 😮‍💨', 2400); return; }
  if (p.sick) { say('Sono malato… niente passeggiate 🤒', 2400); return; }
  closeModal(); MODE = 'walk'; renderActions();
  const kinds = ['coin', 'friend', 'puddle', 'butterfly', 'sock', 'stick'].sort(() => Math.random() - .5);
  V.walk = { t0: now(), dur: 12000, scroll: 0, ents: [], evs: [2.4, 5.4, 8.4].map((t, i) => ({ at: t * 1000, kind: kinds[i], spawned: false })), coins: 0, happy: 18, hyg: -4, notes: [], mat: 0 };
  say('Si va a spasso! 🦮', 2500); SFX.bark();
}
function updateWalk(dt) {
  const w = V.walk; if (!w) return;
  const el = now() - w.t0; w.scroll += dt * 60;
  w.evs.forEach(e => { if (!e.spawned && el >= e.at) { e.spawned = true; w.ents.push({ kind: e.kind, x: 175, done: false, dy: 0 }); } });
  w.ents.forEach(e => { if (!e.done) { e.x -= dt * 60; if (e.x <= 84) { e.done = true; walkEvent(e); } } else { e.x -= dt * 60; e.dy -= dt * 14; } });
  w.ents = w.ents.filter(e => e.x > -30);
  if (el >= w.dur) endWalk();
}
function walkEvent(e) {
  const w = V.walk;
  switch (e.kind) {
    case 'coin': { collect('bone'); const n = rint(3, 8); w.coins += n; w.notes.push(`Ha trovato ${n} ossi 🦴`); SFX.coin(); burst('coin', 70, 70, 5, 40, 1); say('Un tesoro! 🦴', 1800); break; }
    case 'friend': collect('friend'); w.happy += 10; w.notes.push('Ha incontrato un amico a quattro zampe 🐕'); SFX.yip(); burst('heart', 70, 62, 5, 30, 1.4); say('Ciao amico! 🐕', 2200); break;
    case 'puddle': collect('puddle'); w.hyg -= 14; w.happy -= 4; w.notes.push('Ha pestato una pozzanghera 💦'); SFX.splash(); burst('drop', 70, 100, 8, 50, .9); say('Splash! 💦', 2000); break;
    case 'butterfly': collect('butterfly'); w.happy += 6; w.notes.push('Ha rincorso una farfalla 🦋'); SFX.yip(); say('Una farfalla! 🦋', 2000); break;
    case 'sock': collect('sock'); w.happy += 5; w.coins += 2; w.notes.push('Ha trovato un calzino misterioso 🧦'); say('Un calzino! Che tesoro! 🧦', 2400); SFX.ok(); break;
    case 'stick': collect('stick'); w.happy += 6; w.mat++; w.notes.push(`Ha trovato: ${MATS[WORLDS[G.cw].mat][1].toLowerCase()} ${MATS[WORLDS[G.cw].mat][0]}`); say('Che bella scoperta! 🌿', 2000); SFX.bark(); break;
  }
}
function endWalk() {
  const w = V.walk, p = G.pet; V.walk = null; MODE = 'room'; p._tx = 80;
  if (weather === 'rain') { w.hyg -= 8; w.notes.push('Ha preso la pioggia ☔'); }
  p.energy = clamp(p.energy - 14); p.full = clamp(p.full - 8); p.happy = clamp(p.happy + w.happy); p.hyg = clamp(p.hyg + w.hyg);
  p.fat = clamp(p.fat - 3); p.activity++; p.love = clamp(p.love + 2); G.st.walks++;
  w.mat += 1; addMat(WORLDS[G.cw].mat, w.mat); const got = addCoins(w.coins + rint(2, 5), true);
  wishDone(p, 'walk'); renderHUD(); renderActions(); checkAch(); save(); SFX.win();
  const M = MATS[WORLDS[G.cw].mat];
  openModal('🦮 Passeggiata finita!', `<div class="center"><div class="big">🌳🐕🌳</div></div>
    <div class="kv"><span>Ossi guadagnati</span><span>🦴 +${got}</span><span>${M[1]}</span><span>${M[0]} +${w.mat}</span><span>Felicità</span><span>+${Math.max(0, w.happy)}</span></div>
    <div class="sec">Cosa è successo</div>${(w.notes.length ? w.notes : ['Una bella camminata tranquilla.']).map(n => `<div class="tomb">${n}</div>`).join('')}
    <div class="center"><button class="btn" onclick="closeModal()">Che bello!</button></div>`);
}

/* ---------- ricompensa minigiochi ---------- */
function minigameReward(key, score, coins, title, extra = '') {
  const p = G.pet; G.st.games++;
  const rec = score > (G.st.best[key] || 0); if (rec) G.st.best[key] = score;
  p.happy = clamp(p.happy + 20); p.energy = clamp(p.energy - 12); p.full = clamp(p.full - 5); p.fat = clamp(p.fat - 1.5); p.activity++; p.love = clamp(p.love + 1.5);
  const got = addCoins(coins, true);
  if (score > 4 && Math.random() < .5) { const M = MATS[WORLDS[G.cw].mat]; addMat(WORLDS[G.cw].mat, 1); extra += `<p>${M[0]} +1 ${M[1]}</p>`; }
  if (key === 'catch' && score >= 40) unlock('catch100'); if (key === 'simon' && score >= 8) unlock('simon8'); if (key === 'cups' && score >= 6) unlock('cups6');
  wishDone(p, 'play'); renderHUD(); renderActions(); save();
  if (coins > 0) SFX.win(); else SFX.bad();
  startAnim(coins > 0 ? 'win' : 'scold', 2000);
  openModal(title, `<div class="center"><div class="big">${coins > 0 ? '🏆' : '😅'}</div><h3>Punteggio: ${score}${rec ? ' — Nuovo record! 🎉' : ''}</h3>
   <div class="kv"><span>Ossi guadagnati</span><span>🦴 +${got}</span><span>Record</span><span>${G.st.best[key]}</span></div>${extra}
   <button class="btn" onclick="closeModal()">Ok!</button></div>`);
}

/* ---------- tick ---------- */
let lastTick = performance.now(), lastSave = 0;
function tick() {
  const t = performance.now(), dtMin = Math.min((t - lastTick) / 60000 * SPEED, 5); lastTick = t;
  for (const [wid, w] of Object.entries(G.worlds)) {
    for (const p of [...w.pets]) advance(p, wid, dtMin);
    advanceWorld(wid, w, dtMin, false);
    w.pets.forEach((p, i) => autonomy(p, w, i));
  }
  checkExpeditions();
  if (t - lastSave > 5000) { save(); lastSave = t; }
  const p = G.pet;
  if (!p && t > V.nextThink && !modalOpen()) { say('Nessun cane qui… prendi un uovo dal Nido 🪺', 3500); V.nextThink = t + 20000; }
  if (p && p.stage === 0 && t > V.nextThink && !modalOpen()) { say('Tocca l\'uovo per scaldarlo! 🥚', 3500); V.nextThink = t + 16000; }
  if (p && p.stage > 0 && t > V.nextThink && MODE === 'room' && !animBusy()) { think(); V.nextThink = t + rnd(20000, 36000); }
  if (G.pending.length && !modalOpen() && MODE === 'room' && !evolving) openHeirModal(G.pending[0]);
  renderHUD();
}
function autonomy(p, w, i) {
  if (p.stage === 0 || p.exp || p.sleeping || petBusy(p) || MODE !== 'room') return;
  if (p.full < 45 && w.bowl > 0 && !p._eat) { p._eat = true; p._tx = 98 + (i % 3) * 8; p._ty = GY - 1; }
}
function think() {
  const p = G.pet; if (!p || p.exp) return;
  if (p.sleeping) { emit('z', px(p) + 8, GY - 42, 5, -8, 2, { sc: 2 }); return; }
  const r = Math.random();
  if (p.wish && r < .5) say(WISH[p.wish.t][1] + ' ' + WISH[p.wish.t][0], 3500);
  else if (p.energy < 35 && r < .5) say('Sbadiglio… 🥱', 2500);
  else if (p.full < 40 && curW().bowl === 0 && r < .6) say('La ciotola è vuota… 🥣', 3000);
  else if (p.happy > 80 && r < .3) say('Sono felicissimo! 💕', 2500);
  else if (isNight() && r < .4) say('È notte… non è ora di dormire? 🌙', 3000);
  else if (weather === 'rain' && r < .4) say('Piove… che bello starsene al calduccio! ☔', 3200);
  else say(pick(PUNS), 5200);
}
function offlineCatchUp() {
  const away = (Date.now() - G.last) / 60000;
  if (away < 2) return null;
  const m = Math.min(away, 24 * 60);
  for (const [wid, w] of Object.entries(G.worlds)) { for (const p of [...w.pets]) advance(p, wid, m, true); advanceWorld(wid, w, m, true); }
  checkExpeditions();
  return { away };
}
