/* corpo.js — il corpo di corpo-umano/ colorato per gruppi muscolari. I file grossi (circa 6,4 MB) si scaricano solo quando serve. */
(function (radice) {
'use strict';
const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const carica = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'corpo/' + f; s.onload = ok; s.onerror = () => no(new Error(f)); document.head.append(s); });
async function crea(tela, GRUPPI, scelto) {
  if (!radice.THREE) await carica('three.min.js'); if (!radice.ATLANTE) await carica('atlante-dati.js'); if (!radice.RIG) await carica('rig.js'); if (!radice.DISEGNO) await carica('disegno.js');
  const A = radice.ATLANTE, RIG = radice.RIG.crea(A), D = radice.DISEGNO.crea(tela, A, RIG), N = RIG.N, di = A.muscoli.map(m => { for (const g in GRUPPI) if (GRUPPI[g][1].some(n => m.nome.startsWith(n))) return g; return null; });
  D.LATI.slice(0, 2).forEach((L, i) => { const M = RIG.posa({}, L.l), F = RIG.matrici(M, new Float64Array(A.seg.length * 12)); L.ossa.image.data.set(F); L.ossa.needsUpdate = true; D.metteOcchio(i, M, L.l); RIG.muscoli(F, null, { rapporto: new Float32Array(N).fill(1), tab: L.tab.image.data }, new Float32Array(N)); L.tab.needsUpdate = true;
    const d = L.stato.image.data; A.muscoli.forEach((m, k) => { d[k * 4 + 2] = !m.lato && L.l === 'R' ? 0 : 2; }); L.stato.needsUpdate = true; });
  D.LATI.forEach(L => { const d = L.ossaStato.image.data; for (let k = 0; k < 256; k++) d[k * 4 + 2] = 2; L.ossaStato.needsUpdate = true; }); D.comuni.mappaSi.value = 1;
  const V = D.vista; let vera = null; const rendi = () => { if (!vera) vera = requestAnimationFrame(() => { vera = null; const a = tela.clientWidth / Math.max(1, tela.clientHeight); V.dist = Math.max(4.1, 1.75 / a); D.rendi(); if (segni.length) posti(); }); };
  let giu = null, mosso = 0; tela.addEventListener('pointerdown', e => { giu = [e.clientX, e.clientY]; mosso = 0; tela.setPointerCapture(e.pointerId); });
  tela.addEventListener('pointermove', e => { if (!giu) return; const dx = e.clientX - giu[0]; mosso += Math.abs(dx) + Math.abs(e.clientY - giu[1]); giu = [e.clientX, e.clientY]; if (mosso > 6) { V.az += dx * .5; rendi(); } });
  tela.addEventListener('pointerup', e => { if (giu && mosso <= 6) { const r = tela.getBoundingClientRect(), t = D.tocca(e.clientX - r.left, e.clientY - r.top); rendi(); if (t && t.tipo === 1 && di[t.id]) scelto(di[t.id]); } giu = null; }); tela.addEventListener('pointercancel', () => { giu = null; });
  new ResizeObserver(rendi).observe(tela);
  /* movimento di una giuntura (movimenti.js), avanti e indietro: come in corpo-umano/app.js, ma senza i colori della contrazione */
  const MED = /^(tro|col|cap|bac|respiro|addome|ioide|bocca|manAvanti)/, LATER = /^(sca|spa|gom|ava|pol|dit|occ)/, mat = [0, 1].map(() => new Float64Array(A.seg.length * 12)), vecchia = [0, 1].map(() => new Float64Array(A.seg.length * 12)), posto = [new Float32Array(N), new Float32Array(N)], segMus = A.muscoli.map(m => m.seg.map(s => RIG.idx[s])); let tutto = true;
  function gradi(m, f, lato) { const q = radice.MOVIMENTI[m], g = {}, una = q.solo || LATER.test(m); for (const k of new Set([...Object.keys(q.a), ...Object.keys(q.b)])) { const v = (q.a[k] || 0) + ((q.b[k] || 0) - (q.a[k] || 0)) * f, s = MED.test(k); g[una && !s ? k + lato : k] = s && lato === 'R' && /Lat|Rot/.test(k) ? -v : v; } return g; }
  function metti(g) { D.LATI.slice(0, 2).forEach((L, i) => { const M = RIG.posa(g, L.l), F = RIG.matrici(M, mat[i]), V = vecchia[i], mossi = new Uint8Array(A.seg.length); let qual = tutto; for (let s = 0; s < A.seg.length; s++) for (let j = 0; j < 12; j++) if (Math.abs(F[s * 12 + j] - V[s * 12 + j]) > 1e-6) { mossi[s] = 1; qual = true; break; } if (!qual) return;
      const el = []; for (let m = 0; m < N; m++) if (tutto || segMus[m].some(s => mossi[s])) el.push(m); L.ossa.image.data.set(F); L.ossa.needsUpdate = true; V.set(F); D.metteOcchio(i, M, L.l); if (el.length) { RIG.muscoli(F, el, { rapporto: new Float32Array(N).fill(1), tab: L.tab.image.data }, posto[i]); L.tab.needsUpdate = true; } }); tutto = false; }
  let mov = null, giroM = 0; const calmo = radice.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function anima(m, lato) { const k = m + lato; if (!radice.MOVIMENTI[m] || mov === k) return; mov = k; const c = radice.MOVIMENTI[m].cam, n = ++giroM, t0 = performance.now(); V.az = (lato === 'R' ? 1 : -1) * c[0]; V.el = c[1]; if (calmo) { metti(gradi(m, 1, lato)); rendi(); return; }
    let ult = 0; const passo = t => { if (n !== giroM) return; if (t - ult > 30 && tela.clientWidth) { ult = t; const x = (t - t0) / 1000 % 5, y = x < .5 ? 0 : x < 2.3 ? (x - .5) / 1.8 : x < 3.2 ? 1 : 1 - (x - 3.2) / 1.8; metti(gradi(m, y * y * (3 - 2 * y), lato)); rendi(); } requestAnimationFrame(passo); }; requestAnimationFrame(passo); }
  const fissa = () => { giroM++; };   /* mentre il telefono misura, il modello sta fermo: il sensore viene prima */
  function ferma() { if (mov === null) return; mov = null; giroM++; metti({}); V.el = 5; rendi(); }
  /* cerchi sulle giunture: pulsanti veri sopra la tela, spostati a ogni disegno */
  const DOVE = { spalla: 'spalla', polso: 'pol', collo: 'C4', colonna: 'T9', anca: 'anca', ginocchio: 'gin', caviglia: 'cav' }, strato = document.createElement('div'); strato.className = 'giunti'; tela.parentNode.append(strato); let segni = [];
  function segna(L) { segni = L || []; strato.innerHTML = ''; for (const s of segni) { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--c', s.colore); b.setAttribute('aria-label', s.nome); b.title = s.nome; if (s.scelto) b.className = 'scelto'; b.onclick = () => scelto(s.g, true); strato.append(b); s.b = b; } rendi(); }
  const punto = new radice.THREE.Vector3(); function posti() { const w = tela.clientWidth, h = tela.clientHeight; for (const s of segni) { const p = A.G[DOVE[s.g]]; punto.set(p[0], p[1], s.lato === 'E' ? 0 : s.lato === 'R' ? Math.abs(p[2]) : -Math.abs(p[2])).project(D.cam); s.b.style.transform = `translate(${(punto.x + 1) / 2 * w}px,${(1 - punto.y) / 2 * h}px)`; } }
  /* colori: gruppo -> '#rrggbb'; gli altri muscoli restano neutri. cR = colori della destra, se diversi */
  function colora(cL, neutro, evid, cR) { D.mappaTab.forEach((t, lato) => { const c = lato === 1 && cR || cL; const d = t.image.data; for (let k = 0; k < N; k++) { const g = di[k], q = lin(g && c[g] ? c[g] : neutro), f = evid && g !== evid ? .45 : 1, n = lin(neutro); for (let j = 0; j < 3; j++) d[k * 4 + j] = q[j] * f + n[j] * (1 - f); d[k * 4 + 3] = 1; } t.needsUpdate = true; }); rendi(); }
  return { colora, anima, fissa, ferma, segna, gira: az => { V.az = az; rendi(); }, vista: V };
}
radice.Corpo = { crea };
})(window);
