"""python tools/yoke.py <names..|all> [folder] : the long seams of the clothes, sewn with a ruler.
How near a corner of the cloth is to a seam is written on the corner itself, and the picture draws two rows of stitches from that. Across the back and the chest, over the shoulders and down the sides, the corners stood wherever the cloth had once been folded and cut,
so that the rows went up and down like the teeth of a saw, and ran into a knot where they met the armhole.
Here each of these seams is an even curve laid through where it was. The cloth is cut fine along it, and exactly on it; every corner near it learns its true distance, and how far along the thread it lies. Where two seams meet, the one that was sewn last goes over the other.
Once for each puppet, after pockets.py and before stud.py."""
import json, os, sys, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); _a = sys.argv; sys.argv = ['x', 'x', 'none']
from stud import Puppet, unit, tree, V
from armhole import finer, level, rows
sys.argv = _a
WIDE, Q, EDGE, LAP = .080, 32767 / 4, .068, .020   # as far as a seam reaches; the strip that belongs to an edge of the cloth; how much of the seam that goes under the other is hidden
AX = {'across': (0, 1, 2), 'down': (1, 0, 2), 'over': (0, 2, 1), 'side': (1, 2, 0)}   # along which way the seam runs, which way it may wander, and from which way one looks at it. over: over the shoulder; side: down the side of the body
def both(way, span, at): return [dict(way=way, face=k if way == 'side' else 1, span=span if way == 'side' or k > 0 else (-span[1], -span[0]), at=at) for k in (-1, 1)]
# face: from which side of that way. span: from where to where it is sewn anew. at: about where it lies, and how far from there it is looked for
WHO = {'bang': dict(cord=[dict(way='across', face=-1, span=(-.66, .66), at=(1.991, .07)), dict(way='across', face=1, span=(-.66, -.14), at=(1.868, .05)), dict(way='across', face=1, span=(.14, .66), at=(1.868, .05)), dict(way='down', face=-1, span=(.42, 1.99), at=(-.27, .07)), dict(way='down', face=-1, span=(.42, 1.99), at=(.27, .07)), *both('over', (.345, .66), (.031, .02)), *both('side', (.42, 1.52), (.03, .05))]),
       'nugu': dict(denim=[dict(way='across', face=-1, span=(-.66, .66), at=(1.970, .07)), *both('over', (.345, .66), (.145, .03)), *both('side', (.42, 1.52), (.035, .04))]),
       'dani': dict(melton=[dict(way='down', face=-1, span=(.42, 2.50), at=(0., .03)), *both('over', (.375, .66), (.029, .02)), *both('side', (.42, 1.52), (.032, .03))]),
       'oks': dict(cardi=[*both('over', (.365, .70), (.026, .03)), *both('side', (.40, 1.30), (.025, .05))]),
       'yeong': dict(blouse=[*both('over', (.24, .66), (.030, .02))], floral=[*both('over', (.32, .46), (.030, .02)), *both('side', (.66, 1.75), (.030, .03))])}
def shell(s, m):   # the one big piece the jacket is made of
    P, t = s.D['p'], s.T[(s.D['m'][s.T] == m).all(1)]; i = np.flatnonzero((s.D['m'][s.T] == m).all(1)); w = np.unique(np.round(P * Q).astype(int), axis=0, return_inverse=True)[1].ravel(); e = w[np.r_[t[:, :2], t[:, 1:]]]; c = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (w.max() + 1,) * 2), False)[1][w[t[:, 0]]]; trunk = np.isin(s.D['b'][np.arange(len(P)), s.D['w'].argmax(1)], (0, 1))[t[:, 0]]; return i[c == np.bincount(c, trunk).argmax()], w   # not a sleeve, which may have more corners
def work(f):
    s = Puppet(f); J = s.J; name = os.path.basename(f)[:-5]
    if J.get('yoke'): print(name, 'done before'); return
    for cloth, lines in WHO[name].items(): sew(s, name, cloth, lines)
    had = 'stud' in J; s.save(); J['yoke'] = 1
    if not had: J.pop('stud', 0)
    json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
