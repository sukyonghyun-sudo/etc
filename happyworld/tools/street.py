"""The friends on the steps: nappy fleece, twisted yarn, real clothes, daylight.
python tools/street.py <who|group> <out.png> [key=value ...]     HD=folder with Poly Haven files (tools/fetch_ph.py)"""
from cyc import *
from cast import surf, buttons, lapels
HD = os.environ.get('HD', '/tmp/claude-0/s/767805560935/scratchpad/hd'); og = lambda n, d: float(O.get(n, d))
# ------------------------------------------------ cloth from scans
def cloth(name, key, tint=None, scale=.5, bump=.4, dist=.02, con=1.0, sheen=.12, rough=.9, bands=None, attr=None, rot=0, spec=.2, dirt=.0, sss=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = spec; b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Sheen Roughness'].default_value = .45
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.05, .03, .02); b.inputs['Subsurface Scale'].default_value = 1
    a = N.new('ShaderNodeAttribute'); a.attribute_name = 'rest'; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3; mp.inputs['Rotation'].default_value = (0, rot, 0) if np.isscalar(rot) else rot; L.new(a.outputs['Vector'], mp.inputs['Vector'])
    def im(k, nc): t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{HD}/t/{key}_{k}.jpg', check_existing=True); t.projection = 'BOX'; t.projection_blend = .3; t.image.colorspace_settings.name = 'Non-Color' if nc else 'sRGB'; L.new(mp.outputs['Vector'], t.inputs['Vector']); return t
    d = im('diff', 0); c = d.outputs['Color']
    if tint is not None or bands or attr:   # keep only the weave of the scan; the dye is ours
        i = d.image; px = np.empty(i.size[0] * i.size[1] * 4, 'f4'); i.pixels.foreach_get(px); mean = float(((px.reshape(-1, 4)[::7, :3] ** 2.2) @ [.21, .72, .07]).mean()); g = N.new('ShaderNodeRGBToBW'); L.new(c, g.inputs[0]); q = N.new('ShaderNodeMath'); q.operation = 'DIVIDE'; q.inputs[1].default_value = mean; L.new(g.outputs[0], q.inputs[0]); p = N.new('ShaderNodeMath'); p.operation = 'POWER'; p.inputs[1].default_value = con; L.new(q.outputs[0], p.inputs[0]); x = N.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; L.new(p.outputs[0], x.inputs['Scale']); x.inputs[0].default_value = tint or (1, 1, 1)
        if attr: a2 = N.new('ShaderNodeAttribute'); a2.attribute_name = attr; L.new(a2.outputs['Color'], x.inputs[0])
        if bands:
            a2 = N.new('ShaderNodeAttribute'); a2.attribute_name = 'st'; f = N.new('ShaderNodeMath'); f.operation = 'FRACT'; L.new(a2.outputs['Fac'], f.inputs[0]); r = N.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; e = r.color_ramp.elements
            while len(e) < len(bands): e.new(.5)
            for j, (u, k) in enumerate(bands): e[j].position = u; e[j].color = (*k, 1)
            L.new(f.outputs[0], r.inputs[0]); L.new(r.outputs[0], x.inputs[0])
        c = x.outputs[0]
    if dirt: n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.7; n.inputs['Detail'].default_value = 6; L.new(a.outputs['Vector'], n.inputs['Vector']); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = .35; r.inputs[2].default_value = .7; r.inputs[3].default_value = 1 - dirt; r.inputs[4].default_value = 1.0; L.new(n.outputs[0], r.inputs[0]); x = N.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; L.new(c, x.inputs[0]); L.new(r.outputs[0], x.inputs['Scale']); c = x.outputs[0]
    L.new(c, b.inputs['Base Color']); h = im('disp', 1); u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = dist; L.new(h.outputs['Color'], u.inputs['Height']); L.new(u.outputs[0], b.inputs['Normal']); return m
def nap(m, dens, L, r, mt, seed=1, keep=None, clump=.017, amt=.11, up=.60):
    """Boiled-wool fleece: the pile has felted into little tufts, pale at the tips and dark in the valleys."""
    g = np.random.default_rng(seed); p, i = m['p'], m['i']; a, b, c = (p[i[:, k]] for k in range(3)); ar = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2; q_ = og('q', .36); r = r * q_ ** -.32; n = int(dens * q_ * ar.sum())
    if keep is not None: ar = ar * keep[i].mean(1)
    k = g.choice(len(i), n, p=ar / ar.sum()); u, v = g.random((2, n)); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]; w = np.stack([1 - u - v, u, v], 1)[..., None]; q = (p[i[k]] * w).sum(1); N = norm((m['n'][i[k]] * w).sum(1)); C = (m['c'][i[k]] * w).sum(1); s = 1 / clump
    fl = np.stack([noise(q, s, 11 + seed), noise(q, s, 12 + seed), noise(q, s, 13 + seed)], 1) + .5 * np.stack([noise(q, s * 2.1, 21), noise(q, s * 2.1, 22), noise(q, s * 2.1, 23)], 1); h = noise(q, s * .8, 31 + seed) * .7 + noise(q, s * .33, 32) * .5; T = fl - N * (fl * N).sum(1, keepdims=True); d = norm(N * up + T * .7 + g.normal(0, .42, (n, 3))); e = norm(g.normal(0, 1, (n, 3))) * .8 + T * 1.0; l = (L * g.uniform(.45, 1.2, n) * (1 + .6 * h))[:, None]; t = np.linspace(0, 1, 4)
    P = np.stack([q - N * .003 + d * l * s_ + e * l * s_ * s_ * .75 for s_ in t], 1); C = C * (1 + amt * h + g.normal(0, .06, n))[:, None]; C = C * (1 - .10 * np.clip(h, 0, 1)[:, None]) + .10 * np.clip(h, 0, 1)[:, None] * C.max(1, keepdims=True); return curves(P, r * g.uniform(.7, 1.3, n), mt, C, tip=.45)
def yarn(G, R_, n, mt, r=.0016, turns=9, fuzzy=.012, plies=3, seed=1, tip=1.0, col=None, cv=.18, fray=.0):
    """Twisted yarn: plies wound round every guide, each ply a bundle of fibres, plus a halo of loose ones."""
    yq = og('yq', 1); n = max(6, int(n * yq)); r = r * yq ** -.5; g = np.random.default_rng(seed); m, k = G.shape[:2]; T = norm(np.gradient(G, axis=1)); a = norm(np.cross(T, V(.31, .22, .92))); b = np.cross(T, a); t = np.linspace(0, 1, k)[None, None, :]; pl = np.arange(n) % plies; ph = pl * 2 * np.pi / plies + g.uniform(0, 6.28, (m, 1)); ph = ph[..., None] + t * turns * 6.283 * g.uniform(.8, 1.2, (m, 1, 1)); w = np.ones((1, 1, k)) * (1 - (1 - tip) * t) * (1 + fray * t ** 3)
    x = R_ * .56 * np.cos(ph) + g.normal(0, R_ * .24, (m, n, 1)); y = R_ * .56 * np.sin(ph) + g.normal(0, R_ * .24, (m, n, 1)); P = G[:, None] + a[:, None] * (x * w)[..., None] + b[:, None] * (y * w)[..., None]; P = P.reshape(m * n, k, 3); C = None
    if col is not None: C = np.repeat(np.broadcast_to(V(*col), (m, 3)) * g.uniform(1 - cv, 1 + cv, (m, 1)), n, 0) * g.uniform(.82, 1.18, (m * n, 1))
    curves(P, r, mt, C, tip=.8)
    if fuzzy: q = g.integers(0, m * k, int(m * 26 * yq)); j, i = q // k, q % k; s0 = G[j, i]; d = norm(g.normal(0, 1, (len(q), 3)) + T[j, i] * .5); l = fuzzy * g.uniform(.6, 1.8, (len(q), 1)) + R_ * .7; e = g.normal(0, .6, (len(q), 3)); curves(np.stack([s0 + d * l * u + e * l * u * u * .6 for u in np.linspace(0, 1, 4)], 1), r * .6, mt, None if col is None else np.broadcast_to(V(*col), (m, 3))[j] * 1.1, tip=.4)
