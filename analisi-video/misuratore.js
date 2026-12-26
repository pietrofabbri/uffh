/* misuratore.js — misura un angolo dal vivo e tiene il massimo finche' non si smette. Usa il modello del corpo (scheletro.js).
   Una lettura entra solo se: il corpo e' girato dalla parte giusta, il modello spiega bene i punti, le parti che servono si vedono.
   Il massimo vale se e' tenuto TENUTA millisecondi: uno slancio o un fotogramma sbagliato non contano. */
(function (radice) {
'use strict';
const nodo = typeof require !== 'undefined', Sk = nodo ? require('./scheletro.js') : radice.Scheletro, G = 180 / Math.PI;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], fra = (a, b) => Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) || 1e-9) / (Math.hypot(...b) || 1e-9)))) * G;
const ginocchio = (W, a, k, c) => 180 - fra(sub(W[a], W[k]), sub(W[c], W[k])), medie = (a, b) => (a + b) / 2;
/* che cosa si misura. lato: 'R' | 'L' | 'E' (la gamba o il braccio che si muove); servono: i punti che devono vedersi */
const GAMBE = [23, 24, 25, 26], ANGOLI = {
  cosce: { f: W => fra(sub(W[25], W[23]), sub(W[26], W[24])), servono: GAMBE },
  /* il ginocchio piu' piegato: di profilo il lettore a volte scambia le gambe, cosi' non importa */
  ginocchio: { f: W => Math.max(ginocchio(W, 23, 25, 27), ginocchio(W, 24, 26, 28)), servono: [23, 24, 25, 26, 27, 28], uno: 1 },
  spalle: { f: W => medie(fra(sub(W[23], W[11]), sub(W[13], W[11])), fra(sub(W[24], W[12]), sub(W[14], W[12]))), servono: [11, 12, 13, 14, 23, 24], uno: 1 },
  pinza: { f: W => { const t = sub(mid(W[11], W[12]), mid(W[23], W[24])); return medie(fra(t, sub(W[25], W[23])), fra(t, sub(W[26], W[24]))); }, servono: [11, 12, 23, 24, 25, 26], uno: 1 },
  accosciata: { f: W => medie(ginocchio(W, 23, 25, 27), ginocchio(W, 24, 26, 28)), servono: [23, 24, 25, 26, 27, 28], uno: 1 } };
const REGOLE = { costo: 45, vis: .45, fianco: 60, fronte: 32, tenuta: 500, salto: 60, accordo: 12 };
/* di quanto la persona e' girata: 0 = di fronte (o di spalle), 90 = di profilo */
function girata(W) { const x = [0, 1, 2].map(k => W[23][k] - W[24][k] + W[11][k] - W[12][k]); return Math.atan2(Math.abs(x[2]), Math.hypot(x[0], x[1])) * G; }
/* m = { k, piano, vista, piu }; ossa = proporzioni della persona, o null */
function sessione(m, lato, asp, ossa, regole) {
  const R = Object.assign({}, REGOLE, regole), A = ANGOLI[m.k], piu = m.piu !== false, B = []; let q = null, massimo = null, buone = 0, tutte = 0, ult = null;
  const serve = A.servono;
  function dai(r, t) {
    tutte++; if (!r) { q = null; B.length = 0; return { valida: false, perche: 'vedo', massimo, nuovo: false }; }
    const s = Sk.adatta(r, asp, ossa, m.piano, q); q = s.q; const x = A.f(s.w, lato), v = girata(s.w); let perche = null;
    /* di profilo il lato lontano e' nascosto: basta che se ne veda bene uno */
    const vis = p => r.l[p][3], S = serve.filter(p => p % 2 === 1).map(vis), D = serve.filter(p => p % 2 === 0).map(vis), min = a => a.length ? Math.min(...a) : 1, V = A.uno ? Math.max(min(S), min(D)) : Math.min(min(S), min(D));
    if (m.vista === 'fianco' && v < R.fianco) perche = 'fianco'; else if (m.vista === 'fronte' && v > R.fronte) perche = 'fronte'; else if (V < R.vis) perche = 'coperto'; else if (s.costo > R.costo) perche = 'incerto'; else if (ult !== null && t - ult.t < 260 && Math.abs(x - ult.x) > R.salto) perche = 'salto';
    if (perche !== 'salto') ult = { x, t }; else ult = { x, t: t - 100 };
    if (perche) { if (perche !== 'salto' || B.length > 3) B.length = 0; return { valida: false, perche, angolo: x, vista: v, costo: s.costo, w: s.w, massimo, nuovo: false }; }
    buone++; B.push([t, x]); while (B.length > 2 && t - B[1][0] >= R.tenuta) B.shift(); let nuovo = false;
    if (t - B[0][0] >= R.tenuta) { const F = B.map(b => b[1]).sort((a, b) => a - b), h = piu ? F[Math.floor(F.length * .2)] : F[Math.ceil(F.length * .8) - 1]; if (massimo === null || (piu ? h > massimo : h < massimo)) { nuovo = massimo === null || Math.abs(h - massimo) >= 2; massimo = h; } }
    return { valida: true, perche: null, angolo: x, vista: v, costo: s.costo, w: s.w, massimo, nuovo };
  }
  return { dai, fine: () => ({ massimo: massimo === null ? null : Math.round(massimo), buone, tutte }) };
}
/* un'immagine ferma, letta da un altro lettore */
function ferma(r, m, asp, ossa) { if (!r) return null; const s = Sk.adatta(r, asp, ossa, m.piano); return ANGOLI[m.k].f(s.w); }
/* due lettori sullo stesso massimo: se concordano vale la media, altrimenti la misura e' dubbia e non si salva (sul banco: strumenti/banco/README.md) */
function giudica(vivo, pesanti) { const P = pesanti.filter(Number.isFinite).sort((a, b) => a - b), h = P.length ? P[P.length >> 1] : null; if (vivo === null) return null; if (h === null) return { valore: Math.round(vivo), vivo: Math.round(vivo), controllo: null, esito: 'una' }; return Math.abs(vivo - h) <= REGOLE.accordo ? { valore: Math.round((vivo + h) / 2), vivo: Math.round(vivo), controllo: Math.round(h), esito: 'sicura' } : { valore: null, vivo: Math.round(vivo), controllo: Math.round(h), esito: 'dubbia' }; }
/* oscillazione in equilibrio: quanto si muove, in gradi, la linea dal piede d'appoggio al bacino e quella del busto (nell'immagine, dove la lettura e' precisa) */
function oscillazione(L, asp) { const A = [], B = []; for (const r of L) { if (!r) continue; const p = i => [r.l[i][0] * asp, r.l[i][1]], c = p(27)[1] > p(28)[1] ? p(27) : p(28), an = [(p(23)[0] + p(24)[0]) / 2, (p(23)[1] + p(24)[1]) / 2], sp = [(p(11)[0] + p(12)[0]) / 2, (p(11)[1] + p(12)[1]) / 2]; A.push(Math.atan2(an[0] - c[0], c[1] - an[1]) * G); B.push(Math.atan2(sp[0] - an[0], an[1] - sp[1]) * G); } if (A.length < 20) return null; const w = V => { const b = [...V].sort((x, y) => x - y); return b[Math.floor(b.length * .95)] - b[Math.floor(b.length * .05)]; }; return Math.round((w(A) + w(B)) / 2 * 10) / 10; }
const API = { sessione, ferma, giudica, oscillazione, girata, ANGOLI, REGOLE }; if (typeof module !== 'undefined') module.exports = API; else radice.Misuratore = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
