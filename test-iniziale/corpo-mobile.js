// Le giunture dell'omino: che cosa puo' fare ogni articolazione, e che cosa no.
//
// Assi: +x avanti, +y alto, +z destra dell'omino. Metri e, nei limiti, gradi.
// Una posa dice dove stanno bacino, mani e piedi. Da li':
//   ginocchio e gomito  sono cerniere: un asse solo, mai piegati di lato, mai oltre il dritto;
//   tibia               ruota sul suo asse solo a ginocchio piegato (a ginocchio teso e' bloccata);
//   caviglia            flette ed estende, inclina poco la pianta, NON ruota: se il piede gira,
//                       gira la gamba dal femore, e quindi il ginocchio guarda dove va il piede;
//   dita del piede      si piegano verso l'alto quando il tallone si stacca;
//   anca                sfera: fletti, apri, ruota, ognuna col suo limite;
//   spalla              omero + scapola e clavicola: circa 2 gradi di omero per 1 di scapola,
//                       percio' a braccia alte la spalla sale e il braccio arriva piu' lontano;
//   avambraccio         il palmo si gira lungo tutto l'avambraccio, non nel polso;
//   polso               flette, estende, inclina poco. Non ruota.
// Dentro questi vincoli resta una liberta' per arto (dove punta il ginocchio o
// il gomito a mano e piede fermi): si sceglie il valore che rispetta i limiti.
var CORPO = { coscia: .44, stinco: .42, braccio: .29, avamb: .26, anca: .1, spalla: .18, schiena: .5 };

// [min, max] in gradi. "cdc" = media uomini 20-44 anni, CDC Normal Joint Range of Motion Study.
// "max" = limite usato qui: e' piu' largo dove il peso del corpo o una pratica di mobilita'
// portano oltre la media (accosciata, loto, mani a terra). Non e' un valore clinico.
var LIMITI = {
  ginocchio: { nome: 'Ginocchio, flessione', max: [-3, 156], cdc: [-1, 138] },
  tibia: { nome: 'Tibia, rotazione', max: [-28, 34] }, // si stringe a ginocchio teso, vedi tibiaLim()
  caviglia: { nome: 'Caviglia, dorsiflessione', max: [-62, 42], cdc: [-55, 13] },
  pianta: { nome: 'Pianta, inclinazione', max: [-24, 38] },
  dita: { nome: 'Dita del piede, estensione', max: [-20, 75] },
  ancaF: { nome: 'Anca, flessione', max: [-28, 145], cdc: [-17, 130] },
  ancaA: { nome: 'Anca, apertura', max: [-32, 62] },
  ancaR: { nome: 'Anca, rotazione', max: [-62, 100] },
  spalla: { nome: 'Braccio, elevazione', max: [0, 184], cdc: [0, 169] },
  gomito: { nome: 'Gomito, flessione', max: [-3, 150], cdc: [-1, 145] },
  avamb: { nome: 'Avambraccio, giro del palmo', max: [-88, 92], cdc: [-77, 85] },
  polsoF: { nome: 'Polso, flessione', max: [-96, 82] },
  polsoD: { nome: 'Polso, inclinazione', max: [-28, 38] },
  schienaF: { nome: 'Schiena, flessione', max: [-62, 88] },
  colloF: { nome: 'Collo, flessione', max: [-78, 72] },
};
var GR = 180 / Math.PI;

