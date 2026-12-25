'use strict';
/* ============================================================
   INTERFACCIA: HUD, bolle, toast, modali, negozio, info
   ============================================================ */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- bolla di dialogo ---------- */
let bubbleT = null;
function say(txt, ms = 3000) {
  const b = $('#bubble'); b.textContent = txt; b.classList.add('show');
  clearTimeout(bubbleT); bubbleT = setTimeout(() => b.classList.remove('show'), ms);
}
function toast(em, html) {
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `<span class="em">${em}</span><span>${html}</span>`;
  $('#toasts').appendChild(t);
  setTimeout(() => t.classList.add('out'), 3200); setTimeout(() => t.remove(), 3700);
}
function flash(ms = 800) { const f = $('#flash'); f.classList.add('on'); setTimeout(() => f.classList.remove('on'), ms * .35); }

/* ---------- modale ---------- */
let modalLocked = false;
function openModal(title, html, lock = false) {
  $('#modalTitle').textContent = title; $('#modalBody').innerHTML = html;
  $('#modal').hidden = false; modalLocked = lock; $('#modalClose').style.display = lock ? 'none' : '';
  $('#modalBody').scrollTop = 0;
}
function closeModal(force) { if (modalLocked && !force) return; $('#modal').hidden = true; modalLocked = false; }
const modalOpen = () => !$('#modal').hidden;

/* ---------- HUD ---------- */
const STATS = [['full', '🍖', 'Sazietà'], ['happy', '😊', 'Felicità'], ['energy', '⚡', 'Energia'], ['hyg', '🧼', 'Igiene'], ['health', '❤️', 'Salute']];
function buildStats() {
  $('#stats').innerHTML = STATS.map(([k, e, l]) => `<div class="stat" data-k="${k}"><div class="ic">${e}</div><div class="lb">${l}</div><div class="bar"><i></i></div></div>`).join('');
}
let lastHud = '', lastHerd = '';
const moodEmoji = p => p.stage === 0 ? '🥚' : p.exp ? '🧭' : p.sleeping ? '😴' : p.sick ? '🤒' : ({ happy: '😊', sad: '😢', tired: '🥱', neutral: '🙂' }[getMood(p)] || '🙂');
function renderHUD() {
  if (!G || !G.worlds) return;
  const w = curW(), p = G.pet, W_ = WORLDS[G.cw];
  $('#worldBtn').textContent = `${W_.e} ${W_.n} ▾`;
  $('#coinChip').textContent = '🦴 ' + G.coins; $('#essChip').textContent = '💛 ' + availEss();
  $('#btnSound').classList.toggle('off', !G.sound); $('#btnMusic').classList.toggle('off', !G.music);
  // mandria
  const herd = w.pets.map((q, i) => `<button class="hchip ${i === G.sel ? 'on' : ''}" data-i="${i}">${moodEmoji(q)} <b>${esc(q.name)}</b>${q.exp ? `<small>${fmtMs(q.exp.t0 + q.exp.dur - Date.now())}</small>` : q.stage === 0 ? '<small>uovo</small>' : `<small>${SPECIES[q.species].e} ${q.stage === 3 ? FORMS[q.form].n : STAGES[q.stage]}</small>`}${q.wish ? '<i class="wd">!</i>' : ''}</button>`).join('') + `<span class="hcap">${w.pets.length}/${cap(G.cw)}</span>`;
  if (herd !== lastHerd) { lastHerd = herd; $('#herd').innerHTML = herd; }
  STATS.forEach(([k]) => {
    const el = $(`.stat[data-k="${k}"]`); if (!el) return;
    const v = !p ? 0 : p.stage === 0 ? 100 : p[k]; el.querySelector('i').style.width = v + '%';
    el.classList.toggle('low', !!p && v < 25 && p.stage > 0); el.classList.toggle('mid', v >= 25 && v < 50);
  });
  const ch = [], h = hourNow(); ch.push(weather === 'rain' ? '🌧️' : (h >= 21 || h < 7) ? '🌙' : weather === 'cloud' ? '⛅' : '☀️');
  if (p && p.stage > 0) {
    if (p.sleeping) ch.push('😴'); if (p.sick) ch.push('🤒');
    if (p.full < 30) ch.push('🍖'); if (p.hyg < 30) ch.push('🧼'); if (p.happy < 30) ch.push('💔'); if (p.energy < 25 && !p.sleeping) ch.push('💤');
    if (p.wish) ch.push('W' + WISH[p.wish.t][0]);
    ch.push('L💕' + Math.round(p.love));
  }
  const sig = ch.join('|'); if (sig !== lastHud) {
    lastHud = sig; $('#status').innerHTML = ch.map(c => c[0] === 'W' ? `<span class="chip blink" title="Desiderio">${c.slice(1)}❓</span>` : c[0] === 'L' ? `<span class="chip" style="font-size:11px;font-weight:900">${c.slice(1)}</span>` : `<span class="chip">${c}</span>`).join('');
  }
  updateActionStates();
}

