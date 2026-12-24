/* test.js — il test iniziale di uffh dentro l'Allenatore: prove, scale e omino vengono da ../test-iniziale (copiati in omino/ da strumenti/assembla.sh).
   Riprende dal punto raggiunto: propone il gradino sopra l'ultimo riuscito e si ferma quando trova il limite (stessa regola di test-iniziale/app.js).
   Risultati nella collezione `tentativi`, stesso formato di test-iniziale. */
'use strict';
if (typeof PROVE !== 'undefined' && window.Allenatore) {
const $ = i => document.getElementById(i), A = window.Allenatore, pan = $('prova'), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), cap = s => s[0].toUpperCase() + s.slice(1);
/* prova -> esercizio che la fotocamera sa leggere. m: 'val' = ripetizioni o secondi tenuti; 'durata' = per quanto ti muovi. dritta: che cosa aiuta la fotocamera */
const CAM = {
  'verticale-wall-walk': { es: 'verticale-cammina', dritta: 'Il muro va di lato rispetto al telefono: devono vedersi mani e piedi anche quando sei in alto.' }, 'verticale-al-muro': { es: 'verticale-muro' },
  'squat-assistito': { es: 'squat' }, 'squat-bulgaro': { es: 'squat-bulgaro' }, 'pistol-squat-assistito': { es: 'squat-pistol', dritta: 'Lo stipite non deve coprirti le gambe.' },
  'pushup-ginocchia': { es: 'piegamenti-ginocchia' }, 'pushup-standard': { es: 'piegamenti' }, 'pike-pushup': { es: 'pike' }, 'pike-pushup-rialzato': { es: 'pike-piedi-alti' },
  'hollow-body-hold': { es: 'hollow' }, 'l-sit-tuck-hold': { es: 'cal-tuck' }, 'superman-wty': { es: 'ytw' }, 'crow-pose-completo': { es: 'yoga-Bakasana' }, 'crane-pose': { es: 'yoga-Bakasana' }, 'ponte-spalle': { es: 'ponte' },
  'plank-avambracci': { es: 'plank' }, 'plank-sollevamento-gamba': { es: 'plank-gamba', m: 'durata' }, 'plank-updown': { es: 'plank-su-giu', m: 'durata' }, 'plank-ginocchio-al-petto': { es: 'scalatore', m: 'durata' },
  'acrobazie-animal-flow': { es: 'af-bestia-cammina', dritta: 'La fotocamera conta solo la camminata della bestia: il granchio lo giudichi tu.' }, 'planche-lean': { es: 'cal-planche-avanti' },
  'plank-laterale-avambraccio': { es: 'plank-laterale' }, 'plank-laterale-abduzione-gamba': { es: 'plank-stella' }, 'anche-90-90': { es: 'mob-anche90' },
  'tc-mono-aperti': { es: 'tai-gallo', dritta: 'Alza il ginocchio fino all\'altezza dell\'anca: più in basso la fotocamera non lo riconosce.' }, 'tc-mono-chiusi': { es: 'tai-gallo', dritta: 'Alza il ginocchio fino all\'altezza dell\'anca: più in basso la fotocamera non lo riconosce.' },
  'tc-zhan-zhuang': { es: 'tai-colonna' }, 'yo-guerriero': { es: 'yoga-Veerabhadrasana' }, 'yo-pinza': { es: 'mob-pinza' } };
const VISTA = { lato: 'di lato', fronte: 'di fronte', 'tre quarti': 'di tre quarti' };
/* quanto ne restava -> sforzo da 1 a 10 (10 meno le ripetizioni rimaste): serve a «I miei muscoli» */
const RISERVA = { rip: ['Niente', '1 o 2', 'Da 3 a 5', 'Di più'], tempo: ['Niente', 'Pochi secondi', 'Un terzo', 'Di più'] }, SFORZO = [10, 8, 6, 4];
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
const daFare = () => SCALE.map(s => stato(s).prossimo).filter(Boolean).map(prova);
const seguente = dopo => { const F = daFare(), k = dopo ? SCALE.indexOf(scala(dopo)) : -1, L = F.filter(p => !saltate.has(p.id)); return L.find(p => SCALE.indexOf(scala(p.id)) > k) || L[0] || F[0] || null; };

