"""Reads CMU motion capture (BVH, MotionBuilder-friendly release) and moves it onto the GNM Body skeleton.

Every GNM joint is posed with a rotation given in world axes (x = the character's left, y = up, z = forward),
so a joint's global rotation is simply the product of the rotations from the hips down to it.
"""
import numpy as np

# GNM joint -> CMU joint whose global turn it copies
MAP = {'hips': 'Hips', 'spine_1': 'LowerBack', 'spine_2': 'Spine', 'spine_3': 'Spine1', 'neck': 'Neck1', 'head': 'Head'}
for s, S in (('left', 'Left'), ('right', 'Right')):
    MAP.update({f'{s}_shoulder': f'{S}Shoulder', f'{s}_arm': f'{S}Arm', f'{s}_elbow': f'{S}ForeArm', f'{s}_hand': f'{S}Hand',
                f'{s}_leg': f'{S}UpLeg', f'{s}_knee': f'{S}Leg', f'{s}_foot': f'{S}Foot', f'{s}_toe_base': f'{S}ToeBase'})
# limbs whose rest direction differs between the two skeletons (GNM rests in an A-pose, CMU in a T-pose)
ALIGN = {}
for s, S in (('left', 'Left'), ('right', 'Right')):
    ALIGN.update({f'{s}_arm': (f'{s}_elbow', f'{S}Arm', f'{S}ForeArm'), f'{s}_elbow': (f'{s}_hand', f'{S}ForeArm', f'{S}Hand'),
                  f'{s}_leg': (f'{s}_knee', f'{S}UpLeg', f'{S}Leg'), f'{s}_knee': (f'{s}_foot', f'{S}Leg', f'{S}Foot')})


def rot(axis, a):
    c, s, o, i = np.cos(a), np.sin(a), np.zeros_like(a), np.ones_like(a)
    m = {'X': [i, o, o, o, c, -s, o, s, c], 'Y': [c, o, s, o, i, o, -s, o, c], 'Z': [c, -s, o, s, c, o, o, o, i]}[axis]
    return np.stack(m, -1).reshape(*a.shape, 3, 3)


def between(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    v, c = np.cross(a, b), a @ b
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)


def read(path):
    names, parent, offs, chans, stack = [], [], [], [], []
    lines = iter(open(path).read().split('\n'))
    end = False
    for ln in lines:
        w = ln.split()
        if not w: continue
        if w[0] in ('ROOT', 'JOINT'):
            names.append(w[1]); parent.append(stack[-1] if stack else -1); offs.append(None); chans.append([]); cur = len(names) - 1; end = False
        elif w[0] == 'End': end = True
        elif w[0] == '{': stack.append(-9 if end else cur)
        elif w[0] == '}': stack.pop(); end = False
        elif w[0] == 'OFFSET' and not end: offs[cur] = [float(x) for x in w[1:4]]
        elif w[0] == 'CHANNELS': chans[cur] = w[2:]
        elif w[0] == 'Frames:': break
    ft = float(next(lines).split()[-1])
    data = np.array([[float(x) for x in l.split()] for l in lines if l.strip()])
    F = len(data); G = np.zeros((F, len(names), 3, 3)); P = np.zeros((F, len(names), 3)); k = 0
    for j, (p, o, ch) in enumerate(zip(parent, offs, chans)):
        t = np.tile(np.array(o), (F, 1)); R = np.tile(np.eye(3), (F, 1, 1))
        for c in ch:
            v = data[:, k]; k += 1
            if c.endswith('position'): t[:, 'XYZ'.index(c[0])] += v
            else: R = R @ rot(c[0], np.radians(v))
        G[:, j] = R if p < 0 else G[:, p] @ R
        P[:, j] = t if p < 0 else P[:, p] + np.einsum('fij,fj->fi', G[:, p], t)
    return names, G, P, 1 / ft


