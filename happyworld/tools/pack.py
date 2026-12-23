"""Cuts the exposures into sprites with a relief grid and writes game/stage.json + game/relief.json.
python tools/pack.py <front heads> <limbs> <turned heads> [out]   plate 2400x1350; lengths in stage.json are puppet units, neck joint = origin, y up, z to camera"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.signal import medfilt
F1, F2, F3 = sys.argv[1:4]; R = sys.argv[4] if len(sys.argv) > 4 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game'); os.makedirs(R + '/img', exist_ok=True); W, H = 2400, 1350; FOC = W * 47.8 / 36; NX, NY = 48, 36
SPOT = dict(band=(-4.05, 1.62, -.55), nubi=(-2.50, -.42, .75), chuk=(-1.02, 1.05, -.75), bang=(.78, -.12, .80), yeong=(2.78, -.08, .15), nugu=(4.42, 1.22, -.35)); NECK = dict(band=2.75, nubi=2.68, chuk=2.70, bang=2.72, yeong=2.68, nugu=2.80); WIDE = dict(band=.96, nubi=.92, chuk=1.02, yeong=.92, nugu=.98)
c, look = np.array([.2, 4.35, 17.]), np.array([.2, 3.72, 0.]); f = (look - c) / np.linalg.norm(look - c); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
def proj(p): d = np.array(p) - c; z = d @ f; return np.array([W / 2 + FOC * (d @ r) / z, H / 2 - FOC * (d @ u) / z]), float(z)
def box(a, t=6, p=5): m = a[..., 3] > t; x, y = np.nonzero(m.any(0))[0], np.nonzero(m.any(1))[0]; return [int(max(0, x[0] - p)), int(max(0, y[0] - p)), int(min(W, x[-1] + 1 + p)), int(min(H, y[-1] + 1 + p))]
load = lambda q: Image.open(q).convert('RGBA'); tot = 0; Z = []; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def save(im, n, q=92):
    global tot; im.save(f'{R}/img/{n}.webp', quality=q, method=5, alpha_quality=92); tot += os.path.getsize(f'{R}/img/{n}.webp')
def relief(path, b):
    """Height of the surface above the puppet's middle at every knot of the grid."""
    a = np.array(load(path), 'f4'); k = W / a.shape[1]; w = (a[..., 3] / 255) ** 2; v = a[..., 0] / 255 * 3.6 - 1.8; w[w < .5] = 0; i = nd.distance_transform_edt(w == 0, return_distances=False, return_indices=True); v = v[i[0], i[1]]; v = nd.median_filter(v, 5); v = nd.gaussian_filter(v, 2.8); X, Y = np.meshgrid(np.linspace(b[0], b[2], NX + 1), np.linspace(b[1], b[3], NY + 1), indexing='ij'); g = nd.map_coordinates(v, [Y / k - .5, X / k - .5], order=1, mode='nearest'); g = np.maximum(g, -.55); Z.append(np.clip(g * 8192, -32767, 32767).astype('<i2')); return len(Z) - 1
def sprite(im, name, zp): b = box(np.array(im)); save(im.crop(b), name); return dict(t=name, box=b, z=relief(zp, b))
def chin(a, nx, ny, half=95):
    lit = (a[..., 3] > 200) & (a[..., :3].max(-1) > 58); xs = np.arange(int(nx) - half, int(nx) + half + 1); y0, y1 = int(ny) - 260, int(ny) + 40; v = np.array([(lambda k: k[-1] if len(k) else 200)(np.nonzero(lit[y0:y1, x])[0]) for x in xs]) + y0; return xs, np.round(medfilt(v.astype(float), 31)).astype(int)
def trim(im, nx, ny):
    """Takes the black underside of the head away so the neck shows."""
    a = np.array(im); xs, cy = chin(a.astype('f4'), nx, ny)
    for x, y in zip(xs, cy):
        k = a[y + 1:y + 27, x].astype('f4'); i = np.arange(1, len(k) + 1); g = (1 - ss(62, 92, abs(x - nx))) * ss(0, 2.5, i) * (1 - ss(16, 26, i)) * (1 - ss(45, 75, k[..., :3].max(-1))); k[..., 3] *= 1 - g; a[y + 1:y + 27, x] = k.astype('u1')
    return Image.fromarray(a)