# ------------------------------------------------ heads
class Puppet:
    def __init__(s, C, skin, w=.78, h=.95, d=.70, jowl=1.06, my=-.32, mw=.60, rise=.055, D=.40, ex=.29, ey=.20, er=.178, ery=.95, slant=-.05, ny=-.03, nose=(.20, 1.0, .92), nc=None, pupil=.40, lids=.55, lidc=None, ears=(.80, .02, .20), roll=0, yaw=0, nod=0, blush=.18, tongue=(.62, .17, .20), lining=(.34, .016, .028), neck=.30, cheek=.035, lash=0, lump=.010, freck=0, look=(0, 0), open_=1.0, lens_=None):
        s.H = H = Mup((0, 0, 0), w=w, h=h, d=d, jowl=jowl, my=my, mw=mw, rise=rise, D=D, eye=(ex, ey, er), nose=nose, ny=ny, cheek=cheek, lump=lump, lip=.055, zb=-.18); s.skin = V(*skin); s.C = V(*C); s.R = ry(og('yaw', yaw)) @ rx(og('nod', nod)) @ rz(og('roll', roll)); s.k = 1; nc = nc or skin; look = (og('lx', look[0]), og('ly', look[1])); open_ = og('open', open_)
        s.fl = cloth('fleece', 'polar_fleece', attr='col', scale=.55, bump=.35, dist=.02, con=1.1, sheen=.08, sss=.12); s.fib = mat('fib', attr='col', rough=.9, spec=.08); s.w, s.er = w, er
        m = mesh(H.f, (-1.15, -1.25, -1), (1.15, 1.3, 1.1), .024, 2); p = m['p']; ins = H.inside(p); J = H.jaw(p); base = s.skin * (1 + .06 * fbm(p, 1.3, 3))[:, None]; ck = sum(np.exp(-(((p[:, 0] - x * mw * 1.05) / .22) ** 2 + ((p[:, 1] - my - .16) / .18) ** 2)) for x in (-1, 1)) * (p[:, 2] > 0) * blush; base = base * (1 - ck[:, None]) + s.skin * V(1.15, .72, .72) * ck[:, None]
        # little creases where the glove folds, and the grime of years around the lips
        g = H.gape(p); base = base * (1 - .22 * np.exp(-(np.abs(g) / .05) ** 2) * (1 - ins))[:, None]; m['c'] = base; ang = (1 - open_) * np.arctan2(D * 1.02, H.zf - H.zb); piv = V(0, my + .02, H.zb); Q = rx(-ang); shut = lambda q, w_: q + ((q - piv) @ Q.T + piv - q) * w_[:, None]; keep = 1.0 - ins; pos = shut(p, J)
        E = []
        for sd, nm in ((-1, 'L'), (1, 'R')):   # eyes: half ping-pong balls let into the fleece
            c, r = H.E[nm]; q = np.linspace(0, 6.283, 25)[:-1]; W = np.concatenate([np.stack([c[0] + np.cos(q) * r * k, c[1] + np.sin(q) * r * k, q * 0 + 1.6], 1) for k in (.35, .7, 1.0)])
            for _ in range(90): W[:, 2] -= np.maximum(H.shell(W) * .7, 0)
            m_ = W.mean(0); N = np.linalg.svd(W - m_)[2][2]; N = N * np.sign(N[2]); N = norm(N + V(0, 0, .25)); c = m_ + N * (np.max((W - m_) @ N) - .055); X = norm(np.cross(V(0, 1, 0), N)); F = np.stack([X, np.cross(N, X), N], 1) @ rz(sd * slant); E.append((sd, c, F, r, r * .62)); l = (p - c) @ F; keep = keep * (np.hypot(l[:, 0] / r, l[:, 1] / r / ery) > .93)
        s.E = E; keep = keep * (np.linalg.norm(p - H.noseat, axis=1) > nose[0] * .6); k = ins < .5; tri = k[m['i']].sum(1) >= 2; a = normals(dict(p=pos, n=m['n'], i=m['i'][tri])); a['c'] = m['c']; s.add(a, s.fl, rest=p, nap=(300000, .0125, .00085), keep=keep * (1 - .75 * ss(.05, .0, g)))
        b = normals(dict(p=pos, n=m['n'], i=m['i'][~tri])); b['c'] = np.ones_like(p) * V(*lining) * (.25 + .75 * ss(H.zb, H.zf * .7, p[:, 2]))[:, None]; felt = cloth('mouth', 'polar_fleece', attr='col', scale=.9, bump=.2, con=.7, sheen=.1); s.add(b, felt)
        ym = my + .02; fl = lambda x, z: ym + (H.lens(x / (.62 + .38 * np.clip((z - H.zb) / (H.zf - H.zb), 0, 1)))[1] - ym) * np.clip((z - H.zb) / (H.zf - H.zb), 0, 1.2) ** .85
        tw = mw * .42; tg = lambda q: smax(ell(np.stack([q[:, 0], q[:, 2] * 0, q[:, 2]], 1), (0, 0, H.zf * .26), (tw, 1, H.zf * .50)), np.abs(q[:, 1] - (fl(q[:, 0] * .4, q[:, 2]) + .045 + .02 * ss(0, tw, np.abs(q[:, 0])) - .022 * np.exp(-(q[:, 0] / .014) ** 2) + .02 * ss(H.zf * .5, H.zf * .1, q[:, 2]))) - .030, .035); t = mesh(tg, (-.5, -1.1, H.zb), (.5, .2, H.zf + .1), .020, 2); r0 = t['p'].copy(); t['p'] = shut(t['p'], np.ones(len(t['p']))); t['c'] = np.ones_like(t['p']) * V(*tongue); s.add(t, felt, rest=r0, nap=(60000, .008, .0009))
        if og('bad', 0):
            tm = mat('tooth', attr='col', rough=.18, spec=.5, sss=.25, coat=.4); rm = mat('realskin', attr='col', rough=.42, spec=.4, sss=.25)
            for _, q, _b in H.teeth(n=int(mw * 17), c=(.74, .66, .46), size=.080): s.add(q, tm)
            for _, q, _b in H.fingers((.60, .29, .20)): s.add(q, rm)
        r, sx, sy = nose; nf = lambda q: ell(q, H.noseat + V(0, 0, r * .50), (r * sx, r * sy, r * .88)) + .006 * noise(q, 5, 3); n = mesh(nf, tuple(H.noseat - .5), tuple(H.noseat + .6), .022, 2); n['c'] = np.ones_like(n['p']) * V(*nc); s.add(n, s.fl, nap=(300000, .0115, .00085))
        white = mat('eye', (.80, .79, .76), rough=.30, spec=.45, sss=.15, coat=.25); black = mat('pupil', (.004, .004, .005), rough=.35, spec=.3)
        for sd, c, F, r, dep in E:
            e = move(sphere(1.0, a=56, b=24, z0=0), s=(r, r * ery, dep)); s.add(move(e, c, F), white); pr = r * pupil * og('pu', 1); ox, oy = np.clip(-sd * .16 + look[0], -.5, .5) * r, np.clip(-.05 + look[1], -.45, .45) * r; pu = sphere(1.0, a=48, b=8, z0=0); q2 = pu['p'][:, :2] * pr + V(ox, oy); pu['p'] = np.c_[q2, dep * np.sqrt(np.clip(1 - (q2[:, 0] / r) ** 2 - (q2[:, 1] / r / ery) ** 2, 0, 1)) + .003 + .004 * pu['p'][:, 2]]; og('lid', 0) < -1 or s.add(move(normals(pu), c, F), black)
            cut = (lids if np.isscalar(lids) else lids[0 if sd < 0 else 1]) if 'lid' not in O else og('lid', 0); l = sphere(1.0, a=72, b=34, z0=-.1); q = l['p'].copy(); th = .10
            lf = lambda q: smax(smax(ell(q, (0, 0, 0), (r * 1.13, r * ery * 1.13, dep * 1.13)), -ell(q, (0, 0, 0), (r * 1.01, r * ery * 1.01, dep * 1.02)), .008), -(q[:, 1] - (cut * r * ery - .14 * q[:, 0] * sd)), .012); l = mesh(lf, (-r * 1.3, -r * 1.3, -.06), (r * 1.3, r * 1.3, dep * 1.35), .013, 1); l['c'] = np.ones_like(l['p']) * (V(*lidc) if lidc else s.skin * .92); s.add(move(l, c, F), s.fl, nap=(280000, .009, .0008))
            if lash: a = np.linspace(.35, 1.25, lash); Bq = np.stack([sd * np.cos(a) * r * 1.02, np.sin(a) * r * ery * 1.02 * .9, a * 0 + .05], 1); d = norm(np.stack([sd * np.cos(a) * 1.1, np.sin(a) * .7, a * 0 + .5], 1)); q = np.linspace(0, 1, 7); La = np.stack([Bq + d * .085 * u + V(0, .035, .0) * u * u for u in q], 1); La = (La.reshape(-1, 3) @ F.T + c).reshape(La.shape); curves(s.put(La), .0065, black, tip=.15, name='lash')
            x, y, er_ = ears; ef = lambda q: smax(ell(q, (sd * (x + .07), y, -.08), (er_ * .82, er_ * 1.05, er_ * .55)), -ell(q, (sd * (x + .10), y, .06), (er_ * .45, er_ * .62, er_ * .32)), .05); m2 = mesh(ef, (min(sd * (x - .3), sd * (x + .45)), y - .4, -.45), (max(sd * (x - .3), sd * (x + .45)), y + .4, .3), .024, 2); m2['c'] = np.ones_like(m2['p']) * s.skin * (1 - .25 * np.exp(-(np.linalg.norm(m2['p'] - V(sd * (x + .10), y, .06), axis=1) / .12) ** 2))[:, None]; s.add(m2, s.fl, nap=(280000, .0125, .00085))
        if freck: g_ = np.random.default_rng(3); fm = mat('freck', (.42, .13, .03), rough=.9); [s.add(move(sphere(1.0, a=14, b=6), o, frame(norm(grad(H.shell, o[None]))[0]), s=(.017, .017, .010)), fm) for x in (-1, 1) for o in onto(H.shell, V(x * .40, my + .36, .8) + g_.normal(0, 1, (freck, 3)) * V(.075, .045, 0), 12) + V(0, 0, .012)]
        # the neck is the sleeve the arm goes up
        if neck: nk = mesh(lambda q: cap(q, (s.C[0], s.C[1] - h * .55, s.C[2] - .10), (0, 2.45, .02), neck, neck * .92) + .012 * noise(q, 4, 5), (-.6, 2.2, -.6), (.6, s.C[1] - .2, .6), .035, 2); nk['c'] = np.ones_like(nk['p']) * s.skin * .92; obj(nk, s.fl, 'neck'); nap(nk, 280000, .0125, .00085, s.fib, 8).name = 'neckfuzz'
        log('head')
    def put(s, G): return G @ s.R.T + s.C
    def add(s, m, mt, rest=None, nap=None, keep=None):
        rest = m['p'] if rest is None else rest; o = move(m, s.C, s.R); obj(o, mt, rest=rest); s.k += 1
        if nap: globals()['nap'](o, *nap, s.fib, s.k, keep)
    def cap(s, line, c): s.add(mesh(lambda q: smax(smax(s.H.shell(q) - .03, -(line(q) + .02), .04), -.75 - q[:, 1], .03), (-1.1, -.8, -1), (1.1, 1.3, 1), .04, 1), mat('cap', c, rough=1))
    def brow(s, col, y=.27, x=(.13, .44), arch=.05, tilt=0, th=.027, L=.016, wild=0):
        for sd in (-1, 1): u = np.linspace(0, 1, 22); P = onto(s.H.shell, np.stack([sd * (x[0] + (x[1] - x[0]) * u), s.H.o['eye'][1] + y + arch * np.sin(np.pi * (.15 + .8 * u)) + tilt * (u - .5), u * 0 + .9], 1), 14); P = P + norm(grad(s.H.shell, P)) * .018; m = tube(P, th * np.sin(np.pi * np.clip(.12 + .8 * u, 0, 1)) ** .5, 12, flat=1.0, taper=True); m['c'] = np.ones_like(m['p']) * V(*col); s.add(m, s.fl, nap=(260000, L, .0012))
