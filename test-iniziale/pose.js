// Le pose dell'omino per ogni prova. Convenzioni in corpo-mobile.js.
// Ogni animazione: { quadri: [[posa, secondi per arrivarci, etichetta, respiro, opzioni]], tieni, cam, scena }
//   respiro: 'in' | 'out' | ''      opzioni: { alza: ['hR'], taglio: true }
//   tieni = indice del quadro in cui ci si ferma (prove a tempo)
//   passo = metri percorsi a ogni ciclo (l'inquadratura segue)
if (typeof module !== 'undefined') { var { V, risolvi, scheletro, mescola, specchia } = require('./corpo-mobile.js'); }

var POSE = (() => {
  const giu = (z, x) => ({ d: [x || .06, -1, z * .14], l: .985 });
  const BASE = {
    pel: [0, .969, 0], tor: [0, 1, 0], cur: 0, rialzo: 0, hip: [0, 0, 1], sho: [0, 0, 1], head: [0, 1, 0], face: [1, 0, 0],
    hR: giu(1), hL: giu(-1), fR: [0, .08, .1], fL: [0, .08, -.1],
    eR: [-1, 0, .3], eL: [-1, 0, -.3], kR: [1, 0, .08], kL: [1, 0, -.08],
    dR: [.1, -1, 0], dL: [.1, -1, 0], tR: [1, 0, .12], tL: [1, 0, -.12],
  };
  // coppie: {h:[x,y,z]} vale per tutti e due i lati, con z specchiata
  const coppie = (o, r = {}) => {
    for (const [k, v] of Object.entries(o)) {
      if (k.length === 1) { const sp = Array.isArray(v) ? [v[0], v[1], -v[2]] : { d: [v.d[0], v.d[1], -v.d[2]], l: v.l }; r[k + 'R'] = v; r[k + 'L'] = sp; } else r[k] = v;
    }
    return r;
  };
  const P = (o, da) => risolvi(coppie(o, Object.assign({}, da || BASE)));
  const piedi = (x, y, z, extra) => Object.assign({ f: [x, y, z] }, extra);

  // Corpo teso da un perno (caviglie o ginocchia) fino alle spalle a quota sy.
  const trave = (px, py, gamba, sy) => { const L = gamba + .46, s = (sy - py) / L, c = Math.sqrt(1 - s * s); return { pel: [px + gamba * c, py + gamba * s, 0], tor: [c, s, 0], sx: px + L * c, c, s }; };
  const PRONO = { head: [1, .12, 0], face: [.35, -1, 0], k: [.1, -1, 0], t: [.45, -.9, 0], d: [1, 0, 0] };
  // Cerca il valore che porta il gomito dove serve: braccia quasi tese (o gomito a terra),
  // tenendo conto che la spalla si muove con la scapola.
  const cerca = (fa, lo, hi, errore) => { for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (errore(scheletro(risolvi(fa(m)))) > 0) hi = m; else lo = m; } return risolvi(fa(lo)); };
  const TESE = s => Math.max(s.manca.hR, s.manca.hL) > 0 || Math.min(s.ang.gomitoR, s.ang.gomitoL) < 5 ? 1 : -1, GOMITO = s => s.gomR[1] - .046;
  const teso = (px, sy, mx, o) => typeof sy === 'function' ? cerca(v => Object.assign({}, BASE, tesoA(px, v, mx, o)), .3, .72, sy) : P(tesoA(px, sy, mx, o));
  const ginocchia = (px, sy, mx, o) => typeof sy === 'function' ? cerca(v => Object.assign({}, BASE, ginocchiaA(px, v, mx, o)), .3, .72, sy) : P(ginocchiaA(px, sy, mx, o));
  const tesoA = (px, sy, mx, o) => { const t = trave(px, .15, .885, sy); return coppie(Object.assign({}, PRONO, { pel: t.pel, tor: t.tor, f: [px, .15, .09], h: [mx, .033, .21], e: [-.8, .2, .55] }, o)); };
  const ginocchiaA = (px, sy, mx, o) => { const t = trave(px, .06, .47, sy); return coppie(Object.assign({}, PRONO, { pel: t.pel, tor: t.tor, f: [px - .415, .1, .1], t: [-1, -.1, 0], h: [mx, .033, .21], e: [-.8, .2, .55] }, o)); };
  const avamb = (sx) => ({ h: [sx + .26, .04, .19], e: [0, -1, 0], d: [1, 0, 0] });

  const A = {};
  const fianco = { az: .32, el: .2, dist: 2.99, c: [0, .42, 0] }, inPiedi = { az: .95, el: .13, dist: 3.96, c: [0, .93, 0] };

  // ---- spinta
  A['pushup-ginocchia'] = { cam: fianco, scena: {}, quadri: [[ginocchia(-.55, TESE, .24), 1.6, 'Spingi', 'out'], [ginocchia(-.55, .22, .24), 2.2, 'Scendi', 'in']] };
  A['pushup-standard'] = { cam: fianco, scena: {}, quadri: [[teso(-.78, TESE, .51), 1.6, 'Spingi', 'out'], [teso(-.78, .22, .51), 2.2, 'Scendi', 'in']] };
  const caneP = { pel: [-.16, .8, 0], tor: [.66, -.75, 0], head: [.7, -.7, 0], face: [-.75, -.6, 0], h: [.5, .033, .2], e: [-.3, .3, .9], d: [1, 0, 0], f: [-.6, .08, .1], t: [1, 0, 0], k: [1, .3, 0] };
  const caneA = o => cerca(v => Object.assign({}, BASE, coppie(Object.assign({}, caneP, o, { h: [v, .033, .2] }))), .4, .75, TESE);
  A['pike-pushup'] = { cam: { az: .3, el: .15, dist: 3.08, c: [0, .45, 0] }, scena: {}, quadri: [
    [P(Object.assign({}, caneP, { f: [-.58, .13, .1], t: [.7, -.7, 0] })), 1.6, 'Spingi', 'out'],
    [P(Object.assign({}, caneP, { pel: [.0, .7, 0], tor: [.5, -.866, 0], head: [.95, -.2, 0], face: [-.2, -1, 0], f: [-.58, .15, .1], t: [.6, -.8, 0] })), 2.2, 'Testa verso terra', 'in']] };

  // ---- trazione
  const sup = { pel: [0, .12, 0], tor: [1, .02, 0], head: [1, .05, 0], face: [.1, -1, 0], f: { d: [-1, -.02, .06], l: .9995 }, t: [-1, -.2, 0], k: [0, -1, 0], d: [1, 0, 0], h: [.62, .06, .46], e: [-1, .1, .7] };
  const supU = Object.assign({}, sup, { tor: [.965, .26, 0], head: [1, .3, 0], face: [.4, -1, 0], f: { d: [-1, .1, .06], l: .9995 } });
  A['superman-wty'] = { cam: { az: .55, el: .62, dist: 3.08, c: [-.05, .15, 0] }, scena: {}, quadri: [
    [P(sup), 1.4, 'Riposa', 'in'], [P(Object.assign({}, supU, { h: [.62, .3, .46] })), 1.2, 'W', 'out'],
    [P(Object.assign({}, supU, { h: { d: [0, .1, 1], l: .999 }, d: [0, 0, 1] })), 1.2, 'T', ''], [P(Object.assign({}, supU, { h: { d: [.8, .22, .6], l: .999 }, d: [.8, .1, .6] })), 1.2, 'Y', '']] };
  A['rematore-fascia'] = { cam: { az: .45, el: .14, dist: 4.05, c: [.35, .9, 0] }, scena: { fascia: [1.15, 1.15, 0], tappeto: .2 }, quadri: [
    [P({ pel: [0, .93, 0], f: [0, .08, .16], h: { d: [1, -.32, -.1], l: .999 }, d: [1, -.1, 0], e: [0, -1, .3], mR: -1, mL: -1 }), 2, 'Torna piano', 'in'],
    [P({ pel: [0, .93, 0], f: [0, .08, .16], h: [.13, 1.1, .25], d: [1, 0, 0], e: [-1, -.1, .15], mR: -1, mL: -1 }), 1.4, 'Tira, scapole strette', 'out']] };

  // ---- core
  const sdr = { pel: [0, .12, 0], tor: [-1, 0, 0], head: [-1, .12, 0], face: [.1, 1, 0], f: [.884, .09, .07], t: [.5, .85, 0], k: [0, 1, 0], h: { d: [-1, .03, .15], l: .999 }, d: [-1, 0, 0], e: [0, 1, .5] };
  A['hollow-body-hold'] = { tieni: 1, cam: { az: .25, el: .2, dist: 3.17, c: [-.05, .25, 0] }, scena: {}, quadri: [[P(sdr), 1.6, 'A terra', 'in'], [P(Object.assign({}, sdr, { pel: [0, .13, 0], tor: [-.93, .34, 0], cur: .045, head: [-.8, .6, 0], face: [.7, .7, 0], f: { d: [.95, .3, .05], l: .9995 }, t: [1, .3, 0], h: { d: [-.86, .5, .1], l: .999 }, d: [-.86, .5, 0] })), 1.8, 'Tieni', 'out']] };
  const tuck = { pel: [0, .12, 0], cur: .05, h: [.02, .033, .22], d: [1, 0, 0], e: [-1, 0, .3], k: [.3, 1, 0], f: [.36, .08, .08], t: [1, 0, 0] };
  A['l-sit-tuck-hold'] = { tieni: 1, cam: { az: .6, el: .16, dist: 2.64, c: [.1, .42, 0] }, scena: {}, quadri: [[P(tuck), 1.4, 'Seduto', 'in'], [P(Object.assign({}, tuck, { pel: [-.03, .145, 0], cur: .085, f: [.33, .16, .07], t: [1, .1, 0] })), 1.4, 'Sollevati e tieni', 'out']] };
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
  const ponte = { pel: [0, .12, 0], tor: [-1, 0, 0], head: [-1, .1, 0], face: [.1, 1, 0], f: [.42, .08, .12], k: [.1, 1, 0], h: [.03, .033, .3], e: [0, .3, 1], d: [1, 0, 0] };
  A['ponte-spalle'] = { cam: { az: .3, el: .18, dist: 2.82, c: [-.05, .3, 0] }, scena: { tappeto: -.1 }, quadri: [[P(ponte), 2, 'Scendi', 'in'], [P(Object.assign({}, ponte, { pel: [-.08, .385, 0], tor: [-.8, -.6, 0], head: [-1, .22, 0], face: [.3, 1, 0] })), 1.6, 'Bacino su', 'out']] };

  // ---- linea del corpo
  const pg = trave(-.5, .06, .47, .34), pa = trave(-.72, .15, .885, .34);
  const plankG = ginocchia(-.5, GOMITO, 0, avamb(pg.sx + .02)), plankA = teso(-.72, GOMITO, 0, avamb(pa.sx + .02));
  A['plank-ginocchia-avambracci'] = { tieni: 1, cam: fianco, scena: {}, quadri: [[ginocchia(-.5, .34, 0, Object.assign(avamb(pg.sx), { pel: [pg.pel[0] - .1, .4, 0], tor: V.norm(V.sub([pg.sx, .34, 0], [pg.pel[0] - .1, .4, 0])) })), 1.4, 'Preparati', 'in'], [plankG, 1.4, 'Allineati e tieni', 'out']] };
  A['plank-avambracci'] = { tieni: 1, cam: fianco, scena: {}, quadri: [[teso(-.72, .34, 0, Object.assign(avamb(pa.sx), { pel: [.1, .2, 0], tor: V.norm(V.sub([pa.sx, .34, 0], [.1, .2, 0])), f: [-.72, .15, .09], k: [0, -1, 0] })), 1.4, 'Preparati', 'in'], [plankA, 1.4, 'Allineati e tieni', 'out']] };
  const pm = teso(-.78, TESE, .49), su = l => P({ ['f' + l]: V.add(pm['f' + l], [-.02, .24, 0]), ['t' + l]: [-.5, -.85, 0] }, pm);
  A['plank-sollevamento-gamba'] = { ciclico: true, cam: fianco, scena: {}, quadri: [[pm, 1, 'Plank', 'in'], [su('R'), 1.1, 'Gamba destra', 'out'], [pm, 1, 'Plank', 'in'], [su('L'), 1.1, 'Gamba sinistra', 'out']] };

  // ---- gambe
  const palo = [.42, .2];
  const sq = { f: [0, .08, .16], t: [1, 0, .25], k: [1, 0, .4], hR: [.4, 1.08, .2], dR: [.5, .8, 0], eR: [0, -1, .4] };
  A['squat-assistito'] = { cam: Object.assign({}, inPiedi, { az: .12 }), scena: { palo }, quadri: [
    [P(Object.assign({}, sq, { pel: [0, .95, 0] })), 1.8, 'Sali', 'out'],
    [P(Object.assign({}, sq, { pel: [-.24, .34, 0], tor: [.5, .86, 0], head: [.2, 1, 0], hL: { d: [1, .1, 0], l: .99 }, dL: [1, 0, 0], eL: [0, -1, 0] })), 2.4, 'Scendi, talloni a terra', 'in']] };
  const manF = p => ({ h: [p[0] + .02, p[1] + .08, .2], e: [-.6, 0, 1], d: [.5, -.6, -.4] });
  const bul = p => P(Object.assign({ pel: p, fR: [.3, .08, .08], tR: [1, 0, 0], kR: [1, .1, 0], fL: [-.6, .49, -.1], tL: [-1, -.12, 0], kL: [.5, -1, 0], tor: [.27, 1, 0] }, manF(p)));
  A['squat-bulgaro'] = { cam: { az: .5, el: .12, dist: 3.87, c: [-.12, .8, 0] }, scena: { sedia: -.72 }, quadri: [[bul([0, .88, 0]), 1.6, 'Sali', 'out'], [bul([-.05, .52, 0]), 2.4, 'Scendi dritto', 'in']] };
  const pi = { fR: [0, .08, .05], tR: [1, 0, 0], kR: [1, 0, .15], h: [.38, 1.06, .04], d: [.4, .9, 0], e: [0, -1, .5], tL: [.5, .85, 0], kL: [0, 1, 0] };
  A['pistol-squat-assistito'] = { cam: { az: .6, el: .12, dist: 3.87, c: [.15, .85, 0] }, scena: { palo: [.42, 0] }, quadri: [
    [P(Object.assign({}, pi, { pel: [-.02, .94, .03], fL: { d: [.62, -.78, 0], l: .9995 } })), 1.8, 'Sali', 'out'],
    [P(Object.assign({}, pi, { pel: [-.24, .34, .03], tor: [.5, .86, 0], fL: { d: [1, -.06, -.12], l: .9995 } })), 2.6, 'Scendi, tallone a terra', 'in']] };

  // ---- flessibilita'
  const n90 = { pel: [0, .12, 0], tor: [-.12, .99, 0], hR: [-.2, .033, .26], hL: [-.2, .033, -.26], d: [-1, 0, 0], e: [-1, 0, .2], fR: [.38, .08, -.2], kR: [.7, .05, .7], tR: [.2, 0, -1], fL: [-.2, .08, -.55], kL: [.75, .08, -.6], tL: [-1, 0, -.1], hip: [.17, 0, .98] };
  const nA = P(n90), nM = P(Object.assign({}, n90, { hip: [0, 0, 1], fR: [.38, .08, .3], fL: [.38, .08, -.3], kR: [.2, 1, .1], kL: [.2, 1, -.1], tR: [1, 0, .2], tL: [1, 0, -.2] }));
  const nB = P(Object.assign({}, n90, { hip: [.08, 0, 1], fR: [.38, .08, .06], fL: [.2, .08, -.5], kR: [.6, .7, .55], kL: [.72, .5, -.5], tR: [.7, 0, -.4], tL: [.8, 0, -.6] }));
  const nC = P(Object.assign({}, n90, { hip: [.14, 0, .98], fR: [.38, .08, -.1], fL: [.02, .12, -.56], kR: [.7, .3, .7], kL: [.75, .22, -.6], tR: [.5, 0, -.8], tL: [-.1, -.2, -1] }));
  A['anche-90-90'] = { cam: { az: 1.15, el: .5, dist: 2.99, c: [.05, .3, 0] }, scena: {}, quadri: [[nA, .8, 'Appoggia', 'out'], [nC, .6, 'Ginocchia su', 'in'], [nB, .6, 'Ginocchia su', 'in'], [nM, .8, 'Ginocchia su', 'in'], [specchia(nB), .7, 'Appoggia', 'out'], [specchia(nC), .6, 'Appoggia', 'out'], [specchia(nA), .7, 'Appoggia', 'out'], [specchia(nC), .6, 'Ginocchia su', 'in'], [specchia(nB), .6, 'Ginocchia su', 'in'], [nM, .8, 'Ginocchia su', 'in'], [nB, .7, 'Appoggia', 'out'], [nC, .6, 'Appoggia', 'out']] };
  const siede = { pel: [0, .13, 0], fR: [.27, .08, -.12], fL: [.2, .08, .1], kR: [.8, -.25, .7], kL: [.8, -.25, -.7], tR: [.2, 0, -1], tL: [.2, 0, 1], h: [.3, .23, .28], d: [1, -.1, 0], e: [-.3, -1, .4] };
  const loto = Object.assign({}, siede, { fR: [.22, .185, -.17], tR: [-.1, .1, -1], fL: [.24, .08, .12] });
  A['loto-half-attivo'] = { tieni: 1, cam: { az: 1.1, el: .42, dist: 2.55, c: [.05, .38, 0] }, scena: {}, quadri: [[P(Object.assign({}, loto, { hR: [.22, .29, -.05], hL: [.17, .29, -.2], dR: [0, -.3, -1], dL: [.6, -.3, .3] })), 1.6, 'Sistema il piede', 'in'], [P(Object.assign({}, loto, { h: [.24, .5, .34], d: [1, .15, .2] })), 1.6, 'Lascia le mani e tieni', 'out']] };
  const af = { fR: [.36, .08, .09], tR: [1, 0, 0], kR: [1, .3, 0], fL: [-.815, .08, -.1], tL: [-1, -.1, 0], kL: [.2, -1, 0] };
  A['spaccata-affondo'] = { cam: { az: .35, el: .16, dist: 3.26, c: [-.15, .5, 0] }, scena: { tappeto: -.1 }, quadri: [
    [P(Object.assign({}, af, { pel: [-.11, .415, 0], tor: [.32, .95, 0], cur: -.03, h: [.3, .56, .1], d: [.9, -.3, 0], e: [-.3, -.6, .8] })), 2.4, 'Affondo, bacino basso', 'out'],
    [P(Object.assign({}, af, { pel: [-.37, .53, 0], tor: [.84, .54, 0], cur: .03, head: [.9, .35, 0], face: [.5, -.8, 0], tR: [.35, .93, 0], h: [.2, .3, .13], d: [.8, -.5, 0], e: [-.3, .2, .9] })), 2.4, 'Distendi la gamba', 'in']] };

  // ---- equilibrio sulle mani (muro alle spalle dell'omino, a x = -0.95)
  const wA = teso(-.82, TESE, .45);
  const dritta = fa => cerca(v => Object.assign({}, BASE, coppie(Object.assign({}, PRONO, fa(v)))), .85, 1.3, TESE);
  const wB = dritta(v => ({ muro: true, pel: [-.12, v, 0], tor: [.5, -.866, 0], h: [.19, .033, .2], f: [-.8, v + .47, .08], t: [-1, -.35, 0], k: [-.2, -1, 0], head: [.6, -.8, 0], face: [-.8, -.6, 0], e: [.3, .2, 1] }));
  const wC = dritta(v => ({ muro: true, pel: [-.68, v, 0], tor: [.12, -.992, 0], h: [-.6, .033, .2], f: [-.81, v + .84, .06], t: [-.6, .75, 0], k: [-1, 0, 0], head: [.12, -1, 0], face: [-1, -.2, 0], e: [.3, .1, 1] }));
  const passi = (a, b, n, et, re, sec) => { // n passi alternati di mano e piede opposto
    const q = []; let cor = a;
    for (let i = 1; i <= n; i++) { const m = mescola(a, b, i / n), l = i % 2 ? ['hR', 'fL', 'dR', 'tL'] : ['hL', 'fR', 'dL', 'tR'], o = Object.assign({}, m); if (i < n) for (const k of (i % 2 ? ['hL', 'fR'] : ['hR', 'fL'])) o[k] = mescola(a, b, (i - .3) / n)[k]; q.push([o, sec, et, re, { alza: l.slice(0, 2) }]); cor = o; }
    return q;
  };
  const muro = { muro: -.97, tappeto: .1 }, camM = { az: .75, el: .1, dist: 5.2, c: [-.2, .95, 0] };
  A['verticale-wall-walk'] = { cam: camM, scena: muro, quadri: [[wA, 1, 'Plank, piedi al muro', 'in'], ...passi(wA, wB, 3, 'Mani indietro, piedi su', 'out', .9), ...passi(wB, wC, 3, 'Avvicinati al muro', 'out', .9), ...passi(wC, wB, 3, 'Torna piano', 'in', .9), ...passi(wB, wA, 3, 'Scendi', 'in', .9)] };
  const sale = [[wA, 1, 'Plank, piedi al muro', 'in'], ...passi(wA, wB, 3, 'Sali', 'out', .8), ...passi(wB, wC, 3, 'Sali', 'out', .8)];
  A['verticale-al-muro'] = { tieni: sale.length - 1, cam: camM, scena: muro, quadri: sale };

  // ---- acrobazie: bear, poi crab
  const orso = (dx, a, b, c, d) => P(Object.assign({}, PRONO, { pel: [-.12 + dx, .56, 0], tor: [.995, .06, 0], hR: [.35 + a, .033, .2], hL: [.35 + b, .033, -.2], fR: [-.5 + c, .14, .12], fL: [-.5 + d, .14, -.12], k: [.5, -1, 0], t: [.6, -.8, 0], e: [-.8, 0, .5] }));
  const gra = (dx, a, b, c, d) => P({ pel: [0 + dx, .38, 0], tor: [-.87, .49, 0], head: [-.5, .87, 0], face: [.9, .5, 0], hR: [-.42 + a, .033, .24], hL: [-.42 + b, .033, -.24], fR: [.46 + c, .08, .14], fL: [.46 + d, .08, -.14], k: [.1, 1, 0], d: [1, 0, 0], e: [-1, 0, .2], t: [1, 0, 0] });
// il granchio girato di mezzo giro: dal kick-through ci si arriva rotolando attorno al corpo, con la testa sempre dalla stessa parte
  const mezzoGiro = p => { const o = Object.assign({}, p); for (const k of [...'hfekdt'].flatMap(c => [c + 'R', c + 'L']).concat(['pR', 'pL', 'pel', 'tor', 'head', 'face', 'hip', 'sho'])) if (Array.isArray(o[k])) o[k] = [-o[k][0], o[k][1], -o[k][2]]; return o; };
  const granchio = (...q) => { const o = mezzoGiro(gra(...q)); for (const k of ['pel', 'hR', 'hL', 'fR', 'fL']) o[k] = V.add(o[k], [0, 0, -.3]); return Object.assign(o, { dR: V.norm([-.2, 0, -1]), dL: V.norm([-.2, 0, -1]) }); }; // la mano sinistra resta il perno: il corpo le passa di fianco
  // kick-through: mano sinistra e piede destro a terra, il petto si apre a destra, la gamba sinistra passa sotto e calcia
  const kick = x => P({ pel: [-.05, .4, x ? .0 : -.02], tor: [.74, .67, -.04], hip: [-.46, .85, .2], sho: [-.48, .87, .05], cur: .02, head: [.8, .6, .1], face: [.1, .05, 1], hL: [.42, .033, -.12], dL: [.4, 0, -1], eL: [-.3, .1, -1], hR: [.12, .76, .2], dR: [.4, .5, .5], eR: [-1, .3, .3], fR: [-.4, .14, 0], tR: [.5, -.82, .3], kR: [.2, .7, .9], fL: x ? { d: [.1, -.28, 1], l: .985 } : [-.14, .2, .14], tL: x ? [.1, .5, 1] : [.3, -.5, .8], kL: [.1, 1, .2] });
  A['acrobazie-animal-flow'] = { ciclico: true, cam: { az: .5, el: .25, dist: 3.4, c: [0, .42, 0] }, scena: {}, quadri: [
    [orso(0, 0, 0, 0, 0), .9, 'Bestia', 'in'], [orso(.08, .16, 0, 0, .16), .8, 'Mano destra, piede sinistro', 'out', { alza: ['hR', 'fL'] }], [orso(.16, .16, .16, .16, .16), .8, 'Mano sinistra, piede destro', 'in', { alza: ['hL', 'fR'] }], [orso(.08, 0, .16, .16, 0), .8, 'Indietro', 'out', { alza: ['hR', 'fL'] }], [orso(0, 0, 0, 0, 0), .8, 'Indietro', 'in', { alza: ['hL', 'fR'] }],
    [kick(0), 1, 'Stacca la mano destra, il ginocchio sinistro passa sotto', 'in'], [kick(1), .8, 'Calcia: kick-through', 'out'], [kick(0), .8, 'Richiama la gamba', 'in'],
    [granchio(0, 0, 0, 0, 0), 1.3, 'Granchio, pancia in su', 'in', { alza: ['fR', 'fL'] }], [granchio(.07, .12, .02, .02, .12), .8, 'Mano destra, piede sinistro', 'out', { alza: ['hR', 'fL'] }], [granchio(.14, .14, .14, .14, .14), .8, 'Mano sinistra, piede destro', 'in', { alza: ['hL', 'fR'] }], [granchio(.07, .02, .12, .12, .02), .8, 'Indietro', 'out', { alza: ['hR', 'fL'] }], [granchio(0, 0, 0, 0, 0), .8, 'Indietro', 'in', { alza: ['hL', 'fR'] }],
    [kick(0), 1.3, 'Torna sotto', 'out', { alza: ['fR', 'fL'] }]] };

  // ---- tai chi
  const morbido = { h: { d: [.12, -1, .34], l: .93 }, d: [.3, -1, 0] };
  const mono = [[P(Object.assign({}, morbido, { f: [0, .08, .1] })), 1.6, 'In piedi', 'in'], [P(Object.assign({}, morbido, { pel: [0, .955, .105], f: [0, .08, .1] })), 1.2, 'Porta il peso su un piede', ''], [P(Object.assign({}, morbido, { pel: [0, .955, .108], fR: [0, .08, .1], fL: [.1, .44, -.02], tL: [.8, -.6, 0], kL: [1, .3, 0] })), 1.4, 'Un piede su, tieni', 'out']];
  A['tc-mono-aperti'] = { tieni: 2, cam: { az: 1, el: .1, dist: 3.96, c: [0, .93, 0] }, scena: {}, quadri: mono };
  A['tc-mono-chiusi'] = { tieni: 2, occhi: false, cam: { az: 1, el: .1, dist: 3.96, c: [0, .93, 0] }, scena: {}, quadri: mono };
  const wuji = { pel: [0, .945, 0], f: [0, .08, .16], t: [1, 0, 0] };
  A['tc-zhan-zhuang'] = { tieni: 1, cam: inPiedi, scena: {}, quadri: [[P(wuji), 2, 'Piedi alla larghezza delle spalle', 'in'], [P(Object.assign({}, wuji, { pel: [-.03, .885, 0], cur: .02, h: [.37, 1.17, .19], d: [.3, 0, -1], e: [.05, -.55, 1], k: [1, 0, .15] })), 2.6, 'Abbraccia l\'albero e tieni', 'out']] };
  const cam0 = { h: [.12, .92, .16], d: [.6, -.3, -.6], e: [-.8, 0, .7] };
  const cT = (x, o) => { const r = Object.assign({}, cam0, o); r.hR = [o.pel[0] + .06, o.pel[1] + .06, o.pel[2] + .205]; r.hL = [o.pel[0] + .06, o.pel[1] + .06, o.pel[2] - .205]; delete r.h; return P(r); };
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
    [P(Object.assign({}, bd, { pel: [0, .93, 0], h: [.2, .92, .16], d: [.1, 0, -1], e: [-.2, -.4, 1] })), 2.4, 'Mani giù al centro', 'out'],
    [P(Object.assign({}, bd, { h: [.24, 1.3, .16], d: [.1, .1, -1], e: [-.1, -.3, 1] })), 2, 'Salgono al petto', 'in'],
    [P(Object.assign({}, bd, { h: [.03, 1.95, .17], d: [0, .1, -1], e: [-.1, 0, 1], head: [-.12, 1, 0], face: [1, .45, 0] })), 2.4, 'Reggi il cielo', 'in'],
    [P(Object.assign({}, bd, { h: { d: [.06, .1, 1], l: .999 }, d: [0, 0, 1], e: [0, -1, 0] })), 2.4, 'Apri di lato', 'out']] };

  // ---- yoga
  const suk = P(siede);
  A['yo-respiro'] = { tieni: 0, cam: { az: 1, el: .22, dist: 2.64, c: [.05, .42, 0] }, scena: {}, quadri: [[suk, 1.5, 'Seduto, respiro naturale', '']] };
