"""Brows of wool, not of clay. They were strips rolled so smooth and even that they looked modelled; in the photograph they are carded wool rubbed together by hand: lumpy, a little ragged along the edge, thinning out at
the ends, with pale and dark fibres lying across each other. The strip is made uneven, gets the same pile as the nose, and wool is laid on it, flat, mostly along it.
usage: python tools/felted.py game/3d [who ...]      once, after rub.py and before hulls.mjs"""
import sys, json, numpy as np
D_, WHO_ = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'yeong', 'nugu', 'oks', 'dani']
from carve import F, z_, ss, nm, un, pieces
from scipy.spatial import cKDTree
WOOL = dict(bang=330, band=400, nubi=300, yeong=300, nugu=400, oks=330, dani=400)      # fibres on one brow
def main(n):
    f = f'{D_}/{n}.json'; J = json.load(open(f)); assert not J.get('felted'), 'done already'; J['felted'] = 1; a = np.frombuffer(un(J['v']), F).copy(); ix = np.frombuffer(un(J['i']), '<u2' if J['verts'] < 65536 else '<u4').reshape(-1, 3).astype(int); P = a['p'] / 32767. * 4; N = nm(a['n'] / 127.); L = pieces(a['p'], ix); size = np.bincount(L); K = J['knots']; R = np.random.default_rng(311 + J['verts'] % 997)
    hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, K, 4); hc = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4); hb = np.frombuffer(un(J['hb']), 'u1').reshape(-1, 2); solid = J.get('solid') or 0; s = np.linspace(0, 1, K); avg = (np.array(J.get('root', [1, 1, 1])) + J.get('tip', [1, 1, 1])) / 2; new = [[], [], []]; off = np.zeros(len(hs), bool); root = hs[:, 0, :3] / 32767. * 4
    for l in np.flatnonzero(size == 434):
        q = np.flatnonzero(L == l); X = P[q].reshape(31, 14, 3); mid = X[:, :13].mean(1); off |= (np.arange(len(hs)) >= solid) & (hb[:, 1] >= 64) & (cKDTree(P[q]).query(root)[0] < .022)
        o = X - mid[:, None]; fat = np.linalg.norm(o, axis=2).max(1); T = nm(np.gradient(mid, axis=0)); M = nm(N[q][N[q][:, 2] > .3].mean(0)); W = nm(np.cross(M, T)); u = np.linspace(-1, 1, 31); t = np.cumsum(np.r_[0, np.linalg.norm(np.diff(mid, axis=0), axis=1)])
        wave = lambda k, a_: sum(np.sin(t * R.uniform(.7, 1.3) * k * (i + 1) + R.uniform(0, 6.3)) * a_ / (i + 1) for i in range(3)); an = np.arctan2((o * W[:, None]).sum(2), (o @ M)); lump = 1 + wave(38, .055)[:, None] + .11 * np.sin(an * 2 + (t * 60)[:, None] + R.uniform(0, 6.3)) + .09 * np.sin(an * 3 - (t * 95)[:, None] + R.uniform(0, 6.3)); lump *= (1 - .10 * ss(.55, 1, np.abs(u)))[:, None]      # rolled between two palms, once
        Y = mid[:, None] + o * lump[..., None] + W[:, None] * (wave(26, .0035))[:, None, None]; Y[:, 13] = Y[:, 0]; Y = Y.reshape(-1, 3); T_ = ix[np.isin(ix[:, 0], q)]; loc = np.searchsorted(q, T_); fn = np.cross(Y[loc[:, 1]] - Y[loc[:, 0]], Y[loc[:, 2]] - Y[loc[:, 0]]); nn = np.zeros_like(Y); [np.add.at(nn, loc[:, i], fn) for i in range(3)]; g = nn.reshape(31, 14, 3); g[:, 0] += g[:, 13]; g[:, 13] = g[:, 0]; nn = nm(nn)
        P[q] = Y; N[q] = nn; a['p'][q] = np.round(Y / 4 * 32767); a['r'][q] += np.round((Y - X.reshape(-1, 3)) / 4 * 32767).astype('<i2'); a['n'][q] = np.round(nn * 127); a['fur'][q] = int(.75 * 32767)
        C = (a['c'][q] / 255.) ** 2; fleck = 1 + .22 * np.sin(Y @ R.normal(0, 90, 3)) + .20 * np.sin(Y @ R.normal(0, 140, 3)); C = C * fleck[:, None] * 1.12 + .004; a['c'][q] = np.round(np.sqrt(np.clip(C, 0, 1)) * 255); base = np.median(C, 0)
        A = np.linalg.norm(fn, axis=1) * ss(-.35, .25, nn[loc].mean(1) @ M); A /= A.sum(); up = np.repeat(T, 14, 0)
        for _ in range(WOOL[n]):
            i = R.choice(len(loc), p=A); b = R.dirichlet([1, 1, 1]); x = b @ Y[loc[i]]; m = nm(b @ nn[loc[i]]); v = loc[i, 0]; e1 = up[v] - m * (up[v] @ m); e1 = nm(e1) * R.choice([-1, 1]); e2 = np.cross(m, e1); th = R.normal(0, .38) if R.random() < .82 else R.uniform(-2, 2); ln = R.uniform(.045, .110); bend = R.normal(0, 1.1)
            an_ = th + bend * (s - .5) + .5 * np.sin(s * R.uniform(3, 8) + R.uniform(0, 6)); step = np.cos(an_)[:, None] * e1 + np.sin(an_)[:, None] * e2; path = x + np.cumsum(step, 0) * ln / K; path -= (path[K // 2] - x) * .8
            near = cKDTree(Y).query(path); m_ = nn[near[1]]; d = ((path - Y[near[1]]) * m_).sum(1); lift = R.uniform(.0050, .0115) + R.uniform(0, .006) * np.abs(2 * s - 1) ** 3; path = path + m_ * (lift - d)[:, None] * np.clip(1 - (near[0] - .018) / .02, 0, 1)[:, None]      # it lies on the strip and lets go of it at the ends
            c = base * R.choice([.35, .55, .8, 1.2], p=[.25, .35, .28, .12]) * R.uniform(.85, 1.15) + .003; shade = np.clip(.62 + .38 * (m @ M), .3, 1); new[0].append(np.concatenate([path / 4 * 32767, np.full((K, 1), shade * 32767)], 1)); new[1].append([*(np.sqrt(np.clip(c / avg, 0, 1)) * 255), R.choice([2, 3, 4])]); new[2].append([2, 64])
    a['p'] = a['p']; J['v'] = z_(a.tobytes()); X = np.array(new[0]).astype(int); X[..., :3] = np.round(X[..., :3] / 4) * 4; X[..., 3] = np.round(X[..., 3] / 256) * 256
    J['hs'] = z_(np.concatenate([hs[~off], np.clip(X, -32767, 32767).astype('<i2')]).tobytes()); J['hc'] = z_(np.concatenate([hc[~off], np.clip(np.round(np.array(new[1])), 0, 255).astype('u1')]).tobytes()); J['hb'] = z_(np.concatenate([hb[~off], np.array(new[2]).astype('u1')]).tobytes()); J['strands'] = int((~off).sum()) + len(X)
    for k in ('hv',): J.pop(k, 0)
    json.dump(J, open(f, 'w'), separators=(',', ':')); print(n, 'brow fibres off', int(off.sum()), 'on', len(X), 'strands', J['strands'], 'solid', solid)
for n in WHO_: main(n)
