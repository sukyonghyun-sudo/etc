"""Whatever is worn under a coat stays under it: at the sides the shirt is taken in, or it comes out through the armhole when the arm goes forward.
usage: python tools/tuck.py game/3d [who ...]     after flat; twice does nothing more. Then weigh.py."""
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import un, tight
D, WHO = sys.argv[1], sys.argv[2:] or ['bang', 'chuk', 'nugu', 'dani', 'oks']
F = np.dtype([('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)])
UNDER = {'bang': ['tee', 'polo'], 'chuk': ['plaid'], 'nugu': ['tee'], 'dani': ['jumper'], 'oks': ['crepe']}; ease = lambda x, lo, hi: (lambda t: t * t * (3 - 2 * t))(np.clip((x - lo) / (hi - lo), 0, 1))
for n in WHO:
    f = f'{D}/{n}.json'; J = json.load(open(f)); a = np.frombuffer(un(J['v']), F).copy(); P = a['p'] / 32767. * 4
    if J.get('tuck') or not UNDER.get(n): print(n, 'as it was'); continue
    h = np.isin(a['m'], [i for i, m in enumerate(J['mats']) if m['name'] in UNDER[n]]) & (np.abs(P[:, 0]) < .80); q = P[h]; x = np.abs(q[:, 0]); k = 1 - ease(q[:, 1], 2.02, 2.26)
    new = np.where(x > .36, .36 + (x - .36) * .22, x); q[:, 0] = np.sign(q[:, 0]) * (x + (new - x) * k); P[h] = q; a['p'][h] = np.round(P[h] / 4 * 32767); J['v'] = tight(a.tobytes(), 'v', 32); J['tuck'] = 1
    json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, 'took in', int(((new < x) & (k > 0)).sum()))
