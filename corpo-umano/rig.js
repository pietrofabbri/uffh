/* rig.js — lo scheletro che si muove. Nessun disegno: dagli angoli delle giunture alle matrici dei segmenti,
   e dalle matrici alla lunghezza di ogni muscolo.
   Assi: +x avanti, +y su, +z destra. Tutto è calcolato per il lato SINISTRO (z<0); per il destro si chiama
   posa(gradi,'R') che restituisce le matrici dello spazio specchiato (si disegna con scala z = -1). */
(function (radice) {
'use strict';
const RAD = Math.PI / 180;
/* matrici affini 3x4 per righe */
const ID = () => [1,0,0,0, 0,1,0,0, 0,0,1,0];
function per(A, B) { const r = new Array(12);
  for (let i = 0; i < 3; i++) { const a = A[i*4], b = A[i*4+1], c = A[i*4+2];
    for (let j = 0; j < 4; j++) r[i*4+j] = a*B[j] + b*B[4+j] + c*B[8+j] + (j === 3 ? A[i*4+3] : 0); } return r; }
function gira(p, u, gradi) {           // rotazione attorno all'asse u per il punto p
  if (!gradi) return ID();
  const n = Math.hypot(u[0],u[1],u[2]), x = u[0]/n, y = u[1]/n, z = u[2]/n, c = Math.cos(gradi*RAD), s = Math.sin(gradi*RAD), k = 1-c;
  const m = [c+x*x*k, x*y*k-z*s, x*z*k+y*s, 0, y*x*k+z*s, c+y*y*k, y*z*k-x*s, 0, z*x*k-y*s, z*y*k+x*s, c+z*z*k, 0];
  for (let i = 0; i < 3; i++) m[i*4+3] = p[i] - (m[i*4]*p[0] + m[i*4+1]*p[1] + m[i*4+2]*p[2]); return m; }
const trasla = (x, y, z) => [1,0,0,x, 0,1,0,y, 0,0,1,z];
const punto = (M, p) => [M[0]*p[0]+M[1]*p[1]+M[2]*p[2]+M[3], M[4]*p[0]+M[5]*p[1]+M[6]*p[2]+M[7], M[8]*p[0]+M[9]*p[1]+M[10]*p[2]+M[11]];
const vett = (M, p) => [M[0]*p[0]+M[1]*p[1]+M[2]*p[2], M[4]*p[0]+M[5]*p[1]+M[6]*p[2], M[8]*p[0]+M[9]*p[1]+M[10]*p[2]];
const croce = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
function media(L) {                    // media pesata di matrici, poi riportata a rotazione
  const r = new Array(12).fill(0); let t = 0; for (const [M, w] of L) { t += w; for (let i = 0; i < 12; i++) r[i] += M[i]*w; }
  for (let i = 0; i < 12; i++) r[i] /= t;
  const a = [r[0],r[4],r[8]], b = [r[1],r[5],r[9]]; let n = Math.hypot(...a); for (let i = 0; i < 3; i++) a[i] /= n;
  const d = a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; for (let i = 0; i < 3; i++) b[i] -= d*a[i]; n = Math.hypot(...b); for (let i = 0; i < 3; i++) b[i] /= n;
  const c = croce(a, b); return [a[0],b[0],c[0],r[3], a[1],b[1],c[1],r[7], a[2],b[2],c[2],r[11]]; }
/* rotazione pura di M, centrata in modo che il punto di riposo p finisca in q */
const con = (R, p, q) => { const m = R.slice(); const v = vett(R, p); m[3] = q[0]-v[0]; m[7] = q[1]-v[1]; m[11] = q[2]-v[2]; return m; };

const X = [1,0,0], Y = [0,1,0], Z = [0,0,1], O = [0,0,0], meno = v => [-v[0],-v[1],-v[2]];
const LOMB = ['L5','L4','L3','L2','L1'], TOR = ['T12','T11','T10','T9','T8','T7','T6','T5','T4','T3','T2','T1'], CER = ['C7','C6','C5','C4','C3','C2','C1'];

function crea(A) {
  const G = A.G, idx = {}; A.seg.forEach((s, i) => idx[s] = i);
  const L = G.manoL, R = G.manoR, P = croce(L, R).map((v, i, a) => (a[0]*G.manoP[0]+a[1]*G.manoP[1]+a[2]*G.manoP[2]) > 0 ? v : -v), LxR = croce(L, R);
  const polDir = (() => { const d = [0,1,2].map(i => G.po2[i]-G.cmc[i]), n = Math.hypot(...d); return d.map(v => v/n); })();
  const polFle = croce(polDir, [0,1,2].map(i => -R[i]*.75 + P[i]*.65)), polAbd = croce(polDir, P);
  const assePro = [0,1,2].map(i => G.ulnT[i]-G.radT[i]);

  /* g: angoli in gradi (e in metri dove detto). Mancante = 0. */
  function posa(g, lato) {
    const s = lato === 'R' ? -1 : 1, v = k => (g[k + (lato||'L')] ?? g[k] ?? 0), M = {};
    const bacino = per(trasla(v('bacX'), v('bacY'), s*v('bacZ')), per(gira([-.03,.87,0], Y, s*v('bacRot')), per(gira([-.03,.87,0], X, -s*v('bacLat')), gira([-.03,.87,0], Z, -v('bacFle')))));
    M.bac = bacino; let T = bacino;
    const passo = (n, f, l, r) => { T = per(T, per(per(gira(G[n], Y, r*s), gira(G[n], X, -l*s)), gira(G[n], Z, -f))); M[n] = T; };
    const tf = v('troFle'), tl = v('troLat'), tr = v('troRot'), cf = v('colFle'), cl = v('colLat'), cr = v('colRot'), ca = v('capFle');
    for (const n of LOMB) passo(n, tf*.62/5, tl*.42/5, tr*.12/5);
    for (const n of TOR) passo(n, tf*.38/12, tl*.58/12, tr*.88/12);
    for (const n of CER) { if (n === 'C1') passo(n, cf*.06, 0, cr*.5); else passo(n, cf*.8/6, cl*.85/6, cr*.45/6); }
    passo('cra', cf*.14 + ca, cl*.15, cr*.05);
    /* gabbia toracica: ogni costa ruota sul proprio collo, lo sterno la segue */
    const re = v('respiro');           // 0 espirato, 1 inspirato
    for (let i = 1; i <= 12; i++) M['cos'+i] = per(M['T'+i], per(gira(G['cos'+i], X, re*(2 + i*.35)), gira(G['cos'+i], G['cos'+i+'Asse'], -re*5.5)));
    M.ste = per(media(TOR.slice(2).map(n => [M[n], 1])), trasla(re*.010, re*.013, 0));
    M.dia = per(media([[M.T9,1],[M.T10,1],[M.T11,1]]), trasla(re*.004, -re*.028, 0));
    for (let i = 1; i <= 3; i++) M['al'+i+'b'] = per(media([[M.ste, 1-i*.25],[M.bac, i*.25]]), trasla(-v('addome')*[.02,.034,.02][i-1] + re*.012, 0, 0));
    const io = v('ioide');
    M.ioi = per(media([[M.C3,1],[M.C4,1],[M.cra,.6]]), trasla(io*.6, io, 0));
    M.lar = per(media([[M.C5,1],[M.C6,1]]), trasla(0, io*.8, 0));
    const ap = v('bocca');
    M.mnd = per(M.cra, per(trasla(v('manAvanti') + ap*.00025, -ap*.00012, 0), gira(G.mnd, Z, -ap)));
    M.occ = per(M.cra, per(gira(G.occ, Y, v('occFuo')), gira(G.occ, Z, v('occSu'))));
    /* cingolo scapolare: la clavicola gira sullo sterno, la scapola scivola sul torace */
    const el = v('scaEle'), pr = v('scaPro'), up = v('scaSu');
    M.cla = per(M.ste, per(gira(G.sc, Y, -pr + up*.2), gira(G.sc, X, el + up*.17)));
    const Rs = per(per(M.ste, gira(O, Y, -pr*1.05)), gira(O, G.scaN, up));
    M.sca = con(Rs, G.ac, punto(M.cla, G.ac));
    /* spalla: l'omero è dato rispetto al torace; la scapola fa la sua parte con scaSu */
    const Ro = per(per(per(per(M.ste, gira(O, Y, -v('spaAor'))), gira(O, X, v('spaAbd'))), gira(O, Z, v('spaFle'))), gira(O, Y, v('spaRot')));
    M.ome = con(Ro, G.spalla, punto(M.sca, G.spalla));
    M.uln = per(M.ome, gira(G.gom, G.gomAsse, v('gomFle')));
    M.rad = per(M.uln, gira(G.radT, assePro, v('avaPro')));
    M.man = per(M.rad, per(gira(G.pol, LxR, v('polRad')), gira(G.pol, meno(R), v('polFle'))));
    const df = v('ditFle'), dn = v('ditNoc'), ap2 = v('ditApr');
    for (let i = 2; i <= 5; i++) {
      const a = per(M.man, per(gira(G['d'+i+'a'], LxR, ap2*[1,.05,-.8,-1.4][i-2]), gira(G['d'+i+'a'], meno(R), df*.8 + dn))); M['d'+i+'a'] = a;
      const b = per(a, gira(G['d'+i+'b'], meno(R), Math.max(df, -4) + v('ditPip'))); M['d'+i+'b'] = b; M['d'+i+'c'] = per(b, gira(G['d'+i+'c'], meno(R), df > 0 ? df*.7 : df*.3)); }
    const pf = v('polliceFle'), po = v('polliceOpp');
    M.mc1 = per(M.man, per(per(gira(G.cmc, polAbd, v('polliceAbd') + po*.9), gira(G.cmc, polFle, pf*.3 + po*.75 + v('polliceAdd'))), gira(G.cmc, polDir, -po*.6)));
    M.po1 = per(M.mc1, gira(G.po1, polFle, pf*.7 + po*.4)); M.po2 = per(M.po1, gira(G.po2, polFle, pf + po*.2));
    /* arto inferiore */
    M.fem = per(M.bac, per(per(gira(G.anca, Z, v('ancaFle')), gira(G.anca, X, v('ancaAbd'))), gira(G.anca, Y, v('ancaRot'))));
    const k = v('ginFle');
    M.tib = per(M.fem, per(gira(G.gin, meno(G.ginAsse), k), gira(G.gin, Y, v('ginRot'))));
    M.rot = per(M.fem, gira(G.gin, meno(G.ginAsse), k*.86));
    M.tal = per(M.tib, gira(G.cav, G.cavAsse, v('cavDor')));
    M.pie = per(M.tal, gira(G.sub, meno(G.subAsse), v('pieInv')));
    const dp = v('ditapEst'), ad = v('ditapApr'), ae = v('allEst');
    for (let i = 2; i <= 5; i++) { M['f'+i+'a'] = per(M.pie, per(gira(G['f'+i+'a'], Y, ad*[0,.6,1.1,1.6][i-2]), gira(G['f'+i+'a'], Z, dp))); M['f'+i+'b'] = per(M['f'+i+'a'], gira(G['f'+i+'b'], Z, dp > 0 ? dp*.1 : dp)); }
    M.al1 = per(M.pie, per(gira(G.al1, Y, -v('allAbd')), gira(G.al1, Z, ae))); M.al2 = per(M.al1, gira(G.al2, Z, ae > 0 ? ae*.1 : ae));
    return M;
  }

  /* --- muscoli: lunghezza e scorrimento lungo la fibra --- */
  const N = A.muscoli.length, K = A.K, Q = A.M, leggi = (b, T) => { const s = typeof atob === 'function' ? atob(b) : Buffer.from(b, 'base64').toString('binary'), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer); };
  const P0 = leggi(A.lin, Int16Array), LI = leggi(A.linI, Uint8Array), LW = leggi(A.linW, Uint8Array), sc = A.scala;
  const nseg = A.seg.length, piatte = new Float64Array(nseg*12);
  function matrici(M, dove) { const d = dove || piatte; for (let i = 0; i < nseg; i++) { const m = M[A.seg[i]]; for (let j = 0; j < 12; j++) d[i*12+j] = m[j]; } return d; }
  /* I nodi di una linea di fibra: prima seguono la pelle (pesi sulle ossa); poi i tratti "a corda" si tendono tra i
     loro due estremi conservando la curva che hanno a riposo; infine il ventre si accorcia e i tendini scorrono. */
  const pelle = new Float64Array(Q*3), corda = new Float64Array(Q*3), seg = new Float64Array(Q), F0 = matrici(posa({}), new Float64Array(nseg*12));
  const curve = A.muscoli.map((m, i) => (m.fin || []).map(([a, b]) => { const D = []; for (let k = 0; k < K; k++) { const o = (i*K+k)*Q, d = new Float64Array(Q*3), P = q => [0,1,2].map(c => P0[(o+q)*3+c]*sc), A_ = P(a), B_ = P(b); let t = 0, n = Math.hypot(A_[0]-B_[0], A_[1]-B_[1], A_[2]-B_[2]);
    let lt = 0; const T = [0]; for (let q = a+1; q <= b; q++) { const x = P(q-1), y = P(q); lt += Math.hypot(x[0]-y[0], x[1]-y[1], x[2]-y[2]); T.push(lt); }
    for (let q = a; q <= b; q++) { const x = P(q), f = T[q-a]/(lt||1); for (let c = 0; c < 3; c++) d[q*3+c] = x[c]-(A_[c]+(B_[c]-A_[c])*f); }
    let g = LI[(o+a)*4]; D.push({ d, T: T.map(x => x/(lt||1)), g, n }); } return { a, b, D }; }));
  function fibra(F, m, k) {            // riempie pelle e corda; restituisce la lunghezza
    let o = (m*K+k)*Q;
    for (let q = 0; q < Q; q++, o++) { const x = P0[o*3]*sc, y = P0[o*3+1]*sc, z = P0[o*3+2]*sc; let ax=0, ay=0, az=0, t=0;
      for (let j = 0; j < 4; j++) { const w = LW[o*4+j]; if (!w) continue; const b = LI[o*4+j]*12; t += w;
        ax += w*(F[b]*x+F[b+1]*y+F[b+2]*z+F[b+3]); ay += w*(F[b+4]*x+F[b+5]*y+F[b+6]*z+F[b+7]); az += w*(F[b+8]*x+F[b+9]*y+F[b+10]*z+F[b+11]); }
      pelle[q*3] = ax/t; pelle[q*3+1] = ay/t; pelle[q*3+2] = az/t; }
    corda.set(pelle);
    for (const { a, b, D } of curve[m]) { const { d, T, g, n } = D[k], G_ = g*12, ax = corda[a*3], ay = corda[a*3+1], az = corda[a*3+2], ux = corda[b*3]-ax, uy = corda[b*3+1]-ay, uz = corda[b*3+2]-az, r = Math.min(1.15, Math.hypot(ux, uy, uz)/(n||1));
      for (let q = a+1; q < b; q++) { const f = T[q-a], x = d[q*3]*r, y = d[q*3+1]*r, z = d[q*3+2]*r;
        corda[q*3] = ax+ux*f+F[G_]*x+F[G_+1]*y+F[G_+2]*z; corda[q*3+1] = ay+uy*f+F[G_+4]*x+F[G_+5]*y+F[G_+6]*z; corda[q*3+2] = az+uz*f+F[G_+8]*x+F[G_+9]*y+F[G_+10]*z; } }
    let L = 0; seg[0] = 0; for (let q = 1; q < Q; q++) L += seg[q] = Math.hypot(corda[q*3]-corda[q*3-3], corda[q*3+1]-corda[q*3-2], corda[q*3+2]-corda[q*3-1]);
    return L; }
  function scatola(F, m) {             // ingombro del muscolo nella posa
    const a = [9,9,9], b = [-9,-9,-9]; for (const [x, y, z, s] of A.muscoli[m].est) for (let c = 0; c < 3; c++) { const o = s*12+c*4, v = F[o]*x+F[o+1]*y+F[o+2]*z+F[o+3]; a[c] = Math.min(a[c], v); b[c] = Math.max(b[c], v); } return [a, b]; }
  const linee = (F, m) => { const r = []; for (let k = 0; k < K; k++) r.push(fibra(F, m, k)); return r; };
  const rip = new Float64Array(N*K*Q), tend = new Float64Array(N*Q), Lr = new Float64Array(N*K), LT = new Float64Array(N*K), L0 = new Float64Array(N);
  /* lunghezze di riferimento: di norma la posa anatomica; un altro corpo puo' passare la propria posa in piedi */
  function riferimento(F) { L0.fill(0); LT.fill(0);
    for (let m = 0; m < N; m++) { const te = A.muscoli[m].ten; for (let q = 1; q < Q; q++) tend[m*Q+q] = Math.min(.95, (te[q]+te[q-1])/2);
      for (let k = 0; k < K; k++) { const i = m*K+k; Lr[i] = fibra(F, m, k); L0[m] += Lr[i]/K; for (let q = 1; q < Q; q++) { rip[i*Q+q] = seg[q]; LT[i] += seg[q]*tend[m*Q+q]; } } } }
  riferimento(F0);
  /* Per ogni muscolo in elenco: spostamento di ogni nodo (rispetto alla pelle) e accorciamento locale, in una tabella
     [N*K righe][Q colonne][x, y, z, locale], più il rapporto tra lunghezza attuale e a riposo.
     posto[m] (0..1) accorcia sul posto i muscoli senza ossa da muovere. */
  function muscoli(F, elenco, dove, posto) {
    const r = dove || { rapporto: new Float32Array(N).fill(1), tab: new Float32Array(N*K*Q*4) }, T = r.tab;
    const uno = m => { let somma = 0;
      for (let k = 0; k < K; k++) { const i = m*K+k, L = fibra(F, m, k), ventre = Math.max(Lr[i]-LT[i], Lr[i]*.08); somma += L;
        const giu = posto ? posto[m]*.16*Lr[i] : 0, meta = L-giu, lb = Math.min(1.8, Math.max(.4, (meta-LT[i])/ventre)), corr = meta/(LT[i]+ventre*lb);
        let des = giu*.5, j = 1, da = 0; const riga = i*Q*4;
        for (let q = 0; q < Q; q++) { const t = tend[m*Q+q]; if (q) des += rip[i*Q+q]*(t+(1-t)*lb)*corr;
          while (j < Q-1 && da+seg[j] < des) { da += seg[j]; j++; }
          const f = seg[j] > 1e-9 ? Math.min(1, Math.max(0, (des-da)/seg[j])) : 0, a = (j-1)*3, b = j*3, w = riga+q*4;
          for (let c = 0; c < 3; c++) T[w+c] = corda[a+c]+(corda[b+c]-corda[a+c])*f-pelle[q*3+c];
          T[w+3] = 1+(lb-1)*(1-t); } }
      r.rapporto[m] = somma/K/L0[m]; };
    if (elenco) for (const m of elenco) uno(m); else for (let m = 0; m < N; m++) uno(m);
    return r; }
  return { posa, matrici, muscoli, riferimento, scatola, linee, K, L0, N, Q, idx, punto, vett, per, gira, media, con };
}
const API = { crea };
if (typeof module !== 'undefined') module.exports = API; radice.RIG = API;
})(typeof window !== 'undefined' ? window : globalThis);
