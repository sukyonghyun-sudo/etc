"""python tools/muzzle.py game/3d : the white of the dog's muzzle, blaze and throat faded into the brown as if it had been sprayed. It is white cloth joined to brown cloth now: one clean line, drawn in a little by the seam. Once only."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
from scipy.sparse import coo_matrix, diags
K = 4 / 32767; unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
f = f'{D}/button.json'; J = json.load(open(f)); assert not J.get('muzzle'); a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); n0 = len(a); t = np.frombuffer(un(J['i']), '<u2').reshape(-1, 3).astype(int); cut = J['fur'] // 3; fur, rest = t[:cut], t[cut:]
P = a['p'] * K; bb = a['b'][np.arange(n0), a['w'].argmax(1)]; c = a['c'].astype(float); sat = c[:, 0] - c[:, 2]; two = ((a['m'] & 15) == 0) & (c[:, 0] > 135) & (abs(c[:, 0] - c[:, 1] - 24) < 16) & (np.isin(bb, (2, 3)) | (np.isin(bb, (12, 1)) & (P[:, 1] > 2.22) & (P[:, 1] < 3)))
W = np.zeros((n0, 19)); np.add.at(W, (np.repeat(np.arange(n0), 4), a['b'].ravel()), a['w'].ravel() / 255.); N = a['n'] / 127.; hd = np.isin(bb, (2, 3)) & (P[:, 2] > .05); inner = hd & ((N[:, 1] < -.55) & (P[:, 1] > -.26) & (P[:, 1] < -.12) | (N[:, 1] > .15) & (W[:, 3] > .08) & (P[:, 1] < -.15)); two &= ~inner   # the lips, where the cloth rolls into the mouth, stay as they are
tan = np.median(c[two & (c[:, 2] < 116)], 0); white = np.median(c[two & (c[:, 2] > 168)], 0); print('tan', tan, 'white', white, two.sum()); w = np.clip((c[:, 2] - tan[2]) / (white[2] - tan[2]), 0, 1); w[~two] = 0
_, iv = np.unique(np.c_[a['p'], np.isin(bb, (12, 1))], axis=0, return_inverse=True); iv = iv.ravel(); n = iv.max() + 1; q = fur[two[fur].all(1)]; e = iv[np.r_[q[:, :2], q[:, 1:], q[:, [0, 2]]]]; e = e[e[:, 0] != e[:, 1]]; A = coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; deg = np.maximum(np.asarray(A.sum(1)).ravel(), 1); x = np.zeros(n); cn = np.zeros(n); np.add.at(x, iv, w); np.add.at(cn, iv, 1); x /= np.maximum(cn, 1)
from scipy.spatial import cKDTree
part = np.where(np.isin(bb, (12, 1)), 2, np.where(bb == 3, 1, 0)); ar = np.zeros(n0); g_ = np.linalg.norm(np.cross(P[fur[:, 1]] - P[fur[:, 0]], P[fur[:, 2]] - P[fur[:, 0]]), axis=1); [np.add.at(ar, fur[:, k], g_) for k in range(3)]; x = np.zeros(n0); raw = np.zeros(n0); np.add.at(raw, iv, 0) if n > n0 else None
def field(k, Q, h):   # the same white, seen through frosted glass: the scissors follow that line, not every speck of the spray
    o = np.flatnonzero(two & (part == k) & (ar > 0)); T = cKDTree(P[o]); out_ = np.zeros(len(Q))
    for i, l in enumerate(T.query_ball_point(Q, 3 * h)):
        l = np.array(l, int)
        if not len(l): l = np.array([T.query(Q[i])[1]])
        u = ar[o[l]] * np.exp(-((P[o[l]] - Q[i]) ** 2).sum(1) / 2 / h / h) + 1e-12; out_[i] = (u * w[o[l]]).sum() / u.sum()
    return out_
part = np.where(np.isin(bb, (12, 1)), 2, 0)
for k in (0, 2): o = np.flatnonzero(two & (part == k)); x[o] = field(k, P[o], .055 if k == 0 else .07)
an_ = J['jaw']['ang']; pv = J['jaw']['piv']; r0 = zl = .77; r0 -= pv[2]; y0, z0 = pv[1] - r0 * np.sin(an_) - .03, pv[2] + r0 * np.cos(an_)   # the mouth is modelled open: where the point of the lower lip lies that meets the end of the upper line
o = np.flatnonzero(two & (part == 0) & (W[:, 3] > .02) & (P[:, 1] < -.15)); m_ = np.clip((W[o, 3] - .02) / .22, 0, 1); m_ = m_ * m_ * (3 - 2 * m_); x[o] = x[o] * (1 - m_) + m_ * np.clip(.5 + ((P[o, 2] - z0) * np.cos(an_) - (P[o, 1] - y0) * np.sin(an_) + .010 * np.sin(P[o, 1] * 19) + .008 * np.sin(P[o, 0] * 13)) * 3, 0, 1)   # the piece under the chin starts where the one on the lip ends
iv = np.arange(n0)
v = x[iv] - .5; v[abs(v) < .02] = .02; v[~two] = -1
s = two[fur].all(1) & (v[fur] > 0).any(1) & (v[fur] < 0).any(1); new, seen, inn, out = [], {}, [], []; nv = n0
for tr in fur[s]:
    up = v[tr] > 0; r = int(np.flatnonzero(up if up.sum() == 1 else ~up)[0]); A_, B, C = tr[r], tr[(r + 1) % 3], tr[(r + 2) % 3]; k = []
    for i, j in ((A_, B), (A_, C)):
        key = (min(i, j), max(i, j))
        if key not in seen:
            i, j = key; g = v[i] / (v[i] - v[j]); z = a[i].copy()
            for f_ in ('p', 'st', 'r', 'fur', 'c', 'ao'): z[f_] = np.round(a[i][f_] * (1 - g) + a[j][f_].astype(float) * g)
            z['n'] = np.round(unit(N[i] * (1 - g) + N[j] * g) * 127); u = W[i] * (1 - g) + W[j] * g; o = np.argsort(-u)[:4]; y = np.round(u[o] / u[o].sum() * 255); y[0] += 255 - y.sum(); z['b'] = np.where(y > 0, o, 0); z['w'] = y; seen[key] = nv; new.append(z); nv += 1
        k.append(seen[key])
    x_, y_ = k; one = [[A_, x_, y_]]; oth = [[x_, B, C], [x_, C, y_]]; (inn if up.sum() == 1 else out).extend(one); (out if up.sum() == 1 else inn).extend(oth)
ring = np.arange(n0, nv); a = np.r_[a, np.array(new, a.dtype)]; P = a['p'] * K; N = a['n'] / 127.
soft = np.clip((cKDTree(P[np.flatnonzero(inner)]).query(P[ring])[0] - .02) / .06, 0, 1); a['p'][ring] = np.round((P[ring] - N[ring] * (.013 * soft)[:, None]) / K); a['ao'][ring] = np.round(a['ao'][ring] * .60)   # the seam draws the cloth in
twin = a[ring].copy(); mp = np.arange(nv); mp[ring] = nv + np.arange(len(ring)); a = np.r_[a, twin]; inn = mp[np.array(inn)]; out = np.array(out); P = a['p'] * K
j = np.flatnonzero(two); wav = lambda i, h: 1 + .018 * np.sin(P[i, 0] * h + P[i, 1] * 7) + .014 * np.sin(P[i, 1] * h * 1.7 + P[i, 2] * 9)
IN = np.r_[j[v[j] > 0], nv + np.arange(len(ring))]; OUT = np.r_[j[(v[j] < 0) & (c[j, 2] > tan[2] + 3)], ring]
for i, col in ((IN, np.array((214, 204, 184.))), (OUT, tan)): a['c'][i] = np.clip(np.round(col * wav(i, 8.)[:, None]), 0, 255)
# small stitches across it, here and there drawn tighter
from mathutils.bvhtree import BVHTree
from mathutils import Vector
fa = np.r_[fur[~s], inn, out]; T = BVHTree.FromPolygons([tuple(q) for q in P], fa.tolist()); rg = np.random.default_rng(4); kn = J['knots']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, kn, 4); hc = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4); hb = np.frombuffer(un(J['hb']), 'u1').reshape(len(hs), -1); dark = int(np.median(hs[..., 3])); X, C, H, at = [], [], [], []; N = a['n'] / 127.; bo = a['b'][np.arange(len(a)), a['w'].argmax(1)]; tr_ = cKDTree(P[ring]); order = np.lexsort((P[ring, 2], P[ring, 0]))
lips = cKDTree(np.r_[P[np.flatnonzero(inner)], [[9., 9, 9]]])   # not along the mouth
seen_ = set(); cur = int(order[0]); walk = []
while len(seen_) < len(ring):   # from one point of the line to the next, so that they stand at even steps
    walk.append(cur); seen_.add(cur); l = [q for q in tr_.query(P[ring[cur]], 40)[1] if q not in seen_]; cur = l[0] if l else next(q for q in range(len(ring)) if q not in seen_) if len(seen_) < len(ring) else -1
for q in walk:
    r = ring[q]; p0 = P[r]
    if any(np.linalg.norm(p0 - z) < .066 for z in at) or p0[1] > 2.2 and bo[r] in (12, 1) and p0[1] < 2.36: continue
    l = tr_.query_ball_point(p0, .05); d_ = P[ring[l]] - p0; ta = np.linalg.svd(d_ - d_.mean(0), full_matrices=False)[2][0] if len(l) > 2 else np.array((1., 0, 0)); hn = unit(N[ring[l]].mean(0)); ac = unit(np.cross(hn, ta)); lt = rg.uniform(-.008, .008); e = [T.find_nearest(Vector(p0 + ac * z * rg.uniform(.020, .028) + ta * lt * z))[0] for z in (1, -1)]
    if None in e or lips.query(p0)[0] < .035 or a["w"][r].max() < 236: continue   # a thread has one bone: none where the jaw pulls the cloth
    A_, B_ = (np.array(z) - hn * .003 for z in e); mid = p0 + hn * .030; u = np.linspace(0, 1, kn)[:, None]; cv = (1 - u) ** 2 * A_ + 2 * u * (1 - u) * (2 * mid - (A_ + B_) / 2) + u ** 2 * B_; at.append(p0)
    X.append(np.c_[np.round(cv / K), np.full(kn, dark)]); C.append([*np.clip(np.array((118, 92, 64)) * rg.uniform(.92, 1.08), 0, 255), 26]); h = np.zeros(hb.shape[1]); h[0] = bo[r]; h[1] = 64; H.append(h)
hs = np.r_[hs, np.array(X).astype('<i2')]; hc = np.r_[hc, np.round(C).astype('u1')]; hb = np.r_[hb, np.array(H).astype('u1')]; J['strands'] = len(hs); J['lint'] = J.get('lint', 0) + len(X); J['hs'] = tight(hs.astype('<i2').tobytes(), 'hs', kn); J['hc'] = tight(hc.tobytes(), 'v', 4); J['hb'] = tight(hb.tobytes(), 'v', hb.shape[1]); print('stitches', len(X))
fur = np.r_[fur[~s], inn, out]; assert len(a) < 65536; J['fur'] = len(fur) * 3; J['tris'] = len(fur) + len(rest); J['verts'] = len(a); J['i'] = tight(np.r_[fur, rest].astype('<u2').tobytes(), 'i', 2); J['v'] = tight(a.tobytes(), 'v', 32); J['muzzle'] = 1; json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print('seam', len(ring), 'verts', len(a), 'white', len(IN))
