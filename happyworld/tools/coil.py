"""Lucy's curls of real yarn. She was the only one whose hair was combed fibre, 4,000 fine ribbons that lay side by side and shone like satin. Now one curl is one length of the same two-ply yarn the others wear: a third as many, twice as
thick. Of strands that run together only one is kept, so that no patch goes thin.
usage: python tools/coil.py game/3d      once, after felted.py and before hulls.mjs"""
import sys, json, numpy as np
D_ = sys.argv[1]
from carve import z_, un
from scipy.spatial import cKDTree
KEEP, THICK, WARM = 1380, 2.05, [1.05, .975, .90]
f = f'{D_}/yeong.json'; J = json.load(open(f)); assert not J.get('coil'), 'done already'; J['coil'] = 1; K = J['knots']; R = np.random.default_rng(5)
hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, K, 4); hb = np.frombuffer(un(J['hb']), 'u1').reshape(-1, 2).copy(); hc = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4).astype(float); big = (hb[:, 1] >= 16) & (hb[:, 1] < 32); q = np.flatnonzero(big)
M = (hs[q][:, [8, 20, 34, 50], :3] / 32767. * 4).reshape(len(q), -1); T = cKDTree(M); o = R.permutation(len(q)); lo, hi = 0., .6
for _ in range(13):
    r = (lo + hi) / 2; free = np.ones(len(q), bool); on = []
    for i in o:
        if free[i]: on.append(i); free[T.query_ball_point(M[i], r)] = False
    lo, hi = (r, hi) if len(on) > KEEP else (lo, r)
on = np.sort(on); b = len(on); k = np.r_[q[on], np.flatnonzero(~big)]; hs, hb, hc = hs[k], hb[k], hc[k]; hb[:b, 1] = R.integers(0, 4, b); hc[:b, 3] *= THICK * R.uniform(.86, 1.12, b); C = (hc[:b, :3] / 255) ** 2 * WARM * R.uniform(.80, 1.16, (b, 1)); hc[:b, :3] = np.sqrt(np.clip(C, 0, 1)) * 255
J.update(hs=z_(hs.tobytes()), hb=z_(hb.tobytes()), hc=z_(np.clip(np.round(hc), 0, 255).astype('u1').tobytes()), strands=len(k), shine=[.012, 10], wool=.92); [J.pop(x, 0) for x in ('hv', 'long', 'thin')]; json.dump(J, open(f, 'w'), separators=(',', ':')); print('yeong curls', b, 'of', len(q), 'nearest', round(r, 3), 'strands', len(k))
