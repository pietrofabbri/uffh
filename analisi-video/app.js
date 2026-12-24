/* app.js — pagina «Allenatore video»: legge il filmato o la fotocamera, disegna lo scheletro, mostra conteggio e correzioni, salva le serie. */
{
'use strict';
const $ = i => document.getElementById(i), E = Esercizi, M = Motore, FPS = 8, LATO = 768;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const OSSA = [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [27, 29], [28, 30]];
let video = $('video'), tela = $('tela'), g = tela.getContext('2d'), modo = 'esempio', lettura = null, esempi = null, stop = false, corr = 'squat', db = null, storia = [];

/* ---- catalogo e scelta */
$('scelta').innerHTML = '<option value="auto">Riconosci da solo (anche più esercizi di fila)</option>' + E.FAMIGLIE.map(f => `<optgroup label="${esc(f.nome)}">` + f.v.map(v => `<option value="${v.id}">${esc(v.nome)}</option>`).join('') + '</optgroup>').join('');
$('fam').innerHTML = E.FAMIGLIE.map(f => `<div><h3>${esc(f.nome)}</h3>` + f.v.map(v => `<button data-id="${v.id}"><span>${esc(v.nome)}</span><span class="liv" role="img" aria-label="difficoltà ${v.liv} su 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= v.liv ? 'p' : ''}"></i>`).join('')}</span></button>`).join('') + '</div>').join('');
const VISTA = { lato: 'Telefono di lato, all\'altezza del bacino.', fronte: 'Telefono di fronte, all\'altezza del bacino.', 'tre quarti': 'Telefono di tre quarti, in modo che si vedano braccia e busto.' };
function mostra(id, su) {
  corr = id; const auto = id === 'auto', e = E.PER_ID[auto ? 'squat' : id]; $('scelta').value = id;
  document.querySelectorAll('#fam button').forEach(b => b.setAttribute('aria-current', b.dataset.id === id));
  $('come').innerHTML = auto ? '<h2>Più esercizi in un video solo</h2><p>Tra un esercizio e l\'altro resta fermo in piedi 2 o 3 secondi. Il riconoscimento può sbagliare variante: dopo l\'analisi puoi correggerlo e il conteggio si aggiorna.</p>'
    : `<h2>${esc(e.nome)}</h2><p>${VISTA[e.vista]} Tutto il corpo dentro l'inquadratura, nessun altro in scena.</p><ul>${[e.tipo === 'flusso' ? 'che cosa attraversi e per quanto tempo' : e.tipo === 's' ? 'quanto tieni la posizione' : e.verso === 'alt' ? 'quante ripetizioni per lato' : 'quante ripetizioni e quanto sono uguali tra loro', ...Object.keys(e.prof || {}).map(k => M.FLUSSO[k].nome.toLowerCase()), ...(e.fasi && e.tipo === 'flusso' ? ['posizioni che riconosco: ' + e.fasi.map(k => M.NOMI_POSE[k].toLowerCase()).join(', ')] : []), ...e.ctrl.map(k => M.CONTROLLI[k].nome.toLowerCase() + (M.CONTROLLI[k].solo ? (M.CONTROLLI[k].solo === 'f' ? ' (solo di fronte)' : ' (solo di lato)') : ''))].map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  if (modo === 'esempio' || su) esempio(auto ? 'squat' : id);
  try { localStorage.allenatore_es = id; } catch (_) {}
}
$('scelta').onchange = e => { mostra(e.target.value); if (lettura && modo === 'film') risultati(); };
$('fam').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (modo !== 'vivo' && modo !== 'legge') { torna(); mostra(b.dataset.id, true); $('su').scrollIntoView({ behavior: 'smooth' }); } };

