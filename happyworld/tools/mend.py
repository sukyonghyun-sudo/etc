# mend.py <3d folder> : four places on the finished sets; in the first two the baked light has a dark gap in it. Run once after the light is baked; a set that has been mended is left alone
#   the stoop : the cap of the low wall had a dark line along it, and a hand laid there seemed to lie on a slit. Strips of the same cloth go over it, lit like the cloth beside them
#   the kitchen : one face of the refrigerator's lower handle read the gap. It reads its mirror image instead
#   wherever there is a front to stand behind : its boards had slits between them, and through the slits one saw the colour of a trouser leg. Something hangs behind them now
#   the living room : a rail of the sofa came up through the cushions
#   the laundry : somebody looks out of a washing machine, and since Josh stands in front of it he had three eyes. Whoever it is has moved to the first machine, where there is nobody's face
import sys, os, json, numpy as np
G = sys.argv[1]; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import un, tight
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
V = np.dtype([('p', '<i2', 3), ('k', '<i2'), ('uv', '<u2', 2), ('n', 'i1', 3), ('q', 'u1')])

def load(f):
    d = json.load(open(f)); v = np.frombuffer(un(d['v']), V).copy(); q = un(d['i']); four = len(q) == d['n'] * 4
    return d, v, np.frombuffer(q, '<u4' if four else '<u2').reshape(-1, 3).astype(int).copy()
def save(f, d, v, i):
    four = len(v) >= 65536 or len(un(d['i'])) == d['n'] * 4; d['n'] = i.size; d['verts'] = len(v); d['mend'] = 1
    d['v'] = tight(v.tobytes(), 'v', 16); d['i'] = tight(i.astype('<u4' if four else '<u2').tobytes(), 'i', 4 if four else 2); json.dump(d, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)

def cap(f):
    d, v, i = load(f)
    if d.get('mend'): return print('stoop: mended already')
    p, uv = v['p'] / 32767 * 16, v['uv'] / 65535.; im = np.asarray(Image.open(f'{G}/light.webp').convert('RGB')).astype(int); H, W = im.shape[:2]; a = p[i]; b, c, e = a[:, 0], a[:, 1], a[:, 2]
    def hit(x, z): # what lies uppermost at (x, z): its height, its triangle, where it reads the light
        s = [(m[:, 0] - x) * (o[:, 2] - z) - (o[:, 0] - x) * (m[:, 2] - z) for m, o in ((b, c), (c, e), (e, b))]; t = s[0] + s[1] + s[2]
        k = np.where((((s[0] >= 0) & (s[1] >= 0) & (s[2] >= 0)) | ((s[0] <= 0) & (s[1] <= 0) & (s[2] <= 0))) & (np.abs(t) > 1e-9))[0]
        y = (b[k, 1] * s[1][k] + c[k, 1] * s[2][k] + e[k, 1] * s[0][k]) / t[k]; j = k[np.argmax(np.where(y < 3, y, -9))]; w = np.array([s[1][j], s[2][j], s[0][j]]) / t[j]; return y[y < 3].max(), j, (uv[i[j]] * w[:, None]).sum(0)
    def strip(X, Zs, first): # Zs: (where it lies, where it takes its light from)
        r = np.array([[(x, hit(x, z)[0] + .006, z, *hit(x, src)[2]) for z, src in Zs] for x in X]); k = i[hit(X[0], Zs[0][1])[1]][0]; nx, nz = r.shape[:2]; q = r.reshape(-1, 5)
        new = np.zeros(nx * nz, V); new['p'] = np.round(q[:, :3] / 16 * 32767); new['uv'] = np.round(q[:, 3:] * 65535); new['n'] = [0, 127, 0]; new['k'] = v['k'][k]; new['q'] = v['q'][k]
        I = np.arange(nx * nz).reshape(nx, nz); A, B, C, D = [m.ravel() for m in (I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:])]; t = np.r_[np.c_[A, C, B], np.c_[A, D, C]]; P = q[:, :3]
        if np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]])[:, 1].mean() < 0: t = t[:, ::-1]
        lit = np.array([im[int((1 - u[1]) * H), int(u[0] * W)] for u in q[:, 3:]]).sum(1); assert lit.min() > 200, lit.min(); return new, t + first
    s1 = strip(np.arange(-2.95, -1.24, .05), ((2.44, 2.425), (2.475, 2.39), (2.51, 2.355), (2.545, 2.32), (2.58, 2.285)), len(v))
    s2 = strip(np.arange(-2.95, -1.90, .05), ((2.140, 2.285), (2.160, 2.265), (2.185, 2.245), (2.212, 2.222)), len(v) + len(s1[0]))
    # what lies under the strips keeps no nap of its own, or its dark fibres come up through them
    F = d['fur'] // 3; m = a[:F]; n = np.cross(m[:, 1] - m[:, 0], m[:, 2] - m[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; w = np.random.default_rng(1).dirichlet((1, 1, 1), 60); q = np.einsum('kj,tjc->tkc', w, m)
    under = ((q[:, :, 0] > -3.0) & (q[:, :, 0] < -1.22) & (((q[:, :, 2] > 2.44) & (q[:, :, 2] < 2.58)) | ((q[:, :, 2] > 2.13) & (q[:, :, 2] < 2.212) & (q[:, :, 0] < -1.9)))).mean(1) > .02; under &= (np.abs(n[:, 1]) > .7) & (m[:, :, 1].min(1) > 1.13) & (m[:, :, 1].max(1) < 1.18)
    t = np.vstack([s1[1], s2[1]]); i = np.vstack([t, i[:F][~under], i[:F][under], i[F:]]); d['fur'] = (len(t) + int((~under).sum())) * 3; v = np.r_[v, s1[0], s2[0]]; save(f, d, v, i); print('stoop:', len(t), 'triangles more,', int(under.sum()), 'shorn')

