"""Button without his coat.  Two hundred long locks of false fur looked like a picture of fur; the other puppets are cloth and yarn, and so is he now.
All the locks go. What was sprayed on is cut out and sewn on: the brown round the lost eye is a patch of its own that stands a little proud, with a blanket stitch round it, and white ends where the white cloth ends. The nose is stuffed black felt, and on his head he has a small mop of the same thick yarn as Ben.
usage: python tools/shorn.py game/3d      once, after dog.py, before hulls.mjs"""
import sys, json, numpy as np
from scipy.spatial import cKDTree
D_ = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from carve import z_, un, pieces
F = [('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]; V = lambda *a: np.array(a, float); norm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); g = np.random.default_rng(5)
f = f'{D_}/button.json'; J = json.load(open(f)); assert not J.get('shorn'), 'done already'; J['shorn'] = 1; a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); w4 = '<u2' if len(a) < 65536 else '<u4'; ix = np.frombuffer(un(J['i']), w4).reshape(-1, 3).copy(); L = pieces(a, ix); P = a['p'] / 32767. * 4; N = norm(a['n'].astype(float)); col = (a['c'] / 255.) ** 2; name = [m['name'] for m in J['mats']]
OAT, WHITE, DARK, CREAM = V(.400, .292, .175), V(.640, .575, .470), V(.135, .080, .045), V(.62, .54, .40)
def wob(Q, k, s): h = np.random.default_rng(s); return sum(np.sin(Q @ (h.normal(0, k, 3)) + h.uniform(0, 6.3)) for _ in range(5)) / 2.6
def geo(P):      # normals of the thing as a whole, whatever its seams
    _, w = np.unique(np.round(P, 4), axis=0, return_inverse=True); w = w.ravel(); t = np.cross(P[ix[:, 1]] - P[ix[:, 0]], P[ix[:, 2]] - P[ix[:, 0]]); M = np.zeros((w.max() + 1, 3)); [np.add.at(M, w[ix[:, k]], t) for k in range(3)]; return norm(M[w])
big = np.bincount(L[(a['m'] == 0) & (a['b'][:, 0] == 2)]).argmax(); head = L == big; soft = (a['m'] == 0) & (a['fur'] > 20000) & ~np.isin(a['b'][:, 0], (10, 11)) & (np.abs(P[:, 0]) < 9)
# --- white is one cloth and oatmeal another
t = np.clip(((col - OAT) @ (WHITE - OAT)) / ((WHITE - OAT) @ (WHITE - OAT)), 0, 1); dark = ss(.62, .30, col.sum(1) / OAT.sum()); k = soft & (dark < .02); s = ss(.42, .58, t[k] + .05 * wob(P[k], 5, 3)); flat = OAT * (1 + .06 * wob(P[k], 2, 4))[:, None]; col[k] = flat + (WHITE * (1 + .03 * wob(P[k], 2.5, 6))[:, None] - flat) * s[:, None]
# --- the patch
btn = P[(a['m'] == name.index('horn'))]; O = btn.mean(0); H = np.flatnonzero(head | ((a['m'] == 0) & (L != big) & (np.linalg.norm(P - O, axis=1) < .02)))
e1 = norm(np.cross(V(0, 1, 0), O * V(1, .6, 1))); nO = norm(np.cross(e1, V(0, 1, 0))); nO = nO if nO @ O > 0 else -nO; e2 = np.cross(nO, e1); e2 = e2 if e2[1] > 0 else -e2; e1 = e1 if e1[0] > 0 else -e1; d = P - O - V(-.045, .035, 0); u, v = d @ e1, d @ e2; A = np.arctan2(v, u)
rim = lambda A: .272 * (1 + .07 * np.sin(2 * A + .9) + .045 * np.sin(3 * A - .5) + .02 * np.sin(5 * A + 2)); r = np.hypot(u, v * .94) / rim(A); on = head & (d @ nO > -.24); G0 = geo(P); up = np.where(on, ss(1.05, .93, r), 0.); inn = ss(1.02, .97, r) * on
k = head & (dark > 0) & ~(inn > 0); col[k] = OAT * (1 + .06 * wob(P[k], 2, 4))[:, None]; k = head; white = ss(.42, .58, np.clip(((col - OAT) @ (WHITE - OAT)) / ((WHITE - OAT) @ (WHITE - OAT)), 0, 1)); col += (DARK * 1.05 * (1 + .10 * wob(P, 3, 8))[:, None] - col) * inn[:, None]
P2 = P + N * (.013 * up)[:, None]; near = head & on & (r < 1.3) & (r > .8); G1 = geo(P2); N[near] = norm(N[near] + (G1 - G0)[near]); shade = 1 - .30 * np.exp(-((r - 1.05) / .05) ** 2) * on * head; a['ao'] = np.clip(a['ao'] * shade, 0, 255); keep = head & on; a['p'][keep] = np.round(P2[keep] / 4 * 32767); a['n'][near] = np.round(N[near] * 127)
# --- the nose: black felt, a little grey where it has been patted
i = name.index('leather'); q = a['m'] == i; col[q] = V(.031, .025, .023) * (1 + .35 * ss(.02, .10, P[q, 1])[:, None]) * (1 + .15 * wob(P[q], 9, 2))[:, None]; a['m'][q] = 0; a['fur'][q] = 2600
dn = cKDTree(P[q]).query(P)[0]; k = head & (dn < .11); a['fur'][k] = np.minimum(a['fur'][k], 1500 + 26000 * ss(.02, .11, dn[k])); a['ao'][k] = a['ao'][k] * (1 - .35 * ss(.05, .0, dn[k]))      # short round the nose, and pressed in under it
k = np.isin(a['b'][:, 0], (10, 11)) & (a['m'] == 0); a['fur'][k] = a['fur'][k] * .42
a['c'] = np.round(np.sqrt(np.clip(col, 0, 1)) * 255); n = J['fur'] // 3; mv = q[ix[:, 0]] & (np.arange(len(ix)) >= n); ix = np.r_[ix[:n], ix[mv], ix[n:][~mv[n:]]]; J['fur'] = int((n + mv.sum()) * 3); J['v'] = z_(a.tobytes()); J['i'] = z_(ix.astype(w4).tobytes()); J['tris'] = len(ix)
# --- threads
K = 12; X, C, W, B = [], [], [], []
def put(x, c, w, b, kind, lit): X.append(np.c_[x, np.full(K, lit)]); C.append(c); W.append(w); B.append((b, kind))
T = cKDTree(P2[head]); Ph, Nh = P2[head], norm(a['n'][head].astype(float)); lay = lambda x, h: (lambda j: x + Nh[j] * (((Ph[j] - x) * Nh[j]).sum(-1, keepdims=True) + h))(T.query(x)[1])
m = 30; s_ = np.linspace(0, 1, K)[:, None]; last = None
def at(A, R): x = O + V(-.045, .035, 0) + e1 * (np.cos(A) * R) + e2 * (np.sin(A) * R / .94); return x
kk = np.flatnonzero(head & on); UV = cKDTree(np.c_[u, v][kk])
def ground(A, R, h): q_ = np.array([np.cos(A) * R, np.sin(A) * R / .94]); dd, j = UV.query(q_, 8); w_ = np.exp(-(dd / .018) ** 2) + 1e-6; w_ /= w_.sum(); j = kk[j]; nn = norm((N[j] * w_[:, None]).sum(0)); z = ((P2[j] - O - V(-.045, .035, 0)) @ nO * w_).sum(); return O + V(-.045, .035, 0) + e1 * q_[0] + e2 * q_[1] + nO * z + nn * h
Au = (np.arange(m) + g.uniform(-.16, .16, m)) / m * 2 * np.pi
for j, A_ in enumerate(Au):
    Rm = rim(A_); l = g.uniform(.80, .86); h_ = .006; tilt = g.normal(0, .035); c = CREAM * g.uniform(.85, 1.08); xs = np.array([ground(A_ + tilt * (1 - z), Rm * (l + (1.05 - l) * z), h_ * np.sin(np.pi * np.clip(z, .02, .98)) ** .5 + .004) for z in s_[:, 0]]); put(xs, c, .0125, 2, 32 + j % 4, 30000)
    A2 = Au[(j + 1) % m] + (2 * np.pi if j == m - 1 else 0); xs = np.array([ground(A_ + (A2 - A_) * z, rim(A_ + (A2 - A_) * z) * 1.05, .008) for z in s_[:, 0]]); put(xs, c, .0115, 2, 32 + (j + 2) % 4, 30000)
for j in range(74):      # the mop
    a_ = g.uniform(0, 6.283); R_ = .17 * np.sqrt(g.uniform(0, 1)); x0 = V(.02 + R_ * np.cos(a_), .66, .12 + R_ * np.sin(a_) * .9); x0 = lay(x0[None], -.015)[0]; n0 = Nh[T.query(x0)[1]]; dr = norm(n0 * 1.0 + V(np.cos(a_), 0, np.sin(a_)) * (.25 + 1.0 * R_ / .17) + V(.12, 0, .22) + g.normal(0, .16, 3)); ln = g.uniform(.20, .34); x = [x0]; dd = dr.copy(); sw = g.normal(0, .10, 3)
    for z in range(K - 1): x.append(x[-1] + dd * ln / (K - 1)); dd = norm(dd + V(0, -.155, 0) + sw * .35)
    x = np.array(x); dq, jq = T.query(x); ins = ((x - Ph[jq]) * Nh[jq]).sum(1); x += Nh[jq] * np.maximum(.030 - ins, 0)[:, None] * ss(0, .3, s_); x_ = np.c_[x, np.interp(s_[:, 0], [0, .35, 1], [13000, 25000, 32000])]; X.append(x_); c = [OAT * .92, DARK * 1.9, WHITE * .88][g.choice(3, p=[.55, .27, .18])] * g.uniform(.88, 1.12); C.append(c); W.append(g.uniform(.027, .032)); B.append((2, 4 + j % 4))
X, C, W, B = np.array(X), np.array(C), np.array(W), np.array(B); J['knots'] = K; J['strands'] = len(X); hs = np.round(np.c_[X.reshape(-1, 4)[:, :3] / 4 * 32767, X.reshape(-1, 4)[:, 3]]).astype('<i2'); hc = np.c_[np.round(np.sqrt(np.clip(C, 0, 1)) * 255), np.round(W / .064 * 255)].astype('u1'); J['hs'], J['hc'], J['hb'] = z_(hs.tobytes()), z_(hc.tobytes()), z_(B.astype('u1').tobytes()); [J.pop(k, 0) for k in ('hv', 'thin', 'long', 'i1', 'i2', 'i3', 'fur1', 'fur2')]
J.update(shine=[.04, 10], wool=.35, most=3, ring=0, root=[.85, .83, .82], tip=[1.25, 1.25, 1.25]); json.dump(J, open(f, 'w'), separators=(',', ':')); print('button', 'patch', int((inn > .5).sum()), 'strands', J['strands'], 'fur tris', J['fur'] // 3, 'of', len(ix), 'button eye at', O.round(3))