def sew(s, name, cloth, lines):
    D = s.D; P = D['p']; own, w = shell(s, s.names.index(cloth)); t = s.T[own]; v = np.unique(t); rz = D['r'][:, 2] / Q; B3 = tree(P, t); hot = v[np.abs(rz[v]) > .0735]; L = []; say = []
    for q in lines:
        a, o, h_ = AX[q['way']]; mid, tol = q['at']; near = hot[(np.sign(P[hot, h_]) == q['face']) & (np.abs(P[hot, h_]) > .1) & (np.abs(P[hot, o] - mid) < tol) & (P[hot, a] > q['span'][0]) & (P[hot, a] < q['span'][1])]; both = np.isin(w[near], np.intersect1d(w[near[rz[near] > 0]], w[near[rz[near] < 0]])); near = near[both] if both.sum() > 7 else near; x, y = P[near, a], P[near, o]
        if q['way'] == 'across' and q['span'][0] < 0 < q['span'][1]: base = lambda x: np.stack([np.ones_like(x), x, x ** 2, x ** 4], 1)
        elif q['way'] in ('across', 'over'): base = lambda x: np.stack([np.ones_like(x), x, x ** 2], 1)
        else: base = lambda x: np.stack([np.ones_like(x), x], 1)
        if len(near) < 4: say.append(f"{q['way']} only {len(near)} spots"); continue
        if len(near) < 9 or np.ptp(x) < .12: base = lambda x: np.ones((len(x), 1))   # too few to tell which way it turns: straight
        k = np.ones(len(x), bool)
        for _ in range(6): c = np.linalg.lstsq(base(x[k]), y[k], rcond=None)[0]; r = np.abs(base(x) @ c - y); k = r < max(2.2 * np.median(r[k]), .006)
        g = np.linspace(*q['span'], 400); C = np.zeros((400, 3)); C[:, a], C[:, o] = g, base(g) @ c; ok = np.zeros(400, bool)
        for i in range(400):
            e = C[i].copy(); e[h_] = 3. * q['face']; d = np.zeros(3); d[h_] = -q['face']; h = B3.ray_cast(V(e), V(d))
            if h[0] is not None and h[0][h_] * q['face'] > .05: C[i, h_] = h[0][h_]; ok[i] = True
        C = C[ok]; r_ = np.split(np.arange(len(C)), np.flatnonzero(np.abs(np.diff(C[:, h_])) > .08) + 1); C = C[max(r_, key=len)]; z = C[:, h_].copy(); C[:, h_] = np.convolve(np.pad(z, 1, 'edge'), [.25, .5, .25], 'valid'); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; slant = 1 / np.sqrt(1 + np.gradient(C[:, o], C[:, a]) ** 2)
        def far(p, C=C, l=l, slant=slant, a=a, o=o, h_=h_):   # measured along the cloth, straight up or straight across from the seam: over a fold the way is longer
            x = p[:, a]; u = p[:, o] - np.interp(x, C[:, a], C[:, o]); h = p[:, h_] - np.interp(x, C[:, a], C[:, h_]); off = np.maximum(np.maximum(C[0, a] - x, x - C[-1, a]), 0); return np.where(u < 0, -1, 1) * np.sqrt(u ** 2 + h ** 2 * np.clip(np.abs(u) / .02, 0, 1) + off ** 2) * np.interp(x, C[:, a], slant), np.interp(x, C[:, a], l)
        dd = np.abs(far(P[v])[0]); r_ = np.sign(far(P[v])[0]); lap = 1 if q['way'] == 'across' else (1 if np.sum(rz[v][(dd < .06) & (r_ > 0)] < 0) >= np.sum(rz[v][(dd < .06) & (r_ > 0)] > 0) else -1)
        L.append(dict(K=cKDTree(C), far=far, lap=lap, face=q['face'], way=q['way'], h=h_)); say.append(f"{q['way']} {len(near)} spots, {np.std(y - base(x) @ c):.3f} off, {l[-1]:.2f} long")
    reach = np.min([q['K'].query(P[v])[0] for q in L], 0); E_, _ = rows(t, w); rim = np.unique(np.concatenate([P[E_[:, 0]] * (1 - u) + P[E_[:, 1]] * u for u in np.linspace(0, 1, 5)]).round(5), axis=0); els = hot[np.min([q['K'].query(P[hot])[0] for q in L], 0) > .05]; O = cKDTree(np.r_[rim, P[els]])
    def dist(p): return [(lambda d, l: (np.where(np.sign(p[:, q['h']]) == q['face'], d, 9.), l))(*q['far'](p)) for q in L]
    tri = np.min([q['K'].query(P[t].reshape(-1, 3))[0].reshape(-1, 3).min(1) for q in L], 0) < .30; z = t[tri]; X = P[z]; B, S = np.repeat(np.eye(3)[None], len(z), 0), np.arange(len(z)); at = lambda: np.einsum('nij,njk->nik', B, X[S])
    for q in L: B, S = finer(B, S, X, q['K'], .090, .055)
    def cut(g, only):   # g: a function of the place that is nought where the scissors go; only: and where they do
        nonlocal B, S; p = at(); h = g(p.reshape(-1, 3)).reshape(-1, 3); c = (h > 1e-4).any(1) & (h < -1e-4).any(1) & only(p.mean(1)); r, u = B[~c], S[~c]; B1, S1, _ = level(B[c], S[c], h[c]); B, S = np.concatenate([r, B1]), np.r_[u, S1]
    for j, q in enumerate(L): cut(lambda p, j=j: dist(p)[j][0], lambda m, q=q: q['K'].query(m)[0] < .13)
    cut(lambda p: O.query(p)[0] - EDGE, lambda m: np.min([q['K'].query(m)[0] for q in L], 0) < .10)
    A = [i for i, q in enumerate(L) if q['way'] == 'across']; U = [i for i, q in enumerate(L) if q['way'] != 'across']
    for i in A:
        for j in U:
            if L[j]['way'] == 'down' and L[i]['face'] == L[j]['face']: cut(lambda p: dist(p)[i][0] + LAP, lambda m: np.abs(dist(m)[j][0]) < .10); [cut(lambda p, e=e: dist(p)[j][0] - e * WIDE, lambda m: np.abs(dist(m)[i][0] + .05) < .06) for e in (-1, 1)]
    p = at(); m = p.mean(1); dm = dist(m); dc = dist(p.reshape(-1, 3)); owner = np.full(len(m), -1); free = O.query(m)[0] >= EDGE
    for j in U: owner[(np.abs(dm[j][0]) < WIDE)] = j
    for i in A:
        under = (dm[i][0] < 0) & (dm[i][0] > -WIDE); owner[under & ((owner < 0) | (dm[i][0] > -LAP))] = i; owner[(dm[i][0] >= 0) & (dm[i][0] < WIDE)] = i
    src = z[S]; flat = B.reshape(-1, 3); own_ = np.repeat(src, 3, 0).reshape(-1, 3); w_ = np.zeros((len(P), 32)); [np.add.at(w_, (np.arange(len(P)), D['b'][:, k]), D['w'][:, k]) for k in range(4)]
    N = {k: np.einsum('nj,nj...->n...', flat, a[own_].astype(float)) for k, a in D.items() if k not in ('b', 'w')}; N['n'] = unit(N['n']); W = np.einsum('nj,njk->nk', flat, w_[own_]); o = np.argsort(-W, 1)[:, :4]; ww = np.take_along_axis(W, o, 1); ww /= ww.sum(1, keepdims=True); N['b'], N['w'] = np.where(ww > 1e-4, o, 0), ww
    for k in ('m', 'coat', *s.lay): N[k] = D[k][own_[np.arange(len(flat)), flat.argmax(1)]]
    ow = np.repeat(np.where(free, owner, -2), 3); near = np.min([np.abs(d[0]) for d in dc], 0); old = N['r'][:, 2].copy(); clear = (ow == -1) & (near < .150); N['r'][clear, 2] = 0
    for j, q in enumerate(L): k = ow == j; top = np.repeat(np.sign(dm[j][0]) * q['lap'] > 0, 3)[k]; N['r'][k, 2] = np.where(top, -1, 1) * np.clip(WIDE - np.abs(dc[j][0][k]), 0, WIDE) * Q; N['st'][k] = (dc[j][1][k] + .05) / 8 * 32767
    key = np.c_[np.round(N['p'] * Q), np.round(N['r'] / 4), np.round(N['st'] / 4), np.round(N['n'] * 20), N['m']].astype(int); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); n0 = s.add({k: v_[first] for k, v_ in N.items()}); new = (inv.ravel() + n0).reshape(-1, 3); new = new[(new[:, 0] != new[:, 1]) & (new[:, 1] != new[:, 2]) & (new[:, 0] != new[:, 2])]
    keep = np.ones(len(s.T), bool); keep[own[tri]] = False; s.T = np.r_[s.T[keep], new]; gone = np.ones(len(s.D['p']), bool); gone[s.T] = False; s.drop(gone)
    print(name, cloth, '; '.join(say), '; triangles', int(tri.sum()), '->', len(new), '; corners', len(s.D['p']))
if __name__ == '__main__':
    a = sys.argv[1:]; d = a.pop() if a and os.path.isdir(a[-1]) else os.path.join(HERE, '../game/3d')
    for n in (WHO if a == ['all'] else a): work(f'{d}/{n}.json')
