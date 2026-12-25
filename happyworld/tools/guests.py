"""The two who come late: Danny's scarf, his buttons and what the razor missed; and Button, who is an old dog.
usage: python tools/guests.py game/3d dani      once, after tools/dress.py
       python tools/guests.py game/3d button    builds the dog from nothing
Everything here is sewn into the same kind of file the six friends live in; bones 17 and 18 are the jaw, a third and two thirds of the way."""
import sys, json, base64, zlib
D, WHO = sys.argv[1], sys.argv[2:] or ['dani', 'button']; sys.argv = sys.argv[:1] + ['x']
from live import *
from pack import un as unz
from scipy.spatial import cKDTree
from heads import load, pieces, z_, thin, tidy, sheet, outward, outward_tube, shade, F
q16 = lambda x, s_: np.clip(np.round(np.asarray(x) / s_ * 32767), -32767, 32767).astype('<i2')
AMBER = dict(base=[.30, .115, .022], coat=.5, linked=False, metal=0, name='horn', rough=.3, sheen=0, spec=.3, sss=0)
def cat(L):   # several pieces as one
    L = [m for m in L if len(m['p'])]; k = np.cumsum([0] + [len(m['p']) for m in L]); o = {q: np.concatenate([m[q] for m in L]) for q in L[0] if q != 'i' and all(q in m for m in L)}; o['i'] = np.concatenate([m['i'] + s for m, s in zip(L, k)]); return o
def band(Q, up, w, t, ribs=9, deep=.010, C_=40, crease=None):
    """A strip of knitting laid along Q: up is where its width points, w and t half its width and thickness, ribs run along it. r holds where the wool lies when it is flat."""
    n = len(Q); T = norm(np.gradient(Q, axis=0)); up = norm(up - T * (up * T).sum(1, keepdims=True)); out = np.cross(T, up); a = np.linspace(0, 2 * np.pi, C_ + 1)[:-1]; x = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .62; y = np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .62; w, t = (np.broadcast_to(np.asarray(v, float), (n,))[:, None] for v in (w, t)); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))][:, None]
    rib = deep * (np.abs(np.cos(x * np.pi * ribs / 2)) ** .7 - .5) * np.sign(y) * (np.abs(y) > .5); s = x[None] * w; h = y[None] * t + rib[None]
    if crease is not None: h = h + crease(x[None], L)
    P = Q[:, None] + up[:, None] * s[..., None] + out[:, None] * h[..., None]; i = []
    j = np.arange(C_); jn = (j + 1) % C_; r = np.arange(n - 1)[:, None] * C_; i = np.concatenate([np.stack([r + j, r + C_ + j, r + jn], -1).reshape(-1, 3), np.stack([r + jn, r + C_ + j, r + C_ + jn], -1).reshape(-1, 3)])
    caps = [np.stack([np.full(C_ - 2, 0), np.arange(1, C_ - 1), np.arange(2, C_)], 1), np.stack([np.full(C_ - 2, 0), np.arange(2, C_), np.arange(1, C_ - 1)], 1) + (n - 1) * C_]; m = normals(dict(p=P.reshape(-1, 3), i=np.concatenate([i, *caps]))); flat = np.stack([np.where(y > 0, x, 2.2 - x)[None] * w, np.broadcast_to(L, (n, C_)), np.zeros((n, C_))], -1).reshape(-1, 3); m['r'] = flat; m['v'] = np.repeat(L[:, 0], C_)
    m = outward_tube(m, Q, C_); return m
