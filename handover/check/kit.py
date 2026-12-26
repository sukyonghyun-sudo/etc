import os, sys, json, base64, zlib, numpy as np; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../happyworld'); sys.path.insert(0, R + '/tools')
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from pack import un
F=[('p','<i2',3),('st','<i2'),('r','<i2',3),('fur','<i2'),('n','i1',3),('m','u1'),('c','u1',3),('ao','u1'),('b','u1',4),('w','u1',4)]
G = R + '/game/3d'
def load(J): return np.frombuffer(un(J['v']),F).copy(), np.frombuffer(un(J['i']),'<u2' if J['verts']<65536 else '<u4').reshape(-1,3).astype(int)
def pieces(a, ix): _, w = np.unique(a['p'], axis=0, return_inverse=True); w = w.ravel(); e = w[ix]; n = w.max() + 1; return connected_components(coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 2]])), (n, n)), False)[1][w]
