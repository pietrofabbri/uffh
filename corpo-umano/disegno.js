/* disegno.js — ossa e muscoli sulla scheda grafica. I vertici restano fermi in memoria: a ogni quadro si
   mandano solo le matrici dei segmenti e la tabella dei muscoli (rig.js), il resto lo fa lo shader. */
(function (radice) {
'use strict';
function byte(b) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
const VERT = `
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D ossaT, tabT, statoT, mappaT; uniform float scala, K, Q; uniform mat3 normaleM; uniform vec4 stileOssa; uniform float passata;
in vec2 nrm; in vec4 bi; in vec4 bw; in float id; in float ao;
#ifdef MUSCOLI
in vec2 fib; in vec3 q; in float s; in float sp; in float te; in vec3 li; in vec3 lw;
out vec3 vQ; out vec3 vT; out float vTe; out float vLoc;
#endif
out vec3 vN; out vec3 vP; out vec3 vW; out float vAo; flat out vec4 vSt; flat out float vId; flat out vec4 vMap;
vec3 ott(vec2 e) { vec3 v = vec3(e, 1. - abs(e.x) - abs(e.y)); if (v.z < 0.) v.xy = (1. - abs(v.yx)) * vec2(v.x >= 0. ? 1. : -1., v.y >= 0. ? 1. : -1.); return normalize(v); }
void main() {
  vec4 st = texelFetch(statoT, ivec2(int(id + .5), 0), 0);   // attivo, allungato, visibilita (0 no, 1 velo, 2 pieno), scelto
  vId = id; vSt = st; vAo = ao; vMap = texelFetch(mappaT, ivec2(int(id + .5), 0), 0);
  bool mostra = passata > 1.5 ? st.z > 0.5 : passata > .5 ? (st.z > .5 && st.z < 1.5) : st.z > 1.5;
  if (!mostra) { gl_Position = vec4(2., 2., 2., 1.); return; }
  mat4 M = mat4(0.); vec4 r0 = vec4(0.), r1 = vec4(0.), r2 = vec4(0.);
  for (int j = 0; j < 4; j++) { float w = bw[j]; if (w <= 0.) continue; int b = int(bi[j] + .5); r0 += w * texelFetch(ossaT, ivec2(0, b), 0); r1 += w * texelFetch(ossaT, ivec2(1, b), 0); r2 += w * texelFetch(ossaT, ivec2(2, b), 0); }
  float t = bw.x + bw.y + bw.z + bw.w; vec4 p = vec4(position * scala, 1.); vec3 n = ott(nrm);
  vec3 P = vec3(dot(r0, p), dot(r1, p), dot(r2, p)) / t, N = normalize(vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)));
  #ifdef MUSCOLI
  float x = s * (Q - 1.); int a = int(min(floor(x), Q - 2.)); float f = x - float(a); vec4 o = vec4(0.);
  for (int j = 0; j < 3; j++) { float w = lw[j]; if (w <= 0.) continue; int riga = int(id * K + li[j] + .5); o += w * mix(texelFetch(tabT, ivec2(a, riga), 0), texelFetch(tabT, ivec2(a + 1, riga), 0), f); }
  o /= lw.x + lw.y + lw.z; P += o.xyz; vLoc = o.w;
  P += N * sp * 1e-4 * (1. - te) * clamp(pow(max(o.w, .3), -.8) - 1. + st.x * .06, -.35, 1.1);
  vec3 F = ott(fib); vT = normalize(normaleM * vec3(dot(r0.xyz, F), dot(r1.xyz, F), dot(r2.xyz, F))); vQ = q; vTe = te;
  #endif
  vW = (modelMatrix * vec4(P, 1.)).xyz; vN = normalize(normaleM * N); vec4 v = modelViewMatrix * vec4(P, 1.); vP = v.xyz; gl_Position = projectionMatrix * v;
}`;
const FRAG = `
precision highp float; precision highp int;
uniform float passata, lato, tipo; uniform vec3 accento; uniform vec4 stileOssa; uniform sampler2D tipiT; uniform float mappaSi; flat in vec4 vMap;
uniform sampler2D ombraT; uniform mat4 ombraM; uniform vec4 ombraP; uniform vec3 luceV;
in vec3 vN; in vec3 vP; in vec3 vW; in float vAo; flat in vec4 vSt; flat in float vId;
#ifdef MUSCOLI
in vec3 vQ; in vec3 vT; in float vTe; in float vLoc;
#endif
out vec4 esce;
float h3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float quota(vec2 u) { return dot(texture(ombraT, u), (255./256.) / vec4(16777216., 65536., 256., 1.)); }
float ombra() { if (ombraP.x < .5) return 1.; vec4 q = ombraM * vec4(vW, 1.); vec3 c = q.xyz / q.w; if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1.) return 1.; float s = 0.;
  for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) s += 1. - smoothstep(ombraP.z, ombraP.z * 3.2, c.z - quota(c.xy + vec2(i, j) * ombraP.y)); return s / 25.; }
float rum(vec3 x) { vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main() {
  if (passata > 1.5) { esce = vec4(tipo / 255., (vId + .01) / 255., lato, 1.); return; }
  vec3 N = normalize(vN), O = normalize(-vP); vec3 Ng = normalize(cross(dFdx(vP), dFdy(vP))); if (dot(Ng, O) < 0.) Ng = -Ng; if (dot(N, Ng) < 0.) N = -N; N = normalize(mix(Ng, N, smoothstep(-.05, .3, dot(N, Ng))));
  float bordo = pow(1. - max(dot(N, O), 0.), 2.6);
  vec3 col; float spec = .18, luc = 34.;
  #ifdef MUSCOLI
  vec3 T = normalize(vT), B = normalize(cross(T, N));
  float dist = -vP.z, dett = clamp(1.6 / dist, .0, 1.);
  float g = rum(vQ * 62.), f = rum(vQ * 170. + 7.), str = (g - .5) * .75 + (f - .5) * .55 * dett;
  float ten = smoothstep(.35, .75, vTe + str * .35);
  N = normalize(N + B * str * .55 * (1. - ten * .6));
  vec3 rosso = mix(vec3(.40,.085,.065), vec3(.56,.17,.125), .5 + str);
  float a = vSt.x, all_ = vSt.y, spento = stileOssa.w * (1. - step(.5, vSt.w)) * (1. - a) * (1. - all_);
  rosso = mix(rosso, vec3(.80,.075,.035) * (1. + str * .7), a * .9);
  rosso = mix(rosso, vec3(.17,.27,.56) * (1. + str * .8), all_ * .85);
  rosso = mix(rosso, vec3(.50,.34,.29) * (1. + str * .5), spento * .42);
  rosso = mix(rosso, vMap.rgb * (1. + str * .5), vMap.a * mappaSi);
  col = mix(rosso, mix(vec3(.80,.74,.62), vec3(.66,.64,.60), mappaSi) * (1. + str * .22), ten);
  spec = mix(.20, .34, ten); luc = 26.;
  #else
  float tp = texelFetch(tipiT, ivec2(int(vId + .5), 0), 0).r;
  col = tp < .2 ? vec3(.77,.70,.56) : tp < .6 ? vec3(.68,.71,.68) : vec3(.90,.88,.82); spec = tp > .6 ? .5 : .14;
  col = mix(col, accento, vSt.w * .45);
  #endif
  if (passata > .5) { esce = vec4(mix(col, vec3(.55,.42,.38), .5), (gl_FrontFacing == (lato < .5) ? 1. : .0) * (bordo * .30 + .015)); return; }
  float ao = mix(.30, 1., pow(vAo, 1.15));
  vec3 L1 = luceV, L2 = normalize(vec3(.8,.15,.45)), L3 = normalize(vec3(.1,.35,-1.));
  float om = ombra(), d1 = max((dot(N, L1) + .22) / 1.22, 0.) * mix(.35, 1., om), d2 = max(dot(N, L2), 0.), d3 = max(dot(N, L3), 0.);
  vec3 cielo = mix(vec3(.27,.24,.23), vec3(.50,.53,.57), N.y * .5 + .5);
  vec3 luce = cielo * ao * 1.05 + vec3(1.62,1.52,1.40) * d1 * d1 * mix(ao, 1., .45) + vec3(.34,.40,.50) * d2 * ao + vec3(.5,.45,.42) * d3 * bordo * 1.5;
  vec3 H = normalize(L1 + O); float sp_ = pow(max(dot(N, H), 0.), luc) * spec * om + pow(max(dot(N, normalize(L2 + O)), 0.), luc * .7) * spec * .3;
  vec3 c = col * luce + sp_ * ao;
  #ifdef MUSCOLI
  c += vec3(.55,.06,.02) * vSt.x * .16; c += accento * step(.5, vSt.w) * smoothstep(.75, 1., bordo) * .22;
  #endif
  c = c / (1. + c * .18); esce = vec4(pow(max(c, 0.), vec3(1./2.2)), 1.);
}`;
/* dentro = { rend, scena }: disegna in una scena altrui (l'omino degli esercizi) invece che nella propria */
function crea(canvas, A, RIG, dentro) {
  const T = radice.THREE, rend = dentro ? dentro.rend : new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!dentro) { rend.outputColorSpace = T.LinearSRGBColorSpace; rend.setClearColor(0, 0); rend.autoClear = false; }
  const scena = dentro ? dentro.scena : new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .05, 30), nseg = A.seg.length, N = A.muscoli.length;
  const tex = (d, w, h) => { const t = new T.DataTexture(d, w, h, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; };
  const LATI = ['L', 'R'].map(l => ({ l, ossa: tex(new Float32Array(nseg*12), 3, nseg), tab: tex(new Float32Array(N*RIG.K*RIG.Q*4), RIG.Q, N*RIG.K), stato: tex(new Float32Array(N*4), N, 1), ossaStato: tex(new Float32Array(256*4), 256, 1) }));
  const vuota = tex(new Float32Array(4), 1, 1), mappaTab = LATI.map(L => L.mappa = tex(new Float32Array(N*4), N, 1));
  LATI.push({ l: 'M', ossa: LATI[0].ossa, ossaStato: tex(new Float32Array(256*4), 256, 1) });
  const fisso = (a, n, norm) => new T.BufferAttribute(a, n, norm);
  function geo(g, mus) { const G = new T.BufferGeometry(), B = byte, i16 = u => new Int16Array(u.buffer), i8 = u => new Int8Array(u.buffer);
    G.setAttribute('position', fisso(i16(B(g.pos)), 3)); G.setAttribute('nrm', fisso(i8(B(g.nrm)), 2, true)); G.setAttribute('bi', fisso(B(g.bi), 4)); G.setAttribute('bw', fisso(B(g.bw), 4, true));
    G.setAttribute('id', fisso(B(g.id), 1)); G.setAttribute('ao', fisso(B(g.ao), 1, true)); G.setIndex(fisso(new Uint16Array(B(g.tri).buffer), 1));
    if (mus) { G.setAttribute('fib', fisso(i8(B(g.fib)), 2, true)); G.setAttribute('q', fisso(i8(B(g.q)), 3, true)); G.setAttribute('s', fisso(B(g.s), 1, true)); G.setAttribute('sp', fisso(B(g.sp), 1)); G.setAttribute('te', fisso(B(g.te), 1, true)); G.setAttribute('li', fisso(B(g.li), 3)); G.setAttribute('lw', fisso(B(g.lw), 3, true)); }
    return G; }
  const gM = geo(A.mus, true), gL = geo(A.ossaL), gC = geo(A.ossaM);
  const tipi = g => { const d = new Float32Array(256*4); g.nomi.forEach((n, i) => d[i*4] = n[2]/2.01); return tex(d, 256, 1); }, tL = tipi(A.ossaL), tC = tipi(A.ossaM);
  const vm = new T.Matrix4();
  const comuni = { accento: { value: new T.Color(.95,.62,.12) }, stile: { value: new T.Vector4(0,0,0,0) }, mappaSi: { value: 0 }, ombraT: { value: null }, ombraM: { value: new T.Matrix4() }, ombraP: { value: new T.Vector4(0,1/1024,.0045,0) }, luceV: { value: new T.Vector3(-.45,.75,.62).normalize() } }, tutti = [];
  function pezzo(g, L, mus, tipo, passata, tp) {
    const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: FRAG, defines: mus ? { MUSCOLI: 1 } : {}, side: T.DoubleSide, transparent: passata === 1, depthWrite: passata !== 1,
      uniforms: { ossaT: { value: L.ossa }, tabT: { value: L.tab || null }, statoT: { value: mus ? L.stato : L.ossaStato }, scala: { value: A.scala }, K: { value: RIG.K }, Q: { value: RIG.Q }, normaleM: { value: new T.Matrix3() }, passata: { value: passata }, lato: { value: L.l === 'R' ? 1 : 0 }, tipo: { value: tipo }, accento: comuni.accento, mappaSi: comuni.mappaSi, mappaT: { value: L.mappa || vuota }, ombraT: comuni.ombraT, ombraM: comuni.ombraM, ombraP: comuni.ombraP, luceV: comuni.luceV, stileOssa: comuni.stile, tipiT: { value: tp || null } } });
    const o = new T.Mesh(g, m); o.frustumCulled = false; if (L.l === 'R') o.scale.z = -1; o.renderOrder = passata; o.userData.osso = !mus; o.layers.set(passata === 2 ? 1 : 0);
    o.onBeforeRender = (r, s, c, gg, mat) => { if (dentro?.sole) { const l = dentro.sole, sm = l.shadow; comuni.ombraP.value.x = sm.map ? 1 : 0; comuni.ombraP.value.y = 1.2/sm.mapSize.x; comuni.ombraT.value = sm.map ? sm.map.texture : null; comuni.ombraM.value = sm.matrix; comuni.luceV.value.copy(l.position).sub(l.target.position).transformDirection(c.matrixWorldInverse); } mat.uniforms.normaleM.value.getNormalMatrix(vm.multiplyMatrices(c.matrixWorldInverse, o.matrixWorld));   /* o.normalMatrix qui e' ancora quella del fotogramma prima */ mat.uniformsNeedUpdate = true; }; scena.add(o); tutti.push(o); return o; }
  const mediani = A.muscoli.map(m => m.lato ? 0 : 1);
  for (const L of LATI) for (const pas of dentro ? [0, 1] : [0, 1, 2]) {
    if (L.l === 'M') pezzo(gC, L, false, 3, pas, tC); else { pezzo(gL, L, false, 2, pas, tL); pezzo(gM, L, true, 1, pas); } }
  /* occhi: due sfere con iride, girano con il segmento 'occ' */
  const occhi = ['L', 'R'].map(l => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#cfc5b6'; x.fillRect(0, 0, 256, 128); const gr = x.createRadialGradient(128, 64, 3, 128, 64, 21); gr.addColorStop(0, '#0b0b0c'); gr.addColorStop(.38, '#0b0b0c'); gr.addColorStop(.42, '#6b4a2b'); gr.addColorStop(.9, '#4b321c'); gr.addColorStop(1, '#cfc5b6'); x.fillStyle = gr; x.beginPath(); x.ellipse(128, 64, 15.5, 21, 0, 0, 7); x.fill();
    const t = new T.CanvasTexture(c); const m = new T.Mesh(new T.SphereGeometry(.0118, 28, 20), new T.MeshBasicMaterial({ map: t })); m.matrixAutoUpdate = false; scena.add(m); return m; });
  function metteOcchio(i, M, l) { const G = A.G.occ, s = l === 'R' ? -1 : 1, m = M.occ, p = RIG.punto(m, G), u = [0,1,2].map(j => m[j*4]), v = [0,1,2].map(j => m[j*4+1]), w = [0,1,2].map(j => m[j*4+2]);
    /* la faccia u=0.5 della sfera di three guarda +x */
    occhi[i].matrix.set(u[0], v[0], w[0]*s, p[0], u[1], v[1], w[1]*s, p[1], s*u[2], s*v[2], w[2], s*p[2], 0, 0, 0, 1); occhi[i].matrixWorldNeedsUpdate = true; }
  const vista = { az: 35, el: 5, dist: 4.4, cx: 0, cy: .86, cz: 0 };
  function dim() { const w = canvas.clientWidth, h = canvas.clientHeight, pr = Math.min(2, window.devicePixelRatio || 1); if (canvas.width !== Math.round(w*pr) || canvas.height !== Math.round(h*pr)) { rend.setPixelRatio(pr); rend.setSize(w, h, false); } cam.aspect = w/h; }
  function camera() { const a = vista.az*Math.PI/180, e = vista.el*Math.PI/180, k = cam.aspect < 1 ? 1 : 1; cam.position.set(vista.cx+Math.cos(a)*Math.cos(e)*vista.dist*k, vista.cy+Math.sin(e)*vista.dist*k, vista.cz+Math.sin(a)*Math.cos(e)*vista.dist*k); cam.lookAt(vista.cx, vista.cy, vista.cz); cam.near = Math.max(.02, vista.dist-1.6); cam.far = vista.dist+2.5; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
  let sposta = [0, 0];
  function rendi() { dim(); camera(); if (sposta[0] || sposta[1]) { const w = canvas.clientWidth, h = canvas.clientHeight; cam.setViewOffset(w, h, sposta[0], sposta[1], w, h); } else cam.clearViewOffset(); cam.layers.set(0); rend.clear(); rend.render(scena, cam); }
  /* tocco: si ridisegnano pochi pixel con il numero del pezzo al posto del colore */
  const R = 13, bersaglio = new T.WebGLRenderTarget(R, R, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }), px = new Uint8Array(R*R*4);
  function tocca(x, y) { dim(); camera(); const w = canvas.clientWidth, h = canvas.clientHeight; cam.setViewOffset(w, h, x-R/2+sposta[0], y-R/2+sposta[1], R, R); cam.layers.set(1); rend.setRenderTarget(bersaglio); rend.setClearColor(0, 0); rend.clear(); const pr = rend.getPixelRatio(); rend.render(scena, cam); rend.readRenderTargetPixels(bersaglio, 0, 0, R, R, px); rend.setRenderTarget(null); cam.clearViewOffset(); cam.layers.set(0);
    let mig = null, dm = 1e9; for (let i = 0; i < R; i++) for (let j = 0; j < R; j++) { const o = (j*R+i)*4; if (!px[o+3]) continue; const d = (i-R/2)**2+(j-R/2)**2; if (d < dm) { dm = d; mig = { tipo: px[o], id: Math.floor(px[o+1]), lato: px[o+2] > 127 ? 'R' : 'L' }; } } return mig; }
  /* quanti pixel del muscolo si vedono da un certo punto: serve a scegliere da che parte guardarlo */
  const RC = 72, conto = new T.WebGLRenderTarget(RC, RC, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }), pc = new Uint8Array(RC*RC*4);
  function conta(id, lato, senzaOssa) { tutti.forEach(o => { if (o.renderOrder === 2 && o.userData.osso) o.visible = !senzaOssa; }); cam.aspect = 1; camera(); cam.clearViewOffset(); cam.layers.set(1); rend.setRenderTarget(conto); rend.setClearColor(0, 0); rend.clear(); rend.render(scena, cam); rend.readRenderTargetPixels(conto, 0, 0, RC, RC, pc); rend.setRenderTarget(null); cam.layers.set(0);
    tutti.forEach(o => { o.visible = true; }); let n = 0; for (let o = 0; o < pc.length; o += 4) if (pc[o] === 1 && pc[o+1] === id && (pc[o+2] > 127) === (lato === 'R')) n++; return n; }
  return { mappaTab, conta, LATI, rendi, tocca, vista, cam, comuni, mediani, metteOcchio, occhi, sposta: (x, y) => { sposta = [x, y]; }, rend, scena };
}
radice.DISEGNO = { crea };
})(window);
