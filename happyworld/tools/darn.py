# darn.py <3d folder> [name...] : closes the pinholes where two pieces of cloth meet. One piece has a corner in the middle of the other's edge, a hair off the line;
# the slit between them is thinner than a dot of the picture, so here and there one single dot looks through it at the dark inside. Each slit gets a sliver of the same
# cloth between corners the puppet already has: nothing moves. Run after far.mjs, last of all; running it twice adds nothing.
import json, os, sys, numpy as np
D, names = sys.argv[1], sys.argv[2:] or 'bang band nubi chuk yeong nugu oks dani'.split(); sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
THIN, LONG = .016, 14
for w in names:
    f = os.path.join(D, w + '.json'); J = json.load(open(f)); a = np.frombuffer(un(J['v']), np.dtype(F)); W = np.unique(a['p'], axis=0, return_inverse=True)[1].ravel(); P = a['p'] * (4 / 32767); m = a['m'] & 15; sz = 4 if len(a) > 65535 else 2; say = w
    for l, fu in (('i', 'fur'), ('i1', 'fur1'), ('i2', 'fur2')):
        if l not in J: continue
        T = np.frombuffer(un(J[l]), f'<u{sz}').reshape(-1, 3).astype(int); C = T[J[fu] // 3:]; C = C[m[C[:, 0]] != 0]; V = W[C]; ok = (V[:, 0] != V[:, 1]) & (V[:, 1] != V[:, 2]) & (V[:, 2] != V[:, 0]); C = C[ok]
        E = np.r_[C[:, [0, 1]], C[:, [1, 2]], C[:, [2, 0]]]; H = {}
        for x, y in E: H.setdefault((W[x], W[y]), []).append((x, y))
        out = {}                                                                        # the hole's own way round runs against the edge
        for (p, q), L in H.items():
            for x, y in L[len(H.get((q, p), ())):]: out.setdefault(q, []).append((p, y, x))
        add, used = [], set()
        for s in list(out):
            for first in out[s]:
                if (s, first[0]) in used: continue
                path, seen, node = [], {s}, first; ring = None                          # walk round; at a fork take the way that leads back soonest
                stack = [([first], {s, first[0]})]
                while stack:
                    way, been = stack.pop(0); at = way[-1][0]
                    if len(way) >= LONG or len(stack) > 60: continue
                    for nx in out.get(at, ()):
                        if (at, nx[0]) in used: continue
                        if nx[0] == s: ring = way + [nx]; break
                        if nx[0] not in been: stack.append((way + [nx], been | {nx[0]}))
                    if ring: break
                if not ring or len(ring) < 3: continue
                idx = [r[1] for r in ring]; X = P[idx]                                  # corner k is where edge k starts
                d = np.linalg.norm(X[:, None] - X[None], axis=2); i, j = np.unravel_index(d.argmax(), d.shape); ln = d[i, j]
                if ln < 1e-6: continue
                u = (X[j] - X[i]) / ln; r = np.linalg.norm(X - X[i] - ((X - X[i]) @ u)[:, None] * u, axis=1).max()
                if r > THIN or len(set(m[idx])) > 1: continue
                n = s
                for g in ring: used.add((n, g[0])); n = g[0]
                poly, mine = list(range(len(idx))), []                                            # cut off the flattest corner first
                while len(poly) > 2:
                    best = min(range(len(poly)), key=lambda k: np.linalg.norm(X[poly[k - 1]] - X[poly[(k + 1) % len(poly)]])); tri = [idx[poly[best - 1]], idx[poly[best]], idx[poly[(best + 1) % len(poly)]]]
                    if len({W[t] for t in tri}) == 3: mine.append(tri)
                    poly.pop(best)
                if all((W[t[k]], W[t[(k + 1) % 3]]) not in H for t in mine for k in range(3)): add += mine   # a narrow strip lying by itself is no slit
        if add: J[l] = tight(np.r_[T, np.array(add)].astype(f'<u{sz}').tobytes(), 'i', sz)
        say += f' | {l} {len(add)} slivers on {len(T)}'
    json.dump(J, open(f, 'w'), separators=(',', ':')); print(say)
