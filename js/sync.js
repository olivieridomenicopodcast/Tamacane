'use strict';
/* ============================================================
   SYNC via GitHub Gist (token personale con scope "gist")
   Il token resta SOLO in questo browser (chiave separata, mai nel Gist).
   ============================================================ */
const SYNC_KEY = 'tamacane.sync', GIST_FILE = 'tamacane-save.json', GIST_DESC = 'Tamacane – salvataggio';
const SY = (() => { try { return Object.assign({ token: '', gistId: '', auto: false, lastSync: 0 }, JSON.parse(localStorage.getItem(SYNC_KEY) || '{}')); } catch (e) { return { token: '', gistId: '', auto: false, lastSync: 0 }; } })();
const syncSave = () => { try { localStorage.setItem(SYNC_KEY, JSON.stringify(SY)); } catch (e) {} };
async function gh(path, opt = {}) {
  const r = await fetch('https://api.github.com' + path, Object.assign({}, opt, { headers: Object.assign({ Authorization: 'Bearer ' + SY.token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' }, opt.headers || {}) }));
  if (!r.ok) throw new Error(r.status === 401 ? 'Token non valido' : r.status === 404 ? 'Gist non trovato' : 'Errore GitHub ' + r.status);
  return r.json();
}
async function findGist() {
  if (SY.gistId) return SY.gistId;
  for (let page = 1; page <= 3; page++) {
    const list = await gh('/gists?per_page=100&page=' + page);
    const g = list.find(x => x.description === GIST_DESC && x.files[GIST_FILE]);
    if (g) { SY.gistId = g.id; syncSave(); return g.id; }
    if (list.length < 100) break;
  }
  return null;
}
async function syncPush(quiet) {
  if (!SY.token) { toast('☁️', 'Inserisci prima il token GitHub'); return false; }
  try {
    G.last = Date.now(); const body = JSON.stringify({ description: GIST_DESC, files: { [GIST_FILE]: { content: JSON.stringify(G) } } });
    const id = await findGist();
    if (id) await gh('/gists/' + id, { method: 'PATCH', body });
    else { const g = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: GIST_DESC, public: false, files: { [GIST_FILE]: { content: JSON.stringify(G) } } }) }); SY.gistId = g.id; }
    SY.lastSync = Date.now(); syncSave(); if (!quiet) toast('☁️', 'Salvataggio caricato su Gist ✔'); return true;
  } catch (e) { toast('⚠️', 'Sync fallita: ' + esc(e.message)); return false; }
}
async function syncPull() {
  if (!SY.token) { toast('☁️', 'Inserisci prima il token GitHub'); return; }
  try {
    const id = await findGist(); if (!id) { toast('☁️', 'Nessun salvataggio nel Gist: usa prima "Carica"'); return; }
    const g = await gh('/gists/' + id), f = g.files[GIST_FILE]; if (!f) throw new Error('File mancante');
    let txt = f.content; if (f.truncated) txt = await (await fetch(f.raw_url)).text();
    const d = JSON.parse(txt); if (!d || d.v == null) throw new Error('Dati non validi');
    localStorage.setItem(KEY, txt); SY.lastSync = Date.now(); syncSave(); toast('☁️', 'Salvataggio scaricato! Ricarico…'); setTimeout(() => location.reload(), 900);
  } catch (e) { toast('⚠️', 'Download fallito: ' + esc(e.message)); }
}
let lastAuto = 0;
function autoSyncMaybe(force) { if (SY.auto && SY.token && G && G.pet && (force || Date.now() - lastAuto > 90000)) { lastAuto = Date.now(); syncPush(true); } }
setInterval(() => autoSyncMaybe(false), 30000);
document.addEventListener('visibilitychange', () => { if (document.hidden) autoSyncMaybe(true); });

function syncPanel() {
  return `<div class="sec">☁️ Sync con GitHub Gist</div>
  <p class="hint">Incolla un <b>token personale</b> GitHub con permesso <b>gist</b>. Il salvataggio finisce in un Gist privato e puoi riprenderlo su un altro dispositivo. Il token resta solo su questo browser.</p>
  <input class="input" id="syTok" type="password" placeholder="ghp_… / github_pat_…" value="${esc(SY.token)}" style="font-size:14px;text-align:left">
  <div class="row" style="margin-top:8px"><button class="btn small alt" onclick="syncSetTok()">💾 Salva token</button>
  <button class="btn small" onclick="syncPush()">⬆️ Carica</button><button class="btn small" onclick="syncPull()">⬇️ Scarica</button>
  <button class="btn small alt" onclick="SY.auto=!SY.auto;syncSave();openModal('☁️ Sincronizzazione', syncPanel())">${SY.auto ? '🔁 Auto: ON' : '🔁 Auto: OFF'}</button></div>
  <p class="hint">${SY.lastSync ? 'Ultima sync: ' + new Date(SY.lastSync).toLocaleString('it-IT') : 'Mai sincronizzato'}${SY.gistId ? ' · Gist collegato' : ''}</p>`;
}
function syncSetTok() { SY.token = $('#syTok').value.trim(); SY.gistId = SY.token ? SY.gistId : ''; syncSave(); toast('☁️', SY.token ? 'Token salvato' : 'Token rimosso'); }

/* ---- build + aggiornamento ---- */
async function checkUpdate() {
  const b = $('#btnUpdate'); b.classList.add('spin');
  try {
    const r = await fetch('js/core.js?nc=' + Date.now(), { cache: 'no-store' }), m = (await r.text()).match(/BUILD\s*=\s*(\d+)/);
    if (m && +m[1] > BUILD) { toast('🆕', `Nuova versione (build ${m[1]})! Aggiorno…`); setTimeout(() => location.replace(location.pathname + '?b=' + m[1] + location.hash), 900); }
    else toast('✅', 'Sei già all\'ultima build (' + BUILD + ')');
  } catch (e) { toast('⚠️', 'Impossibile controllare gli aggiornamenti'); }
  b.classList.remove('spin');
}
$('#buildNum').textContent = 'build ' + BUILD; $('#btnUpdate').addEventListener('click', checkUpdate);
