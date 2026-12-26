/* app.js — pagina «Allenatore video»: legge il filmato o la fotocamera, disegna lo scheletro, mostra conteggio e correzioni, salva le serie. */
{
'use strict';
const $ = i => document.getElementById(i), E = Esercizi, M = Motore, FPS = 8, LATO = 768;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const OSSA = [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [27, 29], [28, 30]];
let video = $('video'), tela = $('tela'), g = tela.getContext('2d'), modo = 'esempio', lettura = null, esempi = null, stop = false, corr = 'squat', db = null, storia = [];

/* ---- catalogo e scelta */
$('scelta').innerHTML = '<option value="auto">Riconosci da solo (anche più esercizi di fila)</option>' + E.FAMIGLIE.map(f => `<optgroup label="${esc(f.nome)}">` + f.v.map(v => `<option value="${v.id}">${esc(v.nome)}</option>`).join('') + '</optgroup>').join('');
const listaFam = q => { $('fam').innerHTML = E.FAMIGLIE.map(f => { const V = q ? f.v.filter(v => (v.nome + ' ' + f.nome).toLowerCase().includes(q)) : f.v; return V.length ? `<details${q || f.v.some(v => v.id === corr) ? ' open' : ''}><summary>${esc(f.nome)}<small>${V.length}</small></summary>` + V.map(v => `<button data-id="${v.id}" aria-current="${v.id === corr}"><span>${esc(v.nome)}</span><span class="liv" role="img" aria-label="difficoltà ${v.liv} su 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= v.liv ? 'p' : ''}"></i>`).join('')}</span></button>`).join('') + '</details>' : ''; }).join('') || '<p>Nessun esercizio con questo nome.</p>'; };
listaFam(''); $('cercaEs').oninput = e => listaFam(e.target.value.trim().toLowerCase());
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
/* corpo colorato parte per parte: verde a posto, giallo quasi, rosso da correggere, grigio non visto. Il tratto cambia anche spessore, per chi distingue male i colori */
const COL = { ok: '#3ddc6e', quasi: '#ffd23c', male: '#ff4433', boh: '#c9c9c9' }, OSSA_DI = { bs: [[11, 13], [13, 15]], bd: [[12, 14], [14, 16]], gs: [[23, 25], [25, 27], [27, 31], [27, 29]], gd: [[24, 26], [26, 28], [28, 32], [28, 30]], t: [[11, 12], [11, 23], [12, 24], [23, 24]] };
let parti3 = null, giusto3 = false;
function scheletroParti(P, rett, sp) {
  const X = i => rett[0] + P[i][0] * rett[2], Y = i => rett[1] + P[i][1] * rett[3]; g.lineCap = g.lineJoin = 'round';
  for (const giro of [0, 1]) for (const p in OSSA_DI) { const st = parti3[p]; g.lineWidth = (st === 'male' ? 2.1 : st === 'boh' ? .8 : 1.5) * sp + (giro ? 0 : 4); g.strokeStyle = giro ? (giusto3 ? COL.ok : COL[st]) : 'rgba(0,0,0,.4)'; g.beginPath(); for (const [a, b] of OSSA_DI[p]) { g.moveTo(X(a), Y(a)); g.lineTo(X(b), Y(b)); } g.stroke(); }
  const t = Math.hypot((P[11][0] - P[23][0]) * rett[2], (P[11][1] - P[23][1]) * rett[3]); g.beginPath(); g.arc(X(0), Y(0), Math.max(t * .19, sp * 3), 0, 7); g.lineWidth = sp * 1.5; g.strokeStyle = giusto3 ? COL.ok : COL.boh; g.stroke();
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
  else if (modo === 'vivo' && ultimo && parti3) scheletroParti(ultimo.l, rettVideo(), sp);
  else if ((modo === 'legge' || modo === 'vivo') && ultimo) scheletro(ultimo.l, rettVideo(), modo === 'vivo' && !male ? (verdeOra ? COL.ok : '#7fd6ff') : '#ffd23c', sp, male);
}
function torna() { video.pause(); video.hidden = true; $('scena').className = ''; $('grande').hidden = true; modo = 'esempio'; }

/* ---- lettore del corpo */
let pose = null, uscita = null, ultimo = null, caricato = null; const nero = document.createElement('canvas'); nero.width = nero.height = 64; nero.getContext('2d').fillRect(0, 0, 64, 64);
const QUI = new URL('modello/', document.baseURI).href;
async function lettore(leggero, pesante) {
  if (!pose) {
    if (!caricato) caricato = new Promise((ok, no) => { const s = document.createElement('script'); s.src = QUI + 'pose.js'; s.onload = ok; s.onerror = () => no(new Error('modello')); document.head.append(s); });
    await caricato; pose = new Pose({ locateFile: f => QUI + (/\.(tflite|data|binarypb)$/.test(f) ? f.replace(/\.\w+$/, '') + '.bin' : f) }); pose.onResults(r => { uscita = r; });
  }
  pose.setOptions({ modelComplexity: pesante ? 2 : leggero ? 0 : 1, smoothLandmarks: !pesante, minDetectionConfidence: .5, minTrackingConfidence: .5 }); await pose.initialize();
}
/* un fotogramma nero fa dimenticare dov'era la persona: senza, il lettore puo' restare agganciato al punto sbagliato */
async function pulisci() { for (let i = 0; i < 10; i++) { uscita = null; await pose.send({ image: nero }); if (!(uscita && uscita.poseLandmarks)) return; } }
const quadro = document.createElement('canvas');
/* il lettore e' addestrato su persone in piedi: se non trova nessuno (verticale, corvo, corpo a terra) gli si gira l'immagine, e poi si rigirano i punti */
let girata = 0;
async function leggi() {
  const w = video.videoWidth, h = video.videoHeight, k = Math.min(1, LATO / Math.max(w, h)), a = Math.round(w * k), b = Math.round(h * k), st = girata % 2, x = quadro.getContext('2d'); quadro.width = st ? b : a; quadro.height = st ? a : b;
  if (girata) { x.translate(quadro.width / 2, quadro.height / 2); x.rotate(girata * Math.PI / 2); x.drawImage(video, -a / 2, -b / 2, a, b); x.setTransform(1, 0, 0, 1, 0, 0); } else x.drawImage(video, 0, 0, a, b);
  ultimo = await punti(quadro, girata); return ultimo;
}
async function punti(img, girata) {
  uscita = null; await pose.send({ image: img }); const G = [(u, v) => [u, v], (u, v) => [v, 1 - u], (u, v) => [1 - u, 1 - v], (u, v) => [1 - v, u]][girata], GW = [(u, v) => [u, v], (u, v) => [v, -u], (u, v) => [-u, -v], (u, v) => [-v, u]][girata];
  const r = uscita && uscita.poseLandmarks ? { l: uscita.poseLandmarks.map(q => [...G(q.x, q.y), q.z, q.visibility]), w: uscita.poseWorldLandmarks.map(q => [...GW(q.x, q.y), q.z]) } : null; return r;
}
/* il massimo si rilegge con il lettore pesante, sulle immagini tenute in memoria: cosi' non rallenta la ripresa e non bisogna restare in posizione */
async function ricontrolla(F, m, asp) { const V = []; if (!F.length) return V; try { await lettore(false, true); for (const f of F) { await pulisci(); let r = null; for (let i = 0; i < 3; i++) r = await punti(f.img, f.girata); V.push(Misuratore.ferma(r, m, asp, null)); } } catch (e) { console.warn(e); } try { await lettore(false); } catch (_) {} return V; }
const DIRLO = { vedo: 'Non ti vedo tutto', fianco: 'Girati di fianco al telefono', fronte: 'Mettiti di fronte al telefono', coperto: 'Una parte del corpo è nascosta', incerto: 'Lettura incerta: più luce o vestiti aderenti', salto: '' };
const vai = t => new Promise(ok => { const fine = () => { clearTimeout(z); video.removeEventListener('seeked', fine); ok(); }, z = setTimeout(fine, 3000); video.addEventListener('seeked', fine); video.currentTime = t; });
const occupato = si => { tasti(); document.body.classList.toggle('vivo', si && modo === 'vivo'); $('carica').disabled = $('cam').disabled = $('registra').disabled = si; $('ferma').hidden = !si; $('fila2').hidden = modo === 'legge' && si; $('avanza').hidden = !si || modo === 'vivo'; };
const durata = s => s < 90 ? Math.max(5, Math.round(s / 5) * 5) + ' secondi' : Math.round(s / 60) + ' minuti';
$('carica').onclick = () => $('file').click(); $('registra').onclick = () => $('file2').click(); $('file2').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) film(URL.createObjectURL(f)); };
const dimmi = (t, brutto) => { $('cartello').hidden = !t; $('cartello').textContent = t || ''; $('cartello').className = brutto ? 'brutto' : ''; };
try { const q = +localStorage.allenatore_chiede || 0; if (Date.now() - q < 180000) { dimmi('La pagina si è ricaricata per attivare la fotocamera. Tocca di nuovo «Correggimi dal vivo».'); } delete localStorage.allenatore_chiede; } catch (_) {} $('ferma').onclick = () => { stop = true; };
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
const tasti = () => { $('voce').textContent = modo === 'vivo' ? (voce ? 'Voce sì' : 'Voce no') : voce ? 'Voce accesa' : 'Voce spenta'; $('voce').setAttribute('aria-pressed', voce); $('gira').textContent = davanti ? (modo === 'vivo' ? 'Dietro' : 'Usa la fotocamera dietro') : (modo === 'vivo' ? 'Davanti' : 'Usa la fotocamera davanti'); $('gira').setAttribute('aria-label', davanti ? 'Usa la fotocamera dietro' : 'Usa la fotocamera davanti'); $('file2').setAttribute('capture', davanti ? 'user' : 'environment'); }; tasti();
$('voce').onclick = () => { voce = !voce; try { localStorage.allenatore_voce = voce ? '1' : '0'; if (!voce) speechSynthesis.cancel(); } catch (_) {} tasti(); if (voce) parla('Voce accesa', true); };
/* ---- fotocamera. `facingMode` semplice e' solo una preferenza: alcuni telefoni danno quella dietro. Qui si chiede davvero il lato voluto,
   si controlla che cosa e' arrivato, si riprova se la fotocamera e' ancora occupata e si scartano quelle che non mandano immagini. */
let flusso = null, cambio = false, vera = null; const aspetta = ms => new Promise(r => setTimeout(r, ms));
const chiudi = () => { try { flusso && flusso.getTracks().forEach(t => { t.onended = null; t.stop(); }); } catch (_) {} flusso = null; video.srcObject = null; };
const DAVANTI = /front|anterior|user|selfie|facetime/i, DIETRO = /back|rear|posterior|environment|dietro/i;
const latoDi = s => { const t = s.getVideoTracks()[0], f = (t.getSettings ? t.getSettings().facingMode : '') || ''; return f === 'user' || (!f && DAVANTI.test(t.label)) ? 'user' : f === 'environment' || (!f && DIETRO.test(t.label)) ? 'environment' : null; };
async function chiedi(v) { for (let i = 0; ; i++) { try { return await navigator.mediaDevices.getUserMedia({ video: v, audio: false }); } catch (e) { if (i < 2 && /NotReadable|Abort|TrackStart/.test(e.name)) { await aspetta(500); continue; } throw e; } } }
/* true se entro 4 secondi arriva un'immagine non tutta nera */
async function siVede() { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d', { willReadFrequently: true }), t0 = performance.now();
  while (performance.now() - t0 < 4000) { if (video.videoWidth && video.readyState >= 2) { x.drawImage(video, 0, 0, 16, 16); const d = x.getImageData(0, 0, 16, 16).data; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 24) return true; } await aspetta(150); } return false; }
async function apri() {
  const voglio = davanti ? 'user' : 'environment', L = { width: { ideal: 960 } }, provati = new Set(); let errore = null, ripiego = null, nera = false; chiudi();
  const prova = async v => { let s; try { s = await chiedi(v); } catch (e) { errore = e; return false; } const t = s.getVideoTracks()[0], id = (t.getSettings && t.getSettings().deviceId) || t.label; provati.add(id);
    flusso = s; video.hidden = false; video.srcObject = s; try { await video.play(); } catch (_) {} const lato = latoDi(s), ok = await siVede(); if (ok && (!lato || lato === voglio)) return true;
    if (!ok && lato === voglio) nera = true; if (!ripiego || (ok && !ripiego.ok)) ripiego = { id, ok }; chiudi(); await aspetta(300); return false; };
  const fatto = () => { vera = latoDi(flusso) || voglio; };
  if (await prova({ ...L, facingMode: { exact: voglio } })) return fatto(); if (errore && errore.name === 'NotAllowedError') throw errore;
  if (await prova({ facingMode: voglio })) return fatto(); if (errore && errore.name === 'NotAllowedError') throw errore;
  let D = []; try { D = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput' && d.deviceId && !provati.has(d.deviceId)); } catch (_) {}
  const si = davanti ? DAVANTI : DIETRO; D.sort((p, q) => si.test(q.label) - si.test(p.label)); for (const d of D.slice(0, 4)) if (await prova({ deviceId: { exact: d.deviceId } })) return fatto();
  /* niente di quello che volevi: meglio l'altra fotocamera, detto chiaramente, che niente */
  if (ripiego) { flusso = await chiedi(ripiego.id ? { deviceId: { ideal: ripiego.id } } : true); video.hidden = false; video.srcObject = flusso; try { await video.play(); } catch (_) {} vera = latoDi(flusso) || voglio;
    dimmi(!ripiego.ok ? 'La fotocamera è accesa ma l\'immagine è nera: controlla che non sia coperta o prova l\'altra.' : nera ? `La fotocamera ${davanti ? 'davanti' : 'dietro'} si accende ma l'immagine è nera: uso l'altra. Controlla che non sia coperta.` : `Il telefono non mi dà la fotocamera ${davanti ? 'davanti' : 'dietro'}: uso l'altra.`, true); const c = $('cartello').textContent; setTimeout(() => { if (modo === 'vivo' && $('cartello').textContent === c) dimmi(''); }, 9000); if (ripiego.ok && vera !== voglio) { davanti = vera === 'user'; tasti(); } return; }
  throw errore || { name: 'NotFoundError' };
}
const inScena = () => { $('scena').className = 'film' + (vera === 'user' ? ' specchio' : ''); if (flusso) flusso.getVideoTracks()[0].onended = () => { if (cambio) return; stop = true; dimmi('La fotocamera si è spenta: forse la sta usando un\'altra app. Riprova.', true); }; };
const perche = e => { const n = (e && e.name) || 'errore', pol = document.permissionsPolicy || document.featurePolicy, chiusa = pol && pol.allowsFeature && !pol.allowsFeature('camera');
  return (/NotFound|Overconstrained/.test(n) ? 'Non trovo questa fotocamera sul dispositivo.' : /NotReadable|Abort|TrackStart/.test(n) ? 'La fotocamera è occupata da un\'altra app: chiudila e riprova.' : chiusa ? 'Qui la fotocamera non viene concessa alla pagina. Se sei nell\'app di Claude, apri il link in Chrome. Se sei già in Chrome, tocca di nuovo «Correggimi dal vivo» e poi «Consenti».' : 'Chrome ha bloccato la fotocamera. Tocca l\'icona a sinistra dell\'indirizzo, poi Autorizzazioni, Fotocamera, Consenti. Poi ricarica e riprova.') + ' Intanto puoi usare «Registra adesso». [' + n + ', ' + (davanti ? 'davanti' : 'dietro') + (chiusa ? ', non concessa' : '') + ']'; };
$('gira').onclick = async () => { if (cambio) return; davanti = !davanti; const salva = () => { try { localStorage.allenatore_cam = davanti ? '1' : '0'; } catch (_) {} tasti(); }; salva(); if (modo !== 'vivo') return;
  cambio = true; $('gira').disabled = true; dimmi(''); scritta('Cambio fotocamera…');
  try { await apri(); }
  catch (e) { const p = perche(e); davanti = !davanti; salva(); try { await apri(); dimmi(p + ' Sono tornato all\'altra.', true); } catch (_) { dimmi(p, true); stop = true; } }
  if (stop) chiudi(); else { inScena(); ultimo = null; try { await pulisci(); } catch (_) {} } scritta(''); cambio = false; $('gira').disabled = false; };
/* prova = { es, annuncio, max, attesa }: chiamata dal test iniziale; allora non salva da sola e restituisce la misura */
$('cam').onclick = () => dalVivo();
let verdeOra = false;
async function accendi(annuncio) {
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (_) {} if (voce) parla(annuncio, true);
  try { localStorage.allenatore_chiede = Date.now(); } catch (_) {} dimmi('Sto chiedendo la fotocamera: se compare una richiesta, tocca «Consenti».');
  $('cam').disabled = true; try { if (!navigator.mediaDevices) throw { name: 'SenzaAccesso' }; const c = $('cartello').textContent; await apri(); try { delete localStorage.allenatore_chiede; } catch (_) {} if ($('cartello').textContent === c) dimmi(''); return true; }
  catch (e) { chiudi(); video.hidden = true; $('cam').disabled = false; dimmi(perche(e), true); return false; }
}
async function dalVivo() {
  if (corr === 'auto') { dimmi('Per la correzione dal vivo scegli prima un esercizio dal menu qui sopra.', true); $('scelta').focus(); return null; }
  if (!await accendi('Preparo la fotocamera')) return null;
  let blocco = null; try { blocco = await navigator.wakeLock.request('screen'); } catch (_) {}
  stop = false; modo = 'vivo'; ultimo = null; lettura = null; male = ''; $('esito').hidden = true; $('etich').textContent = ''; occupato(true); $('stato').textContent = 'Preparo il lettore, la prima volta scarica circa 9 MB…';
  try {
    video.hidden = false; inScena(); girata = 0; parti3 = null; verdeOra = false; await lettore(true); await pulisci();
    const e = E.PER_ID[corr], O = [], C = [], T = []; let fatte = 0, tp = performance.now(), ta = 0, pronto = false, bene = 0, detto = {}, ultimaVoce = 0, dura = {}, chiesto = 0, avanti = 0, da0 = performance.now(), buone = 0; $('grande').hidden = false; $('grande').textContent = '0';
    $('stato').textContent = 'Appoggia il telefono fermo, all\'altezza del bacino, e allontanati di circa 3 metri.'; const parti = t => { $('grande').textContent = t; };
    /* dice una correzione: non ripete la stessa prima di `ogni` secondi */
    const correggi = (x, t, ogni) => { scritta(x.dice, true); if (t - (detto[x.k] || -1e9) < ogni * 1000 || t - ultimaVoce < 2500) return; if (parla(x.dice)) { detto[x.k] = ultimaVoce = t; } };
    while (!stop) {
      if (cambio || !video.videoWidth) { await aspetta(100); continue; }   /* sta cambiando fotocamera */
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
        verdeOra = !!c && !ora.length && (e.tipo !== 's' || M.POSE[e.posa](c)); for (const k in dura) if (!ora.some(x => x.k === k)) delete dura[k]; for (const x of ora) dura[x.k] = dura[x.k] || t; const vecchio = ora.find(x => t - dura[x.k] > 1100); male = ora.filter(x => t - dura[x.k] > 350).map(x => x.ossa).join(''); if (vecchio) correggi(vecchio, t, 9); else if (e.tipo === 's' && !ora.length && $('avvisoVivo').className === 'male') { scritta('Bene, resta così'); if (t - ultimaVoce > 6000 && parla('Bene, resta così')) ultimaVoce = t; }
        if (O.length > 12 && t - ta > 300) { ta = t;
          if (e.tipo === 'rip') { const r = M.analizza(d, e.id), R = r.rip.filter(x => x.chiusa); if (R.length > fatte) { fatte = R.length; avanti = t; parti(fatte); suona(660); const err = M.giudica(C, R, fatte - 1, e.id, nome); buone = err.length ? 0 : buone + 1; const x = err[0];
                if (x && t - (detto[x.k] || -1e9) > 7000) { parla(fatte + '. ' + x.dice, true); detto[x.k] = ultimaVoce = t; } else parla(buone === 3 ? fatte + '. Ottimo così' : String(fatte), true); if (x) { scritta(x.dice, true); male = x.ossa; } else if (!vecchio) scritta(buone >= 3 ? 'Ottimo così' : ''); } }
          else { const s = Math.floor(e.tipo === 's' ? (M.analizza(d, e.id).secondi || 0) : (t - T[0]) / 1000); if (s > fatte) { fatte = s; avanti = t; parti(s); if (s % 10 === 0 && parla(s + ' secondi')) ultimaVoce = t; }
            if (e.tipo === 'flusso' && t - ultimaVoce > 9000) { const y = M.giudicaFlusso(C.slice(-Math.round(fps * 9)), fps, e.id)[0]; if (y) { male = ''; correggi(y, t, 20); } else scritta('Bene, continua'); } } }
      }
      await new Promise(r => setTimeout(r, Math.max(0, 1000 / 14 - (performance.now() - t)))); }
    lettura = O.length > 12 ? { w: video.videoWidth, h: video.videoHeight, fps: (T.length - 1) / (T[T.length - 1] - T[0]) * 1000, o: O } : null;
  } catch (err) { console.error(err); $('stato').textContent = 'Il lettore del corpo non si è avviato. Ricarica la pagina e riprova.'; }
  while (cambio) await aspetta(100); chiudi(); try { blocco && blocco.release(); } catch (_) {} male = ''; scritta(''); torna(); occupato(false);
  if (lettura) { $('stato').textContent = 'Serie finita.'; parla('Serie finita', true); risultati(true); } mostra(corr, true); return null;
}

/* ---- dal vivo seguendo l'omino (test iniziale e percorsi). Non si ferma mai da sola: finisce quando tocchi «Finito».
   P = { nome, M: modello di segui.js, es, tempo, vista, soglia, u, misura, giriOmino(), stato(st) } */
async function seguiVivo(P) {
  if (P.es) mostra(P.es); if (!await accendi(P.nome + '. Preparo la fotocamera')) return null; let blocco = null; try { blocco = await navigator.wakeLock.request('screen'); } catch (_) {}
  stop = false; modo = 'vivo'; ultimo = null; lettura = null; male = ''; girata = 0; parti3 = null; giusto3 = false; $('esito').hidden = true; $('etich').textContent = ''; document.body.classList.add('guida'); occupato(true); $('ferma').textContent = 'Finito'; $('stato').textContent = ''; const S = Segui.sessione(P.M), out = { conta: 0, secondi: 0, consigli: {}, misura: null, durata: 0, tentativi: 0 };
  const num = n => { $('grande').hidden = false; $('grande').innerHTML = n + `<small>${P.u}${P.soglia ? ', traguardo ' + P.soglia : ''}${P.record ? ', record ' + P.record : ''}</small>`; }; num(0);
  /* prove d'angolo: conta il massimo tenuto, finche' non si tocca Finito */
  const mis = P.misura ? { S: null, F: [], tUlt: 0, asp: 1 } : null, gradi = (o, x) => { $('grande').hidden = false; $('grande').innerHTML = (o === null ? '–' : Math.round(o) + '°') + `<small>il tuo massimo${x === null ? '' : ', adesso ' + Math.round(x) + '°'}${P.record ? ', record ' + P.record + '°' : ''}</small>`; }; if (mis) gradi(null, null); let superato = false;
  let agg = 0; const piu = () => { if (P.M.tenuta) { S.forza(); parla('Va bene, conto da adesso', true); } else { agg++; suona(660); } }; $('forza').onclick = piu; $('forza').textContent = P.M.tenuta ? 'Conta comunque' : 'Aggiungi 1'; $('forza').hidden = !!P.misura;
  try {
    video.hidden = false; inScena(); scritta('Preparo il lettore, la prima volta ci mette un po\''); await lettore(false); await pulisci(); let pieno = true, lat = [];
    const O = [], T = [], OT = []; let t0 = performance.now(), visto = 0, cieco = 0, ultimaVoce = 0, detto = {}, da = null, k0 = null, conta = 0, sec = 0, arrivato = false, benvenuto = false, primo = 0, ultimoGiro = 0, simile = 0, tEng = 0, r = null, inquadra = 0, benePrima = 0, tp = t0;
    const di = (x, t, k, ogni) => { if (t - (detto[k] || -1e9) < ogni * 1000 || t - ultimaVoce < 2600) return; if (parla(x)) detto[k] = ultimaVoce = t; };
    while (!stop) {
      if (cambio || !video.videoWidth) { await aspetta(100); continue; } const t = performance.now(), q = await leggi(), d = performance.now() - t;
      if (pieno && lat.push(d) === 14) { lat.sort((a, b) => a - b); if (lat[7] > 150) { pieno = false; await lettore(true); await pulisci(); } }   /* telefono lento: modello leggero */
      const vis = q ? [11, 12, 23, 24, 25, 26].reduce((s, i) => s + q.l[i][3], 0) / 6 : 0; if (vis > .55) { cieco = 0; visto = t; } else if (!cieco) cieco = t;
      if (cieco && t - cieco > 1600) { cieco = t; girata = [0, 2, 1, 3][([0, 2, 1, 3].indexOf(girata) + 1) % 4]; await pulisci(); }
      const st = S.dai(vis > .3 ? q : null, t); parti3 = st.parti; giusto3 = st.giusto; O.push(q); T.push(t); if (P.oscilla && st.fase === 'tiene' && vis > .55 && girata === 0) OT.push(q); if (st.scarto !== null && st.scarto < 1.3) { simile = O.length; if (!primo) primo = t; }
      /* quanto: secondi tenuti, secondi in movimento o ripetizioni */
      if (st.evento === 'giro') ultimoGiro = t; let n;
      if (P.M.tenuta) { sec = st.secondi; n = Math.floor(st.fase === 'tiene' ? st.ora || 0 : sec); }
      else { if (P.M.invisibile) conta = P.giriOmino(); else if (P.es && t - tEng > 300 && O.length > 12) { tEng = t; const fps = (T.length - 1) / (T[T.length - 1] - T[0]) * 1000; r = M.analizza({ w: video.videoWidth, h: video.videoHeight, fps, o: O }, P.es); conta = r.rip.filter(x => x.chiusa).length; } else if (!P.es) conta = st.conta;
        if (conta > (k0 || 0)) ultimoGiro = t; n = conta + agg; if (P.tempo) { sec = primo && ultimoGiro ? (Math.min(t, ultimoGiro + P.M.durata * 1000 / (P.M.simmetrico ? 2 : 1)) - primo) / 1000 : 0; n = Math.floor(sec); } }
      if (mis) { /* tutta la guida qui e' una sola: che cosa impedisce di misurare, e il nuovo massimo */
        if (!mis.S) { mis.asp = video.videoWidth / video.videoHeight; mis.S = Misuratore.sessione(P.misura, null, mis.asp, null); } const m = mis.S.dai(vis > .3 ? q : null, t); if (m.valida) mis.visto = t; gradi(m.massimo, m.valida ? m.angolo : null); parti3 = null; giusto3 = false; verdeOra = m.valida; sec = Math.floor((t - t0) / 1000);
        if (m.nuovo) { const c = document.createElement('canvas'); c.width = quadro.width; c.height = quadro.height; c.getContext('2d').drawImage(quadro, 0, 0); mis.F.push({ img: c, girata }); if (mis.F.length > 3) mis.F.shift(); suona(990); if (P.record && (P.misura.piu !== false ? m.massimo > P.record : m.massimo < P.record) && !superato) { superato = true; parla('Nuovo record', true); } }
        if (m.massimo !== null && t - mis.tUlt > 2500 && Math.abs(m.massimo - (mis.detto === undefined ? -99 : mis.detto)) >= 2) { mis.tUlt = ultimaVoce = t; mis.detto = m.massimo; parla(`${Math.round(m.massimo)} gradi`, true); }
        const no = !m.valida && (!mis.visto || t - mis.visto > 700) && DIRLO[m.perche], fuori = m.perche === 'vedo' && M.campo(q && q.l), msg = no ? fuori || no : m.valida ? 'Ti misuro. Riprova quanto vuoi' : ''; if (msg) { if (msg !== $('avvisoVivo').textContent) scritta(msg, !!no); $('avvisoVivo').classList.toggle('bene', m.valida); if (no) { if (!da || da.k !== m.perche) da = { k: m.perche, t }; if (t - da.t > 1500) di(msg, t, 'mis' + m.perche, 9); } else da = null; }
        P.stato && P.stato(st); await new Promise(z => setTimeout(z, Math.max(0, 1000 / 15 - (performance.now() - t)))); continue; }
      if (n !== k0) { num(n); if (P.tempo) { if (P.record && n > P.record && !superato && P.record >= 5) { superato = true; suona(990); if (parla('Nuovo record', true)) ultimaVoce = t; } if (n && n % 10 === 0 && n > (k0 || 0)) { if (parla(n + ' secondi', true)) ultimaVoce = t; } } else if (n > (k0 || 0)) { suona(660); const rec = P.record && n > P.record && !superato; if (rec) superato = true; if (parla(rec ? n + ', nuovo record' : String(n), true)) ultimaVoce = t; } k0 = n; }
      if (P.soglia && !arrivato && n >= P.soglia) { arrivato = true; suona(990); parla(P.fissa ? 'Fatto. Quando vuoi, tocca finito.' : 'Traguardo raggiunto. Continua finché la forma tiene, poi tocca finito.', true); ultimaVoce = t; }
      /* che cosa dire adesso: sempre qualcosa quando non va, mai uno stop */
      const fuori = M.campo(q && q.l), pr = t - t0; let msg = '', brutto = false;
      if (!q || vis < .3) { msg = st.fase === 'tiene' ? 'Ti vedo male, ma continuo a contare' : 'Non ti vedo: ' + P.inquadra; if (t - (visto || t0) > 3000) di(msg, t, 'vedo', 14); }
      else if (st.evento === 'parti') { msg = st.tua ? 'Conto da adesso' : 'Ci sei, conto'; out.tentativi++; parla(msg, true); suona(880); ultimaVoce = t; }
      else if (st.evento === 'lasciata') { msg = 'Posizione lasciata a ' + Math.floor(st.ultima) + ' secondi'; parla(msg + '. Se vuoi riprova, altrimenti tocca finito.', true); ultimaVoce = t; }
      else if (st.evento === 'corta' && !P.es) { msg = 'Movimento corto: non l\'ho contato'; di(msg, t, 'corta', 6); }
      else if (fuori && pr < 25000 && !(st.fase === 'tiene') && !conta) { msg = fuori; brutto = true; di(fuori, t, 'campo', 6); }
      else if (st.consiglio && (st.scarto < 1.7 || P.M.tenuta)) { if (!da || da.k !== st.consiglio.k) da = { k: st.consiglio.k, t }; if (t - da.t > 900) { msg = st.consiglio.dice; brutto = true; out.consigli[msg] = (out.consigli[msg] || 0) + 1; if (t - da.t > 1300) di(msg, t, da.k, 9); } }
      else { da = null; if (st.giusto) { msg = 'Così va bene'; if (!benePrima) benePrima = t; if (t - benePrima > 1500) di('Così va bene', t, 'bene', 20); } else if (st.fase === 'cerca' && P.M.tenuta) { msg = 'Mettiti come l\'omino'; if (pr > 6000) di(msg, t, 'come', 15); } }
      if (!st.giusto) benePrima = 0; if (msg || !da) { if (msg !== $('avvisoVivo').textContent) scritta(msg, brutto); $('avvisoVivo').classList.toggle('bene', st.giusto && !brutto); }
      P.stato && P.stato(st); await new Promise(z => setTimeout(z, Math.max(0, 1000 / 15 - (performance.now() - t))));
    }
    /* la coda in cui vai al telefono non conta */
    const fps = T.length > 3 ? (T.length - 1) / (T[T.length - 1] - T[0]) * 1000 : 8, o = O.slice(0, Math.max(simile + Math.round(fps), 1)); out.durata = Math.round((performance.now() - t0) / 1000); out.vista = null; out.ctrl = [];
    if (mis && mis.S) { const f = mis.S.fine(); if (f.massimo !== null) { scritta('Ricontrollo il tuo massimo'); $('ferma').hidden = true; parla('Ricontrollo il tuo massimo', true); } out.angolo = Misuratore.giudica(f.massimo, f.massimo === null ? [] : await ricontrolla(mis.F, P.misura, mis.asp)); out.letture = [f.buone, f.tutte]; $('ferma').hidden = false; }
    if (P.oscilla && P.M.tenuta) out.oscilla = Misuratore.oscillazione(OT, video.videoWidth / video.videoHeight);
    if (P.es && o.length > 12) try { const e = E.PER_ID[P.es], y = M.analizza({ w: video.videoWidth, h: video.videoHeight, fps, o }, P.es); out.vista = y.inquadratura || null; out.ctrl = (y.ctrl || []).filter(x => !x.saltato); out.ritmo = y.ritmo || null; if (e.tipo === 'rip' && !P.M.tenuta && !P.M.invisibile) conta = y.conta || 0; } catch (_) {}
    out.conta = conta + agg; out.secondi = Math.floor(sec);  out.fps = +fps.toFixed(1); out.leggero = !pieno;
  } catch (err) { console.error(err); $('stato').textContent = 'Il lettore del corpo non si è avviato. Ricarica la pagina e riprova, oppure falla senza fotocamera.'; out.rotto = true; }
  while (cambio) await aspetta(100); chiudi(); try { blocco && blocco.release(); } catch (_) {} parti3 = null; girata = 0; $('forza').hidden = true; $('ferma').textContent = 'Finito'; $('avvisoVivo').classList.remove('bene'); document.body.classList.remove('guida'); scritta(''); torna(); occupato(false); return out.rotto ? null : out;
}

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
    return `<article class="serie"><div class="n">${num}</div><div><div class="testa"><h3>${esc(e.nome)}</h3>${menu}</div>${barre}${ctrl}${(r.conta || r.secondi) ? `<div class="sforzo" data-k="${k}"><span>Quanto è stata dura? 10 = non ne avevi più.</span>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button data-n="${n}" aria-pressed="${p.sforzo === n}">${n}</button>`).join('')}</div>` : ''}${r.avvisi.map(a => `<p class="avviso">${esc(a)}</p>`).join('')}</div></article>`;
  }).join('');
}
function fasi(r) {
  const F = r.flusso.fasi || [], q = r.flusso; if (!F.length) return '<p class="nota">Nessuna delle posizioni di riferimento riconosciuta: prova di fronte e a corpo intero.</p>';
  return `<ol class="fasi">${F.map(f => `<li><span>${esc(f.nome)}</span><i style="width:${Math.min(100, f.s / Math.max(...F.map(x => x.s)) * 100)}%"></i><b>${f.s.toFixed(1).replace('.', ',')} s</b></li>`).join('')}</ol>` + (q.pesi ? `<p class="nota">Passaggi del peso da una gamba all'altra: ${q.pesi}.</p>` : '');
}
$('serie').addEventListener('click', e => { const b = e.target.closest('.sforzo button'); if (!b) return; const p = pezzi[+b.parentNode.dataset.k]; p.sforzo = +b.dataset.n; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); registra(); });
$('serie').onchange = e => { const k = +e.target.dataset.k; pezzi[k].id = e.target.value; dipingi(); registra(); };

