"""Twenty-two years of the same clothes: python tools/worn.py <folder> <names...>, after wig.py and before hulls.mjs.
Cloth hangs from the shoulders, bunches at the waist and pulls at the armpits; the high places have been washed pale and the low ones have kept the dirt.
A vertex of cloth keeps its wear in the colour that cloth does not use: 255 - red is how faded, 255 - green how grimy. Everything sewn to the cloth moves with it."""
import sys, json, base64, os, zlib
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import un
from scipy.spatial import cKDTree
D, WHO = sys.argv[1], sys.argv[2:]; V = lambda *a: np.array(a, 'f8'); norm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
STYLE = dict(bang=(1.0, .34, 1), band=(.8, .30, 2), nubi=(.8, .45, 3), chuk=(.7, .30, 4), yeong=(.9, .50, 5), nugu=(1.0, .85, 6), dani=(.7, .55, 7), oks=(.7, .42, 8))   # how deep the folds are, how washed out, whose
def wave(q, f, seed):   # smooth noise, a sum of a few plane waves, so that it can be asked anywhere
    g = np.random.default_rng(seed); k = norm(g.normal(0, 1, (9, 3))) * g.uniform(.6, 1.4, (9, 1)) * f; return np.sin(q @ k.T + g.uniform(0, 6.3, 9)).sum(1) / 3.2
ridge = lambda x: 1 - np.abs(np.sin(x)) ** .75 * 1.55   # sharp crests, broad hollows
def folds(p, s):
    x, y, z = p.T; a = np.arctan2(x, z + 1e-9); R = .55; q = np.stack([np.sin(a) * R, y, np.cos(a) * R], 1); side = np.where(x < 0, -1., 1.)
    drift = .55 * wave(q * V(1, .55, 1), 2.6, s) + .22 * wave(q * V(1, .6, 1), 6.0, s + 1); low = np.clip((2.0 - y) / 1.3, 0, 1)
    hang = ridge((a * 3.4 + drift * 2.4 + s)) * low ** 1.2 * (.55 + .45 * np.clip(wave(q, 2.2, s + 2), -1, 1))
    u, v = (np.abs(a) - 1.25) * R, y - 1.98; d = np.hypot(u, v); f = np.arctan2(-v, -u + 1e-9); pull = ridge(f * 4.2 + .9 * wave(q, 5, s + 3) + side * .8) * np.exp(-(d / .42) ** 2) * np.clip(d / .10, 0, 1)
    waist = 1.0 + .10 * np.sin(a * 2 + s) + .05 * wave(q, 4, s + 5); bunch = ridge((y - waist) * 15 + 1.1 * wave(q * V(1, .5, 1), 4.5, s + 4)) * np.exp(-((y - waist) / .22) ** 2) * np.clip(.35 + .8 * wave(q, 3, s + 6), 0, 1)
    return (.62 * hang + .72 * pull + .62 * bunch) * np.clip((2.16 - y) / .16, 0, 1)
for n in WHO:
    f = f'{D}/{n}.json'; J = json.load(open(f))
    if J.get('worn'): print(n, 'is worn already'); continue
    deep, wash, s = STYLE[n]; a = np.frombuffer(un(J['v']), dtype=[('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]).copy(); mt = J['mats']; names = [m['name'] for m in mt]
    p = a['p'] / 32767. * 4; nn = a['n'] / 127.; head = (a['b'][:, 0] == 2) | (a['b'][:, 0] == 3); woven = np.isin(a['m'], [i for i, m in enumerate(mt) if m.get('cloth') and m['name'] not in ('fleece', 'mouth')]) & ~head; sewn = ~head & (a['m'] != 0); w = a['w'] / 255.; torso = ((a['b'] <= 1) * w).sum(1) * np.clip((.62 - np.abs(p[:, 0])) / .10, 0, 1)
    h = folds(p, s); amp = .050 * deep * torso * sewn; dr = norm(p * V(1, 0, 1)); t1 = norm(np.cross(nn, V(.2, 1, .1))); t2 = np.cross(nn, t1); e = .012; g1, g2 = ((folds(p + t * e, s) - folds(p - t * e, s)) / (2 * e) for t in (t1, t2)); k = (dr * nn).sum(1); move = (h - .45) * amp
    m2 = norm(nn - 1.35 * ((t1 * g1[:, None] + t2 * g2[:, None]) * (amp * k)[:, None])); a['p'][sewn] = np.round(np.clip((p + dr * move[:, None])[sewn] / 4, -1, 1) * 32767); a['n'][sewn] = np.round(m2[sewn] * 127); ao = a['ao'] / 255. * (1 + torso * deep * np.clip(h * .75 - .15, -.62, .12)); a['ao'][sewn] = np.round(np.clip(ao[sewn], 0, 1) * 255)
    if 'metal' in names:   # the snaps on the pocket flaps had sunk into the flaps
        sn = (a['m'] == names.index('metal')) & (np.abs(p[:, 0]) > .36); a['p'][sn] += np.round((np.sign(p[sn, :1]) * V(.022, 0, 0) + V(0, 0, .046)) / 4 * 32767).astype('i2'); ok = (a['m'] == names.index('metal')) & ~sn; a['ao'][sn] = int(np.median(a['ao'][ok])); a['c'][sn] = np.median(a['c'][ok], 0)
    if 'blouse' in names:   # tucked in, not through the hem of the waistcoat
        tk = (a['m'] == names.index('blouse')) & (torso > .3); sq = a['p'][tk] * (1 - V(1, 0, 1) * (.07 * torso[tk] * np.exp(-((p[tk, 1] - .74) / .16) ** 2))[:, None]); a['p'][tk] = np.round(sq)
    th = np.isin(a['m'], [i for i, x in enumerate(names) if x == 'thread']) & ~head; near = np.full(len(a), 9.)
    if th.sum(): near[woven] = cKDTree(p[th]).query(p[woven])[0]
    q = a['r'] / 32767. * 4; big, mid = wave(q, 3.2, s + 20), wave(q, 9, s + 21); arm = 1 - torso; tip = np.zeros(len(a))
    for b in (5, 8): on = woven & (a['b'][:, 0] == b); tip[on] = np.clip((np.percentile(p[on][:, 1], 22) - p[on][:, 1]) / .12, 0, 1) if on.any() else 0
    fade = wash * (.50 * np.exp(-(near / .055) ** 2) + .55 * np.clip(h, 0, 1) * torso + .22 * np.clip(big + .2, 0, 1) + .16 * np.clip(mid, 0, 1) + .30 * tip); dirt = .35 * np.clip(-h, 0, 1) * torso + .45 * tip + .25 * np.clip(-big, 0, 1) + .30 * np.clip((.75 - p[:, 1]) / .5, 0, 1)
    a['c'][woven, 0] = 255 - np.round(np.clip(fade[woven], 0, 1) * 255); a['c'][woven, 1] = 255 - np.round(np.clip(dirt[woven], 0, 1) * 255)
    for m in mt:
        if m['name'] == 'cord': m['tint'] = [.350, .148, .015]
        if m['name'] == 'floral': m['scale'] = m.get('scale', 1) * 1.4   # a small print, as on a real child's waistcoat
    J['v'] = base64.b64encode((lambda c: c.compress(a.tobytes()) + c.flush())(zlib.compressobj(9, zlib.DEFLATED, -15))).decode(); J['worn'] = True; json.dump(J, open(f, 'w')); print(n, 'cloth', int(woven.sum()), 'moved up to', np.abs(move[sewn]).max().round(3), 'faded', np.percentile(fade[woven], (10, 50, 90)).round(2), flush=True)
