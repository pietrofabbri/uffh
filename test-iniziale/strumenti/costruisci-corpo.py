"""Costruisce corpo.js: il corpo dell'omino, gia' vestito e pesato sulle ossa.

Fonte: MakeHuman (https://github.com/makehumancommunity/makehuman), mesh base,
target e pesi, licenza CC0. Uso:
  git clone --depth 1 https://github.com/makehumancommunity/makehuman /tmp/mh
  python3 costruisci-corpo.py /tmp/mh/makehuman/data ../corpo.js     (serve numpy; bpy per le ombre di contatto)
Assi in uscita: +x avanti, +y alto, +z destra; origine nel centro del bacino.
"""
import json, sys, base64, numpy as np
B, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2]
C = dict(coscia=.44, stinco=.42, braccio=.29, avamb=.26, anca=.10, spalla=.18, spalle_y=.46, cav=.08)
V, F, g = [], {}, None
for l in open(B + '3dobjs/base.obj'):
    if l[:2] == 'v ': V.append([float(x) for x in l.split()[1:4]])
    elif l[:2] == 'g ': g = l.split()[1]; F.setdefault(g, [])
    elif l[:2] == 'f ': F[g].append([int(x.split('/')[0]) - 1 for x in l.split()[1:]])
V = np.array(V)
def tgt(n, k):
    for l in open(B + 'targets/macrodetails/' + n + '.target'):
        if l[0] != '#' and l.strip():
            a = l.split(); V[int(a[0])] += k * np.array([float(x) for x in a[1:4]])
for n, k in [('caucasian-male-young', .7), ('african-male-young', .15), ('asian-male-young', .15), ('universal-male-young-averagemuscle-averageweight', .45), ('universal-male-young-maxmuscle-averageweight', .4), ('universal-male-young-averagemuscle-minweight', .15)]: tgt(n, k)
sk = json.load(open(B + 'rigs/default.mhskel')); W = json.load(open(B + 'rigs/default_weights.mhw'))['weights']
testa_mh = lambda n: V[sk['joints'][sk['bones'][n]['head']]].mean(0)
bb = V[sorted({i for f in F['body'] for i in f})]; S = 1.78 / (bb[:, 1].max() - bb[:, 1].min())
anc = testa_mh('upperleg01.L')
conv = lambda p: np.stack([p[..., 2] - anc[2], p[..., 1] - anc[1], -p[..., 0]], -1) * S
J0 = {n: conv(testa_mh(n)) for n in sk['bones']}; P = conv(V); P[:, 1] -= .03
for k in J0: J0[k] = J0[k] - [0, .03, 0]

# ---- ossa nostre <- ossa MakeHuman
MIE = ['bacino', 'lom', 'tor1', 'tor2', 'tor3', 'collo', 'testa'] + [n + l for l in 'RL' for n in ('clav', 'bra1', 'bra2', 'ava1', 'ava2', 'mano', 'cos1', 'cos2', 'sti1', 'sti2', 'piede', 'dita')]
def mia(n):
    l = n[-1] if n[-2:] in ('.L', '.R') else ''
    b = n[:-2] if l else n
    for pre, m in [('root', 'bacino'), ('pelvis', 'bacino'), ('spine05', 'bacino'), ('spine04', 'lom'), ('spine03', 'tor1'), ('spine02', 'tor2'), ('breast', 'tor2'), ('spine01', 'tor3'), ('neck', 'collo')]:
        if b.startswith(pre): return m
    for pre, m in [('clavicle', 'clav'), ('shoulder01', 'clav'), ('upperarm01', 'bra1'), ('upperarm02', 'bra2'), ('lowerarm01', 'ava1'), ('lowerarm02', 'ava2'), ('wrist', 'mano'), ('finger', 'mano'), ('metacarpal', 'mano'), ('upperleg01', 'cos1'), ('upperleg02', 'cos2'), ('lowerleg01', 'sti1'), ('lowerleg02', 'sti2'), ('foot', 'piede'), ('toe', 'dita')]:
        if b.startswith(pre): return m + l
    return 'testa'
