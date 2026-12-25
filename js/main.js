'use strict';
/* ============================================================
   CICLO PRINCIPALE, SCENA, INPUT, AVVIO
   ============================================================ */
const cv = $('#scr'), ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
let lastFrame = performance.now();

function update(dt, ts) {
  updateParts(dt);
  if (!G || !G.worlds) return;
  if (MODE === 'walk') updateWalk(dt);
  if (MODE === 'catch') updateCatch(dt);
  if (MODE !== 'room') return;
  const w = curW();
  w.pets.forEach((p, i) => {
    rt(p, i);
    if (p.stage === 0 || p.exp) return;
    const dx = p._tx - p._x, dy = p._ty - p._y, dist = Math.hypot(dx, dy);
    p._mv = dist > 1.2;
    if (p._mv) { const s = Math.min(dist, 34 * dt); p._x += dx / dist * s; p._y += dy / dist * s; }
    if (p._eat && !p._mv && !petBusy(p)) { p._eat = false; if (w.bowl > 0 && p.full < 85) autoEat(p, w); }
    if (!petBusy(p) && !p.sleeping && !p._eat && !evolving && V.tub !== p && ts > p._nw) { p._tx = rint(28, 132); p._ty = GY - rint(0, 6); p._nw = ts + rnd(4500, 11000); }
    if (p.sleeping) { p._z = (p._z || 0) - dt; if (p._z <= 0) { p._z = 2; emit('z', p._x + 12, p._y - 44, 5, -9, 2.2, { sc: 2 }); } }
  });
  if (w.poops.length >= 2) { V.fl = (V.fl || 0) - dt; if (V.fl <= 0) { V.fl = .6; const q = pick(w.poops); emit('dot', q.x + rnd(-3, 3), GY - 14, rnd(-2, 2), -14, 1, { col: '#8bc34a', sc: 1 }); } }
}

function drawPet(c, p, x, y, t, ts, extra) {
  const { o, tf } = getPose(p, ts, t);
  if (extra) Object.assign(o, extra);
  if (MODE === 'room' && p._mv && !p.sleeping) o.hop = Math.max(o.hop || 0, Math.abs(Math.sin(t * 11 + x)) * 3);
  drawDog(SC, o);
  E(c, x + (tf.dx || 0), y + 1, 14 - (o.hop || 0) * .5, 3, 'rgba(0,0,0,.25)');
  blit(c, SPR, x + (tf.dx || 0), y + 2, tf);
}

