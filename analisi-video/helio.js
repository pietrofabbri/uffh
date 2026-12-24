/* helio.js — legge i file dell'export Zepp (CSV) o i giorni gia' calcolati da audio-to-text (helio/AAAA-MM-GG.json).
   Esce un oggetto per giorno: { giorno, riposo, dormito, profondoRem, hr:[288 medie di 5 min], sport:[{inizio ISO locale, min, kcal}], passi, kcal }
   Trappole dell'export (da core/helio.py di audio-to-text): HEARTRATE_AUTO e' in ora locale, SLEEP e SPORT in UTC; ore «24:05» = 00:05 del giorno dopo; notti vuote con inizio = fine. HRV e stress non si esportano. */
(function (radice) {
'use strict';
const due = n => String(n).padStart(2, '0'), gg = d => d.getFullYear() + '-' + due(d.getMonth() + 1) + '-' + due(d.getDate());
function csv(t) { const R = t.replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean); const sp = r => { const o = []; let c = '', q = false; for (const x of r) { if (x === '"') q = !q; else if (x === ',' && !q) { o.push(c); c = ''; } else c += x; } o.push(c); return o; }; const T = sp(R[0] || '').map(x => x.trim()); return { T, R: R.slice(1).map(r => { const v = sp(r), o = {}; T.forEach((k, i) => { o[k] = (v[i] || '').trim(); }); return o; }) }; }
const utc = s => new Date(s.slice(0, 19).replace(' ', 'T') + 'Z');
function nuovo() { return { min: new Map(), notti: [], sport: [], att: {}, pronti: {} }; }
function aggiungi(X, nome, testo) {
  if (/\.json$/i.test(nome)) { const j = JSON.parse(testo), L = Array.isArray(j) ? j : [j]; let n = 0; for (const d of L) if (d.giorno && d.battito) { X.pronti[d.giorno] = { giorno: d.giorno, riposo: d.sonno && d.sonno.battito_riposo_30min || null, dormito: d.sonno && d.sonno.dormito_min || null, profondoRem: d.sonno && d.sonno.profondo_rem_quota || null, hr: (d.battito.per_5min || []).map(x => x == null ? null : Math.round(x)), sport: (d.allenamenti || []).map(a => ({ inizio: a.inizio.length > 5 ? a.inizio : d.giorno + 'T' + a.inizio, min: a.minuti, kcal: a.kcal || 0 })), passi: d.passi && d.passi.totale || null, kcal: d.passi && d.passi.calorie || null }; n++; } return n ? 'giorno Helio' : null; }
  const { T, R } = csv(testo), ha = (...k) => k.every(x => T.includes(x));
  if (ha('heartRate', 'date', 'time')) { for (const r of R) { const v = parseInt(r.heartRate, 10); if (!v) continue; let [h, m] = r.time.split(':').map(Number), d = new Date(r.date + 'T00:00'); if (h >= 24) { d.setDate(d.getDate() + 1); h -= 24; } const k = gg(d) + ' ' + (h * 60 + m); if (!X.min.has(k)) X.min.set(k, v); } return 'battito'; }
  if (ha('deepSleepTime', 'start', 'stop')) { for (const r of R) { if (!r.start || !r.stop) continue; const a = utc(r.start), b = utc(r.stop), p = +r.deepSleepTime || 0, l = +r.shallowSleepTime || 0, m = +r.REMTime || 0; if (b > a && p + l + m) X.notti.push({ a, b, dormito: p + l + m, pr: (p + m) / (p + l + m) }); } return 'sonno'; }
  if (ha('startTime') && T.some(x => /^sportTime/.test(x))) { const kt = T.find(x => /^sportTime/.test(x)), kc = T.find(x => /^calories/.test(x)); for (const r of R) if (r.startTime) { const a = utc(r.startTime); X.sport.push({ a, min: Math.round((+r[kt] || 0) / 60), kcal: Math.round(+r[kc] || 0) }); } return 'allenamenti'; }
  if (ha('date', 'steps', 'calories') && !ha('time')) { for (const r of R) if (r.date) X.att[r.date] = { passi: +r.steps || null, kcal: +r.calories || null }; return 'attività'; }
  return null;
}
function giorni(X) {
  const D = {}, di = k => D[k] = D[k] || { giorno: k, riposo: null, dormito: null, profondoRem: null, hr: null, sport: [], passi: null, kcal: null }, B = {};
  for (const [k, v] of X.min) { const [g, m] = k.split(' '); (B[g] = B[g] || [])[+m] = v; }
  for (const g in B) { const o = di(g), h = []; for (let i = 0; i < 288; i++) { const v = B[g].slice(i * 5, i * 5 + 5).filter(Boolean); h.push(v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null); } o.hr = h; }
  for (const n of X.notti) { const o = di(gg(n.b)); if (o.dormito && o.dormito > n.dormito) continue; o.dormito = Math.round(n.dormito); o.profondoRem = +n.pr.toFixed(2); let best = null; for (let t = +n.a; t + 18e5 <= +n.b; t += 3e5) { let s = 0, c = 0; for (let q = 0; q < 30; q++) { const d = new Date(t + q * 6e4), v = (B[gg(d)] || [])[d.getHours() * 60 + d.getMinutes()]; if (v) { s += v; c++; } } if (c >= 20 && (best === null || s / c < best)) best = s / c; } o.riposo = best === null ? null : +best.toFixed(1); }
  for (const s of X.sport) if (s.min) { const g = gg(s.a); di(g).sport.push({ inizio: g + 'T' + due(s.a.getHours()) + ':' + due(s.a.getMinutes()), min: s.min, kcal: s.kcal }); }
  for (const g in X.att) Object.assign(di(g), X.att[g]); Object.assign(D, X.pronti); return Object.values(D).sort((a, b) => a.giorno < b.giorno ? -1 : 1);
}
const API = { nuovo, aggiungi, giorni }; if (typeof module !== 'undefined') module.exports = API; else radice.Helio = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
