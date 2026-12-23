"""The five friends, as photographed."""
from cyc import *
def head(H, skin, white=(.93, .92, .89), nose=(.86, .13, .24), tongue=(.80, .10, .26), lining=(.030, .002, .006), pile=230000, open_=1.0, look=(0, 0), pupil=.47, brow=None, lash=False, tilt=(0, 0, 0), ear=(.80, .06, .17), lids=None, lidcol=None):
    """Head parts in one frame; returned as (mesh, material, fuzz...) and put on stage by place()."""
    S = []; m = mesh(H.f, (-1.15, -1.0, -.95), (1.15, 1.15, 1.05), .022, 2); p = m['p']; ins = H.inside(p); m['c'] = np.ones_like(p) * V(*skin) * (1 + .05 * fbm(p, 1.6, 3))[:, None]; ck = sum(np.exp(-(((p[:, 0] - x * H.mw * .92) / .20) ** 2 + ((p[:, 1] - H.my - H.rise - .13) / .15) ** 2)) for x in (-1, 1)) * (p[:, 2] > 0) * .32; m['c'] = m['c'] * (1 - ck[:, None]) + V(.80, .20, .13) * ck[:, None]
    ang = (1 - open_) * .56; piv = V(0, H.my + .02, H.zb); J = H.jaw(p); R_ = rx(-ang)
    def shut(q, w): return q + ((q - piv) @ R_.T + piv - q) * w[:, None]
    skinm = dict(m); k = ins < .5; tri = k[m['i']].sum(1) >= 2; a = dict(p=shut(p, J), n=m['n'], i=m['i'][tri], c=m['c']); b = dict(p=shut(p, J), n=m['n'], i=m['i'][~tri], c=m['c'] * 0 + V(*lining)); a = normals(a); a['c'] = m['c']; S.append(('skin', a, 1.0 - ins)); S.append(('lining', b, None))
    ym = H.my + .02; fl = lambda x, z: ym + (H.lens(x / (.62 + .38 * np.clip((z - H.zb) / (H.zf - H.zb), 0, 1)))[1] - ym) * np.clip((z - H.zb) / (H.zf - H.zb), 0, 1.2) ** .85
    def tg(q): z = q[:, 2]; L = ell(np.stack([q[:, 0], z * 0, z], 1), (0, 0, H.zf * .22), (.27, 1, H.zf * .52)); t = fl(q[:, 0] * .4, z) + .045 + .02 * ss(.1, .28, np.abs(q[:, 0])) - .035 * np.exp(-(q[:, 0] / .018) ** 2) * ss(H.zf * .75, H.zf * .3, z); return smax(L, np.abs(q[:, 1] - t) - .028, .03)
    t = mesh(tg, (-.45, -.95, H.zb), (.45, .2, H.zf + .1), .020, 2); t['p'] = shut(t['p'], np.ones(len(t['p']))); t['c'] = np.ones_like(t['p']) * V(*tongue); S.append(('tongue', t, None))
    r, sx, sy = H.o.get('nose', (.155, 1, 1)); S[0] = (S[0][0], S[0][1], S[0][2] * (np.linalg.norm(S[0][1]['p'] - H.noseat, axis=1) > r * .62)); nf = lambda q: ell(q, H.noseat + V(0, 0, r * .45), (r * sx, r * sy, r * .95)); n = mesh(nf, tuple(H.noseat - .45), tuple(H.noseat + .5), .020, 2); n['c'] = np.ones_like(n['p']) * V(*nose); S.append(('nose', n, None))
    for s, nm in ((-1, 'L'), (1, 'R')):
        c, er = H.E[nm]; ry_ = H.o.get('ery', 1.0); al = s * H.o.get('slant', .10); q = np.linspace(0, 6.283, 25)[:-1]; W = np.concatenate([np.stack([c[0] + np.cos(q) * er * k, c[1] + np.sin(q) * er * k, q * 0 + 1.5], 1) for k in (.35, .7, 1.0)])   # glue the eye flat across the curve of the face
        for _ in range(90): W[:, 2] -= np.maximum(H.shell(W) * .7, 0)
        m_ = W.mean(0); N = np.linalg.svd(W - m_)[2][2]; N = N * np.sign(N[2]); c = m_ + N * (np.max((W - m_) @ N) - .035); F = np.stack([norm(np.cross(V(0, 1, 0), N)), np.cross(N, norm(np.cross(V(0, 1, 0), N))), N], 1) @ rz(al); dep = er * .40; e = None; e = sphere(1.0, a=48, b=20, z0=0); e = move(e, s=(er, er * ry_, dep)); e['c'] = np.ones_like(e['p']) * V(*white); e = move(e, c + N * .012, F); S.append(('eye', e, None))
        q = np.linspace(0, 2 * np.pi, 49)[:-1]; ring = tube(np.stack([np.cos(q) * er * 1.02, np.sin(q) * er * ry_ * 1.02, q * 0 + .006], 1), .010 + .012 * ss(.1, .95, np.sin(q)), 8, close=True); ring['c'] = np.ones_like(ring['p']) * .012; S.append(('rim', move(ring, c + N * .012, F), None))
        lx, ly = look; pr = er * pupil; ox, oy = np.clip(-s * .12 + lx, -.45, .45) * er, np.clip(-.03 + ly, -.42, .42) * er; pu = sphere(1.0, a=48, b=8, z0=.0); q2 = pu['p'][:, :2] * pr + V(ox, oy); hz = lambda x: dep * np.sqrt(np.clip(1 - (x[:, 0] / er) ** 2 - (x[:, 1] / er / ry_) ** 2, 0, 1)); pu['p'] = np.c_[q2, hz(q2) + .0035 + .004 * pu['p'][:, 2]]; pu = normals(pu); pu['c'] = np.full_like(pu['p'], .004); S.append(('pupil', move(pu, c + N * .012, F), None))
        l = (S[0][1]['p'] - c) @ F; S[0] = (S[0][0], S[0][1], S[0][2] * (np.hypot(l[:, 0] / er, l[:, 1] / er / ry_) > 1.0))
        if lids is not None:   # a fleece lid glued over the top of the ball
            cut = lids if np.isscalar(lids) else lids[0 if s < 0 else 1]; l = sphere(1.0, a=64, b=30, z0=0); k = l['p'][:, 1] > cut + .10 * (l['p'][:, 0] * s) ; l['i'] = l['i'][k[l['i']].all(1)]; l['p'] = l['p'] * V(er * 1.05, er * ry_ * 1.05, dep * 1.16) + V(0, 0, .012); l = normals(l); l['c'] = np.ones_like(l['p']) * V(*(lidcol or skin)) * .92; l = move(l, c + N * .012, F); S.append(('lid', l, k * 1.0))
        ex, ey, r_ = ear; ef = lambda q: smax(ell(q, (s * (ex + .06), ey, -.10), (r_ * .95, r_ * 1.05, r_ * .55)), -ell(q, (s * (ex + .10), ey, .02), (r_ * .55, r_ * .62, r_ * .30)), .05); er_ = mesh(ef, (min(s * (ex - .3), s * (ex + .4)), ey - .4, -.45), (max(s * (ex - .3), s * (ex + .4)), ey + .4, .3), .024, 2); er_['c'] = np.ones_like(er_['p']) * V(*skin) * .97; S.append(('skin', er_, np.ones(len(er_['p']))))
    return S