nv = len(V); Wm = np.zeros((nv, len(MIE))); Wf = {}
for n, l in W.items():
    j = MIE.index(mia(n))
    for i, w in l: Wm[i, j] += w
    if n.startswith(('finger', 'metacarpal', 'wrist')): Wf[n] = {int(i): w for i, w in l}
Wm /= Wm.sum(1, keepdims=True)

# ---- lunghezze dei segmenti portate a quelle dello scheletro dell'app
nuovi, riposo = {}, {}
u = lambda v: v / np.linalg.norm(v)
T = {}   # osso -> (giuntura vecchia, nuova, asse, fattore lungo l'asse, fattore globale)
ys0 = J0['upperarm01.R'][1]; kt = C['spalle_y'] / ys0
for b in MIE[:5]: T[b] = (np.zeros(3), np.zeros(3), np.array([0, 1., 0]), kt, 1)
nb = J0['neck01']; T['collo'] = T['testa'] = (nb, nb * [1, kt, 1], np.array([0, 1., 0]), 1, 1)
for l, z in (('R', 1), ('L', -1)):
    h, k, a = J0['upperleg01.' + l], J0['lowerleg01.' + l], J0['foot.' + l]
    h2 = np.array([0, -.03, z * C['anca']]); k2 = h2 + u(k - h) * C['coscia']; a2 = k2 + u(a - k) * C['stinco']
    sole = P[[i for i in range(len(bb)) if Wm[i, MIE.index('piede' + l)] > .5], 1].min(); kp = C['cav'] / (a[1] - sole)
    s, e, w = J0['upperarm01.' + l], J0['lowerarm01.' + l], J0['wrist.' + l]
    s2 = np.array([s[0], C['spalle_y'], z * C['spalla']]); e2 = s2 + u(e - s) * C['braccio']; w2 = e2 + u(w - e) * C['avamb']
    sc = J0['clavicle.' + l]; sc2 = sc * [1, kt, 1]
    for b in ('cos1', 'cos2'): T[b + l] = (h, h2, u(k - h), C['coscia'] / np.linalg.norm(k - h), 1)
    for b in ('sti1', 'sti2'): T[b + l] = (k, k2, u(a - k), C['stinco'] / np.linalg.norm(a - k), 1)
    T['piede' + l] = T['dita' + l] = (a, a2, u(a - k), 1, kp)
    T['clav' + l] = (sc, sc2, u(s - sc), np.linalg.norm(s2 - sc2) / np.linalg.norm(s - sc), 1)
    for b in ('bra1', 'bra2'): T[b + l] = (s, s2, u(e - s), C['braccio'] / np.linalg.norm(e - s), 1)
    for b in ('ava1', 'ava2'): T[b + l] = (e, e2, u(w - e), C['avamb'] / np.linalg.norm(w - e), 1)
    T['mano' + l] = (w, w2, u(w - e), 1, .97)
    riposo.update({'anca' + l: h2, 'gin' + l: k2, 'cav' + l: a2, 'sc' + l: sc2, 'spa' + l: s2, 'gom' + l: e2, 'pol' + l: w2})
def porta(b, p):
    o, n, ax, ka, kg = T[b]; d = p - o
    return n + kg * (d + np.outer(d @ ax, ax) * (ka - 1) if d.ndim > 1 else kg * (d + ax * (d @ ax) * (ka - 1)))
P2 = sum(Wm[:, [j]] * porta(b, P) for j, b in enumerate(MIE))
riposo['collo'] = porta('collo', J0['neck01'][None])[0]; riposo['testa'] = porta('testa', J0['head'][None])[0]
for l in 'RL':
    riposo['mtf' + l] = porta('piede' + l, np.mean([J0[f'toe{k}-1.{l}'] for k in (1, 2, 3, 4, 5)], 0)[None])[0]
    M = {k: porta('mano' + l, J0[f'finger{k}-1.{l}'][None])[0] for k in (2, 3, 5)}; w = riposo['pol' + l]
    ax = u(M[3] - w); n = u(np.cross(M[2] - w, M[5] - w)) * (1 if l == 'R' else -1)
    palmo = u(n - ax * (n @ ax)); riposo['manoAsse' + l] = ax; riposo['palmo' + l] = palmo

