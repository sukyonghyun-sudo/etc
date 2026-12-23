"""The studio set, built like a real one: ply, card, lolly sticks, matchboxes, thread spools. y up, 1 = 10 cm. Front of the stage is +z."""
import numpy as np
from clay import *
from puppets import rx, ry, rz, lathe, card, ribbon, dye
R = np.random.default_rng(11)
WALL = (.985, .80, .56); MINT = (.52, .80, .68); SKY = (.46, .74, .92); PINK = (.95, .55, .55); BUTTER = (.98, .82, .42); WHITE = (.94, .91, .84); WOODC = (.90, .70, .45); BLUE = (.25, .46, .72); CORAL = (.92, .36, .24)

def board(w, h, d, r=.02, c=WOODC, var=.08, rough=.004):
    """Sawn piece with worn edges. 24 points, cheap."""
    P = []; N = []; s = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float); H = np.array([w, h, d]) / 2; idx = {}
    for a, q in enumerate(s):
        for k in range(3): p = q * (H - r); p[k] = q[k] * H[k]; idx[a, k] = len(P); P.append(p); n = q * .16; n[k] = q[k]; N.append(n)
    F = []
    def tri(*v):
        p = [P[i] for i in v]; fn = np.cross(p[1] - p[0], p[2] - p[0]); F.append(v if fn @ sum(p) > 0 else (v[0], v[2], v[1]))
    def quad(a, b, c, d): tri(a, b, c); tri(a, c, d)
    corner = lambda x, y, z: x * 4 + y * 2 + z
    for k in range(3):
        i, j = [q for q in range(3) if q != k]
        for v in (0, 1):
            def c4(a, b): q = [0, 0, 0]; q[k] = v; q[i] = a; q[j] = b; return corner(*q)
            quad(idx[c4(0, 0), k], idx[c4(1, 0), k], idx[c4(1, 1), k], idx[c4(0, 1), k])
        for a in (0, 1):
            for b in (0, 1):
                def e(v): q = [0, 0, 0]; q[k] = v; q[i] = a; q[j] = b; return corner(*q)
                quad(idx[e(0), i], idx[e(1), i], idx[e(1), j], idx[e(0), j])
    for a in range(8): tri(idx[a, 0], idx[a, 1], idx[a, 2])
    p = np.array(P) + R.normal(0, rough, (24, 3)); return paint(dict(p=p, n=norm(np.array(N)), i=np.array(F)), V(*c) * R.uniform(1 - var, 1 + var) * (1 + R.normal(0, .015, 3)))
def stick(L, w=.30, d=.055, c=WOODC, var=.10):
    """Lolly stick: round ends."""
    a = np.linspace(0, np.pi, 9); q = np.concatenate([np.stack([np.cos(a) * w / 2, L / 2 - w / 2 + np.sin(a) * w / 2], 1), np.stack([-np.cos(a) * w / 2, -L / 2 + w / 2 - np.sin(a) * w / 2], 1)]); return paint(card(q, d), V(*c) * R.uniform(1 - var, 1 + var) * (1 + R.normal(0, .02, 3)))
def cloth(P, U=None, c=(1, 1, 1), thick=.03):
    """A sheet given as a grid of points (rows, cols, 3); two sided."""
    r, k = P.shape[:2]; m = normals(dict(p=P.reshape(-1, 3), n=P.reshape(-1, 3) * 0, i=quads(r, k))); b = dict(p=m['p'] - m['n'] * thick, n=-m['n'], i=m['i'][:, ::-1]); return paint(join([m, b]), c)
def star(n=5, R0=.3, r0=.14, soft=False, k=40):
    a = np.linspace(0, 2 * np.pi, k, endpoint=False); return np.stack([np.cos(a), np.sin(a)], 1) * (r0 + (R0 - r0) * (.5 + .5 * np.cos(a * n)) ** (.6 if soft else 1.6))[:, None]
def flat(q, t=.03, c=(1, 1, 1)):
    """Any star-shaped outline cut out of card/felt."""
    q = np.asarray(q, float); n = len(q); m = np.vstack([q, [q.mean(0)]]); T = [(n, i, (i + 1) % n) for i in range(n)]; p = np.concatenate([np.c_[m, np.full(n + 1, t / 2)], np.c_[m, np.full(n + 1, -t / 2)]]); o = []
    area = sum(q[i][0] * q[(i + 1) % n][1] - q[(i + 1) % n][0] * q[i][1] for i in range(n)); T = [t_ if area > 0 else t_[::-1] for t_ in T]; B = [(a[0] + n + 1, a[2] + n + 1, a[1] + n + 1) for a in T]; S = [x for i in range(n) for x in ((i, i + n + 1, (i + 1) % n), ((i + 1) % n, i + n + 1, (i + 1) % n + n + 1))]; S = S if area > 0 else [x[::-1] for x in S]
    for F in (T, B, S): v = np.array(F).ravel(); o.append(normals(dict(p=p[v], n=p[v] * 0, i=np.arange(len(v)).reshape(-1, 3))))
    return paint(join(o), c)
