// L'omino: disegno in three.js. Il corpo e' una mesh umana unica (corpo.js) che
// segue lo scheletro anatomico calcolato in corpo-mobile.js.
// ---------------------------------------------------------------- disegno
// Rifinitura dei materiali: la pelle lascia passare un po' di luce rossa dove l'ombra comincia e ha un velo
// lucido; maglia e pantaloni hanno trama e piccole grinze. Tutto calcolato sui punti a riposo, quindi segue il corpo.
const RUMORE = `
float r3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rum(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(r3(i),r3(i+vec3(1,0,0)),f.x),mix(r3(i+vec3(0,1,0)),r3(i+vec3(1,1,0)),f.x),f.y),mix(mix(r3(i+vec3(0,0,1)),r3(i+vec3(1,0,1)),f.x),mix(r3(i+vec3(0,1,1)),r3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function rifinisci(sh, i) {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRip;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRip = position;');
  let f = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRip;' + RUMORE);
  if (i === 3) { f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = .12;'); sh.fragmentShader = f; return; }
  const alto = i === 0 ? 'rum(vRip*420.)*.00016+rum(vRip*95.)*.0004' : i === 1 ? 'rum(vRip*vec3(34.,13.,34.)+rum(vRip*9.)*2.)*.0052+rum(vRip*vec3(80.,30.,80.))*.0011+(sin(vRip.y*2600.)*sin(atan(vRip.z,vRip.x)*420.))*.00005' : 'rum(vRip*vec3(300.,60.,300.))*.0028';
  f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { float h = ${alto}; vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); float hx = dFdx(h), hy = dFdy(h); vec3 a = cross(dy, normal), b = cross(normal, dx); float det = dot(dx, a); vec3 g = sign(det) * (hx * a + hy * b); normal = normalize(abs(det) * normal - g); }`);
  if (i === 0) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vec3(.95,.93,.92) + vec3(.09,.13,.14) * rum(vRip*38.) ;')
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
  { float nl = dot(normal, directionalLights[0].direction); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(.55,.13,.06) * smoothstep(-.45, .05, nl) * (1. - smoothstep(.0, .4, nl)) * .55; }
  #endif`);
  sh.fragmentShader = f;
}
function creaScena(canvas) {
  const T = THREE, ren = new T.WebGLRenderer({ canvas, antialias: true });
  ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
  const sc = new T.Scene(), SFONDO = 0xddd8ce;
  sc.background = new T.Color(SFONDO); sc.fog = new T.Fog(SFONDO, 6, 13);
  const cam = new T.PerspectiveCamera(32, 1, .1, 40);
  sc.add(new T.HemisphereLight(0xffffff, 0xb9b2a6, 1.7));
  const sole = new T.DirectionalLight(0xffffff, 2.3); sole.position.set(1.6, 4.2, 2.6);
  sole.castShadow = true; sole.shadow.mapSize.set(2048, 2048); sole.shadow.radius = 5; sole.shadow.bias = -.0006; sole.shadow.normalBias = .02;
  Object.assign(sole.shadow.camera, { left: -2, right: 2, top: 2.4, bottom: -2, near: .5, far: 9 });
  sc.add(sole, sole.target);
  const mat = (c, r) => new T.MeshStandardMaterial({ color: c, roughness: r || .75 });
  const M = { legno: mat(0xa98a68), muro: mat(0xeae5db, 1), tappeto: mat(0x5d7076, .95), fascia: mat(0x0f7a6c, .5) };
  M.muro.emissive = new T.Color(0x6b665c);
  const pav = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshStandardMaterial({ color: 0xd6d0c5, roughness: 1 }));
  pav.rotation.x = -Math.PI / 2; pav.receiveShadow = true; sc.add(pav);
  // righe a passo 0,5 m: servono nella camminata, dove l'inquadratura segue
  const righe = new T.Group();
  for (let i = -12; i <= 12; i++) { const r = new T.Mesh(new T.BoxGeometry(.012, .002, 2.2), mat(0xb9b2a5, 1)); r.position.set(i * .5, .001, 0); righe.add(r); }
  sc.add(righe);
  const M3 = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  const omino = new T.Group(); sc.add(omino);

  // La pelle: una mesh sola, ogni vertice segue fino a quattro ossa.
  const D = CORPO_MESH, leggi = (s, K) => new K(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(Float32Array.from(leggi(D.pos, Int16Array), x => x / D.Q), 3));
  geo.setAttribute('normal', new T.BufferAttribute(leggi(D.nor, Int8Array), 3, true));
  geo.setAttribute('color', new T.BufferAttribute(Float32Array.from(leggi(D.col, Uint8Array), x => Math.pow(x / 255, 2.2)), 3));
  geo.setAttribute('skinIndex', new T.BufferAttribute(leggi(D.bi, Uint8Array), 4)); geo.setAttribute('skinWeight', new T.BufferAttribute(leggi(D.bw, Uint8Array), 4, true));
  geo.setIndex(new T.BufferAttribute(leggi(D.idx, Uint16Array), 1)); D.gruppi.forEach(g => geo.addGroup(...g));
  const FORME = ['tesaR', 'tesaL', 'chiusaR', 'chiusaL']; geo.morphTargetsRelative = true;
  geo.morphAttributes.position = FORME.map(n => { const a = new Float32Array(D.n * 3), i = leggi(D.morfi[n].i, Uint16Array), d = leggi(D.morfi[n].d, Int16Array); i.forEach((v, k) => { for (let q = 0; q < 3; q++) a[v * 3 + q] = d[k * 3 + q] / D.Q; }); return new T.BufferAttribute(a, 3); });
  const tinta = r => new T.MeshStandardMaterial({ vertexColors: true, roughness: r });
  const MC = [tinta(.52), tinta(.9), tinta(.6), tinta(.25)]; MC[1].side = T.DoubleSide;
  MC.forEach((m, i) => { m.onBeforeCompile = sh => rifinisci(sh, i); m.customProgramCacheKey = () => 'rif' + i; });
  const occhi = MC[3], pelle = M3(new T.SkinnedMesh(geo, MC)); pelle.frustumCulled = false; omino.add(pelle);
  // prima passata di sola profondita': in trasparenza non si vedono le facce interne
  const pre = new T.SkinnedMesh(geo, new T.MeshBasicMaterial({ colorWrite: false })); pre.frustumCulled = false; pre.visible = false; pre.renderOrder = -1; omino.add(pre);
  const ossa = D.ossa.map(() => { const b = new T.Bone(); b.matrixAutoUpdate = false; return b; }), calcola = preparaOssa(D.riposo);
  pelle.bind(new T.Skeleton(ossa, D.ossa.map(() => new T.Matrix4())), new T.Matrix4()); pre.bind(pelle.skeleton, new T.Matrix4()); pre.morphTargetInfluences = pelle.morphTargetInfluences;
  const Y = new T.Vector3(0, 1, 0), tv = v => new T.Vector3(v[0], v[1], v[2]), uno = new T.Vector3(1, 1, 1), via = new T.Matrix4();

  // Vista "giunture": lo scheletro si vede attraverso il corpo.
  const dentro = new T.Group(); dentro.visible = false; omino.add(dentro);
  const mo = new T.MeshBasicMaterial({ color: 0x17203a, depthTest: false, transparent: true }), mg = new T.MeshBasicMaterial({ color: 0xe5402a, depthTest: false, transparent: true });
  const TRATTI = [['aR', 'ginR'], ['ginR', 'cavR'], ['cavR', 'mtfR'], ['aL', 'ginL'], ['ginL', 'cavL'], ['cavL', 'mtfL'], ['sR', 'gomR'], ['gomR', 'polR'], ['sL', 'gomL'], ['gomL', 'polL'], ['aR', 'aL'], ['bac', 'met'], ['met', 'collo'], ['collo', 'testa'], ['collo', 'sR'], ['collo', 'sL']];
  const tratti = TRATTI.map(() => { const m = new T.Mesh(new T.CylinderGeometry(.007, .007, 1, 8), mo); m.renderOrder = 5; dentro.add(m); return m; });
  const NODI = ['aR', 'aL', 'ginR', 'ginL', 'cavR', 'cavL', 'mtfR', 'mtfL', 'sR', 'sL', 'gomR', 'gomL', 'polR', 'polL'], nodi = NODI.map(() => { const m = new T.Mesh(new T.SphereGeometry(.017, 14, 10), mg); m.renderOrder = 6; dentro.add(m); return m; });
  function giunture(si) { if (MUSCOLI.pronto()) { MUSCOLI.trasparenti(si); return; } dentro.visible = pre.visible = si; MC.forEach(m => { m.transparent = si; m.opacity = si ? .5 : 1; m.needsUpdate = true; }); } // senza modello anatomico: la vecchia vista

  // L'omino e' il modello anatomico di corpo-umano/. La mesh vestita resta solo per l'ombra
  // e come riserva, se il modello non si scarica.
  let anatomico = false; pelle.visible = false;
  const corpo = MUSCOLI.prendi(ren, sc, sole).then(() => { anatomico = true; MC.forEach(m => { m.colorWrite = m.depthWrite = false; m.needsUpdate = true; }); pelle.visible = true; return true; }, () => { pelle.visible = true; return false; });

  function disegna(p, respiro, occhiAperti) {
    const s = scheletro(p), O = calcola(s, p);
    D.ossa.forEach((n, i) => {
      const [r, c, q] = O[n], m = ossa[i].matrixWorld; let sc = uno;
      if (n === 'tor2' || n === 'tor3') sc = new T.Vector3(1 + .035 * respiro, 1, 1 + .015 * respiro); // le costole si aprono inspirando
      m.compose(tv(c), new T.Quaternion(...q), sc).multiply(via.makeTranslation(-r[0], -r[1], -r[2]));
    });
    pelle.skeleton.update();
    const f = pelle.morphTargetInfluences; f[0] = Math.max(0, p.mR); f[1] = Math.max(0, p.mL); f[2] = Math.max(0, -p.mR); f[3] = Math.max(0, -p.mL);
    occhi.color.set(occhiAperti === false ? 0xc98a63 : 0xffffff); occhi.vertexColors = occhiAperti !== false; if (occhi._a !== occhiAperti) { occhi._a = occhiAperti; occhi.needsUpdate = true; }
    if (dentro.visible) {
      s.bac = s.B; s.met = s.col.punto(.5);
      TRATTI.forEach(([a, b], i) => { const d = V.sub(s[b], s[a]); tratti[i].position.set(...V.lerp(s[a], s[b], .5)); tratti[i].scale.y = V.len(d); tratti[i].quaternion.setFromUnitVectors(Y, tv(V.norm(d))); });
      NODI.forEach((n, i) => nodi[i].position.set(...s[n]));
    }
    if (fasce) fasce(s);
    if (anatomico) MUSCOLI.disegna(s, p, respiro);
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
    if (o.panca) { const [x, h] = o.panca; scatola(x, h - .02, 0, .42, .04, .6, M.legno); for (const a of [-.17, .17]) for (const b of [-.25, .25]) scatola(x + a, (h - .04) / 2, b, .04, h - .04, .04, M.legno); }
    if (o.blocchi) for (const b of [-.27, .27]) scatola(o.blocchi[0] + .05, o.blocchi[1] / 2, b, .15, o.blocchi[1], .1, M.legno);
    if (o.fascia) {
      scatola(o.fascia[0] + .04, .75, 0, .08, 1.5, .08, M.legno);
      const f = (o.una ? [0] : [0, 1]).map(() => { const m = M3(new T.Mesh(new T.CylinderGeometry(.009, .009, 1, 8), M.fascia)); oggetti.add(m); return m; });
      fasce = s => (o.una ? [sp ? s.polL : s.polR] : [s.polR, s.polL]).forEach((q, i) => { const a = o.fascia, d = V.sub(q, a), c = V.lerp(a, q, .5); f[i].position.set(...c); f[i].scale.y = V.len(d) + .08; f[i].quaternion.setFromUnitVectors(Y, tv(V.norm(d))); });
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
    sole.position.set(c[0] + Math.sin(vista.az - .75) * 3, 4.2, Math.cos(vista.az - .75) * 3); // la luce segue chi guarda
    sole.target.position.set(c[0], .5, 0); righe.position.x = Math.round((seguiX || 0) / .5) * .5;
    ren.render(sc, cam);
    const ora = performance.now(), dt = ora - (rendi.t || ora); rendi.t = ora; if (dt > 0 && dt < 400) rendi.m = (rendi.m || 16) * .95 + dt * .05;
    if (rendi.m > 34 && ora > 6000 && ren.getPixelRatio() > .8) { ren.setPixelRatio(Math.max(.8, ren.getPixelRatio() * .8)); rendi.m = 20; }
  }
  return { disegna, scenografia, rendi, vista, giunture, corpo };
}
