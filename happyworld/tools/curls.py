"""Lucy's hair: carded wool set on rods and brushed out once. Called by wig.py.
A lock is a rounded handful, all of it of one mind. It starts at the parting, lies on the head in waves, and where it leaves the head it hangs in rings.
In the photograph every ring can be told from its neighbours, because two curls cannot be in one place: here the locks are laid first as plain lines,
pushed apart until there is room for each, and only then waved and wound."""
import numpy as np
from scipy.spatial import cKDTree
from heads import V, norm, ss, grad, onto, noise, resample
SK, KN = 40, 150   # bends in the line a lock follows, and in the wool wound along it
high = lambda q: .775 - .62 * np.maximum(np.abs(q[:, 0]) - .06, 0) ** 1.35   # the edge of the forehead, measured on the photograph
def edge(H, p):
    """How far above the edge of the forehead, and which way that is."""
    x = np.maximum(np.abs(p[:, 0]) - .06, 0); g = np.stack([.837 * x ** .35 * np.sign(p[:, 0]), x * 0 + 1, x * 0], 1); n = norm(grad(H.shell, p)); return p[:, 1] - high(p), norm(g - n * (g * n).sum(1, keepdims=True))
def spot(H, x, y):
    """The place on the front of the head that is this far across and this high."""
    lo, hi = np.zeros(len(x)), np.full(len(x), 1.3)
    for _ in range(24): z = (lo + hi) / 2; in_ = H.shell(np.stack([x, y, z], 1)) < 0; lo, hi = np.where(in_, z, lo), np.where(in_, hi, z)
    return np.stack([x, y, lo], 1)
class Locks:
    def __init__(s): s.all = []
    def add(s, Q, side, L, leave, lift, k, tone, wide=(.02, .10), rim=-1., dark=1., gap=.118, cut=-.95, fat=1.):
        m = len(Q); f = lambda v: np.broadcast_to(np.asarray(v, float), (m,)).copy(); s.all.append(dict(Q=Q, side=f(side), L0=f(L[0]), L1=f(L[1]), a0=f(leave[0]), a1=f(leave[1]), lift=f(lift), k=f(k), tone=f(tone), w0=f(wide[0]), w1=f(wide[1]), rim=f(rim), dark=f(dark), gap=f(gap), cut=f(cut), fat=f(fat)))
    def get(s): return {k: np.concatenate([a[k] for a in s.all]) for k in s.all[0]}
def lay(H, A, g):
    """The line each lock follows: with the head as long as it lies on it, then straight down."""
    Q, sd = A['Q'], A['side'][:, None]; m = len(Q); u = lambda a, b: a + (b - a) * g.random(m); bk = lambda p: ss(.12, -.30, p[:, 2:3]); L = u(A['L0'], A['L1']); at = u(A['a0'], A['a1']) * (1 - .30 * bk(Q)[:, 0] * (A['a0'] < 2)); out = u(A['w0'], A['w1'])[:, None]; rim = A['rim'][:, None]; fl = np.stack([noise(Q, 1.7, 21 + i) for i in range(3)], 1) + g.normal(0, .10, (m, 3))
    def way(p):
        v = norm(sd * V(1, 0, 0) * np.clip(1.95 - np.abs(p[:, :1]) * 2.6, .06, 2) * (1 - .80 * bk(p)) + V(0, -.75, 0) + V(0, 0, -.85) * bk(p) * ss(.35, .80, p[:, 1:2]) + fl * .24 * (1 + .9 * bk(p)) + V(0, 0, -.30) * (p[:, 2:] < .3) * (1 - bk(p)))
        f, up = edge(H, p); front = (ss(.02, .22, p[:, 2]) * ss(.78, .62, np.abs(p[:, 0])))[:, None]; f = f[:, None]
        a = norm(np.cross(norm(grad(H.shell, p)), up)); a = a * np.sign(a[:, :1]) * sd; along = norm(v * (1 - front) + front * (a - up * ((f - rim) * 5 + .10 * fl[:, :1])))   # one that runs along the edge of the forehead, this far above it
        free = norm(v - up * np.minimum((v * up).sum(1, keepdims=True), 0) * front * ss(.18, .04, f) + up * np.maximum(.04 - f, 0) * 4 * front)   # and nothing else falls into the face either
        return np.where(rim > -.5, along, free)
    N = norm(grad(H.shell, Q)); p = Q - N * .015; d = norm(N * .8 + way(Q) * .6); G, on_ = [p.copy()], [np.zeros(m)]; lift = A['lift'][:, None]
    for a in range(1, SK):
        t = a / (SK - 1); on = ss(at - .04, at + .16, t)[:, None]; n = norm(grad(H.shell, p)); f = way(p); f = f - n * (f * n).sum(1, keepdims=True) * .55
        d = norm(d * .55 + f * .6 * (1 - on) + V(0, -1, 0) * (.24 * t * (rim < -.5) + .75 * on) + norm(V(1, 0, 1) * p + 1e-6) * out * on + g.normal(0, .035, (m, 3))); p = p + d * (L / (SK - 1))[:, None]; need = lift * min(1, t * 6 + .1) * (1 - on) + (lift * .7 + .055) * on; p = p + n * np.maximum(need - H.shell(p)[:, None], 0); G.append(p.copy()); on_.append(on[:, 0])
    return np.stack(G, 1), np.stack(on_, 1), L, at