def glyphs(text, size, font, thick=.16, h=.05, puff=.10):
    """Stuffed felt letters. Returns one mesh per letter, centred on its own middle, and x offsets."""
    from PIL import Image, ImageDraw, ImageFont; from scipy.ndimage import distance_transform_edt as edt, gaussian_filter
    S = 160; f = ImageFont.truetype(font, S); out = []; x = 0
    for ch in text:
        w = f.getlength(ch)
        if ch != ' ':
            im = Image.new('L', (int(w) + 80, S * 2), 0); ImageDraw.Draw(im).text((40, S // 2), ch, font=f, fill=255); a = np.asarray(im) > 127; d = gaussian_filter((edt(~a) - edt(a)).astype(float), 1.5) * size / S; k = size / S; Hh, Ww = d.shape
            def fld(p, d=d, Hh=Hh, Ww=Ww, k=k):
                u = np.clip(p[:, 0] / k + Ww / 2, 0, Ww - 1.01); v = np.clip(Hh / 2 - p[:, 1] / k, 0, Hh - 1.01); i, j = v.astype(int), u.astype(int); a, b = v - i, u - j; s = d[i, j] * (1 - a) * (1 - b) + d[i + 1, j] * a * (1 - b) + d[i, j + 1] * (1 - a) * b + d[i + 1, j + 1] * a * b
                z = np.abs(p[:, 2]) - thick / 2 * np.sqrt(np.clip(-s / puff, .02, 1)); return smax(s, z, .05) * .8 + .012 * noise(p, 4, 3)
            out.append((ch, mesh(fld, (-Ww * k / 2, -Hh * k / 2, -thick), (Ww * k / 2, Hh * k / 2, thick), h, 1), (x + w / 2) * size / S))
        x += w
    return out, x * size / S
def turn(m, a): return move(m, R=ry(a))

def build(font):
    """Returns {group: [(material, mesh)]} for baked groups, and props {name: (pivot, [(material, mesh)])}."""
    room, stu, props = [], [], {}; A = room.append
    # ---- floor: painted ply boards, a little uneven
    x = -10.2
    while x < 10.2:
        w = R.uniform(.72, 1.0); z = -5.2 - R.uniform(0, 3)
        while z < 8.0:
            L = R.uniform(4, 7.5); e = min(z + L, 8.0 + R.uniform(-.03, .03)); 
            if e > -5.2: s = max(z, -5.2); A(('wood', move(board(w - .02, .16, e - s - .02, .015, (.95, .76, .50), .10), (x + w / 2, -.08 + R.normal(0, .006), (s + e) / 2), rz(R.normal(0, .006)))))
            z = e
        x += w
    A(('wood', move(board(20.6, .5, .12, .01, (.80, .62, .40)), (0, -.42, 7.95)))); A(('card', paint(move(board(21, .1, 13.4, .01), (0, -.72, 1.4)), (.30, .24, .18))))
    # ---- braided rag rug
    pal = [PINK, WHITE, MINT, BUTTER, (.55, .72, .90), CORAL, WHITE, (.60, .50, .72)]
    for k in range(13):
        rr = .16 + k * .27; n = max(20, int(rr * 30)); a = np.linspace(0, 2 * np.pi, n, endpoint=False); wob = 1 + .012 * np.sin(a * 3 + k); q = np.stack([np.cos(a) * rr * 1.28 * wob, np.full(n, .10) + .012 * np.sin(a * 5 + k), np.sin(a) * rr * wob], 1); L = np.linalg.norm(q - np.roll(q, 1, 0), axis=1).sum(); r = .145 + .022 * np.abs(np.sin(a * L / .32 / 2 * 1)) ; m = tube(q, r, 7, close=True, up=(0, 1, 0)); m['p'][:, 1] = np.maximum(m['p'][:, 1] * .8, .012); m = dye(dict(p=m['p'], n=m['n'], i=m['i']), pal[k % 8], k, .2, 2.2); A(('felt', move(m, (0, 0, 1.4))))
    # ---- back wall: strips of coloured paper pasted on card, with a window cut out
    wx0, wx1, wy0, wy1 = 3.1, 7.3, 2.95, 6.55; x = -9.3; k = 0
    while x < 9.3:
        w = .98 + R.uniform(-.03, .03); c = WALL if k % 2 else (.99, .87, .67)
        for (y0, y1) in ([(1.9, 9.2)] if x + w <= wx0 + .06 or x >= wx1 - .06 else [(1.9, wy0), (wy1, 9.2)]):
            x0, x1 = x, x + w + .03
            if y1 == wy0 or y0 == wy1 or (y0, y1) != (1.9, 9.2): x0, x1 = x, x + w + .03
            A(('card', move(board(x1 - x0, y1 - y0, .05, .006, c, .035), ((x0 + x1) / 2, (y0 + y1) / 2, -5.0 + R.normal(0, .006) + .008 * (k % 2)), rz(R.normal(0, .0016)))))
        x += w; k += 1
    # pasted paper flowers. One in a while is not a flower.
    odd = 0
    for j in range(5):
        for i in range(15):
            x = -8.8 + i * 1.27 + (j % 2) * .63 + R.normal(0, .05); y = 2.75 + j * 1.38 + R.normal(0, .05)
            if wx0 - .5 < x < wx1 + .5 and wy0 - .5 < y < wy1 + .6 or x > 9 or np.hypot(x + 3.6, y - 5.35) < 2.0: continue
            odd += 1; t = rz(R.uniform(0, 6.28)); z = -4.955
            if odd % 11 == 5: h = flat([(-.09, -.24), (.09, -.24), (.12, -.02), (.24, .05), (.22, .12), (.12, .09), (.12, .26), (.07, .28), (.04, .13), (.0, .31), (-.05, .30), (-.04, .12), (-.11, .25), (-.16, .22), (-.11, .05)], .02, (.94, .62, .58)); A(('card', move(h, (x, y, z), rz(R.normal(0, .3)))))
            else: A(('card', move(flat(star(5, .235, .11, True), .02, [(.96, .60, .55), (.62, .80, .84), (.99, .97, .90)][(i + j) % 3]), (x, y, z), t))); A(('card', move(flat(star(1, .06, .06, k=12), .03, (.98, .76, .30)), (x, y, z + .015), t)))
    # ---- lolly-stick panelling
    x = -9.4
    while x < 9.45: A(('wood', move(stick(2.15 + R.normal(0, .02), .305, .06, (.60, .84, .74), .07), (x, 1.0, -4.93 + R.normal(0, .008)), rz(R.normal(0, .008))))); x += .315
    A(('wood', move(board(19, .20, .16, .03, WHITE), (0, 2.08, -4.88)))); A(('wood', move(board(19, .30, .14, .03, WHITE), (0, .15, -4.86))))
    # ---- side walls: card flats with braces, open to the front
    for s in (-1, 1):
        Rm = ry(-s * 1.32); c0 = V(s * 9.35, 0, -5.0); u = Rm @ V(s, 0, 0); 
        for k in range(8):
            if s < 0 and k in (3, 4, 5): seg = [(4.95, 9.2)]
            else: seg = [(1.9, 9.2)]
            for (y0, y1) in seg: p = c0 + u * (k * 1.0 + .5); A(('card', move(board(1.02, y1 - y0, .05, .006, [(.62, .83, .90), (.72, .88, .93)][k % 2], .03), (p[0], (y0 + y1) / 2, p[2]), Rm)))
        for k in range(26):
            d = .16 + k * .315
            if s < 0 and 2.85 < d < 6.15: continue
            p = c0 + u * d; A(('wood', move(stick(2.15 + R.normal(0, .02), .305, .06, (.98, .74, .52), .07), (p[0] - s * .05, 1.0, p[2]), Rm @ rz(R.normal(0, .008)))))
        for (d0, d1) in (((0, 2.85), (6.15, 8.1)) if s < 0 else ((0, 8.1),)): p = c0 + u * (d0 + d1) / 2; A(('wood', move(board(d1 - d0, .20, .16, .03, WHITE), (p[0] - s * .1, 2.08, p[2]), Rm)))
        p = c0 + u * 8.05; A(('wood', move(board(.14, 9.6, .5, .01, (.84, .66, .42)), (p[0], 4.45, p[2]), Rm)))
        if s < 0: door_at = (c0 + u * 4.5, Rm)
        else: mirror_at = (c0 + u * 3.6, Rm)
    # door frame (left wall)
    p, Rm = door_at; f = lambda q: tuple(p + Rm @ V(*q))
    for sx in (-1, 1): A(('wood', move(board(.24, 5.0, .22, .03, WHITE), f((sx * 1.55, 2.48, .02)), Rm)))
    A(('wood', move(board(3.5, .26, .24, .03, WHITE), f((0, 5.02, .02)), Rm))); A(('card', paint(move(board(3.2, 5.2, .06), f((0, 2.5, -.55)), Rm), (.05, .04, .05))))
    d = [('card', board(2.78, 4.78, .10, .02, (.93, .42, .33), .02))]
    for (px, py, w, h) in ((-.62, 1.15, .95, 1.5), (.62, 1.15, .95, 1.5), (-.62, -1.05, .95, 1.9), (.62, -1.05, .95, 1.9)): d += [('card', move(board(w, h, .06, .02, (.97, .53, .42), .02), (px, py, .06)))]
    d += [('wood', move(paint(sphere(.17, a=20, b=14), (.95, .78, .30)), (1.10, -.12, .24))), ('metal', move(paint(lathe([(.0, .03), (.12, .02), (.13, 0)][::-1], 18), (.7, .65, .55)), (1.10, -.12, .06)))]; props['door'] = (f((-1.39, 2.42, .0)), Rm, [(m, move(q, (1.39, 0, 0))) for m, q in d])
    # mirror (right wall)
    p, Rm = mirror_at; f = lambda q: tuple(p + Rm @ V(*q)); a = np.linspace(0, 2 * np.pi, 40, endpoint=False); A(('paint', paint(move(tube(np.stack([np.cos(a) * 1.05, np.sin(a) * 1.4, a * 0], 1), .14 + .025 * np.sin(a * 14), 8, close=True), f((0, 4.4, .1)), Rm), (.96, .76, .34)))); A(('metal', paint(move(flat(np.stack([np.cos(a) * 1.05, np.sin(a) * 1.4], 1), .03), f((0, 4.4, .06)), Rm), (.72, .78, .80))))
    # ---- window: sky on a roll of paper, cardboard hills
    cx, cy = (wx0 + wx1) / 2, (wy0 + wy1) / 2; W, H = wx1 - wx0, wy1 - wy0
    for sx in (-1, 0, 1): A(('wood', move(board(.22 if sx else .13, H + .3, .20, .03, WHITE), (cx + sx * W / 2, cy, -4.90))))
    for sy in (-1, 0, 1): A(('wood', move(board(W + .3, .22 if sy else .13, .22 if sy else .15, .03, WHITE), (cx, cy + sy * H / 2, -4.90 if sy else -4.93))))
    A(('wood', move(board(W + .9, .14, .7, .03, WHITE), (cx, wy0 - .12, -4.62))))
    for s, w in ((-1, 0), (1, 0)): A(('card', move(board(.05, 6, 2.6, .01, (.93, .82, .66)), (cx + s * (W / 2 + .25), cy, -6.3))))
    A(('card', move(board(W + .6, .05, 2.6, .01, (.80, .80, .60)), (cx, wy0 - .45, -6.3))))
    for k, (c, h0, ph, zz) in enumerate((((.50, .72, .50), 1.55, .3, -6.9), ((.62, .80, .46), 1.05, 2.0, -6.3), ((.78, .86, .50), .55, 4.4, -5.8))):
        xs = np.linspace(wx0 - .4, wx1 + .4, 26); ys = wy0 - .4 + h0 + .32 * np.sin(xs * 1.1 + ph) + .05 * np.sin(xs * 4 + ph); q = [(a, b) for a, b in zip(xs, ys)] + [(xs[-1], wy0 - .6), (xs[0], wy0 - .6)]; m = strip(xs, ys, wy0 - .6, zz, c); A(('card', m))
        for t in range(3): tx = wx0 + .4 + t * 1.45 + R.uniform(-.3, .3); ty = np.interp(tx, xs, ys); 
        if k == 1:
            for tx in (3.9, 5.6, 6.7): ty = np.interp(tx, xs, ys); A(('wood', move(stick(.6, .10, .05, (.7, .5, .3)), (tx, ty + .15, zz + .05)))); A(('felt', move(flat(star(6, .30, .25, True), .08, (.36, .62, .42)), (tx, ty + .55, zz + .08))))
    # curtains, gathered
    for s in (-1, 1):
        r, k = 26, 44; v = np.linspace(0, 1, r)[:, None]; u = np.linspace(0, 1, k)[None]; tie = np.exp(-((v - .60) / .16) ** 2); w = 1.35 * (1 - .52 * tie) * (1 + .12 * ss(.7, 1, v)); xx = cx + s * (W / 2 + .62 - (u * w)) ; yy = np.broadcast_to(wy1 + .30 - v * 4.35, xx.shape) + .05 * np.sin(u * 40) * (v > .97); zz = -4.62 + (.11 - .05 * tie) * np.sin(u * 2 * np.pi * 6.5 + 1.3 * np.sin(v * 3 + s)) + .035 * np.sin(u * 31 + v * 4) + .05 * v; G = np.stack([xx, yy, zz], -1); G = G if s > 0 else G; m = cloth(G, None, (.98, .50, .50) , .03); A(('gingham', m)); A(('velvet', paint(move(tube(np.stack([np.cos(a) * .42, a * 0, np.sin(a) * .2], 1), .06, 8, close=True), (cx + s * (W / 2 + .28), wy1 + .3 - .60 * 4.35, -4.62)), (.96, .80, .36))))
    A(('wood', paint(tube([(cx - W / 2 - 1.0, wy1 + .42, -4.55), (cx + W / 2 + 1.0, wy1 + .42, -4.55)], .07, 10), (.85, .60, .34))))
    for s in (-1, 1): A(('wood', move(paint(sphere(.15, a=16, b=12), CORAL), (cx + s * (W / 2 + 1.05), wy1 + .42, -4.55))))
    for i in range(16): xx = cx - W / 2 - .6 + (i if i < 8 else i + .0) * (W + 1.2) / 15; q = np.stack([a * 0, np.cos(a) * .10, np.sin(a) * .10], 1)[::4]; A(('brass', paint(move(tube(q, .016, 5, close=True), (xx, wy1 + .40, -4.55)), (.8, .65, .35)))) if abs(xx - cx) > .7 else None
    # ---- the wall clock (face only; hands are props)
    C = V(-3.6, 5.35, -4.86); rad = 1.62; A(('wood', move(paint(lathe([(0, .16), (rad - .05, .16), (rad, .12), (rad, 0)][::-1], 56), (.98, .93, .80)), C))); A(('paint', move(paint(tube(np.stack([np.cos(a) * rad, np.sin(a) * rad, a * 0 + .13], 1), .14, 10, close=True), (.28, .50, .74)), C)))
    for k in range(60):
        t = np.pi / 2 - k * np.pi / 30; A(('felt' if k % 5 == 0 else 'card', move(board(.035 if k % 5 else .06, .10, .03, .008, (.30, .25, .30)), C + V(np.cos(t) * 1.40, np.sin(t) * 1.40, .17), rz(t - np.pi / 2))))
    for k in range(1, 13):
        g, w = glyphs(str(k), .52, font, .07, .034, .05); t = np.pi / 2 - k * np.pi / 6; c = [CORAL, (.20, .52, .50), (.90, .62, .16), (.45, .32, .60)][k % 4]
        for ch, m, x in g: A(('felt', move(dye(m, c, k, .12), C + V(np.cos(t) * 1.10 + x - w / 2, np.sin(t) * 1.10, .20), rz(R.normal(0, .09)))))
    A(('wood', move(board(1.5, 1.5, .5, .04, (.28, .50, .74)), C + V(0, -2.15, .05)))); A(('card', move(board(1.2, 1.2, .1, .02, (.12, .09, .12)), C + V(0, -2.15, .28))))
    for sx in (-1, 1): A(('wood', move(board(.12, 1.42, .12, .02, WHITE), C + V(sx * .62, -2.15, .33)))); A(('wood', move(board(1.42, .12, .12, .02, WHITE), C + V(0, -2.15 + sx * .62, .33))))
    # ---- matchbox drawers
    for i in range(3):
        for j in range(3):
            X, Y = -8.1 + i * 1.16, .42 + j * .72; dd = R.uniform(0, .22) if (i, j) != (1, 1) else .55; A(('card', move(board(1.12, .68, 1.3, .015, [(.93, .72, .34), (.88, .40, .32), (.36, .60, .66)][(i + j) % 3], .04), (X, Y, -4.05)))); A(('card', move(board(.98, .54, 1.2, .01, (.93, .89, .78)), (X, Y, -3.98 + dd)))); A(('card', move(flat(star(8, .20, .17, True), .015, (.98, .94, .80)), (X, Y, -3.37 + dd)))); A(('wood', move(paint(sphere(.085, a=14, b=10), [(.8, .2, .2), (.2, .4, .7), (.95, .8, .3)][(i * 2 + j) % 3]), (X, Y, -3.31 + dd))))
    A(('wood', move(board(3.75, .13, 1.5, .02, (.90, .68, .42)), (-6.94, 2.62, -4.0))))
    # pin-cushion cactus on the chest, a card television
    m = mesh(lambda p: smin(smin(ell(p, (0, .55, 0), (.34, .58, .34)), cap(p, (.25, .5, 0), (.52, .62, 0), .12), .08), cap(p, (.52, .62, 0), (.54, .95, 0), .12), .06) + .022 * np.cos(np.arctan2(p[:, 0], p[:, 2]) * 9), (-.5, -.1, -.5), (.8, 1.3, .5), .05); A(('felt', move(dye(m, (.30, .58, .40), 3), (-8.0, 2.98, -3.95)))); A(('clay', move(paint(lathe([(.0, 0), (.30, 0), (.42, .42), (.46, .42), (.46, .5), (.38, .5), (.36, .40), (0, .40)], 28), (.86, .46, .30)), (-8.0, 2.69, -3.95), rx(-np.pi / 2))))
    for k in range(34): t = R.uniform(0, 6.28); h = R.uniform(.25, 1.05); rr = .34 * np.sqrt(max(0, 1 - ((h - .55) / .60) ** 2)); n = V(np.cos(t), .35, np.sin(t)); b = V(-8.0, 2.98 + h, -3.95) + V(np.cos(t) * rr, 0, np.sin(t) * rr); A(('metal', paint(tube([b, b + n * .17], .007, 4), (.8, .8, .8)))); A(('plastic', move(paint(sphere(.024, a=8, b=6), [(.9, .2, .2), (.98, .85, .3), (.3, .5, .9), (.95, .95, .9)][k % 4]), b + n * .18)))
    A(('card', move(board(1.5, 1.15, .9, .05, (.88, .55, .30), .02), (-6.5, 3.28, -4.05)))); A(('card', move(board(.98, .82, .06, .03, (.97, .93, .84)), (-6.62, 3.30, -3.59)))); A(('plastic', paint(move(sphere(1.0, a=24, b=10, z0=.88), (-6.62, 3.30, -4.36), s=(.86, .70, .86)), (.05, .06, .07))))
    for k in (0, 1): A(('wood', move(paint(lathe([(0, .08), (.08, .08), (.09, 0)][::-1], 14), (.95, .85, .6)), (-5.93, 3.5 - k * .3, -3.60)))); A(('metal', paint(tube([(-6.5, 3.85, -4.1), (-6.5 + (k - .5) * 1.3, 4.75, -4.15)], .02, 6), (.75, .72, .65)))); A(('plastic', move(paint(sphere(.05, a=10, b=8), CORAL), (-6.5 + (k - .5) * 1.3, 4.78, -4.15))))
    # ---- shelf with jars of saved time, folded-paper books
    A(('wood', move(board(3.6, .12, .85, .02, (.92, .70, .44)), (.75, 3.55, -4.55))))
    for sx in (-1, 1): A(('wood', move(board(.12, .5, .6, .03, (.86, .62, .38)), (.75 + sx * 1.4, 3.25, -4.6))))
    x = -.95
    for k, c in enumerate([CORAL, (.25, .50, .55), BUTTER, (.55, .40, .60), WHITE, (.80, .30, .35), MINT]): w = R.uniform(.12, .24); h = R.uniform(.75, 1.05); tl = .16 if k == 6 else R.normal(0, .015); A(('linen', move(board(w, h, .62, .02, c), (x + w / 2, 3.62 + h / 2, -4.5), rz(-tl)))); A(('card', move(board(w * .7, h - .06, .58, .005, (.95, .92, .82)), (x + w / 2, 3.62 + h / 2, -4.46), rz(-tl)))); x += w + .015
    for i, X in enumerate((.95, 1.55, 2.12)):
        prof = [(0, 0), (.22, 0), (.24, .04), (.24, .52), (.18, .60), (.18, .68)]; A(('dome', paint(move(lathe(prof, 26), (X, 3.62, -4.5), rx(-np.pi / 2)), (1, 1, 1)))); A(('wood', paint(move(lathe([(0, .0), (.20, .0), (.20, .12), (0, .13)], 22), (X, 4.29, -4.5), rx(-np.pi / 2)), (.8, .58, .34))))
        for k in range(34 if i else 30): t = R.uniform(0, 6.28); q = R.uniform(0, .17); b = lathe([(0, .02), (.055, .025), (.062, 0), (.055, -.02), (0, -.02)][::-1], 10); A(('plastic', move(paint(b, [CORAL, WHITE, BLUE, BUTTER, MINT, (.3, .2, .15)][R.integers(6)]), (X + np.cos(t) * q, 3.66 + k * .0145, -4.5 + np.sin(t) * q), rx(R.uniform(0, 3)) @ rz(R.uniform(0, 3)))))
    # ---- portraits: five friends and one empty frame
    for k, (X, Y, w, h) in enumerate(((-.62, 5.55, .92, 1.15), (.52, 5.95, .80, 1.0), (.50, 4.85, .74, .74), (1.55, 5.75, .95, 1.2), (2.45, 5.05, .72, .9), (2.42, 6.35, .72, .9))):
        t = rz(R.normal(0, .03)); fc = [(.90, .66, .30), (.55, .36, .22), PINK, (.30, .55, .55), (.62, .36, .50), (.85, .80, .70)][k]
        for sx in (-1, 1): A(('paint', move(board(.10, h + .1, .09, .02, fc), V(X, Y, -4.92) + t @ V(sx * w / 2, 0, 0), t))); A(('paint', move(board(w + .1, .10, .09, .02, fc), V(X, Y, -4.92) + t @ V(0, sx * h / 2, 0), t)))
        A(('linen', move(board(w, h, .03, .004, (.96, .92, .80)), (X, Y, -4.955), t))); z = -4.93
        if k == 0: A(('felt', move(flat([(-.26, -.40), (.26, -.40), (.27, .0), (.18, .30), (0, .38), (-.18, .30), (-.27, .0)], .04, (.94, .37, .22)), (X, Y, z), t))); fx = [(-.09, .16), (.10, .15)]
        if k == 1: A(('tweed', move(board(.38, .62, .04, .02, (.50, .58, .47)), (X, Y - .06, z), t))); fx = [(-.09, .10), (.09, .09)]
        if k == 2: A(('gingham', move(flat(star(1, .23, .23, k=24), .04, (.95, .55, .58)), (X, Y - .03, z), t))); A(('cord', move(flat([(-.05, 0), (.05, 0), (.06, .22), (-.05, .22)], .03, (.55, .72, .62)), (X - .14, Y + .12, z), rz(.4)))); fx = [(-.09, .02), (.09, .01)]
        if k == 3: A(('knit', wuv(move(flat([(-.15, -.50), (.15, -.50), (.15, .10), (.24, .14), (.24, .30), (0, .42), (-.15, .34)], .04, (.10, .44, .44)), (X, Y, z), t)))); fx = [(-.04, .26), (.10, .27)]
        if k == 4: A(('velvet', move(flat([(-.28, -.32), (.28, -.32), (.20, .05), (.13, .26), (0, .33), (-.13, .26), (-.20, .05)], .04, (.40, .15, .24)), (X, Y, z), t))); fx = [(-.06, .10), (.07, .10)]
        if k < 5: [A(('plastic', move(paint(sphere(.035, a=10, b=8), (.03, .03, .03)), V(X, Y, z + .03) + t @ V(a_, b_, 0)))) for a_, b_ in fx]
    # ---- sofa: stuffed corduroy, sagging where she sits
    sx0 = V(4.6, 0, -2.75)
    def sf(p):
        q = p; d = box(q, (0, .78, .15), (2.15, .42, 1.0), .25) + .10 * np.exp(-((q[:, 0] + .3) ** 2 / .9 + (q[:, 2] - .3) ** 2 / .6)) * ss(.7, 1.1, q[:, 1]); d = np.minimum(d, box(q, (0, 1.75, -.75), (2.2, 1.05, .38), .32) - .04 * np.cos(q[:, 0] * 2.95) * ss(1, 1.5, q[:, 1]))
        for s in (-1, 1): d = np.minimum(d, smin(box(q, (s * 2.3, .85, .1), (.36, .62, 1.05), .25), cap(q, (s * 2.32, 1.45, -.8), (s * 2.32, 1.42, 1.08), .40), .1))
        for bx in (-1.45, -.48, .48, 1.45): d = d + .10 * np.exp(-((q[:, 0] - bx) ** 2 + (q[:, 1] - 2.0) ** 2) / .04) * (q[:, 2] < .1) * (q[:, 2] > -.7)
        return d + .02 * noise(q, 2.2, 3)
    m = mesh(sf, (-2.9, .2, -1.4), (2.9, 3.0, 1.5), .085, 2); m['ao'] = None; m.pop('ao'); A(('cord', move(dye(m, (.42, .70, .66), 4, .08), sx0)))
    for bx in (-1.45, -.48, .48, 1.45): A(('plastic', move(paint(button(.10, .05), (.95, .82, .5)), sx0 + V(bx, 2.0, -.44))))
    for a_ in (-1, 1):
        for b_ in (-1, 1): A(('wood', move(paint(lathe([(0, 0), (.10, 0), (.16, .36), (0, .36)], 14), (.70, .45, .26)), sx0 + V(a_ * 2.0, 0, .15 + b_ * .8), rx(-np.pi / 2))))
    m = mesh(lambda p: smax(box(p, (0, 0, 0), (.62, .62, .30), .28), -9 * np.ones(len(p)), .01) + .12 * (np.abs(p[:, 0]) * np.abs(p[:, 1])) * -1 + .02 * noise(p, 2, 4), (-.95, -.95, -.5), (.95, .95, .5), .06); A(('gingham', move(dye(m, (.98, .80, .45), 3, .05), sx0 + V(-1.5, 1.72, .12), rz(.35) @ rx(-.3))))
    # ---- thread-spool table
    T0 = V(-2.3, 0, -.9); prof = [(0, 0), (1.02, 0), (1.05, .04), (1.05, .20), (.98, .26), (.50, .30), (.50, 1.24), (.98, 1.28), (1.05, 1.34), (1.05, 1.50), (1.02, 1.54), (.16, 1.54), (.15, 1.50), (0, 1.50)]; A(('wood', move(paint(lathe(prof, 48), (.92, .70, .44)), T0, rx(-np.pi / 2)))); q = np.linspace(0, 1, 900); rr = .55 + .19 * np.sin(np.pi * q) ** .3; A(('thread', paint(move(tube(np.stack([np.cos(q * 2 * np.pi * 21) * rr, .32 + q * .90, np.sin(q * 2 * np.pi * 21) * rr], 1), .030, 5, uvk=3), T0), (.88, .30, .30))))
    # teapot: pinched clay (lid is a prop). A doctor lives in it.
    tp = T0 + V(.05, 1.54, 0); body = lambda p: np.maximum(np.abs(smin(ell(p, (0, .62, 0), (.80, .64, .80)), cap(p, (0, 1.05, 0), (0, 1.22, 0), .52), .15) + .018 * noise(p, 5, 3)) - .035, p[:, 1] - 1.22); full = lambda p: np.minimum(smin(body(p), np.maximum(smin(cap(p, (.70, .45, 0), (1.12, .95, 0), .15, .11), cap(p, (1.12, .95, 0), (1.28, 1.22, 0), .11, .09), .08), -np.hypot(np.hypot(p[:, 0], p[:, 1] - .62), p[:, 2]) + .74), .06), np.maximum(np.abs(np.hypot(p[:, 0] + .82, (p[:, 1] - .68) * 1.0) - .36) - .0, 0) * 0 + np.hypot(np.hypot(p[:, 0] + .82, p[:, 1] - .68) - .36, p[:, 2]) - .075); m = mesh(lambda p: smax(full(p), -p[:, 1] + .0, .04), (-1.4, -.1, -1), (1.5, 1.4, 1), .06); A(('clay', move(dye(m, (.36, .60, .72), 4, .1), tp)))
    for t in np.linspace(0, 6.28, 7)[:-1]: q = V(np.cos(t) * .80, .62, np.sin(t) * .80); n = V(np.cos(t), 0, np.sin(t)); A(('paint', move(flat(star(5, .13, .06, True), .02, (.98, .93, .82)), tp + q, frame(n)))) if abs(np.sin(t)) > .3 else None
    props['lid'] = (tuple(tp + V(0, 1.22, 0)), np.eye(3), [('clay', dye(move(lathe([(0, .30), (.30, .20), (.52, .06), (.54, 0), (.46, -.02), (0, -.02)][::-1], 30), R=rx(-np.pi / 2)), (.36, .60, .72), 4, .1)), ('wood', move(paint(sphere(.12, a=16, b=12), CORAL), (0, .36, 0)))])
    # thimble cups
    for (X, Z, tl) in ((-.72, .42, 0), (.62, .62, 0), (-.2, .74, 0)): th = lathe([(.0, .02), (.12, .02), (.12, .30), (.155, .02), (.165, .0), (.165, .02), (.13, .34), (0, .34)][3:7], 20); A(('thimble', paint(move(th, T0 + V(X, 1.88, Z), rx(np.pi / 2)), (.80, .76, .68))))
    # ---- lamp: a cake case on a pencil
    L0 = V(8.2, 0, -3.9); A(('wood', paint(move(lathe([(0, 0), (.75, 0), (.75, .12), (.5, .2), (0, .2)], 30), L0, rx(-np.pi / 2)), (.95, .60, .40)))); A(('paint', paint(tube([L0 + V(0, .15, 0), L0 + V(.03, 4.3, 0)], .115, 6), (.96, .74, .22)))); m = lathe([(.42, .9), (.95, 0)], 72); a_ = np.arctan2(m['p'][:, 1], m['p'][:, 0]); m['p'][:, :2] *= (1 + .05 * np.sign(np.sin(a_ * 24)))[:, None]; m = normals(m); A(('lampshade', paint(join([move(m, L0 + V(.03, 4.0, 0), rx(-np.pi / 2)), dict(p=move(m, L0 + V(.03, 4.0, 0), rx(-np.pi / 2))['p'], n=-move(m, R=rx(-np.pi / 2))['n'], i=m['i'][:, ::-1])]), (.99, .84, .72))))
    # ---- toy chest with a strap. "Tidy up" is painted on it later.
    B0 = V(7.4, 0, .9); Rb = ry(-.55)
    for (w, h, d, q) in ((2.3, 1.15, .1, (0, .62, .68)), (2.3, 1.15, .1, (0, .62, -.68)), (.1, 1.15, 1.3, (1.1, .62, 0)), (.1, 1.15, 1.3, (-1.1, .62, 0)), (2.3, .1, 1.4, (0, .08, 0))): A(('wood', move(board(w, h, d, .02, (.55, .76, .86)), B0 + Rb @ V(*q), Rb)))
    for sx in (-1, 1): A(('brass', move(board(.12, 1.2, 1.5, .02, (.82, .62, .34)), B0 + Rb @ V(sx * .8, .62, 0), Rb)))
    props['chest'] = (tuple(B0 + Rb @ V(0, 1.22, -.68)), Rb, [('wood', move(board(2.4, .14, 1.52, .03, (.62, .82, .90)), (0, .06, .70))), ('brass', move(board(.12, .16, 1.56, .02, (.82, .62, .34)), (-.8, .06, .7))), ('brass', move(board(.12, .16, 1.56, .02, (.82, .62, .34)), (.8, .06, .7)))])
    # ---- bunting and clouds on strings
    X = np.linspace(-9.2, 9.2, 60); st = np.stack([X, 8.35 - .75 * np.cos(X * .34) * 1 + .0 * X, -4.3 + 0 * X], 1); st[:, 1] = 7.75 + .75 * (np.abs(np.sin(X * .34)) ** 1.3); A(('thread', paint(tube(st, .022, 5, uvk=3), (.95, .9, .8))))
    for k in range(17): x = -8.8 + k * 1.1; y = np.interp(x, X, st[:, 1]); t = rz(np.arctan2(np.interp(x + .1, X, st[:, 1]) - np.interp(x - .1, X, st[:, 1]), .2) * .7 + R.normal(0, .05)); A((['felt', 'gingham', 'cord', 'waffle', 'linen'][k % 5], move(flat([(-.38, 0), (.38, 0), (.02, -.80)][::-1], .035, [CORAL, PINK, MINT, BUTTER, (.55, .75, .92)][k % 5]), (x, y - .01, -4.26), t @ rx(R.normal(0, .06)))))
    for (X_, Y, Z, s) in ((-7.4, 7.3, -2.6, 1.0), (-.6, 7.9, -3.2, .8), (1.9, 7.35, -1.8, .62), (8.0, 7.5, -2.2, .85)):
        f = lambda p: smin(smin(ell(p, (0, 0, 0), (.80, .36, .34)), ball(p, (-.35, .25, 0), .36), .12), smin(ball(p, (.28, .30, .02), .42), ball(p, (.70, .05, 0), .28), .1), .12) + .05 * noise(p, 3.5, 4); m = mesh(f, (-1.1, -.6, -.7), (1.2, 1.0, .7), .075); A(('curl', move(dye(m, (.97, .95, .92), 2, .04), (X_, Y, Z), s=s))); A(('thread', paint(tube([(X_, Y + .3, Z), (X_ + .02, 13, Z)], .008, 4), (.95, .95, .95))))
    # ---- alphabet blocks, crayon, a spare button on the floor
    for (X_, Z, h, t, c) in ((-5.0, .9, 0, .3, PINK), (-5.55, 1.2, 0, -.5, MINT), (-5.2, 1.0, .62, .8, BUTTER)): A(('wood', move(board(.60, .60, .60, .05, (.93, .75, .50)), (X_, .30 + h, Z), ry(t)))); g, w = glyphs({0: 'ㄱ', 1: 'ㄴ', 2: 'ㄷ'}[[PINK, MINT, BUTTER].index(c)], .5, font, .04, .035, .03); [A(('paint', move(paint(m, c), V(X_, .30 + h, Z) + ry(t) @ V(0, .0, .31), ry(t)))) for ch, m, x in g]
    A(('paint', paint(move(tube([(0, 0, 0), (1.1, 0, 0)], .10, 12), (5.6, .10, 2.6), ry(.5)), (.25, .50, .78)))); A(('paint', paint(move(lathe([(.10, 0), (.03, .22), (0, .23)], 12), V(5.6, .10, 2.6) + ry(.5) @ V(1.1, 0, 0), ry(.5 + np.pi / 2)), (.25, .50, .78))))
    A(('plastic', move(paint(button(.20, .07), (.85, .25, .22)), (2.7, .05, 3.9), rx(-np.pi / 2))))
    # ---- the guest's little desk at the front (blurred foreground; the jar stands here)
    A(('wood', move(board(5.4, .14, 1.25, .03, (.93, .72, .46)), (0, 1.36, 6.6)))); [A(('wood', paint(tube([(s * 2.45, 1.3, 6.6 + z), (s * 2.6, 0, 6.6 + z * 1.2)], .09, 10), (.86, .62, .38)))) for s in (-1, 1) for z in (-.42, .42)]
    A(('gingham', move(paint(flat([(-1.3, -.5), (1.3, -.5), (1.3, .5), (-1.3, .5)], .025), (.55, .74, .90)), (-.9, 1.445, 6.6), rx(-np.pi / 2) @ rz(.04))))

    # ==== the dark side: the studio the set stands in
    B = stu.append; B(('card', paint(move(board(44, .1, 30, .01), (0, -2.6, 17)), (.085, .08, .085))))
    for (x0, z0, x1, z1) in ((-3, 11, -1.8, 11), (-2.4, 10.4, -2.4, 11.6), (2.4, 12.4, 3.6, 12.4), (3, 11.8, 3, 13)): c = V((x0 + x1) / 2, -2.54, (z0 + z1) / 2); B(('tape2', move(board(max(abs(x1 - x0), .28), .015, max(abs(z1 - z0), .28), .002, (.92, .80, .20)), c)))
    # the film camera, enormous
    cz = 14.6; B(('metal2', paint(move(board(3.2, 3.6, 5.2, .15), (0, 6.4, cz + 2.8)), (.07, .07, .075)))); B(('metal2', paint(move(lathe([(1.35, 0), (1.5, .3), (1.5, 1.6), (1.25, 1.7), (1.25, 2.6), (1.45, 2.7), (1.45, 3.2), (1.25, 3.25), (1.2, 2.9), (.0, 2.75)], 48), (0, 6.4, cz + .3), ry(np.pi)), (.06, .06, .065)))); B(('glass', paint(move(sphere(1.6, a=32, b=8, z0=.70), (0, 6.4, cz - 1.05), ry(np.pi)), (.03, .02, .06)))); B(('metal2', paint(move(board(1.5, 1.0, 1.8, .1), (0, 8.7, cz + 2.4)), (.07, .07, .075))))
    for t in (0.6, 2.7, 4.71): e = V(np.cos(t) * 4.6, -2.6, cz + 2.8 - np.sin(t) * 4.6); B(('metal2', paint(tube([(0, 4.6, cz + 2.8), e], .30, 12), (.10, .10, .11)))); B(('plastic', move(paint(sphere(.45, a=16, b=12), (.05, .05, .05)), e + V(0, .2, 0))))
    # softbox on a stand, coffee mug, crew chair leg, cables
    kp = V(-7, 11, 11); n = norm(V(0, 1.5, 0) - kp); Rk = frame(n); B(('soft', paint(move(board(5, 4, .1, .02), kp, Rk), (1, 1, 1)))); B(('card', paint(move(join([board(5.2, .1, 1.2), move(board(5.2, .1, 1.2), (0, 4, 0))]), kp - Rk @ V(0, 2, .6), Rk), (.05, .05, .05)))); B(('metal2', paint(tube([kp - n * .8, V(-9.5, 4, 14), V(-9.8, -2.6, 14.2)], .16, 10), (.12, .12, .13))))
    mg = V(8.5, -2.55, 12.0); B(('paint', paint(move(lathe([(0, 0), (1.5, 0), (1.6, .2), (1.6, 3.4), (1.5, 3.4), (1.45, .5), (0, .45)], 40), mg, rx(-np.pi / 2)), (.90, .88, .82)))); a = np.linspace(-1.6, 1.6, 16); B(('paint', paint(tube(np.stack([mg[0] + 1.5 + np.cos(a) * 1.0, mg[1] + 1.8 + np.sin(a) * 1.05, mg[2] + a * 0], 1), .20, 10), (.90, .88, .82)))); B(('plastic', paint(move(lathe([(0, 2.7), (1.46, 2.7)][::-1], 30), mg, rx(-np.pi / 2)), (.06, .03, .015))))
    for k in range(4): q = np.linspace(0, 1, 40); B(('plastic', paint(tube(np.stack([-10 + 22 * q + np.sin(q * 9 + k) * .8, q * 0 - 2.5, 10.2 + k * .5 + np.sin(q * 7 + k * 2) * 1.2 + 3 * q], 1), .11, 7), [(.05, .05, .05), (.05, .05, .05), (.45, .12, .08), (.05, .05, .05)][k])))
    # the rail with six hooks, behind you
    B(('wood', move(board(17.5, .5, .3, .03, (.55, .40, .26)), (0, 6.3, 20)))); [B(('metal2', paint(tube([(s * 8.4, 6.3, 20), (s * 8.4, -2.6, 20)], .16, 10), (.13, .13, .14)))) for s in (-1, 1)]
    for k in range(6): X = -7 + k * 2.8; h = np.array([(X, 6.3, 19.85), (X, 6.2, 19.5), (X, 5.85, 19.3), (X, 5.6, 19.45), (X, 5.65, 19.65)]); B(('brass', paint(tube(walk(h, .08), .05, 8), (.75, .62, .38)))); B(('tag', move(card([(-.6, -.22), (.6, -.22), (.6, .22), (-.6, .22)], .03), (X, 6.95, 19.82), ry(np.pi))))
    # the way out: a door made for people our size
    B(('card', move(board(9, 13, .3, .02, (.10, .10, .11)), (15, 3.9, 21)))); 
    # ---- props that move
    H = lambda L, w, c: flat([(-w * .5, -.28), (w * .5, -.28), (w * .62, L * .62), (w * 1.3, L * .66), (0, L), (-w * 1.3, L * .66), (-w * .62, L * .62)], .05, c)
    props['hour'] = (tuple(C + V(0, 0, .30)), np.eye(3), [('felt', dye(H(.78, .16, CORAL), CORAL, 2, .12)), ('thread', running(lambda p: np.abs(p[:, 2]) - .026, [(0, -.15, .03), (0, .6, .03)], .07, .05, .010, (.98, .9, .8)))])
    props['minute'] = (tuple(C + V(0, 0, .38)), np.eye(3), [('felt', dye(H(1.25, .12, (.20, .40, .62)), (.20, .40, .62), 2, .12)), ('thread', running(lambda p: np.abs(p[:, 2]) - .026, [(0, -.15, .03), (0, 1.05, .03)], .07, .05, .010, (.98, .9, .8))), ('plastic', move(paint(button(.13, .06), (.95, .80, .35)), (0, 0, .06)))])
    a = np.linspace(0, 2 * np.pi, 24, endpoint=False); props['pend'] = (tuple(C + V(0, -1.55, .36)), np.eye(3), [('brass', paint(tube([(0, 0, 0), (0, -.72, 0)], .022, 6), (.85, .68, .38))), ('brass', move(paint(lathe([(0, .05), (.17, .04), (.20, 0), (.17, -.04), (0, -.05)][::-1], 28), (.90, .72, .38)), (0, -.80, 0)))])
    props['key'] = ((0, 0, 0), np.eye(3), [('brass', paint(join([tube([(0, 0, 0), (0, .55, 0)], .055, 10), tube(np.stack([np.cos(a) * .17 - .17, np.sin(a) * .20 + .72, a * 0], 1), .045, 8, close=True), tube(np.stack([np.cos(a) * .17 + .17, np.sin(a) * .20 + .72, a * 0], 1), .045, 8, close=True), tube([(0, .5, 0), (0, .75, 0)], .05, 8)]), (.88, .68, .36)))])
    ray = star(12, .62, .42, True, 96); props['sun'] = ((cx, cy, -6.95), np.eye(3), [('card', flat(ray, .04, (.99, .74, .20))), ('felt', move(paint(sphere(.40, a=28, b=10, z0=.3), (.99, .82, .30)), (0, 0, -.10))), ('plastic', join([move(paint(sphere(.04, a=10, b=8), INKY), (s * .12, .06, .28)) for s in (-1, 1)])), ('thread', join([whip(lambda p: ball(p, (0, 0, -.10), .40), [(x_, -.08 - .06 * (1 - (x_ / .16) ** 2), .3) for x_ in np.linspace(-.16, .16, 12)], .02, .035, .009, (.7, .2, .1), .8, .015), paint(tube([(0, .5, 0), (0, 7, 0)], .010, 4), (.95, .95, .9))]))])
    mo = [(np.cos(t) * .45, np.sin(t) * .45) for t in np.linspace(.9, 5.4, 26)] + [(np.cos(t) * .36 + .22, np.sin(t) * .36) for t in np.linspace(5.05, 1.25, 20)]; mm = strip2(mo, .05, (.93, .92, .84)); props['moon'] = ((cx, cy, -6.95), np.eye(3), [('felt', mm), ('thread', paint(tube([(-.2, .4, 0), (-.2, 7, 0)], .010, 4), (.95, .95, .9))), ('plastic', move(paint(sphere(.03, a=10, b=8), INKY), (-.28, .08, .04)))])
    jp = [(0, 0), (.50, 0), (.56, .06), (.56, 1.05), (.48, 1.25), (.42, 1.30), (.42, 1.42), (.46, 1.46)]; props['jar'] = ((1.35, 1.43, 6.45), np.eye(3), [('dome', paint(move(lathe(jp, 40), R=rx(-np.pi / 2)), (1, 1, 1)))]); props['jarlid'] = ((1.35, 2.87, 6.45), np.eye(3), [('wood', paint(move(lathe([(0, 0), (.42, 0), (.43, .02), (.50, .06), (.50, .16), (0, .18)], 32), R=rx(-np.pi / 2)), (.86, .62, .36)))])
    props['button'] = ((0, 0, 0), np.eye(3), [('plastic', paint(button(.17, .06), (1, 1, 1)))])
    props['crumb'] = ((0, 0, 0), np.eye(3), [('wood', paint(move(lathe([(0, .10), (.26, .08), (.30, 0), (.26, -.06), (0, -.07)][::-1], 24), R=rx(-np.pi / 2)), (.86, .56, .28)))])
    g, w = glyphs('HAPPY LITTLE WORLD', 1.0, font, .24, .055, .13); cs = [CORAL, BUTTER, (.30, .62, .60), (.40, .52, .82), PINK]
    for k, (ch, m, x) in enumerate(g): props[f't{k}'] = ((x, 0, 0), np.eye(3), [('felt', dye(m, cs[k % 5], k, .14)), ('thread', join([running(lambda p: ball(p, (0, 0, 0), 9), [(0, 0, 0), (0, .01, 0)]) if 0 else paint(tube([(s * .12, .28, 0), (s * .12, 9, 0)], .010, 4), (.96, .95, .9)) for s in (-1, 1)]))])
    return dict(room=room, studio=stu), props
INKY = (.03, .025, .03)
def wuv(m): m['uv'] = m['p'][:, :2] * 7; return m
def strip(xs, ys, base, z, c, t=.05):
    n = len(xs); G = np.stack([np.stack([xs, ys, np.full(n, z)], 1), np.stack([xs, np.full(n, base), np.full(n, z)], 1)]); return cloth(G[::-1], None, c, t)
def strip2(q, t, c):
    """Outline that is not star-shaped (the moon): pair opposite points."""
    q = np.asarray(q); n = len(q); h = n // 2; a = q[:26]; b = q[26:][::-1]; b = np.stack([np.interp(np.linspace(0, 1, 26), np.linspace(0, 1, len(b)), b[:, k]) for k in (0, 1)], 1); G = np.stack([np.c_[a, a[:, 0] * 0 + t / 2], np.c_[b, b[:, 0] * 0 + t / 2]]); return cloth(G, None, c, t)
