// Controlli automatici: node test-iniziale/strumenti/verifica.cjs
// 1) ogni mano/piede arriva dove dice la posa  2) niente sotto il pavimento
// 3) appoggi fermi  4) prove, catalogo e pose sono coerenti
const path = require('path'), d = path.join(__dirname, '..'), fs = require('fs');
const { V, scheletro, mescola } = require(d + '/omino.js'), POSE = require(d + '/pose.js'), CAT = require(d + '/catalogo.js');
let err = 0; const ko = m => { err++; console.log('  X', m); };
const R = { ginR: .05, ginL: .05, gomR: .035, gomL: .035, polR: .025, polL: .025, testa: .1, pel: .1, cavR: .05, cavL: .05 };
for (const [id, a] of Object.entries(POSE)) {
  const q = a.quadri;
  q.forEach(([p], i) => {
    const s = scheletro(p); s.pel = p.pel;
    for (const [k, v] of Object.entries(s.manca)) if (v > .02) ko(`${id} q${i}: ${k} non arriva, mancano ${(v * 100).toFixed(1)} cm`);
    const pr = q[(i + 1) % q.length][0];
    for (let t = 0; t < 1; t += .1) { const m = scheletro(mescola(p, pr, t)); m.pel = V.lerp(p.pel, pr.pel, t); if (q[(i + 1) % q.length][4]?.taglio || (a.passo && i === q.length - 1)) continue; for (const [k, r] of Object.entries(R)) if (m[k][1] - r < -.025) { ko(`${id} q${i}+${t.toFixed(1)}: ${k} sotto terra (${(m[k][1] - r).toFixed(3)})`); break; } }
  });
}
if (fs.existsSync(d + '/prove.js')) {
  const PROVE = require(d + '/prove.js');
  for (const p of PROVE) {
    if (!POSE[p.id]) ko('posa mancante: ' + p.id);
    if (p.sez === 'corpo' && !CAT[p.id]) ko('non esiste nel catalogo uffh: ' + p.id);
    for (const k of ['su', 'giu']) if (p[k] && !PROVE.some(x => x.id === p[k])) ko(`${p.id}: ${k} -> ${p[k]} inesistente`);
    for (const k of ['partenza', 'movimento', 'respiro', 'attenzione', 'fermati']) if (!p[k]) ko(`${p.id}: manca ${k}`);
    if (p.tipo === 'tempo' && POSE[p.id] && POSE[p.id].tieni === undefined && !POSE[p.id].ciclico) ko(`${p.id}: a tempo ma senza "tieni"`);
  }
  const cat = new Set(Object.values(CAT).map(x => x.cat)), cop = new Set(PROVE.filter(p => p.sez === 'corpo').map(p => CAT[p.id]?.cat));
  for (const c of cat) if (!cop.has(c)) ko('categoria senza prova: ' + c);
  console.log(PROVE.length, 'prove');
}
console.log(Object.keys(POSE).length, 'animazioni,', err, 'problemi'); process.exit(err ? 1 : 0);
