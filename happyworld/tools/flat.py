"""Lays the clothes flat again, front, back and sleeves, the way they were cut: from here on the weave lies in the cloth, runs down
the sleeves and goes round every fold, instead of being thrown on from in front.
usage: python tools/flat.py game/3d [who ...]     once, last of all the sewing"""
import sys, json
D, WHO = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'dani']; sys.argv = [sys.argv[0], D, 'none']
from live import *
import scipy.sparse as sp
from scipy.sparse.linalg import splu
from heads import load, z_
CLOTH = {'sweater', 'cardi', 'cord', 'denim', 'tee', 'polo', 'blouse', 'stripes', 'floral', 'plaid', 'trousers', 'melton', 'jumper', 'scrap', 'crepe'}
def lay(P, F, U, turns=80):
    """As stiff as cloth: every triangle keeps its shape and may only turn. P n x 3, F m x 3, U n x 2 is a first guess."""
    a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]; e = b - a; l = np.linalg.norm(e, axis=1) + 1e-12; x = e / l[:, None]; n = np.cross(e, c - a); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; y = np.cross(n, x); X = np.zeros((len(F), 3, 2)); X[:, 1, 0] = l; X[:, 2, 0] = ((c - a) * x).sum(1); X[:, 2, 1] = ((c - a) * y).sum(1)
    w = np.zeros((len(F), 3))
    for k in range(3): p, q = X[:, (k + 1) % 3] - X[:, k], X[:, (k + 2) % 3] - X[:, k]; w[:, k] = np.clip((p * q).sum(1) / np.maximum(np.abs(p[:, 0] * q[:, 1] - p[:, 1] * q[:, 0]), 1e-9), .02, 8.)   # the corner opposite each edge
    n_ = len(P); I = np.concatenate([F[:, (k + 1) % 3] for k in range(3)]); J = np.concatenate([F[:, (k + 2) % 3] for k in range(3)]); W = np.concatenate([w[:, k] for k in range(3)]); dX = np.concatenate([X[:, (k + 1) % 3] - X[:, (k + 2) % 3] for k in range(3)]); T = np.tile(np.arange(len(F)), 3)
    L = sp.coo_matrix((np.r_[W, W, -W, -W], (np.r_[I, J, I, J], np.r_[I, J, J, I])), shape=(n_, n_)).tocsc() + sp.identity(n_, format='csc') * 1e-7; S = splu(L); U = U.copy()
    for _ in range(turns):
        d = U[I] - U[J]; m = np.zeros((len(F), 2)); np.add.at(m, T, np.stack([W * (d[:, 0] * dX[:, 0] + d[:, 1] * dX[:, 1]), W * (d[:, 1] * dX[:, 0] - d[:, 0] * dX[:, 1])], 1)); m /= np.linalg.norm(m, axis=1, keepdims=True) + 1e-12; cs, sn = m[T, 0], m[T, 1]; r = np.stack([cs * dX[:, 0] - sn * dX[:, 1], sn * dX[:, 0] + cs * dX[:, 1]], 1) * W[:, None]; B = np.zeros((n_, 2)); np.add.at(B, I, r); np.add.at(B, J, -r); U = S.solve(B + U * 1e-7)
    # how far it had to stretch
    A = np.stack([U[F[:, 1]] - U[F[:, 0]], U[F[:, 2]] - U[F[:, 0]]], 2); G = np.stack([X[:, 1], X[:, 2]], 2); ok = np.abs(np.linalg.det(G)) > 1e-9; M = A[ok] @ np.linalg.inv(G[ok]); s = np.linalg.svd(M, compute_uv=False); return U, s, np.linalg.det(M), .5 * np.abs(np.linalg.det(G[ok]))
def parts(F, n):
    lab = np.arange(n)
    while True:
        m = lab[F].min(1); o = lab.copy(); [np.minimum.at(lab, F[:, k], m) for k in range(3)]; lab = lab[lab]
        if (o == lab).all(): return lab[F[:, 0]]
