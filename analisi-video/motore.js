/* motore.js — dai 33 punti del corpo (MediaPipe Pose) alle ripetizioni, agli angoli e alle correzioni.
   Ingresso: { w, h, fps, o:[ { l:[33×[x,y,z,visibilita']], w:[33×[x,y,z] metri] } | null ] }.
   Il telefono deve essere dritto: la verticale dell'immagine e' la verticale vera. */
(function (radice) {
'use strict';
const ES = typeof require !== 'undefined' ? require('./esercizi.js') : radice.Esercizi;
const med = a => { const b = a.filter(Number.isFinite).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : NaN; };
const perc = (a, p) => { const b = a.filter(Number.isFinite).sort((x, y) => x - y); if (!b.length) return NaN; const t = p * (b.length - 1), i = Math.floor(t); return b[i] + (b[Math.min(i + 1, b.length - 1)] - b[i]) * (t - i); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]) || 1e-9;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const G = 180 / Math.PI, fra = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b) / len(a) / len(b)))) * G;
const ang = (a, b, c) => fra(sub(a, b), sub(c, b));

/* ---- un fotogramma -> grandezze del corpo (d = destra, s = sinistra del corpo) */
function corpo(f, asp) {
  const W = f.w, L = f.l, I = i => [L[i][0] * asp, L[i][1], 0], v = i => L[i][3];
  const sp = mid(W[11], W[12]), an = mid(W[23], W[24]), tr = sub(sp, an);
  const spI = mid(I(11), I(12)), anI = mid(I(23), I(24)), T = Math.hypot(spI[0] - anI[0], spI[1] - anI[1]);
  const c = { ginS: ang(W[23], W[25], W[27]), ginD: ang(W[24], W[26], W[28]), ancS: ang(W[11], W[23], W[25]), ancD: ang(W[12], W[24], W[26]),
    gomS: ang(W[11], W[13], W[15]), gomD: ang(W[12], W[14], W[16]), spaS: ang(W[23], W[11], W[13]), spaD: ang(W[24], W[12], W[14]),
    linS: ang(W[11], W[23], W[27]), linD: ang(W[12], W[24], W[28]), lgS: ang(W[11], W[23], W[25]), lgD: ang(W[12], W[24], W[26]),
    busto: fra(tr, [0, -1, 0]), petto: 0, cosce: fra(sub(W[25], W[23]), sub(W[26], W[24])),
    cosS: fra(sub(W[25], W[23]), [0, 1, 0]), cosD: fra(sub(W[26], W[24]), [0, 1, 0]), stiS: fra(sub(W[27], W[25]), [0, 1, 0]), stiD: fra(sub(W[28], W[26]), [0, 1, 0]) };
  const n = cross(sub(W[11], W[12]), tr); c.petto = n[1] / len(n);                       /* +1 petto verso terra, -1 verso il cielo */
  const sh = sub(W[11], W[12]), hi = sub(W[23], W[24]); c.torsione = fra(sh, hi) * Math.sign(dot(cross(hi, sh), tr) || 1);
  /* piede: inclinazione tallone -> punta (positivo = tallone alto) */
  const pie = (t, p) => Math.asin(Math.max(-1, Math.min(1, (W[p][1] - W[t][1]) / len(sub(W[p], W[t]))))) * G; c.pieS = pie(29, 31); c.pieD = pie(30, 32);
  c.cavS = ang(W[25], W[27], W[31]); c.cavD = ang(W[26], W[28], W[32]);
  /* altezze, in lunghezze di busto, nel piano dell'immagine */
  c.T = T; c.yA = anI[1]; c.yS = spI[1]; c.xA = anI[0];
  const W3 = i => W[i][1]; const t3 = len(tr); c.maniS = (sp[1] - (W3(15) + W3(16)) / 2) / t3;    /* mani sopra le spalle */
  c.maniP = Math.abs(W3(15) - W3(16)) / t3; c.piediP = Math.abs(W3(27) - W3(28)) / t3; c.piediA = (an[1] - (W3(27) + W3(28)) / 2) / t3;
  c.fianco = (len(sub(W[15], W[27])) - len(sub(W[16], W[28]))) / t3 * 60; c.piediMani = ((W3(15) + W3(16)) / 2 - Math.max(W3(27), W3(28))) / t3;   /* piedi sopra le mani */
  c.passo = len(sub(W[27], W[28])) / t3; c.presa = len(sub(W[15], W[16])) / t3; c.ginSep = len(sub(W[25], W[26])) / t3; c.gomTerra = (W3(13) + W3(14)) / 2 / t3 - (W3(15) + W3(16)) / 2 / t3;
  const gS = len(sub(W[25], W[23])) + len(sub(W[27], W[25])), gD = len(sub(W[26], W[24])) + len(sub(W[28], W[26]));
  c.alt = (Math.max(W3(27), W3(28)) - an[1]) / ((gS + gD) / 2);                          /* bacino: 1 = gambe tese sotto di te, 0 = a terra */
  { const a = I(27)[0], b = I(28)[0]; c.peso = Math.abs(b - a) > T * .45 ? (anI[0] - a) / (b - a) : NaN; }   /* 0 = tutto sulla sinistra, 1 = sulla destra */
  c.mS = [0, 1, 2].map(k => (W[15][k] - sp[k]) / t3); c.mD = [0, 1, 2].map(k => (W[16][k] - sp[k]) / t3); c.pS = [0, 1, 2].map(k => (W[27][k] - an[k]) / t3); c.pD = [0, 1, 2].map(k => (W[28][k] - an[k]) / t3);
  c.naso = (((W3(15) + W3(16)) / 2) - W3(0)) / t3;                                        /* naso sopra le mani */
  c.fronte = Math.abs(sh[0]) / (len(sh) || 1);                                           /* 1 = di fronte, 0 = di lato */
  c.ginF = Math.abs(I(25)[0] - I(26)[0]) / (Math.abs(I(27)[0] - I(28)[0]) + 1e-6);
  const V = k => (v(k[0]) + v(k[1]) + v(k[2])) / 3; c.vGinS = V([23, 25, 27]); c.vGinD = V([24, 26, 28]); c.vGomS = V([11, 13, 15]); c.vGomD = V([12, 14, 16]);
  c.vis = (c.vGinS + c.vGinD + c.vGomS + c.vGomD) / 4; c.vPiedi = (v(27) + v(28)) / 2; c.vTesta = v(0);
  return c;
}
/* coppia destra/sinistra: se un lato e' nascosto conta l'altro */
const cop = (c, a, va) => { const s = c['v' + va + 'S'], d = c['v' + va + 'D']; const ws = Math.max(.02, s - .3), wd = Math.max(.02, d - .3); return (c[a + 'S'] * ws + c[a + 'D'] * wd) / (ws + wd); };