# ---- mani: due forme in piu', tesa (appoggio) e chiusa (presa)
def ruota(p, o, ax, a):
    d = p - o; return o + d * np.cos(a) + np.cross(ax, d) * np.sin(a) + np.outer(d @ ax, ax) * (1 - np.cos(a))
def mano(l, forma):
    Q = P2.copy(); w0 = {}
    ax, n = riposo['manoAsse' + l], riposo['palmo' + l]
    for k in range(1, 6):
        G = [porta('mano' + l, J0[f'finger{k}-{i}.{l}'][None])[0] for i in (1, 2, 3)]
        tip = porta('mano' + l, conv(V[sk['joints'][sk['bones'][f'finger{k}-3.{l}']['tail']]].mean(0))[None] - [0, .03, 0])[0]; G.append(tip)
        R = np.eye(3); base = G[0].copy(); punti = [base]; trasf = []
        for i in range(3):
            d = u(G[i + 1] - G[i]); cur = R @ d
            if k == 1: lat = u(np.cross(n, cur)); ang = {'tesa': [.0, -.1, -.15], 'chiusa': [.25, .5, .6]}[forma][i]; 
            else:
                lat = u(np.cross(cur, n)); fuori = np.arcsin(np.clip(cur @ n, -1, 1))
                ang = -fuori + (.02 if forma == 'tesa' else 0) if forma == 'tesa' else [1.15, 1.35, .9][i]
                if forma == 'tesa': ang = -fuori
            if k == 1: lat = u(np.cross(cur, u(n * .6 + (G[0] - punti[0]) * 0 + u(np.cross(ax, n)) * (.8 if l == 'R' else -.8) * -1)))
            c, s_ = np.cos(ang), np.sin(ang); K = np.array([[0, -lat[2], lat[1]], [lat[2], 0, -lat[0]], [-lat[1], lat[0], 0]])
            R = (np.eye(3) + s_ * K + (1 - c) * K @ K) @ R
            trasf.append((G[i], punti[-1], R.copy())); punti.append(punti[-1] + R @ (G[i + 1] - G[i]))
        for i, (o, nn, R_) in enumerate(trasf):
            for v, w in Wf[f'finger{k}-{i + 1}.{l}'].items(): Q[v] += w * (nn + R_ @ (P2[v] - o) - P2[v])
    return Q - P2
morfi = {f + l: mano(l, f) for l in 'RL' for f in ('tesa', 'chiusa')}

# ---- superfici: triangoli, suddivisione, taglio netto lungo una funzione
class Sup:
    def __init__(s, p, w, tri, extra=None): s.p, s.w, s.t, s.e = p, w, np.array(tri), extra if extra is not None else np.zeros((len(p), 12))
    def compatta(s):
        us, inv = np.unique(s.t, return_inverse=True); return Sup(s.p[us], s.w[us], inv.reshape(-1, 3), s.e[us])
    def taglia(s, f):   # tiene f(v) > 0
        d = f(s.p); p, w, e = list(s.p), list(s.w), list(s.e); nuovo = {}; tri = []
        def m(a, b):
            k = (min(a, b), max(a, b))
            if k not in nuovo:
                t = d[a] / (d[a] - d[b]); nuovo[k] = len(p); p.append(s.p[a] + t * (s.p[b] - s.p[a])); w.append(s.w[a] + t * (s.w[b] - s.w[a])); e.append(s.e[a] + t * (s.e[b] - s.e[a]))
            return nuovo[k]
        for t in s.t:
            q = []
            for i in range(3):
                a, b = t[i], t[(i + 1) % 3]
                if d[a] > 0: q.append(a)
                if (d[a] > 0) != (d[b] > 0): q.append(m(a, b))
            for i in range(1, len(q) - 1): tri.append([q[0], q[i], q[i + 1]])
        return Sup(np.array(p), np.array(w), tri, np.array(e)).compatta()
    def normali(s):
        n = np.zeros_like(s.p); a, b, c = (s.p[s.t[:, i]] for i in range(3)); fn = np.cross(b - a, c - a)
        for i in range(3): np.add.at(n, s.t[:, i], fn)
        return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    def vicini(s):
        import collections; e = np.vstack([s.t[:, [0, 1]], s.t[:, [1, 2]], s.t[:, [2, 0]]]); return np.vstack([e, e[:, ::-1]])
    def liscia(s, n, k=.5, mu=-.52):
        e = s.vicini(); g = np.bincount(e[:, 0], minlength=len(s.p))[:, None]
        for i in range(n):
            for f in (k, mu): m = np.zeros_like(s.p); np.add.at(m, e[:, 0], s.p[e[:, 1]]); s.p = s.p + f * (m / g - s.p)
        return s
    def suddividi(s):
        p, w, x, nuovo, tri = list(s.p), list(s.w), list(s.e), {}, []
        def m(a, b):
            k = (min(a, b), max(a, b))
            if k not in nuovo: nuovo[k] = len(p); p.append((s.p[a] + s.p[b]) / 2); w.append((s.w[a] + s.w[b]) / 2); x.append((s.e[a] + s.e[b]) / 2)
            return nuovo[k]
        for a, b, c in s.t: ab, bc, ca = m(a, b), m(b, c), m(c, a); tri += [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]
        return Sup(np.array(p), np.array(w), tri, np.array(x))
