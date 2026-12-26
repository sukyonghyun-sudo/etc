"""Eyes that are set into the fleece. They lay on the face like two balls on a table. Here each is pushed in, the cloth swells up round it where the stitches pull it tight, and short wool leans over the rim.
Betty's and Max's glasses rest on the nose instead of going through it.
usage: python tools/seat.py game/3d [who ...]      once, after carve.py and before hulls.mjs"""
import sys, json, numpy as np
D_, WHO_ = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'oks', 'dani']
from carve import F, z_, ss, nm, un, pieces
from scipy.spatial import cKDTree
IN = {'chuk': .010, 'oks': .014}; UP = {'chuk': .010, 'oks': .020, 'yeong': .024, 'nubi': .024}
for n in WHO_:
    f = f'{D_}/{n}.json'; J = json.load(open(f)); assert not J.get('seat'), 'done already'; J['seat'] = 1; a = np.frombuffer(un(J['v']), F).copy(); ix = np.frombuffer(un(J['i']), '<u2' if J['verts'] < 65536 else '<u4').reshape(-1, 3).astype(int)
    P = a['p'] / 32767. * 4; N = nm(a['n'] / 127.); mt = np.array([m['name'] for m in J['mats']])[a['m']]; hd = (a['b'][:, 0] == 2) | (a['b'][:, 0] == 3); L = pieces(a['p'], ix); L[~hd] = -1; ids = np.unique(L[hd]); main = max(ids, key=lambda l: ((L == l) & (mt == 'fleece')).sum()); face = np.flatnonzero((L == main) & (a['st'] / 32767. * 8 < .02)); R = np.random.default_rng(len(n) * 101 + J['verts'])
    K = J['knots']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, K, 4); hc = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4); hb = np.frombuffer(un(J['hb']), 'u1').reshape(-1, 2); new = [[], [], []]; H = hs[..., :3] / 32767. * 4; avg = (np.array(J.get('root', [1, 1, 1])) + J.get('tip', [1, 1, 1])) / 2
    ext = {l: (P[L == l].min(0), P[L == l].max(0)) for l in ids}; say = ''
    for i, (x, y, z, r) in enumerate(J['eyep']):
        c = np.array([x, y, z]); ax = nm(np.array(J['axis'][i])); d = P[face] - c; h = d @ ax; rho = np.linalg.norm(d - h[:, None] * ax, axis=1) / r; near = (h > -.6 * r) & (h < 1.2 * r)
        at = np.arctan2((d - h[:, None] * ax)[:, 1], (d - h[:, None] * ax)[:, 0]); lump = 1 + .16 * np.sin(3 * at + i * 2 + x * 9) + .10 * np.sin(5 * at + 1.3 * i)      # not quite even: a thread every so often
        was = P.copy(); up = UP.get(n, .026) * ss(.96, 1.10, rho) * (1 - ss(1.14, 1.72, rho)) * lump * near; q = face[up > 0]; P[q] += N[q] * up[up > 0][:, None]
        g = np.zeros(len(face)); e = .02; g = (UP.get(n, .026) * (ss(.96, 1.10, rho + e) * (1 - ss(1.14, 1.72, rho + e)) - ss(.96, 1.10, rho - e) * (1 - ss(1.14, 1.72, rho - e))) / (2 * e * r)) * near; out = nm(d - h[:, None] * ax); N[face] = nm(N[face] - out * g[:, None])
        d0 = np.zeros((len(face), 3)); d0[up > 0] = (P[q] - was[q]); T0 = cKDTree(was[face]); under = lambda X: d0[T0.query(X, 5)[1]].mean(-2)      # what is sewn on beside the eye goes up with the cloth under it
        k = [l for l in ids if l != main and (L == l).sum() != 434 and np.linalg.norm((ext[l][0] + ext[l][1]) / 2 - c) < r * 1.9 and (ext[l][1] - ext[l][0]).max() < r * 2.9 and abs(P[L == l][:, 0]).min() > .015 and mt[L == l][0] not in ('wire', 'pearl') and not (n == 'oks' and ext[l][0][2] > .69)]
        for l in ids:
            if l == main or l in k or (P[L == l][:, 2].max() > .85) or mt[L == l][0] in ('wire', 'pearl', 'mouth') or n == 'oks' and ext[l][1][2] > .70: continue
            q = np.flatnonzero(L == l); v = under(was[q]); 
            if (q.size == 434): v = v + nm(np.array([np.sign(x) * .25, .35, 1.])) * (.007 if abs(P[q].mean(0) - c)[0] < .2 else 0)
            P[q] += v
        H += under(H) * ((hb[:, 0] == 2) & (hb[:, 1] > 31) & (np.linalg.norm(H[:, 0] - c, axis=1) < r * 2.4))[:, None, None]
        lash = [l for l in k if (L == l).sum() == 72 or (np.linalg.norm((P[L == l] - c) - ((P[L == l] - c) @ ax)[:, None] * ax, axis=1).max() / r > 1.20 and mt[L == l][0] == 'fleece' and a['c'][L == l].mean() < 70)]; q = np.isin(L, lash); P[q] += ax * (UP.get(n, .026) + IN.get(n, .020) + .004); say += f' lash {q.sum()}'
        q = np.isin(L, k); P[q] -= ax * IN.get(n, .020); J['eyep'][i][:3] = [round(float(v), 4) for v in c - ax * IN.get(n, .020)]; say += f' eye {q.sum()}'
        # the wool that leans over the rim
        T = cKDTree(P[face]); lid = n in ('chuk',); m = 60 if lid else 230; t = R.uniform(0, 6.283, m); u = nm(np.cross([0, 1, 0], ax)); w_ = np.cross(ax, u); ro = r * (1.035 + .13 * R.random(m) ** 1.5); p0 = c + (np.cos(t)[:, None] * u + np.sin(t)[:, None] * w_) * ro[:, None]
        for j in range(m):
            _, b = T.query(p0[j] + ax * .05, 4); b = face[b]; nn = nm(N[b].mean(0)); p = P[b].mean(0); p = p0[j] - nn * ((p0[j] - P[b[0]]) @ nn); rad = nm((p0[j] - c) - ((p0[j] - c) @ ax) * ax); tan = np.cross(ax, rad) * R.choice([-1, 1]); lean = R.uniform(-.75, .10) if R.random() < .6 else R.uniform(-.2, .6); dr = nm(tan * R.uniform(.5, 1) + rad * lean); ln = R.uniform(.030, .075); s = np.linspace(0, 1, K); cu = R.uniform(-2.2, 2.2); hgt = R.uniform(.010, .021)
            ang = np.cumsum(cu * s + .5 * np.sin(s * R.uniform(4, 9) + R.uniform(0, 6))) / K; e2 = nm(np.cross(nn, dr)); step = (np.cos(ang)[:, None] * dr + np.sin(ang)[:, None] * e2) * ln / K; X = p + np.cumsum(step, 0) - step[0] + nn * (.004 + hgt * np.sin(np.minimum(s * R.uniform(1.6, 3.0), 3.0)))[:, None]
            v = X - c; hh = v @ ax; rr = np.linalg.norm(v - hh[:, None] * ax, axis=1); 
            if rr.min() < r * .925: continue
            col = (a['c'][b[0]] / 255.) ** 2; mx = col.max() + 1e-4; C = np.sqrt(np.clip(1.0 * mx * (col / mx) ** 1.12 / avg + .012, 0, 1)) * 255
            new[0].append(np.concatenate([X / 4 * 32767, np.full((K, 1), max(a['ao'][b[0]] / 255., .45) * 32767)], 1)); new[1].append([*C, 2]); new[2].append([2, 64])
    # the frame of the glasses must not cut into the nose
    gl = [l for l in ids if l != main and (n == 'oks' and ext[l][1][2] > .70 and ext[l][0][2] > .66 and abs((ext[l][0] + ext[l][1])[0] / 2) < .56 and (ext[l][0] + ext[l][1])[1] / 2 > -.05 and not (abs((ext[l][0] + ext[l][1])[0] / 2) < .06 and (ext[l][1] - ext[l][0])[1] > .2) or mt[L == l][0] == 'wire' or n == 'oks' and (ext[l][1] - ext[l][0])[2] > .8)]
    if n == 'oks' and gl:
        q = np.isin(L, gl); t = ss(.10, .70, P[q][:, 2]); P[q] += np.stack([0 * t, .030 * t, .045 * t], 1); say += f' glasses {q.sum()}'
    a['p'] = np.clip(np.round(P / 4 * 32767), -32767, 32767); a['n'] = np.round(N * 127); J['v'] = z_(a.tobytes()); k = len(new[0]); hs = hs.copy(); hs[..., :3] = np.clip(np.round(H / 4 * 32767), -32767, 32767); J['hs'] = z_(np.concatenate([hs, np.clip(np.round(np.array(new[0])), -32767, 32767).astype('<i2')]).tobytes()); J['hc'] = z_(np.concatenate([hc, np.clip(np.round(np.array(new[1])), 0, 255).astype('u1')]).tobytes()); J['hb'] = z_(np.concatenate([hb, np.array(new[2]).astype('u1')]).tobytes()); J['strands'] += k; J.pop('hv', None)
    json.dump(J, open(f, 'w'), separators=(',', ':')); print(n, k, 'fibres', say)
