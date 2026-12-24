# four key pictures. art.py <name> <out> W H SPP threads
import sys, os; NAME, OUT_ = sys.argv[1:3]; W_, H_, SPP, TH = map(int, sys.argv[3:7]); sys.argv = ['live.py', 'none', 'th=2', OUT_]; sys.path.insert(0, '/home/user/etc/happyworld/tools'); os.chdir('/home/user/etc/happyworld')
from live import *
import stoop, felt; felt.wear(); import places
from clay import move, frame, norm
from places import quad, block, beam, C, S_, paint, ball, rod, turn, show, sheen, tube, obj, normals, img, write, quads, outward, papered, wallpaper, folded
g = np.random.default_rng(11)
def cl(n, c, tex='polar_fleece', *a): return C(n, tex, c, *(a or (.7, .35, .03)))
def glow(n, e, k): b = stoop.mat(n, e); q = b.node_tree.nodes['Principled BSDF']; q.inputs['Emission Color'].default_value = (*e, 1); q.inputs['Emission Strength'].default_value = k; return b
def up_(m, at):
    m = normals(dict(m, n=m['p'] * 0))
    if (m['n'] * (m['p'] - V(*at))).sum() < 0: m['n'] = -m['n']
    return m
def ry(q, a): c, s = np.cos(a), np.sin(a); return np.c_[q[:, 0] * c + q[:, 2] * s, q[:, 1], -q[:, 0] * s + q[:, 2] * c]
def slab(at, w, d, h, mt, e=.36, seed=0, wob=.05, yaw=0, name='slab'):   # cloth lying down
    m = sphere(1.0, a=96, b=48); p = m['p']; s = lambda v, k: np.sign(v) * np.abs(v) ** k; r = np.sqrt(p[:, 0] ** 2 + p[:, 2] ** 2) + 1e-9; k = np.maximum(np.abs(p[:, 0]), np.abs(p[:, 2])) / r; q = np.c_[p[:, 0] / k ** (1 - e), s(p[:, 1], .7), p[:, 2] / k ** (1 - e)]
    f = np.random.default_rng(seed).uniform(0, 6.3, 8); n = np.sin(q[:, 0] * 3.1 + f[0]) * np.cos(q[:, 2] * 2.6 + f[1]) + .5 * np.sin(q[:, 0] * 7 + q[:, 2] * 5 + f[2]) + .3 * np.sin(q[:, 2] * 11 + f[3]); q = q * V(w / 2, h / 2, d / 2); q[:, 1] += wob * n * .55; q[:, 0] += wob * .7 * np.sin(q[:, 2] * 4 + f[4]); q[:, 2] += wob * .7 * np.sin(q[:, 0] * 4 + f[5])
    obj(up_(dict(m, p=ry(q, yaw) + V(*at)), at), mt, name, cols=False)
def hang(at, w, h, d, mt, seed=0, fold=.07, narrow=.7, sway=0, e=.5, name='hang', nf=9):   # cloth hanging from its top edge (at)
    u, v = np.meshgrid(np.linspace(-1, 1, 90), np.linspace(-1, 1, 90)); f = np.random.default_rng(seed).uniform(0, 6.3, 6); b = min(1, .35 + e * .75); X = u * (1 - b + b * np.sqrt(1 - v * v / 2)) / (1 - b + b * .85); Q = v * (1 - b + b * np.sqrt(1 - u * u / 2)); t = (1 - Q) / 2
    for sg in (1, -1):
        z = sg * d / 2 * np.sqrt(np.maximum(0, (1 - u ** 6) * (1 - v ** 6))) + fold * (.25 + t) * (np.sin(X * nf * .5 + f[0] + .8 * np.sin(t * 3 + f[1])) + .5 * np.sin(X * nf + f[2])); x = X * (narrow + (1 - narrow) * np.minimum(1, t * 1.8)) * w / 2 + sway * t ** 1.5 + .04 * np.sin(t * 9 + f[3]) * t
        p = np.stack([x + at[0], at[1] - t * h + .03 * np.sin(X * 6 + f[4]) * t, z + at[2]], -1).reshape(-1, 3); m = normals(dict(p=p, n=p * 0, i=quads(90, 90)))
        if m['n'][:, 2].sum() * sg < 0: m['n'] = -m['n']; m['i'] = m['i'][:, ::-1]
        obj(m, mt, name, cols=False)
