"""The top of the neck goes up into the head.

The neck was a tube cut off just under the chin.  With the mouth shut, or the head tipped back, the chin rises past
the cut and the raw rim stood in front of the face like torn card.  The tube now runs on up and closes in as it goes,
so what shows is only where cloth meets cloth.  Pearls are moulded plastic, not glass: they are a little less polished,
and the room no longer cuts them into a light half and a dark half.

  python tools/nape.py game/3d            all of them      (after rims.py, before hulls.mjs)
"""
import json, sys
from pathlib import Path
import numpy as np
D = Path(sys.argv[1]); who = sys.argv[2:] or 'bang band nubi chuk yeong nugu oks dani'.split(); sys.argv = ['x', 'x', 'none']
from carve import z_, un, pieces
F = np.dtype([('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)])
RISE, SHUT = .17, .30
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
for n in who:
    J = json.load(open(D / f'{n}.json'))
    if J.get('naped'): print(n, 'already done'); continue
    a = np.frombuffer(un(J['v']), F).copy(); ix = np.frombuffer(un(J['i']), '<u2' if len(a) < 65536 else '<u4').reshape(-1, 3); L = pieces(a, ix); P = a['p'] / 32767 * 4
    fl = (a['m'] == 0) & np.isin(a['b'][:, 0], (2, 3)); face = L == np.bincount(L[fl]).argmax(); k = (a['m'] == 0) & (a['b'] == 12).any(1) & ~face; v = L == np.bincount(L[k]).argmax()
    q = np.nonzero(v)[0]; X = P[q]; top = X[:, 1].max(); t = ss(top - .30, top, X[:, 1]); hi = X[:, 1] > top - .30; ax = X[hi].mean(0)
    X[:, 1] += RISE * t; X[:, [0, 2]] += (ax[[0, 2]] - X[:, [0, 2]]) * (SHUT * t ** 2)[:, None]; a['p'][q] = np.round(X / 4 * 32767)
    f = a['fur'][q].astype(float); live = (X[:, 1] > top - .30) & (t < .97); a['fur'][q] = np.where(live, np.maximum(f, 32767 * .97), f).astype('<i2')
    a['ao'][q] = np.round(a['ao'][q] * (1 - .72 * ss(top - .44, top - .12, P[q][:, 1])))      # and it lies in the shade of the chin
    J['v'] = z_(a.tobytes()); J['naped'] = 1
    for m in J['mats']:
        if m['name'] == 'pearl': m['rough'], m['coat'], m['spec'] = .62, 0, .3
    json.dump(J, open(D / f'{n}.json', 'w'), separators=(',', ':')); print(n, len(q), 'top', round(float(top), 3), 'to', round(float(X[:, 1].max()), 3))
