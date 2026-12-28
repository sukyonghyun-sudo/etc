"""python tools/throat.py game/3d : the neck lies in the shade of the chin, but it is the same fleece as the face. Where that shade had been baked too deep it looked like a wooden post; it is lifted to where the others have it. Once only."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
for n, k, warm in (('oks', 62, (1.04, 1.02, 1.10)), ('nubi', 18, (1, 1, 1)), ('yeong', 18, (1, 1, 1)), ('band', 12, (1, 1, 1))):
    f = f'{D}/{n}.json'; J = json.load(open(f))
    if J.get('throat'): continue
    a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); P = a['p'] * (4 / 32767); b = a['b'][np.arange(len(a)), a['w'].argmax(1)]
    q = ((a['m'] & 15) == 0) & np.isin(b, (1, 12)) & (P[:, 1] > 2.1); a['ao'][q] = np.minimum(a['ao'][q].astype(int) + k, 105); a['c'][q] = np.clip(a['c'][q] * np.array(warm), 0, 255); J['throat'] = 1; J['v'] = tight(a.tobytes(), 'v', 32); json.dump(J, open(f, 'w'), separators=(',', ':')); print(n, q.sum())
