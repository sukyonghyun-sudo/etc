"""A shirt hangs out from under the coat. Sam's tee was cut off at the waist like the ones that are buttoned over, and between the two sides of his open jacket the trousers looked through as a black hole.
usage: python tools/hem.py game/3d [nugu yeong]      after tuck.py; twice does nothing more. Then hulls, pack.py, weigh.py
And the cord round Lucy's pinafore was thick, golden and had no weave, a pipe of plastic: it is a narrow strip of washed cotton now, cut on the bias and rolled, never quite as thick twice."""
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scipy.spatial import cKDTree
from pack import un, tight
V = np.dtype([('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]); HANG = {'nugu': ('tee', 'trousers', 'denim', .52)}; ease = lambda x, lo, hi: (lambda t: t * t * (3 - 2 * t))(np.clip((x - lo) / (hi - lo), 0, 1))
def loop(E):
    nx = dict(zip(E[:, 0], E[:, 1])); out = []
    while nx:
        a = next(iter(nx)); L = [a]
        while L[-1] in nx: L.append(nx.pop(L[-1]))
        out.append(L[:-1] if L[-1] == a else L)
    return out
def bias(d, n):
    v = np.frombuffer(un(d['v']), V).copy(); k = [m['name'] for m in d['mats']].index('piping'); on = np.flatnonzero(v['m'] == k); d['mats'][k].update(base=[.68, .565, .42], rough=.9, cloth='jersey_melange', scale=2.4, bump=.007, con=1.15, linked=True, sheen=.1)
    q = v['p'][on].reshape(-1, 8, 3) / 32767 * 4; c = q[:, :7].mean(1, keepdims=True); assert np.abs(np.linalg.norm(q - c, axis=2) - .0125).max() < .006, 'not the cord that was expected'; p = q.reshape(-1, 3)
    w = sum(np.sin(p @ np.array(q_) + j_ * 1.7) for j_, q_ in enumerate(((31, 47, 22), (-58, 39, 71), (97, -83, 40), (-140, -122, 95)))) / 4; q = c + (q - c) * (.74 + .20 * w.reshape(-1, 8, 1)); v['p'][on] = np.round(q.reshape(-1, 3) / 4 * 32767); v['c'][on, 1] = np.round(255 * (.86 + .12 * w)); d['v'] = tight(v.tobytes(), 'v', 32); d['bias'] = 1; print(n, 'piping cut on the bias', len(on))
if __name__ == '__main__':
    D, WHO = sys.argv[1], sys.argv[2:] or list(HANG) + ['yeong']
    for n in WHO:
        f = f'{D}/{n}.json'; d = json.load(open(f))
        if n == 'yeong' and not d.get('bias'): bias(d, n); json.dump(d, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); continue
        if d.get('hang') or n not in HANG: print(n, 'as it was'); continue
        mine, legs, coat, end = HANG[n]; name = [m['name'] for m in d['mats']]; v = np.frombuffer(un(d['v']), V).copy(); i = np.frombuffer(un(d['i']), '<u2' if d['verts'] < 65536 else '<u4').reshape(-1, 3).astype(int); p = v['p'] / 32767 * 4; k = name.index(mine)
        w = np.unique(np.round(p, 4), axis=0, return_inverse=True)[1].ravel(); t = i[v['m'][i[:, 0]] == k]; e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); has = set(map(tuple, w[e])); rim = np.array([q for q in e if (w[q[1]], w[q[0]]) not in has]); rim = rim[p[rim].max(1)[:, 1] < 1.3]; one = {}; [one.setdefault(w[q], q) for q in rim.ravel()]; rim = np.array([[one[w[a]], one[w[b]]] for a, b in rim]); L = max(loop(rim), key=len); print(n, len(L), 'along the old edge, y %.2f..%.2f' % (p[L, 1].min(), p[L, 1].max()))
        P = p[L]; an = np.arctan2(P[:, 0], P[:, 2]); T, C = p[v['m'] == name.index(legs)], p[v['m'] == name.index(coat)]; C = C[np.abs(C[:, 0]) < .62]
        def out(S, y, a, far):   # how far from the middle the cloth S lies, at that height and in that direction
            q = S[np.abs(S[:, 1] - y) < .10]; b, r = np.arctan2(q[:, 0], q[:, 2]), np.hypot(q[:, 0], q[:, 2]); o = []
            for x in a: g = np.abs((b - x + np.pi) % (2 * np.pi) - np.pi) < (.30 if far else .16); o.append((r[g].max() if far else r[g].min()) if g.sum() > 2 else np.nan)
            return np.array(o)
        R0 = np.hypot(P[:, 0], P[:, 2]); s = np.linspace(0, 1, 9)[1:]; rows, own = [], []; fold = .010 * np.sin(an * 9 + .6) + .007 * np.sin(an * 17 + 2.)   # it falls in soft folds
        for u in s:
            y = P[:, 1] + (end + .012 * np.sin(an * 3) - P[:, 1]) * u; ym = float(np.median(y)); lo = np.nan_to_num(out(T, ym, an, True)) + .030; hi = out(C, ym, an, False) - .022; free = np.isnan(hi); hi = np.where(free, 9, hi); drop = R0 - .055 * u; r = np.maximum(np.minimum(drop, hi), lo); r = np.convolve(np.r_[r[-3:], r, r[:3]], np.ones(5) / 5, 'same')[3:-3]; r = np.maximum(r, lo) + fold * ease(u, 0, .7) * np.where(np.abs(an) < .55, 1, .25) + (.007 if u > .86 else 0); rows.append(np.c_[np.sin(an) * r, y, np.cos(an) * r]); own.append(u)
        turn = rows[-1].copy(); turn[:, 1] += .05; turn[:, [0, 2]] *= 1 - .016 / np.hypot(turn[:, 0], turn[:, 2])[:, None]; low = rows[-1].copy(); low[:, 1] -= .006; low[:, [0, 2]] *= 1 - .008 / np.hypot(low[:, 0], low[:, 2])[:, None]; rows += [low, turn]; own += [1, 1]
        G = np.stack([P] + rows); m = len(L); N = np.cross(np.roll(G, -1, 1) - np.roll(G, 1, 1), np.gradient(G, axis=0)); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9
        if (N[1:9, :, [0, 2]] * G[1:9][:, :, [0, 2]]).sum() < 0: N = -N
        new = np.zeros((len(rows), m), V)
        for j, (q, u) in enumerate(zip(rows, own)):
            a = new[j]; a[:] = v[L]; a['p'] = np.round(q / 4 * 32767); r = v['r'][L].astype(float); r[:, 1] += (P[:, 1] - q[:, 1]) / 4 * 32767; a['r'] = np.round(r); a['n'] = np.round(N[j + 1] * 127); a['st'] = 0; front = 1 - ease(np.abs(q[:, 0]), .14, .32) * 1.; front *= q[:, 2] > 0
            a['ao'] = np.round((.16 + .44 * front) * (1 - .25 * (j > 8)) * 255 * u + v['ao'][L] * (1 - u)); g = (u * .8 + .2) if u < 1 else 1; b0 = np.where(v['b'][L][:, 0] == 0, v['w'][L][:, 0], v['w'][L][:, 1]) / 255.; z = np.round((b0 + (1 - b0) * ease(u, 0, .7)) * 255).astype(int); a['b'] = [0, 1, 2, 3]; a['w'] = np.c_[z, 255 - z, z * 0, z * 0]
        base = len(v); I = np.vstack([np.array(L)[None], base + np.arange(len(rows) * m).reshape(len(rows), m)]); q = []
        for j in range(len(rows)):
            A, B, A2, B2 = I[j], I[j + 1], np.roll(I[j], -1), np.roll(I[j + 1], -1); q += [np.c_[A, B, A2], np.c_[A2, B, B2]]
        q = np.vstack(q); al = np.r_[v, new.ravel()]; pp = al['p'] / 32767 * 4; fn = np.cross(pp[q[:, 1]] - pp[q[:, 0]], pp[q[:, 2]] - pp[q[:, 0]]); half = len(q) * 8 // 10
        if (fn[:half] * al['n'][q[:half, 0]]).sum() < 0: q = q[:, ::-1]
        cut = np.where(v['m'][i[:, 0]] == k)[0].max() + 1; i = np.vstack([i[:cut], q, i[cut:]]); d['verts'] = len(al); d['tris'] = len(i); d['v'] = tight(al.tobytes(), 'v', 32); wide = len(al) >= 65536; d['i'] = tight(i.astype('<u4' if wide else '<u2').tobytes(), 'i', 4 if wide else 2); d['hang'] = 1; json.dump(d, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
        near = lambda S: cKDTree(S).query(pp[base:base + 8 * m])[0]; print('  now down to %.2f, %d points more; from the legs %.3f, from the coat %.3f' % (pp[base:, 1].min(), len(new.ravel()), near(T).min(), near(C).min()))
