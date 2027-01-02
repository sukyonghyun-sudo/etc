"""python tools/stud.py <names..|all> [folder] : everything that is fixed on the clothes is really fixed there: buttons, rivets, buckles, hooks, pearls, a brooch, flowers worked in wool.
They lay on the cloth like a picture of themselves: the corners of the cloth were further apart than a button is wide, so that there was no place where its shadow, or the dent it makes, could have been;
many hovered a little way off, and four were buried. Now, for each of them:
  set    it goes down (or comes up) until its back touches the cloth, and lies the way the cloth lies there
  wind   wire and yarn are wound again along the same line, round where they were cornered; yarn and every stitch learn where their plies run (`st`), and a stitch is darkest where it dives into the cloth
  cut    the cloth round it is cut fine, half a millimetre at the rim, coarser further out
  press  it is held down under it, swells a little beside it and is drawn together towards the thread in a few small puckers
  bake   how much of the sky it keeps off goes into `ao`; how much of the big lamp, for five places the lamp can have as the puppet turns, goes into `fur`, three bits each (read in VLIT)
Run it once for each puppet, after everything else that changes the cloth; then far.mjs, shade.mjs, pack.py."""
import json, os, sys, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); _a = sys.argv; sys.argv = ['x', 'x', 'none']
from drape import F, un, BVHTree, Vector
from pack import tight
sys.argv = _a
HARD, SMALL = ('metal', 'brass', 'horn', 'pearl', 'pb', 'vb'), ('thread', 'floss', 'mouth'); HOLE = {'nugu': ('denim', 8, None), 'bang': ('cord', 9, None), 'dani': ('melton', 9, None), 'chuk': ('ribs', 'floss', (.105, .0085, .0150)), 'oks': ('ribs', 'floss', (.23, .125, .38))};   # the cloth, and the thread: one that is on it already, or yarn and its colour
REACH, FINE, SOFT = .056, .0110, .0150
STOUT = {'nubi': ('denim', 1.45)}   # jeans are sewn with a thicker thread than anything else, or it is not seen beside the seams of the same cloth
AZ, EL, LAMP = np.radians([-76, -38, 0, 38, 76]), np.radians(26), (.27, .18)   # where the big lamp can stand, seen from the chest, and half its size seen from there
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
V = lambda x: Vector([float(k) for k in x])
def runs(b): b = np.r_[False, b.astype(bool)]; e = np.flatnonzero(b[1:] != b[:-1]); return [int(x) for x in np.diff(np.r_[0, e, len(b) - 1])]   # a yes or no for every corner, as lengths of no, yes, no, ...
def spread(r, n): b = np.repeat(np.arange(len(r)) % 2 == 1, r); return np.r_[b, np.zeros(n - len(b), bool)]
def rays(k): i = np.arange(k) + .5; u = i / k; t = i * 2.399963; r = np.sqrt(u); return np.c_[r * np.cos(t), r * np.sin(t), np.sqrt(1 - u)]   # over a half ball, more of them straight up
def frame(n): a = np.where(abs(n[..., :1]) < .8, [[1., 0, 0]], [[0, 1., 0]]); u = unit(np.cross(a, n)); return u, np.cross(n, u)
def turn(a, b): c = np.cross(a, b); d = a @ b; K = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]]); return np.eye(3) + K + K @ K / max(1 + d, .05)
tree = lambda P, T: BVHTree.FromPolygons([tuple(x) for x in P], np.asarray(T).tolist(), epsilon=0.)
class Puppet:
    KEYS = ('p', 'st', 'r', 'fur', 'n', 'm', 'c', 'ao', 'b', 'w')
    def __init__(s, f):
        s.f = f; s.J = J = json.load(open(f)); a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); n = len(a); s.T = np.frombuffer(un(J['i']), '<u4' if n > 65535 else '<u2').reshape(-1, 3).astype(int); s.names = [x['name'] for x in J['mats']]
        s.D = {k: a[k].astype(float) for k in s.KEYS}; s.D['p'] *= 4 / 32767; s.D['n'] = unit(s.D['n'] / 127); s.D['m'] = (a['m'] & 15).astype(int); s.D['b'] = a['b'].astype(int); s.D['w'] /= 255.; c = J.get('coat', [n, 0]); c = np.repeat(c[1::2], c[::2]); s.D['coat'] = np.r_[c, np.zeros(n - len(c), int)].astype(int); s.lay = [k for k in ('run', 'fore', 'back') if J.get('lay', {}).get(k)]
        for k in s.lay: s.D[k] = spread(J['lay'][k], n)
        uv = np.array([bool(x.get('uv')) for x in J['mats']]); stale = uv[s.D['m']] & (s.D['fur'] > 0) & ~s.D.get('run', np.zeros(n, bool)); s.D['fur'][stale] = 0   # the way along an arm, left over where there is none
    def parts(s, kinds):   # the separate pieces of these materials that hang on the body
        D = s.D; weld = np.unique(np.round(D['p'] * 32767 / 4).astype(int), axis=0, return_inverse=True)[1].ravel(); off = (D['w'] * np.isin(D['b'], (2, 3, 6, 9, 10, 11, 12))).sum(1) > .5; t = s.T[np.isin(D['m'][s.T[:, 0]], [i for i, k in enumerate(s.names) if k in kinds]) & ~off[s.T].any(1)]
        if not len(t): return []
        e = weld[np.r_[t[:, :2], t[:, 1:]]]; c = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (weld.max() + 1,) * 2), False)[1][weld]; v = np.unique(t); o = np.argsort(c[v], kind='stable'); v = v[o]; return np.split(v, np.flatnonzero(np.diff(c[v])) + 1)
    def add(s, N): o = len(s.D['p']); [s.D.__setitem__(k, np.concatenate([s.D[k], np.asarray(N[k]).astype(s.D[k].dtype)])) for k in s.D]; return o
    def drop(s, gone):   # corners that nothing needs any more
        keep = ~gone; at = np.cumsum(keep) - 1; s.T = at[s.T[keep[s.T].all(1)]]; s.D = {k: v[keep] for k, v in s.D.items()}
    def save(s):
        D, J = s.D, s.J; n = len(D['p']); b = np.zeros(n, np.dtype(F)); b['p'] = np.clip(np.round(D['p'] * 32767 / 4), -32767, 32767); b['n'] = np.clip(np.round(D['n'] * 127), -127, 127); w = np.round(D['w'] * 255).astype(int); w[np.arange(n), w.argmax(1)] += 255 - w.sum(1); b['w'] = w
        for k, lo, hi in (('st', -32767, 32767), ('r', -32767, 32767), ('fur', -32767, 32767), ('m', 0, 255), ('c', 0, 255), ('ao', 0, 255), ('b', 0, 255)): b[k] = np.clip(np.round(D[k]), lo, hi)
        wd = 2 if n < 65536 else 4; J['v'] = tight(b.tobytes(), 'v', 32); J['i'] = tight(s.T.astype(f'<u{wd}').tobytes(), 'i', wd); J['verts'] = n; J['tris'] = len(s.T); c = D['coat']; e = np.r_[0, np.flatnonzero(np.diff(c)) + 1, n]
        if 'coat' in J: J['coat'] = [int(x) for i in range(len(e) - 1) for x in (e[i + 1] - e[i], c[e[i]])]
        for k in s.lay: J['lay'][k] = runs(D[k])
        J['stud'] = 1
        for x in J['mats']:
            if x['name'] == 'pearl': x['rough'], x['spec'] = .40, .50   # the lacquer on a glass pearl, not chalk
        json.dump(J, open(s.f, 'w'), separators=(',', ':'), ensure_ascii=False)
