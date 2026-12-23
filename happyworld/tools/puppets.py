"""Builds the five friends and the visitor's hand: people, but made. python tools/puppets.py [name ...] -> models/<name>.bin + tex/face_<name>.webp"""
import sys, numpy as np
from human import *
import clay
R0 = np.random.default_rng(23)
INK = (.02, .018, .02); SKIN = (.93, .56, .38)

def locks(roots, dirs, L, c, r=.012, n=4, curl=.05, turns=2.5, drop=.5, spread=.035, seg=11, amt=.25, seed=1):
    """Hair in bundles: each lock is a few strands winding round the same path."""
    g = np.random.default_rng(seed); o = []
    for a, d in zip(roots, dirs):
        l = L * g.uniform(.7, 1.25); d = norm(V(*d)); u = np.cross(d, V(0, 1, .2)); u = norm(u); v = np.cross(d, u); ph = g.uniform(0, 6.28); w = g.uniform(.7, 1.3) * curl; tn = turns * g.uniform(.7, 1.3); t = np.linspace(0, 1, seg)
        for k in range(n):
            q = g.normal(0, spread, 2); P = a + d * (l * t)[:, None] + V(0, -1, 0) * (drop * l * t ** 2)[:, None] + u * (np.sin(ph + t * tn * 6.28) * w * t ** .4 + q[0] * (1 - .4 * t))[:, None] + v * (np.cos(ph + t * tn * 6.28) * w * t ** .4 + q[1] * (1 - .4 * t))[:, None]
            m = tube(P, r * (1 - .75 * t ** 2) * g.uniform(.8, 1.3), 3); m.pop('uv'); o.append(paint(m, V(*c) * g.uniform(1 - amt, 1 + amt) * (1 + g.normal(0, .04, 3))))
    return join(o)
def scatter(f, c, r, n, keep, seed=1):
    """Even points over a body, kept where wanted; with outward normals."""
    k = np.arange(n) + .5; a = np.arccos(1 - 2 * k / n); t = np.pi * (1 + 5 ** .5) * k; q = V(*c) + V(*r) * np.stack([np.cos(t) * np.sin(a), np.cos(a), np.sin(t) * np.sin(a)], 1); q += np.random.default_rng(seed).normal(0, .02, q.shape); q = onto(f, q, 8); g = norm(grad(f, q)); m = keep(q); return q[m], g[m]
def sleeve(P, r, body, mat, c, seed, h=.036, fz=.6, wr=.018, amt=.08, floor=-9):
    f = lambda p: chain(p, P, r, .06) + .016 * noise(p, 3.5, seed) + wr * np.sin(cap(p, P[1], P[1], 0) * 30 + 2 * noise(p, 2, 4)) * np.exp(-(cap(p, P[1], P[1], 0) / .26) ** 2)
    lo = np.min(P, 0) - .3; hi = np.max(P, 0) + .3; m = mesh(f, tuple(lo), tuple(hi), h, 2); shade(m, lambda p: np.minimum(f(p), body(p)), .85, .35); dye(m, c, seed, amt); m['fz'] = np.full(len(m['p']), fz); return mat, grime(m, .4, floor), f
def arm_bones(P, n): return [('arm' + n, 'chest', P[0]), ('fore' + n, 'arm' + n, P[1]), ('hand' + n, 'fore' + n, P[2])]
def armw(P, n): return lambda p: limb(p, [('arm' + n, P[0]), ('fore' + n, P[1]), ('hand' + n, P[2]), ('', P[2] + (P[2] - P[1]) * .5)], .2)
def leg_bones(P, n): return [('leg' + n, 'hip', P[0]), ('shin' + n, 'leg' + n, P[1]), ('foot' + n, 'shin' + n, P[2])]
def legw(P, n): return lambda p: limb(p, [('leg' + n, P[0]), ('shin' + n, P[1]), ('foot' + n, P[2]), ('', P[2] + V(0, -.3, 0))], .2)
def spine(y0, y1): return lambda p: dict(chest=ss(y0, y1, p[:, 1]), hip=1 - ss(y0, y1, p[:, 1]))

