"""Doll people. A head is designed at a comfortable size around its own eye line, then scaled onto a body.
Design space: eyes at y=0 x=+-.37, mouth about y=-.6, chin about y=-.98, crown about y=.9, face looks along +z."""
import os
from clay import *
from face import *
from PIL import Image, ImageDraw, ImageFilter
TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tex')
def rz(a): return np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])
def rx(a): return np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
def ry(a): return np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
def dye(m, c, seed=0, amt=.12, f=1.3):
    k = 1 + amt * fbm(m['p'], f, seed) + amt * .5 * fbm(m['p'], f * 6, seed + 9); m['c'] = V(*c)[None] * k[:, None]; return m
def grime(m, amt=.35, floor=0.0):
    a = m['ao'] if 'ao' in m else 1; d = (1 - a) * amt + .16 * amt * np.maximum(0, fbm(m['p'], 2.6, 40)) + (np.exp(-np.maximum(m['p'][:, 1] - floor, 0) * 2.2) * amt * .7); d = np.clip(d, 0, .7)[:, None]; m['c'] = m['c'] * (1 - d) + m['c'] * V(.42, .33, .24) * d; return m
def limb(p, q, k=.25):
    w = {}; D = np.array([cap(p, a[1], b[1], 0) for a, b in zip(q[:-1], q[1:])]); s = np.exp(-(D - D.min(0)) / k * 3)
    for (n, _), v in zip(q[:-1], s): w[n] = w.get(n, 0) + v
    return w
def chain(p, P, r, k=.08):
    d = None
    for a, b, ra, rb in zip(P[:-1], P[1:], r[:-1], r[1:]): c = cap(p, a, b, ra, rb); d = c if d is None else smin(d, c, k)
    return d
def poly2(p, L):
    """Distance in the front view to a drawn line."""
    d = np.full(len(p), 9.); L = np.asarray(L, float)
    for a, b in zip(L[:-1], L[1:]): ab = b - a; t = np.clip(((p[:, :2] - a) @ ab) / (ab @ ab), 0, 1); d = np.minimum(d, np.linalg.norm(p[:, :2] - a - t[:, None] * ab, axis=1))
    return d