def stride(q, t):   # how many corners one turn of a wound thing has, if its corners run turn after turn
    if len(q) < 6 or q[-1] - q[0] != len(q) - 1 or not len(t): return 0
    d = np.abs(np.r_[t[:, 0] - t[:, 1], t[:, 1] - t[:, 2], t[:, 2] - t[:, 0]]); u, c = np.unique(d, return_counts=True); return next((int(k) for k, x in zip(u[::-1], c[::-1]) if x > .2 * len(t) and k > 2 and len(q) % k == 0 and len(q) // k > 2), 0)
def sit(s, say):
    """buttons go where the cloth is, and lie as it lies"""
    D = s.D; P, N = D['p'], D['n']; uv = np.array([bool(x.get('uv')) for x in s.J['mats']]); TC = tree(P, s.T[uv[D['m'][s.T[:, 0]]]]); little = s.parts(SMALL); mid = np.array([P[q].mean(0) for q in little]).reshape(-1, 3); pins = []
    dots = [(q, P[q].mean(0)) for q in little if s.names[D['m'][q[0]]] == 'mouth' and len(q) < 10 and np.ptp(P[q], 0).max() < .014]; gone = np.zeros(len(P), bool); own = set()
    look = lambda X: (lambda o: (o, *np.linalg.eigh((X - o).T @ (X - o) / len(X))))(X.mean(0)); H_ = s.parts(HARD); best = {}
    for q in H_:
        ev = look(P[q])[1]; k = (D['m'][q[0]], len(q)); best[k] = max(best.get(k, (0, None)), (ev[1] / ev[2], q[0], q), key=lambda x: x[0])
    for q in H_:
        o, ev, E = look(P[q]); k = best[D['m'][q[0]], len(q)]
        if .45 < ev[1] / ev[2] < .97 * k[0]:   # the cloth was moved about under it once, and it went with the cloth: metal does not give, it is made again like the best of its kind
            A = P[k[2]] - P[k[2]].mean(0); u, _, vt = np.linalg.svd(A.T @ (P[q] - o)); R = u @ np.diag([1, 1, np.sign(np.linalg.det(u @ vt))]) @ vt; P[q] = A @ R + o; N[q] = N[k[2]] @ R
        X = P[q]; o, ev, E = look(X); ax = E[:, 0]; z = (X - o) @ ax; r = np.linalg.norm(X - o - np.outer(z, ax), axis=1).max()
        if not .018 < r < .105 or ev[1] < .72 * ev[2] or ev[0] > .45 * ev[1]: continue   # only what is flat and round
        h = TC.find_nearest(V(o), .12)
        if h[0] is None: continue
        if (N[q] * (X - o)).sum() < 0: pass
        ax = ax * np.sign(ax @ np.array(h[1])); z = (X - o) @ ax; u, v = (x[0] for x in frame(ax[None])); W = [o + (np.cos(t) * u + np.sin(t) * v) * r * k for t, k in [(0, 0)] + [(j * np.pi / 4, .80) for j in range(8)] + [(j * np.pi / 2 + .4, .45) for j in range(4)]]; H = [TC.ray_cast(V(w + ax * .09), V(-ax), .16)[0] for w in W]; H = np.array([x for x in H if x is not None]).reshape(-1, 3)
        if len(H) < 8: continue
        zh = (H - o) @ ax; near = np.linalg.norm(H - o - np.outer(zh, ax), axis=1) < .5 * r; z0 = np.median(zh[near]) if near.any() else np.median(zh); H = H[np.abs(zh - z0) < .020]
        if len(H) < 5: continue
        c = H.mean(0); nn = np.linalg.svd(H - c)[2][2]; nn = nn * np.sign(nn @ ax); ang = np.degrees(np.arccos(np.clip(nn @ ax, -1, 1))); R = turn(ax, nn) if 4 < ang < 65 else np.eye(3); nn = nn if 4 < ang < 65 else ax; Y = (X - o) @ R.T; low = np.percentile(Y @ nn, 1); up = (c - o) @ nn - low - .0015 * min(r / .045, 1.5)
        mine = [(k, w) for k, w in dots if np.linalg.norm(w - o) < min(.085, *[np.linalg.norm(w - P[x].mean(0)) + 1e-6 for x in H_ if .018 < np.ptp(P[x], 0).max() / 2 < .105])]; off = np.mean([w for _, w in mine], 0) - o if mine else np.zeros(3); off = off - ax * (off @ ax)
        if np.linalg.norm(off) > .004:   # the buttons were spaced anew once, and their holes stayed behind in the cloth
            TB = tree(P, s.T[np.isin(s.T[:, 0], q)])
            for k, w in mine: hb = TB.ray_cast(V(w - off + ax * .06), V(-ax), .12); P[k] += (np.array(hb[0]) + ax * .0006 if hb[0] is not None else w - off) - w
        back = np.percentile(z, 2); mates = [k for k, w in zip(little, mid) if any(k is x for x, _ in mine) or np.linalg.norm(w - o - ax * ((w - o) @ ax)) < r * 1.02 and max(back + .003, -.030) < (w - o) @ ax < .045 and np.ptp(P[k], 0).max() < 2.6 * r]; own |= {int(k[0]) for k in mates}
        for k in [q] + mates: P[k] = (P[k] - o) @ R.T + o + nn * up; N[k] = N[k] @ R.T
        c2 = o + nn * ((c - o) @ nn)
        for k in little:   # a seam that runs on under a button is not sewn over it
            if int(k[0]) in own: continue
            d = P[k] - c2; h = d @ nn; a = np.linalg.norm(d - np.outer(h, nn), axis=1); u_ = (a < r * .99) & (np.abs(h) < .035)
            if u_.all(): gone[k] = True
            elif u_.any(): P[k[u_]] -= np.outer(np.maximum(h[u_] + .004, 0), nn)
        pins.append((o + nn * ((c - o) @ nn), nn, r, q, (abs(up), ang)))
    at = np.cumsum(~gone) - 1; pins = [(c, a, r, at[q], e) for c, a, r, q, e in pins]; s.drop(gone)
    say.append(f'{len(pins)} buttons, moved up to {max([p[4][0] for p in pins] or [0]):.3f}, turned up to {max([p[4][1] for p in pins] or [0]):.0f} deg'); return pins
def under(s, TC, tri, x, n, up=.035, down=.045, own=False):   # the cloth right under a point: where, which way it faces, and the corner whose bones it hangs on. own: of several cloths that lie there, the one it is nearest to, not the topmost
    h = TC.ray_cast(V(x + n * up), V(-n), up + down)
    if own and h[0] is not None:
        go, all_ = h[3], []
        while h[0] is not None and len(all_) < 8:
            if np.array(h[1]) @ n > .3: all_.append((abs(go - up), h))
            h = TC.ray_cast(V(x + n * (up - go - 2e-4)), V(-n), up + down - go - 2e-4); go += 2e-4 + (h[3] or 0)
        h = min(all_, key=lambda a: a[0])[1] if all_ else (None,)
    if h[0] is None: h = TC.find_nearest(V(x), .018)
    if h[0] is None: return None
    t = tri[h[2]]; q = np.array(h[0]); return q, np.array(h[1]), t[np.linalg.norm(s.D['p'][t] - q, axis=1).argmin()]
def sew(s, pins, say):
    """every stitch lies on the cloth it was made in, and goes where that cloth goes: one in six had sunk in, or hung over it, since the clothes were shaped anew"""
    D = s.D; P, N = D['p'], D['n']; uv = np.array([bool(x.get('uv')) for x in s.J['mats']]); tri = s.T[uv[D['m'][s.T[:, 0]]]]; TC = tree(P, tri); n_, far = 0, 0.; held = set()
    for c, ax, r, _, _ in pins:   # the thread in the holes of a button lies on the button
        for k in s.parts(('thread',)): d = P[k].mean(0) - c; h = d @ ax; held |= {int(k[0])} if -.003 < h < .06 and np.linalg.norm(d - h * ax) < r * .8 and np.ptp(P[k], 0).max() < 2.2 * r else set()
    for q in s.parts(('thread',)):
        if len(q) % 3 or not 3 <= len(q) // 3 <= 6 or int(q[0]) in held: continue
        X = P[q].reshape(-1, 3, 3); K = X.mean(1); w = np.linalg.norm(X[:, 0] - X[:, 2], axis=1).max(); nn = unit(N[q].reshape(-1, 3, 3)[:, 1].mean(0)); t = K[-1] - K[0]; L = np.linalg.norm(t)
        if L < 1e-4 or w > .02 or L > .08: continue
        H = [under(s, TC, tri, k, nn, own=True) for k in K]
        if sum(h is not None for h in H) < max(2, len(K) - 1): continue
        z = np.array([(h[0] - k) @ nn if h is not None else np.nan for h, k in zip(H, K)]); z = np.where(np.isfinite(z), z, np.nanmean(z))
        if np.median(z) > .030 or np.ptp(z) > .030: continue   # it lies under another cloth, or over an edge
        m = unit(np.mean([h[1] * np.sign(h[1] @ nn) for h in H if h is not None], 0))
        if m @ nn < .5: continue
        t = unit(t); t1 = unit(t - m * (t @ m)); b, b1 = np.cross(nn, t), np.cross(m, t1); A, B = np.stack([t, b, nn]), np.stack([t1, b1, m]); O = (X - K[:, None]) @ A.T @ B; stout = STOUT.get(os.path.basename(s.f)[:-5]); a = np.linspace(0, 1, len(K)); f_ = stout[1] if stout and s.names[D['m'][next(h[2] for h in H if h is not None)]] == stout[0] else 1.; O, w = O * f_, w * f_; new = K + nn * z[:, None] + m * (w * (.06 + .16 * np.sin(np.pi * a)))[:, None]; far = max(far, np.abs(z).max()); P[q] = (new[:, None] + O).reshape(-1, 3); N[q] = unit(N[q] @ A.T @ B); c = np.repeat([h[2] if h is not None else -1 for h in H], 3); c[c < 0] = c[c >= 0][0]; n_ += 1
        for k in ('b', 'w', 'coat'): D[k][q] = D[k][c]
    for c, ax, r, q, _ in pins:   # a button is stiff: all of it hangs on the cloth under its middle
        h = under(s, TC, tri, c, ax)
        if h is None: continue
        o = P[q].mean(0); near = [k for k in s.parts(SMALL) if np.linalg.norm(P[k].mean(0) - o) < r * 1.1 and np.ptp(P[k], 0).max() < 2.6 * r and (P[k].mean(0) - c) @ ax > .001]
        for k in ('b', 'w', 'coat'): D[k][np.concatenate([q] + near)] = D[k][h[2]]
    say.append(f'{n_} stitches laid on the cloth, moved up to {far:.3f}')
def laced(s, pins, say):
    """a button with four holes and no thread in them is sewn on, crosswise"""
    D = s.D; P = D['p']; th = [i for i, n in enumerate(s.names) if n == 'thread']; n_ = 0
    if not th: return
    pale = max(th, key=lambda i: sum(s.J['mats'][i]['base'])); little = s.parts(SMALL); mid = np.array([P[k].mean(0) for k in little]).reshape(-1, 3); T = [s.T]
    for c, ax, r, q, _ in pins:
        d = mid - c; h = d @ ax; near = [k for k, a, z in zip(little, np.linalg.norm(d - np.outer(h, ax), axis=1), h) if a < r * .8 and -.003 < z < .06]; H = [k for k in near if s.names[D['m'][k[0]]] == 'mouth' and len(k) == 8]
        if len(H) != 4 or len(near) != 4: continue
        H = np.array([P[k].mean(0) for k in H]); o = H.mean(0); u, v = (x[0] for x in frame(ax[None])); H = H[np.argsort(np.arctan2((H - o) @ v, (H - o) @ u))]; n_ += 1
        for i in (0, 1):
            a, b = H[i], H[i + 2]; t = unit(b - a); w = np.cross(ax, t); X = np.array([a + (b - a) * f + ax * (z + .0017 * i * (1 if z > 0 else 0) - (.0013 if j else 0)) + w * j * .0029 for f, z in ((-.06, -.0030), (.16, .0021), (.84, .0021), (1.06, -.0030)) for j in (-1, 0, 1)]); N = {k: np.repeat(D[k][q[:1]], 12, 0) for k in D}; N['p'] = X; N['n'] = np.array([unit(ax + w * j * .9) for _ in range(4) for j in (-1, 0, 1)]); N['m'][:] = pale; N['fur'][:] = 0; N['ao'] = np.full(12, np.median(D['ao'][q]))
            t_ = np.array([x for y in range(3) for j in range(2) for v_ in [y * 3 + j] for x in ((v_, v_ + 1, v_ + 4), (v_, v_ + 4, v_ + 3))]); g = np.cross(X[t_[:, 1]] - X[t_[:, 0]], X[t_[:, 2]] - X[t_[:, 0]]) @ ax < 0; t_[g] = t_[g][:, ::-1]; T.append(t_ + s.add(N))
    s.T = np.concatenate(T)
    if n_: say.append(f'{n_} buttons sewn on')
def ball(f):   # a round thing with as few corners as it takes: twenty faces, each cut f times along its edges
    g = (1 + 5 ** .5) / 2; A = np.array([(-1, g, 0), (1, g, 0), (-1, -g, 0), (1, -g, 0), (0, -1, g), (0, 1, g), (0, -1, -g), (0, 1, -g), (g, 0, -1), (g, 0, 1), (-g, 0, -1), (-g, 0, 1)]); B = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]; X, T, at = [], [], {}
    def v(x): x = x / np.linalg.norm(x); return at.setdefault(tuple(np.round(x, 5)), len(at)) if tuple(np.round(x, 5)) in at else (X.append(x), at.setdefault(tuple(np.round(x, 5)), len(at)))[1]
    for a, b, c in B: p = lambda i, j: v(A[a] * (f - i - j) + A[b] * i + A[c] * j); T += [t for i in range(f) for j in range(f - i) for t in [(p(i, j), p(i + 1, j), p(i, j + 1))] + ([(p(i + 1, j), p(i + 1, j + 1), p(i, j + 1))] if i + j < f - 1 else [])]
    return np.array(X), np.array(T)
def pearls(s, say):
    """a string of pearls: each is a ball again (they had eight corners round the neck, and a crease across every one in front where its first row met its last)"""
    D = s.D; P = D['p']; gone = np.zeros(len(P), bool); new, n_ = [], 0
    for q in s.parts(('pearl',)):
        X = P[q]; o = (X.min(0) + X.max(0)) / 2; r = np.linalg.norm(X - o, axis=1); R = np.ptp(X, 0) / 2
        if R.max() > .034 or R.min() < .8 * R.max() or r.min() < .74 * r.max(): continue
        B, T = ball(4 if R.max() > .022 else 3); N_ = {k: np.repeat(v[q[:1]], len(B), axis=0) for k, v in D.items()}; N_['p'] = o + B * R * 1.01; N_['n'] = B; N_['ao'][:] = D['ao'][q].mean(); new.append((N_, T)); gone[q] = True; n_ += 1
    was = len(P); T = [s.T] + [s.add(N_) + t for N_, t in new]; s.T = np.concatenate(T); s.drop(np.r_[gone, np.zeros(len(D['p']) - was, bool)])
    if n_: say.append(f'{n_} pearls')
def rejoin(s, say):
    """a cord whose middle was once carried off a little way, as a piece of its own, goes back into its line"""
    P = s.D['p']; n_ = 0
    for q in s.parts(('floss',)):
        if len(q) < 120: continue
        k = stride(q, s.T[np.isin(s.T[:, 0], q)])
        if not k: continue
        K = P[q].reshape(-1, k, 3)[:, :-1].mean(1); d = np.diff(K, axis=0); L = np.linalg.norm(d, axis=1); m = np.median(L); j = np.flatnonzero(L > 2.1 * m)
        if len(j) != 2 or j[1] - j[0] < 6 or np.median(np.abs(L - m)) > .12 * m: continue
        a, b = j; o = ((d[a] - unit(d[a - 1] + d[a + 1]) * m) - (d[b] - unit(d[b - 1] + d[min(b + 1, len(d) - 1)]) * m)) / 2
        if np.linalg.norm(o) < .08: P[q.reshape(-1, k)[a + 1:b + 1].ravel()] -= o; n_ += 1
    if n_: say.append(f'{n_} cords put back into their line')
def wind(s, say):
    """wire and yarn, round; and where the plies of a thread run"""
    D = s.D; gone = np.zeros(len(D['p']), bool); fresh = []; n_, st_ = 0, 0; adj = s.T; lo = np.full(len(D['p']), -1); own = {}
    P = s.parts(HARD + SMALL[:2]); lab = np.full(len(D['p']), -1)
    for i, q in enumerate(P): lab[q] = i
    tl = lab[adj[:, 0]]; o = np.argsort(tl, kind='stable'); tl = tl[o]; cut = np.searchsorted(tl, np.arange(len(P) + 1))
    for i, q in enumerate(P):
        t = adj[o[cut[i]:cut[i + 1]]]; k = stride(q, t); nm = s.names[D['m'][q[0]]]; yarn = nm in SMALL
        if not k: continue
        X = D['p'][q].reshape(-1, k, 3); R = len(X)
        if k == 3 and yarn:   # a stitch: three across, a few along
            K = X.mean(1); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(K, axis=0), axis=1))]; r = np.linalg.norm(X[:, 0] - X[:, 2], axis=1).max() / 2
            if L[-1] < 1e-4: continue
            ph = L[:, None] / (2.0 * max(r, .003)) + np.array([-.55, 0, .55])[None]; D['st'][q] = ((ph - np.round(ph.mean())) * 32767 / 8).ravel(); e = np.minimum(L, L[-1] - L) / L[-1]; D['ao'][q] *= (np.array([.58, 1., .58])[None] * (.50 + .50 * ss(0, .30, e))[:, None]).ravel(); st_ += 1; continue
        if np.linalg.norm(X[:, 0] - X[:, -1], axis=1).max() > 2e-4 or R < 4: continue
        K = X[:, :-1].mean(1); O = X[:, :-1] - K[:, None]; r = np.linalg.norm(O, axis=2).mean()
        loop = np.linalg.norm(K[0] - K[-1]) < .6 * r and R > 6; sg = np.diff(K, axis=0); L = np.linalg.norm(sg, axis=1)
        if L.min() < 1e-5 or r > .03 or r < .002: continue
        tn = unit(np.r_[sg[:1], sg[:-1] + sg[1:], sg[-1:]] if not loop else np.r_[[sg[-1] + sg[0]], sg[:-1] + sg[1:], [sg[-1] + sg[0]]]); an = np.arccos(np.clip((tn[1:] * tn[:-1]).sum(1), -1, 1)); big = r > .0052 and not (yarn and k < 6); tol = .00045 if big else .0012; Q = np.clip(np.ceil(np.sqrt(L * an / 8 / tol)), 1, 4).astype(int); k2 = k - 1 if nm in ('metal', 'brass') and k > 7 else (8 if big else 5)
        if Q.max() == 1 and k2 <= k - 1 and not yarn: continue
        fo = np.fft.fft(O, axis=1); m = k - 1; G = np.zeros((R, k2, 3), complex); h = (m - 1) // 2
        for j in range(-h, h + 1): G[:, j % k2] = fo[:, j % m]
        if m % 2 == 0 and k2 > m: G[:, m // 2] = fo[:, m // 2] / 2; G[:, -m // 2] = fo[:, m // 2] / 2
        elif m % 2 == 0: G[:, m // 2 % k2] = fo[:, m // 2]
        O2 = np.fft.ifft(G, axis=1).real * k2 / m; A, B, C, I0, U = [], [], [], [], []
        for j in range(R - 1):
            for u in np.arange(Q[j]) / Q[j]:
                a = u * u * (3 - 2 * u); K_ = K[j] * (1 - a) + K[j + 1] * a + (tn[j] * (u ** 3 - 2 * u * u + u) + tn[j + 1] * (u ** 3 - u * u)) * L[j]; A.append(K_); B.append(O2[j] * (1 - a) + O2[j + 1] * a); C.append(unit(tn[j] * (1 - u) + tn[j + 1] * u)); I0.append(j); U.append(u)
        A.append(K[-1]); B.append(O2[-1]); C.append(tn[-1]); I0.append(R - 2); U.append(1.); A, B, C, I0, U = map(np.array, (A, B, C, I0, U))
        if not loop: A = np.r_[[A[0] - C[0] * .6 * r], A, [A[-1] + C[-1] * .6 * r]]; B = np.r_[B[:1] * .52, B, B[-1:] * .52]; C, I0, U = (np.r_[x[:1], x, x[-1:]] for x in (C, I0, U))   # an end is round
        B = np.concatenate([B, B[:, :1]], 1); q0 = q.reshape(R, k)
        L2 = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A, axis=0), axis=1))]; nn = B - C[:, None] * (B * C[:, None]).sum(2, keepdims=True); d = np.roll(B[:, :-1], -1, 1) - np.roll(B[:, :-1], 1, 1); d = np.concatenate([d, d[:, :1]], 1); nf = np.cross(d, C[:, None]); nf = unit(nf * np.sign((nf * nn).sum(2, keepdims=True)))
        if not loop:
            for j, g_ in ((0, -1.3), (1, -.5), (-1, 1.3), (-2, .5)): nf[j] = unit(nf[j] + C[j] * g_)
        ph = L2[:, None] / (2.1 * r) + np.arange(k2 + 1)[None] / k2 * 3
        # the sheet of corners holds sixteen plies; a longer thread starts counting again, on a turn of corners of its own
        rows, sh = [], 0.
        for j in range(len(A)):
            if yarn and ph[j, -1] - sh > 7.5 and j: rows.append((j, sh)); sh += 14.
            rows.append((j, sh))
        if yarn: sh0 = 7.; rows = [(j, x + sh0) for j, x in rows]
        J_ = np.array([x[0] for x in rows]); S_ = np.array([x[1] for x in rows]); near = np.round(np.linspace(0, k - 1, k2 + 1)).astype(int); i0, u_ = I0[J_], U[J_]; qa, qb = q0[i0][:, near].ravel(), q0[i0 + 1][:, near].ravel(); w = np.repeat(u_, k2 + 1); N_ = {}
        for key, val in D.items():
            a, b = val[qa], val[qb]; N_[key] = a if val.dtype != float else (a * (1 - w if val.ndim == 1 else (1 - w)[:, None]) + b * (w if val.ndim == 1 else w[:, None]))
        N_['w'] = np.where(w[:, None] < .5, D['w'][qa], D['w'][qb]); N_['b'] = np.where(w[:, None] < .5, D['b'][qa], D['b'][qb]); N_['p'] = (A[J_][:, None] + B[J_]).reshape(-1, 3); N_['n'] = nf[J_].reshape(-1, 3)
        if yarn: N_['st'] = ((ph[J_] - S_[:, None]) * 32767 / 8).ravel()
        g = k2 + 1; f = np.array([x for a in range(len(J_) - 1) if J_[a] != J_[a + 1] for j in range(k2) for x in ((a * g + j + 1, (a + 1) * g + j, a * g + j), ((a + 1) * g + j + 1, (a + 1) * g + j, a * g + j + 1))]); z = (len(J_) - 1) * g
        if not loop: f = np.r_[f, [(0, j + 1, j) for j in range(1, k2 - 1)], [(z, z + j, z + j + 1) for j in range(1, k2 - 1)]]
        fn = np.cross(N_['p'][f[:, 1]] - N_['p'][f[:, 0]], N_['p'][f[:, 2]] - N_['p'][f[:, 0]]); side = (fn[:60] * N_['n'][f[:60, 0]]).sum(); f = f if side * np.sign((np.cross(D['p'][t[:, 1]] - D['p'][t[:, 0]], D['p'][t[:, 2]] - D['p'][t[:, 0]]) * D['n'][t[:, 0]]).sum()) > 0 else f[:, ::-1]
        fresh.append((N_, f)); gone[q] = True; n_ += 1
    was = len(D['p']); T = [s.T]
    for N_, f in fresh: T.append(s.add(N_) + f)
    s.T = np.concatenate(T); s.drop(np.r_[gone, np.zeros(len(s.D['p']) - was, bool)]); say.append(f'{n_} wires and yarns wound again, {st_} stitches')
