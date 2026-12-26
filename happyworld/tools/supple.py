"""Sleeves that bend like cloth. They were cut from pieces as long as a finger, so a raised arm had corners in its outline and the stripes and seams on it ran in zigzags. Here every long side in a sleeve is
halved, and the new corner is lifted to where a smooth cloth through the old ones would lie. Neighbouring corners also listened to different bones, one much more than the next: that is evened out along the
cloth, and what is sewn on follows the cloth under it. A garment without sleeves stays on the body when an arm goes up.
usage: python tools/supple.py game/3d [who ...]      once, after browline.py and before hulls.mjs"""
import sys, json
D_, WHO_ = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'oks', 'dani']; sys.argv = ['x', D_]
from heads import *
ARM, HARD = (4, 5, 7, 8, 13, 14, 15, 16), ('thread', 'floss', 'metal', 'brass', 'wire', 'pearl', 'pb', 'vb', 'horn', 'eye', 'mouth', 'ivory')
nm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def weld(P): u, w = np.unique(P, axis=0, return_inverse=True); return w.ravel(), len(u)
def halve(a, ix, pick, L):
    """every side longer than L that touches a picked triangle gets a corner in its middle; the neighbours are cut to match"""
    w, W = weld(a['p']); P = a['p'] / 32767. * 4; N = a['n'] / 127.; S = np.zeros((W, 3)); np.add.at(S, w, N); S = nm(S); crease = np.zeros(W, bool); np.logical_or.at(crease, w, (N * S[w]).sum(1) < .5)
    E = np.sort(w[np.stack([ix[:, [0, 1]], ix[:, [1, 2]], ix[:, [2, 0]]], 1)], 2); key = E[..., 0] * W + E[..., 1]; ln = np.linalg.norm(P[ix[:, [0, 1, 2]]] - P[ix[:, [1, 2, 0]]], axis=2); go = np.isin(key, np.unique(key[pick[:, None] & (ln > L)]))
    va = ix[:, [0, 1, 2]][go]; vb = ix[:, [1, 2, 0]][go]; lo, hi = np.minimum(va, vb), np.maximum(va, vb); pr, inv = np.unique(lo * len(a) + hi, return_inverse=True); i, j = pr // len(a), pr % len(a)
    m = np.zeros(len(i), a.dtype); A, B = P[i], P[j]; na, nb = S[w[i]], S[w[j]]; mid = (A + B) / 2; off = -(((mid - A) * na).sum(1)[:, None] * na + ((mid - B) * nb).sum(1)[:, None] * nb) / 2; off[crease[w[i]] | crease[w[j]]] = 0; le = np.linalg.norm(A - B, axis=1, keepdims=True); lo_ = np.linalg.norm(off, axis=1, keepdims=True); off *= .8 * np.minimum(1, .16 * le / np.maximum(lo_, 1e-9))
    # both sides of a seam must agree about the new corner
    k2 = np.minimum(w[i], w[j]) * W + np.maximum(w[i], w[j]); u2, q2 = np.unique(k2, return_inverse=True); O = np.zeros((len(u2), 3)); c = np.bincount(q2); np.add.at(O, q2, off); mid = mid + (O / c[:, None])[q2]
    m['p'] = np.clip(np.round(mid / 4 * 32767), -32767, 32767); f = lambda n: (a[n][i].astype(float) + a[n][j]) / 2
    for n in ('st', 'r', 'fur', 'c', 'ao'): m[n] = np.round(f(n))
    m['n'] = np.round(nm(nm(N[i]) + nm(N[j])) * 127); m['m'] = a['m'][i]; Z = np.zeros((len(i), 256))
    for v in (i, j):
        for k in range(4): np.add.at(Z, (np.arange(len(i)), a['b'][v, k]), a['w'][v, k] / np.maximum(a['w'][v].astype(float).sum(1), 1) / 2)
    b = np.argsort(-Z, 1)[:, :4]; z = np.take_along_axis(Z, b, 1); z /= z.sum(1, keepdims=True); q = np.floor(z * 255).astype(int); q[:, 0] += 255 - q.sum(1); m['b'] = np.where(q > 0, b, b[:, :1]); m['w'] = q
    n0 = len(a); at = np.full(ix.shape, -1); at[go] = n0 + inv.ravel(); out, src = [], []; cnt = go.sum(1); P2 = np.concatenate([P, mid])
    def add(t, s): out.append(t); src.append(s)
    t0 = np.flatnonzero(cnt == 0); add(ix[t0], t0); t3 = np.flatnonzero(cnt == 3); v, e = ix[t3], at[t3]
    for q in ((v[:, 0], e[:, 0], e[:, 2]), (e[:, 0], v[:, 1], e[:, 1]), (e[:, 2], e[:, 1], v[:, 2]), (e[:, 0], e[:, 1], e[:, 2])): add(np.stack(q, 1), t3)
    for r in range(3):
        s = np.flatnonzero((cnt == 1) & go[:, r]); v = np.roll(ix[s], -r, 1); e = at[s, r]; add(np.stack([v[:, 0], e, v[:, 2]], 1), s); add(np.stack([e, v[:, 1], v[:, 2]], 1), s)
        s = np.flatnonzero((cnt == 2) & ~go[:, r]); v = np.roll(ix[s], -r, 1); e1, e2 = at[s, (r + 1) % 3], at[s, (r + 2) % 3]      # the side 0-1 stays whole
        add(np.stack([e1, v[:, 2], e2], 1), s); short = np.linalg.norm(P2[v[:, 0]] - P2[e1], axis=1) < np.linalg.norm(P2[v[:, 1]] - P2[e2], axis=1); y = short[:, None]; add(np.where(y, np.stack([v[:, 0], v[:, 1], e1], 1), np.stack([v[:, 0], v[:, 1], e2], 1)), s); add(np.where(y, np.stack([v[:, 0], e1, e2], 1), np.stack([v[:, 1], e1, e2], 1)), s)
    T, F_ = np.concatenate(out), np.concatenate(src); o = np.argsort(F_, kind='stable'); return np.concatenate([a, m]), T[o], F_[o]
