"""Eight heads cut by hand, not cast in one mould. Every head was the same egg; here each is carved into its own shape (Josh broad and square, Ben long, Amy an apple, Max heavy in the jowls, Lucy a heart, Sam narrow
at the top, Betty soft and sunken, Dani a lantern), no head has two sides alike, and under the cloth lies its own lumpy block of foam.
One smooth field moves the head, the hair, the brows and all that lies on the cloth; eyes, nose, ears, bows and glasses are moved whole, each set on a hair askew, as fingers would. Everything is worked out with the mouth
shut (it is kept in the file wide open), so that the lips still meet. Only `p` moves: `r`, by which engine.js finds the eyes, the brows and the paint, stays, so all of that comes along.
usage: python tools/carve.py game/3d [who ...]      once, after fell.py and before hulls.mjs"""
import sys, json, base64, zlib, numpy as np
from scipy.interpolate import PchipInterpolator; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from pack import un
D = sys.argv[1]; WHO = sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'oks', 'dani']
F = np.dtype([('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)])
z_ = lambda x: base64.b64encode((lambda c: c.compress(x) + c.flush())(zlib.compressobj(9, zlib.DEFLATED, -15))).decode()
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); nm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
AT = [-1., -.62, -.25, .15, .55, 1.]      # chin, jaw, corners of the mouth, eyes, forehead, crown (parts of the height)
#          how wide at each of those                      how deep                              how much up                                 eyes: size, how far apart, up     ears: size, tall, up, turned out    nose
KIT = {
 'bang':  dict(w=[1.04, 1.10, 1.07, 1.03, 1.03, 1.06], d=[1.00, 1.02, 1.01, 1.00, 1.00, 1.00], y=[.040, .015, 0, 0, -.015, -.045], eye=(1.00, 1.00, .000), ear=(1.04, .96, -.01, .03), nose=(1.00, 1.03, .98)),
 'band':  dict(w=[.82, .89, .95, .98, 1.00, 1.00], d=[.96, .98, 1.00, 1.00, 1.00, 1.00], y=[-.075, -.045, -.015, .005, .015, .020], eye=(.94, .94, .010), ear=(.94, 1.12, .01, -.02), nose=(.98, .96, 1.05)),
 'nubi':  dict(w=[.86, .97, 1.07, 1.05, 1.00, .97], d=[.96, 1.00, 1.03, 1.01, 1.00, 1.00], y=[.060, .030, .008, 0, -.005, -.015], eye=(1.04, 1.02, -.005), ear=(.96, .98, .00, .05), nose=(1.02, 1.00, 1.00)),
 'chuk':  dict(w=[1.10, 1.13, 1.06, .99, .96, .95], d=[1.03, 1.04, 1.02, 1.00, .99, .98], y=[-.015, -.020, -.010, 0, .005, .005], eye=(1.00, 1.00, .000), ear=(1.17, 1.10, .01, .02), nose=(1.04, 1.02, 1.00)),
 'yeong': dict(w=[.80, .89, 1.00, 1.05, 1.05, 1.00], d=[.95, .97, 1.01, 1.01, 1.00, 1.00], y=[.025, .010, .000, .000, .005, .005], eye=(1.00, 1.05, -.012), ear=(.84, 1.00, -.01, .00), nose=(.96, 1.00, .98)),
 'nugu':  dict(w=[1.05, 1.05, 1.00, .95, .91, .88], d=[1.02, 1.02, 1.00, .98, .97, .96], y=[-.030, -.020, 0, .015, .030, .050], eye=(.97, .93, .015), ear=(1.10, 1.04, .04, .04), nose=(1.00, .96, 1.08)),
 'oks':   dict(w=[.93, 1.07, 1.05, .98, .96, .96], d=[.96, 1.02, 1.02, .98, .99, 1.00], y=[.015, -.018, -.022, 0, .000, -.010], eye=(1.00, 1.00, -.006), ear=(1.06, 1.20, -.015, -.01), nose=(1.05, 1.06, .95)),
 'dani':  dict(w=[1.12, 1.03, .94, .94, .97, .97], d=[1.04, 1.02, .98, .98, .99, 1.00], y=[-.055, -.045, -.022, .005, .010, .010], eye=(.93, .96, .008), ear=(.90, 1.06, .015, .06), nose=(.94, .95, 1.06)),
}
K5 = np.array([[5.1, 3.2, 4.4], [-7.3, 6.1, 2.9], [3.7, -8.9, 6.3], [11.2, 5.4, -9.1], [-4.6, -12.3, -10.4]]); A5 = np.array([.0062, .0046, .0034, .0022, .0018])      # `foam` in engine.js: it is the same for all, so it is taken off here and each gets his own
def pieces(P, ix): _, w = np.unique(P, axis=0, return_inverse=True); w = w.ravel(); e = w[ix]; n = w.max() + 1; return connected_components(coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 2]])), (n, n)), False)[1][w]
class Field:
    def __init__(s, n, J):
        k = KIT[n]; s.h = np.array(J['size']); R = s.R = np.random.default_rng(sum(map(ord, n)) * 7 + 5); s.f = [PchipInterpolator(AT, k[c]) for c in 'wdy']
        s.lean = R.uniform(.018, .034) * R.choice([-1, 1]); s.fat = R.uniform(.022, .036) * R.choice([-1, 1]); s.skew = R.uniform(.010, .018) * R.choice([-1, 1])      # the head leans, one cheek is fuller, and it is not quite straight on its stick
        d = nm(R.normal(size=(9, 3))); s.big = [(d[i] * R.uniform(2.2, 4.2), R.uniform(0, 6.28), .0105 / (1 + .25 * i)) for i in range(5)]; s.own = [(nm(R.normal(size=3)) * np.linalg.norm(K5[i]) * R.uniform(.85, 1.15), R.uniform(0, 6.28), A5[i] * 1.30) for i in range(5)]
        s.flat = [(nm(np.array(v, float) + R.normal(size=3) * .22), R.uniform(.012, .022), R.uniform(.24, .34)) for v in ((.8, .35, -.35), (-.8, .2, -.45), (.25, .9, .3), (-.75, -.45, .35), (.6, -.7, .4))]      # where a thumb pressed, or the scissors took a little too much
    def __call__(s, X, foam=True):
        """where a point of the shut head goes. Outside the head everything goes as the cloth under it"""
        X = np.asarray(X, float); l = np.sqrt(((X / s.h) ** 2).sum(-1)); c = X * np.minimum(1, 1.02 / np.maximum(l, 1e-6))[..., None]; u = np.clip(c[..., 1] / s.h[1], -1, 1); o = np.zeros_like(c)
        o[..., 0] = c[..., 0] * (s.f[0](u) - 1); o[..., 2] = c[..., 2] * (s.f[1](u) - 1); o[..., 1] = s.f[2](u)
        o[..., 0] += s.lean * u * .8 + s.fat * np.abs(c[..., 0]) * np.exp(-((u + .30) / .34) ** 2) * ss(-.3, .4, c[..., 2]); o[..., 1] += s.skew * c[..., 0] * 1.2
        q = nm(c + 1e-6); g = np.zeros(l.shape)
        for k, p, a in s.big: g += a * np.sin(c @ k + p)
        for v, a, w in s.flat: g -= a * np.exp(-((1 - q @ v) / (w * w * .8)))
        front = np.exp(-(c[..., 0] / .34) ** 2) * ss(.25, .45, c[..., 2]) * np.exp(-((u - .05) / .5) ** 2); g *= 1 - .6 * front      # the middle of the face stays calm
        if foam:
            for (k, p, a), k0, a0, i in zip(s.own, K5, A5, range(5)): g += a * np.sin(c @ k + p)
            e = c + o
            for i in range(5): g -= A5[i] * np.sin(e @ K5[i] + i * 2.1)
        return X + (o + q * g[..., None]) * np.minimum(1, l / .35)[..., None]
