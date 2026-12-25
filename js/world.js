'use strict';
/* ============================================================
   MONDI · ESPLORAZIONI · NIDO · EREDITÀ · ALBERO
   ============================================================ */
const EXPED = [
  { id: 'short', n: 'Giretto',     e: '🌿', min: 2,  mult: 1,   d: 'Una passeggiata di quartiere.' },
  { id: 'mid',   n: 'Escursione',  e: '🥾', min: 8,  mult: 2.6, d: 'Qualche sentiero in più.' },
  { id: 'long',  n: 'Spedizione',  e: '🏕️', min: 20, mult: 6.5, d: 'Un viaggio lungo: bottino ricco e magari rarità!' },
];
const availEss = () => G.meta.essence - G.meta.spent;
const fmtMs = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s` : s + 's'; };

/* ---------- navigazione tra mondi e cani ---------- */
function selectPet(i) {
  if (MODE !== 'room') return; const w = curW(); if (i < 0 || i >= w.pets.length) return;
  G.sel = i; SFX.tap(); renderHUD(); renderActions();
}
function switchWorld(wid) {
  if (MODE !== 'room' || !G.worlds[wid]) return;
  G.cw = wid; G.sel = 0; PARTS.length = 0; curW().pets.forEach((p, i) => rt(p, i));
  closeModal(); renderHUD(); renderActions(); save(); SFX.ok();
  const W_ = WORLDS[wid]; say(`${W_.e} ${W_.n}`, 2500);
}
function movePet(toWid) {
  const p = G.pet, from = curW(), to = G.worlds[toWid];
  if (!p || p.exp || !to) return;
  if (to.pets.length >= cap(toWid)) { toast('🚫', 'Quel mondo è al completo!'); return; }
  from.pets.splice(from.pets.indexOf(p), 1); to.pets.push(p); p._x = 80; p._tx = 80; p._eat = false;
  G.sel = clamp(G.sel, 0, Math.max(0, from.pets.length - 1));
  toast('🌀', `${esc(p.name)} si è trasferito: ${WORLDS[toWid].e} ${WORLDS[toWid].n}`); SFX.evolve(); save(); openMap(); renderHUD();
}

/* ---------- mappa dei mondi ---------- */
function reqStatus(wid) {
  const r = WORLDS[wid].req; if (!r) return { ok: true, items: [] };
  const items = [];
  if (r.adults) items.push({ l: `🐕 ${r.adults} cani cresciuti`, have: G.meta.adults, need: r.adults });
  if (r.passed) items.push({ l: `🌈 ${r.passed} cani congedati`, have: G.meta.passed, need: r.passed });
  if (r.legends) items.push({ l: `🌟 ${r.legends} Leggende`, have: G.meta.legends, need: r.legends });
  Object.entries(r.mats || {}).forEach(([m, n]) => items.push({ l: `${MATS[m][0]} ${MATS[m][1]}`, have: G.mats[m] || 0, need: n, mat: m }));
  items.forEach(i => { i.ok = i.have >= i.need; });
  return { ok: items.every(i => i.ok), items };
}
function unlockWorld(wid) {
  const st = reqStatus(wid); if (!st.ok || G.worlds[wid]) return;
  st.items.forEach(i => { if (i.mat) G.mats[i.mat] -= i.need; });
  G.worlds[wid] = freshWorld(wid); SFX.evolve(); confetti(80, 60, 50); flash(900);
  toast(WORLDS[wid].e, `<b>${WORLDS[wid].n} sbloccato!</b><br><small>${WORLDS[wid].perk}</small>`);
  unlock('world2'); if (WORLDS[wid].cat === 'Universo') unlock('universe'); logEv('Sbloccato: ' + WORLDS[wid].n);
  checkAch(); save(); openMap();
}
function openMap() {
  const matRow = Object.entries(MATS).map(([k, m]) => `<span class="pill" style="background:#fff;color:#2a1a3e;margin:0 4px 4px 0">${m[0]} ${G.mats[k] || 0}</span>`).join('');
  const cards = WORLD_ORDER.map(wid => {
    const W_ = WORLDS[wid], w = G.worlds[wid], here = wid === G.cw;
    let body;
    if (w) {
      const canMove = !here && G.pet && !G.pet.exp && w.pets.length < cap(wid);
      body = `<small>${W_.perk}</small><small>Cani: ${w.pets.length}/${cap(wid)} · Materiale: ${MATS[W_.mat][0]} ${MATS[W_.mat][1]}</small>
        ${here ? '<span class="own">✔ sei qui</span>' : `<button class="btn small" onclick="switchWorld('${wid}')">Vai</button>${canMove ? `<button class="btn small alt" onclick="movePet('${wid}')">Porta ${esc(G.pet.name)}</button>` : ''}`}`;
    } else {
      const st = reqStatus(wid);
      body = `<small>${W_.perk}</small><small>Posti: ${cap(wid)}</small><div style="text-align:left;margin:6px 0;font-size:12px">${st.items.map(i => `<div>${i.ok ? '✅' : '⬜'} ${i.l} <b>${Math.min(i.have, i.need)}/${i.need}</b></div>`).join('')}</div>
        <button class="btn small" ${st.ok ? '' : 'disabled style="opacity:.4"'} onclick="unlockWorld('${wid}')">🔓 Sblocca</button>`;
    }
    return `<div class="item ${here ? 'eq' : ''} ${w ? '' : 'locked'}" style="cursor:default"><div class="em">${w ? W_.e : '🔒'}</div><b>${W_.n}</b><small style="opacity:.55">${W_.cat}</small>${body}</div>`;
  }).join('');
  openModal('🗺️ Mondi', `<p class="hint" style="margin-top:0">I <b>materiali</b> si trovano esplorando, passeggiando e giocando. Per aprire nuovi mondi servono anche cani cresciuti e congedati: ogni vita conta!</p><div style="margin-bottom:8px">${matRow}</div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr))">${cards}</div>`);
}

