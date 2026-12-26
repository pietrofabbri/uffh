/* test.js — le sedute e il test di uffh dentro l'Allenatore (il programma lo calcola programma.js; le pagine «Oggi» e «Obiettivi» stanno in oggi.js): prove, scale e omino vengono da ../test-iniziale (copiati in omino/ da strumenti/assembla.sh).
   Riprende dal punto raggiunto: propone il gradino sopra l'ultimo riuscito e si ferma quando trova il limite (stessa regola di test-iniziale/app.js).
   Risultati nella collezione `tentativi`, stesso formato di test-iniziale. */
'use strict';
if (typeof PROVE !== 'undefined' && window.Allenatore) {
const $ = i => document.getElementById(i), A = window.Allenatore, pan = $('prova'), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), cap = s => s[0].toUpperCase() + s.slice(1);
/* La fotocamera guarda ogni prova confrontandola con l'omino (segui.js). ES: le prove a ripetizioni che anche il motore a regole sa contare: li' il conteggio e' suo, perche' tarato su serie vere; e l'esercizio con cui la serie entra in «I miei muscoli» */
const ES = { 'verticale-wall-walk': 'verticale-cammina', 'verticale-al-muro': 'verticale-muro', 'squat-assistito': 'squat', 'squat-bulgaro': 'squat-bulgaro', 'pistol-squat-assistito': 'squat-pistol', 'pushup-ginocchia': 'piegamenti-ginocchia', 'pushup-standard': 'piegamenti', 'pike-pushup': 'pike', 'pike-pushup-rialzato': 'pike-piedi-alti',
  'hollow-body-hold': 'hollow', 'l-sit-tuck-hold': 'cal-tuck', 'superman-wty': 'ytw', 'crow-pose-completo': 'yoga-Bakasana', 'crane-pose': 'yoga-Bakasana', 'corvo-alto': 'yoga-Bakasana', 'ponte-spalle': 'ponte', 'plank-avambracci': 'plank', 'plank-sollevamento-gamba': 'plank-gamba', 'plank-updown': 'plank-su-giu', 'plank-ginocchio-al-petto': 'scalatore', 'acrobazie-animal-flow': 'af-bestia-cammina', 'planche-lean': 'cal-planche-avanti',
  'plank-laterale-avambraccio': 'plank-laterale', 'plank-laterale-abduzione-gamba': 'plank-stella', 'anche-90-90': 'mob-anche90', 'tc-mono-aperti': 'tai-gallo', 'tc-mono-chiusi': 'tai-gallo', 'tc-zhan-zhuang': 'tai-colonna', 'yo-guerriero': 'yoga-Veerabhadrasana', 'yo-pinza': 'mob-pinza', 'fl-accosciata': 'mob-squat' };
const CONTA_REGOLE = /^(squat-assistito|squat-bulgaro|pistol-squat-assistito|pushup-ginocchia|pushup-standard|pike-pushup|pike-pushup-rialzato|ponte-spalle|verticale-wall-walk)$/;
/* da dove guardare: l = di lato, f = di fronte. terra = telefono basso e in orizzontale */
const FRONTE = /^(superman-wty|plank-laterale|anche-90|loto|tc-|yo-respiro|yo-guerriero|fl-apertura|an-gamba-lato|an-divaricata|verticale-shoulder)/, ALTO = /^(squat|pistol|tc-|yo-saluto|yo-guerriero|fl-spalle|fl-accosciata|an-gamba|an-tallone|an-divaricata|rematore|verticale|acrobazie-cartwheel)/;
const dove = p => { const f = FRONTE.test(p.id), su = ALTO.test(p.id), lungo = /^(tc-camminata|yo-saluto|verticale|acrobazie)/.test(p.id); return { f, su, frase: `Telefono ${su ? 'in verticale, all\'altezza del bacino' : 'in orizzontale, a 30-50 cm da terra (su una sedia bassa o dei libri)'}, a ${lungo ? '3 metri e mezzo' : su ? '3 metri' : '2 metri e mezzo'}, puntato dritto e non inclinato.`, corpo: f ? 'Tu di fronte al telefono.' : 'Tu di lato rispetto al telefono.', breve: su ? 'telefono all\'altezza del bacino, più lontano' : 'telefono basso e in orizzontale, più lontano' }; };
/* la misura rapida: cinque qualita', una prova sola per ognuna delle voci, alternate cosi' una parte riposa mentre lavora l'altra */
const QUALITA = { Forza: ['pushup-standard', 'rematore-fascia', 'pistol-squat-assistito', 'hollow-body-hold'], Flessibilità: ['fl-spalle', 'yo-pinza', 'fl-apertura', 'fl-accosciata', 'an-spaccata', 'an-divaricata'], 'Ampiezza attiva': ['an-gamba-avanti', 'an-gamba-lato', 'an-gamba-dietro', 'an-tallone'], Equilibrio: ['tc-mono-chiusi'], Abilità: ['crow-pose-completo', 'acrobazie-animal-flow'], Respiro: ['yo-respiro'] };
const RAPIDA = ['fl-spalle', 'pushup-standard', 'fl-accosciata', 'rematore-fascia', 'tc-mono-chiusi', 'crow-pose-completo', 'yo-pinza', 'pistol-squat-assistito', 'fl-apertura', 'hollow-body-hold', 'acrobazie-animal-flow', 'yo-respiro'], GIORNI = 28;
const minuti = p => ((p.tipo === 'tempo' ? Math.min(p.max || 99, p.soglia * 1.3) : p.tipo === 'respiri' ? 60 : 40) * (p.lati ? 2 : 1) + 35) / 60;
/* quanto ne restava -> sforzo da 1 a 10 (10 meno le ripetizioni rimaste): serve a «I miei muscoli» */
const RISERVA = { rip: ['Niente', '1 o 2', 'Da 3 a 5', 'Di più'], tempo: ['Niente', 'Pochi secondi', 'Un terzo', 'Di più'] }, SFORZO = [10, 8, 6, 4];
const PR = Programma.crea(PROVE, SCALE, Mobilita);
const ESITI = { bene: 'Andata bene', cosi: 'Così così', non: 'Non ancora' }, LATI = ['destra', 'sinistra'], UNITA = { tempo: 'secondi', rip: 'ripetizioni', respiri: 'respiri', giri: 'giri' };
const prova = id => PROVE.find(p => p.id === id), nome = p => p.nome || CATALOGO[p.id].nome, scala = id => SCALE.find(s => s.passi.includes(id));

