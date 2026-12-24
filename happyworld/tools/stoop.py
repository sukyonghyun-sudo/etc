"""The front steps of the street where nobody ever leaves: painted wood, brick, geraniums, a shop that is always open."""
import sys; street = sys.modules.get('street') or sys.modules['__main__']
from cyc import *; from PIL import Image, ImageDraw
cloth, HD, V, tube, join, obj, mat = street.cloth, street.HD, V, tube, join, obj, mat; import random
G = np.random.default_rng(7); PM = {}
def paint(c, wear=.5, scale=.30):
    """House paint over old wood; the scan tells where it has flaked."""
    k = (c, wear, scale)
    if k in PM: return PM[k]
    m = bpy.data.materials.new('paint'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Specular IOR Level'].default_value = .35; a = N.new('ShaderNodeAttribute'); a.attribute_name = 'rest'; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3; L.new(a.outputs['Vector'], mp.inputs['Vector']); T = {}
    for q in ('diff', 'disp', 'rough'): t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{HD}/t/wood_peeling_paint_weathered_{q}.jpg', check_existing=True); t.projection = 'BOX'; t.projection_blend = .2; t.image.colorspace_settings.name = 'sRGB' if q == 'diff' else 'Non-Color'; L.new(mp.outputs[0], t.inputs[0]); T[q] = t
    s = N.new('ShaderNodeSeparateColor'); L.new(T['diff'].outputs[0], s.inputs[0]); d = N.new('ShaderNodeMath'); d.operation = 'SUBTRACT'; L.new(s.outputs[0], d.inputs[0]); L.new(s.outputs[2], d.inputs[1]); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .9; n.inputs['Detail'].default_value = 5; L.new(a.outputs['Vector'], n.inputs['Vector']); nr = N.new('ShaderNodeMapRange'); nr.inputs[1].default_value = .62 - .30 * wear; nr.inputs[2].default_value = .80 - .30 * wear; L.new(n.outputs[0], nr.inputs[0]); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = .05; r.inputs[2].default_value = .14; L.new(d.outputs[0], r.inputs[0]); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(r.outputs[0], mu.inputs[0]); L.new(nr.outputs[0], mu.inputs[1])
    x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L.new(mu.outputs[0], x.inputs[0]); x.inputs[6].default_value = (*c, 1); L.new(T['diff'].outputs[0], x.inputs[7]); n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 3.5; n2.inputs['Detail'].default_value = 8; L.new(a.outputs['Vector'], n2.inputs['Vector']); r2 = N.new('ShaderNodeMapRange'); r2.inputs[1].default_value = .3; r2.inputs[2].default_value = .75; r2.inputs[3].default_value = .72; r2.inputs[4].default_value = 1.1; L.new(n2.outputs[0], r2.inputs[0]); y = N.new('ShaderNodeVectorMath'); y.operation = 'SCALE'; L.new(x.outputs[2], y.inputs[0]); L.new(r2.outputs[0], y.inputs['Scale']); L.new(y.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .55; u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .5; u.inputs['Distance'].default_value = .03; L.new(T['disp'].outputs[0], u.inputs['Height']); L.new(u.outputs[0], b.inputs['Normal']); PM[k] = m; return m
TEAL, PLUM, OCHRE, SAGE = (.090, .190, .165), (.200, .042, .042), (.480, .285, .075), (.150, .230, .170)
def beam(a, b, w, h, mt, up=(0, 1, 0), bev=.02, ext=0):
    """A plank from a to b."""
    a, b = V(*a), V(*b); t = norm(b - a); a, b = a - t * ext, b + t * ext; x = norm(np.cross(V(*up), t)) if abs(t @ V(*up)) < .99 else V(1, 0, 0); y = np.cross(t, x); L = np.linalg.norm(b - a); P = []; o = G.uniform(-40, 40, 3)
    c = np.array([[i, j, k] for i in (-1, 1) for j in (-1, 1) for k in (0, 1)], float); p = a + x * (c[:, :1] * w / 2) + y * (c[:, 1:2] * h / 2) + t * (c[:, 2:] * L); f = [[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]]; m = dict(p=p, n=p * 0, i=np.array(f)); rest = np.stack([c[:, 2] * L, c[:, 1] * h / 2, c[:, 0] * w / 2], 1) + o; q = obj(m, mt, 'beam', cols=False, rest=np.stack([rest[:, 0], rest[:, 1], rest[:, 2]], 1), smooth=False); z = q.modifiers.new('b', 'BEVEL'); z.width = bev; z.segments = 2; return q
def block(lo, hi, mt, bev=.02): lo, hi = V(*lo), V(*hi); c = (lo + hi) / 2; return beam((c[0], c[1], lo[2]), (c[0], c[1], hi[2]), hi[0] - lo[0], hi[1] - lo[1], mt, bev=bev)
def post(x, y0, y1, z, mt, w=.34, capm=None):
    beam((x, y0, z), (x, y1, z), w, w, mt, up=(0, 0, 1)); [block((x - r, y1 + a, z - r), (x + r, y1 + b, z + r), capm or mt) for r, a, b in ((w * .62, 0, .07), (w * .74, .07, .15), (w * .56, .15, .22))]
def rail(a, b, n, h, top, cols, w=.30, bal=.115, lower=True):
    a, b = V(*a), V(*b); beam(a, b, w, .13, top, ext=.05); beam(a - V(0, .12, 0), b - V(0, .12, 0), w * .55, .12, top)
    if lower: beam(a - V(0, h, 0), b - V(0, h, 0), w * .6, .12, top)
    for i in range(n): p = a + (b - a) * ((i + .5) / n); beam(p - V(0, h, 0), p - V(0, .10, 0), bal, bal, cols[i % len(cols)], up=(0, 0, 1), bev=.012)
def quad(p, mt, name='q', uv=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(q) for q in Y(np.array(p, float))], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(name='uv'); [setattr(u.data[i], 'uv', c) for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; r = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); r.data.foreach_set('vector', Y(np.array(p, float)).astype('f4').ravel()); me.materials.append(mt); o = bpy.data.objects.new(name, me); col.objects.link(o); return o
def picture(im, name, emit=0):
    f = f'/tmp/hw_{name}.png' if False else os.path.join(os.environ.get('TMPDIR', '/tmp/claude-0/s/767805560935/scratchpad'), f'hw_{name}.png'); im.save(f); m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f); b = N['Principled BSDF']; b.inputs['Roughness'].default_value = .85; L.new(t.outputs[0], b.inputs['Base Color'])
    if emit: L.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    return m
def drawing(k):
    """Something a child brought in."""
    im = Image.new('RGB', (300, 380), (236, 230, 214)); d = ImageDraw.Draw(im); r = random.Random(k); P = [(196, 60, 48), (52, 110, 170), (226, 168, 40), (84, 140, 74), (150, 84, 160)]
    def wob(pts, c, w=7): d.line([(x + r.uniform(-3, 3), y + r.uniform(-3, 3)) for x, y in pts], fill=c, width=w, joint='curve')
    circ = lambda x, y, a, c, w=7: wob([(x + a * np.cos(t), y + a * np.sin(t)) for t in np.linspace(0, 6.5, 26)], c, w)
    if k % 3 == 0: [(circ(70 + i * 80, 130, 26, P[(i + k) % 5]), wob([(70 + i * 80, 158), (70 + i * 80, 240)], P[(i + k) % 5]), wob([(40 + i * 80, 190), (100 + i * 80, 190)], P[(i + k) % 5])) for i in range(3)]; wob([(20, 300), (280, 300)], P[3], 9)
    elif k % 3 == 1: circ(150, 150, 70, P[2], 12); [wob([(150 + 85 * np.cos(a), 150 + 85 * np.sin(a)), (150 + 125 * np.cos(a), 150 + 125 * np.sin(a))], P[2], 9) for a in np.arange(8) * .785]; [circ(125 + 50 * i, 140, 6, (40, 40, 40)) for i in (0, 1)]; wob([(115, 175), (150, 195), (185, 175)], P[0])
    else: [wob([(40, 60 + i * 34), (r.randint(170, 260), 60 + i * 34)], (90, 84, 80), 4) for i in range(8)]
    return im
def plant(name, at, s=1.0, rz_=0, tint=None):
    f = f'{HD}/m/{name}/{name}.blend'
    with bpy.data.libraries.load(f, link=False) as (a, b): b.objects = a.objects
    ob = [o for o in b.objects if o and o.type == 'MESH']; ob = ob[:1] if len(ob) > 1 and all('LOD' in o.name or name in o.name for o in ob) and not any('pot' in o.name for o in ob) else ob; e = bpy.data.objects.new(name, None); col.objects.link(e)
    for o in ob: col.objects.link(o); o.parent = e
    e.scale = (s,) * 3; e.rotation_euler = (0, 0, rz_); e.location = mathutils.Vector(Y(V(*at)[None])[0]); return e
def geranium(at, r=.55, n=70, heads=7, c=(.62, .030, .035), seed=1):
    """Leaves like small round fans, and red heads."""
    g = np.random.default_rng(seed); at = V(*at); L = []; q = np.linspace(0, 2 * np.pi, 15)[:-1]
    for i in range(n): d = norm(g.normal(0, 1, 3) * V(1, .7, 1) + V(0, .5, .2)); p = at + d * r * g.uniform(.55, 1.0) * V(1.15, .85, 1); s = g.uniform(.09, .17); F = frame(norm(d + g.normal(0, .35, 3))); R_ = s * (1 + .10 * np.cos(q * 7)); v = np.concatenate([[[0, 0, 0]], np.stack([np.cos(q) * R_, np.sin(q) * R_, .22 * R_ + .02 * np.cos(q * 7)], 1)]) @ F.T + p; L.append(dict(p=v, n=v * 0, i=np.array([[0, j + 1, (j + 1) % 14 + 1] for j in range(14)]), c=np.ones((15, 3)) * V(.075, .150, .030) * g.uniform(.6, 1.4)))
    m = normals(join(L)); lm = mat('leaf', attr='col', rough=.55, spec=.3, sss=.1); obj(m, lm, 'leaf'); H = []
    for i in range(heads):
        a = g.uniform(0, 6.28); h = at + V(np.cos(a) * r * g.uniform(.1, .8), r * g.uniform(.85, 1.35), np.sin(a) * r * .7 + .1); obj(tube(np.stack([at, (at + h) / 2 + V(.03, 0, 0), h]), .012, 6), mat('stem', (.10, .16, .04)), 'stem')
        for j in range(26): d = norm(g.normal(0, 1, 3) + V(0, .5, .2)); p = h + d * .115; b = move(sphere(1.0, a=8, b=5), p, frame(d), s=(.045, .045, .014)); b['c'] = np.ones_like(b['p']) * V(*c) * g.uniform(.7, 1.3); H.append(b)
    if H: obj(join(H), mat('petal', attr='col', rough=.6, sss=.2), 'petal')
def pot(at, r=.45, h=.75, c=(.36, .125, .055)):
    t = np.array([[.70, 0], [.74, .02], [.93, .80], [1.06, .80], [1.08, .98], [1.0, 1.0], [.92, .98], [.86, .84]]) * V(r, h); a = np.linspace(0, 2 * np.pi, 49)[:-1]; P = np.concatenate([np.stack([np.cos(a) * q, a * 0 + y, np.sin(a) * q], 1) for q, y in t]) + V(*at); i = []
    for j in range(len(t) - 1):
        for k in range(48): u, v, w, x = j * 48 + k, j * 48 + (k + 1) % 48, (j + 1) * 48 + k, (j + 1) * 48 + (k + 1) % 48; i += [[u, w, v], [v, w, x]]
    m = normals(dict(p=P, n=P * 0, i=np.array(i))); obj(m, paint(c, .15, .5), 'pot', cols=False); d = move(sphere(1.0, a=20, b=6), V(*at) + V(0, h * .86, 0), s=(r * .86, .03, r * .86)); obj(d, mat('soil', (.03, .02, .014)), 'soil', cols=False)
def build():
    Z = -5.0; br = cloth('brick', 'factory_brick', None, .155, 1.0, .08, sheen=0, dirt=.35, spec=.25); quad([(-14, -2, Z), (4.6, -2, Z), (4.6, 14, Z), (-14, 14, Z)], br); stone = cloth('stone', 'peeling_painted_wall', (.32, .30, .27), .2, .5, .03, sheen=0, dirt=.4); quad([(-14, -2.6, 8), (14, -2.6, 8), (14, -2.6, -14), (-14, -2.6, -14)], stone); quad([(4.6, -2, Z), (4.6, -2, -4.0), (4.6, 14, -4.0), (4.6, 14, Z)], br)
    te, pl, oc, sg = paint(TEAL, .55), paint(PLUM, .45), paint(OCHRE, .50), paint(SAGE, .5); wood = paint((.33, .17, .07), .35)
    # landing, steps, door
    block((-12, 3.55, Z), (-1.4, 4.35, -2.7), te); [beam((-12, 4.38, Z + .15 + i * .46), (-1.3, 4.38, Z + .15 + i * .46), .44, .09, oc, up=(0, 1, 0)) for i in range(5)]; block((-12, -2.6, Z), (-1.6, 3.55, -2.95), paint((.13, .20, .17), .5))
    for i in range(6): y = 3.75 - i * .72; x = -1.4 + i * .55; block((x - .9, -2.6, -4.7), (x + .55, y - .1, -2.66 - .02 * i), te if i % 2 else pl); beam((x + .20, y, -4.7), (x + .20, y, -2.5), .80, .10, oc); block((x - .32, -2.6, -2.62 - .012 * i), (x + .55, y - .08, -2.54 - .012 * i), sg if i % 2 else te)
    block((-6.35, 4.4, Z), (-4.05, 11, Z + .16), oc); [block((a, b, Z + .16), (a + .86, b + c, Z + .22), oc, .05) for a in (-6.15, -5.12) for b, c in ((4.8, 1.6), (6.7, 3.2))]; k = move(sphere(.11), V(-4.36, 6.75, Z + .36)); obj(k, mat('brass', (.30, .19, .07), rough=.35, spec=.6), 'knob', cols=False); block((-4.44, 6.45, Z + .16), (-4.28, 7.05, Z + .20), mat('plate', (.10, .07, .04), rough=.5))
    for x, w, m in ((-6.95, .55, te), (-4.0, .22, oc), (-3.75, .85, te)): block((x, 4.4, Z), (x + w, 12, Z + .32), m, .04)
    [beam((-3.65 + i * .16, 4.5, Z + .34), (-3.65 + i * .16, 12, Z + .34), .07, .07, te if i % 2 else sg, up=(0, 0, 1)) for i in range(5)]
    # railings
    cs = [oc, te, pl, oc, sg]; rail((-9.5, 7.25, -2.85), (-6.45, 7.25, -2.85), 9, 2.7, te, cs); post(-6.25, 3.6, 7.55, -2.85, pl, .42); rail((-6.05, 7.25, -2.85), (-3.05, 4.35, -1.7), 9, 2.55, te, cs); post(-2.85, -2, 4.35, -1.65, te, .46)
    rail((-3.0, 6.75, -4.45), (-1.55, 6.75, -4.45), 5, 2.4, te, cs); post(-1.35, 3.0, 7.25, -4.4, pl, .40); rail((-1.15, 6.85, -4.4), (2.15, 3.75, -3.0), 10, 2.5, te, cs); post(2.35, -2, 4.05, -2.95, te, .46)
    # window with a curtain that never moves
    dark = mat('dark', (.010, .012, .014), rough=.15, spec=.6, coat=.8); block((-.35, 5.0, Z), (1.75, 12, Z + .06), dark); [block((x, 5.0, Z), (x + w, 12, Z + .22), te, .03) for x, w in ((-.55, .28), (1.55, .28), (.62, .10))]; block((-.75, 4.75, Z), (2.05, 5.05, Z + .42), te, .03); block((-.35, 7.2, Z), (1.75, 7.42, Z + .20), te)
    c = np.linspace(0, 1, 90); u, v = np.meshgrid(c, np.linspace(0, 1, 6)); [obj(normals(dict(p=np.stack([(a + (b - a) * u).ravel(), (5.05 + 7 * v).ravel(), (Z + .075 + .02 * np.sin(u * 60)).ravel()], 1), n=np.zeros((540, 3)), i=quads(6, 90))), mat('lace', (.36, .34, .29), rough=.9), 'lace', cols=False) for a, b in ((-.30, .18), (1.05, 1.52))]
    block((-.55, 4.05, Z + .10), (2.0, 4.62, Z + .85), oc, .03); geranium((.05, 4.80, Z + .5), .50, 80, 6, (.62, .10, .14), 3); geranium((1.2, 4.82, Z + .5), .55, 90, 7, (.62, .10, .14), 4); geranium((1.95, 4.35, Z + .55), .42, 60, 1, (.6, .1, .14), 5)
    # notice board
    b = (2.55, 4.85, 4.45, 6.95); block((b[0], b[1], Z), (b[2], b[3], Z + .10), cloth('cork', 'jersey_melange', (.33, .20, .10), .8, .4, con=.5, sheen=0)); [block(l, h, wood, .03) for l, h in (((b[0] - .12, b[1] - .12, Z), (b[2] + .12, b[1] + .06, Z + .26)), ((b[0] - .12, b[3] - .06, Z), (b[2] + .12, b[3] + .14, Z + .26)), ((b[0] - .12, b[1], Z), (b[0] + .07, b[3], Z + .26)), ((b[2] - .07, b[1], Z), (b[2] + .12, b[3], Z + .26)), (((b[0] + b[2]) / 2 - .06, b[1], Z), ((b[0] + b[2]) / 2 + .06, b[3], Z + .24)))]
    for i, (x, y, w, a) in enumerate(((2.72, 6.0, .55, .03), (2.70, 5.05, .58, -.04), (3.12, 5.55, .30, .06), (3.70, 6.05, .56, -.03), (3.62, 5.42, .42, .05), (3.98, 5.0, .38, -.22))): h = w * 1.27; q = np.array([(0, 0), (w, 0), (w, h), (0, h)]) @ rz(a)[:2, :2].T; quad([(x + e, y + f, Z + .13 + .012 * i) for e, f in q], picture(drawing(i), f'd{i}'))
    # the shop
    z = -4.2; block((4.55, -2.6, Z), (5.05, 12, z + .25), oc, .04); [beam((4.65 + i * .15, -2, z + .27), (4.65 + i * .15, 12, z + .27), .06, .06, paint((.52, .36, .13), .5), up=(0, 0, 1)) for i in range(3)]; block((5.05, -2.6, z - .1), (11, 3.05, z + .08), te); [block((a, .4, z + .08), (a + 1.2, 2.7, z + .15), sg, .04) for a in (6.6, 8.0, 9.4)]; block((5.05, 3.0, z - .1), (11, 3.25, z + .30), te, .03); block((5.05, 7.55, z - .1), (11, 7.95, z + .25), te, .03); [block((a, 3.2, z - .1), (a + w, 7.6, z + .18), te, .03) for a, w in ((5.05, .22), (6.35, .26), (8.25, .16), (10.2, .2))]; block((5.27, -2, z - .30), (6.35, 7.6, z - .22), pl)
    block((4.9, 7.9, z - .2), (12, 12, z + .1), paint((.30, .20, .10), .4)); warm = mat('shopwall', (.16, .095, .045), rough=.9); block((5, -2, -8.0), (12, 9, -7.9), warm); block((5, 2.8, -8), (12, 3.0, z), wood); r = random.Random(4)
    for y in (3.4, 4.5, 5.6, 6.6):
        block((6.6, y - .08, -7.9), (11, y, -7.0), wood); x = 6.7
        while x < 10.8: w = r.uniform(.10, .26); h = r.uniform(.45, .85); block((x, y, -7.7), (x + w, y + h, -7.2), mat('bk', [(.40, .10, .07), (.10, .22, .30), (.50, .36, .10), (.14, .26, .14), (.5, .45, .36)][r.randint(0, 4)], rough=.7), .01); x += w + r.choice((.01, .01, .3))
    l = bpy.data.lights.new('shop', 'AREA'); l.size = 3; l.energy = 210; l.color = (1, .76, .48); o = bpy.data.objects.new('shop', l); col.objects.link(o); o.location = Y(V(8.2, 8.0, -5.6)[None])[0]
    t = np.linspace(0, 1, 12); [quad([(6.7 + 3.4 * a - .13, 7.1 - .5 * np.sin(np.pi * a), z - .15), (6.7 + 3.4 * a + .01, 6.76 - .5 * np.sin(np.pi * a), z - .15), (6.7 + 3.4 * a + .01, 6.76 - .5 * np.sin(np.pi * a), z - .15), (6.7 + 3.4 * a + .13, 7.1 - .5 * np.sin(np.pi * a), z - .15)], mat('flag', [(.50, .12, .10), (.46, .33, .08), (.10, .26, .30), (.42, .38, .30)][i % 4], rough=.8)) for i, a in enumerate(t)]
    gl = mat('glass', (1, 1, 1), rough=.02, spec=.5); gl.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = 1; gl.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.05
    # awning
    aw = Image.new('RGB', (800, 200), (214, 200, 168)); d = ImageDraw.Draw(aw); [d.rectangle([i * 80, 0, i * 80 + 38, 200], fill=(188, 160, 108)) for i in range(10)]; am = picture(aw, 'awn'); quad([(5.4, 8.0, -1.9), (12, 8.0, -1.9), (12, 10.2, z), (5.4, 10.2, z)], am); n = 22; [quad([(5.4 + .3 * i, 7.62 - .0, -1.88), (5.7 + .3 * i, 7.62, -1.88), (5.7 + .3 * i, 8.02, -1.9), (5.4 + .3 * i, 8.02, -1.9)], mat('val', (.60, .52, .38) if i % 2 else (.44, .32, .15), rough=.9)) for i in range(n)]
    # pots
    pot((-2.35, 4.45, -3.2), .55, .95); geranium((-2.35, 5.75, -3.2), .72, 150, 8, seed=8); pot((-7.0, .1, -.6), .75, 1.25); geranium((-7.0, 1.95, -.6), .85, 160, 6, (.70, .22, .26), 9); pot((-5.25, -.9, .4), .5, .8); geranium((-5.2, .45, .4), .62, 120, 4, (.6, .2, .25), 11); geranium((2.9, 3.35, -4.2), .60, 170, 0, seed=12); geranium((3.7, 3.1, -4.3), .5, 130, 0, seed=13); pot((7.6, 1.5, -2.9), .42, .6, (.20, .15, .13)); geranium((7.6, 2.45, -2.9), .5, 100, 5, (.40, .12, .30), 14); geranium((9.2, 2.6, -2.9), .6, 120, 9, (.60, .33, .05), 15); block((8.4, 1.3, -3.4), (10.3, 2.3, -2.4), wood)
    global FRONT; k = set(bpy.data.objects)   # the rail in front, where the hands go
    post(-.62, -2.6, .62, 2.35, te, .62); rail((-.30, .92, 2.30), (7.6, 2.92, 1.55), 24, 2.4, oc, [pl, oc, sg, pl, te], w=.42, bal=.17); beam((4.05, -2, 1.88), (4.05, 1.86, 1.88), .40, .40, pl, up=(0, 0, 1))
    FRONT = set(bpy.data.objects) - k

def sign(font):
    """The name of the show, on the board that comes down from above."""
    te, oc, pl, cr = paint((.055, .150, .135), .45), paint((.56, .30, .055), .35), paint((.26, .045, .040), .4), paint((.72, .60, .38), .3)
    block((-5.0, -2.05, -.25), (5.0, 2.05, 0), te, .05); [block(a, b, oc, .04) for a, b in (((-5.2, 1.95, -.32), (5.2, 2.2, .14)), ((-5.2, -2.2, -.32), (5.2, -1.95, .14)), ((-5.2, -2.2, -.32), (-4.95, 2.2, .14)), ((4.95, -2.2, -.32), (5.2, 2.2, .14)))]
    f = bpy.data.fonts.load(font); g = np.random.default_rng(5); M = [cr, oc, cr, pl2 := paint((.50, .10, .07), .3)]
    for row, (txt, size, y, sp) in enumerate((('SMILE!', 2.20, .42, 1.42), ("WE'RE LIVE", 1.60, -1.27, 1.02))):
        n = len(txt); w = [(.55 if c == ' ' else .36 if c == "'" else .62 if c in 'I!' else 1.20 if c in 'WM' else 1) * sp for c in txt]; x = -sum(w) / 2
        for i, c in enumerate(txt):
            if c != ' ':
                t = bpy.data.curves.new('t', 'FONT'); t.body = c; t.font = f; t.size = size; t.extrude = .11; t.bevel_depth = .022; t.bevel_resolution = 2; t.align_x = 'CENTER'; o = bpy.data.objects.new('t', t); col.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); v = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', v); r = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); r.data.foreach_set('vector', v + np.tile(g.uniform(-9, 9, 3).astype('f4'), len(me.vertices))); me.materials.clear(); me.materials.append((M[3] if i > 5 else M[0]) if row else M[(i * 3) % 4]); q = bpy.data.objects.new('t', me); col.objects.link(q); q.rotation_euler = (np.pi / 2, float(g.normal(0, .045)), 0); q.location = (x + w[i] / 2, -.13, y - size * .30 + .28 + float(g.normal(0, .03)))
            x += w[i]
    sc_ = mat('screw', (.30, .22, .12), rough=.35, spec=.6); [obj(move(sphere(.085), V(x, y, .15), s=(1, 1, .5)), sc_, 'screw', cols=False) for x in (-5.07, 5.07) for y in (-2.07, 2.07)]
    q = [(-4.72, -1.72), (4.72, -1.72), (4.72, 1.72), (-4.72, 1.72), (-4.72, -1.72)]   # sewn on, all the way round
    for (ax, ay), (bx, by) in zip(q, q[1:]):
        n = int(np.hypot(bx - ax, by - ay) / .30)
        for j in range(n): t = np.linspace((j + .24) / n, (j + .76) / n, 6); obj(tube(np.stack([V(ax + (bx - ax) * u, ay + (by - ay) * u + g.normal(0, .004), .012 + .022 * np.sin(np.pi * k / 5)) for k, u in enumerate(t)]), .024, 8), cr, 'stitch', cols=False)
    rope = paint((.40, .30, .18), .1); [obj(tube(np.stack([V(x + .03 * np.sin(k * 40), 2.1 + 7 * k, -.1) for k in np.linspace(0, 1, 60)]), .06, 10), rope, 'rope', cols=False) for x in (-3.7, 3.7)]
