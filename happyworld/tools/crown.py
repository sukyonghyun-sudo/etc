"""Two things seen from near.
  - the crown: some yarns pointed straight at whoever looks, so that one saw the round pale ends of them, like a handful of beans. They hang down like the rest, and their ends are no lighter than the yarn beside them.
  - the neck of Josh and of Betty was squeezed after its cloth had been laid on it, and the nap was drawn out to a grain like that of wood. The cloth is laid on again.
usage: python tools/crown.py game/3d [who ...]      once, after pick.py (and cuff.py) and before seen.mjs"""
import sys, json, numpy as np
D_, WHO_ = sys.argv[1], sys.argv[2:] or ['bang', 'nugu', 'band', 'oks']
sys.argv = ['x', 'x', 'none']
from carve import z_, un
F = [('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]
for n in WHO_:
    f = f'{D_}/{n}.json'; J = json.load(open(f)); assert not J.get('crowned'), 'done already'; J['crowned'] = 1; say = n
    if n in ('bang', 'nugu', 'band'):
        K = J['knots']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, K, 4).copy(); kind = np.frombuffer(un(J['hb']), 'u1').reshape(-1, 2)[:, 1]; X = hs[..., :3] / 32767. * 4; yarn = (kind < 8) | ((kind > 15) & (kind < 24)); r, t = X[:, 0], X[:, -1]
        L = np.linalg.norm(np.diff(X, axis=1), axis=2).sum(1); u = np.linspace(0, 1, K); k = np.zeros(len(X))
        for e in ((0, .10, 1), (0, .45, .9), (.5, .15, .86), (-.5, .15, .86)):      # from where one looks at a puppet
            e = np.array(e) / np.linalg.norm(e); d = t - X[:, K // 3]; far = np.linalg.norm(d - (d @ e)[:, None] * e, axis=1) / np.maximum(np.linalg.norm(d, axis=1), 1e-6); k = np.maximum(k, np.clip((.72 - far) / .25, 0, 1) * (d @ e > 0) * (r @ e > .25))
        q = np.flatnonzero(yarn & (k > 0) & (r[:, 1] > .30)); k = k[q]; Y = X[q]; R0 = np.linalg.norm(Y, axis=2); a = u ** 1.4 * (k * L[q])[:, None]; side = np.sign(Y[:, 0, 0] + 1e-6) * .25
        for g in range(3):      # they hang, as wool does: down, a little to the side, and lie on what is below them
            Y[..., 1] -= a * .26; Y[..., 0] += a * .08 * side[:, None] * 4; Y[..., 2] -= a * .10; m = np.linalg.norm(Y, axis=2); low = R0[:, :1] + .05 * np.minimum(1, u * 3); Y *= np.maximum(1, low / m)[..., None]
        T = np.diff(Y, axis=1); T *= (np.linalg.norm(np.diff(X[q], axis=1), axis=2) / np.maximum(np.linalg.norm(T, axis=2), 1e-6))[..., None]; Y[:, 1:] = Y[:, :1] + np.cumsum(T, axis=1);       # and are as long as they were
        b = J['brow']; edge = max(e[0][1] + e[1][1] + e[1][2] for e in b) + .035 + .07 * np.random.default_rng(5).random(len(q)); now, was = Y[:, -1, 1], X[q][:, -1, 1]; cut = (Y[:, -1, 2] > .2) & (now < edge) & (now < was); g = np.where(cut, np.clip((Y[:, 0, 1] - np.minimum(edge, was)) / np.maximum(Y[:, 0, 1] - now, 1e-6), .35, 1), 1); Y = Y[:, :1] + (Y - Y[:, :1]) * g[:, None, None]; m = np.linalg.norm(Y, axis=2); Y *= np.maximum(1, (R0[:, :1] + .05 * np.minimum(1, u * 3)) / m)[..., None]      # but the brows stay free: they are half of the face
        hs[q, :, :3] = np.round(Y / 4 * 32767)
        w = hs[q, :, 3] / 32640.; w = np.minimum(w, 1 - k[:, None] * np.clip((u - .3) / .6, 0, 1) * .30); hs[q, :, 3] = np.round(w * 32640); J['hs'] = z_(hs.tobytes()); say += f' laid {len(q)}'
    if n in ('bang', 'oks'):
        a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); q = (a['b'][:, 0] == 1) & (a['m'] == 0); P = a['p'][q].astype(float); a['r'][q] = np.round(P); J['v'] = z_(a.tobytes()); say += f' neck {int(q.sum())}'
    J.pop('hv', None); json.dump(J, open(f, 'w'), separators=(',', ':')); print(say)
