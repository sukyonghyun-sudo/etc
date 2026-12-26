"""The last hand on a head: whatever is sewn to it sits in the fleece instead of cutting through it.
  - ears and noses: the pile lies down where they meet the face, both sides are in shade there, and the ear is gathered a little towards its stitches
  - lips: the cloth turns over the edge of the mouth board, so the edge is in its own shade; and the pattern in the cloth is laid out for a mouth that is nearly shut (it was laid out for one wide open, and a shut mouth
    pushed it together into scratches at the corners)
  - necks: a sleeve that goes up into the head and never shows its end
    and it is dim but never black
  - the shadow of a beard on Dani's chin is even, as if it had been brushed on
`nook` in the json: where the corners of the mouth are; engine.js draws the seam that runs from there to under the ear.
usage: python tools/fell.py game/3d [who ...]      once, after supple.py and before hulls.mjs"""
import sys, json, base64, zlib, numpy as np
from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from pack import un
D = sys.argv[1]; WHO = sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'oks', 'dani']
F = np.dtype([('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)])
z_ = lambda x: base64.b64encode((lambda c: c.compress(x) + c.flush())(zlib.compressobj(9, zlib.DEFLATED, -15))).decode()
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def pieces(P, ix): _, w = np.unique(P, axis=0, return_inverse=True); w = w.ravel(); e = w[ix]; n = w.max() + 1; return connected_components(coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 2]])), (n, n)), False)[1][w], w
for n in WHO:
    f = f'{D}/{n}.json'; J = json.load(open(f)); assert not J.get('fell'), 'done already'; J['fell'] = 1; a = np.frombuffer(un(J['v']), F).copy(); ix = np.frombuffer(un(J['i']), '<u2' if J['verts'] < 65536 else '<u4').reshape(-1, 3).astype(int)
    P = a['p'] / 32767. * 4; N = a['n'] / 127.; mt = np.array([m['name'] for m in J['mats']])[a['m']]; L, at = pieces(a['p'], ix); hb = (a['b'][:, 0] == 2) & (mt == 'fleece'); h = L == np.bincount(L[hb]).argmax(); st = a['st'] / 32767. * 8; W = ((a['b'] == 3) * a['w']).sum(1) / 255.; ao = a['ao'].astype(float); fur = a['fur'] / 32767.; say = ''
    face = np.flatnonzero(h & (st < .02)); T = cKDTree(P[face])
    for l in np.unique(L[hb & ~h]):
        q = np.flatnonzero(L == l); X = P[q]; ear = X[:, 2].max() < .1 and abs(X[:, 0]).max() > .85 and len(q) > 300 and X[:, 1].min() < 0; nose = abs(X[:, 0].mean()) < .05 and X[:, 2].max() > .85 and len(q) > 400
        if not (ear or nose): continue
        _, k = T.query(X, 5); d = ((X[:, None] - P[face[k]]) * N[face[k]]).sum(2).mean(1); on = ss(.055, .004, d); fur[q] *= 1 - .96 * on; ao[q] *= 1 - (.42 if ear else .34) * ss(.075, .0, d)
        out = d > -.012; e, _ = cKDTree(X[out]).query(P[face]); near = d[out].min() if out.any() else 0; g = e < .11; b = face[g]; e = np.maximum(e[g] - .010, 0); fur[b] *= 1 - .88 * ss(.045, .0, e); ao[b] *= 1 - (.40 if ear else .30) * np.exp(-(e / .034) ** 2)
        if ear:      # drawn in just above the stitches, so that it swells out from them
            c = X.mean(0); r = X - c; nn = N[face[k]].mean(1); nn /= np.linalg.norm(nn, axis=1, keepdims=True); r -= nn * (r * nn).sum(1, keepdims=True); P[q] -= r * (.13 * np.exp(-((d - .016) / .026) ** 2))[:, None]
        nn = N[face[k]].mean(1); nn /= np.linalg.norm(nn, axis=1, keepdims=True); P[q] -= nn * (.024 * ss(.016, -.006, d) * ss(-.12, -.05, d))[:, None]      # and what would lie along the face goes under it at once: two cloths in one place show as crumbs
        say += f" {'ear' if ear else 'nose'} {int((on > .3).sum())}/{int((e < .03).sum())}"
    for l in np.unique(L[hb & ~h]):      # the cap that the hair is sewn to: its rim goes down into the fleece instead of lying on it
        q = np.flatnonzero(L == l)
        if len(q) != 602: continue
        X = P[q]; _, k = T.query(X, 5); d = ((X[:, None] - P[face[k]]) * N[face[k]]).sum(2).mean(1); low = d < -.012; nn = N[face[k]].mean(1); nn /= np.linalg.norm(nn, axis=1, keepdims=True)
        e, _ = cKDTree(X[low]).query(X); go = (~low) * ss(.10, .02, e); P[q] -= nn * (.040 * go)[:, None]; fur[q] *= 1 - .9 * ss(.12, .04, e) * ~low; say += f' cap {int((go > .3).sum())}'
    lip = h & (st > .02) & (st < .5); up, lo = lip & (W < .5), lip & (W >= .5); out = h & (st < .30)
    for s, r in ((up, out & (W < .5)), (lo, out & (W >= .5))):
        if s.any(): e, _ = cKDTree(P[s]).query(P[r]); ao[r] *= 1 - .42 * np.exp(-(e / .024) ** 2)
    co = [P[lip & (np.sign(P[:, 0]) == s)] for s in (-1, 1)]; co = [c[np.argsort(-abs(c[:, 0]))[:8]].mean(0) for c in co]; J['nook'] = [round(float(v), 4) for v in (np.mean([abs(c[0]) for c in co]), np.mean([c[1] for c in co]), np.mean([c[2] for c in co]))]
    y0, z0 = J['jaw']['piv'][1:]; g = J['jaw']['ang'] * .72; c, s = np.cos(g), np.sin(g); y, z = P[:, 1] - y0, P[:, 2] - z0; k = h & (st < .30); R = a['r'] / 32767. * 4; R[k, 1] += ((y * c + z * s - y) * W)[k]; R[k, 2] += ((z * c - y * s - z) * W)[k]; a['r'] = np.round(R / 4 * 32767)
    if n in ('oks', 'bang'):
        q = (a['b'][:, 0] == 1) & (mt == 'fleece'); X = P[q]
        if n == 'oks': top = X[:, 1].max(); X[:, 1] = np.where(X[:, 1] > 2.42, 2.42 + (X[:, 1] - 2.42) * (2.72 - 2.42) / (top - 2.42), X[:, 1])
        else: k = .84 + .22 * ss(2.40, 2.50, X[:, 1]); u = ss(2.50, X[:, 1].max(), X[:, 1]); k *= 1 - .34 * u; X[:, 1] += .16 * u; X[:, 0] *= k; X[:, 2] = .03 + (X[:, 2] - .03) * k      # slim where the vest lies round it, and wide enough to fill the collar above
        P[q] = X; say += f' neck {q.sum()} up to {X[:, 1].max():.2f}'
    q = (a['b'][:, 0] == 1) & (mt == 'fleece'); ao[q] += (255 * .20 - ao[q] * .20) * ss(2.36, 2.46, P[q, 1])      # a neck is never black: the chin and the collar throw a little of their colour back on it
    if n == 'dani':      # smoothed over the cloth, and half as deep
        t = at[ix[h[ix].all(1)]]; e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); M = at.max() + 1; G = ((coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (M, M)) + coo_matrix((np.ones(len(e)), (e[:, 1], e[:, 0])), (M, M))) > 0).astype(float).tocsr(); dg = np.maximum(np.asarray(G.sum(1)).ravel(), 1)[:, None]
        C = np.zeros((M, 3)); C[at[h]] = (a['c'][h] / 255.) ** 2; base = np.median(((a['c'][h & (P[:, 1] > .1)]) / 255.) ** 2, 0)
        for _ in range(22): C += .8 * ((G @ C) / dg - C)
        k = h & (st < .30); c = C[at[k]]; a['c'][k] = np.round(np.sqrt(np.clip(base + (c - base) * .62, 0, 1)) * 255); say += ' beard'
    a['p'] = np.round(P / 4 * 32767); a['ao'] = np.round(np.clip(ao, 0, 255)); a['fur'] = np.round(np.clip(fur, 0, 1) * 32767) if (a['fur'] >= 0).all() else np.where(h | hb, np.round(np.clip(fur, 0, 1) * 32767), a['fur'])
    J['v'] = z_(a.tobytes()); json.dump(J, open(f, 'w'), separators=(',', ':')); print(n, 'corner', J['nook'], say)
