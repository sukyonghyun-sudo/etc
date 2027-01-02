"""python tools/whips.py <names..|all> [folder] : thread on the heads, and the big stitches of the dog.
The ears of the eight friends, and the seam down the back of two heads, were held by smooth dark bars that stood over the cloth like the legs of a centipede and stuck out of the outline of the head.
On a fleece puppet such a seam is sewn from behind and the pile closes over it: they go, and the ear sits in its fold by itself.
Button the dog is patched on purpose, for everyone to see; but his stitches were bars of one colour. Each is embroidery thread now: a few plies laid round each other, no two of quite the same brown, pulled down into the cloth at both ends. Once only."""
import json, os, sys, numpy as np
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); _a = sys.argv; sys.argv = ['x', 'x', 'none']
from stud import Puppet, BVHTree, V, un, unit, tight
sys.argv = _a; ALL = ['bang', 'band', 'chuk', 'nubi', 'yeong', 'nugu', 'oks', 'dani', 'button']
def work(f):
    s = Puppet(f); J = s.J; name = os.path.basename(f)[:-5]
    if J.get('whips'): print(name, 'done before'); return
    D, P, K, n = s.D, s.D['p'], J['knots'], J['strands']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, K, 4).copy(); hc = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4).copy(); hb = np.frombuffer(un(J['hb']), 'u1').reshape(n, -1).copy(); hv = np.frombuffer(un(J['hv']), 'u1').reshape(-1, 5).copy() if J.get('hv') else None; X = hs[..., :3] / 32767. * 4
    skin = D['m'] == s.names.index('fleece'); tr = BVHTree.FromPolygons([tuple(v) for v in P], s.T[skin[s.T].all(1)].tolist()); at = np.flatnonzero(skin); kd = cKDTree(P[at]); u = np.linspace(0, 1, K); L = np.linalg.norm(np.diff(X, axis=1), axis=2).sum(1)
    def foot(c): p, m, _, d = tr.find_nearest(V(c)); p, m = np.array(p), np.array(m); o = D['n'][at[kd.query(c)[1]]]; return p, m * (1 if m @ o > 0 else -1), d
    dog = name == 'button'; q = np.flatnonzero((hb[:, 1] == 64) & (hc[:, 3] >= 18) & (L < (.25 if dog else .13)) & (dog | (hb[:, 0] == 2))); q = np.array([i for i in q if max(foot(X[i, 0])[2], foot(X[i, -1])[2]) < .02], int); G = np.random.default_rng(64); keep = np.ones(n, bool); more = []
    for i in q:
        keep[i] = False
        if not dog: continue
        a, b = X[i, 0], X[i, -1]; t = unit(b - a); m = foot(X[i, K // 2])[1]; m = unit(m - t * (m @ t)); side = np.cross(t, m); wide = hc[i, 3] / 255 * .064; k = 4 if wide > .0085 else 3; r = wide * .62; turn = G.uniform(1.1, 1.9) * np.pi * L[i] / .11; ph = G.uniform(0, 6.28); low = .30 * (1 - np.sin(np.pi * u) ** .5)
        for j in range(k):
            w = ph + 2 * np.pi * j / k + turn * (u - .5); taper = .45 + .55 * np.sin(np.pi * u) ** .5; Y = X[i] + (side * (np.cos(w) * r * taper)[:, None] + m * (np.sin(w) * r * .72 * taper - .006 - low * .03)[:, None]); h = hs[i].copy(); h[:, :3] = np.clip(np.round(Y / 4 * 32767), -32767, 32767)
            c = hc[i].astype(float).copy(); c[:3] *= G.uniform(.84, 1.20) * (1 + G.normal(0, .025, 3)); c[3] = max(round(hc[i, 3] * (.50 if k == 4 else .56)), 6); more.append((h, np.clip(np.round(c), 0, 255).astype('u1'), hb[i].copy(), i))
    lint = J.get('lint', 0); inn = int((~keep[n - lint:]).sum()) if lint else 0; new = [x[3] for x in more]
    hs = np.r_[hs[keep], np.array([x[0] for x in more], '<i2').reshape(-1, K, 4)]; hc = np.r_[hc[keep], np.array([x[1] for x in more], 'u1').reshape(-1, 4)]; hb_ = np.r_[hb[keep], hb[new]] if more else hb[keep]
    if hv is not None: hv = hv[keep[:len(hv)]]; J['hv'] = tight(np.ascontiguousarray(hv).tobytes(), 'v', 5)   # from where each can be seen; what comes after the last row is always drawn
    J['whips'] = 1; J['strands'] = len(hs)
    if lint: J['lint'] = lint - inn + (len(more) if inn else 0)
    J['hs'] = tight(hs.astype('<i2').tobytes(), 'hs', K); J['hc'] = tight(hc.tobytes(), 'v', 4); J['hb'] = tight(np.ascontiguousarray(hb_).tobytes(), 'v', hb_.shape[1]); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(name, 'stitches', 'wound of plies' if dog else 'taken off', len(q), '; threads', n, '->', len(hs), '; lint', lint, '->', J.get('lint'))
if __name__ == '__main__':
    a = sys.argv[1:]; d = a.pop() if a and os.path.isdir(a[-1]) else os.path.join(HERE, '../game/3d')
    for n in (ALL if a == ['all'] else a): work(f'{d}/{n}.json')