class Head:
    """o: w skull half width, jw jaw half width, long how far the lower face drops, cheek, noseL/noseW, eyes, mouth, lines (wrinkles as front-view polylines), slot (a dummy's separate jaw)."""
    def __init__(s, C, k, **o):
        s.C, s.k = V(*C), k; g = lambda n, d: o.get(n, d); s.o = o; s.w, s.jw, s.L = g('w', .78), g('jw', .56), g('long', 1.0); s.lump = g('lump', .0); s.lines = g('lines', []); s.slotj = g('slot', False); L = s.L; s.neck = g('neck', .36); s.nl = g('necklen', 1.0)
        def base(p):
            d = ell(p, (0, .14, -.12), (s.w, .80, .86)); d = smin(d, ell(p, (0, -.44 * L, .10), (s.jw, .54 * L, .58)), .32)
            for x in (-1, 1):
                d = smin(d, ell(p, (x * g('cx', .42), -.40 * L, .42), (.25, .22 * L, .24)), .2) - g('cheek', 0) * np.exp(-(((p[:, 0] - x * .43) / .2) ** 2 + ((p[:, 1] + .40 * L) / .2) ** 2)) * (p[:, 2] > 0)
                d = smax(d, -ell(p, (x * .37, .03, .98), (.27, .20, .27)), .2); d = d - g('brow', .02) * np.exp(-(((np.abs(p[:, 0]) - .36) / .24) ** 2 + ((p[:, 1] - .25) / .085) ** 2)) * (p[:, 2] > .2)
            d = smin(d, ell(p, (0, -.86 * L, .44), (g('chin', .22), .17, .20)), .16); d = smin(d, ell(p, (0, -.60 * L, .52), (.34, .20, .22)), .2)
            if s.neck: d = smin(d, cap(p, (0, -.55, -.16), (0, -1.05 * L - s.nl * .62, -.18), s.neck, s.neck * 1.04), .10)
            for x in (-1, 1): d = smin(d, ear(p, (x * (s.w - .015), -.14, -.06), g('ear', 1.0), x), .045)
            for (ln, dp, wd) in s.lines: d = d + dp * np.exp(-(poly2(p, ln) / wd) ** 2) * (p[:, 2] > .1)
            return d + s.lump * (.6 * noise(p, 2.2, 3) + .3 * noise(p, 5, 4))
        s.base = base; z = s.front(base, .37, 0); ez = z - g('sunk', .085); s.E = []
        for i, x in enumerate((-1, 1)): u, d, r = g('lid', ((.27, .34, -.05), (.21, .36, .03)))[i]; s.E.append(Eye((x * .37 + .005, .008 * -x, ez), g('er', .20), (x * .10, -.02, 1), u, d, .88, r, .032))
        ty = -.30 * L; nw = g('nw', .090); s.tip = (g('nx', .012), ty, s.front(base, 0, ty) + g('nl', .10)); s.mo = Mouth((.015, -.605 * L, 0), g('mw', .33), g('op', .040), g('sk', .45), g('lip', .048), g('curve', .03)); s.mo.c[2] = s.front(base, 0, -.605 * L) + .02; s.mo.z0 = s.mo.c[2] - .45
        def solid(p):
            d = nose(p, base(p), (0, .02, s.tip[2] - .24), s.tip, nw, .13)
            for e in s.E: d = e.skin(p, d)
            return s.mo.lips(p, d)
        s.solid = solid
        def f(p):
            d = solid(p)
            for e in s.E: d = e.cut(p, d)
            return s.mo.cut(p, d)
        s.f = f
    @staticmethod
    def front(f, x, y, z=2.0): 
        p = V(x, y, z)[None]
        for _ in range(90): v = float(f(p)[0]); p[0, 2] -= max(v * .7, 0)
        return float(p[0, 2])
    # a dummy's jaw is sawn out of the finished head
    def block(s, p, g=0.0):
        m = s.mo; x = p[:, 0] - m.c[0]; return np.maximum(np.maximum(np.maximum(np.abs(x) - m.w * 1.03 - g, p[:, 1] - m.line(np.clip(x, -m.w, m.w)) - g * .4), s.C[1] * 0 + .02 - p[:, 2] - g), -1.6 - p[:, 1])
    def fhead(s, p):
        d = s.solid(p)
        for e in s.E: d = e.cut(p, d)
        return smax(d, -s.block(p, .018), .012)
    def fjaw(s, p): return smax(smax(s.solid(p), s.block(p, -.006), .02), -(p[:, 1] + 1.16 * s.L), .03)
    def lidw(s, p): L = [e.lids(p) for e in s.E]; return dict(luL=L[0][0], ldL=L[0][1], luR=L[1][0], ldR=L[1][1])
    def W(s, P_):
        p = (P_ - s.C) / s.k; o = s.lidw(p)
        if not s.slotj: j = s.mo.jaw(p, .5); cl, cr = s.mo.corners(p); o.update(jaw=j, mcL=cl * (1 - j), mcR=cr * (1 - j))
        o['head'] = np.clip(1 - sum(o.values()), 0, 1); return o
    def at(s, q): return s.C + V(*q) * s.k
    def put(s, m): return move(m, s.C, s=s.k)
    def bones(s, parent='neck', pivot=(0, -1.25, -.15)):
        m = s.mo; b = [('head', parent, tuple(s.at(pivot))), ('jaw', 'head', tuple(s.at((0, m.c[1] + .04, .05)))), ('mcL', 'head', tuple(s.at((m.c[0] - m.w, m.c[1], m.c[2])))), ('mcR', 'head', tuple(s.at((m.c[0] + m.w, m.c[1], m.c[2]))))]
        for e, n in zip(s.E, 'LR'): b += [(q + n, 'head', tuple(s.at(e.c))) for q in ('eye', 'lu', 'ld')]
        return b
    def eyes(s, **k): return [('glass', s.put(move(eyeball(e.r, seed=i + k.get('sd', 1), **{a: b for a, b in k.items() if a != 'sd'}), e.c)), 'eye' + n) for i, (e, n) in enumerate(zip(s.E, 'LR'))]
    def mesh(s, f, h=.021, keep=1.0, lo=(-1.15, -1.75, -1.15), hi=(1.15, 1.05, 1.15)): return mesh(f, lo, hi, h, 2, keep)
    def finish(s, m, f, col=None, red=(.62, .20, .16), a=.5, grim=.3):
        """Vertex dirt and shading for a head part, still in design space."""
        p = m['p']; shade(m, f, .95, .45); m['c'] = np.ones_like(p) if col is None else dye(m, col, 1, .08)['c']; m['fz'] = np.ones(len(p))
        ins = np.zeros(len(p))
        for e in s.E: ins = np.maximum(ins, e.inside(p))
        d = s.mo.slot(p); ins = np.maximum(ins, ss(.03, -.004, d) * ss(.02, .10, s.mo.c[2] + .02 - p[:, 2])); m['c'] = m['c'] * (1 - ins[:, None]) + V(.09, .012, .015) * ins[:, None]; m['fz'] = m['fz'] * (1 - ins); return grime(m, grim, -9)
    # ---- what is painted on the face, drawn from the front
    def paint(s, name, base, cloth, blush=(.85, .22, .20), blushA=.5, lips=(.62, .07, .08), lipsA=.9, brow=None, lash=None, crack=0, shadow=.35, freck=0, N=1024, extra=None, seed=1):
        g = np.random.default_rng(seed); R = 1.15; n = 224; X, Y = np.meshgrid(np.linspace(-R, R, n), np.linspace(R, -R, n)); p = np.stack([X.ravel(), Y.ravel(), np.full(n * n, 1.7)], 1); live = np.ones(len(p), bool)
        for _ in range(34): d = s.solid(p[live]); p[live, 2] -= np.maximum(d, 0) * .8; q = np.where(live)[0]; live[q[(d < .002) | (p[q, 2] < -.6)]] = False
        up = lambda a: np.asarray(Image.fromarray(a.reshape(n, n).astype('f4')).resize((N, N), Image.BICUBIC)); im = np.ones((N, N, 3)) * V(*base); y, x = np.mgrid[0:N, 0:N]; x = x / N * 2 * R - R; y = R - y / N * 2 * R
        def cloud(r, sd): a = Image.fromarray((np.random.default_rng(sd).random((N, N)) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(r)); a = np.asarray(a, float); return (a - a.mean()) / (a.std() + 1e-6)
        def lay(col, a): nonlocal im; a = np.clip(a, 0, 1)[..., None]; im = im * (1 - a) + V(*col) * (a if not cloth else a) if not cloth else im * (1 - a + a * V(*col))
        im *= (1 + .025 * cloud(26, 3) + .015 * cloud(5, 4))[..., None]
        sh = np.zeros(len(p)); rim = np.zeros(len(p))
        for e in s.E: r, az, el, z = e.polar(p); eu, lo = e.edges(az); sh = np.maximum(sh, np.exp(-((r - e.r * 1.3) / (e.r * .6)) ** 2)); rim = np.maximum(rim, (np.abs(az) < e.w * 1.15) * ss(e.r * 1.8, e.r * 1.2, r) * np.exp(-(np.maximum(np.maximum(el - eu, lo - el), 0) / .15) ** 2))
        lay((.42, .22, .20) if not cloth else (.55, .38, .36), up(sh) * shadow); lay((.60, .16, .13) if not cloth else (.80, .36, .32), up(rim) * .7)
        for k in (-1, 1): lay(blush, blushA * np.exp(-(((x - k * .47) / .26) ** 2 + ((y + .34 * s.L) / .22) ** 2) ** 1.3) * (1 + .12 * cloud(3, 8)))
        lay(blush, blushA * .8 * np.exp(-(((x - s.tip[0]) / .10) ** 2 + ((y - s.tip[1]) / .085) ** 2))); lay(blush, blushA * .35 * np.exp(-((x / .2) ** 2 + ((y + .88 * s.L) / .1) ** 2)))
        K = 3; J = Image.new('L', (N * K, N * K), 0); D = ImageDraw.Draw(J); T = lambda P: [((a + R) / 2 / R * N * K, (R - b) / 2 / R * N * K) for a, b in P]; m = s.mo; u = np.linspace(-1, 1, 41); T0 = np.sqrt(np.clip(1 - u * u, 0, 1)); xx = m.c[0] + u * m.w; y0 = m.line(u * m.w); gp = m.gap(u * m.w)
        D.polygon(T(np.r_[np.c_[xx, y0 + gp + m.lip * 1.65 * T0 ** .75 * (1 - .28 * np.exp(-(u / .15) ** 2))], np.c_[xx, y0 - gp - m.lip * 2.0 * T0 ** .75][::-1]]), fill=255); lay(lips, np.asarray(J.resize((N, N), Image.LANCZOS), float) / 255 * lipsA * (1 + .06 * cloud(2, 9)))
        if brow is not None:
            J = Image.new('L', (N * K, N * K), 0); D = ImageDraw.Draw(J); col, th, pts, ang = brow
            for k in (-1, 1):
                q = walk(np.c_[np.array(pts) * V(k, 1) + V(0, ang * k), np.zeros(len(pts))], .012)[:, :2]; t = np.linspace(0, 1, len(q)); w = th * (np.sin(np.pi * np.clip(t * .92 + .08, 0, 1)) ** .6)
                for (a, b), r in zip(T(q), w * N * K / 2 / R): D.ellipse((a - r, b - r, a + r, b + r), fill=255)
            lay(col, np.asarray(J.resize((N, N), Image.LANCZOS), float) / 255 * .97)
        if lash is not None:
            J = Image.new('L', (N * K, N * K), 0); D = ImageDraw.Draw(J); col, nu, nl, L_ = lash
            for e in s.E:
                pt = lambda a, el, r: (e.c + e.M @ (V(np.sin(a) * np.cos(el), np.sin(el), np.cos(a) * np.cos(el)) * r))[:2]
                for sg, cnt in ((1, nu), (-1, nl)):
                    aa = np.linspace(-.93, .93, 40) * e.w; ed = [float(e.edges(np.array([a]))[0 if sg > 0 else 1][0]) for a in aa]; D.line(T([pt(a, v + sg * .05, e.r * 1.16) for a, v in zip(aa, ed)]), fill=235, width=int(.012 * N * K / 2 / R), joint='curve')
                    for a in np.linspace(-.88, .88, cnt) * e.w: v = float(e.edges(np.array([a]))[0 if sg > 0 else 1][0]); l = L_ * g.uniform(.75, 1.2) * (1 if sg > 0 else .7); A = pt(a, v + sg * .05, e.r * 1.16); B = A + V(np.sin(a) * .75, sg) * l; Cc = (A + B) / 2 + V(0, sg * l * .08); D.line(T([A, Cc]), fill=240, width=int(.013 * N * K / 2 / R)); D.line(T([Cc, B]), fill=240, width=int(.007 * N * K / 2 / R))
            lay(col, np.asarray(J.resize((N, N), Image.LANCZOS), float) / 255 * .95)
        if freck: 
            for _ in range(freck): a, b = g.normal(0, .42), g.normal(-.30, .12); lay((.45, .20, .10), .5 * np.exp(-(((x - a) ** 2 + (y - b) ** 2) / g.uniform(.009, .016) ** 2)))
        if crack:   # old varnish: a net of hairline cracks, and paint gone from the edges
            pts = g.random((900, 2)) * 2 * R - R; from_ = np.full((N // 2, N // 2), 9.); 
            from scipy.spatial import cKDTree
            xs, ys = np.meshgrid(np.linspace(-R, R, N // 2), np.linspace(R, -R, N // 2)); w = .03 * np.stack([cloud(9, 21)[::2, ::2], cloud(9, 22)[::2, ::2]], -1).reshape(-1, 2); dd, _ = cKDTree(pts).query(np.c_[xs.ravel(), ys.ravel()] + w, k=2); net = np.exp(-((dd[:, 1] - dd[:, 0]) / .0052) ** 2).reshape(N // 2, N // 2); net = np.asarray(Image.fromarray(net.astype('f4')).resize((N, N), Image.BICUBIC)); lay((.24, .13, .08), net * crack * np.clip(.35 + .5 * cloud(40, 23), 0, 1)); chip = ss(2.15, 2.35, cloud(5, 31) + .7 * cloud(18, 32)); lay((.86, .82, .72), chip * .95); lay((.25, .15, .1), np.clip(ss(2.02, 2.15, cloud(5, 31) + .7 * cloud(18, 32)) - chip, 0, 1) * .8)
        lay((.30, .20, .13) if not cloth else (.62, .50, .42), np.clip(cloud(30, 41) * .10 + .02, 0, .3)); e = ss(1.10, 1.0, np.maximum(np.abs(x), np.abs(y)))[..., None]; im = im * e + V(*base) * (1 - e)
        if extra: extra(lay, x, y, cloud)
        Image.fromarray((np.clip(im, 0, 1) ** (1 / 2.2) * 255).astype('u1')).save(f'{TEX}/face_{name}.webp', quality=88, method=5); return dict(c=[float(v) for v in s.C], s=float(2 * R * s.k), base=list(base))

def hand(W, D, side, k=.9, curl=.25, spread=1.0, n=None):
    """Five fingers hanging from the wrist W, pointing along D."""
    M = frame(norm(-V(*D)), (0, 0, 1)); B = np.stack([M[:, 0], M[:, 2], np.cross(M[:, 0], M[:, 2])], 1)   # local: x across, y up the arm, z palm normal
    if B[2, 2] < 0: B[:, 2] *= -1; B[:, 0] *= -1
    def f(p):
        q = (p - V(*W)) @ B / k; q = q * V(side, 1, 1); d = smin(box(q, (0, -.17, 0), (.125, .15, .052), .05), cap(q, (0, .10, 0), (0, -.06, 0), .085), .06)
        for i in range(4):
            x = -.098 + .066 * i; L = (.20, .235, .225, .165)[3 - i]; a = V(x, -.29, 0); c = curl * (1.1 - .1 * i); b = a + V(x * .25 * spread, -L * .5 * np.cos(c), L * .5 * np.sin(c)); e = b + V(x * .12 * spread, -L * .5 * np.cos(c * 2.2), L * .5 * np.sin(c * 2.2)); d = smin(d, smin(cap(q, a, b, .036, .034), cap(q, b, e, .034, .030), .012), .018)
        d = smin(d, smin(cap(q, (-.10, -.10, .02), (-.185, -.22, .06), .046, .038), cap(q, (-.185, -.22, .06), (-.20, -.33, .085), .038, .032), .015), .03); return d * k
    lo = V(*W) - .62 * k; return f, tuple(lo), tuple(V(*W) + .62 * k)
def mitt(W, D, side, k=1.0, curl=.25, seed=1):
    """A puppet's hand: three fat fingers and a thumb, foam under fleece."""
    M = frame(norm(-V(*D)), (0, 0, 1)); B = np.stack([M[:, 0], M[:, 2], np.cross(M[:, 0], M[:, 2])], 1)
    if B[2, 2] < 0: B[:, 2] *= -1; B[:, 0] *= -1
    def f(p):
        q = (p - V(*W)) @ B / k; q = q * V(side, 1, 1); d = smin(ell(q, (0, -.17, 0), (.165, .19, .10)), cap(q, (0, .12, 0), (0, -.06, 0), .10), .08)
        for i in range(3): x = -.095 + .10 * i; L = (.21, .24, .19)[2 - i]; a = V(x, -.28, 0); c = curl * (1.1 - .1 * i); b = a + V(x * .35, -L * .5 * np.cos(c), L * .5 * np.sin(c)); e = b + V(x * .2, -L * .5 * np.cos(c * 2.2), L * .5 * np.sin(c * 2.2)); d = smin(d, smin(cap(q, a, b, .064, .062), cap(q, b, e, .062, .056), .02), .03)
        d = smin(d, smin(cap(q, (-.10, -.12, .02), (-.215, -.20, .06), .072, .064), cap(q, (-.215, -.20, .06), (-.25, -.31, .085), .064, .058), .02), .04); return d * k + .006 * noise(p, 6, seed)
    return f, tuple(V(*W) - .68 * k), tuple(V(*W) + .68 * k)
def lathe(prof, k=24):
    prof = np.asarray(prof, float); a = np.linspace(0, 2 * np.pi, k + 1); p = np.stack([prof[:, None, 0] * np.cos(a), prof[:, None, 0] * np.sin(a), np.repeat(prof[:, 1:2], k + 1, 1)], -1).reshape(-1, 3); uv = np.stack(np.broadcast_arrays(a[None] / 2 / np.pi, np.linspace(0, 1, len(prof))[:, None]), -1).reshape(-1, 2); return normals(dict(p=p, n=p * 0, i=quads(len(prof), k + 1, True), uv=uv))
def card(q, t=.02):
    q = np.asarray(q, float); n = len(q); area = sum(q[i][0] * q[(i + 1) % n][1] - q[(i + 1) % n][0] * q[i][1] for i in range(n)); q = q if area > 0 else q[::-1]
    p = np.concatenate([np.c_[q, np.full(n, t / 2)], np.c_[q, np.full(n, -t / 2)]]); F = [(0, i, i + 1) for i in range(1, n - 1)]; B = [(n, n + i + 1, n + i) for i in range(1, n - 1)]; S = [x for i in range(n) for x in ((i, n + i, (i + 1) % n), ((i + 1) % n, n + i, n + (i + 1) % n))]; o = []
    for tri in (F, B, S): v = np.array(tri).ravel(); o.append(normals(dict(p=p[v], n=p[v] * 0, i=np.arange(len(v)).reshape(-1, 3), uv=p[v][:, :2])))
    return join(o)
def ribbon(P, w, t=.012, side=(1, 0, 0)):
    P = np.asarray(P, float); w = np.broadcast_to(w, len(P)); s = V(*side); d = norm(np.gradient(P, axis=0)); n = norm(np.cross(np.broadcast_to(s, d.shape), d)); n = np.where((n[:, 2:3] < 0), -n, n); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); o = []
    for k in (1, -1): q = np.stack([P - s * w[:, None] + n * t * k, P + s * w[:, None] + n * t * k], 1).reshape(-1, 3); uv = np.stack([np.tile([0, 1], len(P)), np.repeat(L, 2)], 1); o.append(dict(p=q, n=np.repeat(n * k, 2, 0), i=quads(len(P), 2, k < 0), uv=uv))
    m = join(o); fn = np.cross(m['p'][m['i'][:, 1]] - m['p'][m['i'][:, 0]], m['p'][m['i'][:, 2]] - m['p'][m['i'][:, 0]]); bad = (fn * m['n'][m['i'][:, 0]]).sum(1) < 0; m['i'][bad] = m['i'][bad][:, ::-1]; return m
def shoe(A, side, c, big=1.0):
    A = V(*A); f = lambda p: smax(smin(smin(ell(p, A + V(side * .02, -.04, .20) * big, V(.17, .13, .26) * big), ell(p, A + V(0, -.02, -.02) * big, V(.145, .16, .17) * big), .1), cap(p, A + V(0, .12, -.02) * big, A + V(0, .02, 0), .12 * big, .13 * big), .05), -(p[:, 1] - .035), .03); m = mesh(f, tuple(A + V(-.3, -.35, -.3) * big), tuple(A + V(.3, .3, .6) * big), .032, 1); shade(m, f, .8, .2); dye(m, c, 3, .15); k = noise(m['p'], 9, 2); m['c'] *= (1 - .25 * (k > .45))[:, None]; sf = lambda p: np.maximum(np.minimum(np.hypot((p[:, 0] - A[0] - side * .02) / .175, (p[:, 2] - A[2] - .20 * big) / .27) - 1, np.hypot((p[:, 0] - A[0]) / .15, (p[:, 2] - A[2] + .03) / .18) - 1) * .16 * big, np.abs(p[:, 1] - .030) - .028); S = paint(mesh(sf, tuple(A + V(-.35, -.4, -.35) * big), tuple(A + V(.35, .1, .65) * big), .020, 1), (.10, .06, .04)); return [('leather', m), ('leather', S)]
