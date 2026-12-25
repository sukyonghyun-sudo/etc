"""New heads on old shoulders: one piece of fleece without a seam, lips that roll inwards, lids like shaved velour, brows of rolled felt, a tongue with two lobes.
usage: python tools/heads.py game/3d [who ...]      once, after tools/wig.py (the hair throws its shade on the new face); then hulls.mjs, pack.py, weigh.py
What is kept of the old head: the eyeballs, the cap under the hair, hats, glasses, ribbons and flowers."""
import sys, json, base64, zlib
D, WHO = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu']; sys.argv = sys.argv[:1] + ['x']
from live import *
from pack import un as unz
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from sky import Sky
F = np.dtype([('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)])
z_ = lambda x: base64.b64encode((lambda c: c.compress(x) + c.flush())(zlib.compressobj(9, zlib.DEFLATED, -15))).decode()
def load(J): a = np.frombuffer(unz(J['v']), F).copy(); return a, np.frombuffer(unz(J['i']), '<u2' if J['verts'] < 65536 else '<u4').reshape(-1, 3).astype(int)
def pieces(a, ix): _, w = np.unique(a['p'], axis=0, return_inverse=True); w = w.ravel(); e = w[ix]; n = w.max() + 1; return connected_components(coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 2]])), (n, n)), False)[1][w]
def thin(m, tris, keep=None):
    """Fewer triangles where nothing happens: keep is how precious each point is, 0 to 1."""
    me = bpy.data.meshes.new('t'); me.from_pydata([tuple(q) for q in Y(m['p'])], [], [tuple(int(v) for v in t) for t in m['i']]); x = bpy.data.objects.new('t', me); col.objects.link(x)
    if keep is not None:
        g = x.vertex_groups.new(name='g')
        for lv in range(11): s_ = np.flatnonzero(np.round((1 - keep) * 10).astype(int) == lv); g.add([int(v) for v in s_], max(lv / 10, .0), 'REPLACE')
    d = x.modifiers.new('d', 'DECIMATE'); d.ratio = tris / len(m['i'])
    if keep is not None: d.vertex_group = 'g'; d.vertex_group_factor = 1.0
    e = x.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = arrays(e.to_mesh()); e.to_mesh_clear(); bpy.data.objects.remove(x); return q
def tidy(m, f):   # the same surface, and the normals of the thing itself
    m['n'] = norm(grad(f, m['p'])); fn = np.cross(m['p'][m['i'][:, 1]] - m['p'][m['i'][:, 0]], m['p'][m['i'][:, 2]] - m['p'][m['i'][:, 0]])
    if (fn * m['n'][m['i'][:, 0]]).sum() < 0: m['i'] = m['i'][:, ::-1]
    return m
def sheet(P, close=False):   # a grid of points, R x C
    R_, C_ = P.shape[:2]; m = dict(p=P.reshape(-1, 3), i=quads(R_, C_)); return normals(m)
def eyes(H, g):   # half ping-pong balls let into the fleece; see tools/street.py
    E = []; r = g['er']; ery = g['ery']
    for sd, nm in ((-1, 'L'), (1, 'R')):
        c, r = H.E[nm]; q = np.linspace(0, 6.283, 25)[:-1]; W = np.concatenate([np.stack([c[0] + np.cos(q) * r * k, c[1] + np.sin(q) * r * k, q * 0 + 1.6], 1) for k in (.35, .7, 1.0)])
        for _ in range(90): W[:, 2] -= np.maximum(H.shell(W) * .7, 0)
        m_ = W.mean(0); N = np.linalg.svd(W - m_)[2][2]; N = N * np.sign(N[2]); N = norm(N + V(0, 0, .25)); c = m_ + N * (np.max((W - m_) @ N) - .026); X = norm(np.cross(V(0, 1, 0), N)); Fr = np.stack([X, np.cross(N, X), N], 1) @ rz(sd * g['slant']); E.append(dict(sd=sd, c=c, F=Fr, r=r, ry=r * ery, dep=r * .62))
    return E
def rim(H, e, a, k=1.0):   # where the ball comes out of the fleece, seen from its own middle; a = 0 is the outer corner
    d = np.stack([np.cos(a) * e['sd'], np.sin(a)], 1); lo, hi = np.zeros(len(a)), np.full(len(a), 1.0); at = lambda t: np.stack([d[:, 0] * e['r'] * np.sqrt(1 - t * t), d[:, 1] * e['ry'] * np.sqrt(1 - t * t), t * e['dep']], 1) * k @ e['F'].T + e['c']
    for _ in range(18): t = (lo + hi) / 2; out = H.shell(at(t)) > 0; hi = np.where(out, t, hi); lo = np.where(out, lo, t)
    return at(hi), hi