def room(H, G, on, L, gap, lift, turns=36):
    """Two curls cannot be in one place."""
    m = len(G); G = G.copy(); own = np.repeat(np.arange(m), SK); w = on.ravel(); r = gap[own] * (.40 + .60 * w); seg = (L / (SK - 1))[:, None]; o0 = None
    for it in range(turns):
        p = G.reshape(-1, 3); ij = cKDTree(p).query_pairs(r.max(), output_type='ndarray'); i, j = ij[own[ij[:, 0]] != own[ij[:, 1]]].T; d = (p[i] - p[j]) * V(1, .35, 1); l = np.linalg.norm(d, axis=1) + 1e-6; need = (r[i] + r[j]) / 2; k = l < need; i, j, d, l, need = i[k], j[k], d[k], l[k], need[k]; push = d / l[:, None] * ((need - l) * .5)[:, None]
        D, c = np.zeros_like(p), np.zeros(len(p)) + 1e-6; np.add.at(D, i, push); np.add.at(D, j, -push); np.add.at(c, i, 1); np.add.at(c, j, 1); D = (D / np.sqrt(c)[:, None]).reshape(G.shape)
        for _ in range(3): D[:, 1:-1] = (D[:, :-2] + 2 * D[:, 1:-1] + D[:, 2:]) / 4; D[:, -1] = (D[:, -1] + D[:, -2]) / 2
        D[:, 0] = 0; G = G + D * .8; q = G.reshape(-1, 3); h = H.shell(q); n = norm(grad(H.shell, q)); low = (np.repeat(lift[:, None], SK, 1) * (.55 + .15 * on) + .040 * on).ravel() * np.minimum(np.tile(np.arange(SK), m) / 6., 1); top = np.repeat(lift[:, None], SK, 1).ravel() * 1.15 + .035 + 9 * w; q = q + n * (np.maximum(low - h, 0) - np.maximum(h - top, 0))[:, None]; G = q.reshape(G.shape)
        for a in range(1, SK): G[:, a] = G[:, a - 1] + norm(G[:, a] - G[:, a - 1]) * seg   # wool does not stretch
        if o0 is None: o0 = len(i)
    print('locks', m, 'crowded', o0, '->', len(i)); return G