var V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: a => Math.hypot(a[0], a[1], a[2]),
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  // parte di v perpendicolare ad a (a unitario), normalizzata
  perp: (v, a) => V.norm(V.sub(v, V.mul(a, V.dot(v, a)))),
  // ruota v intorno ad a (unitario)
  giro: (v, a, t) => { const c = Math.cos(t), s = Math.sin(t); return V.add(V.add(V.mul(v, c), V.mul(V.cross(a, v), s)), V.mul(a, V.dot(a, v) * (1 - c))); },
};
V.gira = (a, b, t) => { let m = V.lerp(a, b, t); if (V.len(m) < .15) m = V.add(m, [0, .3, 0]); return V.norm(m); };
// Porta v con la rotazione piu' breve che manda a in b.
V.trasporta = (v, a, b) => { const x = V.cross(a, b), s = V.len(x), c = V.dot(a, b); return s < 1e-6 ? (c > 0 ? v : V.mul(v, -1)) : V.giro(v, V.mul(x, 1 / s), Math.atan2(s, c)); };
const limita = (x, a, b) => Math.max(a, Math.min(b, x)), sfuma = (x, a, b) => { const t = limita((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const fuori = (x, [a, b]) => { const e = x > b ? x - b : x < a ? a - x : 0; return e / GR; };

// Terne ortonormali [asse, fronte, terzo] e quaternioni
const terna = (a, f) => { const c = V.perp(f, a); return [a, c, V.cross(a, c)]; };
const quat = (C, R) => { // rotazione che porta la terna R nella terna C
  const m = (i, j) => C[0][i] * R[0][j] + C[1][i] * R[1][j] + C[2][i] * R[2][j];
  const a = m(0, 0), b = m(1, 1), c = m(2, 2), t = a + b + c; let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m(2, 1) - m(1, 2)) / s, (m(0, 2) - m(2, 0)) / s, (m(1, 0) - m(0, 1)) / s, s / 4]; }
  else if (a > b && a > c) { const s = Math.sqrt(1 + a - b - c) * 2; q = [s / 4, (m(0, 1) + m(1, 0)) / s, (m(0, 2) + m(2, 0)) / s, (m(2, 1) - m(1, 2)) / s]; }
  else if (b > c) { const s = Math.sqrt(1 + b - a - c) * 2; q = [(m(0, 1) + m(1, 0)) / s, s / 4, (m(1, 2) + m(2, 1)) / s, (m(0, 2) - m(2, 0)) / s]; }
  else { const s = Math.sqrt(1 + c - a - b) * 2; q = [(m(0, 2) + m(2, 0)) / s, (m(1, 2) + m(2, 1)) / s, s / 4, (m(1, 0) - m(0, 1)) / s]; }
  return q;
};
const qmedia = (a, b, t) => { const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -1 : 1, q = [0, 1, 2, 3].map(i => a[i] * (1 - t) + b[i] * s * t), l = Math.hypot(...q); return q.map(x => x / l); };
const qv = (q, v) => { const u = [q[0], q[1], q[2]], t = V.mul(V.cross(u, v), 2); return V.add(V.add(v, V.mul(t, q[3])), V.cross(u, t)); };

// ------------------------------------------------------------ tronco
function colonna(p) {
  const av = V.norm(V.cross(p.tor, V.norm(V.lerp(p.hip, p.sho, .5))));
  const punto = t => { const c = limita(t, 0, 1); return V.add(V.add(p.pel, V.mul(p.tor, CORPO.schiena * t)), V.mul(av, -p.cur * 4 * c * (1 - c) - (p.ond || 0) * Math.sin(2 * Math.PI * c))); };
  const quadro = t => { const su = V.norm(V.sub(punto(t + .03), punto(t - .03))), d = V.perp(V.gira(p.hip, p.sho, limita(t, 0, 1)), su); return { su, d, av: V.cross(su, d) }; };
  return { punto, quadro };
}

// Decompone una mano (o un piede) rispetto all'osso che la porta.
// a = asse dell'osso, verso l'estremita'; d = asse della mano; q = suo asse di piega.
function polso(a, d, q) {
  const q0 = V.perp(q, a), n0 = V.cross(q0, a);
  return { q0, n0, piega: Math.atan2(V.dot(d, n0), V.dot(d, a)) * GR, incl: Math.asin(limita(V.dot(q, a), -1, 1)) * GR };
}

