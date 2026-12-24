/* app.js — scelta dei muscoli, movimento, scheda. */
(function () {
'use strict';
const A = window.ATLANTE, MOV = window.MOVIMENTI, $ = s => document.querySelector(s), pan = $('#pannello');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
const GRUPPI = { spalla:'Spalla e scapola', braccio:'Braccio', avambraccio:'Avambraccio', mano:'Mano', tronco:'Addome', respiro:'Respiro', schiena:'Schiena', anca:'Anca e glutei', adduttori:'Interno coscia', coscia:'Coscia', gamba:'Gamba', piede:'Piede', collo:'Collo', viso:'Viso', occhio:'Occhio', gola:'Gola', pavimento:'Pavimento pelvico' };
const RIG = window.RIG.crea(A), N = RIG.N;
let D; try { D = window.DISEGNO.crea($('#tela'), A, RIG); } catch (e) { $('#carico').textContent = 'Questo browser non riesce a mostrare il modello 3D (serve WebGL 2).'; console.error(e); return; }
$('#carico').remove();
const MAXS = Math.max(...A.muscoli.map(m => m.strato));
const S = { scelto: null, lato: 'R', mov: null, strato: 1, isola: false, velo: false, nascosti: new Set(), osso: null, t: 0, corre: true, vel: 1, f: 0 };

/* ---------- movimento ---------- */
const min_jerk = x => x*x*x*(10-15*x+6*x*x), DUR = { giu: 1.7, su: 2.1, ferma: .55 };
const giro = DUR.giu + DUR.su + 2*DUR.ferma;
function fase(t) { t %= giro; if (t < DUR.ferma) return [0, 'inizio']; t -= DUR.ferma; if (t < DUR.giu) return [min_jerk(t/DUR.giu), 'corto']; t -= DUR.giu; if (t < DUR.ferma) return [1, 'tiene']; t -= DUR.ferma; return [1-min_jerk(Math.min(1, t/DUR.su)), 'lungo']; }
function pose(m, f, lato) {              // gradi per un movimento m alla frazione f
  const q = MOV[m], g = {}; if (!q) return g; const una = q.solo || LATER.test(m);
  for (const k of new Set([...Object.keys(q.a), ...Object.keys(q.b)])) { const v = (q.a[k]||0) + ((q.b[k]||0)-(q.a[k]||0))*f, s = MED.test(k); let w = v; if (s && lato === 'R' && /Lat|Rot/.test(k)) w = -v; g[una && !s ? k+lato : k] = w; }
  return g; }
const MED = /^(tro|col|cap|bac|respiro|addome|ioide|bocca|manAvanti)/, LATER = /^(sca|spa|gom|ava|pol|dit|occ)/;

/* ---------- calcolo del quadro ---------- */
const mat = { L: new Float64Array(A.seg.length*12), R: new Float64Array(A.seg.length*12) }, vecchia = { L: new Float64Array(A.seg.length*12).fill(9), R: new Float64Array(A.seg.length*12).fill(9) };
const tav = D.LATI.slice(0, 2).map(L => ({ rapporto: new Float32Array(N).fill(1), tab: L.tab.image.data })), posto = [new Float32Array(N), new Float32Array(N)];
const segMus = A.muscoli.map(m => m.seg.map(s => RIG.idx[s])); let prima = true, att = [new Float32Array(N), new Float32Array(N)];
function calcola(g, forza) {
  D.LATI.slice(0, 2).forEach((L, i) => {
    const M = RIG.posa(g, L.l), F = RIG.matrici(M, mat[L.l]), V = vecchia[L.l], cambiati = new Uint8Array(A.seg.length); let qual = false;
    for (let s = 0; s < A.seg.length; s++) for (let j = 0; j < 12; j++) if (Math.abs(F[s*12+j]-V[s*12+j]) > 1e-6) { cambiati[s] = 1; qual = true; break; }
    const el = []; for (let m = 0; m < N; m++) if (prima || forza || posto[i][m] !== (posto[i].old||posto[i])[m] || qual && segMus[m].some(s => cambiati[s])) el.push(m);
    if (qual || prima) { L.ossa.image.data.set(F); L.ossa.needsUpdate = true; V.set(F); D.metteOcchio(i, M, L.l); }
    if (el.length) { RIG.muscoli(F, el, tav[i], posto[i]); L.tab.needsUpdate = true; } });
  prima = false; }
const lung = (m, i) => tav[i].rapporto[m]*RIG.L0[m];

/* chi fa il movimento, e rispetto alla posa di partenza chi si allunga */
let estremi = null;
function misura() { estremi = null; if (!S.mov || S.mov === 'contrae') return; const i = S.lato === 'R' ? 1 : 0;
  const r = [0, 1].map(f => { const F = RIG.matrici(RIG.posa(pose(S.mov, f, S.lato), S.lato), new Float64Array(A.seg.length*12)); return RIG.muscoli(F, null, null).rapporto; });
  estremi = { a: r[0], b: r[1], i }; }
const agonisti = () => S.mov ? A.muscoli.map((m, i) => m.mov.includes(S.mov) ? i : -1).filter(i => i >= 0) : [];
function allungati() { if (!estremi || S.mov === 'respiro') return []; const ag = new Set(agonisti());
  return A.muscoli.map((m, i) => [i, estremi.b[i]/estremi.a[i]-1]).filter(([i, d]) => d > .045 && !ag.has(i) && RIG.L0[i] > .03).sort((x, y) => y[1]*Math.min(1,RIG.L0[y[0]]*6)-x[1]*Math.min(1,RIG.L0[x[0]]*6)); }
let listaAll = [], mappa = null;

function colori() {
  const sel = S.scelto, ag = new Set(agonisti()), [f, fa] = [S.f, S.fa], forza = !S.mov ? (sel !== null ? .35 : 0) : fa === 'corto' ? .45+.55*Math.sin(Math.PI*Math.min(1, f*1.02+.0)) : fa === 'lungo' ? .3+.3*f : fa === 'tiene' ? .95 : .15;
  const minimo = sel !== null ? Math.max(S.strato, Math.min(A.muscoli[sel].strato, MAXS)) : ag.size ? Math.max(S.strato, Math.min(...[...ag].map(i => A.muscoli[i].strato))) : S.strato;
  D.LATI.slice(0, 2).forEach((L, i) => { const d = L.stato.image.data, mio = L.l === S.lato;
    for (let m = 0; m < N; m++) { const mu = A.muscoli[m], o = m*4, imp = sel === m && (mio || !mu.lato), doppio = !mu.lato && L.l === 'R'; let vis;
      const anche = S.mov && ag.has(m) && (mio || !unLato());
      if (doppio) vis = 0; else if (S.nascosti.has(m) && !imp) vis = 0; else if (imp) vis = 2; else if (S.isola) vis = anche && sel === null ? 2 : 0;
      else if (mu.strato < S.strato) vis = 0; else if (mu.strato < minimo) vis = anche && sel === null ? 2 : (mio || sel === null ? 1 : 0); else vis = 2;
      if (S.velo && vis === 2 && !imp && !(anche && mio)) vis = 1;
      if (S.strato > MAXS && !imp && !(anche && sel === null)) vis = 0;
      const e = estremi && S.mov !== 'contrae' ? tav[i].rapporto[m]/estremi.a[m]-1 : 0, al = estremi && (mio || !unLato()) && !ag.has(m) && RIG.L0[m] > .03 && estremi.b[m]/estremi.a[m] > 1.045 ? Math.max(0, Math.min(1, (e-.015)/.16)) : 0;
      d[o] = imp && (sel !== null) ? Math.max(forza, .3) : anche ? forza*(sel === null ? .95 : .5) : 0; d[o+1] = imp ? 0 : al; d[o+2] = vis; d[o+3] = imp ? 1 : 0; }
    L.stato.needsUpdate = true; });
  D.LATI.forEach(L => { const d = L.ossaStato.image.data; for (let k = 0; k < 256; k++) { d[k*4+2] = S.velo ? 1 : 2; d[k*4+3] = S.osso && S.osso.id === k && (S.osso.tipo === 3 ? L.l === 'M' : L.l === S.osso.lato) ? 1 : 0; } L.ossaStato.needsUpdate = true; });
  const mp = mappa?.accesa(); D.comuni.mappaSi.value = mp ? 1 : 0;
  if (mp) D.LATI.slice(0, 2).forEach(L => { const d = L.stato.image.data; for (let m = 0; m < N; m++) d[m*4] = d[m*4+1] = 0; }); // comandano i colori della mappa
  D.comuni.stile.value.w = !mp && (sel !== null || ag.size) ? 1 : 0; }
const unLato = () => S.mov && (MOV[S.mov].solo || LATER.test(S.mov) || /Lat|Rot/.test(S.mov));

/* ---------- inquadratura ---------- */
const V = D.vista, meta = { ...V }; let segue = 0;
function inquadra(az, el) { const segno = S.lato === 'R' ? 1 : -1; let c = [0, .86, 0], r = 1.02;
  const i = S.lato === 'R' ? 1 : 0, el0 = S.scelto !== null ? [S.scelto] : agonisti();
  if (el0.length) { let a = [9,9,9], b = [-9,-9,-9]; for (const f of S.mov ? [0, .5, 1] : [0]) { calcola(S.mov ? pose(S.mov, f, S.lato) : {}, false);
      for (const m of el0) { const j = A.muscoli[m].lato ? i : 0, [p, q] = RIG.scatola(mat[j ? 'R' : 'L'], m); if (j) { const z = p[2]; p[2] = -q[2]; q[2] = -z; } for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], p[k]-.012); b[k] = Math.max(b[k], q[k]+.012); } } }
    c = a.map((v, k) => (v+b[k])/2); r = Math.max(.05, Math.hypot(b[0]-a[0], b[1]-a[1], b[2]-a[2])/2*.92); }
  const vert = D.cam.fov*Math.PI/360, w = $('#tela').clientWidth, h = $('#tela').clientHeight, asp = w/h, ang = Math.min(vert, Math.atan(Math.tan(vert)*asp)), d = Math.min(5.2, r*1.06/Math.sin(ang)*(el0.length ? 1.12 : 1));
  let A_ = segno*(az ?? 35); while (A_-V.az > 180) A_ -= 360; while (A_-V.az < -180) A_ += 360;
  if (!el0.length) { const oriz = Math.atan(Math.tan(vert)*asp); Object.assign(meta, { dist: Math.max(1.0/Math.tan(vert), .52/Math.tan(oriz))*1.06 }); } else meta.dist = Math.max(.24, d);
  Object.assign(meta, { az: A_, el: el ?? 5, cx: c[0], cy: c[1], cz: c[2] });
  if (S.scelto !== null && S.mov) migliora(segno);
  segue = 1; }
