"""python tools/slip.py game/3d : a neck is a little thinner where a neckband goes round it, so that from the back row, with fewer corners, no skin shows through the band as a brown dot. What shows above the band stays as it was. Once only."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
from scipy.spatial import cKDTree
for n in ('bang', 'nugu', 'dani', 'band', 'nubi', 'yeong', 'chuk', 'oks'):
    f = f'{D}/{n}.json'; J = json.load(open(f))
    if J.get('slip'): continue
    a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); P = a['p'] * (4 / 32767); m = a['m'] & 15; b = a['b'][np.arange(len(a)), a['w'].argmax(1)]; R = np.hypot(P[:, 0], P[:, 2]); th = np.arctan2(P[:, 0], P[:, 2])
    neck = np.flatnonzero((m == 0) & np.isin(b, (1, 12)) & (R < .34) & (P[:, 1] > 1.9)); cl = np.flatnonzero((m != 0) & np.isin(b, (1, 12)) & (R < .55) & (P[:, 1] > 1.9))
    # how high the cloth nearest the neck reaches, all the way round
    S = 36; k = ((th + np.pi) / (2 * np.pi) * S).astype(int) % S; near = np.array([R[neck[k[neck] == s]].max() if (k[neck] == s).any() else .28 for s in range(S)]); top = np.array([P[c, 1].max() if len(c := cl[(k[cl] == s) & (R[cl] < near[s] + .07)]) else 0 for s in range(S)]); top = np.minimum(top, np.minimum(np.roll(top, 1), np.roll(top, -1)))
    d = top[k[neck]] - P[neck, 1]; t = np.clip((d - .02) / .05, 0, 1); s = 1 - .10 * t * t * (3 - 2 * t); a['p'][neck, 0] = np.round(a['p'][neck, 0] * s); a['p'][neck, 2] = np.round(a['p'][neck, 2] * s); J['slip'] = 1; J['v'] = tight(a.tobytes(), 'v', 32); json.dump(J, open(f, 'w'), separators=(',', ':')); print(n, len(neck), (t > 0).sum(), 'band top', top.min().round(2), top.max().round(2), 'neck', P[neck, 1].min().round(2), P[neck, 1].max().round(2))