def grip(f):
    d, v, i = load(f)
    if d.get('mend'): return print('kitchen: mended already')
    p = v['p'] / 32767 * 16; near = (np.abs(p[:, 0] + 6.15) < .12) & (p[:, 1] > 4.2) & (p[:, 1] < 5.8); T = np.where(near[i].all(1))[0]; a = p[i[T]]; n = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True)
    side = lambda s: T[(n[:, 0] * s > .4) & (n[:, 0] * s < .8) & (n[:, 2] > .6) & (np.abs(n[:, 1]) < .1)]; src = np.unique(i[side(1)]); new, own = [], {}
    for t in side(-1):
        for c in range(3):
            k = i[t, c]
            if k not in own:
                m = p[k] * [-1, 1, 1] + [-12.30, 0, 0]; j = src[np.linalg.norm(p[src] - m, axis=1).argmin()]; assert np.linalg.norm(p[j] - m) < .03, (p[k], p[j]); w = v[k].copy(); w['uv'] = v['uv'][j]; own[k] = len(v) + len(new); new.append(w)
            i[t, c] = own[k]
    save(f, d, np.r_[v, np.array(new, V)], i); print('kitchen:', len(new), 'points more')

def drum(f):
    d, v, i = load(f)
    if d.get('mend'): return print('laundry: mended already')
    p, c = v['p'] / 32767 * 16, np.array([1.7, 2.73, -3.1]); k = np.unique(np.round(p, 4), axis=0, return_inverse=True)[1].ravel(); N = k.max() + 1; e = np.vstack([k[i[:, [0, 1]]], k[i[:, [1, 2]]]]); part = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(N, N)), directed=False)[1][k]
    lo = np.full((part.max() + 1, 3), 99.); hi = -lo; np.minimum.at(lo, part, p); np.maximum.at(hi, part, p); eye = ((hi - lo).max(1) < .45) & (np.abs((lo + hi) / 2 - c) < (.40, .25, .12)).all(1)
    if not eye.sum(): return print('laundry: nobody in there')
    assert eye.sum() == 4, eye.sum()
    on = eye[part]; v['p'][on, 0] = np.round((p[on, 0] - 8.70) / 16 * 32767); save(f, d, v, i); print('laundry:', int(on.sum()), 'points moved house')