/* il muscolo scelto deve vedersi: prova qualche angolo attorno a quello previsto e tiene il migliore */
function migliora(segno) { const tieni = { ...V }, lato = A.muscoli[S.scelto].lato ? S.lato : 'L', f0 = S.f, fa0 = S.fa; let da0 = 0, de0 = 0, mig = -1, az = meta.az, el = meta.el; S.fa = 'tiene'; S.velo = false;
  const F = [.6].map(f => pose(S.mov, f, S.lato)), voti = [];
  for (const da of [0, 45, -45, 90, -90, 135, -135, 180]) voti.push([da, 0, 0]); if (Math.abs(meta.el) < 20) voti.push([0, 32, 0], [180, 32, 0]);
  F.forEach((g, i) => { S.f = .6; calcola(g); colori(); for (const v of voti) { Object.assign(V, meta, { az: meta.az+v[0], el: meta.el+v[1] }); v[2] += Math.min(D.conta(S.scelto, lato), 900); } });
  for (const [da, de, n] of voti) { const p = (n+4)*(1-Math.abs(da)/420-de/210); if (p > mig) { mig = p; da0 = da; de0 = de; az = meta.az+da; el = meta.el+de; } }
  { const v = S.isola, visti = voti.find(q => q[0] === da0 && q[1] === de0)[2]; S.isola = true; S.f = .6; Object.assign(V, meta, { az, el }); colori(); const nudo = Math.min(900, D.conta(S.scelto, lato, true)); S.isola = v; S.velo = visti < 26 || visti < nudo*.34; }   // troppo coperto: il resto diventa trasparente
  Object.assign(V, tieni); S.f = f0; S.fa = fa0; while (az-V.az > 180) az -= 360; while (az-V.az < -180) az += 360; meta.az = az; meta.el = el; }

