/* scheletro.js — il modello del corpo: busto rigido, anche e spalle a tre gradi di liberta', ginocchia e gomiti a cerniera, ossa di lunghezza fissa
   (quelle della persona). Si cerca la posizione che spiega i punti visti nell'immagine: li' il lettore e' preciso, nella profondita' no.
   Se si sa che movimento e' (sagittale, frontale, seduto a gambe aperte...) il modello lo usa per togliere le ambiguita'.
   Ingresso: lettura { l:[33×[x,y,z,visibilita']], w:[33×[x,y,z] metri] }, asp = larghezza/altezza dell'immagine.
   Uscita: angoli anatomici in gradi, punti in 3D e incertezza. Banco di prova con angoli noti: strumenti/banco/ */
(function (radice) {
'use strict';
const G = 180 / Math.PI, P = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
/* proporzioni medie, in lunghezze di busto (centro spalle - centro bacino = 1), nelle giunture del lettore; la taratura le sostituisce */
const MEDIE = { spalle: .68, bacino: .40, braccio: .56, avambraccio: .50, coscia: .82, stinco: .82 };
/* parametri: 0-2 rotazione del busto (vettore), 3-5 posizione del bacino, 6 torsione delle spalle, poi per lato (S, D):
   spalla flessione, apertura, rotazione, gomito; anca flessione, apertura, rotazione, ginocchio */
const NP = 23, NOMI = ['r0', 'r1', 'r2', 'x', 'y', 'z', 'torsione', ...['S', 'D'].flatMap(l => ['spaFle', 'spaApr', 'spaRot', 'gomito'].map(k => k + l)), ...['S', 'D'].flatMap(l => ['ancFle', 'ancApr', 'ancRot', 'ginocchio'].map(k => k + l))], IP = Object.fromEntries(NOMI.map((k, i) => [k, i]));
/* da dove parte ogni angolo e quanto puo' allontanarsene: [centro, larghezza] in gradi. Sono larghi: servono a dire che cosa e' umano */
const UMANO = { torsione: [0, 12], spaFle: [40, 90], spaApr: [15, 40], spaRot: [0, 50], gomito: [30, 60], ancFle: [35, 65], ancApr: [8, 22], ancRot: [0, 25], ginocchio: [35, 60] };
const LIMITI = { gomito: [-5, 160], ginocchio: [-6, 165], ancFle: [-45, 145], ancApr: [-35, 92], spaFle: [-70, 200], spaApr: [-50, 180] };
/* che cosa si sa di un movimento: solo i centri e le larghezze che cambiano */
const PIANI = {
  sagittale: { ancApr: [4, 8], ancRot: [0, 12], spaApr: [6, 10], spaRot: [0, 25], torsione: [0, 7] },
  braccia: { ancApr: [4, 7], ancRot: [0, 10], ancFle: [0, 9], ginocchio: [3, 6], spaApr: [5, 9], spaFle: [145, 45], spaRot: [0, 40], gomito: [6, 12], torsione: [0, 6] },
  frontale: { ancFle: [0, 9], ancRot: [0, 14], ginocchio: [3, 7], ancApr: [25, 40], torsione: [0, 7] },
  seduto: { ancFle: [82, 14], ancApr: [40, 35], ancRot: [0, 25], ginocchio: [6, 9], torsione: [0, 8] },
  pinza: { ancApr: [4, 8], ancRot: [0, 12], ginocchio: [5, 8], ancFle: [110, 45], torsione: [0, 6] },
  accosciata: { ancApr: [15, 14], ancRot: [0, 16], ancFle: [75, 40], ginocchio: [85, 45], torsione: [0, 6], simmetria: 6 },
  gamba: { ancApr: [4, 8], ancRot: [0, 12], ginocchio: [5, 60], torsione: [0, 6] },
  braccio: { ancApr: [4, 7], ancFle: [0, 9], ginocchio: [3, 6], spaApr: [8, 9], spaRot: [0, 14], torsione: [0, 6] } };
const K0 = { focale: .83, px: .012, prof: .30, giri: 25 };
const X = new Float64Array(36);
/* posizione delle 12 giunture (spazio della fotocamera: x a destra, y in giu', z lontano) */
function posa(q, B, o = X) {
  const a = q[0], b = q[1], c = q[2], t = Math.hypot(a, b, c), s = t > 1e-9 ? Math.sin(t) / t : 1, k = t > 1e-9 ? (1 - Math.cos(t)) / t / t : .5;
  /* colonne della rotazione: x = sinistra della persona, y = su, z = avanti */
  const R = [1 - k * (b * b + c * c), k * a * b - s * c, k * a * c + s * b, k * a * b + s * c, 1 - k * (a * a + c * c), k * b * c - s * a, k * a * c - s * b, k * b * c + s * a, 1 - k * (a * a + b * b)];
  const put = (i, x, y, z) => { o[i] = q[3] + R[0] * x + R[1] * y + R[2] * z; o[i + 1] = q[4] + R[3] * x + R[4] * y + R[5] * z; o[i + 2] = q[5] + R[6] * x + R[7] * y + R[8] * z; };
  const ct = Math.cos(q[6]) * B.spalle / 2, st = Math.sin(q[6]) * B.spalle / 2;
  for (let l = 0; l < 2; l++) { const g = l ? -1 : 1;
    const arto = (j, x, y, z, L1, L2, su, giu, piega) => { const f = q[j], e = q[j + 1], ro = q[j + 2], h = q[j + 3], cf = Math.cos(f), sf = Math.sin(f), ce = Math.cos(e), se = Math.sin(e), dx = g * se, dy = -cf * ce, dz = sf * ce;
      const vx = 0, vy = sf, vz = cf;                                    /* davanti all'osso, nel piano sagittale */
      const ux = dy * vz - dz * vy, uy = dz * vx - dx * vz, uz = dx * vy - dy * vx, cr = Math.cos(ro), sr = Math.sin(ro) * g;   /* di lato, per la rotazione dell'osso su se stesso */
      const px = vx * cr + ux * sr, py = vy * cr + uy * sr, pz = vz * cr + uz * sr, ch = Math.cos(h), sh = Math.sin(h) * piega;
      const ex = x + dx * L1, ey = y + dy * L1, ez = z + dz * L1; put(su, ex, ey, ez); put(giu, ex + (dx * ch + px * sh) * L2, ey + (dy * ch + py * sh) * L2, ez + (dz * ch + pz * sh) * L2); };
    put(l * 3, g * ct, 1, g * st); put(18 + l * 3, g * B.bacino / 2, 0, 0);
    arto(7 + l * 4, g * ct, 1, g * st, B.braccio, B.avambraccio, 6 + l * 3, 12 + l * 3, 1); arto(15 + l * 4, g * B.bacino / 2, 0, 0, B.coscia, B.stinco, 24 + l * 3, 30 + l * 3, -1); }
  return o;
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]) || 1e-9, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], uni = a => { const l = len(a); return [a[0] / l, a[1] / l, a[2] / l]; };
/* dai punti in 3D agli angoli del modello (punto di partenza) */
function daPunti(w) {
  const q = new Float64Array(NP), y = uni(sub(mid(w[11], w[12]), mid(w[23], w[24]))); let x = sub(w[23], w[24]); { const s = sub(w[11], w[12]); x = [x[0] + s[0], x[1] + s[1], x[2] + s[2]]; } { const d = dot(x, y); x = uni([x[0] - d * y[0], x[1] - d * y[1], x[2] - d * y[2]]); } const z = cross(x, y);
  /* R colonne x,y,z -> vettore di rotazione */
  const tr = x[0] + y[1] + z[2], a = Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2))), v = [y[2] - z[1], z[0] - x[2], x[1] - y[0]], s = 2 * Math.sin(a); if (Math.PI - a < .02) { const M = [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]], d = [0, 1, 2].map(i => Math.sqrt(Math.max(0, (M[i][i] + 1) / 2))), i = d.indexOf(Math.max(...d)), n = d.map((e, j) => j === i ? e : (M[i][j] + M[j][i]) / 4 / d[i]); for (let j = 0; j < 3; j++) q[j] = n[j] * a; } else for (let j = 0; j < 3; j++) q[j] = a < 1e-6 ? 0 : v[j] / s * a;
  const loc = d => [dot(d, x), dot(d, y), dot(d, z)];
  for (let l = 0; l < 2; l++) { const g = l ? -1 : 1; for (const [j, A, B, C, pg] of [[7, 11, 13, 15, 1], [15, 23, 25, 27, -1]]) { const u = uni(loc(sub(w[B + l], w[A + l]))), h = uni(loc(sub(w[C + l], w[B + l]))), e = Math.asin(Math.max(-1, Math.min(1, u[0] * g))), f = Math.atan2(u[2], -u[1]); q[7 + (j - 7) + l * 4] = f; q[j + l * 4 + 1] = e; const k = Math.acos(Math.max(-1, Math.min(1, dot(u, h)))); q[j + l * 4 + 3] = k; const vv = [0, Math.sin(f), Math.cos(f)], uu = cross(u, vv), p = [h[0] - u[0] * Math.cos(k), h[1] - u[1] * Math.cos(k), h[2] - u[2] * Math.cos(k)]; q[j + l * 4 + 2] = k > .35 ? Math.atan2(dot(p, uu) * pg * g, dot(p, vv) * pg) : 0; } }
  return q;
}
function risolvi(A, b, N) { for (let j = 0; j < N; j++) { let s = A[j * N + j]; for (let k = 0; k < j; k++) s -= A[j * N + k] ** 2; const d = Math.sqrt(Math.max(s, 1e-12)); A[j * N + j] = d; for (let i = j + 1; i < N; i++) { let t = A[i * N + j]; for (let k = 0; k < j; k++) t -= A[i * N + k] * A[j * N + k]; A[i * N + j] = t / d; } } for (let i = 0; i < N; i++) { let t = b[i]; for (let k = 0; k < i; k++) t -= A[i * N + k] * b[k]; b[i] = t / A[i * N + i]; } for (let i = N - 1; i >= 0; i--) { let t = b[i]; for (let k = i + 1; k < N; k++) t -= A[k * N + i] * b[k]; b[i] = t / A[i * N + i]; } return b; }
const busto = w => len(sub(mid(w[11], w[12]), mid(w[23], w[24])));
/* residui: 24 immagine, 12 profondita', 17 priori, 9 limiti, 4 simmetria */
function prepara(r, asp, B, piano, opz) {
  const K = Object.assign({}, K0, opz), f = K.focale * Math.max(1, asp), T = busto(r.w) || .5, u = P.map(p => (r.l[p][0] - .5) * asp / f), v = P.map(p => (r.l[p][1] - .5) / f), vis = P.map(p => Math.max(.15, Math.min(1, r.l[p][3]))), w = P.map(p => r.w[p].map(x => x / T)), wz = (w[6][2] + w[7][2]) / 2;
  const pr = Object.assign({}, UMANO, PIANI[piano] || {}), sim = pr.simmetria, C = new Float64Array(NP), S = new Float64Array(NP); for (let i = 6; i < NP; i++) { const k = NOMI[i].replace(/[SD]$/, ''); C[i] = pr[k][0] / G; S[i] = G / pr[k][1]; }
  const LI = []; for (let i = 6; i < NP; i++) { const l = LIMITI[NOMI[i].replace(/[SD]$/, '')]; if (l) LI.push([i, l[0] / G, l[1] / G]); }
  const M = 36 + 17 + LI.length + (sim ? 4 : 0), sp = K.px / f;
  const res = (q, o) => { posa(q, B); let n = 0; const zm = (X[20] + X[23]) / 2; for (let i = 0; i < 12; i++) { const z = Math.max(.4, X[i * 3 + 2]), s = vis[i] / sp, eu = (X[i * 3] / z - u[i]) * s, ev = (X[i * 3 + 1] / z - v[i]) * s, h = Math.hypot(eu, ev), k = h > 2.5 ? Math.sqrt(2 * 2.5 * h - 6.25) / h : 1; o[n++] = eu * k; o[n++] = ev * k; const d = ((X[i * 3 + 2] - zm) - (w[i][2] - wz)) / K.prof * Math.sqrt(vis[i]); o[n++] = Math.abs(d) > 2 ? Math.sign(d) * Math.sqrt(4 * Math.abs(d) - 4) : d; }
    for (let i = 6; i < NP; i++) o[n++] = (q[i] - C[i]) * S[i]; for (const [i, a, b] of LI) o[n++] = q[i] < a ? (q[i] - a) * G / 4 : q[i] > b ? (q[i] - b) * G / 4 : 0; if (sim) for (let j = 0; j < 4; j++) o[n++] = (q[15 + j] - q[19 + j]) * G / sim; return o; };
  return { M, res, w, u, v, vis };
}
function scendi(Q, q, giri) {
  const { M, res } = Q, r0 = new Float64Array(M), r1 = new Float64Array(M), J = new Float64Array(M * NP); res(q, r0); let c = r0.reduce((s, x) => s + x * x, 0), la = 1e-2, H = null;
  for (let g = 0; g < giri; g++) {
    for (let j = 0; j < NP; j++) { const h = 1e-4, x = q[j]; q[j] = x + h; res(q, r1); q[j] = x; for (let i = 0; i < M; i++) J[i * NP + j] = (r1[i] - r0[i]) / h; }
    H = new Float64Array(NP * NP); const b = new Float64Array(NP); for (let i = 0; i < M; i++) for (let j = 0; j < NP; j++) { const x = J[i * NP + j]; if (!x) continue; b[j] -= x * r0[i]; for (let k = 0; k <= j; k++) H[j * NP + k] += x * J[i * NP + k]; } for (let j = 0; j < NP; j++) for (let k = 0; k < j; k++) H[k * NP + j] = H[j * NP + k];
    let ok = false; for (let t = 0; t < 6; t++) { const A = H.slice(); for (let j = 0; j < NP; j++) A[j * NP + j] += la * (H[j * NP + j] + 1e-6); const d = risolvi(A, b.slice(), NP), n = q.map((x, j) => x + d[j]); if (n[5] < 1) n[5] = 1; res(n, r1); const c1 = r1.reduce((s, x) => s + x * x, 0); if (c1 < c) { const m = c - c1; q = n; r0.set(r1); ok = m > c * 1e-4; c = c1; la = Math.max(1e-5, la / 5); break; } la *= 6; } if (!ok) break;
  }
  return { q, c, H };
}
const scambia = r => { const g = L => { const o = L.slice(); for (const [a, b] of [[23, 24], [25, 26], [27, 28]]) { o[a] = L[b]; o[b] = L[a]; } return o; }; return { l: g(r.l), w: r.w }; };
/* una lettura -> la posizione piu' probabile. prima = parametri del fotogramma precedente */
function adatta(r, asp, B, piano, prima, opz) {
  B = B || MEDIE; const Q = prepara(r, asp, B, piano, opz), T = busto(r.w) || .5, K = Object.assign({}, K0, opz), partenze = [];
  const metti = q => { /* distanza che spiega l'immagine */ posa(Object.assign(q, { 3: 0, 4: 0, 5: 0 }), B); const S = new Float64Array(9), y = [0, 0, 0]; for (let i = 0; i < 12; i++) for (const [a, e] of [[0, Q.u[i]], [1, Q.v[i]]]) { const R = [a ? 0 : 1, a, -e], t = e * X[i * 3 + 2] - X[i * 3 + a]; for (let j = 0; j < 3; j++) { y[j] += Q.vis[i] * R[j] * t; for (let k = 0; k < 3; k++) S[j * 3 + k] += Q.vis[i] * R[j] * R[k]; } } for (let j = 0; j < 3; j++) S[j * 4] += 1e-9; const t = risolvi(S, y, 3); q[3] = t[0]; q[4] = t[1]; q[5] = t[2] > 1.5 ? t[2] : 4; return q; };
  if (prima) partenze.push(prima.slice()); const q0 = daPunti(r.w); partenze.push(metti(q0.slice()));
  if (!prima && PIANI[piano]) { /* anche dalle posizioni tipiche del movimento, cosi' non resta nel minimo sbagliato */ for (const k of [-1, .6]) { const q = q0.slice(), pr = Object.assign({}, UMANO, PIANI[piano]); for (let i = 6; i < NP; i++) { const [c, s] = pr[NOMI[i].replace(/[SD]$/, '')]; q[i] = (c + (s > 25 ? k * s : 0)) / G; } partenze.push(metti(q)); } }
  let best = null; for (const q of partenze) { const s = scendi(Q, Float64Array.from(q), K.giri); if (!best || s.c < best.c) best = s; }
  const W = Array.from({ length: 33 }, (_, i) => r.w[i].slice()), c = [best.q[3], best.q[4], best.q[5]]; posa(best.q, B); P.forEach((p, i) => { W[p] = [0, 1, 2].map(k => (X[i * 3 + k] - c[k]) * T); });
  const o = { q: best.q, costo: best.c, w: W, H: best.H }; return o;
}
/* incertezza (gradi) di una grandezza f(punti): dalla curvatura del minimo */
function incerto(s, B, f) { const I = new Float64Array(NP * NP), H = s.H; for (let j = 0; j < NP; j++) { const e = new Float64Array(NP); e[j] = 1; const A = H.slice(); for (let i = 0; i < NP; i++) A[i * NP + i] += 1e-6; risolvi(A, e, NP); for (let i = 0; i < NP; i++) I[i * NP + j] = e[i]; }
  const W = q => { posa(q, B || MEDIE); const o = {}; P.forEach((p, i) => { o[p] = [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]]; }); return o; }, f0 = f(W(s.q)), g = new Float64Array(NP); for (let j = 0; j < NP; j++) { const q = s.q.slice(); q[j] += 1e-3; g[j] = (f(W(q)) - f0) / 1e-3; } let v = 0; for (let i = 0; i < NP; i++) for (let j = 0; j < NP; j++) v += g[i] * I[i * NP + j] * g[j]; return Math.sqrt(Math.max(0, v)); }