const SEGNALI = {
  ginocchio: c => cop(c, 'gin', 'Gin'), ginocchioMin: c => Math.min(c.ginS, c.ginD),
  /* gamba davanti = quella con il piede piu' in basso */
  ginocchioAvanti: c => c.stiS < c.stiD ? c.ginS : c.ginD,
  anca: c => cop(c, 'anc', 'Gin'), ancaMax: c => Math.max(c.ancS, c.ancD), ancheDiff: c => c.ancS - c.ancD, ginocchiaDiff: c => c.ginS - c.ginD,
  gomito: c => cop(c, 'gom', 'Gom'), gomitiDiff: c => c.gomS - c.gomD, spalle: c => cop(c, 'spa', 'Gom'), busto: c => c.busto,
  gomitoMin: c => Math.min(c.gomS, c.gomD), maniSu: c => c.maniS * 60, maniFianco: c => c.fianco, giro: c => Math.abs(c.torsione),
  linea: c => cop(c, 'lin', 'Gin'), torsione: c => c.torsione, cosce: c => c.cosce,
  petto: c => c.petto * 90, tallone: c => (c.cavS + c.cavD) / 2, talloneMax: c => Math.max(c.cavS, c.cavD)
};
/* media mobile corta dopo una mediana di 3: toglie gli scatti senza accorciare i picchi */
function liscia(a, fps) {
  const n = a.length, b = a.map((x, i) => med([a[Math.max(0, i - 1)], x, a[Math.min(n - 1, i + 1)]])); const r = Math.max(1, Math.round(fps * .13));
  return b.map((_, i) => { let s = 0, k = 0; for (let j = Math.max(0, i - r); j <= Math.min(n - 1, i + r); j++) if (Number.isFinite(b[j])) { const p = r + 1 - Math.abs(i - j); s += b[j] * p; k += p; } return k ? s / k : NaN; });
}
/* ---- ripetizioni: massimi e minimi alternati, con isteresi */
function svolte(y, soglia) {
  const E = []; let dir = 0, iM = 0, im = 0;
  for (let i = 1; i < y.length; i++) {
    if (!Number.isFinite(y[i])) continue;
    if (!(y[i] <= y[iM])) iM = i; if (!(y[i] >= y[im])) im = i;
    if (dir >= 0 && y[iM] - y[i] > soglia) { E.push({ i: iM, t: 1 }); dir = -1; im = i; iM = i; }
    else if (dir <= 0 && y[i] - y[im] > soglia) { E.push({ i: im, t: -1 }); dir = 1; iM = i; im = i; }
  }
  if (dir) { const i = dir > 0 ? iM : im; E.push({ i, t: dir, fine: true }); }
  return E;
}
function ripetizioni(y, fps, es) {
  const p5 = perc(y, .05), p95 = perc(y, .95), e = p95 - p5; if (!(e >= es.amp * .8)) return [];
  const S = svolte(y, Math.max(es.amp * .6, e * .4)), n = y.length, c = (p5 + p95) / 2; let R = [];
  for (let k = 0; k < S.length; k++) {
    const s = S[k], a = S[k - 1], b = S[k + 1], bordo = s.i < 2 || s.i > n - 3;
    if (es.verso !== 'alt' && s.t !== (es.verso === 'max' ? 1 : -1)) continue;
    if (!a && !b) continue;
    if (es.verso === 'alt' && Math.sign(y[s.i] - c) !== s.t) continue;
    const V = [a, b].filter(Boolean).map(q => Math.abs(y[q.i] - y[s.i]));
    R.push({ i: s.i, t: s.i / fps, val: y[s.i], bordo, amp: Math.max(...V), da: a ? a.i : 0, a: b ? b.i : n - 1, lato: es.verso === 'alt' ? (s.t > 0 ? 'd' : 's') : null, chiusa: !s.fine });
  }
  /* un gesto molto piu' corto degli altri e' la messa in posizione o una mezza ripetizione */
  if (R.length > 1) { const m = Math.max(...R.map(r => r.amp)); R = R.filter(r => !r.bordo || r.amp > m * .8); }   /* tagliata dall'inizio o dalla fine del video */
  if (R.length > 2) { const m = med(R.map(r => r.amp)); for (const r of R) r.mezza = r.amp < m * .6; }
  return R;
}
/* ---- posizioni da tenere: condizione vera/falsa sul fotogramma */
const steso = c => c.busto > 60 && c.busto < 120;
const POSE = {
  sediaMuro: c => c.busto < 25 && SEGNALI.ginocchio(c) < 125 && SEGNALI.anca(c) < 130,
  appeso: c => c.maniS > .6 && SEGNALI.gomito(c) > 135 && c.busto < 35,
  verticale: c => c.busto > 145 && SEGNALI.linea(c) > 140,
  plank: c => steso(c) && c.petto > .3 && SEGNALI.linea(c) > 145 && SEGNALI.gomito(c) < 125 && c.maniS < -.15,
  orso: c => steso(c) && c.petto > .3 && SEGNALI.anca(c) < 125 && SEGNALI.ginocchio(c) < 125 && c.maniS < -.5,
  plankInverso: c => c.busto > 35 && c.busto < 95 && c.petto < 0 && SEGNALI.linea(c) > 145 && c.maniS < -.4,
  plankLato: c => c.busto > 40 && c.busto < 100 && Math.abs(c.petto) < .75 && Math.max(c.linS, c.linD) > 145,
  hollow: c => c.petto < -.3 && c.busto > 40 && Math.min(c.cosS, c.cosD) > 80 && SEGNALI.ginocchio(c) > 140,
  superman: c => steso(c) && c.petto > .3 && SEGNALI.anca(c) > 140 && SEGNALI.spalle(c) > 100,
  albero: c => c.busto < 25 && Math.max(c.ginS, c.ginD) > 150 && Math.min(c.ginS, c.ginD) < 100 && c.piediP > .25,
  farfalla: c => c.busto < 40 && Math.max(c.ginS, c.ginD) < 100 && c.cosce > 50 && c.piediA > -.6,
  cane: c => c.busto > 100 && SEGNALI.anca(c) < 125 && SEGNALI.ginocchio(c) > 135 && SEGNALI.spalle(c) > 120,
  dea: c => c.busto < 25 && SEGNALI.ginocchio(c) < 140 && c.passo > 1.1 && Math.abs(c.ginS - c.ginD) < 40,
  guerriero: c => c.busto < 30 && c.passo > 1.3 && Math.max(c.ginS, c.ginD) > 145 && Math.min(c.ginS, c.ginD) < 145 && c.presa > 1.6,
  triangolo: c => c.busto > 35 && c.busto < 110 && SEGNALI.ginocchio(c) > 145 && c.passo > 1 && c.maniP > .9 && c.piediP < .5,
  mezzaluna: c => c.busto > 50 && c.busto < 125 && c.piediP > .8 && c.maniP > .7 && Math.max(c.ginS, c.ginD) > 150,
  /* yoga, altre */
  montagna: c => c.busto < 22 && Math.min(c.ginS, c.ginD) > 150 && c.passo < .75 && SEGNALI.spalle(c) < 60,
  montagnaSu: c => c.busto < 20 && Math.min(c.ginS, c.ginD) > 150 && c.passo < .75 && SEGNALI.spalle(c) > 130,
  sedia: c => c.busto < 78 && SEGNALI.ginocchio(c) < 148 && c.passo < .75 && c.alt > .5 && SEGNALI.spalle(c) > 50,
  cobra: c => c.petto > .1 && c.busto > 8 && c.busto < 80 && SEGNALI.anca(c) > 105 && Math.min(c.cosS, c.cosD) > 60 && c.alt < .45,
  bambino: c => SEGNALI.ginocchio(c) < 75 && SEGNALI.anca(c) < 80 && c.busto > 65 && c.alt < .5,
  gattoMucca: c => steso(c) && c.petto > .3 && SEGNALI.anca(c) > 55 && SEGNALI.anca(c) < 125 && SEGNALI.ginocchio(c) > 55 && SEGNALI.ginocchio(c) < 125 && c.maniS < -.5,
  facile: c => c.busto < 30 && Math.max(c.ginS, c.ginD) < 115 && c.alt < .35 && c.piediA > -.7,
  /* fasi della sequenza Anukalana */
  sole: c => c.busto < 18 && c.passo > .9 && Math.min(c.ginS, c.ginD) > 148 && c.presa > 1.7,
  fianco: c => c.busto > 30 && c.busto < 100 && c.passo > 1.2 && Math.min(c.ginS, c.ginD) < 142 && Math.max(c.ginS, c.ginD) > 142 && c.maniP > .5,
  piediBusto: c => c.busto > 85 && c.passo > .7 && Math.min(c.ginS, c.ginD) > 135 && SEGNALI.anca(c) < 125 && c.maniS < -.4 && c.maniP < .7,
  /* tai chi */
  colonna: c => c.busto < 15 && Math.min(c.ginS, c.ginD) > 130 && c.passo > .25 && c.passo < 1.1 && SEGNALI.gomito(c) < 155 && c.maniS > -.75 && c.maniS < .3 && SEGNALI.spalle(c) > 25,
  cavaliere: c => c.busto < 22 && c.passo > .9 && Math.max(c.ginS, c.ginD) < 152 && Math.abs(c.ginS - c.ginD) < 28,
  arco: c => c.busto < 32 && c.passo > 1 && Math.min(c.ginS, c.ginD) < 142 && Math.max(c.ginS, c.ginD) > 142,
  gallo: c => c.busto < 22 && Math.max(c.ginS, c.ginD) > 140 && c.piediP > .4 && Math.max(c.cosS, c.cosD) > 55 && Math.min(c.ginS, c.ginD) < 130,
  /* calistenia, mobilita' e altre */
  plankAlto: c => steso(c) && c.petto > .3 && SEGNALI.linea(c) > 145 && SEGNALI.gomito(c) > 135 && c.maniS < -.4,
  plancheAvanti: c => c.busto > 65 && c.busto < 120 && c.petto > .3 && SEGNALI.linea(c) > 145 && SEGNALI.gomito(c) > 140 && SEGNALI.spalle(c) < 72 && c.maniS < -.4,
  plancheTuck: c => c.busto > 60 && c.busto < 125 && c.petto > .3 && SEGNALI.ginocchio(c) < 105 && SEGNALI.anca(c) < 100 && c.maniS < -.5 && c.piediMani > .12,
  corvo: c => c.busto > 60 && c.busto < 150 && c.petto > .1 && SEGNALI.ginocchio(c) < 100 && SEGNALI.anca(c) < 100 && c.maniS < -.2 && c.piediMani > .15,
  tuck: c => c.busto < 45 && SEGNALI.anca(c) < 110 && SEGNALI.ginocchio(c) < 115 && SEGNALI.gomito(c) > 140 && c.maniS < -.65 && c.piediMani > .05,
  lsit: c => c.busto < 40 && SEGNALI.anca(c) < 125 && SEGNALI.ginocchio(c) > 140 && SEGNALI.gomito(c) > 135 && c.maniS < -.65 && c.piediMani > .05,
  frontTuck: c => c.busto > 60 && c.busto < 125 && c.petto < -.2 && c.maniS > .4 && SEGNALI.ginocchio(c) < 115,
  front: c => c.busto > 65 && c.busto < 120 && c.petto < -.2 && c.maniS > .4 && SEGNALI.linea(c) > 145,
  locusta: c => steso(c) && c.petto > .3 && SEGNALI.anca(c) > 140 && SEGNALI.spalle(c) < 90,
  barca: c => c.busto > 10 && c.busto < 70 && SEGNALI.anca(c) < 115 && SEGNALI.ginocchio(c) > 125 && c.alt < .2 && c.piediA > .1,
  pinza: c => c.busto > 15 && SEGNALI.anca(c) < 95 && SEGNALI.ginocchio(c) > 140 && c.alt < .35 && Math.min(c.cosS, c.cosD) > 60,
  affondoBasso: c => c.busto < 40 && c.passo > 1 && c.alt < .75 && Math.min(c.ginS, c.ginD) < 125 && Math.max(c.ancS, c.ancD) > 135,
  ponteFermo: c => c.petto < -.1 && c.busto > 90 && SEGNALI.anca(c) > 135 && SEGNALI.ginocchio(c) < 130 && c.maniS > -.4,
  ruota: c => c.petto < 0 && c.busto > 95 && SEGNALI.spalle(c) > 120 && SEGNALI.gomito(c) > 120 && c.maniS < -.3,
  guerriero1: c => c.busto < 32 && c.passo > 1 && Math.min(c.ginS, c.ginD) < 145 && Math.max(c.ginS, c.ginD) > 140 && SEGNALI.spalle(c) > 125,
  guerriero3: c => c.busto > 50 && c.busto < 115 && c.piediP > .7 && Math.min(c.ginS, c.ginD) > 135 && Math.max(c.ancS, c.ancD) > 135 && c.petto > .2,
  /* animal flow */
  bestia: c => steso(c) && c.petto > .3 && SEGNALI.anca(c) < 125 && SEGNALI.ginocchio(c) < 125 && c.maniS < -.5,
  bestiaCarica: c => c.busto > 70 && c.busto < 135 && c.petto > .1 && SEGNALI.ginocchio(c) < 105 && SEGNALI.anca(c) < 95 && SEGNALI.spalle(c) > 115,
  scimmia: c => SEGNALI.ginocchio(c) < 85 && c.busto < 65 && c.alt < .5 && c.alt > .02,
  granchio: c => c.petto < .05 && c.busto > 15 && c.busto < 90 && SEGNALI.ginocchio(c) > 45 && SEGNALI.ginocchio(c) < 130 && SEGNALI.anca(c) < 135 && c.maniS < -.55,
  granchioSu: c => c.petto < -.1 && c.busto > 50 && SEGNALI.anca(c) > 135 && SEGNALI.ginocchio(c) < 130,
  scorpione: c => c.petto > .1 && c.busto > 70 && Math.max(c.ancS, c.ancD) > 145 && c.piediP > .45,
  danzatore: c => c.piediP > .8 && Math.max(c.ginS, c.ginD) > 145 && Math.min(c.ginS, c.ginD) < 135 && c.busto < 80
};
function tenuta(C, fps, posa) {
  const ok = C.map(c => c ? (POSE[posa](c) ? 1 : 0) : NaN); let best = [0, -1], i0 = -1, buco = 0; const B = Math.round(fps * 1.6);
  ok.forEach((v, i) => { if (v === 1) { if (i0 < 0) i0 = i; buco = 0; if (i - i0 > best[1] - best[0]) best = [i0, i]; } else if (i0 >= 0 && ++buco > B) i0 = -1; });
  return best[1] < 0 ? null : { da: best[0], a: best[1], s: (best[1] - best[0] + 1) / fps };
}
/* ---- qualita' del flusso: tai chi, Anukalana, animal flow. Lunghezze in busti, velocita' in busti al secondo. */
const NOMI_POSE = { sole: 'Sole, gambe e braccia aperte', fianco: 'Fianco allungato', guerriero: 'Guerriero II', triangolo: 'Triangolo', piediBusto: 'Busto verso i piedi', cane: 'Cane a testa in giù', plank: 'Plank', cobra: 'Cobra', montagna: 'Montagna', montagnaSu: 'Montagna, braccia in alto', sedia: 'Sedia', bambino: 'Bambino', gattoMucca: 'Quadrupedia', dea: 'Dea', albero: 'Albero',
  colonna: 'Abbracciare l\'albero', cavaliere: 'Passo del cavaliere', arco: 'Passo dell\'arco', gallo: 'Gallo d\'oro su una gamba', bestia: 'Bestia', bestiaCarica: 'Bestia caricata', scimmia: 'Scimmia', granchio: 'Granchio', granchioSu: 'Granchio, bacino su', scorpione: 'Scorpione' };