const quad = (cur, ond, pel, tor, head, face) => P({ pel, tor, cur, ond, head, face, h: [.42, .033, .18], d: [1, 0, 0], e: [-1, 0, .3], f: [-.47, .08, .12], t: [-1, -.1, 0], k: [.5, -1, 0] });
  // l'onda parte dal coccige e arriva alla testa per ultima: cur = quanto si curva, ond = quale meta' della schiena e' gia' partita
  A['yo-onda'] = { cam: { az: .2, el: .16, dist: 2.73, c: [0, .42, 0] }, scena: {}, quadri: [
    [quad(.1, 0, [-.05, .53, 0], [.99, .13, 0], [.75, -.65, 0], [-.5, -.85, 0]), 1.3, 'Per ultima la testa si lascia andare', 'out'],
    [quad(.02, -.038, [-.055, .53, 0], [.992, .125, 0], [.8, -.6, 0], [-.4, -.9, 0]), 1.4, 'Il coccige sale, la testa aspetta', 'in'],
    [quad(-.05, -.012, [-.06, .53, 0], [.992, .125, 0], [.98, -.1, 0], [.15, -1, 0]), 1.3, 'Scendono ombelico e sterno', 'in'],
    [quad(-.055, 0, [-.06, .53, 0], [.992, .125, 0], [.72, .7, 0], [.8, .6, 0]), 1.3, 'Per ultima la testa si alza', 'in'],
    [quad(.02, .038, [-.055, .53, 0], [.99, .13, 0], [.75, .65, 0], [.75, .5, 0]), 1.4, 'Il coccige rientra, la testa aspetta', 'out'],
    [quad(.095, .012, [-.05, .53, 0], [.99, .13, 0], [.98, .05, 0], [.3, -.95, 0]), 1.3, 'Salgono ombelico e sterno', 'out']] };
  const X = .35, monta = { f: [X, .08, .09], t: [1, 0, 0] };
  const mont = P(Object.assign({}, monta, { pel: [X, .969, 0] })), alto = P(Object.assign({}, monta, { pel: [X, .969, 0], h: { d: [-.04, 1, -.05], l: .999 }, d: [0, 1, 0], e: [0, 0, 1], head: [-.1, 1, 0], face: [1, .4, 0] }));
  const aperte = P(Object.assign({}, monta, { pel: [X, .969, 0], h: { d: [.1, .1, 1], l: .999 }, d: [0, 0, 1], e: [0, -1, .2] }));
  const utt = P(Object.assign({}, monta, { pel: [.25, .91, 0], tor: [.5, -.866, 0], cur: .1, head: [-.05, -1, 0], face: [-1, 0, 0], h: [.5, .06, .17], d: [1, -.1, 0], e: [-.2, .2, 1], k: [1, 0, 0] }));
  const meta = P(Object.assign({}, monta, { pel: [.27, .955, 0], tor: [.98, .17, 0], cur: .02, head: [1, .1, 0], face: [.2, -1, 0], h: { d: [.35, -.25, 1], l: .99 }, d: [.3, -.3, 1], e: [0, .2, -.2], k: [1, 0, 0] }));
  const mez = P(Object.assign({}, monta, { pel: [.22, .92, 0], tor: [.99, -.1, 0], head: [1, .15, 0], face: [.5, -.8, 0], h: [.46, .44, .12], d: [.3, -1, 0], e: [0, .2, 1], k: [1, 0, 0] }));
  const lun = P(Object.assign({}, PRONO, { pel: [-.02, .45, 0], tor: [.94, .34, 0], cur: .15, head: [1, .35, 0], face: [.9, -.4, 0], h: [.5, .033, .2], e: [-.8, 0, .5], fR: [-.72, .14, .09], tR: [.45, -.9, 0], kR: [.1, -1, 0], fL: [X, .08, -.09], tL: [1, 0, 0], kL: [1, .3, 0] }));
  const plk = teso(-.77, TESE, .5);
  const cob = P(Object.assign({}, PRONO, { pel: [.04, .12, 0], tor: [.74, .67, 0], cur: -.05, head: [.35, .94, 0], face: [.95, .25, 0], h: [.5, .033, .2], e: [-1, 0, .3], f: [-.8, .08, .08], t: [-1, -.15, 0] }));
  const dita = P(Object.assign({}, PRONO, { pel: [-.04, .3, 0], tor: [.93, .36, 0], f: [-.72, .15, .09], h: [.5, .033, .2], e: [-.9, .1, .4] }));
  const passaS = P(Object.assign({}, PRONO, { pel: [-.05, .79, 0], tor: [.78, -.62, 0], cur: .18, head: [.8, -.5, 0], face: [-.3, -1, 0], h: [.5, .033, .19], e: [-.6, 0, .8], fR: [-.63, .15, .1], tR: [.45, -.9, 0], kR: [.6, -.6, 0], fL: [-.1, .24, -.1], tL: [.8, -.5, 0], kL: [1, .1, -.1] }));
  const passa = P(Object.assign({}, PRONO, { pel: [.05, .83, 0], tor: [.74, -.67, 0], cur: .185, head: [.8, -.5, 0], face: [-.3, -1, 0], h: [.5, .033, .19], e: [-.6, 0, .8], fL: [X, .08, -.09], tL: [1, 0, 0], kL: [1, .3, 0], fR: [-.1, .2, .1], tR: [.5, -.85, 0], kR: [.8, -.5, 0] }));
  const cane = caneA({});
  A['yo-saluto'] = { ciclico: true, cam: { az: .35, el: .13, dist: 5.5, c: [-.02, .85, 0] }, scena: { tappeto: -.05 }, quadri: [
    [mont, 1.4, 'Montagna', 'out'], [aperte, 1.4, 'Apri le braccia', 'in'], [alto, 1.6, 'Braccia al cielo', 'in'], [meta, 1.5, 'Piegati dalle anche', 'out'], [utt, 1.7, 'Lascia andare la testa', 'out'], [mez, 2.2, 'Mezza sollevata', 'in'], [lun, 2.4, 'Piede destro indietro', 'out', { alza: ['fR'] }], [plk, 2.2, 'Plank', 'in', { alza: ['fL'] }], [cob, 2.8, 'Cobra', 'in'], [dita, 1.2, 'Punta le dita dei piedi', 'out'], [caneA({ f: [-.6, .145, .1], t: [.45, -.9, 0], k: [.6, -.6, 0] }), 1.3, 'Bacino in alto', 'out'], [cane, 1.2, 'Cane a testa in giù', 'out'], [cane, 3.2, 'Resta un respiro', 'in'], [passaS, 1.2, 'Ginocchio al petto', 'out'], [lun, 1.3, 'Piede sinistro avanti', 'out'], [passa, 1.2, 'Porta avanti il destro', 'out'], [utt, 1.6, 'Piedi uniti, piegati', 'out'], [meta, 1.5, 'Risali con la schiena lunga', 'in'], [alto, 1.6, 'Braccia al cielo', 'in'], [aperte, 1.2, 'Scendi con le braccia', 'out']] };
  const g2 = { hip: [-1, 0, 0], sho: [-1, 0, 0], face: [-1, 0, 0], fR: [-.655, .08, .02], tR: [-1, 0, 0], fL: [.7, .08, 0], tL: [-.4, 0, 1], kL: [-.2, 0, 1], kR: [-1, .3, .1], hR: { d: [-1, .02, 0], l: .999 }, hL: { d: [1, .02, 0], l: .999 }, dR: [-1, 0, 0], dL: [1, 0, 0], e: [0, -1, 0] };
  A['yo-guerriero'] = { tieni: 1, cam: { az: -.3, el: .1, dist: 4.05, c: [0, .75, 0] }, scena: {}, quadri: [[P(Object.assign({}, g2, { pel: [.02, .745, 0], kR: [-.6, 0, 1], face: [0, 0, 1] })), 2, 'Gambe larghe, braccia aperte', 'in'], [P(Object.assign({}, g2, { pel: [-.15, .575, 0], hip: [-.97, 0, -.25], fL: [.62, .08, 0], kL: [-.2, 0, 1] })), 2.2, 'Piega il ginocchio, tibia verticale, e tieni', 'out']] };
  const pas = { pel: [-.4, .12, 0], f: [.456, .085, .07], t: [.15, 1, 0], k: [0, 1, 0] };
  A['yo-pinza'] = { tieni: 1, cam: { az: .35, el: .16, dist: 3.4, c: [0, .54, 0] }, scena: {}, quadri: [[P(Object.assign({}, pas, { h: { d: [.05, 1, 0], l: .999 }, d: [0, 1, 0], e: [0, 0, 1] })), 2.4, 'Allungati', 'in'], [P(Object.assign({}, pas, { pel: [-.376, .12, 0], tor: [.8, .6, 0], cur: .05, head: [.9, .3, 0], face: [.45, -.9, 0], h: [.38, .19, .1], d: [1, -.1, 0], e: [0, .1, 1] })), 3, 'Piegati e resta', 'out']] };

  // ================= riscaldamento e accessori delle sedute
  const qp = o => P(Object.assign({ pel: [-.05, .53, 0], tor: [.992, .125, 0], head: [.98, .05, 0], face: [.3, -.95, 0], h: [.42, .033, .18], d: [1, 0, 0], e: [-1, 0, .3], f: [-.47, .08, .12], t: [-1, -.1, 0], k: [.5, -1, 0] }, o));
  A['ri-polsi'] = { cam: { az: .25, el: .16, dist: 2.8, c: [0, .42, 0] }, scena: {}, quadri: [[qp({}), 1.8, 'Torna al centro', 'in'], [qp({ pel: [.07, .52, 0], f: [-.36, .08, .12] }), 2, 'Porta le spalle oltre le mani, piano', 'out'], [qp({}), 1.8, 'Torna al centro', 'in'], [qp({ pel: [-.15, .5, 0], tor: [.985, .17, 0], f: [-.55, .08, .12] }), 2, 'Siediti indietro, palmi a terra', 'out']] };
  A['ri-pike-plank'] = { cam: { az: .3, el: .15, dist: 3.2, c: [0, .45, 0] }, scena: {}, quadri: [[teso(-.78, TESE, .51), 2, 'Plank, spingi il pavimento', 'in'], [P(Object.assign({}, caneP, { f: [-.72, .145, .1], t: [.6, -.8, 0], h: [.51, .033, .21], pel: [-.14, .77, 0], tor: [.7, -.71, 0] })), 2.2, 'Bacino in alto, spalle verso le orecchie', 'out']] };
  A['ri-caviglie'] = { cam: { az: .3, el: .14, dist: 3, c: [-.05, .5, 0] }, scena: { tappeto: -.1 }, quadri: [
    [P({ fR: [.36, .08, .09], tR: [1, 0, 0], kR: [1, .3, 0], fL: [-.46, .08, -.1], tL: [-1, -.1, 0], kL: [.2, -1, 0], pel: [-.02, .52, 0], tor: [.12, .99, 0], h: [.36, .6, .12], d: [.9, -.3, 0], e: [-.4, -.6, .7] }), 1.6, 'Torna indietro', 'in'],
    [P({ fR: [.36, .08, .09], tR: [1, 0, 0], kR: [1, .3, 0], fL: [-.46, .08, -.1], tL: [-1, -.1, 0], kL: [.2, -1, 0], pel: [.12, .5, 0], tor: [.22, .97, 0], h: [.47, .52, .12], d: [.9, -.3, 0], e: [-.4, -.6, .7] }), 2, 'Ginocchio oltre la punta, tallone a terra', 'out']] };
  const cu = { pel: [0, .945, 0], f: [0, .08, .13], e: [-1, -.35, 0], mR: 1, mL: 1 };
  A['curl-fascia'] = { cam: { az: .45, el: .1, dist: 3.96, c: [.05, .93, 0] }, scena: {}, quadri: [[P(Object.assign({}, cu, { h: { d: [.12, -1, .1], l: .985 }, d: [.15, -1, 0] })), 2.4, 'Scendi piano', 'in'], [P(Object.assign({}, cu, { h: [.27, 1.32, .2], d: [.1, 1, 0] })), 1.3, 'Piega, gomiti fermi ai fianchi', 'out']] };
  const pu = Object.assign({}, ponte, { fL: undefined, f: undefined }); delete pu.f; delete pu.fL;
  A['ponte-una-gamba'] = { cam: { az: .3, el: .18, dist: 2.9, c: [-.05, .32, 0] }, scena: { tappeto: -.1 }, quadri: [
    [P(Object.assign({}, pu, { fR: [.42, .08, .08], fL: { d: [.75, .66, 0], l: .99 }, tL: [.4, .9, 0], kL: [-.4, 1, 0] })), 2, 'Scendi', 'in'],
    [P(Object.assign({}, pu, { pel: [-.08, .385, 0], tor: [-.8, -.6, 0], head: [-1, .22, 0], face: [.3, 1, 0], fR: [.42, .08, .08], fL: { d: [.82, .57, 0], l: .99 }, tL: [.4, .9, 0], kL: [-.4, 1, 0] })), 1.6, 'Bacino su, resta dritto', 'out']] };

  // ================= misure di flessibilita'
  A['fl-spalle'] = { tieni: 2, cam: { az: .12, el: .1, dist: 4.9, c: [0, 1.08, 0] }, scena: {}, quadri: [[P({ f: [0, .08, .12] }), 1.6, 'In piedi, costole basse', 'in'], [P({ f: [0, .08, .12], h: { d: [1, .15, .12], l: .99 }, d: [1, .1, 0], e: [0, -.4, 1] }), 1.6, 'Sali davanti a te', 'in'], [P({ f: [0, .08, .12], h: { d: [-.02, 1, .02], l: .999 }, d: [0, 1, 0], e: [0, 0, 1] }), 2, 'Braccia tese in alto, senza inarcare la schiena', 'out']] };
  const div = { pel: [-.2, .12, 0], f: { d: [.62, -.03, .78], l: .9995 }, t: [.1, 1, .12], k: [0, 1, 0] };
  /* misure dal vivo: si va avanti e indietro, conta il punto piu' lontano. In piedi la gamba che si muove e' la destra */
  const uP = { f: [0, .08, .1], h: { d: [.1, -.35, .93], l: .985 }, d: [.1, -.2, 1], e: [-1, 0, .2] }, uS = Object.assign({}, uP, { pel: [0, .955, -.1], fL: [0, .08, -.1] }), camP = (az, c) => ({ az, el: .08, dist: 4.4, c: c || [0, .95, 0] });
  A['an-gamba-avanti'] = { tieni: 2, cam: camP(.12), scena: {}, quadri: [[P(uP), 1.6, 'In piedi, di profilo', 'in'], [P(Object.assign({}, uP, { pel: [-.01, .957, -.1] })), 1.4, 'Porta il peso sull\'altra gamba', ''], [P(Object.assign({}, uS, { pel: [-.05, .953, -.1], tor: [-.1, .99, 0], fR: { d: [.95, -.05, .06], l: .995 }, tR: [.35, .95, 0], kR: [.1, 1, 0] })), 2.4, 'Gamba tesa in alto, busto fermo', 'out']] };
  A['an-gamba-lato'] = { tieni: 2, cam: camP(1.5), scena: {}, quadri: [[P(uP), 1.6, 'In piedi, di fronte', 'in'], [P(Object.assign({}, uP, { pel: [-.01, .957, -.1] })), 1.4, 'Porta il peso sull\'altra gamba', ''], [P(Object.assign({}, uS, { pel: [0, .953, -.115], tor: [0, .99, -.16], fR: { d: [.02, -.68, .73], l: .995 }, tR: [1, .1, .3], kR: [1, .1, .1] })), 2.4, 'Gamba di lato, punta in avanti', 'out']] };
  A['an-gamba-dietro'] = { tieni: 2, cam: camP(.12), scena: {}, quadri: [[P(uP), 1.6, 'In piedi, di profilo', 'in'], [P(Object.assign({}, uP, { pel: [-.01, .957, -.1] })), 1.4, 'Porta il peso sull\'altra gamba', ''], [P(Object.assign({}, uS, { tor: [.12, .99, 0], fR: { d: [-.42, -.9, .06], l: .995 }, tR: [.5, -.85, 0], kR: [.9, -.4, 0] })), 2.4, 'Gamba tesa indietro, glutei attivi', 'out']] };
  A['an-tallone'] = { tieni: 2, cam: camP(.12), scena: {}, quadri: [[P(uP), 1.6, 'In piedi, di profilo', 'in'], [P(Object.assign({}, uP, { pel: [-.01, .957, -.1] })), 1.4, 'Porta il peso sull\'altra gamba', ''], [P(Object.assign({}, uS, { pel: [.045, .953, -.1], tor: [.04, 1, 0], fR: [-.3, .72, .1], tR: [-.75, .65, 0], kR: [1, -.35, 0] })), 2.4, 'Tallone al gluteo senza mani', 'out']] };
  A['an-divaricata'] = { tieni: 1, cam: camP(1.5, [0, .8, 0]), scena: {}, quadri: [[P({ pel: [0, .93, 0], f: [0, .08, .3], h: [.24, .86, .2], d: [.3, -1, 0], e: [-1, 0, .5] }), 1.8, 'Gambe larghe, di fronte', 'in'], [P({ pel: [-.03, .775, 0], tor: [.3, .95, 0], f: [0, .08, .62], t: [1, 0, .2], h: [.36, .66, .2], d: [.3, -1, 0], e: [-1, 0, .5] }), 2.6, 'Lascia scivolare i piedi, resta', 'out']] };
  A['an-spaccata'] = { tieni: 1, cam: camP(.12, [0, .5, 0]), scena: { tappeto: -.1 }, quadri: [[P({ pel: [-.05, .52, 0], fR: [.5, .08, .09], tR: [.7, .7, 0], kR: [.3, 1, 0], fL: [-.72, .09, -.09], tL: [-1, -.1, 0], kL: [.1, -1, 0], tor: [.25, .97, 0], h: [.36, .64, .12], d: [.9, -.4, 0], e: [-.8, -.2, .7] }), 1.8, 'Affondo lungo, mani a terra', 'in'], [P({ pel: [.02, .36, 0], fR: [.78, .08, .08], tR: [.35, .95, 0], kR: [.2, 1, 0], fL: [-.78, .09, -.08], tL: [-1, -.1, 0], kL: [.15, -1, 0], tor: [.5, .86, 0], h: [.32, .22, .3], d: [.6, -.8, 0], e: [-1, 0, .4] }), 2.6, 'Scivola avanti e indietro, resta', 'out']] };
  A['fl-apertura'] = { tieni: 1, cam: { az: 1.35, el: .24, dist: 3.4, c: [.05, .4, 0] }, scena: {}, quadri: [[P(Object.assign({}, div, { h: [.02, .1, .26], d: [1, -.2, 0], e: [-1, 0, .4] })), 1.8, 'Seduto alto sulle ossa del bacino', 'in'], [P(Object.assign({}, div, { tor: [.2, .98, 0], h: [.2, .06, .2], d: [1, 0, 0], e: [-.4, .1, 1] })), 2.2, 'Apri le gambe fin dove vanno, resta', 'out']] };
  A['fl-accosciata'] = { tieni: 1, cam: { az: .3, el: .12, dist: 3.9, c: [0, .75, 0] }, scena: {}, quadri: [[P({ f: [0, .08, .19], t: [1, 0, .35], k: [1, 0, .45] }), 1.8, 'Piedi alle spalle', 'in'], [P({ f: [0, .08, .19], t: [1, 0, .35], k: [1, 0, .55], pel: [-.21, .3, 0], tor: [.55, .84, 0], cur: .02, head: [.2, 1, 0], h: { d: [1, .15, -.12], l: .97 }, d: [1, .1, 0], e: [0, -1, .3] }), 2.4, 'Scendi in fondo, talloni a terra, resta', 'out']] };

  // ================= gradini del secondo giro
  const X1 = { pel: [-.02, 1.03, 0], tor: [.35, -.937, 0], head: [.35, -.93, 0], face: [-.93, -.35, 0], h: [.27, .033, .21], e: [-.3, .3, .9], d: [1, 0, 0], f: [-.72, .57, .09], t: [.5, -.85, 0], k: [.5, -.8, 0], rialzo: .42 };
  A['pike-pushup-rialzato'] = { cam: { az: .3, el: .13, dist: 3.9, c: [-.1, .55, 0] }, scena: { panca: [-.78, .42], tappeto: .1 }, quadri: [
    [cerca(v => Object.assign({}, BASE, coppie(Object.assign({}, X1, { h: [v, .033, .21] }))), .2, .5, TESE), 1.6, 'Spingi', 'out'],
    [P(Object.assign({}, X1, { pel: [.1, .74, 0], tor: [.42, -.907, 0], head: [.9, -.3, 0], face: [-.2, -1, 0], h: [.3, .033, .21], e: [-.6, .3, .8] })), 2.4, 'Testa verso terra', 'in']] };
  A['planche-lean'] = { tieni: 1, cam: fianco, scena: {}, quadri: [[teso(-.78, TESE, .49, { d: [.3, 0, .95] }), 1.4, 'Plank, mani girate in fuori', 'in'], [teso(-.7, TESE, .43, { d: [.3, 0, .95], cur: .035 }), 1.8, 'Spalle avanti e tieni', 'out']] };
  const re = { pel: [0, .945, 0], f: [0, .08, .16], hL: [.02, 1.02, -.2], dL: [.5, -.6, .4], eL: [-.6, 0, -1], mR: -1 };
  A['rematore-un-braccio-fascia'] = { cam: { az: .45, el: .14, dist: 4.05, c: [.35, .9, 0] }, scena: { fascia: [1.15, 1.15, 0], una: true, tappeto: .2 }, quadri: [
    [P(Object.assign({}, re, { hR: { d: [1, -.3, -.1], l: .98 }, dR: [1, -.1, 0], eR: [0, -1, .3] })), 2, 'Torna piano, busto fermo', 'in'], [P(Object.assign({}, re, { hR: [.1, 1.12, .24], dR: [1, 0, 0], eR: [-1, -.1, .15] })), 1.4, 'Tira col gomito', 'out']] };
  A['compressione-piedi-leggeri'] = { tieni: 1, cam: { az: .6, el: .16, dist: 2.9, c: [.15, .42, 0] }, scena: {}, quadri: [[P(Object.assign({}, tuck, { f: [.55, .08, .08], t: [.7, .7, 0] })), 1.4, 'Seduto, talloni a terra', 'in'], [P(Object.assign({}, tuck, { pel: [-.03, .145, 0], cur: .07, f: [.56, .08, .08], t: [.5, .85, 0] })), 1.4, 'Bacino su, talloni leggeri', 'out']] };
  const lpb = P(Object.assign({}, lp.base, piediL(lp))), via = (o, da) => risolvi(Object.assign({}, da, { pL: undefined, pR: undefined }, o));
  A['plank-laterale-ginocchio-al-petto'] = { ciclico: true, cam: camL, scena: {}, quadri: [[lpb, 1.3, 'Distendi', 'in'], [via({ fL: lp.at(.62, -.14, .38), kL: [-.75, .25, .9], tL: [.6, -.1, .6] }, lpb), 1.3, 'Ginocchio al petto', 'out']] };
  A['plank-laterale-abduzione-gamba'] = { ciclico: true, cam: camL, scena: {}, quadri: [[lpb, 1.3, 'Abbassa', 'in'], [via({ fL: { d: [.86, .32, .02], l: .999 }, kL: [0, 0, 1] }, lpb), 1.3, 'Gamba su', 'out']] };
  const wh = { pel: [0, .12, 0], tor: [-1, 0, 0], head: [-1, .1, 0], face: [.1, 1, 0], f: [.36, .08, .13], k: [.2, 1, 0], h: [-.64, .033, .2], d: [1, 0, 0], e: [-.3, 1, .2] };
  A['ponte-completo'] = { cam: { az: .25, el: .14, dist: 3.4, c: [-.08, .42, 0] }, scena: { tappeto: -.1 }, quadri: [[P(wh), 2, 'Scendi piano', 'in'], [P(Object.assign({}, wh, { pel: [-.04, .36, 0], tor: [-.93, -.3, 0], cur: -.05, head: [-.9, -.4, 0], face: [.2, .9, 0] })), 1.2, 'Bacino su', 'out'], [P(Object.assign({}, wh, { pel: [.0, .69, 0], tor: [-.96, -.28, 0], cur: -.1, head: [-.35, -.93, 0], face: [-.9, .3, 0], h: [-.6, .033, .2] })), 1.8, 'Spingi con mani e piedi', 'out'], [P(Object.assign({}, wh, { pel: [-.04, .36, 0], tor: [-.93, -.3, 0], cur: -.05, head: [-.9, .1, 0], face: [.2, .9, 0] })), 1.6, 'Mento al petto, scendi', 'in']] };
  const ud0 = teso(-.74, GOMITO, 0, avamb(pa.sx)), ud1 = teso(-.74, TESE, pa.sx - .03), um = mescola(ud0, ud1, .5), mz = l => Object.assign({}, um, { sho: V.norm([0, l === 'R' ? .22 : -.22, 1]), ['h' + l]: ud1['h' + l], ['d' + l]: ud1['d' + l], ['p' + l]: ud1['p' + l], ['e' + l]: ud1['e' + l], ['h' + (l === 'R' ? 'L' : 'R')]: ud0['h' + (l === 'R' ? 'L' : 'R')] });
  A['plank-updown'] = { ciclico: true, cam: fianco, scena: {}, quadri: [[ud0, 1, 'Avambracci', 'in'], [mz('R'), .9, 'Mano destra', 'out'], [ud1, .9, 'Mano sinistra', 'out'], [mz('L'), .9, 'Giù il destro', 'in']] };
  const gp = l => { const z = l === 'R' ? 1 : -1; return via({ pel: V.add(pm.pel, [0, .02, 0]), cur: .06, ['f' + l]: [.02, .29, .09 * z], ['k' + l]: [1, -.5, .1 * z], ['t' + l]: [.2, -1, 0] }, pm); };
  A['plank-ginocchio-al-petto'] = { ciclico: true, cam: fianco, scena: {}, quadri: [[pm, 1, 'Plank', 'in'], [gp('R'), 1, 'Ginocchio destro', 'out'], [pm, 1, 'Plank', 'in'], [gp('L'), 1, 'Ginocchio sinistro', 'out']] };
  const pz = { fR: [0, .08, .05], tR: [1, 0, 0], kR: [1, 0, .15], h: { d: [1, .02, 0], l: .985 }, d: [1, 0, 0], e: [0, -1, .3], tL: [.5, .85, 0], kL: [0, 1, 0] };
  A['pistol-squat-parziale'] = { cam: { az: .6, el: .12, dist: 3.9, c: [.12, .85, 0] }, scena: {}, quadri: [[P(Object.assign({}, pz, { pel: [-.01, .955, .04], fL: { d: [.5, -.86, 0], l: .995 } })), 1.6, 'Sali', 'out'], [P(Object.assign({}, pz, { pel: [-.24, .6, .04], tor: [.62, .78, 0], fL: { d: [.93, -.36, -.05], l: .997 } })), 2.2, 'Metà discesa, fermati', 'in']] };
  const lc = Object.assign({}, siede, { kR: [.8, -.45, .7], kL: [.8, -.45, -.7], fR: [.22, .14, -.15], tR: [-.1, .15, -1], fL: [.28, .175, .15], tL: [-.1, .15, 1] });
  A['loto-assistito'] = { tieni: 1, cam: { az: 1.1, el: .42, dist: 2.55, c: [.05, .38, 0] }, scena: {}, quadri: [[P(Object.assign({}, loto, { hR: [.26, .3, -.05], hL: [.2, .32, -.12], dR: [.2, -.3, -1], dL: [.6, -.3, .3] })), 1.8, 'Il primo piede', 'in'], [P(Object.assign({}, lc, { h: [.27, .33, .1], d: [.6, -.5, -.2] })), 2, 'Il secondo, con le mani', 'out']] };
  A['loto-completo'] = { tieni: 1, cam: { az: 1.1, el: .42, dist: 2.55, c: [.05, .38, 0] }, scena: {}, quadri: [[P(Object.assign({}, lc, { h: [.27, .33, .1], d: [.6, -.5, -.2] })), 1.8, 'Sistema i piedi', 'in'], [P(Object.assign({}, lc, { h: [.34, .21, .3], d: [.8, -.45, .1] })), 1.6, 'Lascia le mani e resta', 'out']] };
