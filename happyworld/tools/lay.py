"""python tools/lay.py game/3d [who ...] : how a sleeve lies on an arm. The weave used to be painted on the skin of the puppet: when an arm went up, the threads under it were pulled out to three times their
length and the cloth looked like rubber. A real sleeve does not stretch, it slides over the arm and comes out of the fold at the armhole. For every sleeve this writes down which corners belong to it and a coarse
net (a square is H of cloth) with the place and the bones of every knot; the game lays the net out flat again in every pose (lay.js), held at the cuff. Written into "lay"; may be run again."""
import sys, os, json, base64, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
if __name__ == '__main__': D, WHO = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'oks', 'dani']; sys.argv = ['x', 'x', 'none']
from drape import F, un
H, WRIST, HARD = .11, np.array([.385, -.866, .321]), ('thread', 'floss', 'metal', 'brass', 'wire', 'pearl', 'pb', 'vb', 'horn', 'eye', 'mouth', 'ivory', 'fleece', 'ribs', 'piping')
def sleeves(J, a, I):
    if J.get('lay'):   # found before
        k = np.cumsum(J['lay']['run']); A = np.zeros(len(a), bool); [A.__setitem__(slice(k[i - 1], k[i]), 1) for i in range(1, len(k), 2)]; return [A & (a['p'][:, 0] < 0), A & (a['p'][:, 0] > 0)]
    names = np.array([x['name'] for x in J['mats']]); m = a['m'] & 15; P = a['p'] * (4 / 32767); R = a['r'][:, :2] * (4 / 32767); w = a['w'] / 255.; arm = (w * np.isin(a['b'], (4, 5, 7, 8))).sum(1); ok = ~np.isin(names[m], HARD); T = I[ok[I].all(1) & (m[I[:, 0]] == m[I[:, 1]])]; N = len(a)
    e = np.r_[T[:, :2], T[:, 1:]]; nc, c = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (N, N)), False)   # pieces of cloth, and which of them were one piece before the corners were doubled
    _, k = np.unique(np.c_[a['p'], a['r'][:, :2], m], axis=0, return_inverse=True); k = k.ravel(); o = np.argsort(k, kind='stable'); s = k[o]; j = np.flatnonzero(s[1:] == s[:-1]); x, y = c[o[j]], c[o[j + 1]]; q = x != y; pr, n = np.unique(np.sort(np.c_[x, y][q], 1), axis=0, return_counts=True); g = pr[n >= 4]; c = connected_components(coo_matrix((np.ones(len(g)), (g[:, 0], g[:, 1])), (nc, nc)), False)[1][c]
    trim = ((w * np.isin(a['b'], (5, 8))).sum(1) > .9999) & ((abs(R[:, 1]) > 1.02) | (R[:, 0] > 1.)); out = []
    for sd in (-1, 1):
        S = np.zeros(N, bool)
        for q in np.unique(c[ok & (P[:, 0] * sd > 0) & (arm > .3)]):
            v = c == q
            if v.sum() > 19 and (P[v, 0] * sd).min() > .5 and np.linalg.matrix_rank(np.c_[R[v], np.ones(v.sum())], tol=1e-3) == 3: S |= v
        out.append(S & ~trim)
    for i in (0, 1):   # two sleeves hang together with the body by a few threads: such a one is found by what it has in common with the other
        A, B = out[i], out[1 - i]; sd = -1 if i == 0 else 1
        if A.sum() > 3000: continue
        C = ok & (P[:, 0] * sd > .5) & (arm > .02); d, j = cKDTree(P[B] * [-1, 1, 1]).query(P[C]); near = (d < .05) & (arm[C] > .95); best = max(((np.abs((q := R[C] - R[B][j] * [su, 1]) - (f := np.median(q[near], 0))).max(1)[near] < .1).mean(), su, tuple(f)) for su in (1, -1)); su, f = best[1], np.array(best[2])
        O = ok & ~B & (P[:, 0] * -sd > .2); C = ok & (P[:, 0] * sd > .35) & (arm > .01)
        def cost(M, s_, f_): d, j = cKDTree(P[M] * [-1, 1, 1]).query(P[C], k=8); return np.min(d * 1.5 + np.abs(R[C][:, None] - R[M][j] * [s_, 1] - f_).max(2), 1)
        S = np.zeros(N, bool); S[np.flatnonzero(C)[cost(B, su, f) < np.minimum(cost(O, 1, 0), cost(O, -1, 0))]] = 1; wk = np.unique(np.c_[a['p'], a['r'][:, :2]], axis=0, return_inverse=True)[1].ravel(); T = I[ok[I].all(1)]
        for _ in range(4):
            v = np.where(S, 1., -1.); q = np.zeros(wk.max() + 1); [np.add.at(q, wk[T[:, x]], v[T].sum(1)) for x in range(3)]; S = np.where(C, q[wk] > 0, S)
        out[i] = S & ~trim & (arm > .04)
    for i in (0, 1):   # and a piece of a sleeve may hang on the body only: it is known by its place in the weave, which goes on where the sleeve leaves off
        S = out[i]; sd = -1 if i == 0 else 1; main = np.bincount(m[S]).argmax(); C = (m == main) & ~trim & (P[:, 0] * sd > .5) & (arm > .02); had = S.sum()
        for _ in range(60):
            c_ = np.flatnonzero(C & ~S)
            if not len(c_): break
            v = np.flatnonzero(S); d, j = cKDTree(R[v]).query(R[c_], k=12); A_ = np.concatenate([np.ones(d.shape + (1,)), R[v][j] - R[c_][:, None]], 2); M_ = np.einsum('nki,nkj->nij', A_, A_) + np.diag([1e-6, 3e-4, 3e-4]); x = np.linalg.solve(M_, np.einsum('nki,nkj->nij', A_, P[v][j]))[:, 0]
            go = c_[(d[:, 0] < .05) & (np.linalg.norm(x - P[c_], axis=1) < .075)]
            if not len(go): break
            S[go] = 1
        if S.sum() > had: print('   ', 'left' if i == 0 else 'right', 'sleeve: pieces found on the body', S.sum() - had)
    return out