def tuft(p, r, mt, flat=.7):
    m = sphere(1.0, a=26, b=18); q = m['p']; f = g.uniform(0, 9, 9); n = sum(a * np.sin(q @ g.normal(0, w, 3) + f[i]) for i, (a, w) in enumerate(((.20, 2.2), (.16, 3.4), (.10, 6), (.07, 9), (.05, 14)))); obj(up_(dict(m, p=q * (1 + n)[:, None] * r * V(1.1, flat, 1) + V(*p)), p), mt, 'tuft', cols=False)
def land(f, x0, x1, z0, z1, nx, nz, mt, name='land'):   # ground from a height function
    u, v = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, nz) ** 1.8); x, z = x0 + (x1 - x0) * u, z1 + (z0 - z1) * v; p = np.stack([x, f(x, z), z], -1).reshape(-1, 3); obj(outward(normals(dict(p=p, n=p * 0, i=quads(nz, nx))), name, (0, 1, 0)), mt, name, cols=False)
def path(P, n=160): P = np.array(P, float); u = np.linspace(0, len(P) - 1, n); from scipy.interpolate import CubicSpline; return CubicSpline(np.arange(len(P)), P)(u)
def cam(eye, to, fov, f): day(eye, to, fov, (W_, H_), SPP, f=f); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'LIGHT']
def focus(p): c = sc.camera; c.data.dof.focus_object = None; q = mathutils.Vector(Y(V(*p)[None])[0]); bpy.context.view_layer.update(); c.data.dof.focus_distance = abs((c.matrix_world.inverted() @ q).z)
def lamp(at_, look, c, e, size, spot=0):
    l = bpy.data.lights.new('n', 'SPOT' if spot else 'AREA'); l.energy = e; l.color = c
    if spot: l.spot_size = spot; l.spot_blend = .7; l.shadow_soft_size = size
    else: l.size = size
    o = bpy.data.objects.new('n', l); col.objects.link(o); q = lambda v: mathutils.Vector(Y(V(*v)[None])[0]); o.location = q(at_); o.rotation_euler = (q(look) - q(at_)).to_track_quat('-Z', 'Y').to_euler()
def amb(k, c=(1, 1, 1)): b = sc.world.node_tree.nodes['Background']; b.inputs[1].default_value = k; b.inputs[0].default_value = (*c, 1)
red = cl('thread', (.46, .02, .025)); wool = cl('cotton', (.78, .75, .68)); black = cl('black', (.012, .010, .012)); brass = S_('brass', (.55, .36, .12), rough=.32, spec=.6) if True else 0
EXPO = .7