def wind(H, A, G, L, at, seed, hw, rad=(.076, .060), pitch=(.175, .225), band=.0255, half=.038, wave=.027, wl=.21):
    """The wool along those lines: light where it comes forward and dark where it goes behind."""
    g = np.random.default_rng(seed); m = len(G); k_ = A['k'].astype(int); full = ((A['lift'] > .03) & (A['a0'] < 2)).astype(int); i = np.repeat(np.arange(m), k_ + full); q = len(i); jj = np.concatenate([np.arange(k) for k in k_ + full]); kk = k_[i]; core = (jj == kk)[:, None, None]; j = ((jj + .5) / kk * 2 - 1)[:, None, None] * ~core;   # the last one of a lock that hangs in rings runs through the middle of it, so that it is a round handful and not a sheaf of strips
    u = lambda a, b, n=m: g.uniform(a, b, (n, 1, 1)); t = np.linspace(0, 1, KN)[None, :, None]; G = resample(G, KN)[0]; stray = ((jj == 0) & (g.random(q) < .40))[:, None, None]
    s = t * L[i][:, None, None]; T = norm(np.gradient(G, axis=1)); o = norm(G - V(0, .05, -.05)); q1 = norm(np.cross(T, o)); q2 = np.cross(q1, T); T, q1, q2, G = T[i], q1[i], q2[i], G[i]; round_ = (1 - j * j) * ~core; at = at[i][:, None, None]; e = ss(at - .05, at + .12, t); near = 1 - .5 * ss(at - .30, at, t)
    ph = 2.2 * noise(A['Q'], 1.1, 61)[:, None, None] + g.normal(0, .85, (m, 1, 1)); w = 6.283 * s / (wl * (1 + .10 * g.normal(0, 1, (m, 1, 1))))[i] + ph[i] + g.normal(0, .07, (q, 1, 1)); up = np.minimum(t * 6, 1); flat = G + q1 * (j * half * near + np.sin(w) * wave * up) + q2 * (np.cos(w) * wave * .72 * up + .55 * half * round_ + g.normal(0, .005, (q, 1, 1)) + .010)
    go = np.maximum(s - (at - .05) * L[i][:, None, None], 0); far = np.clip(go / .8, 0, 1); pt = u(*pitch)[i] * (1 - .14 * far); hd = np.where(g.random((m, 1, 1))[i] < .14, -1, 1) * np.where(G[:, -1:, :1] < 0, -1, 1); end = ss(.82, 1.0, t)
    th = u(0, 6.3)[i] + 6.283 * go / pt * (1 + .10 * np.sin(go * u(3, 8)[i] + u(0, 6.3)[i])) + g.normal(0, .05, (q, 1, 1)) + stray * g.normal(0, 1.1, (q, 1, 1)) * far + 2.6 * end ** 2; R = (rad[0] + (rad[1] - rad[0]) * far) * u(.88, 1.14)[i] * (1 + .10 * np.sin(t * u(4, 9)[i] + u(0, 6.3)[i])) * (1 + stray * .30) * (1 - .45 * end); sway = u(.010, .030)[i] * np.sin(s * u(3, 7)[i] + u(0, 6.3)[i]); out = q1 * np.cos(th * hd) + q2 * np.sin(th * hd)   # the end is wound tighter than the rest and closes on itself
    mid = G + out * R + q1 * sway; n2 = np.cross(norm(np.gradient(mid, axis=1)), out); be = 6.283 * jj[:, None, None] / kk[:, None, None] + u(0, 6.3)[i] + 1.6 * go + g.normal(0, .25, (q, 1, 1)); r = ~core * band * np.sqrt(kk[:, None, None] / 9.) * g.uniform(.50, 1.08, (q, 1, 1)) * (1 - .55 * ss(.72, 1.0, t)); side = out * np.cos(be) + n2 * np.sin(be); P = flat * (1 - e) + (mid + side * r) * e + g.normal(0, 1, (q, 1, 3)) * .006 * t ** 2
    E = norm(q2 + V(0, .35, .9) * ss(-.75, -.05, G[..., 2:3])); f1, f2 = (out * E).sum(2, keepdims=True), (side * E).sum(2, keepdims=True); dim = (.70 + .30 * round_) * (.84 + .20 * np.cos(w)) * (1 - e) + (.27 + .83 * ss(-.80, .70, f1)) * (.54 + .52 * ss(-.8, .9, f2)) * e; n_ = P.shape; p = P.reshape(-1, 3); P = (p + norm(grad(H.shell, p)) * np.maximum(.020 - H.shell(p), 0)[:, None]).reshape(n_)
    return P, (dim * A['dark'][i][:, None, None])[..., 0], i, stray[:, 0, 0] * 1. - core[:, 0, 0]