# ============================================================ 방글이: painted papier-mache. The smile is paint.
def bang():
    P = Pack(); parts = []; H = Head((0, 3.20, .06), .60, w=.80, jw=.60, slot=True, cheek=.05, lid=((.40, .33, -.03), (.36, .35, .02)), curve=.24, op=.005, sk=.10, mw=.37, lip=.040, nw=.100, nl=.12, neck=.35, brow=.03, lump=.010, ear=1.05, chin=.20)
    img = H.paint('bang', (.88, .52, .34), False, blush=(.86, .16, .13), blushA=.62, lips=(.62, .045, .05), brow=((.035, .02, .015), .060, [(.14, .30), (.25, .395), (.41, .435), (.58, .365), (.67, .28)], .012), lash=((.03, .02, .02), 11, 9, .095), crack=.85, shadow=.28)
    h = H.finish(H.mesh(H.fhead), H.fhead); j = H.finish(H.mesh(H.fjaw, lo=(-.6, -1.3, -.1), hi=(.6, -.3, 1.2)), H.fjaw); parts += [('mache', H.put(h), H.W), ('mache', H.put(j), 'jaw')] + H.eyes(iris=(.20, .22, .20), white=(.86, .82, .70), size=.58, sd=1)
    scalp = lambda p: ell(p, (0, .17, -.14), (.82, .80, .87)); q, n = scatter(scalp, (0, .17, -.14), (.82, .80, .87), 330, lambda q: (q[:, 2] < .42 + .1 * np.sin(q[:, 0] * 9)) & (q[:, 1] > -.55 + .9 * ss(-.2, .5, q[:, 2])) & (q[:, 1] > .1 + .9 * (q[:, 2] - .25)) & ((np.abs(q[:, 0]) < .74) | (q[:, 1] > .10) | (q[:, 2] < -.2)))
    cap_ = mesh(lambda p: smax(scalp(p) - .05 + .04 * noise(p, 6, 3), .02 - np.maximum(p[:, 1] - .36 - .9 * (p[:, 2] - .25), 0) * (p[:, 2] > -.2) - np.maximum(-.15 - p[:, 2], 0) * (p[:, 1] > -.5), .05), (-1.1, -.8, -1.2), (1.1, 1.15, .9), .05, 1); dye(cap_, (.10, .045, .02), 1); cap_['fz'] = np.full(len(cap_['p']), .8); parts.append(('curl', H.put(cap_), 'head'))
    fr = np.array([V(x, .74 + .10 * np.cos(x * 2.2) + .03 * np.sin(x * 23), .42 + .1 * np.cos(x * 2)) for x in np.linspace(-.62, .62, 34)]); fr = onto(scalp, fr); fd = np.array([V(x * .55 + .25 * np.sin(x * 31), .10 + .22 * np.sin(x * 17), 1.0) for x in fr[:, 0]])
    parts.append(('hair', H.put(join([locks(q, n * V(1, .6, 1) + V(0, .12, .12), .36, (.32, .14, .055), .015, 4, .070, 1.05, .75, .036, 9, .35, 4), locks(fr, fd, .27, (.34, .15, .06), .014, 4, .065, .95, .75, .032, 9, .3, 5)])), 'head'))
    bf = lambda p: smin(smin(ell(p, (0, 2.03, .02), (.60, .52, .40)), ell(p, (0, 1.55, .05), (.56, .46, .43)), .3), cap(p, (-.44, 2.34, 0), (.44, 2.34, 0), .17), .14) + .025 * noise(p, 1.8, 2) + .012 * np.sin(p[:, 1] * 11 + 3 * p[:, 0]) * ss(1.9, 1.5, p[:, 1]); cf = lambda p: smax(bf(p), 1.22 - p[:, 1] + .02 * np.sin(p[:, 0] * 14), .05)
    m = mesh(cf, (-.95, 1.1, -.7), (.95, 2.75, .8), .04); shade(m, cf, .9); dye(m, (.93, .33, .20), 1, .10); m['fz'] = .7 + .3 * noise(m['p'], 2, 3); grime(m, .38, 1.1); W = spine(1.4, 1.9); parts.append(('felt', m, W)); S = [running(cf, [(x, 1.32 + .02 * np.sin(x * 9), .9) for x in np.linspace(-.5, .5, 16)], .09, .05, .013, (.98, .86, .62)), running(cf, [(.055, y, .9) for y in np.linspace(1.3, 2.38, 16)], .09, .05, .012, (.98, .86, .62)), whip(cf, [(-.50, y, .02) for y in np.linspace(1.35, 2.3, 10)], .05, .11, .014, (.62, .17, .10), .3)]
    for y in (1.52, 1.82, 2.12): z = H.front(cf, -.07, y); parts += [('plastic', move(paint(button(.105, .055), (.95, .72, .16)), (-.07, y, z + .02)), W), ('thread', move(button_thread(.105, .055, (.9, .3, .2)), (-.07, y, z + .035)), W)]
    k, rim = applique(cf, (.30, 1.62, .45), (.15, .14), (.3, 0, 1), .03, wob=.04); dye(k, (.96, .84, .58), 3); parts.append(('felt', k, W)); S.append(whip(cf, np.vstack([rim, rim[:1]]), .03, .07, .010, (.62, .17, .10), .1, .05)); parts.append(('thread', join(S), W))
    for s in (-1, 1): parts.append(('linen', move(paint(card(np.array([(0, .02), (.26, .10), (.30, -.05), (.10, -.19)]) * V(s, 1), .025), (.96, .92, .82)), (0, 2.50, .40), rx(-.42)), 'chest')); kf = lambda p, s=s: smax(ell(p, (s * .155, 2.42, .47), (.155, .11, .06)), -ell(p, (s * .17, 2.42, .54), (.08, .025, .05)), .03); k = mesh(kf, (min(0, s * .4) - .03, 2.25, .36), (max(0, s * .4) + .03, 2.6, .6), .026, 1); dye(k, (.18, .42, .46), 3); k['fz'] = np.full(len(k['p']), .4); parts.append(('velvet', k, 'chest'))
    k = mesh(lambda p: ell(p, (0, 2.42, .49), (.05, .065, .05)), (-.1, 2.3, .4), (.1, 2.52, .58), .02, 1); parts.append(('velvet', dye(k, (.14, .34, .38), 3), 'chest'))
    bones = [('hip', None, (0, 1.30, 0)), ('chest', 'hip', (0, 1.55, 0)), ('neck', 'chest', (0, 2.42, -.02))] + H.bones()
    for s, n in ((-1, 'L'), (1, 'R')):
        A = [V(s * .56, 2.32, 0), V(s * .76, 1.80, .02), V(s * .80, 1.28, .16)]; mt, m, sf = sleeve(A, [.175, .15, .145], cf, 'felt', (.93, .33, .20), 3 + s); parts += [(mt, m, armw(A, n)), ('thread', whip(sf, [A[2] + V(np.cos(t) * .17, .06, np.sin(t) * .17) for t in np.linspace(0, 6.28, 12)], .03, .07, .011, (.98, .86, .62), .2), armw(A, n))]
        hf, lo, hi = hand(A[2] + V(0, -.02, .02), (s * .04, -1, .12), s, .88, .32); k = mesh(hf, lo, hi, .021, 1); shade(k, hf, .8, .12); k['c'] = np.ones_like(k['p']) * V(1.0, .97, .95); parts.append(('mache', grime(k, .4, -9), 'hand' + n)); bones += arm_bones(A, n)
        G = [V(s * .27, 1.28, .02), V(s * .30, .78, .04), V(s * .30, .30, .0)]; mt, m, tf = sleeve([G[0], V(s * .29, .95, .03), V(s * .295, .72, .04)], [.27, .245, .25], cf, 'cord', (.86, .60, .20), 5 + s, wr=.012); parts.append((mt, m, legw(G, n)))
        kf = lambda p: cap(p, G[1] + V(0, .05, 0), G[2], .135, .115); k = mesh(kf, tuple(G[2] - V(.2, .2, .2)), tuple(G[1] + V(.2, .2, .2)), .04, 1); st = np.floor(k['p'][:, 1] / .085) % 2; k['c'] = np.where(st[:, None] > 0, V(.94, .90, .80), V(.20, .45, .50)); k['uv'] = np.stack([np.arctan2(k['p'][:, 0] - G[1][0], k['p'][:, 2] - .03) / 6.283 * 5, k['p'][:, 1] / .13], 1); k['fz'] = np.full(len(k['p']), .5); parts.append(('knit', shade(k, tf, .8, .3), legw(G, n))); parts += [(a, b, 'foot' + n) for a, b in shoe((s * .30, .17, .0), s, (.34, .13, .06), 1.12)]; bones += leg_bones(G, n)
    P.add('bang', bones, parts); P.head['puppets']['bang']['face'] = img; return P