if NAME == 'deer':   # what was left on the road
    snow = cl('snow', (.80, .82, .88), 'polar_fleece', .9, .25, .01); T = path([(.55, 0, 2.2), (.2, 0, .4), (1.0, 0, -2.4), (.1, 0, -6.0), (1.6, 0, -11), (.2, 0, -17), (1.4, 0, -25)], 300)
    def h(x, z):
        b = .16 * np.sin(x * .5 + z * .22) + .10 * np.sin(x * 1.1 - z * .5 + 1) + .03 * np.sin(x * 4.1 + z * 3.3) + .10 * np.maximum(0, np.abs(x) - 5) ** 1.2 * .6 + np.maximum(0, -z - 16) * .05; cx = np.interp(-z, -T[:, 2], T[:, 0]); d = (x - cx) / .55; b = b - .20 * np.exp(-d ** 4) * (z < 2.0) + .06 * np.exp(-((np.abs(d) - 1.35) / .35) ** 2)
        for s in (-3.0, -1.5): b = b - .10 * np.exp(-((x - s + .02 * z) / .22) ** 4) * (z > .6 - .2 * np.sin(x))
        return b
    land(h, -26, 26, -46, 7, 420, 420, snow)
    knit, pom = cl('knit', (.40, .035, .035), 'wool_boucle', .5, .5, .04), cl('pom', (.80, .72, .58), 'wool_boucle', .5, .5, .03); ax = (.75, .60, .25); c0 = V(-.72, h(-.72, 1.55) + .30, 1.55); turn([(.50, -.05), (.53, .02), (.54, .16), (.50, .20), (.51, .24), (.47, .50), (.36, .74), (.18, .90), (.02, .95)], c0 - V(.35, .10, .1), knit, axis=ax, k=60); turn([(.44, .0), (.40, .3), (.0, .5)], c0 - V(.35, .10, .1), black, axis=ax, k=40); a = norm(V(*ax)); tuft(c0 - V(.35, .1, .1) + a * 1.06, .19, pom, 1)
    for i in range(6): t = np.linspace(0, 6.283, 90); q = frame(V(*ax)); rod(c0 - V(.35, .10, .1) + (np.c_[np.cos(t) * .545, np.sin(t) * .545, t * 0 + .02 + i * .03]) @ q.T, .018, knit, 6)
    b0 = V(1.35, h(1.35, 2.1) + .06, 2.1); turn([(0, 0), (.20, 0), (.23, .03), (.20, .07), (.15, .055), (0, .055)], b0, S_('button', (.03, .022, .02), rough=.25, spec=.6), axis=(.25, .9, .35)); [ball(b0 + V(x, .065, z), .026, black) for x, z in ((-.05, -.03), (.05, -.03), (-.05, .05), (.05, .05))]
    P = T[::1].copy(); P[:, 0] += .10 * np.sin(np.arange(len(P)) * .09); P[:, 1] = h(P[:, 0], P[:, 2]) + .035; rod(P[4:], .022, red, 6)
    for i in range(46): k = g.uniform(0, 1) ** 1.7; j = int(k * 230); r = g.uniform(.05, .13); x, z = T[j, 0] + g.normal(0, .3), T[j, 2]; tuft((x, h(x, z) + r * .5, z), r, wool)
    tr = cl('pine', (.030, .055, .060), 'wool_boucle', .6, .5, .05)
    for i in range(70):
        x, z = g.uniform(-20, 20), g.uniform(-40, -7)
        if abs(x - 1.2) < 3.6 + (-z) * .10: continue
        s = g.uniform(.7, 1.5); y = h(x, z)
        for k in range(6): r = (1.35 - k * .20) * s; turn([(r, y + (.5 + k * .62) * s), (r * .55, y + (.75 + k * .62) * s), (.05, y + (1.7 + k * .62) * s)], (x, 0, z), tr, k=18, name='tree')
    hx, hz = 1.6, -31; y = h(hx, hz) - .2; wood, roof = cl('house', (.055, .035, .040)), cl('roof', (.62, .65, .72)); block((hx - 3.0, y, hz - 2), (hx + 3.0, y + 5.2, hz + 2), wood, .05); [beam((hx + s * 3.7, y + 4.9, hz), (hx - s * .1, y + 8.0, hz), .35, 5.0, roof, up=(0, 0, 1)) for s in (-1, 1)]; quad([(hx - 3, y + 5.1, hz + 2), (hx + 3, y + 5.1, hz + 2), (hx, y + 7.8, hz + 2), (hx, y + 7.8, hz + 2.001)], wood); w = glow('win', (1, .52, .18), 9)
    for x, yy in ((-1.9, 1.0), (1.2, 1.0), (-1.9, 3.3), (0, 3.3), (1.9, 3.3), (0, 5.7)): quad([(hx + x - .42, y + yy, hz + 2.06), (hx + x + .42, y + yy, hz + 2.06), (hx + x + .42, y + yy + 1.15, hz + 2.06), (hx + x - .42, y + yy + 1.15, hz + 2.06)], w); block((hx + x - .03, y + yy, hz + 2.06), (hx + x + .03, y + yy + 1.15, hz + 2.12), wood, .005)
    block((hx + 1.5, y + 7, hz - .4), (hx + 2.2, y + 9.2, hz + .4), wood, .03); fl = cl('flake', (.9, .9, .95))
    m0 = sphere(1.0, a=8, b=6)
    for i in range(520): z = g.uniform(-30, 3.6); d = 6.6 - z; obj(move(m0, (g.uniform(-.75, .75) * d + .3, g.uniform(-.2, .62) * d + .4, z), s=g.uniform(.012, .026) * (1 + d * .05)), fl, 'fl', cols=False)
    sky = glow('sky', (.012, .018, .045), 1.0); quad([(-60, -5, -47), (60, -5, -47), (60, 60, -47), (-60, 60, -47)], sky)
    cam((.1, 2.35, 8.2), (.40, .72, -8), 42, 6.0); focus((-.3, .5, .9)); amb(.012, (.35, .50, 1)); lamp((-3.4, 1.7, 12), (.4, .1, -4), (1, .80, .50), 2600, .12, .8); lamp((-26, 9, -12), (0, 0, -8), (.42, .58, 1), 7000, 3); EXPO = .45