/* ---- memoria */
const K = 'allenatore_tentativi_v1', KA = 'allenatore_test_aperto'; let tent = [], db = null, saltate = new Set();
try { tent = JSON.parse(localStorage[K] || '[]').filter(t => prova(t.prova)); } catch (_) {}
const locale = () => { try { localStorage[K] = JSON.stringify(tent); } catch (_) {} };
const ultimo = id => tent.filter(t => t.prova === id).sort((a, b) => a.quando < b.quando ? 1 : -1)[0];
function stato(sc) {
  let su = -1; sc.passi.forEach((id, i) => { if (ultimo(id)?.esito === 'bene') su = i; });
  let pr = null; const libero = i => i >= 0 && i < sc.passi.length && !ultimo(sc.passi[i]);
  if (su >= 0) pr = libero(su + 1) ? su + 1 : null; else { let i = sc.da; while (i > 0 && ultimo(sc.passi[i])) i--; pr = libero(i) ? i : null; }
  return { su: su >= 0 ? sc.passi[su] : null, prossimo: pr === null ? null : sc.passi[pr], cima: su === sc.passi.length - 1 };
}
const sopra = id => { const s = scala(id); return !!s && s.passi.slice(s.passi.indexOf(id) + 1).some(x => { const u = ultimo(x); return u && u.esito === 'bene' && Date.now() - new Date(u.quando) < GIORNI * 864e5; }); };
const fresca = id => { const u = ultimo(id), p = prova(id); return !p.misura && sopra(id) || !!u && !u.daRifare && Date.now() - new Date(u.quando) < GIORNI * 864e5 && (!p.misura || Number.isFinite(u.angolo) || u.senzaCamera); };
const rapida = () => RAPIDA.filter(id => !fresca(id)).map(prova), percorso = () => [...tent.filter(t => t.daRifare && ultimo(t.prova) === t).map(t => prova(t.prova)), ...SCALE.map(s => stato(s).prossimo).filter(Boolean).map(prova)].filter((p, i, a) => a.indexOf(p) === i);
let giroOra = 'rapida'; const daFare = () => giroOra === 'rapida' ? rapida() : percorso();
const seguente = dopo => { const F = daFare(), k = dopo ? F.findIndex(p => p.id === dopo) : -1, L = F.filter(p => !saltate.has(p.id) && p.id !== dopo); if (giroOra === 'rapida' && dopo) { const r = RAPIDA.indexOf(dopo); return L.find(p => RAPIDA.indexOf(p.id) > r) || L[0] || null; } return L[Math.max(0, k)] || L[0] || null; };

/* ---- omino: si scarica solo col test aperto */
const S = { p: null, fase: '', lato: 0, valori: [], mis: [], t: 0, giro: 0, sec: 0, manca: 0, detto: -1, val: 0, scelto: null, ris: null, riposo: 0, passo: null };
/* la seduta in corso: { tipo, passi, k: passo, s: serie, v1: valore della misura, inizio, fatti } */
const KS = 'allenatore_seduta_aperta', KF = 'allenatore_sedute_v1', KO = 'allenatore_obiettivi_v1'; let sed = null, sedute = [], obiettivi = Programma.ORDINE.map(id => ({ id, si: true }));
try { sed = JSON.parse(localStorage[KS] || 'null'); if (sed && (Date.now() - new Date(sed.inizio) > 12 * 36e5 || !sed.passi.every(o => prova(o.id)))) sed = null; sedute = JSON.parse(localStorage[KF] || '[]'); obiettivi = JSON.parse(localStorage[KO] || 'null') || obiettivi; }  catch (_) {}
obiettivi = PR.normalizza(obiettivi);
const tieniSed = () => { try { sed ? localStorage[KS] = JSON.stringify(sed) : localStorage.removeItem(KS); localStorage[KF] = JSON.stringify(sedute); localStorage[KO] = JSON.stringify(obiettivi); } catch (_) {} };
const misuraOra = () => !!S.passo && S.passo.misura && sed.s === 0;
/* a quanto puntare adesso */
const meta = () => { const p = S.p, o = S.passo, t = p.soglia || p.giri || 0; if (!o) return t; if (p.tipo === 'giri') return o.dose || p.giri; if (o.misura && sed.s === 0) return o.tetto || o.mira || t; return o.misura ? o.tetto || PR.dopo(p, sed.v1 || o.dose || t) : o.dose; };
let modello = null, giriV = 0, scatto = 0; let scena = null, moto = null, anim = null, qd = [], prima = 0, aperto = false, pronto = null, quadro = -1;
const file = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = f; s.onload = ok; s.onerror = () => no(new Error(f)); document.head.append(s); });
const omino = () => pronto ||= (async () => { window.ATLANTE_QUI = 'corpo/'; $('etich').textContent = 'Carico l\'omino in 3D…';
  try { if (!window.THREE) await file('corpo/three.min.js'); for (const f of ['corpo-mobile', 'moto', 'corpo', 'muscoli-omino', 'pose']) await file('omino/' + f + '.js'); await file('omino/omino.js'); if (!window.Segui) await file('segui.js'); $('telaO').hidden = false; scena = creaScena($('telaO')); carica(); scena.corpo.then(() => { if (aperto) $('etich').textContent = ''; }); requestAnimationFrame(passo); }
  catch (e) { console.error(e); $('telaO').hidden = true; $('etich').textContent = 'L\'omino in 3D non si è caricato: segui la descrizione.'; } })();
