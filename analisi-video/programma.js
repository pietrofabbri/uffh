/* programma.js — obiettivi, percorsi e le tre sedute A/B/C di uffh. Solo calcoli: niente pagina, niente memoria (le tiene test.js).
   Idea: la routine E' il test. Ogni seduta ha qualche serie «misura» (la prima serie di un esercizio, fin dove la forma regge) e le serie dopo sono dosate su quella.
   In un giro A+B+C passano tutte le 12 prove della misura rapida. Regole e fonti: docs/ARCHITETTURA.md sezione 36. */
(function (radice) {
'use strict';
const G = 864e5, FRESCO = 42;   /* giorni in cui un risultato riuscito resta valido per scegliere il gradino */
/* serie: quante; dose: fissa (secondi, ripetizioni o giri); senza dose la prima serie e' una misura e le altre sono al 75%.
   scala = sceglie il gradino dai risultati; id = sempre quella prova; ob = obiettivo; alterna = a turno, una seduta si' e una no; breve = entra anche nella versione corta */
const SEDUTE = {
  A: { nome: 'Loto e spalle', perche: 'Anche per il loto, spinta e trazione per le spalle, addome.', passi: [
    { parte: 'Riscaldamento', id: 'ri-pike-plank', dose: 6, breve: 1 }, { parte: 'Riscaldamento', id: 'anche-90-90', dose: 4, breve: 1 },
    { parte: 'Obiettivo', scala: 'Loto', ob: 'loto', serie: 1, dosi: { 'loto-pratica': 90, 'loto-half-attivo': 30, 'loto-tre-quarti': 45 }, breve: 1 },
    { parte: 'Forza', scala: 'Spinta', ob: 'forza', serie: 3, breve: 1 }, { parte: 'Forza', scala: 'Trazione', ob: 'forza', serie: 3 }, { parte: 'Forza', scala: 'Core frontale', ob: 'forza', serie: 3 },
    { parte: 'Yoga', id: 'yo-onda', dose: 5 }, { parte: 'Yoga', id: 'yo-saluto', dose: 2, breve: 1 }] },
  B: { nome: 'Verticale e braccia', perche: 'Tutto quello che sta sulle mani, finché sei fresco, poi braccia.', passi: [
    { parte: 'Riscaldamento', id: 'ri-polsi', dose: 5, breve: 1 }, { parte: 'Riscaldamento', id: 'ri-pike-plank', dose: 6, breve: 1 },
    { parte: 'Obiettivo', scala: 'Verticale', ob: 'verticale', serie: 3 }, { parte: 'Obiettivo', scala: 'Corvo', ob: 'verticale', serie: 3, breve: 1 },
    { parte: 'Forza', id: 'pushup-standard', ob: 'forza', serie: 2, breve: 1 }, { parte: 'Forza', scala: 'Braccia', ob: 'forza', serie: 3 }, { parte: 'Forza', alterna: [{ id: 'hollow-body-hold' }, { scala: 'Core laterale' }], ob: 'forza', serie: 2, misura: 1 },
    { parte: 'Yoga', id: 'yo-respiro', misura: 1 }, { parte: 'Yoga', id: 'yo-saluto', dose: 2, breve: 1 }, { parte: 'Yoga', id: 'yo-guerriero', dose: 30 }] },
  C: { nome: 'Spaccate, gambe e acrobazie', perche: 'Gambe e glutei, spaccata, equilibrio e movimento libero.', passi: [
    { parte: 'Riscaldamento', id: 'anche-90-90', dose: 3 }, { parte: 'Riscaldamento', id: 'ri-caviglie', dose: 5, breve: 1 },
    { parte: 'Forza', scala: 'Gambe', ob: 'forza', serie: 2, breve: 1 }, { parte: 'Forza', scala: 'Glutei', ob: 'forza', serie: 2 },
    { parte: 'Obiettivo', scala: 'Spaccata', ob: 'spaccate', serie: 1, breve: 1 }, { parte: 'Obiettivo', alterna: [{ scala: 'Acrobazie' }, { scala: 'Ponte' }], ob: 'acrobazie', serie: 2 }, { parte: 'Equilibrio', id: 'tc-mono-chiusi', misura: 1 },
    { parte: 'Yoga', id: 'yo-saluto', dose: 2, breve: 1 }] } };
/* prove d'angolo: un po' per seduta, a rotazione. caldo = dopo il lavoro, quando i muscoli si lasciano allungare; le altre subito dopo il riscaldamento.
   L'ordine e' quello della prima volta; poi tocca a quella misurata da piu' tempo, mai prima di OGNI giorni */
const ANGOLI = [['fl-spalle'], ['yo-pinza', 1], ['fl-accosciata', 1], ['fl-apertura', 1], ['an-gamba-avanti'], ['an-spaccata', 1], ['an-gamba-lato'], ['an-gamba-dietro'], ['an-divaricata', 1], ['an-tallone']], OGNI = 12;
/* oltre: gradini che l'app non guida ancora, scritti per sapere dove si va */
const OBIETTIVI = {
  loto: { nome: 'Loto', meta: 'Loto completo, un minuto comodo', scale: ['Loto'], seduta: 'A', richiamo: { id: 'loto-half-attivo', dose: 20 }, regola: 'Le ginocchia non devono mai far male: la rotazione viene dalle anche. Se le anche non arrivano, resti sul mezzo loto.', oltre: [] },
  verticale: { nome: 'Verticale', meta: 'Verticale libera', scale: ['Verticale', 'Corvo'], seduta: 'B', richiamo: { id: 'crow-pose-completo', dose: 15 }, regola: 'Al muro si passa oltre con 30 secondi puliti.', oltre: ['Stacchi dal muro', 'Salita con slancio controllato', 'Verticale libera'] },
  spaccate: { nome: 'Spaccate', meta: 'Spaccata completa, destra e sinistra', scale: ['Spaccata'], seduta: 'C', richiamo: { id: 'spaccata-affondo', dose: 2 }, regola: 'Prima controllo, poi profondità.', oltre: ['Spaccata completa'] },
  acrobazie: { nome: 'Acrobazie', meta: 'Ruota completa', scale: ['Acrobazie', 'Ponte'], seduta: 'C', richiamo: { id: 'acrobazie-animal-flow', dose: 1 }, regola: 'Per quello che viene dopo la ruota serve qualcuno che ti assista e un pavimento adatto.', oltre: ['Salita laterale controllata', 'Ruota completa'] },
  forza: { nome: 'Forza', meta: 'Spalle, dorsali, braccia, glutei, in quest\'ordine', scale: ['Spinta', 'Trazione', 'Braccia', 'Glutei', 'Gambe', 'Core frontale', 'Core laterale'], seduta: null, richiamo: null, regola: 'Quando sali un gradino nella spinta, rendi più dura anche la fascia.', oltre: [] } };
const ORDINE = ['loto', 'verticale', 'spaccate', 'acrobazie', 'forza'], SIGLE = ['A', 'B', 'C'];

function crea(PROVE, SCALE, MOB) {
  const prova = id => PROVE.find(p => p.id === id), scala = n => SCALE.find(s => s.nome === n), traguardo = p => p.soglia || p.giri || p.max || 0, minimo = t => Math.min(...t.valori);
  /* ---- obiettivi impostabili. Un obiettivo salvato: { id, si, entro?: 'AAAA-MM-GG', mete?: { scala: { prova, valore } } }
     I cinque di partenza stanno in OBIETTIVI; quelli aggiunti hanno anche tipo 'scala' (scala) oppure 'misura' (misura, modo, valore). */
  const giustaMeta = (n, m) => { const s = scala(n), p = m && s && s.passi.includes(m.prova) && prova(m.prova); return p ? { prova: p.id, valore: p.tipo === 'giri' || !(m.valore > 0) ? null : Math.min(999, Math.round(m.valore)) } : null; };
  function normalizza(lista) { const out = [], visti = new Set(); for (const o of Array.isArray(lista) ? lista : []) { if (!o || typeof o.id !== 'string' || visti.has(o.id)) continue; const x = { id: o.id, si: o.si !== false }; if (/^\d{4}-\d\d-\d\d$/.test(o.entro || '')) x.entro = o.entro; const m = {}; for (const n in o.mete || {}) { const g = giustaMeta(n, o.mete[n]); if (g) m[n] = g; } if (Object.keys(m).length) x.mete = m;
      if (!OBIETTIVI[o.id]) { if (o.tipo === 'scala' && scala(o.scala)) Object.assign(x, { tipo: 'scala', scala: o.scala }); else if (o.tipo === 'misura' && MOB && MOB.DIR[o.misura] && MOB.DIR[o.misura][o.modo] && Number.isFinite(o.valore)) Object.assign(x, { tipo: 'misura', misura: o.misura, modo: o.modo, valore: o.valore }); else continue; } visti.add(o.id); out.push(x); }
    for (const id of ORDINE) if (!visti.has(id)) out.push({ id, si: !out.length || !Array.isArray(lista) || !lista.length }); return out; }
  /* la meta di una scala: vale quella del primo obiettivo attivo che la imposta; senza, l'ultimo gradino */
  const metaDi = (obiettivi, n) => { for (const o of obiettivi) if (o.si && o.mete && o.mete[n]) return o.mete[n]; return null; };
  const scaleDi = o => OBIETTIVI[o.id] ? OBIETTIVI[o.id].scale : o.tipo === 'scala' ? [o.scala] : [];
  const di = (tent, id) => tent.filter(t => t.prova === id && !t.daRifare).sort((a, b) => a.quando < b.quando ? 1 : -1);
  /* il gradino: su = il piu' alto riuscito di recente; lavoro = dove si lavora; assaggio = il gradino sopra, se e' ancora lontano */
  function gradino(sc0, tent, ora = Date.now(), meta = null) {
    const fin = meta ? sc0.passi.indexOf(meta.prova) : -1, sc = fin >= 0 ? { ...sc0, passi: sc0.passi.slice(0, fin + 1), da: Math.min(sc0.da, fin) } : sc0, mira = id => meta && meta.prova === id && meta.valore || traguardo(prova(id));
    let su = -1; const bene = id => { const L = di(tent, id); if (meta && meta.prova === id && meta.valore) return L.some(t => t.esito !== 'non' && minimo(t) >= meta.valore && ora - new Date(t.quando) < FRESCO * G); return L.length > 0 && (L[0].esito === 'bene' || L.some(t => t.esito === 'bene' && ora - new Date(t.quando) < FRESCO * G)); }; sc.passi.forEach((id, i) => { if (bene(id)) su = i; });
    const S = i => sc.passi[i], fine = { su: su < 0 ? null : S(su), n: su, tot: sc.passi.length, cima: su === sc.passi.length - 1, meta: fin >= 0 ? meta : null, assaggio: null };
    if (fine.cima) return Object.assign(fine, { lavoro: S(su), prossimo: null });
    if (su < 0) { const quasi = id => { const u = di(tent, id)[0], p = prova(id); return !u || u.esito !== 'non' && p.tipo !== 'giri' && minimo(u) >= mira(id) / 2; }; let i = sc.da; while (i > 0 && !quasi(S(i))) i--; return Object.assign(fine, { lavoro: S(i), prossimo: S(i) }); }
    const id = S(su + 1), u = di(tent, id)[0], p = prova(id), vicino = !u || (p.tipo === 'giri' ? u.esito !== 'non' : minimo(u) >= mira(id) / 2 && u.esito !== 'non');
    return Object.assign(fine, { prossimo: id }, vicino ? { lavoro: id } : { lavoro: S(su), assaggio: id });
  }
  const tondo = (p, v) => p.tipo === 'tempo' ? Math.max(5, Math.round(v / 5) * 5) : Math.max(1, Math.round(v));
  const dopo = (p, v) => tondo(p, v * .75);   /* le serie dopo la misura */
  function dosaggio(p, tent) { const u = di(tent, p.id)[0]; if (p.tipo === 'giri') return { ultima: null, dose: p.giri }; return u && u.valori.length && minimo(u) > 0 ? { ultima: minimo(u), dose: dopo(p, minimo(u)) } : { ultima: null, dose: null }; }
  /* quali angoli misurare oggi: prima i mai misurati, poi i piu' vecchi; a parita', quelli che servono agli obiettivi */
  function angoliOggi(tent, ora = Date.now(), n = 3, obiettivi = []) { const u = id => { const L = di(tent, id).filter(t => Number.isFinite(t.angolo)); return L.length ? (ora - new Date(L[0].quando)) / G : null; }, serve = new Set(MOB ? obiettivi.filter(o => o.si).flatMap(o => MOB.SERVE[o.id] || (o.misura ? [o.misura] : [])) : []), utile = id => MOB && MOB.CAMERA[id] && serve.has(MOB.CAMERA[id][0]) ? 1 : 0; return ANGOLI.map(([id, caldo], i) => ({ id, caldo: !!caldo, i, g: u(id) })).filter(x => x.g === null || x.g >= OGNI).sort((a, b) => (b.g === null) - (a.g === null) || (a.g === null ? a.i - b.i : Math.round((b.g - a.g) / 4) || utile(b.id) - utile(a.id) || a.i - b.i)).slice(0, n); }
  /* quale seduta: quella dopo l'ultima fatta; almeno un giorno di mezzo */
  function prossima(sedute, ora = Date.now()) {
    const F = [...sedute].filter(s => s.fine).sort((a, b) => a.inizio < b.inizio ? 1 : -1), u = F[0], g = t => { const d = new Date(t); d.setHours(12, 0, 0, 0); return +d; }, fa = u ? Math.round((g(ora) - g(u.inizio)) / G) : null;
    const lun = new Date(ora); lun.setHours(0, 0, 0, 0); lun.setDate(lun.getDate() - (lun.getDay() + 6) % 7); const sett = F.filter(s => +new Date(s.inizio) >= +lun).length;
    return { tipo: u ? SIGLE[(SIGLE.indexOf(u.tipo) + 1) % 3] : 'A', fa, riposo: fa !== null && fa < 2, sett, ultima: u || null };
  }
  /* blocchi di quattro settimane dalla prima seduta: tre in crescita, la quarta con una serie in meno */
  function blocco(sedute, ora = Date.now()) { const F = sedute.filter(s => s.fine).map(s => +new Date(s.inizio)); if (!F.length) return { n: 1, sett: 1, scarico: false }; const w = Math.floor((ora - Math.min(...F)) / (7 * G)); return { n: Math.floor(w / 4) + 1, sett: w % 4 + 1, scarico: w % 4 === 3 }; }
  function seduta(tipo, { tent = [], sedute = [], obiettivi = ORDINE.map(id => ({ id, si: true })), breve = false, senza = [], ora = Date.now() } = {}) {
    const Q = SEDUTE[tipo], spento = new Set(obiettivi.filter(o => !o.si).map(o => o.id)), primo = (obiettivi.find(o => o.si) || {}).id, nuovi = obiettivi.filter(o => o.si && o.tipo), piu = new Set(nuovi.filter(o => o.tipo === 'scala').map(o => o.scala)), volte = sedute.filter(s => s.fine && s.tipo === tipo).length, B = blocco(sedute, ora), out = [];
    const metti = (id, x) => { const p = prova(id); if (senza.some(q => q.test(p.serve || '')) || out.some(o => o.id === id && o.parte === x.parte)) return; out.push(Object.assign({ id, parte: x.parte, ob: x.ob || null }, x.extra)); };
    for (const q of Q.passi) {
      if (breve && !q.breve || q.ob && spento.has(q.ob)) continue; const x = q.alterna ? Object.assign({}, q, q.alterna[volte % q.alterna.length]) : q;
      let n = q.serie || 1; if (n > 1 && (breve || B.scarico)) n--;
      if (x.id) { const p = prova(x.id), d = dosaggio(p, tent), mis = x.misura || !x.dose; metti(x.id, { parte: q.parte, ob: q.ob, extra: { serie: n, misura: !!mis, dose: x.dose || d.dose, ultima: d.ultima } }); continue; }
      if (piu.has(x.scala) && !breve) n++; const mt = metaDi(obiettivi, x.scala), g = gradino(scala(x.scala), tent, ora, mt), p = prova(g.lavoro), d = dosaggio(p, tent), tr = mt && mt.prova === p.id && mt.valore || p.soglia, base = q.dosi && q.dosi[g.lavoro], fissa = base && Math.min(tr, d.ultima >= base ? d.ultima + 15 : base);   /* le tenute per il loto crescono di 15 secondi per volta */
      if (g.assaggio && !breve) { const a = prova(g.assaggio), da = dosaggio(a, tent); metti(g.assaggio, { parte: q.parte, ob: q.ob, extra: { serie: 1, misura: true, assaggio: true, dose: da.ultima, ultima: da.ultima, scala: x.scala } }); if (n > 2) n--; }
      metti(g.lavoro, { parte: q.parte, ob: q.ob, extra: { serie: n, misura: true, dose: fissa || d.dose, tetto: fissa || null, mira: tr !== p.soglia ? tr : null, ultima: d.ultima, scala: x.scala } });
    }
    /* obiettivi aggiunti. Esercizi: se la scala e' gia' in una seduta ha una serie in piu' la'; altrimenti entra in una seduta sua.
       Flessibilita' e mobilita': l'esercizio che la allena, in tutte le sedute, prima dello yoga */
    const infila = x => { const k = out.findIndex(o => o.parte === 'Yoga'); out.splice(k < 0 ? out.length : k, 0, x); };
    if (!breve) for (const o of nuovi) if (o.tipo === 'scala') { if (casa(o.scala, obiettivi) !== tipo) continue; const s = scala(o.scala), gia = out.find(y => s.passi.includes(y.id) && y.parte !== 'Riscaldamento' || y.id === s.passi[0] && y.misura); if (gia) { if (!gia.scala) gia.serie = Math.min(3, gia.serie + 1); gia.ob = gia.ob || o.id; continue; }
      const mt = metaDi(obiettivi, o.scala), g = gradino(s, tent, ora, mt), p = prova(g.lavoro), d = dosaggio(p, tent); infila({ id: p.id, parte: 'Obiettivo', ob: o.id, serie: p.tipo === 'giri' || p.tipo === 'respiri' ? 1 : 2, misura: true, dose: d.dose, tetto: null, mira: mt && mt.prova === p.id && mt.valore || null, ultima: d.ultima, scala: o.scala }); }
    for (const o of nuovi) if (o.tipo === 'misura' && MOB.DIR[o.misura].es) { const p = prova(MOB.DIR[o.misura].es), gia = out.find(y => y.id === p.id); if (gia) { gia.ob = gia.ob || o.id; if (!gia.misura && !gia.mob) { gia.dose += p.tipo === 'giri' ? 2 : 15; gia.mob = true; } continue; } infila({ id: p.id, parte: 'Mobilità', ob: o.id, serie: 1, misura: false, dose: p.tipo === 'giri' ? p.giri : 45, ultima: null, mob: true }); }
    /* le prove d'angolo della seduta: due freddi al massimo dopo il riscaldamento, il resto prima dello yoga */
    for (const a of angoliOggi(tent, ora, breve ? 1 : 3, obiettivi)) { const gia = out.findIndex(o => o.id === a.id); if (gia >= 0) out.splice(gia, 1); const p = prova(a.id), y = out.findIndex(o => o.parte === 'Yoga'), k = a.caldo ? y < 0 ? out.length : y : out.reduce((m, o, i) => o.parte === 'Riscaldamento' || o.parte === 'Angoli' && !o.caldo ? i + 1 : m, 0); out.splice(k, 0, { id: a.id, parte: 'Angoli', ob: null, serie: 1, misura: true, caldo: a.caldo, dose: null, ultima: null }); }
    /* il primo obiettivo entra anche nelle sedute che non sono sue, come richiamo, subito dopo il riscaldamento */
    const O = OBIETTIVI[primo]; if (O && O.richiamo && O.seduta !== tipo && !out.some(o => o.id === O.richiamo.id)) { const k = out.filter(o => o.parte === 'Riscaldamento').length; out.splice(k, 0, { id: O.richiamo.id, parte: 'Richiamo', ob: primo, serie: 1, misura: false, dose: O.richiamo.dose, ultima: null }); }
    out.forEach((o, i) => { o.n = i; }); return { tipo, nome: Q.nome, perche: Q.perche, breve, scarico: B.scarico, passi: out, minuti: Math.round(out.reduce((s, o) => s + durata(o), 0) / 60) };
  }
  /* in quale seduta sta una scala aggiunta: dove c'e' gia', altrimenti yoga e tai chi in C, le altre a turno A, C, B */
  function casa(n, obiettivi) { const s = scala(n); for (const k of SIGLE) if (SEDUTE[k].passi.flatMap(q => q.alterna || [q]).some(q => q.scala === n || s.passi.includes(q.id) && !q.dose)) return k; if (s.sez !== 'corpo') return 'C'; const orfane = obiettivi.filter(o => o.tipo === 'scala' && scala(o.scala).sez === 'corpo' && !SIGLE.some(k => SEDUTE[k].passi.flatMap(q => q.alterna || [q]).some(q => q.scala === o.scala || scala(o.scala).passi.includes(q.id)))).map(o => o.scala); return ['A', 'C', 'B'][Math.max(0, orfane.indexOf(n)) % 3]; }
  const recupero = o => { const p = prova(o.id); return o.parte === 'Riscaldamento' || o.parte === 'Yoga' || o.parte === 'Richiamo' || o.parte === 'Mobilità' || o.parte === 'Angoli' ? 0 : p.rischio || p.tipo === 'rip' ? 75 : 45; };
  /* secondi: lavoro, recupero, e 35 s per guardare l'omino e mettersi a posto */
  function durata(o) { const p = prova(o.id); if (p.misura && o.misura) return (p.lati ? 2 : 1) * 25 + 35; const d = o.dose || traguardo(p), una = p.tipo === 'tempo' ? d : p.tipo === 'respiri' ? 60 : p.tipo === 'rip' ? d * 4 : d * ({ 'yo-saluto': 45, 'spaccata-affondo': 14, 'spaccata-isometrie': 14, 'acrobazie-animal-flow': 20, 'anche-90-90': 12, 'verticale-wall-walk': 18 }[o.id] || 7); return o.serie * una * (p.lati ? 2 : 1) + (o.serie - 1) * recupero(o) + 35; }
  /* percorso di un obiettivo: per ogni scala i gradini, e quello dove sei */
  function percorso(o, tent, ora, obiettivi) { return scaleDi(o).map(n => { const s = scala(n), mt = o.mete && o.mete[n] || (obiettivi ? metaDi(obiettivi, n) : null), g = gradino(s, tent, ora, mt); return Object.assign({ nome: n, passi: s.passi.map((id, i) => { const u = di(tent, id)[0]; return { id, fatto: i <= g.n, dopo: i >= g.tot, arrivo: i === g.tot - 1, serve: mt && mt.prova === id && mt.valore || traguardo(prova(id)), qui: id === g.lavoro && !g.cima || id === g.assaggio, ultimo: u || null }; }) }, g); }); }
  /* quanta strada: gradini riusciti piu' la parte di quello in corso */
  function avanti(sc, tent, ora, meta) { const g = gradino(sc, tent, ora, meta); if (g.cima) return 1; const p = g.prossimo && prova(g.prossimo), u = p && di(tent, p.id)[0]; return (g.n + 1 + (u && u.esito !== 'bene' ? Math.min(.9, p.tipo === 'giri' ? { cosi: .5, non: .1 }[u.esito] : minimo(u) / (meta && meta.prova === p.id && meta.valore || traguardo(p))) : 0)) / g.tot; }
  return { angoliOggi, gradino, dosaggio, dopo, prossima, blocco, seduta, recupero, durata, percorso, avanti, normalizza, metaDi, scaleDi, casa, scala, prova, traguardo };
}
const API = { ANGOLI, SEDUTE, OBIETTIVI, ORDINE, SIGLE, crea }; if (typeof module !== 'undefined') module.exports = API; else radice.Programma = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
