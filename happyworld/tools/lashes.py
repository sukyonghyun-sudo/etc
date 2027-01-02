"""python tools/lashes.py <names..|all> [folder] : eyelashes of black wool.
They were five hard black spikes on either eye, each with eight flat sides: from the front like teeth, from the side like a string of beads.
Whoever makes such a puppet ties them of a few black hairs: each lash is a small lock of mohair now, thick where it is glued to the rim, bent up, thin and a little frayed at its end, no two of one length. Once only."""
import json, os, sys, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); _a = sys.argv; sys.argv = ['x', 'x', 'none']
from stud import Puppet, un, unit, tight
sys.argv = _a; RIM = dict(nubi=(1.40, 1.85))   # the strip of black felt they are tied to: from which angle round the eye it goes down under the pile; further in it came out again in crumbs
WHO = dict(nubi=(5, .0195, 1.42), yeong=(5, .0195, 1.18), oks=(5, .0165, 1.28))   # locks to a lash, half their width, how much longer than the spike was
def work(f):
    s = Puppet(f); J = s.J; name = os.path.basename(f)[:-5]
    if J.get('lashes'): print(name, 'done before'); return
    many, wide, far = WHO[name]; D = s.D; P = D['p']; t = s.T; w = np.unique(np.round(P * 8191.75).astype(int), axis=0, return_inverse=True)[1].ravel(); e = w[np.r_[t[:, :2], t[:, 1:]]]; c = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (w.max() + 1,) * 2), False)[1][w]; n = np.bincount(c); tn = np.bincount(c[t[:, 0]], minlength=len(n))
    K, N = J['knots'], J['strands']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, K, 4); hc = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4); hb = np.frombuffer(un(J['hb']), 'u1').reshape(N, -1); hv = np.frombuffer(un(J['hv']), 'u1').reshape(-1, 5) if J.get('hv') else None; skin = s.names.index('fleece'); eyes = np.array(J['eye'])[:, :3]; gone = np.zeros(len(P), bool); G = np.random.default_rng(5); u = np.linspace(0, 1, K); S, C = [], []
    for g in np.flatnonzero((n == 72) & (tn == 112)):
        v = np.flatnonzero(c == g)
        if D['m'][v[0]] != skin or D['c'][v].max() > 70: continue
        X = P[v]; m = X.mean(0); eye = eyes[np.linalg.norm(eyes - m, axis=1).argmin()]; way = np.linalg.svd(X - m, full_matrices=False)[2][0]; way = way * (1 if way @ (m - eye) > 0 else -1); q = (X - m) @ way; root, tip = X[q < np.quantile(q, .15)].mean(0), X[q > np.quantile(q, .88)].mean(0); L = np.linalg.norm(tip - root); gone[v] = True
        out = unit(tip - root); up = np.array([0, 1., 0]); up = unit(up - out * (out @ up)); side = np.cross(out, up)
        for k in range(many):
            o = (k - (many - 1) / 2) * .0062 + G.normal(0, .0015); l = L * far * G.uniform(.84, 1.10) * (1. if k == many // 2 else .88); lift = G.uniform(.24, .38); a = root - out * .012 + up * o + side * G.normal(0, .002); turn = G.normal(0, .05)
            Y = a + np.outer(u * (l + .012), unit(out + up * (turn + o * 4))) + np.outer(u ** 2 * l * lift, up) + np.outer(np.sin(u * np.pi) * G.normal(0, .0025), side); h = np.empty((K, 4)); h[:, :3] = np.round(Y / 4 * 32767); h[:, 3] = 32767 * (.60 + .40 * u); S.append(h); C.append([9, 7, 9, round(wide * G.uniform(.85, 1.12) / .064 * 255), 40 + int(G.integers(0, 4))])
    if name in RIM:
        lo, hi = RIM[name]; big = np.flatnonzero((D['m'] == skin) & (n[c] > 6000)); K_ = cKDTree(P[big])
        for g in np.flatnonzero(n == 400):
            v = np.flatnonzero(c == g); X = P[v]; eye = eyes[np.linalg.norm(eyes - X.mean(0), axis=1).argmin()]; a = np.arctan2(X[:, 1] - eye[1], (X[:, 0] - eye[0]) * np.sign(eye[0])); P[v] = X - D['n'][big[K_.query(X)[1]]] * (.045 * np.clip((a - lo) / (hi - lo), 0, 1) ** 2)[:, None]
    a = int((hb[:, 1] < 64).sum()); assert (hb[:a, 1] < 64).all(), name; C = np.array(C); at = lambda x, y: np.concatenate([x[:a], np.asarray(y).astype(x.dtype), x[a:]]); hs, hc, hb = at(hs, np.array(S)), at(hc, C[:, :4]), at(hb, np.stack([np.full(len(C), 2), C[:, 4]], 1))
    if hv is not None: J['hv'] = tight(np.ascontiguousarray(at(hv, np.full((len(C), 5), 255))).tobytes(), 'v', 5)
    s.drop(gone); had = 'stud' in J; s.save(); J['lashes'] = 1; J['strands'] = len(hs)
    if not had: J.pop('stud', 0)
    J['hs'] = tight(np.ascontiguousarray(hs).astype('<i2').tobytes(), 'hs', K); J['hc'] = tight(np.ascontiguousarray(hc).tobytes(), 'v', 4); J['hb'] = tight(np.ascontiguousarray(hb).tobytes(), 'v', hb.shape[1]); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(name, 'spikes off', int(gone.sum()) // 72, 'locks on', len(C), '; threads', N, '->', len(hs), '; corners', len(s.D['p']))
if __name__ == '__main__':
    a = sys.argv[1:]; d = a.pop() if a and os.path.isdir(a[-1]) else os.path.join(HERE, '../game/3d')
    for n in (WHO if a == ['all'] else a): work(f'{d}/{n}.json')
