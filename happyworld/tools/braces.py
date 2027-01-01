"""python tools/braces.py nubi [folder] : the straps of Amy's dungarees went over the shoulder in straight pieces with corners between them (up to 22 degrees at once). Webbing under a pull lies in one even bend:
the middle line of each strap is drawn anew, smooth, just clear of the shirt, its rows evenly spaced; the stitches, and whatever else lies on the strap, go with it. The buckle in front and the end sewn to the trousers stay where they are.
Once, on the puppet as it is before wrist.py."""
import json, os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from stud import Puppet, tree, unit, ss, V
from scipy.ndimage import gaussian_filter1d as g1, maximum_filter1d as mx
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
NB, HALF, THICK = 18, .066, .0125   # corners round a strap, half its breadth, half its thickness
def strap(s, sd, mat='denim'):
    """row by row, from the buckle over the shoulder to the back: rows x corners round, each a group of corners in one place"""
    D = s.D; P = D['p']; weld = np.unique(np.round(P * 32767 / 4).astype(int), axis=0, return_inverse=True)[1].ravel(); n = weld.max() + 1; e = weld[np.r_[s.T[:, :2], s.T[:, 1:], s.T[:, [2, 0]]]]; g = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1]; Q = np.zeros((n, 3)); Q[weld] = P; dm = s.names.index(mat)
    v = next(v for k in np.unique(g[weld[D['m'] == dm]]) for v in [np.flatnonzero(g == k)] if Q[v, 1].max() > 2.4 and Q[v, 1].min() > 1.5 and Q[v, 0].mean() * sd > 0); m = len(v); assert m % NB == 0
    at = np.full(n, -1); at[v] = np.arange(m); E = at[e[(at[e] >= 0).all(1)]]; W = coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (m, m)).tocsr(); W = ((W + W.T) > 0).astype(float).toarray(); f = np.linalg.eigh(np.diag(W.sum(1)) - W)[1][:, 1]; o = np.argsort(f).reshape(-1, NB)   # the slowest wave along a long thing runs from one end to the other
    R = v[o]; C = Q[R].mean(1); R = R if C[0, 2] > C[-1, 2] else R[::-1]; return Q, R, weld
def frames(Q, R, C):
    """along, across, and away from the body, at every row"""
    X = Q[R] - C[:, None]; w = np.array([np.linalg.svd(x)[2][0] for x in X])
    for i in range(1, len(w)): w[i] *= np.sign(w[i] @ w[i - 1]) or 1
    return w
def axes(C, w, out):   # with the middle line as it is now
    t = unit(np.gradient(C, axis=0)); n = np.cross(t, w); n *= np.sign((n * out).sum(1, keepdims=True)); n = unit(n); return np.stack([t, unit(np.cross(n, t)) * np.sign((np.cross(n, t) * w).sum(1, keepdims=True)), n], 1)