/* ---------- esplorazioni (idle) ---------- */
function openExpedition() {
  const p = G.pet; if (!p) return;
  if (p.stage === 0) { say('Prima deve nascere! 🥚', 2000); return; }
  if (p.exp) {
    const rem = p.exp.t0 + p.exp.dur - Date.now();
    openModal('🧭 In esplorazione', `<div class="center"><div class="big">🧭</div><p><b>${esc(p.name)}</b> è fuori a cercare tesori. Tornerà tra <b>${fmtMs(rem)}</b>.</p><p class="hint">Puoi anche chiudere il gioco: l'esplorazione prosegue!</p><button class="btn" onclick="closeModal()">Ok</button> <button class="btn alt" onclick="openExpLog()">📜 Diario</button></div>`); return;
  }
  const bad = p.stage < 2 ? 'Troppo piccolo per esplorare: deve crescere ancora!' : p.sick ? 'Sta male: prima riposo o medicina.' : p.sleeping ? 'Sta dormendo.' : p.energy < 40 ? 'Ha poca energia (serve almeno 40).' : p.full < 30 ? 'Ha troppa fame (serve almeno 30).' : '';
  const find = wmod(G.cw, 'find') * (1 + .1 * treeLv('esplora')) * (1 + .1 * p.genes.curiosita) * (hasT(p, 'esploratore') ? 1.25 : 1);
  const M = MATS[WORLDS[G.cw].mat];
  const cards = EXPED.map(x => {
    const dur = x.min * (1 - .05 * p.genes.curiosita);
    return `<button class="item ${bad ? 'dis' : ''}" onclick="sendExpedition('${x.id}')"><div class="em">${x.e}</div><b>${x.n}</b><small>${x.d}</small><small>⏱ ~${dur.toFixed(1)} min</small><small>${M[0]} ~${Math.max(1, Math.round(2 * x.mult * find))} · 🦴 ~${Math.round(12 * x.mult)}</small></button>`;
  }).join('');
  openModal('🧭 Esplorazione', `<p style="margin-top:0"><b>${esc(p.name)}</b> parte alla scoperta di <b>${WORLDS[G.cw].e} ${WORLDS[G.cw].n}</b> e porta a casa ${M[0]} ${M[1]}, ossi e a volte oggetti rari.</p>
    ${bad ? `<div class="tomb">⚠️ ${bad}</div>` : ''}<div class="grid">${cards}</div>
    <p class="hint">Mentre è via non ha bisogno di niente. Il bottino dipende da mondo, geni (🧭 Curiosità, 🍀 Fortuna), tratti e Albero dell'Eredità.</p><div class="center"><button class="btn alt" onclick="openExpLog()">📜 Diario delle esplorazioni (${(G.expLog || []).length})</button></div>`);
}
function sendExpedition(id) {
  const p = G.pet, x = EXPED.find(e => e.id === id);
  if (!p || p.exp || p.stage < 2 || p.sick || p.sleeping || p.energy < 40 || p.full < 30 || animBusy()) { SFX.bad(); return; }
  const dur = x.min * 60000 / SPEED * (1 - .05 * p.genes.curiosita);
  p.exp = { t0: Date.now(), dur, tier: id, world: G.cw }; p.energy = clamp(p.energy - 22); p.full = clamp(p.full - 12); p.wish = p.wish && p.wish.t === 'walk' ? p.wish : p.wish;
  G.st.expeds++; unlock('explore1'); SFX.bark(); closeModal(); logEv(`${p.name} parte: ${x.n}`);
  say('Torno presto con un tesoro! 🧭', 2500); renderHUD(); renderActions(); save();
}
function checkExpeditions() {
  const t = Date.now();
  for (const [wid, w] of Object.entries(G.worlds)) for (const p of w.pets) if (p.exp && t >= p.exp.t0 + p.exp.dur) returnExpedition(p, wid);
  const reps = (G.reports = G.reports || []);
  if (reps.length && !modalOpen() && MODE === 'room' && !evolving && !G.pending.length) openReport(reps.shift());
}
function returnExpedition(p, wid) {
  const x = EXPED.find(e => e.id === p.exp.tier), ew = p.exp.world || wid; p.exp = null;
  const W_ = WORLDS[ew], find = wmod(ew, 'find') * (1 + .1 * treeLv('esplora')) * (1 + .1 * p.genes.curiosita) * (hasT(p, 'esploratore') ? 1.25 : 1);
  const n = Math.max(1, Math.round(rnd(1.6, 2.6) * x.mult * find)), loot = [];
  addMat(W_.mat, n); loot.push(`${MATS[W_.mat][0]} ${n} × ${MATS[W_.mat][1]}`);
  const wasW = G.cw, cn = Math.round(rnd(9, 15) * x.mult * (1 + .1 * treeLv('mani')) * wmod(ew, 'coin') * (1 + .08 * p.genes.charme)); G.coins += cn; G.st.earned += cn; loot.push(`🦴 ${cn} ossi`);
  const luck = wmod(ew, 'luck') * (1 + .15 * p.genes.fortuna) * (hasT(p, 'fortunato') ? 1.5 : 1);
  const rolls = x.id === 'long' ? 3 : x.id === 'mid' ? 2 : 1;
  for (let i = 0; i < rolls; i++) if (Math.random() < .13 * luck) {
    const r = Math.random();
    if (r < .35) { const m = pick(Object.keys(MATS)); addMat(m, 2); loot.push(`✨ RARO: ${MATS[m][0]} 2 × ${MATS[m][1]}`); }
    else if (r < .6) { const un = Object.keys(ITEMS).filter(k => !G.owned[k]); if (un.length) { const k = pick(un); G.owned[k] = 1; checkAlbum(); loot.push(`✨ RARO: accessorio ${ITEMS[k].e} ${ITEMS[k].n}!`); } else { G.coins += 40; loot.push('✨ RARO: 40 ossi extra'); } }
    else if (r < .9) { const f = pick(['steak', 'pizza', 'cake', 'bone']); G.inv[f] += 2; loot.push(`✨ RARO: ${FOODS[f].e} 2 × ${FOODS[f].n}`); }
    else { G.meta.essence += 1; collect('heart'); loot.push('✨ RARISSIMO: 1 💛 Cuore d\'oro!'); }
  }
  p.happy = clamp(p.happy + 12); p.love = clamp(p.love + 2); p.energy = clamp(p.energy - 6); p.activity += 1;
  (G.reports = G.reports || []).push({ name: p.name, tier: x, loot, world: ew });
  (G.expLog = G.expLog || []).unshift({ t: Date.now(), name: p.name, sp: p.species, tier: x.id, world: ew, loot, coins: cn, mat: n, matId: W_.mat, rare: loot.filter(l => l.startsWith('✨')).length });
  if (G.expLog.length > 150) G.expLog.length = 150;
  logEv(`${p.name} è tornato dall'esplorazione.`); SFX.happy(); checkAch(); renderHUD(); save();
}
function openReport(r) {
  openModal(`🧭 ${esc(r.name)} è tornato!`, `<div class="center"><div class="big">🎒</div><p>${r.tier.e} <b>${r.tier.n}</b> in ${WORLDS[r.world].e} ${WORLDS[r.world].n}</p></div>${r.loot.map(l => `<div class="tomb">${l}</div>`).join('')}<div class="center"><button class="btn" onclick="closeModal()">Che bottino!</button></div>`);
}