def hands(A, skin, fl, fib, k=.95):
    for s, (a, D, n) in A.items():
        W = a[2] + norm(a[2] - a[1]) * .02; hf, lo, hi = mitt(W, D, s, k, .12 if n == 'wave' else .45); m = mesh(hf, lo, hi, .024, 2); m['c'] = np.ones_like(m['p']) * V(*skin); obj(m, fl, 'hand'); nap(m, 280000, .0125, .00085, fib, 30 + s)
# ------------------------------------------------ clothes with clean edges
def cutcloth(f, cut, lo, hi, h):
    """Cuts a shell along cut(q)=0 and hems it: boundary points are pulled onto the line."""
    m = mesh(f, lo, hi, h, 3); c = cut(m['p']); k = (c[m['i']] < h * .45).all(1); i = m['i'][k]; u, inv = np.unique(i, return_inverse=True); p = m['p'][u]; i = inv.reshape(-1, 3); e = np.sort(np.concatenate([i[:, [0, 1]], i[:, [1, 2]], i[:, [2, 0]]]), 1); ue, n = np.unique(e, axis=0, return_counts=True); bd = np.unique(ue[n == 1]); q = p[bd]
    for _ in range(6): d = grad(cut, q); q = q - d * (cut(q) / np.maximum((d * d).sum(1), .2))[:, None]; q = onto(f, q, 2)
    ok = np.linalg.norm(q - p[bd], axis=1) < h * 2.2; p = p.copy(); p[bd[ok]] = q[ok]; return normals(dict(p=p, n=p * 0, i=i))
def hang(m, body, pin, name, mt, frames=24, ease=-.10, stiff=5, bend=.12, thick=.02, extra=(), sub=1):
    """Lets a sewn garment fall on the arm underneath."""
    rest = m['p'].copy(); m['c'] = np.ones_like(rest); o = obj(m, mt, name); w = o.vertex_groups.new(name='pin'); pn = pin(rest); [w.add([int(j)], float(pn[j]), 'REPLACE') for j in np.nonzero(pn > .01)[0]]; c = o.modifiers.new('cloth', 'CLOTH'); s = c.settings; s.quality = 6; s.mass = .25; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff * .5; s.bending_stiffness = bend; s.tension_damping = s.compression_damping = s.shear_damping = 5; s.bending_damping = .5; s.air_damping = 3; s.vertex_group_mass = 'pin'; s.shrink_min = ease; q = c.collision_settings; q.distance_min = .012; q.collision_quality = 3; q.use_self_collision = True; q.self_distance_min = .010; c.point_cache.frame_end = frames; B = []
    for x in (body, *extra): z = obj(x, mt, 'hit', cols=False); z.modifiers.new('hit', 'COLLISION'); z.collision.thickness_outer = .014; z.collision.cloth_friction = 12; z.hide_render = True; B.append(z)
    for f in range(1, frames + 1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg).to_mesh(); v = np.empty(len(e.vertices) * 3, 'f4'); e.vertices.foreach_get('co', v); v = v.reshape(-1, 3); v = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1).astype(float); o.evaluated_get(dg).to_mesh_clear(); [bpy.data.objects.remove(x) for x in (o, *B)]; sc.frame_set(1); out = normals(dict(p=v, n=v * 0, i=m['i'])); out['c'] = m['c']; out['rest'] = rest
    if 'st' in m: out['st'] = m['st']
    r = obj(out, mt, name, rest=rest); z = r.modifiers.new('t', 'SOLIDIFY'); z.thickness = thick; z.offset = 1; z = r.modifiers.new('s', 'SUBSURF'); z.levels = z.render_levels = sub; log(name, len(v)); return out
def patch(m, x, y, mt, off=.022, n=22, edge=None, thick=.018):
    """A pocket or flap laid on a garment. x,y: outline ranges; edge(u): extra drop of the lower edge."""
    from scipy.spatial import cKDTree
    f = m['n'][:, 2] > .0; T = cKDTree(m['p'][f][:, :2]); u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n)); X = x[0] + (x[1] - x[0]) * u; Y_ = y[1] - (y[1] - y[0] + (0 if edge is None else edge(u))) * v; d, j = T.query(np.stack([X.ravel(), Y_.ravel()], 1), 6); w = 1 / (d + .008) ** 2; w /= w.sum(1, keepdims=True); Z = (m['p'][f][j, 2] * w).sum(1); N = norm((m['n'][f][j] * w[..., None]).sum(1)); P = np.stack([X.ravel(), Y_.ravel(), Z], 1) + N * off; q = normals(dict(p=P, n=P * 0, i=quads(n, n))); q = q if q['n'][:, 2].mean() > 0 else normals(dict(p=P, n=P * 0, i=quads(n, n)[:, ::-1])); q['c'] = np.ones_like(P); o = obj(q, mt, 'patch'); z = o.modifiers.new('t', 'SOLIDIFY'); z.thickness = thick; z.offset = 1; b = o.modifiers.new('b', 'BEVEL'); b.width = .008; b.segments = 2; b.limit_method = 'ANGLE'; return q
def stitches(P, mt, L=.030, gap=.016, r=.0035):
    """Running stitch along a line of points."""
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; a = np.arange(0, d[-1] - L, L + gap); at = lambda t: np.stack([np.interp(t, d, P[:, k]) for k in range(3)], 1); curves(np.stack([at(a), at(a + L * .5) + V(0, 0, .003), at(a + L)], 1), r, mt, tip=1.0, name='st')
class Torso:
    def __init__(B, A, wide=1.0, top=2.66, lite=False):
        B.A = {s: a[0] for s, a in A.items()}; w = wide; B.t = lambda p: smin(smin(ell(p, (0, 1.80, .0), (.60 * w, .66, .42 * w)), ell(p, (0, 1.10, .02), (.62 * w, .70, .48 * w)), .3), smin(cap(p, (-.44 * w, 2.22, 0), (.44 * w, 2.22, 0), .18), cap(p, (0, 2.2, 0), (0, 2.75, 0), .215), .12), .14); B.a = lambda p: np.minimum(chain(p, B.A[-1], [.158, .132, .115], .05), chain(p, B.A[1], [.158, .132, .115], .05)); B.body = None if lite else mesh(lambda p: smax(smin(B.t(p), B.a(p), .06), .40 - p[:, 1], .02), (-1.7, .3, -.9), (1.7, 3, 1.1), .05, 2)
    def end(B, p, o): return np.max([np.where(np.linalg.norm(p - B.A[s][2], axis=1) < .34, (p - B.A[s][2]) @ norm(B.A[s][2] - B.A[s][1]) + o, -.6) for s in (-1, 1)], 0)
    def shell(B, off, flare=0): return lambda p: smin(B.t(p) - off - flare * ss(1.9, .8, p[:, 1]), B.a(p) - off + .005, .10)
    def garment(B, name, mt, off=.075, open_=None, bottom=.62, neck=(.30, 2.60), cuff=.06, flare=0, st=None, h=.036, sleeves=True, vneck=0, **k):
        f = B.shell(off, flare) if sleeves else (lambda p: B.t(p) - off)
        def cut(q):
            y, r = q[:, 1], np.hypot(q[:, 0], q[:, 2]); c = np.maximum(bottom - y, np.minimum(neck[0] - r, y - neck[1] + .10)); c = np.maximum(c, B.end(q, cuff)) if sleeves else np.maximum(c, -B.a(q) + off * .2 - (y < 1.75) * 9)
            if vneck: c = np.maximum(c, np.minimum(np.minimum((y - (2.60 - vneck)) * .55 - np.abs(q[:, 0]), q[:, 2]), .2))
            if open_: c = np.maximum(c, np.where(q[:, 2] > -.05, open_[0] + (open_[1] - open_[0]) * ss(2.5, 1.0, y) - np.abs(q[:, 0]), -.5))
            return c
        m = cutcloth(f, cut, (-1.75, .3, -1.1), (1.75, 2.85, 1.2), h)
        if st: m['st'] = st(m['p'])
        pin = lambda p: np.maximum(ss(2.36, 2.48, p[:, 1]) * (np.abs(p[:, 0]) < .66), ss(-.12, -.05, B.end(p, cuff - .01)) * .85 * sleeves); return hang(m, B.body, pin, name, mt, int(og('fr', 24)), **k)
    def static(B, mt, off, cut, h=.03, st=None, thick=.02):
        m = cutcloth(lambda p: B.t(p) - off, cut, (-1, .3, -.9), (1, 2.85, .9), h); m['c'] = np.ones_like(m['p'])
        if st: m['st'] = st(m['p'])
        o = obj(m, mt, 'static'); z = o.modifiers.new('t', 'SOLIDIFY'); z.thickness = thick; z.offset = 1; return m
    def ribring(B, mt, c, N, r, w, n=60, seg=14, st=None, squash=.8):
        """A ribbed knitted band: neck, cuff."""
        F = frame(norm(V(*N))); k = n * 6; a = np.linspace(0, 2 * np.pi, k + 1)[:-1]; R_ = r + .010 * np.cos(a * n); P = np.stack([np.cos(a) * R_, np.sin(a) * R_ * squash, a * 0], 1) @ F.T + V(*c); m = tube(P, w, seg, close=True); m['c'] = np.ones_like(m['p'])
        if st is not None: m['st'] = np.full(len(m['p']), st)
        obj(m, mt, 'rib')
    def collar(B, mt, th=.024, **k): q = obj(lapels(**k), mt, 'collar'); z = q.modifiers.new('t', 'SOLIDIFY'); z.thickness = th; z = q.modifiers.new('s', 'SUBSURF'); z.render_levels = 1
