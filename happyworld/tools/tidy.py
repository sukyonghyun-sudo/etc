"""python tools/tidy.py game/3d : what was left lying about the necks. Lucy's pinafore had two rows of stitches along one edge, one tangled in the other: the broken one goes. A curl of hers lay across her throat.
The neck of Betty's blouse caught the light in dashes. After rows.py, before coats.py; may be run again."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; WHO = sys.argv[2:] or ['yeong', 'oks']; sys.argv = ['x', 'x', 'none']
from drape import F, un, names
from pack import tight
from scipy.spatial import cKDTree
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
    J['v'] = tight(a.tobytes(), 'v', 32); J['verts'] = len(a); J.pop('coat', 0); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