/* ---------- nido / uova ---------- */
const eggCost = () => 40 + 12 * allPets().length;
function openNest() {
  const w = curW(), c = cap(G.cw), free = c - w.pets.length;
  const adults = w.pets.filter(p => p.stage >= 3 && p.love >= 25 && !p.exp).length;
  const h = G.heir;
  const heirTxt = h ? `<div class="tomb">🌈 Erede in attesa: ${GENE_KEYS.filter(k => h.genes[k]).map(k => GENES[k][0] + h.genes[k]).join(' ') || 'nessun gene'} ${(h.bonus || []).map(b => b.gene ? '+' + GENES[b.gene][0] : b.trait ? TRAITS[b.trait][0] : '').join('')}</div>` : '';
  openModal('🪺 Nido', `<div class="kv"><span>Posti in ${WORLDS[G.cw].n}</span><span>${w.pets.length}/${c}</span><span>Adulti affiatati</span><span>${adults}</span><span>Prossimo uovo del nido</span><span>${adults >= 2 && free > 0 ? '~' + Math.max(0, Math.ceil(24 - w.eggTimer)) + ' min' : adults < 2 ? 'servono 2 adulti con affetto ≥ 25' : 'nessun posto libero'}</span></div>
    ${heirTxt}
    <p class="hint">Due adulti che si vogliono bene fanno nascere da soli un uovo, con i geni e i tratti dei genitori (e possibili mutazioni!). Puoi anche prendere un uovo misterioso.</p>
    <div class="row">
    ${w.pets.length === 0 ? `<button class="btn" onclick="getEgg(true)">🥚 Uovo gratuito</button>` : ''}
    <button class="btn alt" ${free > 0 ? '' : 'disabled style="opacity:.4"'} onclick="getEgg(false)">🥚 Uovo misterioso · 🦴 ${eggCost()}</button></div>`);
}
function getEgg(freeOne) {
  const w = curW();
  if (w.pets.length >= cap(G.cw)) { toast('🚫', 'Nessun posto libero!'); return; }
  if (!freeOne) { const c = eggCost(); if (G.coins < c) { SFX.bad(); toast('🙁', 'Non hai abbastanza ossi!'); return; } G.coins -= c; }
  const p = spawnEgg(G.cw, []); if (!p) return;
  G.sel = w.pets.indexOf(p); closeModal(); SFX.happy(); say('Un nuovo uovo! 🥚', 2500); renderHUD(); save();
}

