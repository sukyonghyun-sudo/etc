"""The pupil belongs to the eye.  It was a little dome of its own that stood in front of the white: it was lit like a ball, threw a shadow on the white under it, and on Betty, whose eyes were pressed in after it was made, it stood out so far that it came through her lid.
Now every dot of it lies on the white itself, leans the way the white leans there, and so goes under the lid as the white does.
usage: python tools/inlay.py game/3d [who ...]      any time after pair.py; may be run again"""
import sys, json, numpy as np
from scipy.interpolate import LinearNDInterpolator
D_, WHO_ = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'oks', 'dani']
sys.argv = ['x', 'x', 'none']
from carve import z_, un
F = [('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]; norm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
OVER = .010      # of the ball: enough that the coarser balls used far away do not come through
for n in WHO_:
    f = f'{D_}/{n}.json'; J = json.load(open(f)); a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); m = a['m']; white, black = [[x['name'] for x in J['mats']].index(k) for k in ('eye', 'mouth')]; say = n
    for i, x in enumerate(J['axis']):
        x = norm(np.array(x, float)); s = np.where(a['r'][:, 0] < 0, 0, 1) == i; W, K = np.flatnonzero((m == white) & s), None; e, q = np.array(J['eye'][i]), J['pupil'][i]
        d = a['r'] / 32767. * 4 - e[:3]; K = np.flatnonzero((m == black) & s & (np.linalg.norm(d, axis=1) < e[3] * 1.6)); up = norm(np.cross(x, [1., 0, 0])); rt = np.cross(up, x)
        lat = lambda v: np.c_[v @ rt, v @ up] / e[3]; w = d[W]; h = w @ x / e[3]; front = h > .15; T = np.c_[a['p'][W] / 32767. * 4, a['r'][W] / 32767. * 4, a['n'][W].astype(float), a['ao'][W], h][front]; I = LinearNDInterpolator(lat(w)[front], T); k = d[K]; old = k @ x / e[3]
        c = np.array(q[:3]) * e[3]; L = lat(k); t = I(L); assert not np.isnan(t).any(), (n, i); N = norm(t[:, 6:9]); P, R = t[:, :3] + N * OVER * e[3], t[:, 3:6] + x * OVER * e[3]
        a['p'][K] = np.round(P / 4 * 32767); a['r'][K] = np.round(R / 4 * 32767); a['n'][K] = np.round(N * 127); a['ao'][K] = np.round(t[:, 9]); say += f'   {"LR"[i]} {len(K)} stood out {(old - t[:, 10]).min():.2f}..{(old - t[:, 10]).max():.2f}  at {np.round(L.mean(0), 2)} drawn at {np.round(lat(c[None])[0], 2)} ao {t[:, 9].min():.0f}..{t[:, 9].max():.0f}'
    J['v'] = z_(a.tobytes()); json.dump(J, open(f, 'w'), separators=(',', ':')); print(say)