$('titolo').textContent = `${E.FAMIGLIE.length} esercizi principali, ${E.TUTTI.length} varianti`;
/* ---- disegno */
function misura() { const r = tela.parentNode.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); if (tela.width !== Math.round(r.width * k)) tela.width = Math.round(r.width * k); if (tela.height !== Math.round(r.height * k)) tela.height = Math.round(r.height * k); return k; }
const PARTE = [['b', 0, 4], ['a', 4, 8], ['g', 8, 16]];
function scheletro(P, rett, col, sp, male) {
  const X = i => rett[0] + P[i][0] * rett[2], Y = i => rett[1] + P[i][1] * rett[3]; g.lineCap = g.lineJoin = 'round';
  for (const giro of [0, 1]) { g.lineWidth = giro ? sp : sp + 4; g.strokeStyle = giro ? col : 'rgba(0,0,0,.28)'; g.beginPath(); for (const [a, b] of OSSA) { if (!P[a] || !P[b]) continue; g.moveTo(X(a), Y(a)); g.lineTo(X(b), Y(b)); } g.stroke(); }
  if (male) { g.strokeStyle = '#ff4433'; g.lineWidth = sp * 1.7; g.beginPath(); for (const [q, da, fi] of PARTE) if (male.includes(q)) for (const [a, b] of OSSA.slice(da, fi)) { g.moveTo(X(a), Y(a)); g.lineTo(X(b), Y(b)); } g.stroke(); }
  const c = P[0], s = Math.hypot((P[11][0] - P[12][0]) * rett[2], (P[11][1] - P[12][1]) * rett[3]), t = Math.hypot((P[11][0] - P[23][0]) * rett[2], (P[11][1] - P[23][1]) * rett[3]), r = Math.max(s * .3, t * .19);
  g.beginPath(); g.arc(X(0), Y(0), r, 0, 7); g.lineWidth = sp; g.strokeStyle = col; g.stroke();
}
const colore = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function rettVideo() { const W = tela.width, H = tela.height, a = (video.videoWidth || 16) / (video.videoHeight || 9), w = Math.min(W, H * a), h = w / a; return [(W - w) / 2, (H - h) / 2, w, h]; }

/* ---- esempi imparati: solo scheletri, nessuna immagine */
let es0 = null, tEs = 0;
const ORDINE = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
async function esempio(id) { if (!esempi) { try { esempi = await (await fetch('esempi.json')).json(); } catch (_) { esempi = {}; } } const x = esempi[id]; es0 = x || null; tEs = performance.now();
  if (modo === 'esempio') $('etich').textContent = x ? E.PER_ID[id].nome + ': movimento d\'esempio' : E.PER_ID[id].nome + ': non ho trovato un filmato libero da cui ricavare l\'esempio'; }
function disegna(ora) {
  requestAnimationFrame(disegna); const k = misura(), sp = 4 * k; g.clearRect(0, 0, tela.width, tela.height);
  if (modo === 'esempio' && es0) {
    const n = es0.p.length, fermo = matchMedia('(prefers-reduced-motion:reduce)').matches; let f = fermo ? n / 2 : ((ora - tEs) / 1000 * es0.fps) % (es0.ar ? 2 * n - 2 : n); if (es0.ar && f > n - 1) f = 2 * n - 2 - f;
    const i = Math.max(0, Math.min(n - 1, Math.floor(f))), j = Math.min(n - 1, i + 1), u = f - i, P = []; ORDINE.forEach((q, m) => { P[q] = [0, 1].map(z => (es0.p[i][m * 2 + z] * (1 - u) + es0.p[j][m * 2 + z] * u) / 1000); });
    const W = tela.width, H = tela.height, s = Math.min(W * .8 / es0.a, H * .74), w = s * es0.a; g.fillStyle = colore('--riga'); if (es0.t) g.fillRect(0, H * .1 + s * es0.t / 1000 + (H * .8 - s) / 2 + 8 * k, W, 3 * k);
    scheletro(P, [(W - w) / 2, H * .1 + (H * .8 - s) / 2, w, s], colore('--ink'), 7 * k);
  } else if (modo === 'film' && lettura) { const f = lettura.o[Math.round(video.currentTime * lettura.fps)]; if (f) scheletro(f.l, rettVideo(), '#ffd23c', sp); }
  else if ((modo === 'legge' || modo === 'vivo') && ultimo) scheletro(ultimo.l, rettVideo(), modo === 'vivo' && !male ? '#7fd6ff' : '#ffd23c', sp, male);
}
function torna() { video.pause(); video.hidden = true; $('scena').className = ''; $('grande').hidden = true; modo = 'esempio'; }

