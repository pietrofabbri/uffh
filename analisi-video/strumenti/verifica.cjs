/* verifica.cjs [CARTELLA_POSE] — controlli automatici. Senza cartella usa solo un corpo simulato con valori noti; con la cartella riconta anche le serie vere. */
const M = require('../motore.js'), E = require('../esercizi.js'), fs = require('fs'); let male = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { male++; console.log('NO', m); } };
/* corpo simulato: bacino a quota h (1 = gambe tese), passo p, busto inclinato b gradi, mani in m/n (busti, rispetto alle spalle) */
const R = Math.PI / 180;
function fig({ h = 1, p = .6, b = 0, sx = .5, mS = [-.5, .6, 0], mD = [.5, .6, 0], gomito }) {
  const T = .5, G = .85, W = Array.from({ length: 33 }, () => [0, 0, 0]), an = [0, 0, 0], sp = [0, -T * Math.cos(b * R), -T * Math.sin(b * R)];
  const set = (i, a) => { W[i] = a; }; set(23, [.09, 0, 0]); set(24, [-.09, 0, 0]); set(11, [.17, sp[1], sp[2]]); set(12, [-.17, sp[1], sp[2]]); set(0, [0, sp[1] - .22, sp[2]]);
  const gamba = (a, c, g, x) => { const cav = [x, h * G, 0], d = [cav[0] - W[a][0], cav[1], 0], L = Math.hypot(...d), l = Math.max(G, L * 1.0001) / 2, k = Math.sqrt(Math.max(0, l * l - L * L / 4)); set(g, [W[a][0] + d[0] / 2, d[1] / 2, -k]); set(c, cav); set(c + 2, [cav[0], cav[1] + .06, .04]); set(c + 4, [cav[0], cav[1] + .06, -.16]); };
  gamba(23, 27, 25, p * T * (1 - sx) ); gamba(24, 28, 26, -p * T * sx);
  const br = (s, g, m, o) => { const w = [sp[0] + m[0] * T, sp[1] + m[1] * T, sp[2] + m[2] * T]; set(m === mS ? 15 : 16, w); set(g, [(W[s][0] + w[0]) / 2, (W[s][1] + w[1]) / 2, (W[s][2] + w[2]) / 2 + .13]); }; br(11, 13, mS); br(12, 14, mD);
  return { w: W, l: W.map(a => [.5 + a[0] * .4, .45 + a[1] * .4, a[2], 1]) };
}
const film = (s, f, fps = 8) => ({ w: 1000, h: 1000, fps, o: Array.from({ length: Math.round(s * fps) }, (_, i) => fig(f(i / fps))) });
const giro = (t, v, r = .5) => ({ mS: [-.2 + r * Math.cos(v * t), .4 + r * Math.sin(v * t), -.5], mD: [.2 - r * Math.cos(v * t), .4 + r * Math.sin(v * t), -.5] });
/* 1. catalogo coerente */
for (const e of E.TUTTI) { ok(['rip', 's', 'flusso'].includes(e.tipo), e.id + ' tipo'); if (e.tipo === 'rip') ok(M.SEGNALI[e.seg] && ['min', 'max', 'alt'].includes(e.verso) && e.amp > 0, e.id + ' segnale'); if (e.tipo === 's') ok(M.POSE[e.posa], e.id + ' posa'); for (const k of e.ctrl) ok(M.CONTROLLI[k], e.id + ' controllo ' + k); for (const k in e.prof || {}) ok(M.FLUSSO[k], e.id + ' profilo ' + k); for (const k of e.fasi || []) ok(M.POSE[k] && M.NOMI_POSE[k], e.id + ' fase ' + k); }
ok(new Set(E.TUTTI.map(e => e.id)).size === E.TUTTI.length, 'id doppi');
/* 2. conteggio */
for (const k of [3, 8, 15]) for (const T of [1.5, 3, 5]) { const r = M.analizza(film(k * T, t => ({ h: 1 - .22 * (1 - Math.cos(2 * Math.PI * t / T)) })), 'squat'); ok(r.conta === k, `squat simulati ${k} ogni ${T}s: contati ${r.conta}`); }
ok(!(M.analizza(film(10, () => ({})), 'squat').conta > 0), 'conta da fermo');
/* 3. flusso: ogni misura contro il valore costruito */
const F = (s, f) => M.flusso(M.preparati(film(s, f)), 8, ['cavaliere', 'arco', 'colonna']);
let q = F(20, t => ({ h: .85, ...giro(t, 1.2) })); ok(Math.abs(q.altezza - 85) < 4, 'altezza ' + q.altezza); ok(q.oscilla < 2, 'oscilla ' + q.oscilla); ok(q.busto < 2, 'busto ' + q.busto); ok(q.pause < 5, 'pause ' + q.pause); ok(q.scatti < 1.8, 'scatti ' + q.scatti); ok(q.uniforme < .35, 'uniforme ' + q.uniforme); ok(q.curve > 1.04, 'curve ' + q.curve);
let q2 = F(20, t => ({ h: .85 + .1 * Math.sin(t), b: 20, ...giro(t, 1.2) })); ok(Math.abs(q2.oscilla - 19) < 4, 'oscilla nota ' + q2.oscilla); ok(Math.abs(q2.busto - 20) < 2, 'busto noto ' + q2.busto);
let q3 = F(24, t => giro(t % 6 < 3 ? t : 3 + 6 * Math.floor(t / 6), 1.2)); ok(q3.pause > 30 && q3.pause < 60, 'pause note ' + q3.pause);
let q4 = F(24, t => { const k = t % 6; return giro(Math.floor(t / 6) * 2.6 + (k < 5.4 ? k * .25 : 1.35 + (k - 5.4) * 2), 1.2); }); ok(q4.scatti > 3.5, 'scatti noti ' + q4.scatti);
let q5 = F(20, t => ({ p: 1.6, h: .8, sx: .5 + .35 * Math.sin(2 * Math.PI * t / 5), ...giro(t, 1) })); ok(q5.pesi >= 6 && q5.pesi <= 8, 'passaggi di peso ' + q5.pesi); ok(Math.abs(q5.passo - 1.6) < .25, 'passo ' + q5.passo);
/* 4. posizioni di tai chi costruite */
const una = (f, p, si = true) => ok(M.POSE[p](M.preparati(film(1, () => f))[0]) === si, `posa ${p} ${si}`);
una({ h: .8, p: 1.4 }, 'cavaliere'); una({ h: 1, p: .3 }, 'cavaliere', false); una({ h: .95, p: .6, mS: [-.35, .25, -.6], mD: [.35, .25, -.6] }, 'colonna'); una({ h: 1, p: .3, mS: [-.4, 1.1, 0], mD: [.4, 1.1, 0] }, 'colonna', false);
/* 5. video continuo: due serie separate da una pausa in piedi */
{ const f = t => t < 9 || t > 12 ? { h: 1 - .22 * (1 - Math.cos(2 * Math.PI * (t < 9 ? t : t - 12) / 3)) } : {}; const T = M.tratti(film(21, f)); ok(T.length === 2, 'tratti ' + JSON.stringify(T)); }
/* 5b. dal vivo: la correzione giusta sulla ripetizione sbagliata, silenzio su quella giusta */
{ const sq = am => { const d = film(12, t => ({ h: 1 - am * (1 - Math.cos(2 * Math.PI * t / 3)) })), C = M.preparati(d), r = M.analizza(d, 'squat'); return r.rip.map((_, i) => M.giudica(C, r.rip, i, 'squat', 'fronte').map(x => x.k)); };
  const poco = sq(.09), bene = sq(.24); ok(poco.length >= 3 && poco.every(x => x.includes('profondita')), 'squat corto non corretto ' + JSON.stringify(poco)); ok(bene.length >= 3 && bene.every(x => !x.includes('profondita')), 'squat profondo corretto ' + JSON.stringify(bene)); }
