# coats.py : who wears what over what. Every corner of a puppet is told which layer it belongs to, so that a jacket can arrive later than the shirt under it (engine.js: worn)
#   0 the puppet itself and the trousers, 1 what is worn next to the skin, 2 what is worn over that, 3 what only hangs there: a scarf, a necklace
#   python3 tools/coats.py [names]    writes "coat": [how many corners, layer, how many, layer, ...] into game/3d/<name>.json; run it last, after anything that moves or adds corners
import sys, os, json, re, numpy as np
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(HERE, '..', 'game', '3d'); who = sys.argv[1:]; sys.argv = ['x', 'x', 'none']; sys.path.insert(0, HERE)
from drape import F, un
INNER = {'bang': [4, 6], 'band': [], 'chuk': [7], 'nubi': [4], 'yeong': [6], 'nugu': [5, 10], 'oks': [5], 'dani': [5]}
OUTER = {'bang': [8], 'band': [5, 6], 'chuk': [9, 12], 'nubi': [6], 'yeong': [4, 10], 'nugu': [7], 'oks': [7, 8], 'dani': [6]}
HANGS = {'dani': [10], 'oks': [10]}
SKIN = ('fleece', 'mouth', 'eye', 'trousers', 'wire', 'tweed')
for n in who or INNER:
    f = os.path.join(G, n + '.json'); t = open(f).read(); J = json.loads(t); a = np.frombuffer(un(J['v']), np.dtype(F)); m = a['m'].astype(int); X = a['p'][:, :3] / 32767 * 4; body = np.isin(a['b'][:, 0], [0, 1] + list(range(4, 10)) + list(range(13, 17)))
    L = np.zeros(len(a), int); L[np.isin(m, INNER[n]) & body] = 1; L[np.isin(m, OUTER[n]) & body] = 2; L[np.isin(m, HANGS.get(n, [])) & body] = 3; done = np.isin(m, INNER[n] + OUTER[n] + HANGS.get(n, []) + [k for k, q in enumerate(J['mats']) if q['name'] in SKIN])
    ix = np.frombuffer(un(J['i']), '<u2' if J['verts'] < 65536 else '<u4').reshape(-1, 3).astype(int)
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    c = connected_components(coo_matrix((np.ones(len(ix) * 2), (np.r_[ix[:, 0], ix[:, 1]], np.r_[ix[:, 1], ix[:, 2]])), shape=(len(a),) * 2), directed=False)[1]   # a stitch, a button and a flower each belong to one cloth as a whole
    T = {k: cKDTree(X[L == k]) for k in (1, 2, 3) if (L == k).any()}; left = np.where(~done & body)[0]
    if len(left):
        d = np.stack([T[k].query(X[left])[0] if k in T else np.full(len(left), 9.) for k in (1, 2, 3)], 1); o = np.argsort(c[left], kind='stable'); u, s = np.unique(c[left][o], return_index=True)
        for q in np.split(o, s[1:]): L[left[q]] = 1 + int(np.median(d[q], 0).argmin())
    e = np.flatnonzero(np.diff(L)) + 1; s = np.r_[0, e]; runs = np.stack([np.diff(np.r_[s, len(L)]), L[s]], 1).ravel().tolist()
    t = re.sub(r',"coat":\[[\d,]*\]', '', t.rstrip()); assert t.endswith('}'); open(f, 'w').write(t[:-1] + ',"coat":' + json.dumps(runs, separators=(',', ':')) + '}'); print(n, [int((L == k).sum()) for k in range(4)], len(runs) // 2, 'runs')