/* ---- lettore del corpo */
let pose = null, uscita = null, ultimo = null, caricato = null; const nero = document.createElement('canvas'); nero.width = nero.height = 64; nero.getContext('2d').fillRect(0, 0, 64, 64);
const QUI = new URL('modello/', document.baseURI).href;
async function lettore(leggero) {
  if (!pose) {
    if (!caricato) caricato = new Promise((ok, no) => { const s = document.createElement('script'); s.src = QUI + 'pose.js'; s.onload = ok; s.onerror = () => no(new Error('modello')); document.head.append(s); });
    await caricato; pose = new Pose({ locateFile: f => QUI + (/\.(tflite|data|binarypb)$/.test(f) ? f.replace(/\.\w+$/, '') + '.bin' : f) }); pose.onResults(r => { uscita = r; });
  }
  pose.setOptions({ modelComplexity: leggero ? 0 : 1, smoothLandmarks: true, minDetectionConfidence: .5, minTrackingConfidence: .5 }); await pose.initialize();
}
/* un fotogramma nero fa dimenticare dov'era la persona: senza, il lettore puo' restare agganciato al punto sbagliato */
async function pulisci() { for (let i = 0; i < 10; i++) { uscita = null; await pose.send({ image: nero }); if (!(uscita && uscita.poseLandmarks)) return; } }
const quadro = document.createElement('canvas');
async function leggi() {
  const w = video.videoWidth, h = video.videoHeight, k = Math.min(1, LATO / Math.max(w, h)); quadro.width = Math.round(w * k); quadro.height = Math.round(h * k); quadro.getContext('2d').drawImage(video, 0, 0, quadro.width, quadro.height);
  uscita = null; await pose.send({ image: quadro }); const r = uscita && uscita.poseLandmarks ? { l: uscita.poseLandmarks.map(a => [a.x, a.y, a.z, a.visibility]), w: uscita.poseWorldLandmarks.map(a => [a.x, a.y, a.z]) } : null; ultimo = r; return r;
}
const vai = t => new Promise(ok => { const fine = () => { clearTimeout(z); video.removeEventListener('seeked', fine); ok(); }, z = setTimeout(fine, 3000); video.addEventListener('seeked', fine); video.currentTime = t; });
const occupato = si => { document.body.classList.toggle('vivo', si && modo === 'vivo'); $('carica').disabled = $('cam').disabled = si; $('ferma').hidden = !si; $('fila2').hidden = modo === 'legge' && si; $('avanza').hidden = !si || modo === 'vivo'; };
const durata = s => s < 90 ? Math.max(5, Math.round(s / 5) * 5) + ' secondi' : Math.round(s / 60) + ' minuti';
$('carica').onclick = () => $('file').click(); $('ferma').onclick = () => { stop = true; };
$('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) film(URL.createObjectURL(f)); };
async function film(url) {
  stop = false; modo = 'legge'; ultimo = null; lettura = null; $('esito').hidden = true; $('etich').textContent = ''; $('grande').hidden = true; occupato(true); $('avanza').firstChild.style.width = 0; $('stato').textContent = 'Preparo il lettore, la prima volta scarica circa 13 MB…';
  try {
    video.srcObject = null; video.src = url; video.hidden = false; $('scena').className = 'film';
    await new Promise((ok, no) => { video.onloadeddata = ok; video.onerror = () => no(new Error('video')); video.load(); setTimeout(() => no(new Error('video')), 25000); });
    await lettore(false); await pulisci(); let dur = video.duration; if (!Number.isFinite(dur)) { await vai(1e7); dur = video.currentTime; } const n = Math.max(1, Math.floor(dur * FPS)), o = [], t0 = performance.now();
    for (let i = 0; i < n && !stop; i++) { if (i && i % 20 === 0) await pulisci(); await vai(i / FPS + .001); o.push(await leggi()); $('avanza').firstChild.style.width = (i + 1) / n * 100 + '%'; if (i > 7 && i % 8 === 0) $('stato').textContent = `Leggo il movimento: ancora circa ${durata((performance.now() - t0) / (i + 1) * (n - i - 1) / 1000)}.`; }
    lettura = { w: video.videoWidth, h: video.videoHeight, fps: FPS, o }; modo = 'film'; $('stato').textContent = stop ? 'Lettura fermata: analizzo la parte già letta.' : 'Fatto. Tocca il video per rivederlo con lo scheletro.'; video.currentTime = 0; risultati(true);
  } catch (err) { torna(); mostra(corr, true); $('stato').textContent = err.message === 'video' ? 'Questo video non si apre qui. Prova a registrarlo in MP4 a 720p.' : 'Il lettore del corpo non si è avviato. Ricarica la pagina e riprova; con un telefono molto vecchio può non funzionare.'; console.error(err); }
  occupato(false);
}
$('scena').onclick = () => { if (modo === 'film') video.paused ? video.play() : video.pause(); };

/* ---- dal vivo: guarda, conta e corregge a voce */
let audio = null, male = '', davanti = true, voce = true; try { voce = localStorage.allenatore_voce !== '0'; davanti = localStorage.allenatore_cam !== '0'; } catch (_) {}
const suona = f => { try { const o = audio.createOscillator(), v = audio.createGain(); o.frequency.value = f; v.gain.setValueAtTime(.15, audio.currentTime); v.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .18); o.connect(v).connect(audio.destination); o.start(); o.stop(audio.currentTime + .2); } catch (_) {} };
let vIt = null; const scegliVoce = () => { try { vIt = speechSynthesis.getVoices().find(v => /^it/i.test(v.lang)) || null; } catch (_) {} }; scegliVoce(); try { speechSynthesis.onvoiceschanged = scegliVoce; } catch (_) {}
/* forte = interrompe quello che sta dicendo */
function parla(t, forte) { if (!voce) return false; try { if (speechSynthesis.speaking && !forte) return false; if (forte) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'it-IT'; if (vIt) u.voice = vIt; u.rate = 1.1; speechSynthesis.speak(u); return true; } catch (_) { return false; } }
const scritta = (t, brutto) => { $('avvisoVivo').hidden = !t; $('avvisoVivo').textContent = t || ''; $('avvisoVivo').className = brutto ? 'male' : ''; };
const tasti = () => { $('voce').textContent = voce ? 'Voce accesa' : 'Voce spenta'; $('voce').setAttribute('aria-pressed', voce); $('gira').textContent = davanti ? 'Usa la fotocamera dietro' : 'Usa la fotocamera davanti'; }; tasti();
$('voce').onclick = () => { voce = !voce; try { localStorage.allenatore_voce = voce ? '1' : '0'; if (!voce) speechSynthesis.cancel(); } catch (_) {} tasti(); if (voce) parla('Voce accesa', true); };
const apri = () => navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 960 }, facingMode: davanti ? 'user' : 'environment' }, audio: false });
let flusso = null;
$('gira').onclick = async () => { davanti = !davanti; try { localStorage.allenatore_cam = davanti ? '1' : '0'; } catch (_) {} tasti(); if (modo === 'vivo') { try { flusso.getTracks().forEach(t => t.stop()); flusso = await apri(); video.srcObject = flusso; await video.play(); $('scena').className = 'film' + (davanti ? ' specchio' : ''); } catch (_) { stop = true; } } };
$('cam').onclick = async () => {
  if (corr === 'auto') { $('stato').textContent = 'Per la correzione dal vivo scegli prima l\'esercizio.'; $('scelta').focus(); return; }
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (_) {} if (voce) parla('Preparo la fotocamera', true);
  try { flusso = await apri(); }
  catch (e) { $('stato').textContent = e && e.name === 'NotFoundError' ? 'Non trovo nessuna fotocamera.' : 'La fotocamera non è partita. Se hai appena dato il permesso, premi di nuovo il tasto. Dentro l\'app di Claude non funziona: apri la pagina in Chrome.'; return; }
  let blocco = null; try { blocco = await navigator.wakeLock.request('screen'); } catch (_) {}
  stop = false; modo = 'vivo'; ultimo = null; lettura = null; male = ''; $('esito').hidden = true; $('etich').textContent = ''; occupato(true); $('stato').textContent = 'Preparo il lettore, la prima volta scarica circa 9 MB…';
  try {
    video.hidden = false; $('scena').className = 'film' + (davanti ? ' specchio' : ''); video.srcObject = flusso; await video.play(); await lettore(true); await pulisci();
    const e = E.PER_ID[corr], O = [], C = [], T = []; let fatte = 0, tp = performance.now(), ta = 0, pronto = false, bene = 0, detto = {}, ultimaVoce = 0, dura = {}, chiesto = 0, da0 = performance.now(), buone = 0; $('grande').hidden = false; $('grande').textContent = '0';
    $('stato').textContent = 'Appoggia il telefono fermo, all\'altezza del bacino, e allontanati di circa 3 metri.'; const parti = t => { $('grande').textContent = t; };
    /* dice una correzione: non ripete la stessa prima di `ogni` secondi */
    const correggi = (x, t, ogni) => { scritta(x.dice, true); if (t - (detto[x.k] || -1e9) < ogni * 1000 || t - ultimaVoce < 2500) return; if (parla(x.dice)) { detto[x.k] = ultimaVoce = t; } };
    while (!stop) {
      const t = performance.now(); if (t - tp > 5000 && !(ultimo && pronto && M.campo(ultimo.l) === null)) { tp = t; await pulisci(); }
      const q = await leggi(), asp = video.videoWidth / video.videoHeight, c = q ? M.corpo(q, asp) : null;
      if (!pronto) { /* prima di contare: corpo intero in campo e lato giusto */
        const manca = M.campo(q && q.l); let dice = manca; if (!manca) { const inq = c.fronte > .75 ? 'fronte' : c.fronte < .45 ? 'lato' : 'tre quarti'; if (e.vista === 'lato' && inq === 'fronte' && c.busto < 40) dice = 'Girati di lato'; else if (e.vista === 'fronte' && inq === 'lato' && c.busto < 40) dice = 'Mettiti di fronte'; }
        if (dice && q && ((!manca && chiesto >= 2) || t - da0 > 30000)) dice = null;   /* non insiste: stanza piccola o inquadratura diversa */
        if (dice) { bene = 0; scritta(dice, true); if (t - ultimaVoce > 4500) { parla(dice); ultimaVoce = t; if (!manca) chiesto++; } } else { if (!bene) bene = t; scritta('Fermo così…'); if (t - bene > 1000) { pronto = true; scritta('Comincia'); parla('Ci siamo, comincia', true); suona(880); ultimaVoce = t; } }
      } else {
        O.push(q); C.push(c); T.push(t); const fps = T.length > 3 ? (T.length - 1) / (T[T.length - 1] - T[0]) * 1000 : 8, d = { w: video.videoWidth, h: video.videoHeight, fps, o: O, C };
        /* errori di postura visibili adesso: si colorano subito, si dicono se durano piu' di un secondo */
        const inq = M.med(C.slice(-Math.round(fps * 3)).filter(Boolean).map(x => x.fronte)), nome = inq > .75 ? 'fronte' : inq < .45 ? 'lato' : 'tre quarti'; const ora = e.tipo !== 's' || !c || M.POSE[e.posa](c) || (typeof Riferimenti !== 'undefined' && Riferimenti[e.id]) ? M.istante(c, e.id, nome, typeof Riferimenti !== 'undefined' ? Riferimenti : null) : [];
        for (const k in dura) if (!ora.some(x => x.k === k)) delete dura[k]; for (const x of ora) dura[x.k] = dura[x.k] || t; const vecchio = ora.find(x => t - dura[x.k] > 1100); male = ora.filter(x => t - dura[x.k] > 350).map(x => x.ossa).join(''); if (vecchio) correggi(vecchio, t, 9); else if (e.tipo === 's' && !ora.length && $('avvisoVivo').className === 'male') { scritta('Bene, resta così'); if (t - ultimaVoce > 6000 && parla('Bene, resta così')) ultimaVoce = t; }
        if (O.length > 12 && t - ta > 300) { ta = t;
          if (e.tipo === 'rip') { const r = M.analizza(d, e.id), R = r.rip.filter(x => x.chiusa); if (R.length > fatte) { fatte = R.length; parti(fatte); suona(660); const err = M.giudica(C, R, fatte - 1, e.id, nome); buone = err.length ? 0 : buone + 1; const x = err[0];
                if (x && t - (detto[x.k] || -1e9) > 7000) { parla(fatte + '. ' + x.dice, true); detto[x.k] = ultimaVoce = t; } else parla(buone === 3 ? fatte + '. Ottimo così' : String(fatte), true); if (x) { scritta(x.dice, true); male = x.ossa; } else if (!vecchio) scritta(buone >= 3 ? 'Ottimo così' : ''); } }
          else { const s = Math.floor(e.tipo === 's' ? (M.analizza(d, e.id).secondi || 0) : (t - T[0]) / 1000); if (s > fatte) { fatte = s; parti(s); if (s % 10 === 0 && parla(s + ' secondi')) ultimaVoce = t; }
            if (e.tipo === 'flusso' && t - ultimaVoce > 9000) { const y = M.giudicaFlusso(C.slice(-Math.round(fps * 9)), fps, e.id)[0]; if (y) { male = ''; correggi(y, t, 20); } else scritta('Bene, continua'); } } }
      }
      await new Promise(r => setTimeout(r, Math.max(0, 1000 / 14 - (performance.now() - t)))); }
    lettura = O.length > 12 ? { w: video.videoWidth, h: video.videoHeight, fps: (T.length - 1) / (T[T.length - 1] - T[0]) * 1000, o: O } : null;
  } catch (err) { console.error(err); $('stato').textContent = 'Il lettore del corpo non si è avviato. Ricarica la pagina e riprova.'; }
  flusso.getTracks().forEach(t => t.stop()); try { blocco && blocco.release(); } catch (_) {} video.srcObject = null; male = ''; scritta(''); torna(); occupato(false); if (lettura) { $('stato').textContent = 'Serie finita.'; parla('Serie finita', true); risultati(true); } mostra(corr, true);
};

