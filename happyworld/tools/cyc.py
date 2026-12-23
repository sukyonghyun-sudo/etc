"""The photograph. Builds a hand puppet out of fleece fibres, a real wig and simulated clothes, and shoots it with a path tracer.
python tools/cyc.py <who> <out.png> [key=value ...]"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, mathutils
from mup import *
O = {k: v for k, v in (a.split('=') for a in sys.argv[3:] if '=' in a)}; T0 = time.time()
def log(*a): print(f'[{time.time() - T0:5.1f}]', *a, flush=True)
Y = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)   # y-up to Blender's z-up
sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; col = sc.collection
# ------------------------------------------------ materials
def mat(name, base=None, attr=None, bands=None, rough=.8, sheen=0, sss=0, coat=0, tex=None, scale=1.0, bump=.0, spec=.3, mix=1.0, tint=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = spec; b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Sheen Roughness'].default_value = .5; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.06, .025, .015); b.inputs['Subsurface Scale'].default_value = 1.0
    c = None
    if attr: a = N.new('ShaderNodeAttribute'); a.attribute_name = attr; c = a.outputs['Color']
    if base is not None: b.inputs['Base Color'].default_value = (*base, 1)
    if bands:   # [(edge, colour), ...] over the fractional part of the attribute 'st'
        a = N.new('ShaderNodeAttribute'); a.attribute_name = 'st'; q = N.new('ShaderNodeMath'); q.operation = 'FRACT'; L.new(a.outputs['Fac'], q.inputs[0]); r = N.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; e = r.color_ramp.elements
        while len(e) < len(bands): e.new(.5)
        for i, (x, k) in enumerate(bands): e[i].position = x; e[i].color = (*k, 1)
        L.new(q.outputs[0], r.inputs[0]); c = r.outputs[0]
    if tex:   # scanned weave, laid over the cloth as it was cut
        a = N.new('ShaderNodeAttribute'); a.attribute_name = 'rest'; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3; L.new(a.outputs['Vector'], mp.inputs['Vector']); I = {}
        for k in 'cn': t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{TEX}/{tex}_{k}.webp'); t.projection = 'BOX'; t.projection_blend = .25; t.image.colorspace_settings.name = 'Non-Color' if k == 'n' else 'sRGB'; L.new(mp.outputs['Vector'], t.inputs['Vector']); I[k] = t
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs['Factor'].default_value = mix; g = N.new('ShaderNodeVectorMath'); g.operation = 'SCALE'; g.inputs['Scale'].default_value = 2.0; L.new(I['c'].outputs['Color'], g.inputs[0]); L.new(g.outputs[0], x.inputs[7])
        if c: L.new(c, x.inputs[6])
        else: x.inputs[6].default_value = (*(base or (1, 1, 1)), 1)
        c = x.outputs[2]
        if bump: s = N.new('ShaderNodeSeparateColor'); L.new(I['n'].outputs['Color'], s.inputs[0]); u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .012; L.new(s.outputs['Blue'], u.inputs['Height']); L.new(u.outputs[0], b.inputs['Normal'])
    if c: L.new(c, b.inputs['Base Color'])
    return m
def hairmat(name, mel=.6, red=.6, rough=.28, tint=None, rand=.25):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; h = N.new('ShaderNodeBsdfHairPrincipled')
    if tint: h.parametrization = 'COLOR'; h.inputs['Color'].default_value = (*tint, 1)
    else: h.parametrization = 'MELANIN'; h.inputs['Melanin'].default_value = mel; h.inputs['Melanin Redness'].default_value = red
    h.inputs['Roughness'].default_value = rough; h.inputs['Radial Roughness'].default_value = .35; [setattr(i, 'default_value', v) for i in h.inputs for k, v in (('Random Color', rand), ('Random Roughness', .2)) if i.name == k]; L.new(h.outputs[0], N['Material Output'].inputs[0]); return m
# ------------------------------------------------ things
def obj(m, mt, name='o', cols=True, rest=None, smooth=True):
    me = bpy.data.meshes.new(name); p = Y(m['p']).astype('f4'); me.vertices.add(len(p)); me.vertices.foreach_set('co', p.ravel()); n = len(m['i']); me.loops.add(n * 3); me.loops.foreach_set('vertex_index', m['i'].astype('i4').ravel()); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 3, 3, dtype='i4')); me.polygons.foreach_set('use_smooth', np.full(n, smooth)); me.update(calc_edges=True); me.validate()
    if cols and 'c' in m: a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.clip(m['c'], 0, 1), np.ones(len(p))].astype('f4').ravel())
    if 'st' in m: a = me.attributes.new('st', 'FLOAT', 'POINT'); a.data.foreach_set('value', m['st'].astype('f4'))
    r = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); r.data.foreach_set('vector', (p if rest is None else Y(rest)).astype('f4').ravel()); me.materials.append(mt); o = bpy.data.objects.new(name, me); col.objects.link(o); return o
def curves(P, r, mt, c=None, name='h', tip=.3):
    """P: (n, k, 3) strands."""
    n, k = P.shape[:2]; h = bpy.data.hair_curves.new(name); h.add_curves([k] * n); h.attributes['position'].data.foreach_set('vector', Y(P.reshape(-1, 3)).astype('f4').ravel()); R_ = (np.broadcast_to(np.asarray(r, 'f4').reshape(-1, 1), (n, 1)) * np.linspace(1, tip, k)[None]).astype('f4'); a = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', R_.ravel())
    if c is not None: a = h.attributes.new('col', 'FLOAT_COLOR', 'CURVE'); a.data.foreach_set('color', np.c_[np.clip(c, 0, 1), np.ones(n)].astype('f4').ravel())
    h.materials.append(mt); o = bpy.data.objects.new(name, h); col.objects.link(o); return o
def fuzz(m, n, L, r, mt, seed=1, keep=None, lay=(0, -.25, 0), crimp=.5, up=.55, amt=.10, thin=1.0):
    """Pile of a brushed cloth: tiny bent fibres standing every way."""
    g = np.random.default_rng(seed); p, i = m['p'], m['i']; a, b, c = (p[i[:, k]] for k in range(3)); ar = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    if keep is not None: ar = ar * keep[i].mean(1)
    n = int(n); k = g.choice(len(i), n, p=ar / ar.sum()); u, v = g.random((2, n)); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]; w = np.stack([1 - u - v, u, v], 1)[..., None]; q = (p[i[k]] * w).sum(1); N = norm((m['n'][i[k]] * w).sum(1)); C = (m['c'][i[k]] * w).sum(1) * g.uniform(1 - amt, 1 + amt, (n, 1)); d = norm(N * up + g.normal(0, .55, (n, 3)) + V(*lay)); e = g.normal(0, crimp, (n, 3)); l = (L * g.uniform(.45, 1.15, n))[:, None]; t = np.linspace(0, 1, 4)
    P = np.stack([q - N * .002 + d * l * s + (e - N * (e * N).sum(1, keepdims=True) * .6) * l * s * s for s in t], 1); return curves(P, r * g.uniform(.7, 1.3, n), mt, C, tip=.5)
def wig(G, n, r, spread, frizz, mt, seed=1, tip=.8, close=1.0):
    """Locks: every guide becomes n strands that keep its shape."""
    g = np.random.default_rng(seed); m, k = G.shape[:2]; t = np.linspace(0, 1, k)[None, None, :, None]; a = g.normal(0, 1, (m, n, 1, 3)) * spread * (1 - (1 - close) * t); ph = g.uniform(0, 6.28, (m, n, 1, 3)); fq = g.uniform(3, 9, (m, n, 1, 3)); fr = frizz * g.gamma(1.2, .8, (m, n, 1, 1)) * np.sin(ph + t * fq) * t ** .7; P = (G[:, None] + a + fr).reshape(m * n, k, 3); cut = np.repeat(g.uniform(.75, 1, (m, n)).reshape(-1), 1); return curves(P, r * g.uniform(.75, 1.25, m * n), mt, tip=.45)
def ringlets(Q, N, R_, pitch, turns, k=46, seed=2, lean=None, hang=.35, taper=.35):
    """Corkscrew guides growing out from the scalp."""
    g = np.random.default_rng(seed); n = len(Q); t = np.linspace(0, 1, k)[None]; tn = turns * g.uniform(.7, 1.25, n)[:, None]; ln = pitch * tn; d = norm(N + g.normal(0, .22, (n, 3)) + (0 if lean is None else lean)); ax = Q[:, None] + d[:, None] * (ln * t)[..., None] + V(0, -1, 0) * (hang * ln * t ** 2)[..., None]; a = norm(np.cross(d, V(.2, .1, 1.0))); b = np.cross(d, a); ph = g.uniform(0, 6.28, n)[:, None] + tn * t * 6.283 * np.where(g.random(n) < .5, 1, -1)[:, None]; rr = (R_ * g.uniform(.7, 1.3, n)[:, None] * np.minimum(1, .25 + t * 4) * (1 - taper * t))[..., None]; return ax + (a[:, None] * np.cos(ph)[..., None] + b[:, None] * np.sin(ph)[..., None]) * rr
# ------------------------------------------------ clothes: cut, sewn on the body, then dropped
def drape(f_cloth, body, lo, hi, pin, h=.040, frames=26, ease=-.06, stiff=6, bend=.25, name='cl', mt=None, colr=None, thick=.018, mass=.25, open_=None, st=None, extra=()):
    m = mesh(f_cloth, lo, hi, h, 3)
    if open_ is not None: k = ~open_(m['p'][m['i']].mean(1)); i = m['i'][k]; u, inv = np.unique(i, return_inverse=True); m = dict(p=m['p'][u], n=m['n'][u], i=inv.reshape(-1, 3))
    rest = m['p'].copy(); m['c'] = np.ones_like(rest) if colr is None else colr(rest); 
    if st is not None: m['st'] = st(rest)
    o = obj(m, mt, name); w = o.vertex_groups.new(name='pin'); pn = pin(rest); [w.add([int(j)], float(pn[j]), 'REPLACE') for j in np.nonzero(pn > .01)[0]]
    c = o.modifiers.new('cloth', 'CLOTH'); s = c.settings; s.quality = 6; s.mass = mass; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff * .5; s.bending_stiffness = bend; s.tension_damping = s.compression_damping = 5; s.shear_damping = 5; s.bending_damping = .5; s.air_damping = 3; s.vertex_group_mass = 'pin'; s.shrink_min = ease; c.collision_settings.distance_min = .012; c.collision_settings.collision_quality = 3; c.collision_settings.use_self_collision = True; c.collision_settings.self_distance_min = .010; c.point_cache.frame_end = frames
    for j, x in enumerate(extra): z = obj(x, mt, f'{name}_x{j}', cols=False); z.modifiers.new('hit', 'COLLISION'); z.collision.thickness_outer = .014; z.hide_render = True
    b = obj(body, mt, name + '_body', cols=False); b.modifiers.new('hit', 'COLLISION'); b.collision.thickness_outer = .012; b.collision.cloth_friction = 12; b.hide_render = True
    for f in range(1, frames + 1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg).to_mesh(); q = np.empty(len(e.vertices) * 3, 'f4'); e.vertices.foreach_get('co', q); q = q.reshape(-1, 3); q = np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1).astype(float); o.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.objects.remove(b); [bpy.data.objects.remove(bpy.data.objects[f'{name}_x{j}']) for j in range(len(extra))]; sc.frame_set(1); out = normals(dict(p=q, n=q * 0, i=m['i'])); out['c'] = m['c']; out['rest'] = rest
    if st is not None: out['st'] = m['st']
    log(name, 'draped', len(q)); r = obj(out, mt, name, rest=rest)
    if thick: z = r.modifiers.new('t', 'SOLIDIFY'); z.thickness = thick; z.offset = 1
    s_ = r.modifiers.new('s', 'SUBSURF'); s_.levels = s_.render_levels = 1; return r, out
# ------------------------------------------------ studio
def studio(cam, look, lens=85, wh=(800, 800), spp=96, f=9.0, bg=((.88, .90, .92), (.40, .66, .84))):
    def area(at, to, size, w, c=(1, 1, 1)): l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = w; l.color = c; o = bpy.data.objects.new('l', l); col.objects.link(o); a = mathutils.Vector(Y(V(*at)[None])[0]); b = mathutils.Vector(Y(V(*to)[None])[0]); o.location = a; o.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler(); return o
    area((-6, 8.5, 9.5), look, (5.5, 4.5), 1150, (1, .965, .92)); area((7.5, 5, 8), look, (6, 6), 420, (.93, .97, 1)); area((3.5, 9, -6), look, (3, 3), 420, (1, .98, .95)); area((-6, 7, -5), look, (2.5, 3), 220, (.95, .98, 1)); area((0, -1.5, 8), look, (6, 2), 110, (1, .93, .88))
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.80, .87, .95, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .32
    if not int(O.get('alpha', 0)):
        g = np.linspace(-1, 1, 9); X, Z = np.meshgrid(g * 26, g * 16); p = np.stack([X.ravel(), Z.ravel() + 3, np.full(81, -11.)], 1); m = dict(p=p, n=p * 0 + V(0, 0, 1), i=quads(9, 9)); t = ss(-4, 9, p[:, 1])[:, None]; m['c'] = V(*bg[0]) * (1 - t) + V(*bg[1]) * t; mt = bpy.data.materials.new('bg'); mt.use_nodes = True; N, L = mt.node_tree.nodes, mt.node_tree.links; e = N.new('ShaderNodeEmission'); a = N.new('ShaderNodeAttribute'); a.attribute_name = 'col'; L.new(a.outputs['Color'], e.inputs[0]); e.inputs[1].default_value = 1.0; L.new(e.outputs[0], N['Material Output'].inputs[0]); obj(m, mt, 'bg')
    c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); col.objects.link(o); a = mathutils.Vector(Y(V(*cam)[None])[0]); b = mathutils.Vector(Y(V(*look)[None])[0]); o.location = a; o.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler(); sc.camera = o; c.dof.use_dof = True; c.dof.focus_distance = (b - a).length - .6; c.dof.aperture_fstop = f / 10
    r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = wh; r.resolution_percentage = 100; r.film_transparent = bool(int(O.get('alpha', 0))); r.image_settings.file_format = 'PNG'; y = sc.cycles; y.samples = spp; y.use_adaptive_sampling = True; y.adaptive_threshold = .02; y.max_bounces = 7; y.diffuse_bounces = 3; y.glossy_bounces = 3; y.transmission_bounces = 6; y.transparent_max_bounces = 6; y.caustics_reflective = y.caustics_refractive = False; y.use_denoising = True
    try: y.denoiser = 'OPENIMAGEDENOISE'
    except Exception as e: log('no denoiser', e); y.use_denoising = False
    sc.cycles_curves.shape = 'RIBBONS'; sc.view_settings.view_transform = O.get('vt', 'Khronos PBR Neutral'); sc.view_settings.exposure = float(O.get('ev', .30)); r.threads_mode = 'FIXED'; r.threads = 4
def shoot(out): sc.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True); log('shot', out)
