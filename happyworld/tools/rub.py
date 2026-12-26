"""Years of hands. The fleece was as new everywhere; on a puppet that works for a living the nose, the chin, the fuller cheek, the rims of the ears and the ends of the fingers are rubbed flat and pale, there is a little grime
beside the mouth and round the nose, and the wool has rolled itself into pills where it is handled most. The brows are thick felt and shed as well.
usage: python tools/rub.py game/3d [who ...]      once, after seat.py and before hulls.mjs"""
import sys, json, numpy as np
D_, WHO_ = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'oks', 'dani']
from carve import F, z_, ss, nm, un, pieces
OLD = dict(bang=1.0, band=.95, nubi=.9, chuk=1.25, yeong=.8, nugu=1.0, oks=1.0, dani=1.2)      # how long he has been at it
for n in WHO_:
    f = f'{D_}/{n}.json'; J = json.load(open(f)); assert not J.get('rub'), 'done already'; J['rub'] = 1; a = np.frombuffer(un(J['v']), F).copy(); ix = np.frombuffer(un(J['i']), '<u2' if J['verts'] < 65536 else '<u4').reshape(-1, 3).astype(int); g = OLD[n]
    P = a['p'] / 32767. * 4; N = nm(a['n'] / 127.); mt = np.array([m['name'] for m in J['mats']])[a['m']]; b0 = a['b'][:, 0]; hd = (b0 == 2) | (b0 == 3); L = pieces(a['p'], ix); ids = np.unique(L[hd]); main = max(ids, key=lambda l: ((L == l) & (mt == 'fleece') & hd).sum()); st = a['st'] / 32767. * 8; R = np.random.default_rng(len(n) * 77 + J['verts'] % 1000); w, h, d = J['size']; w *= J['jowl'] ** .5; own = mt == 'fleece'
    k = nm(R.normal(size=(7, 3))) * R.uniform(3, 11, (7, 1)); ph = R.uniform(0, 6.3, 7); blot = np.clip(.5 + sum(np.sin(P @ k[i] + ph[i]) for i in range(7)) / 5.2, 0, 1)      # never an even patch
    flat, pale, soil = np.zeros(len(a)), np.zeros(len(a)), np.zeros(len(a)); q = (L == main) & (st < .3); X = P[q]; s = R.choice([-1, 1]); blob = lambda c, r: np.exp(-(((X - c) / r) ** 2).sum(1)); B = blot[q]
    chin = blob([.05 * s, -.74 * h, .45 * d], [.34, .16, .5]); ch1 = blob([.66 * w * s, -.22 * h, .62 * d], [.17, .20, .40]); ch2 = blob([-.68 * w * s, -.10 * h, .55 * d], [.12, .13, .36]); top = blob([-.3 * s * w, .62 * h, .55 * d], [.24, .12, .4]); jaw = blob([.2 * s, -.98 * h, .1], [.6, .16, .6])
    m = np.clip(chin * .9 + ch1 * .85 + ch2 * .55 + top * .4 + jaw * .5, 0, 1) * (.25 + 1.0 * B); flat[q] = m; pale[q] = m * .8; nk = J['nook']; soil[q] = (blob([nk[0] * 1.08, nk[1], nk[2] + .1], [.12, .10, .3]) * .7 + blob([-nk[0] * 1.08, nk[1], nk[2] + .1], [.12, .10, .3]) * .6 + blob([0, -.06 * h, d], [.22, .24, .4]) * .35 + ch1 * .35 + jaw * .4) * (.3 + B)
    for l in ids:
        if l == main: continue
        q = L == l; X = P[q]; c = X.mean(0); cnt = q.sum()
        if not own[q].all(): continue
        if abs(c[0]) < .07 and X[:, 2].max() > .84 and 350 < cnt < 1200: t = ss(np.percentile(X[:, 2], 55), X[:, 2].max(), X[:, 2]) * (.45 + .8 * blot[q]); flat[q] = t; pale[q] = t * .9; soil[q] = t * .25      # the end of the nose
        elif 300 < cnt < 520 and abs(c[0]) > .58 and c[1] < .3: x = np.abs(X[:, 0]); t = ss(np.percentile(x, 60), x.max(), x) * (.3 + blot[q]); flat[q] = t; pale[q] = t * .8; soil[q] = t * .3      # the rim of an ear
    for l in np.unique(L[~hd & own]):
        q = L == l
        if q.sum() != 2128: continue
        X = P[q]; y = X[:, 1]; t = ss(np.percentile(y, 34), y.min(), y) * (.35 + .9 * blot[q]); flat[q] = t * .9; pale[q] = t * .6; soil[q] = t * .55 + .3 * ss(.62, .9, blot[q]) * (1 - t)      # the ends of the fingers
    if n == 'oks':      # the hook goes through the lobe
        for s in (-1, 1):
            y = np.isin(L, [l for l in ids if l != main and np.isin((L == l).sum(), (140, 63, 88, 105)) and P[L == l][:, 0].mean() * s > .6 and P[L == l][:, 1].max() < -.12]); e = [l for l in ids if 300 < (L == l).sum() < 520 and P[L == l][:, 0].mean() * s > .5][0]; E = P[L == e]; X = P[y]; x0 = X[:, 0].mean(); b_ = E[np.abs(E[:, 0] - x0) < .03][:, 1].min(); mv = np.array([0, b_ + .034 - X[:, 1].max(), 0]); P[y] += mv; a['p'][y] = np.round(P[y] / 4 * 32767); a['r'][y] = a['p'][y]; print('  earring moved', s, int(y.sum()), mv.round(3))
    flat, pale, soil = (np.clip(v * g, 0, 1) for v in (flat, pale, soil)); C = (a['c'] / 255.) ** 2; Y = (C @ [.3, .59, .11])[:, None]; C2 = C + (Y * [1.02, 1.0, .97] + .015 - C) * (.17 * pale)[:, None]; C2 *= 1 + .16 * pale[:, None]; C2 *= 1 - soil[:, None] * [.13, .17, .22]; q = own & (flat + soil > 0); a['c'][q] = np.round(np.sqrt(np.clip(C2[q], 0, 1)) * 255); fur = a['fur'].astype(float); q = own & (flat > 0) & (fur > 0); fur[q] *= 1 - .62 * flat[q]; a['fur'] = np.round(fur); J['v'] = z_(a.tobytes())
    K = J['knots']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, K, 4); hc = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4); hb = np.frombuffer(un(J['hb']), 'u1').reshape(-1, 2); new = [[], [], []]; avg = (np.array(J.get('root', [1, 1, 1])) + J.get('tip', [1, 1, 1])) / 2; s_ = np.linspace(0, 1, K); tie = ((a['b'] == 3) * a['w']).sum(1) / 255.
    tri = ix[(L[ix[:, 0]] == main) & (st[ix].max(1) < .02)]; tri = tri[P[tri[:, 0]][:, 2] > -.2]; area = lambda T: np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1)
    def spot(T, p): t = T[R.choice(len(T), p=p / p.sum())]; u = R.dirichlet([1, 1, 1]); return u @ P[t], nm(u @ N[t]), t[0]
    def put(X, v, ao, tone=1.): c = (a['c'][v] / 255.) ** 2; mx = c.max() + 1e-4; C = np.sqrt(np.clip(tone * mx * (c / mx) ** 1.12 / avg + .012, 0, 1)) * 255; new[0].append(np.concatenate([X / 4 * 32767, np.full((K, 1), ao * 32767)], 1)); new[1].append([*C, 2]); new[2].append([2, 64 if tie[v] < .004 else 128 + round(127 * tie[v])])      # wool on the chin goes with the chin
    p = area(tri) * (flat[tri].mean(1) ** 1.5 + .02); pills = 0
    for _ in range(int(26 * g)):      # a pill: wool rolled up on itself, hanging on by a thread
        x, m, v = spot(tri, p); r = R.uniform(.0034, .0066)
        if min(np.linalg.norm(x - e[:3]) for e in J['eyep']) < J['eyep'][0][3] * 1.5: continue
        pills += 1; e1 = nm(np.cross(m, [.3, 1, .2])); e2 = np.cross(m, e1)
        for j in range(10): t = s_ * R.uniform(7, 13) + R.uniform(0, 6); z = R.uniform(-.8, .8) + s_ * R.uniform(-.7, .7); rr = np.sqrt(np.clip(1 - np.clip(z, -.97, .97) ** 2, .05, 1)); ax = nm(R.normal(size=3)); u = nm(np.cross(ax, [.1, .3, 1])); w2 = np.cross(ax, u); put(x + m * (r * .7 + .006) + r * (np.cos(t)[:, None] * rr[:, None] * u + np.sin(t)[:, None] * rr[:, None] * w2 + z[:, None] * ax) * R.uniform(.7, 1.1), v, .80, 1.02)
    hairs = 0
    for l in ids:
        q = np.flatnonzero(L == l)
        if len(q) != 434: continue
        T = ix[np.isin(ix[:, 0], q)]; A = area(T) * np.clip(1.02 - np.abs(N[T].mean(1) @ nm(N[q][N[q][:, 2] > .3].mean(0))), 0, 1) ** 1.5; 
        for _ in range(120): x, m, v = spot(T, A); e1 = nm(np.cross(m, nm(R.normal(size=3))) + m * R.uniform(.0, .55)); e2 = np.cross(m, e1); ln = R.uniform(.008, .020); tall = R.uniform(.002, .007); th = np.cumsum(R.uniform(-3, 3) * s_ + .6 * np.sin(s_ * R.uniform(4, 9) + R.uniform(0, 6))) / K; X = x + np.cumsum(np.cos(th)[:, None] * e1 + np.sin(th)[:, None] * e2, 0) * ln / K + m * (.003 + tall * np.sin(np.pi * s_ * R.uniform(.5, 1.4)))[:, None]; put(X, v, .75, R.uniform(.42, .80)); hairs += 1
    all_ = np.concatenate([hs, np.clip(np.round(np.array(new[0])), -32767, 32767).astype('<i2')]).astype(int); all_[..., :3] = np.round(all_[..., :3] / 4) * 4; all_[..., 3] = np.round(all_[..., 3] / 256) * 256      # a two-thousandth of a head is as fine as anybody can see, and it packs far smaller
    J['hs'] = z_(np.clip(all_, -32767, 32767).astype('<i2').tobytes()); J['hc'] = z_(np.concatenate([hc, np.clip(np.round(np.array(new[1])), 0, 255).astype('u1')]).tobytes()); J['hb'] = z_(np.concatenate([hb, np.array(new[2]).astype('u1')]).tobytes()); J['strands'] += len(new[0])
    json.dump(J, open(f, 'w'), separators=(',', ':')); print(n, 'rubbed', int((flat > .3).sum()), 'soiled', int((soil > .3).sum()), 'pills', pills, 'brow hairs', hairs, 'strands', J['strands'])