function flusso(C, fps, fasi) {
  const n = C.length, P = C.filter(Boolean), out = {}; if (P.length < fps * 3) return null;
  const lis = (k, j) => liscia(C.map(c => c ? c[k][j] : NaN), fps), S = {}; for (const k of ['mS', 'mD', 'pS', 'pD']) S[k] = [0, 1, 2].map(j => lis(k, j));
  const vel = k => S[k][0].map((_, i) => { if (!i || i >= n - 1) return NaN; const d = [0, 1, 2].map(j => (S[k][j][i + 1] - S[k][j][i - 1]) * fps / 2); return Math.hypot(...d); });
  const vS = vel('mS'), vD = vel('mD'), vA = vel('pS'), vB = vel('pD'), vP = vA.map((x, i) => Math.max(x, vB[i])), v = vS.map((x, i) => (x + vD[i]) / 2), tutto = v.map((x, i) => x + (Number.isFinite(vP[i]) ? vP[i] : 0));
  const m = perc(v, .5), att = tutto.map(x => x > .12); let buco = 0, pausa = 0; att.forEach((a, i) => { if (!a) buco++; if (a || i === n - 1) { if (buco > fps * .5) pausa += buco; buco = 0; } });
  out.pause = 100 * pausa / n; out.velocita = m; out.scatti = perc(v, .98) / Math.max(.15, m);
  const mob = v.filter(x => Number.isFinite(x) && x > .1), mm = mob.reduce((a, b) => a + b, 0) / (mob.length || 1); out.uniforme = Math.sqrt(mob.reduce((a, b) => a + (b - mm) ** 2, 0) / (mob.length || 1)) / (mm || 1);
  out.ripartenze = svolte(liscia(v, fps), Math.max(.12, m * .5)).filter(e => e.t < 0).length / (n / fps);
  const alt = P.map(c => c.alt); out.altezza = 100 * perc(alt, .5); out.oscilla = 100 * (perc(alt, .9) - perc(alt, .1)); out.busto = perc(P.map(c => c.busto), .5); out.bustoMax = perc(P.map(c => c.busto), .9);
  out.passo = perc(P.map(c => c.passo), .8); out.ampiezza = perc(P.map(c => (Math.hypot(...c.mS) + Math.hypot(...c.mD)) / 2), .8);
  /* strada fatta dalla mano / distanza in linea retta, su finestre di un secondo: 1 = va dritta, di piu' = gira */
  const w = Math.round(fps), R = []; for (const k of ['mS', 'mD']) for (let i = 0; i + w < n; i += w >> 1) { let s = 0; for (let j = i; j < i + w; j++) s += Math.hypot(...[0, 1, 2].map(q => S[k][q][j + 1] - S[k][q][j])); const r = Math.hypot(...[0, 1, 2].map(q => S[k][q][i + w] - S[k][q][i])); if (s > .25) R.push(Math.min(3, s / Math.max(.05, r))); } out.curve = R.length ? med(R) : NaN;
  let lato = 0, tr = 0; const pe = liscia(C.map(c => c ? c.peso : NaN), fps); for (const x of pe) { if (x < .36 && lato !== 1) { if (lato) tr++; lato = 1; } else if (x > .64 && lato !== 2) { if (lato) tr++; lato = 2; } } out.pesi = tr;
  out.durata = n / fps;
  if (fasi) { const e = C.map(c => c ? fasi.find(f => POSE[f](c)) || '' : ''), h = Math.round(fps * .35), E = e.map((_, i) => { const k = {}; for (let j = Math.max(0, i - h); j <= Math.min(n - 1, i + h); j++) k[e[j]] = (k[e[j]] || 0) + 1; return Object.keys(k).sort((a, b) => k[b] - k[a])[0]; });
    const T = []; let i = 0; while (i < n) { let j = i; while (j < n && E[j] === E[i]) j++; if (E[i] && j - i >= fps * .5) { const u = T[T.length - 1]; if (u && u.p === E[i] && i - u.a < fps * .6) u.a = j; else T.push({ p: E[i], da: i, a: j }); } i = j; } out.fasi = T.map(t => ({ p: t.p, nome: NOMI_POSE[t.p] || t.p, t: t.da / fps, s: (t.a - t.da) / fps })); }
  return out;
}
/* cosa si guarda nel flusso; i limiti stanno nel catalogo (prof) */
const FLUSSO = {
  altezza: { nome: 'Altezza del bacino', u: '%', basso: 'sei più basso di quanto chiede questo stile', alto: 'puoi stare più basso sulle gambe', bene: 'altezza giusta' },
  oscilla: { nome: 'Quanto sali e scendi', u: '%', alto: 'il bacino sale e scende: tieni la testa alla stessa quota', bene: 'quota costante' },
  busto: { nome: 'Inclinazione media del busto', u: '°', alto: 'il busto pende: allinea testa, torace e bacino', basso: 'questo stile inclina un po\' il busto in avanti', bene: 'busto come vuole lo stile' },
  uniforme: { nome: 'Variazione di velocità delle mani', u: '×', dec: 2, alto: 'velocità irregolare: cerca lo stesso ritmo dall\'inizio alla fine', basso: 'tutto alla stessa velocità: qui servono anche accelerazioni', bene: 'ritmo giusto' },
  scatti: { nome: 'Punta di velocità rispetto al normale', u: '×', dec: 1, alto: 'ci sono scatti: ammorbidisci le partenze', basso: 'mancano le esplosioni tipiche di questo stile', bene: 'nessuno scatto di troppo' },
  pause: { nome: 'Tempo fermo', u: '%', alto: 'ti fermi tra un movimento e l\'altro: la fine di uno è l\'inizio del prossimo', bene: 'movimento continuo' },
  passo: { nome: 'Ampiezza del passo', u: ' busti', dec: 1, basso: 'passo corto per questo stile', alto: 'passo lungo per questo stile', bene: 'passo adatto' },
  ampiezza: { nome: 'Distanza delle mani dal busto', u: ' busti', dec: 1, alto: 'gesti ampi: qui vanno tenuti vicini al corpo', basso: 'gesti piccoli: apri di più', bene: 'ampiezza adatta' },
  curve: { nome: 'Rotondità delle mani', u: '×', dec: 2, basso: 'le mani vanno dritte: disegna archi e cerchi', bene: 'gesti rotondi' }
};
/* ---- controlli di tecnica: val = misura sulla ripetizione; ok = soglia; dice = correzione.
        solo = inquadratura in cui il controllo vale (f = di fronte, l = di lato) */
