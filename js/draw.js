'use strict';
/* ============================================================
   GRAFICA PIXEL ART — tutto disegnato via codice (nessun asset)
   Schermo logico: 160x120, ingrandito con image-rendering: pixelated
   ============================================================ */
const OUT = '#33202c';
const W = 160, H = 120, FLOOR = 84, GY = 108;

function R(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }
function E(c, cx, cy, rx, ry, col) {
  rx = Math.max(.6, rx); ry = Math.max(.6, ry); c.fillStyle = col;
  const y0 = Math.round(cy);
  for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) {
    const k = 1 - (y * y) / (ry * ry); if (k < 0) continue;
    const w = Math.sqrt(k) * rx, x0 = Math.round(cx - w), x1 = Math.round(cx + w);
    c.fillRect(x0, y0 + y, Math.max(1, x1 - x0), 1);
  }
}
function EO(c, cx, cy, rx, ry, fill, out = OUT) { E(c, cx, cy, rx + 1, ry + 1, out); E(c, cx, cy, rx, ry, fill); }
function POLY(c, pts, col) {
  let a = 1e9, b = -1e9; pts.forEach(p => { a = Math.min(a, p[1]); b = Math.max(b, p[1]); });
  c.fillStyle = col;
  for (let y = Math.floor(a); y <= Math.ceil(b); y++) {
    const yy = y + .5, xs = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      if ((p[1] <= yy && q[1] > yy) || (q[1] <= yy && p[1] > yy)) xs.push(p[0] + (yy - p[1]) / (q[1] - p[1]) * (q[0] - p[0]));
    }
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) { const x0 = Math.round(xs[i]), x1 = Math.round(xs[i + 1]); c.fillRect(x0, y, Math.max(1, x1 - x0), 1); }
  }
}
function POLYO(c, pts, fill, out = OUT) {
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => POLY(c, pts.map(p => [p[0] + dx, p[1] + dy]), out));
  POLY(c, pts, fill);
}
function hsl2hex(h, s, l) {
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return '#' + [f(0), f(8), f(4)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}
function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mixc(a, b, t) {
  const x = hex2rgb(a), y = hex2rgb(b);
  return '#' + [0, 1, 2].map(i => Math.round(x[i] + (y[i] - x[i]) * t).toString(16).padStart(2, '0')).join('');
}

/* ---- mini font 3x5 ---- */
const GLYPH = {
  O: '111101101101111', N: '101111111101101', A: '010101111101101', I: '111010010010111', R: '110101110101101',
  '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110', '4': '101101111001001',
  '5': '111100110001110', '6': '011100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001110',
  ' ': '000000000000000',
};
function pixText(c, s, x, y, col, sc = 1) {
  c.fillStyle = col;
  [...s].forEach((ch, i) => {
    const g = GLYPH[ch]; if (!g) return;
    for (let k = 0; k < 15; k++) if (g[k] === '1') c.fillRect(x + (i * 4 + k % 3) * sc, y + Math.floor(k / 3) * sc, sc, sc);
  });
}

/* ---- bitmap sprites ---- */
const BM = {
  heart: { p: { X: '#ff4d7d', H: '#ffc2d4' }, d: ['.XX.XX.', 'XHXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'] },
  star:  { p: { X: '#ffd93d', H: '#fff6b0' }, d: ['...X...', '...X...', 'XXXHXXX', '.XXHXX.', '..XXX..', '.XX.XX.', '.X...X.'] },
  note:  { p: { X: '#b388ff' }, d: ['..XXX', '..X.X', '..X..', '..X..', 'XXX..', 'XXX..'] },
  z:     { p: { X: '#e3efff' }, d: ['XXXX', '..X.', '.X..', 'XXXX'] },
  drop:  { p: { X: '#6ec6ff', H: '#e1f5ff' }, d: ['..X..', '..X..', '.XXX.', 'XXHXX', 'XXXXX', '.XXX.'] },
  bub:   { p: { X: '#bfeaff', H: '#ffffff' }, d: ['.XXX.', 'XH..X', 'X...X', 'X...X', '.XXX.'] },
  coin:  { p: { X: '#ffcc33', H: '#fff2a8', D: '#c78a00' }, d: ['.XXX.', 'XHXDX', 'XHXDX', 'XXXDX', '.XXX.'] },
  spark: { p: { X: '#ffffff' }, d: ['..X..', '..X..', 'XXXXX', '..X..', '..X..'] },
  anger: { p: { X: '#ff3b3b' }, d: ['X..X', '.XX.', '.XX.', 'X..X'] },
  fly:   { p: { X: '#222', H: '#fff' }, d: ['H.H', '.X.'] },
  sweat: { p: { X: '#9fe0ff' }, d: ['.X.', 'XXX', 'XXX', '.X.'] },
  bone:  { p: { X: '#fff7e6', D: '#bba98c' }, d: ['XX...XX', 'XXXXXXX', 'DXXXXXD', 'XXXXXXX', 'XX...XX'].slice(0, 5) },
  pepper:{ p: { X: '#e03131', G: '#2f9e44', H: '#ff8787' }, d: ['..G..', '..G..', '.XXX.', '.XHX.', '.XXX.', '..XX.', '...X.'] },
  sock:  { p: { X: '#e8e8f4', R: '#ff5d73' }, d: ['.XXXX.', '.XRRX.', '.XXXX.', '.XXXX.', '.XXXXX', 'XXXXXX', 'XXXXX.'] },
  poop:  { p: { B: '#8a5a2b', H: '#b9824a', K: OUT }, d: ['....K....', '...KBK...', '..KBBBK..', '..KBHBK..', '.KBBBBBK.', 'KBBHBBBBK', 'KBBBBBBBK', '.KKKKKKK.'] },
  pill:  { p: { X: '#ff5d73', Y: '#ffffff' }, d: ['.XXYY.', 'XXXYYY', 'XXXYYY', '.XXYY.'] },
  shell: { p: { X: '#fff6e0', D: '#d9c6a0' }, d: ['XXX', 'XDX', '.XX'] },
};
function bmp(c, name, x, y, sc = 1, col = null) {
  const b = BM[name]; if (!b) return;
  for (let j = 0; j < b.d.length; j++) for (let i = 0; i < b.d[j].length; i++) {
    const ch = b.d[j][i]; if (ch === '.') continue;
    c.fillStyle = col && ch === 'X' ? col : b.p[ch] || '#fff';
    c.fillRect(Math.round(x + i * sc), Math.round(y + j * sc), sc, sc);
  }
}
const bmpW = n => BM[n].d[0].length, bmpH = n => BM[n].d.length;

/* ---- particelle ---- */
const PARTS = [];
function emit(kind, x, y, vx, vy, life = 1.2, o = {}) { PARTS.push(Object.assign({ kind, x, y, vx, vy, life, max: life, g: 0, sc: 1 }, o)); }
function burst(kind, x, y, n = 6, sp = 30, life = 1.2, o = {}) {
  for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2), s = rnd(sp * .3, sp); emit(kind, x, y, Math.cos(a) * s, Math.sin(a) * s - sp * .4, life * rnd(.7, 1.2), o); }
}
function confetti(x, y, n = 40) {
  const cols = ['#ff5d73', '#ffd93d', '#4dabf7', '#69db7c', '#b388ff', '#ff9a6b'];
  for (let i = 0; i < n; i++) emit('conf', x, y, rnd(-60, 60), rnd(-90, -20), rnd(1.4, 2.4), { g: 90, col: pick(cols) });
}
function updateParts(dt) {
  for (let i = PARTS.length - 1; i >= 0; i--) {
    const p = PARTS[i]; p.life -= dt; if (p.life <= 0) { PARTS.splice(i, 1); continue; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.kind === 'z' || p.kind === 'note' || p.kind === 'heart' || p.kind === 'sweat' && false) p.x += Math.sin(p.life * 6) * .25;
  }
}
function drawParts(c) {
  PARTS.forEach(p => {
    c.globalAlpha = clamp(p.life / (p.max * .4), 0, 1);
    if (p.kind === 'conf') R(c, p.x, p.y, 2, 2, p.col);
    else if (p.kind === 'dot') R(c, p.x, p.y, p.sc, p.sc, p.col || '#fff');
    else bmp(c, p.kind, p.x - bmpW(p.kind) * p.sc / 2, p.y - bmpH(p.kind) * p.sc / 2, p.sc, p.col);
  });
  c.globalAlpha = 1;
}

/* ============================================================
   IL CANE
   ============================================================ */
const SPR = document.createElement('canvas'); SPR.width = 96; SPR.height = 96;
const SC = SPR.getContext('2d');
const SPR2 = document.createElement('canvas'); SPR2.width = 96; SPR2.height = 96; // per il cane amico
const SC2 = SPR2.getContext('2d');

