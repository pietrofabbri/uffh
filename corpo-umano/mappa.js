/* mappa.js — «La mia mappa»: colora i muscoli con le misure della persona, le raccoglie e le segue nel tempo.
   Riceve da app.js i ganci (ponte): { S, scheda, muovi, ferma, ridisegna, inquadra, GRUPPI, esc }.
   Dati: raccolte `misure` e `sensazioni` del database dell'artifact; senza database, solo questo browser. */
(function (radice) {
'use strict';
const RAMPA = ['#cce3fd', '#84b9f3', '#338ced', '#1b64be', '#0e3d7e'], DIV = ['#c4570b', '#eda566', '#e0dcd5', '#84b9f3', '#1b64be'], SENTO = ['#e0dcd5', '#f6c596', '#e8842f', '#9c3f04'];
const FASCE = ['sotto 50%', '50–75%', '75–100%', '100–130%', 'oltre 130%'], LIVELLI = ['Bene', 'Stanco', 'Indolenzito', 'Dolore'];
const TIPI = { forza: 'Forza', elasticita: 'Elasticità' }, VISTE = { livello: 'Livello', lati: 'Destra e sinistra', cambia: 'Cambiamento', oggi: 'Come mi sento' };
const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i+2), 16)/255, 2.2)), CH = 'corpo_mappa_v1';
function crea(A, MI, D, ponte) {
  const { S, esc, GRUPPI } = ponte, P = radice.PUNTEGGI.crea(A, MI), pan = document.querySelector('#pannello'), N = A.muscoli.length;
  const X = { attiva: false, tipo: 'forza', vista: 'livello', dove: 'casa', misura: null, lato: 'R', data: null, voci: [], sento: [], db: null, stato: 'carico' };
  const num = (v, m) => (Math.round(v*10)/10).toString().replace('.', ',')+(m.unita === '°' ? '°' : ' '+m.unita), giorno = q => new Date(q).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }), LAT = { R: 'destra', L: 'sinistra', E: 'entrambi i lati' };
  const pc = x => Math.round(x)+'%';

  /* ---------- dati ---------- */
  const locale = () => { try { return JSON.parse(localStorage.getItem(CH)) || {}; } catch (e) { return {}; } };
  const salvaLocale = () => { try { localStorage.setItem(CH, JSON.stringify({ misure: X.voci, sensazioni: X.sento })); } catch (e) {} };
  const buona = v => v && typeof v.id === 'string' && P.ind[v.misura] !== undefined && ['R', 'L', 'E'].includes(v.lato) && Number.isFinite(v.valore) && !isNaN(Date.parse(v.quando)), buonaS = v => v && typeof v.id === 'string' && typeof v.muscolo === 'string' && [0,1,2,3].includes(v.livello);
  { const l = locale(); X.voci = (l.misure || []).filter(buona); X.sento = (l.sensazioni || []).filter(buonaS); }
  const manda = async (r, v) => { if (!X.db) { X.stato = 'locale'; return; } const { sinc, ...d } = v; try { await X.db.doc(r+'/'+v.id).set(d); v.sinc = true; salvaLocale(); } catch (e) { X.stato = 'errore'; aggiorna(); } };
  const cancella = (r, v) => { if (X.db) X.db.doc(r+'/'+v.id).delete().catch(() => { X.stato = 'errore'; }); };
  (async () => { if (!radice.claude?.use) { X.stato = 'locale'; aggiorna(); return; }
    const tempo = setTimeout(() => { if (X.stato === 'carico') { X.stato = 'locale'; aggiorna(); } }, 10000);
    try { X.db = await radice.claude.use('db'); if (!X.db) { X.stato = 'locale'; return; }
      for (const [r, k, b] of [['misure', 'voci', buona], ['sensazioni', 'sento', buonaS]]) X.db.collection(r).onSnapshot(s => { const rem = s.docs.map(d => ({ ...d.data(), sinc: true })).filter(b), ids = new Set(rem.map(v => v.id)); // ciò che è solo qui e mai salvato resta e si manda
        const solo = X[k].filter(v => !ids.has(v.id) && !v.sinc); X[k] = rem.concat(solo); if (!s.metadata?.fromCache) solo.forEach(v => manda(r, v)); X.stato = 'ok'; clearTimeout(tempo); salvaLocale(); if (X.dove !== 'misura') aggiorna(); else colora(); }, () => { X.stato = 'errore'; aggiorna(); });
    } catch (e) { X.stato = 'locale'; } finally { if (X.stato !== 'carico') { clearTimeout(tempo); aggiorna(); } } })();
  const nuovoId = () => Date.now().toString(36)+Math.random().toString(36).slice(2, 6);

  /* ---------- colore ---------- */
  let dati = null; const tab = D.mappaTab;
  const fascia = p => p < 50 ? 0 : p < 75 ? 1 : p < 100 ? 2 : p < 130 ? 3 : 4, fasciaD = d => d <= -20 ? 0 : d < -4 ? 1 : d <= 4 ? 2 : d < 20 ? 3 : 4;
  const recente = (nome, lato) => { let r = null; for (const v of X.sento) if (v.muscolo === nome && (v.lato === lato || v.lato === 'E') && Date.now()-Date.parse(v.quando) < 72*36e5 && (!r || v.quando > r.quando)) r = v; return r; };
  function colora() { if (!X.attiva) return; const V = X.vista, t = X.data;
    dati = V === 'oggi' ? null : V === 'lati' ? P.lati(X.voci, X.tipo, t) : P.mappa(X.voci, X.tipo, t);
    ['L', 'R'].forEach((l, i) => { const d = tab[i].image.data; for (let m = 0; m < N; m++) { let c = null; if (V === 'oggi') { const v = recente(A.muscoli[m].z, l); if (v) c = SENTO[v.livello]; } else { const q = dati[l][m]; if (q) c = V === 'livello' ? RAMPA[fascia(q.p)] : q.d === null ? null : DIV[fasciaD(q.d)]; }
        const o = m*4, k = c ? lin(c) : [.30, .27, .25]; d[o] = k[0]; d[o+1] = k[1]; d[o+2] = k[2]; d[o+3] = c ? 1 : .72; } tab[i].needsUpdate = true; });
    ponte.ridisegna(); }
  const accesa = () => X.attiva && !S.mov;       // mentre il modello mostra un movimento tornano i colori della funzione

  /* ---------- pezzi di pannello ---------- */
  const scelta = (nome, voci, ora) => `<div class="scelta" role="group" aria-label="${nome}">${Object.entries(voci).map(([k, v]) => `<button data-${nome}="${k}" aria-pressed="${k === ora}">${v}</button>`).join('')}</div>`;
  const legenda = () => { const [C, T] = X.vista === 'livello' ? [RAMPA, FASCE] : X.vista === 'oggi' ? [SENTO, LIVELLI] : [DIV, X.vista === 'lati' ? ['molto indietro', 'indietro', 'pari', 'avanti', 'molto avanti'] : ['molto meno', 'meno', 'uguale', 'di più', 'molto di più']];
    return `<ul class="legenda">${C.map((c, i) => `<li><i style="background:${c}"></i>${T[i]}</li>`).join('')}<li><i class="vuoto"></i>${X.vista === 'oggi' ? 'non segnato' : X.vista === 'cambia' ? 'manca il confronto' : 'non misurato'}</li></ul>`; };
  const cosa = () => X.vista === 'livello' ? 'Percentuale del riferimento di ogni misura. 100% è il riferimento, non il massimo.' : X.vista === 'lati' ? "Un lato rispetto all'altro, nelle misure fatte su tutti e due." : X.vista === 'cambia' ? "L'ultima misura rispetto a quella prima. Le differenze piccole contano come uguale, perché possono essere errore di misura." : 'Quello che hai segnato negli ultimi tre giorni. Tocca un muscolo per aggiungere.';
  const avviso = () => X.stato === 'errore' ? '<p class="avviso">Il salvataggio non è riuscito. I dati restano in questo browser e riprovo alla prossima apertura.</p>' : X.stato === 'locale' ? '<p class="avviso">Qui i dati si salvano solo in questo browser.</p>' : '';
  const date = () => [...new Set(X.voci.map(v => v.quando.slice(0, 10)))].sort();
  function gruppi(map) { // media per zona, dai muscoli misurati
    const r = {}; A.muscoli.forEach((u, i) => { for (const l of ['L', 'R']) { const q = map[l][i]; if (q) { const g = r[u.gruppo] ||= [0, 0]; g[0] += q.p; g[1]++; } } }); return Object.entries(r).map(([g, [s, n]]) => [g, s/n]).sort((a, b) => a[1]-b[1]); }
  function andamento(m, lati) { // una linea per lato nel tempo
    const L = lati.map(l => [l, X.voci.filter(v => v.misura === m.id && (v.lato === l || v.lato === 'E')).sort((a, b) => a.quando < b.quando ? -1 : 1)]).filter(x => x[1].length), tutte = L.flatMap(x => x[1]); if (!tutte.length) return '';
    const riga = v => `<tr><td>${giorno(v.quando)}</td><td>${m.lati ? LAT[v.lato] : ''}</td><td class="n">${v.almeno ? 'almeno ' : ''}${num(v.valore, m)}</td><td><button class="via" data-via="${esc(v.id)}" aria-label="Cancella la misura del ${giorno(v.quando)}">Cancella</button></td></tr>`;
    let g = ''; if (new Set(tutte.map(v => v.quando.slice(0, 10))).size > 1) { const t0 = Math.min(...tutte.map(v => Date.parse(v.quando))), t1 = Math.max(...tutte.map(v => Date.parse(v.quando))), val = tutte.map(v => v.valore).concat(m.rif), a = Math.min(...val), b = Math.max(...val), k = (b-a) || 1, x = v => 8+(Date.parse(v.quando)-t0)/(t1-t0)*250, y = v => 98-(v-a)/k*84, C = { R: 'var(--s1)', L: 'var(--s2)', E: 'var(--s1)' };
      g = `<figure class="linea"><svg viewBox="0 0 340 118" role="img" aria-label="Andamento di ${esc(m.nome)}"><line x1="8" x2="258" y1="${y(m.rif)}" y2="${y(m.rif)}" class="rif"/><text x="264" y="${y(m.rif)+4}">rif. ${esc(num(m.rif, m))}</text>${L.map(([l, V]) => `<polyline points="${V.map(v => x(v)+','+y(v.valore)).join(' ')}" fill="none" stroke="${C[l]}" stroke-width="2" stroke-linejoin="round"/>${V.map(v => `<g><circle cx="${x(v)}" cy="${y(v.valore)}" r="4" fill="${C[l]}" class="punto"/><circle cx="${x(v)}" cy="${y(v.valore)}" r="13" fill="transparent"><title>${giorno(v.quando)}, ${LAT[l]}: ${esc(num(v.valore, m))}</title></circle></g>`).join('')}`).join('')}<text x="8" y="115">${giorno(t0)}</text><text x="258" y="115" text-anchor="end">${giorno(t1)}</text></svg>${L.length > 1 ? `<figcaption><i style="background:var(--s1)"></i>destra <i style="background:var(--s2)"></i>sinistra</figcaption>` : ''}</figure>`; }
    return `<h2>Le tue misure</h2>${g}<div class="scorre"><table>${tutte.sort((a, b) => a.quando < b.quando ? 1 : -1).slice(0, 30).map(riga).join('')}</table></div>`; }

  function casa() {
    const map = P.mappa(X.voci, X.tipo, X.data), G = gruppi(map), fare = P.daFare(X.voci, Date.now(), X.tipo), d = date(), cop = P.copertura(map), oggi = X.vista === 'oggi';
    return `<h1>La mia mappa</h1>${avviso()}${scelta('vista', VISTE, X.vista)}${oggi ? '' : scelta('tipo', TIPI, X.tipo)}${legenda()}<p class="piccolo">${cosa()}</p>
    ${d.length > 1 && !oggi ? `<label class="quando">Mappa al giorno <select id="data"><option value="">di oggi</option>${d.slice(0, -1).reverse().map(x => `<option value="${x}T23:59:59.999Z" ${X.data?.startsWith(x) ? 'selected' : ''}>${giorno(x)}</option>`).join('')}</select></label>` : ''}
    ${oggi ? '' : `${G.length ? `<h2>${TIPI[X.tipo]} per zona</h2><ul class="barre">${G.map(([g, p]) => `<li><span>${GRUPPI[g]}</span><b><i style="width:${Math.min(100, p/1.5)}%"></i><u></u></b><em>${pc(p)}</em></li>`).join('')}</ul><p class="piccolo">La tacca è il 100%. Dove hai segnato «Ne avevo ancora» il valore vero è più alto. Hai misurato il ${pc(cop*100)} dei muscoli che muovono il corpo.</p>` : `<p>Non c'è ancora nessuna misura di ${TIPI[X.tipo].toLowerCase()}. Comincia da una di queste: il corpo si colora man mano.</p>`}
    <h2>${fare.length ? 'Da misurare' : 'Misure'}</h2>${fare.length ? `<div class="azioni">${fare.slice(0, 5).map(({ m, giorni }) => tasto(m, giorni === null ? 'mai misurata' : `ultima volta ${Math.round(giorni)} giorni fa`)).join('')}</div>` : '<p>Tutto misurato nelle ultime quattro settimane.</p>'}
    <details><summary>Tutte le misure di ${TIPI[X.tipo].toLowerCase()}</summary><div class="azioni">${MI.M.filter(m => m.tipo === X.tipo).map(m => tasto(m, ultimaDi(m))).join('')}</div></details>`}
    ${X.voci.length || X.sento.length ? '<button class="tasto" id="scarica">Scarica i miei dati</button>' : ''}
    <p class="piccolo">È una guida per allenarti, non una diagnosi. Un esercizio impegna molti muscoli insieme, quindi il colore di ognuno è una stima. I riferimenti chiamati «traguardo» sono proposte da tarare.</p>`; }
  const ultimaDi = m => { const U = P.ultime(X.voci), L = m.lati ? ['R', 'L'] : ['E'], v = L.map(l => P.trova(U, m.id, l)).map((u, i) => u ? (m.lati ? (L[i] === 'R' ? 'dx ' : 'sx ') : '')+num(u.ora.valore, m) : '').filter(Boolean); return v.length ? v.join(', ') : 'mai misurata'; };
  const tasto = (m, sotto) => `<button data-misura="${m.id}"><b>${esc(m.nome)}</b><span>${esc(sotto)}</span></button>`;

  function muscolo() { const i = S.scelto, m = A.muscoli[i], l = m.lato ? S.lato : 'R', v = recente(m.z, m.lato ? l : 'E');
    const blocco = tipo => { const q = P.mappa(X.voci, tipo, X.data)[l][i], che = MI.M.filter((x, k) => x.tipo === tipo && P.legami[k].some(([j]) => j === i));
      return `<h2>${TIPI[tipo]}${q ? `: ${q.almeno ? 'almeno ' : ''}${pc(q.p)}` : ''}</h2>${q ? `<div class="azioni">${q.da.map(f => tasto(f.m, `${f.voce.almeno ? 'almeno ' : ''}${num(f.voce.valore, f.m)}, ${giorno(f.voce.quando)}${f.w < .8 ? ', lavora insieme ad altri' : ''}`)).join('')}</div>${q.diretto ? '' : '<p class="piccolo">Stima indiretta: nessuna misura fatta riguarda soprattutto questo muscolo.</p>'}` : che.length ? `<p class="piccolo">Non ancora misurata. Si misura con:</p><div class="azioni">${che.slice(0, 3).map(x => tasto(x, ultimaDi(x))).join('')}</div>` : '<p class="piccolo">Nessuna delle misure di qui la rileva.</p>'}`; };
    return `<button class="indietro" data-casa="1">La mia mappa</button><h1>${esc(m.nome)}</h1><p class="lato">${GRUPPI[m.gruppo]}${m.lato ? `, lato ${l === 'R' ? 'destro' : 'sinistro'} <button id="altroM">passa al ${l === 'R' ? 'sinistro' : 'destro'}</button>` : ''}</p>
    <h2>Come lo senti oggi?</h2><div class="scelta" role="group" aria-label="Come lo senti">${LIVELLI.map((x, k) => `<button data-sento="${k}" aria-pressed="${v?.livello === k}">${x}</button>`).join('')}</div>${v?.livello === 3 ? '<p class="avviso">Se il dolore è forte, dura più di qualche giorno o torna sempre, fallo vedere a un medico o a un fisioterapista.</p>' : ''}
    ${blocco('forza')}${blocco('elasticita')}<button class="tasto" id="lavora">Guarda come lavora</button>`; }

  /* ---------- misurare ---------- */
  let cro = null, sens = null;
  function pagMisura() { const m = MI.per(X.misura), u = P.trova(P.ultime(X.voci), m.id, m.lati ? X.lato : 'E');
    const chi = [...new Set(P.legami[P.ind[m.id]].filter(x => x[1] >= .8).map(([i]) => A.muscoli[i].nome.split(',')[0].toLowerCase()))].slice(0, 6);
    return `<button class="indietro" data-casa="1">La mia mappa</button><h1>${esc(m.nome)}</h1><p>${esc(m.come)}</p>${m.serve ? `<p class="nota">Serve ${esc(m.serve)}.</p>` : ''}
    ${m.lati ? scelta('latom', { R: 'Destra', L: 'Sinistra' }, X.lato) : ''}
    <div id="strumento">${strumento(m)}</div>
    <form id="fm"><label for="val">Valore (${m.unita === 'rip' ? 'ripetizioni' : m.unita === 's' ? 'secondi' : m.unita === '°' ? 'gradi' : 'centimetri'})</label><div class="riga"><input id="val" type="text" inputmode="decimal" autocomplete="off" ${u ? `placeholder="${esc(num(u.ora.valore, m))} l'ultima volta"` : ''}>${m.unita === 'rip' ? '<button type="button" class="tasto" data-piu="-1" aria-label="Una in meno">−</button><button type="button" class="tasto" data-piu="1" aria-label="Una in più">+</button>' : ''}</div>
    ${m.segno ? `<fieldset>${m.segno.map((s, k) => `<label class="opz"><input type="radio" name="segno" value="${k ? -1 : 1}" ${k ? 'checked' : ''}> ${esc(s)}</label>`).join('')}</fieldset>` : ''}
    ${m.tipo === 'forza' ? '<label class="opz"><input type="checkbox" id="almeno"> Ne avevo ancora</label>' : ''}
    <p id="err" class="avviso" hidden></p><button class="primario" type="submit">Salva${m.lati ? (X.lato === 'R' ? ' destra' : ' sinistra') : ''}</button> <span id="fatto" role="status"></span></form>
    <button class="tasto" id="mostra" aria-pressed="${!!S.mov}">${S.mov ? 'Torna ai miei colori' : 'Mostra il movimento'}</button>
    ${andamento(m, m.lati ? ['R', 'L'] : ['E'])}
    <h2>Che cosa dice</h2><p>${m.tipo === 'forza' ? 'Mette alla prova soprattutto' : 'Mostra quanto si lasciano allungare'}: ${esc(chi.join(', '))}.</p><p class="piccolo">${m.fonte === 'studio' ? 'Riferimento da studio' : 'Traguardo proposto'}: ${esc(num(m.rif, m))}. ${esc(m.nota || '')} Una differenza fino a ${esc(num(m.err, m))} può essere solo errore di misura.</p>`; }
  function strumento(m) { if (m.unita === 's') return '<div class="cro"><output id="tempo">0,0</output><button class="tasto" id="cro">Parti tra 5 secondi</button></div>';
    if (m.tel) return `<div class="cro"><output id="tempo">–</output><button class="tasto" id="tel">Misura con il telefono</button></div><p class="piccolo" id="telmsg">Partenza: ${esc(m.tel[0])}. Arrivo: ${esc(m.tel[1])}.</p>`; return ''; }
  let audio = null; const suona = (f, d) => { try { audio ||= new (radice.AudioContext || radice.webkitAudioContext)(); const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.25, audio.currentTime); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime+(d||.18)); o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime+(d||.18)); } catch (e) {} };
  const smetti = () => { if (cro) { clearInterval(cro.i); cro = null; } if (sens) { sens.fine(); sens = null; } };
  const metti = v => { const e = document.querySelector('#val'); if (e) e.value = (Math.round(v*10)/10).toString().replace('.', ','); };
  function cronometro() { const b = document.querySelector('#cro'), o = document.querySelector('#tempo'); if (cro) { const t = (performance.now()-cro.t0)/1000; const via = t > 0; smetti(); suona(440, .3); b.textContent = 'Parti tra 5 secondi'; if (via) metti(Math.floor(t)); return; }
    suona(660); cro = { t0: performance.now()+5000, u: 5 }; b.textContent = 'Ferma'; cro.i = setInterval(() => { const t = (performance.now()-cro.t0)/1000; if (!o.isConnected) return smetti(); if (t < 0) { const r = Math.ceil(-t); o.textContent = r; if (r !== cro.u) { cro.u = r; suona(660, .1); } } else { if (cro.u !== 0) { cro.u = 0; suona(990, .4); } o.textContent = t.toFixed(1).replace('.', ','); } }, 60); }
  /* Il telefono come inclinometro: angolo tra la direzione della gravità alla partenza e all'arrivo.
     Non serve guardare lo schermo: fermo per un secondo e mezzo = fatto, con un suono. */
  async function telefono(m) { const o = document.querySelector('#tempo'), msg = document.querySelector('#telmsg'), b = document.querySelector('#tel'); if (sens) { smetti(); b.textContent = 'Misura con il telefono'; return; } suona(660, .05);
    const no = () => { smetti(); if (msg.isConnected) { msg.textContent = "Qui il sensore non risponde. Apri questa pagina in Chrome sul telefono, oppure leggi i gradi con un'app livella e scrivili sotto."; b.textContent = 'Riprova'; } };
    b.textContent = 'Ferma';
    try { const per = await radice.claude?.use?.('permissions'); if (per) await per.request(['motion']); if (radice.DeviceMotionEvent?.requestPermission) await radice.DeviceMotionEvent.requestPermission(); } catch (e) { return no(); }
    if (!msg.isConnected) return;
    const st = sens = { g: null, zero: null, st: [], fase: 0, visto: false, t0: performance.now(), fine() { removeEventListener('devicemotion', ev); clearTimeout(st.muto); } };
    const ang = (a, c) => Math.acos(Math.max(-1, Math.min(1, (a[0]*c[0]+a[1]*c[1]+a[2]*c[2])/Math.hypot(...a)/Math.hypot(...c))))*180/Math.PI;
    function ev(e) { const a = e.accelerationIncludingGravity; if (!a || a.x === null) return; if (!o.isConnected) return smetti(); st.visto = true; const v = [a.x, a.y, a.z], ora = performance.now(); st.g = st.g ? st.g.map((x, i) => x*.85+v[i]*.15) : v;
      st.st.push([ora, st.g]); while (st.st.length && ora-st.st[0][0] > 1500) st.st.shift(); const fermo = ora-st.t0 > 3000 && st.st.length > 8 && ora-st.st[0][0] > 1300 && st.st.every(x => ang(x[1], st.g) < 1.2);
      if (st.fase === 0) { o.textContent = '0°'; msg.textContent = `Partenza: ${m.tel[0]}. Resta fermo finché senti il suono.`; if (fermo) { st.zero = st.g; st.fase = 1; st.st = []; suona(880, .25); navigator.vibrate?.(80); msg.textContent = `Ora arriva: ${m.tel[1]}. Poi resta fermo.`; } return; }
      const x = ang(st.zero, st.g); o.textContent = Math.round(x)+'°'; if (fermo && x > 4) { suona(990, .2); setTimeout(() => suona(1320, .4), 220); navigator.vibrate?.([80, 60, 160]); metti(Math.round(x)); smetti(); b.textContent = 'Ripeti'; msg.textContent = 'Fatto. Se il telefono è scivolato, ripeti.'; } }
    addEventListener('devicemotion', ev); st.muto = setTimeout(() => { if (!st.visto) no(); }, 1800); }

  /* ---------- disegno del pannello ed eventi ---------- */
  function aggiorna() { if (!X.attiva) return; if (S.scelto !== null && X.dove !== 'misura') X.dove = 'muscolo'; else if (X.dove === 'muscolo') X.dove = 'casa'; if (X.dove !== 'misura') smetti();
    const su = pan.scrollTop, stessa = pan.dataset.v === X.dove+S.scelto+X.misura, ap = pan.querySelector('details')?.open; pan.innerHTML = X.dove === 'misura' ? pagMisura() : X.dove === 'muscolo' ? muscolo() : casa(); pan.dataset.v = X.dove+S.scelto+X.misura; if (ap && pan.querySelector('details')) pan.querySelector('details').open = true; pan.scrollTop = stessa ? su : 0; colora(); }
  function apri(id) { smetti(); X.misura = id; X.dove = 'misura'; X.tipo = MI.per(id).tipo; if (MI.per(id).lati && S.scelto !== null) X.lato = S.lato; S.scelto = null; if (S.mov) ponte.ferma(); aggiorna(); }
  pan.addEventListener('click', e => { if (!X.attiva) return; const b = e.target.closest('button'); if (!b) return; const d = b.dataset; let mio = true;
    if (d.vista) { X.vista = d.vista; aggiorna(); } else if (d.tipo) { X.tipo = d.tipo; aggiorna(); } else if (d.misura) apri(d.misura); else if (d.casa) { X.dove = 'casa'; S.scelto = null; if (S.mov) ponte.ferma(); ponte.inquadra(); aggiorna(); }
    else if (d.latom) { X.lato = d.latom; if (S.mov) ponte.muovi(MI.per(X.misura).mov, X.lato); aggiorna(); } else if (d.piu) { const v = document.querySelector('#val'); v.value = Math.max(0, (parseInt(v.value) || 0)+ +d.piu); }
    else if (d.sento) { const m = A.muscoli[S.scelto], v = { id: nuovoId(), muscolo: m.z, lato: m.lato ? S.lato : 'E', livello: +d.sento, quando: new Date().toISOString() }; X.sento.push(v); X.vista = 'oggi'; salvaLocale(); manda('sensazioni', v); aggiorna(); }
    else if (d.via) { if (b.dataset.sicuro) { const v = X.voci.find(x => x.id === d.via); X.voci = X.voci.filter(x => x !== v); salvaLocale(); if (v) cancella('misure', v); aggiorna(); } else { b.dataset.sicuro = 1; b.textContent = 'Sicuro?'; } }
    else if (b.id === 'altroM') { S.lato = S.lato === 'R' ? 'L' : 'R'; ponte.inquadraScelto(); aggiorna(); } else if (b.id === 'lavora') { const i = S.scelto; spegni(true); ponte.scegli(i, S.lato); }
    else if (b.id === 'cro') cronometro(); else if (b.id === 'tel') telefono(MI.per(X.misura)); else if (b.id === 'mostra') { if (S.mov) ponte.ferma(); else ponte.muovi(MI.per(X.misura).mov, X.lato); b.setAttribute('aria-pressed', !!S.mov); b.textContent = S.mov ? 'Torna ai miei colori' : 'Mostra il movimento'; colora(); }
    else if (b.id === 'scarica') scarica(); else mio = false; if (mio) e.stopImmediatePropagation(); }, true);
  pan.addEventListener('change', e => { if (e.target.id === 'data') { X.data = e.target.value || null; aggiorna(); } });
  pan.addEventListener('submit', e => { e.preventDefault(); const m = MI.per(X.misura), t = document.querySelector('#val').value.trim().replace(',', '.'), er = document.querySelector('#err'); let v = Number(t); const max = { '°': 185, cm: 80, s: 3600, rip: 500 }[m.unita];
    if (!t || !Number.isFinite(v) || v < 0 || v > max) { er.hidden = false; er.textContent = `Scrivi un numero tra 0 e ${max}.`; return; } const s = document.querySelector('[name=segno]:checked'); if (s) v *= +s.value;
    const voce = { id: nuovoId(), misura: m.id, lato: m.lati ? X.lato : 'E', valore: v, almeno: !!document.querySelector('#almeno')?.checked, quando: new Date().toISOString() }; X.voci.push(voce); X.vista = 'livello'; X.data = null; salvaLocale(); manda('misure', voce); smetti();
    const altro = m.lati && !X.voci.some(x => x.misura === m.id && x.lato !== X.lato && x.quando.slice(0, 10) === voce.quando.slice(0, 10)); if (S.mov) ponte.ferma(); if (altro) X.lato = X.lato === 'R' ? 'L' : 'R'; aggiorna(); const f = document.querySelector('#fatto'); if (f) f.textContent = altro ? `Salvato. Ora la ${LAT[X.lato]}.` : 'Salvato.'; });
  async function scarica() { const dati = JSON.stringify({ nota: 'Dati di «La mia mappa». misure: valore nella unità della misura; lato R destra, L sinistra, E entrambi. Definizioni in definizioni.', definizioni: MI.M, misure: X.voci.map(({ sinc, ...v }) => v), sensazioni: X.sento.map(({ sinc, ...v }) => v) }, null, 1), nome = 'la-mia-mappa-'+new Date().toISOString().slice(0, 10)+'.json';
    try { const d = await radice.claude?.use?.('downloads'); if (d) { await d.save({ filename: nome, data: dati }); return; } } catch (e) { return; } const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([dati], { type: 'application/json' })); a.download = nome; a.click(); }
  function accendi() { X.attiva = true; X.dove = 'casa'; ponte.pulisci(); aggiorna(); }
  function spegni(zitto) { smetti(); X.attiva = false; delete pan.dataset.v; if (!zitto) ponte.pulisci(); }
  return { X, P, accendi, spegni, accesa, aggiorna, colora, apri, tocca: () => { smetti(); X.dove = 'muscolo'; aggiorna(); } };
}
radice.MAPPA = { crea };
})(window);
