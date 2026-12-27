"""python tools/lint.py game/3d [who ...] : clothes that have been worn, by people who hug each other. Where the cloth turns an edge (the fold of a collar, the lip of a pocket, a cuff) it has gone pale, and beside the edge it has kept the dirt;
and here and there a fibre lies on it that came off somebody else. After coats.py (it asks which coat a fibre lies on); may be run again."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D, *WHO = sys.argv[1:]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
from scipy.spatial import cKDTree
from mathutils.bvhtree import BVHTree
from mathutils import Vector
K = 4 / 32767; unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); ALL = ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'dani', 'oks']
FADE = dict(denim=1., cord=.42, melton=.45, tweed=.4, cardi=.35, ribs=.35, plaid=.4, polo=.4, floral=.4, sweater=.3, jumper=.3)   # what goes pale, and how much
SKINS = dict(bang=(226, 116, 58), band=(140, 150, 214), nubi=(238, 184, 50), chuk=(140, 146, 72), yeong=(226, 112, 118), nugu=(70, 172, 142), dani=(178, 150, 206), oks=(226, 176, 140))
NEAR = dict(bang=['yeong', 'nubi', 'band'], band=['nubi', 'chuk', 'bang'], nubi=['band', 'chuk', 'bang'], chuk=['nubi', 'band', 'bang'], yeong=['bang', 'nugu', 'nubi'], nugu=['yeong', 'bang', 'dani'], dani=['nugu', 'yeong', 'oks'], oks=['dani', 'chuk', 'yeong'])
for n in WHO or ALL:
    f = f'{D}/{n}.json'; J = json.load(open(f)); ity = '<u2' if J['verts'] < 65536 else '<u4'; a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); t = np.frombuffer(un(J['i']), ity).reshape(-1, 3).astype(int); M = [m['name'] for m in J['mats']]; m = a['m'] & 15; P = a['p'] * K; no = a['n'] / 127.; bn = a['b'][:, 0]; rg = np.random.default_rng(sum(map(ord, n))); note = ''; LAY = np.repeat(J['coat'][1::2], J['coat'][::2])
    # 1. edges. How the surface turns, at the size of a thumb
    if J.get('edges') != 2:
        for i, k in enumerate(M):
            if k not in FADE: continue
            v = np.flatnonzero((m == i) & ~np.isin(bn, (2, 3)))
            if len(v) < 40: continue
            p, q = P[v], no[v]; T = cKDTree(p); d, h = T.query(p, k=24, distance_upper_bound=.06); ok = np.isfinite(d) & (d > 1e-4); h = np.where(ok, h, 0); same = ok & ((q[h] * q[:, None]).sum(-1) > -.35); dv = p[h] - p[:, None]; w = same * np.exp(-(d / .035) ** 2, where=np.isfinite(d), out=np.zeros_like(d)); turn = -((dv * q[:, None]).sum(-1) / np.maximum(d, 1e-4) * w).sum(1) / np.maximum(w.sum(1), 1e-6)   # above nought: an edge; below: a hollow
            d, h = T.query(p, k=8); w = np.exp(-(d / .025) ** 2) * ((q[h] * q[:, None]).sum(-1) > -.2); turn = (turn[h] * w).sum(1) / w.sum(1); patchy = .75 + .5 * (np.sin(p @ [9.1, 6.3, 4.4]) * np.sin(p @ [-5.2, 11.7, 3.1]) * .5 + .5); e = np.clip((turn - .14) / .34, 0, 1) ** 1.2 * FADE[k] * patchy; g = np.clip((-turn - .16) / .4, 0, 1) * .55
            c = a['c'][v].astype(float); c[:, 0] = np.clip(c[:, 0] - 150 * e, 0, 255); c[:, 1] = np.clip(c[:, 1] - 90 * g, 0, 255); a['c'][v] = np.round(c); note += f' {k} {(e > .15).mean():.2f}/{(g > .1).mean():.2f}'
        J['edges'] = 2; J['v'] = tight(a.tobytes(), 'v', 32)
    # 2. fibres
    kn = J['knots']; hs, hc, hb = np.frombuffer(un(J['hs']), '<i2').reshape(-1, kn, 4), np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4), np.frombuffer(un(J['hb']), 'u1').reshape(J['strands'], -1); keep = J['strands'] - J.get('lint', 0); hs, hc, hb = hs[:keep], hc[:keep], hb[:keep]; loose = hb[:, 1] == 64; thick = np.median(hc[loose, 3]); dark = np.median(hs[loose][..., 3])
    cloth = ~np.isin(bn, (2, 3, 10, 11, 12)) & np.isin(m, [i for i, k in enumerate(M) if k not in ('fleece', 'thread', 'trousers', 'metal', 'horn', 'pearl', 'brass', 'floss', 'pb', 'vb', 'eye', 'mouth', 'wire')]) & (P[:, 1] > .9) & (a['w'][:, 0] > 235) & (a['ao'] > 105); tt = t[cloth[t].all(1)]; ar = np.linalg.norm(np.cross(P[tt[:, 1]] - P[tt[:, 0]], P[tt[:, 2]] - P[tt[:, 0]]), axis=1); B = BVHTree.FromPolygons([tuple(x) for x in P], tt.tolist()); W = 34; X = np.zeros((W, kn, 4)); C = np.zeros((W, 4)); H = np.zeros((W, hb.shape[1])); j = 0
    while j < W:
        q = tt[rg.choice(len(ar), p=ar / ar.sum())]; u = rg.dirichlet((1, 1, 1)); p = u @ P[q]; z = unit(u @ no[q]); x = unit(np.cross(z, rg.normal(size=3))); y = np.cross(z, x); L = rg.uniform(.05, .13) if rg.random() < .8 else rg.uniform(.15, .24); s = np.linspace(0, 1, kn); an = np.cumsum(rg.normal(0, .25) + rg.normal(0, 1.) * np.sin(s * rg.uniform(2, 7) + rg.uniform(0, 6)) * 14 / kn * .30); st = np.stack([np.cos(an), np.sin(an)], 1) * L / kn; xy = np.cumsum(st, 0) - st.sum(0) / 2; Q = p + xy[:, :1] * x + xy[:, 1:] * y; ok = True; R = np.zeros((kn, 3)); up = .0035 + .007 * np.abs(np.sin(s * rg.uniform(2, 5) + rg.uniform(0, 3)))
        for i in range(kn):
            r = B.find_nearest(Vector(Q[i]), .05)
            if r[0] is None or np.dot(r[1], z) < .3: ok = False; break
            R[i] = np.array(r[0]) + np.array(r[1]) * up[i]
        if not ok: continue
        X[j, :, :3] = R; X[j, :, 3] = dark; w = rg.random(); c = np.array(SKINS[rg.choice(NEAR[n])] if w < .5 else SKINS[n] if w < .68 else (222, 214, 200) if w < .88 else (70, 64, 66)) * rg.uniform(.85, 1.1); C[j] = [*np.clip(c, 0, 255), thick * rg.uniform(.8, 1.)]; H[j, 0] = a['b'][q[0], 0]; H[j, 1] = 64 + min(LAY[q[0]], 3); j += 1
    new = np.zeros((W, kn, 4)); new[..., :3] = X[..., :3] / K; new[..., 3] = X[..., 3]; hs = np.r_[hs, np.round(new).astype('<i2')]; hc = np.r_[hc, np.round(C).astype('u1')]; hb = np.r_[hb, H.astype('u1')]
    J['strands'] = len(hs); J['lint'] = W; J['hs'] = tight(hs.astype('<i2').tobytes(), 'hs', kn); J['hc'] = tight(hc.tobytes(), 'v', 4); J['hb'] = tight(hb.tobytes(), 'v', hb.shape[1]); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, 'fibres', W, 'of', len(hs), 'thick', thick, note)