ok(M.istante(M.preparati(film(1, () => ({ h: .8, p: 1.4, b: 35 })))[0], 'tai-cavaliere', 'fronte', null).some(x => x.k === 'bustoDritto'), 'busto pendente non visto'); ok(!M.istante(M.preparati(film(1, () => ({ h: .8, p: 1.4 })))[0], 'tai-cavaliere', 'fronte', null).length, 'busto dritto corretto');
{ const l = fig({}).l.map(a => a.slice()); ok(M.campo(l) === null || /Avvic/.test(M.campo(l)), 'campo intero: ' + M.campo(l)); l[27][1] = l[28][1] = 1.2; ok(/piedi/.test(M.campo(l)), 'piedi fuori campo'); }
console.log(n + ' controlli, ' + male + ' problemi');
/* 6. serie vere contate a occhio */
const dir = process.argv[2]; if (dir) { const V = require('./verita.json'); let e = 0, v = 0, t = 0; for (const k in V) { const f = `${dir}/${k}.json`; if (k[0] === '_' || !fs.existsSync(f)) continue; const c = M.analizza(JSON.parse(fs.readFileSync(f)), k.split('~')[0]).conta || 0, [a, b] = V[k]; t++; if (c >= a && c <= b) e++; else console.log('  ', k, 'vere', a === b ? a : a + '-' + b, 'contate', c); if (c >= a - 1 && c <= b + 1) v++; } console.log(`serie vere: ${e}/${t} esatte, ${v}/${t} entro una ripetizione`); }
process.exit(male ? 1 : 0);
