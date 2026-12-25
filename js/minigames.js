'use strict';
/* ============================================================
   MINIGIOCHI: Prendi al volo · Simon Zampa · Dov'è l'osso?
   ============================================================ */
const sleep = ms => new Promise(r => setTimeout(r, ms));
function overlayOn(html, dim) { const o = $('#overlay'); o.innerHTML = html; o.classList.add('on'); o.classList.toggle('dim', !!dim); return o; }
function overlayOff() { const o = $('#overlay'); o.classList.remove('on'); o.innerHTML = ''; }
function mgGate() {
  if (!canAct()) return false;
  if (G.pet.energy < 15) { say('Sono troppo stanco per giocare… 😮‍💨', 2400); startAnim('refuse', 1200); return false; }
  if (G.pet.sick) { say('Sto male… niente giochi 🤒', 2400); return false; }
  closeModal(); return true;
}
const exitBtn = '<button class="mini mg-exit" style="position:absolute;right:6px;top:6px;width:28px;height:28px;font-size:12px;background:#0006;z-index:6" data-exit>✕</button>';

/* ---------------- PRENDI AL VOLO ---------------- */
let C = null;
function startCatch() {
  if (!mgGate()) return;
  MODE = 'catch'; renderActions();
  C = { x: 80, target: 80, score: 0, t: 0, dur: 30, items: [], spawn: 0, over: false, mouth: 0, dir: 0, pops: [] };
  overlayOn(`${exitBtn}<div class="mg-hud"><span id="cTime">⏱ 30</span><span id="cScore">🦴 0</span></div>
    <div class="mg-btns"><button data-d="-1">◀</button><button data-d="1">▶</button></div>`);
  $$('#overlay [data-d]').forEach(b => {
    const d = +b.dataset.d;
    b.addEventListener('pointerdown', e => { e.preventDefault(); C && (C.dir = d); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => { if (C && C.dir === d) C.dir = 0; }));
  });
  $('#overlay [data-exit]').onclick = () => endCatch(true);
  say('Prendi gli ossi, evita i peperoncini! 🌶️', 3000); SFX.yip();
}
function updateCatch(dt) {
  if (!C || C.over) return;
  C.t += dt; C.spawn -= dt;
  const keys = window._keys || {};
  const kd = (keys.ArrowLeft || keys.a ? -1 : 0) + (keys.ArrowRight || keys.d ? 1 : 0);
  const d = kd || C.dir;
  if (d) C.target = clamp(C.target + d * 150 * dt, 14, 146);
  const dx = C.target - C.x; C.x += Math.sign(dx) * Math.min(Math.abs(dx), 170 * dt);
  if (C.spawn <= 0) {
    C.spawn = Math.max(.32, .8 - C.t * .014);
    const r = Math.random(), kind = r < .55 ? 'bone' : r < .7 ? 'steak' : r < .88 ? 'pepper' : 'sock';
    C.items.push({ kind, x: rnd(12, 148), y: -6, vy: rnd(45, 60) + C.t * 1.6 });
  }
  C.mouth = Math.max(0, C.mouth - dt);
  for (let i = C.items.length - 1; i >= 0; i--) {
    const it = C.items[i]; it.y += it.vy * dt;
    if (it.y > GY - 46 && it.y < GY - 14 && Math.abs(it.x - C.x) < 14) {
      C.items.splice(i, 1); C.mouth = .25;
      const pts = it.kind === 'bone' ? 1 : it.kind === 'steak' ? 3 : it.kind === 'pepper' ? -3 : -2;
      C.score = Math.max(0, C.score + pts); collect(it.kind);
      if (pts > 0) { SFX.coin(); burst('star', it.x, it.y, 3, 24, .7); } else { SFX.bad(); burst('anger', it.x, it.y - 6, 1, 6, .7, { sc: 2 }); }
      emit('dot', it.x, it.y - 8, 0, -30, .7, { col: pts > 0 ? '#ffe14d' : '#ff6b6b', sc: 2 });
    } else if (it.y > GY + 6) C.items.splice(i, 1);
  }
  const ts = $('#cTime'), sc = $('#cScore');
  if (ts) ts.textContent = '⏱ ' + Math.max(0, Math.ceil(C.dur - C.t)); if (sc) sc.textContent = '🦴 ' + C.score;
  if (C.t >= C.dur) endCatch(false);
}
function endCatch(quit) {
  if (!C || C.over) return; C.over = true; const sc = C.score; C = null;
  overlayOff(); MODE = 'room'; G.pet._tx = 80;
  minigameReward('catch', sc, quit ? Math.floor(sc / 4) : Math.floor(sc / 2) + (sc > 5 ? 1 : 0), '🏀 Prendi al volo');
}
function drawCatch(c, t, now) {
  if (!C) return;
  C.items.forEach(it => {
    if (it.kind === 'bone') drawFood(c, 'bone', it.x, it.y);
    else if (it.kind === 'steak') drawFood(c, 'steak', it.x, it.y);
    else if (it.kind === 'pepper') bmp(c, 'pepper', it.x - 5, it.y - 7, 2);
    else bmp(c, 'sock', it.x - 6, it.y - 7, 2);
  });
  const o = getPose(G.pet, now, t).o;
  o.mouth = C.mouth > 0 ? 'open' : 'smile'; o.chew = 0; o.eye = C.mouth > 0 ? 'happy' : 'wide'; o.hop = Math.abs(Math.sin(t * 14)) * (C.dir || Math.abs(C.target - C.x) > 2 ? 2 : 0);
  o.tailSp = 14; o.tailAmp = 1; o.look = Math.sign(C.target - C.x);
  E(c, C.x, GY + 1, 15, 3, 'rgba(0,0,0,.25)'); drawDog(SC, o); blit(c, SPR, C.x, GY + 2, {});
}