/* ---- storico: nel database della pagina, con copia locale */
const CHIAVE = 'allenatore_serie_v1'; try { storia = JSON.parse(localStorage[CHIAVE] || '[]'); } catch (_) {}
const locale = () => { try { localStorage[CHIAVE] = JSON.stringify(storia.slice(-400)); } catch (_) {} };
async function registra() {
  for (const p of pezzi) { const r = p.r, val = r.tipo === 'rip' ? r.conta : r.secondi; if (!val) continue; p.key = p.key || 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const x = { id: p.key, es: p.id, val, u: r.tipo === 'rip' ? 'rip' : 's', quando: p.quando = p.quando || new Date().toISOString(), ritmo: r.ritmo || null, sforzo: p.sforzo || null, durata: Math.round((p.a - p.da) / lettura.fps), vista: r.inquadratura || null, ctrl: r.ctrl.filter(c => !c.saltato).map(c => ({ id: c.id, val: c.val, buone: c.buone, su: c.su })) };
    storia = storia.filter(y => y.id !== x.id).concat(x); if (db) try { await db.doc('serie/' + x.id).set(x); } catch (_) {} }
  locale(); elenco(); condizione();
}
function elenco() {
  const S = storia.filter(s => E.PER_ID[s.es]).sort((a, b) => a.quando < b.quando ? 1 : -1).slice(0, 40); $('storia').hidden = !S.length;
  $('righe').innerHTML = S.map(s => `<div><span class="nota">${esc(new Date(s.quando).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</span><span>${esc(E.PER_ID[s.es].nome)}</span><b>${esc(String(s.val).replace('.', ','))} ${s.u === 's' ? 's' : 'rip.'}</b><button data-x="${esc(s.id)}" aria-label="Elimina questa serie">×</button></div>`).join('');
}
$('righe').onclick = async e => { const x = e.target.dataset.x; if (!x) return; storia = storia.filter(s => s.id !== x); locale(); elenco(); condizione(); if (db) try { await db.doc('serie/' + x).delete(); } catch (_) {} };
/* ---- condizione muscolare */
const RAMPA = ['#cce3fd', '#84b9f3', '#338ced', '#1b64be', '#0e3d7e'], DIV = ['#c4570b', '#eda566', '#e0dcd5', '#84b9f3', '#1b64be'], NEUTRO = '#b5aca0';
let helio = [], vistaM = 'sett', scelto = null, corpo3 = null, ris = null, peso = null; const CH = 'allenatore_helio_v1'; try { helio = JSON.parse(localStorage[CH] || '[]'); peso = +localStorage.allenatore_peso || null; } catch (_) {} if (peso) $('peso').value = peso;
const virg = x => String(x).replace('.', ','), data = t => new Date(t).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
const VISTE = {
  sett: { c: m => m.sett <= 0 ? NEUTRO : RAMPA[m.sett < 1 ? 0 : m.sett < 4 ? 1 : m.sett <= 7 ? 2 : m.sett <= 14 ? 3 : 4], l: m => Math.min(100, m.sett / 12 * 100), t: m => virg(m.sett), p: 'Quante serie dure equivalenti ha fatto ogni gruppo negli ultimi 7 giorni. Un esercizio che lo riguarda in pieno vale 1, uno in cui aiuta vale mezza. Più scuro, più lavoro; grigio, fermo.' },
  fresco: { c: m => RAMPA[m.fresco >= 90 ? 0 : m.fresco >= 70 ? 1 : m.fresco >= 50 ? 2 : m.fresco >= 30 ? 3 : 4], l: m => m.fresco, t: m => m.fresco + '%', p: 'Quanto ogni gruppo dovrebbe aver recuperato. Più scuro, più è ancora affaticato. È un calcolo sul tempo passato: se un muscolo ti fa male, conta quello che senti.' },
  trend: { c: m => m.trend === null ? NEUTRO : DIV[m.trend <= -20 ? 0 : m.trend < 0 ? 1 : m.trend === 0 ? 2 : m.trend < 25 ? 3 : 4], l: m => m.trend === null ? 0 : Math.min(100, Math.abs(m.trend)), t: m => m.trend === null ? 'pochi dati' : m.trend === 0 ? 'pari' : (m.trend > 0 ? '+' : '−') + Math.abs(m.trend) + '%', p: 'Il meglio delle ultime 3 settimane contro quello dei 2 mesi prima, negli stessi esercizi. Blu in crescita, arancio in calo. Le differenze sotto l\'8% valgono come pari.' } };