def net(a, S, sd, H=H, body=False):
    P, R = a['p'][S] * (4 / 32767), a['r'][S][:, :2] * (4 / 32767); W = np.zeros((S.sum(), 32)); [np.add.at(W, (np.arange(S.sum()), np.minimum(a['b'][S][:, k], 31)), a['w'][S][:, k] / 255.) for k in range(4)]
    o = np.floor(R.min(0) / H) * H; nx, ny = np.ceil((R.max(0) - o) / H + 1e-6).astype(int) + 1; ij = np.floor((R - o) / H).astype(int); live = np.zeros((ny - 1, nx - 1), bool); live[ij[:, 1], ij[:, 0]] = 1; on = np.zeros((ny, nx), bool)
    for y, x in np.argwhere(live): on[y:y + 2, x:x + 2] = 1
    t = cKDTree(R); rec = np.zeros((ny, nx), np.dtype([('p', '<i2', 3), ('b', 'u1', 4), ('w', 'u1', 4), ('f', 'u1'), ('z', 'u1')])); X = np.zeros((ny, nx, 3))
    for y, x in np.argwhere(on):
        g = o + np.array([x, y]) * H; q = np.array(t.query_ball_point(g, H * 1.7)); d = (R[q] - g) / H; k = np.exp(-(d ** 2).sum(1) * 2.2) + 1e-6; near = np.sqrt((d ** 2).sum(1).min())
        A = np.c_[np.ones(len(q)), d, d[:, 0] ** 2]; X[y, x] = np.linalg.solve((A * k[:, None]).T @ A + np.diag([1e-6, 1e-3, 1e-3, .05 + near * 2]) * k.sum(), (A * k[:, None]).T @ P[q])[0]
        z = np.clip(np.linalg.solve((A[:, :3] * k[:, None]).T @ A[:, :3] + np.diag([1e-6, .2, .2]) * k.sum(), (A[:, :3] * k[:, None]).T @ W[q])[0], 0, 1); b = np.argsort(-z)[:4]; z = z[b] / z[b].sum(); u = np.floor(z * 255).astype(int); u[0] += 255 - u.sum(); r = rec[y, x]; r['p'] = np.round(X[y, x] / 4 * 32767); r['b'] = np.where(u > 0, b, b[0]); r['w'] = u
    reach = X @ (WRIST * [sd, 1, 1]); stiff = (rec['w'] * np.isin(rec['b'], (5, 8))).sum(-1) > 247; hold = on & stiff & (reach > (P @ (WRIST * [sd, 1, 1])).max() - .16); full = np.zeros((ny, nx), bool); full[:-1, :-1] = live; hold = on & ((rec['w'] * np.isin(rec['b'], (4, 5, 7, 8))).sum(-1) < 4) if body else hold; rec['f'] = on * 1 + full * 2 + hold * 4; assert nx <= 24 and ny <= 32, (nx, ny)
    return dict(o=[round(float(v), 4) for v in o], nx=int(nx), ny=int(ny), n=base64.b64encode(rec.tobytes()).decode()), int(on.sum()), int(hold.sum())