def flat(n):
    f = f'{D}/{n}.json'; J = json.load(open(f)); assert not J.get('flat'), 'cut out already'; a, ix = load(J); P = a['p'] / 32767. * 4; names = [m['name'] for m in J['mats']]; hd = np.isin(a['b'][:, 0], (2, 3, 10, 11)); mats = [k for k, m in enumerate(J['mats']) if m['name'] in CLOTH and not m.get('uv')]; u, weld = np.unique(a['p'], axis=0, return_inverse=True); weld = weld.ravel(); Q = u / 32767. * 4; arm = np.where((a['b'] >= 4) & (a['b'] <= 9) | (a['b'] >= 13) & (a['b'] <= 16), a['w'], 0).sum(1) / 255.; aw = np.zeros(len(Q)); np.maximum.at(aw, weld, arm)
    B = Torso(pose('open', 'open'), WIDE.get(n, 1.0), lite=True); r = a['r'] / 32767. * 4; st0 = a['st'] / 32767. * 8; new_r = np.c_[r[:, :2], st0]; add = []; made = {}; corner = ix.copy(); log_ = []; worst = []
    def sides(tt, name):
        rn = np.abs(a['n'][ix[tt]].mean(1) / 127.) * V(1, 1, 1.02); ax = rn.argmax(1)
        for k, (i_, j_) in enumerate(((2, 1), (2, 0), (0, 1))):
            w = ax == k
            if not w.any(): continue
            for col in range(3):
                v = ix[tt[w], col]; uv = np.stack([r[v, i_] * (1 if k == 2 else -1), -r[v, j_], st0[v]], 1)
                for p_, q_, z in zip(tt[w], v, uv): place(made, add, corner, new_r, a, p_, col, q_, (*name, 9 + k), z)
    for m in mats:
        t = np.flatnonzero((a['m'][ix] == m).all(1) & ~hd[ix[:, 0]]); g = weld[ix[t]]; good = (g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 0] != g[:, 2]); t, g = t[good], g[good]; comp = parts(g, len(Q))
        for c in np.unique(comp):
            q = comp == c; tt, gg = t[q], g[q]; vs = np.unique(gg); box = Q[vs].max(0) - Q[vs].min(0); e = np.sort(np.concatenate([gg[:, [0, 1]], gg[:, [1, 2]], gg[:, [2, 0]]]), 1); eu, cnt = np.unique(e, axis=0, return_counts=True); open_ = (cnt == 1).any()
            fn = np.cross(Q[gg[:, 1]] - Q[gg[:, 0]], Q[gg[:, 2]] - Q[gg[:, 0]]); ar = np.linalg.norm(fn, axis=1); fn = fn / (ar[:, None] + 1e-12); mid = Q[gg].mean(1)
            if len(vs) < 120 or not open_: chart = None
            else:
                # which panel: a sleeve, or the front or the back of the body
                sl = (B.t(mid) > B.a(mid)) & (np.abs(mid[:, 0]) > .40) if len(vs) > 1200 and box[0] > 2 else np.zeros(len(gg), bool); chart = np.where(sl, np.where(mid[:, 0] < 0, 1, 2), 0)
                if box[0] > .8 and box[1] > .5 and box[2] > .6: zc = .03; chart = np.where(chart > 0, chart, np.where(mid[:, 2] > zc, 3, 4))
            if chart is None:   # a small thing, or one with no edge to cut from: each side of it by itself, as before
                sides(tt, (m, c)); continue
            for h in np.unique(chart):
                w = np.flatnonzero(chart == h); sub = parts(gg[w], len(Q))
                for s_ in np.unique(sub):
                    w2 = w[sub == s_]; G = gg[w2]; M = Q[np.unique(G)]; ee = np.sort(np.concatenate([G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]), 1); eu = np.unique(ee, axis=0); chi = len(np.unique(G)) - len(eu) + len(G)
                    # what goes round something is slit on the side nobody sees
                    if h in (1, 2):
                        sd = -1 if h == 1 else 1; o = M.mean(0); d = np.linalg.svd(M - o, full_matrices=False)[2][0]; d = d * np.sign(d @ V(sd, -.4, 0)); back = V(-sd, -.5, -.6); back = norm(back - d * (back @ d)); y_ = np.cross(d, -back); rel = Q - o; th = np.arctan2(rel @ y_, rel @ -back); al = -(rel @ d)
                    else: o = V(0, 0, .03); th = np.arctan2(Q[:, 0], Q[:, 2] - .03); th = np.where(h == 4, np.arctan2(-Q[:, 0], -(Q[:, 2] - .03)), th); al = Q[:, 1]
                    T_ = th[G]; wrap = np.zeros_like(G)
                    if chi != 1 or h in (1, 2): sp_ = (T_.max(1) - T_.min(1)) > np.pi; wrap[sp_] = T_[sp_] < 0
                    key = G * 2 + wrap; ku, inv = np.unique(key, return_inverse=True); Fk = inv.reshape(-1, 3); v3 = Q[ku // 2]; rad = np.linalg.norm((v3 - o) - ((v3 - o) @ (d if h in (1, 2) else V(0, 1, 0)))[:, None] * (d if h in (1, 2) else V(0, 1, 0)), axis=1); U0 = np.stack([(th[ku // 2] + (ku % 2) * 2 * np.pi) * rad.mean(), al[ku // 2]], 1)
                    sa = ((U0[Fk[:, 1]] - U0[Fk[:, 0]])[:, 0] * (U0[Fk[:, 2]] - U0[Fk[:, 0]])[:, 1] - (U0[Fk[:, 1]] - U0[Fk[:, 0]])[:, 1] * (U0[Fk[:, 2]] - U0[Fk[:, 0]])[:, 0]).sum()
                    if sa < 0: U0[:, 0] *= -1
                    U, sv, det, area = lay(v3, Fk, U0); A_, B_ = U - U.mean(0), U0 - U0.mean(0); up = np.linalg.lstsq(np.c_[A_, np.ones(len(A_))], B_[:, 1], rcond=None)[0][:2]; an = np.arctan2(up[0], up[1]); R2 = np.array([[np.cos(an), -np.sin(an)], [np.sin(an), np.cos(an)]]); U = A_ @ R2.T
                    bad = float((area * (np.abs(sv - 1).max(1) > .25)).sum() / area.sum())
                    if bad > .30: sides(tt[w2], (m, c, int(h), int(s_))); continue
                    if len(G) > 150: worst.append((names[m], int(h), len(G), int(chi), round(float((area * (np.abs(sv - 1).max(1) > .25)).sum() / area.sum()), 3), round(float((area * (det < 0)).sum() / area.sum()), 4), U.min(0).round(2).tolist(), U.max(0).round(2).tolist()))
                    # stripes are knitted in: they follow the rows
                    per = dict(sweater=.40, stripes=.27).get(names[m]); st = np.c_[U[:, 0], -U[:, 1], np.zeros(len(U))]
                    if per and h: old = np.zeros(len(ku)); old[Fk.ravel()] = st0[ix[tt[w2]]].ravel(); st[:, 2] = U[:, 1] / per + np.median(old - U[:, 1] / per)
                    else: st = np.c_[st[:, :2], np.full(len(U), np.nan)]
                    for col in range(3):
                        for p_, k_ in zip(w2, Fk[:, col]): place(made, add, corner, new_r, a, tt[p_], col, ix[tt[p_], col], (m, c, int(h), int(s_), int(ku[k_] % 2)), st[k_] if per and h else V(*st[k_][:2], st0[ix[tt[p_], col]]))
        J['mats'][m]['uv'] = 1
        if names[m] == 'sweater':   # the ridge where a sleeve is knitted on has the stripes of the body beside it
            big = np.flatnonzero((np.bincount(comp, minlength=len(Q)) > 1500)[comp]); cv = {}; [cv.setdefault(int(v), new_r[v, 2]) for v in np.unique(ix[t[big]]) if (int(v), 'own') in made]; bv = np.array(list(cv)); bs = np.array(list(cv.values())); from scipy.spatial import cKDTree; body = np.ones(len(bv), bool); T = cKDTree(P[bv[body]]); sizes = {c: len(np.unique(ix[t[comp == c]])) for c in np.unique(comp)}
            for c in sizes:
                if 380 < sizes[c] < 440 and aw[weld[np.unique(ix[t[comp == c]])]].mean() > .1 and P[ix[t[comp == c]].ravel()][:, 1].max() > 2.2:
                    for v in np.unique(corner[t[comp == c]]):
                        z = bs[body][T.query(P[v] if v < len(a) else P[add[v - len(a)][0]])[1]]
                        if v < len(a): new_r[v, 2] = z
                        else: o = add[v - len(a)]; add[v - len(a)] = (o[0], V(o[1][0], o[1][1], z))
    q16_ = lambda x, k: np.clip(np.round(x / k * 32767), -32767, 32767); a['r'][:, :2] = q16_(new_r[:, :2], 4); a['st'] = q16_(new_r[:, 2], 8); sel = np.array([k[0] for k in made], int)
    if add: b = a[np.array([v for v, _ in add])].copy(); z = np.array([z for _, z in add]); b['r'][:, :2] = q16_(z[:, :2], 4); b['st'] = q16_(z[:, 2], 8); a2 = np.concatenate([a, b])
    else: a2 = a
    J.update(verts=len(a2), v=z_(a2.tobytes()), i=z_(corner.astype('<u2' if len(a2) < 65536 else '<u4').tobytes()), flat=True); json.dump(J, open(f, 'w')); print(n, 'verts', len(a), '->', len(a2)); [print('  ', *w) for w in worst]
def place(made, add, corner, new_r, a, tri, col, v, chart, z):
    """A corner of the cloth: the first panel that uses it keeps it, every other one gets its own copy."""
    k = (int(v), chart); j = made.get(k)
    if j is None:
        if (int(v), 'own') not in made: made[(int(v), 'own')] = v; new_r[v] = z; j = int(v)
        else: j = len(a) + len(add); add.append((int(v), z))
        made[k] = j
    corner[tri, col] = j
if __name__ == '__main__':
    for n in WHO: flat(n)
