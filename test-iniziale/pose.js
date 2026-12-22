// Le pose dell'omino per ogni prova. Convenzioni in omino.js.
// Ogni animazione: { quadri: [[posa, secondi per arrivarci, etichetta, respiro, opzioni]], tieni, cam, scena }
//   respiro: 'in' | 'out' | ''      opzioni: { alza: ['hR'], taglio: true }
//   tieni = indice del quadro in cui ci si ferma (prove a tempo)
//   passo = metri percorsi a ogni ciclo (l'inquadratura segue)
if (typeof module !== 'undefined') { var { V, risolvi, mescola, specchia } = require('./omino.js'); }

var POSE = (() => {
  const giu = (z, x) => ({ d: [x || .06, -1, z * .14], l: .985 });
  const BASE = {
    pel: [0, .965, 0], tor: [0, 1, 0], cur: 0, hip: [0, 0, 1], sho: [0, 0, 1], head: [0, 1, 0], face: [1, 0, 0],
    hR: giu(1), hL: giu(-1), fR: [0, .08, .1], fL: [0, .08, -.1],
    eR: [-1, 0, .3], eL: [-1, 0, -.3], kR: [1, 0, .08], kL: [1, 0, -.08],
    dR: [.1, -1, 0], dL: [.1, -1, 0], tR: [1, 0, .12], tL: [1, 0, -.12],
  };
  // coppie: {h:[x,y,z]} vale per tutti e due i lati, con z specchiata
  const P = (o, da) => {
    const r = Object.assign({}, da || BASE);
    for (const [k, v] of Object.entries(o)) {
      if (k.length === 1) { const sp = Array.isArray(v) ? [v[0], v[1], -v[2]] : { d: [v.d[0], v.d[1], -v.d[2]], l: v.l }; r[k + 'R'] = v; r[k + 'L'] = sp; } else r[k] = v;
    }
    return risolvi(r);
  };
  const piedi = (x, y, z, extra) => Object.assign({ f: [x, y, z] }, extra);

  // Corpo teso da un perno (caviglie o ginocchia) fino alle spalle a quota sy.
  const trave = (px, py, gamba, sy) => { const L = gamba + .46, s = (sy - py) / L, c = Math.sqrt(1 - s * s); return { pel: [px + gamba * c, py + gamba * s, 0], tor: [c, s, 0], sx: px + L * c, c, s }; };
  const PRONO = { head: [1, .12, 0], face: [.35, -1, 0], k: [.1, -1, 0], t: [.45, -.9, 0], d: [1, 0, 0] };
  const teso = (px, sy, mx, o) => { const t = trave(px, .15, .885, sy); return P(Object.assign({}, PRONO, { pel: t.pel, tor: t.tor, f: [px, .15, .09], h: [mx, .05, .21], e: [-.8, .2, .55] }, o)); };
  const ginocchia = (px, sy, mx, o) => { const t = trave(px, .06, .47, sy); return P(Object.assign({}, PRONO, { pel: t.pel, tor: t.tor, f: [px - .415, .1, .1], t: [-1, -.1, 0], h: [mx, .05, .21], e: [-.8, .2, .55] }, o)); };
  const avamb = (sx) => ({ h: [sx + .26, .05, .16], e: [0, -1, 0], d: [1, 0, 0] });

  const A = {};
  const fianco = { az: .32, el: .2, dist: 2.99, c: [0, .42, 0] }, inPiedi = { az: .95, el: .13, dist: 3.96, c: [0, .93, 0] };

  // ---- spinta
  A['pushup-ginocchia'] = { cam: fianco, scena: {}, quadri: [[ginocchia(-.55, .59, .24), 1.6, 'Spingi', 'out'], [ginocchia(-.55, .22, .24), 2.2, 'Scendi', 'in']] };
  A['pushup-standard'] = { cam: fianco, scena: {}, quadri: [[teso(-.78, .59, .51), 1.6, 'Spingi', 'out'], [teso(-.78, .22, .51), 2.2, 'Scendi', 'in']] };
  const caneP = { pel: [-.16, .8, 0], tor: [.66, -.75, 0], head: [.7, -.7, 0], face: [-.75, -.6, 0], h: [.5, .05, .2], e: [-.3, .3, .9], d: [1, 0, 0], f: [-.6, .08, .1], t: [1, 0, 0], k: [1, .3, 0] };
  A['pike-pushup'] = { cam: { az: .3, el: .15, dist: 3.08, c: [0, .45, 0] }, scena: {}, quadri: [
    [P(Object.assign({}, caneP, { f: [-.58, .13, .1], t: [.7, -.7, 0] })), 1.6, 'Spingi', 'out'],
    [P(Object.assign({}, caneP, { pel: [.02, .668, 0], tor: [.5, -.866, 0], head: [.95, -.2, 0], face: [-.2, -1, 0], f: [-.58, .15, .1], t: [.6, -.8, 0] })), 2.2, 'Testa verso terra', 'in']] };

  // ---- trazione
  const sup = { pel: [0, .12, 0], tor: [1, .02, 0], head: [1, .05, 0], face: [.1, -1, 0], f: { d: [-1, -.02, .06], l: .998 }, t: [-1, -.2, 0], k: [0, -1, 0], d: [1, 0, 0], h: [.62, .06, .46], e: [-1, .1, .7] };
  const supU = Object.assign({}, sup, { tor: [.965, .26, 0], head: [1, .3, 0], face: [.4, -1, 0], f: { d: [-1, .1, .06], l: .998 } });
  A['superman-wty'] = { cam: { az: .55, el: .62, dist: 3.08, c: [-.05, .15, 0] }, scena: {}, quadri: [
    [P(sup), 1.4, 'Riposa', 'in'], [P(Object.assign({}, supU, { h: [.62, .3, .46] })), 1.2, 'W', 'out'],
    [P(Object.assign({}, supU, { h: { d: [0, .1, 1], l: .995 }, d: [0, 0, 1] })), 1.2, 'T', ''], [P(Object.assign({}, supU, { h: { d: [.8, .22, .6], l: .995 }, d: [.8, .1, .6] })), 1.2, 'Y', '']] };
  A['rematore-fascia'] = { cam: { az: .45, el: .14, dist: 4.05, c: [.35, .9, 0] }, scena: { fascia: [1.15, 1.15, 0], tappeto: .2 }, quadri: [
    [P({ pel: [0, .93, 0], f: [0, .08, .16], h: { d: [1, -.32, -.1], l: .995 }, d: [1, -.1, 0], e: [0, -1, .3] }), 2, 'Torna piano', 'in'],
    [P({ pel: [0, .93, 0], f: [0, .08, .16], h: [.13, 1.1, .25], d: [1, 0, 0], e: [-1, -.1, .15] }), 1.4, 'Tira, scapole strette', 'out']] };

  // ---- core
  const sdr = { pel: [0, .12, 0], tor: [-1, 0, 0], head: [-1, .12, 0], face: [.1, 1, 0], f: [.884, .09, .07], t: [.5, .85, 0], k: [0, 1, 0], h: { d: [-1, .03, .15], l: .995 }, d: [-1, 0, 0], e: [0, 1, .5] };
  A['hollow-body-hold'] = { tieni: 1, cam: { az: .25, el: .2, dist: 3.17, c: [-.05, .25, 0] }, scena: {}, quadri: [[P(sdr), 1.6, 'A terra', 'in'], [P(Object.assign({}, sdr, { pel: [0, .13, 0], tor: [-.93, .34, 0], cur: .045, head: [-.8, .6, 0], face: [.7, .7, 0], f: { d: [.95, .3, .05], l: .998 }, t: [1, .3, 0], h: { d: [-.86, .5, .1], l: .995 }, d: [-.86, .5, 0] })), 1.8, 'Tieni', 'out']] };
  const tuck = { pel: [0, .12, 0], h: [.02, .05, .22], d: [1, 0, 0], e: [-1, 0, .3], k: [.3, 1, 0], f: [.36, .08, .08], t: [1, 0, 0] };
  A['l-sit-tuck-hold'] = { tieni: 1, cam: { az: .6, el: .16, dist: 2.64, c: [.1, .42, 0] }, scena: {}, quadri: [[P(tuck), 1.4, 'Seduto', 'in'], [P(Object.assign({}, tuck, { pel: [-.02, .148, 0], cur: .02, f: [.3, .2, .07], t: [1, .1, 0] })), 1.4, 'Sollevati e tieni', 'out']] };
  // plank laterali: testa verso -x, petto verso chi guarda, appoggio sul lato destro
  const lato = (gamba, cy, bersaglio, su) => {
    let s = .3; for (let i = 0; i < 30; i++) s = (bersaglio - cy + .18 * Math.sqrt(1 - s * s)) / (gamba + .46);
    const c = Math.sqrt(1 - s * s), U = [-c, s, 0], R = [-s, -c, 0], O = [.62, cy, 0], at = (u, r, z) => V.add(V.add(V.add(O, V.mul(U, u)), V.mul(R, r)), [0, 0, z || 0]);
    const sp = at(gamba + .46, .18);
    return { U, R, at, base: { pel: at(gamba, 0), tor: U, hip: R, sho: R, head: V.add(U, [0, .1, 0]), face: [0, 0, 1], hR: [sp[0], .05, .26], eR: [0, -1, 0], dR: [0, 0, 1], hL: at(gamba + .08, -.17, .03), eL: [0, 1, -.35], dL: [.6, -.2, .3] } };
  };
  const lp = lato(.885, .11, .34), lp0 = lato(.885, .11, .22), piediL = l => ({ fR: l.at(0, .045), fL: l.at(0, -.045, .02), tR: [.25, 0, 1], tL: [.25, 0, 1], k: [0, 0, 1] });
  const camL = { az: -.12, el: .16, dist: 2.99, c: [-.05, .4, 0] };
  A['plank-laterale-avambraccio'] = { tieni: 1, cam: camL, scena: {}, quadri: [[P(Object.assign({}, lp.base, piediL(lp), { pel: V.add(lp.base.pel, [.02, -.16, 0]), tor: V.norm(V.sub(V.add(lp.at(1.345, 0), [0, 0, 0]), V.add(lp.base.pel, [.02, -.16, 0]))), hR: lp.base.hR })), 1.4, 'Fianco a terra', 'in'], [P(Object.assign({}, lp.base, piediL(lp))), 1.4, 'Bacino su e tieni', 'out']] };
  const lk = lato(.47, .1, .34), gin = l => ({ fR: V.add(l.at(0, .04), [.08, 0, -.4]), fL: V.add(l.at(0, -.05), [.08, 0, -.4]), kR: [.3, -.6, 1], kL: [.3, -.3, 1], tR: [.2, 0, -1], tL: [.2, 0, -1] });
  const pk = V.add(lk.base.pel, [.0, -.11, 0]);
  A['plank-laterale-ginocchio-avambraccio'] = { tieni: 1, cam: { az: -.12, el: .18, dist: 2.73, c: [.1, .38, 0] }, scena: {}, quadri: [[P(Object.assign({}, lk.base, gin(lk), { pel: pk, tor: V.norm(V.sub(lk.at(.93, 0), pk)) })), 1.4, 'Fianco a terra', 'in'], [P(Object.assign({}, lk.base, gin(lk))), 1.4, 'Bacino su e tieni', 'out']] };
  const ponte = { pel: [0, .12, 0], tor: [-1, 0, 0], head: [-1, .1, 0], face: [.1, 1, 0], f: [.42, .08, .12], k: [.1, 1, 0], h: [.03, .05, .3], e: [0, .3, 1], d: [1, 0, 0] };
  A['ponte-spalle'] = { cam: { az: .3, el: .18, dist: 2.82, c: [-.05, .3, 0] }, scena: { tappeto: -.1 }, quadri: [[P(ponte), 2, 'Scendi', 'in'], [P(Object.assign({}, ponte, { pel: [-.09, .41, 0], tor: [-.77, -.64, 0], head: [-1, .22, 0], face: [.3, 1, 0] })), 1.6, 'Bacino su', 'out']] };

  // ---- linea del corpo
  const pg = trave(-.5, .06, .47, .34), pa = trave(-.72, .15, .885, .34);
  const plankG = ginocchia(-.5, .34, 0, avamb(pg.sx)), plankA = teso(-.72, .34, 0, avamb(pa.sx));
  A['plank-ginocchia-avambracci'] = { tieni: 1, cam: fianco, scena: {}, quadri: [[ginocchia(-.5, .34, 0, Object.assign(avamb(pg.sx), { pel: [pg.pel[0] - .1, .4, 0], tor: V.norm(V.sub([pg.sx, .34, 0], [pg.pel[0] - .1, .4, 0])) })), 1.4, 'Preparati', 'in'], [plankG, 1.4, 'Allineati e tieni', 'out']] };
  A['plank-avambracci'] = { tieni: 1, cam: fianco, scena: {}, quadri: [[teso(-.72, .34, 0, Object.assign(avamb(pa.sx), { pel: [.1, .2, 0], tor: V.norm(V.sub([pa.sx, .34, 0], [.1, .2, 0])), f: [-.72, .15, .09], k: [0, -1, 0] })), 1.4, 'Preparati', 'in'], [plankA, 1.4, 'Allineati e tieni', 'out']] };
  const pm = teso(-.78, .59, .49), su = l => P({ ['f' + l]: V.add(pm['f' + l], [-.02, .24, 0]), ['t' + l]: [-.5, -.85, 0] }, pm);
  A['plank-sollevamento-gamba'] = { ciclico: true, cam: fianco, scena: {}, quadri: [[pm, 1, 'Plank', 'in'], [su('R'), 1.1, 'Gamba destra', 'out'], [pm, 1, 'Plank', 'in'], [su('L'), 1.1, 'Gamba sinistra', 'out']] };

  // ---- gambe
  const palo = [.42, .2];
  const sq = { f: [0, .08, .16], t: [1, 0, .25], k: [1, 0, .4], hR: [.4, 1.08, .2], dR: [.5, .8, 0], eR: [0, -1, .4] };
  A['squat-assistito'] = { cam: inPiedi, scena: { palo }, quadri: [
    [P(Object.assign({}, sq, { pel: [0, .95, 0] })), 1.8, 'Sali', 'out'],
    [P(Object.assign({}, sq, { pel: [-.24, .34, 0], tor: [.5, .86, 0], head: [.2, 1, 0], hL: { d: [1, .1, 0], l: .99 }, dL: [1, 0, 0], eL: [0, -1, 0] })), 2.4, 'Scendi, talloni a terra', 'in']] };
  const manF = p => ({ h: [p[0] + .03, p[1] + .07, .165], e: [-.6, 0, 1], d: [.5, -.6, -.4] });
  const bul = p => P(Object.assign({ pel: p, fR: [.3, .08, .08], tR: [1, 0, 0], kR: [1, .1, 0], fL: [-.6, .49, -.1], tL: [-1, -.12, 0], kL: [.5, -1, 0], tor: [.1, 1, 0] }, manF(p)));
  A['squat-bulgaro'] = { cam: { az: .5, el: .12, dist: 3.87, c: [-.12, .8, 0] }, scena: { sedia: -.72 }, quadri: [[bul([0, .88, 0]), 1.6, 'Sali', 'out'], [bul([-.05, .52, 0]), 2.4, 'Scendi dritto', 'in']] };
  const pi = { fR: [0, .08, .05], tR: [1, 0, 0], kR: [1, 0, .15], h: [.38, 1.06, .04], d: [.4, .9, 0], e: [0, -1, .5], tL: [.5, .85, 0], kL: [0, 1, 0] };
  A['pistol-squat-assistito'] = { cam: { az: .6, el: .12, dist: 3.87, c: [.15, .85, 0] }, scena: { palo: [.42, 0] }, quadri: [
    [P(Object.assign({}, pi, { pel: [-.02, .94, .03], fL: { d: [.62, -.78, 0], l: .998 } })), 1.8, 'Sali', 'out'],
    [P(Object.assign({}, pi, { pel: [-.24, .34, .03], tor: [.5, .86, 0], fL: { d: [1, -.06, -.12], l: .998 } })), 2.6, 'Scendi, tallone a terra', 'in']] };

  // ---- flessibilita'
  const n90 = { pel: [0, .12, 0], tor: [-.12, .99, 0], hR: [-.2, .05, .26], hL: [-.2, .05, -.26], d: [-1, 0, 0], e: [-1, 0, .2], fR: [.38, .08, -.2], kR: [.7, .05, .7], tR: [.2, 0, -1], fL: [-.44, .08, -.5], kL: [.7, .05, -.7], tL: [-1, 0, -.1] };
  const nA = P(n90), nM = P(Object.assign({}, n90, { fR: [.38, .08, .3], fL: [.38, .08, -.3], kR: [.2, 1, .1], kL: [.2, 1, -.1], tR: [1, 0, .2], tL: [1, 0, -.2] }));
  A['anche-90-90'] = { cam: { az: 1.15, el: .5, dist: 2.99, c: [.05, .3, 0] }, scena: {}, quadri: [[nA, 1.8, 'Appoggia', 'out'], [nM, 1.5, 'Ginocchia su', 'in'], [specchia(nA), 1.8, 'Appoggia', 'out'], [nM, 1.5, 'Ginocchia su', 'in']] };
  const siede = { pel: [0, .13, 0], fR: [.27, .08, -.12], fL: [.2, .08, .1], kR: [.8, -.05, .7], kL: [.8, -.05, -.7], tR: [.2, 0, -1], tL: [.2, 0, 1], h: [.3, .23, .28], d: [1, -.1, 0], e: [-.3, -1, .4] };
  const loto = Object.assign({}, siede, { fR: [.2, .225, -.17], tR: [-.1, .1, -1], fL: [.24, .08, .12] });
  A['loto-half-attivo'] = { tieni: 1, cam: { az: 1.1, el: .42, dist: 2.55, c: [.05, .38, 0] }, scena: {}, quadri: [[P(Object.assign({}, loto, { hR: [.22, .29, -.05], hL: [.17, .29, -.2], dR: [0, -.3, -1], dL: [.6, -.3, .3] })), 1.6, 'Sistema il piede', 'in'], [P(Object.assign({}, loto, { h: [.24, .5, .34], d: [1, .15, .2] })), 1.6, 'Lascia le mani e tieni', 'out']] };
  const af = { fR: [.36, .08, .09], tR: [1, 0, 0], kR: [1, .3, 0], fL: [-.82, .08, -.1], tL: [-1, -.1, 0], kL: [.2, -1, 0] };
  A['spaccata-affondo'] = { cam: { az: .35, el: .16, dist: 3.26, c: [-.15, .5, 0] }, scena: { tappeto: -.1 }, quadri: [
    [P(Object.assign({}, af, { pel: [-.1, .415, 0], tor: [.12, 1, 0], h: [.25, .57, .1], d: [.9, -.3, 0], e: [-.3, -.6, .8] })), 2.4, 'Affondo, bacino basso', 'out'],
    [P(Object.assign({}, af, { pel: [-.37, .53, 0], tor: [.84, .54, 0], cur: .03, head: [.9, .35, 0], face: [.5, -.8, 0], tR: [.35, .93, 0], h: [.2, .3, .13], d: [.8, -.5, 0], e: [-.3, .2, .9] })), 2.4, 'Distendi la gamba', 'in']] };

  // ---- equilibrio sulle mani (muro alle spalle dell'omino, a x = -0.95)
  const wA = teso(-.82, .59, .45);
  const wB = P(Object.assign({}, PRONO, { pel: [-.12, .98, 0], tor: [.5, -.866, 0], h: [.16, .05, .2], f: [-.8, 1.48, .08], t: [-1, -.35, 0], k: [-.2, -1, 0], head: [.6, -.8, 0], face: [-.8, -.6, 0], e: [.3, .2, 1] }));
  const wC = P(Object.assign({}, PRONO, { pel: [-.68, 1.06, 0], tor: [.12, -.992, 0], h: [-.6, .05, .2], f: [-.81, 1.94, .06], t: [-.6, .75, 0], k: [-1, 0, 0], head: [.12, -1, 0], face: [-1, -.2, 0], e: [.3, .1, 1] }));
  const passi = (a, b, n, et, re, sec) => { // n passi alternati di mano e piede opposto
    const q = []; let cor = a;
    for (let i = 1; i <= n; i++) { const m = mescola(a, b, i / n), l = i % 2 ? ['hR', 'fL', 'dR', 'tL'] : ['hL', 'fR', 'dL', 'tR'], o = Object.assign({}, m); if (i < n) for (const k of (i % 2 ? ['hL', 'fR'] : ['hR', 'fL'])) o[k] = mescola(a, b, (i - .6) / n)[k]; q.push([o, sec, et, re, { alza: l.slice(0, 2) }]); cor = o; }
    return q;
  };
  const muro = { muro: -.97, tappeto: .1 }, camM = { az: .75, el: .1, dist: 5.2, c: [-.2, .95, 0] };
  A['verticale-wall-walk'] = { cam: camM, scena: muro, quadri: [[wA, 1, 'Plank, piedi al muro', 'in'], ...passi(wA, wB, 3, 'Mani indietro, piedi su', 'out', .9), ...passi(wB, wC, 3, 'Avvicinati al muro', 'out', .9), ...passi(wC, wB, 3, 'Torna piano', 'in', .9), ...passi(wB, wA, 3, 'Scendi', 'in', .9)] };
  const sale = [[wA, 1, 'Plank, piedi al muro', 'in'], ...passi(wA, wB, 3, 'Sali', 'out', .8), ...passi(wB, wC, 3, 'Sali', 'out', .8)];
  A['verticale-al-muro'] = { tieni: sale.length - 1, cam: camM, scena: muro, quadri: sale };

  // ---- acrobazie: bear, poi crab
  const orso = (dx, a, b, c, d) => P(Object.assign({}, PRONO, { pel: [-.12 + dx, .56, 0], tor: [.995, .06, 0], hR: [.35 + a, .05, .2], hL: [.35 + b, .05, -.2], fR: [-.5 + c, .14, .12], fL: [-.5 + d, .14, -.12], k: [.5, -1, 0], t: [.6, -.8, 0], e: [-.8, 0, .5] }));
  const gra = (dx, a, b, c, d) => P({ pel: [0 + dx, .38, 0], tor: [-.87, .49, 0], head: [-.5, .87, 0], face: [.9, .5, 0], hR: [-.42 + a, .05, .24], hL: [-.42 + b, .05, -.24], fR: [.46 + c, .08, .14], fL: [.46 + d, .08, -.14], k: [.1, 1, 0], d: [1, 0, 0], e: [-1, 0, .2], t: [1, 0, 0] });
  A['acrobazie-animal-flow'] = { ciclico: true, cam: { az: .5, el: .25, dist: 3.26, c: [0, .42, 0] }, scena: {}, quadri: [
    [orso(0, 0, 0, 0, 0), .9, 'Bear', 'in', { taglio: true }], [orso(.08, .16, 0, 0, .16), .8, 'Mano destra, piede sinistro', 'out', { alza: ['hR', 'fL'] }], [orso(.16, .16, .16, .16, .16), .8, 'Mano sinistra, piede destro', 'in', { alza: ['hL', 'fR'] }], [orso(.08, 0, .16, .16, 0), .8, 'Indietro', 'out', { alza: ['hR', 'fL'] }], [orso(0, 0, 0, 0, 0), .8, 'Indietro', 'in', { alza: ['hL', 'fR'] }],
    [gra(0, 0, 0, 0, 0), .9, 'Crab, pancia in su', 'in', { taglio: true }], [gra(.07, .12, .02, .02, .12), .8, 'Mano destra, piede sinistro', 'out', { alza: ['hR', 'fL'] }], [gra(.14, .14, .14, .14, .14), .8, 'Mano sinistra, piede destro', 'in', { alza: ['hL', 'fR'] }], [gra(.07, .02, .12, .12, .02), .8, 'Indietro', 'out', { alza: ['hR', 'fL'] }], [gra(0, 0, 0, 0, 0), .8, 'Indietro', 'in', { alza: ['hL', 'fR'] }]] };

  // ---- tai chi
  const morbido = { h: { d: [.12, -1, .34], l: .93 }, d: [.3, -1, 0] };
  const mono = [[P(Object.assign({}, morbido, { f: [0, .08, .1] })), 1.6, 'In piedi', 'in'], [P(Object.assign({}, morbido, { pel: [0, .955, .07], fR: [0, .08, .06], fL: [.1, .44, -.06], tL: [.8, -.6, 0], kL: [1, .3, 0] })), 1.6, 'Un piede su, tieni', 'out']];
  A['tc-mono-aperti'] = { tieni: 1, cam: { az: 1, el: .1, dist: 3.96, c: [0, .93, 0] }, scena: {}, quadri: mono };
  A['tc-mono-chiusi'] = { tieni: 1, occhi: false, cam: { az: 1, el: .1, dist: 3.96, c: [0, .93, 0] }, scena: {}, quadri: mono };
  const wuji = { pel: [0, .945, 0], f: [0, .08, .16], t: [1, 0, 0] };
  A['tc-zhan-zhuang'] = { tieni: 1, cam: inPiedi, scena: {}, quadri: [[P(wuji), 2, 'Piedi alla larghezza delle spalle', 'in'], [P(Object.assign({}, wuji, { pel: [-.03, .885, 0], cur: .02, h: [.37, 1.17, .13], d: [.3, 0, -1], e: [.05, -.55, 1], k: [1, 0, .15] })), 2.6, 'Abbraccia l\'albero e tieni', 'out']] };
  const cam0 = { h: [.12, .92, .16], d: [.6, -.3, -.6], e: [-.8, 0, .7] };
  const cT = (x, o) => { const r = Object.assign({}, cam0, o); r.hR = [o.pel[0] + .06, o.pel[1] + .06, o.pel[2] + .17]; r.hL = [o.pel[0] + .06, o.pel[1] + .06, o.pel[2] - .17]; delete r.h; return P(r); };
  const sposta = (p, dx) => { const o = Object.assign({}, p); for (const k of ['pel', 'hR', 'hL', 'fR', 'fL']) o[k] = V.add(p[k], [dx, 0, 0]); return o; };
  const c0 = cT(0, { pel: [0, .89, -.08], fL: [0, .08, -.1], fR: [.02, .13, .07], tR: [.85, -.5, .1] });
  const c1 = cT(0, { pel: [.05, .86, -.07], fL: [0, .08, -.1], fR: [.5, .1, .1], tR: [.9, .42, .1] });
  const c2 = cT(0, { pel: [.34, .85, .05], fL: [0, .08, -.1], fR: [.5, .08, .1], tR: [1, 0, .1] });
  const c3 = sposta(specchia(c0), .5);
  A['tc-camminata'] = { ciclico: true, passo: 1, cam: { az: .55, el: .13, dist: 3.96, c: [0, .9, 0] }, scena: { righe: true }, quadri: [
    [c1, 2, 'Appoggia il tallone, senza peso', 'in', { alza: ['fR'] }], [c2, 2.2, 'Versa il peso', 'out'], [c3, 2, 'Raccogli', 'in'],
    [sposta(specchia(c1), .5), 2, 'Appoggia il tallone, senza peso', 'in', { alza: ['fL'] }], [sposta(specchia(c2), .5), 2.2, 'Versa il peso', 'out'], [sposta(c0, 1), 2, 'Raccogli', 'in']] };
  const bd = Object.assign({}, wuji, { pel: [0, .955, 0] });
  A['tc-cielo'] = { cam: { az: 1, el: .1, dist: 5, c: [0, 1.08, 0] }, scena: {}, quadri: [
    [P(Object.assign({}, bd, { pel: [0, .93, 0], h: [.2, .92, .07], d: [.1, 0, -1], e: [-.2, -.4, 1] })), 2.4, 'Mani giù al centro', 'out'],
    [P(Object.assign({}, bd, { h: [.22, 1.32, .08], d: [.1, .1, -1], e: [-.1, -.3, 1] })), 2, 'Salgono al petto', 'in'],
    [P(Object.assign({}, bd, { h: [.03, 1.95, .09], d: [0, .1, -1], e: [-.1, 0, 1], head: [-.12, 1, 0], face: [1, .45, 0] })), 2.4, 'Reggi il cielo', 'in'],
    [P(Object.assign({}, bd, { h: { d: [.06, .1, 1], l: .995 }, d: [0, 0, 1], e: [0, -1, 0] })), 2.4, 'Apri di lato', 'out']] };

  // ---- yoga
  const suk = P(siede);
  A['yo-respiro'] = { tieni: 0, cam: { az: 1, el: .22, dist: 2.64, c: [.05, .42, 0] }, scena: {}, quadri: [[suk, 1.5, 'Seduto, respiro naturale', '']] };
  const quad = (cur, pel, tor, head, face) => P({ pel, tor, cur, head, face, h: [.42, .05, .18], d: [1, 0, 0], e: [-1, 0, .3], f: [-.47, .08, .12], t: [-1, -.1, 0], k: [.5, -1, 0] });
  A['yo-onda'] = { cam: { az: .2, el: .16, dist: 2.73, c: [0, .42, 0] }, scena: {}, quadri: [[quad(-.055, [-.06, .53, 0], [.992, .125, 0], [.72, .7, 0], [.8, .6, 0]), 3.6, 'Ventre: il petto si apre', 'in'], [quad(.1, [-.05, .53, 0], [.99, .13, 0], [.75, -.65, 0], [-.5, -.85, 0]), 3.6, 'Cresta: la schiena si arrotonda', 'out']] };
  const X = .35, monta = { f: [X, .08, .09], t: [1, 0, 0] };
  const mont = P(Object.assign({}, monta, { pel: [X, .965, 0] })), alto = P(Object.assign({}, monta, { pel: [X, .965, 0], h: { d: [-.04, 1, -.05], l: .995 }, d: [0, 1, 0], e: [0, 0, 1], head: [-.1, 1, 0], face: [1, .4, 0] }));
  const aperte = P(Object.assign({}, monta, { pel: [X, .965, 0], h: { d: [.1, .1, 1], l: .995 }, d: [0, 0, 1], e: [0, -1, .2] }));
  const utt = P(Object.assign({}, monta, { pel: [.26, .9, 0], tor: [.31, -.944, 0], cur: .05, head: [-.05, -1, 0], face: [-1, 0, 0], h: [.5, .06, .17], d: [1, -.1, 0], e: [-.2, .2, 1], k: [1, 0, 0] }));
  const mez = P(Object.assign({}, monta, { pel: [.22, .92, 0], tor: [.99, -.1, 0], head: [1, .15, 0], face: [.5, -.8, 0], h: [.46, .44, .12], d: [.3, -1, 0], e: [0, .2, 1], k: [1, 0, 0] }));
  const lun = P(Object.assign({}, PRONO, { pel: [-.02, .45, 0], tor: [.97, .2, 0], head: [1, .35, 0], face: [.9, -.4, 0], h: [.5, .05, .2], e: [-.8, 0, .5], fR: [-.72, .14, .09], tR: [.45, -.9, 0], kR: [.1, -1, 0], fL: [X, .08, -.09], tL: [1, 0, 0], kL: [1, .3, 0] }));
  const plk = teso(-.77, .59, .5);
  const cob = P(Object.assign({}, PRONO, { pel: [.04, .12, 0], tor: [.74, .67, 0], cur: -.05, head: [.35, .94, 0], face: [.95, .25, 0], h: [.5, .05, .2], e: [-1, 0, .3], f: [-.8, .08, .08], t: [-1, -.15, 0] }));
  const cane = P(caneP);
  A['yo-saluto'] = { ciclico: true, cam: { az: .35, el: .13, dist: 4.9, c: [-.02, .85, 0] }, scena: { tappeto: -.05 }, quadri: [
    [mont, 1.4, 'Montagna', 'out'], [aperte, 1.4, 'Apri le braccia', 'in'], [alto, 1.6, 'Braccia al cielo', 'in'], [utt, 3, 'Piegati in avanti', 'out'], [mez, 2.2, 'Mezza sollevata', 'in'], [lun, 2.4, 'Piede destro indietro', 'out', { alza: ['fR'] }], [plk, 2.2, 'Plank', 'in', { alza: ['fL'] }], [cob, 2.8, 'Cobra', 'in'], [cane, 3, 'Cane a testa in giù', 'out'], [cane, 3.2, 'Resta un respiro', 'in'], [lun, 2.4, 'Piede sinistro avanti', 'out', { alza: ['fL'] }], [utt, 2.4, 'Piedi uniti, piegati', 'out', { alza: ['fR'] }], [alto, 3, 'Risali, braccia al cielo', 'in'], [aperte, 1.2, 'Scendi con le braccia', 'out']] };
  const g2 = { hip: [-1, 0, 0], sho: [-1, 0, 0], face: [-1, 0, 0], fR: [-.62, .08, .02], tR: [-1, 0, 0], fL: [.6, .08, 0], tL: [.15, 0, 1], kL: [.3, 0, 1], kR: [-1, .3, .1], hR: { d: [-1, .02, 0], l: .995 }, hL: { d: [1, .02, 0], l: .995 }, dR: [-1, 0, 0], dL: [1, 0, 0], e: [0, -1, 0] };
  A['yo-guerriero'] = { tieni: 1, cam: { az: -.3, el: .1, dist: 4.05, c: [0, .75, 0] }, scena: {}, quadri: [[P(Object.assign({}, g2, { pel: [-.02, .72, 0], kR: [-.6, 0, 1], face: [0, 0, 1] })), 2, 'Gambe larghe, braccia aperte', 'in'], [P(Object.assign({}, g2, { pel: [-.13, .6, 0] })), 2.2, 'Piega il ginocchio e tieni', 'out']] };
  const pas = { pel: [-.4, .12, 0], f: [.456, .085, .07], t: [.15, 1, 0], k: [0, 1, 0] };
  A['yo-pinza'] = { tieni: 1, cam: { az: .35, el: .16, dist: 3.4, c: [0, .54, 0] }, scena: {}, quadri: [[P(Object.assign({}, pas, { h: { d: [.05, 1, 0], l: .995 }, d: [0, 1, 0], e: [0, 0, 1] })), 2.4, 'Allungati', 'in'], [P(Object.assign({}, pas, { pel: [-.376, .12, 0], tor: [.8, .6, 0], cur: .05, head: [.9, .3, 0], face: [.45, -.9, 0], h: [.38, .19, .1], d: [1, -.1, 0], e: [0, .1, 1] })), 3, 'Piegati e resta', 'out']] };
  return A;
})();
if (typeof module !== 'undefined') module.exports = POSE;