def curls(H, g_, line, hw=(.0115, .0168), seed=7):
    """Returns the strands, how light each bend of them is, which lock each belongs to, and the tone and width of every one."""
    g = np.random.default_rng(seed); ex, ey, er = g_['ex'], g_['ey'], g_['er']; bound = lambda q: np.where((q[:, 2] > .05) & (np.abs(q[:, 0]) < .70), np.minimum(line(q), q[:, 1] - high(q)), line(q)); A = Locks()
    def scalp(keep, gap, sd):   # sewn on at even distances, never two in one place
        Q, _ = H.scalp(keep, 2600, sd); sel = []
        for i in np.random.default_rng(sd).permutation(len(Q)):
            if not sel or np.linalg.norm(Q[sel] - Q[i], axis=1).min() > gap: sel.append(i)
        return Q[sel]
    def parting(m, off, sd):   # one after another along the parting, from the forehead over the crown and down the back
        r = np.random.default_rng(sd); a = np.clip((np.arange(m) + off + r.uniform(-.2, .2, m)) / m, 0, 1); z = a ** 1.1; an = -.02 + z * 2.45; q = onto(H.shell, np.stack([r.uniform(.012, .034, m), np.cos(an) * .95 + .02, .30 - np.sin(an) * .95 + .10 * (1 - z)], 1), 30); return q[bound(q) > .015]
    q = scalp(lambda q: bound(q) > .02, .062, 5); A.add(q, np.where(q[:, 0] + .03 * noise(q, 3.5, 41) > 0, 1, -1), (.50, .86), (3, 4), .006, 2, .72, dark=.70, gap=.03, fat=2.7)   # what lies on the head under all the rest
    for c, m, lift, tone in ((.018, 1, .018, 1.0), (.052, 2, .045, 1.06), (.085, 2, .075, 1.02)):   # along the edge of the forehead: from the parting to both sides, thick, in waves, and rings at the temples
        for s in (-1, 1): x = s * (.014 + .014 * np.arange(m)); A.add(spot(H, x, high(np.zeros((m, 3))) + c + .012 * np.arange(m)), s, (1.10, 1.32), (.58, .66), lift, 9, tone, rim=c + .014 * np.arange(m), gap=.10)
    for m, off, sd, lift, tone, L in ((15, .5, 29, .075, .90, (1.10, 1.50)), (14, .0, 43, .150, 1.0, (1.20, 1.62)), (12, .6, 61, .225, 1.07, (1.30, 1.70))):
        for s in (-1, 1): q = parting(m, off, sd + s) * V(s, 1, 1); A.add(q, s, L, (.40, .60), lift, 9, tone, wide=(.03, .16))
    side = lambda x, y, z=9., z0=-9.: (lambda q: (bound(q) > .03) & (np.abs(q[:, 0]) > x) & (q[:, 1] > y) & (q[:, 2] < z) & (q[:, 2] > z0))
    q = scalp(side(.34, -.10), .150, 17); A.add(q, np.sign(q[:, 0]), (.85, 1.25), (.05, .16), .045, 6, .86, dark=.72)
    q = scalp(side(.44, -.25), .230, 23); A.add(q, np.sign(q[:, 0]), (.80, 1.20), (.05, .14), .210, 9, 1.04, wide=(.08, .30))
    q = scalp(lambda q: (line(q) > .02) & (q[:, 2] < -.20) & (q[:, 1] > -.35) & (np.abs(q[:, 0]) < .60), .165, 31); A.add(q, np.where(q[:, 0] > 0, 1, -1), (.62, 1.05), (.10, .40), .080, 8, .98)   # the back of the head
    A = A.get(); G, on, L, at = lay(H, A, g); G = room(H, G, on, L, A['gap'], A['lift']); Q = scalp(lambda q: bound(q) > .10, .045, 71); N = norm(grad(H.shell, Q))
    for a in range(3):   # where they have moved apart so far that one sees the cap, one more is sewn in
        big = A['lift'] > .03; q = G[big].reshape(-1, 3); near = cKDTree(q).query_ball_point(Q, .42); far = np.full(len(Q), .42)
        for i, k in enumerate(near):
            d = q[k] - Q[i]; h = d @ N[i]; d = np.linalg.norm(d - h[:, None] * N[i], axis=1)[(h > .01) & (h < .40)]
            if len(d): far[i] = d.min()
        sel, r = [], far.copy()
        while r.max() > .098: i = int(r.argmax()); sel.append(i); r[np.linalg.norm(Q - Q[i], axis=1) < .20] = 0
        print('bare places', len(sel), 'widest', far.max().round(3))
        if not sel: break
        B = Locks(); q = Q[sel]; B.add(q, np.where(q[:, 0] > 0, 1, -1), (.70, 1.05), (.22, .45), .085, 8, .98); B = B.get(); G2, on2, L2, at2 = lay(H, B, np.random.default_rng(seed + 50 + a)); A = {k: np.concatenate([A[k], B[k]]) for k in A}; G, on, L, at = (np.concatenate(x) for x in ((G, G2), (on, on2), (L, L2), (at, at2))); G = room(H, G, on, L, A['gap'], A['lift'], 14)
    def seen(P, i):   # what would hang over the eyes and the brows, or into the forehead
        f = P[..., 1] - high(P.reshape(-1, 3)).reshape(P.shape[:2]); x, y, j = np.abs(P[..., 0]), P[..., 1], i[:, None]; return (P[..., 2] > .15) & (((x < ex + er * (1.62 + .3 * np.sin(j * 2.7))) & (y < ey + er * (2.15 + .30 * np.sin(j * 1.9)))) | ((x < .60 + .03 * np.sin(j * 2.3)) & (f < -.050 - .020 * np.sin(j * 1.3))))
    P, dim, i, stray = wind(H, A, G, L, at, seed + 1000, hw); b = seen(P, i) | (P[..., 1] < (A['cut'][i] + .07 * np.sin(i * 3.1))[:, None]); first = np.where(b.any(1), b.argmax(1), KN) / KN; tc = np.array([np.sort(first[i == a])[min(1, int(A['k'][a]) - 1)] for a in range(len(G))]) - .015; gone = tc < .30; short = (tc < .97) & ~gone
    if short.any():   # too long for where it hangs: a shorter one, with an end of its own, and not one that has been snipped
        for a in np.flatnonzero(short): x = np.linspace(0, tc[a] * (SK - 1), SK); f = np.minimum(x.astype(int), SK - 2); w = (x - f)[:, None]; G[a] = G[a, f] * (1 - w) + G[a, f + 1] * w
        s0 = np.where(short, tc, 1.); L = L * s0; at = np.where(short & (at < 2), np.minimum(at / s0, .62), at); P, dim, i, stray = wind(H, A, G, L, at, seed + 1000, hw)
    n = np.arange(len(P))[:, None]; b = seen(P, i); k0 = np.where(b.any(1), b.argmax(1), KN) * np.where(b.any(1), 1, g.uniform(.94, 1., len(P))); x = np.linspace(0, 1, KN)[None] * (np.maximum(k0, 2) - 1)[:, None]; f = np.minimum(x.astype(int), KN - 2); P = P[n, f] * (1 - (x - f))[..., None] + P[n, f + 1] * (x - f)[..., None]; dim = np.take_along_axis(dim, f, 1); ok = ~gone[i] & (k0 > 27) & (np.linalg.norm(np.diff(P, axis=1), axis=2).sum(1) > .26)
    print('curls: strands', int(ok.sum()), 'shortened', int(short.sum()), 'left out', int(gone.sum()), 'snipped', int((b.any(1) & ok).sum())); return P[ok], dim[ok], i[ok], A['tone'][i][ok], (np.where(stray > 0, .6, np.where(stray < 0, 2.0, 1.)) * A['fat'][i] * g.uniform(*hw, len(P)))[ok]