function condizione() {
  ris = Condizione.calcola({ serie: storia, helio, peso }); const M = ris.muscoli, v = VISTE[vistaM], g = ris.generale; if (v) $('condP').textContent = ris.nSerie ? v.p : 'Qui vedrai quali muscoli hai allenato, quanto sono recuperati e se la forza cresce. Fai una serie, oppure aggiungila a mano qui sotto.';
  const O = MobiP.mia(vistaM) ? [] : Object.keys(M).sort((a, b) => vistaM === 'fresco' ? M[a].fresco - M[b].fresco : vistaM === 'trend' ? (M[b].trend ?? -999) - (M[a].trend ?? -999) : M[b].sett - M[a].sett);
  if (!v) MobiP.disegna(vistaM, scelto); else { MobiP.chiudi(); if (corpo3) { corpo3.ferma(); corpo3.segna(null); } $('gruppi').innerHTML = O.map(k => `<button data-g="${k}" aria-current="${k === scelto}"><span>${esc(M[k].nome)}</span><i style="width:${v.l(M[k])}%;background:${v.c(M[k])}"></i><b>${v.t(M[k])}</b></button>`).join('');
  if (corpo3) corpo3.colora(Object.fromEntries(O.map(k => [k, v.c(M[k])])), NEUTRO, scelto); dettaglio(); }
  $('sessioni').innerHTML = ris.sessioni.slice(0, 6).map(s => `<div class="sess"><b>${esc(data(s.inizio))}</b>, ${s.minuti} min, ${s.serie.length} ${s.serie.length === 1 ? 'serie' : 'serie'}<br><span class="nota">${[...new Set(s.serie.map(x => E.PER_ID[x.es].nome))].slice(0, 5).map(esc).join(', ')}${s.battito ? `<br>Battito medio ${s.battito}, massimo ${s.battitoMax}` : ''}${s.kcal ? `<br>Circa ${s.kcal} kcal (${s.kcalDa === 'Helio' ? 'da Helio' : 'stima dal peso'})` : ''}</span></div>`).join('') || '<p class="nota">Ancora nessuna.</p>';
  $('helioP').textContent = !g ? 'Nessun dato caricato.' : g.recente ? `Ultima notte: ${g.dormito ? Math.floor(g.dormito / 60) + ' h ' + g.dormito % 60 + ' min di sonno' : 'sonno non disponibile'}${g.riposo ? `, battito a riposo ${Math.round(g.riposo)}` : ''}${g.riposoSolito ? ` (di solito ${Math.round(g.riposoSolito)})` : ''}. ${g.male ? 'Recupero più lento: ' + g.perche.join(' e ') + '.' : 'Recupero nella norma.'}` : `Ultimo giorno caricato: ${data(g.giorno + 'T12:00')}. È troppo vecchio per dire come stai oggi: carica un export nuovo.`;
}
function dettaglio() {
  const m = ris && scelto && ris.muscoli[scelto]; if (!m) { $('dettaglio').innerHTML = '<p class="nota">Tocca un muscolo sul corpo o una riga per i dettagli.</p>'; return; }
  const da = Object.entries(m.da).sort((a, b) => b[1] - a[1]).slice(0, 5), prova = E.TUTTI.filter(e => (Muscoli.LAVORO[e.id][scelto] || 0) >= .8 && e.liv <= 3 && !m.da[e.id]).sort((a, b) => a.liv - b.liv).slice(0, 4);
  $('dettaglio').innerHTML = `<h3>${esc(m.nome)}</h3><p>${virg(m.sett)} serie equivalenti in 7 giorni: ${Condizione.LIVELLI[m.livello]}. Media di 4 settimane: ${virg(m.mese)}.</p><p>Recupero ${m.fresco}%${m.giorni === null ? '' : m.giorni === 0 ? ', allenato oggi' : m.giorni === 1 ? ', allenato ieri' : `, allenato ${m.giorni} giorni fa`}. Forza: ${m.trend === null ? 'servono almeno due periodi da confrontare' : m.trend === 0 ? 'stabile' : VISTE.trend.t(m)}.</p>${da.length ? `<p>Da: ${da.map(x => esc(E.PER_ID[x[0]].nome) + ' (' + virg(+x[1].toFixed(1)) + ')').join(', ')}.</p>` : ''}${prova.length ? `<p>Esercizi che lo fanno lavorare in pieno: ${prova.map(e => esc(e.nome)).join(', ')}.</p>` : ''}${MobiP.breve(scelto)}${m.ignote ? '<p class="nota">Per alcune serie non so quanto fossero dure: segna lo sforzo e la stima migliora.</p>' : ''}`;
}
$('gruppi').onclick = e => { const b = e.target.closest('[data-g]'); if (b) { MobiP.chiudi(); scelto = scelto === b.dataset.g ? null : b.dataset.g; condizione(); } };
$('viste').onclick = e => { const b = e.target.closest('button'); if (b) { MobiP.chiudi(); vediVista(b.dataset.v); } };
function vediVista(k) { vistaM = k; $('viste').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === k)); condizione(); }
new IntersectionObserver(async (L, o) => { if (!L[0].isIntersecting) return; o.disconnect(); try { corpo3 = await Corpo.crea($('tela3d'), Muscoli.GRUPPI, (g, giunto) => { if (giunto || vistaM === 'mob') { if (giunto) MobiP.scegliG(g); return; } MobiP.chiudi(); scelto = g; condizione(); }); $('corpoP').textContent = 'Trascina per girarlo, tocca un muscolo.'; condizione(); } catch (err) { console.error(err); $('corpoP').textContent = 'Il corpo in 3D non si è caricato. L\'elenco qui accanto funziona lo stesso.'; } }, { rootMargin: '200px' }).observe($('corpo'));
$('mEs').innerHTML = E.FAMIGLIE.map(f => `<optgroup label="${esc(f.nome)}">` + f.v.map(v => `<option value="${v.id}">${esc(v.nome)}</option>`).join('') + '</optgroup>').join(''); $('mEs').onchange = () => { const id = $('mEs').value; $('mValL').textContent = (E.PER_ID[id].tipo === 'rip' ? 'Ripetizioni' : 'Secondi') + (Condizione.PER_LATO.has(id) ? ' di un lato (aggiungi una serie per lato)' : ''); }; $('mEs').onchange();
$('mSalva').onclick = async () => { const num = i => Number($(i).value.trim().replace(',', '.')), v = num('mVal'), s = $('mSf').value.trim() ? num('mSf') : null; if (!(v > 0 && v < 7200)) { $('mMsg').textContent = 'Scrivi un numero di ripetizioni o di secondi.'; return; } if (s !== null && !(s >= 1 && s <= 10)) { $('mMsg').textContent = 'Lo sforzo va da 1 a 10.'; return; }
  const e = E.PER_ID[$('mEs').value], x = { id: 'm' + Date.now().toString(36), es: e.id, val: v, u: e.tipo === 'rip' ? 'rip' : 's', quando: new Date().toISOString(), sforzo: s && Math.round(s), ctrl: [], mano: true }; storia.push(x); locale(); elenco(); condizione(); $('mVal').value = ''; $('mMsg').textContent = 'Aggiunta: ' + e.nome + '.'; if (db) try { await db.doc('serie/' + x.id).set(x); } catch (_) { $('mMsg').textContent += ' Per ora è salvata solo su questo dispositivo.'; } };