tria = lambda fs: [t for f in fs for t in ([f[0], f[1], f[2]], [f[0], f[2], f[3]]) if len(set(t)) == 3]
E12 = np.hstack([morfi['tesaR'], morfi['tesaL'], morfi['chiusaR'], morfi['chiusaL']])
corpo = Sup(P2, Wm, tria(F['body']), E12).compatta(); calza = Sup(P2, Wm, tria(F['helper-tights']), E12).compatta()

def lungo(a, b): # posizione lungo il segmento a->b in metri, da a
    return lambda p: (p - riposo[a]) @ u(riposo[b] - riposo[a])
def manica(p): # > 0 fuori dalla manica
    r = np.full(len(p), -1.)
    for l, z in (('R', 1), ('L', -1)):
        m = p[:, 2] * z > .15; d = p - riposo['spa' + l]; ax = u(riposo['gom' + l] - riposo['spa' + l]); raggio = np.linalg.norm(d - np.outer(d @ ax, ax), axis=1)
        r = np.where(m & (((p[:, 1] > .1) & (raggio < .085)) | (np.abs(p[:, 2]) > .31)), lungo('spa' + l, 'gom' + l)(p) - .185, r)
    return r
def scollo(p): # > 0 sopra il colletto
    c = riposo['collo'] + np.array([.012, .012, 0]); d = p - c
    return .5 * (p[:, 1] - c[1] + .5 * (p[:, 0] - c[0]) + .016 - 1.1 * np.maximum(0, np.abs(p[:, 2]) - .055))
def orlo(p):  # > 0 sotto l'orlo dei pantaloni
    return np.max([np.where((p[:, 2] * z > 0) & (p[:, 1] < -.5), lungo('gin' + l, 'cav' + l)(p) - .335, -1) for l, z in (('R', 1), ('L', -1))], 0)
VITA = .03
# prima si suddivide, si liscia e si scosta dal corpo; il taglio viene dopo, cosi' gli orli sono netti
calza = calza.suddividi().liscia(5); largo = lambda k: Sup(calza.p + calza.normali() * k, calza.w, calza.t, calza.e)
fuori = lambda p: np.interp(p[:, 1], [VITA + .03, VITA + .14], [.002, .0105])
maglia = Sup(calza.p + calza.normali() * fuori(calza.p)[:, None], calza.w, calza.t, calza.e).taglia(lambda p: -manica(p)).taglia(lambda p: -scollo(p)).taglia(lambda p: p[:, 1] - VITA - .01)
pant = largo(.0075).taglia(lambda p: VITA + .05 - p[:, 1]).taglia(lambda p: -orlo(p)).taglia(lambda p: .3 - np.abs(p[:, 2]))
pelle = corpo.taglia(lambda p: np.max([manica(p) + .02, np.minimum(scollo(p) + .012, .3 - np.abs(p[:, 2])), orlo(p) + .02], 0))