def worked(s, n, say):
    """buttonholes: they were a black leaf with a few hairs round it. Now a narrow slit, a hole for the shank at the end by the edge, both lips wound close with thread, thread by thread, and a bar across the other end"""
    if n not in HOLE: return []
    D = s.D; P = D['p']; cl, tm, tone = HOLE[n]; c_ = s.names.index(cl)
    if tone and tm not in s.names: s.J['mats'].append({'base': [1, 1, 1], 'coat': 0, 'dyed': 1, 'linked': False, 'metal': 0, 'name': tm, 'rough': .82, 'sheen': .15, 'spec': .25, 'sss': 0}); s.names.append(tm)
    tm = s.names.index(tm) if tone else tm; tone = tone or (1, 1, 1); own = s.T[D['m'][s.T[:, 0]] == c_]; rng = np.random.default_rng(len(P)); gone = np.zeros(len(P), bool); H = []
    for q in s.parts(('mouth',)):
        o = P[q].mean(0); e, U = np.linalg.eigh((P[q] - o).T @ (P[q] - o)); d = U[:, 2]; L = np.ptp((P[q] - o) @ d)
        if len(q) in (12, 21) and .5 < o[1] < 2.4 and o[2] > .2 and o[0] < -.04 and .05 < L < .09 and np.ptp((P[q] - o) @ U[:, 1]) < .03: H.append((q, o, d * np.sign(d[0] - .2 * d[2]), L)); gone[q] = True
    for q in s.parts(('thread', 'ribs')) + s.parts(('floss',)):
        if len(q) in (9, 12) and any(np.linalg.norm((x := P[q].mean(0) - o) - d * np.clip(x @ d, -L / 2, L / 2)) < .023 for _, o, d, L in H): gone[q] = True
    TC = tree(P, own); new, tr, kind, count = {k: [] for k in D}, [], [], 0; n0 = len(P)
    def put(X, N, i, st, ao, mat, col): a = sum(len(x) for x in new['p']); k = len(X); new['p'].append(X); new['n'].append(N); new['r'].append(X * 32767 / 4); new['st'].append(np.c_[st, np.zeros(k)][:, :D['st'].shape[1]] if D['st'].ndim > 1 else st); new['m'].append(np.full(k, mat)); new['c'].append(np.repeat(np.array(col, float)[None], k, 0)); new['ao'].append(D['ao'][i] * ao); new['fur'].append(np.zeros(k)); [new[j].append(D[j][i]) for j in new if j not in ('p', 'n', 'r', 'st', 'm', 'c', 'ao', 'fur')]; return a
    for q, o, d, L in H:
        h = under(s, TC, own, o, unit(D['n'][q].mean(0)))
        if h is None: gone[q] = False; continue
        m = unit(h[1] * np.sign(h[1] @ D['n'][q].mean(0))); d = unit(d - m * (d @ m)); u = np.cross(m, d); A = o + d * (L / 2 - .004); L = L - .006; memo = {}
        def lie(x, y):   # the cloth there
            k = (round(x, 4), round(y, 4))
            if k not in memo: g = under(s, TC, own, A - d * x + u * y, m, up=.022); memo[k] = g if g is not None else (A - d * x + u * y, m, h[2])
            return memo[k]
        a = lambda x: .0011 + .0010 * np.sin(np.pi * np.clip(x / L, 0, 1)); wide, eye, pitch, R = .0102, .0044, .0040, .0023; S = []
        for sd in (1, -1):
            x = .0062
            while x < L - .001: j = rng.uniform(-.0007, .0007); S.append(((x, sd * a(x)), (x + j, sd * (a(x) + wide * rng.uniform(.88, 1.10))), 0.)); x += pitch * rng.uniform(.9, 1.1)
        g = np.arange(-2.05, 2.06, pitch / (eye + wide * .45)); S += [((-eye * np.cos(t), eye * np.sin(t)), (-(eye + wide * k) * np.cos(t + j), (eye + wide * k) * np.sin(t + j)), .0004) for t, k, j in zip(g, rng.uniform(.88, 1.06, len(g)), rng.uniform(-.05, .05, len(g)))]
        b = wide + .0042; S += [((L - .0006 + .0026 * i, -b * rng.uniform(.9, 1.05)), (L - .0006 + .0026 * i + rng.uniform(-.0008, .0008), b * rng.uniform(.9, 1.05)), .0021) for i in range(5)]   # the bar
        T_ = np.linspace(-1, 1, 5) * np.pi / 2; lips = []
        for (x0, y0), (x1, y1), lift in S:
            bar = lift > .001; f = np.array([0, .14, .5, .86, 1]) if bar else np.array([-.10, .08, .40, .76, 1.]); z = np.array([-.0016, .0012, .0019, .0012, -.0016] if bar else [-.0026, .0012, .0024, .0012, -.0018]) + lift; X, N, I = [], [], []; t2 = unit(np.array([x1 - x0, y1 - y0])); w2 = np.array([-t2[1], t2[0]])
            for k, z_ in zip(f, z):
                x, y = x0 + (x1 - x0) * k, y0 + (y1 - y0) * k; c = lie(x, y); cm = unit(c[1] * np.sign(c[1] @ m)); w3 = unit(-d * w2[0] + u * w2[1]); w3 = unit(w3 - cm * (w3 @ cm)); r = R * (1. if .05 < k < .95 else .72)
                for t in T_: X.append(c[0] + cm * (z_ + r * np.cos(t)) + w3 * r * np.sin(t)); N.append(unit(cm * (np.cos(t) + .05) + w3 * np.sin(t))); I.append(c[2])
            X, N = np.array(X), np.array(N); l = np.linalg.norm(np.array([x1 - x0, y1 - y0])); ph = (f[:, None] * l / (2 * max(R, .003)) + .55 * np.sin(T_)[None]); ph = (ph - np.round(ph.mean())) * 32767 / 8; fade = np.array([.45, .80, 1., .92, .60] if not bar else [.6, .9, 1, .9, .6])
            k = put(X, N, np.array(I), ph.ravel(), (fade[:, None] * (.50 + .50 * np.cos(T_) ** .7)[None]).ravel(), tm, np.sqrt(np.clip(np.array(tone) * rng.uniform(.84, 1.06), 0, 1)) * 255); lips.append((k, len(X)))
            for i in range(4):
                for j in range(4): v = k + i * 5 + j; tr += [(v, v + 1, v + 6), (v, v + 6, v + 5)]
        # the slit, and the round end of it: one sees into the dark of the coat
        xs = np.linspace(-eye * .8, L, 12); X, N, I = [], [], []
        for x in xs:
            hw = eye * np.sqrt(max(0., 1 - (min(x, .8 * eye) / eye) ** 2)) * 1.15 if x < eye * .8 else a(x) * 1.25
            for y in (-hw, 0, hw): c = lie(x, y); cm = unit(c[1] * np.sign(c[1] @ m)); X.append(c[0] + cm * .0011); N.append(cm); I.append(c[2])
        k = put(np.array(X), np.array(N), np.array(I), np.zeros(len(X)), np.full(len(X), .35), s.names.index('mouth'), np.sqrt(np.clip(np.array(s.J['mats'][c_]['tint']) * .16 + .002, 0, 1)) * 255)
        for i in range(len(xs) - 1):
            for j in range(2): v = k + i * 3 + j; tr += [(v, v + 1, v + 4), (v, v + 4, v + 3)]
        kind += lips + [(k, len(X))]; count += 1
    if not count: return []
    o = s.add({k: np.concatenate(v) for k, v in new.items()}); t = np.array(tr) + o; X = s.D['p'][t]; bad = (np.cross(X[:, 1] - X[:, 0], X[:, 2] - X[:, 0]) * s.D['n'][t].sum(1)).sum(1) < 0; t[bad] = t[bad][:, ::-1]; s.T = np.r_[s.T, t]; gone = np.r_[gone, np.zeros(len(s.D['p']) - n0, bool)]; at = np.cumsum(~gone) - 1; s.drop(gone); say.append(f'{count} buttonholes worked, {len(t)} triangles'); return [at[np.arange(o + k, o + k + c)] for k, c in kind]
