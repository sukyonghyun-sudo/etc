"""python tools/turn.py game/3d [who ...] : a triangle that lies the wrong way round takes its light from behind and stands as a dark speck in bright cloth. Every one is laid the way its corners say.
Betty's neck also loses a row of stitches that stuck out behind the band. May be run again; the order of the triangles is not touched, so it can come last."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D, *WHO = sys.argv[1:]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
K = 4 / 32767
for n in WHO or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'dani', 'oks', 'button']:
    f = f'{D}/{n}.json'; J = json.load(open(f)); a = np.frombuffer(un(J['v']), np.dtype(F)); P = a['p'] * K; N = a['n'] / 127.; M = [q['name'] for q in J['mats']]; m = a['m'] & 15; w = 2 if J['verts'] < 65536 else 4; note = []
    old = (m == 6) & ~np.isin(a['b'][:, 0], (2, 3, 10, 11)) & (P[:, 1] > 2.42) & (np.hypot(P[:, 0] / 1.15, P[:, 2] + .02) < .36) if n == 'oks' else np.zeros(len(a), bool)
    for L in ('i', 'i1', 'i2', 'i3'):
        if L not in J: continue
        t = np.frombuffer(un(J[L]), f'<u{w}').reshape(-1, 3).astype(int); t = t[~old[t].all(1)]; g = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); g /= np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-12)
        s = (np.einsum('ij,ij->i', g, N[t].mean(1)) < -.12) & ~np.isin(m[t[:, 0]], [k for k, q in enumerate(M) if q in ('mouth', 'eye')]); t[s] = t[s][:, [0, 2, 1]]
        if n == 'oks':   # the edge of the band is a crooked strip: outwards is right, whatever the corners say
            c = P[t].mean(1); r = np.hypot(c[:, 0], c[:, 2]); g[s] *= -1; e = (m[t[:, 0]] == 5) & (c[:, 1] > 2.45) & (c[:, 1] < 2.532) & (r < .352) & (c[:, 2] > .12); e &= (lambda o: np.where(abs(o) > .12, o, g[:, 1]))((g[:, 0] * c[:, 0] + g[:, 2] * c[:, 2]) / np.maximum(r, .01)) < 0; t[e] = t[e][:, [0, 2, 1]]; s |= e
        J[L] = tight(t.astype(f'<u{w}').tobytes(), 'i', w); note.append(int(s.sum()))
        if L == 'i': J['tris'] = len(t)
    json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, 'turned', note, flush=True)
