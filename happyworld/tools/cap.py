"""python tools/cap.py game/3d : Max's cap has been sat on. Its crown was one perfect cushion; now it slumps over the peak on one side, has a dent where a hand takes hold of it and soft folds where the cloth runs into the band, and a covered button sits on top. Once only, at the end."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
K = 4 / 32767; unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
f = f'{D}/chuk.json'; J = json.load(open(f)); assert not J.get('cap'); a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); n0 = len(a); M = [q['name'] for q in J['mats']]; tw = M.index('tweed'); P = a['p'] * K; s = np.flatnonzero(((a['m'] & 15) == tw) & np.isin(a['b'][:, 0], (2, 3))); c0 = np.array([-.01, .62, .02])
def push(p):
    x, y, z = p.T; w = sm(y, .62, .80); th = np.arctan2(x, z); r = np.hypot(x, z); g = lambda cx, cz, rx, rz: np.exp(-((x - cx) / rx) ** 2 - ((z - cz) / rz) ** 2)
    dy = -.075 * g(.62, .50, .42, .50) - .050 * g(-.28, -.05, .30, .40) + .030 * g(-.55, .55, .30, .30) + .020 * g(.22, .10, .26, .34) - .055 * g(-.75, -.45, .40, .45)
    edge = np.exp(-((y - .84) / .13) ** 2) * sm(r, .45, .80); out = edge * (.020 * np.sin(th * 7 + 1.1) + .014 * np.sin(th * 11 - .6) + .016 * np.sin(th * 3 + 2.)) + .030 * g(.70, .55, .35, .45) * sm(r, .5, .8)
    o = np.stack([np.sin(th), 0 * th, np.cos(th)], 1); q = o * (out * w)[:, None]; q[:, 1] += dy * w * sm(y, .70, .95); return q
p = P[s]; h = 2e-3; J3 = np.stack([(push(p + np.eye(3)[k] * h) - push(p - np.eye(3)[k] * h)) / (2 * h) for k in range(3)], 2) + np.eye(3); n = a['n'][s] / 127.; nn = unit(np.linalg.solve(np.transpose(J3, (0, 2, 1)), n[..., None])[..., 0]); P[s] = p + push(p); a['p'][s] = np.round(P[s] / K); a['n'][s] = np.round(nn * 127)
# hairs of the tweed do not move with it, there are none on the crown; the button is a little cushion of the same cloth
top = P[s]; near = top[np.hypot(top[:, 0] + .01, top[:, 2] - .02) < .09]; y0 = near[:, 1].max() + .006; V, Nn, I = [], [], []; R = [0, .030, .050, .058, .054]; H = [.030, .027, .016, .002, -.012]
for i, (r, hh) in enumerate(zip(R, H)):
    for k in range(1 if i == 0 else 14): t = k / 14 * 6.2832 + i * .2; V.append([-.01 + np.sin(t) * r, y0 + hh, .02 + np.cos(t) * r]); Nn.append([np.sin(t) * r * 14, [1, .8, .45, 0, -.4][i], np.cos(t) * r * 14])
rg = lambda i: 0 if i == 0 else 1 + (i - 1) * 14
for k in range(14):
    e = (k + 1) % 14; I.append((0, 1 + k, 1 + e))
    for i in range(1, 4): b, c = rg(i), rg(i + 1); I += [(b + k, c + k, c + e), (b + k, c + e, b + e)]
z = np.zeros(len(V), a.dtype); ref = s[np.argmax(P[s, 1])]; z[:] = a[ref]; V = np.array(V); z['p'] = np.round(V / K); z['r'] = np.round((V + [.07, 0, .04]) / K); z['n'] = np.round(unit(np.array(Nn)) * 127); z['ao'] = [250, *([245] * 14), *([215] * 14), *([150] * 14), *([110] * 14)]; j = s[np.hypot(P[s, 0] + .01, P[s, 2] - .02) < .11]; a['ao'][j] = np.minimum(a['ao'][j], 190); a = np.r_[a, z]
I = np.array(I) + n0; q = a['p'] * K; g = np.cross(q[I[:, 1]] - q[I[:, 0]], q[I[:, 2]] - q[I[:, 0]]); bad = (g * a['n'][I].sum(1)).sum(1) < 0; I[bad] = I[bad][:, ::-1]
for L in ('i', 'i1', 'i2', 'i3'):
    if L in J: t = np.frombuffer(un(J[L]), '<u4').reshape(-1, 3).astype(int); t = np.r_[t, I] if L != 'i3' else t; J[L] = tight(t.astype('<u4').tobytes(), 'i', 4); J['tris'] = len(t) if L == 'i' else J['tris']
J['coat'] = J['coat'] + [len(z), 0]; J['verts'] = len(a); J['v'] = tight(a.tobytes(), 'v', 32); J['cap'] = 1; json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print('crown', len(s), 'moved', np.linalg.norm(push(p), axis=1).max().round(3), 'button', len(z))