BARE = dict(nubi=['denim'], yeong=['floral', 'piping'])
def pull(a, ix, mats, n, rounds=60):
    """how much each corner follows which bone, evened out"""
    Z = np.zeros((len(a), 32)); [np.add.at(Z, (np.arange(len(a)), np.minimum(a['b'][:, k], 31)), a['w'][:, k] / 255.) for k in range(4)]; P = a['p'] / 32767. * 4; mt = np.array(mats)[a['m']]; hand = Z[:, [6, 9]].sum(1) > 0
    cloth = ~np.isin(mt, HARD) & (mt != 'fleece') & (Z[:, 2:4].sum(1) == 0) & (Z[:, 12] == 0); bare = cloth & np.isin(mt, BARE.get(n, [])); tn = cloth[ix].all(1); w, W = weld(a['p']); T = w[ix[tn]]; e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e = np.unique(np.sort(e, 1), axis=0); e = e[e[:, 0] != e[:, 1]]
    U = np.zeros((W, 32)); c = np.zeros(W); np.add.at(U, w[cloth], Z[cloth]); np.add.at(c, w[cloth], 1); U /= np.maximum(c, 1)[:, None]; at = np.zeros((W, 3)); at[w] = P; q = 1 / np.maximum(np.linalg.norm(at[e[:, 0]] - at[e[:, 1]], axis=1), .05); G = coo_matrix((np.r_[q, q], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (W, W)).tocsr(); d = np.maximum(np.asarray(G.sum(1)).ravel(), 1e-9)
    free = (c > 0) & (d > 1e-6) & (U[:, list(ARM)].sum(1) + (G @ U[:, list(ARM)].sum(1)) / d > .004); was = U.copy()
    for _ in range(rounds): V_ = (G @ U) / d[:, None]; U[free] = U[free] * .45 + V_[free] * .55
    if bare.any(): b = np.zeros(W, bool); b[w[bare]] = 1; U[b, 1] += U[np.ix_(b, list(ARM))].sum(1); U[np.ix_(b, list(ARM))] = 0
    N_ = Z.copy(); N_[cloth] = U[w[cloth]]; sew = np.isin(mt, ('thread', 'floss')) & (Z[:, 2:4].sum(1) == 0) & (Z[:, 12] == 0)
    if sew.any():      # a stitch goes where its cloth goes, all of it as one
        lab = pieces(a, ix); k = np.flatnonzero(sew); t = cKDTree(at[c > 0]); near = np.flatnonzero(c > 0); L, inv = np.unique(lab[k], return_inverse=True); cen = np.stack([np.bincount(inv, P[k][:, i]) for i in range(3)], 1) / np.bincount(inv)[:, None]; dd, j = t.query(P[k], k=4); wt = 1 / (dd + .004); val = (U[near[j]] * wt[..., None]).sum(1) / wt.sum(1)[:, None]; o = np.lexsort((dd[:, 0], inv)); first = o[np.r_[True, np.diff(inv[o]) > 0]]; loose = dd[:, 0] > .022; val[loose] = val[first[inv[loose]]]; ok = dd[first[inv], 0] < .12; print('   sewn on', len(L), 'too far from any cloth', (dd[first, 0] >= .12).sum())      # a loose end goes where its root goes
        if bare.any(): b = np.zeros(W, bool); b[w[bare]] = 1; d2 = cKDTree(at[b]).query(P[k])[0]; ex = np.zeros((1, 32)); ex[0, 1] = 1; val[d2 < dd[:, 0] + .03] = ex
        N_[k[ok]] = val[ok]
    b = np.argsort(-N_, 1)[:, :4]; z = np.take_along_axis(N_, b, 1); z /= z.sum(1, keepdims=True); q = np.floor(z * 255).astype(int); q[:, 0] += 255 - q.sum(1); ch = (cloth | sew) & (np.abs(N_ - Z).sum(1) > .004); a['b'][ch] = np.where(q > 0, b, b[:, :1])[ch]; a['w'][ch] = q[ch]
    s_ = lambda X: np.percentile(np.abs(X[e[:, 0]] - X[e[:, 1]]).sum(1)[free[e].any(1)] / 2, [50, 95, 100]).round(3); print('  ', n, 'pull from side to side', s_(was), '->', s_(U)); return a
if __name__ == '__main__':
    for n in WHO_:
        f = f'{D_}/{n}.json'; J = json.load(open(f)); assert not J.get('supple'), 'done already'; J['supple'] = 1; a, ix = load(J); nf = J['fur'] // 3; mats = [m['name'] for m in J['mats']]; soft = np.array([x not in HARD for x in mats] + [False] * 256)
        a = pull(a, ix, mats, n); was = len(ix); fur = np.arange(len(ix)) < nf
        for L in (.052, .034):
            g = (np.isin(a['b'], ARM) * a['w'].astype(float)).sum(1) / 255 > .35; pick = g[ix].any(1) & soft[a['m'][ix[:, 0]]] & ~fur; a, ix, F_ = halve(a, ix, pick, L); fur = fur[F_]
        assert fur[:fur.sum()].all(); J.update(v=z_(a.tobytes()), i=z_(ix.astype('<u2' if len(a) < 65536 else '<u4').tobytes()), verts=len(a), tris=len(ix), fur=int(fur.sum() * 3)); [J.pop(k, 0) for k in ('i1', 'i2', 'fur1', 'fur2')]; json.dump(J, open(f, 'w')); print(n, 'triangles', was, '->', len(ix), 'corners', len(a))