def wrap(Q, up, out, W, H_, t=.016, Ko=52, Ki=16):
    """A strip of knitting wound round something and gathered as it goes: H_(s, L) is how its width lies in folds, s from edge to edge. r holds where the wool lies when it is flat."""
    n = len(Q); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; T = norm(np.gradient(Q, axis=0)); up = norm(up - T * (up * T).sum(1, keepdims=True)); o_ = np.cross(T, up); out = o_ * np.sign((o_ * out).sum(1))[:, None]; s = np.linspace(-1, 1, Ko); X = np.asarray(W, float)[:, None] * s; H = H_(s[None], L[:, None]); dX, dH = np.gradient(X, axis=1), np.gradient(H, axis=1); l = np.hypot(dX, dH); a = np.cumsum(l, 1); a -= a[:, Ko // 2:Ko // 2 + 1]; nx, nh = -dH / l, dX / l
    e = t * (np.sqrt(np.clip(1 - np.abs(s) ** 14, 0, 1)) + .55 * np.exp(-((np.abs(s) - .93) / .045) ** 2)); j = np.round(np.linspace(Ko - 1, 0, Ki)).astype(int); X2 = np.concatenate([X + nx * e, (X - nx * e)[:, j]], 1); H2 = np.concatenate([H + nh * e, (H - nh * e)[:, j]], 1); A = np.concatenate([a, a[:, j] + .9], 1); C_ = Ko + Ki; P = Q[:, None] + up[:, None] * X2[..., None] + out[:, None] * H2[..., None]
    q = np.arange(C_); qn = (q + 1) % C_; r = np.arange(n - 1)[:, None] * C_; i = np.concatenate([np.stack([r + q, r + C_ + q, r + qn], -1).reshape(-1, 3), np.stack([r + qn, r + C_ + q, r + C_ + qn], -1).reshape(-1, 3)]); m = normals(dict(p=P.reshape(-1, 3), i=i)); L2 = np.broadcast_to(L[:, None] - L[-1] / 2, (n, C_)); m['r'] = np.stack([A, L2, A * 0], -1).reshape(-1, 3); m['v'] = np.repeat(L, C_)
    side = (m['n'].reshape(n, C_, 3)[:, :Ko] * out[:, None]).sum(); return m if side > 0 else dict(m, i=m['i'][:, ::-1], n=-m['n'])
def button(c, N, r=.074, x=(1, 0, 0)):
    """Horn, turned on a lathe: a raised rim, a dish, four holes, and red thread through them crosswise. Returns horn, holes, thread."""
    N = norm(V(*N)); X = norm(V(*x) - N * (V(*x) @ N)); Y_ = np.cross(N, X); B = np.stack([X, Y_, N], 1); prof = np.array([[0, .012], [.40, .012], [.62, .017], [.78, .029], [.90, .031], [.98, .022], [1.0, .010], [.96, -.004], [.80, -.010]]) * V(r, 1); prof[:, 1] *= r / .074; a = np.linspace(0, 2 * np.pi, 41); g = sheet(np.stack([np.stack([np.cos(a) * q, np.sin(a) * q, a * 0 + z], 1) for q, z in prof])); g['p'] = g['p'] @ B.T + c; g = normals(dict(p=g['p'], i=g['i'])); g = outward(g, c - N * .05)
    holes = []; th = []; o = r * .23
    for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)): k = sphere(1.0, a=12, b=6, z0=0); holes.append(outward(normals(dict(p=(k['p'] * V(r * .115, r * .115, .003) + V(u * o, v * o, .0125 * r / .074)) @ B.T + c, i=k['i'])), c - N * .1))
    for (u, v), (e, f) in (((-1, -1), (1, 1)), ((1, -1), (-1, 1))):
        for s in (-.10, .10): t = np.linspace(-1, 1, 9); q = np.stack([(u + (e - u) * (t + 1) / 2) * o + s * r * .35 * v, (v + (f - v) * (t + 1) / 2) * o + s * r * .35 * u * -1, (.013 + .016 * np.sqrt(np.clip(1.02 - t * t, 0, 1)) + (.004 if u > 0 else 0)) * r / .074], 1) @ B.T + c; k = tube(q, .0052 * r / .074, 6); th.append(outward_tube(normals(dict(p=k['p'], i=k['i'])), q, 7 if len(k['p']) == 63 else 6))
    return g, cat(holes), cat(th)