def pose(L, R_):
    P = dict(open=lambda s: [V(s * .52, 2.18, 0), V(s * 1.00, 1.74, .06), V(s * 1.24, 1.20, .26)], down=lambda s: [V(s * .52, 2.18, 0), V(s * .90, 1.62, .08), V(s * .72, 1.24, .52)], belly=lambda s: [V(s * .52, 2.18, 0), V(s * .92, 1.60, .16), V(s * .46, 1.34, .72)], wave=lambda s: [V(s * .52, 2.18, 0), V(s * .98, 1.72, .20), V(s * 1.16, 2.02, .62)], clasp=lambda s: [V(s * .52, 2.16, 0), V(s * .86, 1.62, .18), V(s * .30, 1.36, .76)], rail=lambda s: [V(s * .52, 2.18, 0), V(s * .90, 1.66, .20), V(s * .40, 1.84, .98)] if s < 0 else [V(s * .52, 2.18, 0), V(s * .90, 1.70, .20), V(s * .56, 1.98, .98)], low=lambda s: [V(s * .52, 2.18, 0), V(s * .86, 1.52, .20), V(s * .50, 1.02, .92)])
    D = dict(open=lambda s: V(s * .30, -.92, .25), down=lambda s: V(-s * .25, -.75, .60), belly=lambda s: V(-s * .92, -.20, .10), wave=lambda s: V(s * .10, .98, .12), clasp=lambda s: V(-s * .80, -.45, .35), rail=lambda s: V(-s * .30, -.42, .85), low=lambda s: V(-s * .10, -.50, .85)); return {s: (P[n](s), D[n](s), n) for s, n in zip((-1, 1), (L, R_))}
metal = lambda c=(.42, .36, .28), r=.35: mat('metal', c, rough=r, spec=.6)
def setmetal(m, v=1.0): m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = v; return m
# ================================================================ the friends
def side(q, a=.30, lo=.42, hi=.74): return a * ss(lo, hi, np.abs(q[:, 0])) * ss(-.30, .10, q[:, 2])   # clears the ears
def hairline(top, back=1.5, wav=.03, z0=.05, a=0): return lambda q: q[:, 1] - np.where(q[:, 2] > z0, top + wav * np.sin(q[:, 0] * 11), top - back * (z0 - q[:, 2])) - a * ss(.45, .72, np.abs(q[:, 0])) * ss(-.35, 0, q[:, 2])
def mop(P, line, n, L, grav=.5, up=.3, fwd=.2, wild=.30, curl=.02, seed=3, k=26, kw=9):
    Q, N = P.H.scalp(lambda q: line(q) > 0, n, 5); g = np.random.default_rng(seed); n = len(Q); l = g.uniform(L * .65, L * 1.1, n)[:, None]; t = np.linspace(0, 1, k); d = norm(N + V(0, up, fwd) + g.normal(0, wild, (n, 3))); e = g.normal(0, 1, (n, 3)); return P.put(np.stack([Q - N * .01 + d * l * a - V(0, 1, 0) * l * a * a * grav + e * l * .20 * a * a + curl * np.sin(a * kw + e * 7) * a for a in t], 1))
def edge_buttons(d, mt, ys, sd=1, r=.038, dx=.05):
    k = d['p'][(d['p'][:, 2] > 0) & (d['p'][:, 0] * sd > 0)]
    for y in ys: j = k[np.abs(k[:, 1] - y) < .06]; j = j[np.argmin(np.abs(j[:, 0]))]; buttons(mt, [(V(j[0] + sd * dx, y, j[2] + .035), (.1 * sd, 0, 1))], r)
def pockets(B, d, mt, br, ys=(1.42, 1.80), xs=(.36, .60), drop=.055):
    for s in (-1, 1): x = sorted((s * xs[0], s * xs[1])); patch(d, x, ys, mt, .030, thick=.014); w = sorted((s * (xs[0] - .015), s * (xs[1] + .015))); f = patch(d, w, (ys[1] - .06, ys[1] + .06), mt, .048, thick=.018, edge=lambda u: drop * (1 - np.abs(2 * u - 1))); buttons(br, [surf(f, sum(x) / 2, ys[1] - .065)], .034)
def cuffs(B, mt, r=.178, w=.036, back=.08, ribs=1, st=None):
    for s in (-1, 1): a = norm(B.A[s][2] - B.A[s][1]); B.ribring(mt, V(*B.A[s][2]) - a * back, a, r, w, ribs, squash=1.0, st=st)
def tee(B, mt, off=.012, r=.29): return B.static(mt, off, lambda q: np.maximum(1.0 - q[:, 1], np.minimum(r - np.hypot(q[:, 0], q[:, 2]), q[:, 1] - 2.5)))
yarnmat = lambda: mat('yarn', attr='col', rough=.85, spec=.1)
wool = lambda n, c, **k: cloth(n, k.pop('key', 'knitted_fleece'), c, **dict(dict(scale=.42, bump=1.0, dist=.05, con=1.0, sheen=.25), **k))
def bang(pose_=('belly', 'wave')):
    """Time. The one who says hello."""
    SK_ = (.84, .345, .125); A = pose(*pose_); P = Puppet((0, 3.52, .12), SK_, nc=(.74, .20, .075), roll=.05); hc = (.300, .085, .042); line = hairline(.69, a=-.10); yarn(mop(P, line, 1700, .42, .45, .40, .40, .32), .0185, 34, yarnmat(), .0023, 5, .020, 3, 4, .85, hc, .28); P.cap(line, (.10, .025, .012)); P.brow((.20, .045, .020), y=.250, x=(.13, .42), arch=.050, tilt=-.02); log('hair')
    B = Torso(A); pq = cloth('polo', 'jersey_melange', (.050, .145, .070), .9, .25, con=.5); wh = cloth('tee', 'jersey_melange', (.78, .76, .70), .9, .2, con=.3); u = B.static(pq, .035, lambda q: np.maximum(np.maximum(.5 - q[:, 1], np.minimum(.30 - np.hypot(q[:, 0], q[:, 2]), q[:, 1] - 2.5)), np.minimum(np.minimum((q[:, 1] - 2.28) * .42 - np.abs(q[:, 0]), q[:, 2]), .2))); tee(B, wh); B.collar(pq, r0=.33, r1=.54, y=2.58, gap=.30, drop=.15); patch(u, (-.055, .055), (1.70, 2.30), pq, .016, thick=.010); buttons(mat('pb', (.72, .70, .62), rough=.35, coat=.4), [surf(u, 0, y) for y in (2.16, 1.90)], .032)
    co = cloth('cord', 'ribbed_corduroy', (.43, .200, .022), .62, .9, .03, con=1.8, sheen=.30, dirt=.22); d = B.garment('jacket', co, .080, (.20, .33), bottom=.70, extra=[u], bend=.35, stiff=8, thick=.030); B.collar(co, .032, r0=.37, r1=.68, y=2.54, gap=.50, drop=.22); br = setmetal(metal()); pockets(B, d, co, br); cuffs(B, co); edge_buttons(d, br, np.arange(2.2, .8, -.30)); hands(A, SK_, P.fl, P.fib)
def band(pose_=('down', 'belly')):
    """Rules. Tall, mild, exact."""
    SK_ = (.300, .345, .660); A = pose(*pose_); P = Puppet((0, 3.60, .10), SK_, w=.68, h=1.02, d=.66, jowl=1.05, my=-.36, mw=.53, D=.30, rise=.03, ex=.235, ey=.16, er=.155, ny=-.05, nose=(.165, .95, 1.45), nc=(.42, .26, .52), lidc=(.38, .24, .50), lids=.42, ears=(.70, -.05, .18), roll=-.06, neck=.33, cheek=.02); hc = (.022, .045, .175); line = hairline(.74, 1.7, a=-.22); yarn(mop(P, line, 1000, .52, .95, .15, .40, .20, .012, kw=5), .0235, 40, yarnmat(), .0026, 9, .016, 3, 4, .9, hc, .25); P.cap(line, (.008, .015, .06)); P.brow((.016, .030, .120), y=.245, x=(.08, .36), arch=.045, tilt=.03, th=.032); log('hair')
    B = Torso(A, .96); m, t = (.40, .215, .035), (.035, .130, .145); kn = wool('sweater', None, bands=[(0, m), (.5, t)]); st = lambda p: np.where(B.t(p) < B.a(p), p[:, 1] / .40 + .22, 5.9 - np.min([np.linalg.norm(p - V(s * .30, 2.55, 0), axis=1) for s in (-1, 1)], 0) / .40 - .02); B.garment('sweater', kn, .075, None, bottom=.72, st=st, thick=.045, bend=.5, stiff=7, neck=(.34, 2.60)); B.ribring(kn, (0, 2.585, .0), (0, 1, .10), .36, .060, 44, st=.2, squash=.90); cuffs(B, kn, .165, .045, .05, 26, .2); hands(A, SK_, P.fl, P.fib)
