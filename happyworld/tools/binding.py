"""python binding.py <game/3d> : the open neck of Josh's green shirt was cut out along the triangles it is made of, and looked bitten off. A strip of the same jersey is sewn round it now, as
on any shirt with buttons. Once, after unfold.py and before shade.mjs."""
import sys, json, os; D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
import numpy as np; from scipy.spatial import cKDTree; from scipy.interpolate import CubicSpline; from carve import un, z_
F = np.dtype([('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]); K = 4 / 32767
f = os.path.join(D, 'bang.json'); j = json.load(open(f)); assert not j.get('bound'); j['bound'] = 1; v = np.frombuffer(un(j['v']), F); N = len(v); p = v['p'] * K; ity = '<u2' if N < 65536 else '<u4'; T = np.frombuffer(un(j['i']), ity).reshape(-1, 3).astype(int)
names = [m['name'] for m in j['mats']]; polo = names.index('polo'); tee = names.index('tee')
W = np.array([(-.175, 2.425), (-.125, 2.408), (-.070, 2.367), (-.026, 2.322), (.004, 2.309), (.036, 2.326), (.080, 2.374), (.130, 2.412), (.185, 2.430)]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(W, axis=0).T))]; cs = CubicSpline(s, W); n = 64; u = np.linspace(0, s[-1], n); C = cs(u); G = cs(u, 1); G /= np.linalg.norm(G, axis=1, keepdims=True); out = np.c_[G[:, 1], -G[:, 0]]   # away from the opening
t = T[np.isin(v['m'][T[:, 0]], (polo, tee))]; a = p[t]; t = t[(np.abs(a[:, :, 0]).max(1) < .5) & (a[:, :, 1].min(1) > 1.9) & (a[:, :, 2].mean(1) > .15) & (a[:, :, 2].max(1) < .42)]; a = p[t]
def top(x, y): # how far forward the cloth lies there
    A, B, Q = a[:, 0, :2], a[:, 1, :2], a[:, 2, :2]; e = (B[:, 0] - A[:, 0]) * (Q[:, 1] - A[:, 1]) - (B[:, 1] - A[:, 1]) * (Q[:, 0] - A[:, 0]); e = np.where(abs(e) < 1e-9, 1e-9, e); g = ((x - A[:, 0]) * (Q[:, 1] - A[:, 1]) - (y - A[:, 1]) * (Q[:, 0] - A[:, 0])) / e; h = ((B[:, 0] - A[:, 0]) * (y - A[:, 1]) - (B[:, 1] - A[:, 1]) * (x - A[:, 0])) / e; ok = (g >= 0) & (h >= 0) & (g + h <= 1); return (a[ok, 0, 2] * (1 - g - h)[ok] + a[ok, 1, 2] * g[ok] + a[ok, 2, 2] * h[ok]).max() if ok.any() else np.nan
HW = .0155; TH = .0065; prof = [(-1, -.9), (-.98, .1), (-.86, .72), (-.5, 1), (0, 1.02), (.5, 1), (.86, .72), (.98, .1), (1, -.9)]; k = len(prof)
z = np.array([[top(*(C[i] + out[i] * w)) for w in (-HW, 0, HW)] for i in range(n)]); 
for c in range(3): q = np.isnan(z[:, c]); z[q, c] = np.interp(np.flatnonzero(q), np.flatnonzero(~q), z[~q, c])
z = np.maximum.accumulate(z[:, ::-1] * 0 + z, axis=1); ker = np.exp(-np.linspace(-2, 2, 9) ** 2); ker /= ker.sum(); Z = np.stack([np.convolve(np.pad(np.maximum(z[:, c], 0), 4, 'edge'), ker, 'valid') for c in range(3)], 1); Z += np.maximum(z - Z, 0).max(1, keepdims=True) * .6
print('front', Z.min().round(3), Z.max().round(3))
P = np.array([[np.r_[C[i] + out[i] * w * HW, np.interp(w, (-1, 0, 1), Z[i]) + .004 + h * TH] for w, h in prof] for i in range(n)]); I = np.arange(n * k).reshape(n, k); q = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); tri = np.r_[q[:, [0, 1, 2]], q[:, [0, 2, 3]]]; X = P.reshape(-1, 3)
fn = np.cross(X[tri[:, 1]] - X[tri[:, 0]], X[tri[:, 2]] - X[tri[:, 0]]); 
if fn[:, 2].sum() < 0: tri = tri[:, ::-1]; fn = -fn
no = np.zeros_like(X); [np.add.at(no, tri[:, c], fn) for c in range(3)]; no /= np.linalg.norm(no, axis=1, keepdims=True)
Q = np.flatnonzero((v['m'] == polo) & (p[:, 2] > .15) & (p[:, 1] < 2.45) & (np.abs(p[:, 0]) < .4)); near = Q[cKDTree(p[Q]).query(X)[1]]; new = v[near].copy(); new['p'] = np.round(X / K); dr = X - p[near]; new['r'] = np.clip(np.round(v['r'][near] + dr / K), -32767, 32767); new['n'] = np.round(no * 127)
# whatever of the old cut edge still looks out past the strip goes back under it
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
cd = np.flatnonzero((v['m'] == names.index('cord')) & (p[:, 2] > .28) & (p[:, 0] > .15) & (p[:, 0] < .187) & (np.abs(p[:, 1] - 1.94) < .03)); v = v.copy(); v['p'][cd, 0] = round(.195 / K); print('front edge', len(cd))   # one corner of the yoke stood out past the front edge of the jacket
wd = np.unique(v['p'], axis=0, return_inverse=True)[1].ravel(); tt = wd[T]; M = wd.max() + 1; L = cc(coo_matrix((np.ones(len(tt) * 2), (np.r_[tt[:, 0], tt[:, 1]], np.r_[tt[:, 1], tt[:, 2]])), (M, M)), False)[1][wd]; body = L == L[(v['m'] == polo) & (p[:, 1] < .8)][0]   # the shirt, not its collar
B = np.flatnonzero(body & (v['m'] == polo) & (p[:, 2] > .12) & (p[:, 1] > 2.25) & (p[:, 1] < 2.45) & (np.abs(p[:, 0]) < .19)); dc, ic = cKDTree(C).query(p[B, :2]); side = ((p[B, :2] - C[ic]) * out[ic]).sum(1); lost = (side < .004) & (dc < .06) & (p[B, 2] > Z[ic, 1] - .05); vv = v = v.copy(); q = B[lost]; g = C[ic[lost]] + out[ic[lost]] * .006; v['p'][q, :2] = np.round(g / K); v['p'][q, 2] = np.minimum(v['p'][q, 2], np.round((Z[ic[lost], 1] - .002) / K)); print('tucked', lost.sum())
rim = np.tile([.70, .92, 1, 1.06, 1.08, 1.06, 1, .92, .70], n); new['ao'] = np.clip(np.median(v['ao'][Q]) * rim, 0, 255)
print('st', np.unique(v['st'][near])[:6], 'fur', v['fur'][near].max(), 'c', np.median(v['c'][near], 0), 'b', np.unique(v['b'][near], axis=0).tolist())
j['v'] = z_(np.concatenate([v, new]).tobytes()); j['verts'] = N + len(new); assert N + len(new) < 65536 or ity == '<u4'; j['tris'] += len(tri)
for c in ('i', 'i1', 'i2', 'i3'):
    if c in j: j[c] = z_(np.r_[np.frombuffer(un(j[c]), ity), (tri + N).ravel()].astype(ity).tobytes())
json.dump(j, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print('bound with', len(new), 'corners')
