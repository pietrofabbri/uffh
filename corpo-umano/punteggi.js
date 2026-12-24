/* punteggi.js — dalle misure ai muscoli. Nessun disegno: gira anche in Node (strumenti/verifica-mappa.cjs).
   voce = { id, misura, quando (ISO), lato 'R'|'L'|'E' (entrambi), valore, almeno (il massimo vero può essere più alto), nota } */
(function (radice) {
'use strict';
function crea(A, MISURE) {
  const N = A.muscoli.length, legami = MISURE.M.map(m => { const r = []; A.muscoli.forEach((u, i) => { let p = 0; for (const k in m.mus) if (u.nome.startsWith(k)) p = Math.max(p, m.mus[k]); if (p) r.push([i, p]); }); return r; });
  const ind = {}; MISURE.M.forEach((m, k) => ind[m.id] = k);
  const perc = (m, v) => { const z = m.zero || 0; return Math.max(0, (v-z)/(m.rif-z)*100); };
  const ordina = V => V.slice().sort((a, b) => a.quando < b.quando ? -1 : a.quando > b.quando ? 1 : 0);
  /* ultima e penultima voce di ogni misura e lato, fino alla data t */
  function ultime(voci, t) { const r = {}; for (const v of ordina(voci)) { if (t && v.quando > t || !(v.misura in ind)) continue; const k = v.misura+'|'+v.lato; r[k] = { ora: v, prima: r[k] ? r[k].ora : null }; } return r; }
  const trova = (U, id, l) => U[id+'|'+l] || U[id+'|E'];
  /* per ogni muscolo e lato: media pesata delle percentuali delle misure che lo riguardano */
  function mappa(voci, tipo, t) {
    const U = ultime(voci, t), r = { L: new Array(N).fill(null), R: new Array(N).fill(null) };
    for (const l of ['L', 'R']) { const S = new Float64Array(N), W = new Float64Array(N), D = new Float64Array(N), Wd = new Float64Array(N), F = Array.from({ length: N }, () => []);
      MISURE.M.forEach((m, k) => { if (m.tipo !== tipo) return; const u = trova(U, m.id, m.contrario ? (l === 'L' ? 'R' : 'L') : l); if (!u) return; const p = Math.min(150, perc(m, u.ora.valore));
        let d = null; if (u.prima) { const x = u.ora.valore-u.prima.valore; d = Math.abs(x) <= m.err ? 0 : perc(m, u.ora.valore)-perc(m, u.prima.valore); }
        for (const [i, w] of legami[k]) { S[i] += p*w; W[i] += w; if (d !== null) { D[i] += d*w; Wd[i] += w; } F[i].push({ m, voce: u.ora, p, w, d }); } });
      for (let i = 0; i < N; i++) if (W[i]) r[l][i] = { p: S[i]/W[i], d: Wd[i] ? D[i]/Wd[i] : null, da: F[i].sort((a, b) => b.w-a.w), almeno: F[i].some(x => x.voce.almeno), diretto: Math.max(...F[i].map(x => x.w)) >= .8 }; }
    return r; }
  /* differenza tra i lati: solo da misure fatte su tutti e due. >0 = questo lato è avanti, in % del lato migliore */
  function lati(voci, tipo, t) { const U = ultime(voci, t), r = { L: new Array(N).fill(null), R: new Array(N).fill(null) }, W = new Float64Array(N), X = new Float64Array(N);
    MISURE.M.forEach((m, k) => { if (!m.lati || tipo && m.tipo !== tipo) return; const a = U[m.id+'|R'], b = U[m.id+'|L']; if (!a || !b) return; const x = Math.abs(a.ora.valore-b.ora.valore) <= m.err ? 0 : (perc(m, a.ora.valore)-perc(m, b.ora.valore))/Math.max(1, perc(m, a.ora.valore), perc(m, b.ora.valore))*100*(m.contrario ? -1 : 1);
      for (const [i, w] of legami[k]) { X[i] += x*w; W[i] += w; } });
    for (let i = 0; i < N; i++) if (W[i]) { r.R[i] = { d: X[i]/W[i] }; r.L[i] = { d: -X[i]/W[i] }; } return r; }
  /* cosa misurare adesso: prima ciò che manca, poi ciò che è vecchio più di 28 giorni */
  function daFare(voci, adesso, tipo) { const U = ultime(voci); return MISURE.M.filter(m => !tipo || m.tipo === tipo).map(m => { const L = m.lati ? ['R', 'L'] : ['E'], v = L.map(l => trova(U, m.id, l)), g = v.some(x => !x) ? null : Math.max(...v.map(x => (adesso-Date.parse(x.ora.quando))/864e5)); return { m, giorni: g, muscoli: legami[ind[m.id]].length }; }).filter(x => x.giorni === null || x.giorni >= 28).sort((a, b) => (a.giorni === null ? 0 : 1)-(b.giorni === null ? 0 : 1) || b.muscoli-a.muscoli); }
  const copertura = map => { let n = 0, t = 0; A.muscoli.forEach((u, i) => { if (u.strato > 6 || /viso|occhio|gola|pavimento|respiro/.test(u.gruppo)) return; t++; if (map.R[i] || map.L[i]) n++; }); return n/t; };
  return { mappa, lati, ultime, trova, daFare, perc, copertura, legami, ind };
}
if (typeof module !== 'undefined') module.exports = { crea }; radice.PUNTEGGI = { crea };
})(typeof window !== 'undefined' ? window : globalThis);
