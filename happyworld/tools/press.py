"""The last small faults. The ribs of the corduroy ran in waves down both sleeves of the jacket, because the flat pattern had been read off crumpled cloth: the pattern is ironed, the creases stay. The old man's glasses stopped
dead in the felt of his ears: the arms now go over the ears and down behind them. The teal friend was dyed paler than in the photograph.
usage: python tools/press.py game/3d      once, after supple.py and before hulls.mjs"""
import sys, json
D_ = sys.argv[1]; sys.argv = ['x', D_]
from heads import *
import scipy.sparse as sp
from scipy.sparse.linalg import splu
from scipy.sparse.csgraph import connected_components
def iron(a, ix, on, press):
    """the pattern on the pieces of cloth `on`, without its small waves"""
    P, r = a['p'] / 32767. * 4, a['r'].astype(float); u, at, w = np.unique(np.concatenate([a['p'], a['r'][:, :2]], 1), axis=0, return_index=True, return_inverse=True); w = w.ravel(); T = w[ix[on[ix].all(1)]]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; X, n = P[at], len(u)
    G = sp.coo_matrix((np.ones(T.size), (T.ravel(), np.roll(T, 1, 1).ravel())), (n, n)); lab = connected_components(G, False)[1]; arm = (np.isin(a['b'], (4, 5, 7, 8, 13, 14, 15, 16)) * a['w'].astype(float)).sum(1) / 255; big = 0
    for k in np.unique(lab[T[:, 0]]):
        q = on & (lab[w] == k)
        if q.sum() < 2000 or arm[q].mean() < .5: continue
        # a sleeve is a tube: where a corner lies round the arm and along it says where on the flat pattern it belongs, up to a slow, even drift
        # crumples may stand up from the cloth but not push it sideways: that bent every rib they met
        tt = ix[(on & q)[ix].all(1)]; U, J_ = np.unique(a['p'][tt.ravel()], axis=0, return_inverse=True); tt = J_.ravel().reshape(-1, 3); X = U / 32767. * 4; m = len(U); L, A = sp.csr_matrix((m, m)), np.zeros(m)
        for j in range(3):
            i0, i1, i2 = tt[:, j], tt[:, (j + 1) % 3], tt[:, (j + 2) % 3]; e, g_ = X[i1] - X[i0], X[i2] - X[i0]; ar = np.maximum(np.linalg.norm(np.cross(e, g_), axis=1), 1e-6); c = np.clip((e * g_).sum(1) / ar, .02, 8) / 2; L = L + sp.csr_matrix((np.concatenate([c, c, -c, -c]), (np.concatenate([i1, i2, i1, i2]), np.concatenate([i1, i2, i2, i1]))), (m, m)); np.add.at(A, i0, ar / 6)
        A = np.maximum(A, A.max() * 1e-3); ed = np.sort(np.concatenate([tt[:, [0, 1]], tt[:, [1, 2]], tt[:, [2, 0]]]), 1); eu, ec = np.unique(ed, axis=0, return_counts=True); rim = np.zeros(m, bool); rim[eu[ec == 1].ravel()] = True; hold = A * np.where(rim, 1e4, 1)
        S = splu((sp.diags(hold) + (press / 6.283) ** 4 * L @ sp.diags(1 / A) @ L).tocsc()); Y = np.stack([S.solve(hold * X[:, d]) for d in range(3)], 1); N = np.zeros((m, 3)); [np.add.at(N, tt[:, j], np.cross(Y[tt[:, 1]] - Y[tt[:, 0]], Y[tt[:, 2]] - Y[tt[:, 0]])) for j in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        up = ((X - Y) * N).sum(1, keepdims=True); Z = Y + N * up * .65; at_ = {tuple(k): n for n, k in enumerate(U.tolist())}; mine = np.flatnonzero(q); who = np.array([at_.get(tuple(k), -1) for k in a['p'][mine].tolist()]); g = who >= 0; flat = P[mine].copy(); flat[g] = Y[who[g]]; a['p'][mine[g]] = np.clip(np.round(Z[who[g]] / 4 * 32767), -32767, 32767); print('   sideways', np.percentile(np.linalg.norm(X - Y - N * up, axis=1), [50, 95]).round(4), 'relief', np.percentile(np.abs(up), [50, 95]).round(4))
        # with the arm up, a corner that follows the elbow a little more than the next one bends a rib as well
        W_ = np.zeros((m, 32)); n_ = np.zeros(m); [np.add.at(W_, (who[g], np.minimum(a['b'][mine[g], k], 31)), a['w'][mine[g], k] / 255.) for k in range(4)]; np.add.at(n_, who[g], 1); W_ /= np.maximum(n_, 1)[:, None]; W_[:, 1] += W_[:, 0]; W_[:, 0] = 0; S2 = splu((sp.diags(hold) + (.9 / 6.283) ** 4 * L @ sp.diags(1 / A) @ L).tocsc()); used = np.flatnonzero(W_.sum(0) > 0); V_ = np.zeros_like(W_); V_[:, used] = np.stack([S2.solve(hold * W_[:, u]) for u in used], 1); V_ = np.maximum(V_, 0)
        b4 = np.argsort(-V_, 1)[:, :4]; z4 = np.take_along_axis(V_, b4, 1); z4 /= z4.sum(1, keepdims=True); q4 = np.floor(z4 * 255).astype(int); q4[:, 0] += 255 - q4.sum(1); a['b'][mine[g]] = np.where(q4 > 0, b4, b4[:, :1])[who[g]]; a['w'][mine[g]] = q4[who[g]]; print('   pull changed by', np.percentile(np.abs(V_ - W_).sum(1) / 2, [50, 95]).round(3), 'bones', used, 'left out', np.percentile(1 - np.take_along_axis(V_, b4, 1).sum(1) / V_.sum(1), [50, 99]).round(4))
        p = flat; m = p.mean(0); d = np.linalg.svd(p - m, full_matrices=False)[2][0]; d *= -np.sign(d[1]); t = (p - m) @ d; t = (t - t.min()) / np.ptp(t); B = np.vander(t, 4); c = B @ np.linalg.lstsq(B, p, rcond=None)[0]; o = p - c; x = np.cross(d, (0, 0, 1.)); x /= np.linalg.norm(x); y = np.cross(d, x); th = np.arctan2(o @ y, o @ x); old = r[q, :2]
        F = lambda th: np.stack([g * t ** n for n in range(4) for g in (np.ones(len(t)), th, np.cos(th), np.sin(th), np.cos(2 * th), np.sin(2 * th))], 1); best = None
        for cut0 in np.linspace(-np.pi, np.pi, 24, endpoint=False):      # where the seam under the arm is
            h = (th - cut0) % (2 * np.pi) + cut0; X_ = F(h); w_ = np.ones(len(t))
            for _ in range(8): K = np.linalg.lstsq(X_ * w_[:, None], old * w_[:, None], rcond=None)[0]; e = np.linalg.norm(X_ @ K - old, axis=1); w_ = 1 / np.sqrt(1 + (e / 1200) ** 2)
            if best is None or np.median(e) < best[0]: best = np.median(e), h, K
        h = best[1]
        for _ in range(6):      # beside the seam a corner may belong to the other side
            K = best[2]; G3 = np.stack([F(h + z) @ K for z in (-2 * np.pi, 0, 2 * np.pi)], 1); pick = np.linalg.norm(G3 - old[:, None], axis=2).argmin(1); h = h + (pick - 1) * 2 * np.pi; X_ = F(h); e = np.linalg.norm(X_ @ K - old, axis=1); w_ = 1 / np.sqrt(1 + (e / 1200) ** 2); best = (np.median(e), h, np.linalg.lstsq(X_ * w_[:, None], old * w_[:, None], rcond=None)[0])
        new = F(h) @ best[2]; e = np.linalg.norm(new - old, axis=1) / 32767 * 4; r[q, :2] = new; big += 1; print('   ironed', q.sum(), 'moved by', np.percentile(e, [50, 90, 99, 100]).round(3))
    assert big; a['r'][:, :2] = np.clip(np.round(r[:, :2]), -32767, 32767)
def edit(n, f):
    p = f'{D_}/{n}.json'; J = json.load(open(p)); assert not J.get('press'), 'done already'; J['press'] = 1; a, ix = load(J); f(J, a, ix, np.array([m['name'] for m in J['mats']])[a['m']]); J['v'] = z_(a.tobytes()); json.dump(J, open(p, 'w'), separators=(',', ':')); print('  ', n)
def temples(J, a, ix, mt):
    w = mt == 'wire'; P = a['p'] / 32767. * 4; x, y, z = P[w].T; s = np.sign(x); on = np.abs(x) > .6
    lift = np.interp(z, [-.25, -.16, -.10, -.04, .04, .16, .45], [0., .060, .070, .052, .034, .014, 0.]); back = np.interp(z, [-.25, -.14, -.05], [-.14, -.05, 0.]); out = np.interp(z, [-.25, -.12, .10, .35], [-.02, 0., .012, 0.])
    P[w] = np.stack([x + s * out * on, y + lift * on, z + back * on], 1); a['p'] = np.clip(np.round(P / 4 * 32767), -32767, 32767)
edit('bang', lambda J, a, ix, mt: (iron(a, ix, mt == 'cord', .45), [m.update(con=1.4, bump=.020) for m in J['mats'] if m['name'] == 'cord'])); edit('chuk', temples)

def dye(J, a, ix, mt):
    c = (a['c'] / 255.) ** 2.2; teal = (mt == 'fleece') & (c[:, 1] > c[:, 0] * 1.4) & (c[:, 2] > c[:, 0] * 1.25); lime = (mt == 'fleece') & (c[:, 1] > c[:, 2] * 1.5) & ~teal; print('   dyed', teal.sum(), lime.sum())
    c[teal] *= [.72, .78, .75]; c[lime] *= [.86, .88, .80]; a['c'] = np.round(np.clip(c, 0, 1) ** (1 / 2.2) * 255)
edit('nugu', dye)