def sink(f):   # the sofa: a rail of its frame came up through the cloth of the cushions, a black scratch and a few black dots on the back of the seat
    d, v, i = load(f)
    if d.get('sunk'): return print('sofa: sunk already')
    _, key = np.unique(v['p'], axis=0, return_inverse=True); key = key.ravel(); e = key[i]; n = key.max() + 1; _, lab = connected_components(coo_matrix((np.ones(e.size), (np.r_[e[:, 0], e[:, 1], e[:, 2]], np.r_[e[:, 1], e[:, 2], e[:, 0]])), (n, n)), False); lab = lab[key]; p = v['p'] / 32767 * 16
    near = np.unique(lab[(p[:, 1] > 1.1) & (p[:, 1] < 1.3) & (p[:, 2] > 1.9) & (p[:, 2] < 2.3)]); m = np.zeros(len(v), bool)
    for l in near:
        q = p[lab == l]
        if np.ptp(q[:, 0]) > 10 and np.ptp(q[:, 1]) < .15 and np.ptp(q[:, 2]) < .4: m |= lab == l
    assert m.any(); mid = (p[m, 1].min() + p[m, 1].max()) / 2; low = m & (p[:, 1] < mid); v['p'][m, 1] -= int(.055 / 16 * 32767); v['p'][low, 1] -= int(1.0 / 16 * 32767)   # .. and reaches down behind them like a board, so that nobody looks through between two cushions
    had = d.get('mend'); d['sunk'] = 1; save(f, d, v, i)
    if had is None: d.pop('mend'); json.dump(d, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
    print('sofa: a rail of', int(m.sum()), 'dots lies lower')
def skirt(f):   # boards and cushions that do not quite meet: through the slit one saw the colour of a trouser leg. Wherever a ray at the height of the front passes between two of them, a strip of the same stuff goes behind
    d, v, i = load(f); w = '/'.join(f.split('/')[-3:-1]).replace('3d/', '')
    if d.get('hung'): return print(f'{w}: hung already')
    p, uv = v['p'] / 32767 * 16, v['uv'] / 65535.; T = i[(p[i][:, :, 2].max(1) > 1.2) & (p[i][:, :, 1].min(1) < 1.6)]; a = p[T]; X0, DX, NX = -9., .01, 1800; S = {}
    def cut(y):   # what a knife at this height meets: for every x the nearest z, the triangle, and where on it
        r = np.flatnonzero((a[:, :, 1].min(1) <= y) & (a[:, :, 1].max(1) > y)); q = a[r]; t_ = [np.clip((y - q[:, j, 1]) / np.where(np.abs(q[:, k, 1] - q[:, j, 1]) < 1e-9, 1e-9, q[:, k, 1] - q[:, j, 1]), -9, 9) for j, k in ((0, 1), (1, 2), (2, 0))]; on = np.stack([((q[:, j, 1] <= y) != (q[:, k, 1] <= y)) for j, k in ((0, 1), (1, 2), (2, 0))], 1); two = on.sum(1) == 2; r, q, on, t_ = r[two], q[two], on[two], [x[two] for x in t_]; bc = np.zeros((len(r), 3, 3))
        for n, (j, k) in enumerate(((0, 1), (1, 2), (2, 0))): bc[:, n, j], bc[:, n, k] = 1 - t_[n], t_[n]
        e = np.argsort(~on, 1, kind='stable')[:, :2]; w0, w1 = bc[np.arange(len(r)), e[:, 0]], bc[np.arange(len(r)), e[:, 1]]; P0, P1 = np.einsum('nk,nkc->nc', w0, q), np.einsum('nk,nkc->nc', w1, q); n = (np.abs(P1[:, 0] - P0[:, 0]) / DX).astype(int) + 2; g = np.repeat(np.arange(len(r)), n); s = (np.arange(n.sum()) - np.repeat(np.cumsum(n) - n, n)) / np.maximum(n[g] - 1, 1); x = P0[g, 0] + (P1[g, 0] - P0[g, 0]) * s; z = P0[g, 2] + (P1[g, 2] - P0[g, 2]) * s; c = np.round((x - X0) / DX).astype(int); ok = (c >= 0) & (c < NX); c, z, g, s = c[ok], z[ok], g[ok], s[ok]; o = np.argsort(z, kind='stable'); Z, K, W = np.full(NX, -9.), np.full(NX, -1), np.zeros((NX, 3)); Z[c[o]] = z[o]; K[c[o]] = r[g[o]]; W[c[o]] = (w0[g] * (1 - s)[:, None] + w1[g] * s[:, None])[o]; return Z, K, W
    for y in np.round(np.arange(-1.6, 1.01, .05), 2):
        Z, K, W = cut(y); n = 1 if (Z[300:1500] > 1.6).mean() > .8 else NX   # over the edge of the table there are only things that stand on it, and the air between two books is air
        while n < NX:
            if Z[n - 1] >= 1.3 > Z[n]:
                k = n
                while k < NX and k - n < 16 and Z[k] < 1.3: k += 1
                if k < NX and k - n < 16 and n > 4: j = n - 4; S.setdefault(next((s for s in S if abs(S[s][-1][5] - (n + k) / 2) < 5 and S[s][-1][0] > y - .12), (y, n)), []).append((y, min(Z[n - 1], Z[k]), (k - n) * DX, T[K[j]][0], (uv[T[K[j]]] * W[j][:, None]).sum(0), (n + k) / 2))
                n = k
            n += 1
    new, tri = [], []
    for s, L in S.items():
        for y, z, wide, k, u, at in L:
            n = len(v) + len(new); x = X0 + at * DX
            for ox, oy in ((-1, -.032), (1, -.032), (1, .032), (-1, .032)): q = v[k].copy(); q['p'] = np.round(np.array([x + ox * (wide / 2 + .05), y + oy, z - .075]) / 16 * 32767); q['uv'] = np.round(u * 65535); q['n'] = [0, 0, 127]; new.append(q)
            tri += [(n, n + 1, n + 2), (n, n + 2, n + 3)]
    d['hung'] = 1; had = d.get('mend'); save(f, d, np.r_[v, np.array(new, V)] if new else v, np.vstack([i, tri]) if tri else i)
    if had is None: d.pop('mend'); json.dump(d, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
    print(f'{w}: {len(S)} slits, at', [(round(float(X0 + L[0][5] * DX), 2), float(L[0][0]), float(L[-1][0])) for L in S.values()])

cap(f'{G}/set.json'); grip(f'{G}/kitchen/set.json'); drum(f'{G}/laundry/set.json')
sink(f'{G}/living/set.json')
for s in ('kitchen', 'classroom', 'laundry', 'waiting', 'living', 'workshop', 'deer/hall', 'deer/upstairs', 'deer/attic'): skirt(f'{G}/{s}/set.json')
