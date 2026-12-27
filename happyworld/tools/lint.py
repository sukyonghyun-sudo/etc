"""python tools/lint.py game/3d [who ...] : clothes that have been worn, by people who hug each other. Where the cloth turns an edge (the fold of a collar, the lip of a pocket, a cuff) it has gone pale, and beside the edge it has kept the dirt;
and here and there a fibre lies on it that came off somebody else. A button sewn on by hand keeps the ends of its thread. After coats.py (it asks which coat a fibre lies on); may be run again."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D, *WHO = sys.argv[1:]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
from scipy.spatial import cKDTree
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
K = 4 / 32767; unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); ALL = ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'dani', 'oks']
FADE = dict(denim=1., cord=.42, melton=.45, tweed=.4, cardi=.35, ribs=.35, plaid=.4, polo=.4, floral=.4, sweater=.3, jumper=.3)   # what goes pale, and how much
SKINS = dict(bang=(226, 116, 58), band=(140, 150, 214), nubi=(238, 184, 50), chuk=(140, 146, 72), yeong=(226, 112, 118), nugu=(70, 172, 142), dani=(178, 150, 206), oks=(226, 176, 140))
NEAR = dict(bang=['yeong', 'nubi', 'band'], band=['nubi', 'chuk', 'bang'], nubi=['band', 'chuk', 'bang'], chuk=['nubi', 'band', 'bang'], yeong=['bang', 'nugu', 'nubi'], nugu=['yeong', 'bang', 'dani'], dani=['nugu', 'yeong', 'oks'], oks=['dani', 'chuk', 'yeong'])
THREAD = dict(bang=((206, 200, 184), ['pb']), chuk=((74, 60, 50), ['pearl', 'horn']), yeong=((214, 204, 182), ['vb', 'pearl']), nugu=((222, 196, 160), ['metal']), dani=((200, 52, 44), ['horn']), oks=((226, 214, 190), ['horn']))   # what the buttons are sewn on with, and which are sewn
SEW = np.array((.56, .48, .50))   # buttonhole thread, a few shades down from the fleece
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
    # 3. the ends of the thread a button was sewn on with: they come out of its middle, over the rim, and lie down on the cloth
    if n in THREAD:
        col, names = THREAD[n]; _, iv = np.unique(a['p'], axis=0, return_inverse=True); iv = iv.ravel(); ee = iv[t]; N_ = iv.max() + 1; _, lab = connected_components(coo_matrix((np.ones(len(ee) * 2), (np.r_[ee[:, 0], ee[:, 1]], np.r_[ee[:, 1], ee[:, 2]])), (N_, N_)), False); lab = lab[iv]; ends = 0; rb = np.random.default_rng(dict(bang=5, nugu=5).get(n, 1))
        for k in np.flatnonzero((np.bincount(lab) > 30) & (np.bincount(lab) < 500)):
            v = np.flatnonzero(lab == k); p = P[v]
            if M[m[v[0]]] not in names or a['b'][v[0], 0] > 1 or p[:, 1].mean() < 1.2: continue
            c = (p.min(0) + p.max(0)) / 2; e_, ax = np.linalg.eigh(np.cov((p - p.mean(0)).T)); R = np.sqrt(e_[2]) * 1.45; z = ax[:, 0] * np.sign(ax[2, 0])
            if np.sqrt(e_[0]) > .45 * np.sqrt(e_[1]) or np.sqrt(e_[1]) < .8 * np.sqrt(e_[2]) or not .012 < np.sqrt(e_[2]) < .06: continue
            top = ((p - c) @ z).max(); x = unit(np.cross([0, 1., 0], z)); y = np.cross(z, x)
            for _ in range(rb.choice([0, 1, 2], p=(.40, .42, .18))):
                an = rg.uniform(-2.7, -.3); L = R + rg.uniform(.045, .105); s_ = np.linspace(0, 1, kn); th = an + np.cumsum(rg.normal(0, .5) + 1.1 * np.sin(s_ * rg.uniform(3, 7) + rg.uniform(0, 6))) * 2.2 / kn * np.clip(s_ * 2 - .3, 0, 1); q = np.cumsum(np.stack([np.cos(th), np.sin(th)], 1), 0) * L / kn; Q = c + q[:, :1] * x + q[:, 1:] * y; r_ = np.linalg.norm(q, axis=1); hi = top + .004 + .012 * np.sin(np.clip(r_ / R, 0, 1) * np.pi * .8); X1 = np.zeros((1, kn, 4)); X1[0, :, 3] = dark
                for i in range(kn):
                    g_ = np.clip((r_[i] - R * .95) / (R * .9), 0, 1); g_ = g_ * g_ * (3 - 2 * g_); w_ = B.find_nearest(Vector(Q[i]), .15); on = Q[i] + z * hi[i]; X1[0, i, :3] = on if w_[0] is None or np.dot(w_[1], z) < .2 else on * (1 - g_) + (np.array(w_[0]) + np.array(w_[1]) * .010) * g_
                H1 = np.zeros((1, hb.shape[1])); H1[0, 0] = a['b'][v[0], 0]; H1[0, 1] = 64 + min(LAY[v[0]], 3); X = np.r_[X, X1]; C = np.r_[C, [[*np.clip(np.array(col) * rg.uniform(.9, 1.06), 0, 255), thick * 1.9]]]; H = np.r_[H, H1]; ends += 1
        W += ends; note += f' ends {ends}'
    # 4. an ear is a little bag of fleece with foam in it, sewn on by hand from outside: short slanting stitches all round its root
    he = np.isin(a['b'][:, 0], (2, 3)) & (m == M.index('fleece')); _, iv = np.unique(np.c_[a['p'], a['b'][:, :1]], axis=0, return_inverse=True); iv = iv.ravel(); q = t[he[t].all(1)]; ee = iv[q]; N_ = iv.max() + 1; _, lab = connected_components(coo_matrix((np.ones(len(ee) * 2), (np.r_[ee[:, 0], ee[:, 1]], np.r_[ee[:, 1], ee[:, 2]])), (N_, N_)), False); lab = lab[iv]; big = np.bincount(lab[he]).argmax(); BH = BVHTree.FromPolygons([tuple(v) for v in P], q[lab[q[:, 0]] == big].tolist()); sewn = 0
    for k in np.unique(lab[he]):
        v = np.flatnonzero(he & (lab == k)); c = P[v].mean(0)
        if n == 'button' or not 340 < len(v) < 450 or abs(c[0]) < .6 or np.ptp(P[v, 1]) < .22: continue
        BE = BVHTree.FromPolygons([tuple(x) for x in P], q[lab[q[:, 0]] == k].tolist()); h = BH.find_nearest(Vector(c)); o = np.array(h[0]); z = unit(np.array([np.sign(c[0]), 0, 0]) * .8 + np.array(h[1])); x = unit(np.cross([0, 1., 0], z)); y = np.cross(z, x); TH = np.linspace(0, 2 * np.pi, 72, endpoint=False); L = []
        for th in TH:   # out along the head until the ear has been left behind: there it comes out of the head
            d = np.cos(th) * x + np.sin(th) * y; last = o
            for r in np.arange(.02, .40, .008):
                w = BH.find_nearest(Vector(o + d * r)); w = np.array(w[0]); b_ = BE.find_nearest(Vector(w)); inside = np.dot(w - np.array(b_[0]), np.array(b_[1])) < 0
                if inside: last = w
            L.append(last)
        L = np.array(L); L = np.stack([np.convolve(np.r_[L[-4:, i], L[:, i], L[:4, i]], np.ones(5) / 5, 'same')[4:-4] for i in range(3)], 1); per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[L, L[:1]], axis=0), axis=1))]; num = int(per[-1] / .062)
        if per[-1] < .5: continue
        for i in range(num):
            u_ = (i + rg.uniform(-.16, .16)) / num * per[-1] % per[-1]; j_ = np.searchsorted(per, u_, 'right') - 1; f_ = (u_ - per[j_]) / max(per[j_ + 1] - per[j_], 1e-6); p0 = L[j_ % 72] * (1 - f_) + L[(j_ + 1) % 72] * f_; ta = unit(L[(j_ + 2) % 72] - L[(j_ - 1) % 72]); hn = np.array(BH.find_nearest(Vector(p0))[1]); en = np.array(BE.find_nearest(Vector(p0))[1]); away = unit(en - hn * np.dot(en, hn)); up_ = unit(hn - en * np.dot(hn, en)); le = rg.uniform(.034, .046)
            B_ = np.array(BH.find_nearest(Vector(p0 + away * le + ta * .012))[0]) - hn * .006; A_ = np.array(BE.find_nearest(Vector(p0 + up_ * le - ta * .012))[0]) - en * .006; mid = p0 + unit(hn + en) * .040; s_ = np.linspace(0, 1, kn)[:, None]; cv = (1 - s_) ** 2 * A_ + 2 * s_ * (1 - s_) * (2 * mid - (A_ + B_) / 2) + s_ ** 2 * B_
            X1 = np.zeros((1, kn, 4)); X1[0, :, :3] = cv; X1[0, :, 3] = dark; X = np.r_[X, X1]; H1 = np.zeros((1, hb.shape[1])); H1[0, 0] = 2; H1[0, 1] = 64; H = np.r_[H, H1]; C = np.r_[C, [[*np.clip(np.array(SKINS[n]) * SEW * dict(oks=1.42, nugu=1.22, band=.84, dani=1.12).get(n, 1.) * rg.uniform(.92, 1.06), 0, 255), 24]]]; sewn += 1
    W += sewn; note += f' ears {sewn}'
    # 4. what sticks out of Betty's pocket is a ball of wool, wound by hand
    if n == 'oks':
        v = np.flatnonzero((M_ := np.array(M)[m]) == 'floss'); v = v[(np.linalg.norm(P[v] - [.464, 1.175, .533], axis=1) < .075) & (P[v, 1] > 1.121)]; c = np.array([.464, 1.175, .533]); R = .062; v = v[np.linalg.norm(P[v] - c, axis=1) > .03]
        for w_ in range(46):
            ax = unit(rg.normal(size=3) * [1, .8, 1]) if w_ > 30 else unit(np.array([np.sin(w_ // 8 * 1.3), .5 * np.cos(w_ // 8 * 2.1), np.cos(w_ // 8 * 1.3)]) + rg.normal(0, .05, 3)); off = rg.uniform(-.8, .8) if w_ > 30 else (w_ % 8 - 3.5) * .22; x = unit(np.cross(ax, [.3, 1, .2])); y = np.cross(ax, x); r_ = np.sqrt(1 - off ** 2); an = rg.uniform(0, 6.28) + np.linspace(0, 4.4, kn); Q = c + (off * ax + r_ * (np.cos(an)[:, None] * x + np.sin(an)[:, None] * y)) * (R + .004 + .004 * rg.random())
            X1 = np.zeros((1, kn, 4)); X1[0, :, :3] = Q; X1[0, :, 3] = dark; H1 = np.zeros((1, hb.shape[1])); H1[0, 0] = 0; H1[0, 1] = 64 + 2; X = np.r_[X, X1]; C = np.r_[C, [[*np.clip(np.array((192, 128, 40)) * rg.uniform(.66, 1.06), 0, 255), thick * 5]]]; H = np.r_[H, H1]
        u = np.linspace(0, 1, kn); Q = np.stack([.445 - .012 * u + .012 * np.sin(u * 7 + 1), 1.235 - .012 * u - .26 * np.clip(u - .18, 0, 1) ** 1.05, .575 + .07 * np.clip(u / .3, 0, 1)], 1); X1 = np.zeros((1, kn, 4)); X1[0, :, 3] = dark   # and its end hangs out
        for i in range(kn):
            r = B.find_nearest(Vector(Q[i]), .2); g_ = np.clip((u[i] - .16) / .14, 0, 1); X1[0, i, :3] = Q[i] * (1 - g_) + (np.array(r[0]) + np.array(r[1]) * .013) * g_ if r[0] is not None else Q[i]
        H1 = np.zeros((1, hb.shape[1])); H1[0, 1] = 66; X = np.r_[X, X1]; C = np.r_[C, [[186, 124, 40, thick * 5]]]; H = np.r_[H, H1]; W += 47; note += ' wool'
    new = np.zeros((W, kn, 4)); new[..., :3] = X[..., :3] / K; new[..., 3] = X[..., 3]; hs = np.r_[hs, np.round(new).astype('<i2')]; hc = np.r_[hc, np.round(C).astype('u1')]; hb = np.r_[hb, H.astype('u1')]
    J['strands'] = len(hs); J['lint'] = W; J['hs'] = tight(hs.astype('<i2').tobytes(), 'hs', kn); J['hc'] = tight(hc.tobytes(), 'v', 4); J['hb'] = tight(hb.tobytes(), 'v', hb.shape[1]); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, 'fibres', W, 'of', len(hs), 'thick', thick, note)
