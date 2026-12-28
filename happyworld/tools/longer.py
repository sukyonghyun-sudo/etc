"""python tools/longer.py game/3d [name] : the shirts of Max, Betty and Danny stopped short above the counter and from a few steps away the dark trousers between the jacket fronts read as a hole. The shirts reach down as far as the jackets now. The cloth is longer, not stretched. Once only."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv, who = ['x', 'x', 'none'], sys.argv[2:]
from drape import F, un
from pack import tight
from scipy.spatial import cKDTree
K = 4 / 32767; sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def down(p, long, slim):
    t = 1 - np.clip((p[:, 1] - 1.05) / .55, 0, 1); t = t * t * (2 - t) ; q = p.copy(); q[:, 1] -= long * t; q[:, [0, 2]] *= (1 - slim * t)[:, None]; return q
for w, inn, out, long, slim in (('chuk', 'plaid', 'cardi', .46, .10), ('oks', 'crepe', 'cardi', .50, .10), ('dani', 'jumper', 'melton', .50, .17)):
    if who and w not in who: continue
    f = f'{D}/{w}.json'; J = json.load(open(f)); assert not J.get('longer'); a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); P = a['p'] * K; M = [q['name'] for q in J['mats']]; mi = a['m'] & 15; co = np.repeat(J['coat'][1::2], J['coat'][::2]); names = np.array(M)[mi]
    low = np.isin(a['b'][:, 0], (0, 1)) & (P[:, 1] < 1.6); s = np.flatnonzero(low & (co == 1) & ((names == inn) | (names == 'thread'))); q = down(P[s], long, slim); d = q - P[s]; a['p'][s] = np.round(q / K); wov = a['st'][s] == 0; a['r'][s[wov], 1] = np.round(a['r'][s[wov], 1] - d[wov, 1] / K)   # the weave is drawn downwards from the shoulder
    o = np.flatnonzero(np.isin(a['b'][:, 0], (0, 1)) & (names == out)); near = cKDTree(P[o]).query(q)[1]; full = np.zeros((len(a), 2)); 
    for k in range(4): full[:, 0] += a['w'][:, k] * (a['b'][:, k] == 0); full[:, 1] += a['w'][:, k] * (a['b'][:, k] == 1)
    t = np.clip(-d[:, 1] / long, 0, 1); own = full[s, 1] / np.maximum(full[s].sum(1), 1); ja = full[o[near], 1] / np.maximum(full[o[near]].sum(1), 1); w1 = np.round((own * (1 - t) + ja * t) * 255); a['b'][s] = [0, 1, 2, 3]; a['w'][s] = np.c_[255 - w1, w1, 0 * w1, 0 * w1]
    kn = J['knots']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, kn, 4).copy(); hb = np.frombuffer(un(J['hb']), 'u1').reshape(J['strands'], -1); X = hs[..., :3] * K; h = np.flatnonzero((hb[:, 1] == 65) & np.isin(hb[:, 0], (0, 1)) & (X[:, 0, 1] < 1.6)); 
    if len(h): r = X[h, 0]; hs[h, :, :3] = np.round((X[h] + (down(r, long, slim) - r)[:, None]) / K); J['hs'] = tight(hs.tobytes(), 'hs', kn)
    J['v'] = tight(a.tobytes(), 'v', 32); J['longer'] = 1; json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(w, 'cloth', len(s), 'fibres', len(h), 'hem now', q[:, 1].min().round(2), 'chest share at the hem', own[t > .95].mean().round(2), '->', (w1[t > .95] / 255).mean().round(2))