def nubi(pose_=('belly', 'down')):
    """Love. Freckles, bunches, dungarees."""
    SK_ = (.86, .43, .030); A = pose(*pose_); P = Puppet((0, 3.42, .12), SK_, w=.78, h=.90, jowl=1.04, my=-.27, mw=.60, D=.50, rise=.08, ex=.285, ey=.20, er=.180, ny=-.01, nose=(.130, 1.05, .95), nc=(.80, .26, .040), lids=.62, ears=(.80, .0, .18), roll=.16, lash=4, freck=5, blush=.30); hm = yarnmat(); line = hairline(.60, 1.4, a=.02); g = np.random.default_rng(3)
    at_ = lambda p: np.stack([np.sign(p[:, 0]) * .84, p[:, 0] * 0 + .52, p[:, 0] * 0 - .05], 1); Q, N = P.H.scalp(lambda q: line(q) > 0, 1700, 7); G = P.H.comb(Q, N, lambda p, n: norm(at_(p) - p) * 1.2, lambda q: np.linalg.norm(at_(q) - q, axis=1) * 1.02, 0, 0, .035, 20, .0, 7, .9, .05, .30); C = (.022, .245, .310); yarn(P.put(G), .0190, 34, hm, .0023, 9, .012, 3, 4, 1, C, .30); P.cap(line, (.01, .09, .12)); rb = mat('ribbon', (.50, .36, .55), rough=.5, sheen=.4)
    Q, N = P.H.scalp(lambda q: (line(q) > -.01) & (line(q) < .22) & (q[:, 2] > .25) & (np.abs(q[:, 0]) < .5), 90, 9); yarn(P.put(P.H.comb(Q, N, lambda p, n: V(0, -1, .1) + V(1, 0, 0) * (p[:, 0] * .9 + .15)[:, None], .26, .006, .6, .045, 16, .2, 9, .7, .2, .4)), .0185, 34, hm, .0023, 5, .012, 3, 6, .9, C, .3)
    for s in (-1, 1):   # bunches
        o = V(s * .84, .55, -.05); n = 230; t = np.linspace(0, 1, 26); d = norm(V(s * .95, .42, .15) + g.normal(0, .42, (n, 3))); l = g.uniform(.50, .82, n)[:, None]; e = g.normal(0, 1, (n, 3)); G = np.stack([o + g.normal(0, .028, (n, 3)) * 0 + e * .020 + d * l * a - V(0, 1, 0) * l * a ** 2 * 1.05 + e * .07 * a + .012 * np.sin(a * 8 + e * 6) * a for a in t], 1); k = g.random(n) < .13; yarn(P.put(G[~k]), .0190, 34, hm, .0023, 6, .014, 3, 8, .9, C, .32, fray=.5); yarn(P.put(G[k]), .0190, 34, hm, .0023, 6, .014, 3, 9, .9, (.16, .42, .14), .2, fray=.5)
        c = o + V(s * .03, .03, .07); q = np.linspace(0, 2 * np.pi, 50)[:-1]; [P.add(dict(m, c=np.ones_like(m['p'])), rb) for u in (-1, 1) for m in [tube(np.stack([c[0] + u * (.075 - .075 * np.cos(q)) * .5, c[1] + u * (.075 - .075 * np.cos(q)) * .85 + .045 * np.sin(q), c[2] + .05 + q * 0], 1), .016, 10, close=True, flat=2.2)]]; m = move(sphere(.034), c + V(0, 0, .06)); m['c'] = np.ones_like(m['p']); P.add(m, rb)
    P.brow(V(*C) * .8, y=.275, x=(.17, .38), arch=.045, th=.024); log('hair')
    B = Torso(A, .92); cr = (.72, .66, .55); tm = cloth('stripes', 'jersey_melange', None, .9, .3, con=.35, bands=[(0, cr), (.36, (.55, .16, .05)), (.48, cr), (.70, (.05, .10, .14)), (.80, cr)]); st = lambda p: np.where(B.t(p) < B.a(p), p[:, 1], 2.3 - np.min([np.linalg.norm(p - V(s * .30, 2.5, 0), axis=1) for s in (-1, 1)], 0)) / .20; d = B.garment('top', tm, .050, None, bottom=.55, st=st, thick=.014, bend=.05, neck=(.31, 2.62)); B.ribring(tm, (0, 2.60, .0), (0, 1, .10), .31, .030, 1, st=.1); cuffs(B, tm, .150, .024, .06, 1, .1); hands(A, SK_, P.fl, P.fib)
    dn = cloth('denim', 'denim_fabric_05', (.050, .095, .180), .55, 1.0, .03, con=2.4, dirt=.25); ot = mat('ot', (.42, .20, .05), rough=.8); br = setmetal(metal((.55, .36, .16)))
    def bib(q): x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]; f = np.where(z > 0, y - 2.02 - .0 * x, y - 1.75); w = x - np.interp(y, [1.45, 1.62, 2.0], [1.4, .52, .38]); return np.maximum(np.maximum(f, np.where(y > 1.45, w, -.5)), .42 - y)
    b = B.static(dn, .105, bib, .028, thick=.030); patch(b, (-.25, .25), (1.42, 1.78), dn, .034, thick=.014); T = [surf(b, x, y) for x, y in zip(np.r_[np.linspace(-.24, .24, 24), np.full(16, .24), np.linspace(.24, -.24, 24), np.full(16, -.24)], np.r_[np.full(24, 1.77), np.linspace(1.77, 1.43, 16), np.full(24, 1.43), np.linspace(1.43, 1.77, 16)])]; stitches(np.array([a + n * .055 for a, n in T]), ot); T = np.array([surf(b, x, 1.965)[0] + V(0, 0, .034) for x in np.linspace(-.33, .33, 40)]); stitches(T, ot)
    for s in (-1, 1): k = np.linspace(0, 1, 30); P_ = np.stack([s * (.30 + .02 * np.sin(k * 3)), 1.93 + 0 * k, 0 * k], 1); y = np.concatenate([np.linspace(1.90, 2.36, 14)]); f = [surf(d, s * (.30 + .06 * (a - 1.9)), a) for a in y]; q = np.array([a + n * .040 for a, n in f] + [V(s * .335, 2.50, .10), V(s * .34, 2.52, -.06), V(s * .32, 2.38, -.30), V(s * .28, 2.0, -.45)]); q = q[np.r_[True, np.linalg.norm(np.diff(q, axis=0), axis=1) > .01]]; m = tube(q, .019, 12, flat=3.6, up=V(1, 0, 0)) if False else ribbon3(q, .068, .022); m['c'] = np.ones_like(m['p']); obj(m, dn, 'strap'); buttons(br, [(f[1][0] + V(0, 0, .075), (0, 0, 1))], .048)
def ribbon3(q, w, th):
    """A flat strap along q lying across x."""
    t = norm(np.gradient(q, axis=0)); x = norm(np.cross(np.cross(t, V(1, 0, 0)), t)) ; x = x * np.sign(x[:, :1]); n = np.cross(x, t); P = np.stack([q + x * w * a + n * th * b for a, b in ((-1, -.5), (-1, .3), (-.8, .6), (.8, .6), (1, .3), (1, -.5))], 1); k, m = P.shape[:2]; i = []
    for r in range(k - 1):
        for c in range(m): a, b, e, f = r * m + c, r * m + (c + 1) % m, (r + 1) * m + c, (r + 1) * m + (c + 1) % m; i += [[a, e, b], [b, e, f]]
    P = P.reshape(-1, 3); o = normals(dict(p=P, n=P * 0, i=np.array(i))); c = np.repeat(q, m, 0); return o if ((o['p'] - c) * o['n']).sum() > 0 else normals(dict(o, i=o['i'][:, ::-1]))
def chuk(pose_=('down', 'belly')):
    """Knowledge. An answer for everything."""
    SK_ = (.250, .275, .085); A = pose(*pose_); P = Puppet((0, 3.50, .10), SK_, w=.72, h=.98, jowl=1.08, my=-.38, mw=.56, D=.32, rise=.05, ex=.255, ey=.13, er=.158, ny=-.09, nose=(.185, 1.0, .95), nc=(.52, .34, .150), lids=(.20, .20), lidc=(.22, .25, .08), ears=(.76, -.05, .19), roll=.04, lump=.022, cheek=.05); H = P.H; hc = (.30, .27, .25); hm = mat('wool', attr='col', rough=.8, spec=.12); g = np.random.default_rng(3)
    Q, N = H.scalp(lambda q: (q[:, 1] > -.20) & (q[:, 1] < .72) & (np.abs(q[:, 0]) > .42) & (q[:, 2] < .22 - .3 * ss(.1, -.1, q[:, 1])), 900, 5); n = len(Q); t = np.linspace(0, 1, 20); d = norm(N + V(0, -.05, .05) + g.normal(0, .35, (n, 3))); l = g.uniform(.18, .34, n)[:, None]; e = g.normal(0, 1, (n, 3)); G = np.stack([Q + d * l * a - V(0, 1, 0) * l * a * a * .5 + e * l * .22 * a * a + .018 * np.sin(a * 12 + e * 8) * a for a in t], 1); wig(P.put(G), 70, .0018, .018, .020, mat('w0', hc, rough=.8, spec=.12), 4, tip=1.4)
    # moustache and brows of sheep's wool
    wm = mat('w1', (.24, .21, .195), rough=.8, spec=.12)
    n = 5200; u = g.uniform(-1, 1, n); Q = onto(H.shell, np.stack([u * .36, H.my + .10 - .035 * u * u + g.normal(0, .032, n), u * 0 + 1], 1), 12); N = norm(grad(H.shell, Q)); d = norm(V(1, 0, 0) * np.sign(u)[:, None] * (.45 + .8 * np.abs(u))[:, None] + V(0, -.55, 0) + N * .55 + g.normal(0, .15, (n, 3))); e = g.normal(0, .5, (n, 3)); curves(P.put(np.stack([Q + d * .17 * a * g.uniform(.7, 1.2, n)[:, None] ** 0 + e * .05 * a * a + V(0, .02, 0) * a * a for a in np.linspace(0, 1, 6)], 1)), .0022, wm, tip=.5)
    for s in (-1, 1): n = 1900; u = g.uniform(0, 1, n); Q = onto(H.shell, np.stack([s * (.07 + .38 * u), .13 + .265 + .05 * np.sin(np.pi * (.15 + .8 * u)) + g.normal(0, .020, n), u * 0 + 1], 1), 12); N = norm(grad(H.shell, Q)); d = norm(V(s, .25, 0) + N * .75 + g.normal(0, .22, (n, 3))); e = g.normal(0, .5, (n, 3)); curves(P.put(np.stack([Q + d * .13 * a + e * .04 * a * a for a in np.linspace(0, 1, 6)], 1)), .0022, wm, tip=.5)
    # flat cap
    tw = cloth('tweed', 'wool_boucle', (.120, .078, .052), 1.5, .8, .03, con=.75, sheen=.05, dirt=.1); cf = lambda q: smin(smax(ell(q, (0, .74, -.06), (.80, .30, .84)), .60 - .10 * q[:, 2] - q[:, 1], .10), smax(ell(q, (0, .70, .52), (.60, .085, .42)), .30 - q[:, 2], .05), .05) + .010 * noise(q, 3, 2); m = mesh(cf, (-1, .4, -1.1), (1, 1.2, 1.2), .028, 2); m['c'] = np.ones_like(m['p']); P.add(m, tw); m = move(sphere(.045), V(0, 1.04, -.06), s=(1, .5, 1)); m['c'] = np.ones_like(m['p']); P.add(m, tw)
    wr = setmetal(mat('wire', (.42, .37, .30), rough=.25, spec=.6)); q = np.linspace(0, 2 * np.pi, 65)[:-1]; z = max(e[1][2] for e in P.E) + .16; Xx, y0, r = .262, .115, .225
    for s in (-1, 1): m = tube(np.stack([s * Xx + r * np.cos(q), y0 + r * .92 * np.sin(q), z - .16 * np.abs(s * Xx + r * np.cos(q)) ** 2], 1), .0085, 8, close=True); P.add(dict(m, c=np.ones_like(m['p'])), wr); a = V(s * (Xx + r), y0 + .03, z - .16 * (Xx + r) ** 2); m = tube(np.stack([a, a + V(s * .10, .02, -.16), V(s * .78, y0 + .04, .0)]), .0085, 8); P.add(dict(m, c=np.ones_like(m['p'])), wr)
    k = np.linspace(-1, 1, 9); m = tube(np.stack([k * (Xx - r), y0 + .05 + .03 * (1 - k * k), z + 0 * k], 1), .0085, 8); P.add(dict(m, c=np.ones_like(m['p'])), wr); log('hair')
    B = Torso(A, 1.02); pl = cloth('plaid', 'wool_boucle', None, .34, .4, .02, con=1, sheen=.1); pl.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .1; u = tee(B, pl, .035, .30); B.collar(pl, r0=.34, r1=.55, y=2.60, gap=.20, drop=.16); kn = wool('cardi', (.150, .012, .024), scale=.36, bump=1.4, dist=.07); d = B.garment('cardi', kn, .100, (.02, .10), bottom=.72, extra=[u], vneck=.75, thick=.050, bend=.6, stiff=7, neck=(.38, 2.58)); edge_buttons(d, mat('horn', (.05, .025, .012), rough=.3, coat=.5), (1.62, 1.32, 1.02), 1, .045); cuffs(B, kn, .165, .048, .05, 24); hands(A, SK_, P.fl, P.fib)
    for s in (-1, 1):   # cables
        for j in range(3): k = np.linspace(0, 1, 60); yy = 2.15 - 1.35 * k; X = s * (.42 + .035 * np.sin(k * 34 + j * 2.09)); T = [surf(d, a, b) for a, b in zip(X, yy)]; q = np.array([a + n * (.055 + .022 * np.cos(k_ * 34 + j * 2.09)) for (a, n), k_ in zip(T, k)]); q = np.stack([np.convolve(np.pad(q[:, c], 3, 'edge'), np.ones(7) / 7, 'valid') for c in range(3)], 1); m = tube(q, .026, 8); m['c'] = np.ones_like(m['p']); obj(m, kn, 'cable')
