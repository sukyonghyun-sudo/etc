"""Builds the five friends and the visitor's hand. python tools/puppets.py [name ...] -> models/<name>.bin"""
import sys, numpy as np
from clay import *
import clay

RED = (.52, .035, .045); CREAM = (.97, .83, .60); INK = (.02, .018, .02)
def dye(m, c, seed=0, amt=.12, f=1.3):
    """Hand-dyed: never one flat colour."""
    k = 1 + amt * fbm(m['p'], f, seed) + amt * .5 * fbm(m['p'], f * 6, seed + 9); m['c'] = V(*c)[None] * k[:, None]; return m
def grime(m, amt=.35, floor=0.0):
    a = m['ao'] if 'ao' in m else 1; d = (1 - a) * amt + .16 * amt * np.maximum(0, fbm(m['p'], 2.6, 40)) + (np.exp(-np.maximum(m['p'][:, 1] - floor, 0) * 2.2) * amt * .7); d = np.clip(d, 0, .7)[:, None]
    m['c'] = m['c'] * (1 - d) + m['c'] * V(.42, .33, .24) * d; return m
def limb(p, q, k=.25):
    """Weights along a chain of joints q=[(name,pos),...] by nearest segment, softly."""
    w = {}; D = []
    for a, b in zip(q[:-1], q[1:]): D.append(cap(p, a[1], b[1], 0))
    D = np.array(D); s = np.exp(-(D - D.min(0)) / k * 3)
    for (n, _), v in zip(q[:-1], s): w[n] = w.get(n, 0) + v
    return w
def eyeball(r, white, pupil=.45, look=(0, 0, 1), iris=None, hi=1.024):
    M = frame(look); o = [paint(sphere(r, a=36, b=24), white)]
    if iris is not None: o.append(paint(move(sphere(r * 1.012, a=36, b=8, z0=np.cos(pupil * 1.75), wob=.012), R=M), iris))
    o.append(paint(move(sphere(r * hi, a=36, b=6, z0=np.cos(pupil), wob=.05), R=M), INK)); return join(o)

# ============================================================ 방글이: needle-felted wool, a smile that is only embroidery
def bang():
    P = Pack(); my, mz = 1.66, .98
    def solid(p):
        q = p.copy(); q[:, 0] += .05 * np.sin(p[:, 1] * 1.3)
        d = smin(ell(q, (0, .98, 0), (1.27, 1.06, 1.12)), ell(q, (.02, 2.3, .06), (.97, .96, .9)), .85)
        d = smin(d, ell(q, (-.5, .1, .38), (.42, .22, .55)), .16); d = smin(d, ell(q, (.52, .1, .34), (.43, .23, .56)), .16)
        d = smin(d, ell(q, (0, 1.42, .62), (.62, .34, .52)), .3)                                  # chin
        return d + .050 * noise(p, 1.9, 3) + .026 * noise(p, 4.6, 4) + .012 * noise(p, 10, 5) + .03 * np.maximum(0, noise(p, 1.1, 8)) + .03 * np.exp(-((p[:, 1] - 1.28 - .12 * np.sin(p[:, 0] * 2)) / .07) ** 2) * ss(.35, .8, np.abs(p[:, 0]))
    def slot(p):
        q = p - V(0, my, 0); w = np.sqrt(np.clip(1 - (q[:, 0] / .74) ** 2, 0, 1)); h = .135 * w + .001; y = q[:, 1] + .10 * (q[:, 0] / .74) ** 2 * -1 + .06
        return np.maximum(np.maximum(np.abs(y) - h, np.abs(q[:, 0]) - .74), .42 - p[:, 2])
    f = lambda p: smax(solid(p), -slot(p), .07)
    m = mesh(f, (-1.6, -.15, -1.4), (1.6, 3.5, 1.6), .046); p = m['p']
    shade(m, f, .95); belly = ss(1.02, .72, np.sqrt((p[:, 0] / .95) ** 2 + ((p[:, 1] - .72) / .95) ** 2)) * ss(.1, .5, p[:, 2]) * ss(1.5, 1.2, p[:, 1])
    dye(m, (.94, .37, .22), 1, .13); m['c'] = m['c'] * (1 - belly[:, None]) + V(.98, .76, .50) * belly[:, None] * (1 + .1 * fbm(p, 3, 5))[:, None]
    ins = ss(.02, -.10, solid(p)) * (np.abs(p[:, 1] - my) < .42) * (np.abs(p[:, 0]) < .82) * (p[:, 2] > .2); m['c'] = m['c'] * (1 - ins[:, None]) + V(.16, .012, .018) * ins[:, None]
    m['fz'] = (1 - .85 * ins) * (.75 + .35 * noise(p, 1.6, 12)) ; grime(m, .42)
    def W(p):
        A = ss(.80, .25, np.abs(p[:, 0])); lip = my + .10 * (p[:, 0] / .74) ** 2 - .06
        jaw = A * ss(lip + .015, lip - .03, p[:, 1]) * ss(lip - .78, lip - .12, p[:, 1]) * ss(.12, .6, p[:, 2])
        up = ss(1.25, 2.05, p[:, 1]); mid = ss(.25, 1.2, p[:, 1]) * (1 - up)
        return dict(jaw=jaw, head=up * (1 - jaw), chest=mid * (1 - jaw), hip=(1 - up - mid) * (1 - jaw))
    bones = [('hip', None, (0, .1, 0)), ('chest', 'hip', (0, .75, 0)), ('head', 'chest', (0, 1.55, 0)), ('jaw', 'head', (0, 1.72, .15)),
             ('eyeL', 'head', (-.40, 2.70, .72)), ('eyeR', 'head', (.43, 2.665, .73)), ('pom', 'head', (.02, 3.2, .02)), ('pom2', 'pom', (.10, 3.62, .02))]
    parts = [('felt', m, W)]
    # tongue: a separate stuffed piece sewn to the floor of the mouth
    tf = lambda p: ell(p, (0, my - .20, .72), (.40, .085, .42)) + .012 * noise(p, 7, 2); t = mesh(tf, (-.5, 1.2, .1), (.5, 1.8, 1.3), .035); dye(t, (.80, .22, .24), 4); t['ao'] = np.full(len(t['p']), .55); t['fz'] = np.full(len(t['p']), .5)
    parts += [('felt', t, 'jaw'), ('thread', running(tf, [(0, my - .05, 1.12), (0, my - .05, .4)], c=(.45, .06, .08), r=.012, h=.02), 'jaw')]
    # the smile
    a = np.linspace(-1, 1, 40); arc = np.stack([a * .66, 2.02 + .30 * a ** 2 - .03 * a, np.full(40, 1.2)], 1); S = [whip(solid, arc, .052, .062, .021, RED, .95, .04)]
    for s in (-1, 1): e = arc[0 if s < 0 else -1]; S.append(whip(solid, [e + V(-.10 * s, .10, 0), e + V(.11 * s, -.03, 0)], .045, .06, .02, RED, .6, .04))
    S.append(running(solid, [(-.66, 1.55, 1.2), (-.4, 1.40, 1.2), (0, 1.35, 1.2), (.4, 1.40, 1.2), (.68, 1.57, 1.2)], .09, .06, .013, (.66, .22, .13)))
    S.append(whip(solid, [(0, .15, 1.2), (.02, .5, 1.3), (-.01, .95, 1.3), (0, 1.22, 1.2)], .07, .15, .015, (.72, .50, .32), .2))
    back = [(0, y, -1.3) for y in np.linspace(.15, 3.1, 30)]; S.append(whip(solid, back, .085, .14, .018, (.62, .17, .10), .4))
    for s, d in ((-1, (-.62, .02, .78)), (1, (.64, 0, .76))):
        k, rim = applique(solid, (.70 * s, 2.20 + .03 * s, .62), (.255, .235), d, .035, seed=3 + s); dye(k, (.93, .26, .30), 6 + s); k['ao'] = np.full(len(k['p']), .92); k['fz'] = np.full(len(k['p']), .7); parts.append(('felt', k, 'head')); S.append(whip(solid, np.vstack([rim, rim[:1]]), .05, .085, .013, (.98, .82, .74), .1, .055))
    parts.append(('thread', shade(join(S), solid, .4), W))
    for s, b in ((-1, 'eyeL'), (1, 'eyeR')):
        c = V(-.40, 2.70, .72) if s < 0 else V(.43, 2.665, .73); parts.append(('paint', move(eyeball(.225 if s < 0 else .235, (.93, .90, .83), .50, (-.03 * s, -.03, 1)), c), b))
        k, rim = applique(solid, c + V(0, -.01, .1), .285, (.18 * s, .1, 1), .05, wob=.03, seed=8 + s); dye(k, (.97, .93, .86), 3); k['fz'] = np.full(len(k['p']), .35); shade(k, lambda p: ball(p, c, .235), .5, .2); parts.append(('felt', k, 'head'))
    # sprout: florist wire and a pom-pom
    w = np.array([(.02, 3.12, .02), (.0, 3.3, .02), (.06, 3.48, .0), (.10, 3.62, .02)]); w = walk(w, .03); parts.append(('metal', paint(tube(w, .018, 7), (.55, .6, .5)), lambda p: dict(pom=ss(3.62, 3.2, p[:, 1]), pom2=ss(3.2, 3.62, p[:, 1]))))
    pf = lambda p: ball(p, (.10, 3.74, .02), .19) + .05 * noise(p, 7, 3); k = mesh(pf, (-.2, 3.4, -.3), (.4, 4.1, .35), .035); dye(k, (.98, .74, .20), 2, .2); k['fz'] = np.ones(len(k['p'])); k['gl'] = np.ones(len(k['p'])); parts.append(('felt', k, 'pom2'))
    # arms: flat, too long
    for s, n in ((-1, 'L'), (1, 'R')):
        A = [V(s * .98, 1.62, .12), V(s * 1.52, 1.02, .20), V(s * 1.86, .36, .34), V(s * 1.98, .02, .42)]
        def af(p, s=s, A=A):
            q = p.copy(); q[:, 2] = (p[:, 2] - .12 - (1.62 - p[:, 1]) * .17) * 1.75; B = [a * V(1, 1, 0) for a in A]
            d = smin(cap(q, B[0], B[1], .20, .155), cap(q, B[1], B[2], .155, .15), .1); d = smin(d, ell(q, B[3] + V(s * .01, -.02, 0), (.225, .27, .2)), .12); d = smin(d, cap(q, B[2] + V(-s * .05, -.1, 0), B[2] + V(-s * .25, -.24, .0), .085), .07)
            return d / 1.35 + .012 * noise(p, 5, 6)
        lo = (min(s * .7, s * 2.4), -.5, -.3); hi = (max(s * .7, s * 2.4), 2.0, 1.0); k = mesh(af, lo, hi, .04); shade(k, lambda p, af=af: np.minimum(af(p), f(p)), .8); dye(k, (.93, .36, .215), 1, .13); k['fz'] = np.full(len(k['p']), .85); grime(k, .4, -.3)
        bones += [('arm' + n, 'chest', A[0]), ('fore' + n, 'arm' + n, A[1]), ('hand' + n, 'fore' + n, A[2])]
        chain = [('arm' + n, A[0]), ('fore' + n, A[1]), ('hand' + n, A[2]), ('', A[3])]; wt = lambda p, c=chain: limb(p, c, .3); parts.append(('felt', k, wt))
        edge = [a + V(0, 0, .3) for a in (A[0] + V(s * .1, .02, 0), A[1] + V(s * .10, .05, 0), A[2] + V(s * .10, .0, 0), A[3] + V(s * .15, .1, 0), A[3] + V(s * .05, -.22, 0))]; T = running(af, edge, .09, .06, .013, (.70, .20, .12)); parts.append(('thread', T, wt))
        ring = np.array([A[0] + V(s * .03 + .0, np.cos(t) * .22, np.sin(t) * .2) for t in np.linspace(0, 2 * np.pi, 14)]); parts.append(('thread', whip(solid, ring, .05, .1, .016, (.62, .17, .10), .3), 'chest'))
    P.add('bang', bones, parts); return P