function drawDog(c, o) {
  c.clearRect(0, 0, 96, 96);
  const F = FORMS[o.form || 'base'], st = o.stage;
  const s = [1, .8, .93, 1.06, 1.0][st], L = v => v * s;
  const cx = 48, gy = 90 - Math.round(o.hop || 0), t = o.t || 0;
  const sp = SPECIES[o.species] || SPECIES.cane;
  let base = F.base, ear = F.ear, light = F.light;
  if (sp.pal) { base = sp.pal.base; ear = sp.pal.ear; light = sp.pal.light; }
  if (o.sick) { base = mixc(base, '#9ccc65', .38); ear = mixc(ear, '#7cb342', .3); light = mixc(light, '#dcedc8', .45); }
  if (o.coat) {
    const tint = o.coat === 'arcobaleno' ? hsl2hex((t * 70) % 360, .75, .66) : (COATS[o.coat] || o.coat);
    base = mixc(base, tint, .42); ear = mixc(ear, tint, .3); light = mixc(light, tint, .2);
  }
  if (st === 4) light = mixc(light, '#cdd3d8', .55);
  const fw = clamp(1 + ((o.fat ?? 40) - 40) / 140, .86, 1.32);
  const sad = o.mood === 'sad' || o.mood === 'sick';
  const hy = gy - L(31) + (o.headDy || 0);     // centro della testa
  const eq = o.equip || {};

  if (o.angel) { // ali
    const fl = Math.sin(t * 6) * 2;
    EO(c, cx - L(15), gy - L(24) + fl, L(7), L(11), '#fff', '#b8c7ff'); EO(c, cx + L(15), gy - L(24) + fl, L(7), L(11), '#fff', '#b8c7ff');
  }

  if (sp.dragon) { // ali da draghetto
    const fl = Math.sin(t * 5) * 2;
    [-1, 1].forEach(sd => POLYO(c, [[cx + sd * L(8), gy - L(24)], [cx + sd * L(23), gy - L(36) + fl], [cx + sd * L(20), gy - L(23) + fl * .5], [cx + sd * L(14), gy - L(18)]], '#9b72e6'));
  }

  /* coda */
  const wag = Math.sin(t * (o.tailSp || 6)) * (o.tailAmp ?? .5);
  let ang = (sad ? -25 : 50) + wag * 38, tx = cx + L(9) * fw, ty = gy - L(10);
  const tstyle = sp.tail || 'curl';
  if (tstyle === 'short') { EO(c, cx + L(10) * fw, gy - L(11) + wag * 2, L(3.2), L(3.2), light); }
  else {
    const n = { curl: 5, bushy: 4, flat: 4, thin: 7, spike: 6 }[tstyle], step = { curl: 3, bushy: 3.4, flat: 3.2, thin: 2.6, spike: 3.2 }[tstyle];
    for (let i = 0; i < n; i++) {
      const a = (ang + i * (tstyle === 'thin' ? 13 : 9)) * Math.PI / 180;
      tx += Math.cos(a) * L(step); ty -= Math.sin(a) * L(step);
      let r = { curl: 2.6 - i * .22, bushy: 3.9 - i * .15, flat: 3.6 - i * .55, thin: 1.7, spike: 2.6 - i * .3 }[tstyle], col = base;
      if (i === n - 1) col = tstyle === 'bushy' ? (sp.tip || light) : tstyle === 'curl' ? (F.star ? '#ffd35c' : light) : base;
      EO(c, tx, ty, L(r), L(r), col);
    }
    if (tstyle === 'spike') POLYO(c, [[tx - 2, ty - 1], [tx + L(7), ty - L(2)], [tx - 1, ty + 3]], '#ffd23f');
  }

  /* corpo */
  EO(c, cx, gy - L(12), L(11) * fw, L(10), base);
  E(c, cx, gy - L(10), L(6.5) * fw, L(6.2), light);
  if (F.patch) E(c, cx + L(6) * fw, gy - L(15), L(4), L(3.5), F.patch);

  /* zampe anteriori */
  EO(c, cx - L(5.6) * fw, gy - L(5), L(3.5), L(4.6), base);
  if (o.paw) {
    const w = Math.sin(t * 14) * 2;
    EO(c, cx + L(12) * fw, gy - L(17) + w, L(3.4), L(4.2), base); E(c, cx + L(12) * fw, gy - L(14.5) + w, L(2.6), L(1.8), light);
  } else EO(c, cx + L(5.6) * fw, gy - L(5), L(3.5), L(4.6), base);
  EO(c, cx - L(5.8) * fw, gy - L(2), L(4.2), L(2.4), light);
  if (!o.paw) EO(c, cx + L(5.8) * fw, gy - L(2), L(4.2), L(2.4), light); else EO(c, cx + L(5.8) * fw, gy - L(2), L(4.2), L(2.4), light);

  /* orecchie a punta (dietro la testa) */
  const earMode = sp.ears || F.ears, eH = sp.earH || 1;
  const pointy = (side) => {
    const sx = side, y0 = hy - L(1) + (o.earDy || 0) * .3;
    POLYO(c, [[cx + sx * L(13), y0], [cx + sx * L(11.5), y0 - L(17) * eH], [cx + sx * L(3.5), y0 - L(8)]], ear);
    POLY(c, [[cx + sx * L(11), y0 - L(3)], [cx + sx * L(10.4), y0 - L(11) * eH], [cx + sx * L(6.4), y0 - L(6.5)]], sp.earIn || '#f6a7b5');
  };
  if (earMode === 'pointy') { pointy(-1); pointy(1); }
  if (earMode === 'one') pointy(1);
  if (earMode === 'round') [-1, 1].forEach(sd => { EO(c, cx + sd * L(10.5), hy - L(9.5), L(4.8), L(4.8), ear); E(c, cx + sd * L(10.5), hy - L(9), L(2.6), L(2.6), sp.earIn || '#f6a7b5'); });
  if (earMode === 'long') [-1, 1].forEach(sd => { const sw = Math.round(Math.sin(t * 1.4 + sd) * 1) + (sad ? sd * 3 : 0); EO(c, cx + sd * L(6) + sw, hy - L(15) + (sad ? 6 : 0), L(3.9), L(11.5), base); E(c, cx + sd * L(6) + sw, hy - L(14) + (sad ? 6 : 0), L(2), L(8), ear); });
  if (earMode === 'tuft') [-1, 1].forEach(sd => POLYO(c, [[cx + sd * L(12.5), hy - L(6)], [cx + sd * L(11.5), hy - L(16)], [cx + sd * L(4.5), hy - L(10)]], ear));
  if (earMode === 'horn') [-1, 1].forEach(sd => { POLYO(c, [[cx + sd * L(10), hy - L(7)], [cx + sd * L(12.5), hy - L(18)], [cx + sd * L(4.5), hy - L(10)]], '#fff3b0'); POLYO(c, [[cx - L(2) + sd * L(2.5), hy - L(11)], [cx + sd * L(3), hy - L(16)], [cx + L(2) + sd * L(2.5), hy - L(11)]], '#ffd23f'); });

  /* testa */
  EO(c, cx, hy, L(14), L(12), base);
  if (F.mask) E(c, cx, hy + L(3), L(9.8), L(8.6), light);
  if (F.patch) E(c, cx + L(6.5), hy - L(2), L(5.4), L(5.4), F.patch);
  if (F.star) { // stellina sulla fronte
    R(c, cx - 1, hy - L(9), 3, 1, '#ffd35c'); R(c, cx, hy - L(10), 1, 3, '#ffd35c'); R(c, cx - 1, hy - L(8), 1, 1, '#ffd35c'); R(c, cx + 1, hy - L(8), 1, 1, '#ffd35c');
  }

  /* orecchie penzolanti */
  const dy = (o.earDy || 0) + (sad ? 3 : 0) + Math.round(Math.sin(t * 2.3) * .6);
  const floppy = side => {
    EO(c, cx + side * L(14.2), hy + L(3) + dy, L(4.6), L(9.5), ear);
    E(c, cx + side * L(13.4), hy + L(2) + dy, L(1.4), L(5.5), mixc(ear, '#ffffff', .18));
  };
  if (earMode === 'floppy' || earMode === 'one') floppy(-1);
  if (earMode === 'floppy') floppy(1);

  /* muso */
  const eyY = hy - L(2.6), eyL = cx - L(6.6), eyR = cx + L(6.6);
  if (sp.owl) {
    E(c, cx, hy + L(1), L(12.2), L(9.2), OUT); E(c, cx, hy + L(1), L(11.4), L(8.4), light);
    [eyL, eyR].forEach(x => { EO(c, x, eyY, L(5.4), L(5.6), '#ffd23f'); });
  } else {
    EO(c, cx, hy + L(5.6), L(8.2), L(5.6), light);
    if (sp.panda) [eyL, eyR].forEach(x => E(c, x, eyY + 1, L(4.3), L(5), '#23232b'));
    EO(c, cx, hy + L(2.2), L(sp.panda || sp.nose === '#ff8fa8' ? 2.4 : 3.1), L(2.1), sp.nose || '#2a1720', sp.nose || '#2a1720');
    R(c, cx - L(1.3), hy + L(1), 2, 1, '#8a7a8a');
    if (sp.dragon) { R(c, cx - L(3), hy + L(2), 1, 1, '#1d4a30'); R(c, cx + L(2), hy + L(2), 1, 1, '#1d4a30'); }
  }
  if (sp.whisk) [-1, 1].forEach(sd => { R(c, cx + sd * L(9), hy + L(3), L(6) * sd < 0 ? -L(6) : L(6), 1, mixc(light, '#000000', .35)); R(c, cx + sd * L(9), hy + L(5.5), L(6) * sd < 0 ? -L(6) : L(6), 1, mixc(light, '#000000', .35)); });

  /* collo: accessori */
  const ny = hy + L(11.5);
  const nk = eq.neck;
  if (nk === 'collar') { POLYO(c, [[cx - L(8.5), ny - 1], [cx + L(8.5), ny - 1], [cx + L(8.5), ny + L(2.6)], [cx - L(8.5), ny + L(2.6)]], '#e5484d'); EO(c, cx, ny + L(5.2), L(2), L(2), '#ffd23f'); }
  if (nk === 'bandana') { POLYO(c, [[cx - L(10), ny - 1], [cx + L(10), ny - 1], [cx, ny + L(10.5)]], '#ff6b6b'); R(c, cx - 4, ny + 2, 1, 1, '#fff'); R(c, cx + 3, ny + 2, 1, 1, '#fff'); R(c, cx, ny + 5, 1, 1, '#fff'); }
  if (nk === 'bow') { POLYO(c, [[cx, ny + 1], [cx - L(8), ny - L(3)], [cx - L(8), ny + L(5)]], '#7c5cff'); POLYO(c, [[cx, ny + 1], [cx + L(8), ny - L(3)], [cx + L(8), ny + L(5)]], '#7c5cff'); EO(c, cx, ny + 1, L(2), L(2), '#5a3fd0'); }
  if (nk === 'scarf') {
    POLYO(c, [[cx - L(10), ny - 1], [cx + L(10), ny - 1], [cx + L(10), ny + L(3.6)], [cx - L(10), ny + L(3.6)]], '#2ec4b6');
    for (let k = -2; k <= 2; k++) R(c, cx + k * 4, ny - 1, 2, L(4.6), '#ffd23f');
    POLYO(c, [[cx + L(5), ny + L(3.5)], [cx + L(10), ny + L(3.5)], [cx + L(11), ny + L(12)], [cx + L(6), ny + L(12)]], '#2ec4b6');
  }
  if (nk === 'd20') {
    R(c, cx - L(7), ny, L(14), 1, '#c9c9d6');
    const hx = cx, hyy = ny + L(8), r = L(5.2);
    POLYO(c, [0, 1, 2, 3, 4, 5].map(k => [hx + Math.cos(k * Math.PI / 3 + Math.PI / 6) * r, hyy + Math.sin(k * Math.PI / 3 + Math.PI / 6) * r]), '#7a5af8');
    POLY(c, [[hx, hyy - r * .5], [hx - r * .45, hyy + r * .3], [hx + r * .45, hyy + r * .3]], '#cbbcff');
  }

  /* accessori viso pre-occhi: occhialini tondi */
  const ey = hy - L(2.6), exL = cx - L(6.6), exR = cx + L(6.6);
  if (eq.face === 'round') { [exL, exR].forEach(x => { E(c, x, ey, L(4.9), L(4.9), '#f4c542'); E(c, x, ey, L(3.9), L(3.9), base); }); R(c, cx - 1, ey, 3, 1, '#f4c542'); }

  /* occhi */
  const lk = Math.round((o.look || 0) * 1.4);
  const eyeKind = o.eye || 'open';
  [[-1, exL], [1, exR]].forEach(([side, ex]) => {
    ex = Math.round(ex);
    const ink = '#1d1220';
    switch (eyeKind) {
      case 'open': case 'half': case 'sad': case 'wide': {
        const big = eyeKind === 'wide' ? 1.15 : 1, pup = st === 1 ? 1.12 : 1;
        E(c, ex + lk, ey, L(2.5) * big * pup, L(3.2) * big * pup, ink);
        R(c, ex + lk - 1, ey - 2, 2, 2, '#fff'); R(c, ex + lk + 1, ey + 1, 1, 1, '#ffffffcc');
        if (eyeKind === 'half') { R(c, ex - 3, ey - 5, 7, 5, base); R(c, ex - 3, ey - 1, 7, 1, OUT); }
        if (eyeKind === 'sad') {
          for (let k = 0; k < 5; k++) R(c, ex - side * (k - 3 + 0), ey - 5 - Math.floor(k / 2) + 1, 1, 1, ink);
          R(c, ex + side * 3, ey + 4 + ((t * 4) % 5 | 0), 1, 2, '#7fd4ff');
        }
        break;
      }
      case 'happy': [[-2, 1], [-1, 0], [0, -1], [1, 0], [2, 1]].forEach(([dx, dyy]) => { R(c, ex + dx, ey + dyy, 1, 2, ink); }); break;
      case 'closed': [[-2, 0], [-1, 1], [0, 1], [1, 1], [2, 0]].forEach(([dx, dyy]) => R(c, ex + dx, ey + dyy, 1, 1, ink)); break;
      case 'flat': R(c, ex - 2, ey + 1, 5, 1, ink); break;
      case 'x': for (let k = -2; k <= 2; k++) { R(c, ex + k, ey + k, 1, 1, ink); R(c, ex + k, ey - k, 1, 1, ink); } break;
      case 'love': bmp(c, 'heart', ex - 3, ey - 3, 1); break;
      case 'spiral': E(c, ex, ey, 3, 3, ink); E(c, ex, ey, 2, 2, '#fff'); E(c, ex, ey, 1, 1, ink); break;
    }
  });
  if (st === 4) { // sopracciglia canute
    R(c, exL - 3, ey - L(6), 6, 2, '#f1f1f6'); R(c, exR - 2, ey - L(6), 6, 2, '#f1f1f6');
  }
  if (o.blush) { c.globalAlpha = .55; E(c, cx - L(10.5), hy + L(3.2), L(3), L(1.8), '#ff7a9c'); E(c, cx + L(10.5), hy + L(3.2), L(3), L(1.8), '#ff7a9c'); c.globalAlpha = 1; }

  /* baffi (dopo muso) */
  if (eq.face === 'stache') {
    E(c, cx - L(3.6), hy + L(6), L(3.8), L(1.9), '#3b2418'); E(c, cx + L(3.6), hy + L(6), L(3.8), L(1.9), '#3b2418');
    R(c, cx - L(7.8), hy + L(4.8), 2, 1, '#3b2418'); R(c, cx + L(6.8), hy + L(4.8), 2, 1, '#3b2418');
  }

  /* bocca */
  const ym = hy + L(7.2), dk = '#2a1720';
  R(c, cx, hy + L(4.2), 1, L(2.4), dk);
  const mouth = o.mouth || 'smile';
  const cells = { smile: [[-3, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 1], [3, 0]], frown: [[-3, 1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [3, 1]], flat: [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0]] };
  if (cells[mouth]) cells[mouth].forEach(([dx, dyy]) => R(c, cx + dx - (dx > 0 ? 0 : 0), ym - 1 + dyy, 1, 1, dk));
  if (mouth === 'open') {
    const ch = o.chew ? 1.3 : 3; E(c, cx, ym + L(1.5), L(3.6), L(ch), '#4a1424'); E(c, cx, ym + L(1.5) + ch * .6, L(2.3), L(Math.max(.8, ch * .5)), '#ff7a95');
  }
  if (o.tongue) { EO(c, cx + 1, ym + L(2.6), L(1.8), L(2.6), '#ff7a95', dk); R(c, cx + 1, ym + L(1.8), 1, L(3), '#d9506f'); }
  if (o.sick) { R(c, cx + L(2), ym, L(9), 2, '#eee'); R(c, cx + L(2) + L(9), ym - 1, 2, 4, '#ff4d4d'); } // termometro

  if (sp.owl) POLYO(c, [[cx - L(3), hy + L(1.5)], [cx + L(3), hy + L(1.5)], [cx + L(3), hy + L(5)], [cx, hy + L(10.5)], [cx - L(3), hy + L(5)]], '#ffb02e');

  /* occhiali da sole */
  if (eq.face === 'shades') {
    R(c, exL - 5, ey - 3, 10, 6, '#14101c'); R(c, exR - 5, ey - 3, 10, 6, '#14101c'); R(c, cx - 2, ey - 2, 4, 1, '#14101c');
    R(c, exL - 4, ey - 2, 3, 1, '#6b7cff'); R(c, exR - 4, ey - 2, 3, 1, '#6b7cff');
    R(c, exL - 7, ey - 2, 2, 1, '#14101c'); R(c, exR + 5, ey - 2, 2, 1, '#14101c');
  }

  /* cappelli */
  const ty0 = hy - L(11.5);
  switch (eq.head) {
    case 'cap':
      EO(c, cx, ty0 - 1, L(10.5), L(5.6), '#e5484d'); R(c, cx - 2, ty0 - 7, 4, 1, '#ff8a8e'); R(c, cx - 1, ty0 - 9, 2, 2, '#b82e33');
      POLYO(c, [[cx + L(1), ty0 + 2], [cx + L(14), ty0 + 3], [cx + L(12), ty0 + L(6.5)], [cx + L(1), ty0 + L(5.5)]], '#b82e33'); break;
    case 'crown':
      POLYO(c, [[cx - L(8), ty0 + 3], [cx - L(8), ty0 - L(6)], [cx - L(4), ty0 - L(2)], [cx, ty0 - L(8)], [cx + L(4), ty0 - L(2)], [cx + L(8), ty0 - L(6)], [cx + L(8), ty0 + 3]], '#ffcf3d');
      R(c, cx - 1, ty0 - 2, 2, 2, '#e5484d'); R(c, cx - L(6), ty0, 2, 2, '#4dabf7'); R(c, cx + L(5), ty0, 2, 2, '#69db7c'); R(c, cx - L(7), ty0 - L(4), 1, 1, '#fff'); break;
    case 'top':
      POLYO(c, [[cx - L(6.5), ty0 + 2], [cx - L(6), ty0 - L(13)], [cx + L(6), ty0 - L(13)], [cx + L(6.5), ty0 + 2]], '#2b2b3a');
      EO(c, cx, ty0 + L(2), L(11), L(2.4), '#2b2b3a'); R(c, cx - L(6), ty0 - L(3), L(12), L(2.4), '#e5484d'); R(c, cx - L(4), ty0 - L(11), 2, L(6), '#4a4a62'); break;
    case 'chef':
      EO(c, cx - L(6), ty0 - L(5), L(5), L(5), '#fff'); EO(c, cx + L(6), ty0 - L(5), L(5), L(5), '#fff'); EO(c, cx, ty0 - L(8), L(6), L(6), '#fff');
      POLYO(c, [[cx - L(8), ty0 + 3], [cx + L(8), ty0 + 3], [cx + L(7), ty0 - L(2)], [cx - L(7), ty0 - L(2)]], '#fff'); R(c, cx - L(7), ty0, L(14), 1, '#d6dcf0'); break;
    case 'antenna': {
      R(c, cx + L(5), ty0 - L(13), 2, L(14), OUT); R(c, cx + L(5) + .5, ty0 - L(13), 1, L(14), '#aeb8c4');
      EO(c, cx + L(6), ty0 - L(14), 2, 2, '#e5484d');
      const a = .45 + .55 * Math.abs(Math.sin(t * 4)); c.globalAlpha = a;
      for (let i = 1; i <= 2; i++) { R(c, cx + L(6) + 3 + i * 3, ty0 - L(14) - 4 + i, 1, 7 - i * 2, '#7fe3ff'); R(c, cx + L(6) - 4 - i * 3, ty0 - L(14) - 4 + i, 1, 7 - i * 2, '#7fe3ff'); }
      c.globalAlpha = 1;
      EO(c, cx, ty0 + 1, L(6), L(2.4), '#3a4a62'); break; }
    case 'phones':
      for (let a = Math.PI * 1.08; a <= Math.PI * 1.92; a += .07) R(c, cx + Math.cos(a) * L(15), hy + Math.sin(a) * L(13), 2, 2, '#38455c');
      [-1, 1].forEach(sd => { EO(c, cx + sd * L(15.5), hy + L(1), L(3.2), L(5), '#38455c'); E(c, cx + sd * L(15.5), hy + L(1), L(1.6), L(3), '#e5484d'); });
      for (let k = 0; k <= 8; k++) R(c, cx - L(15.5) + k * L(.6), hy + L(6) + k * L(.6) , 1, 1, '#38455c');
      R(c, cx - L(10.5), hy + L(10.5), L(5), 1, '#38455c'); EO(c, cx - L(5), hy + L(10.8), L(1.8), L(1.8), '#1d1d2b'); break;
  }

  /* effetti di stato */
  if (o.angel) { E(c, cx, hy - L(15), L(8), L(2.4), '#ffe27a'); E(c, cx, hy - L(15), L(5.5), L(1.1), 'rgba(0,0,0,0)'); c.clearRect(cx - L(5), hy - L(15) - 0, L(10), 1); }
  if (o.sweat) { bmp(c, 'sweat', cx + L(13), hy - L(8) + Math.round(Math.sin(t * 5) * 1.5), 1); }
}