# ============================================================ 반듯 선생: carved from one block, dressed in tweed
def band():
    P = Pack(); parts = []; T = (.44, .52, .41); H = Head((0, 4.36, .05), .565, w=.68, jw=.53, long=1.20, slot=True, cheek=-.045, cx=.40, lid=((.12, .36, .06), (.23, .33, -.05)), curve=-.03, op=.008, sk=.3, mw=.30, lip=.040, nw=.088, nl=.21, nx=.015, neck=.29, necklen=1.1, brow=.055, lump=.014, ear=1.15, chin=.25, sunk=.12,
        lines=[([(.17, -.38), (.34, -.55), (.40, -.76)], .035, .035), ([(-.17, -.38), (-.33, -.56), (-.38, -.78)], .035, .035), ([(-.42, .47), (-.1, .50), (.3, .46)], .018, .025), ([(-.36, .60), (0, .62), (.38, .59)], .016, .025), ([(-.03, .30), (-.05, .14)], .03, .022), ([(.05, .31), (.055, .16)], .03, .022)])
    img = H.paint('band', (.80, .56, .36), False, blush=(.72, .26, .17), blushA=.30, lips=(.50, .15, .12), lipsA=.75, brow=None, lash=((.05, .03, .02), 0, 0, .05), crack=.5, shadow=.55, seed=4)
    h = H.finish(H.mesh(H.fhead, lo=(-1.05, -2.0, -1.1), hi=(1.05, 1.05, 1.2)), H.fhead, grim=.4); j = H.finish(H.mesh(H.fjaw, lo=(-.6, -1.6, -.1), hi=(.6, -.3, 1.2)), H.fjaw, grim=.4); parts += [('carved', H.put(h), H.W), ('carved', H.put(j), 'jaw')] + H.eyes(iris=(.07, .05, .04), white=(.80, .72, .50), size=.52, sd=5)
    # hair and moustache: chiselled, painted black
    hf = lambda p: smax(ell(p, (0, .15, -.13), (.735, .855, .92)) - .018 * np.sin((p[:, 0] + .28 + .25 * p[:, 2]) * 34) * ss(.2, .6, p[:, 1]) - .012 * np.sin(p[:, 1] * 40) * ss(.3, .0, p[:, 1]), -smin(ell(p, (.10, -.12, .72), (.70, .58, .80)), ell(p, (0, -.72, .1), (1.2, .62, 1.3)), .2), .04) + .05 * np.exp(-((p[:, 0] + .30) / .025) ** 2) * (p[:, 2] > -.4) * (p[:, 1] > .3)
    m = mesh(hf, (-.95, -.6, -1.2), (.95, 1.2, .9), .032, 1); shade(m, hf, .7, .2); dye(m, (.045, .035, .032), 1, .2); parts.append(('gloss', H.put(m), 'head'))
    m = mesh(lambda p: ell(p, (.01, -.50, H.mo.c[2] + .045), (.29, .066, .09)) + .007 * np.sin(np.abs(p[:, 0]) * 95 + p[:, 1] * 60), (-.4, -.65, .5), (.4, -.38, 1.2), .013, 1); parts.append(('gloss', H.put(dye(m, (.05, .038, .035), 2, .2)), 'head'))
    for s, b in ((-1, 'browL'), (1, 'browR')): m = mesh(lambda p, s=s: cap(rotz(p, .16 * s, (s * .37, .33, 0)), (s * .17, .30, .76), (s * .56, .33, .64), .045, .028) + .006 * np.sin(np.abs(p[:, 0]) * 95 - p[:, 1] * 70), (min(s * .1, s * .7), .1, .4), (max(s * .1, s * .7), .55, .95), .014, 1); parts.append(('gloss', H.put(dye(m, (.05, .038, .035), 2, .2)), b))
    bf = lambda p: smin(box(p, (0, 2.92, 0), (.52, .56, .27), .16), cap(p, (-.50, 3.36, -.02), (.50, 3.36, -.02), .155), .12) + .016 * noise(p, 1.8, 2); cf = lambda p: smin(bf(p), box(p / np.stack([1 + .1 * ss(2.4, 1.8, p[:, 1]), np.ones(len(p)), np.ones(len(p))], 1), (0, 2.25, .0), (.50, .42, .28), .14), .12) + .012 * noise(p, 3, 5)
    def coat(m, f, fl, c=T): shade(m, f, .9); dye(m, c, 2, .07); m['fz'] = np.full(len(m['p']), .55); return grime(m, .35, fl)
    m = coat(mesh(cf, (-.8, 1.75, -.55), (.8, 3.65, .6), .042), cf, 1.7); W = spine(2.2, 2.7); parts.append(('tweed', m, W)); S = [running(cf, [(.02, y, .7) for y in np.linspace(1.9, 2.85, 14)], .08, .05, .010, (.75, .74, .6))]
    for s in (-1, 1): q = np.array([(.05, 0), (.34, .60), (.45, .44), (.40, .36), (.47, .28), (.10, -.14)]) * V(s, 1); parts.append(('tweed', shade(coat(move(card(q, .035), (0, 2.86, .335), rx(-.03)), cf, -9, V(*T) * .86), lambda p: p[:, 2] * 0 + 9, 1), 'chest')); parts.append(('graph', move(card(np.array([(0, 0), (.25, .12), (.29, -.04), (.09, -.22)]) * V(s, 1), .02), (0, 3.50, .27), rx(-.35)), 'chest'))
    parts.append(('linen', paint(move(card([(-.30, 0), (.30, 0), (.02, -.72)], .02), (0, 3.48, .30), rx(-.05)), (.95, .93, .86)), 'chest'))
    for y in (2.22, 2.62): parts += [('plastic', move(paint(button(.075, .045), (.20, .11, .06)), (-.05, y, H.front(cf, -.05, y) + .015)), W)]
    y = np.linspace(0, 1, 26); tp = np.stack([.012 * np.sin(y * 5), 3.40 - y * 1.28, .335 + .03 * np.sin(y * 3.0) + .015], 1); parts.append(('tape', ribbon(tp, .070 + .030 * ss(0, .5, y), .010), 'chest')); K = slab(.13, .12, .08, .03, .01); K['uv'] = np.stack([K['p'][:, 0] / .3 + .5, K['p'][:, 1] * .5 + .02], 1); parts.append(('tape', move(K, (0, 3.42, .35)), 'chest'))
    parts.append(('wood', paint(move(slab(.24, 2.3, .045, .012, .004), (.0, 4.05, -.46), rz(.03)), (.88, .64, .36)), 'chest')); parts.append(('metal', paint(move(card([(-.010, -1.14), (.010, -1.14), (.010, 1.14), (-.010, 1.14)], .056), (.115, 4.05, -.46), rz(.03)), (.8, .78, .72)), 'chest')); parts.append(('thread', join([whip(cf, np.vstack([rim, rim[:1]]), .03, .06, .010, (.75, .74, .6), .1, .04) for rim in [applique(cf, (.30, 2.10, .4), (.14, .10), (0, 0, 1), .02)[1]]] + S), W))
    bones = [('hip', None, (0, 1.95, 0)), ('chest', 'hip', (0, 2.3, 0)), ('neck', 'chest', (0, 3.45, -.03))] + H.bones(pivot=(0, -1.55, -.15)) + [('browL', 'head', tuple(H.at((-.37, .33, .7)))), ('browR', 'head', tuple(H.at((.37, .33, .7))))]
    for i, (e, n) in enumerate(zip(H.E, 'LR')): c = H.at(e.c) + V(0, 0, .085); r_ = (.150, .120)[i]; b = paint(button(r_, .06), ((.10, .055, .035), (.33, .19, .10))[i]); parts += [('plastic', move(b, c), 'btn' + n), ('thread', move(button_thread(r_, .06, (.80, .72, .5)), c + V(0, 0, .015)), 'btn' + n)]; bones.append(('btn' + n, 'head', tuple(c)))
    for s, n in ((-1, 'L'), (1, 'R')):
        A = [V(s * .58, 3.34, -.02), V(s * .74, 2.62, .0), V(s * .74, 1.92, .16)]; mt, m, sf = sleeve(A, [.155, .130, .130], cf, 'tweed', T, 6 + s, fz=.55, wr=.014); parts += [(mt, m, armw(A, n)), ('graph', paint(tube([A[2] + V(0, .05, -.01), A[2] + V(0, -.07, .015)], .120, 18), (1, 1, 1)), 'fore' + n)]
        hf_, lo, hi = hand(A[2] + V(0, -.06, .02), (s * .02, -1, .10), s, 1.0, .20); k = mesh(hf_, lo, hi, .022, 1); shade(k, hf_, .8, .12); k['c'] = np.ones_like(k['p']); parts.append(('carved', grime(k, .45, -9), 'hand' + n)); bones += arm_bones(A, n)
        G = [V(s * .24, 1.92, 0), V(s * .25, 1.05, .03), V(s * .25, .26, -.02)]; mt, m, tf = sleeve(G, [.215, .170, .165], cf, 'tweed', V(*T) * .72, 8 + s, fz=.5, wr=.02); parts.append((mt, m, legw(G, n))); parts += [(a, b, 'foot' + n) for a, b in shoe((s * .25, .17, -.02), s, (.09, .05, .04), 1.1)]; bones += leg_bones(G, n)
    P.add('band', bones, parts); P.head['puppets']['band']['face'] = img; return P