# ============================================================ 반듯 선생: a carton in a tweed suit
def band():
    P = Pack(); T = (.46, .54, .43); parts = []; L = 1.12
    body = lambda p: box(p, (0, 1.12 + .9, 0), (.60, 1.12, .43), .07) + .02 * noise(p, 1.7, 2) - .03 * np.exp(-((p[:, 1] - 1.6) ** 2 + (p[:, 0] - .1) ** 2) * 3) * 0 + .012 * np.sin(p[:, 1] * 9 + p[:, 0] * 3) * ss(1.5, .95, p[:, 1])
    jx, jy0, jy1 = .33, 3.42, 3.86
    head = lambda p: smax(box(p, (0, 4.13, 0), (.63, .78, .47), .075) + .02 * noise(p, 1.9, 5), -box(p, (0, (jy0 + jy1) / 2 - .1, .5), (jx + .02, (jy1 - jy0) / 2 + .1, .62), .02), .03)
    jaw = lambda p: box(p, (0, (jy0 + jy1) / 2 - .012, .14), (jx - .012, (jy1 - jy0) / 2 - .02, .345), .05) + .012 * noise(p, 3, 8)
    def dress(m, f, floor):
        shade(m, f, .9); dye(m, T, 2, .07); m['fz'] = np.full(len(m['p']), .55); e = m['n']; k = np.sort(np.abs(e), 1)[:, 1]; worn = ss(.35, .7, k) * (.5 + .5 * noise(m['p'], 4, 3)); m['c'] = m['c'] * (1 + .28 * worn[:, None]); m['fz'] *= 1 - .8 * worn; return grime(m, .4, floor)
    b = dress(mesh(body, (-.8, .75, -.6), (.8, 3.3, .6), .05), body, .9); h = dress(mesh(head, (-.8, 3.2, -.65), (.8, 5.05, .65), .04), head, 0); j = dress(mesh(jaw, (-.45, 3.3, -.4), (.45, 4, .65), .035), jaw, 0)
    ins = ss(.0, -.05, box(h['p'], (0, 4.13, 0), (.63, .78, .47), .075)); h['c'] = h['c'] * (1 - ins[:, None]) + V(.10, .03, .03) * ins[:, None]; h['fz'] *= 1 - ins
    parts += [('tweed', b, 'chest'), ('tweed', h, 'head'), ('tweed', j, 'jaw')]
    S = []; c = (.86, .83, .70)
    for sx in (-1, 1): S.append(whip(body, [(sx * .62, y, .45) for y in np.linspace(1.0, 3.05, 20)], .06, .115, .014, c, .35))
    parts.append(('thread', join(S), 'chest')); S = [whip(head, [(sx * .65, y, .49) for y in np.linspace(3.45, 4.8, 16)], .06, .115, .014, c, .35) for sx in (-1, 1)] + [whip(head, [(x, 4.93, .49) for x in np.linspace(-.55, .55, 14)], .06, .115, .014, c, .35)]; parts.append(('thread', join(S), 'head'))
    # buttons for eyes, one larger; thread through all four holes
    for s, n, R, C in ((-1, 'eyeL', .215, (.10, .055, .035)), (1, 'eyeR', .165, (.33, .19, .10))):
        at = V(s * .285, 4.40 - .02 * s, .515); B = paint(button(R, .085), C); B['c'] *= (1 + .25 * noise(B['p'], 9, 3))[:, None]; parts += [('plastic', move(B, at), n), ('thread', move(button_thread(R, .085, (.80, .72, .5)), at + V(0, 0, .02)), n)]
        E = slab(.36 if s < 0 else .31, .085, .05, .02, .02); E = dye(E, (.12, .09, .07), 5); E['fz'] = np.ones(len(E['p'])); parts.append(('felt', move(E, at + V(0, .31, .0), rz(-.10 * s)), 'browL' if s < 0 else 'browR'))
    # thimble nose, shoe-brush moustache
    a = np.linspace(0, 1, 14); prof = [(.105 * (1 - .28 * t), .20 * t) for t in a] + [(.075 * np.cos(t), .20 + .035 * np.sin(t)) for t in np.linspace(.3, np.pi / 2, 5)]; prof = [(.125, -.01), (.125, .02)] + prof; N = lathe(prof, 28); N['c'] = np.tile(V(.78, .74, .66), (len(N['p']), 1)) * (1 + .1 * noise(N['p'], 14, 2))[:, None]; parts.append(('thimble', move(N, (0, 4.14, .49)), 'head'))
    parts.append(('wood', paint(move(slab(.56, .07, .10, .02, .01), (0, 3.985, .54)), (.42, .24, .13)), 'head'))
    # graph-paper collar and measuring-tape tie
    for s in (-1, 1):
        q = np.array([(0, 0), (.50, .10), (.56, -.10), (.16, -.34)]) * V(s, 1); g = card(q, .018); parts.append(('graph', move(g, (0, 3.20, .47), rx(-.12)), 'chest'))
    y = np.linspace(0, 1, 26); tp = np.stack([.015 * np.sin(y * 5), 3.10 - y * 1.55, .515 + .03 * np.sin(y * 7) + .02], 1); parts.append(('tape', ribbon(tp, .105 + .05 * ss(0, .5, y), .012), 'chest')); K = slab(.17, .15, .10, .04, .02); K['uv'] = np.stack([K['p'][:, 0] / .3 + .5, K['p'][:, 1] * .5 + .02], 1); parts.append(('tape', move(K, (0, 3.10, .54)), 'chest'))
    # the ruler that holds him up
    parts.append(('wood', paint(move(slab(.30, 1.0, .05, .012, .006), (-.26, 5.20, -.10), rz(.06)), (.86, .62, .34)), 'head')); parts.append(('metal', paint(move(slab(.018, .98, .06, .006), (-.125, 5.19, -.10), rz(.06)), (.8, .78, .72)), 'head'))
    parts.append(('wood', paint(tube([(0, 3.0, 0), (0, 3.45, 0)], .13, 14), (.80, .58, .34)), 'chest'))
    bones = [('hip', None, (0, .9, 0)), ('chest', 'hip', (0, 1.0, 0)), ('head', 'chest', (0, 3.28, 0)), ('jaw', 'head', (0, 3.6, -.1)), ('eyeL', 'head', (-.285, 4.42, .515)), ('eyeR', 'head', (.285, 4.38, .515)), ('browL', 'head', (-.285, 4.73, .52)), ('browR', 'head', (.285, 4.69, .52))]
    # legs: clothes-pegs. arms: cloth tubes with wooden bead hands
    for s, n in ((-1, 'L'), (1, 'R')):
        for q in (-1, 1): parts.append(('wood', paint(move(slab(.13, 1.02, .10, .03, .01), (s * .30, .50, q * .062), rx(q * .05)), (.87, .66, .40)), 'leg' + n))
        co = np.concatenate([np.stack([np.cos(t) * .085 + s * .30, np.sin(t) * .085 + .62, np.full_like(t, 0)], 1) for t in [np.linspace(0, 2 * np.pi, 20)]]); parts.append(('metal', paint(join([tube(co + V(0, 0, z), .02, 6) for z in (-.04, 0, .04)]), (.7, .68, .62)), 'leg' + n)); bones.append(('leg' + n, 'hip', (s * .30, .98, 0)))
        A = [V(s * .60, 2.86, 0), V(s * .82, 2.12, .06), V(s * .84, 1.42, .16), V(s * .84, 1.2, .18)]; af = lambda p, A=A: smin(cap(p, A[0], A[1], .145, .125), cap(p, A[1], A[2], .125, .135), .05) + .02 * noise(p, 3.5, 6) + .012 * np.sin(p[:, 1] * 22) * np.exp(-(p[:, 1] - 2.12) ** 2 * 12)
        k = mesh(af, (min(s * .4, s * 1.1), 1.2, -.3), (max(s * .4, s * 1.1), 3.1, .45), .038); shade(k, lambda p: np.minimum(af(p), body(p)), .8); dye(k, T, 2, .07); k['fz'] = np.full(len(k['p']), .55); grime(k, .4, 1.1); wt = lambda p, c=[('arm' + n, A[0]), ('fore' + n, A[1]), ('', A[3])]: limb(p, c, .25); parts.append(('tweed', k, wt))
        hf = lambda p, A=A: np.minimum(ball(p, A[3], .165), np.minimum(cap(p, A[3] + V(0, -.05, .05), A[3] + V(0, -.30, .10), .05, .045), cap(p, A[3] + V(-s * .10, 0, .05), A[3] + V(-s * .2, -.14, .14), .045))) ; H = mesh(hf, tuple(A[3] - .42), tuple(A[3] + .3), .03); parts.append(('wood', paint(shade(H, hf, .5), (.88, .67, .42)), 'hand' + n)); parts.append(('graph', paint(tube([A[2] + V(0, .06, 0), A[2] + V(0, -.07, .015)], .15, 18), (1, 1, 1)), 'fore' + n))
        bones += [('arm' + n, 'chest', A[0]), ('fore' + n, 'arm' + n, A[1]), ('hand' + n, 'fore' + n, A[2])]
    P.add('band', bones, parts); return P