def yeong(pose_=('rail', 'rail')):
    """Death. Rosy, sleepy, never in a hurry."""
    SK_ = (.84, .345, .320); A = pose(*pose_); P = Puppet((0, 3.44, .12), SK_, w=.76, h=.90, jowl=1.05, my=-.30, mw=.54, D=.32, rise=.07, ex=.265, ey=.18, er=.165, ny=-.03, nose=(.140, 1.0, .95), nc=(.86, .40, .37), lids=.50, lidc=(.70, .20, .20), ears=(.78, -.05, .16), roll=-.05, lash=5, blush=.30); hm = mat('gold', (.62, .335, .072), rough=.55, spec=.35, sheen=.2, sss=.0); line = hairline(.62, 1.7, a=-.42); g = np.random.default_rng(3); Q, N = P.H.scalp(lambda q: line(q) > 0, 330, 5); ok = ~((Q[:, 2] > .20) & (Q[:, 1] < .60)); Q, N = Q[ok], N[ok]; n = len(Q); part = np.sign(Q[:, 0] + .06)[:, None]; t = np.linspace(0, 1, 60)[None]; ln = np.where(np.abs(Q[:, 0]) > .3, 1.0, .85)[:, None] * g.uniform(.75, 1.1, (n, 1))
    out = norm(N * V(1, .55, 1) + V(0, .15, .25) + part * V(.35, 0, 0) + g.normal(0, .16, (n, 3))); ax = Q[:, None] + out[:, None] * (.34 * np.sin(np.minimum(t * 1.6, 1.0) * np.pi / 2))[..., None] + part[:, None] * V(.42, 0, 0) * (np.clip(.80 - np.abs(Q[:, 0]), 0, 1)[:, None] * np.minimum(t * 2.2, 1))[..., None] + (V(0, .20, -.12) * (Q[:, 2] > .1)[:, None])[:, None] * np.sin(np.minimum(t * 2.4, 1) * np.pi)[..., None] - V(0, 1, 0) * (ln * np.maximum(t - .12, 0) ** 1.15)[..., None]; ph = g.uniform(0, 6.28, (n, 1)) + t * 6.283 * g.uniform(3.2, 5.0, (n, 1)); R0 = (.062 * g.uniform(.7, 1.3, (n, 1)) * np.minimum(1, .2 + 3 * t)); G = ax + np.stack([np.cos(ph) * R0, .25 * np.sin(ph) * R0, np.sin(ph) * R0], -1); wig(P.put(G), 120, .0017, .015, .010, hm, 4, tip=.8); wig(P.put(G[::3]), 14, .0013, .05, .03, hm, 5); P.cap(line, (.28, .14, .03)); P.brow((.55, .27, .030), y=.265, x=(.12, .40), arch=.075, th=.026); pk = mat('rose', (.62, .16, .24), rough=.7, sheen=.4)
    for o in (V(.52, .80, .42), V(.66, .66, .34), V(-.70, .42, .38)): [P.add(dict(m, c=np.ones_like(m['p'])), pk) for a in np.arange(5) * 1.257 for m in [move(sphere(1.0, a=14, b=10), o + .05 * V(np.cos(a), np.sin(a), 0) + V(0, 0, .16), s=(.040, .040, .020))]]
    log('hair'); B = Torso(A, .92); cr = cloth('blouse', 'jersey_melange', (.80, .68, .54), .7, .2, con=.18); d = B.garment('blouse', cr, .055, None, bottom=.60, thick=.012, bend=.04, ease=-.13, neck=(.30, 2.64), flare=.02); cuffs(B, cr, .150, .026, .05); B.collar(cr, .014, r0=.31, r1=.46, y=2.62, gap=.10, drop=.10); hands(A, SK_, P.fl, P.fib)
    fm = mat('floral', attr=None, base=(1, 1, 1), rough=.85, sheen=.1, tex='print', scale=1.05, bump=.30, mix=1.0); vest = lambda q: np.maximum.reduce([.70 - q[:, 1], np.where(q[:, 1] > 1.72, np.abs(q[:, 0]) - .50 + .05 * (q[:, 1] - 1.7), -.3), np.minimum((q[:, 1] - 2.02) * .55 - np.abs(q[:, 0]), q[:, 2] + .1), np.minimum(.36 - np.hypot(q[:, 0], q[:, 2]), q[:, 1] - 2.4)]); v = B.static(fm, .115, vest, .028, thick=.030); buttons(mat('vb', (.24, .10, .05), rough=.35, coat=.5), [surf(v, 0, y) for y in (1.86, 1.58, 1.30, 1.02)], .036)
def nugu(pose_=('belly', 'rail')):
    """The sixth one. Nobody has ever introduced him."""
    SK_ = (.180, .500, .400); A = pose(*pose_); P = Puppet((0, 3.62, .10), SK_, w=.70, h=1.0, jowl=1.06, my=-.38, mw=.56, D=.20, rise=.10, ex=.250, ey=.14, er=.158, ny=-.08, nose=(.180, .92, 1.25), nc=(.36, .56, .175), lids=(.16, .16), lidc=(.33, .20, .46), ears=(.72, -.04, .20), roll=-.12, neck=.33, open_=.85); hc = (.215, .085, .330); line = hairline(.72, 1.0, a=.10); yarn(mop(P, line, 620, .42, .25, .75, .25, .42, .012, kw=5), .0225, 46, yarnmat(), .0025, 4, .030, 3, 4, .85, hc, .30, fray=.8); P.cap(line, (.07, .025, .11)); P.brow((.17, .05, .22), y=.265, x=(.09, .37), arch=.02, tilt=-.09, th=.032); log('hair')
    B = Torso(A, .98); wh = cloth('tee', 'jersey_melange', (.76, .75, .72), .9, .25, con=.3); u = tee(B, wh, .035, .33); B.ribring(wh, (0, 2.575, .0), (0, 1, .10), .345, .034, 1); dn = cloth('denim', 'denim_fabric_05', (.036, .085, .175), .55, 1.0, .03, con=2.6, dirt=.35); d = B.garment('jacket', dn, .085, (.20, .30), bottom=.70, extra=[u], bend=.30, stiff=8, thick=.028); B.collar(dn, .030, r0=.38, r1=.68, y=2.55, gap=.50, drop=.22); br = setmetal(metal()); pockets(B, d, dn, br); cuffs(B, dn); edge_buttons(d, br, np.arange(2.2, .8, -.28)); hands(A, SK_, P.fl, P.fib)
def dani(pose_=('belly', 'down')):
    """The one they all said was a deer. Ten years of mending toys where nobody asks his name. The scarf, the buttons and the beard are in tools/guests.py."""
    SK_ = (.44, .345, .575); A = pose(*pose_); P = Puppet((0, 3.58, .10), SK_, w=.71, h=1.0, d=.67, jowl=1.05, my=-.36, mw=.54, D=.30, rise=.015, ex=.248, ey=.15, er=.160, ny=-.06, nose=(.172, 1.0, 1.10), nc=(.54, .225, .37), lids=.44, lidc=(.36, .26, .47), ears=(.73, -.04, .19), roll=.07, neck=.33, cheek=.025); hc = (.014, .028, .095); line = hairline(.66, 1.7, a=-.20); yarn(mop(P, line, 700, .62, .8, .3, .3, .3, .03, kw=7), .0225, 20, yarnmat(), .0026, 6, .02, 3, 4, .9, hc, .3); P.cap(line, (.008, .014, .045)); P.brow((.012, .024, .085), y=.245, x=(.10, .37), arch=.045, tilt=-.10, th=.028); log('hair')
    B = Torso(A, .96); kn = wool('jumper', (.46, .385, .275), scale=.40, bump=1.2, dist=.06); u = B.static(kn, .045, lambda q: np.maximum(1.0 - q[:, 1], np.minimum(.36 - np.hypot(q[:, 0], q[:, 2]), q[:, 1] - 2.45))); ml = cloth('melton', 'wool_boucle', (.034, .044, .066), 1.1, .7, .03, con=.55, sheen=.15, dirt=.15); d = B.garment('coat', ml, .105, (.17, .30), bottom=.70, extra=[u], bend=.7, stiff=9, thick=.040); B.collar(ml, .036, r0=.40, r1=.76, y=2.52, gap=.42, drop=.25); cuffs(B, ml, .182, .040)
    for s in (-1, 1): x = sorted((s * .36, s * .64)); patch(d, x, (.98, 1.36), ml, .036, thick=.020)
    patch(d, (.27, .50), (1.60, 1.86), cloth('scrap', 'ribbed_corduroy', (.45, .205, .045), .8, .9, .03, con=1.6), .034, thick=.016); hands(A, SK_, P.fl, P.fib)
