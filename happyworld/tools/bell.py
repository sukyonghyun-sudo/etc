"""python tools/bell.py game/3d : the bell hangs from the dog's collar and swings (it takes bone 14, the half-way bone of the left elbow, whose small share goes to the bones on either side). May be run again."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
f = f'{D}/button.json'; J = json.load(open(f)); a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); P = a['p'] * (4 / 32767); m = a['m'] & 15; wire = [q['name'] for q in J['mats']].index('wire')
s = (m == wire) & (abs(P[:, 0]) < .1) & (P[:, 1] < 2.31) & (P[:, 1] > 2.05) & (P[:, 2] > .3)
if not J.get('bell'):
    q = np.flatnonzero(((a['b'] == 14) & (a['w'] > 0)).any(1)); W = np.zeros((len(q), 19)); np.add.at(W, (np.repeat(np.arange(len(q)), 4), a['b'][q].ravel()), a['w'][q].ravel()); W[:, 4] += W[:, 14] / 2; W[:, 5] += W[:, 14] / 2; W[:, 14] = 0; o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w = np.round(w / w.sum(1, keepdims=True) * 255); w[:, 0] += 255 - w.sum(1); a['b'][q] = np.where(w > 0, o, 0); a['w'][q] = w; print('elbow', len(q))
    a['p'][s, 2] += round(.012 / (4 / 32767))
a['b'][s] = 0; a['w'][s] = 0; a['b'][s, 0] = 14; a['w'][s, 0] = 255; p = a['p'][s] * (4 / 32767); J['bell'] = [0, round(float(p[:, 1].max()) - .008, 4), round(float(p[p[:, 1] > p[:, 1].max() - .02][:, 2].mean()), 4)]; print('bell', int(s.sum()), J['bell'])
J['v'] = tight(a.tobytes(), 'v', 32); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