def rz(a): return np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])
def rx(a): return np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
def ry(a): return np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
def lathe(prof, k=24):
    prof = np.asarray(prof, float); a = np.linspace(0, 2 * np.pi, k + 1); p = np.stack([prof[:, None, 0] * np.cos(a), prof[:, None, 0] * np.sin(a), np.repeat(prof[:, 1:2], k + 1, 1)], -1).reshape(-1, 3); uv = np.stack(np.broadcast_arrays(a[None] / 2 / np.pi, np.linspace(0, 1, len(prof))[:, None]), -1).reshape(-1, 2)
    m = dict(p=p, n=p * 0, i=quads(len(prof), k + 1, True), uv=uv); return normals(m)
def card(q, t=.02):
    """Flat cut-out polygon (convex) with a little thickness, front +z, uv = position."""
    q = np.asarray(q, float); n = len(q); area = sum(q[i][0] * q[(i + 1) % n][1] - q[(i + 1) % n][0] * q[i][1] for i in range(n)); q = q if area > 0 else q[::-1]
    p = np.concatenate([np.c_[q, np.full(n, t / 2)], np.c_[q, np.full(n, -t / 2)]]); F = [(0, i, i + 1) for i in range(1, n - 1)]; B = [(n, n + i + 1, n + i) for i in range(1, n - 1)]; S = [x for i in range(n) for x in ((i, n + i, (i + 1) % n), ((i + 1) % n, n + i, n + (i + 1) % n))]; o = []
    for tri in (F, B, S): v = np.array(tri).ravel(); o.append(normals(dict(p=p[v], n=p[v] * 0, i=np.arange(len(v)).reshape(-1, 3), uv=p[v][:, :2])))
    return join(o)
