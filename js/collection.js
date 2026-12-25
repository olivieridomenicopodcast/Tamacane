'use strict';
/* ============================================================
   COLLEZIONE: tutto ciò che trovi finisce nell'album
   ============================================================ */
const COLL = {
  bone:      ['🦴', 'Osso sepolto',      'Un classico. Mai troppi.'],
  steak:     ['🥩', 'Bistecca volante',  'Caduta dal cielo, quindi tecnicamente gratis.'],
  pepper:    ['🌶️', 'Peperoncino',       'Bocca in fiamme. Mai più.'],
  sock:      ['🧦', 'Calzino misterioso', 'Dov\'è finito l\'altro? Nessuno lo saprà mai.'],
  stick:     ['🪵', 'Bastone perfetto',  'Il bastone. TUTTI cercano il bastone.'],
  butterfly: ['🦋', 'Farfalla inseguita', 'Non l\'ha mai presa. Ci crede ancora.'],
  friend:    ['🐕', 'Amico a 4 zampe',    'Annusamento reciproco: approvato.'],
  puddle:    ['💦', 'Pozzanghera',        'Era più profonda di quanto sembrasse.'],
  heart:     ['💛', 'Cuore d\'oro raro',  'Trovato in esplorazione. Brilla!'],
};
const COLL_SECTIONS = [
  ['🧦', 'Ritrovamenti', () => Object.keys(COLL).map(k => ({ id: k, e: COLL[k][0], n: COLL[k][1], d: COLL[k][2], cnt: (G.coll || {})[k] || 0, tiers: true }))],
  ['💎', 'Materiali', () => Object.keys(MATS).map(k => ({ id: 'm_' + k, e: MATS[k][0], n: MATS[k][1], d: 'Si trova in ' + (Object.values(WORLDS).find(w => w.mat === k) || { n: 'giro per il mondo' }).n + '.', cnt: (G.coll || {})['m_' + k] || 0, tiers: true }))],
  ['🎩', 'Accessori', () => Object.keys(ITEMS).map(k => ({ id: 'a_' + k, e: ITEMS[k].e, n: ITEMS[k].n, d: 'Negozio o esplorazioni.', cnt: G.owned[k] ? 1 : 0 }))],
  ['🐾', 'Specie', () => Object.keys(SPECIES).map(k => ({ id: 's_' + k, e: SPECIES[k].e, n: SPECIES[k].n, d: 'Vive in ' + (Object.values(WORLDS).find(w => w.sp === k) || { n: '?' }).n + '.', cnt: (G.meta.species || {})[k] ? 1 : 0 }))],
  ['🦮', 'Forme', () => Object.keys(FORMS).map(k => ({ id: 'f_' + k, e: FORMS[k].e, n: FORMS[k].n, d: FORMS[k].d, cnt: (G.meta.forms || {})[k] ? 1 : 0 }))],
  ['🗺️', 'Mondi', () => WORLD_ORDER.map(k => ({ id: 'w_' + k, e: WORLDS[k].e, n: WORLDS[k].n, d: WORLDS[k].perk, cnt: G.worlds[k] ? 1 : 0 }))],
];
const TIERS = [[1, 5], [10, 15], [50, 40]];   // [quantità, ossi di premio]
function collect(id, n = 1) {
  const c = (G.coll = G.coll || {}), old = c[id] || 0; c[id] = old + n;
  const nm = COLL[id] ? COLL[id] : id.startsWith('m_') ? [MATS[id.slice(2)][0], MATS[id.slice(2)][1]] : null; if (!nm) return;
  TIERS.forEach(([q, r], i) => {
    if (old < q && c[id] >= q) {
      G.coins += r; G.st.earned += r;
      toast(nm[0], i === 0 ? `<b>📔 Nuovo nella collezione!</b><br><small>${nm[1]} · 🦴 +${r}</small>` : `<b>📔 ${nm[1]} ${'★'.repeat(i + 1)}</b><br><small>Trovati ${q}! · 🦴 +${r}</small>`);
      if (i === 0) SFX.ok();
    }
  });
  if (id === 'sock' && c[id] >= 10) unlock('sock10');
  checkAlbum();
}
function albumStats() {
  let have = 0, tot = 0; COLL_SECTIONS.forEach(s => s[2]().forEach(x => { tot++; if (x.cnt > 0) have++; })); return { have, tot };
}
function checkAlbum() { const a = albumStats(); if (a.have >= 10) unlock('album10'); if (a.have >= a.tot) unlock('album'); }
let collTab = 0;
function openAlbum(i) {
  if (typeof i === 'number') collTab = i;
  const a = albumStats(), sec = COLL_SECTIONS[collTab], items = sec[2]();
  const tabs = COLL_SECTIONS.map((s, k) => { const it = s[2](), h = it.filter(x => x.cnt > 0).length; return `<button class="gtab ${k === collTab ? 'on' : ''}" onclick="openAlbum(${k})" title="${s[1]}">${s[0]}<small style="font-size:10px"> ${h}/${it.length}</small></button>`; }).join('');
  const cards = items.map(x => {
    const ok = x.cnt > 0, st = x.tiers && ok ? '★'.repeat(TIERS.filter(t => x.cnt >= t[0]).length) : '';
    return `<div class="item ${ok ? '' : 'locked'}" style="cursor:default"><div class="em" style="${ok ? '' : 'filter:grayscale(1) brightness(.2)'}">${x.e}</div><b>${ok ? x.n : '???'}</b><small>${ok ? x.d : 'Non ancora trovato'}</small>${ok && x.tiers ? `<small>× ${x.cnt} <span style="color:#e6a700">${st}</span></small>` : ok ? '<span class="own">✔</span>' : ''}</div>`;
  }).join('');
  openModal(`📔 Collezione ${a.have}/${a.tot}`, `<div class="bar" style="height:10px;margin-bottom:8px"><i style="width:${a.have / a.tot * 100}%;display:block;height:100%;background:#ffcf3d;border-radius:6px"></i></div>
    <p class="hint" style="margin-top:0">Tutto ciò che trovi finisce qui. Ogni scoperta dà ossi 🦴, e ritrovamenti e materiali hanno ★ a 1, 10 e 50 esemplari.</p>
    <div class="gtabs">${tabs}<button class="gtab" onclick="openAch()" title="Medaglie">🏆</button></div><div class="grid" style="margin-top:8px;grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${cards}</div>`);
}