def turn(ax, a): x, y, z = ax / np.linalg.norm(ax); c, s = np.cos(a), np.sin(a); C = 1 - c; return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])
def carve(n):
    f = f'{D}/{n}.json'; J = json.load(open(f)); assert not J.get('carve'), 'done already'; J['carve'] = 1; a = np.frombuffer(un(J['v']), F).copy(); ix = np.frombuffer(un(J['i']), '<u2' if J['verts'] < 65536 else '<u4').reshape(-1, 3).astype(int)
    P = a['p'] / 32767. * 4; N = nm(a['n'] / 127.); R0 = a['r'] / 32767. * 4; mt = np.array([m['name'] for m in J['mats']])[a['m']]; hd = (a['b'][:, 0] == 2) | (a['b'][:, 0] == 3); W = ((a['b'] == 3) * a['w']).sum(1) / 255.; f_ = Field(n, J); kit = KIT[n]; R = f_.R; say = []
    pv = np.array(J['jaw']['piv']); T = np.array(turn(np.array([1., 0, 0]), J['jaw']['ang'])).T      # shut: y' = y c + z s
    M = lambda w: np.eye(3) + (T - np.eye(3)) * w[:, None, None]
    m = M(W); X = np.einsum('nij,nj->ni', m, P - pv) + pv; Y = X.copy(); L = pieces(a['p'], ix); L[~hd] = -1; ids = [l for l in np.unique(L[hd])]; E = np.array([e[:3] for e in J['eye']]); er = J['eye'][0][3]; done = np.zeros(len(a), bool); tilt = np.tile(np.eye(3), (len(a), 1, 1)); rigid = np.zeros(len(a), bool)
    main = max(ids, key=lambda l: ((L == l) & (mt == 'fleece')).sum()); face = L == main
    def whole(q, c0, c1, S):      # a thing moved as one piece
        Y[q] = c1 + (X[q] - c0) @ S.T; tilt[q] = np.linalg.inv(S).T; rigid[q] = done[q] = True
    ext = {l: (X[L == l].min(0), X[L == l].max(0)) for l in ids}; mid = {l: (ext[l][0] + ext[l][1]) / 2 for l in ids}
    wear = [l for l in ids if l != main and (n == 'oks' and (abs(mid[l][1] - E[0][1]) < .24 and mid[l][2] > .25 and ext[l][1][2] > .70 and (ext[l][1] - ext[l][0]).max() < 1.0 and abs(np.abs(mid[l][0]) - abs(E[0][0])) < .30 or (ext[l][1] - ext[l][0])[2] > .8 or abs(mid[l][0]) < .05 and mid[l][2] > .7 and mid[l][1] > .15) or n == 'chuk' and (mt[L == l] == 'wire').any())]
    # eyes with their rims, lids and lashes. The one on the left and the one on the right are never set on quite alike
    eyes = [[], []]
    for l in ids:
        if l == main or l in wear: continue
        d = np.linalg.norm(E - mid[l], axis=1); i = d.argmin(); big = (ext[l][1] - ext[l][0]).max()
        if d[i] < er * 1.9 and big < er * 2.7 and mid[l][1] < E[i][1] + er * 1.02 and abs(X[L == l][:, 0]).min() > .015: eyes[i].append(l)
    es, apart, up = kit['eye']; EP = []
    for i in (0, 1):
        q = np.isin(L, eyes[i]); c0 = E[i]; c1 = f_(c0 * np.array([1, 1, 1.0]), False); c1[0] = c1[0] * apart + R.uniform(-.006, .006); c1[1] += up + R.uniform(-.007, .007); s = es * R.uniform(.985, 1.015); whole(q, c0, c1, turn(np.array([0, 0, 1.]), R.uniform(-.05, .05)) @ turn(np.array([1., 0, 0]), R.uniform(-.03, .03)) * s); EP.append([*map(float, c1), er * s]); say.append(f'eye {q.sum()}')
    J['eyep'] = [[round(v, 4) for v in e] for e in EP]
    if wear:      # glasses sit on the nose and on the ears: the front goes with the eyes, the arms go out to where the ears are now
        q = np.isin(L, wear); s = (EP[1][0] - EP[0][0]) / (E[1][0] - E[0][0]); c = (np.array(EP[0][:3]) + EP[1][:3]) / 2; c0 = E.mean(0); fr = c + (X[q] - c0) * [s, 1, 1]; t = ss(.55, .05, X[q][:, 2])[:, None]; Y[q] = fr * (1 - t) + f_(X[q], False) * t; done[q] = rigid[q] = True; say.append(f'glasses {q.sum()}')
    for l in ids:
        if l == main or done[L == l].any(): continue
        q = L == l; x0, x1 = ext[l]; sz = x1 - x0; c = mid[l]; cnt = q.sum()
        if mt[q][0] == 'mouth' or cnt == 602 or (sz[0] > .9 and sz[1] > .3 and n != 'chuk'): continue
        side = 0 if c[0] < 0 else 1
        if abs(c[0]) > .60 and c[1] < .25 and c[1] > -.55 and x1[2] < .12 and cnt > 300:      # an ear, and what hangs from it
            s, tall, up_, out = kit['ear']; s *= R.uniform(.97, 1.03); sg = -1 if side == 0 else 1; root = np.array([sg * abs(X[q][:, 0]).min(), c[1], c[2]]); with_ = [k for k in ids if k != main and mid[k][0] * sg > .6 and mid[k][1] < .1 and mid[k][1] > -.6 and mid[k][2] < .15 and (ext[k][1] - ext[k][0]).max() < .6]
            Q = np.isin(L, with_); S = turn(np.array([0, 1., 0]), sg * (out * 2 + R.uniform(-.07, .07))) @ turn(np.array([0, 0, 1.]), R.uniform(-.09, .09)) @ np.diag([s, s * tall, s]); whole(Q, root, f_(root, False) + [0, up_ + R.uniform(-.014, .014), 0], S); say.append(f'ear {Q.sum()}'); continue
        if abs(c[0]) < .06 and x1[2] > .82 and cnt > 350:      # the nose
            root = np.array([c[0], c[1], x0[2] + .10]); s = kit['nose']; S = turn(np.array([0, 0, 1.]), R.uniform(-.07, .07)) @ np.diag([s[1] * s[0], s[2] * s[0], s[0]]); whole(q, root, f_(root, False) + [R.uniform(-.008, .008), 0, 0], S); say.append(f'nose {cnt}'); continue
        if sz.max() < .5 and not (.30 < c[1] < .60 and c[2] > .4 and cnt == 434) and cnt < 3000: whole(q, c, f_(c, False), np.eye(3))      # bows, flowers, a pearl
    q = hd & ~done; Y[q] = f_(X[q]); say.append(f'cloth {q.sum()}')
    # which way the cloth faces now
    e = 1e-3; Jc = np.stack([(f_(X[q] + np.eye(3)[i] * e) - f_(X[q] - np.eye(3)[i] * e)) / (2 * e) for i in range(3)], 2); tilt[q] = np.linalg.inv(Jc).transpose(0, 2, 1)
    Nc = nm(np.einsum('nij,nj->ni', m, N)); Nc = nm(np.einsum('nij,nj->ni', tilt, Nc)); inv = np.linalg.inv(m[hd]); P[hd] = np.einsum('nij,nj->ni', inv, Y[hd] - pv) + pv; N[hd] = nm(np.einsum('nij,nj->ni', inv, Nc[hd]))
    a['p'] = np.clip(np.round(P / 4 * 32767), -32767, 32767); a['n'] = np.round(N * 127); J['v'] = z_(a.tobytes())
    K = J['knots']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, K, 4).copy(); hb = np.frombuffer(un(J['hb']), 'u1').reshape(-1, 2); H = hs[..., :3] / 32767. * 4
    for b in np.unique(hb[:, 0]):
        k = hb[:, 0] == b
        if b == 2: H[k] = f_(H[k])
        elif b in (10, 11): c = H[k][:, 0].mean(0); H[k] += f_(c, False) - c; o = (a['b'][:, 0] == b); P[o] += f_(c, False) - c; a['p'][o] = np.round(P[o] / 4 * 32767)
    J['v'] = z_(a.tobytes()); hs[..., :3] = np.clip(np.round(H / 4 * 32767), -32767, 32767); J['hs'] = z_(hs.tobytes()); w = f_.f[0]; J['size'] = [round(float(v), 4) for v in (J['size'][0] * w(.3), J['size'][1] + (f_.f[2](1.) - f_.f[2](-1.)) / 2, J['size'][2])]; J['jowl'] = round(float(J.get('jowl', 1.04) * w(-.5) / w(.3)), 3)
    json.dump(J, open(f, 'w'), separators=(',', ':')); d = np.linalg.norm(Y - X, axis=1); print(n, 'moved', (np.percentile(d[face], [50, 95, 100])).round(3), 'size', J['size'], J['jowl'], ', '.join(say))
if __name__ == '__main__':
    for n in WHO: carve(n)