def ribbon(P, w, t=.012, side=(1, 0, 0)):
    P = np.asarray(P, float); w = np.broadcast_to(w, len(P)); s = V(*side); d = norm(np.gradient(P, axis=0)); n = norm(np.cross(np.broadcast_to(s, d.shape), d)); n = np.where((n[:, 2:3] < 0), -n, n); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); o = []
    for k in (1, -1): q = np.stack([P - s * w[:, None] + n * t * k, P + s * w[:, None] + n * t * k], 1).reshape(-1, 3); uv = np.stack([np.tile([0, 1], len(P)), np.repeat(L, 2)], 1); o.append(dict(p=q, n=np.repeat(n * k, 2, 0), i=quads(len(P), 2, k < 0)[:, ::1], uv=uv))
    m = join(o); fn = np.cross(m['p'][m['i'][:, 1]] - m['p'][m['i'][:, 0]], m['p'][m['i'][:, 2]] - m['p'][m['i'][:, 0]]); bad = (fn * m['n'][m['i'][:, 0]]).sum(1) < 0; m['i'][bad] = m['i'][bad][:, ::-1]; return m

# ============================================================ 누비: everyone's leftovers, quilted
CLOTH = [('gingham', (.95, .55, .58)), ('cord', (.55, .72, .62)), ('denim', (.62, .72, .95)), ('velvet', (.62, .16, .34)), ('jersey', (.98, .86, .62)), ('waffle', (.95, .66, .24)), ('linen', (.72, .84, .95)), ('tweed', (.60, .66, .56)), ('felt', (.94, .37, .22))]
def patched(f, lo, hi, h, seeds, kinds, puff=.045):
    """Cut a body into sewn patches: each swells between its seams."""
    seeds = onto(f, np.asarray(seeds, float))
    def near(p): D = np.linalg.norm(p[:, None] - seeds[None], axis=2) + .05 * noise(p, 2.4, 3)[:, None]; s = np.sort(D, 1); return D.argmin(1), (s[:, 1] - s[:, 0]) * .5
    g = lambda p: f(p) - puff * (1 - np.exp(-near(p)[1] / .10)) + puff * .5
    m = mesh(g, lo, hi, h); own, _ = near(m['p']); t = own[m['i']]; tri = np.where(t[:, 1] == t[:, 2], t[:, 1], t[:, 0]); out = {}
    for s in range(len(seeds)):
        q = m['i'][tri == s]
        if len(q): u, inv = np.unique(q, return_inverse=True); out[s] = dict(p=m['p'][u], n=m['n'][u], i=inv.reshape(-1, 3), src=u)
    E = {}
    for k, T in enumerate(m['i']):
        for a, b in ((0, 1), (1, 2), (2, 0)): E.setdefault((min(T[a], T[b]), max(T[a], T[b])), []).append(k)
    B = {}
    for (a, b), ts in E.items():
        if len(ts) == 2 and tri[ts[0]] != tri[ts[1]]: B.setdefault(tuple(sorted((tri[ts[0]], tri[ts[1]]))), []).append((a, b))
    seams = []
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
            if len(path) > 4:
                q = m['p'][path].copy()
                for _ in range(6): q[1:-1] = q[1:-1] * .4 + .3 * (q[:-2] + q[2:])
                seams.append(q)
    return m, out, seams, g