const zona = (C, r) => C.slice(Math.max(0, r.i - 1), r.i + 2).filter(Boolean), tutta = (C, r) => C.slice(r.da, r.a + 1).filter(Boolean);
const M = (X, f) => med(X.map(f));
const CONTROLLI = {
  profondita: { nome: 'Ginocchio nel punto più basso', u: '°', val: (C, r) => M(zona(C, r), SEGNALI.ginocchio), ok: x => x <= 105, bene: 'scendi bene', dice: 'scendi di più: le cosce vanno verso la linea del pavimento' },
  profonditaUna: { nome: 'Ginocchio nel punto più basso', u: '°', val: (C, r) => M(zona(C, r), SEGNALI.ginocchioMin), ok: x => x <= 110, bene: 'scendi bene', dice: 'scendi di più con la gamba che lavora' },
  distesoGin: { nome: 'Ginocchia in alto', u: '°', val: (C, r) => perc(tutta(C, r).map(SEGNALI.ginocchio), .92), ok: x => x >= 150, bene: 'torni su del tutto', dice: 'torna su fino a distendere le gambe' },
  busto55: { nome: 'Inclinazione del busto in basso', u: '°', solo: 'l', val: (C, r) => M(zona(C, r), c => c.busto), ok: x => x <= 55, bene: 'busto ben tenuto', dice: 'il busto cade in avanti: petto più alto, peso a metà piede' },
  busto30: { nome: 'Inclinazione del busto in basso', u: '°', solo: 'l', val: (C, r) => M(zona(C, r), c => c.busto), ok: x => x <= 35, bene: 'busto dritto', dice: 'tieni il busto più dritto' },
  bustoDritto: { nome: 'Inclinazione del busto', u: '°', val: (C, r) => M(tutta(C, r), c => c.busto), ok: x => x <= 22, bene: 'busto dritto', dice: 'raddrizza il busto, come se un filo ti tirasse in alto la testa' },
  ginocchiaDentro: { nome: 'Ginocchia rispetto ai piedi', u: '×', solo: 'f', dec: 2, val: (C, r) => M(zona(C, r), c => c.ginF), ok: x => x >= .8, bene: 'ginocchia in linea con i piedi', dice: 'le ginocchia vanno verso l\'interno: spingile in fuori' },
  lati: { nome: 'Differenza tra le due ginocchia', u: '°', solo: 'f', val: (C, r) => M(zona(C, r), c => Math.abs(c.ginS - c.ginD)), ok: x => x <= 20, bene: 'lati pari', dice: 'un ginocchio si piega più dell\'altro: carica i due piedi allo stesso modo' },
  cerniera: { nome: 'Piega dell\'anca', u: '°', val: (C, r) => M(zona(C, r), SEGNALI.anca), ok: x => x <= 125, bene: 'ti pieghi bene dalle anche', dice: 'porta il bacino più indietro' },
  cernieraUna: { nome: 'Inclinazione del busto', u: '°', val: (C, r) => M(zona(C, r), c => c.busto), ok: x => x >= 50, bene: 'arrivi in basso', dice: 'inclinati di più, busto e gamba dietro in linea' },
  ginocchiaMorbide: { nome: 'Ginocchia in basso', u: '°', val: (C, r) => M(zona(C, r), SEGNALI.ginocchio), ok: x => x >= 115, bene: 'ginocchia appena piegate', dice: 'pieghi troppo le ginocchia: diventa uno squat' },
  ancaAperta: { nome: 'Anca in alto', u: '°', val: (C, r) => M(zona(C, r), SEGNALI.ancaMax), ok: x => x >= 150, bene: 'sali fino in fondo', dice: 'sali di più: spalle, bacino e ginocchia in linea' },
  ancaFerma: { nome: 'Anca nel punto più basso', u: '°', val: (C, r) => M(zona(C, r), SEGNALI.anca), ok: x => x >= 140, bene: 'corpo in linea', dice: 'non piegarti dalle anche: scendi tutto d\'un pezzo' },
  profonditaBraccia: { nome: 'Gomito nel punto di sforzo', u: '°', val: (C, r) => M(zona(C, r), SEGNALI.gomito), ok: x => x <= 105, bene: 'arrivi in fondo', dice: 'piega di più i gomiti' },
  distesoGom: { nome: 'Gomiti distesi', u: '°', val: (C, r) => perc(tutta(C, r).map(SEGNALI.gomito), .92), ok: x => x >= 140, bene: 'distendi bene le braccia', dice: 'distendi del tutto le braccia tra una ripetizione e l\'altra' },
  linea: { nome: 'Linea spalle, bacino, caviglie', u: '°', solo: 'l', val: (C, r) => M(tutta(C, r), SEGNALI.linea), ok: x => x >= 155, bene: 'corpo in linea', dice: 'il corpo si spezza al bacino: stringi addome e glutei' },
  lineaGinocchia: { nome: 'Linea spalle, bacino, ginocchia', u: '°', solo: 'l', val: (C, r) => M(tutta(C, r), SEGNALI.anca), ok: x => x >= 145, bene: 'corpo in linea', dice: 'porta il bacino in avanti, in linea con spalle e ginocchia' },
  bacinoAlto: { nome: 'Piega dell\'anca', u: '°', val: (C, r) => M(tutta(C, r), SEGNALI.anca), ok: x => x <= 125, bene: 'bacino alto', dice: 'tieni il bacino più alto' },
  mentoSopra: { nome: 'Gomito in alto', u: '°', val: (C, r) => M(zona(C, r), SEGNALI.gomito), ok: x => x <= 110, bene: 'sali fino in cima', dice: 'sali di più: mento sopra la sbarra' },
  gambeTese: { nome: 'Ginocchia', u: '°', val: (C, r) => M(zona(C, r), SEGNALI.ginocchio), ok: x => x >= 150, bene: 'gambe tese', dice: 'distendi le ginocchia' },
  ginocchiaTese: { nome: 'Ginocchia', u: '°', val: (C, r) => M(zona(C, r), SEGNALI.ginocchio), ok: x => x >= 150, bene: 'gambe tese', dice: 'non aiutarti piegando le ginocchia' }
};

