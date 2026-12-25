'use strict';
/* ============================================================
   GUIDA "COME SI GIOCA"
   ============================================================ */
const GUIDE = [
  ['🌈', 'L\'idea', () => `
    <p><b>Tamacane</b> è un tamagotchi <b>cozy</b>: non devi stargli dietro come a un figlio. I tuoi animali vivono da soli, mangiano, dormono e giocano. Tu li coccoli, li fai crescere, esplori e <b>costruisci una famiglia</b> in tanti mondi diversi.</p>
    <div class="tomb">🌱 Nessun animale muore di fame o di trascuratezza: se lo trascuri, cresce solo più lentamente.</div>
    <div class="tomb">🌈 Muoiono solo di vecchiaia, serenamente. E lasciano un'<b>eredità</b> ai cuccioli futuri: è il cuore del gioco!</div>
    <div class="tomb">💾 Il gioco continua anche quando sei via: puoi chiudere la pagina e tornare quando vuoi.</div>`],
  ['🥚', 'Vita di un animale', () => `
    <p>Ogni animale passa per 4 fasi:</p>
    <div class="kv"><span>🥚 Uovo</span><span>toccalo (6 volte) o aspetta</span><span>🐶 Cucciolo</span><span>appena nato</span><span>🐕 Giovane</span><span>dopo ~1 giorno</span><span>🦮 Adulto</span><span>dopo ~3 giorni: sceglie la sua <b>forma</b></span><span>👴 Anziano</span><span>dopo ~9 giorni, poi il congedo</span></div>
    <p class="hint">Un "giorno" del gioco dura circa 20 minuti reali. Da adulto la <b>forma</b> dipende da come l'hai cresciuto: Campione (cibo, cure), Atleta (giochi e passeggiate), Birbante (tanti giochi), Pigrone, e la rarissima <b>Leggenda</b> (vita curata alla perfezione).</p>`],
  ['🍖', 'Cure quotidiane', () => `
    <p>In alto vedi 5 barre: 🍖 Sazietà, 😊 Felicità, ⚡ Energia, 🧼 Igiene, ❤️ Salute. Calano <b>molto piano</b>.</p>
    <div class="kv"><span>🍖 Cibo</span><span>riempi la <b>ciotola</b> del mondo: mangiano da soli. Oppure dai uno spuntino speciale</span><span>🎾 Gioca</span><span>palla e 3 minigiochi per guadagnare ossi</span><span>🛁 Bagno</span><span>sale l'igiene</span><span>🧹 Pulisci</span><span>togli tutte le cacche (o toccale)</span><span>💊 Cura</span><span>se è malato (guarisce anche da solo)</span><span>💡 Dormi</span><span>dormono comunque da soli di notte</span><span>💞 Coccole</span><span>affetto a tutti, ogni 2 minuti</span></div>
    <p class="hint">Tocca un animale per selezionarlo, poi toccalo ancora per coccolarlo. Le azioni valgono per l'animale selezionato (barra in alto, sotto il mondo).</p>`],
  ['💭', 'Desideri e affetto', () => `
    <p>Ogni tanto sopra un animale compare una <b>nuvoletta</b> col suo desiderio (una coccola, uno spuntino, una passeggiata…). Esaudirlo dà ossi, affetto e a volte materiali. Ma è <b>facoltativo</b>: ignorarlo non costa nulla.</p>
    <p>L'<b>affetto 💕</b> sale con coccole, giochi e cure. Due adulti con affetto alto formano una coppia e fanno nascere uova.</p>`],
  ['🦮', 'Passeggio, trucchi, giochi', () => `
    <div class="kv"><span>🦮 Passeggio</span><span>~12 secondi, con incontri casuali: ossi, farfalle, amici… e materiali del mondo</span><span>🎓 Trucchi</span><span>Seduto, Zampa, Giravolta, Muori, Balla. Allenarli li porta a 100%</span><span>🥎 Acchiappa</span><span>muovi il cane e prendi ciò che cade</span><span>🔴 Simon</span><span>ripeti la sequenza di luci</span><span>🥤 Dov'è l'osso?</span><span>segui il bicchiere giusto</span></div>
    <p class="hint">I minigiochi stancano e danno ossi 🦴, la moneta del gioco.</p>`],
  ['🗺️', 'Mondi e specie', () => `
    <p>Ci sono <b>9 mondi</b>: 4 biomi e 5 universi. Ognuno ha un'ambientazione, un bonus e una <b>specie diversa</b>!</p>
    <div class="kv">${WORLD_ORDER.map(k => `<span>${WORLDS[k].e} ${WORLDS[k].n}</span><span>${SPECIES[WORLDS[k].sp].e} ${SPECIES[WORLDS[k].sp].n} · ${cap(k)} posti</span>`).join('')}</div>
    <p>Apri la mappa con 🗺️ <b>Mondi</b> (o toccando il nome del mondo in alto): puoi spostarti, sbloccare nuovi mondi e <b>trasferire</b> un animale (la specie resta la sua).</p>
    <div class="tomb">🔓 Per <b>sbloccare</b> un mondo servono: animali cresciuti, animali congedati, a volte Leggende, e <b>materiali</b> trovati nei mondi precedenti. Controlla la mappa per vedere cosa manca.</div>
    <p class="hint">Nel mondo di una specie nascono quasi sempre uova di quella specie. Una coppia di specie diversa? Il cucciolo prende la specie di uno dei genitori.</p>`],
  ['🧭', 'Esplorazione', () => `
    <p>Manda un adulto (o giovane) a esplorare: <b>Giretto</b> (2 min), <b>Escursione</b> (8), <b>Spedizione</b> (20). Sono tempi reali e proseguono anche a gioco chiuso!</p>
    <p>Torna con il <b>materiale del mondo</b> (${Object.values(MATS).map(m => m[0]).join(' ')}), ossi e, con un po' di fortuna, <b>oggetti rari</b>, cibi speciali o un 💛 Cuore d'oro.</p>
    <div class="tomb">📜 Ogni ritorno viene registrato nel <b>Diario delle esplorazioni</b>: lo apri sempre dal tasto Esplora o dalla Scheda, con filtri per mondo e totali.</div>
    <p class="hint">Servono almeno 40 di energia e 30 di sazietà. Più Curiosità e Fortuna ha l'animale, meglio va.</p>`],
  ['🪺', 'Famiglia e uova', () => `
    <p>Nel <b>Nido</b> 🪺 vedi i posti liberi. Due adulti con affetto ≥ 25 nello stesso mondo fanno un uovo da soli, ogni ~24 minuti di gioco, finché c'è posto.</p>
    <p>Puoi anche prendere un <b>uovo misterioso</b> a pagamento. Se un mondo è vuoto, l'uovo è <b>gratis</b>: non resti mai bloccato.</p>
    <p class="hint">Il cucciolo eredita <b>geni</b> e <b>tratti</b> dai genitori, con possibili mutazioni (mantello dorato o arcobaleno!).</p>`],
  ['🧬', 'Geni e tratti', () => `
    <p>Ogni animale ha 5 geni (da 0 a 8):</p>
    <div class="kv">${GENE_KEYS.map(k => `<span>${GENES[k][0]} ${GENES[k][1]}</span><span style="font-size:12px">${GENES[k][2] || ''}</span>`).join('')}</div>
    <p>E fino a 2 <b>tratti</b> speciali:</p>${Object.values(TRAITS).map(t => `<div class="tomb">${t[0]} <b>${t[1]}</b> — ${t[2]}</div>`).join('')}
    <p class="hint">Li vedi nella 📋 Scheda.</p>`],
  ['✨', 'Eredità (roguelike)', () => `
    <p>Quando un animale arriva al <b>Ponte dell'Arcobaleno</b> lascia dei <b>💛 Cuori d'oro</b>, più numerosi se ha vissuto una vita felice, lunga e curata.</p>
    <div class="tomb">🎁 Scegli <b>1 di 3 eredità</b> per il prossimo uovo: un gene in più, un tratto, ossi, materiali, un accessorio, Cuori d'oro…</div>
    <div class="tomb">🌳 Spendi i Cuori nell'<b>Albero dell'Eredità</b>: potenziamenti <b>permanenti</b> (bisogni più lenti, più posti, più mutazioni, più ossi, esplorazioni migliori…).</div>
    <p class="hint">Più generazioni cresci, più la tua dinastia diventa forte. Ogni vita conta!</p>`],
  ['📔', 'Collezione', () => `
    <p>Tutto ciò che trovi viene registrato nell'<b>album 📔</b>: ritrovamenti (calzini, bastoni, farfalle…), materiali, accessori, specie, forme e mondi.</p>
    <div class="tomb">🦴 Ogni nuova scoperta dà ossi. Ritrovamenti e materiali hanno 3 livelli ★: a 1, 10 e 50 esemplari.</div>
    <p class="hint">Gli oggetti sconosciuti sono sagome nere ("???"): vai a scoprirli! Completa l'album per una medaglia speciale.</p>`],
  ['🛒', 'Negozio e ossi', () => `
    <p>Gli <b>ossi 🦴</b> si guadagnano con minigiochi, passeggiate, esplorazioni, desideri e bonus giornaliero. Si spendono nel <b>Negozio</b>: cibi, medicine e <b>accessori</b> (cappelli, occhiali, sciarpe…).</p>
    <p class="hint">Gli accessori sono tuoi per sempre e li indossi sull'animale selezionato. Ci sono anche 🏆 <b>Medaglie</b> da collezionare!</p>`],
  ['💾', 'Salvataggio e sync', () => `
    <p>Il gioco salva da solo nel browser. Per giocare su più dispositivi apri 📋 <b>Scheda</b> → <b>Sincronizzazione</b>: inserisci un token GitHub (scope <i>gist</i>) e il tuo salvataggio viaggia con te. Il token resta solo sul dispositivo.</p>
    <p>In basso a sinistra c'è il numero di <b>build</b>: premi ⟳ per aggiornare il gioco all'ultima versione.</p>`],
];
let guideTab = 0;
function openGuide(i) {
  if (typeof i === 'number') guideTab = i; else guideTab = 0;
  const g = GUIDE[guideTab];
  const tabs = GUIDE.map((x, k) => `<button class="gtab ${k === guideTab ? 'on' : ''}" onclick="openGuide(${k})" title="${x[1]}">${x[0]}</button>`).join('');
  openModal(`❓ Come si gioca`, `<div class="gtabs">${tabs}</div><h3 style="margin:8px 0">${g[0]} ${g[1]} <small style="opacity:.5">${guideTab + 1}/${GUIDE.length}</small></h3><div class="gbody">${g[2]()}</div>
    <div class="row" style="margin-top:12px">${guideTab > 0 ? `<button class="btn small alt" onclick="openGuide(${guideTab - 1})">◀ Indietro</button>` : ''}${guideTab < GUIDE.length - 1 ? `<button class="btn small" onclick="openGuide(${guideTab + 1})">Avanti ▶</button>` : `<button class="btn small" onclick="closeModal()">Ho capito, si gioca! 🐾</button>`}</div>`);
  const mb = $('#modalBody'); if (mb) mb.scrollTop = 0;
}