/* ---------- scelte ---------- */
function scegli(m, lato, mov) { S.osso = null; S.scelto = m; if (lato) S.lato = lato; S.nascosti.delete(m); const a = mov && A.muscoli[m].mov.includes(mov) ? mov : A.muscoli[m].mov[0]; muovi(a, true); scheda(); }
function muovi(k, tieni) { if (!tieni) { S.scelto = null; } S.velo = false; S.mov = k; S.t = 0; S.corre = true; misura(); listaAll = allungati(); const q = MOV[k]; let c = q.cam; if (k === 'contrae' && S.scelto !== null) { const m = A.muscoli[S.scelto]; c = [m.c[0] > .0 ? 38 : 145, m.gruppo === 'pavimento' ? -45 : m.gruppo === 'piede' ? -25 : 2]; } inquadra(c[0], c[1]); sporco = true; }
function libera() { if (mappa) mappa.X.dove = 'casa'; S.scelto = null; S.mov = null; S.osso = null; S.isola = S.velo = false; S.nascosti.clear(); S.strato = 1; estremi = null; listaAll = []; inquadra(35, 5); scheda(); sporco = true; }

/* ---------- scheda ---------- */
const nomeM = (i, k) => `<button data-m="${i}">${esc(A.muscoli[i].nome)}</button>`, elenco = (L, max) => `<ul class="nomi">${L.slice(0, max).map(i => `<li>${nomeM(i)}</li>`).join('')}</ul>`;
const LATO = { L: 'sinistro', R: 'destro' };
function vivo(testo) { return `<div id="vivo"><div id="fase"></div>${testo}<div class="riga"><button class="tasto" id="play">Pausa</button><input type="range" id="scorri" min="0" max="1000" value="0" aria-label="Porta avanti il movimento a mano"><button class="tasto" id="lento" aria-pressed="${S.vel < 1}">Lento</button></div></div>`; }
function scheda() {
  document.querySelectorAll('#modi button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.modo === 'mappa') === !!mappa?.X.attiva));
  $('#solo').setAttribute('aria-pressed', S.isola); $('#velo').setAttribute('aria-pressed', S.velo); $('#velo').style.display = S.scelto !== null || S.mov ? '' : 'none'; $('#nascondi').style.display = S.scelto === null && S.nascosti.size ? '' : 'none'; $('#nascondi').textContent = 'Mostra nascosti'; $('#solo').style.display = S.scelto !== null || S.mov ? '' : 'none';
  $('#nstrato').textContent = S.strato > MAXS ? 'Solo ossa' : S.strato === 1 ? 'Strati: tutti' : 'Dal '+S.strato+'° in giù'; $('#piu').disabled = S.strato === 1; $('#meno').disabled = S.strato > MAXS;
  if (mappa?.X.attiva && !S.osso) { mappa.aggiorna(); return; }
  if (S.osso) { pan.innerHTML = `<h1>${esc(S.osso.nome)}</h1><p class="lato">${S.osso.tipo === 2 ? 'Lato '+LATO[S.osso.lato] : 'Sulla linea mediana'}</p><h2>Muscoli che ci si attaccano</h2>${elenco(suOsso(S.osso.seg), 60)}`; pan.scrollTop = 0; return; }
  if (S.scelto !== null) { const m = A.muscoli[S.scelto], ag = agonisti().filter(i => i !== S.scelto), c = S.mov === 'contrae', fisso = m.nome.startsWith('Intercostali');
    pan.innerHTML = `<h1>${esc(m.nome)}</h1><p class="lato">${GRUPPI[m.gruppo]}, ${m.lato ? `lato ${LATO[S.lato]} <button id="altro">passa al ${LATO[S.lato === 'R' ? 'L' : 'R']}</button>` : 'sulla linea mediana'}</p>
    <div class="azioni">${m.mov.map(k => `<button data-a="${k}" aria-pressed="${k === S.mov}"><b>${esc(MOV[k].nome)}</b><span>${esc(k === 'contrae' ? (m.nota || MOV[k].cosa) : MOV[k].cosa)}</span></button>`).join('')}</div>
    ${vivo(c ? '' : `<div class="metro"><i></i><u></u></div><div class="num"><span id="lung"></span><span id="perc"></span></div>`)}
    ${m.nota && !(c && m.mov.length === 1) ? `<p class="nota">${esc(m.nota)}</p>` : ''}
    <dl><dt>Origine</dt><dd>${esc(m.origine)}</dd><dt>Inserzione</dt><dd>${esc(m.inserzione)}</dd></dl>
    <button class="tasto" id="togli">Nascondi questo muscolo</button>
    ${!c && ag.length ? `<h2><span class="segno" style="background:var(--rosso)"></span>Fanno lo stesso movimento</h2>${elenco(ag, 14)}` : ''}${!c && listaAll.length ? `<h2><span class="segno" style="background:var(--blu)"></span>Intanto si allungano</h2>${elenco(listaAll.map(x => x[0]), 10)}` : ''}`; }
  else if (S.mov) { const ag = agonisti(); pan.innerHTML = `<h1>${esc(MOV[S.mov].nome)}</h1><p class="lato">${esc(MOV[S.mov].cosa)}${unLato() ? `, lato ${LATO[S.lato]} <button id="altro">passa al ${LATO[S.lato === 'R' ? 'L' : 'R']}</button>` : ''}</p>${vivo('')}
    <h2><span class="segno" style="background:var(--rosso)"></span>Si accorciano</h2>${elenco(ag, 40)}${listaAll.length ? `<h2><span class="segno" style="background:var(--blu)"></span>Si allungano</h2>${elenco(listaAll.map(x => x[0]), 14)}` : ''}`; }
  else { pan.innerHTML = `<h1>Tocca un muscolo</h1><p>Lo vedi lavorare tra i suoi due attacchi veri: in rosso si accorcia, in blu si allungano quelli che lo lasciano fare.</p><p>Trascina per girare, pizzica o usa la rotella per avvicinarti. Con − togli uno strato alla volta, fino alle ossa.</p>
    <h2>Oppure parti da una zona</h2><div class="gruppi">${Object.entries(GRUPPI).map(([k, v]) => `<button class="tasto" data-g="${k}">${v}</button>`).join('')}</div>
    <p class="piccolo">Il modello contiene ${A.muscoli.length} muscoli per lato, contando a parte i singoli capi. Le lunghezze sono quelle del modello, non le tue. Non serve a fare diagnosi.</p>
    <p class="piccolo">Geometrie adattate da <a href="https://www.z-anatomy.com" target="_blank" rel="noopener">Z-Anatomy</a> (CC BY-SA 4.0), a sua volta da BodyParts3D, © The Database Center for Life Science (CC BY-SA 2.1 Giappone). I dati di questo modello si possono riusare alle stesse condizioni, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.it" target="_blank" rel="noopener">CC BY-SA 4.0</a>.</p>`; }
  pan.scrollTop = 0; if (S.osso || !S.mov) return; const pl = $('#play'); if (pl) pl.textContent = S.corre ? 'Pausa' : 'Riprendi'; }
function suOsso(seg) { return A.muscoli.map((m, i) => m.seg[0] === seg || attacca[i].has(seg) ? i : -1).filter(i => i >= 0); }
const attacca = (() => { const l = (b, T) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }, I = l(A.linI), W = l(A.linW); return A.muscoli.map((m, i) => { const r = new Set(); for (let k = 0; k < RIG.K; k++) for (const q of [0, RIG.Q-1]) { const o = ((i*RIG.K+k)*RIG.Q+q)*4; for (let j = 0; j < 4; j++) if (W[o+j] > 90) r.add(A.seg[I[o+j]]); } return r; }); })();