const med2 = (C, i) => C[i] || C[i - 1] || C[i + 1] || {};
const preparati = d => { const asp = d.w / d.h; const C = d.o.map(f => f ? corpo(f, asp) : null); return C; };
function analizza(d, id, da, a) {
  const es = ES.PER_ID[id], fps = d.fps, C = (d.C || preparati(d)).slice(da || 0, a == null ? undefined : a), pres = C.filter(Boolean);
  const out = { es: id, nome: es.nome, tipo: es.tipo, visti: C.length ? pres.length / C.length : 0, avvisi: [], rip: [], ctrl: [] };
  if (pres.length < 3) { out.avvisi.push('Il corpo non si vede abbastanza.'); return out; }
  const fr = med(pres.map(c => c.fronte)); out.inquadratura = fr > .75 ? 'fronte' : fr < .45 ? 'lato' : 'tre quarti';
  const vis = med(pres.map(c => c.vis)); if (out.visti < .8 || vis < .55) out.avvisi.push('Parte del corpo è nascosta o fuori campo: prendi i numeri con prudenza.');
  if (es.tipo === 'flusso') {
    const q = flusso(C, fps, es.fasi); if (!q) { out.avvisi.push('Servono almeno 3 secondi di movimento.'); return out; } out.flusso = q; out.secondi = Math.round(q.durata);
    for (const k in es.prof) { const c = FLUSSO[k], [a, b] = es.prof[k], x = q[k]; if (!Number.isFinite(x)) continue; const giu = a != null && x < a, su = b != null && x > b;
      out.ctrl.push({ id: k, nome: c.nome, val: +x.toFixed(c.dec || 0), u: c.u, buone: +!(giu || su), su: 1, ok: !giu && !su, testo: giu ? c.basso : su ? c.alto : c.bene }); }
    return out;
  }
  if (es.tipo === 's') {
    const t = tenuta(C, fps, es.posa); if (!t) { out.avvisi.push('Non riconosco la posizione da tenere.'); out.secondi = 0; return out; }
    out.secondi = +t.s.toFixed(1); out.rip = [{ i: (t.da + t.a) >> 1, da: t.da, a: t.a }];
  } else {
    const y = liscia(C.map(c => c ? SEGNALI[es.seg](c) : NaN), fps); out.y = y; const Q = ripetizioni(y, fps, es).filter(r => !es.dove || es.dove(med2(C, r.i))); out.rip = Q.filter(r => !r.mezza); out.mezze = Q.length - out.rip.length; out.conta = out.rip.length;
    const T = out.rip.slice(1).map((r, k) => r.t - out.rip[k].t); out.ritmo = T.length ? +med(T).toFixed(1) : null;
    if (es.verso === 'alt') out.latiConta = { s: out.rip.filter(r => r.lato === 's').length, d: out.rip.filter(r => r.lato === 'd').length };
    else if (out.rip.length > 1) { const E = out.rip.map(r => r.val); out.valori = E.map(x => Math.round(x)); }
  }
  for (const k of es.ctrl) {
    const c = CONTROLLI[k]; if (!out.rip.length) break;
    if ((c.solo === 'f' && out.inquadratura !== 'fronte') || (c.solo === 'l' && out.inquadratura === 'fronte')) { out.ctrl.push({ id: k, nome: c.nome, saltato: c.solo === 'f' ? 'si vede solo di fronte' : 'si vede solo di lato' }); continue; }
    const V = out.rip.map(r => c.val(C, r)), buone = V.filter(x => c.ok(x)).length, m = med(V);
    out.ctrl.push({ id: k, nome: c.nome, val: +m.toFixed(c.dec || 0), u: c.u, buone, su: V.length, ok: buone >= V.length * .7, testo: buone >= V.length * .7 ? c.bene : c.dice });
  }
  return out;
}
/* ---- impronta di un esercizio: per ogni grandezza valore basso, centrale, alto e quanto varia */
const OSS = { gMin: c => Math.min(c.ginS, c.ginD), gMax: c => Math.max(c.ginS, c.ginD), aMin: c => Math.min(c.ancS, c.ancD), aMax: c => Math.max(c.ancS, c.ancD),
  eMin: c => Math.min(c.gomS, c.gomD), eMax: c => Math.max(c.gomS, c.gomD), sMin: c => Math.min(c.spaS, c.spaD), sMax: c => Math.max(c.spaS, c.spaD),
  busto: c => c.busto, petto: c => c.petto * 90, maniS: c => c.maniS * 60, maniP: c => c.maniP * 40, piediP: c => c.piediP * 60, piediA: c => c.piediA * 50,
  passo: c => c.passo * 45, presa: c => c.presa * 40, cosce: c => c.cosce, tibMin: c => Math.min(c.stiS, c.stiD), tibMax: c => Math.max(c.stiS, c.stiD), torsione: c => Math.abs(c.torsione), cav: c => (c.cavS + c.cavD) / 2 };