/* ---- omino: si scarica solo col test aperto */
const S = { p: null, fase: '', lato: 0, valori: [], mis: [], t: 0, giro: 0, sec: 0, manca: 0, detto: -1, val: 0, scelto: null, ris: null, riposo: 0 };
let scena = null, moto = null, anim = null, qd = [], prima = 0, aperto = false, pronto = null, quadro = -1;
const file = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = f; s.onload = ok; s.onerror = () => no(new Error(f)); document.head.append(s); });
const omino = () => pronto ||= (async () => { window.ATLANTE_QUI = 'corpo/'; $('etich').textContent = 'Carico l\'omino in 3D…';
  try { if (!window.THREE) await file('corpo/three.min.js'); for (const f of ['corpo-mobile', 'moto', 'corpo', 'muscoli-omino', 'pose']) await file('omino/' + f + '.js'); await file('omino/omino.js'); $('telaO').hidden = false; scena = creaScena($('telaO')); if (S.p) carica(); scena.corpo.then(() => { if (aperto) $('etich').textContent = ''; }); requestAnimationFrame(passo); }
  catch (e) { console.error(e); $('telaO').hidden = true; $('etich').textContent = 'L\'omino in 3D non si è caricato: segui la descrizione.'; } })();
function carica() {
  if (typeof MOTO === 'undefined' || !scena || !S.p) return; const sin = S.lato === 1; anim = POSE[S.p.id];
  qd = anim.quadri.map(([p, s, et, re, o]) => ({ p: sin ? specchia(p) : p, s, et: sin ? et.replace(/destr/g, '#').replace(/sinistr/g, 'destr').replace(/#/g, 'sinistr') : et, re, taglio: o?.taglio, alza: sin ? o?.alza?.map(k => k[0] + (k[1] === 'R' ? 'L' : 'R')) : o?.alza }));
  moto = MOTO.crea(qd, anim); MUSCOLI.esercizio(S.p.id, sin); S.t = 0; S.giro = 0; quadro = -1; scena.scenografia(anim.scena, sin); Object.assign(scena.vista, { el: anim.cam.el, dist: anim.cam.dist, c: anim.cam.c, zoom: 1, az: sin ? Math.PI - anim.cam.az : anim.cam.az });
}
const tiene = () => anim && anim.tieni !== undefined, calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
function passo(ora) {
  if (!aperto) { prima = 0; pronto && setTimeout(() => requestAnimationFrame(passo), 400); return; } requestAnimationFrame(passo); const dt = prima ? Math.min(.1, (ora - prima) / 1000) : 0; prima = ora;
  if (!moto || document.body.classList.contains('vivo')) return; const corso = S.fase === 'corso', conto = S.fase === 'conto'; if ((!calmo || corso) && !(conto && !tiene())) S.t += dt; let q, x = 0;
  if (tiene()) q = moto.tenuta(S.t, corso || conto); else { const D = moto.durata; while (S.t >= D) { S.t -= D; S.giro++; if (S.fase === 'corso') giro(); } q = moto.posa(S.giro * D + S.t); if (anim.passo) x = q.p.pel[0]; }
  if (q.i !== quadro) { quadro = q.i; if (S.fase === 'corso' && !tiene()) { $('avvisoVivo').hidden = false; $('avvisoVivo').textContent = qd[q.i].et; if (S.p.tipo === 'giri') A.parla(qd[q.i].et, true); } }
  scena.disegna(q.p, Math.sin(ora / 1000 * Math.PI * 2 / 5), !(anim.occhi === false && q.i === anim.tieni)); scena.rendi(x);
}

/* ---- senza fotocamera: conto alla rovescia, poi conta il tempo o i giri dell'omino. Usa l'orologio, non i fotogrammi */
let orologio = null, t0 = 0, blocco = null;
const numero = (a, b) => { $('grande').hidden = false; $('grande').innerHTML = a + (b ? `<small>${b}</small>` : ''); };
function via() {
  A.sveglia(); carica(); S.fase = 'conto'; S.val = 0; S.sec = 0; S.detto = -1; t0 = performance.now() + Math.max(6, tiene() && moto ? moto.entrata : 0) * 1000; document.body.classList.add('facendo'); A.parla(nome(S.p) + quale() + '. Preparati.', true);
  try { navigator.wakeLock.request('screen').then(w => { blocco = w; }, () => {}); } catch (_) {}
  disegna(); $('scena').scrollIntoView({ behavior: 'smooth', block: 'start' }); clearInterval(orologio); orologio = setInterval(batti, 100);
}
function batti() {
  const p = S.p, s = (performance.now() - t0) / 1000;
  if (S.fase === 'conto') { if (s >= 0) { S.fase = 'corso'; S.giro = 0; if (moto && tiene()) S.t = Math.max(S.t, moto.entrata || 0); else S.t = 0; quadro = -1; A.suona(880); if (p.tipo !== 'giri') A.parla('Via', true); disegna(); } else { const n = Math.ceil(-s); numero(n); if (n !== S.detto && n <= 3) { S.detto = n; A.suona(520); } return; } }
  if (S.fase !== 'corso') return; const x = Math.floor(s), nuovo = x !== S.sec; S.sec = x;
  if (p.tipo === 'tempo') { numero(x, 'secondi'); if (nuovo && x && x % 10 === 0) A.parla(String(x), true); if (nuovo && x === p.soglia) A.suona(660); if (x >= (p.max || 300)) fine(); }
  else if (p.tipo === 'respiri') { numero(S.val, 'respiri, ancora ' + Math.max(0, p.max - x) + ' s'); if (x >= p.max) fine(); }
  else if (p.tipo === 'giri') numero(Math.min(p.giri, S.giro + 1), 'di ' + p.giri + ' giri'); else numero(S.val, 'ripetizioni');
}
function giro() { if (S.p.tipo === 'rip') { S.val++; A.parla(String(S.val), true); if (S.val >= 100) fine(); } else if (S.p.tipo === 'giri') { S.val = S.giro; if (S.giro >= S.p.giri) fine(); } }
function smonta() { clearInterval(orologio); $('grande').hidden = true; $('avvisoVivo').hidden = true; document.body.classList.remove('facendo'); try { blocco && blocco.release(); } catch (_) {} blocco = null; }
function fine() { if (S.fase !== 'corso') return; const v = S.p.tipo === 'tempo' ? S.sec : S.val; smonta(); A.suona(440); chiudiLato(v, null); }
function chiudiLato(v, m) {
  S.valori[S.lato] = v; S.mis[S.lato] = m;
  if (S.p.lati && S.lato === 0) { S.lato = 1; S.fase = 'cambio'; A.parla('Bene. Riposa, poi cambia lato.', true); } else { S.fase = 'esito'; S.scelto = S.ris = null; S.lato = 0; A.parla('Finito. Dimmi com\'è andata.', true); if (S.p.soglia) S.scelto = proponi(); }
  carica(); ricorda(); disegna(); $('lato').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
const proponi = () => { const m = Math.min(...S.valori); return m >= S.p.soglia ? 'bene' : m >= S.p.soglia / 2 ? 'cosi' : 'non'; };
const quale = () => S.p.lati ? ', ' + S.p.lati + ' ' + LATI[S.lato] : '';

/* ---- con la fotocamera */
async function camera() {
  const c = CAM[S.p.id], p = S.p; ricorda(true); const r = await A.dalVivo({ es: c.es, annuncio: nome(p) + quale(), max: p.max || 0, attesa: p.tipo === 'giri' ? 30 : c.m === 'durata' ? 8 : 12 }); if (S.p !== p) return; ricorda();
  if (!r) { disegna(); if ($('cartello').hidden) A.dimmi('Non ti ho visto abbastanza a lungo per misurare. Controlla che si veda tutto il corpo e riprova, oppure falla senza fotocamera.', true); return; } const R = (r.rip || []).filter(x => x.chiusa !== false); let v = r.tipo === 'rip' ? r.conta || 0 : Math.floor(r.secondi || 0);
  if (c.m === 'durata') v = Math.round(r.attivo || 0); chiudiLato(v, { es: c.es, val: r.tipo === 'rip' ? r.conta || 0 : v, u: r.tipo === 'rip' ? 'rip' : 's', ritmo: r.ritmo || null, durata: r.durata, vista: r.inquadratura || null, ctrl: (r.ctrl || []).filter(x => !x.saltato), n: R.length });
}

/* ---- pagine del pannello */
function apri(id) { saltate.delete(id); const p = prova(id); Object.assign(S, { p, fase: 'scheda', lato: 0, valori: [], mis: [], scelto: null, ris: null }); mostraTest(true); ricorda(); disegna(); }
function mostraTest(si) { aperto = si; document.body.classList.toggle('test', si); $('telaO').hidden = !si || !scena; $('prova').hidden = !si; if (si) { omino(); if (scena) carica(); } else { smonta(); S.p = null; S.fase = ''; $('etich').textContent = ''; A.esempio(); } invito(); }
/* se la pagina si ricarica (succede quando si concede la fotocamera) si riapre qui */
function ricorda(cam) { try { localStorage[KA] = S.p ? JSON.stringify({ id: S.p.id, lato: S.lato, valori: S.valori, mis: S.mis, fase: S.fase, cam: !!cam, t: Date.now() }) : 'chiuso'; } catch (_) {} }
const testoVal = t => { const p = prova(t.prova); if (p.tipo === 'giri') return ''; const u = { tempo: ' s', rip: ' rip.', respiri: ' respiri' }[p.tipo]; return p.lati ? `dx ${t.valori[0]}, sx ${t.valori[1]}${u}` : t.valori[0] + u; };
function elencoProve() {
  const F = daFare(), fatte = PROVE.filter(p => ultimo(p.id)); return `<details class="tutte"><summary>Tutte le prove: ${fatte.length} fatte, ${F.length} da fare</summary>${[['corpo', 'Corpo libero'], ['taichi', 'Tai chi'], ['yoga', 'Yoga']].map(([k, t]) => { const v = F.filter(p => p.sez === k); return v.length ? `<h3>${t}</h3>` + v.map(p => `<button data-vai="${p.id}"${S.p === p ? ' aria-current="true"' : ''}><span>${esc(nome(p))}</span><small>${CAM[p.id] ? 'con fotocamera' : 'a tempo'}</small></button>`).join('') : ''; }).join('')}
    ${fatte.length ? '<h3>Già fatte</h3>' + fatte.map(p => { const u = ultimo(p.id); return `<button data-vai="${p.id}"><span>${esc(nome(p))}</span><small>${[ESITI[u.esito], testoVal(u)].filter(Boolean).join(', ')}</small></button>`; }).join('') : ''}</details>`;
}
function disegna() {
  const p = S.p, F = daFare(); if (!p) { finito(); return; } const c = CAM[p.id], n = F.length, k = PROVE.filter(x => ultimo(x.id)).length, e = c && Esercizi.PER_ID[c.es];
  const cima = `<div class="testaT"><span>${n ? `${n} ${n === 1 ? 'prova' : 'prove'} da fare` : 'Prova da ripetere'} · ${esc(scala(p.id).nome === nome(p) ? { corpo: 'Corpo libero', taichi: 'Tai chi', yoga: 'Yoga' }[p.sez] : scala(p.id).nome)}</span><button data-esci>Esci dal test</button></div><div class="passi" role="img" aria-label="${k} fatte, ${n} da fare"><i style="width:${100 * k / (k + n || 1)}%"></i></div><h1>${esc(nome(p))}</h1>`;
  let h = '';
  if (S.fase === 'conto' || S.fase === 'corso') h = cima + `<p>${esc(p.attenzione)}</p><p class="stop"><b>Fermati:</b> ${esc(p.fermati[0].toLowerCase() + p.fermati.slice(1))}</p>`;
  else if (S.fase === 'cambio') h = cima + `<p class="ok">${cap(LATI[0])}: ${S.valori[0]} ${UNITA[p.tipo]}.</p><h2>Ora ${esc(p.lati)} sinistra</h2><p>Riposa quanto ti serve.</p>${tasti(c)}<div class="fila"><button class="tasto" data-rifai>Rifai la destra</button></div>`;
  else if (S.fase === 'esito') h = cima + esito(p, c);
  else h = cima + (S.riposo > Date.now() ? `<p class="ok" id="riposo"></p>` : '') + (p.rischio ? '<p class="stop"><b>Solo se sei fresco.</b> Scalda i polsi, libera lo spazio intorno e scendi quando hai ancora forza.</p>' : '')
    + (p.serve ? `<p><b>Ti serve:</b> ${esc(p.serve)}.</p>` : '') + `<ol class="come"><li><b>Parti</b> ${esc(p.partenza)}</li><li><b>Fai</b> ${esc(p.movimento)}</li><li><b>Attento a</b> ${esc(p.attenzione)}</li><li><b>Fermati</b> ${esc(p.fermati)}</li></ol><p class="nota">Respiro: ${esc(p.respiro)}</p>`
    + `<p class="metro">${p.tipo === 'giri' ? `${p.giri} giri${p.lati ? ' per lato' : ''}, poi giudichi tu la qualità.` : p.tipo === 'respiri' ? 'Un minuto: tocchi lo schermo a ogni espirazione.' : `Tutto quello che riesci a fare bene${p.lati ? ', prima la destra poi la sinistra' : ''}. Da ${p.soglia} ${UNITA[p.tipo]} in su la prova è superata.`}</p>`
    + (c ? `<p class="nota">Telefono ${VISTA[e.vista]}, a circa 3 metri, all'altezza del bacino. ${esc(c.dritta || '')} Quando smetti si ferma da solo dopo qualche secondo.</p>` : '<p class="nota">Questa la fotocamera non sa leggerla: segui l\'omino.</p>') + tasti(c) + `<div class="fila"><button class="tasto" data-salta>Salta per ora</button></div>`;
  pan.innerHTML = h + (S.fase === 'scheda' || S.fase === 'cambio' ? elencoProve() : ''); riposo();
}
const tasti = c => `<div class="fila">${c ? '<button class="tasto pieno" data-cam>Falla con la fotocamera</button><button class="tasto" data-via>Senza fotocamera</button>' : '<button class="tasto pieno" data-via>Comincia</button>'}</div>`;
function esito(p, c) {
  const M = S.mis.filter(Boolean), nota = M.flatMap(m => m.ctrl.filter(x => !x.ok).map(x => x.testo)), viste = [...new Set(nota)];
  return `<h2>Com'è andata?</h2>${M.length && M.some(m => !m.val) ? '<p class="stop">La fotocamera non ha riconosciuto la posizione: scrivi tu quanto hai fatto.</p>' : ''}${p.tipo === 'giri' ? '' : S.valori.map((v, i) => `<div class="conta"><span>${p.lati ? cap(p.lati) + ' ' + LATI[i] + ', ' : ''}${UNITA[p.tipo]}</span><button data-pm="${i},-1" aria-label="Meno uno">−</button><b>${v}</b><button data-pm="${i},1" aria-label="Più uno">+</button></div>`).join('')}
    ${p.tipo === 'tempo' && !M.length ? '<p class="nota">Togli i secondi che hai usato per arrivare al tasto.</p>' : ''}${viste.length ? `<p class="nota">Ho visto: ${esc(viste.join('; '))}. Gli angoli sono indicativi.</p>` : ''}${p.giudica ? `<p>${esc(p.giudica)}</p>` : ''}
    <div class="scelte" role="group" aria-label="Esito">${Object.entries(ESITI).map(([k, t]) => `<button data-esito="${k}" aria-pressed="${S.scelto === k}">${t}</button>`).join('')}</div>${p.soglia ? `<p class="nota">Proposta rispetto a ${p.soglia} ${UNITA[p.tipo]}. Cambiala se la forma dice altro.</p>` : ''}
    ${RISERVA[p.tipo] ? `<h3>Quanto ne avevi ancora?</h3><div class="scelte" role="group" aria-label="Quanto ne avevi ancora">${RISERVA[p.tipo].map((t, i) => `<button data-ris="${i}" aria-pressed="${S.ris === i}">${t}</button>`).join('')}</div>` : ''}
    <label for="notaT">Nota, se vuoi</label><textarea id="notaT" rows="2" placeholder="Es. polso destro rigido"></textarea><div class="fila"><button class="tasto pieno" data-salva${S.scelto ? '' : ' disabled'}>Salva e vai avanti</button><button class="tasto" data-rifai>Rifai</button></div>`;
}
function finito() { const T = tent.slice().sort((a, b) => a.quando < b.quando ? 1 : -1), L = SCALE.map(s => [s, stato(s)]);
  pan.innerHTML = `<div class="testaT"><span>Test completo</span><button data-esci>Esci dal test</button></div><h1>Hai finito il test</h1><p>Per ogni scala, il gradino più alto che reggi.</p><div class="fine">${L.map(([s, x]) => { const u = x.su && ultimo(x.su); return `<div><span>${esc(s.nome)}</span><b>${x.su ? esc(s.nome === nome(prova(x.su)) ? 'superata' : nome(prova(x.su))) : 'ancora da costruire'}${u && testoVal(u) ? ', ' + testoVal(u) : ''}</b></div>`; }).join('')}</div>` + elencoProve(); }
let zR = null; function riposo() { clearInterval(zR); const q = $('riposo'); if (!q) return; const f = () => { const s = Math.ceil((S.riposo - Date.now()) / 1000); if (!q.isConnected) return clearInterval(zR); q.textContent = s > 0 ? `Salvata. Riposa ancora ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Salvata. Se ti senti pronto, vai.'; if (s <= 0) clearInterval(zR); }; f(); zR = setInterval(f, 500); }
async function salva() {
  const p = S.p, ora = new Date(), t = { id: ora.getTime().toString(36) + '-' + p.id, prova: p.id, quando: ora.toISOString(), valori: S.valori.map(Number), esito: S.scelto, ...(S.ris === null ? {} : { riserva: S.ris }), nota: $('notaT').value.trim() }; tent.push(t); locale();
  /* anche tra le serie, cosi' conta in «I miei muscoli»: solo se unita' e esercizio coincidono */
  const c = CAM[p.id], e = c && Esercizi.PER_ID[c.es]; if (e) S.valori.forEach((v, i) => { const m = S.mis[i], stessa = c.m !== 'durata' && ((p.tipo === 'tempo' && e.tipo === 's') || (p.tipo === 'rip' && e.tipo === 'rip')), val = stessa ? v : m && m.u === 'rip' ? m.val : 0; if (!val) return;
    A.serie({ id: 't' + t.id + '-' + i, es: c.es, val, u: e.tipo === 'rip' ? 'rip' : 's', quando: new Date(+ora - (S.valori.length - 1 - i) * 6e4).toISOString(), ritmo: m && m.ritmo || null, sforzo: S.ris === null ? null : SFORZO[S.ris], durata: m && m.durata || null, vista: m && m.vista || null, ctrl: m ? m.ctrl.map(x => ({ id: x.id, val: x.val, buone: x.buone, su: x.su })) : [], nota: 'test iniziale' }); });
  S.riposo = Date.now() + 12e4; const s = seguente(p.id); if (s) apri(s.id); else { S.p = null; S.fase = 'finito'; ricorda(); disegna(); } $('lato').scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (db) try { await db.doc('tentativi/' + t.id).set(t); } catch (_) {}
}
function invito() { const n = daFare().length, k = PROVE.filter(p => ultimo(p.id)).length, s = seguente(); $('invito').hidden = aperto; $('invito').innerHTML = n ? `<b>Test iniziale</b><span>${k} prove fatte, ${n} da fare. Prossima: ${esc(nome(s))}.</span><button class="tasto pieno" data-apri="${s.id}">${k ? 'Continua il test' : 'Comincia il test'}</button>` : '<b>Test iniziale</b><span>Completo.</span><button class="tasto" data-apri="">Vedi i risultati</button>'; }
$('invito').onclick = e => { const b = e.target.closest('[data-apri]'); if (!b) return; A.sveglia(); if (b.dataset.apri) apri(b.dataset.apri); else { S.p = null; S.fase = 'finito'; mostraTest(true); disegna(); } };
$('lato').addEventListener('click', e => { const b = e.target.closest('#prova button'); if (!b) return; const d = b.dataset;
  if (d.vai) { apri(d.vai); $('lato').scrollIntoView({ behavior: 'smooth', block: 'start' }); } else if ('esci' in d) { mostraTest(false); ricorda(); } else if ('via' in d) via(); else if ('cam' in d) camera(); else if ('salva' in d) salva();
  else if ('salta' in d) { saltate.add(S.p.id); const s = seguente(S.p.id); if (s) apri(s.id); } else if ('rifai' in d) { Object.assign(S, { fase: 'scheda', lato: 0, valori: [], mis: [] }); carica(); ricorda(); disegna(); }
  else { const n = $('notaT') ? $('notaT').value : ''; if (d.pm) { const [i, x] = d.pm.split(',').map(Number); S.valori[i] = Math.max(0, S.valori[i] + x); if (S.p.soglia) S.scelto = proponi(); } else if (d.esito) S.scelto = d.esito; else if (d.ris) S.ris = +d.ris; else return; const y = scrollY; ricorda(); disegna(); if ($('notaT')) $('notaT').value = n; scrollTo(0, y); } });
$('fineT').onclick = () => { if (S.fase === 'corso') fine(); else if (S.fase === 'conto') { smonta(); S.fase = S.lato ? 'cambio' : 'scheda'; disegna(); } };
$('telaO').addEventListener('click', () => { if (S.fase === 'corso' && S.p.tipo === 'respiri') { S.val++; A.suona(520); } });
/* apertura: riprende da dove eri; si apre da solo se il test e' cominciato e non finito */
(async () => {
  let m = null, chiuso = false; try { const x = localStorage[KA]; chiuso = x === 'chiuso'; if (x && !chiuso) m = JSON.parse(x); } catch (_) {}
  const riapri = () => { if (chiuso || aperto) return; if (m && prova(m.id) && Date.now() - m.t < 36e5) { apri(m.id); if (m.fase === 'cambio' || m.fase === 'esito') { Object.assign(S, { fase: m.fase, lato: m.lato, valori: m.valori || [], mis: m.mis || [] }); if (m.fase === 'esito' && S.p.soglia) S.scelto = proponi(); carica(); disegna(); } } else if (tent.length) { const s = seguente(); if (s) apri(s.id); } };
  invito(); db = await Promise.race([A.db, new Promise(r => setTimeout(() => r(null), 5000))]);
  A.db.then(async d => { if (!d) return; db = d; try { const q = await d.collection('tentativi').get(), R = new Map(q.docs.map(x => x.data()).filter(x => x && prova(x.prova)).map(x => [x.id, x])); const soli = tent.filter(t => !R.has(t.id)); tent = [...R.values(), ...soli]; locale(); for (const t of soli) await d.doc('tentativi/' + t.id).set(t); } catch (_) {}
    if (!aperto) riapri(); else if (S.p && ultimo(S.p.id) && S.fase === 'scheda' && !m) { const s = seguente(); if (s) apri(s.id); } else if (S.fase === 'scheda') disegna(); invito(); });
  if (!db) riapri();
})();
window.__test = { S, apri, daFare, tent: () => tent, stato };
}
