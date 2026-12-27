"""python unfold.py <game/3d> name... : where the face was pressed in round the eyes the cloth had folded over itself in places. A triangle that lies on its face has no nap, and showed as a dark
dash below the eye. Every such spot is drawn smooth again, and nothing else moves. Run after pair.py, before hulls.mjs and shade.mjs."""
import sys, json, os; D, names = sys.argv[1], sys.argv[2:]; sys.argv = ['x', 'x', 'none']
import numpy as np; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc; from carve import un, z_
F = np.dtype([('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]); K = 4 / 32767
for n in names:
    f = os.path.join(D, n + '.json'); j = json.load(open(f)); v = np.frombuffer(un(j['v']), F).copy(); N = len(v); T = np.frombuffer(un(j['i']), '<u2' if N < 65536 else '<u4').reshape(-1, 3).astype(int); no = v['n'] / 127.
    w = np.unique(v['p'], axis=0, return_inverse=True)[1].ravel(); M = w.max() + 1; t = w[T]; L = cc(coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), (M, M)), False)[1][w]
    fl = np.isin(v['b'][:, 0], (2, 3)) & (v['m'] == 0); face = L == np.bincount(L[fl & (v['b'][:, 0] == 2)]).argmax(); P = np.zeros((M, 3)); P[w] = v['p'] * K; E = np.array(j['eyep']); t = t[face[T[:, 0]]]; Tq = T[face[T[:, 0]]]; t0 = t; vn = np.zeros((M, 3)); np.add.at(vn, w[face], no[face]); vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-9
    near = np.zeros(M, bool); near[(np.min([np.linalg.norm(P - e[:3], axis=1) / e[3] for e in E], 0) < 1.9) & (P[:, 2] > .15)] = True; ed = np.r_[t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]; ed = np.unique(np.r_[ed, ed[:, ::-1]], axis=0); ed = ed[ed[:, 0] != ed[:, 1]]; deg = np.bincount(ed[:, 0], minlength=M)
    one = np.unique(np.sort(np.r_[t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]], 1), axis=0, return_counts=True); rim = np.zeros(M, bool); rim[one[0][one[1] == 1].ravel()] = True   # the edge of the hole stays where it is
    def bad(P): g = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); a = np.linalg.norm(g, axis=1); c = (g * vn[t].sum(1)).sum(1) / (a * np.linalg.norm(vn[t].sum(1), axis=1) + 1e-12); return (c < .25) & near[t].all(1) & (a > 1e-9)
    P0 = P.copy(); first = bad(P); k = first
    for it in range(60):
        if not k.any(): break
        h = np.zeros(M); h[t[k].ravel()] = 1; h = np.maximum(h, np.bincount(ed[:, 0], h[ed[:, 1]], M) > 0); s = np.stack([np.bincount(ed[:, 0], P[ed[:, 1], c], M) for c in range(3)], 1) / np.maximum(deg, 1)[:, None]; P = P + (s - P) * (h * ~rim * .6)[:, None]; k = bad(P)
    d = np.linalg.norm(P - P0, axis=1); q = face & (d[w] > 0); v['p'][q] = np.round(P[w[q]] / K)
    print(n, 'folded', first.sum(), '->', k.sum(), 'in', it, 'moved', q.sum(), 'most %.4f' % d.max(), 'at', (P0[np.unique(t[first])].mean(0).round(2) if first.any() else ''))
    if q.any(): # the cloth faces where it lies now
        g = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); m = np.zeros((M, 3)); [np.add.at(m, t[:, c], g) for c in range(3)]; m /= np.linalg.norm(m, axis=1, keepdims=True) + 1e-12; a = np.clip(d[w[q]] / .004, 0, 1)[:, None] * .7; x = no[q] * (1 - a) + m[w[q]] * a; v['n'][q] = np.round(x / np.linalg.norm(x, axis=1, keepdims=True) * 127)
    j['v'] = z_(v.tobytes()); json.dump(j, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