CUT = dict(bang=dict(mw=.645, er=.180), nubi=dict(er=.182), band=dict(er=.172, pear=.26), chuk=dict(er=.166), yeong=dict(er=.174), nugu=dict(mw=.625, er=.178, pear=.24, D=.22), dani=dict(), oks=dict())
SIT = dict(bang=(-.17, .07, .9), nubi=(-.13, .06, .45), band=(-.15, .07, .25), chuk=(-.15, .07, .8), yeong=(-.15, .06, .6), nugu=(-.18, .07, .9), dani=(0, 0, 0), oks=(0, 0, 0))   # and how much of that the collar follows
TONE = dict(bang=((.72, .59, .74), (.70, .33, .30)), nubi=((.74, .66, .24), (.60, .27, .06)), nugu=((.68, .62, .57), (.54, .62, .60)), band=((.93, .86, .82), (.67, .55, .67)), chuk=((.92, .90, .88), (.58, .47, .50)), yeong=((.90, .625, .600), (.98, .60, .64)), dani=((1, 1, 1), (1, 1, 1)), oks=((1, 1, 1), (1, 1, 1)))   # against the photograph: tone.py
LOOK = dict(   # lid: how far down it hangs (1 = a sliver, 0 = half shut); none: none. lash: how many. brow: half length, thickness
    bang=dict(lid=None, lash=0, brow=(.125, .0265)), nubi=dict(lid=None, lash=5, brow=(.108, .0235)), band=dict(lid=.60, lash=0, brow=(.130, .0325)), chuk=dict(lid=.36, lash=0, brow=None), yeong=dict(lid=None, lash=5, brow=(.115, .0205)), nugu=dict(lid=.30, lash=0, brow=(.128, .0305)), dani=dict(lid=.44, lash=0, brow=(.120, .0225)), oks=dict(lid=.36, lash=5, brow=(.118, .0150)))
def taper(H):
    """Lips that run out to a point: a mouth with blunt corners cannot shut without leaving a step in the cheek."""
    def lens(x): u = x / H.mw; a = np.abs(u); up = H.my + H.rise * np.minimum(a, 1.15) ** 2.2 + H.tilt * u; return up, up - H.D * np.where(a < 1, (1 - np.minimum(a, 1) ** 3.0) ** .86, (1 - a) * .8)
    H.lens = lens; return H
def thumb(H, p, ang):
    """How far the jaw takes each point: the lower lip exactly to the upper one, nothing at the corners, and the cheek under them gives way over a good distance."""
    x, y, z = p.T; g = np.clip((z - H.zb) / (H.zf - H.zb), 0, 1.25); u = x / (.62 + .38 * np.minimum(g, 1)); up, lo = H.lens(u); ym = H.my + .02; q = g ** .85; U, L = ym + (up - ym) * q, ym + (lo - ym) * q; r = np.maximum(z - H.zb, .06); a = np.abs(u) / H.mw
    need = np.where(a < 1, np.clip((np.arctan2(U - ym, r) - np.arctan2(L - ym, r)) / ang * 1.03, 0, 1), 0); under = need + (1 - need) * ss(.02, .42 + .24 * ss(.55, 1.1, a), L - y) * (1 - .40 * ss(.9, 1.5, a)); wall = need * np.clip((U - y) / np.maximum(U - L, 1e-3), 0, 1)
    return np.where(y < L, under, np.where(y < U, wall, 0)) * ss(-.35, .15, z - H.zb) * ss(-1.25, -.75, y)
def cutting(n):
    """The plan of the head with the corrections of this file."""
    H, C, R, g = plan(n); k = CUT[n]; g = dict(g); g.update(mw=k.get('mw', g['mw']), er=k.get('er', g['er']), D=k.get('D', g['D'])); H = Mup((0, 0, 0), w=g['w'], h=g['h'], d=g['d'], jowl=g['jowl'], my=g['my'], mw=g['mw'], rise=g['rise'], D=g['D'], eye=(g['ex'], g['ey'], g['er']), nose=g['nose'], ny=g['ny'], cheek=g['cheek'], lump=g['lump'], lip=.055, zb=-.18); g['pear'] = k.get('pear', 0); return taper(H), C, R, g
