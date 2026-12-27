"""python tools/shut.py game/3d [who ...] : the foam goes in from behind, and then the back of the head is shut by hand: a seam down the middle, drawn in a little, with small stitches over it. Only for those whose
hair does not cover it. Last of all (after lint.py and turn.py); once only."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D, *WHO = sys.argv[1:]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
from mathutils.bvhtree import BVHTree
from mathutils import Vector
K = 4 / 32767; unit = lambda v: v / max(np.linalg.norm(v), 1e-9); THREAD = dict(bang=(120, 52, 26), nugu=(34, 108, 86), button=(112, 86, 60))
for n in WHO or list(THREAD):
    f = f'{D}/{n}.json'; J = json.load(open(f)); assert not J.get('shut'), n; a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); n0 = len(a); assert n0 < 65536; w = '<u2'; LS = {L: np.frombuffer(un(J[L]), w).reshape(-1, 3).astype(int) for L in ('i', 'i1', 'i2') if L in J}; CUT = {L: J[q] // 3 for L, q in (('i', 'fur'), ('i1', 'fur1'), ('i2', 'fur2')) if L in LS and q in J}; LS = {L: LS[L] for L in CUT}; FU = {L: LS[L][:CUT[L]] for L in LS}; RE = {L: LS[L][CUT[L]:] for L in LS}; rg = np.random.default_rng(8)
    P = a['p'] * K; ok = ((a['m'] & 15) == 0) & (a['b'][np.arange(n0), a['w'].argmax(1)] == 2); big = FU['i'][ok[FU['i']].all(1)]
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    _, iv = np.unique(np.c_[a['p']], axis=0, return_inverse=True); iv = iv.ravel(); ee = iv[big]; N_ = iv.max() + 1; _, lab = connected_components(coo_matrix((np.ones(len(ee) * 2), (np.r_[ee[:, 0], ee[:, 1]], np.r_[ee[:, 1], ee[:, 2]])), (N_, N_)), False); lab = lab[iv]; skull = ok & (lab == np.bincount(lab[ok]).argmax())
    val = lambda p: p[:, 0] + .010 * np.sin(p[:, 1] * 9 + 1) + .004 * np.sin(p[:, 1] * 31); at = lambda i: i
    zone = lambda p: p[:, 2] < -.22
    for level in (-.024, .024, 0.):
        P = a['p'] * K; N = a['n'] / 127.; v = val(P) - level; v[abs(v) < 2e-4] = 2e-4; new, seen, nv = [], {}, len(a); hot = skull & zone(P)
        for L in FU:
            t = FU[L]; s = hot[t].all(1) & (v[t] > 0).any(1) & (v[t] < 0).any(1); o_ = []
            for tr in t[s]:
                up = v[tr] > 0; r = int(np.flatnonzero(up if up.sum() == 1 else ~up)[0]); A, B, C_ = tr[r], tr[(r + 1) % 3], tr[(r + 2) % 3]; two = []
                for i, j in ((A, B), (A, C_)):
                    q = (min(i, j), max(i, j))
                    if q not in seen:
                        g = v[q[0]] / (v[q[0]] - v[q[1]]); z = a[q[0]].copy()
                        for c in ('p', 'st', 'r', 'fur', 'c', 'ao'): z[c] = np.round(a[q[0]][c] * (1 - g) + a[q[1]][c].astype(float) * g)
                        z['n'] = np.round(unit(N[q[0]] * (1 - g) + N[q[1]] * g) * 127); b_ = a[q[0 if g < .5 else 1]]; z['b'], z['w'] = b_['b'], b_['w']; seen[q] = nv; new.append(z); nv += 1
                    two.append(seen[q])
                x, y = two; o_ += [[A, x, y], [x, B, C_], [x, C_, y]]
            FU[L] = np.r_[t[~s], np.array(o_, int).reshape(-1, 3)]
        a = np.r_[a, np.array(new, a.dtype)]; skull = np.r_[skull, np.ones(len(new), bool)]; ring = np.array(sorted(seen.values()))
    P = a['p'] * K; N = a['n'] / 127.; T = BVHTree.FromPolygons([tuple(x) for x in P], FU['i'][skull[FU['i']].all(1)].tolist()); fade = np.clip((-.22 - P[ring, 2]) / .15, 0, 1); a['p'][ring] = np.round((P[ring] - N[ring] * (.011 * fade)[:, None]) / K); a['ao'][ring] = np.round(a['ao'][ring] * (1 - .34 * fade))
    kn = J['knots']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, kn, 4); hc = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4); hb = np.frombuffer(un(J['hb']), 'u1').reshape(len(hs), -1); dark = int(np.median(hs[..., 3])); X, C, H = [], [], []
    o = np.argsort(np.arctan2(P[ring, 1], -P[ring, 2])); L = P[ring][o]; Q = N[ring][o]; per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; num = int(per[-1] / .074)
    for i in range(num):
        u = (i + .5 + rg.uniform(-.2, .2)) / num * per[-1]; j = min(np.searchsorted(per, u, 'right') - 1, len(L) - 2); g = (u - per[j]) / max(per[j + 1] - per[j], 1e-6); p0 = L[j] * (1 - g) + L[j + 1] * g; hn = unit(Q[j] + Q[j + 1]); d = unit(np.array((1., 0, 0)) - hn * hn[0]); ta = np.cross(hn, d); lt = .010 + rg.uniform(-.006, .006)
        A_ = np.array(T.find_nearest(Vector(p0 + d * rg.uniform(.020, .030) + ta * lt))[0]) - hn * .003; B_ = np.array(T.find_nearest(Vector(p0 - d * rg.uniform(.020, .030) - ta * lt))[0]) - hn * .003; mid = p0 + hn * .026; s = np.linspace(0, 1, kn)[:, None]; cv = (1 - s) ** 2 * A_ + 2 * s * (1 - s) * (2 * mid - (A_ + B_) / 2) + s ** 2 * B_
        X.append(np.c_[np.round(cv / K), np.full(kn, dark)]); C.append([*np.clip(np.array(THREAD[n]) * rg.uniform(.92, 1.08), 0, 255), 24]); h = np.zeros(hb.shape[1]); h[0] = 2; h[1] = 64; H.append(h)
    hs = np.r_[hs, np.array(X).astype('<i2')]; hc = np.r_[hc, np.round(C).astype('u1')]; hb = np.r_[hb, np.array(H).astype('u1')]; J['strands'] = len(hs); J['lint'] = J.get('lint', 0) + len(X); J['hs'] = tight(hs.astype('<i2').tobytes(), 'hs', kn); J['hc'] = tight(hc.tobytes(), 'v', 4); J['hb'] = tight(hb.tobytes(), 'v', hb.shape[1])
    if J.get('coat'): J['coat'] = J['coat'] + [len(a) - n0, 0]
    assert len(a) < 65536
    for L, q in (('i', 'fur'), ('i1', 'fur1'), ('i2', 'fur2')):
        if L in FU: J[q] = len(FU[L]) * 3; J[L] = tight(np.r_[FU[L], RE[L]].astype(w).tobytes(), 'i', 2)
    J['tris'] = len(FU['i']) + len(RE['i']); J['verts'] = len(a); J['v'] = tight(a.tobytes(), 'v', 32); J['shut'] = 1; json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, 'verts', n0, len(a), 'seam', per[-1].round(2), 'stitches', num, 'fibres', J['lint'], 'of', len(hs), flush=True)
