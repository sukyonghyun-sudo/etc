"""Once more beside the photograph: the wool of the wigs is paler and softer than ours was, Amy's fringe falls over her forehead in single ends instead of ending in a band, her jersey has more stripes and closer ones, her dungarees are washed out, Sam's shirt is plain smooth cotton, Josh's buttons are pewter.
usage: python tools/again.py game/3d [who ...]      once, before browline.py"""
import sys, json
D_, WHO_ = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'yeong', 'nugu']; sys.argv = ['x', D_]
from heads import *
PALE = dict(bang=(1.55, 1.62, 1.60), band=(3.0, 2.25, 1.85), nubi=(2.48, 1.50, 1.55), yeong=(1.14, 1.22, 1.20), nugu=(1.25, 1.35, 1.15))
def stripes():
    cream = (.585, .462, .352); ink = [(.4032, .0899, .0385), (.0324, .099, .1122), (.43, .165, .130), (.3848, .1836, .028), (.085, .110, .095)]; o = []
    for i, c in enumerate(ink): o += [[round(i * .2, 4), *cream], [round(i * .2 + .108, 4), *c]]
    return o
for n in WHO_:
    f = f'{D_}/{n}.json'; J = json.load(open(f)); assert not J.get('again'), 'done already'; J['again'] = 1; H, C_, R, g_ = cutting(n); K = J['knots']; M = {m['name']: m for m in J['mats']}
    hs = np.frombuffer(unz(J['hs']), '<i2').reshape(-1, K, 4).copy(); hc = np.frombuffer(unz(J['hc']), 'u1').reshape(-1, 4).copy(); hb = np.frombuffer(unz(J['hb']), 'u1').reshape(-1, 2).copy(); r0, t0 = V(*J['root']), V(*J['tip']); up = V(*PALE[n]); J['root'], J['tip'] = [round(float(x), 4) for x in r0 * up], [round(float(x), 4) for x in t0 * up]
    far = ~np.isin(hb[:, 0], (2, 10, 11)); hc[far, :3] = u8(np.sqrt(np.clip((hc[far, :3] / 255.) ** 2 / up, 0, 1)))      # what is no hair of the head keeps its dye
    if n in ('bang', 'nugu'):      # the ends that hang before the forehead are of the same wool as the rest
        X = hs[..., :3] / 32767. * 4; y_ = hb[:, 1] < 32; z = y_ & (hb[:, 0] == 2) & (X[:, -1, 2] > .30) & (X[:, -1, 1] < .66) & (np.abs(X[:, -1, 0]) < .55); c = (hc[:, :3] / 255.) ** 2; l = c.mean(1); md = np.median(l[y_]); k_ = np.minimum(1, md * .92 / np.maximum(l, 1e-5)); hc[z, :3] = u8(np.sqrt(np.clip(c[z] * k_[z, None], 0, 1))); a_ = hs[z, :, 3]; hs[z, :, 3] = np.minimum(a_, int(.60 * 32767)); print('   ends toned down', int(z.sum()))
    if n == 'nubi':
        g = np.random.default_rng(29); m = 96; X = hs[..., :3] / 32767. * 4; own = np.flatnonzero((hb[:, 1] < 4) & (hb[:, 0] == 2) & (np.abs(X[:, 0, 0]) < .08) & (X[:, 0, 2] > .25)); q16 = lambda x, s: np.clip(np.round(x / s * 32767), -32767, 32767).astype('<i2'); u = np.linspace(0, 1, 40)
        def on(P, off):      # laid on the head, so far above the cloth
            for _ in range(24): P = P - norm(grad(H.shell, P)) * np.clip(H.shell(P) - off, -.04, .04)[:, None]
            return P
        S_, L_ = [], []
        for k in range(m):      # each end leaves the parting, runs out over the wig as the rest does, then turns down and hangs over the edge
            sd = 1. if g.random() < .56 else -1.; ex = g.uniform(.07, .70) ** 1.0; edge = .625 - .36 * ex ** 2.1; fall = np.interp(ex, (.07, .22, .40, .52, .70), (.055, .070, .030, .110, .17)) * g.uniform(.35, 1.25); A = V(.03 + g.normal(0, .025), g.uniform(.74, .90), .45); C = V(sd * ex + g.normal(0, .015), edge - fall, .55); C[1] = max(C[1], .600 + g.uniform(0, .02)) if .12 < abs(C[0]) < .575 and g.random() > .05 else C[1];      # but the brows stay in sight
            B = V(A[0] + (C[0] - A[0]) * g.uniform(.50, .72), max(edge + .085 + g.uniform(0, .06), C[1] + .1), .60); P = np.outer((1 - u) ** 2, A) + np.outer(2 * u * (1 - u), B) + np.outer(u * u, C); hi = .080 + g.uniform(0, .018); P = on(P, hi * (1 - ss(.62, 1, u)) + (.034 + g.uniform(0, .012)) * ss(.62, 1, u))
            for _ in range(3): P[1:-1] = P[1:-1] * .5 + (P[:-2] + P[2:]) * .25
            w = g.uniform(0, 6.3, 2); P[:, 0] += .006 * np.sin(u * 8 + w[0]) * u; P[:, 1] += .005 * np.sin(u * 7 + w[1]) * u; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, d[-1], K); S_.append(np.stack([np.interp(t, d, P[:, a_]) for a_ in range(3)], 1)); L_.append(d[-1])
        P = np.array(S_); print('   fringe', m, 'long', np.round([min(L_), max(L_)], 2), 'over the skin', H.shell(P.reshape(-1, 3)).min().round(3)); t = np.linspace(0, 1, K)[None]; lit = np.clip(.50 + .30 * ss(.1, .8, t) + g.normal(0, .06, (m, 1)), 0, 1); q = own[g.integers(0, len(own), m)]; c = hc[q].copy(); c[:, 3] = np.clip(c[:, 3] * g.uniform(.62, .82, m), 1, 255); hs = np.concatenate([hs, np.concatenate([q16(P, 4), q16(lit[..., None], 1)], 2)]); hc = np.concatenate([hc, c]); hb = np.concatenate([hb, np.stack([np.full(m, 2), g.integers(0, 4, m)], 1).astype('u1')])
        M['stripes'].update(bands=stripes(), con=.30); M['denim'].update(tint=[round(a * b, 4) for a, b in zip(M['denim']['tint'], (1.75, 1.62, 1.55))], con=2.7); M['trousers'].update(tint=[round(a * b, 4) for a, b in zip(M['trousers']['tint'], (1.75, 1.62, 1.55))])
    if n == 'bang': M['metal'].update(base=[.19, .165, .135]); M['polo'].update(tint=[round(x * 1.22, 4) for x in M['polo']['tint']], con=.38)
    if n == 'nugu':
        for k in ('tee', 'ribs'): M[k].update(tint=[.70, .665, .605])
        M['tee'].update(con=.14, bump=.0016)
    J.update(hs=z_(np.ascontiguousarray(hs).tobytes()), hc=z_(np.ascontiguousarray(hc).tobytes()), hb=z_(np.ascontiguousarray(hb).tobytes()), strands=len(hs)); [J.pop(x, 0) for x in ('hv',)]; json.dump(J, open(f, 'w')); print(n, 'root', J['root'], 'strands', len(hs))
