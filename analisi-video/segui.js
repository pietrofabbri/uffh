/* segui.js — l'omino come maestro. Dalle pose 3D di una prova (test-iniziale/pose.js) ricava da solo che cosa deve fare ogni parte del corpo,
   poi confronta il corpo letto dalla fotocamera: chi e' a posto (verde), chi no (rosso) e che cosa dire; conta le ripetizioni e i secondi.
   Non serve nessun video d'esempio. Ingresso: 33 punti in metri di MediaPipe (y verso il basso). */
(function (radice) {
'use strict';
const G = 180 / Math.PI, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]) || 1e-9;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], fra = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b) / len(a) / len(b)))) * G, med = a => { const b = a.filter(Number.isFinite).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : NaN; };
/* gom e gin = quanto e' piegato (0 = teso); anc = angolo busto-coscia (180 = aperto); spa, bra, ava, cos, sti = da giu' (0) in su; apr e lar = da di lato (0).
   grandezze: nome, parte del corpo, tolleranza in gradi (misurata su video veri: vedi strumenti/verifica-segui.cjs) */
const GR = [
  ['gomS', 'bs', 32], ['spaS', 'bs', 30], ['braS', 'bs', 30], ['avaS', 'bs', 38], ['aprS', 'bs', 42],
  ['gomD', 'bd', 32], ['spaD', 'bd', 30], ['braD', 'bd', 30], ['avaD', 'bd', 38], ['aprD', 'bd', 42],
  ['ginS', 'gs', 28], ['ancS', 'gs', 28], ['cosS', 'gs', 25], ['stiS', 'gs', 25], ['larS', 'gs', 34],
  ['ginD', 'gd', 28], ['ancD', 'gd', 28], ['cosD', 'gd', 25], ['stiD', 'gd', 25], ['larD', 'gd', 34],
  ['bus', 't', 22], ['pet', 't', 45], ['vis', 'c', 34]];