function impronta(C) {
  const P = C.filter(Boolean), v = []; if (!P.length) return null;
  for (const k in OSS) { const x = P.map(OSS[k]), a = perc(x, .1), b = perc(x, .9); v.push(a, b, med(x), (b - a) * 1.2); }
  const alt = (p, q) => perc(P.map(c => Math.abs(c[p] - c[q])), .8); v.push(alt('ginS', 'ginD'), alt('ancS', 'ancD'), alt('gomS', 'gomD'));
  const ys = P.map(c => c.yS / (c.T || 1)); return v.map(x => +(+x).toFixed(1));
}
/* confronto con gli esempi studiati: distanza L1, media dei piu' vicini per esercizio */
function riconosci(C, modelli, ammessi) {
  const v = impronta(C); if (!v) return []; const P = modelli.pesi, D = {};
  for (const m of modelli.es) { if (ammessi && !ammessi(m)) continue; let s = 0; for (let i = 0; i < v.length; i++) s += Math.min(60, Math.abs(v[i] - m.v[i])) * P[i]; (D[m.id] = D[m.id] || []).push(s); }
  const R = Object.entries(D).map(([id, x]) => { x.sort((a, b) => a - b); return { id, d: x.length > 1 ? x[0] * .75 + x[1] * .25 : x[0] }; }).sort((a, b) => a.d - b.d);
  return R;
}
/* ---- video continuo: si cambia esercizio quando si resta fermi in piedi almeno `pausa` secondi */
function tratti(d, pausa) {
  const C = d.C || preparati(d), fps = d.fps, n = C.length, w = Math.round(fps * .4), fermo = new Array(n).fill(false);
  for (let i = 0; i < n; i++) { const c = C[i]; if (!c) { fermo[i] = true; continue; }
    if (c.busto > 22 || Math.min(c.ginS, c.ginD) < 145 || Math.max(c.spaS, c.spaD) > 60) continue;
    const q = C.slice(Math.max(0, i - w), i + w + 1).filter(Boolean), va = k => { const x = q.map(e => e[k]); return Math.max(...x) - Math.min(...x); };
    fermo[i] = va('ginS') < 14 && va('ginD') < 14 && va('gomS') < 25 && va('gomD') < 25 && va('busto') < 8; }
  const P = Math.round(fps * (pausa || 1.6)), T = []; let i = 0, da = 0;
  while (i < n) { if (!fermo[i]) { i++; continue; } let j = i; while (j < n && fermo[j]) j++; if (j - i >= P || i === 0 || j === n) { if (i > da) T.push([da, i]); da = j; } i = j; }
  if (n > da) T.push([da, n]);
  return T.filter(t => t[1] - t[0] >= fps * 2).map(t => [Math.max(0, t[0] - Math.round(fps * .5)), Math.min(n, t[1] + Math.round(fps * .5))]);
}
/* ================= dal vivo =================
   VOCE: frase breve da dire e ossa da colorare (g gambe, b busto, a braccia). */