// ------------------------------------------------------------ gamba
const tibiaLim = f => { const k = sfuma(f, 5, 45); return [8 - (5 + 23 * k), 8 + (5 + 21 * k)]; }; // 8 = torsione naturale: il piede guarda un po' in fuori
function piedeTerra(p, l, cav, asse) { // quanto il piede e' appoggiato, e come (rialzo = quota del piano sotto i piedi)
  const t = p['t' + l], basso = 1 - sfuma(Math.abs(cav[1] - p.rialzo), .16, .23), ripido = sfuma(-asse[1], .2, .45);
  return { w: basso * ripido, punta: basso * sfuma(-t[1], .12, .3) * sfuma(-asse[1], .02, .2) };
}
const AVAMP = { L: .154, D: .077 }; // dalla caviglia alla testa dei metatarsi e alla suola
function gamba(p, l, B, pq, theta, libero) {
  const s = l === 'R' ? 1 : -1, C = CORPO, anca = V.add(B, V.mul(pq.d, s * C.anca)), T = p['f' + l];
  let D = V.sub(T, anca), L = V.len(D); const max = C.coscia + C.stinco - .0006, dir = V.norm(D), manca = Math.max(0, L - max); L = Math.min(max, Math.max(.21, L));
  let polo = V.perp(p['k' + l], dir); if (theta) polo = V.giro(polo, dir, theta);
  const x = (C.coscia ** 2 - C.stinco ** 2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, C.coscia ** 2 - x * x));
  const gin = V.add(anca, V.add(V.mul(dir, x), V.mul(polo, h))), cav = V.add(anca, V.mul(dir, L));
  const a = V.norm(V.sub(gin, anca)), c = V.perp(polo, a), cer = V.cross(a, c), a2 = V.norm(V.sub(cav, gin)), c2 = V.cross(cer, a2);
  const o = { anca, gin, cav, manca, a, c, a2, c2, cer };
  o.ginocchio = Math.atan2(-V.dot(a2, c), V.dot(a2, a)) * GR;
  // anca: verso della coscia nel bacino, poi rotazione rispetto alla via piu' breve
  const lat = V.mul(pq.d, s), giu = V.mul(pq.su, -1);
  o.ancaF = Math.atan2(V.dot(a, pq.av), V.dot(a, giu)) * GR; if (o.ancaF < -120) o.ancaF += 360; o.ancaA = Math.asin(limita(V.dot(a, lat), -1, 1)) * GR;
  const piega = Math.atan2(V.dot(a, pq.av), V.dot(a, giu)), a1 = V.giro(giu, pq.d, piega), f1 = V.giro(pq.av, pq.d, piega); // prima flessione, poi apertura
  // A coscia molto aperta "fletti e poi apri" e "apri" portano nello stesso punto con rotazioni
  // diverse (paradosso di Codman): li' si passa gradualmente alla via piu' breve.
  const rot = c0 => Math.atan2(V.dot(V.cross(c0, c), a) * s, V.dot(c0, c)) * GR, breve = V.perp(V.trasporta(pq.av, giu, a), a), kA = sfuma(o.ancaA, 18, 42);
  o.c0 = breve; o.ancaR = rot(V.perp(V.trasporta(f1, a1, a), a)) * (1 - kA) + rot(breve) * kA; const kF = sfuma(o.ancaA, 4, 26); o.ancaF = o.ancaF * (1 - kF) + Math.acos(limita(V.dot(a, giu), -1, 1)) * GR * (o.ancaF < 0 ? -1 : 1) * kF;
  // piede
  const g = piedeTerra(p, l, cav, a2); let t = p['t' + l]; o.appoggio = g;
  if (g.punta > 0) { const hd = V.norm([t[0], 0, t[2]]), al = Math.max(0, Math.asin(Math.min(1, Math.max(0, cav[1] - p.rialzo) / Math.hypot(AVAMP.L, AVAMP.D))) - Math.atan(AVAMP.D / AVAMP.L)); t = V.gira(t, [hd[0] * Math.cos(al), -Math.sin(al), hd[2] * Math.cos(al)], g.punta); }
  const tib = tibiaLim(o.ginocchio), qLib = V.giro(cer, a2, 8 / GR * s); // asse di piega di una caviglia a riposo
  let q = qLib;
  if (g.w > 0) { let k = V.cross([0, 1, 0], t); if (V.len(k) > .2) { k = V.norm(k); if (V.dot(k, qLib) < 0) k = V.mul(k, -1); g.w *= sfuma(V.dot(k, qLib), .3, .75); q = V.gira(qLib, k, g.w); } } // se la pianta non guarda a terra (di fianco) il piede e' libero
  q = V.perp(q, t); // q resta perpendicolare al piede
  let w = polso(a2, t, q); // n0 = fronte della tibia ruotata
  o.tibia = Math.atan2(V.dot(V.cross(c2, w.n0), a2) * s, V.dot(c2, w.n0)) * GR; o.pianta = w.incl * s; o.caviglia = w.piega - 90; if (o.caviglia < -200) o.caviglia += 360;
  if (!libero) { // quel che resta fuori limite lo cede il piede, mai la giuntura
    const tb = limita(o.tibia, tib[0], tib[1]), pi = limita(o.pianta, ...LIMITI.pianta.max), cv = limita(o.caviglia, ...LIMITI.caviglia.max);
    if (g.w < .5 && (tb !== o.tibia || pi !== o.pianta || cv !== o.caviglia)) {
      const n = V.giro(c2, a2, tb / GR * s), an = (90 + cv) / GR; q = V.cross(a2, n); t = V.add(V.mul(a2, Math.cos(an)), V.mul(n, Math.sin(an))); w = { n0: n }; o.tibia = tb; o.pianta = 0; o.caviglia = cv;
    }
  }
  o.t = t; o.q = V.perp(q, t); o.n = V.cross(o.q, t);
  o.fronte = w.n0; o.tibLim = tib;
  const oriz = Math.asin(limita(-t[1], -1, 1)) * GR; o.dita = g.punta * limita(oriz, 0, 80);
  o.costo = 14 * (g.w * (fuori(o.tibia, tib) ** 2 + fuori(o.pianta, LIMITI.pianta.max) ** 2 + fuori(o.caviglia, LIMITI.caviglia.max) ** 2) + fuori(o.ancaR, [-52, 90 + 9 * sfuma(o.ancaF, 30, 60)]) ** 2 + fuori(o.ancaA, [-25, 55]) ** 2) + .5 * g.w * ((o.tibia - 8) / GR) ** 2 + 400 * Math.max(0, .052 - gin[1]) ** 2;
  return o;
}

