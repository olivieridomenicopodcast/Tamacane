'use strict';
/* ============================================================
   CICLO PRINCIPALE, DISEGNO DELLA SCENA, INPUT, AVVIO
   ============================================================ */
const cv = $('#scr'), ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
let lastFrame = performance.now(), zzzT = 0, flyT = 0;

function update(dt, ts) {
  updateParts(dt);
  if (!G.pet) return;
  const p = G.pet;
  if (MODE === 'walk') updateWalk(dt);
  if (MODE === 'catch') updateCatch(dt);
  if (MODE === 'room' && p.stage > 0 && !G.dead) {
    const dx = V.tx - V.x; V.moving = Math.abs(dx) > 1.2;
    V.x += Math.sign(dx) * Math.min(Math.abs(dx), 34 * dt);
    if (!animBusy() && !p.sleeping && ts > V.nextWander) { V.tx = rint(52, 108); V.nextWander = ts + rnd(3500, 8500); }
    if (p.sleeping) { zzzT -= dt; if (zzzT <= 0) { zzzT = 1.8; emit('z', V.x + 12, GY - 44, 5, -9, 2.2, { sc: 2 }); } }
    if (p.poops.length >= 2) { flyT -= dt; if (flyT <= 0) { flyT = .5; const q = pick(p.poops); emit('dot', q.x + rnd(-3, 3), GY - 14, rnd(-2, 2), -14, 1, { col: '#8bc34a', sc: 1 }); } }
  }
}

function drawDogAt(c, x, y, t, tsNow, extra = {}) {
  const { o, tf } = getPose(tsNow, t);
  Object.assign(o, extra);
  const moving = MODE === 'room' && V.moving && !G.pet.sleeping;
  if (moving) o.hop = Math.max(o.hop || 0, Math.abs(Math.sin(t * 11)) * 3);
  drawDog(SC, o);
  const hop = o.hop || 0;
  E(c, x + (tf.dx || 0), y + 1, 14 - hop * .5, 3, 'rgba(0,0,0,.25)');
  blit(c, SPR, x + (tf.dx || 0), y + 2, tf);
}

