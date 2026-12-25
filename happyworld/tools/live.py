"""The living stage. Turns the photographed puppets into real models that a browser can hold up and move.
python tools/live.py look <out>        light, film and cloth: lut.png, env, cloth/*.png, nap.png
python tools/live.py yarn <who> <out>  strands of that friend's hair, photographed one by one
python tools/live.py pup <who> <out>   the friend: skin, clothes, bones, hair guides
python tools/live.py set <out>         the front steps with the light of the day painted on"""
from street import *
import sew
from PIL import Image
import json, zlib, base64, glob
from mathutils.bvhtree import BVHTree
OUT = sys.argv[-1]; back = lambda q: np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1).astype(float)
KEYS = ['nap', 'jersey_melange', 'ribbed_corduroy', 'denim_fabric_05', 'knitted_fleece', 'wool_boucle', 'polar_fleece']
def pixels(path, raw=True):
    im = bpy.data.images.load(path); im.colorspace_settings.name = 'Non-Color' if raw else 'sRGB'; a = np.empty(im.size[0] * im.size[1] * 4, 'f4'); im.pixels.foreach_get(a); w, h = im.size; bpy.data.images.remove(im); return a.reshape(h, w, 4)[::-1]
def raw_render(wh, spp, out, denoise=False):
    r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = wh; r.film_transparent = True; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.image_settings.color_mode = 'RGBA'; sc.view_settings.view_transform = 'Raw' if False else 'Standard'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0; y = sc.cycles; y.samples = spp; y.use_adaptive_sampling = False; y.use_denoising = denoise; y.max_bounces = 4; y.pixel_filter_type = 'BLACKMAN_HARRIS'; sc.cycles_curves.shape = 'RIBBONS'; r.threads_mode = 'FIXED'; r.threads = 4; shoot(out); return pixels(out)
def ortho(at, look, scale, up='Y'):
    k = bpy.data.cameras.new('c'); k.type = 'ORTHO'; k.ortho_scale = scale; o = bpy.data.objects.new('c', k); col.objects.link(o); q = lambda v: mathutils.Vector(Y(V(*v)[None])[0]); o.location = q(at); o.rotation_euler = (q(look) - q(at)).to_track_quat('-Z', 'Y').to_euler(); sc.camera = o
def world(c=1.0): w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (c, c, c, 1); return w
def glow(vec):   # everything shows where it is
    m = bpy.data.materials.new('z'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); g = N.new('ShaderNodeNewGeometry'); e = N.new('ShaderNodeEmission'); o = N.new('ShaderNodeOutputMaterial'); L.new(g.outputs[vec], e.inputs['Color']); L.new(e.outputs[0], o.inputs[0])
    for x in bpy.data.objects:
        if x.type in ('MESH', 'CURVES') and len(x.data.materials): x.data.materials[0] = m
def tile(a, n, m):   # crossfades the margin so the edges meet
    h, w = a.shape[:2]; o = a[:n, :n].copy(); k = (np.arange(m) + .5)[:, None] / m; k = k * k * (3 - 2 * k)
    k = k[..., None] if a.ndim == 3 else k; o[:m] = a[:m, :n] * k + a[n:n + m, :n] * (1 - k); s = a.copy(); s[:m] = a[:m] * k + a[n:n + m] * (1 - k); s = s[:n]; k = np.swapaxes(k, 0, 1); o = s[:, :n].copy(); o[:, :m] = s[:, :m] * k + s[:, n:n + m] * (1 - k); return o
u8 = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype('u1')
def cloths(out):
    from scipy.ndimage import zoom
    for k in KEYS[1:]:
        d = Image.open(f'{HD}/t/{k}_diff.jpg').convert('RGB'); a = np.asarray(d, float) / 255; l = (a ** 2.2) @ [.21, .72, .07]; l = l / l.mean(); h = np.asarray(Image.open(f'{HD}/t/{k}_disp.jpg').convert('L').resize(d.size), float) / 255; f = lambda x: np.asarray(Image.fromarray(x.astype('f4')).resize((1024, 1024), Image.BOX)); l, h = f(l), f(h); lo, hi = np.percentile(h, (.2, 99.8)); Image.fromarray(np.concatenate([u8(np.sqrt(l / 3)), u8((h - lo) / (hi - lo))], 1)).save(f'{out}/{k}.webp', quality=84, method=6); log(k, round(hi - lo, 3)); META['span'][k] = float(hi - lo)
    Image.open(f'{HD}/t/wool_boucle_diff.jpg').convert('RGB').resize((1024, 1024), Image.BOX).save(f'{out}/c_boucle.webp', quality=86, method=6); a = np.asarray(Image.open(f'{TEX}/print_c.webp').convert('RGB').resize((1024, 1024), Image.BOX)); Image.fromarray(a).save(f'{out}/c_print.webp', quality=86, method=6)
def nap_tile(out, T=.5, n=768):
    m = int(n * .22); W = T * (n + m) / n; g = 24; x, y = np.meshgrid(np.linspace(-.06, W + .06, g), np.linspace(-.06, W + .06, g)); p = np.stack([x.ravel(), y.ravel(), x.ravel() * 0], 1); f = dict(p=p, n=np.tile(V(0, 0, 1), (g * g, 1)), i=quads(g, g)); f['c'] = np.ones_like(p) * .5; f = f if np.cross(p[f['i'][0, 1]] - p[f['i'][0, 0]], p[f['i'][0, 2]] - p[f['i'][0, 0]])[2] > 0 else dict(f, i=f['i'][:, ::-1]); fib = mat('fib', attr='col', rough=.9, spec=.0); obj(f, mat('b', attr='col', rough=1, spec=0), 'flat'); nap(f, 300000, .0125, .00085, fib)
    ortho((W / 2, W / 2, 3), (W / 2, W / 2, 0), W); world(); a = raw_render((n + m, n + m), 96, f'{out}/nap_c.exr')[..., :3].mean(-1); glow('Position'); z = raw_render((n + m, n + m), 24, f'{out}/nap_z.exr')[..., :3]; z = -z[..., 1] if abs(z[..., 1]).max() < .1 else z[..., 2]
    log('nap', a.mean(), np.percentile(a, (1, 50, 99)), 'z', np.percentile(z, (0, 1, 50, 99, 100))); a, z = tile(a, n, m), tile(z, n, m); lo, hi = np.percentile(z, (.5, 99.7)); META['nap'] = dict(T=T, lo=float(lo), hi=float(hi), mean=float(a.mean() / .5)); META['span']['nap'] = float(hi - lo); o = np.concatenate([u8(np.sqrt(a / a.mean() / 3)), u8((z - lo) / (hi - lo))], 1); o = Image.fromarray(o).resize((2048, 1024), Image.LANCZOS); o.save(f'{out}/nap.webp', quality=88, method=6)
def light(out):
    a = pixels(f'{HD}/h/braustuble_alley.hdr')[..., :3].astype(float); H, W = a.shape[:2]; f = 4; a = a[:H // f * f, :W // f * f].reshape(H // f, f, W // f, f, 3).mean((1, 3)); H, W = a.shape[:2]
    def env(d):   # d: our y-up directions -> what the world node shows there
        b = np.stack([d[..., 0], -d[..., 2], d[..., 1]], -1); t = 2.4; x = b[..., 0] * np.cos(t) - b[..., 1] * np.sin(t); y = b[..., 0] * np.sin(t) + b[..., 1] * np.cos(t); u = (-np.arctan2(y, x) / (2 * np.pi) + .5) % 1; v = np.arctan2(b[..., 2], np.hypot(x, y)) / np.pi + .5; return a[np.clip(((1 - v) * H).astype(int), 0, H - 1), np.clip((u * W).astype(int), 0, W - 1)]
    def dirs(w, h): p, t = np.meshgrid((np.arange(w) + .5) / w * 2 * np.pi, (np.arange(h) + .5) / h * np.pi); return np.stack([np.sin(t) * np.sin(p), np.cos(t), np.sin(t) * np.cos(p)], -1), np.sin(t)
    D, s = dirs(256, 128); E = env(D); w = (s / s.sum())[..., None] * 4 * np.pi; x, y, z = D[..., 0], D[..., 1], D[..., 2]; B = [np.full_like(x, .282095), .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)]; A = [np.pi] + [2.094395] * 3 + [.785398] * 5; META['sh'] = [[float(c) for c in (E * w * b[..., None]).sum((0, 1)) * k] for b, k in zip(B, A)]   # irradiance
    d1, s1 = dirs(64, 32); L = d1.reshape(-1, 3); S_ = D.reshape(-1, 3); R = E.reshape(-1, 3) * (s / s.sum()).reshape(-1, 1); lv = [env(dirs(128, 64)[0])]
    for k in (220, 40, 9): W_ = np.maximum(L @ S_.T, 0) ** k; lv.append(((W_ @ R) / (W_ @ (s / s.sum()).reshape(-1, 1))).reshape(32, 64, 3))
    META['env'] = [dict(w=q.shape[1], h=q.shape[0], d=base64.b64encode(np.ascontiguousarray(q.astype('f2')).tobytes()).decode()) for q in lv]; Image.fromarray(u8(lv[0] ** .45)).save(f'{out}/env.png')
    # what the key light really delivers, measured on a white card, and the film's own colour curve
    [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; day((0, 0, 0), (.2, 3.72, 0), 50, (32, 32), 8); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'CAMERA']; sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0; n = norm(V(-7, 11, 9) - V(.2, 3.72, 0)); F = frame(n); c = V(.2, 3.72, 0); p = np.array([[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]]) @ F.T + c; q = dict(p=p, n=p * 0 + n, i=np.array([[0, 1, 2], [0, 2, 3]]), c=np.ones((4, 3))); obj(q, mat('card', (1, 1, 1), rough=1, spec=0), 'card', cols=False); ortho(c + n * 3, c, .5); k = raw_render((32, 32), 256, f'{out}/card.exr'); META['key'] = [float(v) for v in k[8:24, 8:24, :3].mean((0, 1))]; META['keypos'] = [-7, 11, 9]; log('key', META['key'])
    N = 32; g = np.linspace(0, 1, N); b, gr, r = np.meshgrid(g, g, g, indexing='ij'); e = lambda t: 2 ** (t * 16 - 10); px = np.stack([e(r), e(gr), e(b), np.ones_like(r)], -1); px = px.transpose(1, 0, 2, 3).reshape(N, N * N, 4)   # rows: green, columns: blue blocks of red
    im = bpy.data.images.new('lut', N * N, N, float_buffer=True); im.colorspace_settings.name = 'Linear Rec.709'; im.pixels.foreach_set(px.astype('f4').ravel()); v = sc.view_settings; v.view_transform = 'AgX'; v.look = 'AgX - Medium High Contrast'; v.exposure = .5; r_ = sc.render.image_settings; r_.file_format = 'PNG'; r_.color_mode = 'RGB'; r_.color_depth = '8'; sc.render.dither_intensity = 0; im.save_render(f'{out}/lut.png', scene=sc); L_ = np.asarray(Image.open(f'{out}/lut.png'))[::-1]; Image.fromarray(L_).save(f'{out}/lut.webp', lossless=True); log('lut', L_.shape, L_[16, 16 * 32 + 16], L_[31, 1023], L_[0, 0])
# ================================================================ the friends
class Got(Exception): pass
def plan(n):
    """What the head was cut from, without cutting it again."""
    import inspect, street; I = inspect.signature(Puppet.__init__); G_ = {}
    def spy(s, *a, **k): b_ = I.bind(s, *a, **k); b_.apply_defaults(); G_.update(b_.arguments); raise Got
    keep = Puppet.__init__; Puppet.__init__ = spy
    try: globals()[n]()
    except Got: pass
    Puppet.__init__ = keep; g = G_; H = Mup((0, 0, 0), w=g['w'], h=g['h'], d=g['d'], jowl=g['jowl'], my=g['my'], mw=g['mw'], rise=g['rise'], D=g['D'], eye=(g['ex'], g['ey'], g['er']), nose=g['nose'], ny=g['ny'], cheek=g['cheek'], lump=g['lump'], lip=.055, zb=-.18)
    return H, V(*g['C']), ry(g['yaw']) @ rx(g['nod']) @ rz(g['roll']), g
