"""python eyes.py <game/3d> [name...] : the edge where an eyeball is let into the fleece. It was a dark brown cord all the way round and looked like a line somebody had drawn; now it is the same fleece as the
face, only in its own shadow. It also writes down where each pupil sits on its ball (`pupil`: centre and radius, measured in eyeballs), so that its edge can be drawn as a true circle. Can be run again."""
import sys, json, numpy as np
from heads import *
for n in (sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'dani', 'oks', 'button']):
    J = json.load(open(f'{D}/{n}.json')); a, ix = load(J); k = pieces(a, ix); size = np.bincount(k); R = a['r'].astype(float) / 32767 * 4; a = a.copy(); E = np.array(J['eye']); said = []
    for c in np.flatnonzero(size == 520):
        q = np.flatnonzero(k == c); e = E[int(R[q, 0].mean() > 0)]; d = np.linalg.norm(R[q][:, :3] - e[:3], axis=1) / e[3]
        if not .85 < np.median(d) < 1.1: continue
        r = np.linalg.norm(R[:, :3] - e[:3], axis=1) / e[3]; near = (a['m'] == 0) & (a['fur'] > 60) & (r > 1.15) & (r < 1.7) & (size[k] > 5000) & (R[:, 1] < e[1] + .02); skin = np.median((a['c'][near] / 255.) ** 2, 0); a['c'][q] = np.round(np.sqrt(skin * V(.40, .33, .31)) * 255); said.append((np.sqrt(skin) * 255).round())
    J['pupil'] = [[0, 0, 0, 0], [0, 0, 0, 0]]; black = [m['name'] for m in J['mats']].index('mouth')
    for s in (0, 1):
        e, ax = E[s], np.array(J['axis'][s]); d = R[:, :3] - e[:3]; q = (a['m'] == black) & (np.linalg.norm(d, axis=1) < e[3] * 1.15)
        if not q.any(): continue
        u = d[q] - np.outer(d[q] @ ax, ax); c = u.mean(0); J['pupil'][s] = [round(float(v), 4) for v in (*(c / e[3]), np.linalg.norm(u - c, axis=1).max() / e[3])]
    J['v'] = z_(a.tobytes()); json.dump(J, open(f'{D}/{n}.json', 'w'), separators=(',', ':'), ensure_ascii=False); print(n, 'edges', len(said), said[:1])