def pack(J, a, ix, parts, S=None):
    """parts: p n i, and what is not said is taken as: c white, fur 0, st 0, r = p, ao 1, b [[1]], w [[1]]; m is a number in J['mats']."""
    B_ = [a]; I = [ix]; s0 = len(a)
    for q in parts:
        m = len(q['p']); b = np.zeros(m, F); b['p'] = q16(q['p'], 4); b['r'] = q16(q.get('r', q['p']), 4) if np.abs(q.get('r', q['p'])).max() < 4 else q16(np.mod(q['r'] + 3, 6) - 3, 4); b['st'] = q16(q.get('st', np.zeros(m)), 8); b['fur'] = q16(np.broadcast_to(q.get('fur', 0.), (m,)), 1); b['n'] = np.round(q['n'] * 127); b['m'] = q['m']; b['c'] = u8(np.sqrt(np.clip(np.broadcast_to(q.get('c', 1.), (m, 3)), 0, 1))) if 'c8' not in q else q['c8']; b['ao'] = u8(np.clip(q.get('ao', np.ones(m)), 0, 1)); bn = np.asarray(q['b']); w = np.asarray(q['w'], float); wi = np.floor(w / w.sum(1, keepdims=True) * 255).astype(int); wi[np.arange(m), w.argmax(1)] += 255 - wi.sum(1); b['b'][:, :bn.shape[1]] = bn; b['w'][:, :wi.shape[1]] = wi; B_.append(b); I.append(q['i'] + s0); s0 += m
    a = np.concatenate(B_); ix = np.concatenate(I); fr = a['fur'] / 32767.; hd = np.isin(a['b'][:, 0], (2, 3)); hid = hd & (a['ao'] < 22) & (a['p'][:, 1] / 32767 * 4 > .05) & (a['p'][:, 2] / 32767 * 4 < .45); pile = (fr > .025) & ~hid & (a['st'] / 32767. * 8 * fr < .7); fz = pile[ix].any(1); ix = np.concatenate([ix[fz], ix[~fz]]); J.update(verts=len(a), tris=len(ix), fur=int(fz.sum()) * 3, v=z_(a.tobytes()), i=z_(ix.astype('<u2' if len(a) < 65536 else '<u4').tobytes())); return a, ix
def strands(J, P, c, hw, bone, kind, ao):
    """Yarn, sewn on afterwards: P in the space of its bone, n x k x 3."""
    K = J['knots']; P = resample(P, K)[0]; n = len(P); hs = np.concatenate([q16(P, 4), q16(np.broadcast_to(ao, (n, K))[..., None], 1)], 2); hc = np.concatenate([u8(np.sqrt(np.clip(np.broadcast_to(c, (n, 3)), 0, 1))), u8(np.broadcast_to(hw, (n,))[:, None] / .064)], 1); hb = np.stack([np.broadcast_to(bone, (n,)), np.broadcast_to(kind, (n,))], 1).astype('u1')
    for k, v in (('hs', hs), ('hc', hc), ('hb', hb)): J[k] = z_(unz(J[k]) + np.ascontiguousarray(v).tobytes())
    J['strands'] += n