/* ---------- barra azioni ---------- */
const ACTIONS = [
  { id: 'feed', e: '🍖', l: 'Cibo', c: '#ffb347', fn: () => openFood() },
  { id: 'play', e: '🎾', l: 'Gioca', c: '#4dabf7', fn: () => openPlay() },
  { id: 'walk', e: '🦮', l: 'Passeggio', c: '#69db7c', fn: () => startWalk() },
  { id: 'trick', e: '🎓', l: 'Trucchi', c: '#b388ff', fn: () => openTricks() },
  { id: 'bath', e: '🛁', l: 'Bagno', c: '#38d9a9', fn: () => bath() },
  { id: 'clean', e: '🧹', l: 'Pulisci', c: '#a9895a', fn: () => cleanPoops(), badge: () => curW().poops.length },
  { id: 'med', e: '💊', l: 'Cura', c: '#ff6b6b', fn: () => medicine(), badge: () => G.inv.med },
  { id: 'light', e: '💡', l: 'Dormi', c: '#ffd93d', fn: () => toggleLight() },
  { id: 'explore', e: '🧭', l: 'Esplora', c: '#20c997', fn: () => openExpedition() },
  { id: 'nest', e: '🪺', l: 'Nido', c: '#ffa8a8', fn: () => openNest() },
  { id: 'map', e: '🗺️', l: 'Mondi', c: '#9775fa', fn: () => openMap() },
  { id: 'coddle', e: '💞', l: 'Coccole', c: '#ff8fab', fn: () => coddleAll() },
  { id: 'shop', e: '🛒', l: 'Negozio', c: '#f06595', fn: () => openShop() },
  { id: 'tree', e: '✨', l: 'Eredità', c: '#ffd43b', fn: () => openTree(), badge: () => availEss() },
  { id: 'coll', e: '📔', l: 'Collezione', c: '#ff9f43', fn: () => openAlbum() },
  { id: 'info', e: '📋', l: 'Scheda', c: '#74c0fc', fn: () => openInfo() },
];
const FREE_ACTS = ['shop', 'coll', 'info', 'map', 'nest', 'tree'];
function renderActions() {
  $('#actions').innerHTML = ACTIONS.map(a => `<button class="act" data-a="${a.id}" style="--c:${a.c}"><span class="e">${a.e}</span><span class="l">${a.l}</span></button>`).join('');
  $$('#actions .act').forEach(b => b.addEventListener('click', () => { audio(); SFX.tap(); if (b.classList.contains('dis')) { return; } ACTIONS.find(a => a.id === b.dataset.a).fn(); }));
  updateActionStates();
}
function anyUnlockable() { return WORLD_ORDER.some(k => !G.worlds[k] && reqStatus(k).ok); }
function updateActionStates() {
  if (!G || !G.worlds) return;
  const p = G.pet;
  ACTIONS.forEach(a => {
    const b = $(`.act[data-a="${a.id}"]`); if (!b) return;
    let dis = false;
    if (MODE !== 'room' || evolving) dis = !['info', 'ach', 'coll'].includes(a.id);
    else if (!p) dis = !FREE_ACTS.includes(a.id) && a.id !== 'clean';
    else if (p.stage === 0) dis = !FREE_ACTS.includes(a.id) && !['clean', 'coddle'].includes(a.id);
    else if (p.exp) dis = !FREE_ACTS.includes(a.id) && !['clean', 'coddle', 'explore'].includes(a.id);
    else if (p.sleeping) dis = !['light', 'clean', 'coddle', ...FREE_ACTS].includes(a.id);
    b.classList.toggle('dis', dis);
    if (a.id === 'light') { b.querySelector('.e').textContent = p && p.sleeping ? '☀️' : '💡'; b.querySelector('.l').textContent = p && p.sleeping ? 'Sveglia' : 'Dormi'; }
    let badge = b.querySelector('.badge'), n = a.badge ? a.badge() : 0;
    if (a.id === 'med' && !p) n = 0;
    if (n > 0) { if (!badge) { badge = document.createElement('span'); badge.className = 'badge'; b.appendChild(badge); } badge.textContent = n; badge.style.background = a.id === 'med' ? '#4dabf7' : a.id === 'tree' ? '#e6a700' : ''; }
    else if (badge) badge.remove();
    const pulse = p && p.stage > 0 && !p.sleeping && ((a.id === 'clean' && curW().poops.length >= 2) || (a.id === 'med' && p.sick && G.inv.med > 0) || (a.id === 'light' && p.energy < 20) || (a.id === 'bath' && p.hyg < 25))
      || (a.id === 'map' && anyUnlockable()) || (a.id === 'tree' && availEss() >= 2) || (a.id === 'feed' && curW().bowl === 0 && p && p.full < 40);
    b.classList.toggle('pulse', !!pulse && !dis);
  });
}