def build(n, H, g, dye):
    """dye: colours (as they are drawn) of skin, nose, ear, lid, brow. Returns parts with p, n, i, c, fur, st, jaw, m ('fleece' or 'mouth')."""
    o = []; L_ = LOOK[n]; E = eyes(H, g); my, mw, zf, zb = H.my, H.mw, H.zf, H.zb; rng_ = np.random.default_rng(3)
    def seg(p, a, b): ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(p - a - t[:, None] * ab, axis=1), t
    def shell(p):   # the shell the wig sits on, with a lip rolled over a cord and the fold a smile leaves in the cheek
        s = H.shell(p); gp = H.gape(p); s = s - .018 * np.exp(-(np.maximum(gp, 0) / .045) ** 2) * ss(.10, .35, p[:, 2])
        for sd in (-1, 1):
            a = V(sd * mw * .985, my + H.rise * .92 + .012, 0); a[2] = H.front(a[0], a[1]); b = V(sd * mw * 1.075, my + H.rise * 1.15 + .095, 0); b[2] = H.front(b[0], b[1]); d, t = seg(p, a, b); s = s + .019 * (1 - .85 * t) * np.exp(-(d / .038) ** 2); d2 = np.linalg.norm(p - (b + V(-sd * .13, .03, .03)), axis=1); s = s - .012 * np.exp(-(d2 / .11) ** 2)
        return s
    hollow = lambda p: np.maximum(H.gape(p), np.abs(p[:, 0]) - .50 - .80 * ss(-.05, .25, p[:, 2]))   # at the back its corners must not come out below the ears
    f = lambda p: smax(shell(p), -hollow(p), .060)
    m = mesh(f, (-1.15, -1.25, -1), (1.15, 1.3, 1.1), .0205, 3); p = m['p']; de = np.min([np.abs(np.linalg.norm(((p - e['c']) @ e['F'])[:, :2] / V(e['r'], e['ry']), axis=1) - 1) * e['r'] + 3 * (p[:, 2] < .2) for e in E], 0); gp = np.abs(hollow(p)) + (p[:, 2] < .05); keep = np.clip(np.maximum.reduce([.96 * ss(.09, .02, de), .92 * ss(.10, .02, gp), .45 * (p[:, 2] > .0), .10 + 0 * gp]), 0, 1); m = thin(m, 16500, keep); m['p'] = onto(f, m['p'], 2); m = tidy(m, f); p = m['p']; gp = hollow(p); ins = H.inside(p); lx = np.abs(p[ins > .5, 0]).max(); st = ins * (1 - ss(.90, .98, np.abs(p[:, 0]) / lx))
    de = np.min([np.where(p[:, 2] > .2, np.linalg.norm(((p - e['c']) @ e['F'])[:, :2] / V(e['r'], e['ry']), axis=1) - 1, 9) * e['r'] for e in E], 0); fur = (1 - .80 * ss(.055, .0, gp)) * (.03 + .97 * ss(.004, .085, de)); blot = 1 + .05 * fbm(p, 1.3, 3) + .03 * noise(p, 4.5, 9); C = dye['skin'] * blot[:, None]
    nr = np.linalg.norm((p - H.noseat) / V(1, 1, 1.4), axis=1); warm = .55 * np.exp(-(np.maximum(nr - g['nose'][0], 0) / .13) ** 2) + .45 * np.exp(-(np.maximum(de, 0) / .055) ** 2) * (p[:, 2] > .2) + .35 * np.exp(-(np.maximum(gp, 0) / .07) ** 2); C = C * (1 - warm[:, None] * V(.05, .20, .24)); ang = float(np.arctan2(H.D * 1.02, zf - zb)); o.append(dict(m, c=C, fur=fur, st=st, jaw=thumb(H, p, ang), cloth='fleece', tag='skin'))
    # the tongue: a pad of foam under felt, glued to the floor of the mouth
    ym = my + .02; fl = lambda x, z: ym + (H.lens(x / (.62 + .38 * np.clip((z - zb) / (zf - zb), 0, 1)))[1] - ym) * np.clip((z - zb) / (zf - zb), 0, 1.2) ** .85; tw = mw * .47; zc, zl = zf * .17, zf * (.41 if H.D < .45 else .365)
    zr = zc - (zb + .13 * (zf - zb)); zl = zl * 1.04
    def pad(x, z):   # cut like a heart: a wide round tip, two round lobes at the back and a cleft between them
        a = np.abs(x); u = lambda cx, rx, rz: np.sqrt(((a - cx) / rx) ** 2 + ((z - zc) / rz) ** 2) - 1; return smin(u(0, tw, np.where(z > zc, zl, zr * .50)) * tw, u(tw * .485, tw * .515, zr) * tw * .515, .030)
    def tg(q): x, y, z = q.T; d = pad(x, z); t = np.clip(1 + d / (tw * .52), 0, 1); fold = np.exp(-(x / (.014 + .020 * ss(zc + zl * .5, zc - zr, z))) ** 2) * ss(zc + zl * .80, zc - zr * .2, z); top = fl(x * .45, z) + .002 + .058 * np.sqrt(1 - t ** 2.4) - .046 * fold; return smax(smax(y - top, d, .032), fl(x * .45, z) - .06 - y, .02)
    t = mesh(tg, (-.5, -1.2, zb + .04), (.5, .3, zf + .05), .019, 2); t = tidy(thin(t, 1700), tg); x, y, z = t['p'].T; rim_ = np.clip(1 + pad(x, z) / (tw * .30), 0, 1); o.append(dict(t, c=np.ones_like(t["p"]) * V(.565, .135, .175) * (1 + .20 * rim_ ** 2 - .42 * np.exp(-(x / .017) ** 2) * ss(zc + zl * .85, zc, z))[:, None], fur=np.zeros(len(x)), st=np.zeros(len(x)), jaw=np.ones(len(x)), cloth='mouth', tag='tongue'))
    # nose
    r, sx, sy = g['nose']; o_ = H.noseat + V(0, 0, r * .50); pear = lambda q: o_ + (q - o_) / np.stack([1 - g['pear'] * np.clip((q[:, 1] - o_[1]) / (r * sy), -1.1, 1.1) - g['pear'] * .12, np.ones(len(q)), 1 - .7 * g['pear'] * np.clip((q[:, 1] - o_[1]) / (r * sy), -1.1, 1.1)], 1); nf = lambda q: ell(pear(q), o_, (r * sx, r * sy, r * .88)) * .8 + .006 * noise(q, 5, 3); k = mesh(nf, tuple(H.noseat - .6), tuple(H.noseat + .7), .026, 2); k = tidy(thin(k, 1500), nf); k = cut_(k, H.shell(k['p']) > -.05); o.append(dict(k, c=dye['nose'] * (1 + .06 * noise(k['p'], 5, 2))[:, None] * (1 - .16 * ss(.10, -.02, H.shell(k['p'])))[:, None], fur=np.ones(len(k['p'])) * (.55 + .45 * ss(.0, .07, H.shell(k['p']))), cloth='fleece', tag='nose'))
    # ears
    ax, ay, ar = g['ears']
    for sd in (-1, 1): ef = lambda q: smax(ell(q, (sd * (ax + .07), ay, -.08), (ar * .82, ar * 1.05, ar * .55)), -ell(q, (sd * (ax + .10), ay, .06), (ar * .45, ar * .62, ar * .32)), .05); k = mesh(ef, (min(sd * (ax - .3), sd * (ax + .45)), ay - .4, -.45), (max(sd * (ax - .3), sd * (ax + .45)), ay + .4, .3), .026, 2); k = tidy(thin(k, 900), ef); k = cut_(k, H.shell(k['p']) > -.06); q = np.linalg.norm((k['p'] - V(sd * (ax + .10), ay, .06)) / ar, axis=1); o.append(dict(k, c=dye['ear'] * (1 - np.exp(-(q / .55) ** 2)[:, None] * V(.16, .30, .34)), fur=np.ones(len(q)) * .85, cloth='fleece', tag='ear'))
    for e in E:
        sd, r, ry, dep = e['sd'], e['r'], e['ry'], e['dep']; put = lambda P: P @ e['F'].T + e['c']
        k = sphere(1.0, a=60, b=24, z0=-.42); k = dict(p=put(k['p'] * V(r, ry, dep)), n=norm((k['n'] / V(r, ry, dep)) @ e['F'].T), i=k['i']); k = outward(k, e['c']); o.append(dict(k, c=np.ones_like(k['p']), fur=np.zeros(len(k['p'])), cloth='eye', tag='ball'))
        a = np.linspace(0, 2 * np.pi, 65)[:-1]; P, _ = rim(H, e, a, 1.0); k = tube(P + norm(grad(H.shell, P)) * .0005, .0046, 7, close=True); k = normals(dict(p=k['p'], i=k['i'])); k = outward_tube(k, np.r_[P, P[:1]], 8); o.append(dict(k, c=np.ones_like(k['p']) * dye['skin'] * V(.26, .20, .20), fur=np.zeros(len(k['p'])), cloth='fleece', tag='gasket'))
        # the pupil: a drop of black enamel
        pr = r * .395; a, q = np.linspace(0, 2 * np.pi, 49), np.r_[np.linspace(0, .86, 5), .95, 1.0]; ox, oy = np.clip(-sd * .16 + g['look'][0], -.5, .5) * r, np.clip(-.02 + g['look'][1], -.45, .45) * r; X, Y_ = ox + np.outer(q, np.cos(a)) * pr, oy + np.outer(q, np.sin(a)) * pr; Z = dep * np.sqrt(np.clip(1 - (X / r) ** 2 - (Y_ / ry) ** 2, 0, 1)) + .0015 + .0085 * np.sqrt(np.clip(1 - q[:, None] ** 4, 0, 1)); k = sheet(np.stack([X, Y_, Z], -1)); k['p'] = put(k['p']); k = outward(k, e['c']); o.append(dict(k, c=np.ones_like(k['p']) * .012, fur=np.zeros(len(k['p'])), cloth='mouth', tag='pupil'))
        if L_['lid'] is not None:   # the lid: a cap of shaved velour with a turned edge
            cut = L_['lid']; w = 1.075; u = np.linspace(-1, 1, 41); tilt = -.10 * sd; en = [next((x_ for x_ in np.linspace(.2, .995, 240) * r * w if ry * w * np.sqrt(1 - (x_ / (r * w)) ** 2) <= cut * ry + tilt * x_ * k_ + .0015), r * w * .995) for k_ in (-1, 1)]; X0 = np.where(u < 0, u * en[0], u * en[1]); ye = np.clip(cut * ry + tilt * X0, -ry * w, ry * w); lim = ry * w * np.sqrt(np.clip(1 - (X0 / (r * w)) ** 2, 0, 1)); ye = np.minimum(ye, lim * .995); rows = []
            surf_ = lambda x, y, s_: np.stack([x, y, dep * s_ * 1.03 * np.sqrt(np.clip(1 - (x / (r * s_)) ** 2 - (y / (ry * s_)) ** 2, 0, 1))], -1)
            rows += [surf_(X0 * .955, np.maximum(ye, -9) * .955 + .012, 1.01), surf_(X0 * .975, ye * .975 + .002, 1.035), surf_(X0 * .99, ye * .99 - .003, 1.06)] + [surf_(X0, ye + (lim - ye) * v, w + .012 * np.sin(np.pi * min(v * 3, 1))) for v in (.02, .08, .16, .26, .38, .52, .66, .80, .91, .98)]
            k = sheet(np.stack(rows)); k['p'] = put(k['p']); k = outward(k, e['c'] - e['F'][:, 2] * .1); v = np.repeat(np.arange(len(rows)), 41); o.append(dict(k, c=dye['lid'] * (1 - .30 * (v < 2) + .05 * noise(k['p'], 9, 4))[:, None], fur=np.where(v < 3, .03, .10), cloth='fleece', tag='lid'))
        if L_['lash']:   # a strip of black felt along the edge of the eye, and a few lashes snipped out of its end
            a = np.linspace(2.95, -.12, 40); P, _ = rim(H, e, a, 1.012); O_ = norm(P - e['c']); P = P + norm(grad(H.shell, P)) * .006 + O_ * .002; th = np.interp(np.linspace(0, 1, 40), (0, .12, .5, .86, 1), (.0015, .0060, .0105, .0135, .0040)); k = tube(P, th, 9, up=tuple(O_[20])); k = normals(dict(p=k['p'], i=k['i'])); k = outward_tube(k, P, 10); o.append(dict(k, c=np.ones_like(k['p']) * .0085, fur=np.full(len(k['p']), .05), cloth='fleece', tag='lashline'))
            for j, a_ in enumerate(np.linspace(-.02, .92, L_['lash'])):
                b_, _ = rim(H, e, np.array([a_]), 1.012); b_ = b_[0]; out = norm((np.cos(a_) * sd * 1.0) * e['F'][:, 0] + (np.sin(a_) * .85 + .12) * e['F'][:, 1] + .42 * e['F'][:, 2]); ln = .066 * (1 - .20 * abs(j - 1.6) / 2) * rng_.uniform(.93, 1.07); up = e['F'][:, 1]; t_ = np.linspace(0, 1, 9)[:, None]; P = b_ + norm(grad(H.shell, b_[None]))[0] * .008 + out * ln * t_ + (up * .55 + e['F'][:, 2] * .10 + e['F'][:, 0] * sd * rng_.normal(0, .08)) * ln * t_ ** 2 * .95; k = tube(P, .0088 * (1 - t_[:, 0] ** 1.9) ** .8 + .0014, 7); k = normals(dict(p=k['p'], i=k['i'])); k = outward_tube(k, P, 8); o.append(dict(k, c=np.ones_like(k['p']) * .0085, fur=np.full(len(k['p']), .03), cloth='fleece', tag='lash'))
    if L_['brow'] and dye.get('brow') is not None:
        hl, th = L_['brow']
        for (c0, ax_, bow, sd), cl in dye['brow']:   # felt rolled between two fingers
            u = np.sin(np.linspace(-np.pi / 2, np.pi / 2, 31)); Q = c0 + np.outer(u * hl, ax_) + np.outer(bow * (hl / .1) ** 2 * (1 - u * u), np.cross(V(0, 0, 1), ax_) * np.sign(np.cross(V(0, 0, 1), ax_)[1])); Q[:, 2] = 1.2; Q = onto(H.shell, np.stack([Q[:, 0], Q[:, 1], [H.front(x, y) for x, y in Q[:, :2]]], 1), 3); N = norm(grad(H.shell, Q)); t_ = th * np.sqrt(np.clip(1 - np.abs(u) ** 3.2, 0, 1)) * (1 - .14 * u * sd) * (1 + .05 * np.sin(u * 7 + sd)) + .0006; k = tube(Q + N * (.010 + .35 * t_)[:, None], t_, 13); k = normals(dict(p=k['p'], i=k['i'])); k = outward_tube(k, Q + N * (.010 + .35 * t_)[:, None], 14); o.append(dict(k, c=cl * (1 + .10 * noise(k['p'], 14, 6))[:, None], fur=np.full(len(k['p']), .16), cloth='fleece', tag='brow'))
    return o, E
