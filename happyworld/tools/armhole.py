"""python tools/armhole.py game/3d [name] : the armhole seams of the outer coats. The two edges of the cloth followed the arm by different amounts, so the seam came open when an arm went right out; they go together now. Not Max: his knit has no open seam and only grew a spike. Once only, at the end."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; who = sys.argv[2:] or ['bang', 'nugu', 'dani', 'oks', 'yeong']; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
from scipy.spatial import cKDTree
K = 4 / 32767; CL = dict(bang='cord', nugu='denim', dani='melton', chuk='cardi', oks='cardi', yeong='blouse')
for w in who:
    f = f'{D}/{w}.json'; J = json.load(open(f)); assert not J.get('armhole'); a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); t = np.frombuffer(un(J['i']), '<u2' if J['verts'] < 65536 else '<u4').reshape(-1, 3).astype(int); P = a['p'] * K; mi = a['m'] & 15; k = [q['name'] for q in J['mats']].index(CL[w]); W = np.zeros((len(a), 19)); [np.add.at(W, (np.arange(len(a)), a['b'][:, j]), a['w'][:, j] / 255.) for j in range(4)]; body = W[:, [2, 3, 10, 11, 12]].sum(1) < .01; coat = np.repeat(J['coat'][1::2], J['coat'][::2]); coat = coat == np.bincount(coat[mi == k]).argmax()
    T = t[(mi[t] == k).all(1) & body[t].all(1)]; u, inv = np.unique(a['p'], axis=0, return_inverse=True); inv = inv.ravel(); T = inv[T]; e = np.r_[T[:, :2], T[:, 1:], T[:, [2, 0]]]; e.sort(1); ue, n = np.unique(e, axis=0, return_counts=True); b = np.unique(ue[n == 1]); U = u * K; s0 = np.flatnonzero((mi == k) & body); X = np.zeros((len(u), 19)); c = np.bincount(inv[s0], minlength=len(u)); np.add.at(X, inv[s0], W[s0]); X /= np.maximum(c, 1)[:, None]; b = b[(abs(U[b, 0]) > .45) & (abs(U[b, 0]) < 1.) & (U[b, 1] > 1.2) & (U[b, 1] < 2.3)]
    pr = cKDTree(U[b]).query_pairs(.03, output_type='ndarray'); d = np.abs(X[b[pr[:, 0]]] - X[b[pr[:, 1]]]).max(1); C = U[np.unique(b[pr[d > .06]])]; g = np.unique(inv[s0]); G = cKDTree(U[g]); s = np.flatnonzero(body & coat & (mi != 0)); r = cKDTree(C).query(P[s])[0]; s, r = s[r < .09], r[r < .09]; V = X[g].copy(); mk = np.exp(-(r / .045) ** 2); new = W.copy(); near = G.query_ball_point(P[s], .06)
    for i, q, m in zip(s, near, mk):
        if not q: continue
        h = np.exp(-((U[g[q]] - P[i]) ** 2).sum(1) / (2 * .022 ** 2)); new[i] = W[i] * (1 - m) + m * (V[q] * h[:, None]).sum(0) / h.sum()
    # the very edges: one weight for whatever is sewn to it
    hit = np.abs(new - W).max(1) > .004; o = np.argsort(-new, 1)[:, :4]; z = np.take_along_axis(new, o, 1); z /= z.sum(1, keepdims=True); z = np.floor(z * 255); z[:, 0] += 255 - z.sum(1); a['b'][hit] = o[hit]; a['w'][hit] = z[hit]; J['v'] = tight(a.tobytes(), 'v', 32); J['armhole'] = 1; json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(w, 'centres', len(C), 'moved', int(hit.sum()))