# capelli corti: cuoio capelluto sollevato dentro l'attaccatura
t0 = riposo['testa']
def attacc(p):
    x, y, z = p[:, 0] - t0[0], p[:, 1] - t0[1], np.abs(p[:, 2]); 
    q = np.interp(x, [-.09, -.03, -.012, .0, .028, .046, .07, .1], [-.03, -.005, .02, .058, .05, .09, .104, .106])
    return np.minimum(y - q, .083 - z + np.maximum(0, y - .075))
capelli = corpo.taglia(lambda p: np.where(p[:, 1] > t0[1] - .08, attacc(p) + .02, -1)).suddividi().liscia(3).taglia(attacc)
att = np.clip(attacc(capelli.p) / .03, 0, 1); capelli.p = capelli.p + capelli.normali() * (.001 + .011 * np.sqrt(att))[:, None]
occhi = Sup(P2, Wm, tria(F['helper-l-eye'] + F['helper-r-eye']), E12).compatta()

# colori per vertice (lineari)
lin = lambda h: np.array([((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4)])
def col(s, h): return np.tile(lin(h), (len(s.p), 1))
cp = col(pelle, 'c98a63'); x, y, z = pelle.p[:, 0] - t0[0], pelle.p[:, 1] - t0[1], np.abs(pelle.p[:, 2])
json_occhio = P2[sorted({i for f in F['helper-r-eye'] for i in f})]; ec = json_occhio.mean(0); ey, ez = ec[1] - t0[1], abs(ec[2])
sop = np.exp(-((y - ey - .0215 + 6 * (z - ez) ** 2 * 1.5) / .0032) ** 2) * (1 / (1 + np.exp(-(z - ez + .021) / .002))) * (1 / (1 + np.exp((z - ez - .023) / .002))) * (x > .06)
cp = cp * (1 - .8 * sop[:, None]) + .8 * sop[:, None] * lin('3a241a')
lab = np.zeros(nv)
for n in W:
    if n.startswith('oris'):
        for i, w in W[n]: lab[i] += w
us = np.unique(np.array(tria(F['body'])))
import itertools
key = {tuple(np.round(P2[i], 7)): lab[i] for i in us}; lv = np.array([key.get(tuple(np.round(q, 7)), 0) for q in pelle.p])
c_occ = col(occhi, 'f3efe8'); r = np.zeros(len(occhi.p))
for s in (1, -1):
    m = occhi.p[:, 2] * s > 0; c = occhi.p[m].mean(0); cav = (occhi.p[m] - c); r[m] = np.hypot(cav[:, 1], cav[:, 2]) + (cav[:, 0] < 0) * 1
c_occ[r < .0068] = lin('4a2c18'); c_occ[r < .0032] = lin('0b0706')
pezzi = [(pelle, cp, 0), (maglia, col(maglia, 'fbf6ea'), 1), (pant, col(pant, '2541a8'), 1), (capelli, col(capelli, '2c1b14'), 2), (occhi, c_occ, 3)]

# ---- mezze giunture: dove due ossa si dividono un vertice entra un osso a meta' angolo
MEZZE = [m + l for l in 'RL' for m in ('mAnca', 'mGin', 'mCav', 'mSpa', 'mGom', 'mPol')]; OSSA = MIE + MEZZE
def mezze(w):
    w = np.hstack([w, np.zeros((len(w), len(MEZZE)))])
    for l in 'RL':
        for m, A, D in [('mAnca', ['bacino'], ['cos1', 'cos2']), ('mGin', ['cos1', 'cos2'], ['sti1', 'sti2']), ('mCav', ['sti2'], ['piede']), ('mSpa', ['clav'], ['bra1', 'bra2']), ('mGom', ['bra1', 'bra2'], ['ava1', 'ava2']), ('mPol', ['ava2'], ['mano'])]:
            ia = [OSSA.index(x if x == 'bacino' else x + l) for x in A]; id_ = [OSSA.index(x + l) for x in D]
            a, d = w[:, ia].sum(1), w[:, id_].sum(1); k = np.minimum(a, d)
            fa = np.where(a > 1e-9, 1 - k / np.maximum(a, 1e-9), 1); fd = np.where(d > 1e-9, 1 - k / np.maximum(d, 1e-9), 1)
            w[:, ia] *= fa[:, None]; w[:, id_] *= fd[:, None]; w[:, OSSA.index(m + l)] += 2 * k
    return w
pos, nor, colr, bi, bw, idx, gruppi, ex, off = [], [], [], [], [], [], [], [], 0
for s, c, m in pezzi:
    n = s.normali(); w = mezze(s.w); o = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, o, 1); ww /= ww.sum(1, keepdims=True)
    q = np.floor(ww * 255 + .5); q[:, 0] += 255 - q.sum(1)
    pos.append(s.p); nor.append(n); colr.append(c); bi.append(o); bw.append(q); idx.append(s.t + off); gruppi.append([sum(len(i) for i in idx[:-1]) * 3, len(s.t) * 3, m]); ex.append(s.e); off += len(s.p)
