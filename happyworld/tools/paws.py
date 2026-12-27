"""python tools/paws.py game/3d : the white paws of Button the dog end in a seam, not in a mist: the arm is cut through there, the seam lies a little deeper, and it is oversewn by hand. After belly.py; once only."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
from mathutils.bvhtree import BVHTree
from mathutils import Vector
K = 4 / 32767; f = f'{D}/button.json'; J = json.load(open(f)); assert J.get('belly') and not J.get('paws')
a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); t = np.frombuffer(un(J['i']), '<u2').reshape(-1, 3).astype(int); cut = J['fur'] // 3; fur, rest = t[:cut], t[cut:]; rg = np.random.default_rng(5); unit = lambda v: v / max(np.linalg.norm(v), 1e-9)
AX = {}; kn = J['knots']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, kn, 4); hc = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4); hb = np.frombuffer(un(J['hb']), 'u1').reshape(len(hs), -1); dark = int(np.median(hs[..., 3])); X, C, H = [], [], []
for k, bones in (('l', (4, 5, 6, 13, 14)), ('r', (7, 8, 9, 15, 16))):
    E, W = np.array(J['arm'][k][1]), np.array(J['arm'][k][2]); d = unit(W - E); e1 = unit(np.cross(d, [0, 0, 1.])); e2 = np.cross(d, e1)
    def val(p):
        q = p - W; an = np.arctan2(q @ e2, q @ e1); return q @ d + .165 + .010 * np.sin(an * 2 + 1) + .005 * np.sin(an * 5)
    for level in (-.022, .022, 0.):
        P = a['p'] * K; N = a['n'] / 127.; mine = ((a['m'] & 15) == 0) & np.isin(a['b'][np.arange(len(a)), a['w'].argmax(1)], bones); v = val(P) - level; v[abs(v) < 1e-4] = 1e-4; new, seen, nv = [], {}, len(a); s = mine[fur].all(1) & ((v[fur] > 0).any(1) & (v[fur] < 0).any(1)); keep, o_ = fur[~s], []
        for tr in fur[s]:
            up = v[tr] > 0; r = int(np.flatnonzero(up if up.sum() == 1 else ~up)[0]); A, B, C_ = tr[r], tr[(r + 1) % 3], tr[(r + 2) % 3]; two = []
            for i, j in ((A, B), (A, C_)):
                q = (min(i, j), max(i, j))
                if q not in seen:
                    g = v[q[0]] / (v[q[0]] - v[q[1]]); z = a[q[0]].copy()
                    for c in ('p', 'st', 'r', 'fur', 'c', 'ao'): z[c] = np.round(a[q[0]][c] * (1 - g) + a[q[1]][c].astype(float) * g)
                    z['n'] = np.round(unit(N[q[0]] * (1 - g) + N[q[1]] * g) * 127); b_ = a[q[0 if g < .5 else 1]]; z['b'], z['w'] = b_['b'], b_['w']; seen[q] = nv; new.append(z); nv += 1
                two.append(seen[q])
            x, y = two; o_ += [[A, x, y], [x, B, C_], [x, C_, y]]
        a = np.r_[a, np.array(new, a.dtype)]; fur = np.r_[keep, np.array(o_)]; ring = np.array(sorted(seen.values()))
    # the last ring is the seam: deeper, dark, and each side has its own cloth
    P = a['p'] * K; N = a['n'] / 127.; mine = ((a['m'] & 15) == 0) & np.isin(a['b'][np.arange(len(a)), a['w'].argmax(1)], bones); cen = P[fur].mean(1); isin = mine[fur].all(1); white = isin & (val(cen) > 0); P0 = P.copy()
    a['p'][ring] = np.round((P[ring] - N[ring] * .013) / K); a['ao'][ring] = np.round(a['ao'][ring] * .62); tw = a[ring].copy(); mp = np.arange(len(a)); mp[ring] = len(a) + np.arange(len(ring)); fur[white] = mp[fur[white]]; a = np.r_[a, tw]
    wv = np.unique(fur[white]); bv = np.unique(fur[isin & ~white]); u = val(a['p'][bv] * K); a['c'][wv] = np.clip(np.round(a['c'][wv[val(a['p'][wv] * K) > .06]].mean(0) * (1 + rg.normal(0, .006, len(wv)))[:, None]), 0, 255); q = bv[u > -.12]; a['c'][q] = np.round(a['c'][bv[(u < -.07) & (u > -.2)]].mean(0) if ((u < -.07) & (u > -.2)).any() else (165, 141, 109))
    lit = np.flatnonzero(a['c'][bv][:, 2] > 125); a['c'][bv[lit]] = (165, 141, 109); T = BVHTree.FromPolygons([tuple(x) for x in a['p'] * K], fur[isin].tolist()); an = np.arctan2((P0[ring] - W) @ e2, (P0[ring] - W) @ e1); o = np.argsort(an); L = P0[ring][o]; Q = N[ring][o]; per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[L, L[:1]], axis=0), axis=1))]; num = int(per[-1] / .078); print(k, 'ring', len(ring), 'round', per[-1].round(3), 'stitches', num, 'white', a['c'][wv].mean(0).round())
    for i in range(num):
        u = (i + .5 + rg.uniform(-.13, .13)) / num * per[-1]; j = min(np.searchsorted(per, u, 'right') - 1, len(L) - 1); g = (u - per[j]) / max(per[j + 1] - per[j], 1e-6); p0 = L[j] * (1 - g) + L[(j + 1) % len(L)] * g; hn = unit(Q[j] + Q[(j + 1) % len(L)]); ta = np.cross(hn, d); lt = .012 + rg.uniform(-.008, .008); A_ = np.array(T.find_nearest(Vector(p0 + d * rg.uniform(.034, .044) + ta * lt))[0]) - hn * .004; B_ = np.array(T.find_nearest(Vector(p0 - d * rg.uniform(.034, .044) - ta * lt))[0]) - hn * .004; mid = p0 + hn * .030; s = np.linspace(0, 1, kn)[:, None]
        cv = (1 - s) ** 2 * A_ + 2 * s * (1 - s) * (2 * mid - (A_ + B_) / 2) + s ** 2 * B_; X.append(np.c_[np.round(cv / K), np.full(kn, dark)]); C.append([*np.clip(np.array((66, 48, 36)) * rg.uniform(.92, 1.08), 0, 255), 36]); h = np.zeros(hb.shape[1]); r_ = a[ring[o[j]]]; h[0] = r_['b'][r_['w'].argmax()]; h[1] = 64; H.append(h)
hs = np.r_[hs, np.array(X).astype('<i2')]; hc = np.r_[hc, np.round(C).astype('u1')]; hb = np.r_[hb, np.array(H).astype('u1')]; J['strands'] = len(hs); J['lint'] += len(X); J['hs'] = tight(hs.astype('<i2').tobytes(), 'hs', kn); J['hc'] = tight(hc.tobytes(), 'v', 4); J['hb'] = tight(hb.tobytes(), 'v', hb.shape[1])
J['fur'] = len(fur) * 3; J['tris'] = len(fur) + len(rest); J['verts'] = len(a); assert len(a) < 65536; J['i'] = tight(np.r_[fur, rest].astype('<u2').tobytes(), 'i', 2); J['v'] = tight(a.tobytes(), 'v', 32); J['paws'] = 1; json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print('verts', len(a), 'tris', J['tris'])
