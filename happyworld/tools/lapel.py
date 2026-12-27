"""python tools/lapel.py game/3d : Danny's jumper pushed through the edge of the coat just under the collar. What lies under the coat, and a finger's breadth before its edge, lies lower now. Any time after tidy.py;
then coats.py dani, lint.py game/3d dani. May be run again."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un, names
from pack import tight
from mathutils.bvhtree import BVHTree
from mathutils import Vector
K = 4 / 32767; f = f'{D}/dani.json'; J = json.load(open(f)); ity = '<u2' if J['verts'] < 65536 else '<u4'; a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); t = np.frombuffer(un(J['i']), ity).reshape(-1, 3).astype(int); g, N, nb, wd = names(J, a, t); P = a['p'] * K; M = [x['name'] for x in J['mats']]; m = a['m'] & 15
coat = (m == M.index('melton')); ju = np.flatnonzero((m == M.index('jumper')) & (P[:, 2] > .05) & (P[:, 1] > .9) & (P[:, 1] < 2.40) & (np.abs(P[:, 0]) > .10)); T = BVHTree.FromPolygons([tuple(v) for v in P], t[coat[t].all(1)].tolist()); n = 0
for v in ju:
    best = None
    for dx, soft in ((0, 0.), (.02, .003), (.04, .007), (-.02, .003)):   # the cloth of the coat in front of it, or right beside it
        h = T.ray_cast(Vector((P[v, 0] + np.sign(P[v, 0]) * dx, P[v, 1], 2.)), Vector((0, 0, -1.)))
        if h[0] is not None and h[0].z > .05: z = h[0].z - .034 + soft; best = z if best is None else min(best, z)
    if best is not None and P[v, 2] > best: a['p'][v, 2] = round(max(best, P[v, 2] - .05) / K); n += 1
print('lowered', n, 'of', len(ju)); J['v'] = tight(a.tobytes(), 'v', 32); J.pop('coat', 0); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
