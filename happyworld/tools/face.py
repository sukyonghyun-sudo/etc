"""A person's face under the cloth. Eyeballs sit behind the skin and look out through slits; the lids slide over them; the mouth just hangs."""
import numpy as np
from clay import *

class Eye:
    def __init__(s, c, r, d=(0, 0, 1), up=.26, dn=.34, wide=.86, roll=0.0, thick=.035):
        s.c = V(*c); s.r = r; s.M = frame(d); k = np.array([[np.cos(roll), -np.sin(roll), 0], [np.sin(roll), np.cos(roll), 0], [0, 0, 1]]); s.M = s.M @ k; s.up, s.dn, s.w, s.t = up, dn, wide, thick
    def polar(s, p):
        q = (p - s.c) @ s.M; h = np.hypot(q[:, 0], q[:, 2]); return np.linalg.norm(q, axis=1), np.arctan2(q[:, 0], q[:, 2]), np.arctan2(q[:, 1], h), q[:, 2]
    def edges(s, a): t = np.clip(1 - (a / s.w) ** 2, 0, 1); return s.up * t ** .55 + .05 * a, -s.dn * t ** .85 + .05 * a
    def skin(s, p, d, k=.05): return smin(d, ball(p, s.c, s.r + s.t), k)
    def cut(s, p, d):
        r, a, e, z = s.polar(p); eu, el = s.edges(a); x = np.maximum(e - eu, el - e) * s.r; x = np.maximum(x, (np.abs(a) - s.w) * s.r); x = np.maximum(x, .02 - z); near = ss(s.r * 2.2, s.r * 1.6, r)
        d = d + near * (z > 0) * (np.abs(a) < s.w * 1.15) * (.018 * np.exp(-((e - eu - .40) / .07) ** 2) - .014 * np.exp(-((e - eu - .05) / .06) ** 2) - .016 * np.exp(-((el - e - .06) / .07) ** 2) + .014 * np.exp(-((el - e - .34) / .08) ** 2)) * np.clip(1.15 - (a / s.w) ** 2, 0, 1)
        return smax(d, -x, .018)
    def lids(s, p):
        r, a, e, z = s.polar(p); eu, el = s.edges(a); n = ss(s.r * 1.9, s.r * 1.25, r) * (z > -.02) * np.clip(1 - (a / (s.w * 1.12)) ** 2, 0, 1) ** .5; mid = (eu + el) / 2; return n * (e > mid) * np.exp(-np.maximum(e - eu, 0) ** 2 / .16), n * (e <= mid) * np.exp(-np.maximum(el - e, 0) ** 2 / .10)
    def inside(s, p):
        r, a, e, z = s.polar(p); eu, el = s.edges(a); return ss(s.r + .030, s.r + .004, r) * (z > 0) * (np.abs(a) < s.w * 1.1)

def eyeball(r, iris=(.10, .055, .025), white=(.80, .70, .43), size=.60, pupil=.30, seed=0):
    """Yellowed, wet, a little bloodshot. Looks along +z."""
    g = np.random.default_rng(seed); th = np.concatenate([np.linspace(0, pupil, 4), np.linspace(pupil + .012, size - .05, 9), np.linspace(size - .03, size + .06, 5), np.linspace(size + .12, 2.3, 18)]); K = 72; f = np.linspace(0, 2 * np.pi, K + 1); T, F = np.meshgrid(th, f, indexing='ij')
    n = np.stack([np.sin(T) * np.cos(F), np.sin(T) * np.sin(F), np.cos(T)], -1).reshape(-1, 3); rr = r * (1 + .035 * np.clip(1 - (T / size) ** 2, 0, 1)).reshape(-1, 1); C = np.zeros(T.shape + (3,)); ray = np.interp(F, f, np.r_[g.random(K), 0]); ray[:, -1] = ray[:, 0]
    s = ss(size - .03, size + .05, T)[..., None]; lim = np.exp(-((T - size) / .055) ** 2)[..., None]; ic = V(*iris) * (.55 + 1.5 * ss(pupil, size, T)[..., None] * (.45 + .75 * ray[..., None])); vein = ss(1.0, 1.7, T)[..., None] * (ray[..., None] ** 5) ; wc = V(*white) * (1 - .30 * ss(.8, 1.7, T)[..., None]) * (1 - vein * V(.05, .55, .6)); wc = wc * (1 - .22 * ss(.9, 1.6, T)[..., None] * V(.1, .6, .7))
    C = ic * (1 - s) + wc * s; C = C * (1 - .82 * lim); C = np.where((T <= pupil + .001)[..., None], V(.004, .003, .003), C); return dict(p=n * rr, n=n, i=quads(len(th), K + 1), c=C.reshape(-1, 3))