/* ---------------- SIMON ZAMPA ---------------- */
let SM = null;
function startSimon() {
  if (!mgGate()) return;
  MODE = 'simon'; renderActions();
  SM = { seq: [], pos: 0, accept: false, alive: true, round: 0, token: Math.random() };
  const cols = ['#ff5d73', '#4dabf7', '#69db7c', '#ffd93d'];
  overlayOn(`${exitBtn}<div class="mg-hud"><span id="sRound">Round 1</span><span></span></div>
    <div class="simon">${cols.map((c, i) => `<button class="pad" data-p="${i}" style="background:${c};color:${c}">🐾</button>`).join('')}</div>
    <div class="mg-msg" id="sMsg">Guarda la sequenza…</div>`, true);
  $$('#overlay .pad').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); simonPress(+b.dataset.p); }));
  $('#overlay [data-exit]').onclick = () => endSimon(true);
  simonRound();
}
const SIMON_NOTES = [330, 262, 392, 523];
async function flashPad(i, ms = 320) {
  const b = $(`#overlay .pad[data-p="${i}"]`); if (!b) return;
  b.classList.add('lit'); tone(SIMON_NOTES[i], ms / 1000, 'triangle', .09);
  await sleep(ms); b.classList.remove('lit');
}
async function simonRound() {
  const tk = SM.token; SM.accept = false; SM.pos = 0; SM.round++; SM.seq.push(rint(0, 3));
  const rd = $('#sRound'); if (rd) rd.textContent = 'Round ' + SM.round;
  const m = $('#sMsg'); if (m) m.textContent = 'Guarda la sequenza…';
  await sleep(800);
  const sp = Math.max(170, 340 - SM.round * 14);
  for (const i of SM.seq) { if (!SM || SM.token !== tk) return; await flashPad(i, sp); await sleep(110); }
  if (!SM || SM.token !== tk) return;
  SM.accept = true; const m2 = $('#sMsg'); if (m2) m2.textContent = 'Tocca a te! 🐾';
}
async function simonPress(i) {
  if (!SM || !SM.accept) return;
  flashPad(i, 180);
  if (SM.seq[SM.pos] !== i) { SM.accept = false; SFX.bad(); const m = $('#sMsg'); if (m) m.textContent = 'Ops! Sbagliato 😵'; await sleep(900); endSimon(false); return; }
  SM.pos++;
  if (SM.pos >= SM.seq.length) { SM.accept = false; const m = $('#sMsg'); if (m) m.textContent = 'Bravo! ✨'; SFX.ok(); await sleep(450); if (SM) simonRound(); }
}
function endSimon(quit) {
  if (!SM) return; const score = Math.max(0, SM.round - 1); SM.token = 0; SM = null;
  overlayOff(); MODE = 'room';
  minigameReward('simon', score, score * 2, '🐾 Simon Zampa');
}

