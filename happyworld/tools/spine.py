"""python tools/spine.py game/3d : Button's body was one smooth lump, like clay. A body is sewn from four pieces: a seam down the middle of the back and one down either side, each a shallow furrow in the
pile with small slanting stitches of brown thread, like the one on his head. Once only."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
from mathutils.bvhtree import BVHTree
from mathutils import Vector
K = 4 / 32767; f = f'{D}/button.json'; J = json.load(open(f)); assert not J.get('spine'), 'already sewn'
a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); w = 2 if J['verts'] < 65536 else 4; t = np.frombuffer(un(J['i']), f'<u{w}').reshape(-1, 3).astype(int); cut = J['fur'] // 3; rg = np.random.default_rng(8)
P = a['p'] * K; N = a['n'] / 127.; big = a['b'][np.arange(len(a)), a['w'].argmax(1)]; body = np.isin(big, (0, 1, 12)) & ((a['m'] & 15) == 0); fur = t[:cut]; T = BVHTree.FromPolygons([tuple(x) for x in P], fur[body[fur].all(1)].tolist())
def line(o, d, ys):
    out = []
    for k, y in enumerate(ys):
        wob = .010 * np.sin(y * 5 + o[2] * 3) ; q = np.array((o[0] + (wob if o[0] == 0 else 0), y, o[2] + (wob if o[0] else 0))); h = T.ray_cast(Vector(q), Vector(d))
        if h[0] is not None: out.append((np.array(h[0]), np.array(h[1]) * (1 if np.dot(h[1], d) < 0 else -1), y))
    return out
lines = [line((0, 0, -3), (0, 0, 1), np.arange(.05, 2.38, .012)), line((3, 0, .02), (-1, 0, 0), np.arange(.05, 1.42, .012)), line((-3, 0, .02), (1, 0, 0), np.arange(.05, 1.42, .012))]
J_ = {k: J[k] for k in ('strands',)}; kn = J['knots']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, kn, 4); hc = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4); hb = np.frombuffer(un(J['hb']), 'u1').reshape(len(hs), -1); dark = int(np.median(hs[..., 3]))
hd = (hb[:, 0] == 2) & (hb[:, 1] == 64) & (abs(hs[:, kn // 2, 0] * K) < .06) & (hs[:, kn // 2, 2] < 0); print('head seam stitches', hd.sum(), 'colour', hc[hd].mean(0).round() if hd.any() else None, 'long', np.linalg.norm((hs[hd, -1, :3] - hs[hd, 0, :3]) * K, axis=1).mean().round(3) if hd.any() else None)
tone = np.array((80, 58, 42, 38.)); X, C, H = [], [], []; ids = np.flatnonzero(body); from scipy.spatial import cKDTree; kd = cKDTree(P[ids]); low = np.zeros(len(a))
for L in lines:
    pts = np.array([x[0] for x in L]); nn = np.array([x[1] for x in L]); print('seam', len(L), pts[0].round(2), pts[-1].round(2)); d, j = cKDTree(pts).query(P[ids]); far = np.clip((pts[-1, 1] + .02 - P[ids, 1]) / .12, 0, 1); far = np.where((L[-1][2] > 2) , 1, far); facing = np.einsum('ij,ij->i', N[ids], nn[j]) > .3; g = np.exp(-(d / .032) ** 2) * far * facing; low[ids] = np.maximum(low[ids], g)
    u = .06
    while u < len(L) * .012 - .02:
        k = int(u / .012); p0, n0 = pts[k], nn[k]; ta = pts[min(k + 2, len(pts) - 1)] - pts[max(k - 2, 0)]; ta /= np.linalg.norm(ta); sd = np.cross(n0, ta); ln = rg.uniform(.034, .044); sl = rg.uniform(.010, .022); A_ = p0 + sd * ln + ta * sl; B_ = p0 - sd * ln - ta * sl
        A_, B_ = [np.array(T.find_nearest(Vector(q))[0]) - n0 * .003 for q in (A_, B_)]; s = np.linspace(0, 1, kn)[:, None]; mid = (A_ + B_) / 2 + n0 * .020; cv = (1 - s) ** 2 * A_ + 2 * s * (1 - s) * (2 * mid - (A_ + B_) / 2) + s ** 2 * B_; v = ids[kd.query(p0)[1]]
        X.append(np.c_[np.round(cv / K), np.full(kn, dark)]); C.append([*np.clip(tone[:3] * rg.uniform(.9, 1.1), 0, 255), tone[3]]); h = np.zeros(hb.shape[1]); h[0] = big[v]; h[1] = 64; H.append(h); u += rg.uniform(.070, .092)
arm = ((a['m'] & 15) == 0) & (P[:, 1] > .9) & (P[:, 1] < 2.3) & (abs(P[:, 0]) > .3) & ~np.isin(big, (2, 3, 10, 11, 17, 18)); o_ = a['ao'][arm].astype(float); print('armpit shade', np.percentile(o_, [1, 10, 50, 90]).round()); a['ao'][arm] = np.round(np.where(o_ < 185, 185 - (185 - o_) * .32, o_))   # behind the arm it was a brown stain, not a shade
cl = ((a['m'] & 15) == 0) & ~np.isin(big, (2, 3, 10, 11, 17, 18)) & (a['c'][:, 0] < 146) & (P[:, 1] > .9); mid_ = np.median(a['c'][((a['m'] & 15) == 0) & np.isin(big, (0, 1)) & (a['c'][:, 2] < 125)], axis=0); a['c'][cl] = np.round(a['c'][cl] * .12 + mid_ * .88); print('brown cloud', cl.sum(), mid_)
a['p'] = np.round((P - N * (low * .026)[:, None]) / K); a['ao'] = np.round(a['ao'] * (1 - .5 * low)); a['c'] = np.round(a['c'] * (1 - .12 * low[:, None]))
hs = np.r_[hs, np.array(X).astype('<i2')]; hc = np.r_[hc, np.round(C).astype('u1')]; hb = np.r_[hb, np.array(H).astype('u1')]; J['strands'] = len(hs); J['lint'] = J.get('lint', 0) + len(X); J['hs'] = tight(hs.astype('<i2').tobytes(), 'hs', kn); J['hc'] = tight(hc.tobytes(), 'v', 4); J['hb'] = tight(hb.tobytes(), 'v', hb.shape[1]); J['v'] = tight(a.tobytes(), 'v', 32); J['spine'] = 1
json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print('stitches', len(X), 'pressed', int((low > .3).sum()))