/* ---------- eredità ---------- */
function heirOptions(pd) {
  const opts = [], gk = pick(GENE_KEYS);
  opts.push({ e: GENES[gk][0], n: `Dono: ${GENES[gk][1]} +1`, d: 'Il prossimo uovo parte con questo gene aumentato.', bonus: { gene: gk } });
  const tr = pd.traits.length ? pick(pd.traits) : pick(Object.keys(TRAITS));
  opts.push({ e: TRAITS[tr][0], n: `Tratto: ${TRAITS[tr][1]}`, d: TRAITS[tr][2] + ' Passa al prossimo uovo.', bonus: { trait: tr } });
  opts.push({ e: '🦴', n: '+60 ossi', d: 'Un piccolo tesoretto di famiglia.', fn: () => { G.coins += 60; } });
  const M = MATS[WORLDS[pd.world].mat];
  opts.push({ e: M[0], n: `+5 ${M[1]}`, d: 'Materiale per aprire nuovi mondi.', fn: () => addMat(WORLDS[pd.world].mat, 5) });
  const un = Object.keys(ITEMS).filter(k => !G.owned[k]); if (un.length) { const k = pick(un); opts.push({ e: ITEMS[k].e, n: `Cimelio: ${ITEMS[k].n}`, d: 'Un accessorio che il tuo cane custodiva.', fn: () => { G.owned[k] = 1; } }); }
  opts.push({ e: '💛', n: '+2 Cuori d\'oro', d: 'Per l\'Albero dell\'Eredità.', fn: () => { G.meta.essence += 2; } });
  const keep = opts.slice(0, 2), rest = opts.slice(2).sort(() => Math.random() - .5);
  return [keep[Math.floor(Math.random() * 2)], ...rest.slice(0, 2)].sort(() => Math.random() - .5);
}
let heirOpts = [];
function openHeirModal(pd) {
  heirOpts = heirOptions(pd);
  const gl = GENE_KEYS.filter(k => pd.genes[k]).map(k => `${GENES[k][0]} ${GENES[k][1]} ${pd.genes[k]}`).join(' · ') || 'nessun gene speciale';
  openModal('🌈 Il Ponte dell\'Arcobaleno', `<div class="center"><div class="big">👼🐕</div>
    <p><b>${esc(pd.name)}</b> (${SPECIES[pd.species || 'cane'].n}, ${FORMS[pd.form].n}) ha vissuto <b>${pd.days} giorni</b> in ${WORLDS[pd.world].e} ${WORLDS[pd.world].n} e saluta serenamente. Grazie per averlo accompagnato! 💛</p>
    <div class="kv" style="text-align:left"><span>Cuori d'oro guadagnati</span><span>💛 +${pd.ess}</span><span>Qualità della vita</span><span>${pd.q}/100</span><span>Geni trasmessi</span><span style="font-size:12px">${gl}</span></div>
    <div class="sec">Scegli cosa lasciare in eredità</div></div>
    <div class="grid">${heirOpts.map((o, i) => `<button class="item" onclick="chooseHeir(${i})"><div class="em">${o.e}</div><b>${o.n}</b><small>${o.d}</small></button>`).join('')}</div>`, true);
}
function chooseHeir(i) {
  const pd = G.pending.shift(), o = heirOpts[i]; if (!pd || !o) return;
  const h = G.heir || { genes: rgenes(), traits: [], bonus: [], coat: null, gen: 0 };
  GENE_KEYS.forEach(k => { h.genes[k] = Math.max(h.genes[k] || 0, pd.genes[k] || 0); });
  h.coat = pd.coat; h.gen = Math.max(h.gen, pd.gen);
  if (o.bonus) h.bonus.push(o.bonus); if (o.fn) o.fn();
  G.heir = h; SFX.happy(); closeModal(true); save(); renderHUD();
  if (!allPets().length) { const p = spawnEgg(G.cw, []); if (p) { G.sel = 0; say('Un nuovo uovo, e un nuovo inizio… 🥚', 4000); } }
  checkAch();
}