if NAME == 'coat':   # the cloakroom of an inn where empty people can be worn
    papered(wallpaper(), -9, 9, 1.2, 9, -.06); wd = cl('wd', (.10, .05, .035)); block((-9, -4, -.2), (9, 1.25, .02), cl('wains', (.05, .085, .080)), .02); block((-9, 1.2, -.1), (9, 1.45, .16), wd); block((-7.2, 6.0, -.05), (7.2, 6.65, .18), wd, .05)
    for x in np.arange(-8.4, 9, 1.4): block((x - .03, -4, .02), (x + .03, 1.2, .06), wd, .01)
    FK = [('JOSH', -5.6, (.62, .20, .045), (.33, .09, .03), (.45, .26, .05), (.80, .22, .05)), ('LUCY', -3.36, (.72, .28, .32), (.62, .42, .09), (.52, .42, .34), (.85, .35, .40)), ('BEN', -1.12, (.16, .19, .50), (.05, .09, .32), (.46, .33, .08), (.50, .30, .60)), ('MAX', 1.12, (.17, .20, .07), (.36, .34, .32), (.28, .035, .05), (.50, .30, .16)), ('SAM', 3.36, (.13, .38, .32), (.15, .06, .24), (.07, .12, .20), (.32, .45, .08))]
    for i, (n, x, skin, hair, coat, nose) in enumerate(FK):
        sk, hr, ct, ns = cl(n + 's', skin), cl(n + 'h', hair, 'wool_boucle', .5, .5, .04), cl(n + 'c', coat, 'wool_boucle' if i % 2 else 'jersey_melange', .5, .5, .05), cl(n + 'n', nose); y = 5.95; sw = g.uniform(-.12, .12); tl = g.uniform(-.10, .10)
        rod([(x, 6.35, .16), (x, 6.33, .52), (x, 6.18, .62), (x, 6.12, .52)], .055, brass); ball((x, 6.12, .50), .085, brass)
        hang((x + sw * .2, y - 1.02, .34), 1.75, 4.3, .20, ct, i, .10, .55, sw * 2, .55, 'coat')
        for s in (-1, 1): hang((x + s * .70 + sw * .3, y - 1.25, .46), .48, 2.7, .16, ct, 10 + i * 2 + s, .05, .8, s * .16 + sw, .5, 'arm', 5); hang((x + s * .88 + sw * 1.25, y - 3.72, .46), .40, .75, .12, sk, 30 + i * 2 + s, .03, .7, 0, .8, 'hand', 7)
        hang((x + sw * .1, y + .14, .52), 1.42, 1.62, .26, sk, 50 + i, .035, .52, sw * .6 + tl, .95, 'face', 6); fx, fz = x + sw * .35 + tl * .4, .70
        for s in (-1, 1): e = V(fx + s * .27, y - .74 - .05 * s * tl * 8, fz + .02); ball(e, .165, S_('eye', (.78, .74, .64), rough=.22, spec=.5), (1, 1.05, .35)); ball(e + V(.02 * s, -.09, .055), .062, black, (1, 1, .4)); hang((e[0], e[1] + .20, e[2] + .035), .40, .21, .09, sk, 70 + s, .01, .9, 0, .8, 'lid', 3)
        ball((fx + .01, y - .99, fz + .06), .15, ns, (1, 1.15, .6)); M = [(fx + u * .36, y - 1.24 - .07 * (u * u) + .02 * np.sin(u * 5 + i), fz + .02) for u in np.linspace(-1, 1, 20)]; rod(M, .024, black, 7)
        for k in range(64): a = g.uniform(-1, 1); q = V(fx + a * .56, y - .02 - .20 * a * a + g.uniform(-.06, .10), g.uniform(.42, .66)); L = g.uniform(.25, .62) * (1.5 if n == 'LUCY' else 1); t = np.linspace(0, 1, 9)[:, None]; rod(q + t * V(a * .26 + g.uniform(-.1, .1), -L, .14) + np.c_[.05 * np.sin(t[:, 0] * 8 + k), .10 * np.sin(t[:, 0] * 3.1), .03 * np.cos(t[:, 0] * 9 + k)], .042, hr, 6)
        im, d = img(420, 200, (222, 208, 180)); write(d, (210, 62), n, size=100, fill=(50, 40, 36), mid=True); show(im, 'tag' + n, x - .46, 6.82, x + .46, 7.26, .12, g.uniform(-.05, .05))
    x = 5.6; rod([(x, 6.35, .16), (x, 6.33, .52), (x, 6.18, .62), (x, 6.12, .52)], .055, brass); ball((x, 6.12, .50), .085, brass); im, d = img(420, 200, (222, 208, 180)); write(d, (210, 62), 'YOU', size=112, fill=(150, 34, 30), mid=True); show(im, 'tagY', x - .46, 6.82, x + .46, 7.26, .12, .03)
    P = path([(3.55, 1.45, .60), (3.9, .9, .7), (4.6, 1.3, .8), (5.4, .5, .9), (6.4, .75, 1.0), (7.5, .2, 1.2)]); rod(P, .018, red, 6)
    cam((.9, 4.0, 16.4), (.02, 4.05, 0), 40, 5.6); amb(.02, (.4, .5, 1)); lamp((6.6, 8.8, 5.0), (.0, 3.6, 0), (1, .66, .34), 620, .35); lamp((-9, 5, 7), (-3, 4, 0), (.35, .50, 1), 190, 2.5); EXPO = .75