# ============================================================ 누비: a child cut out of everybody's leftovers
CLOTH = [('gingham', (.95, .55, .58)), ('cord', (.55, .72, .62)), ('denim', (.62, .72, .95)), ('velvet', (.62, .16, .34)), ('jersey', (.98, .86, .62)), ('waffle', (.95, .66, .24)), ('linen', (.72, .84, .95)), ('tweed', (.60, .66, .56)), ('felt', (.94, .37, .22))]
def patched(f, lo, hi, h, seeds, puff=.045, calm=None, keep=1.0):
    seeds = onto(f, np.asarray(seeds, float))
    def near(p): D = np.linalg.norm(p[:, None] - seeds[None], axis=2) + .05 * noise(p, 2.4, 3)[:, None]; s = np.sort(D, 1); return D.argmin(1), (s[:, 1] - s[:, 0]) * .5
    g = lambda p: f(p) - (puff * (.5 - np.exp(-near(p)[1] / .10))) * (calm(p) if calm else 1); m = mesh(g, lo, hi, h, 2, keep); own, _ = near(m['p']); t = own[m['i']]; tri = np.where(t[:, 1] == t[:, 2], t[:, 1], t[:, 0]); out = {}
    for s in range(len(seeds)):
        q = m['i'][tri == s]
        if len(q): u, inv = np.unique(q, return_inverse=True); out[s] = dict(p=m['p'][u], n=m['n'][u], i=inv.reshape(-1, 3), src=u)
    E = {}; B = {}; seams = []
    for k, T in enumerate(m['i']):
        for a, b in ((0, 1), (1, 2), (2, 0)): E.setdefault((min(T[a], T[b]), max(T[a], T[b])), []).append(k)
    for (a, b), ts in E.items():
        if len(ts) == 2 and tri[ts[0]] != tri[ts[1]]: B.setdefault(tuple(sorted((tri[ts[0]], tri[ts[1]]))), []).append((a, b))
    for key, es in B.items():
        adj = {}
        for a, b in es: adj.setdefault(a, []).append(b); adj.setdefault(b, []).append(a)
        left = set(adj)
        while left:
            st = next((v for v in left if len(adj[v]) == 1), next(iter(left))); path = [st]; left.discard(st)
            while True:
                nx = [v for v in adj[path[-1]] if v in left]
                if not nx: break
                path.append(nx[0]); left.discard(nx[0])
            if len(path) > 4: seams.append(smooth(m['p'][path], 6))
    return m, out, seams, g
