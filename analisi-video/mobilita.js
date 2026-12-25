/* mobilita.js — flessibilita' dei muscoli e mobilita' delle giunture. Solo calcoli.
   Due modi di misurare la stessa direzione: A = da solo, con i muscoli (mobilita'); P = con un aiuto: mano, cinghia, peso (flessibilita').
   P - A = margine: ampiezza che c'e' ma che non si controlla ancora.
   Riferimenti, testi e muscoli vengono da ../corpo-umano/misure.js (la stessa lista di «La mia mappa»); qui sotto solo cio' che manca la'.
   lettura = { id, misura, modo 'A'|'P', lato 'R'|'L'|'E', valore, quando, da 'telefono'|'mano'|'camera' } */
(function (radice) {
'use strict';
const nodo = typeof require !== 'undefined', MI = nodo ? require('../corpo-umano/misure.js') : radice.MISURE, MU = nodo ? require('./muscoli.js') : radice.Muscoli;
/* studio = media pubblicata; obiettivo = valore proposto, da tarare */
const EXTRA = [
  { id: 'ginocchio-petto', nome: 'Ginocchio al petto', unita: '°', lati: true, rif: 128, zero: 60, fonte: 'studio', nota: 'Valore AAOS riportato in uno studio del 2020: 128 gradi, con deviazione di 7.', err: 6, mov: 'ancaFle', come: "Supino, l'altra gamba distesa a terra. Porta il ginocchio verso il petto senza sollevare il bacino.", tel: ['coscia a terra, telefono appoggiato sulla coscia', 'ginocchio più vicino possibile al petto'], mus: { 'Grande gluteo': 1, 'Grande adduttore': .5 } },
  { id: 'anca-apre', nome: 'Gamba di lato', unita: '°', lati: true, rif: 45, zero: 5, fonte: 'obiettivo', nota: 'La media AAOS riportata in uno studio è 33 gradi: per la spaccata ne serve di più.', err: 5, mov: 'ancaAbd', come: "Sdraiato sul fianco, gamba di sopra tesa e piede in avanti. Sollevala di lato senza far ruotare il bacino.", tel: ['gamba di sopra appoggiata, telefono sul lato della coscia', 'gamba sollevata al massimo'], mus: { 'Adduttore': 1, 'Grande adduttore': 1, 'Gracile': 1, 'Pettineo': .7 } },
  { id: 'punta-piede', nome: 'Punta del piede', unita: '°', lati: true, rif: 50, zero: 10, fonte: 'studio', nota: 'Media di uno studio su 78 adulti: circa 50 gradi negli uomini.', err: 5, mov: 'cavPla', come: 'Seduto a gamba tesa, tallone appena fuori dal bordo. Allunga la punta del piede in avanti.', tel: ['piede ad angolo retto, telefono sul dorso del piede', 'punta allungata al massimo'], mus: { 'Tibiale anteriore': 1, 'Estensore lungo': .8 } },
  { id: 'polso-palmo', nome: 'Polso verso il palmo', unita: '°', lati: true, rif: 85, zero: 25, fonte: 'studio', nota: 'Media di uno studio su 78 adulti: circa 88 gradi.', err: 6, mov: 'polFle', come: 'Avambraccio appoggiato sul tavolo a palmo in giù, mano fuori dal bordo. Lascia scendere la mano e piegala verso di te.', tel: ['mano in linea, telefono sul dorso della mano', 'mano piegata in giù'], mus: { 'Estensore radiale': 1, 'Estensore ulnare': 1, 'Estensore delle dita': .8 } },
  { id: 'collo-gira', nome: 'Girare la testa', unita: '°', lati: true, rif: 75, zero: 20, fonte: 'obiettivo', nota: 'Le tabelle comuni indicano 70-80 gradi.', err: 7, contrario: true, mov: 'colRotO', come: 'Supino, spalle ferme. Gira la testa di lato, senza sollevarla. Il lato è quello verso cui guardi.', tel: ['naso verso il soffitto, telefono sulla fronte', 'testa girata al massimo'], mus: { 'Elevatore della scapola': .7, 'Trapezio, fibre discendenti': .7 } },
  { id: 'braccio-dietro', nome: 'Braccio indietro', unita: '°', lati: true, rif: 50, zero: 10, fonte: 'obiettivo', nota: 'Le tabelle comuni indicano 50 gradi.', err: 6, mov: 'spaEst', come: 'Prono, fronte a terra, braccio lungo il fianco. Solleva il braccio teso dietro di te, senza ruotare il busto.', tel: ['braccio a terra, telefono sul braccio', 'braccio sollevato al massimo'], mus: { 'Bicipite brachiale': 1, 'Deltoide, parte clavicolare': .8, 'Grande pettorale, capo clavicolare': .5 } },
  { id: 'busto-dietro', nome: 'Busto indietro', unita: '°', rif: 60, zero: 10, fonte: 'obiettivo', err: 7, mov: 'troEst', come: 'Prono, mani sotto le spalle. Solleva il petto tenendo il bacino a terra.', tel: ['prono, telefono in alto tra le scapole', 'petto sollevato al massimo, bacino a terra'], mus: { "Retto dell'addome": 1, 'Obliquo esterno': .5, 'Grande psoas': .4 } },
  { id: 'pinza', nome: 'Pinza da seduto', unita: '°', rif: 60, zero: 130, fonte: 'obiettivo', err: 12, mov: 'troFle', cam: 'yo-pinza', come: 'Seduto a gambe tese, scendi in avanti. È l\'angolo tra busto e cosce: più è piccolo, più sei chiuso.', mus: { 'Bicipite femorale': 1, 'Semitendinoso': 1, 'Ileocostale': .7, 'Gastrocnemio': .4 } },
  { id: 'accosciata', nome: 'Accosciata profonda', unita: '°', rif: 125, zero: 60, fonte: 'obiettivo', err: 12, mov: 'ginFle', cam: 'fl-accosciata', come: 'Scendi con i talloni a terra. È la piega delle ginocchia.', mus: { 'Soleo': .6, 'Vasto': .5, 'Grande gluteo': .5 } },
];
/* ogni giuntura e le sue direzioni. d: misura, n: nome breve, A e P: come farla nei due modi (se manca, quel modo non c'e'),
   es: esercizio dell'app che la allena, come: testo al posto di quello di misure.js */
const mano = 'Aiutati con la mano, senza strappi.', solo = 'Solo con i muscoli, senza mani e senza slancio.';
const GIUNTI = {
  spalla: { nome: 'Spalle', dir: [
    { d: 'braccio-alto', n: 'Braccio sopra la testa', A: solo, P: "Con l'altra mano, o con un peso leggero, accompagna il braccio.", es: 'fl-spalle', cam: 'fl-spalle' },
    { d: 'spalla-fuori', n: 'Rotazione esterna', A: 'Spingi tu la mano indietro, solo con i muscoli.', P: 'Lascia andare il peso della mano, o accompagnala.' },
    { d: 'spalla-dentro', n: 'Rotazione interna', A: 'Spingi tu la mano in avanti, solo con i muscoli.', P: 'Lascia andare il peso della mano, o accompagnala.' },
    { d: 'braccio-dietro', n: 'Braccio indietro', A: solo, P: 'Accompagna il braccio con un bastone tenuto dietro la schiena.' }] },
  polso: { nome: 'Polsi', dir: [{ d: 'polso', n: "Verso il dorso", A: solo, P: mano, come: 'Avambraccio appoggiato sul tavolo a palmo in giù, mano fuori dal bordo. Porta la mano indietro, verso di te.', es: 'ri-polsi' }, { d: 'polso-palmo', n: 'Verso il palmo', A: solo, P: mano }] },
  collo: { nome: 'Collo', dir: [{ d: 'collo-gira', n: 'Girare la testa', A: 'Lento, senza spingere con le mani.' }, { d: 'collo-lato', n: 'Inclinare di lato', A: 'Lento, senza tirare con la mano.' }] },
  colonna: { nome: 'Colonna', dir: [{ d: 'torace', n: 'Rotazione del torace', A: solo, P: "Con la mano a terra spingi un po' di più." }, { d: 'busto-dietro', n: 'Busto indietro', A: 'Solo con la schiena, mani sollevate da terra.', P: 'Spingi con le mani, senza forzare i lombi.', es: 'ponte-completo' }, { d: 'dita-terra', n: 'Dita verso terra', P: 'Lascia scendere il peso della testa e delle braccia.', es: 'yo-pinza' }, { d: 'pinza', n: 'Pinza da seduto', P: 'Aiutati con le mani sulle gambe, senza strappi.', es: 'yo-pinza', cam: 'yo-pinza' }] },
  anca: { nome: 'Anche', dir: [
    { d: 'gamba-tesa', n: 'Gamba tesa in alto', A: solo, P: 'Tira la gamba con una cinghia o un asciugamano.', es: 'yo-pinza' }, { d: 'ginocchio-petto', n: 'Ginocchio al petto', A: solo, P: 'Tira il ginocchio con le mani.', es: 'fl-accosciata' },
    { d: 'thomas', n: 'Indietro', P: 'Lascia cadere la coscia con il suo peso.', es: 'spaccata-affondo' }, { d: 'anca-apre', n: 'Di lato', A: solo, P: 'Solleva la gamba con una cinghia.', es: 'fl-apertura', cam: 'fl-apertura' },
    { d: 'farfalla', n: 'Farfalla', P: 'Lascia cadere le ginocchia con il loro peso.', es: 'fl-apertura' }, { d: 'anca-fuori', n: 'Rotazione esterna', A: 'Porta tu il piede verso l\'altra gamba, solo con i muscoli.', P: 'Lascia cadere il piede con il suo peso.', es: 'anche-90-90' }, { d: 'anca-dentro', n: 'Rotazione interna', A: 'Porta tu il piede in fuori, solo con i muscoli.', P: 'Lascia cadere il piede con il suo peso.', es: 'anche-90-90' }] },
  ginocchio: { nome: 'Ginocchia', dir: [{ d: 'tallone-gluteo', n: 'Tallone al gluteo', A: solo, P: 'Tira il piede con la mano.', come: 'Prono, bacino fermo a terra. Porta il tallone verso il gluteo.' }, { d: 'accosciata', n: 'Piega in accosciata', P: 'Usa il peso del corpo.', es: 'fl-accosciata', cam: 'fl-accosciata' }] },
  caviglia: { nome: 'Caviglie', dir: [{ d: 'ginocchio-muro', n: 'Ginocchio al muro', P: 'Usa il peso del corpo, tallone a terra.', es: 'ri-caviglie' }, { d: 'punta-piede', n: 'Punta del piede', A: solo, P: 'Spingi il dorso del piede con la mano.' }] } };
/* da quali direzioni dipende un obiettivo: scelta di Claude, da tarare */
const SERVE = { loto: ['anca-fuori', 'farfalla', 'tallone-gluteo'], verticale: ['braccio-alto', 'polso'], spaccate: ['gamba-tesa', 'thomas', 'anca-apre'], acrobazie: ['braccio-alto', 'polso', 'torace', 'gamba-tesa'], forza: ['ginocchio-muro', 'braccio-alto'] };
/* prove con la fotocamera -> lettura. L'apertura e' tra le due cosce: meta' per lato */
const CAMERA = { 'fl-spalle': ['braccio-alto', 'A', 1], 'fl-apertura': ['anca-apre', 'P', .5], 'yo-pinza': ['pinza', 'P', 1], 'fl-accosciata': ['accosciata', 'P', 1] };
const LATI = ['R', 'L'], per = id => EXTRA.find(m => m.id === id) || MI.per(id);
const DIR = {}; for (const g in GIUNTI) for (const q of GIUNTI[g].dir) DIR[q.d] = Object.assign({ g }, q);
const modi = id => ['A', 'P'].filter(k => DIR[id][k]);
/* muscoli della misura -> gruppi di muscoli.js */
const GRUPPO = {}; for (const id in DIR) { const r = {}; for (const [n, w] of Object.entries(per(id).mus)) for (const g in MU.GRUPPI) if (MU.GRUPPI[g][1].some(x => n.startsWith(x) || x.startsWith(n))) r[g] = Math.max(r[g] || 0, w); GRUPPO[id] = r; }
const perc = (m, v) => { const z = m.zero || 0; return Math.max(0, Math.min(120, (v - z) / (m.rif - z) * 100)); };

function crea(letture, tentativi = []) {
  const L = letture.filter(x => x && DIR[x.misura] && Number.isFinite(x.valore) && 'AP'.includes(x.modo)).concat(tentativi.filter(t => CAMERA[t.prova] && Number.isFinite(t.angolo)).map(t => { const [m, modo, k] = CAMERA[t.prova]; return { id: 'c' + t.id, misura: m, modo, lato: 'E', valore: Math.round(t.angolo * k), quando: t.quando, da: 'camera' }; })).sort((a, b) => a.quando < b.quando ? 1 : a.quando > b.quando ? -1 : 0);
  const serie = (id, modo, lato) => L.filter(x => x.misura === id && x.modo === modo && (x.lato === lato || x.lato === 'E' || lato === 'E'));
  /* ultimo valore, e quanto e' cambiato dalla volta prima oltre l'errore di misura (stesso strumento, altrimenti non si confronta) */
  function voce(id, modo, lato) { const S = serie(id, modo, lato), u = S[0]; if (!u) return null; const m = per(id), q = S.slice(1).find(x => (x.da === 'camera') === (u.da === 'camera') && u.quando !== x.quando), d = q ? (u.valore - q.valore) * (m.rif < (m.zero || 0) ? -1 : 1) : null; return { ...u, p: perc(m, u.valore), prima: q || null, cambio: d === null ? null : Math.abs(d) <= m.err ? 0 : d }; }
  /* mobilita' = da solo; se la direzione si misura solo con un aiuto, quella */
  const mob = (id, lato) => voce(id, DIR[id].A ? 'A' : 'P', lato);
  /* flessibilita' = con un aiuto; se manca, da solo vale come minimo */
  const fle = (id, lato) => { const v = voce(id, 'P', lato); if (v) return { ...v, almeno: false }; const a = voce(id, 'A', lato); return a && { ...a, almeno: !!DIR[id].P }; };
  function margine(id, lato) { if (!DIR[id].A || !DIR[id].P) return null; const a = voce(id, 'A', lato), p = voce(id, 'P', lato); if (!a || !p || (a.da === 'camera') !== (p.da === 'camera')) return null; const d = p.valore - a.valore; return d > per(id).err * 1.5 ? Math.round(d) : 0; }
  const media = V => V.length ? V.reduce((a, b) => a + b, 0) / V.length : null;
  /* una giuntura: media delle direzioni misurate (al massimo 100 l'una, cosi' una sciolta non nasconde una rigida) e la direzione piu' stretta */
  function giunto(g) { const D = GIUNTI[g].dir, r = { g, nome: GIUNTI[g].nome, tot: D.length, fatte: D.filter(q => LATI.some(l => mob(q.d, l))).length, lati: {} };
    for (const l of LATI) { const V = D.map(q => [q, mob(q.d, l)]).filter(x => x[1]); r.lati[l] = V.length ? { p: Math.round(media(V.map(x => Math.min(100, x[1].p)))), stretta: V.reduce((a, b) => b[1].p < a[1].p ? b : a)[0].d } : null; }
    const v = LATI.map(l => r.lati[l]).filter(Boolean); r.p = v.length ? Math.round(media(v.map(x => x.p))) : null; return r; }
  function gruppo(g) { const r = { g, nome: MU.GRUPPI[g][0], lati: {}, da: Object.keys(GRUPPO).filter(id => (GRUPPO[id][g] || 0) >= .6).sort((a, b) => GRUPPO[b][g] - GRUPPO[a][g]) };
    for (const l of LATI) { let s = 0, w = 0, alm = false; for (const id of r.da) { const v = fle(id, per(id).contrario ? (l === 'R' ? 'L' : 'R') : l); if (v) { const k = GRUPPO[id][g]; s += v.p * k; w += k; alm = alm || v.almeno; } } r.lati[l] = w ? { p: Math.round(s / w), almeno: alm } : null; }
    const v = LATI.map(l => r.lati[l]).filter(Boolean); r.p = v.length ? Math.round(media(v.map(x => x.p))) : null; r.almeno = v.some(x => x.almeno); return r; }
  /* differenza tra i lati oltre l'errore: chi e' indietro */
  function lati(id, modo) { const a = voce(id, modo, 'R'), b = voce(id, modo, 'L'); if (!a || !b || a.lato === 'E' || b.lato === 'E') return null; const d = (a.valore - b.valore) * (per(id).rif < (per(id).zero || 0) ? -1 : 1); return Math.abs(d) <= per(id).err ? { d: 0 } : { d: Math.abs(d), indietro: d > 0 ? 'L' : 'R' }; }
  /* da misurare: prima quello che serve agli obiettivi, nell'ordine; poi il resto; vecchio = oltre 28 giorni */
  function daFare(obiettivi = [], ora = Date.now(), tutte) { const pr = [...new Set(obiettivi.flatMap(o => SERVE[o] || []))], O = [...pr, ...Object.keys(DIR).filter(d => !pr.includes(d))]; return O.map(id => { const k = DIR[id].A ? 'A' : 'P', v = (per(id).lati ? LATI : ['E']).map(l => voce(id, k, l)), g = v.some(x => !x) ? null : Math.max(...v.map(x => (ora - Date.parse(x.quando)) / 864e5)); return { id, modo: k, giorni: g, serve: pr.includes(id) }; }).filter(x => x.giorni === null || x.giorni >= 28).slice(0, tutte ? 99 : 5); }
  /* un obiettivo su una direzione: conta il lato piu' indietro */
  function obiettivo(o) { const m = per(o.misura), v = (m.lati ? LATI : ['E']).map(l => voce(o.misura, o.modo, l)), giu = m.rif < (m.zero || 0); if (v.some(x => !x)) return { p: 0, valore: null, fatto: false }; const x = giu ? Math.max(...v.map(y => y.valore)) : Math.min(...v.map(y => y.valore)), S = L.filter(y => y.misura === o.misura && y.modo === o.modo), da = S[S.length - 1].valore, z = m.zero || 0; return { valore: x, da, fatto: giu ? x <= o.valore : x >= o.valore, p: Math.max(0, Math.min(1, (x - z) / ((o.valore - z) || 1))) }; }
  return { L, voce, mob, fle, margine, giunto, gruppo, lati, daFare, obiettivo, serie };
}
const API = { GIUNTI, DIR, EXTRA, SERVE, CAMERA, GRUPPO, LATI, per, modi, perc, crea }; if (typeof module !== 'undefined') module.exports = API; else radice.Mobilita = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
