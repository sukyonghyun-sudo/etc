"""The person outside. Under the coat is Google's GNM Body (gnmbody/gnm_body.glb, Apache-2.0) and he moves the way somebody recorded at CMU once moved;
what one sees is sewn from the friends' own cloth: a navy coat, a red scarf, a head so caked with snow and loose thread that there is neither eye nor mouth.
python tools/stranger.py ../gnmbody/gnm_body.glb game/3d/deer/stranger.json      then weigh.py       (numpy, scipy, fast-simplification)
The body itself is only measured: how far it reaches in every direction gives the coat, the sleeves and the wrapped head; the hands are the body's own, with fewer corners.
Nineteen bones, as many as the engine takes; each is a `part` of the kit, so whoever shows him hands over nineteen places (game/stranger.js)."""
import sys, json, struct; GLB, OUT = sys.argv[1], sys.argv[2]; sys.argv = ['props']
import numpy as np, props; from props import *; from pack import tight
from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter, gaussian_filter1d
import fast_simplification
P.clear(); out.clear(); pi = np.pi; TAU = 2 * pi; G = np.random.default_rng(1224); U = 2.9   # game units to a metre
COAT, SCARF, SKIN_, HAIR, SNOW, HORN, BOOT, CREAM = (.050, .058, .088), (.300, .022, .026), (.300, .215, .400), (.022, .026, .066), (.80, .84, .90), (.42, .20, .055), (.075, .042, .026), (.60, .52, .38)
t_ = lambda c, a: tuple(np.clip(np.array(c, float) * a, .008, .92)); ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ------------------------------------------------ the body, as the browser has it
b = open(GLB, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); BIN = b[28 + n:]
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; dt = np.dtype({5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1', 5122: '<i2', 5120: 'i1'}[a['componentType']]); k = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)[a['type']]
    r = np.ndarray((a['count'], k), dt, BIN, v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride') or dt.itemsize * k, dt.itemsize)).copy(); return r.astype('f8') / np.iinfo(dt).max if a.get('normalized') else r
N = J['nodes']; name = [q['name'] for q in N]; skin = J['skins'][0]['joints']; up = {c: k for k, q in enumerate(N) for c in q.get('children', [])}; T0 = np.array([q.get('translation', (0, 0, 0)) for q in N], float)
rest = np.zeros((len(N), 3)); order = [k for k in range(len(N)) if name[k] in ('hips',) or k in up and name[k] not in ('body', 'face', 'eyes', 'cornea')]
def climb(k): return (climb(up[k]) if k in up else 0) + T0[k]
rest = np.array([climb(k) for k in range(len(N))])
BONES = ['hips', 'spine', 'shin_l', 'shin_r', 'chest', 'head', 'clav_l', 'clav_r', 'arm_l', 'arm_r', 'fore_l', 'fore_r', 'hand_l', 'hand_r', 'thigh_l', 'thigh_r', 'foot_l', 'foot_r', 'scarf']; B = {q: k for k, q in enumerate(BONES)}   # second and third are what the engine takes for a foam head: here they are under the snow
FROM = dict(hips='hips', spine='spine_2', chest='spine_3', head='head', scarf='neck'); [FROM.update({f'clav_{s[0]}': f'{s}_shoulder', f'arm_{s[0]}': f'{s}_arm', f'fore_{s[0]}': f'{s}_elbow', f'hand_{s[0]}': f'{s}_hand', f'thigh_{s[0]}': f'{s}_leg', f'shin_{s[0]}': f'{s}_knee', f'foot_{s[0]}': f'{s}_foot'}) for s in ('left', 'right')]
def few(q):   # which of the nineteen carries what this joint of the body carried
    if q == 'neck': return 'chest'
    if q in ('head', 'left_eye', 'right_eye'): return 'head'
    if q.startswith('spine'): return 'chest' if q == 'spine_3' else 'spine'
    if q == 'hips': return 'hips'
    s = q.split('_')[0][0]; return next(b for a, b in (('hand', 'hand'), ('elbow', 'fore'), ('arm', 'arm'), ('shoulder', 'clav'), ('leg', 'thigh'), ('knee', 'shin'), ('foot', 'foot'), ('toe', 'foot')) if a in q) + '_' + s
SEAT = rest[name.index('hips')]; at0 = np.array([rest[name.index(FROM[q])] for q in BONES]); to = lambda p: (np.asarray(p, float) - SEAT) * U
V_, W_, F_, FJ = [], [], [], []; base = 0
for m in J['meshes'][:2]:
    a = m['primitives'][0]['attributes']; p = acc(a['POSITION']).astype(float); j = acc(a['JOINTS_0']).astype(int); w = acc(a['WEIGHTS_0']).astype(float); D = np.zeros((len(p), len(BONES))); K = np.zeros((len(p), len(skin)))
    for k in range(4): np.add.at(K, (np.arange(len(p)), j[:, k]), w[:, k])
    for c, q in enumerate(skin): D[:, B[few(name[q])]] += K[:, c]
    V_.append(p); W_.append(D); FJ.append(K); F_.append(acc(m['primitives'][0]['indices']).reshape(-1, 3).astype(int) + base); base += len(p)
v, W, K, F = (np.concatenate(q) for q in (V_, W_, FJ, F_)); W /= W.sum(1, keepdims=True); whole = len(F); armed = sum(W[:, B[f'{q}_{s}']] for q in ('arm', 'fore', 'hand') for s in 'lr'); near_ = cKDTree(to(v))

# ------------------------------------------------ cloth on it. BIND says for every piece how it hangs on the bones
BIND = {}
def on(rule, *mark):   # everything sewn since the last call
    for k in range(mark[0] if mark else len(BIND), len(P)): BIND[k] = rule
def one(bone): return lambda p: np.eye(len(BONES))[np.full(len(p), B[bone])]
def like(ref, w, k=6): t = cKDTree(ref); return lambda p: (lambda d, i: (w[i] * (1 / (d + .02))[..., None]).sum(1))(*t.query(p, k))
def reach(d, r, to_, ang):   # how far out the body comes, looked at from inside, in each of these directions
    t = cKDTree(d); L = t.query_ball_point(to_, ang); near = t.query(to_, 3)[1]; return np.array([np.sort(r[q])[-max(1, len(q) // 6):].mean() if q else r[n].mean() for q, n in zip(L, near)])
def cloth(g, kind, col, wrap=True, toward=None):   # rows x columns x 3, closed round if wrap; col: one colour or one to a corner
    a, k = g.shape[:2]; q = g.reshape(-1, 3); i = grid(a, k); m = smooth(q, i)
    if wrap: m = m.reshape(a, k, 3); e = norm(m[:, 0] + m[:, -1]); m[:, 0] = m[:, -1] = e; m = m.reshape(-1, 3)
    if (m * (q - toward)).sum() < 0: m = -m
    add(q, norm(m), i, kind, np.broadcast_to(np.asarray(col, float), (len(q), 3)).copy(), .1)
def ice(q, m, mask, lift, wrap=True):   # snow frozen on to cloth: the cloth's own corners raised where it lies, sunk into it round the edge, and nothing where there is none
    a, k = mask.shape; e = np.minimum(1, mask * 1.6) ** .6; p = q.reshape(a, k, 3) + m.reshape(a, k, 3) * (np.where(mask > .02, lift * e * (.75 + .5 * snowy(q.reshape(a, k, 3) * 1.4, 7)), 0) - .0045)[..., None]; i = grid(a, k); i = i[mask.ravel()[i].max(1) > .05]; u, j = np.unique(i, return_inverse=True); j = j.reshape(-1, 3); n = smooth(to(p.reshape(-1, 3)), i)[u]; n = np.where((n * m.reshape(-1, 3)[u]).sum(1, keepdims=True) < 0, -n, n); add(to(p.reshape(-1, 3)[u]), n, j, FLEECE, SNOW, .1)
snowy = lambda p, k=0: .5 + .5 * np.sin(p[..., 0] * 31 + 2 * np.sin(p[..., 1] * 23 + k)) * np.sin(p[..., 1] * 27 + k + 2 * np.sin(p[..., 2] * 29))
HEM, NECK, HIP = .25, 1.475, .93
trunk = (armed < .30) & (v[:, 1] > .84) & (W[:, B['head']] < .5); tv = v[trunk]; zc = lambda y: np.interp(y, [.4, .93, 1.15, 1.35, 1.48], [.012, .012, .005, -.018, -.022])
y_ = np.concatenate([np.linspace(HEM, HIP, 22)[:-1], np.linspace(HIP, 1.34, 20)[:-1], np.linspace(1.34, NECK, 15)]); NA = 52; a_ = np.linspace(0, TAU, NA + 1); Y, A = np.meshgrid(y_, a_[:-1], indexing='ij'); dx, dz = tv[:, 0], tv[:, 2] - zc(tv[:, 1]); far = np.hypot(dx, dz); TH = np.arctan2(dx, dz)   # nought is in front
cyl = lambda y, a: np.stack([np.sin(a) * .30, np.cos(a) * .30, y * 1.6], -1); Yb = np.maximum(Y, HIP); R0 = reach(cyl(tv[:, 1], TH), far, cyl(Yb, A).reshape(-1, 3), .034).reshape(Y.shape)
R0 = gaussian_filter(R0, (1.3, 1.6), mode=('nearest', 'wrap')); lowr = np.clip((HIP - Y) / (HIP - HEM), 0, 1); hang = np.maximum.accumulate(R0[::-1], 0)[::-1]; R0 = R0 * .35 + np.minimum(hang, R0 + .03) * .65   # cloth falls straight from where the body is widest
R0 = R0 + .026 + .008 * ss(Y, .9, 1.2) - .010 * ss(Y, 1.40, 1.47) + lowr * (.055 + .016 * np.sin(A * 7 + 1) + .010 * np.sin(A * 11 + lowr * 2)) + .0035 * np.sin(Y * 75 + 2 * np.sin(A * 3)) * (1 - lowr) * ss(np.abs(np.sin(A)), .2, .9)
R0 *= np.where(np.cos(A) > 0, 1 + .05 * lowr, 1 + .02 * lowr); TR = np.stack([np.sin(A) * R0, Y, zc(Y) + np.cos(A) * R0], -1); TR = np.concatenate([TR, TR[:, :1]], 1)
c = np.array(COAT) * (1 + .22 * (snowy(TR, 1) - .5))[..., None]; c = c + (np.array(SNOW) * .62 - c) * (ss(.52 + .16 * snowy(TR, 4) - TR[..., 1], 0, .30) * .45)[..., None]; cloth(to(TR), SUIT, c.reshape(-1, 3), toward=to([[0, .95, 0]])); TN = P[-1][1].reshape(TR.shape)
f_ = TR * V(.8, .55, .8); fall = ss(TN[..., 1] - .30 * np.maximum(TN[..., 2], 0) + .22 * (snowy(TR * 1.5, 3) - .5), .30, .62) * (TR[..., 1] > 1.25); hemmed = ss(.30 - TR[..., 1] + .26 * snowy(f_ * 1.2, 4) ** 1.5, .02, .16) * ss(snowy(f_ * 1.7, 2), .25, .55); stuck = ss(snowy(f_ * .8, 9) * snowy(f_ * .55, 5) - .10 * ss(TR[..., 1], .5, 1.3), .62, .80) * .8; mask = np.maximum(np.maximum(fall, hemmed), stuck * (TR[..., 1] < 1.33)); mask = gaussian_filter(mask, .7, mode='nearest'); mask[:, -1] = mask[:, 0]; ice(TR, TN, mask, .010 + .016 * fall)
tw = like(to(v[W[:, B['head']] < .5]), W[W[:, B['head']] < .5], 10)(to(TR).reshape(-1, 3)); q = TR.reshape(-1, 3)   # what the coat follows: the body above, and below the hips a little of each leg
for s, g in (('l', 1), ('r', -1)): e = tw[:, B[f'arm_{s}']] + tw[:, B[f'fore_{s}']] + tw[:, B[f'hand_{s}']]; tw[:, B[f'arm_{s}']] = e * .55; tw[:, B[f'fore_{s}']] = tw[:, B[f'hand_{s}']] = 0; tw[:, B[f'clav_{s}']] += e * .45
tw /= tw.sum(1, keepdims=True); d = ss(1.02 - q[:, 1], 0, .20)[:, None]; low = np.zeros_like(tw); follow = .20 + .50 * ss(.95 - q[:, 1], 0, .4); L_ = ss(q[:, 0], -.10, .10); low[:, B['hips']] = 1 - follow; low[:, B['thigh_l']] = follow * L_; low[:, B['thigh_r']] = follow * (1 - L_); tw = tw * (1 - d) + low * d
for _ in range(2): tw = np.stack([gaussian_filter(tw[:, k].reshape(TR.shape[:2])[:, :-1], (1.2, 1.2), mode=('nearest', 'wrap')) for k in range(len(BONES))], -1); tw = np.concatenate([tw, tw[:, :1]], 1).reshape(-1, len(BONES))
COATED = like(to(TR).reshape(-1, 3), tw); on(lambda p: tw if len(p) == len(tw) else COATED(p))
def skinof(y, a, lift=.0): r = np.array([np.interp(y, y_, R0[:, int(round((a % TAU) / TAU * NA)) % NA])])[0]; return V(np.sin(a) * (r + lift), y, zc(y) + np.cos(a) * (r + lift))   # a place on the coat
nrm = lambda a: V(np.sin(a), 0, np.cos(a))
# the front: one half laid over the other and sewn down, five pegs of horn in their loops, two pockets
edge = np.array([skinof(y, .10 + .02 * np.sin(y * 9), .005) for y in np.linspace(HEM + .01, 1.42, 60)]); hose(to(edge), [.030] * 3, t_(COAT, 1.35), k=7, n=44, kind=SUIT); sew(to(edge + V(-.012, 0, .004)), (0, 0, 1), t_(COAT, 3.6), .13, .012)
for y in (.72, .87, 1.02, 1.17, 1.32): a, b = to(skinof(y, .02, .012)), to(skinof(y, .24, .012)); d = b - a; hose([a - d * .05, a + d * .55, a + d * 1.05], [.030, .044, .030], HORN, k=8, n=9, cap=1); [hose([to(skinof(y + g, .30, .006)), to(skinof(y + g * 1.2, .16, .016)), to(skinof(y, .05, .018))], [.013] * 3, CREAM, k=5, n=9, kind=THREAD) for g in (-.011, .011)]; [hose([to(skinof(y + g, -.24, .006)), to(skinof(y + g * 1.2, -.08, .014)), to(skinof(y, .03, .018))], [.013] * 3, CREAM, k=5, n=9, kind=THREAD) for g in (-.011, .011)]
for s in (-1, 1): Q = np.stack([[skinof(y, s * a, .012 + .012 * np.sin(np.clip((y - .80) / .17, 0, 1) * pi)) for a in np.linspace(.42, .95, 8)] for y in np.linspace(.80, .97, 8)]); cloth(to(Q), SUIT, t_(COAT, 1.25), False, toward=to([[0, .9, 0]])); rim = np.concatenate([Q[::-1, 0], Q[0], Q[:, -1]]); sew(to(rim), nrm(s * .7), t_(COAT, 3.6), .13, .012)
on(COATED)
# the sleeves: as wide as the arm and its padding, creased at the elbow
for s, side in (('l', 'left'), ('r', 'right')):
    S_, E_, H_ = (rest[name.index(f'{side}_{q}')] for q in ('arm', 'elbow', 'hand')); line = np.array([S_ + (S_ - E_) * .16, S_, S_ * .5 + E_ * .5, E_, E_ * .5 + H_ * .5, H_ + (H_ - E_) * .02]); am = sum(W[:, B[f'{q}_{s}']] for q in ('arm', 'fore', 'hand')) > .55; av = v[am]; fine = np.concatenate([np.linspace(line[k], line[k + 1], 9)[:-1] for k in range(5)] + [line[-1:]]); g = norm(np.gradient(fine, axis=0)); rr = []
    for q, u in zip(fine, g): d = av - q; h = np.abs(d @ u) < .02; e = np.linalg.norm(d - (d @ u)[:, None] * u, axis=1)[h]; rr.append(np.sort(e[e < .09])[-max(1, int((e < .09).sum() * .15)):].mean() if (e < .09).any() else np.nan)
    rr = np.array(rr); rr = np.where(np.isfinite(rr), rr, np.nanmean(rr)); rr = gaussian_filter1d(np.minimum(rr, .062), 2) + .021; rr[-6:] += np.linspace(0, .007, 6); rr[:4] *= (.72, .84, .93, 1); hose(to(fine), rr * U, COAT, k=18, n=44, wr=.055, kind=SUIT); sp, sm = P[-1][0].reshape(44, 18, 3) / U + SEAT, P[-1][1].reshape(44, 18, 3); lie = ss(sm[..., 1] + .45 * snowy(sp * 1.4, 6), .62, .92) * ss(snowy(sp * 1.2, 2), .25, .55); lie[-4:] = 0; lie[:, -1] = lie[:, 0]; ice(sp, sm, lie, .013); cuff = fine[-1] - g[-1] * .035; sew(to(ring((0, 0, 0), 1, g[-1], 40) * (rr[-1] + .001) + cuff), ring((0, 0, 0), 1, g[-1], 40), t_(COAT, 3.6), .13, .012)
    sw = W.copy(); e = sw[:, B['chest']] + sw[:, B['spine']] + sw[:, B[f'clav_{s}']]; sw[:] = 0; sw[:, B[f'arm_{s}']] = W[:, B[f'arm_{s}']] + e * .6; sw[:, B[f'clav_{s}']] = e * .4; sw[:, B[f'fore_{s}']] = W[:, B[f'fore_{s}']] + W[:, B[f'hand_{s}']]; on(like(to(av), sw[am] / sw[am].sum(1, keepdims=True), 12))
    # the hand is the body's own, the fingers a little closed as they are when nobody thinks of them
    hj = [name.index(f'{side}_hand')] + [k for k, q in enumerate(name) if q.startswith(f'{side}_hand_')]; ax = np.cross(rest[hj[0]] - E_, V(0, 0, 1)); mats_ = {hj[0]: np.eye(4)}
    def bent(k):
        if k in mats_: return mats_[k]
        q = name[k]; a = 0 if q.endswith('_4') else (.16 if 'thumb' in q else .34 + .05 * ('ring' in q) + .10 * ('pinky' in q)); kid = next((c for c in N[k].get('children', [])), None); u = norm((rest[kid] - rest[k]) if kid else rest[k] - rest[up[k]]); pal = norm(V(-1 if s == 'l' else 1, -.35, .1)); h = norm(np.cross(u, pal)); c_, s_ = np.cos(a), np.sin(a); X = np.array([[0, -h[2], h[1]], [h[2], 0, -h[0]], [-h[1], h[0], 0]]); R = np.eye(3) + s_ * X + (1 - c_) * X @ X; M = np.eye(4); M[:3, :3] = R; M[:3, 3] = rest[k] - R @ rest[k]; mats_[k] = bent(up[k]) @ M; return mats_[k]
    col = {skin.index(k): bent(k) for k in hj}; hm = K[:, list(col)].sum(1) > .30; w = K[:, list(col)]; w = w + 0; w[:, 0] += 1 - w.sum(1); hv = np.einsum('ij,jkl,il->ik', w[hm], np.array(list(col.values()))[:, :3], np.c_[v[hm], np.ones(hm.sum())]); idx = np.cumsum(hm) - 1; hf = idx[F[hm[F].all(1)]]
    key = np.round(hv, 5); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); hv = hv[first]; hf = inv.ravel()[hf]; hf = hf[(hf[:, 0] != hf[:, 1]) & (hf[:, 1] != hf[:, 2]) & (hf[:, 2] != hf[:, 0])]; p, i = fast_simplification.simplify(hv.astype('f4'), hf.astype('i4'), target_count=600); p = p.astype(float); m = smooth(p, i); m = np.where(((m * (p - p.mean(0))).sum() < 0), -m, m); p = H_ + (p + m * .0022 - H_) * 1.10; dust = ss(m[:, 1] * .5 + snowy(p * 2, 3) - .55, 0, .5)[:, None] * .75; add(to(p), m, i, FLEECE, np.array(SKIN_) * (1 - dust) + np.array(SNOW) * dust, .1); on(one(f'hand_{s}'))
    # boots, and as much of the leg as the coat lets one see
    kn, an, toe = (rest[name.index(f'{side}_{q}')] for q in ('knee', 'foot', 'toe_base')); hose(to([kn + V(0, .02, 0), kn * .5 + an * .5, an + V(0, .07, 0)]), np.array([.062, .064, .056]) * U, (.030, .032, .044), k=12, n=8, wr=.05, kind=SUIT); on(one(f'shin_{s}'))
    hose(to([an + V(0, .15, -.004), an + V(0, .06, 0), an + V(0, -.02, .004)]), np.array([.066, .060, .058]) * U, BOOT, k=14, n=7, kind=FELT); f = an * .42 + toe * .58; blob(to(f + V(0, -.012, .012)), V(.052, .050, .142) * U, BOOT, a=16, b=10, kind=FELT, rough=.03); blob(to(V(f[0], .012, f[2] + .012)), V(.056, .016, .148) * U, t_(BOOT, 1.6), a=16, b=6); [blob(to(f + V(G.normal(0, .03), .030, G.uniform(-.09, .12))), V(.034, .020, .04) * U * G.uniform(.7, 1.2), SNOW, rough=.12, f=8, s=k, a=9, b=7, kind=FLEECE) for k in range(3)]; on(one(f'foot_{s}'))

# ------------------------------------------------ the head: the body's own face, wrapped until only the shape of it is left
NH, NW = 38, 56; hc = rest[name.index('head')] + V(0, .055, .012); HS = 1.42; hv = v[(W[:, B['head']] > .6) & (v[:, 1] > 1.46)]; d = hv - hc; r = np.linalg.norm(d, axis=1); u, a = np.meshgrid(np.linspace(.02, 2.62, NH), np.linspace(0, TAU, NW + 1), indexing='ij'); D = np.stack([np.sin(u) * np.sin(a), np.cos(u), np.sin(u) * np.cos(a)], -1); ear = (np.abs(hv[:, 0]) > .070) & (hv[:, 2] < .075); r[ear] = np.minimum(r[ear], .088)
hr = reach(d / r[:, None], r, D[:, :-1].reshape(-1, 3), .055).reshape(NH, NW); soft = gaussian_filter(hr, (1.9, 1.9), mode=('nearest', 'wrap')); front = ss(D[:, :-1, 2], .15, .75); hr = soft * (1 - front) + gaussian_filter(hr, .55, mode=('nearest', 'wrap')) * front; hr = np.concatenate([hr, hr[:, :1]], 1); hr[0] = hr[0].mean()
raw_ = D * hr[..., None]; crust = np.clip(.62 * ss(D[..., 1], -.35, .25) + .75 * snowy(raw_ * 1.3, 5) - .30 + .5 * np.exp(-((raw_[..., 1] + .015) / .022) ** 2) * front.max() * (D[..., 2] > .3), 0, 1)   # where the snow has stuck
crust = gaussian_filter(crust, 1.2, mode='nearest'); eyes_ = sum(np.exp(-(((raw_[..., 0] - s * .032) / .020) ** 2 + ((raw_[..., 1] - .030) / .016) ** 2)) for s in (-1, 1)) * (D[..., 2] > .3); mouth_ = np.exp(-((raw_[..., 0] / .030) ** 2 + ((raw_[..., 1] + .055) / .013) ** 2)) * (D[..., 2] > .3); crust = np.clip(crust + eyes_ * .9 + mouth_ * .8, 0, 1); scalp = ss(D[..., 1] - .42 * ss(D[..., 2], -.35, .45), -.02, .16); crust = crust * (1 - scalp); lump = .0045 * (snowy(raw_ * 2.2, 1) - .4) + .003 * np.sin(raw_[..., 0] * 190 + 3 * np.sin(raw_[..., 1] * 150))
hr = hr + .004 + crust * (.007 + lump) + eyes_ * .006 + mouth_ * .004; HD = lambda q: to(hc + V(0, .012, 0) + q * HS); head = D * hr[..., None]; k = ss(crust, .30, .62)[..., None]; cloth(HD(head), FLEECE, ((np.array(SKIN_) * (1 - scalp[..., None]) + np.array(HAIR) * scalp[..., None]) * (1 - k) + np.array(SNOW) * k).reshape(-1, 3), toward=HD(V(0, 0, 0)))
face_ = cKDTree(D.reshape(-1, 3)); fr = hr.ravel()
def lay(q, lift=.002): q = norm(np.asarray(q, float)); e, i = face_.query(q, 4); w = 1 / (e + .01); return q * ((fr[i] * w).sum(-1) / w.sum(-1) + lift)[..., None]   # a thread laid on the head
for k in range(28):   # thread, round and round and across, the way it catches when somebody pushes through what is left of a jumper
    a0, tilt, l = G.uniform(-1.5, 1.5), G.normal(0, .55), G.uniform(.5, 2.1); e = G.uniform(-.55, .62); red = k % 7 == 3; e = abs(e) + .12 if red else e; t = np.linspace(-l / 2, l / 2, 18); q = np.stack([np.sin(a0 + t), e + tilt * t * .6 + .06 * np.sin(t * G.uniform(4, 11) + k), np.cos(a0 + t)], 1); hose(HD(lay(q, G.uniform(.0005, .0035))), [.0135, .0155, .0125], t_(SCARF if red else [HAIR, HAIR, CREAM, CREAM, (.10, .11, .16)][int(G.integers(5))], G.uniform(.7, 1.35)), k=5, n=18, kind=THREAD)
for k in range(14):   # and its ends, hanging
    a0, e = G.uniform(-1.1, 1.1), G.uniform(-.45, .30); p0 = lay([[np.sin(a0), e, np.cos(a0)]], .002)[0]; o = norm(V(p0[0], 0, p0[2])); l = G.uniform(.03, .085); hose(HD(np.array([p0, p0 + o * .010 + V(0, -.012, 0), p0 + o * .013 + V(G.normal(0, .010), -l * .6, 0), p0 + o * .008 + V(G.normal(0, .016), -l, 0)])), [.014, .013, .009], t_([HAIR, CREAM][int(G.integers(2))], G.uniform(.8, 1.3)), k=5, n=8, kind=THREAD)
g = np.random.default_rng(8); n_ = 0
while n_ < 96:   # his curls, and the snow that sits in them
    q = norm(g.normal(0, 1, 3)); 
    if q[1] < .0 + .42 * ss(q[2], -.35, .45): continue
    n_ += 1; p0 = lay([q], -.002)[0]; o = norm(q + V(0, .25, -.1)); x = norm(np.cross(o, V(.3, .2, 1))); y = np.cross(o, x); t = np.linspace(0, 1, 8); w = g.uniform(.011, .017); L_ = g.uniform(.034, .058); turn_ = g.uniform(7, 11); C = p0 + o * (t * L_)[:, None] + (x * np.cos(t * turn_ + n_)[:, None] + y * np.sin(t * turn_ + n_)[:, None]) * (w * np.minimum(1, t * 3))[:, None] - V(0, 1, 0) * (t ** 2 * .022)[:, None]; hose(HD(C), [.030, .032, .020], t_(HAIR, g.uniform(.8, 1.7)), k=4, n=8, kind=THREAD)
cap = ss(D[..., 1] + .20 * snowy(raw_, 8), .55, .95) * ss(snowy(raw_ * 1.5, 11), .56, .80); cap[0] = cap[0].mean(); cap = gaussian_filter(cap, .6, mode='nearest'); cap[:, -1] = cap[:, 0]; hq = (HD(head) + 0) / U + SEAT; hm = smooth(HD(head).reshape(-1, 3), grid(NH, NW + 1)).reshape(head.shape); hm = np.where((hm * D).sum(-1, keepdims=True) < 0, -hm, hm); ice(hq + D * .030, norm(hm * .4 + D), cap, .024)
for x, y, r in ((-.030, .052, .019), (.034, .050, .022), (0, .012, .011), (-.016, -.046, .019), (.018, -.052, .018), (.002, -.064, .015), (-.055, .000, .012)): q = lay([[x, y, .085]], .001)[0]; blob(HD(q), V(r * 1.25, r * .62, r * .60) * U * HS, SNOW, rough=.15, f=8, s=x * 90, a=11, b=8, kind=FLEECE)
on(one('head'))

# ------------------------------------------------ the scarf, and snow wherever it finds a place to lie
nk = rest[name.index('neck')]; a = np.linspace(0, TAU, 60)
for h, r, t, c in ((.022, .098, .031, 1.0), (.058, .092, .030, 1.12), (.092, .086, .027, .92)): hose(to(np.stack([np.sin(a) * r, nk[1] + h + .012 * np.cos(a + h * 40), nk[2] + .012 + np.cos(a) * (r + .012)], 1)), [t * U] * 3, t_(SCARF, c), k=10, n=40, wr=.05, kind=KNIT)
on(lambda p: (lambda k: np.eye(len(BONES))[B['chest']] * (1 - k) + np.eye(len(BONES))[B['head']] * k)(ss(p[:, 1:2], to(nk)[1] + .05, to(nk)[1] + .42)))
s0 = skinof(1.43, .42, .030); sc = [s0 + V(0, .015, .010), skinof(1.30, .50, .026), skinof(1.16, .55, .024), skinof(1.02, .58, .030)]; q = np.array([[np.interp(t, [0, .33, .66, 1], [p[k] for p in sc]) for k in range(3)] for t in np.linspace(0, 1, 26)]); side = norm(V(np.cos(.5), 0, -np.sin(.5))); w = .044; Q = np.stack([q + side * (np.cos(e) * w) + nrm(.5) * (np.sin(e) * .011 + .003 * np.sin(np.linspace(0, 40, 26)))[:, None] for e in np.linspace(0, TAU, 13)], 1); bands = np.where((np.arange(26) // 3 % 2)[:, None, None], 1.0, .80) * np.ones((26, 13, 1)) * np.array(SCARF); cloth(to(Q), KNIT, bands.reshape(-1, 3), toward=to(q.mean(0)[None])); [hose(to([q[-1] + side * x, q[-1] + side * x + V(0, -.03, .003), q[-1] + side * (x + G.normal(0, .004)) + V(0, -.062, 0)]), [.020, .018, .012], t_(SCARF, G.uniform(.8, 1.2)), k=4, n=4, kind=THREAD) for x in np.linspace(-.036, .036, 8)]; on(one('scarf'))
# ------------------------------------------------ how he moves: every bone's turn and place, fifteen or thirty to the second
def quat(q, p): x, y, z, w = q; X, Y, Z, W = p; return np.array([w * X + x * W + y * Z - z * Y, w * Y - x * Z + y * W + z * X, w * Z + x * Y - y * X + z * W, w * W - x * X - y * Y - z * Z])
def turnv(q, v): u = q[:3]; return v + 2 * np.cross(u, np.cross(u, v) + q[3] * v)
CL = {}; ex = J['extras']['clips']
for want, step in (('idle', 2), ('walk', 1), ('limp', 1), ('cold', 2), ('look', 2)):
    an = next(a for a in J['animations'] if a['name'] == want); ch = {(c['target']['node'], c['target']['path']): acc(an['samplers'][c['sampler']]['output']).astype(float) for c in an['channels']}; n = len(next(iter(ch.values()))); L = []; pick = list(range(0, n, step)); pick = pick if pick[-1] == n - 1 else pick + [n - 1]
    for f in pick:
        g_ = {}
        def world(k):
            if k in g_: return g_[k]
            r = ch.get((k, 'rotation')); r = r[f] if r is not None else V(*N[k].get('rotation', (0, 0, 0, 1))); t = ch.get((k, 'translation')); t = t[f] if t is not None else T0[k]
            if k in up and name[up[k]] != 'gnm_body': q0, p0 = world(up[k]); g_[k] = (quat(q0, r), p0 + turnv(q0, t))
            else: g_[k] = (r, t)
            return g_[k]
        row = []
        for q in BONES:
            k = name.index(FROM[q]); r, t = world(k)
            if q[:-2] in ('arm', 'thigh'):   # cloth does not twist with the bone in it
                r0 = world(up[k])[0]; inv = r0 * V(-1, -1, -1, 1); l = quat(inv, r); kid = N[k]['children'][0]; u = norm(T0[next(c for c in N[k]['children'] if 'elbow' in name[c] or 'knee' in name[c])]); tw_ = np.append(u * (l[:3] @ u), l[3]); tw_ /= np.linalg.norm(tw_); r = quat(r, tw_ * V(-1, -1, -1, 1))
            row.append(np.append(r / np.linalg.norm(r), (t - SEAT) * U))
        L.append(row)
    L = np.array(L)
    for f in range(1, len(L)): L[f, :, :4] *= np.where((L[f, :, :4] * L[f - 1, :, :4]).sum(-1) < 0, -1, 1)[:, None]
    CL[want] = dict(n=len(L), rate=round((len(L) - 1) / ex[want]['seconds'], 4), speed=round(ex[want]['speed'] * U, 3), d=tight(np.round(np.concatenate([L[..., :4], L[..., 4:] / 4], -1) * 32767).astype('<i2').tobytes(), 'v', 14 * len(BONES)))

# ------------------------------------------------ written the way every friend is
q16 = lambda a, w: np.clip(np.round(a / w * 32767), -32767, 32767).astype('<i2'); vs, soft_, hard, v0 = [], [], [], 0; g = np.random.default_rng(3)
from collections import OrderedDict
for k, (p, nn, i, kd, c) in enumerate(P):
    x = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); i = np.where(((x * nn[i].sum(1)).sum(1) < 0)[:, None], i[:, ::-1], i); w = BIND[k](p); i4 = np.argsort(-w, 1)[:, :4]; w4 = np.take_along_axis(w, i4, 1); w4 = w4 / w4.sum(1, keepdims=True); w8 = np.round(w4 * 255).astype(int); w8[:, 0] += 255 - w8.sum(1)
    q = np.zeros(len(p), dtype=[('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]); q['p'] = q16(p, 4); q['r'] = q16(p + (g.uniform(-.6, .6, 3) if len(p) < 3000 else 0), 4); q['fur'] = q16((kd == FLEECE) * 1., 1); q['n'] = np.round(norm(nn) * 127); q['m'] = kd; q['c'] = np.round(np.clip(c[:, :3], 0, 1) * 255); q['b'] = i4; q['w'] = w8; vs.append(q); (soft_ if kd[0] == FLEECE else hard).append(i + v0); v0 += len(p)
pv = np.concatenate([q[0] for q in P]); nv = np.concatenate([q[1] for q in P]); vs = np.concatenate(vs); vs['ao'] = np.round(255 * shade('stranger', pv, norm(nv), None)); I = np.concatenate(soft_ + hard); nf = sum(map(len, soft_)) * 3
dye = lambda name, cl, sc, bump, con: dict(name=name, base=[.8] * 3, cloth=cl, dyed=1, scale=sc, bump=bump, con=con, rough=.9, spec=.2, coat=0, metal=0); mats = [dye('fleece', 'polar_fleece', .55, .007, 1.1), dye('felt', 'polar_fleece', .9, .006, .9), dye('knit', 'knit_plain', 1.6, .67, 1.2), dye('tweed', 'wool_boucle', .7, .016, 1.3), dye('thread', 'jersey_melange', 2.5, .002, .4)]
n0, KN = 4, 9; hs = np.zeros((n0, KN, 4), '<i2'); hs[..., 1] = -32767; at1 = to(at0)
o = dict(name='stranger', verts=len(vs), tris=len(I), fur=nf, strands=n0, knots=KN, mats=mats, parts={'s_' + q: [k, 0, *np.round(at1[k], 4).tolist()] for k, q in enumerate(BONES)}, foot=round(float(to(V(0, 0, 0))[1]), 3), v=tight(vs.tobytes(), 'v', 32), i=tight(I.astype('<u2' if len(vs) < 65536 else '<u4').tobytes(), 'i', 2 if len(vs) < 65536 else 4), hs=tight(hs.tobytes(), 'hs', KN), hc=tight(np.zeros((n0, 4), 'u1').tobytes(), 'v', 4), hb=tight(np.zeros((n0, 2), 'u1').tobytes(), 'v', 2), moves=CL)
json.dump(o, open(OUT, 'w'), separators=(',', ':')); import os; print(f'{whole} triangles in the body, {len(I)} in him; {len(vs)} corners, {len(P)} pieces, {os.path.getsize(OUT) / 1e3:.0f} kB; motion {sum(len(c["d"]) for c in CL.values()) / 1e3:.0f} kB', {k: (c['n'], c['speed']) for k, c in CL.items()}); print('lo', pv.min(0).round(2), 'hi', pv.max(0).round(2))
from collections import Counter; W0 = Counter()
for k, q in enumerate(P): W0[['fleece', 'felt', 'knit', 'tweed', 'thread'][int(q[3][0])]] += len(q[2])
print(dict(W0)); print(Counter({k: v for k, v in Counter([(int(q[3][0]), len(q[2])) for q in P]).items()}).most_common(12))
