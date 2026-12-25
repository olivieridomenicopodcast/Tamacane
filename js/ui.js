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
let lastHud = '';
function renderHUD() {
  const p = G.pet; if (!p) return;
  STATS.forEach(([k]) => {
    const el = $(`.stat[data-k="${k}"]`); if (!el) return;
    const v = p.stage === 0 ? 100 : p[k]; el.querySelector('i').style.width = v + '%';
    el.classList.toggle('low', v < 25 && p.stage > 0); el.classList.toggle('mid', v >= 25 && v < 50);
  });
  const F = FORMS[p.form], d = ageDays(p);
  $('#petName').textContent = p.name;
  $('#stageChip').textContent = G.dead ? '😇 In cielo' : p.stage === 3 ? F.n : p.stage === 2 ? 'Giovane' : STAGES[p.stage];
  $('#dayChip').textContent = p.stage === 0 ? 'Uovo' : 'Giorno ' + (Math.floor(d) + 1);
  $('#coinChip').textContent = '🦴 ' + G.coins;
  $('#btnSound').classList.toggle('off', !G.sound); $('#btnMusic').classList.toggle('off', !G.music);
  // chip di stato
  const ch = [];
  const h = hourNow(); ch.push(weather === 'rain' ? '🌧️' : (h >= 21 || h < 7) ? '🌙' : weather === 'cloud' ? '⛅' : '☀️');
  if (!G.dead && p.stage > 0) {
    if (p.sleeping) ch.push('😴');
    if (p.sick) ch.push('🤒');
    if (p.full < 30) ch.push('🍖'); if (p.hyg < 30 || p.poops.length >= 2) ch.push('🧼'); if (p.happy < 30) ch.push('💔'); if (p.energy < 25 && !p.sleeping) ch.push('💤');
    if (p.call) ch.push('❗');
  }
  const sig = ch.join('') + (p.call ? '1' : '0'); if (sig !== lastHud) {
    lastHud = sig; $('#status').innerHTML = ch.map(c => `<span class="chip${c === '❗' ? ' blink' : ''}">${c}</span>`).join('');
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
  { id: 'clean', e: '🧹', l: 'Pulisci', c: '#a9895a', fn: () => cleanPoops(), badge: () => G.pet.poops.length },
  { id: 'med', e: '💊', l: 'Cura', c: '#ff6b6b', fn: () => medicine(), badge: () => G.inv.med },
  { id: 'scold', e: '📢', l: 'Sgrida', c: '#ff922b', fn: () => scold() },
  { id: 'light', e: '💡', l: 'Luce', c: '#ffd93d', fn: () => toggleLight() },
  { id: 'shop', e: '🛒', l: 'Negozio', c: '#f06595', fn: () => openShop() },
  { id: 'ach', e: '🏆', l: 'Medaglie', c: '#ffc233', fn: () => openAch() },
  { id: 'info', e: '📋', l: 'Info', c: '#74c0fc', fn: () => openInfo() },
];
const ALWAYS = ['shop', 'ach', 'info'];
function renderActions() {
  $('#actions').innerHTML = ACTIONS.map(a => `<button class="act" data-a="${a.id}" style="--c:${a.c}"><span class="e">${a.e}</span><span class="l">${a.l}</span></button>`).join('');
  $$('#actions .act').forEach(b => b.addEventListener('click', () => { audio(); SFX.tap(); ACTIONS.find(a => a.id === b.dataset.a).fn(); }));
  updateActionStates();
}
function updateActionStates() {
  const p = G.pet; if (!p) return;
  ACTIONS.forEach(a => {
    const b = $(`.act[data-a="${a.id}"]`); if (!b) return;
    let dis = false;
    if (G.dead) dis = a.id !== 'info' && a.id !== 'ach';
    else if (p.stage === 0) dis = !ALWAYS.includes(a.id);
    else if (MODE !== 'room' || evolving) dis = !ALWAYS.includes(a.id);
    else if (p.sleeping) dis = !['light', 'clean', ...ALWAYS].includes(a.id);
    b.classList.toggle('dis', dis);
    if (a.id === 'light') { b.querySelector('.e').textContent = p.sleeping ? '☀️' : '💡'; b.querySelector('.l').textContent = p.sleeping ? 'Sveglia' : 'Dormi'; }
    let badge = b.querySelector('.badge'), n = a.badge && p.stage > 0 && !G.dead ? a.badge() : 0;
    if (n > 0) { if (!badge) { badge = document.createElement('span'); badge.className = 'badge'; b.appendChild(badge); } badge.textContent = n; badge.style.background = a.id === 'med' ? '#4dabf7' : ''; }
    else if (badge) badge.remove();
    const pulse = (a.id === 'clean' && p.poops.length >= 2) || (a.id === 'med' && p.sick && G.inv.med > 0) || (a.id === 'feed' && p.full < 25 && !p.sleeping) || (a.id === 'light' && p.energy < 20 && !p.sleeping) || (a.id === 'bath' && p.hyg < 25 && !p.sleeping);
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
  openModal('🍖 Cosa mangiamo?', `<div class="grid">${cards}</div><p class="hint">Fai attenzione: il junk food fa ingrassare… e a volte vien mal di pancia! Altri cibi nel 🛒 Negozio.</p>`);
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
  const tabs = [['food', '🍖 Cibo'], ['med', '💊 Salute'], ['head', '🎩 Testa'], ['face', '🕶️ Viso'], ['neck', '🎀 Collo'], ['room', '🏠 Stanze']];
  let body = '';
  const price = c => `<span class="price">🦴 ${c}</span>`;
  if (shopTab === 'food') body = Object.entries(FOODS).filter(([id]) => id !== 'croc').map(([id, f]) => `<button class="item" onclick="shopBuy('food','${id}')"><div class="em">${f.e}</div><b>${f.n}</b><small>${f.d}</small><small>Ne hai: ${G.inv[id]}</small>${price(f.cost)}</button>`).join('');
  else if (shopTab === 'med') body = `<button class="item" onclick="shopBuy('med','med')"><div class="em">💊</div><b>Medicina</b><small>Cura la malattia e ridà salute</small><small>Ne hai: ${G.inv.med}</small>${price(10)}</button>`;
  else if (shopTab === 'room') body = Object.entries(ROOMS).map(([id, r]) => {
    const own = G.ownedRooms[id], eq = G.room === id;
    return `<button class="item ${eq ? 'eq' : ''}" onclick="${own ? `shopRoom('${id}')` : `shopBuy('room','${id}')`}"><div class="em">${r.e}</div><b>${r.n}</b><small>${eq ? 'In uso' : own ? 'Tocca per usarla' : 'Nuova stanza!'}</small>${own ? '<span class="own">' + (eq ? '✔ attiva' : 'posseduta') + '</span>' : price(r.cost)}</button>`;
  }).join('');
  else body = Object.entries(ITEMS).filter(([, it]) => it.slot === shopTab).map(([id, it]) => {
    const own = G.owned[id], eq = G.equip[it.slot] === id;
    return `<button class="item ${eq ? 'eq' : ''}" onclick="${own ? `shopEquip('${id}')` : `shopBuy('item','${id}')`}"><div class="em">${it.e}</div><b>${it.n}</b><small>${SLOT_NAMES[it.slot]}</small>${own ? '<span class="own">' + (eq ? '✔ indossato' : 'Indossa') + '</span>' : price(it.cost)}</button>`;
  }).join('');
  openModal('🛒 Negozio · 🦴 ' + G.coins, `<div class="tabs">${tabs.map(([k, l]) => `<button class="tab ${k === shopTab ? 'on' : ''}" onclick="openShop('${k}')">${l}</button>`).join('')}</div><div class="grid">${body}</div>
    <p class="hint">Gli accessori acquistati si indossano subito. Tocca di nuovo per toglierli.</p>`);
  const kept = $('#modalBody').scrollTop;
}
function shopBuy(kind, id) {
  const sc = $('#modalBody').scrollTop;
  if (buy(kind, id)) {
    if (kind === 'item') { G.equip[ITEMS[id].slot] = id; say('Che stile! ' + ITEMS[id].e, 2500); burst('star', V.x, GY - 40, 6, 36); }
    if (kind === 'room') { G.room = id; }
    openShop(); $('#modalBody').scrollTop = sc;
  }
}
function shopEquip(id) { const sc = $('#modalBody').scrollTop; equip(id); if (G.equip[ITEMS[id].slot] === id) { say('Che stile! ' + ITEMS[id].e, 2000); burst('star', V.x, GY - 40, 5, 30); } openShop(); $('#modalBody').scrollTop = sc; }
function shopRoom(id) { const sc = $('#modalBody').scrollTop; setRoom(id); openShop(); $('#modalBody').scrollTop = sc; }

/* ---------- medaglie / info ---------- */
function openAch() {
  const ids = Object.keys(ACHS), n = ids.filter(i => G.ach[i]).length;
  openModal(`🏆 Medaglie ${n}/${ids.length}`, ids.map(i => { const a = ACHS[i], ok = G.ach[i]; return `<div class="ach ${ok ? '' : 'lock'}"><span class="em">${ok ? a[0] : '🔒'}</span><div><b>${a[1]}</b><small>${a[2]}</small></div></div>`; }).join(''));
}
function openInfo() {
  const p = G.pet, F = FORMS[p.form], d = ageDays(p);
  const kg = (1.5 + p.stage * 3 + p.fat * .12).toFixed(1);
  const fatLbl = p.fat < 22 ? 'Magrolino' : p.fat < 58 ? 'In forma' : p.fat < 70 ? 'Un po\' tondo' : 'Palla di pelo';
  const next = p.stage < 4 && p.stage > 0 ? `Prossima evoluzione tra ${Math.max(0, STAGE_DAYS[p.stage + 1] - d).toFixed(1)} giorni` : p.stage === 4 ? `Vecchiaia a ${OLD_AGE_DAYS} giorni` : '';
  openModal('📋 ' + esc(p.name), `
    <div class="center"><div class="big">${p.stage === 0 ? '🥚' : p.stage === 3 ? F.e : ['', '🐶', '🐕', '🐕‍🦺', '🦮'][p.stage]}</div>
    <b>${STAGES[p.stage]}${p.stage === 3 ? ' · ' + F.n : ''}</b>${p.stage === 3 ? `<br><small>${F.d}</small>` : ''}<br><small>${next}</small></div>
    <div class="sec">Statistiche</div>
    <div class="kv"><span>Età</span><span>${d.toFixed(1)} giorni</span><span>Generazione</span><span>#${G.gen}</span><span>Peso</span><span>${kg} kg · ${fatLbl}</span>
    <span>Disciplina</span><span>${Math.round(p.disc)}/100</span><span>Errori di cura</span><span>${p.mistakes}</span><span>Ossi guadagnati</span><span>🦴 ${G.st.earned}</span>
    <span>Pasti</span><span>${G.st.meals}</span><span>Coccole</span><span>${G.st.pets}</span><span>Passeggiate</span><span>${G.st.walks}</span><span>Minigiochi</span><span>${G.st.games}</span></div>
    <div class="sec">Impostazioni</div>
    <div class="row"><button class="btn small alt" onclick="renamePet()">✏️ Rinomina</button>
    <button class="btn small alt" onclick="G.sound=!G.sound;save();renderHUD();openInfo()">${G.sound ? '🔊 Suoni: ON' : '🔇 Suoni: OFF'}</button>
    <button class="btn small alt" onclick="setMusic(!G.music);save();renderHUD();openInfo()">${G.music ? '🎵 Musica: ON' : '🎵 Musica: OFF'}</button></div>
    ${syncPanel()}
    <div class="sec">Diario</div>${G.log.slice(0, 8).map(l => `<div class="tomb"><small>${new Date(l.t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</small> ${esc(l.txt)}</div>`).join('') || '<small>Ancora nulla…</small>'}
    ${G.grave.length ? `<div class="sec">Cimitero dei cani 🪦</div>${G.grave.map(g => `<div class="tomb">🪦 <b>${esc(g.name)}</b> — ${FORMS[g.form].n}, ${g.days} giorni (${esc(g.cause)})</div>`).join('')}` : ''}
    <div class="sec">Zona pericolosa</div><button class="btn small gray" onclick="resetAll()">Ricomincia da zero</button>`);
}
function renamePet() {
  openModal('✏️ Nuovo nome', `<input class="input" id="nameIn" maxlength="12" value="${esc(G.pet.name)}"><div class="center" style="margin-top:12px"><button class="btn" onclick="applyName()">Salva</button></div>`);
  setTimeout(() => $('#nameIn').select(), 50);
}
function applyName() { const v = $('#nameIn').value.trim().slice(0, 12); if (v) { G.pet.name = v; save(); renderHUD(); } closeModal(); }
function resetAll() {
  openModal('⚠️ Sicuro?', `<p>Cancellerai il cane, gli ossi, gli accessori e le medaglie. Non si può annullare.</p>
    <button class="btn gray" onclick="openInfo()">Annulla</button><button class="btn" onclick="localStorage.removeItem('${KEY}');location.reload()">Sì, ricomincia</button>`);
}

/* ---------- nascita / morte ---------- */
const NAMES = ['Bau', 'Fido', 'Briciola', 'Macs', 'Poldo', 'Zampa', 'Nuvola', 'Tobia', 'Rocky', 'Pallina', 'Scooby', 'Dado', 'Mattoncino', 'Biscotto'];
function openIntro(first) {
  openModal(first ? '🐾 Benvenuto in Tamacane!' : '🥚 Un nuovo uovo!', `<div class="center"><div class="big">🥚</div>
    <p>${first ? 'Hai trovato un uovo misterioso. Scaldalo, fallo nascere e prenditi cura di lui: dalla cuccia alla vecchiaia!' : 'Il ricordo del vecchio amico resta nel cuore. Ecco un nuovo uovo: ' + (G.legacyMsg || '') }</p>
    <p><b>Come lo chiami?</b></p><input class="input" id="nameIn" maxlength="12" value="${pick(NAMES)}">
    <div style="margin-top:14px"><button class="btn" onclick="startGame()">Scalda l'uovo! 🥚</button></div></div>`, true);
}
function startGame() {
  const v = ($('#nameIn').value || 'Bau').trim().slice(0, 12) || 'Bau';
  G.pet = newPet(v, G.gen); G.dead = null; G.legacyMsg = ''; V.x = V.tx = 80; A = null; evolving = false; MODE = 'room';
  closeModal(true); renderHUD(); renderActions(); save();
  say('Tocca l\'uovo per scaldarlo! 🥚', 4000); V.nextThink = performance.now() + 9000;
}
function openDeathModal() {
  const d = G.dead; if (!d) return; const p = G.pet;
  const bonus = d.old ? 40 : 10;
  openModal(d.old ? '🌈 Il Ponte dell\'Arcobaleno' : '😢 Addio…', `<div class="center"><div class="big">${d.old ? '👼🐕' : '🪦'}</div>
    <p>${d.old ? `<b>${esc(p.name)}</b> è volato in cielo serenamente dopo una lunga vita felice, a ${ageDays(p).toFixed(1)} giorni. Grazie per essertene preso cura! 💛` : `<b>${esc(p.name)}</b> ci ha lasciati per <b>${esc(d.cause)}</b>. Dopo ${ageDays(p).toFixed(1)} giorni… La prossima volta andrà meglio, promesso.`}</p>
    <p class="hint">Il prossimo uovo erediterà ${bonus} ossi e tutti i tuoi accessori. 🦴</p>
    <button class="btn" onclick="nextGen()">🥚 Nuovo uovo</button></div>`, true);
}
function nextGen() {
  const bonus = G.dead && G.dead.old ? 40 : 10; G.gen++; G.coins += bonus; G.legacyMsg = `eredita ${bonus} ossi.`;
  G.pet = null; G.dead = null; openIntro(false);
}
