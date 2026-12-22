// Rigenera catalogo.js da lib/models/exercise.dart (unica fonte di verita').
// Uso, dalla radice della repo: node test-iniziale/strumenti/estrai-catalogo.mjs
import fs from 'node:fs';
const s = fs.readFileSync('lib/models/exercise.dart', 'utf8');
const testo = v => [...v.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\'/g, "'")).join('');
const out = {};
for (const b of s.slice(s.indexOf('seedExercises = ')).split(/\n  Exercise\(/).slice(1)) {
  const id = /\n\s*id: '([^']+)'/.exec(b)?.[1];
  if (!id) continue;
  const pre = /prerequisiteIds: (?:const )?\{([^}]*)\}/s.exec(b)?.[1] || '';
  out[id] = {
    nome: testo(/\n\s*name: ((?:'(?:[^'\\]|\\.)*'\s*)+)/.exec(b)[1]),
    cat: /category: FitnessCategory\.(\w+)/.exec(b)[1],
    livello: +/level: (\d+)/.exec(b)[1],
    pre: [...pre.matchAll(/'([^']+)'/g)].map(m => m[1]),
  };
}
fs.writeFileSync('test-iniziale/catalogo.js',
  '// GENERATO da strumenti/estrai-catalogo.mjs: non modificare a mano.\nvar CATALOGO = ' + JSON.stringify(out, null, 1) + ';\nif (typeof module !== "undefined") module.exports = CATALOGO;\n');
console.log(Object.keys(out).length, 'esercizi');
