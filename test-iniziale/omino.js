// L'omino: scheletro, cinematica inversa e disegno in three.js.
//
// Assi: +x = avanti, +y = alto, +z = destra dell'omino. Misure in metri.
// Una posa dice DOVE stanno bacino, mani e piedi; gomiti e ginocchia li
// calcola la cinematica inversa. Cosi' mani e piedi appoggiati restano
// fermi durante il movimento e le ossa non cambiano mai lunghezza.
var CORPO = { coscia: .44, stinco: .42, braccio: .29, avamb: .26, anca: .1, spalla: .18, schiena: .5 };

var V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: a => Math.hypot(a[0], a[1], a[2]),
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
// Direzione che gira da a verso b; se sono opposte passa per l'alto.
V.gira = (a, b, t) => {
  let m = V.lerp(a, b, t);
  if (V.len(m) < .15) m = V.add(m, [0, .3, 0]);
  return V.norm(m);
};

// Due ossa (l1, l2) da "a" fino a "c", con l'articolazione verso "polo".
function dueOssa(a, c, l1, l2, polo) {
  let d = V.sub(c, a), L = V.len(d);
  const max = l1 + l2 - .0005, min = Math.abs(l1 - l2) + .02;
  const dir = V.norm(d), manca = Math.max(0, L - max);
  L = Math.min(max, Math.max(min, L));
  let p = V.sub(polo, V.mul(dir, V.dot(polo, dir)));
  if (V.len(p) < .001) p = V.sub([.01, 1, 0], V.mul(dir, V.dot([.01, 1, 0], dir)));
  p = V.norm(p);
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return { mezzo: V.add(a, V.add(V.mul(dir, x), V.mul(p, h))), fine: V.add(a, V.mul(dir, L)), manca };
}

// Completa una posa: gli arti scritti come {d: direzione, l: 0..1} diventano
// punti assoluti, poi si calcolano tutte le articolazioni.
function radici(p) {
  const S = V.add(p.pel, V.mul(p.tor, CORPO.schiena - .04)), B = V.sub(p.pel, V.mul(p.tor, .03));
  return {
    S, B,
    sR: V.add(S, V.mul(p.sho, CORPO.spalla)), sL: V.sub(S, V.mul(p.sho, CORPO.spalla)),
    aR: V.add(B, V.mul(p.hip, CORPO.anca)), aL: V.sub(B, V.mul(p.hip, CORPO.anca)),
  };
}
function risolvi(p) {
  p = Object.assign({}, p);
  for (const k of ['tor', 'hip', 'sho', 'head', 'face', 'eR', 'eL', 'kR', 'kL', 'dR', 'dL', 'tR', 'tL']) p[k] = V.norm(p[k]);
  const r = radici(p);
  for (const [k, da, tot] of [['hR', r.sR, .55], ['hL', r.sL, .55], ['fR', r.aR, .86], ['fL', r.aL, .86]])
    if (!Array.isArray(p[k])) p[k] = V.add(da, V.mul(V.norm(p[k].d), p[k].l * tot));
  return p;
}
function scheletro(p) {
  const r = radici(p), C = CORPO;
  // Se il ginocchio o il gomito finirebbero sotto il pavimento, il polo
  // gira verso l'alto quel tanto che basta (ricerca binaria: niente scatti).
  const due = (a, c, l1, l2, polo) => {
    let o = dueOssa(a, c, l1, l2, polo); if (o.mezzo[1] >= .045) return o;
    let da = 0, al = 1, dir = V.norm(V.sub(c, a)), su = V.norm(V.sub([0, 1, 0], V.mul(dir, dir[1]))), po = V.norm(V.sub(polo, V.mul(dir, V.dot(polo, dir))));
    for (let i = 0; i < 12; i++) { const m = (da + al) / 2; o = dueOssa(a, c, l1, l2, V.lerp(po, su, m)); if (o.mezzo[1] < .045) da = m; else al = m; }
    return dueOssa(a, c, l1, l2, V.lerp(po, su, al));
  };
  const gR = due(r.aR, p.fR, C.coscia, C.stinco, p.kR), gL = due(r.aL, p.fL, C.coscia, C.stinco, p.kL);
  const bR = due(r.sR, p.hR, C.braccio, C.avamb, p.eR), bL = due(r.sL, p.hL, C.braccio, C.avamb, p.eL);
  const N = V.add(p.pel, V.mul(p.tor, C.schiena));
  return Object.assign(r, {
    N, testa: V.add(N, V.mul(p.head, .185)),
    ginR: gR.mezzo, cavR: gR.fine, ginL: gL.mezzo, cavL: gL.fine,
    gomR: bR.mezzo, polR: bR.fine, gomL: bL.mezzo, polL: bL.fine,
    manca: { fR: gR.manca, fL: gL.manca, hR: bR.manca, hL: bL.manca },
  });
}
const PUNTI = ['pel', 'hR', 'hL', 'fR', 'fL'], DIREZIONI = ['tor', 'hip', 'sho', 'head', 'face', 'eR', 'eL', 'kR', 'kL', 'dR', 'dL', 'tR', 'tL'];
function mescola(a, b, t, alza) {
  const o = { cur: a.cur + (b.cur - a.cur) * t };
  for (const k of PUNTI) o[k] = V.lerp(a[k], b[k], t);
  for (const k of DIREZIONI) o[k] = V.gira(a[k], b[k], t);
  if (alza) for (const k of alza) o[k] = V.add(o[k], [0, Math.sin(Math.PI * t) * .09, 0]);
  return o;
}
// Destra <-> sinistra.
function specchia(p) {
  const m = v => [v[0], v[1], -v[2]], o = { cur: p.cur };
  o.pel = m(p.pel);
  for (const k of ['tor', 'head', 'face']) o[k] = m(p[k]);
  for (const k of ['hip', 'sho']) o[k] = V.mul(m(p[k]), -1);
  for (const c of ['h', 'f', 'e', 'k', 'd', 't']) { o[c + 'R'] = m(p[c + 'L']); o[c + 'L'] = m(p[c + 'R']); }
  return o;
}