/* ---------- modali di gioco ---------- */
function openFood() {
  if (!canAct()) return;
  const cards = Object.entries(FOODS).map(([id, f]) => {
    const n = id === 'croc' ? '∞' : G.inv[id];
    return `<button class="item ${id !== 'croc' && !G.inv[id] ? 'dis' : ''}" onclick="closeModal();feed('${id}')"><div class="em">${f.e}</div><b>${f.n}</b><small>${f.d}</small><small>🍖+${f.full}${f.happy ? ' 😊+' + f.happy : ''}${f.hp ? ' ❤️+' + f.hp : ''}</small><span class="own">x ${n}</span></button>`;
  }).join('');
  const w = curW();
  openModal('🍖 Cosa mangiamo?', `<div class="tomb" style="justify-content:space-between">🥣 Ciotola del mondo: <b>${w.bowl}/${bowlMax()}</b> porzioni <button class="btn small" onclick="fillBowl();openFood()">Riempi</button></div><p class="hint" style="margin-top:0">I cani mangiano da soli dalla ciotola quando hanno fame. Qui scegli uno spuntino speciale per il cane selezionato.</p><div class="grid">${cards}</div><p class="hint">Fai attenzione: il junk food fa ingrassare… e a volte vien mal di pancia! Altri cibi nel 🛒 Negozio.</p>`);
}
function openPlay() {
  if (!canAct()) return;
  const b = G.st.best;
  openModal('🎾 A cosa giochiamo?', `<div class="grid">
    <button class="item" onclick="closeModal();playBall()"><div class="em">🎾</div><b>Pallina</b><small>Una partitella veloce</small><span class="own">gratis</span></button>
    <button class="item" onclick="startCatch()"><div class="em">🏀</div><b>Prendi al volo</b><small>Cattura ossi, evita i peperoncini · ←/→ o trascina</small><span class="own">record ${b.catch}</span></button>
    <button class="item" onclick="startSimon()"><div class="em">🐾</div><b>Simon Zampa</b><small>Ripeti la sequenza di suoni</small><span class="own">record ${b.simon}</span></button>
    <button class="item" onclick="startCups()"><div class="em">🥤</div><b>Dov'è l'osso?</b><small>Segui il bicchiere giusto</small><span class="own">record ${b.cups}</span></button>
  </div><p class="hint">Giocare costa energia ma rende felici e fa guadagnare 🦴 ossi!</p>`);
}
function stars(n) { return '⭐'.repeat(n) + '▫️'.repeat(3 - n); }
function openTricks() {
  if (!canAct()) return;
  const p = G.pet;
  const rows = Object.entries(TRICKS).map(([id, t]) => `<div class="ach"><span class="em">${t.e}</span><div style="flex:1"><b>${t.n}</b><small>${stars(p.tricks[id])}</small></div>
    <button class="btn small alt" ${p.tricks[id] >= 3 ? 'disabled style="opacity:.4"' : ''} onclick="closeModal();trainTrick('${id}')">Allena</button>
    <button class="btn small" ${p.tricks[id] < 1 ? 'disabled style="opacity:.4"' : ''} onclick="closeModal();showTrick('${id}')">Esibisci</button></div>`).join('');
  openModal('🎓 Addestramento', `<div class="kv" style="margin-bottom:10px"><span>Disciplina</span><span>${Math.round(p.disc)}/100</span></div>${rows}<p class="hint">Più è alta la disciplina, più è facile imparare. Sgrida i capricci per aumentarla! Allenarsi costa energia.</p>`);
}