def nubi():
    P = Pack(); parts = []; H = Head((0, 2.14, .06), .58, w=.80, jw=.56, cheek=.03, lid=((.27, .32, .02), (.17, .36, -.08)), curve=-.015, op=.046, sk=.6, mw=.25, lip=.046, nw=.080, nl=.09, neck=.30, necklen=.9, lump=.016, ear=0.02, chin=.19, brow=.012)
    img = H.paint('nubi', (1, 1, 1), True, blush=(1.0, .50, .46), blushA=.6, lips=(.80, .30, .30), lipsA=.75, brow=None, shadow=.5, freck=0, seed=7)
    calm = lambda p: 1 - .92 * np.clip(sum(np.exp(-(np.linalg.norm(p - e.c, axis=1) / .36) ** 2) for e in H.E) + np.exp(-(np.linalg.norm(p - V(*H.tip), axis=1) / .3) ** 2) + np.exp(-(np.linalg.norm(p - H.mo.c, axis=1) / .34) ** 2), 0, 1)
    seeds = [(-.05, -.35, 1.0), (.55, .55, .5), (-.6, .5, .45), (-.62, -.45, .35), (.62, -.40, .4), (0, .95, -.2), (0, .1, -1), (0, -1.3, 0)]; kind = [('skinJ', (.97, .74, .55)), ('skinJ', (.93, .66, .48)), ('skinL', (.96, .80, .64)), ('skinG', (1.0, .74, .68)), ('skinJ', (.86, .60, .44)), ('skinL', (.8, .6, .4)), ('skinL', (.8, .6, .4)), ('skinJ', (.93, .66, .48))]
    m, out, seams, gf = patched(H.f, (-1.15, -1.75, -1.15), (1.15, 1.05, 1.15), .024, seeds, .05, calm, .8); H.finish(m, H.f, grim=.36)
    for s, q in out.items(): i = q.pop('src'); mat, col = kind[s]; q['c'] = m['c'][i] * V(*col); q['ao'] = m['ao'][i]; q['fz'] = m['fz'][i] * .5; parts.append((mat, H.put(q), H.W))
    S = []
    for k, q in enumerate(seams):
        ok = (np.min([np.linalg.norm(q - e.c, axis=1) for e in H.E], 0) > .28) & (np.linalg.norm((q - H.mo.c) * V(.8, 1.4, .5), axis=1) > .26) & (H.solid(q) > -.06)
        for seg in np.split(np.arange(len(q)), np.where(np.diff(ok.astype(int)) != 0)[0] + 1):
            if ok[seg[0]] and len(seg) > 5: S.append(whip(gf, q[seg], .050, .085, .0135, [(.62, .16, .16), (.95, .92, .84), (.22, .28, .45)][k % 3], .25, .032, k % 3 == 0)); S.append(paint(tube(walk(q[seg], .05), .010, 5), (.35, .22, .18)))
    S.append(whip(H.solid, [(.42, .30, 1), (.60, .27, .9)], .05, .06, .012, (.25, .10, .10), .1, .03)); parts.append(('thread', H.put(join(S)), H.W)); parts += H.eyes(iris=(.06, .10, .14), white=(.82, .74, .50), size=.56, sd=7)
    # brows: a few black stitches. ears: a person's, but from two different people, sewn on
    parts.append(('thread', H.put(join([running(H.solid, smooth([(k * .16, .24 + .03 * k, 1), (k * .32, .32 + .02 * k, 1), (k * .52, .27, 1)], 2), .075, .02, .016, (.05, .035, .03), .004, .03) for k in (-1, 1)])), 'head'))
    for s, n, mat, col, big in ((-1, 'earL', 'skinL', (1.0, .72, .60), 1.25), (1, 'earR', 'skinJ', (.80, .54, .40), .95)):
        ef = lambda p: ear(p, (s * .79, -.12, -.05), big, s) + .008 * noise(p, 6, 3); m = mesh(ef, (min(s * .6, s * 1.15), -.6, -.45), (max(s * .6, s * 1.15), .4, .35), .026, 1); shade(m, ef, .9, .15); dye(m, col, 3, .08); m['fz'] = np.full(len(m['p']), .4); parts.append((mat, H.put(grime(m, .4, -9)), n)); ring = smooth(onto(H.solid, np.array([(s * .80, -.12 + np.cos(t) * .27 * big, -.05 + np.sin(t) * .20 * big) for t in np.linspace(.2, 6.0, 14)])), 2); parts.append(('thread', H.put(whip(H.solid, ring, .045, .075, .013, (.75, .18, .20), .2, .035, s < 0)), 'head'))
    # yarn hair, cut with kitchen scissors
    scalp = lambda p: ell(p, (0, .16, -.14), (.83, .83, .89)); L = []; g = np.random.default_rng(6)
    for i in range(150):
        t = (i + .5) / 150 * 2 * np.pi; fr = np.cos(t) > .30; top = V(.03 + .07 * np.sin(t), .98, -.12 + .10 * np.cos(t)); a = V(np.sin(t) * .93, (-.62 if not fr else .22 + .07 * np.sin(t * 9)) + g.normal(0, .05), -.12 + np.cos(t) * .95); mid = V(np.sin(t) * .72, .72, -.12 + np.cos(t) * .74); s_ = np.linspace(0, 1, 11)[:, None]; q = (1 - s_) ** 2 * top + 2 * s_ * (1 - s_) * mid * 1.12 + s_ ** 2 * a; d = scalp(q); q = q + norm(grad(scalp, q)) * np.maximum(.045 + .03 * (i % 3) - d, 0)[:, None] + g.normal(0, .010, q.shape); L.append(paint(tube(smooth(q, 2), .036, 6, uvk=3.0), V(.20, .085, .04) * g.uniform(.65, 1.4)))
    m = mesh(lambda p: smax(scalp(p) - .03, -smin(ell(p, (0, -.35, .75), (.78, .62, .72)), ell(p, (0, -1.0, 0), (1.3, .7, 1.3)), .1), .04), (-1.1, -.8, -1.2), (1.1, 1.2, .9), .06, 1); parts.append(('thread', H.put(dye(m, (.12, .05, .025), 1)), 'head')); parts.append(('thread', H.put(join(L)), 'head'))
    bf = lambda p: smin(smin(ell(p, (0, 1.18, 0), (.37, .36, .27)), cap(p, (-.28, 1.38, 0), (.28, 1.38, 0), .12), .1), smax(cap(p, (0, 1.0, .02), (0, .35, .03), .34, .74) + .05 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 8 + 1) * ss(1.0, .5, p[:, 1]), .52 - p[:, 1], .04), .10) + .012 * noise(p, 2, 6)
    r = np.random.default_rng(5); n = 13; k = np.arange(n) + .5; a = np.arccos(1 - 2 * k / n); t = 2 * np.pi * k * .618; sd = V(0, .92, 0) + V(.6, .5, .5) * np.stack([np.cos(t) * np.sin(a), np.cos(a), np.sin(t) * np.sin(a)], 1) + r.normal(0, .05, (n, 3)); order = [4, 0, 3, 1, 2, 5, 8, 6, 7, 0, 2, 4, 1]; m, out, seams, gf = patched(bf, (-1.05, .4, -.95), (1.05, 1.7, .95), .042, sd); ao = shade(dict(p=m['p'], n=m['n']), gf, .9)['ao']; W = spine(.75, 1.15)
    for s, q in out.items(): mat, col = CLOTH[order[s % len(order)]]; q['ao'] = ao[q.pop('src')]; dye(q, col, s, .09); q['fz'] = np.full(len(q['p']), .9 if mat in ('felt', 'velvet') else .45); parts.append((mat, grime(q, .4, .4), W))
    S = [whip(gf, q, .058, .095, .0145, [(.95, .92, .84), (.75, .18, .20), (.20, .28, .50), (.92, .72, .25)][k % 4], .25, .036, k % 3 == 0) for k, q in enumerate(seams)] + [paint(tube(walk(q, .05), .012, 5), (.35, .28, .24)) for q in seams]; parts.append(('thread', join(S), W))
    # the purse she keeps love in
    pc = V(.02, .86, H.front(bf, .02, .86) + .07); m = mesh(lambda p: smax(ell(p, pc + V(0, -.05, 0), (.20, .17, .09)), p[:, 1] - pc[1] - .05, .03), tuple(pc - .3), tuple(pc + .3), .028, 1); parts.append(('velvet', dye(m, (.62, .10, .16), 3), W)); a = np.linspace(-1.35, 1.35, 20); fr = np.stack([pc[0] + np.sin(a) * .19, pc[1] + .02 + np.cos(a) * .055, np.full(20, pc[2] + .03)], 1); parts.append(('brass', paint(join([tube(fr, .018, 8), tube(fr - V(0, 0, .05), .018, 8), move(sphere(.034, a=14, b=10), (pc[0] - .02, pc[1] + .105, pc[2] + .035)), move(sphere(.034, a=14, b=10), (pc[0] + .025, pc[1] + .11, pc[2] - .02))]), (.86, .66, .33)), W)); parts.append(('thread', paint(tube(smooth([(pc[0] - .18, pc[1] + .03, pc[2]), (-.26, 1.25, .28), (-.16, 1.48, .16), (.10, 1.50, -.18), (.30, 1.25, .02), (pc[0] + .19, pc[1] + .03, pc[2])], 1), .012, 5), (.85, .7, .4)), W))
    bones = [('hip', None, (0, .70, 0)), ('chest', 'hip', (0, .95, 0)), ('neck', 'chest', (0, 1.46, -.02))] + H.bones(pivot=(0, -1.10, -.15)) + [('earL', 'head', tuple(H.at((-.76, -.12, -.05)))), ('earR', 'head', tuple(H.at((.76, -.12, -.05))))]
    for s, n in ((-1, 'L'), (1, 'R')):
        A = [V(s * .35, 1.36, 0), V(s * .55, 1.02, .04), V(s * .60, .68, .16)]; mt, m, sf = sleeve(A, [.125, .100, .100], bf, *CLOTH[2 if s < 0 else 0], 4 + s, h=.034, wr=.012); parts += [(mt, m, armw(A, n)), ('thread', whip(sf, [A[0] + V(s * .03, np.cos(t) * .13, np.sin(t) * .13) for t in np.linspace(0, 6.28, 10)], .035, .07, .012, (.95, .92, .84), .2), 'arm' + n)]; hf, lo, hi = hand(A[2] + V(0, -.02, .02), (s * .05, -1, .15), s, .72, .4); k = mesh(hf, lo, hi, .019, 1); shade(k, hf, .8, .10); dye(k, (.97, .74, .55) if s < 0 else (.86, .60, .44), 2, .06); k['fz'] = np.full(len(k['p']), .4); parts.append(('skinJ', grime(k, .45, -9), 'hand' + n)); bones += arm_bones(A, n)
        G = [V(s * .19, .66, .02), V(s * .20, .42, .03), V(s * .20, .20, .0)]; kf = lambda p: chain(p, G, [.12, .095, .085], .04); k = mesh(kf, tuple(np.min(G, 0) - .2), tuple(np.max(G, 0) + .2), .036, 1); shade(k, lambda p: np.minimum(kf(p), bf(p)), .9); dye(k, (.95, .90, .80) if s < 0 else (.60, .20, .26), 2); parts.append(('waffle' if s < 0 else 'jersey', grime(k, .5, .1), legw(G, n))); parts += [(a, b, 'foot' + n) for a, b in shoe((s * .20, .14, .0), s, (.60, .06, .07) if s > 0 else (.08, .12, .28), .84)]; bones += leg_bones(G, n)
    P.add('nubi', bones, parts); P.head['puppets']['nubi']['face'] = img; return P

