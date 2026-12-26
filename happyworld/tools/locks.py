"""Two small things on two heads. Betty: the curl that stood up on her crown with a hole through it lies down among the others. Amy: the lime wool on top of her head and in her fringe is dipped in the teal of the rest, and only a few ends in her bunches keep a little of it.
usage: python tools/locks.py game/3d [who ...]      once, before browline.py"""
import sys, json
D_, WHO_ = sys.argv[1], sys.argv[2:] or ['oks', 'nubi']; sys.argv = ['x', D_]
from heads import *
for n in WHO_:
    f = f'{D_}/{n}.json'; J = json.load(open(f)); assert not J.get('locks'), 'done already'; J['locks'] = 1; K = J['knots']; hs = np.frombuffer(unz(J['hs']), '<i2').reshape(-1, K, 4).copy(); hc = np.frombuffer(unz(J['hc']), 'u1').reshape(-1, 4).copy(); hb = np.frombuffer(unz(J['hb']), 'u1').reshape(-1, 2).copy(); X = hs[..., :3] / 32767. * 4; m = X.mean(1)
    if n == 'oks':
        z = np.linalg.norm(m - V(.245, 1.045, .15), axis=1) < .13; c = V(.245, 1.045, .15); Y_ = (X[z] - c) * V(.86, .74, .92); a = -.95; R_ = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); X[z] = Y_ @ R_.T + c + V(-.03, -.115, -.02); print('   curl laid down', int(z.sum()), 'strands, top now', X[hb[:, 1] < 64][..., 1].max().round(3))
        hs[..., :3] = np.clip(np.round(X / 4 * 32767), -32767, 32767)
    else:
        c = (hc[:, :3] / 255.) ** 2; w = np.isin(hb[:, 0], (2, 10, 11)) & (c[:, 0] > c[:, 2] * .62) & (hb[:, 1] < 32) & (X[..., 2].max(1) > -9); g = np.random.default_rng(3); pool = np.flatnonzero((hb[:, 1] < 4) & ~w & np.isin(hb[:, 0], (2, 10, 11))); q = c[pool[g.integers(0, len(pool), int(w.sum()))]]; k = np.where(hb[w, 0] == 2, g.uniform(.0, .10, int(w.sum())), g.uniform(.15, .55, int(w.sum())))[:, None]; hc[w, :3] = u8(np.sqrt(np.clip(c[w] * k + q * (1 - k), 0, 1))); print('   lime dipped', int(w.sum()))
    J.update(hs=z_(np.ascontiguousarray(hs).tobytes()), hc=z_(np.ascontiguousarray(hc).tobytes())); J.pop('hv', 0); json.dump(J, open(f, 'w'))