pan.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.m) scegli(+d.m, null, S.mov); else if (d.a) { muovi(d.a, true); scheda(); } else if (d.g) { const c = $('#campo'); c.value = GRUPPI[d.g]; cerca(GRUPPI[d.g]); c.focus(); }
  else if (b.id === 'togli') $('#nascondi').onclick(); else if (b.id === 'altro') { S.lato = S.lato === 'R' ? 'L' : 'R'; const k = S.mov; muovi(k, S.scelto !== null); scheda(); }
  else if (b.id === 'play') { S.corre = !S.corre; b.textContent = S.corre ? 'Pausa' : 'Riprendi'; } else if (b.id === 'lento') { S.vel = S.vel < 1 ? 1 : .4; b.setAttribute('aria-pressed', S.vel < 1); } });
pan.addEventListener('input', e => { if (e.target.id === 'scorri') { S.corre = false; $('#play').textContent = 'Riprendi'; S.mano = e.target.value/1000; sporco = true; } });
$('#tutto').onclick = libera;
$('#meno').onclick = () => { S.strato = Math.min(MAXS+1, S.strato+1); if (S.scelto !== null && A.muscoli[S.scelto].strato < S.strato) { S.scelto = null; if (S.mov) S.mov = null; estremi = null; listaAll = []; } scheda(); sporco = true; };
$('#piu').onclick = () => { S.strato = Math.max(1, S.strato-1); scheda(); sporco = true; };
$('#solo').onclick = () => { S.isola = !S.isola; $('#solo').setAttribute('aria-pressed', S.isola); sporco = true; };
$('#velo').onclick = () => { S.velo = !S.velo; scheda(); sporco = true; };
$('#nascondi').onclick = () => { if (S.scelto !== null) { S.nascosti.add(S.scelto); S.scelto = null; S.mov = null; estremi = null; listaAll = []; } else S.nascosti.clear(); scheda(); sporco = true; };
const piano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function cerca(t) { const q = piano(t.trim()), E = $('#esiti'); let h = ''; const pa = q.split(/\s+/);
  const ok = s => pa.every(p => piano(s).includes(p));
  for (const [g, n] of Object.entries(GRUPPI)) { const L = A.muscoli.map((m, i) => (!q || piano(n) === q ? m.gruppo === g : ok(m.nome)) && m.gruppo === g ? i : -1).filter(i => i >= 0); if (L.length) h += `<h3>${n}</h3>`+L.map(i => `<button data-m="${i}">${esc(A.muscoli[i].nome)}</button>`).join(''); }
  if (mappa?.X.attiva) { const L = window.MISURE.M.filter(m => q && ok(m.nome)); if (L.length) h = '<h3>Misure</h3>'+L.map(m => `<button data-u="${m.id}">${esc(m.nome)}</button>`).join('')+h; }
  const mv = mappa?.X.attiva ? [] : Object.keys(MOV).filter(k => k !== 'contrae' && (!q || ok(MOV[k].nome+' '+MOV[k].cosa))); if (mv.length && !Object.values(GRUPPI).some(n => piano(n) === q)) h += '<h3>Movimenti</h3>'+mv.map(k => `<button data-v="${k}">${esc(MOV[k].nome)}</button>`).join('');
  E.innerHTML = h || '<h3>Nessun risultato. Prova con una parte del nome.</h3>'; E.style.display = 'block'; E.scrollTop = 0; }