SK = {}
def place(S, fz):
    """Puts parts on stage with their pile."""
    M = dict(skin=mat('skin', attr='col', rough=.92, sheen=.15, sss=.12), lid=mat('lid', attr='col', rough=.92, sheen=.15, sss=.12), lining=mat('lining', attr='col', rough=1, spec=.05), tongue=mat('tongue', attr='col', rough=.85, sheen=.2, sss=.15), nose=mat('nose', attr='col', rough=.9, sheen=.2, sss=.15), tooth=mat('tooth', attr='col', rough=.18, spec=.5, sss=.25, coat=.4), real=mat('real', attr='col', rough=.42, spec=.4, sss=.25), eye=mat('eye', attr='col', rough=.42, spec=.35, sss=.10), rim=mat('rim', (.010, .008, .008), rough=.9), pupil=mat('pupil', (.002, .002, .002), rough=.6, spec=.02), fib=mat('fib', attr='col', rough=.85, spec=.15))
    k = 0
    for n, m, keep in S:
        obj(m, M[n], n); k += 1
        if n in fz or n == 'lid': d, L, r = fz.get(n) or fz['skin']; A = np.linalg.norm(np.cross(m['p'][m['i'][:, 1]] - m['p'][m['i'][:, 0]], m['p'][m['i'][:, 2]] - m['p'][m['i'][:, 0]]), axis=1).sum() / 2; fuzz(m, d * A, L, r, M['fib'], k, keep)
    return M
def xf(S, C, R_): return [(n, move(m, C, R_), k) for n, m, k in S]

def lapels(r0=.30, r1=.52, y=2.60, gap=.34, k=80, drop=.17, z=.03):
    """A shirt collar: stands up at the neck and folds over."""
    t = np.linspace(gap, 2 * np.pi - gap, k) + np.pi / 2; q = np.linspace(0, 1, 14); u = np.abs(np.linspace(-1, 1, k)); P = []
    for a, b in zip(t, u): pt = b ** 6; yy = np.interp(q, [0, .30, .42, 1], [-.03, .10, .10, -drop - .10 * pt]); rr = np.interp(q, [0, .30, .42, 1], [r0, r0 + .02, r0 + .06, r1 + .05 * pt]); P.append(np.stack([np.cos(a) * rr, y + yy + .02 * np.sin(a * 3) * q, np.sin(a) * rr * .92 + z], 1))
    P = np.array(P).reshape(-1, 3); m = normals(dict(p=P, n=P * 0, i=quads(k, 14))); m['c'] = np.ones_like(P); return m
