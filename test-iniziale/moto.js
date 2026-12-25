// Dal copione di un esercizio (quadri = pose chiave) al movimento continuo.
// - Un quadro di passaggio si attraversa senza fermarsi; ci si ferma solo dove il movimento torna indietro.
// - L'accelerazione parte e finisce a zero (profilo a scatto minimo, come nei gesti umani guidati).
// - Una media su circa un quarto di secondo arrotonda gli angoli del percorso; mani e piedi fermi restano fermi.
// - In una tenuta il corpo non e' una statua: il bacino oscilla di pochi millimetri attorno all'appoggio.
if (typeof module !== 'undefined') { var { V, mescola, PUNTI, DIREZIONI } = require('./corpo-mobile.js'); }
var MOTO = (() => {
  const quinta = (t, m0, m1) => { const t3 = t * t * t, t4 = t3 * t, t5 = t4 * t; return m0 * (t - 6 * t3 + 8 * t4 - 3 * t5) + 10 * t3 - 15 * t4 + 6 * t5 + m1 * (-4 * t3 + 7 * t4 - 3 * t5); };
  const sposta = (p, dx) => { if (!dx) return p; const o = { ...p }; for (const k of PUNTI) o[k] = [p[k][0] + dx, p[k][1], p[k][2]]; return o; };
  const PESI = { pel: 1.5, hR: 1, hL: 1, fR: 1, fL: 1, tor: .5, head: .15 };
  const salto = (a, b) => Object.entries(PESI).flatMap(([k, w]) => V.mul(V.sub(b[k], a[k]), w));
  const lungo = v => Math.sqrt(v.reduce((s, x) => s + x * x, 0));
  function media(L) { // [[posa, peso]...]
    const c = L[L.length >> 1][0], o = { ...c }; let W = 0; for (const [, w] of L) W += w;
    for (const k of ['cur', 'ond', 'mR', 'mL', 'rialzo']) o[k] = L.reduce((s, [p, w]) => s + (p[k] || 0) * w, 0) / W;
    for (const k of PUNTI) { const s = [0, 0, 0]; for (const [p, w] of L) for (let i = 0; i < 3; i++) s[i] += p[k][i] * w / W; o[k] = s; }
    for (const k of DIREZIONI) { const s = [0, 0, 0]; for (const [p, w] of L) for (let i = 0; i < 3; i++) s[i] += p[k][i] * w / W; o[k] = V.len(s) > .3 ? V.norm(s) : c[k]; }
    return o;
  }
  // qd: [{ p, s, alza, taglio }]; anim: { tieni, passo }
  function crea(qd, anim) {
    const n = qd.length, tenuta = anim.tieni !== undefined, D = qd.reduce((s, q) => s + q.s, 0), E = tenuta ? qd.slice(1, anim.tieni + 1).reduce((s, q) => s + q.s, 0) : 0;
    const ultimo = tenuta ? anim.tieni : n, arrivo = j => j === n ? sposta(qd[0].p, anim.passo) : qd[j].p, tratti = [];
    for (let j = 1, da = 0; j <= ultimo; j++) { const q = qd[j % n], d = salto(qd[j - 1].p, arrivo(j)); tratti.push({ a: qd[j - 1].p, b: arrivo(j), da, s: q.s, i: j % n, alza: q.alza, taglio: q.taglio, d, v: lungo(d) / q.s, m0: 0, m1: 0 }); da += q.s; }
    const N = tratti.length;
    for (let i = 0; i < N; i++) { // velocita' con cui si attraversa il quadro tra il tratto i e il successivo
      if (tenuta && i === N - 1) break; const A = tratti[i], B = tratti[(i + 1) % N], la = lungo(A.d), lb = lungo(B.d); if (la < 1e-3 || lb < 1e-3 || A.taglio || B.taglio) continue;
      const cos = A.d.reduce((s, x, k) => s + x * B.d[k], 0) / la / lb, v = Math.max(0, cos) * 2 * A.v * B.v / (A.v + B.v); A.m1 = Math.min(1.8, v * A.s / la); B.m0 = Math.min(1.8, v * B.s / lb);
    }
    const fin = tenuta ? E : D;
    function grezza(T) { // T = tempo assoluto dall'inizio, anche oltre un giro
      let g = 0, u = Math.max(0, T); if (tenuta) u = Math.min(u, E); else if (fin > 0) { g = Math.floor(u / fin); u -= g * fin; }
      let x = tratti[N - 1]; for (const t of tratti) if (u < t.da + t.s) { x = t; break; } if (!x) return { p: qd[0].p, i: 0 };
      const k = x.s ? Math.min(1, (u - x.da) / x.s) : 1, p = x.taglio ? (k < .5 ? x.a : x.b) : mescola(x.a, x.b, quinta(k, x.m0, x.m1), x.alza);
      return { p: sposta(p, g * (anim.passo || 0)), i: x.i, taglio: x.taglio, k };
    }
    const w = Math.min(.13, Math.min(...tratti.map(t => t.s || 9)) * .2), C = [[-1, .12], [-.5, .23], [0, .3], [.5, .23], [1, .12]];
    function posa(T) { const c = grezza(T); if (c.taglio || !N) return c; const L = C.map(([d, q]) => { const g = d ? grezza(T + d * w) : c; return [g.taglio ? c.p : g.p, q]; }); return { ...c, p: media(L) }; }
    return { posa, durata: D, entrata: E, // tenuta: entra, tiene e, nella dimostrazione, torna indietro
      tenuta(t, resta) { const pausa = 3.5; let u = t; if (!resta) { u = t % (E * 2 + pausa || 1); if (u > E + pausa) u = E - (u - E - pausa); } const r = posa(u); if (u >= E) return { p: ondeggia(r.p, t, Math.min(1, resta ? u - E : Math.min(u - E, E + pausa - t % (E * 2 + pausa || 1)))), i: anim.tieni, k: 1 }; return r; } };
  }
  function ondeggia(p, t, w) { // spostamenti lenti, mai periodici in modo evidente
    if (w <= 0) return p; const a = (p.pel[1] > .3 ? .003 : .0012) * w, o = { ...p };
    o.pel = V.add(p.pel, [a * (Math.sin(t * 1.13) + .5 * Math.sin(t * 2.71 + 1)), a * .4 * Math.sin(t * 1.9 + 2), a * (Math.sin(t * .83 + .7) + .5 * Math.sin(t * 2.23))]);
    o.head = V.norm(V.add(p.head, [.006 * w * Math.sin(t * .71), 0, .006 * w * Math.sin(t * .53 + 1)])); return o;
  }
  return { crea, media, ondeggia, quinta };
})();
if (typeof module !== 'undefined') module.exports = MOTO;
