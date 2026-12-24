/* addestra.cjs CARTELLA_POSE [libere|tutte] [USCITA] — dalle pose lette crea gli esempi per riconoscere l'esercizio e misura quanto ci azzecca.
   Nome file: esercizio~FONTE~nome.json   Fonti: C workout-free-videos (CC0), F free-exercise-db (pubblico dominio), S personal_trainer (Apache 2.0),
   Y Yoga_Poses-Dataset (MIT) = "libere"; Z yoga-poses-107 (foto dal web senza licenza), T Excercise-DB (solo uso personale), N exercise-videos (senza licenza) = solo nella copia privata. */
const fs = require('fs'), path = require('path'), M = require('../motore.js'), E = require('../esercizi.js');
const [dir, quali = 'libere', uscita] = process.argv.slice(2);
const STESSO = { 'yoga-Bitilasana': 'yoga-Marjaryasana', 'bestia-cammina': 'af-bestia-cammina', 'affondo-alterno-salto': 'affondo-salto', 'squat-statico': 'squat-spaccata', 'gamba-fianco': 'gamba-incrocio', mulino: 'mob-gamba-incrocio', 'anche-90': 'mob-anche90', 'squat-apertura': 'mob-squat', 'rotazione-quadrupedia': 'mob-rotazione', 'rana-dondolo': 'mob-rana', 'allunga-flessori': 'mob-flessori', 'piega-seduta': 'mob-pinza', 'piega-piedi': 'mob-piedi', 'piega-laterale': 'mob-laterale' }, FERME = 'YZ';
const FUORI = ['crunch-raccolto~F~Tuck_Crunch', 'forbici~T~Core_Scissor_Kicks', 'locusta~F~One_Half_Locust', 'affondo-laterale~T~Conditioning_Bodyweight_Lateral_Lunge', 'affondo-cammina~N~WalkingLunges', 'nordico~N~NordicCurls', 'dip~N~Dips'];
const CLIP = {};
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
  let n = f.slice(0, -5), [id, src] = n.split('~'); if (src === 'F') n = n.replace(/~[01]$/, ''); if (FUORI.includes(n)) continue; id = STESSO[id] || id; if (!E.PER_ID[id]) continue;
  const d = JSON.parse(fs.readFileSync(path.join(dir, f))); (CLIP[n] = CLIP[n] || { id, src, C: [] }).C.push(...M.preparati(d));
}
const X = Object.values(CLIP).map(c => { const vist = c.C.filter(Boolean); return vist.length ? { id: c.id, src: c.src, v: M.impronta(c.C) } : null; }).filter(x => x && x.v.every(Number.isFinite));
const pesi = X[0].v.map((_, i) => { const a = X.map(x => x.v[i]), m = a.reduce((s, x) => s + x, 0) / a.length; return +(1 / (8 + Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length))).toFixed(4); });
const fam = id => E.PER_ID[id].fam;
function prova(filtro, nome) {
  let n = 0, f1 = 0, v1 = 0, v3 = 0, nv = 0; const err = [];
  for (const x of X.filter(filtro)) {
    const resto = X.filter(y => FERME.includes(x.src) ? y !== x : y.src !== x.src); if (!resto.some(y => fam(y.id) === fam(x.id))) continue;
    const c = M.impronta, R = (() => { const D = {}; for (const m of resto) { let s = 0; for (let i = 0; i < x.v.length; i++) s += Math.min(60, Math.abs(x.v[i] - m.v[i])) * pesi[i]; (D[m.id] = D[m.id] || []).push(s); }
      return Object.entries(D).map(([id, q]) => { q.sort((a, b) => a - b); return [id, q.length > 1 ? q[0] * .75 + q[1] * .25 : q[0]]; }).sort((a, b) => a[1] - b[1]).map(z => z[0]); })();
    n++; if (fam(R[0]) === fam(x.id)) f1++; else err.push(x.id + '→' + R[0]);
    if (resto.some(y => y.id === x.id)) { nv++; if (R[0] === x.id) v1++; if (R.slice(0, 3).includes(x.id)) v3++; }
  }
  console.log(nome, `famiglia ${f1}/${n}  variante esatta ${v1}/${nv}  tra le prime 3 ${v3}/${nv}`); return err;
}
if (quali === 'tutte') { prova(x => 'NS'.includes(x.src), 'persone vere, video:'); prova(x => x.src === 'F', 'persone vere, foto prima/dopo:'); prova(x => FERME.includes(x.src), 'yoga, foto:'); console.log('famiglie scambiate:', prova(x => 'TC'.includes(x.src), 'video generati:').join(', ')); console.log('sui veri:', prova(x => 'NS'.includes(x.src), '').join(', ')); }
let ES = X.filter(x => quali === 'tutte' || 'CFSY'.includes(x.src)); const conta = {}; ES = ES.filter(x => !FERME.includes(x.src) || (conta[x.id] = (conta[x.id] || 0) + 1) <= 6);
if (uscita) { fs.writeFileSync(uscita, `/* generato da strumenti/addestra.cjs (${quali}): NON modificare a mano. Solo angoli e distanze, nessuna immagine. */\n(function(r){const m=${JSON.stringify({ pesi, es: ES })};if(typeof module!=='undefined')module.exports=m;else r.Modelli=m})(typeof globalThis!=='undefined'?globalThis:this);\n`); console.log(ES.length, 'esempi,', new Set(ES.map(x => x.id)).size, 'esercizi'); }
