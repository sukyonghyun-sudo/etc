"""What was lost while the faults were being cleared away. Ben's hair was thick cords of yarn until skein.py opened every one of them into three thin strands, which from across the room look like feathers; Lucy's curls went from
pale gold to orange in coil.py. Here Ben gets his cords back, set on the head carve.py cut for him, and Lucy her gold.
usage: python tools/regain.py game/3d <folder with band.json as it was before skein.py>      once, after pair.py; then hulls.mjs, seen.mjs, shade.mjs, pack.py"""
import sys, json, numpy as np
D_, OLD = sys.argv[1:3]; sys.argv = ['x', 'x', 'none']
from carve import z_, un, Field
def hair(J): K = J['knots']; return np.frombuffer(un(J['hs']), '<i2').reshape(-1, K, 4).copy(), np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4).copy(), np.frombuffer(un(J['hb']), 'u1').reshape(-1, 2).copy()
def knots(hs, K):      # the same curves told with another number of knots
    from scipy.interpolate import CubicSpline
    return np.round(CubicSpline(np.linspace(0, 1, hs.shape[1]), hs.astype(float), axis=1)(np.linspace(0, 1, K)))
def put(J, *sets):
    hs, hc, hb = (np.concatenate(x) for x in zip(*sets)); J.update(hs=z_(np.clip(hs, -32767, 32767).astype('<i2').tobytes()), hc=z_(hc.astype('u1').tobytes()), hb=z_(hb.astype('u1').tobytes()), strands=len(hs)); [J.pop(k, 0) for k in ('hv', 'long', 'thin')]
def cords(n, tint=None):
    f = f'{D_}/{n}.json'; J = json.load(open(f)); assert not J.get('regain'), 'done already'; J['regain'] = 1; O = json.load(open(f'{OLD}/{n}.json')); hs, hc, hb = hair(O); q = hb[:, 1] < 32; hs, hc, hb = hs[q], hc[q], hb[q]
    H = hs[..., :3] / 32767. * 4; H = Field(n, O)(H); hs = hs.astype(float); hs[..., :3] = H / 4 * 32767; K = J['knots'] = O['knots']; h2, c2, b2 = hair(J | dict(knots=len(un(J['hs'])) // 8 // J['strands'])); l = b2[:, 1] >= 32
    put(J, (hs, hc, hb), (knots(h2[l], K) if h2.shape[1] != K else h2[l], c2[l], b2[l])); [J.__setitem__(k, O[k]) for k in ('shine', 'wool', 'ring', 'fine', 'most') if k in O]; [J.pop(k, 0) for k in ('coil',)]; json.dump(J, open(f, 'w'), separators=(',', ':')); print(n, 'cords', q.sum(), 'loose', l.sum(), 'knots', K)
def gold(n='yeong'):
    f = f'{D_}/{n}.json'; J = json.load(open(f)); assert not J.get('regain'), 'done already'; J['regain'] = 1; O = json.load(open(f'{OLD}/{n}.json')); a = hair(O); hs, hc, hb = hair(J); q = hb[:, 1] < 32; C = (hc[q, :3] / 255.) ** 2; A = ((a[1][a[2][:, 1] < 32, :3] / 255.) ** 2).mean(0); m = C.mean(0)
    L = C.mean(1, keepdims=True) / m.mean(); C = A * (1 + (L - 1) * .75) * (C / C.mean(1, keepdims=True) / (m / m.mean())) ** .6; hc[q, :3] = np.round(np.sqrt(np.clip(C, 0, 1)) * 255); put(J, (hs, hc, hb)); json.dump(J, open(f, 'w'), separators=(',', ':')); print(n, 'gold', np.round(m, 3), '->', np.round(A, 3))
if __name__ == '__main__': cords('band'); (cords if 'curls' in __import__('os').environ else gold)('yeong')
