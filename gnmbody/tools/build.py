"""Google GNM Body v4 -> gnm_body.glb (skinned mesh, 68 OpenXR face shapes, mocap clips) + shapes.bin/json (body and face proportions).

  python build.py <gnm checkout> <folder with the CMU .bvh files> <output folder>

Every joint node rests unrotated, so a joint's rotation is given in plain world axes: x = the character's left, y = up, z = forward.
The 24 twist helpers and the four *_skin joints only take over part of a limb's own twist; every clip already has them baked in.
"""
import json, struct, sys
sys.path.insert(0, sys.argv[1])
import numpy as np
from scipy.spatial import cKDTree
from gnm.shape import gnm_numpy as gn
import clips, mocap

BVH, OUT = sys.argv[2], sys.argv[3]
V4 = gn.GNMMajorVersion.V4
g, hx = (gn.GNM.from_remote(version=V4, variant=v) for v in (gn.GNMVariant.BODY, gn.GNMVariant.OPENXR_HEAD))
hp = gn.GNM.from_remote(version=V4, variant=gn.GNMVariant.HEAD)
v0 = np.asarray(g.template_vertex_positions, float); T = np.asarray(g.triangles); tile = np.asarray(g.triangle_udim_tiles)
names = list(g.joint_names); J = {n: i for i, n in enumerate(names)}; pa = np.asarray(g.joint_parent_indices); rest = np.asarray(g.template_joint_positions, float)
gname = list(g.vertex_group_names); grp = lambda n: np.asarray(g.vertex_groups[gname.index(n)]) > .5
rig = g.deformation_rig; W = np.asarray(rig.skinning_weights, float); ctl, drv, frac = rig.control_joint_indices, rig.twist_driver_indices, rig.twist_fractions
axis = np.asarray(g.bone_aligned_template_joint_orientations, float)[:, :, 2]
part = np.full(len(v0), 0); [part.__setitem__(np.unique(T[tile == t]), t) for t in range(1001, 1008)]