def dani(J, a, ix):
    """His mother knitted the scarf out of the same wool as the hat. The coat has lost a button; the dog wears it."""
    g = np.random.default_rng(21); names = [m['name'] for m in J['mats']]; P = a['p'] / 32767. * 4; body = ~np.isin(a['b'][:, 0], (2, 3)); coat = body & np.isin(a['m'], [names.index(k) for k in ('melton', 'jumper', 'scrap')]); T = cKDTree(P[coat][:, :2] * 1.0); Z = P[coat][:, 2]
    def front(x, y, r=.07): return np.array([Z[k].max() if len(k) else .45 for k in T.query_ball_point(np.stack([x, y], 1), r)])
    RED = V(.235, .012, .015); mk = len(J['mats']); J['mats'] += [dict(base=[.8] * 3, bump=.075, cloth='knitted_fleece', coat=0, con=1.0, linked=True, metal=0, name='scarf', rough=.9, scale=.46, sheen=.25, spec=.2, sss=0, tint=[float(v) for v in RED], uv=1), dict(AMBER), dict(base=[.50, .040, .035], coat=0, linked=False, metal=0, name='thread', rough=.8, sheen=0, spec=.25, sss=0)]
    parts = []; soft = lambda n, k, s: np.stack([np.interp(np.linspace(0, 1, n), np.linspace(0, 1, k), np.random.default_rng(s + j).normal(0, 1, k)) for j in range(3)], 1)
    # twice round the neck, loosely, the way it is done in the dark
    n = 210; f = np.linspace(0, 1, n); an = -1.5 + f * 6.283 * 2.02; over = ss(.40, .58, f); fr = np.maximum(np.cos(an), 0); tuck = ss(.90, 1.0, f) + ss(.07, 0, f); R_ = .505 + .046 * over - .004 * fr + .010 * soft(n, 15, 3)[:, 0] - .15 * tuck; y = 2.440 + .100 * over - (.066 - .020 * over) * np.cos(an) + .012 * soft(n, 13, 5)[:, 1]; Q = np.stack([np.sin(an) * R_, y, .055 + np.cos(an) * R_], 1); out = norm(Q * V(1, 0, 1) - V(0, 0, .055)); lean = .42 - .30 * over + .10 * soft(n, 11, 8)[:, 2]; up = V(0, 1, 0) * np.cos(lean)[:, None] - out * np.sin(lean)[:, None]
    # gathered as it is wound: three or four soft folds that wander from one edge to the other
    def folds(x, L): ph = .85 * L + .9 * np.sin(1.25 * L + .4) + .5 * np.sin(2.9 * L); A = .030 + .010 * np.sin(1.9 * L + 1.) + .006 * np.sin(4.7 * L); cusp = lambda a: 1.75 * np.sqrt(np.abs(np.sin(a)) + .012) - 1.; return A * cusp(np.pi * 1.45 * x + ph) + .013 * cusp(np.pi * 2.7 * x - 1.4 * ph + .7 * np.sin(2.3 * L)) * np.sin(1.3 * L + .8 + x) + .034 * (1 - x * x) - .040 * np.abs(x) ** 5
    w = .142 + .014 * soft(n, 18, 11)[:, 0] - .050 * tuck; parts.append(('roll', wrap(Q, up, out, w, folds)))
    # one end comes from under it and falls down the front, the other is shorter and slips behind the first
    ends = []
    for k, (x0, x1, y0, y1, w0, w1, gap) in enumerate(((-.120, -.300, 2.50, 1.20, .100, .150, .052), (.075, .115, 2.50, 1.70, .090, .140, .034))):
        n = 58; f = np.linspace(0, 1, n); x = x0 + (x1 - x0) * f ** .8 + .016 * np.sin(f * 6 + k) + .010 * np.sin(f * 13 + 2 * k); y = y0 + (y1 - y0) * f; z = front(x, y, .12) + gap; z = np.convolve(np.pad(z, 8, 'edge'), np.ones(17) / 17, 'valid'); z = z + (.505 - z) * ss(2.30, 2.44, y) + .012 * np.sin(f * 11 + k * 2); Q = np.stack([x, y, z], 1); t = f * 2 - 1; up = norm(V(1, 0, 0) + V(0, 0, 1) * (-.22 * np.sign(x1 - x0 + .01) * (1 - f) - .10 * np.sin(f * 5 + k))[:, None]); wd = (w0 + (w1 - w0) * ss(0, .45, f)) * (1 + .035 * np.sin(f * 17 + 3 * k) + .025 * np.sin(f * 29 + k)); m = wrap(Q, up, V(0, 0, 1) * np.ones((n, 1)), wd, lambda x_, L: (.034 * np.exp(-(L / .42) ** 2) + .009 + .006 * np.sin(L * 5 + k)) * np.sin(x_ * (4.4 - 1.2 * np.minimum(L, 1)) + L * 2.3 + k * 1.7) - .016 * np.abs(x_) ** 6 * (1 + np.sin(L * 9 + 2 * k)), t=.0165, Ko=30, Ki=12); parts.append((f'end{k}', m)); ends.append((Q, up, wd, k))
    # the ends are finished with a fringe: a knot, and five pieces of the same yarn
    FR = []; knots = []
    for Q, up, wd, k in ends:
        T_ = norm(Q[-1] - Q[-3]); u_ = norm(up[-1] - T_ * (up[-1] @ T_)); o_ = np.cross(T_, u_); o_ = o_ * np.sign(o_[2])
        for x in np.linspace(-.92, .92, 11):
            c = Q[-1] + u_ * x * wd[-1] + T_ * .012; kn = sphere(1.0, a=12, b=8); knots.append(outward(normals(dict(p=c + (kn['p'] * V(.0185, .0225, .0185)) @ np.stack([u_, T_, o_]), i=kn['i'])), c)); m = 6; e = g.normal(0, 1, (m, 3)); t = np.linspace(0, 1, 14)[None, :, None]; L = g.uniform(.13, .185, (m, 1, 1)); d = norm(T_ + u_ * e[:, :1] * .13 + o_ * (.10 + .10 * e[:, 1:2]) + V(0, -.25, 0)); p = c + e[:, None] * .006 + d[:, None] * L * t + (u_ * e[:, 2:3] * .05)[:, None] * t * t * L * 2 + o_ * .012 * np.sin(t * g.uniform(2, 5, (m, 1, 1))); FR.append(p)
    kn = cat(knots); parts.append(('knots', dict(kn, r=kn['p'], v=np.zeros(len(kn['p'])))))
    # buttons: on the edge of the coat; the third is missing, and the last one is not a brother of the others
    _k = pieces(a, ix); CO = coat & (a['m'] == names.index('melton')) & (P[:, 2] > .2) & (P[:, 0] > .05) & (np.bincount(_k)[_k] > 3000); bt = []; th = []; ho = []
    for y in (2.02, 1.64, 1.26, .90):
        e = P[CO & (np.abs(P[:, 1] - y) < .05)]; x = e[:, 0].min() + (.145 if y > 2 else .105); nr = CO & (np.abs(P[:, 1] - y) < .09) & (np.abs(P[:, 0] - x) < .08) & (a['n'][:, 2] > 40); N = norm(np.median(a['n'][nr] / 127., 0)); c = V(x, y, np.median(P[nr][:, 2] + ((P[nr][:, 0] - x) * N[0] + (P[nr][:, 1] - y) * N[1]) / N[2])) + N * .020
        if y == 1.64: continue   # torn off, cloth and all; hence the patch
        b, h, t = button(c, N, .088, (1, .2 * np.sin(y * 9), 0)); bt.append(b); ho.append(h); th.append(t)
    sit = np.concatenate([q['p'] for _, q in parts[:1]]); tr = [parts[0][1], parts[1][1], parts[2][1]]; C_ = V(*J['C']); hd = np.isin(a['b'][:, 0], (2, 3)); W = P.copy(); W[hd] = P[hd] @ plan('dani')[2].T + C_
    new = [dict(m, m=mk, tag=t) for t, m in parts] + [dict(cat(bt), m=mk + 1, tag='button'), dict(cat(ho), m=names.index('mouth'), tag='holes', c=.010), dict(cat(th), m=mk + 2, tag='stitch')]
    V0 = [W]; I0 = [ix]; s0 = len(W)
    for q in new[:4]: V0.append(q['p']); I0.append(q['i'] + s0); s0 += len(q['p'])
    tris = (np.concatenate(V0), np.concatenate(I0))
    for q in new:
        q['ao'] = np.clip(.10 + .90 * shade(q['p'], q['n'], tris, None, 48, 1.1), 0, 1); y = q['p'][:, 1]; ch = ss(.55, 1.95, y); nk = ss(2.30, 2.62, y) * .42 if q['tag'] == 'roll' else ss(2.25, 2.55, y) * .30; q['b'] = np.tile([0, 1, 12], (len(y), 1)); q['w'] = np.stack([(1 - ch), ch * (1 - nk), nk * ch], 1)
        if q['m'] == mk: v = q['v']; r_ = q['r']; fade = .10 + .30 * np.clip(noise(r_ * V(3, 2, 3), 1.0, 5), 0, 1) + .25 * (np.abs(np.abs(r_[:, 0]) - .14) < .02); dirt = .25 * np.clip(-noise(r_ * V(3, 2, 3), 1.0, 5), 0, 1); q['c8'] = np.stack([255 - fade * 255, 255 - dirt * 255, v * 0 + 255], 1).clip(0, 255).astype('u1')
    # what lies under the scarf no longer sees the sky
    near = body & (P[:, 1] > .9) & (cKDTree(np.concatenate([q['p'] for q in new[:3]])).query(P)[0] < .45); st_ = cat([dict(p=q['p'], i=q['i']) for q in new[:3]]); f_ = shade(P[near], a['n'][near] / 127., (st_['p'], st_['i']), None, 40, .9); a['ao'][near] = (a['ao'][near] * np.clip(f_, .06, 1)).astype('u1')
    top = body & (a['m'] == 0) & (np.hypot(P[:, 0], P[:, 2]) < .45) & (P[:, 1] > 2.35); hx = hd[ix].all(1); q_ = np.concatenate([W, new[0]['p']]), np.concatenate([ix[hx], new[0]['i'] + len(W)]); a['ao'][top] = np.minimum(a['ao'][top], u8(np.clip(shade(P[top], a['n'][top] / 127., q_, None, 48, 1.1) * .9, .02, 1)))   # and the neck is in the dark between the chin and the wool
    # ten years, and he shaves when he remembers: dark flock dabbed round the mouth, thicker on the chin
    H, _, R, gg = __import__('heads').cutting('dani'); k = pieces(a, ix); sk = np.flatnonzero((a['m'] == 0) & hd & (np.bincount(k)[k] > 5000) & (a['st'] == 0)); p = P[sk]; x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; gp = H.gape(p); up_, lo = H.lens(p[:, 0]); jaw = ss(H.my + .02, H.my - .16, y - .38 * np.maximum(x - .30, 0)) * ss(-.25, .12, z); lip = np.exp(-((y - (H.my + .105 - .05 * (x / .4) ** 2)) / .062) ** 2) * ss(.46, .30, x) * ss(.2, .5, z); side_ = np.exp(-((x - .66) / .10) ** 2) * ss(.12, -.12, y) * ss(-.12, .10, z) * .8; mask = np.maximum.reduce([jaw, lip, side_]) * (.80 + .34 * noise(p, 5, 7) + .30 * noise(p, 16, 9)) * ss(.004, .050, gp); mask = np.clip(mask, 0, 1) * .68; c = (a['c'][sk] / 255.) ** 2; c = c * (1 - mask[:, None]) + V(.030, .036, .085) * mask[:, None]; a['c'][sk] = u8(np.sqrt(c))
    print('scarf', len(new[0]['p']), 'shadowed', int(near.sum()), 'stubble', int((mask > .2).sum()))
    a, ix = pack(J, a, ix, new); Fr = np.concatenate(FR); sh = np.linspace(.62, .92, 14); strands(J, Fr, RED * g.uniform(.8, 1.35, (len(Fr), 1)) * V(1.15, 1.2, 1.2), g.uniform(.0125, .0165, len(Fr)), 1, 16 + 32 + g.integers(0, 4, len(Fr)), .80)
    return a, ix
if __name__ == '__main__':
    for n in WHO:
        f = f'{D}/{n}.json'; J = json.load(open(f)); assert not J.get('guest'), 'finished already'; a, ix = load(J); a, ix = globals()[n](J, a, ix); J['guest'] = True; json.dump(J, open(f, 'w')); print(n, 'verts', len(a), 'tris', len(ix), 'strands', J['strands'], 'mats', len(J['mats']), flush=True)
