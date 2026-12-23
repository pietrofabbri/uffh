// Interfaccia del test iniziale: percorso, "fallo con me", risultati.
{
  const $ = i => document.getElementById(i), pan = $('pannello'), app = $('app');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const SEZ = [['corpo', 'Corpo libero', 'Una prova per ogni categoria di uffh'], ['taichi', 'Tai chi', 'Equilibrio, struttura, passo'], ['yoga', 'Yoga', 'Respiro, onda vertebrale, tenute']];
  const CATEG = { spinta: 'Spinta', trazione: 'Trazione', coreFrontale: 'Core frontale', coreLaterale: 'Core laterale', corePosteriore: 'Core posteriore', bodyline: 'Linea del corpo', gambe: 'Gambe', flessibilita: 'Flessibilità', equilibrio: 'Equilibrio sulle mani', acrobazie: 'Acrobazie' };
  // quanto restava: [testo, stima del massimo a partire dal valore misurato]
  const RISERVA = { rip: [['Niente', v => v], ['1 o 2', v => v + 1.5], ['Da 3 a 5', v => v + 4], ['Di più', v => v + 7]], tempo: [['Niente', v => v], ['Pochi secondi', v => v * 1.1], ['Un terzo', v => v * 1.33], ['Di più', v => v * 1.6]] };
  const ESITI = { bene: 'Andata bene', cosi: 'Così così', non: 'Non ancora' }, LATI = ['destra', 'sinistra'];
  const prova = id => PROVE.find(p => p.id === id), nome = p => p.nome || CATALOGO[p.id].nome, scalaDi = id => SCALE.find(s => s.passi.includes(id));

  // ------------------------------------------------------------ memoria
  // Ogni tentativo resta (servono i confronti nel tempo); per la scheda conta l'ultimo.
  const CHIAVE = 'uffh_test_iniziale_v1';
  let tentativi = [], db = null;
  try { const t = JSON.parse(localStorage.getItem(CHIAVE) || '[]'); if (Array.isArray(t)) tentativi = t.filter(x => x && prova(x.prova)); } catch (e) {}
  const salvaLocale = () => { try { localStorage.setItem(CHIAVE, JSON.stringify(tentativi)); } catch (e) {} };
  const ultimo = id => tentativi.filter(t => t.prova === id).sort((a, b) => a.quando < b.quando ? 1 : -1)[0];
  // Dove sei su una scala: l'ultimo gradino solido e il prossimo da provare (null = limite trovato).
  const bene = id => ultimo(id)?.esito === 'bene';
  function stato(sc) {
    let su = -1; sc.passi.forEach((id, i) => { if (bene(id)) su = i; });
    let pr = null; const libero = i => i >= 0 && i < sc.passi.length && !ultimo(sc.passi[i]);
    if (su >= 0) pr = libero(su + 1) ? su + 1 : null; else { let i = sc.da; while (i > 0 && ultimo(sc.passi[i])) i--; pr = libero(i) ? i : null; }
    return { su: su >= 0 ? sc.passi[su] : null, prossimo: pr === null ? null : sc.passi[pr], cima: su === sc.passi.length - 1 };
  }
  const daFare = sez => SCALE.filter(s => !sez || s.sez === sez).map(s => stato(s).prossimo).filter(Boolean).map(prova);
  const manda = async t => { if (!db) return; try { const { sinc, ...d } = t; await db.doc('tentativi/' + t.id).set(d); t.sinc = true; salvaLocale(); } catch (e) {} };
  const aggiungi = t => { tentativi.push(t); salvaLocale(); manda(t); };
  const togli = id => { const t = ultimo(id); if (!t) return; tentativi = tentativi.filter(x => x !== t); salvaLocale(); if (db) db.doc('tentativi/' + t.id).delete().catch(() => {}); };
  (async () => { // solo dentro claude.ai; altrove resta il salvataggio nel browser
    try {
      if (!window.claude?.use || !(db = await window.claude.use('db'))) return;
      const s = await db.collection('tentativi').get(), remoti = s.docs.map(d => d.data()).filter(x => x && prova(x.prova)), ids = new Set(remoti.map(r => r.id));
      const locali = tentativi.filter(t => !ids.has(t.id) && (!t.sinc || s.metadata?.fromCache));
      tentativi = [...remoti.map(r => ({ ...r, sinc: true })), ...locali]; salvaLocale();
      for (const t of locali) if (!t.sinc) await manda(t);
      if (S.fase === 'casa') casa(); else if (S.fase === 'scheda') scheda();
    } catch (e) {}
  })();

  // ------------------------------------------------------------ suoni
  let voce = true, toni = false, ac = null;
  const parla = t => { if (!voce || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'it-IT'; u.rate = 1.05; const v = speechSynthesis.getVoices().find(v => /^it/i.test(v.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) {} };
  const sveglia = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} };
  const nota = (f, dur, vol) => { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || .16, t + .04); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .05); };

  // ------------------------------------------------------------ omino
  let scena = null, blocco = null;
  try { scena = creaScena($('tela')); } catch (e) { $('errore').hidden = false; }
  const S = { fase: 'casa', p: null, lato: 0, valori: [], t: 0, giro: 0, quadro: -1, gira: !matchMedia('(prefers-reduced-motion:reduce)').matches, lento: false, az: null };
  let anim = null, qd = [], moto = null;
  function carica(id, sinistra) {
    anim = POSE[id]; const z = sinistra ? -1 : 1;
    qd = anim.quadri.map(([p, s, et, re, o]) => ({ p: sinistra ? specchia(p) : p, s, et: sinistra ? et.replace(/destr/g, '#').replace(/sinistr/g, 'destr').replace(/#/g, 'sinistr') : et, re, taglio: o?.taglio, alza: sinistra ? o?.alza?.map(k => k[0] + (k[1] === 'R' ? 'L' : 'R')) : o?.alza }));
    moto = MOTO.crea(qd, anim); MUSCOLI.esercizio(id, sinistra); S.t = 0; S.giro = 0; S.quadro = -1; if (vediOssa) scegliAngoli();
    if (scena) { scena.scenografia(anim.scena, sinistra); Object.assign(scena.vista, { el: anim.cam.el, dist: anim.cam.dist, c: anim.cam.c, zoom: 1, az: z > 0 ? anim.cam.az : Math.PI - anim.cam.az }); S.az = null; }
  }
  const aTempo = () => anim.tieni !== undefined;

  let prima = performance.now();
  function passo(ora) {
    requestAnimationFrame(passo);
    const dt = Math.min(.1, (ora - prima) / 1000); prima = ora; if (!anim) return;
    const corso = S.fase === 'corso', conto = S.fase === 'conto';
    if (conto) contoAllaRovescia(dt);
    if ((S.gira || corso) && !(conto && !aTempo())) S.t += dt * (S.lento && !(corso && S.p.tipo === 'tempo') ? .5 : 1);
    let q, seguiX = 0;
    if (aTempo()) q = moto.tenuta(S.t, corso || conto);
    else {
      const D = moto.durata; while (S.t >= D) { S.t -= D; S.giro++; if (S.fase === 'corso') giroFinito(); }
      q = moto.posa(S.giro * D + S.t); if (anim.passo) seguiX = q.p.pel[0];
    }
    if (S.fase === 'corso') avanzaTempo(dt);
    if (q.i !== S.quadro) { S.quadro = q.i; const f = qd[q.i]; nuovaFase(f); }
    const resp = Math.sin(ora / 1000 * Math.PI * 2 / 5);
    if (scena) {
      if (S.az !== null) { const d = S.az - scena.vista.az; scena.vista.az += d * Math.min(1, dt * 5); if (Math.abs(d) < .01) S.az = null; }
      const sk = scena.disegna(q.p, resp, !(anim.occhi === false && q.i === anim.tieni)); scena.rendi(seguiX);
      if (vediMuscoli && ora - ultimiMus > 500) { ultimiMus = ora; scriviMuscoli(); }
      if (vediOssa && ora - ultimiAng > 90) { ultimiAng = ora; scriviAngoli(sk.ang); }
    }
  }
  function nuovaFase(f) {
    if (S.fase === 'conto') return;
    $('fase').innerHTML = esc(f.et) + '<span id="resp">' + ({ in: 'Inspira', out: 'Espira' }[f.re] || '') + '</span>';
    if (S.fase === 'corso' && !aTempo()) { if (toni && f.re) nota(f.re === 'in' ? 392 : 294, 1.6); if (S.p.tipo === 'giri') parla(f.et); }
  }

  // ------------------------------------------------------------ giunture
  let vediOssa = false, mostrati = [], ultimiAng = 0;
  const cavi = k => k.replace(/[RL]$/, ''), lato = k => /[RL]$/.test(k) ? (k.endsWith('R') ? ' dx' : ' sx') : '';
  function scegliAngoli() { // quelli dichiarati, o i quattro che in questo movimento cambiano di piu'
    const g = GIUNTURE.find(g => g.id === S.mostra); if (g) { mostrati = g.ang; return; }
    const e = {}; for (const f of qd) { const a = scheletro(f.p).ang; for (const k in a) { const x = e[k] ||= [999, -999]; x[0] = Math.min(x[0], a[k]); x[1] = Math.max(x[1], a[k]); } }
    const o = Object.entries(e).filter(([k]) => !/tibia|pianta|avamb|polsoD|dita/.test(k)).sort((a, b) => (b[1][1] - b[1][0]) - (a[1][1] - a[1][0])), visti = new Set(); mostrati = [];
    for (const [k] of o) if (!visti.has(cavi(k)) && mostrati.length < 4) { visti.add(cavi(k)); mostrati.push(k); }
  }
  // ------------------------------------------------------------ muscoli
  let vediMuscoli = false, ultimiMus = 0;
  function accendiMuscoli(si) {
    if (!scena) return; if (si && vediOssa) accendiOssa(false); vediMuscoli = si; $('bMuscoli').setAttribute('aria-pressed', si); $('angoli').hidden = !si; if (si) $('angoli').innerHTML = MUSCOLI.pronto() ? '' : 'Carico i muscoli…';
    scena.muscoli(si).catch(() => { vediMuscoli = false; $('bMuscoli').setAttribute('aria-pressed', false); scena.muscoli(false); $('angoli').innerHTML = 'I muscoli non si sono caricati. Controlla la connessione e riprova.'; });
  }
  function scriviMuscoli() { const e = MUSCOLI.elenco(); if (!e) return; const riga = (c, t, l) => l.length ? `<div class="mus"><b style="--c:${c}">${t}</b>${l.map(esc).join(', ')}</div>` : ''; const h = riga('#c8321c', 'Lavorano', e.lavora.filter(x => x[1] >= .4).slice(0, 4).map(x => MUSCOLI.NOMI[x[0]])) + riga('#3550a8', 'Allungati adesso', e.allunga.slice(0, 3).map(x => x[0].toLowerCase())) + '<small>Chi lavora è una stima. Modello da Z-Anatomy, CC BY-SA 4.0</small>'; if ($('angoli').innerHTML !== h) $('angoli').innerHTML = h; }
  function accendiOssa(si) { if (si && vediMuscoli) accendiMuscoli(false); vediOssa = si; scena?.giunture(si); $('angoli').hidden = !si; $('bOssa').setAttribute('aria-pressed', si); if (si) scegliAngoli(); }
  function scriviAngoli(ang) { $('angoli').innerHTML = mostrati.map(k => { const L = LIMITI[cavi(k)], v = ang[k]; const corto = mostrati.filter(x => cavi(x).slice(0, 4) === cavi(k).slice(0, 4)).length > 1 ? L.nome : L.nome.split(',')[0]; return `<div>${corto}${lato(k)} <b>${Math.round(v)}°</b><i style="--k:${Math.max(0, Math.min(1, (v - L.max[0]) / (L.max[1] - L.max[0]))).toFixed(3)}"></i></div>`; }).join(''); }
  function giunture(id) {
    const g = GIUNTURE.find(x => x.id === id) || GIUNTURE[0]; S.fase = 'giunture'; S.lato = 0; S.mostra = g.id; pulisci(); carica(g.id); accendiOssa(true);
    const lim = g.ang.map(cavi).map(k => LIMITI[k]).filter(L => L.cdc);
    mostra(`<button class="testo" data-casa>Tutte le prove</button><h1>Come si muove un corpo</h1>
      <div class="fila">${GIUNTURE.map(x => `<button class="${x === g ? 'scelto' : 'bordo'}" data-giuntura="${x.id}">${x.nome}</button>`).join('')}</div>
      <dl><div><dt>Come si muove</dt><dd>${esc(g.si)}</dd></div><div><dt>Come non si muove</dt><dd>${esc(g.no)}</dd></div><div><dt>Nell'omino</dt><dd>${esc(g.nellomino)}</dd></div></dl>
      ${lim.length ? `<table class="tav">${lim.map(L => `<tr><td>${L.nome}</td><td>da ${L.cdc[0]}° a ${L.cdc[1]}°</td></tr>`).join('')}</table><p class="mut">Media degli uomini fra 20 e 44 anni, CDC Normal Joint Range of Motion Study. L'omino può andare un po' oltre, perché in accosciata, nel loto o con le mani a terra il peso del corpo porta più in là. Non sono valori clinici.</p>` : ''}
      <p class="mut">Il pulsante Giunture funziona in ogni prova: mostra lo scheletro e gli angoli mentre ti muovi. Se una posizione ti sembra sbagliata, segnati quale e in che punto.</p>`);
  }

  // ------------------------------------------------------------ fallo con me
  const nLati = () => S.p.lati ? 2 : 1, NUM = $('num');
  function via() {
    sveglia(); carica(S.p.id, S.lato === 1); S.fase = 'conto'; S.valore = 0; S.sec = 0; S.manca = Math.max(5, aTempo() ? moto.entrata : 0) + .99; S.detto = -1; app.classList.add('corso');
    $('fase').innerHTML = esc(S.p.lati ? cap(S.p.lati) + ' ' + LATI[S.lato] : 'Preparati') + '<span id="resp">' + esc(S.p.partenza) + '</span>';
    parla(nome(S.p) + (S.p.lati ? ', ' + S.p.lati + ' ' + LATI[S.lato] : '') + '. Preparati.');
    navigator.wakeLock?.request('screen').then(w => blocco = w).catch(() => {}); inCorso();
  }
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function contoAllaRovescia(dt) {
    S.manca -= dt; const n = Math.floor(S.manca); NUM.textContent = Math.max(0, n) || '';
    if (n !== S.detto && n <= 3 && n > 0) { S.detto = n; nota(523, .15); }
    if (S.manca < 1) { S.fase = 'corso'; S.t = aTempo() ? Math.max(S.t, entrata()) : 0; S.giro = 0; S.quadro = -1; nota(784, .4); if (S.p.tipo !== 'giri') parla('Via'); inCorso(); conta(); }
  }
  function conta() {
    const t = S.p.tipo; NUM.innerHTML = t === 'giri' ? S.giro + 1 + '<small>di ' + S.p.giri + ' giri</small>' : (t === 'respiri' ? S.valore : t === 'tempo' ? Math.floor(S.sec) : S.valore) + '<small>' + ({ tempo: 'secondi', rip: 'ripetizioni', respiri: 'respiri, ' + Math.max(0, Math.ceil(60 - S.sec)) + ' s' })[t] + '</small>';
  }
  function avanzaTempo(dt) {
    const p = S.p, prec = Math.floor(S.sec); S.sec += dt; const s = Math.floor(S.sec);
    if (s === prec) return;
    if (p.tipo === 'tempo') { conta(); if (s % 10 === 0) parla(String(s)); if (p.soglia === s) nota(659, .5); if (s >= (p.max || 300)) fine(); }
    else if (p.tipo === 'respiri') { conta(); if (s >= p.max) fine(); }
  }
  function giroFinito() {
    if (S.p.tipo === 'rip') { S.valore++; conta(); parla(String(S.valore)); if (S.valore >= 100) fine(); }
    else if (S.p.tipo === 'giri') { S.valore = S.giro; if (S.giro >= S.p.giri) fine(); else conta(); }
  }
  function fine() {
    if (S.fase !== 'corso') return;
    S.valori[S.lato] = S.p.tipo === 'tempo' ? Math.floor(S.sec) : S.valore;
    nota(440, .7); try { blocco?.release(); } catch (e) {} blocco = null;
    if (S.lato + 1 < nLati()) { S.lato++; S.fase = 'cambio'; carica(S.p.id, true); parla('Bene. Cambia lato quando sei pronto.'); cambio(); } else { parla('Finito. Com\'è andata?'); esito(); }
  }
  function annulla() { try { blocco?.release(); speechSynthesis.cancel(); } catch (e) {} guida(S.p.id); }

  // ------------------------------------------------------------ schermate
  const mostra = h => { pan.innerHTML = h; pan.scrollTop = 0; };
  const pulisci = () => { NUM.textContent = ''; app.classList.remove('corso'); };
  const valoreTesto = t => { const p = prova(t.prova), u = { tempo: ' s', rip: '', respiri: ' respiri/min', giri: '' }[p.tipo]; if (p.tipo === 'giri') return ''; return p.lati ? 'dx ' + t.valori[0] + u + ', sx ' + t.valori[1] + u : t.valori[0] + (p.tipo === 'rip' ? ' rip.' : u); };
  const riga = p => { const u = ultimo(p.id); return `<li><button data-vai="${p.id}"><span>${esc(nome(p))}</span>${u ? `<span class="v-${u.esito}">${ESITI[u.esito]}</span>` : '<span>da fare</span>'}</button></li>`; };

  function casa() {
    if (S.fase === 'giunture') accendiOssa(false); S.fase = 'casa'; pulisci(); if (S.mostra !== 'casa') { carica('yo-saluto'); S.mostra = 'casa'; }
    const fare = daFare(), succ = fare[0], solidi = SCALE.filter(x => stato(x).su), secondo = tentativi.length > 0;
    mostra(`<h1>${secondo ? 'Un gradino più in là' : 'Test iniziale'}</h1>
      <p>${secondo ? `Quello che è andato bene lo do per acquisito. Ti propongo solo il gradino sopra e le prove che mancano: ${fare.length === 1 ? 'ne resta una' : 'ne restano ' + fare.length}. Quando un gradino non regge, quella scala è finita.` : 'Tu e l\'omino fate le stesse prove, insieme. Lui mostra il movimento e tiene il ritmo, tu ti fermi quando la forma si rompe. Alla fine sai da dove partire.'}</p>
      <div class="fila">${succ ? `<button class="pieno" data-vai="${succ.id}">${secondo ? 'Continua: ' + esc(nome(succ)) : 'Comincia'}</button>` : ''}<button class="${succ ? 'bordo' : 'pieno'}" data-scheda>La tua scheda</button><button class="bordo" data-giunture>Come si muove un corpo</button></div>
      <p class="avviso">Scaldati cinque minuti e fermati se senti un dolore acuto, vertigini o fiato corto insolito. Se hai un infortunio, problemi di cuore o di pressione, salta le prove che li coinvolgono e chiedi prima al medico. Non serve finire tutto in un giorno: da stanco misuri la stanchezza, non il livello.</p>
      ${SEZ.map(([k, t, d]) => { const v = daFare(k), ok = SCALE.filter(x => x.sez === k && !stato(x).prossimo && x.passi.some(ultimo)), tutte = SCALE.filter(x => x.sez === k); return `<section class="sez"><div class="fila"><h2>${t}</h2><span class="mut">${v.length ? v.length + ' da fare' : 'finito'}</span></div><p class="mut">${d}.</p><ul class="voci">${v.map(p => { const x = scalaDi(p.id), su = stato(x).su; return `<li><button data-vai="${p.id}"><span>${esc(nome(p))}${su ? `<br><small class="mut">${esc(x.nome)}, sopra: ${esc(nome(prova(su)))}</small>` : ''}</span><span>${su ? 'gradino sopra' : 'da provare'}</span></button></li>`; }).join('')}</ul>${ok.length ? `<p class="mut">Limite trovato: ${ok.map(x => esc(x.nome)).join(', ')}.</p>` : ''}${k === 'corpo' ? `<details><summary>Tutti i gradini</summary>${tutte.map(x => `<h3>${esc(x.nome)}</h3><ul class="voci">${x.passi.map(prova).map(riga).join('')}</ul>`).join('')}</details>` : ''}</section>`; }).join('')}`);
  }
  function guida(id) {
    if (S.fase === 'giunture') accendiOssa(false);
    const p = prova(id); Object.assign(S, { fase: 'guida', p, lato: 0, valori: [], mostra: id }); pulisci(); carica(id);
    const u = ultimo(id), sc = scalaDi(id), k = sc.passi.indexOf(id), giu = sc.passi[k - 1], su = sc.passi[k + 1];
    const arrivo = p.tipo === 'giri' ? p.giudica : p.tipo === 'respiri' ? p.giudica : `Riferimento per «andata bene»: ${p.soglia} ${p.tipo === 'tempo' ? 'secondi' : 'ripetizioni'}${p.lati ? ' per lato' : ''}. Fonte: ${p.fonte}.`;
    mostra(`<button class="testo" data-casa>Tutte le prove</button>
      <div><p class="mut">${SEZ.find(s => s[0] === p.sez)[1]}${sc.passi.length > 1 ? `, ${esc(sc.nome.toLowerCase())}, gradino ${k + 1} di ${sc.passi.length}` : ''}</p><h2>${esc(nome(p))}</h2></div>
      ${p.serve ? `<p>Ti serve ${esc(p.serve)}.</p>` : ''}
      <div class="fila"><button class="pieno" data-inizia>Fallo con me</button><button class="bordo" data-salta>Salta</button></div>
      ${p.rischio ? '<p class="avviso">Qui sei a testa in giù. Falla solo se sai già scendere camminando con le mani e hai spazio libero intorno. Altrimenti salta: non cambia il resto del test.</p>' : ''}
      <dl><div><dt>Partenza</dt><dd>${esc(p.partenza)}</dd></div><div><dt>Movimento</dt><dd>${esc(p.movimento)}</dd></div><div><dt>Respiro</dt><dd>${esc(p.respiro)}</dd></div><div><dt>Attenzione</dt><dd>${esc(p.attenzione)}</dd></div><div><dt>Quando ti fermi</dt><dd>${esc(p.fermati)}</dd></div><div><dt>Dove lavora</dt><dd>${esc(cap(p.dove))}</dd></div></dl>
      <p class="mut">${esc(arrivo)}</p>
      <div class="fila">${giu ? `<button class="bordo" data-vai="${giu}">Più facile: ${esc(nome(prova(giu)))}</button>` : ''}${su ? `<button class="bordo" data-vai="${su}">Più difficile: ${esc(nome(prova(su)))}</button>` : ''}</div>
      ${u ? `<p class="mut">Ultima volta, ${data(u.quando)}: ${ESITI[u.esito].toLowerCase()}${valoreTesto(u) ? ', ' + valoreTesto(u) : ''}.</p>` : ''}`);
  }
  const data = q => new Date(q).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
  function inCorso() {
    const p = S.p, c = S.fase === 'corso';
    mostra(`<h2>${esc(nome(p))}${p.lati ? ', ' + LATI[S.lato] : ''}</h2>${p.tipo === 'respiri' ? `<button class="tappo" id="tap" ${c ? '' : 'disabled'}>Tocca a ogni espirazione</button>` : c ? '<button class="tappo" id="stop">Stop</button><p>Puoi anche toccare l\'omino o premere la barra spaziatrice.</p>' : ''}<p>${esc(p.attenzione)}</p><p><b>Quando ti fermi.</b> ${esc(p.fermati)}</p><button class="bordo" data-annulla>Annulla</button>`);
  }
  function cambio() {
    pulisci(); mostra(`<h2>Cambia lato</h2><p>${cap(LATI[0])}: ${S.p.tipo === 'giri' ? 'fatto' : S.valori[0] + (S.p.tipo === 'tempo' ? ' secondi' : ' ripetizioni')}. Riposa quanto serve, poi fai lo stesso con la ${esc(S.p.lati === 'appoggio' ? 'parte' : 'gamba')} sinistra.</p><div class="fila"><button class="pieno" data-inizia>Pronto</button><button class="bordo" data-annulla>Annulla</button></div>`);
  }
  function proposta() { const p = S.p; if (!p.soglia) return S.scelto || null; const m = Math.min(...S.valori); return m >= p.soglia ? 'bene' : m >= p.soglia / 2 ? 'cosi' : 'non'; }
  function esito() {
    S.fase = 'esito'; S.scelto = null; S.ris = null; pulisci(); const p = S.p; carica(p.id);
    mostra(`<h2>Com'è andata?</h2><p class="mut">${esc(nome(p))}</p>
      ${p.tipo === 'giri' ? '' : S.valori.map((v, i) => `<div><p>${p.lati ? cap(p.lati) + ' ' + LATI[i] + ', ' : ''}${{ tempo: 'secondi', rip: 'ripetizioni pulite', respiri: 'respiri in un minuto' }[p.tipo]}</p><div class="passo"><button data-pm="${i},-1" aria-label="Meno uno">−</button><b id="v${i}">${v}</b><button data-pm="${i},1" aria-label="Più uno">+</button></div></div>`).join('')}
      ${p.tipo === 'tempo' ? '<p class="mut">Togli i secondi che hai usato per arrivare al pulsante.</p>' : ''}
      ${p.giudica ? `<p>${esc(p.giudica)}</p>` : ''}
      <div class="esiti">${Object.entries(ESITI).map(([k, t]) => `<button data-esito="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
      ${p.soglia ? `<p class="mut">Ti propongo un giudizio rispetto a ${p.soglia} ${p.tipo === 'tempo' ? 'secondi' : 'ripetizioni'}. Cambialo se la forma dice altro.</p>` : ''}
      ${p.tipo === 'rip' || p.tipo === 'tempo' ? `<div><p><b>Quanto ne avevi ancora?</b> Serve a dosare gli allenamenti.</p><div class="esiti quattro">${RISERVA[p.tipo].map(([t], i) => `<button data-ris="${i}" aria-pressed="false">${t}</button>`).join('')}</div></div>` : ''}
      <label for="nota">Nota, se vuoi</label><textarea id="nota" rows="2" placeholder="Es. polso destro rigido"></textarea>
      <div class="fila"><button class="pieno" id="salva" disabled>Salva</button><button class="bordo" data-annulla>Rifai</button></div>`);
    if (p.soglia) scegli(proposta());
  }
  function scegli(k) { S.scelto = k; pan.querySelectorAll('[data-esito]').forEach(b => b.setAttribute('aria-pressed', b.dataset.esito === k)); $('salva').disabled = !k; }
  function salva() {
    const ora = new Date(), p = S.p; aggiungi({ id: ora.getTime().toString(36) + '-' + p.id, prova: p.id, quando: ora.toISOString(), valori: [...S.valori], esito: S.scelto, ...(S.ris === null ? {} : { riserva: S.ris }), nota: $('nota').value.trim() });
    S.fase = 'dopo'; const e = S.scelto, st = stato(scalaDi(p.id)), alt = st.prossimo && prova(st.prossimo), fare = daFare().filter(x => x !== alt), succ = fare.find(x => SCALE.indexOf(scalaDi(x.id)) > SCALE.indexOf(scalaDi(p.id))) || fare[0], su = e === 'bene';
    mostra(`<h2>Salvato: ${ESITI[e].toLowerCase()}</h2><p>${alt ? (su ? 'Questo gradino regge. Quello sopra resta in lista: provalo adesso solo se sei fresco.' : 'Il gradino sotto resta in lista: serve a trovare un punto di partenza solido.') : st.cima ? 'Sei in cima a questa scala.' : 'Limite trovato: questa scala è finita.'} Riposa almeno due minuti.</p>
      <div class="fila">${succ ? `<button class="pieno" data-vai="${succ.id}">Vai a ${esc(nome(succ))}</button>` : ''}${alt ? `<button class="${succ ? 'bordo' : 'pieno'}" data-vai="${alt.id}">Prova subito ${esc(nome(alt))}</button>` : ''}<button class="${succ || alt ? 'bordo' : 'pieno'}" data-scheda>La tua scheda</button></div>`);
  }

  // ------------------------------------------------------------ scheda e uscita per uffh
  function progressi() { // stessa forma di ProgressController.toJson() (lib/models/progress.dart)
    const acq = new Set(), mat = {}, esc_ = new Set();
    const antenati = id => { for (const x of CATALOGO[id].pre) if (!acq.has(x)) { acq.add(x); antenati(x); } };
    for (const p of PROVE.filter(p => p.sez === 'corpo' && CATALOGO[p.id])) { const u = ultimo(p.id); if (!u) continue; if (u.esito === 'bene') { acq.add(p.id); antenati(p.id); } else { esc_.add(p.id); if (u.esito === 'cosi') mat[p.id] = 50; } }
    esc_.forEach(x => acq.delete(x)); acq.forEach(x => mat[x] = 100);
    return { masteredExerciseIds: [...acq], maturity: mat, challengeLevel: {}, sessionsSinceCheckup: 0, checkupResumeFromId: null, history: [] };
  }
  // Dose di partenza: tre serie a circa il 60% del massimo stimato (valore piu' riserva dichiarata).
  function dose(t) {
    const p = prova(t.prova); if (!RISERVA[p.tipo]) return null; const v = Math.min(...t.valori); if (v < 1) return null;
    const m = RISERVA[p.tipo][t.riserva || 0][1](v) * .6, l = p.lati ? ' per lato' : '';
    return p.tipo === 'rip' ? `3 × ${Math.max(1, Math.round(m))}${l}` : `3 × ${m < 10 ? Math.max(2, Math.round(m)) : Math.round(m / 5) * 5} s${l}`;
  }
  function partenze() {
    return SCALE.filter(x => x.sez === 'corpo').map(x => {
      const st = stato(x), sol = st.su && ultimo(st.su), i = st.su ? x.passi.indexOf(st.su) + 1 : 0, sopra = x.passi[i] && ultimo(x.passi[i]);
      if (!sol && !sopra) return [x.nome, 'da provare', ''];
      const t = sopra && dose(sopra) && sopra.valori.every(v => v > 2) ? sopra : sol; if (!t) return [x.nome, nome(prova(sopra.prova)), 'ancora da costruire'];
      return [x.nome, nome(prova(t.prova)), [dose(t), st.prossimo ? 'poi prova il gradino sopra' : ''].filter(Boolean).join(', ')];
    });
  }
  const dosi = () => Object.fromEntries(partenze().filter(r => r[1] !== 'da provare').map(r => [r[0], { esercizio: r[1], dose: r[2] }]));
  const uscita = () => ({ formato: 'uffh-test-iniziale', versione: 2, esportato: new Date().toISOString(), tentativi: tentativi.map(({ sinc, ...t }) => t), partenza: dosi(), progress_v1: progressi() });
  function scheda() {
    S.fase = 'scheda'; pulisci(); if (S.mostra !== 'scheda') { carica('tc-cielo'); S.mostra = 'scheda'; } 
    const fatte = s => PROVE.filter(p => p.sez === s && ultimo(p.id));
    mostra(`<button class="testo" data-casa>Tutte le prove</button><h1>La tua scheda</h1>
      ${tentativi.length ? '' : '<p>Ancora nessuna prova. Comincia da quella che ti incuriosisce di più: la scheda si riempie da sola.</p>'}
      ${fatte('corpo').length ? `<section class="sez"><h2>Da dove partire</h2><p class="mut">Tre serie a circa il 60% del tuo massimo stimato. È una proposta di partenza, da correggere dopo la prima settimana.</p><table class="tav">${partenze().map(([a, b, c]) => `<tr><td>${a}</td><td${b === 'da provare' ? ' class="mut"' : ''}><b>${esc(b)}</b>${c ? `<br><span class="mut">${esc(c)}</span>` : ''}</td></tr>`).join('')}</table></section>` : ''}
      ${SEZ.map(([s, t]) => fatte(s).length ? `<section class="sez"><h2>${t}</h2><table class="tav">${fatte(s).map(p => { const u = ultimo(p.id), pre = tentativi.filter(x => x.prova === p.id && x !== u).sort((a, b) => a.quando < b.quando ? 1 : -1)[0]; return `<tr><td>${esc(nome(p))}<br><span class="mut">${[valoreTesto(u), u.riserva !== undefined ? 'ne restavano: ' + RISERVA[p.tipo][u.riserva][0].toLowerCase() : '', data(u.quando)].filter(Boolean).join(', ')}${pre && valoreTesto(pre) ? '. Prima: ' + valoreTesto(pre) : ''}${u.nota ? '<br>' + esc(u.nota) : ''}</span></td><td><span class="v-${u.esito}">${ESITI[u.esito]}</span><br><button class="testo" data-togli="${p.id}">Togli</button></td></tr>`; }).join('')}</table></section>` : '').join('')}
      ${tentativi.length ? `<section class="sez"><h2>Porta via i risultati</h2><p>Testo con tutti i tentativi e i progressi nel formato di uffh.</p><div class="fila"><button class="bordo" id="copia">Copia i risultati</button><span id="copiato" role="status"></span></div><details><summary>Vedi il testo</summary><textarea id="json" rows="10" readonly></textarea></details></section>` : ''}`);
    if ($('json')) $('json').value = JSON.stringify(uscita(), null, 1);
  }

  // ------------------------------------------------------------ comandi
  pan.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.vai) guida(d.vai); else if ('casa' in d) casa(); else if ('scheda' in d) scheda(); else if ('inizia' in d) via(); else if ('annulla' in d) annulla();
    else if ('salta' in d) { const v = daFare(), io = SCALE.indexOf(scalaDi(S.p.id)), n = v.find(p => SCALE.indexOf(scalaDi(p.id)) > io) || v.find(p => p !== S.p); n ? guida(n.id) : casa(); }
    else if (d.pm) { const [i, k] = d.pm.split(',').map(Number); S.valori[i] = Math.max(0, S.valori[i] + k); $('v' + i).textContent = S.valori[i]; if (S.p.soglia) scegli(proposta()); }
    else if (d.ris) { S.ris = +d.ris; pan.querySelectorAll('[data-ris]').forEach(x => x.setAttribute('aria-pressed', x === b)); } else if ('giunture' in d) giunture(); else if (d.giuntura) giunture(d.giuntura); else if (d.esito) scegli(d.esito); else if (d.togli) { togli(d.togli); scheda(); }
    else if (b.id === 'stop') fine(); else if (b.id === 'tap') { S.valore++; conta(); } else if (b.id === 'salva') salva();
    else if (b.id === 'copia') { const ok = t => $('copiato').textContent = t; navigator.clipboard.writeText($('json').value).then(() => ok('Copiati.'), () => { $('json').closest('details').open = true; $('json').select(); ok('Copia dal riquadro qui sotto.'); }); }
  });
  addEventListener('keydown', e => { if (e.code !== 'Space' || S.fase !== 'corso' || e.target.closest('textarea')) return; e.preventDefault(); if (S.p.tipo === 'respiri') { S.valore++; conta(); } else fine(); });
  let giu = null; const tela = $('tela');
  tela.addEventListener('pointerdown', e => giu = [e.clientX, e.clientY]);
  tela.addEventListener('pointerup', e => { if (giu && Math.hypot(e.clientX - giu[0], e.clientY - giu[1]) < 8 && S.fase === 'corso') { if (S.p.tipo === 'respiri') { S.valore++; conta(); } else fine(); } giu = null; });
  const premuto = (b, v) => b.setAttribute('aria-pressed', v);
  const pausa = () => { premuto($('bPausa'), S.gira); $('bPausa').textContent = S.gira ? 'Ferma' : 'Muovi'; };
  $('bPausa').onclick = () => { if (S.fase === 'corso' || S.fase === 'conto') return; S.gira = !S.gira; pausa(); }; pausa();
  $('bGira').onclick = () => { if (scena) S.az = (S.az ?? scena.vista.az) + Math.PI / 4; };
  $('bLento').onclick = e => { S.lento = !S.lento; premuto(e.target, S.lento); };
  $('bVoce').onclick = e => { voce = !voce; premuto(e.target, voce); if (!voce) try { speechSynthesis.cancel(); } catch (x) {} };
  $('bMuscoli').onclick = () => accendiMuscoli(!vediMuscoli);
  $('bOssa').onclick = () => accendiOssa(!vediOssa);
  $('bToni').onclick = e => { toni = !toni; sveglia(); premuto(e.target, toni); };

  const parti = d => { if (d && d.vai && prova(d.vai)) guida(d.vai); else if (d && d.scheda) scheda(); else if (d && d.g) giunture(d.g); else casa(); requestAnimationFrame(passo); };
  window.claude?.hot?.snapshot?.(() => ({ vai: S.p && !['casa', 'scheda', 'giunture'].includes(S.fase) ? S.p.id : '', scheda: S.fase === 'scheda', g: S.fase === 'giunture' ? S.mostra : '' }));
  if (window.claude?.hot?.ready) window.claude.hot.ready(parti); else parti(window.claude?.hot?.data);
}