def arrays(me):
    me.calc_loop_triangles(); n = len(me.vertices); p = np.empty(n * 3, 'f4'); me.vertices.foreach_get('co', p); i = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('vertices', i); o = dict(p=back(p.reshape(-1, 3)), i=i.reshape(-1, 3))
    for k, w in (('rest', 3), ('col', 4), ('st', 1)):
        a = me.attributes.get(k)
        if a is None: continue
        v = np.empty(n * w, 'f4'); a.data.foreach_get({3: 'vector', 4: 'color', 1: 'value'}[w], v); v = v.reshape(-1, w).astype(float); o[k] = back(v) if k == 'rest' else v[:, :3] if k == 'col' else v[:, 0]
    return compact(o)
def compact(o):
    u, inv = np.unique(o['i'], return_inverse=True); return {k: (inv.reshape(-1, 3) if k == 'i' else v[u]) for k, v in o.items()}
def vnorm(p, i): f = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); n = np.zeros_like(p); [np.add.at(n, i[:, k], f) for k in range(3)]; return norm(n)
def slim(o, tris, rim=0):
    """Fewer triangles, the same shape: dye, grain and shading are looked up on the original."""
    n0 = vnorm(o['p'], o['i']); p = o['p'] + n0 * rim; me = bpy.data.meshes.new('t'); me.from_pydata([tuple(q) for q in Y(p)], [], [tuple(int(v) for v in t) for t in o['i']]); x = bpy.data.objects.new('t', me); col.objects.link(x)
    if len(o['i']) > tris: d = x.modifiers.new('d', 'DECIMATE'); d.ratio = tris / len(o['i'])
    if rim: z = x.modifiers.new('r', 'SOLIDIFY'); z.thickness = rim; z.offset = -1; z.use_rim_only = True
    e = x.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = arrays(e.to_mesh()); e.to_mesh_clear(); T = BVHTree.FromPolygons([tuple(v) for v in p], [tuple(int(v) for v in t) for t in o['i']]); hit = [T.find_nearest(tuple(v)) for v in q['p']]; f = np.array([h[2] for h in hit]); c = np.array([tuple(h[0]) for h in hit]); t = o['i'][f]; a, b, d_ = (p[t[:, k]] for k in range(3)); v0, v1, v2 = b - a, d_ - a, c - a; d00, d01, d11, d20, d21 = [(r * s_).sum(1) for r, s_ in ((v0, v0), (v0, v1), (v1, v1), (v2, v0), (v2, v1))]; den = np.maximum(d00 * d11 - d01 * d01, 1e-12); v = (d11 * d20 - d01 * d21) / den; w = (d00 * d21 - d01 * d20) / den; W = np.clip(np.stack([1 - v - w, v, w], 1), 0, 1); W /= W.sum(1, keepdims=True); bpy.data.objects.remove(x)
    for k in ('rest', 'col', 'st'):
        if k in o: q[k] = (o[k][t] * (W if o[k].ndim == 1 else W[..., None])).sum(1)
    q['n'] = norm((n0[t] * W[..., None]).sum(1)) if not rim else None
    if rim: far = np.linalg.norm(q['p'] - c, axis=1) > rim * .5; m = vnorm(q['p'], q['i']); q['n'] = np.where(far[:, None], m, norm((n0[t] * W[..., None]).sum(1)))
    return q
def stuff(m):
    """Reads the dye, the weave and the finish back out of a photographic material."""
    N = m.node_tree.nodes; b = N.get('Principled BSDF'); g = lambda k: b.inputs[k].default_value; o = dict(name=m.name.split('.')[0], rough=round(g('Roughness'), 3), spec=round(g('Specular IOR Level'), 3), metal=g('Metallic'), coat=round(g('Coat Weight'), 3), sheen=round(g('Sheen Weight'), 3), sss=round(g('Subsurface Weight'), 3), base=[round(v, 4) for v in g('Base Color')[:3]], linked=b.inputs['Base Color'].is_linked)
    for x in N:
        if x.type == 'TEX_IMAGE' and x.image: f = os.path.basename(x.image.filepath); (o.update(cloth=f.rsplit('_', 1)[0]) if f.endswith(('_diff.jpg',)) else o.update(cloth='print') if 'print_c' in f else 0)
        if x.type == 'MAPPING': o['scale'] = round(x.inputs['Scale'].default_value[0], 4)
        if x.type == 'BUMP': o['bump'] = round(x.inputs['Strength'].default_value * x.inputs['Distance'].default_value, 5)
        if x.type == 'MATH' and x.operation == 'POWER': o['con'] = round(x.inputs[1].default_value, 3)
        if x.type == 'VECT_MATH' and x.operation == 'SCALE' and not x.inputs[0].is_linked: o['tint'] = [round(v, 4) for v in x.inputs[0].default_value]
        if x.type == 'VALTORGB': o['bands'] = [[round(e.position, 4), *[round(v, 4) for v in e.color[:3]]] for e in x.color_ramp.elements]
        if x.type == 'ATTRIBUTE' and x.attribute_name == 'col': o['dyed'] = 1
    return o