/* ---- risultati */
const ICO = { si: '<svg viewBox="0 0 20 20" class="si" aria-label="bene"><path d="M4 11l4 4 8-10" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>', no: '<svg viewBox="0 0 20 20" class="no" aria-label="da correggere"><path d="M10 3v9M10 16.2v.3" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>', boh: '<svg viewBox="0 0 20 20" aria-label="non misurato"><path d="M5 10h10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>' };
let pezzi = [];
function risultati(salva) {
  const d = lettura; d.C = d.C || M.preparati(d);
  if (corr === 'auto') pezzi = M.tratti(d).map(([da, a]) => { const R = M.riconosci(d.C.slice(da, a), Modelli, m => E.PER_ID[m.id].tipo !== 'flusso'); return { da, a, id: R[0].id, forse: R.slice(0, 4).map(r => r.id) }; }).reduce((o, p) => { const u = o[o.length - 1]; if (u && u.id === p.id && p.da - u.a < d.fps * 5) u.a = p.a; else o.push(p); return o; }, []);
  else pezzi = [{ da: 0, a: d.o.length, id: corr, forse: null }];
  dipingi(); $('esito').hidden = false; if (salva) { registra(); $('esito').scrollIntoView({ behavior: 'smooth' }); }
}
function dipingi() {
  const d = lettura; pezzi.forEach(p => { p.r = M.analizza(d, p.id, p.da, p.a); });
  $('esitoT').textContent = pezzi.length > 1 ? `Ho visto ${pezzi.length} serie` : 'Cosa ho visto'; $('esitoP').textContent = !pezzi.length ? 'Non ho trovato nessuna serie: controlla che si veda tutto il corpo.' : corr === 'auto' ? 'Controlla che gli esercizi siano giusti: se ne correggi uno, ricalcolo tutto.' : '';
  $('serie').innerHTML = pezzi.map((p, k) => {
    const r = p.r, e = E.PER_ID[p.id], max = Math.max(1, ...(r.rip || []).map(x => x.amp || 0));
    const menu = p.forse ? `<select data-k="${k}" aria-label="Esercizio della serie ${k + 1}"><optgroup label="Più probabili">${p.forse.map(i => `<option value="${i}"${i === p.id ? ' selected' : ''}>${esc(E.PER_ID[i].nome)}</option>`).join('')}</optgroup>${E.FAMIGLIE.map(f => `<optgroup label="${esc(f.nome)}">` + f.v.filter(v => !p.forse.includes(v.id)).map(v => `<option value="${v.id}"${v.id === p.id ? ' selected' : ''}>${esc(v.nome)}</option>`).join('') + '</optgroup>').join('')}</select>` : '';
    const num = e.tipo === 'flusso' ? `${r.secondi || 0}<small>secondi di movimento</small>` : e.tipo === 's' ? `${r.secondi || 0}<small>secondi tenuti</small>` : `${r.conta || 0}<small>${e.verso === 'alt' ? `tocchi in totale, ${r.latiConta ? r.latiConta.s + ' e ' + r.latiConta.d + ' per lato' : ''}` : r.conta === 1 ? 'ripetizione' : 'ripetizioni'}${r.ritmo ? `, una ogni ${String(r.ritmo).replace('.', ',')} s` : ''}</small>`;
    const barre = r.flusso ? fasi(r) : e.tipo === 'rip' && r.rip.length > 1 ? `<div class="barre" role="img" aria-label="Ampiezza di ogni ripetizione">${r.rip.map(x => `<div style="height:${Math.max(6, x.amp / max * 78)}%" title="ripetizione a ${x.t.toFixed(1)} s"><b>${Math.round(x.amp)}</b></div>`).join('')}</div><p class="nota">Ampiezza di ogni ripetizione, in gradi.${r.mezze ? ` ${r.mezze} ${r.mezze === 1 ? 'mezza ripetizione non contata' : 'mezze ripetizioni non contate'}.` : ''}</p>` : '';
    const ctrl = r.ctrl.length ? `<ul class="ctrl">${r.ctrl.map(c => c.saltato ? `<li class="nota">${ICO.boh}<span>${esc(c.nome)}: ${esc(c.saltato)}</span><span></span></li>` : `<li>${c.ok ? ICO.si : ICO.no}<span><b>${esc(c.testo[0].toUpperCase() + c.testo.slice(1))}</b><br><span class="nota">${esc(c.nome)}${c.su > 1 ? `: bene ${c.buone} volte su ${c.su}` : ''}</span></span><span class="v">${String(c.val).replace('.', ',')}${c.u}</span></li>`).join('')}</ul>` : '';
    return `<article class="serie"><div class="n">${num}</div><div><div class="testa"><h3>${esc(e.nome)}</h3>${menu}</div>${barre}${ctrl}${r.avvisi.map(a => `<p class="avviso">${esc(a)}</p>`).join('')}</div></article>`;
  }).join('');
}
function fasi(r) {
  const F = r.flusso.fasi || [], q = r.flusso; if (!F.length) return '<p class="nota">Nessuna delle posizioni di riferimento riconosciuta: prova di fronte e a corpo intero.</p>';
  return `<ol class="fasi">${F.map(f => `<li><span>${esc(f.nome)}</span><i style="width:${Math.min(100, f.s / Math.max(...F.map(x => x.s)) * 100)}%"></i><b>${f.s.toFixed(1).replace('.', ',')} s</b></li>`).join('')}</ol>` + (q.pesi ? `<p class="nota">Passaggi del peso da una gamba all'altra: ${q.pesi}.</p>` : '');
}
$('serie').onchange = e => { const k = +e.target.dataset.k; pezzi[k].id = e.target.value; dipingi(); registra(); };