def nubi():
    P = Pack(); hy, hz, ax = 2.08, .06, (0, 1.96, .02); th = .24
    hs = lambda p: ell(p, (0, hy, hz), (.86, .80, .78)) + .02 * noise(p, 1.6, 3)
    def wedge(p): q = p - V(*ax); return np.maximum(np.abs(q[:, 1]) - np.maximum(q[:, 2], 0) * np.tan(th) - .012, -q[:, 2] - .02)
    hf = lambda p: smax(hs(p), -wedge(p), .05)
    bf = lambda p: smin(ell(p, (0, .72, 0), (.62, .66, .52)), ell(p, (0, 1.22, .02), (.42, .4, .38)), .3) + .02 * noise(p, 2, 6)
    r = np.random.default_rng(5); g = (1 + 5 ** .5) / 2
    def spread(n, c, R): k = np.arange(n) + .5; f = np.arccos(1 - 2 * k / n); t = 2 * np.pi * k / g; return V(*c) + V(*R) * np.stack([np.cos(t) * np.sin(f), np.cos(f), np.sin(t) * np.sin(f)], 1) + r.normal(0, .07, (n, 3))
    parts = []; order = [4, 0, 3, 1, 2, 5, 8, 6, 7, 0, 2, 4, 1, 3, 5, 6, 4, 0]
    def jawW(p):
        q = p - V(*ax); a = np.arctan2(-q[:, 1], np.maximum(q[:, 2], 1e-3)); fr = ss(-.05, .22, q[:, 2]); low = (q[:, 1] < 0) * ss(1.25, .70, a) * fr; return dict(jaw=low, head=1 - low)
    HB = [];
    for f, lo, hi, n, c, R, W, o in ((hf, (-1.1, 1.1, -1), (1.1, 3.1, 1.1), 13, (0, hy, hz), (.86, .8, .78), jawW, 0), (bf, (-.9, -.1, -.8), (.9, 1.8, .8), 10, (0, .8, 0), (.62, .7, .5), 'chest', 4)):
        m, out, seams, gf = patched(f, lo, hi, .042, spread(n, c, R), CLOTH)
        ao = shade(dict(p=m['p'], n=m['n']), gf, .9)['ao']
        for s, q in out.items():
            mat, col = CLOTH[order[(s + o) % len(order)]]; q['ao'] = ao[q.pop('src')]; dye(q, col, s, .09); q['fz'] = np.full(len(q['p']), .9 if mat in ('felt', 'velvet') else .45); grime(q, .4, 0)
            if f is hf: ins = ss(.0, -.05, hs(q['p'])); q['c'] = q['c'] * (1 - ins[:, None]) + V(.30, .02, .05) * ins[:, None]; q['fz'] *= 1 - ins
            parts.append((mat, q, W))
        S = []; T = [(.95, .92, .84), (.75, .18, .20), (.20, .28, .50), (.92, .72, .25)]
        for k, q in enumerate(seams):
            if f is hf and np.mean(hs(q)) < -.06: continue
            parts.append(('thread', paint(tube(walk(q, .05), .012, 5), (.35, .28, .24)), W)); S.append(whip(gf, q, .072, .105, .0155, T[k % 4], .25, .04, k % 3 == 0))
        parts.append(('thread', join(S), W))
    # the purse: two brass frames and a kiss-lock
    def lip(s, n=60):
        a = np.linspace(-1.42, 1.42, n); d = np.stack([np.sin(a), np.full(n, s * np.tan(th) * .92) * np.cos(a), np.cos(a)], 1); t = np.full(n, .3)
        for _ in range(40): t = t - hs(V(*ax) + d * t[:, None]) * .8
        return V(*ax) + d * t[:, None]
    for s, b in ((1, 'head'), (-1, 'jaw')):
        q = lip(s); q += norm(q - V(*ax)) * .01; parts.append(('brass', paint(tube(q, .042, 10, taper=False), (.86, .66, .33)), b)); q2 = q + V(0, s * .045, -.02); parts.append(('brass', paint(tube(q2, .018, 6), (.74, .54, .26)), b))
        c = q[len(q) // 2]; x = .062 * s; st = [c + V(0, 0, .02), c + V(x * .3, -s * .07, .05), c + V(x, -s * .155, .055)]; parts.append(('brass', paint(join([tube(st, .026, 8), move(sphere(.078, a=20, b=14), st[2])]), (.90, .70, .36)), b))
    for s in (-1, 1): e = V(*ax) + V(s * .845, 0, .10); parts.append(('brass', paint(move(lathe([(.0, .03), (.05, .03), (.06, 0), (.0, 0)][::-1], 16), e, frame((s, 0, .1))), (.86, .66, .33)), 'head'))
    # eyes that never agree
    B = paint(button(.185, .075), (.05, .10, .22)); at = onto(hs, V(-.34, 2.46, .9)[None])[0]; R = frame((-.35, .35, 1)); at = at + V(-.02, .02, .05); parts += [('plastic', move(B, at, R), 'eyeL'), ('thread', move(button_thread(.185, .075, (.90, .3, .3)), at + R @ V(0, 0, .015), R), 'eyeL')]
    at2 = onto(hs, V(.37, 2.44, .9)[None])[0] - V(0, 0, .03); parts.append(('glass', move(eyeball(.15, (.045, .022, .01), .62, (.35, -.1, 1), (.42, .20, .05)), at2), 'eyeR'))
    # ears, two sorts, sewn on
    ear = {'earL': ('cord', (.55, .72, .62), lambda p: smin(cap(p * V(1, 1, 1.7), (-.52, 2.72, 0), (-.86, 3.28, .0), .17, .20), cap(p * V(1, 1, 1.7), (-.86, 3.28, 0), (-1.28, 3.10, .1), .20, .16), .12) / 1.3 + .015 * noise(p, 4, 3), (-1.7, 2.4, -.4), (-.2, 3.7, .5)),
           'earR': ('terry', (.94, .80, .86), lambda p: smax(ell(p, (.60, 2.92, 0), (.36, .36, .15)), -ell(p, (.61, 2.92, .17), (.23, .23, .13)), .05) + .012 * noise(p, 5, 4), (.1, 2.4, -.4), (1.1, 3.4, .4))}
    for n, (mat, col, f, lo, hi) in ear.items():
        k = mesh(f, lo, hi, .038); shade(k, lambda p: np.minimum(f(p), hs(p)), .8); dye(k, col, 3, .1); k['fz'] = np.full(len(k['p']), .6); parts.append((mat, grime(k, .35), n)); c = V(-.52, 2.70, 0) if n == 'earL' else V(.52, 2.68, 0); ring = [onto(hs, (c + V(np.cos(t) * .2, 0, np.sin(t) * .15))[None])[0] for t in np.linspace(0, 2 * np.pi, 12)]; parts.append(('thread', whip(hs, ring, .06, .09, .016, (.75, .18, .20), .2, .04, True), 'head'))
    bones = [('hip', None, (0, .2, 0)), ('chest', 'hip', (0, .5, 0)), ('head', 'chest', (0, 1.42, 0)), ('jaw', 'head', ax), ('eyeL', 'head', at), ('eyeR', 'head', at2), ('earL', 'head', (-.52, 2.70, 0)), ('earR', 'head', (.54, 2.66, 0))]
    for s, n in ((-1, 'L'), (1, 'R')):
        A = [V(s * .42, 1.14, .04), V(s * .76, .82, .14), V(s * .98, .48, .26), V(s * 1.05, .38, .28)]; mat, col = CLOTH[2 if s < 0 else 0]; af = lambda p, A=A: smin(smin(cap(p, A[0], A[1], .115, .105), cap(p, A[1], A[2], .105, .11), .04), ball(p, A[3], .15), .06) + .015 * noise(p, 4, 6); k = mesh(af, tuple(np.minimum(A[0], A[3]) - .3), tuple(np.maximum(A[0], A[3]) + .3), .034); shade(k, lambda p: np.minimum(af(p), bf(p)), .8); dye(k, col, 7, .1); k['fz'] = np.full(len(k['p']), .45); wt = lambda p, c=[('arm' + n, A[0]), ('fore' + n, A[1]), ('hand' + n, A[2]), ('', A[3])]: limb(p, c, .2); parts += [(mat, grime(k, .4), wt), ('thread', running(af, [a + V(0, .1, .2) for a in A], .08, .06, .013, (.95, .92, .84)), wt)]
        G = [V(s * .28, .42, .05), V(s * .32, .12, .12), V(s * .32, .08, .36)]; mat, col = CLOTH[3 if s < 0 else 5]; lf = lambda p, G=G: smin(cap(p, G[0], G[1], .15, .14), cap(p, G[1], G[2], .14, .15), .08) + .015 * noise(p, 4, 9); k = mesh(lf, tuple(np.minimum(G[0], G[2]) - .35), tuple(np.maximum(G[0], G[2]) + .35), .036); k['p'][:, 1] = np.maximum(k['p'][:, 1], 0); shade(k, lambda p: np.minimum(lf(p), bf(p)), .8); dye(k, col, 8, .1); k['fz'] = np.full(len(k['p']), .5); parts.append((mat, grime(k, .5), 'leg' + n))
        bones += [('arm' + n, 'chest', A[0]), ('fore' + n, 'arm' + n, A[1]), ('hand' + n, 'fore' + n, A[2]), ('leg' + n, 'hip', G[0])]
    P.add('nubi', bones, parts); return P

# ============================================================ 척척 박사: a sock that knows everything
def chuk():
    P = Pack(); TEAL, MUST = V(.10, .40, .42), V(.88, .58, .14); hy = 3.05; ax = V(0, 2.98, .06); th = .20
    neck = lambda p: cap(p, (0, -.6, 0), (0, 2.75, 0), .43, .40)
    hs = lambda p: smin(smin(neck(p), ell(p, (0, 3.06, .30), (.54, .48, .82)), .22), ell(p, (0, 3.40, .06), (.42, .34, .40)), .2) + .022 * noise(p, 1.8, 2) + .018 * np.sin(p[:, 1] * 6 + 1.5 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 2)) * ss(2.7, 2.2, p[:, 1])
    def wedge(p): q = p - ax; return np.maximum(np.abs(q[:, 1] + .02 * np.cos(q[:, 0] * 5)) - np.maximum(q[:, 2], 0) * np.tan(th) * .9 - .012, .12 - q[:, 2])
    f = lambda p: smax(hs(p), -wedge(p), .06)
    m = mesh(f, (-.8, -.35, -.75), (.8, 4.0, 1.45), .042); p = m['p']; m = shade(m, f, .9)
    a = np.arctan2(p[:, 0], p[:, 2]); hd = ss(2.55, 2.95, p[:, 1]); st = p[:, 1] * (1 - hd) + hd * (2.75 + (p[:, 2] + .3) * .62 + (p[:, 1] - 2.95) * .35); band = (np.floor(st / .235 + .03 * np.sin(a * 2)) % 2)[:, None]; k = 1 + .08 * fbm(p, 2, 3)[:, None]
    m['c'] = (TEAL * band + MUST * (1 - band)) * k; ins = ss(.0, -.05, hs(p)); m['c'] = m['c'] * (1 - ins[:, None]) + V(.50, .06, .07) * ins[:, None]; m['fz'] = (1 - ins) * .9; grime(m, .35)
    m['uv'] = np.stack([a / (2 * np.pi) * 10, st / .235], 1); split = seamuv(m)
    def W(p):
        q = p - ax; an = np.arctan2(-q[:, 1], np.maximum(q[:, 2], 1e-3)); jaw = (q[:, 1] < 0) * ss(1.15, .6, an) * ss(.0, .25, q[:, 2]); h = ss(2.35, 2.9, p[:, 1]) * (1 - jaw); r = 1 - h - jaw; w = dict(jaw=jaw, head=h)
        c = [0, .55, 1.1, 1.65, 2.2]; u = np.clip(p[:, 1] / .55, 0, 4)
        for i in range(5): w[f'n{i}'] = r * np.maximum(0, 1 - np.abs(u - i))
        return w
    parts = [('knit', split, W)]; tf = lambda p: ell(p, (0, 2.86, .78), (.30, .06, .40)) + .01 * noise(p, 6, 2); t = mesh(tf, (-.4, 2.6, .2), (.4, 3.1, 1.3), .034); dye(t, (.86, .30, .30), 4); t['ao'] = np.full(len(t['p']), .6); t['fz'] = np.full(len(t['p']), .4); parts.append(('felt', t, 'jaw'))
    bones = [(f'n{i}', f'n{i - 1}' if i else None, (0, .55 * i, 0)) for i in range(5)] + [('head', 'n4', (0, 2.72, 0)), ('jaw', 'head', tuple(ax))]
    # shaken-loose eyes: white disc, black disc, clear dome
    for s, n, R in ((-1, 'L', .235), (1, 'R', .20)):
        c = V(s * .25, 3.60 - .02 * s, .40); d = (s * .22, .22, 1); M = frame(d); cup = lathe([(R, -.05), (R * 1.04, -.02), (R * 1.04, .03), (R * .98, .035)], 30); disc = lathe([(0, .0), (R * .98, .0)][::-1], 30)
        parts += [('paint', paint(move(join([cup, disc]), c, M), (.92, .91, .88)), 'head'), ('plastic', paint(move(lathe([(R * .50, .012), (R * .47, .03), (0, .034)], 24), c, M), INK), 'pupil' + n), ('dome', paint(move(sphere(R * 1.0, a=30, b=10, z0=.12) | {}, c + V(0, 0, 0), M @ np.diag([1, 1, .55])), (1, 1, 1)), 'head')]; bones.append(('pupil' + n, 'head', c))
        g = np.array([c + M @ V(np.cos(t) * .325, np.sin(t) * .30, .12) for t in np.linspace(0, 2 * np.pi, 40)[:-1]]); parts.append(('metal', paint(tube(g, .016, 7, close=True), (.72, .55, .30)), 'head'))
    parts.append(('metal', paint(join([tube([(-.02 - .03, 3.63, .58), (0, 3.70, .60), (.05, 3.62, .57)], .016, 7), tube([(-.58, 3.62, .43), (-.62, 3.58, .1), (-.50, 3.48, -.28)], .014, 6), tube([(.57, 3.58, .43), (.62, 3.55, .1), (.50, 3.45, -.28)], .014, 6)]), (.72, .55, .30)), 'head'))
    # moustache of loose yarn, bow tie, and the strand that is coming undone
    Y = [paint(tube(walk([V(s * .03, 3.17, 1.10), V(s * .16, 3.17 + .012 * k, 1.13), V(s * (.30 + .02 * k), 3.06 + .022 * k, 1.06), V(s * (.44 + .02 * k), 2.90 + .035 * k, .95), V(s * (.54 + .03 * k), 2.86 + .06 * k, .86), V(s * (.60 + .03 * k), 2.95 + .06 * k, .82)], .04), .024, 7, True, uvk=4), V(.90, .87, .80) * (1 + .05 * k)) for s in (-1, 1) for k in (-2, -1, 0, 1, 2)]; parts.append(('thread', join(Y), 'head'))
    for s in (-1, 1): bf = lambda p, s=s: smax(ell(p, (s * .20, 2.42, .47), (.21, .15 , .08)), -ell(p, (s * .23, 2.42, .57), (.10, .03, .06)), .03) + .012 * np.sin(p[:, 1] * 40) * 0; k = mesh(bf, (min(0, s * .5) - .04, 2.2, .3), (max(0, s * .5) + .04, 2.7, .65), .03); dye(k, (.70, .12, .16), 3); k['fz'] = np.full(len(k['p']), .4); parts.append(('velvet', k, 'n4'))
    k = mesh(lambda p: ell(p, (0, 2.42, .50), (.075, .09, .07)), (-.15, 2.25, .38), (.15, 2.6, .62), .025); dye(k, (.62, .10, .14), 3); parts.append(('velvet', k, 'n4'))
    q = np.linspace(0, 1, 60); y = np.stack([.10 + .10 * np.sin(q * 9) + .1 * q, 3.35 - 2.4 * q ** 1.2 + .05 * np.sin(q * 30), -.50 - .16 * np.sin(q * 3) - .07 * np.cos(q * 24)], 1); parts.append(('thread', paint(tube(y, .026, 6, uvk=4), TEAL * 1.1), lambda p: {**{f'n{i}': np.maximum(0, 1 - np.abs(np.clip(p[:, 1] / .55, 0, 4) - i)) * ss(3.3, 2.7, p[:, 1]) for i in range(5)}, 'head': ss(2.7, 3.3, p[:, 1])}))
    P.add('chuk', bones, parts); return P