WANT = dict(garment=7600, static=2600, neck=1000, hand=1500, collar=1000, btn=90, rib=700, patch=220, trousers=1300, strap=500, cable=700)
def strands(o, k, at=None):
    """Bundles of fibres back into the strands they were spun from."""
    h = o.data; N = len(h.curves); K = len(h.points) // N; q = np.empty(len(h.points) * 3, 'f4'); h.attributes['position'].data.foreach_get('vector', q); P = back(q).reshape(N // k, k, K, 3).mean(1) if False else back(q.reshape(-1, 3)).reshape(N // k, k, K, 3).mean(1); a = h.attributes.get('col'); c = None
    if a is not None: c = np.empty(N * 4, 'f4'); a.data.foreach_get('color', c); c = c.reshape(N // k, k, 4)[..., :3].mean(1)
    return (P if at is None else at(P)), c
def resample(P, n):
    d = np.concatenate([np.zeros((len(P), 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1); o = np.empty((len(P), n, 3))
    for i in range(len(P)): t = np.linspace(0, d[i, -1], n); o[i] = np.stack([np.interp(t, d[i], P[i, :, k]) for k in range(3)], 1)
    return o, d[:, -1]
YARN = dict(oks=(20, 12), dani=(20, 12), bang=(23, 9), band=(28, 9), nubi=(23, 11), nugu=(32, 10), chuk=(70, 8), yeong=(120, 30))
FELT = dict(cap=1.0, ribbon=.30, rose=.35, pupil=.20); DYE = dict(bang=(.300, .085, .042), band=(.022, .045, .175), nubi=(.022, .245, .310), chuk=(.30, .27, .25), yeong=(.70, .385, .085), nugu=(.215, .085, .330), dani=(.014, .028, .095), oks=(.50, .47, .55))
THREAD = dict(cord=(.66, .43, .13), denim=(.60, .27, .055), floral=(.72, .62, .46), polo=(.13, .30, .16), tee=(.70, .68, .62), blouse=(.70, .58, .46), crepe=(.72, .64, .52), stripes=(.70, .62, .50), plaid=(.10, .08, .07), melton=(.10, .125, .17), scrap=(.50, .040, .035)); KNIT = ('sweater', 'cardi', 'jumper')
def strap(p, body):   # six points round, all along: the same strap, cut with a straight blade
    from scipy.ndimage import gaussian_filter1d as gf
    k = len(p) // 6; q = p.reshape(k, 6, 3); m = gf(q.mean(1), 1.3, axis=0, mode='nearest'); m = m + norm(grad(body, m)) * np.maximum(.112 - body(m), 0)[:, None]; m = gf(m, .8, axis=0, mode='nearest'); t = norm(np.gradient(m, axis=0)); x = gf(q[:, 3] - q[:, 2], 2.5, axis=0, mode='nearest'); x = norm(x - t * (x * t).sum(1, keepdims=True)); s_ = norm(np.cross(x, t)); s_ = s_ * np.sign((s_ * (q[:, 2] - q[:, 0])).sum(1, keepdims=True)); w, h = .068, .022; return np.stack([m + x * w * a + s_ * h * b for a, b in ((-1, -.5), (-1, .3), (-.8, .6), (.8, .6), (1, .3), (1, -.5))], 1).reshape(-1, 3)
def needle(a, mn, nm, th, thread, cloth_, n):
    """Every open edge of a garment is finished by hand: a knitted band, or a hem with a line of stitches."""
    out = []
    for j, L in enumerate(sew.loops(a['i'])):
        P = a['p'][L]; T = sew.arc(P)[1]; y = P[:, 1].mean()
        if T < .5: continue
        if mn in KNIT:
            if np.abs(P[:, 0]).min() > .55: continue   # the cuffs have theirs
            if mn == 'sweater' and y > 2.2: continue
            z = sew.border(a, L, th * .5, .056, th * .5 + .010); out.append(dict(z, m=np.full(len(z['p']), cloth_), st=np.full(len(z['p']), .2), rest=z['p'] * V(1, 1, 1), col=np.ones_like(z['p']))); continue
        if mn not in THREAD or nm == 'static' and mn == 'tee' and y < 2.2: continue
        for off in ((.034, .066) if mn == 'denim' and nm != 'static' else (.040,)):
            P, N = sew.edge(a, L, off, th + .0015); z = sew.line(P, N, seed=j + 7 * len(out), part=lambda q: (q[:, 1] > .66) if nm == 'static' else np.ones(len(q), bool))
            if z is not None: out.append(dict(z, m=np.full(len(z['p']), thread(THREAD[mn]))))
    return out
def dress(z, nm, c, weigh, k):   # it moves with the cloth it is sewn to
    m = len(z['p']); w = weigh(z['p'], nm, c); b = np.argsort(-w, 1)[:, :4]; w = np.take_along_axis(w, b, 1); return dict(dict(st=np.zeros(m), rest=np.zeros((m, 3)), col=np.ones((m, 3))), **z, fur=np.zeros(m), w=w / w.sum(1, keepdims=True), b=b, head=False)
def close_up(q, H, g, n, parts, thread):
    """The seams of the head, none of them across the face: from the corners of the mouth to the ears, and round the back."""
    from scipy.spatial import cKDTree
    my, zf = H.my, H.zf; sk = V(*g['skin']); tc = thread(np.clip(sk * V(.50, .42, .42), .012, 1)); out = []; zc = zf * .52; y0 = my + H.rise * .9 + .01; mw = H.mw
    dart = lambda sd: (lambda p: p[:, 1] - (y0 - .02 + .20 * np.maximum(zc - p[:, 2], 0) - .16 * np.maximum(zc - p[:, 2], 0) ** 2), lambda p: ss(.02, .10, zc - p[:, 2]) * ss(-.50, -.36, p[:, 2]) * ss(.25, .35, p[:, 0] * sd))
    rear = (lambda p: p[:, 2] + .30 - .10 * p[:, 1], lambda p: ss(-.86, -.70, p[:, 1]) * ss(.12, .22, np.abs(p[:, 0]) + np.maximum(p[:, 1], 0)))
    if 'fur' not in q: q['fur'] = np.ones(len(q['p']))
    keep = q['p'].copy()
    for (f, e), key in ((dart(-1), lambda p: p[:, 2]), (dart(1), lambda p: p[:, 2]), (rear, lambda p: np.arctan2(p[:, 0], p[:, 1] + .001) % 6.283)):
        q, L = sew.seam(q, f, lambda p: e(p) * (1 - np.clip(H.inside(p) * 4, 0, 1)))
        if len(L) < 6: log('no seam', len(L)); continue
        p = q['p'][L]; o = np.argsort(key(p)); p, N = p[o], q['n'][L][o]; d = np.r_[True, np.linalg.norm(np.diff(p, axis=0), axis=1) > 1e-4]; p, N = p[d], N[d]; cut = np.nonzero(np.linalg.norm(np.diff(p, axis=0), axis=1) > .25)[0]
        for a_, b_ in zip(np.r_[0, cut + 1], np.r_[cut + 1, len(p)]):
            if b_ - a_ < 4: continue
            P, M_ = p[a_:b_], norm(N[a_:b_]); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; s = np.arange(.02, t[-1] - .01, .047); I = lambda A: np.stack([np.interp(s, t, A[:, k]) for k in range(3)], 1); c, m = I(P), norm(I(M_)); r = np.random.default_rng(len(out)); T = norm(np.gradient(c, axis=0)) if len(c) > 2 else None
            if T is None: continue
            x = norm(np.cross(m, T)); w = r.uniform(.017, .024, (len(c), 1)); k = r.normal(0, .010, (len(c), 1)); A, B = c - x * w - T * k, c + x * w + T * k; up = .0125; t2 = norm(B - A); out.append(sew.loaf(A + m * up, B + m * up, m, t2, np.cross(m, t2), .0050, .0060))   # short stitches straight across
    # the nose is whipped on
    r, sx, sy = g['nose']; a = np.linspace(0, 6.283, 27)[:-1] + .1; R_ = np.random.default_rng(3); ring = lambda k: onto(H.shell, H.noseat + np.stack([np.cos(a) * r * sx * k, np.sin(a) * r * sy * k, a * 0 + .02], 1), 14); A, B = ring(1.10), ring(.90); N = norm(grad(H.shell, A)); A = A + N * .010 + R_.normal(0, .003, A.shape); B = B + N * .022; t = norm(B - A); out.append(sew.loaf(A, B, N, t, np.cross(N, t), .0052, .0062))
    T = cKDTree(q['p'])
    for z in out: m = len(z['p']); j = T.query(z['p'])[1]; parts.append(dict(z, st=np.zeros(m), rest=np.zeros((m, 3)), col=np.ones((m, 3)), m=np.full(m, tc), fur=np.zeros(m), w=q['w'][j], b=q['b'][j], head=True))
    return q
def thumb(H, p, ang):
    """How far the thumb takes each point: exactly as far as closes the mouth there, so the corners meet instead of folding over."""
    J = H.jaw(p); g = np.clip((p[:, 2] - H.zb) / (H.zf - H.zb), 0, 1.25); up, lo = H.lens(p[:, 0] / (.62 + .38 * np.minimum(g, 1))); ym = H.my + .02; q = g ** .85; U, L = ym + (up - ym) * q, ym + (lo - ym) * q; r = np.maximum(p[:, 2] - H.zb, .06); need = np.clip((np.arctan2(U - ym, r) - np.arctan2(L - ym, r)) / ang * (1.02 + .08 * ss(.6, .95, np.abs(p[:, 0]) / H.mw)), 0, 1); need = need + (1 - need) * ss(.02, .42, L - p[:, 1]); return J * np.where(p[:, 2] > H.zb + .10, need, 1 - (1 - need) * ss(.0, .10, p[:, 2] - H.zb))
def pup(n, out):
    from scipy.spatial import cKDTree
    H, C, R, g = plan(n); un = lambda q: (q - C) @ R; H_, B_ = [], []; B = Torso(pose('open', 'open'), WIDE.get(n, 1.0) if n != 'bang' else 1.0, lite=True); mats = {}; parts = []; fibres = []; spots = []; brow_ = []; lids_ = []
    def mid(m): s_ = stuff(m); k = json.dumps(s_, sort_keys=True); return mats.setdefault(k, len(mats))
    kw = dict(link=False); thread = lambda c, r=.8: mats.setdefault(json.dumps(dict(name='thread', rough=r, spec=.25, metal=0, coat=0, sheen=0, sss=0, base=[round(v, 4) for v in c], linked=False), sort_keys=True), len(mats))
    for tag in 'ao':
        with bpy.data.libraries.load(f'{BL}/{n}_{tag}.blend', **kw) as (x, y): y.objects = x.objects
        for o in y.objects:
            if (tag == 'a') != bool(o.get('head')): continue
            (H_ if tag == 'a' else B_).append(o); col.objects.link(o)
    ex = set(bpy.data.objects); tr = dict(bang=(.16, .105, .050), nubi=(.050, .095, .180), yeong=(.30, .10, .11))
    if n in tr: trousers(tr[n]); B_ += list(set(bpy.data.objects) - ex)
    piv = V(0, H.my + .02, H.zb); shutang = float(np.arctan2(H.D * 1.02, H.zf - H.zb)); lid = .62 * g['er']
    skins = sorted([o for o in H_ if o.type == 'MESH'], key=lambda o: -len(o.data.vertices))[:2]; a, b_ = [arrays(o.data) for o in skins]; a, b_ = [dict(p=q['rest'], rest=q['rest'], col=q['col'], i=q['i']) for q in ((a, b_) if len(a['i']) > len(b_['i']) else (b_, a))]; sk = [o for o in skins if o.data.materials[0].name.startswith('fleece')][0]; T_ = cKDTree(a['p']); dd, jj = T_.query(b_['p']); same = dd < 1e-5; ix = np.where(same, jj, len(a['p']) + np.cumsum(~same) - 1); hd_ = {k: np.concatenate([a[k], b_[k][~same]]) for k in ('p', 'rest', 'col')}; hd_['i'] = np.concatenate([a['i'], ix[b_['i']]]); q = slim(hd_, 13500); J = thumb(H, q['p'], shutang); g_ = H.gape(q['p']); st_ = np.asarray(H.inside(q['p']), float); lx = np.abs(q['p'][st_ > .5, 0]).max(); st_ = st_ * (1 - ss(.86, .94, np.abs(q['p'][:, 0]) / lx)); q.update(st=st_, m=np.full(len(q['p']), mid(sk.data.materials[0])), fur=1 - .75 * ss(.05, 0, g_) * (1 - ss(.74, .88, np.abs(q['p'][:, 0]) / lx)), w=np.stack([1 - J, J], 1), b=np.tile([2, 3], (len(J), 1)), head=True); q = close_up(q, H, g, n, parts, thread); parts.append(q)
    for o in H_:
        if o in skins: continue
        if o.type != 'MESH': fibres.append(o); continue
        a = arrays(o.data); a['p'] = a['rest'].copy(); mt = o.data.materials[0]; nm = mt.name.split('.')[0]; k = len(a['i'])
        if nm == 'freck': spots.append([*map(float, a['p'].mean(0)), float(np.ptp(a['p'][:, 0]) * .5)]); continue   # freckles are dyed into the cloth
        if nm == 'cap': a['p'] = a['p'] - norm(grad(H.shell, a['p'])) * (.026 * (H.shell(a['p']) > .012))[:, None]
        T = {'fleece': max(320, int(k * .22)) if k < 9000 else 9000, 'mouth': 2400 if k > 6000 else 1100, 'eye': 2300, 'pupil': 900, 'cap': 1200, 'ribbon': 260, 'freck': 24, 'tweed': 2400, 'rose': 60}.get(nm, k); q = slim(a, T); J = thumb(H, q['p'], shutang) if len(a['p']) > 9000 or nm == 'mouth' and k > 6000 else np.full(len(q['p']), 1.0 if nm == 'mouth' else 0.0)
        fur = np.zeros(len(q['p']))
        if nm == 'fleece':
            fur[:] = 1
            if k > 30000: s_ = H.gape(q['p']); fur *= 1 - .75 * ss(.05, 0, s_)
        if nm in FELT:   # nothing on a puppet is bare: what holds the hair is brushed fleece of the same dye, small things are cut from felt
            c = V(*mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]); c = V(*DYE[n]) * .62 if nm == 'cap' else V(.011, .010, .012) if nm == 'pupil' else c; q['col'] = np.ones_like(q['p']) * c * (1 + .10 * noise(q['p'], 6, 3))[:, None]; fur[:] = FELT[nm]; q['rest'] = q['p'].copy(); mt = sk.data.materials[0]; q['st'] = np.zeros(len(q['p']))
        if nm == 'pupil':   # a round of black felt, cut out by hand and glued on: it has a thickness and its edge is not perfect
            o_ = q['p'].mean(0); v_ = q['p'] - o_; a_ = np.arctan2(v_[:, 1], v_[:, 0]); l_ = np.linalg.norm(v_, axis=1); l_ = l_ / l_.max(); q['p'] = o_ + v_ * (1 + l_ * (.012 * np.sin(a_ * 3 + len(parts)) + .010 * np.sin(a_ * 7 + 2 * len(parts))))[:, None] + q['n'] * (.013 * ss(1.0, .90, l_))[:, None]; q['n'] = vnorm(q['p'], q['i']); q['rest'] = q['p'].copy()
        if nm == 'mouth' and k > 6000: w_ = ss(.78, .96, np.abs(q['p'][:, 0]) / np.abs(q['p'][:, 0]).max()); q['p'] = q['p'] * np.stack([1 - .07 * w_, w_ * 0 + 1, w_ * 0 + 1], 1) - V(0, 0, 1) * (.07 * w_)[:, None]   # the lining stops short of the corners, where the fleece is folded in
        near = min(np.linalg.norm(q['p'].mean(0) - V(*e[0])) / e[1] for e in H.E.values())
        if nm == 'fleece' and k == 504: fur[:] = .45; brow_.append(dict(p=q['p'].copy(), n=q['n'].copy(), c=q['col'].mean(0))); q['col'] = q['col'] * .6; q['p'] = q['p'] - norm(grad(H.shell, q['p'])) * .012   # the backing; the brow itself is sewn on in tufts below
        elif nm == 'fleece' and k < 6000 and near < 1.0: fur[:] = .22; lids_.append(len(parts))   # a lid is shaved: its edge has to stay a clean fold
        q.update(m=np.full(len(q['p']), mid(mt)), fur=fur, w=np.stack([1 - J, J], 1), b=np.tile([2, 3], (len(J), 1)), head=True); parts.append(q)
    for o in fibres:   # lashes: a fringe of black felt, each one snipped to a point
        if o.data.materials[0].name.split('.')[0] != 'pupil': continue
        P, _ = strands(o, 1, un); r_ = np.random.default_rng(5)
        for a_ in P:
            t_ = np.linspace(0, 1, 6); a_ = np.stack([np.interp(t_, np.linspace(0, 1, len(a_)), a_[:, c_]) for c_ in range(3)], 1); T_l = norm(np.gradient(a_, axis=0)); S_ = norm(np.cross(T_l, V(0, 0, 1))); U_ = np.cross(S_, T_l); w_ = (.019 * r_.uniform(.85, 1.15) * (1 - t_ ** 1.5) + .0035)[:, None]; h_ = .006
            p_ = np.stack([a_ + S_ * w_ + U_ * h_, a_ - S_ * w_ + U_ * h_, a_ - S_ * w_ - U_ * h_, a_ + S_ * w_ - U_ * h_], 1).reshape(-1, 3); i_ = [[4 * j + c_, 4 * j + (c_ + 1) % 4, 4 * j + 4 + (c_ + 1) % 4] for j in range(5) for c_ in range(4)] + [[4 * j + c_, 4 * j + 4 + (c_ + 1) % 4, 4 * j + 4 + c_] for j in range(5) for c_ in range(4)] + [[20, 21, 22], [20, 22, 23]]; i_ = np.array(i_); i_ = i_ if np.einsum('ij,ij->i', np.cross(p_[i_[:, 1]] - p_[i_[:, 0]], p_[i_[:, 2]] - p_[i_[:, 0]]), p_[i_].mean(1) - a_.mean(0)).sum() > 0 else i_[:, ::-1]
            m_ = len(p_); parts.append(dict(p=p_, n=vnorm(p_, i_), i=i_, rest=p_.copy(), col=np.ones((m_, 3)) * V(.011, .010, .012), st=np.zeros(m_), m=np.full(m_, mid(sk.data.materials[0])), fur=np.full(m_, .16), w=np.tile([1., 0.], (m_, 1)), b=np.tile([2, 3], (m_, 1)), head=True))
    trim = [q for q in parts[1:] if len(q['p']) < 2400 and np.abs(q['p'][:, 2]).max() > 0 and min(np.linalg.norm(q['p'].mean(0) - V(*e[0])) / e[1] for e in H.E.values()) < 2.2]   # eyes, lids and brows
    if trim:   # whoever sews a puppet clips the pile short around the eyes, or the face disappears in it
        d_, _ = cKDTree(np.concatenate([q['p'] for q in trim])).query(parts[0]['p']); parts[0]['fur'] = parts[0]['fur'] * (.30 + .70 * ss(.02, .15, d_))
    log('head', sum(len(q['i']) for q in parts))
    def weigh(q, nm, c):   # bone 12 is the head as the body sees it
        m = len(q); y = q[:, 1]; W = np.zeros((m, 17)); ch = ss(.55, 1.95, y)
        if nm == 'trousers': W[:, 1] = ss(.75, 1.3, y) * .25; W[:, 0] = 1 - W[:, 1]; return W
        if nm == 'neck': h = ss(2.42, 3.02, y); W[:, 12] = h; W[:, 1] = 1 - h; return W
        if nm == 'hand': W[:, 6 if c[0] < 0 else 9] = 1; return W
        if nm in ('btn', 'patch', 'collar', 'strap') or nm == 'rib' and abs(c[0]) < .3: W[:, 1] = ch; W[:, 0] = 1 - ch; return W
        W[:, 1] = ch; W[:, 0] = 1 - ch; t = B.t(q)
        for s_, k in ((-1, 4), (1, 7)):
            sh, el, wr = B.A[s_]; d = el - sh; L = np.linalg.norm(d); d = d / L; a = np.minimum(cap(q, sh, el, .158, .132), cap(q, el, wr, .132, .115)); u = (q - sh) @ d; arm = ss(.10, -.10, a - t) * ss(-.24, .28, u) * (q[:, 0] * s_ > 0); arm = np.maximum(arm, (nm == 'rib') * (q[:, 0] * s_ > .3)); e = norm(norm(el - sh) + norm(wr - el)); f = ss(-.20, .20, (q - el) @ e); h = ss(-.02, .10, (q - wr) @ norm(wr - el)) * .7; tri = lambda x: (np.maximum(1 - 2 * x, 0), 1 - np.abs(2 * x - 1), np.maximum(2 * x - 1, 0)); a0, a1, a2 = tri(arm); f0, f1, f2 = tri(f); j = 13 if k == 4 else 15; W *= a0[:, None]; W[:, j] += a1; W[:, k] += a2 * f0; W[:, j + 1] += a2 * f1; W[:, k + 1] += a2 * f2 * (1 - h); W[:, k + 2] += a2 * f2 * h   # 13-16: bones that turn half way, so a bent sleeve keeps its thickness
        return W
    for o in B_:
        nm = o.name.split('.')[0]
        if o.type != 'MESH':
            if nm == 'st': fibres.append(o)
            continue
        th = next((z.thickness for z in o.modifiers if z.type == 'SOLIDIFY'), 0); big = nm not in WANT
        if nm == 'patch':   # a pocket is cut along a ruler
            from scipy.ndimage import gaussian_filter as gf; v = np.empty(len(o.data.vertices) * 3, 'f4'); o.data.vertices.foreach_get('co', v); r = int(round(len(o.data.vertices) ** .5)); v = v.reshape(r, r, 3); f_ = lambda x: np.stack([gf(x[..., c_], 3, mode='nearest') for c_ in range(3)], -1); u_ = np.linspace(0, 1, r); lin = np.stack([np.polynomial.polynomial.polyval2d(*np.meshgrid(u_, u_, indexing='ij'), np.linalg.lstsq(np.stack([a_ ** i_ * b_ ** j_ for i_ in range(3) for j_ in range(3) for a_, b_ in [[z.ravel() for z in np.meshgrid(u_, u_, indexing='ij')]]], 1), v[..., c_].ravel(), rcond=None)[0].reshape(3, 3)) for c_ in range(3)], -1); drop = v[..., 2] - f_(v)[..., 2]; v = lin; o.data.vertices.foreach_set('co', v.astype('f4').ravel()); o.data.update(); tk = next((z.thickness for z in o.modifiers if z.type == 'SOLIDIFY'), .014); g3 = back(v.reshape(-1, 3)).reshape(r, r, 3); nn = np.cross(np.gradient(g3, axis=1), np.gradient(g3, axis=0)); nn = norm(nn * np.sign(nn[..., 2:].mean())); ring = np.concatenate([g3[1, 1:-1], g3[2:-1, -2], g3[-2, 1:-2][::-1], g3[2:-2, 1][::-1]]); rn = np.concatenate([nn[1, 1:-1], nn[2:-1, -2], nn[-2, 1:-2][::-1], nn[2:-2, 1][::-1]]); mn = o.data.materials[0].name.split('.')[0]; z_ = sew.line(ring + rn * (tk + .0035), rn, seed=len(parts)) if mn in THREAD and np.ptp(ring[:, 0]) > .15 and np.ptp(ring[:, 1]) > .15 else None
            if z_ is not None: parts.append(dress(dict(z_, m=np.full(len(z_['p']), thread(THREAD[mn]))), nm, back(v.reshape(-1, 3)).mean(0), weigh, len(parts)))
        if nm == 'patch': bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); a = arrays(e.to_mesh()); e.to_mesh_clear(); th = 0
        elif nm == 'strap': a = arrays(o.data); a['p'] = strap(a['p'], B.t)
        else: a = arrays(o.data)
        mn = o.data.materials[0].name.split('.')[0]; sewn = nm in ('static', 'collar') or big
        if sewn:
            if mn == 'stripes' and big: y = a['p'][:, 1]; x = np.abs(a['p'][:, 0]); a['i'] = a['i'][~((y < 1.35) & (x < .72))[a['i']].all(1)]
            a = sew.tidy(a, .05 if nm == 'collar' else .085)
        if nm == 'neck':   # it stops under the floor of the open mouth
            u_ = un(a['p']); g_ = np.clip((u_[:, 2] - H.zb) / (H.zf - H.zb), 0, 1.25); lo_ = H.lens(u_[:, 0])[1]; ym_ = H.my + .02; top = np.where(u_[:, 2] > H.zb, ym_ + (lo_ - ym_) * g_ ** .85, ym_) - .11; u_[:, 1] = np.minimum(u_[:, 1], top); a['p'] = u_ @ R.T + C
            y = a['p'][:, 1]; a['p'] = a['p'] * np.stack([1 - .30 * ss(2.70, 2.48, y), y * 0 + 1, 1 - .30 * ss(2.70, 2.48, y)], 1)   # the sleeve of the neck tapers away inside the collar
        if nm == 'rib' and abs(a['p'][:, 0].mean()) < .2:   # and the neckband lies outside it
            q_ = a['p']; r_ = np.hypot(q_[:, 0], q_[:, 2]); an = np.arctan2(q_[:, 2], q_[:, 0]); b_ = ((an + np.pi) / 6.2832 * 48).astype(int) % 48; mid_ = np.array([r_[b_ == k_].mean() if (b_ == k_).any() else r_.mean() for k_ in range(48)]); want = np.maximum(mid_[b_], .325); a['p'] = np.stack([np.cos(an) * (r_ + want - mid_[b_]), 2.565 + (q_[:, 1] - q_[:, 1].mean()) * 1.15, np.sin(an) * (r_ + want - mid_[b_])], 1)
        c = a['p'].mean(0); q = slim(a, WANT['garment' if big else nm] * (3 if nm == 'rib' and abs(c[0]) < .3 else 1), th); w = weigh(q['p'], nm, c); k = np.argsort(-w, 1)[:, :4]; w = np.take_along_axis(w, k, 1); mt = o.data.materials[0]; q.update(m=np.full(len(q['p']), mid(mt)), fur=np.full(len(q['p']), float(mt.name.startswith('fleece'))), w=w / w.sum(1, keepdims=True), b=k, head=False); parts.append(q)
        if big and mn in ('sweater', 'stripes'):   # stripes run round the body, and round each sleeve
            z_ = a['rest']; per = .40 if mn == 'sweater' else .20; tr_ = z_[:, 1] / per + (.22 if mn == 'sweater' else 0) - (4 if mn == 'sweater' else 9); on = B.a(z_) < B.t(z_); ar_ = np.zeros(len(z_))
            for sd_ in (-1, 1): sh, el, wr = B.A[sd_]; d1, d2 = norm(el - sh), norm(wr - el); L1 = np.linalg.norm(el - sh); f_ = ss(-.10, .10, (z_ - el) @ norm(d1 + d2)); w_ = z_[:, 0] * sd_ > 0; ar_[w_] = (((z_ - sh) @ d1) * (1 - f_) + (L1 + (z_ - el) @ d2) * f_)[w_] / per + .30
            a['st'] = np.where(on, ar_, tr_)
        if big and mn in ('sweater', 'stripes'):   # the sleeve is set in with a corded seam
            for z in sew.cord(a, lambda q: B.t(q) - B.a(q), th): parts.append(dress(dict(z, m=np.full(len(z['p']), mid(mt)), st=np.full(len(z['p']), .2), rest=z['p']), nm, c, weigh, len(parts)))
        if sewn: parts += [dress(z, nm, c, weigh, len(parts)) for z in needle(a, mn, nm, th, thread, mid(mt), n)]
    log('body', sum(len(q['i']) for q in parts))
    # how open to the sky every point is, hair included
    world(); sc.render.engine = 'CYCLES'; sc.cycles.samples = 320; sc.world.light_settings.distance = 1.4; sc.render.threads_mode = 'FIXED'; sc.render.threads = 4; sc.render.bake.target = 'VERTEX_COLORS'; sc.cycles_curves.shape = 'RIBBONS'
    for x in list(bpy.data.objects): x.hide_render = not (x in H_ and x.type == 'CURVES')
    for hd in (True, False):
        P_ = [q for q in parts if q['head'] == hd]; k = np.cumsum([0] + [len(q['p']) for q in P_]); p = np.concatenate([q['p'] for q in P_]); p = p @ R.T + C if hd else p; me = bpy.data.meshes.new('ao'); me.from_pydata([tuple(v) for v in Y(p)], [], [tuple(int(v) for v in t) for q, s_ in zip(P_, k) for t in q['i'] + s_]); me.update(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); a = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = a; me.materials.append(mat('w')); x = bpy.data.objects.new('ao', me); col.objects.link(x); bpy.context.view_layer.objects.active = x; [z.select_set(False) for z in bpy.context.selected_objects]; x.select_set(True); bpy.ops.object.bake(type='AO'); v = np.empty(len(p) * 4, 'f4'); me.color_attributes['ao'].data.foreach_get('color', v); v = v.reshape(-1, 4)[:, 0]; [q.update(ao=v[s_:e]) for q, s_, e in zip(P_, k[:-1], k[1:])]; bpy.data.objects.remove(x)
        for x in H_: x.hide_render = True
    log('sky', [round(float(np.mean(q['ao'])), 2) for q in parts][:8])
    for q in parts:   # the same shade next door
        i = q['i']; e = np.concatenate([i[:, [0, 1]], i[:, [1, 2]], i[:, [2, 0]]]); a = q['ao'].astype(float)
        for _ in range(2 if len(i) > 300 else 0): s_ = a * 2; c = np.full(len(a), 2.0); [(np.add.at(s_, e[:, u], a[e[:, 1 - u]]), np.add.at(c, e[:, u], 1)) for u in (0, 1)]; a = s_ / c
        q['ao'] = a
    # hair
    G_, CO, HW, BN, TY = [], [], [], [], []; K = YARN[n][1]
    def put(P, c, hw, bone, ty): Q, L = resample(P, K); G_.append(Q); CO.append(np.broadcast_to(c, (len(Q), 3)).astype(float)); HW.append(np.broadcast_to(np.asarray(hw, float), (len(Q),))); BN.append(np.full(len(Q), bone)); TY.append(np.full(len(Q), ty))
    base = lambda o: V(*o.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]); wig_ = []
    hw = dict(bang=.0365, band=.0400, nubi=.0310, nugu=.0480, chuk=.046, yeong=.036, dani=.040, oks=.036)[n]; META['hw'] = hw
    for o in fibres:
        mn = o.data.materials[0].name.split('.')[0]; N = len(o.data.curves); k_ = len(o.data.points) // N
        if mn == 'fib' or mn == 'yarn' and k_ == 4: continue
        if mn == 'ot': continue   # sewn again above, along the straightened edges
        if mn == 'pupil': continue   # felt, above
        if mn == 'w1': P, c = strands(o, 1, un); r_ = np.random.default_rng(1); s_ = r_.permutation(len(P))[:len(P) // 3]; put(P[s_], V(.36, .33, .305) * r_.uniform(.65, 1.15, (len(s_), 1)), .024, 2, 0); continue
        k = YARN[n][0] if mn != 'gold' or N > 9000 else 7
        if mn == 'gold' and N > 9000:   # every curl is four ends of soft yarn that do not quite agree
            q = np.empty(len(o.data.points) * 3, 'f4'); o.data.attributes['position'].data.foreach_get('vector', q); F_ = un(back(q.reshape(-1, 3))).reshape(N // k, k, k_, 3).mean(1); r_ = np.random.default_rng(4); J_ = 4; t_ = np.linspace(0, 1, k_)[None, :, None]; F_ = np.repeat(F_, J_, 0); m_ = len(F_); of = r_.normal(0, 1, (m_, 1, 3)) * .020 * (.6 + .9 * t_); ph = r_.uniform(0, 6.28, (m_, 1)) + t_[..., 0] * r_.uniform(16, 30, (m_, 1)); F_ = F_ + of + np.stack([np.cos(ph), .3 * np.sin(ph * .7), np.sin(ph)], -1) * .012; put(F_, V(.70, .385, .085) * r_.uniform(.62, 1.12, (m_, 1)), r_.uniform(.029, .037, m_), 2, 0); wig_.append(F_); continue
            q = np.empty(len(o.data.points) * 3, 'f4'); o.data.attributes['position'].data.foreach_get('vector', q); F_ = un(back(q.reshape(-1, 3))).reshape(N // k, k, k_, 3); md = F_.mean(1, keepdims=True); of = (F_ - md).mean(2); an = np.argsort(np.arctan2(of[..., 1], of[..., 0]), 1); F_ = np.take_along_axis(F_, an[..., None, None], 1).reshape(N // k * 5, k // 5, k_, 3).mean(1); r_ = np.random.default_rng(4); md = np.repeat(md[:, 0], 5, 0); t_ = np.linspace(0, 1, k_)[None, :, None]; F_ = md + (F_ - md) * 1.35 + r_.normal(0, .016, (len(F_), 1, 3)) * (.3 + t_); b = np.full(len(F_), 2); put(F_, base(o) * r_.uniform(.52, 1.0, (len(F_), 1)), r_.uniform(.012, .021, len(F_)), 2, 0); wig_.append(F_); continue
        P, c = strands(o, k, un); c = base(o) if c is None else c
        if n == 'chuk': r_ = np.random.default_rng(6); P = np.repeat(P, 3, 0); m_ = len(P); t_ = np.linspace(0, 1, P.shape[1])[None]; ph = r_.uniform(0, 6.28, (m_, 1)) + t_ * r_.uniform(7, 15, (m_, 1)); P = P + np.stack([np.cos(ph), np.sin(ph * .8), np.sin(ph)], -1) * (.022 * (.3 + t_))[..., None] + r_.normal(0, .016, (m_, 1, 3)); c = V(.42, .39, .36) * r_.uniform(.62, 1.15, (m_, 1)); put(P, c, r_.uniform(.030, .040, m_), 2, 0); wig_.append(P); continue   # sheep's wool, teased into locks
        b = np.full(len(P), 2)
        if n == 'nubi' and np.abs(P[:, 0, 0]).mean() > .75: b[:] = 10 if P[:, 0, 0].mean() < 0 else 11
        for v in np.unique(b): put(P[b == v], c if np.ndim(c) == 1 else c[b == v], hw * (1 if k > 14 else .8), v, 0)
        wig_.append(P)
    for j, z in enumerate(brow_):   # a brow is short ends of the wig's own yarn, sewn down in rows and brushed outwards
        r_ = np.random.default_rng(40 + j); o_ = z['p'].mean(0); sd = np.sign(o_[0]); _, _, ax = np.linalg.svd((z['p'] - o_) * V(1, 1, .2), full_matrices=False); ax = ax[0] * np.sign(ax[0][0] * sd); up_ = norm(np.cross(V(0, 0, 1), ax)); up_ = up_ * np.sign(up_[1]); half = np.abs((z['p'] - o_) @ ax).max(); tall_ = np.abs((z['p'] - o_) @ up_).max(); m = 84
        a_ = np.linspace(-1, 1, m) + r_.normal(0, .03, m); b_ = np.tile([-.55, .05, .6], m)[:m] + r_.normal(0, .10, m); taper = np.sqrt(np.clip(1 - np.abs(a_) ** 2.4, .05, 1)); Q0 = onto(H.shell, o_ + ax * (a_ * half * .92)[:, None] + up_ * (b_ * tall_ * .72 * taper)[:, None], 20); N = norm(grad(H.shell, Q0)); D_ = norm(ax * (.62 + .25 * a_)[:, None] + N * .55 + up_ * (.10 + .5 * b_)[:, None] + r_.normal(0, .12, (m, 3))); l_ = (.090 * r_.uniform(.8, 1.15, m) * (.7 + .3 * taper))[:, None]; t_ = np.linspace(0, 1, 6); P = np.stack([Q0 + N * .010 + D_ * l_ * t - (N * .034 + V(0, .012, 0)) * t * t for t in t_], 1); put(P, z['c'] * 1.15 * r_.uniform(.78, 1.2, (m, 1)), r_.uniform(.0155, .0190, m), 2, 0)
    r_ = np.random.default_rng(12)
    if n == 'nubi':   # yarn sewn down along the parting and drawn over to the bunches
        m = 520; sd = np.where(r_.random(m) < .5, -1, 1); a = r_.uniform(.45, 2.7, m); Q = np.stack([sd * r_.uniform(.0, .05, m), np.sin(a) * .95, np.cos(a) * .85 - .05], 1); Q = onto(H.shell, Q, 30); ok = (Q[:, 1] > .60 - 1.4 * np.maximum(.05 - Q[:, 2], 0)) & (Q[:, 1] > -.2); Q, sd = Q[ok], sd[ok]; to = np.stack([sd * .84, sd * 0 + .52, sd * 0 - .05], 1); u = np.linspace(0, 1, 24)[None, :, None]; P = Q[:, None] * (1 - u) + to[:, None] * u; sh = P.shape; P = onto(H.shell, P.reshape(-1, 3) * 1.25, 30); P = P + norm(grad(H.shell, P)) * (.026 + .016 * np.repeat(r_.random(sh[0]), sh[1]))[:, None]; P = P.reshape(sh); C_ = V(.022, .245, .310); put(P, C_ * r_.uniform(.72, 1.25, (len(P), 1)), hw * .9, 2, 0); wig_.append(P)
    if n == 'yeong':   # drawn from the parting across the brow, so that no cap shows
        m = 420; Q = np.stack([r_.uniform(-.44, .40, m), r_.uniform(.50, .86, m), np.full(m, .8)], 1); Q = onto(H.shell, Q, 30); sd = np.where(Q[:, 0] > -.05, 1, -1); to = np.stack([sd * r_.uniform(.70, .86, m), r_.uniform(.05, .45, m), r_.uniform(.10, .42, m)], 1); u = np.linspace(0, 1, K)[None, :, None]; P = Q[:, None] * (1 - u) + to[:, None] * u; sh = P.shape; P = onto(H.shell, P.reshape(-1, 3) * 1.2, 24); P = (P + norm(grad(H.shell, P)) * (.045 + .055 * np.repeat(r_.random(m), K) * np.sin(np.tile(u[0, :, 0], m) * 2.6))[:, None]).reshape(sh); ph = r_.uniform(0, 6.28, (m, 1)) + u[..., 0] * r_.uniform(14, 26, (m, 1)); P = P + np.stack([.4 * np.cos(ph), np.sin(ph), np.cos(ph)], -1) * .022 * np.minimum(u * 4, 1); put(P, V(.70, .385, .085) * r_.uniform(.62, 1.12, (m, 1)), r_.uniform(.029, .037, m), 2, 0); wig_.append(P)
    Q = np.concatenate(G_); CO, HW, BN, TY = map(np.concatenate, (CO, HW, BN, TY)); al = np.concatenate([w.reshape(-1, 3) for w in wig_]); T = cKDTree(al); hd = BN >= 2; ao = np.ones(Q.shape[:2]); p = Q[hd].reshape(-1, 3); D = norm(np.random.default_rng(2).normal(0, 1, (22, 3))); occ = np.zeros(len(p)); W_ = np.zeros(len(p)); o_ = norm(p - V(0, .1, -.05)); dn = len(al) / 1000
    for d in D:
        w = np.maximum((o_ @ d) + .35, 0) * (1 + .5 * d[1]); s_ = np.zeros(len(p))
        for t in (.06, .13, .22, .34): q = p + d * t; s_ += np.minimum(T.query_ball_point(q, .055, return_length=True) / dn, 3.0) + 9 * (H.shell(q) < -.02)
        occ += w * np.exp(-s_ * .30); W_ += w
    ao[hd] = (occ / W_).reshape(ao[hd].shape); log('hair', Q.shape, 'ao', np.percentile(ao[hd], (5, 50, 95)).round(2))
    # pack
    V_ = {k: np.concatenate([q[k] if k in q else np.zeros((len(q['p']), 3) if k in ('rest', 'col') else len(q['p'])) + (1 if k == 'col' else 0) for q in parts]) for k in ('p', 'n', 'rest', 'col', 'st', 'm', 'fur', 'ao')}; off = np.cumsum([0] + [len(q['p']) for q in parts]); idx = np.concatenate([q['i'] + o_ for q, o_ in zip(parts, off)]); bare = lambda p: np.min([np.linalg.norm(p - V(*e[0]), axis=1) / e[1] for e in H.E.values()] + [np.linalg.norm(p - H.noseat, axis=1) / (g['nose'][0] * max(g['nose'][1:]) * .8)], axis=0) > 1.9; hid = np.concatenate([(q['ao'] < .11) & bare(q['p']) & (q['p'][:, 1] > .05) if q['head'] else np.zeros(len(q['p']), bool) for q in parts]); pile = (V_['fur'] > .03) & ~hid & (V_['st'] * V_['fur'] < .7); fz = pile[idx].any(1); idx = np.concatenate([idx[fz], idx[~fz]]); nf = int(fz.sum()) * 3;   # no pile where hair or lips hide it
    q16 = lambda a, s_: np.clip(np.round(a / s_ * 32767), -32767, 32767).astype('<i2'); m = len(V_['p']); buf = np.zeros(m, dtype=[('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]); buf['p'] = q16(V_['p'], 4); buf['st'] = q16(V_['st'], 8); buf['r'] = q16(V_['rest'], 4); buf['fur'] = q16(V_['fur'], 1); buf['n'] = np.round(V_['n'] * 127); buf['m'] = V_['m']; buf['c'] = u8(np.sqrt(np.clip(V_['col'], 0, 1))); buf['ao'] = u8(V_['ao'])
    pad = lambda a: np.pad(a, ((0, 0), (0, 4 - a.shape[1]))); buf['b'] = np.concatenate([pad(q['b']) for q in parts]); w = np.concatenate([pad(q['w']) for q in parts]); wi = np.floor(w * 255).astype(int); wi[np.arange(m), w.argmax(1)] += 255 - wi.sum(1); buf['w'] = wi
    hs = np.concatenate([q16(Q, 4), q16(ao[..., None], 1)], 2); hc = np.concatenate([u8(np.sqrt(np.clip(CO, 0, 1))), u8(HW[:, None] / .064)], 1); hb = np.stack([BN, TY], 1).astype('u1'); z = lambda a: base64.b64encode(zlib.compress(np.ascontiguousarray(a).tobytes(), 9)[2:-4]).decode()
    J = dict(name=n, spots=spots, jowl=g['jowl'], verts=m, tris=len(idx), fur=nf, strands=len(Q), knots=K, mats=[json.loads(k) for k in mats], C=C.tolist(), jaw=dict(piv=piv.tolist(), ang=shutang), eye=[[*map(float, e[0]), float(e[1])] for e in (H.E['L'], H.E['R'])], arm={k: [list(map(float, v)) for v in B.A[s_]] for k, s_ in (('l', -1), ('r', 1))}, size=[g['w'], g['h'], g['d']], wide=B.t(np.array([[0, 1.5, 0]]))[0].item(), spot=list(SPOT[n]), hw=hw, v=z(buf), i=z(idx.astype('<u2' if m < 65536 else '<u4')), hs=z(hs), hc=z(hc), hb=z(hb)); json.dump(J, open(f'{out}/{n}.json', 'w')); log('packed', n, m, len(idx), 'fur', nf // 3, 'strands', len(Q), round(os.path.getsize(f'{out}/{n}.json') / 1e6, 2), 'MB', [x['name'] for x in J['mats']])
def yarns(n, out):
    """Eight strands of the friend's own yarn laid out on white and photographed from above."""
    L, a = dict(bang=(.42, 'y'), band=(.52, 'y'), nubi=(.80, 'y'), nugu=(.42, 'y'), chuk=(.30, 'y'), yeong=(1.7, 'y'))[n]; hw = dict(bang=.0365, band=.0400, nubi=.0310, nugu=.0480, chuk=.040, yeong=.036)[n]; k = 40; t = np.linspace(0, 1, k); g = np.random.default_rng(5); G = np.stack([np.stack([np.full(k, (2 * j + 1) * hw), t * L * .985 + .004, 0 * t], 1) for j in range(8)]); m = mat('g', attr='col', rough=.9, spec=.05); O.setdefault('yq', '1')
    if a == 'y': A = dict(bang=(.0185, 34, .0023, 5, .020, 3, 4, .85, .0), band=(.0235, 40, .0026, 9, .016, 3, 4, .9, .0), nubi=(.0190, 34, .0023, 8, .013, 3, 8, .9, .25), nugu=(.0225, 46, .0025, 4, .030, 3, 4, .85, .8), yeong=(.0195, 36, .0023, 24, .018, 3, 4, .9, .1), chuk=(.0200, 44, .0022, 4, .034, 2, 4, .8, .5))[n]; yarn(G, A[0], A[1], m, A[2], A[3], A[4], A[5], A[6], A[7], (.5, .5, .5), .02, fray=A[8])
    else: m2 = mat('g2', (.5, .5, .5), rough=.8, spec=.1); wig(G, dict(chuk=70, yeong=120)[n], .0018, dict(chuk=.018, yeong=.0150)[n], dict(chuk=.012, yeong=.007)[n], m2, 4, tip=1.0)
    W = 16 * hw; ortho((W / 2, L / 2, 3), (W / 2, L / 2, 0), max(W, L)); sc.render.pixel_aspect_x = 1; w, h = (int(1100 * W / max(W, L)), int(1100 * L / max(W, L))); world(); a = raw_render((w, h), 64, f'{out}/yarn_{n}.exr'); c = np.where(a[..., 3:] > 1e-3, a[..., :3] / np.maximum(a[..., 3:], 1e-3), .3).mean(-1); al = a[..., 3]; mn = (c * al).sum() / al.sum(); rs = lambda x: np.asarray(Image.fromarray(x.astype('f4')).resize((768, 512), Image.LANCZOS)); c, al = rs(c), rs(al); o = u8(np.sqrt(np.clip(c / mn / 3, 0, 1))); Image.fromarray(np.concatenate([o, u8(al)], 1)).save(f'{out}/yarn_{n}.webp', quality=88, method=6); log('yarn', n, (w, h), round(float(al.mean()), 2))
# ================================================================ the steps
SOFT = ('leaf', 'petal', 'stem', 'soil'); SCENERY = ('brick', 'stone', 'bulb', 'flame', 'glass'); PILE = ('fleece', 'bun', 'cake', 'pip', 'toast', 'towel', 'wash', 'bear', 'snow'); SATIN = ('ice',)   # painted flats and lamps; things with a pile; everything else is felt
back_z = lambda co, t: co[t][..., 2].mean(1)
def grid(o, s_=1.0):   # big walls in pieces, so that the unseen ones can be left out
    me = o.data; v = np.array([back(np.array(x.co)[None])[0] for x in me.vertices]); a, b_, c, d = v; nu, nv = max(1, int(np.linalg.norm(b_ - a) / s_)), max(1, int(np.linalg.norm(d - a) / s_)); u, w = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1)); u, w = u.ravel()[:, None], w.ravel()[:, None]; p = a * (1 - u) * (1 - w) + b_ * u * (1 - w) + c * u * w + d * (1 - u) * w; i = quads(nv + 1, nu + 1); f = np.cross(b_ - a, d - a); t = np.cross(p[i[0, 1]] - p[i[0, 0]], p[i[0, 2]] - p[i[0, 0]]); i = i if f @ t > 0 else i[:, ::-1]; m = dict(p=p, n=p * 0 + norm(f), i=i); q = obj(m, me.materials[0], 'wall', cols=False, smooth=False); bpy.data.objects.remove(o); return q
def cull(X, out, only=None):
    """Throws away whatever cannot be seen from anywhere the camera goes."""
    # who can be seen from anywhere the camera goes
    idm = bpy.data.materials.new('id'); idm.use_nodes = True; N, L = idm.node_tree.nodes, idm.node_tree.links; N.clear(); a = N.new('ShaderNodeAttribute'); a.attribute_name = 'fid'; e = N.new('ShaderNodeEmission'); o = N.new('ShaderNodeOutputMaterial'); L.new(a.outputs['Fac'], e.inputs['Color']); L.new(e.outputs[0], o.inputs[0]); seen = {}; base = 1; keepm = {}
    for x in X: n = len(x.data.polygons); t = x.data.attributes.new('fid', 'FLOAT', 'FACE'); t.data.foreach_set('value', np.arange(base, base + n, dtype='f4')); seen[x] = [base, n, np.zeros(n, bool)]; base += n; keepm[x] = list(x.data.materials); [x.data.materials.__setitem__(i, idm) for i in range(len(x.data.materials))]
    L_ = [o for o in bpy.data.objects if o.type == 'LIGHT']; [setattr(o, 'hide_render', True) for o in L_]; W = sc.world; world(0); k = bpy.data.cameras.new('v'); v = bpy.data.objects.new('v', k); col.objects.link(v); sc.camera = v; at = lambda q: mathutils.Vector(Y(V(*q)[None])[0]); r = sc.render; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.resolution_x, r.resolution_y = 1920, 1200; y = sc.cycles; y.samples = 1; y.use_denoising = False; y.max_bounces = 0; y.pixel_filter_type = 'BOX'; y.filter_width = .01; sc.view_settings.view_transform = 'Raw'
    flats = [o for o in bpy.data.objects if o.name.startswith('gobo')]; [setattr(o, 'hide_render', True) for o in flats]; r.resolution_y = 1920 if VIEWS else 1200
    for c, l, f in VIEWS or (((.2, 4.35, 17), (.2, 3.72, 0), 42), ((-3.4, 5.2, 16.5), (-.3, 3.7, 0), 40), ((3.8, 5.2, 16.5), (.7, 3.7, 0), 40), ((.2, 2.6, 16), (.2, 3.7, 0), 40), ((-4, 5, 7.5), (-4, 4.4, 0), 26), ((0, 4.6, 7.5), (0, 3.9, 0), 26), ((4, 4.8, 7.5), (3.6, 4.2, 0), 26), ((-1.5, 3.2, 6.5), (-3.0, 3.4, 0), 24), *((((-1.4, 7.4, 46), (0, 4.7, 0), 48), ((2.6, 7.4, 46), (.6, 4.7, 0), 48), ((.6, 6, 30), (.3, 4.4, 0), 44)) if O.get('place') else ())):
        v.location = at(c); v.rotation_euler = (at(l) - at(c)).to_track_quat('-Z', 'Y').to_euler(); k.lens = f; shoot(f'{out}/id.exr'); q = np.round(pixels(f'{out}/id.exr')[..., 0]).astype(int); u = np.unique(q)
        for x, (b_, n, s_) in seen.items(): w = u[(u >= b_) & (u < b_ + n)] - b_; s_[w] = True
    import bmesh
    for x, (b_, n, s_) in seen.items():
        [x.data.materials.__setitem__(i, m) for i, m in enumerate(keepm[x])]
        if only and x not in only: x.data.attributes.remove(x.data.attributes['fid']); continue
        q = bmesh.new(); q.from_mesh(x.data); q.faces.ensure_lookup_table(); mark = set(np.nonzero(s_)[0].tolist()); more = {f.index for j in mark for vv in q.faces[j].verts for f in vv.link_faces}; bmesh.ops.delete(q, geom=[f for f in q.faces if f.index not in more], context='FACES'); q.to_mesh(x.data); q.free(); x.data.attributes.remove(x.data.attributes['fid']); log('kept', len(x.data.polygons), 'of', n)
    sc.world = W; [setattr(o, 'hide_render', False) for o in L_ + flats]; bpy.data.objects.remove(v); sc.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'; sc.cycles.filter_width = 1.5
VIEWS = []   # places a camera goes to in this set only
def steps(out):
    import stoop
    import felt; felt.wear(); dark = None
    if O.get('place'):
        import places
        if O['place'] in places.BUILD: places.BUILD[O['place']]()
        else: import deer; dark = deer.build(O['place']); VIEWS.extend(dark['views'])
    else: stoop.build()
    px, spp = int(og('px', 4096)), int(og('spp', 40)); [grid(o) for o in list(bpy.data.objects) if o.type == 'MESH' and o.name.split('.')[0] == 'q' and max(o.dimensions) > 5 and o.data.materials[0].name.split('.')[0] in ('brick', 'stone')]; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'MESH' and not len(o.data.polygons)]
    bpy.context.view_layer.update(); day(CAM['cam'], CAM['look'], CAM['lens'], (1600, 900), 1); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'CAMERA']; dark and deer.rig(dark); ob = [o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('gobo')]; dg = bpy.context.evaluated_depsgraph_get()
    for o in ob:   # settle the bevels
        if o.modifiers: me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
        for k in [u.name for u in o.data.uv_layers]:
            if k != 'uv': o.data.uv_layers.remove(o.data.uv_layers[k])
    for o in ob:   # pictures keep their own map; the light gets a new one
        if not o.data.uv_layers: o.data.uv_layers.new(name='uv')
        for m in o.data.materials:
            for x in m.node_tree.nodes:
                if x.type == 'TEX_IMAGE' and not x.inputs[0].is_linked: u = m.node_tree.nodes.new('ShaderNodeUVMap'); u.uv_map = 'uv'; m.node_tree.links.new(u.outputs[0], x.inputs[0])
    soft = [o for o in ob if o.data.materials[0].name.split('.')[0] in SOFT]; hard = [o for o in ob if o not in soft]
    def merge(L): bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.join(); return bpy.context.view_layer.objects.active
    A, F = merge(hard), merge(soft) if soft else None; log('one piece', len(A.data.polygons), len(F.data.polygons) if F else 0)
    cull((A, F) if F else (A,), out)
    bpy.ops.object.select_all(action='DESELECT'); A.select_set(True); bpy.context.view_layer.objects.active = A; A.data.uv_layers.new(name='light'); A.data.uv_layers.active = A.data.uv_layers['light']; A.data.uv_layers['light'].active_render = False; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0, area_weight=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); dark and finer(A); bpy.ops.uv.pack_islands(rotate=True, rotate_method='AXIS_ALIGNED', scale=True, margin_method='FRACTION', margin=.0007, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); log('unwrapped')
    me = A.data; me.calc_loop_triangles(); uv = np.empty(len(me.loops) * 2, 'f4'); me.uv_layers['light'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); lt = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('loops', lt); vi = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', co); co = np.array([]) if False else back((np.c_[co.reshape(-1, 3), np.ones(len(me.vertices))] @ np.array(A.matrix_world).T)[:, :3]); t = uv[lt].reshape(-1, 3, 2); e1, e2 = t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]; area2 = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum() / 2; q = co[vi[lt]].reshape(-1, 3, 3); area3 = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1).sum() / 2; log('map filled', round(float(area2), 2), 'world', round(float(area3)), 'px/unit', round(float(px * np.sqrt(area2 / area3))))
    mi = np.empty(len(me.loop_triangles), 'i4'); me.loop_triangles.foreach_get('material_index', mi); mn = [m.name.split('.')[0] for m in A.data.materials]; kd = np.array([0 if k in SCENERY else 1 if k in PILE else 3 if k in SATIN else 2 for k in mn])[mi]; front = back_z(co, vi[lt].reshape(-1, 3)) > 1.2; kd = np.where((kd == 1) & ~front, 2, kd); lt = lt.reshape(-1, 3)[np.argsort(kd != 1, kind='stable')].reshape(-1); kd = kd[np.argsort(kd != 1, kind='stable')]; ln = np.empty(len(me.loops) * 3, 'f4'); me.corner_normals.foreach_get('vector', ln); ln = back(ln.reshape(-1, 3)); key = np.concatenate([np.round(co[vi[lt]] * 2000), np.round(uv[lt] * 65535), np.round(ln[lt] * 100), np.repeat(kd, 3)[:, None]], 1).astype('i8'); u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); z = lambda x: base64.b64encode(zlib.compress(np.ascontiguousarray(x).tobytes(), 9)[2:-4]).decode(); buf = np.zeros(len(u), dtype=[('p', '<i2', 3), ('x', '<i2'), ('u', '<u2', 2), ('n', 'i1', 3), ('y', 'i1')]); j = lt[first]; buf['p'] = np.clip(np.round(co[vi[j]] / 16 * 32767), -32767, 32767); buf['u'] = np.round(np.clip(uv[j], 0, 1) * 65535); buf['n'] = np.round(ln[j] * 127); buf['y'] = np.repeat(kd, 3)[first]; META['set'] = dict(verts=len(u), fur=int((kd == 1).sum()) * 3, v=z(buf), i=z(inv.astype('<u4').reshape(-1)), n=len(lt)); log('model', len(u), len(lt) // 3)
    if dark: META['set']['night'] = deer.told(dark); json.dump(dict(verts=3, n=3, v=z(np.zeros(3, dtype=[('p', '<i2', 3), ('x', 'i1', 2), ('c', 'u1', 4)])), i=z(np.arange(3).astype('<u4'))), open(f'{out}/soft.json', 'w')) if not F else None
    json.dump(META['set'], open(f'{out}/set.json', 'w')); bpy.ops.wm.save_as_mainfile(filepath=f'{out}/set.blend', compress=False); log('saved')
def finer(A):
    """A sky needs few dots and a small print many: islands take the size their cloth asks for before they are packed."""
    import bmesh; bpy.ops.object.mode_set(mode='OBJECT'); me = A.data; f = np.array([float(m.get('dots', 1)) for m in me.materials]); mi = np.empty(len(me.polygons), 'i4'); me.polygons.foreach_get('material_index', mi); n = np.empty(len(me.polygons), 'i4'); me.polygons.foreach_get('loop_total', n); k = np.repeat(f[mi], n); l = me.uv_layers['light'].data; uv = np.empty(len(l) * 2, 'f4'); l.foreach_get('uv', uv); l.foreach_set('uv', (uv.reshape(-1, 2) * k[:, None]).ravel().astype('f4')); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
def expose_night(out, half):
    """Three lamps in one exposure: each is given one pure colour, the cloth is made grey, and what lands on it is told apart by colour afterwards. half: 0 for lamps 0..2, 1 for 3..5."""
    bpy.ops.wm.open_mainfile(filepath=f'{out}/set.blend'); S_ = bpy.context.scene; px, spp = int(og('px', 2048)), int(og('spp', 32)); A = max([o for o in bpy.data.objects if o.type == 'MESH' and 'light' in [u.name for u in o.data.uv_layers]], key=lambda o: len(o.data.polygons)); [setattr(o, 'hide_render', True) for o in bpy.data.objects if o.type == 'MESH' and o is not A and False]
    pure = lambda g: tuple(float(g - half * 3 == i) for i in range(3)); Yl = lambda c: .2126 * c[0] + .7152 * c[1] + .0722 * c[2]
    for o in bpy.data.objects:
        if o.type == 'LIGHT': g = int(o.get('g', 1)); o.data.color = pure(g); o.hide_render = not any(pure(g))
    w = S_.world.node_tree.nodes['Background']; [S_.world.node_tree.links.remove(l) for l in list(w.inputs[0].links)]; w.inputs[0].default_value = (*pure(2), 1); w.inputs[1].default_value = float(S_.get('air', 1))
    for m in A.data.materials:
        N, L = m.node_tree.nodes, m.node_tree.links
        for b in [q for q in N if q.type == 'BSDF_PRINCIPLED']:
            i = b.inputs['Base Color']; k = N.new('ShaderNodeRGBToBW')
            if i.is_linked: L.new(i.links[0].from_socket, k.inputs[0])
            else: k.inputs[0].default_value = i.default_value
            L.new(k.outputs[0], i); e = b.inputs['Emission Color']; s = b.inputs['Emission Strength']; g = pure(int(m.get('g', 0)))
            if s.default_value > 0 or s.is_linked:
                k = N.new('ShaderNodeRGBToBW'); t = N.new('ShaderNodeMix'); t.data_type = 'RGBA'; t.blend_type = 'MULTIPLY'; t.inputs[0].default_value = 1; c = [q for q in t.inputs if q.type == 'RGBA']
                if e.is_linked: L.new(e.links[0].from_socket, k.inputs[0])
                else: k.inputs[0].default_value = e.default_value
                L.new(k.outputs[0], c[0]); c[1].default_value = (*g, 1); L.new([q for q in t.outputs if q.type == 'RGBA'][0], e)
    S_.render.engine = 'CYCLES'; y = S_.cycles; y.samples = spp; y.use_adaptive_sampling = True; y.adaptive_threshold = .02; y.max_bounces = 5; y.diffuse_bounces = 3; y.sample_clamp_indirect = 3; y.sample_clamp_direct = 0; S_.render.threads_mode = 'FIXED'; S_.render.threads = int(og('th', 4)); bk = S_.render.bake; [o.select_set(False) for o in bpy.context.selected_objects]; im = bpy.data.images.new('n', px, px, float_buffer=True, is_data=True)
    for m in A.data.materials: x = m.node_tree.nodes.get('bk') or m.node_tree.nodes.new('ShaderNodeTexImage'); x.name = 'bk'; x.image = im; [setattr(q, 'select', False) for q in m.node_tree.nodes]; x.select = True; m.node_tree.nodes.active = x
    A.select_set(True); bpy.context.view_layer.objects.active = A; A.data.uv_layers.active = A.data.uv_layers['light']; bk.margin = 5; bk.target = 'IMAGE_TEXTURES'; bpy.ops.object.bake(uv_layer='light', type='COMBINED'); v = np.empty(px * px * 4, 'f4'); im.pixels.foreach_get(v); np.save(f'{out}/night{half}.npy', v.reshape(px, px, 4)[::-1, :, :3].astype('f2')); log('night', half)
def develop_night(out):
    from scipy.ndimage import uniform_filter, median_filter, label, binary_dilation
    d = np.nan_to_num(np.load(f'{out}/dye.npy').astype('f4')); Image.fromarray(u8(np.clip(d, 0, 1) ** (1 / 2.2))).save(f'{out}/light.webp', quality=int(og('q', 84)), method=6)
    for h, name in ((0, 'sun'), (1, 'more')):
        if not os.path.exists(f'{out}/night{h}.npy'): continue
        l = np.nan_to_num(np.load(f'{out}/night{h}.npy').astype('f4'), nan=0, posinf=0, neginf=0); f = d.shape[0] // l.shape[0]; Yd = np.maximum((d.reshape(l.shape[0], f, l.shape[1], f, 3).mean((1, 3)) @ np.array([.2126, .7152, .0722], 'f4')), .004); e = np.clip(l / Yd[..., None], 0, 40); hit = (l.sum(2) > 0).astype('f4'); calm = np.stack([median_filter(e[..., c], 7) for c in range(3)], 2); spark = (e > calm * 1.5 + .06).any(2) & (calm.sum(2) > 0); lb, k_ = label(spark, np.ones((3, 3))); spark = binary_dilation((np.bincount(lb.ravel()) <= 14)[lb] & spark, iterations=1); e = np.where(spark[..., None], np.minimum(e, calm), e); g = np.zeros_like(e)
        for c in range(3):
            m = e[..., c]; w = np.maximum(uniform_filter(hit, 5), 1e-4); mu = uniform_filter(m * hit, 5) / w; va = np.maximum(uniform_filter(m * m * hit, 5) / w - mu * mu, 0); n = (mu * .13 + .006) ** 2; k = np.clip((va - n) / np.maximum(va, 1e-8), 0, 1); g[..., c] = np.where(hit > 0, mu + k * (m - mu), mu)
        top = [max(float(np.percentile(g[..., c][hit > 0], 99.7)), .05) for c in range(3)]; g = g / np.array(top) * 5.2; T = json.load(open(f'{out}/set.json')); T['night']['gain'][h * 3:h * 3 + 3] = [round(t / 5.2, 5) for t in top]; json.dump(T, open(f'{out}/set.json', 'w'))
        Image.fromarray(u8(np.clip(g / 6, 0, 1) ** (1 / 2.6))).save(f'{out}/{name}.webp', quality=int(og('q2', 90)), method=6); log(name, [round(float(v), 3) for v in e[hit > 0].mean(0)], 'brightest', [round(float(v), 2) for v in np.percentile(e[hit > 0], 99.5, 0)], 'sparks', int(spark.sum()))
def expose(out, what, blend='set'):
    """Bakes from the prepared set: light | sun | soft | probe."""
    bpy.ops.wm.open_mainfile(filepath=f'{out}/{blend}.blend'); S_ = bpy.context.scene; px, spp = int(og('px', 4096)), int(og('spp', 40)); A, F = (sorted([o for o in bpy.data.objects if o.type == 'MESH'], key=lambda o: 'light' not in [u.name for u in o.data.uv_layers]) + [None])[:2]; S_.render.engine = 'CYCLES'; y = S_.cycles; y.samples = spp; y.use_adaptive_sampling = True; y.adaptive_threshold = .02; y.max_bounces = 5; y.diffuse_bounces = 3; y.sample_clamp_indirect = 4; S_.render.threads_mode = 'FIXED'; S_.render.threads = int(og('th', 4)); bk = S_.render.bake; [o.select_set(False) for o in bpy.context.selected_objects]; sky = bpy.data.objects.get('sky')
    def image(n, w): return bpy.data.images.new(n, w, w, float_buffer=True, is_data=True)
    def go(im, **k):
        for m in A.data.materials: x = m.node_tree.nodes.get('bk') or m.node_tree.nodes.new('ShaderNodeTexImage'); x.name = 'bk'; x.image = im; [setattr(q, 'select', False) for q in m.node_tree.nodes]; x.select = True; m.node_tree.nodes.active = x
        A.select_set(True); bpy.context.view_layer.objects.active = A; A.data.uv_layers.active = A.data.uv_layers['light']; bk.margin = 6; bk.target = 'IMAGE_TEXTURES'; bpy.ops.object.bake(uv_layer='light', **k); v = np.empty(im.size[0] * im.size[1] * 4, 'f4'); im.pixels.foreach_get(v); return v.reshape(im.size[1], im.size[0], 4)[::-1, :, :3]
    if what == 'light': np.save(f'{out}/light.npy', go(image('l', px), type='COMBINED').astype('f2')); log('lit')
    if what == 'dye': y.samples = 3; np.save(f'{out}/dye.npy', go(image('d', px), type='DIFFUSE', pass_filter={'COLOR'}).astype('f2')); log('dyed')
    if what == 'sun': S_.world.node_tree.nodes['Background'].inputs[1].default_value = 0; [setattr(o, 'hide_render', True) for o in bpy.data.objects if o.name.startswith('shop')]; np.save(f'{out}/sun.npy', go(image('s', 2048), type='DIFFUSE', pass_filter={'DIRECT', 'COLOR'}).astype('f2')); log('sunned')
    if what == 'soft':
        me = F.data; a = me.color_attributes.new('lit', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = a; F.select_set(True); bpy.context.view_layer.objects.active = F; bk.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='COMBINED'); n = len(me.vertices); v = np.empty(n * 4, 'f4'); me.color_attributes['lit'].data.foreach_get('color', v); c = v.reshape(-1, 4)[:, :3]; me.calc_loop_triangles(); i = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('vertices', i); co = np.empty(n * 3, 'f4'); me.vertices.foreach_get('co', co); co = back((np.c_[co.reshape(-1, 3), np.ones(n)] @ np.array(F.matrix_world).T)[:, :3]); u, inv = np.unique(i, return_inverse=True); z = lambda x: base64.b64encode(zlib.compress(np.ascontiguousarray(x).tobytes(), 9)[2:-4]).decode(); tg = np.full(n * 3, -1, 'f4'); k = me.attributes.get('tag'); k and k.data.foreach_get('vector', tg); tg = tg.reshape(-1, 3)[u]; tg[(tg == 0).all(1)] = -1; buf = np.zeros(len(u), dtype=[('p', '<i2', 3), ('x', 'i1', 2), ('c', 'u1', 4)]); buf['p'] = np.clip(np.round(co[u] / 16 * 32767), -32767, 32767); buf['x'] = np.round(np.clip(tg[:, :2] / 1.1, -1, 1) * 127) * (tg[:, 2:] >= 0); buf['c'][:, :3] = u8(np.clip(c[u] / 2, 0, 1) ** (1 / 2.2)); buf['c'][:, 3] = np.where(tg[:, 2] < 0, 0, np.where(tg[:, 2] < 1.5, 1 + np.round(tg[:, 2] * 120), 135 + np.round((tg[:, 2] - 2) * 120))); json.dump(dict(verts=len(u), n=len(i), v=z(buf), i=z(inv.astype('<u4').reshape(-1))), open(f'{out}/soft.json', 'w')); log('plants', len(u), len(i) // 3)
    if what == 'probe':   # what each of them has around them, without the key light
        sky.visible_camera = False; sky.data.energy = sky.data.energy; k = bpy.data.cameras.new('p'); k.type = 'PANO'; k.panorama_type = 'EQUIRECTANGULAR'; o = bpy.data.objects.new('p', k); S_.collection.objects.link(o); S_.camera = o; r = S_.render; r.resolution_x, r.resolution_y = 256, 128; r.image_settings.file_format = 'OPEN_EXR'; r.film_transparent = False; y.use_denoising = True; S_.view_settings.view_transform = 'Standard'; S_.view_settings.look = 'None'; S_.view_settings.exposure = 0; res = {}
        for n, (x, y_, z_) in SPOT.items():
            o.location = mathutils.Vector(Y(V(x, y_ + 2.9, z_ + 1.0)[None])[0]); o.rotation_euler = (np.pi / 2, 0, 0); r.filepath = f'{out}/probe_{n}.exr'; bpy.ops.render.render(write_still=True); res[n] = pixels(r.filepath)[..., :3].astype(float)
        np.savez(f'{out}/probe.npz', **res); log('probed')
def develop(out):
    """Puts the exposures together: light in one picture, how much of it is the key light in another."""
    from scipy.ndimage import uniform_filter, gaussian_filter
    l, d, s_ = (np.nan_to_num(np.load(f'{out}/{k}.npy').astype('f4'), nan=0, posinf=0, neginf=0) for k in ('light', 'dye', 'sun')); f = d.shape[0] // l.shape[0]; H = l.shape[0]; half = lambda a, k: a.reshape(a.shape[0] // k, k, a.shape[1] // k, k, 3).mean((1, 3)); ds = np.maximum(half(d, f), .004); e = np.clip(l / ds, 0, 40); hit = (l.sum(2) > 0).astype('f4'); from scipy.ndimage import median_filter; calm = np.stack([median_filter(e[..., c], 7) for c in range(3)], 2); spark = (e > calm * 1.45 + .10).any(2) & (calm.sum(2) > 0); from scipy.ndimage import binary_dilation, label; lb, k_ = label(spark, np.ones((3, 3))); spark = binary_dilation((np.bincount(lb.ravel()) <= 14)[lb] & spark, iterations=1); e = np.where(spark[..., None], np.minimum(e, calm), e); g = np.zeros_like(e)
    # noise lives in the light, detail in the dye: clean only the light; and one lucky ray too many leaves a spark on the wall: put it out
    for c in range(3):
        m = e[..., c]; w = np.maximum(uniform_filter(hit, 5), 1e-4); mu = uniform_filter(m * hit, 5) / w; va = uniform_filter(m * m * hit, 5) / w - mu * mu; k = np.clip((va - (mu * .16) ** 2) / np.maximum(va, 1e-8), 0, 1); g[..., c] = np.where(hit > 0, mu + k * (m - mu), mu)
    up = lambda a: np.stack([np.asarray(Image.fromarray(a[..., c]).resize((d.shape[1], d.shape[0]), Image.BILINEAR)) for c in range(3)], 2); o = up(g) * d; Image.fromarray(u8(np.clip(o / 2, 0, 1) ** (1 / 2.2))).save(f'{out}/light.webp', quality=int(og('q', 86)), method=6); k = s_.shape[0] // H if s_.shape[0] > H else 1; r = np.clip(half(s_, k).sum(2) / np.maximum(half(l, H * k // s_.shape[0]).sum(2), 1e-3), 0, 1); r = gaussian_filter(r, .8); Image.fromarray(u8(r)).resize((1024, 1024), Image.BOX).save(f'{out}/sun.webp', quality=80, method=6); log('developed', o.mean(), r.mean(), e[hit > 0].mean(), 'sparks', int(spark.sum()))
def gather(out):
    """Collects everything the browser needs into one folder."""
    import shutil; L = '/tmp/claude-0/s/767805560935/scratchpad/live'; L = os.environ.get('LIVE', L); os.makedirs(out, exist_ok=True); k = json.load(open(f'{L}/look/look.json')); pr = np.load(f'{L}/set/probe.npz'); H, W = 128, 256; th, ph = np.meshgrid(((np.arange(W) + .5) / W - .5) * 2 * np.pi, (.5 - (np.arange(H) + .5) / H) * np.pi); D = np.stack([np.cos(ph) * np.sin(th), np.sin(ph), -np.cos(ph) * np.cos(th)], -1); s_ = np.cos(ph); w = (s_ / s_.sum() * 4 * np.pi)[..., None]; x, y, z = D[..., 0], D[..., 1], D[..., 2]; B = [np.full_like(x, .282095), .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)]; A = [np.pi] + [2.094395] * 3 + [.785398] * 5; sh = {n: [[round(float(c), 4) for c in (np.minimum(pr[n], 30) * w * b[..., None]).sum((0, 1)) * a] for b, a in zip(B, A)] for n in pr}
    E = np.mean([pr[n] for n in ('chuk', 'bang', 'yeong')], 0); E = np.minimum(E, 30); e0 = E.reshape(64, 2, 128, 2, 3).mean((1, 3)); h2, w2 = 32, 64; t2, p2 = np.meshgrid(((np.arange(w2) + .5) / w2 - .5) * 2 * np.pi, (.5 - (np.arange(h2) + .5) / h2) * np.pi); d2 = np.stack([np.cos(p2) * np.sin(t2), np.sin(p2), -np.cos(p2) * np.cos(t2)], -1).reshape(-1, 3); W_ = np.maximum(d2 @ D.reshape(-1, 3).T, 0) ** 14 * s_.reshape(1, -1); e1 = (W_ @ E.reshape(-1, 3) / W_.sum(1, keepdims=True)).reshape(h2, w2, 3); f = lambda q: dict(w=q.shape[1], h=q.shape[0], d=base64.b64encode(np.ascontiguousarray(q.astype('<f2')).tobytes()).decode())
    json.dump(dict(key=k['key'], keypos=k['keypos'], foc=2400 * CAM['lens'] / 36, sh=sh, env=[f(e0), f(e1)], cloth=KEYS, span=k['span'], nap=k['nap']), open(f'{out}/look.json', 'w')); [shutil.copy(f'{L}/look/{q}.webp', out) for q in (*KEYS, 'c_boucle', 'c_print', 'lut')]; [(shutil.copy(f'{L}/pup/{n}.json', out), shutil.copy(f'{L}/look/yarn_{n}.webp', out)) for n in SPOT]; [shutil.copy(f'{L}/set/{q}', out) for q in ('set.json', 'soft.json', 'light.webp', 'sun.webp') if os.path.exists(f'{L}/set/{q}')]; log('gathered', round(sum(os.path.getsize(q) for q in glob.glob(f'{out}/*')) / 1e6, 1), 'MB', len(os.listdir(out)), {n: [round(v, 2) for v in sh[n][0]] for n in sh})
META = dict(span={})
if __name__ == '__main__' and sys.argv[1] == 'look':
    os.makedirs(OUT, exist_ok=True); cloths(OUT); nap_tile(OUT); light(OUT); json.dump(META, open(f'{OUT}/look.json', 'w')); log('done')
elif __name__ == '__main__' and sys.argv[1] == 'pup': os.makedirs(OUT, exist_ok=True); pup(sys.argv[2], OUT)
elif __name__ == '__main__' and sys.argv[1] == 'yarn': os.makedirs(OUT, exist_ok=True); yarns(sys.argv[2], OUT)
elif __name__ == '__main__' and sys.argv[1] == 'set': os.makedirs(OUT, exist_ok=True); steps(OUT)
elif __name__ == '__main__' and sys.argv[1] == 'expose': expose_night(OUT, int(sys.argv[2][5:] or 0)) if sys.argv[2].startswith('night') else expose(OUT, sys.argv[2])
elif __name__ == '__main__' and sys.argv[1] == 'develop': develop_night(OUT) if os.path.exists(f'{OUT}/night0.npy') else develop(OUT)
elif __name__ == '__main__' and sys.argv[1] == 'gather': gather(OUT)