/* ---------- Albero dell'Eredità ---------- */
function openTree() {
  const e = availEss();
  const cards = TREE.map(n => {
    const lv = treeLv(n.id), maxed = lv >= n.max, c = maxed ? 0 : n.cost(lv);
    return `<button class="item ${maxed || e < c ? 'dis' : ''}" onclick="buyTree('${n.id}')"><div class="em">${n.e}</div><b>${n.n} <small style="display:inline">${lv}/${n.max}</small></b><small>${n.d}</small>${maxed ? '<span class="own">MAX</span>' : `<span class="price">💛 ${c}</span>`}</button>`;
  }).join('');
  openModal(`✨ Albero dell'Eredità · 💛 ${e}`, `<p class="hint" style="margin-top:0">Ogni cane che arriva al Ponte dell'Arcobaleno lascia <b>Cuori d'oro</b>, più o meno in base alla qualità della sua vita. Spendili qui: i potenziamenti sono <b>permanenti</b> per tutte le vite future.</p>
    <div class="kv" style="margin-bottom:10px"><span>Cani nati</span><span>${G.meta.born}</span><span>Cresciuti</span><span>${G.meta.adults}</span><span>Congedati</span><span>${G.meta.passed}</span><span>Leggende</span><span>${G.meta.legends}</span></div><div class="grid">${cards}</div>`);
}
function buyTree(id) {
  const n = TREE.find(x => x.id === id), lv = treeLv(id); if (lv >= n.max) return;
  const c = n.cost(lv); if (availEss() < c) { SFX.bad(); toast('🙁', 'Cuori d\'oro insufficienti'); return; }
  G.meta.spent += c; G.meta.tree[id] = lv + 1; SFX.evolve(); checkAch(); save(); renderHUD();
  const sc = $('#modalBody').scrollTop; openTree(); $('#modalBody').scrollTop = sc;
}