$('#campo').addEventListener('input', e => cerca(e.target.value)); $('#campo').addEventListener('focus', e => cerca(e.target.value));
$('#esiti').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('#esiti').style.display = 'none'; $('#campo').value = ''; $('#campo').blur(); if (mappa.X.attiva && b.dataset.m) { S.scelto = +b.dataset.m; S.mov = null; S.osso = null; inquadra(35, 5); mappa.tocca(); scheda(); } else if (mappa.X.attiva && b.dataset.u) mappa.apri(b.dataset.u); else if (b.dataset.m) scegli(+b.dataset.m); else { muovi(b.dataset.v); scheda(); } });
document.addEventListener('pointerdown', e => { if (!e.target.closest('#cerca') && !e.target.closest('[data-g]')) $('#esiti').style.display = 'none'; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#esiti').style.display === 'block') $('#esiti').style.display = 'none'; else libera(); } });

/* ---------- dita e mouse ---------- */
const tela = $('#tela'), dita = new Map(); let mosso = 0, pizz = 0, ultimoC = null, sporco = true;
const trasla = (dx, dy) => { const k = V.dist*Math.tan(D.cam.fov*Math.PI/360)*2/tela.clientHeight, a = V.az*Math.PI/180; segue = 0; V.cx += Math.sin(a)*dx*k; V.cz -= Math.cos(a)*dx*k; V.cy += dy*k; };
tela.addEventListener('pointerdown', e => { tela.setPointerCapture(e.pointerId); dita.set(e.pointerId, [e.clientX, e.clientY]); if (dita.size === 1) mosso = 0; pizz = 0; ultimoC = null; });
tela.addEventListener('pointermove', e => { const p = dita.get(e.pointerId); if (!p) return; const dx = e.clientX-p[0], dy = e.clientY-p[1]; dita.set(e.pointerId, [e.clientX, e.clientY]); mosso += Math.abs(dx)+Math.abs(dy); if (mosso < 7) return; segue = 0; sporco = true;
  if (dita.size === 1) { if (e.shiftKey || e.buttons === 2) trasla(dx, dy); else { V.az += dx*.42; V.el = Math.max(-80, Math.min(85, V.el+dy*.35)); } }
  else { const [a, b] = [...dita.values()], d = Math.hypot(a[0]-b[0], a[1]-b[1]), c = [(a[0]+b[0])/2, (a[1]+b[1])/2]; if (pizz) V.dist = Math.max(.16, Math.min(6.5, V.dist*pizz/d)); if (ultimoC) trasla(c[0]-ultimoC[0], c[1]-ultimoC[1]); pizz = d; ultimoC = c; } });
const via = e => { const c = dita.size === 1 && mosso < 7 && e.type === 'pointerup'; dita.delete(e.pointerId); pizz = 0; ultimoC = null; if (!c) return; const r = tela.getBoundingClientRect(), h = D.tocca(e.clientX-r.left, e.clientY-r.top); sporco = true;
  if (!h) return; if (h.tipo === 1 && mappa.X.attiva) { S.osso = null; S.mov = null; estremi = null; listaAll = []; S.scelto = h.id; if (A.muscoli[h.id].lato) S.lato = h.lato; mappa.tocca(); scheda(); return; }
  if (h.tipo === 1) scegli(h.id, A.muscoli[h.id].lato ? h.lato : null, S.scelto === null ? S.mov : null);
  else { const n = (h.tipo === 2 ? A.ossaL : A.ossaM).nomi[h.id]; S.scelto = null; S.mov = null; estremi = null; listaAll = []; S.osso = { tipo: h.tipo, id: h.id, lato: h.lato, nome: n[0], seg: n[1] }; scheda(); } };
tela.addEventListener('pointerup', via); tela.addEventListener('pointercancel', via); tela.addEventListener('contextmenu', e => e.preventDefault());
tela.addEventListener('wheel', e => { e.preventDefault(); segue = 0; V.dist = Math.max(.16, Math.min(6.5, V.dist*Math.exp(e.deltaY*.0012))); sporco = true; }, { passive: false });
new ResizeObserver(() => { if (S.scelto === null && !S.mov && segue === 0) inquadra(Math.abs(V.az) > 180 ? 35 : V.az*(S.lato === 'R' ? 1 : -1), V.el); sporco = true; }).observe(tela);

/* ---------- ciclo ---------- */
let ult = 0; const fermo = matchMedia('(prefers-reduced-motion:reduce)').matches; if (fermo) S.vel = .4;
let gr = {}; // posa mostrata, scivola verso quella voluta
function quadro(dt) {
  let voluta = {}, ph = [0, ''];
  if (S.mov) { if (S.corre) { S.t += dt*S.vel; S.mano = null; ph = fase(S.t); } else if (S.mano != null) ph = [S.mano, S.mano >= (S.f||0) ? 'corto' : 'lungo']; else ph = [S.f, S.fa]; if (S.mano != null && Math.abs(S.mano-S.f) < 1e-4) ph[1] = S.fa; S.f = ph[0]; S.fa = ph[1]; if (S.mov !== 'contrae') voluta = pose(S.mov, S.f, S.lato); }
  const k = 1-Math.exp(-dt*(S.t < .7 || !S.mov ? 7 : 30)); let mosso_ = false;
  for (const n of new Set([...Object.keys(gr), ...Object.keys(voluta)])) { const v = voluta[n]||0, x = gr[n]||0, nu = Math.abs(v-x) < 1e-5 ? v : x+(v-x)*k; if (nu !== x) mosso_ = true; if (nu === 0 && !(n in voluta)) delete gr[n]; else gr[n] = nu; }
  posto.forEach((p, i) => { p.old = p.old || new Float32Array(N); p.old.set(p); p.fill(0); if (S.mov === 'contrae' && S.scelto !== null && (D.LATI[i].l === S.lato || !A.muscoli[S.scelto].lato)) p[S.scelto] = S.f; if (p.some((v, j) => v !== p.old[j])) mosso_ = true; });
  if (mosso_ || prima) calcola(gr);
  if (segue) { const e = 1-Math.exp(-dt*5); let d = 0; for (const n in meta) { const x = (meta[n]-V[n])*e; V[n] += x; d += Math.abs(x)/(n === 'az' || n === 'el' ? 60 : 1); } if (d < 2e-5) segue = 0; mosso_ = true; }
  if (mosso_ || sporco) { colori(); D.rendi(); sporco = false; }
  /* scheda viva */
  const fE = $('#fase'); if (fE && S.mov) { const c = S.fa, sel = S.scelto; const tx = c === 'corto' ? 'Si accorcia e muove (concentrica)' : c === 'lungo' ? 'Frena mentre si allunga (eccentrica)' : c === 'tiene' ? 'Tiene (isometrica)' : 'Pronto'; const t2 = S.mov === 'contrae' ? (c === 'lungo' ? 'Si rilascia' : c === 'inizio' ? 'Rilassato' : 'Si contrae') : tx; if (fE.textContent !== t2) { fE.textContent = t2; fE.className = c === 'corto' || c === 'tiene' ? 'corto' : c === 'lungo' ? 'lungo' : ''; }
    if (S.corre) $('#scorri').value = S.f*1000;
    const mt = $('.metro i'); if (mt && estremi && sel !== null) { const i = estremi.i, l = lung(sel, A.muscoli[sel].lato ? i : 0)*100, a = estremi.a[sel]*RIG.L0[sel]*100, mx = Math.max(a, estremi.b[sel]*RIG.L0[sel]*100)*1.03, p = (l/a-1)*100; mt.style.width = l/mx*100+'%'; $('.metro u').style.left = `calc(${a/mx*100}% - 1px)`; $('#lung').textContent = 'Lungo '+l.toFixed(1).replace('.', ',')+' cm'; $('#perc').textContent = (Math.abs(p) < .5 ? '0' : (p > 0 ? '+' : '−')+Math.abs(p).toFixed(0))+'% rispetto alla partenza'; } } }
function giro_(t) { const dt = Math.min(.05, (t-ult)/1000 || .016); ult = t; quadro(dt); if (!window.__ferma) requestAnimationFrame(giro_); }
mappa = window.MAPPA.crea(A, window.MISURE, D, { S, esc, GRUPPI, scegli, ridisegna: () => { sporco = true; },
  muovi: (k, l) => { if (l) S.lato = l; muovi(k, false); }, ferma: () => { S.mov = null; S.velo = false; estremi = null; listaAll = []; sporco = true; inquadra(35, 5); },
  inquadra: () => inquadra(35, 5), inquadraScelto: () => { const m = A.muscoli[S.scelto]; inquadra(m.c[0] > -.03 ? 35 : 150, 5); },
  pulisci: () => { S.scelto = null; S.mov = null; S.osso = null; S.isola = S.velo = false; estremi = null; listaAll = []; inquadra(35, 5); sporco = true; } });
document.querySelectorAll('#modi button').forEach(b => b.onclick = () => { const m = b.dataset.modo === 'mappa'; if (m === mappa.X.attiva) return libera(); if (m) mappa.accendi(); else mappa.spegni(); scheda(); });
if (location.hash === '#mappa') mappa.accendi();
scheda(); inquadra(35, 5); Object.assign(V, meta); requestAnimationFrame(giro_);
window.__prova = { mappa, S, scegli, muovi, scheda, libera, quadro, V, meta, A, RIG, D, inquadra };
})();