function draw(ts) {
  const c = ctx, t = ts / 1000, hr = hourNow();
  c.clearRect(0, 0, W, H);
  if (!G.pet) { drawRoomBG(c, t, G.room, hr, weather); drawBed(c, 34, 104); return; }
  const p = G.pet;

  if (MODE === 'walk' && V.walk) {
    const w = V.walk; drawOutdoor(c, w.scroll, t, hr, weather);
    w.ents.forEach(e => {
      const y = 100 + e.dy, a = e.done ? clamp(1 + e.dy / 30, 0, 1) : 1; c.globalAlpha = a;
      if (e.kind === 'coin') { drawFood(c, 'bone', e.x, y + Math.sin(t * 6) * 2); }
      else if (e.kind === 'puddle') { E(c, e.x, 106, 11, 3, '#6aa8e8'); E(c, e.x - 2, 105, 5, 1, '#a8d4ff'); }
      else if (e.kind === 'butterfly') { const fl = Math.sin(t * 20) > 0 ? 3 : 1; E(c, e.x - 2, 70 + Math.sin(t * 3) * 6 + e.dy, fl, 3, '#ff7aa8'); E(c, e.x + 2, 70 + Math.sin(t * 3) * 6 + e.dy, fl, 3, '#ff7aa8'); R(c, e.x, 69 + Math.sin(t * 3) * 6 + e.dy, 1, 4, OUT); }
      else if (e.kind === 'sock') bmp(c, 'sock', e.x - 6, y - 12, 2);
      else if (e.kind === 'stick') { R(c, e.x - 8, y - 4, 16, 3, '#8a5a2b'); R(c, e.x - 3, y - 7, 2, 4, '#8a5a2b'); R(c, e.x + 4, y - 6, 2, 3, '#8a5a2b'); }
      else if (e.kind === 'friend') {
        const o2 = { t, stage: 2, form: 'birbante', fat: 40, mood: 'happy', equip: {}, eye: 'open', mouth: 'smile', tailSp: 12, tailAmp: 1, hop: Math.abs(Math.sin(t * 9)) * 3, tongue: 1 };
        drawDog(SC2, o2); E(c, e.x, GY + 1, 13, 3, 'rgba(0,0,0,.25)'); blit(c, SPR2, e.x, GY + 2, { flip: -1 });
      }
      c.globalAlpha = 1;
    });
    drawDogAt(c, 56, GY, t, ts, { hop: Math.abs(Math.sin(t * 10)) * 4, tailSp: 14, tailAmp: 1, eye: 'happy', tongue: 1 });
    drawParts(c); tintDay(c, hr);
    const pr = clamp((now() - w.t0) / w.dur, 0, 1); R(c, 20, 114, 120, 3, '#0006'); R(c, 20, 114, 120 * pr, 3, '#ffe14d');
    return;
  }
  if (MODE === 'catch') {
    drawOutdoor(c, 0, t, hr, weather); drawCatch(c, t, ts); drawParts(c); tintDay(c, hr); return;
  }

  /* ---- stanza ---- */
  drawRoomBG(c, t, G.room, hr, weather);
  drawBed(c, 34, 104);
  const eating = A && A.type === 'eat' && ts_now() < A.t0 + A.dur;
  drawBowl(c, 122, 107, 1);
  p.poops.forEach((q, i) => {
    bmp(c, 'poop', q.x - 4, 104 - (q.x * 7 % 6), 1);
    if (p.poops.length >= 2) { const fx = q.x + Math.cos(t * 3 + i) * 6, fy = 96 + Math.sin(t * 4 + i) * 3 - (q.x * 7 % 6); bmp(c, 'fly', fx - 1, fy, 1); }
  });

  if (G.dead) {
    drawGrave(c, t, p.name);
    const rise = (t * 6) % 70;
    c.globalAlpha = .85; drawDogAt(c, 100, 92 - Math.min(40, rise * .4) + Math.sin(t * 2) * 2, t, ts, { angel: true, hop: 0 }); c.globalAlpha = 1;
    drawParts(c); return;
  }
  if (p.stage === 0) {
    const sh = V.hatchShake && ts_now() - V.hatchShake < 300;
    drawEgg(c, 80, 88, p.eggTaps, EGG_NEED, t, p.eggHue, sh);
    drawParts(c);
    if (hr >= 21 || hr < 6) { c.fillStyle = 'rgba(10,10,60,.25)'; c.fillRect(0, 0, W, H); }
    return;
  }

  const tubOn = V.tub;
  if (tubOn) { EO(c, V.x, GY - 1, 25, 8, '#8fd4ff'); E(c, V.x, GY - 2, 21, 5, '#cfeeff'); }
  if (V.food && A && A.type === 'eat') {
    const k = (ts_now() - A.t0) / A.dur;
    if (k < .82) { const fy = k < .18 ? lerp(30, 100, k / .18) : 100; drawFood(c, V.food.id, 122, fy); }
  }
  drawDogAt(c, V.x, GY, t, ts);
  if (tubOn) {
    EO(c, V.x, GY + 4, 25, 6, '#8fd4ff'); R(c, V.x - 26, GY - 5, 52, 9, '#8fd4ff'); E(c, V.x, GY + 4, 24, 5, '#8fd4ff'); R(c, V.x - 22, GY - 4, 44, 2, '#e6f7ff');
    E(c, V.x, GY - 6, 23, 3, '#cfeeff'); for (let i = 0; i < 5; i++) E(c, V.x - 18 + i * 9, GY - 8 + (i % 2), 3, 2, '#fff');
  }
  if (V.ball && A && A.type === 'ball') {
    const ts2 = (ts_now() - A.t0) / 1000, bx = V.x + Math.sin(ts2 * 5) * 46, by = GY - 6 - Math.abs(Math.cos(ts2 * 5)) * 30;
    EO(c, bx, by, 3, 3, '#ff5d73'); R(c, bx - 1, by - 1, 1, 1, '#fff'); E(c, bx, GY + 2, 3, 1, 'rgba(0,0,0,.25)');
  }
  if (p.call && !p.sleeping) { // punto esclamativo
    const by = GY - 62 + Math.sin(t * 8) * 2, bx = V.x + 24;
    EO(c, bx, by, 5, 5, '#ff4d5e'); R(c, bx - 1, by - 3, 2, 4, '#fff'); R(c, bx - 1, by + 2, 2, 1, '#fff');
  }
  drawParts(c);
  if (p.sleeping) { c.fillStyle = 'rgba(6,8,44,.52)'; c.fillRect(0, 0, W, H); const g = c.createRadialGradient(34, 100, 2, 34, 100, 40); }
  else if (hr >= 21 || hr < 6) { c.fillStyle = 'rgba(14,16,70,.18)'; c.fillRect(0, 0, W, H); }
  else if (hr >= 18 && hr < 21) { c.fillStyle = 'rgba(255,130,60,.08)'; c.fillRect(0, 0, W, H); }
}
const ts_now = () => performance.now();