def normals(v):
    n = np.zeros_like(v); f = v[T]; c = np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0])
    for k in range(3): np.add.at(n, T[:, k], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


# ---------- face shapes: the head models keep their vertices in another order, but share the expression basis with the body, value for value
r = np.random.default_rng(0).standard_normal((383 * 3, 24))
finger = lambda m: np.asarray(m.expression_basis, float).transpose(1, 0, 2).reshape(m.num_vertices, -1) @ r
Fb, Fh = finger(g), finger(hp); mb, mh = (np.where(np.abs(F).max(1) > 1e-6)[0] for F in (Fb, Fh))
d, i = cKDTree(Fh[mh]).query(Fb[mb]); assert d.max() == 0 and len(np.unique(i)) == len(mb)
b2h = np.full(len(v0), -1); b2h[mb] = mh[i]
qh = {}
for q in np.asarray(hp.quads):
    for k in range(4): qh.setdefault(frozenset(np.delete(q, k)), []).append(q[k])
for _ in range(12):  # grow over the neighbouring quads, so that the soft rim of a shape comes along as well
    n = 0
    for q in np.asarray(g.quads):
        m = b2h[q]; k = np.where(m < 0)[0]
        if len(k) == 1 and (c := qh.get(frozenset(np.delete(m, k[0])))) and len(c) == 1: b2h[q[k[0]]] = c[0]; n += 1
    if not n: break
XR = np.zeros((68, len(v0), 3)); ok = b2h >= 0; XR[:, ok] = np.asarray(hx.expression_basis)[:, b2h[ok]]
lost = np.linalg.norm(np.asarray(hx.expression_basis)[:, np.setdiff1d(np.arange(hx.num_vertices), b2h[ok])], axis=2).max()
print(f'face shapes: {ok.sum()} vertices paired, largest movement left out {lost * 1000:.3f} mm')
moves = np.linalg.norm(XR, axis=2).max(0) > 2e-5
n0 = normals(v0)

# ---------- where clothes start and end: signed distance in metres to the edge of sweater, trousers, boots, hat (positive = inside)
x, y, z = v0.T
arm = sum(W[k] for k, n in enumerate(rig.joint_names) if any(s in n for s in ('_arm', '_elbow', '_hand')))
f = np.full((len(v0), 4), -.06); skin = part == 1001
fore = np.full(len(v0), 9.)
for s in ('left', 'right'):
    h, e = rest[J[f'{s}_hand']], rest[J[f'{s}_elbow']]; u = (h - e) / np.linalg.norm(h - e); m = (x > 0) == (s == 'left'); fore[m] = (h - v0[m]) @ u
torso = np.minimum(np.maximum(1.462 - .30 * z - y, np.minimum(np.abs(x) - .068, 1.485 - y)), y - .885)
f[:, 0] = np.where(arm > .5, fore - .004, torso)
f[:, 1] = np.where(arm > .5, -.06, np.minimum(1.0 - y, y - .05)); f[:, 2] = np.where(arm > .5, -.06, .19 - y)
f[:, 3] = (y - 1.612 - .42 * (z - .03)) * .92
f[grp('head'), :3] = np.minimum(f[grp('head'), :3], torso[grp('head'), None]); f = np.clip(f, -.06, .06); f[~skin] = -.06

# ---------- skin colour per vertex, linear light
near = lambda c, s: np.exp(-((v0 - np.array(c)) ** 2).sum(1) / (2 * s * s))
c = np.tile(np.array([.56, .325, .225]), (len(v0), 1)); mul = lambda k, w: c.__imul__(1 + (np.array(k) - 1) * np.clip(w, 0, 1)[:, None])
for s in (1, -1): mul((1.0, .80, .80), near((s * .043, 1.568, .118), .017)); mul((.80, .72, .74), near((s * .031, 1.592, .122), .008) * .6)
mul((1.0, .76, .74), near((0, 1.566, .158), .011)); mul((1.0, .74, .70), grp('ears') * .8); mul((.95, .84, .82), near((0, 1.51, .14), .013) * .6)
hand = (arm > .5) & (fore < .02); mul((1.0, .86, .82), hand * .7)
lips = (grp('upper_lip') | grp('lower_lip')).astype(float); mul((.80, .46, .47), lips)
E = np.isin(part, (1003, 1005)); d = cKDTree(v0[E]).query(v0)[0]; lid = skin & (z > .108); mul((.24, .20, .20), np.where(lid, np.clip(1 - d / .0012, 0, 1), 0)); mul((.95, .74, .72), np.where(lid, np.clip(1 - d / .004, 0, 1) * .6, 0))
mul((.42, .16, .15), (grp('mouth_sock') & (lips < .5)).astype(float))
c[part == 1007] = (.42, .12, .11); c[part == 1006] = (.40, .13, .12); c[grp('teeth')] = (.80, .75, .65)
wet = np.where(part == 1006, .30, np.where(part == 1007, .30, np.where(grp('mouth_sock'), .35, np.where(lips > 0, .40, .55))))  # roughness, kept in the colour's fourth value
iris, pupil = grp('irises'), grp('pupils'); eye = np.isin(part, (1002, 1004)); c[eye] = (.74, .70, .67); c[iris] = (.10, .050, .025); c[pupil] = (.004, .004, .004); c[E] = 1
import mitsuba as mi  # shade in the folds: nostrils, ears, eye corners, between the lips
mi.set_variant('llvm_ad_rgb'); sc = mi.load_dict({'type': 'scene', 'm': {'type': 'ply', 'filename': clips.ply(v0, T[~np.isin(tile, (1003, 1005))])}}); K = 96
u1, u2 = np.random.default_rng(1).random((2, len(v0), K)); a = np.arange(3); tan = np.cross(n0, np.where(np.abs(n0[:, :1]) > .8, [[0, 1., 0]], [[1., 0, 0]])); tan /= np.linalg.norm(tan, axis=1, keepdims=True); bit = np.cross(n0, tan)
rr, ph = np.sqrt(u1), 2 * np.pi * u2; D = (rr * np.cos(ph))[..., None] * tan[:, None] + (rr * np.sin(ph))[..., None] * bit[:, None] + np.sqrt(1 - u1)[..., None] * n0[:, None]; O = np.repeat(v0 + n0 * 2e-4, K, 0)
hit = sc.ray_test(mi.Ray3f(mi.Point3f(*O.T.astype('f4')), mi.Vector3f(*D.reshape(-1, 3).T.astype('f4')), .028, 0., mi.Color0f())); ao = 1 - np.asarray(hit).reshape(-1, K).mean(1)
inside = np.isin(part, (1006, 1007)); c *= np.where(inside, .62 + .38 * ao, np.where(E | eye, 1, .10 + .90 * np.clip(ao * 1.12, 0, 1) ** 1.3))[:, None]

# ---------- meshes; texture seams double a vertex
uv = np.asarray(g.triangle_uvs_udim, float) - np.stack([(tile - 1001) % 10, (tile - 1001) // 10], 1)[:, None]
eu = np.zeros((len(v0), 2))
for s in ('left', 'right'):
    m = (eye | E) & grp(s); cc = v0[iris & grp(s)].mean(0); eu[m] = .5 + (v0[m, :2] - cc[:2]) * [1, -1] / .0105 * .5  # an iris fills the middle half
top = np.argsort(-W, 0)[:4]; w4 = np.take_along_axis(W, top, 0); w4 /= w4.sum(0); q4 = np.round(w4 * 255).astype(int); q4[0] += 255 - q4.sum(0)
top[q4 == 0] = 0

blob, views, acc = bytearray(), [], []


def view(b, target=None):
    while len(blob) % 4: blob.append(0)
    views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(b), **({'target': target} if target else {})}); blob.extend(b); return len(views) - 1


CT = {np.dtype('f4'): 5126, np.dtype('u2'): 5123, np.dtype('i2'): 5122, np.dtype('u1'): 5121, np.dtype('i1'): 5120}


def accessor(a, target=34962, mm=False, norm=False):
    a = np.ascontiguousarray(a); w = 1 if a.ndim == 1 else a.shape[1]; row = a.itemsize * w; b = a
    if target == 34962 and row % 4: b = np.zeros((len(a), w + (4 - row % 4) // a.itemsize), a.dtype); b[:, :w] = a.reshape(len(a), w)  # rows of four bytes
    k = {'bufferView': view(b.tobytes(), target), 'componentType': CT[a.dtype], 'count': len(a), 'type': {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}[w]}
    if b is not a: views[-1]['byteStride'] = b.itemsize * b.shape[1]
    if norm: k['normalized'] = True
    if mm: k.update(min=np.atleast_1d(a.min(0)).tolist(), max=np.atleast_1d(a.max(0)).tolist())
    acc.append(k); return len(acc) - 1


def sparse(a, on, mm):
    """only the vertices that a shape moves"""
    i = np.where(on)[0]
    k = {'componentType': CT[a.dtype], 'normalized': True, 'count': len(a), 'type': 'VEC3'}
    if len(i): k['sparse'] = {'count': len(i), 'indices': {'bufferView': view(i.astype('u2').tobytes()), 'componentType': 5123}, 'values': {'bufferView': view(a[i].tobytes())}}
    if mm: k.update(min=np.minimum(a.min(0), 0).tolist(), max=np.maximum(a.max(0), 0).tolist())
    acc.append(k); return len(acc) - 1


print('face normals'); XN = np.stack([normals(v0 + dv) - n0 for dv in XR])
S16 = lambda a: np.round(np.clip(a, -1, 1) * 32767).astype('i2'); S8 = lambda a: np.round(np.clip(a, -1, 1) * 127).astype('i1')
U8 = lambda a: np.round(np.clip(a, 0, 1) * 255).astype('u1')


def mesh(name, tri, mat, morph=False, planar=False):
    t = T[tri].reshape(-1); u = eu[t] if planar else uv[tri].reshape(-1, 2) * [1, 1]
    if not planar: u = np.stack([u[:, 0], 1 - u[:, 1]], 1)
    key, first, inv = np.unique(np.c_[t, np.round(u * 1e5)], axis=0, return_index=True, return_inverse=True); vi = t[first]; assert len(vi) < 65536
    at = {'POSITION': accessor(v0[vi].astype('f4'), mm=True), 'NORMAL': accessor(n0[vi].astype('f4')), 'TEXCOORD_0': accessor(u[first].astype('f4')),
          'COLOR_0': accessor(np.c_[U8(c[vi]), U8(wet[vi])], norm=True), 'JOINTS_0': accessor(top.T[vi].astype('u1')), 'WEIGHTS_0': accessor(q4.T[vi].astype('u1'), norm=True),
          '_VID': accessor(vi.astype('u2')), '_CLOTH': accessor(S8(f[vi] / .06), norm=True)}
    p = {'attributes': at, 'indices': accessor(inv.reshape(-1).astype('u2'), 34963), 'material': mat}
    m = {'name': name, 'primitives': [p]}
    if morph:
        p['targets'] = []
        for k in range(68):
            on = (np.linalg.norm(XR[k], axis=1) > 2e-5) | (np.linalg.norm(XN[k], axis=1) > .012)
            p['targets'].append({'POSITION': sparse(S16(XR[k][vi]), on[vi], True), 'NORMAL': sparse(S8(XN[k][vi]), on[vi], False)})
        m['weights'] = [0] * 68; m['extras'] = {'targetNames': list(hx.expression_names)}
    print(f'{name}: {len(vi)} vertices, {tri.sum()} triangles'); return m


face = moves[T].any(1) & np.isin(tile, (1001, 1006, 1007)) | np.isin(tile, (1006, 1007))
mat = lambda n, rough, **k: {'name': n, 'pbrMetallicRoughness': {'baseColorFactor': [1, 1, 1, 1], 'metallicFactor': 0, 'roughnessFactor': rough}, **k}
glass = mat('cornea', .03, alphaMode='BLEND'); glass['pbrMetallicRoughness']['baseColorFactor'] = [1, 1, 1, .08]
meshes = [mesh('body', (tile == 1001) & ~face, 0), mesh('face', face, 0, morph=True), mesh('eyes', np.isin(tile, (1002, 1004)), 1, planar=True), mesh('cornea', np.isin(tile, (1003, 1005)), 2, planar=True)]

# ---------- joints: 64 to pose, then the twist helpers as their children
nodes = [{'name': n, 'translation': (rest[k] - (rest[pa[k]] if pa[k] >= 0 else 0)).tolist()} for k, n in enumerate(names)]
for k, p in enumerate(pa):
    if p >= 0: nodes[p].setdefault('children', []).append(k)
joints, twist = [], []  # twist: node, joint it hangs on, joint whose twist it reads, share
for k, n in enumerate(rig.joint_names):
    if k < 64 and drv[k] < 0: joints.append(k); continue
    nodes.append({'name': n if k >= 64 else n + '_skin'}); nodes[ctl[k]].setdefault('children', []).append(len(nodes) - 1); joints.append(len(nodes) - 1)
    twist.append((len(nodes) - 1, int(ctl[k]), int(drv[k]), float(frac[k] - (drv[k] == ctl[k]))))
ibm = np.tile(np.eye(4), (88, 1, 1)); ibm[:, 3, :3] = -rest[ctl]
skinobj = {'joints': joints, 'skeleton': 0, 'inverseBindMatrices': accessor(ibm.reshape(88, 16).astype('f4'), None)}
first = len(nodes); nodes += [{'name': m['name'], 'mesh': k, 'skin': 0} for k, m in enumerate(meshes)]
nodes.append({'name': 'gnm_body', 'children': [0] + list(range(first, first + len(meshes)))})


# ---------- clips
def bend(side, deg):
    a, b = rest[J[f'{side}_hand_index_1']], rest[J[f'{side}_hand_pinky_1']]; k = (b - a) / np.linalg.norm(b - a) * (1 if side == 'left' else -1)
    out = {}
    for f_, plus in (('index', 0), ('middle', 4), ('ring', 8), ('pinky', 12)):
        for j, m in ((1, .8), (2, 1.2), (3, .8)): out[J[f'{side}_hand_{f_}_{j}']] = k * np.radians(deg * m + plus * deg / 30)
    for j, m in ((2, .5), (3, .6)): out[J[f'{side}_hand_thumb_{j}']] = k * np.radians(deg * m)
    return out


def rodrigues(a):
    t = np.linalg.norm(a, axis=-1, keepdims=True)[..., None]; k = a / np.maximum(t[..., 0], 1e-9); o = np.zeros(a.shape[:-1])
    K = np.stack([o, -k[..., 2], k[..., 1], k[..., 2], o, -k[..., 0], -k[..., 1], k[..., 0], o], -1).reshape(*a.shape[:-1], 3, 3)
    return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K


def axisangle(R):
    q = mocap.quat(R); q = np.where(q[..., 3:] < 0, -q, q); s = np.linalg.norm(q[..., :3], axis=-1, keepdims=True)
    return q[..., :3] / np.maximum(s, 1e-12) * 2 * np.arctan2(s, q[..., 3:])


anims, info, check = [], {}, {}
feet = np.where(skin & (y < .11) & (arm < .5))[0]
for name, (file, lo, hi, travel, blend, win) in clips.CLIPS.items():
    L, hips = mocap.retarget(f'{BVH}/{file}.bvh', names, pa, rest, look=clips.LOOK.get(name, 4)); R, p, speed, miss, at = mocap.loop(L, hips, pa, rest, lo, hi, travel, blend, win)
    if name in clips.CALM: R = mocap.calm(R, p, pa, rest, names, *clips.CALM[name])
    R = mocap.flatten(R, p, pa, rest, names, speed)
    for s in ('left', 'right'):
        for j, a in bend(s, clips.GRIP.get(name, {}).get(s, 24)).items(): R[:, j] = rodrigues(a[None])[0]
    F = len(R); aa = axisangle(R).astype('f4'); local = g.world_aligned_to_bone_aligned_rotations(aa)
    vv = np.stack([g(rotations=local[k], translation=(p[k] - rest[0]).astype('f4')) for k in range(F)])
    low = vv[:, feet, 1].min(1); lift = np.percentile(low, 20); p[:, 1] -= lift  # stand on the floor
    if travel:  # speed of the foot that carries the weight, so that it does not slide
        _, X = mocap.forward(R, p, pa, rest); t = np.stack([X[:, J[f'{s}_toe_base']] for s in ('left', 'right')], 1); vz = -(np.roll(t, -1, 0) - t)[..., 2] * 30
        speed = float(np.median(vz[np.arange(F), t[..., 1].argmin(1)]))
    tt = accessor((np.arange(F + 1) / 30).astype('f4'), None, mm=True); t2 = accessor(np.array([0, F / 30], 'f4'), None, mm=True); wrap = lambda a: np.concatenate([a, a[:1]])
    an = {'name': name, 'channels': [], 'samplers': []}

    def track(node, path, a):
        still = np.abs(a - a[0]).max() < 1e-4
        if path == 'rotation' and still and np.abs(a[0, :3]).max() < 1e-4: return
        a = a[[0, 0]] if still else wrap(a)
        if path == 'rotation' and (a[-1] * a[-2]).sum() < 0: a = a.copy(); a[-1] *= -1
        an['samplers'].append({'input': t2 if still else tt, 'output': accessor(a.astype('f4'), None), 'interpolation': 'LINEAR'}); an['channels'].append({'sampler': len(an['samplers']) - 1, 'target': {'node': node, 'path': path}})
    Q = mocap.quat(R); track(0, 'translation', p)
    for j in range(64): track(j, 'rotation', Q[:, j])
    for node, on, by, share in twist:
        ang = 2 * np.arctan2(Q[:, by, :3] @ axis[on], Q[:, by, 3]); ang = np.unwrap((ang + np.pi) % (2 * np.pi) - np.pi) * share
        track(node, 'rotation', np.c_[np.sin(ang / 2)[:, None] * axis[on], np.cos(ang / 2)])
    anims.append(an); info[name] = {'seconds': round(F / 30, 3), 'speed': round(speed, 3) if travel else 0}
    check[name] = np.asarray(g(rotations=local[F // 3], translation=(p[F // 3] - rest[0]).astype('f4')))
    print(f'{name}: {F / 30:.2f}s, speed {speed:.2f} m/s, sole {(low - lift).min() * 100:+.1f}..{(low - lift).max() * 100:+.1f} cm')

while len(blob) % 4: blob.append(0)
doc = {'asset': {'version': '2.0', 'generator': 'gnmbody/tools/build.py', 'copyright': 'GNM Body (c) Google LLC, Apache-2.0. Motion: mocap.cs.cmu.edu, funded by NSF EIA-0196217'},
       'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': [len(nodes) - 1]}], 'nodes': nodes, 'meshes': meshes, 'skins': [skinobj],
       'materials': [mat('skin', .55), mat('eye', .25), glass], 'animations': anims, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}],
       'extras': {'clips': info, 'twist': [{'node': nodes[a]['name'], 'on': names[b], 'by': names[k], 'axis': np.round(axis[b], 6).tolist(), 'share': round(s, 4)} for a, b, k, s in twist]}}
js = json.dumps(doc, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
open(f'{OUT}/gnm_body.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(blob)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob))
print('glb MB', (28 + len(js) + len(blob)) / 1e6)

# ---------- proportions: one step = one standard deviation. Added to the bare mesh, vertex by vertex (_VID), then the joints move as well
B, JB = np.asarray(g.vertex_identity_basis, float), np.asarray(g.joint_identity_basis, float); SM = np.asarray(g.skeletal_pca_mapping, float)
modes = [('skel', k, np.einsum('i,ivc->vc', SM[k], B[:61]), np.einsum('i,ijc->jc', SM[k], JB[:61])) for k in range(5)]
modes += [('body', k, B[61 + k], JB[61 + k]) for k in range(8)] + [('face', k, B[161 + k], JB[161 + k]) for k in range(14)]
hd = np.where(np.isin(np.arange(len(v0)), np.where(np.abs(B[161:261]).max((0, 2)) > 1e-6)[0]))[0]; out, meta = bytearray(), []
for kind, k, dv, dj in modes:
    m = np.abs(dv).max(); a = dv if kind != 'face' else dv[hd]
    meta.append({'kind': kind, 'k': k, 'scale': float(m / 32767), 'at': len(out), 'joints': np.round(dj, 6).reshape(-1).tolist() if np.abs(dj).max() > 1e-6 else None}); out += np.round(a / m * 32767).astype('<i2').tobytes()
vid = len(out); out += hd.astype('<u2').tobytes(); base = len(out) + (-len(out) % 4); out += b'\0' * (base - len(out)); out += v0.astype('<f4').tobytes(); tr = len(out); out += T.astype('<u2').tobytes()
open(f'{OUT}/shapes.bin', 'wb').write(out)
json.dump({'vertices': len(v0), 'triangles': len(T), 'face': len(hd), 'faceIds': vid, 'base': base, 'index': tr, 'joints': names, 'rest': np.round(rest, 6).reshape(-1).tolist(), 'modes': meta}, open(f'{OUT}/shapes.json', 'w'), separators=(',', ':'))
print('shapes MB', len(out) / 1e6)
np.savez_compressed(f'{sys.argv[4]}/check.npz', **check, xr=XR.astype('f4'), names=np.array(hx.expression_names)) if len(sys.argv) > 4 else None
