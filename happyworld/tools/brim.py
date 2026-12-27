"""python tools/brim.py game/3d : the peak of Max's cap ended in a raw, uneven edge, like torn card. Now it is bound: a strip of the same tweed rolled over the edge, a row of stitches just inside it. Once only, at the end."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
from scipy.ndimage import gaussian_filter1d as g1
from mathutils.bvhtree import BVHTree
from mathutils import Vector
K = 4 / 32767; unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
f = f'{D}/chuk.json'; J = json.load(open(f)); assert not J.get('brim'); a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); n0 = len(a); assert n0 > 65536; LS = {L: np.frombuffer(un(J[L]), '<u4').reshape(-1, 3).astype(int) for L in ('i', 'i1', 'i2', 'i3') if L in J}
tw = [m['name'] for m in J['mats']].index('tweed'); mi = a['m'] & 15; P = a['p'] * K; N = a['n'] / 127.; cx, cz = -.01, .30; br = (mi == tw) & (P[:, 1] < .64 - .26 * P[:, 0] ** 2 - .03 * P[:, 0]) & (P[:, 2] > .2); an = np.degrees(np.arctan2(P[:, 0] - cx, P[:, 2] - cz)); r = np.hypot(P[:, 0] - cx, P[:, 2] - cz)
A = np.arange(-98, 101, 2.); R, Y = [], []
for q0 in A:
    q = np.flatnonzero(br & (abs(an - q0) < 3)); k = q[r[q] > r[q].max() - .022]; R.append(r[q].max()); Y.append((P[k, 1].min() + P[k, 1].max()) / 2)
R, Y = g1(np.array(R), 4, mode='nearest'), g1(np.array(Y), 4, mode='nearest'); rad = np.radians(A); o_ = np.stack([np.sin(rad), 0 * rad, np.cos(rad)], 1)
# the raw edge is trimmed to one line and goes into the strip
q = np.flatnonzero(br & (abs(an) < 99)); rq, yq = np.interp(an[q], A, R), np.interp(an[q], A, Y); w = np.clip((r[q] - rq + .05) / .04, 0, 1); nr = np.where(r[q] > rq - .012, rq - .012, r[q]); y = P[q, 1] + (yq + np.clip(P[q, 1] - yq, -.010, .010) - P[q, 1]) * w; s = np.radians(an[q]); a['p'][q] = np.round(np.stack([cx + np.sin(s) * nr, y, cz + np.cos(s) * nr], 1) / K); P = a['p'] * K
# the strip
end = np.clip((99 - abs(A)) / 9, 0, 1) ** .5; C = o_ * (R - .010 - .05 * (1 - end))[:, None] + np.array([cx, 0, cz]); C[:, 1] = Y + .015 * (1 - end); T = unit(np.gradient(C, axis=0)); up = unit(np.array([0, 1., 0]) - T * T[:, 1:2]); out = np.cross(T, up); out *= np.sign((out * o_).sum(1))[:, None]; m = 10; ph = np.linspace(0, 2 * np.pi, m, endpoint=False); rg = np.random.default_rng(5); wob = 1 + g1(rg.normal(0, .22, len(A)), 1.5)
V = C[:, None] + (out[:, None] * (np.cos(ph) * .021)[None, :, None] + up[:, None] * (np.sin(ph) * .026)[None, :, None]) * (wob * (.25 + .75 * end))[:, None, None]; no = unit(out[:, None] * np.cos(ph)[None, :, None] / .021 + up[:, None] * np.sin(ph)[None, :, None] / .026)
ref = np.flatnonzero(br & (r > .6)); top, bot = a['ao'][ref[N[ref, 1] > .3]].mean(), a['ao'][ref[N[ref, 1] < -.3]].mean(); z = np.zeros(m * len(A), a.dtype); src = a[ref[0]]; [z.__setitem__(c, src[c]) for c in ('st', 'fur', 'c', 'b', 'w', 'm')]; u = no.reshape(-1, 3); z['p'] = np.round(V.reshape(-1, 3) / K); z['r'] = z['p']; z['n'] = np.round(u * 127); z['ao'] = np.clip(bot + (top - bot) * (u[:, 1] * .5 + .5) + 12, 0, 255); z['c'] = (240, 244, 232); a = np.r_[a, z]; print('ao', top.round(), bot.round())
for L, (da, dc) in dict(i=(1, 1), i1=(2, 1), i2=(3, 2), i3=(6, 2)).items():
    if L not in LS: continue
    ri = np.unique(np.r_[np.arange(0, len(A), da), len(A) - 1]); ci = np.r_[np.arange(0, m, dc), 0]; I = n0 + ri[:, None] * m + ci[None]; s = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); tr = np.r_[s[:, :3], s[:, [0, 2, 3]]]; p = a['p'] * K; g = np.cross(p[tr[:, 1]] - p[tr[:, 0]], p[tr[:, 2]] - p[tr[:, 0]]); bad = (g * a['n'][tr].sum(1)).sum(1) < 0; tr[bad] = tr[bad][:, ::-1]; LS[L] = np.r_[LS[L], tr]
# the stitches
P = a['p'] * K; t = LS['i']; tt = t[(mi[np.minimum(t, n0 - 1)] == tw).all(1) & (t < n0).all(1)]; tr = BVHTree.FromPolygons([tuple(v) for v in P], tt.tolist()); kn = J['knots']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, kn, 4); hc = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4); hb = np.frombuffer(un(J['hb']), 'u1').reshape(len(hs), -1); dark = int(np.median(hs[..., 3])); X, H, Q = [], [], []
def on(d): s = np.radians(d); rr = np.interp(d, A, R) - .046; h = tr.ray_cast(Vector((cx + np.sin(s) * rr, np.interp(d, A, Y) + .045, cz + np.cos(s) * rr)), Vector((0, -1, 0)), .12); return None if h[0] is None else (np.array(h[0]), np.array(h[1]) * np.sign(h[1][1]))
for d in np.arange(-84, 85, 2.7):
    e = [on(d + v) for v in (0, .85, 1.7)]
    if None in e: continue
    s = np.linspace(0, 1, kn)[:, None]; p0, p1, p2 = e[0][0] - e[0][1] * .002, e[1][0] + e[1][1] * .010, e[2][0] - e[2][1] * .002; X.append(np.c_[np.round(((1 - s) ** 2 * p0 + 2 * s * (1 - s) * p1 + s ** 2 * p2) / K), np.full(kn, dark)]); Q.append([*np.clip(np.array((178, 158, 128)) * rg.uniform(.9, 1.08), 0, 255), 26]); h = np.zeros(hb.shape[1]); h[0] = 2; h[1] = 64; H.append(h)
hs = np.r_[hs, np.array(X).astype('<i2')]; hc = np.r_[hc, np.round(Q).astype('u1')]; hb = np.r_[hb, np.array(H).astype('u1')]; J['strands'] = len(hs); J['lint'] = J.get('lint', 0) + len(X); J['hs'] = tight(hs.astype('<i2').tobytes(), 'hs', kn); J['hc'] = tight(hc.tobytes(), 'v', 4); J['hb'] = tight(hb.tobytes(), 'v', hb.shape[1])
if J.get('coat'): J['coat'] = J['coat'] + [len(a) - n0, 0]
for L in LS: J[L] = tight(LS[L].astype('<u4').tobytes(), 'i', 4)
J['tris'] = len(LS['i']); J['verts'] = len(a); J['v'] = tight(a.tobytes(), 'v', 32); J['brim'] = 1; json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print('strip', len(a) - n0, 'stitches', len(X), 'strands', len(hs))
