"""python tools/tidy.py game/3d : what was left lying about the necks. Lucy's pinafore had two rows of stitches along one edge, one tangled in the other: the broken one goes. A curl of hers lay across her throat.
The neck of Betty's blouse caught the light in dashes. After rows.py, before coats.py; may be run again."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; WHO = sys.argv[2:] or ['yeong', 'oks', 'dani', 'bang', 'nugu', 'chuk', 'nubi', 'band']; sys.argv = ['x', 'x', 'none']
from drape import F, un, names
from pack import tight
from scipy.spatial import cKDTree
from mathutils.bvhtree import BVHTree
from mathutils import Vector
K = 4 / 32767
for n in WHO:
    f = f'{D}/{n}.json'; J = json.load(open(f)); ity = '<u2' if J['verts'] < 65536 else '<u4'; a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); t = np.frombuffer(un(J['i']), ity).reshape(-1, 3).astype(int); g, N, nb, wd = names(J, a, t); P = a['p'] * K; m = a['m'] & 15
    if n == 'yeong':
        T = cKDTree(P[np.isin(g, [i for i, k in enumerate(N) if k.startswith('piping')])]); own = [k['name'] for k in J['mats']].index('floral') + 1; gone = np.zeros(len(a), bool)
        for q in np.unique(wd[m == own]):
            s = wd == q; c = P[s].mean(0)
            if s.sum() < 40 and c[1] > 1.5 and T.query(c)[0] < .075: gone |= s
        new = np.cumsum(~gone) - 1
        for q, fk in (('i', 'fur'), ('i1', 'fur1'), ('i2', 'fur2'), ('i3', None)):
            if q not in J: continue
            t = np.frombuffer(un(J[q]), ity).reshape(-1, 3).astype(int); keep = ~gone[t].any(1)
            if J.get(fk): J[fk] = int(3 * keep[:J[fk] // 3].sum())
            J['tris'] = int(keep.sum()) if q == 'i' else J['tris']; J[q] = tight(new[t[keep]].astype(ity).tobytes(), 'i', 2 if ity == '<u2' else 4)
        a = a[~gone]
        hs, hc, hb, hv = (np.frombuffer(un(J[k]), d).reshape(s).copy() for k, d, s in (('hs', '<i2', (-1, J['knots'], 4)), ('hc', 'u1', (-1, 4)), ('hb', 'u1', (J['strands'], -1)), ('hv', 'u1', (-1, 5)))); X = hs[..., :3] * K
        bad = ((np.abs(X[..., 0]) < .50) & (X[..., 1] < -.93)).any(1); bad[J['long']:] = False; good = np.flatnonzero(~bad[:J['long']])
        for i in np.flatnonzero(bad): j = good[np.argmin(np.linalg.norm(X[good, 0] - X[i, 0], axis=1))]; hs[i], hc[i], hb[i], hv[i] = hs[j], hc[j], hb[j], hv[j]
        J['hs'] = tight(hs.tobytes(), 'hs', J['knots']); J['hc'] = tight(hc.tobytes(), 'v', 4); J['hb'] = tight(hb.tobytes(), 'v', hb.shape[1]); J['hv'] = tight(hv.tobytes(), 'v', 5); print(n, 'stitch corners off', int(gone.sum()), 'curls moved', int(bad.sum()))
    if n == 'oks':
        k = np.flatnonzero((g == N.index('crepe1')) & (P[:, 1] > 2.47) & (np.hypot(P[:, 0], P[:, 2]) < .40)); o = P[k] * [1, 0, 1]; o /= np.linalg.norm(o, axis=1, keepdims=True); o = o * .8 + [0, .6, 0]; good = a['ao'][(g == N.index('crepe1')) & (P[:, 2] > .2) & (P[:, 1] > 2.3)]; a['n'][k] = np.round(o * 127); a['ao'][k] = np.percentile(good, 60); print(n, 'edge', len(k))
    if n == 'dani':   # little dark slits in the front of the jumper, where corners had been under a scarf that is no longer there
        k = np.flatnonzero((g == N.index('jumper2')) & (np.abs(P[:, 0]) < .34) & (P[:, 2] > .3) & (P[:, 1] > .98)); q = a['n'][k] / 127.; T = cKDTree(P[k]); d, h = T.query(P[k], k=28); fine = np.percentile(a['ao'][k][h], 65, axis=1); b = a['ao'][k] < fine * .9; a['ao'][k[b]] = np.round(fine[b] * .95); b2 = q[:, 2] < .6; v = (q[h] * (q[h][..., 2:] > .6)).sum(1); v /= np.linalg.norm(v, axis=1, keepdims=True) + 1e-9; a['n'][k[b2]] = np.round(v[b2] * 127); print(n, 'slits', int(b.sum()), int(b2.sum()))
    if n == 'bang':   # the felt his wool is knotted into ends under the wool: its lower edge goes into the head, not out of it
        q = [z for z in np.unique(wd[(g == N.index('head')) & (P[:, 1] > .8)]) if 300 < (wd == z).sum() < 1200]; big = wd == np.bincount(wd[g == N.index('head')]).argmax(); T = cKDTree(P[big]); nb_ = a['n'][big] / 127.
        for z in q:
            v = np.flatnonzero((wd == z) & (P[:, 2] < -.35) & (P[:, 1] < -.26)); d, h = T.query(P[v]); k = np.clip((-.26 - P[v, 1]) / .10, 0, 1)[:, None]; out = ((P[v] - P[big][h]) * nb_[h]).sum(1)[:, None]; a['p'][v] = np.round((P[v] - nb_[h] * np.maximum(out + .035, 0) * k) / K); print(n, 'felt', len(v))
    if n == 'nugu' and not J.get('jersey'):   # an old cotton shirt has no long smooth valleys: they gleamed like satin
        k = np.flatnonzero((g == N.index('tee1')) & (P[:, 2] > 0)); q = a['n'][k] / 127.; T = cKDTree(P[k]); r_ = T.query_ball_point(P[k], .17); v = np.array([(q[h] * np.exp(-((P[k][h] - P[k[i]]) ** 2).sum(1) / .008)[:, None]).sum(0) for i, h in enumerate(r_)]); v /= np.linalg.norm(v, axis=1, keepdims=True); v = v * .72 + q * .28; v /= np.linalg.norm(v, axis=1, keepdims=True); a['n'][k] = np.round(v * 127); J['jersey'] = 1; J['mats'][5].update(bump=.0040, con=.34); print(n, 'shirt', len(k))
    if n in ('yeong', 'nubi') and not J.get('tucked'):   # below the armhole the blouse belongs to the body under the vest, and does not come up over it with the arm
        ss = lambda a_, b_, v: np.clip((v - a_) / (b_ - a_), 0, 1) ** 2 * (3 - 2 * np.clip((v - a_) / (b_ - a_), 0, 1)); W = np.zeros((len(a), 19)); [np.add.at(W, (np.arange(len(a)), a['b'][:, c_].astype(int)), a['w'][:, c_] / 255.) for c_ in range(4)]; arms = list(range(4, 10)) + list(range(13, 17)); k = np.flatnonzero((m == [q['name'] for q in J['mats']].index('blouse' if n == 'yeong' else 'stripes')) & (W[:, arms].sum(1) > .01) & (np.abs(P[:, 0]) < 1.06) & (P[:, 1] < 1.80))
        keep = 1 - (1 - ss(1.56, 1.76, P[k, 1])) * (1 - ss(.62, 1.06, np.abs(P[k, 0]))); near_ = np.abs(P[k, 0]) < .8; a['p'][k[near_], 0] = np.round((np.sign(P[k, 0]) * (np.abs(P[k, 0]) - np.maximum(np.abs(P[k, 0]) - .60, 0) * (1 - keep) * .9 * (1 - ss(1.62, 1.72, P[k, 1]))) / K)[near_]); L = W[k][:, arms] * .74 * (1 - keep[:, None]); w1 = np.clip((P[k, 1] - .9) / .5, 0, 1); Wk = W[k]; Wk[:, arms] -= L; Wk[:, 1] += L.sum(1) * w1; Wk[:, 0] += L.sum(1) * (1 - w1); o = np.argsort(-Wk, 1)[:, :4]; w = np.take_along_axis(Wk, o, 1); w = np.round(w / w.sum(1, keepdims=True) * 255).astype(int); w[:, 0] += 255 - w.sum(1); a['b'][k] = o; a['w'][k] = w; J['tucked'] = 1; print(n, 'tucked', len(k), round(float(L.sum(1).max()), 2))
    if n == 'chuk' and J.get('matted') != 1:   # old grey mohair does not shine like tinsel, and its whitest locks are not white
        J['shine'] = [.045, 12]; J['wool'] = .62; J['tip'] = [1.16, 1.16, 1.15]; hc = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4).copy(); hb = np.frombuffer(un(J['hb']), 'u1').reshape(J['strands'], -1); k = np.flatnonzero(hb[:, 1] < 64); l_ = hc[k, :3].astype(float).mean(1); lo = np.median(l_); top = lo + (np.percentile(l_, 97) - lo) * .52; w = np.where(l_ > lo, lo + (l_ - lo) * (top - lo) / max(l_.max() - lo, 1), l_); print(n, 'locks', lo, l_.max(), '->', round(w.max(), 1)); hc[k, :3] = np.clip(np.round(hc[k, :3] * (w / np.maximum(l_, 1))[:, None]), 0, 255); J['hc'] = tight(hc.tobytes(), 'v', 4); J['matted'] = 1
    if n == 'chuk':   # a few stitches in his side still held on to the sleeve, and stood out as a chip when the arm went up
        W = np.zeros((len(a), 19)); [np.add.at(W, (np.arange(len(a)), a['b'][:, c_].astype(int)), a['w'][:, c_] / 255.) for c_ in range(4)]; arms = list(range(4, 10)) + list(range(13, 17)); r = W[:, arms].sum(1); k = np.flatnonzero((m == [q['name'] for q in J['mats']].index('cardi')) & (r > 0) & (r < .16) & (np.abs(P[:, 0]) < .82) & (P[:, 1] < 1.27))
        Wk = W[k]; Wk[:, 1] += Wk[:, arms].sum(1); Wk[:, arms] = 0; o = np.argsort(-Wk, 1)[:, :4]; w = np.take_along_axis(Wk, o, 1); w = np.round(w / w.sum(1, keepdims=True) * 255).astype(int); w[:, 0] += 255 - w.sum(1); a['b'][k] = o; a['w'][k] = w; print(n, 'let go', len(k))
    if n == 'dani':   # and where the front of the jumper comes through its own welt
        t = np.frombuffer(un(J['i']), ity).reshape(-1, 3).astype(int); P = a['p'] * K; T = BVHTree.FromPolygons([tuple(v) for v in P], t.tolist()); w_ = np.flatnonzero((g == N.index('jumper0')) & (P[:, 1] > .95) & (P[:, 1] < 1.1) & (P[:, 2] > .3)); top = np.percentile(P[w_, 1], 90); k = np.flatnonzero((g == N.index('jumper2')) & (P[:, 1] < top) & (P[:, 1] > .9) & (P[:, 2] > .3)); far = np.minimum(1, (top - P[k, 1]) / .03); a['p'][k, 2] = np.round((P[k, 2] - .05 * far) / K); print(n, 'under the welt', len(k), round(float(top), 3))
    if n == 'oks' and J.get('pockets') != 1:   # behind each knitted pocket an older one was still sewn on, a little to the side
        own = [k['name'] for k in J['mats']].index('cardi'); gone = np.zeros(len(a), bool)
        for q in np.unique(wd[(m == own) & (P[:, 1] > .8) & (P[:, 1] < 1.25) & (np.abs(np.abs(P[:, 0]) - .46) < .1)]):
            s = wd == q; c = P[s].mean(0); w_ = np.ptp(P[s], axis=0)
            if 100 < s.sum() < 300 and abs(abs(c[0]) - .46) < .06 and .8 < c[1] < 1.2 and w_[0] < .45: gone |= s
        for q, fk in (('i', 'fur'), ('i1', 'fur1'), ('i2', 'fur2'), ('i3', None)):
            if q not in J: continue
            t_ = np.frombuffer(un(J[q]), ity).reshape(-1, 3).astype(int); keep = ~gone[t_].any(1)
            if J.get(fk): J[fk] = int(3 * keep[:J[fk] // 3].sum())
            if q == 'i': J['tris'] = int(keep.sum())
            J[q] = tight(t_[keep].astype(ity).tobytes(), 'i', 2 if ity == '<u2' else 4)
        J['pockets'] = 1; print(n, 'old pockets off', int(gone.sum()))
    if n in ('oks', 'chuk'):   # a button is one hard thing: it goes where the cloth under its middle goes, with the thread that holds it
        t = np.frombuffer(un(J['i']), ity).reshape(-1, 3).astype(int); P = a['p'] * K; M = [k['name'] for k in J['mats']]; hard = np.isin(m, [M.index(k) for k in ('horn', 'pearl') if k in M]); cloth = [M.index(k) for k in ('cardi', 'ribs', 'plaid', 'crepe') if k in M]; TB = BVHTree.FromPolygons([tuple(v) for v in P], t[np.isin(m[t[:, 0]], cloth)].tolist()); tt = t[np.isin(m[t[:, 0]], cloth)]; done = 0
        for q in np.unique(wd[hard]):
            s = wd == q; c = P[s].mean(0)
            if np.ptp(P[s], axis=0).max() > .2 or c[1] < .5 or c[1] > 2.3 or c[2] < .2 or a['b'][s][0, 0] in (2, 3): continue
            r_ = np.ptp(P[s], axis=0).max() * .62; near = np.unique(wd[(np.linalg.norm(P - c, axis=1) < r_ * .7) & ~s]); s |= np.isin(wd, [z for z in near if (wd == z).sum() < 90 and np.linalg.norm(P[wd == z] - c, axis=1).max() < r_]); h = TB.find_nearest(Vector(c)); v = tt[h[2]]; w = 1 / (np.linalg.norm(P[v] - np.array(h[0]), axis=1) + .004); w /= w.sum(); W = np.zeros(19)
            for c_, v_ in zip(w, v): np.add.at(W, a['b'][v_].astype(int), a['w'][v_] * c_)
            j = np.argsort(-W)[:4]; wi = np.round(W[j] / W[j].sum() * 255).astype(int); wi[0] += 255 - wi.sum(); a['b'][s] = j; a['w'][s] = wi; nn = np.array(h[1]) * np.sign(h[1][2]); gap = ((P[s] - np.array(h[0])) @ nn).min(); a['p'][s] = np.round((P[s] + nn * max(0, .002 - gap - .012)) / K); done += 1
        print(n, 'buttons', done)
    if n in ('dani', 'bang', 'nugu'):   # along the two edges of an open jacket some corners belong to the lining, and look out in front as dark nicks
        t = np.frombuffer(un(J['i']), ity).reshape(-1, 3).astype(int); P = a['p'] * K; T = BVHTree.FromPolygons([tuple(v) for v in P], t.tolist()); body = N.index('body'); seen = set()
        for y in np.arange(1.0, 2.40, .004):
            for s_ in (-1, 1):
                for x in np.arange(.11, .27, .003):
                    h = T.ray_cast(Vector((s_ * x, y, 2)), Vector((0, 0, -1)))
                    if h[0] is not None and g[t[h[2]][0]] == body: seen.update(t[h[2]].tolist())
        q = np.array(sorted(seen)); m_ = a['m'][q] & 15; cloth = m_ == np.bincount(m_).argmax(); q = q[cloth]; no = a['n'][q] / 127.; bad = (no[:, 2] < .35) | (a['ao'][q] < 70); good = q[~bad]; d, h = cKDTree(P[good]).query(P[q[bad]], k=6); w = 1 / (d + .01); w /= w.sum(1, keepdims=True); v = ((a['n'][good][h] / 127.) * w[..., None]).sum(1); v /= np.linalg.norm(v, axis=1, keepdims=True); a['n'][q[bad]] = np.round(v * 127); a['ao'][q[bad]] = np.round((a['ao'][good][h] * w).sum(1) * .92); print(n, 'nicks', int(bad.sum()), 'of', len(q))
    if n in ('bang', 'nugu'):   # pockets were moved once, and the shade they had thrown stayed behind on the cloth as a smudge: what the light reaches now is lit
        P = a['p'] * K; ty = [i for i, x in enumerate(J['mats']) if x['name'] in ('cord', 'denim')]; s = np.flatnonzero(np.isin(a['m'] & 15, ty) & (P[:, 2] > .12) & (np.abs(P[:, 0]) < .60) & (P[:, 1] > .95) & (P[:, 1] < 2.0)); T = BVHTree.FromPolygons([tuple(v) for v in P], np.frombuffer(un(J['i1']), ity).reshape(-1, 3).astype(int).tolist())
        z = 1 - 2 * (np.arange(90) + .5) / 90; ph = np.arange(90) * 2.39996; S_ = np.stack([np.sqrt(1 - z * z) * np.cos(ph), z, np.sqrt(1 - z * z) * np.sin(ph)], 1); nm = a['n'][s] / 127.; nm /= np.maximum(np.linalg.norm(nm, axis=1, keepdims=True), 1e-6)
        sky = np.array([sum(c for d, c in zip(S_[c_ > .08], c_[c_ > .08]) if T.ray_cast(Vector(p + v * .014), Vector(d), .8)[0] is None) / max(c_[c_ > .08].sum(), 1e-6) for p, v, c_ in zip(P[s], nm, nm @ S_.T)]); ao = a['ao'][s].astype(float); kf = np.median(ao[sky > .55] / sky[sky > .55]); tr = cKDTree(P[s]); sky = np.array([sky[q].mean() for q in tr.query_ball_point(P[s], .022)]); to = np.maximum(ao, sky * kf * .92); a['ao'] = a['ao'].copy(); a['ao'][s] = np.clip(to, 0, 235); q = s[(P[s, 1] > 1.70) & (np.abs(P[s, 0]) > .22)]; a['c'] = a['c'].copy(); a['c'][q, 1] = np.maximum(a['c'][q, 1], 232); print(n, 'smudges', int((to > ao + 25).sum()), 'of', len(s), 'light', round(float(kf)))
    if n == 'band':   # on the shoulders of the jumper a scrap of a stripe began beside the collar and went nowhere
        st = a['st'] / 32767. * 8; q = ((a['m'] & 15) == [x['name'] for x in J['mats']].index('sweater')) & (a['p'][:, 1] * K > 2.0) & (st > 4.42) & (st < 5.3); a['st'] = a['st'].copy(); a['st'][q] = np.round((4.40 + np.minimum(st[q] - 4.42, .8) * .08) / 8 * 32767); print(n, 'stripe', int(q.sum()))
    if n in ('bang', 'nugu') and not J.get('chest'):   # over the chest pockets some corners looked at the floor, and lay there as black smears
        P = a['p'] * K; ty = [i for i, x in enumerate(J['mats']) if x['name'] in ('cord', 'denim')]; s = np.flatnonzero((g != N.index('trim')) & np.isin(a['m'] & 15, ty) & (P[:, 2] > .2) & (np.abs(P[:, 0]) > .20) & (np.abs(P[:, 0]) < .60) & (P[:, 1] > 1.72) & (P[:, 1] < 2.06)); u_, iu, inv = np.unique(a['p'][s], axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); q = P[s][iu]; no = a['n'][s][iu] / 127.; T = cKDTree(q); ne = []; sm = []
        for i, h in enumerate(T.query_ball_point(q, .17)):
            h = np.array(h); w = np.exp(-(np.linalg.norm(q[h] - q[i], axis=1) / .085) ** 2); c = np.average(q[h], axis=0, weights=w); pf = (q[h] - c) * np.sqrt(w)[:, None]; nn = np.linalg.svd(pf, full_matrices=False)[2][2] if len(h) > 5 else (no[h] * w[:, None]).sum(0); nn = nn * np.sign(nn[2]); ne.append(nn); sm.append(c)
        ne = np.array(ne); ne[:, 1] = np.clip(ne[:, 1], -.10, .45); ne /= np.linalg.norm(ne, axis=1, keepdims=True); a['n'] = a['n'].copy(); a['n'][s] = np.round((ne * .85 + no * .15) / np.linalg.norm(ne * .85 + no * .15, axis=1, keepdims=True) * 127)[inv]; J['chest'] = 1; print(n, 'chest', len(q))
    if n in ('bang', 'nugu', 'dani', 'chuk', 'oks', 'nubi', 'band', 'yeong'):   # the cloth goes on under a pocket, and there it is dark: the dark must end at the pocket and not run out from under it, so these corners ask for the light above it
        t = np.frombuffer(un(J['i']), ity).reshape(-1, 3).astype(int); P = a['p'] * K; nm = a['n'] / 127.; nm /= np.maximum(np.linalg.norm(nm, axis=1, keepdims=True), 1e-6); bod = a['b'][np.arange(len(a)), a['w'].argmax(1)] < 2; body = np.flatnonzero((g != N.index('trim')) & bod & (P[:, 1] > .9) & (P[:, 1] < 2.0) & (np.abs(P[:, 0]) < .66)); ct = np.array([J['mats'][q]['name'] in ('cord', 'denim', 'melton', 'cardi', 'floral', 'scrap') for q in m]); tt = t[(g[t] == N.index('trim')).all(1) & ct[t].all(1)]
        if len(tt):
            T = BVHTree.FromPolygons([tuple(v) for v in P], tt.tolist()); a['fur'] = np.where((a['fur'] < 0) & (g != N.index('trim')) & bod & (P[:, 1] < 2.0), 0, a['fur']); up = np.zeros(len(a))
            for v in body:
                h = T.ray_cast(Vector(P[v] - nm[v] * .012), Vector(nm[v]), .085)
                if h[0] is not None: up[v] = h[3] - .012 + .022
            hid = up > 0; e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.r_[e, e[:, ::-1]]; e = e[hid[e[:, 0]] & ~hid[e[:, 1]]]; so = np.bincount(e[:, 0], a['ao'][e[:, 1]].astype(float), len(a)); co = np.bincount(e[:, 0], minlength=len(a)); q = np.flatnonzero(hid & (co > 0)); a['ao'] = a['ao'].copy(); a['ao'][q] = np.maximum(a['ao'][q], so[q] / co[q]); a['c'] = a['c'].copy(); a['c'][q, 1] = np.maximum(a['c'][q, 1], 235); a['fur'] = a['fur'].copy(); a['fur'][q] = -np.round(up[q] / K); print(n, 'under pockets', int(hid.sum()), 'at the edge', len(q))
    J['v'] = tight(a.tobytes(), 'v', 32); J['verts'] = len(a); J.pop('coat', 0); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