const VOCE = {
  profondita: ['Scendi di più', 'g'], profonditaUna: ['Scendi di più', 'g'], distesoGin: ['In alto distendi le gambe', 'g'], busto55: ['Petto più alto', 'b'], busto30: ['Busto più dritto', 'b'], bustoDritto: ['Raddrizza il busto', 'b'],
  ginocchiaDentro: ['Ginocchia in fuori', 'g'], lati: ['Carica i due piedi allo stesso modo', 'g'], cerniera: ['Bacino più indietro', 'b'], cernieraUna: ['Inclinati di più', 'b'], ginocchiaMorbide: ['Piega meno le ginocchia', 'g'], ancaAperta: ['Sali di più col bacino', 'bg'], ancaFerma: ['Non piegare le anche', 'b'],
  profonditaBraccia: ['Piega di più i gomiti', 'a'], distesoGom: ['Distendi le braccia', 'a'], linea: ['Bacino in linea', 'b'], lineaGinocchia: ['Porta avanti il bacino', 'b'], bacinoAlto: ['Bacino più alto', 'b'], mentoSopra: ['Sali di più', 'a'], gambeTese: ['Distendi le ginocchia', 'g'], ginocchiaTese: ['Ginocchia tese', 'g'],
  altezza: ['Scendi un po\' sulle gambe', 'g'], oscilla: ['Resta alla stessa altezza', 'g'], busto: ['Busto in asse', 'b'], uniforme: ['Stesso ritmo', 'a'], scatti: ['Più morbido, senza scatti', 'a'], pause: ['Non fermarti, continua a fluire', 'a'], passo: ['Allunga il passo', 'g'], ampiezza: ['Mani più vicine al corpo', 'a'], curve: ['Mani più rotonde', 'a'] };
