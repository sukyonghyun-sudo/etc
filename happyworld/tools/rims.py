"""The eyes were pressed into the fleece, and the cloth rose round them in a ring. With the lamp on one side the far slope of one ring lay in the dark, and the puppet had a black eye. The cloth round an eye now turns over gently: it leans as the face does further out, and what says that the eye sits in it is the shade at its foot, the same on both sides.
usage: python tools/rims.py game/3d [who ...]      once, after crown.py"""
import sys, json, numpy as np
from scipy.spatial import cKDTree
D_, WHO_ = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'oks', 'dani']
sys.argv = ['x', 'x', 'none']
from carve import z_, un, pieces
F = [('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]; norm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
for n in WHO_:
    f = f'{D_}/{n}.json'; J = json.load(open(f)); assert not J.get('rims'), 'done already'; J['rims'] = 1; a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); ix = np.frombuffer(un(J['i']), '<u2' if len(a) < 65536 else '<u4').reshape(-1, 3); L = pieces(a, ix); P = a['p'] / 32767. * 4; N = norm(a['n'].astype(float)); say = n
    fl = (a['m'] == 0) & np.isin(a['b'][:, 0], (2, 3)); size = np.bincount(L[fl], minlength=L.max() + 1); face = fl & (L == size.argmax()); out = N.copy()
    near = [np.linalg.norm(P - np.array(e[:3]), axis=1) / e[3] for e in J['eyep']]
    for d, e in zip(near, J['eyep']):
        q = np.flatnonzero(face & (d < 2.5) & (P[:, 2] > .1)); rim = np.flatnonzero(face & (np.minimum(*near) > 1.95) & (d < 2.9) & (P[:, 2] > .1)); T = cKDTree(P[rim]); ds, k = T.query(P[q], min(160, len(rim))); w = 1 / (ds + .06) ** 2; to = norm((N[rim][k] * w[..., None]).sum(1)); g = (.86 * ss(2.4, 1.75, d[q]))[:, None]; out[q] = norm(out[q] * (1 - g) + to * g); e_ = np.minimum(*near)[q]; h = 32767 * .94 * ss(1.04, 1.32, e_); a['fur'][q] = np.round(np.minimum(np.maximum(a['fur'][q], h * (a['st'][q] < 200)), 32767 * ss(1.03, 1.24, e_))).astype('<i2')      # and the nap grows up to the ball: shorn, the cloth is darker, and that was a ring too; what touches the ball lies flat, or it would nibble at its edge
        say += f" eye {len(q)} turned {np.degrees(np.arccos(np.clip((out[q] * N[q]).sum(1), -1, 1))).max():.0f}"
    a['n'] = np.round(out * 127); J['v'] = z_(a.tobytes()); json.dump(J, open(f, 'w'), separators=(',', ':')); print(say)
