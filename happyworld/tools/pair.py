"""Two eyes that belong to one face.  The cloth was pressed in round each eye on its own: on one side it stood higher and hid more of the lid, lay in deeper shade, and its loose fibres made a grey patch, and with the lamp on the other side that eye looked bruised.
Round both eyes the cloth now has one shape, one shade and one nap (the mean of the two, mirrored), it faces the room and not the side, so that both take the light alike,, and only a few of the fibres are left.
usage: python tools/pair.py game/3d [who ...]      once, after nape.py, before hulls.mjs"""
import sys, json, numpy as np
from scipy.spatial import cKDTree
D_, WHO_ = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'oks', 'dani']
sys.argv = ['x', 'x', 'none']
from carve import z_, un, pieces
F = [('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]; norm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); R_ = np.random.default_rng(7)
for n in WHO_:
    f = f'{D_}/{n}.json'; J = json.load(open(f)); assert not J.get('pair'), 'done already'; J['pair'] = 1; a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); ix = np.frombuffer(un(J['i']), '<u2' if len(a) < 65536 else '<u4').reshape(-1, 3); L = pieces(a, ix); P = a['p'] / 32767. * 4; N = norm(a['n'].astype(float))
    fl = (a['m'] == 0) & np.isin(a['b'][:, 0], (2, 3)); face = fl & (L == np.bincount(L[fl]).argmax()) & (a['st'] < 200); E = np.array(J['eyep']); S = np.array([-1., 1.]); q, X, V = [], [], []
    for i in (0, 1):
        d = (P - E[i, :3]) / E[i, 3]; k = np.flatnonzero(face & (np.hypot(d[:, 0], d[:, 1]) < 2.8) & (P[:, 2] > .1) & (N[:, 2] > .05) & (P[:, 0] * S[i] > -.02)); q.append(k); X.append(np.c_[d[k, 0] * S[i], d[k, 1]]); V.append(np.c_[d[k, 2], N[k] * [S[i], 1, 1], a['ao'][k], a['fur'][k]])
    T = [cKDTree(x) for x in X]
    def at(i, x, w=.10): ds, k = T[i].query(x, 14); g = np.exp(-(ds / w) ** 2) + 1e-6 / (ds + .01); return (V[i][k] * g[..., None]).sum(1) / g.sum(1)[:, None]
    say = n; new = []
    for i in (0, 1):
        r = np.hypot(*X[i].T); g = ss(2.6, 1.6, r); own, two = at(i, X[i]), at(1 - i, X[i]); far = T[1 - i].query(X[i])[0]; g = g * ss(.30, .12, far); m = (own + two) / 2; dz = (m[:, 0] - own[:, 0]) * g; to = norm(m[:, 1:4]); to[:, 0] *= 1 - .72 * ss(2.3, 1.45, r); nn = norm(V[i][:, 1:4] * (1 - g[:, None]) + norm(to) * g[:, None])
        ring = ss(.95, 1.5, r); lit = np.maximum((own[:, 4] + two[:, 4]) / 2, 135 + 65 * ring); ao = V[i][:, 4] * (1 - g) + lit * g; fur = V[i][:, 5] * (1 - g) + m[:, 5] * g; new.append((q[i], dz * E[i, 3], nn * [S[i], 1, 1], ao, fur)); say += f' {"LR"[i]} z{np.abs(dz).max():.2f} ao {V[i][r < 1.6, 4].mean():.0f}>{ao[r < 1.6].mean():.0f}'
    for k, dz, nn, ao, fur in new: a['p'][k, 2] = np.round((P[k, 2] + dz) / 4 * 32767); a['n'][k] = np.round(nn * 127); a['ao'][k] = np.clip(np.round(ao), 0, 255); a['fur'][k] = np.clip(np.round(fur), 0, 32767)
    c = J['strands']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(c, -1, 4); hc = np.frombuffer(un(J['hc']), 'u1').reshape(c, -1); hb = np.frombuffer(un(J['hb']), 'u1').reshape(c, -1); root = hs[:, 0, :3] / 32767 * 4; dd = np.stack([np.linalg.norm(root - e[:3], axis=1) / e[3] for e in E]); loose = hb[:, 1] >= 64
    seat = loose & (dd.min(0) < 1.06); tone = np.median(hc[seat, :3], 0); hit = loose & (dd.min(0) < 1.9) & (np.abs(hc[:, :3] - tone).max(1) < 16); keep = ~hit | (R_.random(c) < .16); say += f' fibres {hit.sum()}>{(hit & keep).sum()}'
    J['hs'], J['hc'], J['hb'] = z_(hs[keep].tobytes()), z_(hc[keep].tobytes()), z_(hb[keep].tobytes()); J['strands'] = int(keep.sum())
    if 'hv' in J: J['hv'] = z_(np.frombuffer(un(J['hv']), 'u1').reshape(c, -1)[keep].tobytes())
    J['v'] = z_(a.tobytes()); json.dump(J, open(f, 'w'), separators=(',', ':')); print(say, 'long', J.get('long'), 'first cut', int(np.flatnonzero(~keep).min()) if (~keep).any() else '-')