FUR = dict(skin=(105000, .0135, .00085), nose=(110000, .012, .0009), tongue=(30000, .008, .0008))
class Rig:
    """A head on its stick: builds it, places it, and keeps what the wig maker needs."""
    def __init__(R, H, skin, C, roll=-.10, yaw=0, nod=0, bad=(), **k):
        g = lambda n, d: float(O.get(n, d)); R.H, R.skin = H, V(*skin); S = head(H, skin, open_=g('open', k.pop('open_', 1)), look=(g('lx', 0), g('ly', 0)), pupil=g('pu', k.pop('pupil', .46)), **k)
        if int(O.get('bad', 0)): S += [('tooth', m, None) for _, m, _b in H.teeth(**dict(dict(n=10, c=(.80, .72, .50), size=.088), **dict(bad)))] + [('real', m, None) for _, m, _b in H.fingers((.62, .30, .20))]
        R.C = V(*C); R.R = ry(g('yaw', yaw)) @ rx(g('nod', nod)) @ rz(g('roll', roll)); place(xf(S, R.C, R.R), FUR); log('head')
    def put(R, G): return G @ R.R.T + R.C
    def add(R, m, mt, n='o', fz=None, seed=5):
        m = move(m, R.C, R.R); obj(m, mt, n)
        if fz: fuzz(m, *fz, bpy.data.materials['fib'], seed)
    def cap(R, line, c): R.add(mesh(lambda q: smax(smax(R.H.shell(q) - .028, -(line(q) + .01), .04), -.62 - q[:, 1], .03), (-1.1, -.75, -1), (1.1, 1.2, 1), .04, 1), mat('cap', c, rough=1), 'cap')
    def brows(R, tint, y=.305, x=(.12, .42), arch=.05, tilt=0, n=900, L=.07, w=.0022, th=.011, lift=.30):
        hm = hairmat('brow', tint=tint, rough=.4)
        for s in (-1, 1): g = np.random.default_rng(8 + s); u = g.uniform(0, 1, n); X = s * (x[0] + (x[1] - x[0]) * u); Yb = R.H.o['eye'][1] + y + arch * np.sin(np.pi * (.12 + .85 * u)) + tilt * (u - .5) + g.normal(0, th, n); Q = onto(R.H.shell, np.stack([X, Yb, X * 0 + .8], 1), 10); N = norm(grad(R.H.shell, Q)); d = norm(V(s, .12, 0) + N * lift + g.normal(0, .14, (n, 3))); t = np.linspace(0, 1, 5); l = L * g.uniform(.6, 1.2, n)[:, None]; curves(R.put(np.stack([Q + d * l * a - N * .014 * a * a for a in t], 1)), w, hm, name='brow')
    def specs(R, r=.27, col=(.02, .02, .025), w=.018, sq=0, rough=.25, metal=0):
        """Glasses that sit on the nose."""
        P = []; E = [R.H.E[n][0] for n in 'LR']; z = max(e[2] for e in E) + .20; y = E[0][1] - .01; X = max(abs(E[0][0]), r + .035); q = np.linspace(0, 2 * np.pi, 65)[:-1]; e = 1 / (1 + sq * 1.6)
        for s in (-1, 1): c, d = np.cos(q), np.sin(q); P.append(tube(np.stack([s * X + r * np.sign(c) * np.abs(c) ** e, y + r * .92 * np.sign(d) * np.abs(d) ** e, z - .10 * np.abs(s * X + r * c) ** 2 * 1.2], 1), w, 10, close=True)); a = V(s * (X + r), y + .04, z - .12 * (X + r) ** 2); P.append(tube(np.stack([a, a + V(s * .06, .01, -.12), V(s * (R.H.o['w'] + .02), y + .02, .0)]), w * .8, 8))
        t = np.linspace(-1, 1, 9); P.append(tube(np.stack([t * (X - r), y + .06 + .05 * (1 - t * t), z + 0 * t], 1), w, 8)); m = join([dict(k, c=np.ones_like(k['p'])) for k in P]); g = mat('specs', col, rough=rough, spec=.5, coat=.6); g.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = metal; R.add(m, g, 'specs')
def arms(pose, k=1.0):
    P = dict(down=lambda s: [V(s * .50, 2.20, 0), V(s * .88, 1.66, .10), V(s * .70, 1.32, .55)], wave=lambda s: [V(s * .50, 2.20, 0), V(s * .98, 1.80, .16), V(s * 1.20, 2.32, .46)], clasp=lambda s: [V(s * .50, 2.18, 0), V(s * .86, 1.62, .12), V(s * .34, 1.50, .66)], point=lambda s: [V(s * .50, 2.20, 0), V(s * .92, 1.80, .20), V(s * .84, 2.44, .52)])
    D = dict(down=lambda s: V(-s * .30, -.62, .75), wave=lambda s: V(s * .22, .95, .15), clasp=lambda s: V(-s * .95, .12, .25), point=lambda s: V(-s * .08, .98, .20)); return {s: (P[n](s), D[n](s), n) for s, n in zip((-1, 1), pose)}