function frame(ts) {
  const dt = Math.min(.05, (ts - lastFrame) / 1000); lastFrame = ts;
  try { update(dt, ts); draw(ts); } catch (e) { console.error(e); }
  requestAnimationFrame(frame);
}

/* ---------- input ---------- */
function logicalPos(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
cv.addEventListener('pointerdown', e => {
  audio(); const [x, y] = logicalPos(e);
  if (MODE === 'catch' && C) { C.target = clamp(x, 14, 146); return; }
  if (MODE !== 'room' || !G.pet || G.dead) return;
  const p = G.pet;
  if (p.stage === 0) { if (Math.abs(x - 80) < 24 && y > 60 && y < 112) tapEgg(); return; }
  // tocca una cacca per raccoglierla
  const i = p.poops.findIndex(q => Math.abs(q.x - x) < 8 && y > 90 && y < 112);
  if (i >= 0 && !p.sleeping) { const q = p.poops.splice(i, 1)[0]; p.hyg = clamp(p.hyg + 8); G.st.cleaned++; burst('spark', q.x, GY - 6, 4, 26, .8); SFX.ok(); checkAch(); renderHUD(); return; }
  if (Math.abs(x - V.x) < 24 && y > GY - 60 && y < GY + 4) petDog();
});
cv.addEventListener('pointermove', e => { if (MODE === 'catch' && C && e.buttons) C.target = clamp(logicalPos(e)[0], 14, 146); if (MODE === 'catch' && C && e.pointerType === 'mouse') C.target = clamp(logicalPos(e)[0], 14, 146); });

$('#modalClose').addEventListener('click', () => closeModal());
$('#modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal') closeModal(); });
window.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
$('#btnSound').addEventListener('click', () => { G.sound = !G.sound; save(); renderHUD(); if (G.sound) SFX.ok(); });
$('#btnMusic').addEventListener('click', () => { audio(); setMusic(!G.music); save(); renderHUD(); });
$('#petName').addEventListener('click', () => { if (G.pet && !G.dead && !modalOpen()) renamePet(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else { lastTick = performance.now(); } });
window.addEventListener('beforeunload', save);
document.addEventListener('pointerdown', () => audio(), { once: true });

/* ---------- avvio ---------- */
function todayStr() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function init() {
  G = load() || freshG();
  buildStats(); renderActions();
  if (G.music) { /* serve un gesto dell'utente per l'audio: riparte al primo tocco */ const m = G.music; G.music = false; document.addEventListener('pointerdown', () => setMusic(m), { once: true }); }
  if (!G.pet) { renderHUD0(); openIntro(true); }
  else {
    const off = offlineCatchUp();
    if (G.dead) { setTimeout(() => openDeathModal(), 600); }
    renderHUD();
    const today = todayStr(); let bonus = 0;
    if (G.bonusDay !== today && !G.dead) { G.bonusDay = today; bonus = 10; G.coins += bonus; }
    if (off || bonus) {
      const lines = [];
      if (off) { const h = Math.floor(off.away / 60), m = Math.floor(off.away % 60); lines.push(`Sei stato via ${h ? h + ' h ' : ''}${m} min. ${G.pet.name} ti ha aspettato (un po' più affamato e meno felice).`); }
      if (bonus) lines.push(`🎁 Bonus giornaliero: <b>+${bonus} ossi</b>!`);
      openModal('👋 Bentornato!', `<div class="center"><div class="big">🐶</div><p>${lines.join('</p><p>')}</p><button class="btn" onclick="closeModal()">Eccomi!</button></div>`);
    }
    save();
  }
  V.nextThink = performance.now() + 8000; V.nextWander = performance.now() + 3000;
  setInterval(tick, 1000);
  requestAnimationFrame(frame);
}
function renderHUD0() { $('#petName').textContent = '—'; $('#stageChip').textContent = 'Uovo'; $('#coinChip').textContent = '🦴 ' + G.coins; }
init();
window.tama = { get G() { return G; }, advance, V, feed, evolveTo, die, unlock, say, addCoins, startWalk, startCatch, startSimon, startCups, openShop, openInfo, openAch, hatch };