A['loto-pratica'] = { tieni: 1, cam: { az: 1.1, el: .42, dist: 2.55, c: [.05, .38, 0] }, scena: {}, quadri: A['loto-half-attivo'].quadri.map((q, i) => i ? [P(Object.assign({}, loto, { h: [.3, .23, .28] })), 1.8, 'Mani sulle ginocchia, resta', 'out'] : q) };
  A['loto-tre-quarti'] = { tieni: 1, cam: { az: 1.1, el: .42, dist: 2.55, c: [.05, .38, 0] }, scena: {}, quadri: [[P(Object.assign({}, loto, { hR: [.26, .3, -.05], hL: [.2, .32, -.12], dR: [.2, -.3, -1], dL: [.6, -.3, .3] })), 1.8, 'Il primo piede sulla coscia', 'in'], [P(Object.assign({}, siede, { kR: [.8, -.35, .7], kL: [.8, -.35, -.7], fR: [.22, .16, -.16], tR: [-.1, .12, -1], fL: [.3, .13, .125], tL: [0, .05, 1], h: [.3, .25, .27] })), 2, 'Il secondo solo sul polpaccio, resta', 'out']] };
  const iso = { fR: [.5, .085, .09], tR: [.6, .8, 0], kR: [.6, 1, 0], fL: [-.96, .08, -.1], tL: [-1, -.1, 0], kL: [.2, -1, 0], h: [.12, .28, .27], d: [.9, -.2, 0], e: [-.9, .1, .3] };
  const isoG = P(Object.assign({}, iso, { pel: [-.22, .38, 0], tor: [.62, .78, 0], cur: -.02, head: [.6, .8, 0], face: [.8, -.5, 0] }));
  A['spaccata-isometrie'] = { cam: { az: .3, el: .16, dist: 3.5, c: [-.18, .42, 0] }, scena: { tappeto: -.2, blocchi: [.13, .24] }, quadri: [[isoG, 3, 'Molla e respira', 'in'], [Object.assign({}, isoG, { pel: [-.22, .4, 0] }), 1, 'Trascina i piedi verso il centro', 'out'], [Object.assign({}, isoG, { pel: [-.22, .4, 0] }), 6, 'Tieni la tensione', 'out']] };
  A['spaccata-assistita'] = { tieni: 1, cam: { az: .3, el: .16, dist: 3.7, c: [-.05, .4, 0] }, scena: { tappeto: 0, blocchi: [.2, .24] }, quadri: [[Object.assign({}, isoG, { pel: [-.2, .37, 0] }), 1.8, 'Parti dall\'affondo', 'in'], [P(Object.assign({}, iso, { pel: [-.02, .24, 0], tor: [.56, .83, 0], cur: -.05, head: [.4, .9, 0], face: [.9, -.35, 0], fR: [.8, .085, .09], tR: [.3, .95, 0], kR: [0, 1, 0], fL: [-.84, .08, -.1], h: [.2, .28, .27] })), 2.4, 'Scivola giù e resta', 'out']] };
  const tap = l => { const z = l === 'R' ? 1 : -1; return Object.assign({}, wC, { pel: V.add(wC.pel, [0, 0, -.05 * z]), tor: V.norm(V.add(wC.tor, [0, 0, -.06 * z])), ['h' + l]: [-.52, .6, -.13 * z], ['e' + l]: [.3, -1, .8 * z], ['d' + l]: [-.3, .2, -1 * z], ['p' + l]: [-1, 0, .2], ['m' + l]: 0 }); };
  A['verticale-shoulder-taps'] = { ciclico: true, cam: camM, scena: muro, quadri: [[wC, 1.3, 'Peso su due mani', 'in'], [tap('R'), 1.3, 'Tocca con la destra', 'out'], [wC, 1.3, 'Peso su due mani', 'in'], [tap('L'), 1.3, 'Tocca con la sinistra', 'out']] };
  const cr = { h: [.2, .033, .2], d: [1, 0, .1], e: [-.9, .1, .3], k: [1, -.1, .55], head: [.98, .1, 0], face: [.6, -.8, 0] };
  const crA = P(Object.assign({}, cr, { pel: [-.2, .4, 0], tor: [.9, .3, 0], cur: .1, f: [-.22, .15, .09], t: [.7, -.7, .2] }));
  A['crow-pose-completo'] = { tieni: 1, cam: { az: .55, el: .14, dist: 2.9, c: [.03, .4, 0] }, scena: {}, quadri: [[crA, 1.8, 'Accovacciato, ginocchia sui tricipiti', 'in'], [P(Object.assign({}, cr, { pel: [.03, .56, 0], tor: [.95, -.2, 0], cur: .12, f: [-.11, .33, .05], t: [-.6, -.7, 0] })), 1.8, 'Peso avanti, piedi su, tieni', 'out']] };
  A['crane-pose'] = { tieni: 2, cam: { az: .55, el: .14, dist: 3.1, c: [.03, .48, 0] }, scena: {}, quadri: [[crA, 1.8, 'Accovacciato, ginocchia alte', 'in'], [P(Object.assign({}, cr, { pel: [-.06, .47, 0], tor: [.93, .05, 0], cur: .12, f: [-.2, .17, .08], t: [.45, -.88, .15] })), 1.4, 'Porta il peso sulle mani', ''], [P(Object.assign({}, cr, { pel: [-.035, .73, 0], tor: [.89, -.45, 0], cur: .16, f: [-.07, .45, .05], t: [-.6, -.7, 0], k: [1, -.4, .35] })), 2, 'Distendi le braccia e tieni', 'out']] };