if NAME == 'stage':   # behind the wall of the dining room
    ply, tim, dk = cl('ply', (.34, .22, .12), 'jersey_melange', .5, .5, .04), cl('tim', (.26, .15, .075)), cl('floor', (.055, .035, .035), 'wool_boucle', .6, .5, .05); quad([(-14, -2.6, 9), (14, -2.6, 9), (14, -2.6, -14), (-14, -2.6, -14)], dk)
    for a, b in ((-9.5, -2.55), (2.45, 9.5)): block((a, -2.6, -.12), (b, 7.6, .0), ply, .01); [block((x - .13, -2.6, .0), (x + .13, 7.6, .20), tim, .02) for x in np.linspace(a + .14, b - .14, 4)]; [block((a, y - .12, .02), (b, y + .12, .18), tim, .02) for y in (-2.3, 2.4, 7.4)]
    block((-2.55, 4.6, -.12), (2.45, 7.6, 0), ply, .01); block((-2.65, 4.5, .0), (2.55, 4.75, .2), tim, .02)
    for x in (-7.2, 6.6): beam((x, 5.2, .2), (x + .4, -2.5, 4.0), .20, .20, tim); beam((x, -2.45, .2), (x + .4, -2.45, 4.0), .20, .20, tim); [tuft((x + .35 + dx, -2.2 + dy, 3.7 + dz), .52, cl('bag', (.30, .25, .18), 'jersey_melange'), .62) for dx, dy, dz in ((-.4, 0, 0), (.35, .02, .15), (0, .5, .05))]
    for i in range(5): x = -8.6 + i * .32; rod(path([(x, 9, .5), (x + .02, 4, .5), (x + .05 * i, 1.6, .55 + .05 * i)], 40), .035, cl('rope', (.42, .32, .18)), 7)
    # the lovely room
    wp = wallpaper(); papered(wp, -7, 7, -2.6, 8, -9.4); block((-7, -2.6, -9.4), (7, .6, -9.28), cl('wn', (.10, .19, .17)), .02); quad([(-7, -2.58, -.2), (7, -2.58, -.2), (7, -2.58, -9.4), (-7, -2.58, -9.4)], cl('rug', (.40, .10, .09), 'wool_boucle'))
    w = glow('nightw', (.05, .09, .24), .55); quad([(-1.0, 2.0, -9.2), (1.3, 2.0, -9.2), (1.3, 5.4, -9.2), (-1.0, 5.4, -9.2)], w); [block((x0, y0, -9.2), (x1, y1, -9.05), cl('fr', (.70, .62, .48)), .02) for x0, y0, x1, y1 in ((-1.15, 1.85, -.95, 5.55), (1.25, 1.85, 1.45, 5.55), (-1.15, 1.8, 1.45, 2.0), (-1.15, 5.4, 1.45, 5.6), (.08, 2, .20, 5.4), (-1, 3.6, 1.3, 3.72))]
    cloth = cl('cloth', (.74, .68, .56), 'jersey_melange'); slab((.15, -.02, -5.0), 6.4, 3.0, .16, cloth, .18, 3, .015); [hang((x, -.02, -3.5), 1.7, 1.2, .08, cloth, 5 + i, .06, .95, 0, .3, 'skirt') for i, x in enumerate((-2.2, -.6, 1.0, 2.6))]
    fl = glow('flame', (1, .62, .20), 30); cw = cl('wax', (.80, .70, .50)); 
    for x in (-1.0, .15, 1.3): turn([(.22, .06), (.24, .12), (.08, .16), (.06, .5), (.12, .56), (0, .56)], (x, 0, -5.0), brass); turn([(.06, .5), (.06, 1.05), (0, 1.07)], (x, 0, -5.0), cw); ball((x, 1.20, -5.0), .055, fl, (.8, 1.9, .8)); lamp((x, 1.45, -5.0), (x, -1, -5.0), (1, .62, .28), 26, .15)
    pl = cl('plate', (.72, .68, .62)); 
    for x, z in ((-1.7, -4.2), (.15, -4.1), (2.0, -4.2), (-1.7, -5.8), (2.0, -5.8)): turn([(0, .08), (.34, .08), (.42, .13), (.0, .09)], (x, 0, z), pl)
    ch = cl('chair', (.13, .055, .03))
    for x, z, s in ((-2.0, -2.9, 1), (2.2, -2.9, 1), (-2.1, -7.1, -1), (.15, -7.1, -1), (2.4, -7.1, -1)): [block((x - .52 + dx, -2.6, z - .07), (x - .38 + dx, 1.7 if s < 0 else 1.5, z + .07), ch, .02) for dx in (0, .9)]; [block((x - .5, y, z - .05), (x + .5, y + .16, z + .05), ch, .02) for y in (-.6, .35, 1.25)]
    fk = cl('paper', (.86, .86, .88)); m0 = sphere(1.0, a=7, b=5)
    for i in range(170): obj(move(m0, (g.uniform(-3, 3.4), g.uniform(-2.5, 6), g.uniform(-9, -7.4)), s=(.05, .012, .05)), fk, 'fk', cols=False)
    # what is pinned to the back of the wall
    im, d = img(900, 1160, (226, 214, 188)); [write(d, (90, 110 + i * 150), t, 'jua', 104, c) for i, (t, c) in enumerate((('SIT DOWN.', (44, 38, 36)), ('SMILE.', (44, 38, 36)), ('CALL HER', (44, 38, 36)), ('MOTHER.', (44, 38, 36)), ('DO NOT', (160, 34, 30)), ('EXPLAIN.', (160, 34, 30))))]; show(im, 'cue', 3.15, .75, 5.65, 3.97, .27, -.05); ball((4.40, 3.80, .32), .09, S_('pin', (.5, .03, .03), rough=.3, spec=.5))
    kn = S_('steel', (.55, .56, .58), rough=.22, spec=.8); K = V(-.9, -2.50, 3.1); quad([K + V(0, 0, 0), K + V(1.5, 0, -.35), K + V(1.75, .0, -.28), K + V(.06, .0, .30)], kn); beam(K + V(.05, .02, .14), K + V(-.75, .02, .33), .24, .12, cl('hilt', (.06, .03, .025))); P = path([K + V(1.6, .02, -.3), K + V(2.3, .03, .1), K + V(1.9, .03, .5), K + V(2.8, .03, .8), K + V(4.4, .03, .3)]); rod(P, .022, red, 6); [tuft(K + V(x, .06, z), r, wool) for x, z, r in ((1.95, -.1, .11), (2.3, .35, .08), (1.4, .35, .06), (2.9, .5, .07))]
    cam((-.7, 4.0, 15.2), (.75, .30, 0), 38, 7.0); focus((0, 0, 1.2)); amb(.02, (.4, .55, 1)); lamp((0, 7.0, -4.6), (0, -1, -5), (1, .74, .44), 520, 1.6); lamp((-8, 9, 9), (-1, -1, 1), (.32, .48, 1), 620, 1.5); lamp((7.5, 7.5, 6.0), (3.4, 1.0, .2), (1, .70, .40), 150, .4); EXPO = .8

