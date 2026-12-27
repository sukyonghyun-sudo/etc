# hips.py : the trousers were wider than the shirts that hang over them, and came through at the hips whenever somebody leaned. Taken in at the sides; nobody ever sees them below the counter
import sys, os, json, re, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(HERE, '..', 'game', '3d'); who = sys.argv[1:]; sys.argv = ['x', 'x', 'none']; sys.path.insert(0, HERE)
from drape import F, un
from pack import tight
for n in who or ['bang', 'band', 'chuk', 'nubi', 'yeong', 'nugu', 'oks', 'dani']:
    f = os.path.join(G, n + '.json'); t = open(f).read(); J = json.loads(t); a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); k = [i for i, m in enumerate(J['mats']) if m['name'] == 'trousers'][0]; q = a['m'] == k
    if J.get('hips'): print(n, 'already'); continue
    a['p'][q, 0] = np.round(a['p'][q, 0] * .72)
    if n == 'nugu':   # and his white shirt hung out beside the jacket like a torn paper bag
        q = a['m'] == [i for i, m in enumerate(J['mats']) if m['name'] == 'tee'][0]; P = a['p'][q].astype(float); y = P[:, 1] / 32767 * 4; e = np.clip((1.25 - y) / .7, 0, 1); k_ = 1 - .30 * e * e * (3 - 2 * e); P[:, 0] *= k_; P[:, 2] *= np.where(P[:, 2] > 0, 1 - (1 - k_) * .25, k_); a['p'][q] = np.round(P)
    new = tight(a.tobytes(), 'v', 32); assert t.count(J['v']) == 1; t = t.replace(J['v'], new); assert un(new) == a.tobytes()
    t = t.rstrip()[:-1] + ',"hips":1}'; open(f, 'w').write(t); print(n, int(q.sum()), 'corners taken in')