J = dict(w=W, h=H, foc=FOC, nx=NX, ny=NY, who={}); save(load(F1 + '/bg.png').convert('RGB'), 'bg', 92); im = load(F1 + '/rail.png'); b = box(np.array(im)); save(im.crop(b), 'rail'); J['rail'] = dict(box=b, dist=proj((3, 1.8, 1.9))[1])
for n in SPOT:
    s = np.array(SPOT[n], float); nk = s + [0, NECK[n], .05]; (nx, ny), D = proj(nk); U = lambda q: [round(float(v), 4) for v in ((s + q - nk) @ r, (s + q - nk) @ u, -(s + q - nk) @ f)]; px = lambda q: proj(s + q)[0]
    if not os.path.exists(f'{F2}/{n}.arm1.png') or not os.path.exists(f'{F2}/{n}.arm1_z.png'): continue
    d = dict(neck=[float(nx), float(ny)], dist=D, arm={}, head={}); Y, X = np.mgrid[0:H, 0:W]; w = WIDE.get(n, 1.); k = FOC / D
    # trunk: the stubs of the sleeves are cut back to the round of the shoulder
    a = np.array(load(f'{F2}/{n}.trunk.png'), 'f4'); wx, wy = (X - px([0, 1.8, .2])[0]) / k, 1.8 - (Y - px([0, 1.8, .2])[1]) / k; inside = np.minimum(np.minimum(np.hypot(wx / (.70 * w), (wy - 1.80) / .78), np.hypot(wx / (.74 * w), (wy - 1.0) / .9)), np.hypot(np.maximum(np.abs(wx) - .44 * w, 0), wy - 2.22) / .30); cut = np.ones((H, W), 'f4')
    A = {i: [np.array(q, float) for q in ([i * .52, 2.18, 0], [i * 1.0, 1.74, .06], [i * 1.24, 1.20, .26])] for i in (-1, 1)}
    for i in (-1, 1):
        p0, p1 = px(A[i][0]), px(A[i][1]); e = p1 - p0; t = ((X - p0[0]) * e[0] + (Y - p0[1]) * e[1]) / (e @ e); cut = np.where((np.sign(wx) == i) & (wy > 1.35) & (np.abs(wx) > .3), np.minimum(cut, np.maximum(1 - ss(.16, .30, t), 1 - ss(1.0, 1.10, inside))), cut)
    a[..., 3] *= cut; black = (a[..., :3].max(-1) < 40) & (Y < ny + 10) & (np.abs(X - nx) < 90); up = np.maximum(ny - 40 - Y, 0) / 90; a[..., :3] *= (1 - .75 * ss(.05, .9, up))[..., None]; d['trunk'] = sprite(Image.fromarray(np.clip(a, 0, 255).astype('u1')), n + '_trunk', f'{F2}/{n}.trunk_z.png')
    for i, m in ((-1, 'l'), (1, 'r')):
        a = np.array(load(f'{F2}/{n}.arm{i}.png'), 'f4'); p0, p1 = px(A[i][0]), px(A[i][1]); e = p1 - p0; t = ((X - p0[0]) * e[0] + (Y - p0[1]) * e[1]) / (e @ e); a[..., 3] *= ss(.03, .16, t); d['arm'][m] = dict(sprite(Image.fromarray(np.clip(a, 0, 255).astype('u1')), f'{n}_{m}', f'{F2}/{n}.arm{i}_z.png'), j=[U(q) for q in A[i]])
    M = []; f0 = None
    for v, q in ((0, 'c'), (-38, 'l'), (38, 'r')):
        L = []
        for i in range(4):
            g = f'{F1}/{n}.m{i}.png' if v == 0 else f'{F3}/{n}.m{i}_{v}.png'; z = f'{F3}/{n}.m{i}_{v}_z.png'
            if not os.path.exists(g): L.append(None); continue
            im = load(g)
            if v == 0: a = np.array(im, 'f4'); f0 = a if i == 0 else f0; M.append(float(np.median(chin(a, nx, ny, 40)[1])))
            if v == 0 and i == 3: e = np.abs(a[..., :3] - f0[..., :3]).max(-1)[:, int(nx) - 45:int(nx) + 45].mean(1); mouth = float(np.nonzero(e > 40)[0][0])
            if not os.path.exists(z): L.append(None); continue
            L.append(sprite(trim(im, nx + v / 38 * 26, ny), f'{n}_{q}{i}', z))
        d['head'][q] = L
    d['chin'] = [round((ny - y) / k, 4) for y in M]; d['mouth'] = round((ny - (mouth if len(M) == 4 else M[0] - 50)) / k, 4); hb = d['head']['c'][0]['box']; d['top'] = round((ny - hb[1]) / k, 3); d['half'] = round((hb[2] - hb[0]) / 2 / k, 3); J['who'][n] = d; print(n, 'dist', round(D, 2), 'mouth', d['mouth'], 'chin', d['chin'], 'heads', [sum(x is not None for x in y) for y in d['head'].values()])
if os.path.exists(f'{F1}/sign.png'): im = load(F1 + '/sign.png'); save(im.crop(box(np.array(im))) if im.size[0] == W else im.crop(im.getchannel('A').getbbox()), 'sign', 90)
import base64; json.dump(dict(z=base64.b64encode(np.stack(Z).tobytes()).decode()), open(R + '/relief.json', 'w')); json.dump(J, open(R + '/stage.json', 'w')); print(round(tot / 1e6, 2), 'MB', len(Z), 'reliefs')
