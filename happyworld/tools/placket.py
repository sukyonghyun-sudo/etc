"""python tools/placket.py game/3d : the turned-in edge of Dani's jacket front was torn in two places under the collar, where the jumper showed through. A narrow strip of the same cloth, folded over the edge, closes it. Once only, at the end."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from scipy.ndimage import gaussian_filter1d as g1
K = 4 / 32767; f = f'{D}/dani.json'; J = json.load(open(f)); assert not J.get('placket'); a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); assert len(a) < 65300; P = a['p'] * K; M = [q['name'] for q in J['mats']]; mi = a['m'] & 15; LS = {L: np.frombuffer(un(J[L]), '<u2').reshape(-1, 3).astype(int) for L in ('i', 'i1', 'i2', 'i3') if L in J}; t = LS['i']; body = np.isin(a['b'][:, 0], (0, 1)); tree = lambda n: BVHTree.FromPolygons([tuple(p) for p in P], t[((mi == M.index(n)) & body)[t].all(1)].tolist()); C, U = tree('melton'), tree('jumper')
def z_of(T, x, y): h = T.ray_cast(Vector((x, y, 2)), Vector((0, 0, -1)), 1.9)[0]; return np.nan if h is None else h[2]
n00 = len(a)
for side in (1, -1):
    n0 = len(a); Y = np.linspace(*((1.80, 2.326, 27) if side > 0 else (2.16, 2.326, 10))); e = np.interp(Y, [1.80, 1.95, 2.1, 2.3], [.161, .1545, .1465, .1455] if side > 0 else [.150, .150, .150, .150]); zo = np.array([np.nanmax([z_of(C, side * (x + d), y) for d in (.010, .016, .022)]) for x, y in zip(e, Y)]); zi = np.array([z_of(U, side * x, y) for x, y in zip(e, Y)]); zo = g1(np.maximum(zo, zi + .030), 1.6, mode='nearest'); print('front', zo.round(3)[::5], 'jumper', zi.round(3)[::5])
    prof = [(.020, -.004, (.10, 0, 1.)), (.011, .003, (-.1, 0, 1.)), (.003, .001, (-.6, 0, .8)), (0., -.007, (-1., 0, .25))]; rows = [np.c_[e + dx, Y, zo + dz] for dx, dz, _ in prof] + [np.c_[e + .001, Y, zi - .015]]; no = [np.array(q[2]) for q in prof] + [np.array((-1., 0, 0))]; m = len(rows); V = np.stack(rows, 1) * np.array((side, 1, 1)); N = np.array([q / np.linalg.norm(q) for q in no]) * np.array((side, 1, 1)); z = np.zeros(m * len(Y), a.dtype); s = np.flatnonzero((mi == M.index('melton')) & body[:len(mi)] & (abs(P[:, 0] - .19 * side) < .03) & (P[:, 2] > .3)); near = [s[np.abs(P[s, 1] - y).argmin()] for y in Y for _ in range(m)]
    for c in a.dtype.names: z[c] = a[near][c]
    z['p'] = np.round(V.reshape(-1, 3) / K); d = a['r'][s].astype(float) - a['p'][s]; z['r'] = np.round(z['p'] + np.median(d, 0)); z['n'] = np.round(np.tile(N, (len(Y), 1)) * 127); z['b'] = 0; z['w'] = 0; z['b'][:, 0] = 1; z['w'][:, 0] = 255; z['ao'] = np.tile([96, 98, 90, 74, 40], len(Y)); z['c'] = 246; a = np.r_[a, z]
    st = a['st'][s]; print('st', st.min(0), st.max(0), 'r-p', np.ptp(d, axis=0))
    for L in LS:
        st_ = 1 if L == 'i' else 5; ri = np.arange(0, len(Y), st_); I = n0 + ri[:, None] * m + np.arange(m); q = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); tr = np.r_[q[:, :3], q[:, [0, 2, 3]]]; p = a['p'] * K; g = np.cross(p[tr[:, 1]] - p[tr[:, 0]], p[tr[:, 2]] - p[tr[:, 0]]); bad = (g * a['n'][tr].sum(1)).sum(1) < 0; tr[bad] = tr[bad][:, ::-1]; LS[L] = np.r_[LS[L], tr]; J[L] = tight(LS[L].astype('<u2').tobytes(), 'i', 2)
if J.get('coat'): J['coat'] = J['coat'] + [len(a) - n00, 2]
J['tris'] = len(LS['i']); J['verts'] = len(a); J['v'] = tight(a.tobytes(), 'v', 32); J['placket'] = 1; json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