/* ---------- scheda cane (geni, tratti) ---------- */
function petCard(p) {
  const genes = GENE_KEYS.map(k => `<span>${GENES[k][0]} ${GENES[k][1]}</span><span>${'◆'.repeat(p.genes[k])}${'◇'.repeat(GENE_MAX - p.genes[k])}</span>`).join('');
  const tr = p.traits.length ? p.traits.map(t => `<div class="tomb">${TRAITS[t][0]} <b>${TRAITS[t][1]}</b> — ${TRAITS[t][2]}</div>`).join('') : '<small>Nessun tratto speciale (può svilupparne con le mutazioni).</small>';
  return `<div class="sec">Geni ereditari</div><div class="kv">${genes}</div><div class="sec">Tratti</div>${tr}`;
}

/* ---------- diario delle esplorazioni (sempre consultabile) ---------- */
let expLogFilter = 'all';
function openExpLog(f) {
  if (f) expLogFilter = f;
  const log = (G.expLog || []).filter(r => expLogFilter === 'all' || r.world === expLogFilter);
  // spedizioni in corso
  const away = []; for (const [wid, w] of Object.entries(G.worlds)) w.pets.forEach(p => { if (p.exp) away.push({ p, wid }); });
  const tot = { n: log.length, coins: 0, rare: 0, mats: {} };
  log.forEach(r => { tot.coins += r.coins || 0; tot.rare += r.rare || 0; if (r.matId) tot.mats[r.matId] = (tot.mats[r.matId] || 0) + (r.mat || 0); });
  const matTxt = Object.entries(tot.mats).map(([k, v]) => `${MATS[k][0]} ${v}`).join(' · ') || '—';
  const worlds = Object.keys(G.worlds);
  const filt = [['all', '🌍 Tutti']].concat(worlds.map(k => [k, WORLDS[k].e])).map(([k, l]) => `<button class="gtab ${expLogFilter === k ? 'on' : ''}" onclick="openExpLog('${k}')" title="${k === 'all' ? 'Tutti' : WORLDS[k].n}">${l}</button>`).join('');
  const fmt = t => { const d = new Date(t), td = new Date(); const same = d.toDateString() === td.toDateString(); return (same ? 'oggi' : d.toLocaleDateString('it-IT', { day: '2-digit', month: 'short' })) + ' ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); };
  const awayHtml = away.length ? `<div class="sec">In corso</div>${away.map(({ p, wid }) => { const x = EXPED.find(e => e.id === p.exp.tier); return `<div class="tomb">${SPECIES[p.species].e} <b>${esc(p.name)}</b> · ${x.e} ${x.n} · ${WORLDS[p.exp.world || wid].e} · torna tra <b>${fmtMs(p.exp.t0 + p.exp.dur - Date.now())}</b></div>`; }).join('')}` : '';
  const rows = log.map(r => { const x = EXPED.find(e => e.id === r.tier) || EXPED[0]; return `<div class="tomb" style="display:block"><div><b>${SPECIES[r.sp] ? SPECIES[r.sp].e : '🐶'} ${esc(r.name)}</b> · ${x.e} ${x.n} · ${WORLDS[r.world] ? WORLDS[r.world].e + ' ' + WORLDS[r.world].n : ''} <small style="opacity:.6;float:right">${fmt(r.t)}</small></div>${r.loot.map(l => `<div style="font-size:12px;${l.startsWith('✨') ? 'color:#b36b00;font-weight:800' : ''}">${l}</div>`).join('')}</div>`; }).join('') || '<p class="hint center">Nessuna esplorazione registrata. Manda qualcuno con 🧭 Esplora!</p>';
  openModal('📜 Diario delle esplorazioni', `<div class="gtabs">${filt}</div>
    <div class="kv" style="margin:8px 0"><span>Esplorazioni</span><span>${tot.n}</span><span>Ossi portati</span><span>🦴 ${tot.coins}</span><span>Materiali</span><span>${matTxt}</span><span>Oggetti rari</span><span>✨ ${tot.rare}</span></div>
    ${awayHtml}<div class="sec">Resoconti</div>${rows}
    <p class="hint">Gli ultimi 150 resoconti sono conservati nel salvataggio.</p>`);
}
