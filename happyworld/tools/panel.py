"""Max's cardigan: down each sleeve runs a panel of cables, and beside it the plain knitting of the side nobody looks at. Where the one passed into the other the border went up and down from one corner of the mesh to the next,
by up to a centimetre, and cut the cables into teeth. Now it is cut along a thread: down the middle of the purl groove beside the last cable, from the armhole to the cuff, where a knitter would put it.
python tools/panel.py chuk [folder]   once, after armhole.py and before allowance.py"""
import json, os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); _a = sys.argv; sys.argv = ['x', 'x', 'none']
from stud import Puppet, unit
from armhole import four, level
sys.argv = _a; Q = 32767 / 4
WHO = {'chuk': dict(panel='cardi', plain='ribs', cut={-1: (-.4422, .3229), 1: (-.3702, .5388)})}   # the middles of purl grooves of knit_aran (they come every .4545: .0123 .0843 .2509 .3229 .3949)
def run(f, n):
    s = Puppet(f); D, J, K = s.D, s.J, WHO[n]; assert not J.get('panel'), n + ' has it'; a, b = s.names.index(K['panel']), s.names.index(K['plain']); P = D['p']; mt = D['m'][s.T[:, 0]]; mine = D['run'][s.T].all(1) & np.isin(mt, (a, b)); side = np.sign(P[s.T][:, :, 0].mean(1)); say = []; out = [s.T[~mine]]
    was = np.zeros((len(P), 32)); [np.add.at(was, (np.arange(len(P)), D['b'][:, k]), D['w'][:, k]) for k in range(4)]
    for sd, (c0, c1) in K['cut'].items():
        t = np.flatnonzero(mine & (side == sd)); R = D['r'][s.T[t], 0] / Q; B, S = np.repeat(np.eye(3)[None], len(t), 0), np.arange(len(t))
        v = s.T[t]; both = np.unique(v[(D['m'][v] != D['m'][v][:, :1]).any(1)]); x = D['r'][both, 0] / Q; off = np.minimum(np.abs(x - c0), np.abs(x - c1))   # how far the old border strayed
        for c in (c0, c1):
            f_ = np.einsum('nij,nj->ni', B, R[S]) - c; B, S, _ = level(B, S, np.where(np.abs(f_) < .001, 0, f_))
        r = np.einsum('nij,nj->ni', B, R[S]); mid = r.mean(1); m = np.where((mid > c0) & (mid < c1), a, b); src = s.T[t][S]; N = {k: np.einsum('nij,nj...->ni...', B, D[k][src].astype(float)).reshape(-1, *D[k].shape[1:]) for k in D if k not in ('b', 'w', 'm', 'coat', *s.lay)}; near = np.take_along_axis(src, B.argmax(2), 1).ravel()
        N['n'] = unit(N['n']); N['b'], N['w'] = four(np.einsum('nij,njk->nik', B, was[src]).reshape(-1, 32)); N['m'] = np.repeat(m, 3); [N.__setitem__(k, D[k][near]) for k in ('coat', *s.lay)]; whole = B.max(2).ravel() > 1 - 1e-9
        for k in N:
            if k != 'm': N[k][whole] = D[k][near[whole]]
        x = N['r'][:, 0] / Q; d = np.minimum(np.abs(x - c0), np.abs(x - c1)); z = (.080 - d) * Q; k = (N['m'] == a) & (z > np.abs(N['r'][:, 2])); N['r'][k, 2] = z[k]   # a thin shade down the groove
        key = np.c_[np.round(N['p'] * Q), np.round(N['r']), np.round(N['st']), np.round(N['n'] * 60), N['m']].astype(int); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); n0 = s.add({k: v[first] for k, v in N.items()}); i = inv.reshape(-1, 3) + n0; out.append(i[(i[:, 0] != i[:, 1]) & (i[:, 1] != i[:, 2]) & (i[:, 0] != i[:, 2])]); D = s.D; was = np.r_[was, np.zeros((len(D['p']) - len(was), 32))]
        say.append(f'{"left" if sd < 0 else "right"}: {len(both)} corners of the old border, up to {off.max():.3f} from the groove (half of them over {np.median(off):.3f}), now on it; {len(t)} -> {len(S)} triangles')
    s.T = np.concatenate(out); used = np.zeros(len(s.D['p']), bool); used[s.T] = True; s.drop(~used); old = J.get('stud'); s.save(); J['panel'] = 1
    if not old: J.pop('stud', None)
    json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(f'{n}: {len(P)} -> {len(s.D["p"])} corners |', ' | '.join(say), flush=True)
if __name__ == '__main__':
    d = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', 'game', '3d')
    for n in sys.argv[1].split(','): run(f'{d}/{n}.json', n)
