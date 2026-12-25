// Controlli automatici: node test-iniziale/strumenti/verifica.cjs [-v]
// 1) mani e piedi arrivano dove dice la posa  2) niente sotto il pavimento
// 3) nessuna giuntura oltre i suoi limiti, nemmeno a meta' movimento (tolleranza 3 gradi)  4) prove, catalogo e pose coerenti
const path = require('path'), d = path.join(__dirname, '..'), fs = require('fs');
const { V, scheletro, mescola, LIMITI, preparaOssa, tibiaLim } = require(d + '/corpo-mobile.js'), POSE = require(d + '/pose.js'), CAT = require(d + '/catalogo.js');
const MOTO = require(d + '/moto.js'), { equilibrio } = require(d + '/equilibrio.js');
const calcola = preparaOssa(require(d + '/corpo.js').riposo), solo = process.argv.slice(2).find(x => x[0] !== '-');
let err = 0, n = 0; const ko = m => { err++; console.log('  X', m); }, estremi = {};
const R = { ginR: .045, ginL: .045, gomR: .035, gomL: .035, testa: .1, cavR: .04, cavL: .04 };
for (const [id, a] of Object.entries(POSE)) {
  if (solo && id !== solo) continue;
  const q = a.quadri, peggio = {};
  const nota = (k, e, t) => { if (!peggio[k] || e > peggio[k][0]) peggio[k] = [e, t]; };
  const m = MOTO.crea(q.map(([p, s, , , o]) => ({ p, s, alza: o?.alza, taglio: o?.taglio })), a), fin = a.tieni !== undefined ? m.entrata + 4 : m.durata, passo = Math.max(.05, fin / 160); let prec = null;
  const f = a.scena || {}, libero = !['muro', 'palo', 'sedia', 'panca', 'fascia', 'blocchi'].some(k => f[k] !== undefined);
  for (let t = 0; t <= fin; t += passo) { const x = a.tieni !== undefined ? m.tenuta(t, true) : m.posa(t);
      const p = x.p, s = scheletro(p); calcola(s, p); n++; const dove = `${t.toFixed(2)} s (quadro ${x.i})`;
      for (const [k, v] of Object.entries(s.manca)) if (v > .025) nota(k + ' non arriva (cm)', v * 100, dove);
      for (const [k, r] of Object.entries(R)) if (s[k][1] - r < -.02) nota(k + ' sotto terra (cm)', (r - s[k][1]) * 100, dove);
      for (const [k, v] of Object.entries(s.ang)) {
        const b = k.replace(/[RL]$/, ''), L = LIMITI[k] || LIMITI[b]; let lim = L.max; if (b === 'tibia') lim = tibiaLim(s.ang['ginocchio' + k.slice(-1)]);
        const e = Math.max(v - lim[1], lim[0] - v); if (e > 3) nota(`${k} ${v.toFixed(0)}° (limite ${lim.map(x => x.toFixed(0))})`.replace(/ -?\d+°/, ''), e, `${dove} ${v.toFixed(0)}°`);
        const E = estremi[b] ||= [999, '', -999, '']; if (v < E[0]) { E[0] = v; E[1] = id; } if (v > E[2]) { E[2] = v; E[3] = id; }
      }
      if (!x.taglio && prec && !prec.taglio) for (const k of ['pel', 'hR', 'hL', 'fR', 'fL']) { const u = V.len(V.sub(p[k], prec.p[k])) / passo; if (u > 2.6) nota(k + ' troppo veloce (m/s)', u, dove); } prec = x;
      if (libero && !a.id_giuntura && !id.startsWith('g-')) { const e = equilibrio(s, p); if (e.fuori > (a.tieni !== undefined ? .03 : .08)) nota('baricentro fuori appoggio (cm)', e.fuori * 100, dove); }
  }
  for (const [k, [e, t]] of Object.entries(peggio)) ko(`${id}: ${k} +${e.toFixed(1)} a ${t}`);
}
const { PROVE, SCALE } = require(d + '/prove.js');
if (PROVE && !solo) {
  for (const p of PROVE) {
    if (!POSE[p.id]) ko('posa mancante: ' + p.id);
    if (p.sez === 'corpo' && !p.cat && !CAT[p.id]) ko('non esiste nel catalogo uffh: ' + p.id);
    for (const k of ['partenza', 'movimento', 'respiro', 'attenzione', 'fermati', 'dove']) if (!p[k]) ko(`${p.id}: manca ${k}`);
    if (p.tipo === 'tempo' && POSE[p.id] && POSE[p.id].tieni === undefined && !POSE[p.id].ciclico) ko(`${p.id}: a tempo ma senza "tieni"`);
    if (!p.riscaldo && SCALE.filter(s => s.passi.includes(p.id)).length !== 1) ko(p.id + ': deve stare in una scala sola');
  }
  for (const s of SCALE) for (const x of s.passi) if (!PROVE.some(p => p.id === x)) ko('scala con prova inesistente: ' + x);
  console.log(PROVE.length, 'prove');
}
if (process.argv.includes('-v')) for (const [k, e] of Object.entries(estremi)) console.log(k.padEnd(10), e[0].toFixed(0).padStart(5), e[1].padEnd(34), e[2].toFixed(0).padStart(5), e[3]);
console.log(Object.keys(POSE).length, 'animazioni,', n, 'istanti controllati,', err, 'problemi'); process.exit(err ? 1 : 0);