class Body:
    def __init__(B, A, skin, wide=1.0, hunch=0):
        B.A = {s: a[0] for s, a in A.items()}; B.wide = wide; w = wide
        B.torso = lambda p: smin(smin(ell(p, (0, 1.85, .0), (.58 * w, .62, .40 * w)), ell(p, (0, 1.20, .02), (.60 * w, .60, .46 * w)), .3), smin(cap(p, (-.42, 2.24, 0), (.42, 2.24, 0), .17), cap(p, (0, 2.2, 0), (0, 2.75, .03), .235), .10), .12); B.arm = lambda p: np.minimum(chain(p, B.A[-1], [.150, .125, .108], .05), chain(p, B.A[1], [.150, .125, .108], .05)); B.mesh = mesh(lambda p: smax(smin(B.torso(p), B.arm(p), .06), .72 - p[:, 1], .02), (-1.6, .6, -.9), (1.6, 3, 1.0), .05, 2)
        rod = mat('rod', (.02, .02, .022), rough=.35, spec=.5)
        for s, (a, D, n) in A.items():
            W = a[2] + norm(a[2] - a[1]) * .03; hf, lo, hi = mitt(W, D, s, .92, .10 if n in ('wave',) else .35); k = mesh(hf, lo, hi, .024, 2); k['c'] = np.ones_like(k['p']) * V(*skin); obj(k, bpy.data.materials['skin'], 'hand'); fuzz(k, 115000, .0135, .00085, bpy.data.materials['fib'], 30 + s); obj(tube(np.stack([W + V(0, -.04, -.02), W + V(s * .06, -1.4, -.25), W + V(s * .10, -3.0, -.4)]), .013, 8), rod, 'rod')
    def end(B, p, o): return np.max([np.where(np.linalg.norm(p - B.A[s][2], axis=1) < .32, (p - B.A[s][2]) @ norm(B.A[s][2] - B.A[s][1]) + o, -9) for s in (-1, 1)], 0)
    def under(B, mt, st=None, off=.035, colr=None):
        f = lambda p: B.torso(p) - off; m = normals(mesh(f, (-1, .8, -.8), (1, 2.85, .8), .03, 2)); m['i'] = m['i'][~((m['p'][:, 1] < .82) | ((np.hypot(m['p'][:, 0], m['p'][:, 2] - .02) < .30) & (m['p'][:, 1] > 2.62)))[m['i']].any(1)]; m['c'] = np.ones_like(m['p']) if colr is None else colr(m['p'])
        if st: m['st'] = st(m['p'])
        obj(m, mt, 'under'); B.und = m; return m
    def rib(B, mt, r=.27, w=.048, y=2.60, st=None):
        c = np.linspace(0, 2 * np.pi, 60)[:-1]; m = tube(np.stack([np.cos(c) * r, y + .02 * np.sin(c), np.sin(c) * r + .03], 1), w, 12, close=True); m['c'] = np.ones_like(m['p'])
        if st is not None: m['st'] = np.full(len(m['p']), st)
        obj(m, mt, 'rib')
    def coat(B, mt, off=.075, gap=(.17, .27), bottom=.80, thick=.018, bend=.10, stiff=5, shut=False, flare=0, ease=-.12, cuff=.07, neck=.36, colr=None):
        f = lambda p: smin(B.torso(p) - off - flare * ss(1.9, .8, p[:, 1]), B.arm(p) - off + .005, .10); cut = lambda q: (q[:, 1] < bottom) | (B.end(q, cuff) > 0) | ((np.hypot(q[:, 0], q[:, 2] - .02) < neck) & (q[:, 1] > 2.52)) | ((not shut) & (np.abs(q[:, 0]) < gap[0] + (gap[1] - gap[0]) * ss(2.5, 1.0, q[:, 1])) & (q[:, 2] > 0)); pn = lambda p: np.maximum(ss(2.40, 2.50, p[:, 1]) * (np.abs(p[:, 0]) < .62), ss(-.12, -.05, B.end(p, cuff - .01)) * .8)
        return drape(f, B.mesh, (-1.65, .6, -1.0), (1.65, 2.85, 1.05), pn, .036, int(O.get('fr', 26)), ease, stiff, bend, 'coat', mt, colr, thick, open_=cut, extra=[B.und] if hasattr(B, 'und') else [])
    def collar(B, mt, th=.022, **k): q = obj(lapels(**k), mt, 'collar'); z = q.modifiers.new('t', 'SOLIDIFY'); z.thickness = th