/* taratura: dalle letture a braccia aperte, di fronte, le proporzioni della persona. Usa l'immagine, non la profondita' */
function tara(letture, asp) { const V = {}, add = (k, a) => (V[k] = V[k] || []).push(a); for (const r of letture) { const p = i => [r.l[i][0] * asp, r.l[i][1], 0], T = len(sub(mid(p(11), p(12)), mid(p(23), p(24)))); for (const [k, a, b] of [['spalle', 11, 12], ['bacino', 23, 24], ['braccio', 11, 13], ['braccio', 12, 14], ['avambraccio', 13, 15], ['avambraccio', 14, 16], ['coscia', 23, 25], ['coscia', 24, 26], ['stinco', 25, 27], ['stinco', 26, 28]]) add(k, len(sub(p(a), p(b))) / T); }
  const o = {}; for (const k in MEDIE) { const b = (V[k] || []).filter(Number.isFinite).sort((x, y) => x - y), m = b.length ? b[b.length >> 1] : MEDIE[k]; o[k] = Math.max(MEDIE[k] * .7, Math.min(MEDIE[k] * 1.4, m)); } return o; }
const API = { adatta, incerto, tara, daPunti, posa, scambia, PIANI, MEDIE, NOMI, IP, P, K0 }; if (typeof module !== 'undefined') module.exports = API; else radice.Scheletro = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