// ------------------------------------------------------------ spalla e braccio
const SC = [.031, .032, .023], SPA = [.026, 0, .18]; // sterno-clavicolare e spalla nel torace: avanti, su, fuori
function cingolo(tq, S, l, om, spinta) { // om = direzione dell'omero (o della mano)
  const s = l === 'R' ? 1 : -1, el = Math.acos(limita(-V.dot(om, tq.su), -1, 1)), av = V.dot(om, tq.av) * Math.sin(el);
  const su = 30 / GR * limita((el * GR - 30) / 150, 0, 1), pro = (av > 0 ? 12 : 16) / GR * av + (spinta || 0);
  const mondo = v => V.add(V.add(V.mul(tq.av, v[0]), V.mul(tq.su, v[1])), V.mul(tq.d, v[2] * s));
  const sc = V.add(S, mondo(SC)); let v = V.sub(mondo(SPA), mondo(SC)); const ruota = x => V.giro(V.giro(x, tq.av, -su * s), tq.su, pro * s);
  return { sc, spa: V.add(sc, ruota(v)), ruota, el: el * GR };
}
function braccio(p, l, S, tq, theta, preso) {
  const s = l === 'R' ? 1 : -1, C = CORPO, T = p['h' + l]; let om = V.norm(V.sub(T, V.add(S, V.mul(tq.d, s * C.spalla)))), cg, o, sp = 0;
  for (let i = 0; i < 3; i++) {
    cg = cingolo(tq, S, l, om, sp); const D = V.sub(T, cg.spa), max = C.braccio + C.avamb - .0006; let L = V.len(D); const dir = V.norm(D), manca = Math.max(0, L - max); L = Math.min(max, Math.max(.17, L));
    if (manca > 0 && i < 2) sp = limita(sp + manca / .155 * Math.sign(V.dot(dir, tq.av)) * Math.min(1, Math.abs(V.dot(dir, tq.av)) * 1.5), -.25, .3);
    let polo = V.perp(p['e' + l], dir); if (theta) polo = V.giro(polo, dir, theta);
    const x = (C.braccio ** 2 - C.avamb ** 2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, C.braccio ** 2 - x * x)), gom = V.add(cg.spa, V.add(V.mul(dir, x), V.mul(polo, h)));
    o = { sc: cg.sc, spa: cg.spa, gom, pol: V.add(cg.spa, V.mul(dir, L)), manca, polo, clav: cg.ruota }; om = dir;
  }
  const a = V.norm(V.sub(o.gom, o.spa)), c = V.mul(V.perp(o.polo, a), -1), cer = V.cross(a, c), a2 = V.norm(V.sub(o.pol, o.gom)), c2 = V.cross(cer, a2), med = V.mul(cer, -s);
  o.spalla = cg.el; Object.assign(o, { a, c, a2, c2, cer, med }); o.spalla = Math.acos(limita(-V.dot(a, tq.su), -1, 1)) * GR;
  o.gomito = Math.atan2(V.dot(a2, c), V.dot(a2, a)) * GR;
  const giu = V.mul(tq.su, -1), f = Math.atan2(V.dot(a, tq.av), V.dot(a, giu)); o.c0 = V.perp(V.trasporta(tq.av, giu, a), a);
  // mano: d = verso le dita, n = dove guarda il palmo
  let d = p['d' + l], n = p['p' + l];
  if (!n) { // palmo non dichiarato: avambraccio a riposo, il polso segue solo quanto puo'
    const n0 = V.add(V.mul(med, Math.cos((preso || 0) / GR)), V.mul(c2, Math.sin((preso || 0) / GR))), q = V.cross(a2, n0), pi = limita(Math.atan2(V.dot(d, n0), V.dot(d, a2)) * GR, -45, 45) / GR;
    d = V.add(V.mul(a2, Math.cos(pi)), V.mul(n0, Math.sin(pi))); n = V.cross(q, d);
  }
  n = V.perp(n, d); let q = V.cross(d, n), w = polso(a2, d, q);
  o.avamb = Math.atan2(V.dot(w.n0, c2), V.dot(w.n0, med)) * GR; o.polsoF = w.piega; o.polsoD = w.incl;
  o.d = d; o.n = n; o.q0 = w.q0; o.n0 = w.n0;
  o.costo = 14 * (fuori(o.avamb, LIMITI.avamb.max) ** 2 + fuori(o.polsoF, LIMITI.polsoF.max) ** 2 + fuori(o.polsoD, LIMITI.polsoD.max) ** 2) + 400 * Math.max(0, .042 - o.gom[1]) ** 2;
  return o;
}
// La liberta' rimasta: a mano o piede fermo, quanto girare ginocchio o gomito.
function migliore(f, peso) {
  const c = t => f(t).costo + peso * t * t; let b = 0, cb = c(0); if (cb < 1e-5) return 0;
  for (let i = -8; i <= 8; i++) { const t = i * .19, k = c(t); if (k < cb) { cb = k; b = t; } }
  for (let s = .095; s > .004; s /= 2) for (const t of [b - s, b + s]) { const k = c(t); if (k < cb) { cb = k; b = t; } }
  return b;
}

