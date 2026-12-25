/* oggi.js — le pagine «Oggi» (la seduta che tocca, la settimana, la pratica breve) e «Obiettivi» (percorsi, piano nel tempo, misure).
   Disegna soltanto: i dati e i tasti sono in test.js, le regole in programma.js. */
'use strict';
window.Oggi = (() => {
let X = null; const lega = x => { X = x; }, P = Programma, un = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const giorno = t => new Date(t).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }), breveG = t => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }), nomeId = id => X.nome(X.prova(id));
const U = { tempo: 's', rip: 'rip.', giri: 'giri', respiri: '' }, misura = (id, v) => { const p = X.prova(id); return `${v} ${p.tipo === 'giri' && v === 1 ? 'giro' : U[p.tipo]}${p.lati ? ' per lato' : ''}`; };

/* che cosa fare in questa serie, in una frase */
function compito() {
  const { S, sed } = X, o = S.passo, p = S.p, n = X.meta(), u = X.UNITA[p.tipo], lato = p.lati ? ' per lato' : '';
  if (p.tipo === 'respiri') return 'Un minuto: tocchi lo schermo a ogni espirazione.';
  if (!o.misura) return p.tipo === 'giri' ? `${un(n, 'giro', 'giri')}${lato}, senza fretta.` : `${n} ${u}${lato}.`;
  const serie = o.serie > 1 ? `Serie ${sed().s + 1} di ${o.serie}: ` : '', c = t => serie ? serie + t : X.cap(t);
  if (sed().s) return c(`${n} ${u}${lato}, pulite allo stesso modo.`).replace(/(secondi.*), pulite allo stesso modo/, '$1, con la stessa forma');
  if (p.misura) return 'Misura: tieni la posizione migliore per qualche secondo.';
  if (o.assaggio) return `Prova il gradino sopra: ${o.ultima ? `l'ultima volta ${misura(p.id, o.ultima)}` : 'qualche tentativo pulito'}. Fermati prima di cedere.`;
  if (p.tipo === 'giri') return c(`${un(n, 'giro', 'giri')}${lato}, poi giudichi tu la qualità.`);
  if (o.tetto) return c(`fino a ${n} ${u}${lato}, solo se resta comodo.`);
  return c(`fin dove la forma regge, tenendone una di riserva.${o.ultima ? ` L'ultima volta ${misura(p.id, o.ultima)}.` : ''}`).replace('una di riserva', p.tipo === 'tempo' ? 'qualche secondo di riserva' : '1 o 2 di riserva');
}
function tra(p) {
  const { S, sed } = X, o = S.passo, ult = sed().s + 1 >= o.serie, dopo = X.sed().passi[X.sed().k + 1];
  return `<h2>Serie ${sed().s + 1} fatta</h2>${S.valori.map((v, i) => `<div class="conta"><span>${p.lati ? X.cap(p.lati) + ' ' + ['destra', 'sinistra'][i] + ', ' : ''}${X.UNITA[p.tipo]}</span><button data-pm="${i},-1" aria-label="Meno uno">−</button><b>${v}</b><button data-pm="${i},1" aria-label="Più uno">+</button></div>`).join('')}
    <div class="fila barra"><button class="tasto pieno" data-avanti>${ult ? dopo ? 'Avanti: ' + X.esc(nomeId(dopo.id)) : 'Chiudi la seduta' : `Vai alla serie ${sed().s + 2}`}</button></div>${ult ? '' : '<div class="fila"><button class="tasto" data-basta>Basta, passa al prossimo esercizio</button></div>'}`;
}
/* una riga del programma */
const dose = o => { const p = X.prova(o.id), n = o.serie, m = p.misura ? 'misura' : p.tipo === 'respiri' ? '1 minuto' : !o.misura ? misura(o.id, o.dose) : o.assaggio ? 'una prova' : o.tetto ? 'fino a ' + misura(o.id, o.tetto) : p.tipo === 'giri' ? `${n > 1 ? n + ' × ' : ''}${misura(o.id, o.dose)}` : n > 1 ? `misura, poi ${n - 1} × ${o.dose ? misura(o.id, o.dose) : '¾'}` : 'misura'; return m; };
function lista(passi, k = -1, salta) {
  let parte = ''; return passi.map((o, i) => { const t = o.parte !== parte ? `<h3>${o.parte}</h3>` : '', r = `<span>${X.esc(nomeId(o.id))}</span><small>${X.esc(dose(o))}</small>`; parte = o.parte; return t + (salta ? `<button data-passo="${i}"${i === k ? ' aria-current="true"' : ''}>${r}</button>` : `<div class="riga corta">${r}</div>`); }).join('');
}
const scaletta = () => { const s = X.sed(); return `<details class="tutte"><summary>Tutta la seduta: ${s.passi.length} esercizi</summary>${lista(s.passi, s.k, true)}<div class="fila"><button class="tasto" data-chiudised>Chiudi qui la seduta</button></div></details>`; };

/* muscoli ancora stanchi per questa seduta, e recupero letto da Helio */
function stanchi(Q) {
  const R = X.A.stato && X.A.stato(); if (!R || !R.nSerie) return ''; const G = {}; Q.passi.filter(o => o.parte === 'Forza' || o.parte === 'Obiettivo').forEach(o => { const L = Muscoli.LAVORO[X.ES[o.id]] || {}; for (const g in L) if (L[g] >= .7 && R.muscoli[g] && R.muscoli[g].fresco < 45) G[g] = R.muscoli[g].nome.toLowerCase(); });
  const g = R.generale, L = Object.values(G).slice(0, 3); return `${L.length ? `Ancora affaticati: ${L.join('; ')}. ` : ''}${g && g.recente && g.male ? `Helio dice recupero lento (${g.perche.join(' e ')}). ` : ''}${L.length || g && g.recente && g.male ? 'Aspetta un giorno o fai la versione breve.' : ''}`;
}
const TAICHI = ['tc-zhan-zhuang', 'tc-camminata', 'tc-cielo'];
function oggi() {
  const { PR, esc } = X, sedute = X.sedute(), ap = X.sed(), N = PR.prossima(sedute), B = PR.blocco(sedute), k = P.SIGLE.includes(api.guarda) ? api.guarda : N.tipo, arg = { tent: X.tent(), sedute, obiettivi: X.obiettivi() }, Q = PR.seduta(k, arg), C = PR.seduta(k, { ...arg, breve: true, senza: [/fascia/] }), st = stanchi(Q), fatto = N.fa === 0;
  const lun = new Date(); lun.setHours(12, 0, 0, 0); lun.setDate(lun.getDate() - (lun.getDay() + 6) % 7); const oggiG = new Date().toDateString(), GG = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = new Date(lun); d.setDate(d.getDate() + i); const q = sedute.filter(s => s.fine && new Date(s.inizio).toDateString() === d.toDateString()); return `<li${d.toDateString() === oggiG ? ' aria-current="date"' : ''} class="${q.length ? 'si' : ''}"><span>${'LMMGVSD'[i]}</span><b>${q.map(s => s.tipo).join('') || '·'}</b></li>`; }).join('');
  const pr = id => X.tent().some(t => t.prova === id && new Date(t.quando).toDateString() === oggiG), tai = TAICHI[Math.floor(Date.now() / 864e5) % 3];
  X.pan.innerHTML = `<div class="testaT"><span>${esc(X.cap(giorno(Date.now())))}</span></div>
    ${ap ? `<div class="ok"><b>Seduta ${ap.tipo} in pausa</b>, all'esercizio ${ap.k + 1} di ${ap.passi.length}.<div class="fila"><button class="tasto pieno" data-riprendi>Riprendi</button><button class="tasto" data-chiudised>Chiudila</button></div></div>` : ''}
    <h1>${k === N.tipo && N.riposo ? fatto ? 'Per oggi hai fatto' : 'Oggi riposo' : `Seduta ${k}`}</h1><p>${k === N.tipo && N.riposo ? `La prossima è la ${k}, ${esc(Q.nome.toLowerCase())}, ${fatto ? 'da dopodomani' : 'da domani'}. Un giorno di mezzo serve ai gomiti e alle spalle.` : `<b>${esc(Q.nome)}.</b> ${esc(Q.perche)}`}</p>
    ${st ? `<p class="stop">${esc(st)}</p>` : ''}
    <div class="fila"><button class="tasto${ap || k === N.tipo && N.riposo ? '' : ' pieno'}" data-comincia="${k}">${k === N.tipo && N.riposo ? 'Falla lo stesso' : 'Comincia'}, circa ${Q.minuti} minuti</button><button class="tasto" data-comincia="${k}" data-breve>Versione breve, ${C.minuti} minuti</button></div>
    <p class="nota">La breve non usa la fascia: va bene anche in viaggio.</p>
    <ul class="setti" aria-label="Questa settimana">${GG}</ul><p class="nota">${N.sett} di 3 sedute questa settimana. Blocco ${B.n}, settimana ${B.sett} di 4${B.scarico ? ': scarico, una serie in meno' : ''}.</p>
    <div class="scelte tre" role="group" aria-label="Quale seduta guardare">${P.SIGLE.map(x => `<button data-guarda="${x}" aria-pressed="${x === k}">${x}<small>${esc(P.SEDUTE[x].nome)}</small></button>`).join('')}</div>
    <div class="tutte prog">${lista(Q.passi)}</div><p class="nota">«Misura» è la prima serie, fin dove la forma regge: aggiorna il tuo livello e decide le serie dopo, che sono circa tre quarti.</p>
    <h2>Ogni giorno, se vuoi</h2><div class="tutte prog"><button data-sola="loto-pratica"><span>Mezzo loto, 3 minuti per lato</span><small>${pr('loto-pratica') ? 'fatto oggi' : 'anche leggendo'}</small></button><button data-sola="${tai}"><span>Tai chi: ${esc(nomeId(tai))}</span><small>${pr(tai) ? 'fatto oggi' : 'pochi minuti'}</small></button></div>
    ${sedute.length ? `<details class="tutte"><summary>Sedute fatte: ${sedute.filter(s => s.fine).length}</summary>${[...sedute].sort((a, b) => a.inizio < b.inizio ? 1 : -1).slice(0, 12).map(s => `<div class="riga"><span>${s.tipo}${s.breve ? ' breve' : ''}, ${esc(breveG(s.inizio))}</span><small>${s.minuti} min, ${un(s.fatti.length, 'esercizio', 'esercizi')}${s.fine ? '' : ', interrotta'}</small></div>`).join('')}</details>` : ''}`;
}
/* fine seduta: che cosa e' cambiato rispetto a prima */
function fine() {
  const { x, prima, passi } = api.ultima, T = X.tent(), righe = x.fatti.filter(f => passi[f.n].misura && f.valori[0]).map(f => { const p = X.prova(f.id), da = T.filter(t => t.prova === f.id && !t.daRifare).sort((a, b) => a.quando < b.quando ? 1 : -1), ora = da.find(t => t.seduta === x.id), pre = da.find(t => t.seduta !== x.id); if (!ora) return ''; const v = t => p.misura ? Number.isFinite(t.angolo) ? t.angolo + '°' : '' : p.tipo === 'giri' ? X.ESITI[t.esito].toLowerCase() : X.testoVal(t); return `<div class="riga"><span>${X.esc(X.nome(p))}</span><small><b>${X.esc(v(ora) || 'fatto')}</b>${pre && v(pre) ? `, prima ${X.esc(v(pre))}` : ''}</small></div>`; }).join('');
  const guidate = new Set(Object.values(P.OBIETTIVI).flatMap(o => o.scale)), su = SCALE.filter(s => { if (!guidate.has(s.nome)) return false; const g = X.PR.gradino(s, T), a = prima[s.nome], i = a ? s.passi.indexOf(a) : -1; return g.n > i; }).map(s => [s, X.PR.gradino(s, T)]), N = X.PR.prossima(X.sedute());
  X.pan.innerHTML = `<div class="testaT"><span>Seduta ${x.tipo}${x.breve ? ' breve' : ''}, ${x.minuti} min</span></div><h1>${x.fine ? 'Seduta finita' : 'Seduta interrotta'}</h1>${x.fine ? '' : '<p>Ne hai fatta meno di metà: i risultati restano, ma la prossima volta ti ripropongo la stessa.</p>'}
    ${su.map(([s, g]) => `<p class="ok"><b>${X.esc(s.nome)}: gradino riuscito.</b> ${X.esc(nomeId(g.su))}.${g.prossimo ? ` Ora si lavora su: ${X.esc(nomeId(g.prossimo))}.` : ''}</p>`).join('')}
    ${righe ? `<h2>Le misure di oggi</h2><div class="tutte prog">${righe}</div>` : ''}<div class="fila"><button class="tasto pieno" data-scheda="oggi">Fatto</button><button class="tasto" data-scheda="corpo">Guarda i muscoli</button></div><p class="nota">Prossima: seduta ${N.tipo}, ${X.esc(P.SEDUTE[N.tipo].nome.toLowerCase())}${x.fine ? ', da dopodomani' : ''}.</p>`;
}
/* ---- obiettivi, percorsi, piano, misure */
const pct = x => Math.round(x * 100), barra = v => `<i><b style="width:${pct(v)}%"></b></i>`;
function via(ob) {
  const T = X.tent(), O = P.OBIETTIVI[ob]; return X.PR.percorso(ob, T).map(s => `${O.scale.length > 1 ? `<h4>${X.esc(s.nome)}</h4>` : ''}<ol class="via">${s.passi.map(q => { const p = X.prova(q.id), u = q.ultimo, tr = p.tipo === 'giri' ? `${p.giri} giri fatti bene` : `${p.soglia} ${X.UNITA[p.tipo]}`; return `<li class="${q.fatto ? 'si' : q.qui ? 'qui' : ''}"><button data-sola="${q.id}"><span>${X.esc(X.nome(p))}</span><small>${q.fatto ? 'riuscito' + (u && X.testoVal(u) ? ', ' + X.testoVal(u) : '') : u ? `${X.testoVal(u) || X.ESITI[u.esito].toLowerCase()}, serve ${tr}` : 'serve ' + tr}</small></button></li>`; }).join('')}${s.nome === O.scale[0] ? O.oltre.map(t => `<li class="oltre"><span>${X.esc(t)}</span><small>non ancora nell'app</small></li>`).join('') : ''}</ol>`).join('');
}
function obiettivi() {
  const T = X.tent(), L = X.obiettivi(), B = X.PR.blocco(X.sedute()), R = X.rapida(), min = Math.max(1, Math.round(R.reduce((s, p) => s + X.minuti(p), 0))), aperti = [...X.pan.querySelectorAll('details[data-ob][open]')].map(d => d.dataset.ob);
  X.pan.innerHTML = `<h1>Obiettivi</h1><p>Il primo entra in tutte e tre le sedute. Quelli spenti escono dal programma.</p>
    ${L.map((o, i) => { const O = P.OBIETTIVI[o.id], v = O.scale.reduce((s, n) => s + X.PR.avanti(X.PR.scala(n), T), 0) / O.scale.length; return `<details class="ob${o.si ? '' : ' spento'}" data-ob="${o.id}"${aperti.includes(o.id) ? ' open' : ''}><summary><span><b>${i + 1}. ${X.esc(O.nome)}</b><small>${o.si ? X.esc(O.meta) : 'spento'}</small></span>${barra(v)}</summary>${via(o.id)}<p class="nota">${X.esc(O.regola)}</p><div class="fila">${i || !o.si ? `<button class="tasto" data-primo="${o.id}">Metti per primo</button>` : ''}<button class="tasto" data-spegni="${o.id}">${o.si ? 'Togli dal programma' : 'Rimetti nel programma'}</button></div></details>`; }).join('')}
    <p class="nota">La barra conta i gradini riusciti tra quelli che l'app guida, non quanto manca in tempo.</p>
    <h2>Il piano</h2><ol class="blocco">${[1, 2, 3, 4].map(i => `<li${i === B.sett ? ' aria-current="step"' : ''}><b>${i}</b><span>${i === 4 ? 'Scarico' : 'Lavoro'}</span></li>`).join('')}</ol><p>Blocchi di quattro settimane, tre sedute a settimana. Nelle prime tre sali quando la misura raggiunge il traguardo; nella quarta fai una serie in meno.${B.scarico ? ' È questa.' : ''}</p>
    <h2>Le tue misure</h2><p class="nota">Quanto sei vicino al traguardo di ogni prova. I traguardi sono proposte, non voti.</p><div class="qual">${Object.entries(X.QUALITA).map(([q, I]) => { const V = I.map(X.quota).filter(x => x !== null), m = V.length ? V.reduce((a, b) => a + b, 0) / V.length : 0, ma = I.length - V.length; return `<div><span>${q}</span>${barra(m)}<small>${V.length ? pct(m) + '%' : 'da misurare'}${ma && V.length ? `, ${ma} da misurare` : ''}</small></div>`; }).join('')}</div>
    <p>Un giro di sedute A, B e C le aggiorna tutte: il test a parte non serve più.</p>${R.length ? `<div class="fila"><button class="tasto" data-giro="rapida">Se le vuoi subito: ${un(R.length, 'prova', 'prove')}, circa ${min} minuti</button></div>` : ''}${X.elencoProve()}`;
}
const api = { lega, oggi, obiettivi, fine, tra, compito, scaletta, guarda: null, ultima: null }; return api;
})();
