# mend.py <3d folder> : two places on the finished sets where the baked light has a dark gap in it. Run once after the light is baked; a set that has been mended is left alone
#   the stoop : the cap of the low wall had a dark line along it, and a hand laid there seemed to lie on a slit. Strips of the same cloth go over it, lit like the cloth beside them
#   the kitchen : one face of the refrigerator's lower handle read the gap. It reads its mirror image instead
import sys, os, json, numpy as np
G = sys.argv[1]; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import un, tight
from PIL import Image
V = np.dtype([('p', '<i2', 3), ('k', '<i2'), ('uv', '<u2', 2), ('n', 'i1', 3), ('q', 'u1')])

def load(f):
    d = json.load(open(f)); v = np.frombuffer(un(d['v']), V).copy(); q = un(d['i']); four = len(q) == d['n'] * 4
    return d, v, np.frombuffer(q, '<u4' if four else '<u2').reshape(-1, 3).astype(int).copy()
def save(f, d, v, i):
    four = len(v) >= 65536 or len(un(d['i'])) == d['n'] * 4; d['n'] = i.size; d['verts'] = len(v); d['mend'] = 1
    d['v'] = tight(v.tobytes(), 'v', 16); d['i'] = tight(i.astype('<u4' if four else '<u2').tobytes(), 'i', 4 if four else 2); json.dump(d, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)

def cap(f):
    d, v, i = load(f)
    if d.get('mend'): return print('stoop: mended already')
    p, uv = v['p'] / 32767 * 16, v['uv'] / 65535.; im = np.asarray(Image.open(f'{G}/light.webp').convert('RGB')).astype(int); H, W = im.shape[:2]; a = p[i]; b, c, e = a[:, 0], a[:, 1], a[:, 2]
    def hit(x, z): # what lies uppermost at (x, z): its height, its triangle, where it reads the light
        s = [(m[:, 0] - x) * (o[:, 2] - z) - (o[:, 0] - x) * (m[:, 2] - z) for m, o in ((b, c), (c, e), (e, b))]; t = s[0] + s[1] + s[2]
        k = np.where((((s[0] >= 0) & (s[1] >= 0) & (s[2] >= 0)) | ((s[0] <= 0) & (s[1] <= 0) & (s[2] <= 0))) & (np.abs(t) > 1e-9))[0]
        y = (b[k, 1] * s[1][k] + c[k, 1] * s[2][k] + e[k, 1] * s[0][k]) / t[k]; j = k[np.argmax(np.where(y < 3, y, -9))]; w = np.array([s[1][j], s[2][j], s[0][j]]) / t[j]; return y[y < 3].max(), j, (uv[i[j]] * w[:, None]).sum(0)
    def strip(X, Zs, first): # Zs: (where it lies, where it takes its light from)
        r = np.array([[(x, hit(x, z)[0] + .006, z, *hit(x, src)[2]) for z, src in Zs] for x in X]); k = i[hit(X[0], Zs[0][1])[1]][0]; nx, nz = r.shape[:2]; q = r.reshape(-1, 5)
        new = np.zeros(nx * nz, V); new['p'] = np.round(q[:, :3] / 16 * 32767); new['uv'] = np.round(q[:, 3:] * 65535); new['n'] = [0, 127, 0]; new['k'] = v['k'][k]; new['q'] = v['q'][k]
        I = np.arange(nx * nz).reshape(nx, nz); A, B, C, D = [m.ravel() for m in (I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:])]; t = np.r_[np.c_[A, C, B], np.c_[A, D, C]]; P = q[:, :3]
        if np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]])[:, 1].mean() < 0: t = t[:, ::-1]
        lit = np.array([im[int((1 - u[1]) * H), int(u[0] * W)] for u in q[:, 3:]]).sum(1); assert lit.min() > 200, lit.min(); return new, t + first
    s1 = strip(np.arange(-2.95, -1.24, .05), ((2.44, 2.425), (2.475, 2.39), (2.51, 2.355), (2.545, 2.32), (2.58, 2.285)), len(v))
    s2 = strip(np.arange(-2.95, -1.90, .05), ((2.140, 2.285), (2.160, 2.265), (2.185, 2.245), (2.212, 2.222)), len(v) + len(s1[0]))
    t = np.vstack([s1[1], s2[1]]); d['fur'] += t.size; v = np.r_[v, s1[0], s2[0]]; i = np.vstack([t, i]); four = d['n']; save(f, d, v, i); print('stoop:', len(t), 'triangles more')

def grip(f):
    d, v, i = load(f)
    if d.get('mend'): return print('kitchen: mended already')
    p = v['p'] / 32767 * 16; near = (np.abs(p[:, 0] + 6.15) < .12) & (p[:, 1] > 4.2) & (p[:, 1] < 5.8); T = np.where(near[i].all(1))[0]; a = p[i[T]]; n = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True)
    side = lambda s: T[(n[:, 0] * s > .4) & (n[:, 0] * s < .8) & (n[:, 2] > .6) & (np.abs(n[:, 1]) < .1)]; src = np.unique(i[side(1)]); new, own = [], {}
    for t in side(-1):
        for c in range(3):
            k = i[t, c]
            if k not in own:
                m = p[k] * [-1, 1, 1] + [-12.30, 0, 0]; j = src[np.linalg.norm(p[src] - m, axis=1).argmin()]; assert np.linalg.norm(p[j] - m) < .03, (p[k], p[j]); w = v[k].copy(); w['uv'] = v['uv'][j]; own[k] = len(v) + len(new); new.append(w)
            i[t, c] = own[k]
    save(f, d, np.r_[v, np.array(new, V)], i); print('kitchen:', len(new), 'points more')

cap(f'{G}/set.json'); grip(f'{G}/kitchen/set.json')