def bow(o, s):
    """A satin ribbon: wound round the bunch, tied in front, two loops and two tails."""
    out = []; ax_ = norm(V(s * .88, .46, .06)); e1 = norm(np.cross(ax_, V(0, 0, 1))); e2 = np.cross(ax_, e1); q = np.linspace(0, 2 * np.pi, 41); w = np.linspace(-1, 1, 4)
    out.append(sheet(np.stack([o + ax_ * (.015 + .034 * k) + (np.outer(np.cos(q), e1) + np.outer(np.sin(q), e2)) * (.090 + .006 * (1 - k * k)) for k in w], 1)))
    c = V(s * .815, .575, .085) + V(0, 0, .045); Z = norm(V(-s * .10, .22, .95)); X = norm(np.cross(V(0, 1, 0), Z)); X = norm(X + V(0, .16 * s, 0)); Y_ = np.cross(Z, X)
    for u in (-1, 1):
        a = np.linspace(0, 2 * np.pi, 33); L = .148 if u > 0 else .136; P = c + np.outer(u * (.5 - .5 * np.cos(a)) * L, X) + np.outer(.034 * np.sin(a) * (.4 + .6 * np.sin(a / 2)), Z) + np.outer(.012 * (.5 - .5 * np.cos(a)), Y_); hw = .013 + .030 * np.sin(a / 2) ** .8
        out.append(sheet(np.stack([P + np.outer(hw * k, Y_) + np.outer(-.008 * k * k * np.sin(a / 2), Z) for k in w], 1)))
        t = np.linspace(0, 1, 15); P = c + np.outer(u * .085 * t ** .8, X) - np.outer(.150 * t, Y_) + np.outer(.012 * np.sin(t * 5 + u) - .035 * t, Z); T = X * .9 + Y_ * .3 * u
        out.append(sheet(np.stack([P + np.outer(.012 + .014 * t, T) * k - np.outer(.016 * np.abs(k) * (t > .98), Y_) for k in w], 1)))
    k = sphere(1.0, a=16, b=10); out.append(normals(dict(p=c + (k['p'] * V(.024, .030, .022)) @ np.stack([X, Y_, Z]) + Z * .012, i=k['i']))); return out