$('peso').onchange = () => { const p = Number($('peso').value.replace(',', '.')); peso = p > 25 && p < 300 ? p : null; try { peso ? localStorage.allenatore_peso = peso : delete localStorage.allenatore_peso; } catch (_) {} condizione(); };
$('helioB').onclick = () => $('helioF').click();
$('helioF').onchange = async e => { const F = [...e.target.files]; e.target.value = ''; if (!F.length) return; $('helioM').textContent = 'Leggo…'; const X = Helio.nuovo(), visti = {}; let no = 0;
  for (const f of F) { try { const t = Helio.aggiungi(X, f.name, await f.text()); t ? visti[t] = (visti[t] || 0) + 1 : no++; } catch (_) { no++; } } const lim = new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10), G = Helio.giorni(X).filter(g => g.giorno >= lim);
  if (!G.length) { $('helioM').textContent = 'Non ho trovato dati utili. Servono i file HEARTRATE_AUTO, SPORT, SLEEP e ACTIVITY dell\'export di Zepp, già estratti dallo zip.'; return; }
  const m = new Map(helio.map(h => [h.giorno, h])); for (const g of G) { const v = m.get(g.giorno) || {}; for (const k in g) if (g[k] !== null && !(Array.isArray(g[k]) && !g[k].length)) v[k] = g[k]; v.giorno = g.giorno; v.sport = v.sport || []; m.set(g.giorno, v); } helio = [...m.values()].sort((a, b) => a.giorno < b.giorno ? -1 : 1); try { localStorage[CH] = JSON.stringify(helio); } catch (_) {} condizione();
  let salvati = 0; if (db) for (const g of G) { try { await db.doc('helio/' + g.giorno).set(m.get(g.giorno)); salvati++; $('helioM').textContent = `Salvo: ${salvati} giorni su ${G.length}`; } catch (_) { break; } }
  $('helioM').textContent = `Letti ${G.length} giorni (${Object.keys(visti).join(', ')}), fino al ${data(G[G.length - 1].giorno + 'T12:00')}.${no ? ` ${no} file ignorati.` : ''}${db && salvati < G.length ? ' Alcuni giorni restano solo su questo dispositivo.' : ''}`; };