function carica() {
  if (typeof MOTO === 'undefined' || !scena) return; const sin = S.lato === 1, id = S.p ? S.p.id : 'tc-zhan-zhuang'; anim = POSE[id];
  qd = anim.quadri.map(([p, s, et, re, o]) => ({ p: sin ? specchia(p) : p, s, et: sin ? et.replace(/destr/g, '#').replace(/sinistr/g, 'destr').replace(/#/g, 'sinistr') : et, re, taglio: o?.taglio, alza: sin ? o?.alza?.map(k => k[0] + (k[1] === 'R' ? 'L' : 'R')) : o?.alza }));
  modello = Segui.modello(anim, MOTO, scheletro); moto = MOTO.crea(qd, anim); MUSCOLI.esercizio(id, sin); S.t = 0; S.giro = 0; quadro = -1; scena.scenografia(anim.scena, sin); Object.assign(scena.vista, { el: anim.cam.el, dist: anim.cam.dist, c: anim.cam.c, zoom: 1, az: sin ? Math.PI - anim.cam.az : anim.cam.az }); if (S.fase === 'scheda' || S.fase === 'cambio') vista();
}
/* «devi vederti così»: l'omino si gira come ti vedra' il telefono */
const vista = () => { if (!scena || !S.p) return; const d = dove(S.p); Object.assign(scena.vista, { az: d.f ? Math.PI / 2 : 0, el: .05, zoom: 1 }); };
const tiene = () => anim && anim.tieni !== undefined, calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
function passo(ora) {
  if (!aperto) { prima = 0; pronto && setTimeout(() => requestAnimationFrame(passo), 400); return; } requestAnimationFrame(passo); const dt = prima ? Math.min(.1, (ora - prima) / 1000) : 0; prima = ora;
  const live = document.body.classList.contains('vivo'); if (!moto) return; const corso = S.fase === 'corso' || live, conto = S.fase === 'conto'; if ((!calmo || corso) && !(conto && !tiene())) S.t += dt; let q, x = 0;
  if (tiene()) q = moto.tenuta(S.t, corso || conto); else { const D = moto.durata; while (S.t >= D) { S.t -= D; S.giro++; giriV++; if (S.fase === 'corso') giro(); } q = moto.posa(S.giro * D + S.t); if (anim.passo) x = q.p.pel[0]; }
  if (q.i !== quadro) { quadro = q.i; if (S.fase === 'corso' && !tiene()) { $('avvisoVivo').hidden = false; $('avvisoVivo').textContent = qd[q.i].et; if (S.p.tipo === 'giri') A.parla(qd[q.i].et, true); } }
  if (S.fase === 'anteprima' || live) didascalia(q.i, live); if (live && ++scatto % 3) return;   /* dal vivo l'omino va piano, per lasciare forza al lettore */
  scena.disegna(q.p, Math.sin(ora / 1000 * Math.PI * 2 / 5), !(anim.occhi === false && q.i === anim.tieni)); scena.rendi(x);
}

let didOra = ''; function didascalia(i, live) { const f = qd[i]; if (!f) return; const r = { in: 'Inspira', out: 'Espira' }[f.re] || (live ? 'Respira' : ''), h = `<b>${esc(r)}</b><span>${esc(f.et)}</span>`; if (h !== didOra) { didOra = h; $('did').innerHTML = h; } $('did').hidden = false; }

/* ---- senza fotocamera: conto alla rovescia, poi conta il tempo o i giri dell'omino. Usa l'orologio, non i fotogrammi */
let orologio = null, t0 = 0, blocco = null;
const numero = (a, b) => { $('grande').hidden = false; $('grande').innerHTML = a + (b ? `<small>${b}</small>` : ''); };
function via() {
  A.sveglia(); carica(); S.fase = 'conto'; S.val = 0; S.sec = 0; S.detto = -1; t0 = performance.now() + Math.max(6, tiene() && moto ? moto.entrata : 0) * 1000; document.body.classList.add('facendo'); A.parla(nome(S.p) + quale() + '. Preparati.', true);
  try { navigator.wakeLock.request('screen').then(w => { blocco = w; }, () => {}); } catch (_) {}
  disegna(); su(); clearInterval(orologio); orologio = setInterval(batti, 100);
}
function batti() {
  const p = S.p, s = (performance.now() - t0) / 1000;
  if (S.fase === 'conto') { if (s >= 0) { S.fase = 'corso'; S.giro = 0; if (moto && tiene()) S.t = Math.max(S.t, moto.entrata || 0); else S.t = 0; quadro = -1; A.suona(880); if (p.tipo !== 'giri') A.parla('Via', true); disegna(); } else { const n = Math.ceil(-s); numero(n); if (n !== S.detto && n <= 3) { S.detto = n; A.suona(520); } return; } }
  if (S.fase !== 'corso') return; const x = Math.floor(s), nuovo = x !== S.sec; S.sec = x;
  if (p.tipo === 'tempo') { numero(x, 'secondi'); if (nuovo && x && x % 10 === 0) A.parla(String(x), true); if (nuovo && x === meta()) { A.suona(660); if (S.passo && !misuraOra()) A.parla('Tempo fatto. Quando vuoi, fermati.', true); } if (x >= (p.max || 300)) fine(); }
  else if (p.tipo === 'respiri') { numero(S.val, 'respiri, ancora ' + Math.max(0, p.max - x) + ' s'); if (x >= p.max) fine(); }
  else if (p.tipo === 'giri') numero(Math.min(meta(), S.giro + 1), 'di ' + meta() + ' giri'); else numero(S.val, 'ripetizioni');
}
function giro() { if (S.p.tipo === 'rip') { S.val++; A.parla(String(S.val), true); if (S.val >= 100) fine(); } else if (S.p.tipo === 'giri') { S.val = S.giro; if (S.giro >= meta()) fine(); } }
function smonta() { clearInterval(orologio); $('grande').hidden = true; $('avvisoVivo').hidden = true; document.body.classList.remove('facendo'); try { blocco && blocco.release(); } catch (_) {} blocco = null; }
function fine() { if (S.fase !== 'corso') return; const v = S.p.tipo === 'tempo' ? S.sec : S.val; smonta(); A.suona(440); chiudiLato(v, null); }
function chiudiLato(v, m) {
  S.valori[S.lato] = v; S.mis[S.lato] = m;
  if (S.p.lati && S.lato === 0) { S.lato = 1; S.fase = 'cambio'; A.parla('Bene. Riposa, poi cambia lato.', true); } else if (S.passo && !misuraOra()) return serieFatta(); else { S.fase = 'esito'; S.scelto = S.ris = null; S.lato = 0; A.parla('Finito. Dimmi com\'è andata.', true); if (S.p.soglia) S.scelto = proponi(); const A0 = S.p.misura && S.mis.filter(m => m && Number.isFinite(m.angolo)).map(m => m.angolo); if (A0 && A0.length) S.scelto = giudizio(S.p.misura, S.p.misura.piu === false ? Math.max(...A0) : Math.min(...A0)); }
  carica(); ricorda(); disegna(); su();
}
/* la cosa piu' grande fatta finora in una prova: gradi, secondi o ripetizioni; per lato se la prova ha due lati */
const record = (p, lato = 0, prima) => { const T = tent.filter(t => t.prova === p.id && t !== prima && (!prima || t.quando < prima.quando)), V = T.map(t => p.misura ? t.angoli ? t.angoli[lato] : t.angolo : p.tipo === 'giri' ? null : t.valori[p.lati ? lato : 0]).filter(v => Number.isFinite(v) && v > 0); return V.length ? (p.misura && p.misura.piu === false ? Math.min(...V) : Math.max(...V)) : null; };
/* la misura d'angolo si giudica da sola: raggiunto il traguardo, vicino, lontano */
const giudizio = (mi, a) => { const v = mi.piu === false ? mi.meta * 2 - a : a; return v >= mi.meta ? 'bene' : v >= mi.meta * .6 ? 'cosi' : 'non'; };
const proponi = () => { const m = Math.min(...S.valori); return m >= S.p.soglia ? 'bene' : m >= S.p.soglia / 2 ? 'cosi' : 'non'; };
const quale = () => S.p.lati ? ', ' + S.p.lati + ' ' + LATI[S.lato] : '';

/* ---- con la fotocamera */
async function camera() {
  const p = S.p, d = dove(p); if (!modello) { A.dimmi('L\'omino non si è ancora caricato: aspetta qualche secondo e riprova.', true); return; } ricorda(true); S.t = 0; giriV = 0; S.fase = 'vivo'; scena && Object.assign(scena.vista, { az: d.f ? Math.PI / 2 : 0, el: .05, zoom: .68 });
  const r = await A.seguiVivo({ nome: nome(p) + quale(), M: modello, es: CONTA_REGOLE.test(p.id) ? ES[p.id] : null, tempo: p.tipo === 'tempo', soglia: meta(), fissa: !!S.passo && !misuraOra(), u: UNITA[p.tipo], misura: p.misura, record: record(p, S.lato), oscilla: /^tc-mono/.test(p.id), inquadra: d.breve, giriOmino: () => giriV }); $('did').hidden = true; didOra = ''; if (S.p !== p) return;
  if (!r) { S.fase = 'scheda'; ricorda(); disegna(); return; } const v = p.tipo === 'tempo' ? r.secondi : r.conta, cons = Object.entries(r.consigli).sort((a, b) => b[1] - a[1]).filter(x => x[1] > 8).slice(0, 3).map(x => x[0]);
  chiudiLato(v, { camera: true, val: v, ritmo: r.ritmo || null, durata: r.durata, vista: r.vista, ctrl: r.ctrl, consigli: cons, ...(r.angolo ? { esame: r.angolo, ...(r.angolo.valore === null ? {} : { angolo: r.angolo.valore }) } : {}), ...(r.oscilla ? { oscilla: r.oscilla } : {}) });
}

/* ---- pagine del pannello */
const su = () => scrollTo(0, 0);
function apri(id, passo) { S.passo = passo || null; document.body.dataset.tab = 'oggi'; saltate.delete(id); const p = prova(id); Object.assign(S, { p, fase: 'anteprima', lato: 0, valori: [], mis: [], scelto: null, ris: null }); mostraTest(true); ricorda(); disegna(); su(); }
function mostraTest(si) { aperto = si; document.body.classList.toggle('dentro', si && !!S.p); document.body.classList.toggle('test', si); $('telaO').hidden = !si || !scena; $('prova').hidden = !si; if (si) { $('etich').textContent = ''; omino(); if (scena) carica(); } else { smonta(); S.p = null; S.fase = ''; $('etich').textContent = ''; A.esempio(); } }
/* se la pagina si ricarica (succede quando si concede la fotocamera) si riapre qui */
function ricorda(cam) { try { localStorage[KA] = S.p ? JSON.stringify({ id: S.p.id, lato: S.lato, valori: S.valori, mis: S.mis, fase: S.fase, giro: giroOra, sed: !!S.passo, cam: !!cam, t: Date.now() }) : 'chiuso'; } catch (_) {} }
const testoVal = t => { const p = prova(t.prova); if (p.tipo === 'giri') return ''; if (p.misura && Number.isFinite(t.angolo)) return t.angoli ? ['dx', 'sx'].map((l, i) => t.angoli[i] === null ? '' : `${l} ${t.angoli[i]}°`).filter(Boolean).join(', ') : t.angolo + '°'; const u = { tempo: ' s', rip: ' rip.', respiri: ' respiri' }[p.tipo]; return p.lati ? `dx ${t.valori[0]}, sx ${t.valori[1]}${u}` : t.valori[0] + u; };
function elencoProve() {
  const F = daFare(), fatte = PROVE.filter(p => ultimo(p.id)); return `<details class="tutte"><summary>Tutte le prove: ${fatte.length} fatte, ${F.length} da fare</summary>${[['corpo', 'Corpo libero'], ['taichi', 'Tai chi'], ['yoga', 'Yoga']].map(([k, t]) => { const v = F.filter(p => p.sez === k); return v.length ? `<h3>${t}</h3>` + v.map(p => `<button data-vai="${p.id}"${S.p === p ? ' aria-current="true"' : ''}><span>${esc(nome(p))}</span><small>${p.misura ? 'misura' : ''}</small></button>`).join('') : ''; }).join('')}
    ${fatte.length ? '<h3>Già fatte</h3>' + fatte.map(p => { const u = ultimo(p.id); return `<button data-vai="${p.id}"><span>${esc(nome(p))}</span><small>${[ESITI[u.esito], testoVal(u)].filter(Boolean).join(', ')}</small></button>`; }).join('') : ''}</details>`;
}
function disegna() {
  const p = S.p, F = daFare(); $('did').hidden = S.fase !== 'anteprima'; document.body.classList.toggle('anteprima', S.fase === 'anteprima'); document.body.classList.toggle('senza', !p || S.fase === 'esito'); document.body.classList.toggle('dentro', !!p); if (!p) { S.fase === 'fine' ? Oggi.fine() : document.body.dataset.tab === 'obiettivi' ? Oggi.obiettivi() : Oggi.oggi(); return; } const n = F.filter(x => x !== p).length + 1, tot = giroOra === 'rapida' ? RAPIDA.length : n + 3, k = giroOra === 'rapida' ? RAPIDA.length - F.length : 0, c = p.tipo !== 'respiri', d = dove(p);
  const o = S.passo, N = o && sed.passi.length, cima = o ? `<div class="testaT"><span>Seduta ${sed.tipo} · ${esc(o.parte)} · ${sed.k + 1} di ${N}</span><button data-casa>Pausa</button></div><div class="passi" role="img" aria-label="Passo ${sed.k + 1} di ${N}"><i style="width:${100 * sed.k / N}%"></i></div><h1>${esc(nome(p))}</h1><p class="metro">${Oggi.compito()}</p>` : `<div class="testaT"><span>${giroOra === 'rapida' ? 'Misura rapida' : giroOra === 'sola' ? 'Pratica' : 'Prossimi gradini'}${giroOra === 'sola' ? '' : ` · ${n === 1 ? 'ultima prova' : n + ' prove'}`}</span><button data-casa>Chiudi</button></div>${giroOra === 'rapida' ? `<div class="passi" role="img" aria-label="${k} fatte su ${tot}"><i style="width:${100 * k / tot}%"></i></div>` : ''}<h1>${esc(nome(p))}</h1>`;
  let h = '';
  if (S.fase === 'conto' || S.fase === 'corso') h = cima + `<p>${esc(p.attenzione)}</p><p class="stop"><b>Fermati:</b> ${esc(p.fermati[0].toLowerCase() + p.fermati.slice(1))}</p>`;
  else if (S.fase === 'cambio') h = cima + `<p class="ok">${cap(LATI[0])}: ${p.misura && S.mis[0] && S.mis[0].camera ? Number.isFinite(S.mis[0].angolo) ? S.mis[0].angolo + '°' : S.mis[0].esame ? 'misura dubbia, puoi rifarla' : 'non misurata, puoi rifarla' : `${S.valori[0]} ${UNITA[p.tipo]}`}.</p><h2>Ora ${esc(p.lati)} sinistra</h2><p>Riposa quanto ti serve.</p><p class="nota">L'omino ora ti mostra questo lato.</p>${tasti(c)}<div class="fila"><button class="tasto" data-rifai>Rifai la destra</button></div>`;
  else if (S.fase === 'tra') h = cima + Oggi.tra(p);
  else if (S.fase === 'esito') h = cima + esito(p, c);
  else if (S.fase === 'anteprima') h = cima + (S.riposo > Date.now() ? `<p class="ok" id="riposo"></p>` : '') + `<p>Guarda un giro intero: l'omino ti mostra il movimento e il respiro. Puoi girarlo con un dito.</p><div class="fila barra"><button class="tasto pieno" data-visto>Ho capito, avanti</button><button class="tasto" data-salta>Salta</button></div><ol class="come"><li><b>Parti</b> ${esc(p.partenza)}</li><li><b>Fai</b> ${esc(p.movimento)}</li><li><b>Attento a</b> ${esc(p.attenzione)}</li><li><b>Fermati</b> ${esc(p.fermati)}</li></ol>`;
  else h = cima + (S.riposo > Date.now() ? `<p class="ok" id="riposo"></p>` : '') + (p.rischio ? '<p class="stop"><b>Solo se sei fresco.</b> Scalda i polsi, libera lo spazio intorno e scendi quando hai ancora forza.</p>' : '')
    + (p.serve ? `<p><b>Ti serve:</b> ${esc(p.serve)}.</p>` : '') + (o ? '' : p.misura ? `<p class="metro">Vai avanti e indietro quanto vuoi${p.lati ? ', prima la destra poi la sinistra' : ''}: tengo il punto più lontano, finché non tocchi «Finito». Traguardo ${p.misura.piu === false ? 'al massimo' : 'almeno'} ${p.misura.meta}°.</p>` : `<p class="metro">${p.tipo === 'giri' ? `${p.giri} giri${p.lati ? ' per lato' : ''}, poi giudichi tu la qualità.` : p.tipo === 'respiri' ? 'Un minuto: tocchi lo schermo a ogni espirazione. È l\'unica prova senza fotocamera: il respiro naturale da lontano non si vede.' : `Tutto quello che riesci a fare bene${p.lati ? ', prima la destra poi la sinistra' : ''}. Traguardo: ${p.soglia || p.max} ${UNITA[p.tipo]}.`}</p>`)
    + (c && !(o && sed.s) ? `<div class="ok"><b>Devi vederti come l'omino adesso.</b> ${d.frase} ${d.corpo} Deve entrare tutto il corpo, anche nel punto più lontano.</div><p class="nota">${p.misura ? 'Il numero grande è il tuo massimo, tenuto almeno mezzo secondo. Alla fine lo ricontrollo.' : 'Verde: a posto. Rosso: da correggere, e te lo dico a voce. Conto finché non tocchi «Finito».'}${p.id === 'spaccata-isometrie' ? ' Qui la tensione non si vede: segui il ritmo dell\'omino, conto i suoi giri.' : /tuck|compressione/.test(p.id) ? ' Qui non distinguo bene se i piedi si staccano da terra: se serve, correggi tu il numero.' : ''}</p>` : '') + tasti(c) + `<div class="fila"><button class="tasto" data-rivedi>Rivedi l'omino</button><button class="tasto" data-salta>${o && sed.s ? 'Basta serie, passa oltre' : 'Salta per ora'}</button></div>`;
  pan.innerHTML = h + (o ? Oggi.scaletta() : S.fase === 'scheda' || S.fase === 'cambio' ? elencoProve() : ''); riposo();
}
const tasti = c => `<div class="fila barra">${c ? '<button class="tasto pieno" data-cam>Falla con la fotocamera</button><button class="tasto" data-via>Senza fotocamera</button>' : '<button class="tasto pieno" data-via>Comincia</button>'}</div>`;
function esito(p, c) {
  const M = S.mis.filter(Boolean), viste = [...new Set(M.flatMap(m => [...(m.consigli || []), ...m.ctrl.filter(x => !x.ok).map(x => x.testo)]).map(x => x[0].toLowerCase() + x.slice(1)))].slice(0, 4), ang = M.map(m => m.angolo).filter(Number.isFinite), mi = p.misura;
  if (mi && M.length && M.some(m => m.esame || m.camera)) { const n = p.lati ? LATI : [''], E = n.map((l, i) => { const m = S.mis[i], x = m && m.esame, r = record(p, i), nome1 = p.lati ? cap(p.lati) + ' ' + l : mi.nome; if (!x) return `<p class="stop"><b>${esc(nome1)}: non misurata.</b> Non ti ho visto bene abbastanza a lungo: ${esc(dove(p).corpo.toLowerCase())}</p>`; if (x.esito === 'dubbia') return `<p class="stop"><b>${esc(nome1)}: misura dubbia.</b> Le due letture non concordano (${x.vivo}° e ${x.controllo}°), quindi non la salvo. Più luce, vestiti aderenti e telefono dritto aiutano.</p>`; const nuovo = r !== null && (mi.piu === false ? x.valore < r : x.valore > r); return `<div class="angolo"><span>${esc(nome1)}</span><b>${x.valore}°</b><small>${r === null ? 'prima misura' : nuovo ? `nuovo record, prima ${r}°` : `record ${r}°`}${x.esito === 'una' ? '. Una lettura sola, senza controllo' : ''}</small></div>`; }).join(''), ok = ang.length === n.length;
    return `<h2>Il tuo massimo</h2>${E}<p class="nota">Traguardo ${mi.piu === false ? 'al massimo' : 'almeno'} ${mi.meta}°. L'errore tipico è di 5-10°: contano le differenze più grandi.</p><label for="notaT">Note (facoltative)</label><textarea id="notaT"></textarea><div class="fila barra">${ang.length ? `<button class="tasto pieno" data-salva>${ok ? 'Salva e continua' : 'Salva quella riuscita'}</button><button class="tasto" data-rifai>Rifai</button>` : `<button class="tasto pieno" data-rifai>Rifai</button><button class="tasto" data-salta>Salta</button>`}</div>`; }
  return `<h2>Com'è andata${S.passo && S.passo.serie > 1 ? ' la prima serie' : ''}?</h2>${M.length && M.some(m => !m.val) ? '<p class="stop">Non sono riuscito a misurare: scrivi tu quanto hai fatto.</p>' : ''}${mi && ang.length ? `<p class="ok"><b>${esc(mi.nome)}: ${ang[0]}°</b><br>Traguardo ${mi.piu ? 'almeno' : 'al massimo'} ${mi.meta}°. L'errore può arrivare a 10-15°: conta il confronto con la prossima volta.</p>` : ''}${p.tipo === 'giri' ? '' : S.valori.map((v, i) => `<div class="conta"><span>${p.lati ? cap(p.lati) + ' ' + LATI[i] + ', ' : ''}${UNITA[p.tipo]}</span><button data-pm="${i},-1" aria-label="Meno uno">−</button><b>${v}</b><button data-pm="${i},1" aria-label="Più uno">+</button></div>`).join('')}
    ${p.tipo === 'tempo' && !M.length ? '<p class="nota">Togli i secondi che hai usato per arrivare al tasto.</p>' : ''}${viste.length ? `<p class="nota">Da curare: ${esc(viste.join('; '))}.</p>` : ''}${p.giudica ? `<p>${esc(p.giudica)}</p>` : ''}
    <div class="scelte" role="group" aria-label="Esito">${Object.entries(ESITI).map(([k, t]) => `<button data-esito="${k}" aria-pressed="${S.scelto === k}">${t}</button>`).join('')}</div>${p.soglia ? `<p class="nota">Proposta rispetto a ${p.soglia} ${UNITA[p.tipo]}. Cambiala se la forma dice altro.</p>` : ''}
    ${RISERVA[p.tipo] ? `<h3>Quanto ne avevi ancora?</h3><div class="scelte" role="group" aria-label="Quanto ne avevi ancora">${RISERVA[p.tipo].map((t, i) => `<button data-ris="${i}" aria-pressed="${S.ris === i}">${t}</button>`).join('')}</div>` : ''}
    <label for="notaT">Nota, se vuoi</label><textarea id="notaT" rows="2" placeholder="Es. polso destro rigido"></textarea><div class="fila"><button class="tasto pieno" data-salva${S.scelto ? '' : ' disabled'}>Salva e vai avanti</button><button class="tasto" data-rifai>Rifai</button></div>`;
}
/* ---- profilo: le cinque qualita', che cosa manca, i prossimi gradini */
const quota = id => { const u = ultimo(id), p = prova(id); if (!p.misura && sopra(id)) return 1; if (!u) return null; if (p.misura) return Number.isFinite(u.angolo) ? (p.misura.piu ? Math.min(1, Math.max(0, (u.angolo - p.misura.meta * .6) / (p.misura.meta * .4))) : Math.min(1, Math.max(0, (p.misura.meta * 2 - u.angolo) / p.misura.meta))) : null; if (p.tipo === 'giri' || p.tipo === 'respiri') return { bene: 1, cosi: .6, non: .2 }[u.esito]; return Math.min(1, Math.min(...u.valori) / p.soglia); };
let zR = null; function riposo() { clearInterval(zR); const q = $('riposo'); if (!q) return; const f = () => { const s = Math.ceil((S.riposo - Date.now()) / 1000); if (!q.isConnected) return clearInterval(zR); q.textContent = s > 0 ? `Recupero: ancora ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Recupero finito. Quando sei pronto, vai.'; if (s <= 0) { clearInterval(zR); if (S.passo) { A.suona(660); A.parla('Recupero finito', true); } } }; f(); zR = setInterval(f, 500); }
/* anche tra le serie, cosi' conta in «I miei muscoli»: solo se unita' e esercizio coincidono */
function inSerie(p, id, ris) {
  const e = Esercizi.PER_ID[ES[p.id]], ora = Date.now(); if (!e || !((p.tipo === 'tempo' && e.tipo === 's') || (p.tipo === 'rip' && e.tipo === 'rip'))) return;
  S.valori.forEach((v, i) => { const m = S.mis[i]; if (!v) return; A.serie({ id: 't' + id + '-' + i, es: e.id, val: v, u: e.tipo === 'rip' ? 'rip' : 's', quando: new Date(ora - (S.valori.length - 1 - i) * 6e4).toISOString(), ritmo: m && m.ritmo || null, sforzo: ris === null ? null : SFORZO[ris], durata: m && m.durata || null, vista: m && m.vista || null, ctrl: m ? m.ctrl.map(x => ({ id: x.id, val: x.val, buone: x.buone, su: x.su })) : [], nota: S.passo ? 'seduta ' + sed.tipo : 'test' }); });
}
async function salva() {
  const p = S.p, ora = new Date(), M = S.mis.filter(Boolean), ang = M.find(m => Number.isFinite(m.angolo)), t = { id: ora.getTime().toString(36) + '-' + p.id, prova: p.id, quando: ora.toISOString(), valori: S.valori.map(Number), esito: S.scelto, ...(S.ris === null ? {} : { riserva: S.ris }), nota: $('notaT').value.trim(), ...(ang ? p.lati ? { angoli: [0, 1].map(i => S.mis[i] && Number.isFinite(S.mis[i].angolo) ? S.mis[i].angolo : null), angolo: (p.misura.piu === false ? Math.max : Math.min)(...M.map(m => m.angolo).filter(Number.isFinite)) } : { angolo: ang.angolo } : {}), ...(M.some(m => m.oscilla) ? { oscilla: S.mis.map(m => m && m.oscilla || null) } : {}), ...(M.length ? { camera: true, consigli: [...new Set(M.flatMap(m => m.consigli || []))].slice(0, 4) } : { senzaCamera: true }), ...(S.passo ? { seduta: sed.id } : {}) }; tent.push(t); locale(); inSerie(p, t.id, S.ris);
  if (S.passo) { sed.v1 = Math.min(...t.valori); nota(t.esito); avantiSerie(); } else if (giroOra === 'sola') vai('oggi'); else { S.riposo = Date.now() + 12e4; const s = seguente(p.id); if (s) apri(s.id); else vai('obiettivi'); } su();
  if (db) try { await db.doc('tentativi/' + t.id).set(t); } catch (_) {}
}

/* ---- la seduta: riscaldamento e yoga scorrono da soli, le serie di forza hanno il recupero in mezzo */
const lieve = o => o.parte === 'Riscaldamento' || o.parte === 'Yoga' || o.parte === 'Richiamo' || o.parte === 'Mobilità' || o.parte === 'Angoli';
function comincia(tipo, breve) { const Q = PR.seduta(tipo, { tent, sedute, obiettivi, breve, senza: breve ? [/fascia/] : [] }); sed = { id: 'd' + Date.now().toString(36), tipo, breve, nome: Q.nome, passi: Q.passi, k: 0, s: 0, v1: null, inizio: new Date().toISOString(), fatti: [], prima: Object.fromEntries(SCALE.map(s => [s.nome, PR.gradino(s, tent).su])) }; passoK(0); }
function passoK(k) { sed.k = k; sed.s = 0; sed.v1 = null; tieniSed(); if (k >= sed.passi.length) return chiudiSeduta(); apri(sed.passi[k].id, sed.passi[k]); }
function nota(esito) { const o = S.passo; let f = sed.fatti.find(x => x.n === o.n); if (!f) sed.fatti.push(f = { n: o.n, id: o.id, valori: [] }); f.valori[sed.s] = S.valori.map(Number); if (esito) f.esito = esito; if (o.assaggio) f.assaggio = true; tieniSed(); }
function serieFatta() { const o = S.passo; S.lato = 0; nota(); if (lieve(o)) { inSerie(S.p, sed.id + '-' + o.n, null); passoK(sed.k + 1); su(); return; } S.fase = 'tra'; carica(); ricorda(); disegna(); su(); }
/* dopo la correzione del numero, si passa alla serie seguente o all'esercizio seguente */
function avantiSerie() { const o = S.passo; if (sed.s + 1 < o.serie) { sed.s++; S.riposo = Date.now() + PR.recupero(o) * 1e3; Object.assign(S, { fase: 'scheda', lato: 0, valori: [], mis: [], scelto: null, ris: null }); carica(); tieniSed(); ricorda(); disegna(); } else { S.riposo = lieve(o) ? 0 : Date.now() + PR.recupero(o) * 1e3; passoK(sed.k + 1); } }
async function chiudiSeduta() {
  const meta = sed.fatti.length >= sed.passi.length / 2, x = { id: sed.id, tipo: sed.tipo, breve: !!sed.breve, inizio: sed.inizio, fine: meta ? new Date().toISOString() : null, minuti: Math.min(180, Math.max(1, Math.round((Date.now() - new Date(sed.inizio)) / 6e4))), fatti: sed.fatti.map(f => ({ ...f, valori: f.valori.map(v => (v || []).join('+')) })), saltati: sed.passi.length - sed.fatti.length };
  Oggi.ultima = { x, prima: sed.prima, passi: sed.passi }; if (sed.fatti.length) sedute = sedute.filter(y => y.id !== x.id).concat(x); sed = null; S.passo = null; S.p = null; S.riposo = 0; tieniSed(); S.fase = 'fine'; document.body.dataset.tab = 'oggi'; mostraTest(true); ricorda(); disegna(); su(); if (x.fine) A.parla('Seduta finita. Bravo.', true);
  if (db && x.fatti.length) try { await db.doc('sedute/' + x.id).set(x); } catch (_) {}
}
/* ---- le quattro sezioni */
function vai(tab) { document.body.dataset.tab = tab; smonta(); S.p = null; S.passo = null; S.fase = 'casa'; mostraTest(tab === 'oggi' || tab === 'obiettivi'); ricorda(); if (aperto) disegna(); document.querySelectorAll('#nav button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false')); su(); dispatchEvent(new Event('resize')); }
const vaiCasa = () => vai(giroOra === 'sola' || S.passo ? 'oggi' : 'obiettivi');
$('nav').onclick = e => { const b = e.target.closest('button'); if (b) { A.sveglia(); vai(b.dataset.tab); } };
$('lato').addEventListener('click', e => { const b = e.target.closest('#prova button'); if (!b) return; const d = b.dataset, tieniSu = () => { const y = scrollY; disegna(); scrollTo(0, y); };
  if (d.comincia) { A.sveglia(); comincia(d.comincia, 'breve' in d); su(); } else if ('riprendi' in d) { A.sveglia(); passoRiprendi(); su(); } else if ('chiudised' in d) chiudiSeduta(); else if (d.passo) { passoK(+d.passo); su(); } else if ('avanti' in d) { inSerie(S.p, sed.id + '-' + S.passo.n + '-' + sed.s, null); nota(); avantiSerie(); su(); } else if ('basta' in d) { S.riposo = 0; passoK(sed.k + 1); su(); }
  else if (d.guarda) { Oggi.guarda = d.guarda; tieniSu(); } else if (d.misura) MobiP.vaiMisura(d.misura, d.modom); else if (d.azzera) { obiettivi = obiettivi.map(o => { if (o.id !== d.azzera) return o; const x = { ...o }; delete x.mete; delete x.entro; return x; }); salvaOb(); } else if (d.elimina) { if (b.dataset.certo) { obiettivi = obiettivi.filter(o => o.id !== d.elimina); salvaOb(); } else { b.dataset.certo = 1; b.textContent = 'Tocca ancora per eliminare'; } } else if (d.su) { const i = obiettivi.findIndex(o => o.id === d.su); if (i > 0) [obiettivi[i - 1], obiettivi[i]] = [obiettivi[i], obiettivi[i - 1]]; obiettivi = [...obiettivi]; salvaOb(); } else if (d.primo || d.spegni) { const id = d.primo || d.spegni, x = obiettivi.find(o => o.id === id); if (d.primo) { x.si = true; obiettivi = [x, ...obiettivi.filter(o => o !== x)]; } else if (!x.si || obiettivi.filter(o => o.si).length > 1) x.si = !x.si; tieniSed(); tieniSu(); if (db) db.doc('profilo/obiettivi').set({ lista: obiettivi, quando: new Date().toISOString() }).catch(() => {}); }
  else if (d.sola) { giroOra = 'sola'; apri(d.sola); su(); }
  else if (d.vai) { if (giroOra === 'sola') giroOra = 'percorso'; apri(d.vai); su(); } else if (d.scheda) vai(d.scheda); else if ('casa' in d) vaiCasa(); else if (d.giro) { giroOra = d.giro; saltate.clear(); const s = seguente(); if (s) apri(s.id); } else if ('visto' in d) { S.fase = 'scheda'; vista(); ricorda(); disegna(); su(); } else if ('rivedi' in d) { S.fase = 'anteprima'; carica(); disegna(); su(); } else if ('via' in d) via(); else if ('cam' in d) camera(); else if ('salva' in d) salva();
  else if ('salta' in d) { if (S.passo) { passoK(sed.k + 1); su(); return; } if (giroOra === 'sola') return vai('oggi'); saltate.add(S.p.id); const s = seguente(S.p.id); if (s) apri(s.id); else vaiCasa(); su(); } else if ('rifai' in d) { Object.assign(S, { fase: 'anteprima', lato: 0, valori: [], mis: [] }); carica(); ricorda(); disegna(); }
  else { const n = $('notaT') ? $('notaT').value : ''; if (d.pm) { const [i, x] = d.pm.split(',').map(Number); S.valori[i] = Math.max(0, S.valori[i] + x); if (S.p.soglia) S.scelto = proponi(); } else if (d.esito) S.scelto = d.esito; else if (d.ris) S.ris = +d.ris; else return; const y = scrollY; ricorda(); disegna(); if ($('notaT')) $('notaT').value = n; scrollTo(0, y); } });
/* ---- obiettivi impostati dalla persona */
function salvaOb() { obiettivi = PR.normalizza(obiettivi); tieniSed(); const y = scrollY; disegna(); scrollTo(0, y); if (db) db.doc('profilo/obiettivi').set({ lista: obiettivi, quando: new Date().toISOString() }).catch(() => {}); }
$('lato').addEventListener('change', e => { const f = e.target.closest('form[data-form]'); if (!f) return; if (e.target.name === 'cosa') { Oggi.bozza(e.target.value); const y = scrollY; disegna(); scrollTo(0, y); $('cosaN').focus(); } else if (e.target.dataset.scala) { const p = prova(e.target.value), q = e.target.parentNode.querySelector('input'); if (q) { q.value = ''; q.placeholder = p.soglia ? `${p.soglia} ${UNITA[p.tipo]}` : 'a giri'; q.disabled = !p.soglia; } } });
$('lato').addEventListener('submit', e => { const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault(); const id = f.dataset.form, base = id === 'nuovo' ? Oggi.daBozza() : obiettivi.find(o => o.id === id); if (!base) return; const x = Oggi.leggi(f, base); let m = f.querySelector('.errore'); if (typeof x === 'string') { if (!m) { m = document.createElement('p'); m.className = 'errore stop'; m.setAttribute('role', 'alert'); f.append(m); } m.textContent = x; return; }
  if (id === 'nuovo') { x.id = 'o' + Date.now().toString(36); obiettivi = [...obiettivi, x]; Oggi.bozza(''); } else { obiettivi = obiettivi.map(o => o.id === id ? x : o); f.closest('details').open = false; } salvaOb(); if (id === 'nuovo') { const d = document.querySelector(`[data-ob="${x.id}"]`); if (d) { d.open = true; d.scrollIntoView({ block: 'center' }); } } });
function passoRiprendi() { const s = sed.s, v = sed.v1; passoK(sed.k); if (s && S.passo && s < S.passo.serie) { sed.s = s; sed.v1 = v; S.fase = 'scheda'; tieniSed(); ricorda(); carica(); disegna(); } }
$('fineT').onclick = () => { if (S.fase === 'corso') fine(); else if (S.fase === 'conto') { smonta(); S.fase = S.lato ? 'cambio' : 'scheda'; disegna(); } };
$('telaO').addEventListener('click', () => { if (S.fase === 'corso' && S.p.tipo === 'respiri') { S.val++; A.suona(520); } });
/* apertura: riprende da dove eri; si apre da solo se il test e' cominciato e non finito */
(async () => {
  Oggi.lega({ S, PR, A, pan, esc, cap, nome, prova, scala, ultimo, testoVal, quota, rapida, percorso, minuti, elencoProve, meta, misuraOra, lieve, ES, QUALITA, UNITA, ESITI, tent: () => tent, sed: () => sed, sedute: () => sedute, obiettivi: () => obiettivi });
  MobiP.tentativi(() => tent); MobiP.conCamera(id => { giroOra = 'sola'; apri(id); su(); });
  let m = null, chiuso = false; try { const x = localStorage[KA]; chiuso = x === 'chiuso'; if (x && !chiuso) m = JSON.parse(x); } catch (_) {}
  const vai0 = () => { const k = localStorage[KA]; vai('oggi'); try { if (k && m) localStorage[KA] = k; } catch (_) {} };
  const riapri = () => { if (chiuso || S.p) return; if (m && m.sed && !sed) m = null; if (m && prova(m.id) && Date.now() - m.t < 36e5) { giroOra = m.giro || 'rapida'; apri(m.id, m.sed ? sed.passi[sed.k] : null); if (m.cam || m.fase === 'scheda') { S.fase = m.lato ? 'cambio' : 'scheda'; Object.assign(S, { lato: m.lato, valori: m.valori || [], mis: m.mis || [] }); } else if (m.fase === 'cambio' || m.fase === 'esito' || m.fase === 'tra') { Object.assign(S, { fase: m.fase, lato: m.lato, valori: m.valori || [], mis: m.mis || [] }); if (m.fase === 'esito' && S.p.soglia) S.scelto = proponi(); } carica(); disegna(); } };
  vai0(); if (!MobiP.riapri()) riapri(); db = await Promise.race([A.db, new Promise(r => setTimeout(() => r(null), 5000))]);
  A.db.then(async d => { if (!d) return; db = d; try { const q = await d.collection('tentativi').get(), R = new Map(q.docs.map(x => x.data()).filter(x => x && prova(x.prova)).map(x => [x.id, x])); const soli = tent.filter(t => !R.has(t.id)); tent = [...R.values(), ...soli]; locale(); for (const t of soli) await d.doc('tentativi/' + t.id).set(t); } catch (_) {}
    try { const q = (await d.collection('sedute').get()).docs.map(x => x.data()).filter(x => x && x.tipo), Q = new Set(q.map(x => x.id)), soli = sedute.filter(x => !Q.has(x.id)); sedute = [...q, ...soli]; for (const x of soli) await d.doc('sedute/' + x.id).set(x); const o = (await d.doc('profilo/obiettivi').get()).data(); if (o && Array.isArray(o.lista) && o.lista.length) obiettivi = PR.normalizza(o.lista); tieniSed(); } catch (_) {}
    if (aperto && S.fase === 'casa') disegna(); });
})();
window.__test = { disegna,  comincia, vai, sed: () => sed, sedute: () => sedute, PR, serieFatta,  S, apri, vaiCasa, rapida, percorso, daFare, tent: () => tent, stato };
}