# ============================================================ 척척 박사: knitted, from the head down. Nobody has seen where he ends.
def seamuv(m, turn=10):
    m = dict(m); i = m['i'].copy(); u = m['uv'][:, 0]; t = u[i]; bad = np.where(t.max(1) - t.min(1) > turn / 2)[0]; add = []; ren = {}
    for k in bad:
        for c in range(3):
            v = i[k, c]
            if u[v] < 0:
                if v not in ren: ren[v] = len(u) + len(add); add.append(v)
                i[k, c] = ren[v]
    a = np.array(add, int); o = {q: np.concatenate([x, x[a]]) for q, x in m.items() if q != 'i'}; o['uv'][len(u):, 0] += turn; o['i'] = i; return o
def around(m, turn, per, c=(0, 0)): p = m['p']; m['uv'] = np.stack([np.arctan2(p[:, 0] - c[0], p[:, 2] - c[1]) / 6.2832 * turn, p[:, 1] / per], 1); return seamuv(m, turn)
def chuk():
    P = Pack(); parts = []; TEAL, MUST = V(.10, .38, .40), V(.86, .56, .14); W5 = lambda p: {f'n{i}': np.maximum(0, 1 - np.abs(np.clip((p[:, 1] - 0) / .42, 0, 4) - i)) for i in range(5)}
    H = Head((0, 2.98, .10), .56, w=.74, jw=.50, long=1.08, cheek=-.02, lid=((.34, .36, .05), (.12, .42, -.07)), curve=-.04, op=.050, sk=.5, mw=.30, lip=.040, nw=.125, nl=.20, neck=.30, necklen=.9, lump=.012, ear=1.25, chin=.17, brow=.05, sunk=.075,
        lines=[([(.20, -.36), (.36, -.52), (.42, -.72)], .04, .035), ([(-.20, -.36), (-.35, -.53), (-.40, -.74)], .04, .035), ([(-.45, .46), (-.1, .50), (.35, .44)], .024, .028), ([(-.42, .60), (0, .64), (.40, .58)], .022, .028), ([(-.36, .74), (.02, .77), (.34, .72)], .018, .028)])
    img = H.paint('chuk', (1, 1, 1), True, blush=(1.0, .46, .40), blushA=.55, lips=(.72, .36, .34), lipsA=.6, shadow=.6, seed=9)
    m = H.finish(H.mesh(H.f, .026, .7), H.f, (.92, .66, .46), grim=.4); m['fz'] *= .5; parts.append(('skinK', H.put(around(m, 36, .115)), H.W)); parts += H.eyes(iris=(.13, .10, .03), white=(.80, .72, .46), size=.54, sd=9)
    bf = lambda p: smin(smin(cap(p, (0, -.6, 0), (0, 1.60, 0), .36, .37), cap(p, (-.30, 1.72, 0), (.30, 1.72, 0), .15), .16), cap(p, (0, 1.85, .0), (0, 2.22, .0), .235, .225), .10) + .016 * noise(p, 1.8, 2) + .018 * np.sin(p[:, 1] * 9 + 1.5 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 2)) * ss(1.6, 1.1, p[:, 1]) + .018 * np.sin(p[:, 1] * 38) * ss(1.88, 1.96, p[:, 1])
    band_ = lambda y, t=0: (np.floor(y / .20 + .03 * np.sin(t * 2)) % 2)[:, None]; m = mesh(bf, (-.75, -.35, -.55), (.75, 2.4, .55), .038); p = m['p']; m['c'] = TEAL * band_(p[:, 1], np.arctan2(p[:, 0], p[:, 2])) + MUST * (1 - band_(p[:, 1], np.arctan2(p[:, 0], p[:, 2]))); m['c'] = m['c'] * (1 + .08 * fbm(p, 2, 3)[:, None]); shade(m, bf, .9); m['fz'] = np.full(len(p), .85); parts.append(('knit', around(grime(m, .35, -9), 13, .20), W5))
    # wool at the temples, moustache, brows, spectacles without glass
    scalp = lambda p: ell(p, (0, .14, -.12), (.76, .80, .86)); q, n = scatter(scalp, (0, .1, -.12), (.76, .8, .86), 420, lambda q: (np.abs(q[:, 1] - .02) < .34) & (q[:, 2] < .22) & ((np.abs(q[:, 0]) > .45) | (q[:, 2] < -.3)), 3); parts.append(('hair', H.put(locks(q, n + V(0, .2, -.1), .30, (.86, .82, .74), .013, 6, .06, 1.4, .3, .045, 9, .12, 5)), 'head'))
    r = [V(s * x, -.47 - .02 * abs(x) * 8, H.mo.c[2] + .06 - x * x * .9) for s in (-1, 1) for x in np.linspace(.015, .20, 8)]; d = [V(s * .75, -.75, .25) for s in (-1, 1) for _ in range(8)]; parts.append(('hair', H.put(locks(r, d, .34, (.86, .82, .74), .012, 6, .03, .8, .35, .02, 9, .12, 6)), 'head')); r = [onto(H.solid, V(s * x, .30 + .02 * s, .9)[None])[0] for s in (-1, 1) for x in np.linspace(.16, .56, 7)]; parts.append(('hair', H.put(locks(r, [V(s * .7, .6, .6) for s in (-1, 1) for _ in range(7)], .17, (.86, .82, .74), .011, 6, .02, .8, .3, .02, 7, .12, 7)), 'head'))
    G = []
    for s, e in zip((-1, 1), H.E): M = frame((s * .06, .04, 1)); G.append(tube([e.c + V(0, -.02, 0) + M @ V(np.cos(t) * .29, np.sin(t) * .27, .27) for t in np.linspace(0, 6.283, 40)[:-1]], .014, 7, close=True))
    z = H.E[0].c[2] + .27; G += [tube([(-.09, 0, z), (0, .06, z + .04), (.09, 0, z)], .014, 7), tube([(-.66, 0, z - .03), (-.80, .02, .1), (-.76, -.04, -.25)], .012, 6), tube([(.66, -.02, z - .03), (.80, 0, .1), (.76, -.06, -.25)], .012, 6)]; parts.append(('metal', H.put(paint(join(G), (.72, .55, .30))), 'head'))
    for s in (-1, 1): kf = lambda p, s=s: smax(ell(p, (s * .155, 1.86, .30), (.155, .11, .06)), -ell(p, (s * .17, 1.86, .37), (.08, .025, .05)), .03); k = mesh(kf, (min(0, s * .4) - .03, 1.68, .18), (max(0, s * .4) + .03, 2.05, .42), .026, 1); dye(k, (.60, .08, .12), 3); k['fz'] = np.full(len(k['p']), .4); parts.append(('velvet', k, 'n4'))
    k = mesh(lambda p: ell(p, (0, 1.86, .32), (.05, .065, .05)), (-.1, 1.75, .22), (.1, 1.97, .4), .02, 1); parts.append(('velvet', dye(k, (.5, .06, .1), 3), 'n4'))
    q = np.linspace(0, 1, 70); y = np.stack([.10 + .10 * np.sin(q * 9) + .1 * q, 1.7 - 2.0 * q ** 1.2 + .05 * np.sin(q * 30), -.42 - .10 * np.sin(q * 3) - .06 * np.cos(q * 24)], 1); parts.append(('thread', paint(tube(y, .022, 6, uvk=4), TEAL * 1.1), W5))
    bones = [(f'n{i}', f'n{i - 1}' if i else None, (0, .42 * i, 0)) for i in range(5)] + [('chest', 'n4', (0, 1.70, 0)), ('neck', 'n4', (0, 2.0, 0))] + H.bones(pivot=(0, -1.35, -.15))
    for s, n in ((-1, 'L'), (1, 'R')):
        A = [V(s * .42, 1.70, 0), V(s * .62, 1.22, .06), V(s * .56, .84, .36)]; mt, m, sf = sleeve(A, [.140, .115, .120], bf, 'knit', (1, 1, 1), 4 + s, fz=.8); u = np.where(m['p'][:, 1] > A[1][1], A[0][1] - m['p'][:, 1], (A[0][1] - A[1][1]) + np.linalg.norm(m['p'] - A[1], axis=1)); b_ = band_(u); m['c'] = m['c'] * (TEAL * b_ + MUST * (1 - b_)); m['uv'] = np.stack([np.arctan2(m['p'][:, 0] - np.interp(-m['p'][:, 1], [-A[0][1], -A[1][1], -A[2][1]], [a[0] for a in A]), m['p'][:, 2] - np.interp(-m['p'][:, 1], [-A[0][1], -A[1][1], -A[2][1]], [a[2] for a in A])) / 6.283 * 5, u / .20], 1); parts.append((mt, seamuv(m, 5), armw(A, n)))
        hf, lo, hi = hand(A[2] + V(0, -.03, .04), (-s * .12, -.75, .7), s, .92, .35); k = mesh(hf, lo, hi, .022, 1); shade(k, hf, .8, .12); dye(k, (.92, .66, .46), 2, .06); k['fz'] = np.full(len(k['p']), .4); parts.append(('skinJ', grime(k, .4, -9), 'hand' + n)); bones += arm_bones(A, n)
    P.add('chuk', bones, parts); P.head['puppets']['chuk']['face'] = img; return P