let dbOk; const dbPronto = new Promise(ok => { dbOk = ok; });
window.Allenatore = { stato: () => ris, dimmi, seguiVivo, parla, suona, db: dbPronto, esempio: () => { if (modo === 'esempio') mostra(corr, true); }, sveglia: () => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (_) {} },
  serie: async x => { storia = storia.filter(s => s.id !== x.id).concat(x); locale(); elenco(); condizione(); if (db) try { await db.doc('serie/' + x.id).set(x); } catch (_) {} } };
(async () => { try { db = window.claude && claude.use ? await claude.use('db') : null; dbOk(db); if (!db) return; const q = await db.collection('serie').get(); const m = new Map(storia.map(s => [s.id, s])); q.docs.forEach(d => { const x = d.data(); if (x && x.es) m.set(x.id, { ...x }); }); storia = [...m.values()]; locale(); elenco(); condizione();
  const h = await db.collection('helio').get(); const k = new Map(helio.map(x => [x.giorno, x])); h.docs.forEach(d => { const x = d.data(); if (x && x.giorno) k.set(x.giorno, { ...x }); }); helio = [...k.values()].sort((a, b) => a.giorno < b.giorno ? -1 : 1); try { localStorage[CH] = JSON.stringify(helio); } catch (_) {} condizione(); } catch (_) {} })();

let primo = 'squat'; try { if (E.PER_ID[localStorage.allenatore_es] || localStorage.allenatore_es === 'auto') primo = localStorage.allenatore_es; } catch (_) {}
MobiP.lega({ db: dbPronto, corpo: () => corpo3, ridisegna: () => condizione(), vista: vediVista, NEUTRO, RAMPA, obiettivi: () => window.Oggi && Oggi.attivi ? Oggi.attivi() : [], apriTab: () => { const b = document.querySelector('#nav [data-tab=corpo]'); if (document.body.dataset.tab !== 'corpo') b.click(); } });
mostra(primo, true); listaFam(''); elenco(); condizione(); requestAnimationFrame(disegna);
window.__prova = { film, M, E, stato: () => ({ modo, lettura, pezzi }) };
}