def buttons(mt, pts, r=.05):
    for p, n in pts: m = move(sphere(1.0, a=24, b=10), V(*p), frame(norm(V(*n))), s=(r, r, r * .38)); m['c'] = np.ones_like(m['p']); obj(m, mt, 'btn')
def surf(m, x, y):
    k = np.argmin(np.hypot(m['p'][:, 0] - x, m['p'][:, 1] - y) + 9 * (m['p'][:, 2] < 0)); return m['p'][k], m['n'][k]
def braid(a, b, n=9, w=.075, sag=.10, k=90, out=(0, 0, 0)):
    """Three ropes over and under."""
    t = np.linspace(0, 1, k); ax = (V(*a) * (1 - t)[:, None] + V(*b) * t[:, None]) + V(*out) * np.sin(np.pi * t)[:, None]; G = []
    for j in range(3): ph = n * 2 * np.pi * t / 2 + j * 2 * np.pi / 3; q = w * (1 - .25 * t); G.append(ax + np.stack([np.cos(ph) * q, 0 * t, np.sin(2 * ph) * q * .55], 1))
    return np.array(G)
cream = (.92, .80, .52)
# ================================================================ the friends
def bang():
    SK_ = (.80, .40, .20); H = Mup((0, 0, 0), w=.80, h=.75, d=.66, jowl=1.05, my=-.13, mw=.69, rise=.15, D=.60, eye=(.255, .225, .212), nose=(.145, 1.0, 1.0), ny=.045, cheek=.03, lump=.006, lip=.035, ery=.93, slant=-.16); R = Rig(H, SK_, (0, 3.28, .10))
    line = lambda q: q[:, 1] - np.where(q[:, 2] > -.05, .585 + .04 * np.cos(q[:, 0] * 4), .585 - 1.8 * (-.05 - q[:, 2])) + .10 * ss(.45, .75, np.abs(q[:, 0]))
    Q, N = H.scalp(lambda q: line(q) > 0, 1150, 5); G = R.put(ringlets(Q, N, .040, .066, 5.2, 72, 3, lean=V(0, .16, .05), hang=.40, taper=.05)); hm = hairmat('hair', tint=(.36, .045, .006), rough=.26, rand=.3); wig(G, 46, .0014, .0042, .0035, hm, 4); wig(G[np.random.default_rng(4).choice(len(G), 500)], 7, .0010, .022, .030, hm, 6); R.cap(line, (.10, .020, .004)); R.brows((.16, .030, .006), y=.285); log('wig')
    B = Body(arms(('down', 'wave')), SK_); jm = mat('jersey', attr='col', rough=.9, sheen=.12, tex='jersey', scale=1.4, bump=.30, mix=.7, bands=[(0, cream), (.5, (.80, .07, .045))]); B.under(jm, lambda p: p[:, 1] / .23 + .01 * fbm(p, 2, 2)); B.rib(jm, st=.75); sm = mat('shirt', (.055, .33, .72), rough=.88, sheen=.10, tex='denim', scale=1.6, bump=.45, mix=.8); B.coat(sm); B.collar(sm)