def cap(H):
    """A flat cap of heavy tweed: a full crown that hangs over the visor, eight gathers at the band, a covered button, one row of stitches."""
    vis = lambda x, z: .640 - .235 * (x / .80) ** 2 - .16 * np.maximum(np.hypot(x, z) - .62, 0) - .03 * x; out_ = lambda th: .70 + .345 * np.clip(np.cos(np.clip(th * 1.28, -1.57, 1.57)), 0, 1) ** .75
    def f(p):
        x, y, z = p.T; th = np.arctan2(x, z + .02); r_ = np.hypot(x, z + .02); q = p - np.stack([.035 * ss(.7, 1.05, y), 0 * x, 0 * x], 1)
        cr = smin(ell(q, (0, .755, -.06), (.885, .355, .90)), ell(q, (0, .790, .40), (.755, .245, .56)), .10); low = .600 - .20 * (x / .80) ** 2 * ss(-.5, .3, z) - .10 * ss(.1, -.8, z); cr = smax(cr, low - y, .07)
        cr = cr + .0075 * np.sin(th * 19 + 2 * np.sin(th * 3)) * np.exp(-((y - low - .06) / .075) ** 2) - .013 * noise(q, 2.1, 4) - .006 * noise(q, 5.0, 8) + .010 * np.exp(-(np.abs(x - .02) / .012) ** 2) * ss(.75, .95, y)
        v_ = smax(np.abs(y - vis(x, z)) - .0265 + .010 * ss(.09, .0, out_(th) - r_), r_ - out_(th), .035); v_ = smax(v_, .12 - z, .05); return smin(cr, v_, .014)
    m = mesh(f, (-1.02, .20, -1.08), (1.02, 1.22, 1.12), .027, 2); keep = np.clip(.25 + .75 * ss(.10, .02, np.abs(m['p'][:, 1] - vis(m['p'][:, 0], m['p'][:, 2]))) * (m['p'][:, 2] > .1), 0, 1); m = thin(m, 7000, keep); m['p'] = onto(f, m['p'], 2); m = tidy(m, f); m = cut_(m, H.shell(m['p']) > -.03); parts = [dict(m, c=np.ones_like(m['p']) * (1 + .10 * noise(m['p'], 1.8, 5))[:, None], fur=np.zeros(len(m['p'])), cloth='tweed', tag='cap')]
    b = sphere(1.0, a=18, b=9, z0=-.1); top = onto(f, V(.035, 1.3, -.06)[None], 25)[0]; parts.append(normals(dict(p=(b['p'] @ np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]]).T) * V(.050, .026, .050) + top, i=b['i']))); parts[-1] = dict(outward(parts[-1], top - V(0, .05, 0)), c=np.ones_like(parts[-1]['p']) * .9, fur=np.zeros(len(parts[-1]['p'])), cloth='tweed', tag='cap')
    P_, N_, I_ = [], [], []; n0 = 0
    for a in np.linspace(-1.02, 1.02, 41):   # the row of stitches, a finger from the edge
        for_ = lambda a_: (lambda r_: V(np.sin(a_) * r_, 0, np.cos(a_) * r_ - .02))(out_(a_) - .050); u = np.linspace(-.013, .013, 5); q = np.stack([for_(a + k_) for k_ in u]); q[:, 1] = vis(q[:, 0], q[:, 2]) + .0275 - np.abs(u) * .25; k = tube(q, .0042 * np.sqrt(np.clip(1.05 - (u / .0135) ** 2, .02, 1)), 5); k = normals(dict(p=k['p'], i=k['i'])); k = outward_tube(k, q, 6); P_.append(k['p']); N_.append(k['n']); I_.append(k['i'] + n0); n0 += len(k['p'])
    P_ = np.concatenate(P_); parts.append(dict(p=P_, n=np.concatenate(N_), i=np.concatenate(I_), c=np.ones_like(P_) * V(1.5, 1.25, 1.9), fur=np.zeros(len(P_)), cloth='thread', tag='cap')); return parts