/** disegna lo sprite del cane sulla scena con le trasformazioni */
function blit(c, spr, x, y, tf = {}) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  if (tf.alpha != null) c.globalAlpha = tf.alpha;
  if (tf.rot) { c.translate(0, -14); c.rotate(tf.rot); }
  c.scale((tf.sx ?? 1) * (tf.flip || 1), tf.sy ?? 1);
  c.drawImage(spr, -48, -90);
  c.restore();
}

/* ============================================================
   SFONDI
   ============================================================ */
function skyColors(h) {
  if (h >= 21 || h < 5) return ['#0b1033', '#1d2c66'];
  if (h < 7) return ['#4a3a86', '#ff9e7a'];
  if (h < 17.5) return ['#4fb8ff', '#cdf0ff'];
  if (h < 19.5) return ['#ff8a5c', '#ffd28a'];
  return ['#3a2a6e', '#e0709a'];
}
function skyBands(c, x, y, w, h, hr) {
  const [a, b] = skyColors(hr), n = 8;
  for (let i = 0; i < n; i++) R(c, x, y + i * h / n, w, Math.ceil(h / n) + 1, mixc(a, b, i / (n - 1)));
}
const STARS = Array.from({ length: 48 }, (_, i) => [(i * 37.7) % 160, (i * 23.3) % 70, i % 3]);
function sunMoon(c, x, y, w, h, hr, t) {
  const night = hr >= 20 || hr < 6.5;
  if (night) {
    STARS.forEach(([sx, sy, k]) => { if (sx >= x && sx < x + w && sy >= y - 20 && sy < y + h - 4 || false) { } });
    for (let i = 0; i < 9; i++) { const sx = x + 3 + (i * 11) % (w - 6), sy = y + 3 + (i * 7) % (h - 8); if (((t * 2 + i) | 0) % 5) R(c, sx, sy, 1, 1, '#fff'); }
    E(c, x + w * .7, y + h * .32, 4, 4, '#fff6c8'); E(c, x + w * .7 + 2, y + h * .32 - 1, 3.4, 3.4, skyColors(hr)[0]);
  } else {
    const p = clamp((hr - 6.5) / 13.5, 0, 1), sx = x + 4 + p * (w - 8), sy = y + h * .6 - Math.sin(p * Math.PI) * h * .45;
    E(c, sx, sy, 4, 4, '#ffe14d'); E(c, sx, sy, 5.6, 5.6, 'rgba(255,225,77,.3)');
  }
}
function clouds(c, x, y, w, t, weather, hr) {
  const dark = weather === 'rain', col = (hr >= 20 || hr < 6) ? '#6a77b0' : dark ? '#8a93a8' : '#ffffff';
  const n = weather === 'sun' ? 1 : 3;
  for (let i = 0; i < n; i++) {
    const cx2 = x + ((i * 53 + t * (4 + i * 2)) % (w + 40)) - 20;
    E(c, cx2, y + i * 6, 7, 3, col); E(c, cx2 + 5, y + i * 6 - 2, 5, 3, col); E(c, cx2 - 5, y + i * 6 - 1, 4, 2.5, col);
  }
}
function rainFx(c, x, y, w, h, t) {
  c.fillStyle = '#bfe3ff';
  for (let i = 0; i < 16; i++) { const rx = x + (i * 13 + t * 20) % w, ry = y + ((i * 29 + t * 90) % h); c.fillRect(Math.round(rx), Math.round(ry), 1, 3); }
}
function drawWindow(c, x, y, w, h, t, hr, weather) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  skyBands(c, x, y, w, h, hr); sunMoon(c, x, y, w, h, hr, t); clouds(c, x, y + 4, w, t, weather, hr);
  if (weather === 'rain') rainFx(c, x, y, w, h, t);
  c.restore();
  R(c, x - 2, y - 2, w + 4, 2, '#fff'); R(c, x - 2, y + h, w + 4, 2, '#fff'); R(c, x - 2, y - 2, 2, h + 4, '#fff'); R(c, x + w, y - 2, 2, h + 4, '#fff');
  R(c, x + w / 2 - 1, y, 2, h, '#fff'); R(c, x, y + h / 2 - 1, w, 2, '#fff');
  R(c, x - 4, y + h + 2, w + 8, 3, '#d9b48a'); R(c, x - 4, y + h + 5, w + 8, 1, '#a07848');
  R(c, x - 2, y - 2, w + 4, 1, '#0000'); // contorno omesso
}

