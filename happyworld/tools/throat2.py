"""python tools/throat2.py game/3d : throat.py was not enough for Betty: hers is the palest fleece, and in the same shade it still read as a wooden post. Her neck gets the light and the colour of her chin. Once only."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
f = f'{D}/oks.json'; J = json.load(open(f))
if J.get('throat') == 1:
    a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); P = a['p'] * (4 / 32767); b = a['b'][np.arange(len(a)), a['w'].argmax(1)]; R = np.hypot(P[:, 0], P[:, 2])
    q = ((a['m'] & 15) == 0) & np.isin(b, (1, 12)) & (P[:, 1] > 2.1) & (R < .34); lit = np.interp(P[q, 1], [2.3, 2.45, 2.75], [130, 142, 130]); a['ao'][q] = np.maximum(a['ao'][q], lit); a['c'][q] = np.array([236, 184, 146])
    J['throat'] = 2; J['v'] = tight(a.tobytes(), 'v', 32); json.dump(J, open(f, 'w'), separators=(',', ':')); print(q.sum())