function draw(ts) {
  const c = ctx, t = ts / 1000, hr = hourNow();
  c.clearRect(0, 0, W, H);
  if (!G || !G.worlds) return;
  const p = G.pet, w = curW();

  if (MODE === 'walk' && V.walk && p) {
    const wk = V.walk; drawOutdoor(c, wk.scroll, t, hr, weather);
    wk.ents.forEach(e => {
      const y = 100 + e.dy, a = e.done ? clamp(1 + e.dy / 30, 0, 1) : 1; c.globalAlpha = a;
      if (e.kind === 'coin') drawFood(c, 'bone', e.x, y + Math.sin(t * 6) * 2);
      else if (e.kind === 'puddle') { E(c, e.x, 106, 11, 3, '#6aa8e8'); E(c, e.x - 2, 105, 5, 1, '#a8d4ff'); }
      else if (e.kind === 'butterfly') { const fl = Math.sin(t * 20) > 0 ? 3 : 1, by = 70 + Math.sin(t * 3) * 6 + e.dy; E(c, e.x - 2, by, fl, 3, '#ff7aa8'); E(c, e.x + 2, by, fl, 3, '#ff7aa8'); R(c, e.x, by - 1, 1, 4, OUT); }
      else if (e.kind === 'sock') bmp(c, 'sock', e.x - 6, y - 12, 2);
      else if (e.kind === 'stick') { R(c, e.x - 8, y - 4, 16, 3, '#8a5a2b'); R(c, e.x - 3, y - 7, 2, 4, '#8a5a2b'); R(c, e.x + 4, y - 6, 2, 3, '#8a5a2b'); }
      else if (e.kind === 'friend') {
        const o2 = { t, stage: 2, form: 'birbante', fat: 40, mood: 'happy', equip: {}, eye: 'open', mouth: 'smile', tailSp: 12, tailAmp: 1, hop: Math.abs(Math.sin(t * 9)) * 3, tongue: 1 };
        drawDog(SC2, o2); E(c, e.x, GY + 1, 13, 3, 'rgba(0,0,0,.25)'); blit(c, SPR2, e.x, GY + 2, { flip: -1 });
      }
      c.globalAlpha = 1;
    });
    drawPet(c, p, 56, GY, t, ts, { hop: Math.abs(Math.sin(t * 10)) * 4, tailSp: 14, tailAmp: 1, eye: 'happy', tongue: 1 });
    drawParts(c); tintDay(c, hr);
    const pr = clamp((now() - wk.t0) / wk.dur, 0, 1); R(c, 20, 114, 120, 3, '#0006'); R(c, 20, 114, 120 * pr, 3, '#ffe14d');
    return;
  }
  if (MODE === 'catch') { drawOutdoor(c, 0, t, hr, weather); drawCatch(c, t, ts); drawParts(c); tintDay(c, hr); return; }

  /* ---- il mondo ---- */
  drawWorldBG(c, t, G.cw, hr, weather);
  drawBed(c, 34, 104);
  drawBowl(c, 122, 107, w.bowl / bowlMax());
  w.poops.forEach((q, i) => {
    bmp(c, 'poop', q.x - 4, 104 - (q.x * 7 % 6), 1);
    if (w.poops.length >= 2) bmp(c, 'fly', q.x + Math.cos(t * 3 + i) * 6 - 1, 96 + Math.sin(t * 4 + i) * 3 - (q.x * 7 % 6), 1);
  });
  const vis = w.pets.filter(q => !q.exp).sort((a, b) => (a._y || 0) - (b._y || 0));
  vis.forEach(q => {
    rt(q, w.pets.indexOf(q));
    if (q.stage === 0) { drawEgg(c, q._x, q._y - 20, q.eggTaps, EGG_NEED, t, q.eggHue, q._shake && ts - q._shake < 300); return; }
    const tub = V.tub === q;
    if (tub) { EO(c, q._x, q._y - 1, 25, 8, '#8fd4ff'); E(c, q._x, q._y - 2, 21, 5, '#cfeeff'); }
    if (q._food && q._an && q._an.type === 'eat') {
      const k = (ts - q._an.t0) / q._an.dur;
      if (k < .82) { const fy = k < .18 ? lerp(q._y - 70, q._y - 2, k / .18) : q._y - 2; drawFood(c, q._food, q._x + 24, fy); }
    }
    drawPet(c, q, q._x, q._y, t, ts);
    if (tub) {
      const x = q._x, y = q._y; EO(c, x, y + 4, 25, 6, '#8fd4ff'); R(c, x - 26, y - 5, 52, 9, '#8fd4ff'); E(c, x, y + 4, 24, 5, '#8fd4ff'); R(c, x - 22, y - 4, 44, 2, '#e6f7ff');
      E(c, x, y - 6, 23, 3, '#cfeeff'); for (let i = 0; i < 5; i++) E(c, x - 18 + i * 9, y - 8 + (i % 2), 3, 2, '#fff');
    }
    if (V.ball && V.ball.p === q && q._an && q._an.type === 'ball') {
      const ts2 = (ts - q._an.t0) / 1000, bx = q._x + Math.sin(ts2 * 5) * 46, by = q._y - 6 - Math.abs(Math.cos(ts2 * 5)) * 30;
      EO(c, bx, by, 3, 3, '#ff5d73'); R(c, bx - 1, by - 1, 1, 1, '#fff'); E(c, bx, q._y + 2, 3, 1, 'rgba(0,0,0,.25)');
    }
    if (q.wish && !q.sleeping) { // nuvoletta del desiderio
      const bx = q._x + 17, by = q._y - 56 + Math.sin(t * 3 + q._x) * 2;
      EO(c, bx, by, 6, 5, '#fff'); E(c, bx - 6, by + 7, 1.5, 1.5, '#fff'); bmp(c, WISH[q.wish.t][2], bx - bmpW(WISH[q.wish.t][2]) / 2, by - bmpH(WISH[q.wish.t][2]) / 2, 1);
    }
    if (w.pets.length > 1 && q === p) { const sx = q._x, sy = q._y - (q.stage === 0 ? 46 : 66) + Math.sin(t * 5) * 2; POLYO(c, [[sx - 4, sy - 5], [sx + 4, sy - 5], [sx, sy]], '#ffcf3d'); }
  });
  drawParts(c);
  const live = w.pets.filter(q => q.stage > 0 && !q.exp);
  if (live.length && live.every(q => q.sleeping)) { c.fillStyle = 'rgba(6,8,44,.5)'; c.fillRect(0, 0, W, H); }
  else if (hr >= 21 || hr < 6) { c.fillStyle = 'rgba(14,16,70,.16)'; c.fillRect(0, 0, W, H); }
  else if (hr >= 18 && hr < 21) { c.fillStyle = 'rgba(255,130,60,.08)'; c.fillRect(0, 0, W, H); }
}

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
  if (MODE !== 'room' || !G.worlds) return;
  const w = curW();
  const hits = w.pets.map((q, i) => [q, i]).filter(([q]) => !q.exp && Math.abs(x - q._x) < (q.stage === 0 ? 18 : 20) && y > q._y - (q.stage === 0 ? 46 : 58) && y < q._y + 5).sort((a, b) => b[0]._y - a[0]._y);
  if (hits.length) { const [q, i] = hits[0]; if (i !== G.sel) { selectPet(i); if (q.stage === 0) tapEgg(q); } else petDog(q); return; }
  const k = w.poops.findIndex(q => Math.abs(q.x - x) < 8 && y > 90 && y < 114);
  if (k >= 0) { const q = w.poops.splice(k, 1)[0]; w.pets.forEach(a => { a.hyg = clamp(a.hyg + 6); }); G.st.cleaned++; burst('spark', q.x, GY - 6, 4, 26, .8); SFX.ok(); checkAch(); renderHUD(); }
});
cv.addEventListener('pointermove', e => { if (MODE === 'catch' && C && (e.buttons || e.pointerType === 'mouse')) C.target = clamp(logicalPos(e)[0], 14, 146); });
$('#herd').addEventListener('click', e => { const b = e.target.closest('.hchip'); if (!b) return; const i = +b.dataset.i; if (i === G.sel) openInfo(); else selectPet(i); });
$('#worldBtn').addEventListener('click', () => { if (MODE === 'room') openMap(); });
$('#modalClose').addEventListener('click', () => closeModal());
$('#modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal') closeModal(); });
window.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
$('#btnSync').addEventListener('click', () => { audio(); openModal('☁️ Sincronizzazione', syncPanel()); });
$('#btnGuide').addEventListener('click', () => { audio(); openGuide(); });
$('#btnSound').addEventListener('click', () => { G.sound = !G.sound; save(); renderHUD(); if (G.sound) SFX.ok(); });
$('#btnMusic').addEventListener('click', () => { audio(); setMusic(!G.music); save(); renderHUD(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else { lastTick = performance.now(); } });
window.addEventListener('beforeunload', save);
document.addEventListener('pointerdown', () => audio(), { once: true });

/* ---------- avvio ---------- */
function todayStr() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function init() {
  G = load() || freshG(); G.reports = G.reports || [];
  buildStats(); renderActions();
  if (G.music) { const m = G.music; G.music = false; document.addEventListener('pointerdown', () => setMusic(m), { once: true }); }
  Object.values(G.worlds).forEach(w => w.pets.forEach((p, i) => rt(p, i)));
  if (!allPets().length && !G.meta.born && !G.pending.length) { renderHUD(); openIntro(); }
  else {
    const off = offlineCatchUp();
    if (!allPets().length && !G.pending.length) { spawnEgg(G.cw, []); }
    renderHUD();
    const today = todayStr(); let bonus = 0;
    if (G.bonusDay !== today) { G.bonusDay = today; bonus = 10; G.coins += bonus; }
    if (off || bonus) {
      const lines = [];
      if (off) { const h = Math.floor(off.away / 60), m = Math.floor(off.away % 60); lines.push(`Sei stato via ${h ? h + ' h ' : ''}${m} min. La tua mandria ha vissuto in tranquillità (e un po\' è cresciuta!).`); }
      if (bonus) lines.push(`🎁 Bonus giornaliero: <b>+${bonus} ossi</b>!`);
      openModal('👋 Bentornato!', `<div class="center"><div class="big">🐶</div><p>${lines.join('</p><p>')}</p><button class="btn" onclick="closeModal()">Eccomi!</button></div>`);
    }
    save();
  }
  V.nextThink = performance.now() + 8000;
  setInterval(tick, 1000);
  requestAnimationFrame(frame);
}
init();
window.tama = { get G() { return G; }, advance, V, feed, evolveTo, passAway, unlock, say, addCoins, startWalk, startCatch, startSimon, startCups, openShop, openInfo, openAch, openMap, openNest, openTree, spawnEgg, hatch, tick, switchWorld, sendExpedition };
