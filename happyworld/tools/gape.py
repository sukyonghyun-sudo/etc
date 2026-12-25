"""How far each of them can drop his jaw, and what is seen then. A hand puppet's mouth is a folded board on a hand: shut it is one line, open it is half the head, with a dark throat behind a dull red tongue.
usage: python tools/gape.py game/3d [who ...]      after tools/seam.py; then hulls.mjs, pack.py, weigh.py"""
import sys, json
WHO_ = sys.argv[2:]; sys.argv = sys.argv[:2]
from heads import *
from pack import tight
GAPE = dict(bang=1.40, band=1.50, nubi=1.30, chuk=1.50, yeong=1.45, nugu=1.60, oks=1.45, dani=1.50)
for n in WHO_ or GAPE:
    J = json.load(open(f'{D}/{n}.json')); J['gape'] = GAPE[n]
    if not J.get('tongue'):
        a, ix = load(J); m = [i for i, q in enumerate(J['mats']) if q['name'] == 'mouth'][0]; jaw = ((a['b'] == 3) * (a['w'] > 60)).any(1); q = (a['m'] == m) & jaw; z = a['p'][q][:, 2] / 32767 * 4; u = np.clip((z - z.min()) / (z.max() - z.min()), 0, 1); u = u * u * (3 - 2 * u)
        k = (.42 + .58 * u)[:, None] * np.array([.62, .33, .36]); a['c'][q] = np.clip(np.round(a['c'][q] * np.sqrt(k)), 0, 255); J['v'] = tight(a.tobytes(), 'v', 32); J['tongue'] = 1; print(n, 'tongue', int(q.sum()), 'z', z.min().round(2), z.max().round(2))
    json.dump(J, open(f'{D}/{n}.json', 'w'), separators=(',', ':'))