if NAME == 'doll':   # the attic, and the house inside the house
    pk = cl('plank', (.13, .075, .05), 'jersey_melange', .5, .5, .06); [block((x, -.2, -12), (x + 1.16, 0, 9), pk, .02) for x in np.arange(-12, 12, 1.2)]; bk = cl('attic', (.055, .045, .055)); quad([(-14, 0, -8), (14, 0, -8), (14, 12, -8), (-14, 12, -8)], bk); [beam((s * 11, -.5, -7.4 + k * 3.2), (0, 10.4, -7.4 + k * 3.2), .4, .4, pk) for s in (-1, 1) for k in range(2)]
    wv = glow('sky', (.16, .24, .50), 1.0); t = np.linspace(0, 6.283, 40); turn([(0, 0), (1.35, 0), (1.35, .02)], (-5.2, 6.0, -7.8), wv, axis=(0, 0, 1)); rod([(-5.2 + 1.4 * np.cos(a), 6.0 + 1.4 * np.sin(a), -7.7) for a in t], .14, pk, 8); block((-5.26, 4.6, -7.75), (-5.14, 7.4, -7.6), pk, .01); block((-6.6, 5.94, -7.75), (-3.8, 6.06, -7.6), pk, .01)
    fr, rf = cl('front', (.34, .075, .065)), cl('roof', (.055, .10, .11)); X0, X1, Z0, Z1 = -2.6, 2.6, -3.4, -1.3; RM = [((.62, .36, .10), 0), ((.12, .32, .28), 1), ((.52, .18, .20), 2), ((.18, .20, .42), 3)]
    block((X0 - .1, 0, Z0), (X1 + .1, .16, Z1 + .1), fr, .02); block((X0, 0, Z0), (X1, 3.9, Z0 + .08), fr, .01); [block((x - .07, 0, Z0), (x + .07, 3.9, Z1), fr, .02) for x in (X0, 0, X1)]; [block((X0, y - .07, Z0), (X1, y + .07, Z1), fr, .02) for y in (2.0, 3.9)]
    [beam((s * 3.1, 3.75, (Z0 + Z1) / 2), (-s * .08, 6.0, (Z0 + Z1) / 2), .16, Z1 - Z0 + .4, rf, up=(0, 0, 1)) for s in (-1, 1)]; quad([(X0, 3.95, Z0 + .1), (X1, 3.95, Z0 + .1), (0, 5.85, Z0 + .1), (0, 5.85, Z0 + .101)], fr); block((1.0, 4.8, -2.7), (1.5, 6.4, -2.2), fr, .02)
    for i, (c, _) in enumerate(RM):
        x0, y0 = (X0 if i % 2 == 0 else 0) + .08, .16 + (i // 2) * 1.91; mt = cl(f'rm{i}', c, 'jersey_melange'); quad([(x0, y0, Z0 + .10), (x0 + 2.45, y0, Z0 + .10), (x0 + 2.45, y0 + 1.72, Z0 + .10), (x0, y0 + 1.72, Z0 + .10)], mt); lamp((x0 + 1.2, y0 + 1.6, -2.2), (x0 + 1.2, y0, -2.5), (1, .64, .30), 95 if i != 3 else 30, .3)
    wd = cl('toy', (.30, .16, .07)); block((-2.0, .16, -2.9), (-.7, .75, -2.2), wd, .03); [block((x, .16, -2.1), (x + .3, .6, -1.8), wd, .03) for x in (-1.9, -1.1)]; block((.5, .16, -3.1), (2.2, .55, -2.4), cl('bed', (.60, .50, .38)), .06); block((-2.2, 2.07, -3.1), (-.6, 2.5, -2.4), cl('bed2', (.45, .12, .13)), .06); block((1.6, 2.07, -3.1), (2.3, 3.4, -2.5), wd, .03)
    def doll(at, skin, hair, coat, lie=0, s=.34):
        a = V(*at); sk, hr, ct = cl(f'd{skin}', skin), cl(f'e{hair}', hair, 'wool_boucle'), cl(f'f{coat}', coat); U = norm(V(0, .62, -.78)) if lie else V(0, 1, 0); F = norm(V(0, .78, .62)) if lie else V(0, 0, 1); R = V(1, 0, 0); tuftless = a + U * s * .8; obj(move(sphere(1, a=30, b=20), tuftless, s=tuple(np.abs(U) * s * .95 + np.abs(F) * s * .5 + np.abs(R) * s * .62)), ct, 'body', cols=False); hd = a + U * s * 2.25 + F * (s * .1); ball(hd, s * .78, sk); ball(hd + F * s * .78, s * .17, cl('dn', (.62, .20, .10)))
        for q in (-1, 1): e = hd + R * q * s * .30 + F * s * .68 + U * s * .22; (rod([e - R * .05 * s * 3, e - U * .03 * s, e + R * .05 * s * 3], s * .035, black, 6) if lie else ball(e, s * .09, black))
        for k in range(26): b = g.uniform(-1.5, 1.5); q = hd + R * np.sin(b) * s * .62 + U * np.cos(b) * s * .62 + F * g.uniform(-.3, .35) * s; tuft(q, s * .22, hr, 1)
    D = [((.62, .20, .045), (.33, .09, .03), (.45, .26, .05)), ((.72, .28, .32), (.62, .42, .09), (.52, .42, .34)), ((.16, .19, .50), (.05, .09, .32), (.46, .33, .08)), ((.17, .20, .07), (.36, .34, .32), (.28, .035, .05)), ((.13, .38, .32), (.15, .06, .24), (.07, .12, .20))]
    for i, d_ in enumerate(D): x = -2.3 + i * 1.12; doll((x, .25, 2.35), *d_, lie=1, s=.36)
    slab((.0, .46, 2.62), 5.9, 1.25, .10, cl('hanky', (.74, .70, .62), 'jersey_melange'), .2, 4, .05); doll((1.25, 2.07, -1.9), (.75, .42, .06), (.06, .40, .50), (.10, .16, .34), 0, .30)
    im, d = img(620, 420, (226, 214, 188)); [write(d, (310, 60 + i * 110), t, 'jua', 66, (60, 48, 44), 0, True) for i, t in enumerate(('AGAIN.', 'UNTIL EVERYONE', 'LIVES'))]; write; quad([(3.25, .02, 2.9), (4.95, .02, 2.55), (4.75, .02, 1.42), (3.05, .02, 1.77)], places.picture(im, 'note') if hasattr(places, 'picture') else stoop.picture(im, 'note'))
    K = V(3.4, .06, 3.5); t = np.linspace(0, 6.283, 30); rod([K + V(.2 * np.cos(a), 0, .2 * np.sin(a)) for a in t], .045, brass); rod([K + V(.2, 0, 0), K + V(1.0, 0, -.12)], .045, brass); [rod([K + V(x, 0, -.10), K + V(x + .02, 0, .10)], .04, brass) for x in (.78, .95)]
    cam((1.1, 6.0, 12.6), (.25, 2.35, -.6), 39, 4.0); focus((0, .4, 1.8)); amb(.02, (.4, .5, 1)); lamp((-6.5, 9, 2.5), (0, 0, 0), (.42, .56, 1), 700, 1.2); lamp((6.5, 7, 7.5), (0, .5, 1), (1, .66, .38), 420, .5); EXPO = .8

r = sc.render; r.resolution_percentage = 100; r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 94; r.threads_mode = 'FIXED'; r.threads = TH; sc.view_settings.exposure = EXPO; r.filepath = OUT_; bpy.ops.render.render(write_still=True)