pos, nor, colr, bi, bw, idx, ex = map(np.vstack, (pos, nor, colr, bi, bw, idx, ex))
# ombra di contatto (ascelle, pieghe, collo): si moltiplica nel colore. Serve bpy; senza, il corpo resta piu' piatto
try:
    import bpy
    from mathutils import Vector as Ve
    from mathutils.bvhtree import BVHTree
    bv = BVHTree.FromPolygons(pos.tolist(), idx.reshape(-1, 3).tolist()); rn = np.random.default_rng(4); K = 40
    for i in range(len(pos)):
        d = rn.normal(size=(K, 3)); d = d / np.linalg.norm(d, axis=1, keepdims=True) * .97 + nor[i]; o_ = Ve(pos[i] + nor[i] * 1.5e-3); ap = 0
        for x in d: h = bv.ray_cast(o_, Ve(x).normalized(), .16)[3]; ap += 1 if h is None else h / .16
        colr[i] = colr[i] * (.42 + .58 * min(1, ap / K * 1.06)) ** np.array([.75, 1.15, 1.25])
except ImportError: print('senza bpy: niente ombra di contatto')
b64 = lambda a, t: base64.b64encode(a.astype(t).tobytes()).decode()
Q = 25000; mor = {}
for k, n in enumerate(['tesaR', 'tesaL', 'chiusaR', 'chiusaL']):
    e = ex[:, k * 3:k * 3 + 3]; i = np.where(np.abs(e).max(1) > 1e-5)[0]; mor[n] = dict(i=b64(i, '<u2'), d=b64(np.round(e[i] * Q), '<i2'))
assert len(pos) < 65536
json.dump(dict(licenza='Corpo derivato da MakeHuman, CC0', Q=Q, n=len(pos), ossa=OSSA, riposo={k: [round(float(x), 5) for x in v] for k, v in riposo.items()}, gruppi=gruppi, pos=b64(np.round(pos * Q), '<i2'), nor=b64(np.round(nor * 127), 'i1'), col=b64(np.clip(np.round(np.power(np.clip(colr, 0, 1), 1 / 2.2) * 255), 0, 255), 'u1'), bi=b64(bi, 'u1'), bw=b64(bw, 'u1'), idx=b64(idx.reshape(-1), '<u2'), morfi=mor), open('/tmp/bake/c.json', 'w'))
open(OUT, 'w').write('// GENERATO da strumenti/costruisci-corpo.py. Corpo derivato da MakeHuman (CC0).\nvar CORPO_MESH = ' + open('/tmp/bake/c.json').read() + ';\nif (typeof module !== "undefined") module.exports = CORPO_MESH;\n')
print(len(pos), 'vertici', len(idx), 'triangoli', {k: v.round(3).tolist() for k, v in riposo.items() if k[-1] == 'R' or k in ('collo', 'testa')}, 'occhio', ey, ez, ec[0] - t0[0])
