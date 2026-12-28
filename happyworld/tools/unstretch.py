"""python tools/unstretch.py game/3d : a neck was once drawn out longer than the cloth lying on it, and the nap of the fleece ran down it in streaks, like the grain of a wooden post. The cloth is laid on again at the same scale as on the face. Once only."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
for n in ('bang', 'nugu', 'dani', 'band', 'nubi', 'yeong', 'chuk', 'oks'):
    f = f'{D}/{n}.json'; J = json.load(open(f))
    if J.get('nap'): continue
    a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); P = a['p'] * (4 / 32767); b = a['b'][np.arange(len(a)), a['w'].argmax(1)]; q = ((a['m'] & 15) == 0) & np.isin(b, (1, 12)) & (P[:, 1] > 2.1) & (np.hypot(P[:, 0], P[:, 2]) < .34)
    r = a['r'][q] / 32767; k = P[q] * .25; off = np.median(r - k, axis=0); a['r'][q] = np.round(np.clip(k + off, -1, 1) * 32767); J['nap'] = 1; J['v'] = tight(a.tobytes(), 'v', 32); json.dump(J, open(f, 'w'), separators=(',', ':')); print(n, q.sum(), off.round(3), 'moved', np.abs(r - k - off).max(0).round(3))