// ------------------------------------------------------------ dalla posa alle ossa
function scheletro(p, fisso) {
  const col = colonna(p), pq = col.quadro(0), B = V.sub(p.pel, V.mul(pq.su, .03)), tq = col.quadro(.92), S = col.punto(.92), o = { col, pq, tq, B, S, ang: {}, manca: {} };
  for (const l of 'RL') {
    const tg = fisso ? 0 : migliore(t => gamba(p, l, B, pq, t, true), .05), tb = fisso || !p['p' + l] ? 0 : migliore(t => braccio(p, l, S, tq, t), .05);
    const g = o['g' + l] = gamba(p, l, B, pq, tg, fisso), b = o['b' + l] = braccio(p, l, S, tq, tb);
    for (const k of ['ginocchio', 'tibia', 'caviglia', 'pianta', 'dita', 'ancaF', 'ancaA', 'ancaR']) o.ang[k + l] = g[k];
    for (const k of ['spalla', 'gomito', 'avamb', 'polsoF', 'polsoD']) o.ang[k + l] = b[k];
    o['a' + l] = g.anca; o['gin' + l] = g.gin; o['cav' + l] = g.cav; o['s' + l] = b.spa; o['gom' + l] = b.gom; o['pol' + l] = b.pol; o.manca['f' + l] = g.manca; o.manca['h' + l] = b.manca;
  }
  const an = (u, v, d) => Math.atan2(V.dot(V.cross(u, v), d) * -1, V.dot(u, v)) * GR;
  o.ang.schienaF = an(pq.su, tq.su, tq.d); o.ang.colloF = an(tq.su, p.head, tq.d);
  return o;
}
function risolvi(p) { // completa una posa scritta a mano
  p = Object.assign({ rialzo: 0 }, p);
  for (const k of ['tor', 'hip', 'sho', 'head', 'face', 'eR', 'eL', 'kR', 'kL', 'dR', 'dL', 'tR', 'tL']) p[k] = V.norm(p[k]);
  const col = colonna(p), pq = col.quadro(0), B = V.sub(p.pel, V.mul(pq.su, .03)), tq = col.quadro(.92), S = col.punto(.92);
  for (const l of 'RL') {
    const s = l === 'R' ? 1 : -1, h = p['h' + l], f = p['f' + l];
    if (!Array.isArray(h)) { const d = V.norm(h.d); p['h' + l] = V.add(cingolo(tq, S, l, d).spa, V.mul(d, h.l * .55)); }
    if (!Array.isArray(f)) p['f' + l] = V.add(V.add(B, V.mul(pq.d, s * CORPO.anca)), V.mul(V.norm(f.d), f.l * .86));
    if (!p['p' + l]) { if (p['h' + l][1] < .065 && Math.abs(p['d' + l][1]) < .35) p['p' + l] = [0, -1, 0]; else { const b = braccio(p, l, S, tq, 0, p.giroPalmo || 0); p['p' + l] = b.n; p['d' + l] = b.d; } } else p['p' + l] = V.norm(p['p' + l]);
    if (p['m' + l] === undefined) p['m' + l] = p['h' + l][1] < .065 ? 1 : 0; // 1 mano tesa, 0 morbida, -1 chiusa
  }
  return p;
}
var PUNTI = ['pel', 'hR', 'hL', 'fR', 'fL'], DIREZIONI = ['tor', 'hip', 'sho', 'head', 'face', 'eR', 'eL', 'kR', 'kL', 'dR', 'dL', 'tR', 'tL', 'pR', 'pL'];
function radice(p) { // centro di rotazione di ogni arto
  const c = colonna(p), pq = c.quadro(0), tq = c.quadro(.92), B = V.sub(p.pel, V.mul(pq.su, .03)), S = c.punto(.92);
  return { hR: V.add(S, V.mul(tq.d, CORPO.spalla)), hL: V.sub(S, V.mul(tq.d, CORPO.spalla)), fR: V.add(B, V.mul(pq.d, CORPO.anca)), fL: V.sub(B, V.mul(pq.d, CORPO.anca)) };
}
function mescola(a, b, t, alza) {
  const o = { cur: a.cur + (b.cur - a.cur) * t, ond: (a.ond || 0) + ((b.ond || 0) - (a.ond || 0)) * t, mR: a.mR + (b.mR - a.mR) * t, mL: a.mL + (b.mL - a.mL) * t, rialzo: a.rialzo + (b.rialzo - a.rialzo) * t };
  for (const k of PUNTI) o[k] = V.lerp(a[k], b[k], t);
  for (const k of DIREZIONI) o[k] = V.gira(a[k], b[k], t);
  // Una mano o un piede in aria non va in linea retta: gira intorno alla spalla o all'anca.
  o.muro = a.muro && b.muro;
  const ra = radice(a), rb = radice(b), ro = radice(o);
  for (const k of ['hR', 'hL', 'fR', 'fL']) {
    const lib = k[0] === 'h' ? Math.min(a[k][1], b[k][1]) > .12 : Math.max(a[k][1] - a.rialzo, b[k][1] - b.rialzo) > .2; if (!lib || alza?.includes(k) || (k[0] === 'f' && a.muro && b.muro)) continue; // piedi sul muro: scorrono
    const u = V.sub(a[k], ra[k]), v = V.sub(b[k], rb[k]), lu = V.len(u), lv = V.len(v); o[k] = V.add(ro[k], V.mul(V.gira(V.mul(u, 1 / lu), V.mul(v, 1 / lv), t), lu + (lv - lu) * t));
  }
  if (alza) for (const k of alza) o[k] = V.add(o[k], [0, Math.sin(Math.PI * t) * .09, 0]);
  return o;
}
function specchia(p) {
  const m = v => [v[0], v[1], -v[2]], o = { cur: p.cur, ond: p.ond || 0, pel: m(p.pel), mR: p.mL, mL: p.mR, rialzo: p.rialzo };
  for (const k of ['tor', 'head', 'face']) o[k] = m(p[k]);
  for (const k of ['hip', 'sho']) o[k] = V.mul(m(p[k]), -1);
  for (const c of ['h', 'f', 'e', 'k', 'd', 't', 'p']) { o[c + 'R'] = m(p[c + 'L']); o[c + 'L'] = m(p[c + 'R']); }
  return o;
}

