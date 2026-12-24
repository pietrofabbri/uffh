// I muscoli dentro l'omino: il modello anatomico di corpo-umano/ mosso dallo scheletro degli esercizi.
// 1) vesti(): per ogni segmento dell'atlante, la matrice che lo porta sull'osso corrispondente dell'omino
// 2) LAVORO: quali gruppi lavorano in ogni prova, a mano, indicativo (0..1). Non e' una misura.
// 3) l'allungamento invece e' calcolato: lunghezza del muscolo nella posa rispetto a quella in piedi.
var MUSCOLI = (() => {
  const mir = v => [v[0], v[1], -v[2]];
  // matrice 3x4 che porta il punto r in c, la terna R nella terna C e scala di s
  const mat = (r, R, c, C, s) => { const m = []; for (let i = 0; i < 3; i++) { const a = [0, 1, 2].map(j => s * (C[0][i] * R[0][j] + C[1][i] * R[1][j] + C[2][i] * R[2][j])); m.push(...a, c[i] - a[0] * r[0] - a[1] * r[1] - a[2] * r[2]); } return m; };
  const terna = (u, f) => { u = V.norm(u); f = V.perp(f, u); return [u, f, V.cross(u, f)]; };
  const inv = M => { const R = [M[0], M[4], M[8], 0, M[1], M[5], M[9], 0, M[2], M[6], M[10], 0], t = [M[3], M[7], M[11]]; for (let i = 0; i < 3; i++) R[i * 4 + 3] = -(R[i * 4] * t[0] + R[i * 4 + 1] * t[1] + R[i * 4 + 2] * t[2]); return R; }; // solo rotazioni pure
  const mix = L => { const r = new Array(12).fill(0); let t = 0; for (const [M, w] of L) { t += w; for (let i = 0; i < 12; i++) r[i] += M[i] * w; } return r.map(x => x / t); };
  function prepara(A, RIG) {
    const G = A.G, per = RIG.per, gira = RIG.gira, punto = RIG.punto, L = (a, b) => V.len(V.sub(G[a], G[b])), avanti = [1, 0, 0];
    const T0 = { fem: terna(V.sub(G.gin, G.anca), avanti), tib: terna(V.sub(G.cav, G.gin), [G.f2a[0] - G.cav[0], 0, G.f2a[2] - G.cav[2]]), pie: terna([G.f2a[0] - G.cav[0], 0, G.f2a[2] - G.cav[2]], [0, 1, 0]), ome: terna(V.sub(G.gom, G.spalla), avanti), uln: terna(V.sub(G.pol, G.gom), avanti), man: terna(G.manoL, G.manoP), cla: terna(V.sub(G.ac, G.sc), [0, 1, 0]), cra: [[0, 1, 0], [1, 0, 0], [0, 0, -1]] };
    const S = { fem: CORPO.coscia / L('anca', 'gin'), tib: CORPO.stinco / L('gin', 'cav'), ome: CORPO.braccio / L('spalla', 'gom'), uln: CORPO.avamb / L('gom', 'pol') };
    const ky = .49 / (G.spalla[1] - G.anca[1]), quota = y => (y - G.anca[1]) * ky - .03, frazione = y => Math.max(0, Math.min(1, (y - G.anca[1]) / (G.spalla[1] - G.anca[1])));
    // torace e bacino: coordinate dell'atlante -> coordinate lungo la colonna dell'omino
    const tronco = (col, y) => { const f = frazione(y), u = Math.max(0, Math.min(1.02, quota(y) / CORPO.schiena)), kz = CORPO.anca / -G.anca[2] * (1 - f) + CORPO.spalla / -G.spalla[2] * f, dx = .005 + .047 * f, q = col.quadro(u), c = col.punto(u), m = [], y0 = G.anca[1] - (.03 + u * CORPO.schiena) / ky * -1;
      for (let i = 0; i < 3; i++) m.push(q.av[i], q.su[i] * ky, q.d[i] * kz, c[i] + q.av[i] * dx - q.su[i] * ky * y0); return m; };
    const VERT = ['L5', 'L4', 'L3', 'L2', 'L1', 'T12', 'T11', 'T10', 'T9', 'T8', 'T7', 'T6', 'T5', 'T4', 'T3', 'T2', 'T1'], COLLO = ['C7', 'C6', 'C5', 'C4', 'C3', 'C2', 'C1', 'cra'];
    return function vesti(sk, p, l, respiro) {
      const R = l === 'R', w = R ? mir : v => v, g0 = sk['g' + l], b0 = sk['b' + l], g = {}, b = {};
      for (const k of ['anca', 'gin', 'cav', 'a', 'c', 'a2', 'fronte', 't', 'n']) g[k] = w(g0[k]); for (const k of ['spa', 'gom', 'pol', 'a', 'c', 'a2', 'c2', 'd', 'n']) b[k] = w(b0[k]);
      const col = { punto: t => w(sk.col.punto(t)), quadro: t => { const q = sk.col.quadro(t); return R ? { av: mir(q.av), su: mir(q.su), d: V.mul(mir(q.d), -1) } : q; } };
      const mano = p['m' + l] || 0, dita = g0.dita || 0, r = RIG.posa({ ginFle: g0.ginocchio, respiro: .5 + .5 * (respiro || 0), ditapEst: dita, allEst: dita, ditFle: mano > 0 ? 22 - 25 * mano : 22 - 62 * mano, polliceOpp: mano > 0 ? 14 - 14 * mano : 14 - 30 * mano, polliceFle: mano < 0 ? -30 * mano : 0 }, 'L'), M = {};
      M.bac = tronco(col, G.anca[1]); const col0 = tronco(col, G.L5[1]); void col0;
      for (const v of VERT) M[v] = tronco(col, G[v][1]);
      // collo: dall'orientamento del torace a quello della testa, una vertebra alla volta
      const base = M.T1, k = ky * 1.04, testa = mat([0, 0, 0], T0.cra, [0, 0, 0], terna(w(p.head), w(p.face)), k); let prima = 'T1';
      COLLO.forEach((c, i) => { const f = (i + 1) / COLLO.length, X = mix([[base, 1 - f], [testa, f]]), q = punto(M[prima], G[c]); // i fattori di scala restano: collo e testa quasi uguali
        for (let a = 0; a < 3; a++) X[a * 4 + 3] = q[a] - (X[a * 4] * G[c][0] + X[a * 4 + 1] * G[c][1] + X[a * 4 + 2] * G[c][2]); M[c] = X; prima = c; });
      for (let i = 1; i <= 12; i++) M['cos' + i] = per(M['T' + i], per(inv(r['T' + i]), r['cos' + i]));
      M.ste = per(mix(['T10', 'T8', 'T6', 'T4', 'T2'].map(v => [M[v], 1])), r.ste); M.dia = per(mix([[M.T9, 1], [M.T10, 1], [M.T11, 1]]), r.dia);
      for (let i = 1; i <= 3; i++) M['al' + i + 'b'] = mix([[M.ste, 1 - i * .25], [M.bac, i * .25]]);
      M.ioi = mix([[M.C3, 1], [M.C4, 1], [M.cra, .6]]); M.lar = mix([[M.C5, 1], [M.C6, 1]]); M.mnd = M.cra; M.occ = M.cra;
      // scapola: gira col braccio (circa un terzo dell'elevazione) e il suo glenoide sta dov'e' la spalla dell'omino
      const el = b0.spalla, tq = col.quadro(.92), av = V.dot(b.a, tq.av), su = 55 * Math.max(0, Math.min(1, (el - 30) / 150)), pro = (av > 0 ? 14 : 18) * av;
      M.sca = per(M.T4, per(gira([0, 0, 0], [0, 1, 0], -pro), gira([0, 0, 0], G.scaN, su))); { const q = punto(M.sca, G.spalla); for (let i = 0; i < 3; i++) M.sca[i * 4 + 3] += b.spa[i] - q[i]; }
      const sc = punto(M.ste, G.sc), ac = punto(M.sca, G.ac), dc = V.sub(ac, sc); M.cla = mat(G.sc, T0.cla, sc, terna(dc, tq.su), V.len(dc) / L('ac', 'sc'));
      M.ome = mat(G.spalla, T0.ome, b.spa, terna(b.a, b.c), S.ome); M.uln = mat(G.gom, T0.uln, b.gom, terna(b.a2, b.c2), S.uln);
      const asse = V.norm(V.sub(G.ulnT, G.radT)), nl = [0, 1, 2].map(j => M.uln[j] * b.n[0] + M.uln[4 + j] * b.n[1] + M.uln[8 + j] * b.n[2]), n0 = V.norm(V.perp(G.manoP, asse)), n1 = V.norm(V.perp(nl, asse)); let fi = Math.atan2(V.dot(V.cross(n0, n1), asse), V.dot(n0, n1)) * 180 / Math.PI; if (fi < -60) fi += 360;
      M.rad = per(M.uln, gira(G.radT, asse, fi)); M.man = mat(G.pol, T0.man, b.pol, terna(b.d, b.n), S.uln);
      const im = inv(r.man); for (const s of A.seg) if (/^(d\d[abc]|mc1|po[12])$/.test(s)) M[s] = per(M.man, per(im, r[s]));
      M.fem = mat(G.anca, T0.fem, g.anca, terna(g.a, g.c), S.fem); M.rot = per(M.fem, per(inv(r.fem), r.rot)); M.tib = mat(G.gin, T0.tib, g.gin, terna(g.a2, g.fronte), S.tib);
      M.pie = mat(G.cav, T0.pie, g.cav, terna(g.t, g.n), 1.03); M.tal = mix([[M.tib, 1], [M.pie, 1]]); const ip = inv(r.pie); for (const s of A.seg) if (/^(f\d[ab]|al[12])$/.test(s)) M[s] = per(M.pie, per(ip, r[s]));
      return M;
    };
  }

  // gruppo -> muscoli (inizio del nome italiano)
  const G = {
    addome: ["Retto dell'addome", 'Trasverso dell', 'Piramidale'], obliqui: ['Obliquo esterno', 'Obliquo interno'], glutei: ['Grande gluteo'], medio: ['Medio gluteo', 'Piccolo gluteo', 'Tensore della fascia'], quadricipiti: ['Vasto', 'Retto del femore'], ischio: ['Bicipite femorale', 'Semitendinoso', 'Semimembranoso'], adduttori: ['Adduttore lungo', 'Adduttore breve', 'Grande adduttore', 'Adduttore minimo', 'Gracile', 'Pettineo'],
    ileopsoas: ['Grande psoas', 'Iliaco'], polpacci: ['Gastrocnemio', 'Soleo'], piede: ['Tibiale posteriore', 'Peroneo', 'Flessore lungo dell', 'Flessore lungo delle dita'], tibiale: ['Tibiale anteriore', 'Estensore lungo delle dita del piede'], petto: ['Grande pettorale'], tricipiti: ['Tricipite', 'Anconeo'], bicipiti: ['Bicipite brachiale', 'Brachiale', 'Brachioradiale'], deltoidi: ['Deltoide, parte clavicolare', 'Deltoide, parte acromiale'], deltpost: ['Deltoide, parte spinale'],
    dentato: ['Dentato anteriore', 'Piccolo pettorale'], cuffia: ['Sovraspinato', 'Sottospinato', 'Piccolo rotondo', 'Sottoscapolare'], dorsali: ['Gran dorsale', 'Grande rotondo'], romboidi: ['Grande romboide', 'Piccolo romboide', 'Trapezio, fibre trasverse', 'Trapezio, fibre ascendenti'], trapezio: ['Trapezio, fibre discendenti', 'Elevatore della scapola'], erettori: ['Lunghissimo', 'Ileocostale', 'Spinale', 'Multifido', 'Semispinale'], lombi: ['Quadrato dei lombi'], collo: ['Splenio', 'Trapezio, fibre discendenti'], gola: ['Sternocleidomastoideo', 'Lungo del collo', 'Lungo della testa'],
    avambracci: ['Flessore radiale del carpo', 'Flessore ulnare del carpo', 'Flessore superficiale', 'Flessore profondo', 'Palmare lungo'], rotatori: ['Piriforme', 'Gemello superiore', 'Gemello inferiore', 'Otturatore', 'Quadrato del femore', 'Sartorio'], respiro: ['Diaframma', 'Intercostali esterni'] };
  // D e S = destra e sinistra della versione base (l'app la specchia quando si cambia lato)
  const plank = 'addome:.8 obliqui:.55 dentato:.6 glutei:.45 quadricipiti:.4 deltoidi:.4 ileopsoas:.35', spinta = 'petto:.9 tricipiti:.9 deltoidi:.75 dentato:.65 addome:.45 glutei:.25 quadricipiti:.25', alto = 'deltoidi:1 tricipiti:.8 dentato:.8 trapezio:.6 romboidi:.45 cuffia:.5 avambracci:.5 addome:.5 obliqui:.4 glutei:.35', inpiedi = 'polpacci:.3 erettori:.15 glutei:.15 piede:.25 quadricipiti:.15';
  const LAVORO = {
    'plank-avambracci': plank, 'plank-ginocchia-avambracci': 'addome:.6 obliqui:.4 dentato:.5 glutei:.3 deltoidi:.35', 'plank-sollevamento-gamba': plank + ' erettori:.3 ischio:.3 glutei:.6 tricipiti:.35', 'pushup-standard': spinta, 'pushup-ginocchia': 'petto:.7 tricipiti:.7 deltoidi:.55 dentato:.5 addome:.3', 'pike-pushup': alto + ' petto:.3 quadricipiti:.2', 'pike-pushup-rialzato': alto + ' petto:.3',
    'superman-wty': 'erettori:.8 romboidi:.85 deltpost:.7 glutei:.5 ischio:.35 cuffia:.5 collo:.4', 'rematore-fascia': 'dorsali:.9 romboidi:.8 deltpost:.7 bicipiti:.65 avambracci:.45 erettori:.3', 'rematore-un-braccio-fascia': 'dorsaliD:.9 romboidiD:.8 deltpostD:.7 bicipitiD:.65 avambracciD:.45 obliqui:.35 erettori:.3',
    'hollow-body-hold': 'addome:1 obliqui:.55 ileopsoas:.75 quadricipiti:.45 gola:.35 dentato:.3', 'l-sit-tuck-hold': 'addome:.85 ileopsoas:.8 tricipiti:.7 dorsali:.55 petto:.4 dentato:.5 avambracci:.45 romboidi:.4', 'plank-laterale-avambraccio': 'obliquiD:.95 lombiD:.7 medioD:.75 deltoidiD:.55 dentatoD:.5 addome:.4 cuffiaD:.45 glutei:.3', 'plank-laterale-ginocchio-avambraccio': 'obliquiD:.75 lombiD:.55 medioD:.6 deltoidiD:.5 dentatoD:.4 addome:.3',
    'ponte-spalle': 'glutei:.95 ischio:.6 erettori:.4 quadricipiti:.25', 'squat-bulgaro': 'quadricipiti:.9 glutei:.85 adduttori:.45 ischio:.35 medio:.5 polpacci:.3 erettori:.25', 'squat-assistito': 'quadricipiti:.75 glutei:.65 adduttori:.4 erettori:.3 polpacci:.3', 'pistol-squat-assistito': 'quadricipiti:.95 glutei:.85 adduttori:.4 medio:.5 polpacci:.4 ileopsoas:.4 erettori:.25', 'pistol-squat-parziale': 'quadricipiti:.95 glutei:.85 adduttori:.4 medio:.5 polpacci:.4 ileopsoas:.4 erettori:.25',
    'anche-90-90': 'rotatori:.55 medio:.45 ileopsoas:.4 adduttori:.3 erettori:.25', 'loto-half-attivo': 'rotatori:.6 ileopsoas:.45 erettori:.25', 'loto-assistito': 'rotatori:.35 erettori:.25', 'loto-completo': 'rotatori:.55 ileopsoas:.35 erettori:.25', 'spaccata-affondo': 'quadricipiti:.4 glutei:.35 adduttori:.3 erettori:.2', 'spaccata-isometrie': 'adduttori:.7 ischio:.6 glutei:.6 quadricipiti:.55 ileopsoas:.5', 'spaccata-assistita': 'tricipiti:.35 deltoidi:.3 adduttori:.35 ischio:.35',
    'verticale-wall-walk': alto, 'verticale-al-muro': alto, 'verticale-shoulder-taps': alto + ' obliqui:.6', 'acrobazie-animal-flow': 'quadricipiti:.6 deltoidi:.6 tricipiti:.5 dentato:.55 addome:.6 obliqui:.45 glutei:.4', 'planche-lean': 'deltoidi:1 petto:.65 bicipiti:.6 dentato:.85 addome:.75 tricipiti:.5 avambracci:.55 glutei:.45', 'plank-laterale-ginocchio-al-petto': 'obliquiD:1 lombiD:.7 medioD:.85 deltoidiD:.55 dentatoD:.5 ileopsoasS:.6 addome:.5', 'plank-laterale-abduzione-gamba': 'obliquiD:1 lombiD:.7 medio:.9 deltoidiD:.55 dentatoD:.5 addome:.4',
    'ponte-completo': 'glutei:.8 erettori:.8 ischio:.45 quadricipiti:.6 deltoidi:.6 tricipiti:.7 trapezio:.5 romboidi:.4 avambracci:.4', 'plank-updown': plank + ' tricipiti:.7 petto:.5', 'plank-ginocchio-al-petto': plank + ' ileopsoas:.7 tricipiti:.4', 'crow-pose-completo': 'deltoidi:.8 tricipiti:.75 dentato:.85 avambracci:.7 petto:.5 addome:.7 ileopsoas:.6 adduttori:.55', 'crane-pose': 'deltoidi:.95 tricipiti:.9 dentato:.95 avambracci:.75 petto:.5 addome:.85 ileopsoas:.8 adduttori:.6', 'acrobazie-cartwheel-prep': 'deltoidi:.7 tricipiti:.6 dentato:.6 obliqui:.5 glutei:.5 quadricipiti:.5 ischio:.35' };
  Object.assign(LAVORO, { 'compressione-piedi-leggeri': 'addome:.7 ileopsoas:.7 tricipiti:.4 deltoidi:.35', 'tc-mono-aperti': 'medio:.6 glutei:.35 quadricipiti:.35 polpacci:.55 piede:.6 erettori:.2', 'tc-mono-chiusi': 'medio:.65 glutei:.35 quadricipiti:.35 polpacci:.6 piede:.7 erettori:.2', 'tc-zhan-zhuang': 'quadricipiti:.45 glutei:.3 polpacci:.3 deltoidi:.4 cuffia:.35 erettori:.2 respiro:.6', 'tc-camminata': 'quadricipiti:.5 medio:.5 glutei:.4 polpacci:.4 adduttori:.3 piede:.4 erettori:.2', 'tc-cielo': 'deltoidi:.45 trapezio:.4 dentato:.4 cuffia:.35 polpacci:.3 erettori:.2 respiro:.6',
    'yo-respiro': 'respiro:.9', 'yo-onda': 'erettori:.35 addome:.35 dentato:.35 glutei:.2 respiro:.5', 'yo-saluto': 'deltoidi:.5 tricipiti:.45 dentato:.5 petto:.35 quadricipiti:.35 erettori:.35 addome:.35', 'yo-guerriero': 'quadricipiti:.6 glutei:.45 medio:.45 adduttori:.4 deltoidi:.45 erettori:.25 polpacci:.3', 'yo-pinza': 'ileopsoas:.3 quadricipiti:.25 tibiale:.25' });
  let velo = false, A = null, RIG, D, vesti, chi = {}, gruppo, promessa, attive = [];
  const carica = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.append(s); });
  function prendi(rend, scena, sole) { // scarica il modello anatomico (4,7 MB)
    return promessa ||= (async () => {
      await Promise.all([['atlante-dati.js', 'ATLANTE'], ['rig.js', 'RIG'], ['disegno.js', 'DISEGNO']].map(([f, n]) => window[n] || carica((window.ATLANTE_QUI || 'atlante/') + f))); A = window.ATLANTE; RIG = window.RIG.crea(A); vesti = prepara(A, RIG);
      const su = risolvi({ pel: [0, .969, 0], tor: [0, 1, 0], cur: 0, hip: [0, 0, 1], sho: [0, 0, 1], head: [0, 1, 0], face: [1, 0, 0], hR: { d: [.06, -1, .14], l: .985 }, hL: { d: [.06, -1, -.14], l: .985 }, fR: [0, .08, .1], fL: [0, .08, -.1], eR: [-1, 0, .3], eL: [-1, 0, -.3], kR: [1, 0, .08], kL: [1, 0, -.08], dR: [.1, -1, 0], dL: [.1, -1, 0], tR: [1, 0, .12], tL: [1, 0, -.12] });
      RIG.riferimento(RIG.matrici(vesti(scheletro(su), su, 'L', 0), new Float64Array(A.seg.length * 12)));
      gruppo = new THREE.Group(); scena.add(gruppo); D = window.DISEGNO.crea(null, A, RIG, { rend, scena: gruppo, sole }); D.tav = D.LATI.slice(0, 2).map(L => ({ rapporto: new Float32Array(RIG.N).fill(1), tab: L.tab.image.data })); D.F = [0, 1].map(() => new Float64Array(A.seg.length * 12));
      D.LATI.forEach(L => { const d = L.ossaStato.image.data; for (let i = 0; i < 256; i++) d[i * 4 + 2] = 2; L.ossaStato.needsUpdate = true; }); D.comuni.stile.value.w = 1;
    })();
  }
  function esercizio(id, sinistra) { chi = {}; const t = LAVORO[id] || inpiedi; for (const x of t.split(' ')) { let [g, v] = x.split(':'), l = ''; if (/[DS]$/.test(g) && !G[g]) { l = g.slice(-1); g = g.slice(0, -1); if (sinistra) l = l === 'D' ? 'S' : 'D'; } (chi[g] ||= [0, 0]); if (l !== 'D') chi[g][0] = Math.max(chi[g][0], +v); if (l !== 'S') chi[g][1] = Math.max(chi[g][1], +v); } attive = null; }
  // muscoli sempre nascosti sotto altri: non disegnarli alleggerisce
  const coperto = m => m.strato >= 3 && m.gruppo !== 'tronco';
  function disegna(sk, p, respiro) {
    if (!D) return; if (!attive) { attive = [new Float32Array(RIG.N), new Float32Array(RIG.N)]; A.muscoli.forEach((m, i) => { for (const g in chi) if (G[g].some(n => m.nome.startsWith(n))) for (const l of [0, 1]) attive[l][i] = Math.max(attive[l][i], chi[g][l]); }); }
    ['L', 'R'].forEach((l, i) => { const M = vesti(sk, p, l, respiro), L = D.LATI[i], F = RIG.matrici(M, D.F[i]); L.ossa.image.data.set(F); L.ossa.needsUpdate = true; RIG.muscoli(F, null, D.tav[i]); L.tab.needsUpdate = true; D.metteOcchio(i, M, l);
      const d = L.stato.image.data, r = D.tav[i].rapporto; for (let m = 0; m < RIG.N; m++) { const a = attive[i][m]; d[m * 4] = a; d[m * 4 + 1] = a > .3 || RIG.L0[m] < .04 ? 0 : Math.max(0, Math.min(1, (r[m] - 1.07) / .28)); d[m * 4 + 2] = !A.muscoli[m].lato && i || coperto(A.muscoli[m]) ? 0 : velo ? 1 : 2; d[m * 4 + 3] = 0; } L.stato.needsUpdate = true; }); }
  function elenco() { // per la scheda: chi lavora di piu' e chi e' piu' allungato adesso
    if (!D || !attive) return null; const al = {}; A.muscoli.forEach((m, i) => { const r = Math.max(D.tav[0].rapporto[i], D.tav[1].rapporto[i]); if (RIG.L0[i] > .09 && !/^(mano|avambraccio|piede|viso|occhio|gola|respiro)$/.test(m.gruppo) && r > 1.12 && Math.max(attive[0][i], attive[1][i]) <= .3) { const n = m.nome.split(',')[0]; al[n] = Math.max(al[n] || 0, r); } });
    return { lavora: Object.entries(chi).sort((a, b) => Math.max(...b[1]) - Math.max(...a[1])).map(([g, v]) => [g, Math.max(...v)]), allunga: Object.entries(al).sort((a, b) => b[1] - a[1]).slice(0, 5) }; }
  const NOMI = { addome: 'addominali', obliqui: 'obliqui', glutei: 'grande gluteo', medio: 'medio gluteo', quadricipiti: 'quadricipiti', ischio: 'retro della coscia', adduttori: 'adduttori', ileopsoas: "flessori dell'anca", polpacci: 'polpacci', piede: 'muscoli del piede', tibiale: 'tibiale anteriore', petto: 'pettorali', tricipiti: 'tricipiti', bicipiti: 'bicipiti', deltoidi: 'deltoidi', deltpost: 'deltoide posteriore', dentato: 'dentato anteriore', cuffia: 'cuffia dei rotatori', dorsali: 'dorsali', romboidi: 'romboidi e trapezio medio', trapezio: 'trapezio alto', erettori: 'erettori della schiena', lombi: 'quadrato dei lombi', collo: 'collo', gola: 'flessori del collo', avambracci: 'avambracci', rotatori: "rotatori dell'anca", respiro: 'diaframma' };
  return { trasparenti: si => { velo = si; }, prendi, esercizio, disegna, elenco, NOMI, LAVORO, G, prepara, mostra: si => { if (gruppo) gruppo.visible = si; }, pronto: () => !!D };
})();
if (typeof module !== 'undefined') module.exports = MUSCOLI;