/* ---- storico: nel database della pagina, con copia locale */
const CHIAVE = 'allenatore_serie_v1'; try { storia = JSON.parse(localStorage[CHIAVE] || '[]'); } catch (_) {}
const locale = () => { try { localStorage[CHIAVE] = JSON.stringify(storia.slice(-400)); } catch (_) {} };
async function registra() {
  for (const p of pezzi) { const r = p.r, val = r.tipo === 'rip' ? r.conta : r.secondi; if (!val) continue; p.key = p.key || 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const x = { id: p.key, es: p.id, val, u: r.tipo === 'rip' ? 'rip' : 's', quando: p.quando = p.quando || new Date().toISOString(), ritmo: r.ritmo || null, vista: r.inquadratura || null, ctrl: r.ctrl.filter(c => !c.saltato).map(c => ({ id: c.id, val: c.val, buone: c.buone, su: c.su })) };
    storia = storia.filter(y => y.id !== x.id).concat(x); if (db) try { await db.doc('serie/' + x.id).set(x); } catch (_) {} }
  locale(); elenco();
}
function elenco() {
  const S = storia.filter(s => E.PER_ID[s.es]).sort((a, b) => a.quando < b.quando ? 1 : -1).slice(0, 40); $('storia').hidden = !S.length;
  $('righe').innerHTML = S.map(s => `<div><span class="nota">${esc(new Date(s.quando).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</span><span>${esc(E.PER_ID[s.es].nome)}</span><b>${esc(String(s.val).replace('.', ','))} ${s.u === 's' ? 's' : 'rip.'}</b><button data-x="${esc(s.id)}" aria-label="Elimina questa serie">×</button></div>`).join('');
}
$('righe').onclick = async e => { const x = e.target.dataset.x; if (!x) return; storia = storia.filter(s => s.id !== x); locale(); elenco(); if (db) try { await db.doc('serie/' + x).delete(); } catch (_) {} };
(async () => { try { db = window.claude && claude.use ? await claude.use('db') : null; if (!db) return; const q = await db.collection('serie').get(); const m = new Map(storia.map(s => [s.id, s])); q.docs.forEach(d => { const x = d.data(); if (x && x.es) m.set(x.id, x); }); storia = [...m.values()]; locale(); elenco(); } catch (_) {} })();

let primo = 'squat'; try { if (E.PER_ID[localStorage.allenatore_es] || localStorage.allenatore_es === 'auto') primo = localStorage.allenatore_es; } catch (_) {}
mostra(primo, true); elenco(); requestAnimationFrame(disegna);
window.__prova = { film, M, E, stato: () => ({ modo, lettura, pezzi }) };
}