def cut(s, drive, soft_, pins, say):
    """the cloth is cut finer and finer towards what is fixed on it; an edge is cut the same way for both of its sides, so nothing comes apart"""
    D = s.D; J = s.J; P0 = D['p']; m = D['m']; n0 = len(P0); uv = np.array([bool(x.get('uv')) for x in J['mats']]); tm = m[s.T[:, 0]]; head = (D['w'] * np.isin(D['b'], (2, 3, 10, 11))).sum(1) > .5; tc = np.flatnonzero(uv[tm] & ~head[s.T].any(1)); TC = tree(P0, s.T[tc]); hv = np.unique(np.r_[drive.ravel(), soft_.ravel()]); KH = cKDTree(P0[hv]); T1 = tree(P0, drive) if len(drive) else None; T2 = tree(P0, soft_) if len(soft_) else None
    far = lambda x, r=.3: tuple((lambda h: h[3] if h[0] is not None else 9.)(t.find_nearest(V(x), r)) if t else 9. for t in (T1, T2)); ctr = P0[s.T[tc]].mean(1); near = tc[KH.query(ctr)[0] < REACH + .08]; see = []
    for t in near:   # only the cloth that can be seen: nothing lies over it but the thing itself
        c = P0[s.T[t]].mean(0); nn = unit(D['n'][s.T[t]].mean(0)); h = TC.ray_cast(V(c + nn * .0015), V(nn), .05); see.append(h[0] is None or abs(np.array(h[1]) @ nn) < .05)
    near = near[np.array(see, bool)]; tri = {int(t): [tuple(int(x) for x in s.T[t])] for t in near}; P, N = list(P0), list(D['n']); W = list(np.unique(np.round(P0 * 32767 / 4).astype(int), axis=0, return_inverse=True)[1].ravel()); wid, done, par, dist = {}, {}, [], {}
    at = lambda i: dist.setdefault(i, far(P[i])); key = lambda u, v: (min(W[u], W[v]), max(W[u], W[v]))
    def mid(i, j):
        k = (i, j) if i < j else (j, i)
        if k in done: return done[k]
        i, j = k; g = len(P); P.append((P[i] + P[j]) / 2); N.append(unit(N[i] + N[j])); W.append(wid.setdefault(key(i, j), 10 ** 7 + len(wid))); par.append((i, j)); done[k] = g; return g
    def long_(u, v):
        a, b, c = at(u), at(v), far((P[u] + P[v]) / 2); d1, d2 = min(a[0], b[0], c[0]), min(a[1], b[1], c[1]); L = np.linalg.norm(P[u] - P[v]); w = min(FINE + .5 * d1 if d1 < REACH else 9., SOFT + .6 * d2 if d2 < REACH * .7 else 9.)
        if L <= w: return False
        x = (P[u] + P[v]) / 2; return L > w * (2.4 if any(np.linalg.norm((x - c_) - ax * ((x - c_) @ ax)) < r - .012 and abs((x - c_) @ ax) < .03 for c_, ax, r, _, _ in pins) else 1.)   # nobody sees the cloth under a button
    for _ in range(7):
        todo, seen = set(), {}
        for T in tri.values():
            for x in T:
                for u, v in ((x[0], x[1]), (x[1], x[2]), (x[2], x[0])):
                    k = key(u, v)
                    if k not in seen: seen[k] = long_(u, v); todo |= {k} if seen[k] else set()
        if not todo: break
        for t in tc:   # the neighbours that share such an edge are cut along it too
            if (t := int(t)) not in tri and any(key(u, v) in todo for u, v in (lambda x: ((x[0], x[1]), (x[1], x[2]), (x[2], x[0])))(s.T[t])): tri[t] = [tuple(int(x) for x in s.T[t])]
        for t in tri:
            out = []
            for x in tri[t]:
                x = list(x); f = [key(x[i], x[(i + 1) % 3]) in todo for i in range(3)]; c = sum(f)
                if not c: out.append(tuple(x))
                elif c == 3: p, q, r = (mid(x[i], x[(i + 1) % 3]) for i in range(3)); out += [(x[0], p, r), (p, x[1], q), (r, q, x[2]), (p, q, r)]
                elif c == 1: i = f.index(True); x = x[i:] + x[:i]; p = mid(x[0], x[1]); out += [(x[0], p, x[2]), (p, x[1], x[2])]
                else: i = f.index(False); x = x[i:] + x[:i]; p = mid(x[1], x[2]); q = mid(x[2], x[0]); out.append((p, x[2], q)); out += [(x[0], x[1], p), (x[0], p, q)] if np.linalg.norm(P[x[0]] - P[p]) < np.linalg.norm(P[x[1]] - P[q]) else [(x[0], x[1], q), (x[1], p, q)]
            tri[t] = out
    X = {k: [] for k in D}; full = {k: list(v) for k, v in D.items() if k not in ('p', 'n')}
    for i, j in par:
        for k, v in full.items():
            if k in ('b', 'w'): continue
            v.append((v[i] + v[j]) / 2 if D[k].dtype == float else v[i] if D[k].dtype == int else v[i] and v[j])
        q = {}
        for e in (i, j):
            for b, w in zip(full['b'][e], full['w'][e]):
                if w > 0: q[int(b)] = q.get(int(b), 0) + float(w) / 2
        q = sorted(q.items(), key=lambda x: -x[1])[:4]; z = sum(x[1] for x in q); full['b'].append(np.array([x[0] for x in q] + [0] * (4 - len(q)))); full['w'].append(np.array([x[1] / z for x in q] + [0.] * (4 - len(q))))
    for k, v in full.items(): D[k] = np.array(v, D[k].dtype)
    D['p'], D['n'] = np.array(P), np.array(N); keep = np.ones(len(s.T), bool); keep[list(tri)] = False; assert not (~keep[:J['fur'] // 3]).any(); s.T = np.r_[s.T[keep], np.array([x for T in tri.values() for x in T])]; fine = np.unique([v for T in tri.values() for x in T for v in x]); say.append(f'cloth {n0} -> {len(P)} corners'); return fine, np.array(W)
def press(s, fine, W, drive, soft_, pins, rng):
    D = s.D; X, Nn = D['p'].copy(), D['n'].copy(); G = len(X); uv = np.array([bool(x.get('uv')) for x in s.J['mats']]); g_ = np.zeros(G, bool); g_[fine] = True; loose = np.isin(D['m'], [i for i, k in enumerate(s.names) if k == 'thread']); P1, N1 = X.copy(), Nn.copy(); pinned = np.zeros(G, bool); pinned[np.unique(np.concatenate([p[3] for p in pins])) if pins else []] = True
    for c, ax, r, q, _ in pins:
        u, v = (x[0] for x in frame(ax[None])); k = int(rng.integers(6, 9)); ph = rng.uniform(0, 6.28, 3); am = rng.uniform(.6, 1.1); size = np.clip(r / .045, .7, 1.5)
        def height(x, y):
            d = np.hypot(x, y) - r; t = np.arctan2(y, x); folds = np.cos(k * t + ph[0] + .5 * np.sin(2 * t + ph[1])) * .7 + .3 * np.cos((k + 4) * t + ph[2])
            return -.0060 * ss(.004, -.008, d) + .0058 * size * np.exp(-((d - .019) / .0135) ** 2) * (1 + .25 * np.cos(t + ph[1])) + am * .0024 * size * folds * ss(.000, .010, d) * np.exp(-np.maximum(d, 0) / .028)
        d = X - c; z = d @ ax; x, y = d @ u, d @ v; near = (np.hypot(x, y) < r + .075) & (np.abs(z) < .045); g = near & g_ & (Nn @ ax > .3); fade = ss(r + .075, r + .050, np.hypot(x, y)); h = height(x, y) * fade; P1[g] += np.outer(h[g], ax); e = .002
        gx, gy = (height(x + e, y) - height(x - e, y)) / (2 * e) * fade, (height(x, y + e) - height(x, y - e)) / (2 * e) * fade; N1[g] = unit(N1[g] - gx[g, None] * u - gy[g, None] * v); g = near & loose & (np.hypot(x, y) > r * 1.05); P1[g] += np.outer(h[g], ax)   # a stitch that lies there rides on it
    # wire, pearls and wool: the cloth gives under them, as far as they touch it at all
    t = [x for x in (drive, soft_) if len(x)]
    if t:
        t = np.concatenate(t); t = t[~pinned[t[:, 0]]]
        if len(t):
            TH = tree(X, t); D0 = P1.copy(); wn = np.zeros((W.max() + 1, 3)); np.add.at(wn, W, Nn); wn = unit(wn)[W]
            for i in fine:
                h = TH.find_nearest(V(X[i]), .05)
                if h[0] is None: continue
                d = np.array(h[0]) - X[i]; z = d @ wn[i]; a = np.linalg.norm(d - wn[i] * z); w = ss(.016, .002, z) * ss(-.02, -.008, z); P1[i] += wn[i] * (w * (-.0042 * ss(.006, .000, a) + .0036 * np.exp(-((a - .013) / .0085) ** 2)))
            tt = s.T[np.isin(s.T, fine).all(1)]; area = lambda Y: np.cross(Y[tt[:, 1]] - Y[tt[:, 0]], Y[tt[:, 2]] - Y[tt[:, 0]])
            def vn(Y): o = np.zeros((W.max() + 1, 3)); a = area(Y); [np.add.at(o, W[tt[:, k]], a) for k in range(3)]; return unit(o)[W]
            d = vn(P1) - vn(D0); N1[fine] = unit(N1[fine] + d[fine])
    D['p'], D['n'] = P1, N1
def bake(s, fine, drive, soft_, say):
    D = s.D; X, N = D['p'], D['n']; H = np.concatenate([x for x in (drive, soft_) if len(x)]); TH = tree(X, H); uv = np.array([bool(x.get('uv')) for x in s.J['mats']]); hv = np.unique(H); KH = cKDTree(X[hv]); fv = fine[KH.query(X[fine])[0] < REACH + .035]; fv = fv[[TH.find_nearest(V(X[i]), REACH + .03)[0] is not None for i in fv]]; R = rays(80); FAR = .13
    hm, vm = np.meshgrid((np.arange(4) + .5) / 2 - 1, (np.arange(3) + .5) / 1.5 - 1); L = np.array([[(np.sin(a + x * LAMP[0]) * np.cos(EL + y * LAMP[1]), np.sin(EL + y * LAMP[1]), np.cos(a + x * LAMP[0]) * np.cos(EL + y * LAMP[1])) for x, y in zip(hm.ravel(), vm.ravel())] for a in AZ]); dark = np.zeros((len(X), 5)); ao = D['ao']
    def lamps(T, i, o): return [np.mean([0 if x @ N[i] < .02 or (h := T.ray_cast(V(o), V(x), .11))[0] is None else ss(.11, .06, h[3]) for x in Q]) if (Q @ N[i]).max() > -.1 else 0. for Q in L]   # a side that is turned from the lamp is dark by itself: it does not stand in its own way
    u, v = frame(N[fv]); N2 = N.copy(); oc_ = []
    for j, i in enumerate(fv):
        d = R[:, :1] * u[j] + R[:, 1:2] * v[j] + R[:, 2:] * N[i]; o = X[i] + N[i] * .0015; w = np.array([0. if (h := TH.ray_cast(V(o), V(x), FAR))[0] is None else 1 - (h[3] / FAR) ** 1.5 for x in d]); k = w.mean(); oc_.append(k); ao[i] *= np.clip((1 - k) ** 1.15, .10, 1)
        if k > .01: N2[i] = unit(N[i] + (unit(((1 - w)[:, None] * d).sum(0)) - N[i]) * .6 * min(k * 2., 1))
        dark[i] = lamps(TH, i, o)
    # the hard thing itself: no light in its own corners, nor where it meets the cloth
    TA = tree(X, np.r_[H, s.T[np.isin(s.T, fine).all(1)]]); R2 = rays(56); hd = np.unique(drive) if len(drive) else np.zeros(0, int); hs = np.setdiff1d(hv, hd); K, inv = np.unique(np.round(np.c_[X[hv] * 8000, N[hv] * 30]).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); rep = np.zeros(len(K), int); rep[inv] = hv; oc = np.zeros(len(K)); dk = np.zeros((len(K), 5)); u, v = frame(N[rep])
    for j, i in enumerate(rep): d = R2[:, :1] * u[j] + R2[:, 1:2] * v[j] + R2[:, 2:] * N[i]; o = X[i] + N[i] * .0010; oc[j] = np.mean([0. if (h := TA.ray_cast(V(o), V(x), .08))[0] is None else 1 - h[3] / .08 for x in d]); dk[j] = lamps(TA, i, o)
    ao[hv] = np.clip(np.maximum(ao[hv], 165) * np.clip((1 - oc[inv]) ** 1.5, .07, 1), 8, 255); dark[hv] = dk[inv]; D['n'] = N2; q = np.round(np.clip(dark, 0, 1) * 7).astype(int); code = (q * 8 ** np.arange(5)).sum(1); code[hv] = np.maximum(code[hv], 8 ** 4); on = np.zeros(len(X), bool); on[hv] = True; on[fv] = D['fur'][fv] >= 0
    if 'run' in D: on &= ~D['run']
    on &= code > 0; D['fur'][on] = code[on]; say.append(f'shade beside them {np.percentile(1 - np.array(oc_), 10):.2f}, lamp kept off {np.percentile(dark[fv][:, 1], 90):.2f}')
def run(f, n):
    s = Puppet(f); assert not s.J.get('stud'), n + ': done already'; say = []; n0 = len(s.D['p']); g = np.random.default_rng(sum(map(ord, n)))
    lab = lambda: {k: v for k, v in s.D.items()}; pins = sit(s, say); mark = [s.D['p'][p[3]].mean(0) for p in pins]; sew(s, pins, say); laced(s, pins, say); pearls(s, say); rejoin(s, say); wind(s, say); lips = worked(s, n, say); P = s.D['p']; H = s.parts(HARD); S = [q for q in s.parts(('floss',)) if len(q) > 60 and np.ptp(P[q], 0).max() > .03 and np.ptp(P[q], 0).max() < .4 and P[q].mean(0)[1] < 2.34] + lips
    pins = [(c, ax, r, next(q for q in H if np.linalg.norm(P[q].mean(0) - o) < .004), e) for (c, ax, r, _, e), o in zip(pins, mark)]; one = []
    for p in sorted(pins, key=lambda x: -x[2]):   # a rivet may be made of a plate and a knob: they go in together
        j = next((i for i, y in enumerate(one) if np.linalg.norm(p[0] - y[0]) < .03), None)
        if j is None: one.append(p)
        else: one[j] = (*one[j][:3], np.r_[one[j][3], p[3]], one[j][4])
    beads = [q for q in H if s.names[s.D['m'][q[0]]] == 'pearl' and not any(np.isin(q[0], p[3]) for p in one)]; lab_ = np.zeros(len(P), int)
    for q in H: lab_[q] = 1
    for q in S + beads: lab_[q] = 2
    t = lab_[s.T]; drive, soft_ = s.T[(t == 1).all(1)], s.T[(t == 2).all(1)]
    if not len(drive) + len(soft_): print(n, 'nothing on the clothes'); return
    fine, W = cut(s, drive, soft_, one, say); press(s, fine, W, drive, soft_, one, g); bake(s, fine, drive, soft_, say); s.save(); print(f'{n}: {n0} -> {len(s.D["p"])} corners, {len(s.T)} triangles | ' + ' | '.join(say), flush=True)
if __name__ == '__main__':
    Q = ['nubi', 'bang', 'nugu', 'dani', 'chuk', 'oks', 'yeong'] if sys.argv[1] == 'all' else sys.argv[1].split(','); G_ = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', 'game', '3d')
    for n in Q: run(f'{G_}/{n}.json', n)