def cut_(m, on):   # leaves out what nobody can see
    i = m['i'][on[m['i']].any(1)]; u, j = np.unique(i, return_inverse=True); return {k: (j.reshape(-1, 3) if k == 'i' else v[u]) for k, v in m.items()}
def outward(m, c):
    s_ = np.sign((m['n'] * (m['p'] - c)).sum(1).mean()); return m if s_ > 0 else dict(m, i=m['i'][:, ::-1], n=-m['n'])
def outward_tube(m, P, k):
    s_ = np.sign((m['n'] * (m['p'] - np.repeat(P, k, 0))).sum()); return m if s_ > 0 else dict(m, i=m['i'][:, ::-1], n=-m['n'])
def shade(at, n, tris, sk, rays=72, far=1.3):
    """How much of the sky each point sees, past the hair, the hat, the nose and the collar."""
    g = np.random.default_rng(5); k = np.arange(rays * 2) + .5; a = np.arccos(1 - k / rays); t = np.pi * (1 + 5 ** .5) * k; dirs = np.stack([np.cos(t) * np.sin(a), np.cos(a), np.sin(t) * np.sin(a)], 1); A = np.zeros(len(at)); W = np.zeros(len(at)); o_ = at + n * .012; T = BVHTree.FromPolygons([tuple(v) for v in tris[0]], [tuple(int(v) for v in t) for t in tris[1]])
    for d in dirs:
        w = np.maximum(n @ d, 0) * (1 + .35 * d[1]); on = np.flatnonzero(w > .02); h = sk.walk(o_[on], d, .9, .035, .02, skull=False) if sk else np.ones(len(on)); see = np.flatnonzero(h > .03); v = mathutils.Vector(d); free = np.array([T.ray_cast(mathutils.Vector(o_[j]), v, far)[0] is None for j in on[see]], float); A[on[see]] += w[on[see]] * h[see] * free; W[on] += w[on]
    return A / np.maximum(W, 1e-6)