# ============================================================ 영영 할머니: velvet skin, worn down to the weave
def yeong():
    P = Pack(); parts = []; WINE = (.27, .075, .12); H = Head((0, 2.50, .16), .60, w=.74, jw=.56, long=1.05, cheek=.0, lid=((.05, .34, .14), (.10, .33, -.12)), curve=-.07, op=.030, sk=.35, mw=.24, lip=.034, nw=.105, nl=.15, neck=.29, necklen=.9, lump=.018, ear=1.2, chin=.19, brow=.035, sunk=.10,
        lines=[([(.18, -.34), (.33, -.50), (.36, -.76)], .055, .038), ([(-.18, -.34), (-.32, -.51), (-.35, -.78)], .055, .038), ([(-.44, .42), (-.1, .46), (.36, .40)], .026, .026), ([(-.42, .55), (0, .59), (.40, .53)], .026, .026), ([(-.34, .68), (.02, .71), (.34, .66)], .02, .026), ([(-.60, .02), (-.74, .08)], .03, .02), ([(-.60, -.04), (-.76, -.06)], .03, .02), ([(.60, .0), (.74, .06)], .03, .02), ([(.60, -.06), (.76, -.08)], .03, .02), ([(-.52, -.20), (-.36, -.25), (-.20, -.20)], .034, .03), ([(.52, -.22), (.36, -.27), (.20, -.22)], .034, .03)] + [([(.015 + x * .9, -.63 + .085 * s), (.015 + x * 1.35, -.63 + .22 * s)], .026, .014) for s in (-1, 1) for x in np.linspace(-.17, .17, 6)])
    img = H.paint('yeong', (1, 1, 1), True, blush=(1.0, .42, .42), blushA=.55, lips=(.66, .26, .28), lipsA=.75, shadow=.7, seed=11)
    m = H.finish(H.mesh(H.f, .024, .75), H.f, (.88, .58, .46), grim=.5); p = m['p']; worn = ss(.10, .55, fbm(p, 1.5, 21) + .5 * ss(.6, .2, np.linalg.norm(p - V(.3, .5, .6), axis=1)) + .4 * ss(.5, .2, np.linalg.norm(p - V(-.45, -.4, .6), axis=1))); m['c'] = m['c'] * (1 - .55 * worn[:, None]) + V(.74, .66, .54) * m['ao'][:, None] ** .5 * .55 * worn[:, None]; m['fz'] = m['fz'] * (.7 - .65 * worn); parts.append(('skinV', H.put(m), H.W)); parts += H.eyes(iris=(.12, .20, .25), white=(.78, .69, .45), size=.56, sd=11)
    parts += [('hair', H.put(lashes(e, 10, .09, seed=4 + k, miss=.35)), 'lu' + n) for k, (e, n) in enumerate(zip(H.E, 'LR'))]; parts.append(('thread', H.put(join([whip(H.solid, [(-.30, .50, 1), (-.10, .56, 1), (.05, .52, 1)], .05, .07, .013, (.25, .35, .30), .2, .03, True), whip(H.solid, [(.46, -.42, 1), (.40, -.60, 1), (.30, -.74, 1)], .045, .07, .012, (.60, .16, .16), .2, .03)])), 'head'))
    hf = lambda p: smin(smax(ell(p, (0, .18, -.16), (.80, .84, .88)), -smin(ell(p, (0, -.22, .85), (.74, .62, .85)), ell(p, (0, -1.0, 0), (1.3, .75, 1.3)), .15), .08), ball(p, (.04, 1.05, -.42), .30), .1) + .05 * noise(p, 5, 3) + .025 * noise(p, 11, 5); m = mesh(hf, (-1.1, -.6, -1.3), (1.1, 1.6, .8), .05, 1); shade(m, hf, .8); dye(m, (.90, .87, .82), 6, .06); parts.append(('curl', H.put(grime(m, .3, -9)), 'head')); q, n = scatter(hf, (0, .3, -.16), (.85, .9, .9), 160, lambda q: q[:, 1] > -.2, 5); parts.append(('hair', H.put(locks(q, n, .16, (.90, .87, .82), .009, 3, .05, 1.2, .2, .04, 7, .08, 8)), 'head'))
    for d in ((1, .55, .3), (-.8, .75, .1)): d = norm(V(*d)); c = V(.04, 1.05, -.42); parts.append(('wood', H.put(paint(join([tube([c - d * .5, c + d * .5], .022, 8, True), move(sphere(.05, a=14, b=10), c + d * .5)]), (.55, .30, .16))), 'head'))
    # sitting: a skirt over knees, hands in the lap
    bf = lambda p: smin(smin(ell(p, (0, 1.32, .02), (.50, .52, .38)), cap(p, (-.38, 1.62, 0), (.38, 1.62, 0), .17), .15), ell(p, (0, .85, .06), (.56, .42, .44)), .2) + .02 * noise(p, 2, 3)
    fold = lambda p: .045 * np.sin(np.arctan2(p[:, 0], p[:, 2] - .2) * 11 + 2 * noise(p, 1.2, 4)) * ss(.75, .25, p[:, 1])
    kf = lambda p: smax(smin(smin(ell(p, (0, .42, .12), (.98, .58, .82)), cap(p, (-.33, .66, .25), (-.38, .60, 1.02), .27, .24), .2), cap(p, (.33, .66, .25), (.40, .58, 1.0), .27, .24), .2) + fold(p) + .02 * noise(p, 2.4, 3), .02 - p[:, 1], .06); cf = lambda p: smin(bf(p), kf(p), .14)
    m = mesh(cf, (-1.2, -.05, -.95), (1.2, 2.0, 1.45), .042); p = m['p']; shade(m, cf, .95); dye(m, WINE, 3, .14, .9); worn = ss(.18, .6, fbm(p, 1.2, 31) + .5 * ss(.5, .2, np.linalg.norm(p - V(-.38, .85, 1.0), axis=1))); m['c'] = m['c'] * (1 - .55 * worn[:, None]) + V(.55, .36, .33) * .55 * worn[:, None]; m['fz'] = 1 - .8 * worn; W = spine(.75, 1.2); parts.append(('velvet', grime(m, .5, 0), W)); parts.append(('thread', join([running(cf, [(np.sin(t) * 1.3, .13, .1 + np.cos(t) * 1.6) for t in np.linspace(-1.5, 1.5, 30)], .10, .05, .014, (.80, .66, .50)), whip(cf, [(.36, .70, 1.5), (.42, .50, 1.5), (.38, .32, 1.4)], .06, .09, .015, (.93, .86, .66), .2, .04, True)]), W))
    def sf(p):
        a = np.arctan2(p[:, 0], p[:, 2]); hem = 1.16 + .045 * np.abs(np.sin(a * 8)) - .16 * np.exp(-(np.abs(a) - np.pi) ** 2) + .10 * np.exp(-(a * 1.2) ** 2); r = np.hypot(p[:, 0], p[:, 2] + .02)
        return np.maximum(smax(smax(np.abs(bf(p) - .07 - .018 * np.sin(a * 13)) - .026, (hem - p[:, 1]) * .8, .02), .27 - r, .02), (.10 * ss(1.80, 1.3, p[:, 1]) + .02 - np.abs(a)) * r * .9)
    k = mesh(sf, (-1, .9, -.8), (1, 2.05, .85), .030, 1); dye(k, (.88, .82, .66), 4, .08); shade(k, bf, .35); k['fz'] = np.full(len(k['p']), .7); parts.append(('knit', around(k, 18, .15), 'chest'))
    parts.append(('brass', paint(move(join([tube([V(-.16, 0, 0), V(.15, .02, 0)], .010, 6), tube([V(-.16, 0, 0), V(-.19, -.035, 0), V(-.15, -.07, 0), V(.14, -.035, 0)], .010, 6), move(sphere(.035, a=14, b=8), (.15, 0, 0), s=(1, 1, .5))]), (0, 1.55, H.front(bf, 0, 1.55) + .12), rx(-.25)), (.85, .75, .55)), 'chest'))
    bones = [('hip', None, (0, .1, 0)), ('chest', 'hip', (0, .95, 0)), ('neck', 'chest', (0, 1.78, .0))] + H.bones(pivot=(0, -1.25, -.18))
    for s, n in ((-1, 'L'), (1, 'R')):
        A = [V(s * .50, 1.60, 0), V(s * .74, 1.10, .18), V(s * .30, .92, .66)]; mt, m, sf_ = sleeve(A, [.165, .135, .125], cf, 'velvet', WINE, 4 + s, fz=.7, amt=.14); parts.append((mt, m, armw(A, n))); hf_, lo, hi = hand(A[2] + V(-s * .05, -.01, .05), (-s * .62, -.22, .72), s, .84, .5); k = mesh(hf_, lo, hi, .02, 1); shade(k, lambda p: np.minimum(hf_(p), cf(p)), .85, .14); dye(k, (.88, .58, .46), 2, .1); k['c'] *= (1 - .25 * ss(.3, .6, fbm(k['p'], 7, 3)))[:, None]; k['fz'] = np.full(len(k['p']), .4); parts.append(('skinV', grime(k, .5, -9), 'hand' + n)); bones += arm_bones(A, n)
    P.add('yeong', bones, parts); P.head['puppets']['yeong']['face'] = img; return P