if (typeof module !== 'undefined') module.exports = { V, CORPO, risolvi, scheletro, mescola, specchia, dueOssa };

// ---------------------------------------------------------------- disegno
function creaScena(canvas) {
  const T = THREE, ren = new T.WebGLRenderer({ canvas, antialias: true });
  ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
  const sc = new T.Scene(), SFONDO = 0xffc93c;
  sc.background = new T.Color(SFONDO); sc.fog = new T.Fog(SFONDO, 6, 13);
  const cam = new T.PerspectiveCamera(32, 1, .1, 40);
  sc.add(new T.HemisphereLight(0xffffff, 0xd99a2b, 1.9));
  const sole = new T.DirectionalLight(0xffffff, 2.3); sole.position.set(1.6, 4.2, 2.6);
  sole.castShadow = true; sole.shadow.mapSize.set(1024, 1024); sole.shadow.radius = 5; sole.shadow.bias = -.0006; sole.shadow.normalBias = .02;
  Object.assign(sole.shadow.camera, { left: -2, right: 2, top: 2.4, bottom: -2, near: .5, far: 9 });
  sc.add(sole, sole.target);
  const mat = (c, r) => new T.MeshStandardMaterial({ color: c, roughness: r || .75 });
  const M = { pelle: mat(0xb8704a), maglia: mat(0xfbf7ee, .9), pant: mat(0x2541a8, .85), scarpe: mat(0xe5402a, .6), capelli: mat(0x2a1a14, .9), scuro: mat(0x17203a), legno: mat(0x9a5b2c), muro: mat(0xf6e3b0, 1), tappeto: mat(0xe5402a, .95), fascia: mat(0x0f7a6c, .5) };
  const pav = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshStandardMaterial({ color: 0xf9bb27, roughness: 1 }));
  pav.rotation.x = -Math.PI / 2; pav.receiveShadow = true; sc.add(pav);
  // righe a passo 0,5 m: servono nella camminata, dove l'inquadratura segue
  const righe = new T.Group();
  for (let i = -12; i <= 12; i++) { const r = new T.Mesh(new T.BoxGeometry(.012, .002, 2.2), mat(0xd9971a, 1)); r.position.set(i * .5, .001, 0); righe.add(r); }
  sc.add(righe);
  const M3 = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  const omino = new T.Group(); sc.add(omino);

  // Osso affusolato con le estremita' tonde, lungo +y.
  function osso(L, r0, r1, m, rigonfia) {
    const pts = [], n = 8;
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI / 2; pts.push(new T.Vector2(Math.cos(a) * r0, Math.sin(a) * r0)); }
    for (let i = 1; i < 10; i++) { const t = i / 10; pts.push(new T.Vector2(r0 + (r1 - r0) * t + (rigonfia || 0) * Math.sin(Math.PI * Math.pow(t, .7)), L * t)); }
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; pts.push(new T.Vector2(Math.max(.0001, Math.cos(a) * r1), L + Math.sin(a) * r1)); }
    pts[0].x = .0001;
    const o = M3(new T.Mesh(new T.LatheGeometry(pts, 20), m)); omino.add(o); return o;
  }
  const Y = new T.Vector3(0, 1, 0), tv = v => new T.Vector3(v[0], v[1], v[2]);
  const metti = (o, a, b) => { o.position.set(a[0], a[1], a[2]); o.quaternion.setFromUnitVectors(Y, tv(V.norm(V.sub(b, a)))); };
  // base ortonormale: x = destra, y = su, z = avanti
  const orienta = (o, x, y, z) => o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(tv(x), tv(y), tv(z)));

  const C = CORPO, parti = {};
  for (const l of ['R', 'L']) {
    parti['cos' + l] = osso(C.coscia, .078, .052, M.pant, .006);
    parti['sti' + l] = osso(C.stinco - .02, .052, .036, M.pant, .011);
    parti['bra' + l] = osso(C.braccio, .046, .036, M.pelle, .003);
    parti['man' + l] = osso(.15, .058, .052, M.maglia, 0);
    parti['ava' + l] = osso(C.avamb, .036, .025, M.pelle, .005);
    const h = new T.Group(), palmo = M3(new T.Mesh(new T.SphereGeometry(1, 16, 12), M.pelle)); palmo.scale.set(.04, .088, .019); palmo.position.y = .07; h.add(palmo);
    const pol = M3(new T.Mesh(new T.SphereGeometry(1, 10, 8), M.pelle)); pol.scale.set(.013, .036, .013); pol.position.set(l === 'R' ? -.04 : .04, .05, .006); pol.rotation.z = l === 'R' ? .5 : -.5; h.add(pol);
    parti['hand' + l] = h; omino.add(h);
    const f = new T.Group(), s = M3(new T.Mesh(new T.SphereGeometry(1, 18, 12), M.scarpe)); s.scale.set(.047, .04, .125); s.position.set(0, -.038, .06); f.add(s);
    const tal = M3(new T.Mesh(new T.SphereGeometry(1, 14, 10), M.scarpe)); tal.scale.set(.042, .052, .052); tal.position.set(0, -.024, -.012); f.add(tal);
    parti['foot' + l] = f; omino.add(f);
  }
  const collo = osso(.1, .05, .045, M.pelle, 0), testa = new T.Group(); omino.add(testa);
  const sf = (r, m, x, y, z, sx, sy, sz) => { const o = M3(new T.Mesh(new T.SphereGeometry(r, 24, 18), m)); o.position.set(x, y, z); o.scale.set(sx || 1, sy || 1, sz || 1); testa.add(o); return o; };
  sf(.1, M.pelle, 0, 0, 0, .86, 1.14, .98); sf(.018, M.pelle, 0, -.012, .1, .8, 1.2, 1);
  sf(.022, M.pelle, .086, -.008, 0, .5, 1.2, .8); sf(.022, M.pelle, -.086, -.008, 0, .5, 1.2, .8);
  const cap = M3(new T.Mesh(new T.SphereGeometry(.106, 24, 14, 0, Math.PI * 2, 0, Math.PI * .52), M.capelli)); cap.scale.set(.9, 1.12, 1.02); cap.rotation.x = -.42; cap.position.set(0, .006, -.006); testa.add(cap);
  const occhi = [sf(.0105, M.scuro, .032, .014, .09), sf(.0105, M.scuro, -.032, .014, .09)];

  // Busto: anelli ellittici lungo la schiena, ricalcolati a ogni quadro.
  const PROF = [[-.17, .06, .05], [-.12, .125, .09], [-.02, .152, .11], [.12, .148, .106], [.3, .134, .096], [.5, .142, .104], [.7, .168, .115], [.84, .172, .108], [.93, .13, .085], [1, .062, .058], [1.03, .05, .05]];
  const NS = 24;
  const profilo = t => { let i = 0; while (i < PROF.length - 2 && PROF[i + 1][0] < t) i++; const a = PROF[i], b = PROF[i + 1], k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))), s = k * k * (3 - 2 * k); return [a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s]; };
  function busto(t0, t1, n, m, extra) {
    const g = new T.BufferGeometry(), pos = new Float32Array((n + 1) * NS * 3 + 6), ix = [], A = (n + 1) * NS, B = A + 1;
    for (let i = 0; i < n; i++) for (let j = 0; j < NS; j++) { const a = i * NS + j, b = i * NS + (j + 1) % NS, c = a + NS, d = b + NS; ix.push(a, b, c, b, d, c); }
    for (let j = 0; j < NS; j++) { const k = (j + 1) % NS; ix.push(A, k, j, B, n * NS + j, n * NS + k); }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(ix);
    const o = M3(new T.Mesh(g, m)); o.frustumCulled = false; omino.add(o);
    return (p, respiro) => {
      const av0 = V.norm(V.cross(p.tor, V.norm(V.lerp(p.hip, p.sho, .5))));
      const punto = t => { const c = Math.max(0, Math.min(1, t)); return V.add(V.add(p.pel, V.mul(p.tor, C.schiena * t)), V.mul(av0, -p.cur * 4 * c * (1 - c))); };
      const anello = (t, i) => {
        const c = punto(t), tg = V.norm(V.sub(punto(t + .02), punto(t - .02))); let R = V.gira(p.hip, p.sho, Math.max(0, Math.min(1, t)));
        const F = V.norm(V.cross(tg, R)); R = V.norm(V.cross(F, tg)); const w = profilo(t), gonf = 1 + .07 * respiro * Math.exp(-Math.pow((t - .6) / .25, 2));
        for (let j = 0; j < NS; j++) { const a = j / NS * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), q = V.add(c, V.add(V.mul(R, x * (w[0] + extra)), V.mul(F, z * (w[1] + extra) * gonf))); pos.set(q, (i * NS + j) * 3); }
        return c;
      };
      let a, b; for (let i = 0; i <= n; i++) { const c = anello(t0 + (t1 - t0) * i / n, i); if (!i) a = c; b = c; }
      pos.set(a, A * 3); pos.set(b, B * 3); g.attributes.position.needsUpdate = true; g.computeVertexNormals();
    };
  }
  const bPant = busto(-.17, .2, 10, M.pant, .002), bMaglia = busto(.1, 1.02, 22, M.maglia, .006);

  function disegna(p, respiro, occhiAperti) {
    const s = scheletro(p);
    bPant(p, 0); bMaglia(p, respiro || 0);
    for (const l of ['R', 'L']) {
      metti(parti['cos' + l], s['a' + l], s['gin' + l]); metti(parti['sti' + l], s['gin' + l], s['cav' + l]);
      metti(parti['bra' + l], s['s' + l], s['gom' + l]); metti(parti['man' + l], s['s' + l], s['gom' + l]); metti(parti['ava' + l], s['gom' + l], s['pol' + l]);
      // mano: il dorso guarda dalla parte del gomito, o in alto se e' a terra
      const h = parti['hand' + l], d = p['d' + l]; h.position.set(...s['pol' + l]);
      let n = V.sub([0, 1, 0], V.mul(d, d[1])); if (V.len(n) < .3) n = V.sub(p.sho, V.mul(d, V.dot(p.sho, d))); n = V.norm(n); orienta(h, V.norm(V.cross(d, n)), d, n);
      // piede: la suola guarda dalla parte opposta allo stinco
      const f = parti['foot' + l], t = p['t' + l], su = V.norm(V.sub(s['gin' + l], s['cav' + l])); f.position.set(...s['cav' + l]);
      let u = V.sub(su, V.mul(t, V.dot(su, t))); if (V.len(u) < .2) u = V.add(u, V.mul(p['k' + l], .4)); u = V.norm(V.sub(u, V.mul(t, V.dot(u, t)))); orienta(f, V.norm(V.cross(u, t)), u, t);
    }
    metti(collo, s.N, s.testa);
    testa.position.set(...s.testa); let fz = V.sub(p.face, V.mul(p.head, V.dot(p.face, p.head))); fz = V.norm(V.len(fz) < .05 ? V.cross(p.sho, p.head) : fz);
    orienta(testa, V.norm(V.cross(p.head, fz)), p.head, fz);
    occhi.forEach(o => o.scale.set(occhiAperti === false ? 1.5 : 1, occhiAperti === false ? .22 : 1, .7));
    if (fasce) fasce(s);
    return s;
  }

  // Oggetti di scena
  const oggetti = new T.Group(); sc.add(oggetti); let fasce = null;
  const scatola = (x, y, z, w, h, d, m) => { const o = M3(new T.Mesh(new T.BoxGeometry(w, h, d), m)); o.position.set(x, y, z); oggetti.add(o); return o; };
  function scenografia(o, sp) {
    oggetti.clear(); fasce = null; righe.visible = !!o.righe; const z = sp ? -1 : 1;
    if (!o.righe) scatola((o.tappeto || 0), .004, 0, 1.95, .008, .74, M.tappeto).castShadow = false;
    if (o.muro !== undefined) scatola(o.muro - .05, 1.2, 0, .1, 2.4, 2.2, M.muro);
    if (o.palo) scatola(o.palo[0] + .03, 1.05, (o.palo[1] || 0) * z, .06, 2.1, .06, M.legno);
    if (o.sedia !== undefined) { const x = o.sedia; scatola(x, .43, 0, .42, .04, .42, M.legno); scatola(x - .2, .68, 0, .035, .48, .42, M.legno); for (const a of [-.18, .18]) for (const b of [-.18, .18]) scatola(x + a, .205, b, .035, .41, .035, M.legno); }
    if (o.fascia) {
      scatola(o.fascia[0] + .04, .75, 0, .08, 1.5, .08, M.legno);
      const f = [0, 1].map(() => { const m = M3(new T.Mesh(new T.CylinderGeometry(.009, .009, 1, 8), M.fascia)); oggetti.add(m); return m; });
      fasce = s => [s.polR, s.polL].forEach((q, i) => { const a = o.fascia, d = V.sub(q, a), c = V.lerp(a, q, .5); f[i].position.set(...c); f[i].scale.y = V.len(d) + .08; f[i].quaternion.setFromUnitVectors(Y, tv(V.norm(d))); });
    }
  }

  // Inquadratura: gira col dito, si riavvicina con la rotella o col pizzico
  const vista = { az: .5, el: .2, dist: 4.2, c: [0, .8, 0], zoom: 1 };
  const dita = new Map(); let dp = 0;
  canvas.addEventListener('pointerdown', e => { dita.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!dita.has(e.pointerId)) return; const v = dita.get(e.pointerId);
    if (dita.size === 1) { vista.az -= (e.clientX - v[0]) * .009; vista.el = Math.max(-.02, Math.min(1.45, vista.el + (e.clientY - v[1]) * .007)); }
    dita.set(e.pointerId, [e.clientX, e.clientY]);
    if (dita.size === 2) { const [a, b] = [...dita.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dp) vista.zoom = Math.max(.55, Math.min(1.7, vista.zoom * dp / d)); dp = d; }
  });
  for (const e of ['pointerup', 'pointercancel']) canvas.addEventListener(e, x => { dita.delete(x.pointerId); dp = 0; });
  canvas.addEventListener('wheel', e => { e.preventDefault(); vista.zoom = Math.max(.55, Math.min(1.7, vista.zoom * (1 + e.deltaY * .001))); }, { passive: false });
  function rendi(seguiX) {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const pr = ren.getPixelRatio(); if (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr)) ren.setSize(w, h, false);
    cam.aspect = w / h; // su schermi stretti si allontana quanto serve a contenere la larghezza
    const d = vista.dist * vista.zoom * Math.max(1, 1.28 / cam.aspect), c = [vista.c[0] + (seguiX || 0), vista.c[1], vista.c[2]];
    cam.position.set(c[0] + Math.sin(vista.az) * Math.cos(vista.el) * d, Math.max(.12, c[1] + Math.sin(vista.el) * d), c[2] + Math.cos(vista.az) * Math.cos(vista.el) * d);
    cam.lookAt(...c); cam.setViewOffset(w, h, 0, h < 420 ? 30 : 16, w, h); cam.updateProjectionMatrix(); // un po' piu' in alto: sotto ci sono i comandi sc.fog.near = d + 2; sc.fog.far = d + 11;
    sole.position.set(c[0] + Math.sin(vista.az + .35) * 3, 4.2, Math.cos(vista.az + .35) * 3); // la luce segue chi guarda
    sole.target.position.set(c[0], .5, 0); righe.position.x = Math.round((seguiX || 0) / .5) * .5;
    ren.render(sc, cam);
  }
  return { disegna, scenografia, rendi, vista };
}
