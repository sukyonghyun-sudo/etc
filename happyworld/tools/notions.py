"""python notions.py <game/3d> [name...] : thread and buttons, as in the photograph: thread of nearly the colour of the cloth and as fine as thread is, buttons that do not shout. The stitches were as thick as
string and bright orange on blue. Colours can be set again at any time; the thread is made thinner only once."""
import sys, json, numpy as np
from heads import *
THREAD = dict(bang={9: [.395, .185, .032], 7: [.070, .125, .074]}, nubi={7: [.150, .118, .082]}, nugu={8: [.175, .165, .150]}, chuk={1: [.090, .078, .040]}, yeong={})
SEAM = dict(bang={8: [.375, .175, .030]}, nubi={6: [.140, .110, .077]}, nugu={7: [.165, .155, .140]})
WITH = dict(bang={10: dict(base=[.115, .088, .064], rough=.46)}, nubi={8: dict(base=[.40, .27, .17], rough=.42)}, nugu={9: dict(base=[.40, .375, .33], metal=0, rough=.36, coat=.35), 5: dict(con=.35, bump=.0035, tint=[.70, .655, .575]), 10: dict(con=.6, tint=[.70, .655, .575])}, chuk={7: dict(tint=[.50, .43, .35], wash=1)})
THIN = dict(bang=(9, 7), nubi=(7,), nugu=(8,))
for n in (sys.argv[2:] or THREAD):
    J = json.load(open(f'{D}/{n}.json')); a, ix = load(J); a = a.copy(); M = J['mats']; done = 0
    for k, c in THREAD.get(n, {}).items(): M[k]['base'] = c
    for k, c in SEAM.get(n, {}).items(): M[k]['seam'][:3] = c
    for k, c in WITH.get(n, {}).items(): M[k].update(c)
    if not J.get('fine'):
        k = pieces(a, ix); size = np.bincount(k)
        for m in THIN.get(n, ()):
            for c in np.unique(k[a['m'] == m]):
                if size[c] > 40: continue
                q = np.flatnonzero(k == c); P = a['p'][q].astype(float); u, s, vt = np.linalg.svd(P - P.mean(0), full_matrices=False); G = vt.T @ np.diag([.86, .66, .66]) @ vt
                for f in ('p', 'r'): X = a[f][q][:, :3].astype(float); a[f][q[:, None], np.arange(3)] = np.round(X.mean(0) + (X - X.mean(0)) @ G)
                done += 1
        if n == 'yeong':   # the lining of the wig looked out over her left ear
            for c in np.flatnonzero(size == 602):
                q = np.flatnonzero(k == c); R = a['r'][q][:, :3] / 32767 * 4; t = q[(R[:, 1] < .46) & (R[:, 2] > -.05)]
                for f in ('p', 'r'): a[f][t[:, None], np.arange(3)] = np.round(a[f][t][:, :3] * .88)
                print('lining tucked in', len(t))
        J['fine'] = 1; J['v'] = z_(a.tobytes())
    json.dump(J, open(f'{D}/{n}.json', 'w'), separators=(',', ':'), ensure_ascii=False); print(n, 'stitches made finer:', done)