function drawRoomBG(c, t, room, hr, weather) {
  switch (room) {
    case 'stelle': {
      for (let i = 0; i < 6; i++) R(c, 0, i * 14, W, 15, mixc('#1a1650', '#3d34a0', i / 5));
      for (let i = 0; i < 30; i++) { const sx = (i * 53) % 158, sy = (i * 31) % 76; if (((t * 1.6 + i) | 0) % 4) R(c, sx, sy, 1 + (i % 4 === 0 ? 1 : 0), 1 + (i % 4 === 0 ? 1 : 0), i % 5 ? '#fff' : '#ffe9a0'); }
      E(c, 36, 28, 11, 11, '#fff3b8'); E(c, 41, 25, 10, 10, '#2a2670');
      E(c, 124, 44, 6, 6, '#ff9ad5'); E(c, 124, 44, 11, 1.6, '#ffd0ee'); E(c, 124, 44, 7, 7, 'rgba(255,154,213,0)');
      R(c, 0, FLOOR, W, 36, '#46368a'); for (let i = 0; i < 6; i++) R(c, 0, FLOOR + i * 7, W, 1, '#5b49ad');
      E(c, 80, 106, 42, 8, '#5b49ad'); E(c, 80, 106, 36, 6, '#6e5cc6'); R(c, 0, FLOOR - 3, W, 3, '#2d2370'); break; }
    case 'giungla': {
      R(c, 0, 0, W, FLOOR, '#9bd993'); for (let i = 0; i < 8; i++) R(c, i * 22 + 4, 0, 6, FLOOR, '#8acb86');
      [[10, 20, 14, 30], [140, 54, 15, 26], [60, 8, 12, 20], [100, 64, 18, 20], [26, 60, 14, 18]].forEach(([x, y, rx, ry], i) => {
        E(c, x, y, rx, ry, '#4fa45a'); E(c, x, y, 1.2, ry - 2, '#3b8247'); E(c, x + 3, y - 3, rx * .35, ry * .5, '#63bb6d');
      });
      for (let i = 0; i < 6; i++) R(c, 76 + i * 3, 0, 1, 14 + (i * 7) % 22, '#3b8247');
      R(c, 0, FLOOR, W, 36, '#a07c4c'); for (let i = 0; i < 18; i++) { const gx = (i * 29) % 156, gy2 = FLOOR + 6 + (i * 13) % 26; R(c, gx, gy2, 1, 3, '#5aa352'); R(c, gx + 2, gy2 + 1, 1, 2, '#5aa352'); }
      R(c, 0, FLOOR - 3, W, 3, '#6e5232'); break; }
    case 'mattoncini': {
      const cols = ['#ff9b9b', '#ffe27a', '#8ec9ff', '#8fe3a1'];
      for (let r = 0; r < 11; r++) for (let b = -1; b < 8; b++) {
        const bx = b * 22 + (r % 2 ? 11 : 0), by = r * 8;
        R(c, bx, by + 2, 21, 6, cols[(b + r * 2 + 8) % 4]); R(c, bx, by + 2, 21, 1, '#ffffff66'); R(c, bx, by + 7, 21, 1, '#0000001f');
        E(c, bx + 6, by + 1.5, 2.2, 1.4, cols[(b + r * 2 + 8) % 4]); E(c, bx + 15, by + 1.5, 2.2, 1.4, cols[(b + r * 2 + 8) % 4]);
      }
      R(c, 0, FLOOR, W, 36, '#58b868'); for (let y = 0; y < 4; y++) for (let x = 0; x < 9; x++) { E(c, 9 + x * 18 + (y % 2) * 9, FLOOR + 6 + y * 9, 3.6, 2.2, '#6fcd7f'); E(c, 9 + x * 18 + (y % 2) * 9, FLOOR + 5 + y * 9, 3, 1.6, '#86e096'); }
      R(c, 0, FLOOR - 3, W, 3, '#3a8b49'); break; }
    case 'studio': {
      R(c, 0, 0, W, FLOOR, '#2b2a40');
      for (let y = 0; y < 8; y++) for (let x = 0; x < 11; x++) { const px = x * 16 - (y % 2 ? 8 : 0), py = y * 11; POLY(c, [[px + 8, py], [px + 15, py + 5.5], [px + 8, py + 11], [px + 1, py + 5.5]], (x + y) % 2 ? '#3b3a58' : '#323150'); }
      const on = ((t * 1.2) | 0) % 4 !== 3; R(c, 18, 12, 38, 16, '#1a0a12'); R(c, 18, 12, 38, 1, on ? '#ff4d5e' : '#7a2a35'); R(c, 18, 27, 38, 1, on ? '#ff4d5e' : '#7a2a35'); R(c, 18, 12, 1, 16, on ? '#ff4d5e' : '#7a2a35'); R(c, 55, 12, 1, 16, on ? '#ff4d5e' : '#7a2a35');
      pixText(c, 'ON AIR', 23, 17, on ? '#ff6b7a' : '#7a2a35', 2);
      R(c, 128, 14, 3, 56, '#6b6b86'); R(c, 118, 14, 14, 3, '#6b6b86'); EO(c, 119, 20, 3, 5, '#2a2a38', '#14141c'); E(c, 119, 20, 5.5, 6.5, 'rgba(160,160,200,.25)');
      R(c, 0, FLOOR, W, 36, '#3d2c52'); for (let i = 0; i < 7; i++) R(c, i * 24 + 6, FLOOR, 8, 36, '#4a3763');
      R(c, 0, FLOOR - 3, W, 3, '#1c1a2c'); break; }
    default: { // cameretta
      R(c, 0, 0, W, FLOOR, '#ffdcc0'); for (let x = 0; x < W; x += 12) R(c, x, 0, 6, FLOOR, '#ffd0ac');
      R(c, 0, 56, W, FLOOR - 56, '#f7b48c'); for (let x = 0; x < W; x += 20) R(c, x, 58, 1, FLOOR - 58, '#e9a07a'); R(c, 0, 54, W, 3, '#fff0dd');
      R(c, 0, FLOOR - 3, W, 3, '#fff0dd');
      R(c, 14, 14, 30, 24, '#8a5a2b'); R(c, 16, 16, 26, 20, '#9ad8ff'); R(c, 16, 28, 26, 8, '#8ed49a'); bmp(c, 'bone', 22, 21, 2); E(c, 36, 22, 3, 3, '#ffe14d');
      R(c, 0, FLOOR, W, 36, '#c58b5b'); for (let r = 0; r < 6; r++) { R(c, 0, FLOOR + r * 6, W, 1, '#b57849'); for (let x = (r % 2) * 18; x < W; x += 36) R(c, x, FLOOR + r * 6, 1, 6, '#b57849'); }
    }
  }
  if (room === 'camera' || room === 'giungla' || room === 'mattoncini') drawWindow(c, 112, 14, 28, 26, t, hr, weather);
}