def band():
    """Rules. A long, tidy, slightly too smooth man."""
    SK_ = (.86, .56, .36); H = Mup((0, 0, 0), w=.62, h=.92, d=.60, jowl=1.0, my=-.30, mw=.52, rise=.06, D=.46, eye=(.215, .20, .165), nose=(.110, .85, 1.75), ny=-.02, cheek=.012, lump=.005, lip=.030, ery=1.0, slant=.0); R = Rig(H, SK_, (0, 3.42, .08), roll=.05, lids=(.18, .18), pupil=.40, nose=(.84, .30, .22), ear=(.62, .06, .15), bad=dict(n=8, size=.080))
    line = lambda q: q[:, 1] - np.where(q[:, 2] > -.02, .60 + .10 * (q[:, 0] + .18) ** 2, .60 - 1.9 * (-.02 - q[:, 2])) + .14 * ss(.42, .60, np.abs(q[:, 0])); px = -.24
    Q, N = H.scalp(lambda q: line(q) > 0, 5200, 7); fl = lambda p, n: np.stack([np.where(p[:, 0] < px, -1.0, 1.0) * 1.0, .0 * p[:, 0] - .15, -.35 + 0 * p[:, 0]], 1); G = H.comb(Q, N, fl, .52, 0, 0, .030, 12, .10, 7, .95, .15, .35); hm = hairmat('hair', tint=(.020, .011, .007), rough=.20, rand=.1); wig(R.put(G), 26, .0015, .010, .0035, hm, 4); R.cap(line, (.012, .008, .006)); R.brows((.02, .012, .008), y=.27, x=(.09, .36), arch=.015, tilt=.02, n=1300, L=.06); R.specs(.215, (.03, .012, .008), .017, .9)
    g = np.random.default_rng(5); n = 1500; u = g.uniform(-1, 1, n); Q = onto(H.shell, np.stack([u * .25, H.my + .085 - .03 * u * u + g.normal(0, .010, n), u * 0 + .8], 1), 10); N = norm(grad(H.shell, Q)); d = norm(V(1, 0, 0) * np.sign(u)[:, None] * (.35 + .5 * np.abs(u))[:, None] + V(0, -.45, 0) + N * .30 + g.normal(0, .10, (n, 3))); t = np.linspace(0, 1, 5); curves(R.put(np.stack([Q + d * .085 * a for a in t], 1)), .0021, hm, name='tache'); log('wig')
    B = Body(arms(('down', 'point')), SK_, .92); wm = mat('white', (.86, .86, .82), rough=.8, tex='linen', scale=1.8, bump=.2, mix=.6); B.under(wm); B.collar(wm, r1=.44, gap=.12, drop=.12); tm = mat('tie', (.55, .03, .04), rough=.6, sheen=.3, tex='brush', scale=2, bump=.2, mix=.4)
    p0, _ = surf(B.und, 0, 2.42); T = [mesh(lambda q: box(q, tuple(p0 + V(0, .02, .05)), (.062, .065, .045), .03), tuple(p0 - .2), tuple(p0 + .25), .018, 2)]
    y = np.linspace(2.36, 1.10, 40); w = np.interp(y, [1.10, 1.22, 2.36], [.004, .125, .055]); z = np.array([surf(B.und, 0, a)[0][2] for a in y]) + .035; P = np.stack([np.stack([w * s, y, z - .02 * abs(s) ** 2], 1) for s in np.linspace(-1, 1, 9)], 1).reshape(-1, 3); T.append(normals(dict(p=P, n=P * 0, i=quads(40, 9)[:, ::-1])))
    for m in T: m['c'] = np.ones_like(m['p']); q = obj(m, tm, 'tie'); z_ = q.modifiers.new('t', 'SOLIDIFY'); z_.thickness = .02
    tw = mat('tweed', (.33, .24, .15), rough=.92, sheen=.15, tex='tweed', scale=1.5, bump=.5, mix=.9); B.coat(tw, .080, (.20, .36), thick=.026, bend=.5, stiff=9); B.collar(tw, r0=.36, r1=.62, gap=.42, y=2.56, drop=.24, th=.03)
def nubi():
    """Love. Everybody's best friend; the braids are somebody's real hair."""
    SK_ = (.90, .52, .40); H = Mup((0, 0, 0), w=.86, h=.72, d=.68, jowl=1.0, my=-.14, mw=.60, rise=.21, D=.50, eye=(.285, .215, .228), nose=(.105, 1.1, .85), ny=.02, cheek=.06, lump=.006, lip=.035, ery=1.06, slant=.12); R = Rig(H, SK_, (0, 3.24, .10), roll=.12, pupil=.56, nose=(.92, .22, .20), ear=(.86, .0, .13), bad=dict(n=11, size=.070, c=(.86, .80, .66)))
    line = lambda q: q[:, 1] - np.where(q[:, 2] > -.02, .52 + .10 * np.abs(q[:, 0]), .50 - 1.6 * (-.02 - q[:, 2])) + .22 * ss(.45, .80, np.abs(q[:, 0])); hm = hairmat('hair', tint=(.74, .40, .075), rough=.24, rand=.22)
    Q, N = H.scalp(lambda q: line(q) > 0, 6000, 7); at_ = lambda p: np.stack([np.sign(p[:, 0]) * .90, p[:, 0] * 0 + .06, p[:, 0] * 0 - .06], 1); fl = lambda p, n: norm(at_(p) - p) * 1.2; G = H.comb(Q, N, fl, lambda q: np.linalg.norm(at_(q) - q, axis=1) * 1.05, 0, 0, .040, 14, .0, 7, .9, .06, .30); wig(R.put(G), 22, .0015, .010, .004, hm, 4); R.cap(line, (.30, .16, .04)); R.brows((.42, .20, .035), y=.32, x=(.14, .40), arch=.06, n=600)
    # fringe
    Q, N = H.scalp(lambda q: (line(q) > -.02) & (line(q) < .16) & (q[:, 2] > .15) & (np.abs(q[:, 0]) < .55), 420, 9); G = H.comb(Q, N, lambda p, n: V(0, -1, .1) + V(1, 0, 0) * (p[:, 0] * .5)[:, None], .27, .010, .6, .055, 10, .2, 9, .7, .12, .4); wig(R.put(G), 60, .0014, .012, .006, hm, 9)
    rb = mat('ribbon', (.86, .04, .10), rough=.35, sheen=.4, spec=.5)
    for s in (-1, 1):
        G = braid((s * .90, .04, -.02), (s * 1.02, -1.02, .22), 7, .078, out=(s * .10, 0, .04)); wig(R.put(G), 420, .0014, .024, .006, hm, 12 + s, tip=.9); e = G[:, -1].mean(0); g = np.random.default_rng(3); t = np.linspace(0, 1, 10); tl = np.stack([e + V(s * .02, -.22, .02) * a + g.normal(0, .05, (30, 3)) * a for a in t], 1); wig(R.put(tl), 40, .0014, .010, .008, hm, 21)
        for c in (V(s * .90, .04, -.02), e):
            for u in (-1, 1): q = np.linspace(0, 2 * np.pi, 50)[:-1]; m = tube(np.stack([c[0] + u * (.085 - .085 * np.cos(q)), c[1] + .065 * np.sin(q) * np.sin(q / 2) + .03, c[2] + .085 + .0 * q], 1), .020, 10, close=True, flat=2.4); m['c'] = np.ones_like(m['p']); R.add(m, rb, 'bow')
            m = move(sphere(.045), c + V(0, .03, .09)); m['c'] = np.ones_like(m['p']); R.add(m, rb, 'knot')
    log('wig'); B = Body(arms(('clasp', 'clasp')), SK_, .96); gm = mat('gingham', (1.0, .55, .62), rough=.85, sheen=.1, tex='gingham', scale=1.0, bump=.25, mix=1.0); wm = mat('white', (.88, .87, .84), rough=.8, tex='linen', scale=1.8, bump=.2, mix=.6); B.coat(gm, .060, shut=True, thick=.016, bend=.06, flare=.10, ease=-.10, neck=.34); B.collar(wm, r1=.56, gap=.08, drop=.16)