/* ---------------- DOV'È L'OSSO? ---------------- */
let CP = null;
const CUP_SLOTS = [8, 39, 70];
function startCups() {
  if (!mgGate()) return;
  MODE = 'cups'; renderActions();
  CP = { round: 0, score: 0, slots: [0, 1, 2], ball: 0, accept: false, token: Math.random() };
  overlayOn(`${exitBtn}<div class="mg-hud"><span id="cRound">Round 1</span><span></span></div>
    <div class="cups">${[0, 1, 2].map(i => `<div class="cup" data-c="${i}" style="left:${CUP_SLOTS[i]}%"><div class="ball">🦴</div><div class="body"></div></div>`).join('')}</div>
    <div class="mg-msg" id="cMsg">Segui l'osso con gli occhi!</div>`, true);
  $$('#overlay .cup').forEach(el => el.addEventListener('pointerdown', e => { e.preventDefault(); cupPick(+el.dataset.c); }));
  $('#overlay [data-exit]').onclick = () => endCups(true);
  cupRound();
}
const cupEl = i => $(`#overlay .cup[data-c="${i}"]`);
async function cupRound() {
  const tk = CP.token; CP.round++; CP.accept = false;
  const rd = $('#cRound'); if (rd) rd.textContent = 'Round ' + CP.round;
  const m = $('#cMsg'); if (m) m.textContent = 'Segui l\'osso con gli occhi!';
  CP.ball = rint(0, 2); $$('#overlay .cup').forEach(e => e.classList.remove('up', 'show'));
  await sleep(500); if (!CP || CP.token !== tk) return;
  const b = cupEl(CP.ball); b.classList.add('up', 'show'); SFX.yip(); await sleep(1000);
  if (!CP || CP.token !== tk) return;
  b.classList.remove('up'); await sleep(400); b.classList.remove('show');
  const swaps = 4 + CP.round * 2, ms = Math.max(170, 400 - CP.round * 35);
  $$('#overlay .cup').forEach(e => e.style.transitionDuration = ms / 1000 + 's');
  for (let s = 0; s < swaps; s++) {
    if (!CP || CP.token !== tk) return;
    const a = rint(0, 2); let bb = rint(0, 2); while (bb === a) bb = rint(0, 2);
    const ia = CP.slots.indexOf(a), ib = CP.slots.indexOf(bb);
    [CP.slots[ia], CP.slots[ib]] = [CP.slots[ib], CP.slots[ia]];
    // CP.slots[cupId] = slot index; qui usiamo mappa cup -> slot
    CP.slots = CP.slots; tone(300 + s * 25, .06, 'square', .03);
    // aggiorna posizioni: cup a e bb si scambiano
    const sa = parseFloat(cupEl(a).style.left), sb = parseFloat(cupEl(bb).style.left);
    cupEl(a).style.left = sb + '%'; cupEl(bb).style.left = sa + '%';
    await sleep(ms + 60);
  }
  if (!CP || CP.token !== tk) return;
  CP.accept = true; const m2 = $('#cMsg'); if (m2) m2.textContent = 'Dov\'è l\'osso? Tocca un bicchiere!';
}
async function cupPick(i) {
  if (!CP || !CP.accept) return; CP.accept = false;
  const el = cupEl(i); el.classList.add('up'); const win = i === CP.ball;
  if (win) { el.classList.add('show'); CP.score++; SFX.win(); const m = $('#cMsg'); if (m) m.textContent = 'Esatto! 🦴'; await sleep(1100); if (CP) cupRound(); }
  else { cupEl(CP.ball).classList.add('up', 'show'); SFX.bad(); const m = $('#cMsg'); if (m) m.textContent = 'Era sotto quell\'altro! 😅'; await sleep(1400); endCups(false); }
}
function endCups(quit) {
  if (!CP) return; const sc = CP.score; CP.token = 0; CP = null;
  overlayOff(); MODE = 'room';
  minigameReward('cups', sc, sc * 2 + (sc >= 6 ? 4 : 0), '🦴 Dov\'è l\'osso?');
}

/* tastiera */
window._keys = {};
window.addEventListener('keydown', e => { window._keys[e.key] = true; if (MODE === 'catch' && ['ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault(); });
window.addEventListener('keyup', e => { window._keys[e.key] = false; });
