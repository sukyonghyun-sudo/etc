"""What is sewn on lies in the same light as the cloth under it. Stitches and buttons sit half in the cloth, so the oven found them in the dark and burnt them black; from across the room they looked like dirt on a white blouse.
usage: python tools/small.py game/3d [who ...]      any time after seam.py; twice does no harm. Then pack.py, weigh.py"""
import sys, json, numpy as np
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from scipy.spatial import cKDTree
from pack import un, tight
V = np.dtype([('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]); SEWN = {'thread', 'vb', 'pb', 'pearl', 'horn', 'metal', 'button', 'snap'}; SMALL = .14
if __name__ == '__main__':
    D, WHO = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'dani', 'oks']
    for n in WHO:
        f = f'{D}/{n}.json'; d = json.load(open(f)); v = np.frombuffer(un(d['v']), V).copy(); i = np.frombuffer(un(d['i']), '<u2' if d['verts'] < 65536 else '<u4').reshape(-1, 3).astype(int); p = v['p'] / 32767 * 4
        k = np.unique(np.round(p, 4), axis=0, return_inverse=True)[1].ravel(); N = k.max() + 1; e = np.vstack([k[i[:, [0, 1]]], k[i[:, [1, 2]]]]); part = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(N, N)), directed=False)[1][k]
        lo = np.full((part.max() + 1, 3), 9.); hi = -lo; np.minimum.at(lo, part, p); np.maximum.at(hi, part, p); on = np.array([m['name'] in SEWN for m in d['mats']])[v['m']] & ((hi - lo).max(1) < SMALL)[part]
        cloth = ~on & (v['m'] != 0) & np.array([m['name'] not in ('mouth', 'eye', 'pupil', 'glass', 'wire') for m in d['mats']])[v['m']]; T, ao = cKDTree(p[cloth]), v['ao'][cloth] / 255.
        ids = np.unique(part[on]); mid = np.array([p[part == q].mean(0) for q in ids]) if len(ids) else np.zeros((0, 3)); was = v['ao'][on].mean() / 255 if on.any() else 0
        for q, c in zip(ids, mid):
            near = T.query_ball_point(c, .10); near = near if len(near) > 3 else T.query(c, 6)[1]; under = np.percentile(ao[near], 70); s = part == q; own = v['ao'][s] / 255.; v['ao'][s] = np.clip(under * (.80 + .20 * (own - own.min()) / max(np.ptp(own), .05)) * 255, 0, 255).astype('u1')
        print(n, len(ids), 'pieces', 'ao %.2f -> %.2f' % (was, v['ao'][on].mean() / 255 if on.any() else 0)); d['v'] = tight(v.tobytes(), 'v', 32); json.dump(d, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