def retarget(path, names, parents, rest, fps=30, look=None):
    """-> local rotation matrices (F, J, 3, 3) for GNM and the hips path (F, 3) in metres"""
    n, G, P, rate = read(path); ix = {k: i for i, k in enumerate(n)}
    T = G[0]; step = int(round(rate / fps)); G, P0, P = G[1::step], P[0], P[1::step]
    J = {k: i for i, k in enumerate(names)}
    leg = lambda Q, a: sum(np.linalg.norm(Q[a[i]] - Q[a[i + 1]]) for i in range(2))
    scale = leg(rest, [J['left_leg'], J['left_knee'], J['left_foot']]) / leg(P0, [ix['LeftUpLeg'], ix['LeftLeg'], ix['LeftFoot']])
    W = np.zeros((len(G), len(names), 3, 3)); L = np.zeros_like(W)
    A = {}
    for j, p in enumerate(parents):
        nm = names[j]
        if nm in ALIGN:
            c, a, b = ALIGN[nm]; A[nm] = between(rest[J[c]] - rest[j], P0[ix[b]] - P0[ix[a]])
        elif nm in ('left_hand', 'right_hand'): A[nm] = A[nm.replace('hand', 'elbow')]
        else: A[nm] = np.eye(3)
        if nm in MAP:
            s = ix[MAP[nm]]; W[:, j] = G[:, s] @ T[s].T @ A[nm]
        else: W[:, j] = W[:, p] if p >= 0 else np.eye(3)
        if nm.endswith('_shoulder'):  # the collar bone sinks when the arm hangs down; the recordings leave it out
            s = ix[MAP[nm.replace('shoulder', 'arm')]]; side = 1 if nm[0] == 'l' else -1; k = J[nm.replace('shoulder', 'elbow')]; a = J[nm.replace('shoulder', 'arm')]
            d = np.einsum('fij,j->fi', np.swapaxes(W[:, p], -1, -2) @ G[:, s] @ T[s].T @ between(rest[k] - rest[a], P0[ix[MAP[names[k]]]] - P0[s]), (rest[k] - rest[a]) / np.linalg.norm(rest[k] - rest[a]))
            W[:, j] = W[:, p] @ rot('Z', -side * np.radians(np.clip(-d[:, 1] * 11, -14, 11)))
        if nm == 'head' and look is not None:  # the recorded heads hang at an angle of their own: bring the average gaze to `look` degrees below level
            d = np.arcsin(np.clip(-W[:, j, 1, 2], -1, 1)); a = np.radians(look) - d.mean(); n_ = J['neck']
            W[:, n_] = W[:, n_] @ rot('X', np.array(a * .4)); L[:, n_] = np.swapaxes(W[:, parents[n_]], -1, -2) @ W[:, n_]; W[:, j] = W[:, j] @ rot('X', np.array(a)); W[:, j] = W[:, j] @ rot('Z', np.array(-.8 * np.arcsin(W[:, j, 1, 0]).mean()))
        L[:, j] = W[:, j] if p < 0 else np.swapaxes(W[:, p], -1, -2) @ W[:, j]
    return L, P[:, 0] * scale


def forward(L, hips, parents, rest):
    W = np.zeros_like(L); X = np.zeros(L.shape[:2] + (3,))
    for j, p in enumerate(parents):
        W[:, j] = L[:, j] if p < 0 else W[:, p] @ L[:, j]
        X[:, j] = hips if p < 0 else X[:, p] + W[:, p] @ (rest[j] - rest[p])
    return W, X


def quat(R):
    """rotation matrices -> quaternions x, y, z, w, kept on one side from frame to frame"""
    m = R.reshape(-1, 3, 3); t = np.trace(m, axis1=1, axis2=2)
    q = np.empty((len(m), 4)); d = np.stack([m[:, 0, 0], m[:, 1, 1], m[:, 2, 2], t], 1); b = d.argmax(1)
    for i in range(3):
        k = b == i; j, l = (i + 1) % 3, (i + 2) % 3
        q[k, i] = 1 + 2 * m[k, i, i] - t[k]; q[k, j] = m[k, j, i] + m[k, i, j]; q[k, l] = m[k, l, i] + m[k, i, l]; q[k, 3] = m[k, l, j] - m[k, j, l]
    k = b == 3
    q[k, 0] = m[k, 2, 1] - m[k, 1, 2]; q[k, 1] = m[k, 0, 2] - m[k, 2, 0]; q[k, 2] = m[k, 1, 0] - m[k, 0, 1]; q[k, 3] = 1 + t[k]
    q = (q / np.linalg.norm(q, axis=1, keepdims=True)).reshape(*R.shape[:-2], 4)
    for f in range(1, len(q)):
        s = (q[f] * q[f - 1]).sum(-1) < 0; q[f][s] *= -1
    return q


def matrix(q):
    x, y, z, w = np.moveaxis(q, -1, 0)
    return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
                     2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1).reshape(*q.shape[:-1], 3, 3)