class Mouth:
    """Slack lips. sk: how far the droop is off centre, op: how far they have fallen open."""
    def __init__(s, c, w, op=.045, sk=.35, lip=.05, curve=.0, deep=.55, z0=None): s.c = V(*c); s.w, s.op, s.sk, s.lip, s.curve, s.deep = w, op, sk, lip, curve, deep; s.z0 = s.c[2] - .45 if z0 is None else z0
    def line(s, x): u = np.clip(x / s.w, -1.4, 1.4); return s.c[1] + s.curve * u * u * s.w - .05 * u * s.w * s.sk * 2 + .012 * np.cos(u * 5)
    def gap(s, x): u = np.clip(x / s.w, -1, 1); return s.op * np.sqrt(np.clip(1 - u * u, 0, 1)) * (1 + s.sk * u * 1.3) + .004
    def lips(s, p, d):
        x = p[:, 0] - s.c[0]; u = np.clip(x / s.w, -1, 1); y0 = s.line(x); g = s.gap(x); T = np.sqrt(np.clip(1 - u * u, 0, 1)); front = p[:, 2] > s.z0; bow = 1 - .35 * np.exp(-(u / .16) ** 2)
        up = np.exp(-((p[:, 1] - y0 - g - s.lip * .75) / (s.lip * .85)) ** 2) * T ** .7 * bow; dn = np.exp(-((p[:, 1] - y0 + g + s.lip * .95) / (s.lip * 1.05)) ** 2) * T ** .6; und = np.exp(-((p[:, 1] - y0 + g + s.lip * 2.9) / (s.lip * 1.1)) ** 2) * T; co = np.exp(-(((np.abs(x) - s.w * 1.04) / .06) ** 2 + ((p[:, 1] - y0) / .08) ** 2)); ph = np.exp(-((x / .045) ** 2)) * np.exp(-((p[:, 1] - y0 - s.lip * 3) / (s.lip * 1.7)) ** 2)
        return d - front * (np.abs(x) < s.w * 1.5) * (.052 * up * s.lip / .05 + .066 * dn * s.lip / .05 - .040 * und * s.lip / .05 - .045 * co - .022 * ph)
    def slot(s, p): x = p[:, 0] - s.c[0]; return np.maximum(np.maximum(np.abs(p[:, 1] - s.line(x)) - s.gap(x), np.abs(x) - s.w), s.c[2] - s.deep - p[:, 2])
    def cut(s, p, d, k=.028): return smax(d, -s.slot(p), k)
    def jaw(s, p, reach=.7):
        x = p[:, 0] - s.c[0]; y0 = s.line(x); A = ss(s.w * 1.25, s.w * .45, np.abs(x)); return A * ss(y0 + .012, y0 - .02, p[:, 1]) * ss(y0 - reach, y0 - .10, p[:, 1]) * ss(s.c[2] - s.deep - .3, s.c[2] - .25, p[:, 2])
    def corners(s, p, R=.24): return [np.exp(-(((p[:, 0] - s.c[0] - k * s.w * 1.05) / R) ** 2 + ((p[:, 1] - s.line(k * s.w)) / R) ** 2)) * (p[:, 2] > s.z0) * .8 for k in (-1, 1)]
def nose(p, d, top, tip, w=.085, k=.10):
    """Short bridge, soft tip, two nostrils pinched in with thread."""
    top, tip = V(*top), V(*tip); d = smin(d, cap(p, top, tip - V(0, -.01, .05), w * .55, w * .95), k); d = smin(d, ball(p, tip, w), .05)
    for s in (-1, 1): d = smin(d, ball(p, tip + V(s * w * .95, -.012, -.055), w * .60), .035); d = d + .040 * np.exp(-(((p[:, 0] - tip[0] - s * w * .55) / .028) ** 2 + ((p[:, 1] - tip[1] + w * .78) / .026) ** 2)) * (p[:, 2] > tip[2] - w * 1.6)
    return d
def ear(p, c, s, side):
    """A person's ear, small, stuck to the side of the head."""
    q = (p - V(*c)) / s; q = q * V(side, 1, 1); o = ell(q, (.10, 0, -.05), (.13, .30, .20)); o = smax(o, -ell(q, (.20, .02, .02), (.10, .19, .12)), .05); return o * s
def lashes(e, n=11, L=.10, c=(.05, .035, .03), seed=3, miss=.2):
    g = np.random.default_rng(seed); o = []
    for a in np.linspace(-.8, .8, n) * e.w:
        if g.random() < miss: continue
        el = float(e.edges(np.array([a]))[0][0]) + .02; d = V(np.sin(a) * np.cos(el), np.sin(el), np.cos(a) * np.cos(el)); q = [d * (e.r + .03), d * (e.r + .06) + V(np.sin(a) * L * .5, .01, L * .55), d * (e.r + .06) + V(np.sin(a) * L * 1.1, L * .45, L * 1.0)]; o.append(paint(tube([e.c + e.M @ x for x in q], .007, 4, True), c))
    return join(o)