// ------------------------------------------------------------ ossa per la pelle
// Ogni osso: dove sta la sua giuntura e com'e' girato (terna). La stessa funzione
// calcola il riposo della mesh, quindi la rotazione e' sempre "adesso rispetto a riposo".
const SPINA = [['bacino', 0, .0], ['lom', .13, .18], ['tor1', .27, .36], ['tor2', .39, .55], ['tor3', .66, .86]]; // nome, quota della giuntura, quota da cui prende l'inclinazione
function terneOssa(s, p) {
  const o = {};
  for (const [n, t0, t] of SPINA) { const q = s.col.quadro(t); o[n] = [s.col.punto(t0), [q.su, q.av, V.cross(q.su, q.av)]]; }
  for (const l of 'RL') {
    const z = l === 'R' ? 1 : -1, g = s['g' + l], b = s['b' + l], tq = s.tq;
    o['clav' + l] = [b.sc, terna(b.clav(tq.d), b.clav(tq.su))];
    const mz = (c0, c, a, k) => { const an = Math.atan2(V.dot(V.cross(c0, c), a), V.dot(c0, c)); return V.giro(c0, a, an * k); };
    o['bra1' + l] = [b.spa, terna(b.a, mz(b.c0, b.c, b.a, .45))]; o['bra2' + l] = [b.spa, terna(b.a, b.c)];
    const fr = k => mz(b.c2, b.n0, b.a2, k); o['ava1' + l] = [b.gom, terna(b.a2, fr(.3))]; o['ava2' + l] = [b.gom, terna(b.a2, fr(.85))];
    o['mano' + l] = [b.pol, terna(b.d, b.n)];
    o['cos1' + l] = [g.anca, terna(g.a, mz(g.c0, g.c, g.a, .5))]; o['cos2' + l] = [g.anca, terna(g.a, g.c)];
    o['sti1' + l] = [g.gin, terna(g.a2, mz(g.c2, g.fronte, g.a2, .3))]; o['sti2' + l] = [g.gin, terna(g.a2, g.fronte)];
    o['piede' + l] = [g.cav, terna(g.t, g.n)];
  }
  return o;
}
function preparaOssa(R) { // R = CORPO_MESH.riposo
  const p = { pel: [0, 0, 0], tor: [0, 1, 0], cur: 0, hip: [0, 0, 1], sho: [0, 0, 1], head: [0, 1, 0], face: [1, 0, 0], mR: 0, mL: 0 };
  const rip = {}, s = { col: colonna(p) }; s.pq = s.col.quadro(0); s.tq = s.col.quadro(.92);
  // il riposo della mesh, letto dalle sue giunture
  for (const l of 'RL') {
    const z = l === 'R' ? 1 : -1, a = V.norm(V.sub(R['gom' + l], R['spa' + l])), a2 = V.norm(V.sub(R['pol' + l], R['gom' + l])), c = V.perp(a2, a), cer = V.cross(a, c), c2 = V.cross(cer, a2), d = R['manoAsse' + l], n = V.perp(R['palmo' + l], d), w = polso(a2, d, V.cross(d, n));
    s['b' + l] = { sc: R['sc' + l], spa: R['spa' + l], gom: R['gom' + l], pol: R['pol' + l], clav: x => x, a, a2, c, c2, cer, c0: V.perp(V.trasporta([1, 0, 0], [0, -1, 0], a), a), n0: w.n0, d, n };
    const g = V.norm(V.sub(R['gin' + l], R['anca' + l])), g2 = V.norm(V.sub(R['cav' + l], R['gin' + l])), t0 = V.sub(R['mtf' + l], R['cav' + l]), t = V.norm([t0[0], 0, t0[2]]), c0 = V.perp([1, 0, 0], g), gc = c0, ce = V.cross(g, gc);
    s['g' + l] = { anca: R['anca' + l], gin: R['gin' + l], cav: R['cav' + l], a: g, a2: g2, c: gc, c0, c2: V.cross(ce, g2), fronte: V.perp(t, g2), t, n: [0, 1, 0] };
  }
  Object.assign(rip, terneOssa(s, p)); rip.collo = [R.collo, [[0, 1, 0], [1, 0, 0], [0, 0, -1]]]; rip.testa = [R.testa, rip.collo[1]];
  for (const l of 'RL') { rip['dita' + l] = [R['mtf' + l]]; }
  const coppie = { mAnca: ['bacino', 'cos2'], mGin: ['cos2', 'sti1'], mCav: ['sti2', 'piede'], mSpa: ['clav', 'bra1'], mGom: ['bra2', 'ava1'], mPol: ['ava2', 'mano'] }, giun = { mAnca: 'anca', mGin: 'gin', mCav: 'cav', mSpa: 'spa', mGom: 'gom', mPol: 'pol' };
  return function ossa(sk, p) { // -> { nome: [giuntura a riposo, giuntura adesso, quaternione] }
    const T = terneOssa(sk, p), o = {}, id = (l, n) => n === 'bacino' ? n : n + l;
    for (const n in T) o[n] = [rip[n][0], T[n][0], quat(T[n][1], rip[n][1])];
    const t3 = o.tor3, col = V.add(t3[1], qv(t3[2], V.sub(R.collo, t3[0])));
    let fz = V.sub(p.face, V.mul(p.head, V.dot(p.face, p.head))); fz = V.len(fz) < .05 ? V.cross(p.head, sk.tq.d) : fz;
    const qt = quat(terna(p.head, fz), rip.testa[1]), qc = qmedia(t3[2], qt, .5); o.collo = [R.collo, col, qc];
    o.testa = [R.testa, V.add(col, qv(qc, V.sub(R.testa, R.collo))), qt]; sk.testa = V.add(o.testa[1], qv(qt, [0, .06, 0])); sk.collo = col;
    for (const l of 'RL') {
      for (const m in coppie) { const [a, b] = coppie[m], A = o[id(l, a)], D = o[id(l, b)], j = R[giun[m] + l]; let c = sk[{ anca: 'a', gin: 'gin', cav: 'cav', spa: 's', gom: 'gom', pol: 'pol' }[giun[m]] + l]; const g = sk['g' + l], b2 = sk['b' + l];
        // rotula e olecrano: la punta della giuntura resta piena quando si piega
        if (m === 'mGin') c = V.add(c, V.mul(V.norm(V.sub(g.c, g.a2)), .010 * Math.sin(limita(g.ginocchio, 0, 150) / GR / 2))); if (m === 'mGom') c = V.add(c, V.mul(V.norm(V.sub(b2.a, b2.a2)), b2.gomito > 5 ? .007 * Math.sin(b2.gomito / GR / 2) : 0));
        o[m + l] = [j, c, qmedia(A[2], D[2], .5)]; }
      const P = o['piede' + l], g = sk['g' + l], asse = V.norm(V.cross(g.t, g.n)), k = g.dita / GR, h = [asse[0] * Math.sin(k / 2), asse[1] * Math.sin(k / 2), asse[2] * Math.sin(k / 2), Math.cos(k / 2)], q = P[2];
      const mq = [h[3] * q[0] + h[0] * q[3] + h[1] * q[2] - h[2] * q[1], h[3] * q[1] - h[0] * q[2] + h[1] * q[3] + h[2] * q[0], h[3] * q[2] + h[0] * q[1] - h[1] * q[0] + h[2] * q[3], h[3] * q[3] - h[0] * q[0] - h[1] * q[1] - h[2] * q[2]];
      o['dita' + l] = [R['mtf' + l], sk['mtf' + l] = V.add(P[1], qv(q, V.sub(R['mtf' + l], P[0]))), mq];
    }
    return o;
  };
}
if (typeof module !== 'undefined') module.exports = { PUNTI, DIREZIONI, V, CORPO, LIMITI, tibiaLim, risolvi, scheletro, mescola, specchia, preparaOssa, qv };