for n in WHO if __name__ == '__main__' else []:
    f = f'{D}/{n}.json'; J = json.load(open(f)); a = np.frombuffer(un(J['v']), np.dtype(F)); I = np.frombuffer(un(J['i']), '<u4' if len(a) > 65535 else '<u2').reshape(-1, 3).astype(int); SS = sleeves(J, a, I); L = dict(h=H, run=[], net=[]); say = []
    for S, sd in zip(SS, (-1, 1)): g, k, h = net(a, S, sd); L['net'].append(g); say.append((int(S.sum()), g['nx'], g['ny'], k, h))
    A = SS[0] | SS[1]; e = np.flatnonzero(np.diff(np.r_[0, A.astype(int), 0])); L['run'] = np.diff(np.r_[0, e]).tolist(); mt = (a['m'][A] & 15); j = J['mats'][np.bincount(mt).argmax()]
    if j.get('bands'):   # stripes are dyed into the yarn: where the yarn goes, they go
        q = np.c_[a['r'][A][:, :2] * (4 / 32767), SS[1][A], np.ones(A.sum())]; s = np.linalg.lstsq(q, a['st'][A] / 32767 * 8, rcond=None)[0]; L['dye'] = [round(float(v), 4) for v in s[:2]] if n not in ('band', 'nubi') else None   # the rows of these two are not even enough yet; armhole.py straightens them and writes it then
    # the body of the coat: where the arms draw on it, front and back
    main = np.bincount(mt).argmax(); arm = (a['w'] * np.isin(a['b'], (4, 5, 7, 8))).sum(1) / 255.; P = a['p'] * (4 / 32767); R = a['r'][:, :2] * (4 / 32767); B = ((a['m'] & 15) == main) & ~A; k = np.unique(np.c_[a['p'], a['r'][:, :2]], axis=0, return_inverse=True)[1].ravel(); T = k[I[B[I].all(1)]]; e = np.r_[T[:, :2], T[:, 1:]]; c = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (k.max() + 1,) * 2), False)[1][k]; sel = [np.zeros(len(a), bool), np.zeros(len(a), bool)]; h2 = .08
    for x in np.unique(c[B & (arm > .02)]):
        v = B & (c == x)
        if np.median(arm[v]) > .9 or (arm[v] > .02).sum() < 60 or (n == 'dani' and arm[v].max() < .15): continue
        sel[0 if np.median(P[v & (arm > .02), 2]) > 0 else 1] |= v
    for i, (V_, key) in enumerate(zip(sel, ('fore', 'back'))):
        got = np.zeros(len(a), bool)
        for sd in (-1, 1):
            w_ = V_ & (P[:, 0] * sd > 0)
            if not (w_ & (arm > .008)).any(): print(n, key, sd, 'nothing', [(int((c == x).sum()), int((B & (c == x) & (arm > .02)).sum()), P[B & (c == x)].min(0).round(2), P[B & (c == x)].max(0).round(2)) for x in np.unique(c[B & (arm > .02)])]); raise SystemExit
            d = cKDTree(R[w_ & (arm > .008)]).query(R[w_])[0]; w_[np.flatnonzero(w_)[d > .14]] = 0; sp = np.ptp(R[w_], axis=0); hh = round(max(h2, sp[0] / 21, sp[1] / 29) + 5e-5, 4); g, k_, h_ = net(a, w_, sd, hh, True); g['h'] = hh; L['net'].append(g); got |= w_; say.append((key, int(w_.sum()), g['nx'], g['ny'], k_, h_))
        e = np.flatnonzero(np.diff(np.r_[0, got.astype(int), 0])); L[key] = np.diff(np.r_[0, e]).tolist()
        if L.get('dye') and i == 0: b = np.flatnonzero(got); q = np.c_[R[b], P[b, 0] > 0, np.ones(len(b))]; s = np.linalg.lstsq(q, a['st'][b] / 32767 * 8, rcond=None)[0]; L['body'] = [round(float(v), 4) for v in s[:2]]; print('    stripes off by', np.abs(q @ s - a['st'][b] / 32767 * 8).mean().round(4), L['body'], L['dye'])
    J['lay'] = L; json.dump(J, open(f, 'w'), separators=(',', ':')); print(n, say, L.get('dye'), len(json.dumps(L)))