def blossom(R, seed, petal, inner, heart):
    """A flower cut out of felt: five petals, five smaller ones between them, and a knot of wool sewn through the middle. Lies in the plane z = 0. Returns points, normals, triangles, dye and shade."""
    g = np.random.default_rng(seed); P, T, C, A = [], [], [], []; nu, nv = 7, 6; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); q = (np.arange(nv - 1)[:, None] * nu + np.arange(nu - 1)[None]).ravel(); face = np.concatenate([np.stack([q, q + 1, q + nu], 1), np.stack([q + 1, q + nu + 1, q + nu], 1)]); n0 = 0
    def leaf(an, r, lift, dye, cup):
        nonlocal n0
        v = 1 - (1 - W) ** 1.6; x = r * (.12 + .88 * v); w = r * (.44 * np.sqrt(np.clip(1 - ((v - .56) / .56) ** 2, 0, 1)) * (v > .56) + (.13 + .31 * ss(0, .56, v)) * (v <= .56)); x = x - r * .05 * np.exp(-(U / .3) ** 2) * v ** 3; y = U * w; tw = g.normal(0, .10); edge_ = np.maximum(np.abs(U), np.abs(W * 2 - 1)); thick = .055 * R * np.sqrt(np.clip(1 - edge_ ** 5, 0, 1)); z = lift * R + cup * R * v ** 2 + .10 * R * U ** 2 * W + .035 * R * np.sin(U * 2.4 + W * 3 + g.uniform(0, 6)) * W + tw * y
        for s in (1, -1): p = np.stack([x * np.cos(an) - y * np.sin(an), x * np.sin(an) + y * np.cos(an), z + s * thick], -1).reshape(-1, 3); P.append(p); T.append((face if s > 0 else face[:, ::-1]) + n0); n0 += len(p); C.append((V(*dye) * (.80 + .30 * v[..., None] ** 1.5 + .08 * edge_[..., None] ** 4)).reshape(-1, 3)); A.append((.42 + .55 * W).ravel() if s > 0 else np.full(U.size, .30))
    a0 = g.uniform(0, 6.3)
    for k in range(5): leaf(a0 + k * 1.2566 + g.normal(0, .07), R * g.uniform(.94, 1.06), .02, petal, .14)
    for k in range(5): leaf(a0 + .628 + k * 1.2566 + g.normal(0, .08), R * g.uniform(.58, .68), .11, inner, .26)
    a, b = np.meshgrid(np.linspace(0, np.pi, 9), np.linspace(0, 2 * np.pi, 13)[:-1], indexing='ij'); s = np.stack([np.sin(a) * np.cos(b), np.sin(a) * np.sin(b), np.cos(a)], -1).reshape(-1, 3); i = (np.arange(8)[:, None] * 12 + np.arange(12)[None]).ravel(); j = (np.arange(8)[:, None] * 12 + (np.arange(12) + 1)[None] % 12).ravel(); P.append(s * V(.25, .25, .19) * R * (1 + .06 * np.sin(s[:, :1] * 9) * np.sin(s[:, 1:2] * 8)) + V(0, 0, .26 * R)); T.append(np.concatenate([np.stack([i, i + 12, j], 1), np.stack([j, i + 12, j + 12], 1)]) + n0); C.append(np.broadcast_to(V(*heart), s.shape) * (.85 + .2 * s[:, 2:])); A.append(.62 + .36 * s[:, 2])
    P, T, C, A = map(np.concatenate, (P, T, C, A)); keep = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) > 1e-10; T = T[keep]; _, m = np.unique(np.round(P, 5), axis=0, return_inverse=True); m = m.ravel(); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros((m.max() + 1, 3))
    for k in range(3): np.add.at(N, m[T[:, k]], f)
    return P, norm(N[m] + 1e-12), T, np.clip(C, 0, 1), np.clip(A, 0, 1)
