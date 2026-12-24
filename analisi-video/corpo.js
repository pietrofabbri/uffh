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
  const V = D.vista; let vera = null; const rendi = () => { if (!vera) vera = requestAnimationFrame(() => { vera = null; const a = tela.clientWidth / Math.max(1, tela.clientHeight); V.dist = Math.max(4.1, 1.75 / a); D.rendi(); }); };
  let giu = null, mosso = 0; tela.addEventListener('pointerdown', e => { giu = [e.clientX, e.clientY]; mosso = 0; tela.setPointerCapture(e.pointerId); });
  tela.addEventListener('pointermove', e => { if (!giu) return; const dx = e.clientX - giu[0]; mosso += Math.abs(dx) + Math.abs(e.clientY - giu[1]); giu = [e.clientX, e.clientY]; if (mosso > 6) { V.az += dx * .5; rendi(); } });
  tela.addEventListener('pointerup', e => { if (giu && mosso <= 6) { const r = tela.getBoundingClientRect(), t = D.tocca(e.clientX - r.left, e.clientY - r.top); rendi(); if (t && t.tipo === 1 && di[t.id]) scelto(di[t.id]); } giu = null; }); tela.addEventListener('pointercancel', () => { giu = null; });
  new ResizeObserver(rendi).observe(tela);
  /* colori: gruppo -> '#rrggbb'; gli altri muscoli restano neutri */
  function colora(c, neutro, evid) { D.mappaTab.forEach(t => { const d = t.image.data; for (let k = 0; k < N; k++) { const g = di[k], q = lin(g && c[g] ? c[g] : neutro), f = evid && g !== evid ? .45 : 1, n = lin(neutro); for (let j = 0; j < 3; j++) d[k * 4 + j] = q[j] * f + n[j] * (1 - f); d[k * 4 + 3] = 1; } t.needsUpdate = true; }); rendi(); }
  return { colora, gira: az => { V.az = az; rendi(); }, vista: V };
}
radice.Corpo = { crea };
})(window);