function drawBed(c, x, y) {
  EO(c, x, y, 22, 7, '#b97f56'); E(c, x, y - 1.5, 18, 4.5, '#f5a3c0'); E(c, x - 4, y - 3, 8, 1.5, '#ffd0e0');
  E(c, x + 14, y - 3, 3, 1.8, '#fff1c9');
}
function drawBowl(c, x, y, amt) {
  EO(c, x, y, 12, 4, '#4aa3ff'); E(c, x, y - 1.5, 9.5, 2.4, '#2f6fb5');
  if (amt > 0) { E(c, x, y - 2.5, 8 * Math.min(1, amt), 2.2 * Math.min(1, amt) + .3, '#b5651d'); R(c, x - 3, y - 4, 1, 1, '#d98a3a'); R(c, x + 2, y - 4, 1, 1, '#d98a3a'); }
  R(c, x - 5, y + 1, 10, 1, '#fff'); // scritta stilizzata
}
function drawFood(c, id, x, y, sc = 1) {
  x = Math.round(x); y = Math.round(y);
  switch (id) {
    case 'croc': for (let i = 0; i < 3; i++) EO(c, x + (i - 1) * 4, y + (i % 2) * 2, 1.6, 1.6, '#b5651d'); break;
    case 'apple': EO(c, x, y, 3.6, 3.6, '#e5484d'); R(c, x - 1, y - 2, 1, 1, '#ffb3b3'); R(c, x, y - 6, 1, 3, '#6b4a2a'); R(c, x + 1, y - 6, 3, 2, '#4cc267'); break;
    case 'bone': EO(c, x - 4, y - 1, 1.8, 1.8, '#fff7e6'); EO(c, x - 4, y + 2, 1.8, 1.8, '#fff7e6'); EO(c, x + 4, y - 1, 1.8, 1.8, '#fff7e6'); EO(c, x + 4, y + 2, 1.8, 1.8, '#fff7e6'); R(c, x - 4, y - 1, 9, 4, '#fff7e6'); break;
    case 'steak': EO(c, x, y, 5.5, 4, '#c0392b'); E(c, x - 1, y - 1, 3, 1.6, '#e8665a'); E(c, x + 2, y + 1, 1.6, 1.4, '#fff'); break;
    case 'pizza': POLYO(c, [[x - 6, y - 4], [x + 6, y - 4], [x, y + 6]], '#ffcf5c'); R(c, x - 6, y - 5, 12, 2, '#d9923a'); E(c, x - 2, y - 1, 1.5, 1.5, '#e5484d'); E(c, x + 2, y - 1, 1.5, 1.5, '#e5484d'); E(c, x, y + 2, 1.2, 1.2, '#e5484d'); break;
    case 'cake': POLYO(c, [[x - 6, y + 4], [x + 6, y + 4], [x + 6, y - 2], [x - 6, y - 2]], '#ff9ec2'); R(c, x - 6, y - 3, 12, 2, '#fff'); EO(c, x, y - 5, 1.6, 1.6, '#e5484d'); break;
  }
}