const VOCE_GIU = { altezza: 'Sali un po\' con il bacino', busto: 'Inclina leggermente il busto', uniforme: 'Varia il ritmo', scatti: 'Aggiungi un\'accelerazione', passo: 'Allunga il passo', ampiezza: 'Apri di più le braccia', curve: 'Mani più rotonde' }, VOCE_SU = { altezza: 'Scendi un po\' sulle gambe', passo: 'Accorcia il passo' };
/* parti confrontate con le foto studiate: [troppo piccolo, troppo grande] */
const PARTI = {
  gMin: { f: c => Math.min(c.ginS, c.ginD), giu: 'Piega meno il ginocchio', su: 'Piega di più il ginocchio', o: 'g', t: 14 }, gMax: { f: c => Math.max(c.ginS, c.ginD), giu: 'Distendi la gamba', su: 'Ammorbidisci il ginocchio', o: 'g', t: 14 },
  aMin: { f: c => Math.min(c.ancS, c.ancD), giu: 'Apri di più l\'anca', su: 'Piega di più all\'anca', o: 'b', t: 16 }, busto: { f: c => c.busto, giu: 'Inclina di più il busto', su: 'Raddrizza il busto', o: 'b', t: 14 },
  sMin: { f: c => Math.min(c.spaS, c.spaD), giu: 'Alza di più le braccia', su: 'Abbassa le braccia', o: 'a', t: 20 }, eMin: { f: c => Math.min(c.gomS, c.gomD), giu: 'Distendi le braccia', su: 'Piega i gomiti', o: 'a', t: 20 }, passo: { f: c => c.passo * 40, giu: 'Allarga i piedi', su: 'Avvicina i piedi', o: 'g', t: 14 } };
const DOPO = ['distesoGin', 'distesoGom'], SUBITO = ['linea', 'lineaGinocchia', 'bacinoAlto', 'bustoDritto', 'busto55', 'busto30', 'ginocchiaDentro'];
const vale = (k, inq) => { const c = CONTROLLI[k]; return !(c.solo === 'f' && inq !== 'fronte') && !(c.solo === 'l' && inq === 'fronte'); };
/* errori visibili in questo istante */
function istante(c, id, inq, rif) {
  const e = ES.PER_ID[id], out = []; if (!c || e.tipo === 'flusso') return out;
  for (const k of e.ctrl) { if ((rif && rif[id]) || !vale(k, inq) || (e.tipo === 'rip' && !SUBITO.includes(k))) continue; if (k === 'ginocchiaDentro' && SEGNALI.ginocchio(c) > 125) continue; if (/busto/.test(k) && e.tipo === 'rip' && SEGNALI.ginocchio(c) > 150) continue;
    const x = CONTROLLI[k].val([c], { i: 0, da: 0, a: 0 }); if (Number.isFinite(x) && !CONTROLLI[k].ok(x)) out.push({ k, dice: VOCE[k][0], ossa: VOCE[k][1], peso: 1 }); }
  const r = rif && rif[id]; if (r) for (const k in PARTI) { const p = PARTI[k], x = p.f(c), [a, b] = r[k], m = k === 'passo' ? 1 : 1; const d = x < a - p.t ? (a - x) : x > b + p.t ? (x - b) : 0; if (d * m > 0) out.push({ k: 'rif-' + k, dice: x < a ? p.giu : p.su, ossa: p.o, peso: 1 + d / 20 }); }
  return out.sort((a, b) => b.peso - a.peso);
}
/* errori della ripetizione k appena chiusa (le distensioni si giudicano su quella prima, quando il ritorno e' completo) */
function giudica(C, rip, k, id, inq) { const e = ES.PER_ID[id], out = []; for (const q of e.ctrl) { if (!vale(q, inq)) continue; const r = rip[DOPO.includes(q) ? k - 1 : k]; if (!r) continue; const x = CONTROLLI[q].val(C, r); if (Number.isFinite(x) && !CONTROLLI[q].ok(x)) out.push({ k: q, dice: VOCE[q][0], ossa: VOCE[q][1] }); } return out; }
function giudicaFlusso(C, fps, id) { const e = ES.PER_ID[id], q = flusso(C, fps, null), out = []; if (!q) return out; for (const k in e.prof) { if (k === 'passo') continue; const [a, b] = e.prof[k], x = q[k]; if (!Number.isFinite(x)) continue; if (a != null && x < a) out.push({ k, dice: VOCE_GIU[k] || VOCE[k][0], ossa: VOCE[k][1] }); else if (b != null && x > b) out.push({ k, dice: VOCE_SU[k] || VOCE[k][0], ossa: VOCE[k][1] }); } return out; }
/* il corpo e' tutto in campo? l = 33 punti dell'immagine */
function campo(l) { if (!l) return 'Non ti vedo'; const dentro = i => l[i][3] > .4 && l[i][0] > .01 && l[i][0] < .99 && l[i][1] > .01 && l[i][1] < .99; const p = dentro(27) || dentro(28), t = dentro(0) || dentro(7) || dentro(8); if (!p && !t) return 'Allontanati dal telefono'; if (!p) return 'Non vedo i piedi: allontanati'; if (!t) return 'Non vedo la testa: allontanati'; const ys = l.map(q => q[1]), xs = l.map(q => q[0]); if (Math.max(Math.max(...ys) - Math.min(...ys), Math.max(...xs) - Math.min(...xs)) < .3) return 'Avvicinati un po\''; return null; }
const API = { VOCE, PARTI, istante, giudica, giudicaFlusso, campo, flusso, FLUSSO, NOMI_POSE, tratti, corpo, preparati, analizza, impronta, riconosci, ripetizioni, liscia, tenuta, SEGNALI, CONTROLLI, POSE, perc, med };
if (typeof module !== 'undefined') module.exports = API; else radice.Motore = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