if __name__ == '__main__':
    for n in WHO:
        H, C_, R, g = cutting(n); f = f'{D}/{n}.json'; J = json.load(open(f)); assert not J.get('head'), 'this one has a new head already'
        a, ix = load(J); k = pieces(a, ix); hd = np.isin(a['b'][:, 0], (2, 3)) & np.isin(a['b'][:, 1], (0, 3)); names = [m['name'] for m in J['mats']]; me, mm = names.index('eye'), names.index('mouth'); P = a['p'] / 32767 * 4; lin = lambda c: (c / 255.) ** 2; old = {}; gone = np.zeros(len(a), bool); brows_ = []
        for q in np.unique(k[hd]):
            s = k == q
            if (~hd[s]).any(): continue
            if n == 'nubi' and a['m'][s][0] == 0 and abs(np.median(a['fur'][s]) / 32767 - .30) < .004 and np.abs(P[s][:, 0]).min() > .7: gone |= s; old.setdefault('ribbon', []).append(np.median(lin(a['c'][s].astype(float)), 0)); continue
            if n == 'chuk' and names[int(np.bincount(a['m'][s]).argmax())] == 'tweed': gone |= s; continue
            v = P[s]; m_ = int(np.bincount(a['m'][s]).argmax()); fr = np.median(a['fur'][s]) / 32767; c = np.median(lin(a['c'][s].astype(float)), 0); N_ = s.sum(); mid_ = v.mean(0); ne = min(np.linalg.norm(mid_ - V(*e[:3])) / e[3] for e in J['eye'])
            if m_ == me: gone |= s; continue
            if m_ == mm: tag = 'mouth'
            elif names[m_] == 'thread': tag = 'thread'
            elif m_ != 0: continue
            elif N_ > 5000: tag = 'skin'; on = (a['st'][s] == 0) & (a['ao'][s] > 60); c = np.median(lin(a['c'][s][on].astype(float)), 0)
            elif N_ > 500: continue   # the cap
            elif abs(fr - .22) < .004 and ne < 1.3: tag = 'lid'
            elif abs(fr - .30) < .004 and mid_[1] > J['eye'][0][1] + .10 and ne < 2.2 and mid_[2] > .4: tag = 'brow'; brows_.append((v, c))
            elif abs(fr - .16) < .004: tag = 'lash'
            elif fr > .9 and abs(mid_[0]) < .06 and mid_[2] > .5: tag = 'nose'
            elif fr > .9 and abs(mid_[0]) > .5: tag = 'ear'
            else: continue
            old.setdefault(tag, []).append(c); gone |= s
        print(n, 'taken off', {t: len(v) for t, v in old.items()}, int(gone.sum()), 'points'); dye = {t: np.mean(v, 0) for t, v in old.items()}; was = dye['skin'].copy(); T_, Tn = (V(*q) for q in TONE[n]); dye['skin'] = was * T_; dye['ear'] = dye['ear'] * T_; dye['nose'] = dye['nose'] * Tn; dye.setdefault('lid', dye['skin'] * .9)
        if n == 'nugu': dye['lid'] = dye['lid'] * V(1.28, 1.0, .78)
        if n == 'chuk': dye['lid'] = dye['skin'] * .92
        body = (a['m'] == 0) & ~hd & ~np.isin(a['b'][:, 0], (10, 11)); cb = lin(a['c'].astype(float)); near_ = body & (np.linalg.norm(norm(cb) - norm(was[None]), axis=1) < .30); a['c'][near_] = u8(np.sqrt(np.clip(cb[near_] * T_, 0, 1))); print(n, 'skin of neck and hands', int(near_.sum()), 'of', int(body.sum()))
        C0 = C_.copy(); C_ = C_ + V(0, *SIT[n][:2]); B_ = []
        for v, c in brows_:
            o_ = v.mean(0); ax_ = np.linalg.svd((v - o_) * V(1, 1, 0), full_matrices=False)[2][0]; ax_ = ax_ * np.sign(ax_[0]) * V(1, 1, 0); up = np.cross(V(0, 0, 1), ax_); u, w = (v - o_) @ ax_, (v - o_) @ up; co = np.polynomial.polynomial.polyfit(u, w, 2); B_.append(((o_ + up * co[0] * .6, ax_, float(np.clip(-co[2] * .01, .010, .030)), np.sign(o_[0])), c * .92))
        dye['brow'] = B_; parts, E = build(n, H, g, dye)
        if n == 'chuk': parts += cap(H); J['mats'][names.index('tweed')].update(pic=0, wash=1, tint=[.59, .48, .47], scale=2.0, bump=.010)
        if n == 'nubi':
            for s_ in (-1, 1):
                for m in bow(V(s_ * .84, .55, -.05), s_): parts.append(dict(m, c=np.ones_like(m['p']) * V(.47, .315, .50) * (1 + .05 * noise(m['p'], 12, 5))[:, None], fur=np.full(len(m['p']), .045), cloth='fleece', tag='ribbon'))
            J['spots'] = []; r_ = np.random.default_rng(8)
            for s_ in (-1, 1):   # six freckles a side, dabbed on with a brush
                for dx, dy in ((-.105, .050), (-.010, .066), (.085, .030), (-.060, -.022), (.030, -.030), (-.125, -.060)): x_, y_ = s_ * (.455 - dx) + r_.normal(0, .008), -.048 + dy + r_.normal(0, .008); J['spots'].append([x_, y_, H.front(x_, y_), float(r_.uniform(.0125, .0165))])
        # the head sits lower than it used to, and whatever is round the neck goes down with it, smoothly, so nothing tears
        rad = np.hypot(P[:, 0], P[:, 2] - .04); w_ = ss(2.28, 2.70, P[:, 1]) * (1 - ss(.50, .92, rad)) * ~hd * ~np.isin(a['b'][:, 0], (10, 11)); P = P + w_[:, None] * V(0, SIT[n][0] * SIT[n][2], SIT[n][1] * .8); ji = np.flatnonzero(w_ > .02); q = (P[ji] - C_) @ R; d0 = H.f(q)
        for _ in range(3): q = (P[ji] - C_) @ R; d = H.f(q); k_ = np.maximum(.012 - d, 0) * .6; P[ji] = P[ji] + (norm(grad(H.f, q) + V(0, -.6, 0) @ R) * k_[:, None]) @ R.T
        a['p'] = np.clip(np.round(P / 4 * 32767), -32767, 32767).astype('<i2'); print(n, 'inside the chin', int((d0 < 0).sum()), 'of', len(ji), 'deepest', round(float(-d0.min()), 3))
        # light: against everything that stays, in the space of the head
        keep = ~gone; hw = np.frombuffer(unz(J['hc']), 'u1').reshape(-1, 4)[:, 3] / 255 * .064; hp = np.frombuffer(unz(J['hs']), '<i2').reshape(J['strands'], J['knots'], 4)[..., :3] / 32767. * 4; kd = np.frombuffer(unz(J['hb']), 'u1').reshape(-1, 2)[:, 1]; sk = Sky(H, hp, np.where(kd > 63, .001, 1.3 * hw)); Pk = np.where(hd[:, None] | np.isin(a['b'][:, 0], (10, 11))[:, None], P, (P - C_) @ R); V0 = [Pk]; I0 = [ix[keep[ix].all(1)]]; b0 = len(Pk)
        for q in parts: V0.append(q['p']); I0.append(q['i'] + b0); b0 += len(q['p'])
        T = (np.concatenate(V0), np.concatenate(I0)); at, nn = np.concatenate([q['p'] for q in parts]), np.concatenate([q['n'] for q in parts]); ao = shade(at, nn, T, sk); w_ = keep & hd & (a['m'] == (names.index('wire') if 'wire' in names else 99)); a['ao'][w_] = u8(np.clip(.15 + .85 * shade(P[w_], a['n'][w_] / 127., (T[0], T[1][~w_[np.minimum(T[1], len(w_) - 1)].any(1) | (T[1] >= len(w_)).any(1)]), sk), 0, 1)) if w_.any() else a['ao'][w_]; o_ = a['ao'][gone & (a['st'] == 0) & (a['m'] == 0)].astype(float) / 255; print(n, 'sky', np.percentile(ao, (5, 50, 95)).round(2), 'was', np.percentile(o_, (5, 50, 95)).round(2))
        # nobody sees flicker between neighbours
        s0 = 0
        for q in parts:
            q['ao'] = ao[s0:s0 + len(q['p'])]; s0 += len(q['p']); i = q['i']; e = np.concatenate([i[:, [0, 1]], i[:, [1, 2]], i[:, [2, 0]]])
            for _ in range(3 if q['tag'] in ('skin', 'nose', 'ear') else 1): s_ = q['ao'] * 2; c = np.full(len(s_), 2.0); [(np.add.at(s_, e[:, u], q['ao'][e[:, 1 - u]]), np.add.at(c, e[:, u], 1)) for u in (0, 1)]; q['ao'] = s_ / c
        # sewn into the model
        m = sum(len(q['p']) for q in parts); b = np.zeros(m, F); q16 = lambda x, s_: np.clip(np.round(x / s_ * 32767), -32767, 32767).astype('<i2'); cat = lambda k_, d=0.: np.concatenate([np.asarray(q.get(k_, np.full(len(q['p']), d))) for q in parts]); b['p'] = q16(cat('p'), 4); b['r'] = b['p']; b['st'] = q16(cat('st'), 8); b['fur'] = q16(cat('fur'), 1); b['n'] = np.round(cat('n') * 127); b['m'] = np.concatenate([np.full(len(q['p']), {'fleece': 0, 'mouth': mm, 'eye': me}.get(q['cloth'], names.index(q['cloth']) if q['cloth'] in names else 0)) for q in parts]); b['c'] = u8(np.sqrt(np.clip(cat('c'), 0, 1))); b['ao'] = u8(np.clip(cat('ao'), 0, 1)); jw = np.round(cat('jaw') * 255).astype(int); b['b'][:, 0] = 2; b['b'][:, 1] = 3; b['w'][:, 0] = 255 - jw; b['w'][:, 1] = jw
        new = np.cumsum(keep) - 1; ix = new[ix[keep[ix].all(1)]]; a = a[keep]; s0 = len(a); I = [ix]
        for q in parts: I.append(q['i'] + s0); s0 += len(q['p'])
        a = np.concatenate([a, b]); ix = np.concatenate(I); fr = a['fur'] / 32767.; hd = np.isin(a['b'][:, 0], (2, 3)); hid = hd & (a['ao'] < 22) & (a['p'][:, 1] / 32767 * 4 > .05) & (a['p'][:, 2] / 32767 * 4 < .45); pile = (fr > .025) & ~hid & (a['st'] / 32767. * 8 * fr < .7); fz = pile[ix].any(1); ix = np.concatenate([ix[fz], ix[~fz]]); J.update(verts=len(a), tris=len(ix), fur=int(fz.sum()) * 3, v=z_(a.tobytes()), i=z_(ix.astype('<u2' if len(a) < 65536 else '<u4').tobytes()), head=2, C=[round(float(v), 4) for v in C_], jaw=dict(piv=[0, round(H.my + .02, 4), H.zb], ang=float(np.arctan2(H.D * 1.02, H.zf - H.zb))), eye=[[*map(float, e['c']), float(e['r'])] for e in E], axis=[list(map(float, e['F'][:, 2])) for e in E]); json.dump(J, open(f, 'w')); print(n, 'verts', len(a), 'tris', len(ix), 'pile', int(fz.sum()), {q['tag']: len(q['p']) for q in parts}, flush=True)