/* ---- fuori: passeggiata & minigioco "prendi al volo" ---- */
function drawOutdoor(c, scroll, t, hr, weather) {
  skyBands(c, 0, 0, W, FLOOR, hr);
  const night = hr >= 20 || hr < 6.5;
  if (night) for (let i = 0; i < 20; i++) if (((t * 2 + i) | 0) % 4) R(c, (i * 47) % 160, (i * 19) % 50, 1, 1, '#fff');
  sunMoon(c, 106, 4, 50, 30, hr, t);
  clouds(c, 0, 14, W, t + scroll * .01, weather, hr);
  // colline
  const hill = night ? '#2d5a56' : '#7bc6a0', hill2 = night ? '#25504a' : '#5fb089';
  for (let x = 0; x < W; x++) { const h1 = 70 + Math.sin((x + scroll * .12) * .045) * 6, h2 = 76 + Math.sin((x + scroll * .3) * .08 + 2) * 4; R(c, x, h1, 1, FLOOR - h1, hill); R(c, x, h2, 1, FLOOR - h2, hill2); }
  // alberi
  for (let i = 0; i < 5; i++) {
    const x = (((i * 56 - scroll * .5) % 280) + 280) % 280 - 30; if (x < -20 || x > 180) continue;
    R(c, x - 1, 66, 4, 18, '#7a4e2c'); EO(c, x + 1, 62, 9, 9, night ? '#2f7a4a' : '#4fbf6a'); E(c, x - 2, 59, 4, 3, night ? '#3f9a5c' : '#74d98a');
  }
  R(c, 0, FLOOR, W, 36, night ? '#3e9a4e' : '#6fcf6f');
  R(c, 0, 94, W, 20, '#e3c58f'); R(c, 0, 94, W, 1, '#c9a96f'); R(c, 0, 113, W, 1, '#c9a96f');
  for (let i = 0; i < 12; i++) { const x = (((i * 20 - scroll) % 240) + 240) % 240 - 20; R(c, x, 103 + (i % 3) * 3, 5, 1, '#d1b178'); }
  for (let i = 0; i < 10; i++) { const x = (((i * 31 - scroll * 1.2) % 310) + 310) % 310 - 20; if (x > -5 && x < 165) { R(c, x, 118 - (i % 2) * 2, 1, 2, '#4aa35a'); E(c, x, 116 - (i % 2) * 2, 1.4, 1.4, ['#ff7aa8', '#fff', '#ffd93d'][i % 3]); } }
  for (let i = 0; i < 9; i++) { const x = (((i * 27 - scroll * 1.1) % 250) + 250) % 250 - 20; if (x > -5 && x < 165) { R(c, x, 88 + (i % 2) * 3, 1, 3, '#3d9a4d'); R(c, x + 2, 89 + (i % 2) * 3, 1, 2, '#3d9a4d'); } }
  if (weather === 'rain') rainFx(c, 0, 0, W, H, t);
}
function tintDay(c, hr) {
  if (hr >= 21 || hr < 5.5) { c.fillStyle = 'rgba(12,16,70,.38)'; c.fillRect(0, 0, W, H); }
  else if (hr >= 18 && hr < 21 || hr >= 5.5 && hr < 7.5) { c.fillStyle = 'rgba(255,120,60,.12)'; c.fillRect(0, 0, W, H); }
}

