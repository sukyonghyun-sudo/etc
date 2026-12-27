"""python tools/rows.py game/3d [who ...] : straight rows of stitches. How near a seam is was kept in the corners of the cloth only, and where the triangles beside a seam were big the rows leaned
out with them, in little tents. The cloth is cut once more along either side of every seam, just where its reach ends, so that the rows run level with it. Once; after collar.py, before coats.py."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D, *WHO = sys.argv[1:]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
from scipy.spatial import cKDTree
F = np.dtype(F); K = 4 / 32767; CAP = .080
def run(n):
    f = f'{D}/{n}.json'; J = json.load(open(f)); assert not J.get('rows'), n + ' has them'; ity = '<u2' if J['verts'] < 65536 else '<u4'; a = np.frombuffer(un(J['v']), F).copy(); N0 = len(a); cl = [i for i, m in enumerate(J['mats']) if m.get('seam')]; note = []
    P, rz, st = a['p'] * K, a['r'][:, 2] * K, a['st'] / 32767. * 8; sew = np.isin(a['m'] & 15, cl); on = sew & (np.abs(rz) > CAP - .0008)
    L = {q: np.frombuffer(un(J[q]), ity).reshape(-1, 3).astype(int) for q in ('i', 'i1', 'i2') if q in J}; t = L['i'][sew[L['i'][:, 0]]]; e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = e[on[e].all(1)]; u = np.linspace(0, 1, 9)[None, :, None]; line = (P[e[:, 0]][:, None] * (1 - u) + P[e[:, 1]][:, None] * u).reshape(-1, 3); T = cKDTree(line); d = np.full(N0, 9.); w = np.flatnonzero(sew); d[w] = T.query(P[w])[0]
    parts, made = [a], {}; count = N0
    def cut(x, y):   # between a corner within reach (x) and one beyond it (y)
        nonlocal count
        k = (x, y)
        if k not in made:
            g = np.linspace(0, 1, 33); q = P[x] + (P[y] - P[x]) * g[:, None]; dq = T.query(q)[0]; h = max(int(np.argmax(dq > CAP)), 1); s = g[h - 1] + (g[h] - g[h - 1]) * (CAP - dq[h - 1]) / (dq[h] - dq[h - 1] + 1e-9); s = float(np.clip(s, .02, .98)); v = a[x:x + 1].copy()
            for c in ('p', 'r', 'n', 'c', 'ao', 'fur'): v[c] = np.round(a[c][x] * (1 - s) + a[c][y] * s)
            v['r'][0, 2] = 0; v['st'] = np.round(a['st'][x] * (1 - s) + a['st'][y] * s) if st[x] * st[y] > 0 else a['st'][x]; W = np.zeros(19); np.add.at(W, a['b'][x].astype(int), a['w'][x] * (1 - s)); np.add.at(W, a['b'][y].astype(int), a['w'][y] * s); j = np.argsort(-W)[:4]; wi = np.round(W[j] / W[j].sum() * 255).astype(int); wi[0] += 255 - wi.sum(); v['b'][0] = np.where(wi > 0, j, j[0]); v['w'][0] = wi; parts.append(v); made[k] = count; count += 1
        return made[k]
    for q in ('i', 'i1'):
        t = L[q]; m = sew[t[:, 0]] & (np.abs(rz[t]).max(1) > .002) & (d[t] < CAP).any(1) & (d[t] > CAP * 1.25).any(1); out = []; own = []; fk = {'i': 'fur', 'i1': 'fur1'}[q]; assert not m[:J.get(fk, 0) // 3].any() or True
        for k in np.flatnonzero(m):
            x = t[k]; far = d[x] > CAP * 1.25
            if far.sum() == 1: i = int(np.argmax(far)); z, p, r_ = x[i], x[(i + 1) % 3], x[(i + 2) % 3]; a_, b_ = cut(p, z), cut(r_, z); out += [(p, r_, b_), (p, b_, a_), (a_, b_, z)]
            elif far.sum() == 2: i = int(np.argmin(far)); z, p, r_ = x[i], x[(i + 1) % 3], x[(i + 2) % 3]; a_, b_ = cut(z, p), cut(z, r_); out += [(z, a_, b_), (a_, p, r_), (a_, r_, b_)]
            else: out += [tuple(x)]
        fz = J.get(fk, 0) // 3; keep = ~m; L[q] = np.r_[t[:fz][keep[:fz]], t[fz:][keep[fz:]], np.array(out, int).reshape(-1, 3)]; J[fk] = int(3 * keep[:fz].sum()); note.append((q, int(m.sum()), 'cut'))
    a = np.concatenate(parts); assert len(a) < 65536 or ity == '<u4', len(a); J['v'] = tight(a.tobytes(), 'v', 32); J['verts'] = len(a); J['tris'] = len(L['i'])
    for q in L: J[q] = tight(L[q].astype(ity).tobytes(), 'i', 2 if ity == '<u2' else 4)
    J['rows'] = 1; J.pop('coat', 0); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, N0, '->', len(a), note)
for n in WHO or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'dani', 'oks']: run(n)
