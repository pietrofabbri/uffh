/* esempi.cjs CARTELLA_POSE USCITA [libere] — per ogni esercizio sceglie il filmato letto meglio e ne salva lo scheletro di una ripetizione. */
const fs = require('fs'), M = require('../motore.js'), E = require('../esercizi.js'); const [dir, out, lib] = process.argv.slice(2);
const O = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32], VIA = new Set((process.env.VIA || '').split(',')), R = {}, scelta = {};
const STESSO = { 'yoga-Bitilasana': 'yoga-Marjaryasana', 'bestia-cammina': 'af-bestia-cammina', 'affondo-alterno-salto': 'affondo-salto', 'squat-statico': 'squat-spaccata', 'gamba-fianco': 'gamba-incrocio', mulino: 'mob-gamba-incrocio', 'anche-90': 'mob-anche90', 'squat-apertura': 'mob-squat', 'rotazione-quadrupedia': 'mob-rotazione', 'rana-dondolo': 'mob-rana', 'allunga-flessori': 'mob-flessori', 'piega-seduta': 'mob-pinza', 'piega-piedi': 'mob-piedi', 'piega-laterale': 'mob-laterale' }, DA = { 'af-bestia': 'plank-orso', 'af-bestia-cammina': 'bestia-cammina', 'yoga-Marjaryasana': 'yoga-Marjaryasana' };
for (const e of E.TUTTI) {
  let best = null; const pre = DA[e.id] || Object.keys(STESSO).find(k => STESSO[k] === e.id && k !== 'yoga-Bitilasana') || e.id;
  for (const f of fs.readdirSync(dir).filter(f => { const [a, s] = f.replace('.json', '').split('~'); return a === pre && (s !== 'F') && (!lib || 'CSY'.includes(s)) && !VIA.has(f.replace('.json', '')); })) {
    const d = JSON.parse(fs.readFileSync(dir + '/' + f)), r = M.analizza(d, e.id), C = M.preparati(d).filter(Boolean); if (!C.length) continue; const src = f.split('~')[1];
    const okk = e.tipo === 'rip' ? r.conta > 0 : 'YZ'.includes(src) ? M.POSE[e.posa](C[0]) : r.secondi > 0; const v = M.med(C.map(c => c.vis)) * r.visti + (okk ? .6 : 0) + (e.vista === r.inquadratura ? .12 : 0) + ('NS'.includes(src) ? .03 : 0);
    if (!best || v > best.v) best = { v, d, r, f, okk };
  }
  if (!best) continue; const { d, r } = best; let da = 0, a = d.o.length - 1;
  if (r.rip.length) { const k = r.rip.length > 2 ? 1 : 0, x = r.rip[k], y = e.verso === 'alt' ? r.rip[k + 1] || x : x; da = x.da; a = e.verso === 'alt' ? y.a : x.a; if (e.verso === 'alt' && r.rip[k + 2]) { da = x.i; a = r.rip[k + 2].i; } }
  if (e.tipo === 's') a = Math.min(a, da + 16); const asp = d.w / d.h, S = []; for (let i = da; i <= a; i++) if (d.o[i]) S.push(O.map(j => [d.o[i].l[j][0] * asp, d.o[i].l[j][1]])); if (!S.length) continue;
  const Q = S.map((s, i) => s.map((_, j) => [0, 1].map(k => { let t = 0, w = 0; for (let q = Math.max(0, i - 1); q <= Math.min(S.length - 1, i + 1); q++) { const p = q === i ? 2 : 1; t += S[q][j][k] * p; w += p; } return t / w; })));
  const X = Q.flat().map(p => p[0]), Y = Q.flat().map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), h = y1 - y0, w = x1 - x0, H = Math.max(h, .12);
  const dist = Math.max(...Q[0].map((p, j) => Math.hypot(p[0] - Q[Q.length - 1][j][0], p[1] - Q[Q.length - 1][j][1]))) / Math.max(w, h);
  R[e.id] = { fps: d.fps, a: +(w / H).toFixed(3), ar: Q.length > 1 && dist > .12 ? 1 : 0, t: 1000, p: Q.map(s => s.flatMap(p => [Math.round((p[0] - x0) / w * 1000), Math.round((p[1] - y0) / H * 1000)])) }; if (pre === 'appeso' || /trazioni|gambe-appeso|^dip$|rematore/.test(pre)) R[e.id].t = 0; scelta[e.id] = best.f + (best.okk ? '' : ' (?)');
}
fs.writeFileSync(out, JSON.stringify(R)); fs.writeFileSync('/tmp/studio/scelta.json', JSON.stringify(scelta, null, 1)); console.log(Object.keys(R).length, 'esempi', fs.statSync(out).size, 'byte; senza:', E.TUTTI.filter(e => !R[e.id]).map(e => e.id).join(' '), '\nincerti:', Object.entries(scelta).filter(x => x[1].includes('(?)')).map(x => x.join(' ')).join('; '));