/* ---------- negozio ---------- */
let shopTab = 'food';
function openShop(tab) {
  if (tab) shopTab = tab;
  const tabs = [['food', '🍖 Cibo'], ['med', '💊 Salute'], ['head', '🎩 Testa'], ['face', '🕶️ Viso'], ['neck', '🎀 Collo']];
  let body = '';
  const price = c => `<span class="price">🦴 ${c}</span>`;
  if (shopTab === 'food') body = Object.entries(FOODS).filter(([id]) => id !== 'croc').map(([id, f]) => `<button class="item" onclick="shopBuy('food','${id}')"><div class="em">${f.e}</div><b>${f.n}</b><small>${f.d}</small><small>Ne hai: ${G.inv[id]}</small>${price(f.cost)}</button>`).join('');
  else if (shopTab === 'med') body = `<button class="item" onclick="shopBuy('med','med')"><div class="em">💊</div><b>Medicina</b><small>Cura la malattia e ridà salute</small><small>Ne hai: ${G.inv.med}</small>${price(10)}</button>`;
  else body = Object.entries(ITEMS).filter(([, it]) => it.slot === shopTab).map(([id, it]) => {
    const own = G.owned[id], eq = !!G.pet && G.pet.equip[it.slot] === id;
    return `<button class="item ${eq ? 'eq' : ''}" onclick="${own ? `shopEquip('${id}')` : `shopBuy('item','${id}')`}"><div class="em">${it.e}</div><b>${it.n}</b><small>${SLOT_NAMES[it.slot]}</small>${own ? '<span class="own">' + (eq ? '✔ indossato' : 'Indossa') + '</span>' : price(it.cost)}</button>`;
  }).join('');
  openModal('🛒 Negozio · 🦴 ' + G.coins, `<div class="tabs">${tabs.map(([k, l]) => `<button class="tab ${k === shopTab ? 'on' : ''}" onclick="openShop('${k}')">${l}</button>`).join('')}</div><div class="grid">${body}</div>
    <p class="hint">Gli accessori sono tuoi per sempre e si indossano sul cane selezionato${G.pet ? ' (' + esc(G.pet.name) + ')' : ''}. Tocca di nuovo per toglierli.</p>`);
  const kept = $('#modalBody').scrollTop;
}
function shopBuy(kind, id) {
  const sc = $('#modalBody').scrollTop;
  if (buy(kind, id)) {
    if (kind === 'item' && G.pet) { G.pet.equip[ITEMS[id].slot] = id; say('Che stile! ' + ITEMS[id].e, 2500); burst('star', px(G.pet), GY - 40, 6, 36); }
    openShop(); $('#modalBody').scrollTop = sc;
  }
}
function shopEquip(id) { const sc = $('#modalBody').scrollTop; equip(id); if (G.pet && G.pet.equip[ITEMS[id].slot] === id) { say('Che stile! ' + ITEMS[id].e, 2000); burst('star', px(G.pet), GY - 40, 5, 30); } openShop(); $('#modalBody').scrollTop = sc; }