def seamuv(m):
    """The knit wraps round: give triangles that cross the back their own copy of the vertices."""
    m = dict(m); i = m['i'].copy(); u = m['uv'][:, 0]; t = u[i]; bad = np.where(t.max(1) - t.min(1) > 5)[0]; add = []; ren = {}
    for k in bad:
        for c in range(3):
            v = i[k, c]
            if u[v] < 0:
                if v not in ren: ren[v] = len(u) + len(add); add.append(v)
                i[k, c] = ren[v]
    a = np.array(add, int); o = {q: np.concatenate([x, x[a]]) for q, x in m.items() if q != 'i'}; o['uv'][len(u):, 0] += 10; o['i'] = i; return o

# ============================================================ 영영 할머니: velvet, loved bald
def yeong():
    P = Pack(); C = (.37, .135, .20); mc = V(0, 1.98, .80)
    def solid(p):
        d = smin(ell(p, (0, .78, 0), (1.36, .90, 1.14)), ell(p, (0, 2.22, .10), (.80, .76, .72)), .62); d = smin(d, ell(p, (.75, .30, .15), (.75, .36, .85)), .3); d = smin(d, ell(p, (-.78, .28, .1), (.72, .34, .85)), .3)
        d = smin(d, ell(p, (-.42, 2.0, .50), (.30, .28, .26)), .2); d = smin(d, ell(p, (.44, 1.97, .48), (.30, .29, .26)), .2)   # jowls
        d = d + .035 * noise(p, 1.5, 3) + .025 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 7 + p[:, 1] * 2) * ss(1.7, 1.35, p[:, 1]) * ss(.9, 1.3, p[:, 1]); return smax(d, -p[:, 1] + .015, .1)
    def f(p):
        q = p - mc; r = np.hypot(q[:, 0], q[:, 1] * 1.15); a = np.arctan2(q[:, 1], q[:, 0]); fr = np.exp(-((r - .17) / .13) ** 2) * (p[:, 2] > .3); d = solid(p) + .040 * np.cos(a * 11 + .6 * np.sin(a * 3)) * fr - .05 * np.exp(-((r - .15) / .09) ** 2) * (p[:, 2] > .3)
        return smax(d, .075 - np.sqrt(r ** 2 + np.maximum(0, .45 - p[:, 2]) ** 2), .05)
    m = mesh(f, (-1.75, -.1, -1.4), (1.75, 3.2, 1.45), .045); p = m['p']; shade(m, f, .9); dye(m, C, 3, .16, .9)
    worn = ss(.12, .5, fbm(p, 1.25, 21) + .55 * ss(.75, .35, np.linalg.norm(p - V(.15, 2.75, .4), axis=1)) + .5 * ss(.6, .2, np.linalg.norm((p - V(-.55, 1.1, 1.0)), axis=1)) + .4 * ss(.5, .2, np.linalg.norm(p - V(.5, 2.0, .75), axis=1)))
    m['c'] = m['c'] * (1 - .62 * worn[:, None]) + V(.68, .56, .47) * .62 * worn[:, None]; m['fz'] = 1 - .92 * worn; m['gl'] = worn; r = np.hypot(p[:, 0] - mc[0], p[:, 1] - mc[1]); hole = ss(.12, .07, r) * (p[:, 2] > .3) * (p[:, 1] > 1.6); m['c'] = m['c'] * (1 - hole[:, None]) + V(.09, .015, .03) * hole[:, None]; m['fz'] *= 1 - hole; grime(m, .5)
    def W(p):
        r = np.hypot(p[:, 0] - mc[0], (p[:, 1] - mc[1])); mo = ss(.44, .12, r) * ss(.25, .55, p[:, 2]); up = ss(1.35, 1.95, p[:, 1]) * (1 - mo); mid = ss(.35, 1.1, p[:, 1]) * (1 - up - mo); return dict(mouth=mo, head=up, chest=mid, hip=1 - up - mid - mo)
    parts = [('velvet', m, W)]; S = []
    a = np.linspace(0, 2 * np.pi, 24); S.append(paint(running(f, [mc + V(np.cos(t) * .255, np.sin(t) * .235, .3) for t in a], .10, .05, .022, (.86, .78, .58), .005, .035), (.86, .78, .58))); st = onto(solid, (mc + V(.24, -.10, .2))[None])[0]
    for k in (0, 1): q = np.linspace(0, 1, 16); S.append(paint(tube(np.stack([st[0] + .06 * k + .05 * np.sin(q * 5 + k), st[1] - q * (.36 + .1 * k), st[2] + .05 + .12 * np.sin(q * 2.2)], 1), .021, 7, uvk=4), (.86, .78, .58)))
    parts.append(('thread', join(S), 'mouth')); S = [whip(solid, [(0, y, -1.5) for y in np.linspace(.15, 2.9, 26)], .09, .14, .018, (.75, .62, .60), .3), whip(solid, [(.62, .55, 1.4), (.80, .95, 1.3), (.78, 1.25, 1.2)], .09, .12, .02, (.93, .86, .66), .2, .04, True), whip(solid, [(-.50, 2.78, .7), (-.30, 2.92, .6), (-.12, 2.94, .6)], .07, .10, .018, (.25, .35, .30), .2, .04, True)]; parts.append(('thread', join(S), W))
    bones = [('hip', None, (0, .1, 0)), ('chest', 'hip', (0, .6, 0)), ('head', 'chest', (0, 1.62, 0)), ('mouth', 'head', tuple(mc))]
    # glass eyes with lids that fall shut
    for s, n in ((-1, 'L'), (1, 'R')):
        c = V(s * .30, 2.37 + .015 * s, .655); R = .165; parts.append(('glass', move(eyeball(R, (.86, .83, .76), .30, (s * .06, -.02, 1), (.16, .32, .42)), c), 'eye' + n)); lid = move(sphere(R * 1.09, a=30, b=12, z0=.0), R=rx(-np.pi / 2)); lid = paint(lid, (.70, .45, .46)); rim = tube([V(np.cos(t), 0, np.sin(t)) * R * 1.09 for t in np.linspace(0, np.pi, 24)], .013, 6); L = [paint(tube([V(np.cos(t) * R * 1.09, 0, np.sin(t) * R * 1.09), V(np.cos(t) * R * 1.35, -.015, np.sin(t) * R * 1.42), V(np.cos(t) * R * 1.5, .03, np.sin(t) * R * 1.62)], .007, 4, True), (.04, .03, .03)) for t in np.linspace(.35, np.pi - .35, 11) if rng.random() > .22]
        parts += [('plastic', move(join([lid, paint(rim, (.55, .32, .34))]), c), 'lid' + n), ('thread', move(join(L), c), 'lid' + n)]; bones += [('eye' + n, 'head', c), ('lid' + n, 'head', c)]
        k, rim = applique(solid, c + V(0, 0, .1), (.245, .225), (s * .3, .1, 1), .028, wob=.05, seed=s + 5); dye(k, (.30, .10, .16), 3); k['fz'] = np.full(len(k['p']), .4); parts.append(('velvet', shade(k, lambda p: ball(p, c, R), .8, .15), 'head'))
    # cotton-wool hair in a bun
    hf = lambda p: smin(smax(ell(p, (0, 2.50, -.06), (.85, .72, .74)), -ell(p, (0, 2.22, .62), (.86, .74, .62)), .1), ball(p, (.05, 3.22, -.18), .30), .1) + .05 * noise(p, 5, 3) + .025 * noise(p, 11, 5); k = mesh(hf, (-1.1, 1.7, -1), (1.1, 3.75, .9), .045); shade(k, hf, .8); dye(k, (.90, .87, .82), 6, .06); k['fz'] = np.ones(len(k['p'])); k['gl'] = np.full(len(k['p']), .8); parts.append(('curl', grime(k, .3), 'head'))
    for d in ((1, .55, .3), (-.8, .75, .1)): d = norm(V(*d)); parts.append(('wood', paint(join([tube([V(.05, 3.22, -.18) - d * .55, V(.05, 3.22, -.18) + d * .55], .022, 8, True), move(sphere(.05, a=14, b=10), V(.05, 3.22, -.18) + d * .55)]), (.55, .30, .16)), 'head'))
    # crocheted shawl: a shell of the body itself
    sf = lambda p: np.abs(solid(p) - .075 - .02 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 13)) - .028; k = mesh(sf, (-1.7, .55, -1.5), (1.7, 1.75, 1.5), .045, 2); q = k['p']; a = np.arctan2(q[:, 0], q[:, 2]); hem = .92 + .055 * np.abs(np.sin(a * 9)) - .20 * np.exp(-(np.abs(a) - np.pi) ** 2) + .1 * np.cos(a); keep = (q[:, 1] > hem) & (q[:, 1] < 1.56 - .10 * np.exp(-(a * 1.6) ** 2)) & (np.abs(a) > .085 * ss(1.56, 1.2, q[:, 1])); k['i'] = k['i'][keep[k['i']].all(1)]; u, inv = np.unique(k['i'], return_inverse=True); k = dict(p=k['p'][u], n=k['n'][u], i=inv.reshape(-1, 3)); q = k['p']; k['uv'] = np.stack([np.arctan2(q[:, 0], q[:, 2]) / 2 / np.pi * 26, q[:, 1] / .22], 1); dye(k, (.88, .82, .66), 4, .08); shade(k, solid, .35); k['fz'] = np.full(len(q), .8); parts.append(('knit', seam26(k), W)); parts.append(('brass', paint(move(join([tube([V(-.24, 0, 0), V(.22, .03, 0)], .014, 6), tube([V(-.24, 0, 0), V(-.28, -.05, 0), V(-.22, -.10, 0), V(.2, -.05, 0)], .014, 6), move(sphere(.05, a=14, b=8), (.22, 0, 0), s=(1, 1, .5))]), (0, 1.40, 1.09), rx(-.45)), (.85, .75, .55)), 'chest'))
    for s, n in ((-1, 'L'), (1, 'R')):
        A = [V(s * .86, 1.30, .30), V(s * 1.10, .82, .62), V(s * .62, .62, 1.12), V(s * .42, .60, 1.20)]; af = lambda p, A=A: smin(smin(cap(p, A[0], A[1], .20, .175), cap(p, A[1], A[2], .175, .15), .08), ell(p, A[3], (.21, .16, .19)), .08) + .02 * noise(p, 3, 5); k = mesh(af, tuple(np.minimum.reduce(A) - .35), tuple(np.maximum.reduce(A) + .35), .042); shade(k, lambda p: np.minimum(af(p), solid(p)), .85); dye(k, C, 3, .16); w2 = ss(.0, .5, fbm(k['p'], 2, 8)); k['c'] = k['c'] * (1 - .5 * w2[:, None]) + V(.68, .56, .47) * .5 * w2[:, None]; k['fz'] = 1 - .8 * w2; wt = lambda p, c=[('arm' + n, A[0]), ('fore' + n, A[1]), ('hand' + n, A[2]), ('', A[3])]: limb(p, c, .25); parts.append(('velvet', grime(k, .45), wt)); bones += [('arm' + n, 'chest', A[0]), ('fore' + n, 'arm' + n, A[1]), ('hand' + n, 'fore' + n, A[2])]
    P.add('yeong', bones, parts); return P