const N = GR.length, PARTI = { bs: 'braccio sinistro', bd: 'braccio destro', gs: 'gamba sinistra', gd: 'gamba destra', t: 'busto', c: 'testa' };
const GIU = [0, 1, 0];
function misure(W) { /* W: punti 11-16, 23-28 */
  const sp = mid(W[11], W[12]), an = mid(W[23], W[24]), tr = sub(sp, an), as = sub(W[12], W[11]), ab = sub(W[24], W[23]), o = [];
  for (const [s, g, p, a, k, c, f] of [[11, 13, 15, 23, 25, 27, -1], [12, 14, 16, 24, 26, 28, 1]]) {
    const br = sub(W[g], W[s]), av = sub(W[p], W[g]), co = sub(W[k], W[a]), st = sub(W[c], W[k]);
    const B = [fra(br, av), fra(sub(W[a], W[s]), br), fra(br, GIU), fra(av, GIU), fra(br, [as[0] * f, as[1] * f, as[2] * f])], L = [fra(co, st), fra(sub(W[s], W[a]), co), fra(co, GIU), fra(st, GIU), fra(co, [ab[0] * f, ab[1] * f, ab[2] * f])];
    o.push(B, L);
  }
  const n = cross(as, tr); return [...o[0], ...o[2], ...o[1], ...o[3], fra(tr, [0, -1, 0]), 90 - Math.asin(Math.max(-1, Math.min(1, -n[1] / len(n)))) * G, W[0] ? fra(sub(W[0], mid(W[7], W[8])), GIU) : 90];
}
const scambia = m => [...m.slice(5, 10), ...m.slice(0, 5), ...m.slice(15, 20), ...m.slice(10, 15), m[20], m[21], m[22]];
/* scheletro dell'omino -> stessi punti di MediaPipe */
function daOmino(s, viso) { const v = p => [p[0], -p[1], -p[2]], W = []; if (viso) { W[7] = W[8] = [0, 0, 0]; W[0] = v(viso); } for (const [l, a, b, c, d, e, f] of [['L', 11, 13, 15, 23, 25, 27], ['R', 12, 14, 16, 24, 26, 28]]) { W[a] = v(s['s' + l]); W[b] = v(s['gom' + l]); W[c] = v(s['pol' + l]); W[d] = v(s['a' + l]); W[e] = v(s['gin' + l]); W[f] = v(s['cav' + l]); } return W; }
/* una prova -> modello: fasi del ciclo, peso di ogni grandezza lungo il movimento, posizione da tenere */
function modello(anim, MOTO, scheletro) {
  const qd = anim.quadri.map(([p, s, et, re, o]) => ({ p, s, et, re, taglio: o && o.taglio, alza: o && o.alza })), m = MOTO.crea(qd, anim), F = [], n = 48;
  if (anim.tieni !== undefined) { const f = misure(daOmino(scheletro(qd[anim.tieni].p), qd[anim.tieni].p.face)); const f0 = misure(daOmino(scheletro(qd[0].p), qd[0].p.face)); return { tenuta: true, F: [{ f, i: anim.tieni }], inizio: anim.tieni && totale(scarti(f0, f)) > .5 ? f0 : null, vaga: !!anim.tieni && totale(scarti(f0, f)) <= .5, piediOk: totale(scarti(IN_PIEDI, f)) < 1.1 }; }
  for (let i = 0; i < n; i++) { const q = m.posa(m.durata * i / n); F.push({ f: misure(daOmino(scheletro(q.p), q.p.face)), i: q.i, u: i / n }); }
  /* i due istanti piu' lontani: da li' nasce il segnale che conta */
  let best = [0, 0, -1]; const d = (a, b) => { let s = 0; for (let k = 0; k < N; k++) s += ((a[k] - b[k]) / GR[k][2]) ** 2; return s; };
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const x = d(F[i].f, F[j].f); if (x > best[2]) best = [i, j, x]; }
  const A = F[0].f, B = d(A, F[best[0]].f) > d(A, F[best[1]].f) ? F[best[0]].f : F[best[1]].f, w = A.map((a, k) => (B[k] - a) / GR[k][2] ** 2), W = w.reduce((s, x, k) => s + x * (B[k] - A[k]), 0);
  /* meta' ciclo uguale all'altra meta' a specchio? allora il verso non si sceglie */
  let sim = 0; for (let i = 0; i < n; i++) sim += totale(scarti(scambia(F[i].f), F[(i + n / 2) % n].f)) / n; let muove = 0; for (let i = 0; i < n; i++) muove += totale(scarti(F[i].f, F[(i + n / 2) % n].f)) / n;
  const corsa = Math.sqrt(d(A, B)), segn = f => { let s = 0; for (let k = 0; k < N; k++) s += w[k] * (f[k] - A[k]); return s / W; };
  /* il segnale semplice basta se sull'omino stesso conta un giro per giro; altrimenti si seguono le fasi */
  let giri = 0, su = false; for (let i = 0; i < n * 3 + 2; i++) { const x = segn(F[i % n].f); if (!su && x > .6) su = true; else if (su && x < .35) { su = false; giri++; } }
  return { tenuta: false, F, A, B, w, W, invisibile: corsa < 1.2, corsa, durata: m.durata, simmetrico: sim < .2 && muove > sim * 1.5, aFasi: giri !== 3, semplice: qd.length === 2 };
}
/* scarto di ogni parte: 1 = al limite della tolleranza. vis = visibilita' dei punti (facoltativa) */
function scarti(f, t, vis) { const P = {}, C = {}; for (let k = 0; k < N; k++) { const p = GR[k][1], x = Math.abs(f[k] - t[k]) / GR[k][2]; (C[p] ||= []).push(x); } for (const p in C) { if (p === 'c') continue; const s = C[p].sort((a, b) => b - a); P[p] = p === 't' ? Math.max(s[0], s[1] * .8) : Math.max((s[0] + s[1] + s[2]) / 3, s[0] * .8); } return P; }
const PV = { bs: [11, 13, 15], bd: [12, 14, 16], gs: [23, 25, 27], gd: [24, 26, 28], t: [11, 12, 23, 24] };
function visibili(l) { const o = {}; for (const p in PV) o[p] = Math.min(...PV[p].map(i => l[i][3])); return o; }
const totale = (P, v) => { let s = 0, w = 0; for (const p in P) { const q = v ? Math.max(.15, Math.min(1, v[p])) : 1; s += P[p] * q; w += q; } return s / w; };
/* fase piu' vicina, nel verso dritto o a specchio */
function vicino(f, M, v, spec) { let b = null; for (const s of spec === undefined ? [0, 1] : [spec]) { const g = s ? scambia(f) : f, vv = s && v ? { bs: v.bd, bd: v.bs, gs: v.gd, gd: v.gs, t: v.t } : v; for (const x of M.F) { const P = scarti(g, x.f), e = totale(P, vv); if (!b || e < b.e) b = { e, x, P, s, g }; } } return b; }