def one(s, sd, say):
    Q, R, weld = strap(s, sd); D = s.D; P, N = D['p'], D['n']; C = Q[R].mean(1); k = len(C); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; w = frames(Q, R, C); mid = np.array([0, 1.75, 0]); out = C - mid * [1, 0, 1]; out[:, 1] = C[:, 1] - np.minimum(C[:, 1], 2.20); A0 = axes(g1(C, 1.2, axis=0, mode='nearest'), w, out)
    for i in range(1, k): A0[i] *= np.sign((A0[i] * A0[i - 1]).sum(1, keepdims=True))
    shirt = s.T[D['m'][s.T[:, 0]] == s.names.index('stripes')]; TC = tree(P, shirt)
    # smooth; every row keeps its place along the strap, and the two ends keep theirs altogether: in front as far as the buckle, behind from the top of the trousers on
    m = 480; u = np.linspace(0, d[-1], m); px = m / d[-1]; grid = lambda x: np.stack([np.interp(u, d, x[:, j]) for j in range(x.shape[1])], 1); rowed = lambda x: np.stack([np.interp(d, u, x[:, j]) for j in range(x.shape[1])], 1); soft = lambda x, by: g1(x, by * px, axis=0, mode='nearest')
    low = d[np.flatnonzero((C[:, 1] < 1.90) & (C[:, 2] < 0))[0]]; fr = (ss(.15, .30, u) * ss(0, .16, low - u))[:, None]; C0, w1, go = C, w, grid(out); E0 = grid(C); E = E0; wg = unit(grid(w)); wg = unit(wg * (1 - fr) + soft(wg, .06) * fr)
    for turn in range(4):
        E2 = E
        for _ in range(3): E2 = E2 * (1 - fr) + soft(E2, .060) * fr
        A = axes(soft(E2, .012), wg, go); need = np.zeros(m)
        for i in range(0, m, 3):
            if fr[i, 0] <= 0: continue
            for x in (-.060, -.030, 0, .030, .060):   # the shirt under it, over its whole breadth
                h = TC.ray_cast(V(E2[i] + A[i, 1] * x + A[i, 2] * .09), V(-A[i, 2]), .16)
                if h[0] is not None: need[i] = max(need[i], .09 - h[3] + THICK + .0022)
        up = soft(mx(need, int(.09 * px)), .045) * fr[:, 0]; E = E2 + A[:, 2] * up[:, None]
        if up.max() < .0015: break
    for _ in range(2): E = E * (1 - fr) + soft(E, .035) * fr
    at_ = np.argmax(np.where(u > low - .02, np.linalg.norm(np.gradient(unit(np.gradient(soft(E, .006), axis=0)), axis=0), axis=1), 0)); bend = (ss(-.14, -.05, u - u[at_]) * ss(.14, .05, u - u[at_]))[:, None]   # where it turns aside on the trousers
    for _ in range(3): E = E * (1 - bend) + soft(E, .028) * bend
    fr = np.maximum(fr, bend); C1 = rowed(E); free = rowed(fr); ro = np.arange(k)
    A1 = axes(rowed(soft(E, .012) * fr + E * (1 - fr)), unit(rowed(wg)), out)
    Aold = np.array([A0[int(round(r))] for r in ro])
    for a in range(3): A1[:, a] *= np.sign((A1[:, a] * Aold[:, a]).sum(1, keepdims=True))
    turns = lambda c: np.degrees(np.arccos(np.clip((lambda t: (t[1:] * t[:-1]).sum(1))(unit(np.diff(c, axis=0))), -1, 1))); side = np.abs(((C1 - C0) * A1[:, 1]).sum(1)).max()
    # the strap itself: a flat thing with round edges, row for row
    X = np.einsum('rij,rcj->rci', A0, Q[R] - C[:, None]); Y = np.einsum('rji,rcj->rci', A1, X) + C1[:, None]; rot = np.einsum('rji,rjk->rik', A1, A0); new = Q.copy(); new[R] = Y; row = np.full(len(Q), -1); row[R] = np.arange(k)[:, None]; mine = row[weld] >= 0; r = row[weld[mine]]; P0 = P.copy(); P[mine] = new[weld[mine]]; N[mine] = unit(np.einsum('nij,nj->ni', rot[r], N[mine]))
    # what lies on it
    n_ = 0; back = np.interp(np.arange(k), ro, np.arange(k))   # where an old row went
    for q in s.parts(('thread', 'metal', 'floss')):
        o = P0[q].mean(0); i = int(np.linalg.norm(C - o, axis=1).argmin()); z = A0[i] @ (o - C[i])
        if abs(z[0]) > .03 or abs(z[1]) > HALF + .012 or not -.004 < z[2] < .05 or np.ptp(P0[q], 0).max() > .2: continue
        f = np.clip(i + z[0] / max(np.linalg.norm(C[min(i + 1, k - 1)] - C[max(i - 1, 0)]) / 2, 1e-4), 0, k - 1); j = np.clip(back[int(round(f))], 0, k - 1); a, b = int(j), min(int(j) + 1, k - 1); t = j - a; c = C1[a] * (1 - t) + C1[b] * t; B = A1[int(round(j))]; G = B.T @ A0[int(round(f))]; z2 = A0[int(round(f))] @ (o - (C[int(f)] * (1 - f % 1) + C[min(int(f) + 1, k - 1)] * (f % 1))); z2[0] = 0
        P[q] = (P0[q] - o) @ G.T + c + B.T @ z2; N[q] = N[q] @ G.T; n_ += 1
    say.append(f'{"right" if sd < 0 else "left"} strap: sharpest turn {turns(C).max():.0f} -> {turns(C1).max():.1f} deg, moved {np.linalg.norm(C1 - C0, axis=1).max():.3f} (sideways {side:.3f}), {n_} things went with it')
if __name__ == '__main__':
    G = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', '3d'); s = Puppet(f'{G}/nubi.json'); assert not s.J.get('braces'), 'done already'; say = []
    for sd in (-1, 1): one(s, sd, say)
    s.J['braces'] = 1; s.save(); s.J.pop('stud', None); json.dump(s.J, open(s.f, 'w'), separators=(',', ':'), ensure_ascii=False); print('nubi |', ' | '.join(say))