def seam26(m): m['uv'][:, 0] *= 10 / 26; o = seamuv(m); o['uv'][:, 0] *= 2.6; return o

# ============================================================ the visitor's hand. Points to -z (into the picture), thumb up-left.
def hand():
    P = Pack(); parts = []
    pf = lambda p: smin(ell(p, (0, .0, -.42), (.30, .15, .46)), ell(p, (.02, .02, -.10), (.23, .16, .3)), .1) + .012 * noise(p, 5, 4); tf = lambda p: cap(p, (-.17, .05, -.18), (-.40, .10, -.50), .105, .10)
    f = lambda p: smin(pf(p), tf(p), .07) + .012 * noise(p, 3, 7); m = mesh(f, (-.65, -.3, -1), (.45, .35, .35), .03); shade(m, f, .8, .3); dye(m, CREAM, 2, .08); m['fz'] = np.full(len(m['p']), .9); d = ss(-.55, -.85, m['p'][:, 2]) * .35; m['c'] = m['c'] * (1 - d[:, None]) + m['c'] * V(.6, .5, .4) * d[:, None]
    def W(p): th = ss(.03, -.10, tf(p) - pf(p)) * ss(-.12, -.26, p[:, 0]); fi = ss(-.28, -.52, p[:, 2]) * (1 - th); return dict(thumb=th, fing=fi, palm=1 - th - fi)
    e = [(.30, .02, -.2), (.33, .02, -.45), (.24, .02, -.76), (0, .02, -.92), (-.22, .02, -.78), (-.27, .02, -.55)]; parts += [('felt', m, W), ('thread', whip(f, [V(*q) * V(1.05, 1, 1.03) for q in e], .05, .075, .014, (.80, .22, .20), .1, .045), W)]
    cf = lambda p: cap(p, (.02, .02, .10), (.03, .02, .34), .24, .25) + .02 * np.sin(np.arctan2(p[:, 0], p[:, 1]) * 16); k = mesh(lambda p: np.maximum(cf(p), -np.hypot(p[:, 0] - .02, p[:, 1] - .02) + .10), (-.4, -.4, -.25), (.45, .45, .7), .032); dye(k, (.75, .30, .27), 3, .1); k['fz'] = np.full(len(k['p']), .7); shade(k, cf, .5, .2); parts.append(('felt', k, 'cuff'))
    z = np.linspace(.3, 7, 40); s = tube(np.stack([z * 0 + .03, z * 0 + .02, z], 1), .27 + .02 * np.sin(z * 9) + .02 * np.sin(z * 4.1), 24); s = normals(dict(p=s['p'], n=s['n'], i=s['i'])); dye(s, (.86, .80, .70), 5, .08); s['fz'] = np.full(len(s['p']), .6); parts.append(('jersey', s, 'arm'))
    parts.append(('tag', move(card([(-.30, -.13), (.30, -.13), (.30, .13), (-.30, .13)], .02), (.03, .262, .16), rx(-np.pi / 2 + .05)), 'cuff')); q = [(-.10, 0, 0), (.12, 0, .01)]; parts.append(('metal', paint(move(join([tube([V(-.13, .02, 0), V(.13, .02, 0)], .011, 6), tube([V(-.13, .02, 0), V(-.16, -.02, 0), V(-.12, -.05, 0), V(.13, -.03, 0)], .011, 6), move(sphere(.03, a=10, b=8), (.14, 0, 0))]), (.03, .285, .12), rx(-np.pi / 2)), (.85, .84, .80)), 'cuff'))
    bones = [('arm', None, (0, 0, .9)), ('cuff', 'arm', (0, 0, .3)), ('palm', 'cuff', (0, 0, .05)), ('fing', 'palm', (0, .0, -.36)), ('thumb', 'palm', (-.15, .05, -.16))]; P.add('hand', bones, parts); return P

if __name__ == '__main__':
    import multiprocessing as mp, os
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'models'); names = sys.argv[1:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'hand']
    def run(n): globals()[n]().save(os.path.join(out, n + '.bin'))
    ps = [mp.get_context('fork').Process(target=run, args=(n,)) for n in names]; [p.start() for p in ps]; [p.join() for p in ps]