/* ---------- medaglie / info ---------- */
function openAch() {
  const ids = Object.keys(ACHS), n = ids.filter(i => G.ach[i]).length;
  openModal(`🏆 Medaglie ${n}/${ids.length}`, ids.map(i => { const a = ACHS[i], ok = G.ach[i]; return `<div class="ach ${ok ? '' : 'lock'}"><span class="em">${ok ? a[0] : '🔒'}</span><div><b>${a[1]}</b><small>${a[2]}</small></div></div>`; }).join(''));
}
function openInfo() {
  const p = G.pet;
  let petPart = '<p class="center">Nessun cane selezionato. Prendi un uovo dal 🪺 Nido!</p>';
  if (p) {
    const F = FORMS[p.form], d = ageDays(p), life = p.life || LIFE_BASE;
    const kg = (1.5 + p.stage * 3 + p.fat * .12).toFixed(1), fatLbl = p.fat < 22 ? 'Magrolino' : p.fat < 58 ? 'In forma' : p.fat < 70 ? 'Un po\' tondo' : 'Palla di pelo';
    const next = p.stage === 0 ? 'Si schiude toccandolo o aspettando' : p.stage < 4 ? `Prossima evoluzione tra ${Math.max(0, STAGE_DAYS[p.stage + 1] - d).toFixed(1)} giorni` : `Congedo previsto verso i ${life.toFixed(0)} giorni`;
    petPart = `<div class="center"><div class="big">${p.stage === 0 ? '🥚' : p.stage === 3 && p.species === 'cane' ? F.e : p.species !== 'cane' ? SPECIES[p.species].e : ['', '🐶', '🐕', '🐕‍🦺', '🦮'][p.stage]}</div>
      <b>${esc(p.name)} · ${SPECIES[p.species].n} · ${STAGES[p.stage]}${p.stage === 3 ? ' · ' + F.n : ''}</b>${p.stage === 3 ? `<br><small>${F.d}</small>` : ''}<br><small>${next}</small></div>
      <div class="kv" style="margin-top:10px"><span>Età</span><span>${d.toFixed(1)} giorni</span><span>Generazione</span><span>#${p.gen}${p.parents ? ' (figlio di ' + p.parents.map(esc).join(' & ') + ')' : ''}</span>
      <span>Affetto</span><span>💕 ${Math.round(p.love)}/100</span><span>Peso</span><span>${kg} kg · ${fatLbl}</span><span>Mantello</span><span>${p.coat ? (COATS[p.coat] ? '✨ ' + p.coat : 'tinta del mondo') : 'classico'}</span><span>Desideri esauditi</span><span>${p.wishes}</span></div>
      ${petCard(p)}
      <div class="row" style="margin-top:8px"><button class="btn small alt" onclick="renamePet()">✏️ Rinomina</button></div>`;
  }
  openModal('📋 Scheda', `${petPart}
    <div class="row"><button class="btn small" onclick="openGuide()">❓ Come si gioca</button><button class="btn small alt" onclick="openAlbum()">📔 Collezione</button><button class="btn small alt" onclick="openAch()">🏆 Medaglie</button><button class="btn small alt" onclick="openExpLog()">📜 Diario esplorazioni</button></div>
    <div class="sec">La tua dinastia</div>
    <div class="kv"><span>Cani nati</span><span>${G.meta.born}</span><span>Cresciuti</span><span>${G.meta.adults}</span><span>Congedati</span><span>${G.meta.passed}</span><span>Leggende</span><span>${G.meta.legends}</span><span>Vita più lunga</span><span>${G.meta.bestDays} giorni</span><span>Ossi guadagnati</span><span>🦴 ${G.st.earned}</span>
    <span>Pasti</span><span>${G.st.meals}</span><span>Coccole</span><span>${G.st.pets}</span><span>Esplorazioni</span><span>${G.st.expeds}</span><span>Minigiochi</span><span>${G.st.games}</span></div>
    <div class="sec">Impostazioni</div>
    <div class="row"><button class="btn small alt" onclick="G.sound=!G.sound;save();renderHUD();openInfo()">${G.sound ? '🔊 Suoni: ON' : '🔇 Suoni: OFF'}</button>
    <button class="btn small alt" onclick="setMusic(!G.music);save();renderHUD();openInfo()">${G.music ? '🎵 Musica: ON' : '🎵 Musica: OFF'}</button></div>
    ${syncPanel()}
    <div class="sec">Diario</div>${G.log.slice(0, 8).map(l => `<div class="tomb"><small>${new Date(l.t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</small> ${esc(l.txt)}</div>`).join('') || '<small>Ancora nulla…</small>'}
    ${G.memorial.length ? `<div class="sec">Ponte dell'Arcobaleno 🌈</div>${G.memorial.map(g => `<div class="tomb">🌈 <b>${esc(g.name)}</b> — ${FORMS[g.form].n}, ${g.days} giorni, ${WORLDS[g.world] ? WORLDS[g.world].e : ''} (+${g.ess}💛)</div>`).join('')}` : ''}
    <div class="sec">Zona pericolosa</div><button class="btn small gray" onclick="resetAll()">Ricomincia da zero</button>`);
}
function renamePet() {
  if (!G.pet) return;
  openModal('✏️ Nuovo nome', `<input class="input" id="nameIn" maxlength="12" value="${esc(G.pet.name)}"><div class="center" style="margin-top:12px"><button class="btn" onclick="applyName()">Salva</button></div>`);
  setTimeout(() => $('#nameIn').select(), 50);
}
function applyName() { const v = $('#nameIn').value.trim().slice(0, 12); if (v) { G.pet.name = v; save(); renderHUD(); } closeModal(); }
function resetAll() {
  openModal('⚠️ Sicuro?', `<p>Cancellerai il cane, gli ossi, gli accessori e le medaglie. Non si può annullare.</p>
    <button class="btn gray" onclick="openInfo()">Annulla</button><button class="btn" onclick="localStorage.removeItem('${KEY}');location.reload()">Sì, ricomincia</button>`);
}

/* ---------- primo avvio ---------- */
function openIntro() {
  openModal('🐾 Benvenuto in Tamacane!', `<div class="center"><div class="big">🥚</div>
    <p>Hai trovato un uovo misterioso. Qui non devi stare dietro al tuo cane come a un figlio: <b>vive da solo</b>, mangia dalla ciotola, dorme, gioca. Tu coccola, esplora, fai crescere la famiglia e <b>sblocca nuovi mondi</b>.</p>
    <p class="hint">Ogni vita finisce serenamente al Ponte dell'Arcobaleno… e lascia un'eredità ai cuccioli futuri. 🌈</p>
    <p><b>Come lo chiami?</b></p><input class="input" id="nameIn" maxlength="12" value="${pick(NAMES)}">
    <div style="margin-top:14px"><button class="btn" onclick="startGame()">Scalda l'uovo! 🥚</button></div></div>`, true);
}
function startGame() {
  const v = ($('#nameIn').value || 'Bau').trim().slice(0, 12) || 'Bau';
  closeModal(true); spawnEgg('prato', [], false, v); G.sel = 0; MODE = 'room';
  renderHUD(); renderActions(); save(); V.nextThink = performance.now() + 9000; G.guideSeen = true; openGuide();
}