def oks(pose_=('clasp', 'belly')):
    """The landlady. Seventy-eight; two husbands, one canary, all buried by her. The glasses, the lace, the pearls and the handkerchief are in tools/guests.py."""
    SK_ = (.80, .475, .295); A = pose(*pose_); P = Puppet((0, 3.31, .12), SK_, w=.77, h=.85, d=.71, jowl=1.13, my=-.30, mw=.52, D=.32, rise=.075, ex=.262, ey=.150, er=.162, ny=-.055, nose=(.150, 1.12, .95), nc=(.78, .270, .200), lids=.30, lidc=(.095, .285, .445), ears=(.785, -.09, .17), roll=-.04, neck=.29, cheek=.065, lash=5, blush=.35); hc = (.50, .47, .55); line = hairline(.655, 1.60, a=-.26); yarn(mop(P, line, 700, .30, .3, .3, .3, .3, .03, kw=7), .0225, 20, yarnmat(), .0026, 6, .02, 3, 4, .9, hc, .3); P.cap(line, (.30, .28, .34)); P.brow((.250, .085, .050), y=.300, x=(.12, .39), arch=.075, tilt=.02, th=.022); log('hair')
    B = Torso(A, 1.03); cr = cloth('crepe', 'jersey_melange', (.78, .70, .57), .7, .2, con=.18); u = tee(B, cr, .035, .30); kn = wool('cardi', (.335, .215, .480), scale=.40, bump=1.4, dist=.07); d = B.garment('cardi', kn, .100, (.05, .15), bottom=.68, extra=[u], vneck=.58, thick=.050, bend=.6, stiff=7, neck=(.39, 2.58)); cuffs(B, kn, .165, .048, .05, 24)
    for s in (-1, 1): x = sorted((s * .30, s * .60)); patch(d, x, (.86, 1.20), kn, .040, thick=.024)
    hands(A, SK_, P.fl, P.fib)
# ------------------------------------------------ daylight
def day(cam, look, lens, wh, spp, f=4.0, focus=0, hdr='braustuble_alley', turn=2.4, sun=1.0):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; e = N.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'{HD}/h/{hdr}.hdr'); c = N.new('ShaderNodeTexCoord'); m = N.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value = (0, 0, og('turn', turn)); L.new(c.outputs['Generated'], m.inputs[0]); L.new(m.outputs[0], e.inputs[0]); L.new(e.outputs[0], N['Background'].inputs[0]); N['Background'].inputs[1].default_value = og('env', 1.0)
    l = bpy.data.lights.new('sky', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = 9, 6; l.energy = 1500 * sun * og('key', 1); l.color = (1, .955, .89); o = bpy.data.objects.new('sky', l); col.objects.link(o); at = lambda q: mathutils.Vector(Y(V(*q)[None])[0]); o.location = at((-7, 11, 9)); o.rotation_euler = (at(look) - o.location).to_track_quat('-Z', 'Y').to_euler()
    k = bpy.data.cameras.new('c'); k.lens = lens; o = bpy.data.objects.new('c', k); col.objects.link(o); o.location = at(cam); o.rotation_euler = (at(look) - at(cam)).to_track_quat('-Z', 'Y').to_euler(); sc.camera = o; k.dof.use_dof = True; k.dof.focus_distance = (at(look) - at(cam)).length - .7 + focus; k.dof.aperture_fstop = f / 10
    r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = wh; r.image_settings.file_format = 'PNG'; y = sc.cycles; y.samples = spp; y.use_adaptive_sampling = True; y.adaptive_threshold = .03; y.max_bounces = 6; y.diffuse_bounces = 3; y.glossy_bounces = 2; y.transmission_bounces = 2; y.transparent_max_bounces = 8; y.caustics_reflective = y.caustics_refractive = False; y.sample_clamp_indirect = 4; y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'; y.denoising_prefilter = 'ACCURATE'; sc.cycles_curves.shape = 'RIBBONS'; v = sc.view_settings; v.view_transform = O.get('vt', 'AgX'); v.look = O.get('lk', 'AgX - Medium High Contrast') if v.view_transform == 'AgX' else 'None'; v.exposure = og('ev', .50); r.threads_mode = 'FIXED'; r.threads = 4
def wallplane(): p = V([-14, -2, -6], [14, -2, -6], [14, 14, -6], [-14, 14, -6]); m = dict(p=p, n=p * 0 + V(0, 0, 1), i=np.array([[0, 1, 2], [0, 2, 3]])); obj(m, cloth('brick', 'factory_brick', None, .16, .8, .06, sheen=0), 'brick', smooth=False)
def trousers(c, key='denim_fabric_05'):
    f = lambda p: smin(smin(ell(p, (0, .95, 0), (.60, .45, .44)), cap(p, (-.27, .7, 0), (-.32, -3.2, 0), .30, .26), .15), cap(p, (.27, .7, 0), (.32, -3.2, 0), .30, .26), .10) + .02 * noise(p, 2.5, 3); m = mesh(f, (-.9, -3.4, -.7), (.9, 1.3, .7), .05, 1); m['c'] = np.ones_like(m['p']); obj(m, cloth('trousers', key, c, .55, .9, .03, con=1.8), 'trousers')
SPOT = dict(band=(-4.05, 1.62, -.55), nubi=(-2.50, -.42, .75), chuk=(-1.02, 1.05, -.75), bang=(.78, -.12, .80), yeong=(2.78, -.08, .15), nugu=(4.42, 1.22, -.35), dani=(0, .30, .30), oks=(0, .10, .50)); POSE = dict(nugu=('belly', 'low'))
TR = dict(oks=(.085, .030, .060), dani=(.045, .032, .026), band=(.020, .030, .055), chuk=(.060, .040, .028), nugu=(.03, .04, .07))
BL = os.environ.get('BL', '/tmp/claude-0/s/767805560935/scratchpad/bl')
class HeadDone(Exception): pass
def bake(n, tag='a', **kw):
    """Dresses one friend and puts them away whole, ready to be stood in front of a camera."""
    k = set(bpy.data.objects); global log; say = log
    def log(*a):
        say(*a)
        if a[0] == 'hair':   # everything so far but the neck turns with the head
            for o in set(bpy.data.objects) - k: o['head'] = not o.name.startswith('neck')
            if int(og('body', 0)): [bpy.data.objects.remove(o) for o in set(bpy.data.objects) - k if o['head']]
            if int(og('head', 0)): [bpy.data.objects.remove(o) for o in set(bpy.data.objects) - k if not o['head']]; raise HeadDone
    try: globals()[n](**kw); trousers(TR[n]) if n in TR else 0
    except HeadDone: pass
    log = say; bpy.data.libraries.write(f'{BL}/{n}_{tag}.blend', set(bpy.data.objects) - k, fake_user=False, compress=False); log('put away', n, tag, round(os.path.getsize(f'{BL}/{n}_{tag}.blend') / 1e6), 'MB')
def fetch(n, tag, at):
    with bpy.data.libraries.load(f'{BL}/{n}_{tag}.blend', link=False) as (a, b): b.objects = a.objects
    F = {}
    for i in list(bpy.data.images):   # everybody shares one roll of each cloth
        q = os.path.basename(i.filepath)
        if not q: continue
        if q in F and F[q].colorspace_settings.name == i.colorspace_settings.name: i.user_remap(F[q]); bpy.data.images.remove(i)
        else: F.setdefault(q, i)
    for o in b.objects: col.objects.link(o); o.location = mathutils.Vector(Y(V(*at)[None])[0])
    return b.objects
def group(who=None):
    for w in O.get('who', 'band,nubi,chuk,bang,yeong,nugu').split(','): n, _, t = w.partition(':'); fetch(n, t or 'a', SPOT[n]); log('===', n)
def group_live(who=None):
    for n in (who or O.get('who', 'band,nubi,chuk,bang,yeong,nugu')).split(','):
        k = set(bpy.data.objects); globals()[n](**(dict(pose_=POSE[n]) if n in POSE else {})); trousers(TR[n]) if n in TR else 0; log('=====', n)
        for o in set(bpy.data.objects) - k: o.location = mathutils.Vector(Y(V(*SPOT[n])[None])[0])
PX = {}; TONE = dict(band=(.16, .16, .22), nubi=(.40, .28, .12), chuk=(.16, .07, .05), bang=(.45, .22, .06), yeong=(.62, .40, .30), nugu=(.09, .18, .22), dani=(.20, .16, .26), oks=(.42, .26, .18))
CAM = dict(cam=(.2, 4.35, 17), look=(.2, 3.72, 0), lens=47.8)
def crop(P, wh, pad=.03):
    """Only expose the part of the frame that these points fill."""
    from bpy_extras.object_utils import world_to_camera_view as wv
    bpy.context.view_layer.update(); q = np.array([wv(sc, sc.camera, mathutils.Vector(p))[:2] for p in P]); a, b = q.min(0) - pad, q.max(0) + pad; r = sc.render; a, b = np.clip(a, 0, 1), np.clip(b, 0, 1); r.use_border = True; r.use_crop_to_border = False; r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = a[0], a[1], b[0], b[1]
WIDE = dict(band=.96, nubi=.92, chuk=1.02, yeong=.92, nugu=.98, dani=.96, oks=1.03); NECK = dict(band=2.75, nubi=2.68, chuk=2.70, bang=2.72, yeong=2.68, nugu=2.80, dani=2.76, oks=2.66)
def limbs(n):
    import inspect; return pose('open', 'open') if O.get('pose') == 'open' else pose(*(POSE.get(n) or inspect.signature(globals()[n]).parameters['pose_'].default))
def unstitch(me, n, keep):
    """Takes the arms off at the shoulder so that they can swing. keep: 0 the trunk, -1 | 1 one arm. Returns what is left."""
    import bmesh; B = Torso(limbs(n), WIDE.get(n, 1.0), lite=True); back = lambda q: np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1).astype(float)
    def part(p):   # which arm a point is on, how sure, and how far down the upper arm
        a = np.stack([chain(p, B.A[k], [.158, .132, .115], .05) for k in (-1, 1)]); t = B.t(p); k = a.argmin(0) * 2 - 1; u = np.array([(p - B.A[i][0]) @ (B.A[i][1] - B.A[i][0]) / np.sum((B.A[i][1] - B.A[i][0]) ** 2) for i in (-1, 1)]); return k, a.min(0) - t, np.where(k < 0, u[0], u[1])
    def ok(p):
        k, d, u = part(p); return (d > 0) | (u < .40) if keep == 0 else (k == keep) & (d < .05) & (u > .02)
    out = []
    for o in me:
        nm = o.name.split('.')[0]; c = np.array(o.bound_box); mid = back(c.mean(0)[None])[0]; big = np.ptp(c[:, 0])
        if nm.startswith('neck') or nm in ('trousers', 'static', 'patch', 'collar', 'btn'): use = keep == 0
        elif nm == 'hand' or (o.type == 'CURVES' and big < .85 and min(np.linalg.norm(mid - B.A[i][2]) for i in (-1, 1)) < .45): use = keep == (1 if mid[0] > (B.A[1][2][0] + B.A[-1][2][0]) / 2 else -1)
        elif nm == 'rib' and big < .6: k, d, u = part(mid[None]); use = keep == (int(k[0]) if d[0] < .1 else 0)
        elif o.type == 'CURVES':
            h = o.data; q = np.empty(len(h.points) * 3, 'f4'); h.attributes['position'].data.foreach_get('vector', q); f = np.array([x.first_point_index for x in h.curves]) if len(h.curves) < 4000 else np.arange(len(h.curves)) * (len(h.points) // len(h.curves)); bad = np.nonzero(~ok(back(q.reshape(-1, 3)[f])))[0]; use = len(bad) < len(h.curves)
            if use and len(bad): h.remove_curves(indices=[int(j) for j in bad])
        else:
            v = np.empty(len(o.data.vertices) * 3, 'f4'); (o.data.attributes['rest'].data.foreach_get('vector', v) if 'rest' in o.data.attributes else o.data.vertices.foreach_get('co', v)); g = ok(back(v.reshape(-1, 3))); b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[x for x in b.verts if not g[x.index]], context='VERTS'); b.to_mesh(o.data); b.free(); use = g.any()
        out.append(o) if use else bpy.data.objects.remove(o)
    return out
