/* condizione.js — dalle serie fatte (e, se ci sono, dai dati Helio) alla condizione di ogni gruppo muscolare. Nessun disegno: gira anche in Node.
   serie: { es, val, u:'rip'|'s', quando ISO, sforzo 1-10 | null, ritmo, durata }   massimi: { es, val, quando }   helio: vedi helio.js
   E' UNA STIMA. Regole:
   1. Serie equivalenti: una serie vale 1 se e' dura (sforzo 8+ o almeno 85% del tuo massimo), meno se e' leggera. Un gruppo prende 1 se l'esercizio e' suo (peso >= .7),
      mezza se aiuta (>= .35), 0 sotto. E' il conteggio «frazionario» (Pelland e altri, Sports Medicine 2025, 67 studi). Fasce settimanali: da 1 mantieni o cresci in forza, da 4 cresci di volume, 5-10 il tratto piu' redditizio.
   2. Recupero: la fatica di ogni serie si dimezza ogni 30 ore (scelta mia); 38 se il sonno o il battito a riposo dicono che recuperi male.
   3. Forza: per ogni esercizio, il meglio degli ultimi 21 giorni contro il meglio dei 60 precedenti; sotto l'8% e' «pari». */
(function (radice) {
'use strict';
const N = typeof require !== 'undefined', E = N ? require('./esercizi.js') : radice.Esercizi, MU = N ? require('./muscoli.js') : radice.Muscoli;
const G = 864e5, med = a => { const b = a.filter(Number.isFinite).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
/* esercizi che si fanno una serie per lato: ogni serie allena meta' corpo, quindi vale mezza */
const PER_LATO = new Set('squat-bulgaro squat-spaccata squat-gambero squat-pistol gradino gradino-ginocchio stacco-una-gamba ponte-una-gamba hip-thrust-uno piegamenti-un-braccio plank-laterale plank-laterale-onda plank-stella copenhagen talloni-uno conchiglia calcio-asino idrante arcobaleno gamba-laterale gamba-fianco gamba-avanti gamba-incrocio gamba-dietro libro-laterale crunch-laterale'.split(' '));
const parte = w => w >= .7 ? 1 : w >= .35 ? .5 : 0;
function massimo(serie, massimi, es, t, da) { let m = 0; for (const s of serie) if (s.es === es && +new Date(s.quando) <= t && +new Date(s.quando) > (da || t - 90 * G)) m = Math.max(m, s.val); if (!da) for (const x of massimi || []) if (x.es === es) m = Math.max(m, x.val); return m; }
function durezza(s, serie, massimi) {
  if (s.sforzo) return { v: s.sforzo >= 8 ? 1 : [0, .15, .2, .25, .3, .45, .65, .85][s.sforzo], come: 'sforzo' };
  const e = E.PER_ID[s.es]; if (e.tipo === 'flusso') return { v: Math.min(.6, s.val / 600), come: 'durata' };
  const altre = serie.filter(x => x.es === s.es).length + (massimi || []).filter(x => x.es === s.es).length, m = massimo(serie, massimi, s.es, +new Date(s.quando) + 1); if (altre < 2 || !m) return { v: .6, come: 'ignota' };
  const r = s.val / m; return { v: r >= .85 ? 1 : r >= .7 ? .85 : r >= .5 ? .55 : .3, come: 'massimo' };
}
/* come stai in generale: ultima notte contro le tue due settimane precedenti */
function generale(helio, ora) {
  const H = (helio || []).filter(h => h.giorno).sort((a, b) => a.giorno < b.giorno ? -1 : 1); if (!H.length) return null; const u = H[H.length - 1], eta = Math.floor((ora - Date.parse(u.giorno + 'T00:00')) / G), prima = H.slice(-15, -1);
  const r0 = med(prima.map(h => h.riposo)), s0 = med(prima.map(h => h.dormito)), out = { giorno: u.giorno, eta, recente: eta <= 2, riposo: u.riposo, riposoSolito: r0, dormito: u.dormito, dormitoSolito: s0, male: false, perche: [] };
  if (out.recente) { if (u.dormito && u.dormito < 360) { out.male = true; out.perche.push('hai dormito meno di 6 ore'); } if (u.riposo && r0 && u.riposo - r0 >= 5) { out.male = true; out.perche.push('il battito a riposo è più alto del solito'); } }
  return out;
}
function sessioni(serie, helio, peso) {
  const S = serie.slice().sort((a, b) => a.quando < b.quando ? -1 : 1), out = []; const H = Object.fromEntries((helio || []).map(h => [h.giorno, h]));
  for (const s of S) { const t = +new Date(s.quando), d = (s.durata || (s.u === 's' ? s.val : s.val * (s.ritmo || 3))) * 1000, u = out[out.length - 1]; if (u && t - d - u.fine < 25 * 6e4) { u.fine = Math.max(u.fine, t); u.serie.push(s); } else out.push({ inizio: t - d, fine: t, serie: [s] }); }
  for (const x of out) { const gg = new Date(x.inizio), k = gg.getFullYear() + '-' + String(gg.getMonth() + 1).padStart(2, '0') + '-' + String(gg.getDate()).padStart(2, '0'), h = H[k]; x.minuti = Math.max(1, Math.round((x.fine - x.inizio) / 6e4)); x.giorno = k;
    if (h) { const m0 = gg.getHours() * 60 + gg.getMinutes(), v = []; for (let m = m0; m <= m0 + x.minuti; m += 5) { const q = (h.hr || [])[Math.floor(m / 5)]; if (q) v.push(q); } if (v.length) { x.battito = Math.round(v.reduce((a, b) => a + b, 0) / v.length); x.battitoMax = Math.max(...v); x.riposo = h.riposo || null; }
      let kc = 0; for (const p of h.sport || []) { const a = Date.parse(p.inizio), b = a + p.min * 6e4, sovra = Math.min(b, x.fine + 3e5) - Math.max(a, x.inizio - 3e5); if (sovra > 0) kc += p.kcal * Math.min(1, sovra / (b - a)); } if (kc) { x.kcal = Math.round(kc); x.kcalDa = 'Helio'; } }
    if (!x.kcal && peso) { const sf = med(x.serie.map(s => s.sforzo).filter(Boolean)), f = E.PER_ID[x.serie[0].es].fam; const met = f === 'yoga' || f === 'anukalana' ? 2.3 : f === 'taichi' ? 3.3 : f === 'mobilita' ? 2.3 : sf >= 7 || (x.battito && x.riposo && x.battito - x.riposo > 60) ? 7.5 : 3.8; x.kcal = Math.round(met * peso * x.minuti / 60); x.kcalDa = 'tabella MET'; } }
  return out.reverse();
}
function calcola({ serie = [], massimi = [], helio = [], peso = null, ora = Date.now() }) {
  serie = serie.filter(s => E.PER_ID[s.es] && s.val > 0 && +new Date(s.quando) <= ora + 6e4); const gen = generale(helio, ora), mezza = (gen && gen.male ? 38 : 30) * 36e5, M = {};
  for (const g in MU.GRUPPI) M[g] = { nome: MU.GRUPPI[g][0], sett: 0, mese: 0, fatica: 0, ultimo: null, da: {}, tr: [], ignote: 0 };
  for (const s of serie) { const t = +new Date(s.quando), eta = ora - t; if (eta > 28 * G) continue; const d = durezza(s, serie, massimi), L = MU.LAVORO[s.es]; if (PER_LATO.has(s.es)) d.v /= 2;
    for (const g in L) { const p = parte(L[g]); if (!M[g]) continue; M[g].fatica += d.v * L[g] * Math.pow(.5, eta / mezza); if (!p) continue; const q = d.v * p; M[g].mese += q; if (eta <= 7 * G) { M[g].sett += q; M[g].da[s.es] = (M[g].da[s.es] || 0) + q; if (d.come === 'ignota') M[g].ignote += q; } M[g].ultimo = Math.max(M[g].ultimo || 0, t); } }
  for (const id of new Set(serie.map(s => s.es))) { const e = E.PER_ID[id]; if (e.tipo === 'flusso' || e.fam === 'mobilita') continue; const ora21 = massimo(serie, null, id, ora, ora - 21 * G); let pr = massimo(serie, null, id, ora - 21 * G, ora - 81 * G); for (const x of massimi) if (x.es === id && +new Date(x.quando) < ora - 5 * G) pr = Math.max(pr, x.val); if (!ora21 || !pr) continue;
    const v = (ora21 / pr - 1) * 100; for (const g in MU.LAVORO[id]) if (MU.LAVORO[id][g] >= .35 && M[g]) M[g].tr.push([Math.max(-50, Math.min(100, v)), MU.LAVORO[id][g], id]); }
  for (const g in M) { const m = M[g]; m.sett = +m.sett.toFixed(1); m.mese = +(m.mese / 4).toFixed(1); m.fresco = Math.round(100 * Math.exp(-m.fatica / 3)); m.trend = m.tr.length ? Math.round(m.tr.reduce((a, x) => a + x[0] * x[1], 0) / m.tr.reduce((a, x) => a + x[1], 0)) : null; if (m.trend !== null && Math.abs(m.trend) < 8) m.trend = 0;
    m.livello = m.sett < .5 ? 'fermo' : m.sett < 1 ? 'pochissimo' : m.sett < 4 ? 'mantieni' : m.sett <= 10 ? 'cresci' : m.sett <= 20 ? 'molto' : 'troppo'; m.giorni = m.ultimo ? Math.floor((ora - m.ultimo) / G) : null; delete m.fatica; }
  return { muscoli: M, generale: gen, sessioni: sessioni(serie, helio, peso), nSerie: serie.length };
}
const LIVELLI = { fermo: 'fermo questa settimana', pochissimo: 'appena toccato', mantieni: 'basta per mantenere e per un po\' di forza', cresci: 'dose giusta per crescere', molto: 'tanto lavoro, ogni serie in più rende meno', troppo: 'moltissimo: controlla il recupero' };
const API = { PER_LATO, calcola, durezza, sessioni, generale, LIVELLI }; if (typeof module !== 'undefined') module.exports = API; else radice.Condizione = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
