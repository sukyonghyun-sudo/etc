"""The studio round the set: floor, drapes, flats seen from the side, lamps, cameras, boom. python tools/studio.py game/3d/studio.json
One unit is about 12 cm: the friends are hand puppets, the cameras are the size cameras are."""
import sys, json, zlib, base64, numpy as np
G = np.random.default_rng(4); V = lambda *a: np.array(a, float); norm = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
FL = -4.6; MATTE, GLOW, FLOOR, METAL, WOOD, DRAPE, SCREEN, CRATE = range(8); parts = []; lamps = []; feet = []
BLK, DARK, STEEL, PLY, RED, YEL = (.020, .020, .022), (.055, .055, .06), (.40, .40, .42), (.50, .33, .17), (.42, .03, .03), (.55, .36, .03)
def add(p, n, i, kind, c, gloss=.2, ao=None):
    p = np.asarray(p, float); c = np.broadcast_to(np.asarray(c, float), p.shape) * (1 if ao is None else np.asarray(ao)[:, None]); parts.append((p, np.broadcast_to(n, p.shape), np.asarray(i, int), np.full(len(p), kind), np.c_[np.sqrt(np.clip(c, 0, 1)), np.full(len(p), gloss)]))
def basis(d, up=(0, 1, 0)): z = norm(V(*d)); x = np.cross(V(*up), z); x = norm(x) if np.linalg.norm(x) > 1e-3 else V(1, 0, 0); return np.stack([x, np.cross(z, x), z])
def box(c, s, kind=MATTE, col=DARK, gloss=.25, R=np.eye(3), ch=.0):
    """An oriented box with a small chamfer, faces split so that edges stay crisp. R rows are its axes."""
    c, h = V(*c), V(*s) / 2; ch = min(ch or .06, h.min() * .45); F = []
    for a in range(3):
        b, d = (a + 1) % 3, (a + 2) % 3
        for q in (-1, 1): n = np.zeros(3); n[a] = q; Q = []; [Q.append(np.array([*(n * h)]) + np.eye(3)[b] * u * (h[b] - ch) + np.eye(3)[d] * w * (h[d] - ch)) for u, w in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; F.append((np.array(Q), n))
    for a in range(3):   # chamfers
        b, d = (a + 1) % 3, (a + 2) % 3
        for u in (-1, 1):
            for w in (-1, 1): e = np.eye(3); B, D = e[b] * u, e[d] * w; A = e[a] * (h[a] - ch); F.append((np.array([-A + B * h[b] + D * (h[d] - ch), A + B * h[b] + D * (h[d] - ch), A + B * (h[b] - ch) + D * h[d], -A + B * (h[b] - ch) + D * h[d]]), norm(B + D)))
    P = np.concatenate([f for f, _ in F]) @ R + c; N = np.repeat(np.array([n for _, n in F]), 4, 0) @ R; i = np.concatenate([[[k, k + 1, k + 2], [k, k + 2, k + 3]] for k in range(0, len(P), 4)]); add(P, N, i, kind, col, gloss)
def beam(a, b, w, h, kind=WOOD, col=PLY, gloss=.15): a, b = V(*a), V(*b); box((a + b) / 2, (w, h, np.linalg.norm(b - a)), kind, V(*col) * G.uniform(.82, 1.1), gloss, basis(b - a))
def tube(P, r, kind=METAL, col=STEEL, gloss=.6, k=10):
    P = np.asarray(P, float); m = len(P); r = np.broadcast_to(r, m); t = norm(np.gradient(P, axis=0)); x = np.cross(t, V(.13, .97, .2)); x = norm(x); y = np.cross(t, x); a = np.linspace(0, 2 * np.pi, k + 1); n = x[:, None] * np.cos(a)[None, :, None] + y[:, None] * np.sin(a)[None, :, None]; p = P[:, None] + n * r[:, None, None]; j, q = np.meshgrid(np.arange(m - 1), np.arange(k), indexing='ij'); A = (j * (k + 1) + q).ravel(); add(p.reshape(-1, 3), n.reshape(-1, 3), np.concatenate([np.stack([A, A + 1, A + k + 1], 1), np.stack([A + 1, A + k + 2, A + k + 1], 1)]), kind, col, gloss)
def cyl(a, b, r0, r1=None, kind=METAL, col=STEEL, gloss=.5, k=24, caps=(1, 1), capkind=None, capcol=None):
    a, b = V(*a), V(*b); r1 = r0 if r1 is None else r1; tube([a, a + (b - a) * .5, b], [r0, (r0 + r1) / 2, r1], kind, col, gloss, k); R = basis(b - a); an = np.linspace(0, 2 * np.pi, k + 1)[:-1]
    for on, c, r, s, last in ((caps[0], a, r0, -1, 0), (caps[1], b, r1, 1, 1)):
        if on: p = np.concatenate([[c], c + (np.cos(an)[:, None] * R[0] + np.sin(an)[:, None] * R[1]) * r]); add(p, R[2] * s, [[0, 1 + q, 1 + (q + 1) % k] for q in range(k)], capkind if last and capkind is not None else kind, capcol if last and capcol is not None else col, gloss)
def cable(P, r=.09, col=BLK):   # a soft line through the points
    P = np.asarray(P, float); t = np.linspace(0, 1, len(P)); u = np.linspace(0, 1, len(P) * 7); Q = np.stack([np.interp(u, t, P[:, k]) for k in range(3)], 1)
    for _ in range(5): Q[1:-1] = (Q[:-2] + Q[1:-1] * 2 + Q[2:]) / 4
    tube(Q, r, MATTE, col, .35, 7)
def drape(x0, x1, y0, y1, z, depth=.45, fold=1.5, yaw=0, at=(0, 0), col=BLK, step=.16):
    n = int((x1 - x0) / step); x = np.linspace(x0, x1, n); ph = np.cumsum(G.normal(1, .25, n).clip(.4)) * step / fold * 6.283; ys = np.linspace(y0, y1, 9); w = np.sin(ph) + .35 * np.sin(ph * 2.3 + 1); X, Y = np.meshgrid(x, ys); W = np.broadcast_to(w, X.shape) * (1 + .35 * (1 - (Y - y0) / (y1 - y0))) * depth
    p = np.stack([X, Y, z + W], -1); c, s = np.cos(yaw), np.sin(yaw); q = p - V(at[0], 0, at[1]); p = np.stack([q[..., 0] * c + q[..., 2] * s, q[..., 1], -q[..., 0] * s + q[..., 2] * c], -1) + V(at[0], 0, at[1]); g = norm(np.cross(np.gradient(p, axis=1), np.gradient(p, axis=0))); A = (np.arange(8)[:, None] * n + np.arange(n - 1)).ravel(); add(p.reshape(-1, 3), g.reshape(-1, 3), np.concatenate([np.stack([A, A + 1, A + n], 1), np.stack([A + 1, A + n + 1, A + n], 1)]), DRAPE, col, .05, (.35 + .65 * np.clip((W / depth + 1.3) / 2.6, 0, 1)).ravel())
def bag(x, z, y=FL, s=1.0, yaw=0.0):   # a sandbag slumped over a foot
    a, b = np.meshgrid(np.linspace(0, np.pi, 11), np.linspace(0, 2 * np.pi, 19), indexing='ij'); sg = lambda v, e: np.sign(v) * np.abs(v) ** e; p = np.stack([sg(np.cos(a), .7) * 1.25, sg(np.sin(a) * np.sin(b), .8) * .42 * (1 + .25 * np.cos(a) ** 2), sg(np.sin(a), .7) * np.cos(b) * .75], -1) * s; g = norm(np.cross(np.gradient(p, axis=0), np.gradient(p, axis=1))); g *= np.sign((g * p).sum(-1, keepdims=True).sum()); c, t = np.cos(yaw), np.sin(yaw); R = np.array([[c, 0, -t], [0, 1, 0], [t, 0, c]]); A = (np.arange(10)[:, None] * 19 + np.arange(18)).ravel(); add((p @ R).reshape(-1, 3) + V(x, y + .4 * s, z), (g @ R).reshape(-1, 3), np.concatenate([np.stack([A, A + 1, A + 19], 1), np.stack([A + 1, A + 20, A + 19], 1)]), MATTE, (.12, .035, .012), .12); box((x, y + .85 * s, z), (.5 * s, .09, .28 * s), MATTE, BLK); feet.append((x, z, 1.5 * s))
def fresnel(at, aim, on=1.0, r=1.05, warm=(1.0, .78, .50), pipe=None):
    """A studio lamp on its yoke: ribbed housing, lens, four barn doors, clamp and a safety chain."""
    at, d = V(*at), norm(V(*aim) - V(*at)); R = basis(d); b = at - d * 1.5
    cyl(b, at, r * .86, r, METAL, (.075, .075, .08), .35); [cyl(b + d * (.25 + k * .28), b + d * (.33 + k * .28), r * 1.03, r * 1.03, METAL, (.10, .10, .105), .4, caps=(1, 1)) for k in range(4)]
    cyl(at, at + d * .12, r * 1.08, r * 1.08, METAL, DARK, .4); L = at + d * .13; cyl(L, L + d * .02, r * .9, r * .9, GLOW, V(*warm) * on, 0, capkind=GLOW, capcol=V(*warm) * on); lamps.append((*(L + d * .1), r * on, *d))
    for s, a in ((1, 0), (-1, 0), (1, 1), (-1, 1)):
        o = R[a] * s; t = norm(d * .92 + o * .42); u = R[1 - a]; Rb = np.stack([u, np.cross(t, u), t]); box(at + d * .15 + o * r * 1.02 + t * .62, (r * 1.75, .05, 1.2), METAL, (.05, .05, .055), .3, Rb)
    top = b + d * .8 + V(0, r + .75, 0); sd = R[0]
    for s in (-1, 1): beam(b + d * .8 + sd * s * r * 1.12, top + sd * s * r * 1.12, .10, .34, METAL, (.10, .10, .11), .4)
    beam(top - sd * r * 1.18, top + sd * r * 1.18, .34, .10, METAL, (.10, .10, .11), .4); hook = top + V(0, .8, 0) if pipe is None else V(top[0], pipe[0], pipe[1]); cyl(top, hook, .11, .11, METAL, STEEL, .5, 8); box(hook, (.5, .6, .5), METAL, (.25, .25, .26), .5); cable([b + V(0, r * .5, 0), b + V(.4, r + .3, -.2), hook + V(.8, -.25, 0), hook + V(2.4, .1, 0)], .055)
def stand(x, z, top, spread=2.6):
    cyl((x, FL + 1.0, z), (x, top * .55 + FL * .45, z), .22, .22, METAL, STEEL, .6, 12); cyl((x, top * .5 + FL * .5, z), (x, top, z), .15, .15, METAL, STEEL, .7, 12); box((x, FL + 3.0, z), (.6, .5, .6), METAL, BLK)
    for k in range(3): a = k * 2.0944 + .4; e = V(x + np.cos(a) * spread, FL + .12, z + np.sin(a) * spread); tube([(x, FL + 3.0, z), (x + np.cos(a) * spread * .5, FL + 1.7, z + np.sin(a) * spread * .5), e], .12, METAL, STEEL, .6, 8); tube([(x, FL + 1.1, z), (x + np.cos(a) * spread * .5, FL + 1.7, z + np.sin(a) * spread * .5)], .08, METAL, STEEL, .6, 8); box(e, (.4, .24, .4), MATTE, BLK)
    feet.append((x, z, 1.6)); a = .4; bag(x + np.cos(a) * spread * .55, z + np.sin(a) * spread * .55, s=.9, yaw=.7)
def softbox(at, aim, w=5.2, h=4.0, depth=2.6):
    at, d = V(*at), norm(V(*aim) - V(*at)); R = basis(d); q = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; f = [at + R[0] * a * w / 2 + R[1] * b * h / 2 for a, b in q]; k = [at - d * depth + R[0] * a * .55 + R[1] * b * .55 for a, b in q]
    for i in range(4):   # black cloth stretched over four ribs, sagging a little between them
        j = (i + 1) % 4; u, v = np.meshgrid(np.linspace(0, 1, 9), np.linspace(0, 1, 9), indexing='ij'); p = ((f[i] * (1 - u[..., None]) + f[j] * u[..., None]) * (1 - v[..., None]) + (k[i] * (1 - u[..., None]) + k[j] * u[..., None]) * v[..., None]); mid = (f[i] + f[j]) / 2 - at; p = p - norm(mid) * (np.sin(u * np.pi) * np.sin(v * np.pi) * .32)[..., None]; g = norm(np.cross(np.gradient(p, axis=0), np.gradient(p, axis=1))); g = g * np.sign((g @ norm(mid)).mean()); A = (np.arange(8)[:, None] * 9 + np.arange(8)).ravel(); add(p.reshape(-1, 3), g.reshape(-1, 3), np.concatenate([np.stack([A, A + 1, A + 9], 1), np.stack([A + 1, A + 10, A + 9], 1)]), MATTE, (.03, .03, .032), .22); tube([f[i], (f[i] + k[i]) / 2, k[i]], .07, METAL, DARK, .4, 7); tube([f[i], (f[i] + f[j]) / 2, f[j]], .11, MATTE, BLK, .2, 7)
    add(np.array(f) - d * .1, d, [[0, 1, 2], [0, 2, 3]], GLOW, (.98, .90, .78), 0); b = at - d * depth; cyl(b - d * 1.7, b, .75, .8, METAL, (.07, .07, .075), .35); box(b - d * 1.72, (.8, .5, .06), METAL, (.18, .18, .19), .5, R); lamps.append((*(at + d * .2), 2.6, *d)); return b - d * .6
def pedestal(x, z, aim, h=6.2, tilt=0.0, n=1):
    """A broadcast camera, seen from where its operator stands."""
    aim = V(*aim); c = V(x, FL + h, z); f = norm(aim - c); g = norm(f * V(1, 0, 1)); s = np.cross(V(0, 1, 0), g); R = basis(f)
    for k in range(3): a = k * 2.0944 + n; e = V(x + np.cos(a) * 1.9, FL + .55, z + np.sin(a) * 1.9); box((V(x, FL + .75, z) + e) / 2, (.75, .5, 2.1), METAL, (.09, .09, .10), .4, basis(e - V(x, FL + .75, z))); cyl(e + V(0, -.05, -.2), e + V(0, -.05, .2), .48, .48, MATTE, BLK, .4, 18); feet.append((e[0], e[2], .8))
    cyl((x, FL + .6, z), (x, FL + h * .62, z), .72, .66, METAL, (.13, .13, .14), .45); cyl((x, FL + h * .6, z), (x, FL + h - 1.5, z), .46, .46, METAL, STEEL, .8); tube([V(x, FL + h * .55, z) + (np.cos(a) * s + np.sin(a) * g) * 1.25 for a in np.linspace(0, 2 * np.pi, 33)], .11, METAL, (.08, .08, .085), .5, 8); [tube([V(x, FL + h * .55, z), V(x, FL + h * .55, z) + (np.cos(a) * s + np.sin(a) * g) * 1.25], .07, METAL, (.08, .08, .085), .5, 6) for a in (0, 1.57, 3.14, 4.71)]
    box(c - V(0, 1.35, 0), (1.3, .7, 1.7), METAL, (.10, .10, .11), .45, basis(g)); up = R[1]; rt = R[0]
    box(c, (1.7, 1.9, 3.6), METAL, (.10, .102, .108), .35, R, .14); box(c + up * .1 - f * 1.9, (1.45, 1.5, .5), METAL, (.05, .05, .055), .3, R, .1); [box(c - f * 2.17 + up * (.55 - .3 * k) + rt * q * .35, (.45, .14, .03), MATTE, (.20, .20, .20), .3, R) for k in range(4) for q in (-1, 1)]
    box(c + up * 1.12, (1.2, .3, 2.4), METAL, (.06, .06, .065), .3, R); tube([c + up * 1.2 + f * 1.1, c + up * 1.75 + f * .8, c + up * 1.75 - f * .5, c + up * 1.2 - f * .8], .11, METAL, (.09, .09, .1), .4, 8); cyl(c + f * 1.8, c + f * 4.2, .80, 1.0, METAL, (.045, .045, .05), .5); box(c + f * 4.7, (2.3, 1.9, 1.1), MATTE, BLK, .2, R, .1); cyl(c + f * 2.4, c + f * 2.6, .92, .92, METAL, (.3, .3, .31), .6)
    v = c + up * 2.15 + f * .5; box(v, (2.5, 1.65, .55), METAL, (.05, .05, .055), .3, R, .1)   # the viewfinder shows what the lens sees
    q = v - f * .30; e = [q + rt * a * 1.08 + up * b * .62 for a, b in ((1, -1), (-1, -1), (-1, 1), (1, 1))]; add(np.array(e), -f, [[0, 1, 2], [0, 2, 3]], SCREEN, np.array([(1, 0, .5), (0, 0, .5), (0, 1, .5), (1, 1, .5)]) ** 2, 0)
    for a, w_, h_ in ((rt * 1.2, .06, 1.6), (-rt * 1.2, .06, 1.6), (up * .8, 2.4, .06)): box(v + a - f * .62, (w_, h_, .75), MATTE, BLK, .15, R)
    t = v + up * 1.0; box(t, (.62, .34, .4), MATTE, (.10, .01, .01), .3, R); add(np.array([t - f * .215 + rt * a * .24 + up * b * .11 for a, b in ((1, -1), (-1, -1), (-1, 1), (1, 1))]), -f, [[0, 1, 2], [0, 2, 3]], GLOW, (1, .03, .02), 0); lamps.append((*(t - f * .3), -.42, *(-f)))
    for q in (-1, 1): h0 = c - V(0, 1.2, 0) - g * .8 + s * q * .6; h1 = h0 - g * 2.8 + s * q * .75 - V(0, .55, 0); cyl(h0, h1, .09, .09, METAL, STEEL, .7, 10); cyl(h1, h1 - g * 1.0 - V(0, .15, 0), .19, .19, MATTE, BLK, .25, 12)
    cable([c - f * 2.1 - up * .5, c - g * 2.7 - V(0, 2.4, 0), (x - g[0] * 2.4, FL + .15, z - g[2] * 2.4), (x - g[0] * 4 + 2 * (1 if x > 0 else -1), FL + .1, z + 2.4), (x + 6 * (1 if x > 0 else -1), FL + .1, z + 1), (x + 16 * (1 if x > 0 else -1), FL + .1, z - 3)], .13); feet.append((x, z, 2.6))
def boom(tip, base):
    tip, base = V(*tip), V(*base); d = norm(tip - base); u = np.linspace(0, 1, 12)[:, None]; tube(base + (tip - base) * u - V(0, 1, 0) * (u * (u - 1) * -1.1), np.linspace(.17, .09, 12), METAL, (.12, .12, .125), .6, 10); a = tip - V(0, .75, 0); tube([tip, tip + d * .35 - V(0, .2, 0), a + V(0, .5, 0)], .06, METAL, BLK, .4, 8); ax = norm(V(-.42, -.22, -.6)); R = basis(ax); L, r = 1.55, .52; m = 5200; t = G.uniform(-1, 1, m); an = G.uniform(0, 6.283, m); pr = np.sqrt(np.clip(1 - np.abs(t) ** 3, 0, 1)); rad = R[0] * np.cos(an)[:, None] + R[1] * np.sin(an)[:, None]; p = a + ax * (t * L)[:, None] + rad * (r * pr)[:, None]; n = norm(rad + ax * (t ** 3 * 1.2)[:, None]); h = norm(n + G.normal(0, .35, (m, 3)) - V(0, .55, 0)) * G.uniform(.28, .55, m)[:, None]; sd = norm(np.cross(h, n + G.normal(0, .3, (m, 3)))) * .035; P = np.stack([p - sd, p + sd, p + h * .6 + sd * .7, p + h], 1); add(P.reshape(-1, 3), np.repeat(n, 4, 0), np.concatenate([np.arange(m)[:, None] * 4 + [0, 1, 2], np.arange(m)[:, None] * 4 + [0, 2, 3]]), MATTE, np.repeat(V(.17, .165, .155) * G.uniform(.5, 1.25, (m, 1)), 4, 0), .1, np.tile([.35, .35, .8, 1.0], m)); tube(a + ax * np.linspace(-L, L, 14)[:, None], r * np.sqrt(np.clip(1 - np.abs(np.linspace(-1, 1, 14)) ** 3, .01, 1)) * .98, MATTE, (.05, .05, .048), .1, 16)

def crate(x, top, z, w, d, yaw, bot=-2.6):
    "An old fruit crate stood on its end, for a flower pot to stand on."
    R = basis(V(np.sin(yaw), 0, np.cos(yaw))); at = lambda a, y, b: V(x, y, z) + R[0] * a + R[2] * b; c = lambda: V(.27, .165, .075) * G.uniform(.72, 1.12); h = top - bot
    for a in (-1, 1):
        for b in (-1, 1): box(at(a * (w / 2 - .12), bot + h / 2, b * (d / 2 - .12)), (.2, h - .1, .2), CRATE, c() * .8, .1, R, .02)
    n = max(2, round(h / .62)); hh = h / n
    for k in range(n):
        y = bot + hh * (k + .5)
        for b in (-1, 1): box(at(0, y, b * d / 2), (w, hh - .09, .08), CRATE, c(), .1, np.array([[np.cos(t), np.sin(t), 0], [-np.sin(t), np.cos(t), 0], [0, 0, 1]]) @ R if (t := G.normal(0, .008)) else R, .02); box(at(b * w / 2, y, 0), (.08, hh - .09, d), CRATE, c(), .1, R, .02); [cyl(at(a * (w / 2 - .13), y + e, d / 2 + .035), at(a * (w / 2 - .13), y + e, d / 2 + .05), .025, .025, CRATE, (.16, .15, .14), .3, 8) for a in (-1, 1) for e in (-.13, .13)] if b > 0 else None
    m = max(3, round(d / .5)); [box(at(0, top - .05, -d / 2 + d / m * (k + .5)), (w + .1, .09, d / m - .035), CRATE, c() * 1.05, .1, R, .02) for k in range(m)]; box(at(0, bot + h * .5, 0), (w - .3, h - .3, d - .3), CRATE, (.03, .02, .012), .1, R)
TEAL, OCHRE = (.085, .215, .185), (.40, .235, .055)
# the friends are hands and heads: a low garden wall hides where they end, as on any puppet stage
def plank(c, s, col, ch=.03, R=np.eye(3)): box(c, s, CRATE, V(*col) * G.uniform(.88, 1.08), .1, R, ch)
for k in range(6): plank((-6.1, -2.62 + .66 * k, 2.42), (10.3, .63, .30), TEAL)
plank((-6.1, 1.06, 2.44), (10.4, .14, .62), OCHRE, .04); [plank((x, -.7, 2.62), (.34, 3.4, .14), (.20, .040, .045)) for x in (-9.4, -6.9, -2.55, -1.2)]
plank((-4.65, 1.34, 3.12), (3.5, .42, .07), (.30, .165, .07)); plank((-4.65, 1.34, 2.50), (3.5, .42, .07), (.30, .165, .07)); [plank((-4.65 + e * 1.72, 1.34, 2.81), (.07, .42, .60), (.30, .165, .07)) for e in (-1, 1)]; box((-4.65, 1.36, 2.81), (3.4, .30, .58), CRATE, (.03, .02, .013), .1)   # a trough of geraniums
cyl((-.62, .80, 2.36), (-.62, 1.30, 2.36), .24, .33, CRATE, (.34, .115, .050), .15); cyl((-.62, 1.26, 2.36), (-.62, 1.40, 2.36), .37, .37, CRATE, (.36, .125, .055), .15, capcol=(.03, .02, .013))
for k in range(9):   # boards behind the bars of the rail
    x0, x1 = -.32 + k * .88, -.32 + (k + 1) * .88; f = lambda x: (x + .30) / 7.9; xm = (x0 + x1) / 2; top = .92 + 2.0 * f(xm) - .16; box((xm, (top - 2.6) / 2, 2.30 - .75 * f(xm) - .22), (.86, top + 2.6, .07), CRATE, V(*TEAL) * G.uniform(.50, .60), .1, basis(V(.0945, 0, 1)), .02)
crate(-7.0, .1, -.6, 1.75, 1.6, .16); crate(-5.25, -.9, .4, 1.3, 1.2, -.22); near = sum(len(q[2]) for q in parts) * 3   # these belong to the street and are always drawn

# ---------------------------------------------------------------- the stage: a deck at working height, masked along the front with black cloth
drape(-15.6, 16.4, FL + .05, .02, 4.6, .22, 1.35); box((.4, .10, 4.55), (32.4, .22, .9), WOOD, PLY, .2); box((.4, -.10, 4.95), (32.4, .32, .12), WOOD, V(*PLY) * .8, .2)
for x in (-11.8, -3.1, 6.6, 12.9): box((x + G.uniform(-.2, .2), .225, 4.55 + G.uniform(-.1, .1)), (G.uniform(.7, 1.3), .02, .94), MATTE, (.62, .60, .10) if x == 6.6 else (.55, .55, .52), .1)   # gaffer tape and marks
# what holds the street up: timber behind and beside the painted flats
for x, s in ((-14.35, -1), (14.45, 1)):
    for z in (-4.9, -7.4): beam((x, FL, z), (x, 12.4, z), .42, .42)
    for y in (-2.4, 2.8, 7.6, 12.2): beam((x, y, -4.9), (x, y, -7.4), .42, .34)
    beam((x + .3 * s, 9.4, -5.6), (x + 5.6 * s, FL + .2, -5.6), .40, .40); beam((x + .2 * s, FL + .2, -5.6), (x + 5.8 * s, FL + .2, -5.6), .44, .36); beam((x + 2.2 * s, FL + .3, -5.6), (x + .3 * s, 2.0, -5.6), .32, .32); bag(x + 5.0 * s, -5.6, FL + .3, 1.15, .2); bag(x + 3.9 * s, -5.5, FL + .3, 1.1, -.3); bag(x + 4.5 * s, -5.55, FL + 1.1, 1.05, .1)
beam((-14.4, 12.35, -5.35), (14.5, 12.35, -5.35), .42, .42); [beam((x, 12.3, -5.3), (x, 12.3, -7.4), .34, .34) for x in np.linspace(-13, 13, 8)]
# drapes round the room
drape(-46, 46, FL, 30, -15, .7, 2.6, step=.3, col=(.018, .018, .022))
for s in (-1, 1):   # masking legs either side
    x = np.array([19.5, 27.0]) * s; drape(min(x), max(x), FL, 26, -6.5 - 1.5 * (s > 0), .5, 1.9, step=.22, col=(.020, .020, .024))
# two gaps in the flats that only show from back here
box((-12.3, 11.4, -5.3), (3.6, 1.9, .05), GLOW, (.0165, .0082, .0050), 0); box((-5.7, 11.2, -5.3), (3.2, 2.4, .05), GLOW, (.030, .0185, .0060), 0)
# the grid
P1, P2 = (17.0, -9.2), (18.6, 3.0)
for y, z in (P1, P2, (19.6, 12.0)): cyl((-40, y, z), (40, y, z), .22, .22, METAL, (.16, .16, .17), .5, 12)
for x in (-24, -8, 8, 24): cyl((x, 19.9, -14), (x, 19.9, 26), .22, .22, METAL, (.14, .14, .15), .5, 12)
for x, on in ((-15.5, .75), (-8.8, 1), (-1.6, .9), (6.0, 1), (13.4, .8)): fresnel((x, 14.4, -8.6), (x * .35, 3.0, 2), on, pipe=P1)
for x in (-13, -6, 5, 12): fresnel((x, 15.6, 3.2), (x * .3, 4, -4), .8, pipe=P2)
# the big lamp in front on the left makes every shadow on the set
b = softbox((-8.2, 7.1, 10.6), (.2, 3.7, 0)); stand(b[0], b[2], b[1] - .4); box(b - V(0, .5, 0), (.7, .8, .7), METAL, BLK)
fresnel((14.6, 7.6, 12.0), (1, 3.5, 0), .8, .95, pipe=(8.2, 12.8)); stand(14.95, 12.9, 6.5)
# white card, right, to lift the shadows
R_ = basis(V(-1, .05, -.62)); box((11.6, 1.6, 8.6), (5.0, 6.6, .22), MATTE, (.62, .61, .58), .1, R_); stand(12.1, 9.0, 2.2, 1.9)
pedestal(-10.2, 23.5, (-.6, 3.8, 0), 8.6, n=.3); pedestal(9.0, 16.4, (1.4, 3.8, 0), 6.6, n=1.2); boom((2.6, 9.6, 5.4), (21, 12.5, 15.0)); cyl((21, FL + 1, 15.0), (21, 12.4, 15.0), .24, .2, METAL, STEEL, .6, 12); stand(21, 15.0, 3)
# a floor monitor for the performers, who never see their own puppet
R2 = basis(V(.42, .10, 1)); c2 = V(-14.6, FL + 5.6, 12.4); box(c2, (5.4, 3.5, .6), METAL, (.05, .05, .055), .35, R2, .12); add(np.array([c2 + R2[2] * .32 + R2[0] * a * 2.45 + R2[1] * b * 1.45 for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]), R2[2], [[0, 1, 2], [0, 2, 3]], SCREEN, np.array([(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)]), 0); box((c2[0], FL + 1.9, c2[2]), (4.2, 3.8, 2.6), MATTE, (.045, .045, .05), .3, R2, .1); feet.append((c2[0], c2[2], 3)); lamps.append((*(c2 + R2[2] * .5), -.05, *R2[2]))
for k, (x, z, w, h) in enumerate(((16.6, 7.0, 3.4, 2.2), (17.2, 7.1, 2.8, 1.5))): box((x, FL + h / 2 + (2.2 if k else 0), z), (w, h, 2.4), WOOD, V(*PLY) * (.55, .8)[k], .15, basis(V(.2 - .3 * k, 0, 1)), .08); feet.append((x, z, 2.6))   # apple boxes
for x in (-2.4, 2.2, 5.0): cable([(x, FL + .1, 5.2), (x + 1.3, FL + .1, 7.4), (x - .8, FL + .1, 10.2), (x * 2.2 + 2, FL + .1, 13), (x * 4 + 6, FL + .1, 14.6), (30, FL + .1, 13 + x)], .11, BLK if x < 4 else (.16, .05, .012))
for p, a in (((-3.4, 9.2), .3), ((1.6, 11.4), -.5), ((4.8, 8.2), .1)):   # tape crosses where things must stand
    for q in (0, 1.57): R_ = basis(V(np.sin(a + q), 0, np.cos(a + q))); box((p[0], FL + .012, p[1]), (.22, .02, 1.2), MATTE, (.60, .56, .50) if p[0] < 4 else (.50, .06, .05), .1, R_)
# floor: painted black many times, scuffed, darker where things stand
xs, zs = np.arange(-46, 46.1, .8), np.arange(-15, 47.9, .8); X, Z = np.meshgrid(xs, zs); ao = np.ones_like(X)
for x, z, r in feet: ao *= 1 - .75 * np.exp(-((X - x) ** 2 + (Z - z) ** 2) / (r * r * .9))
ao *= 1 - .8 * np.exp(-np.maximum(np.abs(Z - 1) - 3.6, 0) ** 2 / 1.6) * (np.abs(X) < 16.5); n = len(xs); A = (np.arange(len(zs) - 1)[:, None] * n + np.arange(n - 1)).ravel(); add(np.stack([X, X * 0 + FL, Z], -1).reshape(-1, 3), V(0, 1, 0), np.concatenate([np.stack([A, A + n, A + 1], 1), np.stack([A + 1, A + n, A + n + 1], 1)]), FLOOR, (.030, .031, .034), .6, ao.ravel())

if __name__ == '__main__':
    p, nn, kd, c = (np.concatenate([q[k] for q in parts]) for k in (0, 1, 3, 4)); o = np.cumsum([0] + [len(q[0]) for q in parts]); i = np.concatenate([q[2] + b for q, b in zip(parts, o)]); assert np.abs(p).max() < 48 and np.isfinite(p).all() and np.isfinite(nn).all(); v = np.zeros(len(p), dtype=[('p', '<i2', 4), ('n', 'i1', 3), ('k', 'u1'), ('c', 'u1', 4)]); v['p'][:, :3] = np.round(p / 48 * 32767); v['n'] = np.round(norm(nn) * 127); v['k'] = kd; v['c'] = np.round(np.clip(c, 0, 1) * 255)
    def pack(b): z = zlib.compressobj(9, zlib.DEFLATED, -15); return base64.b64encode(z.compress(b) + z.flush()).decode()
    json.dump(dict(near=int(near), n=int(i.size), v=pack(v.tobytes()), i=pack(i.astype('<u4').tobytes()), lamps=[[round(float(x), 3) for x in l] for l in lamps]), open(sys.argv[1], 'w')); print('studio', len(p), 'verts', len(i), 'tris', len(lamps), 'lamps')
