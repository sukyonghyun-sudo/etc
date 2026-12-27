"""python tools/shade.py game/3d [name] : the shade in the folds of a sleeve was measured with the arm hanging down. Held up to the light the same fold is not a black hole any more, so the deepest shade on the outside of the sleeves is lifted; the folds keep their order. Once only."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv, who = ['x', 'x', 'none'], sys.argv[2:]
from drape import F, un
from pack import tight
K = 4 / 32767; LOW, KNEE = 72, 125
for w in who or 'bang band nubi chuk yeong nugu oks dani'.split():
    f = f'{D}/{w}.json'; J = json.load(open(f)); assert not J.get('shade'); a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); P = a['p'] * K; N = a['n'] / 127.; mi = a['m'] & 15; M = [q['name'] for q in J['mats']]; cloth = ~np.isin(mi, [i for i, n in enumerate(M) if n in ('fleece', 'brass', 'mouth', 'thread')]); n = 0
    for k, B in (('l', (4, 5, 13, 14)), ('r', (7, 8, 15, 16))):
        sh, el, wr = map(np.array, J['arm'][k]); arm = (a['w'] * np.isin(a['b'], B)).sum(1) > 150; s = np.where(arm & cloth)[0]; out = np.full(len(s), -9.); best = np.full(len(s), 9.)
        for A, C in ((sh, el), (el, wr + (wr - el) * .25)):
            d = C - A; t = np.clip((P[s] - A) @ d / (d @ d), 0, 1); r = P[s] - A - t[:, None] * d; l = np.linalg.norm(r, axis=1); o = (r * N[s]).sum(1) / np.maximum(l, 1e-6); q = l < best; best[q] = l[q]; out[q] = o[q]
        q = s[out > 0]; v = a['ao'][q].astype(float); k_ = np.clip(out[out > 0] / .25, 0, 1); to = np.where(v < KNEE, LOW + v * (KNEE - LOW) / KNEE, v); a['ao'][q] = np.round(v + (to - v) * k_); n += (v < KNEE).sum()
    J['v'] = tight(a.tobytes(), 'v', 32); J['shade'] = 1; json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(w, n)