def chuk():
    """Knowledge. Knows everything; has never once asked."""
    SK_ = (.27, .105, .045); H = Mup((0, 0, 0), w=.78, h=.88, d=.70, jowl=.92, my=-.26, mw=.60, rise=.13, D=.54, eye=(.262, .10, .200), nose=(.165, 1.15, .90), ny=-.09, cheek=.03, lump=.008, lip=.035, ery=1.0, slant=-.05); R = Rig(H, SK_, (0, 3.36, .10), roll=-.04, pupil=.34, nose=(.44, .10, .07), ear=(.78, -.04, .19), bad=dict(n=9, size=.086, c=(.86, .74, .42)))
    hm = hairmat('hair', tint=(.88, .87, .84), rough=.36, rand=.05); Q, N = H.scalp(lambda q: (q[:, 1] > -.26) & (q[:, 1] < .40 - .5 * ss(-.2, .3, q[:, 2])) & ((np.abs(q[:, 0]) > .50) | (q[:, 2] < -.2)) & (q[:, 2] < .16), 620, 5); g = np.random.default_rng(3); n = len(Q); d = norm(N * 1.0 + V(0, .35, -.05) + g.normal(0, .28, (n, 3))); t = np.linspace(0, 1, 26); L = g.uniform(.22, .46, n)[:, None]; e = g.normal(0, .5, (n, 3)); G = np.stack([Q + d * L * a + e * L * a * a * .45 + .022 * np.sin(a * 11 + e * 9) * a for a in t], 1); wig(R.put(G), 90, .0013, .022, .022, hm, 4, tip=1.5)
    R.brows((.88, .87, .84), y=.27, x=(.10, .42), arch=.05, tilt=.05, n=1300, L=.13, th=.020, lift=.7); R.specs(.265, (.72, .50, .16), .014, 0, .18, 1.0); n = 2600; u = g.uniform(-1, 1, n); Q = onto(H.shell, np.stack([u * .30, H.my + .085 - .02 * u * u + g.normal(0, .016, n), u * 0 + .8], 1), 10); N = norm(grad(H.shell, Q)); d = norm(V(1, 0, 0) * np.sign(u)[:, None] * (.3 + .7 * np.abs(u))[:, None] + V(0, -.35, 0) + N * .55 + g.normal(0, .16, (n, 3))); t = np.linspace(0, 1, 6); curves(R.put(np.stack([Q + d * .15 * a + V(0, .03, 0) * a * a for a in t], 1)), .0020, hm, name='tache'); log('wig')
    B = Body(arms(('point', 'down')), SK_, 1.04); ym = mat('ysh', (.90, .60, .08), rough=.85, tex='linen', scale=1.6, bump=.25, mix=.7); B.under(ym); B.collar(ym, r1=.45, gap=.14, drop=.12); bm = mat('bow', (.06, .40, .30), rough=.6, sheen=.3); p0, _ = surf(B.und, 0, 2.44); p0 = p0 + V(0, .03, .07)
    for u in (-1, 1): f = lambda q: smax(ell(q, tuple(p0 + V(u * .15, 0, 0)), (.155, .115, .05)), -(ell(q, tuple(p0 + V(u * .15, 0, .06)), (.09, .05, .04))), .02); m = mesh(f, tuple(p0 - .36), tuple(p0 + .36), .020, 2); m['c'] = np.ones_like(m['p']); obj(m, bm, 'bow')
    m = move(sphere(1.0), p0, s=(.050, .062, .055)); m['c'] = np.ones_like(m['p']); obj(m, bm, 'bow'); lm = mat('labcoat', (.90, .91, .92), rough=.8, tex='linen', scale=1.3, bump=.3, mix=.5); o, d = B.coat(lm, .085, (.19, .30), thick=.018, bend=.16); B.collar(lm, r0=.35, r1=.62, gap=.42, y=2.56, drop=.26, th=.024)