A['corvo-alto'] = { tieni: 2, cam: { az: .55, el: .14, dist: 3, c: [.03, .44, 0] }, scena: {}, quadri: [[crA, 1.8, 'Accovacciato, ginocchia alte sui tricipiti', 'in'], [P(Object.assign({}, cr, { pel: [.03, .56, 0], tor: [.95, -.2, 0], cur: .12, f: [-.11, .33, .05], t: [-.6, -.7, 0] })), 1.6, 'Corvo', 'out'], [P(Object.assign({}, cr, { pel: [0, .645, 0], tor: [.93, -.33, 0], cur: .15, f: [-.09, .39, .05], t: [-.6, -.7, 0], k: [1, -.25, .45] })), 2, 'Spingi il pavimento, gomiti quasi tesi, tieni', 'out']] };
  const cw = { fL: [.12, .08, -.08], tL: [1, 0, 0], kL: [1, 0, 0], e: [-.6, .2, .8], d: [1, 0, 0] };
  A['acrobazie-cartwheel-prep'] = { cam: { az: .4, el: .14, dist: 4.4, c: [.05, .75, 0] }, scena: { tappeto: .1 }, quadri: [
    [P(Object.assign({}, cw, { pel: [-.08, .82, 0], tor: [.3, .95, 0], h: { d: [.4, .91, .1], l: .98 }, d: [.3, 1, 0], e: [0, 0, 1], fR: [-.62, .15, .1], tR: [.45, -.9, 0], kR: [.6, -.6, 0] })), 2.2, 'Affondo, braccia alte', 'in'],
    [P(Object.assign({}, cw, { pel: [-.02, .85, 0], tor: [.86, -.5, 0], cur: .05, head: [.8, -.4, 0], face: [-.2, -1, 0], hL: [.58, .033, -.2], hR: { d: [.7, -.65, .2], l: .98 }, dR: [.8, -.5, 0], fR: [-.62, .2, .1], tR: [.2, -.95, 0], kR: [.5, -.7, 0] })), 1.9, 'Una mano', 'out'],
    [P(Object.assign({}, cw, { pel: [.11, .87, 0], tor: [.66, -.75, 0], cur: .1, head: [.6, -.7, 0], face: [-.6, -.8, 0], h: [.58, .033, .2], fR: { d: [-.86, .5, .05], l: .99 }, tR: [-.6, .7, 0], kR: [.6, .7, 0] })), 1.2, 'L\'altra, e la gamba sale', 'out'],
    [P(Object.assign({}, cw, { pel: [-.02, .85, 0], tor: [.86, -.5, 0], cur: .05, head: [.8, -.4, 0], face: [-.2, -1, 0], hL: [.58, .033, -.2], hR: { d: [.7, -.65, .2], l: .98 }, dR: [.8, -.5, 0], fR: [-.62, .2, .1], tR: [.2, -.95, 0], kR: [.5, -.7, 0] })), 1.4, 'Torna controllato', 'in']] };

  // ================= le giunture, una alla volta
  const sed = { pel: [-.05, .58, 0], f: [.36, .08, .12], k: [1, .6, .1], h: [.28, .62, .2], d: [1, -.3, 0], e: [-.8, 0, .5] }, camG = { az: .9, el: .12, dist: 3.3, c: [.1, .62, 0] }, sediaG = { sedia: -.1 };
  const se = o => P(Object.assign({}, sed, o));
  A['g-ginocchio'] = { ciclico: true, cam: Object.assign({}, camG, { az: .35 }), scena: sediaG, quadri: [[se({}), 1.4, 'Piegato a 90°', ''], [se({ fR: { d: [1, -.05, 0], l: .999 }, tR: [.3, 1, 0] }), 1.8, 'Si estende fino al dritto, e lì si blocca', ''], [se({}), 1.6, 'Si piega', ''], [se({ fR: [.1, .16, .12], tR: [.7, -.7, 0] }), 1.4, 'Fino a tallone indietro', ''], [se({}), 1.2, 'Torna a 90°', ''], [se({ tR: [.86, 0, .5] }), 1.1, 'Da piegato la tibia ruota in fuori', ''], [se({ tR: [.95, 0, -.25] }), 1.3, 'e un po\' meno in dentro', '']] };
  const cavP = (t) => se({ fR: [.55, .36, .1], tR: t });
  A['g-caviglia'] = { ciclico: true, cam: { az: .55, el: .1, dist: 1.7, c: [.42, .4, .05] }, scena: sediaG, quadri: [[cavP([.75, .5, .08]), 1.2, 'A riposo', ''], [cavP([.42, .95, .05]), 1.2, 'Punta verso la tibia', ''], [cavP([.75, .5, .08]), 1, 'A riposo', ''], [cavP([.95, -.35, .08]), 1.4, 'Punta lontana: qui arriva molto di più', '']] };
  const inP = o => P(Object.assign({ f: [0, .08, .1], pel: [0, .963, -.07], fL: [0, .08, -.07], hL: [.02, 1.05, -.27], dL: [.5, -.6, .4], eL: [-.6, 0, -1], hR: [.02, 1.05, .13], dR: [.5, -.6, -.4], eR: [-.6, 0, 1] }, o)), camA = { az: .8, el: .1, dist: 4.2, c: [.05, .9, 0] };
  A['g-anca'] = { ciclico: true, cam: camA, scena: {}, quadri: [[inP({ fR: { d: [.05, -1, .06], l: .98 } }), 1.2, 'A riposo', ''], [inP({ fR: [.2, .62, .06], tR: [.8, -.6, 0], kR: [1, .6, 0] }), 1.6, 'Flette: il ginocchio sale', ''], [inP({ fR: [.12, .62, -.12], tR: [.7, -.6, -.2], kR: [.9, .5, .5] }), 1.3, 'Ruota in fuori: il piede va in dentro', ''], [inP({ fR: [.2, .62, .06], tR: [.8, -.6, 0], kR: [1, .6, 0] }), 1.1, 'Torna', ''], [inP({ fR: { d: [.05, -1, .06], l: .98 } }), 1.3, 'A riposo', ''], [inP({ fR: { d: [.02, -.8, .6], l: .995 }, tor: [0, 1, -.1] }), 1.4, 'Apre di lato', ''], [inP({ fR: { d: [.05, -1, .06], l: .98 } }), 1.2, 'A riposo', ''], [inP({ fR: { d: [-.38, -.93, .06], l: .995 }, tR: [.7, -.7, 0], tor: [.1, 1, 0] }), 1.4, 'Estende poco: oltre, si muove il bacino', '']] };
  const br = o => P(Object.assign({ hL: giu(-1) }, o)), camS = { az: 1.35, el: .08, dist: 2.7, c: [0, 1.42, .1] };
  A['g-spalla'] = { ciclico: true, cam: camS, scena: {}, quadri: [[br({}), 1.2, 'A riposo', ''], [br({ hR: { d: [.12, 0, 1], l: .99 }, dR: [0, 0, 1], eR: [0, -1, 0] }), 1.8, 'Fino a 90° lavora soprattutto l\'omero', ''], [br({ hR: { d: [.05, 1, .12], l: .995 }, dR: [0, 1, 0], eR: [0, 0, 1] }), 1.8, 'Oltre, la scapola ruota e la spalla sale', ''], [br({ hR: { d: [.12, 0, 1], l: .99 }, dR: [0, 0, 1], eR: [0, -1, 0] }), 1.8, 'Scende allo stesso modo', '']] };
  const gomB = p => br({ hR: [.27, 1.2, .2], dR: [1, .05, 0], eR: [0, -1, .1], pR: p });
  A['g-gomito'] = { ciclico: true, cam: { az: .95, el: .12, dist: 2.2, c: [.1, 1.28, .12] }, scena: {}, quadri: [[br({}), 1.2, 'Dritto: oltre non va', ''], [br({ hR: [.13, 1.42, .2], dR: [.2, 1, 0], eR: [0, -1, .1] }), 1.6, 'Si piega, un asse solo', ''], [gomB([0, 0, -1]), 1.2, 'A 90°, pollice in alto', ''], [gomB([0, 1, -.1]), 1.3, 'Il palmo gira in su: è l\'avambraccio', ''], [gomB([0, 0, -1]), 1, 'Pollice in alto', ''], [gomB([0, -1, -.2]), 1.3, 'Il palmo gira in giù', '']] };
  const st = o => P(Object.assign({ f: [0, .08, .12] }, o));
  A['g-schiena'] = { ciclico: true, cam: Object.assign({}, camA, { az: .45 }), scena: {}, quadri: [[st({}), 1.4, 'Dritta', ''], [st({ tor: [.55, .83, 0], cur: .09, head: [.95, .1, 0], face: [.1, -1, 0], pel: [-.05, .965, 0], h: { d: [.12, -1, 0], l: .98 } }), 2, 'Si flette un tratto alla volta', ''], [st({}), 1.6, 'Dritta', ''], [st({ tor: [-.22, .97, 0], cur: -.05, head: [-.35, .93, 0], face: [.93, .35, 0], pel: [.02, .963, 0] }), 1.6, 'Estende molto meno', ''], [st({}), 1.4, 'Dritta', ''], [st({ pel: [0, .945, -.03], tor: [0, .94, .33], head: [0, .85, .5], sho: [0, -.33, .94] }), 1.5, 'Si inclina di lato', ''], [st({}), 1.4, 'Dritta', ''], [st({ sho: [-.6, 0, .8], face: [.5, 0, .85] }), 1.5, 'Ruota, soprattutto nel torace', '']] };
  return A;
})();
if (typeof module !== 'undefined') module.exports = POSE;