/* ---- uovo & tomba ---- */
const EGG_COLS = [['#fff1d6', '#ff8fb1'], ['#e6f6ff', '#5bb8ff'], ['#f3ecff', '#a98bff'], ['#eaffe9', '#5cd48a'], ['#fff6c9', '#ffb23d'], ['#ffe9e6', '#ff6b6b']];
function drawEgg(c, x, y, taps, need, t, hue, shake) {
  const [shell, spot] = EGG_COLS[hue % 6], wob = Math.sin(t * (2 + taps)) * (1 + taps * .35) * (shake ? 2 : 1);
  c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(wob * Math.PI / 180);
  // ombra e uovo
  for (let yy = -22; yy <= 18; yy++) {
    const k = 1 - Math.pow(yy / (yy < 0 ? 22 : 18), 2); if (k <= 0) continue;
    const w = 16 * Math.sqrt(k) * (1 + .1 * (yy / 18));
    c.fillStyle = OUT; c.fillRect(Math.round(-w - 1), yy, Math.round(w * 2 + 2), 1);
  }
  for (let yy = -21; yy <= 17; yy++) {
    const k = 1 - Math.pow(yy / (yy < 0 ? 22 : 18), 2); if (k <= 0) continue;
    const w = 16 * Math.sqrt(k) * (1 + .1 * (yy / 18));
    c.fillStyle = shell; c.fillRect(Math.round(-w), yy, Math.round(w * 2), 1);
    c.fillStyle = mixc(shell, '#000000', .12); c.fillRect(Math.round(w * .45), yy, Math.max(1, Math.round(w * .55)), 1);
  }
  [[-6, -8, 3], [5, -2, 4], [-4, 7, 3], [7, 9, 2], [0, -15, 2]].forEach(([sx, sy, r]) => E(c, sx, sy, r, r * .8, spot));
  R(c, -9, -14, 3, 5, '#ffffff99'); R(c, -10, -9, 2, 2, '#ffffff99');
  // crepe
  const cr = Math.floor((taps / need) * 4);
  for (let i = 0; i < cr; i++) { const zx = -8 + i * 5; R(c, zx, -2 + (i % 2) * 3, 2, 1, OUT); R(c, zx + 2, -1 + (i % 2) * 3, 2, 1, OUT); R(c, zx + 3, (i % 2) * 3, 1, 2, OUT); }
  c.restore();
  E(c, x, y + 20, 18, 3, 'rgba(0,0,0,.22)');
}
function drawGrave(c, t, name) {
  skyBands(c, 0, 0, W, 96, 23); for (let i = 0; i < 26; i++) if (((t * 1.5 + i) | 0) % 4) R(c, (i * 47) % 160, (i * 19) % 70, 1, 1, '#fff');
  E(c, 128, 26, 9, 9, '#fff3b8'); E(c, 132, 23, 8, 8, '#0f1745');
  R(c, 0, 90, W, 30, '#2a3a52'); R(c, 0, 90, W, 2, '#3a4e6e');
  E(c, 80, 98, 30, 5, '#1d2b40');
  POLYO(c, [[62, 100], [62, 66], [67, 58], [93, 58], [98, 66], [98, 100]], '#aab4c8');
  R(c, 66, 64, 28, 1, '#c9d2e3'); R(c, 79, 66, 2, 12, '#7c879c'); R(c, 74, 69, 12, 2, '#7c879c');
  R(c, 70, 84, 20, 1, '#7c879c');
  const nm = (name || '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 5); pixText(c, nm, 80 - nm.length * 2, 90, '#5a6578', 1);
  for (let i = 0; i < 4; i++) { E(c, 52 + i * 3, 100 + (i % 2) * 2, 1.4, 1.4, ['#ff7aa8', '#ffd93d', '#fff', '#ff9a6b'][i]); E(c, 104 + i * 3, 99 + (i % 2) * 2, 1.4, 1.4, ['#ffd93d', '#ff7aa8', '#7cc7ff', '#fff'][i]); }
}

/* ============================================================
   POSA DEL CANE (in base a stato e animazione)
   ============================================================ */
function getPose(p, now, t) {
  const mood = getMood(p);
  const o = { t, stage: p.stage, form: p.form, fat: p.fat, mood, equip: p.equip, coat: p.coat, species: p.species, eye: 'open', mouth: 'smile', tailSp: 6, tailAmp: .5, hop: 0, headDy: 0, earDy: 0, look: 0, blush: 0, paw: 0, chew: 0, tongue: 0, sick: p.sick, sweat: false };
  const tf = {};
  const F = FORMS[p.form];
  switch (mood) {
    case 'happy': o.tailSp = 12; o.tailAmp = 1; o.blush = 1; o.tongue = (t * 2 | 0) % 3 === 0; o.mouth = 'smile'; if ((t | 0) % 4 === 0 && t % 1 < .4) o.eye = 'happy'; break;
    case 'sad': o.eye = 'sad'; o.mouth = 'frown'; o.tailAmp = .1; o.tailSp = 2; break;
    case 'tired': o.eye = 'half'; o.mouth = 'flat'; o.tailAmp = .25; o.tailSp = 3; if (t % 7 > 6) { o.mouth = 'open'; o.eye = 'closed'; } break;
    case 'sick': o.eye = 'half'; o.mouth = 'flat'; o.tailAmp = 0; o.sweat = true; break;
    case 'sleep': o.eye = 'closed'; o.mouth = 'flat'; o.headDy = 3; o.tailAmp = .08; o.tailSp = 1.5; break;
    case 'dead': o.eye = 'x'; o.mouth = 'flat'; o.tailAmp = 0; o.angel = true; break;
    default: o.tailAmp = .5;
  }
  if (F && F.lazy && mood === 'neutral') { o.eye = 'half'; }
  if (mood !== 'sleep' && mood !== 'dead' && (t % 4.2) > 4.05) o.eye = 'closed';   // blink

  const a = p._an && now < p._an.t0 + p._an.dur ? p._an : null;
  if (a) {
    const k = (now - a.t0) / a.dur, ts = (now - a.t0) / 1000;
    const y = a.type;
    if (y === 'eat') {
      if (k < .18) { o.mouth = 'open'; o.chew = 0; o.look = 1; o.eye = 'wide'; }
      else if (k < .82) { o.headDy = 4; o.mouth = 'open'; o.chew = (ts * 6 | 0) % 2; o.eye = 'happy'; o.tailSp = 14; o.tailAmp = 1; }
      else { o.eye = 'happy'; o.tongue = 1; o.blush = 1; o.tailSp = 14; o.tailAmp = 1; }
    } else if (y === 'refuse') { o.look = Math.sin(ts * 14) > 0 ? 1 : -1; o.eye = 'closed'; o.mouth = 'flat'; o.tailAmp = 0; }
    else if (y === 'happy' || y === 'win') { o.hop = Math.abs(Math.sin(ts * 9)) * 7; o.eye = 'happy'; o.tongue = 1; o.blush = 1; o.tailSp = 16; o.tailAmp = 1; }
    else if (y === 'pet') { o.eye = 'happy'; o.blush = 1; o.tongue = (ts * 4 | 0) % 2; o.tailSp = 16; o.tailAmp = 1; o.headDy = Math.round(Math.sin(ts * 10)); }
    else if (y === 'bath') { o.eye = 'closed'; o.mouth = 'flat'; o.headDy = 0; o.look = Math.sin(ts * 9) > 0 ? 1 : -1; if (k > .7) { o.eye = 'happy'; o.mouth = 'smile'; } }
    else if (y === 'med') { if (k < .3) { o.mouth = 'open'; o.eye = 'wide'; } else if (k < .6) { o.eye = 'closed'; o.mouth = 'flat'; } else { o.eye = 'happy'; o.tongue = 1; o.hop = Math.abs(Math.sin(ts * 9)) * 4; } }
    else if (y === 'scold') { o.eye = 'sad'; o.mouth = 'frown'; o.earDy = 3; o.tailAmp = 0; o.headDy = 2; }
    else if (y === 'yawn') { o.eye = 'closed'; o.mouth = 'open'; o.chew = 0; }
    else if (y === 'poop') { o.eye = 'closed'; o.mouth = 'flat'; o.hop = k > .5 ? 0 : 0; o.headDy = 2; o.sweat = true; }
    else if (y === 'clean') { o.eye = 'happy'; o.tongue = 1; o.tailSp = 14; o.tailAmp = 1; }
    else if (y === 'ball') { o.look = Math.sin(ts * 5) > 0 ? 1 : -1; o.hop = Math.abs(Math.sin(ts * 5.2)) * 5; o.eye = 'wide'; o.mouth = 'open'; o.tongue = 0; o.tailSp = 16; o.tailAmp = 1; }
    else if (y === 'tr_sit') { o.eye = 'happy'; o.blush = 1; o.hop = k < .25 ? Math.sin(k / .25 * Math.PI) * 8 : 0; o.tailSp = 16; o.tailAmp = 1; o.tongue = 1; tf.sy = k > .25 && k < .85 ? .94 : 1; }
    else if (y === 'tr_paw') { o.eye = 'happy'; o.paw = 1; o.tongue = 1; o.blush = 1; o.tailSp = 16; o.tailAmp = 1; }
    else if (y === 'tr_spin') { tf.sx = Math.cos(k * Math.PI * 4); o.hop = Math.abs(Math.sin(k * Math.PI * 2)) * 5; o.eye = 'happy'; o.tongue = 1; }
    else if (y === 'tr_dead') { if (k < .15) { o.eye = 'wide'; o.mouth = 'open'; } else if (k < .8) { tf.rot = Math.PI / 2; o.eye = 'x'; o.mouth = 'flat'; o.tongue = 1; o.tailAmp = 0; } else { o.eye = 'happy'; o.hop = Math.sin((k - .8) / .2 * Math.PI) * 8; o.tongue = 1; } }
    else if (y === 'tr_dance') { o.hop = Math.abs(Math.sin(ts * 7)) * 8; tf.flip = Math.sin(ts * 3.5) > 0 ? 1 : -1; o.eye = 'happy'; o.tongue = 1; o.blush = 1; o.tailSp = 16; o.tailAmp = 1; tf.dx = Math.sin(ts * 3.5) * 10; }
    else if (y === 'tr_fail') { o.eye = 'spiral'; o.mouth = 'flat'; o.look = Math.sin(ts * 10); }
    else if (y === 'evolve') { tf.alpha = Math.sin(ts * 30) > 0 ? 1 : .35; o.hop = Math.abs(Math.sin(ts * 5)) * 4; o.eye = 'happy'; }
    else if (y === 'love') { o.eye = 'love'; o.blush = 1; o.tongue = 1; o.tailSp = 16; o.tailAmp = 1; o.hop = Math.abs(Math.sin(ts * 6)) * 4; }
    else if (y === 'wake') { o.eye = k < .5 ? 'closed' : 'happy'; o.mouth = k < .5 ? 'open' : 'smile'; o.chew = 0; }
    else if (y === 'surprise') { o.eye = 'wide'; o.mouth = 'open'; o.chew = 0; o.hop = k < .3 ? 6 : 0; }
  }
  return { o, tf };
}
function getMood(p) {
  if (p.sleeping) return 'sleep';
  if (p.sick) return 'sick';
  if (p.happy < 28 || p.full < 18 || p.hyg < 15) return 'sad';
  if (p.energy < 22) return 'tired';
  if (p.happy > 72 && p.full > 45 && p.hyg > 40) return 'happy';
  return 'neutral';
}


/* ============================================================
   SCENARI DEI MONDI
   ============================================================ */
function drawWorldBG(c, t, wid, hr, weather) {
  const night = hr >= 20.5 || hr < 6.5;
  switch (wid) {
    case 'prato': drawOutdoor(c, t * 3, t, hr, weather); break;
    case 'mattoncini': drawRoomBG(c, t, 'mattoncini', hr, weather); break;
    case 'studio': drawRoomBG(c, t, 'studio', hr, weather); break;
    case 'spazio': drawRoomBG(c, t, 'stelle', hr, weather);
      E(c, 120, 30, 9, 9, '#7fe3ff'); E(c, 117, 27, 3, 2, '#d6f7ff'); E(c, 120, 30, 15, 2, 'rgba(255,255,255,.45)');
      ((x, y) => { R(c, x, y, 6, 1, '#ffffff'); R(c, x - 3, y + 1, 3, 1, '#ffffff66'); })(30 + (t * 20) % 130, 8 + (t * 3) % 20); break;
    case 'foresta': {
      for (let i = 0; i < 8; i++) R(c, 0, i * 11, W, 12, mixc(night ? '#10261f' : '#356f50', night ? '#1b4a38' : '#92d28a', i / 7));
      if (!night) for (let k = 0; k < 3; k++) { c.globalAlpha = .16; POLY(c, [[30 + k * 45, 0], [40 + k * 45, 0], [62 + k * 45, FLOOR], [38 + k * 45, FLOOR]], '#fff8c0'); c.globalAlpha = 1; }
      [6, 50, 96, 140].forEach((x, i) => { R(c, x, 0, 13, FLOOR, '#6b4a2e'); R(c, x + 9, 0, 4, FLOOR, '#563a22'); for (let y = 6; y < FLOOR; y += 14) R(c, x + 2 + (y % 3), y, 1, 6, '#563a22'); E(c, x + 6, 6 + (i % 2) * 6, 20, 13, night ? '#1f5a3a' : '#2f8a4f'); E(c, x - 4, 4, 11, 8, night ? '#2a7048' : '#46a864'); });
      R(c, 0, FLOOR, W, 36, '#4d8a4a'); for (let i = 0; i < 14; i++) E(c, (i * 31) % 160, FLOOR + 6 + (i * 11) % 28, 8, 2, '#427a41');
      [[24, 100], [132, 96], [84, 112]].forEach(([x, y]) => { R(c, x - 1, y, 3, 5, '#fff1d6'); E(c, x, y, 5, 3.4, '#e5484d'); R(c, x - 2, y - 1, 1, 1, '#fff'); R(c, x + 1, y, 1, 1, '#fff'); });
      if (night) for (let i = 0; i < 9; i++) { const fx = (i * 41 + Math.sin(t + i) * 12 + 160) % 160, fy = 30 + (i * 17) % 50 + Math.cos(t * 1.3 + i) * 5; if (((t * 2 + i) | 0) % 3) R(c, fx, fy, 2, 2, '#fff7a0'); }
      break; }
    case 'spiaggia': {
      skyBands(c, 0, 0, W, 54, hr); sunMoon(c, 96, 2, 58, 34, hr, t); clouds(c, 0, 10, W, t, weather, hr);
      for (let i = 0; i < 6; i++) R(c, 0, 52 + i * 5, W, 6, mixc(night ? '#183a70' : '#3fb0e0', night ? '#0f2a58' : '#1d86c4', i / 5));
      for (let x = 0; x < W; x += 6) { R(c, x + ((t * 6) % 6), 58 + (x / 6 % 3) * 5, 4, 1, 'rgba(255,255,255,.7)'); }
      R(c, 0, FLOOR - 4, W, 4, 'rgba(255,255,255,.8)');
      R(c, 0, FLOOR, W, 36, night ? '#c9aa68' : '#f4d58a'); for (let i = 0; i < 30; i++) R(c, (i * 37) % 160, FLOOR + 3 + (i * 13) % 32, 1, 1, '#d9b768');
      R(c, 14, 30, 5, 56, '#8a5a2b'); R(c, 16, 30, 2, 56, '#6b4420');
      [[-1, -3], [1, -4], [-1, 2], [1, 2], [0, -5]].forEach(([dx, dy], i) => E(c, 16 + dx * 14, 30 + dy * 3 + (i > 1 ? 4 : 0), 12, 3.4, night ? '#1f7a4a' : '#3cb55e'));
      [[120, 106], [60, 112]].forEach(([x, y]) => { E(c, x, y, 3, 2, '#ffb3c7'); R(c, x, y - 2, 1, 1, '#fff'); }); break; }
    case 'neve': {
      skyBands(c, 0, 0, W, FLOOR, night ? 23 : 12); if (night) for (let i = 0; i < 18; i++) R(c, (i * 47) % 160, (i * 19) % 40, 1, 1, '#fff');
      POLYO(c, [[0, FLOOR], [38, 36], [84, FLOOR]], night ? '#556b94' : '#9fb8d8'); POLY(c, [[38, 36], [28, 52], [38, 48], [46, 54], [50, 46]], '#fff');
      POLYO(c, [[60, FLOOR], [112, 22], [160, FLOOR]], night ? '#4a6088' : '#8aa6cc'); POLY(c, [[112, 22], [98, 44], [108, 40], [114, 48], [124, 38]], '#fff');
      R(c, 0, FLOOR, W, 36, '#f2f8ff'); for (let i = 0; i < 12; i++) E(c, (i * 29) % 160, FLOOR + 8 + (i * 7) % 26, 9, 2, '#d9e8f7');
      [[12, 86], [58, 82], [146, 88]].forEach(([x, y]) => { R(c, x, y, 2, 6, '#6b4a2e'); for (let k = 0; k < 3; k++) POLYO(c, [[x - 9 + k * 2, y + 2 - k * 8], [x + 1, y - 10 - k * 8], [x + 11 - k * 2, y + 2 - k * 8]], '#2f7a52'); POLY(c, [[x - 3, y - 14], [x + 1, y - 22], [x + 5, y - 14]], '#fff'); });
      for (let i = 0; i < 40; i++) R(c, ((i * 37 + t * 8 * (1 + i % 3) + Math.sin(t + i) * 4) % 160 + 160) % 160, (t * 22 * (1 + i % 3) * .5 + i * 13) % H, 1, 1, '#fff'); break; }
    case 'dadi': {
      R(c, 0, 0, W, FLOOR, '#3a2c58'); for (let x = 0; x < W; x += 8) R(c, x, 0, 1, FLOOR, '#33264e');
      const cols = ['#ff6b6b', '#ffd93d', '#4dabf7', '#69db7c', '#b388ff'];
      [8, 46].forEach(y => { R(c, 0, y + 18, W, 3, '#6b4a2e'); for (let k = 0; k < 10; k++) { R(c, k * 16 + 2, y + (k % 3) * 2, 13, 18 - (k % 3) * 2, cols[(k + y) % 5]); R(c, k * 16 + 4, y + 4 + (k % 3) * 2, 9, 2, '#ffffff88'); } });
      R(c, 0, FLOOR, W, 36, '#2f8f5a'); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) E(c, 10 + i * 18 + (j % 2) * 9, FLOOR + 6 + j * 11, 6, 3, '#3aa36a');
      const die = (x, y) => { POLYO(c, [[x, y], [x + 14, y], [x + 14, y + 14], [x, y + 14]], '#fff'); [[3, 3], [10, 3], [6, 6], [3, 10], [10, 10]].forEach(([a, b]) => R(c, x + a, y + b, 2, 2, '#e5484d')); };
      die(14, 90); die(130, 96);
      POLYO(c, [[120, 84], [128, 84], [126, 94], [122, 94]], '#4dabf7'); EO(c, 124, 80, 3, 3, '#4dabf7'); break; }
    case 'metal': {
      R(c, 0, 0, W, FLOOR, '#2a1218'); for (let k = 0; k < 7; k++) { const g = .5 + .5 * Math.sin(t * 2 + k); c.globalAlpha = .35 + g * .4; R(c, 20 + k * 22, 6 + (k * 17) % 30, 2, 18 + (k * 5) % 12, '#ff7a2e'); R(c, 22 + k * 22, 24 + (k * 17) % 30, 6, 2, '#ff7a2e'); c.globalAlpha = 1; }
      [[4, 36], [122, 36]].forEach(([x, y], i) => { EO(c, x + 17, y + 22, 17, 26, '#15101a'); R(c, x, y + 38, 34, 2, '#3a3040'); [10, 34].forEach(oy => E(c, x + 17, y + oy - 2, 9, 9, '#2c2430')); [10, 34].forEach(oy => E(c, x + 17, y + oy - 2, 3, 3, '#4a3c52')); for (let k = 0; k < 5; k++) R(c, x + 6 + k * 5, y - 3, 3, 2, '#ffd93d'); });
      R(c, 0, FLOOR, W, 36, '#3a1a1e'); for (let i = 0; i < 10; i++) E(c, (i * 37) % 160, FLOOR + 5 + (i * 9) % 24, 12, 2, '#2f1418');
      for (let x = 0; x < W; x += 2) { const h = 3 + Math.sin(x * .12 + t * 3) * 1.5; R(c, x, H - h, 2, h, '#ff7a2e'); R(c, x, H - h, 2, 1, '#ffd93d'); }
      break; }
    default: drawRoomBG(c, t, 'camera', hr, weather);
  }
}
