// Baricentro del corpo e poligono d'appoggio, dalle giunture dell'omino.
// Masse dei segmenti: proporzioni di de Leva (1996), uomini, arrotondate.
if (typeof module !== 'undefined') { var { V } = require('./corpo-mobile.js'); }
var EQUILIBRIO = (() => {
  function baricentro(s) {
    const L = [[s.testa || s.col.punto(1.3), .069], [s.col.punto(.45), .435]];
    for (const l of 'RL') { const g = s['g' + l], b = s['b' + l]; L.push([V.lerp(s['a' + l], s['gin' + l], .41), .142], [V.lerp(s['gin' + l], s['cav' + l], .44), .043], [V.add(s['cav' + l], V.mul(g.t, .06)), .014], [V.lerp(s['s' + l], s['gom' + l], .58), .027], [V.lerp(s['gom' + l], s['pol' + l], .46), .016], [V.add(s['pol' + l], V.mul(b.d, .08)), .006]); }
    let m = 0, c = [0, 0, 0]; for (const [p, w] of L) { m += w; c = V.add(c, V.mul(p, w)); } return V.mul(c, 1 / m);
  }
  function appoggi(s, p) { // punti del corpo che toccano terra (x, z)
    const r = [], h0 = p.rialzo || 0, metti = (q, soglia, base) => { if (q[1] < (base || 0) + soglia) r.push([q[0], q[2]]); };
    for (const l of 'RL') { const g = s['g' + l], b = s['b' + l], c = s['cav' + l], q = V.norm(V.cross(g.t, g.n)); for (const z of [-.035, .035]) { metti(V.add(V.add(c, V.mul(g.n, -.075)), V.add(V.mul(g.t, -.05), V.mul(q, z))), .06, h0); metti(V.add(V.add(c, V.mul(g.n, -.075)), V.add(V.mul(g.t, .19), V.mul(q, z * 1.3))), .065, h0); }
      metti(V.add(s['pol' + l], V.mul(b.d, -.02)), .075); if (s['pol' + l][1] < .12) metti(V.add(s['pol' + l], V.mul(b.d, .17)), .06); metti(s['gom' + l], .09); metti(s['gin' + l], s.B[1] < .3 ? .2 : .11); metti(s['a' + l], .25); metti(s['s' + l], .14); metti(V.lerp(s['a' + l], s['gin' + l], .5), .13); }
    for (const t of [.1, .3, .5, .7, .9]) metti(s.col.punto(t), .15);
    if (s.testa) metti(s.testa, .14); metti(V.add(s.B, V.mul(s.pq.av, -.09)), .08); return r;
  }
  function equilibrio(s, p) { // fuori = metri di cui la proiezione del baricentro esce dall'appoggio (negativo: dentro)
    const c = baricentro(s), P = appoggi(s, p), o = { c, P, fuori: 9 }; if (!P.length) return o;
    P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), meta = L => { const h = []; for (const q of L) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    const H = [...meta(P), ...meta([...P].reverse())]; if (H.length < 3) { o.fuori = Math.min(...P.map(q => Math.hypot(q[0] - c[0], q[1] - c[2]))); return o; }
    let dentro = true, dist = 9; for (let i = 0; i < H.length; i++) { const a = H[i], b = H[(i + 1) % H.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1e-9, l = ((c[0] - a[0]) * dz - (c[2] - a[1]) * dx) / L; if (l > 0) dentro = false; const t = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[2] - a[1]) * dz) / L / L)); dist = Math.min(dist, Math.hypot(a[0] + dx * t - c[0], a[1] + dz * t - c[2])); }
    o.fuori = dentro ? -dist : dist; return o;
  }
  return { baricentro, appoggi, equilibrio };
})();
if (typeof module !== 'undefined') module.exports = EQUILIBRIO;
