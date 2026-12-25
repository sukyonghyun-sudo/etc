"""New hands: a fat glove of fleece with a thumb and three fingers, stuffed until the creases between the fingers close.
usage: python tools/hands.py game/3d [who ...]     after heads, dress, guests and flat; run again it takes its own hands off first. Then hulls.mjs and weigh.py."""
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import un, tight
from skimage.measure import marching_cubes
D, WHO = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'dani', 'oks']
F = np.dtype([('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)])
SIZE = dict(bang=1.0, band=1.05, nubi=.94, chuk=1.05, yeong=.94, nugu=1.04, dani=1.0, oks=.92); norm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def cap(p, a, b, r0, r1): a, b = np.array(a), np.array(b); d = b - a; t = np.clip((p - a) @ d / (d @ d), 0, 1); return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (r0 + (r1 - r0) * t)
def ell(p, c, r): q = (p - np.array(c)) / np.array(r); l = np.linalg.norm(q, axis=-1); return (l - 1) * l / np.maximum(np.linalg.norm(q / np.array(r), axis=-1), 1e-6)
def glove(p):   # x along the fingers, y towards the thumb, z out of the back of the hand
    palm = smin(ell(p, (.215, 0, 0), (.245, .212, .122)), cap(p, (-.055, 0, 0), (.10, 0, 0), .098, .112), .09); f = 9.
    for a, m, b, r in (((.32, -.128, 0), (.50, -.205, .004), (.625, -.246, -.040), .083), ((.36, .004, .004), (.58, .000, .006), (.730, -.006, -.042), .088), ((.33, .130, 0), (.53, .190, .004), (.655, .218, -.042), .086)): f = np.minimum(f, smin(cap(p, a, m, r * .96, r * 1.03), cap(p, m, b, r * 1.03, r * .93), .02))
    th = smin(cap(p, (.10, .10, 0), (.25, .245, -.008), .094, .092), cap(p, (.25, .245, -.008), (.395, .318, -.050), .092, .084), .02); d = smin(smin(palm, f, .040), th, .045)
    return d + .0045 * (np.sin(p[..., 0] * 17 + p[..., 1] * 11) * np.sin(p[..., 1] * 19 - p[..., 2] * 13 + 1.) + .6 * np.sin(p[..., 0] * 31 + 2.) * np.sin(p[..., 1] * 29 + p[..., 0] * 9))   # hand stuffed, not turned on a lathe
def grad(p, e=.004): return norm(np.stack([glove(p + np.eye(3)[k] * e) - glove(p - np.eye(3)[k] * e) for k in range(3)], -1))
h = .0275; G = [np.arange(a, b, h) for a, b in ((-.215, .86), (-.37, .44), (-.19, .19))]; vol = glove(np.stack(np.meshgrid(*G, indexing='ij'), -1)); V0, T0, _, _ = marching_cubes(vol, 0., spacing=(h, h, h)); V0 = V0 + [g[0] for g in G]
for _ in range(3):   # even out the slivers, stay on the skin
    A = np.zeros_like(V0); c = np.zeros(len(V0)); [(np.add.at(A, T0[:, i], V0[T0[:, j]]), np.add.at(c, T0[:, i], 1)) for i in range(3) for j in range(3) if i != j]; V1 = V0 * .4 + A / c[:, None] * .6; V0 = V1 - grad(V1) * glove(V1)[:, None]
N0 = grad(V0); flip = (np.cross(V0[T0[:, 1]] - V0[T0[:, 0]], V0[T0[:, 2]] - V0[T0[:, 0]]) * N0[T0[:, 0]]).sum(1).mean() < 0; T0 = T0[:, ::-1] if flip else T0
# how much sky each place sees: the creases between the fingers stay dark
g_ = np.random.default_rng(1); dirs = norm(g_.normal(0, 1, (48, 3))); see = np.zeros(len(V0)); tot = np.zeros(len(V0))
for d in dirs:
    c = N0 @ d; on = c > .05; o = np.ones(len(V0))
    for t in (.03, .06, .10, .16, .24): o = np.minimum(o, np.clip(glove(V0 + N0 * .012 + d * t) / (t * .45) + .35, 0, 1))
    see += on * c * o; tot += on * c
AO = see / tot
for n in WHO:
    f = f'{D}/{n}.json'; J = json.load(open(f)); a = np.frombuffer(un(J['v']), F).copy(); ix = np.frombuffer(un(J['i']), '<u2' if J['verts'] < 65536 else '<u4').reshape(-1, 3).astype(int); m0 = [m['name'] for m in J['mats']].index('fleece'); out = np.zeros(len(a), bool); new = []; tri = []; k = SIZE[n]; keep = J.get('glove', 0)
    for s, side, b in ((-1, 'l', 6), (1, 'r', 9)):
        old = (a['b'][:, 0] == b) & (a['w'][:, 0] > 250) & (a['m'] == m0); out |= old; o = a[old]; wr = np.array(J['arm'][side][2]); g = norm(np.array([s * .30, -.92, .25])); z = norm(np.array([0, 0, 1.]) - g * g[2]); y = np.cross(g, z) * s; y = y * (-1 if y[0] * s > 0 else 1); R = np.stack([g, y, z]); m = len(V0); v = np.zeros(m, F)
        x = V0 * k; P = wr + x @ R; Nn = N0 @ R; v['p'] = v['r'] = np.round(P / 4 * 32767); v['n'] = np.round(Nn * 127); v['m'] = m0; v['fur'] = 32767; col = np.array(J.setdefault('palm', (np.median((o['c'] / 255.) ** 2, 0)).tolist()))
        worn = .06 * ss(.45, .72, V0[:, 0]) + .05 * ss(-.02, -.10, V0[:, 2]); q = np.random.default_rng(5); tint = 1 + .035 * np.sin(V0 @ np.array([9., 13., 5.]) + s)[:, None]; v['c'] = np.round(np.sqrt(np.clip(col * .94 * (1 - worn[:, None]) * tint, 0, 1)) * 255); cuff = .30 + .70 * ss(-.06, .16, V0[:, 0]); v['ao'] = np.round(np.clip(AO ** .8 * cuff * .84, 0, 1) * 255); v['b'][:, 0] = b; v['w'][:, 0] = 255; t = T0 if np.linalg.det(R) > 0 else T0[:, ::-1]; new.append(v); tri.append(t)
        # sleeves, lace and rings make room for it
        q = (a['p'] / 32767. * 4 - wr) @ R.T; ring = (a['b'][:, 0] == b) & (a['w'][:, 0] > 250) & (a['m'] != m0) & np.isin(a['m'], [i for i, z_ in enumerate(J['mats']) if z_['name'] == 'brass'])
        if ring.any() and not J.get('glove'): q[ring] = (q[ring] - np.array([.355, -.01, .012])) * np.array([1.2, 1.46, 1.46]) + np.array([.52, .002, .004]) * k; a['p'][ring] = np.round((wr + q[ring] @ R) / 4 * 32767)
        near = ~old & ~ring & (a['m'] != m0) & (np.abs(q[:, 1]) < .4) & (np.abs(q[:, 2]) < .3) & (q[:, 0] > -.25) & (q[:, 0] < .4); w_ = np.flatnonzero(near); u = q[w_] / k; d_ = glove(u) * k; into = d_ < .020; w_, u, d_ = w_[into], u[into], d_[into]
        if len(w_): a['p'][w_] = np.round((a['p'][w_] / 32767. * 4 + (grad(u) * (.020 - d_)[:, None]) @ R) / 4 * 32767); print(n, side, 'made room', len(w_), 'by', (.020 - d_).max().round(3))
    # a hand is only a hand: what is left keeps its place, then come the new ones
    to = np.cumsum(~out) - 1; rest = ix[~out[ix].any(1)]; half = out[ix].any(1) & ~out[ix].all(1); assert not half.any(), (n, half.sum()); nf = J['fur'] // 3; fz = np.zeros(len(ix), bool); fz[:nf] = True; fz = fz[~out[ix].any(1)]; rest = to[rest]; a = a[~out]; b0 = len(a); ti = []
    for v, t in zip(new, tri): ti.append(t + b0); b0 += len(v)
    a = np.concatenate([a, *new]); ix = np.concatenate([*ti, rest[fz], rest[~fz]]); J['fur'] = int(sum(map(len, ti)) + fz.sum()) * 3; J['verts'], J['tris'] = len(a), len(ix); J['glove'] = 1; st = 2 if len(a) < 65536 else 4
    J['v'] = tight(a.tobytes(), 'v', 32); J['i'] = tight(ix.astype(f'<u{st}').tobytes(), 'i', st); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, 'off', int(out.sum()), 'on', len(V0) * 2, 'verts', len(a), 'tris', len(ix), flush=True)
