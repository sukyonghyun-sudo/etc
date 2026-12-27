"""The pills go: wool rolled up on itself was drawn as ten little rings, and rings are what one saw, bright under the chin where nothing is bright. A fleece that has been picked over with a comb has none.
usage: python tools/pick.py game/3d [who ...]      once, after ears.py and before seen.mjs"""
import sys, json, numpy as np
D_, WHO_ = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'oks', 'dani']
sys.argv = ['x', 'x', 'none']
from carve import z_, un
for n in WHO_:
    f = f'{D_}/{n}.json'; J = json.load(open(f)); assert not J.get('picked'), 'done already'; J['picked'] = 1; K = J['knots']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, K, 4); hc = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4); hb = np.frombuffer(un(J['hb']), 'u1').reshape(-1, 2); X = hs[..., :3] / 32767 * 4; big = np.ptp(X, axis=1).max(1); run = np.linalg.norm(np.diff(X, axis=1), axis=2).sum(1); ring = (hb[:, 1] > 63) & (big < .0165) & (run > big * 2.2)
    if n == 'yeong':      # and the odd ends that stand out of her curls are of the same wool as the curls, not paler
        hc = hc.copy(); C = hc[:, :3].astype(float); e = (hb[:, 1] == 64) & (C[:, 1] > C[:, 2] * 1.35); hc[e, :3] = np.round(C[e] * [.93, .89, .80]); print('  ends', int(e.sum()))
    J['hs'] = z_(hs[~ring].tobytes()); J['hc'] = z_(hc[~ring].tobytes()); J['hb'] = z_(hb[~ring].tobytes()); J['strands'] = int((~ring).sum()); J.pop('hv', None); json.dump(J, open(f, 'w'), separators=(',', ':')); print(n, 'rings', int(ring.sum()), 'strands', J['strands'], 'knots', K)