def loop(L, hips, parents, rest, lo, hi, travel, blend=6, window=None, fps=30):
    """Cuts the stretch of lo..hi seconds that repeats best. Returns local rotations, hips path without the travel, speed in m/s."""
    W, X = forward(L, hips, parents, rest); F = len(L)
    yaw = np.unwrap(np.arctan2(W[:, 0, 0, 2], W[:, 0, 2, 2]))
    Y = rot('Y', -yaw); S = np.einsum('fij,fnj->fni', Y, X - X[:, :1] * [1, 0, 1]); V = np.gradient(S, axis=0) * fps * .08
    a, b = (0, F) if window is None else (int(window[0] * fps), min(F, int(window[1] * fps)))
    best = (9e9,)
    for T in range(int(lo * fps), int(hi * fps) + 1):
        for s in range(a + blend, b - T):
            e = s + T
            c = np.square(S[s] - S[e]).sum(-1).mean() ** .5 + np.square(V[s] - V[e]).sum(-1).mean() ** .5
            if travel: c += .25 * abs(yaw[e] - yaw[s])
            if c < best[0]: best = (c, s, T)
    c, s, T = best
    q = quat(L); n = q[s:s + T].copy(); p = hips[s:s + T].copy(); d = hips[s + T] - hips[s]
    for k in range(blend):  # the end melts into what came just before the start
        u = (k + 1) / (blend + 1); u = u * u * (3 - 2 * u); f = T - blend + k; o = q[s - blend + k].copy()
        o[(o * n[f]).sum(-1) < 0] *= -1; n[f] = n[f] * (1 - u) + o * u; n[f] /= np.linalg.norm(n[f], axis=-1, keepdims=True)
        p[f] = p[f] * (1 - u) + (hips[s - blend + k] + d) * u
    face = np.arctan2(d[0], d[2]) if travel else np.angle(np.exp(1j * yaw[s:s + T]).mean())
    p = p - p[0]; p[:, 1] += hips[s, 1]
    p[:, [0, 2]] -= np.arange(T)[:, None] / T * d[[0, 2]]
    R = rot('Y', np.array(-face)); R = R.reshape(3, 3); p = p @ R.T; p[:, [0, 2]] -= p[:, [0, 2]].mean(0)
    M = matrix(n); M[:, 0] = R @ M[:, 0]
    return M, p, np.hypot(d[0], d[2]) / T * fps, c, s / fps


def flatten(L, hips, parents, rest, names, speed, fps=30):
    """Lays the soles flat: turns each foot by the tilt it shows, on average, while it stands still on the floor."""
    J = {n: i for i, n in enumerate(names)}; W, X = forward(L, hips, parents, rest); L = L.copy()
    for s in ('left', 'right'):
        f, t = J[f'{s}_foot'], J[f'{s}_toe_base']; v = np.stack([(np.roll(X[:, k], -1, 0) - X[:, k]) * fps + [0, 0, speed] for k in (f, t)]); v[:, -1] = v[:, -2]
        cost = np.linalg.norm(v, axis=2).sum(0) + 8 * (X[:, t, 1] - X[:, t, 1].min()) + 8 * (X[:, f, 1] - X[:, f, 1].min()); on = np.argsort(cost)[:max(3, len(L) // 5)]
        u = W[on, f, :, 1].mean(0); C = between(u, np.array([0, 1., 0])); print(f'  {s} sole tilted {np.degrees(np.arccos(u[1] / np.linalg.norm(u))):.1f} degrees')
        toe = W[on, t, :, 1].mean(0); D = between(toe, np.array([0, 1., 0])); up = np.swapaxes(W[:, parents[f]], -1, -2); F = C @ W[:, f]; L[:, f] = up @ F; L[:, t] = np.swapaxes(F, -1, -2) @ D @ W[:, t]
    return L


def calm(L, hips, parents, rest, names, to, keep):
    """Brings the average forward bend of some joints to `to` degrees and keeps only a part of their nodding."""
    W = forward(L, hips, parents, rest)[0]; L = L.copy()
    for n, deg in to.items():
        j = names.index(n); a = np.arcsin(np.clip(-W[:, j, 1, 2], -1, 1)); W[:, j] = rot('X', np.radians(deg) + (a - a.mean()) * keep - a) @ W[:, j]
    for j, p in enumerate(parents):
        if p >= 0 and (names[j] in to or names[p] in to): L[:, j] = np.swapaxes(W[:, p], -1, -2) @ W[:, j]
    return L
