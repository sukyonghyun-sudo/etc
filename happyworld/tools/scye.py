"""python tools/scye.py game/3d : the armholes of Lucy's pinafore had square corners. Cloth, binding and stitches are eased into a round underarm curve. Once only."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
K = 4 / 32767; f = f'{D}/yeong.json'; J = json.load(open(f)); assert not J.get('scye'); a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); P = a['p'] * K; mi = a['m'] & 15; M = [q['name'] for q in J['mats']]; coat = np.repeat(J['coat'][1::2], J['coat'][::2]); v = coat[(mi == M.index('floral'))]; c0 = np.bincount(v).argmax(); print('coat', c0, np.bincount(v))
s = np.flatnonzero((coat == c0) & np.isin(a['b'][:, 0], (0, 1, 4, 7, 13, 15)) & (abs(P[:, 0]) > .3) & (P[:, 1] > 1.2) & (P[:, 1] < 2.2) & (mi != M.index('blouse')) & (mi != 0)); X = lambda z: .675 * np.sqrt(np.clip(1 - (z / .586) ** 2, .05, 1)); p = P[s]; q = p.copy()
for z0, R in ((-.345, .30), (.375, .26)):
    e = -np.sign(z0); u = (p[:, 2] - z0) * e; h = p[:, 1] - 1.712; g = lambda d, k: np.where(d > 0, np.clip(1 - d / R, 0, 1) ** 2, np.exp(np.minimum(d, 0) / k)); m = .293 * R * g(u, .13) * g(h, .16); q[:, 2] += e * m; q[:, 1] += m
q[:, 0] = np.sign(p[:, 0]) * (abs(p[:, 0]) + X(q[:, 2]) - X(p[:, 2]) + .10 * np.clip(np.linalg.norm(q - p, axis=1), 0, .08)); print('moved', int((np.linalg.norm(q - p, axis=1) > .002).sum()), np.linalg.norm(q - p, axis=1).max().round(3)); a['p'][s] = np.round(q / K); J['v'] = tight(a.tobytes(), 'v', 32); J['scye'] = 1; json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
# the blouse in the hole was still as dark as if the cloth lay over it
b = np.flatnonzero((mi == M.index('blouse')) & (abs(P[:, 0]) > .30) & (P[:, 1] > 1.70) & (P[:, 1] < 2.45)); lo = 118 * np.clip((P[b, 1] - 1.68) / .10, 0, 1) * np.clip((abs(P[b, 0]) - .30) / .10, 0, 1); print('ao', (a['ao'][b] < lo).sum()); a['ao'][b] = np.maximum(a['ao'][b], lo); J['v'] = tight(a.tobytes(), 'v', 32); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
