"""python tools/drops.py game/3d : Betty's earrings hang from their hooks (bones 10 and 11) instead of being nailed to her head. May be run again."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
f = f'{D}/oks.json'; J = json.load(open(f)); a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); P = a['p'] * (4 / 32767); M = [q['name'] for q in J['mats']]; m = a['m'] & 15; blue = (m == M.index('fleece')) & (a['c'][:, 0] < 90) & (a['c'][:, 2] > 110); at = []
for k, x in enumerate((-1, 1)):
    s = np.isin(a['b'][:, 0], (2, 3, 10, 11)) & (P[:, 0] * x > .82) & (P[:, 1] < -.2) & (P[:, 1] > -.55) & (abs(P[:, 2]) < .12) & (blue | np.isin(m, (M.index('brass'), M.index('pearl')))); a['b'][s] = 0; a['w'][s] = 0; a['b'][s, 0] = 10 + k; a['w'][s, 0] = 255; p = P[s]; top = p[p[:, 1] > p[:, 1].max() - .012].mean(0); at.append([round(float(v), 4) for v in top]); print(x, int(s.sum()), at[-1], p.min(0).round(3))
J['drops'] = at; J['v'] = tight(a.tobytes(), 'v', 32); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