def shootz(out, near, far):
    """The same exposure again, but every surface glows by how close it is."""
    m = bpy.data.materials.new('z'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); c = N.new('ShaderNodeCameraData'); r = N.new('ShaderNodeMapRange'); e = N.new('ShaderNodeEmission'); o = N.new('ShaderNodeOutputMaterial'); r.inputs['From Min'].default_value, r.inputs['From Max'].default_value = far, near; L.new(c.outputs['View Z Depth'], r.inputs['Value']); L.new(r.outputs[0], e.inputs['Color']); L.new(e.outputs[0], o.inputs[0]); old = {}
    for x in bpy.data.objects:
        if x.type in ('MESH', 'CURVES') and x.visible_camera and len(x.data.materials): old[x] = list(x.data.materials); [x.data.materials.__setitem__(i, m) for i in range(len(x.data.materials))]
    y, r_, v = sc.cycles, sc.render, sc.view_settings; keep = (y.samples, y.use_denoising, r_.resolution_percentage, v.view_transform, v.look, v.exposure, r_.image_settings.color_depth, y.max_bounces); y.samples, y.use_denoising, r_.resolution_percentage, y.max_bounces = 6, False, 25, 0; v.look = 'None'; v.view_transform = 'Raw'; v.exposure = 0; r_.image_settings.color_depth = '16'; shoot(out)
    y.samples, y.use_denoising, r_.resolution_percentage, v.view_transform, v.look, v.exposure, r_.image_settings.color_depth, y.max_bounces = keep
    for x, k in old.items(): [x.data.materials.__setitem__(i, q) for i, q in enumerate(k)]
def layer(n, tag, out, part=None):
    """bg | rail | a friend: everybody is on set and throws light and shadow, only n is exposed.
    part: head | trunk | arm-1 | arm1. views: head turns in degrees, each saved as <out>_<deg>.png with its distance map _z; z=only skips the picture."""
    import stoop; k = set(bpy.data.objects); stoop.build(); S = set(bpy.data.objects) - k; me = []; hd = []; alone = part and part != 'head'   # limbs travel, so nobody else's shadow may stick to them
    if alone: S -= set(stoop.FRONT); [bpy.data.objects.remove(o) for o in list(stoop.FRONT)]
    for w in [n] if alone else O.get('who', 'band,nubi,chuk,bang,yeong,nugu').split(','):
        o = fetch(w, tag if w == n else 'a', SPOT[w])
        if w == n:
            me = list(o)
            if part == 'head': [setattr(x, 'visible_camera', False) for x in me if not x.get('head')]; b = fetch(w, 'a', SPOT[w]) if not any(not x.get('head') for x in me) else []; [bpy.data.objects.remove(x) if x.get('head') or x.type == 'CURVES' else setattr(x, 'visible_camera', False) for x in list(b)]; me = [x for x in me if x.get('head')]
            elif part:   # the head is held up out of the way, so that light reaches the neck
                hd = [x for x in me if x.get('head')]; me = [x for x in me if not x.get('head')]
                if not hd: b = list(fetch(w, 'a', SPOT[w])); hd = [x for x in b if x.get('head') and x.type == 'MESH']; [bpy.data.objects.remove(x) for x in b if x not in hd]
                for x in hd: x.visible_camera = False; x.location.z += .42
                me = unstitch(me, n, dict(trunk=0).get(part) if part == 'trunk' else int(part[3:]))
        else:
            for x in list(o):
                if x.type == 'CURVES' or len(x.data.vertices) < 1200: bpy.data.objects.remove(x)
                else: x.modifiers.clear(); x.visible_camera = False; x.data.materials.clear(); x.data.materials.append(PX.setdefault(w, mat('proxy', TONE[w], rough=.95)))
    px = int(og('px', 1344)); wh = (px, int(px * 9 / 16)); day(CAM['cam'], CAM['look'], CAM['lens'], wh, int(og('spp', 16)), f=og('f', 2.8), turn=og('turn', 2.4)); sc.render.film_transparent = n != 'bg'
    for o in S: o.visible_camera = not alone and ((n == 'bg' and o not in stoop.FRONT) or (n == 'rail' and o in stoop.FRONT))
    sc.render.image_settings.color_mode = 'RGBA'; log('set', n, part or '')
    if not me: shoot(out); return
    at = mathutils.Vector(Y(V(*SPOT[n])[None])[0]); pv = mathutils.Vector((0, -.05, NECK[n])); cam, f = V(*CAM['cam']), norm(V(*CAM['look']) - V(*CAM['cam'])); dist = (V(*SPOT[n]) + V(0, NECK[n], .05) - cam) @ f
    for a in ([float(x) for x in O['views'].split(',')] if 'views' in O else [None]):
        if a is not None:
            R = mathutils.Matrix.Rotation(np.radians(a), 3, 'Z')
            for o in me: o.rotation_euler = (0, 0, np.radians(a)); o.location = at + pv - R @ pv
        bpy.context.view_layer.update(); crop([o.matrix_world @ mathutils.Vector(c) for o in me for c in o.bound_box], wh); q = out if a is None else out.replace('.png', f'_{int(a)}.png')
        if O.get('z') != 'only' and not (a == 0 and og('skip0', 0)): shoot(q)
        shootz(q.replace('.png', '_z.png'), dist - 1.8, dist + 1.8)
if __name__ == '__main__' and sys.argv[1] == 'sign':
    import stoop, felt; felt.wear(); stoop.sign(sys.argv[2]); px = int(og('px', 1500)); day((0, .55, 22), (0, .75, 0), 62, (px, int(px * .56)), int(og('spp', 24)), f=9); sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; shoot(sys.argv[3])
elif __name__ == '__main__' and sys.argv[1] == 'layer':
    n, _, t = sys.argv[2].partition(':'); layer(n, t or 'a', sys.argv[3], O.get('part'))
elif __name__ == '__main__' and sys.argv[1] == 'bake':
    n, _, t = sys.argv[2].partition(':'); bake(n, t or 'a', **(dict(pose_=('open', 'open')) if O.get('pose') == 'open' else dict(pose_=POSE[n]) if n in POSE else {}))
elif __name__ == '__main__' and sys.argv[1] == 'steps':
    sc.cycles.debug_use_compact_bvh = True; import stoop; stoop.build(); log('stoop'); O.get('who') != 'none' and group(); px = int(og('px', 1344)); day((.2, 4.35, 17), (.2, 3.72, 0), 47.8, (px, int(px * 9 / 16)), int(og('spp', 24)), f=og('f', 2.8), turn=og('turn', 2.4)); shoot(sys.argv[2])
elif __name__ == '__main__':
    globals()[sys.argv[1]](); log('built'); px = int(og('px', 640)); y = og('y', 3.3); wallplane(); day((og('cx', 0), y + og('cy', .1), og('z', 11)), (og('tx', 0), y, 0), og('lens', 120), (px, int(px * og('asp', 1))), int(og('spp', 24))); shoot(sys.argv[2])
