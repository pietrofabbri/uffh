/* node strumenti/verifica-mappa.cjs : ogni nome di muscolo in misure.js esiste, ogni movimento esiste, i conti tornano */
const A = require('../atlante-dati.js'), MI = require('../misure.js'), MOV = require('../movimenti.js'), P = require('../punteggi.js').crea(A, MI), ok = require('assert'); let ko = 0;
const no = (...x) => { console.log('KO', ...x); ko++; };
for (const m of MI.M) { for (const k in m.mus) if (!A.muscoli.some(u => u.nome.startsWith(k))) no(m.id, 'muscolo ignoto:', k); if (!MOV[m.mov]) no(m.id, 'movimento ignoto', m.mov); if (m.rif === (m.zero || 0)) no(m.id, 'rif = zero'); if (m.unita === '°' && !m.tel) no(m.id, 'manca tel'); }
const v = (misura, lato, valore, quando) => ({ id: misura+lato+quando, misura, lato, valore, quando }), i = n => A.muscoli.findIndex(u => u.nome === n);
let V = [v('talloni', 'R', 26, '2026-01-01'), v('talloni', 'L', 13, '2026-01-01')], q = P.mappa(V, 'forza');
ok.equal(Math.round(q.R[i('Soleo')].p), 100); ok.equal(Math.round(q.L[i('Soleo')].p), 50); ok.equal(q.R[i('Grande gluteo')], null);
ok.equal(Math.round(P.lati(V, 'forza').L[i('Soleo')].d), -50);
V.push(v('talloni', 'R', 30, '2026-02-01')); ok.equal(P.mappa(V, 'forza').R[i('Soleo')].d, 0, 'sotto errore di misura = 0'); V.push(v('talloni', 'R', 39, '2026-03-01')); ok(P.mappa(V, 'forza').R[i('Soleo')].d > 30); ok.equal(Math.round(P.mappa(V, 'forza', '2026-01-15').R[i('Soleo')].p), 100);
q = P.mappa([v('collo-lato', 'R', 45, '2026-01-01')], 'elasticita'); ok(q.L[i('Scaleno medio')] && !q.R[i('Scaleno medio')], 'collo: si allunga il lato opposto');
ok.equal(Math.round(P.mappa([v('thomas', 'R', -5, '2026-01-01')], 'elasticita').R[i('Iliaco')].p), 50); ok.equal(P.mappa([v('dita-terra', 'E', 0, '2026-01-01')], 'elasticita').L[i('Ileocostale dei lombi')].p, 100);
const tutte = MI.M.flatMap(m => (m.lati ? ['R', 'L'] : ['E']).map(l => v(m.id, l, m.rif, '2026-01-01'))); for (const t of ['forza', 'elasticita']) console.log(t, 'copertura con tutte le misure', Math.round(P.copertura(P.mappa(tutte, t))*100)+'%', 'mancano:', A.muscoli.filter((u, k) => !P.mappa(tutte, t).R[k] && !/viso|occhio|gola|pavimento|respiro|mano|piede/.test(u.gruppo) && u.strato <= 3).map(u => u.nome).join('; '));
ok.equal(P.daFare(tutte, Date.parse('2026-01-10')).length, 0); ok.equal(P.daFare(tutte, Date.parse('2026-02-10')).length, MI.M.length);
console.log(MI.M.length, 'misure,', ko, 'problemi'); process.exit(ko ? 1 : 0);
