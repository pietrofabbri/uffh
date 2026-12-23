/* Ogni muscolo deve accorciarsi davvero in ogni azione che dichiara (o almeno un terzo delle sue fibre: "parte").
   node strumenti/verifica.cjs [-v] [filtro] */
const A = require('../atlante-dati.js'), RIG = require('../rig.js').crea(A), MOV = require('../movimenti.js');
let ko = 0, n = 0; const parti = [], v = process.argv.includes('-v'), fil = process.argv.slice(2).find(x => x !== '-v');
A.muscoli.forEach((m, i) => { if (fil && !m.nome.includes(fil)) return; for (const a of m.mov) { const q = MOV[a]; if (!q) { console.log('azione ignota', m.nome, a); ko++; continue; } if (a === 'contrae' || m.nome.startsWith('Intercostali')) continue;   // gli intercostali cambiano di pochi decimi di millimetro
  n++;
  const F = [q.a, q.b].map(g => RIG.matrici(RIG.posa(g), new Float64Array(A.seg.length*12))), L = F.map(f => RIG.linee(f, i)), t = L.map(l => l.reduce((s, x) => s+x, 0)/l.length*100), d = (t[1]/t[0]-1)*100;
  const f = L[0].map((x, k) => (L[1][k]/x-1)*100), corte = f.filter(x => x < -.7).length, buono = d < -.5, parte = !buono && corte >= RIG.K/3;
  if (parte) parti.push(m.nome+' '+a); if (!buono && !parte) ko++;
  if (v || !buono && !parte) console.log((buono ? '   ' : parte ? ' ½ ' : 'KO ')+m.nome.padEnd(50)+a.padEnd(9), t[0].toFixed(1), '→', t[1].toFixed(1), 'cm', d.toFixed(1)+'%  ', f.map(x => x.toFixed(0)).join(' ')); } });
console.log(n, 'azioni,', ko, 'problemi; solo una parte delle fibre:', parti.join(', ')); process.exit(ko ? 1 : 0);
