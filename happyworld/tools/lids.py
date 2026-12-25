"""Lids that end where the eye ends. They were cut a little wider than the ball, and past its edge a thin tongue of cloth hung down on either side.
usage: python tools/lids.py game/3d [who ...]      may be run again; then hulls.mjs, pack.py, weigh.py"""
import sys, json
D_, WHO_ = sys.argv[1], sys.argv[2:] or ['band', 'nugu', 'dani', 'oks', 'chuk']; sys.argv = ['x', D_]
from heads import *
from brows import smooth_n
CUT = dict(band=(.60, -.10), nugu=(.30, -.10), dani=(.44, -.10), oks=(.36, -.10), chuk=(.06, -.20))      # how far down (1 a sliver, 0 half shut), how much lower on the outside
def cap(e, cut, tilt, w0=1.075, w1=1.075):      # w0: how far it stands off the ball in the middle, w1: at its two ends; nothing but an ellipse if they are the same
    r, ry, dep = e['r'], e['ry'], e['dep']; u = np.linspace(-1, 1, 41); en = [next((x_ for x_ in np.linspace(.2, .995, 240) * r * w1 if ry * w1 * np.sqrt(1 - (x_ / (r * w1)) ** 2) <= cut * ry + tilt * x_ * k_ + .0015), r * w1 * .995) for k_ in (-1, 1)]; X0 = np.where(u < 0, u * en[0], u * en[1])
    b = np.ones(41) if w0 == w1 else 1 - np.abs(u) ** 3.0; w = w1 + (w0 - w1) * b; ye = np.clip(cut * ry + tilt * X0, -ry * w, ry * w); lim = ry * w * np.sqrt(np.clip(1 - (X0 / (r * w)) ** 2, 0, 1)); ye = np.minimum(ye, lim * .995); surf_ = lambda x, y, s_: np.stack([x, y, dep * s_ * 1.03 * np.sqrt(np.clip(1 - (x / (r * s_)) ** 2 - (y / (ry * s_)) ** 2, 0, 1))], -1); f = lambda s_: 1.004 + (s_ - 1.004) * b if w0 != w1 else np.full(41, s_)
    k = lambda q: 1 - (1 - q) * (b if w0 != w1 else 1)
    return np.stack([surf_(X0 * k(.955), np.maximum(ye, -9) * k(.955) + .012 * b, f(1.01)), surf_(X0 * k(.975), ye * k(.975) + .002 * b, f(1.035)), surf_(X0 * k(.99), ye * k(.99) - .003 * b, f(1.06))] + [surf_(X0, ye + (lim - ye) * v, w + .012 * b * np.sin(np.pi * min(v * 3, 1))) for v in (.02, .08, .16, .26, .38, .52, .66, .80, .91, .98)]).reshape(-1, 3)
for n in WHO_:
    H, C_, R, g = cutting(n); f = f'{D_}/{n}.json'; J = json.load(open(f)); a, ix = load(J); k = pieces(a, ix); P = a['p'] / 32767 * 4; size = np.bincount(k); q16 = lambda x: np.clip(np.round(x / 4 * 32767), -32767, 32767).astype('<i2'); cut, drop = CUT[n]
    for q in np.flatnonzero(size == 533):
        j = np.flatnonzero(k == q); m = P[j].mean(0)
        if a['b'][j[0], 0] != 2 or a['m'][j[0]] != 0 or m[2] < .3: continue
        e = [e for e in eyes(H, g) if e['sd'] == np.sign(m[0])][0]; sd = e['sd']; off_ = V(*J['eye'][0 if sd < 0 else 1][:3]) - e['c']; put = lambda p: p @ e['F'].T + e['c'] + off_; was = put(cap(e, cut, drop * sd)); d = was - P[j]; d -= d.mean(0) * 0; p = put(cap(e, cut, drop * sd, 1.075, 1.008)); i = np.searchsorted(j, ix[np.isin(ix, j).all(1)]); N0 = a['n'][j] / 127.; N = smooth_n(p, i); N *= np.sign((N * N0).sum()); a['p'][j] = q16(p); a['r'][j] = q16(p); a['n'][j] = np.round(N * 127); print(n, 'side', sd, 'as it was made, off by', np.linalg.norm(d, axis=1).max().round(3), 'moved', np.linalg.norm(p - P[j], axis=1).max().round(3), 'agree', (N * N0).sum(1).mean().round(2))
    J['v'] = z_(a.tobytes()); json.dump(J, open(f, 'w'))