def yeong():
    """Death. Always dozing off. Knits something that has no end."""
    SK_ = (.72, .56, .50); H = Mup((0, 0, 0), w=.82, h=.70, d=.64, jowl=1.12, my=-.20, mw=.64, rise=.07, D=.42, eye=(.270, .17, .195), nose=(.125, 1.2, 1.0), ny=-.02, cheek=.05, lump=.022, lip=.030, ery=.96, slant=.16); R = Rig(H, SK_, (0, 3.12, .16), roll=-.07, nod=.05, lids=(-.02, .10), pupil=.42, nose=(.62, .30, .32), tongue=(.52, .16, .24), ear=(.86, -.06, .20), bad=dict(n=9, size=.082, c=(.62, .52, .30), gone=(1, 3, 6)))
    hm = hairmat('hair', tint=(.62, .62, .66), rough=.30, rand=.10); line = lambda q: q[:, 1] - np.where(q[:, 2] > -.02, .47 + .06 * q[:, 0] ** 2, .47 - 1.7 * (-.02 - q[:, 2])) + .14 * ss(.50, .80, np.abs(q[:, 0])); top = V(0, .86, -.12)
    Q, N = H.scalp(lambda q: line(q) > 0, 5200, 7); G = H.comb(Q, N, lambda p, n: norm(top - p) * 1.3, lambda q: np.linalg.norm(top - q, axis=1) * 1.0, .010, 1.0, .045, 13, -.15, 7, .85, .10, .3); wig(R.put(G), 24, .0014, .012, .006, hm, 4); R.cap(line, (.22, .22, .24)); t = np.linspace(0, 1, 120); K = []
    for j in range(5): a = t * 2 * np.pi * 2.1 + j * 1.26; r = .20 * np.sin(np.pi * (.12 + .80 * t)) ** .7 + .03; K.append(np.stack([np.cos(a) * r, .90 + .30 * t, -.12 + np.sin(a) * r], 1))
    wig(R.put(np.array(K)), 900, .0014, .038, .005, hm, 5); Q, N = H.scalp(lambda q: (line(q) > -.02) & (line(q) < .10), 60, 9); G = ringlets(Q, N, .030, .06, 3, 40, 3, hang=.7); wig(R.put(G), 7, .0012, .008, .012, hm, 6); R.brows((.62, .62, .66), y=.25, x=(.12, .40), arch=.06, tilt=-.07, n=420); R.specs(.20, (.62, .48, .24), .011, .15, .2, 1.0); log('wig')
    B = Body(arms(('clasp', 'clasp')), SK_, 1.06); fm = mat('floral', (1.0, .96, .96), rough=.85, tex='floral', scale=.9, bump=.2, mix=1.0); B.under(fm, off=.045); B.collar(mat('lace', (.88, .85, .78), rough=.85, tex='waffle', scale=2.4, bump=.6, mix=.8), r1=.50, gap=.10, drop=.13); km = mat('knit', (.42, .20, .52), rough=.95, sheen=.25, tex='knit', scale=1.1, bump=.8, mix=.9); o, d = B.coat(km, .100, (.18, .30), thick=.045, bend=.6, stiff=6, neck=.40); fuzz(d, 90000, .028, .0008, mat('kf', (.42, .20, .52), rough=.9), 9, up=.6)
ALL = ['band', 'nubi', 'bang', 'chuk', 'yeong']
def group():
    X = dict(band=(-1.72, .16, -1.15), nubi=(-1.62, -.62, .35), bang=(0, 0, .55), chuk=(1.70, .12, -1.10), yeong=(1.66, -.62, .30))
    for n in ALL:
        k = set(bpy.data.objects); [bpy.data.materials.remove(m) for m in list(bpy.data.materials) if m.users == 0]; [setattr(m, 'name', m.name + '_' ) for m in bpy.data.materials]; globals()[n](); log('=====', n)
        for o in set(bpy.data.objects) - k: o.location = mathutils.Vector(Y(V(*X[n])[None])[0])
if __name__ == '__main__':
    globals()[sys.argv[1]](); log('built'); px = int(O.get('px', 700)); z = float(O.get('z', 9.0)); y = float(O.get('y', 2.95)); studio((float(O.get('cx', 0)), y + float(O.get('cy', .25)), z), (0, y, 0), float(O.get('lens', 95)), (px, int(px * float(O.get('asp', 1)))), int(O.get('spp', 64))); shoot(sys.argv[2])
