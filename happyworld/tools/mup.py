"""Television hand puppets: fleece over foam, a mouth that splits the head in two, ping-pong eyes, a real wig, real clothes.
Everything is in final units about the head's own middle, then moved to C. The mouth is modelled wide open; the jaw bone shuts it."""
from human import *

class Mup:
    """w,h,d: half sizes. jowl: extra width low down. my: upper lip height. mw: mouth half width. rise: how far the corners climb. D: gape. eye: (x, y, r). nose: (r, sx, sy)."""
    def __init__(s, C, **o):
        g = lambda n, d: o.get(n, d); s.C = V(*C); s.o = o; w, h, d = g('w', .80), g('h', .70), g('d', .66); jw = g('jowl', 1.0); s.my, s.mw, s.rise, s.D, s.zb = g('my', -.13), g('mw', .66), g('rise', .17), g('D', .52), g('zb', -.30); s.zf = d + .05; s.tilt = g('tilt', 0.0)
        ex, ey, er = g('eye', (.235, .25, .235)); lump = g('lump', .012); chin = g('chin', 0)
        def shell(p):
            q = p * V(1, 1, 1); q = q + V(1, 0, 0) * (g('lean', 0) * p[:, 1])[:, None]; a = ell(q, (0, .16, -.05), (w * .92, h * .86, d * .96)); b = ell(q, (0, -.17, .0), (w * jw, h * .72, d)); e = smin(a, b, .28)
            if chin: e = smin(e, ell(q, (0, -.52, .30), (.30, .22, .28)), chin)
            for x in (-1, 1): e = e - g('cheek', .035) * np.exp(-(((q[:, 0] - x * s.mw * .98) / .16) ** 2 + ((q[:, 1] - s.my - s.rise - .05) / .15) ** 2)) * (q[:, 2] > 0)
            return e + lump * (.7 * noise(p, 2.3, 3) + .4 * noise(p, 5, 4))
        s.shell = shell
        def f(p): return smax(shell(p), -s.gape(p), g('lip', .045))
        s.f = f; s.ez = {}; s.E = {}
        for n, x in (('L', -1), ('R', 1)): X, Y = x * ex + g('ex', {}).get(n, 0), ey + g('ey', {}).get(n, 0); r = er * g('es', {}).get(n, 1); z = s.front(X, Y); s.E[n] = (V(X, Y, z - g('sink', .10) * r / .235), r)
        s.noseat = V(g('nx', .0), g('ny', .06), 0); s.noseat[2] = s.front(*s.noseat[:2])
    def front(s, x, y, f=None):
        if callable(x): x, y, f = y, f, x
        p = V(x, y, 1.6)[None]; f = f or s.shell
        for _ in range(80): p[0, 2] -= max(float(f(p)[0]) * .7, 0)
        return float(p[0, 2])
    def lens(s, x): u = x / s.mw; a = np.abs(u); up = s.my + s.rise * np.minimum(a, 1.15) ** 2.2 + s.tilt * u; gap = s.D * np.where(a < 1, np.sqrt(np.clip(1 - a ** 2.4, 0, 1)), (1 - a) * .8); return up, up - gap
    def gape(s, p):
        g = np.clip((p[:, 2] - s.zb) / (s.zf - s.zb), 0, 1.25); up, lo = s.lens(p[:, 0] / (.62 + .38 * np.minimum(g, 1))); ym = s.my + .02; q = g ** .85; U = ym + (up - ym) * q; L = ym + (lo - ym) * q; return np.maximum(np.maximum(p[:, 1] - U, L - p[:, 1]) * .85, (s.zb + .02 - p[:, 2]))
    def inside(s, p): return ss(.030, .004, s.gape(p)) * ss(-.015, -.055, s.shell(p))
    def jaw(s, p):
        """How much of a point belongs to the hand's thumb."""
        up, lo = s.lens(p[:, 0]); g = np.clip((p[:, 2] - s.zb) / (s.zf - s.zb), 0, 1); ym = s.my + .02; mid = ym + (up - ym) * g * .9 - .03; a = np.abs(p[:, 0]) / s.mw; soft = .02 + .22 * ss(.80, 1.12, a) + .15 * ss(.35, .0, g); y = p[:, 1]
        return ss(soft, -soft, y - mid + soft * .6) * ss(-.35, .15, p[:, 2] - s.zb) * ss(-1.25, -.75, y)
    def at(s, q): return np.asarray(q, float) + s.C
    def put(s, m): return move(m, s.C)
    def bones(s, parent='neck', pivot=(0, -.62, -.12)):
        b = [('head', parent, tuple(s.at(pivot))), ('jaw', 'head', tuple(s.at((0, s.my + .02, s.zb)))), ('fing', 'head', tuple(s.at((0, s.my, s.zb))))]
        for n in 'LR': c, r = s.E[n]; q = tuple(s.at(c - V(0, 0, r * .55))); b += [(k + n, 'head', q) for k in ('eye', 'lu')]
        return b
    def build(s, mat, col, h=.024, grim=.25, tongue=(.93, .20, .38), nosecol=(.95, .28, .40), lids=None, white=(.96, .95, .92), pupil=.36, line=(.028, .012, .018), nosemat='fleece', fz=1.0, blush=.35):
        P = []; m = mesh(s.f, (-1.15, -1.0, -.95), (1.15, 1.15, 1.05), h, 2); p = m['p']; shade(m, s.f, .85, .30); dye(m, col, 1, .05); ins = s.inside(p); ck = sum(np.exp(-(((p[:, 0] - x * s.mw * .98) / .20) ** 2 + ((p[:, 1] - s.my - s.rise - .08) / .17) ** 2)) for x in (-1, 1)) * (p[:, 2] > 0) * blush; m['c'] = m['c'] * (1 - ck[:, None]) + V(1.0, .42, .36) * V(*col).mean() * 1.7 * ck[:, None]; grime(m, grim, -9); m['c'] = m['c'] * (1 - ins[:, None]) + V(*line) * ins[:, None]; m['fz'] = fz * (.85 + .3 * noise(p, 2, 8)) * (1 - .8 * ins)
        W = lambda q: (lambda j: dict(jaw=j, head=1 - j))(s.jaw(q - s.C)); P.append((mat, s.put(m), W))
        # tongue: two layers of felt with a seam down the middle, glued to the thumb side
        ym = s.my + .02; fl = lambda x, z: ym + (s.lens(x / (.62 + .38 * np.clip((z - s.zb) / (s.zf - s.zb), 0, 1)))[1] - ym) * np.clip((z - s.zb) / (s.zf - s.zb), 0, 1.2) ** .85
        def tg(p): z = p[:, 2]; k = ss(s.zb + .12, s.zf * .80, z); hw = .20 + .10 * np.sin(np.pi * np.clip((z - s.zb) / (s.zf * .86 - s.zb), 0, 1)) ** .7; L = np.hypot(np.maximum(np.abs(p[:, 0]) - hw + .12, 0), np.maximum(z - s.zf * .60 + .14, 0)) - .13; t = fl(p[:, 0] * .6, z) + .040 + .022 * np.abs(np.sin(p[:, 0] * 5)) - .03 * np.exp(-(p[:, 0] / .03) ** 2); return smax(smax(L, np.abs(p[:, 1] - t) - .045, .05), s.zb + .1 - z, .03)
        t = mesh(tg, (-.45, -.95, s.zb), (.45, .2, s.zf + .1), .026, 1); shade(t, lambda q: np.minimum(tg(q), s.f(q)), .7, .2); dye(t, tongue, 2, .05); t['fz'] = np.full(len(t['p']), .6); P.append(('fleece', s.put(t), 'jaw'))
        # nose
        if nosecol is not None: r, sx, sy = s.o.get('nose', (.15, 1.0, 1.0)); nf = lambda p: ell(p, s.noseat + V(0, 0, r * .55), (r * sx, r * sy, r * 1.0)) + .008 * noise(p, 7, 3); k = mesh(nf, tuple(s.noseat - .45), tuple(s.noseat + .5), .024, 1); shade(k, lambda q: np.minimum(nf(q), s.shell(q)), .8, .15); dye(k, nosecol, 3, .05); k['fz'] = np.full(len(k['p']), .8); P.append((nosemat, s.put(k), 'head'))
        # the lining is thin: a hand shows through the roof of the mouth
        for n in 'LR':
            c, r = s.E[n]; K = c - V(0, 0, r * .55); Rr = r * 1.18; e = sphere(1.0, a=34, b=16, z0=.10); e = move(e, s=(r, r * s.o.get('ery', 1.06), Rr)); e['c'] = np.ones((len(e['p']), 3)) * V(*white) * (1 - .10 * ss(.6, 1.0, np.hypot(e['p'][:, 0], e['p'][:, 1]) / r))[:, None]; P.append(('eyewhite', s.put(move(e, K)), 'head'))
            e = sphere(1.0, a=26, b=6, z0=np.cos(pupil)); e = move(e, s=(r * 1.012, r * 1.012 * s.o.get('ery', 1.06), Rr * 1.012)); e['c'] = np.full((len(e['p']), 3), .004); q = np.linspace(0, 2 * np.pi, 26); P.append(('pupil', s.put(move(e, K)), 'eye' + n))
            if lids: # fleece half-shells that can come down over the ball
                lf = lambda p: smax(np.abs(ell(p, K, (r * 1.06, r * 1.06 * s.o.get('ery', 1.06), Rr * 1.05))) - .022, K[1] + .0 - p[:, 1], .02); l = mesh(lf, tuple(K - r * 1.4), tuple(K + r * 1.5), .022, 1); shade(l, lf, .5, .1); dye(l, V(*col) * lids, 5, .05); l['fz'] = np.full(len(l['p']), .6); P.append((mat, s.put(l), 'lu' + n))
        return P
    def ears(s, mat, col, x=.80, y=.10, r=.19, sy=1.15, sides='LR'):
        P = []
        for n, k in (('L', -1), ('R', 1)):
            if n not in sides: continue
            ef = lambda p: smax(ell(p, (k * (x + .05), y, -.06), (r * .72, r * sy, r * .62)), -ell(p, (k * (x + .10), y, .06), (r * .42, r * sy * .62, r * .42)), .05) + .008 * noise(p, 6, 3); m = mesh(ef, (min(k * (x - .3), k * (x + .4)), y - .45, -.4), (max(k * (x - .3), k * (x + .4)), y + .45, .3), .026, 1); shade(m, lambda q: np.minimum(ef(q), s.shell(q)), .8, .2); dye(m, col, 3, .06); m['fz'] = np.full(len(m['p']), .8); P.append((mat, s.put(grime(m, .3, -9)), 'head'))
        return P
    def fingers(s, col=(.80, .47, .34)):
        """Whoever is in there."""
        o = []; g = np.random.default_rng(3)
        for i, x in enumerate((-.17, -.06, .05, .155)): L = (.40, .50, .47, .36)[i]; a = V(x * .8, s.my - .03, s.zb - .05); b = a + V(x * .25, -.045, L * .50); c = b + V(x * .10, -.095, L * .36); f = lambda p: smin(cap(p, a, b, .062, .058), cap(p, b, c, .057, .046), .02) + .006 * np.sin((p[:, 2] - b[2]) * 90) * np.exp(-((p[:, 2] - b[2]) / .05) ** 2); m = mesh(f, tuple(np.minimum(a, c) - .12), tuple(np.maximum(a, c) + .12), .017, 1); shade(m, f, .5, .1); dye(m, col, 4 + i, .08); tip = np.exp(-(np.linalg.norm(m['p'] - c, axis=1) / .07) ** 2); m['c'] = m['c'] * (1 - .5 * tip[:, None]) + V(.80, .34, .27) * .5 * tip[:, None]; o.append(m); nl = move(sphere(.040, a=12, b=8), c + V(0, .030, .018), s=(1, .45, 1.15)); o.append(paint(nl, (.86, .62, .52)))
        return [('realskin', s.put(join(o)), 'fing')]
    def teeth(s, n=8, c=(.90, .84, .66), size=.082, gone=(), upper=True):
        o = []; g = np.random.default_rng(9)
        for i in range(n):
            if i in gone: continue
            x = (i - (n - 1) / 2) * size * 1.02; z = s.zf * np.sqrt(max(0, 1 - (x / .80) ** 2)) * .80; gz = (z - s.zb) / (s.zf - s.zb); y = (s.my + .02) + (float(s.lens(np.array([x]))[0][0]) - s.my - .02) * gz; hgt = size * (1.35 if abs(i - (n - 1) / 2) < 1 else 1.15) * g.uniform(.92, 1.08); f = lambda p: box(rotz(p, g0, (x, y, z)), (x, y - hgt * .45, z), (size * .47, hgt * .62, size * .30), .028); g0 = g.normal(0, .05); m = mesh(f, (x - .1, y - .2, z - .1), (x + .1, y + .12, z + .1), .014, 1); shade(m, f, .4, .05); m['c'] = np.ones_like(m['p']) * V(*c) * g.uniform(.9, 1.05); k = ss(.0, .09, m['p'][:, 1] - y + .06); m['c'] = m['c'] * (1 - .5 * k[:, None]) + V(.62, .30, .20) * .5 * k[:, None]; o.append(m)
        return [('tooth', s.put(join(o)), 'head')]
    # ---- hair: plans for the page to grow strands from
    def scalp(s, keep, n=420, seed=5):
        k = np.arange(n * 3) + .5; a = np.arccos(1 - 2 * k / (n * 3)); t = np.pi * (1 + 5 ** .5) * k; q = V(0, 0, 0) + V(.8, .75, .7) * np.stack([np.cos(t) * np.sin(a), np.cos(a), np.sin(t) * np.sin(a)], 1); q += np.random.default_rng(seed).normal(0, .012, q.shape); q = onto(s.shell, q, 8); q = q[keep(q)]; return q, norm(grad(s.shell, q))
    def comb(s, Q, N, flow, L, curl=.05, turns=2.0, lift=.05, steps=11, grav=.25, seed=7, hug=.6, var=.25, stiff=.55, body=None):
        g = np.random.default_rng(seed); n = len(Q); ln = (L(Q) if callable(L) else np.full(n, float(L))) * g.uniform(1 - var, 1 + var, n); f = s.shell if body is None else (lambda p: np.minimum(s.shell(p), body(p + s.C))); P = [Q - N * .015]; d = norm(N * .9 + flow(Q, N) * .5); p = Q.copy(); ds = ln / (steps - 1)
        for i in range(1, steps):
            t = i / (steps - 1); nn = norm(grad(f, p)); fl = flow(p, nn); fl = fl - nn * (fl * nn).sum(1, keepdims=True) * hug; d = norm(d * stiff + fl * .6 + V(0, -1, 0) * grav * t + g.normal(0, .05, (n, 3))); p = p + d * ds[:, None]; h = f(p); need = lift * (.45 + .55 * min(1, t * 3)); p = p + nn * np.maximum(need - h, 0)[:, None]; P.append(p.copy())
        P = np.stack(P, 1); T = norm(np.gradient(P, axis=1)); a = norm(np.cross(T, V(.3, .2, 1.0))); b = np.cross(T, a); t = np.linspace(0, 1, steps)[None, :, None]; r = lambda x: x[:, None, None]; ph = r(g.uniform(0, 6.28, n)); tn = r(turns * g.uniform(.7, 1.3, n)); w = r(curl * g.uniform(.6, 1.35, n)) * np.minimum(1, t * 2.2); hd = r(np.where(g.random(n) < .5, 1, -1)); return P + a * np.cos(ph + tn * t * 6.283 * hd) * w + b * np.sin(ph + tn * t * 6.283 * hd) * w
    def wig(s, G, c, n=14, w=.0042, spread=.035, frizz=.012, tip=1.0, bone='head', cv=.16, seed=1): g = np.random.default_rng(seed); return dict(g=s.at(G), c=V(*c) * g.uniform(1 - cv, 1 + cv, (len(G), 1)) * (1 + g.normal(0, .03, (len(G), 3))), tip=tip, n=n, w=w, s=spread, f=frizz, bone=bone)
    def brows(s, c, y=.30, x=(.08, .34), arch=.07, tilt=0.0, L=.13, n=46, th=.05, bone=True, **k):
        g = np.random.default_rng(4); o = []
        for nm, sd in (('L', -1), ('R', 1)):
            u = g.uniform(0, 1, n); X = sd * (x[0] + (x[1] - x[0]) * u) + s.o.get('ex', {}).get(nm, 0); Y = s.E[nm][0][1] + y + arch * np.sin(np.pi * u) + tilt * sd * (u - .5) + g.uniform(-.5, .5, n) * th * (1 - .6 * u); Q = np.stack([X, Y, np.full(n, .5)], 1); Q[:, 2] = [s.front(a, b) for a, b in zip(X, Y)]; N = norm(grad(s.shell, Q)); o.append(s.wig(s.comb(Q, N, lambda p, nn: V(sd, .25, .1) + 0 * p, L, 0, 0, .018, 6, -.1, 5, .8), c, bone='brow' + nm if bone else 'head', **{**dict(n=9, w=.0045, spread=.018, frizz=.006), **k}))
        return o
    def brow_bones(s, y=.30): return [('brow' + n, 'head', tuple(s.at(s.E[n][0] + V(0, y, .05)))) for n in 'LR']