# ============================================================ the visitor's hand: a sewn glove with five fingers. Points to -z.
def glove():
    P = Pack(); parts = []; f0, lo, hi = hand((0, 0, 0), (0, 0, -1), 1, 1.35, .16); f = lambda p: smin(f0(p), cap(p, (0, 0, -.02), (0, 0, .15), .115, .125), .05) + .008 * noise(p, 6, 3); m = mesh(f, (-.45, -.3, -.95), (.45, .3, .25), .021, 2); shade(m, f, .8, .2); dye(m, (.97, .80, .58), 2, .07); m['fz'] = np.full(len(m['p']), .55); d = ss(-.55, -.85, m['p'][:, 2]) * .3; m['c'] = m['c'] * (1 - d[:, None]) + m['c'] * V(.6, .5, .4) * d[:, None]
    def W(p): th = ss(-.16, -.22, p[:, 0]) * ss(-.02, -.14, p[:, 2]) * ss(-.52, -.44, p[:, 2]); a = ss(-.36, -.46, p[:, 2]) * (1 - th); b = ss(-.54, -.64, p[:, 2]) * (1 - th); return dict(thumb=th, fing=a - b, tip=b, palm=1 - th - a)
    parts.append(('felt2', m, W)); parts.append(('thread', join([running(f, [(x, .5, z) for z in np.linspace(-.12, -.42, 8)], .07, .03, .011, (.80, .22, .20)) for x in (-.09, 0, .09)] + [whip(f, [(.20, 0, z) for z in np.linspace(.05, -.42, 10)], .035, .07, .012, (.80, .22, .20), .1, .035)]), W))
    cf = lambda p: smax(cap(p, (0, 0, .10), (.0, 0, .36), .17, .19) + .014 * np.sin(np.arctan2(p[:, 0], p[:, 1]) * 18), .06 - p[:, 2], .03); k = mesh(cf, (-.3, -.3, 0), (.3, .3, .6), .028); dye(k, (.72, .26, .24), 3, .1); shade(k, cf, .5, .2); k['fz'] = np.full(len(k['p']), .7); parts.append(('felt', k, 'cuff')); z = np.linspace(.3, 8, 46); s = tube(np.stack([z * 0, z * 0, z], 1), .205 + .014 * np.sin(z * 9) + .014 * np.sin(z * 4.1), 24); s = normals(dict(p=s['p'], n=s['n'], i=s['i'])); dye(s, (.52, .62, .74), 5, .08); s['fz'] = np.full(len(s['p']), .5); parts.append(('denim', s, 'arm'))
    parts.append(('tag', move(card([(-.24, -.10), (.24, -.10), (.24, .10), (-.24, .10)], .014), (0, .215, .22), rx(-np.pi / 2 + .06)), 'cuff')); parts.append(('metal', paint(move(join([tube([V(-.13, .02, 0), V(.13, .02, 0)], .009, 6), tube([V(-.13, .02, 0), V(-.155, -.015, 0), V(-.12, -.045, 0), V(.13, -.025, 0)], .009, 6), move(sphere(.026, a=10, b=8), (.14, 0, 0))]), (0, .232, .19), rx(-np.pi / 2)), (.85, .84, .80)), 'cuff'))
    P.add('glove', [('arm', None, (0, 0, .9)), ('cuff', 'arm', (0, 0, .3)), ('palm', 'cuff', (0, 0, .05)), ('fing', 'palm', (0, 0, -.40)), ('tip', 'fing', (0, 0, -.58)), ('thumb', 'palm', (-.15, .02, -.14))], parts); return P

if __name__ == '__main__':
    import multiprocessing as mp
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'models'); names = sys.argv[1:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'glove']
    def run(n): globals()[n]().save(os.path.join(out, n + '.bin'))
    ps = [mp.get_context('fork').Process(target=run, args=(n,)) for n in names]; [p.start() for p in ps]; [p.join() for p in ps]