/* ---- che cosa dire: [quando la grandezza e' troppo grande, quando e' troppo piccola]; # = lato */
const DI = { gom: ['Distendi di più il braccio #', 'Piega di più il gomito #'], spa: ['Abbassa un po\' il braccio #', 'Alza di più il braccio #'], apr: ['Apri di più il braccio # di lato', 'Porta il braccio # più avanti'],
  gin: ['Distendi di più la gamba #', 'Piega di più il ginocchio #'], anc: ['Avvicina di più la coscia # al busto', 'Apri di più l\'anca #'], cos: ['Abbassa un po\' la coscia #', 'Alza di più la coscia #'], lar: ['Ginocchio # più in fuori', 'Ginocchio # più in dentro'], bus: ['Busto più dritto', 'Inclina di più il busto'] };
const DUE = { gom: ['Distendi di più le braccia', 'Piega di più i gomiti'], spa: ['Abbassa un po\' le braccia', 'Alza di più le braccia'], apr: ['Apri di più le braccia di lato', 'Porta le braccia più avanti'], gin: ['Distendi di più le gambe', 'Piega di più le ginocchia'], anc: ['Avvicina di più le cosce al busto', 'Apri di più le anche'], cos: ['Abbassa un po\' le cosce', 'Alza di più le cosce'], lar: ['Ginocchia più in fuori', 'Ginocchia più in dentro'] };
function consiglio(g, t, spec, v, min) { /* g e t nel verso dell'omino; spec = la persona e' a specchio */
  const L = []; for (let k = 0; k < N; k++) { const [n, p, tol] = GR[k], b = n.slice(0, 3); if (!DI[b] || (v && v[p] < .4)) continue; const d = (g[k] - t[k]) / tol, x = Math.abs(d); if (x > min) L.push({ b, l: n[3] || '', x, i: d > 0 ? 0 : 1, p }); }
  if (!L.length) return null; L.sort((a, b) => b.x - a.x); const a = L[0]; if (a.b === 'bus') return { k: 'bus' + a.i, dice: DI.bus[a.i] };
  if (L.some(q => q !== a && q.b === a.b && q.i === a.i)) return { k: a.b + a.i, dice: DUE[a.b][a.i] };
  const sin = (a.l === 'S') !== !!spec, f = /^(gin|spa|gom|apr)$/.test(a.b) && !/gamba/.test(DI[a.b][a.i]); return { k: a.b + a.i + a.l, dice: DI[a.b][a.i].replace('#', sin ? (f || a.b === 'lar' ? 'sinistro' : 'sinistra') : (f || a.b === 'lar' ? 'destro' : 'destra')) };
}
const IN_PIEDI = [5, 12, 8, 10, 80, 5, 12, 8, 10, 80, 5, 172, 5, 5, 86, 5, 172, 5, 5, 86, 4, 90, 90];
const mediano = L => { const o = []; for (let k = 0; k < N; k++) o.push(med(L.map(x => x[k]))); return o; };
/* ---- una prova dal vivo. dai(q, t) con q = { l, w } o null e t in millisecondi */
function sessione(M, opz) {
  const Z = opz || {}, st = { fase: 'cerca', conta: 0, secondi: 0, totale: 0, parti: null, giusto: false, consiglio: null, avviso: null, spec: undefined, segnale: 0, evento: null, tua: false, scarto: null };
  let buf = [], rif = null, daT = 0, okDa = 0, fermoDa = 0, fuoriDa = 0, viaDa = 0, prima = null, acc = 0, su = false, picco = 0, giu = 1, voti = [0, 0], corta = false, fc = null, tc = 0, base = 0, tPrima = 0;
  const inizio = M.tenuta && M.inizio;
  function perso(t) { st.evento = null; st.parti = null; st.giusto = false; if (!viaDa) viaDa = t; const s = (t - viaDa) / 1000; if (st.fase === 'tiene') { st.secondi = Math.max(st.secondi, base + (t - daT) / 1000); if (s > 2) st.avviso = 'Ti vedo male, ma continuo a contare'; } else if (s > 2) st.avviso = 'Non ti vedo: controlla l\'inquadratura'; return st; }
  function dai(q, t) {
    st.evento = null; st.consiglio = null; if (!q || !q.w) return perso(t); const v = visibili(q.l), f0 = misure(q.w); if (f0.some(x => !Number.isFinite(x))) return perso(t); viaDa = 0; st.avviso = null;
    buf.push(f0); if (buf.length > 3) buf.shift(); const f = mediano(buf);
    /* verso: dritto o a specchio, deciso a maggioranza nei primi istanti e poi tenuto */
    const a = vicino(f, M, v, 0), b = vicino(f, M, v, 1); if (st.fase !== 'tiene' && !(st.conta > 0)) { voti[0] = voti[0] * .97 + a.e; voti[1] = voti[1] * .97 + b.e; } const spec = !M.simmetrico && voti[1] < voti[0] ? 1 : 0, x = spec ? b : a, g = x.g, vv = spec ? { bs: v.bd, bd: v.bs, gs: v.gd, gd: v.gs, t: v.t } : v; st.spec = spec; st.scarto = x.e; st.fasi = x.x.i; st.u = x.x.u;
    const mostra = {}; for (const p in x.P) { const q = spec ? { bs: 'bd', bd: 'bs', gs: 'gd', gd: 'gs', t: 't' }[p] : p; mostra[q] = vv[p] < .3 ? 'boh' : x.P[p] < 1 ? 'ok' : x.P[p] < 1.35 ? 'quasi' : 'male'; } st.parti = mostra;
    const visti = Object.values(mostra).filter(p => p !== 'boh'); st.giusto = visti.length >= 2 && visti.every(p => p === 'ok') || (x.e < .62 && Object.entries(x.P).every(([p, y]) => y < 1.1 || vv[p] < .3));
    if (M.tenuta) tieni(f, g, x, vv, t); else if (M.aFasi) perFasi(g, x, vv, t); else giri(g, x, vv, t); return st;
  }
  function tieni(f, g, x, v, t) {
    const mosso = prima ? totale(scarti(f, prima)) : 9; if (!prima || t - tPrima > 1200) { prima = f; tPrima = t; } if (mosso > .55) fermoDa = 0; else if (!fermoDa) fermoDa = t; const fermo = fermoDa ? (t - fermoDa) / 1000 : 0;
    if (st.fase !== 'tiene') {
      const e0 = Math.min(M.piediOk ? 9 : totale(scarti(g, IN_PIEDI)), inizio ? Math.min(totale(scarti(g, inizio)), totale(scarti(scambia(g), inizio))) : 9), sua = x.e < e0 * .95;
      if (x.e < .95 && sua) { if (!okDa) okDa = t; } else okDa = 0;
      const bene = okDa && t - okDa > 500, quasi = sua && ((fermo > 2 && x.e < 1.6) || (fermo > 5 && x.e < 2.6));
      if (bene || quasi || Z.forza) { st.fase = 'tiene'; st.tua = !bene; Z.forza = false; rif = f; daT = t - (bene ? 500 : 1500); base = 0; fuoriDa = 0; st.evento = 'parti'; if (st.tua) st.avviso = 'Conto da adesso: ti dico come avvicinarti all\'omino'; }
      else if (fermo > 1.5 || x.e < 1.8) st.consiglio = consiglio(g, x.x.f, st.spec, v, 1);
      return;
    }
    const d = totale(scarti(f, rif)), via = d > 1.15 && x.e > .95; if (via) { if (!fuoriDa) fuoriDa = t; } else { fuoriDa = 0; if (d < .8) rif = rif.map((r, k) => r * .985 + f[k] * .015); }
    const sec = base + ((fuoriDa || t) - daT) / 1000; st.ora = sec; if (sec > st.secondi) st.secondi = sec;
    if (fuoriDa && t - fuoriDa > 1500) { st.fase = 'cerca'; st.evento = 'lasciata'; st.ultima = sec; st.totale += sec; okDa = fermoDa = 0; prima = null; return; }
    if (!st.giusto) st.consiglio = consiglio(g, x.x.f, st.spec, v, 1.05);
  }
  /* il segnale va da 0 (inizio) a 1 (fondo) sull'omino; ogni persona ha la sua corsa, percio' la soglia si misura su di te */
  const Y = [];
  function giri(g, x, v, t) {
    if (x.e > 2.8) return; /* sta facendo altro: va al telefono, si sistema */
    let s = 0; for (let k = 0; k < N; k++) s += M.w[k] * (g[k] - M.A[k]); s /= M.W; fc = fc === null ? s : fc * .35 + s * .65; s = st.segnale = fc; st.fase = 'corso'; Y.push(s); if (Y.length > 2400) Y.shift();
    const o = Y.slice().sort((a, b) => a - b), corsa = o[Math.floor(o.length * .95)] - o[Math.floor(o.length * .05)], so = Math.max(.2, Math.min(.6, corsa * .45)); st.corsa = corsa;
    let n = 0, dir = 0, hi = Y[0], lo = Y[0], base = Y[0]; for (const y of Y) { if (dir >= 0) { hi = Math.max(hi, y); if (hi - y > so) { if (dir > 0 || hi - base > so) n++; dir = -1; lo = y; } } if (dir <= 0) { lo = Math.min(lo, y); if (y - lo > so) { dir = 1; hi = y; } } }
    if (n > st.conta) { st.conta = n; st.evento = 'giro'; picco = giu = s; } else if (M.semplice) { if (s < giu) { giu = s; picco = s; } picco = Math.max(picco, s); if (picco - giu > .13 && picco - giu < so && picco - s > (picco - giu) * .7) { st.evento = 'corta'; giu = picco = s; } }
    if (!st.giusto && x.e < 1.7) st.consiglio = consiglio(g, x.x.f, st.spec, v, 1.15);
  }
  /* cicli con piu' passaggi: si segue a che punto sei, sempre in avanti; il giro vale se hai toccato tutti e quattro i quarti */
  let uu = 0, quarti = new Set([0]), costi = null, fatto = false;
  function perFasi(g, x, v, t) {
    st.fase = 'corso'; const n = M.F.length, C = M.F.map(q => { let e = totale(scarti(g, q.f), v); e += Math.abs(g[22] - q.f[22]) / 34 * .15; return e; });
    if (!costi) costi = C.map((c, i) => c + Math.min(i, n - i) * .06); else { /* un passo di programmazione dinamica: restare, avanzare, poco indietro */
      const O = costi; costi = C.map((c, i) => { let b = 1e9; for (let j = -5; j <= 1; j++) { const y = O[(i + j + n) % n] + (j === 1 ? .10 : j === 0 ? 0 : -.004 * j); if (y < b) b = y; } return Math.min(b, 1e9) * .93 + c; }); }
    let i = 0; for (let k = 1; k < n; k++) if (costi[k] < costi[i]) i = k; const da = uu, du = ((i - da + n * 1.5) % n) - n / 2; st.u = i / n; st.fasi = M.F[i].i;
    if (du > -n / 4) { const q = Math.floor(i / n * 4); if (du > 0 && !fatto) quarti.add(q); if (quarti.size >= 4 && i > n * .93) { st.conta++; st.evento = 'giro'; quarti = new Set([3]); fatto = true; } else if (da > n * .6 && i < n * .3 && du > 0) { if (quarti.size >= 4 && !fatto) { st.conta++; st.evento = 'giro'; } fatto = false; quarti = new Set([q]); } uu = i; }
    else if (x.e < .8) uu = i;
    const P = scarti(g, M.F[i].f); if (!st.giusto && x.e < 1.7) st.consiglio = consiglio(g, M.F[i].f, st.spec, v, 1.15);
  }
  return { dai, st, forza: () => { Z.forza = true; } };
}
/* angoli da ricordare, in gradi, dalle grandezze di un istante */
const MISURE = { spalle: (m) => (m[1] + m[6]) / 2, pinza: (m) => (m[11] + m[16]) / 2, accosciata: (m) => (m[10] + m[15]) / 2, apertura: (m, W) => fra(sub(W[25], W[23]), sub(W[26], W[24])) };
const API = { MISURE, sessione, consiglio, IN_PIEDI, GR, N, PARTI, misure, scambia, daOmino, modello, scarti, visibili, totale, vicino, med };
if (typeof module !== 'undefined') module.exports = API; else radice.Segui = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
