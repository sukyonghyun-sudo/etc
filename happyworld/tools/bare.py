"""python tools/bare.py game/3d dani scarf : takes one thing off a puppet for good, corners, triangles, its loose wool and all. Before collar.py."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D, n, WHAT = sys.argv[1:]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight, z
import base64
f = f'{D}/{n}.json'; J = json.load(open(f)); ity = '<u2' if J['verts'] < 65536 else '<u4'; a = np.frombuffer(un(J['v']), np.dtype(F)); k = [m['name'] for m in J['mats']].index(WHAT); gone = (a['m'] & 15) == k
K = 4 / 32767; from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
T1 = cKDTree(a['p'][gone] * K); T0 = cKDTree(a['p'][~gone & ~np.isin(a['m'] & 15, [i for i, m in enumerate(J['mats']) if m['name'] == 'thread'])] * K); t = np.frombuffer(un(J['i']), ity).reshape(-1, 3).astype(int); c = connected_components(coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), shape=(len(a),) * 2), directed=False)[1]
th = np.isin(a['m'] & 15, [i for i, m in enumerate(J['mats']) if m['name'] == 'thread']); lost = 0
for q in np.unique(c[th]):   # the stitches that were in it
    b = np.flatnonzero(c == q); p = a['p'][b].mean(0) * K
    if len(b) < 80 and T1.query(p)[0] < T0.query(p)[0]: gone[b] = True; lost += 1
new = np.cumsum(~gone) - 1
for q, fk in (('i', 'fur'), ('i1', 'fur1'), ('i2', 'fur2'), ('i3', None)):
    if q not in J: continue
    t = np.frombuffer(un(J[q]), ity).reshape(-1, 3).astype(int); keep = ~gone[t].any(1)
    if fk: J[fk] = int(3 * keep[:J[fk] // 3].sum())
    J[q] = new[t[keep]]; J['tris'] = len(J[q]) if q == 'i' else J['tris']
a = a[~gone]; ot = '<u2' if len(a) < 65536 else '<u4'
for q in ('i', 'i1', 'i2', 'i3'):
    if q in J: J[q] = tight(J[q].astype(ot).tobytes(), 'i', 2 if ot == '<u2' else 4)
hs, hc, hb = np.frombuffer(un(J['hs']), '<i2').reshape(-1, J['knots'], 4).copy(), np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4).copy(), np.frombuffer(un(J['hb']), 'u1').reshape(J['strands'], -1).copy(); hv = np.frombuffer(un(J['hv']), 'u1').reshape(-1, 5).copy() if J.get('hv') else None; X = hs[..., :3] * K
bad = ((np.abs(X[..., 0]) < .45) & (X[..., 1] < -1.10)).any(1)   # the longest curls of the nape: with the head thrown back they came out through the throat
bad[J['long']:] = False; good = np.flatnonzero(~bad[:J['long']])
for i in np.flatnonzero(bad): j = good[np.argmin(np.linalg.norm(X[good, 0] - X[i, 0], axis=1))]; hs[i], hc[i], hb[i] = hs[j], hc[j], hb[j]; hv[i] = hv[j]
print('long curls of the nape', int(bad.sum())); J['hs'] = tight(hs.tobytes(), 'hs', J['knots']); J['hc'] = tight(hc.tobytes(), 'v', 4); J['hb'] = tight(hb.tobytes(), 'v', hb.shape[1]); J['hv'] = tight(hv.tobytes(), 'v', 5)
J['v'] = tight(a.tobytes(), 'v', 32); J['verts'] = len(a); J.pop('coat', 0); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, WHAT, 'off:', int(gone.sum()), 'corners,', lost, 'stitches; left', len(a), J['tris'])
